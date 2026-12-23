"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { fixedOpts, frac, gcd, near, num, pick, ratio, ri, rs, sample, shuffle, type PracticeQuestion, type Rng, type Template } from "@/lib/practice";

/* The answer key, in the order the lesson teaches it (A to E). */
const KEY = [
  "I alone is enough, II is not",
  "II alone is enough, I is not",
  "Either alone is enough",
  "Both together are needed",
  "Even both are not enough",
] as const;

/** A statement: its words, the test a case must pass for it to be true, and any shorter statements it already says. */
type St<C> = [string, (c: C) => boolean, string[]?];

type Spec<C> = {
  ask: string;
  /** Every case the question allows. */
  cases: C[];
  /** The answer to the question in one case. */
  ans: (c: C) => string | number;
  /** Statements that are all true of one hidden case, so any two of them agree. */
  pool: St<C>[];
  /** What is being asked, for the working: "the number", "the pen price". */
  what: string;
  show?: (v: string | number) => string;
};

/** True if the cases in `list` that also pass `also` all give one and the same answer. */
function oneAnswer<C>(list: C[], ans: (c: C) => string | number, also?: (c: C) => boolean): boolean {
  let first: string | number | undefined;
  for (const c of list) {
    if (also && !also(c)) continue;
    const a = ans(c);
    if (first === undefined) first = a;
    else if (a !== first) return false;
  }
  return first !== undefined;
}

/** The possible answers left in `list`, in words. */
function possible<C>(list: C[], s: Spec<C>): string {
  // Numbers in rising order; words stay in the order the cases are listed (Monday before Tuesday).
  const all = [...new Set(list.map(s.ans))].sort((a, b) => (typeof a === "number" && typeof b === "number" ? a - b : Number(String(a).startsWith("neither")) - Number(String(b).startsWith("neither"))));
  const show = s.show ?? ((v) => (typeof v === "number" ? num(v) : v));
  const words = all.slice(0, 3).map(show);
  if (all.length === 1) return `always ${words[0]}`;
  if (all.length === 2) return `${words[0]} or ${words[1]}`;
  if (all.length === 3) return `${words[0]}, ${words[1]} or ${words[2]}`;
  return `many things, for example ${words[0]}, ${words[1]} or ${words[2]}`;
}

/** The engine run again from scratch: does `key` describe these two statements? */
function verify<C>(s: Spec<C>, a: St<C>, b: St<C>, key: number): boolean {
  const size = (f: (c: C) => boolean) => new Set(s.cases.filter(f).map(s.ans)).size;
  const both = (c: C) => a[1](c) && b[1](c);
  if (!s.cases.some(both)) return false;
  const one = size(a[1]) === 1;
  const two = size(b[1]) === 1;
  return key === (one && two ? 2 : one ? 0 : two ? 1 : size(both) === 1 ? 3 : 4);
}

/** Picks which answer the question should have, then finds a pair of statements that gives it. */
function build<C>(rng: Rng, make: (rng: Rng) => Spec<C>, keys: readonly number[] = [0, 1, 2, 3, 4]): PracticeQuestion {
  let want = pick(rng, keys);
  for (let tries = 1; ; tries++) {
    // Rarely the facts drawn cannot make the wanted key; after many draws, move on to the next one.
    if (tries % 60 === 0) want = keys[(keys.indexOf(want) + 1) % keys.length];
    const s = make(rng);
    const lists = s.pool.map(([, f]) => s.cases.filter(f));
    const sure = lists.map((l) => oneAnswer(l, s.ans));
    const pairs: [number, number][] = [];
    for (let i = 0; i < s.pool.length; i++) {
      for (let j = 0; j < s.pool.length; j++) {
        if (i === j || s.pool[i][2]?.includes(s.pool[j][0]) || s.pool[j][2]?.includes(s.pool[i][0])) continue;
        if (want === 0 && sure[i] && !sure[j]) pairs.push([i, j]);
        if (want === 1 && !sure[i] && sure[j]) pairs.push([i, j]);
        if (want === 2 && sure[i] && sure[j]) pairs.push([i, j]);
        if (want >= 3 && !sure[i] && !sure[j] && oneAnswer(lists[i], s.ans, s.pool[j][1]) === (want === 3)) pairs.push([i, j]);
      }
    }
    if (!pairs.length) continue;
    const [i, j] = pick(rng, pairs);
    const [a, b] = [s.pool[i], s.pool[j]];
    const verdict = (list: C[]) => `${s.what} can be ${possible(list, s)}`;
    const alone = (name: string, k: number) =>
      sure[k] ? `${name} alone: ${s.what} is ${possible(lists[k], s)}. One answer, so ${name} is enough.` : `${name} alone: ${verdict(lists[k])}. So ${name} is not enough.`;
    const lines = [alone("I", i), alone("II", j)];
    if (!sure[i] && !sure[j]) {
      const both = lists[i].filter(b[1]);
      lines.push(want === 3 ? `Together: ${s.what} is ${possible(both, s)}. One answer.` : `Together: ${verdict(both)}. Still not one answer.`);
    }
    lines.push(`Answer: ${KEY[want]}.`);
    return {
      prompt: `${s.ask}\nI. ${a[0]}\nII. ${b[0]}`,
      ...fixedOpts(KEY, KEY[want]),
      solution: lines.join("\n"),
      shortcut: "Test I alone, then forget it and test II alone. Put them together only if both fail. You need one sure answer, not its working.",
      check: verify(s, a, b, want),
    };
  }
}

