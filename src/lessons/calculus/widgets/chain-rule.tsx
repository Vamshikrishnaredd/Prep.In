"use client";

import { useState } from "react";
import { Bars, HLine, Label, Legend, Plot, Rect, niceTicks } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { C, diverging } from "@/components/viz/colors";
import { sigmoid } from "@/lib/stats";
import { fmt } from "@/lib/format";
import type { Fn1, Pt } from "./_shared";

// ------------------------------------------------------------------
// 1. Linked number lines: rates multiply.
// ------------------------------------------------------------------

type ChKey = "linear" | "sqsin" | "neuron";
const CH: Record<ChKey, { label: string; gl: string; fl: string; g: Fn1; dg: Fn1; f: Fn1; df: Fn1; xr: Pt; ur: Pt; yr: Pt; x0: number; dx: number }> = {
  linear: { label: "u = 3x, y = 2u", gl: "3x", fl: "2u", g: (x) => 3 * x, dg: () => 3, f: (u) => 2 * u, df: () => 2, xr: [-1, 1], ur: [-3, 3], yr: [-6, 6], x0: 0.1, dx: 0.1 },
  sqsin: { label: "u = x², y = sin u", gl: "x²", fl: "sin u", g: (x) => x * x, dg: (x) => 2 * x, f: Math.sin, df: Math.cos, xr: [-2, 2], ur: [0, 4], yr: [-1.1, 1.1], x0: 0.8, dx: 0.1 },
  neuron: {
    label: "u = 1.5x − 0.5, y = σ(u)",
    gl: "1.5x − 0.5",
    fl: "σ(u)",
    g: (x) => 1.5 * x - 0.5,
    dg: () => 1.5,
    f: sigmoid,
    df: (u) => sigmoid(u) * (1 - sigmoid(u)),
    xr: [-3, 3],
    ur: [-5, 4],
    yr: [-0.05, 1.05],
    x0: 0.3,
    dx: 0.2,
  },
};

const NL = { W: 620, L: 60, R: 600, rows: [56, 160, 264] };

function NumberLine({ y, lo, hi, name, color, label }: { y: number; lo: number; hi: number; name: string; color: string; label: string }) {
  const px = (v: number) => NL.L + ((v - lo) / (hi - lo)) * (NL.R - NL.L);
  const ticks = niceTicks(lo, hi, 6);
  return (
    <g>
      <line x1={NL.L} x2={NL.R} y1={y} y2={y} stroke={C.axis} strokeWidth={1.5} />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={px(t)} x2={px(t)} y1={y - 4} y2={y + 4} stroke={C.axis} />
          <text x={px(t)} y={y + 18} textAnchor="middle" fontSize={10.5} fill={C.muted}>
            {String(+t.toFixed(2)).replace("-", "−")}
          </text>
        </g>
      ))}
      <text x={18} y={y + 5} fontSize={17} fontWeight={700} fontStyle="italic" fill={color} fontFamily="KaTeX_Math, Georgia, serif">
        {name}
      </text>
      <text x={NL.R} y={y - 12} textAnchor="end" fontSize={11} fill={C.muted}>
        {label}
      </text>
    </g>
  );
}

