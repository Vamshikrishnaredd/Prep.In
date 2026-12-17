"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { C, textOn } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { shuffle } from "@/lib/rng";

// <logic>
type Die = number[]; // [top, bottom, left(+y), backRight(-y), right(+x), backLeft(-x)]
type Cell = [number, number];
type FaceKey = "T" | "Bo" | "F" | "Bk" | "R" | "Lf";
type Paint = Record<FaceKey, boolean>;

const FACE_KEYS: FaceKey[] = ["T", "Bo", "F", "Bk", "R", "Lf"];
const FACE_NAME: Record<FaceKey, string> = {
  T: "Top",
  Bo: "Bottom",
  F: "Left",
  Bk: "Back-right",
  R: "Right",
  Lf: "Back-left",
};

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const COS30 = 0.866025;
function iso(x: number, y: number, z: number, s: number): [number, number] {
  return [r3((x - y) * COS30 * s), r3((x + y) * 0.5 * s - z * s)];
}
function polyPts(list: [number, number, number][], s: number, ox = 0, oy = 0): string {
  return list
    .map(([x, y, z]) => {
      const p = iso(x, y, z, s);
      return `${r3(p[0] + ox)},${r3(p[1] + oy)}`;
    })
    .join(" ");
}

// Die rolls. Screen directions: DR = toward lower right (+x), DL = lower left (+y), UR = upper right (-y), UL = upper left (-x).
const rollDR = (d: Die): Die => [d[5], d[4], d[2], d[3], d[0], d[1]];
const rollDL = (d: Die): Die => [d[3], d[2], d[0], d[1], d[4], d[5]];
const rollUR = (d: Die): Die => [d[2], d[3], d[1], d[0], d[4], d[5]];
const rollUL = (d: Die): Die => [d[4], d[5], d[2], d[3], d[1], d[0]];

function buildRots(): number[][] {
  const id = [0, 1, 2, 3, 4, 5];
  const seen = new Map<string, number[]>([[id.join(""), id]]);
  const queue: number[][] = [id];
  while (queue.length) {
    const p = queue.shift() as number[];
    for (const f of [rollUR, rollDR]) {
      const q = f(p);
      const k = q.join("");
      if (!seen.has(k)) {
        seen.set(k, q);
        queue.push(q);
      }
    }
  }
  return Array.from(seen.values());
}
const ROTS = buildRots(); // the 24 rotations of a cube; ROTS[0] is the identity

function perms(a: number[]): number[][] {
  if (a.length <= 1) return [a];
  const out: number[][] = [];
  a.forEach((x, i) => {
    const rest = [...a.slice(0, i), ...a.slice(i + 1)];
    for (const p of perms(rest)) out.push([x, ...p]);
  });
  return out;
}

type Cls = { d: Die; triples: Set<string> };
function buildClasses(): Cls[] {
  const seen = new Set<string>();
  const out: Cls[] = [];
  for (const d of perms([1, 2, 3, 4, 5, 6])) {
    const rotated = ROTS.map((p) => p.map((i) => d[i]));
    const key = rotated.map((r) => r.join("")).sort()[0];
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ d, triples: new Set(rotated.map((r) => `${r[0]}${r[2]}${r[4]}`)) });
  }
  return out;
}
const CLASSES = buildClasses(); // the 30 different ways to number a cube

const viewOf = (d: Die, p: number[]): number[] => [d[p[0]], d[p[2]], d[p[4]]]; // [top, left, right]
const oppOf = (d: Die, x: number): number => d[d.indexOf(x) ^ 1];
function consistent(views: number[][]): Cls[] {
  return CLASSES.filter((c) => views.every((v) => c.triples.has(`${v[0]}${v[1]}${v[2]}`)));
}
function oneCommonRots(d: Die): number[][] {
  const v1 = viewOf(d, ROTS[0]);
  return ROTS.filter((p) => viewOf(d, p).filter((x) => v1.includes(x)).length === 1);
}

type Rule = { a: number; b1: number; c1: number; b2: number; c2: number; f: number };
function readRule(v1: number[], v2: number[]): Rule | null {
  const shared = v1.filter((x) => v2.includes(x));
  if (shared.length !== 1) return null;
  const a = shared[0];
  const ring1 = [v1[0], v1[2], v1[1]]; // clockwise on the picture: top, right, left
  const ring2 = [v2[0], v2[2], v2[1]];
  const i1 = ring1.indexOf(a);
  const i2 = ring2.indexOf(a);
  const b1 = ring1[(i1 + 1) % 3];
  const c1 = ring1[(i1 + 2) % 3];
  const b2 = ring2[(i2 + 1) % 3];
  const c2 = ring2[(i2 + 2) % 3];
  const f = [1, 2, 3, 4, 5, 6].filter((x) => ![a, b1, c1, b2, c2].includes(x))[0];
  return { a, b1, c1, b2, c2, f };
}

