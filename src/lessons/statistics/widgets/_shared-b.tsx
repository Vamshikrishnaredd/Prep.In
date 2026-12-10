// Helpers shared by the part-b statistics lessons (causality, A/B testing, MLE, bootstrap, Bayes).
// Pure functions and hook-free components only, so any widget file can import them.

import type { ReactNode } from "react";
import { betaCdf, chi2Cdf, normalCdf } from "@/lib/stats";
import { randn, type Rng } from "@/lib/rng";
import type { BarDatum } from "@/components/viz/plot";

/** Inverse Beta CDF by bisection (60 halvings: ~1e-18 precision, plenty for display). */
export function betaInv(p: number, a: number, b: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (betaCdf(mid, a, b) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Gamma(shape, 1) sample (Marsaglia & Tsang). */
export function randGamma(rng: Rng, shape: number): number {
  if (shape < 1) {
    const u = rng() || 1e-12;
    return randGamma(rng, shape + 1) * Math.pow(u, 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x = 0;
    let v = 0;
    do {
      x = randn(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(u || 1e-300) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

/** Beta(a, b) sample via two gammas. */
export function randBeta(rng: Rng, a: number, b: number): number {
  const x = randGamma(rng, a);
  const y = randGamma(rng, b);
  return x / (x + y);
}

/** Two-proportion z-test with pooled variance. Returns z (B minus A) and the two-sided p-value. */
export function twoPropTest(cA: number, nA: number, cB: number, nB: number): { z: number; p: number } {
  const pA = cA / nA;
  const pB = cB / nB;
  const pool = (cA + cB) / (nA + nB);
  const se = Math.sqrt(pool * (1 - pool) * (1 / nA + 1 / nB));
  if (!(se > 0)) return { z: 0, p: 1 };
  const z = (pB - pA) / se;
  return { z, p: 2 * (1 - normalCdf(Math.abs(z))) };
}

/** Upper-tail chi-square p-value, clamped away from 0 for display. */
export const chi2Sf = (x: number, k: number) => Math.max(0, 1 - chi2Cdf(x, k));

/** Histogram as bar data, scaled to a density (area 1) when density = true. */
export function histBars(values: readonly number[], lo: number, hi: number, bins: number, density = false, color?: string): BarDatum[] {
  const w = (hi - lo) / bins;
  const counts = new Array<number>(bins).fill(0);
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    const i = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w)));
    counts[i]++;
  }
  const scale = density && values.length ? 1 / (values.length * w) : 1;
  return counts.map((c, i) => ({ x0: lo + i * w, x1: lo + (i + 1) * w, y: c * scale, color }));
}

/** p-value formatting that never prints "0.000". */
export function fmtP(p: number): string {
  if (!Number.isFinite(p)) return "—";
  if (p < 1e-4) return "< 0.0001";
  if (p < 0.001) return p.toFixed(4);
  return p.toFixed(3);
}

/** Integer with thousands separators, locale-independent (server and client must agree). */
export function fmtInt(n: number): string {
  if (!Number.isFinite(n)) return "∞";
  const s = String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return n < 0 ? `−${s}` : s;
}

/** Small colored status chip. */
export function Chip({ children, tone = "zinc" }: { children: ReactNode; tone?: "zinc" | "green" | "red" | "amber" | "indigo" }) {
  const cls = {
    zinc: "bg-zinc-100 text-zinc-700 ring-zinc-200",
    green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    red: "bg-rose-50 text-rose-700 ring-rose-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${cls}`}>{children}</span>;
}
