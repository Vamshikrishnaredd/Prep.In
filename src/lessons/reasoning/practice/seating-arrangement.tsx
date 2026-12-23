"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { fixedOpts, pick, ri, sample, shuffle, textOpts, type PracticeQuestion, type Rng, type Template } from "@/lib/practice";

/* ---------------------------------------------------------------- Engine
 * A "variable" is a person (or a city) that must be given a seat. Two variables of the same group never share a seat.
 * A clue is a test on the seats. The search tries every seating, cutting a branch as soon as a clue breaks.
 */

type Kind = "side" | "next" | "apart" | "gap" | "mid" | "opp" | "end" | "pos" | "clock" | "place" | "same";
type Clue = { kind: Kind; vars: number[]; k?: number; text: string; ok: (s: number[]) => boolean };
type Layout = {
  type: "row" | "ring" | "square" | "two";
  /** Number of seats. */
  n: number;
  /** The seat k places to the left (or right) of variable v, who sits on `seat`; −1 if there is none. */
  move: (v: number, seat: number, k: number, left: boolean) => number;
};
type Puzzle = { layout: Layout; names: string[]; group: number[]; dom: number[][] };

const mod = (x: number, n: number) => ((x % n) + n) % n;
const all = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A straight row. Seat 0 is the west end. `south` lists the people who face south. */
function row(n: number, south: number[] = []): Layout {
  return {
    type: "row",
    n,
    move: (v, seat, k, left) => {
      const t = seat + (left !== south.includes(v) ? -k : k);
      return t >= 0 && t < n ? t : -1;
    },
  };
}
/** A round table, seats numbered clockwise. `out` lists the people who face outward. */
function ring(n: number, out: number[] = []): Layout {
  return { type: "ring", n, move: (v, seat, k, left) => mod(seat + (left !== out.includes(v) ? k : -k), n) };
}
/** Square table: even seats are corners (facing the centre), odd seats are sides (facing outward). */
const square: Layout = { type: "square", n: 8, move: (_v, seat, k, left) => mod(seat + (left !== (seat % 2 === 1) ? k : -k), 8) };
/** Two rows of `w` seats. Seats 0..w−1 are Row 1 (facing south), the rest Row 2 (facing north), both west to east. */
function twoRows(w: number): Layout {
  return {
    type: "two",
    n: 2 * w,
    move: (_v, seat, k, left) => {
      const north = seat >= w;
      const col = (seat % w) + (north !== left ? k : -k);
      return col >= 0 && col < w ? col + (north ? w : 0) : -1;
    },
  };
}

function search(p: Puzzle, clues: Clue[], limit: number): number[][] {
  const count = p.group.length;
  const order: number[] = [];
  const placed = new Array<boolean>(count).fill(false);
  while (order.length < count) {
    let best = -1;
    let bestScore = -1;
    for (let v = 0; v < count; v++) {
      if (placed[v]) continue;
      let score = 0;
      for (const c of clues) if (c.vars.includes(v)) score += 1 + 10 * c.vars.filter((u) => u !== v && placed[u]).length;
      if (score > bestScore) {
        best = v;
        bestScore = score;
      }
    }
    order.push(best);
    placed[best] = true;
  }
  const depth = new Array<number>(count);
  order.forEach((v, i) => (depth[v] = i));
  const due: Clue[][] = order.map(() => []);
  for (const c of clues) due[Math.max(...c.vars.map((v) => depth[v]))].push(c);

  const found: number[][] = [];
  const seats = new Array<number>(count).fill(-1);
  const used = new Array<boolean>(200).fill(false);
  const go = (i: number) => {
    if (i === count) {
      found.push(seats.slice());
      return;
    }
    const v = order[i];
    for (const s of p.dom[v]) {
      const key = p.group[v] * 100 + s;
      if (used[key]) continue;
      seats[v] = s;
      let fits = true;
      for (const c of due[i]) if (!c.ok(seats)) { fits = false; break; }
      if (fits) {
        used[key] = true;
        go(i + 1);
        used[key] = false;
        if (found.length >= limit) return;
      }
    }
  };
  go(0);
  return found;
}

/* ---------------------------------------------------------------- Clues */

const ORD = ["", "immediately", "second", "third", "fourth"];
const PLACE = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
const COUNT = ["nobody", "one person", "two people", "three people", "four people", "five people", "six people"];

const sideClue = (p: Puzzle, a: number, b: number, k: number, left: boolean): Clue => ({
  kind: "side",
  k,
  vars: [a, b],
  text: `${p.names[a]} sits ${ORD[k]} to the ${left ? "left" : "right"} of ${p.names[b]}.`,
  ok: (s) => p.layout.move(b, s[b], k, left) === s[a],
});

