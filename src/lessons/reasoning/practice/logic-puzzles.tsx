"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { fixedOpts, num, pick, ri, sample, shuffle, textOpts, type PracticeQuestion, type Rng, type Template } from "@/lib/practice";

/* ---------------------------------------------------------------- Engine
 * A hidden arrangement is a list of numbers. Each clue is a sentence plus a test on such a list.
 * Clues are added until trying EVERY possible list leaves one answer; clues that are not needed are dropped.
 * In a placing puzzle, s[i] is the position of item i (0 = floor 1, Monday, 1st place, the bottom box ...),
 * and s[n + i], s[2n + i] are the item's colour, city or job.
 */

/** `key` names a test that is the same in every question, so that its results can be remembered. */
type Clue = { text: string; ok: (s: number[]) => boolean; key?: string };
type Answer = (s: number[]) => string;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const cache = new Map<string, number[][]>();
/** Every way to give n items different positions out of m, then `extra` more one-to-one facts (colour, job ...). */
function space(n: number, m: number, extra = 0): number[][] {
  const key = `${n},${m},${extra}`;
  const old = cache.get(key);
  if (old) return old;
  const arrange = (len: number, from: number): number[][] =>
    len === 0 ? [[]] : arrange(len - 1, from).flatMap((a) => range(from).filter((v) => !a.includes(v)).map((v) => [...a, v]));
  // With no positions to fill (m = 0, grid puzzles) the positions are just 0, 1, 2 ...
  let out = m === 0 ? [range(n)] : arrange(n, m);
  for (let e = 0; e < extra; e++) {
    const more = arrange(n, n);
    out = out.flatMap((a) => more.map((b) => [...a, ...b]));
  }
  cache.set(key, out);
  return out;
}

/* A set of arrangements is kept as one bit per arrangement, which makes counting and combining clues fast. */
type Bits = Uint32Array;
const memory = new WeakMap<number[][], Map<string, Bits>>();

