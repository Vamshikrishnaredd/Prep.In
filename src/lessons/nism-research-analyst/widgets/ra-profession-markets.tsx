"use client";

import { useState, type ReactNode } from "react";
import { Figure, Readout, Readouts, Narration } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Dot, FnPath, HLine, Label, Plot, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

const sgn = (v: number) => (v > 0 ? `+${v.toLocaleString("en-US")}` : v < 0 ? `−${Math.abs(v).toLocaleString("en-US")}` : "0");

/* ------------------------------------------------------------------ */
/* 1. A day in the life of a research analyst                          */
/* ------------------------------------------------------------------ */

type Opt = { text: string; good: boolean; why: string };
type DayStep = { stage: number; quality: string; scene: string; opts: Opt[] };

const STAGES = ["Gather data", "Model", "Meet management", "Write", "Publish", "Follow up"];

const DAY: DayStep[] = [
  {
    stage: 0,
    quality: "Pre-meeting research",
    scene: "Kaveri Foods Ltd has agreed to a 45-minute meeting next week. You have one evening to prepare.",
    opts: [
      { text: "Read only the latest press release. Management will fill in the rest.", good: false, why: "Meetings are rare and short. Walking in without the basics wastes the chance." },
      { text: "Study its products, industry and rivals, the past financials and earlier annual reports (did it meet its old goals?), and write a list of specific questions.", good: true, why: "This is the pre-meeting research and clarity-of-questions principle: arrive informed, with a questionnaire." },
      { text: "Skip the prep and ask broad questions so management talks more.", good: false, why: "Vague questions get polished answers. Specific questions use the time well." },
    ],
  },
  {
    stage: 1,
    quality: "Cross-verifying claims",
    scene: "In a media interview the CEO said volumes will grow 40% a year. Your model needs a volume assumption.",
    opts: [
      { text: "Check the claim with distributors, suppliers, rivals and past results, set your own assumption and write it down.", good: true, why: "Management may paint a rosy picture to move the price, so claims are cross-verified. Your network of suppliers, distributors and competitors helps." },
      { text: "Use 40%. Management knows the business best.", good: false, why: "Management has a reason to look good. Treat its claims as inputs to test, not facts." },
      { text: "Cut the number in half without checking anything.", good: false, why: "An arbitrary haircut is as unfounded as an arbitrary acceptance. Verify, then decide." },
    ],
  },
  {
    stage: 2,
    quality: "Independence and neutrality",
    scene: "Mid-meeting the CFO leans in and offers next quarter's profit figure, which is not yet public.",
    opts: [
      { text: "Quietly use it to adjust your target price. It is only for your own model.", good: false, why: "Using non-public information breaks your independence. Do not take it." },
      { text: "Take it down and publish it. Readers will love the scoop.", good: false, why: "Analysis must rest on facts available in the public domain." },
      { text: "Politely stop it, and make clear the company should not reveal anything not already public.", good: true, why: "Analysts must tell management not to reveal information that is not in the public domain." },
    ],
  },
  {
    stage: 2,
    quality: "Consent for recording",
    scene: "You want an exact record of what management says in the meeting.",
    opts: [
      { text: "Switch on a recorder in your pocket and say nothing.", good: false, why: "Recording is encouraged only after taking the other person's consent." },
      { text: "Ask for consent first, then record the meeting.", good: true, why: "Technology such as recorders helps the record, but only with due consent." },
      { text: "Rely on memory and rough notes. Recording is never done.", good: false, why: "Recording is recommended when the other side consents. It protects both parties." },
    ],
  },
  {
    stage: 3,
    quality: "Disclosure and clarity",
    scene: "You own a few shares of Kaveri Foods. Your draft is full of abbreviations and unstated assumptions.",
    opts: [
      { text: "Say nothing about the shares (the holding is small) and keep the jargon, since it sounds expert.", good: false, why: "A conflict of interest is disclosed beforehand, however small. Jargon hides meaning." },
      { text: "Disclose the holding, state your assumptions, and avoid or explain abbreviations in simple words.", good: true, why: "Reports are simple, clear and concise; conflicts and assumptions are stated up front." },
      { text: "Disclose the holding, but keep the jargon to look credible.", good: false, why: "Half right. Jargon should be avoided or explained in plain words." },
    ],
  },
  {
    stage: 4,
    quality: "Independence under pressure",
    scene: "The company's investor-relations head phones. They are unhappy with your cautious rating and ask you to warm up the tone before it is published.",
    opts: [
      { text: "Soften it a little to keep your access to management.", good: false, why: "Access is not worth a biased report. Your view must be led by facts, not inclination." },
      { text: "Quietly switch the rating to Buy so everyone is happy.", good: false, why: "That is the opposite of an unbiased, independent opinion." },
      { text: "Stay with your facts-based view. Correct only factual errors you can verify.", good: true, why: "Independence means your analysis rests on factual information, not on what the subject company prefers." },
    ],
  },
  {
    stage: 5,
    quality: "Realism with clients",
    scene: "A client messages: 'Just tell me one stock that will double by March, between us.'",
    opts: [
      { text: "Name one stock informally. It is only a chat.", good: false, why: "Suggestions must be based on facts and figures, not on optimistic hunches or private tips." },
      { text: "Be realistic: point to your published research, its facts, assumptions and risks, and promise nothing.", good: true, why: "Be realistic with clients; recommendations are based on facts, assumptions are stated and views are not biased." },
      { text: "Promise a return to keep the client happy.", good: false, why: "Promising returns is unrealistic and biased. Investing always carries risk." },
    ],
  },
];