const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const grid = (xs: number[], ys: number[]) => xs.flatMap((x) => ys.map((y) => [x, y] as const));
function perms<T>(a: readonly T[]): T[][] {
  return a.length < 2 ? [a.slice()] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
}
/** Keeps the statements that are true of the hidden case. */
const truths = <C,>(hidden: C, all: (St<C> | false)[]): St<C>[] => all.filter((s): s is St<C> => s !== false && s[1](hidden));
const UP_TO_60 = grid(range(1, 60), range(1, 60));
const RANKS = range(1, 59).flatMap((t) => range(1, t).map((i) => [t, i] as const));
const PRICES = grid(range(20, 80).map((v) => 10 * v), range(20, 80).map((v) => 10 * v));
const SIDES = UP_TO_60.filter(([x, y]) => x > y);
const CLASSES = grid(range(1, 98), range(1, 98)).filter(([x, y]) => x + y < 100);
const LINE_POINTS = grid(range(-20, 20), range(-20, 20));
const MARKS = range(1, 20).flatMap((x) => range(1, 20).flatMap((y) => range(1, 20).map((z) => [x, y, z] as const)));
const yn = (b: boolean) => (b ? "Yes" : "No");
const NAMES = ["Asha", "Ravi", "Meena", "Imran", "Kavya", "Joseph", "Harpreet", "Divya", "Suresh", "Farida"] as const;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
const ORD = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/* ------------------------------------------------------------------ Easy */

function numberSpec(rng: Rng): Spec<number> {
  const s = pick(rng, [12, 15, 16, 18, 20, 21, 24, 25, 27, 28, 30, 32, 35, 36, 40, 42, 45]);
  const [k, m] = sample(rng, range(2, 9).filter((d) => s % d === 0).concat([2, 5, 3, 4]), 2);
  const lo = s - ri(rng, 2, 7);
  const hi = s + ri(rng, 2, 7);
  const c = ri(rng, 2, 4);
  const d = ri(rng, 3, 9);
  return {
    ask: "n is a whole number from 1 to 60. What is n?",
    cases: range(1, 60),
    ans: (n) => n,
    what: "n",
    pool: truths(s, [
      [`${c}n + ${d} is ${c * s + d}.`, (n) => c * n + d === c * s + d],
      [`n − ${d} is ${s - d}.`, (n) => n - d === s - d],
      [`n² is ${num(s * s)}.`, (n) => n * n === s * s],
      [`n is greater than ${lo}.`, (n) => n > lo],
      [`n is less than ${hi}.`, (n) => n < hi],
      [`n is a multiple of ${k}.`, (n) => n % k === 0],
      [`n is a multiple of ${m}.`, (n) => n % m === 0],
      [`n is ${s % 2 ? "odd" : "even"}.`, (n) => n % 2 === s % 2],
      [`n is more than ${s - 2} and less than ${s + 2}.`, (n) => n > s - 2 && n < s + 2],
    ]),
  };
}

function ageSpec(rng: Rng): Spec<readonly [number, number]> {
  const [a, b] = sample(rng, NAMES, 2);
  const y = ri(rng, 8, 20);
  const x = y + ri(rng, 3, 12);
  const [p, f] = [ri(rng, 2, 6), ri(rng, 2, 7)];
  const k = [4, 3, 5, 2].find((d) => x % d === 0) ?? 1;
  return {
    ask: `Ages are whole numbers of years from 1 to 60. What is ${a}'s present age?`,
    cases: UP_TO_60,
    ans: (c) => c[0],
    what: `${a}'s age`,
    pool: truths([x, y] as const, [
      [`${p} years ago, ${a} was ${x - p} years old.`, (c) => c[0] - p === x - p],
      [`After ${f} years, ${a} will be ${x + f} years old.`, (c) => c[0] + f === x + f],
      [`${a} is ${x - y} years older than ${b}.`, (c) => c[0] - c[1] === x - y],
      [`${b} is ${y} years old.`, (c) => c[1] === y],
      [`The sum of the ages of ${a} and ${b} is ${x + y} years.`, (c) => c[0] + c[1] === x + y],
      [`${a} is older than ${x - 4} but younger than ${x + 5}.`, (c) => c[0] > x - 4 && c[0] < x + 5],
      k > 1 && [`${a}'s age in years is a multiple of ${k}.`, (c) => c[0] % k === 0],
      [`After ${f} years, ${b} will be ${y + f} years old.`, (c) => c[1] + f === y + f],
    ]),
  };
}

function olderSpec(rng: Rng): Spec<readonly [number, number]> {
  const [a, b, c] = sample(rng, NAMES, 3);
  const x = ri(rng, 14, 36);
  const y = x + pick(rng, [-1, 1]) * ri(rng, 3, 8);
  const mid = Math.round((x + y) / 2);
  const d = Math.abs(x - y);
  return {
    ask: `Ages are whole numbers of years from 1 to 60. Who is older, ${a} or ${b}?`,
    cases: UP_TO_60,
    ans: (v) => (v[0] > v[1] ? a : v[0] < v[1] ? b : "neither (same age)"),
    what: "the older one",
    pool: truths([x, y] as const, [
      [`${a} is ${x} years old.`, (v) => v[0] === x],
      [`${b} is ${y} years old.`, (v) => v[1] === y],
      [`${a} is older than ${c}, who is ${mid} years old.`, (v) => v[0] > mid],
      [`${a} is younger than ${c}, who is ${mid} years old.`, (v) => v[0] < mid],
      [`${b} is older than ${c}, who is ${mid} years old.`, (v) => v[1] > mid],
      [`${b} is younger than ${c}, who is ${mid} years old.`, (v) => v[1] < mid],
      [`The sum of the ages of ${a} and ${b} is ${x + y} years.`, (v) => v[0] + v[1] === x + y],
      [`The difference between the ages of ${a} and ${b} is ${d} years.`, (v) => Math.abs(v[0] - v[1]) === d],
      [`${a}'s age is ${frac(x, y)} ${x > y ? "times" : "of"} ${b}'s age.`, (v) => v[0] * y === v[1] * x],
      x > y && [`Two years ago, ${a} was ${d} years older than ${b}.`, (v) => v[0] - v[1] === d],
      y > x && [`Two years ago, ${b} was ${d} years older than ${a}.`, (v) => v[1] - v[0] === d],
    ]),
  };
}

