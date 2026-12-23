"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { opts, pick, ri, sample, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

const NAMES = ["Aman", "Bhavna", "Chetan", "Deepa", "Farhan", "Gauri", "Harish", "Isha", "Jatin", "Kiran", "Lata", "Manoj", "Neha", "Pooja", "Rahul", "Sana", "Tarun", "Vikram"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
/** Seats 1..n of a row, counted from the left (or top). */
const seats = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
/** Rank of seat s when the same row is counted from the other end. */
const fromOtherEnd = (n: number, s: number) => seats(n).filter((x) => x >= s).length;
/** People strictly between two seats, counted one by one. */
const between = (s: number, t: number) => {
  let count = 0;
  for (let x = Math.min(s, t) + 1; x < Math.max(s, t); x++) count++;
  return count;
};
const ordOpts = (rng: Rng, correct: number, wrong: number[]) => opts(rng, correct, wrong, ord);

/* ------------------------------------------------------------ Ordering puzzles */

function permutations(n: number): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < n; i++) out = out.flatMap((p) => seats(i + 1).map((k) => [...p.slice(0, k - 1), i, ...p.slice(k - 1)]));
  // Turn "who stands where" into "where each person stands": pos[person], 0 is the top.
  return out.map((order) => order.map((_, person) => order.indexOf(person)));
}
const PERMS = [0, 1, 2, 3, 4, 5, 6, 7].map(permutations);

/** `key` is set for clues whose list of fitting orders can be worked out once and reused. */
type Clue = { text: string; ok: (pos: number[]) => boolean; key?: string };
type Attr = { more: string; less: string; top: string; bottom: string; unit: string };
const ATTRS: Attr[] = [
  { more: "is taller than", less: "is shorter than", top: "tallest", bottom: "shortest", unit: "tallest first" },
  { more: "is older than", less: "is younger than", top: "oldest", bottom: "youngest", unit: "oldest first" },
  { more: "is heavier than", less: "is lighter than", top: "heaviest", bottom: "lightest", unit: "heaviest first" },
  { more: "scored more marks than", less: "scored fewer marks than", top: "highest scorer", bottom: "lowest scorer", unit: "highest marks first" },
];

/** One bit for every order in PERMS[n]: set when the clue is true there. */
const masks = new Map<string, Uint32Array>();
function mask(n: number, c: Clue): Uint32Array {
  const key = c.key && `${n}:${c.key}`;
  const saved = key ? masks.get(key) : undefined;
  if (saved) return saved;
  const perms = PERMS[n];
  const bits = new Uint32Array(Math.ceil(perms.length / 32));
  for (let i = 0; i < perms.length; i++) if (c.ok(perms[i])) bits[i >>> 5] |= 1 << (i & 31);
  if (key) masks.set(key, bits);
  return bits;
}

/** The orders that fit every mask, stopping as soon as `limit` of them are found. */
function search(n: number, list: Uint32Array[], limit = 2): number[][] {
  const perms = PERMS[n];
  const found: number[][] = [];
  const words = Math.ceil(perms.length / 32);
  for (let w = 0; w < words; w++) {
    let bits = w === words - 1 && perms.length % 32 ? (1 << (perms.length % 32)) - 1 : -1;
    for (let j = 0; j < list.length && bits; j++) bits &= list[j][w];
    for (; bits; bits &= bits - 1) {
      found.push(perms[w * 32 + 31 - Math.clz32(bits & -bits)]);
      if (found.length >= limit) return found;
    }
  }
  return found;
}
const orderText = (pos: number[], names: string[]) => names.slice().sort((a, b) => pos[names.indexOf(a)] - pos[names.indexOf(b)]).join(" > ");

/** Every true comparison about one hidden order. */
function comparisons(rng: Rng, names: string[], hidden: number[], at: Attr): Clue[] {
  const out: Clue[] = [];
  const n = names.length;
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      if (hidden[a] >= hidden[b]) continue;
      out.push({
        text: rng() < 0.5 ? `${names[a]} ${at.more} ${names[b]}.` : `${names[b]} ${at.less} ${names[a]}.`,
        ok: (p) => p[a] < p[b],
        key: `${a}<${b}`,
      });
    }
  return out;
}

