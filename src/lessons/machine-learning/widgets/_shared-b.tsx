// Shared helpers for the part-B machine-learning lessons: seeded datasets, a decision-region
// renderer, marching-squares contours, a tiny CART implementation and class markers.
// No hooks here, so these can be used from any client widget.

import { C, mix } from "@/components/viz/colors";
import type { Scale } from "@/components/viz/plot";
import { mulberry32, randn, type Rng } from "@/lib/rng";

// ------------------------------------------------------------------
// Labeled points and class colors
// ------------------------------------------------------------------

export type LP = { x: number; y: number; c: number };

export const CLASS_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet, C.red] as const;
export const classColor = (c: number): string => CLASS_COLORS[((c % CLASS_COLORS.length) + CLASS_COLORS.length) % CLASS_COLORS.length];
/** A light tint of a class color for filled regions. */
export const classTint = (c: number, t = 0.78): string => mix(classColor(c), "#ffffff", t);

/**
 * A point marker whose shape also encodes the class (circle, square, triangle, diamond), so identity
 * never depends on color alone.
 */
export function ClassMark({
  s,
  x,
  y,
  c,
  r = 4.5,
  color,
  stroke = "#ffffff",
  strokeWidth = 1.25,
  opacity = 1,
  hollow = false,
  className,
}: {
  s: Scale;
  x: number;
  y: number;
  c: number;
  r?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  hollow?: boolean;
  className?: string;
}) {
  const cx = s.x(x);
  const cy = s.y(y);
  const fill = color ?? classColor(c);
  const common = {
    fill: hollow ? "#ffffff" : fill,
    fillOpacity: opacity,
    stroke: hollow ? fill : stroke,
    strokeWidth: hollow ? 1.75 : strokeWidth,
    strokeOpacity: opacity,
    className,
  };
  const k = ((c % 4) + 4) % 4;
  if (k === 0) return <circle cx={cx} cy={cy} r={r} {...common} />;
  if (k === 1) {
    const h = r * 0.88;
    return <rect x={cx - h} y={cy - h} width={2 * h} height={2 * h} rx={1.2} {...common} />;
  }
  if (k === 2) {
    const h = r * 1.2;
    return <path d={`M${cx},${cy - h}L${cx + h * 0.95},${cy + h * 0.7}L${cx - h * 0.95},${cy + h * 0.7}Z`} strokeLinejoin="round" {...common} />;
  }
  const h = r * 1.2;
  return <path d={`M${cx},${cy - h}L${cx + h},${cy}L${cx},${cy + h}L${cx - h},${cy}Z`} strokeLinejoin="round" {...common} />;
}

// ------------------------------------------------------------------
// Seeded datasets
// ------------------------------------------------------------------

export type BlobSpec = { cx: number; cy: number; n: number; c: number; sd?: number; sx?: number; sy?: number; rho?: number };

/** Gaussian blobs, optionally elongated (sx, sy) and correlated (rho). */
export function blobs(seed: number, specs: readonly BlobSpec[]): LP[] {
  const rng = mulberry32(seed);
  const out: LP[] = [];
  for (const b of specs) {
    const sx = b.sx ?? b.sd ?? 0.5;
    const sy = b.sy ?? b.sd ?? 0.5;
    const rho = b.rho ?? 0;
    for (let i = 0; i < b.n; i++) {
      const z1 = randn(rng);
      const z2 = randn(rng);
      out.push({ x: b.cx + sx * z1, y: b.cy + sy * (rho * z1 + Math.sqrt(1 - rho * rho) * z2), c: b.c });
    }
  }
  return out;
}

/** Two interleaving half circles (same construction as sklearn.datasets.make_moons). */
export function moons(seed: number, n: number, noise: number): LP[] {
  const rng = mulberry32(seed);
  const nOut = Math.floor(n / 2);
  const nIn = n - nOut;
  const out: LP[] = [];
  for (let i = 0; i < nOut; i++) {
    const t = (Math.PI * i) / Math.max(1, nOut - 1);
    out.push({ x: Math.cos(t) + randn(rng, 0, noise), y: Math.sin(t) + randn(rng, 0, noise), c: 0 });
  }
  for (let i = 0; i < nIn; i++) {
    const t = (Math.PI * i) / Math.max(1, nIn - 1);
    out.push({ x: 1 - Math.cos(t) + randn(rng, 0, noise), y: 0.5 - Math.sin(t) + randn(rng, 0, noise), c: 1 });
  }
  return out;
}