// Nets. Cells are [row, col]; faces are numbered 1-6 in reading order.
function mkNet(name: string, cells: Cell[]): { name: string; cells: Cell[] } {
  return { name, cells: [...cells].sort((p, q) => p[0] - q[0] || p[1] - q[1]) };
}
const NETS = [
  mkNet("1-4-1 net", [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 0]]),
  mkNet("1-4-1 net, caps apart", [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 2]]),
  mkNet("1-4-1 net, caps at the ends", [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 3]]),
  mkNet("2-3-1 net", [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 1]]),
  mkNet("2-2-2 staircase", [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]]),
  mkNet("3-3 net", [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]]),
  mkNet("Cross net", [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [3, 1]]),
  mkNet("Not a net (2x2 block)", [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0]]),
];
const GOOD_NETS = [0, 1, 3, 4, 5, 6];

// net die state: [top, bottom, north, south, east, west]
const nEast = (d: Die): Die => [d[5], d[4], d[2], d[3], d[0], d[1]];
const nWest = (d: Die): Die => [d[4], d[5], d[2], d[3], d[1], d[0]];
const nNorth = (d: Die): Die => [d[3], d[2], d[0], d[1], d[4], d[5]];
const nSouth = (d: Die): Die => [d[2], d[3], d[1], d[0], d[4], d[5]];

type NetInfo = { order: number[]; face: number[]; opp: number[]; valid: boolean };
function analyseNet(cells: Cell[]): NetInfo {
  const idxOf = new Map<string, number>();
  cells.forEach(([r, c], i) => idxOf.set(`${r},${c}`, i));
  const dies: Die[] = cells.map(() => []);
  const face = cells.map(() => -1);
  dies[0] = [0, 1, 2, 3, 4, 5];
  face[0] = 1;
  const order = [0];
  const seen = new Set<number>([0]);
  const queue = [0];
  const dirs: [number, number, (d: Die) => Die][] = [
    [0, 1, nEast],
    [0, -1, nWest],
    [-1, 0, nNorth],
    [1, 0, nSouth],
  ];
  while (queue.length) {
    const i = queue.shift() as number;
    for (const [dr, dc, roll] of dirs) {
      const j = idxOf.get(`${cells[i][0] + dr},${cells[i][1] + dc}`);
      if (j === undefined || seen.has(j)) continue;
      seen.add(j);
      dies[j] = roll(dies[i]);
      face[j] = dies[j][1];
      order.push(j);
      queue.push(j);
    }
  }
  const valid = order.length === 6 && new Set(face).size === 6;
  const opp = face.map((f) => (valid ? face.indexOf(f ^ 1) : -1));
  return { order, face, opp, valid };
}
const NET_INFO = NETS.map((n) => analyseNet(n.cells));

function ruleFor(cells: Cell[], i: number, j: number): { kind: "line" | "z" | "other"; text: string } {
  const dr = Math.abs(cells[i][0] - cells[j][0]);
  const dc = Math.abs(cells[i][1] - cells[j][1]);
  if ((dr === 0 && dc === 2) || (dc === 0 && dr === 2)) {
    return {
      kind: "line",
      text: "They sit in a straight line with exactly one square between them. Rule: faces with one square between them are opposite.",
    };
  }
  if ((dr === 1 && dc === 2) || (dr === 2 && dc === 1)) {
    return {
      kind: "z",
      text: "They are the two ends of a Z (or S) shape made by four squares. Rule: the ends of a Z are opposite.",
    };
  }
  return { kind: "other", text: "They are the two extra squares on opposite sides of the row of four. The row wraps round the cube, so these two are the lid and the base: opposite." };
}

// Painted cube.
function faceCount(n: number, paint: Paint, x: number, y: number, z: number): number {
  let k = 0;
  if (x === n - 1 && paint.R) k++;
  if (x === 0 && paint.Lf) k++;
  if (y === n - 1 && paint.F) k++;
  if (y === 0 && paint.Bk) k++;
  if (z === n - 1 && paint.T) k++;
  if (z === 0 && paint.Bo) k++;
  return k;
}
function paintCounts(n: number, paint: Paint): number[] {
  const out = [0, 0, 0, 0];
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      for (let z = 0; z < n; z++) out[faceCount(n, paint, x, y, z)]++;
    }
  }
  return out;
}
// </logic>

const PALE = "#eceef6";
const PLAIN = "#d9d4c7";
const CAT_COLOR = [C.green, C.blue, C.orange, C.red];
const ALL_PAINT: Paint = { T: true, Bo: true, F: true, Bk: true, R: true, Lf: true };
const NO_PAINT: Paint = { T: false, Bo: false, F: false, Bk: false, R: false, Lf: false };
const PRESETS: { label: string; paint: Paint }[] = [
  { label: "All six faces", paint: ALL_PAINT },
  { label: "Two opposite", paint: { ...NO_PAINT, T: true, Bo: true } },
  { label: "Two next to each other", paint: { ...NO_PAINT, T: true, F: true } },
  { label: "Top only", paint: { ...NO_PAINT, T: true } },
];
const samePaint = (a: Paint, b: Paint) => FACE_KEYS.every((k) => a[k] === b[k]);

