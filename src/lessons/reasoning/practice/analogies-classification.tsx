"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { num, pick, ri, sample, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

/* --------------------------------------------------------------- Word banks */

type Pair = readonly [string, string];

const TOOLS: Pair[] = [
  ["Carpenter", "Saw"], ["Tailor", "Sewing machine"], ["Blacksmith", "Anvil"], ["Potter", "Potter's wheel"], ["Farmer", "Plough"],
  ["Painter", "Paintbrush"], ["Mason", "Trowel"], ["Surgeon", "Scalpel"], ["Barber", "Razor"], ["Cobbler", "Awl"],
  ["Soldier", "Rifle"], ["Fisherman", "Fishing net"], ["Astronomer", "Telescope"], ["Miner", "Pickaxe"], ["Weaver", "Loom"], ["Archer", "Bow"],
];

const YOUNG: Pair[] = [
  ["Cow", "Calf"], ["Dog", "Puppy"], ["Cat", "Kitten"], ["Horse", "Foal"], ["Sheep", "Lamb"], ["Goat", "Kid"], ["Lion", "Cub"],
  ["Frog", "Tadpole"], ["Duck", "Duckling"], ["Pig", "Piglet"], ["Swan", "Cygnet"], ["Butterfly", "Caterpillar"], ["Owl", "Owlet"],
  ["Goose", "Gosling"], ["Kangaroo", "Joey"],
];

const CAPITALS: Pair[] = [
  ["Japan", "Tokyo"], ["France", "Paris"], ["Italy", "Rome"], ["Egypt", "Cairo"], ["Russia", "Moscow"], ["Nepal", "Kathmandu"],
  ["Bhutan", "Thimphu"], ["Bangladesh", "Dhaka"], ["China", "Beijing"], ["Canada", "Ottawa"], ["Australia", "Canberra"],
  ["Germany", "Berlin"], ["Spain", "Madrid"], ["Thailand", "Bangkok"], ["Kenya", "Nairobi"], ["Greece", "Athens"], ["Norway", "Oslo"],
  ["Cuba", "Havana"], ["Peru", "Lima"], ["Afghanistan", "Kabul"], ["Iraq", "Baghdad"], ["Portugal", "Lisbon"],
];

/** [word, opposite, a word of similar meaning (the trap)] */
const OPPOSITES: (readonly [string, string, string])[] = [
  ["Arrive", "Depart", "Reach"], ["Expand", "Contract", "Enlarge"], ["Accept", "Reject", "Receive"], ["Ancient", "Modern", "Old"],
  ["Victory", "Defeat", "Triumph"], ["Generous", "Miserly", "Liberal"], ["Bold", "Timid", "Brave"], ["Scarce", "Plentiful", "Rare"],
  ["Permanent", "Temporary", "Lasting"], ["Ascend", "Descend", "Climb"], ["Transparent", "Opaque", "Clear"], ["Friend", "Enemy", "Companion"],
  ["Humble", "Proud", "Modest"], ["Deep", "Shallow", "Profound"], ["Rough", "Smooth", "Coarse"], ["Borrow", "Lend", "Owe"],
];

/** [product, what it is made from] */
const MATERIALS: Pair[] = [
  ["Butter", "Cream"], ["Wine", "Grapes"], ["Glass", "Sand"], ["Jaggery", "Sugarcane"], ["Paper", "Wood pulp"], ["Bread", "Flour"],
  ["Linen", "Flax"], ["Silk", "Cocoon"], ["Rubber", "Latex"], ["Aluminium", "Bauxite"], ["Leather", "Animal hide"], ["Chocolate", "Cocoa"],
  ["Brick", "Clay"], ["Woollen yarn", "Fleece"], ["Steel", "Iron"], ["Omelette", "Egg"],
];

const INSTRUMENTS: Pair[] = [
  ["Thermometer", "Temperature"], ["Barometer", "Atmospheric pressure"], ["Hygrometer", "Humidity"], ["Anemometer", "Wind speed"],
  ["Ammeter", "Electric current"], ["Voltmeter", "Potential difference"], ["Odometer", "Distance travelled"], ["Seismograph", "Earthquake waves"],
  ["Lactometer", "Purity of milk"], ["Rain gauge", "Rainfall"], ["Altimeter", "Altitude"], ["Sphygmomanometer", "Blood pressure"],
  ["Lux meter", "Light intensity"], ["Ohmmeter", "Resistance"], ["Protractor", "Angle"], ["Stopwatch", "Time interval"],
];

/** [mild word, stronger word, wrong choices] */
const DEGREES: (readonly [string, string, readonly string[]])[] = [
  ["Warm", "Hot", ["Mild", "Summer", "Cold", "Heat"]],
  ["Cool", "Freezing", ["Fresh", "Winter", "Warm", "Fan"]],
  ["Breeze", "Gale", ["Air", "Fan", "Calm", "Kite"]],
  ["Drizzle", "Downpour", ["Cloud", "Dew", "Drought", "Umbrella"]],
  ["Happy", "Ecstatic", ["Cheerful", "Smile", "Sad", "Calm"]],
  ["Angry", "Furious", ["Annoyed", "Quarrel", "Calm", "Shout"]],
  ["Big", "Enormous", ["Large", "Size", "Small", "Weight"]],
  ["Tired", "Exhausted", ["Sleepy", "Rest", "Fresh", "Work"]],
  ["Hungry", "Starving", ["Thirsty", "Food", "Full", "Meal"]],
  ["Afraid", "Terrified", ["Nervous", "Fear", "Brave", "Ghost"]],
  ["Surprised", "Astonished", ["Curious", "Gift", "Bored", "Sudden"]],
  ["Dislike", "Hate", ["Ignore", "Enemy", "Like", "Complain"]],
  ["Good", "Excellent", ["Fair", "Prize", "Bad", "Average"]],
  ["Damp", "Soaked", ["Moist", "Water", "Dry", "Towel"]],
  ["Small", "Tiny", ["Little", "Short", "Huge", "Child"]],
  ["Sad", "Miserable", ["Unhappy", "Tears", "Glad", "Quiet"]],
];

