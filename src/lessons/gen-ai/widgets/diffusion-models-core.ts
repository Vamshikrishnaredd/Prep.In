// Shared maths for the diffusion lesson. No neural network: the data is a mixture of 2-D Gaussians,
// so the "perfect denoiser" (the noise a trained network would learn to predict) has a closed form.

export type Pt = [number, number];

// ---------- seeded randomness (self-contained so this file can be tested alone) ----------
function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(rng: () => number): number {
  let u = 0;
  while (u === 0) u = rng();
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// ---------- noise schedule: linear beta from 1e-4 to 0.02 over T = 1000 steps ----------
export const T = 1000;
export const BETA_MIN = 1e-4;
export const BETA_MAX = 0.02;
/** alphaBar[t] = prod_{i<=t} (1 - beta_i); alphaBar[0] = 1 (clean data). */
export const ALPHA_BAR: number[] = (() => {
  const out = [1];
  let p = 1;
  for (let t = 1; t <= T; t++) {
    const beta = BETA_MIN + ((BETA_MAX - BETA_MIN) * (t - 1)) / (T - 1);
    p *= 1 - beta;
    out.push(p);
  }
  return out;
})();
export const sqrtAb = (t: number) => Math.sqrt(ALPHA_BAR[t]);
export const sqrtOneMinusAb = (t: number) => Math.sqrt(1 - ALPHA_BAR[t]);

// ---------- the toy data: four blobs on a ring ----------
export const SIGMA0 = 0.3;
export const CENTERS: Pt[] = [
  [2, 0],
  [0, 2],
  [-2, 0],
  [0, -2],
];
export const CLASS_NAMES = ["class 1", "class 2", "class 3", "class 4"];

export type Data = { x0: Pt[]; cls: number[]; eps: Pt[] };

/** n points from the mixture (class chosen in rotation so every blob is filled), plus fixed noise draws. */
export function sampleData(n: number, seed: number): Data {
  const rng = mulberry(seed);
  const x0: Pt[] = [];
  const cls: number[] = [];
  const eps: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const k = i % CENTERS.length;
    cls.push(k);
    x0.push([CENTERS[k][0] + SIGMA0 * gauss(rng), CENTERS[k][1] + SIGMA0 * gauss(rng)]);
    eps.push([gauss(rng), gauss(rng)]);
  }
  return { x0, cls, eps };
}

/** Forward process in one jump: x_t = sqrt(abar) x0 + sqrt(1 - abar) eps. */
export function noiseTo(x0: Pt, eps: Pt, t: number): Pt {
  const a = sqrtAb(t);
  const s = sqrtOneMinusAb(t);
  return [a * x0[0] + s * eps[0], a * x0[1] + s * eps[1]];
}

// ---------- the perfect denoiser ----------
/**
 * Exact epsilon-prediction for the noised mixture at step t.
 * At step t each blob is still a round Gaussian: mean sqrt(abar) * centre, variance abar*SIGMA0^2 + (1 - abar).
 * score = -sum_k r_k (x - mean_k) / var, and eps = -sqrt(1 - abar) * score.
 * `only` restricts to one class (the conditional model); otherwise all four blobs count (the unconditional model).
 */
export function epsIdeal(p: Pt, t: number, only: number | null = null): Pt {
  const a = sqrtAb(t);
  const s = sqrtOneMinusAb(t);
  const v = ALPHA_BAR[t] * SIGMA0 * SIGMA0 + (1 - ALPHA_BAR[t]);
  const d: Pt[] = [];
  const logw: number[] = [];
  for (let k = 0; k < CENTERS.length; k++) {
    const dx = p[0] - a * CENTERS[k][0];
    const dy = p[1] - a * CENTERS[k][1];
    d.push([dx, dy]);
    logw.push(only === null || only === k ? -(dx * dx + dy * dy) / (2 * v) : -Infinity);
  }
  const m = Math.max(...logw);
  let z = 0;
  const r = logw.map((l) => {
    const e = Math.exp(l - m);
    z += e;
    return e;
  });
  let ex = 0;
  let ey = 0;
  for (let k = 0; k < CENTERS.length; k++) {
    ex += (r[k] / z) * d[k][0];
    ey += (r[k] / z) * d[k][1];
  }
  return [(s * ex) / v, (s * ey) / v];
}

/** Classifier-free guidance: eps_hat = eps_uncond + w (eps_cond - eps_uncond). */
export function epsGuided(p: Pt, t: number, cls: number, w: number): Pt {
  const u = epsIdeal(p, t, null);
  const c = epsIdeal(p, t, cls);
  return [u[0] + w * (c[0] - u[0]), u[1] + w * (c[1] - u[1])];
}

// ---------- reverse sampling (deterministic DDIM updates) ----------
/** t_0 = T > t_1 > ... > t_S = 0, evenly spaced. */
export function timesteps(steps: number): number[] {
  const out: number[] = [];
  for (let j = 0; j <= steps; j++) out.push(Math.round((T * (steps - j)) / steps));
  return out;
}