export function DayInLife() {
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<(number | null)[]>(() => DAY.map(() => null));
  const done = i >= DAY.length;
  const k = Math.min(i, DAY.length - 1);
  const step = DAY[k];
  const sel = chosen[k];
  const score = chosen.reduce<number>((a, v, j) => a + (v !== null && DAY[j].opts[v].good ? 1 : 0), 0);
  const stage = done ? STAGES.length : step.stage;

  return (
    <Figure
      title="A day in the life of an analyst"
      caption="Seven decisions, one per situation. Each right answer is a principle from the chapter: preparation, cross-checking, independence, consent, disclosure and realism."
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setI(0);
              setChosen(DAY.map(() => null));
            }}
          >
            Start over
          </Button>
          <span className="text-xs text-zinc-500">Score: {score} / {DAY.length}</span>
        </div>
      }
    >
      <div className="flex flex-wrap gap-1.5">
        {STAGES.map((s, j) => (
          <span
            key={s}
            className="rounded-full px-2.5 py-1 text-xs font-medium"
            style={{ backgroundColor: j === stage ? C.blue : j < stage ? "#dbe7f7" : "#f1f1f4", color: j === stage ? "#fff" : "#3f3f46" }}
          >
            {j + 1}. {s}
          </span>
        ))}
      </div>
      {!done ? (
        <div className="mt-3 space-y-2">
          <div className="rounded-xl bg-zinc-50 px-4 py-3 text-sm text-zinc-800 ring-1 ring-zinc-200">
            <span className="mr-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Situation {i + 1} of {DAY.length}
            </span>
            {step.scene}
          </div>
          {step.opts.map((o, j) => {
            const picked = sel === j;
            const reveal = sel !== null;
            const bg = !reveal ? "#ffffff" : o.good ? "#e6f4ea" : picked ? "#fdecea" : "#ffffff";
            return (
              <button
                key={o.text}
                type="button"
                disabled={reveal}
                onClick={() => setChosen((p) => p.map((v, q) => (q === k && v === null ? j : v)))}
                className="block w-full rounded-xl border border-zinc-200 px-4 py-2.5 text-left text-sm text-zinc-800 transition hover:border-zinc-400 disabled:cursor-default"
                style={{ backgroundColor: bg, outline: picked ? `2px solid ${o.good ? C.green : C.red}` : undefined }}
              >
                {o.text}
                {reveal && (picked || o.good) && <span className="mt-1 block text-xs text-zinc-600">{o.good ? "Good practice. " : "Not quite. "}{o.why}</span>}
              </button>
            );
          })}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-zinc-500">Quality at stake: {step.quality}</span>
            <Button size="sm" disabled={sel === null} onClick={() => setI((v) => v + 1)}>
              {i === DAY.length - 1 ? "See my result" : "Next situation"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <Narration>
            You made {score} of {DAY.length} sound calls. {score === DAY.length ? "A clean day: prepared, sceptical, independent and honest." : "Look at the red rows below and re-read the matching principle."}
          </Narration>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {DAY.map((d, j) => {
                  const v = chosen[j];
                  const ok = v !== null && d.opts[v].good;
                  return (
                    <tr key={d.quality} className="border-t border-zinc-100">
                      <td className="py-1 pr-3 font-medium">{d.quality}</td>
                      <td className="py-1 text-right font-mono" style={{ color: ok ? C.green : C.red }}>{ok ? "Right call" : "Revisit"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2a. Product family map                                              */
/* ------------------------------------------------------------------ */

type Product = { id: string; name: string; family: string; def: string; issuer: string; risk: number | null; ret: number | null };

const FAMILIES: { id: string; label: string; color: string }[] = [
  { id: "equity", label: "Equity", color: C.blue },
  { id: "debt", label: "Debt", color: C.orange },
  { id: "pooled", label: "Pooled & index", color: C.aqua },
  { id: "hybrid", label: "Hybrids & structured", color: C.magenta },
  { id: "commodity", label: "Commodity linked", color: C.yellow },
];

const PRODUCTS: Product[] = [
  { id: "equity", name: "Equity share", family: "equity", def: "Fractional ownership of a business. Holders bear the risks and enjoy the rewards.", issuer: "Companies", risk: 4, ret: 4 },
  { id: "warrant", name: "Warrant", family: "equity", def: "The right, not the duty, to buy the issuer's shares after a set period at a pre-agreed price.", issuer: "Companies", risk: 5, ret: 5 },
  { id: "dr", name: "Depository receipt (ADR / IDR / GDR)", family: "equity", def: "A certificate that represents shares of a foreign company and trades in the market where it is issued.", issuer: "A depository bank, against shares delivered to it", risk: 4, ret: 4 },
  { id: "debenture", name: "Debenture / bond (NCD)", family: "debt", def: "A borrowing instrument. Secured or unsecured; an NCD cannot convert and is repaid at maturity.", issuer: "Companies, government, SPVs", risk: 2, ret: 2 },
  { id: "short", name: "T-bill, CP, CD", family: "debt", def: "Short-term debt for up to one year: treasury bills (government), commercial paper (high-rated companies), certificates of deposit (banks).", issuer: "Government, companies, banks", risk: 1, ret: 1 },
  { id: "foreign", name: "Foreign / Euro bond", family: "debt", def: "External bonds. Foreign bond: foreign country, that country's currency. Euro bond: a currency that is not the local one. Masala bonds are Euro bonds in rupees.", issuer: "Companies, government, SPVs", risk: 3, ret: 2 },
  { id: "mf", name: "Mutual fund unit", family: "pooled", def: "A share in a professionally managed pool. Value is the NAV. Open-ended units trade with the fund; close-ended units are listed.", issuer: "Mutual funds", risk: 3, ret: 3 },
  { id: "etf", name: "Exchange traded fund", family: "pooled", def: "A pooled fund that tracks an index, a commodity or a basket, listed and traded at live prices, with a low expense ratio.", issuer: "Mutual funds, via authorised participants", risk: 3, ret: 3 },
  { id: "index", name: "Index", family: "pooled", def: "A measure built from a sample of shares. Not bought directly: it is a benchmark and the base for index funds, ETFs and index derivatives.", issuer: "Exchanges and index providers", risk: null, ret: null },
  { id: "pref", name: "Preference share", family: "hybrid", def: "Equity with debt-like features: fixed dividend paid before equity, first claim in winding up, but no voting rights.", issuer: "Companies", risk: 3, ret: 2 },
  { id: "conv", name: "Convertible debenture (FCD / PCD / OCD)", family: "hybrid", def: "Debt that turns into shares. Fully, partly, or at the holder's option. Lower coupon, but dilutes existing holders.", issuer: "Companies", risk: 3, ret: 3 },
  { id: "fccb", name: "FCCB", family: "hybrid", def: "Foreign currency convertible bond: a bond in a foreign currency that the holder may convert into the issuer's shares. Regulated by RBI notifications under FEMA.", issuer: "Companies, in international markets", risk: 4, ret: 3 },
  { id: "eld", name: "Equity linked debenture (ELD)", family: "hybrid", def: "Floating-return debt linked to an equity asset. Part goes to bonds for protection, the rest to options for upside. Credit risk remains.", issuer: "Companies, arranged by an investment banker", risk: 2, ret: 3 },
  { id: "mbs", name: "MBS / ABS", family: "hybrid", def: "Debt backed by cash flows from home loans (MBS) or auto loans, rentals, card receivables (ABS). Rated, may be listed.", issuer: "Institutions, through securitisation", risk: 3, ret: 3 },
  { id: "reit", name: "REIT / InvIT", family: "hybrid", def: "A SEBI-regulated trust that pools money into completed, rent-earning real estate (REIT) or revenue-earning infrastructure projects (InvIT). Each keeps at least 80% of its asset value there.", issuer: "Trusts", risk: 3, ret: 3 },
  { id: "cld", name: "Commodity linked debenture (CLD)", family: "commodity", def: "Like an ELD but linked to a commodity, most often gold or silver, with capital protection.", issuer: "Companies, arranged by an investment banker", risk: 2, ret: 3 },
  { id: "cetf", name: "Commodity ETF / precious metal", family: "commodity", def: "Exposure to commodity prices without storing anything. Gold ETFs are the most common.", issuer: "Mutual funds", risk: 3, ret: 2 },
  { id: "mfut", name: "Managed futures / warehouse receipt", family: "commodity", def: "Managed futures: professionals trade a portfolio of futures. A warehouse receipt is a warehouseman's written or electronic acknowledgement of goods stored with him; it is negotiable if he marks it so.", issuer: "Fund managers / warehouse service providers", risk: 5, ret: 4 },
];

export function ProductMap() {
  const [sel, setSel] = useState("equity");
  const p = PRODUCTS.find((x) => x.id === sel) ?? PRODUCTS[0];
  const fam = FAMILIES.find((f) => f.id === p.family) ?? FAMILIES[0];
  const plotted = PRODUCTS.map((q, idx) => ({ q, dx: (((idx * 7) % 5) - 2) * 5, dy: (((idx * 3) % 5) - 2) * 5 })).filter((o) => o.q.risk !== null);

  return (
    <Figure title="Product family map" caption="Click a product. The dots show a rough teaching position: higher on the chart means more expected return, further right means more risk. They are not data.">
      <div className="space-y-3">
        {FAMILIES.map((f) => (
          <div key={f.id}>
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              <span className="size-2 rounded-full" style={{ backgroundColor: f.color }} />
              {f.label}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRODUCTS.filter((x) => x.family === f.id).map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setSel(x.id)}
                  className="rounded-lg border px-2.5 py-1 text-xs"
                  style={{ borderColor: x.id === sel ? f.color : "#d4d4d8", backgroundColor: x.id === sel ? f.color : "#fff", color: x.id === sel ? "#fff" : "#3f3f46" }}
                >
                  {x.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_220px]">
        <div className="rounded-xl bg-zinc-50 p-3 text-sm ring-1 ring-zinc-200">
          <div className="font-semibold" style={{ color: fam.color }}>{p.name}</div>
          <p className="mt-1 text-zinc-800">{p.def}</p>
          <p className="mt-2 text-xs text-zinc-600"><b>Issued by:</b> {p.issuer}</p>
          <p className="text-xs text-zinc-600">
            <b>Risk / return (guide):</b> {p.risk === null || p.ret === null ? "not an investment itself" : `risk ${p.risk} of 5, return ${p.ret} of 5`}
          </p>
        </div>
        <svg viewBox="0 0 220 180" className="h-auto w-full" role="img" aria-label="Risk against return positions of the products">
          <rect x="30" y="10" width="180" height="140" fill="#fafafa" stroke="#d4d4d8" />
          {plotted.map(({ q, dx, dy }) => {
            const f = FAMILIES.find((z) => z.id === q.family) ?? FAMILIES[0];
            const cx = 30 + (((q.risk ?? 0) - 0.5) / 5) * 180 + dx;
            const cy = 150 - (((q.ret ?? 0) - 0.5) / 5) * 140 + dy;
            const on = q.id === sel;
            return <circle key={q.id} cx={Math.round(cx * 10) / 10} cy={Math.round(cy * 10) / 10} r={on ? 7 : 4.5} fill={f.color} opacity={on ? 1 : 0.55} stroke={on ? "#18181b" : "none"} strokeWidth="1.5" onClick={() => setSel(q.id)} style={{ cursor: "pointer" }}><title>{q.name}</title></circle>;
          })}
          <text x="120" y="170" textAnchor="middle" fontSize="10" fill="#52525b">Risk →</text>
          <text x="10" y="80" textAnchor="middle" fontSize="10" fill="#52525b" transform="rotate(-90 10 80)">Return →</text>
        </svg>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2b. Index builder                                                   */
/* ------------------------------------------------------------------ */

type Stock = { name: string; price: number; shares: number; ff: number; max: number };
const STOCKS: Stock[] = [
  { name: "Sahyadri Cement", price: 2400, shares: 10, ff: 45, max: 4000 },
  { name: "Kaveri Foods", price: 150, shares: 200, ff: 60, max: 300 },
  { name: "Godavari Pharma", price: 620, shares: 60, ff: 75, max: 1200 },
  { name: "Nilgiri Tech", price: 1200, shares: 25, ff: 55, max: 2400 },
];

export function IndexBuilder() {
  const [prices, setPrices] = useState(STOCKS.map((s) => s.price));
  const [ffs, setFfs] = useState(STOCKS.map((s) => s.ff));
  const baseFf = STOCKS.reduce((a, s) => a + s.price * s.shares * (s.ff / 100), 0);
  const ffm = STOCKS.map((s, j) => prices[j] * s.shares * (ffs[j] / 100));
  const sumFf = ffm.reduce((a, b) => a + b, 0);
  const idxMc = (1000 * sumFf) / baseFf;
  const basePw = STOCKS.reduce((a, s) => a + s.price, 0) / STOCKS.length;
  const pw = prices.reduce((a, b) => a + b, 0) / STOCKS.length;
  const wPw = prices.map((p) => p / prices.reduce((a, b) => a + b, 0));
  const wMc = ffm.map((m) => m / sumFf);

  const setP = (j: number, v: number) => setPrices((p) => p.map((x, q) => (q === j ? v : x)));
  const setF = (j: number, v: number) => setFfs((p) => p.map((x, q) => (q === j ? v : x)));

  return (
    <Figure
      title="Index builder: price-weighted or market-cap weighted?"
      caption="Four fictional stocks. The price-weighted index is the average price. The market-cap index uses free-float market capitalisation (price × shares × free-float %) and starts at 1,000."
      controls={
        <div className="space-y-2">
          <ControlGrid cols={2}>
            {STOCKS.map((s, j) => (
              <Slider key={`p${s.name}`} label={`${s.name} price (₹)`} value={prices[j]} onChange={(v) => setP(j, v)} min={Math.round(s.price / 4)} max={s.max} step={s.price >= 1000 ? 20 : s.price >= 500 ? 10 : 5} />
            ))}
            {STOCKS.map((s, j) => (
              <Slider key={`f${s.name}`} label={`${s.name} free float`} value={ffs[j]} onChange={(v) => setF(j, v)} min={10} max={100} step={5} format={(v) => `${v}%`} />
            ))}
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setP(0, Math.min(STOCKS[0].max, Math.round((prices[0] * 1.1) / 20) * 20))}>Lift Sahyadri about 10%</Button>
            <Button size="sm" variant="secondary" onClick={() => setP(1, Math.min(STOCKS[1].max, Math.round((prices[1] * 1.1) / 5) * 5))}>Lift Kaveri about 10%</Button>
            <Button size="sm" variant="ghost" onClick={() => { setPrices(STOCKS.map((s) => s.price)); setFfs(STOCKS.map((s) => s.ff)); }}>Reset</Button>
          </div>
        </div>
      }
    >
      <Readouts cols={2}>
        <Readout label="Price-weighted level" value={pw.toFixed(1)} color={C.blue} sub={`${sgn(Math.round(((pw / basePw - 1) * 100) * 10) / 10)}% vs start (${basePw.toFixed(1)})`} />
        <Readout label="Free-float market-cap level" value={idxMc.toFixed(1)} color={C.orange} sub={`${sgn(Math.round(((idxMc / 1000 - 1) * 100) * 10) / 10)}% vs start (1000.0)`} />
      </Readouts>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500">
              <th className="py-1 pr-2">Stock</th>
              <th className="py-1 pr-2">Weight if price-weighted</th>
              <th className="py-1 pr-2">Weight if market-cap</th>
              <th className="py-1 text-right">Free-float cap (₹ crore)</th>
            </tr>
          </thead>
          <tbody>
            {STOCKS.map((s, j) => (
              <tr key={s.name} className="border-t border-zinc-100">
                <td className="py-1 pr-2 font-medium">{s.name}</td>
                <td className="py-1 pr-2">
                  <div className="h-3 rounded" style={{ width: `${(wPw[j] * 100).toFixed(1)}%`, minWidth: 2, backgroundColor: C.blue }} />
                  <span className="text-[11px] text-zinc-500">{(wPw[j] * 100).toFixed(1)}%</span>
                </td>
                <td className="py-1 pr-2">
                  <div className="h-3 rounded" style={{ width: `${(wMc[j] * 100).toFixed(1)}%`, minWidth: 2, backgroundColor: C.orange }} />
                  <span className="text-[11px] text-zinc-500">{(wMc[j] * 100).toFixed(1)}%</span>
                </td>
                <td className="py-1 text-right font-mono">{Math.round(ffm[j]).toLocaleString("en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Primary and secondary market journey                             */
/* ------------------------------------------------------------------ */

type Party = { id: string; label: string; group: "issuer" | "intermediary" | "institution" | "retail" | "infra" };
const PARTIES: Party[] = [
  { id: "issuer", label: "Issuer (company)", group: "issuer" },
  { id: "mb", label: "Merchant banker", group: "intermediary" },
  { id: "inst", label: "Institutions / QIBs", group: "institution" },
  { id: "retail", label: "Retail & HNI investors", group: "retail" },
  { id: "proxy", label: "Proxy advisors", group: "institution" },
  { id: "broker", label: "Trading member (broker)", group: "intermediary" },
  { id: "exch", label: "Stock exchange", group: "infra" },
  { id: "cc", label: "Clearing corporation", group: "infra" },
  { id: "bank", label: "Clearing bank", group: "infra" },
  { id: "dep", label: "Depository & DP", group: "infra" },
  { id: "cust", label: "Custodian", group: "intermediary" },
];
const GROUP_COLOR: Record<Party["group"], string> = { issuer: C.blue, intermediary: C.orange, institution: C.violet, retail: C.green, infra: C.aqua };

const JOURNEY: { phase: string; title: string; text: string; who: string[] }[] = [
  { phase: "Primary market", title: "The issuer decides to raise money", who: ["issuer", "mb"], text: "A company needs growth capital and chooses an Initial Public Offer. It picks a SEBI-registered merchant banker as the single point of contact for the whole issue." },
  { phase: "Primary market", title: "The merchant banker structures the issue", who: ["mb", "issuer"], text: "The banker sizes the capital need, structures the instrument, helps with pricing and coordinates registrars, brokers, bankers, underwriters and rating agencies." },
  { phase: "Primary market", title: "Anchor day, one day before opening", who: ["inst", "mb"], text: "A qualified institution applying for ₹ 10 crore or more can be an anchor investor and may get up to 60% of the QIB portion. The allocation is completed on this day. If book building later fixes a higher price, the anchor pays the difference; if it fixes a lower one, nothing is refunded." },
  { phase: "Primary market", title: "Book building opens", who: ["inst", "retail", "proxy", "mb"], text: "Investors bid within a price band; the book of bids builds up. Proxy advisors help institutions judge the offer and vote." },
  { phase: "Primary market", title: "Price discovery", who: ["mb", "issuer"], text: "Move the issue-size slider. The issue price settles at the highest price level where cumulative demand just covers the issue." },
  { phase: "Primary market", title: "Allotment", who: ["issuer", "dep", "retail", "inst"], text: "Shares are allotted by category (retail at least 35%, QIBs at most 50%) and credited in demat form. Under-subscribed portions are what underwriters stand ready to buy." },
  { phase: "Primary market", title: "Listing", who: ["exch", "issuer"], text: "Shares are listed on a nationwide exchange. From now on, investors trade among themselves and the issuer is out of the picture." },
  { phase: "Secondary market", title: "An investor places an order", who: ["retail", "broker", "exch"], text: "All exchange trades go through a registered trading member (broker). The order reaches the exchange's electronic terminal." },
  { phase: "Secondary market", title: "Orders are matched", who: ["exch", "broker"], text: "The exchange matches buyer and seller electronically and anonymously. A trade is struck, but nothing has been paid or delivered yet." },
  { phase: "Secondary market", title: "Clearing", who: ["cc", "broker", "cust"], text: "The clearing corporation works out each member's net obligation and becomes buyer to every seller and seller to every buyer (novation), which removes counterparty risk. It collects margins to protect itself." },
  { phase: "Secondary market", title: "Settlement", who: ["bank", "dep", "cc"], text: "The buyer's side pays money through the clearing bank, the seller's side delivers shares through the depository. Money and securities change hands: the trade is settled." },
];

const BOOK = [
  { price: 100, bid: 1.2 },
  { price: 98, bid: 1.8 },
  { price: 96, bid: 2.5 },
  { price: 94, bid: 2.0 },
  { price: 92, bid: 2.2 },
  { price: 90, bid: 1.3 },
];

const BOOK_CUM = BOOK.map((b, j) => ({ ...b, cum: Math.round(BOOK.slice(0, j + 1).reduce((a, x) => a + x.bid, 0) * 10) / 10 }));

export function MarketJourney() {
  const st = useStepper(JOURNEY.length, { interval: 3200 });
  const [size, setSize] = useState(6);
  const cur = JOURNEY[Math.max(0, st.i)];
  const cum = BOOK_CUM;
  const hit = cum.find((c) => c.cum >= size);
  const totalDemand = cum[cum.length - 1].cum;
  const retailMin = Math.round(size * 35) / 100;
  const qibMax = Math.round(size * 50) / 100;
  const anchorMax = Math.round(qibMax * 60) / 100;

  return (
    <Figure
      title="From IPO to settlement"
      caption="Step through the journey. The parties involved light up at each step. The bid book is a fictional issue in crore shares."
      controls={
        <div className="space-y-2">
          <StepControls stepper={st} />
          <Slider label="Issue size (crore shares)" value={size} onChange={setSize} min={2} max={12} step={0.5} />
        </div>
      }
    >
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide" style={{ color: cur.phase === "Primary market" ? C.blue : C.green }}>
        {cur.phase}: step {st.i + 1} of {JOURNEY.length}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PARTIES.map((p) => {
          const on = cur.who.includes(p.id);
          const col = GROUP_COLOR[p.group];
          return (
            <span key={p.id} className="rounded-lg border px-2 py-1 text-xs transition" style={{ borderColor: on ? col : "#e4e4e7", backgroundColor: on ? col : "#fff", color: on ? "#fff" : "#a1a1aa", fontWeight: on ? 600 : 400 }}>
              {p.label}
            </span>
          );
        })}
      </div>
      <div className="mt-3">
        <Narration>
          <b>{cur.title}.</b> {cur.text}
        </Narration>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500">
              <th className="py-1 pr-2">Bid price (₹)</th>
              <th className="py-1 pr-2">Shares bid (crore)</th>
              <th className="py-1 pr-2">Cumulative demand at or above this price</th>
            </tr>
          </thead>
          <tbody>
            {cum.map((c) => {
              const on = hit && hit.price === c.price;
              return (
                <tr key={c.price} className="border-t border-zinc-100" style={{ backgroundColor: on ? "#e6f4ea" : undefined }}>
                  <td className="py-1 pr-2 font-mono">{c.price}</td>
                  <td className="py-1 pr-2 font-mono">{c.bid.toFixed(1)}</td>
                  <td className="py-1 pr-2 font-mono">{c.cum.toFixed(1)} {c.cum >= size ? "(covers the issue)" : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Issue price" value={hit ? `₹ ${hit.price}` : "No cover"} color={C.blue} sub={hit ? "highest price that covers the issue" : `demand ${totalDemand.toFixed(1)} < issue; underwriters step in`} />
          <Readout label="Retail (at least 35%)" value={`${retailMin.toFixed(2)} cr`} color={C.green} />
          <Readout label="QIB (at most 50%)" value={`${qibMax.toFixed(2)} cr`} color={C.violet} />
          <Readout label="Anchor (up to 60% of QIB)" value={`${anchorMax.toFixed(2)} cr`} color={C.orange} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4a. Payoff lab                                                      */
/* ------------------------------------------------------------------ */

type Pos = "lf" | "sf" | "bc" | "wc" | "bp" | "wp";
function payoff(pos: Pos, s: number, k: number, p: number): number {
  switch (pos) {
    case "lf": return s - k;
    case "sf": return k - s;
    case "bc": return Math.max(s - k, 0) - p;
    case "wc": return p - Math.max(s - k, 0);
    case "bp": return Math.max(k - s, 0) - p;
    default: return p - Math.max(k - s, 0);
  }
}

export function PayoffLab() {
  const [pos, setPos] = useState<Pos>("bc");
  const [k, setK] = useState(100);
  const [p, setP] = useState(5);
  const [s, setS] = useState(103);
  const isFwd = pos === "lf" || pos === "sf";
  const prem = isFwd ? 0 : p;
  const pnl = payoff(pos, s, k, prem);
  const be = pos === "bc" || pos === "wc" ? k + prem : pos === "bp" || pos === "wp" ? k - prem : k;
  const itm = pos === "bc" || pos === "wc" ? s > k : pos === "bp" || pos === "wp" ? s < k : null;

  return (
    <Figure
      title="Payoff lab: forwards and options at expiry"
      caption="Profit or loss per unit, net of the premium. Slide the spot price at expiry and watch where the line crosses zero."
      controls={
        <div className="space-y-2">
          <Segmented
            value={pos}
            onChange={(v) => setPos(v as Pos)}
            options={[
              { value: "lf", label: "Long forward" },
              { value: "sf", label: "Short forward" },
              { value: "bc", label: "Buy call" },
              { value: "wc", label: "Write call" },
              { value: "bp", label: "Buy put" },
              { value: "wp", label: "Write put" },
            ]}
          />
          <ControlGrid cols={3}>
            <Slider label="Strike / agreed price" value={k} onChange={setK} min={80} max={120} step={1} />
            <Slider label="Premium" value={p} onChange={setP} min={0} max={20} step={1} disabled={isFwd} />
            <Slider label="Spot at expiry" value={s} onChange={setS} min={60} max={140} step={1} />
          </ControlGrid>
        </div>
      }
    >
      <Plot x={[60, 140]} y={[-40, 40]} ariaLabel="Profit and loss at expiry against the spot price" xLabel="Spot price at expiry" yLabel="Profit / loss per unit" axes="frame" grid>
        {(sc) => (
          <>
            <FnPath s={sc} f={(x) => payoff(pos, x, k, prem)} color={C.blue} width={2.5} />
            <HLine s={sc} y={0} color={C.muted} />
            <VLine s={sc} x={k} color={C.faint} />
            <Dot s={sc} x={s} y={Math.max(-40, Math.min(40, pnl))} r={6} color={pnl >= 0 ? C.green : C.red} title={`Spot ${s}`} />
            <Label s={sc} x={k} y={36} dx={4} anchor="start" size={11} color={C.muted}>strike</Label>
          </>
        )}
      </Plot>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Result at this spot" value={`${sgn(pnl)} per unit`} color={pnl >= 0 ? C.green : C.red} />
          <Readout label="Break-even spot" value={be} />
          <Readout label="Moneyness" value={itm === null ? "n/a (forward)" : itm ? "In the money" : "Out of the money"} />
          <Readout label="Best / worst" value={pos === "bc" || pos === "bp" ? "Loss capped at premium" : pos === "wc" || pos === "wp" ? "Gain capped at premium" : "Gain or loss unlimited both ways"} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4b. Futures mark to market                                          */
/* ------------------------------------------------------------------ */

export function FuturesMtm() {
  const [long, setLong] = useState("long");
  const [entry, setEntry] = useState(100);
  const [d, setD] = useState([104, 101, 108]);
  const lot = 100;
  const dir = long === "long" ? 1 : -1;
  const path = [entry, ...d];
  const rows = d.map((px, j) => {
    const mtm = dir * (px - path[j]) * lot;
    return { day: j + 1, px, mtm };
  });
  const cumRows = rows.map((r, j) => ({ ...r, cum: rows.slice(0, j + 1).reduce((a, b) => a + b.mtm, 0) }));
  const total = cumRows[cumRows.length - 1].cum;

  return (
    <Figure
      title="Futures: settled in cash every day"
      caption="One lot of 100 units. Each evening the exchange credits or debits the day's price change (mark to market). A forward would show the same total, but only on the last day."
      controls={
        <div className="space-y-2">
          <Segmented value={long} onChange={setLong} options={[{ value: "long", label: "Buy futures" }, { value: "short", label: "Sell futures" }]} />
          <ControlGrid cols={4}>
            <Slider label="Entry price" value={entry} onChange={setEntry} min={80} max={120} step={1} />
            {d.map((v, j) => (
              <Slider key={j} label={`Day ${j + 1} settlement`} value={v} onChange={(x) => setD((q) => q.map((y, z) => (z === j ? x : y)))} min={80} max={120} step={1} />
            ))}
          </ControlGrid>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-right text-[11px] uppercase tracking-wide text-zinc-500">
              <th className="py-1 pr-2 text-left">Day</th>
              <th className="py-1 pr-2">Settlement price</th>
              <th className="py-1 pr-2">Change</th>
              <th className="py-1 pr-2">MTM cash flow (₹)</th>
              <th className="py-1">Running total (₹)</th>
            </tr>
          </thead>
          <tbody>
            {cumRows.map((r, j) => (
              <tr key={r.day} className="border-t border-zinc-100 text-right font-mono">
                <td className="py-1 pr-2 text-left font-sans font-medium">Day {r.day}</td>
                <td className="py-1 pr-2">{r.px}</td>
                <td className="py-1 pr-2">{sgn(r.px - path[j])}</td>
                <td className="py-1 pr-2" style={{ color: r.mtm >= 0 ? C.green : C.red }}>{sgn(r.mtm)}</td>
                <td className="py-1">{sgn(r.cum)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label="Futures: total after day 3" value={`${sgn(total)}`} color={total >= 0 ? C.green : C.red} sub="cash moved day by day" />
          <Readout label="Same trade as a forward" value={`${sgn(total)}`} sub="one payment on the last day" />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4c. Swap                                                            */
/* ------------------------------------------------------------------ */

const TBILL = [6.8, 7.2, 7.9, 8.4];
export function SwapLab() {
  const [fixed, setFixed] = useState(8.0);
  const [spread, setSpread] = useState(1.0);
  const [shift, setShift] = useState(0);
  const notional = 100;
  const q = (rate: number) => (notional * rate) / 100 / 4;
  const rows = TBILL.map((t, j) => {
    const fl = Math.round((t + shift + spread) * 100) / 100;
    return { qtr: j + 1, fl, loan: q(fl), recv: q(fl), pay: q(fixed), net: q(fixed) };
  });
  const noSwap = rows.reduce((a, r) => a + r.loan, 0);
  const withSwap = rows.reduce((a, r) => a + r.net, 0);

  return (
    <Figure
      title="Interest-rate swap: floating to fixed"
      caption="A borrower owes a floating rate (T-bill + spread) on a ₹ 100 crore loan. In the swap it pays a fixed rate and receives the floating rate, so the floating legs cancel."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Swap fixed rate" value={fixed} onChange={setFixed} min={6} max={10} step={0.1} format={(v) => `${v.toFixed(1)}%`} />
          <Slider label="Loan spread" value={spread} onChange={setSpread} min={0} max={3} step={0.1} format={(v) => `${v.toFixed(1)}%`} />
          <Slider label="Shift in T-bill path" value={shift} onChange={setShift} min={-1.5} max={1.5} step={0.1} format={(v) => `${v.toFixed(1)}%`} />
        </ControlGrid>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-right text-[11px] uppercase tracking-wide text-zinc-500">
              <th className="py-1 pr-2 text-left">Quarter</th>
              <th className="py-1 pr-2">Floating rate</th>
              <th className="py-1 pr-2">Pay on loan</th>
              <th className="py-1 pr-2">Receive from swap</th>
              <th className="py-1 pr-2">Pay fixed in swap</th>
              <th className="py-1">Net cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.qtr} className="border-t border-zinc-100 text-right font-mono">
                <td className="py-1 pr-2 text-left font-sans font-medium">Q{r.qtr}</td>
                <td className="py-1 pr-2">{r.fl.toFixed(2)}%</td>
                <td className="py-1 pr-2">{r.loan.toFixed(2)}</td>
                <td className="py-1 pr-2">{r.recv.toFixed(2)}</td>
                <td className="py-1 pr-2">{r.pay.toFixed(2)}</td>
                <td className="py-1 font-semibold">{r.net.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-zinc-500">Amounts in ₹ crore per quarter. Only the interest is exchanged; the ₹ 100 crore is the notional.</p>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label="Year's interest without swap" value={`₹ ${noSwap.toFixed(2)} crore`} color={C.orange} sub="moves with T-bill rates" />
          <Readout label="Year's interest with swap" value={`₹ ${withSwap.toFixed(2)} crore`} color={C.blue} sub="fixed, whatever rates do" />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4d. Intent sorter                                                   */
/* ------------------------------------------------------------------ */

const BUCKETS = ["Trading", "Speculating", "Hedging", "Arbitrage"] as const;
const SCENES: { text: string; a: number; why: string }[] = [
  { text: "A flour miller buys wheat futures today to fix the price of grain he will need in six months.", a: 2, why: "Hedging: the aim is to avoid a loss from a price rise, not to earn a profit." },
  { text: "Sahyadri Cement is ₹ 500 in the spot market and ₹ 506 in the futures. A desk buys spot and sells futures at the same moment.", a: 3, why: "Arbitrage: simultaneous purchase and sale to profit from a price gap between two markets." },
  { text: "A person buys on a chart pattern that has often repeated and sells by afternoon.", a: 0, why: "Trading: short holding periods, driven by price patterns from technical analysis." },
  { text: "A person borrows money to buy a bank's shares purely on a hunch that rates will fall, with no offsetting position.", a: 1, why: "Speculating: a leveraged bet on a view of price changes, with a higher chance of loss." },
  { text: "A holder of Godavari Pharma shares buys put options to offset a possible fall in the shares.", a: 2, why: "Hedging: a loss on the shares would be set off by a gain on the put." },
  { text: "The same share quotes ₹ 250 on one exchange and ₹ 251 on another. A desk buys the cheap one and sells the dear one together.", a: 3, why: "Arbitrage: it also pushes the two prices together, so such gaps do not last." },
  { text: "A person holds a position for a few days, buying after a breakout and selling on a reversal, using past price behaviour.", a: 0, why: "Trading: price patterns, short term (hours, days, weeks)." },
  { text: "An investor bets on a view about a company's future fundamentals and takes a concentrated leveraged position.", a: 1, why: "Speculating: acting on one's own view of fundamentals to profit from price changes." },
];

export function IntentSorter() {
  const [ans, setAns] = useState<(number | null)[]>(() => SCENES.map(() => null));
  const right = ans.filter((v, j) => v === SCENES[j].a).length;
  const answered = ans.filter((v) => v !== null).length;
  return (
    <Figure
      title="What is this person doing?"
      caption="Sort each action into trading, speculating, hedging or arbitrage."
      controls={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setAns(SCENES.map(() => null))}>Reset</Button>
          <span className="text-xs text-zinc-500">{right} right of {answered} answered</span>
        </div>
      }
    >
      <div className="space-y-3">
        {SCENES.map((s, j) => {
          const a = ans[j];
          return (
            <div key={s.text} className="rounded-xl border border-zinc-200 p-3 text-sm">
              <p className="text-zinc-800">{s.text}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BUCKETS.map((b, bi) => {
                  const on = a === bi;
                  return (
                    <button
                      key={b}
                      type="button"
                      disabled={a !== null}
                      onClick={() => setAns((p) => p.map((v, q) => (q === j && v === null ? bi : v)))}
                      className="rounded-lg border px-2.5 py-1 text-xs"
                      style={{ borderColor: a !== null && bi === s.a ? C.green : on ? C.red : "#d4d4d8", backgroundColor: a !== null && bi === s.a ? "#e6f4ea" : on ? "#fdecea" : "#fff" }}
                    >
                      {b}
                    </button>
                  );
                })}
              </div>
              {a !== null && <p className="mt-1.5 text-xs text-zinc-600">{s.why}</p>}
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4e. Pledge and margin call                                          */
/* ------------------------------------------------------------------ */

export function PledgeLab() {
  const [price, setPrice] = useState(500);
  const [loan, setLoan] = useState(5);
  const shares = 2000;
  const maxLtv = 0.7;
  const valueLakh = (shares * price) / 100000;
  const ltv = loan / valueLakh;
  const call = ltv > maxLtv;
  const extraCollateral = Math.max(0, loan / maxLtv - valueLakh);
  const repay = Math.max(0, loan - maxLtv * valueLakh);
  const sellShares = Math.min(shares, Math.ceil((loan * 100000) / price));

  return (
    <Figure
      title="Pledging shares: what a margin call looks like"
      caption="You pledge 2,000 Godavari Pharma shares (they stay in your demat account, but are blocked) for a loan. This lender, in our fictional case, wants the loan to stay under 70% of the share value."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Share price (₹)" value={price} onChange={setPrice} min={200} max={700} step={10} />
          <Slider label="Loan (₹ lakh)" value={loan} onChange={setLoan} min={2} max={8} step={0.5} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Pledged value" value={`₹ ${valueLakh.toFixed(1)} lakh`} color={C.blue} />
        <Readout label="Loan / value" value={`${(ltv * 100).toFixed(0)}%`} color={call ? C.red : C.green} sub="limit 70%" />
        <Readout label="Status" value={call ? "Margin call" : "Comfortable"} color={call ? C.red : C.green} />
        <Readout label="Shares blocked" value={shares.toLocaleString("en-US")} />
      </Readouts>
      <div className="mt-3">
        <Narration>
          {call
            ? `The cover has thinned. You can top up with about ₹ ${extraCollateral.toFixed(1)} lakh more of shares, or repay about ₹ ${repay.toFixed(1)} lakh. If you do neither, after due notice and a fair chance to repay, the lender may sell pledged shares (about ${sellShares.toLocaleString("en-US")} of your 2,000 at this price) to recover the loan.`
            : "The pledged value comfortably covers the loan. Pledged shares stay in your name but cannot be used for any other transaction until the loan is repaid and they are unpledged."}
        </Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Demat and remat                                                  */
/* ------------------------------------------------------------------ */

const DEMAT_STEPS: { who: string[]; text: string }[] = [
  { who: ["you"], text: "You hold paper share certificates. Each carries a certificate number, a folio number and distinctive numbers that identify your shares." },
  { who: ["you", "dp"], text: "You open a demat account with a Depository Participant (DP). A DP is the depository's agent and keeps the investor-level accounts." },
  { who: ["you", "dp"], text: "You hand over the certificates with a demat request through your DP." },
  { who: ["dp", "depository", "rta"], text: "The request travels via the depository to the company's registrar and transfer agent, who checks the certificates and cancels them." },
  { who: ["depository", "dp", "you"], text: "The depository credits your DP account with the same number of shares. Your shares are now book entries: no certificate, no distinctive numbers, and one investor's shares look like another's." },
];
const REMAT_STEPS: { who: string[]; text: string }[] = [
  { who: ["you", "dp"], text: "You hold shares in electronic form in your demat account and decide you want paper certificates." },
  { who: ["you", "dp"], text: "You submit a rematerialisation request to your DP." },
  { who: ["dp", "depository"], text: "The DP passes it to the depository, which debits your electronic holding." },
  { who: ["depository", "rta"], text: "The registrar prints certificates with distinctive numbers for your shares." },
  { who: ["rta", "you"], text: "You receive certificates again: the electronic book entry has been replaced by physical securities." },
];
const ACTORS = [
  { id: "you", label: "You (investor)" },
  { id: "dp", label: "Depository Participant" },
  { id: "depository", label: "Depository (NSDL / CDSL)" },
  { id: "rta", label: "Company / registrar" },
];

export function DematJourney() {
  const [dir, setDir] = useState("demat");
  const st = useStepper(5, { interval: 3200 });
  const steps = dir === "demat" ? DEMAT_STEPS : REMAT_STEPS;
  const cur = steps[Math.max(0, st.i)];
  return (
    <Figure
      title="Paper to electronic and back"
      caption="Dematerialisation turns certificates into book entries. Rematerialisation does the reverse, on the investor's request."
      controls={
        <div className="space-y-2">
          <Segmented value={dir} onChange={(v) => { setDir(v); st.reset(); }} options={[{ value: "demat", label: "Demat (paper to electronic)" }, { value: "remat", label: "Remat (electronic to paper)" }]} />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="flex flex-wrap gap-1.5">
        {ACTORS.map((a) => {
          const on = cur.who.includes(a.id);
          return (
            <span key={a.id} className="rounded-lg border px-2.5 py-1 text-xs" style={{ borderColor: on ? C.blue : "#e4e4e7", backgroundColor: on ? C.blue : "#fff", color: on ? "#fff" : "#a1a1aa", fontWeight: on ? 600 : 400 }}>
              {a.label}
            </span>
          );
        })}
      </div>
      <div className="mt-3">
        <Narration>
          <b>Step {st.i + 1} of 5.</b> {cur.text}
        </Narration>
      </div>
      <p className="mt-2 text-xs text-zinc-500">The DP holds your investor-level account; the depository holds each company-level account of issued securities.</p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Exam drill                                                          */
/* ------------------------------------------------------------------ */

type Fact = { q: string; a: string; d: string[]; why: string };

const FACTS: Fact[] = [
  { q: "Under the SEBI Research Analysts Regulations, 2014, a research analyst is a person who:", a: "for consideration is engaged in providing research services, including part-time analysts", d: ["only works full-time for a stock broker", "manages money on behalf of clients", "is employed by a stock exchange to run surveillance", "advises clients on tax planning"], why: "The definition covers anyone providing research services for consideration, including part-timers." },
  { q: "The contents, recommendations and disclosures of a research report must comply with:", a: "the SEBI (Research Analysts) Regulations, 2014", d: ["the SEBI (Mutual Funds) Regulations, 1996", "the Companies (Share Capital and Debentures) Rules, 2014", "the Insurance Act, 1938", "the analyst's own style guide only"], why: "Clear writing and stated assumptions are good practice; compliance with the Regulations is a requirement." },
  { q: "Sell-side analysts typically:", a: "publish reports in the public domain with a buy, hold or sell view and a price target", d: ["write reports only for their own fund managers", "sell research to others on subscription from a boutique firm", "never give a recommendation", "work only for pension funds"], why: "Sell-side analysts work for broking, banking or advisory firms and publish openly." },
  { q: "Reports written by buy-side analysts are usually:", a: "for internal consumption by the fund managers of the employer", d: ["published on stock exchange websites", "sold on subscription to the public", "free for all investors", "filed with the company being covered"], why: "Buy-side research feeds the employer's own investment decisions." },
  { q: "Independent research analysts mainly:", a: "sell their research to others on a subscription basis", d: ["work only inside an asset management company", "publish reports for the company they cover", "settle trades for clients", "give investment banking advice only"], why: "They work for research originators or boutique firms separate from full-service firms." },
  { q: "Economic data for an analyst is typically collected from:", a: "government statistics and data from the central bank (RBI)", d: ["social media posts", "the company's marketing brochure", "only the company's own management", "stock broker's advertisements"], why: "Government statistics and the RBI are the standard macro sources; IMF, ADB and World Bank add global data." },
  { q: "Which is a qualitative factor in company analysis?", a: "Capability of the management", d: ["Profit after tax", "Capacity utilisation percentage", "Revenue growth", "Market share percentage"], why: "Qualitative factors are intangible, such as management quality, brand power and business model strengths." },
  { q: "Before meeting company management, an analyst should:", a: "learn about its products, industry and competitors and read earlier annual reports", d: ["avoid reading anything so that questions stay fresh", "rely only on the latest press release", "ask the company to prepare a summary", "wait for the management to give a presentation"], why: "Pre-meeting research makes the rare meeting useful." },
  { q: "If a company official offers information that is not public, the analyst should:", a: "make clear that information not in the public domain should not be revealed", d: ["use it in the target price but not mention it", "publish it to clients immediately", "accept it if the amount is small", "keep it and share it with the broker"], why: "Independence and neutrality mean analysis rests on public information." },
  { q: "Which statement about conflicts of interest is correct?", a: "A conflict, such as the analyst holding the company's shares, should be disclosed beforehand", d: ["It need not be disclosed if the holding is small", "It is disclosed only if the client asks", "It is disclosed only after the report is published", "It is disclosed only to the company"], why: "Conflicts are disclosed up front in the report." },
  { q: "An analyst may record an interview with management:", a: "only after taking the consent of the other party", d: ["secretly, to protect the analyst", "never, under any circumstance", "only if the company is listed abroad", "only if the client pays extra"], why: "Recording technology is encouraged with due consent." },
  { q: "Which person is the most useful contact in an analyst's network?", a: "The person responsible for important activities who understands the heartbeat of the company, not always top management", d: ["Only the chairman of the company", "Only the company's auditor", "Only a share holder with a large stake", "Only the company's lawyer"], why: "Insight can come from anyone close to key activities, and from suppliers, distributors and competitors." },
  { q: "Why should an analyst cross-verify claims made by management?", a: "Management may exaggerate positives to influence market prices", d: ["Management is legally barred from speaking to analysts", "Company claims are always false", "It is required by the stock exchange for each meeting", "Cross-verification replaces the need for a report"], why: "Rosy pictures can be painted deliberately." },
  { q: "Which of these is listed as a desired quality of a research analyst?", a: "Ability to ask pertinent questions", d: ["Ability to guarantee returns", "Preference for optimistic views", "Avoiding spreadsheets", "Keeping assumptions unstated"], why: "Desired qualities include numbers, spreadsheets, concepts, financial statements, pertinent questions, detail and communication." },
  { q: "The term 'securities' is defined in which section of the Securities Contracts (Regulation) Act, 1956?", a: "Section 2(h)", d: ["Section 2(a)", "Section 11", "Section 54", "Section 31"], why: "Section 2(h) of SCRA defines securities." },
  { q: "Which is explicitly excluded from the SCRA definition of securities?", a: "A unit linked insurance policy issued by an insurer", d: ["Units of a mutual fund scheme", "Government securities", "Derivatives", "Debentures of a company"], why: "Combined risk-cover and investment insurance products are not securities." },
  { q: "Electronic Gold Receipts were declared securities by a gazette notification dated:", a: "24 December 2021", d: ["1 April 2019", "21 June 2018", "1 January 2014", "31 March 2020"], why: "Rights or interest in securities can be declared securities; EGRs were in December 2021." },
  { q: "A debenture that cannot be converted and is repaid at maturity is a:", a: "non-convertible debenture (NCD)", d: ["fully convertible debenture", "partly convertible debenture", "optionally convertible debenture", "warrant"], why: "NCDs are pure debt." },
  { q: "Short-term debt instruments are used to raise money for periods:", a: "not exceeding one year", d: ["of 5 to 7 years", "above 10 years", "of exactly 90 days", "of at least 3 years"], why: "Treasury bills, commercial paper and certificates of deposit are short-term." },
  { q: "A bond issued in a foreign country, in that country's currency, is called a:", a: "foreign bond", d: ["Euro bond", "domestic bond", "masala bond", "global depository receipt"], why: "A foreign bond uses the currency of the country where it is issued." },
  { q: "A Euro bond is:", a: "an external bond issued in a currency different from the local currency of the country of issue", d: ["a bond issued only in Europe", "a bond issued only in euros", "a bond issued by the European central bank", "a bond issued in the home currency at home"], why: "The name does not mean Europe or the euro." },
  { q: "Masala bonds are:", a: "rupee-denominated bonds issued outside India, where the investor bears the currency risk", d: ["dollar bonds issued in India", "rupee bonds issued in India by foreign firms", "bonds where the Indian issuer bears the currency risk", "bonds issued by the RBI at home"], why: "If the rupee weakens, the foreign investor gets less in their own currency." },
  { q: "A warrant gives its holder:", a: "the right, but not the obligation, to buy shares of the issuer at a pre-determined price after a specified period", d: ["the obligation to buy shares at a fixed price", "the right to vote in the company", "a fixed coupon payable half-yearly", "the right to sell shares back at par"], why: "Warrants are issued by companies on their own shares." },
  { q: "The Sensex is a market-cap weighted index of how many stocks?", a: "30", d: ["50", "40", "100", "500"], why: "Sensex has 30, Nifty 50 has 50 and the MSEI SX40 has 40." },
  { q: "Units of an open-ended mutual fund scheme are bought and sold:", a: "with the fund at prices linked to NAV, with no fixed maturity", d: ["only on the stock exchange", "only at the end of the scheme term", "at a fixed face value of ₹ 10", "only by institutions"], why: "Closed-ended units are listed instead." },
  { q: "Compared with a mutual fund scheme, an ETF typically:", a: "is listed and traded at live prices, with a lower expense ratio", d: ["cannot be bought in single units", "has a higher expense ratio", "trades only at the end-of-day NAV", "is actively managed"], why: "ETFs are passive and exchange-traded." },
  { q: "Preference shares differ from equity shares in that preference shareholders:", a: "get dividend before equity holders but have no voting rights", d: ["have voting rights and rank after equity holders", "must always receive the full dividend as an obligation", "rank after creditors and equity holders", "receive no fixed dividend"], why: "Preference shares mix equity and debt features." },
  { q: "A convertible debenture that converts at the holder's choice is a:", a: "optionally convertible debenture (OCD)", d: ["fully convertible debenture", "non-convertible debenture", "partly convertible debenture", "preference share"], why: "FCDs convert entirely; PCDs convert in part." },
  { q: "The main drawback of convertible debentures for existing shareholders is:", a: "dilution of their holding when new shares are issued on conversion", d: ["a higher coupon", "no right to dividends", "compulsory repayment on maturity", "loss of voting rights"], why: "Conversion adds shareholders and reduces proportionate holdings." },
  { q: "An American Depositary Receipt (ADR) is:", a: "issued and traded in the USA, representing shares of a non-US company", d: ["issued in India for a foreign company", "traded in more than one country", "issued in the UK by an Indian company", "a bond issued in dollars"], why: "An IDR is the Indian equivalent for a foreign company." },
  { q: "Sponsored depositary receipts are those where:", a: "the issuing company delivers the shares and starts the process", d: ["an investor delivers the shares", "the regulator delivers the shares", "no shares back them", "they trade only over the counter"], why: "Unsponsored DRs come from investor-delivered shares and generally trade over the counter." },
  { q: "Foreign Currency Convertible Bonds (FCCBs) are governed by:", a: "RBI notifications under FEMA", d: ["the Companies Act alone", "SEBI circulars on mutual funds", "the Insurance Act", "the SCRA alone"], why: "They are foreign-currency convertibles issued offshore." },
  { q: "An equity linked debenture (ELD) is usually structured so that:", a: "part of the money is invested in bonds for protection and the rest in options for equity upside", d: ["all money is invested in equity shares", "interest is fixed and independent of equity", "it carries no credit risk", "it pays dividends"], why: "Capital protection does not remove the issuer's credit risk." },
  { q: "Commodity linked debentures are most commonly linked to:", a: "gold and silver", d: ["wheat and rice", "crude oil only", "cotton only", "real estate"], why: "Precious metals dominate CLDs." },
  { q: "A REIT must keep at least what share of the value of its assets in completed, rent or income-generating properties?", a: "80%", d: ["90%", "50%", "75%", "60%"], why: "The rest may go into other assets the REIT Regulations permit, within limits." },
  { q: "An InvIT must keep at least what share of the value of its assets in completed, revenue-generating infrastructure projects?", a: "80%, with at most 20% in other permitted assets such as under-construction projects", d: ["90% of unit capital, with 10% in cash", "50%, with the rest in listed shares", "100%, with no other assets allowed", "75%, with 25% in government securities"], why: "InvITs are set up as trusts under the SEBI (Infrastructure Investment Trusts) Regulations, 2014." },
  { q: "From 1 January 2026, investments by mutual funds and Specialised Investment Funds (SIFs) in REITs are treated as:", a: "investments in equity-related instruments", d: ["investments in debt instruments", "investments in commodity derivatives", "money market investments", "investments in unlisted real estate"], why: "SEBI made the change so that mutual funds and SIFs can take a larger part in REITs." },
  { q: "Under the Warehousing (Development and Regulation) Act, a warehouse receipt is:", a: "a warehouseman's written or electronic acknowledgement of goods received for storage that he does not own", d: ["a share certificate of the warehouse company", "a futures contract on the stored goods", "a receipt for rent paid to the warehouse", "an insurance policy on the stored goods"], why: "It is negotiable if the warehouseman marks it so, and it is valid for delivery until the declared shelf-life of the goods ends." },
  { q: "Which of the following is a hard commodity?", a: "Crude oil", d: ["Wheat", "Pulses", "Cotton grown by farmers", "Rice"], why: "Hard commodities are mined or extracted; soft commodities are grown." },
  { q: "Under SEBI rules for an eligible public issue, at least what share must be allocated to retail investors?", a: "35%", d: ["50%", "15%", "10%", "60%"], why: "Retail means up to ₹ 2,00,000 invested; QIBs get at most 50%." },
  { q: "An anchor investor is a QIB applying for at least:", a: "₹ 10 crore in a book-built public issue", d: ["₹ 2 crore", "₹ 1,00,000", "₹ 50 lakh", "₹ 100 crore"], why: "Bidding for anchors opens a day before the issue." },
  { q: "Anchor investors were allotted shares at ₹ 400 a share. Book building then fixes the issue price at ₹ 420. The anchor investors:", a: "pay the additional ₹ 20 a share", d: ["keep their shares at ₹ 400 and pay nothing more", "get a refund of ₹ 20 a share", "lose their allotment", "are re-allotted at the average, ₹ 410"], why: "If the price fixed is lower than their allocation price instead, the excess is not refunded and they are allotted at the allocation price." },
  { q: "An Offer for Sale (OFS):", a: "sells existing shares, with proceeds going to the sellers and no increase in share capital", d: ["issues fresh shares to the public", "raises capital for the issuer", "is a bonus issue", "is a private placement"], why: "OFS is a secondary transaction done through the primary route." },
  { q: "Under the Companies Act, 2013, a private placement can be made to no more than:", a: "50 investors", d: ["200 investors", "10 investors", "500 investors", "1,000 investors"], why: "QIPs and preferential allotments are forms of private placement." },
  { q: "A rights holder can:", a: "exercise the right, transfer it, or let it lapse", d: ["only exercise it", "only sell it back to the company", "only convert it into a bond", "only let it lapse"], why: "Bonus shares come free; rights shares need a payment." },
  { q: "The clearing corporation acting as buyer to every seller and seller to every buyer is called:", a: "novation", d: ["rematerialisation", "arbitrage", "hedging", "pledging"], why: "Novation reduces counterparty risk." },
  { q: "Which two entities are the depositories registered with SEBI in India?", a: "NSDL and CDSL", d: ["NSE and BSE", "RBI and SEBI", "NSDL and NSE", "CDSL and MSEI"], why: "Investors access them through Depository Participants." },
  { q: "A stockbroker may appoint an authorised person:", a: "only after specific prior approval from the stock exchange, for a specific segment", d: ["without any approval", "only with the approval of the depository", "for every segment at once, after any one approval", "only after the person becomes a clearing member"], why: "Both the approval and the appointment are for a specific segment of the exchange." },
  { q: "An underwriter in the primary market:", a: "undertakes to subscribe any part of the offer not taken up by investors", d: ["keeps investors' shares in electronic form", "clears trades between brokers", "settles trades for banks", "audits the issuer"], why: "Hard underwriting is committed at the start; soft underwriting after pricing." },
  { q: "In India, who acts as underwriters?", a: "Stock brokers and merchant bankers", d: ["Depositories and custodians", "Clearing corporations", "Registrars and transfer agents", "Credit rating agencies"], why: "An underwriter commits to subscribe the part of an offer that investors do not take up." },
  { q: "The EPFO revised the EPF wage ceiling from ₹ 15,000, with effect from 17 September 2026, to:", a: "₹ 25,000", d: ["₹ 18,000", "₹ 21,000", "₹ 30,000", "₹ 50,000"], why: "Employer and employee each contribute 12% of basic salary to the EPF." },
  { q: "Participatory Notes are issued by:", a: "SEBI registered foreign portfolio investors to overseas investors who are not registered with SEBI", d: ["Indian mutual funds to NRIs", "stock exchanges to brokers", "RBI to banks", "companies to employees"], why: "They give access to Indian securities without registration." },
  { q: "Hedge funds and PIPE funds are classified as which category of AIF?", a: "Category III", d: ["Category I", "Category II", "Category IV", "They are not AIFs"], why: "Category III uses complex strategies, leverage and derivatives." },
  { q: "Proxy advisors mainly:", a: "advise institutional investors on voting and on offers by investee companies", d: ["clear trades", "hold securities in demat form", "underwrite public issues", "sell research to retail investors only"], why: "They analyse proposals and suggest how to vote." },
  { q: "Trades settled on the same day are called:", a: "cash trades (T+0)", d: ["tom trades (T+1)", "spot trades", "forward trades", "swaps"], why: "Tom is T+1; spot is normally two business days." },
  { q: "For shares on Indian stock exchanges, the settlement cycle is:", a: "T+1 for all stocks, with an optional T+0 cycle for a set of scrips specified by SEBI", d: ["T+2 for all stocks", "T+3, with an optional T+2 cycle", "T+0 for all stocks, compulsorily", "T+5 for small-cap stocks"], why: "The optional T+0 rolling settlement is a beta version that runs alongside T+1 in the equity cash market." },
  { q: "A forward contract differs from a futures contract in that a forward is:", a: "customised and traded over the counter, carrying counterparty risk", d: ["standardised and exchange traded", "guaranteed by the clearing corporation", "always settled by physical delivery", "margined every day by an exchange"], why: "Futures are standardised, exchange-traded and guaranteed." },
  { q: "The buyer of an option:", a: "pays the premium and gets a right, not an obligation", d: ["receives the premium and has an obligation", "pays no premium", "must always exercise", "writes the contract"], why: "The writer receives the premium and carries the obligation." },
  { q: "In a swap, the notional amount:", a: "is the base on which interest is computed but is not exchanged", d: ["is exchanged in full each quarter", "is paid by the buyer as premium", "is the margin deposited", "is the fixed rate"], why: "Only the interest flows are swapped." },
  { q: "Hedging aims to:", a: "offset potential losses on an existing position so that net gain or loss is about zero", d: ["maximise profits with leverage", "profit from price differences between markets", "trade on technical patterns", "borrow against securities"], why: "Hedgers avoid losses; speculators seek profit." },
  { q: "When demat securities are pledged, they:", a: "remain in the pledgor's demat account but are blocked from other use", d: ["move to the pledgee's account at once", "are converted into physical form", "are sold immediately", "lose their voting rights forever"], why: "On default the pledgee can sell after due notice and a fair chance to repay." },
  { q: "Dematerialisation is the process of:", a: "converting physical securities into electronic book-entry form", d: ["converting electronic securities into paper", "pledging securities", "settling a trade", "listing a company"], why: "Remat is the reverse." },
];

function factQ(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f.a, f.d);
  return { prompt: f.q, options, answer, solution: f.why };
}

const NAMES = ["Sahyadri Cement", "Kaveri Foods", "Godavari Pharma", "Nilgiri Tech", "Malabar Steel", "Konkan Paints"];

function indexPw(rng: Rng): DrillQuestion {
  const avg = ri(rng, 20, 90) * 10;
  const p1 = ri(rng, 10, 60) * 10;
  const p2 = ri(rng, 10, 60) * 10;
  const p3 = ri(rng, 10, 60) * 10;
  const p4 = 4 * avg - p1 - p2 - p3;
  if (p4 < 50) return indexPw(rng);
  const { options, answer } = choices(rng, avg, [avg + 40, avg - 40, p1 + p2 + p3 + p4, avg + 100]);
  return {
    prompt: <>A price-weighted index has four stocks priced at ₹ {p1}, ₹ {p2}, ₹ {p3} and ₹ {p4}, with a divisor of 4. What is the index level?</>,
    options,
    answer,
    solution: <>({p1} + {p2} + {p3} + {p4}) ÷ 4 = {p1 + p2 + p3 + p4} ÷ 4 = {avg}. Excel: =SUM(range)/4</>,
  };
}

function indexMc(rng: Rng): DrillQuestion {
  const base = pick(rng, [20000, 25000, 40000, 50000]);
  const idx = ri(rng, 90, 140) * 10;
  const cur = (base * idx) / 1000;
  const a = Math.round(cur * 0.5);
  const b = Math.round(cur * 0.3);
  const c = cur - a - b;
  const { options, answer } = choices(rng, idx, [idx + 100, idx - 100, Math.round(cur / 10), Math.round((1000 * base) / cur)]);
  return {
    prompt: <>A free-float market-cap index started at 1,000 when total free-float market cap was ₹ {base} crore. Today the three constituents are worth ₹ {a}, ₹ {b} and ₹ {c} crore. What is the index level?</>,
    options,
    answer,
    solution: <>Total today = {a} + {b} + {c} = {cur}. Level = 1,000 × {cur} ÷ {base} = {idx}. Excel: =1000*SUM(range)/{base}</>,
  };
}

function optionPay(rng: Rng): DrillQuestion {
  const kind = pick(rng, ["bc", "wc", "bp", "wp"] as const);
  const k = ri(rng, 20, 90) * 10;
  const prem = ri(rng, 2, 9) * 5;
  const itm = rng() < 0.5;
  const move = ri(rng, 2, 12) * 5;
  const isCall = kind === "bc" || kind === "wc";
  const s = isCall ? (itm ? k + move : k - move) : itm ? k - move : k + move;
  const lot = pick(rng, [10, 25, 50]);
  const buyer = kind === "bc" || kind === "bp";
  const unit = payoff(kind, s, k, prem);
  const ans = unit * lot;
  const name = { bc: "buys a call", wc: "writes (sells) a call", bp: "buys a put", wp: "writes (sells) a put" }[kind];
  const gross = Math.max(isCall ? s - k : k - s, 0);
  const { options, answer } = choices(rng, ans, [gross * lot, -ans, -gross * lot, ans + prem * lot, ans - prem * lot, ans + 5 * lot, ans - 5 * lot]);
  const inner = isCall ? `${s}-${k}` : `${k}-${s}`;
  return {
    prompt: <>An investor {name} on a fictional index with strike {k} for a premium of {prem} points, lot size {lot}. At expiry the index is at {s}. What is the net profit or loss in ₹ (negative means loss)?</>,
    options: options.map((o) => (o > 0 ? `+${o}` : `${o}`)),
    answer,
    solution: (
      <>
        Payout per unit = max({inner}, 0) = {gross}. {buyer ? `Buyer: ${gross} − premium ${prem} = ${unit}.` : `Writer: premium ${prem} − payout ${gross} = ${unit}.`} × lot {lot} = {ans}. Excel: {buyer ? `=(MAX(${inner},0)-${prem})*${lot}` : `=(${prem}-MAX(${inner},0))*${lot}`}
      </>
    ),
    shortcut: <>Buyer: payoff minus premium. Writer: premium minus payoff.</>,
  };
}

function futuresMtm(rng: Rng): DrillQuestion {
  const long = rng() < 0.5;
  const f0 = ri(rng, 40, 90) * 10;
  const p1 = f0 + (ri(rng, 1, 8) * (rng() < 0.5 ? 1 : -1)) * 5;
  const p2 = p1 + (ri(rng, 1, 8) * (rng() < 0.5 ? 1 : -1)) * 5;
  const p3 = p2 + (ri(rng, 1, 8) * (rng() < 0.5 ? 1 : -1)) * 5;
  const lot = pick(rng, [25, 50, 100]);
  const dir = long ? 1 : -1;
  const askDay2 = rng() < 0.5;
  const ans = askDay2 ? dir * (p2 - p1) * lot : dir * (p3 - f0) * lot;
  const wrong1 = -ans;
  const wrong2 = askDay2 ? dir * (p2 - f0) * lot : dir * (p3 - p2) * lot;
  const wrong3 = askDay2 ? dir * (p3 - p2) * lot : dir * (p3 - p1) * lot;
  const { options, answer } = choices(rng, ans, [wrong1, wrong2, wrong3, ans + dir * 5 * lot, ans - dir * 5 * lot, ans + 10 * lot]);
  return {
    prompt: <>An investor {long ? "buys" : "sells"} one futures lot of {lot} units at ₹ {f0}. Daily settlement prices: day 1 ₹ {p1}, day 2 ₹ {p2}, day 3 ₹ {p3}. {askDay2 ? "What is the mark-to-market cash flow on day 2" : "What is the total mark-to-market gain or loss after day 3"} (negative means loss)?</>,
    options: options.map((o) => (o > 0 ? `+${o}` : `${o}`)),
    answer,
    solution: askDay2 ? <>Day 2 MTM = {long ? "" : "−"}({p2} − {p1}) × {lot} = {ans}. Each day is measured against the previous settlement price.</> : <>Daily MTMs add up to {long ? "" : "−"}({p3} − {f0}) × {lot} = {ans}. Excel: ={dir === 1 ? "" : "-"}({p3}-{f0})*{lot}</>,
  };
}

function forwardGain(rng: Rng): DrillQuestion {
  const f = ri(rng, 20, 90) * 10;
  const diff = ri(rng, 2, 15) * 5;
  const up = rng() < 0.5;
  const s = up ? f + diff : f - diff;
  const qty = pick(rng, [100, 200, 500]);
  const buyer = rng() < 0.5;
  const ans = (buyer ? s - f : f - s) * qty;
  const { options, answer } = choices(rng, ans, [-ans, (s - f) * qty * 2, Math.abs(ans) + 5 * qty, 0, ans + 5 * qty, ans - 5 * qty]);
  return {
    prompt: <>Two parties sign a forward to trade {qty} units at ₹ {f} each, six months from now. At maturity the spot price is ₹ {s}. What is the {buyer ? "buyer's" : "seller's"} gain or loss (negative means loss)?</>,
    options: options.map((o) => (o > 0 ? `+${o}` : `${o}`)),
    answer,
    solution: <>{buyer ? `Buyer pays ${f} for something worth ${s}: (${s} − ${f})` : `Seller delivers at ${f} something worth ${s}: (${f} − ${s})`} × {qty} = {ans}. The other party has the opposite result.</>,
  };
}

function arbProfit(rng: Rng): DrillQuestion {
  const spot = ri(rng, 20, 90) * 10;
  const gap = ri(rng, 2, 6) * 5;
  const adj = ri(rng, 1, 4) * 2;
  const fut = spot + gap;
  const qty = pick(rng, [100, 200, 500]);
  const ans = (gap - adj) * qty;
  const { options, answer } = choices(rng, ans, [gap * qty, (gap + adj) * qty, adj * qty, -ans, ans + 5 * qty]);
  return {
    prompt: <>A share is ₹ {spot} in the spot market and its futures trade at ₹ {fut}. A trader buys {qty} shares in spot and sells {qty} futures at the same time. Total costs are ₹ {adj} per share. What is the locked-in profit in ₹ if both prices meet at expiry?</>,
    options: options.map((o) => (o > 0 ? `+${o}` : `${o}`)),
    answer,
    solution: <>Gap = {fut} − {spot} = {gap}; less cost {adj} = {gap - adj} per share; × {qty} = {ans}. Excel: =({fut}-{spot}-{adj})*{qty}</>,
    shortcut: <>Arbitrage profit = price gap − costs, times quantity.</>,
  };
}

function caseLet(rng: Rng, force?: number): DrillQuestion {
  return { ...caseLetPart(rng, force), caselet: true };
}

function caseLetPart(rng: Rng, force?: number): DrillQuestion {
  const name = pick(rng, NAMES);
  const size = pick(rng, [20, 40, 60]);
  const top = pick(rng, [100, 120, 200]);
  const prices = [top, top - 4, top - 8, top - 12, top - 16];
  const u = size / 10;
  const bids = prices.map(() => ri(rng, 1, 4) * u);
  let total = bids.reduce((a, b) => a + b, 0);
  if (total < size) {
    bids[bids.length - 1] += Math.ceil((size - total) / u) * u;
    total = bids.reduce((a, b) => a + b, 0);
  }
  let run = 0;
  const cum = bids.map((b) => (run += b));
  const hitIdx = cum.findIndex((c) => c >= size);
  const price = prices[hitIdx];
  const retail = (size * 35) / 100;
  const qib = (size * 50) / 100;
  const anchor = (qib * 60) / 100;
  const v = force ?? ri(rng, 0, 3);
  const data = (
    <>
      {name} runs a book-built IPO of {size} crore shares (all fresh). Bids (crore shares) at price levels: {prices.map((p, j) => `₹ ${p}: ${bids[j]}`).join("; ")}. Allocation follows the SEBI limits (retail at least 35%, QIB at most 50%, anchor up to 60% of the QIB portion).{" "}
    </>
  );
  let q: ReactNode, ans: number, wrong: number[], sol: ReactNode;
  if (v === 0) {
    q = "At what price is the issue priced (highest level at which cumulative demand covers the issue)?";
    ans = price;
    wrong = prices.filter((p) => p !== price);
    sol = <>Cumulative demand from the top: {cum.join(", ")}. The first level reaching {size} is ₹ {price}.</>;
  } else if (v === 1) {
    q = "What is the minimum allocation to retail investors, in crore shares?";
    ans = retail;
    wrong = [qib, anchor, size * 0.15, size * 0.25];
    sol = <>35% × {size} = {retail} crore.</>;
  } else if (v === 2) {
    q = "What is the maximum allocation to QIBs, in crore shares?";
    ans = qib;
    wrong = [retail, anchor, size * 0.6, size * 0.65];
    sol = <>50% × {size} = {qib} crore.</>;
  } else {
    q = "If QIBs get the maximum, up to how many crore shares can anchor investors receive?";
    ans = anchor;
    wrong = [qib, retail, size * 0.6, size * 0.3 + 1];
    sol = <>QIB portion = 50% × {size} = {qib}; anchor up to 60% of it = {anchor} crore.</>;
  }
  const { options, answer } = choices(rng, ans, wrong);
  return {
    prompt: (
      <>
        <b>Case-let.</b> {data}
        {q}
      </>
    ),
    options,
    answer,
    solution: sol,
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const r = rng();
  if (r < 0.5) return factQ(rng);
  const t = ri(rng, 0, 6);
  return [indexPw, indexMc, optionPay, futuresMtm, forwardGain, arbProfit, caseLet][t](rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseLet(mulberry32(seed), k));
}
