"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Bars, HLine, Legend, Plot, Polyline } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32, randn } from "@/lib/rng";

const r2 = (v: number) => Math.round(v * 100) / 100;
const lakh = (v: number) => `₹ ${v.toFixed(2)} lakh`;

/* ------------------------------------------------------------------ */
/* Figure 1: active vs passive                                         */
/* ------------------------------------------------------------------ */

const NOISE_RNG = mulberry32(2024);
const Z_INDEX = Array.from({ length: 30 }, () => randn(NOISE_RNG));
const Z_ACTIVE = Array.from({ length: 30 }, () => randn(NOISE_RNG));

function sampleStd(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

export function ActivePassiveSim() {
  const [market, setMarket] = useState(11);
  const [passFee, setPassFee] = useState(0.2);
  const [actFee, setActFee] = useState(1.7);
  const [alpha, setAlpha] = useState(0);
  const [years, setYears] = useState(20);
  const [te, setTe] = useState(4);
  const [noisy, setNoisy] = useState(false);

  const sim = useMemo(() => {
    const idx: [number, number][] = [[0, 10]];
    const pas: [number, number][] = [[0, 10]];
    const act: [number, number][] = [[0, 10]];
    let wi = 10;
    let wp = 10;
    let wa = 10;
    const diffs: number[] = [];
    for (let t = 1; t <= years; t++) {
      const ri0 = noisy ? Math.max(-0.6, market / 100 + 0.15 * Z_INDEX[t - 1]) : market / 100;
      const rp = ri0 - passFee / 100;
      const ra = ri0 + (alpha - actFee) / 100 + (noisy ? (te / 100) * Z_ACTIVE[t - 1] : 0);
      wi *= 1 + ri0;
      wp *= 1 + rp;
      wa *= 1 + ra;
      diffs.push(ra - ri0);
      idx.push([t, wi]);
      pas.push([t, wp]);
      act.push([t, wa]);
    }
    const top = Math.max(wi, wp, wa);
    return { idx, pas, act, wi, wp, wa, top, trackErr: sampleStd(diffs) * 100 };
  }, [market, passFee, actFee, alpha, years, te, noisy]);

  const breakEven = actFee - passFee;
  const gapPct = sim.wp > 0 ? (1 - sim.wa / sim.wp) * 100 : 0;
  const verdict =
    alpha > breakEven + 1e-9
      ? "Active wins: its skill (alpha) more than pays the extra fee."
      : alpha < breakEven - 1e-9
        ? "Index fund wins: the extra fee is bigger than the skill it buys."
        : "Dead heat: alpha exactly covers the extra fee.";

  return (
    <Figure
      title="Index fund vs active fund (fictional, ₹ 10 lakh invested)"
      caption="Start with alpha = 0: the active manager is exactly as good as the market before fees. Watch what a fee gap does over 20 years, then slide alpha up until the lines meet. Switch on yearly noise to see tracking error: the active fund wobbles around the index, the index fund hardly does."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Market return before fees" value={market} onChange={setMarket} min={6} max={14} step={0.5} format={(v) => `${v}% a year`} />
          <Slider label="Years invested" value={years} onChange={setYears} min={5} max={30} step={1} format={(v) => `${v} years`} />
          <Slider label="Index fund expense ratio" value={passFee} onChange={setPassFee} min={0} max={1} step={0.05} format={(v) => `${v.toFixed(2)}%`} />
          <Slider label="Active fund expense ratio" value={actFee} onChange={setActFee} min={0.5} max={2.5} step={0.1} format={(v) => `${v.toFixed(1)}%`} />
          <Slider label="Alpha (skill, before fees)" value={alpha} onChange={setAlpha} min={-2} max={4} step={0.1} format={(v) => `${v.toFixed(1)}% a year`} />
          <Slider label="Tracking error (active fund)" value={te} onChange={setTe} min={0} max={8} step={0.5} format={(v) => `${v}%`} disabled={!noisy} />
          <Toggle label="Add yearly noise (random market years)" checked={noisy} onChange={setNoisy} />
        </ControlGrid>
      }
    >
      <Plot x={[0, years]} y={[0, Math.ceil(sim.top * 1.05)]} ariaLabel="Growth of ₹ 10 lakh in an index fund and an active fund" xLabel="Years" yLabel="₹ lakh">
        {(s) => (
          <>
            <Polyline s={s} points={sim.idx} color={C.blue} dash="4 4" width={1.5} />
            <Polyline s={s} points={sim.pas} color={C.green} width={2.5} />
            <Polyline s={s} points={sim.act} color={C.orange} width={2.5} />
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "Market with no fees (not buyable)", color: C.blue, dash: true },
          { label: "Index fund (net of fee)", color: C.green },
          { label: "Active fund (net of fee)", color: C.orange },
        ]}
      />
      <Readouts cols={4}>
        <Readout label="Index fund ends at" value={lakh(sim.wp)} color={C.green} />
        <Readout label="Active fund ends at" value={lakh(sim.wa)} color={C.orange} />
        <Readout label="Active vs index" value={`${gapPct >= 0 ? "−" : "+"}${Math.abs(gapPct).toFixed(1)}%`} sub="difference in final wealth" />
        <Readout label="Alpha needed to break even" value={`${breakEven.toFixed(2)}%`} sub="extra fee, a year" />
      </Readouts>
      <p className="mt-3 text-sm text-zinc-700">
        <strong>{verdict}</strong> Realised tracking error this run: {noisy ? `${sim.trackErr.toFixed(1)}%` : "0% (noise is off)"}.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: insider information vs mosaic                              */
/* ------------------------------------------------------------------ */

type Piece = { id: string; text: string; upsi: boolean; weight: number; why: string };

const PIECES: Piece[] = [
  { id: "m1", text: "The annual report says Malabar Paints’ factories ran at 78% of capacity last year.", upsi: false, weight: 1, why: "Public filing. Anyone can read it, so it is fair raw material." },
  { id: "u1", text: "A board member tells you over coffee that the board has approved buying a rival. Nothing is announced yet.", upsi: true, weight: 0, why: "Specific, certain, from a reliable insider source, and it would move the price the moment it is published. That is insider information." },
  { id: "m2", text: "You phone 8 paint dealers. Six say Malabar shades are selling faster than a year ago.", upsi: false, weight: 2, why: "A channel check is primary research. Each answer is small and uncertain, so it is only a piece of the mosaic." },
  { id: "m3", text: "A raw-material supplier’s own published quarterly results show orders from paint makers are up 20%.", upsi: false, weight: 2, why: "Public data from another company. It says nothing secret about Malabar itself." },
  { id: "u2", text: "At a dinner the CFO tells you this quarter’s profit will beat estimates. Results come out next week.", upsi: true, weight: 0, why: "Unpublished results from a person at the heart of the company: certain, material and not public. Insider information." },
  { id: "m4", text: "A purchase-department employee mentions at a meet-up that the team has been unusually busy lately.", upsi: false, weight: 1, why: "A vague hint about activity. Low certainty, low impact: fine to note as one small piece of evidence." },
  { id: "m5", text: "The paint industry body’s monthly bulletin shows decorative paint volumes up 9% for the sector.", upsi: false, weight: 2, why: "Published sector data. Public, so allowed." },
  { id: "u3", text: "A promoter’s relative says a large share sale to a fund will be announced on Monday.", upsi: true, weight: 0, why: "A relative of a closely connected person passing on unannounced, price-sensitive news. Insider information." },
  { id: "m6", text: "On a plant visit you see three shifts running and trucks queuing at the gate.", upsi: false, weight: 1, why: "What you observe with your own eyes on a visit is primary research." },
  { id: "u4", text: "A friend in the accounts team sends you a draft of the unreleased quarterly results.", upsi: true, weight: 0, why: "A leaked draft of results that are not public. Insider information." },
];

type Pick = "mosaic" | "upsi";

export function MosaicGame() {
  const [sorted, setSorted] = useState<Record<string, Pick>>({});
  const [used, setUsed] = useState<Record<string, boolean>>({});

  const done = Object.keys(sorted).length;
  const right = PIECES.filter((p) => sorted[p.id] !== undefined && (sorted[p.id] === "upsi") === p.upsi).length;
  const tainted = PIECES.some((p) => p.upsi && used[p.id]);
  const strength = PIECES.reduce((a, p) => a + (!p.upsi && used[p.id] ? p.weight : 0), 0);
  const maxStrength = PIECES.reduce((a, p) => a + (!p.upsi ? p.weight : 0), 0);
  const level = strength === 0 ? "No evidence yet" : strength <= 2 ? "Thin: a hunch" : strength <= 5 ? "Reasonable view" : "Well supported";

  return (
    <Figure
      title="Mosaic piece or insider information?"
      caption="Step 1: sort every card. Step 2: assemble a view on Malabar Paints (fictional) using only the pieces you are happy to rely on. Tick an insider piece and see what happens to your conclusion."
    >
      <div className="space-y-2">
        {PIECES.map((p) => {
          const chosen = sorted[p.id];
          const ok = chosen !== undefined && (chosen === "upsi") === p.upsi;
          return (
            <div key={p.id} className="rounded-xl border border-zinc-200 bg-white p-3">
              <p className="text-sm text-zinc-800">{p.text}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant={chosen === "mosaic" ? "primary" : "secondary"} onClick={() => setSorted((o) => ({ ...o, [p.id]: "mosaic" }))}>
                  Mosaic piece (allowed)
                </Button>
                <Button size="sm" variant={chosen === "upsi" ? "primary" : "secondary"} onClick={() => setSorted((o) => ({ ...o, [p.id]: "upsi" }))}>
                  Insider information (UPSI)
                </Button>
              </div>
              {chosen !== undefined && (
                <p className="mt-2 text-[13px] leading-relaxed" style={{ color: ok ? C.green : C.red }}>
                  {ok ? "Correct. " : "Not quite. "}
                  <span className="text-zinc-700">{p.why}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
      <Readouts cols={3}>
        <Readout label="Sorted" value={`${done} / ${PIECES.length}`} />
        <Readout label="Correct" value={`${right}`} color={C.green} />
        <Readout label="Pieces that are insider" value={`${PIECES.filter((p) => p.upsi).length}`} color={C.red} />
      </Readouts>

      <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
        <div className="text-sm font-semibold text-zinc-900">Step 2: assemble the view “Malabar’s next-quarter volumes will grow”</div>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {PIECES.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-start gap-2 text-[13px] text-zinc-700">
              <input type="checkbox" className="mt-0.5" checked={!!used[p.id]} onChange={(e) => setUsed((o) => ({ ...o, [p.id]: e.target.checked }))} />
              <span>{p.text}</span>
            </label>
          ))}
        </div>
        {tainted ? (
          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-800 ring-1 ring-red-200">
            Your view now rests on insider information. It does not matter how strong it looks: a conclusion built on UPSI cannot be used. Drop that piece and tell your compliance team you received it.
          </p>
        ) : (
          <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
            Evidence strength: <strong>{level}</strong> ({strength} of {maxStrength} points from allowed pieces). Many small, public or observed facts, put together, is exactly what mosaic analysis means.
          </p>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: four lenses on Kaveri Foods                               */
/* ------------------------------------------------------------------ */

const DAYS = 120;
const PX_RNG = mulberry32(31);
const PRICES: number[] = [];
const VOLS: number[] = [];
{
  let p = 300;
  for (let t = 0; t < DAYS; t++) {
    const ret = 0.0009 + 0.013 * randn(PX_RNG);
    p *= Math.exp(ret);
    PRICES.push(Math.round(p * 100) / 100);
    VOLS.push(Math.round(100 + 3500 * Math.abs(ret) + 20 * PX_RNG()));
  }
}

function movingAverage(xs: number[], w: number): ([number, number] | null)[] {
  return xs.map((_, i) => {
    if (i < w - 1) return null;
    let s = 0;
    for (let k = i - w + 1; k <= i; k++) s += xs[k];
    return [i, s / w];
  });
}

type Stock = { name: string; growth: number; pe: number; roe: number };
const UNIVERSE: Stock[] = (() => {
  const rng = mulberry32(77);
  const names = ["Kaveri Foods", "Sahyadri Cement", "Malabar Paints", "Gagan Air", "Chakra Tyres", "Rangoli Textiles", "Narmada Pumps", "Vindhya Steel", "Himgiri Pharma", "Konkan Logistics", "Ganga Fertilisers", "Thar Solar", "Nilgiri Tea", "Lotus Retail", "Surya Software", "Pinaka Defence", "Dwaraka Ports", "Ashoka Auto", "Malwa Dairy", "Chola Chemicals"];
  return names.map((name, i) => {
    if (i === 0) return { name, growth: 14, pe: 22, roe: 19 };
    return { name, growth: 2 + Math.floor(rng() * 27), pe: 8 + Math.floor(rng() * 33), roe: 5 + Math.floor(rng() * 26) };
  });
})();

type Lens = "technical" | "fundamental" | "quant" | "behavioural";

const LENS_TEXT: Record<Lens, { asks: string; ignores: string }> = {
  technical: {
    asks: "What are price and volume doing? Is the trend up, down or sideways, and is volume backing it?",
    ignores: "What the business earns, what it owes, who runs it. The approach assumes all of that is already inside the price.",
  },
  fundamental: {
    asks: "What is the share worth, given the profits and cash the business should produce over the years? Is the price above or below that?",
    ignores: "The short-term path of the price. A cheap share can stay cheap for a long time.",
  },
  quant: {
    asks: "Which measurable numbers (growth, valuation, returns, price moves) line up with better outcomes, and which shares pass the rules?",
    ignores: "Anything that does not show up as a clean number: management quality, a new competitor, a change of accounting rules.",
  },
  behavioural: {
    asks: "Are fear or greed pushing the price away from fair value, and in which direction?",
    ignores: "It does not value the company by itself. It needs a fair-value estimate from somewhere else to measure the gap.",
  },
};

function TechnicalTab() {
  const [win, setWin] = useState(20);
  const ma = useMemo(() => movingAverage(PRICES, win), [win]);
  const maPts = ma.filter((v): v is [number, number] => v !== null);
  const pts: [number, number][] = PRICES.map((v, i) => [i, v]);
  const cut = DAYS - 20;
  const hist = PRICES.slice(0, cut);
  const resistance = Math.max(...hist);
  const support = Math.min(...hist);
  const last = PRICES[DAYS - 1];
  const recentVol = VOLS.slice(-10).reduce((a, b) => a + b, 0) / 10;
  const baseVol = VOLS.slice(0, DAYS - 10).reduce((a, b) => a + b, 0) / (DAYS - 10);
  const volRatio = recentVol / baseVol;
  const lo = Math.floor(Math.min(...PRICES) / 10) * 10;
  const hi = Math.ceil(Math.max(...PRICES) / 10) * 10;
  const place = last > resistance ? "above the old resistance" : last < support ? "below the old support" : last > resistance * 0.97 ? "close to resistance" : last < support * 1.03 ? "close to support" : "in the middle of its range";
  return (
    <div>
      <Slider label="Moving-average window" value={win} onChange={setWin} min={2} max={40} step={1} format={(v) => `${v} days`} hint="Longer window = smoother line, slower to turn." />
      <Plot x={[0, DAYS]} y={[lo, hi]} ariaLabel="Synthetic Kaveri Foods price with moving average, support and resistance" height={260} xLabel="Day" yLabel="₹">
        {(s) => (
          <>
            <HLine s={s} y={resistance} color={C.red} dash="5 4" />
            <HLine s={s} y={support} color={C.green} dash="5 4" />
            <Polyline s={s} points={pts} color={C.blue} width={1.5} />
            {maPts.length > 1 && <Polyline s={s} points={maPts} color={C.orange} width={2.5} />}
          </>
        )}
      </Plot>
      <Plot
        x={[0, DAYS]}
        y={[0, Math.ceil(Math.max(...VOLS) / 50) * 50]}
        ariaLabel="Synthetic daily volume"
        height={110}
        yLabel="Volume"
        axes="frame"
      >
        {(s) => <Bars s={s} data={VOLS.map((v, i) => ({ x0: i, x1: i + 0.8, y: v }))} color={C.violet} />}
      </Plot>
      <Legend
        items={[
          { label: "Illustrative price", color: C.blue },
          { label: `${win}-day moving average`, color: C.orange },
          { label: "Resistance (past high)", color: C.red, dash: true },
          { label: "Support (past low)", color: C.green, dash: true },
        ]}
      />
      <Readouts cols={3}>
        <Readout label="Last price" value={`₹ ${last.toFixed(2)}`} sub={place} />
        <Readout label="Resistance / support" value={`${resistance.toFixed(0)} / ${support.toFixed(0)}`} sub="from the first 100 days" />
        <Readout label="Volume, last 10 days vs earlier" value={`${volRatio.toFixed(2)}×`} sub={volRatio > 1.15 ? "heavier: backs the move" : volRatio < 0.9 ? "lighter: weak confirmation" : "about normal"} />
      </Readouts>
    </div>
  );
}

function FundamentalTab() {
  const [eps, setEps] = useState(20);
  const [pe, setPe] = useState(18);
  const last = PRICES[DAYS - 1];
  const value = eps * pe;
  const gap = (last / value - 1) * 100;
  return (
    <div>
      <ControlGrid cols={2}>
        <Slider label="Expected earnings per share (₹)" value={eps} onChange={setEps} min={10} max={40} step={1} format={(v) => `₹ ${v}`} />
        <Slider label="Fair price-to-earnings multiple" value={pe} onChange={setPe} min={10} max={30} step={1} format={(v) => `${v}×`} />
      </ControlGrid>
      <div className="mt-4 space-y-2">
        {[
          { label: "Intrinsic value (your estimate)", v: value, color: C.green },
          { label: "Market price (illustrative)", v: last, color: C.blue },
        ].map((b) => (
          <div key={b.label}>
            <div className="flex justify-between text-xs text-zinc-600">
              <span>{b.label}</span>
              <span className="font-mono">₹ {b.v.toFixed(0)}</span>
            </div>
            <div className="h-4 rounded bg-zinc-100">
              <div className="h-4 rounded" style={{ width: `${Math.min(100, (b.v / 800) * 100).toFixed(2)}%`, backgroundColor: b.color }} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-zinc-700">
        {gap < -5 ? (
          <>Price is <strong>{Math.abs(gap).toFixed(0)}% below</strong> your value: on these assumptions this is the “attractive at this price” case.</>
        ) : gap > 5 ? (
          <>Price is <strong>{gap.toFixed(0)}% above</strong> your value: on these assumptions the share is expensive; a fundamental investor would avoid it or sell.</>
        ) : (
          <>Price is within 5% of your value: roughly fairly priced on these assumptions.</>
        )}{" "}
        Notice that the answer is only as good as the earnings and multiple you chose. Later lessons show how to estimate both properly.
      </p>
    </div>
  );
}

function QuantTab() {
  const [minGrowth, setMinGrowth] = useState(10);
  const [maxPe, setMaxPe] = useState(25);
  const [minRoe, setMinRoe] = useState(15);
  const rows = UNIVERSE.map((s) => ({ ...s, pass: s.growth >= minGrowth && s.pe <= maxPe && s.roe >= minRoe }));
  const n = rows.filter((r) => r.pass).length;
  return (
    <div>
      <ControlGrid cols={3}>
        <Slider label="Earnings growth at least" value={minGrowth} onChange={setMinGrowth} min={0} max={25} step={1} format={(v) => `${v}%`} />
        <Slider label="P/E at most" value={maxPe} onChange={setMaxPe} min={8} max={40} step={1} format={(v) => `${v}×`} />
        <Slider label="Return on equity at least" value={minRoe} onChange={setMinRoe} min={5} max={30} step={1} format={(v) => `${v}%`} />
      </ControlGrid>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 text-left text-zinc-500">
              <th className="py-1 pr-2">Company (fictional)</th>
              <th className="px-2">Growth %</th>
              <th className="px-2">P/E</th>
              <th className="px-2">ROE %</th>
              <th className="px-2">Passes?</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className={r.pass ? "bg-emerald-50 text-zinc-900" : "text-zinc-400"}>
                <td className="py-0.5 pr-2 font-medium">{r.name}</td>
                <td className="px-2 font-mono">{r.growth}</td>
                <td className="px-2 font-mono">{r.pe}</td>
                <td className="px-2 font-mono">{r.roe}</td>
                <td className="px-2">{r.pass ? "yes" : "no"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-zinc-700">
        <strong>{n} of {rows.length}</strong> shares pass your rules. The screen is fast and repeatable, but it says nothing about <em>why</em> a number is what it is. If a company changed its business model or accounting last year, its history is not comparable, and that is the chapter’s main limit on a pure number-driven approach.
      </p>
    </div>
  );
}

function BehaviouralTab() {
  const [mood, setMood] = useState(30);
  const [width, setWidth] = useState(12);
  const N = 81;
  const fair: [number, number][] = [];
  const mkt: [number, number][] = [];
  for (let t = 0; t < N; t++) {
    const f = 100 * 1.004 ** t;
    fair.push([t, f]);
    mkt.push([t, f * (1 + (mood / 100) * Math.exp(-(((t - 40) / width) ** 2)))]);
  }
  const peakGap = mood;
  const lo = Math.floor(Math.min(...fair.map((p) => p[1]), ...mkt.map((p) => p[1])) / 10) * 10;
  const hi = Math.ceil(Math.max(...fair.map((p) => p[1]), ...mkt.map((p) => p[1])) / 10) * 10;
  return (
    <div>
      <ControlGrid cols={2}>
        <Slider label="Crowd mood at the peak (−fear, +greed)" value={mood} onChange={setMood} min={-30} max={50} step={5} format={(v) => `${v > 0 ? "+" : ""}${v}% vs fair value`} />
        <Slider label="How long the mood lasts" value={width} onChange={setWidth} min={4} max={25} step={1} format={(v) => `${v} periods`} />
      </ControlGrid>
      <Plot x={[0, N - 1]} y={[lo, hi]} ariaLabel="Fair value and a price pushed away from it by crowd mood (illustrative)" height={260} xLabel="Period" yLabel="Index">
        {(s) => (
          <>
            <Polyline s={s} points={fair} color={C.green} dash="5 4" width={2} />
            <Polyline s={s} points={mkt} color={C.magenta} width={2.5} />
          </>
        )}
      </Plot>
      <Legend items={[{ label: "Fair value (steady growth)", color: C.green, dash: true }, { label: "Market price", color: C.magenta }]} />
      <p className="mt-3 text-sm text-zinc-700">
        {peakGap >= 10
          ? "Greed phase: the price runs above fair value. Typical culprits are herd behaviour, overconfidence and extrapolating the recent past."
          : peakGap <= -10
            ? "Fear phase: the price sinks below fair value. Typical culprits are panic selling and the pain of losses weighing more than equal gains."
            : "Calm market: price stays close to fair value, so there is little for this lens to say."}{" "}
        The lens needs a fair-value estimate from elsewhere. Gap at the peak: <strong>{peakGap > 0 ? "+" : ""}{peakGap}%</strong>.
      </p>
    </div>
  );
}

export function FourLenses() {
  const [lens, setLens] = useState<Lens>("technical");
  const t = LENS_TEXT[lens];
  return (
    <Figure
      title="Four lenses on one stock: Kaveri Foods (fictional, synthetic data)"
      caption="Same company, four different questions. Switch tabs, move the controls, and read what each lens asks and what it leaves out."
    >
      <Segmented
        value={lens}
        onChange={setLens}
        options={[
          { value: "technical", label: "Technical" },
          { value: "fundamental", label: "Fundamental" },
          { value: "quant", label: "Quantitative" },
          { value: "behavioural", label: "Behavioural" },
        ]}
      />
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-emerald-50 p-3 text-[13px] text-emerald-950 ring-1 ring-emerald-200">
          <strong>It asks: </strong>
          {t.asks}
        </div>
        <div className="rounded-xl bg-amber-50 p-3 text-[13px] text-amber-950 ring-1 ring-amber-200">
          <strong>It ignores: </strong>
          {t.ignores}
        </div>
      </div>
      <div className="mt-4">
        {lens === "technical" && <TechnicalTab />}
        {lens === "fundamental" && <FundamentalTab />}
        {lens === "quant" && <QuantTab />}
        {lens === "behavioural" && <BehaviouralTab />}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: commodity driver boards                                   */
/* ------------------------------------------------------------------ */

type Dir = "neg" | "0" | "pos";
type Driver = { id: string; label: string; pos: string; neg: string; why: string };

const GOLD: Driver[] = [
  { id: "rates", label: "Monetary policy", pos: "Rates cut", neg: "Rates hiked", why: "Lower interest rates make a metal that pays no interest cheaper to hold; hikes do the opposite." },
  { id: "usd", label: "U.S. dollar", pos: "Dollar weaker", neg: "Dollar stronger", why: "Gold is priced in dollars, so a weaker dollar makes it cheaper for buyers in other currencies." },
  { id: "econ", label: "Economic data", pos: "Weaker data", neg: "Stronger data", why: "Weak growth sends investors looking for safety; strong data pulls them toward riskier assets." },
  { id: "infl", label: "Inflation", pos: "Inflation higher", neg: "Inflation lower", why: "Gold is treated as an inflation hedge, so rising prices lift its appeal." },
  { id: "supply", label: "Supply", pos: "Supply lower", neg: "Supply higher", why: "Less metal reaching the market supports the price." },
  { id: "demand", label: "Demand", pos: "Demand stronger", neg: "Demand weaker", why: "Jewellery, investment and central-bank buying all add to demand." },
  { id: "etf", label: "Gold ETFs", pos: "ETF buying", neg: "ETF selling", why: "ETF inflows mean investors are adding gold exposure." },
  { id: "cb", label: "Central banks", pos: "Banks buying", neg: "Banks selling", why: "Central banks hold gold as a reserve; big buying is a large source of demand." },
  { id: "pol", label: "Political climate", pos: "Unstable", neg: "Stable", why: "Gold is a safe haven: turmoil sends money to it, calm lets it drift." },
  { id: "stock", label: "Stock market", pos: "Bear market", neg: "Bull market", why: "Gold tends to move opposite to stocks, so a falling stock market goes with a rising gold price." },
  { id: "bond", label: "Bond market", pos: "Yields lower", neg: "Yields higher", why: "Lower yields mean less income is given up by holding gold; higher yields make bonds a stronger rival." },
];

const CRUDE: Driver[] = [
  { id: "opec", label: "OPEC production", pos: "Output limited", neg: "Output raised", why: "OPEC is a large supplier: curbing output tightens supply, raising it floods the market." },
  { id: "usprod", label: "U.S. production", pos: "Output falls", neg: "Output rises", why: "The U.S. is also a top producer, so its output moves global supply." },
  { id: "rigs", label: "U.S. oil rig count", pos: "Rigs fall", neg: "Rigs rise", why: "Rig counts show how much drilling, and so future supply, is coming." },
  { id: "inv", label: "U.S. inventories", pos: "Stocks falling", neg: "Stocks rising", why: "Falling stockpiles mean demand is eating into supply; rising stockpiles mean surplus." },
  { id: "usd", label: "U.S. dollar", pos: "Dollar weaker", neg: "Dollar stronger", why: "Oil is priced in dollars, so a weaker dollar makes it cheaper for other currency holders." },
  { id: "econ", label: "Economic growth", pos: "Economy expanding", neg: "Economy contracting", why: "Growth burns more fuel; contraction cuts demand." },
  { id: "pol", label: "Political situation", pos: "Unrest (Middle East)", neg: "Calm", why: "The Middle East holds the largest share of known reserves, so unrest there threatens supply." },
  { id: "weather", label: "Gulf of Mexico weather", pos: "Extreme weather", neg: "Calm weather", why: "Hurricane season can shut offshore output and ports." },
  { id: "stocks", label: "Stock market", pos: "Bullish", neg: "Bearish", why: "A bullish market signals optimism about growth and fuel demand." },
];

const GOLD_PRESET: Record<string, Dir> = { pol: "pos", stock: "pos", bond: "pos", usd: "pos", cb: "pos", rates: "pos" };
const CRUDE_PRESET: Record<string, Dir> = { opec: "pos", inv: "pos", pol: "pos", weather: "pos", econ: "pos" };

const PATH_RNG = mulberry32(5);
const PATH_NOISE = Array.from({ length: 31 }, () => randn(PATH_RNG));

export function DriverBoard() {
  const [which, setWhich] = useState<"gold" | "crude">("gold");
  const [state, setState] = useState<Record<string, Dir>>({});
  const drivers = which === "gold" ? GOLD : CRUDE;
  const keyOf = (id: string) => `${which}:${id}`;
  const dirOf = (id: string): Dir => state[keyOf(id)] ?? "0";
  const score = drivers.reduce((a, d) => a + (dirOf(d.id) === "pos" ? 1 : dirOf(d.id) === "neg" ? -1 : 0), 0);
  const up = drivers.filter((d) => dirOf(d.id) === "pos").length;
  const down = drivers.filter((d) => dirOf(d.id) === "neg").length;
  const endLevel = Math.max(20, 100 * (1 + 0.03 * score));
  const path: [number, number][] = PATH_NOISE.map((z, t) => {
    const prog = t / 30;
    const level = 100 + (endLevel - 100) * (1 - (1 - prog) ** 2);
    return [t, Math.round((level + z * 1.2 * (1 - prog * 0.6)) * 100) / 100] as [number, number];
  });
  path[0] = [0, 100];
  path[30] = [30, endLevel];
  const lo = Math.floor(Math.min(...path.map((p) => p[1]), 100) / 10) * 10 - 10;
  const hi = Math.ceil(Math.max(...path.map((p) => p[1]), 100) / 10) * 10 + 10;
  const active = drivers.filter((d) => dirOf(d.id) !== "0");

  const apply = (preset: Record<string, Dir>) =>
    setState((o) => {
      const n = { ...o };
      for (const d of drivers) delete n[keyOf(d.id)];
      for (const [id, v] of Object.entries(preset)) n[keyOf(id)] = v;
      return n;
    });

  return (
    <Figure
      title="Driver board: what moves gold and crude oil"
      caption="Set each driver the way a news story might. The line is an illustrative index (100 = today); every driver nudges it 3% with equal weight, which real markets do not do. Try the preset, then undo one driver at a time."
    >
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={which} onChange={setWhich} options={[{ value: "gold", label: "Gold" }, { value: "crude", label: "Crude oil" }]} />
        <Button size="sm" variant="secondary" onClick={() => apply(which === "gold" ? GOLD_PRESET : CRUDE_PRESET)}>
          {which === "gold" ? "Preset: fear spike" : "Preset: supply squeeze"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => apply({})}>
          Reset
        </Button>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {drivers.map((d) => (
          <div key={d.id} className="rounded-xl border border-zinc-200 bg-white p-2.5">
            <Segmented
              size="sm"
              label={d.label}
              value={dirOf(d.id)}
              onChange={(v) => setState((o) => ({ ...o, [keyOf(d.id)]: v }))}
              options={[
                { value: "neg", label: d.neg },
                { value: "0", label: "No change" },
                { value: "pos", label: d.pos },
              ]}
            />
          </div>
        ))}
      </div>
      <Plot x={[0, 30]} y={[lo, hi]} ariaLabel={`Illustrative ${which} price index under the chosen drivers`} height={220} xLabel="Time" yLabel="Index">
        {(s) => (
          <>
            <HLine s={s} y={100} color={C.faint} dash="4 4" />
            <Polyline s={s} points={path} color={score >= 0 ? C.green : C.red} width={2.5} />
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="Pushing price up" value={`${up}`} color={C.green} />
        <Readout label="Pushing price down" value={`${down}`} color={C.red} />
        <Readout label="Illustrative level" value={endLevel.toFixed(0)} sub="start = 100" />
      </Readouts>
      <ul className="mt-3 space-y-1.5 text-[13px] text-zinc-700">
        {active.length === 0 && <li>No driver set yet. Pick conditions above to see the reasoning.</li>}
        {active.map((d) => (
          <li key={d.id}>
            <strong style={{ color: dirOf(d.id) === "pos" ? C.green : C.red }}>{dirOf(d.id) === "pos" ? "▲ " : "▼ "}{dirOf(d.id) === "pos" ? d.pos : d.neg}:</strong> {d.why}
          </li>
        ))}
      </ul>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 5: commodity price flowing into equities                     */
/* ------------------------------------------------------------------ */

type Firm = { name: string; sector: string; kind: "consumer" | "producer"; S: number; O: number; note: string };

// Per ₹ 100 of sales. Consumers: S = crude-linked cost, O = all other costs. Producer: S unused, O = fixed cost.
const FIRMS: Firm[] = [
  { name: "Gagan Air", sector: "Airline", kind: "consumer", S: 30, O: 62, note: "Fuel is a large share of every flight’s cost." },
  { name: "Rangoli Paints", sector: "Paints", kind: "consumer", S: 35, O: 47, note: "Many paint raw materials are crude derivatives." },
  { name: "Chakra Tyres", sector: "Tyres", kind: "consumer", S: 30, O: 58, note: "Synthetic rubber and carbon black follow crude." },
  { name: "Sagar Fuels", sector: "Oil marketer", kind: "consumer", S: 88, O: 10, note: "Buys crude, sells fuel: margin depends on how fast it can reprice." },
  { name: "Deccan Drilling", sector: "Upstream producer", kind: "producer", S: 0, O: 55, note: "Sells crude: revenue moves with the price, costs barely do." },
];

const BASE_CRUDE = 80;

export function CrudeTransmission() {
  const [price, setPrice] = useState(95);
  const [pass, setPass] = useState(30);
  const d = price / BASE_CRUDE - 1;
  const pt = pass / 100;

  const rows = FIRMS.map((f) => {
    if (f.kind === "producer") {
      const rev0 = 100;
      const m0 = ((rev0 - f.O) / rev0) * 100;
      const rev = 100 * (1 + d);
      const m1 = ((rev - f.O) / rev) * 100;
      return { ...f, m0, m1 };
    }
    const profit0 = 100 - f.S - f.O;
    const m0 = profit0;
    const rev = 100 + pt * f.S * d;
    const profit = profit0 - f.S * d * (1 - pt);
    const m1 = (profit / rev) * 100;
    return { ...f, m0, m1 };
  });
  const maxAbs = 20;

  return (
    <Figure
      title="From a crude price move to sectors, inflation and the rupee"
      caption="Move the (fictional) crude price away from its starting level of 80 and watch each company’s operating margin. Then raise the pass-through: the more of its extra cost a company can charge customers, the smaller its hit."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Crude price (illustrative, $ a barrel)" value={price} onChange={setPrice} min={50} max={120} step={5} format={(v) => `$ ${v}`} hint="Starting level 80" />
          <Slider label="Share of cost rise passed to customers" value={pass} onChange={setPass} min={0} max={100} step={10} format={(v) => `${v}%`} hint="Applies to the cost-paying companies" />
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        {rows.map((r) => {
          const ch = r.m1 - r.m0;
          const good = ch >= 0;
          return (
            <div key={r.name} className="rounded-xl border border-zinc-200 bg-white p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-sm font-semibold text-zinc-900">
                  {r.name} <span className="font-normal text-zinc-500">· {r.sector}</span>
                </div>
                <div className="font-mono text-sm tabular-nums" style={{ color: Math.abs(ch) < 0.05 ? C.muted : good ? C.green : C.red }}>
                  {r.m0.toFixed(1)}% → {r.m1.toFixed(1)}% ({ch >= 0 ? "+" : "−"}{Math.abs(ch).toFixed(1)} pts)
                </div>
              </div>
              <div className="mt-1.5 flex h-2.5 items-center">
                <div className="flex h-2.5 w-1/2 justify-end rounded-l bg-zinc-100">
                  {ch < 0 && <div className="h-2.5 rounded-l" style={{ width: `${Math.min(100, (Math.abs(ch) / maxAbs) * 100).toFixed(2)}%`, backgroundColor: C.red }} />}
                </div>
                <div className="flex h-2.5 w-1/2 rounded-r bg-zinc-100">
                  {ch > 0 && <div className="h-2.5 rounded-r" style={{ width: `${Math.min(100, (ch / maxAbs) * 100).toFixed(2)}%`, backgroundColor: C.green }} />}
                </div>
              </div>
              <p className="mt-1.5 text-xs text-zinc-600">
                {r.note} {Math.abs(ch) < 0.05 ? "Margin unchanged." : good ? "Margin up: profits and the share are supported." : "Margin down: profits and the share are under pressure."}
              </p>
            </div>
          );
        })}
      </div>
      <Readouts cols={3}>
        <Readout label="Crude vs start" value={`${d >= 0 ? "+" : "−"}${Math.abs(d * 100).toFixed(1)}%`} />
        <Readout label="Country import bill (index)" value={(100 * (1 + d)).toFixed(0)} sub="same barrels, new price (start = 100)" />
        <Readout label="Pressure on inflation" value={d > 0.02 ? "Higher" : d < -0.02 ? "Lower" : "Neutral"} color={d > 0.02 ? C.red : d < -0.02 ? C.green : C.muted} />
      </Readouts>
      <p className="mt-3 text-sm text-zinc-700">
        {d > 0.02
          ? "A crude importer such as India needs more dollars for the same barrels, which weighs on the rupee, and dearer fuel and freight feed into general prices. This part is standard economics rather than the workbook’s own text."
          : d < -0.02
            ? "Cheaper crude trims the import bill, eases the pull on the rupee and takes some pressure off prices (standard economics, not the workbook’s own text)."
            : "Crude is near its starting level, so no transmission to report."}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Exam drill                                                          */
/* ------------------------------------------------------------------ */

type Fact = [string, string, string, string, string, string];

const FACTS: Fact[] = [
  ["An investor, unlike a trader, mainly hopes to gain because…", "the value of the asset itself can grow over time", "a price pattern will repeat in a few days", "the spread between buy and sell price will be captured", "a tip about an unannounced event is correct", "the exchange will change margin rules"],
  ["What is a trader’s usual motivation, as per the workbook?", "Profiting from price patterns and anomalies without a change in fundamental value", "Holding for decades to collect dividends", "Matching an index at the lowest cost", "Estimating intrinsic value from cash flows", "Avoiding all short-term movement"],
  ["A person who relies on price patterns and charting techniques is called a…", "chartist", "passive investor", "mosaic analyst", "credit rater", "arbitrageur of tax"],
  ["A market participant whose whole buy-and-sell cycle is completed within one day is a…", "day trader", "passive investor", "fundamental analyst", "long-term investor", "econometrician"],
  ["Active investing aims to earn a return that is…", "above the return of the broader asset class", "equal to a bank deposit rate", "exactly the index return", "free of any risk", "equal to inflation"],
  ["A passive investor typically…", "buys all the securities in an index", "picks only undervalued shares", "trades on every news item", "uses a chart for entry and exit", "avoids the asset class altogether"],
  ["Which strategy normally involves more effort and more transactions?", "Active investing", "Passive investing", "Both involve exactly the same", "Neither involves transactions", "Indexing"],
  ["A passive investor’s analysis is mostly limited to…", "the broader asset class", "individual company annual reports", "daily candlestick patterns", "insider tips", "the CEO’s plans"],
  ["In the workbook’s division of an analyst’s role, “research” means…", "obtaining the information needed for a research question", "reaching a conclusion from the information", "writing the final rating only", "trading on the conclusion", "auditing the company"],
  ["Which of these is primary research?", "Visiting a company’s plant and talking to its suppliers", "Reading a published industry report", "Reading last year’s annual report", "Reading a newspaper’s market column", "Downloading historical prices"],
  ["Why is an annual report not enough for an analyst?", "It is published once a year, so it gets dated, and it may cover industry and economy only lightly", "It is always inaccurate", "It is not public", "It only contains price charts", "It is written for traders"],
  ["Insider information in this chapter is…", "price-sensitive information not available to the public, held by people closely connected to the company", "any news item published by the exchange", "a rumour in a newspaper", "an industry report sold by a research firm", "data on past prices"],
  ["Which is the best example of insider information?", "The CEO describing an unpublished acquisition proposal", "A dealer saying sales feel slow this month", "A published sector bulletin", "An employee saying the purchase team is busier", "A competitor’s public results"],
  ["Collecting several small pieces of public and non-public information to form a view is called…", "mosaic analysis, which is acceptable", "insider trading, which is illegal", "front running", "passive investing", "technical analysis"],
  ["Whether a piece of information is insider information depends mainly on its…", "source, impact and certainty", "length, colour and price", "exchange, sector and currency", "age and file format", "country and language"],
  ["Technical analysis assumes that company fundamentals, economic factors and sentiment are…", "already reflected in the price", "irrelevant to every investor", "visible only in annual reports", "known only to insiders", "slower than price to change"],
  ["Which trio does technical analysis use to understand price behaviour?", "Price history, volume and time span", "Revenue, debt and dividend", "Inflation, rates and exchange rate", "Beta, alpha and tracking error", "Source, impact and certainty"],
  ["In technical analysis, what does volume mainly tell you?", "How strong the trend behind a price move is", "The intrinsic value of the share", "The company’s debt level", "The dividend yield", "The credit rating"],
  ["A price breaks through resistance on strong volume. This may suggest…", "the trend has accelerated and the supply-demand balance has shifted", "the move is certainly false", "the company has been delisted", "that fundamentals are irrelevant forever", "the volume data are wrong"],
  ["A support level is a price zone with…", "a lot of buying interest", "a lot of selling interest", "no trading at all", "insider activity", "regulatory limits"],
  ["A resistance level is a price zone with…", "a lot of selling interest", "a lot of buying interest", "a guaranteed price floor", "a regulatory price band", "no volume"],
  ["Chartists use moving averages mainly to…", "reduce the effect of day-to-day fluctuations and show the trend", "predict dividends", "value the company", "measure insider activity", "calculate tracking error"],
  ["Which is a chart type named in the workbook?", "Candlestick chart", "Waterfall chart", "Pie chart", "Gantt chart", "Radar chart"],
  ["Technical analysis suits which horizon best?", "Short-term trading, since fundamentals rarely change quickly", "Very long-term investing", "Only decade-long holding", "It suits no horizon", "Only passive investing"],
  ["The premise of fundamental analysis is that in the long run a share’s value is driven by…", "the profits and cash flows of the business", "chart patterns", "daily volume", "the crowd’s mood", "the index weight"],
  ["Fundamental analysis conflicts with the Efficient Market Hypothesis because EMH says…", "prices already reflect all relevant information", "prices never change", "only insiders can profit", "volume predicts returns", "markets are closed to analysts"],
  ["The three baskets of fundamental analysis are…", "economic, industry and company analysis", "price, volume and time", "supply, demand and weather", "active, passive and mixed", "source, impact and certainty"],
  ["If the market price is below intrinsic value, a fundamental investor sees…", "an attractive buying opportunity", "a reason to sell", "a technical sell signal", "an insider alert", "nothing to do with value"],
  ["A major limit of a purely quantitative approach to fundamental analysis is…", "past data may not be comparable because accounting standards and business models change", "mathematics cannot be used on equities", "it needs no data", "it only works for commodities", "it is banned by SEBI"],
  ["Quantitative methods can be used in…", "both technical and fundamental analysis", "technical analysis only", "fundamental analysis only", "neither of them", "commodities only"],
  ["Behavioural approaches assume prices move away from fair value because of…", "fear and greed of market participants", "accounting errors only", "exchange holidays", "rating agency actions only", "currency symbols"],
  ["Which of these is a supply-side factor for commodities?", "Weather such as floods or drought", "Urbanisation", "Seasonal festive demand", "Shift in consumer preferences", "Substitution between commodities"],
  ["Which of these is a demand-side factor for commodities?", "Population growth and urbanisation", "Tariffs and trade restrictions", "Sanctions", "Floods and droughts", "Wages and energy costs"],
  ["According to the workbook’s macro list, higher interest rates tend to…", "strengthen the dollar and lower commodity prices", "weaken the dollar and lift commodity prices", "have no link with commodities", "always lift gold", "lift only agricultural prices"],
  ["Which commodities does the workbook call inflation hedges?", "Gold and silver", "Crude oil and natural gas", "Wheat and sugar", "Copper and zinc", "Cotton and jute"],
  ["Which is the largest use of gold by share of demand, per the workbook?", "Jewellery", "Technology", "Central-bank reserves", "Investment", "Lubricants"],
  ["Per the workbook, gold’s relationship with stocks, bonds and currencies is typically…", "inverse", "identical", "unrelated", "positive and strong", "fixed by regulation"],
  ["A weaker U.S. dollar is generally what for the gold price?", "Positive", "Negative", "Neutral always", "Illegal to assume", "Only relevant for silver"],
  ["Crude oil quality is judged by…", "density and sulphur content", "colour and smell", "port of loading and ship size", "price and volume", "OPEC membership only"],
  ["Which benchmark trades on NYMEX?", "West Texas Intermediate (WTI)", "Brent", "Dubai only", "Gold futures only", "The Nifty"],
  ["Per the workbook, the Middle East holds approximately what share of all known oil reserves?", "57%", "40%", "50%", "80%", "25%"],
  ["Per the workbook, OPEC accounts for approximately what share of proven oil reserves?", "80%", "57%", "50%", "40%", "25%"],
  ["In the workbook's table of major crude oil producers and consumers, which country is listed as a producer but not as a consumer?", "Canada", "USA", "Russia", "Saudi Arabia", "China"],
  ["Brent crude comes from…", "the North Sea", "Oklahoma", "the Gulf of Mexico", "the Arabian Sea only", "Siberia"],
  ["Rising U.S. oil inventories are generally…", "negative for the crude price", "positive for the crude price", "irrelevant to supply and demand", "a sign of OPEC cuts", "a gold signal only"],
  ["A fall in the U.S. oil rig count is generally…", "positive for the crude price", "negative for the crude price", "unrelated to supply", "a sign of weaker dollar only", "a sign of lower demand only"],
  ["OPEC announcing production limits is generally…", "positive for the crude price", "negative for the crude price", "neutral", "a sign of inventory build-up", "irrelevant to supply"],
  ["The workbook explains the April 2020 negative WTI price mainly by…", "an expiring contract with physical delivery, little demand and buyers unwilling to take delivery during lockdowns", "OPEC doubling output that week", "a rise in the dollar", "a ban on trading", "a hurricane in the Gulf of Mexico"],
  ["The workbook says the 1973 oil crisis began when…", "OPEC members raised oil prices fourfold and banned exports to some countries", "WTI turned negative", "Brent was introduced", "U.S. rig counts doubled", "gold was delisted"],
  ["A rise in crude oil prices is typically…", "good for oil producers and bad for airlines and logistics firms", "bad for oil producers and good for airlines", "good for both", "bad for both", "irrelevant to equities"],
  ["A sharp fall in copper prices may signal…", "slowing industrial demand, weighing on metal and infrastructure shares", "rising consumer prices", "a boom in oil producers", "an end to inflation hedging", "a stronger rupee in every case"],
  ["Which statement about investment versus speculation is correct?", "Investment is a long-term disciplined activity; speculation is a short-term call", "Both are always long term", "Speculation is longer term than investment", "Investment never needs analysis", "Speculation needs no capital"],
];

function factQ(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f[1], [f[2], f[3], f[4], f[5]]);
  return {
    prompt: f[0],
    options,
    answer,
    solution: (
      <>
        The correct statement is: <strong>{f[1]}</strong>.
      </>
    ),
  };
}

/** Fee drag on a lump sum. */
function feeQ(rng: Rng): DrillQuestion {
  const P = pick(rng, [5, 8, 10, 12, 15, 20]);
  const r = pick(rng, [8, 10, 12]);
  const e = pick(rng, [1, 1.5, 2]);
  const n = pick(rng, [10, 15, 20]);
  const gross = P * (1 + r / 100) ** n;
  const net = P * (1 + (r - e) / 100) ** n;
  const askLoss = rng() < 0.5;
  const correct = r2(askLoss ? gross - net : net);
  const simple = askLoss ? P * (e / 100) * n : gross - P * (e / 100) * n;
  const distractors = askLoss ? [simple, net, gross, (gross - net) * 0.5] : [gross, simple, P * (1 + (r + e) / 100) ** n, P * (1 + r / 100) ** n * (1 - e / 100)];
  const ch = choices(rng, correct, distractors.map(r2));
  return {
    prompt: (
      <>
        A fund earns {r}% a year before costs and charges an expense ratio of {e}% a year. A corpus of ₹ {P} lakh is invested for {n} years. {askLoss ? "How much final wealth is lost to the fee, compared with a zero-fee fund?" : "What is the final value after fees (₹ lakh)?"}
      </>
    ),
    options: ch.options.map(lakh),
    answer: ch.answer,
    solution: (
      <>
        Net return = {r} − {e} = {r2(r - e)}% a year. Net value = {P} × (1 + {+((r - e) / 100).toFixed(4)})^{n} = {lakh(net)}. Zero-fee value = {P} × (1 + {r / 100})^{n} = {lakh(gross)}.
        {askLoss ? ` Loss to fees = ${lakh(gross)} − ${lakh(net)} = ${lakh(gross - net)}.` : ""}
        <br />
        In Excel: <code>=FV({+((r - e) / 100).toFixed(4)},{n},0,-{P})</code>
      </>
    ),
    shortcut: "Fees compound: never multiply the fee by the number of years.",
  };
}

/** Break-even alpha. */
function breakEvenQ(rng: Rng): DrillQuestion {
  const a = pick(rng, [0.1, 0.2, 0.3, 0.5]);
  const b = pick(rng, [1.2, 1.5, 1.8, 2.0]);
  const correct = r2(b - a);
  const ch = choices(rng, correct, [b, r2(b + a), a, r2(b - a + 0.5)]);
  return {
    prompt: (
      <>
        An index fund charges {a}% a year and an active fund charges {b}% a year. Before fees, how much a year must the active manager beat the index (alpha) just to leave the investor equally well off?
      </>
    ),
    options: ch.options.map((v) => `${v.toFixed(2)}%`),
    answer: ch.answer,
    solution: (
      <>
        The active fund needs to cover its extra fee: {b} − {a} = <strong>{correct.toFixed(2)}%</strong> a year of alpha, before fees.
      </>
    ),
    shortcut: "Break-even alpha = active fee − index fee.",
  };
}

/** End-value gap between index and active. */
function gapQ(rng: Rng): DrillQuestion {
  const m = pick(rng, [9, 10, 11, 12]);
  const a = pick(rng, [0.1, 0.2]);
  const b = pick(rng, [1.5, 2]);
  const al = pick(rng, [0, 0.5, 1]);
  const P = pick(rng, [5, 10, 20]);
  const n = pick(rng, [10, 15, 20]);
  const pas = P * (1 + (m - a) / 100) ** n;
  const act = P * (1 + (m + al - b) / 100) ** n;
  const correct = r2(pas - act);
  const ch = choices(rng, correct, [r2(P * (1 + (m + al) / 100) ** n - act), r2(act - pas), r2(P * ((m - a - (m + al - b)) / 100) * n), r2(pas)]);
  return {
    prompt: (
      <>
        The market returns {m}% a year. An index fund charges {a}%; an active fund earns {al}% a year of alpha before fees and charges {b}%. Starting with ₹ {P} lakh, by how much more does the index fund end ahead of the active fund after {n} years?
      </>
    ),
    options: ch.options.map(lakh),
    answer: ch.answer,
    solution: (
      <>
        Index net return = {m} − {a} = {r2(m - a)}%, so value = {lakh(pas)}. Active net return = {m} + {al} − {b} = {r2(m + al - b)}%, so value = {lakh(act)}. Difference = <strong>{lakh(pas - act)}</strong>.
        <br />
        In Excel: <code>=FV({+((m - a) / 100).toFixed(4)},{n},0,-{P})-FV({+((m + al - b) / 100).toFixed(4)},{n},0,-{P})</code>
      </>
    ),
  };
}

type Marg = { R: number; S: number; B: number; O: number; x: number; dS: number };

function margin(rng: Rng): Marg {
  const R = pick(rng, [500, 1000, 2000]);
  const S = 20 * ri(rng, R / 100, R / 50);
  const B = (R * pick(rng, [6, 8, 10, 12])) / 100;
  const O = R - S - B;
  let x = 5 * ri(rng, 1, 6);
  while (B - (S * x) / 100 <= 0) x -= 5;
  return { R, S, B, O, x, dS: (S * x) / 100 };
}

function marginQ(rng: Rng): DrillQuestion {
  const m = margin(rng);
  const newP = m.B - m.dS;
  const correct = r2((newP / m.R) * 100);
  const base = (m.B / m.R) * 100;
  const ch = choices(rng, correct, [r2(base), r2(base - m.x), r2(((m.B - m.dS) / (m.R - m.dS)) * 100), r2(base + m.x / 10)]);
  return {
    prompt: (
      <>
        A fictional manufacturer has sales of ₹ {m.R} crore, crude-linked raw material cost of ₹ {m.S} crore and other costs of ₹ {m.O} crore. The raw material price rises {m.x}% and the company cannot raise its selling prices. What is its new operating margin?
      </>
    ),
    options: ch.options.map((v) => `${v.toFixed(2)}%`),
    answer: ch.answer,
    solution: (
      <>
        Base profit = {m.R} − {m.S} − {m.O} = ₹ {m.B} crore ({r2(base)}%). Extra cost = {m.S} × {m.x}% = ₹ {m.dS} crore. New profit = {m.B} − {m.dS} = ₹ {newP} crore. New margin = {newP} ÷ {m.R} = <strong>{correct.toFixed(2)}%</strong>.
        <br />
        In Excel: <code>=({m.R}-{m.S}*(1+{m.x / 100})-{m.O})/{m.R}</code>
      </>
    ),
    shortcut: "Margin falls by (cost share × % rise) when prices cannot be raised.",
  };
}

/** Case-let: 4 variants on one fictional company. */
function caseletQ(rng: Rng, force?: number): DrillQuestion {
  return { ...caseletQPart(rng, force), caselet: true };
}

function caseletQPart(rng: Rng, force?: number): DrillQuestion {
  const m = margin(rng);
  const newP = m.B - m.dS;
  const variant = force ?? ri(rng, 0, 3);
  const block = (
    <div className="my-2 rounded-lg bg-zinc-50 p-3 text-sm ring-1 ring-zinc-200">
      <strong>Case: Rangoli Paints Ltd (fictional)</strong>
      <ul className="mt-1 list-disc pl-5">
        <li>Sales: ₹ {m.R} crore</li>
        <li>Crude-linked raw materials: ₹ {m.S} crore</li>
        <li>All other operating costs: ₹ {m.O} crore</li>
        <li>Crude-linked raw materials are expected to get {m.x}% dearer; the company cannot raise its prices this year.</li>
      </ul>
    </div>
  );
  const base = (m.B / m.R) * 100;
  const newM = (newP / m.R) * 100;
  const fall = (m.dS / m.B) * 100;
  const qs = [
    { q: "What is the current operating profit margin?", correct: r2(base), d: [r2(newM), r2(base + m.x / 5), r2(m.S / m.R * 100)], fmt: (v: number) => `${v.toFixed(2)}%`, sol: `Base profit = ${m.R} − ${m.S} − ${m.O} = ₹ ${m.B} crore; margin = ${m.B} ÷ ${m.R} = ${r2(base)}%.` },
    { q: "What is the extra raw material cost (₹ crore)?", correct: m.dS, d: [m.S, newP, m.x], fmt: (v: number) => `₹ ${v}`, sol: `Extra cost = ${m.S} × ${m.x}% = ₹ ${m.dS} crore.` },
    { q: "What is the new operating margin?", correct: r2(newM), d: [r2(base), r2(base - m.x), r2(fall)], fmt: (v: number) => `${v.toFixed(2)}%`, sol: `New profit = ${m.B} − ${m.dS} = ₹ ${newP} crore; margin = ${newP} ÷ ${m.R} = ${r2(newM)}%.` },
    { q: "By what percentage does operating profit fall?", correct: r2(fall), d: [m.x, r2(base - newM), r2(newM)], fmt: (v: number) => `${v.toFixed(2)}%`, sol: `Fall = ${m.dS} ÷ ${m.B} = ${r2(fall)}% (profit goes from ₹ ${m.B} to ₹ ${newP} crore).` },
  ];
  const q = qs[variant];
  const ch = choices(rng, q.correct, q.d);
  return {
    prompt: (
      <>
        {block}
        <div>{q.q}</div>
      </>
    ),
    options: ch.options.map(q.fmt),
    answer: ch.answer,
    solution: q.sol,
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const u = rng();
  if (u < 0.5) return factQ(rng);
  if (u < 0.62) return feeQ(rng);
  if (u < 0.72) return breakEvenQ(rng);
  if (u < 0.82) return gapQ(rng);
  if (u < 0.91) return marginQ(rng);
  return caseletQ(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseletQ(mulberry32(seed), k));
}