function daySpec(rng: Rng): Spec<number> {
  const name = pick(rng, NAMES);
  const s = ri(rng, 0, 6);
  const day = (i: number) => DAYS[(i + 7) % 7];
  const lo = ri(rng, -1, s - 1);
  const hi = ri(rng, s + 1, 7);
  const after = ri(rng, 1, 3);
  const before = ri(rng, 1, 3);
  const not = sample(rng, range(0, 6).filter((i) => i !== s), 3).sort((p, q) => p - q);
  return {
    ask: `Take the week as Monday to Sunday. On which day of the week was ${name}'s interview?`,
    cases: range(0, 6),
    ans: (d) => DAYS[d],
    what: "the day",
    pool: truths(s, [
      [`The interview was ${after === 1 ? "the day" : `${after} days`} after ${day(s - after)}.`, (d) => d === s],
      [`The interview was ${before === 1 ? "the day" : `${before} days`} before ${day(s + before)}.`, (d) => d === s],
      lo >= 0 && [`The interview was later in the week than ${day(lo)}.`, (d) => d > lo],
      hi <= 6 && [`The interview was earlier in the week than ${day(hi)}.`, (d) => d < hi],
      [`The interview was not on ${day(not[0])}, ${day(not[1])} or ${day(not[2])}.`, (d) => !not.includes(d)],
      [`The interview was on a weekend (Saturday or Sunday).`, (d) => d >= 5],
      [`The interview was on a day from Monday to Friday.`, (d) => d <= 4],
      [`The name of the day begins with the letter ${DAYS[s][0]}.`, (d) => DAYS[d][0] === DAYS[s][0]],
    ]),
  };
}

function rankSpec(rng: Rng): Spec<readonly [number, number]> {
  const [a, b] = sample(rng, NAMES, 2);
  const n = 2 * ri(rng, 7, 20) + 1;
  const mid = rng() < 0.3;
  const p = mid ? (n + 1) / 2 : ri(rng, 6, n - 5);
  const gap = ri(rng, 2, 4);
  const q = p > (n + 1) / 2 ? p - gap - 1 : p + gap + 1;
  return {
    ask: `Students stand in one row facing north; the row has fewer than 60 students. What is ${a}'s position from the left end?`,
    cases: RANKS,
    ans: (c) => c[1],
    what: `${a}'s position from the left`,
    show: (v) => ORD(Number(v)),
    pool: truths([n, p] as const, [
      [`There are ${p - 1} students to the left of ${a}.`, (c) => c[1] - 1 === p - 1],
      [`${a} is ${ORD(n - p + 1)} from the right end.`, (c) => c[0] - c[1] + 1 === n - p + 1],
      [`There are ${n} students in the row.`, (c) => c[0] === n],
      [`${a} is exactly in the middle of the row.`, (c) => 2 * c[1] === c[0] + 1],
      [`${b} is ${ORD(q)} from the left, and there are ${gap} students between ${a} and ${b}.`, (c) => q <= c[0] && Math.abs(c[1] - q) === gap + 1],
      [`${b} is ${ORD(q)} from the left and ${a} is ${p > q ? "to the right" : "to the left"} of ${b}.`, (c) => q <= c[0] && (p > q ? c[1] > q : c[1] < q)],
      [`${b} is ${ORD(q)} from the left, and ${a} is ${ordinalPlace(p - q)} of ${b}.`, (c) => q <= c[0] && c[1] - q === p - q],
      [`There are more than ${n - 3} students in the row.`, (c) => c[0] > n - 3],
    ]),
  };
}
/** "3 places to the right" / "3 places to the left" */
function ordinalPlace(d: number): string {
  return `${Math.abs(d)} places to the ${d > 0 ? "right" : "left"}`;
}

function priceSpec(rng: Rng): Spec<readonly [number, number]> {
  const p = ri(rng, 6, 20);
  const extra = ri(rng, 4, 15);
  const q = p + extra;
  const [a, b] = [ri(rng, 2, 5), pick(rng, [2, 3])];
  const [c, d] = [pick(rng, [2, 4, 6]), pick(rng, [5, 7])];
  const total = a * p + b * q;
  return {
    ask: "Each price is a whole number of rupees from ₹1 to ₹60. What is the price of one pen?",
    cases: UP_TO_60,
    ans: (v) => v[0],
    what: "the pen price",
    show: (v) => rs(Number(v)),
    pool: truths([p, q] as const, [
      [`${c} pens cost ${rs(c * p)}.`, (v) => c * v[0] === c * p],
      [`${d} pens cost ${rs(d * p)}.`, (v) => d * v[0] === d * p],
      [`${a} pens and ${b} notebooks cost ${rs(total)}.`, (v) => a * v[0] + b * v[1] === total],
      [`${2 * a} pens and ${2 * b} notebooks cost ${rs(2 * total)}.`, (v) => 2 * a * v[0] + 2 * b * v[1] === 2 * total],
      [`One notebook costs ${rs(q)}.`, (v) => v[1] === q],
      [`One notebook costs ${rs(extra)} more than one pen.`, (v) => v[1] - v[0] === extra],
      [`One pen costs less than ${rs(p + 4)}.`, (v) => v[0] < p + 4],
      [`One pen costs more than ${rs(p - 3)}.`, (v) => v[0] > p - 3],
    ]),
  };
}

/* ------------------------------------------------------------------ Medium */

