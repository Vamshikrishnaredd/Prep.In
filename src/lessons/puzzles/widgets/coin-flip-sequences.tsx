"use client";

import { useMemo, useState } from "react";
import { Bars, HLine, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C, diverging, textOn } from "@/components/viz/colors";
import { Tex } from "@/components/math/tex";
import { solve } from "@/lib/linalg";
import { Chip, RunButtons } from "./_shared-a";

type Coin = "H" | "T";

// ------------------------------------------------------------------
// Pattern automaton (KMP-style): state = length of the matched prefix
// ------------------------------------------------------------------

function step(p: string, s: number, c: Coin): number {
  const str = p.slice(0, s) + c;
  for (let k = Math.min(p.length, str.length); k > 0; k--) if (str.endsWith(p.slice(0, k))) return k;
  return 0;
}

function automaton(p: string) {
  const L = p.length;
  const next = Array.from({ length: L }, (_, s) => ({ H: step(p, s, "H"), T: step(p, s, "T") }));
  return { L, next };
}

/** P(wait = n) for n = 0..maxN. */
function waitPmf(p: string, maxN: number): number[] {
  const { L, next } = automaton(p);
  let dist = new Array<number>(L).fill(0);
  dist[0] = 1;
  const out = [0];
  for (let n = 1; n <= maxN; n++) {
    const nd = new Array<number>(L).fill(0);
    let absorbed = 0;
    for (let s = 0; s < L; s++) {
      if (!dist[s]) continue;
      for (const c of ["H", "T"] as const) {
        const t = next[s][c];
        if (t === L) absorbed += dist[s] / 2;
        else nd[t] += dist[s] / 2;
      }
    }
    out.push(absorbed);
    dist = nd;
  }
  return out;
}

/** Expected flips from each state, by solving the first-step equations. */
function expectedFromStates(p: string): number[] {
  const { L, next } = automaton(p);
  const A = Array.from({ length: L }, (_, s) => {
    const row = new Array<number>(L).fill(0);
    row[s] += 1;
    for (const c of ["H", "T"] as const) {
      const t = next[s][c];
      if (t < L) row[t] -= 0.5;
    }
    return row;
  });
  return solve(A, new Array<number>(L).fill(1)) ?? new Array<number>(L).fill(NaN);
}

/** Conway correlation: sum of 2^(k-1) over k where the last k of a equal the first k of b. */
function corr(a: string, b: string): number {
  let s = 0;
  for (let k = 1; k <= Math.min(a.length, b.length); k++) if (a.slice(a.length - k) === b.slice(0, k)) s += 2 ** (k - 1);
  return s;
}
const expectedWait = (p: string) => 2 * corr(p, p);
/** P(pattern b appears before pattern a) on one shared sequence (Conway's odds). */
function pBeats(b: string, a: string): number {
  const num = corr(a, a) - corr(a, b);
  const den = corr(b, b) - corr(b, a);
  return num / (num + den);
}

/** Simulate a waiting time with an explicit counter (avoids string growth). */
function waitTime(p: string): number {
  const { L, next } = automaton(p);
  let s = 0;
  let n = 0;
  while (s < L) {
    n++;
    s = next[s][Math.random() < 0.5 ? "H" : "T"];
  }
  return n;
}

// ------------------------------------------------------------------
// Coin glyph
// ------------------------------------------------------------------

