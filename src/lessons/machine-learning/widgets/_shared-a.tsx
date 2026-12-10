// Shared helpers for the machine-learning lessons in part A (foundations, k-NN, logistic regression,
// bias-variance, regularization, cross-validation, metrics, feature engineering).
// Pure functions and hook-free presentational SVG components; imported only by client widgets.

import type { ReactNode } from "react";
import { C, mix } from "@/components/viz/colors";
import type { Scale } from "@/components/viz/plot";
import { lstsq, solve } from "@/lib/linalg";
import { mulberry32, randn, shuffle, type Rng } from "@/lib/rng";

// ---------------------------------------------------------------------------
// Labeled 2D points and toy datasets (all seeded, so render stays deterministic)
// ---------------------------------------------------------------------------

export type LPt = { x: number; y: number; c: number };

export const CLASS_COLORS = [C.blue, C.orange, C.aqua] as const;

export type BlobSpec = { cx: number; cy: number; n: number; c: number; sd?: number; sx?: number; sy?: number; rho?: number };

/** Gaussian blobs. sx/sy override sd per axis; rho adds correlation. */
export function gaussianBlobs(seed: number, specs: readonly BlobSpec[]): LPt[] {
  const rng = mulberry32(seed);
  const out: LPt[] = [];
  for (const b of specs) {
    const sx = b.sx ?? b.sd ?? 1;
    const sy = b.sy ?? b.sd ?? 1;
    const rho = b.rho ?? 0;
    for (let i = 0; i < b.n; i++) {
      const z1 = randn(rng);
      const z2 = randn(rng);
      out.push({ x: b.cx + sx * z1, y: b.cy + sy * (rho * z1 + Math.sqrt(1 - rho * rho) * z2), c: b.c });
    }
  }
  return out;
}

/** Two interleaving half circles, roughly in [-1.2, 2.2] x [-0.8, 1.3]. */
export function twoMoons(seed: number, n: number, noise: number): LPt[] {
  const rng = mulberry32(seed);
  const out: LPt[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2;
    const t = Math.PI * rng();
    const x = c === 0 ? Math.cos(t) : 1 - Math.cos(t);
    const y = c === 0 ? Math.sin(t) : 0.5 - Math.sin(t);
    out.push({ x: x + randn(rng, 0, noise), y: y + randn(rng, 0, noise), c });
  }
  return out;
}

/** Inner disc (class 1) inside an outer ring (class 0), centered at the origin. */
export function concentricCircles(seed: number, n: number, noise: number, inner = 0.45): LPt[] {
  const rng = mulberry32(seed);
  const out: LPt[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2;
    const t = 2 * Math.PI * rng();
    const r = c === 1 ? inner : 1;
    out.push({ x: r * Math.cos(t) + randn(rng, 0, noise), y: r * Math.sin(t) + randn(rng, 0, noise), c });
  }
  return out;
}

/** XOR: class 1 when x and y have the same sign. Uniform in [-1, 1]^2 plus label noise. */
export function xorData(seed: number, n: number, flip = 0): LPt[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const x = 2 * rng() - 1;
    const y = 2 * rng() - 1;
    let c = x * y > 0 ? 1 : 0;
    if (rng() < flip) c = 1 - c;
    return { x, y, c };
  });
}

/** Shuffle with a seed, then cut into [first frac, rest]. */
export function seededSplit<T>(seed: number, arr: readonly T[], frac: number): [T[], T[]] {
  const sh = shuffle(mulberry32(seed), arr);
  const k = Math.round(arr.length * frac);
  return [sh.slice(0, k), sh.slice(k)];
}

export function accuracy(pred: readonly number[], truth: readonly number[]): number {
  let ok = 0;
  for (let i = 0; i < truth.length; i++) if (pred[i] === truth[i]) ok++;
  return truth.length ? ok / truth.length : NaN;
}

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/** -log(p) with p clipped, as sklearn's log_loss does. */
export function nll(p: number): number {
  return -Math.log(Math.min(1 - 1e-15, Math.max(1e-15, p)));
}

export { randn, mulberry32, shuffle };
export type { Rng };

// ---------------------------------------------------------------------------
// Class markers: shape AND color encode the class (circle, square, triangle).
// ---------------------------------------------------------------------------