export function startNoise(n: number, seed: number): Pt[] {
  const rng = mulberry(seed);
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) out.push([gauss(rng), gauss(rng)]);
  return out;
}

export type Trajectory = { ts: number[]; xs: Pt[][]; x0hat: Pt[][] };

/**
 * Run the reverse process for all points. xs[j] is the cloud at step ts[j]; x0hat[j] is the denoiser's
 * one-shot guess of the clean point from xs[j] (for the last state it is the sample itself).
 */
export function sampleReverse(start: Pt[], steps: number, eps: (p: Pt, t: number) => Pt): Trajectory {
  const ts = timesteps(steps);
  const xs: Pt[][] = [start];
  const x0hat: Pt[][] = [];
  let cur = start;
  for (let j = 0; j < steps; j++) {
    const t = ts[j];
    const sNext = ts[j + 1];
    const a = sqrtAb(t);
    const s = sqrtOneMinusAb(t);
    const aN = sqrtAb(sNext);
    const sN = sqrtOneMinusAb(sNext);
    const hats: Pt[] = [];
    const nxt: Pt[] = [];
    for (const p of cur) {
      const e = eps(p, t);
      const h: Pt = [(p[0] - s * e[0]) / a, (p[1] - s * e[1]) / a];
      hats.push(h);
      nxt.push([aN * h[0] + sN * e[0], aN * h[1] + sN * e[1]]);
    }
    x0hat.push(hats);
    xs.push(nxt);
    cur = nxt;
  }
  x0hat.push(cur);
  return { ts, xs, x0hat };
}

// ---------- measuring sample quality ----------
/** Share of points that sit within `r` of some blob centre (a blob is about 3 sigma = 0.9 wide). */
export function shareOnBlobs(pts: Pt[], r = 0.9, only: number | null = null): number {
  let ok = 0;
  for (const p of pts) {
    for (let k = 0; k < CENTERS.length; k++) {
      if (only !== null && only !== k) continue;
      if (Math.hypot(p[0] - CENTERS[k][0], p[1] - CENTERS[k][1]) <= r) {
        ok++;
        break;
      }
    }
  }
  return pts.length ? ok / pts.length : 0;
}

export function meanStd(vals: number[]): { mean: number; std: number } {
  const n = vals.length || 1;
  const mean = vals.reduce((a, b) => a + b, 0) / n;
  const v = vals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / n;
  return { mean, std: Math.sqrt(v) };
}

// ---------- CLIP-style contrastive toy ----------
export type ClipState = { img: number[]; txt: number[] }; // angles (radians) of unit vectors in 2-D

export const CLIP_N = 5;
export const CLIP_START: ClipState = {
  img: [0.3, 1.5, 2.6, 3.9, 5.1],
  txt: [2.7, 0.2, 4.4, 1.0, 3.3],
};

export function cosAngle(a: number, b: number) {
  return Math.cos(a - b);
}
export function simMatrix(s: ClipState): number[][] {
  return s.img.map((a) => s.txt.map((b) => cosAngle(a, b)));
}
export function softmaxRow(row: number[], tau: number): number[] {
  const z = row.map((v) => v / tau);
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}
/** Symmetric InfoNCE: mean of image-to-text and text-to-image cross-entropy; the right pair of row i is column i. */
export function clipLoss(s: ClipState, tau: number): number {
  const S = simMatrix(s);
  const n = S.length;
  let li = 0;
  let lt = 0;
  for (let i = 0; i < n; i++) {
    li += -Math.log(softmaxRow(S[i], tau)[i]);
    const col = S.map((r) => r[i]);
    lt += -Math.log(softmaxRow(col, tau)[i]);
  }
  return (li + lt) / (2 * n);
}
/** Gradient-descent steps on the angles (numeric gradient: the loss has 10 parameters). */
export function clipTrain(s: ClipState, tau: number, steps: number, lr: number): ClipState {
  let img = s.img.slice();
  let txt = s.txt.slice();
  const h = 1e-5;
  for (let it = 0; it < steps; it++) {
    const gi = img.map((_, i) => {
      const p = img.slice();
      const m = img.slice();
      p[i] += h;
      m[i] -= h;
      return (clipLoss({ img: p, txt }, tau) - clipLoss({ img: m, txt }, tau)) / (2 * h);
    });
    const gt = txt.map((_, i) => {
      const p = txt.slice();
      const m = txt.slice();
      p[i] += h;
      m[i] -= h;
      return (clipLoss({ img, txt: p }, tau) - clipLoss({ img, txt: m }, tau)) / (2 * h);
    });
    img = img.map((v, i) => v - lr * gi[i]);
    txt = txt.map((v, i) => v - lr * gt[i]);
  }
  return { img, txt };
}
