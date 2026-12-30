"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { useAnimationFrame, useStepper, StepControls } from "@/components/viz/stepper";
import { Arrow, Dot, FnPath, HLine, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import type { Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { mulberry32, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Figure 1: optimizer race on 2D surfaces                              */
/* ------------------------------------------------------------------ */

type Vec = [number, number];
type SurfaceId = "ravine" | "banana" | "saddle" | "noisy";

type Surface = {
  id: SurfaceId;
  name: string;
  xr: Vec;
  yr: Vec;
  f: (x: number, y: number) => number;
  grad: (x: number, y: number) => Vec;
  start: Vec;
  logLr: number;
  noise: number;
  minima: Vec[];
  note: string;
};

const SURFACES: Record<SurfaceId, Surface> = {
  ravine: {
    id: "ravine",
    name: "Ravine",
    xr: [-4, 4],
    yr: [-2, 2],
    f: (x, y) => 0.05 * x * x + y * y,
    grad: (x, y) => [0.1 * x, 2 * y],
    start: [-3.2, 1.4],
    logLr: -1,
    noise: 0,
    minima: [[0, 0]],
    note: "Height = 0.05x² + y². One direction is 20 times as sharply curved as the other (condition number 20): steep walls, a long gentle floor.",
  },
  banana: {
    id: "banana",
    name: "Banana",
    xr: [-2, 2],
    yr: [-1, 3],
    f: (x, y) => (1 - x) * (1 - x) + 10 * (y - x * x) * (y - x * x),
    grad: (x, y) => [-2 * (1 - x) - 40 * x * (y - x * x), 20 * (y - x * x)],
    start: [-1.5, 2],
    logLr: -2.4,
    noise: 0,
    minima: [[1, 1]],
    note: "Height = (1-x)² + 10(y-x²)² (Rosenbrock-like). A curved, narrow valley. The lowest point, (1, 1), is far along its floor.",
  },
  saddle: {
    id: "saddle",
    name: "Saddle",
    xr: [-2.5, 2.5],
    yr: [-2, 2],
    f: (x, y) => 0.5 * x * x + 0.25 * y ** 4 - 0.5 * y * y,
    grad: (x, y) => [x, y ** 3 - y],
    start: [-2, 0.005],
    logLr: -1,
    noise: 0,
    minima: [
      [0, 1],
      [0, -1],
    ],
    note: "Height = x²/2 + y⁴/4 - y²/2. The middle, (0, 0), is a saddle: flat there, but not the bottom. The lowest points are (0, ±1). How fast does each optimizer find the way down?",
  },
  noisy: {
    id: "noisy",
    name: "Noisy bowl",
    xr: [-3, 3],
    yr: [-2.5, 2.5],
    f: (x, y) => 0.5 * x * x + 2 * y * y,
    grad: (x, y) => [x, 4 * y],
    start: [2.5, 1.8],
    logLr: -1,
    noise: 1.5,
    minima: [[0, 0]],
    note: "A plain bowl, but random noise is added to every slope (a stand-in for mini-batch noise). Every optimizer gets the same noise.",
  },
};

const SURFACE_OPTIONS = (Object.keys(SURFACES) as SurfaceId[]).map((k) => ({ value: k, label: SURFACES[k].name }));

type OptId = "sgd" | "momentum" | "nesterov" | "rmsprop" | "adam" | "adamw";
const OPTS: { id: OptId; name: string; color: string }[] = [
  { id: "sgd", name: "SGD", color: C.blue },
  { id: "momentum", name: "Momentum", color: C.orange },
  { id: "nesterov", name: "Nesterov", color: C.green },
  { id: "rmsprop", name: "RMSProp", color: C.magenta },
  { id: "adam", name: "Adam", color: C.red },
  { id: "adamw", name: "AdamW", color: C.violet },
];

const MAX_STEPS = 400;
const SPEED = 40; // steps per second
const BETA = 0.9;
const RHO = 0.9;
const B1 = 0.9;
const B2 = 0.999;
const EPS = 1e-8;
const WD = 0.1;

const NOISE: Vec[] = (() => {
  const rng = mulberry32(2024);
  const out: Vec[] = [];
  for (let i = 0; i < MAX_STEPS; i++) out.push([randn(rng), randn(rng)]);
  return out;
})();

type Traj = { pts: Vec[]; losses: number[]; divergedAt: number | null };

/** Pure simulation of one optimizer for MAX_STEPS steps (state is local to the call). */
function simulate(id: OptId, surf: Surface, start: Vec, lr: number, noise: number): Traj {
  let p: Vec = [start[0], start[1]];
  const v: Vec = [0, 0]; // momentum buffer or Adam m
  const s: Vec = [0, 0]; // second moment
  const pts: Vec[] = [[p[0], p[1]]];
  const losses: number[] = [surf.f(p[0], p[1])];
  let divergedAt: number | null = null;
  for (let t = 1; t <= MAX_STEPS; t++) {
    if (divergedAt !== null) {
      pts.push([p[0], p[1]]);
      losses.push(losses[losses.length - 1]);
      continue;
    }
    const g0 = surf.grad(p[0], p[1]);
    const n = NOISE[t - 1];
    const g: Vec = [g0[0] + noise * n[0], g0[1] + noise * n[1]];
    const np: Vec = [p[0], p[1]];
    for (let k = 0; k < 2; k++) {
      const gk = g[k];
      if (id === "sgd") {
        np[k] = p[k] - lr * gk;
      } else if (id === "momentum") {
        v[k] = BETA * v[k] + gk;
        np[k] = p[k] - lr * v[k];
      } else if (id === "nesterov") {
        v[k] = BETA * v[k] + gk;
        np[k] = p[k] - lr * (gk + BETA * v[k]);
      } else if (id === "rmsprop") {
        s[k] = RHO * s[k] + (1 - RHO) * gk * gk;
        np[k] = p[k] - (lr * gk) / (Math.sqrt(s[k]) + EPS);
      } else {
        v[k] = B1 * v[k] + (1 - B1) * gk;
        s[k] = B2 * s[k] + (1 - B2) * gk * gk;
        const mh = v[k] / (1 - Math.pow(B1, t));
        const vh = s[k] / (1 - Math.pow(B2, t));
        np[k] = p[k] - (lr * mh) / (Math.sqrt(vh) + EPS);
        if (id === "adamw") np[k] -= lr * WD * p[k];
      }
    }
    p = np;
    const L = surf.f(p[0], p[1]);
    if (!Number.isFinite(L) || Math.abs(L) > 1e6) {
      divergedAt = t;
      p = pts[pts.length - 1];
      pts.push([p[0], p[1]]);
      losses.push(losses[losses.length - 1]);
      continue;
    }
    pts.push([p[0], p[1]]);
    losses.push(L);
  }
  return { pts, losses, divergedAt };
}

/** Marching squares: returns line segments [x1,y1,x2,y2] in data coordinates for several levels. */
function contourSegments(surf: Surface): number[][] {
  const N = 64;
  const [x0, x1] = surf.xr;
  const [y0, y1] = surf.yr;
  const dx = (x1 - x0) / N;
  const dy = (y1 - y0) / N;
  const grid: number[][] = [];
  const all: number[] = [];
  for (let j = 0; j <= N; j++) {
    const row: number[] = [];
    for (let i = 0; i <= N; i++) {
      const v = surf.f(x0 + i * dx, y0 + j * dy);
      row.push(v);
      all.push(v);
    }
    grid.push(row);
  }
  all.sort((a, b) => a - b);
  const qs = [0.02, 0.06, 0.11, 0.18, 0.27, 0.38, 0.5, 0.63, 0.77, 0.9];
  const levels = qs.map((q) => all[Math.floor(q * (all.length - 1))]);
  const table: number[][][] = [
    [], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [[3, 0], [1, 2]], [[0, 2]], [[3, 2]],
    [[2, 3]], [[0, 2]], [[0, 1], [2, 3]], [[1, 2]], [[1, 3]], [[0, 1]], [[3, 0]], [],
  ];
  const segs: number[][] = [];
  for (const L of levels) {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = grid[j][i];
        const b = grid[j][i + 1];
        const c = grid[j + 1][i + 1];
        const d = grid[j + 1][i];
        const code = (a > L ? 1 : 0) | (b > L ? 2 : 0) | (c > L ? 4 : 0) | (d > L ? 8 : 0);
        const cx = x0 + i * dx;
        const cy = y0 + j * dy;
        const pt = (e: number): Vec => {
          if (e === 0) return [cx + (dx * (L - a)) / (b - a), cy];
          if (e === 1) return [cx + dx, cy + (dy * (L - b)) / (c - b)];
          if (e === 2) return [cx + (dx * (L - d)) / (c - d), cy + dy];
          return [cx, cy + (dy * (L - a)) / (d - a)];
        };
        for (const [e1, e2] of table[code]) {
          const p1 = pt(e1);
          const p2 = pt(e2);
          segs.push([p1[0], p1[1], p2[0], p2[1]]);
        }
      }
    }
  }
  return segs;
}

function Contours({ s, segs }: { s: Scale; segs: number[][] }) {
  let d = "";
  for (const q of segs) {
    d += `M${s.x(q[0]).toFixed(1)} ${s.y(q[1]).toFixed(1)}L${s.x(q[2]).toFixed(1)} ${s.y(q[3]).toFixed(1)}`;
  }
  return <path d={d} fill="none" stroke={C.muted} strokeOpacity={0.45} strokeWidth={1} />;
}

export function OptimizerRace() {
  const [sid, setSid] = useState<SurfaceId>("ravine");
  const surf = SURFACES[sid];
  const [logLr, setLogLr] = useState(surf.logLr);
  const [noise, setNoise] = useState(surf.noise);
  const [start, setStart] = useState<Vec>(surf.start);
  const [on, setOn] = useState<Record<OptId, boolean>>({ sgd: true, momentum: true, nesterov: false, rmsprop: true, adam: true, adamw: false });
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);

  const lr = Math.pow(10, logLr);
  const segs = useMemo(() => contourSegments(surf), [surf]);
  const trajs = useMemo(() => {
    const out = {} as Record<OptId, Traj>;
    for (const o of OPTS) out[o.id] = simulate(o.id, surf, start, lr, noise);
    return out;
  }, [surf, start, lr, noise]);

  useAnimationFrame(playing, (dt) => {
    const nt = Math.min(MAX_STEPS, t + dt * SPEED);
    setT(nt);
    if (nt >= MAX_STEPS) setPlaying(false);
  });

  const i = Math.floor(t);

  function pickSurface(v: SurfaceId) {
    const sf = SURFACES[v];
    setSid(v);
    setLogLr(sf.logLr);
    setNoise(sf.noise);
    setStart(sf.start);
    setT(0);
    setPlaying(false);
  }
  function resetRun() {
    setT(0);
    setPlaying(false);
  }

  return (
    <Figure
      title="Race the optimizers downhill"
      caption={`${surf.note} White circles mark the lowest points. Press Play, or drag the start point. AdamW also uses weight decay 0.1, which pulls its dot toward (0, 0).`}
      controls={
        <div className="space-y-3">
          <Segmented label="Map (loss surface)" options={SURFACE_OPTIONS} value={sid} onChange={pickSurface} />
          <ControlGrid cols={2}>
            <Slider
              label="Learning rate"
              value={logLr}
              onChange={(v) => {
                setLogLr(v);
                resetRun();
              }}
              min={-3.5}
              max={-0.3}
              step={0.05}
              format={(v) => fmt(Math.pow(10, v), 4)}
              hint="The step size, shared by all. On the banana, raise it and SGD blows up."
            />
            <Slider
              label="Noise in the slope (σ)"
              value={noise}
              onChange={(v) => {
                setNoise(v);
                resetRun();
              }}
              min={0}
              max={4}
              step={0.1}
              format={(v) => fmt(v, 1)}
            />
          </ControlGrid>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {OPTS.map((o) => (
              <Toggle key={o.id} label={<span style={{ color: o.color, fontWeight: 600 }}>{o.name}</span>} checked={on[o.id]} onChange={(c) => setOn((prev) => ({ ...prev, [o.id]: c }))} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => {
                if (t >= MAX_STEPS) setT(0);
                setPlaying((p) => !p);
              }}
            >
              {playing ? "Pause" : t >= MAX_STEPS ? "Replay" : "Play"}
            </Button>
            <Button variant="secondary" onClick={resetRun}>
              Reset
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setT((x) => Math.min(MAX_STEPS, Math.floor(x) + 1))} disabled={playing}>
              Step +1
            </Button>
          </div>
        </div>
      }
    >
      <Plot x={surf.xr} y={surf.yr} ariaLabel={`Contour plot of the ${surf.name} loss surface with optimizer paths`} xLabel="w₁" yLabel="w₂" height={380}>
        {(s) => (
          <>
            <Contours s={s} segs={segs} />
            {surf.minima.map((m, k) => (
              <g key={k}>
                <Dot s={s} x={m[0]} y={m[1]} r={6} color="#ffffff" stroke={C.ink} strokeWidth={2} title="minimum" />
              </g>
            ))}
            {OPTS.filter((o) => on[o.id]).map((o) => (
              <g key={o.id}>
                <Polyline s={s} points={trajs[o.id].pts.slice(0, i + 1)} color={o.color} width={2} opacity={0.9} />
                <Dot s={s} x={trajs[o.id].pts[i][0]} y={trajs[o.id].pts[i][1]} r={5} color={o.color} title={o.name} />
              </g>
            ))}
            <DragPoint
              s={s}
              x={start[0]}
              y={start[1]}
              onChange={(x, y) => {
                setStart([x, y]);
                resetRun();
              }}
              color={C.ink}
              r={7}
              label="start"
              step={0.05}
            />
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="Step" value={`${i} / ${MAX_STEPS}`} />
        {OPTS.filter((o) => on[o.id]).map((o) => {
          const tr = trajs[o.id];
          const div = tr.divergedAt !== null && i >= tr.divergedAt;
          return <Readout key={o.id} label={`${o.name} loss`} value={div ? "diverged" : fmt(tr.losses[i], 4)} color={o.color} />;
        })}
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: momentum close-up on a 1D cross-section                    */
/* ------------------------------------------------------------------ */

const H = 10; // curvature of the steep direction
const T1 = 40;

function clampV(v: number) {
  return Math.max(-1e4, Math.min(1e4, v));
}

function momentumSeries(eta: number, beta: number) {
  const sgd: number[] = [1];
  const mom: number[] = [1];
  const vel: number[] = [0];
  let x = 1;
  let v = 0;
  for (let t = 0; t < T1; t++) {
    sgd.push(clampV(sgd[t] * (1 - eta * H)));
    v = beta * v + H * x;
    x = clampV(x - eta * v);
    mom.push(x);
    vel.push(clampV(v));
  }
  return { sgd, mom, vel };
}

export function MomentumCloseUp() {
  const [eta, setEta] = useState(0.17);
  const [beta, setBeta] = useState(0.5);
  const st = useStepper(T1 + 1, { interval: 250 });
  const { sgd, mom, vel } = useMemo(() => momentumSeries(eta, beta), [eta, beta]);
  const i = st.i;
  const f = (x: number) => 0.5 * H * x * x;

  const a = 1 + beta - eta * H;
  const disc = a * a - 4 * beta;
  const rhoSgd = Math.abs(1 - eta * H);
  let rhoMom: number;
  let regime: string;
  if (eta * H >= 2 * (1 + beta)) {
    rhoMom = Math.max(Math.abs((a + Math.sqrt(Math.max(disc, 0))) / 2), Math.abs((a - Math.sqrt(Math.max(disc, 0))) / 2));
    regime = "blows up";
  } else if (disc < 0) {
    rhoMom = Math.sqrt(beta);
    regime = "swings back and forth";
  } else {
    rhoMom = (Math.abs(a) + Math.sqrt(disc)) / 2;
    regime = "settles at a steady rate";
  }

  const xs = mom.map((x, t) => [t, x] as [number, number]);
  const xsSgd = sgd.map((x, t) => [t, x] as [number, number]);
  const eta2 = eta;

  return (
    <Figure
      title="Momentum across a ravine"
      caption="The steep direction only (curvature 10), seen from the side. Both dots start at position 1 and want to reach 0. Press play: the left chart shows where they are, the right chart shows their path over time."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Learning rate (η)" value={eta} onChange={setEta} min={0.01} max={0.25} step={0.01} format={(v) => fmt(v, 2)} hint="Plain SGD settles only if η is below 0.20." />
            <Slider label="Momentum (β)" value={beta} onChange={setBeta} min={0} max={0.99} step={0.01} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <StepControls stepper={st} label="step" />
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[-1.25, 1.25]} y={[-0.3, 7.5]} ariaLabel="Parabola cross-section with SGD and momentum positions" height={260} xLabel="position across the ravine" yLabel="loss">
          {(s) => (
            <>
              <FnPath s={s} f={f} color={C.muted} width={2} />
              <Polyline s={s} points={mom.slice(0, i + 1).map((x) => [x, f(x)] as [number, number])} color={C.orange} width={1.5} opacity={0.5} />
              <Dot s={s} x={sgd[i]} y={f(sgd[i])} r={6} color={C.blue} title="SGD" />
              <Dot s={s} x={mom[i]} y={f(mom[i])} r={6} color={C.orange} title="Momentum" />
              {i < T1 && Math.abs(eta2 * vel[i + 1]) > 0.01 && (
                <Arrow s={s} from={[mom[i], f(mom[i]) + 0.5]} to={[mom[i] - eta2 * vel[i + 1], f(mom[i]) + 0.5]} color={C.red} label="step" />
              )}
            </>
          )}
        </Plot>
        <Plot x={[0, T1]} y={[-1.2, 1.2]} ariaLabel="Position versus step for SGD and momentum" height={260} xLabel="step" yLabel="position">
          {(s) => (
            <>
              <HLine s={s} y={0} color={C.muted} />
              <Polyline s={s} points={xsSgd} color={C.blue} width={2} />
              <Polyline s={s} points={xs} color={C.orange} width={2} />
              <VLine s={s} x={i} color={C.ink} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        items={[
          { label: "SGD", color: C.blue },
          { label: "Momentum", color: C.orange },
          { label: "Momentum’s next step (η × velocity)", color: C.red },
        ]}
      />
      <Readouts cols={4}>
        <Readout label="SGD position" value={fmt(sgd[i], 4)} color={C.blue} sub={`distance × ${fmt(rhoSgd, 2)} per step`} />
        <Readout label="Momentum position" value={fmt(mom[i], 4)} color={C.orange} sub={regime} />
        <Readout label="Velocity v" value={fmt(vel[i], 3)} />
        <Readout label="Momentum factor" value={fmt(rhoMom, 3)} sub={disc < 0 ? "= √β when it swings" : "long-run, per step"} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: Adam internals on a single parameter                       */
/* ------------------------------------------------------------------ */

const T3 = 100;
const SPIKE_AT = 50;

function adamSeries(b1: number, b2: number, mu: number, sigma: number, spike: boolean, seed: number) {
  const rng = mulberry32(seed);
  const g: number[] = [];
  const m: number[] = [];
  const mh: number[] = [];
  const sv: number[] = [];
  const svh: number[] = [];
  const uc: number[] = [];
  const ur: number[] = [];
  let mm = 0;
  let vv = 0;
  for (let t = 1; t <= T3; t++) {
    let gt = mu + sigma * randn(rng);
    if (spike && t === SPIKE_AT) gt += 8;
    mm = b1 * mm + (1 - b1) * gt;
    vv = b2 * vv + (1 - b2) * gt * gt;
    const mhat = mm / (1 - Math.pow(b1, t));
    const vhat = vv / (1 - Math.pow(b2, t));
    g.push(gt);
    m.push(mm);
    mh.push(mhat);
    sv.push(Math.sqrt(vv));
    svh.push(Math.sqrt(vhat));
    uc.push(mhat / (Math.sqrt(vhat) + EPS));
    ur.push(mm / (Math.sqrt(vv) + EPS));
  }
  return { g, m, mh, sv, svh, uc, ur };
}

export function AdamInternals() {
  const [b1, setB1] = useState(0.9);
  const [b2, setB2] = useState(0.999);
  const [mu, setMu] = useState(0.5);
  const [sigma, setSigma] = useState(1);
  const [spike, setSpike] = useState(false);
  const [seed, setSeed] = useState(11);
  const [tt, setTt] = useState(1);

  const d = useMemo(() => adamSeries(b1, b2, mu, sigma, spike, seed), [b1, b2, mu, sigma, spike, seed]);
  const pts = (arr: number[]) => arr.map((v, k) => [k + 1, v] as [number, number]);
  const lo = Math.min(-3, ...d.g) - 0.5;
  const hi = Math.max(3, ...d.g) + 0.5;
  const trueRms = Math.sqrt(mu * mu + sigma * sigma);
  const k = tt - 1;
  const topV = Math.max(trueRms * 1.6, ...d.sv, ...d.svh) * 1.05;
  const uMax = Math.max(2, ...d.ur.map(Math.abs), ...d.uc.map(Math.abs)) * 1.1;

  return (
    <Figure
      title="Inside Adam: one knob, noisy slopes"
      caption="Each slope is a true value μ plus random noise of size σ. m̂ follows the average slope (the direction). v̂ follows the average squared slope (the size). m̂ ÷ √v̂ is the step, counted in learning rates."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="β₁ (memory of slopes)" value={b1} onChange={setB1} min={0} max={0.99} step={0.01} format={(v) => fmt(v, 2)} />
            <Slider label="β₂ (memory of squares)" value={b2} onChange={setB2} min={0.9} max={0.999} step={0.001} format={(v) => fmt(v, 3)} />
            <Slider label="True slope (μ)" value={mu} onChange={setMu} min={-1} max={1} step={0.05} format={(v) => fmt(v, 2)} />
            <Slider label="Noise (σ)" value={sigma} onChange={setSigma} min={0.1} max={2} step={0.1} format={(v) => fmt(v, 1)} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-4">
            <Toggle label={`One huge slope at step ${SPIKE_AT}`} checked={spike} onChange={setSpike} />
            <Button variant="secondary" size="sm" onClick={() => setSeed((x) => x + 1)}>
              Resample noise
            </Button>
          </div>
          <Slider label="Look at step t" value={tt} onChange={setTt} min={1} max={T3} step={1} format={(v) => String(v)} />
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="mb-1 text-xs font-medium text-zinc-500">1. Slope g (grey), average m (dashed), corrected m̂ (solid); green is the true slope μ</p>
          <Plot x={[1, T3]} y={[lo, hi]} ariaLabel="Gradient samples and first moment estimates" height={210} xLabel="step t">
            {(s) => (
              <>
                <HLine s={s} y={mu} color={C.green} dash="2 3" />
                <Polyline s={s} points={pts(d.g)} color={C.faint} width={1} opacity={0.8} />
                <Polyline s={s} points={pts(d.m)} color={C.orange} width={2} dash="5 4" />
                <Polyline s={s} points={pts(d.mh)} color={C.red} width={2} />
                <VLine s={s} x={tt} color={C.ink} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-zinc-500">2. Size: √v (dashed) and corrected √v̂ (solid); green is the true typical size (root of the mean square)</p>
          <Plot x={[1, T3]} y={[0, topV]} ariaLabel="Second moment estimates" height={190} xLabel="step t">
            {(s) => (
              <>
                <HLine s={s} y={trueRms} color={C.green} dash="2 3" />
                <Polyline s={s} points={pts(d.sv)} color={C.orange} width={2} dash="5 4" />
                <Polyline s={s} points={pts(d.svh)} color={C.blue} width={2} />
                <VLine s={s} x={tt} color={C.ink} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-zinc-500">3. Step in learning rates (before the minus sign): corrected (solid), no correction (dashed)</p>
          <Plot x={[1, T3]} y={[-uMax, uMax]} ariaLabel="Effective step size with and without bias correction" height={210} xLabel="step t">
            {(s) => (
              <>
                <HLine s={s} y={0} color={C.muted} />
                <HLine s={s} y={1} color={C.faint} dash="2 3" />
                <HLine s={s} y={-1} color={C.faint} dash="2 3" />
                <Polyline s={s} points={pts(d.ur)} color={C.orange} width={2} dash="5 4" />
                <Polyline s={s} points={pts(d.uc)} color={C.red} width={2} />
                <VLine s={s} x={tt} color={C.ink} />
              </>
            )}
          </Plot>
        </div>
      </div>
      <Readouts cols={5}>
        <Readout label={`g at t=${tt}`} value={fmt(d.g[k], 3)} />
        <Readout label="m̂" value={fmt(d.mh[k], 3)} color={C.red} sub={`raw m = ${fmt(d.m[k], 3)}`} />
        <Readout label="√v̂" value={fmt(d.svh[k], 3)} color={C.blue} sub={`raw √v = ${fmt(d.sv[k], 3)}`} />
        <Readout label="Step / η (corrected)" value={fmt(d.uc[k], 3)} color={C.red} />
        <Readout label="Step / η (no correction)" value={fmt(d.ur[k], 3)} color={C.orange} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: learning-rate schedules                                    */
/* ------------------------------------------------------------------ */

type SchedId = "step" | "cosine" | "warmcos" | "onecycle";
const T4 = 100;
const SCHEDS: { id: SchedId; name: string; color: string }[] = [
  { id: "step", name: "Step decay", color: C.blue },
  { id: "cosine", name: "Cosine", color: C.orange },
  { id: "warmcos", name: "Warmup + cosine", color: C.green },
  { id: "onecycle", name: "One-cycle", color: C.violet },
];

function annealCos(a: number, b: number, p: number) {
  return b + ((a - b) / 2) * (1 + Math.cos(Math.PI * Math.min(1, Math.max(0, p))));
}

/** Learning rate as a fraction of the peak learning rate. */
function schedule(id: SchedId, t: number, gamma: number, every: number, warm: number): number {
  if (id === "step") return Math.pow(gamma, Math.floor(t / every));
  if (id === "cosine") return annealCos(1, 0, t / T4);
  if (id === "warmcos") {
    const W = Math.max(0.0001, warm * T4);
    return warm > 0 && t < W ? t / W : annealCos(1, 0, (t - W) / (T4 - W));
  }
  const init = 1 / 25;
  const fin = init / 1e4;
  const up = 0.3 * T4;
  return t < up ? annealCos(init, 1, t / up) : annealCos(1, fin, (t - up) / (T4 - up));
}

export function ScheduleLab() {
  const [sel, setSel] = useState<SchedId>("warmcos");
  const [gamma, setGamma] = useState(0.3);
  const [every, setEvery] = useState(30);
  const [warm, setWarm] = useState(0.1);
  const [epoch, setEpoch] = useState(20);

  const mean = useMemo(() => {
    let acc = 0;
    for (let t = 0; t < T4; t++) acc += schedule(sel, t + 0.5, gamma, every, warm);
    return acc / T4;
  }, [sel, gamma, every, warm]);
  const cur = schedule(sel, epoch, gamma, every, warm);
  const info = SCHEDS.find((x) => x.id === sel)!;

  return (
    <Figure
      title="Compare learning-rate schedules"
      caption="All four schedules have the same highest rate (1 on this axis) and run for 100 epochs. The one you pick is drawn thick. High parts cover ground, low parts settle."
      controls={
        <div className="space-y-3">
          <Segmented label="Schedule" options={SCHEDS.map((x) => ({ value: x.id, label: x.name }))} value={sel} onChange={setSel} />
          <ControlGrid cols={3}>
            <Slider label="Step decay: factor γ" value={gamma} onChange={setGamma} min={0.1} max={0.9} step={0.05} format={(v) => fmt(v, 2)} disabled={sel !== "step"} />
            <Slider label="Step decay: every N epochs" value={every} onChange={setEvery} min={10} max={50} step={5} format={(v) => String(v)} disabled={sel !== "step"} />
            <Slider label="Warmup fraction" value={warm} onChange={setWarm} min={0} max={0.3} step={0.01} format={(v) => `${Math.round(v * 100)}%`} disabled={sel !== "warmcos"} hint={sel === "onecycle" ? "One-cycle uses a fixed 30% ramp." : undefined} />
          </ControlGrid>
          <Slider label="Epoch" value={epoch} onChange={setEpoch} min={0} max={T4} step={1} format={(v) => String(v)} />
        </div>
      }
    >
      <Plot x={[0, T4]} y={[0, 1.1]} ariaLabel="Learning rate schedules over 100 epochs" height={300} xLabel="epoch" yLabel="η / η_max">
        {(s) => (
          <>
            {SCHEDS.filter((x) => x.id !== sel).map((x) => (
              <FnPath key={x.id} s={s} f={(t) => schedule(x.id, t, gamma, every, warm)} from={0} to={T4} color={x.color} width={1.5} dash="4 4" />
            ))}
            <FnPath s={s} f={(t) => schedule(sel, t, gamma, every, warm)} from={0} to={T4} color={info.color} width={3.5} />
            <VLine s={s} x={epoch} color={C.ink} />
            <Dot s={s} x={epoch} y={cur} r={6} color={info.color} />
          </>
        )}
      </Plot>
      <Legend items={SCHEDS.map((x) => ({ label: x.name, color: x.color, dash: x.id !== sel }))} />
      <Readouts cols={3}>
        <Readout label="Epoch" value={String(epoch)} />
        <Readout label="η / η_max now" value={fmt(cur, 4)} color={info.color} />
        <Readout label="Mean η over the run" value={fmt(mean, 3)} sub="higher = bigger steps overall" />
      </Readouts>
    </Figure>
  );
}
