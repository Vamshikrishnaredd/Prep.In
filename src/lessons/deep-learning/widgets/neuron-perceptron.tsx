"use client";

import { useMemo, useState } from "react";
import { Arrow, Dot, Label, Legend, Plot, Polyline, Seg, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { C, diverging } from "@/components/viz/colors";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { bmpDataUrl, HeatImage, probRgb, sigmoid } from "./_shared-a";

type P = [number, number];
type Pt = { x: P; y: number }; // y in {0, 1}

// ------------------------------------------------------------------
// Geometry helpers
// ------------------------------------------------------------------

/** Keep the part of a convex polygon where a·x + b·y + c >= 0 (Sutherland–Hodgman, one edge). */
function clipHalf(poly: P[], a: number, b: number, c: number): P[] {
  const out: P[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = a * p[0] + b * p[1] + c;
    const fq = a * q[0] + b * q[1] + c;
    if (fp >= 0) out.push(p);
    if (fp >= 0 !== fq >= 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

const box = (s: Scale): P[] => [
  [s.xDomain[0], s.yDomain[0]],
  [s.xDomain[1], s.yDomain[0]],
  [s.xDomain[1], s.yDomain[1]],
  [s.xDomain[0], s.yDomain[1]],
];

/** Two far-apart points on the line w1 x + w2 y + b = 0 (null if w = 0). */
function linePoints(w1: number, w2: number, b: number): [P, P] | null {
  const n2 = w1 * w1 + w2 * w2;
  if (n2 < 1e-12) return null;
  const n = Math.sqrt(n2);
  const foot: P = [(-b * w1) / n2, (-b * w2) / n2];
  const d: P = [-w2 / n, w1 / n];
  return [
    [foot[0] - 60 * d[0], foot[1] - 60 * d[1]],
    [foot[0] + 60 * d[0], foot[1] + 60 * d[1]],
  ];
}

function HalfPlanes({ s, w1, w2, b, opacity = 0.16 }: { s: Scale; w1: number; w2: number; b: number; opacity?: number }) {
  const pos = clipHalf(box(s), w1, w2, b);
  const neg = clipHalf(box(s), -w1, -w2, -b);
  return (
    <>
      {neg.length > 2 && <Polyline s={s} points={neg} closed fill={C.orange} fillOpacity={opacity} color="transparent" width={0} />}
      {pos.length > 2 && <Polyline s={s} points={pos} closed fill={C.blue} fillOpacity={opacity} color="transparent" width={0} />}
    </>
  );
}

function BoundaryLine({ s, w1, w2, b, color = C.ink, width = 2.5, dash }: { s: Scale; w1: number; w2: number; b: number; color?: string; width?: number; dash?: string }) {
  const lp = linePoints(w1, w2, b);
  if (!lp) return null;
  return <Seg s={s} x1={lp[0][0]} y1={lp[0][1]} x2={lp[1][0]} y2={lp[1][1]} color={color} width={width} dash={dash} />;
}

/** Class 1 = blue circle, class 0 = orange square, so identity doesn't rely on color alone. */
function DataMark({ s, p, label, wrong = false, r = 5.5, dim = false }: { s: Scale; p: P; label: number; wrong?: boolean; r?: number; dim?: boolean }) {
  const cx = s.x(p[0]);
  const cy = s.y(p[1]);
  return (
    <g opacity={dim ? 0.45 : 1}>
      {wrong && <circle cx={cx} cy={cy} r={r + 5} fill="none" stroke={C.red} strokeWidth={2} />}
      {label === 1 ? (
        <circle cx={cx} cy={cy} r={r} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
      ) : (
        <rect x={cx - r} y={cy - r} width={2 * r} height={2 * r} rx={1.5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
      )}
    </g>
  );
}

const CLASS_LEGEND = [
  { label: "Class 1 (ŷ = 1 side, blue)", color: C.blue, shape: "dot" as const },
  { label: "Class 0 (orange squares)", color: C.orange, shape: "box" as const },
];

// ------------------------------------------------------------------
// 1. One neuron, live: diagram + its decision line
// ------------------------------------------------------------------

const NEURON_DATA: Pt[] = (() => {
  const rng = mulberry32(21);
  const out: Pt[] = [];
  for (let i = 0; i < 10; i++) out.push({ x: [randn(rng, 1.1, 0.75), randn(rng, 0.9, 0.75)], y: 1 });
  for (let i = 0; i < 10; i++) out.push({ x: [randn(rng, -1.0, 0.75), randn(rng, -0.85, 0.75)], y: 0 });
  return out.map((p) => ({ ...p, x: [Math.max(-2.8, Math.min(2.8, p.x[0])), Math.max(-2.8, Math.min(2.8, p.x[1]))] as P }));
})();

function NeuronDiagram({ x, w, b, mode }: { x: P; w: P; b: number; mode: "step" | "sigmoid" }) {
  const z = w[0] * x[0] + w[1] * x[1] + b;
  const out = mode === "step" ? (z >= 0 ? 1 : 0) : sigmoid(z);
  const S: P = [196, 126];
  const inputs: { y: number; label: string; val: number; wv: number; wl: string }[] = [
    { y: 50, label: "x₁", val: x[0], wv: w[0], wl: "w₁" },
    { y: 126, label: "x₂", val: x[1], wv: w[1], wl: "w₂" },
    { y: 204, label: "bias", val: 1, wv: b, wl: "b" },
  ];
  // Mini activation plot inside the box.
  const bx = 252;
  const by = 100;
  const bw = 68;
  const bh = 52;
  const zx = (v: number) => bx + ((Math.max(-6, Math.min(6, v)) + 6) / 12) * bw;
  const fy = (v: number) => by + bh - 6 - v * (bh - 12);
  const curve =
    mode === "step"
      ? `M${bx},${fy(0)}H${zx(0)}V${fy(1)}H${bx + bw}`
      : Array.from({ length: 41 }, (_, i) => {
          const v = -6 + (12 * i) / 40;
          return `${i ? "L" : "M"}${zx(v).toFixed(1)},${fy(sigmoid(v)).toFixed(1)}`;
        }).join("");
  const outColor = out >= 0.5 ? C.blue : C.orange;
  return (
    <svg viewBox="0 0 400 250" role="img" aria-label="Neuron diagram: inputs times weights plus bias, summed, then passed through an activation" className="block h-auto w-full select-none">
      {inputs.map((inp, i) => {
        const x1 = 36 + 19;
        const y1 = inp.y;
        const dx = S[0] - x1;
        const dy = S[1] - y1;
        const len = Math.hypot(dx, dy);
        const x2 = S[0] - (dx / len) * 25;
        const y2 = S[1] - (dy / len) * 25;
        const mx = x1 + (x2 - x1) * 0.5;
        const my = y1 + (y2 - y1) * 0.5;
        const prod = inp.val * inp.wv;
        const txt = i === 2 ? `b = ${fmt(inp.wv, 2)}` : `${fmt(inp.val, 2)} × ${fmt(inp.wv, 2)} = ${fmt(prod, 2)}`;
        const tw = txt.length * 6.1 + 12;
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={diverging(Math.sign(inp.wv) * Math.min(1, 0.3 + Math.abs(inp.wv) / 3))} strokeWidth={1 + 2.4 * Math.min(3, Math.abs(inp.wv))} strokeLinecap="round" />
            <rect x={mx - tw / 2} y={my - 10} width={tw} height={19} rx={9.5} fill="#fff" stroke={C.grid} />
            <text x={mx} y={my + 4} textAnchor="middle" fontSize={11} fontFamily="ui-monospace, monospace" fill={C.ink}>
              {txt}
            </text>
            <circle cx={36} cy={inp.y} r={19} fill={i === 2 ? C.panel : "#fff"} stroke={C.faint} />
            <text x={36} y={inp.y + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.ink} fontFamily="ui-monospace, monospace">
              {i === 2 ? "1" : fmt(inp.val, 2)}
            </text>
            <text x={36} y={inp.y - 24} textAnchor="middle" fontSize={11} fill={C.muted}>
              {inp.label}
            </text>
          </g>
        );
      })}
      <circle cx={S[0]} cy={S[1]} r={25} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
      <text x={S[0]} y={S[1] + 7} textAnchor="middle" fontSize={22} fill={C.ink}>
        Σ
      </text>
      <text x={S[0]} y={S[1] + 46} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="ui-monospace, monospace" fill={C.ink}>
        z = {fmt(z, 2)}
      </text>
      <line x1={S[0] + 25} y1={S[1]} x2={bx} y2={S[1]} stroke={C.faint} strokeWidth={2} />
      <rect x={bx} y={by} width={bw} height={bh} rx={8} fill="#fff" stroke={C.faint} />
      <line x1={zx(0)} y1={by + 4} x2={zx(0)} y2={by + bh - 4} stroke={C.grid} />
      <path d={curve} fill="none" stroke={C.violet} strokeWidth={2} />
      <circle cx={zx(z)} cy={fy(out)} r={4.5} fill={C.violet} stroke="#fff" strokeWidth={1.5} />
      <text x={bx + bw / 2} y={by - 8} textAnchor="middle" fontSize={11} fill={C.muted}>
        {mode === "step" ? "step(z)" : "σ(z)"}
      </text>
      <line x1={bx + bw} y1={S[1]} x2={346} y2={S[1]} stroke={C.faint} strokeWidth={2} />
      <circle cx={366} cy={S[1]} r={20} fill={outColor} fillOpacity={0.15 + 0.6 * Math.abs(out - 0.5) * 2} stroke={outColor} strokeWidth={1.5} />
      <text x={366} y={S[1] + 4} textAnchor="middle" fontSize={11.5} fontWeight={700} fontFamily="ui-monospace, monospace" fill={C.ink}>
        {mode === "step" ? String(out) : fmt(out, 2)}
      </text>
      <text x={366} y={S[1] - 26} textAnchor="middle" fontSize={11} fill={C.muted}>
        ŷ
      </text>
    </svg>
  );
}

export function NeuronPlayground() {
  const [w1, setW1] = useState(0.6);
  const [w2, setW2] = useState(-1.2);
  const [b, setB] = useState(0.4);
  const [q, setQ] = useState<P>([1.4, 0.8]);
  const [mode, setMode] = useState<"step" | "sigmoid">("step");

  const z = w1 * q[0] + w2 * q[1] + b;
  const norm = Math.hypot(w1, w2);
  const correct = NEURON_DATA.filter((p) => (w1 * p.x[0] + w2 * p.x[1] + b >= 0 ? 1 : 0) === p.y).length;
  const heat = useMemo(() => {
    if (mode !== "sigmoid") return "";
    const n = 64;
    const lo = -3;
    const hi = 3;
    return bmpDataUrl(n, n, (i, j) => {
      const x = lo + ((i + 0.5) * (hi - lo)) / n;
      const y = hi - ((j + 0.5) * (hi - lo)) / n;
      return probRgb(sigmoid(w1 * x + w2 * y + b), 0.55);
    });
  }, [mode, w1, w2, b]);

  const canDouble = Math.max(Math.abs(w1), Math.abs(w2)) * 2 <= 6 && Math.abs(b) * 2 <= 8;
  const foot: P = norm > 1e-9 ? [(-b * w1) / (norm * norm), (-b * w2) / (norm * norm)] : [0, 0];
  const arrowLen = 1.1;

  const msg =
    correct === NEURON_DATA.length
      ? `All ${NEURON_DATA.length} points are on the correct side. Now press ×2: the line stays where it is, but with sigmoid the change across it gets sharper.`
      : `The line is where the total z = w₁x₁ + w₂x₂ + b is 0. ${correct} of ${NEURON_DATA.length} points are on the correct side. Turn the line with w₁ and w₂, and slide it with b.`;

  return (
    <Figure
      title="One neuron, two pictures"
      caption={
        <>
          Left: the neuron multiplies each input by its weight, adds the bias, and turns the total into an output. Right: the same neuron as a line,
          with one input on each axis. <strong>Drag the black point</strong> to try other inputs. z changes sign exactly as the point crosses the
          line. The arrow is the weight vector w: it is at a right angle to the line and points to the side that outputs 1.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="w₁" value={w1} min={-6} max={6} step={0.05} onChange={setW1} format={(v) => fmt(v, 2)} />
            <Slider label="w₂" value={w2} min={-6} max={6} step={0.05} onChange={setW2} format={(v) => fmt(v, 2)} />
            <Slider label="bias b" value={b} min={-8} max={8} step={0.05} onChange={setB} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="z at the point" value={fmt(z, 2)} />
            <Readout label="Output ŷ" value={mode === "step" ? (z >= 0 ? "1" : "0") : fmt(sigmoid(z), 3)} />
            <Readout label="Distance to line" value={norm > 1e-9 ? fmt(z / norm, 2) : "—"} sub="z ÷ length of w" />
            <Readout label="Correct" value={`${correct} / ${NEURON_DATA.length}`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              size="sm"
              value={mode}
              onChange={setMode}
              options={[
                { value: "step", label: "Step (perceptron)" },
                { value: "sigmoid", label: "Sigmoid" },
              ]}
            />
            <div className="flex-1" />
            <Button
              size="sm"
              disabled={!canDouble}
              onClick={() => {
                setW1(w1 * 2);
                setW2(w2 * 2);
                setB(b * 2);
              }}
            >
              ×2 (w and b)
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setW1(w1 / 2);
                setW2(w2 / 2);
                setB(b / 2);
              }}
            >
              ÷2
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setW1(-w1);
                setW2(-w2);
                setB(-b);
              }}
            >
              Negate
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setW1(0.6);
                setW2(-1.2);
                setB(0.4);
                setQ([1.4, 0.8]);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid items-center gap-4 md:grid-cols-2">
        <NeuronDiagram x={q} w={[w1, w2]} b={b} mode={mode} />
        <Plot x={[-3, 3]} y={[-3, 3]} equal height={330} width={360} xLabel="x₁" yLabel="x₂" ariaLabel="Input space with the neuron's decision line">
          {(s) => (
            <>
              {mode === "sigmoid" ? <HeatImage s={s} href={heat} x={[-3, 3]} y={[-3, 3]} /> : <HalfPlanes s={s} w1={w1} w2={w2} b={b} />}
              <BoundaryLine s={s} w1={w1} w2={w2} b={b} />
              {norm > 1e-9 && (
                <Arrow s={s} from={foot} to={[foot[0] + (arrowLen * w1) / norm, foot[1] + (arrowLen * w2) / norm]} color={C.violet} width={2.5} label="w" />
              )}
              {NEURON_DATA.map((p, i) => (
                <DataMark key={i} s={s} p={p.x} label={p.y} wrong={(w1 * p.x[0] + w2 * p.x[1] + b >= 0 ? 1 : 0) !== p.y} />
              ))}
              <DragPoint s={s} x={q[0]} y={q[1]} label="Input point x" color={C.ink} r={7} onChange={(nx, ny) => setQ([nx, ny])} />
            </>
          )}
        </Plot>
      </div>
      <Legend className="mt-2" items={[...CLASS_LEGEND, { label: "Weight vector w", color: C.violet }, { label: "Misclassified", color: C.red, shape: "dot" }]} />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The perceptron learning rule, one update at a time
// ------------------------------------------------------------------

const TRAIN_BASE: Pt[] = (() => {
  const rng = mulberry32(11);
  const ws: P = [0.8, 1];
  const bs = -0.2;
  const n = Math.hypot(ws[0], ws[1]);
  const out: Pt[] = [];
  while (out.length < 18) {
    const x: P = [-2.5 + 5 * rng(), -2.5 + 5 * rng()];
    const d = (ws[0] * x[0] + ws[1] * x[1] + bs) / n;
    if (Math.abs(d) < 0.2) continue;
    out.push({ x, y: d > 0 ? 1 : 0 });
  }
  return out;
})();
const TRAIN_NOISY: Pt[] = [...TRAIN_BASE, { x: [-1.7, -0.9], y: 1 }, { x: [1.3, 1.6], y: 0 }];

type TraceStep =
  | { kind: "start"; w: P; b: number }
  | { kind: "update"; idx: number; epoch: number; z: number; wPrev: P; bPrev: number; w: P; b: number; skipped: number; errsInEpoch: number }
  | { kind: "done"; epoch: number; w: P; b: number }
  | { kind: "gave-up"; epoch: number; w: P; b: number };

const W0: P = [0.3, -1.2];
const B0 = 1;

function perceptronTrace(pts: Pt[], eta: number, maxUpdates = 30) {
  const steps: TraceStep[] = [{ kind: "start", w: W0, b: B0 }];
  const errorsPerEpoch: number[] = [];
  let w: P = W0;
  let b = B0;
  let updates = 0;
  let skipped = 0;
  for (let epoch = 1; epoch <= 40; epoch++) {
    let errs = 0;
    for (let i = 0; i < pts.length; i++) {
      const y = pts[i].y === 1 ? 1 : -1;
      const x = pts[i].x;
      const z = w[0] * x[0] + w[1] * x[1] + b;
      if (y * z <= 0) {
        errs++;
        const nw: P = [w[0] + eta * y * x[0], w[1] + eta * y * x[1]];
        const nb = b + eta * y;
        steps.push({ kind: "update", idx: i, epoch, z, wPrev: w, bPrev: b, w: nw, b: nb, skipped, errsInEpoch: errs });
        w = nw;
        b = nb;
        skipped = 0;
        updates++;
        if (updates >= maxUpdates) {
          errorsPerEpoch.push(errs);
          steps.push({ kind: "gave-up", epoch, w, b });
          return { steps, errorsPerEpoch };
        }
      } else skipped++;
    }
    errorsPerEpoch.push(errs);
    if (errs === 0) {
      steps.push({ kind: "done", epoch, w, b });
      break;
    }
    skipped = 0;
  }
  return { steps, errorsPerEpoch };
}

export function PerceptronTrainer() {
  const [noisy, setNoisy] = useState(false);
  const [eta, setEta] = useState(0.5);
  const pts = noisy ? TRAIN_NOISY : TRAIN_BASE;
  const trace = useMemo(() => perceptronTrace(pts, eta), [pts, eta]);
  const st = useStepper(trace.steps.length, { interval: 1100 });
  const cur = trace.steps[st.i];

  // The drawn line glides toward the current step's (w, b).
  const [shown, setShown] = useState<[number, number, number]>([W0[0], W0[1], B0]);
  const target: [number, number, number] = [cur.w[0], cur.w[1], cur.b];
  const gap = Math.abs(shown[0] - target[0]) + Math.abs(shown[1] - target[1]) + Math.abs(shown[2] - target[2]);
  useAnimationFrame(gap > 1e-3, (dt) => {
    const k = 1 - Math.exp(-dt * 9);
    const next: [number, number, number] = [shown[0] + (target[0] - shown[0]) * k, shown[1] + (target[1] - shown[1]) * k, shown[2] + (target[2] - shown[2]) * k];
    const g = Math.abs(next[0] - target[0]) + Math.abs(next[1] - target[1]) + Math.abs(next[2] - target[2]);
    setShown(g < 1e-3 ? target : next);
  });

  const updatesSoFar = trace.steps.slice(0, st.i + 1).filter((s) => s.kind === "update").length;
  const epochNow = cur.kind === "start" ? 0 : cur.epoch;
  // Mistakes per epoch, as far as the stepper has revealed.
  const errBars = trace.errorsPerEpoch.map((e, k) => {
    const ep = k + 1;
    if (ep < epochNow) return e;
    if (ep > epochNow) return null;
    if (cur.kind === "update") return cur.errsInEpoch;
    return e;
  });
  const maxErr = Math.max(1, ...trace.errorsPerEpoch);
  const mistakesNow = pts.filter((p) => (cur.w[0] * p.x[0] + cur.w[1] * p.x[1] + cur.b >= 0 ? 1 : 0) !== p.y).length;

  let text: string;
  if (cur.kind === "start") {
    text = `Start from any line: w = (${fmt(W0[0], 1)}, ${fmt(W0[1], 1)}), b = ${fmt(B0, 1)}. The perceptron looks at the points one by one and reacts only to mistakes. Press Next.`;
  } else if (cur.kind === "update") {
    const p = pts[cur.idx];
    const ys = p.y === 1 ? "+1" : "−1";
    text = `Epoch ${cur.epoch}${cur.skipped ? `, ${cur.skipped} point${cur.skipped > 1 ? "s" : ""} already correct` : ""}. Point #${cur.idx + 1} (label ${ys}) has z = ${fmt(cur.z, 2)}: wrong side. Nudge: w ← w ${p.y === 1 ? "+" : "−"} η·x = (${fmt(cur.w[0], 2)}, ${fmt(cur.w[1], 2)}), b ← b ${p.y === 1 ? "+" : "−"} η = ${fmt(cur.b, 2)}. The line moves towards fixing this point.`;
  } else if (cur.kind === "done") {
    text = `Epoch ${cur.epoch} had zero mistakes, so training stops. Every point is on its correct side after ${updatesSoFar} updates. Any line that splits the classes will do: the perceptron does not look for the “best” one.`;
  } else {
    text = `Still making mistakes after ${updatesSoFar} updates. With two wrongly labelled points no line can split the classes, so the perceptron never settles: each fix breaks something else. Real fixes: keep the best weights seen (pocket algorithm), or use a smoother score of wrongness (log loss, hinge loss).`;
  }

  const hi = cur.kind === "update" ? cur.idx : -1;
  const yHi = cur.kind === "update" ? (pts[cur.idx].y === 1 ? 1 : -1) : 1;

  return (
    <Figure
      title="Watch the perceptron learn"
      caption={
        <>
          The rule: if a point is on the wrong side, add <em>η·y·x</em> to w and <em>η·y</em> to b (y is +1 or −1, η is the step size). The dashed
          line is the line before the nudge, and the violet arrow is the nudge <em>η·y·x</em>. Switch on the two wrongly labelled points to see what
          happens when no line can split the classes.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} label={`Step ${st.i + 1} of ${trace.steps.length} · ${updatesSoFar} updates`} />
          <ControlGrid cols={2}>
            <Slider label="Learning rate η" value={eta} min={0.1} max={2} step={0.1} onChange={setEta} format={(v) => fmt(v, 1)} hint="How big each nudge to w and b is." />
            <div className="flex items-center">
              <Toggle label="Add 2 wrongly labelled points (no line works)" checked={noisy} onChange={setNoisy} />
            </div>
          </ControlGrid>
        </div>
      }
    >
      <Narration>{text}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Plot x={[-3, 3]} y={[-3, 3]} equal height={360} width={380} xLabel="x₁" yLabel="x₂" ariaLabel="Data and the perceptron's current line">
          {(s) => (
            <>
              <HalfPlanes s={s} w1={shown[0]} w2={shown[1]} b={shown[2]} opacity={0.14} />
              {cur.kind === "update" && <BoundaryLine s={s} w1={cur.wPrev[0]} w2={cur.wPrev[1]} b={cur.bPrev} color={C.muted} width={1.5} dash="5 5" />}
              <BoundaryLine s={s} w1={shown[0]} w2={shown[1]} b={shown[2]} />
              {cur.kind === "update" && (
                <Arrow s={s} from={[0, 0]} to={[yHi * eta * pts[hi].x[0], yHi * eta * pts[hi].x[1]]} color={C.violet} width={2.25} label={yHi > 0 ? "+ηx" : "−ηx"} />
              )}
              {pts.map((p, i) => (
                <DataMark
                  key={`${noisy}-${i}`}
                  s={s}
                  p={p.x}
                  label={p.y}
                  r={i === hi ? 7 : 5.5}
                  wrong={(cur.w[0] * p.x[0] + cur.w[1] * p.x[1] + cur.b >= 0 ? 1 : 0) !== p.y}
                />
              ))}
              {hi >= 0 && (
                <circle key={`ring${st.i}`} className="pi-pop" cx={s.x(pts[hi].x[0])} cy={s.y(pts[hi].x[1])} r={13} fill="none" stroke={C.violet} strokeWidth={2.5} />
              )}
            </>
          )}
        </Plot>
        <div className="flex flex-col gap-3">
          <Readouts cols={2}>
            <Readout label="Epoch" value={epochNow} />
            <Readout label="Misclassified now" value={mistakesNow} color={mistakesNow ? C.red : C.aqua} />
            <Readout label="w" value={`(${fmt(cur.w[0], 2)}, ${fmt(cur.w[1], 2)})`} />
            <Readout label="b" value={fmt(cur.b, 2)} />
          </Readouts>
          <div>
            <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">Mistakes per pass (epoch)</div>
            <div className="flex h-24 items-end gap-1 rounded-xl border border-zinc-200 bg-white p-2">
              {errBars.map((e, k) => (
                <div key={k} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5" style={{ height: "100%" }}>
                  <span className="font-mono text-[10px] text-zinc-500">{e ?? ""}</span>
                  <div
                    className="w-full rounded-t-[3px] transition-[height] duration-300"
                    style={{ height: e === null ? 0 : `${Math.max(e === 0 ? 3 : 8, (e / maxErr) * 62)}px`, background: e === 0 ? C.aqua : C.orange, opacity: e === null ? 0 : 1 }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500">One bar per pass over the data. A 0 bar means it is done.</div>
          </div>
        </div>
      </div>
      <Legend className="mt-2" items={[...CLASS_LEGEND, { label: "Line before update", color: C.muted, dash: true }, { label: "Correction η·y·x", color: C.violet }]} />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Margin vs number of mistakes (perceptron convergence theorem)
// ------------------------------------------------------------------

const U_TRUE: P = [Math.cos(0.6), Math.sin(0.6)];
const U_ALONG: P = [-U_TRUE[1], U_TRUE[0]];

/** n points separable through the origin by U_TRUE, all at distance >= gamma, inside the unit disk. */
function marginData(seed: number, gamma: number, n = 40): Pt[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    const t = -0.8 + 1.6 * rng();
    const d = (i % 2 ? 1 : -1) * (gamma + 0.25 * rng() ** 2);
    return { x: [t * U_ALONG[0] + d * U_TRUE[0], t * U_ALONG[1] + d * U_TRUE[1]] as P, y: d > 0 ? 1 : 0 };
  });
}

/** Perceptron through the origin (no bias) from w = 0. Returns the mistake count and final w. */
function runPerceptron(pts: Pt[]) {
  let w: P = [0, 0];
  let mistakes = 0;
  for (let epoch = 0; epoch < 5000; epoch++) {
    let errs = 0;
    for (const p of pts) {
      const y = p.y === 1 ? 1 : -1;
      if (y * (w[0] * p.x[0] + w[1] * p.x[1]) <= 0) {
        w = [w[0] + y * p.x[0], w[1] + y * p.x[1]];
        errs++;
      }
    }
    mistakes += errs;
    if (errs === 0) break;
  }
  const R = Math.max(...pts.map((p) => Math.hypot(p.x[0], p.x[1])));
  const gamma = Math.min(...pts.map((p) => Math.abs(U_TRUE[0] * p.x[0] + U_TRUE[1] * p.x[1])));
  return { w, mistakes, R, gamma, bound: (R / gamma) ** 2 };
}

const GAMMAS = [0.005, 0.008, 0.012, 0.02, 0.03, 0.045, 0.07, 0.1, 0.15, 0.22, 0.35];
const LG_TICKS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2].map(Math.log10);

export function MarginMistakes() {
  const [lgGamma, setLgGamma] = useState(Math.log10(0.1));
  const gamma = 10 ** lgGamma;
  const [seed, setSeed] = useState(4);
  const pts = useMemo(() => marginData(seed, gamma), [seed, gamma]);
  const run = useMemo(() => runPerceptron(pts), [pts]);
  const curve = useMemo(
    () =>
      GAMMAS.map((g) => {
        const runs = Array.from({ length: 12 }, (_, k) => runPerceptron(marginData(seed * 31 + k + 1, g)));
        return { g, mean: runs.reduce((a, r) => a + r.mistakes, 0) / runs.length, worst: Math.max(...runs.map((r) => r.mistakes)) };
      }),
    [seed],
  );
  const lg = (v: number) => Math.log10(Math.max(1, v));

  return (
    <Figure
      title="Narrower gap, more mistakes"
      caption={
        <>
          In every dataset here a line through (0, 0) splits the classes, with a margin of at least γ on each side (the white band). The perceptron
          starts from w = 0. The theorem promises at most (R/γ)² mistakes, in any order of the data. Make γ smaller and watch the mistakes and the
          cap grow. Right: averages over 12 random datasets per margin, on a log scale (each step up is 10 times more).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Margin γ (log scale)" value={lgGamma} min={Math.log10(0.005)} max={Math.log10(0.35)} step={0.01} onChange={setLgGamma} format={(v) => fmt(10 ** v, 3)} />
            <Readouts cols={3}>
              <Readout label="Mistakes" value={run.mistakes} color={C.orange} />
              <Readout label="Bound (R/γ)²" value={fmt(run.bound, 0)} color={C.violet} />
              <Readout label="Actual γ" value={fmt(run.gamma, 3)} />
            </Readouts>
          </ControlGrid>
          <div className="flex justify-end">
            <Button onClick={() => setSeed(newSeed())}>New random datasets</Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[-1.05, 1.05]} y={[-1.05, 1.05]} equal width={380} height={340} xLabel="x₁" yLabel="x₂" ariaLabel="Separable data with a margin band and the learned line">
          {(s) => {
            const d: P = [-U_TRUE[1], U_TRUE[0]];
            const band = [
              [U_TRUE[0] * gamma - 3 * d[0], U_TRUE[1] * gamma - 3 * d[1]],
              [U_TRUE[0] * gamma + 3 * d[0], U_TRUE[1] * gamma + 3 * d[1]],
              [-U_TRUE[0] * gamma + 3 * d[0], -U_TRUE[1] * gamma + 3 * d[1]],
              [-U_TRUE[0] * gamma - 3 * d[0], -U_TRUE[1] * gamma - 3 * d[1]],
            ] as P[];
            return (
              <>
                <HalfPlanes s={s} w1={run.w[0]} w2={run.w[1]} b={0} opacity={0.12} />
                <Polyline s={s} points={band} closed fill="#ffffff" fillOpacity={0.85} color={C.faint} width={1} dash="3 4" />
                <BoundaryLine s={s} w1={U_TRUE[0]} w2={U_TRUE[1]} b={0} color={C.faint} width={1.5} dash="6 5" />
                <BoundaryLine s={s} w1={run.w[0]} w2={run.w[1]} b={0} />
                <circle cx={s.x(0)} cy={s.y(0)} r={s.kx * 1} fill="none" stroke={C.grid} strokeWidth={1.5} />
                {pts.map((p, i) => (
                  <DataMark key={i} s={s} p={p.x} label={p.y} r={4.5} />
                ))}
              </>
            );
          }}
        </Plot>
        <Plot
          x={[Math.log10(0.004), Math.log10(0.4)]}
          y={[0, 4.2]}
          width={380}
          height={340}
          xLabel="margin γ (log scale)"
          yLabel="mistakes (log scale)"
          xTicks={LG_TICKS}
          yTicks={[0, 1, 2, 3, 4]}
          formatX={(v) => String(+(10 ** v).toPrecision(1))}
          formatY={(v) => String(Math.round(10 ** v))}
          ariaLabel="Mistakes versus margin, with the theoretical bound, both on log scales"
        >
          {(s) => (
            <>
              <Polyline s={s} points={GAMMAS.map((g) => [Math.log10(g), lg(1 / (g * g))] as P)} color={C.violet} width={2} dash="6 4" />
              <Polyline s={s} points={curve.map((c) => [Math.log10(c.g), lg(c.mean)] as P)} color={C.orange} width={2.25} />
              {curve.map((c) => (
                <Dot key={c.g} s={s} x={Math.log10(c.g)} y={lg(c.mean)} r={3.5} color={C.orange} />
              ))}
              <Seg s={s} x1={lgGamma} x2={lgGamma} y1={0} y2={4.2} color={C.ink} width={1} dash="3 3" />
              <Dot s={s} x={lgGamma} y={lg(run.mistakes)} r={6} color={C.ink} />
              <Label s={s} x={Math.log10(0.05)} y={lg(1 / 0.0025) + 0.25} color={C.violet}>
                bound 1/γ²
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          ...CLASS_LEGEND,
          { label: "True separator", color: C.faint, dash: true },
          { label: "Mean mistakes", color: C.orange },
          { label: "Bound (R ≤ 1)", color: C.violet, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Separate it yourself: AND, OR, NAND, XOR
// ------------------------------------------------------------------

type Gate = "AND" | "OR" | "NAND" | "XOR";
const CORNERS: P[] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];
const TRUTH: Record<Gate, number[]> = {
  AND: [0, 0, 0, 1],
  OR: [0, 1, 1, 1],
  NAND: [1, 1, 1, 0],
  XOR: [0, 1, 1, 0],
};

/** Line through P and Q as (w1, w2, b), with the positive side to the left of P→Q. */
function lineFrom(p: P, q: P): [number, number, number] {
  const w1 = -(q[1] - p[1]);
  const w2 = q[0] - p[0];
  return [w1, w2, -(w1 * p[0] + w2 * p[1])];
}

const side = (l: [number, number, number], x: P) => (l[0] * x[0] + l[1] * x[1] + l[2] >= 0 ? 1 : 0);

/** Best orientation choice(s) for one or two lines; returns predictions and the chosen signs. */
function classify(lines: [number, number, number][], targets: number[]) {
  const combos = lines.length === 1 ? [[1], [-1]] : [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  let best = { score: -1, signs: combos[0], preds: [0, 0, 0, 0] };
  for (const sg of combos) {
    const oriented = lines.map((l, k) => l.map((v) => v * sg[k]) as [number, number, number]);
    const preds = CORNERS.map((c) => (oriented.every((l) => side(l, c) === 1) ? 1 : 0));
    const score = preds.filter((p, i) => p === targets[i]).length;
    if (score > best.score) best = { score, signs: sg, preds };
  }
  return best;
}

const START_ONE: [P, P] = [
  [-0.3, 1.2],
  [1.3, 0.2],
];
const START_TWO: [P, P, P, P] = [
  [-0.4, 0.9],
  [1.0, -0.4],
  [0.2, 1.4],
  [1.4, 0.4],
];

export function SeparateItYourself() {
  const [gate, setGate] = useState<Gate>("AND");
  const [two, setTwo] = useState(false);
  const [h, setH] = useState<P[]>([...START_ONE, ...START_TWO.slice(2)]);
  const [proof, setProof] = useState(false);

  const targets = TRUTH[gate];
  const lineA = lineFrom(h[0], h[1]);
  const lineB = lineFrom(h[2], h[3]);
  const lines = two ? [lineA, lineB] : [lineA];
  const best = classify(lines, targets);
  const oriented = lines.map((l, k) => l.map((v) => v * best.signs[k]) as [number, number, number]);

  function solve() {
    if (!two) {
      const sol: Record<Gate, [P, P]> = {
        AND: [
          [1.75, -0.25],
          [-0.25, 1.75],
        ],
        OR: [
          [0.75, -0.25],
          [-0.25, 0.75],
        ],
        NAND: [
          [1.75, -0.25],
          [-0.25, 1.75],
        ],
        XOR: [
          [0.75, -0.25],
          [-0.25, 0.75],
        ],
      };
      setH([...sol[gate], h[2], h[3]]);
      if (gate === "XOR") setProof(true);
    } else {
      // OR line (x1 + x2 = 0.5) and NAND line (x1 + x2 = 1.5): XOR = AND of the two.
      setH([
        [0.75, -0.25],
        [-0.25, 0.75],
        [-0.25, 1.75],
        [1.75, -0.25],
      ]);
    }
  }

  const solved = best.score === 4;
  const msg = solved
    ? two
      ? gate === "XOR"
        ? "4 / 4 with two neurons. One line is OR (x₁ + x₂ > 0.5), the other is NAND (x₁ + x₂ < 1.5); the output neuron ANDs them. The first two neurons form a hidden layer."
        : "4 / 4. Two lines can do anything one line can (and more)."
      : `4 / 4: ${gate} is linearly separable (one straight line splits it), so a single perceptron can do it.`
    : gate === "XOR" && !two
      ? best.score === 3
        ? "3 / 4. That's the best any single line can do for XOR. Press “Why not 4?” for the proof, or switch on a second neuron."
        : `${best.score} / 4. Try to put the two blue corners on one side and the two orange corners on the other...`
      : `${best.score} / 4 correct. Drag the handles to move the line${two ? "s" : ""}. (Which side counts as 1 is chosen automatically.)`;

  return (
    <Figure
      title="Challenge: split them yourself"
      caption={
        <>
          Each corner is a pair of inputs (x₁, x₂), each 0 or 1. Its colour is the answer the rule wants. One neuron can draw only one straight line.
          AND, OR and NAND (not both) are easy. Try XOR for as long as you like. Then add a second neuron and combine the two sides.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Rule"
              value={gate}
              onChange={(g) => {
                setGate(g);
                setProof(false);
              }}
              options={(["AND", "OR", "NAND", "XOR"] as Gate[]).map((g) => ({ value: g, label: g }))}
            />
            <Toggle label="Two neurons + AND (hidden layer)" checked={two} onChange={setTwo} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setH([...START_ONE, ...START_TWO.slice(2)])}>
              Reset
            </Button>
            <div className="flex-1" />
            {gate === "XOR" && !two && <Button onClick={() => setProof(!proof)}>{proof ? "Hide proof" : "Why not 4?"}</Button>}
            <Button variant="primary" onClick={solve}>
              Show a solution
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Plot x={[-0.5, 1.5]} y={[-0.5, 1.5]} equal width={380} height={360} xLabel="x₁" yLabel="x₂" xTicks={[0, 1]} yTicks={[0, 1]} ariaLabel="Four boolean inputs and draggable decision lines">
          {(s) => {
            const region = oriented.reduce<P[]>((poly, l) => clipHalf(poly, l[0], l[1], l[2]), box(s));
            return (
              <>
                <Polyline s={s} points={box(s)} closed fill={C.orange} fillOpacity={0.13} color="transparent" width={0} />
                {region.length > 2 && <Polyline s={s} points={region} closed fill={C.blue} fillOpacity={0.2} color="transparent" width={0} />}
                <BoundaryLine s={s} w1={lineA[0]} w2={lineA[1]} b={lineA[2]} color={C.ink} />
                {two && <BoundaryLine s={s} w1={lineB[0]} w2={lineB[1]} b={lineB[2]} color={C.violet} />}
                {CORNERS.map((c, i) => (
                  <g key={i}>
                    <DataMark s={s} p={c} label={targets[i]} r={10} wrong={best.preds[i] !== targets[i]} />
                    <Label s={s} x={c[0]} y={c[1]} dx={14} dy={-12} size={11} color={C.muted}>
                      ({c[0]},{c[1]})
                    </Label>
                  </g>
                ))}
                <DragPoint s={s} x={h[0][0]} y={h[0][1]} label="Line 1, handle A" color={C.ink} r={6} onChange={(x, y) => setH(h.map((p, k) => (k === 0 ? [x, y] : p)))} />
                <DragPoint s={s} x={h[1][0]} y={h[1][1]} label="Line 1, handle B" color={C.ink} r={6} onChange={(x, y) => setH(h.map((p, k) => (k === 1 ? [x, y] : p)))} />
                {two && (
                  <>
                    <DragPoint s={s} x={h[2][0]} y={h[2][1]} label="Line 2, handle A" color={C.violet} r={6} onChange={(x, y) => setH(h.map((p, k) => (k === 2 ? [x, y] : p)))} />
                    <DragPoint s={s} x={h[3][0]} y={h[3][1]} label="Line 2, handle B" color={C.violet} r={6} onChange={(x, y) => setH(h.map((p, k) => (k === 3 ? [x, y] : p)))} />
                  </>
                )}
              </>
            );
          }}
        </Plot>
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <table className="w-full text-center font-mono text-[13px]">
              <thead className="bg-zinc-50 text-[11px] uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="py-1.5">x₁</th>
                  <th>x₂</th>
                  <th>{gate}</th>
                  <th>ŷ</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {CORNERS.map((c, i) => {
                  const ok = best.preds[i] === targets[i];
                  return (
                    <tr key={i} className="border-t border-zinc-100">
                      <td className="py-1.5">{c[0]}</td>
                      <td>{c[1]}</td>
                      <td className="font-semibold" style={{ color: targets[i] ? C.blue : C.orange }}>
                        {targets[i]}
                      </td>
                      <td>{best.preds[i]}</td>
                      <td className={ok ? "text-emerald-600" : "text-rose-600"}>{ok ? "✓" : "✗"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div
            className={`rounded-xl px-3 py-2 text-center text-sm font-semibold transition-colors ${solved ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-zinc-50 text-zinc-700 ring-1 ring-zinc-200"}`}
          >
            Score: {best.score} / 4 {solved ? "✓" : ""}
          </div>
          {proof && gate === "XOR" && !two && (
            <div className="pi-pop rounded-xl bg-amber-50 px-3 py-2.5 text-[13px] leading-relaxed text-amber-950 ring-1 ring-amber-200">
              Suppose ŷ = 1 when w₁x₁ + w₂x₂ + b &gt; 0. XOR needs:
              <div className="my-1.5 font-mono text-[12px] leading-5">
                (0,0)→0: b ≤ 0<br />
                (1,0)→1: w₁ + b &gt; 0<br />
                (0,1)→1: w₂ + b &gt; 0<br />
                (1,1)→0: w₁ + w₂ + b ≤ 0
              </div>
              Add the middle two: w₁ + w₂ + 2b &gt; 0, so w₁ + w₂ + b &gt; −b ≥ 0. That contradicts the last line. No weights exist.
            </div>
          )}
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Output 1", color: C.blue, shape: "dot" },
          { label: "Output 0", color: C.orange, shape: "box" },
          { label: "Neuron 1", color: C.ink },
          ...(two ? [{ label: "Neuron 2", color: C.violet }] : []),
        ]}
      />
    </Figure>
  );
}
