"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { near, num, opts, pick, ri, sample, shuffle, textOpts, unit, type Rng, type Template } from "@/lib/practice";

/* Directions are numbers 0 to 7 going clockwise from north. A walk lives on a grid: x is east, y is north. */
const DIRS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const STEP = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
];
const MAIN = [0, 2, 4, 6];
type Pt = [number, number];

const wrap = (d: number) => ((d % 8) + 8) % 8;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const name = (d: number) => cap(DIRS[wrap(d)]);
/** Direction of a point seen from another: exact for the eight main lines, otherwise the quarter it lies in. */
const dirOf = (dx: number, dy: number) => STEP.findIndex(([x, y]) => x === Math.sign(dx) && y === Math.sign(dy));
/** The same from the compass bearing, used by the checks. */
function bearing(dx: number, dy: number): number {
  const deg = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
  if (dx !== 0 && dy !== 0) return 2 * Math.floor(deg / 90) + 1;
  return Math.round(deg / 45) % 8;
}
/** Walk by adding up each leg. A diagonal leg of length k means k east-or-west and k north-or-south. */
const go = (from: Pt, d: number, k: number): Pt => [from[0] + STEP[wrap(d)][0] * k, from[1] + STEP[wrap(d)][1] * k];
/** Turn a vector right (clockwise) or left by a quarter turn: a second way of following turns. */
const turnVec = ([x, y]: Pt, right: boolean): Pt => (right ? [y, -x] : [-y, x]);
const dist = ([x, y]: Pt) => Math.hypot(x, y);
const allDirs = (rng: Rng, right: number, slips: number[]) =>
  textOpts(rng, name(right), [...slips, ...shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7])].map(name));
/** "13 m, north-east" style options. */
function withDir(rng: Rng, r: number, d: number, otherR: number[]) {
  const t = (x: number, e: number) => `${num(x)} m, ${DIRS[wrap(e)]}`;
  return textOpts(rng, t(r, d), [t(r, d + 4), ...shuffle(rng, [t(otherR[0], d), t(r, d + 2), t(r, d + 6), t(otherR[1], d), t(otherR[0], d + 4)])]);
}
const NAMES = ["Ravi", "Sneha", "Imran", "Kavya", "Arjun", "Meena", "Farhan", "Divya", "Suresh", "Anita"];
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [9, 12, 15],
];
/** A right triangle: two legs (in either order) and the slanted side. */
function triple(rng: Rng): [number, number, number] {
  const [a, b, c] = pick(rng, TRIPLES);
  const k = pick(rng, [1, 1, 2]);
  return rng() < 0.5 ? [a * k, b * k, c * k] : [b * k, a * k, c * k];
}

type Leg = { right: boolean; d: number; len: number };
/** Turns start facing and walk lengths into legs with their directions. */
function path(start: number, lens: number[], turns: boolean[]): Leg[] {
  let d = start;
  return lens.map((len, i) => {
    if (i > 0) d = wrap(d + (turns[i - 1] ? 2 : -2));
    return { right: i > 0 && turns[i - 1], d, len };
  });
}
const end = (legs: Leg[], from: Pt = [0, 0]) => legs.reduce((p, l) => go(p, l.d, l.len), from);
/** The same walk by rotating a heading vector at each turn. */
function replay(start: number, legs: Leg[]): Pt {
  let h = STEP[start] as Pt;
  let p: Pt = [0, 0];
  legs.forEach((l, i) => {
    if (i > 0) h = turnVec(h, l.right);
    p = [p[0] + h[0] * l.len, p[1] + h[1] * l.len];
  });
  return p;
}
const story = (legs: Leg[]) =>
  legs.map((l, i) => (i === 0 ? `walks ${l.len} m` : `turns ${l.right ? "right" : "left"} and walks ${l.len} m`)).join(", then ");
const trace = (legs: Leg[]) => legs.map((l) => `${l.len} m ${DIRS[l.d]}`).join(", ");
const totals = ([x, y]: Pt) =>
  `${x === 0 ? "no distance east or west" : `${Math.abs(x)} m ${x > 0 ? "east" : "west"}`} and ${y === 0 ? "no distance north or south" : `${Math.abs(y)} m ${y > 0 ? "north" : "south"}`}`;
const pyth = (x: number, y: number) => `√(${Math.abs(x)}² + ${Math.abs(y)}²) = ${num(Math.hypot(x, y))}`;