export function ClassMark({
  s,
  x,
  y,
  c,
  r = 5,
  stroke = "#ffffff",
  strokeWidth = 1.5,
  opacity = 1,
  hollow = false,
  title,
}: {
  s: Scale;
  x: number;
  y: number;
  c: number;
  r?: number;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  hollow?: boolean;
  title?: string;
}) {
  const col = CLASS_COLORS[c % CLASS_COLORS.length];
  const px = s.x(x);
  const py = s.y(y);
  const fill = hollow ? "#ffffff" : col;
  const st = hollow ? col : stroke;
  const sw = hollow ? 1.75 : strokeWidth;
  const t = title ? <title>{title}</title> : null;
  if (c === 1) {
    const h = r * 0.9;
    return (
      <rect x={px - h} y={py - h} width={2 * h} height={2 * h} rx={1.5} fill={fill} fillOpacity={opacity} stroke={st} strokeWidth={sw} strokeOpacity={opacity}>
        {t}
      </rect>
    );
  }
  if (c === 2) {
    const R = r * 1.25;
    const d = `M${px},${py - R}L${px + R * 0.866},${py + R * 0.5}L${px - R * 0.866},${py + R * 0.5}Z`;
    return (
      <path d={d} fill={fill} fillOpacity={opacity} stroke={st} strokeWidth={sw} strokeOpacity={opacity} strokeLinejoin="round">
        {t}
      </path>
    );
  }
  return (
    <circle cx={px} cy={py} r={r} fill={fill} fillOpacity={opacity} stroke={st} strokeWidth={sw} strokeOpacity={opacity}>
      {t}
    </circle>
  );
}

// ---------------------------------------------------------------------------
// Decision-region / probability backgrounds on a coarse grid.
// Adjacent cells with the same color are merged into one rect, so SVGs stay light.
// ---------------------------------------------------------------------------

export type RegionGrid = { x: [number, number]; y: [number, number]; nx: number; ny: number; colors: string[][] };

/** colorAt is evaluated at every cell center. Row 0 is the top row. */
export function makeRegionGrid(x: [number, number], y: [number, number], nx: number, ny: number, colorAt: (x: number, y: number) => string): RegionGrid {
  const dx = (x[1] - x[0]) / nx;
  const dy = (y[1] - y[0]) / ny;
  const colors: string[][] = [];
  for (let r = 0; r < ny; r++) {
    const yc = y[1] - (r + 0.5) * dy;
    const row: string[] = [];
    for (let k = 0; k < nx; k++) row.push(colorAt(x[0] + (k + 0.5) * dx, yc));
    colors.push(row);
  }
  return { x, y, nx, ny, colors };
}

export function RegionRects({ s, grid, opacity = 1 }: { s: Scale; grid: RegionGrid; opacity?: number }) {
  const dx = (grid.x[1] - grid.x[0]) / grid.nx;
  const dy = (grid.y[1] - grid.y[0]) / grid.ny;
  const runs: { r: number; k0: number; k1: number; color: string }[] = [];
  grid.colors.forEach((row, r) => {
    let k0 = 0;
    for (let k = 1; k <= row.length; k++) {
      if (k === row.length || row[k] !== row[k0]) {
        runs.push({ r, k0, k1: k, color: row[k0] });
        k0 = k;
      }
    }
  });
  return (
    <g opacity={opacity}>
      {runs.map((u) => {
        const x0 = s.x(grid.x[0] + u.k0 * dx);
        const x1 = s.x(grid.x[0] + u.k1 * dx);
        const y0 = s.y(grid.y[1] - u.r * dy);
        const y1 = s.y(grid.y[1] - (u.r + 1) * dy);
        return <rect key={`${u.r}-${u.k0}`} x={x0} y={y0} width={x1 - x0 + 0.6} height={y1 - y0 + 0.6} fill={u.color} />;
      })}
    </g>
  );
}

/** Light tint of a class color for region maps. */
export function classTint(c: number, strength = 0.26): string {
  return mix("#ffffff", CLASS_COLORS[c % CLASS_COLORS.length], strength);
}

/** Probability of class 1 -> background color (blue for class 0, orange for class 1), quantized for merging. */
export function probTint(p: number, strength = 0.6): string {
  const q = Math.round(Math.min(1, Math.max(0, p)) * 20) / 20;
  return q < 0.5 ? mix("#ffffff", CLASS_COLORS[0], (0.5 - q) * 2 * strength) : mix("#ffffff", CLASS_COLORS[1], (q - 0.5) * 2 * strength);
}

// ---------------------------------------------------------------------------
// Models
// ---------------------------------------------------------------------------

export type Metric = "euclidean" | "manhattan";

export function distance(metric: Metric, ax: number, ay: number, bx: number, by: number): number {
  return metric === "euclidean" ? Math.hypot(ax - bx, ay - by) : Math.abs(ax - bx) + Math.abs(ay - by);
}

