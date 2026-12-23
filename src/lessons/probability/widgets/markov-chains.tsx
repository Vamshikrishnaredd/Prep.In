"use client";

import { useMemo, useState } from "react";
import { Bars, Dot, HLine, Legend, Plot, Polyline } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useAnimationFrame, useInterval, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { solve } from "@/lib/linalg";
import { mulberry32, type Rng } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";

type Mat = number[][];

// ------------------------------------------------------------------
// Shared chain math.
// ------------------------------------------------------------------

function normalizeRows(W: Mat): Mat {
  return W.map((row, i) => {
    const s = row.reduce((a, b) => a + b, 0);
    return s > 1e-12 ? row.map((v) => v / s) : row.map((_, j) => (j === i ? 1 : 0));
  });
}

/** Solve πP = π with Σπ = 1. Returns null when the solution is not unique (reducible chain). */
function stationary(P: Mat): number[] | null {
  const n = P.length;
  const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => P[j][i] - (i === j ? 1 : 0)));
  A[n - 1] = new Array<number>(n).fill(1);
  const b = new Array<number>(n).fill(0);
  b[n - 1] = 1;
  const x = solve(A, b);
  if (!x || x.some((v) => !Number.isFinite(v) || v < -1e-9)) return null;
  return x.map((v) => Math.max(0, v));
}

const stepDist = (pi: readonly number[], P: Mat) => P[0].map((_, j) => pi.reduce((s, p, i) => s + p * P[i][j], 0));
const tv = (a: readonly number[], b: readonly number[]) => 0.5 * a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);

/** The two non-trivial eigenvalues of a 3 x 3 stochastic matrix (the third is 1): roots of λ² − (tr − 1)λ + det. */
function otherEigs3(P: Mat): { text: string; mod: number } {
  const tr = P[0][0] + P[1][1] + P[2][2];
  const det =
    P[0][0] * (P[1][1] * P[2][2] - P[1][2] * P[2][1]) - P[0][1] * (P[1][0] * P[2][2] - P[1][2] * P[2][0]) + P[0][2] * (P[1][0] * P[2][1] - P[1][1] * P[2][0]);
  const s = tr - 1;
  const disc = s * s - 4 * det;
  if (disc >= -1e-12) {
    const r = Math.sqrt(Math.max(0, disc));
    const l1 = (s + r) / 2;
    const l2 = (s - r) / 2;
    return { text: `${fmt(l1, 3)}, ${fmt(l2, 3)}`, mod: Math.max(Math.abs(l1), Math.abs(l2)) };
  }
  const re = s / 2;
  const im = Math.sqrt(-disc) / 2;
  return { text: `${fmt(re, 3)} ± ${fmt(im, 3)}i`, mod: Math.hypot(re, im) };
}

function sampleRow(row: readonly number[], u: number): number {
  let c = 0;
  for (let j = 0; j < row.length; j++) {
    c += row[j];
    if (u < c) return j;
  }
  return row.length - 1;
}

// ------------------------------------------------------------------
// Shared diagram: nodes, curved weighted arrows, self-loops and a hopping token.
// ------------------------------------------------------------------

type Node = { x: number; y: number; label: string; color: string };
type Pt = [number, number];

function edgeGeom(a: Node, b: Node, Ra: number, Rb: number, bend: number): { s: Pt; c: Pt; e: Pt } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const c: Pt = [(a.x + b.x) / 2 + nx * bend, (a.y + b.y) / 2 + ny * bend];
  const toward = (p: Node, r: number): Pt => {
    const vx = c[0] - p.x;
    const vy = c[1] - p.y;
    const l = Math.hypot(vx, vy) || 1;
    return [p.x + (vx / l) * r, p.y + (vy / l) * r];
  };
  return { s: toward(a, Ra), c, e: toward(b, Rb + 3) };
}

const bez = (g: { s: Pt; c: Pt; e: Pt }, t: number): Pt => {
  const u = 1 - t;
  return [u * u * g.s[0] + 2 * u * t * g.c[0] + t * t * g.e[0], u * u * g.s[1] + 2 * u * t * g.c[1] + t * t * g.e[1]];
};