function isNext(l: Layout, x: number, y: number): boolean {
  if (l.type === "row") return Math.abs(x - y) === 1;
  if (l.type === "two") return Math.abs(x - y) === 1 && x < l.n / 2 === y < l.n / 2;
  const d = mod(x - y, l.n);
  return d === 1 || d === l.n - 1;
}

/** Every clue of the wanted kinds that is TRUE for the hidden seating. */
function trueClues(p: Puzzle, h: number[], kinds: Kind[]): Clue[] {
  const out: Clue[] = [];
  const { layout: l, names } = p;
  const n = l.n;
  const w = n / 2;
  const people = all(n);
  const add = (c: Clue) => {
    if (kinds.includes(c.kind) && c.ok(h)) out.push(c);
  };
  for (const a of people) {
    if (l.type === "row") {
      add({ kind: "end", vars: [a], text: `${names[a]} sits at one of the two ends.`, ok: (s) => s[a] === 0 || s[a] === n - 1 });
      for (let at = 0; at < n; at++) {
        const where = at === 0 ? "at the left end" : at === n - 1 ? "at the right end" : at < n / 2 ? `${PLACE[at + 1]} from the left end` : `${PLACE[n - at]} from the right end`;
        add({ kind: "pos", vars: [a], text: `${names[a]} sits ${where}.`, ok: (s) => s[a] === at });
      }
    }
    if (l.type === "square") {
      add({ kind: "place", vars: [a], text: `${names[a]} sits at a corner.`, ok: (s) => s[a] % 2 === 0 });
      add({ kind: "place", vars: [a], text: `${names[a]} sits in the middle of a side.`, ok: (s) => s[a] % 2 === 1 });
    }
    if (l.type === "two") {
      add({ kind: "end", vars: [a], text: `${names[a]} sits at an end of a row.`, ok: (s) => s[a] % w === 0 || s[a] % w === w - 1 });
    }
    for (const b of people) {
      if (a === b) continue;
      for (const k of n >= 7 ? [1, 2, 3] : n >= 5 || l.type !== "ring" ? [1, 2] : [1]) {
        add(sideClue(p, a, b, k, true));
        add(sideClue(p, a, b, k, false));
      }
      if (a < b) {
        add({ kind: "next", vars: [a, b], text: `${names[a]} sits next to ${names[b]}.`, ok: (s) => isNext(l, s[a], s[b]) });
        add({
          kind: "apart",
          vars: [a, b],
          text: `${names[a]} does not sit next to ${names[b]}.`,
          ok: (s) => !isNext(l, s[a], s[b]) && (l.type !== "two" || s[a] < w === s[b] < w),
        });
        if ((l.type === "ring" || l.type === "square") && n % 2 === 0) {
          add({ kind: "opp", vars: [a, b], text: `${names[a]} sits directly opposite ${names[b]}.`, ok: (s) => mod(s[a] - s[b], n) === n / 2 });
        }
      }
      if (l.type === "two") {
        add({ kind: "opp", vars: [a, b], text: `${names[a]} sits facing ${names[b]}.`, ok: (s) => Math.abs(s[a] - s[b]) === w });
      }
      if (l.type === "row" && a < b) {
        for (let m = 1; m <= n - 3; m++) {
          add({
            kind: "gap",
            k: m,
            vars: [a, b],
            text: `Exactly ${COUNT[m]} ${m === 1 ? "sits" : "sit"} between ${names[a]} and ${names[b]}.`,
            ok: (s) => Math.abs(s[a] - s[b]) === m + 1,
          });
        }
      }
      if (l.type === "ring" || l.type === "square") {
        for (let m = 1; m <= n - 3; m++) {
          add({
            kind: "clock",
            k: m,
            vars: [a, b],
            text: `Counting clockwise from ${names[a]} to ${names[b]}, ${COUNT[m]} ${m === 1 ? "sits" : "sit"} in between.`,
            ok: (s) => mod(s[b] - s[a], n) === m + 1,
          });
        }
      }
      for (const c of people) {
        if (c <= b || c === a) continue;
        add({
          kind: "mid",
          vars: [a, b, c],
          text: `${names[a]} sits between ${names[b]} and ${names[c]}, next to both.`,
          ok: (s) => isNext(l, s[a], s[b]) && isNext(l, s[a], s[c]),
        });
      }
    }
  }
  return out;
}

