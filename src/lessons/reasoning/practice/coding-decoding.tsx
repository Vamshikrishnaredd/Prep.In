"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { num, opts, pick, ri, sample, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const WRAP = "The letters go round in a circle: after Z comes A, and before A comes Z.";

const WORDS = [
  "TABLE", "CHAIR", "MANGO", "LEMON", "TIGER", "HORSE", "PLANT", "RIVER", "CLOUD", "BREAD", "STONE", "HOUSE",
  "LIGHT", "WATER", "GARDEN", "MARKET", "PENCIL", "BOTTLE", "ORANGE", "SILVER", "WINDOW", "FOREST", "PLANET",
  "CASTLE", "BRIDGE", "ROCKET", "CANDLE", "DOCTOR", "FARMER", "SUMMER", "WINTER", "MONKEY", "PARROT", "BUTTER",
  "JUNGLE", "FLOWER", "TEMPLE", "SCHOOL", "PAPER", "GRAPE", "APPLE", "SUGAR", "MOUSE", "ZEBRA", "QUEEN",
  "FRUIT", "BOOK", "LAMP", "KITE", "DRUM", "SHIP", "MILK",
];
const VOWELS = "AEIOU";

const posOf = (c: string) => ABC.indexOf(c) + 1;
const letter = (p: number) => ABC[(((p - 1) % 26) + 26) % 26];
const move = (c: string, k: number) => letter(posOf(c) + k);
const each = (w: string, f: (c: string, i: number) => string) => [...w].map(f).join("");
const shiftWord = (w: string, k: number) => each(w, (c) => move(c, k));
const reverse = (w: string) => [...w].reverse().join("");
const opposite = (w: string) => each(w, (c) => letter(27 - posOf(c)));
const sum = (w: string) => [...w].reduce((s, c) => s + posOf(c), 0);
const signed = (k: number) => (k > 0 ? `+${k}` : `−${-k}`);
const steps = (from: string, to: string) => each(from, (c, i) => `${c}→${to[i]}${i < from.length - 1 ? ", " : ""}`);
/** Counts places round the circle one at a time: a second way of moving a letter, used by the checks. */
function walk(c: string, k: number): string {
  let i = ABC.indexOf(c);
  for (let s = 0; s < Math.abs(k); s++) {
    i += k > 0 ? 1 : -1;
    if (i === 26) i = 0;
    if (i === -1) i = 25;
  }
  return ABC[i];
}

/** Two different words from the bank that pass `ok`. */
function two(rng: Rng, ok: (w: string) => boolean = () => true): [string, string] {
  const [a, b] = sample(rng, WORDS.filter(ok), 2);
  return [a, b];
}

/** Text options: the most tempting slip first, the other slips in random order, then near misses to fill any gap. */
function words(rng: Rng, right: string, wrong: string[]) {
  const last = right.length - 1;
  const spare = [
    right.slice(0, last) + move(right[last], 1),
    move(right[0], -1) + right.slice(1),
    right.slice(0, 1) + move(right[1], 1) + right.slice(2),
  ];
  return textOpts(rng, right, [wrong[0], ...shuffle(rng, wrong.slice(1)), ...spare]);
}

/* ------------------------------------------------------- sentence codes */

const SYLLABLES = ["zik", "tov", "vek", "mip", "qor", "fim", "nuv", "jek", "kez", "sij", "gux", "ruz", "dov", "pij"];
const ADJ = ["red", "old", "big", "new", "small", "green", "tall", "blue", "clean", "heavy"];
const NOUN = ["kite", "lamp", "boat", "drum", "flag", "door", "coin", "bell", "cart", "tree"];
const VERB = ["falls", "shines", "moves", "breaks", "waits", "spins", "turns", "drops"];

type Line = { words: string[]; codes: string[] };

function sentences(rng: Rng, shapes: number[][]) {
  // Words 0 and 1 are adjectives, 2 and 3 nouns, 4 and 5 verbs.
  const vocab = [...sample(rng, ADJ, 2), ...sample(rng, NOUN, 2), ...sample(rng, VERB, 2), ...sample(rng, ["today", "again", "here", "now"], 2)];
  const code = sample(rng, SYLLABLES, vocab.length);
  const lines: Line[] = shapes.map((s) => ({
    words: s.map((i) => vocab[i]),
    codes: shuffle(rng, s.map((i) => code[i])),
  }));
  return { vocab, code, lines };
}

const showLines = (lines: Line[]) => lines.map((l) => `"${l.words.join(" ")}" is written as "${l.codes.join(" ")}"`).join("\n");