function loopGeom(a: Node, center: Pt, R: number) {
  const dx = a.x - center[0];
  const dy = a.y - center[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const r = 15;
  const cx = a.x + ux * (R + r - 4);
  const cy = a.y + uy * (R + r - 4);
  const base = Math.atan2(-uy, -ux); // angle pointing back at the node
  return { cx, cy, r, base, ux, uy };
}

function arrowHead(tip: Pt, from: Pt, size: number, color: string, key?: string) {
  const dx = tip[0] - from[0];
  const dy = tip[1] - from[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const bx = tip[0] - ux * size;
  const by = tip[1] - uy * size;
  const w = size * 0.55;
  return <path key={key} d={`M${tip[0]},${tip[1]}L${bx - uy * w},${by + ux * w}L${bx + uy * w},${by - ux * w}Z`} fill={color} />;
}

type Token = { from: number; to: number; t: number } | null;

function tokenPos(nodes: readonly Node[], center: Pt, R: number, bend: number, tok: NonNullable<Token>): Pt {
  const a = nodes[tok.from];
  const e = 0.5 - 0.5 * Math.cos(Math.PI * tok.t);
  if (tok.from === tok.to) {
    const g = loopGeom(a, center, R);
    const ang = g.base + 2 * Math.PI * e;
    return [g.cx + g.r * Math.cos(ang), g.cy + g.r * Math.sin(ang)];
  }
  const g = edgeGeom(a, nodes[tok.to], R, R, bend);
  return bez(g, e);
}

function ChainDiagram({
  nodes,
  P,
  W,
  H,
  R = 32,
  bend = 26,
  token,
  idle,
  weighted = true,
  labels = true,
  selected = -1,
  onNode,
  sizes,
  ariaLabel,
}: {
  nodes: readonly Node[];
  P: Mat;
  W: number;
  H: number;
  R?: number;
  bend?: number;
  token?: Token;
  /** Draw the token resting on this node (no edge highlighted). */
  idle?: number;
  weighted?: boolean;
  labels?: boolean;
  selected?: number;
  onNode?: (i: number) => void;
  sizes?: readonly number[];
  ariaLabel: string;
}) {
  const center: Pt = [nodes.reduce((s, n) => s + n.x, 0) / nodes.length, nodes.reduce((s, n) => s + n.y, 0) / nodes.length];
  const active = token ? `${token.from}-${token.to}` : "";
  const tp = token ? tokenPos(nodes, center, R, bend, token) : null;
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label={ariaLabel}>
        {nodes.map((a, i) =>
          nodes.map((b, j) => {
            const p = P[i][j];
            if (p < 0.005) return null;
            const on = active === `${i}-${j}`;
            const col = on ? C.orange : C.muted;
            const sw = weighted ? 1 + 6 * p : 2;
            if (i === j) {
              const g = loopGeom(a, center, R);
              const tipAng = g.base + Math.PI * 1.55;
              const tip: Pt = [g.cx + g.r * Math.cos(tipAng), g.cy + g.r * Math.sin(tipAng)];
              const prev: Pt = [g.cx + g.r * Math.cos(tipAng - 0.4), g.cy + g.r * Math.sin(tipAng - 0.4)];
              return (
                <g key={`${i}-${j}`} opacity={on ? 1 : 0.75}>
                  <circle cx={g.cx} cy={g.cy} r={g.r} fill="none" stroke={col} strokeWidth={sw} />
                  {arrowHead(tip, prev, 7 + sw, col)}
                  {labels && (
                    <text
                      x={g.cx + g.ux * (g.r + 12)}
                      y={g.cy + g.uy * (g.r + 12) + 4}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={600}
                      fill={on ? C.orange : C.text}
                      paintOrder="stroke"
                      stroke="#fff"
                      strokeWidth={4}
                    >
                      {fmt(p, 2)}
                    </text>
                  )}
                </g>
              );
            }
            const g = edgeGeom(a, b, sizes ? sizes[i] : R, sizes ? sizes[j] : R, bend);
            const mid = bez(g, 0.5);
            const lab: Pt = [mid[0] + (g.c[0] - (a.x + b.x) / 2) * 0.35, mid[1] + (g.c[1] - (a.y + b.y) / 2) * 0.35];
            return (
              <g key={`${i}-${j}`} opacity={on ? 1 : 0.75}>
                <path d={`M${g.s[0]},${g.s[1]}Q${g.c[0]},${g.c[1]} ${g.e[0] - ((g.e[0] - g.c[0]) / Math.hypot(g.e[0] - g.c[0], g.e[1] - g.c[1])) * 6},${g.e[1] - ((g.e[1] - g.c[1]) / Math.hypot(g.e[0] - g.c[0], g.e[1] - g.c[1])) * 6}`} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" />
                {arrowHead(g.e, g.c, 8 + sw, col)}
                {labels && (
                  <text x={lab[0]} y={lab[1] + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={on ? C.orange : C.text} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
                    {fmt(p, 2)}
                  </text>
                )}
              </g>
            );
          }),
        )}
        {nodes.map((n, i) => {
          const r = sizes ? sizes[i] : R;
          return (
            <g key={`n${i}`} onClick={onNode ? () => onNode(i) : undefined} style={onNode ? { cursor: "pointer" } : undefined}>
              {selected === i && <circle cx={n.x} cy={n.y} r={r + 7} fill="none" stroke={C.indigo} strokeWidth={3} strokeDasharray="5 3" />}
              <circle cx={n.x} cy={n.y} r={r} fill={n.color} fillOpacity={0.9} stroke="#fff" strokeWidth={3} style={{ transition: "r 300ms ease" }} />
              <text x={n.x} y={n.y + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink} paintOrder="stroke" stroke="#fff" strokeWidth={3}>
                {n.label}
              </text>
            </g>
          );
        })}
        {tp && <circle cx={tp[0]} cy={tp[1]} r={9} fill={C.orange} stroke="#fff" strokeWidth={2.5} />}
        {!tp && idle !== undefined && <circle cx={nodes[idle].x} cy={nodes[idle].y - R + 4} r={9} fill={C.orange} stroke="#fff" strokeWidth={2.5} />}
      </svg>
    </div>
  );
}

/** Horizontal frequency bars: empirical share vs a target. */
function FreqBars({ names, colors, freq, target }: { names: readonly string[]; colors: readonly string[]; freq: readonly number[] | null; target: readonly number[] | null }) {
  return (
    <div className="space-y-2">
      {names.map((nm, i) => (
        <div key={nm} className="grid grid-cols-[4.5rem_1fr_6.5rem] items-center gap-2 text-[13px]">
          <span className="font-medium text-zinc-700">{nm}</span>
          <div className="relative h-4 rounded-full bg-zinc-100">
            <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${(freq ? freq[i] : 0) * 100}%`, background: colors[i] }} />
            {target && <div className="absolute -top-1 h-6 w-0.5 rounded bg-zinc-900" style={{ left: `calc(${target[i] * 100}% - 1px)` }} />}
          </div>
          <span className="text-right font-mono text-[12px] tabular-nums text-zinc-600">
            {freq ? pct(freq[i], 1) : "—"}
            {target ? ` / ${pct(target[i], 1)}` : ""}
          </span>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------
// 1. Weather chain: hopping token + editable matrix.
// ------------------------------------------------------------------

const WEATHER_NAMES = ["Sunny", "Cloudy", "Rainy"];
const WEATHER_COLORS = [C.yellow, "#c4c4cc", C.blue];
const WEATHER0: Mat = [
  [0.7, 0.2, 0.1],
  [0.3, 0.4, 0.3],
  [0.2, 0.4, 0.4],
];
const WEATHER_NODES: Node[] = [
  { x: 110, y: 235, label: "Sunny", color: C.yellow },
  { x: 270, y: 82, label: "Cloudy", color: "#c4c4cc" },
  { x: 430, y: 235, label: "Rainy", color: "#8ec0f3" },
];

type Hop = { cur: number; nxt: number; t: number; counts: number[]; hops: number };

const SPEEDS = { slow: 0.8, fast: 3, turbo: 60 } as const;

export function WeatherChain() {
  const [rng] = useState<Rng>(() => mulberry32(2025));
  const [Wt, setWt] = useState<Mat>(WEATHER0);
  const [hop, setHop] = useState<Hop>({ cur: 0, nxt: 0, t: 0, counts: [0, 0, 0], hops: 0 });
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("slow");

  const P = normalizeRows(Wt);
  const pi = stationary(P);

  useAnimationFrame(running, (dt) => {
    let { cur, nxt, t, hops } = hop;
    const counts = hop.counts.slice();
    t += dt * SPEEDS[speed];
    let guard = 0;
    while (t >= 1 && guard++ < 200) {
      t -= 1;
      cur = nxt;
      counts[cur]++;
      hops++;
      nxt = sampleRow(P[cur], rng());
    }
    setHop({ cur, nxt, t, counts, hops });
  });

  function start() {
    if (!running && hop.hops === 0 && hop.t === 0) setHop({ ...hop, nxt: sampleRow(P[hop.cur], rng()) });
    setRunning(!running);
  }

  function setCell(i: number, j: number, v: number) {
    setWt(Wt.map((row, a) => (a === i ? row.map((x, b) => (b === j ? v : x)) : row)));
  }

  const freq = hop.hops ? hop.counts.map((c) => c / hop.hops) : null;
  const gap = freq && pi ? tv(freq, pi) : NaN;
  const row = P[hop.cur];
  const narr =
    hop.hops === 0 && !running
      ? "Press Play. The token's next move depends only on where it is now, using that state's row of the matrix. That's the Markov property: the past is irrelevant once you know the present."
      : `It's ${WEATHER_NAMES[hop.cur]} now, so tomorrow follows the ${WEATHER_NAMES[hop.cur]} row: ${WEATHER_NAMES.map((nm, j) => `${nm} ${pct(row[j], 0)}`).join(", ")}. After ${hop.hops.toLocaleString(
          "en-US",
        )} days the time spent in each state is ${pi ? `within ${pct(gap, 1)} (total variation) of the stationary distribution` : "settling"}.`;

  return (
    <Figure
      title="A Markov chain you can steer"
      caption={
        <>
          Arrows show the transition probabilities (thicker = likelier). The token hops once per day. Edit any weight in the matrix: each row is
          re-normalized to sum to 1 automatically. The bars compare the share of days spent in each state with the stationary distribution (black ticks),
          which the long-run frequencies converge to.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="relative overflow-x-auto">
            <div className="min-w-[30rem]">
              <div className="mb-2 grid grid-cols-[5rem_1fr_1fr_1fr] gap-x-4 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                <span>from ↓ to →</span>
                {WEATHER_NAMES.map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </div>
              {WEATHER_NAMES.map((from, i) => (
                <div key={from} className="grid grid-cols-[5rem_1fr_1fr_1fr] items-end gap-x-4 pb-2">
                  <span className="pb-2 text-[13px] font-semibold text-zinc-700">{from}</span>
                  {WEATHER_NAMES.map((to, j) => (
                    <Slider key={to} label={<span className="sr-only">{`${from} to ${to}`}</span>} value={Wt[i][j]} min={0} max={1} step={0.05} onChange={(v) => setCell(i, j, v)} format={() => fmt(P[i][j], 2)} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <ControlGrid cols={2}>
            <Segmented
              label="Speed"
              value={speed}
              onChange={setSpeed}
              size="sm"
              options={[
                { value: "slow", label: "1 day / step" },
                { value: "fast", label: "Fast" },
                { value: "turbo", label: "Turbo" },
              ]}
            />
            <div className="flex flex-wrap items-end justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setWt(WEATHER0);
                  setHop({ cur: 0, nxt: 0, t: 0, counts: [0, 0, 0], hops: 0 });
                  setRunning(false);
                }}
              >
                Reset
              </Button>
              <Button variant="primary" onClick={start}>
                {running ? "Pause" : "Play"}
              </Button>
            </div>
          </ControlGrid>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 grid items-center gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <ChainDiagram
          nodes={WEATHER_NODES}
          P={P}
          W={540}
          H={300}
          R={34}
          token={running || hop.hops > 0 ? { from: hop.cur, to: hop.nxt, t: hop.t } : null}
          idle={hop.cur}
          ariaLabel="State diagram of the weather chain with a token hopping between states"
        />
        <div>
          <div className="mb-2 text-[13px] font-semibold text-zinc-700">
            Share of days in each state <span className="font-normal text-zinc-500">({hop.hops.toLocaleString("en-US")} days)</span>
          </div>
          <FreqBars names={WEATHER_NAMES} colors={WEATHER_COLORS} freq={freq} target={pi} />
          <div className="mt-3 text-[12px] text-zinc-500">Black tick: stationary π, solved exactly from πP = π.</div>
        </div>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "Token (today's weather)", color: C.orange, shape: "dot" },
          { label: "Transition currently being taken", color: C.orange },
          { label: "Other transitions", color: C.muted },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The distribution over time converges to π (or doesn't).
// ------------------------------------------------------------------

type Preset = "weather" | "sticky" | "periodic" | "reducible";
const PRESETS: Record<Preset, { names: string[]; P: Mat; text: string }> = {
  weather: {
    names: WEATHER_NAMES,
    P: WEATHER0,
    text: "From any start the bars slide to π within a handful of steps: the distance to π shrinks by about |λ₂| ≈ 0.46 per step.",
  },
  sticky: {
    names: ["A", "B", "C"],
    P: [
      [0.95, 0.05, 0],
      [0.025, 0.95, 0.025],
      [0, 0.05, 0.95],
    ],
    text: "States rarely change, so |λ₂| = 0.95 and the distance to π shrinks only 5% per step. Slow mixing: the chain needs ~100 steps to forget its start.",
  },
  periodic: {
    names: ["A", "B", "C"],
    P: [
      [0, 1, 0],
      [0.5, 0, 0.5],
      [0, 1, 0],
    ],
    text: "Period 2: the chain alternates between B and {A, C} forever. An eigenvalue of −1 keeps π_t flipping, so it never converges, even though a unique π = (0.25, 0.5, 0.25) exists and long-run time averages still match it.",
  },
  reducible: {
    names: ["A", "B", "C"],
    P: [
      [0.5, 0.5, 0],
      [0.5, 0.5, 0],
      [0, 0, 1],
    ],
    text: "Reducible: {A, B} and {C} never talk to each other. The limit depends on where you start and the stationary distribution is not unique (eigenvalue 1 appears twice).",
  },
};
const SERIES3 = [C.blue, C.orange, C.aqua];
const T_MAX = 30;

export function DistributionEvolution() {
  const [preset, setPreset] = useState<Preset>("weather");
  const [startAt, setStartAt] = useState<"first" | "last" | "uniform">("last");
  const st = useStepper(T_MAX + 1, { interval: 450 });

  const { names, P, text } = PRESETS[preset];
  const dists = useMemo(() => {
    const out = [startAt === "first" ? [1, 0, 0] : startAt === "last" ? [0, 0, 1] : [1 / 3, 1 / 3, 1 / 3]];
    for (let t = 0; t < T_MAX; t++) out.push(stepDist(out[t], P));
    return out;
  }, [P, startAt]);
  const pi = stationary(P);
  const eig = otherEigs3(P);
  const cur = dists[st.i];
  const gap = pi ? tv(cur, pi) : NaN;

  return (
    <Figure
      title="Watch the distribution flow to the stationary π"
      caption={
        <>
          Instead of one token, track the whole probability distribution: π<sub>t+1</sub> = π<sub>t</sub>P. Press Play and see where the probability mass
          goes. Then try the chains that break the convergence theorem: one that sticks, one that is periodic, one that is reducible.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Chain"
              value={preset}
              onChange={(v) => {
                setPreset(v);
                st.reset();
              }}
              size="sm"
              options={[
                { value: "weather", label: "Weather" },
                { value: "sticky", label: "Sticky" },
                { value: "periodic", label: "Periodic" },
                { value: "reducible", label: "Reducible" },
              ]}
            />
            <Segmented
              label="Start with all probability in"
              value={startAt}
              onChange={(v) => {
                setStartAt(v);
                st.reset();
              }}
              size="sm"
              options={[
                { value: "first", label: names[0] },
                { value: "last", label: names[2] },
                { value: "uniform", label: "Spread evenly" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Step t" value={st.i} />
            <Readout label="Distance to π (TV)" value={pi ? fmt(gap, 4) : "π not unique"} color={C.ink} />
            <Readout label="Exact π" value={pi ? pi.map((v) => fmt(v, 3)).join(" · ") : "not unique"} />
            <Readout label="Other eigenvalues" value={eig.text} sub={`|λ₂| = ${fmt(eig.mod, 3)}`} />
          </Readouts>
          <StepControls stepper={st} label={`t = ${st.i} of ${T_MAX}`} />
        </div>
      }
    >
      <Narration>{text}</Narration>
      <div className="mt-3 grid items-end gap-5 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="flex h-56 items-end justify-around gap-3 px-2">
          {names.map((nm, k) => (
            <div key={nm} className="flex h-full w-16 flex-col items-center justify-end">
              <span className="mb-1 font-mono text-[12px] tabular-nums text-zinc-700">{fmt(cur[k], 3)}</span>
              <div className="relative h-full w-full rounded-t-md bg-zinc-100">
                <div className="absolute inset-x-0 bottom-0 rounded-t-md transition-[height] duration-300" style={{ height: `${cur[k] * 100}%`, background: SERIES3[k] }} />
                {pi && <div className="absolute inset-x-[-6px] h-0.5 bg-zinc-900" style={{ bottom: `calc(${pi[k] * 100}% - 1px)` }} />}
              </div>
              <span className="mt-1 text-[12px] font-semibold text-zinc-700">{nm}</span>
            </div>
          ))}
        </div>
        <Plot x={[0, T_MAX]} y={[0, 1]} height={260} xLabel="step t" yLabel="P(state at t)" ariaLabel="Probability of each state over time">
          {(s) => (
            <>
              {pi && pi.map((v, k) => <HLine key={`h${k}`} s={s} y={v} color={SERIES3[k]} dash="5 4" opacity={0.8} />)}
              {names.map((_, k) => (
                <Polyline key={k} s={s} points={dists.slice(0, st.i + 1).map((d, t) => [t, d[k]] as Pt)} color={SERIES3[k]} width={2.25} />
              ))}
              {names.map((_, k) => (
                <Dot key={`d${k}`} s={s} x={st.i} y={cur[k]} r={4.5} color={SERIES3[k]} />
              ))}
            </>
          )}
        </Plot>
      </div>
      <Legend className="mt-2" items={[...names.map((nm, k) => ({ label: nm, color: SERIES3[k] })), { label: "Stationary π", color: C.ink, dash: true }]} />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. PageRank: a random surfer on an editable web.
// ------------------------------------------------------------------

const PAGES = ["A", "B", "C", "D", "E"];
const PR_NODES: Node[] = PAGES.map((label, i) => {
  const ang = -Math.PI / 2 + (2 * Math.PI * i) / PAGES.length;
  return { x: 270 + 150 * Math.cos(ang), y: 182 + 126 * Math.sin(ang), label, color: "#bcd9fa" };
});
const LINKS0: boolean[][] = [
  [false, true, true, false, false],
  [false, false, true, false, false],
  [true, false, false, false, false],
  [false, false, true, false, true],
  [true, false, false, true, false],
];

function linkMatrix(L: boolean[][]): Mat {
  const n = L.length;
  return L.map((row) => {
    const k = row.filter(Boolean).length;
    return k === 0 ? new Array<number>(n).fill(1 / n) : row.map((v) => (v ? 1 / k : 0));
  });
}

export function PageRankLab() {
  const [links, setLinks] = useState<boolean[][]>(LINKS0);
  const [d, setD] = useState(0.85);
  const [sel, setSel] = useState(-1);
  const [iter, setIter] = useState<number[]>(() => new Array<number>(PAGES.length).fill(1 / PAGES.length));
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);

  const n = PAGES.length;
  const M = linkMatrix(links);
  const G = M.map((row) => row.map((v) => d * v + (1 - d) / n));
  const exact = stationary(G) ?? new Array<number>(n).fill(1 / n);
  const err = tv(iter, exact);

  function stepOnce() {
    setIter(stepDist(iter, G));
    setK(k + 1);
  }
  useInterval(playing, 600, () => {
    if (err < 5e-5 || k >= 60) {
      setPlaying(false);
      return;
    }
    stepOnce();
  });

  function resetIter() {
    setIter(new Array<number>(n).fill(1 / n));
    setK(0);
    setPlaying(false);
  }

  function clickNode(i: number) {
    if (sel === -1) setSel(i);
    else if (sel === i) setSel(-1);
    else {
      setLinks(links.map((row, a) => (a === sel ? row.map((v, b) => (b === i ? !v : v)) : row)));
      setSel(-1);
      setIter(new Array<number>(n).fill(1 / n));
      setK(0);
    }
  }

  const order = exact.map((v, i) => [v, i] as Pt).sort((a, b) => b[0] - a[0]);
  const sizes = iter.map((v) => 15 + 45 * Math.sqrt(v));
  const dangling = links.map((row, i) => (row.some(Boolean) ? -1 : i)).filter((i) => i >= 0);

  const narr =
    sel >= 0
      ? `Page ${PAGES[sel]} selected. Click another page to add or remove a link ${PAGES[sel]} → that page (click ${PAGES[sel]} again to cancel).`
      : k === 0
        ? `Every page starts with rank 1/${n}. Each power-iteration step sends each page's rank along its out-links (share d = ${fmt(d, 2)}) and spreads the rest evenly (the teleport). Press Iterate.`
        : `After ${k} step${k === 1 ? "" : "s"} the ranks are within ${fmt(err, 4)} (total variation) of the exact stationary distribution. Top page: ${PAGES[order[0][1]]} with ${pct(order[0][0], 1)}.${
            dangling.length ? ` Page ${dangling.map((i) => PAGES[i]).join(", ")} has no out-links, so its surfer jumps to a random page.` : ""
          }`;

  return (
    <Figure
      title="PageRank: the stationary distribution of a random surfer"
      caption={
        <>
          A surfer clicks a random out-link with probability d and teleports to a random page otherwise. PageRank is the long-run share of time spent on
          each page: the stationary distribution of that chain. Node size shows the current iterate. <strong>Click a page, then another</strong> to add or
          remove a link and see how ranks shift.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Damping d (probability of following a link)"
              value={d}
              min={0.5}
              max={0.99}
              step={0.01}
              onChange={(v) => {
                setD(v);
                resetIter();
              }}
              format={(v) => fmt(v, 2)}
            />
            <div className="flex flex-wrap items-end justify-end gap-2">
              <Button variant="ghost" onClick={resetIter}>
                Reset ranks
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setLinks(LINKS0);
                  setSel(-1);
                  resetIter();
                }}
              >
                Reset links
              </Button>
              <Button onClick={stepOnce}>Iterate once</Button>
              <Button variant="primary" onClick={() => setPlaying(!playing)}>
                {playing ? "Pause" : "Iterate to convergence"}
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Iterations" value={k} />
            <Readout label="Distance to exact" value={fmt(err, 4)} sub="shrinks about ×d per step" />
            <Readout label="Ranking" value={order.map((o) => PAGES[o[1]]).join(" > ")} />
          </Readouts>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 grid items-center gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <ChainDiagram
          nodes={PR_NODES}
          P={links.map((row) => row.map((v) => (v ? 1 : 0)))}
          W={540}
          H={350}
          R={30}
          bend={14}
          weighted={false}
          labels={false}
          selected={sel}
          onNode={clickNode}
          sizes={sizes}
          ariaLabel="A small web of five pages with links; node size shows PageRank"
        />
        <div>
          <div className="mb-2 text-[13px] font-semibold text-zinc-700">Current iterate vs exact PageRank</div>
          <FreqBars names={PAGES.map((p) => `Page ${p}`)} colors={PAGES.map(() => C.blue)} freq={iter} target={exact} />
          <div className="mt-3 text-[12px] text-zinc-500">Black tick: exact solution of r = r·G with G = dM + (1 − d)/N.</div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Absorbing chain: gambler's ruin.
// ------------------------------------------------------------------

/** Exact P(reach N before 0) and expected duration from every state, by solving the absorbing-chain equations. */
function ruinExact(N: number, p: number) {
  const q = 1 - p;
  const m = N - 1; // transient states 1..N-1
  const A = Array.from({ length: m }, (_, r) =>
    Array.from({ length: m }, (_, c) => (r === c ? 1 : c === r + 1 ? -p : c === r - 1 ? -q : 0)),
  );
  const bWin = Array.from({ length: m }, (_, r) => (r === m - 1 ? p : 0));
  const bT = new Array<number>(m).fill(1);
  const h = solve(A, bWin) ?? new Array<number>(m).fill(NaN);
  const t = solve(A, bT) ?? new Array<number>(m).fill(NaN);
  return { h: [0, ...h, 1], t: [0, ...t, 0] };
}

type Game = { path: number[]; running: boolean };
type Sim = { games: number; wins: number; steps: number };

export function GamblersRuin() {
  const [rng] = useState<Rng>(() => mulberry32(777));
  const [N, setN] = useState(10);
  const [p, setP] = useState(0.5);
  const [start, setStart] = useState(3);
  const [view, setView] = useState<"h" | "t">("t");
  const [game, setGame] = useState<Game>({ path: [3], running: false });
  const [sim, setSim] = useState<Sim>({ games: 0, wins: 0, steps: 0 });

  const ex = useMemo(() => ruinExact(N, p), [N, p]);
  const s0 = Math.min(start, N - 1);
  const pos = game.path[game.path.length - 1];

  useInterval(game.running, 160, () => {
    const x = pos + (rng() < p ? 1 : -1);
    const path = [...game.path, x];
    const done = x === 0 || x === N;
    setGame({ path, running: !done });
    if (done) setSim({ games: sim.games + 1, wins: sim.wins + (x === N ? 1 : 0), steps: sim.steps + path.length - 1 });
  });

  function resetAll(nextN = N, nextStart = s0) {
    setGame({ path: [Math.min(nextStart, nextN - 1)], running: false });
    setSim({ games: 0, wins: 0, steps: 0 });
  }

  function simulate(k: number) {
    let wins = 0;
    let steps = 0;
    for (let g = 0; g < k; g++) {
      let x = s0;
      let n = 0;
      while (x > 0 && x < N && n < 1e6) {
        x += rng() < p ? 1 : -1;
        n++;
      }
      if (x === N) wins++;
      steps += n;
    }
    setSim({ games: sim.games + k, wins: sim.wins + wins, steps: sim.steps + steps });
  }

  const W = 560;
  const gap = (W - 60) / N;
  const sx = (i: number) => 30 + i * gap;
  const tMax = Math.max(...ex.t);
  const done = !game.running && (pos === 0 || pos === N);
  const narr = game.running
    ? `Bet ${game.path.length - 1}: you have $${pos}. Each bet moves you up with probability ${fmt(p, 2)} or down with ${fmt(1 - p, 2)}, regardless of history.`
    : done
      ? pos === N
        ? `Reached $${N} after ${game.path.length - 1} bets. The exact chance from $${s0} was ${pct(ex.h[s0], 1)}.`
        : `Broke after ${game.path.length - 1} bets. The exact chance of reaching $${N} from $${s0} was ${pct(ex.h[s0], 1)}.`
      : p === 0.5
        ? `A fair game: P(reach $${N}) = i/N = ${s0}/${N} and the expected number of bets is i(N − i) = ${s0 * (N - s0)}. Play a game or simulate a thousand.`
        : `With p = ${fmt(p, 2)} the walk drifts ${p < 0.5 ? "down" : "up"}. Solving the absorbing-chain equations gives P(reach $${N}) = ${pct(ex.h[s0], 1)} and E[bets] = ${fmt(ex.t[s0], 1)} from $${s0}.`;

  return (
    <Figure
      title="Absorbing chain: the gambler's ruin"
      caption={
        <>
          You bet $1 at a time until you reach ${N} or go broke. States $0 and ${N} are <strong>absorbing</strong>: once in, you never leave. The chart
          below the walk shows the exact answer from <em>every</em> starting state, from solving one linear system; compare it with simulation.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider
              label="Target N"
              value={N}
              min={4}
              max={20}
              step={1}
              onChange={(v) => {
                setN(v);
                resetAll(v, Math.min(s0, v - 1));
              }}
              format={(v) => `$${v}`}
            />
            <Slider
              label="P(win a bet) p"
              value={p}
              min={0.3}
              max={0.7}
              step={0.01}
              onChange={(v) => {
                setP(v);
                resetAll();
              }}
              format={(v) => fmt(v, 2)}
            />
            <Slider
              label="Starting money"
              value={s0}
              min={1}
              max={N - 1}
              step={1}
              onChange={(v) => {
                setStart(v);
                resetAll(N, v);
              }}
              format={(v) => `$${v}`}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="P(reach N), exact" value={pct(ex.h[s0], 1)} color={C.green} />
            <Readout label="E[bets], exact" value={fmt(ex.t[s0], 1)} color={C.blue} />
            <Readout label="Simulated win rate" value={sim.games ? pct(sim.wins / sim.games, 1) : "—"} sub={`${sim.games.toLocaleString("en-US")} games`} />
            <Readout label="Simulated mean bets" value={sim.games ? fmt(sim.steps / sim.games, 1) : "—"} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setGame({ path: [s0], running: true })} disabled={game.running}>
              Play one game
            </Button>
            <Button onClick={() => simulate(1000)}>Simulate 1,000 games</Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => resetAll()}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <svg viewBox={`0 0 ${W} 70`} className="mt-3 block h-auto w-full" role="img" aria-label="States from broke to the target with the gambler's current position">
        <line x1={sx(0)} x2={sx(N)} y1={35} y2={35} stroke={C.grid} strokeWidth={3} />
        {Array.from({ length: N + 1 }, (_, i) => {
          const absorbing = i === 0 || i === N;
          return (
            <g key={i}>
              <circle cx={sx(i)} cy={35} r={absorbing ? 13 : 9} fill={i === 0 ? "#fde2e2" : i === N ? "#d9f2de" : "#fff"} stroke={i === 0 ? C.red : i === N ? C.green : C.faint} strokeWidth={absorbing ? 2.5 : 1.5} />
              <text x={sx(i)} y={64} textAnchor="middle" fontSize={10.5} fill={C.muted}>
                ${i}
              </text>
            </g>
          );
        })}
        <circle cx={sx(pos)} cy={35} r={8} fill={C.orange} stroke="#fff" strokeWidth={2} style={{ transition: "cx 140ms ease" }} />
      </svg>
      <div className="mt-2 grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-[13px] font-semibold text-zinc-700">This game: money over time</div>
          <Plot x={[0, Math.max(20, game.path.length)]} y={[0, N]} width={420} height={230} xLabel="bet number" yLabel="money ($)" ariaLabel="Money over time in the current game">
            {(s) => (
              <>
                <HLine s={s} y={N} color={C.green} dash="5 4" />
                <HLine s={s} y={0} color={C.red} dash="5 4" />
                <Polyline s={s} points={game.path.map((v, i) => [i, v] as Pt)} color={C.orange} width={2} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between gap-2 text-[13px] font-semibold text-zinc-700">
            <span>Exact, from every start</span>
            <Segmented
              value={view}
              onChange={setView}
              size="sm"
              options={[
                { value: "t", label: "E[bets]" },
                { value: "h", label: "P(reach N)" },
              ]}
            />
          </div>
          <Plot
            x={[-0.5, N + 0.5]}
            y={[0, view === "h" ? 1 : Math.max(1, tMax * 1.15)]}
            width={420}
            height={230}
            xLabel="starting money ($)"
            yLabel={view === "h" ? "P(reach N)" : "expected bets"}
            ariaLabel="Exact absorption probability or expected duration for each starting state"
          >
            {(s) => (
              <Bars
                s={s}
                data={(view === "h" ? ex.h : ex.t).map((v, i) => ({
                  x0: i - 0.4,
                  x1: i + 0.4,
                  y: v,
                  color: i === s0 ? C.orange : view === "h" ? C.green : C.blue,
                  opacity: i === s0 ? 0.95 : 0.55,
                  title: `$${i}: ${view === "h" ? pct(v, 1) : fmt(v, 1)}`,
                }))}
              />
            )}
          </Plot>
        </div>
      </div>
    </Figure>
  );
}