/** Add clues until only the hidden seating survives, then drop every clue that is not needed. */
function makeClues(rng: Rng, p: Puzzle, h: number[], pool: Clue[]): Clue[] | null {
  const other = (cs: Clue[]) => search(p, cs, 2).find((s) => s.some((x, i) => x !== h[i]));
  const chosen: Clue[] = [];
  const kinds = [...new Set(pool.map((c) => c.kind))];
  for (let t = other(chosen); t; t = other(chosen)) {
    const breaks = pool.filter((c) => !c.ok(t!));
    if (!breaks.length || chosen.length > 10) return null;
    const have = kinds.filter((k) => breaks.some((c) => c.kind === k));
    // Prefer the clue kinds used least so far, so that the puzzle stays varied.
    const least = Math.min(...have.map((k) => chosen.filter((c) => c.kind === k).length));
    const kind = pick(rng, have.filter((k) => chosen.filter((c) => c.kind === k).length === least));
    chosen.push(pick(rng, breaks.filter((c) => c.kind === kind)));
  }
  for (const c of shuffle(rng, chosen)) {
    const rest = chosen.filter((d) => d !== c);
    if (!other(rest)) chosen.splice(chosen.indexOf(c), 1);
  }
  if (chosen.length < 3 || chosen.length > 7) return null;
  if (chosen.filter((c) => c.kind === "pos").length > 2) return null;
  return shuffle(rng, chosen);
}

/* ---------------------------------------------------------------- Solution text */

function seatWords(p: Puzzle, v: number, seat: number, anchorSeat: number): string {
  const { layout: l, names } = p;
  const n = l.n;
  if (l.type === "row") return `${names[v]} is ${PLACE[seat + 1]} from the west end`;
  if (l.type === "two") return `${names[v]} is in Row ${seat < n / 2 ? 1 : 2}, ${PLACE[(seat % (n / 2)) + 1]} from the west`;
  const d = mod(seat - anchorSeat, n);
  if (d === 0) return `${names[v]} is ${names[0]}`;
  if (n % 2 === 0 && d === n / 2) return `${names[v]} is opposite ${names[0]}`;
  return `${names[v]} is ${d} ${d === 1 ? "seat" : "seats"} clockwise from ${names[0]}`;
}

const POWER: Record<Kind, number> = { same: 0, pos: 1, opp: 2, mid: 3, clock: 4, side: 5, gap: 6, place: 7, next: 8, end: 9, apart: 10 };

/** Uses the clues one by one, strongest first, and reports who gets fixed at each step. */
function steps(p: Puzzle, clues: Clue[]): string[] {
  const rest = clues.map((c, i) => ({ c, no: i + 1 })).sort((x, y) => POWER[x.c.kind] - POWER[y.c.kind]);
  const used = [rest.shift()!];
  // Next clue: one that talks about people we already have.
  const takeLinked = () => {
    const known = new Set(used.flatMap((u) => u.c.vars));
    const i = rest.findIndex((r) => r.c.vars.some((v) => known.has(v)));
    used.push(rest.splice(Math.max(0, i), 1)[0]);
  };
  takeLinked();
  let live = search(p, used.map((u) => u.c), 1e9);
  const round = p.layout.type === "ring" || p.layout.type === "square";
  const fixed = new Set<number>(round ? [0] : []);
  // At a round table a place only means something when counted from the first person.
  const rel = (s: number[], v: number) => (round ? mod(s[v] - s[0], p.layout.n) : s[v]);
  const lines: string[] = [];
  let fresh = used.map((u) => u.no);
  for (;;) {
    const now = all(p.layout.n).filter((v) => !fixed.has(v) && live.every((s) => rel(s, v) === rel(live[0], v)));
    now.forEach((v) => fixed.add(v));
    const done = live.length === 1;
    if (!done && (lines.length === 0 || (lines.length === 1 && now.length > 0))) {
      const what = now.length ? `${now.slice(0, 3).map((v) => seatWords(p, v, live[0][v], live[0][0])).join("; ")}` : live.length > 4 ? "these narrow down the places but do not fix anyone yet" : `${live.length} seatings still fit`;
      lines.push(`${lines.length ? "Then add" : "Start with"} ${fresh.length > 1 ? "clues" : "clue"} ${listOf(fresh.map(String))}: ${what}.`);
      fresh = [];
    }
    if (done || !rest.length) break;
    takeLinked();
    const c = used[used.length - 1];
    fresh.push(c.no);
    live = live.filter((s) => c.c.ok(s));
  }
  lines.push(
    fresh.length
      ? `${lines.length ? "The other clues" : "All the clues"} leave only one seating.`
      : "Only one seating fits every clue.",
  );
  if (round) lines[0] = `${p.layout.type === "ring" ? `Fix ${p.names[0]} at one seat.` : `Try ${p.names[0]} at a corner and at a side.`} ${lines[0]}`;
  return lines.slice(0, 3);
}

