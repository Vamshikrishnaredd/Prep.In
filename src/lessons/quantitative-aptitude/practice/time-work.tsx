"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { frac, gcd, lcm, mixed, near, num, opts, pick, ri, rs, sample, textOpts, unit, type Template } from "@/lib/practice";

/** A whole number or a mixed number: 13.666... -> "13 2/3". */
function mix(n: number): string {
  for (let d = 1; d <= 200; d++) {
    if (Math.abs(n * d - Math.round(n * d)) < d * 1e-6) return mixed(Math.round(n * d), d);
  }
  return num(n);
}
const days = (n: number) => (n === 1 ? "1 day" : `${mix(n)} days`);
const hours = (n: number) => (n === 1 ? "1 hour" : `${mix(n)} hours`);
const mins = (n: number) => (n === 1 ? "1 minute" : `${mix(n)} minutes`);
const units = (n: number) => (n === 1 ? "1 unit" : `${num(n)} units`);

/** Minutes after midnight -> "3:20 pm". */
function clock(total: number): string {
  const m = Math.round(total);
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** Runs the clock one time unit at a time until the job is full; returns when it ends (the last unit may be partial). */
function finish(rateAt: (step: number) => number): number {
  let done = 0;
  for (let step = 0; step < 100000; step++) {
    const r = rateAt(step);
    if (done + r >= 1 - 1e-9) return step + (1 - done) / r;
    done += r;
  }
  return NaN;
}

const NAMES = ["Asha", "Ravi", "Sneha", "Imran", "Divya", "Arjun", "Meena", "Harpreet", "Joseph", "Lakshmi", "Kiran", "Farida"];

/** [A alone, B alone, together], all whole. */
const PAIRS = [
  [10, 15, 6], [12, 6, 4], [20, 30, 12], [12, 24, 8], [15, 30, 10], [18, 9, 6], [24, 40, 15], [30, 45, 18],
  [36, 45, 20], [21, 28, 12], [40, 60, 24], [20, 5, 4], [24, 8, 6], [35, 14, 10], [28, 70, 20], [36, 18, 12],
] as const;

/** Pipe pairs in hours: [first, second, both]. */
const PIPES = [[6, 12, 4], [10, 15, 6], [12, 24, 8], [4, 12, 3], [20, 30, 12], [15, 30, 10], [8, 24, 6], [5, 20, 4], [9, 18, 6], [14, 35, 10], [24, 40, 15], [6, 30, 5]] as const;

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "together",
    level: 1,
    skill: "Two people together",
    make: (rng) => {
      const [x, y, t] = pick(rng, PAIRS);
      const [a, b] = sample(rng, NAMES, 2);
      const L = lcm(x, y);
      return {
        prompt: `${a} can finish a job in ${x} days and ${b} can finish it in ${y} days. In how many days will they finish it working together?`,
        ...opts(rng, t, [(x + y) / 2, x + y, Math.abs(y - x), t + 2, t - 1, t + 4], days),
        solution: `Take the work as ${num(L)} units (the LCM of ${num(x)} and ${num(y)}).\n${a} does ${units(L / x)} a day and ${b} does ${units(L / y)} a day.\nTogether ${num(L / x)} + ${num(L / y)} = ${num(L / x + L / y)} units a day.\nTime = ${num(L)} ÷ ${num(L / x + L / y)} = ${num(t)}, so the answer is ${days(t)}.`,
        shortcut: `Two workers: xy ÷ (x + y). Never average the days.`,
        check: near(t / x + t / y, 1),
      };
    },
  },
  {
    id: "one-alone",
    level: 1,
    skill: "One alone from together",
    make: (rng) => {
      const [p, q, t] = pick(rng, PAIRS);
      const [x, y] = rng() < 0.5 ? [p, q] : [q, p];
      const [a, b] = sample(rng, NAMES, 2);
      const L = lcm(x, t);
      return {
        prompt: `${a} and ${b} together finish a job in ${t} days. ${a} alone takes ${x} days. In how many days can ${b} alone finish it?`,
        ...opts(rng, y, [x - t, x + t, y + 5, y - 3, (x * t) / (x + t)], days),
        solution: `Take the work as ${num(L)} units.\nTogether they do ${units(L / t)} a day, and ${a} does ${units(L / x)} a day.\n${b} does ${num(L / t)} − ${num(L / x)} = ${units(L / t - L / x)} a day.\nTime = ${num(L)} ÷ ${num(L / t - L / x)} = ${num(y)}, so the answer is ${days(y)}.`,
        shortcut: `B alone = (A × together) ÷ (A − together) = ${num(x)} × ${num(t)} ÷ ${num(x - t)}.`,
        check: near(1 / x + 1 / y, 1 / t),
      };
    },
  },
  {
    id: "men-days",
    level: 1,
    skill: "Workers and days",
    make: (rng) => {
      for (;;) {
        const m1 = ri(rng, 6, 30);
        const d1 = ri(rng, 6, 36);
        const m2 = ri(rng, 6, 40);
        const d2 = (m1 * d1) / m2;
        if (m2 === m1 || !Number.isInteger(d2) || d2 < 3 || d2 > 60) continue;
        const job = pick(rng, ["build a wall", "lay a road", "dig a pond", "paint a school", "repair a canal"]);
        const took = finish(() => m2 / (m1 * d1));
        return {
          prompt: `${m1} workers can ${job} in ${d1} days. In how many days can ${m2} workers, working at the same speed, do the same job?`,
          ...opts(rng, d2, [(m2 * d1) / m1, d1 + (m1 - m2), d2 + 2, d2 - 2, d1], days),
          solution: `Work = ${num(m1)} × ${num(d1)} = ${num(m1 * d1)} worker-days.\nWith ${num(m2)} workers: ${num(m1 * d1)} ÷ ${num(m2)} = ${num(d2)}, so the answer is ${days(d2)}.`,
          shortcut: `M1 × D1 = M2 × D2. More workers means fewer days.`,
          check: near(took, d2),
        };
      }
    },
  },
  {
    id: "fraction-left",
    level: 1,
    skill: "Fraction of work left",
    make: (rng) => {
      for (;;) {
        const x = pick(rng, [8, 10, 12, 15, 16, 18, 20, 24, 30, 36, 40]);
        const d = ri(rng, 2, x - 2);
        if (2 * d === x) continue;
        const name = pick(rng, NAMES);
        const left = frac(x - d, x);
        return {
          prompt: `${name} can finish a job in ${x} days and works on it alone for ${d} days. What fraction of the job is still left?`,
          ...textOpts(rng, left, [frac(d, x), frac(1, x - d), frac(x - d - 1, x), frac(x - d + 1, x), frac(1, d), frac(d, x + d), frac(x - d, x + d)]),
          solution: `One day's work = 1/${num(x)} of the job.\nDone in ${num(d)} days = ${num(d)}/${num(x)}.\nLeft = 1 − ${num(d)}/${num(x)} = ${left}.`,
          shortcut: `Left = (${num(x)} − ${num(d)}) ÷ ${num(x)}. The question asks what is left, not what is done.`,
          check: near(finish(() => 1 / x) - d, ((x - d) / x) * x),
        };
      }
    },
  },
  {
    id: "two-pipes",
    level: 1,
    skill: "Two pipes filling a tank",
    make: (rng) => {
      const [p, q, t] = pick(rng, PIPES);
      const [x, y] = rng() < 0.5 ? [p, q] : [q, p];
      const L = lcm(x, y);
      const place = pick(rng, ["a water tank", "a cistern", "an overhead tank", "a storage tank"]);
      return {
        prompt: `Pipe A can fill ${place} in ${x} hours and pipe B can fill it in ${y} hours. If both are opened together, how long will it take to fill it?`,
        ...opts(rng, t, [(x + y) / 2, x + y, Math.abs(y - x), t + 1, t - 1, t + 3], hours),
        solution: `Take the tank as ${num(L)} units.\nA fills ${units(L / x)} an hour and B fills ${units(L / y)} an hour.\nTogether ${num(L / x)} + ${num(L / y)} = ${num(L / x + L / y)} units an hour.\nTime = ${num(L)} ÷ ${num(L / x + L / y)} = ${num(t)}, so the answer is ${hours(t)}.`,
        shortcut: `${num(x)} × ${num(y)} ÷ (${num(x)} + ${num(y)}) = ${num(t)}. Pipes work just like workers.`,
        check: near(finish(() => 1 / x + 1 / y), t),
      };
    },
  },
  {
    id: "wage-split",
    level: 1,
    skill: "Sharing wages",
    make: (rng) => {
      for (;;) {
        const [p, q, t] = pick(rng, PAIRS);
        if (t > 20) continue;
        const [x, y] = rng() < 0.5 ? [p, q] : [q, p];
        const W = t * pick(rng, [800, 900, 1000, 1100, 1200, 1300, 1400, 1500]);
        const share = (W * y) / (x + y);
        if (!Number.isInteger(share)) continue;
        const [a, b] = sample(rng, NAMES, 2);
        return {
          prompt: `${a} can do a job alone in ${x} days and ${b} in ${y} days. They do it together and are paid ${rs(W)} in all. What is ${a}'s share?`,
          ...opts(rng, share, [W - share, W / 2, share + 500, share - 500, (W * x) / y], rs),
          solution: `Wages are shared in the ratio of one day's work: 1/${num(x)} for ${a} and 1/${num(y)} for ${b}.\nMultiply both by ${lcm(x, y)}: the ratio is ${y / gcd(x, y)} : ${x / gcd(x, y)}.\n${a}'s share = ${num(W)} × ${y / gcd(x, y)} ÷ ${(x + y) / gcd(x, y)} = ${rs(share)}.`,
          shortcut: `The faster worker gets more: shares are in the REVERSE ratio of the days.`,
          check: near(share / (W - share), 1 / x / (1 / y)),
        };
      }
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "one-leaves",
    level: 2,
    skill: "One leaves after some days",
    make: (rng) => {
      for (;;) {
        const x = pick(rng, [10, 12, 15, 18, 20, 24, 30, 36]);
        const y = pick(rng, [12, 15, 18, 20, 24, 30, 36, 40, 45]);
        const k = ri(rng, 2, 8);
        const L = lcm(x, y);
        const rest = L - k * (L / x + L / y);
        const more = rest / (L / y);
        if (x === y || rest <= 0 || !Number.isInteger(more) || more < 2) continue;
        const total = k + more;
        const [a, b] = sample(rng, NAMES, 2);
        return {
          prompt: `${a} can do a job in ${x} days and ${b} in ${y} days. They start together, but ${a} leaves after ${k} days. In how many days in all is the job finished?`,
          ...opts(rng, total, [more, y - k, total + 2, total - 2, (rest * x) / L + k, total + k], days),
          solution: `Take the work as ${num(L)} units: ${a} does ${num(L / x)} a day and ${b} does ${num(L / y)} a day.\nIn ${num(k)} days together: ${num(k)} × ${num(L / x + L / y)} = ${num(k * (L / x + L / y))} units.\nLeft = ${num(L)} − ${num(k * (L / x + L / y))} = ${num(rest)} units, done by ${b} in ${num(rest)} ÷ ${num(L / y)} = ${num(more)} days.\nTotal = ${num(k)} + ${num(more)} = ${num(total)}, so the answer is ${days(total)}.`,
          shortcut: `${b} works the whole time and ${a} only ${num(k)} days. Add ${num(k)} at the end.`,
          check: near(finish((day) => (day < k ? 1 / x + 1 / y : 1 / y)), total),
        };
      }
    },
  },
  {
    id: "efficiency",
    level: 2,
    skill: "One works faster than the other",
    make: (rng) => {
      const [e, words, mult] = pick(rng, [[2, "twice as fast as", 3], [3, "three times as fast as", 8], [1.5, "one and a half times as fast as", 5]] as const);
      const together = e === 2 ? (m: number) => (2 * m) / 3 : e === 3 ? (m: number) => (3 * m) / 8 : (m: number) => (6 * m) / 5;
      const m = mult * ri(rng, 2, e === 1.5 ? 6 : 9);
      const tA = e === 2 ? m : e === 3 ? m / 2 : 2 * m;
      const tB = tA * e;
      const d = tB - tA;
      const t = together(m);
      const [a, b] = sample(rng, NAMES, 2);
      return {
        prompt: `${a} works ${words} ${b} and so takes ${d} days less than ${b} to finish a job. In how many days will they finish it together?`,
        ...opts(rng, t, [tA, tB, d, (tA + tB) / 2, t + 3, t - 2], days),
        solution: `Speed of ${a} : ${b} = ${num(e)} : 1, so time of ${a} : ${b} = 1 : ${num(e)}.\nIf ${a} takes T days, ${b} takes ${num(e)} × T days, and ${num(e - 1)} × T = ${num(d)}.\nSo ${a} takes ${num(tA)} days and ${b} takes ${num(tB)} days.\nTogether = ${num(tA)} × ${num(tB)} ÷ (${num(tA)} + ${num(tB)}) = ${num(t)}, so the answer is ${days(t)}.`,
        shortcut: `Faster worker means fewer days: the time ratio is the reverse of the speed ratio.`,
        check: near(t / tA + t / tB, 1) && near(tA * e, tB),
      };
    },
  },
  {
    id: "leak",
    level: 2,
    skill: "Pipe with a leak",
    make: (rng) => {
      const [p, q] = pick(rng, [[6, 8], [4, 6], [5, 6], [8, 12], [10, 15], [6, 9], [9, 12], [12, 15], [10, 12], [4, 5], [8, 10], [12, 18], [15, 20], [6, 10]] as const);
      const leak = (p * q) / (q - p);
      const L = lcm(p, q);
      return {
        prompt: `A pipe can fill a tank in ${p} hours. Because of a leak at the bottom, it takes ${q} hours to fill. In how many hours can the leak alone empty the full tank?`,
        ...opts(rng, leak, [q - p, p + q, (p * q) / (p + q), leak + 4, leak - 3, 2 * q], hours),
        solution: `Take the tank as ${num(L)} units.\nThe pipe puts in ${units(L / p)} an hour. With the leak only ${units(L / q)} an hour go in.\nThe leak takes out ${num(L / p)} − ${num(L / q)} = ${units(L / p - L / q)} an hour.\nTime to empty = ${num(L)} ÷ ${num(L / p - L / q)} = ${mix(leak)}, so the answer is ${hours(leak)}.`,
        shortcut: `Leak = ${num(p)} × ${num(q)} ÷ (${num(q)} − ${num(p)}).`,
        check: near(finish(() => 1 / p - 1 / leak), q),
      };
    },
  },
  {
    id: "pair-days",
    level: 2,
    skill: "Pairs of workers given",
    make: (rng) => {
      for (;;) {
        const L = pick(rng, [60, 120, 180]);
        const [a, b, c] = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3);
        const ab = L / (a + b);
        const bc = L / (b + c);
        const ca = L / (c + a);
        const alone = L / a;
        if (![ab, bc, ca, alone].every(Number.isInteger) || alone > 90) continue;
        const sum = a + b + c;
        return {
          prompt: `A and B together can do a job in ${ab} days, B and C in ${bc} days, and C and A in ${ca} days. In how many days can A alone do it?`,
          ...opts(rng, alone, [L / sum, L / b, L / c, (ab + ca) / 2, alone + 6, alone - 5], days),
          solution: `Take the work as ${num(L)} units. A pair's daily work: A + B = ${num(a + b)}, B + C = ${num(b + c)}, C + A = ${num(c + a)}.\nAdding all three counts each person twice, so all three do (${num(a + b)} + ${num(b + c)} + ${num(c + a)}) ÷ 2 = ${num(sum)} units a day.\nA = all three − (B + C) = ${num(sum)} − ${num(b + c)} = ${num(a)}.\nA alone: ${num(L)} ÷ ${num(a)} = ${num(alone)}, so the answer is ${days(alone)}.`,
          shortcut: `Add the three pair rates, halve, then take away the pair without A.`,
          check: near((1 / ab - 1 / bc + 1 / ca) / 2, 1 / alone),
        };
      }
    },
  },
  {
    id: "men-women",
    level: 2,
    skill: "Men and women together",
    make: (rng) => {
      for (;;) {
        const k = pick(rng, [1.5, 2, 3]);
        const m = pick(rng, [4, 6, 8, 10, 12]);
        const w = m * k;
        const d = ri(rng, 8, 40);
        const m2 = ri(rng, 2, 12);
        const w2 = ri(rng, 2, 18);
        const ans = d / (m2 / m + w2 / w);
        if (!Number.isInteger(ans) || ans < 4 || ans > 60 || ans === d) continue;
        const work = m * k * d;
        return {
          prompt: `${m} men or ${w} women can finish a job in ${d} days. In how many days can ${m2} men and ${w2} women together finish it?`,
          ...opts(rng, ans, [(d * (m + w)) / (m2 + w2), (d * m) / (m2 + w2), ans + 2, ans - 2, ans + 5, d], days),
          solution: `${num(m)} men do the same work as ${num(w)} women, so 1 man = ${num(k)} women.\n${num(m2)} men and ${num(w2)} women = ${num(m2 * k + w2)} women.\nWork = ${num(w)} × ${num(d)} = ${num(work)} woman-days.\nDays = ${num(work)} ÷ ${num(m2 * k + w2)} = ${num(ans)}, so the answer is ${days(ans)}.`,
          shortcut: `Turn everyone into one kind of worker first, then use M1 × D1 = M2 × D2.`,
          check: near(finish(() => m2 / (m * d) + w2 / (w * d)), ans),
        };
      }
    },
  },
  {
    id: "men-days-hours",
    level: 2,
    skill: "Workers, days and hours",
    make: (rng) => {
      for (;;) {
        const m1 = ri(rng, 8, 30);
        const d1 = ri(rng, 8, 30);
        const h1 = ri(rng, 6, 10);
        const m2 = ri(rng, 8, 36);
        const h2 = ri(rng, 6, 10);
        const d2 = (m1 * d1 * h1) / (m2 * h2);
        if (m1 === m2 || h1 === h2 || !Number.isInteger(d2) || d2 < 4 || d2 > 60) continue;
        return {
          prompt: `${m1} workers, working ${h1} hours a day, finish a job in ${d1} days. In how many days will ${m2} workers, working ${h2} hours a day, finish the same job?`,
          ...opts(rng, d2, [(m1 * d1) / m2, (d1 * h1) / h2, (m2 * d1 * h2) / (m1 * h1), d2 + 2, d2 - 3], days),
          solution: `Work = ${num(m1)} × ${num(d1)} × ${num(h1)} = ${num(m1 * d1 * h1)} worker-hours.\nThe new group does ${num(m2)} × ${num(h2)} = ${num(m2 * h2)} worker-hours a day.\nDays = ${num(m1 * d1 * h1)} ÷ ${num(m2 * h2)} = ${num(d2)}, so the answer is ${days(d2)}.`,
          shortcut: `M1 × D1 × H1 = M2 × D2 × H2.`,
          check: near(finish(() => (m2 * h2) / (m1 * d1 * h1)), d2),
        };
      }
    },
  },
  {
    id: "fill-and-empty",
    level: 2,
    skill: "Filling and emptying together",
    make: (rng) => {
      for (;;) {
        const a = pick(rng, [6, 8, 10, 12, 15, 20, 24]);
        const b = pick(rng, [10, 12, 15, 20, 24, 30]);
        const c = pick(rng, [8, 10, 12, 15, 20, 30, 40, 60]);
        const L = lcm(lcm(a, b), c);
        const net = L / a + L / b - L / c;
        const t = L / net;
        if (a === b || c === a || c === b || net <= 0 || !Number.isInteger(t) || t > 40) continue;
        return {
          prompt: `Two pipes can fill a tank in ${a} hours and ${b} hours. A third pipe can empty the full tank in ${c} hours. All three are opened together when the tank is empty. In how many hours will it be full?`,
          ...opts(rng, t, [(a * b) / (a + b), L / (L / a + L / b + L / c), a + b - c, t + 2, t - 1, t + 4], hours),
          solution: `Take the tank as ${num(L)} units.\nIn one hour: +${num(L / a)}, +${num(L / b)} and −${num(L / c)}.\nNet = ${num(L / a)} + ${num(L / b)} − ${num(L / c)} = ${units(net)} an hour.\nTime = ${num(L)} ÷ ${num(net)} = ${num(t)}, so the answer is ${hours(t)}.`,
          shortcut: `Add the filling pipes and subtract the emptying pipe.`,
          check: near(finish(() => 1 / a + 1 / b - 1 / c), t),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "alternate-days",
    level: 3,
    skill: "Working on alternate days",
    make: (rng) => {
      for (;;) {
        const x = pick(rng, [8, 9, 10, 12, 15, 16, 18, 20, 24, 30]);
        const y = pick(rng, [10, 12, 15, 16, 18, 20, 24, 30, 36]);
        const L = lcm(x, y);
        const p = L / x;
        const q = L / y;
        const cycles = Math.floor(L / (p + q));
        const left = L - cycles * (p + q);
        if (x === y || left === 0) continue;
        const t = 2 * cycles + (left <= p ? left / p : 1 + (left - p) / q);
        const [a, b] = sample(rng, NAMES, 2);
        const last =
          left === p
            ? `Day ${2 * cycles + 1} is ${a}'s turn and ${a} needs the whole day.`
            : left < p
            ? `Day ${2 * cycles + 1} is ${a}'s turn: ${left} ÷ ${p} = ${frac(left, p)} of a day.`
            : `Day ${2 * cycles + 1} is ${a}'s turn: ${units(p)}, so ${left - p} are left.\nThen ${b} needs ${left - p} ÷ ${q} = ${frac(left - p, q)} of a day.`;
        return {
          prompt: `${a} can do a job in ${x} days and ${b} in ${y} days. They work on alternate days, one at a time, with ${a} starting. In how many days is the job finished?`,
          ...opts(rng, t, [(x * y) / (x + y), (2 * x * y) / (x + y), 2 * cycles + 2, 2 * cycles, 2 * cycles + 1, t + 1], days),
          solution: `Take the work as ${num(L)} units: ${a} does ${num(p)} a day and ${b} does ${num(q)} a day.\nTwo days together give ${num(p)} + ${num(q)} = ${num(p + q)} units.\n${num(cycles)} such pairs take ${num(2 * cycles)} days and do ${num(cycles * (p + q))} units, leaving ${num(left)}.\n${last}\nTotal time: ${days(t)}.`,
          shortcut: `Count in blocks of 2 days, then finish the leftover turn by turn.`,
          check: near(finish((day) => (day % 2 === 0 ? 1 / x : 1 / y)), t),
        };
      }
    },
  },
  {
    id: "leaves-before-end",
    level: 3,
    skill: "Leaving before the job ends",
    make: (rng) => {
      for (;;) {
        const x = pick(rng, [12, 15, 18, 20, 24, 30, 36, 40]);
        const y = pick(rng, [15, 18, 20, 24, 30, 36, 40, 45, 60]);
        const k = ri(rng, 2, 10);
        // x is the one who leaves k days before the end.
        const L = lcm(x, y);
        const p = L / x;
        const q = L / y;
        const t = (L + k * p) / (p + q);
        if (x === y || !Number.isInteger(t) || t <= k + 1) continue;
        const [a, b] = sample(rng, NAMES, 2);
        return {
          prompt: `${a} can do a job in ${x} days and ${b} in ${y} days. They start together, but ${a} leaves ${k} days before the job is finished. In how many days is the job finished?`,
          ...opts(rng, t, [L / (p + q), (L - k * q) / (p + q) + k, t - k, t + k, t + 2], days),
          solution: `Take the work as ${num(L)} units: ${a} does ${num(p)} a day and ${b} does ${num(q)} a day.\n${b} works alone for the last ${num(k)} days, so if ${a} had stayed, the pair would have done ${num(k)} × ${num(p)} = ${num(k * p)} extra units.\nTime = (${num(L)} + ${num(k * p)}) ÷ ${num(p + q)} = ${num(t)}, so the answer is ${days(t)}.`,
          shortcut: `Add the missing worker's share to the total, then divide by the joint rate.`,
          check: near(finish((day) => (day < t - k ? 1 / x + 1 / y : 1 / y)), t),
        };
      }
    },
  },
  {
    id: "timed-pipes",
    level: 3,
    skill: "Pipes opened at different times",
    make: (rng) => {
      for (;;) {
        const a = pick(rng, [6, 8, 10, 12, 15]);
        const b = pick(rng, [8, 10, 12, 15, 20]);
        const c = pick(rng, [12, 15, 20, 24, 30]);
        if (a === b || b === c || a === c) continue;
        const start = pick(rng, [6, 7, 8, 9]) * 60;
        const L = lcm(lcm(a, b), c);
        const [p, q, r] = [L / a, L / b, L / c];
        // A from the start, B after 1 hour, the outlet C after 2 hours.
        const atTwo = 2 * p + q;
        const net = p + q - r;
        if (atTwo >= L || net <= 0) continue;
        const after = ((L - atTwo) * 60) / net;
        if (!Number.isInteger(after) || after < 30) continue;
        const end = start + 120 + after;
        if (end >= 24 * 60) continue; // full on the same day
        const noOutlet = start + 120 + ((L - atTwo) * 60) / (p + q);
        return {
          prompt: `Pipe A can fill a tank in ${a} hours and pipe B in ${b} hours. Pipe C can empty the full tank in ${c} hours. The tank is empty. A is opened at ${clock(start)}, B at ${clock(start + 60)} and C at ${clock(start + 120)}. At what time will the tank be full?`,
          ...opts(rng, end, [Math.round(noOutlet), end - 120, end + 60, end - 60, start + Math.round((L * 60) / net), end + 30], clock),
          solution: `Take the tank as ${num(L)} units: A = +${num(p)}, B = +${num(q)}, C = −${units(r)} an hour.\nBy ${clock(start + 120)}: A has run 2 hours and B 1 hour, giving 2 × ${num(p)} + ${num(q)} = ${num(atTwo)} units.\nLeft = ${num(L)} − ${num(atTwo)} = ${num(L - atTwo)} units. Net rate = ${num(p)} + ${num(q)} − ${num(r)} = ${units(net)} an hour.\nMore time in minutes = ${num(L - atTwo)} × 60 ÷ ${num(net)} = ${num(after)}.\nSo the tank is full at ${clock(end)}.`,
          shortcut: `First count what is in the tank when the last pipe opens, then use the net rate.`,
          check: near(start + finish((min) => (1 / a + (min >= 60 ? 1 / b : 0) - (min >= 120 ? 1 / c : 0)) / 60), end),
        };
      }
    },
  },
  {
    id: "extra-workers",
    level: 3,
    skill: "Extra workers to finish on time",
    make: (rng) => {
      for (;;) {
        const M = 5 * ri(rng, 4, 30);
        const D = 5 * ri(rng, 6, 20);
        const d = 5 * ri(rng, 2, 12);
        const [fn, fd] = pick(rng, [[1, 4], [1, 3], [1, 5], [2, 5], [1, 2], [3, 8], [2, 7]] as const);
        if (d >= D) continue;
        const need = (M * d * (fd - fn)) / (fn * (D - d));
        const extra = need - M;
        if (!Number.isInteger(need) || extra < 5 || extra > 2 * M) continue;
        // Count the days left after hiring: one worker's daily share is fraction / (M × d).
        const share = fn / fd / (M * d);
        return {
          prompt: `A contractor has to finish a job in ${D} days and puts ${M} workers on it. After ${d} days only ${fn}/${fd} of the work is done. How many more workers are needed to finish on time?`,
          ...opts(rng, extra, [need, (M * d) / (D - d), extra + 5, extra - 5, (M * (D - d)) / d, extra + 10], unit("workers")),
          solution: `${num(M)} workers in ${num(d)} days did ${num(M * d)} worker-days, which is ${num(fn)}/${num(fd)} of the job.\nWork left = ${frac(fd - fn, fd)} of the job = ${num(M * d)} × ${num(fd - fn)}${fn === 1 ? "" : ` ÷ ${num(fn)}`} = ${num((M * d * (fd - fn)) / fn)} worker-days.\nDays left = ${num(D)} − ${num(d)} = ${num(D - d)}, so workers needed = ${num((M * d * (fd - fn)) / fn)} ÷ ${num(D - d)} = ${num(need)}.\nExtra = ${num(need)} − ${num(M)} = ${num(extra)}, so the answer is ${num(extra)} workers.`,
          shortcut: `Find the total workers needed for the rest, then subtract the ${num(M)} already there.`,
          check: near(fn / fd + (M + extra) * (D - d) * share, 1),
        };
      }
    },
  },
  {
    id: "helper-wage",
    level: 3,
    skill: "Wages with a helper",
    make: (rng) => {
      for (;;) {
        const x = pick(rng, [6, 8, 10, 12, 15, 16, 18, 20]);
        const y = pick(rng, [8, 10, 12, 15, 16, 18, 20, 24]);
        const t = ri(rng, 2, 8);
        const L = lcm(x, y);
        const helper = L - t * (L / x + L / y);
        if (x === y || helper <= 0) continue;
        const W = t * pick(rng, [1500, 1800, 2000, 2400, 2700, 3000]);
        const share = (W * helper) / L;
        if (!Number.isInteger(share) || share / t < 400 || share > W / 2) continue;
        const [a, b, c] = sample(rng, NAMES, 3);
        return {
          prompt: `${a} can do a job alone in ${x} days and ${b} in ${y} days. With the help of ${c}, they finish it in ${t} days and are paid ${rs(W)} in all. What is ${c}'s share?`,
          ...opts(rng, share, [W / 3, (W * t) / x, (W * t) / y, share + 500, share - 500, share * 2], rs),
          solution: `In ${num(t)} days ${a} does ${frac(t, x)} of the job and ${b} does ${frac(t, y)}.\n${c} does the rest: 1 − ${frac(t, x)} − ${frac(t, y)} = ${frac(helper, L)}.\nMoney goes by work done: ${c}'s share = ${frac(helper, L)} × ${num(W)} = ${rs(share)}.`,
          shortcut: `Find the fraction left after ${a} and ${b}; that same fraction of the money is ${c}'s.`,
          check: near((W * t) / x + (W * t) / y + share, W),
        };
      }
    },
  },
  {
    id: "leak-capacity",
    level: 3,
    skill: "Tank capacity from a leak",
    make: (rng) => {
      for (;;) {
        const L = pick(rng, [4, 5, 6, 8, 9, 10, 12]);
        const E = pick(rng, [6, 8, 10, 12, 15, 18, 20, 24, 30]);
        const r = pick(rng, [3, 4, 5, 6, 8, 10, 12, 15]);
        if (E <= L) continue;
        const cap = (r * 60 * L * E) / (E - L);
        if (!Number.isInteger(cap) || cap > 30000) continue;
        return {
          prompt: `A leak can empty a full tank in ${L} hours. An inlet pipe that lets in ${r} litres a minute is opened while the tank is full and leaking. The tank now becomes empty in ${E} hours. What is the capacity of the tank?`,
          ...opts(rng, cap, [(r * 60 * L * E) / (E + L), r * 60 * E, r * 60 * L, r * 60 * (E - L), (L * E) / (E - L) * r], unit("litres")),
          solution: `In one hour the leak empties 1/${num(L)} of the tank, but with the inlet open only 1/${num(E)}.\nSo the inlet fills 1/${num(L)} − 1/${num(E)} = ${frac(E - L, L * E)} of the tank in an hour.\nThe inlet brings ${num(r)} × 60 = ${num(r * 60)} litres an hour.\nCapacity = ${num(r * 60)} ÷ (${frac(E - L, L * E)}) = ${num(cap)}, so the answer is ${num(cap)} litres.`,
          shortcut: `Change litres a minute into litres an hour before you start.`,
          check: near(finish(() => (cap / L - r * 60) / cap), E),
        };
      }
    },
  },
  {
    id: "mixed-teams",
    level: 3,
    skill: "Two mixed teams, find a third",
    make: (rng) => {
      for (;;) {
        const [u, v] = pick(rng, [[2, 1], [3, 2], [3, 1], [4, 3], [5, 3]] as const);
        const teams = [0, 1, 2].map(() => [ri(rng, 2, 9), ri(rng, 2, 9)] as const);
        const rate = teams.map(([m, w]) => m * u + w * v);
        const [[m1, w1], [m2, w2], [m3, w3]] = teams;
        const det = m1 * w2 - m2 * w1;
        if (det === 0 || new Set(rate).size < 3) continue;
        const work = lcm(rate[0], rate[1]) * pick(rng, [1, 2]);
        const [d1, d2, d3] = rate.map((x) => work / x);
        if (!Number.isInteger(d3) || [d1, d2, d3].some((d) => d < 4 || d > 60)) continue;
        // Solve for one man's and one woman's daily share again from the two given teams.
        const man = (w2 / d1 - w1 / d2) / det;
        const woman = (m1 / d2 - m2 / d1) / det;
        return {
          prompt: `${m1} men and ${w1} women can finish a job in ${d1} days. ${m2} men and ${w2} women can finish it in ${d2} days. In how many days can ${m3} men and ${w3} women finish it?`,
          ...opts(rng, d3, [((m1 + w1) * d1) / (m3 + w3), ((m2 + w2) * d2) / (m3 + w3), d3 + 2, d3 - 2, d3 + 5, (d1 + d2) / 2], days),
          solution: `Both teams do the same work: ${num(d1)} × (${num(m1)}M + ${num(w1)}W) = ${num(d2)} × (${num(m2)}M + ${num(w2)}W).\nSo ${Math.abs(d1 * m1 - d2 * m2)}M = ${Math.abs(d2 * w2 - d1 * w1)}W, which means M : W = ${num(u)} : ${num(v)}.\nSo take a man = ${units(u)} and a woman = ${units(v)} a day.\nWork = ${num(d1)} × (${num(m1)} × ${num(u)} + ${num(w1)} × ${num(v)}) = ${num(work)} units.\nThe new team does ${num(m3)} × ${num(u)} + ${num(w3)} × ${num(v)} = ${num(rate[2])} units a day.\nDays = ${num(work)} ÷ ${num(rate[2])} = ${num(d3)}, so the answer is ${days(d3)}.`,
          shortcut: `Equate the two total works first to get the man : woman ratio.`,
          check: near(d3 * (m3 * man + w3 * woman), 1),
        };
      }
    },
  },
  {
    id: "close-pipe",
    level: 3,
    skill: "When to close a pipe",
    make: (rng) => {
      for (;;) {
        const a = pick(rng, [20, 24, 30, 36, 40, 45, 48, 60]);
        const b = pick(rng, [24, 30, 36, 40, 45, 48, 60, 72, 90]);
        const T = ri(rng, 12, 40);
        const k = b * (1 - T / a);
        if (a === b || !near(k, Math.round(k)) || k < 4 || k >= T - 1) continue;
        const x = Math.round(k);
        return {
          prompt: `Pipe A can fill a tank in ${a} minutes and pipe B in ${b} minutes. Both are opened together. After how many minutes should B be closed so that the tank is full in exactly ${T} minutes?`,
          ...opts(rng, x, [T - x, (b * T) / a, x + 3, x - 3, x + 6, (a * b) / (a + b)], mins),
          solution: `A runs for the whole ${num(T)} minutes and fills ${frac(T, a)} of the tank.\nB must fill the rest: 1 − ${frac(T, a)} = ${frac(a - T, a)}.\nB fills the full tank in ${num(b)} minutes, so it needs ${frac(a - T, a)} × ${num(b)} = ${num(x)} minutes.\nB should be closed after ${mins(x)}.`,
          shortcut: `Only B's time is unknown: B's minutes = (1 − T/A) × B.`,
          check: near(finish((min) => 1 / a + (min < x ? 1 / b : 0)), T),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/time-work" bank={bank} />;
}