/** Indices of the k nearest training points (ties broken by index), with their distances. */
export function nearest(train: readonly LPt[], qx: number, qy: number, k: number, metric: Metric = "euclidean"): { i: number; d: number }[] {
  const ds = train.map((p, i) => ({ i, d: distance(metric, p.x, p.y, qx, qy) }));
  ds.sort((a, b) => a.d - b.d || a.i - b.i);
  return ds.slice(0, Math.min(k, ds.length));
}

/** Majority vote of the k nearest neighbors. Ties go to the tied class whose member is nearest. */
export function knnPredict(train: readonly LPt[], qx: number, qy: number, k: number, nClasses = 2, metric: Metric = "euclidean") {
  const nb = nearest(train, qx, qy, k, metric);
  const votes = new Array(nClasses).fill(0);
  for (const { i } of nb) votes[train[i].c]++;
  const top = Math.max(...votes);
  let pred = votes.indexOf(top);
  if (votes.filter((v) => v === top).length > 1) {
    for (const { i } of nb)
      if (votes[train[i].c] === top) {
        pred = train[i].c;
        break;
      }
  }
  return { pred, votes, nb };
}

/**
 * Logistic regression by Newton's method (IRLS). X must include a leading column of 1s.
 * Minimizes  sum_i w_i * logloss_i + (l2 / 2) * ||beta[1:]||^2  (the intercept is not penalized).
 */
export function fitLogistic(X: readonly (readonly number[])[], y: readonly number[], opts: { l2?: number; weights?: readonly number[]; iters?: number } = {}): number[] {
  const { l2 = 1e-3, weights, iters = 30 } = opts;
  const n = X.length;
  const p = X[0]?.length ?? 1;
  let beta = new Array(p).fill(0);
  for (let it = 0; it < iters; it++) {
    const g = new Array(p).fill(0);
    const H = Array.from({ length: p }, () => new Array(p).fill(0));
    for (let i = 0; i < n; i++) {
      const xi = X[i];
      const wi = weights ? weights[i] : 1;
      let z = 0;
      for (let j = 0; j < p; j++) z += xi[j] * beta[j];
      const pi = sigmoid(z);
      const r = wi * (pi - y[i]);
      const h = wi * Math.max(pi * (1 - pi), 1e-10);
      for (let j = 0; j < p; j++) {
        g[j] += r * xi[j];
        for (let k = j; k < p; k++) H[j][k] += h * xi[j] * xi[k];
      }
    }
    for (let j = 0; j < p; j++) for (let k = 0; k < j; k++) H[j][k] = H[k][j];
    for (let j = 1; j < p; j++) {
      g[j] += l2 * beta[j];
      H[j][j] += l2;
    }
    H[0][0] += 1e-9;
    const step = solve(H, g);
    if (!step) break;
    // Damp huge steps (separable data) so the iteration stays stable.
    const big = Math.max(...step.map(Math.abs));
    const f = big > 5 ? 5 / big : 1;
    beta = beta.map((b, j) => b - f * step[j]);
    if (big < 1e-9) break;
  }
  return beta;
}

export function predictLogistic(beta: readonly number[], row: readonly number[]): number {
  let z = 0;
  for (let j = 0; j < beta.length; j++) z += beta[j] * row[j];
  return sigmoid(z);
}

// ---------------------------------------------------------------------------
// Polynomials in a well-conditioned (Legendre) basis on a fixed domain.
// ---------------------------------------------------------------------------

export function legendreRow(t: number, degree: number): number[] {
  const out = [1];
  if (degree >= 1) out.push(t);
  for (let n = 1; n < degree; n++) out.push(((2 * n + 1) * t * out[n] - n * out[n - 1]) / (n + 1));
  return out;
}

/** Least-squares polynomial of the given degree (optionally ridge) with x mapped from [lo, hi] to [-1, 1]. */
export function fitPoly(xs: readonly number[], ys: readonly number[], degree: number, lo = 0, hi = 1, lambda = 0) {
  const toT = (x: number) => (2 * (x - lo)) / (hi - lo) - 1;
  const X = xs.map((x) => legendreRow(toT(x), degree));
  const w = lstsq(X, ys, lambda) ?? new Array(degree + 1).fill(0);
  const predict = (x: number) => {
    const row = legendreRow(toT(x), degree);
    let v = 0;
    for (let j = 0; j < row.length; j++) v += row[j] * w[j];
    return v;
  };
  return { w, predict };
}

export const meanOf = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export function mseOf(pred: readonly number[], truth: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < truth.length; i++) s += (pred[i] - truth[i]) ** 2;
  return s / truth.length;
}

/** Small colored pill used in a few readouts and tables. */
export function Pill({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: mix("#ffffff", color, 0.16), color: mix(color, C.ink, 0.35) }}>
      {children}
    </span>
  );
}
