"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { num, opts, pick, ri, sample, shuffle, textOpts, unit, type Rng, type Template } from "@/lib/practice";

/* ------------------------------------------------------------ Painted blocks: look at every small cube */
// Face order used everywhere below: left, right, front, back, bottom, top. null = not painted.
type Paint = readonly (string | null)[];
const FACE = ["left", "right", "front", "back", "bottom", "top"];
const ALL = ["p", "p", "p", "p", "p", "p"];

/** For each small cube of an l × w × h block, the paint on its outside faces. */
function cells(l: number, w: number, h: number, paint: Paint = ALL): string[][] {
  const out: string[][] = [];
  for (let x = 0; x < l; x++)
    for (let y = 0; y < w; y++)
      for (let z = 0; z < h; z++) {
        const touch = [x === 0, x === l - 1, y === 0, y === w - 1, z === 0, z === h - 1];
        out.push(paint.flatMap((c, i) => (c !== null && touch[i] ? [c] : [])));
      }
  return out;
}
const withFaces = (all: string[][], k: number) => all.filter((c) => c.length === k).length;

/* ------------------------------------------------------------ Dice: all 24 turns */
// Positions: 0 top, 1 bottom, 2 front, 3 back, 4 right, 5 left. new[i] = old[turn[i]].
type Die = number[];
const turn = (d: Die, p: readonly number[]) => p.map((i) => d[i]);
const ROTS: number[][] = (() => {
  const gens = [
    [0, 1, 4, 5, 3, 2], // spin on the table
    [3, 2, 0, 1, 4, 5], // tip forward
  ];
  const seen = new Map<string, number[]>([["012345", [0, 1, 2, 3, 4, 5]]]);
  for (const r of seen.values())
    for (const g of gens) {
      const n = turn(r, g);
      if (!seen.has(n.join(""))) seen.set(n.join(""), n);
    }
  return [...seen.values()];
})();

function perms(a: number[]): number[][] {
  return a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]));
}
const LABELLINGS = perms([1, 2, 3, 4, 5, 6]);
/** [top, front, right] */
type View = [number, number, number];
const viewOf = (d: Die): View => [d[0], d[2], d[4]];
const shows = (d: Die, v: View) => ROTS.some((r) => d[r[0]] === v[0] && d[r[2]] === v[1] && d[r[4]] === v[2]);
/** Every die (out of all 720 labellings) that can be turned to show all the views. */
const fitting = (views: View[]) => LABELLINGS.filter((d) => views.every((v) => shows(d, v)));
const oppositeOn = (d: Die, x: number) => d[d.indexOf(x) ^ 1];
const viewText = (v: View) => `${v[0]} is on top, ${v[1]} is in front and ${v[2]} is on the right`;

/** Two views of one die that share exactly one face. */
function twoViews(rng: Rng) {
  for (;;) {
    const die = shuffle(rng, [1, 2, 3, 4, 5, 6]);
    const v1 = viewOf(turn(die, pick(rng, ROTS)));
    const v2 = viewOf(turn(die, pick(rng, ROTS)));
    const common = v1.filter((x) => v2.includes(x));
    if (common.length !== 1) continue;
    const c = common[0];
    // Seen from the shared corner, the clockwise order is top, right, front.
    const after = (v: View) => {
      const cyc = [v[0], v[2], v[1]];
      const i = cyc.indexOf(c);
      return [cyc[(i + 1) % 3], cyc[(i + 2) % 3]];
    };
    const [a, b] = after(v1);
    const [d, e] = after(v2);
    const rest = [1, 2, 3, 4, 5, 6].find((x) => !v1.includes(x) && !v2.includes(x))!;
    const pairs: [number, number][] = [
      [a, d],
      [b, e],
      [c, rest],
    ];
    const working = `Common face: ${c}. Read each view clockwise (top → right → front), starting after ${c}.\nView 1 gives ${a}, then ${b}. View 2 gives ${d}, then ${e}.\nSo ${a} is opposite ${d}, ${b} is opposite ${e}, and ${c} is opposite the unseen number ${rest}.`;
    return { die, v1, v2, c, pairs, working };
  }
}

/* ------------------------------------------------------------ Nets: fold the squares */
type V3 = [number, number, number];
const neg = (a: V3): V3 => [-a[0], -a[1], -a[2]];
type Cell = [number, number];

