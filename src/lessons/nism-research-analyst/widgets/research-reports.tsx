"use client";

import { useState, type ReactNode } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C, mix } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

const rs = (v: number) => `₹ ${v.toLocaleString("en-IN")}`;
const r1 = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
const r2 = (v: number) => Math.round(v * 100) / 100;

// Illustrative house policy (the chapter gives this as an example of a convention; houses differ).
type Rating = "Buy" | "Hold" | "Sell";
function ratingFor(returnPct: number): Rating {
  const v = Math.round(returnPct * 10000) / 10000;
  if (v > 10) return "Buy";
  if (v >= -10) return "Hold";
  return "Sell";
}
const RATING_COLOR: Record<Rating, string> = { Buy: C.green, Hold: C.yellow, Sell: C.red };

/* ------------------------------------------------------------------ */
/* Figure 1: anatomy of a report                                       */
/* ------------------------------------------------------------------ */

const FY26 = { revenue: 2400, ebitda: 336, pat: 150, shares: 6 };
const FY27 = { revenue: 2640, ebitda: 396, pat: 168, shares: 6 };
const FY28 = { revenue: 2900, ebitda: 464, pat: 186, shares: 6 };
const PRICE = 420;
const MULT = 18;
const TARGET = (FY27.pat / FY27.shares) * MULT; // 28 x 18 = 504
const UPSIDE = (TARGET / PRICE - 1) * 100; // 20

type Part = { id: string; label: string; tag: string; mock: string; source: string; good: string[] };
const PARTS: Part[] = [
  {
    id: "rating",
    label: "Rating and target",
    tag: "View, built on numbers",
    mock: `BUY · price ${rs(PRICE)} · target ${rs(TARGET)} · 12 months · upside ${Math.round(UPSIDE)}%`,
    source: "The analyst's conclusion, drawn from the valuation section.",
    good: [
      "Clarity of idea: the reader meets the conclusion in the first line, not on page 6.",
      "The meaning of 'Buy' and the time horizon sit next to it. Houses define ratings differently, so the report says what its own words mean.",
    ],
  },
  {
    id: "thesis",
    label: "Investment thesis",
    tag: "View-based",
    mock: "A new southern plant and a ready-to-eat range should lift EBITDA margin from 14% to 16% by FY28E.",
    source: "Analyst's own understanding of the business, plus talks with management.",
    good: [
      "One idea, in plain words, with a number and a reason. Simplicity of delivery.",
      "It opens the narrative: everything after it either supports the idea or tests it (narrative structure).",
    ],
  },
  {
    id: "business",
    label: "Business and industry",
    tag: "View-based",
    mock: "Packaged snacks 60%, staples 30%, exports 10% of revenue. Demand grows with urban incomes.",
    source: "Management communication and the analyst's understanding of the industry.",
    good: [
      "Shows how the company makes money in a few lines. A reader who is new to the stock can follow it.",
      "Written for the reader type: a fund manager wants the edge, a retail client wants the story.",
    ],
  },
  {
    id: "financials",
    label: "Key financials and estimates",
    tag: "Fact-based",
    mock: `Revenue ${rs(FY26.revenue)} crore (FY26A) to ${rs(FY27.revenue)} crore (FY27E). EPS ${rs(FY26.pat / FY26.shares)} to ${rs(FY27.pat / FY27.shares)}.`,
    source: "Annual and quarterly reports, plus the analyst's own calculations.",
    good: [
      "Facts are checked against the filings. This is the part that can be filled in from a template and then rechecked.",
      "A chart beats a table of raw numbers: visual data is easier to take in.",
      "The estimates here must match every other section (see the consistency figure below).",
    ],
  },
  {
    id: "peers",
    label: "Peers and shareholding",
    tag: "Fact-based",
    mock: "Peer P/E range 16x to 22x. Promoters hold 52%.",
    source: "Exchange filings, shareholding pattern, company data.",
    good: [
      "Facts only, sourced, easy to verify.",
      "Kept short: unnecessary detail is one of the listed reasons reports fail.",
    ],
  },
  {
    id: "valuation",
    label: "Valuation",
    tag: "Fact + view",
    mock: `${MULT}x FY27E EPS of ${rs(FY27.pat / FY27.shares)} gives ${rs(TARGET)}.`,
    source: "Earnings estimate (fact-based) times a multiple the analyst argues for (view).",
    good: [
      "Presents the argument clearly: the reader can redo the sum on a calculator.",
      "The EPS here must be the very EPS in the financials table. Inconsistent numbers destroy trust.",
    ],
  },
  {
    id: "risks",
    label: "Strengths and concerns",
    tag: "View-based",
    mock: "Strengths: brand, distribution. Concerns: milk-price swings, 40% of revenue from one state.",
    source: "Analyst's judgement and discussion with management.",
    good: [
      "A balanced view: the downside is named, sized if possible, and linked to the rating.",
      "Views must not contradict each other across sections: inconsistent views are on the list of failures.",
    ],
  },
  {
    id: "details",
    label: "Disclosures, analyst and date",
    tag: "Required items",
    mock: "Analyst name, date of the report, required disclosures.",
    source: "SEBI rules for research analysts (see the regulations lesson).",
    good: [
      "A dated report lets the reader judge how old the view is.",
      "The exact list of mandatory disclosures is taught in the RA regulations lesson; here, just note that a good report keeps them in a fixed, predictable place.",
    ],
  },
];