/** Every code-word that appears in exactly the same sentences as `word`. The code is forced only if there is one. */
function fitting(lines: Line[], word: string): string[] {
  const all = [...new Set(lines.flatMap((l) => l.codes))];
  return all.filter((c) => lines.every((l) => l.codes.includes(c) === l.words.includes(word)));
}

/* ------------------------------------------------------------- word swap */

const SWAPS = [
  {
    names: ["sky", "sea", "road", "forest", "desert", "city", "village"],
    asks: [
      ["Where do birds fly?", "sky"],
      ["Where do ships sail?", "sea"],
      ["On what do buses run?", "road"],
    ],
  },
  {
    names: ["white", "black", "red", "green", "yellow", "blue", "pink"],
    asks: [
      ["What is the colour of milk?", "white"],
      ["What is the colour of coal?", "black"],
      ["What is the colour of human blood?", "red"],
      ["What is the colour of fresh grass?", "green"],
    ],
  },
  {
    names: ["pen", "book", "chair", "knife", "clock", "broom", "spoon", "bed"],
    asks: [
      ["With what do we write on paper?", "pen"],
      ["With what do we sweep the floor?", "broom"],
      ["What do we look at to know the time?", "clock"],
      ["With what do we cut vegetables?", "knife"],
    ],
  },
];

/* --------------------------------------------------------- digit and sign */

const DIGIT_SETS: [string, string, string[]][] = [
  ["ROSE", "CHAIN", ["SEARCH", "CRANE", "SHINE", "CHOIR", "CHASE"]],
  ["PAINT", "ROSE", ["TRAIN", "SPEAR", "STONE", "PIANO", "PAINTER"]],
  ["BREAD", "MINT", ["TIMBER", "BRAIN", "TRIBE", "MERIT"]],
  ["CLOUD", "MANGO", ["MOULD", "CLAN", "GOLD", "MOUND"]],
  ["HOUSE", "PLAN", ["PHONE", "SHAPE", "PLANE", "SNAP"]],
  ["LEMON", "DRAW", ["MODEL", "WOMAN", "MEDAL", "LEADER"]],
  ["TIGER", "SNOW", ["WRITE", "STRING", "SINGER", "TOWER"]],
];