function picture(p: Puzzle, s: number[]): string {
  const { layout: l, names } = p;
  const at = (seat: number) => names[s.indexOf(seat)];
  if (l.type === "row") return `West to east: ${all(l.n).map(at).join(", ")}.`;
  if (l.type === "two") {
    const w = l.n / 2;
    return `West to east, Row 1: ${all(w).map(at).join(", ")}; Row 2: ${all(w).map((i) => at(i + w)).join(", ")}.`;
  }
  const start = l.type === "ring" ? s[0] : 0;
  return `Clockwise from ${l.type === "square" ? "a corner" : at(start)}: ${all(l.n).map((i) => at((start + i) % l.n)).join(", ")}.`;
}

/* ---------------------------------------------------------------- Questions */

type Ask = { text: string; of: (s: number[]) => string | null; wrong: string[]; ban?: (c: Clue) => boolean; fixed?: string[]; after?: string };
type AskMaker = (rng: Rng, p: Puzzle, h: number[]) => Ask;

const NAMES = ["Arun", "Bhavna", "Chetan", "Divya", "Farid", "Gopal", "Harini", "Imran", "Jaya", "Kiran", "Lata", "Manoj", "Nisha", "Omar", "Pooja", "Rohit", "Sneha", "Tarun", "Uma", "Vivek"];

const who = (p: Puzzle, s: number[], seat: number) => (seat < 0 ? null : p.names[s.indexOf(seat)]);
const has = (c: Clue, ...vs: number[]) => vs.every((v) => c.vars.includes(v));

/** "Who sits k to the left of X?" */
const askSide =
  (ks: number[]): AskMaker =>
  (rng, p, h) => {
    const k = pick(rng, ks);
    const left = rng() < 0.5;
    const x = pick(rng, all(p.layout.n).filter((v) => p.layout.move(v, h[v], k, left) >= 0));
    const y = h.indexOf(p.layout.move(x, h[x], k, left));
    return {
      text: `Who sits ${ORD[k]} to the ${left ? "left" : "right"} of ${p.names[x]}?`,
      of: (s) => who(p, s, p.layout.move(x, s[x], k, left)),
      wrong: shuffle(rng, p.names.filter((_, i) => i !== x && i !== y)),
      ban: (c) => has(c, x, y) && ((c.kind === "side" && c.k === k) || c.kind === "mid"),
    };
  };

const askOpposite: AskMaker = (rng, p, h) => {
  const l = p.layout;
  const x = ri(rng, 0, l.n - 1);
  const across = (seat: number) => mod(seat + l.n / 2, l.n);
  const y = h.indexOf(across(h[x]));
  return {
    text: l.type === "two" ? `Who sits facing ${p.names[x]}?` : `Who sits directly opposite ${p.names[x]}?`,
    of: (s) => who(p, s, across(s[x])),
    wrong: shuffle(rng, p.names.filter((_, i) => i !== x && i !== y)),
    ban: (c) => c.kind === "opp" && has(c, x, y),
  };
};

const askLeftEnd: AskMaker = (rng, p, h) => {
  const left = rng() < 0.5;
  const seat = left ? 0 : p.layout.n - 1;
  const y = h.indexOf(seat);
  return {
    text: `Who sits at the ${left ? "left" : "right"} end of the row?`,
    of: (s) => who(p, s, seat),
    wrong: shuffle(rng, p.names.filter((_, i) => i !== y)),
    ban: (c) => c.kind === "pos" && has(c, y),
  };
};

const askMiddle: AskMaker = (rng, p, h) => {
  const seat = ri(rng, 1, p.layout.n - 2);
  const [a, y, b] = [h.indexOf(seat - 1), h.indexOf(seat), h.indexOf(seat + 1)];
  return {
    text: `Who sits between ${p.names[a]} and ${p.names[b]}, next to both?`,
    of: (s) => {
      const d = Math.abs(s[a] - s[b]);
      return d === 2 ? who(p, s, (s[a] + s[b]) / 2) : null;
    },
    wrong: shuffle(rng, p.names.filter((_, i) => i !== y && i !== a && i !== b)),
    ban: (c) => c.kind === "mid" && has(c, y),
  };
};