function divisibleSpec(rng: Rng): Spec<number> {
  const k = pick(rng, [6, 12, 15, 10, 18]);
  const primes = k === 6 || k === 10 || k === 15 ? [2, 3, 5] : [2, 3];
  const s = rng() < 0.55 ? k * ri(rng, 2, 9) : ri(rng, 13, 150);
  const mults = [2, 3, 4, 5, 6, 9, 10, 12, 15, 18, 24, 30, 36].filter((d) => d !== k);
  const rem = pick(rng, primes);
  return {
    ask: `n is a positive whole number. Is n divisible by ${k}?`,
    cases: range(1, 720),
    ans: (n) => yn(n % k === 0),
    what: "the answer",
    pool: truths(s, [
      ...mults.map((d): St<number> => [`n is divisible by ${d}.`, (n) => n % d === 0]),
      [`n is an odd number.`, (n) => n % 2 === 1, [`n is not divisible by 2.`]],
      [`n is not divisible by ${rem}.`, (n) => n % rem !== 0],
    ]),
  };
}

function profitSpec(rng: Rng): Spec<readonly [number, number]> {
  const item = pick(rng, ["chair", "fan", "watch", "school bag", "table lamp"]);
  const c = 100 * ri(rng, 3, 6);
  const s = c + pick(rng, [-1, 1]) * (c / pick(rng, [5, 10]));
  const d = Math.abs(s - c);
  const x = d + pick(rng, [-10, 10, 20, -20]);
  const more = x > 0 ? x : d + 20;
  const after = s + more - c;
  // Prices are tried in steps of ₹10, so avoid the one gap where that step would change the verdict.
  const lower = [10, 20, 30, 40].filter((v) => d !== 2 * v - 10)[ri(rng, 0, 2)];
  return {
    ask: `A shopkeeper sold a ${item}. Did the shopkeeper make a profit or a loss on it?`,
    cases: PRICES,
    ans: (v) => (v[1] > v[0] ? "a profit" : v[1] < v[0] ? "a loss" : "neither"),
    what: "the result",
    pool: truths([c, s] as const, [
      [`The cost price was ${rs(c)}.`, (v) => v[0] === c],
      [`The selling price was ${rs(s)}.`, (v) => v[1] === s],
      after > 0 && [`If it had been sold for ${rs(more)} more, the profit would have been ${rs(after)}.`, (v) => v[1] + more - v[0] === after],
      after < 0 && [`Even if it had been sold for ${rs(more)} more, there would still have been a loss of ${rs(-after)}.`, (v) => v[1] + more - v[0] === after],
      [`If it had been sold for ${rs(d + 30)} more, there would have been a profit.`, (v) => v[1] + d + 30 > v[0]],
      [`The selling price was ${frac(s, c)} of the cost price.`, (v) => v[1] * c === v[0] * s],
      [`The cost price and the selling price together came to ${rs(c + s)}.`, (v) => v[0] + v[1] === c + s],
      [`The cost price was more than ${rs(c - lower)}.`, (v) => v[0] > c - lower],
      [`The selling price was less than ${rs(s + lower)}.`, (v) => v[1] < s + lower],
      [`The selling price was more than ${rs(s - lower)}.`, (v) => v[1] > s - lower],
      [`The cost price was less than ${rs(c + lower)}.`, (v) => v[0] < c + lower],
    ]),
  };
}

/** [speed in km/h, time in hours] */
function speedSpec(rng: Rng): Spec<readonly [number, number]> {
  const t = pick(rng, [4, 5, 6, 7, 9]);
  const step = pick(rng, [10, 12, 15]);
  const v = step * (t - 1);
  const d = v * t;
  const k = pick(rng, [2, 3]);
  return {
    ask: "A car travels a fixed distance at a steady speed. What is the speed of the car in km/h?",
    // Every whole speed, each with every time that could make some statement true.
    cases: range(10, 150).flatMap((x) => [...new Set([t, d / x, x / step + 1])].map((h) => [x, h] as const)),
    ans: (c) => c[0],
    what: "the speed",
    show: (s) => `${num(Number(s))} km/h`,
    pool: truths([v, t] as const, [
      [`The car covers the whole distance of ${num(d)} km in ${t} hours.`, (c) => near(c[0] * c[1], d) && near(c[1], t), [`The whole distance is ${num(d)} km.`, `The whole journey takes ${t} hours.`]],
      [`In ${k} hours the car covers ${num(k * v)} km.`, (c) => k * c[0] === k * v],
      [`The whole distance is ${num(d)} km.`, (c) => near(c[0] * c[1], d)],
      [`The whole journey takes ${t} hours.`, (c) => near(c[1], t)],
      [`At ${step} km/h more, the car would take 1 hour less for the journey.`, (c) => near((c[0] + step) * (c[1] - 1), c[0] * c[1])],
      [`The speed of the car is more than ${v - 8} km/h.`, (c) => c[0] > v - 8],
      [`The speed of the car is less than ${v + 9} km/h.`, (c) => c[0] < v + 9],
    ]),
  };
}

function areaSpec(rng: Rng): Spec<readonly [number, number]> {
  const b = ri(rng, 4, 15);
  const times = pick(rng, [2, 3]);
  const l = rng() < 0.4 ? times * b : b + ri(rng, 3, 9);
  const d = l - b;
  const per = 2 * (l + b);
  return {
    ask: "The sides of a rectangle are whole numbers of cm, up to 60, and the length is more than the breadth. What is its area?",
    cases: SIDES,
    ans: (c) => c[0] * c[1],
    what: "the area",
    show: (v) => `${num(Number(v))} cm²`,
    pool: truths([l, b] as const, [
      [`The length is ${l} cm and the perimeter is ${per} cm.`, (c) => c[0] === l && 2 * (c[0] + c[1]) === per, [`The length is ${l} cm.`, `The perimeter is ${per} cm.`]],
      [`The breadth is ${b} cm and the length is ${d} cm more than the breadth.`, (c) => c[1] === b && c[0] - c[1] === d, [`The breadth is ${b} cm.`, `The length is ${d} cm more than the breadth.`]],
      [`The perimeter is ${per} cm.`, (c) => 2 * (c[0] + c[1]) === per],
      [`The length is ${d} cm more than the breadth.`, (c) => c[0] - c[1] === d],
      l % b === 0 && [`The length is ${l / b} times the breadth.`, (c) => c[0] === (l / b) * c[1]],
      [`The length is ${l} cm.`, (c) => c[0] === l],
      [`The breadth is ${b} cm.`, (c) => c[1] === b],
      [`The sum of the length and the breadth is ${l + b} cm.`, (c) => c[0] + c[1] === l + b],
      [`The length is more than ${l - 3} cm.`, (c) => c[0] > l - 3],
    ]),
  };
}

