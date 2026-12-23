"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { fixedOpts, frac, gcd, mixed, near, num, opts, pick, ri, sample, shuffle, textOpts, type Template } from "@/lib/practice";

/** Works out a chain such as [5, "+", 3, "×", 4] with × and ÷ first, each rank left to right. */
function evaluate(tokens: readonly (number | string)[]): number {
  const terms: number[] = [tokens[0] as number];
  const signs: string[] = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i] as string;
    const v = tokens[i + 1] as number;
    if (op === "×") terms[terms.length - 1] *= v;
    else if (op === "÷") terms[terms.length - 1] /= v;
    else {
      signs.push(op);
      terms.push(v);
    }
  }
  return signs.reduce((s, op, i) => (op === "+" ? s + terms[i + 1] : s - terms[i + 1]), terms[0]);
}

/** A proper fraction in lowest terms with denominator d. */
function properTop(rng: Parameters<Template["make"]>[0], d: number): number {
  for (;;) {
    const a = ri(rng, 1, d - 1);
    if (gcd(a, d) === 1) return a;
  }
}

const surd = (c: number, m: number) => (c === 1 ? `√${m}` : `${c}√${m}`);

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "bodmas",
    level: 1,
    skill: "BODMAS with four operations",
    make: (rng) => {
      const a = ri(rng, 15, 60);
      const b = ri(rng, 3, 12);
      const c = ri(rng, 3, 9);
      const e = ri(rng, 3, 9);
      const q = ri(rng, 2, 12);
      const d = e * q;
      if (rng() < 0.5) {
        const ans = a + b * c - q;
        return {
          prompt: `Simplify: ${a} + ${b} × ${c} − ${d} ÷ ${e}`,
          ...opts(rng, ans, [(a + b) * c - q, a + b * c - d, a + b * c + q, (a + b * c - d) / e, ans + 10, ans - 2]),
          solution: `First × and ÷: ${b} × ${c} = ${b * c} and ${d} ÷ ${e} = ${q}.\nThen left to right: ${a} + ${b * c} − ${q} = ${ans}.`,
          shortcut: `Put a small bracket round each × and ÷ before you add anything.`,
          check: evaluate([a, "+", b, "×", c, "−", d, "÷", e]) === ans,
        };
      }
      const ans = q * c + a - b;
      return {
        prompt: `Simplify: ${d} ÷ ${e} × ${c} + ${a} − ${b}`,
        ...opts(rng, ans, [a - b + d / (e * c), q * c + a + b, q + c + a - b, q * c - a + b, ans + c, ans - 10]),
        solution: `÷ and × have the same rank, so go left to right.\n${d} ÷ ${e} = ${q}, then ${q} × ${c} = ${q * c}.\n${q * c} + ${a} − ${b} = ${ans}.`,
        shortcut: `Do not do ${e} × ${c} first: × does not come before ÷.`,
        check: evaluate([d, "÷", e, "×", c, "+", a, "−", b]) === ans,
      };
    },
  },
  {
    id: "fraction-sum",
    level: 1,
    skill: "Adding two fractions",
    make: (rng) => {
      const [b, d] = pick(rng, [[2, 3], [3, 4], [4, 5], [2, 5], [3, 5], [4, 6], [6, 8], [5, 6], [3, 8], [8, 12], [5, 8], [6, 9], [4, 7]] as const);
      const a = properTop(rng, b);
      const c = properTop(rng, d);
      const L = (b * d) / gcd(b, d);
      const top = a * (L / b) + c * (L / d);
      const ans = mixed(top, L);
      return {
        prompt: `What is ${a}/${b} + ${c}/${d}?`,
        ...textOpts(
          rng,
          ans,
          shuffle(rng, [mixed(a + c, b + d), mixed(a + c, L), mixed(a * c, b * d), mixed(a * d + c * b, b + d), mixed(top + 1, L), mixed(top + 2, L), mixed(top + L, L)]),
        ),
        solution: `The LCM of ${b} and ${d} is ${L}.\n${a}/${b} = ${a * (L / b)}/${L} and ${c}/${d} = ${c * (L / d)}/${L}.\nSum = ${top}/${L}${ans === `${top}/${L}` ? "" : `, which is ${ans}`}.`,
        shortcut: `Never add the bottoms. Make the bottoms equal first, then add only the tops.`,
        check: near(top / L - a / b, c / d),
      };
    },
  },
  {
    id: "decimal-product",
    level: 1,
    skill: "Multiplying decimals",
    make: (rng) => {
      const a = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25]);
      const b = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 15]);
      const two = rng() < 0.5;
      const x = a / 10;
      const y = b / (two ? 100 : 10);
      const places = two ? 3 : 2;
      const v = (a * b) / 10 ** places;
      const f = (n: number) => num(n, 4);
      return {
        prompt: `What is ${f(x)} × ${f(y)}?`,
        ...textOpts(rng, f(v), [f(v * 10), f(v / 10), f(v * 100), f(x + y), f((a * b + 1) / 10 ** places), f((a * b) / 10 ** places + 1)]),
        solution: `Multiply without the points: ${a} × ${b} = ${a * b}.\nThe two numbers have ${places} decimal places in all.\nSo the answer is ${f(v)}.`,
        shortcut: `Count the digits after the point in both numbers. The answer needs that many places.`,
        check: near(v / y, x),
      };
    },
  },
  {
    id: "square-root",
    level: 1,
    skill: "Square root of a perfect square",
    make: (rng) => {
      const n = ri(rng, 26, 135);
      const sq = n * n;
      const u = n % 10;
      const twin = n - u + (10 - u);
      let found = 0;
      for (let r = 1; r <= 200; r++) if (r * r === sq) found = r;
      return {
        prompt: `Find the value of √${num(sq)}.`,
        ...opts(rng, n, [twin === n ? n + 5 : twin, n + 10, n - 10, n + 2, n - 2]),
        solution: `${Math.floor(n / 10) * 10}² = ${num((Math.floor(n / 10) * 10) ** 2)} and ${(Math.floor(n / 10) + 1) * 10}² = ${num(((Math.floor(n / 10) + 1) * 10) ** 2)}, so the root is from ${Math.floor(n / 10) * 10} to ${(Math.floor(n / 10) + 1) * 10}.\nThe last digit of ${num(sq)} narrows down the last digit of the root.\n${n}² = ${num(sq)}, so the root is ${n}.`,
        shortcut: `First find the two tens the root lies between, then test the last digit.`,
        check: found === n,
      };
    },
  },
  {
    id: "quick-square",
    level: 1,
    skill: "Quick squares",
    make: (rng) => {
      const near100 = rng() < 0.5;
      const n = near100 ? pick(rng, [91, 92, 93, 94, 95, 96, 97, 98, 99, 101, 102, 103, 104, 105, 106, 107, 108, 109]) : 10 * ri(rng, 3, 12) + 5;
      const v = n * n;
      let added = 0;
      for (let i = 0; i < n; i++) added += n;
      const d = n - 100;
      const t = Math.floor(n / 10);
      return {
        prompt: `What is ${n}²?`,
        ...opts(rng, v, near100 ? [v - 100, v + 100, v - 2 * d * d, v + 200, v - 200] : [100 * t * t + 25, v + 100, v - 100, v + 200, v - 50]),
        solution: near100
          ? `${n} is ${Math.abs(d)} ${d < 0 ? "below" : "above"} 100.\nLeft part: ${n} ${d < 0 ? "−" : "+"} ${Math.abs(d)} = ${n + d}. Right part: ${Math.abs(d)}² = ${d * d}, written in two places.\nSo ${n}² = ${num(v)}.`
          : `The number ends in 5, so take ${t} × ${t + 1} = ${t * (t + 1)}.\nWrite 25 after it.\nSo ${n}² = ${num(v)}.`,
        shortcut: near100 ? `Near 100: (number ± gap), then gap² in two places.` : `n5² is n × (n + 1) followed by 25.`,
        check: added === v,
      };
    },
  },
  {
    id: "missing-number",
    level: 1,
    skill: "Missing number in an equation",
    make: (rng) => {
      const x = ri(rng, 4, 20);
      const a = ri(rng, 3, 12);
      const c = ri(rng, 3, 9);
      const q = ri(rng, 3, 15);
      const b = c * q;
      const d = a * x + q;
      return {
        prompt: `What number should come in place of ?\n? × ${a} + ${b} ÷ ${c} = ${d}`,
        ...opts(rng, x, [(d + q) / a, (d - b) / a, x + 1, x - 1, d - q - a, x + 2]),
        solution: `First ${b} ÷ ${c} = ${q}.\nSo ? × ${a} = ${d} − ${q} = ${d - q}.\n? = ${d - q} ÷ ${a} = ${x}.`,
        shortcut: `Solve the known ÷ first, then undo + before you undo ×.`,
        check: x * a + b / c === d,
      };
    },
  },
  {
    id: "of-fraction-percent",
    level: 1,
    skill: "\"Of\" with a fraction and a percent",
    make: (rng) => {
      const b = pick(rng, [3, 4, 5, 8]);
      const a = properTop(rng, b);
      const X = b * ri(rng, 12, 40);
      const p = pick(rng, [10, 15, 20, 25, 40, 60, 75]);
      const Y = 20 * ri(rng, 3, 20);
      const u = (a * X) / b;
      const v = (p * Y) / 100;
      return {
        prompt: `Simplify: ${a}/${b} of ${X} + ${p}% of ${Y}`,
        ...opts(rng, u + v, [(X / a) * b + v, u + p, u + v + 10, u + v - 10, X / b + v, Math.abs(u - v)]),
        solution: `${a}/${b} of ${X} = ${u}.\n${p}% of ${Y} = ${v}.\nTotal = ${u} + ${v} = ${u + v}.`,
        shortcut: `Work out each "of" first: divide by the bottom number, then multiply by the top.`,
        check: near((u * b) / a, X) && near(((u + v - u) * 100) / Y, p),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "nested-brackets",
    level: 2,
    skill: "Nested brackets with a fraction",
    make: (rng) => {
      const q = pick(rng, [3, 4, 5, 6, 8]);
      const p = properTop(rng, q);
      const g = ri(rng, 3, 9);
      const d = ri(rng, 2, 9);
      const c = d + g;
      const h = ri(rng, 3, 12);
      const Y = g * h;
      const k = ri(rng, 6, 20);
      const X = q * k + h;
      const e = ri(rng, 5, 30);
      const ans = p * k + e;
      return {
        prompt: `Simplify: ${p}/${q} of [${X} − {${Y} ÷ (${c} − ${d})}] + ${e}`,
        ...opts(rng, ans, [(p * X) / q - h + e, (p * (X + h)) / q + e, k + e, p * k - e, ans + p, ans + 10, ans - 10]),
        solution: `Inner bracket: ${c} − ${d} = ${g}.\nNext: ${Y} ÷ ${g} = ${h}, and ${X} − ${h} = ${X - h}.\n${p}/${q} of ${X - h} = ${p * k}.\n${p * k} + ${e} = ${ans}.`,
        shortcut: `Open brackets from the inside out: ( ), then { }, then [ ].`,
        check: near(((ans - e) * q) / p + Y / (c - d), X),
      };
    },
  },
  {
    id: "surds",
    level: 2,
    skill: "Adding surds",
    make: (rng) => {
      for (;;) {
        const m = pick(rng, [2, 3, 5, 6, 7]);
        const [a, b, c] = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 3);
        const r = a + b - c;
        if (r < 2) continue;
        return {
          prompt: `Simplify: √${a * a * m} + √${b * b * m} − √${c * c * m}`,
          ...textOpts(rng, surd(r, m), shuffle(rng, [`√${a * a * m + b * b * m - c * c * m}`, surd(a + b + c, m), surd(r + 1, m), surd(r, 3 * m), surd(r - 1, m), surd(1, m), surd(r - 2 > 0 ? r - 2 : r + 2, m)])),
          solution: `√${a * a * m} = ${a}√${m}, √${b * b * m} = ${b}√${m} and √${c * c * m} = ${c}√${m}.\nSo we have (${a} + ${b} − ${c}) lots of √${m}.\nAnswer = ${r}√${m}.`,
          shortcut: `Never add the numbers under different roots. Take out the square factor first.`,
          check: near(Math.sqrt(a * a * m) + Math.sqrt(b * b * m) - Math.sqrt(c * c * m), r * Math.sqrt(m)),
        };
      }
    },
  },
  {
    id: "approximation",
    level: 2,
    skill: "Nearest value",
    make: (rng) => {
      const p = pick(rng, [20, 25, 40, 60]);
      const A = 20 * ri(rng, 15, 45);
      const B = ri(rng, 11, 19);
      const C = ri(rng, 11, 19);
      const off = () => pick(rng, [-3, -2, -1, 1, 2, 3]) / 100;
      const p1 = p + off();
      const A1 = A + off();
      const B1 = B + off();
      const C1 = C + off();
      const ans = (p * A) / 100 + B * C;
      const exact = (p1 * A1) / 100 + B1 * C1;
      const o = opts(rng, ans, [ans + 40, ans - 40, ans + 80, ans - 70, ans + 120]);
      return {
        prompt: `What approximate value should come in place of ?\n${num(p1)}% of ${num(A1)} + ${num(B1)} × ${num(C1)} = ?`,
        ...o,
        solution: `Round each number: ${p}% of ${A} + ${B} × ${C}.\n${p}% of ${A} = ${(p * A) / 100} and ${B} × ${C} = ${B * C}.\n${(p * A) / 100} + ${B * C} = ${ans}.`,
        shortcut: `The options are far apart, so round to whole numbers and do not multiply decimals.`,
        check: o.options.every((s, i) => i === o.answer || Math.abs(Number(s.replace(/,/g, "")) - exact) > Math.abs(ans - exact) + 10),
      };
    },
  },
  {
    id: "difference-of-squares",
    level: 2,
    skill: "Difference of two big squares",
    make: (rng) => {
      const S = pick(rng, [200, 500, 1000, 2000, 5000, 10000]);
      const d = 2 * ri(rng, 3, 40);
      const a = (S + d) / 2;
      const b = (S - d) / 2;
      return {
        prompt: `What is the value of ${num(a)}² − ${num(b)}²?`,
        ...opts(rng, S * d, [d * d, (S * d) / 2, S * d * 2, S * (d + 2), S * (d - 2), S * d + d * d]),
        solution: `Use a² − b² = (a − b) × (a + b).\na − b = ${num(d)} and a + b = ${num(S)}.\n${num(d)} × ${num(S)} = ${num(S * d)}.`,
        shortcut: `Never square two big numbers. Multiply their difference by their sum.`,
        check: a * a - b * b === S * d,
      };
    },
  },
  {
    id: "missing-under-root",
    level: 2,
    skill: "Missing number under a root",
    make: (rng) => {
      const k = ri(rng, 9, 25);
      const a = ri(rng, 12, 70);
      const b = ri(rng, 3, 9);
      const x = k * k - a;
      return {
        prompt: `What number should come in place of ?\n√(? + ${a}) × ${b} = ${k * b}`,
        ...opts(rng, x, [k * k + a, k * k, (k - b) * (k - b) - a, x + 10, x - 2 * k, x + 2 * k]),
        solution: `√(? + ${a}) = ${k * b} ÷ ${b} = ${k}.\nSquare both sides: ? + ${a} must be ${k}², which is ${k * k}.\n? = ${k * k} − ${a} = ${x}.`,
        shortcut: `Undo from outside in: first ÷ ${b}, then square, then subtract ${a}.`,
        check: near(Math.sqrt(x + a) * b, k * b),
      };
    },
  },
  {
    id: "recurring-decimal",
    level: 2,
    skill: "Recurring decimal to fraction",
    make: (rng) => {
      for (;;) {
        const mixedKind = rng() < 0.5;
        const a = ri(rng, 1, 8);
        const b = ri(rng, 1, 8);
        if (a === b) continue;
        const n = 10 * a + b;
        const top = mixedKind ? n - a : n;
        const bottom = mixedKind ? 90 : 99;
        const ans = frac(top, bottom);
        const shown = mixedKind ? `0.${a}${b}${b}${b}… (only the digit ${b} repeats)` : `0.${a}${b}${a}${b}… (the digits ${a}${b} repeat)`;
        let r = top;
        let digits = "";
        for (let i = 0; i < 4; i++) {
          r *= 10;
          digits += Math.floor(r / bottom);
          r %= bottom;
        }
        return {
          prompt: `Write as a fraction in lowest terms: ${shown}`,
          ...textOpts(
            rng,
            ans,
            mixedKind
              ? [frac(n, 99), frac(n, 90), frac(n, 100), frac(top, 99), frac(top, 100), frac(n - b, 90)]
              : [frac(n, 100), frac(n, 90), frac(n - a, 90), frac(n, 999), frac(10 * b + a, 99), frac(n + 1, 99)],
          ),
          solution: mixedKind
            ? `Here one digit after the point does not repeat and one digit does.\nTop = ${n} − ${a} = ${top}. Bottom = 90 (one 9 for the repeating digit, one 0 for the other).\n${top}/90 in lowest terms is ${ans}.`
            : `Two digits repeat, so put ${n} over 99.\n${n}/99 in lowest terms is ${ans}.`,
          shortcut: mixedKind ? `(all digits − non-repeating digits) over 9s for repeating places and 0s for the others.` : `As many 9s below as there are repeating digits.`,
          check: digits === (mixedKind ? `${a}${b}${b}${b}` : `${a}${b}${a}${b}`),
        };
      }
    },
  },
  {
    id: "compare-fractions",
    level: 2,
    skill: "Largest or smallest fraction",
    make: (rng) => {
      for (;;) {
        const list: [number, number][] = [];
        while (list.length < 4) {
          const q = ri(rng, 7, 19);
          const p = ri(rng, Math.ceil(q * 0.55), Math.floor(q * 0.9));
          if (gcd(p, q) !== 1) continue;
          if (list.some(([x, y]) => Math.abs(x / y - p / q) < 0.02)) continue;
          list.push([p, q]);
        }
        const large = rng() < 0.5;
        const sorted = list.slice().sort((x, y) => x[0] / x[1] - y[0] / y[1]);
        const best = large ? sorted[3] : sorted[0];
        const second = large ? sorted[2] : sorted[1];
        if (Math.abs(best[0] / best[1] - second[0] / second[1]) > 0.08) continue;
        const names = shuffle(rng, list).map(([p, q]) => `${p}/${q}`);
        const ans = `${best[0]}/${best[1]}`;
        return {
          prompt: `Which of these fractions is the ${large ? "largest" : "smallest"}?\n${names.join(", ")}`,
          ...fixedOpts(names, ans),
          solution: `Turn each into a percent (≈):\n${sorted.map(([p, q]) => `${p}/${q} ≈ ${num((p / q) * 100)}%`).join(", ")}.\nSo the ${large ? "largest" : "smallest"} is ${ans}.`,
          shortcut: `Compare two at a time by cross-multiplying: a/b is bigger than c/d if a × d is bigger than c × b.`,
          check: list.every(([p, q]) => (large ? best[0] * q >= p * best[1] : best[0] * q <= p * best[1])),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "fourth-power",
    level: 3,
    skill: "From x + 1/x to x⁴ + 1/x⁴",
    make: (rng) => {
      const plus = rng() < 0.5;
      const k = ri(rng, plus ? 3 : 1, plus ? 9 : 7);
      const sq = plus ? k * k - 2 : k * k + 2;
      const ans = sq * sq - 2;
      const x = (k + Math.sqrt(k * k + (plus ? -4 : 4))) / 2;
      return {
        prompt: `If x ${plus ? "+" : "−"} 1/x = ${k}, what is the value of x⁴ + 1/x⁴?`,
        ...opts(rng, ans, [sq * sq, sq * sq + 2, k ** 4, (plus ? k * k + 2 : k * k - 2) ** 2 - 2, k ** 4 - 2, ans - 4]),
        solution: `Square both sides: x² + 1/x² = ${k}² ${plus ? "−" : "+"} 2 = ${sq}.\nSquare again: x⁴ + 1/x⁴ = ${sq}² − 2 = ${num(ans)}.`,
        shortcut: `Square twice. The first step is ${plus ? "−2 after x + 1/x" : "+2 after x − 1/x"}; the second step is always −2.`,
        check: near(x ** 4 + 1 / x ** 4, ans),
      };
    },
  },
  {
    id: "cube-reciprocal",
    level: 3,
    skill: "From x + 1/x to cubes",
    make: (rng) => {
      const plus = rng() < 0.5;
      const k = ri(rng, 3, 12);
      const ans = plus ? k ** 3 - 3 * k : k ** 3 + 3 * k;
      const x = (k + Math.sqrt(k * k + (plus ? -4 : 4))) / 2;
      const s = plus ? "+" : "−";
      return {
        prompt: `If x ${s} 1/x = ${k}, find x³ ${s} 1/x³.`,
        ...opts(rng, ans, [plus ? k ** 3 + 3 * k : k ** 3 - 3 * k, k ** 3, plus ? k ** 3 - 3 : k ** 3 + 3, k * k + (plus ? -2 : 2), ans + 2 * k, ans - k]),
        solution: `Cube both sides: x³ ${s} 1/x³ ${s} 3 × (x ${s} 1/x) is the cube of ${k}.\nSo the value is ${k}³ ${plus ? "−" : "+"} 3 × ${k} = ${num(ans)}.`,
        shortcut: plus ? `x + 1/x = k gives k³ − 3k.` : `x − 1/x = k gives k³ + 3k.`,
        check: near(plus ? x ** 3 + 1 / x ** 3 : x ** 3 - 1 / x ** 3, ans),
      };
    },
  },
  {
    id: "telescoping",
    level: 3,
    skill: "A series that cancels",
    make: (rng) => {
      const d = ri(rng, 1, 4);
      const s = ri(rng, 1, 5);
      const n = ri(rng, 6, 20);
      const L = s + n * d;
      const term = (i: number) => `1/(${s + i * d} × ${s + (i + 1) * d})`;
      let sum = 0;
      for (let i = 0; i < n; i++) sum += 1 / ((s + i * d) * (s + (i + 1) * d));
      const ans = frac(n, s * L);
      return {
        prompt: `Find the value of\n${term(0)} + ${term(1)} + ${term(2)} + … + ${term(n - 1)}`,
        ...textOpts(rng, ans, [frac(n * d, s * L), frac(1, s * L), frac(n, L), frac(n + 1, s * L), frac(n - 1, s * (L - d)), frac(1, L), frac(L - 1, L)]),
        solution:
          d === 1
            ? `Each term splits as 1/first − 1/second, for example ${term(0)} = 1/${s} − 1/${s + 1}.\nThe middle parts cancel.\nSum = 1/${s} − 1/${L} = ${ans}.`
            : `The two numbers in each term differ by ${d}, so ${term(0)} = 1/${d} × (1/${s} − 1/${s + d}).\nThe middle parts cancel.\nSum = 1/${d} × (1/${s} − 1/${L}) = ${ans}.`,
        shortcut: `Sum = (1 ÷ gap) × (1/first number − 1/last number).`,
        check: near(sum, n / (s * L)),
      };
    },
  },
  {
    id: "surd-series",
    level: 3,
    skill: "A series of surds",
    make: (rng) => {
      const a = ri(rng, 1, 7);
      const b = a + ri(rng, 3, 9);
      const A = a * a;
      const B = b * b;
      let sum = 0;
      for (let n = A; n < B; n++) sum += 1 / (Math.sqrt(n) + Math.sqrt(n + 1));
      return {
        prompt: `Find the value of\n1/(√${A} + √${A + 1}) + 1/(√${A + 1} + √${A + 2}) + … + 1/(√${B - 1} + √${B})`,
        ...opts(rng, b - a, [b, b - a + 1, b - a - 1, b + a, b - 1, B - A]),
        solution: `Multiply top and bottom by √(n + 1) − √n. Each term 1/(√n + √(n + 1)) becomes √(n + 1) − √n.\nThe middle roots cancel, leaving √${B} − √${A}.\n${b} − ${a} = ${b - a}.`,
        shortcut: `The answer is just (root of the last number) − (root of the first number).`,
        check: near(sum, b - a),
      };
    },
  },
  {
    id: "nested-root",
    level: 3,
    skill: "A root that goes on for ever",
    make: (rng) => {
      const k = ri(rng, 3, 16);
      const n = k * (k + 1);
      const plus = rng() < 0.5;
      const ans = plus ? k + 1 : k;
      const s = plus ? "+" : "−";
      let y = 0;
      for (let i = 0; i < 80; i++) y = Math.sqrt(plus ? n + y : n - y);
      return {
        prompt: `Find the value of √(${n} ${s} √(${n} ${s} √(${n} ${s} …))), where the pattern goes on for ever.`,
        ...opts(rng, ans, [plus ? k : k + 1, ans + 2, ans - 2, ans * 2, ans + 3, ans - 1]),
        solution: `Call the value y. The part inside repeats, so y² = ${n} ${s} y.\nWrite ${n} as two numbers next to each other: ${k} × ${k + 1} = ${n}.\n${ans} fits, because ${ans}² = ${n} ${s} ${ans}.\nSo y = ${ans}.`,
        shortcut: `Split the number into two consecutive factors: with + take the bigger, with − take the smaller.`,
        check: near(y, ans),
      };
    },
  },
  {
    id: "continued-fraction",
    level: 3,
    skill: "Continued fraction",
    make: (rng) => {
      const a = ri(rng, 1, 5);
      const b = ri(rng, 2, 5);
      const c = ri(rng, 2, 5);
      const d = ri(rng, 2, 5);
      const u = c * d + 1;
      const w = b * u + d;
      const top = a * w + u;
      const ans = frac(top, w);
      return {
        prompt: `Simplify: ${a} + 1/(${b} + 1/(${c} + 1/${d}))`,
        ...textOpts(rng, ans, [frac(a * u + w, u), frac(a * d * (b + c) + a + d, d * (b + c) + 1), frac(w, top), frac(a * w + d, w), frac(top + 1, w), frac(a * (b * (c + d) + 1) + c + d, b * (c + d) + 1)]),
        solution: `Start at the bottom: ${c} + 1/${d} = ${u}/${d}.\nNext: ${b} + ${d}/${u} = ${w}/${u}.\nLast: ${a} + ${u}/${w} = ${ans}.`,
        shortcut: `Work from the lowest level upwards, flipping the fraction each time you go up.`,
        check: near(1 / (1 / (top / w - a) - b), c + 1 / d),
      };
    },
  },
  {
    id: "cubes-identity",
    level: 3,
    skill: "Cubes over squares with decimals",
    make: (rng) => {
      const plus = rng() < 0.5;
      const S = ri(rng, 4, 14);
      let t = ri(rng, 5 * S + 2, 10 * S - 3);
      if (t % 10 === 0) t += 1;
      const a = t / 10;
      const b = (10 * S - t) / 10;
      const A = num(a);
      const B = num(b);
      const ans = plus ? S : Math.round((a - b) * 10) / 10;
      const s = plus ? "+" : "−";
      const m = plus ? "−" : "+";
      return {
        prompt: `Find the value of\n(${A}³ ${s} ${B}³) ÷ (${A}² ${m} ${A} × ${B} + ${B}²)`,
        ...opts(rng, ans, [plus ? Math.round((a - b) * 10) / 10 : S, Math.round(a * b * 100) / 100, S * S, ans + 1, ans - 1, ans * 2]),
        solution: `This is (a³ ${s} b³) ÷ (a² ${m} ab + b²) with a = ${A} and b = ${B}.\na³ ${s} b³ = (a ${s} b)(a² ${m} ab + b²), so the bracket cancels.\nValue = ${A} ${s} ${B} = ${num(ans)}.`,
        shortcut: `Never cube the decimals. The answer is simply a ${s} b.`,
        check: near((a ** 3 + (plus ? 1 : -1) * b ** 3) / (a * a + (plus ? -1 : 1) * a * b + b * b), ans),
      };
    },
  },
  {
    id: "product-chain",
    level: 3,
    skill: "A long product that cancels",
    make: (rng) => {
      const kind = pick(rng, ["minus", "plus", "square"] as const);
      const m = ri(rng, 2, 6);
      const n = m + ri(rng, 8, 30);
      const f = (k: number) => (kind === "minus" ? `(1 − 1/${k})` : kind === "plus" ? `(1 + 1/${k})` : `(1 − 1/${k}²)`);
      let value = 1;
      for (let k = m; k <= n; k++) value *= kind === "minus" ? 1 - 1 / k : kind === "plus" ? 1 + 1 / k : 1 - 1 / (k * k);
      const [p, q] = kind === "minus" ? [m - 1, n] : kind === "plus" ? [n + 1, m] : [(m - 1) * (n + 1), m * n];
      const ans = frac(p, q);
      const wrong =
        kind === "minus"
          ? [frac(1, n), frac(m, n), frac(m - 1, n - 1), frac(m, n + 1), frac(n - 1, n), frac(1, m * n)]
          : kind === "plus"
            ? [frac(n, m), frac(n + 1, m - 1), frac(n + 1, n), frac(n, m - 1), frac(n + 2, m), frac(n + 1, 2 * m)]
            : [frac(m - 1, n), frac(n + 1, m * n), frac(m - 1, m), frac((m - 1) * n, m * (n + 1)), frac(n + 1, n), frac(n - 1, n)];
      return {
        prompt: `Find the value of\n${f(m)} × ${f(m + 1)} × ${f(m + 2)} × … × ${f(n)}`,
        ...textOpts(rng, ans, wrong),
        solution:
          kind === "minus"
            ? `The brackets are ${m - 1}/${m}, ${m}/${m + 1}, … , ${n - 1}/${n}.\nEach top cancels the bottom before it.\nOnly ${m - 1}/${n} is left${ans === `${m - 1}/${n}` ? "" : `, which is ${ans}`}.`
            : kind === "plus"
              ? `The brackets are ${m + 1}/${m}, ${m + 2}/${m + 1}, … , ${n + 1}/${n}.\nEach bottom cancels the top before it.\nOnly ${n + 1}/${m} is left${ans === `${n + 1}/${m}` ? "" : `, which is ${ans}`}.`
              : `1 − 1/k² = (1 − 1/k)(1 + 1/k).\nThe minus brackets cancel to ${m - 1}/${n} and the plus brackets cancel to ${n + 1}/${m}.\n${m - 1}/${n} × ${n + 1}/${m} = ${ans}.`,
        shortcut: `Write the first three brackets as fractions and see what survives.`,
        check: near(value, p / q),
      };
    },
  },
  {
    id: "indices",
    level: 3,
    skill: "Finding the power",
    make: (rng) => {
      for (;;) {
        const base = pick(rng, [2, 3, 5]);
        const [i, j] = pick(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]] as const);
        const p = ri(rng, 1, 6);
        const q = ri(rng, 1, 6);
        const top = i * p + j * q;
        if (top % (j - i) !== 0) continue;
        const x = top / (j - i);
        const L = base ** i;
        const R = base ** j;
        if (L > 100 || R > 130) continue;
        const left = i === 1 ? `(x + ${p})` : `${i}(x + ${p})`;
        return {
          prompt: `If ${L}^(x + ${p}) = ${R}^(x − ${q}), what is x?`,
          ...opts(rng, x, [p + q, (p + q) / (j - i), top, x + 1, x - 1, x + 2, (j * q - i * p) / (j - i)]),
          solution: `Write both sides with base ${base}: ${L} is ${base}^${i} and ${R} is ${base}^${j}.\nThe powers must be equal: ${left} and ${j}(x − ${q}) are the same.\nOpen the brackets: ${i === 1 ? "x" : `${i}x`} + ${i * p} and ${j}x − ${j * q}.\nMove the x terms to one side: ${j - i === 1 ? "x" : `${j - i}x`} is ${i * p} + ${j * q} = ${top}, so x = ${x}.`,
          shortcut: `Make the bases the same, then forget the bases and compare only the powers.`,
          check: near(L ** (x + p), R ** (x - q)),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/simplification" bank={bank} />;
}