/** Groups for "odd word out": no word belongs to two groups. */
const GROUPS: { kind: string; words: string[]; odd: string[] }[] = [
  { kind: "a planet", words: ["Mars", "Venus", "Jupiter", "Saturn", "Neptune", "Uranus"], odd: ["Moon", "Sun"] },
  { kind: "a metal", words: ["Iron", "Copper", "Gold", "Silver", "Zinc", "Aluminium"], odd: ["Oxygen", "Sulphur", "Nitrogen"] },
  { kind: "a bird", words: ["Parrot", "Crow", "Sparrow", "Peacock", "Pigeon", "Eagle"], odd: ["Bat"] },
  { kind: "a fish", words: ["Shark", "Rohu", "Tuna", "Salmon", "Sardine", "Catla"], odd: ["Whale", "Dolphin"] },
  { kind: "an insect", words: ["Ant", "Honeybee", "Butterfly", "Mosquito", "Housefly", "Cockroach"], odd: ["Spider", "Scorpion"] },
  { kind: "a string instrument", words: ["Sitar", "Veena", "Violin", "Guitar", "Sarod", "Santoor"], odd: ["Flute", "Tabla", "Shehnai"] },
  { kind: "a river", words: ["Ganga", "Yamuna", "Godavari", "Narmada", "Mahanadi", "Kaveri"], odd: ["Chilika", "Aravalli"] },
  { kind: "a reptile", words: ["Snake", "Lizard", "Crocodile", "Turtle", "Chameleon", "Gecko"], odd: ["Frog", "Toad"] },
  { kind: "a flat (2D) shape", words: ["Triangle", "Square", "Rectangle", "Pentagon", "Hexagon", "Rhombus"], odd: ["Cube", "Sphere", "Cone"] },
  { kind: "a unit of length", words: ["Metre", "Mile", "Inch", "Yard", "Foot", "Kilometre"], odd: ["Litre", "Kilogram"] },
];

/** Word pairs that share one relation, always written in the same order. */
const RELATIONS: { say: string; pairs: Pair[] }[] = [
  { say: "the first makes the second", pairs: [["Author", "Novel"], ["Poet", "Poem"], ["Baker", "Cake"], ["Sculptor", "Statue"], ["Composer", "Symphony"], ["Weaver", "Cloth"]] },
  { say: "the first is a part of the second", pairs: [["Petal", "Flower"], ["Page", "Book"], ["Spoke", "Wheel"], ["Chapter", "Novel"], ["Rung", "Ladder"], ["Blade", "Fan"]] },
  { say: "the first is the study of the second", pairs: [["Botany", "Plants"], ["Zoology", "Animals"], ["Seismology", "Earthquakes"], ["Entomology", "Insects"], ["Ornithology", "Birds"], ["Astronomy", "Stars"]] },
  { say: "the first lives in the second", pairs: [["Bee", "Hive"], ["Lion", "Den"], ["Horse", "Stable"], ["Bird", "Nest"], ["Dog", "Kennel"], ["Pig", "Sty"]] },
  { say: "the first is a group of the second", pairs: [["Flock", "Sheep"], ["Swarm", "Bees"], ["Herd", "Cattle"], ["Fleet", "Ships"], ["Pack", "Wolves"], ["Bunch", "Keys"]] },
];

/* ------------------------------------------------------------- Letter tools */

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const L = (p: number) => LETTERS[((((p - 1) % 26) + 26) % 26)];
const P = (c: string) => LETTERS.indexOf(c) + 1;
const shift = (w: string, k: number) => [...w].map((c) => L(P(c) + k)).join("");
const rev = (w: string) => [...w].reverse().join("");
const signed = (k: number) => (k > 0 ? `+${k}` : `−${-k}`);

const WORDS3 = ["CAT", "DOG", "SUN", "PEN", "BOX", "MAP", "CUP", "HAT", "BUS", "KEY", "FAN", "JAR", "NET", "OWL", "RAT", "LIP"];
const WORDS4 = ["FROG", "LAMP", "DESK", "BIRD", "MILK", "ROAD", "FISH", "TREE", "COLD", "WIND", "GOLD", "RAIN", "SHIP", "BOOK", "PARK", "KITE"];

/* ------------------------------------------------------------- Number tools */

