"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts, Narration } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Arrow, Dot, HLine, Label, ParamPath, Plot, Polyline, Rect } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32, randn } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* Deep MLP simulation: width 64, batch 32, seeded                      */
/* ------------------------------------------------------------------ */

const N = 64;
const B = 32;
const MAXL = 10;
const BINS = 25;

type Init = "small" | "large" | "xavier" | "he";
type Act = "tanh" | "relu" | "sigmoid";

const SIGMA: Record<Init, number> = {
  small: 0.02,
  large: 0.5,
  xavier: Math.sqrt(2 / (N + N)),
  he: Math.sqrt(2 / N),
};

function gauss(n: number, seed: number): Float64Array {
  const r = mulberry32(seed);
  const a = new Float64Array(n);
  for (let i = 0; i < n; i++) a[i] = randn(r);
  return a;
}

const X0 = gauss(B * N, 11);
const WZ = Array.from({ length: MAXL }, (_, l) => gauss(N * N, 100 + l));
const GOUT = gauss(B * N, 7);

const sig = (z: number) => 1 / (1 + Math.exp(-z));
const ACT: Record<Act, { f: (z: number) => number; d: (z: number) => number; lo: number; hi: number }> = {
  tanh: { f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2, lo: -1, hi: 1 },
  relu: { f: (z) => (z > 0 ? z : 0), d: (z) => (z > 0 ? 1 : 0), lo: 0, hi: 4 },
  sigmoid: { f: sig, d: (z) => sig(z) * (1 - sig(z)), lo: 0, hi: 1 },
};

function stdOf(a: Float64Array): number {
  let m = 0;
  for (let i = 0; i < a.length; i++) m += a[i];
  m /= a.length;
  let v = 0;
  for (let i = 0; i < a.length; i++) v += (a[i] - m) ** 2;
  return Math.sqrt(v / a.length);
}

function histOf(a: Float64Array, lo: number, hi: number): number[] {
  const counts = new Array<number>(BINS).fill(0);
  for (let i = 0; i < a.length; i++) {
    const t = (a[i] - lo) / (hi - lo);
    const k = Math.min(BINS - 1, Math.max(0, Math.floor(t * BINS)));
    counts[k] += 1;
  }
  const mx = Math.max(...counts);
  return counts.map((c) => c / mx);
}

type Sim = { fstd: number[]; gstd: number[]; hists: number[][]; sat: number };

function simulate(depth: number, init: Init, act: Act, residual: boolean): Sim {
  const s = SIGMA[init];
  const { f, d, lo, hi } = ACT[act];
  const as: Float64Array[] = [X0];
  const zs: Float64Array[] = [];
  for (let l = 0; l < depth; l++) {
    const a = as[l];
    const W = WZ[l];
    const z = new Float64Array(B * N);
    const out = new Float64Array(B * N);
    for (let b = 0; b < B; b++) {
      for (let j = 0; j < N; j++) {
        let acc = 0;
        for (let i = 0; i < N; i++) acc += a[b * N + i] * W[j * N + i];
        z[b * N + j] = acc * s;
      }
    }
    for (let k = 0; k < B * N; k++) out[k] = f(z[k]) + (residual ? a[k] : 0);
    zs.push(z);
    as.push(out);
  }
  const gs: Float64Array[] = new Array<Float64Array>(depth + 1);
  gs[depth] = GOUT;
  for (let l = depth - 1; l >= 0; l--) {
    const g = gs[l + 1];
    const z = zs[l];
    const W = WZ[l];
    const gp = new Float64Array(B * N);
    for (let b = 0; b < B; b++) {
      for (let j = 0; j < N; j++) {
        const dz = g[b * N + j] * d(z[b * N + j]) * s;
        for (let i = 0; i < N; i++) gp[b * N + i] += W[j * N + i] * dz;
      }
    }
    if (residual) for (let k = 0; k < B * N; k++) gp[k] += g[k];
    gs[l] = gp;
  }
  const last = as[depth];
  let satN = 0;
  for (let k = 0; k < last.length; k++) {
    if (act === "tanh" && Math.abs(last[k]) > 0.95) satN++;
    if (act === "sigmoid" && (last[k] < 0.05 || last[k] > 0.95)) satN++;
  }
  return {
    fstd: as.map(stdOf),
    gstd: gs.map(stdOf),
    hists: as.map((a) => histOf(a, lo, hi)),
    sat: satN / last.length,
  };
}