/** The arrangements (out of all of them) that obey one clue. */
function bits(all: number[][], c: Clue): Bits {
  let known = memory.get(all);
  if (!known) memory.set(all, (known = new Map()));
  const old = c.key ? known.get(c.key) : undefined;
  if (old) return old;
  const out = new Uint32Array(Math.ceil(all.length / 32));
  for (let i = 0; i < all.length; i++) if (c.ok(all[i])) out[i >> 5] |= 1 << (i & 31);
  if (c.key) known.set(c.key, out);
  return out;
}
const every = (all: number[][]) => bits(all, { text: "", key: "every", ok: () => true });
// Plain loops on purpose: these run many thousands of times.
function both(a: Bits, b: Bits): Bits {
  const out = new Uint32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] & b[i];
  return out;
}
/** How many arrangements are in both sets. */
function shared(a: Bits, b: Bits): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    let w = a[i] & b[i];
    w -= (w >>> 1) & 0x55555555;
    w = (w & 0x33333333) + ((w >>> 2) & 0x33333333);
    n += Math.imul((w + (w >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
  }
  return n;
}
/** True when every arrangement in `a` is also in `b`. */
function inside(a: Bits, b: Bits): boolean {
  for (let i = 0; i < a.length; i++) if (a[i] & ~b[i]) return false;
  return true;
}
const meet = (all: number[][], clues: Clue[]) => clues.reduce((set, c) => both(set, bits(all, c)), every(all));
const count = (set: Bits) => shared(set, set);
/** True when every arrangement in the set gives the same answer. */
function oneAnswer(all: number[][], set: Bits, answer: Answer): boolean {
  let first: string | undefined;
  for (let i = 0; i < all.length; i++) {
    if (!(set[i >> 5] & (1 << (i & 31)))) continue;
    const a = answer(all[i]);
    if (first === undefined) first = a;
    else if (a !== first) return false;
  }
  return first !== undefined;
}
/** The full search: every arrangement that obeys all the clues. */
const solve = (all: number[][], clues: Clue[]) => {
  const set = meet(all, clues);
  return all.filter((_, i) => set[i >> 5] & (1 << (i & 31)));
};

/** Picks clues from `pool` (all true for the hidden arrangement) until only one arrangement is left. */
function choose(rng: Rng, all: number[][], pool: Clue[]): Clue[] | null {
  const rest = shuffle(rng, pool);
  const picked: Clue[] = [];
  let left = every(all);
  let size = all.length;
  while (size > 1) {
    let best: Clue | null = null;
    let bestLeft = left;
    let bestSize = size;
    let seen = 0;
    for (let i = 0; i < rest.length && seen < 7; i++) {
      const next = bits(all, rest[i]);
      const k = shared(left, next);
      // A clue that removes nothing now can never remove anything later.
      if (k === size) {
        rest.splice(i--, 1);
        continue;
      }
      seen++;
      if (k < bestSize) {
        best = rest[i];
        bestLeft = next;
        bestSize = k;
      }
    }
    if (!best || picked.length >= 9) return null;
    picked.push(best);
    rest.splice(rest.indexOf(best), 1);
    left = both(left, bestLeft);
    size = bestSize;
  }
  for (const c of shuffle(rng, picked)) {
    const without = picked.filter((x) => x !== c);
    if (count(meet(all, without)) === 1) picked.splice(picked.indexOf(c), 1);
  }
  return shuffle(rng, picked);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`);
const clueNames = (ids: number[]) => `${ids.length > 1 ? "clues" : "clue"} ${list(ids.map((i) => `(${i + 1})`))}`;
const numbered = (clues: Clue[]) => clues.map((c, i) => `(${i + 1}) ${cap(c.text)}`).join("\n");

/** Deductions: apply the strongest clues first and say what each step fixes. */
function steps(all: number[][], clues: Clue[], facts: Clue[]): string {
  const todo = clues.map((_, i) => i);
  const used: number[] = [];
  const known = new Set<Clue>();
  const lines: string[] = [];
  let left = every(all);
  let size = all.length;
  let group: number[] = [];
  while (todo.length && size > 1) {
    let best = todo[0];
    let least = Infinity;
    for (const i of todo) {
      const k = shared(left, bits(all, clues[i]));
      if (k < least) {
        best = i;
        least = k;
      }
    }
    todo.splice(todo.indexOf(best), 1);
    used.push(best);
    group.push(best);
    left = both(left, bits(all, clues[best]));
    size = least;
    const found = facts.filter((f) => !known.has(f) && inside(left, bits(all, f)));
    const enough = size === 1 || (lines.length === 0 ? group.length === 2 : lines.length === 1 && found.length > 0);
    if (!enough) continue;
    found.forEach((f) => known.add(f));
    const start = lines.length === 0 ? `Start with ${clueNames(group)}` : `Add ${clueNames(group)}`;
    const rest = size === 1 ? "only one arrangement is left" : `${num(size)} arrangements are left`;
    const fixed = size > 1 && found.length ? `. In all of them: ${found.slice(0, 3).map((f) => f.text.replace(/\.$/, "")).join("; ")}` : "";
    lines.push(`${start}: ${rest}${fixed}.`);
    group = [];
  }
  if (group.length) lines.push(`Add ${clueNames(group)}: the answer is now fixed.`);
  return lines.slice(0, 3).join("\n");
}

/* ---------------------------------------------------------------- Placing puzzles */

/** The words of one setting. Position 0 is the first one (floor 1, Monday, 1st place, bottom, lightest). */
type Theme = {
  slots: string[];
  intro: (items: string[], extras: string[][]) => string;
  at: (x: string, k: number) => string;
  not: (x: string, k: number) => string;
  /** x is at a later (higher) position than y, not necessarily next to it. */
  after: (x: string, y: string) => string;
  imm: (x: string, y: string) => string;
  gap: (x: string, y: string, g: number) => string;
  between: (x: string, y: string, z: string) => string;
  apart: (x: string, y: string) => string;
  /** Extra clue family: positions with a shared property (even floors, 31-day months). */
  group?: { test: (k: number) => boolean; yes: (x: string) => string; no: (x: string) => string };
  show: (order: string[]) => string;
};
type Extra = {
  values: string[];
  has: (x: string, v: string) => string;
  hasNot: (x: string, v: string) => string;
  either?: (x: string, v: string, w: string) => string;
  neither?: (x: string, y: string, v: string) => string;
  /** "The person from Pune" */
  who: (v: string) => string;
};

type Kind = "at" | "not" | "after" | "imm" | "gap" | "between" | "apart" | "group" | "mirror" | "has" | "hasNot" | "link" | "linkNot" | "linkPos" | "pair";

type Ask = (rng: Rng, p: Built) => { q: string; answer: Answer; wrong: string[]; options?: number };
type Built = { theme: Theme; items: string[]; extras: Extra[]; n: number; h: number[] };

const owner = (s: number[], n: number, e: number, v: number) => {
  for (let i = 0; i < n; i++) if (s[(e + 1) * n + i] === v) return i;
  return -1;
};

function pool(p: Built, kinds: Kind[]): Clue[] {
  const { theme: t, items, extras, n, h } = p;
  const out: Clue[] = [];
  const setting = `${t.slots.join()}|${n}|${extras.length}`;
  const add = (kind: Kind, id: (number | string)[], text: string, ok: Clue["ok"]) => {
    if (kinds.includes(kind) && ok(h)) out.push({ text, ok, key: `${setting}|${kind}|${id.join()}` });
  };
  const m = t.slots.length;
  for (let a = 0; a < n; a++) {
    const x = items[a];
    for (let k = 0; k < m; k++) {
      add("at", [a, k], t.at(x, k), (s) => s[a] === k);
      add("not", [a, k], t.not(x, k), (s) => s[a] !== k);
    }
    const g = t.group;
    if (g) {
      add("group", [a, 1], g.yes(x), (s) => g.test(s[a]));
      add("group", [a, 0], g.no(x), (s) => !g.test(s[a]));
    }
    for (let b = 0; b < n; b++) {
      if (a === b) continue;
      const y = items[b];
      add("after", [a, b], t.after(x, y), (s) => s[a] > s[b]);
      add("imm", [a, b], t.imm(x, y), (s) => s[a] === s[b] + 1);
      if (a < b) {
        for (const gap of [1, 2]) add("gap", [a, b, gap], t.gap(x, y, gap), (s) => Math.abs(s[a] - s[b]) === gap + 1);
        add("apart", [a, b], t.apart(x, y), (s) => Math.abs(s[a] - s[b]) > 1);
      }
      add("mirror", [a, b], `The number of floors above ${x} is the same as the number of floors below ${y}.`, (s) => m - 1 - s[a] === s[b]);
      for (let c = b + 1; c < n; c++) {
        if (c === a) continue;
        add("between", [a, b, c], t.between(x, y, items[c]), (s) => (s[a] - s[b]) * (s[a] - s[c]) < 0);
      }
    }
    extras.forEach((e, ei) => {
      e.values.forEach((v, vi) => {
        e.values.forEach((w, wi) => {
          if (e.either && vi < wi) add("pair", ["or", a, ei, vi, wi], e.either(x, v, w), (s) => s[(ei + 1) * n + a] === vi || s[(ei + 1) * n + a] === wi);
        });
        for (let b = a + 1; b < n; b++) {
          if (e.neither) add("pair", ["nor", a, b, ei, vi], e.neither(x, items[b], v), (s) => s[(ei + 1) * n + a] !== vi && s[(ei + 1) * n + b] !== vi);
        }
        for (let k = 0; k < m; k++) add("linkPos", ["on", ei, vi, k], `${e.who(v)} ${t.at("", k).trim()}`, (s) => s[owner(s, n, ei, vi)] === k);
        add("linkPos", ["under", a, ei, vi], t.imm(x, e.who(v).replace(/^The/, "the")), (s) => {
          const o = owner(s, n, ei, vi);
          return o !== a && s[a] === s[o] + 1;
        });
        add("has", [a, ei, vi], e.has(x, v), (s) => s[(ei + 1) * n + a] === vi);
        add("hasNot", [a, ei, vi], e.hasNot(x, v), (s) => s[(ei + 1) * n + a] !== vi);
        // Where the holder of a value is, compared with a named item.
        add("linkPos", ["imm", a, ei, vi], `${e.who(v)} ${t.imm("", x).replace(/^ /, "")}`, (s) => {
          const o = owner(s, n, ei, vi);
          return o !== a && s[o] === s[a] + 1;
        });
        add("linkPos", ["after", a, ei, vi], `${e.who(v)} ${t.after("", x).replace(/^ /, "")}`, (s) => {
          const o = owner(s, n, ei, vi);
          return s[o] > s[a];
        });
      });
    });
  }
  if (extras.length === 2) {
    const [e, f] = extras;
    e.values.forEach((v, vi) => {
      f.values.forEach((w, wi) => {
        add("link", [vi, wi], f.has(e.who(v), w), (s) => s[2 * n + owner(s, n, 0, vi)] === wi);
        add("linkNot", [vi, wi], f.hasNot(e.who(v), w), (s) => s[2 * n + owner(s, n, 0, vi)] !== wi);
      });
    });
  }
  return out;
}

type Setup = { theme: Theme; items: string[]; extras?: Extra[]; kinds: Kind[]; ask: Ask; size?: [number, number]; /** No two clues may settle the answer between them. */ deep?: boolean };

function puzzle(rng: Rng, make: (rng: Rng) => Setup): PracticeQuestion {
  for (let tries = 0; ; tries++) {
    if (tries > 200) throw new Error("no puzzle found");
    const { theme, items, extras = [], kinds, ask, size = [3, 7], deep = false } = make(rng);
    const n = items.length;
    const m = theme.slots.length;
    const all = space(n, m, extras.length);
    const h = pick(rng, all);
    const built: Built = { theme, items, extras, n, h };
    const { q, answer, wrong, options } = ask(rng, built);
    const clues = choose(rng, all, pool(built, kinds));
    if (!clues || clues.length < size[0] || clues.length > size[1]) continue;
    // No single clue may hand over the answer.
    if (clues.some((c) => oneAnswer(all, bits(all, c), answer))) continue;

    if (deep && clues.some((c, i) => clues.slice(i + 1).some((d) => oneAnswer(all, meet(all, [c, d]), answer)))) continue;

    const right = answer(h);
    const facts: Clue[] = [];
    for (let a = 0; a < n; a++) {
      for (let k = 0; k < m; k++) facts.push({ text: theme.at(items[a], k), ok: (s) => s[a] === k, key: `${theme.slots.join()}|fact|${a},${k}` });
      extras.forEach((e, ei) => e.values.forEach((v, vi) => facts.push({ text: e.has(items[a], v), ok: (s) => s[(ei + 1) * n + a] === vi, key: `${theme.slots.join()}|fact|${extras.length},${a},${ei},${vi}` })));
    }
    const tail = (i: number) => extras.map((e, ei) => e.values[h[(ei + 1) * n + i]]);
    const seats = m
      ? theme.show(range(m).map((k) => {
          const i = range(n).find((j) => h[j] === k);
          if (i === undefined) return "free";
          return extras.length ? `${items[i]} (${tail(i).join(", ")})` : items[i];
        }))
      : `Final: ${range(n).map((i) => `${items[i]} (${tail(i).join(", ")})`).join(", ")}.`;
    const sols = solve(all, clues);
    const opt = textOpts(rng, right, shuffle(rng, wrong), options ?? 4);
    return {
      prompt: `${cap(theme.intro(items, extras.map((e) => e.values)))}\n${numbered(clues)}\n${q}`,
      ...opt,
      solution: `${steps(all, clues, facts)}\n${seats}\nAnswer: ${right}`,
      shortcut: m
        ? "Draw a small grid, fill in the surest clue first, and keep the loose clues (above, before, between) for the end."
        : "Draw a grid of names against choices, tick the direct facts, cross out what is ruled out, and fill any row left with one empty box.",
      check: sols.length === 1 && answer(sols[0]) === opt.options[opt.answer],
    };
  }
}

/* ---------------------------------------------------------------- Settings */

const PEOPLE = ["Asha", "Ravi", "Meena", "Kiran", "Joseph", "Farah", "Deepak", "Nisha", "Harpreet", "Imran", "Lalita", "Suresh", "Pooja", "Tarun"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PLACE = ["1st", "2nd", "3rd", "4th", "5th", "6th"];
const people = (rng: Rng, n: number) => sample(rng, PEOPLE, n);
const oneOrTwo = (g: number, one: string, many: string) => (g === 1 ? `exactly one ${one}` : `exactly two ${many}`);

const floors = (n: number): Theme => ({
  slots: range(n).map((k) => `floor ${k + 1}`),
  intro: (items) => `${list(items)} live on floors 1 to ${n} of a building, one on each floor. Floor 1 is the lowest.`,
  at: (x, k) => `${x} lives on floor ${k + 1}.`,
  not: (x, k) => `${x} does not live on floor ${k + 1}.`,
  after: (x, y) => `${x} lives above ${y}.`,
  imm: (x, y) => `${x} lives immediately above ${y}.`,
  gap: (x, y, g) => `There ${g === 1 ? "is" : "are"} ${oneOrTwo(g, "floor", "floors")} between ${x} and ${y}.`,
  between: (x, y, z) => `${x} lives somewhere between ${y} and ${z}.`,
  apart: (x, y) => `${x} and ${y} do not live on neighbouring floors.`,
  group: { test: (k) => k % 2 === 1, yes: (x) => `${x} lives on an even-numbered floor.`, no: (x) => `${x} lives on an odd-numbered floor.` },
  show: (o) => `Floor 1 to ${n}: ${o.join(", ")}.`,
});

const vacantFloor: Theme = {
  ...floors(5),
  intro: (items, extras) =>
    `${list(items)} live on different floors of a building with floors 1 to 5 (floor 1 is the lowest). One floor is vacant. Each of them is from a different city out of ${list(extras[0])}.`,
  show: (o) => `Floor 1 to 5: ${o.map((x) => (x === "free" ? "vacant" : x)).join(", ")}.`,
};

const race: Theme = {
  slots: PLACE.slice(0, 4),
  intro: (items) => `${list(items)} ran a race. No two finished together.`,
  at: (x, k) => `${x} finished ${PLACE[k]}.`,
  not: (x, k) => `${x} did not finish ${PLACE[k]}.`,
  after: (x, y) => `${x} finished after ${y}.`,
  imm: (x, y) => `${x} finished immediately after ${y}.`,
  gap: (x, y, g) => `${g === 1 ? "Exactly one runner" : "Exactly two runners"} finished between ${x} and ${y}.`,
  between: (x, y, z) => `${x} finished somewhere between ${y} and ${z}.`,
  apart: (x, y) => `${x} and ${y} did not finish one right after the other.`,
  show: (o) => `1st to 4th: ${o.join(", ")}.`,
};

const week = (n: number, m: number, thing: string): Theme => ({
  slots: DAYS.slice(0, m),
  intro: (items) =>
    `${list(items)} are on ${n} different days from Monday to ${DAYS[m - 1]} (Monday is the first day), one ${thing} a day.${m > n ? " The other days are free." : ""}`,
  at: (x, k) => `${x} is on ${DAYS[k]}.`,
  not: (x, k) => `${x} is not on ${DAYS[k]}.`,
  after: (x, y) => `${x} is on a later day than ${y}.`,
  imm: (x, y) => `${x} is on the day immediately after ${y}.`,
  gap: (x, y, g) => `There ${g === 1 ? "is" : "are"} ${oneOrTwo(g, "day", "days")} between ${x} and ${y}.`,
  between: (x, y, z) => `${x} comes somewhere between ${y} and ${z}.`,
  apart: (x, y) => `${x} and ${y} are not on back-to-back days.`,
  show: (o) => `Monday to ${DAYS[m - 1]}: ${o.join(", ")}.`,
});

const stack = (n: number): Theme => ({
  slots: range(n).map((k) => (k === 0 ? "bottom" : k === n - 1 ? "top" : `${PLACE[k]} from the bottom`)),
  intro: (items) => `${n} boxes are stacked one on top of another: ${list(items)}.`,
  at: (x, k) => `${x} is ${k === 0 ? "at the bottom" : k === n - 1 ? "at the top" : `${PLACE[k]} from the bottom`}.`,
  not: (x, k) => `${x} is not ${k === 0 ? "at the bottom" : k === n - 1 ? "at the top" : `${PLACE[k]} from the bottom`}.`,
  after: (x, y) => `${x} is somewhere above ${y}.`,
  imm: (x, y) => `${x} is immediately above ${y}.`,
  gap: (x, y, g) => `There ${g === 1 ? "is" : "are"} ${oneOrTwo(g, "box", "boxes")} between ${x} and ${y}.`,
  between: (x, y, z) => `${x} is somewhere between ${y} and ${z}.`,
  apart: (x, y) => `${x} and ${y} do not touch each other.`,
  show: (o) => `Bottom to top: ${o.join(", ")}.`,
});

const TIMES = ["8 am", "10 am", "12 noon", "2 pm", "4 pm"];
const slotsTheme: Theme = {
  slots: TIMES,
  intro: (items) => `Exams in ${list(items)} are held one after another, at ${list(TIMES)}.`,
  at: (x, k) => `${x} is at ${TIMES[k]}.`,
  not: (x, k) => `${x} is not at ${TIMES[k]}.`,
  after: (x, y) => `${x} is held later than ${y}.`,
  imm: (x, y) => `${x} is in the slot immediately after ${y}.`,
  gap: (x, y, g) => `There ${g === 1 ? "is" : "are"} ${oneOrTwo(g, "exam", "exams")} between ${x} and ${y}.`,
  between: (x, y, z) => `${x} is held somewhere between ${y} and ${z}.`,
  apart: (x, y) => `${x} and ${y} are not in back-to-back slots.`,
  show: (o) => `8 am to 4 pm: ${o.join(", ")}.`,
};

const arrival = (n: number): Theme => ({
  slots: PLACE.slice(0, n),
  intro: (items) => `${list(items)} reached the exam centre one at a time.`,
  at: (x, k) => `${x} came ${PLACE[k]}.`,
  not: (x, k) => `${x} did not come ${PLACE[k]}.`,
  after: (x, y) => `${x} came after ${y}.`,
  imm: (x, y) => `${x} came just after ${y}.`,
  gap: (x, y, g) => `${g === 1 ? "Exactly one person" : "Exactly two people"} came between ${x} and ${y}.`,
  between: (x, y, z) => `${x} came somewhere between ${y} and ${z}.`,
  apart: (x, y) => `${x} and ${y} did not come one right after the other.`,
  show: (o) => `1st to ${PLACE[n - 1]}: ${o.join(", ")}.`,
});

const weights: Theme = {
  slots: range(5).map(String),
  intro: (items) => `${list(items)} all have different weights.`,
  at: (x, k) => (k === 0 ? `${x} is the lightest.` : k === 4 ? `${x} is the heaviest.` : `${x} is ${PLACE[4 - k]} heaviest.`),
  not: (x, k) => (k === 0 ? `${x} is not the lightest.` : k === 4 ? `${x} is not the heaviest.` : `${x} is not ${PLACE[4 - k]} heaviest.`),
  after: (x, y) => `${x} is heavier than ${y}.`,
  imm: (x, y) => `${x} is just heavier than ${y}, with no weight between them.`,
  gap: (x, y, g) => `By weight, ${oneOrTwo(g, "item comes", "items come")} between ${x} and ${y}.`,
  between: (x, y, z) => `The weight of ${x} is between the weights of ${y} and ${z}.`,
  apart: (x, y) => `${x} and ${y} are not next to each other in the order of weight.`,
  show: (o) => `Lightest to heaviest: ${o.join(", ")}.`,
};

const MONTHS = ["January", "April", "June", "July", "September", "October"];
const months: Theme = {
  slots: MONTHS,
  intro: (items) =>
    `${list(items)} take leave in different months out of ${list(MONTHS)} (of the same year). January, July and October have 31 days; the other three have 30.`,
  at: (x, k) => `${x} takes leave in ${MONTHS[k]}.`,
  not: (x, k) => `${x} does not take leave in ${MONTHS[k]}.`,
  after: (x, y) => `${x} takes leave later in the year than ${y}.`,
  imm: (x, y) => `${x} takes leave next after ${y} among these six months.`,
  gap: (x, y, g) => `${g === 1 ? "Exactly one person takes" : "Exactly two people take"} leave between ${x} and ${y}.`,
  between: (x, y, z) => `${x} takes leave somewhere between ${y} and ${z}.`,
  apart: (x, y) => `${x} and ${y} do not take leave one right after the other in this list of months.`,
  group: { test: (k) => k === 0 || k === 3 || k === 5, yes: (x) => `${x} takes leave in a month with 31 days.`, no: (x) => `${x} takes leave in a month with 30 days.` },
  show: (o) => `${MONTHS.join(", ")}: ${o.join(", ")}.`,
};

/** A grid puzzle has no positions. */
const grid = (lead: (items: string[], extras: string[][]) => string): Theme => ({
  slots: [],
  intro: lead,
  at: () => "",
  not: () => "",
  after: () => "",
  imm: () => "",
  gap: () => "",
  between: () => "",
  apart: () => "",
  show: (o) => o.join(", "),
});

const petSet = (values: string[]): Extra => ({
  values,
  has: (x, v) => `${x} has the ${v}.`,
  hasNot: (x, v) => `${x} does not have the ${v}.`,
  who: (v) => `The owner of the ${v}`,
});
const colourSet = (values: string[]): Extra => ({
  values,
  has: (x, v) => `${x} likes ${v}.`,
  hasNot: (x, v) => `${x} does not like ${v}.`,
  who: (v) => `The person who likes ${v}`,
});
const citySet = (values: string[]): Extra => ({
  values,
  has: (x, v) => `${x} is from ${v}.`,
  hasNot: (x, v) => `${x} is not from ${v}.`,
  either: (x, v, w) => `${x} is from either ${v} or ${w}.`,
  neither: (x, y, v) => `Neither ${x} nor ${y} is from ${v}.`,
  who: (v) => `The person from ${v}`,
});
const jobSet = (values: string[]): Extra => ({
  values,
  has: (x, v) => `${x} is the ${v}.`,
  hasNot: (x, v) => `${x} is not the ${v}.`,
  either: (x, v, w) => `${x} is either the ${v} or the ${w}.`,
  neither: (x, y, v) => `Neither ${x} nor ${y} is the ${v}.`,
  who: (v) => `The ${v}`,
});

const CITIES = ["Pune", "Jaipur", "Mysuru", "Patna", "Kochi", "Indore", "Surat", "Nagpur"];
const JOBS = ["teacher", "clerk", "nurse", "engineer", "banker", "pharmacist"];
const SUBJECTS = ["Maths", "English", "Physics", "Chemistry", "Biology", "History", "Economics", "Hindi"];
const TASKS = ["Filing", "Audit", "Training", "Billing", "Survey", "Stocktaking", "Payroll"];
const COLOURS = ["red", "blue", "green", "yellow", "white", "black"];
const boxes = (rng: Rng, n: number) => sample(rng, COLOURS, n).map((c) => `the ${c} box`);

/* ---------------------------------------------------------------- Questions */

const itemAt = (p: Built, k: number): Answer => (s) => cap(p.items[range(p.n).find((i) => s[i] === k) ?? 0]);
const whoAt =
  (word: (k: number) => string, choose: (rng: Rng, p: Built) => number): Ask =>
  (rng, p) => {
    const k = choose(rng, p);
    return { q: word(k), answer: itemAt(p, k), wrong: p.items.map(cap) };
  };
const whereIs =
  (word: (x: string) => string, label: (k: number) => string): Ask =>
  (rng, p) => {
    const a = ri(rng, 0, p.n - 1);
    return { q: word(p.items[a]), answer: (s) => label(s[a]), wrong: p.theme.slots.map((_, k) => label(k)) };
  };
const whoHas =
  (e: number, word: (v: string) => string): Ask =>
  (rng, p) => {
    const v = ri(rng, 0, p.n - 1);
    return { q: word(p.extras[e].values[v]), answer: (s) => p.items[owner(s, p.n, e, v)], wrong: p.items };
  };
const fullList: Ask = (rng, p) => {
  const write = (s: number[]) => p.items.map((x, i) => `${x}: ${p.extras[0].values[s[p.n + i]]}`).join(", ");
  const others = space(p.n, 0, 1);
  return { q: "Which list is correct?", answer: write, wrong: others.map(write) };
};

/* ---------------------------------------------------------------- One true label */

function oneTrue(rng: Rng): PracticeQuestion {
  const colours = sample(rng, ["Red", "Blue", "Green", "Yellow", "White"], 3);
  const thing = pick(rng, ["gold coin", "ring", "key", "medal", "pen drive"]);
  for (;;) {
    const labels = range(3).map((box) => {
      const not = rng() < 0.5;
      const about = rng() < 0.5 ? box : ri(rng, 0, 2);
      const place = about === box ? "this box" : `the ${colours[about]} box`;
      return { text: `The ${thing} is ${not ? "not " : ""}in ${place}.`, ok: (at: number) => (at === about) !== not };
    });
    if (new Set(labels.map((l) => l.text)).size < 3) continue;
    const truths = (at: number) => labels.filter((l) => l.ok(at)).length;
    const fit = range(3).filter((at) => truths(at) === 1);
    if (fit.length !== 1) continue;
    const at = fit[0];
    const right = `The ${colours[at]} box`;
    return {
      prompt: `A ${thing} is inside one of three boxes. Each box carries a label, and exactly one of the three labels is true.\n${labels
        .map((l, i) => `${colours[i]} box: "${l.text}"`)
        .join("\n")}\nWhere is the ${thing}?`,
      ...fixedOpts([...colours.map((c) => `The ${c} box`), "It cannot be decided"], right),
      solution: `Try each box in turn and count the true labels.\n${range(3)
        .map((i) => `If it is in the ${colours[i]} box, the number of true labels is ${truths(i)}.`)
        .join("\n")}\nOnly one case gives exactly one true label. Answer: ${right}`,
      shortcut: "Do not guess which label is true. Put the object in each box in turn and count.",
      check: [0, 1, 2].filter((i) => labels.reduce((t, l) => t + (l.ok(i) ? 1 : 0), 0) === 1).join() === String(at),
    };
  }
}

/* ---------------------------------------------------------------- Team selection */

const TEAMS: number[][] = range(128)
  .map((mask) => range(7).map((i) => (mask >> i) & 1))
  .filter((s) => s.reduce((t, v) => t + v, 0) === 4);

function team(rng: Rng): PracticeQuestion {
  const names = people(rng, 7);
  const write = (s: number[]) => list(names.filter((_, i) => s[i] === 1));
  for (;;) {
    const h = pick(rng, TEAMS);
    const clues: Clue[] = [];
    const add = (text: string, ok: Clue["ok"]) => {
      if (ok(h)) clues.push({ text, ok });
    };
    for (let a = 0; a < 7; a++)
      for (let b = 0; b < 7; b++) {
        if (a === b) continue;
        const [x, y] = [names[a], names[b]];
        // Only rules whose "if" part actually happens, or that are about both people, so that none is empty talk.
        add(`If ${x} is chosen, ${y} must also be chosen.`, (s) => !s[a] || !!s[b]);
        add(`If ${x} is chosen, ${y} cannot be chosen.`, (s) => !s[a] || !s[b]);
        add(`If ${x} is not chosen, ${y} must be chosen.`, (s) => !!s[a] || !!s[b]);
        if (a < b) {
          add(`Exactly one of ${x} and ${y} is chosen.`, (s) => s[a] + s[b] === 1);
          add(`${x} and ${y} are either both chosen or both left out.`, (s) => s[a] === s[b]);
        }
      }
    const picked = choose(rng, TEAMS, clues);
    if (!picked || picked.length < 3 || picked.length > 6) continue;
    const right = write(h);
    // The most tempting wrong teams are those that break only one rule.
    const wrong = shuffle(rng, TEAMS)
      .filter((s) => write(s) !== right)
      .sort((p, q) => picked.filter((c) => c.ok(q)).length - picked.filter((c) => c.ok(p)).length)
      .map(write);
    const opt = textOpts(rng, right, wrong);
    const sols = solve(TEAMS, picked);
    const facts = names.flatMap((x, i) => [
      { text: `${x} is in the team`, ok: (s: number[]) => s[i] === 1 },
      { text: `${x} is left out`, ok: (s: number[]) => s[i] === 0 },
    ]);
    return {
      prompt: `A team of exactly 4 is to be chosen from ${list(names)}.\n${numbered(picked)}\nWhich team obeys all the rules?`,
      ...opt,
      solution: `${steps(TEAMS, picked, facts).replace(/arrangement/g, "team")}\nLeft out: ${list(names.filter((_, i) => !h[i]))}.\nAnswer: ${right}`,
      shortcut: "Test the options: throw out a team as soon as it breaks one rule. 'If A then B' says nothing when A is not chosen.",
      check: sols.length === 1 && write(sols[0]) === opt.options[opt.answer],
    };
  }
}

/* ---------------------------------------------------------------- Truth tellers and liars */

function liars(rng: Rng): PracticeQuestion {
  const names = people(rng, 4);
  const worlds = range(16).map((mask) => range(4).map((i) => (mask >> i) & 1));
  const write = (s: number[]) => {
    const t = names.filter((_, i) => s[i]);
    return t.length === 0 ? "None of them" : t.length === 1 ? `Only ${t[0]}` : t.length === 4 ? "All four" : list(t);
  };
  for (;;) {
    const h = pick(rng, worlds.slice(1, 15));
    const said = range(4).map((me) => {
      const [a, b] = sample(rng, range(4).filter((i) => i !== me), 2);
      const [x, y] = [names[a], names[b]];
      const forms: [string, (s: number[]) => boolean][] = [
        [`${x} is a liar.`, (s) => !s[a]],
        [`${x} tells the truth.`, (s) => !!s[a]],
        [`${x} and ${y} are of the same type.`, (s) => s[a] === s[b]],
        [`${x} and ${y} are of different types.`, (s) => s[a] !== s[b]],
        [`At least one of ${x} and ${y} is a liar.`, (s) => !s[a] || !s[b]],
        [`${x} and ${y} both tell the truth.`, (s) => !!s[a] && !!s[b]],
      ];
      // A truth teller says something true, a liar something false.
      const [words, claim] = pick(rng, forms.filter(([, f]) => f(h) === !!h[me]));
      return { text: `${names[me]} says: "${words}"`, ok: (s: number[]) => claim(s) === !!s[me], words };
    });
    const sols = solve(worlds, said);
    if (sols.length !== 1) continue;
    const right = write(h);
    const near = shuffle(rng, worlds).sort((p, q) => said.filter((c) => c.ok(q)).length - said.filter((c) => c.ok(p)).length);
    const opt = textOpts(rng, right, near.map(write));
    const tellers = list(names.filter((_, i) => h[i]));
    const fakes = list(names.filter((_, i) => !h[i]));
    const proof = said.map((c, i) => `${names[i]} (${h[i] ? "truthful" : "liar"}): "${c.words}" is ${h[i] ? "true" : "false"}, as it must be.`);
    return {
      prompt: `Each of ${list(names)} either always tells the truth or always lies.\n${numbered(said)}\nWho tells the truth?`,
      ...opt,
      solution: `Rule: a truth teller's sentence is true and a liar's sentence is false.\nTry one person as truthful, follow the sentences, and drop the try as soon as two sentences clash. One set is left: truth ${tellers}; lying ${fakes}.\nCheck it:\n${proof.join("\n")}\nAnswer: ${right}`,
      shortcut: "Assume one person is truthful and follow the chain. A clash means the assumption was wrong.",
      check: write(sols[0]) === opt.options[opt.answer],
    };
  }
}

/* ---------------------------------------------------------------- Which clue is not needed */

function spareClue(rng: Rng): PracticeQuestion {
  const theme = floors(5);
  const all = space(5, 5);
  for (;;) {
    const items = people(rng, 5);
    const h = pick(rng, all);
    const built: Built = { theme, items, extras: [], n: 5, h };
    const candidates = pool(built, ["after", "imm", "gap", "between", "group", "not"]);
    const base = choose(rng, all, candidates);
    if (!base || base.length < 3 || base.length > 4) continue;
    const unique = (cs: Clue[]) => count(meet(all, cs)) === 1;
    const spare = shuffle(rng, candidates).find((c) => !base.some((b) => b.text === c.text) && base.every((b) => !inside(bits(all, b), bits(all, c)) && !unique([...base.filter((x) => x !== b), c])));
    if (!spare) continue;
    const at = ri(rng, 0, base.length);
    const clues = [...base.slice(0, at), spare, ...base.slice(at)];
    const names = clues.map((_, i) => `Clue (${i + 1})`);
    const removable = clues.map((_, i) => i).filter((i) => unique(clues.filter((__, j) => j !== i)));
    if (removable.length !== 1) continue;
    const order = range(5).map((k) => items[h.indexOf(k)]);
    return {
      prompt: `${theme.intro(items, [])}\n${numbered(clues)}\nWhich one clue can be removed while the other clues still fix every floor?`,
      ...fixedOpts(names, names[at]),
      solution: `Floor 1 to 5: ${order.join(", ")}.\nWithout clue (${at + 1}), the other clues still allow only this arrangement.\nDropping any other clue lets two or more arrangements fit.\nAnswer: ${names[at]}`,
      shortcut: "Remove one clue at a time and look for a second arrangement. A clue is needed if you can find one.",
      check: removable[0] === at && solve(all, clues).length === 1,
    };
  }
}

/* ---------------------------------------------------------------- The bank */

const on = (rng: Rng, make: (rng: Rng) => Setup) => puzzle(rng, make);

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "pets",
    level: 1,
    skill: "Three people, three pets",
    make: (rng) =>
      on(rng, () => {
        const items = people(rng, 3);
        const set = petSet(sample(rng, ["cat", "dog", "parrot", "rabbit", "fish", "turtle"], 3));
        return { theme: grid((i, e) => `${list(i)} each have one different pet out of ${list(e[0].map((v) => `a ${v}`))}.`), items, extras: [set], kinds: ["hasNot"], ask: fullList };
      }),
  },
  {
    id: "race",
    level: 1,
    skill: "Order in a race",
    make: (rng) =>
      on(rng, () => ({ theme: race, items: people(rng, 4), kinds: ["after", "imm", "not", "gap"], ask: whoAt((k) => `Who finished ${PLACE[k]}?`, (r) => ri(r, 0, 3)) })),
  },
  {
    id: "colours",
    level: 1,
    skill: "Who likes which colour",
    make: (rng) =>
      on(rng, () => {
        const set = colourSet(sample(rng, COLOURS, 4));
        return {
          theme: grid((i, e) => `${list(i)} each like a different colour out of ${list(e[0])}.`),
          items: people(rng, 4),
          extras: [set],
          kinds: ["has", "hasNot", "hasNot", "hasNot"],
          ask: whoHas(0, (v) => `Who likes ${v}?`),
        };
      }),
  },
  {
    id: "tasks",
    level: 1,
    skill: "Four days, four tasks",
    make: (rng) =>
      on(rng, () => ({
        theme: week(4, 4, "task"),
        items: sample(rng, TASKS, 4),
        kinds: ["after", "imm", "not"],
        ask: whereIs((x) => `On which day is ${x}?`, (k) => DAYS[k]),
      })),
  },
  {
    id: "stack-four",
    level: 1,
    skill: "Stack of four boxes",
    make: (rng) =>
      on(rng, () => ({
        theme: stack(4),
        items: boxes(rng, 4),
        kinds: ["after", "imm", "not"],
        ask: whoAt((k) => `Which box is ${["at the bottom", "2nd from the bottom", "3rd from the bottom", "at the top"][k]}?`, (r) => ri(r, 0, 3)),
      })),
  },
  { id: "one-true", level: 1, skill: "One true label out of three", make: oneTrue },

  /* -------------------------------------------------------------- Medium */
  {
    id: "five-floors",
    level: 2,
    skill: "Five floors",
    make: (rng) =>
      on(rng, () => ({ theme: floors(5), items: people(rng, 5), kinds: ["after", "imm", "gap", "group", "not"], ask: whoAt((k) => `Who lives on floor ${k + 1}?`, (r) => ri(r, 0, 4)) })),
  },
  {
    id: "five-days",
    level: 2,
    skill: "Five-day schedule",
    make: (rng) =>
      on(rng, () => ({
        theme: week(5, 5, "lecture"),
        items: sample(rng, SUBJECTS, 5),
        kinds: ["after", "imm", "gap", "apart", "not"],
        ask: whereIs((x) => `On which day is ${x}?`, (k) => DAYS[k]),
      })),
  },
  {
    id: "two-facts",
    level: 2,
    skill: "Four people, city and job",
    make: (rng) =>
      on(rng, () => {
        const cities = citySet(sample(rng, CITIES, 4));
        const jobs = jobSet(sample(rng, JOBS, 4));
        return {
          theme: grid((i, e) => `${list(i)} come from ${list(e[0])}, one from each. Their jobs are ${list(e[1])}, one each.`),
          items: people(rng, 4),
          extras: [cities, jobs],
          deep: true,
          kinds: ["has", "hasNot", "link"],
          ask: whoHas(1, (v) => `Who is the ${v}?`),
        };
      }),
  },
  {
    id: "box-between",
    level: 2,
    skill: "Boxes with between clues",
    make: (rng) =>
      on(rng, () => ({
        theme: stack(5),
        items: boxes(rng, 5),
        kinds: ["between", "gap", "imm", "after"],
        ask: (r, p) => {
          const [a, b] = sample(r, range(5), 2);
          return {
            q: `How many boxes are between ${p.items[a]} and ${p.items[b]}?`,
            answer: (s) => String(Math.abs(s[a] - s[b]) - 1),
            wrong: ["0", "1", "2", "3"],
          };
        },
      })),
  },
  {
    id: "exam-slots",
    level: 2,
    skill: "Exam time slots",
    make: (rng) =>
      on(rng, () => ({
        theme: slotsTheme,
        items: sample(rng, SUBJECTS, 5),
        kinds: ["imm", "gap", "after", "not", "apart"],
        ask: whoAt((k) => `Which exam is at ${TIMES[k]}?`, (r) => ri(r, 0, 4)),
      })),
  },
  {
    id: "just-after",
    level: 2,
    skill: "Who came just after whom",
    make: (rng) =>
      on(rng, () => ({
        theme: arrival(5),
        items: people(rng, 5),
        kinds: ["imm", "gap", "after", "between", "not"],
        ask: (r, p) => {
          // Someone who did not come last.
          const a = pick(r, range(5).filter((i) => p.h[i] < 4));
          return {
            q: `Who came just after ${p.items[a]}?`,
            answer: (s) => (s[a] === 4 ? "Nobody" : p.items[s.indexOf(s[a] + 1)]),
            wrong: p.items.filter((_, i) => i !== a),
          };
        },
      })),
  },
  {
    id: "week-gap",
    level: 2,
    skill: "Seven-day week with free days",
    make: (rng) =>
      on(rng, () => ({
        theme: week(5, 7, "lecture"),
        items: sample(rng, SUBJECTS, 5),
        kinds: ["at", "imm", "gap", "after", "imm", "gap"],
        ask: whereIs((x) => `On which day is ${x}?`, (k) => DAYS[k]),
      })),
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "floor-city",
    level: 3,
    skill: "Floors and cities with a vacant floor",
    make: (rng) =>
      on(rng, () => ({
        theme: vacantFloor,
        items: people(rng, 4),
        extras: [citySet(sample(rng, CITIES, 4))],
        kinds: ["linkPos", "has", "hasNot", "imm", "gap", "after", "group"],
        ask: (r, p) => {
          const at = (s: number[]) => range(4).findIndex((i) => s[i] === k);
          const empty = [0, 1, 2, 3, 4].find((f) => !p.h.slice(0, 4).includes(f)) ?? 0;
          const k = pick(r, range(5).filter((f) => f !== empty));
          if (r() < 0.4)
            return { q: "Which floor is vacant?", answer: (s) => `Floor ${[0, 1, 2, 3, 4].find((f) => !s.slice(0, 4).includes(f))! + 1}`, wrong: range(5).map((f) => `Floor ${f + 1}`) };
          return {
            q: `Which city is the person on floor ${k + 1} from?`,
            answer: (s) => (at(s) < 0 ? "Nobody lives there" : p.extras[0].values[s[4 + at(s)]]),
            wrong: p.extras[0].values,
          };
        },
      })),
  },
  {
    id: "six-floors",
    level: 3,
    skill: "Six floors",
    make: (rng) =>
      on(rng, () => ({
        theme: floors(6),
        items: people(rng, 6),
        kinds: ["gap", "between", "mirror", "group", "apart", "imm"],
        ask: whoAt((k) => `Who lives on floor ${k + 1}?`, (r) => ri(r, 0, 5)),
      })),
  },
  { id: "team", level: 3, skill: "Choosing a team with rules", make: team },
  { id: "liars", level: 3, skill: "Truth tellers and liars", make: liars },
  {
    id: "weights",
    level: 3,
    skill: "Heaviest to lightest",
    make: (rng) =>
      on(rng, () => ({
        theme: weights,
        items: sample(rng, ["the mango", "the apple", "the guava", "the papaya", "the melon", "the pear", "the coconut"], 5),
        kinds: ["between", "gap", "apart", "after", "imm"],
        ask: (r, p) => {
          const k = pick(r, [1, 2, 3]);
          return { q: `Which is the ${["", "4th", "3rd", "2nd"][k]} heaviest?`, answer: itemAt(p, k), wrong: p.items.map(cap) };
        },
      })),
  },
  {
    id: "months",
    level: 3,
    skill: "Months of 30 and 31 days",
    make: (rng) =>
      on(rng, () => ({
        theme: months,
        items: people(rng, 6),
        kinds: ["group", "imm", "gap", "after", "between", "apart"],
        ask: whoAt((k) => `Who takes leave in ${MONTHS[k]}?`, (r) => ri(r, 0, 5)),
      })),
  },
  {
    id: "grid-indirect",
    level: 3,
    skill: "People, jobs and cities grid",
    make: (rng) =>
      on(rng, () => {
        const cities = citySet(sample(rng, CITIES, 4));
        const jobs = jobSet(sample(rng, JOBS, 4));
        return {
          theme: grid((i, e) => `${list(i)} come from ${list(e[0])}, one from each. Their jobs are ${list(e[1])}, one each.`),
          items: people(rng, 4),
          extras: [cities, jobs],
          kinds: ["pair", "hasNot", "link", "linkNot"],
          size: [5, 7],
          deep: true,
          ask: (r, p) => {
            const a = ri(r, 0, 3);
            const write = (s: number[]) => `${cap(p.extras[1].values[s[8 + a]])} from ${p.extras[0].values[s[4 + a]]}`;
            const wrong = p.extras[1].values.flatMap((j) => p.extras[0].values.map((c) => `${cap(j)} from ${c}`));
            return { q: `What is ${p.items[a]}'s job, and which city is ${p.items[a]} from?`, answer: write, wrong };
          },
        };
      }),
  },
  { id: "spare-clue", level: 3, skill: "Which clue is not needed", make: spareClue },
];

/** Seconds to aim for at Easy, Medium and Hard. */
export const targets: [number, number, number] = [60, 100, 160];

export function LevelPractice() {
  return <LevelDrill id="reasoning/logic-puzzles" bank={bank} targets={targets} />;
}
