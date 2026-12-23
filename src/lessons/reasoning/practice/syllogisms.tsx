"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { fixedOpts, pick, ri, sample, shuffle, textOpts, type PracticeQuestion, type Rng, type Template } from "@/lib/practice";

/* ------------------------------------------------------------------ Words */

// [one, many]
const NOUNS: readonly (readonly [string, string])[] = [
  ["pen", "pens"], ["book", "books"], ["table", "tables"], ["chair", "chairs"], ["river", "rivers"], ["doctor", "doctors"],
  ["lamp", "lamps"], ["cup", "cups"], ["tree", "trees"], ["stone", "stones"], ["cloud", "clouds"], ["bottle", "bottles"],
  ["ring", "rings"], ["kite", "kites"], ["drum", "drums"], ["road", "roads"], ["bridge", "bridges"], ["shirt", "shirts"],
  ["coin", "coins"], ["leaf", "leaves"], ["poet", "poets"], ["farmer", "farmers"], ["singer", "singers"], ["clock", "clocks"],
  ["mirror", "mirrors"], ["flag", "flags"], ["bag", "bags"], ["box", "boxes"], ["bird", "birds"], ["ship", "ships"],
  ["wall", "walls"], ["door", "doors"], ["phone", "phones"], ["car", "cars"], ["brush", "brushes"], ["pot", "pots"],
  ["teacher", "teachers"], ["pillow", "pillows"],
];

/* ----------------------------------------------------------------- Engine */

/** A = all a are b, E = no a is b, I = some are, O = some are not, F = only a few, N = only a are b. */
type Kind = "A" | "E" | "I" | "O" | "F" | "N";
type St = { t: Kind; a: number; b: number; possible?: boolean };

const st = (t: Kind, a: number, b: number): St => ({ t, a, b });
const maybe = (t: Kind, a: number, b: number): St => ({ t, a, b, possible: true });

// A region is a number 1 .. 2^k − 1 (which sets it lies in). A world is a bit mask saying which regions have a member.
function regions(k: number, keep: (r: number) => boolean): number {
  let m = 0;
  for (let r = 1; r < 2 ** k; r++) if (keep(r)) m |= 1 << (r - 1);
  return m;
}

/** Every world of 2, 3 and 4 sets in which each set has a member. Smallest worlds come first. */
const WORLDS: number[][] = [2, 3, 4].reduce<number[][]>((all, k) => {
  const inSet = Array.from({ length: k }, (_, s) => regions(k, (r) => (r & (1 << s)) !== 0));
  const bySize: number[][] = Array.from({ length: 2 ** k }, () => []);
  for (let w = 1; w < 2 ** (2 ** k - 1); w++) {
    if (!inSet.every((m) => (w & m) !== 0)) continue;
    let size = 0;
    for (let x = w; x; x &= x - 1) size++;
    bySize[size].push(w);
  }
  all[k] = bySize.flat();
  return all;
}, []);

/** A statement as masks: no member in any region of `zero`, at least one member in each mask of `need`. */
type Rule = { zero: number; need: number[] };
function rule(k: number, s: St): Rule {
  const A = 1 << s.a;
  const B = 1 << s.b;
  const ab = regions(k, (r) => (r & A) !== 0 && (r & B) !== 0);
  const aOnly = regions(k, (r) => (r & A) !== 0 && (r & B) === 0);
  switch (s.t) {
    case "A":
      return { zero: aOnly, need: [] };
    case "E":
      return { zero: ab, need: [] };
    case "I":
      return { zero: 0, need: [ab] };
    case "O":
      return { zero: 0, need: [aOnly] };
    case "F":
      return { zero: 0, need: [ab, aOnly] };
    case "N":
      return { zero: regions(k, (r) => (r & B) !== 0 && (r & A) === 0), need: [] };
  }
}
const meets = (w: number, r: Rule) => (w & r.zero) === 0 && r.need.every((m) => (w & m) !== 0);