/** Which square ends up opposite which, found by actually folding the net. */
function fold(net: Cell[]): number[] {
  const normal: V3[] = [];
  const walk = (i: number, u: V3, v: V3, w: V3) => {
    normal[i] = w;
    const [x, y] = net[i];
    net.forEach(([p, q], j) => {
      if (normal[j]) return;
      if (p === x + 1 && q === y) walk(j, neg(w), v, u);
      else if (p === x - 1 && q === y) walk(j, w, v, neg(u));
      else if (p === x && q === y + 1) walk(j, u, neg(w), v);
      else if (p === x && q === y - 1) walk(j, u, w, neg(v));
    });
  };
  walk(0, [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  return normal.map((n) => normal.findIndex((m) => m.join() === neg(n).join()));
}

const cellsOf = (rows: string[]): Cell[] => rows.flatMap((r, y) => [...r].flatMap((ch, x): Cell[] => (ch === "X" ? [[x, y]] : [])));
const netText = (net: Cell[], labels: (string | number)[]) => {
  const rows = Math.max(...net.map((c) => c[1])) + 1;
  const cols = Math.max(...net.map((c) => c[0])) + 1;
  return Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      const i = net.findIndex((c) => c[0] === x && c[1] === y);
      return i < 0 ? "   " : `[${labels[i]}]`;
    })
      .join("")
      .trimEnd(),
  ).join("\n");
};
/** The three opposite pairs of a folded net, straight-line pairs first, with the reason for each. */
function netPairs(net: Cell[]) {
  const opp = fold(net);
  const has = (x: number, y: number) => net.some((c) => c[0] === x && c[1] === y);
  const pairs = opp.flatMap((j, i) => (i < j ? [{ i, j }] : []));
  const straight = pairs.filter(({ i, j }) => {
    const [a, b] = [net[i], net[j]];
    const dx = Math.abs(a[0] - b[0]);
    const dy = Math.abs(a[1] - b[1]);
    return ((dx === 2 && dy === 0) || (dx === 0 && dy === 2)) && has((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  });
  // Ends of a Z (or S) of four squares: two along, one across, with both middle squares present.
  const zed = pairs.filter(({ i, j }) => {
    const [[x, y], [p, q]] = [net[i], net[j]];
    const dx = Math.abs(x - p);
    const dy = Math.abs(y - q);
    if (dx === 2 && dy === 1) return has((x + p) / 2, y) && has((x + p) / 2, q);
    return dx === 1 && dy === 2 && has(x, (y + q) / 2) && has(p, (y + q) / 2);
  });
  const others = pairs.filter((p) => !straight.includes(p) && !zed.includes(p));
  return { opp, straight, zed, others };
}
function netWorking(net: Cell[], labels: (string | number)[]) {
  const { straight, zed, others } = netPairs(net);
  const say = (l: { i: number; j: number }[]) => l.map(({ i, j }) => `${labels[i]} and ${labels[j]}`).join("; ");
  const lines = [];
  if (straight.length) lines.push(`One square between them in a straight line, so opposite: ${say(straight)}.`);
  if (zed.length) lines.push(`Two ends of a Z (or S) shape are opposite: ${say(zed)}.`);
  if (others.length === 1) lines.push(`The two faces left over are opposite: ${say(others)}.`);
  else if (others.length) lines.push(`Folding the rest of the net shows these are opposite: ${say(others)}.`);
  return lines.join("\n");
}
const netPrompt = (net: Cell[], labels: (string | number)[], question: string) => (
  <>
    <p>This net is folded into a cube. Each box is one square face.</p>
    <pre className="overflow-x-auto font-mono text-sm">{netText(net, labels)}</pre>
    <p>{question}</p>
  </>
);
/** Every square is opposite exactly one other, and no two opposite squares touch in the net. */
const netOk = (net: Cell[]) => {
  const { opp } = netPairs(net);
  return opp.every((j, i) => j >= 0 && j !== i && opp[j] === i && Math.abs(net[i][0] - net[j][0]) + Math.abs(net[i][1] - net[j][1]) > 1);
};

const COLOURS = ["red", "blue", "green", "yellow", "black", "white", "orange", "pink"];
const NAMES = ["Asha", "Ravi", "Meena", "Imran", "Kiran", "Deepa", "Arjun", "Farida"];
const faceList = (xs: number[]) => xs.map(String);
/** Text options from die faces: the tempting ones first, then any other face. */
const faceOpts = (rng: Rng, right: number, tempting: number[]) =>
  textOpts(rng, String(right), faceList([...tempting, ...shuffle(rng, [1, 2, 3, 4, 5, 6])]));
const cm2 = unit("cm²");

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "cube-total",
    level: 1,
    skill: "Small cubes from a big cube",
    make: (rng) => {
      const s = ri(rng, 2, 5);
      const n = ri(rng, 3, 8);
      const side = s * n;
      return {
        prompt: `A wooden cube of side ${side} cm is cut into small cubes of side ${s} cm. How many small cubes are there?`,
        ...opts(rng, n ** 3, [n ** 2, 3 * n, 6 * n ** 2, (n - 1) ** 3, (n + 1) ** 3]),
        solution: `Small cubes along one edge: ${side} ÷ ${s} = ${n}.\nTotal = ${n} × ${n} × ${n} = ${num(n ** 3)}.`,
        shortcut: `Divide the sides first, then cube the result. Do not stop at ${side} ÷ ${s}.`,
        check: cells(n, n, n).length === side ** 3 / s ** 3,
      };
    },
  },
  {
    id: "two-faces",
    level: 1,
    skill: "Cubes with 2 painted faces",
    make: (rng) => {
      const n = ri(rng, 3, 12);
      const colour = pick(rng, COLOURS);
      const a = 12 * (n - 2);
      return {
        prompt: `A cube of side ${n} cm is painted ${colour} on all faces and cut into cubes of side 1 cm. How many small cubes have exactly 2 painted faces?`,
        ...opts(rng, a, [12 * n, 12 * (n - 1), 6 * (n - 2) ** 2, 8 * (n - 2), 12 * (n - 2) + 8]),
        solution: `Cubes with 2 painted faces lie on the edges, not at the corners.\nEach edge has ${n} − 2 = ${n - 2} of them.\n12 × ${n - 2} = ${a}.`,
        shortcut: `12 × (n − 2). The corners have 3 painted faces, so leave them out.`,
        check: withFaces(cells(n, n, n), 2) === a,
      };
    },
  },
  {
    id: "one-face",
    level: 1,
    skill: "Cubes with 1 painted face",
    make: (rng) => {
      const n = ri(rng, 4, 11);
      const colour = pick(rng, COLOURS);
      const a = 6 * (n - 2) ** 2;
      return {
        prompt: `A cube painted ${colour} on every face is cut into ${num(n ** 3)} equal small cubes. How many of them have paint on exactly one face?`,
        ...opts(rng, a, [(n - 2) ** 2, 6 * (n - 1) ** 2, 12 * (n - 2), (n - 2) ** 3, 6 * n ** 2]),
        solution: `${n} × ${n} × ${n} = ${num(n ** 3)}, so there are ${n} small cubes on each edge.\nEach face has a middle square of side ${n} − 2 = ${n - 2}.\n6 × ${n - 2} × ${n - 2} = ${a}.`,
        shortcut: `6 × (n − 2)², where n is the number of small cubes on one edge.`,
        check: withFaces(cells(n, n, n), 1) === a,
      };
    },
  },
  {
    id: "no-face",
    level: 1,
    skill: "Cubes with no paint",
    make: (rng) => {
      const n = ri(rng, 4, 10);
      const s = ri(rng, 1, 4);
      const a = (n - 2) ** 3;
      return {
        prompt: `A cube of side ${n * s} cm is painted on all faces and then cut into cubes of side ${s} cm. How many small cubes have no paint at all?`,
        ...opts(rng, a, [(n - 1) ** 3, 6 * (n - 2) ** 2, n ** 3 - (n - 2) ** 3, (n - 2) ** 2, n ** 3]),
        solution: `Small cubes on one edge: ${n * s} ÷ ${s} = ${n}.\nPeel off the painted outer layer: ${n} − 2 = ${n - 2} remain on each edge.\n${n - 2} × ${n - 2} × ${n - 2} = ${a}.`,
        shortcut: `Unpainted cubes = (n − 2)³.`,
        check: withFaces(cells(n, n, n), 0) === a,
      };
    },
  },
  {
    id: "cuboid-total",
    level: 1,
    skill: "Small cubes from a cuboid",
    make: (rng) => {
      const s = ri(rng, 2, 4);
      const [a, b, c] = sample(rng, [2, 3, 4, 5, 6, 7], 3);
      const total = a * b * c;
      return {
        prompt: `A cuboid measuring ${a * s} cm × ${b * s} cm × ${c * s} cm is cut into cubes of side ${s} cm. How many cubes are obtained?`,
        ...opts(rng, total, [total * s, a + b + c, 2 * (a * b + b * c + c * a), total + a * b, total - c]),
        solution: `Divide each side by ${s}: the block is ${a} × ${b} × ${c} small cubes.\n${a} × ${b} × ${c} = ${total}.`,
        shortcut: `Divide every side by the small side before multiplying.`,
        check: cells(a, b, c).length === (a * s * b * s * c * s) / s ** 3,
      };
    },
  },
  {
    id: "cuts-pieces",
    level: 1,
    skill: "Pieces from given cuts",
    make: (rng) => {
      const [a, b, c] = [ri(rng, 1, 5), ri(rng, 1, 5), ri(rng, 1, 5)];
      const total = (a + 1) * (b + 1) * (c + 1);
      let slabs = 0;
      for (let x = 0; x <= a; x++) for (let y = 0; y <= b; y++) for (let z = 0; z <= c; z++) slabs++;
      return {
        prompt: `A block of cheese gets ${a} straight ${a === 1 ? "cut" : "cuts"} parallel to one pair of faces, ${b} parallel to the second pair and ${c} parallel to the third pair. No piece is moved. How many pieces are formed?`,
        ...opts(rng, total, [a * b * c, a + b + c + 1, a + b + c + 3, total + a + 1, 2 * (a + b + c)]),
        solution: `n cuts in one direction make n + 1 slices.\nPieces = ${a + 1} × ${b + 1} × ${c + 1} = ${total}.`,
        shortcut: `Add 1 to each number of cuts, then multiply.`,
        check: slabs === total,
      };
    },
  },
  {
    id: "standard-die",
    level: 1,
    skill: "Opposite face on a standard die",
    make: (rng) => {
      const x = ri(rng, 1, 6);
      const [given, asked] = pick(rng, [
        ["at the bottom", "on top"],
        ["on top", "at the bottom"],
        ["in front", "at the back"],
        ["on the left side", "on the right side"],
      ]);
      const name = pick(rng, NAMES);
      const a = 7 - x;
      // On a standard die the pairs add to 7; search every face for the partner.
      const found = [1, 2, 3, 4, 5, 6].filter((y) => x + y === 7);
      return {
        prompt: `${name} keeps a standard die on a table with ${x} ${given}. Which number is ${asked}?`,
        ...faceOpts(rng, a, [x === 6 ? 2 : x + 1, 6 - x || 3, x]),
        solution: `On a standard die, opposite faces add up to 7.\n7 − ${x} = ${a}, so the number ${asked} is ${a}.`,
        shortcut: `Pairs on a standard die: 1–6, 2–5, 3–4.`,
        check: found.length === 1 && found[0] === a,
      };
    },
  },
  {
    id: "net-row",
    level: 1,
    skill: "Opposite face in a net",
    make: (rng) => {
      const top = ri(rng, 0, 3);
      const bottom = ri(rng, 0, 3);
      const net: Cell[] = [[top, 0], [0, 1], [1, 1], [2, 1], [3, 1], [bottom, 2]];
      const labels = shuffle(rng, ["A", "B", "C", "D", "E", "F"]);
      const i = ri(rng, 0, 5);
      const j = fold(net)[i];
      return {
        prompt: netPrompt(net, labels, `Which face is opposite face ${labels[i]}?`),
        ...textOpts(rng, labels[j], shuffle(rng, labels.filter((l) => l !== labels[i] && l !== labels[j]))),
        solution: `In the row of four, squares with one square between them are opposite.\nThe two squares outside the row are opposite each other.\nSo the face opposite ${labels[i]} is ${labels[j]}.`,
        shortcut: `Opposite faces never touch along an edge in a net.`,
        check: netOk(net) && j === (i === 0 ? 5 : i === 5 ? 0 : ((i - 1 + 2) % 4) + 1),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "painted-cuboid",
    level: 2,
    skill: "Painted cuboid",
    make: (rng) => {
      const [l, w, h] = sample(rng, [3, 4, 5, 6, 7, 8], 3);
      const [p, q, r] = [l - 2, w - 2, h - 2];
      const k = ri(rng, 0, 2);
      const vals = [p * q * r, 2 * (p * q + q * r + r * p), 4 * (p + q + r)];
      const a = vals[k];
      const what = ["no painted face", "exactly one painted face", "exactly two painted faces"][k];
      const how = [
        `Remove the outer layer: ${p} × ${q} × ${r} = ${a}.`,
        `Middle parts of the faces: 2 × (${p} × ${q} + ${q} × ${r} + ${r} × ${p}) = ${a}.`,
        `Edge cubes without the corners: 4 × (${p} + ${q} + ${r}) = ${a}.`,
      ][k];
      return {
        prompt: `A cuboid of ${l} cm × ${w} cm × ${h} cm is painted on all faces and cut into 1 cm cubes. How many small cubes have ${what}?`,
        ...opts(rng, a, [...vals.filter((v) => v !== a), [(l - 1) * (w - 1) * (h - 1), 2 * (l * w + w * h + h * l), 4 * (l + w + h)][k], a + 4]),
        solution: `Take 2 off each side for the inner lengths: ${p}, ${q} and ${r}.\n${how}`,
        shortcut: `Inner lengths are side − 2. Inside: product. Faces: twice the sum of products in pairs. Edges: 4 × sum.`,
        check: withFaces(cells(l, w, h), k) === a,
      };
    },
  },
  {
    id: "two-views",
    level: 2,
    skill: "Two views of a die",
    make: (rng) => {
      const { v1, v2, pairs, working } = twoViews(rng);
      const [x, y] = shuffle(rng, pick(rng, pairs));
      const possible = new Set(fitting([v1, v2]).map((d) => oppositeOn(d, x)));
      return {
        prompt: `Two positions of the same die (not necessarily a standard die) are described.\nPosition 1: ${viewText(v1)}.\nPosition 2: ${viewText(v2)}.\nWhich number is opposite ${x}?`,
        ...faceOpts(rng, y, [7 - x, ...v1.filter((n) => n !== x && n !== y)]),
        solution: `${working}\nThe number opposite ${x} is ${y}.`,
        shortcut: `With one common face, pair the other faces in the same clockwise order. Do not use the 7 rule.`,
        check: possible.size === 1 && possible.has(y),
      };
    },
  },
  {
    id: "colour-pairs",
    level: 2,
    skill: "Cube with colours on opposite faces",
    make: (rng) => {
      const n = ri(rng, 3, 10);
      const [a, b, c, d, e, f] = sample(rng, COLOURS, 6);
      const paint = [a, b, c, d, e, f]; // left a, right b, front c, back d, bottom e, top f
      const [p, q] = [pick(rng, [a, b]), pick(rng, [c, d])];
      const k = ri(rng, 0, 2);
      const ans = [n, n * n - n, 2 * n * n - n][k];
      const what = [`both ${p} and ${q} paint`, `${p} paint but no ${q} paint`, `${p} paint or ${q} paint (or both)`][k];
      const how = [
        `The ${p} face and the ${q} face are next to each other and share one edge.\nThat edge holds ${n} small cubes.`,
        `The ${p} face has ${n} × ${n} = ${n * n} cubes. ${n} of them, on the shared edge, also have ${q}.\n${n * n} − ${n} = ${ans}.`,
        `Each of the two faces has ${n * n} cubes and they share ${n} cubes on one edge.\n${n * n} + ${n * n} − ${n} = ${ans}.`,
      ][k];
      const count = cells(n, n, n, paint).filter((s) => (k === 0 ? s.includes(p) && s.includes(q) : k === 1 ? s.includes(p) && !s.includes(q) : s.includes(p) || s.includes(q))).length;
      return {
        prompt: `Each face of a cube is painted a different colour: ${a} opposite ${b}, ${c} opposite ${d}, and ${e} opposite ${f}. The cube is cut into ${num(n ** 3)} equal small cubes. How many small cubes have ${what}?`,
        ...opts(rng, ans, [[n - 2, n * n, 2 * n * n][k], [2 * n, n * n - 2 * n, 2 * n * n - 2 * n][k], [n - 1, (n - 1) ** 2, n * n][k], ans + n]),
        solution: `${how}\nAnswer: ${num(ans)}.`,
        shortcut: `Opposite colours never meet on a small cube. Neighbouring faces share exactly one edge of n cubes.`,
        check: count === ans,
      };
    },
  },
  {
    id: "fewest-cuts",
    level: 2,
    skill: "Fewest cuts for given pieces",
    make: (rng) => {
      const [x, y, z] = [ri(rng, 2, 8), ri(rng, 2, 8), ri(rng, 2, 8)];
      const total = x * y * z;
      let best = 1e9;
      let at = [0, 0, 0];
      for (let i = 1; i <= total; i++)
        for (let j = i; i * j <= total; j++) {
          if (total % (i * j)) continue;
          const k = total / (i * j);
          if (k >= j && i + j + k < best) [best, at] = [i + j + k, [i, j, k]];
        }
      const a = best - 3;
      let fewerWorks = false;
      for (let i = 0; i < a; i++) for (let j = 0; i + j < a; j++) for (let k = 0; i + j + k < a; k++) if ((i + 1) * (j + 1) * (k + 1) === total) fewerWorks = true;
      return {
        prompt: `A cube is to be cut into exactly ${num(total)} pieces by straight cuts parallel to its faces, without moving any piece. What is the smallest number of cuts needed?`,
        ...opts(rng, a, [best, total - 1, a + 2, a - 1, a + 1, a + 3]),
        solution: `Write ${num(total)} as three factors that are as close as possible: ${at.join(" × ")} = ${num(total)}.\nA direction with f slices needs f − 1 cuts.\n${at[0] - 1} + ${at[1] - 1} + ${at[2] - 1} = ${a}.`,
        shortcut: `Closest three factors give the fewest cuts.`,
        check: !fewerWorks && at.reduce((p, q) => p * q) === total && at.reduce((s, q) => s + q - 1, 0) === a,
      };
    },
  },
  {
    id: "faces-unpainted",
    level: 2,
    skill: "Two faces left unpainted",
    make: (rng) => {
      const n = ri(rng, 4, 10);
      const colour = pick(rng, COLOURS);
      const opposite = rng() < 0.5;
      const plain = opposite ? [4, 5] : [5, 1];
      const paint = ALL.map((c, i) => (plain.includes(i) ? null : c));
      const a = opposite ? (n - 2) ** 2 * n : (n - 2) * (n - 1) ** 2;
      const which = opposite ? "the top and the bottom" : "the top and the right side";
      const how = opposite
        ? `Unpainted cubes avoid the 4 painted sides: ${n - 2} each way across, through all ${n} layers.\n${n - 2} × ${n - 2} × ${n} = ${a}.`
        : `Along the direction with two painted faces, ${n} − 2 = ${n - 2} cubes are free.\nIn each of the other two directions only one end is painted, so ${n} − 1 = ${n - 1} are free.\n${n - 2} × ${n - 1} × ${n - 1} = ${a}.`;
      return {
        prompt: `A cube of side ${n} cm is painted ${colour} on four faces, leaving ${which} unpainted. It is cut into 1 cm cubes. How many small cubes have no paint?`,
        ...opts(rng, a, [(n - 2) ** 3, opposite ? (n - 2) * (n - 1) ** 2 : (n - 2) ** 2 * n, (n - 1) ** 3, (n - 2) ** 2, a + n]),
        solution: how,
        shortcut: `Do not use (n − 2)³ unless all six faces are painted. Take off one layer for each painted face.`,
        check: withFaces(cells(n, n, n, paint), 0) === a,
      };
    },
  },
  {
    id: "complete-cube",
    level: 2,
    skill: "Cubes missing to complete a cube",
    make: (rng) => {
      const s = shuffle(rng, sample(rng, [2, 3, 4, 5, 6, 7], 3));
      const m = Math.max(...s);
      const have = s[0] * s[1] * s[2];
      const a = m ** 3 - have;
      let missing = 0;
      for (let x = 0; x < m; x++) for (let y = 0; y < m; y++) for (let z = 0; z < m; z++) if (x >= s[0] || y >= s[1] || z >= s[2]) missing++;
      const name = pick(rng, NAMES);
      return {
        prompt: `${name} has built a solid cuboid ${s[0]} cubes long, ${s[1]} cubes wide and ${s[2]} cubes high. What is the least number of extra cubes of the same size needed to turn it into a cube?`,
        ...opts(rng, a, [m ** 3, m * m - have, (m + 1) ** 3 - have, have, a - m, a + m]),
        solution: `The cube's edge must be at least the longest side, ${m}.\nCubes needed: ${m} × ${m} × ${m} = ${m ** 3}. Already used: ${s[0]} × ${s[1]} × ${s[2]} = ${have}.\nExtra = ${m ** 3} − ${have} = ${a}.`,
        shortcut: `(longest side)³ − cubes already used.`,
        check: missing === a,
      };
    },
  },
  {
    id: "stack-hidden",
    level: 2,
    skill: "Hidden faces in a stack of dice",
    make: (rng) => {
      const k = ri(rng, 3, 8);
      const t = ri(rng, 1, 6);
      const a = 7 * k - t;
      const STD: Die = [1, 6, 2, 5, 3, 4];
      // Turn every die every way; the hidden top and bottom sum of each must not change.
      const mid = new Set(ROTS.map((r) => turn(STD, r)).map((d) => d[0] + d[1]));
      const last = new Set(ROTS.map((r) => turn(STD, r)).filter((d) => d[0] === t).map((d) => d[1]));
      return {
        prompt: `${k} standard dice are stacked one above another on a table. The top face of the highest die shows ${t}. Find the sum of the numbers on all the top and bottom faces that cannot be seen (those touching another die or the table).`,
        ...opts(rng, a, [7 * k, 7 * k + t, 7 * (k - 1), 21 * k - t, 7 * k - (7 - t)]),
        solution: `Top + bottom of each standard die is 7. For ${k} dice: 7 × ${k} = ${7 * k}.\nOnly the highest face, ${t}, can be seen.\nHidden sum = ${7 * k} − ${t} = ${a}.`,
        shortcut: `7 × (number of dice) − (number on the very top).`,
        check: mid.size === 1 && last.size === 1 && [...mid][0] * (k - 1) + [...last][0] === a,
      };
    },
  },
  {
    id: "net-numbers",
    level: 2,
    skill: "Sum of opposite faces in a net",
    make: (rng) => {
      const shape = pick(rng, [
        ["XXX", "  XXX"],
        ["XX", " XX", "  XX"],
        ["XX", " XXX", " X"],
        ["XX", " XXX", "  X"],
        ["XX", " XXX", "   X"],
        ["X", "XXX", " X", " X"],
      ]);
      const net = cellsOf(shape);
      const opp = fold(net);
      const labels = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 6);
      for (;;) {
        const [i, j] = sample(rng, [0, 1, 2, 3, 4, 5], 2);
        if (opp[i] === j) continue;
        const a = labels[opp[i]] + labels[opp[j]];
        const others = labels.filter((_, k) => k !== i && k !== j);
        return {
          prompt: netPrompt(net, labels, `What is the sum of the number opposite ${labels[i]} and the number opposite ${labels[j]}?`),
          ...opts(rng, a, [labels[i] + labels[j], others[0] + others[1], others[2] + others[3], a + 2, a - 2, a + 1]),
          solution: `${netWorking(net, labels)}\nOpposite ${labels[i]} is ${labels[opp[i]]} and opposite ${labels[j]} is ${labels[opp[j]]}.\n${labels[opp[i]]} + ${labels[opp[j]]} = ${a}.`,
          shortcut: `Look for straight-line and Z-shaped pairs first; the faces left over pair up. Opposite faces never touch along an edge.`,
          check: netOk(net) && a === labels.reduce((s, v, k) => s + (opp[k] === i || opp[k] === j ? v : 0), 0),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "adjacent-colours",
    level: 3,
    skill: "Two colours meeting on small cubes",
    make: (rng) => {
      const n = ri(rng, 3, 10);
      const [c1, c2, c3] = sample(rng, COLOURS, 3);
      const scheme = ri(rng, 0, 2);
      // left, right, front, back, bottom, top
      const paint = [
        [c3, c3, c1, c2, c2, c1],
        [c2, c1, c1, c2, c2, c1],
        [c2, c2, c1, c2, c1, c1],
      ][scheme];
      const colours = [...new Set(paint)];
      const list = (f: string[]) => `${f.slice(0, -1).join(", ")} and ${f[f.length - 1]}`;
      const said = colours.map((c) => `${c} on the ${list(FACE.filter((_, i) => paint[i] === c))} faces`).join("; ");
      const [p, q] = scheme === 0 ? sample(rng, colours, 2) : [c1, c2];
      const edges: [number, number][] = [];
      for (let i = 0; i < 6; i++)
        for (let j = i + 1; j < 6; j++) if (i >> 1 !== j >> 1 && ((paint[i] === p && paint[j] === q) || (paint[i] === q && paint[j] === p))) edges.push([i, j]);
      let corners = 0;
      for (const x of [0, 1])
        for (const y of [2, 3]) for (const z of [4, 5]) if (edges.some(([i, j]) => [x, y, z].includes(i) && [x, y, z].includes(j))) corners++;
      const k = edges.length;
      const a = k * (n - 2) + corners;
      return {
        prompt: `A cube of side ${n} cm is painted: ${said}. It is cut into 1 cm cubes. How many small cubes have both ${p} and ${q} paint?`,
        ...opts(rng, a, [k * n, k * (n - 2), a + 4, a - 4, 12 * (n - 2), 8]),
        solution: `The ${p} faces meet the ${q} faces along ${k} edges: ${edges.map(([i, j]) => `${FACE[i]}-${FACE[j]}`).join(", ")}.\nWithout corners these give ${k} × ${n - 2} = ${k * (n - 2)} cubes.\nThese edges pass through ${corners} different corners.\n${k * (n - 2)} + ${corners} = ${a}.`,
        shortcut: `Find the edges where the two colours meet, and count a shared corner only once.`,
        check: cells(n, n, n, paint).filter((s) => s.includes(p) && s.includes(q)).length === a,
      };
    },
  },
  {
    id: "peel-repaint",
    level: 3,
    skill: "Remove painted cubes, paint again",
    make: (rng) => {
      const n = ri(rng, 6, 12);
      const [c1, c2] = sample(rng, COLOURS, 2);
      const m = n - 2;
      const k = ri(rng, 0, 2);
      const vals = [(m - 2) ** 3, 6 * (m - 2) ** 2, 12 * (m - 2)];
      const a = vals[k];
      const what = [`no ${c2} paint`, `${c2} paint on exactly one face`, `${c2} paint on exactly two faces`][k];
      const how = [`(${m} − 2)³ = ${a}.`, `6 × (${m} − 2)² = ${a}.`, `12 × (${m} − 2) = ${a}.`][k];
      // Count the inner cubes of the big cube, classing each by the faces it shows after the peel.
      let count = 0;
      for (let x = 1; x < n - 1; x++)
        for (let y = 1; y < n - 1; y++)
          for (let z = 1; z < n - 1; z++) if ([x === 1, x === n - 2, y === 1, y === n - 2, z === 1, z === n - 2].filter(Boolean).length === k) count++;
      return {
        prompt: `A cube made of ${num(n ** 3)} small cubes is painted ${c1}. All small cubes with any ${c1} paint are removed. The cube that remains is painted ${c2} on all faces. How many of its small cubes have ${what}?`,
        ...opts(rng, a, [[(n - 2) ** 3, 6 * (n - 2) ** 2, 12 * (n - 2)][k], [(m - 1) ** 3, 6 * (m - 1) ** 2, 12 * (m - 1)][k], ...vals.filter((v) => v !== a)]),
        solution: `The first cube has ${n} small cubes on an edge, because ${n} × ${n} × ${n} = ${num(n ** 3)}.\nRemoving the painted layer leaves ${n} − 2 = ${m} on an edge.\nFor this new cube: ${how}`,
        shortcut: `Shrink the edge by 2 first, then use the usual formula.`,
        check: count === a && withFaces(cells(m, m, m), k) === a,
      };
    },
  },
  {
    id: "most-pieces",
    level: 3,
    skill: "Most pieces from a number of cuts",
    make: (rng) => {
      const k = ri(rng, 5, 20);
      const gap = rng() < 0.5;
      let max = 0;
      let min = 1e9;
      let at = [0, 0, 0];
      for (let i = 0; i <= k; i++)
        for (let j = 0; i + j <= k; j++) {
          const v = (i + 1) * (j + 1) * (k - i - j + 1);
          if (v > max) [max, at] = [v, [i, j, k - i - j]];
          min = Math.min(min, v);
        }
      const q = Math.floor(k / 3);
      const even = [q, q + (k % 3 > 1 ? 1 : 0), q + (k % 3 > 0 ? 1 : 0)];
      const a = gap ? max - min : max;
      const name = pick(rng, NAMES);
      return {
        prompt: `${name} makes ${k} straight cuts in a cube, each cut parallel to one of its faces, and moves no piece. ${gap ? "What is the difference between the largest and the smallest number of pieces that can be formed?" : "What is the largest number of pieces that can be formed?"}`,
        ...opts(rng, a, [gap ? max : (q + 1) ** 3, gap ? min : k + 1, (at[0] + 1) * (at[1] + 1) * (at[2] + 1) + (gap ? -1 : q + 1), 2 * k, a - k, a + k]),
        solution: `For the most pieces, share the cuts as equally as possible: ${even.join(" + ")} = ${k}.\nMost pieces = ${even.map((c) => c + 1).join(" × ")} = ${max}.${gap ? `\nFewest pieces: all cuts in one direction, ${k} + 1 = ${min}.\nDifference = ${max} − ${min} = ${a}.` : ""}`,
        shortcut: `Most: split the cuts equally among three directions. Fewest: cuts + 1.`,
        check: even.reduce((s, c) => s + c) === k && even.reduce((p, c) => p * (c + 1), 1) === max && min === k + 1,
      };
    },
  },
  {
    id: "joined-dice",
    level: 3,
    skill: "Surface total of joined dice",
    make: (rng) => {
      const k = ri(rng, 2, 8);
      const most = rng() < 0.5;
      const a = most ? 14 * k + 12 : 14 * k + 2;
      const STD: Die = [1, 6, 2, 5, 3, 4];
      const dice = ROTS.map((r) => turn(STD, r));
      // Glued faces are left and right. Take the best choice for each die.
      const best = (v: number[]) => (most ? Math.max(...v) : Math.min(...v));
      const sum = (d: Die) => d.reduce((s, x) => s + x, 0);
      const end = best(dice.map((d) => sum(d) - d[4]));
      const mid = best(dice.map((d) => sum(d) - d[4] - d[5]));
      const colour = pick(rng, COLOURS);
      return {
        prompt: `${k} ${colour} standard dice are glued face to face to make one straight rod. What is the ${most ? "largest" : "smallest"} possible sum of all the numbers on the outside of the rod (every face that is not glued, including the bottom)?`,
        ...opts(rng, a, [most ? 14 * k + 2 : 14 * k + 12, 21 * k, 14 * k, 14 * k + 7, most ? 21 * k - 2 * (k - 1) : 21 * k - 12 * (k - 1)]),
        solution: `One die totals 21.\nAn end die hides 1 face. To get the ${most ? "largest" : "smallest"} sum, hide ${most ? 1 : 6}: it shows ${most ? 20 : 15}.${k > 2 ? `\nA middle die hides two opposite faces (sum 7), so it shows 14.\nTotal = 2 × ${most ? 20 : 15} + ${k - 2} × 14 = ${a}.` : `\nBoth dice are end dice.\nTotal = 2 × ${most ? 20 : 15} = ${a}.`}`,
        shortcut: `Only the two end dice can be chosen. Middle dice always hide 7.`,
        check: 2 * end + (k - 2) * mid === a,
      };
    },
  },
  {
    id: "rolling-die",
    level: 3,
    skill: "Die rolled along a path",
    make: (rng) => {
      const std = turn([1, 6, 2, 5, 3, 4], pick(rng, ROTS));
      const die = rng() < 0.5 ? std : turn(std, [0, 1, 2, 3, 5, 4]); // a standard die comes in two mirror forms
      const MOVES: Record<string, { p: number[]; v: (a: V3) => V3 }> = {
        north: { p: [2, 3, 1, 0, 4, 5], v: ([x, y, z]) => [x, z, -y] },
        south: { p: [3, 2, 0, 1, 4, 5], v: ([x, y, z]) => [x, -z, y] },
        east: { p: [5, 4, 2, 3, 0, 1], v: ([x, y, z]) => [z, y, -x] },
        west: { p: [4, 5, 2, 3, 1, 0], v: ([x, y, z]) => [-z, y, x] },
      };
      const dirs = Object.keys(MOVES);
      const path = [pick(rng, dirs)];
      const back: Record<string, string> = { north: "south", south: "north", east: "west", west: "east" };
      const len = ri(rng, 3, 5);
      while (path.length < len) path.push(pick(rng, dirs.filter((d) => d !== back[path[path.length - 1]])));
      let d = die;
      const tops: number[] = [];
      for (const m of path) {
        d = turn(d, MOVES[m].p);
        tops.push(d[0]);
      }
      // Second way: follow the direction each face points, as a vector.
      let where: V3[] = [[0, 0, 1], [0, 0, -1], [0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0]];
      for (const m of path) where = where.map(MOVES[m].v);
      const a = d[0];
      return {
        prompt: `A standard die lies on a floor with ${die[0]} on top, ${die[2]} on the south side and ${die[4]} on the east side. It is rolled over its edge, one step at a time: ${path.join(", ")}. Which number is on top at the end?`,
        ...faceOpts(rng, a, [7 - a, die[0], die[4], die[2]]),
        solution: `Rolling to one side: the face on the opposite side comes to the top.\nStart: top ${die[0]}, south ${die[2]}, east ${die[4]}. Opposite faces add to 7.\n${path.map((m, i) => `After rolling ${m}: top ${tops[i]}.`).join("\n")}\nSo the number on top is ${a}.`,
        shortcut: `Track only top, south and east. The hidden three are 7 minus these.`,
        check: die[where.findIndex((v) => v[2] === 1)] === a,
      };
    },
  },
  {
    id: "surface-after-removal",
    level: 3,
    skill: "Surface area after removing cubes",
    make: (rng) => {
      const n = ri(rng, 5, 10);
      const c = ri(rng, 1, 3);
      const e = ri(rng, 1, 2);
      const f = ri(rng, 1, 2);
      const a = 6 * n * n + 2 * e + 4 * f;
      const m = Math.floor(n / 2);
      const gone = new Set(
        [
          ...[[0, 0, n - 1], [n - 1, n - 1, n - 1], [n - 1, 0, n - 1]].slice(0, c),
          ...[[m, 0, 0], [m, n - 1, 0]].slice(0, e),
          ...[[0, m, m], [n - 1, m, m]].slice(0, f),
        ].map(String),
      );
      const solid = (x: number, y: number, z: number) => Math.min(x, y, z) >= 0 && Math.max(x, y, z) < n && !gone.has(String([x, y, z]));
      let area = 0;
      for (let x = 0; x < n; x++)
        for (let y = 0; y < n; y++)
          for (let z = 0; z < n; z++)
            if (solid(x, y, z))
              for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (!solid(x + dx, y + dy, z + dz)) area++;
      const s = (k: number) => (k === 1 ? "1 cube" : `${k} cubes`);
      return {
        prompt: `A solid cube of side ${n} cm is made of 1 cm cubes. We take out ${s(c)} from ${c === 1 ? "a corner" : "corners"}, ${s(e)} from the middle part of ${e === 1 ? "an edge" : "edges"} (not a corner) and ${s(f)} from the middle of ${f === 1 ? "a face" : "faces"}. No two removed cubes touch. What is the surface area of the solid now?`,
        ...opts(rng, a, [6 * n * n, 6 * n * n - 3 * c - 2 * e - f, 6 * n * n + 3 * c + 2 * e + 4 * f, 6 * n * n + 2 * f + 4 * e, a + 4, a - 2], cm2),
        solution: `Old area = 6 × ${n} × ${n} = ${6 * n * n} cm².\nCorner cube: 3 faces go and 3 new ones appear, so no change.\nEdge cube: 2 go, 4 appear, so 2 more. Face cube: 1 goes, 5 appear, so 4 more.\nNew area = ${6 * n * n} + ${e} × 2 + ${f} × 4 = ${cm2(a)}.`,
        shortcut: `Corner: +0, edge: +2, face: +4 (in cm²).`,
        check: area === a,
      };
    },
  },
  {
    id: "cuboid-colours",
    level: 3,
    skill: "Cuboid with three colours",
    make: (rng) => {
      const [l, w, h] = sample(rng, [3, 4, 5, 6, 7, 8, 9], 3);
      const [c1, c2, c3] = sample(rng, COLOURS, 3);
      // left, right are the w × h ends; front, back are l × h; bottom, top are l × w
      const paint = [c3, c3, c2, c2, c1, c1];
      const k = ri(rng, 0, 3);
      const two = 4 * (l - 2 + (w - 2) + (h - 2));
      const a = [4 * l, 4 * w, 4 * h, two][k];
      const pair = [
        [c1, c2],
        [c1, c3],
        [c2, c3],
      ][k];
      const what = k === 3 ? "exactly two different colours" : `both ${pair[0]} and ${pair[1]} paint`;
      const len = [l, w, h][k];
      const s = cells(l, w, h, paint);
      const count = k === 3 ? s.filter((x) => new Set(x).size === 2).length : s.filter((x) => x.includes(pair[0]) && x.includes(pair[1])).length;
      return {
        prompt: `A cuboid is ${l} cm long, ${w} cm wide and ${h} cm high. The two ${l} × ${w} faces are painted ${c1}, the two ${l} × ${h} faces ${c2} and the two ${w} × ${h} faces ${c3}. It is cut into 1 cm cubes. How many small cubes have ${what}?`,
        ...opts(rng, a, k === 3 ? [4 * (l + w + h), two + 8, 2 * ((l - 2) * (w - 2) + (w - 2) * (h - 2) + (h - 2) * (l - 2)), two - 8, two + 4] : [4 * (len - 2), 2 * len, a + 8, two, [4 * w, 4 * h, 4 * l][k]]),
        solution:
          k === 3
            ? `Two colours appear on edge cubes that are not corners (a corner has all three).\nCount = 4 × (${l - 2} + ${w - 2} + ${h - 2}) = ${a}.`
            : `The ${pair[0]} and ${pair[1]} faces meet along the 4 edges of length ${len} cm.\nThe corner cubes count too, so 4 × ${len} = ${a}.`,
        shortcut: `Two colours meet along 4 edges of one length. Corners have all three colours.`,
        check: count === a,
      };
    },
  },
  {
    id: "third-position",
    level: 3,
    skill: "Face in a new position of a die",
    make: (rng) => {
      for (;;) {
        const { die, v1, v2, pairs, working } = twoViews(rng);
        const v3 = viewOf(turn(die, pick(rng, ROTS)));
        const [x, y, z] = v3;
        // The new position must not repeat a corner already described.
        const same = (v: View) => v3.every((n) => v.includes(n));
        if (same(v1) || same(v2)) continue;
        const pairOf = (n: number) => pairs.find((p) => p.includes(n))!;
        const cyc = [v1[0], v1[2], v1[1]];
        const swapped = cyc.map((n) => (pairOf(x).includes(n) ? x : pairOf(y).includes(n) ? y : n));
        const swaps = (cyc.includes(x) ? 0 : 1) + (cyc.includes(y) ? 0 : 1);
        const s = swapped.find((n) => n !== x && n !== y)!;
        const order = swaps % 2 ? [swapped[0], swapped[2], swapped[1]] : swapped;
        const nextIsS = order[(order.indexOf(x) + 1) % 3] === s;
        const possible = new Set(
          fitting([v1, v2]).flatMap((d) => ROTS.map((r) => turn(d, r)).filter((t) => t[0] === x && t[2] === y).map((t) => t[4])),
        );
        return {
          prompt: `Two positions of the same die (not necessarily a standard die) are described.\nPosition 1: ${viewText(v1)}.\nPosition 2: ${viewText(v2)}.\nIn a third position, ${x} is on top and ${y} is in front. Which number is on the right?`,
          ...faceOpts(rng, z, [oppositeOn(die, z), 7 - z, oppositeOn(die, x), oppositeOn(die, y)]),
          solution: `${working}\nPosition 1 corner, clockwise: ${cyc.join(" → ")}. Swapping one face for its opposite reverses the direction.\n${swaps ? `Swap ${cyc.flatMap((n, i) => (swapped[i] === n ? [] : [`${n} for its opposite ${swapped[i]}`])).join(" and ")} (${swaps} ${swaps === 1 ? "swap" : "swaps"})` : "No swap is needed"}: the corner with ${x}, ${y}, ${s} reads ${order.join(" → ")}.\nWe need ${x} → right face → ${y}. ${nextIsS ? `Here ${s} comes between them, so the right face is ${s}.` : `Here ${s} does not come between them, so the right face is its opposite, ${z}.`}\nAnswer: ${z}.`,
          shortcut: `Fix all three opposite pairs first. Then only one of the two faces left can be on the right.`,
          check: possible.size === 1 && possible.has(z),
        };
      }
    },
  },
];

/** Seconds to aim for at Easy, Medium and Hard. */
export const targets: [number, number, number] = [45, 75, 120];

export function LevelPractice() {
  return <LevelDrill id="reasoning/cubes-dice" bank={bank} targets={targets} />;
}
