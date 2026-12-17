import { mulberry32, randn } from "@/lib/rng";

export type Mat = number[][];

/* ---------- memory math ---------- */

/** Bytes per parameter for each piece of mixed-precision Adam training (common rule of thumb). */
export const TRAIN_PARTS = [
  { key: "w", label: "Weights (bf16)", bytes: 2 },
  { key: "g", label: "Gradients (bf16)", bytes: 2 },
  { key: "m", label: "fp32 master weights", bytes: 4 },
  { key: "a1", label: "Adam moment m (fp32)", bytes: 4 },
  { key: "a2", label: "Adam moment v (fp32)", bytes: 4 },
] as const;

export const TRAIN_BYTES = TRAIN_PARTS.reduce((s, p) => s + p.bytes, 0); // 16
export const LORA_FRACTION = 0.01; // assume 1% of parameters get adapters

/** Sizes in GB for a model with `billions` parameters (1 GB = 1e9 bytes, so 1B params x 1 byte = 1 GB). */
export function memoryGB(billions: number) {
  const inference = billions * 2;
  const full = billions * TRAIN_BYTES;
  const adapters = billions * LORA_FRACTION * TRAIN_BYTES;
  const lora = billions * 2 + adapters;
  const qlora = billions * 0.5 + adapters;
  return { inference, full, lora, qlora, adapters };
}

/* ---------- LoRA sizes ---------- */

export function loraParams(d: number, k: number, r: number) {
  const full = d * k;
  const lora = r * (d + k);
  return { full, lora, share: lora / full };
}

/** Toy forward pass: y = W x + (alpha/r) B A x, with W 3x3, rank r = 1. */
export const TOY_W: Mat = [
  [1, 0.5, 0],
  [0, 1, 0.5],
  [0.5, 0, 1],
];
export const TOY_X = [1, 2, 1];
export const TOY_A: Mat = [[1, -1, 2]]; // r x k = 1 x 3
export const TOY_B_TRAINED: Mat = [[0.5], [0], [-0.25]]; // d x r = 3 x 1
export const TOY_B_ZERO: Mat = [[0], [0], [0]];
export const TOY_ALPHA = 2;
export const TOY_R = 1;

export function matVec(M: Mat, x: number[]): number[] {
  return M.map((row) => row.reduce((s, v, j) => s + v * x[j], 0));
}
export function matMul(A: Mat, B: Mat): Mat {
  return A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s + v * B[k][j], 0)));
}

/* ---------- low-rank structure: SVD by Jacobi eigen-decomposition of A^T A ---------- */

export function transpose(M: Mat): Mat {
  return M[0].map((_, j) => M.map((row) => row[j]));
}

/** Jacobi eigenvalue algorithm for a small symmetric matrix. Returns eigenvalues and eigenvector columns. */
export function jacobiEigen(S: Mat): { values: number[]; vectors: Mat } {
  const n = S.length;
  const A = S.map((r) => r.slice());
  const V: Mat = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-22) break;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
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
  }
  const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
  return { values: idx.map((i) => A[i][i]), vectors: V.map((row) => idx.map((i) => row[i])) };
}

/** Thin SVD of a square matrix: M = sum_i s[i] * u_i v_i^T. */
export function svd(M: Mat): { s: number[]; U: Mat; V: Mat } {
  const n = M.length;
  const MtM = matMul(transpose(M), M);
  const { values, vectors } = jacobiEigen(MtM);
  const s = values.map((v) => Math.sqrt(Math.max(v, 0)));
  const MV = matMul(M, vectors);
  const U = MV.map((row) => row.map((v, j) => (s[j] > 1e-12 ? v / s[j] : 0)));
  void n;
  return { s, U, V: vectors };
}

/** Best rank-k approximation. */
export function lowRank(M: Mat, k: number): Mat {
  const { s, U, V } = svd(M);
  const n = M.length;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      let sum = 0;
      for (let t = 0; t < k; t++) sum += s[t] * U[i][t] * V[j][t];
      return sum;
    }),
  );
}

export function frobenius(M: Mat): number {
  return Math.sqrt(M.reduce((a, r) => a + r.reduce((b, v) => b + v * v, 0), 0));
}

/** A toy 8x8 "weight update": two strong directions plus a little noise (seeded). */
export function makeUpdate(): Mat {
  const rng = mulberry32(2024);
  const n = 8;
  const vec = () => Array.from({ length: n }, () => randn(rng));
  const u1 = vec(), v1 = vec(), u2 = vec(), v2 = vec();
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => 1.5 * u1[i] * v1[j] + 0.6 * u2[i] * v2[j] + 0.08 * randn(rng)),
  );
}

export function errorByRank(M: Mat): { rank: number; err: number }[] {
  const total = frobenius(M);
  return Array.from({ length: M.length }, (_, i) => {
    const R = lowRank(M, i + 1);
    const diff = M.map((row, a) => row.map((v, b) => v - R[a][b]));
    return { rank: i + 1, err: frobenius(diff) / total };
  });
}

/* ---------- quantization ---------- */

export function makeWeights(outlier: boolean): number[] {
  const rng = mulberry32(77);
  const w = Array.from({ length: 12 }, () => Math.round(randn(rng, 0, 0.5) * 1000) / 1000);
  if (outlier) w[10] = 3.2;
  return w;
}

export type QuantResult = { q: number[]; deq: number[]; err: number[]; scales: number[] };

/** Symmetric absmax quantization. groupSize = weights.length means one scale for the whole vector. */
export function quantize(w: number[], bits: 8 | 4, groupSize: number): QuantResult {
  const qmax = 2 ** (bits - 1) - 1; // 127 or 7
  const q: number[] = [];
  const deq: number[] = [];
  const scales: number[] = [];
  for (let g = 0; g < w.length; g += groupSize) {
    const grp = w.slice(g, g + groupSize);
    const absmax = Math.max(...grp.map(Math.abs));
    const scale = absmax / qmax;
    scales.push(scale);
    for (const v of grp) {
      const qi = Math.max(-qmax, Math.min(qmax, Math.round(v / scale)));
      q.push(qi);
      deq.push(qi * scale);
    }
  }
  return { q, deq, err: w.map((v, i) => deq[i] - v), scales };
}
