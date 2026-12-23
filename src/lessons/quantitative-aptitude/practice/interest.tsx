"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { near, num, opts, pct, pick, ri, rs, type Template } from "@/lib/practice";

/** Simple interest added one year at a time (used to check answers). */
function siByYear(p: number, r: number, years: number): number {
  let total = 0;
  for (let y = 0; y < years; y++) total += (p * r) / 100;
  return total;
}

/** Amount after compounding once for each rate in the list. */
function grow(p: number, rates: readonly number[]): number {
  return rates.reduce((a, r) => a + (a * r) / 100, p);
}

const yrs = (n: number) => (n === 1 ? "1 year" : `${num(n)} years`);

const NAMES = ["Kavya", "Ravi", "Sneha", "Imran", "Divya", "Arjun", "Meena", "Harpreet", "Joseph", "Lakshmi"];

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "simple-interest",
    level: 1,
    skill: "Simple interest",
    make: (rng) => {
      const P = 500 * ri(rng, 4, 40);
      const R = pick(rng, [4, 5, 6, 7, 8, 9, 10, 12]);
      const T = ri(rng, 2, 5);
      const si = (P * R * T) / 100;
      const name = pick(rng, NAMES);
      return {
        prompt: `${name} deposits ${rs(P)} at ${R}% per year simple interest. How much interest is earned in ${T} years?`,
        ...opts(rng, si, [(P * R) / 100, P + si, (P * R * (T + 1)) / 100, (P * R * (T - 1)) / 100, si + 100], rs),
        solution: `Interest for one year = ${num(R)}% of ${rs(P)} = ${rs((P * R) / 100)}.\nFor ${num(T)} years: ${num((P * R) / 100)} × ${num(T)} = ${rs(si)}.`,
        shortcut: `Total percent = ${num(R)} × ${num(T)} = ${num(R * T)}%. Take ${num(R * T)}% of ${rs(P)}.`,
        check: near(siByYear(P, R, T), si),
      };
    },
  },
  {
    id: "find-rate",
    level: 1,
    skill: "Rate from simple interest",
    make: (rng) => {
      const P = 500 * ri(rng, 4, 40);
      const R = pick(rng, [4, 5, 6, 7, 8, 9, 10, 12, 15]);
      const T = ri(rng, 2, 5);
      const si = (P * R * T) / 100;
      return {
        prompt: `A sum of ${rs(P)} earns ${rs(si)} as simple interest in ${T} years. What is the rate of interest per year?`,
        ...opts(rng, R, [R * T, R + 1, R - 1, R + 2, R + 3], pct),
        solution: `Interest for one year = ${num(si)} ÷ ${num(T)} = ${rs(si / T)}.\nRate = ${num(si / T)} ÷ ${num(P)} × 100 = ${num(R)}%.`,
        shortcut: `R = SI × 100 ÷ (P × T). Do not forget to divide by the ${num(T)} years.`,
        check: near(siByYear(P, R, T), si),
      };
    },
  },
  {
    id: "find-time",
    level: 1,
    skill: "Time from simple interest",
    make: (rng) => {
      const P = 500 * ri(rng, 4, 40);
      const R = pick(rng, [4, 5, 6, 8, 9, 10, 12]);
      const T = ri(rng, 2, 8);
      const si = (P * R * T) / 100;
      return {
        prompt: `In how many years will ${rs(P)} earn ${rs(si)} as simple interest at ${R}% per year?`,
        ...opts(rng, T, [T + 1, T - 1, T + 2, T * 2, T + 3], yrs),
        solution: `Interest for one year = ${num(R)}% of ${rs(P)} = ${rs((P * R) / 100)}.\nYears = ${num(si)} ÷ ${num((P * R) / 100)} = ${num(T)}, so the answer is ${yrs(T)}.`,
        shortcut: `T = SI × 100 ÷ (P × R).`,
        check: near(siByYear(P, R, T), si),
      };
    },
  },
  {
    id: "amount-si",
    level: 1,
    skill: "Amount at simple interest",
    make: (rng) => {
      const P = 1000 * ri(rng, 3, 40);
      const R = pick(rng, [5, 6, 7, 8, 9, 10, 11, 12]);
      const T = ri(rng, 2, 5);
      const si = (P * R * T) / 100;
      const A = P + si;
      const name = pick(rng, NAMES);
      return {
        prompt: `${name} borrows ${rs(P)} at ${R}% per year simple interest. How much must be paid back in all after ${T} years?`,
        ...opts(rng, A, [si, P + (P * R) / 100, A + 1000, A - 500, P + (P * R * (T + 1)) / 100], rs),
        solution: `Interest = ${num(P)} × ${num(R)} × ${num(T)} ÷ 100 = ${rs(si)}.\nAmount = ${num(P)} + ${num(si)} = ${rs(A)}.`,
        shortcut: `Amount = principal + interest. The question asks for the whole money, not only the interest.`,
        check: near(P + siByYear(P, R, T), A),
      };
    },
  },
  {
    id: "compound-two-years",
    level: 1,
    skill: "Compound interest for 2 years",
    make: (rng) => {
      const P = 2500 * ri(rng, 2, 20);
      const R = pick(rng, [4, 8, 10, 12, 20]);
      const A = (P * (100 + R) * (100 + R)) / 10000;
      const ci = A - P;
      return {
        prompt: `Find the compound interest on ${rs(P)} for 2 years at ${R}% per year, compounded yearly.`,
        ...opts(rng, ci, [(2 * P * R) / 100, A, (P * R) / 100, ci + 100, ci - 100], rs),
        solution: `Year 1 interest = ${num(R)}% of ${rs(P)} = ${rs((P * R) / 100)}.\nNew sum = ${num(P)} + ${num((P * R) / 100)} = ${rs(P + (P * R) / 100)}.\nYear 2 interest = ${num(R)}% of ${rs(P + (P * R) / 100)} = ${rs(ci - (P * R) / 100)}.\nTotal = ${num((P * R) / 100)} + ${num(ci - (P * R) / 100)} = ${rs(ci)}.`,
        shortcut: `Percent for two years together: ${num(R)} + ${num(R)} + ${num(R)} × ${num(R)}/100 = ${num(2 * R + (R * R) / 100)}% of the sum.`,
        check: near(grow(P, [R, R]) - P, ci),
      };
    },
  },
  {
    id: "find-principal",
    level: 1,
    skill: "Principal from simple interest",
    make: (rng) => {
      const P = 500 * ri(rng, 6, 40);
      const R = pick(rng, [4, 5, 6, 8, 9, 10, 12]);
      const T = ri(rng, 2, 5);
      const si = (P * R * T) / 100;
      return {
        prompt: `A sum lent at ${R}% per year simple interest earns ${rs(si)} in ${T} years. What is the sum?`,
        ...opts(rng, P, [(si * 100) / R, P + si, (si * 100) / T, P + 500, P - 500], rs),
        solution: `Interest for ${num(T)} years is ${num(R)} × ${num(T)} = ${num(R * T)}% of the sum.\nSo ${num(R * T)}% = ${rs(si)}.\nSum = ${num(si)} × 100 ÷ ${num(R * T)} = ${rs(P)}.`,
        shortcut: `P = SI × 100 ÷ (R × T).`,
        check: near(siByYear(P, R, T), si),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "difference-two-years",
    level: 2,
    skill: "Sum from CI minus SI (2 years)",
    make: (rng) => {
      const R = pick(rng, [4, 5, 8, 10, 12, 15, 20]);
      const P = 2500 * ri(rng, 2, 24);
      const D = (P * R * R) / 10000;
      return {
        prompt: `The difference between the compound interest and the simple interest on a sum for 2 years at ${R}% per year is ${rs(D)}. What is the sum?`,
        ...opts(rng, P, [(D * 100) / R, (D * 100) / (2 * R), P * 2, P / 2, P + 2500], rs),
        solution: `The extra in CI is the interest on the first year's interest.\nThat is ${num(R)}% of ${num(R)}% of the sum = ${num((R * R) / 100, 4)}% of the sum.\nSum = ${num(D)} × 100 ÷ ${num((R * R) / 100, 4)} = ${rs(P)}.`,
        shortcut: `Difference for 2 years = P × (R/100)².`,
        check: near(grow(P, [R, R]) - P - siByYear(P, R, 2), D),
      };
    },
  },
  {
    id: "times-itself",
    level: 2,
    skill: "Sum becomes n times (SI)",
    make: (rng) => {
      for (;;) {
        const m = pick(rng, [2, 3]);
        const t = ri(rng, 5, 24);
        const n = ri(rng, m + 1, 7);
        const ans = ((n - 1) * t) / (m - 1);
        const R = (100 * (m - 1)) / t;
        if (!Number.isInteger(ans) || ans > 45 || R < 4 || R > 20) continue;
        // Count year by year until a sum of 100 has grown to n times.
        let years = 0;
        let a = 100;
        while (a < 100 * n - 1e-6) {
          a += R;
          years++;
        }
        return {
          prompt: `At simple interest, a sum of money becomes ${m} times itself in ${t} years. In how many years will it become ${n} times itself at the same rate?`,
          ...opts(rng, ans, [(n * t) / m, n * t, (n - 1) * t, ans + t, ans - t, ans + 2], yrs),
          solution: `${num(m)} times means the interest is ${m === 2 ? "equal to the sum" : "twice the sum"}, earned in ${num(t)} years.\n${num(n)} times needs interest equal to ${num(n - 1)} times the sum.\nTime = ${num(t)} × ${num(n - 1)} ÷ ${num(m - 1)} = ${num(ans)}, so the answer is ${yrs(ans)}.`,
          shortcut: `At SI compare the interest (times − 1), not the times: (${num(n)} − 1) ÷ (${num(m)} − 1) × ${num(t)}.`,
          check: years === ans,
        };
      }
    },
  },
  {
    id: "two-amounts",
    level: 2,
    skill: "Two amounts at simple interest",
    make: (rng) => {
      const P = 1000 * ri(rng, 4, 30);
      const R = pick(rng, [5, 6, 8, 10, 12]);
      const t1 = ri(rng, 2, 3);
      const t2 = t1 + ri(rng, 2, 3);
      const one = (P * R) / 100;
      const A1 = P + one * t1;
      const A2 = P + one * t2;
      return {
        prompt: `At simple interest, a sum amounts to ${rs(A1)} in ${t1} years and to ${rs(A2)} in ${t2} years. What is the sum?`,
        ...opts(rng, P, [A1 - (A2 - A1), A1 - one, P + one, P - one, A1 - one * (t1 + 1)], rs),
        solution: `Extra ${num(t2 - t1)} years give ${num(A2)} − ${num(A1)} = ${rs(A2 - A1)}.\nOne year's interest = ${num(A2 - A1)} ÷ ${num(t2 - t1)} = ${rs(one)}.\nSum = ${num(A1)} − ${num(one)} × ${num(t1)} = ${rs(P)}.`,
        shortcut: `The gap between two SI amounts is pure interest. Find one year's share and walk back ${num(t1)} years.`,
        check: near(P + siByYear(P, R, t1), A1) && near(P + siByYear(P, R, t2), A2),
      };
    },
  },
  {
    id: "consecutive-amounts",
    level: 2,
    skill: "Rate from two CI amounts",
    make: (rng) => {
      const [R, base] = pick(rng, [[4, 15625], [5, 8000], [8, 15625], [10, 1000], [12, 15625], [15, 8000], [20, 1000]] as const);
      const P = base >= 8000 ? base * ri(rng, 1, 4) : 5000 * ri(rng, 1, 8);
      const n = pick(rng, [2, 1]);
      const X = grow(P, Array(n).fill(R));
      const Y = grow(P, Array(n + 1).fill(R));
      return {
        prompt: `A sum at compound interest (compounded yearly) amounts to ${rs(X)} after ${yrs(n)} and ${rs(Y)} after ${n + 1} years. What is the rate per year?`,
        ...opts(rng, R, [((Y - X) / Y) * 100, ((Y - P) / P / (n + 1)) * 100, R + 1, R - 1, R + 2], pct),
        solution: `The interest in the next year is earned on the earlier amount.\nInterest = ${num(Y)} − ${num(X)} = ${rs(Y - X)}.\nRate = ${num(Y - X)} ÷ ${num(X)} × 100 = ${num(R)}%.`,
        shortcut: `Divide the rise by the EARLIER amount, never by the later one.`,
        check: near(X * (1 + R / 100), Y),
      };
    },
  },
  {
    id: "half-yearly",
    level: 2,
    skill: "Half-yearly compounding",
    make: (rng) => {
      const [R, base, hi] = pick(rng, [[8, 15625, 4], [10, 8000, 6], [12, 5000, 16], [20, 2000, 30]] as const);
      const P = base * ri(rng, 1, hi);
      const h = R / 2;
      const A = grow(P, [h, h, h]);
      const ci = A - P;
      return {
        prompt: `Find the compound interest on ${rs(P)} at ${R}% per year for 18 months, compounded half-yearly.`,
        ...opts(rng, ci, [(P * R * 1.5) / 100, grow(P, [h, h]) - P, A, grow(P, [R, h]) - P, (P * R) / 100], rs),
        solution: `Half-yearly rate = ${num(R)} ÷ 2 = ${num(h)}%. In 18 months there are 3 half-years.\nAmount = ${num(P)} × ${num(1 + h / 100)} × ${num(1 + h / 100)} × ${num(1 + h / 100)} = ${rs(A)}.\nInterest = ${num(A)} − ${num(P)} = ${rs(ci)}.`,
        shortcut: `Halve the rate and double the number of periods.`,
        check: near(P * Math.pow(1 + R / 200, 3) - P, ci),
      };
    },
  },
  {
    id: "two-parts",
    level: 2,
    skill: "Money lent in two parts",
    make: (rng) => {
      const r1 = pick(rng, [5, 6, 7, 8]);
      const r2 = r1 + pick(rng, [2, 3, 4, 5]);
      const x = 1000 * ri(rng, 2, 20);
      const y = 1000 * ri(rng, 2, 20);
      const total = x + y;
      const I = (x * r1) / 100 + (y * r2) / 100;
      const name = pick(rng, NAMES);
      return {
        prompt: `${name} lends ${rs(total)} in two parts, one at ${r1}% and the other at ${r2}% per year simple interest. The total interest for one year is ${rs(I)}. How much is lent at ${r1}%?`,
        ...opts(rng, x, [y, total / 2, x + 1000, x - 1000, x + 2000], rs),
        solution: `If all of it earned ${num(r2)}%, the interest would be ${rs((total * r2) / 100)}.\nShortfall = ${num((total * r2) / 100)} − ${num(I)} = ${rs((total * r2) / 100 - I)}.\nEach part at ${num(r1)}% loses ${num(r2 - r1)}%, so that part = ${num((total * r2) / 100 - I)} × 100 ÷ ${num(r2 - r1)} = ${rs(x)}.`,
        shortcut: `Alligation: overall rate between ${num(r1)}% and ${num(r2)}% gives the ratio of the two parts.`,
        check: near(siByYear(x, r1, 1) + siByYear(total - x, r2, 1), I),
      };
    },
  },
  {
    id: "rate-gap",
    level: 2,
    skill: "Higher rate gives more interest",
    make: (rng) => {
      const d = pick(rng, [1, 2, 3, 4]);
      const T = ri(rng, 2, 5);
      const P = 500 * ri(rng, 6, 60);
      const extra = (P * d * T) / 100;
      return {
        prompt: `A sum is lent at simple interest for ${T} years. Had the rate been ${d}% per year higher, it would have earned ${rs(extra)} more. What is the sum?`,
        ...opts(rng, P, [(extra * 100) / d, (extra * 100) / T, P + 500, P - 500, P * 2], rs),
        solution: `${num(d)}% more every year for ${num(T)} years = ${num(d)} × ${num(T)} = ${num(d * T)}% of the sum.\nSo ${num(d * T)}% = ${rs(extra)}.\nSum = ${num(extra)} × 100 ÷ ${num(d * T)} = ${rs(P)}.`,
        shortcut: `You do not need the actual rate. Only the extra percent × years matters.`,
        check: near(siByYear(P, 6 + d, T) - siByYear(P, 6, T), extra),
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "difference-three-years",
    level: 3,
    skill: "Sum from CI minus SI (3 years)",
    make: (rng) => {
      const [R, base, hi] = pick(rng, [[4, 15625, 8], [5, 8000, 15], [8, 15625, 6], [10, 1000, 60], [15, 8000, 10], [20, 1000, 50]] as const);
      const P = base * ri(rng, base === 1000 ? 5 : 1, hi);
      const D = grow(P, [R, R, R]) - P - siByYear(P, R, 3);
      const factor = ((R * R) / 10000) * (3 + R / 100);
      return {
        prompt: `On a certain sum, compound interest (compounded yearly) exceeds simple interest by ${rs(D)} in 3 years at ${R}% per year. What is the sum?`,
        ...opts(rng, P, [Math.round((D * 10000) / (R * R)), Math.round((D * 10000) / (3 * R * R)), P + base, P - base, P * 2], rs),
        solution: `For 3 years, CI − SI = P × (R/100)² × (3 + R/100).\nHere (R/100)² = ${num((R * R) / 10000, 4)} and 3 + R/100 = ${num(3 + R / 100)}.\nSo the difference is ${num(100 * factor, 4)}% of the sum.\nSum = ${num(D)} × 100 ÷ ${num(100 * factor, 4)} = ${rs(P)}.`,
        shortcut: `Do not stop at P(R/100)²: that is the 2-year formula. Multiply by (3 + R/100) as well.`,
        check: near(P * Math.pow(1 + R / 100, 3) - P - (3 * P * R) / 100, D),
      };
    },
  },
  {
    id: "two-instalments",
    level: 3,
    skill: "Two equal yearly instalments",
    make: (rng) => {
      // (100 + R)/100 = p/q gives instalment p²k and loan q(p + q)k.
      const [R, p, q] = pick(rng, [[4, 26, 25], [5, 21, 20], [8, 27, 25], [10, 11, 10], [15, 23, 20], [20, 6, 5]] as const);
      for (;;) {
        const k = 5 * ri(rng, 1, 200);
        const x = p * p * k;
        const L = q * (p + q) * k;
        if (L < 10000 || L > 200000) continue;
        const name = pick(rng, NAMES);
        let owed = L;
        for (let year = 0; year < 2; year++) owed = grow(owed, [R]) - x;
        return {
          prompt: `${name} takes a loan of ${rs(L)} at ${R}% per year compound interest and repays it in two equal yearly instalments, at the end of year 1 and year 2. What is each instalment?`,
          ...opts(rng, x, [(L + siByYear(L, R, 2)) / 2, grow(L, [R, R]) / 2, grow(L / 2, [R]), L / 2 + siByYear(L, R, 1), x + 500], rs),
          solution: `Today's value of the two payments must equal the loan.\nLet each be x. With m = ${num(p)}/${num(q)}: x/m + x/m² = ${num(L)}.\nThis gives x × ${num(q * (p + q))}/${num(p * p)} = ${num(L)}.\nx = ${num(L)} × ${num(p * p)} ÷ ${num(q * (p + q))} = ${rs(x)}.`,
          shortcut: `Check an option forward: add one year's interest, pay, add interest again, pay. The balance must become zero.`,
          check: near(owed, 0),
        };
      }
    },
  },
  {
    id: "compound-times",
    level: 3,
    skill: "Sum becomes n times (CI)",
    make: (rng) => {
      const m = pick(rng, [2, 3]);
      const k = m === 2 ? pick(rng, [3, 4]) : pick(rng, [2, 3]);
      const t = m === 2 ? ri(rng, 4, 12) : ri(rng, 8, 14);
      const n = m ** k;
      const ans = k * t;
      const yearly = Math.pow(m, 1 / t);
      let years = 0;
      for (let a = 1; a < n - 1e-6; a *= yearly) years++;
      return {
        prompt: `A sum at compound interest, compounded yearly, becomes ${m} times itself in ${t} years. In how many years will it become ${n} times itself at the same rate?`,
        ...opts(rng, ans, [((n - 1) * t) / (m - 1), (n * t) / m, ans + t, ans - t, n * t], yrs),
        solution: `At compound interest the sum is multiplied by ${num(m)} every ${num(t)} years.\n${num(n)} is ${Array(k).fill(m).join(" × ")}, so the sum must be multiplied by ${num(m)} exactly ${num(k)} times.\nTime = ${num(k)} × ${num(t)} = ${num(ans)}, so the answer is ${yrs(ans)}.`,
        shortcut: `CI works with powers: ${num(n)} = ${num(m)} to the power ${num(k)}, so time = ${num(k)} × ${num(t)}. The SI method does not work here.`,
        check: years === ans,
      };
    },
  },
  {
    id: "changing-rates",
    level: 3,
    skill: "Different rate each year",
    make: (rng) => {
      const rates = pick(rng, [[4, 5, 10], [5, 8, 10], [5, 10, 12], [8, 10, 15], [5, 10, 20], [4, 10, 15], [10, 12, 15], [5, 6, 10]] as const);
      const [a, b, c] = rates;
      const P = 5000 * ri(rng, 2, 20);
      const A = grow(P, rates);
      return {
        prompt: `A sum is invested at compound interest at ${a}% in the first year, ${b}% in the second year and ${c}% in the third year. It amounts to ${rs(A)} after 3 years. What was the sum?`,
        ...opts(rng, P, [Math.round((A * 100) / (100 + a + b + c)), Math.round((A * (100 - a - b - c)) / 100), P + 5000, P - 5000, P + 2500], rs),
        solution: `Each year multiplies the money: × ${num(1 + a / 100)}, then × ${num(1 + b / 100)}, then × ${num(1 + c / 100)}.\nTogether that is × ${num((1 + a / 100) * (1 + b / 100) * (1 + c / 100), 4)}.\nSum = ${num(A)} ÷ ${num((1 + a / 100) * (1 + b / 100) * (1 + c / 100), 4)} = ${rs(P)}.`,
        shortcut: `Never add the three rates. Test an option by growing it year by year.`,
        check: near(P * (1 + a / 100) * (1 + b / 100) * (1 + c / 100), A),
      };
    },
  },
  {
    id: "borrow-and-lend",
    level: 3,
    skill: "Borrow at SI, lend at CI",
    make: (rng) => {
      const r1 = pick(rng, [5, 6, 8, 10]);
      const r2 = r1 + pick(rng, [2, 4, 5]);
      const P = 2500 * ri(rng, 4, 40);
      const paid = (2 * P * r1) / 100;
      const got = (P * ((100 + r2) * (100 + r2) - 10000)) / 10000;
      const gain = got - paid;
      const percent = 2 * r2 + (r2 * r2) / 100 - 2 * r1;
      const name = pick(rng, NAMES);
      return {
        prompt: `${name} borrows a sum at ${r1}% per year simple interest and lends the same sum at ${r2}% per year compound interest (compounded yearly). After 2 years the gain is ${rs(gain)}. What is the sum?`,
        ...opts(rng, P, [Math.round((gain * 100) / (2 * (r2 - r1))), Math.round((gain * 100) / (r2 - r1)), P + 2500, P - 2500, P * 2], rs),
        solution: `Interest paid for 2 years = 2 × ${num(r1)} = ${num(2 * r1)}% of the sum.\nInterest received = ${num(r2)} + ${num(r2)} + ${num(r2)} × ${num(r2)}/100 = ${num(2 * r2 + (r2 * r2) / 100)}% of the sum.\nGain = ${num(2 * r2 + (r2 * r2) / 100)} − ${num(2 * r1)} = ${num(percent)}% of the sum.\nSum = ${num(gain)} × 100 ÷ ${num(percent)} = ${rs(P)}.`,
        shortcut: `Work in percent of the sum: CI percent minus SI percent.`,
        check: near(grow(P, [r2, r2]) - P - siByYear(P, r1, 2), gain),
      };
    },
  },
  {
    id: "si-ci-pair",
    level: 3,
    skill: "Sum from SI and CI values",
    make: (rng) => {
      const R = pick(rng, [4, 5, 6, 8, 10, 12, 15]);
      const P = 2500 * ri(rng, 2, 30);
      const si = (2 * P * R) / 100;
      const ci = si + (P * R * R) / 10000;
      return {
        prompt: `For the same sum, rate and time of 2 years, the simple interest is ${rs(si)} and the compound interest (compounded yearly) is ${rs(ci)}. What is the sum?`,
        ...opts(rng, P, [P * 2, P / 2, P + 2500, P - 2500, P + 5000], rs),
        solution: `One year's SI = ${num(si)} ÷ 2 = ${rs(si / 2)}.\nThe extra ${num(ci)} − ${num(si)} = ${rs(ci - si)} is interest on that ${rs(si / 2)}.\nRate = ${num(ci - si)} ÷ ${num(si / 2)} × 100 = ${num(R)}%.\nSum = ${num(si / 2)} × 100 ÷ ${num(R)} = ${rs(P)}.`,
        shortcut: `R = 200 × (CI − SI) ÷ SI, then P = SI × 100 ÷ (2R).`,
        check: near(siByYear(P, R, 2), si) && near(grow(P, [R, R]) - P, ci),
      };
    },
  },
  {
    id: "depreciation-sale",
    level: 3,
    skill: "Value falls, then sold",
    make: (rng) => {
      const d = pick(rng, [5, 10, 20]);
      const g = pick(rng, [10, 20, 25]);
      const C = 8000 * ri(rng, 5, 40);
      const value = grow(C, [-d, -d]);
      const sp = grow(value, [g]);
      const item = pick(rng, ["machine", "printing press", "generator", "tractor"]);
      return {
        prompt: `The value of a ${item} falls by ${d}% every year. After 2 years the owner sells it for ${rs(sp)}, which is ${g}% more than its value at that time. What was it bought for?`,
        ...opts(rng, C, [Math.round((sp * 100) / (100 + g - 2 * d)), Math.round((sp * 100) / (100 + g)), Math.round(grow(sp, [d, d])), C + 8000, C - 8000], rs),
        solution: `Value after 2 years = ${rs(sp)} × 100 ÷ ${num(100 + g)} = ${rs(value)}.\nEach year the value becomes ${num(1 - d / 100)} of what it was.\nPrice bought = ${num(value)} ÷ (${num(1 - d / 100)} × ${num(1 - d / 100)}) = ${rs(C)}.`,
        shortcut: `Go back step by step: first remove the profit, then undo each year's fall by dividing.`,
        check: near(C * (1 - d / 100) * (1 - d / 100) * (1 + g / 100), sp),
      };
    },
  },
  {
    id: "equal-at-eighteen",
    level: 3,
    skill: "Split so that amounts are equal",
    make: (rng) => {
      const [R, p, q] = pick(rng, [[4, 26, 25], [5, 21, 20], [10, 11, 10], [20, 6, 5]] as const);
      for (;;) {
        const k = 10 * ri(rng, 1, 400);
        const elder = p * p * k;
        const younger = q * q * k;
        const total = elder + younger;
        if (total < 40000 || total > 1500000) continue;
        const age = pick(rng, [14, 15, 16]);
        const n = 18 - age;
        return {
          prompt: `A father divides ${rs(total)} between a daughter aged ${age} and a son aged ${age - 2}. Each share earns ${R}% per year compound interest (compounded yearly), and both get the same amount on reaching 18. What is the daughter's share?`,
          ...opts(rng, elder, [younger, total / 2, Math.round((total * (100 + 2 * R)) / (200 + 2 * R)), Math.round((total * (100 + R)) / (200 + R)), elder + 10000], rs),
          solution: `The daughter's money grows for ${num(n)} years and the son's for ${num(n + 2)} years, so the daughter must start with what the son's share grows to in 2 years.\nDaughter : son = (${num(p)}/${num(q)})² : 1 = ${num(p * p)} : ${num(q * q)}.\nDaughter's share = ${num(total)} × ${num(p * p)} ÷ (${num(p * p)} + ${num(q * q)}) = ${rs(elder)}.`,
          shortcut: `The elder child has less time, so must get MORE. Ratio = (1 + R/100) raised to the difference of the ages.`,
          check: near(grow(elder, Array(n).fill(R)), grow(total - elder, Array(n + 2).fill(R))),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/interest" bank={bank} />;
}
