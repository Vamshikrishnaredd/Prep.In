"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Slider } from "@/components/viz/controls";
import { Plot, Polyline, Dot, VLine, HLine, Label, Legend } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32, randn } from "@/lib/rng";
import { solve } from "@/lib/linalg";
import { legendreRow } from "./_shared-a";

/* ------------------------------------------------------------------ */
/* Geometry in coefficient space                                       */
/* ------------------------------------------------------------------ */

type Kind = "l1" | "l2" | "en";
type Shape = { kind: Kind; t: number; alpha: number; color: string; label: string };
type Quad = { a: number; b: number; c: number }; // loss = d' [[a,b],[b,c]] d

const NANG = 1440;

function lossAt(Q: Quad, ws: [number, number], w1: number, w2: number): number {
  const d1 = w1 - ws[0];
  const d2 = w2 - ws[1];
  return Q.a * d1 * d1 + 2 * Q.b * d1 * d2 + Q.c * d2 * d2;
}

function penalty(kind: Kind, alpha: number, w1: number, w2: number): number {
  const l1 = Math.abs(w1) + Math.abs(w2);
  const l2sq = w1 * w1 + w2 * w2;
  if (kind === "l1") return l1;
  if (kind === "l2") return Math.sqrt(l2sq);
  return alpha * l1 + (1 - alpha) * l2sq;
}

/** Boundary radius of {penalty <= t} in direction theta. */
function boundaryR(kind: Kind, alpha: number, t: number, theta: number): number {
  const m = Math.abs(Math.cos(theta)) + Math.abs(Math.sin(theta));
  if (kind === "l1") return t / m;
  if (kind === "l2") return t;
  if (alpha >= 0.9999) return t / m;
  return (-alpha * m + Math.sqrt(alpha * alpha * m * m + 4 * (1 - alpha) * t)) / (2 * (1 - alpha));
}

function boundaryPoints(sh: Shape): [number, number][] {
  const pts: [number, number][] = [];
  const n = 240;
  for (let i = 0; i <= n; i++) {
    const th = (2 * Math.PI * i) / n;
    const r = boundaryR(sh.kind, sh.alpha, sh.t, th);
    pts.push([r * Math.cos(th), r * Math.sin(th)]);
  }
  return pts;
}

function constrainedOptimum(Q: Quad, ws: [number, number], sh: Shape): [number, number] {
  if (penalty(sh.kind, sh.alpha, ws[0], ws[1]) <= sh.t) return [ws[0], ws[1]];
  let best: [number, number] = [0, 0];
  let bestL = Infinity;
  for (let i = 0; i < NANG; i++) {
    const th = (2 * Math.PI * i) / NANG;
    const r = boundaryR(sh.kind, sh.alpha, sh.t, th);
    const w1 = r * Math.cos(th);
    const w2 = r * Math.sin(th);
    const L = lossAt(Q, ws, w1, w2);
    if (L < bestL) {
      bestL = L;
      best = [w1, w2];
    }
  }
  return best;
}

/** Points of the ellipse {d' A d = k} around ws. */
function contour(Q: Quad, ws: [number, number], k: number): [number, number][] {
  const l11 = Math.sqrt(Q.a);
  const l21 = Q.b / l11;
  const l22 = Math.sqrt(Q.c - l21 * l21);
  const r = Math.sqrt(k);
  const pts: [number, number][] = [];
  const n = 120;
  for (let i = 0; i <= n; i++) {
    const th = (2 * Math.PI * i) / n;
    const u1 = Math.cos(th);
    const u2 = Math.sin(th);
    // d = L^{-T} u * sqrt(k), with L^T = [[l11, l21],[0, l22]]
    const d2 = u2 / l22;
    const d1 = (u1 - l21 * d2) / l11;
    pts.push([ws[0] + r * d1, ws[1] + r * d2]);
  }
  return pts;
}

const isZero = (v: number) => Math.abs(v) < 0.03;

