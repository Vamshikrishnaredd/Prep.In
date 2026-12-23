"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { pick, ri, sample, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

/* -------------------------------------------------------------- Families as data */

type G = "m" | "f";
type Fam = { g: G[]; par: number[][]; sp: (number | undefined)[] };
type Word = "father" | "mother" | "son" | "daughter" | "brother" | "sister" | "husband" | "wife";
type Link = "parent" | "child" | "sib" | "spouse";
/** "a is the <link> of b". `g` is the gender the word gives to a. */
type Clue = { a: number; b: number; r: Link; g: G; only?: boolean };

const INFO: Record<Word, [Link, G]> = {
  father: ["parent", "m"], mother: ["parent", "f"], son: ["child", "m"], daughter: ["child", "f"],
  brother: ["sib", "m"], sister: ["sib", "f"], husband: ["spouse", "m"], wife: ["spouse", "f"],
};
const PARENT: Word[] = ["father", "mother"];
const CHILD: Word[] = ["son", "daughter"];
const SIB: Word[] = ["brother", "sister"];
const SPOUSE: Word[] = ["husband", "wife"];
const ALL: Word[] = [...PARENT, ...CHILD, ...SIB, ...SPOUSE];

const newFam = (): Fam => ({ g: [], par: [], sp: [] });
const other = (g: G): G => (g === "m" ? "f" : "m");
function add(f: Fam, g: G, par: number[] = []): number {
  f.g.push(g);
  f.par.push(par);
  return f.g.length - 1;
}
function marry(f: Fam, a: number, b: number) {
  f.sp[a] = b;
  f.sp[b] = a;
}
function parentsOf(f: Fam, x: number): number[] {
  if (!f.par[x].length) {
    const a = add(f, "m");
    const b = add(f, "f");
    marry(f, a, b);
    f.par[x] = [a, b];
  }
  return f.par[x];
}
/** The person who is the `word` of x, added to the family if needed. −1 if that is impossible. */
function walk(f: Fam, x: number, word: Word, only = false): number {
  const [link, g] = INFO[word];
  if (link === "parent") return parentsOf(f, x).find((p) => f.g[p] === g)!;
  if (link === "sib") {
    const par = parentsOf(f, x);
    return add(f, g, par.slice());
  }
  if (link === "spouse") {
    if (f.g[x] === g) return -1;
    if (f.sp[x] !== undefined) return f.sp[x]!;
    const s = add(f, g);
    marry(f, x, s);
    return s;
  }
  if (only) {
    const have = f.g.findIndex((gg, i) => gg === g && f.par[i].includes(x));
    if (have >= 0) return have;
  }
  if (f.sp[x] === undefined) marry(f, x, add(f, other(f.g[x])));
  return add(f, g, [x, f.sp[x]!]);
}

/** The one shared function: what x is to y. */
function rel(f: Fam, x: number, y: number): string | null {
  if (x === y) return "same person";
  const w = (m: string, fm: string) => (f.g[x] === "m" ? m : fm);
  const par = (a: number) => f.par[a];
  const sib = (a: number, b: number) => a !== b && par(a).some((p) => par(b).includes(p));
  const sx = f.sp[x];
  const sy = f.sp[y];
  if (sy === x) return w("husband", "wife");
  if (par(y).includes(x)) return w("father", "mother");
  if (par(x).includes(y)) return w("son", "daughter");
  if (sib(x, y)) return w("brother", "sister");
  if (par(y).some((p) => par(p).includes(x))) return w("grandfather", "grandmother");
  if (par(x).some((p) => par(p).includes(y))) return w("grandson", "granddaughter");
  const uncleOf = (u: number, c: number) => par(c).some((p) => sib(u, p) || (f.sp[u] !== undefined && sib(f.sp[u]!, p)));
  if (uncleOf(x, y)) return w("uncle", "aunt");
  if (uncleOf(y, x)) return w("nephew", "niece");
  if (par(x).some((p) => par(y).some((q) => sib(p, q)))) return "cousin";
  if (sy !== undefined && par(sy).includes(x)) return w("father-in-law", "mother-in-law");
  if (sx !== undefined && par(sx).includes(y)) return w("son-in-law", "daughter-in-law");
  if ((sy !== undefined && sib(x, sy)) || (sx !== undefined && sib(sx, y))) return w("brother-in-law", "sister-in-law");
  return null;
}

/** The clue "a is the ... of b", written from the data. */
function clue(f: Fam, a: number, b: number): Clue {
  const word = rel(f, a, b) as Word;
  return { a, b, r: INFO[word][0], g: f.g[a] };
}
const wordOf = (r: Link, g: G): Word => ALL.find((w) => INFO[w][0] === r && INFO[w][1] === g)!;

/* ------------------------------------------- Every family that fits the clues */

/** All ways of saying which of the n mentioned people are really the same person. */
function partitions(n: number): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < n; i++) out = out.flatMap((p) => Array.from({ length: new Set(p).size + 1 }, (_, k) => [...p, k]));
  return out;
}