/** Add true clues until only one order is left, then drop every clue that is not needed. */
function fix(n: number, clues: Clue[], start: Clue[] = []): Clue[] | null {
  const used = start.slice();
  const list = used.map((c) => mask(n, c));
  const left = Uint32Array.from({ length: Math.ceil(PERMS[n].length / 32) }, (_, w) => list.reduce((bits, m) => bits & m[w], -1));
  for (const c of clues) {
    if (search(n, [left, ...list]).length === 1) break;
    const m = mask(n, c);
    // Keep the clue only if it rules out an order that is still possible.
    if (!left.some((bits, w) => (bits & ~m[w]) !== 0)) continue;
    for (let w = 0; w < left.length; w++) left[w] &= m[w];
    used.push(c);
    list.push(m);
  }
  if (search(n, list).length !== 1) return null;
  for (let i = used.length - 1; i >= start.length; i--)
    if (search(n, list.filter((_, j) => j !== i)).length === 1) {
      used.splice(i, 1);
      list.splice(i, 1);
    }
  return used;
}
const fitting = (n: number, clues: Clue[], limit?: number) =>
  search(
    n,
    clues.map((c) => mask(n, c)),
    limit,
  );

const nthName = (at: Attr, n: number, k: number) => (k === 0 ? at.top : k === n - 1 ? at.bottom : `${["", "second", "third", "fourth", "fifth", "sixth"][k]} ${at.top}`);