const TOP_PTS: [number, number, number][] = [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const LEFT_PTS: [number, number, number][] = [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]];
const RIGHT_PTS: [number, number, number][] = [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]];
function shift(pts: [number, number, number][], x: number, y: number, z: number): [number, number, number][] {
  return pts.map(([a, b, c]) => [a + x, b + y, c + z]);
}

// ---------------------------------------------------------------- shared drawings

function IsoDie({
  top,
  left,
  right,
  fills,
  s = 40,
}: {
  top: string | number;
  left: string | number;
  right: string | number;
  fills?: string[];
  s?: number;
}) {
  const f = fills ?? [];
  const faces = [
    { key: "t", label: top, fill: f[0] ?? PALE, pts: TOP_PTS, shade: 0 },
    { key: "l", label: left, fill: f[1] ?? PALE, pts: LEFT_PTS, shade: 0.1 },
    { key: "r", label: right, fill: f[2] ?? PALE, pts: RIGHT_PTS, shade: 0.2 },
  ];
  return (
    <svg
      viewBox={`${r3(-0.95 * s)} ${r3(-s - 3)} ${r3(1.9 * s)} ${r3(2 * s + 6)}`}
      style={{ width: `${Math.round(1.9 * s)}px`, maxWidth: "100%" }}
      role="img"
      aria-label={`A die showing ${top} on top, ${left} on the left face and ${right} on the right face`}
    >
      {faces.map((fc) => {
        const pts = fc.pts.map(([x, y, z]) => iso(x, y, z, s));
        const cx = r3(pts.reduce((a, p) => a + p[0], 0) / 4);
        const cy = r3(pts.reduce((a, p) => a + p[1], 0) / 4);
        const str = polyPts(fc.pts, s);
        return (
          <g key={fc.key}>
            <polygon points={str} fill={fc.fill} stroke="#4b5068" strokeWidth={1.4} strokeLinejoin="round" />
            <polygon points={str} fill="#000" fillOpacity={fc.shade} />
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dy="0.35em"
              fontSize={r3(s * 0.46)}
              fontWeight={700}
              fill={textOn(fc.fill)}
            >
              {fc.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function NetSvg({
  cells,
  labels,
  fills,
  onPick,
  size = 38,
}: {
  cells: Cell[];
  labels: (string | number)[];
  fills: string[];
  onPick?: (i: number) => void;
  size?: number;
}) {
  const maxR = Math.max(...cells.map((c) => c[0])) + 1;
  const maxC = Math.max(...cells.map((c) => c[1])) + 1;
  const w = maxC * size;
  const h = maxR * size;
  return (
    <svg
      viewBox={`-2 -2 ${w + 4} ${h + 4}`}
      style={{ width: `${w + 4}px`, maxWidth: "100%" }}
      role="img"
      aria-label="A cube net made of six squares"
    >
      {cells.map(([r, c], i) => (
        <g
          key={`${r}-${c}`}
          onClick={onPick ? () => onPick(i) : undefined}
          style={{ cursor: onPick ? "pointer" : "default" }}
        >
          <rect
            x={c * size}
            y={r * size}
            width={size}
            height={size}
            fill={fills[i] ?? PALE}
            stroke="#4b5068"
            strokeWidth={1.5}
          />
          <text
            x={r3(c * size + size / 2)}
            y={r3(r * size + size / 2)}
            textAnchor="middle"
            dy="0.35em"
            fontSize={r3(size * 0.46)}
            fontWeight={700}
            fill={textOn(fills[i] ?? PALE)}
          >
            {labels[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------- 1. painted cube

function PaintedSvg({ n, paint, sel }: { n: number; paint: Paint; sel: string }) {
  const s = 140 / n;
  const nodes: ReactNode[] = [];
  const outline = `M ${polyPts([[0, 0, n], [n, 0, n], [n, 0, 0], [n, n, 0], [0, n, 0], [0, n, n]], s).replace(/ /g, " L ")} Z M ${polyPts([[n, n, n], [n, 0, n]], s).replace(" ", " L ")} M ${polyPts([[n, n, n], [0, n, n]], s).replace(" ", " L ")} M ${polyPts([[n, n, n], [n, n, 0]], s).replace(" ", " L ")}`;
  if (sel === "all") {
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        const ct = faceCount(n, paint, a, b, n - 1);
        const cl = faceCount(n, paint, a, n - 1, b);
        const cr = faceCount(n, paint, n - 1, a, b);
        nodes.push(
          <polygon
            key={`t${a}-${b}`}
            points={polyPts(shift(TOP_PTS, a, b, n - 1), s)}
            fill={paint.T ? CAT_COLOR[ct] : PLAIN}
            stroke="#fff"
            strokeWidth={0.7}
          />,
          <polygon
            key={`l${a}-${b}`}
            points={polyPts(shift(LEFT_PTS, a, n - 1, b), s)}
            fill={paint.F ? CAT_COLOR[cl] : PLAIN}
            fillOpacity={0.85}
            stroke="#fff"
            strokeWidth={0.7}
          />,
          <polygon
            key={`r${a}-${b}`}
            points={polyPts(shift(RIGHT_PTS, n - 1, a, b), s)}
            fill={paint.R ? CAT_COLOR[cr] : PLAIN}
            fillOpacity={0.7}
            stroke="#fff"
            strokeWidth={0.7}
          />,
        );
      }
    }
  } else {
    const want = Number(sel);
    const col = CAT_COLOR[want];
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) {
        for (let z = 0; z < n; z++) {
          if (faceCount(n, paint, x, y, z) !== want) continue;
          const k = `${x}-${y}-${z}`;
          nodes.push(
            <g key={k} stroke="#fff" strokeWidth={0.6}>
              <polygon points={polyPts(shift(TOP_PTS, x, y, z), s)} fill={col} />
              <polygon points={polyPts(shift(LEFT_PTS, x, y, z), s)} fill={col} fillOpacity={0.78} />
              <polygon points={polyPts(shift(RIGHT_PTS, x, y, z), s)} fill={col} fillOpacity={0.58} />
            </g>,
          );
        }
      }
    }
  }
  return (
    <svg
      viewBox="-160 -160 320 320"
      className="mx-auto w-full max-w-sm"
      role="img"
      aria-label={`A ${n} by ${n} by ${n} cube cut into small cubes`}
    >
      {sel !== "all" && <path d={outline} fill="none" stroke="#9aa0b4" strokeWidth={1.2} strokeDasharray="4 3" />}
      {nodes}
      {sel === "all" && <path d={outline} fill="none" stroke="#4b5068" strokeWidth={1.4} />}
    </svg>
  );
}

export function PaintedCube() {
  const [n, setN] = useState(4);
  const [sel, setSel] = useState("all");
  const [paint, setPaint] = useState<Paint>(ALL_PAINT);
  const counts = useMemo(() => paintCounts(n, paint), [n, paint]);
  const allPainted = FACE_KEYS.every((k) => paint[k]);
  const m = n - 2;
  const total = counts[0] + counts[1] + counts[2] + counts[3];
  const subs = allPainted
    ? ["8 corners", `12 × (${n}−2) = ${12 * m}`, `6 × (${n}−2)² = ${6 * m * m}`, `(${n}−2)³ = ${m * m * m}`]
    : ["brute force", "brute force", "brute force", "brute force"];
  const onlyTopBottom = samePaint(paint, PRESETS[1].paint);
  return (
    <Figure
      title="Painted cube: light up the small cubes"
      caption="Pick how many painted faces to look for. Dashed lines show the big cube; only the matching small cubes are drawn."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Side n (small cubes per edge)" value={n} onChange={setN} min={2} max={8} step={1} />
          <Segmented
            label="Show cubes with this many painted faces"
            value={sel}
            onChange={setSel}
            options={[
              { value: "all", label: "All" },
              { value: "3", label: "3" },
              { value: "2", label: "2" },
              { value: "1", label: "1" },
              { value: "0", label: "0" },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p.label}
                size="sm"
                variant={samePaint(p.paint, paint) ? "primary" : "secondary"}
                onClick={() => setPaint(p.paint)}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {FACE_KEYS.map((k) => (
              <Toggle
                key={k}
                label={FACE_NAME[k]}
                checked={paint[k]}
                onChange={(v) => setPaint((p) => ({ ...p, [k]: v }))}
              />
            ))}
          </div>
        </ControlGrid>
      }
    >
      <PaintedSvg n={n} paint={paint} sel={sel} />
      <Readouts cols={2}>
        <Readout label="3 faces painted" value={counts[3]} color={CAT_COLOR[3]} sub={subs[0]} />
        <Readout label="2 faces painted" value={counts[2]} color={CAT_COLOR[2]} sub={subs[1]} />
        <Readout label="1 face painted" value={counts[1]} color={CAT_COLOR[1]} sub={subs[2]} />
        <Readout label="No paint" value={counts[0]} color={CAT_COLOR[0]} sub={subs[3]} />
      </Readouts>
      <p className="mt-3 text-sm text-zinc-700">
        Check: {counts[3]} + {counts[2]} + {counts[1]} + {counts[0]} = {total}, and {n}³ = {n * n * n}.{" "}
        {total === n * n * n ? "They match." : "Mismatch!"}
        {!allPainted && " Counts here come from checking every small cube, because the formulas only fit a fully painted cube."}
        {onlyTopBottom && ` A small cube touches at most one of two opposite faces, so every painted cube has exactly 1 painted face: 2 × ${n}² = ${2 * n * n}.`}
      </p>
    </Figure>
  );
}

// ---------------------------------------------------------------- 2. nets

const FACE_POS = ["top", "bottom (the first square stays flat)", "back-right face", "left face", "right face", "back-left face"];

export function NetFold() {
  const [ni, setNi] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const st = useStepper(7, { interval: 1000 });
  const net = NETS[ni];
  const info = NET_INFO[ni];
  const opp = sel !== null ? info.opp[sel] : -1;
  const faceCell: (number | undefined)[] = [];
  info.order.slice(0, st.i).forEach((cellIdx) => {
    if (faceCell[info.face[cellIdx]] === undefined) faceCell[info.face[cellIdx]] = cellIdx;
  });
  const lastCell = st.i > 0 ? info.order[st.i - 1] : -1;
  const placed = new Set(info.order.slice(0, st.i));
  const fills = net.cells.map((_, i) => {
    if (i === sel) return C.blue;
    if (i === opp) return C.orange;
    if (i === lastCell) return C.aqua;
    if (placed.has(i)) return "#c9efe6";
    return PALE;
  });
  const cubeFill = (id: number) => {
    const ci = faceCell[id];
    if (ci === undefined) return PALE;
    if (ci === sel) return C.blue;
    if (ci === opp) return C.orange;
    return "#c9efe6";
  };
  const lab = (id: number) => (faceCell[id] === undefined ? "" : (faceCell[id] as number) + 1);
  const rule = sel !== null && opp >= 0 ? ruleFor(net.cells, sel, opp) : null;
  const pairs: string[] = [];
  if (info.valid) {
    info.opp.forEach((o, i) => {
      if (i < o) pairs.push(`${i + 1}–${o + 1}`);
    });
  }
  let narration: string;
  if (st.i === 0) narration = "The net is flat. Tap any square, then press Play or Next to fold it up from the first square.";
  else if (st.i === 1) narration = "Square 1 (first in reading order) stays flat. It becomes the bottom of the cube.";
  else {
    const id = info.face[lastCell];
    narration = `Square ${lastCell + 1} folds up and becomes the ${FACE_POS[id]}.`;
  }
  if (st.i === 6 && !info.valid) narration = "Two squares fold onto the same face and one face is left empty. This shape is not a net.";
  return (
    <Figure
      title="Nets: tap a face, then fold it"
      caption="Blue is the face you tapped, orange is the face opposite it. The fold is computed by rolling a die over the net."
    >
      <Segmented
        label="Choose a net"
        value={String(ni)}
        onChange={(v) => {
          setNi(Number(v));
          setSel(null);
          st.reset();
        }}
        options={NETS.map((_, i) => ({ value: String(i), label: String.fromCharCode(65 + i) }))}
      />
      <p className="mt-1 text-sm text-zinc-600">{net.name}</p>
      <div className="mt-3 flex flex-wrap items-center justify-around gap-4">
        <NetSvg
          cells={net.cells}
          labels={net.cells.map((_, i) => i + 1)}
          fills={fills}
          onPick={(i) => setSel(i === sel ? null : i)}
        />
        <div className="flex flex-col items-center">
          <IsoDie top={lab(0)} left={lab(3)} right={lab(4)} fills={[cubeFill(0), cubeFill(3), cubeFill(4)]} s={46} />
          <p className="mt-1 text-center text-xs text-zinc-600">
            Hidden: bottom {lab(1) || "?"}, back-right {lab(2) || "?"}, back-left {lab(5) || "?"}
          </p>
        </div>
      </div>
      <div className="mt-3">
        <StepControls stepper={st} />
      </div>
      <Narration>{narration}</Narration>
      <Readouts cols={2}>
        <Readout
          label="Tapped face"
          value={sel === null ? "none" : sel + 1}
          sub={sel === null ? "tap a square" : opp >= 0 ? `opposite: ${opp + 1}` : "not a net"}
        />
        <Readout label="Opposite pairs" value={info.valid ? pairs.join("  ") : "none"} sub={info.valid ? "found by folding" : "not a net"} />
      </Readouts>
      {rule && <p className="mt-2 text-sm text-zinc-700">{rule.text}</p>}
    </Figure>
  );
}

// ---------------------------------------------------------------- 3. dice views

type Puzzle = { d: Die; v1: number[]; v2: number[]; rule: Rule };
function makePuzzle(d: Die, k: number): Puzzle {
  const rots = oneCommonRots(d);
  const p = rots[k % rots.length];
  const v1 = viewOf(d, ROTS[0]);
  const v2 = viewOf(d, p);
  return { d, v1, v2, rule: readRule(v1, v2) as Rule };
}
const PUZZLES: Puzzle[] = [
  makePuzzle([1, 4, 2, 6, 3, 5], 2),
  makePuzzle([2, 5, 4, 1, 6, 3], 5),
  makePuzzle([3, 1, 5, 2, 4, 6], 8),
];

function stepColors(step: number, r: Rule): Record<number, string> {
  const m: Record<number, string> = {};
  m[r.a] = C.orange;
  if (step >= 1) {
    m[r.b1] = C.blue;
    m[r.c1] = C.green;
  }
  if (step === 2) {
    m[r.b2] = C.violet;
    m[r.c2] = C.magenta;
  }
  if (step >= 3) {
    m[r.b2] = C.blue;
    m[r.c2] = C.green;
  }
  if (step >= 4) m[r.f] = C.orange;
  return m;
}

export function DiceViews() {
  const [pi, setPi] = useState("0");
  const [nv, setNv] = useState("2");
  const st = useStepper(6, { interval: 2400 });
  const pz = PUZZLES[Number(pi)];
  const r = pz.rule;
  const two = nv === "2";
  const cons = useMemo(() => consistent(two ? [pz.v1, pz.v2] : [pz.v1]).length, [pz, two]);
  const colors = two ? stepColors(st.i, r) : {};
  const fillsFor = (v: number[]) => [colors[v[0]] ?? PALE, colors[v[1]] ?? PALE, colors[v[2]] ?? PALE];
  const texts = [
    `Find the number that appears in both views. Here it is ${r.a}.`,
    `View 1: read the other faces clockwise (top, right face, left face), starting just after ${r.a}. You get ${r.b1}, then ${r.c1}.`,
    `View 2: do the same. After ${r.a}, clockwise, you read ${r.b2}, then ${r.c2}.`,
    `Match them in order: ${r.b1} is opposite ${r.b2}, and ${r.c1} is opposite ${r.c2}.`,
    `Only ${r.f} has not been seen next to ${r.a}. So ${r.a} is opposite ${r.f}.`,
    `Brute-force check: of the 30 different dice, ${cons} fit both views. Opposite pairs: ${r.b1}–${r.b2}, ${r.c1}–${r.c2}, ${r.a}–${r.f}.`,
  ];
  return (
    <Figure
      title="Two views of one die"
      caption="Clockwise on the picture means: top face, then the right face, then the left face."
    >
      <ControlGrid cols={2}>
        <Segmented
          label="Puzzle"
          value={pi}
          onChange={(v) => {
            setPi(v);
            st.reset();
          }}
          options={[
            { value: "0", label: "A" },
            { value: "1", label: "B" },
            { value: "2", label: "C" },
          ]}
        />
        <Segmented
          label="Views shown"
          value={nv}
          onChange={setNv}
          options={[
            { value: "1", label: "1 view" },
            { value: "2", label: "2 views" },
          ]}
        />
      </ControlGrid>
      <div className="mt-3 flex flex-wrap items-end justify-around gap-4">
        <div className="text-center">
          <IsoDie top={pz.v1[0]} left={pz.v1[1]} right={pz.v1[2]} fills={fillsFor(pz.v1)} s={52} />
          <div className="text-xs text-zinc-600">View 1</div>
        </div>
        {two && (
          <div className="text-center">
            <IsoDie top={pz.v2[0]} left={pz.v2[1]} right={pz.v2[2]} fills={fillsFor(pz.v2)} s={52} />
            <div className="text-xs text-zinc-600">View 2</div>
          </div>
        )}
      </div>
      {two ? (
        <>
          <div className="mt-3">
            <StepControls stepper={st} />
          </div>
          <Narration>{texts[st.i]}</Narration>
        </>
      ) : (
        <Narration>
          One view shows only 3 faces. The other 3 numbers can sit behind them in 3 × 2 × 1 = 6 ways, so no opposite pair is
          certain. Switch to 2 views.
        </Narration>
      )}
      <Readouts cols={2}>
        <Readout label="Different dice (turning ignored)" value={CLASSES.length} sub="720 numberings ÷ 24 turns" />
        <Readout label="Dice that fit the views" value={cons} sub={cons === 1 ? "only one: the answer is fixed" : "still not fixed"} />
      </Readouts>
    </Figure>
  );
}

// ---------------------------------------------------------------- 4. standard die

const ROLLS: { key: string; label: string; fn: (d: Die) => Die; note: string }[] = [
  { key: "ul", label: "Roll ↖", fn: rollUL, note: "The top face went to the back-left, and the right face came up to the top." },
  { key: "ur", label: "Roll ↗", fn: rollUR, note: "The top face went to the back-right, and the left face came up to the top." },
  { key: "dl", label: "Roll ↙", fn: rollDL, note: "The top face went to the left face, and the back-right face came up to the top." },
  { key: "dr", label: "Roll ↘", fn: rollDR, note: "The top face went to the right face, and the back-left face came up to the top." },
];
const START_DIE: Die = [1, 6, 2, 5, 3, 4];

export function StandardDie() {
  const [state, setState] = useState<{ die: Die; moves: number; note: string }>({
    die: START_DIE,
    moves: 0,
    note: "Start: 1 on top, 2 on the left face, 3 on the right face.",
  });
  const d = state.die;
  return (
    <Figure
      title="Standard die: opposite faces add up to 7"
      caption="Each roll tips the die over one bottom edge. The arrow shows the direction on the picture."
    >
      <div className="flex flex-wrap items-center justify-around gap-4">
        <IsoDie top={d[0]} left={d[2]} right={d[4]} fills={[C.yellow, "#bfdcf7", "#f9cdb5"]} s={60} />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {ROLLS.map((rl) => (
              <Button
                key={rl.key}
                variant="secondary"
                onClick={() => setState((s) => ({ die: rl.fn(s.die), moves: s.moves + 1, note: rl.note }))}
              >
                {rl.label}
              </Button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setState({ die: START_DIE, moves: 0, note: "Back to the start: 1 on top, 2 on the left, 3 on the right." })}
          >
            Reset
          </Button>
        </div>
      </div>
      <Narration>{state.note}</Narration>
      <Readouts cols={3}>
        <Readout label="Top" value={d[0]} sub={`bottom ${d[1]}`} color={C.yellow} />
        <Readout label="Left face" value={d[2]} sub={`opposite ${d[3]}`} color={C.blue} />
        <Readout label="Right face" value={d[4]} sub={`opposite ${d[5]}`} color={C.orange} />
      </Readouts>
      <p className="mt-2 text-sm text-zinc-700">
        Rolls so far: {state.moves}. Check: {d[0]} + {d[1]} = {d[0] + d[1]}, {d[2]} + {d[3]} = {d[2] + d[3]}, {d[4]} + {d[5]} = {d[4] + d[5]}.
      </p>
    </Figure>
  );
}

// ---------------------------------------------------------------- 5. drill

function genPainted(rng: Rng): DrillQuestion {
  const n = ri(rng, 3, 10);
  const m = n - 2;
  const kind = pick(rng, ["two", "one", "none", "any"] as const);
  const data = {
    two: {
      ask: "exactly two faces painted",
      ans: 12 * m,
      wrong: [12 * n, 12 * (n - 1), 8 * m, 6 * m * m],
      sol: `Only edge cubes (not corners) have two painted faces. A cube has 12 edges and each has ${n} − 2 = ${m} such cubes: 12 × ${m} = ${12 * m}.`,
    },
    one: {
      ask: "exactly one face painted",
      ans: 6 * m * m,
      wrong: [6 * n * n, 6 * (n - 1) * (n - 1), 12 * m, m * m * m],
      sol: `Each face has a middle square of (${n} − 2) × (${n} − 2) = ${m * m} cubes with one painted face. 6 faces: 6 × ${m * m} = ${6 * m * m}.`,
    },
    none: {
      ask: "no paint at all",
      ans: m * m * m,
      wrong: [(n - 1) ** 3, n ** 3 - 6 * n * n, m * m, (n - 3) ** 3],
      sol: `Peel off one layer from every side. The inside cube has side ${n} − 2 = ${m}, so ${m}³ = ${m * m * m}.`,
    },
    any: {
      ask: "at least one face painted",
      ans: n ** 3 - m ** 3,
      wrong: [n ** 3, 6 * n * n, 6 * (n - 1) * (n - 1), (n - 1) ** 3],
      sol: `Total ${n}³ = ${n ** 3}. Unpainted are ${m}³ = ${m ** 3}. Painted: ${n ** 3} − ${m ** 3} = ${n ** 3 - m ** 3}.`,
    },
  };
  const t = data[kind];
  const ch = choices(rng, t.ans, t.wrong);
  return {
    prompt: (
      <>
        A solid cube of side <b>{n} cm</b> is painted on all six faces and then cut into 1 cm cubes. How many small cubes
        have <b>{t.ask}</b>?
      </>
    ),
    options: ch.options,
    answer: ch.answer,
    solution: t.sol,
    shortcut: "Subtract 2 from the side first: corners 8, edges 12(n−2), faces 6(n−2)², inside (n−2)³.",
  };
}

function genPaintedOpp(rng: Rng): DrillQuestion {
  const n = ri(rng, 3, 9);
  const counts = paintCounts(n, PRESETS[1].paint);
  const askOne = rng() < 0.5;
  const ans = askOne ? counts[1] : counts[0];
  const wrong = askOne ? [2 * (n - 2) ** 2, n * n, 4 * n * n, 2 * n * (n - 2)] : [(n - 2) ** 3, n ** 3 - n * n, n * (n - 2) ** 2, 2 * n * n];
  const ch = choices(rng, ans, wrong);
  return {
    prompt: (
      <>
        A cube of side <b>{n} cm</b> is painted only on its <b>top and bottom</b> faces, then cut into 1 cm cubes. How many
        small cubes have {askOne ? "exactly one painted face" : "no paint at all"}?
      </>
    ),
    options: ch.options,
    answer: ch.answer,
    solution: askOne
      ? `Every cube in the top layer or the bottom layer has exactly one painted face (a cube cannot touch both). Each layer has ${n}² = ${n * n} cubes: 2 × ${n * n} = ${ans}.`
      : `Painted cubes are the top and bottom layers: 2 × ${n * n} = ${2 * n * n}. The rest: ${n ** 3} − ${2 * n * n} = ${ans}.`,
    shortcut: "Count the painted layers first. Opposite faces never meet on one small cube.",
  };
}

function genNet(rng: Rng): DrillQuestion {
  const ni = pick(rng, GOOD_NETS);
  const net = NETS[ni];
  const info = NET_INFO[ni];
  const labels = shuffle(rng, [1, 2, 3, 4, 5, 6]);
  const i = ri(rng, 0, 5);
  const j = info.opp[i];
  const others = shuffle(rng, labels.filter((_, k) => k !== i && k !== j));
  const ch = choices(rng, labels[j], others);
  const rule = ruleFor(net.cells, i, j);
  return {
    prompt: (
      <div>
        <p>The net below folds into a cube. Which number is opposite to the face marked {labels[i]}?</p>
        <div className="mt-2">
          <NetSvg cells={net.cells} labels={labels} fills={net.cells.map((_, k) => (k === i ? "#bcd8f7" : PALE))} size={34} />
        </div>
      </div>
    ),
    options: ch.options,
    answer: ch.answer,
    solution: `Folding the net puts ${labels[i]} opposite ${labels[j]}. ${rule.text}`,
    shortcut: "Look for two squares with one square between them in a line, or the two ends of a Z.",
  };
}

function genDice(rng: Rng): DrillQuestion {
  for (let tries = 0; tries < 40; tries++) {
    const d = shuffle(rng, [1, 2, 3, 4, 5, 6]);
    const p = pick(rng, oneCommonRots(d));
    const v1 = viewOf(d, ROTS[0]);
    const v2 = viewOf(d, p);
    const cons = consistent([v1, v2]);
    const rule = readRule(v1, v2);
    if (cons.length !== 1 || !rule) continue;
    const x = ri(rng, 1, 6);
    const ans = oppOf(cons[0].d, x);
    const others = shuffle(rng, [1, 2, 3, 4, 5, 6].filter((k) => k !== x && k !== ans));
    const ch = choices(rng, ans, others);
    return {
      prompt: (
        <div>
          <p>Two views of the same die are shown. Which number is opposite to {x}?</p>
          <div className="mt-2 flex flex-wrap justify-around gap-3">
            <div className="text-center">
              <IsoDie top={v1[0]} left={v1[1]} right={v1[2]} s={36} />
              <div className="text-xs text-zinc-600">View 1</div>
            </div>
            <div className="text-center">
              <IsoDie top={v2[0]} left={v2[1]} right={v2[2]} s={36} />
              <div className="text-xs text-zinc-600">View 2</div>
            </div>
          </div>
        </div>
      ),
      options: ch.options,
      answer: ch.answer,
      solution: `The common number is ${rule.a}. Reading clockwise after it: view 1 gives ${rule.b1}, ${rule.c1}; view 2 gives ${rule.b2}, ${rule.c2}. So ${rule.b1}–${rule.b2}, ${rule.c1}–${rule.c2} and ${rule.a}–${rule.f} are opposite. The opposite of ${x} is ${ans}.`,
      shortcut: "Common face, read clockwise, pair first with first and second with second. The unseen number goes opposite the common face.",
    };
  }
  return genPainted(rng);
}

function genCuts(rng: Rng): DrillQuestion {
  if (rng() < 0.5) {
    const a = ri(rng, 1, 5);
    const b = ri(rng, 1, 5);
    const c = ri(rng, 1, 5);
    const ans = (a + 1) * (b + 1) * (c + 1);
    const ch = choices(rng, ans, [a * b * c, a + b + c + 1, (a + 1) + (b + 1) + (c + 1), (a + b + c) ** 2]);
    return {
      prompt: (
        <>
          A cube is cut by <b>{a}</b> plane(s) parallel to the top, <b>{b}</b> parallel to the front and <b>{c}</b>{" "}
          parallel to the side. How many pieces are there?
        </>
      ),
      options: ch.options,
      answer: ch.answer,
      solution: `${a} cut(s) make ${a + 1} slices, ${b} make ${b + 1}, ${c} make ${c + 1}. Pieces = ${a + 1} × ${b + 1} × ${c + 1} = ${ans}.`,
      shortcut: "Pieces = (a+1)(b+1)(c+1).",
    };
  }
  const m = ri(rng, 2, 6);
  const k = pick(rng, [1, 2, 3]);
  const askCuts = rng() < 0.5;
  const ans = askCuts ? 3 * (m - 1) : m ** 3;
  const wrong = askCuts ? [3 * m, m ** 3 - 1, m - 1, 6 * (m - 1)] : [m * m, 3 * m, m ** 3 - 1, 6 * m * m];
  const ch = choices(rng, ans, wrong);
  return {
    prompt: (
      <>
        A cube of side <b>{m * k} cm</b> is cut into cubes of side <b>{k} cm</b>.{" "}
        {askCuts ? "What is the least number of cuts needed?" : "How many small cubes are made?"}
      </>
    ),
    options: ch.options,
    answer: ch.answer,
    solution: `Each edge holds ${m * k} ÷ ${k} = ${m} small cubes. ${
      askCuts ? `Each direction needs ${m} − 1 = ${m - 1} cuts, so 3 × ${m - 1} = ${ans}.` : `Cubes = ${m}³ = ${ans}.`
    }`,
    shortcut: askCuts ? "Cuts per direction = pieces per edge − 1; three directions." : "Pieces per edge, cubed.",
  };
}

function genCubes(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 4);
  if (t === 0) return genPainted(rng);
  if (t === 1) return genPaintedOpp(rng);
  if (t === 2) return genNet(rng);
  if (t === 3) return genDice(rng);
  return genCuts(rng);
}

export function CubesDrill() {
  return <PracticeDrill generate={genCubes} title="Cubes and dice drill" />;
}