/** Turns clues (and one choice of genders) into a family, or null if they cannot all be true. */
function build(n: number, clues: Clue[], g: G[]): Fam | null {
  const group = Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])));
  const spouse: (number | undefined)[] = [];
  const wed = (a: number, b: number) => {
    if (a === b || g[a] === g[b] || (spouse[a] ?? b) !== b || (spouse[b] ?? a) !== a) return false;
    spouse[a] = b;
    spouse[b] = a;
    return true;
  };
  const kids: [number, number][] = []; // [child, parent]
  for (const c of clues) {
    if (c.a === c.b) return null;
    if (c.r === "spouse" && !wed(c.a, c.b)) return null;
    if (c.r === "sib") group[find(c.a)] = find(c.b);
    if (c.r === "child") kids.push([c.a, c.b]);
    if (c.r === "parent") kids.push([c.b, c.a]);
  }
  const parents = new Map<number, Set<number>>();
  for (let again = true; again; ) {
    again = false;
    parents.clear();
    for (const [c, p] of kids) {
      const set = parents.get(find(c)) ?? new Set<number>();
      set.add(p);
      if (spouse[p] !== undefined) set.add(spouse[p]!);
      parents.set(find(c), set);
    }
    for (const [r1, s1] of parents)
      for (const [r2, s2] of parents)
        if (find(r1) !== find(r2) && [...s1].some((p) => s2.has(p))) {
          group[find(r1)] = find(r2);
          again = true;
        }
    for (const set of parents.values()) {
      if (set.size > 2) return null;
      const [a, b] = [...set];
      if (set.size === 2 && spouse[a] !== b) {
        if (!wed(a, b)) return null;
        again = true;
      }
    }
  }
  const fam: Fam = { g: g.slice(), par: [], sp: spouse };
  const phantom = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    const set = parents.get(r);
    if (set) fam.par[i] = [...set];
    else {
      if (!phantom.has(r)) phantom.set(r, n + phantom.size);
      fam.par[i] = [phantom.get(r)!];
    }
  }
  for (let i = 0; i < n; i++) {
    if (spouse[i] !== undefined && find(spouse[i]!) === find(i)) return null;
    // Nobody can be their own ancestor.
    let up = fam.par[i].filter((p) => p < n);
    for (let d = 0; d < n && up.length; d++) {
      if (up.includes(i)) return null;
      up = up.flatMap((p) => fam.par[p].filter((q) => q < n));
    }
  }
  for (const c of clues) {
    if (!c.only) continue;
    if (fam.g.some((gg, i) => i < n && i !== c.a && gg === c.g && fam.par[i].includes(c.b))) return null;
  }
  for (let i = n; i < n + phantom.size; i++) {
    fam.g[i] = "m";
    fam.par[i] = [];
  }
  return fam;
}

/**
 * Tries every family that fits: unstated genders both ways, and (for "my mother's son" talk) every way two mentions
 * can be one person. Returns each different thing that `ask` gives. `stated` are genders said outside the clues.
 */
function fits(n: number, clues: Clue[], ask: (f: Fam, at: number[]) => string, stated: [number, G][] = [], merge = false): Set<string> {
  const found = new Set<string>();
  for (const map of merge ? partitions(n) : [Array.from({ length: n }, (_, i) => i)]) {
    const size = new Set(map).size;
    const given: (G | undefined)[] = [];
    let clash = false;
    for (const [i, g] of [...stated, ...clues.map((c) => [c.a, c.g] as [number, G])]) {
      if (given[map[i]] && given[map[i]] !== g) clash = true;
      given[map[i]] = g;
    }
    if (clash) continue;
    const free = Array.from({ length: size }, (_, i) => i).filter((i) => !given[i]);
    const mapped = clues.map((c) => ({ ...c, a: map[c.a], b: map[c.b] }));
    for (let bits = 0; bits < 1 << free.length; bits++) {
      const g = Array.from({ length: size }, (_, i): G => given[i] ?? (bits & (1 << free.indexOf(i)) ? "m" : "f"));
      const fam = build(size, mapped, g);
      if (fam) found.add(ask(fam, map));
    }
  }
  return found;
}
const relAsk = (x: number, y: number) => (f: Fam, at: number[]) => rel(f, at[x], at[y]) ?? "none";
const only = (s: Set<string>, v: string) => s.size === 1 && s.has(v);

/* -------------------------------------------------------------- Wording */

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const SWAP: Record<string, string> = {
  father: "mother", son: "daughter", brother: "sister", husband: "wife", grandfather: "grandmother", grandson: "granddaughter", uncle: "aunt",
  nephew: "niece", "father-in-law": "mother-in-law", "son-in-law": "daughter-in-law", "brother-in-law": "sister-in-law",
};
const MALE = new Set(Object.keys(SWAP));
for (const [a, b] of Object.entries(SWAP)) SWAP[b] = a;
/** True if b is another relation word of the same gender as a. */
const alike = (a: string, b: string) => a !== b && b in SWAP && MALE.has(a) === MALE.has(b);
const LEVELS = [
  ["grandfather", "grandmother", "father", "mother", "uncle", "aunt"],
  ["father", "mother", "uncle", "aunt", "father-in-law", "mother-in-law", "grandfather", "grandmother"],
  ["brother", "sister", "cousin", "husband", "wife", "brother-in-law", "sister-in-law"],
  ["son", "daughter", "nephew", "niece", "son-in-law", "daughter-in-law"],
  ["grandson", "granddaughter", "son", "daughter", "nephew", "niece"],
];
function relOpts(rng: Rng, answer: string) {
  const near = LEVELS.filter((l) => l.includes(answer)).flat();
  const pool = shuffle(rng, near.length ? near : LEVELS[2]).filter((r) => r !== SWAP[answer]);
  // Without a second word of the right gender, the gender alone would give the answer away.
  const same = pool.find((r) => alike(answer, r));
  const wrong = [SWAP[answer] ?? "brother", ...(same ? [same] : []), ...pool];
  return textOpts(rng, cap(answer), wrong.map(cap));
}

