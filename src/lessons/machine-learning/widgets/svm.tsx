"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Plot, ParamPath, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C, mix } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32, randn, type Rng } from "@/lib/rng";
import { ClassMark, RegionFill, contourPath, evalGrid } from "./_shared-b";

// ------------------------------------------------------------------
// Shared: points, labels, and a small SMO solver for the SVM dual
// ------------------------------------------------------------------

type Pt = { x: number; y: number; c: number };
/** Class 0 (blue) is +1, class 1 (orange) is -1. */
const lab = (c: number) => (c === 0 ? 1 : -1);
const CLS = [C.blue, C.orange] as const;

/**
 * Sequential minimal optimisation (maximal-violating-pair rule) for
 *   min_a  1/2 a'Qa - sum(a)   s.t.  0 <= a_i <= C,  sum(a_i y_i) = 0,   Q_ij = y_i y_j K_ij.
 * Returns the multipliers and the bias b so that f(x) = sum_k a_k y_k K(x_k, x) + b.
 */
function smo(K: number[][], y: number[], Cc: number, eps = 1e-4, maxIter = 100000) {
  const n = y.length;
  const a = new Array<number>(n).fill(0);
  const G = new Array<number>(n).fill(-1);
  let m = 0;
  let M = 0;
  for (let it = 0; it < maxIter; it++) {
    let i = -1;
    let j = -1;
    m = -Infinity;
    M = Infinity;
    for (let t = 0; t < n; t++) {
      const v = -y[t] * G[t];
      const up = y[t] === 1 ? a[t] < Cc : a[t] > 0;
      const low = y[t] === 1 ? a[t] > 0 : a[t] < Cc;
      if (up && v > m) {
        m = v;
        i = t;
      }
      if (low && v < M) {
        M = v;
        j = t;
      }
    }
    if (i < 0 || j < 0 || m - M < eps) break;
    const quad = Math.max(K[i][i] + K[j][j] - 2 * K[i][j], 1e-12);
    let d = (m - M) / quad;
    d = Math.min(d, y[i] === 1 ? Cc - a[i] : a[i], y[j] === 1 ? a[j] : Cc - a[j]);
    a[i] += y[i] * d;
    a[j] -= y[j] * d;
    for (const t of [i, j]) {
      if (a[t] < 1e-12) a[t] = 0;
      else if (Cc - a[t] < 1e-12) a[t] = Cc;
    }
    for (let t = 0; t < n; t++) G[t] += y[t] * d * (K[t][i] - K[t][j]);
  }
  const b = Number.isFinite(m) && Number.isFinite(M) ? (m + M) / 2 : Number.isFinite(m) ? m : Number.isFinite(M) ? M : 0;
  return { a, b };
}

type Kern = (p: Pt, q: Pt) => number;
const linearK: Kern = (p, q) => p.x * q.x + p.y * q.y;
const rbfK = (g: number): Kern => (p, q) => Math.exp(-g * ((p.x - q.x) ** 2 + (p.y - q.y) ** 2));

type Model = { sv: { x: number; y: number; w: number }[]; b: number; kern: "linear" | "rbf"; g: number; a: number[] };

function trainSvm(pts: readonly Pt[], Cc: number, kern: "linear" | "rbf", g = 1, eps = 1e-4): Model {
  const y = pts.map((p) => lab(p.c));
  const k = kern === "linear" ? linearK : rbfK(g);
  const K = pts.map((p) => pts.map((q) => k(p, q)));
  const { a, b } = smo(K, y, Cc, eps);
  const sv = pts.flatMap((p, i) => (a[i] > 1e-6 ? [{ x: p.x, y: p.y, w: a[i] * y[i] }] : []));
  return { sv, b, kern, g, a };
}

function decision(m: Model, x: number, y: number): number {
  let f = m.b;
  if (m.kern === "linear") {
    for (const s of m.sv) f += s.w * (s.x * x + s.y * y);
  } else {
    for (const s of m.sv) f += s.w * Math.exp(-m.g * ((s.x - x) ** 2 + (s.y - y) ** 2));
  }
  return f;
}

