// Seeded randomness. Render code must be deterministic (server and client have to agree),
// so every visual starts from a fixed seed. Call newSeed() only inside event handlers.

export type Rng = () => number;

/** Small, fast, seeded PRNG. Returns floats in [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh random seed. Only call this from event handlers or effects, never while rendering. */
export function newSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

/** Uniform float in [lo, hi). */
export function uniform(rng: Rng, lo = 0, hi = 1): number {
  return lo + (hi - lo) * rng();
}

/** Integer in [lo, hi) (hi exclusive). */
export function randInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo));
}

/** Standard normal sample (Box-Muller). */
export function randn(rng: Rng, mu = 0, sigma = 1): number {
  let u = 0;
  while (u === 0) u = rng();
  const v = rng();
  return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function bernoulli(rng: Rng, p: number): number {
  return rng() < p ? 1 : 0;
}

export function binomial(rng: Rng, n: number, p: number): number {
  let k = 0;
  for (let i = 0; i < n; i++) if (rng() < p) k++;
  return k;
}

export function exponential(rng: Rng, rate = 1): number {
  return -Math.log(1 - rng()) / rate;
}

/** Poisson sample (Knuth). Fine for lambda up to ~50. */
export function poisson(rng: Rng, lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng();
  } while (p > L);
  return k - 1;
}

/** Fisher-Yates shuffle. Returns a new array. */
export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function choice<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Draw n items with replacement. */
export function resample<T>(rng: Rng, arr: readonly T[], n = arr.length): T[] {
  return Array.from({ length: n }, () => arr[Math.floor(rng() * arr.length)]);
}
