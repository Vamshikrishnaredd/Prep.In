"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Arrow, Dot, FnPath, HLine, Legend, Plot, Polyline, Rect, VLine, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { MatrixView } from "@/components/viz/matrix";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { initMLP, layoutOf, newTrainer, Phi, phi, predictMany, sci, sigmoid, softplus, trainAdam, type ActName, type Trainer } from "./_shared-a";

type P = [number, number];

// ------------------------------------------------------------------
// 1. Activation explorer: f and f' linked, saturation zones shaded
// ------------------------------------------------------------------

type Fn = "sigmoid" | "tanh" | "relu" | "leaky" | "elu" | "gelu" | "softplus";

const FN_LABEL: Record<Fn, string> = {
  sigmoid: "Sigmoid",
  tanh: "tanh",
  relu: "ReLU",
  leaky: "Leaky ReLU",
  elu: "ELU",
  gelu: "GELU",
  softplus: "Softplus",
};

function fOf(fn: Fn, x: number, a: number): number {
  switch (fn) {
    case "sigmoid":
      return sigmoid(x);
    case "tanh":
      return Math.tanh(x);
    case "relu":
      return Math.max(0, x);
    case "leaky":
      return x > 0 ? x : a * x;
    case "elu":
      return x > 0 ? x : Math.expm1(x);
    case "gelu":
      return x * Phi(x);
    default:
      return softplus(x);
  }
}

function dfOf(fn: Fn, x: number, a: number): number {
  switch (fn) {
    case "sigmoid": {
      const s = sigmoid(x);
      return s * (1 - s);
    }
    case "tanh": {
      const t = Math.tanh(x);
      return 1 - t * t;
    }
    case "relu":
      return x > 0 ? 1 : 0;
    case "leaky":
      return x > 0 ? 1 : a;
    case "elu":
      return x > 0 ? 1 : Math.exp(x);
    case "gelu":
      return Phi(x) + x * phi(x);
    default:
      return sigmoid(x);
  }
}

const FN_TEX: Record<Fn, string> = {
  sigmoid: "σ(x) = 1 / (1 + e⁻ˣ)",
  tanh: "tanh(x) = (eˣ − e⁻ˣ) / (eˣ + e⁻ˣ)",
  relu: "ReLU(x) = max(0, x)",
  leaky: "LeakyReLU(x) = x if x > 0 else αx",
  elu: "ELU(x) = x if x > 0 else eˣ − 1",
  gelu: "GELU(x) = x · Φ(x)",
  softplus: "softplus(x) = log(1 + eˣ)",
};

const FN_NOTE: Record<Fn, string> = {
  sigmoid: "An S-curve from 0 to 1, so its outputs are never negative. Its slope is at most 0.25, so each sigmoid on the way back keeps at most a quarter of the gradient.",
  tanh: "A stretched sigmoid: tanh(x) = 2σ(2x) − 1. It is centred on 0 with slope 1 there, but it goes flat at both ends like the sigmoid.",
  relu: "Slope exactly 1 for x > 0 (nothing shrinks) and exactly 0 for x < 0. Cheap and the usual default. A unit stuck at x < 0 for every input gets no gradient: a dead ReLU.",
  leaky: "Keeps a small slope α for x < 0, so a unit is never fully dead. PyTorch's default α is 0.01; it is set higher here so you can see it.",
  elu: "Smooth, with negative outputs down to −1 that pull the average output toward zero. Slower to compute on the negative side.",
  gelu: "x times Φ(x), the chance that a standard bell-curve number is below x. A smooth ReLU with a small dip below zero. Used in BERT and GPT-style models.",
  softplus: "A smooth ReLU whose slope is exactly the sigmoid. Rare in hidden layers, common when an output must be positive (such as a predicted spread).",
};

const XR: [number, number] = [-6, 6];
const ZERO_TOL = 1e-12;
const SAT = 0.05;

