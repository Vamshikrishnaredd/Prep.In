// Small linear-algebra helpers for the visuals. 2D first, plus a few general n x m tools.

export type Vec2 = [number, number];
/** Row-major 2 x 2 matrix: [[a, b], [c, d]]. */
export type Mat2 = [[number, number], [number, number]];
export type Matrix = number[][];

export const add = (u: Vec2, v: Vec2): Vec2 => [u[0] + v[0], u[1] + v[1]];
export const sub = (u: Vec2, v: Vec2): Vec2 => [u[0] - v[0], u[1] - v[1]];
export const scale = (u: Vec2, k: number): Vec2 => [u[0] * k, u[1] * k];
export const dot = (u: Vec2, v: Vec2) => u[0] * v[0] + u[1] * v[1];
export const cross = (u: Vec2, v: Vec2) => u[0] * v[1] - u[1] * v[0];
export const norm = (u: Vec2) => Math.hypot(u[0], u[1]);
export const normalize = (u: Vec2): Vec2 => {
  const n = norm(u);
  return n === 0 ? [0, 0] : [u[0] / n, u[1] / n];
};
/** Angle between two vectors in radians, in [0, pi]. */
export const angleBetween = (u: Vec2, v: Vec2) => {
  const n = norm(u) * norm(v);
  return n === 0 ? 0 : Math.acos(Math.max(-1, Math.min(1, dot(u, v) / n)));
};
export const rotate = (u: Vec2, theta: number): Vec2 => [
  u[0] * Math.cos(theta) - u[1] * Math.sin(theta),
  u[0] * Math.sin(theta) + u[1] * Math.cos(theta),
];
/** Projection of u onto v. */
export const project = (u: Vec2, v: Vec2): Vec2 => {
  const vv = dot(v, v);
  return vv === 0 ? [0, 0] : scale(v, dot(u, v) / vv);
};

export const mat2 = (a: number, b: number, c: number, d: number): Mat2 => [
  [a, b],
  [c, d],
];
export const I2: Mat2 = mat2(1, 0, 0, 1);
export const mulVec = (m: Mat2, v: Vec2): Vec2 => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
export const mul2 = (A: Mat2, B: Mat2): Mat2 => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
export const det2 = (m: Mat2) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
export const transpose2 = (m: Mat2): Mat2 => mat2(m[0][0], m[1][0], m[0][1], m[1][1]);
export function inv2(m: Mat2): Mat2 | null {
  const d = det2(m);
  if (Math.abs(d) < 1e-12) return null;
  return mat2(m[1][1] / d, -m[0][1] / d, -m[1][0] / d, m[0][0] / d);
}
/** Linear interpolation between two matrices (used to animate a transform from I to M). */
export const lerpMat2 = (A: Mat2, B: Mat2, t: number): Mat2 =>
  mat2(
    A[0][0] + (B[0][0] - A[0][0]) * t,
    A[0][1] + (B[0][1] - A[0][1]) * t,
    A[1][0] + (B[1][0] - A[1][0]) * t,
    A[1][1] + (B[1][1] - A[1][1]) * t,
  );

export type Eig2 =
  | { real: true; values: [number, number]; vectors: [Vec2, Vec2] }
  | { real: false; re: number; im: number };

/** Eigen-decomposition of a 2 x 2 matrix. Eigenvectors are unit length, sorted by |lambda| desc. */
export function eig2(m: Mat2): Eig2 {
  const [[a, b], [c, d]] = m;
  const tr = a + d;
  const det = a * d - b * c;
  const disc = (tr * tr) / 4 - det;
  if (disc < -1e-12) return { real: false, re: tr / 2, im: Math.sqrt(-disc) };
  const s = Math.sqrt(Math.max(0, disc));
  const l1 = tr / 2 + s;
  const l2 = tr / 2 - s;
  const vecFor = (l: number): Vec2 => {
    // (A - lI) v = 0. Each row gives a candidate null vector; keep the better-conditioned one.
    const r1: Vec2 = [b, l - a];
    const r2: Vec2 = [l - d, c];
    const best = norm(r1) >= norm(r2) ? r1 : r2;
    if (norm(best) < 1e-9) return [1, 0]; // A = lI: every vector is an eigenvector.
    return normalize(best);
  };
  let v1 = vecFor(l1);
  let v2 = vecFor(l2);
  // Repeated eigenvalue of a diagonal-ish matrix: give two independent axes.
  if (Math.abs(l1 - l2) < 1e-9 && Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9) {
    v1 = [1, 0];
    v2 = [0, 1];
  }
  const pairs: [number, Vec2][] = [
    [l1, v1],
    [l2, v2],
  ];
  pairs.sort((p, q) => Math.abs(q[0]) - Math.abs(p[0]));
  return { real: true, values: [pairs[0][0], pairs[1][0]], vectors: [pairs[0][1], pairs[1][1]] };
}