function GeoPlot({
  Q,
  ws,
  onDrag,
  shapes,
  range = 3.6,
}: {
  Q: Quad;
  ws: [number, number];
  onDrag: (x: number, y: number) => void;
  shapes: Shape[];
  range?: number;
}) {
  const data = useMemo(() => {
    return shapes.map((sh) => {
      const opt = constrainedOptimum(Q, ws, sh);
      const L = lossAt(Q, ws, opt[0], opt[1]);
      return { sh, opt, L, ring: boundaryPoints(sh), level: L > 1e-9 ? contour(Q, ws, L) : null };
    });
  }, [Q, ws, shapes]);
  const faint = useMemo(() => [0.6, 2.4, 6, 12].map((k) => contour(Q, ws, k)), [Q, ws]);
  return (
    <Plot
      x={[-range, range]}
      y={[-range, range]}
      ariaLabel="A map of the two weights w1 and w2, with rings of equal miss, the allowed region and the best allowed point"
      axes="origin"
      equal
      grid
      xLabel="w1"
      yLabel="w2"
      height={380}
    >
      {(s) => (
        <>
          {faint.map((pts, i) => (
            <Polyline key={`f${i}`} s={s} points={pts} color={C.faint} />
          ))}
          {data.map((d) =>
            d.level ? <Polyline key={`c-${d.sh.label}`} s={s} points={d.level} color={d.sh.color} /> : null,
          )}
          {data.map((d) => (
            <Polyline key={`r-${d.sh.label}`} s={s} points={d.ring} color={d.sh.color} fill={d.sh.color} fillOpacity={0.1} closed />
          ))}
          {data.map((d) => (
            <Dot key={`o-${d.sh.label}`} s={s} x={d.opt[0]} y={d.opt[1]} r={6} color={d.sh.color} title={`${d.sh.label} answer`} />
          ))}
          <DragPoint s={s} x={ws[0]} y={ws[1]} onChange={onDrag} color={C.ink} r={8} label="OLS" step={0.05} xRange={[-range + 0.2, range - 0.2]} yRange={[-range + 0.2, range - 0.2]} />
        </>
      )}
    </Plot>
  );
}

const Q1: Quad = { a: 1, b: 0.5, c: 1.4 };

export function ConstraintGeometry() {
  const [ws, setWs] = useState<[number, number]>([2.4, 0.3]);
  const [t, setT] = useState(1.5);
  const shapes: Shape[] = useMemo(
    () => [
      { kind: "l1", t, alpha: 1, color: C.orange, label: "L1" },
      { kind: "l2", t, alpha: 0, color: C.blue, label: "L2" },
    ],
    [t],
  );
  const opt1 = useMemo(() => constrainedOptimum(Q1, ws, shapes[0]), [ws, shapes]);
  const opt2 = useMemo(() => constrainedOptimum(Q1, ws, shapes[1]), [ws, shapes]);
  const zero1 = isZero(opt1[0]) || isZero(opt1[1]);
  const zero2 = isZero(opt2[0]) || isZero(opt2[1]);
  return (
    <Figure
      title="The best point you can afford: diamond or circle"
      caption="The black point (OLS) is the best pair of weights with no limit. Points on one ring miss the data equally. L1 allows the orange diamond, |w1| + |w2| ≤ t. L2 allows the blue circle, √(w1² + w2²) ≤ t. Each coloured dot is the best allowed point."
      tag="Drag + slide"
      controls={<Slider label="Budget t (small budget = big fee λ)" value={t} onChange={setT} min={0.1} max={4} step={0.05} format={(v) => fmt(v, 2)} />}
    >
      <GeoPlot Q={Q1} ws={ws} onDrag={(x, y) => setWs([x, y])} shapes={shapes} />
      <Readouts cols={4}>
        <Readout label="L1 (lasso) answer" value={`(${fmt(opt1[0], 2)}, ${fmt(opt1[1], 2)})`} color={C.orange} sub={zero1 ? "a weight is exactly 0" : "both non-zero"} />
        <Readout label="L2 (ridge) answer" value={`(${fmt(opt2[0], 2)}, ${fmt(opt2[1], 2)})`} color={C.blue} sub={zero2 ? "a weight is 0" : "both non-zero"} />
        <Readout label="OLS" value={`(${fmt(ws[0], 2)}, ${fmt(ws[1], 2)})`} sub="no limit" />
        <Readout label="Extra miss L1 / L2" value={`${fmt(lossAt(Q1, ws, opt1[0], opt1[1]), 2)} / ${fmt(lossAt(Q1, ws, opt2[0], opt2[1]), 2)}`} sub="more than at OLS" />
      </Readouts>
      <p className="mt-2 text-sm" style={{ color: C.muted }}>
        Try it: drag OLS close to the w1 axis (small w2) and lower t. The ring meets the diamond at a corner, so w2 = 0. The circle has no corners, so w2 stays away from 0.
      </p>
    </Figure>
  );
}