type Rule = { name: string; f: (n: number) => number; say: (n: number) => string };
const R = {
  sq: { name: "n²", f: (n) => n * n, say: (n) => `${n}²` },
  cube: { name: "n³", f: (n) => n ** 3, say: (n) => `${n}³` },
  sqp: { name: "n² + 1", f: (n) => n * n + 1, say: (n) => `${n}² + 1` },
  sqm: { name: "n² − 1", f: (n) => n * n - 1, say: (n) => `${n}² − 1` },
  cup: { name: "n³ + 1", f: (n) => n ** 3 + 1, say: (n) => `${n}³ + 1` },
  cum: { name: "n³ − 1", f: (n) => n ** 3 - 1, say: (n) => `${n}³ − 1` },
  up: { name: "n(n + 1)", f: (n) => n * (n + 1), say: (n) => `${n} × ${n + 1}` },
  down: { name: "n(n − 1)", f: (n) => n * (n - 1), say: (n) => `${n} × ${n - 1}` },
  twice: { name: "2n²", f: (n) => 2 * n * n, say: (n) => `2 × ${n}²` },
  cuAdd: { name: "n³ + n", f: (n) => n ** 3 + n, say: (n) => `${n}³ + ${n}` },
  cuSub: { name: "n³ − n", f: (n) => n ** 3 - n, say: (n) => `${n}³ − ${n}` },
  cuSq: { name: "n³ + n²", f: (n) => n ** 3 + n * n, say: (n) => `${n}³ + ${n}²` },
  cuLess: { name: "n³ − n²", f: (n) => n ** 3 - n * n, say: (n) => `${n}³ − ${n}²` },
} satisfies Record<string, Rule>;

/** Every common rule a solver might try. */
const COMMON: ((n: number) => number)[] = [
  ...Object.values(R).map((r) => r.f),
  (n) => 2 * n,
  (n) => 3 * n,
  (n) => 2 * n + 1,
  (n) => 2 * n - 1,
  (n) => 3 * n + 1,
  (n) => 3 * n - 1,
  (n) => n * n + 2,
  (n) => n * n - 2,
];

/** Every value the query could take under a common rule that fits both example pairs. */
function predictions(a: number, b: number, fa: number, fb: number, x: number): number[] {
  return COMMON.filter((f) => f(a) === fa && f(b) === fb).map((f) => f(x));
}

/** The query value under the straight line through both examples: never offered as a wrong option. */
function straightLine(a: number, b: number, fa: number, fb: number, x: number): number {
  return fa + ((fb - fa) / (b - a)) * (x - a);
}

/** Text options from numbers: distinct, positive, the right one plus three. */
function numberOpts(rng: Rng, right: number, wrong: number[]) {
  const extra = [right + 2, right - 2, right + 10, right - 10, right + 1];
  return textOpts(
    rng,
    num(right),
    [wrong[0], ...shuffle(rng, wrong.slice(1)), ...extra].filter((v) => v > 0 && v !== right).map((v) => num(v)),
  );
}
const val = (s: string) => Number(s.replace(/,/g, ""));

function pairAnalogy(rng: Rng, rules: Rule[], lo: number, hi: number) {
  for (;;) {
    const rule = pick(rng, rules);
    const [a, b, x] = sample(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), 3);
    const [fa, fb, ans] = [rule.f(a), rule.f(b), rule.f(x)];
    const q = numberOpts(rng, ans, [rule.f(x + 1), x * x === ans ? x * (x + 1) : x * x, ans + x, ans - x, 2 * x, rule.f(x - 1)]);
    const could = predictions(a, b, fa, fb, x);
    const line = straightLine(a, b, fa, fb, x);
    const bad = q.options.some((o, i) => i !== q.answer && (could.includes(val(o)) || val(o) === line));
    if (bad || could.some((v) => v !== ans)) continue;
    return {
      prompt: `${a} : ${num(fa)} :: ${b} : ${num(fb)} :: ${x} : ?`,
      ...q,
      solution: `${rule.say(a)} = ${num(fa)} and ${rule.say(b)} = ${num(fb)}.\nSo the rule is ${rule.name}.\nFor ${x}: ${rule.say(x)} = ${num(ans)}.`,
      shortcut: `Test squares and cubes first, then check your rule on the second pair before you use it.`,
      check: could.length > 0 && could.every((v) => v === val(q.options[q.answer])),
    };
  }
}

/** A question of the form "A : B :: C : ?" from a list of certain word pairs. */
function wordAnalogy(rng: Rng, bank: readonly Pair[], say: (a: string, b: string) => string, shortcut: string) {
  const [[a, b], [c, d], ...others] = sample(rng, bank, 8);
  const q = textOpts(rng, d, [...others.map((p) => p[1]), b]);
  return {
    prompt: `${a} : ${b} :: ${c} : ?`,
    ...q,
    solution: `Make a sentence with the first pair: ${say(a, b)}.\nUse the same sentence: ${say(c, d)}.\nSo the answer is ${d}.`,
    shortcut,
    check: bank.filter((p) => p[0] === c).length === 1 && q.options.filter((o) => bank.some((p) => p[0] === c && p[1] === o)).join() === d,
  };
}

/* ------------------------------------------------------------- Triple tools */

