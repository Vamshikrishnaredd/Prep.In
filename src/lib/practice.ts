// Question banks for the "Practice by level" drills: types and small helpers. Pure code, no React components.
// Every template is checked by scripts/check-practice.cjs (run it after editing any bank).

import type { ReactNode } from "react";
import type { Rng } from "./rng";

export type { Rng };

/** 1 = Easy (one step), 2 = Medium (two or three steps), 3 = Hard (several ideas together). */
export type PracticeLevel = 1 | 2 | 3;

export type PracticeQuestion = {
  prompt: ReactNode;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  /** Worked solution in short steps, ending with the answer. */
  solution: ReactNode;
  /** The quick exam method. */
  shortcut?: ReactNode;
  /** The answer verified a SECOND way (put it back into the question, or count by brute force). Must be true. */
  check: boolean;
};

export type Template = {
  /** Unique inside the bank; used to remember which types the reader gets wrong. */
  id: string;
  level: PracticeLevel;
  /** Short name of the question type, shown in the round summary: "Pass marks", "Two discounts". */
  skill: string;
  make: (rng: Rng) => PracticeQuestion;
  /** Mixed banks only: the lesson this type comes from. A round takes turns between topics and scores each one. */
  topic?: { title: string; href: string };
  /** Mixed banks only: seconds to aim for, when the lesson sets its own targets. */
  target?: number;
};

/** One lesson's bank, as it goes into a mixed bank. */
export type BankSource = { slug: string; title: string; bank: Template[]; targets?: readonly [number, number, number] };

/** Joins lesson banks into one mixed bank: each id gets its lesson's slug in front, and each type remembers its lesson. */
export function mixBanks(track: string, sources: BankSource[]): Template[] {
  return sources.flatMap((s) =>
    s.bank.map((t) => ({ ...t, id: `${s.slug}/${t.id}`, topic: { title: s.title, href: `/${track}/${s.slug}` }, target: s.targets?.[t.level - 1] })),
  );
}

/** Integer in [lo, hi], both ends included. */
export function ri(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** One random element. */
export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** `n` different random elements. */
export function sample<T>(rng: Rng, arr: readonly T[], n: number): T[] {
  return shuffle(rng, arr).slice(0, n);
}

/** A shuffled copy. */
export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
export function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

/** Equal up to float noise. */
export function near(a: number, b: number, eps = 1e-6): boolean {
  return Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
}

const FORMATS = [0, 1, 2, 3, 4].map((d) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: d }));

/** 1234567.5 -> "12,34,567.5" (Indian commas, a real minus sign). Rounds to 2 decimals; pass 4 to show 0.9375 exactly. */
export function num(n: number, decimals = 2): string {
  const f = 10 ** decimals;
  const v = Math.round(n * f) / f;
  const s = FORMATS[Math.min(4, decimals)].format(Math.abs(v));
  return v < 0 ? `−${s}` : s;
}
const plainNum = (n: number) => num(n);
/** "₹12,500" */
export function rs(n: number): string {
  return n < 0 ? `−₹${num(-n)}` : `₹${num(n)}`;
}
/** "12.5%" */
export function pct(n: number): string {
  return `${num(n)}%`;
}
/** Adds a unit: unit("km/h")(54) -> "54 km/h" */
export function unit(u: string): (n: number) => string {
  return (n) => `${num(n)} ${u}`;
}
/** Lowest terms: frac(6, 8) -> "3/4"; frac(8, 4) -> "2" */
export function frac(a: number, b: number): string {
  if (b < 0) return frac(-a, -b);
  const g = gcd(a, b) || 1;
  const [p, q] = [a / g, b / g];
  const sign = p < 0 ? "−" : "";
  return q === 1 ? `${sign}${Math.abs(p)}` : `${sign}${Math.abs(p)}/${q}`;
}
/** Mixed number: mixed(17, 5) -> "3 2/5" */
export function mixed(a: number, b: number): string {
  const w = Math.floor(a / b);
  const r = a - w * b;
  return r === 0 ? `${w}` : w === 0 ? frac(r, b) : `${w} ${frac(r, b)}`;
}
/** Lowest terms ratio: ratio(6, 8) -> "3 : 4" */
export function ratio(...parts: number[]): string {
  const g = parts.reduce((x, y) => gcd(x, y)) || 1;
  return parts.map((p) => p / g).join(" : ");
}

/**
 * Four numeric options: the right value plus three wrong ones, shuffled. List 4 to 6 wrong values, most tempting first
 * (each one a real slip, some above the answer and some below). The first is always used; the rest are drawn at random.
 * Copies, zero, negatives, wildly large or small values, and fractions next to a whole-number answer are dropped, and
 * gaps are filled with round values near the answer.
 */
export function opts(
  rng: Rng,
  correct: number,
  wrong: readonly number[],
  fmt: (n: number) => string = plainNum,
  { allowNegative = false, allowZero = false }: { allowNegative?: boolean; allowZero?: boolean } = {},
): { options: string[]; answer: number } {
  const right = fmt(correct);
  const seen = new Set([right]);
  const out: string[] = [];
  const add = (v: number) => {
    if (out.length >= 3 || !Number.isFinite(v) || (v < 0 && !allowNegative) || (Math.abs(v) < 1e-9 && !allowZero)) return;
    const s = fmt(v);
    if (seen.has(s)) return;
    seen.add(s);
    out.push(s);
  };
  const whole = Number.isInteger(correct);
  const fits = (v: number) =>
    (!whole || Number.isInteger(fmt === pct ? v * 4 : v)) && (correct === 0 || v === 0 || (Math.abs(v / correct) < 12 && Math.abs(v / correct) > 0.04));
  const usable = wrong.map((v) => Math.round(v * 1e6) / 1e6).filter(fits);
  usable.slice(0, 1).forEach(add);
  shuffle(rng, usable.slice(1)).forEach(add);
  // Fill gaps in steps that match how round the answer is: 4800 moves in hundreds, 37 in ones, 12.5 in halves.
  let step = 0.5;
  if (whole) {
    step = 1;
    while (correct !== 0 && correct % (step * 10) === 0) step *= 10;
    if (step * 40 < Math.abs(correct)) step *= 5;
  }
  const first = rng() < 0.5 ? 1 : -1;
  for (let k = 1; out.length < 3 && k < 60; k++) {
    add(correct + first * k * step);
    add(correct - first * k * step);
  }
  return place(rng, right, out);
}

/** Four text options: the right one plus the first three different wrong ones, shuffled. */
export function textOpts(rng: Rng, correct: string, wrong: readonly string[], n = 4): { options: string[]; answer: number } {
  const out = [...new Set(wrong)].filter((w) => w !== correct).slice(0, n - 1);
  return place(rng, correct, out);
}

/** Options in a fixed order (e.g. "Only I", "Only II", "Both", "Neither"), as exams print them. */
export function fixedOpts(all: readonly string[], correct: string): { options: string[]; answer: number } {
  return { options: all.slice(), answer: all.indexOf(correct) };
}

function place(rng: Rng, right: string, wrong: string[]): { options: string[]; answer: number } {
  const options = shuffle(rng, [right, ...wrong]);
  return { options, answer: options.indexOf(right) };
}