export function ChainNumberLines() {
  const [key, setKey] = useState<ChKey>("sqsin");
  const [x0, setX0] = useState(CH.sqsin.x0);
  const [dx, setDx] = useState(CH.sqsin.dx);
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(false);
  const P = CH[key];

  useAnimationFrame(running, (dt) => {
    const p = phase + dt / 0.9;
    if (p >= 1) {
      setPhase(1);
      setRunning(false);
    } else setPhase(p);
  });

  const u0 = P.g(x0);
  const y0 = P.f(u0);
  const x1 = x0 + dx;
  const u1 = P.g(x1);
  const y1 = P.f(u1);
  const du = P.dg(x0);
  const dy = P.df(u0);
  const prod = du * dy;
  const secant = dx > 0 ? (y1 - y0) / dx : prod;

  const pxx = (v: number) => NL.L + ((v - P.xr[0]) / (P.xr[1] - P.xr[0])) * (NL.R - NL.L);
  const pxu = (v: number) => NL.L + ((v - P.ur[0]) / (P.ur[1] - P.ur[0])) * (NL.R - NL.L);
  const pxy = (v: number) => NL.L + ((v - P.yr[0]) / (P.yr[1] - P.yr[0])) * (NL.R - NL.L);
  const [ra, rb, rc] = NL.rows;

  const fan = [-3, -2, -1, 0, 1, 2, 3, 4].map((k) => {
    const xv = x0 + k * dx;
    const uv = P.g(xv);
    return { k, xv, uv, yv: P.f(uv) };
  });
  const inRange = (v: number, r: Pt) => v >= r[0] - 1e-9 && v <= r[1] + 1e-9;

  const gx = x0 + phase * dx;
  const gu = P.g(gx);
  const gy = P.f(gu);

  const band = (a: number, b: number, y: number, color: string) => (
    <rect x={Math.max(NL.L - 4, Math.min(a, b))} y={y - 7} width={Math.max(2, Math.min(NL.R + 4, Math.max(a, b)) - Math.max(NL.L - 4, Math.min(a, b)))} height={14} rx={3} fill={color} fillOpacity={0.35} stroke={color} strokeWidth={1.5} />
  );

  const flip = prod < 0;
  const msg =
    phase === 0
      ? `Press Nudge. x will move by Δx = ${fmt(dx, 2)}. Near x = ${fmt(x0, 2)}, u = ${P.gl} changes ${fmt(Math.abs(du), 2)}× as fast as x, and y = ${P.fl} changes ${fmt(Math.abs(dy), 2)}× as fast as u.`
      : `x moved ${fmt(dx, 3)}; u moved ${fmt(u1 - u0, 3)} (≈ ${fmt(du, 2)} × Δx); y moved ${fmt(y1 - y0, 4)} (≈ ${fmt(dy, 3)} × Δu). Rates multiply: dy/dx ≈ ${fmt(du, 2)} × ${fmt(dy, 3)} = ${fmt(prod, 3)}.${flip ? " One factor is negative, so the fan lines cross: increasing x decreases y." : ""}`;

  return (
    <Figure
      title="Rates multiply along a chain"
      caption={
        <>
          Three number lines for x, u = g(x) and y = f(u). The thin lines map nearby points from one line to the next: where they spread apart, that
          stage magnifies changes; where they bunch together, it shrinks them. The colored intervals are one nudge Δx and what it becomes. Shrink Δx
          and the measured Δy/Δx converges to the product of the two local rates.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Chain"
            value={key}
            onChange={(k) => {
              setKey(k);
              setX0(CH[k].x0);
              setDx(CH[k].dx);
              setPhase(0);
              setRunning(false);
            }}
            options={(Object.keys(CH) as ChKey[]).map((k) => ({ value: k, label: CH[k].label }))}
          />
          <ControlGrid cols={2}>
            <Slider
              label="Input x"
              value={x0}
              min={P.xr[0] * 0.9}
              max={P.xr[1] * 0.9}
              step={0.01}
              onChange={(v) => {
                setX0(v);
                setPhase(0);
              }}
            />
            <Slider
              label="Nudge size Δx"
              value={dx}
              min={0.01}
              max={0.4}
              step={0.01}
              onChange={(v) => {
                setDx(v);
                setPhase(0);
              }}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="du/dx at x" value={fmt(du, 3)} color={C.orange} />
            <Readout label="dy/du at u" value={fmt(dy, 3)} color={C.aqua} />
            <Readout label="Product" value={fmt(prod, 4)} sub="chain rule" />
            <Readout label="Measured Δy/Δx" value={fmt(secant, 4)} sub="→ product as Δx → 0" />
          </Readouts>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => {
                setPhase(0);
                setRunning(false);
              }}>
              Reset
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setPhase(0);
                setRunning(true);
              }}
              disabled={running}
            >
              Nudge x
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <svg viewBox={`0 0 ${NL.W} 300`} className="mt-3 block h-auto w-full select-none" role="img" aria-label="Three linked number lines showing how a nudge in x propagates to u and y">
        {fan.map((p) =>
          inRange(p.xv, P.xr) && inRange(p.uv, P.ur) ? (
            <line
              key={`a${p.k}`}
              x1={pxx(p.xv)}
              y1={ra}
              x2={pxu(p.uv)}
              y2={rb}
              stroke={p.k === 0 || p.k === 1 ? C.orange : C.faint}
              strokeWidth={p.k === 0 || p.k === 1 ? 1.75 : 1}
              strokeOpacity={p.k === 0 || p.k === 1 ? 0.9 : 0.7}
            />
          ) : null,
        )}
        {fan.map((p) =>
          inRange(p.uv, P.ur) && inRange(p.yv, P.yr) ? (
            <line
              key={`b${p.k}`}
              x1={pxu(p.uv)}
              y1={rb}
              x2={pxy(p.yv)}
              y2={rc}
              stroke={p.k === 0 || p.k === 1 ? C.aqua : C.faint}
              strokeWidth={p.k === 0 || p.k === 1 ? 1.75 : 1}
              strokeOpacity={p.k === 0 || p.k === 1 ? 0.9 : 0.7}
            />
          ) : null,
        )}
        <NumberLine y={ra} lo={P.xr[0]} hi={P.xr[1]} name="x" color={C.blue} label="input" />
        <NumberLine y={rb} lo={P.ur[0]} hi={P.ur[1]} name="u" color={C.orange} label={`u = ${P.gl}`} />
        <NumberLine y={rc} lo={P.yr[0]} hi={P.yr[1]} name="y" color={C.aqua} label={`y = ${P.fl}`} />
        {band(pxx(x0), pxx(x1), ra, C.blue)}
        {band(pxu(u0), pxu(u1), rb, C.orange)}
        {band(pxy(y0), pxy(y1), rc, C.aqua)}
        <text x={(NL.L + NL.R) / 2} y={(ra + rb) / 2 + 4} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.orange} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
          {`× ${fmt(du, 2)}`}
        </text>
        <text x={(NL.L + NL.R) / 2} y={(rb + rc) / 2 + 4} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.aqua} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
          {`× ${fmt(dy, 3)}`}
        </text>
        <circle cx={pxx(x0)} cy={ra} r={6} fill={C.blue} stroke="#fff" strokeWidth={2} />
        <circle cx={pxu(u0)} cy={rb} r={6} fill={C.orange} stroke="#fff" strokeWidth={2} />
        <circle cx={pxy(y0)} cy={rc} r={6} fill={C.aqua} stroke="#fff" strokeWidth={2} />
        {phase > 0 && (
          <g>
            <circle cx={pxx(gx)} cy={ra} r={7} fill="none" stroke={C.ink} strokeWidth={2.5} />
            {inRange(gu, P.ur) && <circle cx={pxu(gu)} cy={rb} r={7} fill="none" stroke={C.ink} strokeWidth={2.5} />}
            {inRange(gy, P.yr) && <circle cx={pxy(gy)} cy={rc} r={7} fill="none" stroke={C.ink} strokeWidth={2.5} />}
          </g>
        )}
      </svg>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. A computational graph, forward then backward.
