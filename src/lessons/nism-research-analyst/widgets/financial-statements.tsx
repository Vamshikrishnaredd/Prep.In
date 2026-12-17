"use client";

import { useMemo, useState } from "react";
import { Figure, Readouts, Readout } from "@/components/viz/figure";
import { Button, ControlGrid, Slider, Toggle } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";

const num = (n: number) => Math.round(n).toLocaleString("en-US");
const rs = (n: number) => `${n < 0 ? "−" : ""}₹ ${num(Math.abs(n))}`;
const sgn = (n: number) => `${n < 0 ? "−" : n > 0 ? "+" : ""}${num(Math.abs(n))}`;

/* ------------------------------------------------------------------ shared pieces */

type Opt<T extends string> = { value: T; label: string };

function PickRow<T extends string>({ options, value, onChange, correct }: { options: Opt<T>[]; value?: T; onChange: (v: T) => void; correct: T }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const sel = value === o.value;
        const ok = sel && o.value === correct;
        const cls = !sel
          ? "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
          : ok
            ? "border-emerald-500 bg-emerald-50 text-emerald-800"
            : "border-rose-400 bg-rose-50 text-rose-800";
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={sel}
            onClick={() => onChange(o.value)}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${cls}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

type Row = { label: string; from: number; to: number; kind: "total" | "down" | "up" };

function Bars({ rows }: { rows: Row[] }) {
  const all = rows.flatMap((r) => [r.from, r.to]);
  const lo = Math.min(0, ...all);
  const hi = Math.max(0, ...all);
  const range = hi - lo || 1;
  const pos = (v: number) => ((v - lo) / range) * 100;
  return (
    <div className="space-y-1.5">
      {rows.map((r) => {
        const left = pos(Math.min(r.from, r.to));
        const width = Math.max(0.6, (Math.abs(r.to - r.from) / range) * 100);
        const color = r.kind === "total" ? C.blue : r.kind === "down" ? C.red : C.green;
        const val = r.kind === "total" ? r.to : r.to - r.from;
        return (
          <div key={r.label} className="flex items-center gap-2">
            <div className={`w-28 shrink-0 text-xs sm:w-36 ${r.kind === "total" ? "font-semibold text-zinc-900" : "text-zinc-600"}`}>{r.label}</div>
            <div className="relative h-5 flex-1 rounded bg-zinc-100">
              <div className="absolute inset-y-0 w-px bg-zinc-400" style={{ left: `${pos(0).toFixed(2)}%` }} />
              <div className="absolute inset-y-0.5 rounded-sm" style={{ left: `${left.toFixed(2)}%`, width: `${width.toFixed(2)}%`, backgroundColor: color }} />
            </div>
            <div className="w-16 shrink-0 text-right text-xs tabular-nums text-zinc-800 sm:w-20">{r.kind === "total" ? rs(val) : `${sgn(val)}`}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ 1. build a balance sheet */

type Cat = "ca" | "nca" | "cl" | "ncl" | "eq";
const CATS: Opt<Cat>[] = [
  { value: "ca", label: "Current asset" },
  { value: "nca", label: "Non-current asset" },
  { value: "cl", label: "Current liability" },
  { value: "ncl", label: "Non-current liability" },
  { value: "eq", label: "Equity" },
];
const BS_ITEMS: { id: string; name: string; amt: number; cat: Cat; hint: string }[] = [
  { id: "ppe", name: "Plant, land and buildings (net of depreciation)", amt: 2400, cat: "nca", hint: "Used for many years, shown at cost less accumulated depreciation." },
  { id: "gw", name: "Goodwill from buying a smaller rival", amt: 150, cat: "nca", hint: "Price paid above the fair value of the net assets acquired. An intangible asset that lasts." },
  { id: "inv", name: "Inventory (cement and raw material)", amt: 500, cat: "ca", hint: "Will be sold inside one operating cycle." },
  { id: "rec", name: "Trade receivables", amt: 600, cat: "ca", hint: "Customers owe this money and will pay within the year." },
  { id: "cash", name: "Cash and bank balances", amt: 350, cat: "ca", hint: "Cash and near-cash are current assets." },
  { id: "ltl", name: "Bank term loan, repayable in 5 years", amt: 1200, cat: "ncl", hint: "Borrowing due beyond one year." },
  { id: "pay", name: "Trade payables", amt: 450, cat: "cl", hint: "Owed to suppliers, due within the year." },
  { id: "std", name: "Short-term bank borrowing", amt: 300, cat: "cl", hint: "Borrowed for less than a year." },
  { id: "adv", name: "Advance from customers for future supply", amt: 100, cat: "cl", hint: "Deferred revenue: the company owes goods or service within a year, so it is a liability." },
  { id: "sc", name: "Share capital (face value, paid up)", amt: 400, cat: "eq", hint: "Money the owners put in at face value." },
  { id: "sp", name: "Share premium", amt: 600, cat: "eq", hint: "Money raised above face value in an IPO or FPO." },
  { id: "re", name: "Retained earnings", amt: 950, cat: "eq", hint: "Profit kept in the business, not paid out." },
];

export function BalanceSheetBuilder() {
  const [placed, setPlaced] = useState<Partial<Record<string, Cat>>>({});
  const sum = (cats: Cat[]) => BS_ITEMS.reduce((s, it) => (placed[it.id] && cats.includes(placed[it.id] as Cat) ? s + it.amt : s), 0);
  const ca = sum(["ca"]);
  const nca = sum(["nca"]);
  const cl = sum(["cl"]);
  const ncl = sum(["ncl"]);
  const eq = sum(["eq"]);
  const assets = ca + nca;
  const liab = cl + ncl;
  const gap = assets - liab - eq;
  const done = BS_ITEMS.every((it) => placed[it.id]);
  const allRight = BS_ITEMS.every((it) => placed[it.id] === it.cat);
  const core = 500 + 600 - 450;
  return (
    <Figure
      title="Build the balance sheet of Sahyadri Cement Ltd"
      caption="All amounts in ₹ crore. Click a box for each line. Green means right, red means try again."
      controls={
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPlaced(Object.fromEntries(BS_ITEMS.map((i) => [i.id, i.cat])))}>Show answers</Button>
          <Button variant="ghost" size="sm" onClick={() => setPlaced({})}>Clear</Button>
        </div>
      }
    >
      <div className="divide-y divide-zinc-100">
        {BS_ITEMS.map((it) => {
          const v = placed[it.id];
          return (
            <div key={it.id} className="py-2">
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <div className="text-sm font-medium text-zinc-900">{it.name}</div>
                <div className="shrink-0 text-sm tabular-nums text-zinc-700">{num(it.amt)}</div>
              </div>
              <PickRow options={CATS} value={v} correct={it.cat} onChange={(c) => setPlaced((p) => ({ ...p, [it.id]: c }))} />
              {v ? <div className="mt-1 text-xs text-zinc-500">{v === it.cat ? it.hint : "Not quite. Ask: is it owned, owed, or the owners' money, and does it last beyond one year?"}</div> : null}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <Readouts cols={5}>
          <Readout label="Assets" value={num(assets)} sub={`current ${num(ca)} · non-current ${num(nca)}`} />
          <Readout label="Liabilities" value={num(liab)} sub={`current ${num(cl)} · non-current ${num(ncl)}`} />
          <Readout label="Equity" value={num(eq)} />
          <Readout label="Assets − (L + E)" value={num(gap)} color={gap === 0 && done ? C.green : C.red} sub={done ? (gap === 0 ? "balanced" : "does not balance") : "place every line"} />
          <Readout label="Net working capital" value={num(ca - cl)} sub={`core WC (inv + rec − pay) = ${num(core)}`} />
        </Readouts>
        <div className="mt-2 text-xs text-zinc-600">
          {allRight
            ? "Every line is in the right box. Notice that net working capital (current assets − current liabilities) and core working capital (inventory + receivables − payables) are different numbers, because cash and short-term borrowing are left out of the core version."
            : done && gap === 0
              ? "The equation balances, but a line is still in the wrong box. Balancing only checks the side (assets vs funding), not the current / non-current split. Move a current item to non-current and net working capital changes at once."
              : "Put a loan on the asset side and watch the equation break. Put an asset in the wrong current / non-current box and it stays balanced, but working capital changes."}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. P&L waterfall */

export function PnlWaterfall() {
  const [rev, setRev] = useState(3000);
  const [costPct, setCostPct] = useState(78);
  const [dep, setDep] = useState(180);
  const [intr, setIntr] = useState(120);
  const [exc, setExc] = useState(0);
  const [rate, setRate] = useState(25);
  const [shares, setShares] = useState(10);
  const m = useMemo(() => {
    const cost = (rev * costPct) / 100;
    const ebitda = rev - cost;
    const ebit = ebitda - dep;
    const pbtBefore = ebit - intr;
    const pbt = pbtBefore + exc;
    const patOf = (p: number) => p - Math.max(0, p) * (rate / 100);
    const tax = Math.max(0, pbt) * (rate / 100);
    const pat = patOf(pbt);
    const adj = patOf(pbtBefore);
    return { cost, ebitda, ebit, pbtBefore, pbt, tax, pat, adj, eps: pat / shares };
  }, [rev, costPct, dep, intr, exc, rate, shares]);
  const rows: Row[] = [
    { label: "Revenue", from: 0, to: rev, kind: "total" },
    { label: "Operating costs", from: rev, to: m.ebitda, kind: "down" },
    { label: "EBITDA", from: 0, to: m.ebitda, kind: "total" },
    { label: "Depreciation", from: m.ebitda, to: m.ebit, kind: "down" },
    { label: "EBIT", from: 0, to: m.ebit, kind: "total" },
    { label: "Finance cost", from: m.ebit, to: m.pbtBefore, kind: "down" },
    { label: "Exceptional item", from: m.pbtBefore, to: m.pbt, kind: exc >= 0 ? "up" : "down" },
    { label: "Profit before tax", from: 0, to: m.pbt, kind: "total" },
    { label: "Tax", from: m.pbt, to: m.pbt - m.tax, kind: "down" },
    { label: "PAT (net profit)", from: 0, to: m.pat, kind: "total" },
  ];
  return (
    <Figure
      title="From revenue to profit: the multi-step P&L"
      caption="₹ crore. Tax is charged only on a positive profit before tax (a simplification). EPS = PAT ÷ shares in crore, so it comes out in ₹ per share. Excel: =PAT/Shares."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Revenue" value={rev} onChange={setRev} min={1000} max={5000} step={100} format={(v) => rs(v)} />
          <Slider label="Operating costs, % of revenue" value={costPct} onChange={setCostPct} min={50} max={98} step={1} format={(v) => `${v}%`} hint="Raw material, staff and other costs before depreciation." />
          <Slider label="Depreciation" value={dep} onChange={setDep} min={0} max={500} step={10} format={(v) => rs(v)} />
          <Slider label="Finance cost (interest)" value={intr} onChange={setIntr} min={0} max={500} step={10} format={(v) => rs(v)} />
          <Slider label="Exceptional gain / (loss)" value={exc} onChange={setExc} min={-200} max={200} step={10} format={(v) => rs(v)} hint="A one-off item, e.g. sale of land or a fine." />
          <Slider label="Tax rate" value={rate} onChange={setRate} min={15} max={35} step={1} format={(v) => `${v}%`} />
          <Slider label="Shares outstanding (crore)" value={shares} onChange={setShares} min={5} max={50} step={5} />
        </ControlGrid>
      }
    >
      <Bars rows={rows} />
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="EBITDA margin" value={`${((m.ebitda / rev) * 100).toFixed(1)}%`} sub="EBITDA ÷ revenue" />
          <Readout label="PAT" value={rs(m.pat)} sub={`PAT margin ${((m.pat / rev) * 100).toFixed(1)}%`} />
          <Readout label="EPS" value={`₹ ${m.eps.toFixed(2)}`} sub="per share" />
          <Readout label="Adjusted PAT" value={rs(m.adj)} sub="without the exceptional item" />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3a. cash flow sorter */

type Bucket = "op" | "inv" | "fin" | "none";
const BUCKETS: Opt<Bucket>[] = [
  { value: "op", label: "Operating" },
  { value: "inv", label: "Investing" },
  { value: "fin", label: "Financing" },
  { value: "none", label: "Not a cash flow" },
];
const CF_ITEMS: { id: string; text: string; amt: number; b: Bucket; why: string }[] = [
  { id: "a", text: "Buys a new kiln for cash", amt: -80, b: "inv", why: "Buying an asset is an investing outflow." },
  { id: "b", text: "Takes a 5-year term loan", amt: 120, b: "fin", why: "Borrowing is a financing inflow." },
  { id: "c", text: "Collects dues from customers", amt: 300, b: "op", why: "Cash from the business of selling goods is operating." },
  { id: "d", text: "Pays a dividend to shareholders", amt: -40, b: "fin", why: "Returning money to owners is financing." },
  { id: "e", text: "Sells an old warehouse", amt: 25, b: "inv", why: "Selling an asset is an investing inflow." },
  { id: "f", text: "Pays suppliers for raw material", amt: -210, b: "op", why: "Paying for goods you sell is operating." },
  { id: "g", text: "Issues new shares to investors", amt: 60, b: "fin", why: "Raising equity is a financing inflow." },
  { id: "h", text: "Repays part of a bond", amt: -30, b: "fin", why: "Redeeming debt is a financing outflow." },
  { id: "i", text: "Books depreciation for the year", amt: 0, b: "none", why: "Depreciation is an expense on paper. No cash leaves the bank." },
];

export function CashFlowSorter() {
  const [placed, setPlaced] = useState<Partial<Record<string, Bucket>>>({});
  const tot = (b: Bucket) => CF_ITEMS.reduce((s, it) => (placed[it.id] === b ? s + it.amt : s), 0);
  const op = tot("op");
  const inv = tot("inv");
  const fin = tot("fin");
  const right = CF_ITEMS.filter((it) => placed[it.id] === it.b).length;
  return (
    <Figure
      title="Sort the transactions into the three cash flow streams"
      caption="₹ crore, with the sign of the cash movement. Each stream must be read on its own: the net figure can hide a problem."
      controls={<Button variant="ghost" size="sm" onClick={() => setPlaced({})}>Clear</Button>}
    >
      <div className="divide-y divide-zinc-100">
        {CF_ITEMS.map((it) => {
          const v = placed[it.id];
          return (
            <div key={it.id} className="py-2">
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <div className="text-sm font-medium text-zinc-900">{it.text}</div>
                <div className="shrink-0 text-sm tabular-nums text-zinc-700">{it.amt === 0 ? "no cash" : sgn(it.amt)}</div>
              </div>
              <PickRow options={BUCKETS} value={v} correct={it.b} onChange={(b) => setPlaced((p) => ({ ...p, [it.id]: b }))} />
              {v ? <div className="mt-1 text-xs text-zinc-500">{v === it.b ? it.why : "Try again: operating is the day-to-day business, investing is assets, financing is lenders and owners."}</div> : null}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Operating" value={sgn(op)} color={C.blue} />
          <Readout label="Investing" value={sgn(inv)} color={C.orange} />
          <Readout label="Financing" value={sgn(fin)} color={C.green} />
          <Readout label="Right so far" value={`${right} / ${CF_ITEMS.length}`} sub={`net cash ${sgn(op + inv + fin)}`} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3b. indirect method walk */

export function IndirectCfo() {
  const [pat, setPat] = useState(270);
  const [dep, setDep] = useState(180);
  const [dRec, setDRec] = useState(150);
  const [dInv, setDInv] = useState(60);
  const [dPay, setDPay] = useState(30);
  const c1 = pat;
  const c2 = c1 + dep;
  const c3 = c2 - dRec;
  const c4 = c3 - dInv;
  const cfo = c4 + dPay;
  const rows: Row[] = [
    { label: "Net profit (PAT)", from: 0, to: pat, kind: "total" },
    { label: "+ Depreciation", from: c1, to: c2, kind: "up" },
    { label: dRec >= 0 ? "− Receivables rose" : "+ Receivables fell", from: c2, to: c3, kind: dRec >= 0 ? "down" : "up" },
    { label: dInv >= 0 ? "− Inventory rose" : "+ Inventory fell", from: c3, to: c4, kind: dInv >= 0 ? "down" : "up" },
    { label: dPay >= 0 ? "+ Payables rose" : "− Payables fell", from: c4, to: cfo, kind: dPay >= 0 ? "up" : "down" },
    { label: "Cash from operations", from: 0, to: cfo, kind: "total" },
  ];
  return (
    <Figure
      title="From net profit to cash from operations (indirect method)"
      caption="₹ crore. Rule: money stuck in an asset reduces cash; money kept back from a supplier adds cash. Excel: =PAT+Dep-ΔReceivables-ΔInventory+ΔPayables."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Net profit (PAT)" value={pat} onChange={setPat} min={0} max={600} step={10} format={(v) => rs(v)} />
          <Slider label="Depreciation (non-cash)" value={dep} onChange={setDep} min={0} max={400} step={10} format={(v) => rs(v)} />
          <Slider label="Change in receivables" value={dRec} onChange={setDRec} min={-200} max={400} step={10} format={(v) => sgn(v)} hint="Positive = customers owe more (credit sales)." />
          <Slider label="Change in inventory" value={dInv} onChange={setDInv} min={-200} max={400} step={10} format={(v) => sgn(v)} />
          <Slider label="Change in payables" value={dPay} onChange={setDPay} min={-200} max={400} step={10} format={(v) => sgn(v)} hint="Positive = you paid suppliers later." />
        </ControlGrid>
      }
    >
      <Bars rows={rows} />
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Net profit" value={rs(pat)} />
          <Readout label="Cash from operations" value={rs(cfo)} color={cfo < 0 ? C.red : C.green} />
          <Readout label="Cash conversion" value={pat > 0 ? `${((cfo / pat) * 100).toFixed(0)}%` : "n/a"} sub="CFO ÷ PAT" />
        </Readouts>
        <div className="mt-2 text-xs text-zinc-600">
          {cfo < 0 && pat > 0
            ? "A profit on paper, but cash is going out of the business: sales on credit and stock build-up are eating the profit."
            : cfo < pat
              ? "Cash is lower than profit. Check where the working capital is going."
              : "Cash is at or above profit. Check that it is not just a delay in paying suppliers."}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. one transaction, three statements */

type Lines = { rec: number; stock: number; ppe: number; pay: number; debt: number; defrev: number; re: number };
type Ev = { id: string; label: string; text: string; d: Partial<Lines>; rev?: number; exp?: number; cf?: { op?: number; inv?: number; fin?: number } };
const EVENTS: Ev[] = [
  { id: "a", label: "Buy a ₹100 machine on credit", text: "An asset goes up and a liability goes up. No cash has moved, so the cash flow statement stays silent.", d: { ppe: 100, pay: 100 } },
  { id: "i", label: "Pay the machine supplier ₹100", text: "Now the cash leaves: the payable is cleared and investing cash flow shows −100. Profit is untouched.", d: { pay: -100 }, cf: { inv: -100 } },
  { id: "b", label: "Take a ₹200 term loan", text: "Cash up, debt up. Financing inflow. No income, so the P&L is blank.", d: { debt: 200 }, cf: { fin: 200 } },
  { id: "c", label: "Sell goods worth ₹150 on credit (cost ₹100)", text: "Profit of 50 appears in the P&L and in retained earnings, but the customer has not paid: receivables rise 150, inventory falls 100, and operating cash flow is 0.", d: { rec: 150, stock: -100, re: 50 }, rev: 150, exp: 100 },
  { id: "f", label: "Collect ₹150 from customers", text: "Receivables turn into cash. Operating cash flow +150. No new profit: it was booked when the sale was made.", d: { rec: -150 }, cf: { op: 150 } },
  { id: "d", label: "Pay a ₹40 dividend", text: "A dividend is not an expense. It reduces retained earnings and cash; the P&L is blank and financing shows −40.", d: { re: -40 }, cf: { fin: -40 } },
  { id: "e", label: "Book ₹30 depreciation", text: "An expense with no cash. Profit and the machine's value both fall by 30. In the cash flow it is added back, so it nets to zero.", d: { ppe: -30, re: -30 }, exp: 30 },
  { id: "g", label: "Customer pays ₹60 in advance", text: "Cash comes in but nothing is earned yet. The company owes goods, so deferred revenue (a liability) rises. Operating cash flow +60, revenue 0.", d: { defrev: 60 }, cf: { op: 60 } },
  { id: "h", label: "Buy ₹80 of raw material for cash", text: "Cash swaps into inventory. An operating outflow of 80, and no expense yet: the cost reaches the P&L only when the goods are sold.", d: { stock: 80 }, cf: { op: -80 } },
];
const BASE = { cash: 100, rec: 50, stock: 150, ppe: 400, pay: 100, debt: 200, defrev: 0, sc: 100, re: 300 };

function StmtLine({ name, v }: { name: string; v: number }) {
  return (
    <div className="flex justify-between text-xs"><span className="text-zinc-600">{name}</span><span className="tabular-nums text-zinc-900">{num(v)}</span></div>
  );
}

export function ThreeStatements() {
  const [applied, setApplied] = useState<string[]>([]);
  const t = useMemo(() => {
    const b = { ...BASE };
    let rev = 0;
    let exp = 0;
    let op = 0;
    let inv = 0;
    let fin = 0;
    for (const id of applied) {
      const e = EVENTS.find((x) => x.id === id);
      if (!e) continue;
      const cash = (e.cf?.op ?? 0) + (e.cf?.inv ?? 0) + (e.cf?.fin ?? 0);
      b.cash += cash;
      b.rec += e.d.rec ?? 0;
      b.stock += e.d.stock ?? 0;
      b.ppe += e.d.ppe ?? 0;
      b.pay += e.d.pay ?? 0;
      b.debt += e.d.debt ?? 0;
      b.defrev += e.d.defrev ?? 0;
      b.re += e.d.re ?? 0;
      rev += e.rev ?? 0;
      exp += e.exp ?? 0;
      op += e.cf?.op ?? 0;
      inv += e.cf?.inv ?? 0;
      fin += e.cf?.fin ?? 0;
    }
    const assets = b.cash + b.rec + b.stock + b.ppe;
    const lePlus = b.pay + b.debt + b.defrev + b.sc + b.re;
    return { b, rev, exp, op, inv, fin, assets, lePlus };
  }, [applied]);
  const last = EVENTS.find((e) => e.id === applied[applied.length - 1]);
  return (
    <Figure
      title="One event, three statements"
      caption="₹ crore. Press events in any order; the balance sheet must balance after every one. Starting point: cash 100, receivables 50, inventory 150, machines 400."
      controls={<Button variant="ghost" size="sm" onClick={() => setApplied([])}>Reset</Button>}
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {EVENTS.map((e) => (
          <button key={e.id} type="button" onClick={() => setApplied((a) => [...a, e.id])} className="rounded-full border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50">
            {e.label}
          </button>
        ))}
      </div>
      <div className="mb-3 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-700">{last ? last.text : "Pick an event above to post it into all three statements."}</div>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 p-3">
          <div className="mb-1.5 text-xs font-semibold text-zinc-900">Balance sheet</div>
          <StmtLine name="Cash" v={t.b.cash} />
          <StmtLine name="Receivables" v={t.b.rec} />
          <StmtLine name="Inventory" v={t.b.stock} />
          <StmtLine name="Machines (net)" v={t.b.ppe} />
          <div className="my-1 border-t border-zinc-200" />
          <StmtLine name="Payables" v={t.b.pay} />
          <StmtLine name="Term debt" v={t.b.debt} />
          <StmtLine name="Deferred revenue" v={t.b.defrev} />
          <StmtLine name="Share capital" v={t.b.sc} />
          <StmtLine name="Retained earnings" v={t.b.re} />
          <div className="mt-1.5 text-xs font-semibold" style={{ color: t.assets === t.lePlus ? C.green : C.red }}>
            Assets {num(t.assets)} = Liabilities + Equity {num(t.lePlus)}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-200 p-3">
          <div className="mb-1.5 text-xs font-semibold text-zinc-900">Profit and loss (since the start)</div>
          <StmtLine name="Revenue" v={t.rev} />
          <StmtLine name="Expenses" v={t.exp} />
          <div className="my-1 border-t border-zinc-200" />
          <StmtLine name="Profit (ignoring tax)" v={t.rev - t.exp} />
        </div>
        <div className="rounded-lg border border-zinc-200 p-3">
          <div className="mb-1.5 text-xs font-semibold text-zinc-900">Cash flow (since the start)</div>
          <StmtLine name="Operating" v={t.op} />
          <StmtLine name="Investing" v={t.inv} />
          <StmtLine name="Financing" v={t.fin} />
          <div className="my-1 border-t border-zinc-200" />
          <StmtLine name="Net change in cash" v={t.op + t.inv + t.fin} />
          <div className="mt-1 text-xs text-zinc-500">Cash on the balance sheet: {num(BASE.cash)} + {sgn(t.op + t.inv + t.fin)} = {num(t.b.cash)}</div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 5a. consolidation */

export function ConsolidationFigure() {
  const [own, setOwn] = useState(60);
  const [board, setBoard] = useState(false);
  const [subProfit, setSubProfit] = useState(100);
  const parentRev = 2000;
  const parentPat = 200;
  const subRev = 1000;
  const subNetAssets = 600;
  const controls = own > 50 || board;
  const nciProfit = controls ? ((100 - own) / 100) * subProfit : 0;
  const groupRev = controls ? parentRev + subRev : parentRev;
  const groupPat = controls ? parentPat + subProfit : parentPat + (own / 100) * subProfit;
  const owners = groupPat - nciProfit;
  const nciEquity = controls ? ((100 - own) / 100) * subNetAssets : 0;
  const rows: Row[] = [
    { label: "Parent stand-alone revenue", from: 0, to: parentRev, kind: "total" },
    { label: "Group revenue", from: 0, to: groupRev, kind: "total" },
    { label: "Parent stand-alone PAT", from: 0, to: parentPat, kind: "total" },
    { label: "Group PAT", from: 0, to: groupPat, kind: "total" },
    { label: "…to minority holders", from: 0, to: nciProfit, kind: "down" },
    { label: "…to the parent's owners", from: 0, to: owners, kind: "up" },
  ];
  return (
    <Figure
      title="Stand-alone or consolidated? A parent and its subsidiary"
      caption="Kaveri Holdings (revenue 2,000, PAT 200) holds a stake in Nilgiri Tea Ltd (revenue 1,000, net assets 600). ₹ crore. Dividends between them are ignored."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Kaveri's ownership of Nilgiri" value={own} onChange={setOwn} min={10} max={100} step={5} format={(v) => `${v}%`} />
          <Slider label="Nilgiri's PAT" value={subProfit} onChange={setSubProfit} min={0} max={200} step={10} format={(v) => rs(v)} />
          <Toggle label="Kaveri appoints most of Nilgiri's board" checked={board} onChange={setBoard} />
        </ControlGrid>
      }
    >
      <div className="mb-3 rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: controls ? "#ecfdf5" : "#fffbeb", color: "#27272a" }}>
        {controls
          ? `Control: ${own > 50 ? "more than 50% of the votes" : "the right to appoint the board majority"}. Nilgiri is a subsidiary, so every line of its accounts is added in, and the outside holders' ${100 - own}% shows up as non-controlling (minority) interest.`
          : `No control at ${own}%. Nilgiri is not added line by line. For a strategic stake the equity method is used: Kaveri books only ${own}% of Nilgiri's profit, as one line.`}
      </div>
      <Bars rows={rows} />
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Revenue seen by an analyst" value={rs(groupRev)} sub={controls ? "consolidated" : "stand-alone only"} />
          <Readout label="Minority share of profit" value={rs(nciProfit)} sub={controls ? `${100 - own}% of ${subProfit}` : "none: no subsidiary"} />
          <Readout label="Minority interest in equity" value={rs(nciEquity)} sub={controls ? `${100 - own}% of 600 net assets` : "none"} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 5b. audit opinions */

type Op = "clean" | "qual" | "disc";
const OPS: Opt<Op>[] = [
  { value: "clean", label: "Clean report" },
  { value: "qual", label: "Qualified report" },
  { value: "disc", label: "Disclaimer" },
];
const AUDIT_CASES: { text: string; a: Op; why: string }[] = [
  { text: "The auditor tested the controls and the books and has no objection.", a: "clean", why: "Clean: no issues. These reports look almost the same across companies." },
  { text: "A flood destroyed a branch's records, so the auditor could not check that branch's sales.", a: "disc", why: "Disclaimer: the auditor could not verify part of the accounts because information was not available." },
  { text: "The auditor disagrees with the company's accounting policy for a large expense and thinks it distorts profit.", a: "qual", why: "Qualified: the auditor believes part of the statements does not show a true and fair view." },
  { text: "The auditor finds serious discrepancies in the inventory figures.", a: "qual", why: "Qualified: serious discrepancies mean part of the statements are not true and fair." },
  { text: "A report in the standard format. Only the paragraphs under the Companies (Auditor's Report) Order differ from last year's.", a: "clean", why: "Clean: the standard format is normal, and only those order-related paragraphs vary." },
];

export function AuditLadder() {
  const [ans, setAns] = useState<Partial<Record<number, Op>>>({});
  const right = AUDIT_CASES.filter((c, i) => ans[i] === c.a).length;
  return (
    <Figure
      title="Read the audit report: which opinion is it?"
      caption="For a qualified report or a disclaimer, the auditor must explain the reason. As an analyst, read that explanation first."
      controls={<Button variant="ghost" size="sm" onClick={() => setAns({})}>Clear</Button>}
    >
      <div className="divide-y divide-zinc-100">
        {AUDIT_CASES.map((c, i) => (
          <div key={c.text} className="py-2">
            <div className="mb-1.5 text-sm text-zinc-900">{c.text}</div>
            <PickRow options={OPS} value={ans[i]} correct={c.a} onChange={(o) => setAns((p) => ({ ...p, [i]: o }))} />
            {ans[i] ? <div className="mt-1 text-xs text-zinc-500">{ans[i] === c.a ? c.why : "Not this one. Ask: did the auditor disagree with the accounts, or fail to get the evidence?"}</div> : null}
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label="Right so far" value={`${right} / ${AUDIT_CASES.length}`} />
          <Readout label="Signal strength" value="clean < qualified, disclaimer" sub="the last two are red flags" />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ exam drill */

type Fact = { q: string; a: string; wrong: string[]; why: string };
const FACTS: Fact[] = [
  { q: "Which law's schedule prescribes the format of a listed company's balance sheet and P&L (with Ind AS 1)?", a: "Schedule III of the Companies Act, 2013", wrong: ["Schedule VII of the Companies Act, 2013", "Schedule II of the SEBI Act, 1992", "Schedule I of the Banking Regulation Act, 1949", "Schedule IV of the Income-tax Act, 1961"], why: "The format comes from Schedule III of the Companies Act 2013 together with Ind AS 1. Banks, insurers and utilities follow their regulators' formats." },
  { q: "A parent controls another company if it owns more than 50% of the voting rights or:", a: "can appoint the majority of the board", wrong: ["owns at least 26% of the share capital", "has lent it more than half of its debt", "supplies more than half of its raw material", "has the same auditor"], why: "Control means more than 50% of votes or the power to appoint a majority of the board (or de facto power over strategy and returns), so 50% of the shares is not the only test." },
  { q: "Under SEBI rules, what must listed companies publish on an annual basis?", a: "Consolidated financial statements", wrong: ["Only stand-alone statements", "Only the cash flow statement", "Only the notes to accounts", "Only quarterly results"], why: "Consolidated statements are mandatory annually; stand-alone results are mandatory quarterly. Some companies publish consolidated quarterly results voluntarily." },
  { q: "Non-controlling (minority) interest appears:", a: "only in consolidated statements", wrong: ["only in stand-alone statements", "only in the cash flow statement", "in every statement of every company", "only in the audit report"], why: "Minority interest is the outside holders' share of a subsidiary, so it exists only after consolidation." },
  { q: "Goodwill arises when a company:", a: "pays more than the fair value of the net assets of the business it buys", wrong: ["builds its own brand over many years", "pays less than the fair value of net assets acquired", "revalues its land upwards", "issues shares above face value"], why: "Goodwill is the excess of the price over the fair value of net assets acquired. It is tested for impairment from time to time." },
  { q: "Which asset cannot normally be recognised on the balance sheet?", a: "A self-generated brand name", wrong: ["An acquired patent", "Internally developed software that meets the criteria", "Inventory", "Goodwill from an acquisition"], why: "Only quantifiable assets that have been paid for are recognised, so a brand built in-house is left out. Acquired brands and patents are intangible assets." },
  { q: "Inventory is shown on the balance sheet at:", a: "the lower of cost and market value", wrong: ["the higher of cost and market value", "selling price", "replacement cost only", "face value"], why: "Inventory is carried at cost or market value, whichever is lower." },
  { q: "Strategic stakes in joint ventures and associates are reported under:", a: "the equity method", wrong: ["full line-by-line consolidation", "historical cost with no later change", "the cash method", "the revaluation model"], why: "Under the equity method the carrying value moves with the investor's share of profit or loss and OCI, and falls when dividends are received." },
  { q: "Which of these is a non-current liability?", a: "A bank loan repayable in four years", wrong: ["Trade payables due in 60 days", "The current portion of long-term debt", "Short-term borrowing due in six months", "Advance from a customer for delivery next quarter"], why: "Non-current liabilities fall due after one year. The portion of a long-term loan due within the year moves to current liabilities." },
  { q: "How does a provision differ from a reserve?", a: "A provision is set aside for a specific obligation that is not yet fully quantified", wrong: ["A provision is a distributable profit", "A reserve is always a legal claim of a supplier", "A provision is part of equity", "A reserve is money owed to employees"], why: "Provisions meet specific obligations such as warranty claims, retirement benefits or an undecided lawsuit. Reserves are part of equity." },
  { q: "Which item is NOT part of total debt as analysts compute it?", a: "Trade payables", wrong: ["Short-term borrowings", "Current portion of long-term debt", "Finance lease obligations", "Accrued interest on borrowings"], why: "Total debt = long-term debt + current portion + short-term debt + lease obligations + accrued interest. Payables carry no interest." },
  { q: "Core working capital is usually computed as:", a: "inventory + trade receivables − trade payables", wrong: ["current assets − current liabilities", "cash + inventory − short-term debt", "total assets − total liabilities", "receivables + payables − inventory"], why: "It keeps only items that come from core operations, leaving out cash, short-term investments and the current portion of long-term debt." },
  { q: "Diluted EPS assumes that:", a: "in-the-money ESOPs, warrants and convertibles are converted into shares", wrong: ["all shares are sold at a discount", "dividends are cut", "only the largest shareholder's shares count", "profit is spread over fewer shares"], why: "Dilution adds the potential shares (and adjusts profit for the effect). For a loss-making company diluted EPS equals basic EPS." },
  { q: "Which is an item of other comprehensive income (OCI)?", a: "Translation gain on a foreign subsidiary's accounts", wrong: ["Salaries paid", "Interest on a bank loan", "Depreciation of machinery", "Cost of raw material consumed"], why: "OCI holds gains and losses that bypass the P&L, such as revaluation surplus, re-measurement of defined benefit plans, foreign translation and fair-value changes through OCI." },
  { q: "Deferred tax expense:", a: "has no cash impact in the period", wrong: ["is paid to the tax office within a week", "always equals current tax", "is the same as MAT", "is added to operating cash flow every year"], why: "Deferred tax comes from timing differences between accounting and tax rules. It is an accounting entry, not a payment." },
  { q: "Why is EBITDA useful when comparing two companies?", a: "It is not affected by financing choices or by depreciation methods", wrong: ["It always equals operating cash flow", "It already includes tax", "It includes one-off items", "It is audited separately"], why: "Interest depends on the funding mix and depreciation on the asset base and accounting choices. EBITDA strips both out, but it is only a rough proxy for cash profit." },
  { q: "Buying a machine for cash is shown in the cash flow statement as:", a: "a negative investing cash flow", wrong: ["a negative operating cash flow", "a positive financing cash flow", "a positive investing cash flow", "a non-cash item"], why: "Investing cash flows relate to assets: buying is negative, selling is positive." },
  { q: "Where do contingent liabilities usually appear?", a: "In the notes to accounts", wrong: ["As a line in current liabilities", "In retained earnings", "In the cash flow statement", "Only in the auditor's signature"], why: "They depend on an uncertain future event (a lawsuit, a tax dispute, a bank guarantee). They are disclosed in the notes, not recorded in the accounts. Compare their size with profit and net worth." },
  { q: "An auditor who cannot verify part of the accounts because information is unavailable issues:", a: "a disclaimer", wrong: ["a clean report", "a qualified report", "a report with no explanation", "a stand-alone report"], why: "A disclaimer follows from missing evidence. A qualified report follows from disagreement or serious discrepancies." },
  { q: "Several years of negative operating cash flow means the company:", a: "must keep raising debt or equity to survive, a warning sign", wrong: ["is building up healthy reserves", "is paying too much tax", "is certain to be profitable", "has too little depreciation"], why: "A business that keeps burning cash from operations lives on outside money until lenders and investors stop." },
  { q: "Why is gross profit hard to compute for most Indian companies?", a: "Only the cost of raw materials is disclosed separately among direct costs", wrong: ["Revenue is not disclosed", "Companies do not report depreciation", "Gross profit is banned by Schedule III", "Indian companies have no cost of goods"], why: "Other direct expenses are not shown separately, so cost of goods sold cannot be pulled out cleanly." },
  { q: "Under Ind AS 1, comparative figures must be given for:", a: "at least one prior period", wrong: ["no prior period", "the last ten years", "only the quarter just ended", "only the cash flow statement"], why: "Every statement shows the current period and at least one prior period. Showing more is optional." },
  { q: "If a company changes its accounting policies year after year, the analyst should:", a: "look more closely for possible manipulation", wrong: ["treat it as a sign of strength", "ignore it, as the auditor has signed", "assume profits are understated", "stop using the notes"], why: "Policy changes must be disclosed. Constant changes are a reason for suspicion and a closer look." },
];

function factQ(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const c = choices(rng, f.a, f.wrong);
  return { prompt: f.q, options: c.options, answer: c.answer, solution: f.why };
}

function plQ(rng: Rng): DrillQuestion {
  const pbt = 40 * ri(rng, 3, 15);
  const rate = pick(rng, [25, 30]);
  const tax = (pbt * rate) / 100;
  const pat = pbt - tax;
  const interest = 10 * ri(rng, 3, 12);
  const dep = 10 * ri(rng, 5, 20);
  const ebit = pbt + interest;
  const ebitda = ebit + dep;
  const cost = 100 * ri(rng, 10, 30);
  const revenue = ebitda + cost;
  const ask = pick(rng, ["EBITDA", "EBIT", "PAT"] as const);
  const ans = ask === "EBITDA" ? ebitda : ask === "EBIT" ? ebit : pat;
  const wrong =
    ask === "EBITDA" ? [ebit, pbt, pat, ebitda + dep] : ask === "EBIT" ? [ebitda, pbt, pat, ebit + dep] : [pbt, ebit * (1 - rate / 100), tax, ebitda * (1 - rate / 100)];
  const c = choices(rng, ans, wrong);
  return {
    prompt: (
      <div>
        A company has revenue ₹ {num(revenue)} crore, operating costs (before depreciation) ₹ {num(cost)} crore, depreciation ₹ {num(dep)} crore, finance cost ₹ {num(interest)} crore and a tax rate of {rate}%. What is {ask} (₹ crore)?
      </div>
    ),
    options: c.options.map((v) => num(v)),
    answer: c.answer,
    solution: `EBITDA = ${num(revenue)} − ${num(cost)} = ${num(ebitda)}. EBIT = ${num(ebitda)} − ${num(dep)} = ${num(ebit)}. PBT = ${num(ebit)} − ${num(interest)} = ${num(pbt)}. Tax ${rate}% = ${num(tax)}, so PAT = ${num(pat)}.`,
    shortcut: "Walk down the P&L: revenue → EBITDA → EBIT → PBT → PAT. Stop at the line asked for.",
  };
}

function chg(name: string, v: number) {
  return v >= 0 ? `${name} rose by ₹ ${v} crore` : `${name} fell by ₹ ${-v} crore`;
}

function cfoQ(rng: Rng): DrillQuestion {
  const pat = 10 * ri(rng, 10, 60);
  const dep = 10 * ri(rng, 3, 15);
  const dRec = 10 * ri(rng, -5, 12);
  const dInv = 10 * ri(rng, -5, 12);
  const dPay = 10 * ri(rng, -5, 12);
  const cfo = pat + dep - dRec - dInv + dPay;
  const c = choices(rng, cfo, [pat + dep, pat - dep - dRec - dInv + dPay, pat + dep + dRec + dInv + dPay, pat + dep - dRec - dInv - dPay]);
  return {
    prompt: (
      <div>
        Net profit is ₹ {pat} crore and depreciation is ₹ {dep} crore. {chg("Receivables", dRec)}, {chg("inventory", dInv).toLowerCase()} and {chg("payables", dPay).toLowerCase()}. By the indirect method, cash from operations (₹ crore) is:
      </div>
    ),
    options: c.options.map((v) => num(v)),
    answer: c.answer,
    solution: `CFO = PAT + depreciation − rise in receivables − rise in inventory + rise in payables = ${pat} + ${dep} − (${dRec}) − (${dInv}) + (${dPay}) = ${cfo}.`,
    shortcut: "Assets rising use cash; liabilities rising give cash. Add back non-cash depreciation.",
  };
}

function balQ(rng: Rng): DrillQuestion {
  const k = ri(rng, 0, 2);
  if (k === 0) {
    const liabCur = 50 * ri(rng, 4, 20);
    const liabNon = 50 * ri(rng, 4, 20);
    const eq = 50 * ri(rng, 6, 30);
    const assets = liabCur + liabNon + eq;
    const c = choices(rng, eq, [assets - liabCur, assets - liabNon, assets + liabCur + liabNon, liabCur + liabNon]);
    return {
      prompt: `Total assets are ₹ ${num(assets)} crore, current liabilities ₹ ${num(liabCur)} crore and non-current liabilities ₹ ${num(liabNon)} crore. What is shareholders' equity (₹ crore)?`,
      options: c.options.map((v) => num(v)),
      answer: c.answer,
      solution: `Assets = Liabilities + Equity, so equity = ${num(assets)} − ${num(liabCur)} − ${num(liabNon)} = ${num(eq)}.`,
    };
  }
  if (k === 1) {
    const inv = 10 * ri(rng, 20, 60);
    const rec = 10 * ri(rng, 20, 60);
    const cash = 10 * ri(rng, 10, 40);
    const pay = 10 * ri(rng, 15, 50);
    const std = 10 * ri(rng, 10, 40);
    const core = inv + rec - pay;
    const nwc = inv + rec + cash - pay - std;
    const askCore = rng() < 0.5;
    const ans = askCore ? core : nwc;
    const c = choices(rng, ans, askCore ? [nwc, inv + rec, inv + rec + cash - pay, rec - pay] : [core, inv + rec + cash, inv + rec + cash - pay, cash - std]);
    return {
      prompt: `A firm has inventory ₹ ${inv} crore, trade receivables ₹ ${rec} crore, cash ₹ ${cash} crore, trade payables ₹ ${pay} crore and short-term borrowing ₹ ${std} crore (these are all its current items). What is its ${askCore ? "core working capital" : "net working capital"} (₹ crore)?`,
      options: c.options.map((v) => num(v)),
      answer: c.answer,
      solution: askCore
        ? `Core working capital = inventory + receivables − payables = ${inv} + ${rec} − ${pay} = ${core}. Cash and short-term borrowing are left out.`
        : `Net working capital = current assets − current liabilities = (${inv} + ${rec} + ${cash}) − (${pay} + ${std}) = ${nwc}.`,
    };
  }
  const lt = 100 * ri(rng, 5, 30);
  const cp = 10 * ri(rng, 5, 30);
  const st = 10 * ri(rng, 5, 30);
  const lease = 10 * ri(rng, 3, 20);
  const acc = 10 * ri(rng, 1, 5);
  const pay = 10 * ri(rng, 10, 40);
  const total = lt + cp + st + lease + acc;
  const c = choices(rng, total, [total + pay, total - lease, total - acc, lt + st]);
  return {
    prompt: `Long-term debt ₹ ${lt} crore, current portion of long-term debt ₹ ${cp} crore, short-term borrowing ₹ ${st} crore, lease obligations ₹ ${lease} crore, accrued interest ₹ ${acc} crore and trade payables ₹ ${pay} crore. What is total debt (₹ crore)?`,
    options: c.options.map((v) => num(v)),
    answer: c.answer,
    solution: `Total debt = ${lt} + ${cp} + ${st} + ${lease} + ${acc} = ${total}. Trade payables are not debt.`,
  };
}

function epsQ(rng: Rng): DrillQuestion {
  if (rng() < 0.5) {
    const shares = pick(rng, [10, 20, 25, 40, 50]);
    const pat = 100 * ri(rng, 2, 9);
    const eps = pat / shares;
    const c = choices(rng, eps, [pat * shares, shares / pat, pat / (shares * 2), eps * 10]);
    return {
      prompt: `PAT is ₹ ${num(pat)} crore and the weighted average number of shares is ${shares} crore. What is basic EPS (₹ per share)?`,
      options: c.options.map((v) => v.toFixed(2)),
      answer: c.answer,
      solution: `EPS = PAT ÷ weighted average shares = ${num(pat)} ÷ ${shares} = ${eps.toFixed(2)}.`,
    };
  }
  const n = pick(rng, [3, 6, 12]);
  const u = ri(rng, 1, n - 1);
  const price = n * 100 * ri(rng, 1, 4);
  const def = (price * (n - u)) / n;
  const earned = (price * u) / n;
  const c = choices(rng, def, [earned, price, price / u, (price * (n - u)) / u]);
  return {
    prompt: `A customer pays ₹ ${num(price)} for a ${n}-month prepaid plan. After ${u} month${u > 1 ? "s" : ""}, what is still shown as deferred revenue (₹)?`,
    options: c.options.map((v) => num(v)),
    answer: c.answer,
    solution: `Earned so far = ${num(price)} × ${u}/${n} = ${num(earned)}. Deferred revenue = ${num(price)} × ${n - u}/${n} = ${num(def)}, a current liability because it is due within a year.`,
  };
}

function caseQ(rng: Rng, force?: number): DrillQuestion {
  return { ...caseQPart(rng, force), caselet: true };
}

function caseQPart(rng: Rng, force?: number): DrillQuestion {
  const revenue = 400 * ri(rng, 5, 10);
  const margin = ri(rng, 20, 30);
  const ebitda = (revenue * margin) / 100;
  const dep = 20 * ri(rng, 4, 10);
  const interest = 20 * ri(rng, 2, 6);
  const ebit = ebitda - dep;
  const pbt = ebit - interest;
  const pat = pbt * 0.75;
  const shares = pick(rng, [10, 20, 50]);
  const dRec = 10 * ri(rng, 1, 9);
  const dInv = 10 * ri(rng, 1, 9);
  const dPay = 10 * ri(rng, 1, 9);
  const cfo = pat + dep - dRec - dInv + dPay;
  const ask = force === undefined ? pick(rng, ["EBIT", "PAT", "EPS", "CFO"] as const) : (["EBIT", "PAT", "EPS", "CFO"] as const)[force];
  let ans = 0;
  let wrong: number[] = [];
  let solution = "";
  if (ask === "EBIT") {
    ans = ebit;
    wrong = [ebitda, pbt, ebit + dep, pat];
    solution = `EBITDA = ${num(revenue)} × ${margin}% = ${num(ebitda)}; EBIT = ${num(ebitda)} − ${dep} = ${num(ebit)}.`;
  } else if (ask === "PAT") {
    ans = pat;
    wrong = [pbt, ebit * 0.75, ebitda * 0.75, pbt * 0.25];
    solution = `EBIT = ${num(ebit)}; PBT = ${num(ebit)} − ${interest} = ${num(pbt)}; tax 25% = ${num(pbt * 0.25)}; PAT = ${num(pat)}.`;
  } else if (ask === "EPS") {
    ans = pat / shares;
    wrong = [pbt / shares, pat * shares, ebit / shares, (pat / shares) * 10];
    solution = `PAT = ${num(pat)}, so EPS = ${num(pat)} ÷ ${shares} = ${(pat / shares).toFixed(2)} (₹ per share).`;
  } else {
    ans = cfo;
    wrong = [pat + dep, pat - dRec - dInv + dPay, pat + dep + dRec + dInv + dPay, pat + dep - dRec - dInv - dPay];
    solution = `PAT = ${num(pat)}. CFO = ${num(pat)} + ${dep} − ${dRec} − ${dInv} + ${dPay} = ${num(cfo)}.`;
  }
  const c = choices(rng, ans, wrong);
  const fmtv = ask === "EPS" ? (v: number) => v.toFixed(2) : (v: number) => num(v);
  const unit = ask === "EPS" ? "₹ per share" : "₹ crore";
  return {
    prompt: (
      <div>
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Case-let: Pennar Auto Components Ltd (₹ crore)</div>
        <ul className="mb-2 list-disc pl-5 text-sm">
          <li>Revenue {num(revenue)}; EBITDA margin {margin}%</li>
          <li>Depreciation {dep}; finance cost {interest}; tax rate 25% of PBT</li>
          <li>Weighted average shares: {shares} crore</li>
          <li>Receivables up {dRec}; inventory up {dInv}; payables up {dPay}</li>
        </ul>
        What is the company&apos;s {ask === "CFO" ? "cash from operations" : ask} ({unit})?
      </div>
    ),
    options: c.options.map(fmtv),
    answer: c.answer,
    solution,
    shortcut: ask === "CFO" ? "Add back depreciation, then subtract the rise in each asset and add the rise in payables." : undefined,
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 9);
  if (t <= 3) return factQ(rng);
  if (t === 4) return plQ(rng);
  if (t === 5) return cfoQ(rng);
  if (t === 6) return balQ(rng);
  if (t === 7) return epsQ(rng);
  return caseQ(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseQ(mulberry32(seed), k));
}
