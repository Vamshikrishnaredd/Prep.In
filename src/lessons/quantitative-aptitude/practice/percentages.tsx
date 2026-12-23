"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { near, num, opts, pct, pick, ri, rs, sample, unit, type Template } from "@/lib/practice";

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "sum-of-parts",
    level: 1,
    skill: "Percent of a number",
    make: (rng) => {
      const [p, q] = sample(rng, [10, 15, 20, 25, 30, 40, 60, 75], 2);
      const a = 40 * ri(rng, 3, 15);
      const b = 40 * ri(rng, 3, 15);
      const x = (p * a) / 100;
      const y = (q * b) / 100;
      return {
        prompt: `What is ${p}% of ${a} plus ${q}% of ${b}?`,
        ...opts(rng, x + y, [(p * b) / 100 + (q * a) / 100, ((p + q) * (a + b)) / 200, x + y + 10, x + y - 10]),
        solution: `${p}% of ${a} = ${num(x)}.\n${q}% of ${b} = ${num(y)}.\nTotal = ${num(x)} + ${num(y)} = ${num(x + y)}.`,
        shortcut: `Build from 10%: 10% of ${a} is ${num(a / 10)}, so ${p}% is ${num(p / 10)} times that.`,
        check: near((x / a) * 100, p) && near((y / b) * 100, q),
      };
    },
  },
  {
    id: "what-percent",
    level: 1,
    skill: "One number as a percent of another",
    make: (rng) => {
      const p = pick(rng, [5, 12, 15, 24, 35, 36, 45, 48, 55, 65, 72, 85]);
      const y = 100 * ri(rng, 2, 12);
      const x = (p * y) / 100;
      return {
        prompt: `${num(x)} is what percent of ${num(y)}?`,
        ...opts(rng, p, [100 - p, p + 5, p - 5, p / 10], pct),
        solution: `Divide by the number after "of", then multiply by 100.\n${num(x)} ÷ ${num(y)} × 100 = ${p}%.`,
        shortcut: `1% of ${num(y)} is ${num(y / 100)}. ${num(x)} ÷ ${num(y / 100)} = ${p}, so it is ${p}%.`,
        check: near(y * (p / 100), x),
      };
    },
  },
  {
    id: "find-whole",
    level: 1,
    skill: "Finding the whole number",
    make: (rng) => {
      const p = pick(rng, [8, 15, 20, 35, 40, 45, 60, 65, 80]);
      const n = 20 * ri(rng, 6, 45);
      const v = (p * n) / 100;
      return {
        prompt: `${p}% of a number is ${num(v)}. What is the number?`,
        ...opts(rng, n, [(v * p) / 100, v + p, n + 20, n - 20, n + 40]),
        solution: `${p}% is ${num(v)}, so 1% is ${num(v)} ÷ ${p} = ${num(v / p)}.\n100% is ${num(v / p)} × 100 = ${num(n)}.`,
        shortcut: `Number = ${num(v)} × 100/${p} = ${num(n)}.`,
        check: near((n * p) / 100, v),
      };
    },
  },
  {
    id: "marks-percent",
    level: 1,
    skill: "Marks as a percentage",
    make: (rng) => {
      const name = pick(rng, ["Kavya", "Ravi", "Sneha", "Imran", "Divya", "Arjun"]);
      const T = pick(rng, [150, 200, 250, 300, 400, 500, 600]);
      const p = pick(rng, [52, 58, 62, 64, 66, 68, 72, 74, 78, 82, 84, 86, 92]);
      const m = (T * p) / 100;
      const lost = T - m;
      return {
        prompt: `${name} lost ${num(lost)} marks in an exam of ${T} marks. What percentage did ${name} score?`,
        ...opts(rng, p, [100 - p, p + 2, p - 4, p + 6], pct),
        solution: `Marks scored = ${T} − ${num(lost)} = ${num(m)}.\nPercentage = ${num(m)} ÷ ${T} × 100 = ${p}%.`,
        shortcut: `Marks lost = ${num(lost)} ÷ ${T} = ${100 - p}%. So the score is 100% − ${100 - p}% = ${p}%.`,
        check: near(T - (p / 100) * T, lost),
      };
    },
  },
  {
    id: "raise",
    level: 1,
    skill: "Salary after a raise",
    make: (rng) => {
      const p = pick(rng, [5, 8, 10, 12, 15, 20, 25]);
      const old = 1000 * ri(rng, 12, 48);
      const nw = (old * (100 + p)) / 100;
      return {
        prompt: `A clerk earns ${rs(old)} a month. The salary is raised by ${p}%. What is the new salary?`,
        ...opts(rng, nw, [old + p * 10, (old * (100 - p)) / 100, nw + 500, nw + 1000, nw - 500], rs),
        solution: `Raise = ${p}% of ${rs(old)} = ${rs(nw - old)}.\nNew salary = ${rs(old)} + ${rs(nw - old)} = ${rs(nw)}.`,
        shortcut: `Multiply once: ${num(old)} × ${num(1 + p / 100)} = ${num(nw)}.`,
        check: near(((nw - old) / old) * 100, p),
      };
    },
  },
  {
    id: "budget",
    level: 1,
    skill: "What is left after spending",
    make: (rng) => {
      const [a, b] = sample(rng, [10, 15, 20, 25, 30, 35], 2);
      const inc = 2000 * ri(rng, 6, 30);
      const left = (inc * (100 - a - b)) / 100;
      return {
        prompt: `From a monthly income of ${rs(inc)}, a family spends ${a}% on rent and ${b}% on food. How much is left?`,
        ...opts(rng, left, [(inc * (a + b)) / 100, (inc * (100 - a)) / 100, (inc * (100 - b)) / 100, left + 1000], rs),
        solution: `Spent = ${a}% + ${b}% = ${a + b}%. Left = 100% − ${a + b}% = ${100 - a - b}%.\n${100 - a - b}% of ${rs(inc)} = ${rs(left)}.`,
        shortcut: `Both percentages are of the same income, so add them first and do one multiplication.`,
        check: near(inc - (inc * a) / 100 - (inc * b) / 100, left),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "two-candidates",
    level: 2,
    skill: "Election: winning margin",
    make: (rng) => {
      const w = pick(rng, [52, 54, 55, 56, 58, 60, 62, 64, 65]);
      const total = 500 * ri(rng, 8, 60);
      const margin = ((2 * w - 100) * total) / 100;
      return {
        prompt: `In an election between two candidates, the winner got ${w}% of the votes and won by ${num(margin)} votes. All votes were valid. How many votes were cast?`,
        ...opts(rng, total, [(margin * 100) / w, (margin * 100) / (100 - w), total + 1000, total - 500, total * 2]),
        solution: `Loser's share = 100% − ${w}% = ${100 - w}%.\nMargin = ${w}% − ${100 - w}% = ${2 * w - 100}% of the votes = ${num(margin)}.\nTotal = ${num(margin)} × 100 ÷ ${2 * w - 100} = ${num(total)}.`,
        shortcut: `Margin % = 2 × ${w} − 100 = ${2 * w - 100}%.`,
        check: near((w / 100) * total - ((100 - w) / 100) * total, margin),
      };
    },
  },
  {
    id: "two-students",
    level: 2,
    skill: "Pass marks from two students",
    make: (rng) => {
      const T = 50 * ri(rng, 6, 16);
      const a = pick(rng, [20, 24, 26, 28, 30]);
      const b = a + pick(rng, [8, 10, 12, 14, 16]);
      const A = (a * T) / 100;
      const B = (b * T) / 100;
      const pass = A + ri(rng, 2, B - A - 2);
      const short = pass - A;
      const over = B - pass;
      return {
        prompt: `A candidate scoring ${a}% fails by ${short} marks. Another candidate scoring ${b}% gets ${over} marks more than the pass mark. What are the maximum marks?`,
        ...opts(rng, T, [((short + over) * 100) / b, (Math.abs(over - short) * 100) / (b - a), T + 50, T - 50, T + 100]),
        solution: `The gap between the two is ${b}% − ${a}% = ${b - a}% of the total.\nIn marks the gap is ${short} + ${over} = ${short + over}.\nTotal = ${short + over} × 100 ÷ ${b - a} = ${num(T)}.`,
        shortcut: `One is below the pass mark and the other above it, so add the two gaps: total = (short + extra) × 100 ÷ (difference in %).`,
        check: near((a * T) / 100 + short, (b * T) / 100 - over),
      };
    },
  },
  {
    id: "cut-use",
    level: 2,
    skill: "Price up, spending unchanged",
    make: (rng) => {
      const [p, cut] = pick(rng, [[25, 20], [100, 50], [60, 37.5], [150, 60], [300, 75], [56.25, 36]] as const);
      const item = pick(rng, ["sugar", "petrol", "rice", "cooking oil", "tea"]);
      return {
        prompt: `The price of ${item} rises by ${num(p)}%. By what percent must a family cut its use so that its spending on ${item} does not change?`,
        // A cut of 100% or more is not a sensible option, so big rises get their own wrong values.
        ...opts(rng, cut, p < 100 ? [p, 100 - cut, (cut + p) / 2, cut / 2, cut + 5] : [100 - cut, cut / 2, cut + 5, cut - 5, cut + 10, p / 4], pct),
        solution: `Let the old price be ₹100 for 1 unit. The new price is ₹${num(100 + p)}.\nFor the same ₹100 the family can buy 100 ÷ ${num(100 + p)} of a unit.\nCut = ${num(p)} ÷ ${num(100 + p)} × 100 = ${pct(cut)}.`,
        shortcut: `Cut % = rise ÷ (100 + rise) × 100.`,
        check: near((1 + p / 100) * (1 - cut / 100), 1, 1e-4),
      };
    },
  },
  {
    id: "equal-percents",
    level: 2,
    skill: "x% of A equals y% of B",
    make: (rng) => {
      const [x, y] = pick(rng, [[30, 45], [20, 25], [40, 60], [15, 24], [35, 50], [12, 20], [24, 36], [18, 30], [45, 60], [28, 40], [36, 60], [25, 40]] as const);
      const k = 20 * ri(rng, 2, 12);
      // A : B = y : x
      const g = (n: number, m: number): number => (m ? g(m, n % m) : n);
      const d = g(x, y);
      const A = (y / d) * k;
      const B = (x / d) * k;
      return {
        prompt: `${x}% of A is equal to ${y}% of B. If A is ${num(A)}, what is B?`,
        ...opts(rng, B, [(A * y) / x, A - (y - x), (A * x) / 100, B + k, B - 10]),
        solution: `${x}% of A = ${x} × ${num(A)} ÷ 100 = ${num((x * A) / 100)}.\nSo ${y}% of B = ${num((x * A) / 100)}, and B = ${num((x * A) / 100)} × 100 ÷ ${y} = ${num(B)}.`,
        shortcut: `B = A × ${x}/${y}. The bigger percent goes with the smaller number, so B must be less than A.`,
        check: near((x * A) / 100, (y * B) / 100),
      };
    },
  },
  {
    id: "savings-change",
    level: 2,
    skill: "Income and expenses both rise",
    make: (rng) => {
      for (;;) {
        const e = pick(rng, [60, 70, 75, 80]);
        const i = pick(rng, [10, 15, 20, 25, 30]);
        const x = pick(rng, [5, 10, 15, 20]);
        const newSave = 100 + i - (e * (100 + x)) / 100;
        const up = ((newSave - (100 - e)) / (100 - e)) * 100;
        if (up <= 0 || !near(up * 2, Math.round(up * 2)) || x >= i) continue;
        return {
          prompt: `Ramesh spends ${e}% of his income and saves the rest. His income rises by ${i}% and his spending rises by ${x}%. By what percent do his savings rise?`,
          ...opts(rng, up, [i - x, i + x, newSave - (100 - e), up + 10, up + 5, up - 5], pct),
          solution: `Let the income be 100. Spending ${e}, savings ${100 - e}.\nNew income ${100 + i}, new spending ${num((e * (100 + x)) / 100)}, new savings ${num(newSave)}.\nRise = ${num(newSave - 100 + e)} ÷ ${100 - e} × 100 = ${pct(up)}.`,
          shortcut: `Take income as 100 and write one line for "before" and one for "after". Divide by the OLD savings.`,
          check: near(((100 - e) * (100 + up)) / 100 + (e * (100 + x)) / 100, 100 + i),
        };
      }
    },
  },
  {
    id: "more-for-same-money",
    level: 2,
    skill: "Price cut gives extra kg",
    make: (rng) => {
      // The price and percent pairs keep the original price and the money whole.
      const [p, nw] = pick(rng, [[10, 36], [10, 45], [10, 54], [10, 72], [20, 32], [20, 40], [20, 48], [20, 60], [25, 30], [25, 36], [25, 45], [25, 60], [40, 30], [40, 48], [40, 36]] as const);
      const kg = ri(rng, 2, 6);
      // The saving p% of M buys kg at the new price.
      const M = (nw * kg * 100) / p;
      const old = (nw * 100) / (100 - p);
      return {
        prompt: `A ${p}% cut in the price of apples lets a customer buy ${kg} kg more for ${rs(M)}. What is the reduced price per kg?`,
        ...opts(rng, nw, [old, nw * (1 - p / 100), nw + 6, nw - 4, nw + 12], (n) => `${rs(n)}`),
        solution: `The cut saves ${p}% of ${rs(M)} = ${rs((M * p) / 100)}.\nThat saving buys the extra ${kg} kg at the reduced price.\nReduced price = ${num((M * p) / 100)} ÷ ${kg} = ${rs(nw)} per kg.`,
        shortcut: `Reduced price = (cut % of the money) ÷ (extra kg). For the original price, divide by ${num(1 - p / 100)}.`,
        check: near(M / nw - M / old, kg),
      };
    },
  },
  {
    id: "years-ago",
    level: 2,
    skill: "Population two years ago",
    make: (rng) => {
      const r = pick(rng, [5, 10, 20, 25]);
      const base = 400 * ri(rng, 10, 60);
      const nowP = (base * (100 + r) ** 2) / 10000;
      const simple = nowP / (1 + (2 * r) / 100);
      return {
        prompt: `The population of a town grows by ${r}% every year. It is ${num(nowP)} now. What was it 2 years ago?`,
        ...opts(rng, base, [Math.round(simple), Math.round((nowP * (100 - r) ** 2) / 10000), Math.round((nowP * (100 - 2 * r)) / 100), base + 400]),
        solution: `Each year multiplies the population by ${num(1 + r / 100)}.\nSo going back 2 years means dividing twice: ${num(nowP)} ÷ (${num(1 + r / 100)} × ${num(1 + r / 100)}) = ${num(base)}.`,
        shortcut: `Do not subtract ${r}% twice: the ${r}% was of the smaller, older number. Check by going forward from the options.`,
        check: near(base * (1 + r / 100) * (1 + r / 100), nowP),
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "invalid-votes",
    level: 3,
    skill: "Election with absent and invalid votes",
    make: (rng) => {
      const absent = pick(rng, [10, 15, 20, 25]);
      const invalid = pick(rng, [5, 10, 20]);
      const w = pick(rng, [52, 55, 60, 65]);
      const total = 10000 * ri(rng, 2, 12);
      const cast = (total * (100 - absent)) / 100;
      const valid = (cast * (100 - invalid)) / 100;
      const margin = (valid * (2 * w - 100)) / 100;
      return {
        prompt: `In an election with two candidates, ${absent}% of the voters on the list did not vote and ${invalid}% of the votes cast were invalid. The winner got ${w}% of the valid votes and won by ${num(margin)} votes. How many voters were on the list?`,
        ...opts(rng, total, [Math.round((margin * 100) / (2 * w - 100)), Math.round(cast), total + 10000, Math.round((margin * 10000) / ((2 * w - 100) * (100 - absent - invalid))), total + 5000]),
        solution: `Margin = ${w}% − ${100 - w}% = ${2 * w - 100}% of the valid votes, so valid votes = ${num(margin)} × 100 ÷ ${2 * w - 100} = ${num(valid)}.\nValid votes are ${100 - invalid}% of the votes cast, so votes cast = ${num(valid)} × 100 ÷ ${100 - invalid} = ${num(cast)}.\nVotes cast are ${100 - absent}% of the list, so the list = ${num(cast)} × 100 ÷ ${100 - absent} = ${num(total)}.`,
        shortcut: `One line: list × ${num(1 - absent / 100)} × ${num(1 - invalid / 100)} × ${num((2 * w - 100) / 100)} = ${num(margin)}.`,
        check: near(total * (1 - absent / 100) * (1 - invalid / 100) * ((2 * w - 100) / 100), margin),
      };
    },
  },
  {
    id: "failed-both",
    level: 3,
    skill: "Failed in one or both subjects",
    make: (rng) => {
      const both = pick(rng, [10, 12, 15, 18, 20]);
      const a = both + pick(rng, [5, 10, 13, 15, 20]);
      const b = both + pick(rng, [5, 8, 10, 12, 17]);
      const passed = 100 - (a + b - both);
      const total = 100 * ri(rng, 3, 20);
      const n = (passed * total) / 100;
      return {
        prompt: `In an exam, ${a}% of the candidates failed in Maths, ${b}% failed in English and ${both}% failed in both. If ${num(n)} candidates passed in both subjects, how many took the exam?`,
        ...opts(rng, total, [Math.round((n * 100) / Math.max(1, 100 - a - b)), Math.round((n * 100) / (100 - both)), total + 100, total - 100, total + 200]),
        solution: `Failed in at least one = ${a} + ${b} − ${both} = ${a + b - both}%.\nPassed in both = 100 − ${a + b - both} = ${passed}%.\n${passed}% of the candidates = ${num(n)}, so total = ${num(n)} × 100 ÷ ${passed} = ${num(total)}.`,
        shortcut: `Those who failed in both are counted twice in ${a}% + ${b}%, so subtract them once.`,
        check: near(total - (total * (a - both)) / 100 - (total * (b - both)) / 100 - (total * both) / 100, n),
      };
    },
  },
  {
    id: "fresh-dry",
    level: 3,
    skill: "Fresh and dry fruit",
    make: (rng) => {
      for (;;) {
        const wf = pick(rng, [60, 68, 70, 75, 80, 84, 85, 90]);
        const wd = pick(rng, [4, 10, 16, 20, 25, 40]);
        const fresh = 10 * ri(rng, 2, 40);
        const dry = (fresh * (100 - wf)) / (100 - wd);
        if (!Number.isInteger(dry)) continue;
        return {
          prompt: `Fresh grapes contain ${wf}% water by weight and dried grapes contain ${wd}% water. What weight of dried grapes can be made from ${fresh} kg of fresh grapes?`,
          ...opts(rng, dry, [(fresh * (100 - wf)) / 100, (fresh * (wf - wd)) / 100, (fresh * wd) / 100, dry + 2, dry + 5], unit("kg")),
          solution: `The solid part does not change: only water leaves.\nSolid in the fresh grapes = ${100 - wf}% of ${fresh} = ${num((fresh * (100 - wf)) / 100)} kg.\nIn the dried grapes this solid is ${100 - wd}% of the weight.\nWeight = ${num((fresh * (100 - wf)) / 100)} × 100 ÷ ${100 - wd} = ${num(dry)} kg.`,
          shortcut: `Fresh weight × fresh solid % = dry weight × dry solid %.`,
          check: near((fresh * (100 - wf)) / 100, (dry * (100 - wd)) / 100),
        };
      }
    },
  },
  {
    id: "remaining-chain",
    level: 3,
    skill: "Percent of the remaining, again and again",
    make: (rng) => {
      const [a, b, c] = [pick(rng, [10, 20, 25, 30]), pick(rng, [10, 20, 25, 40]), pick(rng, [10, 20, 25, 50])];
      const inc = 4000 * ri(rng, 5, 25);
      const left = (inc * (100 - a) * (100 - b) * (100 - c)) / 1e6;
      const inOne = (left * 100) / Math.max(5, 100 - a - b - c);
      return {
        prompt: `Meena spends ${a}% of her salary on rent, ${b}% of the remaining on food and ${c}% of what is then left on travel. She saves the last ${rs(left)}. What is her salary?`,
        ...opts(rng, inc, [Math.round(inOne), inc + 4000, inc - 4000, inc + 8000], rs),
        solution: `After rent she has ${100 - a}% of the salary. After food she has ${100 - b}% of that. After travel she has ${100 - c}% of that.\nSo salary × ${num(1 - a / 100)} × ${num(1 - b / 100)} × ${num(1 - c / 100)} = ${rs(left)}.\nGoing back one step at a time: ${num(left)} ÷ ${num(1 - c / 100)} = ${num(left / (1 - c / 100))}, ÷ ${num(1 - b / 100)} = ${num(left / (1 - c / 100) / (1 - b / 100))}, ÷ ${num(1 - a / 100)} = ${rs(inc)}.`,
        shortcut: `"Of the remaining" means multiply, never add. ${a}% + ${b}% + ${c}% would be wrong here.`,
        check: (() => {
          let x = inc;
          x -= (x * a) / 100;
          x -= (x * b) / 100;
          x -= (x * c) / 100;
          return near(x, left);
        })(),
      };
    },
  },
  {
    id: "wrong-fraction",
    level: 3,
    skill: "Percentage error",
    make: (rng) => {
      const [a, b] = pick(rng, [[3, 5], [4, 5], [2, 5], [7, 10], [9, 10], [3, 10], [3, 4]] as const);
      const err = (1 - (a * a) / (b * b)) * 100;
      const who = pick(rng, ["A student", "A clerk", "An accountant"]);
      return {
        prompt: `${who} multiplied a number by ${a}/${b} instead of ${b}/${a}. What is the percentage error in the result?`,
        ...opts(rng, err, [100 - err, ((b - a) / b) * 100, ((b * b) / (a * a) - 1) * 100, err + 10, err - 10], pct),
        solution: `Take a number that divides easily: ${a * b}.\nCorrect result = ${a * b} × ${b}/${a} = ${b * b}. Wrong result = ${a * b} × ${a}/${b} = ${a * a}.\nError = ${b * b} − ${a * a} = ${b * b - a * a}.\nPercentage error = ${b * b - a * a} ÷ ${b * b} × 100 = ${pct(err)}.`,
        shortcut: `Error = (1 − ${a}²/${b}²) × 100. The base is the CORRECT result.`,
        check: near(100 * (b / a) * (1 - err / 100), 100 * (a / b)),
      };
    },
  },
  {
    id: "commission",
    level: 3,
    skill: "Commission at two rates",
    make: (rng) => {
      const c = pick(rng, [4, 5, 6]);
      const d = c + pick(rng, [1, 2, 3]);
      const L = pick(rng, [10000, 15000, 20000]);
      const S = L + 1000 * ri(rng, 5, 40);
      const com = (c * L) / 100 + (d * (S - L)) / 100;
      const remit = S - com;
      return {
        prompt: `An agent earns ${c}% commission on sales up to ${rs(L)} and ${d}% on sales above ${rs(L)}. After keeping the commission, the agent sends ${rs(remit)} to the company. What were the total sales?`,
        ...opts(rng, S, [Math.round((remit * 100) / (100 - c)), Math.round((remit * 100) / (100 - d)), S + 1000, S - 1000, S + 2000], rs),
        solution: `From the first ${rs(L)} the company gets ${100 - c}% = ${rs((L * (100 - c)) / 100)}.\nThe rest of the money sent, ${num(remit)} − ${num((L * (100 - c)) / 100)} = ${rs(remit - (L * (100 - c)) / 100)}, is ${100 - d}% of the sales above ${rs(L)}.\nThose sales = ${num(remit - (L * (100 - c)) / 100)} × 100 ÷ ${100 - d} = ${rs(S - L)}.\nTotal = ${num(L)} + ${num(S - L)} = ${rs(S)}.`,
        shortcut: `Work with what the company receives, slab by slab, instead of what the agent keeps.`,
        check: near(S - com, remit) && near((L * (100 - c)) / 100 + ((S - L) * (100 - d)) / 100, remit),
      };
    },
  },
  {
    id: "area-change",
    level: 3,
    skill: "Sides change, area changes",
    make: (rng) => {
      const a = pick(rng, [10, 20, 25, 30, 40, 50]);
      const b = pick(rng, [10, 15, 20, 25, 30, 40]);
      const net = a - b - (a * b) / 100;
      if (Math.abs(net) < 1e-9) return cancelOut(rng, a);
      const area = 200 * ri(rng, 2, 20);
      const diff = (Math.abs(net) * area) / 100;
      return {
        prompt: `The length of a rectangular field is increased by ${a}% and its breadth is reduced by ${b}%. The area ${net > 0 ? "grows" : "falls"} by ${num(diff)} m². What was the original area?`,
        ...opts(rng, area, [a !== b ? Math.round((diff * 100) / Math.abs(a - b)) : area * 2, area + 200, area - 100, area + 400], unit("m²")),
        solution: `Net change = ${a} − ${b} − ${a} × ${b}/100 = ${pct(net)}.\nSo ${pct(Math.abs(net))} of the original area is ${num(diff)} m².\nOriginal area = ${num(diff)} × 100 ÷ ${num(Math.abs(net))} = ${num(area)} m².`,
        shortcut: `New area = ${num(1 + a / 100)} × ${num(1 - b / 100)} = ${num((1 + a / 100) * (1 - b / 100), 4)} of the old one.`,
        check: near(Math.abs(area * (1 + a / 100) * (1 - b / 100) - area), diff),
      };
    },
  },
];

/** The one case above with no change in area: ask for the breadth cut instead. */
function cancelOut(rng: Parameters<Template["make"]>[0], a: number) {
  const cut = (a / (100 + a)) * 100;
  return {
    prompt: `The length of a rectangle is increased by ${a}%. By what percent must the breadth be reduced to keep the area the same?`,
    ...opts(rng, cut, [a, 100 - cut, cut + 5, cut / 2], pct),
    solution: `New length = ${num(1 + a / 100)} of the old one, so the breadth must become 1 ÷ ${num(1 + a / 100)} of the old one.\nCut = ${a} ÷ ${100 + a} × 100 = ${pct(cut)}.`,
    shortcut: `Cut % = rise ÷ (100 + rise) × 100.`,
    check: near((1 + a / 100) * (1 - cut / 100), 1),
  };
}

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/percentages" bank={bank} />;
}