const askPosition: AskMaker = (rng, p, h) => {
  const x = ri(rng, 0, p.layout.n - 1);
  const left = rng() < 0.5;
  const place = (s: number[]) => PLACE[left ? s[x] + 1 : p.layout.n - s[x]];
  return {
    text: `What is the position of ${p.names[x]} counted from the ${left ? "left" : "right"} end?`,
    of: place,
    wrong: shuffle(rng, PLACE.slice(1, p.layout.n + 1).filter((w) => w !== place(h))),
    ban: (c) => c.kind === "pos" && has(c, x),
  };
};

const BETWEEN = ["None", "One", "Two", "Three"];
const askGap: AskMaker = (rng, p, h) => {
  const [x, y] = shuffle(rng, all(p.layout.n)).filter((v, _i, arr) => Math.abs(h[v] - h[arr[0]]) <= 4);
  return {
    text: `How many people sit between ${p.names[x]} and ${p.names[y]}?`,
    of: (s) => BETWEEN[Math.abs(s[x] - s[y]) - 1] ?? null,
    wrong: [],
    fixed: BETWEEN,
    ban: (c) => has(c, x, y),
  };
};

const askClockGap: AskMaker = (rng, p, h) => {
  const n = p.layout.n;
  const x = ri(rng, 0, n - 1);
  const y = h.indexOf(mod(h[x] + ri(rng, 2, 5), n));
  const words = ["One", "Two", "Three", "Four", "Five", "Six"];
  return {
    text: `Counting clockwise from ${p.names[x]} to ${p.names[y]}, how many people sit in between?`,
    of: (s) => words[mod(s[y] - s[x], n) - 2] ?? null,
    wrong: shuffle(rng, words.slice(0, n - 2)),
    ban: (c) => has(c, x, y),
  };
};

const askPair: AskMaker = (rng, p, h) => {
  const pairs = all(p.layout.n).flatMap((a) => all(p.layout.n).filter((b) => b > a).map((b) => [a, b]));
  const good = pick(rng, pairs.filter(([a, b]) => isNext(p.layout, h[a], h[b])));
  const bad = sample(rng, pairs.filter(([a, b]) => !isNext(p.layout, h[a], h[b])), 3);
  const label = ([a, b]: number[]) => `${p.names[a]} and ${p.names[b]}`;
  const four = [good, ...bad];
  return {
    text: "Which of these pairs sit next to each other?",
    of: (s) => {
      const yes = four.filter(([a, b]) => isNext(p.layout, s[a], s[b]));
      return yes.length === 1 ? label(yes[0]) : null;
    },
    wrong: bad.map(label),
    ban: (c) => (c.kind === "next" || c.kind === "side" || c.kind === "mid") && has(c, ...good),
  };
};

const askStatement: AskMaker = (rng, p, h) => {
  // All four options have the same form, so the form never points to the answer.
  const pool = trueClues(p, h, ["side"]);
  const everything: Clue[] = [];
  const n = p.layout.n;
  // Statements about random pairs: one that is true and three that are false.
  for (let i = 0; i < 40; i++) {
    const [a, b] = sample(rng, all(n), 2);
    everything.push(sideClue(p, a, b, pick(rng, [1, 2, 3]), rng() < 0.5));
  }
  const good = pick(rng, pool);
  const bad: Clue[] = [];
  for (const c of everything) if (bad.length < 3 && !c.ok(h) && !bad.some((d) => has(d, ...c.vars))) bad.push(c);
  const four = [good, ...bad];
  return {
    text: "Which one of these statements is true?",
    of: (s) => {
      const yes = four.filter((c) => c.ok(s));
      return yes.length === 1 ? yes[0].text : null;
    },
    wrong: bad.map((c) => c.text),
    ban: (c) => c.vars.every((v) => good.vars.includes(v)),
  };
};

const askSwap: AskMaker = (rng, p, h) => {
  for (;;) {
    const [a, b, x] = sample(rng, all(p.layout.n), 3);
    const left = rng() < 0.5;
    const k = pick(rng, [1, 2]);
    const swapped = (s: number[]) => {
      const t = s.slice();
      [t[a], t[b]] = [s[b], s[a]];
      return t;
    };
    const of = (s: number[]) => {
      const t = swapped(s);
      return who(p, t, p.layout.move(x, t[x], k, left));
    };
    const before = who(p, h, p.layout.move(x, h[x], k, left)) ?? "";
    // A swap that leaves the answer unchanged would be pointless.
    if (of(h) === before) continue;
    return {
      text: `Now ${p.names[a]} and ${p.names[b]} swap places. After the swap, who sits ${ORD[k]} to the ${left ? "left" : "right"} of ${p.names[x]}?`,
      of,
      wrong: [before, ...shuffle(rng, p.names.filter((_, i) => i !== x))],
      after: `After the swap: ${picture(p, swapped(h))}`,
    };
  }
};

