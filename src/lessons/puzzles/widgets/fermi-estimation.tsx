"use client";

import { useState } from "react";
import { Bars, Dot, FnPath, Label, Legend, Plot, Rect, Seg } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { C } from "@/components/viz/colors";
import { normalCdf, normalPdf } from "@/lib/stats";
import { mulberry32, newSeed, randn, shuffle } from "@/lib/rng";
import { Chip, factorText, human, RunButtons } from "./_shared-a";

// ------------------------------------------------------------------
// Scenario data
// ------------------------------------------------------------------

type Factor = {
  id: string;
  label: string;
  /** +1 multiplies, -1 divides. */
  op: 1 | -1;
  lo: number;
  hi: number;
  /** Slider domain (log scale). */
  dom: [number, number];
  pct?: boolean;
  /** A constant (no uncertainty, no slider). */
  fixed?: boolean;
};

type Group = { label: string; op: 1 | -1; factors: Factor[] };

type Scenario = {
  key: "pianos" | "uber";
  question: string;
  unit: string;
  groups: Group[];
  guessDom: [number, number];
  check: string;
};

const SCENARIOS: Scenario[] = [
  {
    key: "pianos",
    question: "How many piano tuners work in Chicago?",
    unit: "tuners",
    guessDom: [1, 1e5],
    check:
      "Sanity check from the supply side: ~2.7M people is roughly 1/120 of the US, so this says the US has on the order of 10,000 piano tuners. That's a niche trade, not a rare one: plausible.",
    groups: [
      {
        label: "Tunings needed per year",
        op: 1,
        factors: [
          { id: "p-pop", label: "Chicago population", op: 1, lo: 2.5e6, hi: 3e6, dom: [1e6, 1e7] },
          { id: "p-hh", label: "People per household", op: -1, lo: 2, hi: 3, dom: [1, 6] },
          { id: "p-share", label: "Households with a piano", op: 1, lo: 0.033, hi: 0.1, dom: [0.005, 0.5], pct: true },
          { id: "p-rate", label: "Tunings per piano per year", op: 1, lo: 0.5, hi: 1, dom: [0.1, 4] },
        ],
      },
      {
        label: "Tunings one tuner does per year",
        op: -1,
        factors: [
          { id: "p-day", label: "Tunings per tuner per day", op: 1, lo: 2, hi: 4, dom: [0.5, 10] },
          { id: "p-days", label: "Working days per year", op: 1, lo: 200, hi: 250, dom: [100, 365] },
        ],
      },
    ],
  },
  {
    key: "uber",
    question: "How many Uber rides happen per day in New York City?",
    unit: "rides / day",
    guessDom: [1e3, 1e8],
    check:
      "Sanity check: NYC's taxi regulator publishes ride-hail trip records, and they show several hundred thousand app-based trips a day, most of them Uber. Same order of magnitude: good.",
    groups: [
      {
        label: "People who ride in a given week",
        op: 1,
        factors: [
          { id: "u-pop", label: "NYC residents", op: 1, lo: 8e6, hi: 8.8e6, dom: [1e6, 3e7] },
          { id: "u-boost", label: "Boost for commuters & tourists", op: 1, lo: 1.1, hi: 1.4, dom: [1, 3] },
          { id: "u-share", label: "Share who take a ride that week", op: 1, lo: 0.15, hi: 0.35, dom: [0.01, 1], pct: true },
        ],
      },
      {
        label: "Rides per rider per day",
        op: 1,
        factors: [
          { id: "u-rides", label: "Rides per rider per week", op: 1, lo: 1.5, hi: 4, dom: [0.5, 14] },
          { id: "u-7", label: "Days per week", op: -1, lo: 7, hi: 7, dom: [7, 7], fixed: true },
        ],
      },
      {
        label: "Uber's share of app rides",
        op: 1,
        factors: [{ id: "u-uber", label: "Uber's market share", op: 1, lo: 0.6, hi: 0.8, dom: [0.1, 1], pct: true }],
      },
    ],
  },
];

const Z90 = 1.6449;

type Ranges = Record<string, [number, number]>;