/** Two concentric rings (like make_circles): class 0 outside, class 1 inside. */
export function circles(seed: number, n: number, noise: number, factor = 0.45): LP[] {
  const rng = mulberry32(seed);
  const nOut = Math.floor(n / 2);
  const out: LP[] = [];
  for (let i = 0; i < n; i++) {
    const inner = i >= nOut;
    const t = rng() * 2 * Math.PI;
    const r = inner ? factor : 1;
    out.push({ x: r * Math.cos(t) + randn(rng, 0, noise), y: r * Math.sin(t) + randn(rng, 0, noise), c: inner ? 1 : 0 });
  }
  return out;
}

/** XOR pattern on [-1, 1]²: label = sign(x) == sign(y). */
export function xorData(seed: number, n: number, noise = 0.12): LP[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const x = rng() * 2 - 1;
    const y = rng() * 2 - 1;
    const c = x * y > 0 ? 0 : 1;
    return { x: x + randn(rng, 0, noise), y: y + randn(rng, 0, noise), c };
  });
}

/** Bootstrap sample of indices 0..n-1 (with replacement). */
export function bootstrapIdx(rng: Rng, n: number): number[] {
  return Array.from({ length: n }, () => Math.floor(rng() * n));
}

// ------------------------------------------------------------------
// Grids, decision regions and contours
// ------------------------------------------------------------------

/** Values sampled on an nx × ny lattice that includes both edges of [x0, x1] × [y0, y1]. Row j = 0 is the bottom. */
export type Grid = { x: [number, number]; y: [number, number]; nx: number; ny: number; v: Float64Array };

export function evalGrid(x: [number, number], y: [number, number], nx: number, ny: number, f: (x: number, y: number) => number): Grid {
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const yv = y[0] + ((y[1] - y[0]) * j) / (ny - 1);
    for (let i = 0; i < nx; i++) v[j * nx + i] = f(x[0] + ((x[1] - x[0]) * i) / (nx - 1), yv);
  }
  return { x, y, nx, ny, v };
}

/**
 * Fill each lattice cell with color(value). Horizontal runs of identical color are merged into one
 * <rect>, so quantize continuous values in `color` to keep the element count low.
 */
export function RegionFill({ s, grid, color, opacity = 1 }: { s: Scale; grid: Grid; color: (v: number) => string; opacity?: number }) {
  const { nx, ny, v } = grid;
  const dx = (grid.x[1] - grid.x[0]) / (nx - 1);
  const dy = (grid.y[1] - grid.y[0]) / (ny - 1);
  const rects: { x0: number; x1: number; yc: number; fill: string }[] = [];
  for (let j = 0; j < ny; j++) {
    const yc = grid.y[0] + dy * j;
    let start = 0;
    let cur = color(v[j * nx]);
    for (let i = 1; i <= nx; i++) {
      const c = i < nx ? color(v[j * nx + i]) : "";
      if (c !== cur) {
        rects.push({ x0: grid.x[0] + dx * (start - 0.5), x1: grid.x[0] + dx * (i - 0.5), yc, fill: cur });
        start = i;
        cur = c;
      }
    }
  }
  const hy = (dy * s.ky) / 2;
  return (
    <g opacity={opacity}>
      {rects.map((r, k) => (
        <rect key={k} x={s.x(r.x0)} y={s.y(r.yc) - hy - 0.35} width={s.x(r.x1) - s.x(r.x0) + 0.35} height={2 * hy + 0.7} fill={r.fill} />
      ))}
    </g>
  );
}