function accuracy(m: Model, pts: readonly Pt[]): number {
  let ok = 0;
  for (const p of pts) if (decision(m, p.x, p.y) * lab(p.c) > 0) ok++;
  return ok / pts.length;
}

/** Primal weights of a linear model: w = sum a_i y_i x_i. */
function weights(m: Model): [number, number] {
  let w1 = 0;
  let w2 = 0;
  for (const s of m.sv) {
    w1 += s.w * s.x;
    w2 += s.w * s.y;
  }
  return [w1, w2];
}

function blob(rng: Rng, cx: number, cy: number, sd: number, n: number, c: number): Pt[] {
  return Array.from({ length: n }, () => ({ x: cx + sd * randn(rng), y: cy + sd * randn(rng), c }));
}

function genCircles(seed: number, n: number, noise: number, scale: number): Pt[] {
  const rng = mulberry32(seed);
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = 2 * Math.PI * rng();
    const r0 = Math.sqrt(rng()) * 1.0;
    out.push({ x: scale * r0 * Math.cos(t0) + noise * randn(rng), y: scale * r0 * Math.sin(t0) + noise * randn(rng), c: 0 });
    const t1 = 2 * Math.PI * rng();
    const r1 = 1.9 + 0.9 * rng();
    out.push({ x: scale * r1 * Math.cos(t1) + noise * randn(rng), y: scale * r1 * Math.sin(t1) + noise * randn(rng), c: 1 });
  }
  return out;
}

function genMoons(seed: number, n: number, noise: number): Pt[] {
  const rng = mulberry32(seed);
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = Math.PI * rng();
    out.push({ x: Math.cos(t0) + noise * randn(rng), y: Math.sin(t0) + noise * randn(rng), c: 0 });
    const t1 = Math.PI * rng();
    out.push({ x: 1 - Math.cos(t1) + noise * randn(rng), y: 0.5 - Math.sin(t1) + noise * randn(rng), c: 1 });
  }
  return out;
}

/** A decision "street": the band of half-width g around a line through o with unit direction d and unit normal n. */
function Street({
  s,
  o,
  d,
  n,
  g,
  color,
  fillOpacity = 0.14,
  width = 2,
}: {
  s: Scale;
  o: [number, number];
  d: [number, number];
  n: [number, number];
  g: number;
  color: string;
  fillOpacity?: number;
  width?: number;
}) {
  const P = (t: number, off: number) => `${s.x(o[0] + t * d[0] + off * n[0]).toFixed(1)},${s.y(o[1] + t * d[1] + off * n[1]).toFixed(1)}`;
  const L = (off: number) => {
    const [x1, y1] = P(-40, off).split(",");
    const [x2, y2] = P(40, off).split(",");
    return { x1, y1, x2, y2 };
  };
  const mid = L(0);
  const lo = L(-g);
  const hi = L(g);
  return (
    <g pointerEvents="none">
      <polygon points={`${P(-40, -g)} ${P(40, -g)} ${P(40, g)} ${P(-40, g)}`} fill={color} fillOpacity={fillOpacity} />
      <line {...lo} stroke={color} strokeWidth={1.4} strokeDasharray="5 4" />
      <line {...hi} stroke={color} strokeWidth={1.4} strokeDasharray="5 4" />
      <line {...mid} stroke={color} strokeWidth={width} />
    </g>
  );
}

