"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { frac, gcd, lcm, num, opts, pick, ri, sample, shuffle, textOpts, unit, type Rng, type Template } from "@/lib/practice";

const hcfAll = (a: readonly number[]) => a.reduce((x, y) => gcd(x, y));
const lcmAll = (a: readonly number[]) => a.reduce((x, y) => lcm(x, y));
const list = (a: readonly (number | string)[]) => {
  const t = a.map((v) => (typeof v === "number" ? num(v) : v));
  return `${t.slice(0, -1).join(", ")} and ${t[t.length - 1]}`;
};
/** HCF by trying every number from the smallest downwards. */
function bruteHcf(a: readonly number[]): number {
  let d = Math.min(...a);
  while (a.some((x) => x % d !== 0)) d--;
  return d;
}
/** LCM by walking up the multiples of the first number. */
function bruteLcm(a: readonly number[]): number {
  let m = a[0];
  while (a.some((x) => m % x !== 0)) m += a[0];
  return m;
}
/** `n` different multipliers from the list with no common factor. */
function coprimeSet(rng: Rng, from: readonly number[], n: number): number[] {
  for (;;) {
    const s = sample(rng, from, n);
    if (hcfAll(s) === 1) return s.sort((a, b) => a - b);
  }
}
const primesOf = (n: number) => {
  const out: string[] = [];
  let left = n;
  for (let p = 2; left > 1; p++) {
    let e = 0;
    while (left % p === 0) {
      left /= p;
      e++;
    }
    if (e) out.push(e > 1 ? `${p}^${e}` : `${p}`);
  }
  return out.join(" × ");
};
/** "9:40 a.m." from minutes after midnight. */
const clock = (t: number) => {
  const h = Math.floor(t / 60) % 24;
  const m = t % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
};
const NAMES = ["Ritu", "Farhan", "Lakshmi", "Gurpreet", "Anil", "Meera", "Joseph", "Pooja"];

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "hcf-basic",
    level: 1,
    skill: "HCF of numbers",
    make: (rng) => {
      const h = pick(rng, [6, 8, 9, 12, 14, 15, 16, 18, 21, 24]);
      const ks = coprimeSet(rng, [2, 3, 4, 5, 7, 9, 11], pick(rng, [2, 3]));
      const nums = ks.map((k) => h * k);
      return {
        prompt: `What is the HCF of ${list(nums)}?`,
        ...opts(rng, h, [h / 2, h * 2, h / 3, h * 3, lcmAll(nums), Math.min(...nums)]),
        solution: `${nums.map((n) => `${num(n)}: ${primesOf(n)}`).join("\n")}\nTake the smallest power of each common prime: the HCF is ${num(h)}.`,
        shortcut: `The HCF also divides the difference of any two of the numbers. Test the options from the biggest down.`,
        check: bruteHcf(nums) === h,
      };
    },
  },
  {
    id: "lcm-three",
    level: 1,
    skill: "LCM of three numbers",
    make: (rng) => {
      const nums = sample(rng, [6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 30], 3).sort((a, b) => a - b);
      const L = lcmAll(nums);
      return {
        prompt: `What is the LCM of ${list(nums)}?`,
        ...opts(rng, L, [L / 2, L * 2, nums[0] * nums[1] * nums[2], L / 3, L + nums[2], hcfAll(nums)]),
        solution: `${nums.map((n) => `${num(n)}: ${primesOf(n)}`).join("\n")}\nTake the biggest power of every prime: the LCM is ${num(L)}.`,
        shortcut: `Count up in multiples of ${num(nums[2])} until the other two also divide it.`,
        check: bruteLcm(nums) === L,
      };
    },
  },
  {
    id: "other-number",
    level: 1,
    skill: "Other number from HCF and LCM",
    make: (rng) => {
      const h = pick(rng, [4, 6, 8, 9, 11, 12, 15]);
      const [p, q] = shuffle(rng, coprimeSet(rng, [2, 3, 4, 5, 7, 9, 11], 2));
      const a = h * p;
      const b = h * q;
      const L = h * p * q;
      return {
        prompt: `The HCF of two numbers is ${h} and their LCM is ${num(L)}. If one number is ${a}, what is the other?`,
        ...opts(rng, b, [L / a, (L * a) / h, b + h, b - h, L / h, b * 2]),
        solution: `Product of the two numbers = HCF × LCM.\nOther number = ${num(h)} × ${num(L)} ÷ ${num(a)} = ${num(b)}.`,
        shortcut: `Divide the known number by the HCF first: ${num(a)} ÷ ${num(h)} = ${num(p)}. Then ${num(L)} ÷ ${num(p)} = ${num(b)}.`,
        check: bruteHcf([a, b]) === h && bruteLcm([a, b]) === L,
      };
    },
  },
  {
    id: "frac-hcf-lcm",
    level: 1,
    skill: "HCF or LCM of fractions",
    make: (rng) => {
      for (;;) {
        const pairs = [0, 1, 2].map(() => [pick(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16]), pick(rng, [3, 5, 7, 9, 11, 25, 27])]);
        if (pairs.some(([a, b]) => gcd(a, b) !== 1)) continue;
        if (new Set(pairs.map((x) => x.join("/"))).size < 3) continue;
        const tops = pairs.map((x) => x[0]);
        const bots = pairs.map((x) => x[1]);
        const wantH = rng() < 0.5;
        const p = wantH ? hcfAll(tops) : lcmAll(tops);
        const q = wantH ? lcmAll(bots) : hcfAll(bots);
        if (p > 300 || q > 700) continue;
        const ans = frac(p, q);
        const names = pairs.map(([a, b]) => `${a}/${b}`);
        // The answer must go into each fraction (HCF) or be gone into (LCM) with whole quotients sharing nothing.
        const quot = pairs.map(([a, b]) => (wantH ? (a * q) / (b * p) : (p * b) / (q * a)));
        return {
          prompt: `What is the ${wantH ? "HCF" : "LCM"} of ${list(names)}?`,
          ...textOpts(rng, ans, [
            wantH ? frac(lcmAll(tops), hcfAll(bots)) : frac(hcfAll(tops), lcmAll(bots)),
            frac(hcfAll(tops), hcfAll(bots)),
            frac(lcmAll(tops), lcmAll(bots)),
            frac(q, p),
            frac(p, q * 2),
            frac(p * 2, q),
            frac(p, q + 2),
            frac(p + 1, q),
          ]),
          solution: wantH
            ? `HCF of fractions = HCF of the tops ÷ LCM of the bottoms.\nHCF of ${list(tops)} is ${p}. LCM of ${list(bots)} is ${q}.\nHCF = ${ans}.`
            : `LCM of fractions = LCM of the tops ÷ HCF of the bottoms.\nLCM of ${list(tops)} is ${p}. HCF of ${list(bots)} is ${q}.\nLCM = ${ans}.`,
          shortcut: `The HCF is small (small top, big bottom). The LCM is big (big top, small bottom).`,
          check: quot.every(Number.isInteger) && hcfAll(quot) === 1,
        };
      }
    },
  },
  {
    id: "longest-tape",
    level: 1,
    skill: "Longest measuring tape",
    make: (rng) => {
      const h = pick(rng, [15, 25, 35, 45, 55, 65, 75]);
      const ks = coprimeSet(rng, [7, 9, 11, 13, 16, 17, 19, 23], 3);
      const cms = ks.map((k) => h * k);
      const show = (c: number) => (c < 100 ? `${c} cm` : c % 100 === 0 ? `${c / 100} m` : `${Math.floor(c / 100)} m ${c % 100} cm`);
      return {
        prompt: `What is the longest tape that can measure ${list(cms.map(show))} exactly, using the tape a whole number of times?`,
        ...opts(rng, h, [h / 5, h * 2, h * 3, h + 10, 5, h - 5], unit("cm")),
        solution: `In centimetres the lengths are ${list(cms)}.\n${cms.map((c, i) => `${num(c)} = ${num(h)} × ${num(ks[i])}`).join(", ")}.\nThe other factors share nothing, so the HCF is ${num(h)} and the tape is ${num(h)} cm.`,
        shortcut: `Change everything to cm, then take the HCF. Longest or largest piece always means HCF.`,
        check: bruteHcf(cms) === h,
      };
    },
  },
  {
    id: "bells-next",
    level: 1,
    skill: "Bells ringing together again",
    make: (rng) => {
      for (;;) {
        const gaps = sample(rng, [6, 8, 9, 10, 12, 15, 18, 20, 24, 30], 3).sort((a, b) => a - b);
        const L = lcmAll(gaps);
        if (L > 360) continue;
        const start = 60 * ri(rng, 6, 11) + pick(rng, [0, 15, 30, 45]);
        let t = 1;
        while (gaps.some((g) => t % g !== 0)) t++;
        const sum = gaps[0] + gaps[1] + gaps[2];
        return {
          prompt: `Three bells ring every ${list(gaps)} minutes. At ${clock(start)} they ring together. At what time will they next ring together?`,
          ...textOpts(rng, clock(start + L), [clock(start + L / 2), clock(start + sum), clock(start + 2 * L), clock(start + L + gaps[0]), clock(start + L - gaps[2]), clock(start + L + 60)]),
          solution: `They meet again after the LCM of ${list(gaps)}.\nLCM = ${num(L)} minutes.\n${num(L)} minutes after ${clock(start)}, the time is ${clock(start + L)}`,
          shortcut: `"Together again" means LCM. Add it to the starting time.`,
          check: t === L,
        };
      }
    },
  },
  {
    id: "equal-pieces",
    level: 1,
    skill: "Fewest equal pieces",
    make: (rng) => {
      const h = pick(rng, [6, 7, 8, 9, 12, 14, 15]);
      const ks = coprimeSet(rng, [3, 4, 5, 7, 8, 9, 11, 13], 2);
      const [a, b] = ks.map((k) => h * k);
      const ans = ks[0] + ks[1];
      return {
        prompt: `Two ropes of ${a} m and ${b} m are cut into pieces of equal length, as long as possible, with nothing wasted. How many pieces are there in all?`,
        ...opts(rng, ans, [h, ks[0] * ks[1], ans - 1, ans + 2, ans * 2]),
        solution: `Longest piece = HCF of ${num(a)} and ${num(b)} = ${num(h)} m.\nPieces = ${num(a)} ÷ ${num(h)} + ${num(b)} ÷ ${num(h)} = ${num(ks[0])} + ${num(ks[1])} = ${num(ans)}.`,
        shortcut: `Find the HCF, then add the two quotients. The HCF itself is not the answer.`,
        check: bruteHcf([a, b]) === h && a / h + b / h === ans,
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "ratio-lcm",
    level: 2,
    skill: "Numbers in a ratio with known LCM",
    make: (rng) => {
      const [p, q] = coprimeSet(rng, [2, 3, 4, 5, 7, 9], 2);
      const h = ri(rng, 4, 18);
      const L = p * q * h;
      const sum = h * (p + q);
      return {
        prompt: `Two numbers are in the ratio ${p} : ${q} and their LCM is ${num(L)}. What is the sum of the two numbers?`,
        ...opts(rng, sum, [h * q, L / (p + q), sum + h, sum - h, h * p * q, 2 * sum]),
        solution: `Let the numbers be ${num(p)}x and ${num(q)}x. Since ${num(p)} and ${num(q)} are co-prime, LCM = ${num(p * q)}x.\nx = ${num(L)} ÷ ${num(p * q)} = ${num(h)}.\nSum = ${num(h * p)} + ${num(h * q)} = ${num(sum)}.`,
        shortcut: `HCF = LCM ÷ (product of the ratio terms). Then multiply by the sum of the terms.`,
        check: bruteLcm([h * p, h * q]) === L && h * p + h * q === sum,
      };
    },
  },
  {
    id: "ratio-hcf",
    level: 2,
    skill: "Three numbers in a ratio with known HCF",
    make: (rng) => {
      const ks = coprimeSet(rng, [2, 3, 4, 5, 7, 8, 9], 3);
      const h = ri(rng, 3, 15);
      const L = h * lcmAll(ks);
      return {
        prompt: `Three numbers are in the ratio ${ks.join(" : ")} and their HCF is ${h}. What is their LCM?`,
        ...opts(rng, L, [lcmAll(ks), h * ks[0] * ks[1] * ks[2], L / 2, L * 2, h * (ks[0] + ks[1] + ks[2]), L + h * ks[2]]),
        solution: `The numbers are ${list(ks.map((k) => `${num(h)} × ${num(k)} = ${num(h * k)}`))}.\nLCM of ${list(ks)} is ${lcmAll(ks)}.\nLCM of the numbers = ${num(h)} × ${lcmAll(ks)} = ${num(L)}.`,
        shortcut: `LCM = HCF × LCM of the ratio terms. Do not just multiply the terms if two of them share a factor.`,
        check: bruteLcm(ks.map((k) => h * k)) === L && bruteHcf(ks.map((k) => h * k)) === h,
      };
    },
  },
  {
    id: "least-same-rem",
    level: 2,
    skill: "Least number with the same remainder",
    make: (rng) => {
      for (;;) {
        const ds = sample(rng, [6, 8, 9, 10, 12, 15, 16, 18, 20, 24], 3).sort((a, b) => a - b);
        const L = lcmAll(ds);
        if (L === ds[2]) continue;
        const r = ri(rng, 2, ds[0] - 1);
        const ans = L + r;
        let n = r + 1;
        while (ds.some((d) => n % d !== r)) n++;
        return {
          prompt: `What is the smallest number greater than ${r} that leaves a remainder of ${r} when divided by ${list(ds)}?`,
          ...opts(rng, ans, [L, L - r, 2 * L + r, ds[0] * ds[1] * ds[2] + r, ans + ds[0], ans - ds[0]]),
          solution: `LCM of ${list(ds)} = ${num(L)}.\nThe LCM leaves remainder 0, so add the remainder: ${num(L)} + ${num(r)} = ${num(ans)}.`,
          shortcut: `Same remainder: LCM + remainder.`,
          check: n === ans,
        };
      }
    },
  },
  {
    id: "greatest-given-rem",
    level: 2,
    skill: "Greatest divisor, one common remainder",
    make: (rng) => {
      const h = pick(rng, [12, 14, 15, 16, 18, 21, 24, 27, 32, 36]);
      const r = ri(rng, 3, h - 2);
      const ks = coprimeSet(rng, [3, 4, 5, 7, 8, 9, 11, 13, 16, 17], 3);
      const ns = ks.map((k) => h * k + r);
      let d = Math.min(...ns);
      while (ns.some((n) => n % d !== r)) d--;
      return {
        prompt: `What is the greatest number that divides ${list(ns)} leaving a remainder of ${r} in each case?`,
        ...opts(rng, h, [h / 2, hcfAll(ns), h * 2, h + r, h - r, h / 3]),
        solution: `Take away the remainder first: ${ns.map((n) => `${num(n)} − ${num(r)} = ${num(n - r)}`).join(", ")}.\nThe HCF of ${list(ns.map((n) => n - r))} is ${num(h)}.\nSo the greatest number is ${num(h)}.`,
        shortcut: `Subtract the remainder from each number, then take the HCF.`,
        check: d === h,
      };
    },
  },
  {
    id: "different-rems",
    level: 2,
    skill: "Greatest divisor, different remainders",
    make: (rng) => {
      for (;;) {
        const h = pick(rng, [13, 16, 17, 18, 19, 21, 23, 24, 29]);
        const ks = coprimeSet(rng, [4, 5, 7, 9, 11, 13, 16, 17], 3);
        const rs = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 11], 3);
        const ns = ks.map((k, i) => h * k + rs[i]);
        let d = Math.min(...ns);
        while (ns.some((n, i) => n % d !== rs[i])) d--;
        if (d !== h) continue;
        return {
          prompt: `Find the greatest number that divides ${list(ns)} leaving remainders ${list(rs)} respectively.`,
          ...opts(rng, h, [h / 2, hcfAll(ns), h * 2, h + 2, h - 2, h + Math.max(...rs)]),
          solution: `Subtract each remainder: ${ns.map((n, i) => `${num(n)} − ${num(rs[i])} = ${num(n - rs[i])}`).join(", ")}.\nThe HCF of ${list(ns.map((n, i) => n - rs[i]))} is ${num(h)}.\nSo the number is ${num(h)}.`,
          shortcut: `Different remainders: subtract each one from its own number, then HCF.`,
          check: ns.every((n, i) => n % h === rs[i]) && d === h,
        };
      }
    },
  },
  {
    id: "square-tiles",
    level: 2,
    skill: "Fewest square tiles",
    make: (rng) => {
      const h = pick(rng, [15, 20, 25, 30, 35, 40, 45]);
      const [p, q] = coprimeSet(rng, [9, 11, 13, 14, 16, 17, 19, 21, 23, 25], 2);
      const L = h * q;
      const B = h * p;
      const ans = p * q;
      const show = (c: number) => `${Math.floor(c / 100)} m${c % 100 ? ` ${c % 100} cm` : ""}`;
      return {
        prompt: `A hall floor ${show(L)} long and ${show(B)} wide is to be covered with equal square tiles. What is the smallest number of tiles needed?`,
        ...opts(rng, ans, [p + q, 2 * (p + q), ans * 4, ans - p, ans + q, ans * 2]),
        solution: `Sides in cm: ${num(L)} and ${num(B)}. The biggest tile has side equal to their HCF = ${num(h)} cm.\nTiles along the length = ${num(L)} ÷ ${num(h)} = ${num(q)}. Along the width = ${num(B)} ÷ ${num(h)} = ${num(p)}.\nTiles = ${num(q)} × ${num(p)} = ${num(ans)}.`,
        shortcut: `Number of tiles = area ÷ (HCF × HCF).`,
        check: bruteHcf([L, B]) === h && (L * B) / (h * h) === ans,
      };
    },
  },
  {
    id: "equal-rows",
    level: 2,
    skill: "Plants in equal rows",
    make: (rng) => {
      const h = pick(rng, [12, 14, 15, 16, 18, 21, 24]);
      const ks = coprimeSet(rng, [3, 4, 5, 7, 8, 9, 11, 13], 3);
      const [a, b, c] = ks.map((k) => h * k);
      const ans = ks[0] + ks[1] + ks[2];
      const name = pick(rng, NAMES);
      return {
        prompt: `${name} has ${a} mango, ${b} guava and ${c} lemon saplings. Each row must hold one kind only and all rows must have the same number of saplings. What is the minimum number of rows?`,
        ...opts(rng, ans, [h, 3, ans - 1, ans + 2, ans * 2, ks[2]]),
        solution: `Fewest rows means the most saplings in a row: the HCF of ${num(a)}, ${num(b)} and ${num(c)}, which is ${num(h)}.\nRows = ${num(a)} ÷ ${num(h)} + ${num(b)} ÷ ${num(h)} + ${num(c)} ÷ ${num(h)} = ${num(ks[0])} + ${num(ks[1])} + ${num(ks[2])} = ${num(ans)}.`,
        shortcut: `Total ÷ HCF: ${num(a + b + c)} ÷ ${num(h)} = ${num(ans)}.`,
        check: bruteHcf([a, b, c]) === h && (a + b + c) / h === ans,
      };
    },
  },
  {
    id: "least-add-all",
    level: 2,
    skill: "Least number to add for all divisors",
    make: (rng) => {
      for (;;) {
        const ds = sample(rng, [6, 8, 9, 10, 12, 14, 15, 16, 18], 3).sort((a, b) => a - b);
        const L = lcmAll(ds);
        const N = ri(rng, 1000, 6000);
        const r = N % L;
        if (r < 3 || L - r < 3 || L > 250) continue;
        const ans = L - r;
        let k = 0;
        while (ds.some((d) => (N + k) % d !== 0)) k++;
        return {
          prompt: `What is the least number that must be added to ${num(N)} so that the sum is divisible by ${list(ds)}?`,
          ...opts(rng, ans, [r, L, ds[2] - (N % ds[2]), ans + L, ans + 2, ans - 2]),
          solution: `LCM of ${list(ds)} = ${num(L)}.\n${num(N)} − ${num(L)} × ${Math.floor(N / L)} = ${num(r)}, so the remainder is ${num(r)}.\nAdd ${num(L)} − ${num(r)} = ${num(ans)}.`,
          shortcut: `One number to divide by: the LCM. Answer = LCM − remainder.`,
          check: k === ans,
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "constant-shortfall",
    level: 3,
    skill: "Remainders each k less than the divisor",
    make: (rng) => {
      for (;;) {
        const ds = sample(rng, [8, 9, 10, 12, 15, 16, 18, 20, 24, 25], 3).sort((a, b) => a - b);
        const L = lcmAll(ds);
        const k = ri(rng, 2, ds[0] - 2);
        const rs = ds.map((d) => d - k);
        if (L === ds[2]) continue;
        const ans = L - k;
        let n = 1;
        while (ds.some((d, i) => n % d !== rs[i])) n++;
        return {
          prompt: `What is the smallest number which, when divided by ${list(ds)}, leaves remainders ${list(rs)} respectively?`,
          ...opts(rng, ans, [L + k, L, 2 * L - k, ans - k, L - rs[0], ans + ds[0]]),
          solution: `Each remainder is ${num(k)} less than its divisor: ${ds.map((d, i) => `${num(d)} − ${num(rs[i])} = ${num(k)}`).join(", ")}.\nSo the number is ${num(k)} short of a common multiple.\nLCM of ${list(ds)} = ${num(L)}, and ${num(L)} − ${num(k)} = ${num(ans)}.`,
          shortcut: `Constant gap between divisor and remainder: LCM − gap.`,
          check: n === ans,
        };
      }
    },
  },
  {
    id: "four-digit",
    level: 3,
    skill: "Greatest or least 4-digit number",
    make: (rng) => {
      for (;;) {
        const ds = sample(rng, [12, 15, 16, 18, 20, 24, 25, 27, 30, 32, 36, 40], 3).sort((a, b) => a - b);
        const L = lcmAll(ds);
        if (L < 100 || L > 1000) continue;
        const r = ri(rng, 3, 11);
        const big = rng() < 0.6;
        const base = big ? Math.floor(9999 / L) * L : Math.ceil(1000 / L) * L;
        const ans = base + r;
        if (ans > 9999) continue;
        let n = big ? 9999 : 1000;
        while (ds.some((d) => n % d !== r)) n += big ? -1 : 1;
        if (n !== ans) continue;
        return {
          prompt: `What is the ${big ? "greatest" : "smallest"} four-digit number that leaves a remainder of ${r} when divided by ${list(ds)}?`,
          ...opts(rng, ans, [base, base - r, big ? ans - L : ans + L, big ? 9999 : 1000 + r, ans + 10, ans - 10]),
          solution: `LCM of ${list(ds)} = ${num(L)}.\n${big ? `The greatest four-digit multiple of ${num(L)} is ${num(L)} × ${num(base / L)} = ${num(base)}.` : `The smallest four-digit multiple of ${num(L)} is ${num(L)} × ${num(base / L)} = ${num(base)}.`}\nAdd the remainder: ${num(base)} + ${num(r)} = ${num(ans)}.`,
          shortcut: `Find the multiple of the LCM first, then add the remainder. Check it still has four digits.`,
          check: n === ans && ds.every((d) => ans % d === r),
        };
      }
    },
  },
  {
    id: "rem-but-exact",
    level: 3,
    skill: "Same remainder, yet divisible by another",
    make: (rng) => {
      for (;;) {
        const ds = sample(rng, [6, 8, 9, 10, 12, 15, 16, 18, 20], 3).sort((a, b) => a - b);
        const k = pick(rng, [7, 11, 13, 17, 19, 23]);
        const L = lcmAll(ds);
        const r = ri(rng, 2, ds[0] - 1);
        let m = 1;
        while (m <= 25 && (m * L + r) % k !== 0) m++;
        if (m > 25 || m < 2 || r % k === 0 || L === ds[2]) continue;
        const ans = m * L + r;
        let n = k;
        while (ds.some((d) => n % d !== r)) n += k;
        return {
          prompt: `Find the smallest number that leaves a remainder of ${r} when divided by ${list(ds)}, but is exactly divisible by ${k}.`,
          ...opts(rng, ans, [L + r, m * L, ans + L, ans - L, L * k + r, m * L - r]),
          solution: `LCM of ${list(ds)} = ${num(L)}, so the number has the form ${num(L)}m + ${num(r)}.\nTry m = 1, 2, 3 ... until ${num(L)} × m + ${num(r)} divides by ${num(k)}.\nIt first works at m = ${num(m)}: ${num(L)} × ${num(m)} + ${num(r)} = ${num(ans)}, and ${num(ans)} ÷ ${num(k)} = ${num(ans / k)}.`,
          shortcut: `Test the options: first divide by ${num(k)}, then check the remainder.`,
          check: n === ans,
        };
      }
    },
  },
  {
    id: "circular-track",
    level: 3,
    skill: "Runners meeting at the start",
    make: (rng) => {
      for (;;) {
        const len = pick(rng, [600, 900, 1200, 1800, 2400, 3600]);
        const speeds = sample(rng, [6, 9, 12, 15, 18, 24, 27, 36], 3).sort((a, b) => a - b);
        const times = speeds.map((v) => (len * 18) / (v * 5));
        if (!times.every(Number.isInteger)) continue;
        const L = lcmAll(times);
        if (L === times[0] || L > 3600) continue;
        let t = 1;
        while (speeds.some((v) => (v * 5 * t) % (len * 18) !== 0)) t++;
        return {
          prompt: `Three runners start together from the same point on a circular track ${num(len)} m long, at ${list(speeds)} km/h. After how many seconds will they first be together at the starting point again?`,
          ...opts(rng, L, [hcfAll(times), times[0], L / 2, L * 2, times[0] + times[1] + times[2], (len * 18) / (hcfAll(speeds) * 5) / 2], unit("seconds")),
          solution: `Change km/h to m/s by multiplying by 5/18.\nSo one lap takes ${num(len)} × 18 ÷ (speed in km/h × 5) seconds.\nThe lap times are ${list(times)} seconds.\nThey are all at the start after the LCM of these times: ${num(L)} seconds.`,
          shortcut: `Find each lap time, then take the LCM.`,
          check: t === L,
        };
      }
    },
  },
  {
    id: "bells-count",
    level: 3,
    skill: "How many times bells ring together",
    make: (rng) => {
      for (;;) {
        const gaps = sample(rng, [2, 4, 6, 8, 9, 10, 12, 15, 18, 20, 30], 4).sort((a, b) => a - b);
        const L = lcmAll(gaps);
        const hours = pick(rng, [1, 2, 3]);
        const secs = hours * 3600;
        const times = Math.floor(secs / L);
        if (times < 6 || times > 120) continue;
        const ans = times + 1;
        let c = 0;
        for (let t = 0; t <= secs; t++) if (gaps.every((g) => t % g === 0)) c++;
        const span = hours === 1 ? "1 hour" : `${hours} hours`;
        return {
          prompt: `Four bells ring at intervals of ${list(gaps)} seconds. They start ringing together. How many times do they ring together in ${span}, counting the start?`,
          ...opts(rng, ans, [times, ans + 1, times - 1, Math.floor((hours * 60) / L) + 1, ans * 2 - 1]),
          solution: `LCM of ${list(gaps)} = ${num(L)} seconds.\n${span} = ${num(secs)} seconds.\nWhole intervals: ${num(secs)} ÷ ${num(L)}${secs % L ? ` ≈ ${num(secs / L)}, so ${num(times)} full ones` : ` = ${num(times)}`}.\nAdd 1 for the start: ${num(times)} + 1 = ${num(ans)}.`,
          shortcut: `Count = whole part of (time ÷ LCM) + 1. Keep the units the same.`,
          check: c === ans,
        };
      }
    },
  },
  {
    id: "unknown-remainder",
    level: 3,
    skill: "Same unknown remainder",
    make: (rng) => {
      for (;;) {
        const h = pick(rng, [14, 16, 17, 18, 21, 23, 24, 29, 31, 36]);
        const r = ri(rng, 3, h - 2);
        const ks = sample(rng, [3, 4, 5, 7, 8, 9, 11, 12, 14, 15], 3).sort((a, b) => a - b);
        const d1 = ks[1] - ks[0];
        const d2 = ks[2] - ks[1];
        if (gcd(d1, d2) !== 1) continue;
        const ns = ks.map((k) => h * k + r);
        let d = ns[0];
        while (ns.some((n) => n % d !== ns[0] % d)) d--;
        return {
          prompt: `Find the greatest number that divides ${list(ns)} leaving the same remainder in each case.`,
          ...opts(rng, h, [hcfAll(ns), r, h / 2, h * 2, h - r, h + r]),
          solution: `If the remainder is the same, the number divides the differences exactly.\n${num(ns[1])} − ${num(ns[0])} = ${num(h * d1)}, and ${num(ns[2])} − ${num(ns[1])} = ${num(h * d2)}.\nHCF of ${num(h * d1)} and ${num(h * d2)} = ${num(h)}.`,
          shortcut: `Unknown remainder: take the HCF of the differences.`,
          check: d === h,
        };
      }
    },
  },
  {
    id: "pairs-sum",
    level: 3,
    skill: "Pairs with given sum and HCF",
    make: (rng) => {
      for (;;) {
        const h = pick(rng, [6, 7, 8, 9, 11, 12, 13, 15]);
        const s = ri(rng, 7, 30);
        const coprime: number[] = [];
        for (let a = 1; 2 * a < s; a++) if (gcd(a, s - a) === 1) coprime.push(a);
        const ans = coprime.length;
        if (ans < 2 || ans > 9) continue;
        const sum = h * s;
        let c = 0;
        for (let a = 1; 2 * a <= sum; a++) if (bruteHcf([a, sum - a]) === h) c++;
        return {
          prompt: `The sum of two numbers is ${sum} and their HCF is ${h}. How many such pairs of numbers are possible? (Count (a, b) and (b, a) as one pair.)`,
          ...opts(rng, ans, [Math.floor(s / 2), ans * 2, ans - 1, ans + 1, s - 1, ans + 2]),
          solution: `Let the numbers be ${num(h)}a and ${num(h)}b with a and b co-prime.\n${num(h)} × (a + b) = ${num(sum)}, so a + b = ${num(s)}.\nCo-prime pairs with sum ${num(s)}: ${coprime.map((a) => `(${num(a)}, ${num(s - a)})`).join(", ")}.\nThat is ${num(ans)} pairs.`,
          shortcut: `Divide the sum by the HCF, then count only the co-prime splits.`,
          check: c === ans,
        };
      }
    },
  },
  {
    id: "pairs-product",
    level: 3,
    skill: "Pairs with given product and HCF",
    make: (rng) => {
      for (;;) {
        const h = pick(rng, [3, 4, 5, 6, 7, 8]);
        const k = pick(rng, [30, 42, 60, 70, 84, 90, 105, 120, 180, 210, 330, 420]);
        const coprime: [number, number][] = [];
        for (let a = 1; a * a <= k; a++) if (k % a === 0 && gcd(a, k / a) === 1) coprime.push([a, k / a]);
        const ans = coprime.length;
        const P = h * h * k;
        let c = 0;
        for (let a = 1; a * a <= P; a++) if (P % a === 0 && bruteHcf([a, P / a]) === h) c++;
        let allPairs = 0;
        for (let a = 1; a * a <= k; a++) if (k % a === 0) allPairs++;
        if (ans < 2) continue;
        return {
          prompt: `The product of two numbers is ${num(P)} and their HCF is ${h}. How many such pairs of numbers are possible? (Count (a, b) and (b, a) as one pair.)`,
          ...opts(rng, ans, [allPairs, ans * 2, ans - 1, ans + 1, ans + 2]),
          solution: `Let the numbers be ${num(h)}a and ${num(h)}b with a and b co-prime.\n${num(h)} × ${num(h)} × a × b = ${num(P)}, so a × b = ${num(k)}.\nCo-prime pairs: ${coprime.map(([a, b]) => `(${num(a)}, ${num(b)})`).join(", ")}.\nThat is ${num(ans)} pairs.`,
          shortcut: `Divide the product by HCF², then keep only co-prime factor pairs.`,
          check: c === ans,
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/hcf-lcm" bank={bank} />;
}
