"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { near, num, opts, pick, ri, sample, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

/* ------------------------------------------------------- Survey settings */

const SURVEYS = [
  { who: "students", verb: "like", items: ["cricket", "football", "chess"] },
  { who: "people", verb: "drink", items: ["tea", "coffee", "juice"] },
  { who: "students", verb: "study", items: ["Maths", "Physics", "Biology"] },
  { who: "residents", verb: "speak", items: ["Hindi", "English", "Telugu"] },
  { who: "employees", verb: "play", items: ["carrom", "tennis", "badminton"] },
  { who: "members", verb: "read", items: ["novels", "comics", "poetry"] },
] as const;

/** A random survey with its three items in a random order. */
function survey(rng: Rng) {
  const s = pick(rng, SURVEYS);
  const [a, b, c] = shuffle(rng, s.items);
  return { who: s.who, verb: s.verb, a, b, c };
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/* ------------------------------------------------------- Region helpers */

/** The seven inner regions of three circles: a, b, c are "only" regions, ab, bc, ca are "only these two", t is all three. */
type Regions = { a: number; b: number; c: number; ab: number; bc: number; ca: number; t: number; none: number };

function regions(rng: Rng, k = 1): Regions {
  const r = (lo: number, hi: number) => k * ri(rng, lo, hi);
  return { a: r(8, 30), b: r(8, 30), c: r(8, 30), ab: r(3, 14), bc: r(3, 14), ca: r(3, 14), t: r(2, 10), none: r(2, 12) };
}

function totals(g: Regions) {
  const A = g.a + g.ab + g.ca + g.t;
  const B = g.b + g.ab + g.bc + g.t;
  const C = g.c + g.bc + g.ca + g.t;
  const AB = g.ab + g.t;
  const BC = g.bc + g.t;
  const CA = g.ca + g.t;
  const one = g.a + g.b + g.c;
  const two = g.ab + g.bc + g.ca;
  const any = one + two + g.t;
  return { A, B, C, AB, BC, CA, one, two, any, N: any + g.none };
}

/** Count the people in the regions that pass a test, going through all eight regions. */
function count(g: Regions, test: (a: boolean, b: boolean, c: boolean) => boolean): number {
  const all: [number, boolean, boolean, boolean][] = [
    [g.a, true, false, false],
    [g.b, false, true, false],
    [g.c, false, false, true],
    [g.ab, true, true, false],
    [g.bc, false, true, true],
    [g.ca, true, false, true],
    [g.t, true, true, true],
    [g.none, false, false, false],
  ];
  return all.reduce((s, [n, a, b, c]) => s + (test(a, b, c) ? n : 0), 0);
}

const how = (...x: boolean[]) => x.filter(Boolean).length;

/** Every number of people who can be in all three, found by trying every split of the regions. */
function possibleAllThree(N: number, A: number, B: number, C: number): number[] {
  const found: number[] = [];
  for (let t = 0; t <= Math.min(A, B, C); t++) {
    let ok = false;
    for (let ab = 0; !ok && ab <= Math.min(A, B) - t; ab++)
      for (let bc = 0; !ok && bc <= Math.min(B - ab, C) - t; bc++)
        for (let ca = 0; !ok && ca <= Math.min(A - ab, C - bc) - t; ca++) {
          const a = A - ab - ca - t;
          const b = B - ab - bc - t;
          const c = C - bc - ca - t;
          if (a >= 0 && b >= 0 && c >= 0 && a + b + c + ab + bc + ca + t <= N) ok = true;
        }
    if (ok) found.push(t);
  }
  return found;
}

/* ------------------------------------------------------- Word diagrams */

const SHAPES = {
  apart: "Three separate circles that do not touch one another",
  nested: "Three circles one inside another: small inside middle, middle inside big",
  twoInOne: "Two separate circles, both inside a third, bigger circle",
  crossInOne: "Two overlapping circles, both inside a third, bigger circle",
  insideCut: "One circle inside another, and a third circle cutting across both of them",
  insideApart: "One circle inside another, and a third circle completely separate from both",
  crossApart: "Two overlapping circles, and a third circle completely separate from both",
  apartCut: "Two separate circles, and a third circle cutting across both of them",
  allCross: "Three circles cutting across one another, with no circle inside another",
} as const;
type Shape = keyof typeof SHAPES;

/**
 * Each row: three groups and how each pair is related, in the order (1st, 2nd), (1st, 3rd), (2nd, 3rd):
 * ">" the first of the pair holds all of the second, "x" they overlap, "-" nothing is in both.
 */
const TRIPLES: Record<Shape, [string, string, string, string][]> = {
  apart: [
    ["Dogs", "Chairs", "Rivers", "---"],
    ["Lions", "Pencils", "Mountains", "---"],
    ["Cows", "Books", "Clouds", "---"],
    ["Tigers", "Spoons", "Roses", "---"],
    ["Shirts", "Mangoes", "Buses", "---"],
    ["Keys", "Oceans", "Goats", "---"],
  ],
  nested: [
    ["Animals", "Mammals", "Dogs", ">>>"],
    ["Vehicles", "Cars", "Electric cars", ">>>"],
    ["Living things", "Plants", "Trees", ">>>"],
    ["Women", "Mothers", "Grandmothers", ">>>"],
    ["Quadrilaterals", "Rectangles", "Squares", ">>>"],
    ["Integers", "Even numbers", "Multiples of 4", ">>>"],
  ],
  twoInOne: [
    ["Furniture", "Chairs", "Tables", ">>-"],
    ["Animals", "Dogs", "Cats", ">>-"],
    ["Vehicles", "Buses", "Bicycles", ">>-"],
    ["Birds", "Parrots", "Crows", ">>-"],
    ["Fruits", "Mangoes", "Bananas", ">>-"],
    ["Integers", "Even numbers", "Odd numbers", ">>-"],
  ],
  insideApart: [
    ["Birds", "Parrots", "Chairs", ">--"],
    ["Furniture", "Tables", "Rivers", ">--"],
    ["Animals", "Tigers", "Pencils", ">--"],
    ["Vehicles", "Trucks", "Mangoes", ">--"],
    ["Women", "Mothers", "Men", ">--"],
    ["Even numbers", "Multiples of 4", "Odd numbers", ">--"],
  ],
  crossApart: [
    ["Teachers", "Singers", "Chairs", "x--"],
    ["Doctors", "Cricketers", "Trees", "x--"],
    ["Women", "Farmers", "Pencils", "x--"],
    ["Students", "Swimmers", "Rivers", "x--"],
    ["Lawyers", "Painters", "Mountains", "x--"],
    ["Fathers", "Poets", "Spoons", "x--"],
  ],
  crossInOne: [
    ["People", "Teachers", "Fathers", ">>x"],
    ["Women", "Mothers", "Sisters", ">>x"],
    ["Men", "Fathers", "Brothers", ">>x"],
    ["Quadrilaterals", "Rectangles", "Rhombuses", ">>x"],
    ["Integers", "Even numbers", "Multiples of 3", ">>x"],
    ["Integers", "Multiples of 4", "Multiples of 5", ">>x"],
  ],
  insideCut: [
    ["Women", "Mothers", "Doctors", ">xx"],
    ["Women", "Mothers", "Singers", ">xx"],
    ["Women", "Mothers", "Farmers", ">xx"],
    ["Men", "Fathers", "Engineers", ">xx"],
    ["Men", "Fathers", "Teachers", ">xx"],
    ["Even numbers", "Multiples of 4", "Multiples of 3", ">xx"],
  ],
  apartCut: [
    ["Cats", "Dogs", "Pets", "-xx"],
    ["Cats", "Dogs", "White animals", "-xx"],
    ["Tables", "Chairs", "Wooden things", "-xx"],
    ["Buses", "Bicycles", "Red things", "-xx"],
    ["Fathers", "Mothers", "Doctors", "-xx"],
    ["Cows", "Goats", "Black animals", "-xx"],
  ],
  allCross: [
    ["Teachers", "Women", "Singers", "xxx"],
    ["Doctors", "Indians", "Cricketers", "xxx"],
    ["Students", "Swimmers", "Girls", "xxx"],
    ["Farmers", "Fathers", "Poets", "xxx"],
    ["Lawyers", "Men", "Painters", "xxx"],
    ["Even numbers", "Multiples of 3", "Multiples of 5", "xxx"],
  ],
};

/** Work out the picture from the three pair relations alone. */
function shapeFromPairs(pairs: string): Shape {
  const n = (ch: string) => pairs.split(ch).length - 1;
  const key = `${n(">")}${n("x")}${n("-")}`;
  const table: Record<string, Shape> = {
    "003": "apart",
    "300": "nested",
    "201": "twoInOne",
    "210": "crossInOne",
    "120": "insideCut",
    "102": "insideApart",
    "012": "crossApart",
    "021": "apartCut",
    "030": "allCross",
  };
  return table[key];
}

function wordQuestion(rng: Rng, kinds: readonly Shape[]) {
  const shape = pick(rng, kinds);
  const [x, y, z, pairs] = pick(rng, TRIPLES[shape]);
  const words = shuffle(rng, [x, y, z]);
  const others = shuffle(rng, (Object.keys(SHAPES) as Shape[]).filter((s) => s !== shape));
  const low = (w: string) => (w === "Indians" ? w : w.toLowerCase());
  const say = (i: number, p: string, q: string) =>
    pairs[i] === ">" ? `All ${low(q)} are ${low(p)}.` : pairs[i] === "x" ? `${p} and ${low(q)} overlap: some are both, some are not.` : `Nothing is in both ${low(p)} and ${low(q)}.`;
  return {
    prompt: `Which diagram best shows the relation between these three groups?\n${words.join(", ")}`,
    ...textOpts(rng, SHAPES[shape], others.map((s) => SHAPES[s])),
    solution: `${say(0, x, y)}\n${say(1, x, z)}\n${say(2, y, z)}\nSo the answer is: ${SHAPES[shape]}.`,
    shortcut: `Test one pair at a time: is one group fully inside the other, do they only overlap, or are they apart?`,
    check: shapeFromPairs(pairs) === shape,
  };
}

/* ------------------------------------------------------------ Templates */

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "only-one-set",
    level: 1,
    skill: "Only one of two",
    make: (rng) => {
      const s = survey(rng);
      const both = ri(rng, 5, 25);
      const only = ri(rng, 8, 40);
      const A = only + both;
      return {
        prompt: `${A} ${s.who} ${s.verb} ${s.a}. Of these, ${both} ${s.verb} ${s.b} as well. How many ${s.verb} ${s.a} but not ${s.b}?`,
        ...opts(rng, only, [A + both, A, both, only + 5, only - 3]),
        solution: `The ${both} who also ${s.verb} ${s.b} are in the overlap.\n${s.a} but not ${s.b} = ${A} − ${both} = ${only}.`,
        shortcut: `"Only" or "but not" means: take the overlap away from the whole circle.`,
        check: only + both === A,
      };
    },
  },
  {
    id: "at-least-one",
    level: 1,
    skill: "At least one of two",
    make: (rng) => {
      const s = survey(rng);
      const [oa, ob, both] = [ri(rng, 8, 35), ri(rng, 8, 35), ri(rng, 3, 18)];
      const [A, B] = [oa + both, ob + both];
      const u = oa + ob + both;
      return {
        prompt: `In a group, ${A} ${s.who} ${s.verb} ${s.a}, ${B} ${s.verb} ${s.b} and ${both} ${s.verb} both. How many ${s.verb} at least one of the two?`,
        ...opts(rng, u, [A + B, A + B + both, oa + ob, u + 5, u - 4]),
        solution: `${A} + ${B} counts the ${both} in both circles twice.\nAt least one = ${A} + ${B} − ${both} = ${u}.`,
        shortcut: `Add the two circles, then subtract the overlap once.`,
        check: oa + both + ob === u,
      };
    },
  },
  {
    id: "neither",
    level: 1,
    skill: "Neither of two",
    make: (rng) => {
      const s = survey(rng);
      const [oa, ob, both, none] = [ri(rng, 8, 30), ri(rng, 8, 30), ri(rng, 4, 15), ri(rng, 3, 20)];
      const [A, B, N] = [oa + both, ob + both, oa + ob + both + none];
      return {
        prompt: `There are ${N} ${s.who}. ${A} ${s.verb} ${s.a}, ${B} ${s.verb} ${s.b} and ${both} ${s.verb} both. How many ${s.verb} neither?`,
        ...opts(rng, none, [N - A, N - B, none + both, Math.abs(N - A - B), none + 5]),
        solution: `At least one = ${A} + ${B} − ${both} = ${A + B - both}.\nNeither = ${N} − ${A + B - both} = ${none}.`,
        shortcut: `Neither = total − (A + B − both).`,
        check: none + oa + ob + both === N,
      };
    },
  },
  {
    id: "find-both",
    level: 1,
    skill: "Finding the overlap",
    make: (rng) => {
      const s = survey(rng);
      const [oa, ob, both] = [ri(rng, 6, 30), ri(rng, 6, 30), ri(rng, 4, 20)];
      const [A, B, N] = [oa + both, ob + both, oa + ob + both];
      return {
        prompt: `Each of ${N} ${s.who} ${s.verb}s ${s.a} or ${s.b} or both. ${A} ${s.verb} ${s.a} and ${B} ${s.verb} ${s.b}. How many ${s.verb} both?`.replace("studys", "studies"),
        ...opts(rng, both, [N - A, N - B, Math.abs(A - B), both + 3, both * 2]),
        solution: `No one is left out, so the extra in the two counts is the overlap.\n${A} + ${B} = ${A + B}.\nBoth = ${A + B} − ${N} = ${both}.`,
        shortcut: `Both = A + B − (people in at least one).`,
        check: A - both + (B - both) + both === N,
      };
    },
  },
  {
    id: "total-from-regions",
    level: 1,
    skill: "Total from the regions",
    make: (rng) => {
      const s = survey(rng);
      const [oa, ob, both, none] = [ri(rng, 6, 30), ri(rng, 6, 30), ri(rng, 3, 15), ri(rng, 3, 15)];
      const N = oa + ob + both + none;
      return {
        prompt: `In a survey of some ${s.who}, ${oa} ${s.verb} only ${s.a}, ${ob} ${s.verb} only ${s.b}, ${both} ${s.verb} both and ${none} ${s.verb} neither. How many ${s.who} were surveyed?`,
        ...opts(rng, N, [N - none, N + both, oa + ob + none, N - both, N + 5]),
        solution: `The four groups do not overlap, so just add them.\n${oa} + ${ob} + ${both} + ${none} = ${N}.`,
        shortcut: `"Only" numbers are already separate. Do not subtract the overlap again.`,
        check: N - none - both - ob === oa,
      };
    },
  },
  {
    id: "one-circle-of-three",
    level: 1,
    skill: "One whole circle of three",
    make: (rng) => {
      const s = survey(rng);
      const g = regions(rng);
      const T = totals(g);
      return {
        prompt: `A Venn diagram of ${s.who} has these counts.\nOnly ${s.a}: ${g.a}\nOnly ${s.b}: ${g.b}\nOnly ${s.c}: ${g.c}\nOnly ${s.a} and ${s.b}: ${g.ab}\nOnly ${s.b} and ${s.c}: ${g.bc}\nOnly ${s.a} and ${s.c}: ${g.ca}\nAll three: ${g.t}\nHow many ${s.who} ${s.verb} ${s.a} in all?`,
        ...opts(rng, T.A, [g.a, T.A - g.t, g.a + g.t, T.A + g.bc, T.A + 4]),
        solution: `Add every region that lies inside the ${s.a} circle.\n${g.a} + ${g.ab} + ${g.ca} + ${g.t} = ${T.A}.`,
        shortcut: `One circle out of three has 4 regions: only, two "only two" parts and the centre.`,
        check: count(g, (a) => a) === T.A,
      };
    },
  },
  {
    id: "words-simple",
    level: 1,
    skill: "Picture for three words",
    make: (rng) => wordQuestion(rng, ["apart", "nested", "twoInOne", "insideApart", "crossApart"]),
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "three-none",
    level: 2,
    skill: "Three sets: none of them",
    make: (rng) => {
      const s = survey(rng);
      const g = regions(rng);
      const T = totals(g);
      return {
        prompt: `Out of ${T.N} ${s.who}, ${T.A} ${s.verb} ${s.a}, ${T.B} ${s.verb} ${s.b} and ${T.C} ${s.verb} ${s.c}. ${T.AB} ${s.verb} ${s.a} and ${s.b}, ${T.BC} ${s.verb} ${s.b} and ${s.c}, ${T.CA} ${s.verb} ${s.a} and ${s.c}, and ${g.t} ${s.verb} all three. How many ${s.verb} none of the three?`,
        ...opts(rng, g.none, [g.none + g.t, g.t, g.none - 2, g.none - 3, g.none + 4]),
        solution: `At least one = ${T.A} + ${T.B} + ${T.C} − ${T.AB} − ${T.BC} − ${T.CA} + ${g.t} = ${T.any}.\nNone = ${T.N} − ${T.any} = ${g.none}.`,
        shortcut: `Add singles, subtract pairs, add the centre back, then take from the total.`,
        check: count(g, (a, b, c) => how(a, b, c) === 0) === g.none,
      };
    },
  },
  {
    id: "three-exactly-one",
    level: 2,
    skill: "Three sets: exactly one",
    make: (rng) => {
      const s = survey(rng);
      const g = regions(rng);
      const T = totals(g);
      const P = T.AB + T.BC + T.CA;
      return {
        prompt: `In a survey, ${T.A} ${s.who} ${s.verb} ${s.a}, ${T.B} ${s.verb} ${s.b} and ${T.C} ${s.verb} ${s.c}. ${T.AB} ${s.verb} ${s.a} and ${s.b}, ${T.BC} ${s.verb} ${s.b} and ${s.c}, ${T.CA} ${s.verb} ${s.a} and ${s.c}, and ${g.t} ${s.verb} all three. How many ${s.verb} exactly one of the three?`,
        ...opts(rng, T.one, [T.one - 3 * g.t, T.any, T.two, T.one + g.t, T.one + 6]),
        solution: `The three singles add to ${T.A} + ${T.B} + ${T.C} = ${T.A + T.B + T.C}.\nThe three pair counts add to ${T.AB} + ${T.BC} + ${T.CA} = ${P}.\nExactly one = ${T.A + T.B + T.C} − 2 × ${P} + 3 × ${g.t} = ${T.one}.`,
        shortcut: `Exactly one = singles − 2 × pairs + 3 × centre. Or fill the centre first and work outwards.`,
        check: count(g, (a, b, c) => how(a, b, c) === 1) === T.one,
      };
    },
  },
  {
    id: "three-exactly-two",
    level: 2,
    skill: "Three sets: exactly two",
    make: (rng) => {
      const s = survey(rng);
      const g = regions(rng);
      const T = totals(g);
      const P = T.AB + T.BC + T.CA;
      return {
        prompt: `Among some ${s.who}, ${T.AB} ${s.verb} both ${s.a} and ${s.b}, ${T.BC} ${s.verb} both ${s.b} and ${s.c}, and ${T.CA} ${s.verb} both ${s.a} and ${s.c}. ${g.t} of them ${s.verb} all three. How many ${s.verb} exactly two of the three?`,
        ...opts(rng, T.two, [P, T.two - g.t, P - 2 * g.t, T.two - 3, T.two - 5]),
        solution: `Each pair count includes the ${g.t} who ${s.verb} all three.\nExactly two = ${T.AB} + ${T.BC} + ${T.CA} − 3 × ${g.t} = ${T.two}.`,
        shortcut: `Remove the centre from all three pair counts, not just once.`,
        check: count(g, (a, b, c) => how(a, b, c) === 2) === T.two,
      };
    },
  },
  {
    id: "percent-two",
    level: 2,
    skill: "Percent of both, then a number",
    make: (rng) => {
      const s = survey(rng);
      const [oa, ob, both, none] = pick(rng, [
        [30, 25, 30, 15], [35, 20, 25, 20], [40, 30, 20, 10], [25, 35, 15, 25], [45, 25, 20, 10], [20, 30, 35, 15], [50, 20, 15, 15], [30, 40, 20, 10],
      ] as const);
      const N = 20 * ri(rng, 10, 80);
      const [A, B] = [oa + both, ob + both];
      const ans = (N * both) / 100;
      return {
        prompt: `In a group of ${num(N)} ${s.who}, ${A}% ${s.verb} ${s.a}, ${B}% ${s.verb} ${s.b} and ${none}% ${s.verb} neither. How many ${s.who} ${s.verb} both?`,
        ...opts(rng, ans, [(N * (A + B - 100)) / 100, (N * (100 - none)) / 100, (N * oa) / 100, (N * ob) / 100, ans + 20]),
        solution: `At least one = 100 − ${none} = ${100 - none}%.\nBoth = ${A} + ${B} − ${100 - none} = ${both}%.\n${both}% of ${num(N)} = ${num(ans)}.`,
        shortcut: `Both % = A% + B% − (100% − neither%).`,
        check: near((N * (oa + both + ob + none)) / 100, N) && near((ans / N) * 100, both),
      };
    },
  },
  {
    id: "other-set",
    level: 2,
    skill: "Finding the second circle",
    make: (rng) => {
      const s = survey(rng);
      const [oa, ob, both, none] = [ri(rng, 8, 35), ri(rng, 8, 35), ri(rng, 4, 18), ri(rng, 3, 15)];
      const [A, B, N] = [oa + both, ob + both, oa + ob + both + none];
      return {
        prompt: `Of ${N} ${s.who}, ${A} ${s.verb} ${s.a}, ${both} ${s.verb} both ${s.a} and ${s.b}, and ${none} ${s.verb} neither. How many ${s.verb} ${s.b}?`,
        ...opts(rng, B, [ob, N - A, B + both, B + none, B - 4]),
        solution: `At least one = ${N} − ${none} = ${N - none}.\nOnly ${s.b} = ${N - none} − ${A} = ${ob}.\n${cap(s.b)} = ${ob} + ${both} = ${B}.`,
        shortcut: `B = (total − neither) − A + both.`,
        check: A + B - both + none === N,
      };
    },
  },
  {
    id: "region-list",
    level: 2,
    skill: "Picking the right regions",
    make: (rng) => {
      const s = survey(rng);
      const g = regions(rng);
      const T = totals(g);
      const ask = pick(rng, [
        { q: `${s.verb} ${s.a} and ${s.b} but not ${s.c}`, v: g.ab, parts: [g.ab], test: (a: boolean, b: boolean, c: boolean) => a && b && !c, wrong: [T.AB, g.t, g.ab + g.a + g.b] },
        { q: `${s.verb} ${s.a} or ${s.b} (or both) but not ${s.c}`, v: g.a + g.b + g.ab, parts: [g.a, g.b, g.ab], test: (a: boolean, b: boolean, c: boolean) => (a || b) && !c, wrong: [g.a + g.b, T.any - g.c, g.a + g.b + g.ab + g.t] },
        { q: `${s.verb} at least two of the three`, v: T.two + g.t, parts: [g.ab, g.bc, g.ca, g.t], test: (a: boolean, b: boolean, c: boolean) => how(a, b, c) >= 2, wrong: [T.two, T.AB + T.BC + T.CA, g.t] },
        { q: `do not ${s.verb} ${s.a}`, v: g.b + g.c + g.bc + g.none, parts: [g.b, g.c, g.bc, g.none], test: (a: boolean) => !a, wrong: [g.b + g.c + g.bc, g.b + g.c + g.none, g.none] },
      ]);
      return {
        prompt: `${T.N} ${s.who} were asked what they ${s.verb}. The counts are:\nOnly ${s.a}: ${g.a}\nOnly ${s.b}: ${g.b}\nOnly ${s.c}: ${g.c}\nOnly ${s.a} and ${s.b}: ${g.ab}\nOnly ${s.b} and ${s.c}: ${g.bc}\nOnly ${s.a} and ${s.c}: ${g.ca}\nAll three: ${g.t}\nNone of them: ${g.none}\nHow many ${ask.q}?`,
        ...opts(rng, ask.v, [...ask.wrong, ask.v + 3, ask.v + g.t]),
        solution:
          ask.parts.length === 1
            ? `We need the region inside ${s.a} and ${s.b} but outside ${s.c}.\nThat is "Only ${s.a} and ${s.b}", so the count is ${ask.v}.`
            : `Pick the regions that fit and add them.\n${ask.parts.join(" + ")} = ${ask.v}.`,
        shortcut: `First the circles the person must be in, then the circles they must be out of.`,
        check: count(g, ask.test) === ask.v,
      };
    },
  },
  {
    id: "words-tricky",
    level: 2,
    skill: "Overlapping word diagrams",
    make: (rng) => wordQuestion(rng, ["insideCut", "apartCut", "crossInOne", "allCross"]),
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "least-all-three",
    level: 3,
    skill: "Least number in all three",
    make: (rng) => {
      for (;;) {
        const s = survey(rng);
        const [x, y, z] = [ri(rng, 11, 18), ri(rng, 11, 18), ri(rng, 11, 18)];
        const low = x + y + z - 40;
        if (low < 2) continue;
        // 20 units of 5% each.
        const [A, B, C] = [5 * x, 5 * y, 5 * z];
        const ans = 5 * low;
        const k = pick(rng, [1, 2, 3, 4, 5]);
        const N = 100 * k;
        return {
          prompt: `Of ${N} ${s.who}, ${A * k} ${s.verb} ${s.a}, ${B * k} ${s.verb} ${s.b} and ${C * k} ${s.verb} ${s.c}. At the least, how many ${s.verb} all three?`,
          ...opts(rng, ans * k, [(A + B - 100) * k, (A + B + C - 100) * k, Math.min(A, B, C) * k, (ans + 10) * k, (ans - 5) * k]),
          solution: `Count who is missing from each: ${N} − ${A * k} = ${N - A * k}, ${N} − ${B * k} = ${N - B * k}, ${N} − ${C * k} = ${N - C * k}.\nAt worst these are all different people: ${N - A * k} + ${N - B * k} + ${N - C * k} = ${3 * N - (A + B + C) * k}.\nLeast in all three = ${N} − ${3 * N - (A + B + C) * k} = ${ans * k}.`,
          shortcut: `Least in all three = A + B + C − 2 × total (if this is below 0, the least is 0).`,
          check: possibleAllThree(20, x, y, z)[0] * 5 * k === ans * k,
        };
      }
    },
  },
  {
    id: "least-and-most",
    level: 3,
    skill: "Least and most in both",
    make: (rng) => {
      for (;;) {
        const s = survey(rng);
        const N = 10 * ri(rng, 8, 30);
        const none = 5 * ri(rng, 1, 4);
        const A = 5 * ri(rng, 6, 50);
        const B = 5 * ri(rng, 6, 50);
        const U = N - none;
        const lo = A + B - U;
        const hi = Math.min(A, B);
        if (A >= U || B >= U || A === B || lo < 5 || lo >= hi) continue;
        const possible: number[] = [];
        // Try every overlap: keep those that fit both circles and leave at least "none" people outside.
        for (let x = 0; x <= N; x++) if (x <= A && x <= B && A + B - x <= U) possible.push(x);
        const say = (p: number, q: number) => `Least ${p}, most ${q}`;
        const wrong = [say(Math.max(0, A + B - N), hi), say(lo, Math.max(A, B)), say(0, hi), say(lo, U), say(lo + none, hi), say(lo, hi - 5)];
        return {
          prompt: `In a group of ${N} ${s.who}, ${A} ${s.verb} ${s.a} and ${B} ${s.verb} ${s.b}. At least ${none} of the group ${s.verb} neither. What are the least and the most number who can ${s.verb} both?`,
          ...textOpts(rng, say(lo, hi), wrong),
          solution: `At most ${N} − ${none} = ${U} are inside the circles.\nLeast both = ${A} + ${B} − ${U} = ${lo}.\nThe most is when the smaller circle lies inside the bigger one: ${hi}.\nSo the answer is: ${say(lo, hi)}.`,
          shortcut: `Least = A + B − (most people in circles), never below 0. Most = the smaller of A and B.`,
          check: Math.min(...possible) === lo && Math.max(...possible) === hi,
        };
      }
    },
  },
  {
    id: "least-four",
    level: 3,
    skill: "Least number liking all four",
    make: (rng) => {
      for (;;) {
        const [a, b, c, d] = [0, 0, 0, 0].map(() => 5 * ri(rng, 14, 19));
        const ans = a + b + c + d - 300;
        if (ans < 5) continue;
        const items = sample(rng, ["tea", "coffee", "milk", "juice", "lassi", "buttermilk"], 4);
        const list = [a, b, c, d];
        // Build a real group of 100 people: give out the likings one after another, going round the group.
        const likes = new Array<number>(100).fill(0);
        for (let i = 0; i < a + b + c + d; i++) likes[i % 100]++;
        const built = likes.filter((v) => v === 4).length;
        const missing = list.reduce((sum, v) => sum + (100 - v), 0);
        return {
          prompt: `In a town, ${a}% of people like ${items[0]}, ${b}% like ${items[1]}, ${c}% like ${items[2]} and ${d}% like ${items[3]}. What is the least percentage that must like all four?`,
          ...opts(rng, ans, [Math.min(...list), a + b - 100, 100 - ans, ans + 10, ans + 5, ans - 5], (n) => `${num(n)}%`),
          solution: `People who miss each drink: ${list.map((v) => `${100 - v}%`).join(", ")}.\nAt worst no person misses two, so ${list.map((v) => 100 - v).join(" + ")} = ${missing}% miss something.\nLeast liking all four = 100 − ${missing} = ${ans}%.`,
          shortcut: `Least in all four = sum of the four percents − 300 (if this is below 0, the least is 0).`,
          // The group built above reaches the answer, and no group can go lower than 100 minus all the misses.
          check: built === ans && 100 - missing === ans,
        };
      }
    },
  },
  {
    id: "unknown-x",
    level: 3,
    skill: "Unknown x from the total",
    make: (rng) => {
      const s = survey(rng);
      const x = ri(rng, 4, 20);
      const [p, q] = [pick(rng, [2, 3, 4]), pick(rng, [2, 3, 5])];
      const [e, f] = [ri(rng, 3, 9), ri(rng, 3, 9)];
      const g: Regions = { a: p * x, b: q * x, c: x + e, ab: x, bc: f, ca: x - 2, t: e, none: 2 * f };
      const T = totals(g);
      const coef = p + q + 3;
      const fixed = T.N - coef * x;
      let solved = -1;
      for (let v = 2; v <= 200; v++) if (p * v + q * v + (v + e) + v + f + (v - 2) + e + 2 * f === T.N) solved = v;
      return {
        prompt: `${T.N} ${s.who} were asked what they ${s.verb}. The regions of the Venn diagram are:\nOnly ${s.a}: ${p}x\nOnly ${s.b}: ${q}x\nOnly ${s.c}: x + ${e}\nOnly ${s.a} and ${s.b}: x\nOnly ${s.b} and ${s.c}: ${f}\nOnly ${s.a} and ${s.c}: x − 2\nAll three: ${e}\nNone: ${2 * f}\nHow many ${s.verb} ${s.a} in all?`,
        ...opts(rng, T.A, [g.a, T.A - e, T.B, T.A + 2, T.A + x]),
        solution: `Add all eight regions: you get ${coef}x + ${fixed}, and the total is ${T.N}.\nSo x = ${T.N - fixed} ÷ ${coef} = ${x}.\n${cap(s.a)} = ${g.a} + ${g.ab} + ${g.ca} + ${e} = ${T.A}.`,
        shortcut: `Write one equation for the total, find x, then add only the four regions asked for.`,
        check: solved === x && count(g, (a) => a) === T.A,
      };
    },
  },
  {
    id: "only-clues",
    level: 3,
    skill: "Chaining the 'only' clues",
    make: (rng) => {
      const s = survey(rng);
      const g = regions(rng);
      g.b = g.bc * pick(rng, [2, 3]);
      const k = g.b / g.bc;
      const T = totals(g);
      let solved = -1;
      for (let c = 0; c <= T.N; c++) if (T.A + g.b + g.bc + c + g.none === T.N) solved = c;
      return {
        prompt: `In a group of ${T.N} ${s.who}, ${T.A} ${s.verb} ${s.a} and ${g.none} ${s.verb} none of ${s.a}, ${s.b} or ${s.c}. ${g.b} ${s.verb} only ${s.b}. This is ${k} times the number who ${s.verb} ${s.b} and ${s.c} but not ${s.a}. How many ${s.verb} only ${s.c}?`,
        ...opts(rng, g.c, [g.c + g.bc, g.c + g.none, T.N - T.A - g.b - g.none, g.c + g.b, g.c - 3]),
        solution: `${cap(s.b)} and ${s.c} but not ${s.a} = ${g.b} ÷ ${k} = ${g.bc}.\nOutside the ${s.a} circle: ${T.N} − ${T.A} = ${T.N - T.A}.\nThis holds only ${s.b}, only ${s.c}, that overlap and none.\nOnly ${s.c} = ${T.N - T.A} − ${g.b} − ${g.bc} − ${g.none} = ${g.c}.`,
        shortcut: `Cut away the whole ${s.a} circle first. Only four regions are left outside it.`,
        check: solved === g.c && count(g, (a, b, c) => !a && !b && c) === g.c,
      };
    },
  },
  {
    id: "exactly-two-from-union",
    level: 3,
    skill: "Exactly two from the total",
    make: (rng) => {
      const s = survey(rng);
      const g = regions(rng);
      const T = totals(g);
      const S = T.A + T.B + T.C;
      let solved = -1;
      // one + two + centre = people inside, and one + 2 × two + 3 × centre = sum of the circles.
      for (let two = 0; two <= T.any; two++) {
        const one = T.any - two - g.t;
        if (one >= 0 && one + 2 * two + 3 * g.t === S) solved = two;
      }
      return {
        prompt: `Of ${T.N} ${s.who}, ${g.none} ${s.verb} none of ${s.a}, ${s.b} and ${s.c}. ${T.A} ${s.verb} ${s.a}, ${T.B} ${s.verb} ${s.b}, ${T.C} ${s.verb} ${s.c} and ${g.t} ${s.verb} all three. How many ${s.verb} exactly two of the three?`,
        ...opts(rng, T.two, [S - T.any, T.two - g.t, T.two - 3, T.two - 5, S - T.any - g.t]),
        solution: `Inside the circles: ${T.N} − ${g.none} = ${T.any}.\nThe circles add to ${T.A} + ${T.B} + ${T.C} = ${S}.\nThe extra ${S} − ${T.any} = ${S - T.any} counts each "exactly two" once and each "all three" twice.\nExactly two = ${S - T.any} − 2 × ${g.t} = ${T.two}.`,
        shortcut: `Exactly two = (A + B + C) − (at least one) − 2 × (all three).`,
        check: solved === T.two && count(g, (a, b, c) => how(a, b, c) === 2) === T.two,
      };
    },
  },
  {
    id: "ratio-clues",
    level: 3,
    skill: "Ratio clues on the regions",
    make: (rng) => {
      const s = survey(rng);
      const [p, q] = pick(rng, [[3, 2], [5, 3], [4, 3], [5, 2], [7, 4], [2, 3], [3, 5]] as const);
      const m = pick(rng, [2, 3, 4]);
      const k = ri(rng, 3, 15);
      const none = ri(rng, 4, 20);
      const oa = p * m * k;
      const ob = q * m * k;
      const t = pick(rng, [1, 2, 3].filter((v) => (p * m) % v === 0));
      const both = t * k;
      const N = oa + ob + both + none;
      const A = oa + both;
      let solved = -1;
      for (let u = 1; u <= N; u++) if (p * m * u + q * m * u + t * u + none === N) solved = p * m * u + t * u;
      return {
        prompt: `There are ${num(N)} ${s.who}, and ${none} of them ${s.verb} neither ${s.a} nor ${s.b}. The number who ${s.verb} only ${s.a} and the number who ${s.verb} only ${s.b} are in the ratio ${p} : ${q}. The number who ${s.verb} only ${s.a} is ${num((p * m) / t)} times the number who ${s.verb} both. How many ${s.verb} ${s.a}?`,
        ...opts(rng, A, [oa, ob + both, both, A + none, A + k], (n) => num(n)),
        solution: `Let "both" be ${t === 1 ? "" : t}y. Then only ${s.a} is ${p * m}y and only ${s.b} is ${q * m}y.\nInside the circles: ${num(N)} − ${none} = ${num(N - none)}.\nSo ${p * m + q * m + t}y = ${num(N - none)} and y = ${k}.\n${cap(s.a)} = ${num(oa)} + ${num(both)} = ${num(A)}.`,
        shortcut: `Turn every region into parts of one unit, then add the parts to get the number inside.`,
        check: solved === A && near(oa / ob, p / q) && near(oa / both, (p * m) / t),
      };
    },
  },
  {
    id: "percent-to-number",
    level: 3,
    skill: "Three sets in percent, then a count",
    make: (rng) => {
      for (;;) {
        const s = survey(rng);
        const [ab, bc, ca, t] = [ri(rng, 3, 10), ri(rng, 3, 10), ri(rng, 3, 10), pick(rng, [4, 5, 8, 10])];
        const [a, b, none] = [ri(rng, 10, 28), ri(rng, 10, 28), ri(rng, 4, 12)];
        const c = 100 - none - a - b - ab - bc - ca - t;
        if (c < 8 || c > 40) continue;
        const g: Regions = { a, b, c, ab, bc, ca, t, none };
        const T = totals(g);
        const k = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
        const ans = T.one * k;
        return {
          prompt: `In a survey, ${T.A}% of ${s.who} ${s.verb} ${s.a}, ${T.B}% ${s.verb} ${s.b} and ${T.C}% ${s.verb} ${s.c}. ${T.AB}% ${s.verb} ${s.a} and ${s.b}, ${T.BC}% ${s.verb} ${s.b} and ${s.c}, ${T.CA}% ${s.verb} ${s.a} and ${s.c}, and ${t}% ${s.verb} all three. If ${num(t * k)} ${s.who} ${s.verb} all three, how many ${s.verb} exactly one?`,
          ...opts(rng, ans, [(T.one - 3 * t) * k, T.any * k, T.two * k, (T.one + t) * k, ans + 10 * k], (n) => num(n)),
          solution: `${t}% is ${num(t * k)}, so 1% is ${k}.\nExactly one = ${T.A} + ${T.B} + ${T.C} − 2 × (${T.AB} + ${T.BC} + ${T.CA}) + 3 × ${t} = ${T.one}%.\n${T.one} × ${k} = ${num(ans)}.`,
          shortcut: `Do the whole sum in percent. Change to people only at the end.`,
          check: count(g, (x, y, z) => how(x, y, z) === 1) * k === ans && count(g, () => true) === 100,
        };
      }
    },
  },
];

/** Seconds to aim for at Easy, Medium and Hard. */
export const targets: [number, number, number] = [40, 75, 120];

export function LevelPractice() {
  return <LevelDrill id="reasoning/venn-diagrams" bank={bank} targets={targets} />;
}