/* ---------------------------------------------------------------- Builder */

type Setup = { names: string[]; layout: Layout; intro: string; group?: number[]; dom?: number[][] };

function build(rng: Rng, setup: () => Setup, kinds: Kind[], asker: AskMaker): PracticeQuestion {
  for (;;) {
    const { names, layout, intro, group, dom } = setup();
    const n = layout.n;
    const p: Puzzle = {
      layout,
      names,
      group: group ?? all(n).map(() => 0),
      // At a round table only the order matters, so the first person is fixed on one seat.
      dom: dom ?? all(n).map((v) => (v === 0 && layout.type === "ring" ? [0] : v === 0 && layout.type === "square" ? [0, 1] : all(n))),
    };
    let h: number[];
    if (layout.type === "two") h = [...shuffle(rng, all(n / 2)), ...shuffle(rng, all(n / 2)).map((x) => x + n / 2)];
    else h = shuffle(rng, all(n));
    if (layout.type === "ring") h = h.map((x) => mod(x - h[0], n));
    if (layout.type === "square") {
      const shift = h[0] - (h[0] % 2);
      h = h.map((x) => mod(x - shift, n));
    }
    const ask = asker(rng, p, h);
    const answer = ask.of(h);
    if (answer === null) continue;
    const pool = trueClues(p, h, kinds).filter((c) => !ask.ban?.(c));
    const clues = makeClues(rng, p, h, pool);
    if (!clues) continue;
    const solved = search(p, clues, 2);
    return {
      prompt: `${intro}\n${clues.map((c, i) => `${i + 1}. ${c.text}`).join("\n")}\n${ask.text}`,
      ...(ask.fixed ? fixedOpts(ask.fixed, answer) : textOpts(rng, answer, ask.wrong)),
      solution: `${steps(p, clues).join("\n")}\n${picture(p, h)}\n${ask.after ? `${ask.after}\n` : ""}${answer.endsWith(".") ? `So this statement is true: ${answer}` : `So the answer is ${answer}.`}`,
      shortcut: SHORT[layout.type],
      check: solved.length === 1 && ask.of(solved[0]) === answer,
    };
  }
}

const SHORT: Record<Layout["type"], string> = {
  row: "Draw the empty seats. Fill fixed places and blocks first. Then test the loose clues.",
  ring: "Fix one person first. Turn each left or right clue into clockwise or anticlockwise before you place anyone.",
  square: "Mark corners and sides first. Left and right swap between a corner seat and a side seat.",
  two: "Draw both rows. The top row faces south, so its left is on your right.",
};

const people = (rng: Rng, n: number) => sample(rng, NAMES, n).sort();
const listOf = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0]);

const northRow = (rng: Rng, n: number) => (): Setup => {
  const names = shuffle(rng, people(rng, n));
  return { names, layout: row(n), intro: `${listOf([...names].sort())} sit in a row facing north (left is west).` };
};
const southRow = (rng: Rng, n: number) => (): Setup => {
  const names = shuffle(rng, people(rng, n));
  return {
    names,
    layout: row(n, all(n)),
    intro: `${listOf([...names].sort())} sit in a row. All face south, so their left is the east side. "Left" and "right" mean their own left and right.`,
  };
};
const table = (rng: Rng, n: number) => (): Setup => {
  const names = shuffle(rng, people(rng, n));
  return { names, layout: ring(n), intro: `${listOf([...names].sort())} sit round a circular table, all facing the centre.` };
};

/** South-facing rows: the left end is the east end, so turn the seat numbers into their own left-to-right order. */
function southBuild(rng: Rng, n: number, kinds: Kind[], asker: AskMaker): PracticeQuestion {
  // Seen from the sitters themselves, the row is the same as a north-facing row; only the wording of the facing changes.
  const q = build(rng, () => ({ ...southRow(rng, n)(), layout: row(n) }), kinds, asker);
  return {
    ...q,
    solution: String(q.solution).replace("West to east:", "From their left to their right:").replace(/from the west end/g, "from their left end"),
    shortcut: "All face south, so work from their own left to right. Flip the picture only at the end.",
  };
}