/** The statements joined into one rule: together they describe every world that fits them. */
type Fits = Rule & { k: number };
function worldsFor(k: number, premises: readonly St[]): Fits {
  const rules = premises.map((p) => rule(k, p));
  return { k, zero: rules.reduce((z, r) => z | r.zero, 0), need: rules.flatMap((r) => r.need) };
}
// Worlds that keep the given regions empty, saved so that each search is short.
const open = new Map<string, number[]>();
/** The smallest fitting world that passes `test`, if there is one. */
function find(f: Fits, test: (w: number) => boolean): number | undefined {
  const key = `${f.k}:${f.zero}`;
  let list = open.get(key);
  if (!list) {
    list = WORLDS[f.k].filter((w) => (w & f.zero) === 0);
    open.set(key, list);
  }
  return list.find((w) => meets(w, f) && test(w));
}
const possibleAtAll = (f: Fits) => find(f, () => true) !== undefined;
const join = (f: Fits, s: St): Fits => {
  const r = rule(f.k, s);
  return { k: f.k, zero: f.zero | r.zero, need: [...f.need, ...r.need] };
};
/** A sure conclusion needs every world, a possibility needs one. */
function holds(f: Fits, c: St): boolean {
  const r = rule(f.k, c);
  return c.possible ? find(f, (w) => meets(w, r)) !== undefined : find(f, (w) => !meets(w, r)) === undefined;
}
function isEither(f: Fits, x: St, y: St): boolean {
  if (x.possible || y.possible || holds(f, x) || holds(f, y)) return false;
  if (!((x.a === y.a && x.b === y.b) || (x.a === y.b && x.b === y.a))) return false;
  const p = rule(f.k, x);
  const q = rule(f.k, y);
  return find(f, (w) => meets(w, p) === meets(w, q)) === undefined;
}

/* ------------------------------------------------------------------- Text */

type Names = readonly (readonly [string, string])[];
const an = (w: string) => `${/^[aeiou]/.test(w) ? "an" : "a"} ${w}`;

function say(s: St, n: Names): string {
  const [a1, a] = n[s.a];
  const [b1, b] = n[s.b];
  if (s.possible) return s.t === "A" ? `All ${a} can be ${b}.` : `Some ${a} being ${b} is a possibility.`;
  switch (s.t) {
    case "A":
      return `All ${a} are ${b}.`;
    case "E":
      return `No ${a1} is ${an(b1)}.`;
    case "I":
      return `Some ${a} are ${b}.`;
    case "O":
      return `Some ${a} are not ${b}.`;
    case "F":
      return `Only a few ${a} are ${b}.`;
    case "N":
      return `Only ${a} are ${b}.`;
  }
}

/** Reads a printed statement back, so that `check` works from the words the student sees. */
function read(text: string, n: Names): St {
  const id = (w: string) => n.findIndex(([one, many]) => w === one || w === many);
  const forms: [RegExp, Kind, boolean][] = [
    [/^All (\w+) can be (\w+)\.$/, "A", true],
    [/^Some (\w+) being (\w+) is a possibility\.$/, "I", true],
    [/^All (\w+) are (\w+)\.$/, "A", false],
    [/^No (\w+) is an? (\w+)\.$/, "E", false],
    [/^Some (\w+) are not (\w+)\.$/, "O", false],
    [/^Some (\w+) are (\w+)\.$/, "I", false],
    [/^Only a few (\w+) are (\w+)\.$/, "F", false],
    [/^Only (\w+) are (\w+)\.$/, "N", false],
  ];
  for (const [re, t, possible] of forms) {
    const m = text.match(re);
    if (m) return { t, a: id(m[1]), b: id(m[2]), possible };
  }
  throw new Error(`cannot read: ${text}`);
}

/* ---------------------------------------------------------------- Reasons */

// A literal is 2 × set (the thing is in it) or 2 × set + 1 (the thing is not in it).
type Edge = { from: number; to: number; p: St; back: boolean };
function edges(premises: readonly St[]): Edge[] {
  const out: Edge[] = [];
  for (const p of premises) {
    if (p.t === "A") out.push({ from: 2 * p.a, to: 2 * p.b, p, back: false }, { from: 2 * p.b + 1, to: 2 * p.a + 1, p, back: true });
    if (p.t === "N") out.push({ from: 2 * p.b, to: 2 * p.a, p, back: false }, { from: 2 * p.a + 1, to: 2 * p.b + 1, p, back: true });
    if (p.t === "E") out.push({ from: 2 * p.a, to: 2 * p.b + 1, p, back: false }, { from: 2 * p.b, to: 2 * p.a + 1, p, back: true });
  }
  return out;
}
const isIt = (lit: number, n: Names) => `it is ${lit % 2 ? "not " : ""}${an(n[lit >> 1][0])}`;

/** Start from a thing with the facts `start` and follow the "all" and "no" statements until both goals are reached. */
function follow(start: number[], goals: number[], es: Edge[], n: Names): string[] | null {
  const via = new Map<number, Edge | null>(start.map((l) => [l, null]));
  const queue = start.slice();
  for (let i = 0; i < queue.length; i++)
    for (const e of es)
      if (e.from === queue[i] && !via.has(e.to)) {
        via.set(e.to, e);
        queue.push(e.to);
      }
  if (!goals.every((g) => via.has(g))) return null;
  const used = new Set<number>();
  const back = (l: number) => {
    const e = via.get(l);
    if (!e) return;
    back(e.from);
    used.add(l);
  };
  goals.forEach(back);
  return [...used].map((l) => {
    const e = via.get(l)!;
    const rule = say(e.p, n).slice(0, -1);
    return e.back || e.p.t === "N" ? `${rule}, and ${isIt(e.from, n)}, so ${isIt(l, n)}.` : `${rule}, so ${isIt(l, n)}.`;
  });
}