/** "Who is the third tallest?" from a set of clues that fixes the whole order. */
function orderQuestion(rng: Rng, n: number, ks: number[], extra?: (names: string[], hidden: number[], at: Attr) => Clue) {
  for (;;) {
    const at = pick(rng, ATTRS);
    const names = sample(rng, NAMES, n);
    const hidden = pick(rng, PERMS[n]);
    const start = extra ? [extra(names, hidden, at)] : [];
    const clues = fix(n, shuffle(rng, comparisons(rng, names, hidden, at)), start);
    if (!clues) continue;
    const k = pick(rng, ks);
    const who = names[hidden.indexOf(k)];
    const shown = shuffle(rng, clues);
    const left = fitting(n, shown);
    return {
      prompt: `${n === 4 ? "Four" : n === 5 ? "Five" : n === 6 ? "Six" : "Seven"} friends, ${names.join(", ")}, are compared, and no two are equal.\n${shown.map((c) => c.text).join("\n")}\nWho is the ${nthName(at, n, k)}?`,
      ...textOpts(rng, who, shuffle(rng, names.filter((x) => x !== who)).concat("Cannot be determined")),
      solution: `Write each clue as "bigger > smaller" and join the pieces that share a name.\nOnly one order fits all the clues (${at.unit}): ${orderText(hidden, names)}.\nSo the ${nthName(at, n, k)} is ${who}.`,
      shortcut: "Join two clues at a time into one ladder. Do not place a name until a clue ties it to the ladder.",
      check: left.length === 1 && names[left[0].indexOf(k)] === who,
    };
  }
}

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "other-end",
    level: 1,
    skill: "Rank from the other end",
    make: (rng) => {
      const n = ri(rng, 25, 60);
      const a = ri(rng, 6, n - 5);
      const name = pick(rng, NAMES);
      const top = rng() < 0.5;
      const b = n - a + 1;
      const [from, to] = top ? ["the top", "the bottom"] : ["the left end", "the right end"];
      return {
        prompt: `${name} is ${ord(a)} from ${from} in a ${top ? "merit list" : "row"} of ${n} students. What is ${name}'s position from ${to}?`,
        ...ordOpts(rng, b, [n - a, n - a + 2, a, b + 2, b - 2]),
        solution: `Position from the other end = total − position + 1.\n${n} − ${a} + 1 = ${b}.\nSo ${name} is ${ord(b)} from ${to}.`,
        shortcut: `The two positions add up to total + 1. Here that is ${n + 1}.`,
        check: fromOtherEnd(n, a) === b,
      };
    },
  },
  {
    id: "total",
    level: 1,
    skill: "Total from both ranks",
    make: (rng) => {
      const a = ri(rng, 7, 30);
      const b = ri(rng, 7, 30);
      const name = pick(rng, NAMES);
      const n = a + b - 1;
      return {
        prompt: `In a queue, ${name} is ${ord(a)} from the front and ${ord(b)} from the back. How many people are in the queue?`,
        ...opts(rng, n, [a + b, n - 1, a + b + 1, Math.abs(a - b)]),
        solution: `${name} is counted in both positions, so take one off.\nTotal = ${a} + ${b} − 1 = ${n}.`,
        shortcut: "Total = front + back − 1.",
        check: fromOtherEnd(n, a) === b,
      };
    },
  },
  {
    id: "between-same-end",
    level: 1,
    skill: "People between two ranks",
    make: (rng) => {
      const a = ri(rng, 4, 20);
      const b = a + ri(rng, 4, 18);
      const [x, y] = sample(rng, NAMES, 2);
      const end = pick(rng, ["top of a merit list", "left end of a row", "front of a queue"]);
      const gap = b - a - 1;
      return {
        prompt: `${x} is ${ord(a)} and ${y} is ${ord(b)} from the ${end}. How many people are between them?`,
        ...opts(rng, gap, [b - a, b - a + 1, a + b - 1, gap - 1, gap + 2]),
        solution: `${y} is ${b} − ${a} = ${b - a} places after ${x}.\nThat count includes ${y}, so between = ${b - a} − 1 = ${gap}.`,
        shortcut: "Same end: subtract the two positions, then subtract 1.",
        check: between(a, b) === gap,
      };
    },
  },
  {
    id: "compare-four",
    level: 1,
    skill: "Tallest or shortest of four",
    make: (rng) => orderQuestion(rng, 4, [0, 3]),
  },
  {
    id: "moves",
    level: 1,
    skill: "New position after moving",
    make: (rng) => {
      const n = ri(rng, 30, 55);
      const a = ri(rng, 8, 20);
      const m = ri(rng, 3, 9);
      const name = pick(rng, NAMES);
      const s = a + m;
      const ans = n - s + 1;
      return {
        prompt: `In a row of ${n} people, ${name} is ${ord(a)} from the left. ${name} then moves ${m} places to the right. What is ${name}'s position from the right now?`,
        ...ordOpts(rng, ans, [n - s, n - a + 1, s, n - a + m + 1, ans + 2]),
        solution: `New position from the left = ${a} + ${m} = ${s}.\nFrom the right = ${n} − ${s} + 1 = ${ans}.\nSo ${name} is ${ord(ans)} from the right.`,
        shortcut: `Moving right lowers the position from the right by the same number: ${n - a + 1} − ${m} = ${ans}.`,
        check: fromOtherEnd(n, s) === ans,
      };
    },
  },
  {
    id: "middle",
    level: 1,
    skill: "Middle position",
    make: (rng) => {
      const mid = ri(rng, 8, 45);
      const n = 2 * mid - 1;
      const name = pick(rng, NAMES);
      if (rng() < 0.5)
        return {
          prompt: `${name} stands exactly in the middle of a row and is ${ord(mid)} from the left end. How many people are in the row?`,
          ...opts(rng, n, [2 * mid, 2 * mid + 1, mid + 1, n - 2]),
          solution: `In the middle, the position is the same from both ends, so ${name} is also ${ord(mid)} from the right.\nTotal = ${mid} + ${mid} − 1 = ${n}.`,
          shortcut: "Middle person: total = 2 × position − 1.",
          check: fromOtherEnd(n, mid) === mid,
        };
      return {
        prompt: `${n} people stand in a row. What is the position, from the left end, of the person exactly in the middle?`,
        ...ordOpts(rng, mid, [mid - 1, mid + 1, mid + 2, mid - 2]),
        solution: `Middle position = (total + 1) ÷ 2.\n(${n} + 1) ÷ 2 = ${mid}.\nSo the middle person is ${ord(mid)}.`,
        shortcut: `${mid - 1} people stand on each side of the middle person.`,
        check: seats(n).filter((s) => fromOtherEnd(n, s) === s).join() === String(mid),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "swap",
    level: 2,
    skill: "Two people swap places",
    make: (rng) => {
      const a = ri(rng, 5, 15);
      const moved = a + ri(rng, 4, 12);
      const b = ri(rng, 6, 18);
      const n = moved + b - 1;
      const [x, y] = sample(rng, NAMES, 2);
      const askTotal = rng() < 0.5;
      // Build the row, swap, and read the positions off it.
      const row: string[] = seats(n).map(() => "");
      row[a - 1] = x;
      row[n - b] = y;
      const after = row.map((p) => (p === x ? y : p === y ? x : p));
      const yRight = n - a + 1;
      const story = `In a row, ${x} is ${ord(a)} from the left and ${y} is ${ord(b)} from the right. When they swap places, ${x} becomes ${ord(moved)} from the left.`;
      const first = `After the swap ${x} stands in ${y}'s old seat, so that seat is ${ord(moved)} from the left and ${ord(b)} from the right.`;
      const good = after.indexOf(x) + 1 === moved;
      return askTotal
        ? {
            prompt: `${story} How many people are in the row?`,
            ...opts(rng, n, [a + b - 1, moved + b, moved + a - 1, n - 1]),
            solution: `${first}\nTotal = ${moved} + ${b} − 1 = ${n}.`,
            shortcut: "Use the two numbers that describe the same seat.",
            check: good && row.length === n,
          }
        : {
            prompt: `${story} What is ${y}'s position from the right now?`,
            ...ordOpts(rng, yRight, [b + moved - a - 1, b, n - a, moved - a + b + 1, yRight + 2]),
            solution: `${first}\nTotal = ${moved} + ${b} − 1 = ${n}.\n${y} now sits ${ord(a)} from the left. From the right = ${n} − ${a} + 1 = ${yRight}, that is ${ord(yRight)}.`,
            shortcut: `Both move the same distance, ${moved} − ${a} = ${moved - a}. So ${y}'s new position from the right is ${b} + ${moved - a} = ${yRight}.`,
            check: good && after.length - after.indexOf(y) === yRight,
          };
    },
  },
  {
    id: "between-both-ends",
    level: 2,
    skill: "Between, ranks from both ends",
    make: (rng) => {
      for (;;) {
        const n = ri(rng, 30, 50);
        const a = ri(rng, 8, 35);
        const b = ri(rng, 8, 35);
        const s = n - b + 1;
        const gap = between(a, s);
        if (a >= n || b >= n || Math.abs(a - s) < 3) continue;
        const cross = a > s;
        const [x, y] = sample(rng, NAMES, 2);
        return {
          prompt: `In a row of ${n} children, ${x} is ${ord(a)} from the left and ${y} is ${ord(b)} from the right. How many children are between them?`,
          ...opts(rng, gap, [cross ? a + b - n : n - a - b + 2, Math.abs(n - a - b), gap + 1, gap - 1, gap + 2]),
          solution: `Position of ${y} from the left = ${n} − ${b} + 1 = ${s}.\n${x} is at ${a} and ${y} is at ${s}.\nBetween = ${Math.max(a, s)} − ${Math.min(a, s)} − 1 = ${gap}.`,
          shortcut: cross ? `The counts cross (${a} + ${b} > ${n}): between = ${a} + ${b} − ${n} − 2 = ${gap}.` : `The counts do not cross: between = ${n} − (${a} + ${b}) = ${gap}.`,
          check: gap === (cross ? a + b - n - 2 : n - a - b) && fromOtherEnd(n, s) === b,
        };
      }
    },
  },
  {
    id: "five-order",
    level: 2,
    skill: "Order of five from clues",
    make: (rng) => orderQuestion(rng, 5, [1, 2, 3]),
  },
  {
    id: "least-row",
    level: 2,
    skill: "Smallest possible row",
    make: (rng) => {
      const k = ri(rng, 2, 7);
      const a = ri(rng, k + 3, k + 18);
      const b = ri(rng, k + 3, k + 18);
      const ans = a + b - k - 2;
      const [x, y] = sample(rng, NAMES, 2);
      // Try every row length and keep those where k people can stand between the two.
      const sizes = seats(150).filter((n) => a <= n && b <= n && a !== n - b + 1 && between(a, n - b + 1) === k);
      return {
        prompt: `In a row, ${x} is ${ord(a)} from the left and ${y} is ${ord(b)} from the right. There are ${k} people between them. What is the smallest possible number of people in the row?`,
        ...opts(rng, ans, [a + b + k, a + b - k, ans + 2, a + b - 1, ans - 1]),
        solution: `The row is smallest when the two counts overlap: ${y} stands to the left of ${x}.\nThen ${x}, ${y} and the ${k} people between are counted twice.\nSmallest total = ${a} + ${b} − ${k} − 2 = ${ans}.`,
        shortcut: "If both positions are at least between + 2: least = left + right − between − 2, most = left + right + between.",
        check: sizes[0] === ans,
      };
    },
  },
  {
    id: "boys-girls",
    level: 2,
    skill: "Ranks among boys and girls",
    make: (rng) => {
      for (;;) {
        const n = ri(rng, 35, 60);
        const girls = ri(rng, 14, n - 15);
        const r = ri(rng, 10, 30);
        const boysAhead = ri(rng, 3, r - 4);
        const girlsAhead = r - 1 - boysAhead;
        const after = girls - girlsAhead - 1;
        if (after < 2 || boysAhead > n - girls) continue;
        const name = pick(rng, ["Asha", "Meena", "Priya", "Divya", "Sneha", "Kavya"]);
        const list = [...Array(boysAhead).fill("B"), ...Array(girlsAhead).fill("G"), "A", ...Array(after).fill("G"), ...Array(n - girls - boysAhead).fill("B")];
        return {
          prompt: `A class has ${n} students, of whom ${girls} are girls. ${name}, a girl, ranks ${ord(r)} in the class, and ${boysAhead} boys rank above ${name}. How many girls rank below ${name}?`,
          ...opts(rng, after, [girls - girlsAhead, girls - r, n - r, after - 1, after + 2]),
          solution: `Students above ${name} = ${r} − 1 = ${r - 1}.\nGirls above = ${r - 1} − ${boysAhead} = ${girlsAhead}.\nGirls below = ${girls} − ${girlsAhead} − 1 = ${after}.`,
          shortcut: `Do not forget to take ${name} out of the number of girls.`,
          check: list.length === n && list.filter((c) => c !== "B").length === girls && list.indexOf("A") === r - 1 && list.slice(r).filter((c) => c === "G").length === after,
        };
      }
    },
  },
  {
    id: "day-order",
    level: 2,
    skill: "Putting days in order",
    make: (rng) => {
      for (;;) {
        const names = sample(rng, NAMES, 5);
        const hidden = pick(rng, PERMS[5]);
        const event = pick(rng, ["interview", "exam", "presentation", "driving test"]);
        const clues: Clue[] = [];
        for (let a = 0; a < 5; a++) {
          clues.push({ text: `${names[a]}'s ${event} is not on ${DAYS[(hidden[a] + 1 + (a % 4)) % 5]}.`, ok: (p) => p[a] !== (hidden[a] + 1 + (a % 4)) % 5 });
          for (let b = 0; b < 5; b++) {
            if (hidden[b] === hidden[a] + 1) clues.push({ text: `${names[b]}'s ${event} is on the day just after ${names[a]}'s.`, ok: (p) => p[b] === p[a] + 1 });
            if (hidden[b] > hidden[a] + 1) clues.push({ text: `${names[a]}'s ${event} is before ${names[b]}'s.`, ok: (p) => p[a] < p[b] });
          }
        }
        const used = fix(5, shuffle(rng, clues));
        if (!used) continue;
        const d = ri(rng, 0, 4);
        const who = hidden.indexOf(d);
        const askDay = rng() < 0.5;
        const left = fitting(5, used);
        const table = names
          .slice()
          .sort((a, b) => hidden[names.indexOf(a)] - hidden[names.indexOf(b)])
          .map((x, i) => `${DAYS[i].slice(0, 3)} ${x}`)
          .join(", ");
        const prompt = `Five people, ${names.join(", ")}, have their ${event}s on five different days, Monday to Friday, one each day.\n${shuffle(rng, used).map((c) => c.text).join("\n")}\n${askDay ? `On which day is ${names[who]}'s ${event}?` : `Whose ${event} is on ${DAYS[d]}?`}`;
        return {
          prompt,
          ...(askDay
            ? textOpts(rng, DAYS[d], shuffle(rng, DAYS.slice(0, 5).filter((x) => x !== DAYS[d])))
            : textOpts(rng, names[who], shuffle(rng, names.filter((_, i) => i !== who)))),
          solution: `${used.some((c) => c.text.includes("just after")) ? 'Put the "just after" pairs together first, then fit the other clues.' : "Use the clues to cross out the days each person cannot take."}\nOnly one plan fits: ${table}.\nAnswer: ${askDay ? DAYS[d] : names[who]}`,
          shortcut: used.some((c) => c.text.includes("just after")) ? "Draw five boxes for the days and place the joined pairs first." : "Draw five boxes for the days and cross out what each clue rules out.",
          check: left.length === 1 && (askDay ? DAYS[left[0][who]] === DAYS[d] : left[0].indexOf(d) === who),
        };
      }
    },
  },
  {
    id: "after-leaving",
    level: 2,
    skill: "Position after some people leave",
    make: (rng) => {
      const a = ri(rng, 12, 30);
      const b = ri(rng, 12, 30);
      const k = ri(rng, 2, 8);
      const m = ri(rng, 2, 8);
      const name = pick(rng, NAMES);
      const n = a + b - 1;
      const total = n - k - m;
      const left = a - k;
      const askTotal = rng() < 0.5;
      const row = seats(n).map((s) => (s === a ? "me" : "x"));
      const now = row.slice(k, n - m);
      return {
        prompt: `${name} is ${ord(a)} from the left and ${ord(b)} from the right in a row. Then ${k} people from the left end and ${m} people from the right end leave. ${askTotal ? "How many people remain in the row?" : `What is ${name}'s position from the left now?`}`,
        ...(askTotal ? opts(rng, total, [a + b - k - m, n - k, n + k + m, total - 2]) : ordOpts(rng, left, [a - m, a - k - m, a, left + 1, left - 1])),
        solution: askTotal
          ? `At first, total = ${a} + ${b} − 1 = ${n}.\nAfter they leave: ${n} − ${k} − ${m} = ${total}.`
          : `Only the people who leave from the left change the position from the left.\n${a} − ${k} = ${left}.\nSo ${name} is now ${ord(left)} from the left.`,
        shortcut: askTotal ? "Total = left position + right position − 1. Then take away everyone who leaves." : "Position from one end changes only when people leave from that end.",
        check: askTotal ? now.length === total : now.indexOf("me") + 1 === left,
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "swap-between",
    level: 3,
    skill: "Swap, then people between",
    make: (rng) => {
      const a = ri(rng, 6, 16);
      const b = ri(rng, 8, 20);
      const gap = ri(rng, 3, 12);
      const moved = a + gap + 1;
      const n = moved + b - 1;
      const [x, y] = sample(rng, NAMES, 2);
      const askLeft = rng() < 0.5;
      const yLeft = moved;
      const good = fromOtherEnd(n, yLeft) === b && between(a, yLeft) === gap;
      return {
        prompt: `In a row, ${x} is ${ord(a)} from the left and ${y} is ${ord(b)} from the right. After they swap places, ${x} is ${ord(moved)} from the left. ${askLeft ? `How many people are between ${x} and ${y}?` : `Before the swap, how many people were to the right of ${x}?`}`,
        ...(askLeft ? opts(rng, gap, [moved - a, gap - 1, gap + 2, moved - b, gap + 1]) : opts(rng, n - a, [n - a + 1, n - moved, a + b - 1, n - a - 1, n])),
        solution: askLeft
          ? `${x} takes ${y}'s old seat, so ${y} was ${ord(moved)} from the left.\nBetween = ${moved} − ${a} − 1 = ${gap}.`
          : `${x} takes ${y}'s old seat, which is ${ord(moved)} from the left and ${ord(b)} from the right.\nTotal = ${moved} + ${b} − 1 = ${n}.\nTo the right of ${x} at first: ${n} − ${a} = ${n - a}.`,
        shortcut: "A swap does not change the two seats. It only tells you a second position for one of them.",
        check: good && (askLeft || seats(n).filter((s) => s > a).length === n - a),
      };
    },
  },
  {
    id: "seven-order",
    level: 3,
    skill: "Order of seven from clues",
    make: (rng) => orderQuestion(rng, 7, [1, 2, 3, 4, 5]),
  },
  {
    id: "fewest-most",
    level: 3,
    skill: "Fewest and most people",
    make: (rng) => {
      const k = ri(rng, 2, 8);
      const a = ri(rng, k + 3, k + 16);
      const b = ri(rng, k + 3, k + 16);
      const low = a + b - k - 2;
      const high = a + b + k;
      const [x, y] = sample(rng, NAMES, 2);
      const sizes = seats(150).filter((n) => a <= n && b <= n && a !== n - b + 1 && between(a, n - b + 1) === k);
      const pair = (p: number, q: number) => `${p} and ${q}`;
      return {
        prompt: `In a row, ${x} is ${ord(a)} from the left and ${y} is ${ord(b)} from the right, with exactly ${k} people between them. What are the smallest and the largest possible numbers of people in the row?`,
        ...textOpts(rng, pair(low, high), [pair(a + b - k, high), pair(low, a + b + k - 1), pair(a + b - 1, high), pair(low + 1, high + 1), pair(a + b - k, a + b + k - 2), pair(low, a + b)]),
        solution: `Largest: the counts do not overlap, so total = ${a} + ${k} + ${b} = ${high}.\nSmallest: the counts overlap, so total = ${a} + ${b} − ${k} − 2 = ${low}.\nAnswer: ${pair(low, high)}`,
        shortcut: "Add the gap when the counts stay apart. Take away gap + 2 when they cross.",
        check: sizes.length === 2 && sizes[0] === low && sizes[1] === high,
      };
    },
  },
  {
    id: "neither-end",
    level: 3,
    skill: "Neither highest nor lowest",
    make: (rng) =>
      orderQuestion(rng, 6, [0, 5, 1, 4], (names, hidden, at) => {
        const i = pick(rng, names.map((_, j) => j).filter((j) => hidden[j] > 0 && hidden[j] < 5));
        return { text: `${names[i]} is neither the ${at.top} nor the ${at.bottom}.`, ok: (p) => p[i] > 0 && p[i] < 5 };
      }),
  },
  {
    id: "extra-fact",
    level: 3,
    skill: "Which fact settles the order",
    make: (rng) => {
      for (;;) {
        const at = pick(rng, ATTRS);
        const names = sample(rng, NAMES, 5);
        const hidden = pick(rng, PERMS[5]);
        const all = shuffle(rng, comparisons(rng, names, hidden, at));
        const full = fix(5, all);
        if (!full || full.length < 3) continue;
        const clues = full.slice(1);
        const open = fitting(5, clues, 7);
        if (open.length < 2 || open.length > 6) continue;
        // Every possible new comparison, true or not: does it leave exactly one order?
        const facts = names.flatMap((x, a) =>
          names.flatMap((y, b) => (a === b ? [] : [{ text: `${x} ${at.more} ${y}.`, left: open.filter((p) => p[a] < p[b]).length }])),
        );
        const settles = facts.filter((f) => f.left === 1);
        // A wrong option adds something new and possible, but still leaves more than one order.
        const useless = facts.filter((f) => f.left >= 2 && f.left < open.length);
        if (!settles.length || useless.length < 4) continue;
        const right = pick(rng, settles);
        const wrong = sample(rng, useless, 4);
        const winner = open.filter((p) => {
          const [x, y] = right.text.slice(0, -1).split(` ${at.more} `);
          return p[names.indexOf(x)] < p[names.indexOf(y)];
        });
        return {
          prompt: `Five friends, ${names.join(", ")}, are compared, and no two are equal.\n${clues.map((c) => c.text).join("\n")}\nWhich one more fact is enough to fix the whole order?`,
          ...textOpts(rng, right.text, wrong.map((f) => f.text)),
          solution: `The clues given still allow ${open.length} different orders.\nThe fact "${right.text}" leaves only one (${at.unit}): ${orderText(winner[0], names)}.\nAnswer: ${right.text}`,
          shortcut: "Join the clues and see which places are still open. The right fact leaves only one possible order.",
          check: winner.length === 1 && wrong.every((f) => f.left !== 1),
        };
      }
    },
  },
  {
    id: "class-rank",
    level: 3,
    skill: "Boys' ranks into a class rank",
    make: (rng) => {
      const a = ri(rng, 6, 18);
      const b = ri(rng, 6, 18);
      const girls = ri(rng, 12, 25);
      const k = ri(rng, 3, girls - 3);
      const name = pick(rng, ["Ravi", "Arjun", "Imran", "Rahul", "Vikram", "Manoj"]);
      const boys = a + b - 1;
      const n = boys + girls;
      const top = a + k;
      const bottom = b + girls - k;
      const askTop = rng() < 0.5;
      const list = [...Array(a - 1).fill("B"), ...Array(k).fill("G"), "me", ...Array(girls - k).fill("G"), ...Array(b - 1).fill("B")];
      const ans = askTop ? top : bottom;
      return {
        prompt: `${name}, a boy, is ${ord(a)} from the top and ${ord(b)} from the bottom among the boys of a class. The class also has ${girls} girls, and ${k} of them rank above ${name}. What is ${name}'s rank from the ${askTop ? "top" : "bottom"} in the whole class?`,
        ...ordOpts(rng, ans, askTop ? [a + girls - k, a, a + girls, top + 1, top - 1] : [b + k, b, b + girls, bottom + 1, bottom - 1]),
        solution: askTop
          ? `Students above ${name}: ${a} − 1 boys and ${k} girls.\nRank from the top = ${a} + ${k} = ${top}, that is ${ord(top)}.`
          : `Girls below ${name} = ${girls} − ${k} = ${girls - k}.\nRank from the bottom = ${b} + ${girls - k} = ${bottom}, that is ${ord(bottom)}.`,
        shortcut: "Class rank = rank among boys + girls on that side.",
        check: list.length === n && (askTop ? list.indexOf("me") + 1 : list.length - list.indexOf("me")) === ans,
      };
    },
  },
  {
    id: "height-and-age",
    level: 3,
    skill: "Height and age together",
    make: (rng) => {
      const [height, age] = ATTRS;
      for (;;) {
        const names = sample(rng, NAMES, 4);
        const tall = pick(rng, PERMS[4]);
        const old = pick(rng, PERMS[4]);
        // One ladder is complete. The other has a gap that only the linking clue fills.
        const askAge = rng() < 0.5;
        const [first, second] = askAge ? [height, age] : [age, height];
        const [one, two] = askAge ? [tall, old] : [old, tall];
        const full = fix(4, shuffle(rng, comparisons(rng, names, one, first)));
        const whole = fix(4, shuffle(rng, comparisons(rng, names, two, second)));
        if (!full || !whole || whole.length < 3) continue;
        const part = whole.slice(1);
        const i = ri(rng, 0, 3);
        const linked: Clue = { text: "", ok: (p) => p[i] === two[i] };
        if (fitting(4, [...part, linked]).length !== 1) continue;
        const k = pick(rng, [0, 3]);
        // The link must not name the person asked about.
        if (two[i] === k) continue;
        const who = two.indexOf(k);
        // Without the link, the person asked about must still be open.
        if (new Set(fitting(4, part, 24).map((p) => p.indexOf(k))).size < 2) continue;
        const linkText = `The ${nthName(first, 4, one[i])} of them is the ${nthName(second, 4, two[i])}.`;
        const label = nthName(second, 4, k);
        // Try all 24 × 24 pairs of orders against every clue.
        const answers = new Set<number>();
        for (const x of PERMS[4]) {
          if (!full.every((c) => c.ok(x))) continue;
          for (const y of PERMS[4]) if (y[x.indexOf(one[i])] === two[i] && part.every((c) => c.ok(y))) answers.add(y.indexOf(k));
        }
        return {
          prompt: `Four friends, ${names.join(", ")}, differ in height and in age.\n${shuffle(rng, [...full, ...part])
            .map((c) => c.text)
            .join("\n")}\n${linkText}\nWho is the ${label}?`,
          ...textOpts(rng, names[who], shuffle(rng, names.filter((_, x) => x !== who)).concat("Cannot be determined")),
          solution: `One set of clues gives a complete ladder (${first.unit}): ${orderText(one, names)}.\nSo the ${nthName(first, 4, one[i])} is ${names[i]}, and the last clue makes ${names[i]} the ${nthName(second, 4, two[i])}.\nThe other clues then fit only one ladder (${second.unit}): ${orderText(two, names)}.\nAnswer: ${names[who]}`,
          shortcut: "Finish the ladder that has enough clues first, then carry the linked name to the other ladder.",
          check: answers.size === 1 && answers.has(who),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/order-ranking" bank={bank} />;
}