/** Marching-squares contour of a grid at `level`, as SVG path data. */
export function contourPath(s: Scale, grid: Grid, level: number): string {
  const { nx, ny, v } = grid;
  const X = (i: number) => grid.x[0] + ((grid.x[1] - grid.x[0]) * i) / (nx - 1);
  const Y = (j: number) => grid.y[0] + ((grid.y[1] - grid.y[0]) * j) / (ny - 1);
  const parts: string[] = [];
  const P = (x: number, y: number) => `${s.x(x).toFixed(1)},${s.y(y).toFixed(1)}`;
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = v[j * nx + i]; // bottom-left
      const b = v[j * nx + i + 1]; // bottom-right
      const c = v[(j + 1) * nx + i + 1]; // top-right
      const d = v[(j + 1) * nx + i]; // top-left
      if (![a, b, c, d].every(Number.isFinite)) continue;
      const idx = (a >= level ? 1 : 0) | (b >= level ? 2 : 0) | (c >= level ? 4 : 0) | (d >= level ? 8 : 0);
      if (idx === 0 || idx === 15) continue;
      const t = (p: number, q: number) => (Math.abs(q - p) < 1e-12 ? 0.5 : (level - p) / (q - p));
      const bottom = () => P(X(i) + t(a, b) * (X(i + 1) - X(i)), Y(j));
      const right = () => P(X(i + 1), Y(j) + t(b, c) * (Y(j + 1) - Y(j)));
      const top = () => P(X(i) + t(d, c) * (X(i + 1) - X(i)), Y(j + 1));
      const left = () => P(X(i), Y(j) + t(a, d) * (Y(j + 1) - Y(j)));
      const seg = (p: string, q: string) => parts.push(`M${p}L${q}`);
      switch (idx) {
        case 1:
        case 14:
          seg(left(), bottom());
          break;
        case 2:
        case 13:
          seg(bottom(), right());
          break;
        case 3:
        case 12:
          seg(left(), right());
          break;
        case 4:
        case 11:
          seg(right(), top());
          break;
        case 6:
        case 9:
          seg(bottom(), top());
          break;
        case 7:
        case 8:
          seg(left(), top());
          break;
        case 5:
          seg(left(), top());
          seg(bottom(), right());
          break;
        case 10:
          seg(left(), bottom());
          seg(right(), top());
          break;
      }
    }
  }
  return parts.join("");
}

/** Cell-edge boundaries between lattice cells whose (integer) labels differ. Exact for axis-aligned models like trees. */
export function labelEdgesPath(s: Scale, grid: Grid): string {
  const { nx, ny, v } = grid;
  const dx = (grid.x[1] - grid.x[0]) / (nx - 1);
  const dy = (grid.y[1] - grid.y[0]) / (ny - 1);
  const parts: string[] = [];
  for (let j = 0; j < ny; j++) {
    const yc = grid.y[0] + dy * j;
    for (let i = 0; i < nx; i++) {
      const xc = grid.x[0] + dx * i;
      const here = v[j * nx + i];
      if (i < nx - 1 && v[j * nx + i + 1] !== here) {
        const xe = s.x(xc + dx / 2).toFixed(1);
        parts.push(`M${xe},${s.y(yc - dy / 2).toFixed(1)}V${s.y(yc + dy / 2).toFixed(1)}`);
      }
      if (j < ny - 1 && v[(j + 1) * nx + i] !== here) {
        const ye = s.y(yc + dy / 2).toFixed(1);
        parts.push(`M${s.x(xc - dx / 2).toFixed(1)},${ye}H${s.x(xc + dx / 2).toFixed(1)}`);
      }
    }
  }
  return parts.join("");
}

// ------------------------------------------------------------------
// Tiny CART (classification with Gini/entropy, regression with MSE)
// ------------------------------------------------------------------

export type Criterion = "gini" | "entropy" | "mse";

export type TNode = {
  id: number;
  depth: number;
  /** Number of training rows reaching this node (bootstrap duplicates count). */
  n: number;
  /** Class counts (classification) or [] (regression). */
  counts: number[];
  /** Majority class (classification) or mean target (regression). */
  value: number;
  impurity: number;
  /** Split feature and threshold (go left when x[feature] <= threshold); feature = -1 for a leaf. */
  feature: number;
  threshold: number;
  /** Weighted impurity decrease (n_t / N) * (imp - weighted child imp): the MDI contribution of this split. */
  decrease: number;
  left: TNode | null;
  right: TNode | null;
  idx: number[];
};