type Triple = { name: string; f: (a: number, b: number) => number; say: (a: number, b: number) => string };
const TRIPLES: Triple[] = [
  { name: "multiply the first two, then add the first", f: (a, b) => a * b + a, say: (a, b) => `${a} × ${b} + ${a}` },
  { name: "multiply the first two, then take away the second", f: (a, b) => a * b - b, say: (a, b) => `${a} × ${b} − ${b}` },
  { name: "square the first, then add the second", f: (a, b) => a * a + b, say: (a, b) => `${a}² + ${b}` },
  { name: "add the first two, then double", f: (a, b) => (a + b) * 2, say: (a, b) => `(${a} + ${b}) × 2` },
  { name: "multiply the first two, then add 1", f: (a, b) => a * b + 1, say: (a, b) => `${a} × ${b} + 1` },
  { name: "add the squares of the first two", f: (a, b) => a * a + b * b, say: (a, b) => `${a}² + ${b}²` },
  { name: "multiply the first two, then add both", f: (a, b) => a * b + a + b, say: (a, b) => `${a} × ${b} + ${a} + ${b}` },
];
const ALL_TRIPLE: ((a: number, b: number) => number)[] = [
  ...TRIPLES.map((t) => t.f),
  (a, b) => a + b,
  (a, b) => a * b,
  (a, b) => a * b - a,
  (a, b) => a * b + b,
  (a, b) => a * b - 1,
  (a, b) => (a + b) * 3,
  (a, b) => (a + b) ** 2,
  (a, b) => (a - b) ** 2,
  (a, b) => a * a - b,
  (a, b) => b * b + a,
  (a, b) => a * a - b * b,
  (a, b) => 2 * a + b,
  (a, b) => a + 2 * b,
  (a, b) => a * b * 2,
];

/* ------------------------------------------------------------ Position codes */

type Code = { name: string; f: (w: string) => number; say: (w: string) => string };
const positions = (w: string) => [...w].map(P);
const total = (w: string) => positions(w).reduce((x, y) => x + y, 0);
const CODES: Code[] = [
  { name: "the sum of letter positions × the number of letters", f: (w) => total(w) * w.length, say: (w) => `(${positions(w).join(" + ")}) × ${w.length}` },
  { name: "the sum of letter positions + the number of letters", f: (w) => total(w) + w.length, say: (w) => `${positions(w).join(" + ")} + ${w.length}` },
  { name: "the sum of opposite letter positions (27 − position)", f: (w) => 27 * w.length - total(w), say: (w) => positions(w).map((p) => 27 - p).join(" + ") },
  { name: "twice the sum of letter positions", f: (w) => 2 * total(w), say: (w) => `(${positions(w).join(" + ")}) × 2` },
];
const ALL_CODES: ((w: string) => number)[] = [...CODES.map((c) => c.f), total, (w) => total(w) - w.length, (w) => P(w[0]) * w.length];