const mixedRow = (rng: Rng, n: number) => (): Setup => {
  const names = shuffle(rng, people(rng, n));
  const south = sample(rng, all(n), ri(rng, 2, 3));
  return {
    names,
    layout: row(n, south),
    intro: `${listOf([...names].sort())} sit in a row that runs from west to east. ${listOf(south.map((i) => names[i]).sort())} face south; the others face north. Left and right are each person's own. "Left end" means the west end and "right end" means the east end.`,
  };
};
const mixedRing = (rng: Rng, n: number) => (): Setup => {
  const names = shuffle(rng, people(rng, n));
  const out = sample(rng, all(n), ri(rng, 2, 3));
  return {
    names,
    layout: ring(n, out),
    intro: `${listOf([...names].sort())} sit round a circular table. ${listOf(out.map((i) => names[i]).sort())} face outward; the others face the centre. Left and right are each person's own.`,
  };
};
const squareTable = (rng: Rng) => (): Setup => {
  const names = shuffle(rng, people(rng, 8));
  return {
    names,
    layout: square,
    intro: `${listOf([...names].sort())} sit round a square table: four at the corners and four in the middle of the sides. Those at corners face the centre; those at sides face outward.`,
  };
};
const facing = (rng: Rng, w: number) => (): Setup => {
  const names = people(rng, 2 * w);
  const mixed = shuffle(rng, names);
  return {
    names: mixed,
    layout: twoRows(w),
    intro: `Two rows of ${w === 3 ? "three" : "four"} face each other. Row 1 (${listOf(mixed.slice(0, w).sort())}) faces south. Row 2 (${listOf(mixed.slice(w).sort())}) faces north. Left and right are each person's own.`,
    dom: all(2 * w).map((v) => (v < w ? all(w) : all(w).map((x) => x + w))),
  };
};

/* ---------------------------------------------------------------- A second fact: city */

const CITIES = ["Pune", "Jaipur", "Kochi", "Indore", "Patna", "Mysuru", "Surat", "Agra"];

function cityBuild(rng: Rng): PracticeQuestion {
  for (;;) {
    const n = 5;
    const names = shuffle(rng, people(rng, n));
    const cities = sample(rng, CITIES, n);
    const layout = ring(n);
    const p: Puzzle = {
      layout,
      names: [...names, ...cities.map((c) => `the person from ${c}`)],
      group: all(2 * n).map((v) => (v < n ? 0 : 1)),
      dom: all(2 * n).map((v) => (v === 0 ? [0] : all(n))),
    };
    const hn = shuffle(rng, all(n)).map((x, _i, a) => mod(x - a[0], n));
    const hc = shuffle(rng, all(n));
    const h = [...hn, ...hc];
    const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
    const pool: Clue[] = [];
    const add = (c: Clue) => {
      if (c.ok(h)) pool.push({ ...c, text: cap(c.text) });
    };
    const x = ri(rng, 0, n - 1);
    const target = hc.indexOf(hn[x]); // the city of person x
    for (let a = 0; a < n; a++) {
      for (let c = 0; c < n; c++) {
        const v = n + c;
        if (!(a === x && c === target)) add({ kind: "same", vars: [a, v], text: `${names[a]} is from ${cities[c]}.`, ok: (s) => s[a] === s[v] });
        add({ kind: "next", vars: [a, v], text: `${names[a]} sits next to the person from ${cities[c]}.`, ok: (s) => isNext(layout, s[a], s[v]) });
        for (const left of [true, false]) {
          add(sideClue(p, v, a, 2, left));
          add(sideClue(p, a, v, 1, left));
        }
      }
      for (let b = 0; b < n; b++) {
        if (a === b) continue;
        add(sideClue(p, a, b, 1, true));
        add(sideClue(p, a, b, 2, false));
      }
    }
    // At most one clue may give a city away directly.
    const gift = pick(rng, pool.filter((c) => c.kind === "same"));
    const clues = makeClues(rng, p, h, pool.filter((c) => c.kind !== "same" || c === gift));
    if (!clues) continue;
    const solved = search(p, clues, 2);
    const cityOf = (s: number[]) => cities[s.slice(n).indexOf(s[x])];
    const answer = cityOf(h);
    const seatsText = all(n)
      .map((seat) => `${names[hn.indexOf(seat)]} (${cities[hc.indexOf(seat)]})`)
      .join(", ");
    return {
      prompt: `${listOf([...names].sort())} sit round a circular table, all facing the centre. Each is from a different city: ${listOf([...cities].sort())}. "Second to the left" means two seats away on the left.\n${clues.map((c, i) => `${i + 1}. ${c.text}`).join("\n")}\nWhich city is ${names[x]} from?`,
      ...textOpts(rng, answer, shuffle(rng, cities.filter((c) => c !== answer))),
      solution: `${steps(p, clues).join("\n")}\nClockwise from ${names[0]}: ${seatsText}.\nSo ${names[x]} is from ${answer}.`,
      shortcut: "Keep two boxes on each seat, one for the name and one for the city. Start with clues that link people to fixed seats, then use the city clues to rule out cases.",
      check: solved.length === 1 && cityOf(solved[0]) === answer,
    };
  }
}

