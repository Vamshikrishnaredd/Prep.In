// Pure math helpers shared by the linear-algebra lessons (no React).

import type { Mat2, Matrix, Vec2 } from "@/lib/linalg";

/** Smoothstep easing on [0, 1]. */
export const smooth = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

/** Apply a 2x2 matrix to a list of points. */
export const mapPts = (M: Mat2, pts: readonly Vec2[]): Vec2[] => pts.map(([x, y]) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y]);

/** Rotation matrix by theta radians. */
export const rot = (theta: number): Mat2 => [
  [Math.cos(theta), -Math.sin(theta)],
  [Math.sin(theta), Math.cos(theta)],
];

export const identity = (n: number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

/**
 * Eigen-decomposition of a symmetric n x n matrix with the cyclic Jacobi method.
 * Returns eigenvalues sorted descending and the matching unit eigenvectors (vectors[k] is the k-th eigenvector).
 */
export function jacobiEig(S: readonly (readonly number[])[]): { values: number[]; vectors: number[][] } {
  const n = S.length;
  const A = S.map((r) => r.slice());
  const V = identity(n);
  for (let sweep = 0; sweep < 80; sweep++) {
    let off = 0;
    let diag = 0;
    for (let i = 0; i < n; i++) {
      diag += A[i][i] * A[i][i];
      for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    }
    if (off <= 1e-26 * Math.max(1e-300, diag)) break;
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) < 1e-300) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * apq);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p];
          const akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k];
          const aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p];
          const vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => A[j][j] - A[i][i]);
  return {
    values: order.map((i) => A[i][i]),
    vectors: order.map((i) => {
      const v = V.map((row) => row[i]);
      // Deterministic sign: make the largest-magnitude component positive.
      let big = 0;
      for (let k = 1; k < n; k++) if (Math.abs(v[k]) > Math.abs(v[big])) big = k;
      return v[big] < 0 ? v.map((x) => -x) : v;
    }),
  };
}

/**
 * Thin SVD of an m x n matrix via the eigen-decomposition of AᵀA (fine for small, well-scaled matrices).
 * Returns singular values (descending) with left/right singular vectors: A ≈ Σ s[k] u[k] v[k]ᵀ.
 */
export function svdSmall(A: readonly (readonly number[])[]): { s: number[]; u: number[][]; v: number[][] } {
  const m = A.length;
  const n = A[0].length;
  const AtA: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++)
    for (let j = i; j < n; j++) {
      let acc = 0;
      for (let r = 0; r < m; r++) acc += A[r][i] * A[r][j];
      AtA[i][j] = acc;
      AtA[j][i] = acc;
    }
  const { values, vectors } = jacobiEig(AtA);
  const s = values.map((l) => Math.sqrt(Math.max(0, l)));
  const u = vectors.map((v, k) => {
    const out = new Array(m).fill(0);
    if (s[k] < 1e-10) return out;
    for (let r = 0; r < m; r++) {
      let acc = 0;
      for (let c = 0; c < n; c++) acc += A[r][c] * v[c];
      out[r] = acc / s[k];
    }
    return out;
  });
  return { s, u, v: vectors };
}

/** Rank-k reconstruction Σ_{i<k} s_i u_i v_iᵀ. */
export function lowRank(svd: { s: number[]; u: number[][]; v: number[][] }, k: number, m: number, n: number): number[][] {
  const out: number[][] = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < Math.min(k, svd.s.length); i++) {
    const si = svd.s[i];
    if (si < 1e-12) continue;
    const ui = svd.u[i];
    const vi = svd.v[i];
    for (let r = 0; r < m; r++) {
      const a = si * ui[r];
      for (let c = 0; c < n; c++) out[r][c] += a * vi[c];
    }
  }
  return out;
}

// ---------- Gauss–Jordan elimination, recorded step by step ----------

export type ElimStep = {
  /** Augmented matrix [A | b] after this step. */
  M: number[][];
  /** Short operation label, e.g. "R₂ ← R₂ − 2·R₁". */
  op: string;
  /** Plain-words narration. */
  text: string;
  /** Rows changed by this step. */
  rows: number[];
  /** Pivot position being used, if any. */
  pivot?: [number, number];
  phase: "start" | "forward" | "backward" | "result";
};

