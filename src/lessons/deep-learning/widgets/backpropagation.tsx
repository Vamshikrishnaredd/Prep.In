"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { HLine, Label, Legend, Plot, Polyline, VLine, Dot } from "@/components/viz/plot";
import { Heatmap } from "@/components/viz/matrix";
import { C, diverging } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32, randn } from "@/lib/rng";
import { clamp, sigmoid } from "@/lib/stats";

/* ------------------------------------------------------------------ */
/* Shared tiny neuron:  p = w·x,  z = p + b,  a = σ(z),  e = a − y,  L = e·e */
/* ------------------------------------------------------------------ */

type Bug = "none" | "fanout" | "sigma";

function neuron(x: number, w: number, b: number, y: number, bug: Bug = "none") {
  const p = w * x;
  const z = p + b;
  const a = sigmoid(z);
  const e = a - y;
  const L = e * e;
  const d = a * (1 - a);
  const gL = 1;
  const ge = bug === "fanout" ? e * gL : e * gL + e * gL;
  const ga = ge;
  const gy = -ge;
  const gz = bug === "sigma" ? ga : ga * d;
  const gp = gz;
  const gb = gz;
  const gw = gp * x;
  const gx = gp * w;
  return {
    vals: { x, w, b, y, p, z, a, e, L },
    grads: { x: gx, w: gw, b: gb, y: gy, p: gp, z: gz, a: ga, e: ge, L: gL },
    d,
  };
}

function neuronLoss(x: number, w: number, b: number, y: number): number {
  const e = sigmoid(w * x + b) - y;
  return e * e;
}

/* ------------------------------------------------------------------ */
/* 1. Computational graph stepper                                      */
/* ------------------------------------------------------------------ */

type NodeId = "x" | "w" | "b" | "y" | "p" | "z" | "a" | "e" | "L";

const POS: Record<NodeId, [number, number]> = {
  x: [55, 60],
  w: [55, 150],
  p: [185, 105],
  b: [185, 235],
  z: [315, 150],
  a: [445, 150],
  y: [445, 245],
  e: [575, 150],
  L: [705, 150],
};
const LABEL: Record<NodeId, string> = {
  x: "x (input)",
  w: "w (weight)",
  b: "b (bias)",
  y: "y (target)",
  p: "p = w·x",
  z: "z = p + b",
  a: "a = σ(z)",
  e: "e = a − y",
  L: "L = e · e",
};
const FWD: NodeId[] = ["p", "z", "a", "e", "L"];
const BACK: NodeId[] = ["L", "e", "a", "y", "z", "b", "p", "w", "x"];
const NODE_W = 82;
const NODE_H = 56;

type Edge = { from: NodeId; to: NodeId; local: number; off: number };

function GNode({ id, value, grad, showValue, showGrad, active }: { id: NodeId; value: number; grad: number; showValue: boolean; showGrad: boolean; active: boolean }) {
  const [cx, cy] = POS[id];
  return (
    <g>
      <rect
        x={cx - NODE_W / 2}
        y={cy - NODE_H / 2}
        width={NODE_W}
        height={NODE_H}
        rx={10}
        fill={active ? "#eef2ff" : "#ffffff"}
        stroke={active ? C.violet : "#a1a1aa"}
        strokeWidth={active ? 2.5 : 1.2}
      />
      <text x={cx} y={cy - 15} textAnchor="middle" fontSize={10.5} fill="#52525b">
        {LABEL[id]}
      </text>
      <text x={cx} y={cy + 2} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={C.blue} fontFamily="monospace">
        {showValue ? fmt(value, 3) : "·"}
      </text>
      <text x={cx} y={cy + 19} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={C.red} fontFamily="monospace">
        {showGrad ? `∇ ${fmt(grad, 3)}` : ""}
      </text>
    </g>
  );
}

