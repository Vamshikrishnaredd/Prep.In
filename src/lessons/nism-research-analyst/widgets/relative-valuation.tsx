"use client";

import { useState, type ReactNode } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";

/* ------------------------------------------------------------------ helpers */

function num(n: number, d = 0): string {
  const s = Math.abs(n).toFixed(d);
  const [i, f] = s.split(".");
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (n < 0 && Number(s) !== 0 ? "-" : "") + g + (f ? "." + f : "");
}
const rs = (n: number, d = 0) => "₹ " + num(n, d);
const crore = (n: number, d = 0) => "₹ " + num(n, d) + " cr";
const xx = (n: number, d = 2) => n.toFixed(d) + "x";
const pc = (n: number, d = 1) => n.toFixed(d) + "%";
const clean = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return num(r, Number.isInteger(r) ? 0 : Math.round(r * 10) / 10 === r ? 1 : 2);
};
const pos = (v: number, a: number, b: number) => (((v - a) / (b - a)) * 100).toFixed(2) + "%";
const median = (a: number[]) => {
  const s = [...a].sort((p, q) => p - q);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const mean = (a: number[]) => a.reduce((p, q) => p + q, 0) / a.length;

/* ------------------------------------------------- 1. Yield and P/E, bond check */

export function YieldPELab() {
  const [price, setPrice] = useState(160);
  const [eps, setEps] = useState(16);
  const [payout, setPayout] = useState(40);
  const [bond, setBond] = useState(8);
  const [tax, setTax] = useState(30);
  const dps = (eps * payout) / 100;
  const dy = (dps / price) * 100;
  const pd = price / dps;
  const ey = (eps / price) * 100;
  const pe = price / eps;
  const bondPost = bond * (1 - tax / 100);
  const richer = dy > bondPost;
  return (
    <Figure
      title="Price, yield and P/E: the same price seen two ways"
      caption="Drag the price. The yield and the multiple are reciprocals: when one rises the other falls."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Share price" value={price} onChange={setPrice} min={40} max={400} step={5} format={(v) => rs(v)} />
          <Slider label="EPS" value={eps} onChange={setEps} min={4} max={30} step={1} format={(v) => rs(v)} />
          <Slider label="Dividend payout (share of EPS paid out)" value={payout} onChange={setPayout} min={10} max={80} step={5} format={(v) => v + "%"} />
          <Slider label="Bond coupon" value={bond} onChange={setBond} min={5} max={12} step={0.5} format={(v) => v.toFixed(1) + "%"} />
          <Slider label="Tax rate on bond interest" value={tax} onChange={setTax} min={0} max={40} step={5} format={(v) => v + "%"} />
        </ControlGrid>
      }
    >
      <Readouts cols={2}>
        <Readout label="Dividend per share" value={rs(dps, 2)} sub={`${payout}% of EPS ${rs(eps)}`} color={C.blue} />
        <Readout label="Dividend yield" value={pc(dy, 2)} sub={`DPS ÷ price`} color={C.blue} />
        <Readout label="Price ÷ dividend" value={xx(pd, 1)} sub="rupees paid per rupee of dividend" color={C.aqua} />
        <Readout label="Earnings yield" value={pc(ey, 2)} sub="EPS ÷ price" color={C.orange} />
        <Readout label="P/E ratio" value={xx(pe, 1)} sub="price ÷ EPS = 1 ÷ earnings yield" color={C.orange} />
        <Readout label="Post-tax bond return" value={pc(bondPost, 2)} sub={`${bond.toFixed(1)}% coupon after ${tax}% tax`} color={C.green} />
      </Readouts>
      <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700">
        {richer ? (
          <>
            The dividend yield of <b>{pc(dy, 2)}</b> beats the post-tax bond return of <b>{pc(bondPost, 2)}</b>. Equity pays more cash than the bond, and it can still grow. A high payout can also mean few
            places to reinvest, so check growth before calling it cheap.
          </>
        ) : (
          <>
            The dividend yield of <b>{pc(dy, 2)}</b> is below the post-tax bond return of <b>{pc(bondPost, 2)}</b>. On cash payout alone the bond wins; the share needs growth in earnings to make up the gap.
          </>
        )}
      </div>
    </Figure>
  );
}

/* --------------------------------------------------------- 2. Multiples lab */

type Co = { name: string; short: string; price: number; shares: number; eps: number; dps: number; bv: number; sales: number; ebitda: number; debt: number; cash: number; g: number };
const PEERS: Co[] = [
  { name: "Sahyadri Packaging", short: "Sahyadri", price: 400, shares: 10, eps: 20, dps: 6, bv: 250, sales: 3000, ebitda: 800, debt: 1000, cash: 200, g: 12 },
  { name: "Kaveri Board Mills", short: "Kaveri", price: 600, shares: 5, eps: 24, dps: 4.8, bv: 200, sales: 4000, ebitda: 500, debt: 500, cash: 100, g: 20 },
  { name: "Godavari Paperworks", short: "Godavari", price: 150, shares: 20, eps: 12, dps: 3, bv: 120, sales: 6000, ebitda: 900, debt: 2400, cash: 300, g: 8 },
  { name: "Tungabhadra Pulp", short: "Tungabhadra", price: 90, shares: 10, eps: 9, dps: 2.7, bv: 80, sales: 1500, ebitda: 240, debt: 400, cash: 40, g: 10 },
  { name: "Penna Labels", short: "Penna", price: 700, shares: 4, eps: 20, dps: 2, bv: 160, sales: 2000, ebitda: 300, debt: 600, cash: 100, g: 18 },
];
type MKey = "pe" | "peg" | "pb" | "eve" | "evs" | "dy";
const MKEYS: { key: MKey; label: string }[] = [
  { key: "pe", label: "P/E" },
  { key: "peg", label: "PEG" },
  { key: "pb", label: "P/B" },
  { key: "eve", label: "EV/EBITDA" },
  { key: "evs", label: "EV/Sales" },
  { key: "dy", label: "Div. yield" },
];
const evOf = (c: Co) => c.price * c.shares + c.debt - c.cash;
function mult(c: Co, k: MKey): number | null {
  switch (k) {
    case "pe":
      return c.eps > 0 ? c.price / c.eps : null;
    case "peg":
      return c.eps > 0 && c.g > 0 ? c.price / c.eps / c.g : null;
    case "pb":
      return c.price / c.bv;
    case "eve":
      return c.ebitda > 0 ? evOf(c) / c.ebitda : null;
    case "evs":
      return evOf(c) / c.sales;
    case "dy":
      return c.dps > 0 ? (c.dps / c.price) * 100 : null;
  }
}
function implied(t: Co, k: MKey, m: number): number | null {
  switch (k) {
    case "pe":
      return t.eps > 0 ? m * t.eps : null;
    case "peg":
      return t.eps > 0 && t.g > 0 ? m * t.g * t.eps : null;
    case "pb":
      return m * t.bv;
    case "eve":
      return t.ebitda > 0 ? (m * t.ebitda - t.debt + t.cash) / t.shares : null;
    case "evs":
      return (m * t.sales - t.debt + t.cash) / t.shares;
    case "dy":
      return t.dps > 0 && m > 0 ? t.dps / (m / 100) : null;
  }
}
const fm = (k: MKey, v: number | null) => (v === null ? "n/m" : k === "dy" ? v.toFixed(2) + "%" : v.toFixed(2) + "x");

