"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Dot, FnPath, HLine, Plot } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";
import { mulberry32, randn } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

/** Amounts here stay below 1,00,000, so Indian and international grouping agree. */
function inr(n: number): string {
  return "₹ " + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function p1(x: number): string {
  return (Math.round(x * 10) / 10).toFixed(1) + "%";
}
function p2(x: number): string {
  return (Math.round(x * 100) / 100).toFixed(2) + "%";
}
function r2(x: number): number {
  return Math.round(x * 100) / 100;
}
function n2(x: number): string {
  return r2(x).toFixed(2);
}

function ExcelLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-2 rounded-md border border-dashed px-3 py-2 font-mono text-xs" style={{ borderColor: C.grid, color: C.text }}>
      <span style={{ color: C.muted }}>In Excel: </span>
      {children}
    </div>
  );
}

function Chip({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span
      className="rounded px-2 py-0.5 text-xs font-medium"
      style={{ backgroundColor: ok ? "#d9f2e3" : "#fbdcdc", color: ok ? "#14532d" : "#7f1d1d" }}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* 1a. Simple vs annualised vs CAGR                                    */
/* ------------------------------------------------------------------ */

export function ReturnsCalculator() {
  const [buy, setBuy] = useState(250);
  const [sell, setSell] = useState(310);
  const [div, setDiv] = useState(6);
  const [years, setYears] = useState(3);
  const [brk, setBrk] = useState(0.2);
  const shares = 100;

  const cost = shares * buy * (1 + brk / 100);
  const proceeds = shares * sell * (1 - brk / 100);
  const divs = shares * div;
  const total = proceeds + divs;
  const hpr = total / cost - 1;
  const simpleAnn = hpr / years;
  const cagr = 1 + hpr > 0 ? Math.pow(1 + hpr, 1 / years) - 1 : NaN;
  const priceOnly = sell / buy - 1;

  return (
    <Figure
      title="Same trade, three ways to quote the return"
      caption="100 shares of a fictional company. Brokerage is charged on both the buy and the sell. Dividends are lumped at the end, as the workbook does."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Buy price (₹ per share)" value={buy} onChange={setBuy} min={100} max={500} step={5} />
          <Slider label="Sell price (₹ per share)" value={sell} onChange={setSell} min={50} max={600} step={5} />
          <Slider label="Dividends over the whole hold (₹ per share)" value={div} onChange={setDiv} min={0} max={30} step={1} />
          <Slider label="Holding period (years)" value={years} onChange={setYears} min={0.5} max={10} step={0.5} />
          <Slider label="Brokerage per leg (%)" value={brk} onChange={setBrk} min={0} max={1} step={0.05} format={(v) => v.toFixed(2)} />
        </ControlGrid>
      }
    >
      <Readouts cols={3}>
        <Readout label="Total cost" value={inr(cost)} sub="price × shares + brokerage" />
        <Readout label="Total returns" value={inr(total)} sub="sale proceeds + dividends" />
        <Readout label="Holding period return" value={p2(hpr * 100)} color={hpr >= 0 ? C.green : C.red} sub="ignores time" />
        <Readout label="Simple annualised" value={p2(simpleAnn * 100)} color={C.orange} sub="HPR ÷ years" />
        <Readout label="CAGR" value={Number.isNaN(cagr) ? "n/a" : p2(cagr * 100)} color={C.blue} sub="compounded yearly" />
        <Readout label="Price-only gain" value={p2(priceOnly * 100)} sub="dividends left out" />
      </Readouts>
      <ExcelLine>
        =(End/Start)^(1/{years})-1 &nbsp;or&nbsp; =RRI({years}, {Math.round(cost)}, {Math.round(total)}) &nbsp;or&nbsp; =RATE({years}, 0, -{Math.round(cost)}, {Math.round(total)})
      </ExcelLine>
      <p className="mt-2 text-sm" style={{ color: C.muted }}>
        Drag the holding period: the holding period return stays put, the annualised figures shrink as years grow. Over more than one year simple annualising
        overstates the yearly return compared with CAGR, because it ignores compounding.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 1b. XIRR by Newton's method                                         */
/* ------------------------------------------------------------------ */

type Flow = { label: string; d: number; v: number };
const day = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / 86400000);

function xnpv(rate: number, flows: Flow[]): number {
  const t0 = flows[0].d;
  return flows.reduce((s, f) => s + f.v / Math.pow(1 + rate, (f.d - t0) / 365), 0);
}
function xnpvSlope(rate: number, flows: Flow[]): number {
  const t0 = flows[0].d;
  return flows.reduce((s, f) => {
    const t = (f.d - t0) / 365;
    return s - (t * f.v) / Math.pow(1 + rate, t + 1);
  }, 0);
}
function newtonTrace(flows: Flow[]): { guesses: number[]; rate: number } {
  let r = 0.1;
  const guesses = [r];
  for (let k = 0; k < 40; k++) {
    const next = r - xnpv(r, flows) / xnpvSlope(r, flows);
    if (!Number.isFinite(next) || next <= -0.99) break;
    r = next;
    guesses.push(r);
    if (Math.abs(xnpv(r, flows)) < 1e-7) break;
  }
  return { guesses, rate: r };
}

export function XirrWorkbench() {
  const [finalValue, setFinalValue] = useState(58000);
  const [withDiv, setWithDiv] = useState(false);

  const flows: Flow[] = useMemo(() => {
    const f: Flow[] = [
      { label: "SIP 1", d: day(2024, 1, 5), v: -10000 },
      { label: "SIP 2", d: day(2024, 4, 5), v: -10000 },
      { label: "SIP 3", d: day(2024, 7, 5), v: -10000 },
      { label: "SIP 4", d: day(2024, 10, 5), v: -10000 },
      { label: "SIP 5", d: day(2025, 1, 5), v: -10000 },
    ];
    if (withDiv) f.push({ label: "Dividend", d: day(2024, 12, 10), v: 1200 });
    f.sort((a, b) => a.d - b.d);
    f.push({ label: "Sold at", d: day(2025, 7, 5), v: finalValue });
    return f;
  }, [finalValue, withDiv]);

  const { guesses, rate } = newtonTrace(flows);
  const invested = 50000;
  const gain = finalValue + (withDiv ? 1200 : 0) - invested;
  const spanYears = (flows[flows.length - 1].d - flows[0].d) / 365;
  const naive = Math.pow((finalValue + (withDiv ? 1200 : 0)) / invested, 1 / spanYears) - 1;
  const date = (d: number) => new Date(d * 86400000).toISOString().slice(0, 10);

  return (
    <Figure
      title="Irregular cash flows: XIRR"
      caption="Five quarterly purchases of a fictional fund and one sale. The direct CAGR formula cannot handle this; XIRR finds the one yearly rate that makes the discounted flows add to zero."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Value when sold on 5 Jul 2025" value={finalValue} onChange={setFinalValue} min={48000} max={70000} step={500} format={(v) => inr(v)} />
          <Toggle label="Add a ₹ 1,200 dividend on 10 Dec 2024" checked={withDiv} onChange={setWithDiv} />
        </ControlGrid>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ color: C.muted }}>
              <th className="py-1 pr-3 text-left font-medium">Flow</th>
              <th className="py-1 pr-3 text-left font-medium">Date</th>
              <th className="py-1 pr-3 text-right font-medium">Amount</th>
              <th className="py-1 text-right font-medium">Years from first</th>
            </tr>
          </thead>
          <tbody>
            {flows.map((f) => (
              <tr key={f.label}>
                <td className="py-0.5 pr-3">{f.label}</td>
                <td className="py-0.5 pr-3 font-mono text-xs">{date(f.d)}</td>
                <td className="py-0.5 pr-3 text-right" style={{ color: f.v < 0 ? C.red : C.green }}>
                  {f.v < 0 ? "-" : "+"}
                  {inr(Math.abs(f.v))}
                </td>
                <td className="py-0.5 text-right font-mono text-xs">{n2((f.d - flows[0].d) / 365)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Readouts cols={3}>
        <Readout label="Money in / net gain" value={`${inr(invested)} / ${gain >= 0 ? "+" : "-"}${inr(Math.abs(gain))}`} />
        <Readout label="XIRR" value={p2(rate * 100)} color={C.blue} sub="yearly, dated flows" />
        <Readout label="Naive CAGR" value={p2(naive * 100)} color={C.orange} sub="as if all money went in on day 1" />
      </Readouts>
      <p className="mt-2 text-sm" style={{ color: C.muted }}>
        Newton&apos;s method starts from a guess of 10% and repeats: new rate = old rate − NPV ÷ slope. The guesses it tried:{" "}
        <span className="font-mono text-xs">{guesses.map((g) => p2(g * 100)).join(" → ")}</span>
      </p>
      <p className="text-sm" style={{ color: C.muted }}>
        The naive figure treats every rupee as invested for the full span, so it understates the true rate (most money went in later). XIRR counts each rupee for
        the days it was really invested.
      </p>
      <ExcelLine>=XIRR(amounts, dates) &nbsp; (outflows negative, inflows positive; the first date must be the earliest)</ExcelLine>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2a. Sort the risks                                                  */
/* ------------------------------------------------------------------ */

const RISKS: { name: string; sys: boolean; why: string }[] = [
  { name: "Interest rate risk", sys: true, why: "A rate rise hits every bond and the whole equity market. No other asset escapes it." },
  { name: "Inflation risk", sys: true, why: "Rising prices erode purchasing power across all fixed-return investments." },
  { name: "Market risk", sys: true, why: "A broad price fall (recession, policy shock) drags nearly everything down together." },
  { name: "Exchange rate (currency) risk", sys: true, why: "A move in the rupee affects the whole economy, so the workbook files it as systematic." },
  { name: "Reinvestment risk", sys: true, why: "It depends on the general level of interest rates when coupons arrive." },
  { name: "Credit (default) risk", sys: false, why: "It belongs to one issuer. Hold many issuers and a single default hurts little." },
  { name: "Business risk", sys: false, why: "Swings in one company's operating income. Own firms in different businesses to dilute it." },
  { name: "Liquidity risk", sys: false, why: "It belongs to the specific security: some bonds trade thinly while others do not." },
];

export function RiskSorter() {
  const [picked, setPicked] = useState<Record<string, boolean | undefined>>({});
  const done = Object.keys(picked).length;
  const right = RISKS.filter((r) => picked[r.name] === r.sys).length;

  return (
    <Figure
      title="Systematic or unsystematic?"
      caption="Sort each risk the way the workbook does. Systematic = felt across investments and cannot be diversified away. Unsystematic = specific to a security or small group, and can be diversified away."
    >
      <div className="space-y-2">
        {RISKS.map((r) => {
          const a = picked[r.name];
          return (
            <div key={r.name} className="rounded-md border p-2" style={{ borderColor: C.grid }}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 text-sm font-medium max-sm:basis-full">{r.name}</span>
                <Button size="sm" variant={a === true ? "primary" : "secondary"} onClick={() => setPicked((p) => ({ ...p, [r.name]: true }))}>
                  Systematic
                </Button>
                <Button size="sm" variant={a === false ? "primary" : "secondary"} onClick={() => setPicked((p) => ({ ...p, [r.name]: false }))}>
                  Unsystematic
                </Button>
              </div>
              {a !== undefined && (
                <p className="mt-1 text-sm">
                  <Chip ok={a === r.sys}>{a === r.sys ? "Correct" : `No: it is ${r.sys ? "systematic" : "unsystematic"}`}</Chip> <span style={{ color: C.muted }}>{r.why}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="text-sm">
          Score: <b>{right}</b> / {done} answered
        </span>
        <Button size="sm" variant="ghost" onClick={() => setPicked({})}>
          Reset
        </Button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2b. Diversification                                                 */
/* ------------------------------------------------------------------ */

export function DiversificationLab() {
  const [mode, setMode] = useState("many");
  const [rho, setRho] = useState(0.3);
  const [w, setW] = useState(50);
  const [n, setN] = useState(5);
  const sA = 30;
  const sB = 20;
  const sStock = 30;

  const two = (wa: number, r: number) => {
    const a = wa;
    const b = 1 - wa;
    return Math.sqrt(a * a * sA * sA + b * b * sB * sB + 2 * a * b * r * sA * sB);
  };
  const many = (k: number, r: number) => sStock * Math.sqrt(1 / k + (1 - 1 / k) * r);
  const floor = sStock * Math.sqrt(Math.max(0, rho));

  return (
    <Figure
      title="Diversification: risk that disappears and risk that stays"
      caption="Standard deviation (SD) of portfolio return is the risk measure. Lower correlation means more of the risk cancels out."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="Show"
            value={mode}
            onChange={setMode}
            options={[
              { value: "many", label: "Many stocks" },
              { value: "two", label: "Two assets" },
            ]}
          />
          <Slider label="Correlation between assets" value={rho} onChange={setRho} min={-1} max={1} step={0.1} format={(v) => v.toFixed(1)} />
          {mode === "many" ? (
            <Slider label="Number of equal-weight stocks" value={n} onChange={setN} min={1} max={40} step={1} />
          ) : (
            <Slider label="Weight in Asset A (SD 30%) (%)" value={w} onChange={setW} min={0} max={100} step={5} />
          )}
        </ControlGrid>
      }
    >
      {mode === "many" ? (
        <>
          <Plot x={[0, 40]} y={[0, 32]} ariaLabel="Portfolio SD falls as the number of stocks rises, levelling off at a floor" xLabel="number of stocks" yLabel="portfolio SD (%)">
            {(s) => (
              <>
                <HLine s={s} y={floor} color={C.red} dash="4 4" />
                <FnPath s={s} f={(k) => many(Math.max(1, k), rho)} from={1} to={40} color={C.blue} />
                <Dot s={s} x={n} y={many(n, rho)} color={C.orange} r={5} title={`${n} stocks`} />
              </>
            )}
          </Plot>
          <Readouts cols={3}>
            <Readout label="Portfolio SD" value={p1(many(n, rho))} color={C.blue} sub={`${n} stocks, each SD 30%`} />
            <Readout label="Floor (systematic)" value={p1(floor)} color={C.red} sub="no number of stocks beats it" />
            <Readout label="Diversified away" value={p1(sStock - many(n, rho))} color={C.green} sub="unsystematic part so far" />
          </Readouts>
          <p className="mt-2 text-sm" style={{ color: C.muted }}>
            The dashed red line is the risk that stays however many stocks you add: the systematic part. Set the correlation to 1 and nothing is ever diversified away.
          </p>
        </>
      ) : (
        <>
          <Plot x={[0, 100]} y={[0, 32]} ariaLabel="Two-asset portfolio SD against weight in asset A" xLabel="weight in Asset A (%)" yLabel="portfolio SD (%)">
            {(s) => (
              <>
                <FnPath s={s} f={(x) => two(x / 100, 1)} from={0} to={100} color={C.faint} dash="4 4" />
                <FnPath s={s} f={(x) => two(x / 100, rho)} from={0} to={100} color={C.blue} />
                <Dot s={s} x={w} y={two(w / 100, rho)} color={C.orange} r={5} title={`${w}% in A`} />
              </>
            )}
          </Plot>
          <Readouts cols={3}>
            <Readout label="Portfolio SD" value={p1(two(w / 100, rho))} color={C.blue} sub={`A ${w}% / B ${100 - w}%`} />
            <Readout label="Weighted average SD" value={p1((w / 100) * sA + (1 - w / 100) * sB)} sub="what correlation 1 gives" />
            <Readout label="Risk removed" value={p1((w / 100) * sA + (1 - w / 100) * sB - two(w / 100, rho))} color={C.green} sub="by diversifying" />
          </Readouts>
          <p className="mt-2 text-sm" style={{ color: C.muted }}>
            The dashed line is the no-benefit case (correlation 1): portfolio SD is just the weighted average. Any correlation below 1 pulls the blue curve beneath it.
            Asset B has SD 20%.
          </p>
        </>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3a. SD arithmetic, beta as a slope, CAPM                            */
/* ------------------------------------------------------------------ */

const MARKET: number[] = (() => {
  const rng = mulberry32(2024);
  return Array.from({ length: 12 }, () => Math.round(randn(rng, 1, 4) * 10) / 10);
})();
const NOISE: number[] = (() => {
  const rng = mulberry32(77);
  return Array.from({ length: 12 }, () => Math.round(randn(rng, 0, 1.5) * 10) / 10);
})();
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function RiskMeasureLab() {
  const [sens, setSens] = useState(1.3);
  const [sample, setSample] = useState(true);
  const [rf, setRf] = useState(6);
  const [rm, setRm] = useState(12);

  const stock = MARKET.map((m, i) => Math.round((sens * m + NOISE[i]) * 10) / 10);
  const n = stock.length;
  const mean = stock.reduce((a, b) => a + b, 0) / n;
  const mMean = MARKET.reduce((a, b) => a + b, 0) / n;
  const devs = stock.map((x) => x - mean);
  const ss = devs.reduce((a, d) => a + d * d, 0);
  const denom = sample ? n - 1 : n;
  const variance = ss / denom;
  const sd = Math.sqrt(variance);
  const cov = stock.reduce((a, x, i) => a + (x - mean) * (MARKET[i] - mMean), 0) / (n - 1);
  const mVar = MARKET.reduce((a, m) => a + (m - mMean) * (m - mMean), 0) / (n - 1);
  const beta = cov / mVar;
  const alpha = mean - beta * mMean;
  const expected = rf + beta * (rm - rf);

  return (
    <Figure
      title="Measuring risk: standard deviation, then beta"
      caption="Twelve months of seeded returns for a fictional stock and a fictional market index (monthly %). The slider changes how strongly the stock follows the index."
    >
      <ControlGrid cols={2}>
        <Slider label="How strongly the stock follows the index" value={sens} onChange={setSens} min={0.4} max={2} step={0.1} format={(v) => v.toFixed(1)} />
        <Toggle label={sample ? "Sample SD (divide by n − 1)" : "Population SD (divide by n)"} checked={sample} onChange={setSample} />
      </ControlGrid>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ color: C.muted }}>
                <th className="py-1 text-left font-medium">Month</th>
                <th className="py-1 text-right font-medium">Index</th>
                <th className="py-1 text-right font-medium">Stock</th>
                <th className="py-1 text-right font-medium">Stock − mean</th>
                <th className="py-1 text-right font-medium">Squared</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((x, i) => (
                <tr key={MONTHS[i]}>
                  <td className="py-0.5">{MONTHS[i]}</td>
                  <td className="py-0.5 text-right font-mono">{MARKET[i].toFixed(1)}</td>
                  <td className="py-0.5 text-right font-mono">{x.toFixed(1)}</td>
                  <td className="py-0.5 text-right font-mono">{devs[i].toFixed(2)}</td>
                  <td className="py-0.5 text-right font-mono">{(devs[i] * devs[i]).toFixed(2)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="pt-1">Total</td>
                <td />
                <td className="pt-1 text-right font-mono">{(mean * n).toFixed(1)}</td>
                <td />
                <td className="pt-1 text-right font-mono">{ss.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
          <Plot x={[-12, 14]} y={[-28, 28]} ariaLabel="Scatter of stock returns against index returns with the beta regression line" xLabel="index return (%)" yLabel="stock return (%)" grid>
            {(s) => (
              <>
                <FnPath s={s} f={(x) => alpha + beta * x} from={-12} to={14} color={C.blue} />
                {MARKET.map((m, i) => (
                  <Dot key={MONTHS[i]} s={s} x={m} y={stock[i]} r={4} color={C.orange} title={`${MONTHS[i]}: index ${m}, stock ${stock[i]}`} />
                ))}
              </>
            )}
          </Plot>
          <p className="text-xs" style={{ color: C.muted }}>
            The slope of the blue line is beta.
          </p>
        </div>
      </div>
      <Readouts cols={4}>
        <Readout label="Mean return" value={p2(mean)} sub="per month" />
        <Readout label={sample ? "Sample variance" : "Population variance"} value={n2(variance)} sub={`${n2(ss)} ÷ ${denom}`} />
        <Readout label="Standard deviation" value={p2(sd)} color={C.blue} sub="√variance" />
        <Readout label="Beta" value={n2(beta)} color={C.orange} sub="covariance ÷ index variance" />
      </Readouts>
      <ExcelLine>
        =STDEV.S(stock) &nbsp; (population: =STDEV.P) &nbsp; | &nbsp; beta: =SLOPE(stock, index) &nbsp; = &nbsp; =COVARIANCE.S(stock,index)/VAR.S(index)
      </ExcelLine>
      <div className="mt-4 rounded-md border p-3" style={{ borderColor: C.grid }}>
        <div className="mb-1 text-sm font-semibold">CAPM: what return does this beta justify?</div>
        <ControlGrid cols={2}>
          <Slider label="Risk-free rate (% a year)" value={rf} onChange={setRf} min={3} max={9} step={0.5} format={(v) => v.toFixed(1)} />
          <Slider label="Expected market return (% a year)" value={rm} onChange={setRm} min={8} max={18} step={0.5} format={(v) => v.toFixed(1)} />
        </ControlGrid>
        <Readouts cols={3}>
          <Readout label="Market risk premium" value={p1(rm - rf)} sub="Rm − Rf" />
          <Readout label="Beta used" value={n2(beta)} />
          <Readout label="Expected return" value={p2(expected)} color={C.blue} sub={`${rf.toFixed(1)} + ${n2(beta)} × ${(rm - rf).toFixed(1)}`} />
        </Readouts>
        <ExcelLine>=Rf + Beta*(Rm − Rf)</ExcelLine>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3b. Sensitivity analysis and margin of safety                       */
/* ------------------------------------------------------------------ */

export function SensitivityMos() {
  const [d1, setD1] = useState(20);
  const [r, setR] = useState(12);
  const [g, setG] = useState(5);
  const [price, setPrice] = useState(210);
  const rs = [10, 11, 12, 13, 14];
  const gs = [3, 4, 5, 6, 7];
  const val = (rr: number, gg: number) => d1 / ((rr - gg) / 100);
  const v = val(r, g);
  const gap = v - price;
  const lo = val(14, 3);
  const hi = val(10, 7);

  return (
    <Figure
      title="Sensitivity analysis, then the margin of safety"
      caption="A toy model of a fictional share worth next year's dividend ÷ (discount rate − growth). Change one input and watch the value move, then compare value with the market price."
    >
      <ControlGrid cols={2}>
        <Slider label="Next year's dividend (₹ per share)" value={d1} onChange={setD1} min={10} max={40} step={1} />
        <Slider label="Discount rate, from the risk assessment (%)" value={r} onChange={setR} min={10} max={14} step={1} />
        <Slider label="Dividend growth (% a year)" value={g} onChange={setG} min={3} max={7} step={1} />
        <Slider label="Market price (₹ per share)" value={price} onChange={setPrice} min={100} max={500} step={5} />
      </ControlGrid>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-center text-xs">
          <thead>
            <tr>
              <th className="p-1 text-left font-medium" style={{ color: C.muted }}>
                growth ↓ / rate →
              </th>
              {rs.map((x) => (
                <th key={x} className="p-1 font-medium" style={{ color: C.muted }}>
                  {x}%
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {gs.map((gg) => (
              <tr key={gg}>
                <td className="p-1 text-left font-medium" style={{ color: C.muted }}>
                  {gg}%
                </td>
                {rs.map((rr) => {
                  const cell = val(rr, gg);
                  const on = rr === r && gg === g;
                  const t = (cell - lo) / (hi - lo);
                  return (
                    <td
                      key={rr}
                      className="p-1 font-mono"
                      style={{
                        backgroundColor: `rgba(34, 120, 200, ${(0.08 + 0.4 * Math.min(1, Math.max(0, t))).toFixed(2)})`,
                        outline: on ? `2px solid ${C.orange}` : "none",
                        fontWeight: on ? 700 : 400,
                      }}
                    >
                      {Math.round(cell)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Readouts cols={4}>
        <Readout label="Value (this case)" value={inr(v)} color={C.blue} />
        <Readout label="Worst / best corner" value={`${Math.round(lo)} / ${Math.round(hi)}`} sub="14% & 3% vs 10% & 7%" />
        <Readout label="Margin of safety" value={`${gap >= 0 ? "" : "-"}${inr(Math.abs(gap))}`} color={gap > 0 ? C.green : C.red} sub="value − price" />
        <Readout label="As % of value" value={p1((gap / v) * 100)} color={gap > 0 ? C.green : C.red} />
      </Readouts>
      <p className="mt-2 text-sm" style={{ color: C.muted }}>
        {gap > 0
          ? "The price is below this case's value: there is a cushion against being wrong about the inputs."
          : "The price is at or above this case's value: no cushion at all."}{" "}
        Try the worst-case corner (14% rate, 3% growth): does the price still sit below value? That is what a wide margin of safety means.
      </p>
      <ExcelLine>
        Value =D1/(r-g) &nbsp; | &nbsp; for the grid use Data → What-If Analysis → Data Table, or copy the formula across with $ anchors
      </ExcelLine>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4a. Risk-adjusted returns                                           */
/* ------------------------------------------------------------------ */

const FUNDS = [
  { name: "Godavari Equity Fund", ret: 15, sd: 18, beta: 1.2 },
  { name: "Mahanadi Balanced Fund", ret: 13, sd: 12, beta: 0.7 },
  { name: "Tungabhadra Focus Fund", ret: 14, sd: 22, beta: 0.85 },
];

function ranks(vals: number[]): number[] {
  return vals.map((v) => 1 + vals.filter((o) => o > v).length);
}

export function RiskAdjustedLab() {
  const [rf, setRf] = useState(6);
  const [rm, setRm] = useState(12);
  const [ret, setRet] = useState<number[]>(FUNDS.map((f) => f.ret));

  const rows = FUNDS.map((f, i) => {
    const R = ret[i];
    return {
      ...f,
      R,
      sharpe: (R - rf) / f.sd,
      treynor: (R - rf) / f.beta,
      jensen: R - (rf + f.beta * (rm - rf)),
    };
  });
  const rS = ranks(rows.map((x) => x.sharpe));
  const rT = ranks(rows.map((x) => x.treynor));
  const rJ = ranks(rows.map((x) => x.jensen));
  const differ = rS.some((v, i) => v !== rT[i] || v !== rJ[i]);

  return (
    <Figure
      title="Same funds, three yardsticks"
      caption="Three fictional funds. Raw return alone ranks Godavari first, but returns must be judged against the risk taken."
    >
      <ControlGrid cols={2}>
        <Slider label="Risk-free rate (%)" value={rf} onChange={setRf} min={3} max={9} step={0.5} format={(v) => v.toFixed(1)} />
        <Slider label="Market return (%)" value={rm} onChange={setRm} min={8} max={18} step={0.5} format={(v) => v.toFixed(1)} />
        {FUNDS.map((f, i) => (
          <Slider
            key={f.name}
            label={`${f.name} return (%)`}
            value={ret[i]}
            onChange={(v) => setRet((p) => p.map((o, j) => (j === i ? v : o)))}
            min={8}
            max={22}
            step={0.5}
            format={(v) => v.toFixed(1)}
          />
        ))}
      </ControlGrid>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ color: C.muted }}>
              <th className="py-1 pr-2 text-left font-medium">Fund</th>
              <th className="py-1 pr-2 text-right font-medium">Return</th>
              <th className="py-1 pr-2 text-right font-medium">SD</th>
              <th className="py-1 pr-2 text-right font-medium">Beta</th>
              <th className="py-1 pr-2 text-right font-medium">Sharpe</th>
              <th className="py-1 pr-2 text-right font-medium">Treynor</th>
              <th className="py-1 text-right font-medium">Jensen α</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x, i) => (
              <tr key={x.name}>
                <td className="py-1 pr-2">{x.name}</td>
                <td className="py-1 pr-2 text-right font-mono">{x.R.toFixed(1)}%</td>
                <td className="py-1 pr-2 text-right font-mono">{x.sd}%</td>
                <td className="py-1 pr-2 text-right font-mono">{x.beta.toFixed(2)}</td>
                <td className="py-1 pr-2 text-right font-mono">
                  {n2(x.sharpe)} <span style={{ color: C.muted }}>#{rS[i]}</span>
                </td>
                <td className="py-1 pr-2 text-right font-mono">
                  {n2(x.treynor)} <span style={{ color: C.muted }}>#{rT[i]}</span>
                </td>
                <td className="py-1 text-right font-mono">
                  {x.jensen >= 0 ? "+" : ""}
                  {n2(x.jensen)}% <span style={{ color: C.muted }}>#{rJ[i]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm" style={{ color: C.muted }}>
        {differ
          ? "The three measures do not agree on the order: they punish different kinds of risk. Sharpe divides by total risk (SD), Treynor and Jensen use only systematic risk (beta)."
          : "Here all three rank the funds alike. Drag a return or the market return until they disagree."}
      </p>
      <ExcelLine>
        Sharpe =(R-Rf)/SD &nbsp; | &nbsp; Treynor =(R-Rf)/Beta &nbsp; | &nbsp; Jensen =R-(Rf+Beta*(Rm-Rf))
      </ExcelLine>
      <p className="mt-2 text-sm">
        <b>Which to use?</b> Sharpe suits an investor who has most of their wealth in one investment (not well diversified), so total risk matters. Treynor
        suits one who is well diversified across assets, where only systematic risk matters. Jensen&apos;s alpha is the return left after CAPM&apos;s expected return is
        taken out.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4b. Equity versus bond return                                       */
/* ------------------------------------------------------------------ */

export function EquityBondCompare() {
  const [bond, setBond] = useState(7.5);
  const [dy, setDy] = useState(1.5);
  const [growth, setGrowth] = useState(9);
  const equity = dy + growth;
  const premium = equity - bond;

  return (
    <Figure
      title="Weigh the expected return on shares against the return on bonds"
      caption="The workbook's idea (attributed to Warren Buffett): compare what shares are likely to return with what bonds pay at the moment you commit money. The equity side here is a rough yardstick: dividend yield plus expected yearly price growth."
    >
      <ControlGrid cols={3}>
        <Slider label="Bond yield (% a year)" value={bond} onChange={setBond} min={4} max={11} step={0.25} format={(v) => v.toFixed(2)} />
        <Slider label="Dividend yield on the share (%)" value={dy} onChange={setDy} min={0} max={5} step={0.25} format={(v) => v.toFixed(2)} />
        <Slider label="Expected price growth (% a year)" value={growth} onChange={setGrowth} min={0} max={16} step={0.5} format={(v) => v.toFixed(1)} />
      </ControlGrid>
      <Readouts cols={3}>
        <Readout label="Bond: nearly all coupon" value={p2(bond)} color={C.blue} sub="pre-defined" />
        <Readout label="Equity: mostly appreciation" value={p2(equity)} color={C.orange} sub={`${p2(dy)} dividend + ${p1(growth)} growth`} />
        <Readout label="Equity minus bond" value={`${premium >= 0 ? "+" : ""}${n2(premium)}%`} color={premium > 0 ? C.green : C.red} sub="extra for the risk" />
      </Readouts>
      <p className="mt-2 text-sm" style={{ color: C.muted }}>
        {premium > 0
          ? "Equity looks higher on paper, but its dividend and growth are uncertain while the coupon is not: the gap has to pay for that risk."
          : "Equity's expected return is not above the bond's: with that setting the risk of shares is not being paid for."}{" "}
        Notice how little of equity&apos;s return is dividend; in a bond it is nearly all of it.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5a. Behavioural bias match                                          */
/* ------------------------------------------------------------------ */

const BIASES = ["Loss aversion", "Confirmation bias", "Ownership bias", "Gambler's fallacy", "Winner's curse", "Herd mentality", "Anchoring", "Projection bias"];

const SCENARIOS: { text: string; bias: string; note: string }[] = [
  {
    text: "Dev's own analysis says equity fits his ten-year goal. Yet after reading headlines about a market dip, he leaves his money in a savings account and checks his tiny loss every morning.",
    bias: "Loss aversion",
    note: "The pain of a loss is felt much more strongly than the pleasure of a similar gain, so he does nothing.",
  },
  {
    text: "Nisha bought a textile stock expecting cotton prices to fall. They rose. She now says she owns it for export orders and reads only posts that praise the company.",
    bias: "Confirmation bias",
    note: "She seeks reasons that support the decision already made, and swaps the reason when the first one fails.",
  },
  {
    text: "Raghav admits he would not buy Sagar Tea at today's price. But it is his share, so he feels it must be worth more than the market says, and he will not sell.",
    bias: "Ownership bias",
    note: "Things we own seem more valuable (the endowment effect), so he holds a position he would not buy.",
  },
  {
    text: "A stock has closed higher six days in a row. Kiran sells everything, sure that a down day is now due.",
    bias: "Gambler's fallacy",
    note: "Reading a pattern into random events: the past run does not oblige the next day to reverse.",
  },
  {
    text: "Two bidders want a large block of shares. Arjun keeps raising his bid until he wins, paying far above his own estimate of value.",
    bias: "Winner's curse",
    note: "He wins the contest but overpays: a victory in behaviour, possibly a loss in money.",
  },
  {
    text: "Lakshmi knows nothing about a small-cap stock. She buys because friends and forums are all buying and it has doubled, just when it is overheated.",
    bias: "Herd mentality",
    note: "Following others in the belief that they know more. It feeds bubbles and crashes.",
  },
  {
    text: "Sunita calls a stock cheap because it traded at ₹ 900 a year ago. Since then its profits have collapsed, but she dismisses the new results.",
    bias: "Anchoring",
    note: "She leans on the first number she saw and treats new information as irrelevant.",
  },
  {
    text: "After three excellent years, Prakash assumes the next ten will be just as good and ignores the weaker decades before.",
    bias: "Projection bias",
    note: "The recent past is projected far into the future, forgetting the distant past.",
  },
];

export function BiasMatch() {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const sc = SCENARIOS[Math.min(i, SCENARIOS.length - 1)];
  const got = answers[i];
  const score = SCENARIOS.filter((s, k) => answers[k] === s.bias).length;
  const answered = Object.keys(answers).length;

  return (
    <Figure title="Name the bias" caption="Eight short stories about fictional investors. Pick the bias that explains each one.">
      <div className="mb-2 text-xs" style={{ color: C.muted }}>
        Story {i + 1} of {SCENARIOS.length} · score {score}/{answered}
      </div>
      <p className="rounded-md border p-3 text-sm" style={{ borderColor: C.grid }}>
        {sc.text}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {BIASES.map((b) => (
          <Button
            key={b}
            size="sm"
            variant={got === b ? "primary" : "secondary"}
            disabled={got !== undefined}
            onClick={() => setAnswers((p) => ({ ...p, [i]: b }))}
          >
            {b}
          </Button>
        ))}
      </div>
      {got !== undefined && (
        <p className="mt-3 text-sm">
          <Chip ok={got === sc.bias}>{got === sc.bias ? "Correct" : `It is ${sc.bias}`}</Chip> <span style={{ color: C.muted }}>{sc.note}</span>
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="secondary" disabled={i === 0} onClick={() => setI((k) => Math.max(0, k - 1))}>
          Previous
        </Button>
        <Button size="sm" variant="primary" disabled={i >= SCENARIOS.length - 1} onClick={() => setI((k) => Math.min(SCENARIOS.length - 1, k + 1))}>
          Next
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setAnswers({});
            setI(0);
          }}
        >
          Restart
        </Button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5b. Liquidity                                                       */
/* ------------------------------------------------------------------ */

const ASKS: [number, number][] = [
  [250.2, 200],
  [250.4, 300],
  [250.8, 500],
  [251.5, 800],
];
const BIDS: [number, number][] = [
  [250.0, 300],
  [249.8, 400],
  [249.4, 600],
  [248.5, 900],
];

function walk(book: [number, number][], qty: number): { avg: number; filled: number } {
  let left = qty;
  let cost = 0;
  for (const [px, q] of book) {
    const take = Math.min(left, q);
    cost += take * px;
    left -= take;
    if (left <= 0) break;
  }
  const filled = qty - Math.max(0, left);
  return { avg: filled > 0 ? cost / filled : NaN, filled };
}

export function LiquidityLab() {
  const [total, setTotal] = useState(400);
  const [promoter, setPromoter] = useState(50);
  const [traded, setTraded] = useState(300);
  const [price, setPrice] = useState(250);
  const [qty, setQty] = useState(600);
  const [side, setSide] = useState("buy");

  const free = (total * (100 - promoter)) / 100;
  const turnover = traded / free;
  const mcap = (total * price) / 100; // lakh shares × ₹ = ₹ lakh; ÷100 = ₹ crore
  const tradedValue = (traded * price) / 100;
  const tvt = tradedValue / mcap;

  const bestBid = BIDS[0][0];
  const bestAsk = ASKS[0][0];
  const mid = (bestBid + bestAsk) / 2;
  const spread = bestAsk - bestBid;
  const fill = side === "buy" ? walk(ASKS, qty) : walk(BIDS, qty);
  const impact = fill.filled > 0 ? (Math.abs(fill.avg - mid) / mid) * 100 : NaN;

  return (
    <Figure
      title="How liquid is the share?"
      caption="Two workbook ratios (set the numbers) and, below, an order book to see what a large order costs."
    >
      <ControlGrid cols={2}>
        <Slider label="Total shares (lakh)" value={total} onChange={setTotal} min={100} max={800} step={50} />
        <Slider label="Promoter holding (%)" value={promoter} onChange={setPromoter} min={0} max={75} step={5} />
        <Slider label="Shares traded in the year (lakh)" value={traded} onChange={setTraded} min={20} max={900} step={20} />
        <Slider label="Average price (₹)" value={price} onChange={setPrice} min={50} max={500} step={10} />
      </ControlGrid>
      <Readouts cols={4}>
        <Readout label="Free float" value={`${free} lakh`} sub="non-promoter shares" />
        <Readout label="Stock turnover ratio" value={`${n2(turnover)} ×`} color={C.blue} sub="traded ÷ free float" />
        <Readout label="Traded value" value={`₹ ${Math.round(tradedValue)} cr`} sub={`price × ${traded} lakh`} />
        <Readout label="Traded value turnover" value={`${n2(tvt)} ×`} color={C.orange} sub={`÷ market cap ₹ ${Math.round(mcap)} cr`} />
      </Readouts>
      <ExcelLine>=Traded_shares/(Total_shares*(1-Promoter%)) &nbsp; | &nbsp; =Traded_value/Market_cap</ExcelLine>

      <div className="mt-5 text-sm font-semibold">Bonus (not in the workbook): reading an order book</div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <table className="text-sm">
          <thead>
            <tr style={{ color: C.muted }}>
              <th className="text-left font-medium">Asks (sellers)</th>
              <th className="text-right font-medium">Qty</th>
            </tr>
          </thead>
          <tbody>
            {[...ASKS].reverse().map(([px, q]) => (
              <tr key={px} style={{ color: C.red }}>
                <td className="font-mono">{px.toFixed(2)}</td>
                <td className="text-right font-mono">{q}</td>
              </tr>
            ))}
            {BIDS.map(([px, q]) => (
              <tr key={px} style={{ color: C.green }}>
                <td className="font-mono">{px.toFixed(2)}</td>
                <td className="text-right font-mono">{q}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={2} className="text-xs" style={{ color: C.muted }}>
                Bids (buyers) are the green rows
              </td>
            </tr>
          </tbody>
        </table>
        <div>
          <Segmented
            label="Your order"
            value={side}
            onChange={setSide}
            options={[
              { value: "buy", label: "Buy" },
              { value: "sell", label: "Sell" },
            ]}
          />
          <Slider label="Order size (shares)" value={qty} onChange={setQty} min={100} max={2000} step={100} />
        </div>
      </div>
      <Readouts cols={4}>
        <Readout label="Bid-ask spread" value={`₹ ${n2(spread)}`} sub={`${n2((spread / mid) * 100)}% of mid ${n2(mid)}`} />
        <Readout label="Filled" value={`${fill.filled} of ${qty}`} sub="book depth shown" />
        <Readout label="Average price" value={Number.isNaN(fill.avg) ? "n/a" : n2(fill.avg)} />
        <Readout label="Impact cost" value={Number.isNaN(impact) ? "n/a" : `${n2(impact)}%`} color={C.red} sub="|avg − mid| ÷ mid" />
      </Readouts>
      <p className="mt-2 text-sm" style={{ color: C.muted }}>
        A thin book makes big orders walk up (or down) the ladder, so the price you get drifts away from the mid price. Liquid shares have a tight spread and a deep
        book.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Exam drill                                                          */
/* ------------------------------------------------------------------ */

type Fact = { q: string; a: string; d: string[]; sol: string };

const FACTS: Fact[] = [
  {
    q: "Which of these risks does the workbook class as systematic?",
    a: "Interest rate risk",
    d: ["Credit risk", "Business risk", "Liquidity risk", "Default risk of one issuer"],
    sol: "Systematic: market, inflation, exchange rate, interest rate and reinvestment risk. Credit, business and liquidity risk are unsystematic.",
  },
  {
    q: "Which of these risks is unsystematic?",
    a: "Liquidity risk",
    d: ["Inflation risk", "Market risk", "Reinvestment risk", "Exchange rate risk"],
    sol: "Credit, business and liquidity risks belong to specific securities, so they can be diversified away.",
  },
  {
    q: "Systematic risk is also called:",
    a: "Undiversifiable risk",
    d: ["Diversifiable risk", "Specific risk", "Default risk", "Company-level risk"],
    sol: "It cannot be eliminated by adding more assets, because it affects all investments.",
  },
  {
    q: "Inflation risk is highest in:",
    a: "Fixed-return instruments such as bonds and fixed deposits",
    d: ["Equity shares", "Companies that can raise their selling prices", "Instruments whose payouts rise with prices", "Short-term trading positions"],
    sol: "Interest and principal are fixed in rupee terms, so inflation erodes their real value. Shares fare better because company profits tend to rise with prices.",
  },
  {
    q: "When market interest rates fall, existing bond prices:",
    a: "Rise",
    d: ["Fall", "Stay unchanged", "Rise only for zero-coupon bonds", "Move only if the issuer's rating changes"],
    sol: "Bond prices and interest rates move in opposite directions.",
  },
  {
    q: "After rates change, an old bond's price adjusts until:",
    a: "The IRR of its cash flows is about the prevailing market yield",
    d: ["Its coupon equals the new coupon", "Its price equals face value", "Its credit rating improves", "Its call date arrives"],
    sol: "Buyers and sellers push the price until yields on old and new bonds are aligned.",
  },
  {
    q: "Business risk is usually measured as:",
    a: "The standard deviation of EBIT or EBITDA",
    d: ["The beta of the share", "The bond's modified duration", "The credit rating symbol", "The company's free float"],
    sol: "Business risk is volatility of operating income.",
  },
  {
    q: "Market risk affects investments that:",
    a: "Have an active secondary market and trade at current prices",
    d: ["Are bank fixed deposits", "Pay a pre-defined sum at maturity only", "Are small savings schemes", "Cannot be sold before maturity"],
    sol: "Deposits and small savings schemes are not marketable, so they carry no market risk (and also no market-driven gain).",
  },
  {
    q: "A credit rating of D indicates:",
    a: "Default",
    d: ["The highest creditworthiness", "A stable outlook", "A short-term instrument", "A call option on the bond"],
    sol: "AAA and A1 are the highest grades; D means default. SEBI standardised the symbols.",
  },
  {
    q: "According to the workbook, a sovereign government's borrowing in its own currency has:",
    a: "No default risk, as it can tax or create currency",
    d: ["The highest default risk", "The same credit risk as a corporate", "Default risk only on short-term paper", "No interest rate risk"],
    sol: "All other borrowings carry credit risk.",
  },
  {
    q: "Call risk is most prevalent when interest rates are:",
    a: "Falling",
    d: ["Rising", "Constant", "Negative only", "Unrelated to the rate cycle"],
    sol: "Issuers redeem high-coupon bonds early and refinance at lower rates. It goes hand in hand with reinvestment risk.",
  },
  {
    q: "Reinvestment risk increases when interest rates:",
    a: "Fall",
    d: ["Rise", "Stay the same", "Are fixed by law", "Are above the inflation rate"],
    sol: "Coupons received must be reinvested at lower rates. Choosing the cumulative option protects against it.",
  },
  {
    q: "Risk from nationalisation, tax changes or licensing is:",
    a: "Political risk",
    d: ["Credit risk", "Liquidity risk", "Call risk", "Reinvestment risk"],
    sol: "Governments can change laws, so almost all businesses face political risk.",
  },
  {
    q: "Which measure of risk is paired correctly with what it measures?",
    a: "Modified duration: a bond's price sensitivity to rate changes",
    d: ["Beta: a bond's price sensitivity to rate changes", "Delta: the systematic risk of a share", "Standard deviation: sensitivity to the index", "VaR: sensitivity of an option to its underlying"],
    sol: "Beta = sensitivity to the index; modified duration = interest rate risk; delta = option sensitivity to the underlying.",
  },
  {
    q: "A portfolio's VaR (1%) is 12%. This means:",
    a: "With 99% confidence the loss will not exceed 12%",
    d: ["The portfolio loses 12% every year", "There is a 12% chance of any loss", "The portfolio will lose exactly 12% once in 100 days", "With 1% confidence the loss will not exceed 12%"],
    sol: "Confidence level = 1 − significance level = 99%.",
  },
  {
    q: "The sample standard deviation formula divides the sum of squared deviations by:",
    a: "n − 1",
    d: ["n", "n + 1", "n²", "the mean"],
    sol: "Then take the square root. The workbook uses the sample form.",
  },
  {
    q: "A stock with beta 1.2 when the market rises 15% is expected to rise about:",
    a: "18%",
    d: ["12.5%", "15%", "16.2%", "1.2%"],
    sol: "1.2 × 15% = 18%.",
  },
  {
    q: "Sensitivity analysis means:",
    a: "Changing one input of a model at a time, keeping the others constant, to see the effect on value",
    d: ["Changing every input at once", "Using only the most likely scenario", "Measuring the beta of a share", "Testing a bond's credit rating"],
    sol: "Scenario analysis adds best, worst and most-likely cases.",
  },
  {
    q: "The margin of safety is:",
    a: "The gap by which intrinsic value exceeds the price paid",
    d: ["The gap by which price exceeds value", "The share's beta minus one", "The risk-free rate over the market return", "The bid-ask spread"],
    sol: "Popularised by Benjamin Graham. It cushions errors in valuation but does not guarantee success.",
  },
  {
    q: "Which risk-adjusted measure suits an investor who is poorly diversified?",
    a: "Sharpe ratio",
    d: ["Treynor ratio", "Jensen's alpha", "Simple return", "Margin of safety"],
    sol: "Sharpe uses total risk (standard deviation). Treynor, with beta, suits well-diversified investors.",
  },
  {
    q: "The Treynor ratio divides the risk premium by:",
    a: "Beta",
    d: ["Standard deviation", "Variance", "Market return", "Free float"],
    sol: "Treynor = (R − Rf) ÷ β. Sharpe = (R − Rf) ÷ SD.",
  },
  {
    q: "An investor holds a falling stock and refuses to sell until it returns to the price she first paid, ignoring bad new results. This is mainly:",
    a: "Anchoring",
    d: ["Herd mentality", "Winner's curse", "Gambler's fallacy", "Projection bias"],
    sol: "Anchoring is relying on the first piece of information and ignoring newer facts.",
  },
  {
    q: "Buying a stock only because everyone else is buying it is:",
    a: "Herd mentality",
    d: ["Ownership bias", "Confirmation bias", "Loss aversion", "Winner's curse"],
    sol: "Herding often leads people in when markets are overheated.",
  },
  {
    q: "Predicting a reversal after a run of random outcomes is the:",
    a: "Gambler's fallacy",
    d: ["Winner's curse", "Projection bias", "Ownership bias", "Anchoring"],
    sol: "Random events have no obligation to balance out.",
  },
  {
    q: "Winning an auction after paying far more than the asset is worth is the:",
    a: "Winner's curse",
    d: ["Herd mentality", "Loss aversion", "Gambler's fallacy", "Confirmation bias"],
    sol: "A win in behaviour can be a loss in money.",
  },
  {
    q: "Studies cited in the workbook say the pain of a loss is about how strong compared with the pleasure of an equal gain?",
    a: "About twice as strong",
    d: ["About half as strong", "Equal", "About ten times as strong", "Not measurable"],
    sol: "That is loss aversion.",
  },
  {
    q: "CAGR is the accepted standard measure of return, except for:",
    a: "Periods shorter than one year",
    d: ["Periods longer than five years", "Equity investments", "Bond investments", "Investments with dividends"],
    sol: "For under a year, quote the holding period return or a simple annualised figure.",
  },
  {
    q: "For a series of dated, uneven cash flows you use:",
    a: "XIRR",
    d: ["The direct CAGR formula", "Simple annualising", "Sharpe ratio", "VaR"],
    sol: "XIRR takes amounts and dates.",
  },
  {
    q: "The stock turnover ratio is:",
    a: "Shares traded in the period ÷ free float shares",
    d: ["Shares traded ÷ total shares incl. promoters' shares", "Traded value ÷ book value", "Free float ÷ shares traded", "Market cap ÷ traded value"],
    sol: "Free float is the shares held by non-promoter shareholders. The traded value turnover ratio uses traded value ÷ market capitalisation.",
  },
  {
    q: "Bond returns come mainly from, and equity returns mainly from:",
    a: "Coupon income; price appreciation",
    d: ["Price appreciation; coupon income", "Dividends; coupon income", "Coupon income; coupon income", "Price appreciation; price appreciation"],
    sol: "Dividends are a small part of equity returns. Bond default risk is the primary risk in bonds.",
  },
];

function factQ(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const c = choices(rng, f.a, f.d);
  return { prompt: f.q, options: c.options, answer: c.answer, solution: f.sol };
}

function shuffle<T>(rng: Rng, arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function numChoice(rng: Rng, correct: number, wrong: number[], suffix: string) {
  const c = choices(rng, r2(correct), wrong.map(r2));
  return { options: c.options.map((v) => `${v}${suffix}`), answer: c.answer };
}

function cagrQ(rng: Rng): DrillQuestion {
  const n = pick(rng, [2, 3]);
  const r = n === 2 ? pick(rng, [10, 20, 30]) : pick(rng, [10, 20]);
  const start = 1000 * ri(rng, 1, 9);
  const ratio = Math.pow(1 + r / 100, n);
  const end = Math.round(start * ratio);
  const total = (end / start - 1) * 100;
  const o = numChoice(rng, r, [total / n, total, (Math.pow(end / start, 1 / (n + 1)) - 1) * 100], "%");
  return {
    prompt: `An investment of ${inr(start)} grows to ${inr(end)} in ${n} years, with no payouts in between. What is the CAGR?`,
    options: o.options,
    answer: o.answer,
    solution: `${end} ÷ ${start} = ${parseFloat(ratio.toFixed(4))}. Take the ${n}-th root: ${parseFloat(ratio.toFixed(4))}^(1/${n}) = ${1 + r / 100}. CAGR = ${r}%. Excel: =RRI(${n}, ${start}, ${end}).`,
    shortcut: "Total growth ÷ years (simple annualising) overstates CAGR.",
  };
}

function annualQ(rng: Rng): DrillQuestion {
  const a = pick(rng, [8, 12, 16, 20]);
  const m = pick(rng, [6, 9, 15, 18]);
  const hpr = (a * m) / 12;
  const comp = (Math.pow(1 + hpr / 100, 12 / m) - 1) * 100;
  const o = numChoice(rng, a, [hpr, hpr / m, comp], "%");
  return {
    prompt: `A holding period return of ${hpr}% was earned over ${m} months. What is the simple annualised return (no compounding)?`,
    options: o.options,
    answer: o.answer,
    solution: `Simple annualised = HPR ÷ months × 12 = ${hpr} ÷ ${m} × 12 = ${a}%.`,
  };
}

function sdQ(rng: Rng): DrillQuestion {
  const k = pick(rng, [2, 3, 4, 5]);
  const mean = ri(rng, 8, 14);
  const vals = shuffle(rng, [-k, -k, 0, k, k]).map((d) => mean + d);
  const o = numChoice(rng, k, [k * k, Math.sqrt((4 * k * k) / 5), k + 1], "%");
  return {
    prompt: `Five yearly returns of a share are ${vals.join("%, ")}%. What is the sample standard deviation (divide by n − 1)?`,
    options: o.options,
    answer: o.answer,
    solution: `Mean = ${mean}%. Deviations are −${k}, −${k}, 0, +${k}, +${k}; squares add up to ${4 * k * k}. Divide by 4: variance ${k * k}. Square root: ${k}%. Excel: =STDEV.S(...).`,
    shortcut: "Dividing by n (population) would give a smaller number: not the sample SD.",
  };
}

function betaQ(rng: Rng): DrillQuestion {
  const vr = pick(rng, [20, 40]);
  const b = pick(rng, [0.5, 0.8, 1.2, 1.5]);
  const cov = r2(b * vr);
  const o = numChoice(rng, b, [vr / cov, cov / Math.sqrt(vr), cov * vr / 100], "");
  return {
    prompt: `The covariance of a stock's returns with the market's is ${cov} and the variance of market returns is ${vr} (same units). What is the stock's beta?`,
    options: o.options,
    answer: o.answer,
    solution: `Beta = covariance ÷ market variance = ${cov} ÷ ${vr} = ${b}. Excel: =SLOPE(stock, market).`,
  };
}

function capmQ(rng: Rng): DrillQuestion {
  const rf = pick(rng, [5, 6, 7]);
  const prem = pick(rng, [5, 6, 8, 10]);
  const b = pick(rng, [0.5, 0.8, 1.2, 1.5]);
  const rm = rf + prem;
  const e = rf + b * prem;
  const o = numChoice(rng, e, [b * rm, rf + b * rm, rm, b * prem], "%");
  return {
    prompt: `The risk-free rate is ${rf}% and the expected market return is ${rm}%. By CAPM, what is the expected return of a stock with beta ${b}?`,
    options: o.options,
    answer: o.answer,
    solution: `Expected = Rf + β × (Rm − Rf) = ${rf} + ${b} × ${prem} = ${r2(e)}%.`,
    shortcut: "Beta multiplies the premium (Rm − Rf), not the whole market return.",
  };
}

function sharpeQ(rng: Rng): DrillQuestion {
  const sd = pick(rng, [10, 20, 25]);
  const ratio = pick(rng, [0.4, 0.6, 0.8, 1]);
  const rf = pick(rng, [5, 6, 7]);
  const ex = Math.round(ratio * sd);
  const R = rf + ex;
  const o = numChoice(rng, ratio, [R / sd, sd / ex, ex / (sd + rf)], "");
  return {
    prompt: `A fund returned ${R}% with a standard deviation of ${sd}%. The risk-free rate is ${rf}%. What is its Sharpe ratio?`,
    options: o.options,
    answer: o.answer,
    solution: `Sharpe = (R − Rf) ÷ SD = (${R} − ${rf}) ÷ ${sd} = ${ex} ÷ ${sd} = ${r2(ratio)}.`,
  };
}

function treynorQ(rng: Rng): DrillQuestion {
  const t = pick(rng, [5, 10, 15]);
  const b = pick(rng, [0.5, 0.8, 1.2, 1.5]);
  const rf = pick(rng, [5, 6, 7]);
  const ex = r2(t * b);
  const R = r2(rf + ex);
  const o = numChoice(rng, t, [R / b, ex, ex / (b + 1)], "%");
  return {
    prompt: `A portfolio returned ${R}% with beta ${b}; the risk-free rate is ${rf}%. What is its Treynor ratio (in % of excess return per unit of beta)?`,
    options: o.options,
    answer: o.answer,
    solution: `Treynor = (R − Rf) ÷ β = (${R} − ${rf}) ÷ ${b} = ${ex} ÷ ${b} = ${t}%.`,
  };
}

function caseletQ(rng: Rng, force?: number): DrillQuestion {
  return { ...caseletQPart(rng, force), caselet: true };
}

function caseletQPart(rng: Rng, force?: number): DrillQuestion {
  const rf = pick(rng, [6, 7]);
  const prem = pick(rng, [6, 8]);
  const b = pick(rng, [0.8, 1.2, 1.5]);
  const sd = pick(rng, [10, 20, 25]);
  const al = pick(rng, [-2, -1, 1, 2, 3]);
  const rm = rf + prem;
  const capm = rf + b * prem;
  const R = r2(capm + al);
  const ex = R - rf;
  const q = force ?? ri(rng, 0, 3);
  const block = `Narmada Growth Fund (fictional): return ${R}%, standard deviation ${sd}%, beta ${b}. Risk-free rate ${rf}%, expected market return ${rm}%.`;
  const sharpe = ex / sd;
  const treynor = ex / b;
  let ask = "";
  let ans = 0;
  let wrong: number[] = [];
  let suffix = "%";
  let sol = "";
  if (q === 0) {
    ask = "What is the Sharpe ratio?";
    ans = sharpe;
    wrong = [R / sd, treynor, ex / (sd * b)];
    suffix = "";
    sol = `(${R} − ${rf}) ÷ ${sd} = ${r2(ex)} ÷ ${sd} = ${r2(sharpe)}.`;
  } else if (q === 1) {
    ask = "What is the Treynor ratio (% per unit of beta)?";
    ans = treynor;
    wrong = [sharpe, R / b, ex];
    sol = `(${R} − ${rf}) ÷ ${b} = ${r2(ex)} ÷ ${b} = ${r2(treynor)}%.`;
  } else if (q === 2) {
    ask = "What return does CAPM expect for this fund?";
    ans = capm;
    wrong = [b * rm, rf + b * rm, rm];
    sol = `${rf} + ${b} × (${rm} − ${rf}) = ${rf} + ${r2(b * prem)} = ${r2(capm)}%.`;
  } else {
    ask = "What is Jensen's alpha?";
    ans = al;
    wrong = [R - rm, R - rf, -al];
    sol = `Alpha = actual − CAPM return = ${R} − ${r2(capm)} = ${al}%. (CAPM: ${rf} + ${b} × ${prem}.)`;
  }
  const o = numChoice(rng, ans, wrong, suffix);
  return {
    prompt: (
      <span>
        {block}
        <br />
        <b>{ask}</b>
      </span>
    ),
    options: o.options,
    answer: o.answer,
    solution: sol,
  };
}

function mosQ(rng: Rng): DrillQuestion {
  const v = pick(rng, [200, 400, 500, 800]);
  const d = pick(rng, [20, 25, 30, 40]);
  const p = (v * (100 - d)) / 100;
  const o = numChoice(rng, d, [((v - p) / p) * 100, 100 - d, d / 2], "%");
  return {
    prompt: `An analyst values a share at ${inr(v)} and it trades at ${inr(p)}. What is the margin of safety as a percentage of intrinsic value?`,
    options: o.options,
    answer: o.answer,
    solution: `Value − price = ${v} − ${p} = ${v - p}. As a share of value: ${v - p} ÷ ${v} = ${d}%.`,
    shortcut: "Divide the gap by value, not by price.",
  };
}

function turnoverQ(rng: Rng): DrillQuestion {
  const total = pick(rng, [100, 200]);
  const pro = pick(rng, [25, 40, 50, 60]);
  const free = (total * (100 - pro)) / 100;
  const ratio = pick(rng, [0.4, 0.8, 2, 3]);
  const traded = Math.round(ratio * free);
  const o = numChoice(rng, ratio, [traded / total, traded / (total - free), free / traded], " times");
  return {
    prompt: `A company has ${total} lakh shares, of which promoters hold ${pro}%. ${traded} lakh shares traded during the year. What is the stock turnover ratio?`,
    options: o.options,
    answer: o.answer,
    solution: `Free float = ${total} × ${100 - pro}% = ${free} lakh. Turnover = ${traded} ÷ ${free} = ${ratio} times.`,
  };
}

function realQ(rng: Rng): DrillQuestion {
  const c = pick(rng, [7, 8, 9, 10]);
  const i = pick(rng, [4, 5, 6, 7]);
  const real = c - i;
  const o = numChoice(rng, real, [c + i, i - c, c * i / 10], "%");
  return {
    prompt: `A bond pays a ${c}% coupon and inflation is ${i}%. Using the workbook's simple approach, what is the real return?`,
    options: o.options,
    answer: o.answer,
    solution: `Real return ≈ coupon − inflation = ${c} − ${i} = ${real}%. If inflation rose above the coupon it would turn negative.`,
  };
}

function betaMoveQ(rng: Rng): DrillQuestion {
  const b = pick(rng, [0.6, 0.8, 1.2, 1.4, 1.8]);
  const x = pick(rng, [5, 10, 15, 20]);
  const down = rng() < 0.5;
  const mv = r2(b * x) * (down ? -1 : 1);
  const o = numChoice(rng, mv, [x * (down ? -1 : 1) / b, -mv, x * (down ? -1 : 1)], "%");
  return {
    prompt: `A stock has a beta of ${b}. If the market ${down ? "falls" : "rises"} ${x}%, by how much is the stock expected to move?`,
    options: o.options,
    answer: o.answer,
    solution: `Expected move = beta × market move = ${b} × ${down ? "−" : ""}${x}% = ${mv}%.`,
  };
}

const NUMERIC = [cagrQ, annualQ, sdQ, betaQ, capmQ, sharpeQ, treynorQ, caseletQ, caseletQ, mosQ, turnoverQ, realQ, betaMoveQ];

export function genNism(rng: Rng): DrillQuestion {
  if (rng() < 0.45) return factQ(rng);
  return pick(rng, NUMERIC)(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseletQ(mulberry32(seed), k));
}