const letters = (rng: Rng, n: number) => sample(rng, ["A", "B", "C", "D", "E", "K", "M", "N", "P", "Q", "R", "S", "T", "V"], n);
const say = (names: string[], c: Clue) => `${names[c.a]} is the ${wordOf(c.r, c.g)} of ${names[c.b]}.`;
const anyG = (rng: Rng): G => pick(rng, ["m", "f"] as const);

/**
 * Statements "A is the w1 of B, B is the w2 of C, ...", built from the last person backwards.
 * people[0] is A. Returns null if the words cannot fit together.
 */
function chain(rng: Rng, words: Word[]): { f: Fam; ids: number[]; clues: Clue[] } | null {
  const f = newFam();
  const ids = [add(f, anyG(rng))];
  for (let i = words.length - 1; i >= 0; i--) {
    const next = walk(f, ids[0], words[i]);
    if (next < 0 || ids.includes(next)) return null;
    ids.unshift(next);
  }
  return { f, ids, clues: words.map((_, i) => ({ ...clue(f, ids[i], ids[i + 1]), a: i, b: i + 1 })) };
}

/** "So far" lines: what each person is to the last one, working backwards. */
function steps(f: Fam, ids: number[], names: string[], clues: Clue[]): string {
  const last = ids.length - 1;
  const lines = [`${say(names, clues[last - 1])}`];
  for (let i = last - 2; i >= 0; i--)
    lines.push(`${say(names, clues[i]).slice(0, -1)}, so ${names[i]} is the ${rel(f, ids[i], ids[last])} of ${names[last]}.`);
  return lines.join("\n");
}

/** A plain statements question about how the first person is related to the last. */
function statements(rng: Rng, sets: Word[][][], shortcut: string) {
  for (;;) {
    const words = pick(rng, sets).map((w) => pick(rng, w));
    const c = chain(rng, words);
    if (!c) continue;
    const ans = rel(c.f, c.ids[0], c.ids[words.length]);
    if (!ans) continue;
    const names = letters(rng, words.length + 1);
    const found = fits(names.length, c.clues, relAsk(0, words.length));
    if (found.size !== 1) continue;
    return {
      prompt: `${c.clues.map((k) => say(names, k)).join(" ")} How is ${names[0]} related to ${names[words.length]}?`,
      ...relOpts(rng, ans),
      solution: `${steps(c.f, c.ids, names, c.clues)}\nAnswer: ${cap(ans)}.`,
      shortcut,
      check: only(found, ans),
    };
  }
}

/* ------------------------------------------------------- Pointing at a photo */

/** "my mother's only daughter" is [mother, daughter*]; a * marks "only". */
type Step = Word | `${"son" | "daughter"}*`;
const bare = (s: Step) => s.replace("*", "") as Word;
const phrase = (chainOf: Step[]) => "my " + chainOf.map((s) => (s.endsWith("*") ? "only " : "") + bare(s)).join("'s ");

type Said = { chain: Step[]; lead?: Word };
/**
 * Data and clues for one or two statements by the same speaker. Person 0 is the speaker; each statement adds its chain
 * and, when there is a `lead` ("His mother is ..."), the person in the photo.
 */
function photo(rng: Rng, speaker: G, said: Said[], boy: G[]) {
  const f = newFam();
  const me = add(f, speaker);
  const at = [me];
  const clues: Clue[] = [];
  const targets: number[] = [];
  const paths: number[][] = [];
  for (let s = 0; s < said.length; s++) {
    let prev = me;
    let prevIndex = 0;
    const path: number[] = [];
    for (const step of said[s].chain) {
      const next = walk(f, prev, bare(step), step.endsWith("*"));
      if (next < 0) return null;
      at.push(next);
      path.push(at.length - 1);
      clues.push({ a: at.length - 1, b: prevIndex, r: INFO[bare(step)][0], g: INFO[bare(step)][1], only: step.endsWith("*") });
      prev = next;
      prevIndex = at.length - 1;
    }
    const lead = said[s].lead;
    if (lead) {
      // The person in the photo is someone whose `lead` is the end of the chain.
      const [link] = INFO[lead];
      const back: Word = link === "parent" ? (boy[s] === "m" ? "son" : "daughter") : link === "child" ? (boy[s] === "m" ? "father" : "mother") : link === "sib" ? (boy[s] === "m" ? "brother" : "sister") : boy[s] === "m" ? "husband" : "wife";
      const t = walk(f, prev, back);
      if (t < 0 || f.g[t] !== boy[s]) return null;
      at.push(t);
      clues.push({ a: prevIndex, b: at.length - 1, r: link, g: f.g[prev] });
      if (INFO[lead][1] !== f.g[prev]) return null;
    }
    targets.push(at.length - 1);
    paths.push(path);
  }
  return { f, at, clues, targets, paths };
}