const INIT_OPTS = [
  { value: "small", label: "Too small" },
  { value: "large", label: "Too large" },
  { value: "xavier", label: "Xavier" },
  { value: "he", label: "He" },
];
const ACT_OPTS = [
  { value: "tanh", label: "tanh" },
  { value: "relu", label: "ReLU" },
  { value: "sigmoid", label: "sigmoid" },
];

const LOG_LO = -9;
const LOG_HI = 7;
const logClamp = (v: number) => Math.min(LOG_HI, Math.max(LOG_LO, Math.log10(Math.max(v, 1e-30))));
const LOG_TICKS = [-8, -6, -4, -2, 0, 2, 4, 6];

function MiniHist({ h, label, sd }: { h: number[]; label: string; sd: number }) {
  const w = 100 / BINS;
  return (
    <div className="rounded-md border border-[var(--line,rgba(128,128,128,0.25))] p-1">
      <svg viewBox="0 0 100 44" className="block w-full" role="img" aria-label={`${label} histogram`}>
        {h.map((v, k) => (
          <rect key={k} x={k * w + 0.4} y={40 - v * 38} width={w - 0.8} height={Math.max(0.01, v * 38)} fill={C.blue} />
        ))}
        <line x1={0} y1={40} x2={100} y2={40} stroke={C.muted} strokeWidth={0.5} />
      </svg>
      <div className="text-center text-[10px] leading-tight text-[var(--muted,#888)]">
        {label} · σ={sd < 0.001 || sd > 999 ? sd.toExponential(1) : fmt(sd, 3)}
      </div>
    </div>
  );
}

function SimControls(props: {
  init: Init;
  setInit: (v: Init) => void;
  act: Act;
  setAct: (v: Act) => void;
  depth: number;
  setDepth: (v: number) => void;
}) {
  return (
    <ControlGrid cols={2}>
      <Segmented label="Starting weights" options={INIT_OPTS} value={props.init} onChange={(v) => props.setInit(v as Init)} />
      <Segmented label="Activation" options={ACT_OPTS} value={props.act} onChange={(v) => props.setAct(v as Act)} />
      <Slider label="Depth (layers)" value={props.depth} onChange={props.setDepth} min={1} max={MAXL} step={1} format={(v) => String(v)} />
    </ControlGrid>
  );
}

function verdictColor(kind: "ok" | "bad" | "warn") {
  return kind === "ok" ? C.green : kind === "warn" ? C.orange : C.red;
}

export function ForwardSignal() {
  const [init, setInit] = useState<Init>("small");
  const [act, setAct] = useState<Act>("tanh");
  const [depth, setDepth] = useState(8);
  const sim = useMemo(() => simulate(depth, init, act, false), [depth, init, act]);
  const ratio = sim.fstd[depth] / sim.fstd[0];
  let verdict = "Healthy: spread stays usable";
  let kind: "ok" | "bad" | "warn" = "ok";
  if (ratio < 0.05) {
    verdict = "Fading: the values die away";
    kind = "bad";
  } else if (sim.sat > 0.5) {
    verdict = "Stuck: values pinned at the flat ends";
    kind = "bad";
  } else if (ratio > 20) {
    verdict = "Exploding: values blow up";
    kind = "bad";
  } else if (ratio < 0.3 || ratio > 3) {
    verdict = "Drifting: not steady yet";
    kind = "warn";
  }
  const pts: [number, number][] = sim.fstd.map((v, l) => [l, logClamp(v)]);
  const shown = [0, ...Array.from({ length: depth }, (_, i) => i + 1)];
  return (
    <Figure
      title="Forward trip: do the values survive many layers?"
      caption="32 random inputs go through a network with 64 units per layer and biases of 0. Each small chart shows how one layer's values are spread (σ is the std). The line chart follows that spread; each step on its axis is 10 times bigger or smaller."
      controls={<SimControls init={init} setInit={setInit} act={act} setAct={setAct} depth={depth} setDepth={setDepth} />}
    >
      <Readouts cols={3}>
        <Readout label="Weight size (std)" value={fmt(SIGMA[init], 3)} sub={init === "xavier" ? "sqrt(2/(n_in+n_out))" : init === "he" ? "sqrt(2/n_in)" : "fixed"} />
        <Readout label="Spread: last ÷ input" value={ratio < 0.001 || ratio > 999 ? ratio.toExponential(1) : fmt(ratio, 3)} />
        <Readout label="Verdict" value={verdict} color={verdictColor(kind)} />
      </Readouts>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {shown.map((l) => (
          <MiniHist key={l} h={sim.hists[l]} label={l === 0 ? "input" : `layer ${l}`} sd={sim.fstd[l]} />
        ))}
      </div>
      <Plot
        x={[0, MAXL]}
        y={[LOG_LO, LOG_HI]}
        ariaLabel="Spread of the values at each layer, on a log scale"
        xLabel="layer"
        yLabel="spread (std) of values"
        yTicks={LOG_TICKS}
        xTicks={[0, 2, 4, 6, 8, 10]}
        formatY={(v) => `1e${v}`}
        grid
        height={260}
      >
        {(s) => (
          <>
            <HLine s={s} y={0} color={C.faint} dash="4 4" />
            <Polyline s={s} points={pts} color={C.blue} />
            {pts.map(([x, y]) => (
              <Dot key={x} s={s} x={x} y={y} color={C.blue} title={`layer ${x}`} />
            ))}
          </>
        )}
      </Plot>
    </Figure>
  );
}