export function MultiplesLab() {
  const [ti, setTi] = useState(0);
  const [k, setK] = useState<MKey>("pe");
  const [stat, setStat] = useState<"median" | "mean">("median");
  const [loss, setLoss] = useState(false);
  const base = PEERS[ti];
  const t: Co = loss ? { ...base, eps: -3, ebitda: -60, dps: 0 } : base;
  const peers = PEERS.filter((_, i) => i !== ti);
  const agg = (key: MKey, f: (a: number[]) => number) => {
    const v = peers.map((p) => mult(p, key)).filter((x): x is number => x !== null);
    return v.length ? f(v) : null;
  };
  const vals = peers.map((p) => mult(p, k)).filter((x): x is number => x !== null);
  const midM = vals.length ? (stat === "median" ? median(vals) : mean(vals)) : null;
  const impMid = midM === null ? null : implied(t, k, midM);
  const a1 = vals.length ? implied(t, k, Math.min(...vals)) : null;
  const a2 = vals.length ? implied(t, k, Math.max(...vals)) : null;
  const lo = a1 !== null && a2 !== null ? Math.min(a1, a2) : null;
  const hi = a1 !== null && a2 !== null ? Math.max(a1, a2) : null;
  const ok = impMid !== null && lo !== null && hi !== null;
  let ax = 0;
  let bx = 1;
  if (ok) {
    const all = [lo, hi, t.price, impMid];
    const mn = Math.min(...all);
    const mx = Math.max(...all);
    const pad = (mx - mn) * 0.15 + 1;
    ax = mn - pad;
    bx = mx + pad;
  }
  const meanV = midM !== null ? agg(k, mean) : null;
  const medV = midM !== null ? agg(k, median) : null;
  const gap = ok ? (impMid / t.price - 1) * 100 : 0;
  const cell = "px-2 py-1 text-right tabular-nums";
  return (
    <Figure
      title="Multiples lab: value one company from its four peers"
      caption="Pick the company to value. Its multiples are left out of the peer average. Then choose a multiple and see the price it implies."
      layout="stack"
      controls={
        <div className="grid gap-3 sm:grid-cols-2">
          <Segmented label="Company to value" options={PEERS.map((p, i) => ({ value: i, label: p.short }))} value={ti} onChange={setTi} size="sm" />
          <Segmented label="Multiple to apply" options={MKEYS.map((m) => ({ value: m.key, label: m.label }))} value={k} onChange={setK} size="sm" />
          <Segmented label="Peer typical value" options={[{ value: "median", label: "Median" }, { value: "mean", label: "Mean" }]} value={stat} onChange={setStat} size="sm" />
          <Toggle label="Make the company loss-making" checked={loss} onChange={setLoss} />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500">
              <th className="px-2 py-1 text-left font-medium">Company</th>
              <th className={cell + " font-medium"}>Price</th>
              {MKEYS.map((m) => (
                <th key={m.key} className={cell + " font-medium"} style={m.key === k ? { color: C.blue } : undefined}>
                  {m.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PEERS.map((p, i) => {
              const row = i === ti ? t : p;
              return (
                <tr key={p.name} className="border-b border-zinc-100" style={i === ti ? { backgroundColor: "#eff6ff" } : undefined}>
                  <td className="px-2 py-1 text-left">{p.name}{i === ti ? " (target)" : ""}</td>
                  <td className={cell}>{rs(row.price)}</td>
                  {MKEYS.map((m) => (
                    <td key={m.key} className={cell + (m.key === k ? " font-semibold" : "")}>
                      {fm(m.key, mult(row, m.key))}
                    </td>
                  ))}
                </tr>
              );
            })}
            {(["Peer median", "Peer mean"] as const).map((lab, r) => (
              <tr key={lab} className="border-b border-zinc-100 text-zinc-600">
                <td className="px-2 py-1 text-left italic">{lab}</td>
                <td className={cell}></td>
                {MKEYS.map((m) => (
                  <td key={m.key} className={cell + (m.key === k ? " font-semibold" : "")}>
                    {fm(m.key, agg(m.key, r === 0 ? median : mean))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!ok ? (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {MKEYS.find((m) => m.key === k)?.label} is not meaningful for {t.name} because its earnings are negative. Try EV/Sales or P/B instead, which still work for a loss-maker.
        </div>
      ) : (
        <>
          <div className="mt-3">
            <Readouts cols={4}>
              <Readout label={`Peer ${stat}`} value={fm(k, midM)} color={C.blue} />
              <Readout label="Implied price" value={rs(impMid, 1)} color={C.orange} />
              <Readout label="Market price" value={rs(t.price)} sub={`implied is ${Math.abs(gap).toFixed(1)}% ${gap >= 0 ? "above" : "below"} market`} />
              <Readout label="Peer range gives" value={`${rs(lo, 0)} – ${rs(hi, 0)}`} color={C.aqua} />
            </Readouts>
          </div>
          <div className="relative mx-1 mt-4 h-12" role="img" aria-label={`Implied price range ${lo.toFixed(0)} to ${hi.toFixed(0)}, implied ${impMid.toFixed(0)}, market ${t.price}`}>
            <div className="absolute top-5 h-2 rounded-full" style={{ left: pos(lo, ax, bx), width: `${(((hi - lo) / (bx - ax)) * 100).toFixed(2)}%`, backgroundColor: C.aqua, opacity: 0.55 }} />
            <div className="absolute top-3.5 size-5 -translate-x-1/2 rounded-full border-2 border-white" style={{ left: pos(impMid, ax, bx), backgroundColor: C.orange }} title="Implied price" />
            <div className="absolute top-1 h-10 w-0.5" style={{ left: pos(t.price, ax, bx), backgroundColor: C.ink }} />
            <div className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-zinc-700" style={{ left: pos(t.price, ax, bx) }}>
              market {rs(t.price)}
            </div>
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            Blue bar = price implied by the cheapest and dearest peer; orange dot = price at the peer {stat}. Black line = where the share trades today.
            {medV !== null && meanV !== null && Math.abs(meanV / medV - 1) > 0.08 ? ` Here the mean (${fm(k, meanV)}) and median (${fm(k, medV)}) differ a lot: one outlier is pulling the mean, so check both.` : ""}
          </p>
        </>
      )}
    </Figure>
  );
}

/* ---------------------------------------------------- 3. Enterprise value bridge */

export function EVBridge() {
  const [mc, setMc] = useState(2400);
  const [debt, setDebt] = useState(900);
  const [pref, setPref] = useState(100);
  const [mi, setMi] = useState(150);
  const [cash, setCash] = useState(300);
  const ebitda = 420;
  const ev = mc + debt + pref + mi - cash;
  const claims = mc + debt + pref + mi;
  const W = 600;
  const scale = (v: number) => Math.round((v / 9500) * W * 1000) / 1000;
  const segs = [
    { label: "Market cap", v: mc, color: C.blue },
    { label: "Debt", v: debt, color: C.orange },
    { label: "Preference shares", v: pref, color: C.violet },
    { label: "Minority interest", v: mi, color: C.yellow },
  ];
  const rects = segs.map((sg, i) => {
    const before = segs.slice(0, i).reduce((a, b) => a + b.v, 0);
    return { ...sg, x: Math.round(scale(before) * 1000) / 1000, w: Math.round(scale(sg.v) * 1000) / 1000 };
  });
  const evW = Math.max(0, scale(ev));
  const cashW = scale(Math.min(cash, claims));
  return (
    <Figure
      title="Enterprise value bridge"
      caption="Add every claim on the business, then take away the cash that could repay some of it. What is left is the price of the operating business."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Market capitalisation" value={mc} onChange={setMc} min={500} max={5000} step={50} format={(v) => crore(v)} />
          <Slider label="Debt" value={debt} onChange={setDebt} min={0} max={3000} step={50} format={(v) => crore(v)} />
          <Slider label="Preference shares" value={pref} onChange={setPref} min={0} max={500} step={50} format={(v) => crore(v)} />
          <Slider label="Minority interest" value={mi} onChange={setMi} min={0} max={800} step={50} format={(v) => crore(v)} />
          <Slider label="Cash and equivalents" value={cash} onChange={setCash} min={0} max={1500} step={50} format={(v) => crore(v)} />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 600 150" className="h-auto w-full" role="img" aria-label={`Enterprise value ${ev} crore from market cap ${mc}, debt ${debt}, preference ${pref}, minority ${mi}, less cash ${cash}`}>
        <text x="0" y="14" fontSize="12" fill={C.muted}>Everyone with a claim</text>
        {rects.map((r) => (
          <g key={r.label}>
            <rect x={r.x} y="22" width={r.w} height="34" fill={r.color}>
              <title>{`${r.label} ${r.v} crore`}</title>
            </rect>
          </g>
        ))}
        <text x="0" y="86" fontSize="12" fill={C.muted}>Enterprise value (claims minus cash)</text>
        <rect x="0" y="94" width={evW} height="34" fill={C.green}>
          <title>{`Enterprise value ${ev} crore`}</title>
        </rect>
        <rect x={evW} y="94" width={cashW} height="34" fill="none" stroke={C.red} strokeDasharray="4 3">
          <title>{`Cash taken off ${cash} crore`}</title>
        </rect>
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
        {segs.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm border border-dashed" style={{ borderColor: C.red }} />
          Cash removed
        </span>
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Total claims" value={crore(claims)} />
          <Readout label="Less cash" value={crore(cash)} color={C.red} />
          <Readout label="Enterprise value" value={crore(ev)} color={C.green} />
          <Readout label={`EV/EBITDA (EBITDA ${crore(ebitda)})`} value={xx(ev / ebitda, 2)} color={C.blue} />
        </Readouts>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        The workbook writes EV as equity + debt − cash. Preference shares and minority interest are further claims on the business, so fuller definitions add them too. Set both to zero to get the workbook version.
      </p>
    </Figure>
  );
}

/* --------------------------------------------- 4. Capital-structure neutrality */

export function LeverageNeutral() {
  const [rate, setRate] = useState(9);
  const EV = 1000;
  const EBIT = 100;
  const T = 0.25;
  const steps = [0, 10, 20, 30, 40, 50, 60];
  const rows = steps.map((d) => {
    const D = (EV * d) / 100;
    const eq = EV - D;
    const ni = (EBIT - (rate / 100) * D) * (1 - T);
    return { d, pe: eq / ni, eveb: EV / EBIT, ni };
  });
  const maxV = Math.max(...rows.map((r) => r.pe), 12);
  return (
    <Figure
      title="Same business, different funding: which ratio notices?"
      caption="One firm earns an operating profit (EBIT) of ₹ 100 crore and is worth ₹ 1,000 crore as a business. Change how much of that value is funded by debt."
      layout="stack"
      controls={<Slider label="Interest rate on the debt" value={rate} onChange={setRate} min={6} max={12} step={0.5} format={(v) => v.toFixed(1) + "%"} />}
    >
      <div className="space-y-1.5 text-xs sm:text-sm">
        <div className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-2 text-zinc-500">
          <span>Debt share</span>
          <span>
            <span className="mr-3"><span className="mr-1 inline-block size-2 rounded-full" style={{ backgroundColor: C.orange }} />P/E</span>
            <span><span className="mr-1 inline-block size-2 rounded-full" style={{ backgroundColor: C.blue }} />EV/EBIT</span>
          </span>
          <span className="text-right">P/E</span>
        </div>
        {rows.map((r) => (
          <div key={r.d} className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-2">
            <span className="tabular-nums text-zinc-700">{r.d}% debt</span>
            <span className="block">
              <span className="block h-2.5 rounded" style={{ width: `${((r.pe / maxV) * 100).toFixed(2)}%`, backgroundColor: C.orange }} />
              <span className="mt-0.5 block h-2.5 rounded" style={{ width: `${((r.eveb / maxV) * 100).toFixed(2)}%`, backgroundColor: C.blue }} />
            </span>
            <span className="text-right tabular-nums text-zinc-700">{xx(r.pe, 1)}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-zinc-500">
        EV/EBIT stays at {xx(EV / EBIT, 1)} in every row because EBIT and EV do not care who funds the firm. P/E moves with the debt because interest changes profit after tax (tax rate 25%) and the equity left shrinks. This is a toy that holds EV fixed; in
        the real market the shares of a heavily indebted firm also get a riskier discount rate.
      </p>
    </Figure>
  );
}

/* ----------------------------------------------- 5. Which multiple fits (matcher) */

type Case = { who: string; options: string[]; answer: number; why: string };
const CASES: Case[] = [
  { who: "A private bank. Nearly all its assets are loans and bonds.", options: ["EV/Sales", "P/B", "EV/Capacity", "PEG"], answer: 1, why: "Financial firms hold mostly monetary assets, so book value is close to fair value. P/B is the favourite for this sector." },
  { who: "A life insurer with a large book of policies already in force.", options: ["Price / embedded value", "EV/Sales", "NAV", "Dividend yield"], answer: 0, why: "Embedded value is the present value of the expected future cash flows from policies in force, so analysts compare price with it." },
  { who: "An NBFC with a lot of items outside its balance sheet.", options: ["EV/Capacity", "Price / adjusted book value", "EV/Sales", "EV/EBIT"], answer: 1, why: "Adjusted book value restates assets and liabilities at fair value and includes off-balance-sheet items, which suits NBFCs." },
  { who: "A shipping company whose worth is mainly the ships it owns.", options: ["EV/Sales", "PEG", "Net asset value", "Dividend yield"], answer: 2, why: "Very asset-heavy businesses (real estate, shipping, aviation) are valued on market value of assets minus liabilities: NAV." },
  { who: "An e-commerce firm that has only just broken even. Its profit is tiny.", options: ["P/E", "EV/Sales", "PEG", "P/B"], answer: 1, why: "P/E and EV/EBITDA would be absurdly high on a tiny profit, or undefined on a loss. Sales cannot be negative, so EV/Sales works, provided profits are expected." },
  { who: "A large steel plant shut for repairs, so it earns nothing today.", options: ["P/E", "Dividend yield", "EV/Capacity", "PEG"], answer: 2, why: "When financial numbers do not show the potential, an operating metric such as production capacity can be used." },
  { who: "A profitable, capital-heavy cement maker being studied by a possible buyer.", options: ["EV/EBITDA", "P/E", "Dividend yield", "P/B"], answer: 0, why: "An acquirer can change the funding, so a capital-structure-neutral ratio fits. In capital-heavy industries depreciation methods distort EBIT, so EBITDA is preferred." },
  { who: "A mature firm that pays a steady dividend, compared with a bond.", options: ["PEG", "EV/Sales", "Dividend yield", "NAV"], answer: 2, why: "Dividend yield compares the cash paid with the price, and can be set against the post-tax bond return." },
  { who: "Two firms with the same P/E but very different growth.", options: ["P/B", "PEG", "EV/Sales", "NAV"], answer: 1, why: "PEG divides P/E by the growth rate, so the faster grower is not unfairly marked as expensive." },
];

export function MultipleMatcher() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => CASES.map(() => null));
  const c = CASES[idx];
  const sel = picked[idx];
  const score = picked.reduce<number>((s, p, i) => s + (p === CASES[i].answer ? 1 : 0), 0);
  const done = picked.filter((p) => p !== null).length;
  return (
    <Figure
      title="Match the company to its multiple"
      caption={`Case ${idx + 1} of ${CASES.length}. Choose the multiple an analyst would reach for first.`}
      layout="stack"
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>Previous</Button>
          <Button variant="primary" size="sm" onClick={() => setIdx((i) => Math.min(CASES.length - 1, i + 1))} disabled={idx === CASES.length - 1}>Next case</Button>
          <Button variant="ghost" size="sm" onClick={() => { setPicked(CASES.map(() => null)); setIdx(0); }}>Start over</Button>
          <span className="ml-auto text-sm text-zinc-600">Score {score} / {done} answered</span>
        </div>
      }
    >
      <p className="text-base font-medium text-zinc-800">{c.who}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {c.options.map((o, i) => {
          const chosen = sel === i;
          const right = sel !== null && i === c.answer;
          const wrong = chosen && i !== c.answer;
          return (
            <button
              key={o}
              type="button"
              disabled={sel !== null}
              onClick={() => setPicked((p) => p.map((v, j) => (j === idx ? i : v)))}
              className="rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors"
              style={{
                borderColor: right ? C.green : wrong ? C.red : "#e4e4e7",
                backgroundColor: right ? "#ecfdf5" : wrong ? "#fef2f2" : "#ffffff",
              }}
            >
              {o}
            </button>
          );
        })}
      </div>
      {sel !== null && (
        <p className="mt-3 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700">
          <b>{sel === c.answer ? "Right. " : `Not quite: the best fit is ${c.options[c.answer]}. `}</b>
          {c.why}
        </p>
      )}
    </Figure>
  );
}

/* ----------------------------------------------- 6. Trading vs transaction multiple */

export function DealPremium() {
  const [prem, setPrem] = useState(30);
  const [syn, setSyn] = useState(600);
  const ebitda = 500;
  const netDebt = 1000;
  const shares = 10;
  const price = 320;
  const mcap = price * shares;
  const tradEV = mcap + netDebt;
  const tradM = tradEV / ebitda;
  const dealPrice = price * (1 + prem / 100);
  const dealEq = dealPrice * shares;
  const dealEV = dealEq + netDebt;
  const dealM = dealEV / ebitda;
  const paid = dealEq - mcap;
  const created = syn - paid;
  // another, similar firm valued with each multiple
  const oE = 300;
  const oND = 600;
  const oS = 5;
  const vTrad = (tradM * oE - oND) / oS;
  const vDeal = (dealM * oE - oND) / oS;
  const maxV = Math.max(vTrad, vDeal, 1);
  return (
    <Figure
      title="Trading multiple vs transaction multiple"
      caption="Kaveri Board Mills trades at ₹ 320. A bidder offers a premium to get control. Watch the EV/EBITDA the deal implies, then use it to value a look-alike."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Premium offered over market price" value={prem} onChange={setPrem} min={0} max={60} step={5} format={(v) => v + "%"} />
          <Slider label="Value of synergies the buyer expects" value={syn} onChange={setSyn} min={0} max={1500} step={50} format={(v) => crore(v)} />
        </ControlGrid>
      }
    >
      <Readouts cols={2}>
        <Readout label="Trading EV/EBITDA" value={xx(tradM, 2)} sub={`EV ${crore(tradEV)} at ${rs(price)} a share`} color={C.blue} />
        <Readout label="Transaction EV/EBITDA" value={xx(dealM, 2)} sub={`EV ${crore(dealEV)} at ${rs(dealPrice, 1)} a share`} color={C.orange} />
        <Readout label="Premium paid to sellers" value={crore(paid)} color={C.violet} />
        <Readout label="Buyer gain after premium" value={crore(created)} sub={created >= 0 ? "synergies cover the premium" : "buyer overpays"} color={created >= 0 ? C.green : C.red} />
      </Readouts>
      <div className="mt-4 text-sm text-zinc-700">
        <div className="mb-1 font-medium">Value per share of a similar firm (EBITDA {crore(oE)}, net debt {crore(oND)}, {oS} crore shares)</div>
        {[
          { label: "using the trading multiple", v: vTrad, color: C.blue },
          { label: "using the transaction multiple", v: vDeal, color: C.orange },
        ].map((r) => (
          <div key={r.label} className="mb-1.5 grid grid-cols-[minmax(0,9.5rem)_1fr_4.5rem] items-center gap-2 text-xs sm:text-sm">
            <span className="text-zinc-600">{r.label}</span>
            <span className="block h-3 rounded" style={{ width: `${((r.v / maxV) * 100).toFixed(2)}%`, backgroundColor: r.color }} />
            <span className="text-right tabular-nums">{rs(r.v, 1)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        The chapter calls transaction multiples more authentic, because a real buyer put real money behind that price. The catch (standard practice, not in the chapter): the price includes a premium for control, so it is a generous end of the range.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 7. SOTP */

const PARTS = [
  { name: "Consumer brands", basis: "EBITDA", metric: 400, unit: "EV/EBITDA", def: 14, min: 8, max: 20, step: 0.5, color: C.blue },
  { name: "Hotels", basis: "EBITDA", metric: 150, unit: "EV/EBITDA", def: 10, min: 6, max: 16, step: 0.5, color: C.orange },
  { name: "Paperboard", basis: "EBITDA", metric: 300, unit: "EV/EBITDA", def: 6, min: 3, max: 10, step: 0.5, color: C.aqua },
  { name: "Agri trading", basis: "sales", metric: 1500, unit: "EV/Sales", def: 0.8, min: 0.2, max: 1.5, step: 0.05, color: C.green },
  { name: "Digital arm", basis: "GMV (gross value of goods sold)", metric: 2000, unit: "EV/GMV", def: 0.5, min: 0.1, max: 1, step: 0.05, color: C.magenta },
];

export function SOTPBuilder() {
  const [m, setM] = useState<number[]>(() => PARTS.map((p) => p.def));
  const [disc, setDisc] = useState(0);
  const debt = 2400;
  const cash = 500;
  const shares = 20;
  const mktPrice = 400;
  const vals = PARTS.map((p, i) => p.metric * m[i]);
  const total = vals.reduce((a, b) => a + b, 0);
  const eq0 = total - debt + cash;
  const eq = eq0 * (1 - disc / 100);
  const perShare = eq / shares;
  const rects = PARTS.map((p, i) => {
    const before = vals.slice(0, i).reduce((a, b) => a + b, 0);
    return { x: Math.round((before / total) * 600 * 1000) / 1000, w: Math.round((vals[i] / total) * 600 * 1000) / 1000, p, v: vals[i] };
  });
  return (
    <Figure
      title="Sum of the parts: Malabar Diversified Ltd"
      caption="Each business gets its own multiple. Move the multiples and see the total equity value and the price per share."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          {PARTS.map((p, i) => (
            <Slider
              key={p.name}
              label={`${p.name} (${p.unit})`}
              value={m[i]}
              onChange={(v) => setM((prev) => prev.map((q, j) => (j === i ? v : q)))}
              min={p.min}
              max={p.max}
              step={p.step}
              format={(v) => v.toFixed(2) + "x"}
            />
          ))}
          <Slider label="Holding-company discount" value={disc} onChange={setDisc} min={0} max={30} step={5} format={(v) => v + "%"} hint="Optional extra, not in the workbook" />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 600 50" className="h-auto w-full" role="img" aria-label={`Sum of parts enterprise value ${total.toFixed(0)} crore`}>
        {rects.map((r) => (
          <rect key={r.p.name} x={r.x} y="8" width={r.w} height="34" fill={r.p.color}>
            <title>{`${r.p.name} ${r.v.toFixed(0)} crore`}</title>
          </rect>
        ))}
      </svg>
      <div className="mt-1 grid gap-x-4 gap-y-1 text-xs text-zinc-600 sm:grid-cols-2">
        {PARTS.map((p, i) => (
          <span key={p.name} className="flex items-center gap-1.5">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: p.color }} />
            <span className="min-w-0 truncate">{p.name}: {num(p.metric)} {p.basis.split(" ")[0]} × {m[i].toFixed(2)} = <b>{crore(vals[i])}</b></span>
          </span>
        ))}
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Sum of parts (EV)" value={crore(total)} color={C.blue} />
          <Readout label="Less debt, plus cash" value={crore(cash - debt)} sub={`debt ${num(debt)}, cash ${num(cash)}`} color={C.red} />
          <Readout label="Equity value" value={crore(eq)} color={C.green} />
          <Readout label="Value per share" value={rs(perShare, 1)} sub={`market price ${rs(mktPrice)} · ${shares} cr shares`} color={C.orange} />
        </Readouts>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        The method is plain addition: value every business as if it stood alone, add them, take off the debt the group carries and add its cash. The digital arm shows how a new-age business is often priced on an operating measure (here gross merchandise value).
      </p>
    </Figure>
  );
}

/* ----------------------------------------------------------- 8. Football field */

export function FootballField() {
  const [spread, setSpread] = useState(15);
  const [price, setPrice] = useState(340);
  const eps = 20;
  const bv = 250;
  const ebitda = 800;
  const nd = 800;
  const shares = 10;
  const dcf = 380;
  const s = spread / 100;
  const rows = [
    { name: "P/E (18x on EPS)", lo: 18 * (1 - s) * eps, hi: 18 * (1 + s) * eps, mid: 18 * eps, color: C.blue },
    { name: "EV/EBITDA (6x)", lo: (6 * (1 - s) * ebitda - nd) / shares, hi: (6 * (1 + s) * ebitda - nd) / shares, mid: (6 * ebitda - nd) / shares, color: C.orange },
    { name: "P/B (1.5x)", lo: 1.5 * (1 - s) * bv, hi: 1.5 * (1 + s) * bv, mid: 1.5 * bv, color: C.aqua },
    { name: "DCF (more sensitive)", lo: dcf * (1 - 1.5 * s), hi: dcf * (1 + 1.5 * s), mid: dcf, color: C.violet },
  ];
  const D0 = 150;
  const D1 = 650;
  const px = (v: number) => Math.round((140 + ((Math.min(D1, Math.max(D0, v)) - D0) / (D1 - D0)) * 460) * 1000) / 1000;
  const oLo = Math.max(...rows.map((r) => r.lo));
  const oHi = Math.min(...rows.map((r) => r.hi));
  const overlap = oLo <= oHi;
  const minLo = Math.min(...rows.map((r) => r.lo));
  const maxHi = Math.max(...rows.map((r) => r.hi));
  const mids = rows.map((r) => r.mid);
  return (
    <Figure
      title="Football field: value ranges from different methods"
      caption="Each bar is the share value a method gives when its main input wobbles by the chosen amount. Widen the wobble and see how little the answer is pinned down."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Input wobble (multiple or assumption ±)" value={spread} onChange={setSpread} min={0} max={40} step={5} format={(v) => "±" + v + "%"} />
          <Slider label="Current market price" value={price} onChange={setPrice} min={200} max={600} step={10} format={(v) => rs(v)} />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 640 220" className="h-auto w-full" role="img" aria-label="Football field chart of share value ranges by method">
        {overlap && <rect x={px(oLo)} y="8" width={Math.max(0, Math.round((px(oHi) - px(oLo)) * 1000) / 1000)} height="160" fill={C.green} opacity="0.12" />}
        {[200, 300, 400, 500, 600].map((v) => (
          <g key={v}>
            <line x1={px(v)} x2={px(v)} y1="8" y2="168" stroke={C.grid} />
            <text x={px(v)} y="186" fontSize="11" textAnchor="middle" fill={C.muted}>{rs(v)}</text>
          </g>
        ))}
        {rows.map((r, i) => (
          <g key={r.name}>
            <text x="0" y={32 + i * 40} fontSize="11.5" fill={C.text}>{r.name}</text>
            <rect x={px(r.lo)} y={18 + i * 40} width={Math.max(2, Math.round((px(r.hi) - px(r.lo)) * 1000) / 1000)} height="22" rx="3" fill={r.color} opacity="0.85">
              <title>{`${r.name}: ${r.lo.toFixed(0)} to ${r.hi.toFixed(0)}`}</title>
            </rect>
            <line x1={px(r.mid)} x2={px(r.mid)} y1={16 + i * 40} y2={42 + i * 40} stroke="#fff" strokeWidth="2" />
          </g>
        ))}
        <line x1={px(price)} x2={px(price)} y1="4" y2="170" stroke={C.ink} strokeDasharray="5 3" strokeWidth="1.5" />
        <text x={px(price)} y="200" fontSize="11" fontWeight="600" textAnchor="middle" fill={C.ink}>{`market ${rs(price)}`}</text>
      </svg>
      <div className="mt-2">
        <Readouts cols={3}>
          <Readout label="All methods agree on" value={overlap ? `${rs(oLo, 0)} – ${rs(oHi, 0)}` : "no common range"} sub={overlap ? "green band" : "ranges do not all overlap"} color={C.green} />
          <Readout label="Spread of best guesses" value={rs(Math.max(...mids) - Math.min(...mids), 0)} sub="highest minus lowest midpoint" color={C.blue} />
          <Readout label="Full spread of bars" value={`${rs(minLo, 0)} – ${rs(maxHi, 0)}`} color={C.orange} />
        </Readouts>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        Fictional Sahyadri Packaging: EPS ₹ 20, book value ₹ 250 a share, EBITDA ₹ 800 crore, net debt ₹ 800 crore, 10 crore shares. With no wobble the methods already disagree; with a big wobble they stop saying anything. A precise-looking model is
        not a precise value.
      </p>
    </Figure>
  );
}

/* ================================================================== DRILL */

type Fact = { q: string; a: string; w: string[]; e: string };
const FACTS: Fact[] = [
  { q: "What is the dividend yield?", a: "Dividend per share divided by the current price", w: ["Current price divided by dividend per share", "Earnings per share divided by the current price", "Dividend per share divided by EPS", "Dividend per share multiplied by the price"], e: "Yield = DPS ÷ price. Its reciprocal is the price-to-dividend ratio." },
  { q: "The earnings yield is the reciprocal of which ratio?", a: "The price-to-earnings ratio", w: ["The price-to-book ratio", "The dividend payout ratio", "The PEG ratio", "The EV/EBITDA ratio"], e: "Earnings yield = EPS ÷ price, and P/E = price ÷ EPS, so they are inverses." },
  { q: "The PEG ratio is the P/E ratio divided by which number?", a: "The expected earnings growth rate", w: ["The dividend yield", "The debt-to-equity ratio", "The return on equity", "The book value per share"], e: "PEG = (price ÷ EPS) ÷ growth rate. It removes the need to guess a premium for growth." },
  { q: "As a rough rule of thumb, what does a PEG below 1 suggest?", a: "The share may be undervalued for its growth", w: ["The share is certainly overvalued", "The company is making a loss", "The company has no growth", "The share is always fairly priced", "The company pays no dividend"], e: "Peter Lynch's rule of thumb: PEG under 1 may be undervalued. It is only a guide, and the growth must last." },
  { q: "Why is EV/EBITDA preferred when an acquirer values a company?", a: "It is neutral to the capital structure", w: ["It ignores the cost of the business's assets", "It always gives a lower value", "It is based on dividends paid", "It uses the book value of equity", "It cannot be affected by growth"], e: "A controlling buyer can change how the firm is funded, so a ratio that does not depend on funding fits better than P/E." },
  { q: "In a capital-intensive industry which is preferred, EV/EBIT or EV/EBITDA, and why?", a: "EV/EBITDA, because depreciation methods and old asset costs distort EBIT", w: ["EV/EBIT, because depreciation is a real cost to ignore", "EV/EBIT, because EBITDA can be negative", "EV/EBITDA, because it includes interest", "Neither, only P/E can be used", "EV/EBIT, because it ignores asset costs"], e: "In heavy industries depreciation depends on historical cost and the method chosen, so EBITDA is cleaner." },
  { q: "Which multiple can still be used when a company has just turned from loss to a tiny profit?", a: "EV/Sales", w: ["P/E", "EV/EBITDA", "PEG", "Dividend yield"], e: "The profit multiples become meaningless or too high; sales cannot be negative. This works only if the firm is expected to turn profitable and stay so." },
  { q: "A company is loss-making and no turnaround is in sight. How does the chapter say to value it?", a: "At liquidation value, because going-concern is doubtful", w: ["At a high EV/Sales multiple", "At the sector P/E", "At twice its book value", "At its dividend yield", "At the PEG ratio"], e: "If it cannot become profitable, EV/Sales is not suitable and the firm is valued at what its assets would fetch." },
  { q: "For which sector is price-to-book most preferred?", a: "Financial companies", w: ["Software and technology firms", "Capital-intensive manufacturers", "Service businesses with human capital", "Start-ups with no assets"], e: "Their assets are mainly monetary, so book value is close to fair value." },
  { q: "Why is P/B a poor guide for technology and service firms?", a: "Their key assets, such as people and self-built IP, are not on the balance sheet", w: ["They hold too much cash", "They always have negative equity", "They have no shares in issue", "Their book value is overstated by revaluation"], e: "Human capital and internally created intellectual property do not appear as balance-sheet assets." },
  { q: "The net asset value approach is used mainly for which businesses?", a: "Very asset-oriented ones such as real estate, shipping and aviation", w: ["Software firms", "Fast-moving consumer goods", "Life insurers", "Asset-light consultancies"], e: "NAV = market value of assets minus liabilities, used where assets are the business." },
  { q: "Price / embedded value is used specially for which business?", a: "Life insurance", w: ["Commercial banking", "Shipping", "Retail chains", "Power generation"], e: "Embedded value is the present value of expected (probability-adjusted) net cash flows from policies in force." },
  { q: "Price / adjusted book value is mentioned for valuing which type of company?", a: "NBFCs", w: ["Airlines", "Software exporters", "Steel makers", "Hotels"], e: "Adjusted book value uses fair values and includes off-balance-sheet items." },
  { q: "What is EV/Capacity used for?", a: "Valuing firms whose financial numbers do not show their potential, such as an idle plant", w: ["Valuing banks on their loan book", "Valuing mature dividend payers", "Comparing growth with P/E", "Valuing firms by their dividends"], e: "An operating measure like production capacity replaces financial metrics in special situations." },
  { q: "Trading multiples come from where?", a: "Prices at which similar companies trade on the stock market", w: ["Recent acquisitions of similar companies", "The company's own past dividends", "The company's balance sheet only", "Government valuation tables"], e: "Transaction multiples come from recent deals; trading multiples from market prices." },
  { q: "According to the chapter, which comparison is relatively more authentic?", a: "Transaction multiples, as they reflect a willingness to buy the asset at that value", w: ["Trading multiples, as they change daily", "Dividend yields of the market", "Book values of peers", "Multiples from two years ago"], e: "A deal shows real buyers paying a real price, unlike a market quote." },
  { q: "An industry has a few giant outliers with very high multiples. What should an analyst do?", a: "Check both the mean and the median multiple", w: ["Use the mean only", "Use the highest multiple", "Ignore peers altogether", "Use the lowest multiple only"], e: "Outliers pull the mean up while most firms stay near the median." },
  { q: "How is a conglomerate valued under sum-of-the-parts?", a: "Value each business on its own, then add the values", w: ["Apply one P/E to group profit", "Use only the largest business", "Average the multiples of all parts and apply it to sales", "Use the market capitalisation of the group"], e: "Each vertical is treated as an independent business and the values are simply summed." },
  { q: "What does the chapter say about valuing new-age firms on users, footfall or eyeballs?", a: "Such measures must eventually turn into profits for owners", w: ["They are more reliable than earnings", "They never fail to hold their value", "They replace the need for any profit", "They are required by SEBI"], e: "Without a visible path to profit, such valuations last only while the story and the next buyer exist." },
  { q: "What is the chapter's conclusion on the objectivity of valuation?", a: "It is subjective; complex models give a false impression of precision", w: ["It is fully objective if a model is used", "It is objective once the inputs are audited", "It never changes with time", "It is precise to the nearest rupee"], e: "Inputs lack generally accepted standards, and value changes as circumstances change." },
  { q: "What is true of EV for a private owner buying a whole business?", a: "EV, not market capitalisation, is the true value of the firm", w: ["Market capitalisation is the true value", "Book value is the true value", "Dividend yield is the true value", "Only the PEG is relevant"], e: "A buyer takes over the debt and gets the cash, so the whole claim on the business matters." },
  { q: "The chapter advises focusing on ROE rather than EPS because:", a: "EPS ignores the earnings the company retains", w: ["ROE ignores profits", "EPS includes debt", "ROE is always higher", "EPS is calculated on sales"], e: "ROE relates profit to the equity (including retained earnings) employed." },
  { q: "A wide gap between ROE and ROCE should:", a: "Trigger an investigation, since high leverage can flatter ROE", w: ["Be ignored as normal", "Prove that the firm is cheap", "Prove that the firm is expensive", "Be explained by the dividend yield"], e: "ROCE shows the return on all capital; ROE can be inflated by borrowing." },
  { q: "Relative valuation mainly tells the analyst:", a: "Whether a share looks cheap or expensive compared with peers", w: ["The exact intrinsic value of the business", "The future cash flows", "The cost of equity", "The correct discount rate"], e: "It compares what you pay with what you get; it is not an absolute value." },
  { q: "What are the fundamentals used to judge whether a low multiple is a bargain or a warning called?", a: "Companion variables", w: ["Control variables", "Residual variables", "Dummy variables", "Sensitivity factors"], e: "For example, P/E is read together with growth or ROE." },
];

function factQ(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f.a, f.w);
  return { prompt: f.q, options, answer, solution: f.e };
}

const CO = ["Sahyadri Packaging", "Kaveri Board Mills", "Godavari Paperworks", "Tungabhadra Pulp", "Penna Labels", "Malabar Textiles", "Nilgiri Tea Estates", "Vaigai Auto Parts"];

function numQ(rng: Rng, prompt: ReactNode, correct: number, wrong: number[], show: (n: number) => string, solution: ReactNode, shortcut?: ReactNode): DrillQuestion {
  const { options, answer } = choices(rng, correct, wrong);
  return { prompt, options: options.map((o) => show(o)), answer, solution, shortcut };
}

function peQ(rng: Rng): DrillQuestion {
  const co = pick(rng, CO);
  const m = pick(rng, [10, 12, 15, 16, 18, 20, 24, 25]);
  const e = pick(rng, [10, 12, 15, 20, 25, 30, 40]);
  const p = pick(rng, [10, 20, 25, 50]);
  const fairPE = (m * (100 + p)) / 100;
  const price = Math.round(fairPE * e * 100) / 100;
  return numQ(
    rng,
    `Peers in the industry trade at an average P/E of ${m}x. An analyst thinks ${co} deserves a ${p}% premium to peers for its lower risk. Its EPS is ₹ ${e}. What is the fair price?`,
    price,
    [m * e, (m * e * (100 - p)) / 100, e * (m + p), (m * e * p) / 100],
    (n) => "₹ " + clean(n),
    `Fair P/E = ${m} × ${100 + p}/100 = ${clean(fairPE)}x. Price = ${clean(fairPE)} × ${e} = ₹ ${clean(price)}.`,
    "Excel: =" + m + "*(1+" + p / 100 + ")*" + e,
  );
}

function pegQ(rng: Rng): DrillQuestion {
  const co = pick(rng, CO);
  let pe = 15;
  let g = 10;
  for (let i = 0; i < 40; i++) {
    pe = pick(rng, [10, 12, 15, 20, 24, 25, 30]);
    g = pick(rng, [10, 12, 15, 20, 25, 30]);
    if ((pe * 100) % g === 0) break;
  }
  const e = pick(rng, [8, 10, 12, 15, 20]);
  const price = pe * e;
  const peg = pe / g;
  return numQ(
    rng,
    `${co} trades at ₹ ${price} with EPS of ₹ ${e}. Earnings are expected to grow ${g}% a year. What is its PEG ratio?`,
    peg,
    [pe, g / pe, (pe * g) / 100, (100 * pe) / g],
    (n) => n.toFixed(2) + "x",
    `P/E = ${price} ÷ ${e} = ${pe}x. PEG = ${pe} ÷ ${g} = ${peg.toFixed(2)}x. ${peg < 1 ? "Below 1: may be undervalued for its growth." : "At or above 1: not clearly cheap for its growth."}`,
    "Use the growth rate as a whole number (12, not 0.12).",
  );
}

function evQ(rng: Rng): DrillQuestion {
  const co = pick(rng, CO);
  const s = pick(rng, [5, 10, 20, 25, 40]);
  const p = ri(rng, 4, 40) * 10;
  const D = ri(rng, 2, 20) * 50;
  const c = ri(rng, 1, 8) * 25;
  const mc = p * s;
  const ev = mc + D - c;
  return numQ(
    rng,
    `${co} has ${s} crore shares at ₹ ${p}. Debt is ₹ ${num(D)} crore and cash is ₹ ${num(c)} crore. What is its enterprise value (₹ crore)?`,
    ev,
    [mc + D + c, mc - D + c, mc + D, mc - D - c],
    (n) => num(n),
    `Market cap = ${s} × ${p} = ${num(mc)}. EV = ${num(mc)} + ${num(D)} − ${num(c)} = ${num(ev)} crore.`,
    "Excel: =" + s + "*" + p + "+" + D + "-" + c,
  );
}

function evEbitdaQ(rng: Rng): DrillQuestion {
  const co = pick(rng, CO);
  let E = 400;
  let m = 8;
  let D = 400;
  let c = 100;
  for (let i = 0; i < 40; i++) {
    E = ri(rng, 2, 18) * 50;
    m = ri(rng, 5, 12);
    D = ri(rng, 2, 16) * 50;
    c = ri(rng, 1, 8) * 25;
    if (m * E - D + c > 0) break;
  }
  const ev = m * E;
  const eq = ev - D + c;
  return numQ(
    rng,
    `An analyst thinks ${co} deserves ${m}x EV/EBITDA. Its EBITDA is ₹ ${num(E)} crore, debt ₹ ${num(D)} crore and cash ₹ ${num(c)} crore. What is the value of its equity (₹ crore)?`,
    eq,
    [ev, ev - D, ev + D - c, ev - D - c],
    (n) => num(n),
    `EV = ${m} × ${num(E)} = ${num(ev)}. Equity = EV − debt + cash = ${num(ev)} − ${num(D)} + ${num(c)} = ${num(eq)} crore.`,
    "From EV go back to equity: subtract debt, add cash.",
  );
}

function pbQ(rng: Rng): DrillQuestion {
  const co = pick(rng, ["Vaigai Finance", "Nilgiri Bank", "Cauvery Finserv", "Palar Credit"]);
  const b = pick(rng, [40, 50, 80, 100, 120, 160, 200]);
  const r = pick(rng, [0.8, 1.2, 1.5, 2, 2.5, 3]);
  const s = pick(rng, [5, 10, 20, 25]);
  const eq = b * s;
  const price = Math.round(b * r * 100) / 100;
  return numQ(
    rng,
    `${co} has total equity of ₹ ${num(eq)} crore and ${s} crore shares. The share price is ₹ ${clean(price)}. What is its price-to-book ratio?`,
    r,
    [1 / r, price / 10, r * 2, r + 1],
    (n) => n.toFixed(2) + "x",
    `Book value per share = ${num(eq)} ÷ ${s} = ₹ ${b}. P/B = ${clean(price)} ÷ ${b} = ${r.toFixed(2)}x.`,
    "Excel: =price/(equity/shares)",
  );
}

function sotpQ(rng: Rng): DrillQuestion {
  const names = ["Cement", "Hotels", "Power"];
  let es: number[] = [];
  let ms: number[] = [];
  let D = 500;
  let s = 10;
  let tot = 0;
  for (let i = 0; i < 40; i++) {
    es = names.map(() => ri(rng, 2, 12) * 50);
    ms = names.map(() => ri(rng, 5, 14));
    D = ri(rng, 1, 10) * 100;
    s = pick(rng, [5, 10, 25, 50]);
    tot = es.reduce((a, e, j) => a + e * ms[j], 0);
    if (tot - D > 0) break;
  }
  const eq = tot - D;
  const per = eq / s;
  const last = es[2] * ms[2];
  return {
    prompt: (
      <>
        Sundaram Group has three businesses, valued on EV/EBITDA: {names.map((n, j) => `${n} (EBITDA ₹ ${num(es[j])} cr, ${ms[j]}x)`).join("; ")}. Group debt is ₹ {num(D)} crore, no cash, and there are {s} crore shares. What is the value per share by
        sum-of-the-parts?
      </>
    ),
    ...(() => {
      const { options, answer } = choices(rng, per, [tot / s, (tot + D) / s, eq, (tot - last - D) / s]);
      return { options: options.map((o) => "₹ " + clean(o)), answer };
    })(),
    solution: `Parts: ${names.map((n, j) => `${n} ${es[j]} × ${ms[j]} = ${num(es[j] * ms[j])}`).join(", ")}. Sum = ${num(tot)}. Less debt ${num(D)} = ${num(eq)} crore equity. ÷ ${s} = ₹ ${clean(per)}.`,
    shortcut: "Add the parts first, take off group debt once, divide by shares last.",
  };
}

function evCeQ(rng: Rng): DrillQuestion {
  let R = 45;
  let k = 20;
  for (let i = 0; i < 60; i++) {
    R = pick(rng, [30, 36, 40, 45, 48, 60]);
    k = pick(rng, [10, 12, 15, 20, 24, 25]);
    if ((R * 100) % k === 0) break;
  }
  const CE = ri(rng, 2, 20) * 100;
  const ratio = R / k;
  const maxEV = CE * ratio;
  return numQ(
    rng,
    `A business earns a ROCE of ${R}% on capital employed of ₹ ${num(CE)} crore. An investor wants at least ${k}% return on the enterprise value paid. What is the highest EV (₹ crore) they should pay?`,
    maxEV,
    [(CE * R) / 100, (CE * k) / R, (CE * (R - k)) / 100],
    (n) => num(n),
    `Return on EV = ROCE ÷ (EV ÷ capital employed). For ${k}%: EV/CE = ${R} ÷ ${k} = ${clean(ratio)}x. Maximum EV = ${clean(ratio)} × ${num(CE)} = ${num(maxEV)} crore.`,
    "Max EV/CE = ROCE ÷ required return.",
  );
}

function yieldQ(rng: Rng): DrillQuestion {
  const co = pick(rng, CO);
  const earn = rng() < 0.5;
  const e = pick(rng, [10, 12, 15, 20, 24, 25, 30]);
  const k = pick(rng, [8, 10, 12.5, 16, 20, 25]);
  const price = e * k;
  const y = 100 / k;
  const label = earn ? "EPS" : "dividend per share";
  const { options, answer } = choices(rng, clean(y) + "%", [k + "%", clean(y / 100) + "%", clean(y * 2) + "%", clean(y / 2) + "%"]);
  return {
    prompt: `${co} trades at ₹ ${clean(price)} and its ${label} is ₹ ${e}. What is its ${earn ? "earnings" : "dividend"} yield?`,
    options,
    answer,
    solution: `${earn ? "Earnings" : "Dividend"} yield = ${e} ÷ ${clean(price)} = ${clean(y)}%. (The reciprocal, ${k}x, is the ${earn ? "P/E ratio" : "price-to-dividend ratio"}.)`,
    shortcut: "Yield % = 100 ÷ the multiple.",
  };
}

function caseLet(rng: Rng, force?: number): DrillQuestion {
  return { ...caseLetPart(rng, force), caselet: true };
}

function caseLetPart(rng: Rng, force?: number): DrillQuestion {
  const co = pick(rng, CO);
  const s = pick(rng, [10, 20, 25, 40]);
  const e = pick(rng, [6, 8, 10, 12, 15, 20]);
  let pe = 15;
  let g = 10;
  for (let i = 0; i < 60; i++) {
    pe = pick(rng, [10, 12, 15, 16, 20, 24, 25]);
    g = pick(rng, [10, 12, 15, 20, 25]);
    if ((pe * 100) % g === 0) break;
  }
  const p = e * pe;
  const mc = p * s;
  const D = ri(rng, 2, 12) * 50;
  const c = ri(rng, 1, 6) * 50;
  const ev = mc + D - c;
  let E = 500;
  for (let i = 0; i < 60; i++) {
    E = pick(rng, [200, 250, 400, 500, 600, 800, 1000]);
    if ((ev * 100) % E === 0 && ev / E > 2) break;
  }
  const peerPE = pe + pick(rng, [-4, -2, 2, 4]);
  const v = force ?? ri(rng, 0, 3);
  const data = (
    <span className="block rounded-lg bg-zinc-50 p-3 text-sm">
      <b>{co}</b>: share price ₹ {p}; shares {s} crore; EPS ₹ {e}; expected EPS growth {g}% a year; EBITDA ₹ {num(E)} crore; debt ₹ {num(D)} crore; cash ₹ {num(c)} crore. Peer average P/E {peerPE}x.
    </span>
  );
  let q: string;
  let correct: number;
  let wrong: number[];
  let show: (n: number) => string = (n) => clean(n);
  let sol: string;
  if (v === 0) {
    q = "What is the enterprise value (₹ crore)?";
    correct = ev;
    wrong = [mc + D + c, mc, mc - D + c];
    show = (n) => num(n);
    sol = `Market cap = ${p} × ${s} = ${num(mc)}. EV = ${num(mc)} + ${num(D)} − ${num(c)} = ${num(ev)} crore.`;
  } else if (v === 1) {
    q = "What is the PEG ratio?";
    correct = pe / g;
    wrong = [pe, g / pe, (100 * pe) / g];
    show = (n) => n.toFixed(2) + "x";
    sol = `P/E = ${p} ÷ ${e} = ${pe}x. PEG = ${pe} ÷ ${g} = ${(pe / g).toFixed(2)}x.`;
  } else if (v === 2) {
    q = "What is the EV/EBITDA multiple?";
    correct = ev / E;
    wrong = [mc / E, (mc + D + c) / E, (ev / E) * 2];
    show = (n) => n.toFixed(2) + "x";
    sol = `EV = ${num(mc)} + ${num(D)} − ${num(c)} = ${num(ev)}. EV/EBITDA = ${num(ev)} ÷ ${num(E)} = ${(ev / E).toFixed(2)}x.`;
  } else {
    q = "What price does the peer-average P/E imply for the share (₹)?";
    correct = peerPE * e;
    wrong = [pe * e, peerPE * e * 1.1, e / peerPE, peerPE * g];
    show = (n) => "₹ " + clean(n);
    sol = `Implied price = peer P/E × EPS = ${peerPE} × ${e} = ₹ ${peerPE * e}. (Current price ₹ ${p}, P/E ${pe}x.)`;
  }
  const { options, answer } = choices(rng, correct, wrong);
  return {
    prompt: (
      <>
        Case-let: read the data, then answer.
        {data}
        <span className="mt-2 block font-medium">{q}</span>
      </>
    ),
    options: options.map((o) => show(o)),
    answer,
    solution: sol,
  };
}

const GENS = [factQ, factQ, factQ, factQ, peQ, pegQ, evQ, evEbitdaQ, pbQ, sotpQ, evCeQ, yieldQ, caseLet, caseLet];

export function genNism(rng: Rng): DrillQuestion {
  return pick(rng, GENS)(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseLet(mulberry32(seed), k));
}
