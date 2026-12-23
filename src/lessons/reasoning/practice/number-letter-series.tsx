"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { gcd, num, opts, pick, ri, sample, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

/* -------------------------------------------------------------- Helpers */

const join = (s: readonly (number | string)[]) => s.map((v) => (typeof v === "number" ? num(v) : v)).join(", ");
const gaps = (s: readonly number[]) => s.slice(1).map((v, i) => v - s[i]);
const same = (s: readonly number[]) => s.every((v) => Math.abs(v - s[0]) < 1e-9);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** True if the whole series obeys one of the everyday rules. Used to make sure no wrong option also works. */
function simpleFit(s: readonly number[]): boolean {
  const d = gaps(s);
  const d2 = gaps(d);
  if (same(d) || same(d2)) return true;
  if (s.length >= 6 && same(gaps(d2))) return true;
  if (s.every((v) => v !== 0) && same(s.slice(1).map((v, i) => v / s[i]))) return true;
  // next = k × previous + c
  if (s[1] !== s[0]) {
    const k = (s[2] - s[1]) / (s[1] - s[0]);
    const c = s[1] - k * s[0];
    if (s.slice(1).every((v, i) => Math.abs(v - (k * s[i] + c)) < 1e-9)) return true;
  }
  if (s.slice(2).every((v, i) => v === s[i] + s[i + 1])) return true;
  if (s.length >= 6) {
    const odd = s.filter((_, i) => i % 2 === 0);
    const even = s.filter((_, i) => i % 2 === 1);
    const ap = (a: readonly number[]) => same(gaps(a));
    const gp = (a: readonly number[]) => same(a.slice(1).map((v, i) => v / a[i]));
    if ((ap(odd) && ap(even)) || (gp(odd) && gp(even))) return true;
  }
  return false;
}

const val = (o: string) => Number(o.replace(/,/g, ""));