const OPS = ["+", "−", "×", "÷"] as const;
type Op = (typeof OPS)[number];
/** Evaluates numbers and operators with × and ÷ first. */
function evaluate(nums: number[], ops: Op[]): number {
  const n = [nums[0]];
  const o: Op[] = [];
  ops.forEach((op, i) => {
    if (op === "×") n[n.length - 1] *= nums[i + 1];
    else if (op === "÷") n[n.length - 1] /= nums[i + 1];
    else {
      o.push(op);
      n.push(nums[i + 1]);
    }
  });
  return o.reduce((v, op, i) => (op === "+" ? v + n[i + 1] : v - n[i + 1]), n[0]);
}
const join = (nums: number[], ops: Op[]) => nums.map((v, i) => (i ? `${ops[i - 1]} ${v}` : `${v}`)).join(" ");
const js = (expr: string): number => Function(`return (${expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")})`)() as number;

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "same-shift",
    level: 1,
    skill: "Every letter moved by the same step",
    make: (rng) => {
      const [a, b] = two(rng);
      const k = pick(rng, [1, 2, 3, 4, -1, -2, -3]);
      const right = shiftWord(b, k);
      return {
        prompt: `In a code, ${a} is written as ${shiftWord(a, k)}. How is ${b} written in that code?\n${WRAP}`,
        ...words(rng, right, [shiftWord(b, -k), shiftWord(b, k + 1), shiftWord(b, k - 1), reverse(right), shiftWord(b, k + 2)]),
        solution: `Compare letter by letter: ${steps(a, shiftWord(a, k))}.\nEvery letter moves ${signed(k)}.\nSo ${b} is written as ${right}.`,
        shortcut: `Find the step from the first two letters, then check the first and last letter of each option.`,
        check: each(right, (c) => walk(c, -k)) === b,
      };
    },
  },
  {
    id: "word-reversed",
    level: 1,
    skill: "Word written backwards",
    make: (rng) => {
      const [a, b] = two(rng);
      const right = reverse(b);
      const swapped = right[1] + right[0] + right.slice(2);
      return {
        prompt: `In a code, ${a} is written as ${reverse(a)}. How is ${b} written in that code?`,
        ...words(rng, right, [swapped, b.slice(1) + b[0], opposite(b), right.slice(1) + right[0], shiftWord(right, 1)]),
        solution: `${reverse(a)} is ${a} read from right to left.\nRead ${b} from right to left: ${right}.`,
        shortcut: `If the code uses exactly the same letters, only the order has changed.`,
        check: right.split("").every((c, i) => c === b.charAt(b.length - 1 - i)) && right.length === b.length,
      };
    },
  },
  {
    id: "letter-positions",
    level: 1,
    skill: "Letters written as positions",
    make: (rng) => {
      const [a, b] = two(rng, (w) => w.length <= 5);
      const code = (w: string, f: (c: string) => number = posOf) => [...w].map(f).join("-");
      const right = code(b);
      const p = [...b].map(posOf);
      const off = (i: number, d: number) => p.map((v, j) => (j === i ? v + d : v)).join("-");
      return {
        prompt: `In a code, ${a} is written as ${code(a)}. How is ${b} written in that code?`,
        ...textOpts(rng, right, [code(b, (c) => 27 - posOf(c)), ...shuffle(rng, [off(0, 1), off(1, -1), off(b.length - 1, 1), code(b, (c) => posOf(c) + 1), off(2, 2)])]),
        solution: `Each letter is replaced by its position: A is 1, B is 2 and so on up to Z which is 26.\n${[...b].map((c) => `${c} is ${posOf(c)}`).join(", ")}.\nSo the code is ${right}.`,
        shortcut: `Use EJOTY: E 5, J 10, O 15, T 20, Y 25, and count from the nearest one.`,
        check: right.split("-").map((v) => String.fromCharCode(64 + Number(v))).join("") === b,
      };
    },
  },
  {
    id: "opposite-letters",
    level: 1,
    skill: "Opposite letters",
    make: (rng) => {
      const [a, b] = two(rng);
      const right = opposite(b);
      return {
        prompt: `In a code, ${a} is written as ${opposite(a)}. How is ${b} written in that code?`,
        ...words(rng, right, [shiftWord(right, 1), shiftWord(right, -1), reverse(right), reverse(b), shiftWord(right, 2)]),
        solution: `${steps(a, opposite(a))}: each pair of positions adds to 27, so each letter becomes its opposite.\n${[...b].map((c, i) => `${c} → ${right[i]}`).join(", ")}.\nSo ${b} is written as ${right}.`,
        shortcut: `Opposite position = 27 − position. Remember pairs such as A-Z, B-Y, C-X.`,
        check: right.length === b.length && [...right].every((c, i) => c.charCodeAt(0) + b.charCodeAt(i) === 155),
      };
    },
  },
  {
    id: "position-sum",
    level: 1,
    skill: "Sum of letter positions",
    make: (rng) => {
      const [a, b] = two(rng, (w) => w.length <= 5);
      const s = sum(b);
      const plus = (w: string) => [...w].map(posOf).join(" + ");
      return {
        prompt: `In a code, ${a} is written as ${sum(a)}. How is ${b} written in that code?`,
        ...opts(rng, s, [27 * b.length - s, s + 1, s - 2, s + b.length, s - b.length, s + 10]),
        solution: `${a} gives ${plus(a)} = ${sum(a)}, so the code is the sum of letter positions.\n${b} gives ${plus(b)} = ${s}.`,
        shortcut: `Add in pairs that make round numbers.`,
        check: [...b].reduce((t, c) => t + c.charCodeAt(0), 0) - 64 * b.length === s,
      };
    },
  },
  {
    id: "word-swap",
    level: 1,
    skill: "One word called by another name",
    make: (rng) => {
      const set = pick(rng, SWAPS);
      const [question, truth] = pick(rng, set.asks);
      const others = sample(rng, set.names.filter((n) => n !== truth), 4);
      const at = ri(rng, 0, 3);
      const chain = [...others.slice(0, at), truth, ...others.slice(at)];
      const map = new Map(chain.slice(0, -1).map((w, i) => [w, chain[i + 1]]));
      const right = map.get(truth)!;
      return {
        prompt: `In a certain language, ${[...map].map(([x, y]) => `"${x}" is called "${y}"`).join(", ")}.\n${question}`,
        ...textOpts(rng, right, [truth, ...shuffle(rng, chain.filter((w) => w !== truth && w !== right))]),
        solution: `In real life the answer is "${truth}".\nIn this language "${truth}" is called "${right}".\nSo the answer is ${right}.`,
        shortcut: `Answer in real words first, then rename only once. Do not follow the chain further.`,
        check: chain[chain.indexOf(right) - 1] === truth,
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "alternate-shift",
    level: 2,
    skill: "Alternate steps",
    make: (rng) => {
      const [a, b] = two(rng);
      const k = pick(rng, [1, 2, 3]);
      const s = pick(rng, [1, -1]);
      const enc = (w: string, step: number) => each(w, (c, i) => move(c, i % 2 ? -step : step));
      const right = enc(b, s * k);
      return {
        prompt: `In a code, ${a} is written as ${enc(a, s * k)}. How is ${b} written in that code?\n${WRAP}`,
        ...words(rng, right, [enc(b, -s * k), shiftWord(b, s * k), shiftWord(b, -s * k), enc(b, s * (k + 1)), reverse(right)]),
        solution: `${steps(a, enc(a, s * k))}.\nThe steps go ${signed(s * k)}, ${signed(-s * k)}, ${signed(s * k)}, ${signed(-s * k)} and so on.\nApply the same steps to ${b}: ${right}.`,
        shortcut: `Never judge the rule from the first letter alone. Check the second letter too.`,
        check: each(right, (c, i) => walk(c, i % 2 === 0 ? -s * k : s * k)) === b,
      };
    },
  },
  {
    id: "pair-swap",
    level: 2,
    skill: "Letters swapped in pairs",
    make: (rng) => {
      const [a, b] = two(rng, (w) => w.length % 2 === 0);
      const swap = (w: string) => (w.match(/../g) as string[]).map((p) => p[1] + p[0]).join("");
      const right = swap(b);
      return {
        prompt: `In a code, ${a} is written as ${swap(a)}. How is ${b} written in that code?`,
        ...words(rng, right, [reverse(b), b.slice(1) + b[0], b.slice(0, 2) + right.slice(2), right.slice(0, 2) + b.slice(2), reverse(right)]),
        solution: `Cut ${a} into pairs. Inside each pair the two letters change places.\n${b} in pairs is ${(b.match(/../g) as string[]).join(" ")}.\nSwapping inside each pair gives ${right}.`,
        shortcut: `Same letters, mixed order: mark where the 1st and 2nd letters have gone.`,
        check: swap(right) === b && [...right].every((c, i) => c === b[i % 2 ? i - 1 : i + 1]),
      };
    },
  },
  {
    id: "growing-steps",
    level: 2,
    skill: "Steps +1, +2, +3",
    make: (rng) => {
      const [a, b] = two(rng);
      const s = pick(rng, [1, -1]);
      const first = pick(rng, [1, 2]);
      const enc = (w: string, dir: number, start: number) => each(w, (c, i) => move(c, dir * (start + i)));
      const right = enc(b, s, first);
      return {
        prompt: `In a code, ${a} is written as ${enc(a, s, first)}. How is ${b} written in that code?\n${WRAP}`,
        ...words(rng, right, [shiftWord(b, s * first), enc(b, -s, first), enc(b, s, first + 1), enc(b, s, 3 - first), reverse(right)]),
        solution: `${steps(a, enc(a, s, first))}.\nThe steps are ${[...a].map((_, i) => signed(s * (first + i))).join(", ")}: each step is one bigger than the one before.\nApply them to ${b}: ${right}.`,
        shortcut: `Write the difference under each letter. A steady rise in the differences is the rule.`,
        check: each(right, (c, i) => walk(c, -s * (first + i))) === b,
      };
    },
  },
  {
    id: "two-sentences",
    level: 2,
    skill: "Code of the common word",
    make: (rng) => {
      // Sentences share only the noun.
      const { vocab, code, lines } = sentences(rng, [
        [0, 2, 4],
        [1, 2, 5],
      ]);
      const word = vocab[2];
      const right = code[2];
      const shared = lines[0].words.filter((w) => lines[1].words.includes(w));
      const sharedCode = lines[0].codes.filter((c) => lines[1].codes.includes(c));
      return {
        prompt: `In a certain code:\n${showLines(lines)}\nWhat is the code for "${word}"?`,
        ...textOpts(rng, right, shuffle(rng, lines.flatMap((l) => l.codes).filter((c) => c !== right))),
        solution: `The only word in both sentences is "${word}".\nThe only code in both sentences is "${right}".\nSo "${word}" is written as ${right}.`,
        shortcut: `Common word = common code. The order of the codes means nothing.`,
        check: shared.length === 1 && shared[0] === word && sharedCode.length === 1 && sharedCode[0] === right && fitting(lines, word).join() === right,
      };
    },
  },
  {
    id: "sum-then-operate",
    level: 2,
    skill: "Sum of positions, then × or +",
    make: (rng) => {
      for (;;) {
        const [a, b, c] = sample(rng, WORDS.filter((w) => w.length <= 6), 3);
        const times = rng() < 0.5;
        const k = times ? pick(rng, [2, 3, 4]) : pick(rng, [5, 7, 9, 10, 12, 15]);
        const f = (w: string) => (times ? sum(w) * k : sum(w) + k);
        if (sum(a) === sum(b)) continue;
        const right = f(c);
        const x = times ? `× ${k}` : `+ ${k}`;
        // Every rule "sum × m" or "sum + m" that fits both examples.
        const rules: number[] = [];
        for (let m = 1; m <= 200; m++) {
          if (m > 1 && sum(a) * m === f(a) && sum(b) * m === f(b)) rules.push(sum(c) * m);
          if (sum(a) + m === f(a) && sum(b) + m === f(b)) rules.push(sum(c) + m);
        }
        return {
          prompt: `In a code, ${a} is written as ${num(f(a))} and ${b} is written as ${num(f(b))}. How is ${c} written?`,
          ...opts(rng, right, [sum(c), times ? sum(c) * (k + 1) : sum(c) + k + 2, times ? sum(c) + k : sum(c) * 2, right - k, right + k, right + 2]),
          solution: `Letter position totals: ${a} is ${sum(a)} and ${b} is ${sum(b)}.\n${sum(a)} ${x} = ${num(f(a))} and ${sum(b)} ${x} = ${num(f(b))}.\n${c} totals ${sum(c)}, so its code is ${sum(c)} ${x} = ${num(right)}.`,
          shortcut: `Add the positions first, then compare the total with the code. Confirm the step on the second example.`,
          check: rules.length === 1 && rules[0] === right,
        };
      }
    },
  },
  {
    id: "signs-renamed",
    level: 2,
    skill: "Signs that mean other signs",
    make: (rng) => {
      for (;;) {
        const meaning = shuffle(rng, OPS);
        if (meaning.some((m, i) => m === OPS[i])) continue;
        const real = shuffle(rng, OPS);
        const d = ri(rng, 2, 9);
        const nums = [ri(rng, 2, 20), ri(rng, 2, 12), ri(rng, 2, 9), ri(rng, 2, 9), ri(rng, 2, 9)];
        const at = real.indexOf("÷");
        nums[at] = nums[at + 1] * d;
        const value = evaluate(nums, real);
        if (!Number.isInteger(value) || value <= 0 || value > 300) continue;
        const symbols = real.map((op) => OPS[meaning.indexOf(op)]);
        const asWritten = evaluate(nums, symbols);
        return {
          prompt: `If ${OPS.map((s, i) => `"${s}" means "${meaning[i]}"`).join(", ")}, what is the value of\n${join(nums, symbols)} ?`,
          ...opts(rng, value, [Math.round(asWritten), value + nums[4], value - nums[4], value + 2, value - 1, value + 10]),
          solution: `Change every sign to what it means: ${join(nums, real)}.\nDo × and ÷ first, then + and − from left to right.\n${join(nums, real)} = ${value}.`,
          shortcut: `Rewrite the whole sum with the true signs before working out anything.`,
          check: js(join(nums, symbols.map((s) => meaning[OPS.indexOf(s)]))) === value,
        };
      }
    },
  },
  {
    id: "digit-code",
    level: 2,
    skill: "Letters coded by digits",
    make: (rng) => {
      const [a, b, targets] = pick(rng, DIGIT_SETS);
      const letters = [...new Set(a + b)];
      const usable = targets.filter((t) => [...t].every((c) => letters.includes(c)));
      const target = pick(rng, usable);
      const digits = sample(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], letters.length);
      const map = new Map(letters.map((c, i) => [c, digits[i]]));
      const code = (w: string) => [...w].map((c) => map.get(c)).join("-");
      const right = code(target);
      const parts = right.split("-");
      const swapped = (i: number, j: number) => {
        const p = parts.slice();
        [p[i], p[j]] = [p[j], p[i]];
        return p.join("-");
      };
      const changed = (i: number) => parts.map((v, j) => (i === j ? String((Number(v) + 1) % 10) : v)).join("-");
      const back = new Map<string, string>();
      for (const w of [a, b]) code(w).split("-").forEach((v, i) => back.set(v, w[i]));
      return {
        prompt: `In a code, ${a} is written as ${code(a)} and ${b} is written as ${code(b)}. How is ${target} written in that code?`,
        ...textOpts(rng, right, shuffle(rng, [swapped(0, 1), swapped(1, 2), swapped(parts.length - 2, parts.length - 1), changed(0), changed(2), changed(parts.length - 1)])),
        solution: `Match each letter with its digit from the two words.\n${[...new Set(target)].map((c) => `${c} is ${map.get(c)}`).join(", ")}.\nSo ${target} is written as ${right}.`,
        shortcut: `Code only the first and last letters, drop the options that do not fit, then check the middle.`,
        check: right.split("-").map((v) => back.get(v)).join("") === target,
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "reverse-then-shift",
    level: 3,
    skill: "Reverse, then shift",
    make: (rng) => {
      const [a, b] = two(rng);
      const k = pick(rng, [1, 2, 3, -1, -2]);
      const enc = (w: string) => shiftWord(reverse(w), k);
      const right = enc(b);
      return {
        prompt: `In a code, ${a} is written as ${enc(a)}. How is ${b} written in that code?\n${WRAP}`,
        ...words(rng, right, [shiftWord(b, k), reverse(b), shiftWord(reverse(b), -k), shiftWord(reverse(b), k + 1), reverse(shiftWord(reverse(b), k))]),
        solution: `Write ${a} backwards: ${reverse(a)}. Compare with ${enc(a)}: every letter has moved ${signed(k)}.\nWrite ${b} backwards: ${reverse(b)}.\nMove every letter ${signed(k)}: ${right}.`,
        shortcut: `If the first code letter is close to the last letter of the word, the word was reversed first.`,
        check: reverse(each(right, (c) => walk(c, -k))) === b,
      };
    },
  },
  {
    id: "vowel-consonant",
    level: 3,
    skill: "Vowels and consonants coded differently",
    make: (rng) => {
      const mixed = (w: string) => [...w].filter((c) => VOWELS.includes(c)).length >= 2;
      const [a, b] = two(rng, mixed);
      const [v, c] = sample(rng, [1, 2, 3, -1, -2], 2);
      const enc = (w: string, kv: number, kc: number) => each(w, (x) => move(x, VOWELS.includes(x) ? kv : kc));
      const right = enc(b, v, c);
      return {
        prompt: `In a code, vowels follow one rule and consonants follow another. ${a} is written as ${enc(a, v, c)}. How is ${b} written?\n${WRAP}`,
        ...words(rng, right, [enc(b, c, v), shiftWord(b, c), shiftWord(b, v), enc(b, -v, c), enc(b, v, -c)]),
        solution: `${steps(a, enc(a, v, c))}.\nEvery vowel moves ${signed(v)} and every consonant moves ${signed(c)}.\nSo ${b} is written as ${right}.`,
        shortcut: `Mark the vowels first, then read the two sets of differences separately.`,
        check: [...b].every((x, i) => walk(x, "AEIOU".indexOf(x) >= 0 ? v : c) === right[i]),
      };
    },
  },
  {
    id: "three-sentences",
    level: 3,
    skill: "Three sentences, one word's code",
    make: (rng) => {
      // Sentences 1 and 2 share two words; sentence 3 separates them.
      const { vocab, code, lines } = sentences(rng, [
        [0, 2, 4],
        [0, 2, 5],
        [1, 2, 6],
      ]);
      const at = pick(rng, [0, 4, 5]);
      const word = vocab[at];
      const right = code[at];
      const why =
        at === 0
          ? `Sentences 1 and 2 share "${vocab[0]}" and "${vocab[2]}", with codes "${code[0]}" and "${code[2]}".\nSentence 3 shares only "${vocab[2]}" with them, and only the code "${code[2]}".\nSo "${word}" is the other one: ${right}.`
          : `Sentences 1 and 2 share two words and two codes: "${vocab[0]}", "${vocab[2]}" and "${code[0]}", "${code[2]}".\nRemove those two from the sentence that has "${word}".\nThe one code left is ${right}.`;
      return {
        prompt: `In a certain code:\n${showLines(lines)}\nWhat is the code for "${word}"?`,
        ...textOpts(rng, right, shuffle(rng, [code[0], code[2], code[4], code[5], code[1], code[6]].filter((c) => c !== right))),
        solution: why,
        shortcut: `Settle the word that appears in the most sentences first, then remove it everywhere.`,
        check: fitting(lines, word).length === 1 && fitting(lines, word)[0] === right,
      };
    },
  },
  {
    id: "conditional-code",
    level: 3,
    skill: "Code with conditions",
    make: (rng) => {
      const letters = [...sample(rng, ["A", "E", "I", "U"], 2), ...sample(rng, ["B", "D", "K", "M", "P", "R", "T"], 5)];
      const signs = sample(rng, ["2", "3", "4", "5", "6", "7", "8", "9", "@", "#", "$", "%"], 7);
      const table = new Map(letters.map((c, i) => [c, signs[i]]));
      const isV = (c: string) => VOWELS.includes(c);
      const kind = ri(rng, 0, 2);
      const vow = shuffle(rng, letters.slice(0, 2));
      const con = shuffle(rng, letters.slice(2));
      // kind 0: vowel first, consonant last. kind 1: both vowels. kind 2: both consonants.
      const first = kind === 2 ? con[0] : vow[0];
      const last = kind === 1 ? vow[1] : con[1];
      const rest = sample(rng, letters.filter((c) => c !== first && c !== last), 3);
      const group = [first, ...rest, last];
      const plain = group.map((c) => table.get(c)!);
      const apply = (rule: number) => {
        const p = plain.slice();
        if (rule === 0) [p[0], p[4]] = [p[4], p[0]];
        if (rule === 1) p[0] = p[4] = "★";
        if (rule === 2) p[4] = p[0];
        return p.join(" ");
      };
      const right = apply(kind);
      const out = right.split(" ");
      const middleOk = [1, 2, 3].every((i) => letters[signs.indexOf(out[i])] === group[i]);
      const endsOk =
        kind === 0
          ? isV(first) && !isV(last) && out[0] === table.get(last) && out[4] === table.get(first)
          : kind === 1
            ? isV(first) && isV(last) && out[0] === "★" && out[4] === "★"
            : !isV(first) && !isV(last) && out[0] === table.get(first) && out[4] === table.get(first);
      const note = [
        "The first letter is a vowel and the last is a consonant, so condition 1 applies: swap the two end codes.",
        "The first and last letters are both vowels, so condition 2 applies: both ends become ★.",
        "The first and last letters are both consonants, so condition 3 applies: the last gets the code of the first.",
      ][kind];
      return {
        prompt: `Letters are coded as below.\n${letters.map((c) => `${c} is ${table.get(c)}`).join(", ")}\nConditions:\n1. If the first letter is a vowel and the last is a consonant, their codes are swapped.\n2. If the first and last letters are both vowels, both are coded ★.\n3. If the first and last letters are both consonants, the last is given the code of the first.\nWhat is the code of ${group.join("")}?`,
        ...textOpts(rng, right, [plain.join(" "), ...shuffle(rng, [apply(0), apply(1), apply(2), [...plain].reverse().join(" "), [plain[0], plain[2], plain[1], plain[3], plain[4]].join(" ")])]),
        solution: `Plain codes of ${group.join("")}: ${plain.join(" ")}.\n${note}\nThe code is ${right}.`,
        shortcut: `Look at the first and last letters before coding anything. Only one condition can apply.`,
        check: middleOk && endsOk,
      };
    },
  },
  {
    id: "fix-equation",
    level: 3,
    skill: "Swap two signs and two numbers",
    make: (rng) => {
      for (;;) {
        const nums = sample(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24], 5);
        const ops = shuffle(rng, OPS);
        const total = evaluate(nums, ops);
        if (!Number.isInteger(total) || total <= 0 || total > 200) continue;
        type Swap = { s: [Op, Op]; n: [number, number] };
        const swaps: Swap[] = [];
        for (let i = 0; i < 4; i++)
          for (let j = i + 1; j < 4; j++)
            for (let x = 0; x < 5; x++) for (let y = x + 1; y < 5; y++) swaps.push({ s: [OPS[i], OPS[j]], n: [nums[x], nums[y]] });
        const applyTo = (ns: number[], os: Op[], w: Swap) =>
          [
            ns.map((v) => (v === w.n[0] ? w.n[1] : v === w.n[1] ? w.n[0] : v)),
            os.map((o) => (o === w.s[0] ? w.s[1] : o === w.s[1] ? w.s[0] : o)),
          ] as [number[], Op[]];
        const answer = pick(rng, swaps);
        const [wn, wo] = applyTo(nums, ops, answer);
        const fixes = (w: Swap) => {
          const [n2, o2] = applyTo(wn, wo, w);
          return Math.abs(evaluate(n2, o2) - total) < 1e-9;
        };
        if (fixes({ s: ["+", "+"], n: [0, 0] })) continue;
        const bad = shuffle(rng, swaps.filter((w) => !fixes(w) && (w.s.join() === answer.s.join() || w.n.join() === answer.n.join()))).slice(0, 5);
        if (bad.length < 3) continue;
        const text = (w: Swap) => `${w.s[0]} and ${w.s[1]}, ${w.n[0]} and ${w.n[1]}`;
        const right = text(answer);
        const choice = textOpts(rng, right, bad.map(text));
        const passing = choice.options.filter((o) => {
          const w = swaps.find((s) => text(s) === o)!;
          const [n2, o2] = applyTo(wn, wo, w);
          return Math.abs(js(join(n2, o2)) - total) < 1e-9;
        });
        return {
          prompt: `Which interchange of two signs and two numbers makes this equation correct?\n${join(wn, wo)} = ${total}`,
          ...choice,
          solution: `Interchange ${right}.\nThe left side becomes ${join(nums, ops)}.\n${join(nums, ops)} = ${total}, which matches the right side.`,
          shortcut: `Try the options one by one: make both swaps, then do × and ÷ before + and −.`,
          check: passing.length === 1 && passing[0] === right,
        };
      }
    },
  },
  {
    id: "decode-back",
    level: 3,
    skill: "Find the word from its code",
    make: (rng) => {
      const groups = [
        ["PLANT", "PLANE", "PLATE", "PLAIN"],
        ["BREAD", "BREAK", "BROAD", "BEARD"],
        ["CHAIR", "CHAIN", "CHARM", "CHASE"],
        ["STONE", "STORE", "STOVE", "STOLE"],
        ["HEART", "HEARD", "HEARS", "HEAVY"],
        ["TRAIN", "TRAIL", "TRAIT", "BRAIN"],
        ["SPEAR", "SPEAK", "SPEND", "SMEAR"],
        ["CLOCK", "CLOAK", "BLOCK", "CLICK"],
        ["MOUSE", "MOUTH", "HOUSE", "MOUNT"],
        ["LIGHT", "NIGHT", "SIGHT", "LIMIT"],
        ["GRAPE", "GRADE", "GRACE", "GRAVE"],
        ["SHORE", "SHARE", "SHORT", "SHIRT"],
      ];
      const group = pick(rng, groups);
      const target = pick(rng, group);
      const a = pick(rng, WORDS.filter((w) => w.length === 5 && !group.includes(w)));
      const s = pick(rng, [1, -1]);
      const enc = (w: string) => each(w, (c, i) => move(c, s * (i + 1)));
      const code = enc(target);
      return {
        prompt: `In a code, ${a} is written as ${enc(a)}. Which word is written as ${code} in that code?\n${WRAP}`,
        ...textOpts(rng, target, shuffle(rng, group.filter((w) => w !== target))),
        solution: `${steps(a, enc(a))}: the steps are ${[1, 2, 3, 4, 5].map((i) => signed(s * i)).join(", ")}.\nTo decode, move the letters of ${code} the opposite way: ${[1, 2, 3, 4, 5].map((i) => signed(-s * i)).join(", ")}.\nThis gives ${target}.`,
        shortcut: `Decoding reverses every step. The options look alike, so check the last letters.`,
        check: group.filter((w) => each(w, (c, i) => walk(c, s * (i + 1))) === code).join() === target,
      };
    },
  },
  {
    id: "vowel-count-code",
    level: 3,
    skill: "Position sum with vowel count",
    make: (rng) => {
      const count = (w: string) => [...w].filter((c) => VOWELS.includes(c)).length;
      const small = WORDS.filter((w) => w.length <= 6);
      const a = pick(rng, small.filter((w) => count(w) === 1));
      const b = pick(rng, small.filter((w) => count(w) === 2));
      const times = rng() < 0.5;
      const f = (w: string) => (times ? sum(w) * count(w) : sum(w) + 10 * count(w));
      // The new word must not simply repeat the number of an example.
      const c = pick(rng, small.filter((w) => count(w) >= 2 && f(w) !== f(a) && f(w) !== f(b)));
      const how = (w: string) => (times ? `${sum(w)} × ${count(w)}` : `${sum(w)} + 10 × ${count(w)}`);
      const right = f(c);
      // Both candidate rules tried on the examples: only the one used may fit both.
      const rules = [(w: string) => sum(w) * count(w), (w: string) => sum(w) + 10 * count(w), (w: string) => sum(w)].filter(
        (r) => r(a) === f(a) && r(b) === f(b),
      );
      return {
        prompt: `In a code, the number for a word depends on the sum of its letter positions and on how many vowels it has.\n${a} is written as ${num(f(a))} and ${b} is written as ${num(f(b))}. How is ${c} written?`,
        ...opts(rng, right, [sum(c), times ? sum(c) + 10 * count(c) : sum(c) * count(c), sum(c) * (c.length - count(c)), right + count(c), right - 10, sum(c) + count(c)]),
        solution: `${a} has sum ${sum(a)} and ${count(a)} vowel: ${how(a)} = ${num(f(a))}.\n${b} has sum ${sum(b)} and ${count(b)} vowels: ${how(b)} = ${num(f(b))}.\n${c} has sum ${sum(c)} and ${count(c)} vowels: ${how(c)} = ${num(right)}.`,
        shortcut: `Write the sum and the vowel count beside each example, then look for one link that fits both.`,
        check: rules.length === 1 && rules[0](c) === right,
      };
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/coding-decoding" bank={bank} />;
}