/** Symmetric 2 x 2 eigen-decomposition, values sorted descending. */
export function eigSym2(m: Mat2): { values: [number, number]; vectors: [Vec2, Vec2] } {
  const a = m[0][0];
  const b = (m[0][1] + m[1][0]) / 2;
  const d = m[1][1];
  const tr = a + d;
  const disc = Math.sqrt(((a - d) / 2) ** 2 + b * b);
  const l1 = tr / 2 + disc;
  const l2 = tr / 2 - disc;
  const theta = 0.5 * Math.atan2(2 * b, a - d);
  const v1: Vec2 = [Math.cos(theta), Math.sin(theta)];
  const v2: Vec2 = [-Math.sin(theta), Math.cos(theta)];
  return { values: [l1, l2], vectors: [v1, v2] };
}

/**
 * SVD of a 2 x 2 matrix: M = U * diag(S) * V^T.
 * U and V are returned as column pairs [u1, u2] and [v1, v2].
 */
export function svd2(m: Mat2): { U: [Vec2, Vec2]; S: [number, number]; V: [Vec2, Vec2] } {
  const ata = mul2(transpose2(m), m);
  const { values, vectors } = eigSym2(ata);
  const s1 = Math.sqrt(Math.max(0, values[0]));
  const s2 = Math.sqrt(Math.max(0, values[1]));
  const [v1, v2] = vectors;
  const u1: Vec2 = s1 > 1e-12 ? scale(mulVec(m, v1), 1 / s1) : [1, 0];
  let u2: Vec2;
  if (s2 > 1e-12) u2 = scale(mulVec(m, v2), 1 / s2);
  else {
    // Pick u2 perpendicular to u1, matching orientation of V.
    const sgn = Math.sign(cross(v1, v2)) || 1;
    u2 = [-u1[1] * sgn, u1[0] * sgn];
  }
  return { U: [u1, u2], S: [s1, s2], V: [v1, v2] };
}

// ---------- general matrices ----------

export const zeros = (r: number, c: number): Matrix => Array.from({ length: r }, () => new Array(c).fill(0));
export const transpose = (A: Matrix): Matrix => A[0].map((_, j) => A.map((row) => row[j]));
export function matmul(A: Matrix, B: Matrix): Matrix {
  const out = zeros(A.length, B[0].length);
  for (let i = 0; i < A.length; i++)
    for (let k = 0; k < B.length; k++) {
      const a = A[i][k];
      for (let j = 0; j < B[0].length; j++) out[i][j] += a * B[k][j];
    }
  return out;
}
export const matvec = (A: Matrix, x: readonly number[]) => A.map((row) => row.reduce((s, a, j) => s + a * x[j], 0));

/** Solve A x = b with Gaussian elimination and partial pivoting. Returns null if singular. */
export function solve(A: Matrix, b: readonly number[]): number[] | null {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-12) return null;
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col] / M[col][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  return M.map((row, i) => row[n] / M[i][i]);
}

/** Least squares (optionally ridge): argmin ||X w - y||^2 + lambda ||w||^2. */
export function lstsq(X: Matrix, y: readonly number[], lambda = 0): number[] | null {
  const Xt = transpose(X);
  const XtX = matmul(Xt, X);
  for (let i = 0; i < XtX.length; i++) XtX[i][i] += lambda;
  const Xty = matvec(Xt, y);
  return solve(XtX, Xty);
}

/**
 * Fit a polynomial of the given degree. x is rescaled to [-1, 1] internally for stability;
 * use the returned predict() rather than the raw coefficients.
 */
export function polyfit(x: readonly number[], y: readonly number[], degree: number, lambda = 0) {
  const lo = Math.min(...x);
  const hi = Math.max(...x);
  const mid = (lo + hi) / 2;
  const half = (hi - lo) / 2 || 1;
  const feats = (v: number) => {
    const t = (v - mid) / half;
    return Array.from({ length: degree + 1 }, (_, p) => t ** p);
  };
  const X = x.map(feats);
  const w = lstsq(X, y, lambda) ?? new Array(degree + 1).fill(0);
  const predict = (v: number) => feats(v).reduce((s, f, i) => s + f * w[i], 0);
  return { w, predict };
}