/** [boys, girls] */
function classSpec(rng: Rng): Spec<readonly [number, number]> {
  const [p, q] = pick(rng, [[3, 2], [4, 3], [5, 3], [5, 4], [7, 5], [2, 3], [3, 4], [3, 5]] as const);
  const u = ri(rng, 3, Math.floor(90 / (p + q)));
  const [b, g] = [p * u, q * u];
  const join = ri(rng, 3, 8);
  const [below, above] = [ri(rng, 2, 6), ri(rng, 2, 6)];
  return {
    ask: "A class has boys and girls, fewer than 100 students in all. How many students are in the class?",
    cases: CLASSES,
    ans: (c) => c[0] + c[1],
    what: "the number of students",
    pool: truths([b, g] as const, [
      [`The boys and girls are in the ratio ${p} : ${q}.`, (c) => c[0] * q === c[1] * p],
      [`There are ${Math.abs(b - g)} more ${b > g ? "boys than girls" : "girls than boys"}.`, (c) => c[0] - c[1] === b - g],
      [`There are ${g} girls in the class.`, (c) => c[1] === g],
      [`There are ${b} boys in the class.`, (c) => c[0] === b],
      [`There are ${g} girls, and they are ${frac(q, p + q)} of the class.`, (c) => c[1] === g && c[1] * (p + q) === q * (c[0] + c[1]), [`There are ${g} girls in the class.`]],
      [`If ${join} more boys join, the class will have ${b + g + join} students.`, (c) => c[0] + c[1] + join === b + g + join],
      [`The class has more than ${b + g - below} students.`, (c) => c[0] + c[1] > b + g - below],
      [`The class has fewer than ${b + g + above} students.`, (c) => c[0] + c[1] < b + g + above],
      [`The number of students is a multiple of ${p + q}.`, (c) => (c[0] + c[1]) % (p + q) === 0],
    ]),
  };
}

function orderSpec(rng: Rng): Spec<string[]> {
  const people = sample(rng, NAMES, 3);
  const hidden = shuffle(rng, people);
  const end = pick(rng, ["tallest", "shortest"] as const);
  const pos = (o: string[], x: string) => o.indexOf(x);
  const pool: St<string[]>[] = [];
  for (const [x, y, z] of perms(people)) {
    pool.push([`${x} is taller than ${y}.`, (o) => pos(o, x) < pos(o, y), [`${y} is shorter than ${x}.`]]);
    pool.push([`${x} is shorter than ${y}.`, (o) => pos(o, x) > pos(o, y)]);
    const said = [`${x} is taller than ${y}.`, `${y} is shorter than ${x}.`, `${z} is taller than ${x}.`, `${x} is shorter than ${z}.`, `${z} is taller than ${y}.`, `${y} is shorter than ${z}.`];
    pool.push([`${x} is taller than ${y} but shorter than ${z}.`, (o) => pos(o, z) < pos(o, x) && pos(o, x) < pos(o, y), said]);
  }
  for (const [x, y, z] of perms(people)) {
    if (end === "tallest") pool.push([`${x} is the shortest, and ${y} is shorter than ${z}.`, (o) => pos(o, x) === 2 && pos(o, y) > pos(o, z)]);
    else pool.push([`${x} is the tallest, and ${y} is taller than ${z}.`, (o) => pos(o, x) === 0 && pos(o, y) < pos(o, z)]);
  }
  for (const x of people) {
    pool.push([`${x} is not the tallest.`, (o) => pos(o, x) !== 0]);
    pool.push([`${x} is not the shortest.`, (o) => pos(o, x) !== 2]);
  }
  return {
    ask: `${people[0]}, ${people[1]} and ${people[2]} have different heights. Who is the ${end} of the three?`,
    cases: perms(people),
    ans: (o) => (end === "tallest" ? o[0] : o[2]),
    what: `the ${end}`,
    pool: truths<string[]>(hidden, pool),
  };
}

function ratioSpec(rng: Rng): Spec<readonly [number, number]> {
  const [p, q] = pick(rng, [[3, 2], [4, 3], [5, 3], [5, 2], [7, 4], [2, 3], [3, 5], [4, 7]] as const);
  const u = ri(rng, 2, 8);
  const [a, b] = [p * u, q * u];
  const g = gcd(a + b, Math.abs(a - b));
  return {
    ask: "a and b are positive whole numbers up to 60. What is the ratio a : b?",
    cases: UP_TO_60,
    ans: (c) => ratio(c[0], c[1]),
    what: "the ratio",
    pool: truths([a, b] as const, [
      [`${q}a is equal to ${p}b.`, (c) => q * c[0] === p * c[1]],
      [`(a + b) : (${a > b ? "a − b" : "b − a"}) is ${(a + b) / g} : ${Math.abs(a - b) / g}.`, (c) => (c[0] + c[1]) * (a - b) === (c[0] - c[1]) * (a + b)],
      [`a is ${frac(p, q)} ${p > q ? "times" : "of"} b.`, (c) => c[0] * q === c[1] * p],
      [`a + b is ${a + b}.`, (c) => c[0] + c[1] === a + b],
      [`${a > b ? "a − b" : "b − a"} is ${Math.abs(a - b)}.`, (c) => c[0] - c[1] === a - b],
      [`a is ${a}.`, (c) => c[0] === a],
      [`b is ${b}.`, (c) => c[1] === b],
      [`a is ${a > b ? "more" : "less"} than b.`, (c) => (a > b ? c[0] > c[1] : c[0] < c[1])],
    ]),
  };
}

