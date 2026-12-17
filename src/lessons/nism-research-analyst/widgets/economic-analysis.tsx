"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Plot, Polyline, Dot, HLine, Legend } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";
import { mulberry32, randn } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

/** Plain digit grouping; amounts here stay below 1,00,000 so Indian and international grouping agree. */
function num(n: number, d = 0): string {
  const v = Math.round(n * 10 ** d) / 10 ** d;
  const s = Math.abs(v).toFixed(d);
  const [i, f] = s.split(".");
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (v < 0 ? "−" : "") + g + (f ? "." + f : "");
}
function pc(x: number, d = 1): string {
  return num(x, d) + "%";
}
function sg(x: number, d = 1): string {
  return (x > 0 ? "+" : "") + num(x, d);
}

function Bar({ pct, color }: { pct: number; color: string }) {
  const w = Math.max(0, Math.min(100, pct));
  return (
    <div className="h-3 w-full rounded-full bg-zinc-100">
      <div className="h-3 rounded-full" style={{ width: `${w.toFixed(2)}%`, backgroundColor: color }} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. GDP builder                                                      */
/* ------------------------------------------------------------------ */

type GdpTab = "exp" | "prod" | "inc" | "real";

const LAST_NOMINAL = 960;

export function GdpBuilder() {
  const [tab, setTab] = useState<GdpTab>("exp");
  const [c, setC] = useState(620);
  const [inv, setInv] = useState(280);
  const [g, setG] = useState(150);
  const [x, setX] = useState(120);
  const [m, setM] = useState(135);
  const [nfia, setNfia] = useState(12);
  const [pop, setPop] = useState(100);
  const [defl, setDefl] = useState(105);
  const [agri, setAgri] = useState(15);
  const [ind, setInd] = useState(27);
  const [emp, setEmp] = useState(45);
  const [pro, setPro] = useState(12);
  const [ent, setEnt] = useState(25);

  const gdp = c + inv + g + x - m;
  const gnp = gdp + nfia;
  const perCap = (gdp * 1000) / pop;
  const real = (gdp * 100) / defl;
  const nomG = (gdp / LAST_NOMINAL - 1) * 100;
  const realG = (real / LAST_NOMINAL - 1) * 100;
  const gross = c + inv + g + x;
  const svc = Math.max(0, 100 - agri - ind);
  const investors = Math.max(0, 100 - emp - pro - ent);

  const parts: { k: string; v: number; col: string }[] = [
    { k: "C", v: c, col: C.blue },
    { k: "I", v: inv, col: C.orange },
    { k: "G", v: g, col: C.aqua },
    { k: "X", v: x, col: C.green },
  ];

  return (
    <Figure
      title="Build the GDP of a fictional economy"
      caption="Amounts are in ₹ thousand crore for 'Ambara', an imaginary economy. Move the expenditure sliders first, then flip through the other tabs: every tab explains the same total from a different side."
      controls={
        <div className="space-y-3">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "exp", label: "Expenditure" },
              { value: "prod", label: "Product" },
              { value: "inc", label: "Income" },
              { value: "real", label: "Nominal vs real" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="Private consumption C" value={c} onChange={setC} min={400} max={800} step={5} />
            <Slider label="Investment (capital formation) I" value={inv} onChange={setInv} min={100} max={400} step={5} />
            <Slider label="Government spending G" value={g} onChange={setG} min={50} max={300} step={5} />
            <Slider label="Exports X" value={x} onChange={setX} min={20} max={300} step={5} />
            <Slider label="Imports M" value={m} onChange={setM} min={20} max={300} step={5} />
            <Slider label="Net factor income from abroad" value={nfia} onChange={setNfia} min={-40} max={40} step={1} format={(v) => sg(v, 0)} />
            <Slider label="Population (crore)" value={pop} onChange={setPop} min={40} max={140} step={5} />
          </ControlGrid>
        </div>
      }
    >
      <div className="space-y-4 px-1 py-2">
        <div>
          <div className="mb-1 text-xs font-medium text-zinc-500">What was spent (imports leak out, so they are subtracted)</div>
          <div className="flex h-7 w-full overflow-hidden rounded-lg border border-zinc-200">
            {parts.map((p) => (
              <div
                key={p.k}
                className="flex items-center justify-center text-[11px] font-semibold text-white"
                style={{ width: `${((p.v / gross) * 100).toFixed(2)}%`, backgroundColor: p.col }}
              >
                {p.k}
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-zinc-500">
            <span className="inline-block h-2 rounded-sm" style={{ width: `${Math.min(100, (m / gross) * 100).toFixed(2)}%`, backgroundColor: C.red }} />
            <span>Imports M = {num(m)}</span>
          </div>
        </div>

        {tab === "exp" && (
          <Readouts cols={4}>
            <Readout label="GDP = C + I + G + (X − M)" value={num(gdp)} color={C.blue} sub={`${num(c)} + ${num(inv)} + ${num(g)} + ${num(x - m)}`} />
            <Readout label="Net exports" value={sg(x - m, 0)} color={x >= m ? C.green : C.red} sub={x >= m ? "exports exceed imports" : "imports exceed exports"} />
            <Readout label="GNP = GDP + NFIA" value={num(gnp)} color={C.violet} sub={`NFIA ${sg(nfia, 0)}`} />
            <Readout label="Per capita income" value={"₹ " + num(perCap)} color={C.orange} sub="GDP ÷ population" />
          </Readouts>
        )}

        {tab === "prod" && (
          <div className="space-y-3">
            <ControlGrid cols={2}>
              <Slider label="Agriculture share of GDP" value={agri} onChange={setAgri} min={5} max={35} step={1} format={(v) => v + "%"} />
              <Slider label="Industry share of GDP" value={ind} onChange={setInd} min={10} max={45} step={1} format={(v) => v + "%"} />
            </ControlGrid>
            <Readouts cols={4}>
              <Readout label="Agriculture" value={num((gdp * agri) / 100, 1)} color={C.green} sub={agri + "% of GDP"} />
              <Readout label="Industry" value={num((gdp * ind) / 100, 1)} color={C.orange} sub={ind + "% of GDP"} />
              <Readout label="Services" value={num((gdp * svc) / 100, 1)} color={C.blue} sub={svc + "% of GDP (the rest)"} />
              <Readout label="Sum of sectors" value={num(gdp, 1)} color={C.violet} sub="same GDP, counted by sector" />
            </Readouts>
          </div>
        )}

        {tab === "inc" && (
          <div className="space-y-3">
            <ControlGrid cols={2}>
              <Slider label="Employees (wages, salaries)" value={emp} onChange={setEmp} min={20} max={65} step={1} format={(v) => v + "%"} />
              <Slider label="Professionals (fees)" value={pro} onChange={setPro} min={0} max={25} step={1} format={(v) => v + "%"} />
              <Slider label="Entrepreneurs (profits)" value={ent} onChange={setEnt} min={5} max={40} step={1} format={(v) => v + "%"} />
            </ControlGrid>
            <Readouts cols={4}>
              <Readout label="Employees" value={num((gdp * emp) / 100, 1)} color={C.blue} sub={emp + "%"} />
              <Readout label="Professionals" value={num((gdp * pro) / 100, 1)} color={C.aqua} sub={pro + "%"} />
              <Readout label="Entrepreneurs" value={num((gdp * ent) / 100, 1)} color={C.orange} sub={ent + "%"} />
              <Readout label="Investors (return + rent)" value={num((gdp * investors) / 100, 1)} color={C.green} sub={investors + "% (the rest)"} />
            </Readouts>
            <p className="text-xs text-zinc-500">Simplified: a real income count also deals with depreciation and indirect taxes. Here we only show the idea that incomes add up to the output.</p>
          </div>
        )}

        {tab === "real" && (
          <div className="space-y-3">
            <Slider label={`Price level this year (GDP deflator, last year = 100)`} value={defl} onChange={setDefl} min={100} max={130} step={1} />
            <Readouts cols={4}>
              <Readout label="Nominal GDP" value={num(gdp)} color={C.blue} sub={`last year ${num(LAST_NOMINAL)}`} />
              <Readout label="Real GDP (last year's prices)" value={num(real, 1)} color={C.green} sub="nominal × 100 ÷ deflator" />
              <Readout label="Nominal growth" value={pc(nomG)} color={C.orange} sub="includes price rises" />
              <Readout label="Real growth" value={pc(realG)} color={realG >= 0 ? C.green : C.red} sub="volume growth only" />
            </Readouts>
            <p className="text-xs text-zinc-500">Last year is the base year here, so its nominal and real GDP are both {num(LAST_NOMINAL)}. Raise the deflator and watch real growth shrink while nominal growth stays put.</p>
          </div>
        )}
      </div>
    </Figure>
  );
}

/* Final goods versus intermediate goods */
export function FinalGoodsCounter() {
  const [wheat, setWheat] = useState(false);
  const [flour, setFlour] = useState(false);
  const counted = 100 + (wheat ? 40 : 0) + (flour ? 70 : 0);
  const double = wheat || flour;
  return (
    <Figure
      title="Count the bread once"
      caption="A farmer sells wheat to a miller, the miller sells flour to a baker, the baker sells bread to a family. Only the last sale is a final good. Tick the sales you want to add to GDP."
    >
      <div className="space-y-3 px-1 py-2">
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm">
            <div className="font-semibold text-zinc-800">Farmer → miller</div>
            <div className="text-zinc-500">Wheat sold for ₹ 40 (intermediate)</div>
            <div className="mt-2"><Toggle label="Add to GDP" checked={wheat} onChange={setWheat} /></div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm">
            <div className="font-semibold text-zinc-800">Miller → baker</div>
            <div className="text-zinc-500">Flour sold for ₹ 70 (intermediate)</div>
            <div className="mt-2"><Toggle label="Add to GDP" checked={flour} onChange={setFlour} /></div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm">
            <div className="font-semibold text-zinc-800">Baker → family</div>
            <div className="text-zinc-500">Bread sold for ₹ 100 (final good)</div>
            <div className="mt-2 text-xs font-medium text-emerald-700">Always counted</div>
          </div>
        </div>
        <Readouts cols={3}>
          <Readout label="Counted in GDP" value={"₹ " + counted} color={double ? C.red : C.green} sub={double ? "double counting" : "correct"} />
          <Readout label="Value added: farmer" value="₹ 40" sub="40 − 0" />
          <Readout label="Value added: miller, baker" value="₹ 30 + ₹ 30" sub="70 − 40, and 100 − 70" />
        </Readouts>
        <p className="text-xs text-zinc-500">The three value-added amounts add up to ₹ 100, the price of the bread. That is why counting final goods only, or adding value added at each step, gives the same GDP.</p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Inflation basket (CPI vs WPI) and margin squeeze                 */
/* ------------------------------------------------------------------ */

const BASKET = [
  { k: "Food and drink", cpi: 45, wpi: 24, d: 8 },
  { k: "Housing", cpi: 12, wpi: 0, d: 4 },
  { k: "Clothing", cpi: 6, wpi: 5, d: 3 },
  { k: "Fuel and power", cpi: 7, wpi: 18, d: 12 },
  { k: "Metals, chemicals, machinery", cpi: 5, wpi: 53, d: 2 },
  { k: "Services (transport, health, education)", cpi: 25, wpi: 0, d: 5 },
] as const;

export function InflationBasket() {
  const [d, setD] = useState<number[]>(BASKET.map((b) => b.d));
  const set = (i: number, v: number) => setD((p) => p.map((q, j) => (j === i ? v : q)));
  const cpi = BASKET.reduce((s, b, i) => s + (b.cpi * (100 + d[i])) / 100, 0);
  const wpi = BASKET.reduce((s, b, i) => s + (b.wpi * (100 + d[i])) / 100, 0);
  const worth = 1000 / (cpi / 100);
  return (
    <Figure
      title="Build a CPI and a WPI from the same price changes"
      caption="Last year's index is 100 for both. Set how much each item's price rose over the year. The two indices use different baskets and weights (made-up here), so the same price moves give different inflation rates. Try making only food expensive."
      controls={
        <ControlGrid cols={2}>
          {BASKET.map((b, i) => (
            <Slider key={b.k} label={`${b.k} (price change)`} value={d[i]} onChange={(v) => set(i, v)} min={-10} max={30} step={1} format={(v) => sg(v, 0) + "%"} />
          ))}
        </ControlGrid>
      }
    >
      <div className="space-y-3 px-1 py-2">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th className="py-1.5 pr-2 font-medium">Item</th>
                <th className="px-2 font-medium">CPI weight</th>
                <th className="px-2 font-medium">WPI weight</th>
                <th className="px-2 font-medium">Price change</th>
              </tr>
            </thead>
            <tbody>
              {BASKET.map((b, i) => (
                <tr key={b.k} className="border-b border-zinc-100">
                  <td className="py-1.5 pr-2 text-zinc-700">{b.k}</td>
                  <td className="px-2 tabular-nums">{b.cpi}</td>
                  <td className="px-2 tabular-nums">{b.wpi === 0 ? "not in WPI" : b.wpi}</td>
                  <td className="px-2 tabular-nums">{sg(d[i], 0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Readouts cols={4}>
          <Readout label="CPI (retail)" value={num(cpi, 2)} color={C.blue} sub="Σ weight × price relative" />
          <Readout label="CPI inflation" value={pc(cpi - 100, 2)} color={C.blue} sub="index ÷ 100 − 1" />
          <Readout label="WPI (wholesale)" value={num(wpi, 2)} color={C.orange} sub="goods only" />
          <Readout label="WPI inflation" value={pc(wpi - 100, 2)} color={C.orange} sub="index ÷ 100 − 1" />
        </Readouts>
        <Readouts cols={2}>
          <Readout label="CPI inflation − WPI inflation" value={sg(cpi - wpi, 2) + " pp"} sub="the gap comes from weights and coverage" />
          <Readout label="Purchasing power of ₹ 1,000 kept in a drawer" value={"₹ " + num(worth)} color={C.red} sub="what it buys, in last year's prices" />
        </Readouts>
      </div>
    </Figure>
  );
}

export function CostSqueeze() {
  const [infl, setInfl] = useState(10);
  const [pass, setPass] = useState(50);
  const rev = 100 * (1 + (pass / 100) * (infl / 100));
  const mat = 60 * (1 + infl / 100);
  const other = 25;
  const profit = rev - mat - other;
  const margin = (profit / rev) * 100;
  return (
    <Figure
      title="Who wins and loses when input prices rise?"
      caption="Kaveri Foods sells ₹ 100 of goods: ₹ 60 goes on raw materials, ₹ 25 on other costs, ₹ 15 is profit (a 15% margin). Raw material prices rise by the inflation rate. 'Pass-through' is how much of that rise Kaveri can add to its own selling price."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Raw-material inflation" value={infl} onChange={setInfl} min={0} max={20} step={1} format={(v) => v + "%"} />
          <Slider label="Pass-through to selling price" value={pass} onChange={setPass} min={0} max={100} step={5} format={(v) => v + "%"} hint="0% = no pricing power, 100% = full pricing power" />
        </ControlGrid>
      }
    >
      <div className="space-y-3 px-1 py-2">
        <Readouts cols={4}>
          <Readout label="Sales" value={"₹ " + num(rev, 1)} color={C.blue} sub="was ₹ 100" />
          <Readout label="Raw materials" value={"₹ " + num(mat, 1)} color={C.orange} sub="was ₹ 60" />
          <Readout label="Profit" value={"₹ " + num(profit, 1)} color={profit >= 15 ? C.green : C.red} sub="was ₹ 15" />
          <Readout label="Profit margin" value={pc(margin)} color={margin >= 15 ? C.green : C.red} sub="was 15.0%" />
        </Readouts>
        <p className="text-xs text-zinc-500">
          With no pricing power, inflation squeezes the margin. A firm that can raise prices as fast as its costs keeps its rupee margin (and a firm whose costs are fixed while it sells at rising prices can even gain).
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Monetary policy simulator, lendable funds, fiscal calculator     */
/* ------------------------------------------------------------------ */

type Tool = "repo" | "rrepo" | "bank" | "crr" | "slr";

const TOOLS: { v: Tool; label: string; w: number; what: string }[] = [
  { v: "repo", label: "Repo rate", w: 1, what: "Rate at which the central bank lends to banks against securities, for the very short term." },
  { v: "rrepo", label: "Reverse repo", w: 0.5, what: "Rate at which the central bank borrows money from banks against securities." },
  { v: "bank", label: "Bank rate", w: 0.5, what: "Rate at which the central bank lends to commercial banks without collateral, for medium to long term or an emergency." },
  { v: "crr", label: "CRR", w: 0.6, what: "Minimum share of deposits that banks must keep as cash with the central bank." },
  { v: "slr", label: "SLR", w: 0.4, what: "Minimum share of deposits that banks must keep in cash equivalents such as gold and government securities." },
];

function bondPrice(y: number): number {
  let p = 0;
  for (let t = 1; t <= 10; t++) p += 7 / (1 + y / 100) ** t;
  return p + 100 / (1 + y / 100) ** 10;
}

export function PolicySimulator() {
  const [tool, setTool] = useState<Tool>("repo");
  const [dl, setDl] = useState(0.5);
  const t = TOOLS.find((q) => q.v === tool) ?? TOOLS[0];
  const e = t.w * dl;
  const lend = 10 + e;
  const y = 7 + e;
  const bp = bondPrice(y);
  const bp0 = bondPrice(7);
  const eq = (6 / (6 + e) - 1) * 100;
  const dir = dl > 0 ? "tightens" : dl < 0 ? "loosens" : "no change";
  const stance = dl > 0 ? "Contractionary" : dl < 0 ? "Expansionary" : "Unchanged";
  const col = dl > 0 ? C.red : dl < 0 ? C.green : C.faint;
  return (
    <Figure
      title="Move a monetary policy tool"
      caption="Pick a tool and raise or cut it. The strengths (how much each tool moves market rates) are made up so you can see sizes; for the exam, learn the direction: tighter policy means less liquidity, higher rates, lower bond prices, lower equity valuations and a hit to loan-driven sectors."
      controls={
        <div className="space-y-3">
          <Segmented value={tool} onChange={setTool} options={TOOLS.map((q) => ({ value: q.v, label: q.label }))} />
          <p className="text-sm text-zinc-600">{t.what}</p>
          <Slider label="Change in the tool (percentage points)" value={dl} onChange={setDl} min={-1} max={1} step={0.25} format={(v) => sg(v, 2)} />
        </div>
      }
    >
      <div className="space-y-3 px-1 py-2">
        <Readouts cols={3}>
          <Readout label="Policy stance" value={stance} color={col} sub={`liquidity ${dir}`} />
          <Readout label="Bank lending rate" value={pc(lend, 2)} sub="was 10.00%" />
          <Readout label="10-yr government bond yield" value={pc(y, 2)} sub="was 7.00%" />
          <Readout label="Price of an existing 7% bond" value={num(bp, 2)} color={bp >= bp0 ? C.green : C.red} sub={`was ${num(bp0, 2)}; face value 100`} />
          <Readout label="Equity value (same profits, new discount rate)" value={sg(eq, 1) + "%"} color={eq >= 0 ? C.green : C.red} sub="cost of equity moves with rates" />
          <Readout label="Real estate and auto demand" value={dl > 0 ? "falls" : dl < 0 ? "rises" : "steady"} color={col} sub="buyers rely on loans" />
        </Readouts>
        <p className="text-xs text-zinc-500">
          Inflation pressure {dl > 0 ? "eases (people save more and spend less)" : dl < 0 ? "builds (cheap money, more spending)" : "is unchanged"}. Toy model: equity value = profit ÷ (cost of equity − growth), with cost of equity 12% + the rate change and growth 6%.
        </p>
      </div>
    </Figure>
  );
}

export function LendableFunds() {
  const [crr, setCrr] = useState(4);
  const [slr, setSlr] = useState(18);
  const dep = 1000;
  const cash = (dep * crr) / 100;
  const sec = (dep * slr) / 100;
  const lend = dep - cash - sec;
  return (
    <Figure
      title="What a bank can lend out of ₹ 1,000 crore of deposits"
      caption="CRR and SLR percentages are only illustrations. Raise either one and see how much is left to lend."
      controls={
        <ControlGrid cols={2}>
          <Slider label="CRR (cash with central bank)" value={crr} onChange={setCrr} min={0} max={15} step={0.5} format={(v) => v + "%"} />
          <Slider label="SLR (cash, gold, government securities)" value={slr} onChange={setSlr} min={0} max={40} step={1} format={(v) => v + "%"} />
        </ControlGrid>
      }
    >
      <div className="space-y-3 px-1 py-2">
        <div className="flex h-8 w-full overflow-hidden rounded-lg border border-zinc-200 text-[11px] font-semibold text-white">
          <div className="flex items-center justify-center" style={{ width: `${crr.toFixed(2)}%`, backgroundColor: C.red }} />
          <div className="flex items-center justify-center" style={{ width: `${slr.toFixed(2)}%`, backgroundColor: C.orange }} />
          <div className="flex flex-1 items-center justify-center" style={{ backgroundColor: C.green }}>
            free to lend
          </div>
        </div>
        <Readouts cols={4}>
          <Readout label="Held as CRR cash" value={"₹ " + num(cash, 1) + " cr"} color={C.red} />
          <Readout label="Held as SLR assets" value={"₹ " + num(sec, 1) + " cr"} color={C.orange} />
          <Readout label="Free to lend" value={"₹ " + num(lend, 1) + " cr"} color={C.green} sub="deposits × (1 − CRR − SLR)" />
          <Readout label="Share lendable" value={pc(100 - crr - slr)} />
        </Readouts>
        <p className="text-xs text-zinc-500">Simplified: only the two ratios are subtracted. A banker also keeps buffers, but the exam idea is that higher CRR or SLR leaves less to lend.</p>
      </div>
    </Figure>
  );
}

export function FiscalCalc() {
  const [gdp, setGdp] = useState(1000);
  const [tax, setTax] = useState(120);
  const [nontax, setNontax] = useState(20);
  const [cap, setCap] = useState(10);
  const [rev, setRev] = useState(150);
  const [capex, setCapex] = useState(30);
  const receipts = tax + nontax + cap;
  const spend = rev + capex;
  const fd = spend - receipts;
  const fdp = (fd / gdp) * 100;
  const pool = 300;
  const left = pool - Math.max(0, fd);
  const yld = 6.5 + 0.3 * (fdp - 3);
  const stance = fdp < 0 ? "Surplus, contractionary" : fdp < 0.5 ? "Balanced, neutral" : "Deficit, expansionary";
  return (
    <Figure
      title="Fiscal deficit calculator"
      caption="All amounts in ₹ thousand crore for Ambara. Receipts here exclude any borrowing. Whatever the government spends beyond its receipts has to be borrowed, and that borrowing competes with companies for the same savings."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Tax revenue" value={tax} onChange={setTax} min={80} max={180} step={5} />
          <Slider label="Non-tax revenue (interest, dividends)" value={nontax} onChange={setNontax} min={5} max={50} step={5} />
          <Slider label="Capital receipts without borrowing (e.g. disinvestment)" value={cap} onChange={setCap} min={0} max={40} step={5} />
          <Slider label="Revenue expenditure (salaries, interest, welfare)" value={rev} onChange={setRev} min={100} max={230} step={5} />
          <Slider label="Capital expenditure" value={capex} onChange={setCapex} min={10} max={80} step={5} />
          <Slider label="GDP" value={gdp} onChange={setGdp} min={800} max={1200} step={50} />
        </ControlGrid>
      }
    >
      <div className="space-y-3 px-1 py-2">
        <Readouts cols={4}>
          <Readout label="Total receipts" value={num(receipts)} color={C.green} sub="tax + non-tax + capital" />
          <Readout label="Total expenditure" value={num(spend)} color={C.orange} sub="revenue + capital" />
          <Readout label="Fiscal deficit" value={sg(fd, 0)} color={fd > 0 ? C.red : C.green} sub="expenditure − receipts" />
          <Readout label="Deficit as % of GDP" value={pc(fdp)} color={fdp > 0 ? C.red : C.green} sub={stance} />
        </Readouts>
        <div>
          <div className="mb-1 text-xs font-medium text-zinc-500">A pool of {pool} of savings that can be lent: how much the government takes</div>
          <div className="flex h-6 w-full overflow-hidden rounded-lg border border-zinc-200 text-[11px] font-semibold text-white">
            <div className="flex items-center justify-center" style={{ width: `${Math.min(100, Math.max(0, (fd / pool) * 100)).toFixed(2)}%`, backgroundColor: C.red }} />
            <div className="flex flex-1 items-center justify-center" style={{ backgroundColor: C.blue }}>
              left for companies: {num(left)}
            </div>
          </div>
        </div>
        <p className="text-xs text-zinc-500">
          Toy rule for crowding out: each 1% of GDP of extra borrowing adds 0.3 percentage points to the government bond yield, starting from 6.5% at a 3% deficit. Now it is {pc(yld, 2)}. Higher government yields raise borrowing costs for companies too.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Balance of payments and the rupee                                */
/* ------------------------------------------------------------------ */

export function BopBuilder() {
  const [ex, setEx] = useState(310);
  const [im, setIm] = useState(440);
  const [sv, setSv] = useState(95);
  const [inc, setInc] = useState(15);
  const [ka, setKa] = useState(1);
  const [fdi, setFdi] = useState(20);
  const [fpi, setFpi] = useState(5);
  const [ln, setLn] = useState(4);
  const [eo, setEo] = useState(0);
  const ca = ex - im + sv + inc;
  const fa = fdi + fpi + ln;
  const res = ca + ka + fa + eo;
  return (
    <Figure
      title="Balance of payments in US$ billion (fictional)"
      caption="Current account: trade in goods and services and recurring income. Capital account (new BPM6 layout): non-produced, non-financial assets and capital transfers. Financial account: FDI, portfolio flows, loans, derivatives, reserve assets. Net inflows are shown as positive. Try a big deficit with weak inflows."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Goods exports" value={ex} onChange={setEx} min={250} max={400} step={5} />
          <Slider label="Goods imports" value={im} onChange={setIm} min={330} max={500} step={5} />
          <Slider label="Services, net" value={sv} onChange={setSv} min={60} max={120} step={5} />
          <Slider label="Income and transfers, net" value={inc} onChange={setInc} min={0} max={40} step={1} />
          <Slider label="Capital account, net" value={ka} onChange={setKa} min={-5} max={10} step={1} />
          <Slider label="FDI, net inflow" value={fdi} onChange={setFdi} min={0} max={50} step={1} />
          <Slider label="Portfolio (FPI), net inflow" value={fpi} onChange={setFpi} min={-40} max={40} step={1} />
          <Slider label="Loans, net inflow" value={ln} onChange={setLn} min={-20} max={30} step={1} />
          <Slider label="Errors and omissions" value={eo} onChange={setEo} min={-10} max={10} step={1} />
        </ControlGrid>
      }
    >
      <div className="space-y-3 px-1 py-2">
        <Readouts cols={4}>
          <Readout label="Current account" value={sg(ca, 0)} color={ca >= 0 ? C.green : C.red} sub={ca >= 0 ? "surplus" : "deficit (CAD)"} />
          <Readout label="Capital account" value={sg(ka, 0)} color={C.violet} />
          <Readout label="Financial account" value={sg(fa, 0)} color={fa >= 0 ? C.green : C.red} sub="FDI + FPI + loans" />
          <Readout label="Change in forex reserves" value={sg(res, 0)} color={res >= 0 ? C.green : C.red} sub="CA + capital + financial + errors" />
        </Readouts>
        <p className="text-sm text-zinc-700">
          {res >= 0
            ? "The inflows cover the current account gap, so reserves are not drained and the currency has support."
            : "Inflows fall short of the current account deficit, so the country must draw down forex reserves or let its currency weaken."}
        </p>
        <div className="text-xs text-zinc-500">
          FDI is steady, long-term money that brings management and technology. FPI money can leave quickly (“hot money”): drag it to −40 and watch the reserves.
        </div>
      </div>
    </Figure>
  );
}

export function RupeeImpact() {
  const [r, setR] = useState(80);
  const expRev = (500 * r) / 10;
  const expProfit = expRev - 3000;
  const impCost = (400 * r) / 10;
  const impProfit = 3700 - impCost - 300;
  const e0 = 1000;
  const i0 = 200;
  return (
    <Figure
      title="One rupee rate, two companies"
      caption="Nilgiri Infotech earns US$ 500 million a year and spends ₹ 3,000 crore, all in rupees. Sagar Oil Marketing buys US$ 400 million of crude and sells in rupees at a fixed ₹ 3,700 crore, with ₹ 300 crore of other costs. Move the rate (rupees per US dollar; a higher number means a weaker rupee). Base case is 80."
      controls={<Slider label="Rupees per US$" value={r} onChange={setR} min={70} max={95} step={1} />}
    >
      <div className="space-y-3 px-1 py-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="text-sm font-semibold text-zinc-800">Nilgiri Infotech (exporter)</div>
            <div className="mt-1 text-sm text-zinc-600">Rupee revenue: ₹ {num(expRev)} crore</div>
            <div className="text-sm text-zinc-600">Profit: ₹ {num(expProfit)} crore ({sg(expProfit - e0, 0)} vs base)</div>
            <div className="mt-2"><Bar pct={(Math.max(0, expProfit) / 2500) * 100} color={expProfit >= e0 ? C.green : C.red} /></div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="text-sm font-semibold text-zinc-800">Sagar Oil Marketing (importer)</div>
            <div className="mt-1 text-sm text-zinc-600">Crude cost: ₹ {num(impCost)} crore</div>
            <div className="text-sm text-zinc-600">Profit: ₹ {num(impProfit)} crore ({sg(impProfit - i0, 0)} vs base)</div>
            <div className="mt-2"><Bar pct={(Math.max(0, impProfit) / 2500) * 100} color={impProfit >= i0 ? C.green : C.red} /></div>
          </div>
        </div>
        <p className="text-xs text-zinc-500">
          A weaker rupee makes exports more competitive and imports dearer. A persistent current account deficit tends to weaken the currency, which is why analysts watch both together.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Trends lab and business cycle                                    */
/* ------------------------------------------------------------------ */

const SEASON = [-5, 2, 7, -4];
const NQ = 48;

export function TrendsLab() {
  const [useTrend, setUseTrend] = useState(true);
  const [useCycle, setUseCycle] = useState(false);
  const [useSeason, setUseSeason] = useState(false);
  const [useNoise, setUseNoise] = useState(false);
  const [yoy, setYoy] = useState(false);
  const [dir, setDir] = useState<"up" | "down">("up");
  const [years, setYears] = useState(4);
  const [amp, setAmp] = useState(8);
  const noise = useMemo(() => {
    const rng = mulberry32(2024);
    return Array.from({ length: NQ }, () => randn(rng));
  }, []);
  const series = useMemo(() => {
    return Array.from({ length: NQ }, (_, t) => {
      const trend = dir === "up" ? 100 + 0.8 * t : 138 - 0.8 * t;
      let y = useTrend ? trend : 100;
      if (useCycle) y += amp * Math.sin((2 * Math.PI * t) / (4 * years));
      if (useSeason) y += SEASON[t % 4];
      if (useNoise) y += 2 * noise[t];
      return y;
    });
  }, [useTrend, useCycle, useSeason, useNoise, dir, years, amp, noise]);
  const trendLine = useMemo(() => Array.from({ length: NQ }, (_, t): [number, number] => [t, dir === "up" ? 100 + 0.8 * t : 138 - 0.8 * t]), [dir]);
  const pts = series.map((v, t): [number, number] => [t, v]);
  const yoyPts: [number, number][] = [];
  for (let t = 4; t < NQ; t++) yoyPts.push([t, (series[t] / series[t - 4] - 1) * 100]);
  return (
    <Figure
      title="Pull a time series apart"
      caption="48 quarters (12 years) of a made-up sales index. Switch each ingredient on and off. Secular trend: a long drift (7 to 10 years or more). Cyclical: a wave of 2 to 6 years. Seasonal: the same pattern every year. Then compare this quarter with the same quarter a year earlier."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Toggle label="Secular trend" checked={useTrend} onChange={setUseTrend} />
            <Toggle label="Cycle" checked={useCycle} onChange={setUseCycle} />
            <Toggle label="Seasonal" checked={useSeason} onChange={setUseSeason} />
            <Toggle label="Noise" checked={useNoise} onChange={setUseNoise} />
            <Toggle label="Year-over-year growth" checked={yoy} onChange={setYoy} />
          </div>
          <ControlGrid cols={3}>
            <Segmented
              value={dir}
              onChange={setDir}
              options={[
                { value: "up", label: "Trend rising" },
                { value: "down", label: "Trend falling" },
              ]}
            />
            <Slider label="Cycle length (years)" value={years} onChange={setYears} min={2} max={6} step={1} />
            <Slider label="Cycle size" value={amp} onChange={setAmp} min={0} max={15} step={1} />
          </ControlGrid>
        </div>
      }
    >
      <div className="space-y-2 px-1 py-2">
        <Plot x={[0, NQ - 1]} y={[60, 160]} ariaLabel="A synthetic quarterly series built from trend, cycle, seasonal and noise parts" xLabel="quarter" yLabel="sales index" height={260}>
          {(s) => (
            <>
              <HLine s={s} y={100} color={C.grid} />
              {useTrend && (useCycle || useSeason || useNoise) && <Polyline s={s} points={trendLine} color={C.muted} dash="5 4" width={1.5} />}
              <Polyline s={s} points={pts} color={C.blue} width={2} />
              <Dot s={s} x={NQ - 1} y={series[NQ - 1]} color={C.blue} />
            </>
          )}
        </Plot>
        <Legend items={[{ label: "Series", color: C.blue }, { label: "Secular trend alone", color: C.muted, dash: true }]} />
        {yoy && (
          <>
            <Plot x={[0, NQ - 1]} y={[-20, 30]} ariaLabel="Year-over-year growth of the same series" xLabel="quarter" yLabel="growth, %" height={200}>
              {(s) => (
                <>
                  <HLine s={s} y={0} color={C.grid} />
                  <Polyline s={s} points={yoyPts} color={C.orange} width={2} />
                </>
              )}
            </Plot>
            <p className="text-xs text-zinc-500">
              Year-over-year growth compares each quarter with the same quarter last year, so the seasonal swings cancel. Turn on Seasonal and compare this chart with the one above.
            </p>
          </>
        )}
      </div>
    </Figure>
  );
}

type Phase = "recovery" | "expansion" | "slowdown" | "recession";

const PHASES: { v: Phase; label: string; a: number; b: number; rows: [string, string][] }[] = [
  {
    v: "expansion",
    label: "Expansion / boom",
    a: 0.25,
    b: 0.5,
    rows: [
      ["Spending and incomes", "Rising; confidence is high"],
      ["Jobs", "More hiring, unemployment falls"],
      ["Loan demand and interest rates", "Both rise as firms and families borrow"],
      ["Inflation", "Climbs, highest near the peak"],
      ["Companies", "Plan capacity expansion"],
    ],
  },
  {
    v: "slowdown",
    label: "Slowdown",
    a: 0.5,
    b: 0.75,
    rows: [
      ["Spending and incomes", "Still rising, but more slowly"],
      ["Jobs", "Hiring cools"],
      ["Loan demand and interest rates", "High prices and rates discourage buying"],
      ["Central bank", "May tighten to control inflation"],
      ["Companies", "Capacity utilisation starts to fall"],
    ],
  },
  {
    v: "recession",
    label: "Recession",
    a: 0.75,
    b: 1,
    rows: [
      ["Spending and incomes", "Falling; confidence drops, people save"],
      ["Jobs", "Layoffs, unemployment rises"],
      ["Loan demand and interest rates", "Rates fall as borrowing falls"],
      ["Inflation", "Falls with weaker consumption"],
      ["Companies", "Expansion plans cut; losses"],
    ],
  },
  {
    v: "recovery",
    label: "Recovery",
    a: 0,
    b: 0.25,
    rows: [
      ["Inflation", "Low, which gives the central bank room"],
      ["Central bank", "Loosens policy and adds liquidity"],
      ["Money", "Easy to get and prices are low"],
      ["Spending", "Consumers start buying again"],
      ["Activity", "Picks up and leads into expansion"],
    ],
  },
];

function wave(x: number): number {
  return -Math.cos(2 * Math.PI * x);
}

export function CyclePhases() {
  const [ph, setPh] = useState<Phase>("expansion");
  const p = PHASES.find((q) => q.v === ph) ?? PHASES[0];
  const seg: [number, number][] = [];
  for (let i = 0; i <= 20; i++) {
    const xx = p.a + ((p.b - p.a) * i) / 20;
    seg.push([xx, wave(xx)]);
  }
  const all: [number, number][] = [];
  for (let i = 0; i <= 80; i++) all.push([i / 80, wave(i / 80)]);
  const mid = (p.a + p.b) / 2;
  return (
    <Figure
      title="The four phases of the economic cycle"
      caption="Pick a phase. The highlighted stretch of the wave moves, and the table shows what usually happens. The length of each phase is unpredictable; only the order is reliable."
      controls={<Segmented value={ph} onChange={setPh} options={PHASES.map((q) => ({ value: q.v, label: q.label }))} />}
    >
      <div className="grid gap-3 px-1 py-2 md:grid-cols-2">
        <Plot x={[0, 1]} y={[-1.4, 1.4]} ariaLabel="One economic cycle with the chosen phase highlighted" axes="none" height={220}>
          {(s) => (
            <>
              <HLine s={s} y={0} color={C.grid} />
              <Polyline s={s} points={all} color={C.faint} width={2} />
              <Polyline s={s} points={seg} color={C.blue} width={4} />
              <Dot s={s} x={mid} y={wave(mid)} r={6} color={C.orange} />
            </>
          )}
        </Plot>
        <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm">
          <div className="mb-2 font-semibold text-zinc-800">{p.label}</div>
          <dl className="space-y-1.5">
            {p.rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[8rem_1fr] gap-2">
                <dt className="text-zinc-500">{k}</dt>
                <dd className="text-zinc-800">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Match games                                                      */
/* ------------------------------------------------------------------ */

type Game = { title: string; caption: string; options: string[]; items: { text: string; answer: number }[] };

const GAMES: Record<"sources" | "trends", Game> = {
  sources: {
    title: "Where would you look?",
    caption: "Match each need to the source of economic information it points to.",
    options: ["Government websites", "Regulator websites (SEBI, RBI, MoF)", "Published research reports", "Economic Survey"],
    items: [
      { text: "The annual official review of how the economy did over the year, with chapters on sectors and prices", answer: 3 },
      { text: "Statement announcing the latest repo rate decision", answer: 1 },
      { text: "A brokerage's forecast of next year's growth and inflation", answer: 2 },
      { text: "A ministry's published statistical release on national accounts", answer: 0 },
      { text: "A SEBI circular on limits for foreign portfolio investors", answer: 1 },
      { text: "An independent think-tank paper on the outlook for the rupee", answer: 2 },
    ],
  },
  trends: {
    title: "Secular, cyclical or seasonal?",
    caption: "Sort each pattern into the right kind of trend.",
    options: ["Secular", "Cyclical", "Seasonal"],
    items: [
      { text: "Demand for paper and ink falls year after year as offices go digital", answer: 0 },
      { text: "Gold jewellery and sweets sell more in festival months, every year", answer: 2 },
      { text: "Steel prices rise for years, new capacity is added, prices slump, weak mills close", answer: 1 },
      { text: "Car sales fall in a slowdown and rebound in the recovery", answer: 1 },
      { text: "Fertiliser sales peak just before each sowing season", answer: 2 },
      { text: "Smartphones slowly change how a whole generation shops, over a decade", answer: 0 },
    ],
  },
};

function MatchGame({ which }: { which: "sources" | "trends" }) {
  const game = GAMES[which];
  const [picked, setPicked] = useState<(number | null)[]>(game.items.map(() => null));
  const right = picked.filter((p, i) => p === game.items[i].answer).length;
  const done = picked.every((p) => p !== null);
  return (
    <Figure title={game.title} caption={game.caption}>
      <div className="space-y-3 px-1 py-2">
        {game.items.map((it, i) => {
          const p = picked[i];
          return (
            <div key={it.text} className="rounded-xl border border-zinc-200 bg-white p-3">
              <div className="mb-2 text-sm text-zinc-800">{it.text}</div>
              <div className="flex flex-wrap gap-2">
                {game.options.map((o, j) => {
                  const chosen = p === j;
                  const ok = chosen && j === it.answer;
                  const bad = chosen && j !== it.answer;
                  return (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setPicked((q) => q.map((v, k) => (k === i && v === null ? j : v)))}
                      className={
                        "rounded-lg border px-2.5 py-1 text-xs font-medium " +
                        (ok ? "border-emerald-400 bg-emerald-50 text-emerald-800" : bad ? "border-red-300 bg-red-50 text-red-800" : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50")
                      }
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
              {p !== null && p !== it.answer && <div className="mt-1.5 text-xs text-zinc-600">Not quite. It is: {game.options[it.answer]}.</div>}
            </div>
          );
        })}
        <div className="flex items-center justify-between text-sm text-zinc-700">
          <span>
            Correct on the first try: {right} of {game.items.length}
          </span>
          {done && (
            <button type="button" onClick={() => setPicked(game.items.map(() => null))} className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium hover:bg-zinc-50">
              Play again
            </button>
          )}
        </div>
      </div>
    </Figure>
  );
}

export function SourceMatch() {
  return <MatchGame which="sources" />;
}
export function TrendSort() {
  return <MatchGame which="trends" />;
}

/* ------------------------------------------------------------------ */
/* 7. Exam drill                                                       */
/* ------------------------------------------------------------------ */


type Fact = [string, string, string[]];

const FACTS: Fact[] = [
  ["Which two bodies are the major influencers of public policy in an economy?", "The government and the central bank", ["Stock exchanges and the government", "The central bank and stock exchanges", "Commercial banks and mutual funds", "SEBI and the stock exchanges"]],
  ["Microeconomics mainly studies:", "Decisions of individuals and firms, and how prices and quantities are set", ["Aggregate output, inflation and unemployment", "The balance of payments", "The government budget", "The exchange rate of the currency"]],
  ["Which question belongs to macroeconomics?", "Why is the overall price level rising?", ["How does one firm choose its output?", "How does a household pick between two brands?", "How does a bakery price its bread?", "Why does one shop charge less than another?"]],
  ["Economic analysis of behaviour starts from the assumption that people:", "Are rational and face trade-offs because resources are limited", ["Never face trade-offs", "Have unlimited resources", "Ignore prices", "Act only at random"]],
  ["GDP is the market value of goods and services produced:", "Within a country's borders, whoever owns the producer", ["By the country's residents, wherever they are", "Only by the government", "Only by exporters", "Only in agriculture and industry"]],
  ["GNP is the market value of goods and services produced:", "By a country's residents, wherever in the world they are", ["Within the country's borders by anyone", "Only by listed companies", "Only by the government", "Only for export"]],
  ["The gap between GDP and GNP is:", "Net factor income from abroad", ["Net exports", "The fiscal deficit", "The current account deficit", "Gross capital formation"]],
  ["Net factor income from abroad is:", "Income received by residents from abroad minus income paid to non-residents", ["Exports minus imports", "Imports minus exports", "FDI minus FPI", "Government revenue minus expenditure"]],
  ["Which is one of the three methods of measuring GDP?", "Expenditure method", ["Savings method", "Reserve method", "Tax method", "Rate method"]],
  ["The product method of measuring GDP counts:", "Final goods and services only, sector by sector", ["Every sale, including intermediate goods", "Only exports", "Only government purchases", "Only agricultural output"]],
  ["The expenditure method adds up:", "Private consumption, government spending, gross capital formation and net exports", ["Wages, profits, rent and interest", "Output of agriculture, industry and services", "Savings, taxes, imports and reserves", "Repo, CRR, SLR and bank rate"]],
  ["The income method adds up:", "Incomes of employees, professionals, entrepreneurs and investors", ["Private consumption and government spending", "Output of agriculture, industry and services", "Exports and imports", "Taxes and subsidies only"]],
  ["Per capita income is:", "National income divided by the total population", ["National income multiplied by population", "GDP divided by exports", "Population divided by national income", "GDP minus population"]],
  ["Why is per capita income a better measure of living standards than national income?", "National income can rise while per capita income falls, if population grows faster", ["It ignores population", "It includes only the rich", "It counts only exports", "It is measured monthly"]],
  ["Savings are defined as:", "Income over expenses", ["Money put into shares", "Money borrowed from banks", "Expenses over income", "Total taxes paid"]],
  ["National saving is the sum of:", "Personal, corporate and public savings", ["Exports, imports and taxes", "Repo, reverse repo and bank rate", "FDI, FPI and loans", "Wages, rent and profits"]],
  ["Corporate savings are:", "Undistributed profits of companies", ["Dividends paid to shareholders", "Taxes paid by companies", "Bank deposits of individuals", "Bonds issued by companies"]],
  ["Savings turn into investments when they are:", "Channelled to companies or government through instruments such as equity and bonds", ["Kept at home as cash", "Spent on consumption", "Used to pay taxes", "Converted to imports"]],
  ["Inflation is best defined as:", "A general rise in the price level that erodes the purchasing power of money", ["A rise in the price of one product", "A fall in the price level", "A rise in the number of jobs", "A rise in the exchange rate"]],
  ["Demand-pull inflation arises when:", "Demand exceeds the available supply", ["Input costs rise", "The currency strengthens", "Unemployment rises", "The fiscal deficit shrinks"]],
  ["Cost-push inflation arises when:", "Input costs rise", ["Demand exceeds supply", "Savings rise", "The central bank cuts CRR", "Exports fall"]],
  ["The Wholesale Price Index tracks:", "Price changes at the wholesale level", ["Price changes at the retail level", "Employment", "The money supply", "The exchange rate"]],
  ["The Consumer Price Index tracks:", "Price changes at the retail level", ["Price changes at the wholesale level", "Employment", "The money supply", "Share prices"]],
  ["Which sectors feel higher interest rates most, because buyers rely on loans?", "Real estate and autos", ["Daily-use packaged staples", "Software services exports", "Drinking water supply", "Postal services"]],
  ["The unemployment rate is:", "The share of people who are eligible and willing to work but have no job", ["The share of the population above 60", "The share of people in government jobs", "The share of workers in agriculture", "The number of vacancies"]],
  ["In a slowdown, the unemployment rate usually:", "Rises", ["Falls", "Stays fixed by law", "Becomes zero", "Is unaffected by output"]],
  ["Foreign Direct Investment differs from portfolio investment because the FDI investor:", "Takes part in decisions and drives the business", ["Only buys shares passively", "Cannot own more than 1%", "Invests only in bonds", "Never brings technology"]],
  ["Why is FPI money called 'hot money'?", "It can be pulled out quickly", ["It earns the highest return", "It is invested for decades", "It brings management skills", "It is exempt from limits"]],
  ["Which is a benefit of FDI named in the chapter?", "Jobs, technology and management skills", ["Capital that can leave in a day", "A guaranteed lower fiscal deficit", "Removal of all foreign competition", "Fixed returns guaranteed by the government"]],
  ["Fiscal deficit is:", "The budgeted excess of government expenditure over its revenues, usually shown as a share of GDP", ["Imports minus exports", "Excess of exports over imports", "Fall in forex reserves", "Excess of savings over investment"]],
  ["A fiscal deficit is bridged mainly by:", "Short-term and long-term market borrowing", ["Printing import licences", "Lowering the CRR", "Cutting the repo rate", "Raising the FPI limit"]],
  ["A large fiscal deficit, funded by heavy borrowing, tends to:", "Push up interest rates and make it harder for companies to raise funds", ["Lower interest rates for companies", "Strengthen the rupee by itself", "Remove inflation", "Raise corporate savings"]],
  ["Expansionary fiscal policy means the government:", "Spends more and taxes less, which results in a deficit", ["Spends less and taxes more", "Raises the CRR", "Raises the repo rate", "Sells foreign currency"]],
  ["Contractionary fiscal policy means the government:", "Spends less and taxes more, which moves the budget toward surplus", ["Spends more and taxes less", "Cuts the repo rate", "Lowers the SLR", "Buys securities from banks"]],
  ["In a repo, the central bank:", "Lends to banks against securities, with a promise to be repaid and return them", ["Borrows from banks against securities", "Lends to banks with no collateral", "Raises the SLR", "Buys foreign currency"]],
  ["In a reverse repo, the central bank:", "Borrows money from banks against securities", ["Lends to banks against securities", "Lends with no collateral", "Sets the CRR", "Issues new notes"]],
  ["As the workbook describes it, the bank rate is the rate at which the central bank:", "Lends to commercial banks without collateral, for the medium to long term or emergencies", ["Lends against securities for the very short term", "Borrows from banks against securities", "Sets the minimum cash banks must hold", "Sets the minimum securities banks must hold"]],
  ["The Cash Reserve Ratio is the minimum share of deposits that banks must hold:", "As cash with the central bank", ["In gold and government securities", "In shares of listed companies", "In loans to the government", "In foreign currency"]],
  ["The Statutory Liquidity Ratio is the minimum share of deposits that banks must hold:", "In cash equivalents such as gold and government securities", ["As cash with the central bank", "In listed shares", "In real estate", "In foreign loans"]],
  ["Expansionary monetary policy:", "Raises the money supply and lowers interest rates", ["Cuts the money supply and raises rates", "Raises taxes", "Cuts government spending", "Raises the CRR"]],
  ["Contractionary monetary policy is meant to:", "Cool an overheated economy by slowing money supply and raising rates", ["Lift a slowing economy", "Raise government spending", "Cut taxes", "Lower the repo rate"]],
  ["A rise in CRR leaves banks with:", "Less money to lend", ["More money to lend", "The same money to lend", "No deposits", "Higher SLR automatically"]],
  ["A country has a current account deficit when:", "Imports exceed exports", ["Exports exceed imports", "FDI exceeds FPI", "Forex reserves rise", "The fiscal deficit is under 3%"]],
  ["A persistently high current account deficit tends to:", "Weaken the currency and make imports dearer", ["Strengthen the currency by itself", "Make imports cheaper", "Make foreign borrowing cheaper", "Lower inflation by itself"]],
  ["A depreciating currency generally:", "Makes the country's exports more competitive", ["Makes exports less competitive", "Makes imports cheaper", "Has no effect on trade", "Always lowers inflation"]],
  ["In the newer BPM6 layout, the capital account covers:", "Non-produced, non-financial assets (patents, rights, land) and capital transfers", ["FDI and portfolio flows", "Exports and imports of goods", "Changes in reserve assets", "Derivative transactions"]],
  ["In the BPM6 layout, FDI and portfolio flows are recorded in the:", "Financial account", ["Current account", "Capital account", "Trade account", "Fiscal account"]],
  ["In the BPM6 layout, the current account, capital account, financial account and errors and omissions together equal:", "The change in the reserve asset position", ["Zero fiscal deficit", "The GDP", "The inflation rate", "The repo rate"]],
  ["Which is a negative of globalisation?", "Trouble in one economy spreads to others, as the 2008 credit crisis did", ["Resources flow to where they earn best", "Consumers gain from global competition", "Developing economies get access to new technology", "Greater choice of foreign products"]],
  ["Secular trends are:", "Long-term changes, which the workbook puts at about 7 to 10 years", ["Predictable annual patterns", "Medium swings of 2 to 6 years", "Daily price moves", "Quarterly results"]],
  ["Cyclical trends are:", "Medium-term swings that reverse and return, over about 2 to 6 years", ["Permanent shifts", "Annual patterns tied to seasons", "Changes lasting over 10 years", "One-off shocks"]],
  ["Seasonal trends are:", "Highly predictable patterns that follow an annual cycle", ["Unpredictable swings", "Permanent changes in technology", "Reversals every 7 to 10 years", "Caused only by interest rates"]],
  ["The correct order of the four phases of the economic cycle is:", "Expansion, slowdown, recession, recovery", ["Recession, expansion, slowdown, recovery", "Slowdown, expansion, recovery, recession", "Recovery, recession, expansion, slowdown", "Expansion, recovery, slowdown, recession"]],
  ["Which describes a recession?", "Layoffs, falling consumption, and falling interest rates and inflation", ["Rising consumption and rising hiring", "Rising loan demand and rising inflation", "Central bank tightening to control prices", "Firms planning capacity expansion"]],
  ["Which describes the start of a recovery?", "Low inflation lets the central bank loosen policy and add liquidity", ["Inflation at its peak", "Firms cutting jobs", "Rising interest rates", "Central bank tightening"]],
  ["In a commodity cycle, high prices lead suppliers to:", "Add capacity, which later pushes prices down", ["Cut capacity at once", "Stop production", "Lower demand", "Fix prices for ten years"]],
  ["Inventory cycles are:", "Short cycles inside a commodity cycle, from stock adjustments by producers and customers", ["Cycles of 7 to 10 years", "Annual weather patterns", "Government budget cycles", "Cycles in the exchange rate"]],
  ["To handle seasonality, analysts often compare a quarter with:", "The same quarter of the previous year", ["The previous quarter", "The best quarter of the year", "The average of all years", "A random quarter"]],
  ["Which is a source of information for economic analysis named in the chapter?", "The Economic Survey", ["Unverified chat-group tips", "A stock tip sheet", "The price of one share", "A company's AGM invitation"]],
  ["If growth is slowing, why does low inflation help an analyst's view of policy?", "It leaves room for the central bank to cut rates and add liquidity", ["It forces the government to raise taxes", "It makes the fiscal deficit vanish", "It makes the rupee fall", "It stops the economic cycle"]],
  ["What does the fiscal deficit tell an analyst about government support for growth?", "Whether the government has room to raise public spending", ["Whether the rupee will fall", "How many jobs exist", "The next repo rate", "The CPI weights"]],
];

const ur = (n: number) => `₹ ${num(n)}`;

function numChoice(rng: Rng, correct: number, wrongs: number[], f: (n: number) => string) {
  const ch = choices(rng, correct, wrongs);
  return { options: ch.options.map(f), answer: ch.answer };
}

function qFact(rng: Rng): DrillQuestion {
  const [q, a, w] = pick(rng, FACTS);
  const ch = choices(rng, a, w);
  return { prompt: q, options: ch.options, answer: ch.answer, solution: <>Correct answer: {a}.</> };
}

function qGdp(rng: Rng): DrillQuestion {
  const c = ri(rng, 40, 70) * 10;
  const i = ri(rng, 15, 30) * 10;
  const g = ri(rng, 10, 20) * 10;
  const x = ri(rng, 8, 20) * 10;
  const m = ri(rng, 8, 20) * 10;
  const gdp = c + i + g + x - m;
  const ch = numChoice(rng, gdp, [c + i + g + x + m, c + i + g + x, c + i + g, c + i + g + m - x], ur);
  return {
    prompt: <>An economy has consumption {num(c)}, investment {num(i)}, government spending {num(g)}, exports {num(x)} and imports {num(m)} (₹ thousand crore). What is GDP by the expenditure method?</>,
    options: ch.options,
    answer: ch.answer,
    solution: <>GDP = C + I + G + (X − M) = {num(c)} + {num(i)} + {num(g)} + ({num(x)} − {num(m)}) = {num(gdp)}.</>,
    shortcut: "Imports are subtracted: they are spending on foreign output.",
  };
}

function qGnp(rng: Rng): DrillQuestion {
  const gdp = ri(rng, 80, 150) * 10;
  const rec = ri(rng, 10, 20) * 5;
  const paid = ri(rng, 6, 16) * 5;
  const nfia = rec - paid;
  const ch = numChoice(rng, gdp + nfia, [gdp - nfia, gdp + rec, gdp - paid, gdp + rec + paid], ur);
  return {
    prompt: <>GDP is {num(gdp)} (₹ thousand crore). Residents received {num(rec)} of income from abroad and paid {num(paid)} to non-residents. What is GNP?</>,
    options: ch.options,
    answer: ch.answer,
    solution: <>NFIA = {num(rec)} − {num(paid)} = {num(nfia)}. GNP = GDP + NFIA = {num(gdp)} + ({num(nfia)}) = {num(gdp + nfia)}.</>,
  };
}

function qReal(rng: Rng): DrillQuestion {
  const g = pick(rng, [4, 6, 8]);
  const d = pick(rng, [105, 110, 115, 120]);
  const y = ((100 + g) * d) / 10;
  const n = (y - 1000) / 10;
  const ch = numChoice(rng, g, [n, n - (d - 100), d - 100, n + (d - 100)], (v) => pc(v));
  return {
    prompt: <>Nominal GDP was ₹ 1,000 thousand crore last year (the base year, deflator 100). This year nominal GDP is ₹ {num(y)} thousand crore and the GDP deflator is {d}. What is real GDP growth?</>,
    options: ch.options,
    answer: ch.answer,
    solution: <>Real GDP = {num(y)} × 100 ÷ {d} = {num(1000 + 10 * g)}. Growth = {num(1000 + 10 * g)} ÷ 1,000 − 1 = {pc(g)}. (Nominal growth was {pc(n)}, but prices rose {d - 100}%.)</>,
    shortcut: "Excel: =(Y*100/D)/1000-1",
  };
}

function qIndex(rng: Rng): DrillQuestion {
  const prev = pick(rng, [200, 300, 400, 500]);
  const a = ri(rng, 3, 12);
  const now = prev + (prev * a) / 100;
  const ch = numChoice(rng, a, [now - prev, ((now - prev) / now) * 100, a + 1, a - 1], (v) => pc(v, 2));
  return {
    prompt: <>A price index stood at {num(prev)} a year ago and is {num(now)} now. What is the inflation rate?</>,
    options: ch.options,
    answer: ch.answer,
    solution: <>Inflation = ({num(now)} − {num(prev)}) ÷ {num(prev)} = {num(now - prev)} ÷ {num(prev)} = {pc(a, 2)}. The point change ({num(now - prev)}) is not a percentage.</>,
  };
}

function qBasket(rng: Rng): DrillQuestion {
  const a = ri(rng, 4, 12);
  const b = ri(rng, 2, 8);
  const c = ri(rng, 1, 6);
  const ans = (50 * a + 30 * b + 20 * c) / 100;
  const ch = numChoice(rng, ans, [(a + b + c) / 3, (20 * a + 30 * b + 50 * c) / 100, a, (a + b + c) / 2], (v) => pc(v, 2));
  return {
    prompt: <>A small basket has weights: food 50%, housing 30%, others 20%. Prices rose {a}% for food, {b}% for housing and {c}% for others. What is the basket’s inflation rate?</>,
    options: ch.options,
    answer: ch.answer,
    solution: <>0.50 × {a} + 0.30 × {b} + 0.20 × {c} = {num(0.5 * a, 2)} + {num(0.3 * b, 2)} + {num(0.2 * c, 2)} = {pc(ans, 2)}.</>,
    shortcut: "Excel: =SUMPRODUCT(weights, changes)",
  };
}

function qFiscal(rng: Rng): DrillQuestion {
  const gdp = ri(rng, 5, 10) * 200;
  const dp = pick(rng, [2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6]);
  const d = (gdp * dp) / 100;
  const r = ri(rng, 20, 40) * 10;
  const e = r + d;
  if (rng() < 0.5) {
    const ch = numChoice(rng, dp, [(e / gdp) * 100, (r / gdp) * 100, (d / e) * 100, dp + 1], (v) => pc(v, 1));
    return {
      prompt: <>A government plans expenditure of ₹ {num(e)} thousand crore against receipts (excluding borrowing) of ₹ {num(r)} thousand crore. GDP is ₹ {num(gdp)} thousand crore. What is the fiscal deficit as a share of GDP?</>,
      options: ch.options,
      answer: ch.answer,
      solution: <>Deficit = {num(e)} − {num(r)} = {num(d)}. As % of GDP: {num(d)} ÷ {num(gdp)} = {pc(dp, 1)}.</>,
    };
  }
  const ch = numChoice(rng, d, [e + r, e, r, d + 10], ur);
  return {
    prompt: <>A government plans expenditure of ₹ {num(e)} thousand crore against receipts (excluding borrowing) of ₹ {num(r)} thousand crore. How much must it borrow in the market?</>,
    options: ch.options,
    answer: ch.answer,
    solution: <>The fiscal deficit is expenditure minus receipts = {num(e)} − {num(r)} = {num(d)}, and it is bridged by borrowing.</>,
  };
}

function qFx(rng: Rng): DrillQuestion {
  const m = ri(rng, 10, 80) * 10;
  const r0 = ri(rng, 70, 85);
  const dr = ri(rng, 2, 8) * (rng() < 0.5 ? 1 : -1);
  const r1 = r0 + dr;
  const ans = (m * dr) / 10;
  const ch = numChoice(rng, ans, [-ans, ans * 10, ans / 10, (m * r1) / 10], (v) => (v > 0 ? "+" : "") + num(v, 1).replace(/\.0$/, "") + " crore");
  return {
    prompt: <>A software exporter earns US$ {num(m)} million a year, all billed in dollars. The rupee moves from ₹ {r0} to ₹ {r1} per US$. By how much does its rupee revenue change? (₹ 1 crore = ₹ 10 million.)</>,
    options: ch.options.map((o) => "₹ " + o),
    answer: ch.answer,
    solution: <>Change in rate = {r1} − {r0} = {sg(dr, 0)}. Change in revenue = {num(m)} × {sg(dr, 0)} = ₹ {num(m * dr)} million = ₹ {num(ans, 1)} crore. A weaker rupee (higher number) raises an exporter’s rupee revenue.</>,
  };
}

function qPerCap(rng: Rng): DrillQuestion {
  const pop = pick(rng, [40, 50, 60, 80, 100, 120]);
  const p = ri(rng, 12, 28) * 500;
  const gdp = (p * pop) / 1000;
  const ch = numChoice(rng, p, [p * 10, p / 10, p * 100, p + 1000], ur);
  return {
    prompt: <>An economy has national income of ₹ {num(gdp)} thousand crore and a population of {pop} crore. What is the per capita income?</>,
    options: ch.options,
    answer: ch.answer,
    solution: <>₹ {num(gdp)} thousand crore = ₹ {num(gdp * 1000)} crore. Divide by {pop} crore people: {num(gdp * 1000)} ÷ {pop} = ₹ {num(p)} per person.</>,
  };
}

function qLend(rng: Rng): DrillQuestion {
  const dep = pick(rng, [500, 1000, 1500, 2000, 2500, 3000]);
  const crr = pick(rng, [3, 4, 5]);
  const slr = ri(rng, 18, 22);
  const lend = (dep * (100 - crr - slr)) / 100;
  const ch = numChoice(rng, lend, [(dep * (100 - crr)) / 100, (dep * (100 - slr)) / 100, (dep * (crr + slr)) / 100, dep], ur);
  return {
    prompt: <>A bank has deposits of ₹ {num(dep)} crore. It must hold CRR of {crr}% and SLR of {slr}% (illustrative). Ignoring other buffers, how much can it lend?</>,
    options: ch.options.map((o) => o + " crore"),
    answer: ch.answer,
    solution: <>Locked up: {crr + slr}% of {num(dep)} = {num((dep * (crr + slr)) / 100)}. Free to lend = {num(dep)} − {num((dep * (crr + slr)) / 100)} = {num(lend)} crore.</>,
  };
}

function qCaselet(rng: Rng, force?: number): DrillQuestion {
  return { ...qCaseletPart(rng, force), caselet: true };
}

function qCaseletPart(rng: Rng, force?: number): DrillQuestion {
  const g = pick(rng, [4, 6, 8]);
  const d = pick(rng, [105, 110, 115, 120]);
  const y = ((100 + g) * d) / 10;
  const i = Math.round((0.25 * y) / 10) * 10;
  const gv = Math.round((0.13 * y) / 10) * 10;
  const x = ri(rng, 8, 16) * 10;
  let m = ri(rng, 8, 16) * 10;
  if (m === x) m += 10;
  const c = y - i - gv - x + m;
  const n = (y - 1000) / 10;
  const block = (
    <div className="space-y-1">
      <div className="font-semibold">Case: the economy of Ambara (₹ thousand crore)</div>
      <div>
        Consumption {num(c)}, investment {num(i)}, government spending {num(gv)}, exports {num(x)}, imports {num(m)}. Last year (the base year, deflator 100) nominal GDP was 1,000. This year’s GDP deflator is {d}.
      </div>
    </div>
  );
  const k = force ?? ri(rng, 0, 3);
  let q: string;
  let ch: { options: string[]; answer: number };
  let sol: ReactNode;
  if (k === 0) {
    q = "What is this year's nominal GDP?";
    ch = numChoice(rng, y, [y + m, y + 2 * m, c + i + gv, c + i + gv + x], ur);
    sol = <>GDP = {num(c)} + {num(i)} + {num(gv)} + ({num(x)} − {num(m)}) = {num(y)}.</>;
  } else if (k === 1) {
    q = "What is nominal GDP growth?";
    ch = numChoice(rng, n, [g, d - 100, n + (d - 100), y / 10], (v) => pc(v));
    sol = <>GDP = {num(y)}. Growth = ({num(y)} − 1,000) ÷ 1,000 = {pc(n)}.</>;
  } else if (k === 2) {
    q = "What is real GDP growth?";
    ch = numChoice(rng, g, [n, n - (d - 100), d - 100, n + (d - 100)], (v) => pc(v));
    sol = <>Nominal GDP = {num(y)}. Real GDP = {num(y)} × 100 ÷ {d} = {num(1000 + 10 * g)}. Growth = {pc(g)}.</>;
  } else {
    q = "What are net exports?";
    ch = numChoice(rng, x - m, [m - x, x + m, x, m], (v) => (v > 0 ? "+" : "") + num(v));
    sol = <>Net exports = X − M = {num(x)} − {num(m)} = {num(x - m)}. {x > m ? "Exports exceed imports." : "Imports exceed exports."}</>;
  }
  return {
    prompt: (
      <div className="space-y-2">
        {block}
        <div className="font-medium">{q}</div>
      </div>
    ),
    options: ch.options,
    answer: ch.answer,
    solution: sol,
  };
}

const NUMERIC = [qGdp, qGnp, qReal, qIndex, qBasket, qFiscal, qFx, qPerCap, qLend, qCaselet];

export function genNism(rng: Rng): DrillQuestion {
  if (rng() < 0.5) return qFact(rng);
  return pick(rng, NUMERIC)(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => qCaselet(mulberry32(seed), k));
}
