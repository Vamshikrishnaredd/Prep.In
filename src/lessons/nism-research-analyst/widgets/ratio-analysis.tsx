"use client";

import { useMemo, useState } from "react";
import { Figure, Readouts, Readout } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";

/* ------------------------------------------------------------------ helpers */

const num = (n: number) => Math.round(n).toLocaleString("en-US");
const sgn = (n: number) => `${n < 0 ? "−" : n > 0 ? "+" : ""}${num(Math.abs(n))}`;
const pc = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const mx = (x: number, d = 2) => `${x.toFixed(d)}×`;
const rd = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const cr = (n: number) => `₹ ${num(n)} crore`;

type Tone = "good" | "watch" | "info";
const TONE_CLS: Record<Tone, string> = {
  good: "border-emerald-300 bg-emerald-50",
  watch: "border-amber-300 bg-amber-50",
  info: "border-zinc-200 bg-white",
};
const TONE_TAG: Record<Tone, string> = {
  good: "text-emerald-800",
  watch: "text-amber-800",
  info: "text-zinc-500",
};

/* ------------------------------------------------------------------ 1. ratio dashboard */

type Dash = { sales: number; margin: number; dep: number; debt: number; rate: number; inv: number; rec: number; pay: number; cash: number };
const DASH0: Dash = { sales: 4000, margin: 20, dep: 300, debt: 1500, rate: 9, inv: 500, rec: 600, pay: 400, cash: 200 };
const FIXED_ASSETS = 4000;
const OTHER_CL = 200;
const TAX = 0.25;

function dashCalc(s: Dash) {
  const ebitda = (s.sales * s.margin) / 100;
  const ebit = ebitda - s.dep;
  const interest = (s.debt * s.rate) / 100;
  const pbt = ebit - interest;
  const pat = pbt - Math.max(0, pbt) * TAX;
  const ca = s.inv + s.rec + s.cash;
  const cl = s.pay + OTHER_CL;
  const ta = FIXED_ASSETS + ca;
  const eq = ta - cl - s.debt;
  return { ebitda, ebit, interest, pbt, pat, ca, cl, ta, eq };
}

type RatioRow = { name: string; value: string; tone: Tone; note: string; excel: string };

function dashRatios(s: Dash): RatioRow[] {
  const d = dashCalc(s);
  const okEq = d.eq > 0;
  const na = "n/a";
  const cover = d.interest > 0 ? d.ebit / d.interest : Infinity;
  const info = "Higher is better; judge it against peers and the company's own past.";
  return [
    { name: "EBITDA margin", value: pc(d.ebitda / s.sales), tone: "info", note: info, excel: "=B3/B2" },
    { name: "EBIT (operating) margin", value: pc(d.ebit / s.sales), tone: "info", note: info, excel: "=B5/B2" },
    { name: "PAT margin", value: pc(d.pat / s.sales), tone: "info", note: info, excel: "=B7/B2" },
    { name: "ROE", value: okEq ? pc(d.pat / d.eq) : na, tone: "info", note: "Profit per rupee of owners' money. " + info, excel: "=B7/B16" },
    { name: "ROCE", value: okEq ? pc(d.ebit / (d.eq + s.debt)) : na, tone: "info", note: "Pre-tax operating profit per rupee of equity plus debt.", excel: "=B5/(B16+B15)" },
    {
      name: "Debt / equity",
      value: okEq ? mx(s.debt / d.eq) : na,
      tone: okEq && s.debt / d.eq <= 1 ? "good" : "watch",
      note: okEq && s.debt / d.eq <= 1 ? "At or under 1: inside the conservative benchmark." : "Above 1: judge by industry, track record and the project.",
      excel: "=B15/B16",
    },
    {
      name: "Interest coverage",
      value: cover === Infinity ? "no interest" : mx(cover),
      tone: cover < 1 ? "watch" : "good",
      note: cover < 1 ? "Below 1: earnings do not even cover the interest bill." : "Earnings cover the interest this many times; higher is more comfortable.",
      excel: "=B5/B6",
    },
    {
      name: "Current ratio",
      value: mx(d.ca / d.cl),
      tone: d.ca / d.cl < 1 ? "watch" : "good",
      note: d.ca / d.cl < 1 ? "Below 1 is not automatically bad: firms paid in cash up front often run this way." : "Current assets exceed current liabilities.",
      excel: "=(B9+B10+B11)/B14",
    },
    { name: "Quick ratio", value: mx((d.ca - s.inv) / d.cl), tone: (d.ca - s.inv) / d.cl < 1 ? "watch" : "good", note: "Like the current ratio but leaves out inventory, which cannot turn into cash at once.", excel: "=(B10+B11)/B14" },
    { name: "Asset turnover", value: mx(s.sales / d.ta), tone: "info", note: "Sales per rupee of assets. " + info, excel: "=B2/B13" },
    { name: "Inventory turnover", value: mx(s.sales / s.inv, 1), tone: "info", note: "Workbook formula: sales ÷ inventory. Fast for FMCG, slow for capital goods.", excel: "=B2/B9" },
    { name: "Receivable turnover", value: mx(s.sales / s.rec, 1), tone: "info", note: "Sales ÷ receivables. A low value means easy credit or slow recovery.", excel: "=B2/B10" },
  ];
}