// ------------------------------------------------------------------

type GNode = {
  id: string;
  expr: string;
  inputs: string[];
  fwd?: (v: number[]) => number;
  local?: (v: number[]) => number[];
  localLabel?: string[];
  pos: Pt;
};
type GraphPreset = {
  label: string;
  formula: string;
  nodes: GNode[];
  leaves: Record<string, number>;
  slider: { id: string; min: number; max: number };
  out: string;
};

const sq = (v: number) => v * v;
const GRAPHS: Record<string, GraphPreset> = {
  sinexp: {
    label: "sin(x²)·eˣ",
    formula: "f(x) = sin(x²)·eˣ",
    leaves: { x: 0.8 },
    slider: { id: "x", min: -2, max: 2 },
    out: "f",
    nodes: [
      { id: "x", expr: "x", inputs: [], pos: [70, 150] },
      { id: "a", expr: "a = x²", inputs: ["x"], fwd: ([x]) => x * x, local: ([x]) => [2 * x], localLabel: ["2x"], pos: [215, 62] },
      { id: "b", expr: "b = sin a", inputs: ["a"], fwd: ([a]) => Math.sin(a), local: ([a]) => [Math.cos(a)], localLabel: ["cos a"], pos: [370, 62] },
      { id: "c", expr: "c = eˣ", inputs: ["x"], fwd: ([x]) => Math.exp(x), local: ([x]) => [Math.exp(x)], localLabel: ["eˣ"], pos: [290, 238] },
      { id: "f", expr: "f = b·c", inputs: ["b", "c"], fwd: ([b, c]) => b * c, local: ([b, c]) => [c, b], localLabel: ["c", "b"], pos: [540, 150] },
    ],
  },
  product: {
    label: "Product x²·sin x",
    formula: "f(x) = x²·sin x",
    leaves: { x: 1.2 },
    slider: { id: "x", min: -3, max: 3 },
    out: "f",
    nodes: [
      { id: "x", expr: "x", inputs: [], pos: [70, 150] },
      { id: "u", expr: "u = x²", inputs: ["x"], fwd: ([x]) => x * x, local: ([x]) => [2 * x], localLabel: ["2x"], pos: [290, 62] },
      { id: "v", expr: "v = sin x", inputs: ["x"], fwd: ([x]) => Math.sin(x), local: ([x]) => [Math.cos(x)], localLabel: ["cos x"], pos: [290, 238] },
      { id: "f", expr: "f = u·v", inputs: ["u", "v"], fwd: ([u, v]) => u * v, local: ([u, v]) => [v, u], localLabel: ["v", "u"], pos: [520, 150] },
    ],
  },
  quotient: {
    label: "Quotient x/(1 + x²)",
    formula: "f(x) = x / (1 + x²) = x · (1 + x²)⁻¹",
    leaves: { x: 0.5 },
    slider: { id: "x", min: -3, max: 3 },
    out: "f",
    nodes: [
      { id: "x", expr: "x", inputs: [], pos: [70, 150] },
      { id: "d", expr: "d = 1 + x²", inputs: ["x"], fwd: ([x]) => 1 + x * x, local: ([x]) => [2 * x], localLabel: ["2x"], pos: [215, 62] },
      { id: "r", expr: "r = 1/d", inputs: ["d"], fwd: ([d]) => 1 / d, local: ([d]) => [-1 / (d * d)], localLabel: ["−1/d²"], pos: [370, 62] },
      { id: "f", expr: "f = x·r", inputs: ["x", "r"], fwd: ([x, r]) => x * r, local: ([x, r]) => [r, x], localLabel: ["r", "x"], pos: [540, 150] },
    ],
  },
  neuron: {
    label: "Neuron loss (σ(1.5w + b) − 1)²",
    formula: "L = (σ(w·x + b) − y)² with data x = 1.5, label y = 1",
    leaves: { w: 0.6, b: -0.5 },
    slider: { id: "w", min: -3, max: 3 },
    out: "L",
    nodes: [
      { id: "w", expr: "w", inputs: [], pos: [70, 82] },
      { id: "b", expr: "b = −0.5", inputs: [], pos: [70, 222] },
      { id: "z", expr: "z = 1.5w + b", inputs: ["w", "b"], fwd: ([w, b]) => 1.5 * w + b, local: () => [1.5, 1], localLabel: ["1.5", "1"], pos: [235, 150] },
      { id: "a", expr: "a = σ(z)", inputs: ["z"], fwd: ([z]) => sigmoid(z), local: ([z]) => [sigmoid(z) * (1 - sigmoid(z))], localLabel: ["σ(1−σ)"], pos: [390, 150] },
      { id: "L", expr: "L = (a − 1)²", inputs: ["a"], fwd: ([a]) => sq(a - 1), local: ([a]) => [2 * (a - 1)], localLabel: ["2(a−1)"], pos: [545, 150] },
    ],
  },
};
type GraphKey = keyof typeof GRAPHS;