function Glyph({ s, x, y, c }: { s: Scale; x: number; y: number; c: number }) {
  return (
    <text x={s.x(x)} y={s.y(y) + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="#ffffff" pointerEvents="none">
      {c === 0 ? "+" : "−"}
    </text>
  );
}

// ------------------------------------------------------------------
// Figure 1: the maximum-margin explorer
// ------------------------------------------------------------------

const BASE: Pt[] = [
  { x: 1.8, y: 7.4, c: 0 },
  { x: 3.0, y: 8.6, c: 0 },
  { x: 2.2, y: 5.6, c: 0 },
  { x: 4.4, y: 7.0, c: 0 },
  { x: 3.8, y: 9.0, c: 0 },
  { x: 4.0, y: 4.8, c: 0 },
  { x: 6.0, y: 2.6, c: 1 },
  { x: 7.4, y: 4.4, c: 1 },
  { x: 6.8, y: 1.4, c: 1 },
  { x: 8.6, y: 2.8, c: 1 },
  { x: 6.2, y: 5.6, c: 1 },
  { x: 8.2, y: 6.4, c: 1 },
];
const A0: [number, number] = [3, 0.5];
const B0: [number, number] = [7, 9.5];

function candidateLine(pts: readonly Pt[], A: readonly [number, number], B: readonly [number, number]) {
  let dx = B[0] - A[0];
  let dy = B[1] - A[1];
  const L = Math.hypot(dx, dy) || 1e-9;
  dx /= L;
  dy /= L;
  let nx = -dy;
  let ny = dx;
  const side = pts.reduce((acc, p) => acc + lab(p.c) * (nx * (p.x - A[0]) + ny * (p.y - A[1])), 0);
  if (side < 0) {
    nx = -nx;
    ny = -ny;
  }
  const sd = pts.map((p) => lab(p.c) * (nx * (p.x - A[0]) + ny * (p.y - A[1])));
  const gamma = Math.min(...sd);
  return { d: [dx, dy] as [number, number], n: [nx, ny] as [number, number], sd, gamma };
}

export function MarginExplorer() {
  const [pts, setPts] = useState<Pt[]>(BASE);
  const [A, setA] = useState<[number, number]>(A0);
  const [B, setB] = useState<[number, number]>(B0);
  const [showOpt, setShowOpt] = useState(false);

  const cand = useMemo(() => candidateLine(pts, A, B), [pts, A, B]);
  const opt = useMemo(() => {
    const m = trainSvm(pts, 1000, "linear", 1, 1e-6);
    const [w1, w2] = weights(m);
    const norm = Math.hypot(w1, w2);
    const f = pts.map((p) => w1 * p.x + w2 * p.y + m.b);
    const minYF = Math.min(...f.map((v, i) => lab(pts[i].c) * v));
    const separable = minYF > 0.98;
    const isSv = f.map((v, i) => separable && lab(pts[i].c) * v < 1.02);
    return { w: [w1, w2] as [number, number], b: m.b, norm, separable, isSv, margin: separable ? 2 / norm : NaN };
  }, [pts]);

  const valid = cand.gamma > 0;
  const yourMargin = valid ? 2 * cand.gamma : NaN;
  const touching = pts.map((_, i) => valid && cand.sd[i] - cand.gamma < 0.04);
  const nSv = opt.isSv.filter(Boolean).length;
  const ratio = valid && opt.separable ? yourMargin / opt.margin : NaN;

  const snap = () => {
    if (!opt.separable) return;
    const [w1, w2] = opt.w;
    const nn = opt.norm;
    const qx = 5 - ((w1 * 5 + w2 * 5 + opt.b) * w1) / (nn * nn);
    const qy = 5 - ((w1 * 5 + w2 * 5 + opt.b) * w2) / (nn * nn);
    const dx = -w2 / nn;
    const dy = w1 / nn;
    const clamp = (v: number) => Math.min(10, Math.max(0, v));
    setA([clamp(qx - 3.5 * dx), clamp(qy - 3.5 * dy)]);
    setB([clamp(qx + 3.5 * dx), clamp(qy + 3.5 * dy)]);
  };
  const reset = () => {
    setPts(BASE);
    setA(A0);
    setB(B0);
    setShowOpt(false);
  };

  let message: string;
  if (!valid) message = "Your line misclassifies a point (red ring). A separating line needs every point on its own side.";
  else if (!opt.separable) message = "After your edits the classes overlap, so no hard-margin solution exists. Drag a point back until a line can separate them.";
  else if (ratio > 0.995) message = "You found the maximum-margin line: the street cannot get any wider.";
  else message = `Your street is ${fmt(ratio * 100, 0)}% as wide as the widest possible one. Tilt and shift the line, or press Snap.`;

  return (
    <Figure
      title="Drag the line and the points: widest street wins"
      caption="Drag the two line handles (or any point). The shaded street reaches out until it touches the nearest point; the rings mark the points that pin it."
      tag="Hard margin"
      controls={
        <ControlGrid cols={3}>
          <Toggle label="Show the SVM solution" checked={showOpt} onChange={setShowOpt} />
          <Button variant="secondary" size="sm" onClick={snap} disabled={!opt.separable}>
            Snap my line to the optimum
          </Button>
          <Button variant="ghost" size="sm" onClick={reset}>
            Reset
          </Button>
        </ControlGrid>
      }
    >
      <Plot x={[0, 10]} y={[0, 10]} height={380} ariaLabel="Two separable classes with a draggable separating line and its margin" axes="frame">
        {(s) => (
          <>
            {showOpt && opt.separable && (
              <Street
                s={s}
                o={[(-opt.b * opt.w[0]) / opt.norm ** 2, (-opt.b * opt.w[1]) / opt.norm ** 2]}
                d={[-opt.w[1] / opt.norm, opt.w[0] / opt.norm]}
                n={[opt.w[0] / opt.norm, opt.w[1] / opt.norm]}
                g={1 / opt.norm}
                color={C.green}
                fillOpacity={0.16}
                width={2.5}
              />
            )}
            {valid && <Street s={s} o={A} d={cand.d} n={cand.n} g={cand.gamma} color={C.violet} fillOpacity={showOpt ? 0.08 : 0.14} />}
            {!valid && (
              <line
                x1={s.x(A[0] - 40 * cand.d[0])}
                y1={s.y(A[1] - 40 * cand.d[1])}
                x2={s.x(A[0] + 40 * cand.d[0])}
                y2={s.y(A[1] + 40 * cand.d[1])}
                stroke={C.red}
                strokeWidth={2.5}
                pointerEvents="none"
              />
            )}
            {pts.map((p, i) => (
              <g key={`ring-${i}`} pointerEvents="none">
                {touching[i] && <circle cx={s.x(p.x)} cy={s.y(p.y)} r={13} fill="none" stroke={C.violet} strokeWidth={2} strokeDasharray="3 3" />}
                {showOpt && opt.isSv[i] && <circle cx={s.x(p.x)} cy={s.y(p.y)} r={17} fill="none" stroke={C.green} strokeWidth={2.5} />}
                {cand.sd[i] < 0 && <circle cx={s.x(p.x)} cy={s.y(p.y)} r={14} fill="none" stroke={C.red} strokeWidth={2.5} />}
              </g>
            ))}
            {pts.map((p, i) => (
              <DragPoint
                key={`pt-${i}`}
                s={s}
                x={p.x}
                y={p.y}
                r={6}
                color={CLS[p.c]}
                label={`${p.c === 0 ? "Positive" : "Negative"} point ${i + 1}`}
                step={0.1}
                onChange={(nx, ny) => setPts((prev) => prev.map((q, k) => (k === i ? { ...q, x: nx, y: ny } : q)))}
              />
            ))}
            {pts.map((p, i) => (
              <Glyph key={`g-${i}`} s={s} x={p.x} y={p.y} c={p.c} />
            ))}
            <DragPoint s={s} x={A[0]} y={A[1]} r={5} color={C.violet} label="Line handle A" step={0.1} onChange={(nx, ny) => setA([nx, ny])} />
            <DragPoint s={s} x={B[0]} y={B[1]} r={5} color={C.violet} label="Line handle B" step={0.1} onChange={(nx, ny) => setB([nx, ny])} />
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Your margin" value={valid ? fmt(yourMargin, 2) : "invalid"} color={C.violet} sub="street width = 2 x nearest distance" />
        <Readout label="Max margin 2/||w||" value={opt.separable ? fmt(opt.margin, 2) : "n/a"} color={C.green} sub="from the SVM solve" />
        <Readout label="Support vectors" value={opt.separable ? String(nSv) : "n/a"} sub="points on the optimal street edge" />
        <Readout label="Your width vs best" value={Number.isFinite(ratio) ? `${fmt(ratio * 100, 0)}%` : "n/a"} />
      </Readouts>
      <p className="mt-3 text-sm text-muted">{message}</p>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 2: soft margin and the C slider
// ------------------------------------------------------------------

const SOFT_TRAIN: Pt[] = (() => {
  const r = mulberry32(2024);
  return [...blob(r, 3.7, 5.6, 1.25, 22, 0), ...blob(r, 6.3, 4.4, 1.25, 22, 1)];
})();
const SOFT_TEST: Pt[] = (() => {
  const r = mulberry32(777);
  return [...blob(r, 3.7, 5.6, 1.25, 250, 0), ...blob(r, 6.3, 4.4, 1.25, 250, 1)];
})();

export function SoftMargin() {
  const [lc, setLc] = useState(0);
  const Cc = 10 ** lc;

  const fit = useMemo(() => {
    const m = trainSvm(SOFT_TRAIN, Cc, "linear", 1, 1e-5);
    const [w1, w2] = weights(m);
    const norm = Math.hypot(w1, w2);
    const f = SOFT_TRAIN.map((p) => w1 * p.x + w2 * p.y + m.b);
    const xi = f.map((v, i) => Math.max(0, 1 - lab(SOFT_TRAIN[i].c) * v));
    return { m, w: [w1, w2] as [number, number], norm, xi, hinge: xi.reduce((a, b) => a + b, 0) };
  }, [Cc]);

  const trainAcc = accuracy(fit.m, SOFT_TRAIN);
  const testAcc = accuracy(fit.m, SOFT_TEST);
  const half = 0.5 * fit.norm ** 2;
  const nViol = fit.xi.filter((v) => v > 1e-6).length;
  const nWrong = fit.xi.filter((v) => v > 1).length;
  const nSv = fit.m.sv.length;
  const margin = 2 / fit.norm;

  const dir: [number, number] = [-fit.w[1] / fit.norm, fit.w[0] / fit.norm];
  const nrm: [number, number] = [fit.w[0] / fit.norm, fit.w[1] / fit.norm];
  const o: [number, number] = [(-fit.m.b * fit.w[0]) / fit.norm ** 2, (-fit.m.b * fit.w[1]) / fit.norm ** 2];

  return (
    <Figure
      title="Soft margin: pay for violations, or pay for a narrow street"
      caption="Red segments are the slack of each point: how far it sits past its own street edge. C prices that slack against street width."
      tag="Soft margin"
      controls={
        <Slider
          label="Penalty C (log scale)"
          value={lc}
          onChange={setLc}
          min={-2.5}
          max={2}
          step={0.05}
          format={(v) => `C = ${fmt(10 ** v, 3)}`}
          hint="Small C: cheap violations, wide street. Large C: violations are expensive, street shrinks."
        />
      }
    >
      <Plot x={[0, 10]} y={[0, 10]} height={380} ariaLabel="Overlapping classes with a soft-margin SVM street and slack segments" axes="frame">
        {(s) => (
          <>
            <Street s={s} o={o} d={dir} n={nrm} g={1 / fit.norm} color={C.violet} fillOpacity={0.13} />
            {SOFT_TRAIN.map((p, i) => {
              const xi = fit.xi[i];
              if (xi <= 1e-6) return null;
              const k = (lab(p.c) * xi) / fit.norm ** 2;
              return (
                <g key={`sl-${i}`} pointerEvents="none">
                  <line x1={s.x(p.x)} y1={s.y(p.y)} x2={s.x(p.x + k * fit.w[0])} y2={s.y(p.y + k * fit.w[1])} stroke={C.red} strokeWidth={2.5} />
                  <circle cx={s.x(p.x)} cy={s.y(p.y)} r={10} fill="none" stroke={C.red} strokeWidth={xi > 1 ? 2.5 : 1.5} strokeDasharray={xi > 1 ? undefined : "3 3"} />
                </g>
              );
            })}
            {fit.m.a.map((a, i) =>
              a > 1e-6 && fit.xi[i] <= 1e-6 ? (
                <circle key={`sv-${i}`} cx={s.x(SOFT_TRAIN[i].x)} cy={s.y(SOFT_TRAIN[i].y)} r={10} fill="none" stroke={C.ink} strokeWidth={1.5} pointerEvents="none" />
              ) : null,
            )}
            {SOFT_TRAIN.map((p, i) => (
              <ClassMark key={`m-${i}`} s={s} x={p.x} y={p.y} c={p.c} r={5} color={CLS[p.c]} />
            ))}
          </>
        )}
      </Plot>
      <Readouts cols={5}>
        <Readout label="Street width" value={fmt(margin, 2)} sub="2 / ||w||" color={C.violet} />
        <Readout label="Total hinge loss" value={fmt(fit.hinge, 2)} sub={`${nViol} points with slack`} color={C.red} />
        <Readout label="Support vectors" value={String(nSv)} sub="on or inside the street" />
        <Readout label="Train accuracy" value={`${fmt(trainAcc * 100, 1)}%`} sub={`${nWrong} misclassified`} />
        <Readout label="Test accuracy" value={`${fmt(testAcc * 100, 1)}%`} sub="500 fresh points" />
      </Readouts>
      <p className="mt-3 text-sm text-muted">
        {`Objective = 1/2||w||^2 + C * sum(hinge) = ${fmt(half, 2)} + ${fmt(Cc, 3)} x ${fmt(fit.hinge, 2)} = ${fmt(half + Cc * fit.hinge, 2)}. Ringed in red: points inside the street (dashed) or on the wrong side (solid). Black rings are support vectors sitting exactly on the street edge.`}
      </p>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 3: the kernel trick as an explicit lift
// ------------------------------------------------------------------

const LIFT_DATA: Pt[] = genCircles(11, 28, 0, 1);

const VW = 400;
const VH = 330;

export function LiftToThirdDimension() {
  const [t, setT] = useState(0);
  const [c, setC] = useState(2);
  const [rot, setRot] = useState(28);

  const view = useMemo(() => {
    const ph = (rot * Math.PI) / 180;
    const k = 38;
    const zs = 17;
    const E = 0.42;
    const proj = (x: number, y: number, z: number) => {
      const u = x * Math.cos(ph) - y * Math.sin(ph);
      const d = x * Math.sin(ph) + y * Math.cos(ph);
      // Rounded so server and browser render identical SVG attributes.
      return { X: Math.round((200 + u * k) * 1000) / 1000, Y: Math.round((232 + d * k * E - z * zs) * 1000) / 1000, d };
    };
    return { proj };
  }, [rot]);

  const { proj } = view;
  const pts3 = LIFT_DATA.map((p) => {
    const r2 = p.x * p.x + p.y * p.y;
    const z = t * r2;
    return { ...p, z, r2, ...proj(p.x, p.y, z), floor: proj(p.x, p.y, 0), wrong: (z > c ? 1 : 0) !== p.c };
  }).sort((a, b) => a.d - b.d);
  const nWrong = pts3.filter((p) => p.wrong).length;
  const acc = 1 - nWrong / pts3.length;
  const R = 3.2;
  const corner = (x: number, y: number, z: number) => {
    const q = proj(x, y, z);
    return `${q.X.toFixed(1)},${q.Y.toFixed(1)}`;
  };
  const gridLines = [-3, -2, -1, 0, 1, 2, 3];
  const circleR = t > 0.02 ? Math.sqrt(c / t) : Infinity;

  return (
    <Figure
      title="Lift (x, y) to (x, y, x^2 + y^2): the circle becomes a plane"
      caption="Slide the lift from 0 to 1 and watch the inner disc rise less than the outer ring. Then move the plane z = c: its footprint on the floor is a circle."
      tag="Kernel idea"
      controls={
        <ControlGrid cols={3}>
          <Slider label="Lift amount" value={t} onChange={setT} min={0} max={1} step={0.02} format={(v) => `${fmt(v, 2)} x (x^2+y^2)`} hint="1.00 = the true feature map" />
          <Slider label="Plane height c" value={c} onChange={setC} min={0.2} max={8} step={0.1} format={(v) => `z = ${fmt(v, 1)}`} />
          <Slider label="Rotate view" value={rot} onChange={setRot} min={-70} max={70} step={1} format={(v) => `${fmt(v, 0)} deg`} />
        </ControlGrid>
      }
    >
      <div className="grid items-start gap-4 md:grid-cols-2">
        <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full" role="img" aria-label="Pseudo-3D view of the circles dataset lifted by x squared plus y squared, with a separating plane">
          <polygon points={`${corner(-R, -R, 0)} ${corner(R, -R, 0)} ${corner(R, R, 0)} ${corner(-R, R, 0)}`} fill={C.grid} fillOpacity={0.35} stroke={C.muted} strokeWidth={1} />
          {gridLines.map((g) => (
            <g key={`gl-${g}`} stroke={C.muted} strokeOpacity={0.4} strokeWidth={0.7}>
              <line x1={proj(g, -R, 0).X} y1={proj(g, -R, 0).Y} x2={proj(g, R, 0).X} y2={proj(g, R, 0).Y} />
              <line x1={proj(-R, g, 0).X} y1={proj(-R, g, 0).Y} x2={proj(R, g, 0).X} y2={proj(R, g, 0).Y} />
            </g>
          ))}
          {t > 0.02 &&
            pts3.map((p, i) => (
              <line key={`dl-${i}`} x1={p.floor.X} y1={p.floor.Y} x2={p.X} y2={p.Y} stroke={C.muted} strokeOpacity={0.35} strokeWidth={0.8} />
            ))}
          <polygon
            points={`${corner(-R, -R, c)} ${corner(R, -R, c)} ${corner(R, R, c)} ${corner(-R, R, c)}`}
            fill={C.violet}
            fillOpacity={0.22}
            stroke={C.violet}
            strokeWidth={1.5}
          />
          {pts3.map((p, i) =>
            p.c === 0 ? (
              <circle key={`p-${i}`} cx={p.X} cy={p.Y} r={5} fill={C.blue} stroke={p.wrong ? C.red : "#ffffff"} strokeWidth={p.wrong ? 2.5 : 1.2} />
            ) : (
              <rect key={`p-${i}`} x={p.X - 4.5} y={p.Y - 4.5} width={9} height={9} fill={C.orange} stroke={p.wrong ? C.red : "#ffffff"} strokeWidth={p.wrong ? 2.5 : 1.2} />
            ),
          )}
          <text x={10} y={20} fontSize={12} fill={C.text}>
            {`z = ${fmt(t, 2)} (x² + y²)`}
          </text>
        </svg>
        <Plot x={[-3.3, 3.3]} y={[-3.3, 3.3]} width={360} height={352} ariaLabel="Original two-dimensional space with the circle that the separating plane casts onto the floor" axes="frame">
          {(s) => (
            <>
              {Number.isFinite(circleR) && circleR < 6 && (
                <ParamPath s={s} fx={(a) => circleR * Math.cos(a)} fy={(a) => circleR * Math.sin(a)} color={C.violet} width={2.5} fill={C.violet} fillOpacity={0.06} />
              )}
              {LIFT_DATA.map((p, i) => (
                <ClassMark key={`o-${i}`} s={s} x={p.x} y={p.y} c={p.c} r={4.5} color={CLS[p.c]} />
              ))}
            </>
          )}
        </Plot>
      </div>
      <Readouts cols={3}>
        <Readout label="Plane accuracy" value={`${fmt(acc * 100, 0)}%`} sub={`${nWrong} points on the wrong side`} color={acc === 1 ? C.green : C.red} />
        <Readout label="Plane in 3D" value={`z = ${fmt(c, 1)}`} sub="a flat, linear boundary" />
        <Readout label="Same boundary in 2D" value={Number.isFinite(circleR) ? `radius ${fmt(circleR, 2)}` : "none yet"} sub="r = sqrt(c / lift)" color={C.violet} />
      </Readouts>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 4: RBF kernel SVM with gamma and C
// ------------------------------------------------------------------

type DS = { train: Pt[]; test: Pt[]; x: [number, number]; y: [number, number] };
const DATASETS: Record<"circles" | "moons", DS> = {
  circles: { train: genCircles(5, 40, 0.12, 0.5), test: genCircles(905, 150, 0.12, 0.5), x: [-2.75, 2.75], y: [-1.6, 1.6] },
  moons: { train: genMoons(8, 40, 0.2), test: genMoons(808, 150, 0.2), x: [-2.2, 3.2], y: [-1.5, 1.62] },
};

const tintOf = (v: number) => {
  const k = Math.min(3, Math.floor(Math.abs(v) * 2));
  return mix(v >= 0 ? C.blue : C.orange, "#ffffff", [0.9, 0.84, 0.78, 0.72][k]);
};

export function RbfBoundary() {
  const [ds, setDs] = useState<"circles" | "moons">("moons");
  const [kern, setKern] = useState<"rbf" | "linear">("rbf");
  const [lg, setLg] = useState(0);
  const [lc, setLc] = useState(0.5);
  const g = 10 ** lg;
  const Cc = 10 ** lc;
  const D = DATASETS[ds];

  const fit = useMemo(() => {
    const m = trainSvm(D.train, Cc, kern, g, 1e-3);
    const grid = evalGrid(D.x, D.y, 48, 32, (x, y) => decision(m, x, y));
    return { m, grid, train: accuracy(m, D.train), test: accuracy(m, D.test) };
  }, [D, Cc, kern, g]);

  const nSv = fit.m.sv.length;
  let regime: string;
  if (kern === "linear") regime = "A straight line cannot follow this shape: high bias, whatever C you pick.";
  else if (fit.train >= 0.99 && fit.train - fit.test > 0.05) regime = "Memorising: islands around single points. Training accuracy is perfect but test accuracy drops (high variance).";
  else if (fit.train < 0.88) regime = "Too smooth: the boundary cannot bend enough to follow the data (high bias).";
  else regime = "Balanced: a smooth boundary with similar train and test accuracy.";

  return (
    <Figure
      title="RBF kernel SVM: tune gamma and C"
      caption="Solid line: decision boundary f(x) = 0. Dashed lines: f(x) = +1 and -1. Ringed points are the support vectors; the shading deepens as the margin grows."
      tag="Kernel SVM"
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Data" options={[{ value: "moons", label: "Two moons" }, { value: "circles", label: "Circles" }]} value={ds} onChange={setDs} />
          <Segmented label="Kernel" options={[{ value: "rbf", label: "RBF" }, { value: "linear", label: "Linear" }]} value={kern} onChange={setKern} />
          <Slider label="gamma (kernel width)" value={lg} onChange={setLg} min={-1.5} max={1.7} step={0.05} disabled={kern === "linear"} format={(v) => `gamma = ${fmt(10 ** v, 2)}`} hint="Large gamma: each point only influences its immediate surroundings." />
          <Slider label="C (slack penalty)" value={lc} onChange={setLc} min={-1} max={3} step={0.05} format={(v) => `C = ${fmt(10 ** v, 2)}`} />
        </ControlGrid>
      }
    >
      <Plot x={D.x} y={D.y} height={340} ariaLabel="Kernel SVM decision regions on a nonlinear two-class dataset" axes="frame">
        {(s) => (
          <>
            <RegionFill s={s} grid={fit.grid} color={tintOf} />
            <path d={contourPath(s, fit.grid, 1)} fill="none" stroke={C.blue} strokeWidth={1.2} strokeDasharray="4 3" opacity={0.7} />
            <path d={contourPath(s, fit.grid, -1)} fill="none" stroke={C.orange} strokeWidth={1.2} strokeDasharray="4 3" opacity={0.7} />
            <path d={contourPath(s, fit.grid, 0)} fill="none" stroke={C.ink} strokeWidth={2.2} />
            {D.train.map((p, i) => (
              <ClassMark key={`t-${i}`} s={s} x={p.x} y={p.y} c={p.c} r={4.5} color={CLS[p.c]} />
            ))}
            {fit.m.a.map((a, i) =>
              a > 1e-6 ? <circle key={`r-${i}`} cx={s.x(D.train[i].x)} cy={s.y(D.train[i].y)} r={8.5} fill="none" stroke={C.ink} strokeWidth={1.4} pointerEvents="none" /> : null,
            )}
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Support vectors" value={`${nSv} / ${D.train.length}`} sub={`${fmt((nSv / D.train.length) * 100, 0)}% of the data`} />
        <Readout label="Train accuracy" value={`${fmt(fit.train * 100, 1)}%`} />
        <Readout label="Test accuracy" value={`${fmt(fit.test * 100, 1)}%`} sub="300 fresh points" color={C.violet} />
        <Readout label="Kernel reach" value={kern === "rbf" ? fmt(1 / Math.sqrt(2 * g), 2) : "n/a"} sub="sigma = 1 / sqrt(2 gamma)" />
      </Readouts>
      <p className="mt-3 text-sm text-muted">{regime}</p>
    </Figure>
  );
}