const who = (speaker: G) => (speaker === "m" ? "a man" : "a woman");
const HeShe = (g: G) => (g === "m" ? "He" : "She");
const HisHer = (g: G) => (g === "m" ? "His" : "Her");

function walkLines(p: NonNullable<ReturnType<typeof photo>>, i: number, chainOf: Step[]): string {
  const me = p.at[0];
  return p.paths[i]
    .map((k, j) => {
      const r = p.at[k] === me ? "the speaker" : `the speaker's ${rel(p.f, p.at[k], me)}`;
      return `"${phrase(chainOf.slice(0, j + 1))}" is ${r}`;
    })
    .join(", ")
    .concat(".");
}

/** One photo statement, chosen from a list. The speaker's gender is picked from those that give one clear answer. */
function onePhoto(rng: Rng, list: Said[]) {
  for (;;) {
    const s = pick(rng, list);
    const speaker = anyG(rng);
    const boy = anyG(rng);
    const p = photo(rng, speaker, [s], [boy]);
    if (!p) continue;
    const t = p.targets[0];
    const tg = p.f.g[p.at[t]];
    const ans = rel(p.f, p.at[t], p.at[0]);
    if (!ans || ans === "same person") continue;
    // The sentence "He is ..." or "His mother is ..." tells us the gender of the person in the photo.
    const stated: [number, G][] = [[0, speaker], [t, tg]];
    const found = fits(p.at.length, p.clues, relAsk(t, 0), stated, true);
    if (found.size !== 1) continue;
    const subject = s.lead ? `${HisHer(tg)} ${s.lead}` : HeShe(tg);
    const person = tg === "m" ? "man" : "woman";
    return {
      prompt: `Pointing to a ${person} in a photograph, ${who(speaker)} says, "${subject} is ${phrase(s.chain)}." How is the ${person} in the photograph related to the speaker?`,
      ...relOpts(rng, ans),
      solution: `The speaker is ${who(speaker)}. ${walkLines(p, 0, s.chain)}\n${s.lead ? `That person is the ${s.lead} of the ${person} in the photo.` : `That is the ${person} in the photo.`}\nSo the ${person} in the photo is the speaker's ${ans}.\nAnswer: ${cap(ans)}.`,
      shortcut: s.chain.some((x) => x.endsWith("*"))
        ? `"Only" fixes one person. Check whether that person is the speaker, using the speaker's gender.`
        : `Start at "my" and move one word at a time, naming the person you reach after each word.`,
      check: only(found, ans),
    };
  }
}

const cross = (a: Word[], b: Word[]): Said[] => a.flatMap((x) => b.map((y) => ({ chain: [x, y] as Step[] })));

/* ------------------------------------------------------------ Coded relations */

const SYMS = ["+", "−", "×", "÷"];
/** Four signs, one from each family of words, so that uncles, in-laws and grandparents can all be written. */
function code(rng: Rng): Word[] {
  return shuffle(rng, [pick(rng, PARENT), pick(rng, SIB), pick(rng, SPOUSE), pick(rng, [...PARENT, ...CHILD, ...SIB])]).filter((w, i, a) => a.indexOf(w) === i);
}
const legend = (names: [string, string], words: Word[]) =>
  words.map((w, i) => `${names[0]} ${SYMS[i]} ${names[1]} means ${names[0]} is the ${w} of ${names[1]}.`).join("\n");
const expr = (names: string[], words: Word[], used: Word[]) => names.map((n, i) => (i ? ` ${SYMS[words.indexOf(used[i - 1])]} ${n}` : n)).join("");
const exprClues = (used: Word[]): Clue[] => used.map((w, i) => ({ a: i, b: i + 1, r: INFO[w][0], g: INFO[w][1] }));

function coded(rng: Rng, length: number) {
  for (;;) {
    const words = code(rng);
    if (words.length < 4) continue;
    const used = Array.from({ length }, () => pick(rng, words));
    const c = chain(rng, used);
    if (!c) continue;
    const ans = rel(c.f, c.ids[0], c.ids[length]);
    if (!ans) continue;
    // Skip chains where a shorter part already gives the answer, or where the answer is just one of the signs.
    if (ALL.includes(ans as Word) && rng() < 0.7) continue;
    const found = fits(length + 1, c.clues, relAsk(0, length));
    if (found.size !== 1) continue;
    const names = letters(rng, length + 1);
    return {
      prompt: `${legend(["X", "Y"], words)}\nIn ${expr(names, words, used)}, how is ${names[0]} related to ${names[length]}?`,
      ...relOpts(rng, ans),
      solution: `Decode from the right.\n${steps(c.f, c.ids, names, c.clues)}\nAnswer: ${cap(ans)}.`,
      shortcut: `Turn each sign into a sentence first. A sign gives the gender of the LEFT letter; only a husband or wife sign also fixes the RIGHT one.`,
      check: only(found, ans),
    };
  }
}

/* --------------------------------------------------------- A whole household */

