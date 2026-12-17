"use client";

import { useMemo, useState } from "react";
import { Figure, Readouts, Readout } from "@/components/viz/figure";
import { ControlGrid, Slider, Toggle } from "@/components/viz/controls";
import { Plot, FnPath, Dot, Polyline, Legend, Label, VLine } from "@/components/viz/plot";
import { Heatmap } from "@/components/viz/matrix";
import { C, mix } from "@/components/viz/colors";
import { mulberry32, randn } from "@/lib/rng";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";

const num = (n: number) => Math.round(n).toLocaleString("en-US");
const num1 = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const rs = (n: number) => `${n < 0 ? "−" : ""}₹ ${num(Math.abs(n))}`;
const rs1 = (n: number) => `${n < 0 ? "−" : ""}₹ ${num1(Math.abs(n))}`;
const rs2 = (n: number) => `₹ ${n.toFixed(2)}`;
const pc = (n: number, d = 1) => `${n.toFixed(d)}%`;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

function Excel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
      <span className="font-semibold">In Excel: </span>
      <code className="break-all font-mono">{children}</code>
    </div>
  );
}

/* ------------------------------------------------------------------ 1. price vs value */

const DAYS = 80;

export function PriceValueFigure() {
  const [swing, setSwing] = useState(12);
  const [mos, setMos] = useState(20);
  const [showValue, setShowValue] = useState(true);

  const noise = useMemo(() => {
    const rng = mulberry32(2024);
    const out: number[] = [];
    let m = 0;
    for (let i = 0; i < DAYS; i++) {
      m = 0.9 * m + randn(rng) * 0.35;
      out.push(m);
    }
    return out;
  }, []);

  const data = useMemo(() => {
    return noise.map((z, i) => {
      const value = 100 * Math.pow(1.0012, i);
      const price = value * (1 + (swing / 100) * Math.max(-2.2, Math.min(2.2, z)));
      return { i, value, price, buy: value * (1 - mos / 100) };
    });
  }, [noise, swing, mos]);

  const last = data[data.length - 1];
  const below = data.filter((d) => d.price <= d.buy).length;
  const above = data.filter((d) => d.price > d.value).length;
  const gap = (last.price / last.value - 1) * 100;
  const verdict = gap < -5 ? "Looks under-priced" : gap > 5 ? "Looks over-priced" : "About fairly priced";
  const band = [...data.map((d) => [d.i, d.value] as [number, number]), ...[...data].reverse().map((d) => [d.i, d.buy] as [number, number])];

  return (
    <Figure
      title="One stock, two numbers"
      caption="Sahyadri Cement Ltd (made-up, seeded data). The value line drifts slowly; the price line is value plus the crowd's mood. Raise the mood swing and watch the price wander further from value."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Crowd mood swing" value={swing} onChange={setSwing} min={0} max={30} step={1} format={(v) => `${v}%`} />
          <Slider label="Margin of safety" value={mos} onChange={setMos} min={0} max={40} step={1} format={(v) => `${v}%`} />
          <Toggle label="Show the valuer's value line" checked={showValue} onChange={setShowValue} />
        </ControlGrid>
      }
    >
      <Plot x={[0, DAYS - 1]} y={[50, 150]} ariaLabel="Market price wandering around a slowly rising intrinsic value" xLabel="Day" yLabel="₹ per share" axes="frame">
        {(s) => (
          <>
            {showValue && mos > 0 && <Polyline s={s} points={band} closed color={C.green} fill={C.green} fillOpacity={0.12} width={0} />}
            {showValue && <Polyline s={s} points={data.map((d) => [d.i, d.value] as [number, number])} color={C.green} width={2.5} />}
            {showValue && mos > 0 && <Polyline s={s} points={data.map((d) => [d.i, d.buy] as [number, number])} color={C.green} dash="5 4" width={1.5} />}
            <Polyline s={s} points={data.map((d) => [d.i, d.price] as [number, number])} color={C.blue} width={2} />
          </>
        )}
      </Plot>
      <Legend items={[{ label: "Market price (known to all)", color: C.blue }, { label: "Estimated value (the valuer's view)", color: C.green }, { label: "Buy-below line (value less margin of safety)", color: C.green, dash: true }]} />
      <Readouts cols={4}>
        <Readout label="Price today" value={rs1(last.price)} color={C.blue} />
        <Readout label="Value today" value={rs1(last.value)} color={C.green} />
        <Readout label="Price vs value" value={`${gap >= 0 ? "+" : "−"}${Math.abs(gap).toFixed(1)}%`} sub={verdict} />
        <Readout label="Days below buy line" value={`${below} of ${DAYS}`} sub={`${above} days above value`} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. time value + bond */

function bondPrice(coupon: number, years: number, y: number, face = 1000) {
  let p = 0;
  for (let t = 1; t <= years; t++) p += (coupon * face) / Math.pow(1 + y, t);
  return p + face / Math.pow(1 + y, years);
}

export function TimeValueFigure() {
  const [amount, setAmount] = useState(1000);
  const [years, setYears] = useState(5);
  const [rate, setRate] = useState(10);

  const df = (r: number, n: number) => 1 / Math.pow(1 + r / 100, n);
  const pv = amount * df(rate, years);
  const bond = bondPrice(0.09, 10, rate / 100);
  const bondVerdict = Math.abs(bond - 1000) < 0.5 ? "= face value (coupon equals required return)" : bond > 1000 ? "above face: required return is below the 9% coupon" : "below face: required return is above the 9% coupon";

  return (
    <Figure
      title="What is a future rupee worth today?"
      caption="Drag the discount rate. The curve shows how much of ₹ 1 you keep today for each year of waiting. The bond on the right uses the same rate."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Cash flow in the future (₹)" value={amount} onChange={setAmount} min={100} max={5000} step={100} format={(v) => num(v)} />
          <Slider label="Years to wait" value={years} onChange={setYears} min={1} max={30} step={1} />
          <Slider label="Discount rate (required return)" value={rate} onChange={setRate} min={1} max={20} step={0.5} format={(v) => `${v}%`} />
        </ControlGrid>
      }
    >
      <Plot x={[0, 30]} y={[0, 1]} ariaLabel="Discount factor against years for three discount rates" xLabel="Years from today" yLabel="Discount factor" axes="frame" grid>
        {(s) => (
          <>
            <FnPath s={s} f={(x) => df(5, x)} color={C.faint} width={1.5} dash="4 4" />
            <FnPath s={s} f={(x) => df(15, x)} color={C.faint} width={1.5} dash="4 4" />
            <FnPath s={s} f={(x) => df(rate, x)} color={C.blue} width={3} />
            <VLine s={s} x={years} color={C.orange} dash="3 3" />
            <Dot s={s} x={years} y={df(rate, years)} color={C.orange} r={6} />
            <Label s={s} x={29.5} y={df(5, 29.5) + 0.04} anchor="end" color={C.muted}>5%</Label>
            <Label s={s} x={29.5} y={df(15, 29.5) + 0.04} anchor="end" color={C.muted}>15%</Label>
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Discount factor" value={df(rate, years).toFixed(4)} sub={`1 ÷ (1 + ${rate}%)^${years}`} />
        <Readout label="Present value" value={`₹ ${num1(pv)}`} color={C.blue} sub={`of ₹ ${num(amount)} in ${years} yr`} />
        <Readout label="Lost to waiting" value={`₹ ${num1(amount - pv)}`} sub={`${((1 - df(rate, years)) * 100).toFixed(1)}% of the amount`} />
        <Readout label="10-yr 9% bond, face ₹ 1,000" value={`₹ ${num1(bond)}`} color={C.green} sub={bondVerdict} />
      </Readouts>
      <Excel>
        {`=PV(${rate}%, ${years}, 0, -${amount})   → ₹ ${pv.toFixed(2)}.   Bond: =PV(${rate}%, 10, -90, -1000)   → ₹ ${bond.toFixed(2)}`}
      </Excel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. DCF builder */

export type DcfIn = {
  rev0: number;
  g: number;
  margin: number;
  tax: number;
  dep: number;
  capex: number;
  nwc: number;
  wacc: number;
  tg: number;
  netDebt: number;
  shares: number;
};

export function dcfModel(p: DcfIn) {
  let rev = p.rev0;
  let pvSum = 0;
  const rows: { y: number; rev: number; ebit: number; nopat: number; dep: number; capex: number; dnwc: number; fcff: number; pv: number }[] = [];
  for (let y = 1; y <= 5; y++) {
    const r = rev * (1 + p.g);
    const ebit = r * p.margin;
    const nopat = ebit * (1 - p.tax);
    const dep = r * p.dep;
    const capex = r * p.capex;
    const dnwc = (r - rev) * p.nwc;
    const fcff = nopat + dep - capex - dnwc;
    const pv = fcff / Math.pow(1 + p.wacc, y);
    pvSum += pv;
    rows.push({ y, rev: r, ebit, nopat, dep, capex, dnwc, fcff, pv });
    rev = r;
  }
  const valid = p.wacc > p.tg + 0.001;
  const tv = valid ? (rows[4].fcff * (1 + p.tg)) / (p.wacc - p.tg) : NaN;
  const pvTv = tv / Math.pow(1 + p.wacc, 5);
  const ev = pvSum + pvTv;
  const equity = ev - p.netDebt;
  return { rows, pvSum, tv, pvTv, ev, equity, perShare: equity / p.shares, tvShare: pvTv / ev, valid };
}

export function DcfBuilderFigure() {
  const [g, setG] = useState(12);
  const [margin, setMargin] = useState(18);
  const [tax, setTax] = useState(25);
  const [dep, setDep] = useState(4);
  const [capex, setCapex] = useState(6);
  const [nwc, setNwc] = useState(15);
  const [wacc, setWacc] = useState(11);
  const [tg, setTg] = useState(4);
  const [netDebt, setNetDebt] = useState(600);
  const [price, setPrice] = useState(34);

  const effTg = Math.min(tg, wacc - 1);
  const m = dcfModel({ rev0: 1000, g: g / 100, margin: margin / 100, tax: tax / 100, dep: dep / 100, capex: capex / 100, nwc: nwc / 100, wacc: wacc / 100, tg: effTg / 100, netDebt, shares: 50 });
  const diff = (m.perShare / price - 1) * 100;
  const verdict = m.perShare <= 0 ? "Equity value is negative" : diff > 5 ? "Value above market price: looks under-priced" : diff < -5 ? "Value below market price: looks over-priced" : "Close to the market price";
  const explicitPct = (1 - m.tvShare) * 100;

  return (
    <Figure
      title="Build a DCF in five steps"
      caption="Kaveri Foods Ltd (made-up). Year-0 sales ₹ 1,000 crore, 50 crore shares. Change an input and follow it down the page: cash flows → discount → terminal value → enterprise value → equity → per share."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Sales growth, years 1–5" value={g} onChange={setG} min={0} max={30} step={1} format={(v) => `${v}%`} />
          <Slider label="EBIT margin" value={margin} onChange={setMargin} min={5} max={35} step={1} format={(v) => `${v}%`} />
          <Slider label="Tax rate" value={tax} onChange={setTax} min={0} max={35} step={1} format={(v) => `${v}%`} />
          <Slider label="Depreciation (% of sales)" value={dep} onChange={setDep} min={0} max={10} step={0.5} format={(v) => `${v}%`} />
          <Slider label="Capex (% of sales)" value={capex} onChange={setCapex} min={0} max={15} step={0.5} format={(v) => `${v}%`} />
          <Slider label="Working capital (% of extra sales)" value={nwc} onChange={setNwc} min={0} max={40} step={1} format={(v) => `${v}%`} />
          <Slider label="Discount rate (WACC)" value={wacc} onChange={setWacc} min={6} max={18} step={0.5} format={(v) => `${v}%`} />
          <Slider label="Terminal growth" value={tg} onChange={setTg} min={0} max={8} step={0.5} format={(v) => `${v}%`} hint={effTg < tg ? `Capped at ${effTg}%: growth must stay below WACC` : undefined} />
          <Slider label="Net debt (₹ crore)" value={netDebt} onChange={setNetDebt} min={0} max={1500} step={50} format={(v) => num(v)} />
          <Slider label="Market price (₹)" value={price} onChange={setPrice} min={10} max={80} step={1} format={(v) => `₹ ${v}`} />
        </ControlGrid>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] text-right text-xs tabular-nums">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500">
              <th className="py-1 text-left font-medium">₹ crore</th>
              {m.rows.map((r) => (
                <th key={r.y} className="py-1 font-medium">{`Year ${r.y}`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {([
              ["Sales", (r: (typeof m.rows)[number]) => num(r.rev)],
              ["EBIT", (r: (typeof m.rows)[number]) => num1(r.ebit)],
              ["EBIT × (1 − tax)", (r: (typeof m.rows)[number]) => num1(r.nopat)],
              ["+ Depreciation", (r: (typeof m.rows)[number]) => num1(r.dep)],
              ["− Capex", (r: (typeof m.rows)[number]) => num1(r.capex)],
              ["− Rise in working capital", (r: (typeof m.rows)[number]) => num1(r.dnwc)],
            ] as const).map(([label, f]) => (
              <tr key={label} className="border-b border-zinc-100 text-zinc-600">
                <td className="py-1 text-left">{label}</td>
                {m.rows.map((r) => (
                  <td key={r.y} className="py-1">{f(r)}</td>
                ))}
              </tr>
            ))}
            <tr className="border-b border-zinc-100 font-semibold text-zinc-900">
              <td className="py-1 text-left">= FCFF</td>
              {m.rows.map((r) => (
                <td key={r.y} className="py-1">{num1(r.fcff)}</td>
              ))}
            </tr>
            <tr className="text-blue-700">
              <td className="py-1 text-left">PV at WACC</td>
              {m.rows.map((r) => (
                <td key={r.y} className="py-1">{num1(r.pv)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs text-zinc-600">
          <span>Where enterprise value comes from</span>
          <span>{m.valid ? `${(m.tvShare * 100).toFixed(0)}% from the terminal value` : "n/a"}</span>
        </div>
        <div className="flex h-7 w-full overflow-hidden rounded-md border border-zinc-200 text-[11px] font-medium text-white" role="img" aria-label="Share of enterprise value from years 1 to 5 and from the terminal value">
          <div className="flex items-center justify-center" style={{ width: `${explicitPct.toFixed(2)}%`, backgroundColor: C.blue }}>
            {explicitPct > 12 ? "Years 1–5" : ""}
          </div>
          <div className="flex items-center justify-center" style={{ width: `${(100 - explicitPct).toFixed(2)}%`, backgroundColor: C.orange }}>
            {100 - explicitPct > 12 ? "Terminal value" : ""}
          </div>
        </div>
      </div>

      <Readouts cols={4}>
        <Readout label="PV of years 1–5" value={`₹ ${num(m.pvSum)} cr`} color={C.blue} />
        <Readout label="Terminal value (year 5)" value={`₹ ${num(m.tv)} cr`} sub={`PV: ₹ ${num(m.pvTv)} cr`} color={C.orange} />
        <Readout label="Enterprise value" value={`₹ ${num(m.ev)} cr`} sub={`− net debt ${num(netDebt)} = equity ₹ ${num(m.equity)} cr`} />
        <Readout label="Value per share" value={rs1(m.perShare)} color={C.green} sub={verdict} />
      </Readouts>
      <Excel>
        {`=NPV(${wacc}%, FCFF_yr1:FCFF_yr5) + TV/(1+${wacc}%)^5      TV = FCFF_yr5*(1+${effTg}%)/(${wacc}%-${effTg}%)      Equity = EV - net debt`}
      </Excel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. WACC builder */

export function WaccFigure() {
  const [rf, setRf] = useState(7);
  const [beta, setBeta] = useState(1.1);
  const [mrp, setMrp] = useState(6);
  const [kd, setKd] = useState(10);
  const [tax, setTax] = useState(25);
  const [equity, setEquity] = useState(1500);
  const [debt, setDebt] = useState(500);

  const ke = rf + beta * mrp;
  const tot = equity + debt;
  const we = equity / tot;
  const wd = debt / tot;
  const kdAt = kd * (1 - tax / 100);
  const wacc = we * ke + wd * kdAt;
  const waccNoTax = we * ke + wd * kd;
  const shield = debt * (kd / 100) * (tax / 100);
  const bars = [
    { label: "Cost of equity (CAPM)", v: ke, color: C.blue },
    { label: "Cost of debt, before tax", v: kd, color: C.faint },
    { label: "Cost of debt, after tax", v: kdAt, color: C.aqua },
    { label: "WACC", v: wacc, color: C.orange },
  ];
  const top = Math.max(20, ...bars.map((b) => b.v)) * 1.05;

  return (
    <Figure
      title="WACC: the blended price of the money"
      caption="Equity and debt are weighted by their market values. Interest is paid before tax, so every ₹ of interest saves tax: debt costs the company only Kd × (1 − tax)."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Risk-free rate (Rf)" value={rf} onChange={setRf} min={4} max={9} step={0.25} format={(v) => `${v}%`} />
          <Slider label="Beta (β)" value={beta} onChange={setBeta} min={0.4} max={2} step={0.05} format={(v) => v.toFixed(2)} />
          <Slider label="Market risk premium (Rm − Rf)" value={mrp} onChange={setMrp} min={3} max={9} step={0.25} format={(v) => `${v}%`} />
          <Slider label="Cost of debt, before tax (Kd)" value={kd} onChange={setKd} min={6} max={14} step={0.25} format={(v) => `${v}%`} />
          <Slider label="Tax rate" value={tax} onChange={setTax} min={0} max={35} step={1} format={(v) => `${v}%`} />
          <Slider label="Equity, market value (₹ crore)" value={equity} onChange={setEquity} min={200} max={3000} step={50} format={(v) => num(v)} />
          <Slider label="Debt, market value (₹ crore)" value={debt} onChange={setDebt} min={0} max={3000} step={50} format={(v) => num(v)} />
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        {bars.map((b) => (
          <div key={b.label}>
            <div className="mb-0.5 flex justify-between text-xs text-zinc-600">
              <span>{b.label}</span>
              <span className="font-semibold tabular-nums text-zinc-900">{pc(b.v, 2)}</span>
            </div>
            <div className="h-4 w-full rounded bg-zinc-100">
              <div className="h-4 rounded" style={{ width: `${((b.v / top) * 100).toFixed(2)}%`, backgroundColor: b.color }} />
            </div>
          </div>
        ))}
      </div>
      <Readouts cols={4}>
        <Readout label="Weights (E : D)" value={`${(we * 100).toFixed(0)} : ${(wd * 100).toFixed(0)}`} sub={`total ₹ ${num(tot)} crore`} />
        <Readout label="Ke = Rf + β × (Rm − Rf)" value={pc(ke, 2)} color={C.blue} />
        <Readout label="WACC" value={pc(wacc, 2)} color={C.orange} />
        <Readout label="Mistake: tax ignored" value={pc(waccNoTax, 2)} sub={`overstates WACC by ${(waccNoTax - wacc).toFixed(2)} pts`} />
      </Readouts>
      <p className="mt-2 text-xs text-zinc-600">
        Yearly tax saved on interest: ₹ {num1(shield)} crore ({num(debt)} × {kd}% × {tax}%).
      </p>
      <Excel>
        {`Ke: =${rf}%+${beta}*${mrp}%   WACC: =${num(equity)}/${num(tot)}*${ke.toFixed(2)}%+${num(debt)}/${num(tot)}*${kd}%*(1-${tax}%)   Beta from returns: =SLOPE(stock_returns, market_returns)`}
      </Excel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 5. sensitivity grid */

const BASE: DcfIn = { rev0: 1000, g: 0.12, margin: 0.18, tax: 0.25, dep: 0.04, capex: 0.06, nwc: 0.15, wacc: 0.11, tg: 0.04, netDebt: 600, shares: 50 };

export function SensitivityFigure() {
  const [wc, setWc] = useState(11);
  const [ws, setWs] = useState(1);
  const [gc, setGc] = useState(4);
  const [gs, setGs] = useState(1);
  const [price, setPrice] = useState(34);

  const waccs = [-2, -1, 0, 1, 2].map((k) => r3(wc + k * ws));
  const gsr = [-2, -1, 0, 1, 2].map((k) => r3(gc + k * gs));
  const grid = useMemo(
    () => gsr.map((g) => waccs.map((w) => dcfModel({ ...BASE, wacc: w / 100, tg: g / 100 }).perShare)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wc, ws, gc, gs],
  );
  const flat = grid.flat().filter((v) => Number.isFinite(v));
  const lo = Math.min(...flat);
  const hi = Math.max(...flat);
  const centre = grid[2][2];

  return (
    <Figure
      title="Sensitivity: value per share for every WACC and growth pair"
      caption="Same Kaveri Foods forecast as before. Green cells are worth more than the market price, red cells less. Grey cells are invalid: growth must stay below WACC."
      controls={
        <ControlGrid cols={3}>
          <Slider label="WACC, middle column" value={wc} onChange={setWc} min={8} max={15} step={0.5} format={(v) => `${v}%`} />
          <Slider label="WACC step between columns" value={ws} onChange={setWs} min={0.5} max={2} step={0.5} format={(v) => `${v} pt`} />
          <Slider label="Terminal growth, middle row" value={gc} onChange={setGc} min={1} max={7} step={0.5} format={(v) => `${v}%`} />
          <Slider label="Growth step between rows" value={gs} onChange={setGs} min={0.5} max={2} step={0.5} format={(v) => `${v} pt`} />
          <Slider label="Market price (₹)" value={price} onChange={setPrice} min={10} max={80} step={1} format={(v) => `₹ ${v}`} />
        </ControlGrid>
      }
    >
      <div className="text-xs text-zinc-500">Columns: WACC. Rows: terminal growth.</div>
      <Heatmap
        data={grid}
        cellSize={58}
        colLabels={waccs.map((w) => `${w}%`)}
        rowLabels={gsr.map((g) => `g ${g}%`)}
        format={(v) => (Number.isFinite(v) ? `₹ ${v.toFixed(1)}` : "n/a")}
        color={(v) => {
          if (!Number.isFinite(v)) return "#e4e4e7";
          const rel = (v - price) / price;
          return rel >= 0 ? mix("#ffffff", C.green, Math.min(1, rel) * 0.8) : mix("#ffffff", C.red, Math.min(1, -rel) * 0.8);
        }}
        highlight={(i, j) => i === 2 && j === 2}
      />
      <Readouts cols={3}>
        <Readout label="Middle cell" value={Number.isFinite(centre) ? rs1(centre) : "n/a"} sub="outlined" />
        <Readout label="Lowest to highest" value={`${rs1(lo)} to ${rs1(hi)}`} />
        <Readout label="Range as % of middle" value={Number.isFinite(centre) && centre > 0 ? `${(((hi - lo) / centre) * 100).toFixed(0)}%` : "n/a"} sub="from small input changes" />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 6. Gordon growth */

export function GordonFigure() {
  const [d1, setD1] = useState(12);
  const [ke, setKe] = useState(12);
  const [g, setG] = useState(5);

  const gEff = Math.min(g, ke - 0.5);
  const p = d1 / ((ke - gEff) / 100);
  const ymax = Math.max(200, Math.ceil((p * 1.5) / 100) * 100);
  const f = (x: number) => d1 / ((ke - x) / 100);

  return (
    <Figure
      title="Gordon growth: a dividend that grows forever"
      caption="P = D1 ÷ (k − g). D1 is next year's dividend. Push growth up toward the cost of equity and watch the value explode: that is why g must stay below k."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Next year's dividend D1 (₹)" value={d1} onChange={setD1} min={2} max={30} step={1} />
          <Slider label="Cost of equity k" value={ke} onChange={setKe} min={8} max={16} step={0.5} format={(v) => `${v}%`} />
          <Slider label="Perpetual growth g" value={g} onChange={setG} min={0} max={15} step={0.5} format={(v) => `${v}%`} hint={gEff < g ? `Capped at ${gEff}%: g must be below k` : undefined} />
        </ControlGrid>
      }
    >
      <Plot x={[0, ke]} y={[0, ymax]} ariaLabel="Gordon growth value against growth rate" xLabel="Growth rate g (%)" yLabel="Fair value (₹)" axes="frame" grid>
        {(s) => (
          <>
            <FnPath s={s} f={f} from={0} to={ke - 0.3} color={C.blue} width={3} />
            <Dot s={s} x={gEff} y={Math.min(p, ymax)} color={C.orange} r={6} />
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="Fair value P" value={rs1(p)} color={C.blue} sub={`${d1} ÷ (${ke}% − ${gEff}%)`} />
        <Readout label="k − g" value={`${(ke - gEff).toFixed(1)} pts`} sub="the smaller this gap, the bigger the value" />
        <Readout label="Implied dividend yield" value={pc((d1 / p) * 100)} sub="= k − g" />
      </Readouts>
      <Excel>{`=${d1}/(${ke}%-${gEff}%)   → ₹ ${p.toFixed(2)}`}</Excel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ drill */

const FACTS: { q: string; a: string; w: string[] }[] = [
  { q: "Which of these is available from the stock market and known to everyone?", a: "Price", w: ["Intrinsic value", "Fair value", "Replacement cost", "Embedded value"] },
  { q: "Valuation is often called an art as well as a science because:", a: "inputs are uncertain, so the answer is an educated estimate that needs judgment", w: ["there is one exact formula that every analyst must use", "the output is always the market price", "only accounting rules decide the result", "regulators fix the value of each company"] },
  { q: "The purpose of valuation is to:", a: "relate price to value and judge if the asset is fairly, over or under priced", w: ["fix the market price of a share", "predict tomorrow's closing price", "replace the audited balance sheet", "show only the book value of assets"] },
  { q: "Because valuation inputs are uncertain, valuers usually:", a: "present several scenarios showing how value changes with the key variables", w: ["quote a single number with no range", "avoid using forecasts", "copy the market price as value", "ignore the discount rate"] },
  { q: "According to Warren Buffett's view quoted in the workbook, a business has how many sources of value?", a: "Two: earnings and assets", w: ["One: the share price", "Three: cash, debt and equity", "Four: sales, cost, profit and tax", "None: value is only an opinion"] },
  { q: "For a lender, the collateral is mainly:", a: "a fall-back if the cash-flow estimates prove wrong", w: ["the main reason to lend", "worth exactly its balance-sheet value", "irrelevant to recovery", "a substitute for the borrower's cash flows"] },
  { q: "Which approach values an asset by the cost of creating it?", a: "Cost-based valuation", w: ["Intrinsic valuation", "Relative valuation", "Risk-neutral valuation", "Dividend discount model"] },
  { q: "Cost-based valuation mainly suits:", a: "a strategic buyer who can choose between buying and building", w: ["a minority stock-market investor", "a lender with collateral", "an index fund", "an investor valuing a bond"] },
  { q: "In risk-neutral valuation, the analyst:", a: "adjusts cash flows for their probability and discounts at the risk-free rate", w: ["uses the most likely cash flow and adds a risk premium to the rate", "uses peer multiples only", "uses the replacement cost of assets", "ignores uncertainty completely"] },
  { q: "In real-world valuation, the discount rate is:", a: "the risk-free rate plus a suitable risk premium", w: ["always the risk-free rate", "always the coupon rate", "the dividend yield", "the market price divided by book value"] },
  { q: "Insurance companies are typically valued by which approach (embedded value, appraisal value)?", a: "Risk-neutral valuation", w: ["Cost-based valuation", "Real-world valuation of dividends", "Replacement-cost valuation", "Pure P/B multiples"] },
  { q: "Valuing an asset from the prices of similar assets (P/E, P/B, EV/EBITDA) is called:", a: "Relative valuation", w: ["Cost-based valuation", "Risk-neutral valuation", "Free cash flow valuation", "Gordon growth valuation"] },
  { q: "DCF is conceptually most appropriate when which three things are known?", a: "The cash flows, their timing and the discount rate", w: ["Sales, profit and dividend", "Book value, price and volume", "Debt, equity and tax", "Beta, Rf and the market return only"] },
  { q: "Which DCF model suits a mature company in a defensive industry that pays regular, substantial dividends?", a: "Dividend discount model", w: ["FCFF model", "Cost-based model", "Replacement-value model", "Two-stage FCFE model only"] },
  { q: "The Gordon growth model assumes the growth rate is:", a: "constant and lower than the cost of equity", w: ["higher than the cost of equity", "equal to the cost of equity", "zero in every case", "equal to the WACC"] },
  { q: "Which model is the alternative for a company that pays no dividend?", a: "Free cash flow to equity (FCFE)", w: ["Gordon growth model on dividends", "Dividend discount model", "Cost-based model", "Risk-neutral model"] },
  { q: "FCFF is discounted at:", a: "the weighted average cost of capital", w: ["the cost of equity", "the risk-free rate", "the coupon rate of the bonds", "the dividend yield"] },
  { q: "FCFE is discounted at:", a: "the cost of equity", w: ["the WACC", "the pre-tax cost of debt", "the risk-free rate", "the market risk premium"] },
  { q: "Analysts often prefer FCFF to FCFE when:", a: "the company has no stated debt policy, so future borrowings are hard to estimate", w: ["the company pays a steady dividend", "debt is exactly zero in all years", "the company is unlisted", "growth is below GDP growth"] },
  { q: "The perpetual growth rate in a terminal value is usually capped at:", a: "the long-term nominal GDP growth of the markets the company operates in", w: ["the company's current sales growth", "the cost of equity plus 2%", "the risk-free rate plus the beta", "the highest growth seen in the forecast"] },
  { q: "Besides perpetual growth, terminal value can be found by:", a: "applying an EV/EBITDA or EV/EBIT multiple from comparable firms to the final-year figure", w: ["using the book value of equity", "using the first-year FCFF only", "using the current share price", "subtracting debt from sales"] },
  { q: "To get the equity value from the value of the firm, an analyst subtracts:", a: "interest-bearing debt, preferred capital and minority interest", w: ["only trade payables", "only the equity share capital", "the terminal value", "the risk-free rate"] },
  { q: "A terminal value is calculated at the end of the forecast. Before adding it to the other cash flows it must be:", a: "discounted back to today", w: ["added without any discounting", "multiplied by the tax rate", "divided by the number of shares first", "ignored if growth is high"] },
  { q: "For a high-growth company the usual DCF approach is:", a: "a two-stage model: explicit forecast, then a terminal value", w: ["a single constant-growth formula from year 1", "using last year's profit forever", "using only book value", "using a zero discount rate"] },
  { q: "A bond's coupon equals the market's required return. Its value is:", a: "equal to its face value", w: ["above face value", "below face value", "zero", "equal to the next coupon"] },
  { q: "In CAPM, the three inputs to cost of equity are:", a: "the risk-free rate, the market return (premium) and beta", w: ["dividend, growth and price", "tax, debt and equity weights", "EBIT, depreciation and capex", "book value, sales and profit"] },
  { q: "In WACC, the cost of debt is multiplied by (1 − tax) because:", a: "interest is tax-deductible, so debt costs less after tax", w: ["dividends are tax-deductible", "debt holders pay the company's tax", "the risk-free rate is taxed", "equity holders get a tax refund"] },
  { q: "The cost of debt in a valuation is usually taken as:", a: "the prevailing interest rate for borrowers of similar credit quality", w: ["the dividend yield", "the coupon on the oldest loan only", "the risk-free rate always", "the cost of equity less 2%"] },
];

function factQ(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f.a, f.w);
  return { prompt: f.q, options, answer, solution: `${f.a}.` };
}

function pvQ(rng: Rng): DrillQuestion {
  const rate = pick(rng, [8, 10, 12, 15]);
  const n = ri(rng, 2, 5);
  const A = 1000 * ri(rng, 2, 9);
  const pv = Math.round(A / Math.pow(1 + rate / 100, n));
  const { options, answer } = choices(rng, pv, [Math.round(A * Math.pow(1 + rate / 100, n)), Math.round(A / (1 + (rate / 100) * n)), Math.round(A / Math.pow(1 + rate / 100, n - 1)), Math.round(A / Math.pow(1 + rate / 100, n + 1))]);
  return {
    prompt: `Sahyadri Cement expects to receive ₹ ${num(A)} exactly ${n} years from now. The investor's required return is ${rate}% a year. What is the present value, to the nearest rupee?`,
    options: options.map(rs),
    answer,
    solution: (
      <>
        PV = {num(A)} ÷ (1 + {rate}%)^{n} = {num(A)} ÷ {Math.pow(1 + rate / 100, n).toFixed(4)} = {rs(pv)}. In Excel: <code>=PV({rate}%, {n}, 0, -{A})</code>.
      </>
    ),
    shortcut: "Waiting always shrinks money: divide by (1 + r) once for every year, never multiply.",
  };
}

function gordonQ(rng: Rng): DrillQuestion {
  const s = pick(rng, [4, 5, 8, 10]);
  const k = ri(rng, 12, 15);
  const g = k - s;
  const mult = ri(rng, 2, 12);
  const d1 = mult * s;
  const P = mult * 100;
  const { options, answer } = choices(rng, P, [Math.round((d1 / k) * 100), Math.round((d1 / (k + g)) * 100), Math.round(P * (1 + g / 100)), Math.round((d1 / g) * 100)]);
  return {
    prompt: `Kaveri Foods will pay a dividend of ₹ ${d1} next year. Dividends are expected to grow at ${g}% a year for ever. The cost of equity is ${k}%. By the Gordon growth model, the fair value of one share is:`,
    options: options.map(rs),
    answer,
    solution: (
      <>
        P = D1 ÷ (k − g) = {d1} ÷ ({k}% − {g}%) = {d1} ÷ {(s / 100).toFixed(2)} = {rs(P)}. In Excel: <code>=D1/(k-g)</code>, i.e. <code>={d1}/({k}%-{g}%)</code>.
      </>
    ),
    shortcut: "Value = next dividend ÷ the gap (k − g). Divide by the gap, not by k.",
  };
}

function waccQ(rng: Rng): DrillQuestion {
  const we = pick(rng, [0.5, 0.6, 0.7]);
  const wd = Math.round((1 - we) * 10) / 10;
  const ke = ri(rng, 12, 16);
  const kd = ri(rng, 8, 11);
  const t = pick(rng, [20, 30]);
  const wacc = Math.round((we * ke + wd * kd * (1 - t / 100)) * 100) / 100;
  const noTax = we * ke + wd * kd;
  const { options, answer } = choices(rng, wacc, [noTax, (we * ke + wd * kd) * (1 - t / 100), wd * ke + we * kd * (1 - t / 100), (ke + kd) / 2]);
  return {
    prompt: `Kaveri Foods has equity of ₹ ${num(we * 1000)} crore and debt of ₹ ${num(wd * 1000)} crore (both at market value). The cost of equity is ${ke}%, the pre-tax cost of debt is ${kd}% and the tax rate is ${t}%. The WACC is:`,
    options: options.map((v) => pc(v, 2)),
    answer,
    solution: (
      <>
        WACC = {we} × {ke}% + {wd} × {kd}% × (1 − {t}%) = {(we * ke).toFixed(2)}% + {(wd * kd * (1 - t / 100)).toFixed(2)}% = {pc(wacc, 2)}. In Excel: <code>={we}*{ke}%+{wd}*{kd}%*(1-{t}%)</code>.
      </>
    ),
    shortcut: "Tax shield applies to the debt part only, never to equity.",
  };
}

function capmQ(rng: Rng): DrillQuestion {
  const rf = ri(rng, 5, 7);
  const beta = pick(rng, [0.8, 0.9, 1.1, 1.2, 1.3, 1.5]);
  const rm = ri(rng, 11, 14);
  const ke = Math.round((rf + beta * (rm - rf)) * 100) / 100;
  const { options, answer } = choices(rng, ke, [beta * (rm - rf), rf + beta * rm, rm, rf + (rm - rf)]);
  return {
    prompt: `The risk-free rate is ${rf}%, the expected market return is ${rm}% and a stock's beta is ${beta}. By CAPM, the cost of equity is:`,
    options: options.map((v) => pc(v, 2)),
    answer,
    solution: (
      <>
        Ke = Rf + β × (Rm − Rf) = {rf}% + {beta} × ({rm}% − {rf}%) = {rf}% + {(beta * (rm - rf)).toFixed(2)}% = {pc(ke, 2)}. In Excel: <code>={rf}%+{beta}*({rm}%-{rf}%)</code>; beta itself comes from <code>=SLOPE(stock_returns, market_returns)</code>.
      </>
    ),
    shortcut: "The market return is not the premium. Subtract Rf first, then add it back.",
  };
}

function tvQ(rng: Rng): DrillQuestion {
  const opt = pick(rng, [
    { g: 5, unit: 20, spreads: [5, 7, 10] },
    { g: 4, unit: 25, spreads: [5, 8, 10] },
  ]);
  const spread = pick(rng, opt.spreads);
  const k = ri(rng, 2, 8);
  const f5 = opt.unit * k;
  const w = opt.g + spread;
  const f6 = (f5 * (100 + opt.g)) / 100;
  const tv = Math.round((f6 / spread) * 100);
  const { options, answer } = choices(rng, tv, [Math.round((f5 / spread) * 100), Math.round((f6 / w) * 100), Math.round((f6 / (w + opt.g)) * 100), Math.round(tv / Math.pow(1 + w / 100, 5))]);
  return {
    prompt: `An analyst forecasts the free cash flow to the firm (FCFF) of Sahyadri Cement for 5 years. Year-5 FCFF is ₹ ${num(f5)} crore. After year 5 it grows at ${opt.g}% for ever, and the WACC is ${w}%. The terminal value at the end of year 5 is:`,
    options: options.map((v) => `₹ ${num(v)} crore`),
    answer,
    solution: (
      <>
        TV = FCFF5 × (1 + g) ÷ (WACC − g) = {f5} × {(1 + opt.g / 100).toFixed(2)} ÷ ({w}% − {opt.g}%) = {f6} ÷ {(spread / 100).toFixed(2)} = {rs(tv)} crore. Remember to discount it 5 years to get its present value.
      </>
    ),
    shortcut: "The first cash flow after the forecast is FCFF5 × (1 + g), not FCFF5.",
  };
}

function bridgeQ(rng: Rng): DrillQuestion {
  const ev = 100 * ri(rng, 20, 90);
  const debt = 10 * ri(rng, 10, 30);
  const pref = 10 * ri(rng, 0, 5);
  const mi = 10 * ri(rng, 0, 5);
  const cash = 10 * ri(rng, 1, 8);
  const eq = ev - debt - pref - mi + cash;
  const { options, answer } = choices(rng, eq, [ev - debt, ev - debt - pref - mi - cash, ev + debt + pref + mi + cash, ev - debt - pref - mi]);
  return {
    prompt: `DCF gives Kaveri Foods an enterprise value of ₹ ${num(ev)} crore. It has interest-bearing debt of ₹ ${debt} crore, preference capital of ₹ ${pref} crore, minority interest of ₹ ${mi} crore and surplus cash not needed in the business of ₹ ${cash} crore. The value of equity for its shareholders is:`,
    options: options.map((v) => `₹ ${num(v)} crore`),
    answer,
    solution: (
      <>
        Equity = EV − debt − preference − minority interest + surplus cash = {ev} − {debt} − {pref} − {mi} + {cash} = {rs(eq)} crore.
      </>
    ),
    shortcut: "Claims ahead of the common shareholder come off; spare cash goes on.",
  };
}

function caseletQ(rng: Rng, force?: number): DrillQuestion {
  return { ...caseletQPart(rng, force), caselet: true };
}

function caseletQPart(rng: Rng, force?: number): DrillQuestion {
  const pair = pick(rng, [
    { w: 10, g: 5, mult: 21 },
    { w: 12, g: 4, mult: 13 },
  ]);
  const f1 = 10 * ri(rng, 8, 12);
  const f = [f1, f1 + 10, f1 + 20];
  const netDebt = 100 * ri(rng, 3, 8);
  const shares = pick(rng, [50, 100]);
  const w = pair.w / 100;
  const pvs = f.map((v, i) => v / Math.pow(1 + w, i + 1));
  const tv = f[2] * pair.mult;
  const pvTv = tv / Math.pow(1 + w, 3);
  const ev = pvs.reduce((a, b) => a + b, 0) + pvTv;
  const eq = ev - netDebt;
  const ps = eq / shares;
  const kind = force ?? ri(rng, 0, 3);
  let q: string;
  let correct: number;
  let wrong: number[];
  let fmt: (v: number) => string = (v) => `₹ ${num(v)} crore`;
  let sol: string;
  if (kind === 0) {
    q = "the terminal value at the end of year 3";
    correct = tv;
    wrong = [f[2] / (w - pair.g / 100), (f[2] * (1 + pair.g / 100)) / w, pvTv, f[2] * (1 + pair.g / 100) / (w + pair.g / 100)];
    sol = `TV3 = ${f[2]} × (1 + ${pair.g}%) ÷ (${pair.w}% − ${pair.g}%) = ${f[2]} × ${pair.mult} = ${num(tv)}.`;
  } else if (kind === 1) {
    q = "the present value of the terminal value";
    correct = pvTv;
    wrong = [tv, tv / Math.pow(1 + w, 2), tv / (1 + w), tv / Math.pow(1 + w, 4)];
    sol = `TV3 = ${f[2]} × ${pair.mult} = ${num(tv)}. PV = ${num(tv)} ÷ (1 + ${pair.w}%)^3 = ${num(pvTv)}.`;
  } else if (kind === 2) {
    q = "the enterprise value";
    correct = ev;
    wrong = [pvs.reduce((a, b) => a + b, 0), pvs.reduce((a, b) => a + b, 0) + tv, pvTv, ev - netDebt];
    sol = `PV of years 1–3 = ${num(pvs.reduce((a, b) => a + b, 0))}; PV of TV = ${num(pvTv)}; EV = ${num(ev)}.`;
  } else {
    q = "the equity value per share";
    correct = ps;
    wrong = [ev / shares, (ev + netDebt) / shares, (eq - pvTv) / shares, eq / (shares * 2)];
    fmt = rs2;
    sol = `EV = ${num(ev)}; equity = ${num(ev)} − ${netDebt} = ${num(eq)}; per share = ${num(eq)} ÷ ${shares} = ${rs2(ps)}.`;
  }
  const rounded = kind === 3 ? Math.round(correct * 100) / 100 : Math.round(correct);
  const wr = kind === 3 ? wrong.map((v) => Math.round(v * 100) / 100) : wrong.map((v) => Math.round(v));
  const { options, answer } = choices(rng, rounded, wr);
  return {
    prompt: (
      <div className="space-y-2">
        <p className="font-medium">Case-let. Sahyadri Cement Ltd (₹ crore). The analyst forecasts FCFF for three years, then growth of {pair.g}% for ever. WACC is {pair.w}%.</p>
        <table className="text-xs tabular-nums">
          <tbody>
            <tr>
              <td className="pr-3 text-zinc-500">FCFF year 1, 2, 3</td>
              <td>{f.join(", ")}</td>
            </tr>
            <tr>
              <td className="pr-3 text-zinc-500">Net debt</td>
              <td>{netDebt}</td>
            </tr>
            <tr>
              <td className="pr-3 text-zinc-500">Shares (crore)</td>
              <td>{shares}</td>
            </tr>
          </tbody>
        </table>
        <p>Using DCF, what is {q}? (nearest whole number unless a per-share figure)</p>
      </div>
    ),
    options: options.map(fmt),
    answer,
    solution: (
      <>
        {sol} In Excel: <code>=NPV({pair.w}%, FCFF1:FCFF3) + TV/(1+{pair.w}%)^3</code>.
      </>
    ),
    shortcut: "Discount the terminal value by the same number of years as the last explicit cash flow.",
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const x = rng();
  if (x < 0.5) return factQ(rng);
  const gens = [pvQ, gordonQ, waccQ, capmQ, tvQ, bridgeQ, caseletQ];
  return gens[Math.floor(rng() * gens.length)](rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseletQ(mulberry32(seed), k));
}