export type TreeOpts = {
  maxDepth?: number;
  minSamplesLeaf?: number;
  minSamplesSplit?: number;
  criterion?: Criterion;
  nClasses?: number;
  /** Features considered at each split (random subset without replacement). Defaults to all. */
  maxFeatures?: number;
  rng?: Rng;
};

export function impurity(counts: readonly number[], n: number, crit: Criterion): number {
  if (n <= 0) return 0;
  let s = 0;
  if (crit === "entropy") {
    for (const k of counts) if (k > 0) s -= (k / n) * Math.log2(k / n);
    return s;
  }
  for (const k of counts) s += (k / n) ** 2;
  return 1 - s;
}

export function growTree(X: readonly (readonly number[])[], y: readonly number[], opts: TreeOpts = {}, rows?: readonly number[]): TNode {
  const crit = opts.criterion ?? "gini";
  const isReg = crit === "mse";
  const maxDepth = opts.maxDepth ?? 30;
  const minLeaf = Math.max(1, opts.minSamplesLeaf ?? 1);
  const minSplit = Math.max(2, opts.minSamplesSplit ?? 2);
  const p = X[0]?.length ?? 0;
  const K = isReg ? 0 : (opts.nClasses ?? Math.max(...y) + 1);
  const all = rows ? rows.slice() : X.map((_, i) => i);
  const N = all.length;
  let nextId = 0;

  function stats(ids: readonly number[]) {
    if (isReg) {
      let sm = 0;
      let sq = 0;
      for (const i of ids) {
        sm += y[i];
        sq += y[i] * y[i];
      }
      const m = ids.length ? sm / ids.length : 0;
      return { counts: [] as number[], value: m, impurity: ids.length ? Math.max(0, sq / ids.length - m * m) : 0 };
    }
    const counts = new Array<number>(K).fill(0);
    for (const i of ids) counts[y[i]]++;
    let best = 0;
    for (let k = 1; k < K; k++) if (counts[k] > counts[best]) best = k;
    return { counts, value: best, impurity: impurity(counts, ids.length, crit) };
  }

  /** sorted[f] holds the node's rows ordered by feature f (presorted once at the root, then partitioned). */
  function bestSplit(sorted: readonly (readonly number[])[], parentImp: number) {
    const n = sorted[0].length;
    let feats = Array.from({ length: p }, (_, j) => j);
    if (opts.maxFeatures && opts.maxFeatures < p && opts.rng) {
      const r = opts.rng;
      for (let a = feats.length - 1; a > 0; a--) {
        const b = Math.floor(r() * (a + 1));
        [feats[a], feats[b]] = [feats[b], feats[a]];
      }
      feats = feats.slice(0, opts.maxFeatures);
    }
    let best: { f: number; t: number; w: number } | null = null;
    for (const f of feats) {
      const ord = sorted[f];
      if (isReg) {
        let sl = 0;
        let ql = 0;
        let sr = 0;
        let qr = 0;
        for (const i of ord) {
          sr += y[i];
          qr += y[i] * y[i];
        }
        for (let k = 0; k < n - 1; k++) {
          const yi = y[ord[k]];
          sl += yi;
          ql += yi * yi;
          sr -= yi;
          qr -= yi * yi;
          const v0 = X[ord[k]][f];
          const v1 = X[ord[k + 1]][f];
          if (v0 === v1) continue;
          const nl = k + 1;
          const nr = n - nl;
          if (nl < minLeaf || nr < minLeaf) continue;
          const il = Math.max(0, ql / nl - (sl / nl) ** 2);
          const ir = Math.max(0, qr / nr - (sr / nr) ** 2);
          const w = (nl * il + nr * ir) / n;
          if (!best || w < best.w - 1e-12) best = { f, t: (v0 + v1) / 2, w };
        }
      } else {
        const cl = new Array<number>(K).fill(0);
        const cr = new Array<number>(K).fill(0);
        for (const i of ord) cr[y[i]]++;
        for (let k = 0; k < n - 1; k++) {
          const yi = y[ord[k]];
          cl[yi]++;
          cr[yi]--;
          const v0 = X[ord[k]][f];
          const v1 = X[ord[k + 1]][f];
          if (v0 === v1) continue;
          const nl = k + 1;
          const nr = n - nl;
          if (nl < minLeaf || nr < minLeaf) continue;
          const w = (nl * impurity(cl, nl, crit) + nr * impurity(cr, nr, crit)) / n;
          if (!best || w < best.w - 1e-12) best = { f, t: (v0 + v1) / 2, w };
        }
      }
    }
    if (!best || parentImp - best.w <= 1e-12) return null;
    return best;
  }

  function build(sorted: number[][], depth: number): TNode {
    const ids = sorted[0];
    const st = stats(ids);
    const node: TNode = {
      id: nextId++,
      depth,
      n: ids.length,
      counts: st.counts,
      value: st.value,
      impurity: st.impurity,
      feature: -1,
      threshold: 0,
      decrease: 0,
      left: null,
      right: null,
      idx: ids,
    };
    if (depth >= maxDepth || ids.length < minSplit || st.impurity <= 1e-12) return node;
    const sp = bestSplit(sorted, st.impurity);
    if (!sp) return node;
    const L: number[][] = [];
    const R: number[][] = [];
    for (const ord of sorted) {
      const l: number[] = [];
      const r: number[] = [];
      for (const i of ord) (X[i][sp.f] <= sp.t ? l : r).push(i);
      L.push(l);
      R.push(r);
    }
    node.feature = sp.f;
    node.threshold = sp.t;
    node.decrease = (ids.length / N) * (st.impurity - sp.w);
    node.left = build(L, depth + 1);
    node.right = build(R, depth + 1);
    return node;
  }

  const presorted = Array.from({ length: Math.max(1, p) }, (_, f) => (p ? all.slice().sort((a, b) => X[a][f] - X[b][f]) : all.slice()));
  return build(presorted, 0);
}