const Q2: Quad = { a: 1, b: 0.9, c: 1 };

export function ElasticNetGeometry() {
  const [ws, setWs] = useState<[number, number]>([2.4, 1.5]);
  const [alpha, setAlpha] = useState(0.5);
  const [t, setT] = useState(1.6);
  const shapes: Shape[] = useMemo(
    () => [
      { kind: "l1", t, alpha: 1, color: C.orange, label: "L1" },
      { kind: "en", t, alpha, color: C.green, label: "Elastic net" },
    ],
    [t, alpha],
  );
  const optL = useMemo(() => constrainedOptimum(Q2, ws, shapes[0]), [ws, shapes]);
  const optE = useMemo(() => constrainedOptimum(Q2, ws, shapes[1]), [ws, shapes]);
  return (
    <Figure
      title="Elastic net: a diamond with bulging sides"
      caption="Two inputs that move together, so the rings of equal miss are long and thin. The green region is α(|w1| + |w2|) + (1−α)(w1² + w2²) ≤ t. Slide α from 1 (pure lasso, orange) down to 0 (pure ridge)."
      tag="Slide"
      controls={
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider label="Mix α (1 = lasso, 0 = ridge)" value={alpha} onChange={setAlpha} min={0} max={1} step={0.01} format={(v) => fmt(v, 2)} />
          <Slider label="Budget t" value={t} onChange={setT} min={0.2} max={4} step={0.05} format={(v) => fmt(v, 2)} />
        </div>
      }
    >
      <GeoPlot Q={Q2} ws={ws} onDrag={(x, y) => setWs([x, y])} shapes={shapes} />
      <Readouts cols={2}>
        <Readout label="Lasso answer" value={`(${fmt(optL[0], 2)}, ${fmt(optL[1], 2)})`} color={C.orange} sub={isZero(optL[0]) || isZero(optL[1]) ? "keeps only one of the two" : "both get weight"} />
        <Readout label="Elastic net answer" value={`(${fmt(optE[0], 2)}, ${fmt(optE[1], 2)})`} color={C.green} sub={isZero(optE[0]) || isZero(optE[1]) ? "one weight is still 0" : "both get weight"} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Coefficient paths                                                   */
/* ------------------------------------------------------------------ */

const FEATURES = ["x1", "x2", "x3", "x4", "x5", "x6"];
const FCOL = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green];
const TRUE_BETA = [3, -2, 0, 1.5, 0, 0.5];

type PathData = { X: number[][]; y: number[]; n: number; p: number };

function makeData(): PathData {
  const rng = mulberry32(4242);
  const n = 80;
  const raw: number[][] = [];
  for (let i = 0; i < n; i++) {
    const z = Array.from({ length: 6 }, () => randn(rng));
    // x3 correlated with x1, x5 correlated with x2
    const row = [z[0], z[1], 0.8 * z[0] + 0.6 * z[2], z[3], 0.7 * z[1] + 0.714 * z[4], z[5]];
    raw.push(row);
  }
  const yRaw = raw.map((r) => r.reduce((acc, v, j) => acc + v * TRUE_BETA[j], 0) + 2 * randn(rng));
  const p = 6;
  const X = raw.map((r) => r.slice());
  for (let j = 0; j < p; j++) {
    const m = X.reduce((a, r) => a + r[j], 0) / n;
    const sd = Math.sqrt(X.reduce((a, r) => a + (r[j] - m) ** 2, 0) / n);
    for (let i = 0; i < n; i++) X[i][j] = (X[i][j] - m) / sd;
  }
  const my = yRaw.reduce((a, v) => a + v, 0) / n;
  return { X, y: yRaw.map((v) => v - my), n, p };
}

function ridgeW(D: PathData, lam: number): number[] {
  const { X, y, n, p } = D;
  const A: number[][] = Array.from({ length: p }, () => new Array(p).fill(0));
  const b = new Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      b[j] += (X[i][j] * y[i]) / n;
      for (let k = 0; k < p; k++) A[j][k] += (X[i][j] * X[i][k]) / n;
    }
  }
  for (let j = 0; j < p; j++) A[j][j] += lam;
  return solve(A, b) ?? new Array(p).fill(0);
}