export function GraphStepper() {
  const [x, setX] = useState(1.5);
  const [w, setW] = useState(0.8);
  const [b, setB] = useState(-0.4);
  const [y, setY] = useState(1);
  const st = useStepper(15, { interval: 1100 });

  const g = useMemo(() => neuron(x, w, b, y), [x, w, b, y]);
  const edges: Edge[] = useMemo(
    () => [
      { from: "x", to: "p", local: w, off: 0 },
      { from: "w", to: "p", local: x, off: 0 },
      { from: "p", to: "z", local: 1, off: 0 },
      { from: "b", to: "z", local: 1, off: 0 },
      { from: "z", to: "a", local: g.d, off: 0 },
      { from: "a", to: "e", local: 1, off: 0 },
      { from: "y", to: "e", local: -1, off: 0 },
      { from: "e", to: "L", local: g.vals.e, off: -9 },
      { from: "e", to: "L", local: g.vals.e, off: 9 },
    ],
    [w, x, g],
  );

  const fwdDone = Math.min(st.i, 5);
  const backCount = Math.max(0, st.i - 5);
  const doneBack = BACK.slice(0, backCount);
  const current: NodeId | null = st.i >= 1 && st.i <= 5 ? FWD[st.i - 1] : st.i >= 6 ? BACK[st.i - 6] : null;
  const known = (id: NodeId) => (["x", "w", "b", "y"].includes(id) ? true : FWD.indexOf(id) < fwdDone);

  const v = g.vals;
  const gr = g.grads;
  let text: string;
  if (st.i === 0) {
    text = "Four leaves are set (drag the sliders). Press Next to run the forward pass: each node computes its value from its inputs.";
  } else if (st.i <= 5) {
    const n = FWD[st.i - 1];
    text =
      n === "p"
        ? `p = w·x = ${fmt(w, 2)} × ${fmt(x, 2)} = ${fmt(v.p, 3)}`
        : n === "z"
          ? `z = p + b = ${fmt(v.p, 3)} + ${fmt(b, 2)} = ${fmt(v.z, 3)}`
          : n === "a"
            ? `a = σ(z) = 1 / (1 + e^−${fmt(v.z, 3)}) = ${fmt(v.a, 3)}`
            : n === "e"
              ? `e = a − y = ${fmt(v.a, 3)} − ${fmt(y, 2)} = ${fmt(v.e, 3)}`
              : `L = e · e = ${fmt(v.e, 3)}² = ${fmt(v.L, 4)}. Forward pass done; every intermediate value is now cached for the backward pass.`;
  } else {
    const n = BACK[st.i - 6];
    switch (n) {
      case "L":
        text = "Backward pass starts at the output with the seed ∂L/∂L = 1.";
        break;
      case "e":
        text = `e feeds L along two edges (L = e·e), each with local derivative e = ${fmt(v.e, 3)}. Fan-out: the contributions add, ∂L/∂e = 1·e + 1·e = ${fmt(gr.e, 3)} (this is just d(e²)/de = 2e).`;
        break;
      case "a":
        text = `Local derivative of e = a − y w.r.t. a is 1. ∂L/∂a = ${fmt(gr.e, 3)} × 1 = ${fmt(gr.a, 3)}.`;
        break;
      case "y":
        text = `Local derivative w.r.t. y is −1. ∂L/∂y = ${fmt(gr.e, 3)} × (−1) = ${fmt(gr.y, 3)}. The target is data, so nobody uses this gradient.`;
        break;
      case "z":
        text = `Local derivative is σ′(z) = a(1 − a) = ${fmt(v.a, 3)} × ${fmt(1 - v.a, 3)} = ${fmt(g.d, 4)}. ∂L/∂z = ${fmt(gr.a, 3)} × ${fmt(g.d, 4)} = ${fmt(gr.z, 4)}. Sigmoid shrinks the signal by at most 4×.`;
        break;
      case "b":
        text = `An addition node copies the upstream gradient (local derivative 1). ∂L/∂b = ${fmt(gr.z, 4)}.`;
        break;
      case "p":
        text = `Same for p: ∂L/∂p = ${fmt(gr.z, 4)} × 1 = ${fmt(gr.p, 4)}.`;
        break;
      case "w":
        text = `A multiply node swaps: the local derivative w.r.t. w is the other input, x = ${fmt(x, 2)}. ∂L/∂w = ${fmt(gr.p, 4)} × ${fmt(x, 2)} = ${fmt(gr.w, 4)}. This is the number SGD uses to update w.`;
        break;
      default:
        text = `Local derivative w.r.t. x is w = ${fmt(w, 2)}. ∂L/∂x = ${fmt(gr.p, 4)} × ${fmt(w, 2)} = ${fmt(gr.x, 4)}. Backward pass complete in one sweep.`;
    }
  }

  const gradShown = (id: NodeId) => doneBack.includes(id);

  return (
    <Figure
      title="Computational graph: forward, then backward"
      caption="Blue is the value on each node, red ∇ is ∂L/∂node, orange on an edge is the local derivative. Each ∇ = (upstream ∇) × (local derivative), summed over outgoing edges."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={4}>
            <Slider label="x" value={x} onChange={setX} min={-2} max={2} step={0.1} format={(n) => fmt(n, 1)} />
            <Slider label="w" value={w} onChange={setW} min={-2} max={2} step={0.1} format={(n) => fmt(n, 1)} />
            <Slider label="b" value={b} onChange={setB} min={-2} max={2} step={0.1} format={(n) => fmt(n, 1)} />
            <Slider label="y (target)" value={y} onChange={setY} min={0} max={1} step={0.05} format={(n) => fmt(n, 2)} />
          </ControlGrid>
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 760 290" className="min-w-[640px] w-full" role="img" aria-label="Computational graph of a sigmoid neuron with squared error">
          {edges.map((e, k) => {
            const [fx, fy] = POS[e.from];
            const [tx, ty] = POS[e.to];
            const x1 = fx + NODE_W / 2;
            const x2 = tx - NODE_W / 2;
            const y1 = fy + e.off * 0.6;
            const y2 = ty + e.off;
            const done = doneBack.includes(e.from);
            const isCur = current === e.from && st.i >= 6;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            return (
              <g key={`${e.from}-${e.to}-${k}`}>
                <path
                  d={`M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={isCur ? C.red : done ? C.orange : "#d4d4d8"}
                  strokeWidth={isCur ? 3 : 1.8}
                />
                <polygon points={`${x2},${y2} ${x2 - 7},${y2 - 4} ${x2 - 7},${y2 + 4}`} fill={isCur ? C.red : done ? C.orange : "#d4d4d8"} />
                {done && (
                  <g>
                    <rect x={mx - 20} y={my - (e.off === 0 && e.from !== "b" ? 17 : 10) - 7} width={40} height={14} rx={4} fill="#fff7ed" stroke={C.orange} strokeWidth={0.8} />
                    <text x={mx} y={my - (e.off === 0 && e.from !== "b" ? 17 : 10) + 3.5} textAnchor="middle" fontSize={10} fill="#9a3412" fontFamily="monospace">
                      {fmt(e.local, 2)}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {(Object.keys(POS) as NodeId[]).map((id) => (
            <GNode key={id} id={id} value={v[id]} grad={gr[id]} showValue={known(id)} showGrad={gradShown(id)} active={current === id} />
          ))}
          <text x={10} y={282} fontSize={11} fill="#71717a">
            phase: {st.i === 0 ? "leaves set" : st.i <= 5 ? "forward pass" : st.i < 15 ? "backward pass" : "done"}
          </text>
        </svg>
      </div>
      <Narration>{text}</Narration>
      <Readouts cols={4}>
        <Readout label="a = σ(z)" value={fwdDone >= 3 ? fmt(v.a, 4) : "—"} color={C.blue} />
        <Readout label="L" value={fwdDone >= 5 ? fmt(v.L, 4) : "—"} color={C.blue} />
        <Readout label="∂L/∂w" value={doneBack.includes("w") ? fmt(gr.w, 4) : "—"} color={C.red} />
        <Readout label="∂L/∂b" value={doneBack.includes("b") ? fmt(gr.b, 4) : "—"} color={C.red} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Gradient check                                                   */
/* ------------------------------------------------------------------ */

type Param = "w" | "b" | "x";
const GC = { x: 1.5, w: 0.8, b: -0.4, y: 1 };

function lossAt(param: Param, v: number): number {
  const p = { ...GC, [param]: v };
  return neuronLoss(p.x, p.w, p.b, p.y);
}

function numGrad(param: Param, h: number, central: boolean): number {
  const v = GC[param];
  return central ? (lossAt(param, v + h) - lossAt(param, v - h)) / (2 * h) : (lossAt(param, v + h) - lossAt(param, v)) / h;
}

function relErr(a: number, n: number): number {
  return Math.abs(a - n) / Math.max(Math.abs(a), Math.abs(n), 1e-12);
}

const log10 = (v: number) => Math.log10(Math.max(v, 1e-16));

export function GradientCheck() {
  const [param, setParam] = useState<Param>("w");
  const [bug, setBug] = useState<Bug>("none");
  const [central, setCentral] = useState<"central" | "forward">("central");
  const [logH, setLogH] = useState(-5);

  const analytic = neuron(GC.x, GC.w, GC.b, GC.y, bug).grads[param];
  const h = Math.pow(10, logH);
  const numeric = numGrad(param, h, central === "central");
  const rel = relErr(analytic, numeric);

  const curves = useMemo(() => {
    const a = neuron(GC.x, GC.w, GC.b, GC.y, bug).grads[param];
    const fwd: [number, number][] = [];
    const cen: [number, number][] = [];
    for (let k = -12; k <= -1.0001; k += 0.25) {
      const hh = Math.pow(10, k);
      fwd.push([k, log10(relErr(a, numGrad(param, hh, false)))]);
      cen.push([k, log10(relErr(a, numGrad(param, hh, true)))]);
    }
    return { fwd, cen };
  }, [param, bug]);

  const verdict = rel < 1e-6 ? "PASS" : rel < 1e-3 ? "suspicious" : "BUG";
  const vColor = rel < 1e-6 ? C.green : rel < 1e-3 ? C.yellow : C.red;

  return (
    <Figure
      title="Gradient check: backprop vs finite differences"
      caption={`Fixed point x = ${GC.x}, w = ${GC.w}, b = ${GC.b}, y = ${GC.y}. Shrink h and watch truncation error fall, then round-off error take over. Inject a classic backprop bug and see the relative error jump to order 1.`}
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Parameter" value={param} onChange={(p) => setParam(p as Param)} options={[{ value: "w", label: "w" }, { value: "b", label: "b" }, { value: "x", label: "x" }]} />
          <Segmented
            label="Backprop code"
            value={bug}
            onChange={(p) => setBug(p as Bug)}
            options={[
              { value: "none", label: "correct" },
              { value: "fanout", label: "forgot fan-out sum" },
              { value: "sigma", label: "forgot σ′(z)" },
            ]}
          />
          <Segmented label="Finite difference" value={central} onChange={(p) => setCentral(p as "central" | "forward")} options={[{ value: "central", label: "central (f(θ+h)−f(θ−h))/2h" }, { value: "forward", label: "forward (f(θ+h)−f(θ))/h" }]} />
          <Slider label="step size h" value={logH} onChange={setLogH} min={-12} max={-1} step={0.25} format={(n) => `1e${fmt(n, 2, true)}`} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label={`backprop ∂L/∂${param}`} value={fmt(analytic, 8)} color={C.red} />
        <Readout label="finite difference" value={fmt(numeric, 8)} color={C.blue} />
        <Readout label="relative error" value={rel.toExponential(2)} sub="|a−n| / max(|a|,|n|)" />
        <Readout label="verdict" value={verdict} color={vColor} sub="< 1e-6 pass, > 1e-3 bug" />
      </Readouts>
      <Plot x={[-12, -1]} y={[-16.5, 1]} ariaLabel="Log relative error between backprop and finite-difference gradient versus step size" xLabel="log10 h" yLabel="log10 relative error" grid>
        {(s) => (
          <>
            <HLine s={s} y={-6} color={C.green} dash="4 4" />
            <Label s={s} x={-11.8} y={-5.4} anchor="start" color={C.green} size={11}>
              pass threshold 1e-6
            </Label>
            <Polyline s={s} points={curves.fwd} color={C.orange} />
            <Polyline s={s} points={curves.cen} color={C.blue} />
            <VLine s={s} x={logH} color={C.violet} dash="5 4" />
            <Dot s={s} x={logH} y={log10(rel)} r={5.5} color={vColor} title={`relative error ${rel.toExponential(2)}`} />
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "forward difference (error ~ h, then round-off ~ 1e-16/h)", color: C.orange },
          { label: "central difference (error ~ h², best near h ≈ 1e-5)", color: C.blue },
          { label: "current h", color: C.violet, dash: true },
        ]}
      />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Two-layer network backward pass                                  */
/* ------------------------------------------------------------------ */

type ActKey = "tanh" | "sigmoid" | "relu";
const ACTS: Record<ActKey, { f: (z: number) => number; d: (z: number, a: number) => number; name: string }> = {
  tanh: { f: Math.tanh, d: (_z, a) => 1 - a * a, name: "tanh" },
  sigmoid: { f: sigmoid, d: (_z, a) => a * (1 - a), name: "σ" },
  relu: { f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0), name: "ReLU" },
};

type Net = { W1: number[][]; b1: number[]; W2: number[][]; b2: number[] };
const NI = 3;
const NH = 4;
const NO = 2;

function makeNet(seed: number): Net {
  const rng = mulberry32(seed);
  const W1 = Array.from({ length: NH }, () => Array.from({ length: NI }, () => randn(rng, 0, 0.9)));
  const W2 = Array.from({ length: NO }, () => Array.from({ length: NH }, () => randn(rng, 0, 0.9)));
  return { W1, b1: Array.from({ length: NH }, () => randn(rng, 0, 0.2)), W2, b2: Array.from({ length: NO }, () => randn(rng, 0, 0.2)) };
}

function netForward(net: Net, x: number[], act: ActKey) {
  const A = ACTS[act];
  const z1 = net.W1.map((row, i) => row.reduce((s, wij, j) => s + wij * x[j], net.b1[i]));
  const a1 = z1.map(A.f);
  const z2 = net.W2.map((row, i) => row.reduce((s, wij, j) => s + wij * a1[j], net.b2[i]));
  const m = Math.max(...z2);
  const ex = z2.map((v) => Math.exp(v - m));
  const sum = ex.reduce((s, v) => s + v, 0);
  const p = ex.map((v) => v / sum);
  return { z1, a1, z2, p };
}

function netLoss(net: Net, x: number[], t: number, act: ActKey): number {
  return -Math.log(Math.max(netForward(net, x, act).p[t], 1e-300));
}

function netBackward(net: Net, x: number[], t: number, act: ActKey) {
  const A = ACTS[act];
  const f = netForward(net, x, act);
  const d2 = f.p.map((v, i) => v - (i === t ? 1 : 0));
  const dW2 = d2.map((di) => f.a1.map((aj) => di * aj));
  const back = Array.from({ length: NH }, (_, j) => net.W2.reduce((s, row, i) => s + row[j] * d2[i], 0));
  const dphi = f.z1.map((z, j) => A.d(z, f.a1[j]));
  const d1 = back.map((v, j) => v * dphi[j]);
  const dW1 = d1.map((di) => x.map((xj) => di * xj));
  return { ...f, d2, dW2, back, dphi, d1, dW1, loss: -Math.log(f.p[t]) };
}

function maxGradCheckError(net: Net, x: number[], t: number, act: ActKey, bw: ReturnType<typeof netBackward>): number {
  const n2: Net = { W1: net.W1.map((r) => [...r]), b1: [...net.b1], W2: net.W2.map((r) => [...r]), b2: [...net.b2] };
  const h = 1e-5;
  let worst = 0;
  const check = (arr: number[], k: number, ana: number) => {
    const old = arr[k];
    arr[k] = old + h;
    const l1 = netLoss(n2, x, t, act);
    arr[k] = old - h;
    const l2 = netLoss(n2, x, t, act);
    arr[k] = old;
    const num = (l1 - l2) / (2 * h);
    worst = Math.max(worst, Math.abs(ana - num) / Math.max(Math.abs(ana), Math.abs(num), 1e-8));
  };
  for (let i = 0; i < NH; i++) for (let j = 0; j < NI; j++) check(n2.W1[i], j, bw.dW1[i][j]);
  for (let i = 0; i < NO; i++) for (let j = 0; j < NH; j++) check(n2.W2[i], j, bw.dW2[i][j]);
  for (let i = 0; i < NH; i++) check(n2.b1, i, bw.d1[i]);
  for (let i = 0; i < NO; i++) check(n2.b2, i, bw.d2[i]);
  return worst;
}

function Mat({ title, shape, data, tint }: { title: string; shape: string; data: number[][]; tint?: string }) {
  const scale = Math.max(1e-9, ...data.flat().map((v) => Math.abs(v)));
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-2.5" style={tint ? { borderColor: tint } : undefined}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12px]">
        <span className="font-semibold text-zinc-800">{title}</span>
        <span className="font-mono text-zinc-500">{shape}</span>
      </div>
      <Heatmap data={data} color={(v) => diverging(clamp(v / scale, -1, 1))} format={(v) => fmt(v, 2)} cellSize={38} />
    </div>
  );
}

const col = (v: number[]) => v.map((e) => [e]);

export function TwoLayerBackward() {
  const [seed, setSeed] = useState(7);
  const [act, setAct] = useState<ActKey>("tanh");
  const [target, setTarget] = useState(0);
  const [x0, setX0] = useState(0.8);
  const [x1, setX1] = useState(-0.5);
  const [x2, setX2] = useState(0.6);
  const st = useStepper(5, { interval: 1600 });

  const net = useMemo(() => makeNet(seed), [seed]);
  const x = useMemo(() => [x0, x1, x2], [x0, x1, x2]);
  const bw = useMemo(() => netBackward(net, x, target, act), [net, x, target, act]);
  const err = useMemo(() => maxGradCheckError(net, x, target, act, bw), [net, x, target, act, bw]);

  const step = st.i;
  const W = 640;
  const H = 280;
  const colX = [70, 320, 570];
  const yIn = (i: number) => 50 + i * 80;
  const yH = (j: number) => 32 + j * 72;
  const yO = (k: number) => 85 + k * 100;
  const maxW1 = Math.max(1e-9, ...bw.dW1.flat().map(Math.abs));
  const maxW2 = Math.max(1e-9, ...bw.dW2.flat().map(Math.abs));

  const texts = [
    "Forward pass: x (3×1) → z¹ = W¹x + b¹ → a¹ = φ(z¹) (4×1) → z² = W²a¹ + b² → p = softmax(z²). Everything is cached.",
    `Output error. With softmax + cross-entropy the messy chain collapses: δ² = ∂L/∂z² = p − y = [${bw.d2.map((v) => fmt(v, 3)).join(", ")}] (2×1). One subtraction.`,
    `Weight gradient of the last layer: ∂L/∂W² = δ² (a¹)ᵀ, an outer product (2×1)(1×4) = (2×4). The edge colors in the diagram now show ∂L/∂W² (red positive, blue negative). ∂L/∂b² = δ².`,
    "Push the error back one layer: W²ᵀδ² is (4×2)(2×1) = (4×1), the error each hidden unit is blamed for. Then gate it with the local slope: δ¹ = (W²ᵀδ²) ⊙ φ′(z¹). A dead ReLU (φ′ = 0) or a saturated tanh/σ (φ′ ≈ 0) blocks the gradient here.",
    "Weight gradient of the first layer: ∂L/∂W¹ = δ¹ xᵀ, (4×1)(1×3) = (4×3). Same recipe as the last layer, one step further back. Backprop cost ≈ the forward pass.",
  ];

  const edgeColor = (v: number, m: number) => diverging(clamp(v / m, -1, 1));

  return (
    <Figure
      title="Backward pass through a 3 → 4 → 2 network"
      caption="Step through the layer equations. Shapes are annotated on every matrix. The gradient check compares every entry of every gradient with a central finite difference."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Slider label="x₁" value={x0} onChange={setX0} min={-1.5} max={1.5} step={0.1} format={(n) => fmt(n, 1)} />
            <Slider label="x₂" value={x1} onChange={setX1} min={-1.5} max={1.5} step={0.1} format={(n) => fmt(n, 1)} />
            <Slider label="x₃" value={x2} onChange={setX2} min={-1.5} max={1.5} step={0.1} format={(n) => fmt(n, 1)} />
          </ControlGrid>
          <div className="flex flex-wrap items-end gap-4">
            <Segmented label="Hidden activation φ" value={act} onChange={(v) => setAct(v as ActKey)} options={[{ value: "tanh", label: "tanh" }, { value: "sigmoid", label: "sigmoid" }, { value: "relu", label: "ReLU" }]} />
            <Segmented label="True class" value={String(target)} onChange={(v) => setTarget(Number(v))} options={[{ value: "0", label: "class 0" }, { value: "1", label: "class 1" }]} />
            <Button variant="secondary" size="sm" onClick={() => setSeed((s) => s + 1)}>
              New random weights
            </Button>
          </div>
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[520px] w-full" role="img" aria-label="Two-layer network with edges colored by weight gradient">
          {bw.dW1.map((row, i) =>
            row.map((g, j) => {
              const colored = step >= 4;
              return (
                <line
                  key={`a${i}-${j}`}
                  x1={colX[0]}
                  y1={yIn(j)}
                  x2={colX[1]}
                  y2={yH(i)}
                  stroke={colored ? edgeColor(g, maxW1) : "#d4d4d8"}
                  strokeWidth={colored ? 1 + 4 * (Math.abs(g) / maxW1) : 1.2}
                />
              );
            }),
          )}
          {bw.dW2.map((row, k) =>
            row.map((g, j) => {
              const colored = step >= 2;
              return (
                <line
                  key={`b${k}-${j}`}
                  x1={colX[1]}
                  y1={yH(j)}
                  x2={colX[2]}
                  y2={yO(k)}
                  stroke={colored ? edgeColor(g, maxW2) : "#d4d4d8"}
                  strokeWidth={colored ? 1 + 4 * (Math.abs(g) / maxW2) : 1.2}
                />
              );
            }),
          )}
          {x.map((v, j) => (
            <g key={`i${j}`}>
              <circle cx={colX[0]} cy={yIn(j)} r={17} fill="#ffffff" stroke="#71717a" strokeWidth={1.5} />
              <text x={colX[0]} y={yIn(j) + 4} textAnchor="middle" fontSize={11} fontFamily="monospace" fill="#18181b">
                {fmt(v, 1)}
              </text>
              <text x={colX[0] - 26} y={yIn(j) + 4} textAnchor="end" fontSize={11} fill="#71717a">
                x{j + 1}
              </text>
            </g>
          ))}
          {bw.a1.map((v, j) => (
            <g key={`h${j}`}>
              <circle cx={colX[1]} cy={yH(j)} r={18} fill={diverging(clamp(v / 1.2, -1, 1))} stroke={step >= 3 ? C.violet : "#71717a"} strokeWidth={step >= 3 ? 3 : 1.5} />
              <text x={colX[1]} y={yH(j) + 4} textAnchor="middle" fontSize={11} fontFamily="monospace" fill="#18181b">
                {fmt(v, 2)}
              </text>
              {step >= 3 && (
                <text x={colX[1]} y={yH(j) + 33} textAnchor="middle" fontSize={10.5} fontFamily="monospace" fill={C.violet}>
                  {`δ¹=${fmt(bw.d1[j], 3)}`}
                </text>
              )}
            </g>
          ))}
          {bw.p.map((v, k) => (
            <g key={`o${k}`}>
              <circle cx={colX[2]} cy={yO(k)} r={20} fill="#ffffff" stroke={k === target ? C.green : "#71717a"} strokeWidth={k === target ? 3 : 1.5} />
              <text x={colX[2]} y={yO(k) + 4} textAnchor="middle" fontSize={11} fontFamily="monospace" fill="#18181b">
                {fmt(v, 2)}
              </text>
              <text x={colX[2]} y={yO(k) + 38} textAnchor="middle" fontSize={10.5} fontFamily="monospace" fill={step >= 1 ? C.violet : "#71717a"}>
                {step >= 1 ? `δ²=${fmt(bw.d2[k], 3)}` : `p${k}${k === target ? " (true)" : ""}`}
              </text>
            </g>
          ))}
          <text x={colX[0]} y={H - 6} textAnchor="middle" fontSize={11} fill="#52525b">
            input x
          </text>
          <text x={colX[1]} y={H - 6} textAnchor="middle" fontSize={11} fill="#52525b">
            {`hidden a¹ = ${ACTS[act].name}(z¹)`}
          </text>
          <text x={colX[2]} y={H - 6} textAnchor="middle" fontSize={11} fill="#52525b">
            softmax p
          </text>
        </svg>
      </div>
      <Narration>{texts[step]}</Narration>
      <div className="flex flex-wrap gap-3">
        <Mat title="x" shape="3×1" data={col(x)} />
        <Mat title="a¹ = φ(z¹)" shape="4×1" data={col(bw.a1)} />
        <Mat title="p (softmax)" shape="2×1" data={col(bw.p)} />
        {step >= 1 && <Mat title="δ² = p − y" shape="2×1" data={col(bw.d2)} tint={C.violet} />}
        {step >= 2 && <Mat title="∂L/∂W² = δ²(a¹)ᵀ" shape="2×4" data={bw.dW2} tint={C.red} />}
        {step >= 3 && <Mat title="W²ᵀδ²" shape="4×1" data={col(bw.back)} />}
        {step >= 3 && <Mat title="φ′(z¹)" shape="4×1" data={col(bw.dphi)} />}
        {step >= 3 && <Mat title="δ¹ = (W²ᵀδ²) ⊙ φ′" shape="4×1" data={col(bw.d1)} tint={C.violet} />}
        {step >= 4 && <Mat title="∂L/∂W¹ = δ¹xᵀ" shape="4×3" data={bw.dW1} tint={C.red} />}
      </div>
      <Readouts cols={3}>
        <Readout label="loss −log p(true)" value={fmt(bw.loss, 4)} color={C.blue} />
        <Readout label="max rel. error vs finite diff" value={err.toExponential(1)} color={err < 1e-6 ? C.green : C.red} sub="all 26 parameters" />
        <Readout label="‖δ¹‖ / ‖δ²‖" value={fmt(Math.hypot(...bw.d1) / Math.max(Math.hypot(...bw.d2), 1e-12), 3)} sub="how much signal survives a layer" />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Vanishing gradients vs depth                                     */
/* ------------------------------------------------------------------ */

const WIDTH = 32;
const MAX_DEPTH = 40;
type Init = "1" | "2" | "4";

function gradNorms(depth: number, act: ActKey, gain: number, Ws: number[][][], x0: number[]): number[] {
  const A = ACTS[act];
  const sc = Math.sqrt(gain / WIDTH);
  const zs: number[][] = [];
  const as: number[][] = [];
  let prev = x0;
  for (let l = 0; l < depth; l++) {
    const z = Ws[l].map((row) => row.reduce((s, wv, j) => s + wv * sc * prev[j], 0));
    const a = z.map(A.f);
    zs.push(z);
    as.push(a);
    prev = a;
  }
  let delta = zs[depth - 1].map((z, i) => A.d(z, as[depth - 1][i]) / Math.sqrt(WIDTH));
  const norms = new Array<number>(depth);
  norms[depth - 1] = Math.hypot(...delta);
  for (let l = depth - 2; l >= 0; l--) {
    const Wn = Ws[l + 1];
    const back = Array.from({ length: WIDTH }, (_, j) => {
      let s = 0;
      for (let i = 0; i < WIDTH; i++) s += Wn[i][j] * sc * delta[i];
      return s;
    });
    delta = back.map((v, j) => v * A.d(zs[l][j], as[l][j]));
    norms[l] = Math.hypot(...delta);
  }
  return norms;
}

export function VanishingGradients() {
  const [depth, setDepth] = useState(20);
  const [init, setInit] = useState<Init>("1");

  const base = useMemo(() => {
    const rng = mulberry32(2024);
    const Ws = Array.from({ length: MAX_DEPTH }, () => Array.from({ length: WIDTH }, () => Array.from({ length: WIDTH }, () => randn(rng))));
    const x0 = Array.from({ length: WIDTH }, () => randn(rng));
    return { Ws, x0 };
  }, []);

  const lines = useMemo(() => {
    const gain = Number(init);
    return (["sigmoid", "tanh", "relu"] as ActKey[]).map((k) => {
      const n = gradNorms(depth, k, gain, base.Ws, base.x0);
      return { key: k, pts: n.map((v, l): [number, number] => [l + 1, Math.max(Math.log10(v), -40)]), first: n[0], last: n[depth - 1] };
    });
  }, [depth, init, base]);

  const all = lines.flatMap((l) => l.pts.map((p) => p[1]));
  const lo = Math.floor(Math.min(...all) - 0.5);
  const hi = Math.ceil(Math.max(...all) + 0.5);
  const colors: Record<ActKey, string> = { sigmoid: C.orange, tanh: C.blue, relu: C.green };

  return (
    <Figure
      title="Gradient magnitude per layer as depth grows"
      caption={`A real random ${WIDTH}-unit-wide network, one backward pass from the output (right) toward layer 1 (left). Each point is ‖δˡ‖ on a log scale; the output error has norm ≤ 1. Weights ~ N(0, gain/${WIDTH}).`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="Depth (layers)" value={depth} onChange={(v) => setDepth(Math.round(v))} min={2} max={MAX_DEPTH} step={1} format={(n) => String(Math.round(n))} />
          <Segmented label="Weight variance gain" value={init} onChange={(v) => setInit(v as Init)} options={[{ value: "1", label: "1/n (Xavier-like)" }, { value: "2", label: "2/n (He)" }, { value: "4", label: "4/n (too big)" }]} />
        </ControlGrid>
      }
    >
      <Plot x={[1, Math.max(depth, 2)]} y={[lo, hi]} ariaLabel="Log gradient norm versus layer index for sigmoid, tanh and ReLU networks" xLabel="layer l (1 = input side, right = output)" yLabel="log10 ‖δˡ‖" grid>
        {(s) => (
          <>
            <HLine s={s} y={0} color={C.faint} dash="4 4" />
            {lines.map((l) => (
              <Polyline key={l.key} s={s} points={l.pts} color={colors[l.key]} />
            ))}
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "sigmoid (σ′ ≤ 0.25)", color: C.orange },
          { label: "tanh (σ′ ≤ 1, usually < 1)", color: C.blue },
          { label: "ReLU (slope 0 or 1)", color: C.green },
        ]}
      />
      <Readouts cols={3}>
        {lines.map((l) => (
          <Readout key={l.key} label={`${ACTS[l.key].name}: ‖δ¹‖ / ‖δᴰ‖`} value={(l.first / Math.max(l.last, 1e-300)).toExponential(1)} color={colors[l.key]} sub={l.first / l.last < 1e-3 ? "vanished at the input side" : l.first / l.last > 1e3 ? "exploded" : "healthy"} />
        ))}
      </Readouts>
    </Figure>
  );
}