export function BackwardGradient() {
  const [init, setInit] = useState<Init>("small");
  const [act, setAct] = useState<Act>("tanh");
  const [depth, setDepth] = useState(8);
  const [residual, setResidual] = useState(false);
  const sim = useMemo(() => simulate(depth, init, act, residual), [depth, init, act, residual]);
  const ratio = sim.gstd[0] / sim.gstd[depth];
  let verdict = "Healthy: gradient reaches layer 0";
  let kind: "ok" | "bad" | "warn" = "ok";
  if (ratio < 0.05) {
    verdict = "Vanishing: early layers barely learn";
    kind = "bad";
  } else if (ratio > 20) {
    verdict = "Exploding: updates will be huge";
    kind = "bad";
  } else if (ratio < 0.3 || ratio > 3) {
    verdict = "Drifting: not steady yet";
    kind = "warn";
  }
  const pts: [number, number][] = sim.gstd.map((v, l) => [l, logClamp(v)]);
  return (
    <Figure
      title="Backward trip: does the gradient reach the first layer?"
      caption="The same kind of network. A random gradient of size about 1 is sent back from the output. The line shows the size (std) of the gradient at each layer; layer 0 is the input side. Turn on the side road to see why very deep residual networks (ResNets) can train."
      controls={
        <>
          <SimControls init={init} setInit={setInit} act={act} setAct={setAct} depth={depth} setDepth={setDepth} />
          <Toggle label="Side road (residual): a = a_prev + f(W a_prev)" checked={residual} onChange={setResidual} />
        </>
      }
    >
      <Readouts cols={3}>
        <Readout label="Gradient size at output" value={fmt(sim.gstd[depth], 3)} />
        <Readout label="Gradient size at layer 0" value={sim.gstd[0] < 0.001 || sim.gstd[0] > 999 ? sim.gstd[0].toExponential(1) : fmt(sim.gstd[0], 3)} />
        <Readout label="Verdict" value={verdict} color={verdictColor(kind)} />
      </Readouts>
      <Plot
        x={[0, MAXL]}
        y={[LOG_LO, LOG_HI]}
        ariaLabel="Size of the gradient at each layer, on a log scale"
        xLabel="layer (0 = input side, right = output side)"
        yLabel="size (std) of gradient"
        yTicks={LOG_TICKS}
        xTicks={[0, 2, 4, 6, 8, 10]}
        formatY={(v) => `1e${v}`}
        grid
        height={260}
      >
        {(s) => (
          <>
            <HLine s={s} y={0} color={C.faint} dash="4 4" />
            <Polyline s={s} points={pts} color={C.red} />
            {pts.map(([x, y]) => (
              <Dot key={x} s={s} x={x} y={y} color={C.red} title={`layer ${x}`} />
            ))}
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Batch norm step-through                                              */
/* ------------------------------------------------------------------ */

const EPS = 1e-5;
const BN_BATCH: number[] = (() => {
  const r = mulberry32(7);
  return Array.from({ length: 8 }, () => randn(r, 3, 2));
})();
const BN_STREAM: { m: number; v: number }[] = (() => {
  const r = mulberry32(99);
  return Array.from({ length: 60 }, () => {
    const xs = Array.from({ length: 8 }, () => randn(r, 3, 2));
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1);
    return { m, v };
  });
})();

function runningStats(k: number) {
  let m = 0;
  let v = 1;
  for (let i = 0; i < k; i++) {
    m = 0.9 * m + 0.1 * BN_STREAM[i].m;
    v = 0.9 * v + 0.1 * BN_STREAM[i].v;
  }
  return { m, v };
}

const BN_ROWS = ["1. raw values", "2. minus average", "3. divide by std", "4. × gamma, + beta"];

export function BatchNormStep() {
  const st = useStepper(4, { interval: 1400 });
  const [mode, setMode] = useState<"train" | "eval">("train");
  const [gamma, setGamma] = useState(1);
  const [beta, setBeta] = useState(0);
  const [seen, setSeen] = useState(40);

  const n = BN_BATCH.length;
  const bm = BN_BATCH.reduce((a, b) => a + b, 0) / n;
  const bv = BN_BATCH.reduce((a, b) => a + (b - bm) ** 2, 0) / n; // biased, used in training
  const run = runningStats(seen);
  const mu = mode === "train" ? bm : run.m;
  const variance = mode === "train" ? bv : run.v;
  const rows: number[][] = useMemo(() => {
    const r1 = BN_BATCH;
    const r2 = r1.map((x) => x - mu);
    const r3 = r2.map((x) => x / Math.sqrt(variance + EPS));
    const r4 = r3.map((x) => gamma * x + beta);
    return [r1, r2, r3, r4];
  }, [mu, variance, gamma, beta]);
  const out = rows[3];
  const om = out.reduce((a, b) => a + b, 0) / n;
  const os = Math.sqrt(out.reduce((a, b) => a + (b - om) ** 2, 0) / n);
  const narr = [
    `One unit's values for a batch of ${n} examples: average ${fmt(bm, 2)}, spread ${fmt(Math.sqrt(bv), 2)}.`,
    `Subtract the ${mode === "train" ? "batch" : "saved running"} average ${fmt(mu, 2)}. In train mode the dots are now centred on 0.`,
    `Divide by sqrt(variance + eps) = ${fmt(Math.sqrt(variance + EPS), 2)}: the spread becomes about 1 (in train mode).`,
    `Multiply by gamma = ${fmt(gamma, 2)} and add beta = ${fmt(beta, 2)}: the network picks its own average and spread. gamma = old std and beta = old average give the raw values back.`,
  ];
  return (
    <Figure
      title="Batch norm, one unit at a time"
      caption="Each row is the same 8 values after one more step. In eval mode they are normalized with averages saved from earlier batches (momentum 0.1), not with their own."
      controls={
        <>
          <ControlGrid cols={2}>
            <Segmented
              label="Mode"
              options={[
                { value: "train", label: "Train (this batch)" },
                { value: "eval", label: "Eval (saved averages)" },
              ]}
              value={mode}
              onChange={(v) => setMode(v as "train" | "eval")}
            />
            <Slider label="Batches seen (for saved averages)" value={seen} onChange={setSeen} min={0} max={60} step={1} format={(v) => String(v)} disabled={mode === "train"} />
            <Slider label="gamma (scale)" value={gamma} onChange={setGamma} min={0.2} max={3} step={0.1} format={(v) => fmt(v, 1)} />
            <Slider label="beta (shift)" value={beta} onChange={setBeta} min={-3} max={3} step={0.1} format={(v) => fmt(v, 1)} />
          </ControlGrid>
          <StepControls stepper={st} />
        </>
      }
    >
      <Readouts cols={4}>
        <Readout label="Average used" value={fmt(mu, 3)} sub={mode === "train" ? "this batch" : "running"} />
        <Readout label="Variance used" value={fmt(variance, 3)} sub={mode === "train" ? "this batch (biased)" : "running (unbiased)"} />
        <Readout label="Output average" value={fmt(om, 3)} sub={`beta = ${fmt(beta, 1)}`} color={C.green} />
        <Readout label="Output std" value={fmt(os, 3)} sub={`gamma = ${fmt(gamma, 1)}`} color={C.green} />
      </Readouts>
      <Plot x={[-8, 12]} y={[-0.6, 3.6]} ariaLabel="The batch values after each batch norm step" yTicks={[]} xTicks={[-6, -3, 0, 3, 6, 9, 12]} height={260}>
        {(s) => (
          <>
            {rows.map((vals, r) =>
              r <= st.i ? (
                <g key={r} opacity={r === st.i ? 1 : 0.4}>
                  <Label s={s} x={-7.8} y={3 - r + 0.38} anchor="start" size={11} color={C.muted}>
                    {BN_ROWS[r]}
                  </Label>
                  {vals.map((v, k) => (
                    <Dot key={k} s={s} x={Math.max(-8, Math.min(12, v))} y={3 - r} r={5} color={r === st.i ? C.blue : C.muted} title={`${BN_ROWS[r]}: ${fmt(v, 2)}`} />
                  ))}
                </g>
              ) : null,
            )}
          </>
        )}
      </Plot>
      <Narration>{narr[st.i]}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Gradient clipping                                                    */
/* ------------------------------------------------------------------ */

export function GradientClipping() {
  const [g, setG] = useState<[number, number]>([4.5, 2.5]);
  const [c, setC] = useState(2);
  const [mode, setMode] = useState<"norm" | "value">("norm");
  const n = Math.hypot(g[0], g[1]);
  const scale = Math.min(1, c / Math.max(n, 1e-12));
  const clipped: [number, number] = mode === "norm" ? [g[0] * scale, g[1] * scale] : [Math.max(-c, Math.min(c, g[0])), Math.max(-c, Math.min(c, g[1]))];
  const ang = (v: [number, number]) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  const dAng = Math.abs(ang(clipped) - ang(g));
  const cn = Math.hypot(clipped[0], clipped[1]);
  return (
    <Figure
      title="Clipping a gradient"
      caption="Drag the red tip to make a very large gradient. By norm shrinks the whole arrow (same direction). By value cuts each number on its own (the direction can change)."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Method"
            options={[
              { value: "norm", label: "By norm" },
              { value: "value", label: "By value" },
            ]}
            value={mode}
            onChange={(v) => setMode(v as "norm" | "value")}
          />
          <Slider label="Limit c" value={c} onChange={setC} min={0.5} max={5} step={0.1} format={(v) => fmt(v, 1)} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Length of g" value={fmt(n, 2)} color={C.red} />
        <Readout label="Scale factor" value={mode === "norm" ? fmt(scale, 3) : "n/a"} sub={mode === "norm" ? "min(1, c / length)" : "each number alone"} />
        <Readout label="Clipped length" value={fmt(cn, 2)} color={C.green} />
        <Readout label="Direction change" value={`${fmt(dAng, 1)} deg`} color={dAng < 0.05 ? C.green : C.orange} />
      </Readouts>
      <Plot x={[-6, 6]} y={[-6, 6]} equal grid axes="origin" ariaLabel="Gradient vector and its clipped version" height={360}>
        {(s) => (
          <>
            {mode === "norm" ? (
              <ParamPath s={s} fx={(t) => c * Math.cos(t)} fy={(t) => c * Math.sin(t)} t={[0, 2 * Math.PI]} color={C.violet} />
            ) : (
              <Rect s={s} x0={-c} y0={-c} x1={c} y1={c} fill={C.violet} opacity={0.08} stroke={C.violet} />
            )}
            <Arrow s={s} to={g} color={C.red} label="g" />
            <Arrow s={s} to={clipped} color={C.green} label="clipped" />
            <DragPoint s={s} x={g[0]} y={g[1]} onChange={(x, y) => setG([x, y])} color={C.red} label="g" xRange={[-6, 6]} yRange={[-6, 6]} />
          </>
        )}
      </Plot>
    </Figure>
  );
}