function RatioCard({ r }: { r: RatioRow }) {
  return (
    <div className={`min-w-0 rounded-xl border px-3 py-2 ${TONE_CLS[r.tone]}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-semibold text-zinc-700">{r.name}</span>
        <span className="font-mono text-[15px] font-semibold tabular-nums text-zinc-900">{r.value}</span>
      </div>
      <p className={`mt-0.5 text-[11.5px] leading-snug ${TONE_TAG[r.tone]}`}>{r.note}</p>
      <p className="mt-0.5 font-mono text-[10.5px] text-zinc-500">{r.excel}</p>
    </div>
  );
}

export function RatioDashboard() {
  const [s, setS] = useState<Dash>(DASH0);
  const set = (k: keyof Dash) => (v: number) => setS((p) => ({ ...p, [k]: v }));
  const d = dashCalc(s);
  const rows = dashRatios(s);
  const stmt: [number, string, number][] = [
    [2, "Net sales", s.sales],
    [3, "EBITDA", d.ebitda],
    [4, "Depreciation", s.dep],
    [5, "EBIT", d.ebit],
    [6, "Interest", d.interest],
    [7, "PAT (25% tax)", d.pat],
    [9, "Inventory", s.inv],
    [10, "Receivables", s.rec],
    [11, "Cash", s.cash],
    [12, "Fixed assets", FIXED_ASSETS],
    [13, "Total assets", d.ta],
    [14, "Current liabilities", d.cl],
    [15, "Debt (long term)", s.debt],
    [16, "Equity (balancing)", d.eq],
  ];
  return (
    <Figure
      title="Ratio dashboard: Sahyadri Cement Ltd"
      layout="side"
      caption="Move a slider and watch which ratios react. Equity is the balancing figure, so more debt for the same assets means less equity. Amounts are ₹ crore; ratios use year-end figures to keep the toy simple (real analysis uses averages)."
      controls={
        <ControlGrid cols={1}>
          <Slider label="Net sales" value={s.sales} onChange={set("sales")} min={2000} max={6000} step={100} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="EBITDA margin" value={s.margin} onChange={set("margin")} min={8} max={35} step={1} format={(v) => `${v}%`} />
          <Slider label="Depreciation" value={s.dep} onChange={set("dep")} min={100} max={600} step={25} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Debt" value={s.debt} onChange={set("debt")} min={0} max={3000} step={100} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Interest rate" value={s.rate} onChange={set("rate")} min={6} max={14} step={0.5} format={(v) => `${v.toFixed(1)}%`} />
          <Slider label="Inventory" value={s.inv} onChange={set("inv")} min={100} max={1200} step={50} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Receivables" value={s.rec} onChange={set("rec")} min={100} max={1500} step={50} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Payables" value={s.pay} onChange={set("pay")} min={100} max={1000} step={50} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Cash" value={s.cash} onChange={set("cash")} min={50} max={600} step={50} format={(v) => `₹ ${num(v)} cr`} />
          <Button variant="secondary" size="sm" onClick={() => setS(DASH0)}>
            Reset
          </Button>
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-[12px]">
            <thead className="bg-zinc-50 text-zinc-500">
              <tr>
                <th className="px-2 py-1 text-left font-medium">Row</th>
                <th className="px-2 py-1 text-left font-medium">Item (column B in Excel)</th>
                <th className="px-2 py-1 text-right font-medium">₹ crore</th>
              </tr>
            </thead>
            <tbody>
              {stmt.map(([row, label, v]) => (
                <tr key={row} className="border-t border-zinc-100">
                  <td className="px-2 py-0.5 font-mono text-zinc-500">B{row}</td>
                  <td className="px-2 py-0.5 text-zinc-700">{label}</td>
                  <td className="px-2 py-0.5 text-right font-mono tabular-nums text-zinc-900">{v < 0 ? `−${num(-v)}` : num(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {d.eq <= 0 ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">Equity is zero or negative: the company owes more than it owns, so equity-based ratios are meaningless.</p> : null}
        <div className="grid gap-2 sm:grid-cols-2">
          {rows.map((r) => (
            <RatioCard key={r.name} r={r} />
          ))}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. DuPont lab */

type Firm = { m: number; t: number; e: number };
const FIRM_A: Firm = { m: 18, t: 1, e: 2 };
const FIRM_B: Firm = { m: 6, t: 1.5, e: 4 };

function FirmPanel({ name, firm, onChange, shock, accent }: { name: string; firm: Firm; onChange: (f: Firm) => void; shock: number; accent: string }) {
  const roe = (firm.m / 100) * firm.t * firm.e;
  const stressed = ((firm.m - shock) / 100) * firm.t * firm.e;
  const liab = 1 - 1 / firm.e;
  return (
    <div className="min-w-0 rounded-xl border border-zinc-200 bg-white p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-zinc-800">
        <span className="size-2.5 rounded-full" style={{ backgroundColor: accent }} />
        {name}
      </div>
      <div className="space-y-2">
        <Slider label="Net profit margin (PAT ÷ sales)" value={firm.m} onChange={(v) => onChange({ ...firm, m: v })} min={1} max={30} step={0.5} format={(v) => `${v.toFixed(1)}%`} />
        <Slider label="Asset turnover (sales ÷ assets)" value={firm.t} onChange={(v) => onChange({ ...firm, t: v })} min={0.4} max={3} step={0.05} format={(v) => mx(v)} />
        <Slider label="Equity multiplier (assets ÷ equity)" value={firm.e} onChange={(v) => onChange({ ...firm, e: v })} min={1} max={5} step={0.1} format={(v) => mx(v, 1)} />
      </div>
      <p className="mt-3 font-mono text-[12.5px] text-zinc-700">
        {firm.m.toFixed(1)}% × {firm.t.toFixed(2)} × {firm.e.toFixed(1)} = <span className="font-semibold text-zinc-900">{(roe * 100).toFixed(1)}%</span>
      </p>
      <div className="mt-2 h-3 w-full rounded-full bg-zinc-100">
        <div className="h-3 rounded-full" style={{ width: `${Math.max(0, Math.min(100, (roe / 0.6) * 100)).toFixed(2)}%`, backgroundColor: accent }} />
      </div>
      <p className="mt-2 text-[12px] text-zinc-600">
        Liabilities fund {(liab * 100).toFixed(0)}% of assets, equity {((1 - liab) * 100).toFixed(0)}%.
      </p>
      <p className="mt-1 text-[12px] text-zinc-600">
        After a {shock.toFixed(1)} point margin drop, ROE becomes <span className="font-mono font-semibold text-zinc-900">{(stressed * 100).toFixed(1)}%</span>
        {roe > 0 ? <> (a fall of {((1 - stressed / roe) * 100).toFixed(0)}%)</> : null}.
      </p>
    </div>
  );
}

export function DupontLab() {
  const [a, setA] = useState<Firm>(FIRM_A);
  const [b, setB] = useState<Firm>(FIRM_B);
  const [shock, setShock] = useState(0);
  const roeA = (a.m / 100) * a.t * a.e;
  const roeB = (b.m / 100) * b.t * b.e;
  const same = Math.abs(roeA - roeB) < 0.0005;
  return (
    <Figure
      title="Same ROE, different roads"
      caption="The two presets both earn 36% ROE. Now drag the margin-drop slider: the firm that got there with leverage loses far more. Then change any driver and see which one ROE is most sensitive to."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Margin drop (percentage points)" value={shock} onChange={setShock} min={0} max={5} step={0.5} format={(v) => `${v.toFixed(1)} pts`} />
          <div className="flex items-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setA(FIRM_A);
                setB(FIRM_B);
                setShock(0);
              }}
            >
              Reset to the 36% pair
            </Button>
          </div>
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <FirmPanel name="Vaigai Textiles (margin-led)" firm={a} onChange={setA} shock={shock} accent={C.blue} />
          <FirmPanel name="Nilgiri Tea (leverage-led)" firm={b} onChange={setB} shock={shock} accent={C.orange} />
        </div>
        <Readouts cols={3}>
          <Readout label="ROE Vaigai" value={pc(roeA)} color={C.blue} />
          <Readout label="ROE Nilgiri" value={pc(roeB)} color={C.orange} />
          <Readout label="Verdict" value={same ? "Equal ROE" : roeA > roeB ? "Vaigai higher" : "Nilgiri higher"} sub={same ? "check the drivers, not the total" : `gap ${(Math.abs(roeA - roeB) * 100).toFixed(1)} pts`} />
        </Readouts>
        <p className="text-[12.5px] text-zinc-600">
          Excel: <span className="font-mono">=(B7/B2)*(B2/B13)*(B13/B16)</span> gives PAT ÷ equity, because sales and assets cancel.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. cash cycle */

type Cyc = { sales: number; cos: number; rec: number; inv: number; pay: number };
const CYC_PRESETS: Record<string, Cyc> = {
  typical: { sales: 6000, cos: 4500, rec: 800, inv: 700, pay: 500 },
  retail: { sales: 6000, cos: 4500, rec: 50, inv: 600, pay: 1100 },
  slow: { sales: 6000, cos: 4500, rec: 1700, inv: 1300, pay: 400 },
};

export function CashCycle() {
  const [c, setC] = useState<Cyc>(CYC_PRESETS.typical);
  const [base, setBase] = useState("cos");
  const set = (k: keyof Cyc) => (v: number) => setC((p) => ({ ...p, [k]: v }));
  const dso = (365 * c.rec) / c.sales;
  const dio = (365 * c.inv) / (base === "cos" ? c.cos : c.sales);
  const dpo = (365 * c.pay) / c.cos;
  const opCycle = dio + dso;
  const ccc = opCycle - dpo;
  const scale = Math.max(opCycle, dpo, 1);
  const w = (d: number) => `${((d / scale) * 100).toFixed(2)}%`;
  const tied = c.rec + c.inv - c.pay;
  return (
    <Figure
      title="From cash out to cash in"
      layout="side"
      caption="Top lane: stock sits in the godown, then the customer pays late. Bottom lane: the supplier is paid after the payable days. The gap between the two is the stretch you must finance. This one goes beyond the workbook's turnover ratios: days = 365 ÷ turnover."
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="Preset"
            options={[
              { value: "typical", label: "Typical" },
              { value: "retail", label: "Cash retailer" },
              { value: "slow", label: "Slow collector" },
            ]}
            value=""
            onChange={(v) => setC(CYC_PRESETS[v])}
          />
          <Slider label="Net sales" value={c.sales} onChange={set("sales")} min={3000} max={9000} step={250} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Cost of sales" value={c.cos} onChange={set("cos")} min={2000} max={7000} step={250} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Receivables" value={c.rec} onChange={set("rec")} min={0} max={2000} step={50} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Inventory" value={c.inv} onChange={set("inv")} min={100} max={1500} step={50} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Payables" value={c.pay} onChange={set("pay")} min={100} max={1500} step={50} format={(v) => `₹ ${num(v)} cr`} />
          <Segmented
            label="Inventory days based on"
            options={[
              { value: "cos", label: "Cost of sales" },
              { value: "sales", label: "Sales (workbook)" },
            ]}
            value={base}
            onChange={setBase}
          />
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-3">
          <div>
            <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">Operating cycle: stock, then customer credit</div>
            <div className="flex h-8 w-full overflow-hidden rounded-md bg-zinc-50 text-[11px] font-medium text-white">
              <div className="flex items-center justify-center overflow-hidden whitespace-nowrap" style={{ width: w(dio), backgroundColor: C.blue }}>
                {dio >= scale * 0.12 ? `Inventory ${dio.toFixed(0)} d` : ""}
              </div>
              <div className="flex items-center justify-center overflow-hidden whitespace-nowrap" style={{ width: w(dso), backgroundColor: C.aqua }}>
                {dso >= scale * 0.12 ? `Receivables ${dso.toFixed(0)} d` : ""}
              </div>
            </div>
          </div>
          <div>
            <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">Supplier credit</div>
            <div className="flex h-8 w-full overflow-hidden rounded-md bg-zinc-50 text-[11px] font-medium text-white">
              <div className="flex items-center justify-center overflow-hidden whitespace-nowrap" style={{ width: w(dpo), backgroundColor: C.orange }}>
                {dpo >= scale * 0.12 ? `Payables ${dpo.toFixed(0)} d` : ""}
              </div>
            </div>
          </div>
          <div className="text-[12.5px] text-zinc-700">
            {ccc > 0
              ? `You pay suppliers ${dpo.toFixed(0)} days after buying but wait ${opCycle.toFixed(0)} days to be paid: ${ccc.toFixed(0)} days of cash must come from somewhere else.`
              : `Suppliers wait longer (${dpo.toFixed(0)} days) than your stock-plus-collection cycle (${opCycle.toFixed(0)} days): their money funds you for ${Math.abs(ccc).toFixed(0)} days.`}
          </div>
        </div>
        <Readouts cols={4}>
          <Readout label="Inventory days" value={dio.toFixed(1)} color={C.blue} />
          <Readout label="Receivable days" value={dso.toFixed(1)} color={C.aqua} />
          <Readout label="Payable days" value={dpo.toFixed(1)} color={C.orange} />
          <Readout label="Cash cycle" value={`${ccc.toFixed(1)} d`} sub={ccc > 0 ? "must be financed" : "funded by suppliers"} />
        </Readouts>
        <Readouts cols={3}>
          <Readout label="Receivable turnover" value={mx(c.sales / c.rec, 1)} sub="sales ÷ receivables" />
          <Readout label="Inventory turnover" value={mx(base === "cos" ? c.cos / c.inv : c.sales / c.inv, 1)} sub={base === "cos" ? "cost of sales ÷ inventory" : "sales ÷ inventory"} />
          <Readout label="Cash tied up" value={cr(tied)} sub="receivables + inventory − payables" />
        </Readouts>
        <p className="text-[12.5px] text-zinc-600">
          Excel: receivable days <span className="font-mono">=365*B3/B2</span>, inventory days <span className="font-mono">=365*B4/B5</span>, payable days{" "}
          <span className="font-mono">=365*B6/B5</span>, cycle <span className="font-mono">=C3+C4−C6</span> (B2 sales, B3 receivables, B4 inventory, B5 cost of sales, B6 payables).
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. forecast lab */

const F0 = { rev: 5000, margin: 0.18, dep: 250, debt: 1600, rate: 0.1, shares: 50, eq: 2400, nwcPct: 0.2 };

type Fa = { g: number; bps: number; repay: number; payout: number };
function forecast(a: Fa) {
  const rev = F0.rev * (1 + a.g / 100);
  const margin = F0.margin + a.bps / 10000;
  const ebitda = rev * margin;
  const ebit = ebitda - F0.dep;
  const interest = F0.rate * (F0.debt - a.repay / 2);
  const pbt = ebit - interest;
  const pat = pbt - Math.max(0, pbt) * TAX;
  const eps = pat / F0.shares;
  const dNwc = F0.nwcPct * (rev - F0.rev);
  const div = (a.payout / 100) * Math.max(0, pat);
  const eq1 = F0.eq + pat - div;
  return { rev, margin, ebitda, ebit, interest, pbt, pat, eps, dNwc, eq1, roe: pat / eq1 };
}

const BASE_FA: Fa = { g: 0, bps: 0, repay: 0, payout: 30 };
const FA0: Fa = { g: 12, bps: -50, repay: 200, payout: 30 };

export function ForecastLab() {
  const [a, setA] = useState<Fa>(FA0);
  const set = (k: keyof Fa) => (v: number) => setA((p) => ({ ...p, [k]: v }));
  const base = forecast(BASE_FA);
  const f = forecast(a);
  const bars = useMemo(() => {
    const only = (k: keyof Fa) => forecast({ ...BASE_FA, [k]: a[k] }).eps;
    return [
      { label: "Base year", eps: base.eps, color: C.muted },
      { label: "Only growth changes", eps: only("g"), color: C.blue },
      { label: "Only margin changes", eps: only("bps"), color: C.orange },
      { label: "Only debt repayment", eps: only("repay"), color: C.aqua },
      { label: "All assumptions", eps: f.eps, color: C.green },
    ];
  }, [a, base.eps, f.eps]);
  const top = Math.max(...bars.map((b) => b.eps), 0.01);
  const lines: [string, number, number][] = [
    ["Revenue", base.rev, f.rev],
    ["EBITDA", base.ebitda, f.ebitda],
    ["EBIT", base.ebit, f.ebit],
    ["Interest", base.interest, f.interest],
    ["PAT", base.pat, f.pat],
  ];
  return (
    <Figure
      title="Forecast lab: Kaveri Foods Ltd, next year"
      layout="side"
      caption="Base year: revenue ₹ 5,000 crore, EBITDA margin 18%, depreciation ₹ 250 crore, debt ₹ 1,600 crore at 10%, tax 25%, 50 crore shares, equity ₹ 2,400 crore, net working capital 20% of revenue. Change an assumption and read what happens to EPS, extra cash locked in working capital and ROE."
      controls={
        <ControlGrid cols={1}>
          <Slider label="Revenue growth" value={a.g} onChange={set("g")} min={-10} max={30} step={1} format={(v) => `${v}%`} />
          <Slider label="EBITDA margin change" value={a.bps} onChange={set("bps")} min={-300} max={300} step={25} format={(v) => `${sgn(v)} bps`} />
          <Slider label="Debt repaid mid-year" value={a.repay} onChange={set("repay")} min={0} max={800} step={100} format={(v) => `₹ ${num(v)} cr`} />
          <Slider label="Dividend payout" value={a.payout} onChange={set("payout")} min={0} max={80} step={5} format={(v) => `${v}% of PAT`} />
          <Button variant="secondary" size="sm" onClick={() => setA(FA0)}>
            Reset
          </Button>
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-[12.5px]">
            <thead className="bg-zinc-50 text-zinc-500">
              <tr>
                <th className="px-2 py-1 text-left font-medium">₹ crore</th>
                <th className="px-2 py-1 text-right font-medium">Base year</th>
                <th className="px-2 py-1 text-right font-medium">Forecast</th>
                <th className="px-2 py-1 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              {lines.map(([n, x, y]) => (
                <tr key={n} className="border-t border-zinc-100">
                  <td className="px-2 py-0.5 text-zinc-700">{n}</td>
                  <td className="px-2 py-0.5 text-right font-mono tabular-nums">{num(x)}</td>
                  <td className="px-2 py-0.5 text-right font-mono tabular-nums text-zinc-900">{num(y)}</td>
                  <td className="px-2 py-0.5 text-right font-mono tabular-nums text-zinc-500">{sgn(y - x)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Readouts cols={4}>
          <Readout label="EPS" value={`₹ ${f.eps.toFixed(2)}`} sub={`base ₹ ${base.eps.toFixed(2)}`} />
          <Readout label="Extra working capital" value={cr(f.dNwc)} sub="20% × rise in revenue" />
          <Readout label="Closing equity" value={cr(f.eq1)} sub="opening + PAT − dividend" />
          <Readout label="ROE (closing equity)" value={pc(f.roe)} sub={`base ${pc(base.pat / F0.eq)}`} />
        </Readouts>
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">EPS: which assumption moves it?</div>
          <div className="space-y-1.5">
            {bars.map((b) => (
              <div key={b.label} className="flex items-center gap-2 text-[12px]">
                <span className="w-36 shrink-0 text-zinc-600">{b.label}</span>
                <div className="h-4 flex-1 rounded bg-zinc-100">
                  <div className="h-4 rounded" style={{ width: `${Math.max(0, (b.eps / top) * 100).toFixed(2)}%`, backgroundColor: b.color }} />
                </div>
                <span className="w-14 shrink-0 text-right font-mono tabular-nums text-zinc-900">₹ {b.eps.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-[12.5px] text-zinc-600">
          Excel (B2 revenue, B3 margin): revenue <span className="font-mono">=B2*(1+g)</span>, EBITDA <span className="font-mono">=B2*(1+g)*(B3+bps/10000)</span>, interest{" "}
          <span className="font-mono">=rate*(debt−repaid/2)</span>, extra working capital <span className="font-mono">=nwc_pct*(rev1−rev0)</span>, EPS <span className="font-mono">=PAT/shares</span>.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 5. peers */

type Peer = { name: string; sales: number; ebitda: number; dep: number; interest: number; equity: number; debt: number; assets: number; ca: number; cl: number };
const PEERS: Peer[] = [
  { name: "Konkan Paints", sales: 3200, ebitda: 640, dep: 120, interest: 30, equity: 2200, debt: 300, assets: 3400, ca: 1500, cl: 700 },
  { name: "Deccan Coatings", sales: 2800, ebitda: 420, dep: 140, interest: 110, equity: 1300, debt: 1100, assets: 3200, ca: 1000, cl: 800 },
  { name: "Malabar Colours", sales: 3600, ebitda: 540, dep: 100, interest: 20, equity: 1900, debt: 200, assets: 2800, ca: 1300, cl: 700 },
  { name: "Tungabhadra Finishes", sales: 2000, ebitda: 440, dep: 80, interest: 60, equity: 1000, debt: 600, assets: 1900, ca: 700, cl: 300 },
];

type Dir = "high" | "low" | "none";
const PCOLS: { key: string; label: string; dir: Dir; f: (p: Peer) => number; show: (v: number) => string }[] = [
  { key: "em", label: "EBITDA margin", dir: "high", f: (p) => p.ebitda / p.sales, show: (v) => pc(v) },
  { key: "pm", label: "PAT margin", dir: "high", f: (p) => peerPat(p) / p.sales, show: (v) => pc(v) },
  { key: "roe", label: "ROE", dir: "high", f: (p) => peerPat(p) / p.equity, show: (v) => pc(v) },
  { key: "roce", label: "ROCE", dir: "high", f: (p) => (p.ebitda - p.dep) / (p.equity + p.debt), show: (v) => pc(v) },
  { key: "de", label: "Debt / equity", dir: "low", f: (p) => p.debt / p.equity, show: (v) => mx(v) },
  { key: "ic", label: "Interest cover", dir: "high", f: (p) => (p.ebitda - p.dep) / p.interest, show: (v) => mx(v, 1) },
  { key: "cr", label: "Current ratio", dir: "none", f: (p) => p.ca / p.cl, show: (v) => mx(v) },
  { key: "at", label: "Asset turnover", dir: "high", f: (p) => p.sales / p.assets, show: (v) => mx(v) },
];
function peerPat(p: Peer) {
  const pbt = p.ebitda - p.dep - p.interest;
  return pbt - Math.max(0, pbt) * TAX;
}

export function PeerTable() {
  const [sortKey, setSortKey] = useState("roe");
  const [desc, setDesc] = useState(true);
  const [sel, setSel] = useState(0);
  const col = PCOLS.find((c) => c.key === sortKey) ?? PCOLS[0];
  const order = useMemo(() => {
    const idx = PEERS.map((_, i) => i);
    idx.sort((x, y) => (col.f(PEERS[x]) - col.f(PEERS[y])) * (desc ? -1 : 1));
    return idx;
  }, [col, desc]);
  const best = PCOLS.map((c) => {
    const vals = PEERS.map((p) => c.f(p));
    return { best: c.dir === "low" ? Math.min(...vals) : Math.max(...vals), worst: c.dir === "low" ? Math.max(...vals) : Math.min(...vals) };
  });
  const p = PEERS[sel];
  const m = peerPat(p) / p.sales;
  const t = p.sales / p.assets;
  const e = p.assets / p.equity;
  return (
    <Figure
      title="Peer comparison: four paint makers"
      caption="Click a column heading to rank the peers by it; click a company to see its DuPont split. Green is best and red is worst in that column. Current ratio is left uncoloured: a higher value is not always better. All four companies are fictional."
    >
      <div className="space-y-3">
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[640px] text-[12.5px]">
            <thead className="bg-zinc-50 text-zinc-600">
              <tr>
                <th className="px-2 py-1.5 text-left font-medium">Company</th>
                {PCOLS.map((c) => (
                  <th key={c.key} className="px-1 py-1.5 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => {
                        if (c.key === sortKey) setDesc((d) => !d);
                        else {
                          setSortKey(c.key);
                          setDesc(c.dir !== "low");
                        }
                      }}
                      className={`rounded px-1 py-0.5 hover:bg-zinc-200 ${c.key === sortKey ? "bg-indigo-100 text-indigo-800" : ""}`}
                    >
                      {c.label}
                      {c.key === sortKey ? (desc ? " ↓" : " ↑") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {order.map((i) => (
                <tr key={PEERS[i].name} className={`cursor-pointer border-t border-zinc-100 ${i === sel ? "bg-indigo-50/60" : "hover:bg-zinc-50"}`} onClick={() => setSel(i)}>
                  <td className="px-2 py-1 font-medium text-zinc-800">{PEERS[i].name}</td>
                  {PCOLS.map((c, ci) => {
                    const v = c.f(PEERS[i]);
                    const bg = c.dir === "none" ? undefined : v === best[ci].best ? "#dcfce7" : v === best[ci].worst ? "#fee2e2" : undefined;
                    return (
                      <td key={c.key} className="px-2 py-1 text-right font-mono tabular-nums text-zinc-900" style={bg ? { backgroundColor: bg } : undefined}>
                        {c.show(v)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13px] text-zinc-700">
          <span className="font-semibold text-zinc-900">{p.name}</span>: ROE = {pc(m)} margin × {mx(t)} asset turnover × {mx(e)} equity multiplier = <span className="font-mono font-semibold">{pc(m * t * e)}</span>.{" "}
          {e > 2 ? "Leverage is doing a big share of the work here." : e < 1.6 ? "Little leverage: the return comes from operations." : "A moderate dose of leverage."}
        </div>
        <p className="text-[12.5px] text-zinc-600">
          Excel: put the peers in rows and copy one formula down the column, e.g. ROE <span className="font-mono">=F2/H2</span>, then sort with Data → Sort.
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 6. other report items */

const ITEMS: { id: string; title: string; look: string[]; read: string }[] = [
  {
    id: "equity",
    title: "History of equity expansion",
    look: [
      "How often the company issued shares, by which route (rights, public issue, preferential, QIP, warrants, ESOP or sweat equity) and at what price.",
      "Whether growth was paid for by internal profits or by fresh equity again and again.",
    ],
    read: "Every non-rights issue shrinks existing holders' stake. A firm that grows from its own profits worries holders least. Past issues hint at how it may behave in future.",
  },
  {
    id: "dividend",
    title: "Dividend and earnings history",
    look: ["Payout over the years, and the stage of the business at each point.", "How steady the dividend is, and whether interim dividends are paid.", "Buy-backs, which are another way to hand profit back."],
    read: "Young growth firms keep cash for growth; mature firms are expected to pay regularly. Stable, defensive businesses can pay steadily. A sharp break from the past deserves a question to management.",
  },
  {
    id: "buyback",
    title: "Share buy-backs",
    look: ["Size of buy-backs next to dividends.", "Whether a buy-back only offsets shares created for employee pay (then it is not a payout)."],
    read: "A company may prefer a buy-back to a dividend for tax reasons. Holders choose to tender shares or stay, and staying raises their stake.",
  },
  {
    id: "actions",
    title: "History of corporate actions",
    look: ["Dividends, bonus issues, splits and rights issues over the years."],
    read: "They move the share price in different ways. The mechanics have their own lesson, linked below.",
  },
  {
    id: "insiders",
    title: "Ownership and insider trades",
    look: ["Promoter and insider buying and selling, made within SEBI's rules.", "Changes in who owns the company."],
    read: "Insiders know the business best. Selling has many innocent reasons (a wedding, a tax bill); buying is the stronger signal because there is usually one reason to buy.",
  },
];

export function ReportItems() {
  const [open, setOpen] = useState<string>("equity");
  return (
    <Figure title="What else to read in the reports" caption="Click an item to see what to look for and how to read it.">
      <div className="space-y-1.5">
        {ITEMS.map((it) => {
          const on = open === it.id;
          return (
            <div key={it.id} className="rounded-xl border border-zinc-200 bg-white">
              <button
                type="button"
                aria-expanded={on}
                onClick={() => setOpen(on ? "" : it.id)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-semibold text-zinc-800"
              >
                {it.title}
                <span className="text-zinc-400">{on ? "−" : "+"}</span>
              </button>
              {on ? (
                <div className="space-y-1.5 border-t border-zinc-100 px-3 py-2 text-[13.5px] text-zinc-700">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">Look at</div>
                  <ul className="list-disc space-y-0.5 pl-5">
                    {it.look.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                  <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">How to read it</div>
                  <p>{it.read}</p>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

export function DilutionLab() {
  const [route, setRoute] = useState("rights-yes");
  const [issue, setIssue] = useState(20);
  const [stake, setStake] = useState(5);
  const [priceRel, setPriceRel] = useState(90);
  const N = 100;
  const P = 100;
  const n = (N * issue) / 100;
  const Pi = (P * priceRel) / 100;
  const h = stake / 100;
  const total = N + n;
  const pNew = (N * P + n * Pi) / total;
  const subscribes = route === "rights-yes";
  const held = h * N;
  const heldAfter = subscribes ? held + h * n : held;
  const stakeAfter = heldAfter / total;
  const valueBefore = held * P;
  const valueAfter = heldAfter * pNew - (subscribes ? h * n * Pi : 0);
  const delta = valueAfter - valueBefore;
  return (
    <Figure
      title="Dilution lab"
      layout="side"
      caption="A toy company: 100 crore shares at ₹ 100 (₹ 10,000 crore). You hold a small stake. New shares are issued at a price relative to market. Theoretical price after the issue = (old value + money raised) ÷ total shares; real prices also react to the news."
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="How the shares are issued"
            options={[
              { value: "rights-yes", label: "Rights: you subscribe" },
              { value: "rights-no", label: "Rights: you skip" },
              { value: "other", label: "Preferential / QIP / public" },
            ]}
            value={route}
            onChange={setRoute}
          />
          <Slider label="New shares as % of existing" value={issue} onChange={setIssue} min={0} max={50} step={5} format={(v) => `${v}%`} />
          <Slider label="Your stake" value={stake} onChange={setStake} min={1} max={20} step={1} format={(v) => `${v}%`} />
          <Slider label="Issue price vs market price" value={priceRel} onChange={setPriceRel} min={70} max={130} step={5} format={(v) => `${v}%`} />
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <Readouts cols={2}>
          <Readout label="Your stake before" value={pc(h)} />
          <Readout label="Your stake after" value={pc(stakeAfter, 2)} sub={subscribes ? "you took your share of the rights" : "your shares are a smaller slice"} />
          <Readout label="Theoretical price after" value={`₹ ${pNew.toFixed(2)}`} sub={`issue price ₹ ${Pi.toFixed(0)}`} />
          <Readout label="Change in your wealth" value={`${delta < -0.005 ? "−" : delta > 0.005 ? "+" : ""}₹ ${Math.abs(delta).toFixed(1)} cr`} sub={subscribes ? "paid in cash, nets out" : "price effect on your shares"} />
        </Readouts>
        <p className="rounded-xl bg-indigo-50/60 px-3 py-2 text-[13.5px] text-zinc-800 ring-1 ring-indigo-100">
          {subscribes
            ? "A rights issue offers new shares to existing holders in proportion to what they hold. If you take them up, your stake does not change."
            : route === "rights-no"
              ? "Rights you do not use are the only way a rights issue dilutes you. Your slice falls, and a below-market issue price also lowers the value of your shares."
              : "Shares sold to selected investors or the public are not offered to you in proportion, so your stake falls. Pricing above the market (a premium) helps minority holders; below it hurts them."}
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ exam drill */

const NAMES = ["Sahyadri Cement", "Kaveri Foods", "Godavari Paints", "Nilgiri Tea", "Vaigai Textiles", "Deccan Coatings", "Malabar Colours", "Konkan Chemicals"];

type Fact = { q: string; a: string; w: string[]; s: string };
const FACTS: Fact[] = [
  { q: "Ratio analysis in the workbook means:", a: "Expressing one financial statement line as a percentage or multiple of a related line", w: ["Adding all line items of the balance sheet to the P&L", "Forecasting a share price from its past values", "Comparing a company's shares with an index", "Converting rupee amounts into foreign currency", "Auditing the notes to the accounts"], s: "A ratio puts one line next to a related line so size drops out." },
  { q: "An analyst studies why EBITDA fell faster than revenue by looking at each cost as a share of revenue. This is which purpose of ratio analysis?", a: "Diagnostic", w: ["Descriptive", "Predictive", "Regulatory", "Statutory", "Promotional"], s: "Diagnostic studies explain what worked or failed. Descriptive adds proportion; predictive supports forecasts." },
  { q: "A cost line rises as a percentage of revenue in a year when revenue falls. This suggests the cost is:", a: "Largely fixed and not moving with sales", w: ["Fully variable with sales", "Non-cash in nature", "A one-time exceptional item", "Falling in absolute terms", "Not related to operations"], s: "A fixed rupee cost spread over smaller sales is a bigger percentage." },
  { q: "Which statement about comparing two numbers in a ratio is correct?", a: "The two numbers should be related in some way, or the ratio tells little", w: ["Any two line items give a useful ratio", "Both must come from the same statement", "Both must be in the same year's cash flow", "The denominator must always be sales", "Ratios only work for manufacturing firms"], s: "Unrelated numbers give no insight." },
  { q: "EBITDA margin is:", a: "EBITDA ÷ net sales", w: ["EBIT ÷ total assets", "PAT ÷ net worth", "EBITDA ÷ total debt", "PAT ÷ EBITDA", "Net sales ÷ EBITDA"], s: "It measures operating profitability before depreciation, financing and tax." },
  { q: "Which margin is unaffected by depreciation policy, funding choices and tax rates?", a: "EBITDA margin", w: ["PAT margin", "Net profit margin", "Return on equity", "Interest coverage ratio", "Earnings per share"], s: "EBITDA is struck before depreciation, interest and tax." },
  { q: "NOPAT margin uses which profit figure?", a: "EBIT × (1 − tax rate), divided by sales", w: ["PAT ÷ (1 − tax rate)", "EBITDA × (1 − tax rate)", "PBT − depreciation", "EBIT + interest", "PAT + dividends"], s: "NOPAT is net operating profit after tax: EBIT(1 − t)." },
  { q: "ROE is computed as PAT divided by:", a: "Net worth (share capital plus reserves and surplus), preferably an average", w: ["Total assets", "Capital employed", "Total debt", "Sales", "Market capitalisation"], s: "PAT is for a period, so the denominator should be averaged over the period." },
  { q: "Why is average net worth preferred in ROE?", a: "Profit covers a whole period while net worth is a single-date balance", w: ["Closing net worth is always overstated", "Regulation requires averages", "Averages remove the effect of tax", "Opening net worth equals PAT", "It makes the ratio lower than 1"], s: "Match a period flow with an average balance. A simple average of opening and closing is common." },
  { q: "ROCE is computed as:", a: "EBIT ÷ capital employed", w: ["PAT ÷ capital employed", "EBITDA ÷ net worth", "EBIT ÷ net sales", "PAT ÷ total assets", "Net sales ÷ capital employed"], s: "It is a pre-tax return on both equity and debt capital." },
  { q: "Capital employed can be written as:", a: "Total assets minus non-interest-bearing current liabilities (equity plus debt)", w: ["Total assets plus current liabilities", "Equity minus debt", "Current assets minus inventory", "Sales minus EBIT", "Debt minus cash only"], s: "Both routes give the money that lenders and owners have put in." },
  { q: "On the most conservative basis, the benchmark debt/equity ratio is:", a: "1 or less", w: ["2 or less", "3 or less", "0.1 or less", "Exactly 2", "Above 1"], s: "A D/E of 1 or lower is the cautious yardstick; the right level then depends on industry and track record." },
  { q: "An interest coverage ratio below 1 means:", a: "EBIT is smaller than the interest expense", w: ["The firm has no debt", "Interest is lower than PAT", "The firm earns more than twice its interest", "Dividends exceed interest", "The firm has surplus cash"], s: "Coverage = EBIT ÷ interest; under 1 the earnings do not cover interest." },
  { q: "The quick ratio is (current assets − inventories) ÷ current liabilities. Inventory is left out because it:", a: "Cannot be turned into cash immediately", w: ["Is always overvalued", "Is a non-current item", "Is financed only by debt", "Has no book value", "Is paid for in cash"], s: "Receivables, cash and liquid investments stay in the numerator." },
  { q: "A current ratio below 1 is not necessarily a red flag when:", a: "The company collects cash from customers up front and buys on credit", w: ["The company has high inventory", "The company has high receivables", "Debt is rising fast", "Profit margins are falling", "Sales are slowing down"], s: "Customers and suppliers then fund its working capital interest-free." },
  { q: "A low receivable turnover most likely means:", a: "Generous credit terms or trouble recovering money from customers", w: ["Customers pay in cash", "Revenue is mostly cash sales", "Strong bargaining power with suppliers", "High inventory turnover", "Low debt"], s: "Turnover = revenue ÷ average receivables. High is better." },
  { q: "Accounts payable turnover equals:", a: "Purchases ÷ accounts payable", w: ["Sales ÷ accounts payable", "Accounts payable ÷ purchases", "Sales ÷ receivables", "Purchases ÷ inventory", "Cost of sales ÷ total assets"], s: "A low value shows long supplier credit, which is not clearly good or bad." },
  { q: "Asset turnover is:", a: "Net sales ÷ total assets", w: ["Total assets ÷ net sales", "PAT ÷ total assets", "EBIT ÷ total assets", "Net sales ÷ equity", "Total assets ÷ equity"], s: "It is also the middle factor of the DuPont breakdown." },
  { q: "Inventory turnover is typically:", a: "High for FMCG companies and low for capital goods companies", w: ["Low for FMCG and high for capital goods", "Equal across all industries", "High only for banks", "Always below 1", "Unrelated to the product"], s: "FMCG stock moves quickly; machines take long to build and sell." },
  { q: "The DuPont analysis splits ROE into:", a: "Net profit margin, asset turnover and equity multiplier", w: ["EBITDA margin, current ratio and D/E", "Gross margin, inventory turnover and ROCE", "Net margin, interest cover and payout", "EPS, P/E and book value", "Receivable turnover, payable turnover and inventory turnover"], s: "ROE = (PAT ÷ sales) × (sales ÷ assets) × (assets ÷ equity)." },
  { q: "ROE rises only because the equity multiplier rose. The analyst should:", a: "Be cautious, since higher leverage brings higher risk", w: ["Celebrate, as higher ROE is always better", "Ignore it, since leverage does not affect ROE", "Conclude margins improved", "Conclude asset turnover improved", "Conclude the dividend rose"], s: "Margin or efficiency gains are welcome; leverage-led ROE carries more risk." },
  { q: "Forecasting from past ratios assumes that:", a: "Past behaviour is a fair guide to the future, which analysts must adjust with judgment", w: ["The future is exactly the past", "Ratios never change", "Regulators fix the growth rate", "Only sales can be forecast", "Competition will not change"], s: "History is a starting point; changes in the business and competition must be reflected." },
  { q: "Peer comparison is done by:", a: "Comparing ratios of companies in the same sector", w: ["Comparing ratios of companies in different sectors", "Comparing only the share prices", "Comparing only dividends", "Comparing the audit fees", "Comparing only the market capitalisation"], s: "Only like-for-like companies make ratios comparable." },
  { q: "Which issue of shares dilutes only those holders who do not take it up?", a: "Rights issue", w: ["Preferential allotment", "Qualified institutional placement", "Public issue", "ESOP exercise", "Sweat equity"], s: "Rights shares are offered to existing holders in proportion to their holding." },
  { q: "A preferential allotment priced above the market is:", a: "Value accretive to minority shareholders, so the dilution risk is lower", w: ["Always harmful to minority shareholders", "Illegal", "A form of rights issue", "Treated as a dividend", "A buy-back"], s: "A premium issue brings in more value per share than the market gives." },
  { q: "Young, fast-growing companies usually pay:", a: "Little or no dividend, because they need funds for growth", w: ["The highest dividends", "Dividends larger than profit", "Only interim dividends", "Only special dividends", "A fixed dividend by law"], s: "Dividend expectations rise as the business matures." },
  { q: "Besides dividends, a company can return profit to holders through:", a: "Share buy-backs", w: ["Rights issues", "Bonus issues", "Warrants", "Preferential allotments", "ESOP grants"], s: "A buy-back may be preferred for tax reasons; holders can tender or stay." },
  { q: "On insider trading activity, which reading is sensible?", a: "Insider selling has many possible reasons; insider buying is a stronger positive signal", w: ["Insider selling always signals trouble", "Insider buying is meaningless", "Insider trades are not governed by SEBI", "Only promoters may buy", "Insiders trade without any rules"], s: "Insiders know the business best and trade under SEBI's guidelines." },
];

function genFact(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f.a, f.w);
  return { prompt: f.q, options, answer, solution: f.s };
}

function pctOpts(rng: Rng, correct: number, wrong: number[], d = 1, suffix = "%") {
  const o = choices(rng, rd(correct, d), wrong.map((x) => rd(x, d)));
  return { options: o.options.map((v) => `${v.toFixed(d)}${suffix}`), answer: o.answer };
}

function genCurrentQuick(rng: Rng): DrillQuestion {
  const nm = pick(rng, NAMES);
  const cl = 100 * ri(rng, 2, 8);
  if (rng() < 0.5) {
    const r = pick(rng, [0.6, 0.8, 1.2, 1.5, 1.6, 2, 2.5]);
    const ca = Math.round(r * cl);
    const o = pctOpts(rng, r, [cl / ca, (ca - cl) / cl, ca / (ca + cl), r * 2], 2, "×");
    return {
      prompt: `${nm} Ltd has current assets of ₹ ${num(ca)} crore and current liabilities of ₹ ${num(cl)} crore. Its current ratio is:`,
      ...o,
      solution: `Current ratio = current assets ÷ current liabilities = ${num(ca)} ÷ ${num(cl)} = ${r.toFixed(2)}×.`,
      shortcut: "Excel: =B2/B3",
    };
  }
  const q = pick(rng, [0.5, 0.8, 1, 1.2, 1.5]);
  const inv = 50 * ri(rng, 2, 8);
  const ca = Math.round(q * cl) + inv;
  const o = pctOpts(rng, q, [ca / cl, (ca - inv) / ca, inv / cl, cl / (ca - inv)], 2, "×");
  return {
    prompt: `${nm} Ltd has current assets of ₹ ${num(ca)} crore (of which inventory is ₹ ${num(inv)} crore) and current liabilities of ₹ ${num(cl)} crore. Its quick ratio is:`,
    ...o,
    solution: `Quick ratio = (current assets − inventories) ÷ current liabilities = (${num(ca)} − ${num(inv)}) ÷ ${num(cl)} = ${q.toFixed(2)}×.`,
    shortcut: "Excel: =(B2-B3)/B4",
  };
}

function genLeverage(rng: Rng): DrillQuestion {
  const nm = pick(rng, NAMES);
  if (rng() < 0.5) {
    const eq = 100 * ri(rng, 5, 20);
    const d = pick(rng, [0.4, 0.5, 0.8, 1.2, 1.5, 2, 2.5]);
    const debt = Math.round(d * eq);
    const o = pctOpts(rng, d, [debt / (debt + eq), eq / debt, 1 + d, debt / (eq - debt > 0 ? eq - debt : eq + 100)], 2, "×");
    return {
      prompt: `${nm} Ltd has interest-bearing debt of ₹ ${num(debt)} crore and net worth of ₹ ${num(eq)} crore. Its debt/equity ratio is:`,
      ...o,
      solution: `D/E = total debt ÷ net worth = ${num(debt)} ÷ ${num(eq)} = ${d.toFixed(2)}×. The conservative benchmark is 1 or less.`,
      shortcut: "Excel: =B2/B3",
    };
  }
  const interest = 20 * ri(rng, 2, 10);
  const c = pick(rng, [0.8, 1.5, 2.5, 3, 4, 5]);
  const ebit = Math.round(c * interest);
  const dep = 10 * ri(rng, 5, 20);
  const ebitda = ebit + dep;
  const o = pctOpts(rng, c, [ebitda / interest, (ebit - interest) / interest, dep / interest, interest / ebit], 2, "×");
  return {
    prompt: `${nm} Ltd reports EBITDA of ₹ ${num(ebitda)} crore, depreciation of ₹ ${num(dep)} crore and interest expense of ₹ ${num(interest)} crore. Its interest coverage ratio is:`,
    ...o,
    solution: `EBIT = EBITDA − depreciation = ${num(ebitda)} − ${num(dep)} = ${num(ebit)}. Coverage = EBIT ÷ interest = ${num(ebit)} ÷ ${num(interest)} = ${c.toFixed(2)}×.`,
    shortcut: "Excel: =(B2-B3)/B4",
  };
}

function genDupont(rng: Rng): DrillQuestion {
  const nm = pick(rng, NAMES);
  const m = ri(rng, 4, 16);
  const t = pick(rng, [0.8, 1, 1.2, 1.5, 2, 2.5]);
  const e = pick(rng, [1.5, 2, 2.5, 3]);
  const roe = m * t * e;
  if (rng() < 0.6) {
    const o = pctOpts(rng, roe, [m * t, m * e, (m * t) / e, m * (t + e)]);
    return {
      prompt: `${nm} Ltd has a net profit margin of ${m}%, asset turnover of ${t.toFixed(2)}× and total assets of ${e.toFixed(1)}× its equity. Its ROE is:`,
      ...o,
      solution: `ROE = margin × asset turnover × equity multiplier = ${m}% × ${t.toFixed(2)} × ${e.toFixed(1)} = ${rd(roe, 1).toFixed(1)}%.`,
      shortcut: "Excel: =B2*B3*B4",
    };
  }
  const o = choices(rng, m, [rd(roe / t, 1), rd(roe / e, 1), rd(roe, 1), m + 2, m - 1]);
  return {
    prompt: `${nm} Ltd earns an ROE of ${rd(roe, 1).toFixed(1)}%. Its asset turnover is ${t.toFixed(2)}× and its equity multiplier is ${e.toFixed(1)}×. Its net profit margin is:`,
    options: o.options.map((v) => `${v}%`),
    answer: o.answer,
    solution: `Net margin = ROE ÷ (asset turnover × equity multiplier) = ${rd(roe, 1).toFixed(1)}% ÷ (${t.toFixed(2)} × ${e.toFixed(1)}) = ${m}%.`,
  };
}

function genPePb(rng: Rng): DrillQuestion {
  const pe = pick(rng, [8, 10, 12, 15, 20, 25]);
  const roe = pick(rng, [10, 12, 15, 20, 25, 40]);
  const pb = rd((pe * roe) / 100, 2);
  const o = pctOpts(rng, roe, [(pe / pb) * 100, pb * pe, 100 / pb, roe / 2], 1);
  return {
    prompt: `A business trades at a price-to-earnings ratio of ${pe} and a price-to-book ratio of ${pb.toFixed(2)}. Its return on equity is:`,
    ...o,
    solution: `ROE = earnings ÷ book value = (P/B) ÷ (P/E), because the price cancels. = ${pb.toFixed(2)} ÷ ${pe} = ${roe}%.`,
    shortcut: "Excel: =B2/B3",
  };
}

function genTurnover(rng: Rng): DrillQuestion {
  const nm = pick(rng, NAMES);
  if (rng() < 0.5) {
    const turn = pick(rng, [5, 10]);
    const ar = 10 * ri(rng, 8, 30);
    const rev = turn * ar;
    const days = 365 / turn;
    const o = pctOpts(rng, days, [turn, 365 * turn, days / 2, 60, 90], 1, " days");
    return {
      prompt: `${nm} Ltd has revenue of ₹ ${num(rev)} crore and average receivables of ₹ ${num(ar)} crore. On a 365-day year, its average collection period is:`,
      ...o,
      solution: `Receivable turnover = ${num(rev)} ÷ ${num(ar)} = ${turn}×. Collection period = 365 ÷ ${turn} = ${days} days.`,
      shortcut: "Excel: =365/(B2/B3)",
    };
  }
  const turn = pick(rng, [4, 5, 6, 8, 10, 12]);
  const inv = 50 * ri(rng, 4, 20);
  const sales = turn * inv;
  const o = pctOpts(rng, turn, [turn + 1, turn - 1, turn * 2, 365 / turn, inv / sales], 2, "×");
  return {
    prompt: `${nm} Ltd has sales of ₹ ${num(sales)} crore and inventory of ₹ ${num(inv)} crore. Using the workbook formula, its inventory turnover is:`,
    ...o,
    solution: `Inventory turnover = sales ÷ inventory = ${num(sales)} ÷ ${num(inv)} = ${turn.toFixed(2)}×. (Many analysts use cost of sales in the numerator; the workbook uses sales.)`,
    shortcut: "Excel: =B2/B3",
  };
}

function genCcc(rng: Rng): DrillQuestion {
  const nm = pick(rng, NAMES);
  const dio = ri(rng, 20, 90);
  const dso = ri(rng, 15, 75);
  const dpo = ri(rng, 15, 70);
  const ccc = dio + dso - dpo;
  const o = choices(rng, ccc, [dio + dso, dio + dso + dpo, dio - dso + dpo, dso + dpo - dio, dio + dpo - dso]);
  return {
    prompt: `${nm} Ltd holds inventory for ${dio} days, collects from customers in ${dso} days and pays suppliers in ${dpo} days. Its cash conversion cycle, in days, is:`,
    options: o.options.map((v) => `${v} days`),
    answer: o.answer,
    solution: `Cash cycle = inventory days + receivable days − payable days = ${dio} + ${dso} − ${dpo} = ${ccc} days.`,
    shortcut: `The operating cycle (${dio + dso} days) ignores supplier credit.`,
  };
}

function genForecast(rng: Rng): DrillQuestion {
  const nm = pick(rng, NAMES);
  const k = ri(rng, 0, 3);
  if (k === 0) {
    const rev0 = 100 * ri(rng, 20, 60);
    const g = pick(rng, [10, 20]);
    const rev1 = (rev0 * (100 + g)) / 100;
    const rev2 = (rev1 * (100 + g)) / 100;
    const o = choices(rng, rev2, [2 * rev1 - rev0, rev1, rev1 + (rev0 * g) / 100 / 2, rev0 + 2 * rev1]);
    return {
      prompt: `${nm} Ltd's revenue rose from ₹ ${num(rev0)} crore to ₹ ${num(rev1)} crore. If it grows at the same rate next year, forecast revenue (₹ crore) is:`,
      options: o.options.map((v) => num(v)),
      answer: o.answer,
      solution: `Growth = ${num(rev1)} ÷ ${num(rev0)} − 1 = ${g}%. Next year = ${num(rev1)} × ${(1 + g / 100).toFixed(2)} = ${num(rev2)}.`,
      shortcut: "Growth compounds: multiply by the same factor again.",
    };
  }
  if (k === 1) {
    const rev = 400 * ri(rng, 15, 30);
    const m = pick(rng, [18, 20, 22, 24]);
    const bps = pick(rng, [-25, -50, -75, 25, 50]);
    const e = (rev * (m * 100 + bps)) / 10000;
    const o = choices(rng, e, [(rev * m) / 100, (rev * (m * 100 - bps)) / 10000, (rev * (m * 100 + bps * 10)) / 10000, (rev * (m + bps)) / 100]);
    return {
      prompt: `${nm} Ltd expects revenue of ₹ ${num(rev)} crore next year. Its EBITDA margin was ${m}% and is guided to change by ${bps > 0 ? "+" : "−"}${Math.abs(bps)} basis points (1 bp = 0.01%). Expected EBITDA (₹ crore) is:`,
      options: o.options.map((v) => num(v)),
      answer: o.answer,
      solution: `New margin = ${m}% ${bps > 0 ? "+" : "−"} ${(Math.abs(bps) / 100).toFixed(2)}% = ${(m + bps / 100).toFixed(2)}%. EBITDA = ${num(rev)} × ${(m + bps / 100).toFixed(2)}% = ${num(e)}.`,
      shortcut: "Excel: =B2*(B3+B4/10000)",
    };
  }
  if (k === 2) {
    const nwc = pick(rng, [10, 15, 20, 25]);
    const rev0 = 2000 * ri(rng, 2, 6);
    const g = pick(rng, [5, 10, 20]);
    const d = (rev0 * g) / 100;
    const inc = (nwc * d) / 100;
    const o = choices(rng, inc, [(nwc * (rev0 + d)) / 100, d, (nwc * rev0) / 100, (nwc * g) / 100]);
    return {
      prompt: `${nm} Ltd's revenue is ₹ ${num(rev0)} crore and is forecast to grow ${g}%. Net working capital stays at ${nwc}% of revenue. The increase in net working capital (₹ crore) is:`,
      options: o.options.map((v) => num(v)),
      answer: o.answer,
      solution: `Rise in revenue = ${num(rev0)} × ${g}% = ${num(d)}. Extra working capital = ${nwc}% × ${num(d)} = ${num(inc)}.`,
      shortcut: "Only the change in revenue needs new working capital.",
    };
  }
  const D = 100 * ri(rng, 8, 25);
  const R = 100 * ri(rng, 1, 4);
  const r = pick(rng, [8, 10, 12]);
  const fc = (r * (2 * D - R)) / 200;
  const o = choices(rng, fc, [(r * D) / 100, (r * (D - R)) / 100, (r * (D + R / 2)) / 100, (r * R) / 100]);
  return {
    prompt: `${nm} Ltd has debt of ₹ ${num(D)} crore at ${r}% interest and will repay ₹ ${num(R)} crore in the middle of next year. The interest rate stays the same. Expected finance cost (₹ crore) is:`,
    options: o.options.map((v) => num(v)),
    answer: o.answer,
    solution: `Average debt over the year = ${num(D)} − ${num(R)} ÷ 2 = ${num(D - R / 2)}. Finance cost = ${r}% × ${num(D - R / 2)} = ${num(fc)}.`,
    shortcut: "A mid-year repayment cuts only half a year of interest.",
  };
}

