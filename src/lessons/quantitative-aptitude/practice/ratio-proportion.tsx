"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { gcd, lcm, near, num, opts, pick, ratio, ri, rs, sample, textOpts, unit, type Template } from "@/lib/practice";

const PAIRS = [["Ravi", "Sita"], ["Anil", "Meera"], ["Farhan", "Kiran"], ["Deepa", "Manoj"], ["Suresh", "Lata"], ["Nisha", "Vikram"]] as const;
const TRIOS = [["Arun", "Bela", "Chetan"], ["Farida", "Gopal", "Harish"], ["Isha", "Jatin", "Komal"], ["Mohan", "Neha", "Omar"]] as const;
/** Ratios in lowest terms with two different parts. */
const RATIOS = [[2, 3], [3, 4], [3, 5], [4, 5], [2, 5], [5, 7], [4, 7], [5, 8], [7, 9], [5, 6], [7, 8], [3, 7]] as const;

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "divide-sum",
    level: 1,
    skill: "Divide a sum in a ratio",
    make: (rng) => {
      const [A, B, C] = pick(rng, TRIOS);
      const parts = sample(rng, [2, 3, 4, 5, 6, 7, 8], 3);
      const k = 50 * ri(rng, 4, 40);
      const s = parts[0] + parts[1] + parts[2];
      const total = s * k;
      const i = ri(rng, 0, 2);
      const who = [A, B, C][i];
      const share = parts[i] * k;
      return {
        prompt: `${rs(total)} is divided among ${A}, ${B} and ${C} in the ratio ${parts.join(" : ")}. What is the share of ${who}?`,
        ...opts(rng, share, [parts[(i + 1) % 3] * k, parts[(i + 2) % 3] * k, total / 3, share + k, share - k], rs),
        solution: `Total blocks = ${parts.join(" + ")} = ${num(s)}.\nOne block = ${num(total)} ÷ ${num(s)} = ${rs(k)}.\n${who} has ${num(parts[i])} blocks = ${num(parts[i])} × ${num(k)} = ${rs(share)}.`,
        shortcut: `Find one block first, then count blocks.`,
        check: near(share / total, parts[i] / s) && parts.reduce((t, p) => t + p * (share / parts[i]), 0) === total,
      };
    },
  },
  {
    id: "join-ratios",
    level: 1,
    skill: "Join two ratios",
    make: (rng) => {
      for (;;) {
        const [a, b] = pick(rng, RATIOS);
        const [c, d] = pick(rng, RATIOS);
        if (b === c) continue;
        const L = lcm(b, c);
        const x = a * (L / b);
        const z = d * (L / c);
        const right = ratio(x, L, z);
        const [p, q, r] = right.split(" : ").map(Number);
        return {
          prompt: `If A : B = ${a} : ${b} and B : C = ${c} : ${d}, what is A : B : C?`,
          ...textOpts(rng, right, [
            ratio(a, b, d),
            ratio(a, c, d),
            ratio(a * d, b * d, b * c),
            ratio(a, b * c, d),
            ratio(a * b, b * c, c * d),
            ratio(z, L, x),
            ratio(x, L, d),
          ]),
          solution: `B must be the same in both ratios. The LCM of ${num(b)} and ${num(c)} is ${num(L)}.\nA : B = ${num(x)} : ${num(L)} and B : C = ${num(L)} : ${num(z)}.\nSo A : B : C = ${right}.`,
          shortcut: `Make the B values equal first. Never just write the three outer numbers side by side.`,
          check: p * b === q * a && q * d === r * c,
        };
      }
    },
  },
  {
    id: "mean-proportional",
    level: 1,
    skill: "Mean proportional",
    make: (rng) => {
      const m = ri(rng, 1, 5);
      const [p, q] = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y);
      const a = m * p * p;
      const b = m * q * q;
      const x = m * p * q;
      return {
        prompt: `What is the mean proportional between ${a} and ${b}?`,
        ...opts(rng, x, [(a + b) / 2, x + p, x - p, b - a, x + m]),
        solution: `The mean proportional x satisfies ${num(a)} : x = x : ${num(b)}.\nSo x² = ${num(a)} × ${num(b)} = ${num(a * b)}.\nx = √${num(a * b)} = ${num(x)}.`,
        shortcut: `Mean proportional = square root of the product. It is not the average.`,
        check: x * x === a * b,
      };
    },
  },
  {
    id: "fourth-proportional",
    level: 1,
    skill: "Fourth proportional",
    make: (rng) => {
      const [p, q] = pick(rng, RATIOS);
      const [n, m] = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9, 11, 12], 2);
      const a = p * n;
      const b = q * n;
      const c = p * m;
      const d = q * m;
      return {
        prompt: `What is the fourth proportional to ${a}, ${b} and ${c}?`,
        ...opts(rng, d, [(a * c) / b, b + c - a, (a * b) / c, d + q, d - q, d + p]),
        solution: `Fourth proportional x means ${num(a)} : ${num(b)} = ${num(c)} : x.\nSo x = ${num(b)} × ${num(c)} ÷ ${num(a)} = ${num(d)}.`,
        shortcut: `${num(a)} : ${num(b)} is ${num(p)} : ${num(q)} in lowest terms. ${num(c)} is ${num(m)} blocks of ${num(p)}, so x is ${num(m)} blocks of ${num(q)}.`,
        check: a * d === b * c,
      };
    },
  },
  {
    id: "ages-from-sum",
    level: 1,
    skill: "Ages from ratio and sum",
    make: (rng) => {
      const [x, y] = pick(rng, PAIRS);
      const [p, q] = pick(rng, RATIOS);
      const k = ri(rng, 3, 7);
      const sum = (p + q) * k;
      const askFirst = rng() < 0.5;
      const who = askFirst ? x : y;
      const age = (askFirst ? p : q) * k;
      return {
        prompt: `The present ages of ${x} and ${y} are in the ratio ${p} : ${q}. The sum of their ages is ${sum} years. What is the present age of ${who}?`,
        ...opts(rng, age, [sum - age, sum / 2, age + k, age - k, age + 2], unit("years")),
        solution: `Total blocks = ${num(p)} + ${num(q)} = ${num(p + q)}.\nOne block = ${num(sum)} ÷ ${num(p + q)} = ${num(k)} years.\n${who} = ${askFirst ? p : q} × ${num(k)} = ${num(age)} years.`,
        shortcut: `The sum of the ages is shared in the ratio, just like money.`,
        check: (sum - age) * (askFirst ? p : q) === age * (askFirst ? q : p),
      };
    },
  },
  {
    id: "profit-equal-time",
    level: 1,
    skill: "Profit share, equal time",
    make: (rng) => {
      const [x, y] = pick(rng, PAIRS);
      const [p, q] = pick(rng, RATIOS);
      const unitCap = 1000 * ri(rng, 4, 12);
      const k = 500 * ri(rng, 3, 20);
      const a = p * unitCap;
      const b = q * unitCap;
      const P = (p + q) * k;
      const share = q * k;
      return {
        prompt: `${x} invests ${rs(a)} and ${y} invests ${rs(b)} in a business for the same time. The profit is ${rs(P)}. What is the share of ${y}?`,
        ...opts(rng, share, [p * k, P / 2, Math.round((P * p) / q), share + k, share - k], rs),
        solution: `Time is the same, so profit is shared in the ratio of money: ${num(a)} : ${num(b)} = ${num(p)} : ${num(q)}.\nOne block = ${num(P)} ÷ ${num(p + q)} = ${rs(k)}.\n${y} = ${num(q)} × ${num(k)} = ${rs(share)}.`,
        shortcut: `Cancel the zeros and reduce the investments before touching the profit.`,
        check: near(share / (P - share), b / a),
      };
    },
  },
  {
    id: "difference-share",
    level: 1,
    skill: "Share from a difference",
    make: (rng) => {
      const [x, y] = pick(rng, PAIRS);
      const [p, q] = pick(rng, RATIOS);
      const k = 100 * ri(rng, 2, 30);
      const diff = (q - p) * k;
      const total = (p + q) * k;
      return {
        prompt: `${x} and ${y} share some money in the ratio ${p} : ${q}. ${y} gets ${rs(diff)} more than ${x}. What is the total money?`,
        ...opts(rng, total, [q * k, p * k, diff * (p + q), total + k, total - k, diff * q], rs),
        solution: `The difference in blocks = ${num(q)} − ${num(p)} = ${num(q - p)}.\nOne block = ${num(diff)} ÷ ${num(q - p)} = ${rs(k)}.\nTotal = ${num(p + q)} blocks = ${num(p + q)} × ${num(k)} = ${rs(total)}.`,
        shortcut: `A difference in rupees matches a difference in blocks.`,
        check: near((total * q) / (p + q) - (total * p) / (p + q), diff),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "add-same-number",
    level: 2,
    skill: "Same number added to both",
    make: (rng) => {
      for (;;) {
        const [p, q] = pick(rng, RATIOS);
        const k = ri(rng, 3, 15);
        const n = ri(rng, 4, 40);
        const r = ratio(p * k + n, q * k + n);
        const [s, t] = r.split(" : ").map(Number);
        if (t > 15) continue;
        const ans = p * k;
        const hits: number[] = [];
        for (let j = 1; j <= 500; j++) if ((p * j + n) * t === (q * j + n) * s) hits.push(p * j);
        return {
          prompt: `Two numbers are in the ratio ${p} : ${q}. If ${n} is added to each, the ratio becomes ${r}. What is the smaller number?`,
          ...opts(rng, ans, [q * k, ans + n, ans + p, ans - p, s * k]),
          solution: `Let the numbers be ${num(p)}k and ${num(q)}k.\nAfter adding ${num(n)}, cross-multiply: ${num(t)} × (${num(p)}k + ${num(n)}) is equal to ${num(s)} × (${num(q)}k + ${num(n)}).\nThis gives k = ${num(k)}.\nSmaller number = ${num(p)} × ${num(k)} = ${num(ans)}.`,
          shortcut: `Test the options: the other number is option × ${num(q)}/${num(p)}. Add ${num(n)} to both and see which gives ${r}.`,
          check: hits.length === 1 && hits[0] === ans,
        };
      }
    },
  },
  {
    id: "profit-months",
    level: 2,
    skill: "Profit with different months",
    make: (rng) => {
      for (;;) {
        const [x, y] = pick(rng, PAIRS);
        const a = 1000 * ri(rng, 3, 20);
        const b = 1000 * ri(rng, 3, 20);
        const [m, n] = sample(rng, [3, 4, 5, 6, 8, 9, 10, 12], 2);
        const u = a * m;
        const v = b * n;
        const g = gcd(u, v);
        const [p, q] = [u / g, v / g];
        if (p + q > 25 || p === q || a === b) continue;
        const k = 100 * ri(rng, 3, 30);
        const P = (p + q) * k;
        const share = q * k;
        let am = 0;
        let bm = 0;
        for (let month = 1; month <= 12; month++) {
          if (month <= m) am += a;
          if (month <= n) bm += b;
        }
        return {
          prompt: `${x} puts ${rs(a)} into a business for ${m} months and ${y} puts ${rs(b)} for ${n} months. The total profit is ${rs(P)}. What is the share of ${y}?`,
          ...opts(rng, share, [p * k, Math.round((P * b) / (a + b)), Math.round((P * n) / (m + n)), P / 2, share + k], rs),
          solution: `Money × months: ${x} = ${num(a)} × ${num(m)} = ${num(u)} and ${y} = ${num(b)} × ${num(n)} = ${num(v)}.\nRatio = ${num(p)} : ${num(q)}.\n${y} = ${num(q)}/${num(p + q)} of ${rs(P)} = ${rs(share)}.`,
          shortcut: `Drop the common thousands: compare ${num(a / 1000)} × ${num(m)} with ${num(b / 1000)} × ${num(n)}.`,
          check: near(share * (am + bm), P * bm),
        };
      }
    },
  },
  {
    id: "coins",
    level: 2,
    skill: "Coins in a bag",
    make: (rng) => {
      // Keep the ratio in lowest terms (3 : 1 : 2, not 6 : 2 : 4).
      const raw = sample(rng, [2, 3, 4, 5, 6, 7], 3);
      const g0 = gcd(gcd(raw[0], raw[1]), raw[2]);
      const r = raw.map((v) => v / g0);
      const k = ri(rng, 4, 30);
      const per = r[0] + 2 * r[1] + 5 * r[2];
      const total = per * k;
      const i = ri(rng, 0, 2);
      const coin = [1, 2, 5][i];
      const ans = r[i] * k;
      const found: number[] = [];
      for (let j = 1; j <= 200; j++) if (r[0] * j + 2 * r[1] * j + 5 * r[2] * j === total) found.push(r[i] * j);
      return {
        prompt: `A bag has ₹1, ₹2 and ₹5 coins. Their numbers are in the ratio ${r.join(" : ")}. The total value of the coins is ${rs(total)}. How many ₹${coin} coins are there?`,
        ...opts(rng, ans, [Math.round((total * r[i]) / (r[0] + r[1] + r[2])), k, ans * coin, r[(i + 1) % 3] * k, r[(i + 2) % 3] * k, ans + r[i]]),
        solution: `Take ${num(r[0])}, ${num(r[1])} and ${num(r[2])} coins as one set.\nValue of one set = ${num(r[0])} × 1 + ${num(r[1])} × 2 + ${num(r[2])} × 5 = ${rs(per)}.\nNumber of sets = ${num(total)} ÷ ${num(per)} = ${num(k)}.\n₹${num(coin)} coins = ${num(r[i])} × ${num(k)} = ${num(ans)}.`,
        shortcut: `The ratio is of the number of coins, so multiply each by its value before adding.`,
        check: found.length === 1 && found[0] === ans,
      };
    },
  },
  {
    id: "ages-after",
    level: 2,
    skill: "Ages after some years",
    make: (rng) => {
      for (;;) {
        const [p, q] = pick(rng, RATIOS);
        const k = ri(rng, 3, 8);
        const t = ri(rng, 3, 12);
        const later = ratio(p * k + t, q * k + t);
        const [r, s] = later.split(" : ").map(Number);
        if (s > 15) continue;
        const [x, y] = pick(rng, PAIRS);
        const ans = q * k;
        const found: number[] = [];
        for (let j = 1; j <= 100; j++) if ((p * j + t) * s === (q * j + t) * r) found.push(q * j);
        return {
          prompt: `The present ages of ${x} and ${y} are in the ratio ${p} : ${q}. After ${t} years, the ratio will be ${later}. What is the present age of ${y}?`,
          ...opts(rng, ans, [p * k, ans + t, s * k, ans + q, ans - q], unit("years")),
          solution: `Let the present ages be ${num(p)}k and ${num(q)}k.\nCross-multiply: ${num(s)} × (${num(p)}k + ${num(t)}) is equal to ${num(r)} × (${num(q)}k + ${num(t)}).\nThis gives k = ${num(k)}.\n${y} = ${num(q)} × ${num(k)} = ${num(ans)} years.`,
          shortcut: `The age gap never changes. Test each option: ${x} = option × ${num(p)}/${num(q)}, then add ${num(t)} to both.`,
          check: found.length === 1 && found[0] === ans,
        };
      }
    },
  },
  {
    id: "income-savings",
    level: 2,
    skill: "Income, spending and savings",
    make: (rng) => {
      for (;;) {
        const [a, b] = pick(rng, RATIOS);
        const [c, d] = pick(rng, RATIOS);
        const k = 1000 * ri(rng, 3, 12);
        const m = 1000 * ri(rng, 2, 10);
        const s1 = a * k - c * m;
        const s2 = b * k - d * m;
        if (a * d === b * c || s1 <= 0 || s2 <= 0 || s1 === s2) continue;
        const [x, y] = pick(rng, PAIRS);
        const ans = a * k;
        const found: number[] = [];
        for (let K = 1000; K <= 40000; K += 1000) {
          const M1 = (a * K - s1) / c;
          if (M1 > 0 && b * K - d * M1 === s2) found.push(a * K);
        }
        return {
          prompt: `The monthly incomes of ${x} and ${y} are in the ratio ${a} : ${b} and their monthly spendings are in the ratio ${c} : ${d}. ${x} saves ${rs(s1)} and ${y} saves ${rs(s2)} a month. What is the monthly income of ${x}?`,
          ...opts(rng, ans, [b * k, c * m, ans + k, ans - k, s1 * a], rs),
          solution: `Incomes are ${num(a)}k and ${num(b)}k. So spendings are (${num(a)}k − ${num(s1)}) and (${num(b)}k − ${num(s2)}).\nSpendings are ${num(c)} : ${num(d)}, so ${num(d)} × (${num(a)}k − ${num(s1)}) is equal to ${num(c)} × (${num(b)}k − ${num(s2)}).\nThis gives k = ${num(k)}.\nIncome of ${x} = ${num(a)} × ${num(k)} = ${rs(ans)}.`,
          shortcut: `Income − saving = spending. Put each option in and check the spending ratio ${num(c)} : ${num(d)}.`,
          check: found.length === 1 && found[0] === ans,
        };
      }
    },
  },
  {
    id: "expression-value",
    level: 2,
    skill: "Value of an expression from a : b",
    make: (rng) => {
      for (;;) {
        const [a, b] = pick(rng, RATIOS);
        const m = ri(rng, 2, 6);
        const n = ri(rng, 1, 5);
        const u = ri(rng, 2, 9);
        const v = ri(rng, 1, 5);
        const top = m * a + n * b;
        const bot = u * a - v * b;
        if (bot <= 0 || top === bot) continue;
        const right = ratio(top, bot);
        const [p, q] = right.split(" : ").map(Number);
        if (p > 99 || q > 99) continue;
        const nb = n === 1 ? "b" : `${n}b`;
        const vb = v === 1 ? "b" : `${v}b`;
        const scale = ri(rng, 3, 11);
        const A = a * scale;
        const B = b * scale;
        return {
          prompt: `If a : b = ${a} : ${b}, what is the value of (${m}a + ${nb}) : (${u}a − ${vb})?`,
          ...textOpts(rng, right, [
            ratio(bot, top),
            ratio(top, u * a + v * b),
            ratio(m * b + n * a, Math.abs(u * b - v * a) || 1),
            ratio(m + n, Math.abs(u - v) || 1),
            ratio(a, b),
            ratio(top + 1, bot),
            ratio(top, bot + 1),
          ]),
          solution: `Put a = ${num(a)} and b = ${num(b)}.\nFirst part = ${num(m)} × ${num(a)} + ${num(n)} × ${num(b)} = ${num(top)}.\nSecond part = ${num(u)} × ${num(a)} − ${num(v)} × ${num(b)} = ${num(bot)}.\nSo the ratio is ${right}.`,
          shortcut: `Both parts are of the same degree, so you can put the ratio numbers straight in.`,
          check: near((m * A + n * B) / (u * A - v * B), p / q),
        };
      }
    },
  },
  {
    id: "make-proportion",
    level: 2,
    skill: "Number added to make a proportion",
    make: (rng) => {
      for (;;) {
        const [p, q] = pick(rng, RATIOS);
        const [m, n] = sample(rng, [2, 3, 4, 5, 6, 7], 2);
        const x = ri(rng, 2, 9);
        const nums = [p * m - x, q * m - x, p * n - x, q * n - x];
        if (nums.some((v) => v <= 0) || new Set(nums).size !== 4) continue;
        const [a, b, c, d] = nums;
        const found: number[] = [];
        for (let t = 0; t <= 300; t++) if ((a + t) * (d + t) === (b + t) * (c + t)) found.push(t);
        return {
          prompt: `What number must be added to each of ${a}, ${b}, ${c} and ${d} so that the results are in proportion?`,
          ...opts(rng, x, [x + 1, x - 1, x + 2, Math.abs(b - a), x * 2, x + 3]),
          solution: `Let the number be x. Then (${num(a)} + x) × (${num(d)} + x) is equal to (${num(b)} + x) × (${num(c)} + x).\nTry x = ${num(x)}: the numbers become ${num(a + x)}, ${num(b + x)}, ${num(c + x)}, ${num(d + x)}.\n${num(a + x)} × ${num(d + x)} = ${num((a + x) * (d + x))} and ${num(b + x)} × ${num(c + x)} = ${num((b + x) * (c + x))}, so the answer is ${num(x)}.`,
          shortcut: `Do not solve: add each option and see which makes first × fourth equal to second × third.`,
          check: found.length === 1 && found[0] === x,
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "join-midyear",
    level: 3,
    skill: "Partners change money mid-year",
    make: (rng) => {
      for (;;) {
        const [x, y, z] = pick(rng, TRIOS);
        const a = 1000 * ri(rng, 6, 20);
        const b = 1000 * ri(rng, 5, 20);
        const c = 1000 * ri(rng, 6, 24);
        const w = 1000 * ri(rng, 2, 5);
        const t = pick(rng, [3, 4, 6, 8, 9]);
        const A = a * t + (a - w) * (12 - t);
        const B = b * 12;
        const C = c * (12 - t);
        const g = gcd(gcd(A, B), C);
        const [p, q, r] = [A / g, B / g, C / g];
        if (w >= a || p + q + r > 60) continue;
        const k = 100 * ri(rng, 3, 25);
        const P = (p + q + r) * k;
        const ans = r * k;
        const months = [0, 0, 0];
        for (let month = 1; month <= 12; month++) {
          months[0] += month <= t ? a : a - w;
          months[1] += b;
          months[2] += month > t ? c : 0;
        }
        return {
          prompt: `${x} and ${y} start a business with ${rs(a)} and ${rs(b)}. After ${t} months, ${x} takes out ${rs(w)} and ${z} joins with ${rs(c)}. The profit at the end of one year is ${rs(P)}. What is the share of ${z}?`,
          ...opts(rng, ans, [Math.round((P * c * 12) / (A + B + c * 12)), Math.round((P * c * t) / (A + B + c * t)), p * k, q * k, ans + k], rs),
          solution: `${x}: ${num(a)} × ${num(t)} + ${num(a - w)} × ${num(12 - t)} = ${num(A)}.\n${y}: ${num(b)} × 12 = ${num(B)}. ${z}: ${num(c)} × ${num(12 - t)} = ${num(C)}.\nRatio = ${num(p)} : ${num(q)} : ${num(r)}.\n${z} = ${num(r)}/${num(p + q + r)} of ${rs(P)} = ${rs(ans)}.`,
          shortcut: `Split the year at month ${num(t)}. ${z} stays only ${num(12 - t)} months, not ${num(t)}.`,
          check: near(ans * (months[0] + months[1] + months[2]), P * months[2]),
        };
      }
    },
  },
  {
    id: "working-partner",
    level: 3,
    skill: "Salary first, then share",
    make: (rng) => {
      const [x, y] = pick(rng, PAIRS);
      const [p, q] = pick(rng, RATIOS);
      const u = 5000 * ri(rng, 2, 8);
      const sal = 500 * ri(rng, 2, 12);
      const k = 1000 * ri(rng, 3, 15);
      const rest = (p + q) * k;
      const P = sal * 12 + rest;
      const got = sal * 12 + p * k;
      return {
        prompt: `${x} invests ${rs(p * u)} and ${y} invests ${rs(q * u)}. ${x} also manages the business and is paid ${rs(sal)} a month from the profit. The rest is shared in the ratio of the investments. In one year ${x} receives ${rs(got)} in all. What is the total profit for the year?`,
        ...opts(rng, P, [Math.round((got * (p + q)) / p), rest, (got - sal) * 1 + q * k, P + sal * 12, P - sal], rs),
        solution: `Salary for the year = ${num(sal)} × 12 = ${rs(sal * 12)}.\n${x}'s share of the rest = ${num(got)} − ${num(sal * 12)} = ${rs(p * k)}.\nThis is ${num(p)} blocks, so one block = ${rs(k)} and the rest = ${num(p + q)} × ${num(k)} = ${rs(rest)}.\nTotal profit = ${num(sal * 12)} + ${num(rest)} = ${rs(P)}.`,
        shortcut: `Remove the salary before using the ratio, and add it back at the end.`,
        check: near(sal * 12 + ((P - sal * 12) * p * u) / (p * u + q * u), got),
      };
    },
  },
  {
    id: "equal-savings",
    level: 3,
    skill: "Equal savings, find the saving",
    make: (rng) => {
      for (;;) {
        const [a, b] = pick(rng, RATIOS);
        const [c, d] = pick(rng, RATIOS);
        // a·k − c·m = b·k − d·m gives k(b − a) = m(d − c)
        const g = gcd(b - a, d - c);
        const t = 1000 * ri(rng, 1, 6);
        const k = ((d - c) / g) * t;
        const m = ((b - a) / g) * t;
        const s = a * k - c * m;
        if (b - a === d - c || s <= 0 || k > 30000) continue;
        const [x, y] = pick(rng, PAIRS);
        const T = (a + b) * k;
        const found: number[] = [];
        for (let save = 100; save <= T / 2; save += 100) {
          const e1 = (a * T) / (a + b) - save;
          const e2 = (b * T) / (a + b) - save;
          if (e1 > 0 && near(e1 * d, e2 * c)) found.push(save);
        }
        return {
          prompt: `The incomes of ${x} and ${y} are in the ratio ${a} : ${b} and their spendings are in the ratio ${c} : ${d}. Both save the same amount. Their total income is ${rs(T)}. How much does each save?`,
          ...opts(rng, s, [k, m, s * 2, c * m, Math.abs(b * k - a * k), s + t, s - t], rs),
          solution: `One income block = ${num(T)} ÷ ${num(a + b)} = ${rs(k)}, so incomes are ${rs(a * k)} and ${rs(b * k)}.\nEqual savings means the difference in spendings equals the difference in incomes: ${num(b * k)} − ${num(a * k)} = ${rs((b - a) * k)}.\nSpendings differ by ${num(d - c)} blocks, so one spending block = ${num((b - a) * k)} ÷ ${num(d - c)} = ${rs(m)}.\nSaving = ${num(a * k)} − ${num(c)} × ${num(m)} = ${rs(s)}.`,
          shortcut: `Same saving means same gap: the income gap equals the spending gap.`,
          check: found.length === 1 && found[0] === s,
        };
      }
    },
  },
  {
    id: "fraction-ratio",
    level: 3,
    skill: "Shares in a ratio of fractions",
    make: (rng) => {
      const d = sample(rng, [2, 3, 4, 5, 6], 3).sort((x, y) => x - y);
      const L = lcm(lcm(d[0], d[1]), d[2]);
      const w = d.map((v) => L / v);
      const [x, y, z] = pick(rng, TRIOS);
      const k = 50 * ri(rng, 2, 30);
      const diff = (w[0] - w[2]) * k;
      const total = (w[0] + w[1] + w[2]) * k;
      const wrongTotal = Math.round((diff * (d[0] + d[1] + d[2])) / (d[2] - d[0]));
      return {
        prompt: `Some money is divided among ${x}, ${y} and ${z} in the ratio 1/${d[0]} : 1/${d[1]} : 1/${d[2]}. ${x} gets ${rs(diff)} more than ${z}. What is the total money?`,
        ...opts(rng, total, [wrongTotal, w[0] * k, diff * 3, total + k * w[2], total - k * w[2], total + diff], rs),
        solution: `Multiply each fraction by ${num(L)}: the ratio is ${w.join(" : ")}.\n${x} − ${z} = ${num(w[0])} − ${num(w[2])} = ${num(w[0] - w[2])} blocks, so one block = ${num(diff)} ÷ ${num(w[0] - w[2])} = ${rs(k)}.\nTotal = (${w.join(" + ")}) × ${num(k)} = ${rs(total)}.`,
        shortcut: `1/${num(d[0])} : 1/${num(d[1])} : 1/${num(d[2])} is not ${d.join(" : ")}. Multiply by the LCM first.`,
        check: (() => {
          const share = (i: number) => (total * (1 / d[i])) / (1 / d[0] + 1 / d[1] + 1 / d[2]);
          return near(share(0) - share(2), diff);
        })(),
      };
    },
  },
  {
    id: "broken-stone",
    level: 3,
    skill: "Broken stone, value by weight squared",
    make: (rng) => {
      const r = pick(rng, [[1, 2], [2, 3], [1, 3], [3, 4], [1, 4], [2, 5], [1, 2, 3], [2, 3, 5], [1, 3, 4], [1, 1, 2], [3, 3, 4]] as const);
      const t = r.reduce((s: number, v) => s + v, 0);
      const sq = r.reduce((s: number, v) => s + v * v, 0);
      const u = 100 * ri(rng, 4, 60);
      const V = t * t * u;
      const loss = (t * t - sq) * u;
      return {
        prompt: `The value of a diamond varies as the square of its weight. A diamond breaks into ${r.length === 2 ? "two" : "three"} pieces whose weights are in the ratio ${r.join(" : ")}. Because of this, ${rs(loss)} is lost. What was the value of the whole diamond?`,
        ...opts(rng, V, [sq * u, loss * 2, Math.round((loss * t * t) / sq), V + loss, V - u * t, V + u * t], rs),
        solution: `Let the weights be ${r.join(", ")} units. The whole weighs ${num(t)} units.\nValue before is ${num(t)}² = ${num(t * t)} blocks. Value after is ${r.map((v) => `${num(v)}²`).join(" + ")} = ${num(sq)} blocks.\nLoss = ${num(t * t)} − ${num(sq)} = ${num(t * t - sq)} blocks = ${rs(loss)}, so one block = ${rs(u)}.\nOriginal value = ${num(t * t)} × ${num(u)} = ${rs(V)}.`,
        shortcut: `Square the weights before adding, not after.`,
        check: near(V - r.reduce((s: number, v) => s + V * (v / t) ** 2, 0), loss),
      };
    },
  },
  {
    id: "boys-girls",
    level: 3,
    skill: "Ratio changes when some join or leave",
    make: (rng) => {
      for (;;) {
        const [p, q] = pick(rng, RATIOS);
        const k = ri(rng, 6, 25);
        const join = ri(rng, 4, 30);
        const leave = ri(rng, 3, 20);
        const B = p * k + join;
        const G = q * k - leave;
        if (G <= 0) continue;
        const later = ratio(B, G);
        const [r, s] = later.split(" : ").map(Number);
        if (r > 12 || s > 12) continue;
        const ans = p * k;
        const found: number[] = [];
        for (let j = 1; j <= 1000; j++) if ((p * j + join) * s === (q * j - leave) * r) found.push(p * j);
        return {
          prompt: `The numbers of boys and girls in a school are in the ratio ${p} : ${q}. Then ${join} more boys join and ${leave} girls leave. The ratio becomes ${later}. How many boys were there at first?`,
          ...opts(rng, ans, [q * k, B, ans + p, ans - p, G, ans + join]),
          solution: `Boys = ${num(p)}k and girls = ${num(q)}k.\nCross-multiply: ${num(s)} × (${num(p)}k + ${num(join)}) is equal to ${num(r)} × (${num(q)}k − ${num(leave)}).\nThis gives k = ${num(k)}.\nBoys at first = ${num(p)} × ${num(k)} = ${num(ans)}.`,
          shortcut: `Original boys must be a multiple of ${num(p)}. Test the options with the girls count.`,
          check: found.length === 1 && found[0] === ans,
        };
      }
    },
  },
  {
    id: "three-ages",
    level: 3,
    skill: "Ages of three from two ratios",
    make: (rng) => {
      for (;;) {
        const [p, q] = pick(rng, RATIOS);
        const [r, s] = pick(rng, RATIOS);
        if (q === r) continue;
        const L = lcm(q, r);
        const parts = [p * (L / q), L, s * (L / r)];
        const g = gcd(gcd(parts[0], parts[1]), parts[2]);
        const [a, b, c] = parts.map((v) => v / g);
        const k = ri(rng, 1, 5);
        if (c * k > 80 || a * k < 4 || b * k > 80 || a + b + c > 60) continue;
        const t = ri(rng, 3, 9);
        const T = (a + b + c) * k + 3 * t;
        const [x, y, z] = pick(rng, TRIOS);
        const ans = c * k;
        const found: number[] = [];
        for (let C = 1; C <= 120; C++) {
          const Bv = (C * r) / s;
          const Av = (Bv * p) / q;
          if (near(Av + Bv + C + 3 * t, T)) found.push(C);
        }
        return {
          prompt: `The present ages of ${x} and ${y} are in the ratio ${p} : ${q}, and those of ${y} and ${z} are in the ratio ${r} : ${s}. After ${t} years, the sum of the ages of all three will be ${T} years. What is the present age of ${z}?`,
          ...opts(rng, ans, [ans + t, a * k, b * k, Math.round((T * c) / (a + b + c)), ans - c, ans + c], unit("years")),
          solution: `Make ${y} the same in both ratios: ${x} : ${y} : ${z} = ${num(a)} : ${num(b)} : ${num(c)}.\nPresent sum = ${num(T)} − 3 × ${num(t)} = ${num(T - 3 * t)} years.\nOne block = ${num(T - 3 * t)} ÷ ${num(a + b + c)} = ${num(k)}.\n${z} = ${num(c)} × ${num(k)} = ${num(ans)} years.`,
          shortcut: `Three people each grow ${num(t)} years, so take away 3 × ${num(t)}, not ${num(t)}.`,
          check: found.length === 1 && found[0] === ans,
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/ratio-proportion" bank={bank} />;
}