function CoinChip({ c, hit, fresh }: { c: Coin; hit?: boolean; fresh?: boolean }) {
  return (
    <span
      className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-bold ring-2 ${fresh ? "pi-pop" : ""} ${
        c === "H" ? "bg-amber-300 text-amber-950 ring-amber-500" : "bg-zinc-200 text-zinc-700 ring-zinc-400"
      } ${hit ? "outline outline-2 outline-offset-2 outline-emerald-500" : ""}`}
    >
      {c}
    </span>
  );
}

// ------------------------------------------------------------------
// 1. Race: flip until HH vs flip until HT
// ------------------------------------------------------------------

const PRESETS = {
  two: ["HH", "HT"],
  three: ["HHH", "HHT"],
  htx: ["HTH", "HTT"],
} as const;
type PresetKey = keyof typeof PRESETS;
const HMAX = 30;

export function PatternRace() {
  const [preset, setPreset] = useState<PresetKey>("two");
  const [lanes, setLanes] = useState<[string, string]>(["", ""]);
  const [playing, setPlaying] = useState(false);
  const [waits, setWaits] = useState<[number[], number[]]>([[], []]);
  const pats = PRESETS[preset];
  const done = lanes.map((l, i) => l.endsWith(pats[i]));
  const bothDone = done[0] && done[1];

  const pmfs = useMemo(() => [waitPmf(pats[0], HMAX), waitPmf(pats[1], HMAX)], [pats]);
  const sds = useMemo(
    () =>
      pats.map((q) => {
        const pm = waitPmf(q, 800);
        const m = pm.reduce((a, v, n) => a + n * v, 0);
        return Math.sqrt(pm.reduce((a, v, n) => a + n * n * v, 0) - m * m);
      }),
    [pats],
  );

  function flip() {
    if (bothDone) {
      setPlaying(false);
      return;
    }
    const nl: [string, string] = [
      done[0] ? lanes[0] : lanes[0] + (Math.random() < 0.5 ? "H" : "T"),
      done[1] ? lanes[1] : lanes[1] + (Math.random() < 0.5 ? "H" : "T"),
    ];
    setLanes(nl);
    const nd = nl.map((l, i) => l.endsWith(pats[i]));
    if (nd[0] && nd[1]) {
      setPlaying(false);
      setWaits([
        [...waits[0], nl[0].length],
        [...waits[1], nl[1].length],
      ]);
    }
  }
  useInterval(playing, 260, flip);

  function newRace() {
    setLanes(["", ""]);
    setPlaying(true);
  }

  function bulk(n: number) {
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < n; i++) {
      a.push(waitTime(pats[0]));
      b.push(waitTime(pats[1]));
    }
    setWaits([[...waits[0], ...a].slice(-50000), [...waits[1], ...b].slice(-50000)]);
  }

  function changePreset(p: PresetKey) {
    setPreset(p);
    setLanes(["", ""]);
    setPlaying(false);
    setWaits([[], []]);
  }

  const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
  const sd = (xs: number[]) => {
    const m = mean(xs);
    return m === null || xs.length < 2 ? "—" : Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)).toFixed(2);
  };
  const m0 = mean(waits[0]);
  const m1 = mean(waits[1]);
  const E0 = expectedWait(pats[0]);
  const E1 = expectedWait(pats[1]);
  const colors = [C.orange, C.blue];

  const hist = (xs: number[]) => {
    const h = new Array<number>(HMAX + 1).fill(0);
    for (const x of xs) if (x <= HMAX) h[x]++;
    return h.map((c) => (xs.length ? c / xs.length : 0));
  };
  const h0 = hist(waits[0]);
  const h1 = hist(waits[1]);
  const ymax = Math.max(0.3, ...h0, ...h1, ...pmfs[0], ...pmfs[1]) * 1.1;

  const narration = !lanes[0] && !lanes[1]
    ? `Two coins, two goals: the orange lane flips until it sees ${pats[0]}, the blue lane until it sees ${pats[1]}. Press "New race" and watch, or run thousands at once.`
    : bothDone
      ? `Finished: ${pats[0]} took ${lanes[0].length} flips, ${pats[1]} took ${lanes[1].length}. One race proves nothing: run a thousand and compare the means (${E0} vs ${E1}). ${waits[0].length.toLocaleString("en-US")} races recorded so far.`
      : `Flipping… ${pats[0]}: ${lanes[0].length} flips${done[0] ? " (done)" : ""}; ${pats[1]}: ${lanes[1].length} flips${done[1] ? " (done)" : ""}.`;

  return (
    <Figure
      title="Race: waiting for one pattern vs another"
      caption={
        <>
          Each lane flips its own fair coin until its pattern appears. Every pattern of length k has the same chance, 1/2^k, of appearing at any given spot,
          yet the waiting times differ: the histograms settle on different shapes and the running means on {E0} vs {E1}.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Segmented
              label="Patterns"
              value={preset}
              onChange={changePreset}
              options={[
                { value: "two", label: "HH vs HT" },
                { value: "three", label: "HHH vs HHT" },
                { value: "htx", label: "HTH vs HTT" },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={newRace}>
                New race
              </Button>
              <Button onClick={flip} disabled={bothDone || playing}>
                Flip once
              </Button>
            </div>
          </div>
          <Readouts cols={4}>
            <Readout label={`Mean wait ${pats[0]}`} value={m0 === null ? "—" : m0.toFixed(2)} color={C.orange} sub={`theory ${E0}`} />
            <Readout label={`Mean wait ${pats[1]}`} value={m1 === null ? "—" : m1.toFixed(2)} color={C.blue} sub={`theory ${E1}`} />
            <Readout label={`SD of wait ${pats[0]}`} value={sd(waits[0])} color={C.orange} sub={`theory ${sds[0].toFixed(2)}`} />
            <Readout label={`SD of wait ${pats[1]}`} value={sd(waits[1])} color={C.blue} sub={`theory ${sds[1].toFixed(2)}`} />
          </Readouts>
          <RunButtons counts={[100, 1000, 10000]} onRun={bulk} onReset={() => setWaits([[], []])} noun={(n) => (n === 1 ? "race" : "races")} />
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-4 space-y-3">
        {[0, 1].map((i) => {
          const seq = lanes[i];
          const shown = seq.slice(-18);
          const offset = seq.length - shown.length;
          return (
            <div key={i} className="flex items-center gap-3 rounded-xl bg-zinc-50 p-2.5 ring-1 ring-zinc-200">
              <div className="w-20 shrink-0">
                <div className="font-mono text-lg font-bold" style={{ color: colors[i] }}>
                  {pats[i]}
                </div>
                <div className="text-[11px] text-zinc-500">{seq.length} flips</div>
              </div>
              <div className="flex min-h-8 flex-1 flex-wrap items-center gap-1 overflow-hidden">
                {offset > 0 && <span className="text-xs text-zinc-400">…</span>}
                {shown.split("").map((c, j) => {
                  const idx = offset + j;
                  const hit = done[i] && idx >= seq.length - pats[i].length;
                  return <CoinChip key={idx} c={c as Coin} hit={hit} fresh={idx === seq.length - 1} />;
                })}
              </div>
              {done[i] && <Chip tone="green">done</Chip>}
            </div>
          );
        })}
      </div>
      <div className="mt-4">
        <Plot
          x={[0.5, HMAX + 0.5]}
          y={[0, ymax]}
          height={240}
          xTicks={[2, 4, 6, 8, 10, 14, 20, 25, 30]}
          formatY={(v) => `${(v * 100).toFixed(0)}%`}
          xLabel="flips until the pattern first appears"
          ariaLabel="Histograms of waiting times for the two patterns with theoretical distributions"
        >
          {(s) => (
            <>
              <Bars s={s} data={h0.map((y, n) => ({ x0: n - 0.45, x1: n, y }))} color={C.orange} opacity={0.65} gap={0} />
              <Bars s={s} data={h1.map((y, n) => ({ x0: n, x1: n + 0.45, y }))} color={C.blue} opacity={0.65} gap={0} />
              <Polyline s={s} points={pmfs[0].map((y, n) => [n, y] as const).slice(1)} color={C.orange} width={2} dash="5 3" />
              <Polyline s={s} points={pmfs[1].map((y, n) => [n, y] as const).slice(1)} color={C.blue} width={2} />
              <VLine s={s} x={E0} color={C.orange} dash="2 3" width={1.5} />
              <VLine s={s} x={E1} color={C.blue} dash="2 3" width={1.5} />
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: `${pats[0]} simulated`, color: C.orange, shape: "box" },
            { label: `${pats[0]} theory`, color: C.orange, dash: true },
            { label: `${pats[1]} simulated`, color: C.blue, shape: "box" },
            { label: `${pats[1]} theory`, color: C.blue },
            { label: "dotted lines: means", color: C.muted, dash: true },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The Markov chain: diagram, token walk, first-step equations
// ------------------------------------------------------------------

const CHAIN_PATTERNS = ["HH", "HT", "HHH", "HTH", "HHT", "THH"] as const;

const stateName = (p: string, s: number) => (s === 0 ? "∅" : p.slice(0, s));
const texState = (p: string, s: number) => (s === 0 ? String.raw`\varnothing` : String.raw`\text{${p.slice(0, s)}}`);

export function MarkovChain() {
  const [pat, setPat] = useState<string>("HH");
  const [state, setState] = useState(0);
  const [flips, setFlips] = useState("");
  const [playing, setPlaying] = useState(false);
  const [visits, setVisits] = useState<number[]>([1, 0, 0]);
  const [finishes, setFinishes] = useState<number[]>([]);
  const [iter, setIter] = useState<number[][]>([[0, 0]]);
  const [iterating, setIterating] = useState(false);

  const { L, next } = automaton(pat);
  const exact = expectedFromStates(pat);
  const cur = iter[iter.length - 1];

  function reset(p = pat) {
    setPat(p);
    setState(0);
    setFlips("");
    setPlaying(false);
    setVisits(new Array<number>(p.length + 1).fill(0).map((_, i) => (i === 0 ? 1 : 0)));
    setFinishes([]);
    setIter([new Array<number>(p.length).fill(0)]);
    setIterating(false);
  }

  function flip() {
    const c: Coin = Math.random() < 0.5 ? "H" : "T";
    const from = state === L ? 0 : state;
    const nf = (state === L ? "" : flips) + c;
    const t = next[from][c];
    setState(t);
    setFlips(nf);
    const v = visits.slice();
    if (state === L) v[0]++;
    v[t]++;
    setVisits(v);
    if (t === L) setFinishes([...finishes, nf.length]);
  }
  useInterval(playing, 420, flip);

  function iterate() {
    const nx = cur.map((_, s) => 1 + 0.5 * (next[s].H < L ? cur[next[s].H] : 0) + 0.5 * (next[s].T < L ? cur[next[s].T] : 0));
    setIter([...iter, nx].slice(-400));
    if (Math.abs(nx[0] - exact[0]) < 0.005) setIterating(false);
  }
  useInterval(iterating, 90, iterate);

  // Layout
  const W = 600;
  const H = 210;
  const gap = (W - 120) / L;
  const nx = (s: number) => 60 + s * gap;
  const ny = 95;
  const R = 24;

  const meanFinish = finishes.length ? finishes.reduce((a, b) => a + b, 0) / finishes.length : null;
  const maxVisit = Math.max(1, ...visits);

  const edges: { from: number; to: number; c: Coin }[] = [];
  for (let s = 0; s < L; s++) for (const c of ["H", "T"] as const) edges.push({ from: s, to: next[s][c], c });

  return (
    <Figure
      title="The Markov chain behind the pattern"
      caption={
        <>
          States record how much of the pattern you currently hold. Forward arrows extend the match; the other coin face sends you back to the longest
          prefix that is still a suffix of what you&apos;ve seen (the KMP failure rule). Flip the coin to walk the token; then iterate the first-step
          equations and watch the expected values climb to the exact solution.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented label="Pattern" value={pat} onChange={(p) => reset(p)} options={CHAIN_PATTERNS.map((p) => ({ value: p, label: p }))} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={flip} disabled={playing}>
              Flip
            </Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)}>
              {playing ? "Pause walk" : "Auto-walk"}
            </Button>
            <div className="flex-1" />
            <Button onClick={iterate} disabled={iterating}>
              Iterate equations once
            </Button>
            <Button variant="primary" onClick={() => setIterating(!iterating)}>
              {iterating ? "Pause" : "Solve by iteration"}
            </Button>
            <Button variant="ghost" onClick={() => reset()}>
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Current state" value={stateName(pat, state)} />
            <Readout label="Flips this run" value={flips.length} />
            <Readout label="Completed runs" value={finishes.length} sub={meanFinish === null ? "" : `mean ${meanFinish.toFixed(2)}`} />
            <Readout label={`E[flips to ${pat}]`} value={exact[0].toFixed(0)} color={C.violet} sub={`iteration ${iter.length - 1}: ${cur[0].toFixed(2)}`} />
          </Readouts>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[30rem]" role="img" aria-label={`State diagram for waiting until ${pat}`}>
          <defs>
            <marker id="mc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0L10,5L0,10z" fill={C.muted} />
            </marker>
          </defs>
          {edges.map((e, i) => {
            const x1 = nx(e.from);
            const x2 = nx(e.to);
            const lab = `${e.c} ½`;
            if (e.to === e.from + 1) {
              return (
                <g key={i}>
                  <line x1={x1 + R} y1={ny} x2={x2 - R - 2} y2={ny} stroke={C.muted} strokeWidth={2} markerEnd="url(#mc-arrow)" />
                  <text x={(x1 + x2) / 2} y={ny - 8} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.green}>
                    {lab}
                  </text>
                </g>
              );
            }
            if (e.to === e.from) {
              return (
                <g key={i}>
                  <path
                    d={`M${x1 - 10},${ny - R + 3} C${x1 - 30},${ny - R - 40} ${x1 + 30},${ny - R - 40} ${x1 + 10},${ny - R + 3}`}
                    fill="none"
                    stroke={C.muted}
                    strokeWidth={2}
                    markerEnd="url(#mc-arrow)"
                  />
                  <text x={x1 + 24} y={ny - R - 24} fontSize={12} fontWeight={600} fill={C.red}>
                    {lab}
                  </text>
                </g>
              );
            }
            const depth = 26 + (e.from - e.to) * 22;
            return (
              <g key={i}>
                <path
                  d={`M${x1 - 6},${ny + R - 2} C${x1 - 10},${ny + R + depth} ${x2 + 10},${ny + R + depth} ${x2 + 6},${ny + R - 2}`}
                  fill="none"
                  stroke={C.red}
                  strokeOpacity={0.7}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  markerEnd="url(#mc-arrow)"
                />
                <text x={(x1 + x2) / 2} y={ny + R + depth * 0.75 + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.red}>
                  {lab}
                </text>
              </g>
            );
          })}
          {Array.from({ length: L + 1 }, (_, s) => {
            const heat = visits[s] / maxVisit;
            return (
              <g key={s}>
                <circle cx={nx(s)} cy={ny} r={R} fill={s === L ? C.green : `rgba(37,125,224,${0.08 + 0.35 * heat})`} stroke={s === L ? C.green : C.blue} strokeWidth={2} />
                <text x={nx(s)} y={ny + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={s === L ? "#fff" : C.ink} fontFamily="ui-monospace, monospace">
                  {stateName(pat, s)}
                </text>
                {s < L && (
                  <text x={nx(s)} y={ny - R - 8 - (next[s].H === s || next[s].T === s ? 42 : 0)} textAnchor="middle" fontSize={11} fill={C.violet} fontWeight={700}>
                    E={cur[s].toFixed(2)}
                  </text>
                )}
              </g>
            );
          })}
          <g style={{ transform: `translate(${nx(state)}px, ${ny + R + 12}px)`, transition: "transform 350ms ease-out" }}>
            <circle r={8} fill={C.orange} stroke="#fff" strokeWidth={2} />
          </g>
        </svg>
      </div>
      <div className="mt-2 flex min-h-8 flex-wrap items-center gap-1">
        <span className="mr-1 text-[12px] text-zinc-500">This run:</span>
        {flips.split("").map((c, i) => (
          <CoinChip key={i} c={c as Coin} fresh={i === flips.length - 1} hit={state === L && i >= flips.length - L} />
        ))}
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className="rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">First-step equations (E = expected flips still needed)</div>
          {Array.from({ length: L }, (_, s) => {
            const term = (t: number) => (t === L ? "0" : `E_{${texState(pat, t)}}`);
            return (
              <div key={s} className="py-0.5 text-[15px]">
                <Tex>{String.raw`E_{${texState(pat, s)}} = 1 + \tfrac12\,${term(next[s].H)} + \tfrac12\,${term(next[s].T)}`}</Tex>
                <span className="ml-3 font-mono text-[12px] text-violet-700">= {exact[s].toFixed(0)}</span>
              </div>
            );
          })}
        </div>
        <Plot x={[0, Math.max(20, iter.length)]} y={[0, exact[0] * 1.15]} height={170} xLabel="iteration" yLabel={`E from ∅`} ariaLabel="Convergence of the value iteration">
          {(s) => (
            <>
              <HLine s={s} y={exact[0]} color={C.violet} />
              <Polyline s={s} points={iter.map((v, i) => [i, v[0]] as const)} color={C.violet} width={2.25} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Self-overlap: slide the pattern over itself
// ------------------------------------------------------------------

export function SelfOverlap() {
  const [pat, setPat] = useState<Coin[]>(["H", "T", "H"]);
  const [sim, setSim] = useState<number[]>([]);
  const p = pat.join("");
  const L = pat.length;
  const terms = Array.from({ length: L }, (_, j) => {
    const k = L - j;
    const ok = p.slice(j) === p.slice(0, k);
    return { j, k, ok };
  });
  const E = terms.reduce((a, t) => a + (t.ok ? 2 ** t.k : 0), 0);
  const simMean = sim.length ? sim.reduce((a, b) => a + b, 0) / sim.length : null;

  const toggle = (i: number) => {
    setPat(pat.map((c, j) => (j === i ? (c === "H" ? "T" : "H") : c)));
    setSim([]);
  };
  const resize = (d: number) => {
    const n = Math.max(1, Math.min(7, L + d));
    setPat(n > L ? [...pat, "H"] : pat.slice(0, n));
    setSim([]);
  };

  return (
    <Figure
      title="Slide the pattern over itself"
      caption={
        <>
          Click coins to flip them, add or remove positions. Each row shifts the pattern right by one; a green row means the pattern&apos;s tail equals its
          own head over that overlap, and adds 2^(overlap length) to the expected wait: <strong>E = Σ 2^k over all self-overlaps of length k</strong> (the
          full pattern always counts). Why overlaps slow you down: every length-L pattern occurs at the same long-run rate, 1 per 2^L positions, but a
          self-overlapping pattern&apos;s occurrences come in clumps (HHHH contains HHH twice), so the gaps between clumps must be longer.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => resize(-1)} disabled={L <= 1}>
              − position
            </Button>
            <Button size="sm" onClick={() => resize(1)} disabled={L >= 7}>
              + position
            </Button>
            {(["HH", "HT", "HHH", "HTH", "HHT", "HTHT", "HHHH"] as const).map((q) => (
              <Button
                key={q}
                size="sm"
                variant="ghost"
                onClick={() => {
                  setPat(q.split("") as Coin[]);
                  setSim([]);
                }}
              >
                {q}
              </Button>
            ))}
          </div>
          <Readouts cols={3}>
            <Readout label={`E[flips until ${p}]`} value={E} color={C.violet} />
            <Readout label="Simulated mean" value={simMean === null ? "—" : simMean.toFixed(2)} sub={`${sim.length.toLocaleString("en-US")} runs`} />
            <Readout label="Without overlaps it'd be" value={2 ** L} sub={`2^${L}`} />
          </Readouts>
          <RunButtons counts={[1000, 10000]} onRun={(n) => setSim([...sim, ...Array.from({ length: n }, () => waitTime(p))].slice(-50000))} onReset={() => setSim([])} verb="Simulate" noun={() => "runs"} />
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-2 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">Pattern</span>
        {pat.map((c, i) => (
          <button key={i} type="button" onClick={() => toggle(i)} aria-label={`Position ${i + 1}: ${c}, click to flip`} className="rounded-full">
            <CoinChip c={c} />
          </button>
        ))}
      </div>
      <div className="mt-4 overflow-x-auto">
        <div className="inline-block min-w-full space-y-1.5">
          {terms.map((t) => (
            <div key={t.j} className="flex items-center gap-3">
              <div className="w-16 shrink-0 text-right font-mono text-[11px] text-zinc-500">shift {t.j}</div>
              <div className="flex gap-1">
                {Array.from({ length: L + t.j }, (_, x) => {
                  const inTop = x < L;
                  const inShift = x >= t.j;
                  const c = inShift ? pat[x - t.j] : null;
                  const overlap = inTop && inShift;
                  return (
                    <span
                      key={x}
                      className={`inline-flex size-7 items-center justify-center rounded-md font-mono text-[12px] font-bold ${
                        c === null
                          ? "text-transparent"
                          : overlap
                            ? t.ok
                              ? "bg-emerald-100 text-emerald-900 ring-2 ring-emerald-400"
                              : pat[x] === c
                                ? "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-300"
                                : "bg-rose-100 text-rose-800 ring-2 ring-rose-300"
                            : "bg-white text-zinc-400 ring-1 ring-zinc-200"
                      }`}
                    >
                      {c ?? "·"}
                    </span>
                  );
                })}
              </div>
              <div className="shrink-0 font-mono text-[12.5px]">
                {t.ok ? <span className="font-bold text-emerald-700">+2^{t.k} = {2 ** t.k}</span> : <span className="text-zinc-400">no overlap</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 font-mono text-[13px] text-zinc-700">
        E[{p}] = {terms.filter((t) => t.ok).map((t) => `2^${t.k}`).join(" + ")} = <strong>{E}</strong>
      </p>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Penney's game: the non-transitive race
// ------------------------------------------------------------------

const P3 = ["HHH", "HHT", "HTH", "HTT", "THH", "THT", "TTH", "TTT"] as const;
const bestResponse = (a: string) => (a[1] === "H" ? "T" : "H") + a.slice(0, 2);

function frac(p: number): string {
  for (let d = 2; d <= 16; d++) {
    const n = Math.round(p * d);
    if (Math.abs(n / d - p) < 1e-9) return `${n}/${d}`;
  }
  return p.toFixed(2);
}

export function PenneyGame() {
  const [mine, setMine] = useState<string>("HHH");
  const [seq, setSeq] = useState("");
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [showMatrix, setShowMatrix] = useState(true);
  const theirs = bestResponse(mine);
  const pThem = pBeats(theirs, mine);
  const winner = seq.endsWith(mine) ? "you" : seq.endsWith(theirs) ? "them" : null;

  function flip() {
    if (winner) {
      setPlaying(false);
      return;
    }
    const ns = seq + (Math.random() < 0.5 ? "H" : "T");
    setSeq(ns);
    if (ns.endsWith(mine)) {
      setScore([score[0] + 1, score[1]]);
      setPlaying(false);
    } else if (ns.endsWith(theirs)) {
      setScore([score[0], score[1] + 1]);
      setPlaying(false);
    }
  }
  useInterval(playing, 280, flip);

  function bulk(n: number) {
    let a = 0;
    let b = 0;
    for (let i = 0; i < n; i++) {
      let s = "";
      for (;;) {
        s = (s + (Math.random() < 0.5 ? "H" : "T")).slice(-3);
        if (s === mine) {
          a++;
          break;
        }
        if (s === theirs) {
          b++;
          break;
        }
      }
    }
    setScore([score[0] + a, score[1] + b]);
  }

  const total = score[0] + score[1];
  const shown = seq.slice(-20);
  const off = seq.length - shown.length;

  return (
    <Figure
      title="Penney's game: second player always wins"
      caption={
        <>
          You choose a 3-flip pattern; the opponent answers with the rule <strong>(not middle) + your first two</strong>. Both watch one shared sequence and
          whoever&apos;s pattern shows up first wins. Every choice you make is beaten at least 2 to 1. The matrix shows P(column pattern appears before row
          pattern): there is no &quot;best&quot; pattern, the relation is non-transitive like rock-paper-scissors.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Your pattern"
            value={mine}
            onChange={(m) => {
              setMine(m);
              setSeq("");
              setScore([0, 0]);
              setPlaying(false);
            }}
            options={P3.map((p) => ({ value: p, label: p }))}
            size="sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              onClick={() => {
                setSeq("");
                setPlaying(true);
              }}
            >
              Race once (animated)
            </Button>
            <div className="flex-1" />
            <Toggle label="Show matrix" checked={showMatrix} onChange={setShowMatrix} />
          </div>
          <RunButtons counts={[100, 1000, 10000]} onRun={bulk} onReset={() => setScore([0, 0])} verb="Race" noun={() => "times"} />
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-start">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Chip tone="indigo">You: {mine}</Chip>
            <span className="text-zinc-400">vs</span>
            <Chip tone="amber">
              Opponent: {theirs} (wins {frac(pThem)})
            </Chip>
          </div>
          <div className="flex min-h-9 flex-wrap items-center gap-1 rounded-xl bg-zinc-50 p-2 ring-1 ring-zinc-200">
            {off > 0 && <span className="text-xs text-zinc-400">…</span>}
            {shown.split("").map((c, j) => {
              const idx = off + j;
              return <CoinChip key={idx} c={c as Coin} fresh={idx === seq.length - 1} hit={winner !== null && idx >= seq.length - 3} />;
            })}
            {!seq && <span className="text-[13px] text-zinc-500">Press &quot;Race once&quot; to flip a shared coin.</span>}
          </div>
          {winner && <Chip tone={winner === "you" ? "green" : "red"}>{winner === "you" ? `${mine} appeared first: you win this one` : `${theirs} appeared first: opponent wins`}</Chip>}
          <ControlGrid cols={2}>
            <div>
              <div className="flex items-baseline justify-between text-[13px]">
                <span className="font-medium text-zinc-700">Your win rate</span>
                <span className="font-mono font-semibold">
                  {score[0]} / {total} {total ? `(${((score[0] / total) * 100).toFixed(1)}%)` : ""}
                </span>
              </div>
              <div className="relative mt-1.5 h-4 overflow-hidden rounded-md bg-amber-200 ring-1 ring-zinc-200">
                <div className="h-full bg-indigo-500 transition-[width] duration-300" style={{ width: `${total ? (score[0] / total) * 100 : 0}%` }} />
                <div className="absolute inset-y-0 border-l-2 border-dashed border-zinc-900" style={{ left: `${(1 - pThem) * 100}%` }} />
              </div>
              <p className="mt-1 text-[11.5px] text-zinc-500">Dashed line: theory {frac(1 - pThem)} for you.</p>
            </div>
          </ControlGrid>
        </div>
        {showMatrix && (
          <div className="overflow-x-auto">
            <table className="border-separate border-spacing-0.5 font-mono text-[11px]">
              <thead>
                <tr>
                  <th className="px-1 text-[9px] font-normal text-zinc-400">row vs col</th>
                  {P3.map((b) => (
                    <th key={b} className={`px-1 font-semibold ${b === theirs ? "text-amber-700" : "text-zinc-500"}`}>
                      {b}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {P3.map((a) => (
                  <tr key={a}>
                    <th className={`pr-1 text-right font-semibold ${a === mine ? "text-indigo-700" : "text-zinc-500"}`}>{a}</th>
                    {P3.map((b) => {
                      if (a === b) return <td key={b} className="size-9 rounded bg-zinc-100 text-center text-zinc-300">—</td>;
                      const p = pBeats(b, a);
                      const bg = diverging((p - 0.5) * 2.2);
                      const sel = a === mine && b === theirs;
                      return (
                        <td
                          key={b}
                          title={`${b} appears before ${a} with probability ${frac(p)}`}
                          className={`size-9 rounded text-center ${sel ? "outline outline-2 outline-amber-500" : ""}`}
                          style={{ background: bg, color: textOn(bg) }}
                        >
                          {frac(p)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 max-w-[22rem] text-[11px] text-zinc-500">Cell = P(column appears before row). Blue: column favored. Your row is highlighted; the outlined cell is the opponent&apos;s answer.</p>
          </div>
        )}
      </div>
    </Figure>
  );
}