function genEquity(rng: Rng): DrillQuestion {
  const nm = pick(rng, NAMES);
  const open = 100 * ri(rng, 30, 80);
  const pat = 50 * ri(rng, 8, 40);
  const d1 = 50 * ri(rng, 2, 6);
  const d2 = 50 * ri(rng, 2, 6);
  const close = open + pat - d1 - d2;
  const o = choices(rng, close, [open + pat, open + pat - d1, open + pat - d2, open - pat - d1 - d2, open + pat + d1 + d2]);
  return {
    prompt: `${nm} Ltd starts the year with equity (book value) of ₹ ${num(open)} crore, earns profit of ₹ ${num(pat)} crore, and pays an interim dividend of ₹ ${num(d1)} crore and a special dividend of ₹ ${num(d2)} crore. No buy-back or share issue. Closing equity (₹ crore) is:`,
    options: o.options.map((v) => num(v)),
    answer: o.answer,
    solution: `Closing equity = opening + profit − dividends = ${num(open)} + ${num(pat)} − ${num(d1)} − ${num(d2)} = ${num(close)}.`,
    shortcut: "Excel: =B2+B3-B4-B5",
  };
}

function genCaselet(rng: Rng, force?: number): DrillQuestion {
  return { ...genCaseletPart(rng, force), caselet: true };
}