const soft = (z: number, g: number) => (z > g ? z - g : z < -g ? z + g : 0);

function lassoW(D: PathData, lam: number, start?: number[]): number[] {
  const { X, y, n, p } = D;
  const w = start ? start.slice() : new Array(p).fill(0);
  const r = y.map((yi, i) => yi - X[i].reduce((a, v, j) => a + v * w[j], 0));
  for (let sweep = 0; sweep < 500; sweep++) {
    let maxChange = 0;
    for (let j = 0; j < p; j++) {
      let rho = 0;
      for (let i = 0; i < n; i++) rho += X[i][j] * r[i];
      rho = rho / n + w[j]; // columns standardised: mean(x_j^2) = 1
      const wNew = soft(rho, lam);
      const delta = wNew - w[j];
      if (delta !== 0) {
        for (let i = 0; i < n; i++) r[i] -= X[i][j] * delta;
        w[j] = wNew;
        maxChange = Math.max(maxChange, Math.abs(delta));
      }
    }
    if (maxChange < 1e-9) break;
  }
  return w;
}

const PX0 = -3;
const PX1 = 1;

export function CoefficientPaths() {
  const D = useMemo(() => makeData(), []);
  const [method, setMethod] = useState<"ridge" | "lasso">("lasso");
  const [logLam, setLogLam] = useState(-1);
  const paths = useMemo(() => {
    const N = 80;
    const grid = Array.from({ length: N }, (_, i) => PX0 + ((PX1 - PX0) * i) / (N - 1));
    const ridge = grid.map((g) => ridgeW(D, 10 ** g));
    const lasso: number[][] = new Array(N);
    let prev: number[] | undefined;
    for (let i = N - 1; i >= 0; i--) {
      prev = lassoW(D, 10 ** grid[i], prev);
      lasso[i] = prev;
    }
    let ymax = 0;
    for (const set of [ridge, lasso]) for (const w of set) for (const v of w) ymax = Math.max(ymax, Math.abs(v));
    return { grid, ridge, lasso, ymax: Math.ceil(ymax * 1.1) };
  }, [D]);
  const lam = 10 ** logLam;
  const wR = useMemo(() => ridgeW(D, lam), [D, lam]);
  const wL = useMemo(() => lassoW(D, lam), [D, lam]);
  const set = method === "ridge" ? paths.ridge : paths.lasso;
  const zerosL = wL.filter((v) => v === 0).length;
  const zerosR = wR.filter((v) => Math.abs(v) < 1e-9).length;
  const bound = Math.max(...wR.map(Math.abs), ...wL.map(Math.abs), 0.5);
  return (
    <Figure
      title="Six weights as the fee grows: ridge shrinks, lasso removes"
      caption="Six inputs, all put on the same scale. x3 moves with x1, and x5 moves with x2. The made-up data used these true weights (before rescaling): 3, −2, 0, 1.5, 0, 0.5. Slide λ to the right and watch the weights."
      tag="Slide"
      controls={
        <div className="grid gap-3 sm:grid-cols-2">
          <Segmented label="Type of fee" value={method} onChange={setMethod} options={[{ value: "ridge", label: "Ridge (L2)" }, { value: "lasso", label: "Lasso (L1)" }]} />
          <Slider label="log10 λ" value={logLam} onChange={setLogLam} min={PX0} max={PX1} step={0.02} format={(v) => `${fmt(v, 2)}  (λ=${fmt(10 ** v, 3)})`} />
        </div>
      }
    >
      <Plot x={[PX0, PX1]} y={[-paths.ymax, paths.ymax]} ariaLabel="Each weight plotted against log lambda" xLabel="log10 λ  (bigger fee →)" yLabel="weight" axes="frame" height={320} grid>
        {(s) => (
          <>
            <HLine s={s} y={0} color={C.grid} />
            {FEATURES.map((f, j) => (
              <Polyline key={f} s={s} points={paths.grid.map((g, i) => [g, set[i][j]] as [number, number])} color={FCOL[j]} width={2} />
            ))}
            <VLine s={s} x={logLam} color={C.ink} dash="4 3" />
            {FEATURES.map((f, j) => (
              <Dot key={`d${f}`} s={s} x={logLam} y={(method === "ridge" ? wR : wL)[j]} r={4} color={FCOL[j]} />
            ))}
          </>
        )}
      </Plot>
      <Legend items={FEATURES.map((f, j) => ({ label: f, color: FCOL[j] }))} />
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {([["Ridge", wR, zerosR], ["Lasso", wL, zerosL]] as const).map(([name, w, z]) => (
          <div key={name}>
            <div className="mb-1 text-sm font-medium" style={{ color: C.text }}>
              {name}: {z} of 6 weights exactly zero
            </div>
            {FEATURES.map((f, j) => {
              const pct = (Math.abs(w[j]) / bound) * 50;
              const neg = w[j] < 0;
              return (
                <div key={f} className="flex items-center gap-2 text-xs">
                  <span className="w-6 shrink-0" style={{ color: FCOL[j] }}>{f}</span>
                  <div className="relative h-3 flex-1 rounded-sm" style={{ backgroundColor: "#f4f4f5" }}>
                    <div className="absolute top-0 h-3 w-px" style={{ left: "50%", backgroundColor: C.muted }} />
                    <div className="absolute top-0 h-3 rounded-sm" style={{ backgroundColor: FCOL[j], width: `${pct.toFixed(2)}%`, left: neg ? `${(50 - pct).toFixed(2)}%` : "50%" }} />
                  </div>
                  <span className="w-12 shrink-0 text-right tabular-nums" style={{ color: C.text }}>{fmt(w[j], 2)}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Polynomial overfit tamed by lambda                                  */
/* ------------------------------------------------------------------ */

const DEG = 9;
const f0 = (x: number) => Math.sin(2 * Math.PI * x);

type PolyData = { xt: number[]; yt: number[]; xv: number[]; yv: number[] };

function makePoly(): PolyData {
  const rng = mulberry32(77);
  const nt = 14;
  const xt = Array.from({ length: nt }, (_, i) => (i + 0.2 + 0.6 * rng()) / nt);
  const yt = xt.map((x) => f0(x) + 0.3 * randn(rng));
  const nv = 80;
  const xv = Array.from({ length: nv }, (_, i) => (i + 0.5) / nv);
  const yv = xv.map((x) => f0(x) + 0.3 * randn(rng));
  return { xt, yt, xv, yv };
}

function fitRidgePoly(D: PolyData, lam: number): (x: number) => number {
  const p = DEG + 1;
  const rows = D.xt.map((x) => legendreRow(2 * x - 1, DEG));
  const A: number[][] = Array.from({ length: p }, () => new Array(p).fill(0));
  const b = new Array(p).fill(0);
  rows.forEach((r, i) => {
    for (let j = 0; j < p; j++) {
      b[j] += r[j] * D.yt[i];
      for (let k = 0; k < p; k++) A[j][k] += r[j] * r[k];
    }
  });
  for (let j = 1; j < p; j++) A[j][j] += lam; // never penalise the intercept
  A[0][0] += 1e-12;
  const w = solve(A, b) ?? new Array(p).fill(0);
  return (x: number) => {
    const row = legendreRow(2 * x - 1, DEG);
    let v = 0;
    for (let j = 0; j < p; j++) v += row[j] * w[j];
    return v;
  };
}

const mse = (f: (x: number) => number, xs: number[], ys: number[]) => xs.reduce((a, x, i) => a + (f(x) - ys[i]) ** 2, 0) / xs.length;

export function PolyOverfit() {
  const D = useMemo(() => makePoly(), []);
  const [logLam, setLogLam] = useState(-6);
  const curve = useMemo(() => {
    const N = 60;
    const g = Array.from({ length: N }, (_, i) => -7 + (8 * i) / (N - 1));
    const rows = g.map((v) => {
      const f = fitRidgePoly(D, 10 ** v);
      return { v, tr: mse(f, D.xt, D.yt), va: mse(f, D.xv, D.yv) };
    });
    let best = rows[0];
    for (const r of rows) if (r.va < best.va) best = r;
    return { rows, best };
  }, [D]);
  const f = useMemo(() => fitRidgePoly(D, 10 ** logLam), [D, logLam]);
  const tr = mse(f, D.xt, D.yt);
  const va = mse(f, D.xv, D.yv);
  const fitPts = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 150; i++) {
      const x = i / 150;
      pts.push([x, f(x)]);
    }
    return pts;
  }, [f]);
  const truth = useMemo(() => Array.from({ length: 101 }, (_, i) => [i / 100, f0(i / 100)] as [number, number]), []);
  const ymax = 1;
  return (
    <Figure
      title="A very bendy curve on 14 points, calmed by λ"
      caption="The curve is a degree-9 polynomial (powers of x up to x⁹). Train MSE is the average squared miss on the 14 dots. Validation MSE is the same on 80 new points. The dashed grey curve is the truth. The random noise is about 0.3, so about 0.09 is the best validation MSE to expect. Raise λ and the wiggles flatten. Raise it too far and the curve misses the shape."
      tag="Slide"
      controls={<Slider label="log10 λ" value={logLam} onChange={setLogLam} min={-7} max={1} step={0.05} format={(v) => `${fmt(v, 2)}  (λ=${fmt(10 ** v, 6, true)})`} />}
    >
      <Plot x={[0, 1]} y={[-2, 2]} ariaLabel="A bendy curve fitted to 14 noisy points from a wave" axes="frame" xLabel="x" yLabel="y" height={300} grid>
        {(s) => (
          <>
            <Polyline s={s} points={truth} color={C.muted} width={1.5} dash="5 4" />
            <Polyline s={s} points={fitPts} color={C.blue} width={2.5} />
            {D.xt.map((x, i) => (
              <Dot key={i} s={s} x={x} y={D.yt[i]} r={4} color={C.orange} />
            ))}
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="Train MSE" value={fmt(tr, 3)} color={C.orange} />
        <Readout label="Validation MSE" value={fmt(va, 3)} color={C.blue} sub={va < 1.15 * curve.best.va ? "near the best" : va > curve.best.va ? "worse than best" : ""} />
        <Readout label="Best λ on validation" value={`10^${fmt(curve.best.v, 1)}`} sub={`val MSE ${fmt(curve.best.va, 3)}`} />
      </Readouts>
      <Plot x={[-7, 1]} y={[0, ymax]} ariaLabel="Error on the training points and on new points against log lambda" axes="frame" xLabel="log10 λ" yLabel="MSE" height={240} grid>
        {(s) => (
          <>
            <Polyline s={s} points={curve.rows.map((r) => [r.v, Math.min(r.tr, ymax)] as [number, number])} color={C.orange} width={2} />
            <Polyline s={s} points={curve.rows.map((r) => [r.v, Math.min(r.va, ymax)] as [number, number])} color={C.blue} width={2} />
            <VLine s={s} x={logLam} color={C.ink} dash="4 3" />
            <Dot s={s} x={curve.best.v} y={Math.min(curve.best.va, ymax)} r={5} color={C.green} title="best validation" />
            <Label s={s} x={curve.best.v} y={Math.min(curve.best.va, ymax)} dy={-10} anchor="middle" color={C.green} size={11}>
              sweet spot
            </Label>
          </>
        )}
      </Plot>
      <Legend items={[{ label: "train MSE", color: C.orange }, { label: "validation MSE", color: C.blue }]} />
    </Figure>
  );
}