/* ---------------------------------------------------------------- Bank */

export const bank: Template[] = [
  /* Easy */
  { id: "row-end", level: 1, skill: "Who is at an end", make: (rng) => build(rng, northRow(rng, 5), ["side", "next", "gap", "pos"], askLeftEnd) },
  { id: "row-between", level: 1, skill: "Who sits between two", make: (rng) => build(rng, northRow(rng, 6), ["side", "pos", "end", "gap"], askMiddle) },
  { id: "row-neighbour", level: 1, skill: "Immediate neighbour", make: (rng) => build(rng, northRow(rng, 5), ["side", "pos", "next", "end"], askSide([1])) },
  { id: "row-position", level: 1, skill: "Position in a row", make: (rng) => build(rng, northRow(rng, 5), ["side", "next", "pos", "end"], askPosition) },
  { id: "row-gap", level: 1, skill: "Number of people between", make: (rng) => build(rng, northRow(rng, 5), ["side", "pos", "next", "mid"], askGap) },
  { id: "ring-five", level: 1, skill: "Circle of five", make: (rng) => build(rng, table(rng, 5), ["side", "next", "apart", "mid"], askSide([1])) },
  { id: "ring-second", level: 1, skill: "Second seat in a small circle", make: (rng) => build(rng, table(rng, 5), ["side", "next", "mid"], askSide([2])) },

  /* Medium */
  { id: "ring-six-second", level: 2, skill: "Second to the left or right", make: (rng) => build(rng, table(rng, 6), ["side", "next", "apart", "opp"], askSide([2])) },
  { id: "ring-six-opposite", level: 2, skill: "Who sits opposite", make: (rng) => build(rng, table(rng, 6), ["side", "next", "apart", "mid"], askOpposite) },
  { id: "row-seven", level: 2, skill: "Row of seven", make: (rng) => build(rng, northRow(rng, 7), ["side", "gap", "pos", "next", "end"], askSide([2, 3])) },
  { id: "rows-facing", level: 2, skill: "Two rows facing each other", make: (rng) => build(rng, facing(rng, 3), ["side", "opp", "end", "apart"], askOpposite) },
  { id: "rows-facing-side", level: 2, skill: "Left and right in facing rows", make: (rng) => build(rng, facing(rng, 3), ["side", "opp", "next", "end"], askSide([1, 2])) },
  { id: "neighbour-pair", level: 2, skill: "Which pair are neighbours", make: (rng) => build(rng, table(rng, 6), ["side", "opp", "apart", "clock"], askPair) },
  { id: "row-south", level: 2, skill: "Row facing south", make: (rng) => southBuild(rng, 6, ["side", "gap", "pos", "end", "next"], askSide([1, 2])) },

  /* Hard */
  { id: "ring-mixed", level: 3, skill: "Circle with some facing outward", make: (rng) => build(rng, mixedRing(rng, 7), ["side", "next", "mid", "clock"], askSide([2, 3])) },
  { id: "row-mixed", level: 3, skill: "Row with some facing south", make: (rng) => build(rng, mixedRow(rng, 6), ["side", "gap", "pos", "end", "next"], askSide([1, 2])) },
  { id: "square-table", level: 3, skill: "Square table with corners and sides", make: (rng) => build(rng, squareTable(rng), ["side", "opp", "place", "next", "clock"], askSide([2, 3])) },
  { id: "ring-city", level: 3, skill: "Seating with a city each", make: cityBuild },
  { id: "true-statement", level: 3, skill: "Which statement is true", make: (rng) => build(rng, table(rng, 7), ["side", "next", "apart", "mid", "clock"], askStatement) },
  { id: "swap", level: 3, skill: "Swap two places", make: (rng) => build(rng, table(rng, 7), ["side", "next", "apart", "mid", "clock"], askSwap) },
  { id: "clock-count", level: 3, skill: "Counting clockwise between two", make: (rng) => build(rng, squareTable(rng), ["side", "opp", "place", "mid", "next"], askClockGap) },
  { id: "rows-four", level: 3, skill: "Two rows of four", make: (rng) => build(rng, facing(rng, 4), ["side", "opp", "next", "end", "apart"], askSide([1, 2, 3])) },
];

/** Seconds to aim for at Easy, Medium and Hard. */
export const targets: [number, number, number] = [60, 100, 160];

export function LevelPractice() {
  return <LevelDrill id="reasoning/seating-arrangement" bank={bank} targets={targets} />;
}