/** Words that force a sure conclusion, or null if the statements do not force it. */
function why(k: number, premises: readonly St[], c: St, n: Names): string | null {
  const es = edges(premises);
  const one = (s: number) => n[s][0];
  if (c.t === "N") return why(k, premises, st("A", c.b, c.a), n);
  if (c.t === "F") {
    const x = why(k, premises, st("I", c.a, c.b), n);
    const y = why(k, premises, st("O", c.a, c.b), n);
    return x && y ? `${x} ${y}` : null;
  }
  const want = c.t === "A" || c.t === "I" ? 2 * c.b : 2 * c.b + 1;
  if (c.t === "A" || c.t === "E") {
    const path = follow([2 * c.a], [want], es, n);
    if (!path) return null;
    if (!path.length) return "That is what the statement itself says.";
    return `Take any ${one(c.a)}. ${path.join(" ")}`;
  }
  const things: { start: number[]; intro: string }[] = [];
  for (const p of premises) {
    const said = say(p, n).slice(0, -1);
    if (p.t === "I" || p.t === "F") things.push({ start: [2 * p.a, 2 * p.b], intro: `"${said}" gives a thing that is ${an(one(p.a))} and ${an(one(p.b))}.` });
    if (p.t === "O" || p.t === "F") things.push({ start: [2 * p.a, 2 * p.b + 1], intro: `"${said}" gives ${an(one(p.a))} that is not ${an(one(p.b))}.` });
  }
  for (let s = 0; s < k; s++) things.push({ start: [2 * s], intro: `There is at least one ${one(s)} (no group is empty).` });
  let best: { text: string; steps: number } | null = null;
  for (const th of things) {
    const path = follow(th.start, [2 * c.a, want], es, n);
    if (path && (!best || path.length < best.steps)) best = { text: [th.intro, ...path].join(" "), steps: path.length };
  }
  return best && best.text;
}

/** The smallest world among `ws`, described as a list of things. */
function picture(k: number, w: number, n: Names): string {
  const things: string[] = [];
  for (let r = 1; r < 2 ** k; r++) {
    if (!(w & (1 << (r - 1)))) continue;
    const inIt = Array.from({ length: k }, (_, s) => s).filter((s) => r & (1 << s));
    const names = inIt.map((s) => an(n[s][0]));
    const last = names.pop()!;
    things.push(names.length ? `one that is ${names.join(", ")} and ${last}` : `one that is only ${last}`);
  }
  return things.join("; ");
}

/** "So some pens are tables." */
const so = (c: St, n: Names) => {
  const text = say(c, n);
  return `So ${text[0].toLowerCase()}${text.slice(1)}`;
};

function reason(k: number, premises: readonly St[], c: St, n: Names): { ok: boolean; text: string } {
  const fits = worldsFor(k, premises);
  const r = rule(k, c);
  const good = find(fits, (w) => meets(w, r));
  const broken = find(fits, (w) => !meets(w, r));
  const a1 = n[c.a][0];
  const as = n[c.a][1];
  const b1 = n[c.b][0];
  const bs = n[c.b][1];
  const opposite: Partial<Record<Kind, St>> = { A: st("O", c.a, c.b), O: st("A", c.a, c.b), I: st("E", c.a, c.b), E: st("I", c.a, c.b) };
  if (c.possible) {
    if (good !== undefined) return { ok: true, text: `follows. It can happen: take a world where the only things are ${picture(k, good, n)}. It fits every statement.` };
    const forced = why(k, premises, opposite[c.t]!, n);
    return { ok: false, text: `does not follow. It can never happen. ${forced ? `${forced} ${so(opposite[c.t]!, n)}` : "Every drawing that fits the statements breaks it."}` };
  }
  if (broken === undefined) {
    const t = why(k, premises, c, n);
    return { ok: true, text: `follows. ${t ? `${t} ${so(c, n)}` : "It is true in every drawing that fits."}` };
  }
  const not = opposite[c.t];
  if (not && good === undefined) {
    const forced = why(k, premises, not, n);
    if (forced) return { ok: false, text: `does not follow: it is never true. ${forced} ${so(not, n)}` };
  }
  const bad = picture(k, broken, n);
  const result: Record<Kind, string> = {
    A: `some ${as} are not ${bs}`,
    E: `some ${as} are ${bs}`,
    I: `no ${a1} is ${an(b1)}`,
    O: `every ${a1} is ${an(b1)}`,
    F: `"only a few" is false`,
    N: `not only ${as} are ${bs}`,
  };
  return { ok: false, text: `does not follow. Nothing forces it: in a world where the only things are ${bad}, every statement is true, yet ${result[c.t]}.` };
}