const SUBS = "₀₁₂₃₄₅₆₇₈₉";
const R = (i: number) => `R${SUBS[i + 1]}`;

/** Row-reduce [A | b] (no partial pivoting, so the arithmetic stays readable; swaps only when a pivot is 0). */
export function gaussJordanSteps(A: readonly (readonly number[])[], b: readonly number[]): { steps: ElimStep[]; rank: number; consistent: boolean; solution: number[] | null; detA: number | null } {
  const n = A.length;
  const cols = A[0].length;
  const eps = 1e-10;
  const M = A.map((r, i) => [...r, b[i]]);
  const snap = () => M.map((r) => r.map((v) => (Math.abs(v) < eps ? 0 : v)));
  const steps: ElimStep[] = [{ M: snap(), op: "Start", text: "Write the equations as one table, [A | b]: one row for each equation, one column for each unknown, and b on the right.", rows: [], phase: "start" }];
  let row = 0;
  let swaps = 0;
  const pivots: [number, number][] = [];
  for (let col = 0; col < cols && row < n; col++) {
    let pr = -1;
    for (let r = row; r < n; r++)
      if (Math.abs(M[r][col]) > eps) {
        pr = r;
        break;
      }
    if (pr < 0) continue;
    if (pr !== row) {
      [M[row], M[pr]] = [M[pr], M[row]];
      swaps++;
      steps.push({
        M: snap(),
        op: `${R(row)} ↔ ${R(pr)}`,
        text: `The pivot place holds a 0. So swap ${R(row)} with ${R(pr)}, the first row below that has something other than 0 in column ${col + 1}. Swapping equations does not change the answers. (It does flip the sign of the determinant.)`,
        rows: [row, pr],
        pivot: [row, col],
        phase: "forward",
      });
    }
    for (let r = row + 1; r < n; r++) {
      const f = M[r][col] / M[row][col];
      if (Math.abs(f) < eps) continue;
      for (let c = col; c <= cols; c++) M[r][c] -= f * M[row][c];
      M[r][col] = 0;
      const fs = frac(Math.abs(f));
      steps.push({
        M: snap(),
        op: `${R(r)} ← ${R(r)} ${f > 0 ? "−" : "+"} ${fs === "1" ? "" : `${fs}·`}${R(row)}`,
        text: `Use the pivot ${frac(M[row][col])} in ${R(row)} to turn a number below it into 0. Here you take away ${frac(f)} times ${R(row)}. This does not change the answers, or the determinant.`,
        rows: [r],
        pivot: [row, col],
        phase: "forward",
      });
    }
    pivots.push([row, col]);
    row++;
  }
  const rank = row;
  let consistent = true;
  for (let r = rank; r < n; r++) if (Math.abs(M[r][cols]) > 1e-9) consistent = false;
  const detA = n === cols ? (rank < n ? 0 : pivots.reduce((p, [r, c]) => p * M[r][c], swaps % 2 ? -1 : 1)) : null;

  if (!consistent) {
    const bad: number[] = [];
    for (let r = rank; r < n; r++) if (Math.abs(M[r][cols]) > 1e-9) bad.push(r);
    steps.push({
      M: snap(),
      op: "Contradiction",
      text: `${R(bad[0])} now reads 0 = ${frac(M[bad[0]][cols])}. No values of the unknowns can make that true. So there is no solution: b is not in the column space of A.`,
      rows: bad,
      phase: "result",
    });
    return { steps, rank, consistent, solution: null, detA };
  }

  if (rank === n && n === cols) {
    steps.push({
      M: snap(),
      op: "Echelon form",
      text: `First pass done: a staircase with ${rank} pivots. So the rank is ${rank} and there is exactly one solution. Bonus: multiply the pivots, and flip the sign once for each row swap. That gives det A = ${frac(detA ?? 0)}.`,
      rows: [],
      phase: "forward",
    });
  } else {
    steps.push({
      M: snap(),
      op: "Echelon form",
      text: `First pass done, with only ${rank} pivots. One row became 0 = 0, so that equation told you nothing new. The rank is ${rank}, less than ${cols}, so one unknown stays free.`,
      rows: Array.from({ length: n - rank }, (_, k) => rank + k),
      phase: "forward",
    });
  }

  for (let p = pivots.length - 1; p >= 0; p--) {
    const [pr, pc] = pivots[p];
    const pv = M[pr][pc];
    if (Math.abs(pv - 1) > eps) {
      for (let c = 0; c <= cols; c++) M[pr][c] /= pv;
      M[pr][pc] = 1;
      steps.push({ M: snap(), op: `${R(pr)} ← ${R(pr)} ÷ ${frac(pv)}`, text: `Divide ${R(pr)} by its pivot, so the pivot becomes 1.`, rows: [pr], pivot: [pr, pc], phase: "backward" });
    }
    for (let r = pr - 1; r >= 0; r--) {
      const f = M[r][pc];
      if (Math.abs(f) < eps) continue;
      for (let c = 0; c <= cols; c++) M[r][c] -= f * M[pr][c];
      M[r][pc] = 0;
      const fs = frac(Math.abs(f));
      steps.push({
        M: snap(),
        op: `${R(r)} ← ${R(r)} ${f > 0 ? "−" : "+"} ${fs === "1" ? "" : `${fs}·`}${R(pr)}`,
        text: `Now go back up: turn the number above the pivot in column ${pc + 1} into 0.`,
        rows: [r],
        pivot: [pr, pc],
        phase: "backward",
      });
    }
  }

  if (rank === n && n === cols) {
    const solution = M.map((r) => r[cols]);
    steps.push({
      M: snap(),
      op: "Solved",
      text: `Done. The left part is now the identity, so read the answer in the right column: x = (${solution.map(frac).join(", ")}).`,
      rows: [],
      phase: "result",
    });
    return { steps, rank, consistent, solution, detA };
  }
  const pivotCols = new Set(pivots.map((p) => p[1]));
  const free = Array.from({ length: cols }, (_, c) => c).filter((c) => !pivotCols.has(c));
  const names = ["x", "y", "z", "w"];
  const desc = pivots
    .map(([r, c]) => {
      const terms = free
        .filter((f) => Math.abs(M[r][f]) > eps)
        .map((f) => `${M[r][f] > 0 ? " − " : " + "}${frac(Math.abs(M[r][f])) === "1" ? "" : frac(Math.abs(M[r][f]))}${names[f]}`)
        .join("");
      return `${names[c]} = ${frac(M[r][cols])}${terms}`;
    })
    .join(", ");
  steps.push({
    M: snap(),
    op: "Infinitely many",
    text: `Done: ${desc}. You may pick any value for ${free.map((f) => names[f]).join(", ")}, and each one gives a solution. Together they form a whole line: one solution plus anything in the null space of A.`,
    rows: [],
    phase: "result",
  });
  return { steps, rank, consistent, solution: null, detA };
}

/** Best fraction p/q with q <= maxDen if it matches v to 1e-9, else null. */
function asFraction(v: number, maxDen = 12): [number, number] | null {
  for (let q = 1; q <= maxDen; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p / q - v) < 1e-9) return [p, q];
  }
  return null;
}

/** Format a number as an integer or a small fraction when exact ("−3/2"), otherwise to 2 decimals. */
export function frac(v: number): string {
  if (Math.abs(v) < 1e-9) return "0";
  const f = asFraction(v);
  if (!f) return String(+v.toFixed(2)).replace("-", "−");
  const [p, q] = f;
  const s = q === 1 ? String(p) : `${p}/${q}`;
  return s.replace("-", "−");
}

/** Compact number: integers stay integers, otherwise up to `digits` decimals, typographic minus. */
export const num = (v: number, digits = 2) => {
  const s = String(+v.toFixed(digits));
  return (s === "-0" ? "0" : s).replace("-", "−");
};

export const vecStr = (v: readonly number[], digits = 2) => `(${v.map((x) => num(x, digits)).join(", ")})`;