function initialRanges(): Ranges {
  const r: Ranges = {};
  for (const sc of SCENARIOS) for (const g of sc.groups) for (const f of g.factors) r[f.id] = [f.lo, f.hi];
  return r;
}

const fmtVal = (f: Factor, v: number) => (f.pct ? `${+(v * 100).toPrecision(2)}%` : human(v));

/** Point estimate, lognormal 90% band, naive min/max and per-factor sensitivity. */
function evaluate(sc: Scenario, ranges: Ranges) {
  let logEst = 0;
  let logMin = 0;
  let logMax = 0;
  let varSum = 0;
  const groupVals: number[] = [];
  const sens: { id: string; label: string; ratio: number; sigma2: number }[] = [];
  for (const g of sc.groups) {
    let lg = 0;
    for (const f of g.factors) {
      const [lo, hi] = ranges[f.id];
      const sign = f.op * g.op;
      const lgm = (Math.log(lo) + Math.log(hi)) / 2;
      lg += f.op * lgm;
      logEst += sign * lgm;
      // Smallest total uses the low end of multipliers and the high end of divisors.
      logMin += sign > 0 ? Math.log(lo) : -Math.log(hi);
      logMax += sign > 0 ? Math.log(hi) : -Math.log(lo);
      const sigma = Math.log(hi / lo) / (2 * Z90);
      varSum += sigma * sigma;
      if (!f.fixed) sens.push({ id: f.id, label: f.label, ratio: hi / lo, sigma2: sigma * sigma });
    }
    groupVals.push(Math.exp(lg));
  }
  const sigma = Math.sqrt(varSum);
  return {
    est: Math.exp(logEst),
    lo90: Math.exp(logEst - Z90 * sigma),
    hi90: Math.exp(logEst + Z90 * sigma),
    min: Math.exp(logMin),
    max: Math.exp(logMax),
    sigma,
    varSum,
    groupVals,
    sens: sens.sort((a, b) => b.ratio - a.ratio),
  };
}

// ------------------------------------------------------------------
// A two-handle log-scale range control
// ------------------------------------------------------------------

const toT = (v: number, [a, b]: [number, number]) => (Math.log10(v) - Math.log10(a)) / (Math.log10(b) - Math.log10(a));
const fromT = (t: number, [a, b]: [number, number]) => 10 ** (Math.log10(a) + t * (Math.log10(b) - Math.log10(a)));

function logTicks([a, b]: [number, number]): { v: number; major: boolean }[] {
  const out: { v: number; major: boolean }[] = [];
  for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** e;
      if (v >= a * 0.999 && v <= b * 1.001) out.push({ v, major: m === 1 });
    }
  }
  return out;
}

function LogRange({ f, lo, hi, color, onChange }: { f: Factor; lo: number; hi: number; color: string; onChange: (lo: number, hi: number) => void }) {
  const tl = toT(lo, f.dom);
  const th = toT(hi, f.dom);
  const tm = (tl + th) / 2;
  const ticks = logTicks(f.dom);
  return (
    <Plot x={[0, 1]} y={[0, 1]} width={340} height={50} axes="none" grid={false} margin={{ top: 4, bottom: 16, left: 12, right: 12 }} clip={false} ariaLabel={`Range for ${f.label}`}>
      {(s) => (
        <>
          <Seg s={s} x1={0} x2={1} y1={0.55} y2={0.55} color={C.grid} width={6} />
          {ticks.map((t) => (
            <g key={t.v}>
              <Seg s={s} x1={toT(t.v, f.dom)} x2={toT(t.v, f.dom)} y1={0.3} y2={0.8} color={t.major ? C.faint : C.grid} width={1} />
              {(t.major || ticks.length <= 7) && (
                <text x={s.x(toT(t.v, f.dom))} y={s.bottom + 13} textAnchor="middle" fontSize={10} fill={C.muted}>
                  {f.pct ? `${+(t.v * 100).toPrecision(2)}%` : human(t.v, 1)}
                </text>
              )}
            </g>
          ))}
          <Seg s={s} x1={tl} x2={th} y1={0.55} y2={0.55} color={color} width={6} />
          <circle cx={s.x(tm)} cy={s.y(0.55)} r={3} fill="#fff" stroke={color} strokeWidth={1.5} />
          <DragPoint s={s} x={tl} y={0.55} r={6} lock="y" step={0.02} color={color} label={`${f.label}: low end`} onChange={(t) => onChange(fromT(Math.min(t, th), f.dom), hi)} />
          <DragPoint s={s} x={th} y={0.55} r={6} lock="y" step={0.02} color={color} label={`${f.label}: high end`} onChange={(t) => onChange(lo, fromT(Math.max(t, tl), f.dom))} />
        </>
      )}
    </Plot>
  );
}

