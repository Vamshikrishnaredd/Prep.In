"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { frac, gcd, near, num, opts, pct, pick, ratio, ri, rs, sample, textOpts, unit, type Rng, type Template } from "@/lib/practice";

const litres = (n: number) => `${num(n)} ${n === 1 ? "litre" : "litres"}`;
const kilos = unit("kg");
const perKg = (n: number) => `${rs(n)} per kg`;

/** Items with everyday shop prices per kg: cheaper and dearer quality, in steps of `step`. */
const GOODS = [
  { item: "rice", lo: 40, hi: 90, step: 2 },
  { item: "wheat", lo: 28, hi: 46, step: 1 },
  { item: "sugar", lo: 38, hi: 52, step: 1 },
  { item: "tea", lo: 240, hi: 480, step: 10 },
  { item: "dal", lo: 90, hi: 160, step: 5 },
] as const;
type Goods = (typeof GOODS)[number];
const price = (rng: Rng, g: Goods) => g.lo + g.step * ri(rng, 0, Math.floor((g.hi - g.lo) / g.step));

/** Wrong ratio texts around a right answer a : b. */
function ratioOpts(rng: Rng, a: number, b: number, slips: readonly (readonly [number, number])[]) {
  const all: (readonly [number, number])[] = [...slips, [b, a], [a + 1, b], [a, b + 1], [a + b, b], [a, a + b], [a + 2, b + 1]];
  return textOpts(rng, ratio(a, b), all.filter(([x, y]) => x > 0 && y > 0).map(([x, y]) => ratio(x, y)));
}