/**
 * Grandparents, their two children, the son's wife, the son's child and sometimes the daughter's husband and child.
 * Every person's gender is told by a clue or forced by a marriage.
 */
function household(rng: Rng, size: 5 | 6 | 7) {
  const f = newFam();
  const gf = add(f, "m");
  const gm = add(f, "f");
  marry(f, gf, gm);
  const one = add(f, "m", [gf, gm]);
  const two = add(f, anyG(rng), [gf, gm]);
  const wife = walk(f, one, "wife");
  const kid = walk(f, one, pick(rng, CHILD));
  const ids = [gf, gm, one, two, wife, kid];
  const links: [number, number][] = [
    rng() < 0.5 ? [gf, gm] : [gm, gf],
    [one, pick(rng, [gf, gm])],
    [two, one],
    [wife, one],
    [kid, pick(rng, [one, wife])],
  ];
  if (size === 5) {
    ids.splice(1, 1);
    links[0] = [one, gf];
    links.splice(1, 1);
  }
  if (size === 7 || (size === 6 && rng() < 0.4)) {
    const mate = walk(f, two, f.g[two] === "m" ? "wife" : "husband");
    ids.push(mate);
    links.push([mate, two]);
    if (size === 6) {
      ids.splice(ids.indexOf(wife), 1);
      links.splice(3, 1);
      links[3] = [kid, one];
    }
  }
  const names = letters(rng, ids.length);
  const clues = links.map(([a, b]) => ({ ...clue(f, a, b), a: ids.indexOf(a), b: ids.indexOf(b) }));
  const story = shuffle(rng, clues).map((c) => say(names, c)).join(" ");
  return { f, ids, names, clues, story };
}

/** A two-person relation in a household, leaving out the ones a clue states directly. */
function householdPair(rng: Rng, size: 5 | 6 | 7, want?: string[]) {
  for (;;) {
    const h = household(rng, size);
    const [x, y] = sample(rng, h.ids.map((_, i) => i), 2);
    if (h.clues.some((c) => (c.a === x && c.b === y) || (c.a === y && c.b === x))) continue;
    const ans = rel(h.f, h.ids[x], h.ids[y]);
    if (!ans || (want && !want.includes(ans))) continue;
    const found = fits(h.ids.length, h.clues, relAsk(x, y));
    if (found.size !== 1) continue;
    return { ...h, x, y, ans, found };
  }
}