/* -------------------------------------------------------------- Questions */

type Setup = { k: number; premises: St[] };

const ROMAN = ["I", "II", "III"] as const;
const FOUR = ["Only I follows", "Only II follows", "Both follow", "Neither follows"] as const;
const FIVE = [...FOUR, "Either I or II follows"] as const;

const same = (x: St, y: St) => x.t === y.t && x.a === y.a && x.b === y.b && !x.possible === !y.possible;
/** Two ways of writing one fact: "Some A are B" and "Some B are A". */
const twin = (x: St, y: St) =>
  same(x, y) || (x.t === y.t && !x.possible === !y.possible && (x.t === "I" || x.t === "E") && x.a === y.b && x.b === y.a);

/** Every conclusion of the given kinds about two different sets, leaving out the statements themselves. */
function pool(k: number, premises: readonly St[], kinds: readonly Kind[] = ["A", "E", "I", "O"]): St[] {
  const out: St[] = [];
  for (let a = 0; a < k; a++)
    for (let b = 0; b < k; b++) if (a !== b) for (const t of kinds) if (!premises.some((p) => same(p, st(t, a, b)))) out.push(st(t, a, b));
  return out;
}
/** Possibility conclusions that are not already certain (a sure fact is not asked as a "possibility"). */
function possibilities(k: number, premises: readonly St[]): St[] {
  const fits = worldsFor(k, premises);
  return pool(k, premises, ["A", "I"])
    .filter((c) => !holds(fits, c))
    .map((c) => maybe(c.t, c.a, c.b));
}

function prompt(premises: readonly St[], n: Names, conclusions: readonly St[]): string {
  return `Statements:\n${premises.map((p) => say(p, n)).join("\n")}\nConclusions:\n${conclusions.map((c, i) => `${ROMAN[i]}. ${say(c, n)}`).join("\n")}`;
}
/** Reads the printed question back into the parts the engine needs. */
function reread(text: string, n: Names): { premises: St[]; conclusions: St[] } {
  const [top, bottom] = text.split("\nConclusions:\n");
  return {
    premises: top.split("\n").slice(1).map((l) => read(l, n)),
    conclusions: bottom.split("\n").map((l) => read(l.replace(/^I+\. /, ""), n)),
  };
}
function verdict(k: number, premises: readonly St[], x: St, y: St): string {
  const fits = worldsFor(k, premises);
  const [p, q] = [holds(fits, x), holds(fits, y)];
  if (p && q) return FOUR[2];
  if (p) return FOUR[0];
  if (q) return FOUR[1];
  return isEither(fits, x, y) ? FIVE[4] : FOUR[3];
}

const nounsFor = (rng: Rng, k: number): Names => sample(rng, NOUNS, k);

/** A question with conclusions I and II. The right option is chosen first, then a matching pair of conclusions is found. */
function twoWay(
  rng: Rng,
  cfg: {
    setup: (rng: Rng) => Setup;
    targets: readonly string[];
    options: readonly string[];
    pairs?: (rng: Rng, s: Setup) => [St, St];
    shortcut: string;
  },
): PracticeQuestion {
  let target = pick(rng, cfg.targets);
  for (let tries = 1; ; tries++) {
    if (tries % 400 === 0) target = pick(rng, cfg.targets);
    const s = cfg.setup(rng);
    const fits = worldsFor(s.k, s.premises);
    if (!possibleAtAll(fits)) continue;
    let pair: [St, St];
    if (cfg.pairs) pair = cfg.pairs(rng, s);
    else {
      const c = pool(s.k, s.premises);
      pair = [pick(rng, c), pick(rng, c)];
    }
    const [x, y] = pair;
    if (twin(x, y)) continue;
    const p = holds(fits, x);
    const q = holds(fits, y);
    const got = p && q ? FOUR[2] : p ? FOUR[0] : q ? FOUR[1] : isEither(fits, x, y) ? FIVE[4] : FOUR[3];
    if (got !== target) continue;
    const n = nounsFor(rng, s.k);
    const text = prompt(s.premises, n, pair);
    const tail =
      got === FIVE[4]
        ? `Neither is sure alone, but I and II are opposites about the same two groups: in every drawing exactly one of them is true.\nAnswer: ${got}.`
        : `Answer: ${got}.`;
    return {
      prompt: text,
      ...fixedOpts(cfg.options, got),
      solution: `I ${reason(s.k, s.premises, x, n).text}\nII ${reason(s.k, s.premises, y, n).text}\n${tail}`,
      shortcut: cfg.shortcut,
      check: (() => {
        const r = reread(text, n);
        return verdict(s.k, r.premises, r.conclusions[0], r.conclusions[1]) === got && cfg.options.includes(got);
      })(),
    };
  }
}