function genCaseletPart(rng: Rng, force?: number): DrillQuestion {
  const nm = pick(rng, NAMES);
  const sales = 400 * ri(rng, 8, 15);
  const ebitda = sales / 4;
  const dep = 100 * ri(rng, 1, 3);
  const ebit = ebitda - dep;
  const interest = 100 * ri(rng, 1, 3);
  const pbt = ebit - interest;
  const pat = 0.75 * pbt;
  const equity = 100 * ri(rng, 20, 40);
  const debt = 100 * ri(rng, 5, 25);
  const data = (
    <div>
      <p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-indigo-700">Case-let: one of four questions on this data</p>
      <p className="mb-1">{nm} Ltd (₹ crore, tax rate 25%, year-end balances):</p>
      <ul className="mb-2 grid grid-cols-2 gap-x-4 text-[13.5px]">
        <li>Net sales {num(sales)}</li>
        <li>EBITDA {num(ebitda)}</li>
        <li>Depreciation {num(dep)}</li>
        <li>Interest {num(interest)}</li>
        <li>Net worth {num(equity)}</li>
        <li>Total debt {num(debt)}</li>
      </ul>
    </div>
  );
  const v = force ?? ri(rng, 0, 3);
  if (v === 0) {
    const c = ebit / interest;
    const o = pctOpts(rng, c, [ebitda / interest, pbt / interest, pat / interest, interest / ebit], 2, "×");
    return { prompt: <>{data}The interest coverage ratio is:</>, ...o, solution: `EBIT = ${num(ebitda)} − ${num(dep)} = ${num(ebit)}. Coverage = ${num(ebit)} ÷ ${num(interest)} = ${c.toFixed(2)}×.`, shortcut: "Excel: =(B2-B3)/B4" };
  }
  if (v === 1) {
    const d = debt / equity;
    const o = pctOpts(rng, d, [equity / debt, debt / (debt + equity), (debt + equity) / equity, interest / equity], 2, "×");
    return { prompt: <>{data}The debt/equity ratio is:</>, ...o, solution: `D/E = ${num(debt)} ÷ ${num(equity)} = ${d.toFixed(2)}×.`, shortcut: "Excel: =B6/B5" };
  }
  if (v === 2) {
    const m = (pat / sales) * 100;
    const o = pctOpts(rng, m, [(ebitda / sales) * 100, (ebit / sales) * 100, (pbt / sales) * 100, (pat / ebitda) * 100], 2);
    return {
      prompt: <>{data}The PAT margin is:</>,
      ...o,
      solution: `PBT = ${num(ebitda)} − ${num(dep)} − ${num(interest)} = ${num(pbt)}. PAT = 75% × ${num(pbt)} = ${num(pat)}. Margin = ${num(pat)} ÷ ${num(sales)} = ${m.toFixed(2)}%.`,
      shortcut: "Excel: =(B2-B3-B4)*0.75/B1",
    };
  }
  const r = (pat / equity) * 100;
  const o = pctOpts(rng, r, [(pat / (equity + debt)) * 100, (ebit / equity) * 100, (pbt / equity) * 100, (pat / sales) * 100], 2);
  return {
    prompt: <>{data}ROE, on year-end net worth, is:</>,
    ...o,
    solution: `PBT = ${num(pbt)}, PAT = 75% × ${num(pbt)} = ${num(pat)}. ROE = ${num(pat)} ÷ ${num(equity)} = ${r.toFixed(2)}%.`,
    shortcut: "Excel: =(B2-B3-B4)*0.75/B5",
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const k = ri(rng, 0, 9);
  if (k < 4) return genFact(rng);
  switch (k) {
    case 4:
      return rng() < 0.5 ? genCurrentQuick(rng) : genLeverage(rng);
    case 5:
      return rng() < 0.5 ? genDupont(rng) : genPePb(rng);
    case 6:
      return rng() < 0.5 ? genTurnover(rng) : genCcc(rng);
    case 7:
      return genForecast(rng);
    case 8:
      return rng() < 0.4 ? genEquity(rng) : genLeverage(rng);
    default:
      return genCaselet(rng);
  }
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => genCaselet(mulberry32(seed), k));
}