/* ------------------------------------------------------------------ Hard */

function linesSpec(rng: Rng): Spec<readonly [number, number]> {
  const [x, y] = [ri(rng, 2, 9), ri(rng, 1, 9)];
  const k = ri(rng, 2, 5);
  const m = ri(rng, 2, 4);
  const sum = x + y;
  const t = 2 * x + y;
  const d = x - y;
  const n = (v: number) => num(v);
  return {
    ask: "x and y are real numbers. What is the value of x?",
    cases: LINE_POINTS,
    ans: (c) => c[0],
    what: "x",
    pool: truths([x, y] as const, [
      [`x + y = ${sum}.`, (c) => c[0] + c[1] === sum],
      [`${k}x + ${k}y = ${k * sum}.`, (c) => k * c[0] + k * c[1] === k * sum],
      [`x − y = ${n(d)}.`, (c) => c[0] - c[1] === d],
      [`${m}x − ${m}y = ${n(m * d)}.`, (c) => m * c[0] - m * c[1] === m * d],
      [`2x + y = ${t}.`, (c) => 2 * c[0] + c[1] === t],
      [`4x = ${2 * t} − 2y.`, (c) => 4 * c[0] === 2 * t - 2 * c[1]],
      [`y = ${y}.`, (c) => c[1] === y],
      [`${k}(x + y) − ${k}y = ${k * x}.`, (c) => k * (c[0] + c[1]) - k * c[1] === k * x],
      [`${m}x + y = y + ${m * x}.`, (c) => m * c[0] + c[1] === c[1] + m * x],
    ]),
  };
}

function compareSpec(rng: Rng): Spec<readonly [number, number]> {
  const values = range(-12, 12).filter((v) => v !== 0);
  const x = pick(rng, range(-6, 6).filter((v) => v !== 0));
  const y = pick(rng, [-x, 2 * x, ...range(-6, 6)].filter((v) => v !== 0));
  const k = Math.abs(x - y);
  return {
    ask: "x and y are real numbers, and neither of them is zero. Is x greater than y?",
    cases: grid(values, values),
    ans: (c) => yn(c[0] > c[1]),
    what: "the answer",
    pool: truths([x, y] as const, [
      ["x² is greater than y².", (c) => c[0] ** 2 > c[1] ** 2],
      ["x² is equal to y².", (c) => c[0] ** 2 === c[1] ** 2],
      ["x³ is greater than y³.", (c) => c[0] ** 3 > c[1] ** 3],
      ["x³ is less than y³.", (c) => c[0] ** 3 < c[1] ** 3],
      ["x + y is greater than 0.", (c) => c[0] + c[1] > 0],
      ["x + y is less than 0.", (c) => c[0] + c[1] < 0],
      ["x is positive.", (c) => c[0] > 0],
      ["x is negative.", (c) => c[0] < 0],
      ["y is positive.", (c) => c[1] > 0],
      ["y is negative.", (c) => c[1] < 0],
      ["xy is greater than 0.", (c) => c[0] * c[1] > 0],
      ["xy is less than 0.", (c) => c[0] * c[1] < 0],
      ["x ÷ y is greater than 1.", (c) => c[0] / c[1] > 1],
      ["x = 2y.", (c) => c[0] === 2 * c[1]],
      x > y && [`x is ${k} more than y.`, (c) => c[0] - c[1] === k],
      y > x && [`y is ${k} more than x.`, (c) => c[1] - c[0] === k],
    ]),
  };
}

function digitsSpec(rng: Rng): Spec<number> {
  const s = pick(rng, [21, 24, 27, 36, 42, 48, 49, 54, 63, 64, 72, 81, 84, 93, 32, 62]);
  const t = Math.floor(s / 10);
  const u = s % 10;
  const sum = t + u;
  const diff = Math.abs(t - u);
  const rev = 10 * u + t;
  const k = [9, 8, 7, 6, 4, 3].find((d) => s % d === 0) ?? 1;
  const T = (n: number) => Math.floor(n / 10);
  const U = (n: number) => n % 10;
  return {
    ask: "What is the two-digit number N?",
    cases: range(10, 99),
    ans: (n) => n,
    what: "N",
    pool: truths(s, [
      [`The digits of N add up to ${sum}.`, (n) => T(n) + U(n) === sum],
      [`The two digits of N differ by ${diff}.`, (n) => Math.abs(T(n) - U(n)) === diff],
      t > u && [`Reversing the digits of N gives a number ${s - rev} less than N.`, (n) => n - (10 * U(n) + T(n)) === s - rev],
      t < u && [`Reversing the digits of N gives a number ${rev - s} more than N.`, (n) => 10 * U(n) + T(n) - n === rev - s],
      [`The units digit of N is ${u}.`, (n) => U(n) === u],
      [`The tens digit of N is ${t}.`, (n) => T(n) === t],
      [`The product of the digits of N is ${t * u}.`, (n) => T(n) * U(n) === t * u],
      k > 1 && [`N is a multiple of ${k}.`, (n) => n % k === 0],
      [`The digits of N add up to ${sum}, and the tens digit is ${t > u ? `${diff} more` : `${diff} less`} than the units digit.`, (n) => T(n) + U(n) === sum && T(n) - U(n) === t - u, [`The digits of N add up to ${sum}.`, `The two digits of N differ by ${diff}.`]],
      [`N is ${s + 3 - ((s + 3) % 2)} or less, and N is more than ${s - 1}.`, (n) => n <= s + 3 - ((s + 3) % 2) && n > s - 1],
      [`N is ${frac(s, sum)} times the sum of its digits.`, (n) => n * sum === s * (T(n) + U(n))],
    ]),
  };
}

