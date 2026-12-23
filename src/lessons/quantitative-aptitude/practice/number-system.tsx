"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { gcd, lcm, num, opts, pick, ri, sample, shuffle, type Rng, type Template } from "@/lib/practice";

/** Digit sum of a number written as a string. */
const digitSum = (s: string) => [...s].reduce((t, c) => t + Number(c), 0);
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const CYCLES: Record<number, number[]> = { 2: [2, 4, 8, 6], 3: [3, 9, 7, 1], 4: [4, 6], 7: [7, 9, 3, 1], 8: [8, 4, 2, 6], 9: [9, 1] };
/** Last digit of a^n by multiplying one step at a time. */
const lastDigit = (a: number, n: number) => powMod(a, n, 10);
function powMod(a: number, n: number, m: number): number {
  let r = 1;
  for (let i = 0; i < n; i++) r = (r * (a % m)) % m;
  return r;
}
const factorsOf = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
function factorial(n: number): bigint {
  let f = BigInt(1);
  for (let i = 2; i <= n; i++) f *= BigInt(i);
  return f;
}
/** How many times k divides n!, by dividing the real factorial again and again. */
function timesDivides(n: number, k: number): number {
  let f = factorial(n);
  const d = BigInt(k);
  let c = 0;
  while (f % d === BigInt(0)) {
    f /= d;
    c++;
  }
  return c;
}
/** [n/p] + [n/p²] + ... with the working written out. */
function legendre(n: number, p: number): { total: number; line: string } {
  const parts: number[] = [];
  for (let q = p; q <= n; q *= p) parts.push(Math.floor(n / q));
  const total = parts.reduce((a, b) => a + b, 0);
  return { total, line: parts.length > 1 ? `${parts.join(" + ")} = ${total}` : `${total}` };
}
const digitOpts = (rng: Rng, correct: number, wrong: number[]) => opts(rng, correct, wrong.filter((w) => w >= 0 && w <= 9), undefined, { allowZero: true });

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "missing-9",
    level: 1,
    skill: "Missing digit for 9",
    make: (rng) => {
      for (;;) {
        const head = String(ri(rng, 12, 989));
        const tail = String(ri(rng, 10, 99));
        const s = digitSum(head + tail);
        const d = (9 - (s % 9)) % 9;
        if (d === 0) continue;
        const next = s + d;
        return {
          prompt: `Which digit should replace ? so that the number ${head}?${tail} is divisible by 9?`,
          ...digitOpts(rng, d, [9 - d, (3 - (s % 3)) % 3, s % 9, d + 1, d - 1, d + 3]),
          solution: `Add the known digits: ${[...(head + tail)].join(" + ")} = ${s}.\nThe next multiple of 9 is ${next}.\nMissing digit = ${next} − ${s} = ${d}.`,
          shortcut: `Keep the digit sum only. The missing digit tops it up to the next multiple of 9.`,
          check: DIGITS.filter((x) => Number(`${head}${x}${tail}`) % 9 === 0).join() === String(d),
        };
      }
    },
  },
  {
    id: "unit-product",
    level: 1,
    skill: "Unit digit of a product",
    make: (rng) => {
      for (;;) {
        const [a, b, c] = [ri(rng, 112, 989), ri(rng, 112, 989), ri(rng, 12, 98)];
        const [x, y, z] = [a % 10, b % 10, c % 10];
        const xy = x * y;
        const u = ((xy % 10) * z) % 10;
        if (!x || !y || !z || u === 0) continue;
        return {
          prompt: `What is the unit digit of ${a} × ${b} × ${c}?`,
          ...digitOpts(rng, u, [(x + y + z) % 10, xy % 10, 10 - u, (u + 2) % 10, (u + 4) % 10]),
          solution: `Only the last digits matter: ${x}, ${y} and ${z}.\n${x} × ${y} = ${xy}, which ends in ${xy % 10}.\n${xy % 10} × ${z} = ${(xy % 10) * z}, so the unit digit is ${u}.`,
          shortcut: `Never multiply the full numbers. Keep one digit after every step.`,
          check: (a * b * c) % 10 === u,
        };
      }
    },
  },
  {
    id: "place-face",
    level: 1,
    skill: "Place value and face value",
    make: (rng) => {
      const digits = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 5);
      const i = ri(rng, 0, 3);
      const d = digits[i];
      const place = 10 ** (4 - i);
      const pv = d * place;
      const s = digits.join("");
      return {
        prompt: `In the number ${s}, what is the difference between the place value and the face value of the digit ${d}?`,
        ...opts(rng, pv - d, [pv, pv + d, place - d, d * (place / 10) - d, d * place * 10 - d]),
        solution: `The digit ${d} stands in the ${num(place)}s place.\nPlace value = ${d} × ${num(place)} = ${num(pv)}. Face value = ${d}.\nDifference = ${num(pv)} − ${d} = ${num(pv - d)}.`,
        shortcut: `Face value is the digit itself. Place value is the digit with zeros for every place to its right.`,
        check: Number(d + "0".repeat(s.length - 1 - s.indexOf(String(d)))) - d === pv - d,
      };
    },
  },
  {
    id: "series-sum",
    level: 1,
    skill: "Sum of first n numbers",
    make: (rng) => {
      const n = ri(rng, 12, 60);
      const kind = pick(rng, ["natural", "odd", "even"] as const);
      const natural = (n * (n + 1)) / 2;
      const ans = kind === "natural" ? natural : kind === "odd" ? n * n : n * (n + 1);
      let brute = 0;
      for (let k = 1; k <= n; k++) brute += kind === "natural" ? k : kind === "odd" ? 2 * k - 1 : 2 * k;
      const work =
        kind === "natural" ? `Sum = n × (n + 1) ÷ 2.\n${n} × ${n + 1} ÷ 2 = ${num(ans)}.` : kind === "odd" ? `The sum of the first n odd numbers is n × n.\n${n} × ${n} = ${num(ans)}.` : `The sum of the first n even numbers is n × (n + 1).\n${n} × ${n + 1} = ${num(ans)}.`;
      return {
        prompt: `What is the sum of the first ${n} ${kind} numbers?`,
        ...opts(rng, ans, [natural, n * n, n * (n + 1), ans + n, ans - n].filter((v) => v !== ans)),
        solution: work,
        shortcut: `Natural: n(n+1)/2. Even: n(n+1). Odd: n².`,
        check: brute === ans,
      };
    },
  },
  {
    id: "count-multiples",
    level: 1,
    skill: "Counting multiples",
    make: (rng) => {
      const k = pick(rng, [6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17]);
      const N = ri(rng, 15, 90) * 10;
      const c = Math.floor(N / k);
      let brute = 0;
      for (let i = 1; i <= N; i++) if (i % k === 0) brute++;
      return {
        prompt: `How many numbers from 1 to ${num(N)} are multiples of ${k}?`,
        ...opts(rng, c, [c + 1, c - 1, c + 2, c - 2, c + 10]),
        solution: `Count = whole number part of ${num(N)} ÷ ${k}.\n${k} × ${c} = ${num(k * c)}, and the next multiple ${num(k * (c + 1))} is bigger than ${num(N)}.\nSo there are ${c} multiples.`,
        shortcut: `Divide and drop the remainder. Do not round up.`,
        check: brute === c,
      };
    },
  },
  {
    id: "plain-remainder",
    level: 1,
    skill: "Remainder of a division",
    make: (rng) => {
      const d = pick(rng, [7, 11, 13, 17, 19, 23]);
      const q = ri(rng, 40, 400);
      const r = ri(rng, 1, d - 1);
      const N = d * q + r;
      let left = N;
      while (left >= d) left -= d;
      return {
        prompt: `A shopkeeper has ${num(N)} sweets and packs them in boxes of ${d}. How many sweets are left over after filling as many boxes as possible?`,
        ...opts(rng, r, [d - r, r + 1, r - 1, r + 2, r + 10], undefined),
        solution: `${d} × ${q} = ${num(d * q)}.\nLeft over = ${num(N)} − ${num(d * q)} = ${r}.`,
        shortcut: `Subtract the nearest smaller multiple of ${d}. The remainder is always less than ${d}.`,
        check: left === r,
      };
    },
  },
  {
    id: "least-add",
    level: 1,
    skill: "Least number to add or subtract",
    make: (rng) => {
      const k = pick(rng, [13, 17, 19, 23, 29, 37]);
      const q = ri(rng, 30, 250);
      const r = ri(rng, 2, k - 2);
      const N = k * q + r;
      const add = rng() < 0.5;
      const ans = add ? k - r : r;
      let brute = 0;
      while ((add ? N + brute : N - brute) % k !== 0) brute++;
      return {
        prompt: `What is the least number that must be ${add ? "added to" : "subtracted from"} ${num(N)} to make it exactly divisible by ${k}?`,
        ...opts(rng, ans, [k - ans, ans + 1, ans - 1, ans + k, ans + 2]),
        solution: `${k} × ${q} = ${num(k * q)}, so the remainder is ${num(N)} − ${num(k * q)} = ${r}.\n${add ? `We must add ${k} − ${r} = ${ans}.` : `Take this remainder away, so subtract ${ans}.`}`,
        shortcut: `To add: divisor − remainder. To subtract: the remainder itself.`,
        check: brute === ans,
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "unit-power",
    level: 2,
    skill: "Unit digit of a big power",
    make: (rng) => {
      for (;;) {
        const x = pick(rng, [2, 3, 7, 8]);
        const y = pick(rng, [2, 3, 4, 7, 8, 9]);
        const a = 10 * ri(rng, 1, 9) + x;
        const b = 10 * ri(rng, 1, 9) + y;
        const m = ri(rng, 23, 199);
        const n = ri(rng, 23, 199);
        const u = lastDigit(x, m);
        const v = lastDigit(y, n);
        const ans = (u + v) % 10;
        const at = (d: number, p: number) => CYCLES[d][(p - 1) % CYCLES[d].length];
        const line = (d: number, p: number) => {
          const c = CYCLES[d];
          const r = p % c.length;
          return `Last digits of powers of ${d} repeat as ${c.join(", ")}. ${p} ÷ ${c.length} leaves remainder ${r}, so take ${r === 0 ? "the last digit of the cycle" : `digit number ${r} of the cycle`}: ${at(d, p)}.`;
        };
        if (x === y) continue;
        return {
          prompt: `What is the unit digit of ${a}^${m} + ${b}^${n}?`,
          ...digitOpts(rng, ans, [(u * v) % 10, (x + y) % 10, (CYCLES[x][m % CYCLES[x].length] + v) % 10, (ans + 2) % 10, (ans + 4) % 10, (ans + 6) % 10]),
          solution: `${line(x, m)}\n${line(y, n)}\n${u} + ${v} = ${u + v}, so the unit digit is ${ans}.`,
          shortcut: `Divide the power by the cycle length. Remainder 0 means the last digit of the cycle.`,
          check: at(x, m) === u && at(y, n) === v,
        };
      }
    },
  },
  {
    id: "missing-8-11",
    level: 2,
    skill: "Missing digit for 8 or 11",
    make: (rng) => {
      for (;;) {
        if (rng() < 0.5) {
          const head = String(ri(rng, 123, 989));
          const h = ri(rng, 1, 9);
          const u = 2 * ri(rng, 0, 4);
          const fits = DIGITS.filter((t) => (100 * h + 10 * t + u) % 8 === 0);
          if (fits.length !== 1) continue;
          const d = fits[0];
          const last = 100 * h + 10 * d + u;
          return {
            prompt: `Which digit should replace ? so that ${head}${h}?${u} is divisible by 8?`,
            ...digitOpts(rng, d, [(d + 2) % 10, (d + 4) % 10, (d + 5) % 10, d + 1, d - 1]),
            solution: `For 8, only the last three digits matter: ${h}?${u}.\nTry the digits: ${last} ÷ 8 = ${last / 8} exactly.\nNo other digit works, so ? = ${d}.`,
            shortcut: `Put each option into the last three digits and divide by 8.`,
            check: DIGITS.filter((x) => Number(`${head}${h}${x}${u}`) % 8 === 0).join() === String(d),
          };
        }
        const s = String(ri(rng, 10000, 99999));
        const at = ri(rng, 1, 4);
        const make = (x: number) => s.slice(0, at) + x + s.slice(at);
        const fits = DIGITS.filter((x) => Number(make(x)) % 11 === 0);
        if (fits.length !== 1) continue;
        const d = fits[0];
        const full = make(d);
        const rev = [...full].reverse().map(Number);
        const odd = rev.filter((_, i) => i % 2 === 0);
        const even = rev.filter((_, i) => i % 2 === 1);
        const so = odd.reduce((p, q) => p + q, 0);
        const se = even.reduce((p, q) => p + q, 0);
        const sum = digitSum(s);
        return {
          prompt: `Which digit should replace ? so that ${make(0).slice(0, at)}?${s.slice(at)} is divisible by 11?`,
          ...digitOpts(rng, d, [(11 - d) % 10, (9 - (sum % 9)) % 9, (d + 1) % 10, (d + 9) % 10, (d + 2) % 10]),
          solution: `For 11, the two sums of alternate digits must differ by 0, 11 or 22.\nWith ? = ${d}, from the right: ${odd.join(" + ")} = ${so} and ${even.join(" + ")} = ${se}.\nThe difference is ${Math.abs(so - se)}, which works. So ? = ${d}.`,
          shortcut: `Add digits in odd places and even places separately, then make the difference 0 or a multiple of 11.`,
          check: (so - se) % 11 === 0,
        };
      }
    },
  },
  {
    id: "missing-72",
    level: 2,
    skill: "Missing digits for 72",
    make: (rng) => {
      for (;;) {
        const N = 72 * ri(rng, 1400, 13800);
        const s = String(N);
        const n = s.length;
        const i = ri(rng, 0, n - 4);
        const a = Number(s[i]);
        const b = Number(s[n - 1]);
        const pat = s.slice(0, i) + "A" + s.slice(i + 1, n - 1) + "B";
        const pairs: number[][] = [];
        for (const x of DIGITS) for (const y of DIGITS) if (!(i === 0 && x === 0) && Number(pat.replace("A", String(x)).replace("B", String(y))) % 72 === 0) pairs.push([x, y]);
        const eights = DIGITS.filter((y) => Number(s.slice(n - 3, n - 1) + y) % 8 === 0);
        if (pairs.length !== 1 || eights.length !== 1 || a === b) continue;
        const rest = digitSum(s) - a - b;
        const last = s.slice(n - 3);
        return {
          prompt: `The number ${pat} is divisible by 72, where A and B are digits. What is the value of A?`,
          ...digitOpts(rng, a, [b, (a + 1) % 10, (a + 9) % 10, (9 - a + 10) % 10, (a + 3) % 10]),
          solution: `72 = 8 × 9. For 8, the last three digits ${last.slice(0, 2)}B must be divisible by 8, so B = ${b} (${Number(last)} ÷ 8 = ${Number(last) / 8}).\nFor 9, the digit sum ${rest} + ${b} + A must be a multiple of 9.\n${rest} + ${b} + ${a} = ${rest + a + b}, so A = ${a}.`,
          shortcut: `Do 8 first, since it fixes B from the last three digits. Then use the digit sum for A.`,
          check: pairs[0][0] === a && pairs[0][1] === b && N % 8 === 0 && N % 9 === 0,
        };
      }
    },
  },
  {
    id: "factor-count",
    level: 2,
    skill: "Number of factors",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 1, 5);
        const b = ri(rng, 1, 3);
        const p = pick(rng, [5, 7, 11]);
        const c = ri(rng, 1, 2);
        const N = 2 ** a * 3 ** b * p ** c;
        if (N > 6000) continue;
        const ans = (a + 1) * (b + 1) * (c + 1);
        return {
          prompt: `How many factors does ${num(N)} have, counting 1 and the number itself?`,
          ...opts(rng, ans, [a * b * c, a + b + c, ans - 2, ans + 2, ans + 4, ans / 2]),
          solution: `${num(N)} = 2^${a} × 3^${b} × ${p}^${c}.\nAdd 1 to every power and multiply.\nNumber of factors: (${a} + 1) × (${b} + 1) × (${c} + 1) = ${ans}.`,
          shortcut: `Prime factorise, add 1 to each power, multiply.`,
          check: factorsOf(N).length === ans,
        };
      }
    },
  },
  {
    id: "trailing-zeros",
    level: 2,
    skill: "Zeros at the end of n!",
    make: (rng) => {
      const n = ri(rng, 26, 249);
      const { total, line } = legendre(n, 5);
      const s = factorial(n).toString();
      return {
        prompt: `How many zeros are there at the end of ${n}! (the product of all whole numbers from 1 to ${n})?`,
        ...opts(rng, total, [Math.floor(n / 5), Math.floor(n / 10), total + 1, total - 1, total + 5, Math.floor(n / 2)]),
        solution: `A zero needs one 2 and one 5, and there are plenty of 2s. So count the 5s.\nDivide ${n} by 5, 25, 125 and so on, dropping remainders.\nNumber of zeros: ${line}.`,
        shortcut: `Keep dividing by 5 and add the quotients. Do not stop after ${n} ÷ 5.`,
        check: s.length - s.replace(/0+$/, "").length === total,
      };
    },
  },
  {
    id: "dividend",
    level: 2,
    skill: "Divisor, quotient and remainder",
    make: (rng) => {
      for (;;) {
        const p = ri(rng, 5, 12);
        const t = ri(rng, 2, 6);
        const r = ri(rng, 6, 48);
        const d = t * r;
        if (d % p !== 0 || p === t) continue;
        const q = d / p;
        const N = d * q + r;
        if (q <= 1 || N > 40000) continue;
        return {
          prompt: `In a division sum, the divisor is ${p} times the quotient and ${t} times the remainder. If the remainder is ${r}, what is the dividend?`,
          ...opts(rng, N, [d * q, N - 2 * r, d * q + q, d + q + r, N + d]),
          solution: `Divisor = ${t} × ${r} = ${d}.\nQuotient = ${d} ÷ ${p} = ${q}.\nDividend = ${d} × ${q} + ${r} = ${num(N)}.`,
          shortcut: `Dividend = divisor × quotient + remainder. Do not forget to add the remainder.`,
          check: Math.floor(N / d) === q && N % d === r && d === p * q && d === t * (N % d),
        };
      }
    },
  },
  {
    id: "smaller-divisor",
    level: 2,
    skill: "Same number, smaller divisor",
    make: (rng) => {
      const d = pick(rng, [11, 13, 17, 19, 23, 29]);
      const m = pick(rng, [6, 12, 15, 18, 24]);
      const D = d * m;
      const R = ri(rng, d + 3, D - 1);
      const r = R % d;
      return {
        prompt: `A number divided by ${D} leaves a remainder of ${R}. What remainder will the same number leave when divided by ${d}?`,
        ...opts(rng, r, [R - d, d - r, r + 1, r + 2, r - 1, m], undefined, { allowZero: true }),
        solution: `${D} = ${d} × ${m}, so ${D} is a multiple of ${d}.\nSo only the old remainder ${R} matters.\n${R} − ${d} × ${Math.floor(R / d)} = ${r}, so the remainder is ${r}.`,
        shortcut: `When the new divisor divides the old one, just divide the old remainder by it.`,
        check: [1, 2, 7, 25].every((k) => (D * k + R) % d === r),
      };
    },
  },
  {
    id: "either-multiple",
    level: 2,
    skill: "Divisible by a or b",
    make: (rng) => {
      const [a, b] = pick(rng, [[3, 5], [4, 6], [3, 7], [6, 8], [4, 5], [5, 7], [6, 9], [8, 12], [4, 10]] as const);
      const N = 10 * ri(rng, 12, 90);
      const L = lcm(a, b);
      const [x, y, z] = [Math.floor(N / a), Math.floor(N / b), Math.floor(N / L)];
      const ans = x + y - z;
      let brute = 0;
      for (let i = 1; i <= N; i++) if (i % a === 0 || i % b === 0) brute++;
      return {
        prompt: `How many numbers from 1 to ${N} are divisible by ${a} or by ${b}?`,
        ...opts(rng, ans, [x + y, x + y - 2 * z, x + y - Math.floor(N / (a * b)), z, ans + 1, ans - 1]),
        solution: `Multiples of ${a}: ${x}. Multiples of ${b}: ${y}.\nNumbers divisible by both are multiples of ${L}: ${z}.\n${x} + ${y} − ${z} = ${ans}.`,
        shortcut: `Add the two counts, then remove the LCM count once because it was counted twice.`,
        check: brute === ans,
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "power-remainder",
    level: 3,
    skill: "Remainder of a big power",
    make: (rng) => {
      for (;;) {
        const [a, k, rem] = pick(rng, [[2, 3, 7], [2, 4, 15], [2, 5, 31], [3, 3, 13], [3, 4, 16], [4, 3, 9], [5, 3, 31], [7, 3, 9], [2, 6, 21], [5, 2, 8]] as const);
        const n = ri(rng, 25, 160);
        const r = n % k;
        const q = (n - r) / k;
        if (r === 0) continue;
        const ans = powMod(a, n, rem);
        const small = a ** r;
        return {
          prompt: `What is the remainder when ${a}^${n} is divided by ${rem}?`,
          ...opts(rng, ans, [1, a, powMod(a, r + 1, rem), rem - ans, r, ans + 1, ans + 2], undefined),
          solution: `${a}^${k} = ${a ** k}, which leaves remainder 1 on division by ${rem}.\n${n} = ${k} × ${q} + ${r}, so ${a}^${n} behaves like ${a}^${r}.\n${a}^${r} = ${small}, so the remainder is ${ans}.`,
          shortcut: `Find a small power that leaves remainder 1, then keep only the leftover power.`,
          check: small % rem === ans && a ** k % rem === 1,
        };
      }
    },
  },
  {
    id: "successive",
    level: 3,
    skill: "Successive division",
    make: (rng) => {
      for (;;) {
        const [a, b, c] = sample(rng, [3, 4, 5, 6, 7, 8], 3);
        const r1 = ri(rng, 1, a - 1);
        const r2 = ri(rng, 1, b - 1);
        const r3 = ri(rng, 1, c - 1);
        const q = ri(rng, 2, 9);
        const n3 = c * q + r3;
        const n2 = b * n3 + r2;
        const N = a * n2 + r1;
        const all = a * b * c;
        const ans = N % all;
        const first = b * r3 + r2;
        const works = (x: number) => x % a === r1 && Math.floor(x / a) % b === r2 && Math.floor(Math.floor(x / a) / b) % c === r3;
        if (ans === r1 + r2 + r3) continue;
        return {
          prompt: `A number is divided successively by ${a}, ${b} and ${c} (each time the quotient is divided next), and the remainders are ${r1}, ${r2} and ${r3}. What is the remainder when the number is divided by ${all}?`,
          ...opts(rng, ans, [r1 + r2 + r3, r1 * r2 * r3, a * r2 + r1 + r3, c * r2 + r3 + r1 * b * c, ans + a, ans - a]),
          solution: `Work backwards with the smallest case. The last step leaves ${r3}.\nBefore that: ${b} × ${r3} + ${r2} = ${first}.\nBefore that: ${a} × ${first} + ${r1} = ${ans}.\nSo the remainder on dividing by ${all} is ${ans}.`,
          shortcut: `Go from the last remainder to the first: multiply by the previous divisor and add its remainder.`,
          check: works(N) && works(ans) && ans < all,
        };
      }
    },
  },
  {
    id: "even-factors",
    level: 3,
    skill: "Even factors",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 2, 5);
        const b = ri(rng, 1, 3);
        const c = ri(rng, 1, 2);
        const p = pick(rng, [5, 7]);
        const N = 2 ** a * 3 ** b * p ** c;
        if (N > 5000) continue;
        const sum = rng() < 0.4;
        const even = factorsOf(N).filter((d) => d % 2 === 0);
        const total = (a + 1) * (b + 1) * (c + 1);
        if (!sum) {
          const ans = a * (b + 1) * (c + 1);
          return {
            prompt: `How many even factors does ${num(N)} have?`,
            ...opts(rng, ans, [total, (b + 1) * (c + 1), total - 1, ans - 1, ans + 2, a * b * c]),
            solution: `${num(N)} = 2^${a} × 3^${b} × ${p}^${c}.\nAn even factor must use at least one 2, so there are ${a} choices for the power of 2.\nEven factors: ${a} × (${b} + 1) × (${c} + 1) = ${ans}.`,
            shortcut: `For even factors, do not add 1 to the power of 2.`,
            check: even.length === ans,
          };
        }
        const s2 = 2 ** (a + 1) - 2;
        const s3 = (3 ** (b + 1) - 1) / 2;
        const sp = (p ** (c + 1) - 1) / (p - 1);
        const ans = s2 * s3 * sp;
        const list = (base: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => base ** (i + from)).join(" + ");
        return {
          prompt: `What is the sum of all the even factors of ${num(N)}?`,
          ...opts(rng, ans, [(s2 + 1) * s3 * sp, ans - N, s3 * sp, ans + s3 * sp, ans - s3 * sp]),
          solution: `${num(N)} = 2^${a} × 3^${b} × ${p}^${c}.\nPowers of 2 without 1: ${list(2, 1, a)} = ${s2}.\nPowers of 3: ${list(3, 0, b)} = ${s3}. Powers of ${p}: ${list(p, 0, c)} = ${sp}.\nSum = ${s2} × ${s3} × ${sp} = ${num(ans)}.`,
          shortcut: `Write the sum-of-factors product, but start the powers of 2 from 2, not from 1.`,
          check: even.reduce((x, y) => x + y, 0) === ans,
        };
      }
    },
  },
  {
    id: "power-in-factorial",
    level: 3,
    skill: "Highest power in n!",
    make: (rng) => {
      const [k, p, e] = pick(rng, [[12, 2, 2], [18, 3, 2], [45, 3, 2], [20, 2, 2], [72, 3, 2], [50, 5, 2], [75, 5, 2]] as const);
      const other = k / p ** e;
      let o = 2;
      while (other % o !== 0) o++;
      const n = ri(rng, 30, 150);
      const P = legendre(n, p);
      const O = legendre(n, o);
      const half = Math.floor(P.total / e);
      const ans = Math.min(half, O.total);
      return {
        prompt: `What is the largest value of m for which ${k}^m divides ${n}! exactly?`,
        ...opts(rng, ans, [O.total, P.total, Math.floor(n / k), ans + 1, ans - 1, Math.floor((P.total + O.total) / (e + 1))]),
        solution: `${k} = ${p}^${e} × ${o}.\nCount of ${p}s in ${n}!: ${P.line}. That gives ${half} groups of ${e}.\nCount of ${o}s in ${n}!: ${O.line}.\nThe smaller supply decides, so m = ${ans}.`,
        shortcut: `Split into primes, count each prime, divide by the power needed, take the smallest.`,
        check: timesDivides(n, k) === ans,
      };
    },
  },
  {
    id: "reverse-number",
    level: 3,
    skill: "Two-digit number and its reverse",
    make: (rng) => {
      const x = ri(rng, 1, 8);
      const y = ri(rng, x + 1, 9);
      const up = rng() < 0.5;
      const [t, u] = up ? [x, y] : [y, x];
      const N = 10 * t + u;
      const d = y - x;
      const s = x + y;
      const found: number[] = [];
      for (let v = 10; v < 100; v++) {
        const a = Math.floor(v / 10);
        const b = v % 10;
        if (a + b === s && 10 * b + a - v === (up ? 9 * d : -9 * d)) found.push(v);
      }
      return {
        prompt: `The digits of a two-digit number add up to ${s}. When the digits are reversed, the number ${up ? "increases" : "decreases"} by ${9 * d}. What is the original number?`,
        ...opts(rng, N, [10 * u + t, N + 9, N - 9, N + 18, N - 18, N + 11].filter((v) => v >= 10 && v <= 99)),
        solution: `Reversing changes a two-digit number by 9 × (difference of digits).\nDifference of digits = ${9 * d} ÷ 9 = ${d}.\nBigger digit = (${s} + ${d}) ÷ 2 = ${y}, smaller digit = ${x}.\nThe number ${up ? "increases" : "decreases"}, so the tens digit is the ${up ? "smaller" : "bigger"} one: ${N}.`,
        shortcut: `Test the options: reverse each and see the change and the digit sum.`,
        check: found.length === 1 && found[0] === N,
      };
    },
  },
  {
    id: "two-unknowns",
    level: 3,
    skill: "A and B for 88 or 99",
    make: (rng) => {
      for (;;) {
        const m = pick(rng, [88, 99]);
        const N = m * ri(rng, Math.ceil(100000 / m), Math.floor(999999 / m));
        const s = String(N);
        const i = ri(rng, 1, 2);
        const j = m === 88 ? 5 : ri(rng, 3, 5);
        const pat = [...s].map((ch, k) => (k === i ? "A" : k === j ? "B" : ch)).join("");
        const fill = (x: number, y: number) => Number(pat.replace("A", String(x)).replace("B", String(y)));
        const pairs: number[][] = [];
        for (const x of DIGITS) for (const y of DIGITS) if (fill(x, y) % m === 0) pairs.push([x, y]);
        if (pairs.length !== 1) continue;
        if (m === 88 && DIGITS.filter((y) => Number(s.slice(3, 5) + y) % 8 === 0).length !== 1) continue;
        const [a, b] = [Number(s[i]), Number(s[j])];
        const ans = a + b;
        const rev = [...s].reverse().map(Number);
        const so = rev.filter((_, k) => k % 2 === 0).reduce((p, q) => p + q, 0);
        const se = rev.filter((_, k) => k % 2 === 1).reduce((p, q) => p + q, 0);
        const first =
          m === 88
            ? `88 = 8 × 11. The last three digits ${pat.slice(3)} must be divisible by 8, so B = ${b}.`
            : `99 = 9 × 11. The digit sum must be a multiple of 9, so A + B + ${digitSum(s) - ans} is a multiple of 9.`;
        const second =
          m === 88
            ? `For 11, the sums of alternate digits must differ by a multiple of 11. This gives A = ${a} (sums ${so} and ${se}).`
            : `For 11, the sums of alternate digits must differ by a multiple of 11. Only A = ${a} and B = ${b} fit both rules (sums ${so} and ${se}).`;
        return {
          prompt: `The six-digit number ${pat} is divisible by ${m}, where A and B are digits. What is the value of A + B?`,
          ...opts(rng, ans, [Math.abs(a - b), ans + 1, ans - 1, ans + 9, ans - 9, ans + 2], undefined, { allowZero: true }),
          solution: `${first}\n${second}\nA + B = ${a} + ${b} = ${ans}.`,
          shortcut: m === 88 ? `Fix B with the rule of 8 first, then use 11 for A.` : `The 9 rule gives A + B, and the 11 rule gives how A and B differ.`,
          check: fill(a, b) % m === 0 && pairs[0][0] + pairs[0][1] === ans && (so - se) % 11 === 0,
        };
      }
    },
  },
  {
    id: "page-digits",
    level: 3,
    skill: "Digits used to number pages",
    make: (rng) => {
      const n = ri(rng, 120, 960);
      const digits = 9 + 180 + 3 * (n - 99);
      let used = 0;
      let page = 0;
      while (used < digits) used += String(++page).length;
      return {
        prompt: `${num(digits)} digits are used to number the pages of a book, starting from page 1. How many pages does the book have?`,
        ...opts(rng, n, [n - 99, Math.round(digits / 3), Math.round(digits / 2), n + 9, n - 9, n + 1]),
        solution: `Pages 1 to 9 use 9 digits. Pages 10 to 99 use 90 × 2 = 180 digits.\nDigits left for three-digit pages: ${num(digits)} − 189 = ${num(digits - 189)}.\nThree-digit pages: ${num(digits - 189)} ÷ 3 = ${n - 99}.\nTotal pages: 99 + ${n - 99} = ${n}.`,
        shortcut: `For a 3-digit page count: pages = (digits − 189) ÷ 3 + 99.`,
        check: used === digits && page === n,
      };
    },
  },
  {
    id: "a-not-b",
    level: 3,
    skill: "Divisible by a but not by b",
    make: (rng) => {
      const [a, b] = shuffle(rng, pick(rng, [[4, 6], [6, 8], [3, 5], [6, 9], [5, 7], [8, 12], [4, 7], [9, 12]]));
      const lo = 10 * ri(rng, 10, 40) + pick(rng, [1, 3, 7]);
      const hi = lo + ri(rng, 30, 90) * 10 + pick(rng, [2, 4, 8]);
      const L = lcm(a, b);
      const cnt = (k: number) => Math.floor(hi / k) - Math.floor((lo - 1) / k);
      const ans = cnt(a) - cnt(L);
      let brute = 0;
      for (let v = lo; v <= hi; v++) if (v % a === 0 && v % b !== 0) brute++;
      const line = (k: number) => `${Math.floor(hi / k)} − ${Math.floor((lo - 1) / k)} = ${cnt(k)}`;
      return {
        prompt: `How many numbers from ${lo} to ${hi}, both included, are divisible by ${a} but not by ${b}?`,
        ...opts(rng, ans, [cnt(a) - cnt(b), cnt(a), cnt(a) - cnt(a * b), ans + 1, ans - 1, cnt(a) + cnt(b) - 2 * cnt(L)].filter((v) => v !== ans)),
        solution: `Count multiples up to ${hi}, then take away those up to ${lo - 1}.\nMultiples of ${a}: ${line(a)}.\nNumbers divisible by both are multiples of ${L}${gcd(a, b) > 1 ? " (the LCM, not the product)" : ""}: ${line(L)}.\nRequired count: ${cnt(a)} − ${cnt(L)} = ${ans}.`,
        shortcut: `"a but not b" = multiples of a − multiples of LCM(a, b).`,
        check: brute === ans,
      };
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/number-system" bank={bank} />;
}
