// Small numeric helpers shared by the part-b probability lessons (continuous distributions,
// LLN/CLT, covariance, Markov chains). Pure functions, no randomness, no hooks.

/** Smallest "nice" axis maximum >= v (1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8 times a power of 10). */
export function niceMax(v: number): number {
  if (!(v > 0) || !Number.isFinite(v)) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v * (1 - 1e-12)) return m * p;
  return 10 * p;
}

/** Inverse of a non-decreasing CDF on [lo, hi] by bisection. */
export function invertCdf(cdf: (x: number) => number, p: number, lo: number, hi: number, iters = 60): number {
  let a = lo;
  let b = hi;
  for (let i = 0; i < iters; i++) {
    const m = (a + b) / 2;
    if (cdf(m) < p) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

/** Largest finite value of f over n evenly spaced points in [a, b], ignoring values above cap. */
export function peakOf(f: (x: number) => number, a: number, b: number, n = 300, cap = Infinity): number {
  let best = 0;
  for (let i = 0; i <= n; i++) {
    const v = f(a + ((b - a) * i) / n);
    if (Number.isFinite(v) && v > best) best = Math.min(v, cap);
  }
  return best;
}

/** Counts of xs in equal-width bins over [lo, hi). Values outside the range are ignored. */
export function binCounts(xs: readonly number[], bins: number, lo: number, hi: number): number[] {
  const out = new Array<number>(bins).fill(0);
  const w = (hi - lo) / bins;
  for (const x of xs) {
    if (x < lo || x >= hi) continue;
    const i = Math.min(bins - 1, Math.floor((x - lo) / w));
    out[i]++;
  }
  return out;
}