function averageSpec(rng: Rng): Spec<readonly [number, number, number]> {
  const b = ri(rng, 7, 14);
  const gap = pick(rng, [-4, -2, 0, 2, 4]);
  const even = rng() < 0.5;
  const a = b - (even ? gap / 2 + 1 : ri(rng, -4, 4));
  const c = even ? 2 * b - a : b + ri(rng, -4, 4);
  const total = a + b + c;
  const extra = ri(rng, 3, 17);
  const half = (v: number) => num(v / 2);
  return {
    ask: "a, b and c are whole numbers from 1 to 20. What is the average of a, b and c?",
    cases: MARKS,
    ans: (v) => (v[0] + v[1] + v[2]) / 3,
    what: "the average",
    show: (v) => frac(Math.round(Number(v) * 3), 3),
    pool: truths([a, b, c] as const, [
      [`The average of a and b is ${half(a + b)}.`, (v) => v[0] + v[1] === a + b],
      [`c is ${c}.`, (v) => v[2] === c],
      [`The average of b and c is ${half(b + c)}.`, (v) => v[1] + v[2] === b + c],
      [`a is ${a}.`, (v) => v[0] === a],
      [`b is the average of a and c.`, (v) => 2 * v[1] === v[0] + v[2]],
      [`b is ${b}.`, (v) => v[1] === b],
      [`The average of a, b, c and ${extra} is ${num((total + extra) / 4)}.`, (v) => v[0] + v[1] + v[2] + extra === total + extra],
      [`The averages of the pairs (a, b), (b, c) and (c, a) add up to ${total}.`, (v) => v[0] + v[1] + v[2] === total],
      [`The average of a and c is ${half(a + c)}.`, (v) => v[0] + v[2] === a + c],
    ]),
  };
}

function remainderSpec(rng: Rng): Spec<number> {
  const k = pick(rng, [4, 6, 8, 9, 12]);
  const s = ri(rng, 25, 200);
  const j = ri(rng, 1, 5);
  const mods = [2, 3, 4, 6, 8, 9, 12, 16, 18, 24, 36].filter((m) => m !== k);
  const rest = (m: number): St<number> =>
    s % m === 0 ? [`n is divisible by ${m}.`, (n) => n % m === 0] : [`n leaves a remainder of ${s % m} when divided by ${m}.`, (n) => n % m === s % m];
  return {
    ask: `n is a positive whole number. What is the remainder when n is divided by ${k}?`,
    cases: range(1, 720),
    ans: (n) => n % k,
    what: "the remainder",
    pool: truths(s, [
      ...mods.map(rest),
      [`n − ${j} is divisible by ${2 * k}.`, (n) => (n - j) % (2 * k) === 0],
      [`n + ${j} is divisible by ${k}.`, (n) => (n + j) % k === 0],
      [(2 * s) % (2 * k) === 0 ? `2n is divisible by ${2 * k}.` : `2n leaves a remainder of ${(2 * s) % (2 * k)} when divided by ${2 * k}.`, (n) => (2 * n) % (2 * k) === (2 * s) % (2 * k)],
    ]),
  };
}

function seatingSpec(rng: Rng): Spec<string[]> {
  const people = sample(rng, NAMES, 4);
  const hidden = shuffle(rng, people);
  const seat = pick(rng, [
    [0, "at the extreme left"],
    [3, "at the extreme right"],
    [1, "second from the left"],
    [2, "second from the right"],
  ] as const);
  const at = (o: string[], x: string) => o.indexOf(x);
  const pool: St<string[]>[] = [];
  for (const [x, y] of people.flatMap((a) => people.filter((b) => b !== a).map((b) => [a, b]))) {
    pool.push([`${x} sits just to the left of ${y}.`, (o) => at(o, y) - at(o, x) === 1]);
    pool.push([`${x} sits somewhere to the left of ${y}.`, (o) => at(o, x) < at(o, y)]);
    pool.push([`Exactly one person sits between ${x} and ${y}.`, (o) => Math.abs(at(o, x) - at(o, y)) === 2, [`Exactly one person sits between ${y} and ${x}.`]]);
    pool.push([`${x} and ${y} sit at the two ends.`, (o) => Math.abs(at(o, x) - at(o, y)) === 3, [`${y} and ${x} sit at the two ends.`]]);
  }
  for (const [x, y, z] of perms(people)) pool.push([`${y} sits just to the right of ${x} and just to the left of ${z}.`, (o) => at(o, y) - at(o, x) === 1 && at(o, z) - at(o, y) === 1]);
  // Longer facts that fix the whole row, so that one statement alone can be enough.
  for (const [x, y, z, w] of perms(people)) {
    // Never name the person who is in the very seat being asked about.
    if (seat[0] !== 3) pool.push([`${w} sits at the right end, and ${y} sits between ${x} and ${z}, next to both, with ${x} on the left.`, (o) => o[3] === w && o[0] === x && o[1] === y && o[2] === z]);
    if (seat[0] !== 0) pool.push([`${x} sits at the left end, and ${z} sits between ${y} and ${w}, next to both, with ${y} on the left.`, (o) => o[0] === x && o[1] === y && o[2] === z && o[3] === w]);
    pool.push([`${y} and ${z} are in the two middle seats, ${y} to the left of ${z}, and ${x} sits somewhere to the left of ${w}.`, (o) => o[0] === x && o[1] === y && o[2] === z && o[3] === w]);
  }
  for (const x of people) {
    pool.push([`${x} sits at one of the ends.`, (o) => at(o, x) === 0 || at(o, x) === 3]);
    pool.push([`${x} is second from the left.`, (o) => at(o, x) === 1]);
  }
  const names = [...people].sort();
  return {
    ask: `${names[0]}, ${names[1]}, ${names[2]} and ${names[3]} sit in one row, all facing north. Who sits ${seat[1]}?`,
    cases: perms(people),
    ans: (o) => o[seat[0]],
    what: "that person",
    // A statement that simply names the asked seat would give the question away.
    pool: truths<string[]>(hidden, pool).filter(([text]) => !(seat[0] === 1 && text.endsWith("is second from the left."))),
  };
}