// ------------------------------------------------------------------
// 1. The estimation workbench: gut guess -> tree -> band -> sensitivity
// ------------------------------------------------------------------

const GROUP_COLORS = [C.blue, C.orange, C.aqua];

export function FermiWorkbench() {
  const [key, setKey] = useState<Scenario["key"]>("pianos");
  const [ranges, setRanges] = useState<Ranges>(initialRanges);
  const [guess, setGuess] = useState<Record<string, number>>({ pianos: 3, uber: 5 });
  const [locked, setLocked] = useState<Record<string, boolean>>({ pianos: false, uber: false });

  const sc = SCENARIOS.find((s) => s.key === key) ?? SCENARIOS[0];
  const res = evaluate(sc, ranges);
  const isLocked = locked[key];
  const g = 10 ** guess[key];
  const ratio = g / res.est;
  const inBand = g >= res.lo90 && g <= res.hi90;

  const setRange = (id: string, lo: number, hi: number) => setRanges({ ...ranges, [id]: [lo, hi] });
  const resetRanges = () => {
    const init = initialRanges();
    const next = { ...ranges };
    for (const gr of sc.groups) for (const f of gr.factors) next[f.id] = init[f.id];
    setRanges(next);
  };

  const top = res.sens[0];
  const totalVar = res.sens.reduce((a, s) => a + s.sigma2, 0) || 1;

  const narration = !isLocked
    ? "Step 1: before decomposing anything, slide to your gut answer and lock it in. Then we'll build the estimate from pieces you can actually reason about."
    : `Structured estimate ≈ ${human(res.est)} ${sc.unit} (90% band ${human(res.lo90)}–${human(res.hi90)}). Your gut guess of ${human(g)} is ${factorText(ratio)} ${ratio >= 1 ? "above" : "below"} it${inBand ? ", inside the band" : ", outside the band"}. Now drag the range handles: every factor moves the answer multiplicatively.`;

  // Log-scale result line domain: cover guess domain and everything plotted.
  const lx0 = Math.log10(sc.guessDom[0]);
  const lx1 = Math.log10(sc.guessDom[1]);

  // Tornado domain: ±1.5 decades around the estimate.
  const tc = Math.log10(res.est);
  const tw = 1.2;
  const tpos = (v: number) => Math.max(0, Math.min(100, ((Math.log10(v) - (tc - tw)) / (2 * tw)) * 100));

  return (
    <Figure
      title="Estimation workbench"
      caption={
        <>
          Each leaf is a <strong>range</strong>, not a number: drag its two handles to say how sure you are. The point estimate multiplies the geometric
          midpoints; the 90% band treats each range as a 90% interval on a log scale and adds the log-variances. The tornado chart shows how far the answer
          swings when one factor goes from its low end to its high end: refine the top bar first.
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Segmented
            label="Question"
            value={key}
            onChange={setKey}
            options={[
              { value: "pianos", label: "Piano tuners in Chicago" },
              { value: "uber", label: "Daily Uber rides in NYC" },
            ]}
          />
          <Button onClick={resetRanges} variant="ghost">
            Reset ranges
          </Button>
        </div>
        <div className="grid items-end gap-x-6 gap-y-3 rounded-xl bg-orange-50/60 p-3 ring-1 ring-orange-100 sm:grid-cols-[1fr_auto]">
          <Slider
            label="Step 1 · your gut guess, before decomposing"
            value={guess[key]}
            min={lx0}
            max={lx1}
            step={0.01}
            onChange={(v) => setGuess({ ...guess, [key]: v })}
            format={(v) => human(10 ** v)}
            disabled={isLocked}
          />
          {!isLocked ? (
            <Button variant="primary" onClick={() => setLocked({ ...locked, [key]: true })}>
              Lock in my guess
            </Button>
          ) : (
            <Button onClick={() => setLocked({ ...locked, [key]: false })}>Change my guess</Button>
          )}
        </div>
        <Narration>{narration}</Narration>
      </div>

      {/* The tree */}
      <div className="mt-4">
        <div className="mx-auto max-w-md rounded-xl border-2 border-zinc-800 bg-white px-4 py-2.5 text-center shadow-sm">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-zinc-500">{sc.question}</div>
          <div className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-zinc-900">
            {isLocked ? (
              <span className="pi-pop inline-block">
                ≈ {human(res.est)}
              </span>
            ) : (
              <span className="text-zinc-300">?</span>
            )}
          </div>
          <div className="text-[12px] text-zinc-500">{isLocked ? `90% band ${human(res.lo90)} – ${human(res.hi90)} ${sc.unit}` : "lock in a guess to reveal"}</div>
        </div>
        <div className="mx-auto h-4 w-px bg-zinc-300" />
        <div className={`grid gap-3 ${sc.groups.length === 3 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
          {sc.groups.map((gr, gi) => (
            <div key={gr.label} className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3" style={{ borderTop: `3px solid ${GROUP_COLORS[gi]}` }}>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-[13px] font-semibold text-zinc-800">
                  <span className="mr-1.5 inline-flex size-5 items-center justify-center rounded bg-zinc-800 font-mono text-[12px] text-white">
                    {gr.op > 0 ? "×" : "÷"}
                  </span>
                  {gr.label}
                </div>
                <div className="font-mono text-[13px] font-semibold tabular-nums text-zinc-900">{human(res.groupVals[gi])}</div>
              </div>
              <div className="mt-2 space-y-1.5">
                {gr.factors.map((f, fi) => {
                  const [lo, hi] = ranges[f.id];
                  return (
                    <div key={f.id} className="rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-zinc-200">
                      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                        <span className="text-zinc-700">
                          <span className="mr-1 font-mono font-bold text-zinc-400">{fi === 0 && f.op > 0 ? " " : f.op > 0 ? "×" : "÷"}</span>
                          {f.label}
                        </span>
                        <span className="shrink-0 font-mono tabular-nums text-zinc-900">
                          {f.fixed ? fmtVal(f, lo) : `${fmtVal(f, lo)} – ${fmtVal(f, hi)}`}
                        </span>
                      </div>
                      {!f.fixed && <LogRange f={f} lo={lo} hi={hi} color={GROUP_COLORS[gi]} onChange={(a, b) => setRange(f.id, a, b)} />}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Result on a log number line */}
      <div className="mt-5">
        <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">Where the answer lands (log scale)</div>
        <Plot
          x={[lx0, lx1]}
          y={[0, 3]}
          height={150}
          yTicks={[]}
          xTicks={Array.from({ length: Math.round(lx1 - lx0) + 1 }, (_, i) => lx0 + i)}
          formatX={(v) => human(10 ** v)}
          ariaLabel="Estimate, uncertainty band and gut guess on a log scale"
          clip={false}
        >
          {(s) => (
            <>
              {isLocked && (
                <>
                  <Rect s={s} x0={Math.log10(res.min)} x1={Math.log10(res.max)} y0={0.35} y1={0.85} fill={C.faint} opacity={0.25} rx={4} />
                  <Label s={s} x={Math.log10(res.min)} y={0.6} dx={4} dy={4} size={10.5} color={C.muted}>
                    all-low … all-high
                  </Label>
                  <Rect s={s} x0={Math.log10(res.lo90)} x1={Math.log10(res.hi90)} y0={1.15} y1={1.75} fill={C.blue} opacity={0.3} stroke={C.blue} rx={4} />
                  <Dot s={s} x={Math.log10(res.est)} y={1.45} r={7} color={C.blue} />
                  <Label s={s} x={Math.log10(res.est)} y={1.45} dy={-14} anchor="middle" color={C.blue} weight={700}>
                    {human(res.est)}
                  </Label>
                </>
              )}
              <path
                d={`M${s.x(guess[key])},${s.y(2.15)}l-7,-11h14z`}
                fill={isLocked ? C.orange : "#fff"}
                stroke={C.orange}
                strokeWidth={2}
              />
              <Label s={s} x={guess[key]} y={2.6} dy={2} anchor="middle" color={C.orange} weight={600} size={11}>
                gut: {human(g)}
              </Label>
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "Gut guess", color: C.orange, shape: "dot" },
            { label: "Structured estimate", color: C.blue, shape: "dot" },
            { label: "90% band (log-normal)", color: C.blue, shape: "box" },
            { label: "Naive all-low … all-high", color: C.faint, shape: "box" },
          ]}
        />
      </div>

      {/* Tornado */}
      <div className="mt-5">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-zinc-500">Sensitivity: swing of the answer per factor</div>
          {top && (
            <Chip tone="amber">
              Biggest lever: {top.label} ({Math.round((top.sigma2 / totalVar) * 100)}% of the variance)
            </Chip>
          )}
        </div>
        <div className="space-y-1.5">
          {res.sens.map((sv) => {
            const a = tpos(res.est / Math.sqrt(sv.ratio));
            const b = tpos(res.est * Math.sqrt(sv.ratio));
            return (
              <div key={sv.id} className="grid grid-cols-[minmax(0,10.5rem)_1fr_3.5rem] items-center gap-2 text-[12.5px]">
                <span className="truncate text-zinc-700" title={sv.label}>
                  {sv.label}
                </span>
                <div className="relative h-5 rounded bg-zinc-100">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-zinc-400" />
                  <div
                    className="absolute inset-y-0.5 rounded transition-all duration-300"
                    style={{ left: `${a}%`, width: `${Math.max(0.5, b - a)}%`, background: sv === top ? C.orange : C.blue, opacity: 0.85 }}
                  />
                </div>
                <span className="text-right font-mono tabular-nums text-zinc-900">×{sv.ratio.toFixed(1)}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] text-zinc-500">
          Bars span estimate ÷ √(high/low) to estimate × √(high/low), holding every other factor at its midpoint. Center line = current estimate; scale covers
          ±{tw} decades.
        </p>
      </div>
      {isLocked && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[13px] text-emerald-900 ring-1 ring-emerald-200">{sc.check}</p>}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Why decomposition works: errors add in log space like a random walk
// ------------------------------------------------------------------

const ERR_LO = -2;
const ERR_HI = 2;
const ERR_BINS = 40;

function binsOf(xs: readonly number[]) {
  const counts = new Array<number>(ERR_BINS).fill(0);
  const w = (ERR_HI - ERR_LO) / ERR_BINS;
  for (const x of xs) {
    const i = Math.max(0, Math.min(ERR_BINS - 1, Math.floor((x - ERR_LO) / w)));
    counts[i]++;
  }
  return counts;
}

const errTick = (v: number) => (v === 0 ? "exact" : v > 0 ? `×${human(10 ** v)}` : `÷${human(10 ** -v)}`);

export function ErrorCancellation() {
  const [k, setK] = useState(5);
  const [fe, setFe] = useState(1.5);
  const [ge, setGe] = useState(5);
  const [dec, setDec] = useState<number[]>([]);
  const [gut, setGut] = useState<number[]>([]);

  const sf = Math.log10(fe);
  const sd = sf * Math.sqrt(k);
  const sg = Math.log10(ge);
  const w = (ERR_HI - ERR_LO) / ERR_BINS;
  const within2 = (sigma: number) => 2 * normalCdf(Math.log10(2) / sigma) - 1;
  const emp = (xs: number[]) => (xs.length ? xs.filter((x) => Math.abs(x) <= Math.log10(2)).length / xs.length : null);

  function run(n: number) {
    const rng = mulberry32(newSeed());
    const d: number[] = [];
    const gg: number[] = [];
    for (let i = 0; i < n; i++) {
      let e = 0;
      for (let j = 0; j < k; j++) e += randn(rng, 0, sf);
      d.push(e);
      gg.push(randn(rng, 0, sg));
    }
    setDec([...dec, ...d].slice(-20000));
    setGut([...gut, ...gg].slice(-20000));
  }
  const clear = () => {
    setDec([]);
    setGut([]);
  };

  const dc = binsOf(dec);
  const gc = binsOf(gut);
  const n = dec.length;
  const dens = (c: number) => (n ? c / (n * w) : 0);
  const ymax = Math.max(1.2 * normalPdf(0, 0, Math.min(sd, sg)), ...dc.map(dens), ...gc.map(dens), 0.5);

  const gutStep = gc.map((c, i) => [ERR_LO + i * w, dens(c)] as const);

  const e2d = emp(dec);
  const e2g = emp(gut);

  return (
    <Figure
      title="Simulation: why a chain of rough guesses beats one gut guess"
      caption={
        <>
          Each simulated estimator guesses k factors, each off by a random factor (68% of the time within ×{fe.toFixed(1)}), and multiplies them. On a log
          scale the errors <strong>add</strong> like steps of a random walk, so they partly cancel: the spread grows like √k, not k. Compare with a single
          gut guess that is typically off by ×{ge.toFixed(0)}. Push k up or the per-factor error up and watch the advantage disappear.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider
              label="Factors in the tree (k)"
              value={k}
              min={1}
              max={10}
              step={1}
              onChange={(v) => {
                setK(v);
                clear();
              }}
            />
            <Slider
              label="Per-factor error (1σ)"
              value={fe}
              min={1.1}
              max={3}
              step={0.1}
              onChange={(v) => {
                setFe(v);
                clear();
              }}
              format={(v) => `×${v.toFixed(1)}`}
            />
            <Slider
              label="Gut-guess error (1σ)"
              value={ge}
              min={1.5}
              max={10}
              step={0.5}
              onChange={(v) => {
                setGe(v);
                clear();
              }}
              format={(v) => `×${v.toFixed(1)}`}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Tree: typical error" value={`×${(10 ** sd).toFixed(2)}`} color={C.blue} sub={`= ×${fe.toFixed(1)}^√${k}`} />
            <Readout label="If all errors aligned" value={`×${human(fe ** k)}`} sub="worst case, rare" />
            <Readout label="Tree within ×2" value={e2d === null ? `${(within2(sd) * 100).toFixed(0)}%` : `${(e2d * 100).toFixed(0)}%`} color={C.blue} sub={`theory ${(within2(sd) * 100).toFixed(0)}%`} />
            <Readout label="Gut within ×2" value={e2g === null ? `${(within2(sg) * 100).toFixed(0)}%` : `${(e2g * 100).toFixed(0)}%`} color={C.orange} sub={`theory ${(within2(sg) * 100).toFixed(0)}%`} />
          </Readouts>
          <RunButtons counts={[10, 1000, 10000]} onRun={run} onReset={clear} noun={(m) => (m === 1 ? "estimator" : "estimators")} />
        </div>
      }
    >
      <Narration>
        {n === 0
          ? "Run some estimators. Bars = decomposed estimates, outline = gut guesses. Curves are the theory: normal on the log scale."
          : `${n.toLocaleString("en-US")} estimators. Decomposed: ${e2d === null ? "" : (e2d * 100).toFixed(0)}% land within ×2 of the truth; gut guesses: ${e2g === null ? "" : (e2g * 100).toFixed(0)}%. ${sd < sg ? "The tree wins because its factors are each known much better than the whole." : "Here the tree loses: too many factors, each too uncertain. Decompose only into things you know better than the whole."}`}
      </Narration>
      <div className="mt-3">
        <Plot
          x={[ERR_LO, ERR_HI]}
          y={[0, ymax]}
          height={300}
          xTicks={[-2, -1, -Math.log10(2), 0, Math.log10(2), 1, 2]}
          formatX={errTick}
          yTicks={[]}
          xLabel="estimate ÷ truth (log scale)"
          ariaLabel="Histogram of estimation errors for decomposed and gut estimates"
        >
          {(s) => (
            <>
              <Rect s={s} x0={-Math.log10(2)} x1={Math.log10(2)} y0={0} y1={ymax} fill={C.aqua} opacity={0.08} />
              <Bars s={s} data={dc.map((c, i) => ({ x0: ERR_LO + i * w, x1: ERR_LO + (i + 1) * w, y: dens(c) }))} color={C.blue} opacity={0.55} gap={1} />
              {n > 0 && (
                <path
                  d={gutStep.map(([x, y], i) => `${i ? "L" : "M"}${s.x(x)},${s.y(y)}H${s.x(x + w)}`).join("")}
                  fill="none"
                  stroke={C.orange}
                  strokeWidth={2}
                />
              )}
              <FnPath s={s} f={(x) => normalPdf(x, 0, sd)} color={C.blue} width={2} />
              <FnPath s={s} f={(x) => normalPdf(x, 0, sg)} color={C.orange} width={2} dash="6 4" />
            </>
          )}
        </Plot>
        <Legend
          className="mt-2"
          items={[
            { label: `Tree of ${k} factors`, color: C.blue, shape: "box" },
            { label: "Theory: σ√k", color: C.blue },
            { label: "Gut guess (outline)", color: C.orange },
            { label: "Theory: gut σ", color: C.orange, dash: true },
            { label: "Within ×2 of truth", color: C.aqua, shape: "box" },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Reference numbers: a log-scale guessing game
// ------------------------------------------------------------------

type RefItem = { q: string; v: number; shown: string; why: string };

const REFS: RefItem[] = [
  { q: "People in the US", v: 3.4e8, shown: "≈ 340 million", why: "Anchor for any US market size." },
  { q: "People on Earth", v: 8.1e9, shown: "≈ 8.1 billion", why: "Global markets start here." },
  { q: "US households", v: 1.3e8, shown: "≈ 130 million", why: "~2.5 people per household." },
  { q: "Seconds in a year", v: 3.15e7, shown: "≈ 31.5 million (π × 10⁷)", why: "Converts daily rates to yearly ones." },
  { q: "Seconds in a day", v: 86400, shown: "86,400 (~10⁵)", why: "QPS ≈ daily events ÷ 10⁵." },
  { q: "Hours a full-time employee works per year", v: 2000, shown: "≈ 2,000", why: "50 weeks × 40 hours." },
  { q: "Babies born in the US per year", v: 3.6e6, shown: "≈ 3.6 million", why: "Cohort sizes: diapers, schools, car seats." },
  { q: "Registered vehicles in the US", v: 2.85e8, shown: "≈ 285 million", why: "Roughly one per person of driving age." },
  { q: "Heartbeats per day", v: 1e5, shown: "≈ 100,000", why: "70 bpm × 1,440 minutes." },
  { q: "Days in an 80-year life", v: 29200, shown: "≈ 29,000", why: "Lifetime totals from daily habits." },
  { q: "Earth's circumference in km", v: 40075, shown: "≈ 40,000 km", why: "Distances, flight times." },
  { q: "People in New York City", v: 8.3e6, shown: "≈ 8.3 million", why: "Big-city anchor; Chicago ≈ 2.7M, London ≈ 9M." },
];

const ROUND = 6;

type Answer = { item: RefItem; guess: number };

function scoreOf(ratio: number) {
  const r = Math.max(ratio, 1 / ratio);
  return r <= 1.5 ? 3 : r <= 3 ? 2 : r <= 10 ? 1 : 0;
}

export function ReferenceQuiz() {
  const [order, setOrder] = useState<RefItem[]>(() => shuffle(mulberry32(17), REFS).slice(0, ROUND));
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState(5);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const revealed = answers.length > idx;
  const done = answers.length === ROUND;
  const item = order[Math.min(idx, ROUND - 1)];
  const total = answers.reduce((a, x) => a + scoreOf(x.guess / x.item.v), 0);
  const last = answers[answers.length - 1];

  const lockIn = () => setAnswers([...answers, { item, guess: 10 ** guess }]);
  const next = () => {
    setIdx(idx + 1);
    setGuess(5);
  };
  const restart = () => {
    setOrder(shuffle(mulberry32(newSeed()), REFS).slice(0, ROUND));
    setIdx(0);
    setGuess(5);
    setAnswers([]);
  };

  const tone = (ratio: number) => {
    const sc = scoreOf(ratio);
    return sc === 3 ? C.green : sc === 2 ? C.aqua : sc === 1 ? C.yellow : C.red;
  };

  const msg = done
    ? `Final score ${total} / ${ROUND * 3}. ${total >= 14 ? "Excellent anchors: you can estimate almost anything from these." : "Worth memorizing the ones you missed: interviewers expect them to be at your fingertips."}`
    : revealed && last
      ? `${last.item.q}: ${last.item.shown}. You said ${human(last.guess)}, ${factorText(last.guess / last.item.v)} off → ${scoreOf(last.guess / last.item.v)} point${scoreOf(last.guess / last.item.v) === 1 ? "" : "s"}. ${last.item.why}`
      : `Question ${idx + 1} of ${ROUND}: ${item.q}? Slide to your answer (log scale), then lock it in. Within ×1.5 scores 3, within ×3 scores 2, within ×10 scores 1.`;

  return (
    <Figure
      title="Game: know your reference numbers"
      caption="Fermi answers are built on a handful of memorized anchors. Each dot pair shows your guess (hollow) and the truth (filled) on a log scale; the line between them is your error in orders of magnitude."
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label={done ? "Game over" : item.q} value={guess} min={0} max={11} step={0.01} onChange={setGuess} format={(v) => human(10 ** v)} disabled={revealed || done} />
            <Readouts cols={2}>
              <Readout label="Score" value={`${total} / ${answers.length * 3}`} />
              <Readout label="Question" value={`${Math.min(idx + 1, ROUND)} / ${ROUND}`} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            {!revealed && !done && (
              <Button variant="primary" onClick={lockIn}>
                Lock in
              </Button>
            )}
            {revealed && !done && (
              <Button variant="primary" onClick={next}>
                Next question
              </Button>
            )}
            <div className="flex-1" />
            <Button variant="ghost" onClick={restart}>
              New game
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3">
        <Plot
          x={[0, 11]}
          y={[0, ROUND + 1]}
          height={250}
          yTicks={[]}
          xTicks={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]}
          formatX={(v) => (v < 3 ? String(10 ** v) : v < 6 ? `${10 ** (v - 3)}k` : v < 9 ? `${10 ** (v - 6)}M` : `${10 ** (v - 9)}B`)}
          xLabel="log scale"
          ariaLabel="Your guesses versus the true values on a log scale"
          clip={false}
        >
          {(s) => (
            <>
              {answers.map((a, i) => {
                const y = ROUND - i;
                const lg = Math.log10(a.guess);
                const lt = Math.log10(a.item.v);
                const col = tone(a.guess / a.item.v);
                return (
                  <g key={a.item.q} className="pv-appear">
                    <Seg s={s} x1={lg} x2={lt} y1={y} y2={y} color={col} width={3} />
                    <Dot s={s} x={lg} y={y} r={5} color="#fff" stroke={col} strokeWidth={2.5} />
                    <Dot s={s} x={lt} y={y} r={6} color={col} />
                    <Label s={s} x={0.05} y={y} dy={-8} size={10.5} color={C.muted}>
                      {a.item.q}
                    </Label>
                  </g>
                );
              })}
              {!revealed && !done && (
                <g>
                  <Seg s={s} x1={guess} x2={guess} y1={0.2} y2={ROUND + 0.8} color={C.orange} width={2} dash="4 4" />
                  <Label s={s} x={guess} y={0.4} dx={6} color={C.orange} size={11} weight={700}>
                    your guess
                  </Label>
                </g>
              )}
            </>
          )}
        </Plot>
        <Legend
          className="mt-2"
          items={[
            { label: "within ×1.5", color: C.green, shape: "dot" },
            { label: "within ×3", color: C.aqua, shape: "dot" },
            { label: "within ×10", color: C.yellow, shape: "dot" },
            { label: "off by more", color: C.red, shape: "dot" },
          ]}
        />
      </div>
    </Figure>
  );
}