/** A walk of four or five legs that ends `p` east-or-west and `q` north-or-south of the start. */
function walkTo(rng: Rng, start: number, legsWanted: number): { legs: Leg[]; at: Pt; r: number } {
  for (;;) {
    const [p, q, r] = triple(rng);
    const lens = Array.from({ length: legsWanted }, () => ri(rng, 2, 30));
    const turns = Array.from({ length: legsWanted - 1 }, () => rng() < 0.5);
    // Fix the last two legs so that the walk ends exactly on the chosen triangle.
    const at: Pt = [p * pick(rng, [1, -1]), q * pick(rng, [1, -1])];
    const legs = path(start, lens, turns);
    const [a, b] = [legs[legsWanted - 2], legs[legsWanted - 1]];
    const before = end(legs.slice(0, -2));
    const need: Pt = [at[0] - before[0], at[1] - before[1]];
    const along = (l: Leg) => need[0] * STEP[l.d][0] + need[1] * STEP[l.d][1];
    a.len = along(a);
    b.len = along(b);
    if (a.len < 2 || b.len < 2 || a.len > 40 || b.len > 40) continue;
    return { legs, at, r };
  }
}

/** A clock hand's direction when the 12 mark of the watch points to `twelve` (in degrees from north). */
const TIMES = [
  { t: "1:30", hour: 45, minute: 180 },
  { t: "4:30", hour: 135, minute: 180 },
  { t: "7:30", hour: 225, minute: 180 },
  { t: "10:30", hour: 315, minute: 180 },
  { t: "3:00", hour: 90, minute: 0 },
  { t: "6:00", hour: 180, minute: 0 },
  { t: "9:00", hour: 270, minute: 0 },
];

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "facing-after-turns",
    level: 1,
    skill: "Direction faced after turns",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const start = pick(rng, MAIN);
      const turns = [0, 1, 2].map(() => pick(rng, [2, -2, 4]));
      const said = turns.map((t) => (t === 4 ? "turns about to face the opposite way" : `turns ${t > 0 ? "right" : "left"}`));
      const seen: number[] = [start];
      turns.forEach((t) => seen.push(wrap(seen[seen.length - 1] + t)));
      const final = seen[3];
      let v = STEP[start] as Pt;
      for (const t of turns) v = t === 4 ? [-v[0], -v[1]] : turnVec(v, t > 0);
      return {
        prompt: `${who} stands facing ${DIRS[start]}. ${who} ${said[0]}, then ${said[1]}, then ${said[2]}. Which way does ${who} face now?`,
        ...allDirs(rng, final, [final + 4, final + 2, final + 6, start]),
        solution: `Follow one turn at a time: ${seen.map((d) => name(d)).join(" → ")}.\nSo the answer is ${name(final)}.`,
        shortcut: `Right is clockwise and left is anticlockwise. A right turn and a left turn cancel each other.`,
        check: dirOf(v[0], v[1]) === final,
      };
    },
  },
  {
    id: "right-angle-walk",
    level: 1,
    skill: "Distance on a right-angle path",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const [p, q, r] = triple(rng);
      const start = pick(rng, MAIN);
      const legs = path(start, [p, q], [rng() < 0.5]);
      const at = end(legs);
      return {
        prompt: `${who} faces ${DIRS[start]}, ${story(legs)}. How far is ${who} from the starting point?`,
        ...opts(rng, r, [p + q, Math.abs(p - q), r + 1, r - 1, r + 3], unit("m")),
        solution: `The walk is ${trace(legs)}.\nThe two legs are at a right angle.\nDistance = ${pyth(p, q)} m, that is ${r} m.`,
        shortcut: `Spot the triple: ${p}, ${q}, ${r}.`,
        check: near(dist(replay(start, legs)), r) && near(dist(at), r),
      };
    },
  },
  {
    id: "opposite-bearing",
    level: 1,
    skill: "Reverse direction between two places",
    make: (rng) => {
      const [a, b] = sample(rng, ["the school", "the temple", "the post office", "the bank", "the park", "the market", "the bus stand", "the library"], 2);
      const d = ri(rng, 0, 7);
      const other = wrap(d + 4);
      return {
        prompt: `On a map, ${a} is to the ${DIRS[d]} of ${b}. In which direction is ${b} from ${a}?`,
        ...allDirs(rng, other, [d, d + 2, d + 6, d + 3, d + 5]),
        solution: `Looking back reverses both parts of the direction.\nThe opposite of ${DIRS[d]} is ${DIRS[other]}.\nSo the answer is ${name(other)}.`,
        shortcut: `North swaps with south and east swaps with west.`,
        check: bearing(-STEP[d][0], -STEP[d][1]) === other,
      };
    },
  },
  {
    id: "shadow-side",
    level: 1,
    skill: "Where a shadow falls",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const morning = rng() < 0.5;
      const facing = pick(rng, MAIN);
      const shadow = morning ? 6 : 2;
      const sides = ["In front", "To the right", "Behind", "To the left"];
      const right = sides[wrap(shadow - facing) / 2];
      const sunX = morning ? 1 : -1;
      const s: Pt = [-sunX, 0];
      let v = STEP[facing] as Pt;
      let k = 0;
      while (v[0] !== s[0] || v[1] !== s[1]) {
        v = turnVec(v, true);
        k++;
      }
      return {
        prompt: `One ${morning ? "morning just after sunrise" : "evening just before sunset"}, ${who} stands facing ${DIRS[facing]}. On which side of ${who} does the shadow fall?`,
        ...textOpts(rng, right, shuffle(rng, sides.filter((x) => x !== right))),
        solution: `In the ${morning ? "morning the sun is in the east" : "evening the sun is in the west"}, so the shadow falls to the ${DIRS[shadow]}.\nFor a person facing ${DIRS[facing]}, ${DIRS[shadow]} is ${right.toLowerCase()}.\nSo the answer is: ${right}.`,
        shortcut: `Morning shadow points west, evening shadow points east.`,
        check: sides[k] === right,
      };
    },
  },
  {
    id: "line-walk",
    level: 1,
    skill: "Walking back and forth on one line",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const d = pick(rng, MAIN);
      const a = ri(rng, 12, 40);
      const b = ri(rng, 3, a - 3);
      const c = ri(rng, 2, 20);
      const net = a - b + c;
      const at = go(go(go([0, 0], d, a), d + 4, b), d, c);
      return {
        prompt: `${who} walks ${a} m towards the ${DIRS[d]}, then ${b} m towards the ${DIRS[wrap(d + 4)]}, and then ${c} m towards the ${DIRS[d]}. How far is ${who} from the start?`,
        ...opts(rng, net, [a + b + c, a - b, Math.abs(a - b - c), a + b - c, net + 2], unit("m")),
        solution: `Count ${DIRS[d]} as plus and ${DIRS[wrap(d + 4)]} as minus.\n${a} − ${b} + ${c} = ${net}.\nSo ${who} is ${net} m from the start.`,
        shortcut: `Walks on one line only add or subtract. No Pythagoras needed.`,
        check: near(dist(at), net),
      };
    },
  },
  {
    id: "turn-angle",
    level: 1,
    skill: "Turn measured in degrees",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const a = ri(rng, 0, 7);
      const gap = ri(rng, 1, 7);
      const b = wrap(a + gap);
      const clockwise = rng() < 0.5;
      const deg = (clockwise ? gap : 8 - gap) * 45;
      return {
        prompt: `${who} faces ${DIRS[a]} and turns ${clockwise ? "clockwise" : "anticlockwise"} until facing ${DIRS[b]}. Through what angle does ${who} turn, if the turn is less than one full circle?`,
        ...opts(rng, deg, [360 - deg, deg + 45, deg - 45, deg + 90, deg - 90], (n) => `${num(n)}°`),
        solution: `The 8 directions are 45° apart.\nGoing ${clockwise ? "clockwise" : "anticlockwise"} from ${DIRS[a]} to ${DIRS[b]} takes ${deg / 45} of these steps.\n${deg / 45} × 45 = ${deg}, so the turn is ${deg}°.`,
        shortcut: `A clockwise turn and an anticlockwise turn to the same direction add up to 360°.`,
        check: wrap(a + (clockwise ? 1 : -1) * (deg / 45)) === b && deg > 0 && deg < 360,
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "four-leg-distance",
    level: 2,
    skill: "Distance after four legs",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const start = pick(rng, MAIN);
      const { legs, at, r } = walkTo(rng, start, 4);
      const all = legs.reduce((s, l) => s + l.len, 0);
      return {
        prompt: `${who} faces ${DIRS[start]}, ${story(legs)}. How far is ${who} from the starting point?`,
        ...opts(rng, r, [Math.abs(at[0]) + Math.abs(at[1]), Math.max(Math.abs(at[0]), Math.abs(at[1])), r + 2, r - 2, all], unit("m")),
        solution: `The walk is ${trace(legs)}.\nAfter cancelling opposite walks, ${who} is ${totals(at)} of the start.\nDistance = ${pyth(at[0], at[1])} m, that is ${r} m.`,
        shortcut: `Keep two totals only: east−west and north−south.`,
        check: near(dist(replay(start, legs)), r),
      };
    },
  },
  {
    id: "direction-from-start",
    level: 2,
    skill: "Direction from the start",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const start = pick(rng, MAIN);
      const { legs, at } = walkTo(rng, start, 4);
      const d = dirOf(at[0], at[1]);
      const p = replay(start, legs);
      return {
        prompt: `${who} faces ${DIRS[start]}, ${story(legs)}. In which direction is ${who} now from the starting point?`,
        ...allDirs(rng, d, [d + 4, d + 2, d + 6, legs[3].d]),
        solution: `The walk is ${trace(legs)}.\nIn total ${who} is ${totals(at)} of the start.\nSo the direction is ${name(d)}.`,
        shortcut: `Draw the legs with north at the top, then compare the end point with the start.`,
        check: bearing(p[0], p[1]) === d,
      };
    },
  },
  {
    id: "watch-hands",
    level: 2,
    skill: "Watch hands and directions",
    make: (rng) => {
      const time = pick(rng, TIMES);
      const give = rng() < 0.5 ? "hour" : "minute";
      const ask = give === "hour" ? "minute" : "hour";
      const known = ri(rng, 0, 7);
      const twelve = wrap(known - time[give] / 45);
      const answer = wrap(twelve + time[ask] / 45);
      return {
        prompt: `A watch lies flat on a table and shows ${time.t}. Its ${give} hand points towards the ${DIRS[known]}. In which direction does its ${ask} hand point?`,
        ...allDirs(rng, answer, [answer + 4, twelve, answer + 2, answer + 6, time[ask] / 45]),
        solution: `At ${time.t} the hour hand is ${time.hour}° and the minute hand is ${time.minute}° clockwise from 12.\nSo the ${ask} hand is ${(time[ask] - time[give] + 360) % 360}° clockwise from the ${give} hand.\nTurning that much from ${DIRS[known]} gives ${name(answer)}.`,
        shortcut: `Find the angle between the two hands, then turn that much from the known direction.`,
        check: wrap(known + ((time[ask] - time[give] + 360) % 360) / 45) === answer,
      };
    },
  },
  {
    id: "rotated-map",
    level: 2,
    skill: "A map with renamed directions",
    make: (rng) => {
      const from = ri(rng, 0, 7);
      const to = wrap(from + ri(rng, 1, 7));
      const asked = wrap(from + ri(rng, 1, 7));
      const shift = wrap(to - from);
      const answer = wrap(asked + shift);
      const angle = (d: number) => d * 45;
      return {
        prompt: `On a new map every direction is turned by the same angle, so that ${DIRS[from]} is now called ${DIRS[to]}. What is ${DIRS[asked]} now called?`,
        ...allDirs(rng, answer, [asked - shift, answer + 4, answer + 2, answer + 6, asked]),
        solution: `From ${DIRS[from]} to ${DIRS[to]} is a turn of ${shift * 45}° clockwise.\nTurn ${DIRS[asked]} by ${shift * 45}° clockwise in the same way.\nIt becomes ${name(answer)}.`,
        shortcut: `Keep the angle between the two old directions: it stays the same after the change.`,
        check: (angle(answer) - angle(to) + 360) % 360 === (angle(asked) - angle(from) + 360) % 360,
      };
    },
  },
  {
    id: "two-walkers",
    level: 2,
    skill: "Two people walking apart",
    make: (rng) => {
      const [a, b] = sample(rng, NAMES, 2);
      for (;;) {
        const [p, q, r] = triple(rng);
        if (p < 4 || q < 4) continue;
        const up = ri(rng, 2, q - 2);
        const down = q - up;
        const right = ri(rng, 2, p - 2);
        const left = p - right;
        const d = pick(rng, MAIN);
        const first = path(d, [up, right], [true]);
        const second = path(wrap(d + 4), [down, left], [true]);
        const x = end(first);
        const y = end(second);
        const u = replay(d, first);
        const v = replay(wrap(d + 4), second);
        return {
          prompt: `${a} and ${b} start from the same point. ${a} walks ${up} m towards the ${DIRS[d]}, turns right and walks ${right} m. ${b} walks ${down} m towards the ${DIRS[wrap(d + 4)]}, turns right and walks ${left} m. How far apart are they now?`,
          ...opts(rng, r, [p + q, Math.round(Math.hypot(right - left, up - down)) || r + 4, r + 2, r - 2, Math.max(p, q)], unit("m")),
          solution: `Their first walks are in opposite directions, so along that line they are ${up} + ${down} = ${q} m apart.\nBoth turn right while facing opposite ways, so they also move apart sideways: ${right} + ${left} = ${p} m.\nDistance = ${pyth(p, q)} m, that is ${r} m.`,
          shortcut: `Opposite starts and the same turn mean both gaps add.`,
          check: near(Math.hypot(u[0] - v[0], u[1] - v[1]), r) && near(Math.hypot(x[0] - y[0], x[1] - y[1]), r),
        };
      }
    },
  },
  {
    id: "shadow-facing",
    level: 2,
    skill: "Facing direction from a shadow",
    make: (rng) => {
      const [a, b] = sample(rng, NAMES, 2);
      const morning = rng() < 0.5;
      const side = pick(rng, [0, 1, 2, 3]);
      const words = ["straight in front", "to the right", "straight behind", "to the left"];
      const shadow = morning ? 6 : 2;
      // Person b's shadow is on `side` of b; a stands face to face with b.
      const bFacing = wrap(shadow - 2 * side);
      const aFacing = wrap(bFacing + 4);
      const askA = rng() < 0.5;
      const answer = askA ? aFacing : bFacing;
      let v = STEP[answer] as Pt;
      if (askA) v = [-v[0], -v[1]];
      for (let i = 0; i < side; i++) v = turnVec(v, true);
      return {
        prompt: `One ${morning ? "morning" : "evening"}, ${a} and ${b} stand face to face. ${b} sees that ${b}'s own shadow falls ${words[side]} of ${b}. Which direction is ${askA ? a : b} facing?`,
        ...allDirs(rng, answer, [answer + 4, answer + 2, answer + 6, shadow]),
        solution: `In the ${morning ? "morning" : "evening"} the shadow falls to the ${DIRS[shadow]}.\n${DIRS[shadow] === "west" ? "West" : "East"} is ${words[side]} of ${b}, so ${b} faces ${DIRS[bFacing]}.\n${askA ? `${a} faces the opposite way: ${name(aFacing)}.` : `So the answer is ${name(bFacing)}.`}`,
        shortcut: `Fix the shadow first (morning west, evening east), then place the person around it.`,
        check: v[0] === (morning ? -1 : 1) && v[1] === 0,
      };
    },
  },
  {
    id: "first-direction",
    level: 2,
    skill: "Finding the starting direction",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const turns = Array.from({ length: ri(rng, 3, 4) }, () => pick(rng, [2, -2, 2, -2, 1, -1, 3, -3]));
      const finalDir = ri(rng, 0, 7);
      const total = turns.reduce((s, t) => s + t, 0);
      const start = wrap(finalDir - total);
      const said = turns.map((t) => `${Math.abs(t) * 45}° ${t > 0 ? "clockwise" : "anticlockwise"}`);
      const back = [...turns].reverse().reduce((d, t) => wrap(d - t), finalDir);
      return {
        prompt: `${who} turns ${said.join(", then ")}, and is now facing ${DIRS[finalDir]}. Which direction did ${who} face at the start?`,
        ...allDirs(rng, start, [finalDir + total, start + 4, start + 2, start + 6, finalDir]),
        solution: `Count clockwise turns as plus and anticlockwise as minus.\nThe net turn is ${Math.abs(total) * 45}° ${total < 0 ? "anticlockwise" : "clockwise"}.\nUndo it from ${DIRS[finalDir]}: the start was ${name(start)}.`,
        shortcut: `Work backwards: turn the net angle the opposite way.`,
        check: back === start && turns.reduce((d, t) => wrap(d + t), start) === finalDir,
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "placed-points",
    level: 3,
    skill: "Points placed by statements",
    make: (rng) => {
      for (;;) {
        const [p, q, r] = triple(rng);
        const [u, v] = [ri(rng, 2, 14), ri(rng, 2, 14)];
        const sx = pick(rng, [1, -1]);
        const sy = pick(rng, [1, -1]);
        // B is u east-or-west of A, C is v+q north-or-south of B, D is w beside C, E is v from D.
        const w = u + p;
        const up = q + v;
        const a: Pt = [0, 0];
        const b: Pt = [-sx * u, 0];
        const c: Pt = [b[0], sy * up];
        const d: Pt = [c[0] + sx * w, c[1]];
        const e: Pt = [d[0], d[1] - sy * v];
        const ew = (s: number) => (s > 0 ? "east" : "west");
        const ns = (s: number) => (s > 0 ? "north" : "south");
        const dir = dirOf(e[0] - a[0], e[1] - a[1]);
        if (dist([e[0], e[1]]) !== r) continue;
        const east = sx * (w - u);
        const north = sy * (up - v);
        return {
          prompt: `Point B is ${u} m to the ${ew(-sx)} of point A. Point C is ${up} m to the ${ns(sy)} of B. Point D is ${w} m to the ${ew(sx)} of C. Point E is ${v} m to the ${ns(-sy)} of D. What is the distance and direction of E from A?`,
          ...withDir(rng, r, dir, [p + q, r + 2]),
          solution: `East or west: ${w} − ${u} = ${p}, so E is ${p} m to the ${ew(sx)} of A.\nNorth or south: ${up} − ${v} = ${q}, so E is ${q} m to the ${ns(sy)} of A.\nDistance = ${pyth(p, q)} m, so the answer is ${r} m, ${DIRS[dir]}.`,
          shortcut: `Add the east-west moves and the north-south moves separately.`,
          check: bearing(east, north) === dir && near(Math.hypot(east, north), r),
        };
      }
    },
  },
  {
    id: "diagonal-legs",
    level: 3,
    skill: "Walks with 45° turns",
    make: (rng) => {
      const who = pick(rng, NAMES);
      for (;;) {
        const [p, q, r] = triple(rng);
        if (p < 4 || q < 4) continue;
        const k = ri(rng, 2, Math.min(p, q) - 2);
        const start = pick(rng, MAIN);
        const turn = pick(rng, [1, -1]);
        const word = turn > 0 ? "right" : "left";
        const d2 = wrap(start + turn);
        const d3 = wrap(start + 2 * turn);
        const at = go(go(go([0, 0], start, q - k), d2, k), d3, p - k);
        // The same walk with a trigonometry step for every leg.
        let x = 0;
        let y = 0;
        for (const [d, len] of [
          [start, q - k],
          [d2, k * Math.SQRT2],
          [d3, p - k],
        ]) {
          x += len * Math.sin((d * Math.PI) / 4);
          y += len * Math.cos((d * Math.PI) / 4);
        }
        const dir = dirOf(at[0], at[1]);
        return {
          prompt: `${who} faces ${DIRS[start]} and walks ${q - k} m, turns 45° to the ${word} and walks ${k}√2 m, then turns another 45° to the ${word} and walks ${p - k} m. How far is ${who} from the start, and in which direction?`,
          ...withDir(rng, r, dir, [p + q - k, r + 2]),
          solution: `The ${k}√2 m slanted walk (${DIRS[d2]}) is the same as ${k} m ${DIRS[start]} plus ${k} m ${DIRS[d3]}.\nTowards ${DIRS[start]}: ${q - k} + ${k} = ${q}. Towards ${DIRS[d3]}: ${p - k} + ${k} = ${p}.\nDistance = ${pyth(q, p)} m, so the answer is ${r} m, ${DIRS[dir]}.`,
          shortcut: `A leg of k√2 at 45° splits into k and k.`,
          check: near(Math.hypot(x, y), r) && bearing(Math.round(x), Math.round(y)) === dir,
        };
      }
    },
  },
  {
    id: "direction-symbols",
    level: 3,
    skill: "Symbols that stand for directions",
    make: (rng) => {
      const marks = sample(rng, ["@", "#", "$", "%"], 4);
      const letters = sample(rng, ["P", "Q", "R", "S", "T", "M", "K"], 4);
      for (;;) {
        // Link i says: letters[i] is one step in direction dirs[i] from letters[i + 1].
        const dirs = [0, 1, 2].map(() => pick(rng, MAIN));
        const at: Pt = dirs.reduce<Pt>((p, d) => go(p, d, 1), [0, 0]);
        const [dx, dy] = at;
        // No link may undo the one before it, or two letters would sit on the same spot.
        const undoes = dirs[1] === (dirs[0] + 4) % 8 || dirs[2] === (dirs[1] + 4) % 8;
        if ((dx === 0 && dy === 0) || (dirs[0] === dirs[1] && dirs[1] === dirs[2]) || undoes) continue;
        const d = dirOf(dx, dy);
        const expr = dirs.map((dir, i) => `${letters[i]} ${marks[dir / 2]} ${letters[i + 1]}`).join(", ");
        // Second way: place the last point at zero and walk back one link at a time.
        const pos = new Map<string, Pt>([[letters[3], [0, 0]]]);
        for (let i = 2; i >= 0; i--) pos.set(letters[i], go(pos.get(letters[i + 1])!, dirs[i], 1));
        const first = pos.get(letters[0])!;
        return {
          prompt: `In a code, all gaps between neighbours are equal and:\n${MAIN.map((m) => `"X ${marks[m / 2]} Y" means X is to the ${DIRS[m]} of Y`).join("\n")}\nGiven ${expr}, in which direction is ${letters[0]} from ${letters[3]}?`,
          ...allDirs(rng, d, [d + 4, d + 2, d + 6, dirs[0], d + 1]),
          solution: `${dirs.map((dir, i) => `${letters[i]} is ${DIRS[dir]} of ${letters[i + 1]}`).join(", ")}.\nStart at ${letters[3]} and place ${letters[2]}, ${letters[1]} and ${letters[0]} in turn.\nOpposite steps cancel. ${letters[0]} ends up ${name(d)} of ${letters[3]}.`,
          shortcut: `Count the net east-west and north-south steps; no drawing of every point is needed.`,
          check: bearing(first[0], first[1]) === d,
        };
      }
    },
  },
  {
    id: "two-paths",
    level: 3,
    skill: "Gap between two walkers",
    make: (rng) => {
      const [a, b] = sample(rng, NAMES, 2);
      for (;;) {
        const gap = ri(rng, 5, 20);
        const first = path(0, [ri(rng, 3, 20), ri(rng, 3, 20), ri(rng, 3, 15)], [rng() < 0.5, rng() < 0.5]);
        const startB = pick(rng, [0, 4]);
        const second = path(startB, [ri(rng, 3, 20), ri(rng, 3, 20)], [rng() < 0.5]);
        const x = end(first);
        const y = end(second, [gap, 0]);
        const dx = Math.abs(x[0] - y[0]);
        const dy = Math.abs(x[1] - y[1]);
        const r = Math.hypot(dx, dy);
        if (dx < 3 || dy < 3 || !Number.isInteger(r)) continue;
        const u = replay(0, first);
        const v = replay(startB, second);
        return {
          prompt: `${b} stands ${gap} m to the east of ${a}. ${a} faces north, ${story(first)}. ${b} faces ${DIRS[startB]}, ${story(second)}. How far apart are they now?`,
          ...opts(rng, r, [dx + dy, Math.round(Math.hypot(Math.abs(x[0] - y[0] + gap), dy)), Math.max(dx, dy), r + 2, r - 2], unit("m")),
          solution: `Take the start of ${a} as the zero point.\n${a}: ${trace(first)}, ending ${totals(x)}.\n${b}: ${trace(second)} from ${gap} m east, ending ${totals(y)} of the zero point.\nThe gaps are ${dx} m east-west and ${dy} m north-south.\nDistance = ${pyth(dx, dy)} m, that is ${r} m.`,
          shortcut: `Write both end points as (east, north) and subtract. Do not forget the gap at the start.`,
          check: near(Math.hypot(u[0] - (v[0] + gap), u[1] - v[1]), r),
        };
      }
    },
  },
  {
    id: "missing-leg",
    level: 3,
    skill: "Finding a missing length",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const [p, q, r] = triple(rng);
      const extra = ri(rng, 4, 18);
      const north = q + extra;
      const start = pick(rng, MAIN);
      const turn = rng() < 0.5;
      const word = turn ? "right" : "left";
      // Lengths that fit: the walker is still on the near side of the first walk.
      const fits: number[] = [];
      for (let x = 1; x < north; x++) if (near(dist(replay(start, path(start, [north, p, x], [turn, turn]))), r)) fits.push(x);
      return {
        prompt: `${who} faces ${DIRS[start]} and walks ${north} m, turns ${word} and walks ${p} m, then turns ${word} again and walks some distance that is less than ${north} m. ${who} is now ${r} m from the start. What was the last distance?`,
        ...opts(rng, extra, [q, north - p, r, extra + 2, extra - 2, north + q], unit("m")),
        solution: `The two ${word} turns make the last walk go back opposite to the first walk.\nThe sideways gap is ${p} m and the total distance is ${r} m.\nSo the other side of the triangle is √(${r}² − ${p}²) = ${q} m.\nThe last walk = ${north} − ${q} = ${extra} m.`,
        shortcut: `Find the missing side of the triple first, then subtract it from the first walk.`,
        check: fits.length === 1 && fits[0] === extra,
      };
    },
  },
  {
    id: "who-is-diagonal",
    level: 3,
    skill: "Who is in which direction",
    make: (rng) => {
      const ids = ["P", "Q", "R", "S", "T", "U"];
      for (;;) {
        const step = ri(rng, 2, 6);
        const want = pick(rng, [1, 3, 5, 7]);
        // Each new point is placed straight north, south, east or west of an earlier one.
        const pts: Pt[] = [[0, 0]];
        const links: { from: number; d: number; len: number }[] = [];
        for (let i = 1; i < 6; i++) {
          const from = ri(rng, 0, i - 1);
          const d = pick(rng, MAIN);
          const len = step * ri(rng, 1, 3);
          links.push({ from, d, len });
          pts.push(go(pts[from], d, len));
        }
        if (new Set(pts.map((p) => p.join())).size !== 6) continue;
        const names = shuffle(rng, ids);
        const ref = ri(rng, 0, 5);
        const rel = pts.map((p) => [p[0] - pts[ref][0], p[1] - pts[ref][1]] as Pt);
        const inQuarter = rel.map((_, i) => i).filter((i) => i !== ref && dirOf(rel[i][0], rel[i][1]) === want);
        if (inQuarter.length !== 1) continue;
        const hit = inQuarter[0];
        if (Math.abs(rel[hit][0]) !== Math.abs(rel[hit][1])) continue;
        const clauses = links.map((l, i) => `${names[i + 1]} is ${l.len} m to the ${DIRS[l.d]} of ${names[l.from]}`);
        const right = names[hit];
        const where = rel.map((p, i) => `${names[i]} (${p[0]}, ${p[1]})`).filter((_, i) => i !== ref);
        const passing = rel.filter(([x, y], i) => i !== ref && bearing(x, y) === want);
        return {
          prompt: `Six points are placed on level ground. ${clauses.join(". ")}. Which point is exactly ${DIRS[want]} of ${names[ref]}?`,
          ...textOpts(rng, right, shuffle(rng, names.filter((n, i) => i !== ref && i !== hit))),
          solution: `Put ${names[ref]} at zero and write every other point as (east, north), with west and south negative.\n${where.join(", ").replace(/-/g, "−")}.\nOnly ${right} is equally far ${DIRS[want].replace("-", " and ")} of ${names[ref]}.\nSo the answer is ${right}.`,
          shortcut: `Draw one point at a time. A diagonal direction needs equal moves both ways.`,
          check: passing.length === 1 && passing[0][0] === rel[hit][0] && passing[0][1] === rel[hit][1] && Math.abs(passing[0][0]) === Math.abs(passing[0][1]),
        };
      }
    },
  },
  {
    id: "turns-only-path",
    level: 3,
    skill: "Long path with left and right turns",
    make: (rng) => {
      const who = pick(rng, NAMES);
      const start = pick(rng, MAIN);
      const { legs, at, r } = walkTo(rng, start, 6);
      const d = dirOf(at[0], at[1]);
      const p = replay(start, legs);
      return {
        prompt: `${who} faces ${DIRS[start]}, ${story(legs)}. How far is ${who} from the start, and in which direction?`,
        ...withDir(rng, r, d, [Math.abs(at[0]) + Math.abs(at[1]), r + 2]),
        solution: `The walk is ${trace(legs)}.\nIn total ${who} is ${totals(at)} of the start.\nDistance = ${pyth(at[0], at[1])} m, so the answer is ${r} m, ${DIRS[d]}.`,
        shortcut: `Turn each leg into a compass direction first, then cancel opposite walks.`,
        check: bearing(p[0], p[1]) === d && near(Math.hypot(p[0], p[1]), r),
      };
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/direction-sense" bank={bank} />;
}