/** [days A needs alone, days B needs alone]. Times may be fractions of a day. */
function workSpec(rng: Rng): Spec<readonly [number, number]> {
  const [a, b, t] = pick(rng, [[10, 15, 6], [12, 24, 8], [20, 30, 12], [15, 30, 10], [24, 48, 16], [30, 60, 20], [12, 36, 9], [20, 60, 15], [18, 36, 12], [6, 12, 4], [21, 28, 12], [36, 45, 20], [40, 60, 24], [14, 35, 10]] as const);
  const half = a / 2;
  const gapA = ri(rng, 2, 4);
  const gapB = ri(rng, 3, 8);
  const x = 2 + ri(rng, 0, 2);
  const done = x * b + (x + 1) * a;
  // For each time of A, the times of B that could make some statement true, and a few others.
  const forA = (p: number) => [b, b - gapB + 1, b + 7, (t * p) / (p - t), p + b - a, (p * b) / a, (x + 1) / (done / (a * b) - x / p)];
  return {
    ask: "A and B work at steady rates on the same job. In how many days can A alone finish it?",
    cases: range(2, 90).flatMap((p) => [...new Set(forA(p))].filter((q) => Number.isFinite(q) && q > 0).map((q) => [p, q] as const)),
    ans: (c) => c[0],
    what: "A's time",
    show: (v) => `${num(Number(v))} days`,
    pool: truths<readonly [number, number]>([a, b], [
      Number.isInteger(half) && [`A alone can do half of the job in ${half} days.`, (c) => c[0] === 2 * half],
      a % 3 === 0 && [`A alone can do one third of the job in ${a / 3} days.`, (c) => c[0] === a],
      [`A alone needs fewer than ${a + gapA} days.`, (c) => c[0] < a + gapA],
      [`A alone needs more than ${a - gapA} days.`, (c) => c[0] > a - gapA],
      [`B alone needs more than ${b - gapB} days.`, (c) => c[1] > b - gapB],
      [`A and B together can finish the job in ${t} days.`, (c) => near(c[0] * c[1], t * (c[0] + c[1]))],
      [`B alone can finish the job in ${b} days.`, (c) => near(c[1], b)],
      [`A needs ${b - a} days less than B to do the job alone.`, (c) => near(c[1] - c[0], b - a)],
      [`A works ${frac(b, a)} times as fast as B.`, (c) => near(c[1] * a, c[0] * b)],
      done < a * b && [`If A works for ${x} days and then B for ${x + 1} days, they finish ${frac(done, a * b)} of the job.`, (c) => near((x * c[1] + (x + 1) * c[0]) * a * b, done * c[0] * c[1])],
    ]),
  };
}

export const bank: Template[] = [
  /* Easy */
  { id: "value-of-number", level: 1, skill: "Value of a number", make: (rng) => build(rng, numberSpec) },
  { id: "present-age", level: 1, skill: "Present age", make: (rng) => build(rng, ageSpec) },
  { id: "who-is-older", level: 1, skill: "Who is older", make: (rng) => build(rng, olderSpec) },
  { id: "day-of-week", level: 1, skill: "Day of the week", make: (rng) => build(rng, daySpec) },
  { id: "rank-in-row", level: 1, skill: "Position in a row", make: (rng) => build(rng, rankSpec) },
  { id: "pen-price", level: 1, skill: "Price of one item", make: (rng) => build(rng, priceSpec) },
  /* Medium */
  { id: "divisible", level: 2, skill: "Yes or no: divisibility", make: (rng) => build(rng, divisibleSpec) },
  { id: "profit-or-loss", level: 2, skill: "Profit or loss", make: (rng) => build(rng, profitSpec) },
  { id: "speed", level: 2, skill: "Speed of a car", make: (rng) => build(rng, speedSpec) },
  { id: "rectangle-area", level: 2, skill: "Area of a rectangle", make: (rng) => build(rng, areaSpec) },
  { id: "class-strength", level: 2, skill: "Number of students", make: (rng) => build(rng, classSpec) },
  { id: "height-order", level: 2, skill: "Order of three people", make: (rng) => build(rng, orderSpec) },
  { id: "ratio", level: 2, skill: "Ratio of two numbers", make: (rng) => build(rng, ratioSpec) },
  /* Hard */
  { id: "same-line", level: 3, skill: "Hidden equal equations", make: (rng) => build(rng, linesSpec) },
  { id: "x-greater-y", level: 3, skill: "Signs and squares", make: (rng) => build(rng, compareSpec) },
  { id: "two-digit", level: 3, skill: "Two-digit number from clues", make: (rng) => build(rng, digitsSpec) },
  { id: "average", level: 3, skill: "Average of three numbers", make: (rng) => build(rng, averageSpec) },
  { id: "remainder", level: 3, skill: "Remainders", make: (rng) => build(rng, remainderSpec) },
  { id: "seating", level: 3, skill: "Seating four people", make: (rng) => build(rng, seatingSpec) },
  { id: "work-rates", level: 3, skill: "Work rates", make: (rng) => build(rng, workSpec) },
];

/** Seconds to aim for at Easy, Medium and Hard. */
export const targets: [number, number, number] = [45, 75, 120];

export function LevelPractice() {
  return <LevelDrill id="reasoning/data-sufficiency" bank={bank} targets={targets} />;
}