function forward(P: GraphPreset, leaves: Record<string, number>): Record<string, number> {
  const val: Record<string, number> = { ...leaves };
  for (const n of P.nodes) if (n.fwd) val[n.id] = n.fwd(n.inputs.map((i) => val[i]));
  return val;
}

type BackState = { grad: Record<string, number>; received: Record<string, number> };

/** Process the first `k` operation nodes in reverse order. */
function backward(P: GraphPreset, val: Record<string, number>, k: number): BackState {
  const grad: Record<string, number> = { [P.out]: 1 };
  const received: Record<string, number> = {};
  const ops = P.nodes.filter((n) => n.fwd).reverse();
  for (let i = 0; i < k && i < ops.length; i++) {
    const n = ops[i];
    const loc = n.local!(n.inputs.map((id) => val[id]));
    n.inputs.forEach((id, j) => {
      grad[id] = (grad[id] ?? 0) + (grad[n.id] ?? 0) * loc[j];
      received[id] = (received[id] ?? 0) + 1;
    });
  }
  return { grad, received };
}

const BOX_W = 124;
const BOX_H = 64;

export function BackpropGraph() {
  const [key, setKey] = useState<GraphKey>("sinexp");
  const P = GRAPHS[key];
  const [sv, setSv] = useState(P.leaves[P.slider.id]);
  const ops = P.nodes.filter((n) => n.fwd);
  const F = ops.length;
  const st = useStepper(2 * F + 2, { interval: 1300 });
  const i = st.i;

  const leaves = { ...P.leaves, [P.slider.id]: sv };
  const val = forward(P, leaves);
  const fwdDone = Math.min(i, F); // ops computed
  const seeded = i >= F + 1;
  const backDone = Math.max(0, i - (F + 1));
  const back = backward(P, val, seeded ? backDone : 0);
  const reversed = ops.slice().reverse();
  const current = i >= 1 && i <= F ? ops[i - 1].id : i >= F + 2 ? reversed[i - F - 2].id : seeded ? P.out : null;
  const computed = new Set([...P.nodes.filter((n) => !n.fwd).map((n) => n.id), ...ops.slice(0, fwdDone).map((n) => n.id)]);
  const processedBack = new Set(reversed.slice(0, backDone).map((n) => n.id));

  const h = 1e-6;
  const numeric = (forward(P, { ...leaves, [P.slider.id]: sv + h })[P.out] - forward(P, { ...leaves, [P.slider.id]: sv - h })[P.out]) / (2 * h);
  const done = i === 2 * F + 1;
  const sid = P.slider.id;

  let msg: string;
  if (i === 0) msg = `Inputs: ${Object.entries(leaves).map(([k, v]) => `${k} = ${fmt(v, 2)}`).join(", ")}. The forward pass computes each node from its inputs, left to right, and stores the values.`;
  else if (i <= F) {
    const n = ops[i - 1];
    msg = `Forward: ${n.expr} with ${n.inputs.map((id) => `${id} = ${fmt(val[id], 3)}`).join(", ")} gives ${n.id} = ${fmt(val[n.id], 4)}.${i === F ? " The forward pass is done; every intermediate value is cached for the backward pass." : ""}`;
  } else if (i === F + 1) msg = `Backward pass starts at the output with ∂${P.out}/∂${P.out} = 1. From here we walk the graph right to left, multiplying by one local derivative per edge.`;
  else {
    const n = reversed[i - F - 2];
    const loc = n.local!(n.inputs.map((id) => val[id]));
    const g = back.grad[n.id] ?? 0;
    const parts = n.inputs.map((id, j) => `∂${P.out}/∂${id} ${back.received[id] > 1 ? "+=" : "="} ${fmt(g, 3)} × ${n.localLabel![j]} (${fmt(loc[j], 3)}) = ${fmt(g * loc[j], 3)}`);
    const multi = n.inputs.filter((id) => back.received[id] > 1);
    msg = `At ${n.id}: the incoming gradient is ${fmt(g, 3)}. ${parts.join("; ")}.${multi.length ? ` ${multi.join(", ")} is used twice, so the contributions from both paths add up.` : ""}${done ? ` Done: ∂${P.out}/∂${sid} = ${fmt(back.grad[sid] ?? 0, 5)}, matching the numerical derivative ${fmt(numeric, 5)}.` : ""}`;
  }

  const byId = Object.fromEntries(P.nodes.map((n) => [n.id, n]));
  const edges = P.nodes.flatMap((n) => n.inputs.map((id, j) => ({ from: byId[id], to: n, j })));

  return (
    <Figure
      title="Backprop by hand on a computational graph"
      caption={
        <>
          Every expression is a graph of simple operations. The forward pass (blue) computes values left to right. The backward pass (orange) starts
          from 1 at the output and multiplies by one <em>local</em> derivative per edge; when a variable feeds two nodes, its gradient is the sum over
          both paths. This is exactly what PyTorch&apos;s <code>.backward()</code> does.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Expression"
              value={key}
              onChange={(k) => {
                setKey(k);
                setSv(GRAPHS[k].leaves[GRAPHS[k].slider.id]);
                st.reset();
              }}
              options={(Object.keys(GRAPHS) as GraphKey[]).map((k) => ({ value: k, label: GRAPHS[k].label }))}
            />
            <Slider label={`Input ${sid}`} value={sv} min={P.slider.min} max={P.slider.max} step={0.05} onChange={setSv} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label={`Output ${P.out}`} value={i >= F ? fmt(val[P.out], 5) : "—"} color={C.blue} />
            <Readout label={`Backprop ∂${P.out}/∂${sid}`} value={done ? fmt(back.grad[sid] ?? 0, 5) : "—"} color={C.orange} />
            <Readout label="Numerical check" value={fmt(numeric, 5)} sub="central difference" />
          </Readouts>
          <StepControls stepper={st} label={i === 0 ? "Inputs" : i <= F ? `Forward step ${i} of ${F}` : i === F + 1 ? "Seed the backward pass" : `Backward step ${i - F - 1} of ${F}`} />
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-2 text-center text-[13px] text-zinc-500">{P.formula}</div>
      <div className="overflow-x-auto">
        <svg viewBox="0 0 620 300" className="mt-1 block h-auto w-full min-w-[34rem] select-none" role="img" aria-label="Computational graph with forward values and backward gradients">
          <defs>
            <marker id="cr-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0L10,5L0,10z" fill={C.faint} />
            </marker>
          </defs>
          {edges.map(({ from, to, j }) => {
            const ax = from.pos[0] + BOX_W / 2;
            const ay = from.pos[1];
            const bx = to.pos[0] - BOX_W / 2;
            const by = to.pos[1] + (to.inputs.length > 1 ? (j === 0 ? -14 : 14) : 0);
            const fwdActive = current === to.id && i <= F;
            const backActive = current === to.id && i >= F + 2;
            const shown = processedBack.has(to.id);
            const loc = to.local!(to.inputs.map((id) => val[id]))[j];
            const color = backActive ? C.orange : fwdActive ? C.blue : shown ? mixLight(C.orange) : C.faint;
            return (
              <g key={`${from.id}-${to.id}`}>
                <line x1={ax} y1={ay} x2={bx - 2} y2={by} stroke={color} strokeWidth={backActive || fwdActive ? 3 : 1.75} markerEnd="url(#cr-arrow)" />
                {shown && (
                  <text
                    x={(ax + bx) / 2}
                    y={(ay + by) / 2 - 6}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill={C.orange}
                    paintOrder="stroke"
                    stroke="#fff"
                    strokeWidth={4}
                    className="pi-pop"
                  >
                    {`× ${to.localLabel![j]} = ${fmt(loc, 2)}`}
                  </text>
                )}
              </g>
            );
          })}
          {P.nodes.map((n) => {
            const isCur = current === n.id;
            const hasVal = computed.has(n.id);
            const g = back.grad[n.id];
            const hasGrad = seeded && g !== undefined && (n.id === P.out || (back.received[n.id] ?? 0) > 0);
            const ring = isCur ? (i <= F ? C.blue : C.orange) : "#d4d4d8";
            return (
              <g key={n.id} transform={`translate(${n.pos[0] - BOX_W / 2} ${n.pos[1] - BOX_H / 2})`}>
                <rect width={BOX_W} height={BOX_H} rx={12} fill={n.fwd ? "#ffffff" : "#f4f4f5"} stroke={ring} strokeWidth={isCur ? 3 : 1.5} />
                <text x={BOX_W / 2} y={19} textAnchor="middle" fontSize={13} fontWeight={600} fill={C.ink}>
                  {n.expr}
                </text>
                {hasVal && (
                  <text x={BOX_W / 2} y={37} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.blue} >
                    {`= ${fmt(val[n.id], 3)}`}
                  </text>
                )}
                {hasGrad && (
                  <text x={BOX_W / 2} y={55} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={C.orange} className="pi-pop">
                    {`∂${P.out}/∂${n.id} = ${fmt(g, 3)}`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Forward value", color: C.blue },
          { label: "Gradient of the output", color: C.orange },
          { label: "Local derivative on an edge", color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}

function mixLight(c: string) {
  // Lighter version of an edge color once its gradient has flowed.
  return c === C.orange ? "#f9b48f" : c;
}

// ------------------------------------------------------------------
// 3. Product rule as area.
// ------------------------------------------------------------------

const PU = (x: number) => 1 + 0.6 * x;
const PV = (x: number) => 0.8 + 0.3 * x * x;

export function ProductRuleArea() {
  const [x, setX] = useState(1.2);
  const [dx, setDx] = useState(0.5);
  const [animating, setAnimating] = useState(false);

  useAnimationFrame(animating, (dt) => {
    const n = dx * Math.exp(-dt * 1.8);
    if (n < 0.002) {
      setDx(0.001);
      setAnimating(false);
    } else setDx(n);
  });

  const u = PU(x);
  const v = PV(x);
  const du = PU(x + dx) - u;
  const dv = PV(x + dx) - v;
  const dA = PU(x + dx) * PV(x + dx) - u * v;
  const strips = v * du + u * dv;
  const corner = du * dv;
  const deriv = 0.6 * v + u * 0.6 * x;

  return (
    <Figure
      title="The product rule is a picture of area"
      caption={
        <>
          The rectangle has width u(x) = 1 + 0.6x and height v(x) = 0.8 + 0.3x², so its area is u·v. Increase x by Δx and the area grows by two
          strips (v·Δu and u·Δv) plus a small corner Δu·Δv. Shrink Δx: the corner vanishes like Δx², leaving (uv)′ = u′v + uv′.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="x" value={x} min={0.2} max={2} step={0.01} onChange={setX} />
            <Slider
              label="Δx"
              value={dx}
              min={0.001}
              max={0.6}
              step={0.001}
              onChange={(val) => {
                setAnimating(false);
                setDx(val);
              }}
              format={(val) => fmt(val, 3)}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="ΔA (exact)" value={fmt(dA, 4)} />
            <Readout label="Two strips" value={fmt(strips, 4)} color={C.orange} sub="v·Δu + u·Δv" />
            <Readout label="Corner Δu·Δv" value={fmt(corner, 5)} color={C.red} sub={`${fmt((100 * corner) / dA, 2)}% of ΔA`} />
            <Readout label="ΔA/Δx vs (uv)′" value={`${fmt(dA / dx, 3)} vs ${fmt(deriv, 3)}`} />
          </Readouts>
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setAnimating(true)} disabled={animating || dx <= 0.0011}>
              Animate Δx → 0
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {dx < 0.01
          ? `Δx = ${fmt(dx, 3)}: the corner is ${fmt((100 * corner) / dA, 3)}% of the new area, invisible. ΔA/Δx = ${fmt(dA / dx, 4)} ≈ u′v + uv′ = 0.6·${fmt(v, 3)} + ${fmt(u, 3)}·${fmt(0.6 * x, 3)} = ${fmt(deriv, 4)}.`
          : `The new area ΔA = ${fmt(dA, 4)} is the orange strip v·Δu = ${fmt(v * du, 4)}, the aqua strip u·Δv = ${fmt(u * dv, 4)}, and the red corner Δu·Δv = ${fmt(corner, 4)}. The corner is a product of two small changes, so it shrinks much faster than the strips.`}
      </Narration>
      <div className="mx-auto mt-3 max-w-[30rem]">
        <Plot x={[0, 3]} y={[0, 3]} equal width={440} height={400} ariaLabel="Rectangle u by v with strips for the change in area">
          {(s) => (
            <>
              <Rect s={s} x0={0} y0={0} x1={u} y1={v} fill={C.blue} opacity={0.18} stroke={C.blue} strokeWidth={1.5} />
              <Rect s={s} x0={u} y0={0} x1={u + du} y1={v} fill={C.orange} opacity={0.45} stroke={C.orange} />
              <Rect s={s} x0={0} y0={v} x1={u} y1={v + dv} fill={C.aqua} opacity={0.45} stroke={C.aqua} />
              <Rect s={s} x0={u} y0={v} x1={u + du} y1={v + dv} fill={C.red} opacity={0.75} />
              <Label s={s} x={u / 2} y={v / 2} anchor="middle" color={C.blue} weight={700} size={15}>
                u·v
              </Label>
              {du * s.kx > 34 && (
                <Label s={s} x={u + du / 2} y={v / 2} anchor="middle" color={C.ink} size={12}>
                  v·Δu
                </Label>
              )}
              {dv * s.ky > 16 && (
                <Label s={s} x={u / 2} y={v + dv / 2} dy={4} anchor="middle" color={C.ink} size={12}>
                  u·Δv
                </Label>
              )}
              <Label s={s} x={u / 2} y={0} dy={-6} anchor="middle" color={C.muted} size={11}>
                {`u = ${fmt(u, 2)}`}
              </Label>
              <Label s={s} x={0} y={v / 2} dx={6} color={C.muted} size={11}>
                {`v = ${fmt(v, 2)}`}
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Old area u·v", color: C.blue, shape: "box" },
          { label: "v·Δu", color: C.orange, shape: "box" },
          { label: "u·Δv", color: C.aqua, shape: "box" },
          { label: "Δu·Δv (vanishes)", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Deep chains: vanishing and exploding gradients.
// ------------------------------------------------------------------

type Act = "sigmoid" | "tanh" | "relu";
const ACTS: Record<Act, { label: string; f: Fn1; df: Fn1 }> = {
  sigmoid: { label: "Sigmoid", f: sigmoid, df: (z) => sigmoid(z) * (1 - sigmoid(z)) },
  tanh: { label: "Tanh", f: Math.tanh, df: (z) => 1 - Math.tanh(z) ** 2 },
  relu: { label: "ReLU", f: (z) => Math.max(0, z), df: (z) => (z > 0 ? 1 : 0) },
};
const LOG_LO = -12;
const LOG_HI = 6;

export function DeepChainGradients() {
  const [act, setAct] = useState<Act>("sigmoid");
  const [w, setW] = useState(1);
  const [depth, setDepth] = useState(20);
  const [residual, setResidual] = useState(false);
  const A = ACTS[act];

  // Forward: h_k = act(w h_{k-1}) (or h + 0.2 act(...) with a residual path); local factor dh_k/dh_{k-1}.
  const factors: number[] = [];
  let hPrev = 0.5;
  for (let k = 1; k <= depth; k++) {
    const z = w * hPrev;
    const branch = A.f(z);
    factors.push(residual ? 1 + 0.2 * w * A.df(z) : w * A.df(z));
    hPrev = residual ? hPrev + 0.2 * branch : branch;
  }
  // Gradient arriving at the input of layer k: product of factors k..L.
  const grads: number[] = new Array(depth).fill(0);
  let acc = 1;
  for (let k = depth - 1; k >= 0; k--) {
    acc *= factors[k];
    grads[k] = acc;
  }
  const logs = grads.map((g) => (g === 0 ? -Infinity : Math.log10(Math.abs(g))));
  const first = logs[0];
  const verdict = !Number.isFinite(first) || first < -3 ? "vanishing" : first > 3 ? "exploding" : "healthy";
  const bars = logs.map((lg, k) => ({
    x0: k + 0.5,
    x1: k + 1.5,
    y: Math.max(LOG_LO, Math.min(LOG_HI, Number.isFinite(lg) ? lg : LOG_LO)),
    color: diverging(Math.max(-1, Math.min(1, (Number.isFinite(lg) ? lg : LOG_LO) / 6))),
    title: `Layer ${k + 1}: ${grads[k].toExponential(2)}`,
  }));

  const presets: { label: string; a: Act; w: number; r: boolean }[] = [
    { label: "Sigmoid, w = 1", a: "sigmoid", w: 1, r: false },
    { label: "Tanh, w = 3", a: "tanh", w: 3, r: false },
    { label: "ReLU, w = 1", a: "relu", w: 1, r: false },
    { label: "ReLU, w = 1.4", a: "relu", w: 1.4, r: false },
    { label: "Sigmoid + residual", a: "sigmoid", w: 1, r: true },
  ];

  return (
    <Figure
      title="Deep chains: gradients vanish or explode"
      caption={
        <>
          A chain of {depth} layers, each h ← act(w·h). By the chain rule, the gradient reaching layer k is the product of the local factors w·act′
          of every layer above it. Bars show that gradient (log scale): below the line it is shrinking, above it is growing. Factors below 1 compound
          into vanishing gradients, above 1 into explosions.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented label="Activation" value={act} onChange={setAct} options={(Object.keys(ACTS) as Act[]).map((k) => ({ value: k, label: ACTS[k].label }))} />
            <Slider label="Weight w" value={w} min={0.25} max={3} step={0.05} onChange={setW} />
            <Slider label="Depth" value={depth} min={2} max={30} step={1} onChange={setDepth} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            <Toggle label="Residual path: h ← h + 0.2·act(w·h)" checked={residual} onChange={setResidual} />
            <div className="flex-1" />
            {presets.map((p) => (
              <Button
                key={p.label}
                size="sm"
                onClick={() => {
                  setAct(p.a);
                  setW(p.w);
                  setResidual(p.r);
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <Readouts cols={3}>
            <Readout label="Local factor, last layer" value={fmt(factors[depth - 1], 3)} />
            <Readout label="Gradient at layer 1" value={grads[0] === 0 ? "0" : grads[0].toExponential(2).replace("-", "−")} color={verdict === "healthy" ? C.aqua : C.red} />
            <Readout label="Verdict" value={verdict} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {verdict === "vanishing"
          ? grads[0] === 0
            ? "The gradient is exactly zero: some ReLU is inactive (its input is negative), so nothing flows back through it. That unit is dead for this input."
            : `Vanishing: the first layer receives a gradient ${grads[0].toExponential(1)} times the size at the top. Its weights barely move, so early layers stop learning.${act === "sigmoid" ? " A sigmoid's slope is at most 0.25, so with w = 1 each layer shrinks the gradient by at least 4×." : ""}`
          : verdict === "exploding"
            ? `Exploding: each layer multiplies the gradient by about ${fmt(factors[0], 2)}, and ${depth} of those compound to ${grads[0].toExponential(1)}. Training diverges unless you clip gradients or rescale the weights.`
            : residual
              ? "With a residual path every local factor is 1 + (something small), so the product stays near 1: the identity path carries the gradient straight to the early layers."
              : "Healthy: the local factors are close to 1, so the gradient reaches the first layer at a usable size. This is why ReLU with careful initialization trains deep nets."}
      </Narration>
      <div className="mt-3">
        <Plot
          x={[0.3, depth + 0.7]}
          y={[LOG_LO, LOG_HI]}
          height={300}
          xLabel="layer (1 = closest to the input)"
          yLabel="|gradient| (log₁₀)"
          yTicks={[-12, -9, -6, -3, 0, 3, 6]}
          formatY={(v) => (v === 0 ? "1" : `1e${v}`.replace("-", "−"))}
          xTicks={niceTicks(1, depth, 6).filter((t) => Number.isInteger(t))}
          ariaLabel="Gradient magnitude by layer on a log scale"
        >
          {(s) => (
            <>
              <Bars s={s} data={bars} gap={depth > 20 ? 1 : 3} />
              <HLine s={s} y={0} color={C.ink} dash="" width={1.5} />
              <HLine s={s} y={-3} color={C.red} opacity={0.5} />
              <HLine s={s} y={3} color={C.red} opacity={0.5} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}