/** Maximal x-intervals where the derivative is ~0 (dead) or below SAT (saturated). */
function zones(fn: Fn, a: number) {
  const n = 600;
  const out: { x0: number; x1: number; kind: "dead" | "sat" }[] = [];
  let cur: { x0: number; x1: number; kind: "dead" | "sat" } | null = null;
  for (let i = 0; i <= n; i++) {
    const x = XR[0] + ((XR[1] - XR[0]) * i) / n;
    const d = Math.abs(dfOf(fn, x, a));
    const kind = d < ZERO_TOL ? "dead" : d < SAT ? "sat" : null;
    if (kind && cur && cur.kind === kind) cur.x1 = x;
    else {
      if (cur) out.push(cur);
      cur = kind ? { x0: x, x1: x, kind } : null;
    }
  }
  if (cur) out.push(cur);
  return out.filter((z) => z.x1 - z.x0 > 0.05);
}

const ALL_FNS: Fn[] = ["sigmoid", "tanh", "relu", "leaky", "elu", "gelu", "softplus"];

export function ActivationExplorer() {
  const [fn, setFn] = useState<Fn>("sigmoid");
  const [alpha, setAlpha] = useState(0.1);
  const [x, setX] = useState(1.5);
  const [all, setAll] = useState(false);

  const zs = useMemo(() => zones(fn, alpha), [fn, alpha]);
  const fx = fOf(fn, x, alpha);
  const dfx = dfOf(fn, x, alpha);
  const maxSlope = useMemo(() => {
    let m = 0;
    for (let i = 0; i <= 1200; i++) m = Math.max(m, dfOf(fn, -6 + i / 100, alpha));
    return m;
  }, [fn, alpha]);
  const pow10 = Math.pow(Math.abs(dfx), 10);
  const sat = zs.filter((z) => z.kind === "sat");
  const satText = sat.length
    ? ` Shaded: slope size below ${SAT} for x ${sat.map((z) => (z.x0 <= XR[0] + 1e-9 ? `< ${fmt(z.x1, 1)}` : z.x1 >= XR[1] - 1e-9 ? `> ${fmt(z.x0, 1)}` : `between ${fmt(z.x0, 1)} and ${fmt(z.x1, 1)}`)).join(" or ")}.`
    : "";

  const shading = (s: Scale) =>
    zs.map((z, i) => (
      <Rect key={i} s={s} x0={z.x0} x1={z.x1} y0={s.yDomain[0]} y1={s.yDomain[1]} fill={z.kind === "dead" ? C.red : C.yellow} opacity={z.kind === "dead" ? 0.1 : 0.13} />
    ));

  return (
    <Figure
      title="Try each activation and its slope"
      caption={
        <>
          Top: the activation f(x). Bottom: its slope f′(x), the number that multiplies the gradient on its way back through the unit.{" "}
          <strong>Drag the point along the curve.</strong> Yellow zones are saturated (slope smaller than {SAT}), red zones are dead (slope exactly 0).
          The last box multiplies the slope at your x by itself 10 times, like 10 layers in a row.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented size="sm" value={fn} onChange={setFn} options={ALL_FNS.map((f) => ({ value: f, label: FN_LABEL[f] }))} />
          <ControlGrid cols={2}>
            <Slider label="Input x" value={x} min={-6} max={6} step={0.05} onChange={setX} format={(v) => fmt(v, 2)} />
            {fn === "leaky" ? (
              <Slider label="Leaky slope α" value={alpha} min={0.01} max={0.3} step={0.01} onChange={setAlpha} format={(v) => fmt(v, 2)} />
            ) : (
              <div className="flex items-center">
                <Toggle label="Show the others (faint)" checked={all} onChange={setAll} />
              </div>
            )}
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Output f(x)" value={fmt(fx, 3)} color={C.blue} />
            <Readout label="Slope f′(x)" value={fmt(dfx, 3)} color={C.orange} />
            <Readout label="Steepest slope" value={fmt(maxSlope, 3)} />
            <Readout label="f′(x)¹⁰" value={sci(pow10, 2)} sub="10 slopes multiplied" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        <span className="font-mono text-[13px] font-semibold text-zinc-900">{FN_TEX[fn]}</span>. {FN_NOTE[fn]}
        {satText}
      </Narration>
      <div className="mt-3 space-y-1">
        <Plot x={XR} y={[-1.5, 4]} height={250} yLabel="f(x)" axes="origin" ariaLabel="Activation function curve">
          {(s) => (
            <>
              {shading(s)}
              {all &&
                fn !== "leaky" &&
                ALL_FNS.filter((g) => g !== fn).map((g) => <FnPath key={g} s={s} f={(v) => fOf(g, v, 0.01)} color={C.faint} width={1.25} opacity={0.7} />)}
              <FnPath s={s} f={(v) => fOf(fn, v, alpha)} color={C.blue} width={2.75} />
              <VLine s={s} x={x} color={C.muted} />
              {/* tangent line: slope f'(x) */}
              <FnPath s={s} f={(v) => fx + dfx * (v - x)} from={x - 1.2} to={x + 1.2} color={C.orange} width={1.75} dash="5 4" />
              <DragPoint s={s} x={x} y={fx} lock="y" label="Input x on the activation curve" color={C.blue} r={6} onChange={(nx) => setX(Math.round(nx * 20) / 20)} />
            </>
          )}
        </Plot>
        <Plot x={XR} y={[-0.25, 1.25]} height={180} yLabel="f′(x)" axes="origin" yTicks={[0, 0.25, 0.5, 1]} ariaLabel="Derivative of the activation function">
          {(s) => (
            <>
              {shading(s)}
              <HLine s={s} y={SAT} color={C.yellow} dash="3 3" />
              <FnPath s={s} f={(v) => dfOf(fn, v, alpha)} color={C.orange} width={2.5} />
              <VLine s={s} x={x} color={C.muted} />
              <Dot s={s} x={x} y={dfx} r={5.5} color={C.orange} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "f(x)", color: C.blue },
          { label: "f′(x) (slope)", color: C.orange },
          { label: "Tangent at x", color: C.orange, dash: true },
          { label: "Saturated", color: C.yellow, shape: "box" },
          { label: "Dead (slope 0)", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Stacking linear layers collapses to one matrix (unless you bend)
// ------------------------------------------------------------------

type M2 = [[number, number], [number, number]];
const mul = (A: M2, B: M2): M2 => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
const apply = (A: M2, p: P): P => [A[0][0] * p[0] + A[0][1] * p[1], A[1][0] * p[0] + A[1][1] * p[1]];
const relu2 = (p: P): P => [Math.max(0, p[0]), Math.max(0, p[1])];

// A grid (blue verticals, orange horizontals) plus a circle, densely sampled so bends show.
const GRID_LINES: { pts: P[]; color: string }[] = (() => {
  const out: { pts: P[]; color: string }[] = [];
  const ts = Array.from({ length: 41 }, (_, i) => -1 + i / 20);
  for (let k = -4; k <= 4; k++) {
    const c = k / 4;
    out.push({ pts: ts.map((t) => [c, t] as P), color: C.blue });
    out.push({ pts: ts.map((t) => [t, c] as P), color: C.orange });
  }
  out.push({ pts: Array.from({ length: 81 }, (_, i) => [0.6 * Math.cos((i / 80) * 2 * Math.PI), 0.6 * Math.sin((i / 80) * 2 * Math.PI)] as P), color: C.aqua });
  return out;
})();

function Shape({ s, map }: { s: Scale; map: (p: P) => P }) {
  return (
    <>
      {GRID_LINES.map((l, i) => (
        <Polyline key={i} s={s} points={l.pts.map(map)} color={l.color} width={l.color === C.aqua ? 2.25 : 1.1} opacity={l.color === C.aqua ? 1 : 0.75} />
      ))}
      <Dot s={s} x={map([1, 1])[0]} y={map([1, 1])[1]} r={4.5} color={C.ink} />
    </>
  );
}

const W1_0: M2 = [
  [1, -0.6],
  [0.5, 1],
];
const W2_0: M2 = [
  [0.8, 0.7],
  [-0.9, 0.6],
];

const PANEL = { x: [-2.4, 2.4] as [number, number], y: [-2.4, 2.4] as [number, number] };

export function LinearCollapse() {
  const [W1, setW1] = useState<M2>(W1_0);
  const [W2, setW2] = useState<M2>(W2_0);
  const [relu, setRelu] = useState(false);
  const W = mul(W2, W1);
  const layer1 = (p: P): P => (relu ? relu2(apply(W1, p)) : apply(W1, p));
  const twoLayer = (p: P): P => apply(W2, layer1(p));
  const oneMatrix = (p: P): P => apply(W, p);
  let maxDiff = 0;
  for (const l of GRID_LINES)
    for (const p of l.pts) {
      const a = twoLayer(p);
      const b = oneMatrix(p);
      maxDiff = Math.max(maxDiff, Math.hypot(a[0] - b[0], a[1] - b[1]));
    }
  const col = (M: M2, j: 0 | 1): P => [M[0][j], M[1][j]];
  const setCol = (M: M2, j: 0 | 1, v: P): M2 => {
    const r = (x: number) => Math.round(x * 20) / 20;
    return j === 0
      ? [
          [r(v[0]), M[0][1]],
          [r(v[1]), M[1][1]],
        ]
      : [
          [M[0][0], r(v[0])],
          [M[1][0], r(v[1])],
        ];
  };

  const panel = (title: string, sub: string, children: (s: Scale) => ReactNode, accent?: string) => (
    <div className="min-w-0">
      <div className="mb-1 flex items-baseline justify-between gap-2 px-1">
        <span className="text-[13px] font-semibold text-zinc-800" style={accent ? { color: accent } : undefined}>
          {title}
        </span>
        <span className="truncate font-mono text-[11px] text-zinc-500">{sub}</span>
      </div>
      <div className="rounded-xl border border-zinc-200 bg-white p-1">
        <Plot x={PANEL.x} y={PANEL.y} equal width={260} height={260} axes="origin" xTicks={[]} yTicks={[]} ariaLabel={title}>
          {children}
        </Plot>
      </div>
    </div>
  );

  return (
    <Figure
      title="Two layers with no gate are one layer"
      caption={
        <>
          A grid and a circle pass through layer 1, then layer 2. <strong>Drag the arrow tips</strong> to change the weights W₁ and W₂ (each tip shows
          one column of the grid of weights). With no activation, panel 3 (two layers) is exactly the same as panel 4 (one matrix, W₂W₁). The second
          layer added nothing new. Switch on ReLU between the layers and the grid folds. No single matrix can do that.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <Toggle label="ReLU between the layers" checked={relu} onChange={setRelu} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setW1(W1_0);
                setW2(W2_0);
              }}
            >
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 overflow-x-auto">
            <MatrixView data={W2} label="W₂" size="sm" />
            <span className="text-zinc-400">×</span>
            <MatrixView data={W1} label="W₁" size="sm" />
            <span className="text-zinc-400">=</span>
            <MatrixView data={W} label="W = W₂W₁" size="sm" cellStyle={() => ({ bg: "#eef2ff" })} />
            <Readout label="Biggest gap, 3 vs 4" value={fmt(maxDiff, 3)} color={maxDiff < 1e-9 ? C.aqua : C.red} sub={maxDiff < 1e-9 ? "same: one layer" : "different: bent"} />
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {panel("1 · Input x", "grid + circle", (s) => (
          <>
            <Shape s={s} map={(p) => p} />
            <Arrow s={s} to={[1, 0]} color={C.ink} width={2} head={8} />
            <Arrow s={s} to={[0, 1]} color={C.ink} width={2} head={8} />
          </>
        ))}
        {panel(relu ? "2 · ReLU(W₁x)" : "2 · W₁x", "drag W₁'s columns", (s) => (
          <>
            {relu && (
              <>
                <Shape s={s} map={(p) => apply(W1, p)} />
                <rect x={s.left} y={s.top} width={s.right - s.left} height={s.bottom - s.top} fill="#fff" opacity={0.78} />
              </>
            )}
            <Shape s={s} map={layer1} />
            <Arrow s={s} to={col(W1, 0)} color={C.violet} width={2.25} head={9} />
            <Arrow s={s} to={col(W1, 1)} color={C.magenta} width={2.25} head={9} />
            <DragPoint s={s} x={col(W1, 0)[0]} y={col(W1, 0)[1]} r={5} label="W1 column 1" color={C.violet} onChange={(a, b) => setW1(setCol(W1, 0, [a, b]))} />
            <DragPoint s={s} x={col(W1, 1)[0]} y={col(W1, 1)[1]} r={5} label="W1 column 2" color={C.magenta} onChange={(a, b) => setW1(setCol(W1, 1, [a, b]))} />
          </>
        ))}
        {panel(relu ? "3 · W₂ ReLU(W₁x)" : "3 · W₂(W₁x)", "drag W₂'s columns", (s) => (
          <>
            <Shape s={s} map={twoLayer} />
            <Arrow s={s} to={col(W2, 0)} color={C.violet} width={2.25} head={9} />
            <Arrow s={s} to={col(W2, 1)} color={C.magenta} width={2.25} head={9} />
            <DragPoint s={s} x={col(W2, 0)[0]} y={col(W2, 0)[1]} r={5} label="W2 column 1" color={C.violet} onChange={(a, b) => setW2(setCol(W2, 0, [a, b]))} />
            <DragPoint s={s} x={col(W2, 1)[0]} y={col(W2, 1)[1]} r={5} label="W2 column 2" color={C.magenta} onChange={(a, b) => setW2(setCol(W2, 1, [a, b]))} />
          </>
        ))}
        {panel("4 · (W₂W₁)x", "one matrix", (s) => <Shape s={s} map={oneMatrix} />, maxDiff < 1e-9 ? undefined : C.red)}
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "Vertical grid lines", color: C.blue },
          { label: "Horizontal grid lines", color: C.orange },
          { label: "Circle", color: C.aqua },
          { label: "Column 1 of the weights", color: C.violet },
          { label: "Column 2 of the weights", color: C.magenta },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Dead ReLUs: a tiny 1-16-1 regression net you can break
// ------------------------------------------------------------------

const H = 16;
const NX = 64;
const DX = Array.from({ length: NX }, (_, i) => -2.5 + (5 * (i + 0.5)) / NX);
const DY = DX.map((x) => Math.sin(2.2 * x));
const LEAK = 0.1;

type DRNet = { p: Float64Array; m: Float64Array; s: Float64Array; t: number; step: number };
// p layout: w[0..H), b[H..2H), v[2H..3H), c at 3H

function drInit(): DRNet {
  const rng = mulberry32(17);
  const p = new Float64Array(3 * H + 1);
  for (let j = 0; j < H; j++) {
    const w = randn(rng, 0, 1.2);
    const knot = -2.3 + (4.6 * (j + rng())) / H;
    p[j] = w;
    p[H + j] = -w * knot;
    p[2 * H + j] = randn(rng, 0, 0.3);
  }
  return { p, m: new Float64Array(p.length), s: new Float64Array(p.length), t: 0, step: 0 };
}

const actD = (z: number, leaky: boolean) => (z > 0 ? z : leaky ? LEAK * z : 0);
const dActD = (z: number, leaky: boolean) => (z > 0 ? 1 : leaky ? LEAK : 0);

function drForward(p: Float64Array, x: number, leaky: boolean) {
  let y = p[3 * H];
  for (let j = 0; j < H; j++) y += p[2 * H + j] * actD(p[j] * x + p[H + j], leaky);
  return y;
}

function drLossGrad(p: Float64Array, leaky: boolean) {
  const g = new Float64Array(p.length);
  let loss = 0;
  for (let i = 0; i < NX; i++) {
    const x = DX[i];
    let y = p[3 * H];
    const z = new Float64Array(H);
    for (let j = 0; j < H; j++) {
      z[j] = p[j] * x + p[H + j];
      y += p[2 * H + j] * actD(z[j], leaky);
    }
    const e = y - DY[i];
    loss += e * e;
    const d = (2 * e) / NX;
    g[3 * H] += d;
    for (let j = 0; j < H; j++) {
      g[2 * H + j] += d * actD(z[j], leaky);
      const dz = d * p[2 * H + j] * dActD(z[j], leaky);
      g[j] += dz * x;
      g[H + j] += dz;
    }
  }
  return { loss: loss / NX, g };
}

function drTrain(net: DRNet, leaky: boolean, steps: number, lr = 0.02): DRNet {
  const p = net.p.slice();
  const m = net.m.slice();
  const s = net.s.slice();
  let t = net.t;
  for (let k = 0; k < steps; k++) {
    const { g } = drLossGrad(p, leaky);
    t++;
    for (let i = 0; i < p.length; i++) {
      m[i] = 0.9 * m[i] + 0.1 * g[i];
      s[i] = 0.999 * s[i] + 0.001 * g[i] * g[i];
      p[i] -= (lr * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(s[i] / (1 - 0.999 ** t)) + 1e-8);
    }
  }
  return { p, m, s, t, step: net.step + steps };
}

/** Fraction of training inputs on which unit j is in its positive (active) regime. */
function activeFrac(p: Float64Array, j: number) {
  let k = 0;
  for (const x of DX) if (p[j] * x + p[H + j] > 0) k++;
  return k / NX;
}

export function DeadReluLab() {
  const [leaky, setLeaky] = useState(false);
  const [net, setNet] = useState<DRNet>(drInit);
  const [playing, setPlaying] = useState(false);
  const [kicked, setKicked] = useState(false);

  useAnimationFrame(playing, () => {
    const next = drTrain(net, leaky, 4);
    setNet(next);
    if (next.step >= 3000) setPlaying(false);
  });

  const { loss, g } = drLossGrad(net.p, leaky);
  const fracs = Array.from({ length: H }, (_, j) => activeFrac(net.p, j));
  const dead = fracs.filter((f) => f === 0).length;
  const gradNorm = (j: number) => Math.hypot(g[j], g[H + j], g[2 * H + j]);
  const maxG = Math.max(1e-9, ...Array.from({ length: H }, (_, j) => gradNorm(j)));

  function kick() {
    const rng = mulberry32(newSeed());
    const p = net.p.slice();
    for (let j = 0; j < H; j++) {
      if (rng() < 0.65) p[H + j] = -2.5 * Math.abs(p[j]) - 0.4 - 0.8 * rng();
    }
    setNet({ ...net, p, m: new Float64Array(p.length), s: new Float64Array(p.length), t: 0 });
    setKicked(true);
  }

  const msg = !kicked
    ? `${H - dead} of ${H} units give a non-zero output for at least one input. Train for a while (a few units may die on their own), then press “Huge update”. It pushes about two-thirds of the biases so far negative that those units are off for every input. One step that is far too big can do this.`
    : dead > 0 && !leaky
      ? `${dead} dead units. Press Train: their gradient is exactly 0 (gray bars), so Adam (the training method here) does not move them. The other units have to fit the curve alone.`
      : leaky
        ? `With Leaky ReLU, a unit that is negative for every input (amber) still passes ${LEAK} times the gradient. Its bar is not gray, its weights keep moving, and it can come back. A dead ReLU here cannot.`
        : "No dead units right now.";

  return (
    <Figure
      title="Kill some ReLUs, then try to train"
      caption={
        <>
          A network with one input and 16 hidden units learns a wave. Each card is one unit: its output over the inputs, the share of inputs where
          it is on, and the size of its gradient now. A ReLU that is negative on <em>every</em> training input outputs 0 and gets 0 gradient, so
          training cannot revive it here. Switch to Leaky ReLU and repeat.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              size="sm"
              value={leaky ? "leaky" : "relu"}
              onChange={(v) => setLeaky(v === "leaky")}
              options={[
                { value: "relu", label: "ReLU" },
                { value: "leaky", label: `Leaky ReLU (α = ${LEAK})` },
              ]}
            />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setNet(drInit());
                setPlaying(false);
                setKicked(false);
              }}
            >
              Reset
            </Button>
            <Button onClick={kick}>Huge update</Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)}>
              {playing ? "Pause" : "Train"}
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="Dead units" value={`${dead} / ${H}`} color={dead ? C.red : C.aqua} />
            <Readout label="Error (MSE)" value={fmt(loss, 4)} />
            <Readout label="Steps" value={net.step} />
          </Readouts>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Plot x={[-2.7, 2.7]} y={[-1.6, 1.6]} width={360} height={300} xLabel="x" yLabel="y" ariaLabel="Training data and the network's fit">
          {(s) => (
            <>
              {DX.map((x, i) => (
                <Dot key={i} s={s} x={x} y={DY[i]} r={3} color={C.blue} opacity={0.6} strokeWidth={0.5} />
              ))}
              <FnPath s={s} f={(x) => drForward(net.p, x, leaky)} color={C.orange} width={2.75} />
            </>
          )}
        </Plot>
        <div className="grid grid-cols-4 gap-1.5">
          {fracs.map((f, j) => {
            const isDead = f === 0 && !leaky;
            const inactive = f === 0;
            const pts = Array.from({ length: 25 }, (_, k) => {
              const x = -2.5 + (5 * k) / 24;
              return [x, actD(net.p[j] * x + net.p[H + j], leaky)] as P;
            });
            const ymax = Math.max(0.5, ...pts.map((q) => Math.abs(q[1])));
            const gn = gradNorm(j);
            return (
              <div key={j} className={`rounded-lg border px-1.5 pb-1 pt-1 transition-colors ${isDead ? "border-zinc-200 bg-zinc-100" : inactive ? "border-amber-200 bg-amber-50" : "border-zinc-200 bg-white"}`}>
                <svg viewBox="0 0 60 26" className="block h-auto w-full" aria-hidden>
                  <line x1={0} x2={60} y1={22} y2={22} stroke={C.grid} />
                  <path
                    d={pts.map((q, k) => `${k ? "L" : "M"}${((q[0] + 2.5) / 5) * 60},${22 - (q[1] / ymax) * 19}`).join("")}
                    fill="none"
                    stroke={isDead ? C.faint : C.violet}
                    strokeWidth={1.6}
                  />
                </svg>
                <div className="flex items-baseline justify-between font-mono text-[10px] leading-tight">
                  <span className={isDead ? "font-semibold text-rose-600" : "text-zinc-600"}>{isDead ? "dead" : `${Math.round(f * 100)}%`}</span>
                  <span className="text-zinc-400">#{j + 1}</span>
                </div>
                <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-zinc-200">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (gn / maxG) * 100).toFixed(2)}%`, background: gn === 0 ? C.faint : C.orange }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Data: sin(2.2x)", color: C.blue, shape: "dot" },
          { label: "Network output", color: C.orange },
          { label: "Unit output (card sparkline)", color: C.violet },
          { label: "Gradient size (card bar)", color: C.orange, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Same net, same init, different activation: what shapes can it make?
// ------------------------------------------------------------------

type Target = "wave" | "abs" | "step";
const TARGETS: Record<Target, { label: string; f: (x: number) => number }> = {
  wave: { label: "Wave", f: (x) => Math.sin(1.4 * x) },
  abs: { label: "V shape", f: (x) => Math.abs(x) - 1.2 },
  step: { label: "Step", f: (x) => (x > 0.3 ? 0.9 : -0.9) },
};
const SX = Array.from({ length: 41 }, (_, i) => -3 + (6 * i) / 40);
const SHAPE_ACTS: ActName[] = ["linear", "relu", "tanh", "gelu"];
const SHAPE_COLORS = [C.faint, C.blue, C.aqua, C.violet];

function shapeNet(act: ActName, hidden: number): Trainer {
  // Identical raw weights for every activation; knots spread across the input range.
  const net = initMLP([1, hidden, 1], act, 5, { out: "linear", scheme: "xavier" });
  const lay = layoutOf(net.sizes);
  const rng = mulberry32(99 + hidden);
  for (let j = 0; j < hidden; j++) {
    const w = (rng() < 0.5 ? -1 : 1) * (0.6 + rng());
    const knot = -2.6 + (5.2 * (j + rng())) / hidden;
    net.params[lay.wOff[0] + j] = w;
    net.params[lay.bOff[0] + j] = -w * knot;
    net.params[lay.wOff[1] + j] = randn(rng, 0, 0.4);
  }
  net.params[lay.bOff[1]] = 0;
  return newTrainer(net);
}

export function ActivationShapes() {
  const [target, setTarget] = useState<Target>("wave");
  const [hidden, setHidden] = useState(6);
  const [nets, setNets] = useState<Trainer[]>(() => SHAPE_ACTS.map((a) => shapeNet(a, 6)));
  const [playing, setPlaying] = useState(false);
  const Y = useMemo(() => SX.map(TARGETS[target].f), [target]);
  const X = useMemo(() => SX.map((x) => [x]), []);

  useAnimationFrame(playing, () => {
    const next = nets.map((tr) => trainAdam(tr, X, Y, { lr: 0.03, steps: 2 }));
    setNets(next);
    if (next[0].epoch >= 3000) setPlaying(false);
  });

  function reset(h = hidden) {
    setNets(SHAPE_ACTS.map((a) => shapeNet(a, h)));
    setPlaying(false);
  }

  const grid = useMemo(() => Array.from({ length: 241 }, (_, i) => [-3.2 + (6.4 * i) / 240]), []);
  const curves = nets.map((tr) => predictMany(tr.net, grid));
  const losses = nets.map((tr) => {
    const p = predictMany(tr.net, X);
    let l = 0;
    for (let i = 0; i < SX.length; i++) l += (p[i] - Y[i]) ** 2;
    return l / SX.length;
  });

  return (
    <Figure
      title="Same network, different activation"
      caption={
        <>
          Four networks with one hidden layer start from <strong>the same weights</strong> and learn the same points. Only the activation differs.
          Press Train and compare the shapes. ReLU draws straight pieces: each hidden unit adds one kink (bend), marked by a tick on the axis. tanh
          and GELU draw smooth curves. With no activation you only ever get a straight line. MSE is the average squared miss (lower is better), and
          an epoch is one pass over the points.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Target"
              value={target}
              onChange={(t) => {
                setTarget(t);
                reset();
              }}
              options={(Object.keys(TARGETS) as Target[]).map((t) => ({ value: t, label: TARGETS[t].label }))}
            />
            <div className="min-w-48 flex-1">
              <Slider
                label="Hidden units"
                value={hidden}
                min={2}
                max={12}
                step={1}
                onChange={(h) => {
                  setHidden(h);
                  reset(h);
                }}
                format={(v) => String(v)}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => reset()}>
              Reset
            </Button>
            <div className="flex-1" />
            <span className="self-center font-mono text-xs text-zinc-500">epoch {nets[0].epoch}</span>
            <Button variant="primary" onClick={() => setPlaying(!playing)}>
              {playing ? "Pause" : "Train"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SHAPE_ACTS.map((a, k) => {
          const lay = layoutOf(nets[k].net.sizes);
          const knots =
            a === "relu"
              ? Array.from({ length: hidden }, (_, j) => -nets[k].net.params[lay.bOff[0] + j] / nets[k].net.params[lay.wOff[0] + j]).filter((v) => v > -3.2 && v < 3.2)
              : [];
          return (
            <div key={a} className="min-w-0 rounded-xl border border-zinc-200 bg-white p-2">
              <div className="flex items-baseline justify-between px-1">
                <span className="text-[13px] font-semibold" style={{ color: k === 0 ? C.muted : SHAPE_COLORS[k] }}>
                  {a === "linear" ? "No activation" : a === "relu" ? "ReLU" : a === "tanh" ? "tanh" : "GELU"}
                </span>
                <span className="font-mono text-[11px] text-zinc-500">MSE {fmt(losses[k], 4)}</span>
              </div>
              <Plot x={[-3.2, 3.2]} y={[-1.7, 2]} width={300} height={200} xTicks={[-3, 0, 3]} yTicks={[-1, 0, 1]} ariaLabel={`Fit of a network with ${a} activation`}>
                {(s) => (
                  <>
                    {knots.map((kx, i) => (
                      <line key={i} x1={s.x(kx)} x2={s.x(kx)} y1={s.bottom} y2={s.bottom - 9} stroke={C.blue} strokeWidth={2} />
                    ))}
                    {SX.map((x, i) => (
                      <Dot key={i} s={s} x={x} y={Y[i]} r={2.6} color={C.ink} opacity={0.35} strokeWidth={0} />
                    ))}
                    <Polyline s={s} points={grid.map((g, i) => [g[0], curves[k][i]] as P)} color={k === 0 ? C.muted : SHAPE_COLORS[k]} width={2.5} />
                  </>
                )}
              </Plot>
            </div>
          );
        })}
      </div>
    </Figure>
  );
}