/** The node where x lands, treating nodes at `maxDepth` as leaves. */
export function leafOf(root: TNode, x: readonly number[], maxDepth = Infinity): TNode {
  let cur = root;
  while (cur.left && cur.right && cur.depth < maxDepth) cur = x[cur.feature] <= cur.threshold ? cur.left : cur.right;
  return cur;
}

/** Nodes in breadth-first order, down to maxDepth. */
export function nodesBFS(root: TNode, maxDepth = Infinity): TNode[] {
  const out: TNode[] = [];
  const q: TNode[] = [root];
  while (q.length) {
    const nd = q.shift()!;
    out.push(nd);
    if (nd.left && nd.right && nd.depth < maxDepth) q.push(nd.left, nd.right);
  }
  return out;
}

export function isLeafAt(nd: TNode, maxDepth = Infinity) {
  return !nd.left || !nd.right || nd.depth >= maxDepth;
}

export function treeDepth(root: TNode): number {
  return root.left && root.right ? 1 + Math.max(treeDepth(root.left), treeDepth(root.right)) : 0;
}

export function countLeaves(root: TNode, maxDepth = Infinity): number {
  return isLeafAt(root, maxDepth) ? 1 : countLeaves(root.left!, maxDepth) + countLeaves(root.right!, maxDepth);
}

export type LeafRect = { x0: number; x1: number; y0: number; y1: number; node: TNode };

/** Rectangular cells of a 2-feature tree inside the given bounds. */
export function leafRects(root: TNode, bounds: [number, number, number, number], maxDepth = Infinity): LeafRect[] {
  const out: LeafRect[] = [];
  const rec = (nd: TNode, x0: number, x1: number, y0: number, y1: number) => {
    if (isLeafAt(nd, maxDepth)) {
      out.push({ x0, x1, y0, y1, node: nd });
      return;
    }
    if (nd.feature === 0) {
      rec(nd.left!, x0, Math.min(x1, nd.threshold), y0, y1);
      rec(nd.right!, Math.max(x0, nd.threshold), x1, y0, y1);
    } else {
      rec(nd.left!, x0, x1, y0, Math.min(y1, nd.threshold));
      rec(nd.right!, x0, x1, Math.max(y0, nd.threshold), y1);
    }
  };
  rec(root, ...bounds);
  return out;
}

