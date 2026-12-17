"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";
import type { DrillQuestion, Rng } from "@/components/viz/drill";

/* ------------------------------------------------------------------ */
/* shared helpers                                                      */
/* ------------------------------------------------------------------ */

function money(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const LADDER = [
  "AAA", "AA+", "AA", "AA-", "A+", "A", "A-", "BBB+", "BBB", "BBB-",
  "BB+", "BB", "BB-", "B+", "B", "B-", "C", "D",
] as const;
const IG_LAST = 9; // index of BBB-, the lowest investment-grade notch

function bandOf(rating: string): string {
  if (rating === "D") return "D";
  if (rating === "C") return "C";
  return rating.replace(/[+-]/g, "");
}

const BAND_MEANING: Record<string, string> = {
  AAA: "Highest safety: the lowest credit risk.",
  AA: "High safety: very low credit risk.",
  A: "Adequate safety: low credit risk, but more exposed to a bad economy.",
  BBB: "Moderate safety: the lowest investment-grade band.",
  BB: "Moderate risk: below investment grade, so speculative.",
  B: "High risk: debt service is at real risk.",
  C: "Very high risk: close to failing to pay.",
  D: "Default: the borrower has already failed to pay, or is expected to.",
};

/* ------------------------------------------------------------------ */
/* Figure 1: business model explorer                                   */
/* ------------------------------------------------------------------ */

type Biz = {
  id: string;
  name: string;
  label: string;
  earns: string;
  split: { label: string; pct: number; color: string }[];
  capital: string;
  kpi: string;
  question: string;
};

const BIZ: Biz[] = [
  {
    id: "cement",
    name: "Sahyadri Cement Ltd",
    label: "Cement maker",
    earns: "Sells cement by the tonne through dealers. Revenue = tonnes sold x price per tonne.",
    split: [
      { label: "Raw material", pct: 18, color: C.blue },
      { label: "Power & fuel", pct: 24, color: C.orange },
      { label: "Freight", pct: 20, color: C.yellow },
      { label: "Staff & overheads", pct: 12, color: C.violet },
      { label: "Depreciation & interest", pct: 14, color: C.magenta },
      { label: "Profit", pct: 12, color: C.green },
    ],
    capital: "Very high. A plant costs a lot before the first bag is sold, so debt and depreciation are heavy.",
    kpi: "Price per tonne and how full the plants are (capacity use).",
    question: "Is its cost per tonne lower than rivals', and can it hold its price when the region has spare capacity?",
  },
  {
    id: "saas",
    name: "Kaveri Cloud Pvt Ltd",
    label: "Software (SaaS) firm",
    earns: "Customers pay a monthly or yearly subscription. Revenue repeats if customers stay.",
    split: [
      { label: "Hosting", pct: 15, color: C.blue },
      { label: "Engineering", pct: 30, color: C.orange },
      { label: "Sales & marketing", pct: 30, color: C.yellow },
      { label: "Admin", pct: 10, color: C.violet },
      { label: "Profit", pct: 15, color: C.green },
    ],
    capital: "Low in buildings and machines. The money goes into people and into winning customers.",
    kpi: "Recurring revenue per customer and how many customers cancel.",
    question: "Do customers stay and pay more every year, or does it keep spending heavily just to replace those who leave?",
  },
  {
    id: "market",
    name: "Hatti Online Ltd",
    label: "Online marketplace",
    earns: "Connects buyers and sellers and keeps a commission on each order. It rarely owns the goods.",
    split: [
      { label: "Marketing", pct: 35, color: C.blue },
      { label: "Technology", pct: 20, color: C.orange },
      { label: "Delivery support", pct: 15, color: C.yellow },
      { label: "Staff", pct: 12, color: C.violet },
      { label: "Profit", pct: 18, color: C.green },
    ],
    capital: "Moderate. Growth is bought with marketing and discounts; the risk is running out of cash before scale arrives.",
    kpi: "Orders per user and the commission it keeps on each order.",
    question: "Do buyers and sellers come back without discounts, or do they leave the day the offers stop?",
  },
  {
    id: "bank",
    name: "Godavari Bank Ltd",
    label: "Bank",
    earns: "Earns interest on loans and fees on services, and pays interest on deposits. It lives on the gap.",
    split: [
      { label: "Interest paid on deposits", pct: 45, color: C.blue },
      { label: "Staff & branches", pct: 20, color: C.orange },
      { label: "Provision for bad loans", pct: 10, color: C.red },
      { label: "Profit", pct: 25, color: C.green },
    ],
    capital: "Regulated capital. The bank must hold a minimum cushion against loan losses before it can lend more.",
    kpi: "Net Interest Income (NII) and Net Interest Margin (NIM).",
    question: "Are its loans safe, and is its funding cheap enough to keep a healthy margin?",
  },
  {
    id: "fmcg",
    name: "Kaveri Foods Ltd",
    label: "Packaged food brand (FMCG)",
    earns: "Sells branded packs to millions of households through distributors and shops.",
    split: [
      { label: "Ingredients & packing", pct: 40, color: C.blue },
      { label: "Advertising", pct: 15, color: C.orange },
      { label: "Distribution", pct: 12, color: C.yellow },
      { label: "Staff & overheads", pct: 13, color: C.violet },
      { label: "Profit", pct: 20, color: C.green },
    ],
    capital: "Low to moderate. Mostly stock and money owed by distributors (working capital).",
    kpi: "Volume growth and how much price rise the brand can carry.",
    question: "Will shoppers still pick the brand when a cheaper pack sits on the same shelf?",
  },
];

export function BusinessModelExplorer() {
  const [id, setId] = useState("cement");
  const b = BIZ.find((x) => x.id === id) ?? BIZ[0];
  const total = b.split.reduce((s, p) => s + p.pct, 0);
  return (
    <Figure
      title="Business model explorer"
      caption={"Five fictional firms. Click one and see how it earns, where each ₹ 100 of sales goes (illustrative splits) and the first question an analyst asks."}
    >
      <Segmented
        label="Pick a business"
        options={BIZ.map((x) => ({ value: x.id, label: x.label }))}
        value={id}
        onChange={setId}
      />
      <div className="mt-4 text-sm font-semibold text-zinc-900">{b.name}</div>
      <p className="mt-1 text-sm text-zinc-700">
        <span className="font-semibold">How it earns: </span>
        {b.earns}
      </p>
      <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {"Where ₹ 100 of income goes (total " + total + ")"}
      </div>
      <div className="mt-1 flex h-8 w-full overflow-hidden rounded-md border border-zinc-200">
        {b.split.map((p) => (
          <div
            key={p.label}
            style={{ width: `${((p.pct / total) * 100).toFixed(2)}%`, backgroundColor: p.color }}
            title={`${p.label}: ${p.pct}`}
            className="flex items-center justify-center text-[11px] font-semibold text-white"
          >
            {p.pct}
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
        {b.split.map((p) => (
          <span key={p.label} className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: p.color }} />
            {p.label}
          </span>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-3 text-sm text-zinc-700">
          <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Capital needs</div>
          <p className="mt-1">{b.capital}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3 text-sm text-zinc-700">
          <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Number to watch</div>
          <p className="mt-1">{b.kpi}</p>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-zinc-800">
          <div className="text-xs font-semibold uppercase tracking-wide text-blue-700">The analyst&apos;s question</div>
          <p className="mt-1">{b.question}</p>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: pricing power lab                                         */
/* ------------------------------------------------------------------ */

const P0 = 100;
const COST0 = 70;
const Q0 = 1000;

export function PricingPowerLab() {
  const [rise, setRise] = useState(10);
  const [elas, setElas] = useState(0.8);
  const [shock, setShock] = useState(false);
  const cost = shock ? COST0 * 1.08 : COST0;
  const price = P0 * (1 + rise / 100);
  const vol = Math.max(0, Q0 * (1 - (elas * rise) / 100));
  const revenue = price * vol;
  const contrib = (price - cost) * vol;
  const hold = (P0 - cost) * Q0; // do nothing: keep price and volume
  const diff = contrib - hold;
  const holdRevenue = P0 * Q0;
  const margin = price > 0 ? ((price - cost) / price) * 100 : 0;
  const denom = price - cost;
  const breakEvenLoss = rise > 0 && denom > 0 ? (1 - (P0 - cost) / denom) * 100 : null;
  const volLossPct = (1 - vol / Q0) * 100;
  const maxBar = Math.max(contrib, hold, 1);
  return (
    <Figure
      title="Pricing power lab"
      caption={"A fictional firm sells 1,000 units at ₹ 100 with a variable cost of ₹ 70. Raise the price and see how much volume you lose. Volume falls by elasticity x the percentage price rise (a straight-line simplification)."}
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="Price rise" value={rise} onChange={setRise} min={0} max={30} step={1} format={(v) => `${v}%`} />
            <Slider
              label="Price elasticity"
              value={elas}
              onChange={setElas}
              min={0}
              max={3}
              step={0.1}
              format={(v) => v.toFixed(1)}
              hint="0 = customers ignore price; 3 = they flee"
            />
          </ControlGrid>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => setElas(0.3)}>
              Brand leader (0.3)
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setElas(2.5)}>
              Commodity seller (2.5)
            </Button>
            <Toggle label="Input costs rise 8%" checked={shock} onChange={setShock} />
          </div>
        </>
      }
    >
      <Readouts cols={4}>
        <Readout label="New price" value={`₹ ${price.toFixed(0)}`} />
        <Readout label="Units sold" value={money(vol)} sub={`${volLossPct.toFixed(0)}% fewer`} />
        <Readout label="Revenue" value={money(revenue)} sub={`was ${money(holdRevenue)}`} />
        <Readout
          label="Profit (price - cost) x units"
          value={money(contrib)}
          color={diff >= 0 ? C.green : C.red}
          sub={`vs ${money(hold)} if you do nothing`}
        />
      </Readouts>
      <div className="mt-4 space-y-2">
        <div>
          <div className="text-xs text-zinc-500">Profit if the firm changes nothing</div>
          <div className="h-5 rounded bg-zinc-100">
            <div className="h-5 rounded" style={{ width: `${((hold / maxBar) * 100).toFixed(2)}%`, backgroundColor: C.blue }} />
          </div>
        </div>
        <div>
          <div className="text-xs text-zinc-500">Profit after the price move</div>
          <div className="h-5 rounded bg-zinc-100">
            <div
              className="h-5 rounded"
              style={{ width: `${((contrib / maxBar) * 100).toFixed(2)}%`, backgroundColor: diff >= 0 ? C.green : C.red }}
            />
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm text-zinc-700">
        {diff >= 0 ? (
          <>
            The price rise pays: profit moves by <b>{(diff >= 0 ? "+" : "") + money(diff)}</b>. Each unit now earns{" "}
            {"₹ "}
            {(price - cost).toFixed(1)} ({margin.toFixed(0)}% margin). This is pricing power at work.
          </>
        ) : (
          <>
            The price rise backfires: profit moves by <b>{money(diff)}</b>. Customers left faster than the extra margin
            could pay for. This firm has little pricing power at this elasticity.
          </>
        )}
        {breakEvenLoss !== null ? (
          <>
            {" "}
            At this price, the firm can lose up to <b>{breakEvenLoss.toFixed(1)}%</b> of its volume before the rise stops paying.
          </>
        ) : null}
      </p>
      <p className="mt-2 text-xs text-zinc-500">
        {shock
          ? "With input costs up 8%, doing nothing already costs profit. A firm with pricing power passes the extra cost to customers; a commodity seller cannot."
          : "Switch on the cost rise to see why pricing power matters most when costs climb."}{" "}
        In Excel: =(B1*(1+B2)-B3)*B4*(1-B5*B2) with price in B1, rise in B2, cost in B3, units in B4, elasticity in B5.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3a: match the advantage                                      */
/* ------------------------------------------------------------------ */

const ADV = [
  "Product features (R&D, innovation)",
  "Lower price backed by a low cost base",
  "Better execution",
  "Leadership or brand pricing power",
  "A price cut with no cost edge (not sustainable)",
];

const ADV_CASES: { text: string; a: number; why: string }[] = [
  {
    text: "Aarna Pumps launches a pump that uses 20% less power and files new patents every year.",
    a: 0,
    why: "Better product features, built on R&D and a culture of innovation. The analyst must check the data, not the marketing claim.",
  },
  {
    text: "Konark Steel's mills sit beside its ore mine. Its cost per tonne is below every rival's, so it can cut prices and still earn a profit.",
    a: 1,
    why: "Competitive pricing is sustainable only with a low-cost advantage. Rivals with higher costs cannot follow the cut.",
  },
  {
    text: "Mithila Snacks has met its sales plan five years running and reaches villages across the country through one tightly run network.",
    a: 2,
    why: "Execution is judged from the track record of the company and its management.",
  },
  {
    text: "Smaller makers of a chemical set their prices by copying the price list of Vindhya Chemicals, the biggest player.",
    a: 3,
    why: "Natural leadership in the industry lets a firm set price independently. Others follow.",
  },
  {
    text: "Shoppers in Pune pay 25% more for Surabhi Sweets even when cheaper shops stand next door.",
    a: 3,
    why: "Strong brand affinity is a company-specific source of pricing power.",
  },
  {
    text: "Nirmal Tiles sells 15% below rivals, but its plants cost more per tile than theirs.",
    a: 4,
    why: "Rivals can copy the cut, and Nirmal's higher cost makes the low price hard to hold. Low price works only with a low cost base.",
  },
];

export function AdvantageMatch() {
  const [ans, setAns] = useState<(number | null)[]>(ADV_CASES.map(() => null));
  const right = ans.filter((a, i) => a === ADV_CASES[i].a).length;
  const done = ans.filter((a) => a !== null).length;
  return (
    <Figure
      title="Match the advantage"
      caption="Read each firm and choose the source of its edge. You see the answer at once."
    >
      <Readouts cols={2}>
        <Readout label="Answered" value={`${done} / ${ADV_CASES.length}`} />
        <Readout label="Correct" value={`${right}`} color={C.green} />
      </Readouts>
      <div className="mt-3 space-y-4">
        {ADV_CASES.map((cs, i) => {
          const a = ans[i];
          return (
            <div key={cs.text} className="rounded-lg border border-zinc-200 bg-white p-3">
              <p className="text-sm text-zinc-800">{cs.text}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ADV.map((label, k) => {
                  const chosen = a === k;
                  const good = a !== null && k === cs.a;
                  const bad = chosen && k !== cs.a;
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={a !== null}
                      onClick={() => setAns((p) => p.map((v, j) => (j === i ? k : v)))}
                      className="rounded-md border px-2 py-1 text-xs font-medium text-zinc-800 disabled:cursor-default"
                      style={{
                        borderColor: good ? C.green : bad ? C.red : "#d4d4d8",
                        backgroundColor: good ? "#dcfce7" : bad ? "#fee2e2" : "#ffffff",
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {a !== null ? <p className="mt-2 text-xs text-zinc-600">{cs.why}</p> : null}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <Button size="sm" variant="ghost" onClick={() => setAns(ADV_CASES.map(() => null))}>
          Reset
        </Button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* generic sort-into-buckets figure                                    */
/* ------------------------------------------------------------------ */

type SortItem = { t: string; b: number; why: string };
type Bucket = { label: string; sub: string; color: string };

function Sorter({
  title,
  caption,
  items,
  buckets,
  gridClass,
}: {
  title: string;
  caption: string;
  items: SortItem[];
  buckets: Bucket[];
  gridClass: string;
}) {
  const [place, setPlace] = useState<number[]>(items.map(() => -1));
  const [sel, setSel] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const unplaced = place.filter((p) => p === -1).length;
  const right = place.filter((p, i) => p === items[i].b).length;

  function put(b: number) {
    if (sel === null || checked) return;
    const k = sel;
    setPlace((p) => p.map((v, i) => (i === k ? b : v)));
    setSel(null);
  }
  function back(i: number) {
    if (checked) return;
    setPlace((p) => p.map((v, j) => (j === i ? -1 : v)));
  }
  function chip(i: number, inBucket: boolean) {
    const it = items[i];
    const ok = checked && place[i] === it.b;
    const wrong = checked && place[i] !== it.b;
    return (
      <button
        key={it.t}
        type="button"
        onClick={() => (inBucket ? back(i) : setSel(sel === i ? null : i))}
        className="rounded-md border px-2 py-1 text-left text-xs text-zinc-800"
        style={{
          borderColor: ok ? C.green : wrong ? C.red : sel === i ? C.blue : "#d4d4d8",
          backgroundColor: ok ? "#dcfce7" : wrong ? "#fee2e2" : sel === i ? "#dbeafe" : "#ffffff",
        }}
      >
        {it.t}
      </button>
    );
  }

  return (
    <Figure title={title} caption={caption}>
      <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {unplaced > 0 ? `To place (${unplaced}): tap one, then tap a box` : "All placed"}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {items.map((_, i) => (place[i] === -1 ? chip(i, false) : null))}
        </div>
      </div>
      <div className={`mt-3 grid gap-3 ${gridClass}`}>
        {buckets.map((bk, b) => (
          <div
            key={bk.label}
            role="button"
            tabIndex={0}
            onClick={() => put(b)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") put(b);
            }}
            className="min-h-24 cursor-pointer rounded-lg border-2 bg-white p-2"
            style={{ borderColor: bk.color }}
          >
            <div className="text-sm font-bold" style={{ color: bk.color }}>
              {bk.label}
            </div>
            <div className="text-[11px] text-zinc-500">{bk.sub}</div>
            <div className="mt-2 flex flex-col items-start gap-1.5">
              {items.map((_, i) => (place[i] === b ? chip(i, true) : null))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => setChecked(true)} disabled={checked || unplaced === items.length}>
          Check answers
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setPlace(items.map(() => -1));
            setSel(null);
            setChecked(false);
          }}
        >
          Reset
        </Button>
        {checked ? (
          <span className="text-sm font-semibold text-zinc-800">
            {right} of {items.length} correct
          </span>
        ) : null}
      </div>
      {checked ? (
        <ul className="mt-3 space-y-1 text-xs text-zinc-600">
          {items.map((it, i) =>
            place[i] !== it.b ? (
              <li key={it.t}>
                <b>{it.t}</b> belongs in <b>{buckets[it.b].label}</b>. {it.why}
              </li>
            ) : null,
          )}
        </ul>
      ) : null}
    </Figure>
  );
}

/* Figure 3b: SWOT sorter. b: 0 Strength, 1 Weakness, 2 Opportunity, 3 Threat */
export const SWOT_ITEMS: SortItem[] = [
  { t: "Net debt is low and cash covers two years of costs", b: 0, why: "A strong financial position is an internal strength." },
  { t: "One carmaker buys 60% of its output", b: 1, why: "High customer concentration sits inside the company, so it is a weakness, not a threat." },
  { t: "A recession is cutting car sales", b: 3, why: "A downturn is an external event that hurts many firms: a threat." },
  { t: "Carmakers are shifting sourcing away from China to Indian suppliers", b: 2, why: "A shift in sourcing is an external event that can speed up growth: an opportunity." },
  { t: "It owns patents on a fuel-saving valve", b: 0, why: "Valuable intellectual property is an internal strength." },
  { t: "A proposed law would ban a material used in its main product", b: 3, why: "A regulatory headwind comes from outside: a threat." },
  { t: "It has never sold abroad, though export demand is rising", b: 1, why: "Lack of experience in a new environment is an internal weakness." },
  { t: "A weak rival is shutting down and its dealers are free to switch", b: 2, why: "Adverse conditions for a rival open room to gain share: an opportunity." },
  { t: "No single customer gives it more than 10% of sales", b: 0, why: "Low customer concentration is an internal strength." },
  { t: "A big tax dispute may cost it a large sum if lost", b: 1, why: "A significant legal case is internal and can distract and drain the company: a weakness." },
  { t: "The government opens the sector to new entrants", b: 3, why: "Deregulation lowers entry barriers and brings more competition: a threat." },
  { t: "A new battery standard opens a fresh product line it can supply", b: 2, why: "Technology or regulation changes outside the firm can open new business: an opportunity." },
];

export function SwotSorter() {
  return (
    <Sorter
      title="SWOT sorter: Bhadra Auto Components Ltd"
      caption="Strengths and weaknesses are inside the company; opportunities and threats come from outside. Tap a fact, then tap the box where it belongs."
      items={SWOT_ITEMS}
      buckets={[
        { label: "Strengths", sub: "inside, helpful", color: C.green },
        { label: "Weaknesses", sub: "inside, harmful", color: C.orange },
        { label: "Opportunities", sub: "outside, helpful", color: C.blue },
        { label: "Threats", sub: "outside, harmful", color: C.red },
      ]}
      gridClass="grid-cols-1 sm:grid-cols-2"
    />
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: governance red-flag detector                              */
/* ------------------------------------------------------------------ */

export type GovItem = { t: string; short: string; flag: boolean; why: string };

export const GOV_ITEMS: GovItem[] = [
  {
    t: "The chairman of the board is also the managing director and CEO. The company is among the 1,000 largest listed companies.",
    short: "Chairman is also the CEO",
    flag: true,
    why: "For the top 1,000 listed companies, SEBI requires the chairman's role to be separate from the MD/CEO. The CEO answers to the board, so he should not chair it.",
  },
  {
    t: "The audit committee has 6 members and 4 of them are independent.",
    short: "Audit committee 4 of 6 independent",
    flag: false,
    why: "4 of 6 is exactly two-thirds, which meets the SEBI minimum of at least two-thirds.",
  },
  {
    t: "Promoters have pledged 64% of their shares to lenders.",
    short: "Promoters pledged 64% of their shares",
    flag: true,
    why: "Pledging is a normal way to raise funds, but a high pledged share is risky: a price fall can wipe out the lender's margin and force a sale, which pushes the price down further.",
  },
  {
    t: "The audit firm earns about 4% of its total income from this group, for all services.",
    short: "Auditor earns 4% of its income from the group",
    flag: false,
    why: "The test is whether the auditor's fees from the group are below 10% of its overall income. 4% passes.",
  },
  {
    t: "The company has had three different CFOs in four years.",
    short: "Three CFOs in four years",
    flag: true,
    why: "Frequent churn at the top suggests trouble in control, or disagreement over accounts. An analyst treats it as a warning to investigate, not as proof of wrongdoing.",
  },
  {
    t: "The board has 9 directors, of whom 3 are independent. The chairman is an executive director.",
    short: "Board 3 of 9 independent, executive chairman",
    flag: true,
    why: "With an executive chairman, at least 50% of the board must be independent: 5 of 9. Here it is 3 of 9, about 33%.",
  },
  {
    t: "A sale of goods to a promoter-owned firm at market price was placed before the audit committee, with the reasoning disclosed.",
    short: "Arm's-length related-party sale reviewed by audit committee",
    flag: false,
    why: "Related-party deals must come before the audit committee, and a deal that is not arm's length needs a justification. This one is at market price and fully disclosed.",
  },
  {
    t: "Quarterly results were filed late twice this year.",
    short: "Results filed late twice",
    flag: true,
    why: "A management in full control meets regulatory deadlines. Repeated lateness suggests it is not in control, and it is also a red flag on integrity.",
  },
  {
    t: "The same audit firm has audited the company for 9 years without a change.",
    short: "Same auditor for 9 years",
    flag: true,
    why: "Auditors are to be rotated once in five years so that anything hidden in connivance with management can come to light.",
  },
  {
    t: "The remuneration committee has only non-executive directors and an independent director as chairman.",
    short: "Remuneration committee: non-executives, independent chair",
    flag: false,
    why: "SEBI asks for all members to be non-executive and the chairman to be independent. This meets it.",
  },
  {
    t: "Raw material is bought from a promoter's firm at prices well above the market rate, and the report gives no reason.",
    short: "Costly purchases from a promoter's firm, no reason given",
    flag: true,
    why: "A related-party deal that is not at arm's length can move money from minority shareholders to the promoter group. The company must justify it, and here it does not.",
  },
  {
    t: "Management gives yearly sales and profit guidance and has met it in each of the last five years.",
    short: "Guidance met five years running",
    flag: false,
    why: "Giving guidance and meeting it is a sign that management controls the business. It is a positive.",
  },
  {
    t: "The committee that selects independent directors includes the MD and the promoter's son.",
    short: "Executives sit on the committee that picks independent directors",
    flag: true,
    why: "Independent directors are most independent when executives have no role in choosing them. The nomination committee should ideally be entirely independent directors.",
  },
];

export function GovernanceFlags() {
  const [flags, setFlags] = useState<boolean[]>(GOV_ITEMS.map(() => false));
  const [checked, setChecked] = useState(false);
  const total = GOV_ITEMS.filter((g) => g.flag).length;
  const hit = GOV_ITEMS.filter((g, i) => g.flag && flags[i]).length;
  const miss = GOV_ITEMS.filter((g, i) => g.flag && !flags[i]).length;
  const falseAlarm = GOV_ITEMS.filter((g, i) => !g.flag && flags[i]).length;
  return (
    <Figure
      title="Governance red-flag detector: Tungabhadra Polymers Ltd"
      caption="A fictional annual-report summary. Tap the facts that worry you, then check. Some facts are fine on purpose: a good analyst does not cry wolf."
    >
      <ul className="space-y-2">
        {GOV_ITEMS.map((g, i) => {
          const on = flags[i];
          const good = checked && g.flag === on;
          const bad = checked && g.flag !== on;
          return (
            <li key={g.t}>
              <button
                type="button"
                disabled={checked}
                onClick={() => setFlags((p) => p.map((v, j) => (j === i ? !v : v)))}
                className="flex w-full items-start gap-2 rounded-lg border p-2 text-left text-sm text-zinc-800 disabled:cursor-default"
                style={{
                  borderColor: good ? C.green : bad ? C.red : on ? C.orange : "#e4e4e7",
                  backgroundColor: good ? "#f0fdf4" : bad ? "#fef2f2" : on ? "#fff7ed" : "#ffffff",
                }}
              >
                <span aria-hidden="true" className="mt-0.5 text-base">
                  {on ? "⚑" : "⚐"}
                </span>
                <span>
                  {g.t}
                  {checked ? (
                    <span className="mt-1 block text-xs text-zinc-600">
                      <b>{g.flag ? "Red flag. " : "Not a red flag. "}</b>
                      {g.why}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => setChecked(true)} disabled={checked}>
          Check my flags
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setFlags(GOV_ITEMS.map(() => false));
            setChecked(false);
          }}
        >
          Reset
        </Button>
      </div>
      {checked ? (
        <div className="mt-3">
          <Readouts cols={3}>
            <Readout label="Red flags caught" value={`${hit} / ${total}`} color={C.green} />
            <Readout label="Missed" value={`${miss}`} color={miss > 0 ? C.red : C.green} />
            <Readout label="False alarms" value={`${falseAlarm}`} color={falseAlarm > 0 ? C.orange : C.green} />
          </Readouts>
        </div>
      ) : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 5: credit rating ladder, history, ESG sorter, risk cards      */
/* ------------------------------------------------------------------ */

const HISTORY = [
  {
    id: "a",
    name: "Penna Textiles Ltd",
    years: [
      { y: "FY22", r: "BBB", concern: "Debt is high against profit; one customer gives 40% of sales." },
      { y: "FY23", r: "BBB+", concern: "Debt is still high; customer concentration has fallen to 25%." },
      { y: "FY24", r: "A-", concern: "Debt has been cut with fresh equity; customer concentration is below 15%." },
    ],
  },
  {
    id: "b",
    name: "Godavari Logistics Ltd",
    years: [
      { y: "FY22", r: "A", concern: "Heavy borrowing for new warehouses; slow collection from clients." },
      { y: "FY23", r: "A-", concern: "Heavy borrowing and slow collection from clients; no plan shared." },
      { y: "FY24", r: "BBB+", concern: "The same two concerns, now worse; the rating agency notes no corrective steps." },
    ],
  },
];

export function RatingLadder() {
  const [mode, setMode] = useState("ladder");
  const [k, setK] = useState(7);
  const [h, setH] = useState("a");
  const [yi, setYi] = useState(0);
  const [guess, setGuess] = useState<string | null>(null);
  const rating = LADDER[k];
  const ig = k <= IG_LAST;
  const hist = HISTORY.find((x) => x.id === h) ?? HISTORY[0];
  const yr = hist.years[Math.min(yi, hist.years.length - 1)];
  function down() {
    setK((v) => Math.min(LADDER.length - 1, v + 1));
  }
  function up() {
    setK((v) => Math.max(0, v - 1));
  }
  return (
    <Figure
      title="Credit rating ladder and rating history"
      caption="Ratings measure a borrower's ability to repay debt. Move a company up and down the ladder, then read two fictional rating histories."
    >
      <Segmented
        options={[
          { value: "ladder", label: "Ladder" },
          { value: "history", label: "History" },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === "ladder" ? (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={up} disabled={k === 0}>
              Upgrade one notch
            </Button>
            <Button size="sm" variant="secondary" onClick={down} disabled={k === LADDER.length - 1}>
              Downgrade one notch
            </Button>
            <span className="text-sm text-zinc-700">
              Now rated <b>{rating}</b>
            </span>
          </div>
          <div className="mt-3 grid grid-cols-6 gap-1 sm:grid-cols-9">
            {LADDER.map((r, i) => (
              <button
                key={r}
                type="button"
                onClick={() => setK(i)}
                className="rounded border px-1 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: i === k ? C.ink : "#d4d4d8",
                  backgroundColor: i === k ? C.ink : i <= IG_LAST ? "#dcfce7" : "#fee2e2",
                  color: i === k ? "#ffffff" : "#27272a",
                }}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">
            Green: investment grade (BBB- and above). Red: below investment grade.
          </div>
          <div
            className="mt-3 rounded-lg border p-3 text-sm text-zinc-800"
            style={{ borderColor: ig ? C.green : C.red, backgroundColor: ig ? "#f0fdf4" : "#fef2f2" }}
          >
            <b>{rating}</b>: {BAND_MEANING[bandOf(rating)]}{" "}
            {ig
              ? "Investment grade: lenders see a good chance of being repaid."
              : "Below investment grade: many debt investors avoid it, and borrowing costs more."}
            <div className="mt-1 text-xs text-zinc-600">
              A downgrade means the agency sees the borrower&apos;s ability to service debt weakening. For a shareholder,
              that is more financial risk, a higher cost of borrowing and a higher return demanded from the equity.
              {k === IG_LAST + 1
                ? " This notch is the first below the investment-grade line: crossing it is a serious signal."
                : ""}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <Segmented
            label="Company"
            options={HISTORY.map((x) => ({ value: x.id, label: x.name }))}
            value={h}
            onChange={(v) => {
              setH(v);
              setYi(0);
              setGuess(null);
            }}
          />
          <div className="mt-3 flex gap-2">
            {hist.years.map((y, i) => (
              <button
                key={y.y}
                type="button"
                onClick={() => setYi(i)}
                className="rounded border px-3 py-1 text-sm font-semibold"
                style={{
                  borderColor: i === yi ? C.ink : "#d4d4d8",
                  backgroundColor: i === yi ? C.ink : "#ffffff",
                  color: i === yi ? "#ffffff" : "#27272a",
                }}
              >
                {y.y}
              </button>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-3 text-sm text-zinc-800">
            <b>
              {yr.y}: rated {yr.r}
            </b>
            <p className="mt-1">Key concerns noted by the agency: {yr.concern}</p>
          </div>
          <div className="mt-3 text-sm text-zinc-800">
            After reading all three years: did this management respond to the agency&apos;s feedback?
          </div>
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setGuess("yes")}>
              Yes, it responded
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setGuess("no")}>
              No, it did not
            </Button>
          </div>
          {guess !== null ? (
            <p className="mt-2 text-sm text-zinc-700">
              {(guess === "yes") === (h === "a") ? "Right. " : "Not quite. "}
              {h === "a"
                ? "The concerns shrank year by year and the rating rose: the management acted on feedback."
                : "The same concerns were repeated and worsened, and the rating slid: the management did not act on feedback."}
            </p>
          ) : null}
        </div>
      )}
    </Figure>
  );
}

export const ESG_ITEMS: SortItem[] = [
  { t: "Carbon emissions per tonne of output", b: 0, why: "How the company's activity affects the environment: Environmental." },
  { t: "Gender balance and human-rights policy in its supply chain", b: 1, why: "Human rights and gender equality are Social factors." },
  { t: "Independent directors on the board", b: 2, why: "Board structure is a Governance matter." },
  { t: "Pollution from its factory waste", b: 0, why: "Pollution is an Environmental factor." },
  { t: "Safe work conditions and community programmes", b: 1, why: "Social development and treatment of people: Social." },
  { t: "Fair treatment of minority shareholders in related-party deals", b: 2, why: "Protecting minority shareholders is Governance." },
  { t: "Use of water and energy in its plants", b: 0, why: "Resource use is Environmental." },
  { t: "Disclosure of auditor fees and director pay", b: 2, why: "Transparency and independence checks are Governance." },
];

export function EsgSorter() {
  return (
    <Sorter
      title="ESG sorter"
      caption="Sort each item under Environmental, Social or Governance. Investors use the ESG filter to shortlist; they still do the usual analysis after."
      items={ESG_ITEMS}
      buckets={[
        { label: "Environmental", sub: "effect on nature", color: C.green },
        { label: "Social", sub: "people and society", color: C.orange },
        { label: "Governance", sub: "how it is run", color: C.violet },
      ]}
      gridClass="grid-cols-1 sm:grid-cols-3"
    />
  );
}

const RISKS = [
  { name: "Currency risk", ask: "Cheap foreign loans look good until the rupee falls: what do repayments cost then?" },
  { name: "Regulatory risk", ask: "Could a new rule or a ban hit the main product?" },
  { name: "Competition risk", ask: "What if a new rival, or a deregulated sector, brings in more players?" },
  { name: "Concentration risk", ask: "What if the one big customer or supplier leaves?" },
  { name: "Execution risk", ask: "Has the management ever delivered a project like this before?" },
  { name: "Financial risk", ask: "How much debt is there, and what if profits slip for a year?" },
  { name: "Technology risk", ask: "Could a new technology make the product less needed?" },
  { name: "Key-person risk", ask: "Who decides, and what happens if that person leaves?" },
];

export function RiskCards() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Figure
      title="What could go wrong?"
      caption="The analyst keeps asking this question. Tap a risk card to see the question it raises. A promoter who says nothing can go wrong is a red flag in itself."
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RISKS.map((r, i) => (
          <button
            key={r.name}
            type="button"
            onClick={() => setOpen(open === i ? null : i)}
            className="rounded-lg border p-2 text-left text-xs text-zinc-800"
            style={{
              borderColor: open === i ? C.blue : "#d4d4d8",
              backgroundColor: open === i ? "#eff6ff" : "#ffffff",
            }}
          >
            <div className="font-semibold">{r.name}</div>
            {open === i ? <div className="mt-1 text-zinc-600">{r.ask}</div> : null}
          </button>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Exam drill                                                          */
/* ------------------------------------------------------------------ */

type Fact = readonly [string, string, string, string, string, string];

const FACTS: Fact[] = [
  ["In a SWOT analysis, which two parts are internal to the company?", "Strengths and weaknesses", "Opportunities and threats", "Strengths and threats", "Weaknesses and opportunities", "None: all four are external"],
  ["High customer concentration is classified in SWOT as a", "Weakness", "Threat", "Opportunity", "Strength", "Factor that SWOT ignores"],
  ["An economic recession that hurts many businesses is classified as a", "Threat", "Weakness", "Opportunity", "Strength", "Internal risk"],
  ["Support from a parent company or the government is classified as a", "Strength", "Weakness", "Threat", "Opportunity", "Governance risk"],
  ["A rule change that removes entry barriers and invites more competition is a", "Threat", "Strength", "Weakness", "Opportunity", "Internal risk"],
  ["For an external equity analyst, which SWOT approach fits the usual E-I-C order better?", "Find opportunities and threats first, then the strengths and weaknesses that matter", "Find strengths and weaknesses first, then match opportunities and threats", "Find only strengths", "Find only threats", "Skip SWOT and use ratios alone"],
  ["Which statement about pricing power is correct?", "It is the ability to set and charge the price of its products independently", "It is the ability to lower prices below rivals", "It is the ability to borrow cheaply", "It is the ability to raise equity at a premium", "It is the size of the sales team"],
  ["Which is a company-specific driver of pricing power?", "Brand affinity among customers", "Intensity of competition in the industry", "Price elasticity of the product", "How commoditised the product is", "Level of the stock index"],
  ["Which is an industry-level driver of pricing power?", "How commoditised the product is", "Brand loyalty of one company's customers", "A firm's own cost base", "A firm's natural leadership", "A firm's board size"],
  ["Why does a low-cost base protect a firm's low-price strategy?", "Higher-cost rivals cannot follow the price cut without losing money", "Customers always prefer low prices", "It removes the need for R&D", "It lowers the tax rate", "It raises the price elasticity"],
  ["A firm with strong pricing power can usually", "Pass on a rise in input costs to customers", "Ignore its competitors fully", "Avoid all regulation", "Raise debt without limit", "Stop spending on its brand"],
  ["Which is one of the three areas of differentiation named for competitive advantage?", "Better execution", "Higher promoter holding", "Larger board size", "Lower credit rating", "More analyst meetings"],
  ["Competing on a lower price is sustainable only if the firm has", "A low-cost advantage", "A famous chairman", "A large advertising budget", "A high credit rating", "Many retail shareholders"],
  ["Product differentiation needs a firm to have strong", "R&D and a culture of innovation", "Related-party deals", "Pledged promoter shares", "Auditor rotation", "A large board"],
  ["An analyst judging a product advantage should rely on", "Data that substantiates the claim", "The company's advertising", "The promoter's statements", "The share price rise", "Media buzz"],
  ["The best way to study a company's execution ability is to look at", "The past track record of the company and its management", "The size of the head office", "The number of directors", "The dividend yield alone", "The auditor's name"],
  ["The first question in an analyst's checklist about a company is", "Do I understand the business?", "What is the target price?", "Is the stock cheap?", "What will the next dividend be?", "Who are the auditors?"],
  ["For retail companies, important operating parameters include", "Footfalls and same-store sales", "NII and NIM", "ARPU", "Average room tariff", "Tonnes of cement sold"],
  ["For banks, the important parameters are", "Net Interest Income (NII) and Net Interest Margin (NIM)", "Footfalls", "ARPU", "Average room tariff", "Same-store sales"],
  ["For telecom companies, a key parameter is", "Average Revenue Per User (ARPU)", "NIM", "Same-store sales", "Average room tariff", "Footfalls"],
  ["For hotels, a key parameter is", "Average room tariff", "ARPU", "NIM", "Same-store sales", "NII"],
  ["Agency risk arises because", "Owners and managers are different people, and managers may put their own interests first", "Auditors are too independent", "Shares are listed on two exchanges", "Promoters hold too few shares", "Directors are paid in cash"],
  ["Why do analysts study governance structure instead of judging a manager's integrity directly?", "Integrity is almost impossible to assess, and accusing someone without evidence is improper", "Integrity does not affect returns", "Regulation forbids analysts from meeting management", "Structure is easier to hide", "Integrity is fully visible in the accounts"],
  ["If the chairman is an executive director, SEBI requires independent directors to be at least", "50% of the board", "One-third of the board", "Two-thirds of the board", "25% of the board", "All of the board"],
  ["If the chairman is not an executive director, independent directors must be at least", "One-third of the board", "50% of the board", "Two-thirds of the board", "10% of the board", "All of the board"],
  ["Separating the chairman's role from the MD/CEO is mandated for", "The top 1,000 listed companies", "All unlisted companies", "The top 100 listed companies", "Only banks", "Only family-owned firms"],
  ["A good test of auditor independence is that fees from the group are below", "10% of the auditor's overall income", "50% of the auditor's income", "1% of the company's sales", "25% of the company's profit", "Rs 1 crore"],
  ["Auditors should ideally be rotated", "Once in five years", "Every year", "Once in ten years", "Never", "Every two years"],
  ["SEBI requires the audit committee to have independent directors forming at least", "Two-thirds of its members", "One-third of its members", "Half of its members", "One member", "All of its members"],
  ["SEBI's rule for the remuneration committee is that", "All members are non-executive and the chair is an independent director", "All members are executives", "The promoter chairs it", "It has only the CEO", "It has no independent director"],
  ["Related-party transactions must be", "Placed before the audit committee, with a justification if not at arm's length", "Hidden from minority shareholders", "Approved by the auditor alone", "Banned in all cases", "Reported only to the promoter"],
  ["The nomination committee for independent directors should ideally consist of", "Independent directors only", "Executive directors only", "The MD and CEO", "The promoter group", "Auditors"],
  ["Why must all income an independent director earns from the company be disclosed?", "So shareholders can judge how independent the director really is", "To raise the director's pay", "To reduce the audit fee", "To help the promoter vote", "To avoid filing results"],
  ["SEBI's corporate governance rules are best described as", "Minimum standards that some firms exceed", "The best possible standard", "Optional guidance", "Only for banks", "Applicable only to promoters"],
  ["A high share of promoter shares pledged is risky mainly because", "A price fall can force lenders to sell, pushing the price down further", "Pledging is illegal", "It raises the dividend", "It cuts the company's debt", "It lowers promoter control"],
  ["When shares are pledged, the 'haircut' means the lender", "Lends less than the market value of the shares", "Lends more than the market value", "Takes ownership at once", "Charges no interest", "Votes the shares"],
  ["Keyman risk is highest when", "Decision-making is concentrated in a few top people", "Decisions are widely delegated", "A succession plan exists", "The board is large", "The auditor is rotated"],
  ["Repeated late filing of regulatory reports suggests", "Management may not be in full control, and raises an integrity concern", "Strong governance", "A rating upgrade", "Low debt", "A good guidance record"],
  ["A management that regularly meets its own guidance suggests", "Better control over the business", "Weak governance", "High pledging", "A weak balance sheet", "Related-party abuse"],
  ["A credit rating is an opinion on a borrower's", "Ability to service its debt obligations", "Profit growth", "Share price", "Dividend payout", "Size of its board"],
  ["Why does a credit rating matter to equity investors?", "Lenders are paid before shareholders, so it signals financial risk", "Equity holders are paid first", "Ratings set the share price", "Ratings only matter to banks", "Ratings predict the dividend"],
  ["Reading the history of a firm's ratings and the concerns cited reveals", "How responsive management is to external feedback", "The next dividend", "The exact share price", "The auditor's fee", "The number of employees"],
  ["In the ESG framework, 'G' stands for", "Governance", "Growth", "Government", "Gearing", "Gross margin"],
  ["Investors using an ESG filter normally", "Shortlist companies, then do the regular analysis", "Buy every shortlisted company", "Ignore profits", "Ignore governance", "Avoid listed firms"],
  ["The BRSR reporting framework applies, from FY2023, to", "The top 1,000 listed companies", "All unlisted companies", "The top 100 banks", "Only foreign companies", "Only PSUs"],
  ["Which source is the most easily available, reliable and consistent for company information?", "Annual and quarterly reports", "Social-media posts", "Rumours from brokers", "Chat groups", "Advertisements"],
  ["Which government website can an analyst use for company filings?", "Ministry of Corporate Affairs website", "Ministry of Tourism website", "Election Commission website", "Railway timetable site", "Passport office site"],
  ["A promoter who says nothing could go wrong in the business is best seen as", "Someone who does not know what he does not know", "A sign of strong governance", "A positive for the rating", "A hedge against risk", "A reason to buy"],
  ["Which unlikely events should a SWOT list include?", "Only those with a reasonable probability of happening", "All possible black-swan events", "Only past events", "None", "Only events that help the firm"],
];

const NOTCH_TEXT = [
  "Investment grade; weaker ability to repay than last year",
  "Investment grade; stronger ability to repay than last year",
  "Below investment grade; weaker ability to repay than last year",
  "Below investment grade; stronger ability to repay than last year",
];

const COMPANIES = [
  "Bhadra Auto Components",
  "Kaveri Foods",
  "Sahyadri Cement",
  "Tunga Pharma",
  "Penna Textiles",
  "Godavari Logistics",
];

const MOAT_NAMES = [
  "Product differentiation",
  "Competitive pricing backed by low cost",
  "Better execution",
  "Leadership or brand pricing power",
];

const MOAT_FACTS: [number, string][] = [
  [0, "its R&D team brings out a better-featured product every year, protected by patents"],
  [0, "its products have functions rivals cannot match, and it spends heavily on innovation"],
  [1, "its plants have the lowest cost per unit in the industry, so it can cut prices and still earn a profit"],
  [1, "its costs are far below rivals', so they cannot match its price cuts without making a loss"],
  [2, "it has met its sales plan for six years and its focused sales push has beaten every rival's"],
  [2, "its clear communication with customers and tight sales execution have won it share from rivals with similar products"],
  [3, "smaller rivals set their prices by looking at its price list"],
  [3, "customers pay a premium for its brand even when similar products cost less"],
];

function caseLet(rng: Rng, force?: number): DrillQuestion {
  return { ...caseLetPart(rng, force), caselet: true };
}

function caseLetPart(rng: Rng, force?: number): DrillQuestion {
  const co = pick(rng, COMPANIES);
  const moat = pick(rng, MOAT_FACTS);
  const swot = pick(rng, SWOT_ITEMS);
  const flagged = pick(rng, GOV_ITEMS.filter((g) => g.flag));
  const fine = GOV_ITEMS.filter((g) => !g.flag);
  const f1 = pick(rng, fine);
  const f2 = pick(
    rng,
    fine.filter((g) => g !== f1),
  );
  const govLines = [flagged, f1, f2].sort((a, b) => (a.short < b.short ? -1 : 1));
  const k = ri(rng, 1, 16);
  const downgrade = rng() < 0.5;
  const prevIdx = downgrade ? k - 1 : k + 1;
  const profile = (
    <div className="space-y-1 text-sm">
      <div className="font-semibold">Case: {co} Ltd</div>
      <ul className="list-disc space-y-0.5 pl-5">
        <li>Edge: {moat[1]}.</li>
        <li>Analyst note: {swot.t}.</li>
        {govLines.map((g) => (
          <li key={g.short}>Annual report: {g.t}</li>
        ))}
        <li>
          Rating: {LADDER[k]} this year, {LADDER[prevIdx]} last year.
        </li>
      </ul>
    </div>
  );
  const which = force ?? ri(rng, 0, 3);
  if (which === 0) {
    const ch = choices<string>(rng, MOAT_NAMES[moat[0]], MOAT_NAMES.filter((_, i) => i !== moat[0]).concat(["Regulatory protection"]));
    return {
      prompt: (
        <>
          {profile}
          <p className="mt-2">Which source of advantage does the profile describe?</p>
        </>
      ),
      options: ch.options,
      answer: ch.answer,
      solution: `${MOAT_NAMES[moat[0]]}: ${moat[1]}.`,
    };
  }
  if (which === 1) {
    const names = ["Strength", "Weakness", "Opportunity", "Threat"];
    const ch = choices<string>(rng, names[swot.b], names.filter((_, i) => i !== swot.b));
    return {
      prompt: (
        <>
          {profile}
          <p className="mt-2">{"In a SWOT analysis, the analyst note “" + swot.t + "” is a"}</p>
        </>
      ),
      options: ch.options,
      answer: ch.answer,
      solution: `${names[swot.b]}. ${swot.why}`,
    };
  }
  if (which === 2) {
    const none = "None of these is a red flag";
    const ch = choices<string>(rng, flagged.short, [f1.short, f2.short, none, "All three are red flags"]);
    return {
      prompt: (
        <>
          {profile}
          <p className="mt-2">Which of the annual-report facts is a governance red flag?</p>
        </>
      ),
      options: ch.options,
      answer: ch.answer,
      solution: `${flagged.short}. ${flagged.why}`,
    };
  }
  const ig = k <= IG_LAST;
  const correct = NOTCH_TEXT[(ig ? 0 : 2) + (downgrade ? 0 : 1)];
  const ch = choices<string>(rng, correct, NOTCH_TEXT.filter((t) => t !== correct));
  return {
    prompt: (
      <>
        {profile}
        <p className="mt-2">What does the company&apos;s rating say?</p>
      </>
    ),
    options: ch.options,
    answer: ch.answer,
    solution: `${LADDER[k]} is ${ig ? "investment grade (BBB- or better)" : "below investment grade (BB+ or lower)"}. The move from ${LADDER[prevIdx]} is ${downgrade ? "a downgrade, so the ability to repay has weakened" : "an upgrade, so the ability to repay has strengthened"}.`,
  };
}

function boardQ(rng: Rng): DrillQuestion {
  const kind = ri(rng, 0, 2);
  if (kind === 0) {
    const n = pick(rng, [8, 10, 12, 14, 16, 20]);
    const need = n / 2;
    const ch = choices<number>(rng, need, [Math.ceil(n / 3), Math.ceil((2 * n) / 3), need + 1, Math.ceil(n / 4)]);
    return {
      prompt: `A listed company has a board of ${n} directors and an executive director as chairman. What is the minimum number of independent directors SEBI requires?`,
      options: ch.options,
      answer: ch.answer,
      solution: `With an executive chairman, independent directors must be at least 50% of the board: ${n} x 1/2 = ${need}.`,
      shortcut: "Executive chair: half. Any other chair: one-third.",
    };
  }
  if (kind === 1) {
    const n = pick(rng, [9, 12, 15, 18, 21]);
    const need = n / 3;
    const ch = choices<number>(rng, need, [Math.ceil(n / 2), Math.ceil((2 * n) / 3), need + 1, need - 1]);
    return {
      prompt: `A listed company has a board of ${n} directors and a non-executive chairman. What is the minimum number of independent directors SEBI requires?`,
      options: ch.options,
      answer: ch.answer,
      solution: `When the chairman is not an executive director, one-third of the board must be independent: ${n} x 1/3 = ${need}.`,
      shortcut: "Executive chair: half. Any other chair: one-third.",
    };
  }
  const m = pick(rng, [6, 9, 12, 15]);
  const need = (2 * m) / 3;
  const ch = choices<number>(rng, need, [Math.ceil(m / 2), m / 3, m - 1, need + 1]);
  return {
    prompt: `An audit committee has ${m} members. What is the minimum number that must be independent directors under SEBI rules?`,
    options: ch.options,
    answer: ch.answer,
    solution: `At least two-thirds of the members must be independent: ${m} x 2/3 = ${need}.`,
  };
}

function pricingQ(rng: Rng): DrillQuestion {
  const cost = pick(rng, [60, 70, 80]);
  const p = pick(rng, [5, 10, 20]);
  const v = pick(rng, [5, 10, 15, 20, 25]);
  const newPrice = 100 + p;
  const units = 1000 - 10 * v;
  const ans = (newPrice - cost) * units;
  const base = (100 - cost) * 1000;
  const ch = choices<number>(rng, ans, [(newPrice - cost) * 1000, (100 - cost) * units, base, p * units]);
  return {
    prompt: `A firm sells 1,000 units at ₹ 100 with a variable cost of ₹ ${cost} per unit. It raises the price by ${p}% and sales volume falls by ${v}%. What is its new profit, (price - cost) x units, in ₹?`,
    options: ch.options.map((o) => money(o)),
    answer: ch.answer,
    solution: `New price = ₹ ${newPrice}; units = 1,000 x (1 - ${v}%) = ${money(units)}. Profit = (${newPrice} - ${cost}) x ${money(units)} = ${money(ans)}. Before the change it was ${money(base)}.`,
    shortcut: "Change both price and volume: do not apply only one of them.",
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const r = rng();
  if (r < 0.14) return pricingQ(rng);
  if (r < 0.27) return boardQ(rng);
  if (r < 0.5) return caseLet(rng);
  const f = pick(rng, FACTS);
  const ch = choices<string>(rng, f[1], [f[2], f[3], f[4], f[5]]);
  return {
    prompt: f[0],
    options: ch.options,
    answer: ch.answer,
    solution: `Answer: ${f[1]}.`,
  };
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseLet(mulberry32(seed), k));
}