export function ReportAnatomy() {
  const [sel, setSel] = useState("rating");
  const part = PARTS.find((p) => p.id === sel) ?? PARTS[0];
  return (
    <Figure
      title="Anatomy of a one-page report: Kaveri Foods (fictional)"
      caption="Click any block of the mock page. Fact-based blocks come from filings; view-based blocks come from the analyst's judgement."
    >
      <div className="grid gap-4 p-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-3">
          <div className="mb-2 flex items-baseline justify-between border-b border-zinc-300 pb-1.5">
            <span className="text-sm font-bold text-zinc-900">Kaveri Foods Ltd: company report</span>
            <span className="text-[11px] text-zinc-500">fictional</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {PARTS.map((p) => {
              const on = p.id === sel;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSel(p.id)}
                  className="rounded-md border bg-white p-2 text-left transition-colors hover:bg-indigo-50"
                  style={{ borderColor: on ? C.blue : "#d4d4d8", boxShadow: on ? `0 0 0 2px ${C.blue}` : "none" }}
                >
                  <div className="text-xs font-semibold text-zinc-900">{p.label}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-zinc-600">{p.mock}</div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 text-sm text-zinc-800">
          <div className="text-sm font-bold text-zinc-900">{part.label}</div>
          <div className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">{part.tag}</div>
          <p className="mt-2 text-xs text-zinc-600">
            <span className="font-semibold">Where it comes from:</span> {part.source}
          </p>
          <p className="mt-2 text-xs font-semibold text-zinc-900">What makes it good</p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
            {part.good.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: good vs weak writing                                      */
/* ------------------------------------------------------------------ */

type Axis = "clarity" | "balance" | "type";
const AXES: Record<Axis, { ask: string; a: [string, string]; b: [string, string] }> = {
  clarity: { ask: "Is this sentence specific or vague?", a: ["specific", "Specific"], b: ["vague", "Vague"] },
  balance: { ask: "Is this view balanced or one-sided?", a: ["balanced", "Balanced"], b: ["onesided", "One-sided"] },
  type: { ask: "Is this a fact or a view?", a: ["fact", "Fact (from filings or calculation)"], b: ["view", "View (analyst's judgement)"] },
};
type Stmt = { text: string; axis: Axis; answer: string; why: string };
const STATEMENTS: Stmt[] = [
  { text: "Margins will improve.", axis: "clarity", answer: "vague", why: "No number, no date, no reason. A reader cannot test it or act on it." },
  {
    text: "EBITDA margin should rise from 14% to 16% by FY28 as the new plant cuts freight costs.",
    axis: "clarity",
    answer: "specific",
    why: "It gives a starting point, an end point, a date and a cause. Clarity of idea in one sentence.",
  },
  { text: "The company is well placed to benefit from growth.", axis: "clarity", answer: "vague", why: "Well placed how? Which growth? Fuzzy words hide the argument." },
  {
    text: "We expect volumes to grow 9% a year to FY28 as 40 new distributors open in the north.",
    axis: "clarity",
    answer: "specific",
    why: "A figure, a period and a driver. Short, simple and checkable.",
  },
  {
    text: "The brand is strong, but 40% of revenue from one state is a concentration risk.",
    axis: "balance",
    answer: "balanced",
    why: "Names a strength and a weakness in the same breath. The reader sees both sides.",
  },
  { text: "There are no risks to this stock.", axis: "balance", answer: "onesided", why: "Every business has risks. Leaving them out is not confidence, it is a gap in the argument." },
  {
    text: "The new plant adds real upside, though a 10% rise in milk prices would cut margin by about one point.",
    axis: "balance",
    answer: "balanced",
    why: "States the upside and sizes the main threat to it.",
  },
  { text: "Every concern is overblown, so buy aggressively.", axis: "balance", answer: "onesided", why: "Dismisses the downside without evidence and pushes the reader. Not a persuasive argument." },
  { text: "Revenue was ₹ 2,400 crore in FY26, as shown in the annual report.", axis: "type", answer: "fact", why: "Taken from a filing and checkable. Fact-based sections are filled from reports and calculations." },
  { text: "Promoters held 52% in the latest shareholding pattern.", axis: "type", answer: "fact", why: "A filed number. It belongs to the fact-based part of the report." },
  { text: "We believe the ready-to-eat push will pay off.", axis: "type", answer: "view", why: "A judgement about the future, drawn from management talks and the analyst's understanding of the business." },
  { text: "The brand has a durable edge in the south.", axis: "type", answer: "view", why: "A conclusion about strength of the franchise. View-based, so it needs support nearby." },
];

export function WritingSorter() {
  const [ans, setAns] = useState<Record<number, string>>({});
  const done = Object.keys(ans).length;
  const right = STATEMENTS.reduce((n, s, i) => n + (ans[i] === s.answer ? 1 : 0), 0);
  return (
    <Figure
      title="Good writing or weak writing?"
      caption="Each sentence asks one question. Answer it and read why."
      controls={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Readouts cols={2}>
            <Readout label="Answered" value={`${done} / ${STATEMENTS.length}`} />
            <Readout label="Correct" value={`${right}`} color={C.green} />
          </Readouts>
          <Button variant="secondary" size="sm" onClick={() => setAns({})}>
            Reset
          </Button>
        </div>
      }
    >
      <div className="grid gap-2 p-3 sm:grid-cols-2">
        {STATEMENTS.map((s, i) => {
          const ax = AXES[s.axis];
          const a = ans[i];
          const ok = a === s.answer;
          return (
            <div key={s.text} className="rounded-lg border border-zinc-200 bg-white p-2.5">
              <p className="text-sm italic text-zinc-900">“{s.text}”</p>
              <p className="mt-1 text-[11px] font-semibold text-zinc-500">{ax.ask}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {[ax.a, ax.b].map(([val, label]) => {
                  const chosen = a === val;
                  const bg = a === undefined ? "#ffffff" : chosen ? (ok ? mix(C.green, "#ffffff", 0.75) : mix(C.red, "#ffffff", 0.75)) : "#ffffff";
                  return (
                    <button
                      key={val}
                      type="button"
                      disabled={a !== undefined}
                      onClick={() => setAns((p) => (p[i] === undefined ? { ...p, [i]: val } : p))}
                      className="rounded-md border border-zinc-300 px-2 py-1 text-xs text-zinc-900 hover:bg-indigo-50 disabled:cursor-default disabled:hover:bg-white"
                      style={{ backgroundColor: bg }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {a !== undefined && (
                <p className="mt-1.5 text-xs text-zinc-700">
                  <span className="font-semibold" style={{ color: ok ? "#15803d" : "#b91c1c" }}>
                    {ok ? "Right. " : "Not quite. "}
                  </span>
                  {s.why}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: checklist audit                                           */
/* ------------------------------------------------------------------ */

type Group = "Qualitative" | "Quantitative" | "Valuation";
type Item = { id: string; group: Group; q: string; covered: boolean; note: string };
const ITEMS: Item[] = [
  { id: "q1", group: "Qualitative", q: "How does the business make money, and which segments earn what?", covered: true, note: "Covered by the revenue-mix line." },
  { id: "q2", group: "Qualitative", q: "How tough is the competition, and are entry barriers strong?", covered: true, note: "Covered by the competition line." },
  { id: "q3", group: "Qualitative", q: "Promoter stake, insider buying or selling, and any share pledge", covered: false, note: "Missing. The report never mentions who owns the company or whether promoters have pledged shares." },
  { id: "q4", group: "Qualitative", q: "What is the downside: risks to the business, company or industry?", covered: false, note: "Missing. A report with no risk section is one-sided." },
  { id: "q5", group: "Qualitative", q: "Quality of management: able, honest, with integrity", covered: true, note: "Covered by the management line." },
  { id: "n1", group: "Quantitative", q: "Have revenue and profit grown steadily over five years?", covered: true, note: "Covered by the growth line." },
  { id: "n2", group: "Quantitative", q: "Is leverage low (debt-to-equity, interest cover)?", covered: true, note: "Covered by the leverage line." },
  { id: "n3", group: "Quantitative", q: "Are returns on equity and capital employed healthy and steady?", covered: true, note: "Covered by the returns line." },
  { id: "n4", group: "Quantitative", q: "Are operating and free cash flows positive over the years?", covered: false, note: "Missing. Profit is quoted, cash flow is not. Profit alone can flatter." },
  { id: "n5", group: "Quantitative", q: "Any auditor's qualification, or accounting-policy change that moves the P&L or balance sheet?", covered: false, note: "Missing. Notes to accounts were not discussed." },
  { id: "v1", group: "Valuation", q: "What is the intrinsic value, and how confident is the analyst?", covered: true, note: "Covered by the valuation line." },
  { id: "v2", group: "Valuation", q: "Is it cheap or dear against its own history, peers and the market?", covered: true, note: "Covered by the peer line." },
  { id: "v3", group: "Valuation", q: "What margin of safety does the price give (discount to intrinsic value)?", covered: false, note: "Missing. The report gives a value but never says how far below it the price sits." },
];
const NILGIRI_LINES = [
  "Revenue comes from packaged tea (70%) and bulk tea (30%).",
  "Three large rivals; brand and estate scale make new entry hard.",
  "Management has run the group for 20 years; two analyst meetings held.",
  "Revenue and profit have grown every year for five years.",
  "Debt-to-equity is 0.4; interest cover is 8 times.",
  "ROE has stayed above 15% for five years.",
  "Intrinsic value estimated at ₹ 310 (medium confidence).",
  "Trades at 14x earnings against a peer range of 16x to 22x.",
];

export function ChecklistAudit() {
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [shown, setShown] = useState(false);
  const marked = Object.keys(marks).length;
  const score = ITEMS.reduce((n, it) => n + (marks[it.id] === it.covered ? 1 : 0), 0);
  const gaps = ITEMS.filter((it) => !it.covered).length;
  const caught = ITEMS.filter((it) => !it.covered && marks[it.id] === false).length;
  return (
    <Figure
      title="Audit a report against the checklist: Nilgiri Tea (fictional)"
      caption="Read the report's lines, then mark each checklist question 'covered' or 'missing'. Then check your audit."
      controls={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Readouts cols={3}>
            <Readout label="Marked" value={`${marked} / ${ITEMS.length}`} />
            <Readout label="Audit score" value={shown ? `${score} / ${ITEMS.length}` : "?"} color={C.blue} />
            <Readout label="Gaps found" value={shown ? `${caught} / ${gaps}` : "?"} color={C.orange} />
          </Readouts>
          <div className="flex gap-2">
            <Button size="sm" disabled={marked < ITEMS.length || shown} onClick={() => setShown(true)}>
              Check my audit
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setMarks({});
                setShown(false);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-3 p-3 lg:grid-cols-[1fr_1.5fr]">
        <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-3">
          <div className="text-xs font-bold text-zinc-900">What the report says</div>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-zinc-800">
            {NILGIRI_LINES.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-1.5">
          {(["Qualitative", "Quantitative", "Valuation"] as Group[]).map((g) => (
            <div key={g}>
              <div className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">{g} parameters</div>
              {ITEMS.filter((it) => it.group === g).map((it) => {
                const m = marks[it.id];
                const ok = m === it.covered;
                return (
                  <div
                    key={it.id}
                    className="mt-1 rounded-md border p-2"
                    style={{ borderColor: shown ? (ok ? C.green : C.red) : "#e4e4e7", backgroundColor: "#ffffff" }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-zinc-900">{it.q}</span>
                      <Segmented
                        size="sm"
                        value={m === undefined ? "" : m ? "yes" : "no"}
                        onChange={(v) => {
                          if (!shown) setMarks((p) => ({ ...p, [it.id]: v === "yes" }));
                        }}
                        options={[
                          { value: "yes", label: "Covered" },
                          { value: "no", label: "Missing" },
                        ]}
                      />
                    </div>
                    {shown && <p className="mt-1 text-[11px] text-zinc-700">{(ok ? "Right. " : "Check again. ") + it.note}</p>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: target price and rating                                   */
/* ------------------------------------------------------------------ */

function bandX(r: number) {
  // map -40..+40 % onto 20..540
  const c = Math.max(-40, Math.min(40, r));
  return Math.round((20 + ((c + 40) / 80) * 520) * 1000) / 1000;
}

export function TargetRating() {
  const [price, setPrice] = useState(420);
  const [eps, setEps] = useState(28);
  const [mult, setMult] = useState(18);
  const [div, setDiv] = useState(6);
  const [hz, setHz] = useState("12");
  const h = Number(hz);
  const target = eps * mult;
  const total = ((target + div - price) / price) * 100; // total return over the horizon, %
  const r12 = (Math.pow(1 + total / 100, 12 / h) - 1) * 100; // 12-month equivalent
  const rating = ratingFor(r12);
  const col = RATING_COLOR[rating];
  const epsSteps = [-10, -5, 0, 5, 10];
  const mulSteps = [-4, -2, 0, 2, 4];
  const cellRet = (de: number, dm: number) => {
    const t = eps * (1 + de / 100) * (mult + dm);
    const tot = ((t + div - price) / price) * 100;
    return (Math.pow(1 + tot / 100, 12 / h) - 1) * 100;
  };
  return (
    <Figure
      title="From estimates to target price to rating"
      caption="Illustrative house policy (houses differ): Buy if the 12-month total return is above +10%, Hold from −10% to +10%, Sell below −10%. Move the sliders and watch the rating flip."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Current price (₹)" value={price} onChange={setPrice} min={100} max={800} step={5} format={(v) => rs(v)} />
            <Slider label="EPS estimate (₹)" value={eps} onChange={setEps} min={5} max={60} step={0.5} format={(v) => rs(v)} />
            <Slider label="Target multiple (P/E)" value={mult} onChange={setMult} min={8} max={35} step={0.5} format={(v) => `${v}x`} />
            <Slider label="Expected dividend (₹ per share)" value={div} onChange={setDiv} min={0} max={20} step={0.5} format={(v) => rs(v)} />
          </ControlGrid>
          <Segmented
            label="Time horizon of the target"
            value={hz}
            onChange={setHz}
            options={[
              { value: "12", label: "12 months" },
              { value: "24", label: "24 months" },
            ]}
          />
        </div>
      }
    >
      <div className="p-4">
        <Readouts cols={4}>
          <Readout label="Target price" value={rs(r2(target))} sub={`${eps} × ${mult}`} />
          <Readout label={`Total return, ${h} months`} value={`${r1(total)}%`} sub="price move + dividend" />
          <Readout label="12-month equivalent" value={`${r1(r12)}%`} sub={h === 12 ? "same as above" : "annualised"} />
          <Readout label="Rating" value={rating} color={col} />
        </Readouts>
        <div className="min-w-0">
          <svg viewBox="0 0 560 70" className="mt-4 h-auto w-full max-w-xl" role="img" aria-label="Rating bands from sell to buy with a marker at the 12-month equivalent return">
            <rect x={bandX(-40)} y={22} width={bandX(-10) - bandX(-40)} height={18} fill={mix(C.red, "#ffffff", 0.6)} />
            <rect x={bandX(-10)} y={22} width={bandX(10) - bandX(-10)} height={18} fill={mix(C.yellow, "#ffffff", 0.6)} />
            <rect x={bandX(10)} y={22} width={bandX(40) - bandX(10)} height={18} fill={mix(C.green, "#ffffff", 0.6)} />
            <text x={bandX(-25)} y={55} textAnchor="middle" fontSize={11} fill="#3f3f46">Sell</text>
            <text x={bandX(0)} y={55} textAnchor="middle" fontSize={11} fill="#3f3f46">Hold</text>
            <text x={bandX(25)} y={55} textAnchor="middle" fontSize={11} fill="#3f3f46">Buy</text>
            <text x={bandX(-10)} y={16} textAnchor="middle" fontSize={10} fill="#52525b">−10%</text>
            <text x={bandX(10)} y={16} textAnchor="middle" fontSize={10} fill="#52525b">+10%</text>
            <polygon points={`${bandX(r12)},40 ${bandX(r12) - 6},30 ${bandX(r12) + 6},30`} fill="#18181b" />
          </svg>
        </div>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-center text-xs">
            <caption className="pb-1 text-left text-[11px] text-zinc-600">12-month equivalent return if the estimate or the multiple turns out different</caption>
            <thead>
              <tr>
                <th className="p-1 text-zinc-600">P/E ↓  EPS →</th>
                {epsSteps.map((de) => (
                  <th key={de} className="p-1 text-zinc-700">{de === 0 ? "as set" : `${de > 0 ? "+" : "−"}${Math.abs(de)}%`}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mulSteps.map((dm) => (
                <tr key={dm}>
                  <th className="p-1 text-zinc-700">{r1(mult + dm)}x</th>
                  {epsSteps.map((de) => {
                    const v = cellRet(de, dm);
                    const rt = ratingFor(v);
                    return (
                      <td key={de} className="border border-white p-1 text-zinc-900" style={{ backgroundColor: mix(RATING_COLOR[rt], "#ffffff", 0.6) }}>
                        {r1(v)}%
                        <div className="text-[10px] text-zinc-700">{rt}</div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 5: consistency check                                         */
/* ------------------------------------------------------------------ */

type Seg = { id: string; text: string; flaw?: string };
const SEGS: Seg[] = [
  { id: "a", text: "We rate Kaveri Foods " },
  { id: "b", text: "Buy" },
  { id: "c", text: " with a 12-month target price of " },
  { id: "d", text: rs(TARGET) },
  { id: "e", text: ". We expect revenue to grow " },
  { id: "f", text: "10% in FY27E" },
  { id: "g", text: " and the EBITDA margin to reach " },
  { id: "h", text: "16.5% in FY27E", flaw: `The table gives FY27E EBITDA of ${rs(FY27.ebitda)} crore on revenue of ${rs(FY27.revenue)} crore: ${r1((FY27.ebitda / FY27.revenue) * 100)}%, not 16.5%. 16% is the FY28E figure.` },
  { id: "i", text: " from " },
  { id: "j", text: "14.0% in FY26" },
  { id: "k", text: ". Net profit should reach " },
  { id: "l", text: `${rs(FY27.pat)} crore` },
  { id: "m", text: ", or EPS of " },
  { id: "n", text: "₹ 32", flaw: `Profit ${rs(FY27.pat)} crore ÷ ${FY27.shares} crore shares = ${rs(FY27.pat / FY27.shares)}, the table's EPS. Also ${MULT} × ₹ 32 = ${rs(MULT * 32)}, not ${rs(TARGET)}.` },
  { id: "o", text: ". Our target is " },
  { id: "p", text: `${MULT}x FY27E EPS` },
  { id: "q", text: ", which gives " },
  { id: "r", text: "25% upside", flaw: `${rs(TARGET)} ÷ ${rs(PRICE)} − 1 = ${r1(UPSIDE)}%, not 25%.` },
  { id: "s", text: " from the current price of " },
  { id: "t", text: rs(PRICE) },
  { id: "u", text: ". FY28E EPS is " },
  { id: "v", text: rs(FY28.pat / FY28.shares) },
  { id: "w", text: "." },
];
const CLICKABLE = new Set(["b", "d", "f", "h", "j", "l", "n", "p", "r", "t", "v"]);

export function ConsistencyCheck() {
  const [marked, setMarked] = useState<string[]>([]);
  const [shown, setShown] = useState(false);
  const years = [
    { y: "FY26A", d: FY26 },
    { y: "FY27E", d: FY27 },
    { y: "FY28E", d: FY28 },
  ];
  const flawIds = SEGS.filter((s) => s.flaw).map((s) => s.id);
  const hits = marked.filter((m) => flawIds.includes(m)).length;
  const falseAlarms = marked.filter((m) => !flawIds.includes(m)).length;
  return (
    <Figure
      title="Spot the inconsistencies"
      caption="The paragraph below the table has three numbers that do not agree with the table or with each other. Click the phrases you think are wrong, then check."
      controls={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Readouts cols={3}>
            <Readout label="Marked" value={`${marked.length}`} />
            <Readout label="Planted errors found" value={shown ? `${hits} / ${flawIds.length}` : "?"} color={C.green} />
            <Readout label="False alarms" value={shown ? `${falseAlarms}` : "?"} color={C.red} />
          </Readouts>
          <div className="flex gap-2">
            <Button size="sm" disabled={shown || marked.length === 0} onClick={() => setShown(true)}>
              Check
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setMarked([]);
                setShown(false);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3 p-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[360px] border-collapse text-right text-xs text-zinc-900">
            <caption className="pb-1 text-left text-[11px] text-zinc-600">Kaveri Foods: estimates (₹ crore, except per-share data)</caption>
            <thead>
              <tr className="border-b border-zinc-300">
                <th className="p-1 text-left font-semibold">&nbsp;</th>
                {years.map((c) => (
                  <th key={c.y} className="p-1 font-semibold">{c.y}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr><td className="p-1 text-left">Revenue</td>{years.map((c) => <td key={c.y} className="p-1">{c.d.revenue.toLocaleString("en-IN")}</td>)}</tr>
              <tr><td className="p-1 text-left">EBITDA</td>{years.map((c) => <td key={c.y} className="p-1">{c.d.ebitda}</td>)}</tr>
              <tr><td className="p-1 text-left">EBITDA margin</td>{years.map((c) => <td key={c.y} className="p-1">{r1((c.d.ebitda / c.d.revenue) * 100)}%</td>)}</tr>
              <tr><td className="p-1 text-left">Net profit</td>{years.map((c) => <td key={c.y} className="p-1">{c.d.pat}</td>)}</tr>
              <tr><td className="p-1 text-left">Shares (crore)</td>{years.map((c) => <td key={c.y} className="p-1">{c.d.shares}</td>)}</tr>
              <tr className="border-t border-zinc-300 font-semibold"><td className="p-1 text-left">EPS (₹)</td>{years.map((c) => <td key={c.y} className="p-1">{r1(c.d.pat / c.d.shares)}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm leading-8 text-zinc-900">
          {SEGS.map((s) => {
            if (!CLICKABLE.has(s.id)) return <span key={s.id}>{s.text}</span>;
            const on = marked.includes(s.id);
            const bad = !!s.flaw;
            const bg = shown ? (bad ? mix(C.red, "#ffffff", 0.7) : on ? mix(C.yellow, "#ffffff", 0.6) : "transparent") : on ? mix(C.blue, "#ffffff", 0.75) : "transparent";
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                disabled={shown}
                onClick={() => setMarked((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                className="rounded border border-dashed border-zinc-400 px-1 font-semibold hover:bg-indigo-50 disabled:cursor-default"
                style={{ backgroundColor: bg }}
              >
                {s.text}
              </button>
            );
          })}
        </p>
        {shown && (
          <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-800">
            {SEGS.filter((s) => s.flaw).map((s) => (
              <li key={s.id}>
                <span className="font-semibold">“{s.text}”: </span>
                {s.flaw}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Drill                                                               */
/* ------------------------------------------------------------------ */

type Fact = { q: string; a: string; wrong: string[]; why: string };
const FACTS: Fact[] = [
  {
    q: "Which of these is a quality the chapter lists for a good research report?",
    a: "Narrative structure",
    wrong: ["Long, detailed sentences", "Maximum possible detail", "Complex technical language", "Views that change between sections"],
    why: "The chapter's qualities: clarity of idea, simplicity of delivery, presenting the argument clearly, narrative structure and reports tailored to the reader type.",
  },
  {
    q: "Which of these is one of the three steps in writing a research report?",
    a: "Editing",
    wrong: ["Marketing", "Printing", "Distribution", "Rating the stock"],
    why: "The three steps are planning, drafting and editing.",
  },
  {
    q: "Which section of a report is fact-based?",
    a: "Peer group analysis",
    wrong: ["Key concerns", "Company business", "Industry overview", "Key strengths"],
    why: "Fact-based sections: peer group analysis, shareholding pattern, company fundamentals, key financial indicators and financials. They draw on annual and quarterly reports and calculations.",
  },
  {
    q: "Which section of a report is view-based?",
    a: "Key concerns",
    wrong: ["Shareholding pattern", "Key financial indicators", "Peer group analysis", "Company fundamentals"],
    why: "View-based sections: company business, key strengths, key concerns and industry overview.",
  },
  {
    q: "View-based sections mainly draw on:",
    a: "Talks with management and the analyst's own understanding of the business",
    wrong: ["Copying the annual report", "Newspaper summaries only", "Template text from the firm", "Random online forums"],
    why: "Fact-based sections use reports and calculations; view-based sections need real understanding of the business and communication with management.",
  },
  {
    q: "Which is a listed reason why research reports fail to get attention?",
    a: "Inconsistent views",
    wrong: ["Short sentences", "Simple language", "A clear structure", "Use of charts"],
    why: "Listed reasons: unnecessary details, long sentences, no proper structure, inconsistent views and complex language.",
  },
  {
    q: "What does an 'overweight' rating express?",
    a: "The stock or sector is expected to do better than the market",
    wrong: ["The stock is too heavy in the index", "The stock is expected to fall", "Returns in line with the market", "The analyst owns too much of it"],
    why: "Overweight: better than the market. Equal weight: in line. Underweight: worse.",
  },
  {
    q: "An 'equal weight' rating means the stock is expected to:",
    a: "Perform in line with the market",
    wrong: ["Beat the market", "Lag the market", "Be sold", "Give a fixed return"],
    why: "Equal weight = in line with the market.",
  },
  {
    q: "Why should a report state what its rating terms mean?",
    a: "Different research firms define the same terms differently",
    wrong: ["SEBI bans standard definitions", "Ratings never change", "Readers cannot read numbers", "It makes the report longer", "Ratings are only for institutions"],
    why: "A 'Buy' at one firm may not mean a 'Buy' at another, so the report spells out the interpretation, including the time horizon.",
  },
  {
    q: "'Outperformer', 'performer' and 'underperformer' ratings describe returns:",
    a: "Relative to the sector or the market",
    wrong: ["In absolute terms only", "Over exactly one day", "Relative to the risk-free rate only", "Relative to the analyst's last report"],
    why: "They express expected returns relative to the sector or market. 'Buy/Hold/Sell' typically speak of total return over a horizon.",
  },
  {
    q: "What do 'accumulate' and 'reduce' signal?",
    a: "Triggers for the stock's performance are expected within the defined time frame",
    wrong: ["The company is changing its accounts", "A bonus issue is due", "The analyst is leaving", "The rating is withdrawn", "Trading is suspended"],
    why: "They reflect a view that a trigger will produce returns in the stated period.",
  },
  {
    q: "Which is an advantage of the checklist approach?",
    a: "It leaves a decision trail that can be reviewed and corrected over time",
    wrong: ["It guarantees profitable calls", "It removes the need for judgement", "It replaces valuation", "It makes reports longer", "It avoids the need for facts"],
    why: "Checklists avoid lazy shortcuts, keep the analyst disciplined, support objective decisions and leave a trail.",
  },
  {
    q: "Dr Atul Gawande says checklists mostly help avoid errors of:",
    a: "Ineptitude: wrongly using knowledge you have",
    wrong: ["Ignorance: not knowing", "Luck", "Regulation", "Timing the market"],
    why: "Errors of ignorance are mistakes from not knowing; errors of ineptitude come from misusing what you know. Checklists address mainly the second.",
  },
  {
    q: "In the sample checklist, 'margin of safety' sits under:",
    a: "Valuation parameters",
    wrong: ["Qualitative parameters", "Quantitative parameters", "Regulatory parameters", "Behavioural parameters"],
    why: "Valuation parameters: intrinsic value, cheapness against history/peers/market, margin of safety, and why the market may be mispricing.",
  },
  {
    q: "In the sample checklist, promoter pledge of shares is checked under:",
    a: "Qualitative parameters",
    wrong: ["Quantitative parameters", "Valuation parameters", "Technical parameters", "Macro parameters"],
    why: "Promoter stake, insider dealings and pledge are part of judging management quality: a qualitative item.",
  },
  {
    q: "The sample checklist's test for stable returns is ROE and ROCE above what level for five years?",
    a: "15%",
    wrong: ["5%", "8%", "10%", "25%", "30%"],
    why: "The sample uses ROE above 15% and ROCE above 15% continuously for five years.",
  },
  {
    q: "The sample checklist's leverage test requires interest cover above:",
    a: "3 times",
    wrong: ["1 time", "10 times", "0.5 times", "25 times"],
    why: "Leverage test: debt-to-equity below 1 and interest coverage above 3, for five years.",
  },
  {
    q: "The thresholds in the sample checklist are:",
    a: "Indicative: readers may add, delete or edit them",
    wrong: ["Fixed by SEBI", "Mandatory for every report", "Valid only for banks", "Applied only to commodity research"],
    why: "The chapter says both the questions and the financial parameters are indicative only.",
  },
  {
    q: "Which source is the most authentic for checking facts about a company?",
    a: "Its annual report",
    wrong: ["Another analyst's opinion", "Media reports", "Business portals", "Social media"],
    why: "Filed reports are the primary record. Opinions and media are secondary.",
  },
  {
    q: "Which of these is excluded from the definition of a 'research report'?",
    a: "Commentary on economic, political or market conditions",
    wrong: ["A company report with a target price", "A report with a buy rating", "A report with peer comparison", "A report with an earnings forecast"],
    why: "Excluded communications include comments on general market trends, broad index discussion, economic/political/market commentary, internal-only notes and statistical summaries of company data.",
  },
  {
    q: "Visual charts are suggested in a report mainly because:",
    a: "Visual data is easier to understand than written numbers",
    wrong: ["SEBI requires them", "They replace the text", "They remove the need for estimates", "They hide errors"],
    why: "The chapter recommends visualisation software so the reader can take in data at a glance.",
  },
];

function factQuestion(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f.a, f.wrong);
  return { prompt: f.q, options, answer, solution: f.why };
}

function upsideQuestion(rng: Rng): DrillQuestion {
  const price = ri(rng, 4, 25) * 20;
  const u = pick(rng, [-20, -15, -10, -5, 5, 10, 15, 20, 25, 30]);
  const target = price + (price * u) / 100;
  const wrong = [r2(((target - price) / target) * 100), u + 5, u - 5, -u, r2((target / price) * 100)];
  const { options, answer } = choices(rng, u, wrong);
  return {
    prompt: (
      <>
        An analyst&rsquo;s target price for a stock is {rs(target)}. The current price is {rs(price)}. What is the upside (or downside) to the target, as a percentage of the current price?
      </>
    ),
    options: options.map((v) => `${v}%`),
    answer,
    solution: (
      <>
        ({rs(target)} − {rs(price)}) ÷ {rs(price)} = {rs(target - price)} ÷ {rs(price)} = {u}%. Always divide by the current price, not by the target.
      </>
    ),
    shortcut: "Excel: =(target/price)-1",
  };
}

function targetQuestion(rng: Rng): DrillQuestion {
  const eps = ri(rng, 12, 60);
  const m = ri(rng, 8, 30);
  const t = eps * m;
  const wrong = [eps + m, eps * (m + 2), (eps + 5) * m, eps * (m - 2), t * 2];
  const { options, answer } = choices(rng, t, wrong);
  return {
    prompt: (
      <>
        An analyst expects FY27 earnings per share of {rs(eps)} and values the stock at {m} times earnings. What is the target price?
      </>
    ),
    options: options.map((v) => rs(v)),
    answer,
    solution: (
      <>
        Target price = EPS × target multiple = {eps} × {m} = {rs(t)}.
      </>
    ),
    shortcut: "Excel: =EPS*multiple",
  };
}

function ratingQuestion(rng: Rng): DrillQuestion {
  const price = ri(rng, 5, 25) * 20;
  const u = pick(rng, [-25, -15, -10, -5, 0, 5, 10, 15, 25, 30]);
  const target = price + (price * u) / 100;
  const rt = ratingFor(u);
  const others = (["Buy", "Hold", "Sell"] as Rating[]).filter((x) => x !== rt);
  const { options, answer } = choices(rng, rt as string, [...others, "Overweight", "Underweight"]);
  return {
    prompt: (
      <>
        A firm&rsquo;s policy: Buy if expected 12-month return is above +10%, Hold from −10% to +10% (both ends included), Sell below −10%. A stock is at {rs(price)} with a 12-month target of {rs(target)} (ignore dividends). What is the rating?
      </>
    ),
    options,
    answer,
    solution: (
      <>
        Return = ({rs(target)} − {rs(price)}) ÷ {rs(price)} = {u}%. Under this policy that is a {rt}.{u === 10 || u === -10 ? " The limit itself falls in Hold." : ""}
      </>
    ),
  };
}

const CO_NAMES = ["Tungabhadra Paints", "Godavari Packaging", "Pennar Engineering", "Sahyadri Agro", "Vaigai Textiles", "Narmada Plastics"];

function caseletQuestion(rng: Rng, force?: number): DrillQuestion {
  return { ...caseletQuestionPart(rng, force), caselet: true };
}

function caseletQuestionPart(rng: Rng, force?: number): DrillQuestion {
  const name = pick(rng, CO_NAMES);
  const m = pick(rng, [10, 15, 20, 25, 30]);
  const eps = ri(rng, 8, 40);
  const shares = pick(rng, [4, 5, 8, 10, 20]);
  const pat = eps * shares;
  const t = eps * m;
  const cands = [25, 20, 10, -10, -20, 15, -15, 5, -5, 30, -25].filter((u) => (t * 100) % (100 + u) === 0);
  const u = pick(rng, cands);
  const price = (t * 100) / (100 + u);
  const rt = ratingFor(u);
  const qn = force ?? ri(rng, 0, 3);
  const data = (
    <div className="my-1 rounded-md border border-zinc-300 bg-zinc-50 p-2 text-sm">
      <div className="font-semibold">{name}: mini report data</div>
      <ul className="mt-1 list-disc pl-5">
        <li>Current price: {rs(price)}</li>
        <li>FY27E net profit: {rs(pat)} crore; shares outstanding: {shares} crore</li>
        <li>Target multiple: {m} times FY27E EPS</li>
        <li>House policy: Buy above +10% expected 12-month return; Hold from −10% to +10%; Sell below −10%</li>
      </ul>
    </div>
  );
  if (qn === 0) {
    const { options, answer } = choices(rng, eps, [pat, eps * shares + shares, r2(pat / (shares + 1)), pat * shares]);
    return {
      prompt: (<>{data}Question 1 of 4: what is the FY27E EPS?</>),
      options: options.map((v) => rs(v)),
      answer,
      solution: <>EPS = net profit ÷ shares = {pat} ÷ {shares} = {rs(eps)}.</>,
      shortcut: "Excel: =profit/shares",
    };
  }
  if (qn === 1) {
    const { options, answer } = choices(rng, t, [pat * m, eps + m, price * m, t + eps]);
    return {
      prompt: (<>{data}Question 2 of 4: what is the target price?</>),
      options: options.map((v) => rs(v)),
      answer,
      solution: <>EPS = {pat} ÷ {shares} = {eps}. Target = {eps} × {m} = {rs(t)}.</>,
    };
  }
  if (qn === 2) {
    const { options, answer } = choices(rng, u, [r2(((t - price) / t) * 100), u + 5, u - 5, -u]);
    return {
      prompt: (<>{data}Question 3 of 4: what is the upside to the target price, as a percentage of the current price?</>),
      options: options.map((v) => `${v}%`),
      answer,
      solution: <>EPS = {eps}; target = {eps} × {m} = {rs(t)}. Upside = ({t} − {price}) ÷ {price} = {u}%.</>,
    };
  }
  const others = (["Buy", "Hold", "Sell"] as Rating[]).filter((x) => x !== rt);
  const { options, answer } = choices(rng, rt as string, [...others, "Overweight", "Underweight"]);
  return {
    prompt: (<>{data}Question 4 of 4: what rating does the policy give (ignore dividends)?</>),
    options,
    answer,
    solution: <>EPS = {eps}; target = {rs(t)}; upside = {u}% over {rs(price)}. That is a {rt}.{u === 10 || u === -10 ? " The limit itself falls in Hold." : ""}</>,
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const k = ri(rng, 0, 9);
  if (k <= 4) return factQuestion(rng);
  if (k === 5) return upsideQuestion(rng);
  if (k === 6) return targetQuestion(rng);
  if (k === 7) return ratingQuestion(rng);
  return caseletQuestion(rng);
}

export function NismDrill(): ReactNode {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseletQuestion(mulberry32(seed), k));
}