/** Like leafOf, but `stop(node)` decides which nodes act as leaves (for pruning and step-by-step growth). */
export function leafOfBy(root: TNode, x: readonly number[], stop: (nd: TNode) => boolean): TNode {
  let cur = root;
  while (cur.left && cur.right && !stop(cur)) cur = x[cur.feature] <= cur.threshold ? cur.left : cur.right;
  return cur;
}

/** Like leafRects, but `stop(node)` decides which nodes act as leaves. */
export function leafRectsBy(root: TNode, bounds: [number, number, number, number], stop: (nd: TNode) => boolean): LeafRect[] {
  const out: LeafRect[] = [];
  const rec = (nd: TNode, x0: number, x1: number, y0: number, y1: number) => {
    if (!nd.left || !nd.right || stop(nd)) {
      out.push({ x0, x1, y0, y1, node: nd });
      return;
    }
    if (nd.feature === 0) {
      rec(nd.left, x0, Math.min(x1, nd.threshold), y0, y1);
      rec(nd.right, Math.max(x0, nd.threshold), x1, y0, y1);
    } else {
      rec(nd.left, x0, x1, y0, Math.min(y1, nd.threshold));
      rec(nd.right, x0, x1, Math.max(y0, nd.threshold), y1);
    }
  };
  rec(root, ...bounds);
  return out;
}

/**
 * Minimal cost-complexity pruning (weakest link, as in sklearn's ccp_alpha) using
 * R(t) = (n_t / N) * impurity(t). Returns the alpha at which each internal node becomes a leaf.
 */
export function pruningPath(root: TNode): { alphas: number[]; prunedAt: Map<number, number> } {
  const N = root.n;
  const prunedAt = new Map<number, number>();
  const alphas: number[] = [0];
  const R = (nd: TNode) => (nd.n / N) * nd.impurity;
  const isLeaf = (nd: TNode) => !nd.left || !nd.right || prunedAt.has(nd.id);
  const sub = (nd: TNode): { r: number; leaves: number } => {
    if (isLeaf(nd)) return { r: R(nd), leaves: 1 };
    const a = sub(nd.left!);
    const b = sub(nd.right!);
    return { r: a.r + b.r, leaves: a.leaves + b.leaves };
  };
  let last = 0;
  for (let guard = 0; guard < 1000 && !isLeaf(root); guard++) {
    let best: TNode | null = null;
    let bestG = Infinity;
    const stack: TNode[] = [root];
    while (stack.length) {
      const nd = stack.pop()!;
      if (isLeaf(nd)) continue;
      const st = sub(nd);
      const g = (R(nd) - st.r) / (st.leaves - 1);
      if (g < bestG - 1e-15) {
        bestG = g;
        best = nd;
      }
      stack.push(nd.right!, nd.left!);
    }
    if (!best) break;
    last = Math.max(last, bestG);
    prunedAt.set(best.id, last);
    alphas.push(last);
  }
  return { alphas, prunedAt };
}

// ------------------------------------------------------------------
// k-means (Lloyd), k-means++ seeding, silhouette
// ------------------------------------------------------------------

export type XY = { x: number; y: number };
export type Centroid = [number, number];

export function nearest(p: XY, cents: readonly Centroid[]): { k: number; d2: number } {
  let k = 0;
  let d2 = Infinity;
  for (let j = 0; j < cents.length; j++) {
    const d = (p.x - cents[j][0]) ** 2 + (p.y - cents[j][1]) ** 2;
    if (d < d2) {
      d2 = d;
      k = j;
    }
  }
  return { k, d2 };
}

export type KMeansState = { cents: Centroid[]; labels: number[]; inertia: number };

/**
 * Lloyd's algorithm from given initial centroids. Returns the sequence of states after each assign
 * step (history[i].labels uses history[i].cents) plus the final result. Empty clusters keep their centroid.
 */