/** Statements joining set 0 to 1, 1 to 2, and so on, each of a random kind and direction. */
function chain(rng: Rng, k: number, kinds: readonly Kind[]): Setup {
  for (;;) {
    const premises = Array.from({ length: k - 1 }, (_, i) => (rng() < 0.75 ? st(pick(rng, kinds), i, i + 1) : st(pick(rng, kinds), i + 1, i)));
    if (possibleAtAll(worldsFor(k, premises))) return { k, premises };
  }
}
/** True if no statement is already forced by the other statements. */
function noSpare(k: number, premises: readonly St[]): boolean {
  return premises.every((p, i) => !holds(worldsFor(k, premises.filter((_, j) => j !== i)), p));
}

const fixed =
  (...shapes: St[][]) =>
  (rng: Rng): Setup => {
    const premises = pick(rng, shapes);
    const k = 1 + Math.max(...premises.flatMap((p) => [p.a, p.b]));
    return { k, premises };
  };

const PLAIN = ["Only I follows", "Only II follows", "Both follow", "Neither follows"];
const THREE_WAY = [...PLAIN, "Either I or II follows", "Either I or II follows"];

/** Two conclusions about one pair of sets, one the exact opposite of the other, mixed with other pairs. */
function opposites(rng: Rng, s: Setup, kinds: [Kind, Kind]): [St, St] {
  const a = ri(rng, 0, s.k - 1);
  const b = (a + ri(rng, 1, s.k - 1)) % s.k;
  if (rng() < 0.7) {
    const two: [St, St] = [st(kinds[0], a, b), st(kinds[1], a, b)];
    return rng() < 0.5 ? two : [two[1], two[0]];
  }
  const c = pool(s.k, s.premises);
  const other = pick(rng, c);
  const mine = st(pick(rng, kinds), a, b);
  return rng() < 0.5 ? [mine, other] : [other, mine];
}

/** Four conclusions of which exactly one is different: the only one that follows, or the only one that does not. */
function oddOne(rng: Rng, setup: (rng: Rng) => Setup, wantFollows: boolean, shortcut: string): PracticeQuestion {
  for (;;) {
    const s = setup(rng);
    const fits = worldsFor(s.k, s.premises);
    if (!possibleAtAll(fits)) continue;
    const all = shuffle(rng, pool(s.k, s.premises));
    const distinct = all.filter((c, i) => !all.slice(0, i).some((d) => twin(c, d)));
    const yes = distinct.filter((c) => holds(fits, c));
    // Only conclusions that could be true: one that clashes with a statement is ruled out at a glance.
    const no = distinct.filter((c) => !holds(fits, c) && possibleAtAll(join(fits, c)));
    const [one, rest] = wantFollows ? [yes, no] : [no, yes];
    if (!one.length || rest.length < 3) continue;
    const right = one[0];
    const n = nounsFor(rng, s.k);
    const others = rest.slice(0, 3);
    const text = `Statements:\n${s.premises.map((p) => say(p, n)).join("\n")}\nWhich one of these conclusions ${wantFollows ? "follows" : "does NOT follow"}?`;
    const correct = say(right, n);
    const o = textOpts(rng, correct, others.map((c) => say(c, n)));
    const r = reason(s.k, s.premises, right, n);
    const rest3 = wantFollows
      ? `The other three can each be broken by some drawing that fits the statements, so they do not follow.`
      : `The other three are true in every drawing that fits the statements, so they follow.`;
    return {
      prompt: text,
      ...o,
      solution: `"${correct.slice(0, -1)}" ${r.text}\n${rest3}\nAnswer: ${correct}`,
      shortcut,
      check: (() => {
        const lines = text.split("\n").slice(1, -1).map((l) => read(l, n));
        const f = worldsFor(s.k, lines);
        const marks = o.options.map((t) => holds(f, read(t, n)));
        return marks.filter((m) => m === wantFollows).length === 1 && marks[o.answer] === wantFollows;
      })(),
    };
  }
}

const THREE_OPTIONS = [
  "Only I follows",
  "Only II follows",
  "Only III follows",
  "Only I and II follow",
  "Only I and III follow",
  "Only II and III follow",
  "All three follow",
  "None of them follows",
] as const;
function nameOf(m: boolean[]): string {
  return THREE_OPTIONS[[1, 2, 4, 3, 5, 6, 7, 0].indexOf((m[0] ? 1 : 0) + (m[1] ? 2 : 0) + (m[2] ? 4 : 0))];
}

/* ------------------------------------------------------------------- Bank */