const LETTER_NUMBER: Rule[] = [
  R.sq,
  R.sqp,
  R.sqm,
  R.up,
  { name: "2n + 1", f: (n) => 2 * n + 1, say: (n) => `2 × ${n} + 1` },
  { name: "3n − 1", f: (n) => 3 * n - 1, say: (n) => `3 × ${n} − 1` },
  { name: "27 − n", f: (n) => 27 - n, say: (n) => `27 − ${n}` },
];

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "number-square",
    level: 1,
    skill: "Square and cube pairs",
    make: (rng) => pairAnalogy(rng, [R.sq, R.sq, R.cube], 3, 12),
  },
  {
    id: "letter-shift",
    level: 1,
    skill: "Letter shift analogy",
    make: (rng) => {
      const [a, b] = sample(rng, WORDS3, 2);
      const k = pick(rng, [1, 2, 3, -1, -2]);
      const right = shift(b, k);
      const q = textOpts(rng, right, [shift(b, -k), rev(right), shift(b, k + 1), shift(b, k - 1), shift(b, k).slice(0, 2) + L(P(b[2]))].filter((w) => w !== b));
      return {
        prompt: `${a} : ${shift(a, k)} :: ${b} : ?`,
        ...q,
        solution: `Each letter of ${a} moves ${signed(k)} to give ${shift(a, k)}.\nMove each letter of ${b} by ${signed(k)} too: ${[...b].map((c) => `${c} to ${L(P(c) + k)}`).join(", ")}.\nAnswer: ${right}.`,
        shortcut: `Check only the first letter against the options, then the last. That often leaves one.`,
        check: shift(q.options[q.answer], -k) === b,
      };
    },
  },
  {
    id: "worker-tool",
    level: 1,
    skill: "Worker and tool",
    make: (rng) => wordAnalogy(rng, TOOLS, (w, t) => `the tool of the ${w.toLowerCase()} is the ${t.toLowerCase()}`, `Keep the order: worker first, then the tool.`),
  },
  {
    id: "animal-young",
    level: 1,
    skill: "Animal and its young",
    make: (rng) => wordAnalogy(rng, YOUNG, (a, y) => `the young of the ${a.toLowerCase()} is called: ${y.toLowerCase()}`, `Say the full sentence "the young one of a ... is a ...".`),
  },
  {
    id: "country-capital",
    level: 1,
    skill: "Country and capital",
    make: (rng) => wordAnalogy(rng, CAPITALS, (c, k) => `${c} has its capital at ${k}`, `The biggest or best-known city is not always the capital (Canberra, not Sydney).`),
  },
  {
    id: "opposite",
    level: 1,
    skill: "Word and its opposite",
    make: (rng) => {
      const [[a, b], [c, d, like], ...others] = sample(rng, OPPOSITES, 5);
      const q = textOpts(rng, d, [like, ...shuffle(rng, others.map((o) => o[1]))]);
      return {
        prompt: `${a} : ${b} :: ${c} : ?`,
        ...q,
        solution: `${a} and ${b} are opposites.\nThe opposite of ${c} is ${d}.\n${like} is close in meaning to ${c}, so it is a trap. Answer: ${d}.`,
        shortcut: `Name the link (opposite or same meaning) before you look at the options.`,
        check: q.options.filter((o) => OPPOSITES.some((p) => p[0] === c && p[1] === o)).join() === d,
      };
    },
  },
  {
    id: "odd-word",
    level: 1,
    skill: "Odd word out",
    make: (rng) => {
      const group = pick(rng, GROUPS);
      const three = sample(rng, group.words, 3);
      const odd = pick(rng, group.odd);
      const q = textOpts(rng, odd, three);
      const out = q.options.filter((o) => !group.words.includes(o));
      return {
        prompt: "Find the odd one out.",
        ...q,
        solution: `${three.join(", ")}: each of these is ${group.kind}.\n${odd} is not. Answer: ${odd}.`,
        shortcut: `Find a property that three share, not just two.`,
        check: out.length === 1 && out[0] === odd,
      };
    },
  },
  {
    id: "odd-number",
    level: 1,
    skill: "Odd number out",
    make: (rng) => {
      const isPrime = (n: number) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d !== 0);
      const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));
      const isCube = (n: number) => Number.isInteger(Math.round(Math.cbrt(n))) && Math.round(Math.cbrt(n)) ** 3 === n;
      const digits = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);
      const mult = (k: number) => (n: number) => n % k === 0;
      const kinds = [
        { is: isSquare, say: "a perfect square", pool: Array.from({ length: 22 }, (_, i) => (i + 4) ** 2), odd: (n: number) => n + pick(rng, [-2, 2, 4, -4, 5]) },
        { is: isCube, say: "a perfect cube", pool: Array.from({ length: 10 }, (_, i) => (i + 2) ** 3), odd: (n: number) => n + pick(rng, [-2, 2, 4, -4, 9]) },
        { is: isPrime, say: "a prime number", pool: Array.from({ length: 180 }, (_, i) => i + 11).filter(isPrime), odd: (n: number) => n + pick(rng, [2, -2, 4, -4]) },
        { is: mult(7), say: "a multiple of 7", pool: Array.from({ length: 20 }, (_, i) => 7 * (i + 3)), odd: (n: number) => n + pick(rng, [-2, 2, 3, -3, 4]) },
        { is: mult(11), say: "a multiple of 11", pool: Array.from({ length: 30 }, (_, i) => 11 * (i + 2)), odd: (n: number) => n + pick(rng, [-2, 2, 3, -3]) },
        { is: mult(13), say: "a multiple of 13", pool: Array.from({ length: 20 }, (_, i) => 13 * (i + 2)), odd: (n: number) => n + pick(rng, [-2, 2, 4, -4]) },
      ];
      const props: ((n: number, all: number[]) => boolean | number)[] = [
        (n) => n % 2 === 0,
        isPrime,
        isSquare,
        isCube,
        ...[3, 4, 5, 6, 7, 9, 11, 13].map(mult),
        (n) => digits(n),
        (n) => digits(n) % 2,
        (n) => n % 10,
        (n) => String(n).length,
      ];
      for (;;) {
        const kind = pick(rng, kinds);
        const three = sample(rng, kind.pool, 3);
        const odd = kind.odd(pick(rng, kind.pool));
        const four = [...three, odd];
        if (kind.is(odd) || odd < 2 || new Set(four).size !== 4) continue;
        /* every property that singles out exactly one number must single out our answer */
        const clash = props.some((p) => {
          const v = four.map((n) => p(n, four));
          return four.some((n, i) => n !== odd && v.filter((x) => x !== v[i]).length === 3 && v.filter((x, j) => j !== i && x === v[(i + 1) % 4]).length === 3);
        });
        if (clash) continue;
        const q = textOpts(rng, num(odd), three.map((n) => num(n)));
        const outs = q.options.filter((o) => !kind.is(val(o)));
        return {
          prompt: "Find the odd one out.",
          ...q,
          solution: `${three.map((n) => num(n)).join(", ")}: each of these is ${kind.say}.\n${num(odd)} is not. Answer: ${num(odd)}.`,
          shortcut: `Try squares, cubes, primes and multiples, in that order.`,
          check: outs.length === 1 && outs[0] === num(odd),
        };
      }
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "number-n-n1",
    level: 2,
    skill: "Number pairs: square or cube with a step",
    make: (rng) => pairAnalogy(rng, [R.up, R.down, R.sqp, R.sqm, R.cum, R.cup, R.twice], 4, 13),
  },
  {
    id: "reverse-shift",
    level: 2,
    skill: "Reverse the letters, then shift",
    make: (rng) => {
      const [a, b, c] = sample(rng, WORDS4, 3);
      const k = pick(rng, [0, 1, -1, 2]);
      const code = (w: string) => shift(rev(w), k);
      const right = code(c);
      const q = textOpts(rng, right, [shift(c, k), shift(rev(c), k + 1), shift(rev(c), -k), shift(rev(c), k - 1), rev(c), right.slice(2) + right.slice(0, 2)]);
      const moved = k === 0 ? "Nothing else changes." : `Then each letter moves ${signed(k)}.`;
      return {
        prompt: `${a} : ${code(a)} :: ${b} : ${code(b)} :: ${c} : ?`,
        ...q,
        solution: `The word is written backwards: ${a} becomes ${rev(a)}. ${moved}\nBackwards, ${c} is ${rev(c)}.\n${k === 0 ? "So the code is" : `Moving ${signed(k)} gives`} ${right}.`,
        shortcut: `If the first letter of the code is near the last letter of the word, the word has been reversed.`,
        check: rev(shift(q.options[q.answer], -k)) === c,
      };
    },
  },
  {
    id: "odd-letters",
    level: 2,
    skill: "Odd letter group",
    make: (rng) => {
      const g = pick(rng, [2, 3, 4]);
      const group = (p: number, g2: number) => L(p) + L(p + g) + L(p + g + g2);
      const vowels = (w: string) => /[AEIOU]/.test(w);
      for (;;) {
        const starts = sample(rng, Array.from({ length: 25 - 2 * g }, (_, i) => i + 1), 4);
        const three = starts.slice(0, 3).map((p) => group(p, g));
        const odd = group(starts[3], g + pick(rng, [-1, 1]));
        const all = [...three, odd];
        if (new Set(all.join("")).size < 11) continue;
        const withVowel = all.filter(vowels);
        if ((withVowel.length === 1 && withVowel[0] !== odd) || (withVowel.length === 3 && vowels(odd))) continue;
        const q = textOpts(rng, odd, three);
        const gapsOf = (w: string) => `${P(w[1]) - P(w[0])},${P(w[2]) - P(w[1])}`;
        const outs = q.options.filter((o) => gapsOf(o) !== `${g},${g}`);
        const [x, y] = gapsOf(odd).split(",");
        return {
          prompt: "Find the odd letter group.",
          ...q,
          solution: `In ${three.join(", ")} each letter is ${g} places after the one before.\nIn ${odd} the jumps are ${x} and ${y}.\nSo the odd group is ${odd}.`,
          shortcut: `Write the jump between the letters under each option.`,
          check: outs.length === 1 && outs[0] === odd,
        };
      }
    },
  },
  {
    id: "raw-material",
    level: 2,
    skill: "Product and raw material",
    make: (rng) => wordAnalogy(rng, MATERIALS, (p, m) => `${p.toLowerCase()} is made from ${m.toLowerCase()}`, `The order is product first, then what it is made from.`),
  },
  {
    id: "triple-simple",
    level: 2,
    skill: "Number triples with one rule",
    make: (rng) => {
      for (;;) {
        const rule = pick(rng, [
          { say: (a: number, b: number) => `${a} + ${b}`, f: (a: number, b: number) => a + b, name: "add the first two" },
          { say: (a: number, b: number) => `${a} × ${b}`, f: (a: number, b: number) => a * b, name: "multiply the first two" },
          { say: (a: number, b: number) => `(${a} + ${b}) × 2`, f: (a: number, b: number) => (a + b) * 2, name: "add the first two, then double" },
          { say: (a: number, b: number) => `(${a} + ${b}) × 3`, f: (a: number, b: number) => (a + b) * 3, name: "add the first two, then multiply by 3" },
        ]);
        const rows = [0, 1, 2].map(() => [ri(rng, 3, 12), ri(rng, 3, 12)]);
        if (new Set(rows.map((r) => [...r].sort().join())).size !== 3) continue;
        const [x, y, z] = rows.map(([a, b]) => rule.f(a, b));
        const [a, b] = rows[2];
        const fits = ALL_TRIPLE.filter((f) => f(rows[0][0], rows[0][1]) === x && f(rows[1][0], rows[1][1]) === y);
        if (fits.some((f) => f(a, b) !== z)) continue;
        const q = numberOpts(rng, z, [a * b, a + b, (a + b) * 2, z + a, z - b]);
        return {
          prompt: `(${rows[0].join(", ")}, ${x}), (${rows[1].join(", ")}, ${y}), (${a}, ${b}, ?)`,
          ...q,
          solution: `The rule is: ${rule.name}.\n${rule.say(rows[0][0], rows[0][1])} = ${x} and ${rule.say(rows[1][0], rows[1][1])} = ${y}.\nSo ${rule.say(a, b)} = ${z}.`,
          shortcut: `Compare the third number with the sum and the product of the first two.`,
          check: fits.length > 0 && fits.every((f) => f(a, b) === val(q.options[q.answer])),
        };
      }
    },
  },
  {
    id: "instrument",
    level: 2,
    skill: "Instrument and what it measures",
    make: (rng) => wordAnalogy(rng, INSTRUMENTS, (i, m) => `the ${i.toLowerCase()} is used to measure ${m.toLowerCase()}`, `Match the instrument to the exact quantity, not to a related idea.`),
  },
  {
    id: "intensity",
    level: 2,
    skill: "Mild word and strong word",
    make: (rng) => {
      const [[a, b], [c, d, wrong]] = sample(rng, DEGREES, 2);
      const q = textOpts(rng, d, shuffle(rng, wrong));
      return {
        prompt: `${a} : ${b} :: ${c} : ?`,
        ...q,
        solution: `${b} is a much stronger form of ${a}.\nWe need a much stronger form of ${c}, and that is ${d}.\nAnswer: ${d}.`,
        shortcut: `A word of the same strength, a linked noun and an opposite are the usual traps.`,
        check: DEGREES.filter((e) => e[0] === c).length === 1 && q.options.filter((o) => !wrong.includes(o)).join() === d,
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "triple-two-step",
    level: 3,
    skill: "Two-step triple rule",
    make: (rng) => {
      for (;;) {
        const rule = pick(rng, TRIPLES);
        const rows = [0, 1, 2].map(() => [ri(rng, 3, 11), ri(rng, 2, 9)]);
        if (new Set(rows.map((r) => r.join())).size !== 3 || rows.some(([a, b]) => a === b)) continue;
        const [x, y, z] = rows.map(([a, b]) => rule.f(a, b));
        const [a, b] = rows[2];
        const fits = ALL_TRIPLE.filter((f) => f(rows[0][0], rows[0][1]) === x && f(rows[1][0], rows[1][1]) === y);
        if (fits.some((f) => f(a, b) !== z)) continue;
        const q = numberOpts(rng, z, [a * b, a * b + b, a * b - a, a * a + b, (a + b) * 2, z + a]);
        return {
          prompt: `The three numbers in each group follow the same rule.\n(${rows[0].join(", ")}, ${x}), (${rows[1].join(", ")}, ${y}), (${a}, ${b}, ?)`,
          ...q,
          solution: `The rule is: ${rule.name}.\n${rule.say(rows[0][0], rows[0][1])} = ${x}.\n${rule.say(rows[1][0], rows[1][1])} = ${y}.\nSo ${rule.say(a, b)} = ${z}.`,
          shortcut: `Start from the third number: see how far it is from the product of the first two.`,
          check: fits.length > 0 && fits.every((f) => f(a, b) === val(q.options[q.answer])),
        };
      }
    },
  },
  {
    id: "odd-pair",
    level: 3,
    skill: "Odd number pair",
    make: (rng) => {
      for (;;) {
        const rule = pick(rng, [R.cuSub, R.cuAdd, R.cuSq, R.cuLess]);
        const ns = sample(rng, [3, 4, 5, 6, 7, 8, 9, 11], 4);
        const oddN = ns[3];
        const off = rule.f(oddN) + pick(rng, [-oddN, oddN, -2, 2, -10, 10]);
        const pairs = ns.map((n, i) => [n, i === 3 ? off : rule.f(n)]);
        const text = pairs.map(([n, v]) => `${n} : ${num(v)}`);
        /* no rule may fit exactly three pairs and point at a different one */
        const clash = COMMON.some((f) => {
          const bad = pairs.map(([n, v], i) => (f(n) === v ? -1 : i)).filter((i) => i >= 0);
          return bad.length === 1 && bad[0] !== 3;
        });
        if (off <= 0 || clash) continue;
        const q = textOpts(rng, text[3], text.slice(0, 3));
        const outs = q.options.filter((o) => {
          const [n, v] = o.split(" : ").map(val);
          return rule.f(n) !== v;
        });
        return {
          prompt: "Three of these pairs follow the same rule. Find the odd pair.",
          ...q,
          solution: `The rule is ${rule.name}.\n${pairs.slice(0, 3).map(([n, v]) => `${rule.say(n)} = ${num(v)}`).join(".\n")}.\nBut ${rule.say(oddN)} = ${num(rule.f(oddN))}, not ${num(off)}. So the odd pair is ${text[3]}.`,
          shortcut: `Compare each second number with the cube of the first.`,
          check: outs.length === 1 && outs[0] === text[3],
        };
      }
    },
  },
  {
    id: "position-code",
    level: 3,
    skill: "Words coded by letter positions",
    make: (rng) => {
      for (;;) {
        const code = pick(rng, CODES);
        const [a, b] = sample(rng, WORDS3, 2);
        const c = pick(rng, WORDS4);
        const [x, y, z] = [code.f(a), code.f(b), code.f(c)];
        const fits = ALL_CODES.filter((f) => f(a) === x && f(b) === y);
        if (fits.some((f) => f(c) !== z)) continue;
        const q = numberOpts(rng, z, [total(c), total(c) * 3, total(c) + 3, z + c.length, z - c.length, 2 * total(c)]);
        return {
          prompt: `${a} : ${x} :: ${b} : ${y} :: ${c} : ?`,
          ...q,
          solution: `The number is ${code.name}.\nFor ${a}: ${code.say(a)} = ${x}.\nFor ${b}: ${code.say(b)} = ${y}.\nFor ${c}: ${code.say(c)} = ${z}.`,
          shortcut: `Add the positions of the first word, then see what turns that total into the given number. Count the letters too.`,
          check: fits.length > 0 && fits.every((f) => f(c) === val(q.options[q.answer])),
        };
      }
    },
  },
  {
    id: "odd-triple",
    level: 3,
    skill: "Odd number triple",
    make: (rng) => {
      for (;;) {
        const rule = pick(rng, TRIPLES);
        const rows = [0, 1, 2, 3].map(() => [ri(rng, 3, 11), ri(rng, 2, 9)]);
        if (new Set(rows.map((r) => r.join())).size !== 4 || rows.some(([a, b]) => a === b)) continue;
        const [oa, ob] = rows[3];
        const off = rule.f(oa, ob) + pick(rng, [-3, -2, -1, 1, 2, 3]);
        const all = rows.map(([a, b], i) => [a, b, i === 3 ? off : rule.f(a, b)]);
        const clash = ALL_TRIPLE.some((f) => {
          const bad = all.map(([a, b, c], i) => (f(a, b) === c ? -1 : i)).filter((i) => i >= 0);
          return bad.length === 1 && bad[0] !== 3;
        });
        /* parity of the third number must not single out a different triple */
        const odds = all.filter((t) => t[2] % 2 === 1);
        if (off <= 0 || clash || (odds.length === 1 && odds[0] !== all[3]) || (odds.length === 3 && all[3][2] % 2 === 1)) continue;
        const text = all.map((t) => `(${t.join(", ")})`);
        const q = textOpts(rng, text[3], text.slice(0, 3));
        const outs = q.options.filter((o) => {
          const [a, b, c] = o.slice(1, -1).split(", ").map(Number);
          return rule.f(a, b) !== c;
        });
        return {
          prompt: "Three of these triples follow the same rule. Find the odd one.",
          ...q,
          solution: `The rule is: ${rule.name}.\n${rows.slice(0, 3).map(([a, b]) => `${rule.say(a, b)} = ${rule.f(a, b)}`).join(".\n")}.\nBut ${rule.say(oa, ob)} = ${rule.f(oa, ob)}, not ${off}. So the odd one is ${text[3]}.`,
          shortcut: `Find a rule that fits two triples, then test it on the other two.`,
          check: outs.length === 1 && outs[0] === text[3],
        };
      }
    },
  },
  {
    id: "letter-number",
    level: 3,
    skill: "Letters turned into numbers",
    make: (rng) => {
      for (;;) {
        const rule = pick(rng, LETTER_NUMBER);
        const letters = sample(rng, Array.from({ length: 13 }, (_, i) => i + 2), 9);
        const words = [0, 1, 2].map((i) => letters.slice(3 * i, 3 * i + 3));
        const word = (w: number[]) => w.map(L).join("");
        const code = (w: number[], f: (n: number) => number) => w.map(f).join("-");
        const [a, b, c] = words;
        const right = code(c, rule.f);
        const fits = LETTER_NUMBER.filter((r) => code(a, r.f) === code(a, rule.f) && code(b, r.f) === code(b, rule.f));
        const q = textOpts(rng, right, [
          code(c, (n) => rule.f(n) + 1),
          code([c[0], c[1], c[2] + 1], rule.f),
          ...shuffle(rng, [code(c, (n) => n * n), code([c[1], c[0], c[2]], rule.f), code(c, (n) => rule.f(n) - 1), code(c, (n) => 2 * n)]),
        ]);
        if (q.options.length !== 4) continue;
        return {
          prompt: `${word(a)} : ${code(a, rule.f)} :: ${word(b)} : ${code(b, rule.f)} :: ${word(c)} : ?`,
          ...q,
          solution: `Turn each letter into its position n. The number shown is ${rule.name}.\n${word(c)} has positions ${c.join(", ")}.\n${c.map((n) => `${rule.say(n)} = ${rule.f(n)}`).join(".\n")}.\nAnswer: ${right}.`,
          shortcut: `Write the positions under the letters first, then compare each with its number.`,
          check: fits.length === 1 && q.options[q.answer].split("-").every((v, i) => Number(v) === rule.f(P(word(c)[i]))),
        };
      }
    },
  },
  {
    id: "same-number-pair",
    level: 3,
    skill: "Pair with the same number rule",
    make: (rng) => {
      for (;;) {
        const rule = pick(rng, [R.sqm, R.sqp, R.up, R.down, R.cum, R.cup, R.twice, R.cuSub]);
        const [a, b, x, p, r, s] = sample(rng, [3, 4, 5, 6, 7, 8, 9, 11, 12], 6);
        const [fa, fb] = [rule.f(a), rule.f(b)];
        const fits = COMMON.filter((f) => f(a) === fa && f(b) === fb);
        const right = `${x} : ${num(rule.f(x))}`;
        const near = pick(rng, [R.sq, R.sqm, R.sqp, R.up, R.down].filter((t) => t.f(p) !== rule.f(p)));
        const wrong = [`${p} : ${num(near.f(p))}`, `${r} : ${num(rule.f(r) + pick(rng, [-2, 2, -r, r]))}`, `${s} : ${num(rule.f(s + 1))}`];
        const holds = (o: string, f: (n: number) => number) => {
          const [n, v] = o.split(" : ").map(val);
          return f(n) === v;
        };
        if (wrong.some((w) => val(w.split(" : ")[1]) <= 0 || [...fits, rule.f].some((f) => holds(w, f)))) continue;
        const q = textOpts(rng, right, wrong);
        if (q.options.length !== 4 || fits.some((f) => f(x) !== rule.f(x))) continue;
        return {
          prompt: `${a} : ${num(fa)} and ${b} : ${num(fb)}. Which pair is related in the same way?`,
          ...q,
          solution: `${rule.say(a)} = ${num(fa)} and ${rule.say(b)} = ${num(fb)}, so the rule is ${rule.name}.\n${rule.say(x)} = ${num(rule.f(x))}.\nThe matching pair is ${right}.`,
          shortcut: `Fix the rule from both given pairs, then test each option with it.`,
          check: fits.length > 0 && q.options.filter((o) => fits.some((f) => holds(o, f))).join() === right,
        };
      }
    },
  },
  {
    id: "same-relation",
    level: 3,
    skill: "Pair with the same word relation",
    make: (rng) => {
      const [main, ...rest] = shuffle(rng, RELATIONS);
      const [stem, ans, flip] = sample(rng, main.pairs, 3);
      const show = (p: Pair) => `${p[0]} : ${p[1]}`;
      const back = (p: Pair): Pair => [p[1], p[0]];
      const others = sample(rng, rest, 2).map((g) => pick(rng, g.pairs));
      const right = show(ans);
      const q = textOpts(rng, right, [show(back(flip)), ...others.map(show)]);
      return {
        prompt: `Which pair has the same relation as ${show(stem)}?`,
        ...q,
        solution: `In ${show(stem)}, ${main.say}.\n${right} has the same link, in the same order.\n${show(back(flip))} has the two words the wrong way round. Answer: ${right}.`,
        shortcut: `Say the first pair as a sentence and keep the word order.`,
        check: q.options.filter((o) => main.pairs.some((p) => show(p) === o)).join() === right,
      };
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/analogies-classification" bank={bank} />;
}