export function kmeans(pts: readonly XY[], init: readonly Centroid[], maxIter = 100) {
  let cents = init.map((c) => [c[0], c[1]] as Centroid);
  const history: KMeansState[] = [];
  let labels: number[] = [];
  for (let it = 0; it < maxIter; it++) {
    let inertia = 0;
    const next = pts.map((p) => {
      const r = nearest(p, cents);
      inertia += r.d2;
      return r.k;
    });
    history.push({ cents, labels: next, inertia });
    const changed = it === 0 || next.some((v, i) => v !== labels[i]);
    labels = next;
    if (!changed) break;
    const sx = new Array<number>(cents.length).fill(0);
    const sy = new Array<number>(cents.length).fill(0);
    const n = new Array<number>(cents.length).fill(0);
    pts.forEach((p, i) => {
      sx[labels[i]] += p.x;
      sy[labels[i]] += p.y;
      n[labels[i]]++;
    });
    cents = cents.map((c, j) => (n[j] ? ([sx[j] / n[j], sy[j] / n[j]] as Centroid) : c));
  }
  const last = history[history.length - 1];
  return { history, cents: last.cents, labels: last.labels, inertia: last.inertia };
}

/** k-means++ seeding: first center uniform, each next one with probability ∝ D(x)². Returns chosen point indices. */
export function kmeansPPIdx(pts: readonly XY[], k: number, rng: Rng): number[] {
  const chosen = [Math.floor(rng() * pts.length)];
  while (chosen.length < k) {
    const cents = chosen.map((i) => [pts[i].x, pts[i].y] as Centroid);
    const d2 = pts.map((p) => nearest(p, cents).d2);
    const tot = d2.reduce((a, b) => a + b, 0);
    let u = rng() * tot;
    let pick = pts.length - 1;
    for (let i = 0; i < pts.length; i++) {
      u -= d2[i];
      if (u <= 0) {
        pick = i;
        break;
      }
    }
    chosen.push(pick);
  }
  return chosen;
}

/** Best of `restarts` k-means++ runs (like sklearn's n_init). */
export function kmeansBest(pts: readonly XY[], k: number, seed: number, restarts = 5) {
  const rng = mulberry32(seed);
  let best: ReturnType<typeof kmeans> | null = null;
  for (let r = 0; r < restarts; r++) {
    const res = kmeans(
      pts,
      kmeansPPIdx(pts, k, rng).map((i) => [pts[i].x, pts[i].y] as Centroid),
    );
    if (!best || res.inertia < best.inertia) best = res;
  }
  return best!;
}

/** Per-point silhouette s = (b − a) / max(a, b); singletons get 0. */
export function silhouettes(pts: readonly XY[], labels: readonly number[], k: number): number[] {
  const size = new Array<number>(k).fill(0);
  for (const l of labels) size[l]++;
  return pts.map((p, i) => {
    const sum = new Array<number>(k).fill(0);
    pts.forEach((q, j) => {
      if (j !== i) sum[labels[j]] += Math.hypot(p.x - q.x, p.y - q.y);
    });
    const own = labels[i];
    if (size[own] <= 1) return 0;
    const a = sum[own] / (size[own] - 1);
    let b = Infinity;
    for (let c = 0; c < k; c++) if (c !== own && size[c] > 0) b = Math.min(b, sum[c] / size[c]);
    if (!Number.isFinite(b)) return 0;
    return (b - a) / Math.max(a, b);
  });
}

/** Fraction of points whose cluster matches the true label under the best one-to-one relabeling (k ≤ 6). */
export function matchAccuracy(labels: readonly number[], truth: readonly number[], k: number): number {
  const perms: number[][] = [];
  const rec = (cur: number[], rest: number[]) => {
    if (!rest.length) perms.push(cur);
    rest.forEach((v, i) => rec([...cur, v], [...rest.slice(0, i), ...rest.slice(i + 1)]));
  };
  rec([], Array.from({ length: k }, (_, i) => i));
  let best = 0;
  for (const pm of perms) {
    let ok = 0;
    for (let i = 0; i < labels.length; i++) if (pm[labels[i]] === truth[i]) ok++;
    best = Math.max(best, ok);
  }
  return best / labels.length;
}

/** Fraction of predictions equal to labels. */
export function accuracy(pred: readonly number[], labels: readonly number[]): number {
  if (!labels.length) return NaN;
  let ok = 0;
  for (let i = 0; i < labels.length; i++) if (pred[i] === labels[i]) ok++;
  return ok / labels.length;
}

/** Squared Euclidean distance. */
export const dist2 = (ax: number, ay: number, bx: number, by: number) => (ax - bx) ** 2 + (ay - by) ** 2;