const venn = "Draw the circles for the statements, then try to draw them in a way that breaks each conclusion.";

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "all-all",
    level: 1,
    skill: "All with All",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("A", 0, 1), st("A", 1, 2)]),
        targets: PLAIN,
        options: PLAIN,
        shortcut: "All + All gives All, in the same direction only. Turned round, you can only say Some.",
      }),
  },
  {
    id: "all-no",
    level: 1,
    skill: "All with No",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("A", 0, 1), st("E", 1, 2)], [st("A", 0, 1), st("E", 2, 1)]),
        targets: PLAIN,
        options: PLAIN,
        shortcut: "What is inside a circle stays away from everything that circle stays away from.",
      }),
  },
  {
    id: "some-all",
    level: 1,
    skill: "Some with All",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("I", 0, 1), st("A", 1, 2)], [st("I", 1, 0), st("A", 1, 2)]),
        targets: PLAIN,
        options: PLAIN,
        shortcut: "Follow the one thing that Some gives you through the All statement.",
      }),
  },
  {
    id: "no-all",
    level: 1,
    skill: "No with All",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("E", 0, 1), st("A", 2, 1)], [st("E", 0, 1), st("A", 1, 2)]),
        targets: PLAIN,
        options: PLAIN,
        shortcut: venn,
      }),
  },
  {
    id: "one-statement",
    level: 1,
    skill: "Turning one statement around",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("A", 0, 1)], [st("I", 0, 1)], [st("E", 0, 1)], [st("O", 0, 1)]),
        targets: PLAIN,
        options: PLAIN,
        shortcut: 'Some and No can be turned around. All turns into "Some". "Some are not" cannot be turned.',
      }),
  },
  {
    id: "all-some",
    level: 1,
    skill: "All with Some",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("A", 0, 1), st("I", 1, 2)], [st("A", 0, 1), st("I", 2, 1)]),
        targets: PLAIN,
        options: PLAIN,
        shortcut: '"Some" may touch the other part of the big circle, so it often gives nothing new.',
      }),
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "three-statements",
    level: 2,
    skill: "Three statements",
    make: (rng) =>
      twoWay(rng, {
        setup: (r) => chain(r, 4, ["A", "A", "I", "E"]),
        targets: PLAIN,
        options: PLAIN,
        shortcut: "Join the statements two at a time, and check only the sets each conclusion names.",
      }),
  },
  {
    id: "either-some-no",
    level: 2,
    skill: "Either-or: Some and No",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("A", 0, 1), st("I", 1, 2)], [st("I", 0, 1), st("I", 1, 2)], [st("E", 0, 1), st("I", 1, 2)], [st("I", 0, 1), st("A", 1, 2)]),
        targets: THREE_WAY,
        options: FIVE,
        pairs: (r, s) => opposites(r, s, ["I", "E"]),
        shortcut: "Either-or: neither is sure, both are about the same two groups, and they are opposites (Some and No).",
      }),
  },
  {
    id: "either-all-somenot",
    level: 2,
    skill: "Either-or: All and Some-not",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("A", 0, 1), st("A", 2, 1)], [st("I", 0, 1), st("A", 2, 1)], [st("A", 0, 1), st("I", 1, 2)], [st("A", 0, 1), st("A", 1, 2)]),
        targets: THREE_WAY,
        options: FIVE,
        pairs: (r, s) => opposites(r, s, ["A", "O"]),
        shortcut: '"All A are B" and "Some A are not B" are exact opposites. If neither is sure, it is either-or.',
      }),
  },
  {
    id: "some-not",
    level: 2,
    skill: '"Some are not" conclusions',
    make: (rng) =>
      twoWay(rng, {
        setup: (r) => chain(r, 3, ["A", "I", "E", "O"]),
        targets: PLAIN,
        options: PLAIN,
        pairs: (r, s) => {
          const c = pool(s.k, s.premises, ["O"]);
          return [pick(r, c), pick(r, c)];
        },
        shortcut: '"Some A are not B" needs a sure A that is outside B. Find that thing first.',
      }),
  },
  {
    id: "first-last",
    level: 2,
    skill: "First and last groups",
    make: (rng) =>
      twoWay(rng, {
        setup: (r) => chain(r, 4, ["A", "A", "I", "E"]),
        targets: PLAIN,
        options: PLAIN,
        pairs: (r, s) => {
          const c = pool(s.k, s.premises).filter((x) => x.a + x.b === 3 && x.a % 3 === 0);
          return [pick(r, c), pick(r, c)];
        },
        shortcut: 'Walk the chain from one end to the other. A "Some" in the wrong place breaks the chain.',
      }),
  },
  {
    id: "some-no",
    level: 2,
    skill: "Some with No",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed([st("I", 0, 1), st("E", 1, 2)], [st("I", 1, 0), st("E", 2, 1)], [st("I", 0, 1), st("E", 2, 1)]),
        targets: PLAIN,
        options: PLAIN,
        shortcut: 'Some + No gives "Some are not", only in one direction. The reverse is not sure.',
      }),
  },
  {
    id: "which-follows",
    level: 2,
    skill: "Pick the conclusion that follows",
    make: (rng) =>
      oddOne(rng, (r) => chain(r, 3, ["A", "I", "E"]), true, "Test each option by trying to break it. Stop at the one you cannot break."),
  },
  {
    id: "negative-chain",
    level: 2,
    skill: "Chains with No",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed(
          [st("E", 0, 1), st("E", 1, 2)],
          [st("A", 0, 1), st("E", 1, 2), st("A", 3, 2)],
          [st("E", 0, 1), st("A", 2, 1), st("I", 2, 3)],
          [st("I", 0, 1), st("E", 1, 2), st("A", 3, 2)],
        ),
        targets: PLAIN,
        options: PLAIN,
        shortcut: "No + No tells you nothing about the two outer groups. A No needs an All or a Some beside it.",
      }),
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "possibility",
    level: 3,
    skill: "Possibility conclusions",
    make: (rng) =>
      twoWay(rng, {
        setup: (r) => chain(r, 3, ["A", "I", "E"]),
        targets: PLAIN,
        options: PLAIN,
        pairs: (r, s) => {
          const may = possibilities(s.k, s.premises);
          const sure = pool(s.k, s.premises);
          const two: [St, St] = [pick(r, may.length ? may : sure), pick(r, r() < 0.5 && may.length ? may : sure)];
          return r() < 0.5 ? two : [two[1], two[0]];
        },
        shortcut: "A possibility needs just one good drawing. It fails only if the statements forbid it.",
      }),
  },
  {
    id: "only-a-few",
    level: 3,
    skill: "Only a few",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed(
          [st("F", 0, 1), st("A", 1, 2)],
          [st("F", 0, 1), st("E", 1, 2)],
          [st("F", 0, 1), st("A", 2, 0)],
          [st("A", 0, 1), st("F", 1, 2)],
          [st("F", 0, 1), st("F", 1, 2)],
          [st("F", 0, 1), st("A", 1, 2), st("E", 2, 3)],
        ),
        targets: PLAIN,
        options: PLAIN,
        pairs: (r, s) => {
          const may = possibilities(s.k, s.premises.filter((p) => p.t !== "F"));
          const fits = worldsFor(s.k, s.premises);
          const few = s.premises.find((p) => p.t === "F")!;
          const open = may.filter((c) => !holds(fits, st(c.t, c.a, c.b)));
          const sure = pool(s.k, s.premises);
          const about = [maybe("A", few.a, few.b), st("O", few.a, few.b), st("I", few.b, few.a), maybe("A", few.b, few.a)];
          const x = r() < 0.6 ? pick(r, about) : pick(r, sure);
          const y = r() < 0.4 && open.length ? pick(r, open) : pick(r, sure);
          // A sure fact is never asked as a "possibility".
          const clean = (c: St) => (c.possible && holds(fits, st(c.t, c.a, c.b)) ? pick(r, sure) : c);
          return r() < 0.5 ? [clean(x), clean(y)] : [clean(y), clean(x)];
        },
        shortcut: '"Only a few A are B" means some A are B AND some A are not B, so "All A can be B" is wrong.',
      }),
  },
  {
    id: "only-are",
    level: 3,
    skill: "Only A are B",
    make: (rng) =>
      twoWay(rng, {
        setup: fixed(
          [st("N", 0, 1), st("I", 0, 2)],
          [st("N", 0, 1), st("A", 0, 2)],
          [st("N", 0, 1), st("E", 0, 2)],
          [st("I", 1, 2), st("N", 0, 1)],
          [st("N", 0, 1), st("N", 1, 2)],
          [st("N", 0, 1), st("I", 1, 2), st("E", 0, 3)],
        ),
        targets: PLAIN,
        options: PLAIN,
        shortcut: 'Rewrite "Only A are B" as "All B are A" before doing anything else.',
      }),
  },
  {
    id: "four-statements",
    level: 3,
    skill: "Four statements",
    make: (rng) =>
      twoWay(rng, {
        setup: (r) => {
          for (;;) {
            const c = chain(r, 4, ["A", "A", "I", "E"]);
            const [a, b] = pick(r, [[0, 2], [2, 0], [0, 3], [3, 0], [1, 3], [3, 1]] as const);
            const premises = [...c.premises, st(pick(r, ["A", "I", "E", "O"] as const), a, b)];
            if (possibleAtAll(worldsFor(4, premises)) && noSpare(4, premises)) return { k: 4, premises };
          }
        },
        targets: PLAIN,
        options: PLAIN,
        shortcut: "Draw the All and No statements first, then place each Some. Use only the statements a conclusion needs.",
      }),
  },
  {
    id: "does-not-follow",
    level: 3,
    skill: "Which does not follow",
    make: (rng) =>
      oddOne(
        rng,
        (r) => chain(r, r() < 0.5 ? 3 : 4, ["A", "A", "I", "E"]),
        false,
        "Three options are certain. Hunt for the one you can break with a single drawing.",
      ),
  },
  {
    id: "three-conclusions",
    level: 3,
    skill: "Three conclusions",
    make: (rng) => {
      let count = ri(rng, 0, 3);
      for (let tries = 1; ; tries++) {
        if (tries % 400 === 0) count = ri(rng, 0, 3);
        const s = chain(rng, rng() < 0.5 ? 3 : 4, ["A", "A", "I", "E"]);
        const c = pool(s.k, s.premises);
        const three = [pick(rng, c), pick(rng, c), pick(rng, c)];
        if (twin(three[0], three[1]) || twin(three[0], three[2]) || twin(three[1], three[2])) continue;
        const fits = worldsFor(s.k, s.premises);
        const marks = three.map((x) => holds(fits, x));
        if (marks.filter(Boolean).length !== count) continue;
        // Two opposite conclusions that are both unsure would make an either-or case, which these options do not offer.
        if (isEither(fits, three[0], three[1]) || isEither(fits, three[0], three[2]) || isEither(fits, three[1], three[2])) continue;
        const n = nounsFor(rng, s.k);
        const text = prompt(s.premises, n, three);
        const correct = nameOf(marks);
        const o = textOpts(rng, correct, shuffle(rng, THREE_OPTIONS));
        return {
          prompt: text,
          ...o,
          solution: `${three.map((x, i) => `${ROMAN[i]} ${reason(s.k, s.premises, x, n).text}`).join("\n")}\nAnswer: ${correct}.`,
          shortcut: "Mark each conclusion yes or no on its own, then match the marks to the options.",
          check: (() => {
            const r = reread(text, n);
            const f = worldsFor(s.k, r.premises);
            return o.options[o.answer] === nameOf(r.conclusions.map((x) => holds(f, x)));
          })(),
        };
      }
    },
  },
  {
    id: "add-statement",
    level: 3,
    skill: "Which statement to add",
    make: (rng) => {
      for (;;) {
        const s = chain(rng, rng() < 0.5 ? 3 : 4, ["A", "I", "E"]);
        const goal = pick(rng, pool(s.k, s.premises));
        const fits = worldsFor(s.k, s.premises);
        if (holds(fits, goal)) continue;
        // An added statement may not be the conclusion itself in other words.
        const candidates = shuffle(rng, pool(s.k, s.premises)).filter(
          (c) => !twin(c, goal) && !s.premises.some((p) => twin(p, c)) && !holds(fits, c),
        );
        const makes = (c: St) => {
          const f = join(fits, c);
          return possibleAtAll(f) && holds(f, goal);
        };
        const good = candidates.filter((c) => makes(c) && !(c.a === goal.a && c.b === goal.b) && !(c.a === goal.b && c.b === goal.a));
        // A wrong option must still leave the conclusion possible, or it is ruled out at a glance.
        const bad = candidates.filter((c) => !makes(c) && possibleAtAll(join(join(fits, c), goal)));
        if (!good.length || bad.length < 3) continue;
        const n = nounsFor(rng, s.k);
        const right = good[0];
        const text = `Statements:\n${s.premises.map((p) => say(p, n)).join("\n")}\nConclusion:\n${say(goal, n)}\nWhich statement must be added so that the conclusion follows?`;
        const correct = say(right, n);
        const o = textOpts(rng, correct, bad.slice(0, 3).map((c) => say(c, n)));
        const r = reason(s.k, [...s.premises, right], goal, n);
        return {
          prompt: text,
          ...o,
          solution: `Add "${correct.slice(0, -1)}". Then the conclusion ${r.text}\nWith each of the other options, some drawing still breaks the conclusion.\nAnswer: ${correct}`,
          shortcut: "Find the missing link between the two groups in the conclusion, then test each option as that link.",
          check: (() => {
            const lines = text.split("\n");
            const at = lines.indexOf("Conclusion:");
            const base = lines.slice(1, at).map((l) => read(l, n));
            const g = read(lines[at + 1], n);
            const marks = o.options.map((t) => {
              const f = worldsFor(s.k, [...base, read(t, n)]);
              return possibleAtAll(f) && holds(f, g);
            });
            return !holds(worldsFor(s.k, base), g) && marks.filter(Boolean).length === 1 && marks[o.answer];
          })(),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/syllogisms" bank={bank} />;
}