/** No wrong option completes the series (put at index `at`) by an everyday rule. */
function onlyOne(series: readonly number[], at: number, q: { options: string[]; answer: number }): boolean {
  return q.options.every((o, i) => {
    if (i === q.answer) return val(o) === series[at];
    const t = series.slice();
    t[at] = val(o);
    return !simpleFit(t);
  });
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Letter at position p (1 = A); goes round after Z. */
const L = (p: number) => LETTERS[((((p - 1) % 26) + 26) % 26)];
const P = (c: string) => LETTERS.indexOf(c) + 1;
const step = (k: number) => (k > 0 ? `+${k}` : `−${-k}`);

const PRIMES = range(120)
  .map((i) => i + 2)
  .filter((n) => range(n - 2).every((i) => n % (i + 2) !== 0));

/** Terms of the rule "next = previous × n + extra(n)", with n = 1, 2, 3... */
function growing(a: number, extra: (n: number) => number, len: number): number[] {
  const s = [a];
  for (let n = 1; n < len; n++) s.push(s[n - 1] * n + extra(n));
  return s;
}

/** Indexes whose single change would let all seven terms sit on one "gaps grow steadily" series. */
function quadraticCulprits(s: readonly number[]): number[] {
  return range(s.length).filter((skip) => {
    const x = range(s.length).filter((i) => i !== skip);
    const [p, q, r] = x;
    const at = (t: number) =>
      (s[p] * (t - q) * (t - r)) / ((p - q) * (p - r)) +
      (s[q] * (t - p) * (t - r)) / ((q - p) * (q - r)) +
      (s[r] * (t - p) * (t - q)) / ((r - p) * (r - q));
    return x.every((i) => Math.abs(at(i) - s[i]) < 1e-6);
  });
}

/** Indexes that could be "the one wrong term" of a × then + (or + then ×) series, trying every such rule. */
function twoStepCulprits(s: readonly number[]): number[] {
  const found = new Set<number>();
  for (let k = 2; k <= 4; k++) {
    for (let c = -9; c <= 12; c++) {
      for (const mulFirst of [true, false]) {
        const next = (v: number, i: number) => ((i % 2 === 0) === mulFirst ? v * k : v + c);
        for (let skip = 0; skip < s.length; skip++) {
          const t = s.slice();
          if (skip === 0) {
            const back = mulFirst ? s[1] / k : s[1] - c;
            t[0] = back;
          } else t[skip] = next(t[skip - 1], skip - 1);
          if (t[skip] !== s[skip] && t.slice(1).every((v, i) => v === next(t[i], i))) found.add(skip);
        }
      }
    }
  }
  return [...found];
}

type Grid = { name: string; f: (a: number, b: number) => number; say: (a: number, b: number) => string };
const GRID: Grid[] = [
  { name: "first × second + first", f: (a, b) => a * b + a, say: (a, b) => `${a} × ${b} + ${a}` },
  { name: "first × second − second", f: (a, b) => a * b - b, say: (a, b) => `${a} × ${b} − ${b}` },
  { name: "first² + second", f: (a, b) => a * a + b, say: (a, b) => `${a}² + ${b}` },
  { name: "first² − second", f: (a, b) => a * a - b, say: (a, b) => `${a}² − ${b}` },
  { name: "(first + second) × 3", f: (a, b) => (a + b) * 3, say: (a, b) => `(${a} + ${b}) × 3` },
  { name: "first × second + first + second", f: (a, b) => a * b + a + b, say: (a, b) => `${a} × ${b} + ${a} + ${b}` },
  { name: "first² + second²", f: (a, b) => a * a + b * b, say: (a, b) => `${a}² + ${b}²` },
];
/** Other rules a solver might try on the grid. */
const OTHER_GRID: ((a: number, b: number) => number)[] = [
  (a, b) => a + b,
  (a, b) => a - b,
  (a, b) => a * b,
  (a, b) => (a + b) * 2,
  (a, b) => (a + b) ** 2,
  (a, b) => (a - b) ** 2,
  (a, b) => 2 * a + b,
  (a, b) => a + 2 * b,
  (a, b) => 3 * a + b,
  (a, b) => a * b + b,
  (a, b) => a * b - a,
  (a, b) => b * b + a,
  (a, b) => b * b - a,
  (a, b) => a * a - b * b,
  (a, b) => a * b * 2,
];

const hasShortPeriod = (s: string) => [1, 2, 3, 4, 5, 6].some((p) => [...s].every((c, i) => c === s[i % p]));

function fill(blanked: string, letters: string): string {
  let k = 0;
  return blanked.replace(/_/g, () => letters[k++]);
}

function letterWrongs(rng: Rng, right: number, extra: number[]): string[] {
  return [...extra, right + 1, right - 1, ...shuffle(rng, [right + 2, right - 2, right + 3])].map(L);
}

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "constant-step",
    level: 1,
    skill: "Same amount added or subtracted",
    make: (rng) => {
      const d = pick(rng, [3, 4, 6, 7, 8, 9, 11, 12, 13]);
      const up = rng() < 0.6;
      const a = up ? ri(rng, 2, 40) : ri(rng, 6 * d + 2, 6 * d + 40);
      const k = up ? d : -d;
      const s = range(6).map((i) => a + i * k);
      const shown = s.slice(0, 5);
      const q = opts(rng, s[5], [s[5] + 1, s[5] - 1, s[4] - k, s[5] + k, s[5] + 2]);
      return {
        prompt: `Find the next term: ${join(shown)}, ?`,
        ...q,
        solution: `Every term changes by ${step(k)}.\nNext term = ${s[4]} ${up ? "+" : "−"} ${d} = ${s[5]}.`,
        shortcut: `Subtract two neighbours. If the gap never changes, apply it once more.`,
        check: same(gaps(s)) && onlyOne(s, 5, q),
      };
    },
  },
  {
    id: "times",
    level: 1,
    skill: "Multiply or divide by the same number",
    make: (rng) => {
      const a = ri(rng, 2, 9);
      const r = pick(rng, [2, 3]);
      const down = rng() < 0.35;
      const up = range(6).map((i) => a * r ** i);
      const s = down ? up.slice().reverse() : up;
      const nxt = s[5];
      const q = opts(rng, nxt, [s[4] + (s[4] - s[3]), down ? s[4] - r : s[4] * (r + 1), nxt + r, nxt - a, nxt + 2 * a]);
      return {
        prompt: `Find the next term: ${join(s.slice(0, 5))}, ?`,
        ...q,
        solution: `Each term is the one before it ${down ? "÷" : "×"} ${r}.\nNext term = ${num(s[4])} ${down ? "÷" : "×"} ${r} = ${num(nxt)}.`,
        shortcut: `When the gaps grow or shrink very fast, divide one term by the other.`,
        check: s.slice(1).every((v, i) => (down ? v * r === s[i] : v === s[i] * r)) && onlyOne(s, 5, q),
      };
    },
  },
  {
    id: "powers",
    level: 1,
    skill: "Squares and cubes",
    make: (rng) => {
      const cube = rng() < 0.4;
      const e = cube ? 3 : 2;
      const m = cube ? ri(rng, 1, 7) : ri(rng, 2, 15);
      const s = range(6).map((i) => (m + i) ** e);
      const q = opts(rng, s[5], [s[4] + (s[4] - s[3]), (m + 6) ** e, s[5] + 1, s[5] - 1, s[4] * 2]);
      const word = cube ? "cubes" : "squares";
      return {
        prompt: `Find the next term: ${join(s.slice(0, 5))}, ?`,
        ...q,
        solution: `These are the ${word} of ${join(range(5).map((i) => m + i))}.\nNext comes ${m + 5}${cube ? "³" : "²"} = ${num(s[5])}.`,
        shortcut: `Know the squares up to 25 and the cubes up to 12 by heart, so they jump out at you.`,
        check: s.every((v, i) => Math.abs(Math.round(Math.pow(v, 1 / e)) - (m + i)) === 0) && onlyOne(s, 5, q),
      };
    },
  },
  {
    id: "letter-skip",
    level: 1,
    skill: "Letters with equal jumps",
    make: (rng) => {
      const k = pick(rng, [2, 3, 4]);
      const down = rng() < 0.4;
      const lo = ri(rng, 1, 26 - 5 * k);
      const jump = down ? -k : k;
      const start = down ? lo + 5 * k : lo;
      const pos = range(6).map((i) => start + i * jump);
      const s = pos.map(L);
      const q = textOpts(rng, s[5], letterWrongs(rng, pos[5], []));
      return {
        prompt: `What comes next: ${s.slice(0, 5).join(", ")}, ?`,
        ...q,
        solution: `Positions are ${pos.slice(0, 5).join(", ")}.\nEach jump is ${step(jump)}.\nNext position is ${pos[5]}, which is ${s[5]}.`,
        shortcut: `Use EJOTY (E 5, J 10, O 15, T 20, Y 25) to find positions fast.`,
        check: same(gaps(s.map(P))) && P(q.options[q.answer]) - P(s[4]) === jump,
      };
    },
  },
  {
    id: "two-steps",
    level: 1,
    skill: "Two steps taken in turn",
    make: (rng) => {
      const [a, b] = sample(rng, [2, 3, 4, 5, 6, 7, 9], 2);
      const s = [ri(rng, 1, 30)];
      for (let i = 0; i < 6; i++) s.push(s[i] + (i % 2 === 0 ? a : b));
      const q = opts(rng, s[6], [s[5] + a, s[6] + 1, s[6] - 1, s[5] + a + b, s[6] + 2]);
      return {
        prompt: `Find the next term: ${join(s.slice(0, 6))}, ?`,
        ...q,
        solution: `The gaps are ${gaps(s.slice(0, 6)).join(", ")}.\nThey go +${a}, +${b} in turn, so the next gap is +${b}.\nNext term = ${s[5]} + ${b} = ${s[6]}.`,
        shortcut: `Write the gaps under the series. A repeating pair of gaps is easy to spot.`,
        check: s[6] - s[4] === a + b && s[5] - s[3] === a + b && onlyOne(s, 6, q),
      };
    },
  },
  {
    id: "growing-gaps",
    level: 1,
    skill: "Gaps that grow by one",
    make: (rng) => {
      const a = ri(rng, 1, 30);
      const g = ri(rng, 2, 8);
      const s = [a];
      for (let i = 0; i < 5; i++) s.push(s[i] + g + i);
      const q = opts(rng, s[5], [s[4] + (s[4] - s[3]), s[5] + 1, s[5] + 2, s[5] - 2, s[4] + g]);
      return {
        prompt: `Find the next term: ${join(s.slice(0, 5))}, ?`,
        ...q,
        solution: `The gaps are ${gaps(s.slice(0, 5)).join(", ")}.\nEach gap is 1 more than the last, so the next gap is ${g + 4}.\nNext term = ${s[4]} + ${g + 4} = ${s[5]}.`,
        shortcut: `If the gaps are not equal, look at how the gaps change.`,
        check: s[5] === a + 5 * g + (4 * 5) / 2 && onlyOne(s, 5, q),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "second-difference",
    level: 2,
    skill: "Missing term using second differences",
    make: (rng) => {
      const a = ri(rng, 2, 25);
      const g = ri(rng, 3, 9);
      const k = ri(rng, 2, 6);
      const at = ri(rng, 2, 4);
      const s = range(6).map((i) => a + g * i + (k * i * (i - 1)) / 2);
      const shown = s.map((v, i) => (i === at ? "?" : num(v)));
      const mid = (s[at - 1] + s[at + 1]) / 2;
      const q = opts(rng, s[at], [Math.floor(mid), s[at] + k, s[at] - k, s[at] + 1, s[at] - 1]);
      return {
        prompt: `Find the missing term: ${shown.join(", ")}`,
        ...q,
        solution: `The full gaps must be ${gaps(s).join(", ")}, rising by ${k} each time.\nMissing term = ${s[at - 1]} + ${s[at] - s[at - 1]} = ${s[at]}.\nCheck the next one: ${s[at]} + ${s[at + 1] - s[at]} = ${s[at + 1]}.`,
        shortcut: `Write the gaps you can see. The two hidden gaps must keep the same second difference, ${k}.`,
        check: same(gaps(gaps(s))) && onlyOne(s, at, q),
      };
    },
  },
  {
    id: "times-plus",
    level: 2,
    skill: "Multiply, then add or subtract",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 3, 11);
        const k = pick(rng, [2, 3]);
        const c = pick(rng, [-3, -2, -1, 1, 2, 3, 5]);
        const s = [a];
        for (let i = 0; i < 5; i++) s.push(s[i] * k + c);
        if (s[1] <= s[0] || s[5] > 3000) continue;
        const sign = c > 0 ? "+" : "−";
        const q = opts(rng, s[5], [s[4] * k, s[4] * k - c, s[4] + (s[4] - s[3]), s[5] + k, s[5] - 1]);
        return {
          prompt: `Find the next term: ${join(s.slice(0, 5))}, ?`,
          ...q,
          solution: `Each term is the one before × ${k}, then ${sign} ${Math.abs(c)}.\n${num(s[3])} × ${k} ${sign} ${Math.abs(c)} = ${num(s[4])}.\nNext term = ${num(s[4])} × ${k} ${sign} ${Math.abs(c)} = ${num(s[5])}.`,
          shortcut: `The gaps are multiplied by ${k} each time: that tells you the multiplier.`,
          check: s.slice(1).every((v, i) => (v - c) / k === s[i]) && onlyOne(s, 5, q),
        };
      }
    },
  },
  {
    id: "wrong-term",
    level: 2,
    skill: "Find the wrong term",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 2, 30);
        const g = ri(rng, 3, 10);
        const k = ri(rng, 2, 5);
        const good = range(7).map((i) => a + g * i + (k * i * (i - 1)) / 2);
        const at = ri(rng, 2, 5);
        const s = good.slice();
        s[at] += pick(rng, [-2, -1, 1, 2, 3]);
        if (new Set(s).size !== 7 || gaps(s).some((v) => v <= 0)) continue;
        const bad = num(s[at]);
        const q = textOpts(rng, bad, shuffle(rng, s.filter((_, i) => i !== at)).map((v) => num(v)));
        const found = quadraticCulprits(s);
        return {
          prompt: `One term in this series is wrong. Which one?\n${join(s)}`,
          ...q,
          solution: `The gaps should rise by ${k} each time: ${gaps(good).join(", ")}.\nThe gaps we see are ${gaps(s).join(", ")}.\nSo the term after ${s[at - 1]} should be ${s[at - 1]} + ${good[at] - good[at - 1]} = ${good[at]}. The wrong term is ${bad}.`,
          shortcut: `One wrong term spoils two gaps side by side. The term they share is the culprit.`,
          check: found.length === 1 && found[0] === at,
        };
      }
    },
  },
  {
    id: "letter-number",
    level: 2,
    skill: "Letter and number groups",
    make: (rng) => {
      for (;;) {
        const k = pick(rng, [2, 3, 4]);
        const m = ri(rng, 2, 9);
        if (m === k) continue;
        const p = ri(rng, 1, 26 - 5 * k);
        const n = ri(rng, 1, 12);
        const lp = range(6).map((i) => p + i * k);
        const nm = range(6).map((i) => n + i * m);
        const term = (x: number, y: number) => `${L(x)}${y}`;
        const s = range(6).map((i) => term(lp[i], nm[i]));
        const q = textOpts(rng, s[5], [
          term(lp[5], nm[5] + 1),
          term(lp[5] + 1, nm[5]),
          ...shuffle(rng, [term(lp[5] - 1, nm[5]), term(lp[5], nm[5] - 1), term(lp[5], nm[4] + k), term(lp[5] + 1, nm[5] + 1)]),
        ]);
        const got = q.options[q.answer];
        return {
          prompt: `What comes next: ${s.slice(0, 5).join(", ")}, ?`,
          ...q,
          solution: `Letter positions are ${lp.slice(0, 5).join(", ")}, so the letters move +${k}.\nThe numbers are ${nm.slice(0, 5).join(", ")}, so they move +${m}.\nNext is position ${lp[5]} with number ${nm[4]} + ${m} = ${nm[5]}, that is ${s[5]}.`,
          shortcut: `Solve the letters and the numbers as two separate series. Options often get only one part right.`,
          check: P(got[0]) - P(s[4][0]) === k && Number(got.slice(1)) - Number(s[4].slice(1)) === m,
        };
      }
    },
  },
  {
    id: "interleaved",
    level: 2,
    skill: "Two series mixed together",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 3, 25);
        const b = ri(rng, 40, 70);
        const d = ri(rng, 3, 8);
        const e = pick(rng, [-7, -6, -5, -4, -3]);
        const s = range(9).map((i) => (i % 2 === 0 ? a + d * (i / 2) : b + e * ((i - 1) / 2)));
        const len = pick(rng, [7, 8]);
        const full = s.slice(0, len + 1);
        const nxt = full[len];
        const own = len % 2 === 0 ? d : e;
        const other = len % 2 === 0 ? e : d;
        const q = opts(rng, nxt, [full[len - 1] + other, full[len - 2] + other, nxt + 1, nxt - 1, full[len - 1] + own]);
        if (q.options.some((o) => val(o) < 0)) continue;
        return {
          prompt: `Find the next term: ${join(full.slice(0, len))}, ?`,
          ...q,
          solution: `The numbers go up and down, so split them by place.\nOdd places: ${full.slice(0, len).filter((_, i) => i % 2 === 0).join(", ")} (${step(d)}).\nEven places: ${full.slice(0, len).filter((_, i) => i % 2 === 1).join(", ")} (${step(e)}).\nThe missing term is in an ${len % 2 === 0 ? "odd" : "even"} place: ${full[len - 2]} ${own > 0 ? "+" : "−"} ${Math.abs(own)} = ${nxt}.`,
          shortcut: `Jumps that go up, down, up, down usually mean two series. Follow every second term.`,
          check: full.slice(2).every((v, i) => v - full[i] === (i % 2 === 0 ? d : e)) && onlyOne(full, len, q),
        };
      }
    },
  },
  {
    id: "repeat-blanks",
    level: 2,
    skill: "Repeating letters with blanks",
    make: (rng) => {
      for (;;) {
        const unit = pick(rng, ["abc", "aab", "abb", "acb", "abcc", "aabc", "abbc", "abcb", "aabb", "abac"]);
        const u = shuffle(rng, ["a", "b", "c"]);
        const word = [...unit].map((c) => u["abc".indexOf(c)]).join("");
        const len = word.length * (word.length === 3 ? 5 : 4);
        const full = range(len)
          .map((i) => word[i % word.length])
          .join("");
        const holes = sample(rng, range(len), 4).sort((x, y) => x - y);
        const seen = range(word.length).every((r) => range(len).filter((i) => i % word.length === r && !holes.includes(i)).length >= 2);
        if (!seen) continue;
        const blanked = [...full].map((c, i) => (holes.includes(i) ? "_" : c)).join("");
        const right = holes.map((i) => full[i]).join("");
        const letters = [...new Set(word)];
        const wrong = shuffle(
          rng,
          holes.flatMap((_, h) => letters.filter((c) => c !== right[h]).map((c) => right.slice(0, h) + c + right.slice(h + 1))),
        ).concat([...right].reverse().join(""), right.slice(1) + right[0]);
        const q = textOpts(rng, right, wrong.filter((w) => !hasShortPeriod(fill(blanked, w))));
        if (q.options.length !== 4) continue;
        return {
          prompt: `Which letters, filled in order, complete the pattern?\n${blanked}`,
          ...q,
          solution: `The group "${word}" repeats again and again.\nSo the full series is ${full}.\nThe letters that fall in the blanks are ${right}.`,
          shortcut: `Count the letters, try groups of 3 or 4, and compare the same place in each group.`,
          check: q.options.filter((o) => hasShortPeriod(fill(blanked, o))).join() === right,
        };
      }
    },
  },
  {
    id: "prime-gaps",
    level: 2,
    skill: "Gaps that are prime numbers",
    make: (rng) => {
      const a = ri(rng, 2, 40);
      const j = ri(rng, 1, 7);
      const s = [a];
      for (let i = 0; i < 6; i++) s.push(s[i] + PRIMES[j + i]);
      const g = PRIMES[j + 5];
      const q = opts(rng, s[6], [s[5] + PRIMES[j + 4] + 2, s[6] + 2, s[6] - 2, s[5] + PRIMES[j + 4], s[6] + 1]);
      return {
        prompt: `Find the next term: ${join(s.slice(0, 6))}, ?`,
        ...q,
        solution: `The gaps are ${gaps(s.slice(0, 6)).join(", ")}.\nThese are prime numbers in order, so the next gap is ${g}.\nNext term = ${s[5]} + ${g} = ${s[6]}.`,
        shortcut: `Odd gaps that skip 9 or 15 are a sign of primes.`,
        check: gaps(s).every((v, i) => PRIMES.indexOf(v) === j + i) && onlyOne(s, 6, q),
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "times-n-plus-n",
    level: 3,
    skill: "Multiplier and addend both grow",
    make: (rng) => {
      const squared = rng() < 0.5;
      const a = ri(rng, 2, 12);
      const extra = (n: number) => (squared ? n * n : n);
      const s = growing(a, extra, 6);
      const tail = (n: number) => (squared ? `${n}²` : `${n}`);
      const q = opts(rng, s[5], [s[4] * 5, s[4] * 5 + extra(4), s[4] * 4 + extra(4), s[5] + 5, s[5] - 5]);
      return {
        prompt: `Find the next term: ${join(s.slice(0, 5))}, ?`,
        ...q,
        solution: `Multiply by n, then add ${squared ? "n²" : "n"}, with n = 1, 2, 3, 4, 5 in turn.\n${s[0]} × 1 + ${tail(1)} = ${num(s[1])}.\n${num(s[1])} × 2 + ${tail(2)} = ${num(s[2])}.\n${num(s[2])} × 3 + ${tail(3)} = ${num(s[3])}.\nNext term = ${num(s[4])} × 5 + ${tail(5)} = ${num(s[5])}.`,
        shortcut: `If each ratio is a bit more than 1, 2, 3, 4, try "× n + something".`,
        check: s.slice(1).every((v, i) => (v - extra(i + 1)) / (i + 1) === s[i]) && onlyOne(s, 5, q),
      };
    },
  },
  {
    id: "wrong-two-step",
    level: 3,
    skill: "Wrong term in a two-step rule",
    make: (rng) => {
      for (;;) {
        const k = pick(rng, [2, 3]);
        const c = pick(rng, [-3, -2, 2, 3, 4, 5, 7]);
        const good = [ri(rng, 4, 12)];
        for (let i = 0; i < 6; i++) good.push(i % 2 === 0 ? good[i] * k : good[i] + c);
        const at = ri(rng, 2, 5);
        const s = good.slice();
        s[at] += pick(rng, [-2, -1, 1, 2]);
        if (new Set(s).size !== 7 || s.some((v) => v <= 0 || v > 999)) continue;
        const found = twoStepCulprits(s);
        if (found.length !== 1 || found[0] !== at) continue;
        const bad = num(s[at]);
        const q = textOpts(rng, bad, shuffle(rng, s.filter((_, i) => i !== at)).map((v) => num(v)));
        const sign = c > 0 ? "+" : "−";
        const byTimes = (at - 1) % 2 === 0;
        return {
          prompt: `One term in this series is wrong. Which one?\n${join(s)}`,
          ...q,
          solution: `The rule is × ${k}, then ${sign} ${Math.abs(c)}, taken in turn.\nThe term after ${good[at - 1]} should be ${good[at - 1]} ${byTimes ? "×" : sign} ${byTimes ? k : Math.abs(c)} = ${good[at]}.\nWe see ${bad} there, so the wrong term is ${bad}.`,
          shortcut: `Test the rule on the first few steps, then walk forward until it breaks.`,
          check: good.every((v, i) => i === 0 || v === ((i - 1) % 2 === 0 ? good[i - 1] * k : good[i - 1] + c)) && s.filter((v, i) => v !== good[i]).length === 1,
        };
      }
    },
  },
  {
    id: "cubes-shifted",
    level: 3,
    skill: "Cubes with something added or taken away",
    make: (rng) => {
      const kind = pick(rng, ["+n", "−n", "+1", "−1"] as const);
      const f = (n: number) => (kind === "+n" ? n ** 3 + n : kind === "−n" ? n ** 3 - n : kind === "+1" ? n ** 3 + 1 : n ** 3 - 1);
      const m = ri(rng, 2, 8);
      const s = range(6).map((i) => f(m + i));
      const n = m + 5;
      const tail = kind === "+n" ? `+ ${n}` : kind === "−n" ? `− ${n}` : kind === "+1" ? "+ 1" : "− 1";
      const q = opts(rng, s[5], [n ** 3, s[4] + (s[4] - s[3]), s[5] + 2, 2 * n ** 3 - s[5], s[5] + n]);
      return {
        prompt: `Find the next term: ${join(s.slice(0, 5))}, ?`,
        ...q,
        solution: `Compare with the cubes ${join(range(5).map((i) => (m + i) ** 3))}.\nEach term is n³ ${kind.replace("+", "+ ").replace("−", "− ")}, with n from ${m}.\nNext term = ${n}³ ${tail} = ${num(s[5])}.`,
        shortcut: `Terms close to 8, 27, 64, 125 point to cubes with a small change.`,
        check: s.every((v, i) => v === f(m + i) && Math.round(Math.cbrt(v)) === m + i) && onlyOne(s, 5, q),
      };
    },
  },
  {
    id: "letter-groups",
    level: 3,
    skill: "Letter groups, each place moves differently",
    make: (rng) => {
      const steps = sample(rng, [1, 2, 3, 4, -1, -2, -3], 3);
      const start = [ri(rng, 1, 26), ri(rng, 1, 26), ri(rng, 1, 26)];
      const group = (i: number) => start.map((p, j) => L(p + steps[j] * i)).join("");
      const s = range(6).map(group);
      const right = s[5];
      const bump = (j: number, by: number) => right.slice(0, j) + L(P(right[j]) + by) + right.slice(j + 1);
      const q = textOpts(rng, right, shuffle(rng, [bump(0, 1), bump(1, -1), bump(2, 1), bump(0, -1), bump(1, 1), bump(2, -1)]));
      const got = q.options[q.answer];
      return {
        prompt: `What comes next: ${s.slice(0, 5).join(", ")}, ?`,
        ...q,
        solution: `Follow one place at a time.\nFirst letters ${s.slice(0, 5).map((g) => g[0]).join(", ")} move ${step(steps[0])}.\nSecond letters ${s.slice(0, 5).map((g) => g[1]).join(", ")} move ${step(steps[1])}.\nThird letters ${s.slice(0, 5).map((g) => g[2]).join(", ")} move ${step(steps[2])}.\nSo the next group is ${right}.`,
        shortcut: `Solve the first letter and cross out options, then the second. After Z comes A again.`,
        check: [0, 1, 2].every((j) => (P(got[j]) - P(s[4][j]) - steps[j]) % 26 === 0),
      };
    },
  },
  {
    id: "square-gaps",
    level: 3,
    skill: "Gaps that are squares",
    make: (rng) => {
      const a = ri(rng, 2, 40);
      const m = ri(rng, 2, 7);
      const down = rng() < 0.3;
      const up = [a];
      for (let i = 0; i < 5; i++) up.push(up[i] + (m + i) ** 2);
      const s = down ? up.slice().reverse() : up;
      const g = gaps(s).map(Math.abs);
      const last = down ? m : m + 4;
      const nxt = s[5];
      const sign = down ? "−" : "+";
      const q = opts(rng, nxt, [s[4] + (s[4] - s[3]), nxt + 2, nxt - 2, nxt + 10, nxt - 1]);
      return {
        prompt: `Find the next term: ${join(s.slice(0, 5))}, ?`,
        ...q,
        solution: `The gaps are ${g.slice(0, 4).join(", ")}.\nThese are the squares of ${range(4).map((i) => (down ? m + 4 - i : m + i)).join(", ")}, so the next gap is ${last}².\nNext term = ${s[4]} ${sign} ${last * last} = ${nxt}.`,
        shortcut: `When the second differences are not constant, check whether the first gaps are squares.`,
        check: g.every((v, i) => Math.sqrt(v) === (down ? m + 4 - i : m + i)) && onlyOne(s, 5, q),
      };
    },
  },
  {
    id: "fractions",
    level: 3,
    skill: "Fraction series",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 1, 9);
        const d = ri(rng, 2, 5);
        const kind = pick(rng, ["double", "square", "gaps"] as const);
        const b = kind === "square" ? ri(rng, 3, 8) : ri(rng, 3, 13);
        const e = ri(rng, 3, 7);
        const top = range(6).map((i) => a + d * i);
        const bottom = range(6).map((i) => (kind === "double" ? b * 2 ** i : kind === "square" ? (b + i) ** 2 : b + e * i + i * (i - 1)));
        if (top.some((t, i) => gcd(t, bottom[i]) !== 1)) continue;
        const f = (t: number, u: number) => `${t}/${u}`;
        const [t, u] = [top[5], bottom[5]];
        const oldGapTop = bottom[4] + (bottom[4] - bottom[3]);
        const wrong = [f(t, oldGapTop), f(t + 1, u), ...shuffle(rng, [f(t - 1, u), f(t, u + 2), f(t + d, u), f(t, u - 2)])];
        const q = textOpts(rng, f(t, u), wrong);
        const rule =
          kind === "double"
            ? `The denominators double each time: ${bottom[4]} × 2 = ${u}.`
            : kind === "square"
              ? `The denominators are the squares of ${range(5).map((i) => b + i).join(", ")}: next is ${b + 5}² = ${u}.`
              : `The denominator gaps are ${gaps(bottom.slice(0, 5)).join(", ")}, rising by 2: ${bottom[4]} + ${u - bottom[4]} = ${u}.`;
        const [gt, gu] = q.options[q.answer].split("/").map(Number);
        return {
          prompt: `Find the next term: ${range(5).map((i) => f(top[i], bottom[i])).join(", ")}, ?`,
          ...q,
          solution: `Treat the top and bottom as two series.\nThe numerators rise by ${d}: ${top[4]} + ${d} = ${t}.\n${rule}\nNext term is ${f(t, u)}.`,
          shortcut: `Never cross-multiply first. Read the numerators alone, then the denominators alone.`,
          check:
            gt - top[4] === top[1] - top[0] &&
            (kind === "double" ? gu === 2 * bottom[4] : kind === "square" ? Math.sqrt(gu) - Math.sqrt(bottom[4]) === 1 : gu - 2 * bottom[4] + bottom[3] === 2),
        };
      }
    },
  },
  {
    id: "grid",
    level: 3,
    skill: "Number grid with a row rule",
    make: (rng) => {
      for (;;) {
        const rule = pick(rng, GRID);
        const rows = range(3).map(() => [ri(rng, 3, 12), ri(rng, 2, 9)]);
        const [x, y, z] = rows.map(([a, b]) => rule.f(a, b));
        const ans = z;
        if (new Set(rows.map((r) => r.join())).size !== 3 || Math.min(x, y, z) <= 0 || rows.some(([a, b]) => a === b)) continue;
        const all = [...GRID.map((g) => g.f), ...OTHER_GRID];
        const fits = all.filter((f) => f(rows[0][0], rows[0][1]) === x && f(rows[1][0], rows[1][1]) === y);
        if (fits.some((f) => f(rows[2][0], rows[2][1]) !== ans)) continue;
        const [a, b] = rows[2];
        const q = opts(rng, ans, [a * b, a * b + b, a * a + b, a * b + a, ans + a, ans - b]);
        return {
          prompt: (
            <div>
              <p>In each row, the third number is made from the first two by the same rule. Find the missing number.</p>
              <div className="overflow-x-auto">
                <table className="border-collapse text-sm">
                  <tbody>
                    {rows.map(([p, r], i) => (
                      <tr key={i}>
                        <td className="border border-slate-300 px-3 py-1">{p}</td>
                        <td className="border border-slate-300 px-3 py-1">{r}</td>
                        <td className="border border-slate-300 px-3 py-1">{i === 0 ? x : i === 1 ? y : "?"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ),
          ...q,
          solution: `The rule is ${rule.name}.\nRow 1: ${rule.say(rows[0][0], rows[0][1])} = ${x}.\nRow 2: ${rule.say(rows[1][0], rows[1][1])} = ${y}.\nRow 3: ${rule.say(a, b)} = ${ans}.`,
          shortcut: `Find a rule for row 1, then test it on row 2 before using it on row 3.`,
          check: fits.length > 0 && fits.every((f) => f(a, b) === val(q.options[q.answer])),
        };
      }
    },
  },
  {
    id: "products",
    level: 3,
    skill: "Products of consecutive numbers",
    make: (rng) => {
      const primes = rng() < 0.5;
      const m = primes ? ri(rng, 0, 8) : ri(rng, 1, 10);
      const factors = (i: number) => (primes ? [PRIMES[m + i], PRIMES[m + i + 1]] : [m + i, m + i + 1, m + i + 2]);
      const s = range(6).map((i) => factors(i).reduce((x, y) => x * y, 1));
      const last = factors(5);
      const q = opts(rng, s[5], [
        s[4] + (s[4] - s[3]),
        primes ? last[0] * (last[0] + 2) : s[5] - last[1] * last[2],
        primes ? last[0] * last[0] : s[4] + 3 * last[0] * last[1],
        s[5] + last[0],
        s[5] - last[0],
      ]);
      return {
        prompt: `Find the next term: ${join(s.slice(0, 5))}, ?`,
        ...q,
        solution: `Each term is a product of ${primes ? "two prime numbers next to each other" : "three numbers in a row"}.\n${factors(0).join(" × ")} = ${num(s[0])}, then ${factors(1).join(" × ")} = ${num(s[1])}, and so on.\nNext term = ${last.join(" × ")} = ${num(s[5])}.`,
        shortcut: `Break the first two or three terms into factors. A shared factor between neighbours shows the pattern.`,
        check: s.slice(1).every((v, i) => (primes ? v % PRIMES[m + i + 1] === 0 && s[i] % PRIMES[m + i + 1] === 0 : v * (m + i) === s[i] * (m + i + 3))) && onlyOne(s, 5, q),
      };
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/number-letter-series" bank={bank} />;
}