/** Two different lowest-terms milk : water (or metal : metal) pairs. */
const PARTS = [[1, 1], [2, 1], [3, 1], [3, 2], [4, 1], [5, 3], [7, 3], [5, 1], [1, 2], [2, 3], [1, 3], [3, 5], [7, 5], [5, 4], [1, 4]] as const;

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "alligation-ratio",
    level: 1,
    skill: "Ratio by alligation",
    make: (rng) => {
      for (;;) {
        const g = pick(rng, GOODS);
        const c = price(rng, g);
        const d = price(rng, g);
        const m = price(rng, g);
        if (!(c < m && m < d)) continue;
        const a = d - m;
        const b = m - c;
        const k = gcd(a, b);
        if (a / k > 9 || b / k > 9) continue;
        return {
          prompt: `In what ratio must ${g.item} at ${rs(c)} per kg be mixed with ${g.item} at ${rs(d)} per kg so that the mixture is worth ${rs(m)} per kg?`,
          ...ratioOpts(rng, a, b, [[b, a], [c, d], [a, d - c]]),
          solution: `Cheaper : dearer = (dearer − mean) : (mean − cheaper).\n${d} − ${m} = ${a} and ${m} − ${c} = ${b}.\nRatio = ${ratio(a, b)}.`,
          shortcut: `Cross-subtract. The price nearer to the mean gets the bigger share.`,
          check: near((c * a + d * b) / (a + b), m),
        };
      }
    },
  },
  {
    id: "milk-percent",
    level: 1,
    skill: "Milk percent in a mixture",
    make: (rng) => {
      for (;;) {
        const total = pick(rng, [20, 25, 40, 50, 80]);
        const water = ri(rng, 3, total / 2);
        const milk = total - water;
        const p = (milk * 100) / total;
        if (!Number.isInteger(p)) continue;
        return {
          prompt: `A can holds ${milk} litres of milk mixed with ${water} litres of water. What percent of the mixture is milk?`,
          ...opts(rng, p, [100 - p, Math.round((water * 100) / milk), p - 5, p + 5, p - 10], pct),
          solution: `Total mixture = ${milk} + ${water} = ${total} litres.\nMilk percent = ${milk} ÷ ${total} × 100 = ${p}%.`,
          shortcut: `Divide by the WHOLE mixture, not by the water.`,
          check: near((p / 100) * total + water, total),
        };
      }
    },
  },
  {
    id: "mixture-price",
    level: 1,
    skill: "Price of a mixture",
    make: (rng) => {
      for (;;) {
        const g = pick(rng, GOODS);
        const c = price(rng, g);
        const d = price(rng, g);
        const x = ri(rng, 2, 12);
        const y = ri(rng, 2, 12);
        const m = (c * x + d * y) / (x + y);
        if (c >= d || x === y || !Number.isInteger(m)) continue;
        return {
          prompt: `${x} kg of ${g.item} at ${rs(c)} per kg is mixed with ${y} kg of ${g.item} at ${rs(d)} per kg. What is the price of the mixture per kg?`,
          ...opts(rng, m, [(c + d) / 2, (c * y + d * x) / (x + y), m + g.step, m - g.step, m + 2 * g.step], perKg),
          solution: `Total cost = ${x} × ${c} + ${y} × ${d} = ${rs(c * x + d * y)}.\nTotal weight = ${x} + ${y} = ${x + y} kg.\nPrice = ${num(c * x + d * y)} ÷ ${x + y} = ${perKg(m)}.`,
          shortcut: `A simple average is right only when the weights are equal.`,
          check: near((m - c) * x, (d - m) * y),
        };
      }
    },
  },
  {
    id: "part-from-ratio",
    level: 1,
    skill: "Amount of one part from a ratio",
    make: (rng) => {
      const [a, b] = pick(rng, PARTS.filter(([x, y]) => x !== y));
      const k = ri(rng, 3, 12);
      const total = (a + b) * k;
      const askMilk = rng() < 0.5;
      const ans = (askMilk ? a : b) * k;
      const what = askMilk ? "milk" : "water";
      return {
        prompt: `${total} litres of a mixture has milk and water in the ratio ${a} : ${b}. How much ${what} does it contain?`,
        ...opts(rng, ans, [total - ans, ans + k, ans - k, Math.round(total / (askMilk ? a : b)), ans + 5], litres),
        solution: `Total parts = ${a} + ${b} = ${a + b}.\nOne part = ${total} ÷ ${a + b} = ${k} litres.\n${askMilk ? "Milk" : "Water"} = ${askMilk ? a : b} × ${k} = ${ans} litres.`,
        shortcut: `Fraction of ${what} = ${askMilk ? a : b}/${a + b}.`,
        check: near(ans / (total - ans), askMilk ? a / b : b / a),
      };
    },
  },
  {
    id: "water-from-percent",
    level: 1,
    skill: "Water in a mixture",
    make: (rng) => {
      for (;;) {
        const V = 10 * ri(rng, 3, 20);
        const p = pick(rng, [60, 65, 70, 75, 80, 85, 90, 95]);
        const w = (V * (100 - p)) / 100;
        if (!Number.isInteger(w)) continue;
        return {
          prompt: `A drum holds ${V} litres of a milk and water mixture, of which ${p}% is milk. How much water is in the drum?`,
          ...opts(rng, w, [(V * p) / 100, 100 - p, w + 5, w * 2, w - 3], litres),
          solution: `Water percent = 100 − ${p} = ${100 - p}%.\nWater = ${100 - p} × ${V} ÷ 100 = ${w} litres.`,
          shortcut: `Find 10% of ${V} first and build up from it.`,
          check: near(((V - w) / V) * 100, p),
        };
      }
    },
  },
  {
    id: "combine-cans",
    level: 1,
    skill: "Combining two known quantities",
    make: (rng) => {
      for (;;) {
        const m1 = ri(rng, 4, 30);
        const w1 = ri(rng, 2, 15);
        const m2 = ri(rng, 4, 30);
        const w2 = ri(rng, 2, 15);
        const M = m1 + m2;
        const W = w1 + w2;
        const k = gcd(M, W);
        if (M / k > 12 || W / k > 12 || M === W) continue;
        return {
          prompt: `One can has ${m1} litres of milk and ${w1} litres of water. Another has ${m2} litres of milk and ${w2} litres of water. Both are poured into one drum. What is the ratio of milk to water in the drum?`,
          ...ratioOpts(rng, M, W, [[m1 * w2 + m2 * w1, 2 * w1 * w2], [m1, w1], [m2, w2]]),
          solution: `Total milk = ${m1} + ${m2} = ${M} litres.\nTotal water = ${w1} + ${w2} = ${W} litres.\nRatio = ${ratio(M, W)}.`,
          shortcut: `Add the litres. Never add the ratios.`,
          check: (M / k) * (w1 + w2) === (W / k) * (m1 + m2),
        };
      }
    },
  },
  {
    id: "mean-from-ratio",
    level: 1,
    skill: "Mean price from a ratio",
    make: (rng) => {
      for (;;) {
        const g = pick(rng, GOODS);
        const c = price(rng, g);
        const d = price(rng, g);
        const [a, b] = pick(rng, PARTS.filter(([x, y]) => x !== y));
        const m = (a * c + b * d) / (a + b);
        if (c >= d || !Number.isInteger(m)) continue;
        return {
          prompt: `Two kinds of ${g.item} costing ${rs(c)} and ${rs(d)} per kg are mixed in the ratio ${a} : ${b}. What is the cost of the mixture per kg?`,
          ...opts(rng, m, [(b * c + a * d) / (a + b), (c + d) / 2, m + g.step, m - g.step, m + 2 * g.step], perKg),
          solution: `Take ${a} kg of the first and ${b} kg of the second.\nCost = ${a} × ${c} + ${b} × ${d} = ${rs(a * c + b * d)} for ${a + b} kg.\nPer kg = ${num(a * c + b * d)} ÷ ${a + b} = ${perKg(m)}.`,
          shortcut: `The mean lies nearer to the price of the bigger share.`,
          check: near((m - c) * a, (d - m) * b),
        };
      }
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "mix-two-vessels",
    level: 2,
    skill: "Mixing two vessels",
    make: (rng) => {
      for (;;) {
        const [[a, b], [c, d]] = sample(rng, PARTS, 2);
        const V1 = (a + b) * ri(rng, 2, 8);
        const V2 = (c + d) * ri(rng, 2, 8);
        const m = (V1 * a) / (a + b) + (V2 * c) / (c + d);
        const w = V1 + V2 - m;
        const k = gcd(m, w);
        if (V1 === V2 || m / k > 30 || w / k > 30) continue;
        return {
          prompt: `Vessel A has ${V1} litres of milk and water in the ratio ${a} : ${b}. Vessel B has ${V2} litres in the ratio ${c} : ${d}. They are mixed. What is the ratio of milk to water now?`,
          ...ratioOpts(rng, m, w, [[a + c, b + d], [a * c, b * d], [w, m]]),
          solution: `Vessel A: milk = ${V1} × ${a} ÷ ${a + b} = ${(V1 * a) / (a + b)} litres.\nVessel B: milk = ${V2} × ${c} ÷ ${c + d} = ${(V2 * c) / (c + d)} litres.\nTotal milk = ${(V1 * a) / (a + b)} + ${(V2 * c) / (c + d)} = ${m} litres.\nTotal water = ${V1} + ${V2} − ${m} = ${w} litres. Ratio = ${ratio(m, w)}.`,
          shortcut: `Work in litres. The ratios cannot be added because the volumes differ.`,
          check: near(m / (m + w), (V1 * (a / (a + b)) + V2 * (c / (c + d))) / (V1 + V2)),
        };
      }
    },
  },
  {
    id: "add-water",
    level: 2,
    skill: "Water to add for a new ratio",
    make: (rng) => {
      for (;;) {
        const [[a, b], [c, d]] = sample(rng, PARTS, 2);
        const k = ri(rng, 3, 15);
        const milk = a * k;
        const water = b * k;
        const need = (milk * d) / c;
        const add = need - water;
        if (add < 2 || !Number.isInteger(add)) continue;
        const total = milk + water;
        return {
          prompt: `A mixture of ${total} litres has milk and water in the ratio ${a} : ${b}. How much water must be added to make the ratio ${c} : ${d}?`,
          ...opts(rng, add, [need, (total * d) / (c + d) - water, add + k, add - 2, add + 5], litres),
          solution: `Milk = ${total} × ${a} ÷ ${a + b} = ${milk} litres and water = ${total} − ${milk} = ${water} litres.\nThe milk does not change.\nFor ${c} : ${d}, water must be ${milk} × ${d} ÷ ${c} = ${need} litres.\nAdd ${need} − ${water} = ${add} litres.`,
          shortcut: `Keep the milk fixed and scale the water to it.`,
          check: milk * d === c * (water + add),
        };
      }
    },
  },
  {
    id: "replace-once",
    level: 2,
    skill: "Replacing part with water once",
    make: (rng) => {
      for (;;) {
        const [a, b] = pick(rng, PARTS.filter(([x, y]) => x > y));
        const V = (a + b) * ri(rng, 4, 16);
        const x = ri(rng, 4, V / 2);
        const milk = (V * a) / (a + b) - (x * a) / (a + b);
        const water = V - milk;
        if (!Number.isInteger(milk)) continue;
        const k = gcd(milk, water);
        if (milk / k > 20 || water / k > 20 || milk === 0) continue;
        const m0 = (V * a) / (a + b);
        return {
          prompt: `A ${V} litre mixture has milk and water in the ratio ${a} : ${b}. ${x} litres of the mixture is taken out and replaced by water. What is the new ratio of milk to water?`,
          ...ratioOpts(rng, milk, water, [[m0 - x, V - m0 + x], [m0, V - m0 + x], [milk, V - m0]]),
          solution: `At first, milk = ${V} × ${a} ÷ ${a + b} = ${m0} litres.\nThe ${x} litres taken out carry ${x} × ${a} ÷ ${a + b} = ${num((x * a) / (a + b))} litres of milk.\nMilk left = ${m0} − ${num((x * a) / (a + b))} = ${milk} litres.\nWater = ${V} − ${milk} = ${water} litres. Ratio = ${ratio(milk, water)}.`,
          shortcut: `Only milk needs tracking: milk left = old milk × (1 − ${x}/${V}).`,
          check: near(milk, m0 * (1 - x / V)) && milk + water === V,
        };
      }
    },
  },
  {
    id: "mix-for-profit",
    level: 2,
    skill: "Mixing for a given profit",
    make: (rng) => {
      for (;;) {
        const g = pick(rng, GOODS);
        const c = price(rng, g);
        const d = price(rng, g);
        const m = price(rng, g);
        const gain = pick(rng, [10, 20, 25]);
        const sp = (m * (100 + gain)) / 100;
        if (!(c < m && m < d) || !Number.isInteger(sp)) continue;
        const a = d - m;
        const b = m - c;
        const k = gcd(a, b);
        if (a / k > 9 || b / k > 9) continue;
        return {
          prompt: `In what ratio must a grocer mix ${g.item} costing ${rs(c)} and ${rs(d)} per kg so that selling the mixture at ${rs(sp)} per kg gives a ${gain}% profit?`,
          ...ratioOpts(rng, a, b, [[b, a], [Math.abs(d - sp), Math.abs(sp - c)], [c, d]]),
          solution: `Cost price of the mixture = ${sp} × 100 ÷ ${100 + gain} = ${rs(m)} per kg.\nCheaper : dearer = (${d} − ${m}) : (${m} − ${c}).\n${d} − ${m} = ${a} and ${m} − ${c} = ${b}.\nRatio = ${ratio(a, b)}.`,
          shortcut: `Alligate with the COST price of the mixture, never with the selling price.`,
          check: near((((c * a + d * b) / (a + b)) * (100 + gain)) / 100, sp),
        };
      }
    },
  },
  {
    id: "add-pure",
    level: 2,
    skill: "Adding pure liquid for a new strength",
    make: (rng) => {
      for (;;) {
        const V = 5 * ri(rng, 3, 24);
        const p = pick(rng, [10, 15, 20, 25, 30, 40, 50]);
        const q = p + pick(rng, [5, 10, 20, 25, 30]);
        const x = (V * (q - p)) / (100 - q);
        if (q >= 90 || !Number.isInteger(x) || !Number.isInteger((V * p) / 100)) continue;
        const what = pick(rng, ["acid", "spirit", "alcohol"]);
        return {
          prompt: `${V} litres of a solution contains ${p}% ${what}. How many litres of pure ${what} must be added to make it ${q}% ${what}?`,
          ...opts(rng, x, [(V * (q - p)) / 100, (V * (q - p)) / q, x + 5, x - 2, x + 2], litres),
          solution: `Only ${what} is added, so the water stays the same.\nWater = ${100 - p}% of ${V} = ${num((V * (100 - p)) / 100)} litres.\nThis water is ${100 - q}% of the new solution, so new volume = ${num((V * (100 - p)) / 100)} × 100 ÷ ${100 - q} = ${V + x} litres.\nAdded = ${V + x} − ${V} = ${litres(x)}.`,
          shortcut: `Keep the part that does not change (water) and work from it.`,
          check: near((((V * p) / 100 + x) / (V + x)) * 100, q),
        };
      }
    },
  },
  {
    id: "weights-from-average",
    level: 2,
    skill: "Weights from total and mean price",
    make: (rng) => {
      for (;;) {
        const g = pick(rng, GOODS);
        const c = price(rng, g);
        const d = price(rng, g);
        const x = ri(rng, 4, 30);
        const y = ri(rng, 4, 30);
        const T = x + y;
        const m = (c * x + d * y) / T;
        if (c >= d || x === y || !Number.isInteger(m)) continue;
        return {
          prompt: `A shopkeeper mixes ${g.item} at ${rs(c)} per kg with ${g.item} at ${rs(d)} per kg to get ${T} kg of mixture worth ${rs(m)} per kg. How many kg of the cheaper ${g.item} is used?`,
          ...opts(rng, x, [y, T / 2, x + 2, x - 2, x + 5], kilos),
          solution: `Cheaper : dearer = (${d} − ${m}) : (${m} − ${c}), that is ${ratio(d - m, m - c)}.\nCheaper share = ${d - m} ÷ ${d - c} of the total.\nCheaper = ${T} × ${d - m} ÷ ${d - c} = ${x} kg.`,
          shortcut: `Cheaper = total × (dearer − mean) ÷ (dearer − cheaper).`,
          check: near(c * x + d * (T - x), m * T),
        };
      }
    },
  },
  {
    id: "group-averages",
    level: 2,
    skill: "Ratio of groups from averages",
    make: (rng) => {
      for (;;) {
        const boys = ri(rng, 52, 72);
        const girls = boys + ri(rng, 4, 14);
        const all = ri(rng, boys + 1, girls - 1);
        const a = girls - all;
        const b = all - boys;
        const k = gcd(a, b);
        if (a / k > 9 || b / k > 9) continue;
        return {
          prompt: `In a class, the boys score ${boys} marks on average and the girls score ${girls}. The average of the whole class is ${all}. What is the ratio of boys to girls?`,
          ...ratioOpts(rng, a, b, [[b, a], [boys, girls], [a, girls - boys]]),
          solution: `Boys : girls = (girls' average − class average) : (class average − boys' average).\n${girls} − ${all} = ${a} and ${all} − ${boys} = ${b}.\nRatio = ${ratio(a, b)}.`,
          shortcut: `Alligation works on averages too. The group nearer the class average is larger.`,
          check: near((boys * a + girls * b) / (a + b), all),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "repeated-replacement",
    level: 3,
    skill: "Repeated replacement",
    make: (rng) => {
      for (;;) {
        const [r, s] = pick(rng, [[4, 5], [3, 4], [9, 10], [2, 3], [5, 6], [7, 8], [3, 5]] as const);
        const n = pick(rng, [2, 2, 3]);
        const unitV = s ** n;
        const V = unitV * ri(rng, 1, 12);
        if (V < 20 || V > 1000 || (V * (s - r)) % s !== 0) continue;
        const x = (V * (s - r)) / s;
        const left = (V * r ** n) / s ** n;
        const askWater = rng() < 0.4;
        const ans = askWater ? V - left : left;
        return {
          prompt: `A vessel has ${num(V)} litres of pure milk. ${x} litres is taken out and replaced by water. This is done ${n === 2 ? "twice" : "three times"} in all. How much ${askWater ? "water" : "milk"} is in the vessel at the end?`,
          ...opts(rng, ans, [askWater ? n * x : V - n * x, V - ans, (V * r ** (n - 1)) / s ** (n - 1), ans + x, ans - 5], litres),
          solution: `Each time, the fraction of milk that stays is ${num(V - x)} ÷ ${num(V)} = ${frac(r, s)}.\nAfter ${n} times, milk = ${num(V)} × (${frac(r, s)}) to the power ${n} = ${num(left)} litres.\n${askWater ? `Water = ${num(V)} − ${num(left)} = ${num(ans)} litres.` : `So ${num(ans)} litres of milk is left.`}`,
          shortcut: `Milk left = V × (1 − x/V)ⁿ. Never just subtract ${x} litres ${n} times.`,
          check: (() => {
            let milk = V;
            for (let i = 0; i < n; i++) milk -= (milk / V) * x;
            return near(askWater ? V - milk : milk, ans);
          })(),
        };
      }
    },
  },
  {
    id: "find-drawn",
    level: 3,
    skill: "How much was drawn each time",
    make: (rng) => {
      for (;;) {
        const [r, s] = pick(rng, [[4, 5], [3, 4], [9, 10], [2, 3], [5, 6], [7, 8], [3, 5], [7, 10]] as const);
        const V = s * s * ri(rng, 1, 8);
        if (V < 20 || V > 600) continue;
        const x = (V * (s - r)) / s;
        const left = (V * r * r) / (s * s);
        if (!Number.isInteger(x)) continue;
        return {
          prompt: `A cask holds ${V} litres of pure milk. Some litres are drawn out and replaced by water, and then the same number of litres is drawn out and replaced by water again. Now ${left} litres of milk remain. How many litres were drawn each time?`,
          ...opts(rng, x, [(V - left) / 2, V - left, (V * r) / s, x + 2, x - 2], litres),
          solution: `Fraction of milk left after two draws = ${left} ÷ ${V} = ${frac(r * r, s * s)}.\nThis is (${frac(r, s)}) × (${frac(r, s)}), so each draw keeps ${frac(r, s)} of the milk.\nSo each draw removes ${frac(s - r, s)} of ${V} litres.\nDrawn = ${V} × ${s - r} ÷ ${s} = ${x} litres.`,
          shortcut: `Take the square root of (milk left ÷ total).`,
          check: near(V * (1 - x / V) * (1 - x / V), left),
        };
      }
    },
  },
  {
    id: "two-alloys",
    level: 3,
    skill: "Two alloys to reach a ratio",
    make: (rng) => {
      for (;;) {
        const [[a, b], [c, d], [e, f]] = sample(rng, PARTS, 3);
        const pa = a / (a + b);
        const pb = c / (c + d);
        const pt = e / (e + f);
        if (!(pa > pt && pt > pb)) continue;
        // Copper shares on a common denominator.
        const L = (a + b) * (c + d) * (e + f);
        const A = (a * L) / (a + b);
        const B = (c * L) / (c + d);
        const T = (e * L) / (e + f);
        const x = T - B;
        const y = A - T;
        const k = gcd(x, y);
        if (x / k > 25 || y / k > 25) continue;
        return {
          prompt: `Alloy A has copper and zinc in the ratio ${a} : ${b}. Alloy B has them in the ratio ${c} : ${d}. In what ratio must A and B be melted together so that copper and zinc are in the ratio ${e} : ${f}?`,
          ...ratioOpts(rng, x, y, [[y, x], [e, f], [a + c, b + d]]),
          solution: `Copper share: A = ${frac(a, a + b)}, B = ${frac(c, c + d)}, wanted = ${frac(e, e + f)}.\nA : B = (wanted − B share) : (A share − wanted share).\nWanted − B = ${frac(x, L)} and A − wanted = ${frac(y, L)}.\nSo A : B = ${ratio(x, y)}.`,
          shortcut: `Alligate with the share of ONE metal in each alloy, not with the ratios themselves.`,
          check: near((x * pa + y * pb) / (x + y), pt),
        };
      }
    },
  },
  {
    id: "draw-and-fill",
    level: 3,
    skill: "Draw off and fill: original quantity",
    make: (rng) => {
      for (;;) {
        const [a, b] = pick(rng, [[7, 5], [3, 1], [5, 3], [4, 1], [5, 2], [3, 2], [7, 3], [2, 1]] as const);
        const m = ri(rng, 1, 4);
        const k = ri(rng, 2, 9);
        const x = (a + b) * m;
        const A = a * k;
        const B = b * k + x;
        const g = gcd(A, B);
        const c = A / g;
        const d = B / g;
        if (x < 6 || c > 12 || d > 12) continue;
        const orig = a * (k + m);
        return {
          prompt: `A can has two liquids, P and Q, in the ratio ${a} : ${b}. When ${x} litres of the mixture is drawn off and the can is filled up with Q, the ratio of P to Q becomes ${c} : ${d}. How many litres of P did the can have at first?`,
          ...opts(rng, orig, [A, (a + b) * (k + m), orig + a, orig - a, orig + x], litres),
          solution: `The ${x} litres drawn off has P = ${a * m} and Q = ${b * m} litres.\nAfter drawing, let P = ${a}y litres and Q = ${b === 1 ? "" : b}y litres.\nAfter filling, ${a}y : (${b === 1 ? "" : b}y + ${x}) is ${c} : ${d}.\nCross-multiply: ${a * d}y is equal to ${c * b}y + ${c * x}, so y = ${k}.\nP at first = ${a} × ${k} + ${a * m} = ${orig} litres.`,
          shortcut: `The draw keeps the ratio the same. Only the refill changes it.`,
          check: (() => {
            const total = (orig * (a + b)) / a;
            const p = orig - (x * a) / (a + b);
            return near(p * d, c * (total - p));
          })(),
        };
      }
    },
  },
  {
    id: "milkman",
    level: 3,
    skill: "Milkman who adds water",
    make: (rng) => {
      for (;;) {
        // [percent above cost price, gain percent]; water per 100 litres of milk follows.
        const [s, g] = pick(rng, [[0, 20], [0, 25], [0, 12.5], [10, 32], [10, 21], [20, 50], [20, 44], [25, 50], [10, 37.5], [5, 26], [20, 38]] as const);
        const w = (100 * (100 + g)) / (100 + s) - 100;
        const K = 20 * ri(rng, 1, 12);
        const water = (K * w) / 100;
        if (!near(water * 2, Math.round(water * 2))) continue;
        const how = s === 0 ? "at the cost price of pure milk" : `at ${num(s)}% above the cost price of pure milk`;
        return {
          prompt: `A milkman mixes water with ${K} litres of pure milk and sells the whole mixture ${how}. If he gains ${num(g)}%, how much water did he add? (Water costs nothing.)`,
          ...opts(rng, water, [(K * g) / 100, (K * (g - s)) / 100, (K * g) / (100 + g), water + 4, water - 2], litres),
          solution: `Let 1 litre of milk cost ₹1. Milk costs ₹${K}.\nMoney received = ${K} × (100 + ${num(g)}) ÷ 100 = ₹${num((K * (100 + g)) / 100)}.\nEach litre of mixture sells at ₹${num((100 + s) / 100)}, so mixture = ${num((K * (100 + g)) / 100)} ÷ ${num((100 + s) / 100)} = ${num(K + water)} litres.\nWater = ${num(K + water)} − ${K} = ${num(water)} litres.`,
          shortcut: `(100 + gain) ÷ (100 + mark-up) = mixture ÷ milk.`,
          check: near((((K + water) * (100 + s)) / 100 - K) / K, g / 100),
        };
      }
    },
  },
  {
    id: "three-grades",
    level: 3,
    skill: "Three grades with one ratio known",
    make: (rng) => {
      for (;;) {
        const g = pick(rng, GOODS);
        const [p1, p2, p3] = [price(rng, g), price(rng, g), price(rng, g)].sort((x, y) => x - y);
        const [a, b] = pick(rng, PARTS.filter(([x, y]) => x !== y));
        const u = ri(rng, 1, 6);
        const z = ri(rng, 3, 30);
        const x = a * u;
        const y = b * u;
        const N = x + y + z;
        const M = (x * p1 + y * p2 + z * p3) / N;
        if (p1 === p2 || p2 === p3 || N > 120 || !Number.isInteger(M) || M <= p2 - g.step) continue;
        const first = (x * p1 + y * p2) / (x + y);
        if (!(first < M && M < p3) || !Number.isInteger(first)) continue;
        return {
          prompt: `Three kinds of ${g.item} cost ${rs(p1)}, ${rs(p2)} and ${rs(p3)} per kg. The first two are mixed in the ratio ${a} : ${b}, and then the third is added to get ${N} kg of mixture worth ${rs(M)} per kg. How much of the third kind is used?`,
          ...opts(rng, z, [x + y, x, y, z + 3, z - 2], kilos),
          solution: `Price of the first two together = (${a} × ${p1} + ${b} × ${p2}) ÷ ${a + b} = ${rs(first)} per kg.\nNow alligate ${rs(first)} with ${rs(p3)} to get ${rs(M)}.\nThird share = (${M} − ${first}) ÷ (${p3} − ${first}) = ${frac(M - first, p3 - first)}.\nThird kind = ${N} × ${M - first} ÷ ${p3 - first} = ${z} kg.`,
          shortcut: `Turn the two known-ratio grades into one grade, then use the usual two-item cross.`,
          check: near(x * p1 + y * p2 + z * p3, M * (x + y + z)) && x * b === y * a,
        };
      }
    },
  },
  {
    id: "split-profit",
    level: 3,
    skill: "Stock sold at two gains",
    make: (rng) => {
      for (;;) {
        const g1 = pick(rng, [5, 8, 10, 12, 15]);
        const g2 = g1 + pick(rng, [5, 8, 10, 12, 15, 20]);
        const G = ri(rng, g1 + 1, g2 - 1);
        const Q = 50 * ri(rng, 2, 20);
        const y = (Q * (G - g1)) / (g2 - g1);
        if (!Number.isInteger(y) || y * 2 === Q) continue;
        const item = pick(rng, ["sugar", "rice", "wheat", "salt", "flour"]);
        return {
          prompt: `A trader has ${num(Q)} kg of ${item}. He sells a part of it at ${g1}% profit and the rest at ${g2}% profit, and gains ${G}% on the whole. How much did he sell at ${g2}% profit?`,
          ...opts(rng, y, [Q - y, Math.round((Q * G) / (g1 + g2)), y + 50, y - 20, y + 25], kilos),
          solution: `Alligate the profit percents.\nThe part sold at ${g1}% and the part sold at ${g2}% are in the ratio (${g2} − ${G}) : (${G} − ${g1}), that is ${ratio(g2 - G, G - g1)}.\nShare at ${g2}% = ${G - g1} ÷ ${g2 - g1} of the stock.\nQuantity = ${num(Q)} × ${G - g1} ÷ ${g2 - g1} = ${num(y)} kg.`,
          shortcut: `Profit percents mix just like prices when the cost per kg is the same.`,
          check: near((Q - y) * g1 + y * g2, Q * G),
        };
      }
    },
  },
  {
    id: "three-bottles",
    level: 3,
    skill: "Equal volumes of three solutions",
    make: (rng) => {
      for (;;) {
        const three = sample(rng, PARTS, 3);
        const L = three.reduce((l, [a, b]) => (l * (a + b)) / gcd(l, a + b), 1);
        const alc = three.reduce((t, [a, b]) => t + (a * L) / (a + b), 0);
        const water = 3 * L - alc;
        const k = gcd(alc, water);
        if (alc / k > 99 || water / k > 99) continue;
        const [[a, b], [c, d], [e, f]] = three;
        return {
          prompt: `Three bottles of equal size are full of alcohol and water in the ratios ${a} : ${b}, ${c} : ${d} and ${e} : ${f}. All three are emptied into one jar. What is the ratio of alcohol to water in the jar?`,
          ...ratioOpts(rng, alc, water, [[a + c + e, b + d + f], [a * c * e, b * d * f], [water, alc]]),
          solution: `Let each bottle hold ${L} units.\nAlcohol: ${(a * L) / (a + b)} + ${(c * L) / (c + d)} + ${(e * L) / (e + f)} = ${alc} units.\nTotal is 3 × ${L} = ${3 * L}, so water = ${3 * L} − ${alc} = ${water} units.\nRatio = ${ratio(alc, water)}.`,
          shortcut: `Pick the bottle size as the LCM of the ratio totals. Do not add the ratio terms directly.`,
          check: near(alc / (alc + water), (a / (a + b) + c / (c + d) + e / (e + f)) / 3),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/mixtures-alligation" bank={bank} />;
}