/** One line per generation, taken from the data. */
function tree(h: ReturnType<typeof household>): string {
  const { f, ids, names } = h;
  const n = (p: number) => `${names[ids.indexOf(p)]} (${f.g[p] === "m" ? "man" : "woman"})`;
  const couples = ids.filter((p) => f.sp[p] !== undefined && f.g[p] === "m" && ids.includes(f.sp[p]!)).map((p) => `${n(p)} and ${n(f.sp[p]!)}`);
  const children = ids
    .filter((p) => f.par[p].some((q) => ids.includes(q)))
    .map((p) => `${n(p)} is the child of ${f.par[p].filter((q) => ids.includes(q)).map((q) => names[ids.indexOf(q)]).join(" and ")}`);
  return `Married: ${couples.join("; ")}.\n${children.join("; ")}.`;
}

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "parent-sibling",
    level: 1,
    skill: "A parent's brother or sister",
    make: (rng) => statements(rng, [[SIB, PARENT]], "A parent's brother is an uncle and a parent's sister is an aunt."),
  },
  {
    id: "sibling-child",
    level: 1,
    skill: "A brother's or sister's child",
    make: (rng) => statements(rng, [[CHILD, SIB]], "A son of your brother or sister is a nephew, a daughter is a niece."),
  },
  {
    id: "grandparents",
    level: 1,
    skill: "Grandparents and grandchildren",
    make: (rng) => statements(rng, [[PARENT, PARENT], [CHILD, CHILD]], "Two steps up is a grandparent. Two steps down is a grandchild."),
  },
  {
    id: "married-links",
    level: 1,
    skill: "Husband and wife links",
    make: (rng) => statements(rng, [[PARENT, SPOUSE], [SIB, SPOUSE], [SPOUSE, CHILD], [SPOUSE, SIB]], "The parents, brothers and sisters of your husband or wife are your in-laws. So are the husbands and wives of your children, brothers and sisters."),
  },
  {
    id: "same-generation",
    level: 1,
    skill: "Brothers, sisters and their parents",
    make: (rng) => statements(rng, [[SIB, CHILD], [PARENT, SIB], [SIB, SIB]], "Brothers and sisters share the same parents. Use the first word to get the gender."),
  },
  {
    id: "photo-simple",
    level: 1,
    skill: "Pointing at a photo",
    make: (rng) => onePhoto(rng, [...cross(PARENT, SIB), ...cross(SIB, CHILD), ...cross(PARENT, PARENT), ...cross(CHILD, CHILD)]),
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "coded-three",
    level: 2,
    skill: "Coded relations",
    make: (rng) => coded(rng, 2),
  },
  {
    id: "photo-three",
    level: 2,
    skill: "Three-link photo question",
    make: (rng) =>
      onePhoto(
        rng,
        cross(PARENT, SIB).flatMap((s) => CHILD.map((c) => ({ chain: [...s.chain, c] }))).concat(cross(PARENT, PARENT).flatMap((s) => [...SIB, ...CHILD].map((c) => ({ chain: [...s.chain, c] })))),
      ),
  },
  {
    id: "only-child",
    level: 2,
    skill: "Only son or daughter",
    make: (rng) => {
      const tails: Step[][] = [];
      for (const only1 of ["son*", "daughter*"] as Step[])
        tails.push(["father", only1], ["mother", only1], ["father", "father", only1], ["mother", "mother", only1], ["father", "mother", only1]);
      return onePhoto(rng, tails.flatMap((chainOf) => [...PARENT, ...CHILD].map((lead) => ({ chain: chainOf, lead }))));
    },
  },
  {
    id: "family-five",
    level: 2,
    skill: "Family of five",
    make: (rng) => {
      const h = householdPair(rng, 5);
      return {
        prompt: `Five people are in a family. ${h.story} How is ${h.names[h.x]} related to ${h.names[h.y]}?`,
        ...relOpts(rng, h.ans),
        solution: `${tree(h)}\nSo ${h.names[h.x]} is the ${h.ans} of ${h.names[h.y]}.\nAnswer: ${cap(h.ans)}.`,
        shortcut: "Draw the married couple first, then hang the children under them.",
        check: only(h.found, h.ans),
      };
    },
  },
  {
    id: "find-person",
    level: 2,
    skill: "Who holds a relation",
    make: (rng) => {
      for (;;) {
        const h = household(rng, 6);
        const y = ri(rng, 0, h.ids.length - 1);
        const roles = h.ids.map((p, i) => (i === y ? null : rel(h.f, p, h.ids[y])));
        const good = roles.flatMap((r, x) => (r && roles.filter((q) => q === r).length === 1 && !h.clues.some((c) => (c.a === x && c.b === y) || (c.a === y && c.b === x)) ? [x] : []));
        if (!good.length) continue;
        const x = pick(rng, good);
        const ans = roles[x]!;
        // Try every member in turn: only one may hold the relation in every family that fits.
        const holders = h.ids.map((_, i) => i).filter((i) => i !== y && fits(h.ids.length, h.clues, relAsk(i, y)).has(ans));
        return {
          prompt: `A family has six members. ${h.story} Who is the ${ans} of ${h.names[y]}?`,
          ...textOpts(rng, h.names[x], shuffle(rng, h.names.filter((_, i) => i !== x && i !== y))),
          solution: `${tree(h)}\nThe ${ans} of ${h.names[y]} is ${h.names[x]}.\nAnswer: ${h.names[x]}`,
          shortcut: "Draw the whole family once, then look at it from the person named in the question.",
          check: holders.length === 1 && holders[0] === x,
        };
      }
    },
  },
  {
    id: "in-law-chain",
    level: 2,
    skill: "In-law relations",
    make: (rng) =>
      statements(rng, [[PARENT, SIB, SPOUSE], [SIB, SPOUSE, CHILD], [SPOUSE, CHILD, PARENT], [SIB, PARENT, SPOUSE], [SPOUSE, SIB, PARENT]], "Join the married couple first. An aunt's husband is an uncle and an uncle's wife is an aunt. A brother's or sister's husband or wife is an in-law."),
  },
  {
    id: "which-pair",
    level: 2,
    skill: "Spot the right pair",
    make: (rng) => {
      for (;;) {
        const h = household(rng, 6);
        const pairs: { x: number; y: number; r: string }[] = [];
        for (let x = 0; x < h.ids.length; x++)
          for (let y = x + 1; y < h.ids.length; y++) pairs.push({ x, y, r: rel(h.f, h.ids[x], h.ids[y]) ?? "none" });
        const kinds = [
          { ask: "Which of these pairs is a married couple?", has: (r: string) => r === "husband" || r === "wife" },
          { ask: "Which of these pairs is a grandparent and a grandchild?", has: (r: string) => r.startsWith("grand") },
          { ask: "In which of these pairs are the two brothers or sisters of each other?", has: (r: string) => r === "brother" || r === "sister" },
          { ask: "In which of these pairs is one person the uncle or aunt of the other?", has: (r: string) => ["uncle", "aunt", "nephew", "niece"].includes(r) },
        ];
        const kind = pick(rng, kinds);
        const stated = (p: { x: number; y: number }) => h.clues.some((c) => (c.a === p.x && c.b === p.y) || (c.a === p.y && c.b === p.x));
        const yes = pairs.filter((p) => kind.has(p.r) && !stated(p));
        const no = pairs.filter((p) => !kind.has(p.r));
        if (!yes.length) continue;
        const right = pick(rng, yes);
        const text = (p: { x: number; y: number }) => `${h.names[p.x]} and ${h.names[p.y]}`;
        const wrong = sample(rng, no, 3);
        // Every option is tried in every family that fits the statements.
        const truth = [right, ...wrong].map((p) => fits(h.ids.length, h.clues, (f, at) => String(kind.has(rel(f, at[p.x], at[p.y]) ?? "none"))));
        return {
          prompt: `A family has six members. ${h.story} ${kind.ask}`,
          ...textOpts(rng, text(right), wrong.map(text)),
          solution: `${tree(h)}\n${h.names[right.x]} is the ${right.r} of ${h.names[right.y]}.\nAnswer: ${text(right)}`,
          shortcut: "Draw the tree once and test each option on it.",
          check: truth.every((s, i) => only(s, String(i === 0))),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "coded-four",
    level: 3,
    skill: "Long coded chain",
    make: (rng) => coded(rng, 3),
  },
  {
    id: "which-expression",
    level: 3,
    skill: "Which code gives the relation",
    make: (rng) => {
      for (;;) {
        const words = code(rng);
        if (words.length < 4) continue;
        const target = pick(rng, ["uncle", "aunt", "grandfather", "grandmother", "nephew", "niece", "father-in-law", "mother-in-law", "brother-in-law", "sister-in-law", "son-in-law", "daughter-in-law"]);
        const [p, r, q] = letters(rng, 3);
        const all = words.flatMap((a) =>
          words.map((b) => {
            const used = [a, b];
            const found = fits(3, exprClues(used), relAsk(0, 2));
            return { used, found, text: expr([p, r, q], words, used) };
          }),
        );
        const good = all.filter((e) => only(e.found, target));
        const bad = all.filter((e) => e.found.size > 0 && !only(e.found, target));
        if (!good.length || bad.length < 5) continue;
        const right = pick(rng, good);
        const wrong = shuffle(rng, bad).sort((a, b) => Number(b.found.has(SWAP[target])) - Number(a.found.has(SWAP[target])));
        const c = chain(rng, right.used);
        if (!c || rel(c.f, c.ids[0], c.ids[2]) !== target) continue;
        return {
          prompt: `${legend(["X", "Y"], words)}\nWhich of these surely means that ${p} is the ${target} of ${q}?`,
          ...textOpts(rng, right.text, wrong.map((e) => e.text)),
          solution: `In ${right.text}: ${say([p, r, q], c.clues[0])}\n${say([p, r, q], c.clues[1])}\nSo ${p} is the ${target} of ${q}.\nAnswer: ${right.text}`,
          shortcut: `Check the gender first: the sign next to ${p} must make ${p} ${["uncle", "grandfather", "nephew", "father-in-law", "brother-in-law", "son-in-law"].includes(target) ? "male" : "female"}. Then check the generations.`,
          check: only(right.found, target) && wrong.slice(0, 3).every((e) => !only(e.found, target)),
        };
      }
    },
  },
  {
    id: "family-couples",
    level: 3,
    skill: "Family with two couples",
    make: (rng) => {
      const h = householdPair(rng, 7, ["uncle", "aunt", "nephew", "niece", "cousin", "brother-in-law", "sister-in-law", "son-in-law", "daughter-in-law", "grandson", "granddaughter"]);
      return {
        prompt: `Seven people are in a family. ${h.story} How is ${h.names[h.x]} related to ${h.names[h.y]}?`,
        ...relOpts(rng, h.ans),
        solution: `${tree(h)}\nSo ${h.names[h.x]} is the ${h.ans} of ${h.names[h.y]}.\nAnswer: ${cap(h.ans)}.`,
        shortcut: "Put each generation on its own line. Then count lines up or down.",
        check: only(h.found, h.ans),
      };
    },
  },
  {
    id: "count-members",
    level: 3,
    skill: "Counting men and women",
    make: (rng) => {
      const size = pick(rng, [6, 7] as const);
      const h = household(rng, size);
      const g = pick(rng, ["m", "f"] as const);
      const label = g === "m" ? "male" : "female";
      const count = (f: Fam, list: number[]) => String(list.filter((p) => f.g[p] === g).length);
      const ans = Number(count(h.f, h.ids));
      const found = fits(h.ids.length, h.clues, (f, at) => count(f, at));
      return {
        prompt: `A family has ${h.ids.length} members. ${h.story} How many ${label} members are in the family?`,
        ...textOpts(rng, String(ans), [ans + 1, ans - 1, h.ids.length - ans, ans + 2, ans - 2, ans + 3].filter((v) => v > 0).map(String).concat("Cannot be determined")),
        solution: `${tree(h)}\nThe ${label} members are ${h.names.filter((_, i) => h.f.g[h.ids[i]] === g).join(", ")}.\nAnswer: ${ans}`,
        shortcut: "In a married couple one is the husband and the other is the wife, so the word husband or wife fixes both genders.",
        check: only(found, String(ans)),
      };
    },
  },
  {
    id: "both-ways",
    level: 3,
    skill: "Relation in both directions",
    make: (rng) => {
      for (;;) {
        const h = householdPair(rng, pick(rng, [6, 7] as const), ["uncle", "aunt", "nephew", "niece", "grandfather", "grandmother", "grandson", "granddaughter", "father-in-law", "mother-in-law", "son-in-law", "daughter-in-law"]);
        const back = rel(h.f, h.ids[h.y], h.ids[h.x]);
        if (!back) continue;
        const found = fits(h.ids.length, h.clues, relAsk(h.y, h.x));
        const pair = (a: string, b: string) => `${cap(a)}, ${b}`;
        const [x, y] = [h.names[h.x], h.names[h.y]];
        return {
          prompt: `Read these facts about a family. ${h.story} What is ${x} to ${y}, and what is ${y} to ${x}? (Each option gives the two answers in that order.)`,
          ...textOpts(rng, pair(h.ans, back), [pair(back, h.ans), pair(h.ans, SWAP[back] ?? back), pair(SWAP[h.ans] ?? h.ans, back), pair(SWAP[h.ans] ?? h.ans, SWAP[back] ?? back), pair(h.ans, "cousin"), pair("cousin", "cousin")]),
          solution: `${tree(h)}\n${x} is the ${h.ans} of ${y}.\n${y} is the ${back} of ${x}.\nAnswer: ${pair(h.ans, back)}`,
          shortcut: "The second relation uses the gender of the other person. Check it separately.",
          check: only(h.found, h.ans) && only(found, back),
        };
      }
    },
  },
  {
    id: "cannot-say",
    level: 3,
    skill: "Cannot be determined traps",
    make: (rng) => {
      const unknown = rng() < 0.65;
      for (;;) {
        const words = Array.from({ length: pick(rng, [2, 3]) }, () => pick(rng, ALL));
        const c = chain(rng, words);
        if (!c) continue;
        const n = words.length;
        const truth = rel(c.f, c.ids[n], c.ids[0]);
        if (!truth) continue;
        const found = fits(n + 1, c.clues, relAsk(n, 0));
        if (found.has("none") || found.size > 1 !== unknown) continue;
        const names = letters(rng, n + 1);
        const [x, y] = [names[n], names[0]];
        const either = [...found].map((r) => cap(r));
        const ans = unknown ? "Cannot be determined" : cap(truth);
        const wrong = unknown ? shuffle(rng, either) : [cap(SWAP[truth] ?? "cousin"), "Cannot be determined"];
        // A gender that no word states can only be fixed by a marriage: the husband or wife of x.
        const mate = c.ids.indexOf(c.f.sp[c.ids[n]] ?? -1);
        const why =
          mate >= 0
            ? `${names[mate]} and ${x} are husband and wife, so ${x} is a ${c.f.g[c.ids[n]] === "m" ? "man" : "woman"}.`
            : `The answer is the same whether ${x} is a man or a woman.`;
        const extra = LEVELS.filter((l) => l.includes(truth)).flat().map(cap);
        return {
          prompt: `${c.clues.map((k) => say(names, k)).join(" ")} How is ${x} related to ${y}?`,
          ...textOpts(rng, ans, [...wrong, ...shuffle(rng, extra).sort((a, b) => Number(alike(truth, b.toLowerCase())) - Number(alike(truth, a.toLowerCase()))), "Cousin", "Uncle", "Brother"].filter((w) => w !== cap(truth) || unknown)),
          solution: unknown
            ? `No statement gives the gender of ${x}.\n${x} can be the ${[...found].join(" or the ")} of ${y}.\nAnswer: Cannot be determined`
            : `${steps(c.f, c.ids, names, c.clues)}\n${why}\nSo ${x} is the ${truth} of ${y}.\nAnswer: ${ans}`,
          shortcut: `A word such as "son" or "sister" gives the gender of the first person only. Check the last person before you answer.`,
          check: unknown ? found.size > 1 && found.has(truth) : only(found, truth),
        };
      }
    },
  },
  {
    id: "two-photos",
    level: 3,
    skill: "Two photo statements together",
    make: (rng) => {
      const list: Step[][] = [
        ["father", "brother"], ["mother", "sister"], ["father", "sister"], ["mother", "brother"], ["brother", "son"], ["sister", "daughter"],
        ["sister", "son"], ["brother", "daughter"], ["son", "son"], ["daughter", "daughter"], ["father", "father"], ["mother", "mother"],
        ["wife", "brother"], ["husband", "sister"], ["son", "wife"], ["daughter", "husband"],
      ];
      for (;;) {
        const speaker = anyG(rng);
        const [a, b] = sample(rng, list, 2);
        const p = photo(rng, speaker, [{ chain: a }, { chain: b }], []);
        if (!p) continue;
        const [t, u] = p.targets;
        const ans = rel(p.f, p.at[t], p.at[u]);
        if (!ans || ans === "same person") continue;
        const tg = p.f.g[p.at[t]];
        const ug = p.f.g[p.at[u]];
        const found = fits(p.at.length, p.clues, relAsk(t, u), [[0, speaker]], true);
        if (found.size !== 1) continue;
        return {
          prompt: `${cap(who(speaker))} shows two photographs. About the first one the speaker says, "${HeShe(tg)} is ${phrase(a)}." About the second one the speaker says, "${HeShe(ug)} is ${phrase(b)}." How is the person in the first photograph related to the person in the second?`,
          ...relOpts(rng, ans),
          solution: `First photo: the speaker's ${rel(p.f, p.at[t], p.at[0])}.\nSecond photo: the speaker's ${rel(p.f, p.at[u], p.at[0])}.\nPut both on one tree: the person in the first photo is the ${ans} of the person in the second.\nAnswer: ${cap(ans)}.`,
          shortcut: "Draw both people on one tree around the speaker, then read from the second person to the first.",
          check: only(found, ans),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/blood-relations" bank={bank} />;
}
