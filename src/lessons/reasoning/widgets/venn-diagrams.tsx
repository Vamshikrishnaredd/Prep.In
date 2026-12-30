"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { Tex } from "@/components/math/tex";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";

/* ---------- shared drawing helpers ---------- */

type Shape =
  | { k: "c"; cx: number; cy: number; r: number }
  | { k: "r"; x: number; y: number; w: number; h: number }
  | { k: "p"; pts: [number, number][] };

function ShapeEl({ s, fill, fillOpacity, stroke, strokeWidth }: { s: Shape; fill?: string; fillOpacity?: number; stroke?: string; strokeWidth?: number }) {
  if (s.k === "c") return <circle cx={s.cx} cy={s.cy} r={s.r} fill={fill ?? "none"} fillOpacity={fillOpacity} stroke={stroke} strokeWidth={strokeWidth} />;
  if (s.k === "r") return <rect x={s.x} y={s.y} width={s.w} height={s.h} fill={fill ?? "none"} fillOpacity={fillOpacity} stroke={stroke} strokeWidth={strokeWidth} />;
  return <polygon points={s.pts.map((p) => p.join(",")).join(" ")} fill={fill ?? "none"} fillOpacity={fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
}

/** All membership patterns for n sets, e.g. "101" = in set 0 and set 2 only. */
function patterns(n: number): string[] {
  const out: string[] = [];
  for (let m = 0; m < 1 << n; m++) out.push(m.toString(2).padStart(n, "0"));
  return out;
}

function RegionDefs({ id, shapes }: { id: string; shapes: Shape[] }) {
  return (
    <defs>
      {shapes.map((s, i) => (
        <clipPath id={`${id}-c${i}`} key={`c${i}`}>
          <ShapeEl s={s} />
        </clipPath>
      ))}
      {patterns(shapes.length).map((p) => (
        <mask id={`${id}-m${p}`} key={`m${p}`} maskUnits="userSpaceOnUse" x={-20} y={-20} width={500} height={500}>
          <rect x={-20} y={-20} width={500} height={500} fill="white" />
          {shapes.map((s, i) => (p[i] === "0" ? <ShapeEl key={i} s={s} fill="black" /> : null))}
        </mask>
      ))}
    </defs>
  );
}

function RegionFill({ id, shapes, pattern, w, h, fill, opacity }: { id: string; shapes: Shape[]; pattern: string; w: number; h: number; fill: string; opacity: number }) {
  let node = <rect x={0} y={0} width={w} height={h} fill={fill} fillOpacity={opacity} />;
  shapes.forEach((_, i) => {
    if (pattern[i] === "1") node = <g clipPath={`url(#${id}-c${i})`}>{node}</g>;
  });
  return <g mask={`url(#${id}-m${pattern})`}>{node}</g>;
}

type LitGroup = { pats: string[]; color: string; opacity: number };

function VennFigure({
  id,
  shapes,
  w,
  h,
  colors,
  names,
  pos,
  values,
  lit,
  label,
  fs = 13,
}: {
  id: string;
  shapes: Shape[];
  w: number;
  h: number;
  colors: string[];
  names: { t: string; x: number; y: number }[];
  pos: Record<string, [number, number]>;
  values: Record<string, number>;
  lit: LitGroup[];
  label: string;
  fs?: number;
}) {
  const litAll = new Set(lit.flatMap((g) => g.pats));
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mx-auto block w-full max-w-md" role="img" aria-label={label}>
      <RegionDefs id={id} shapes={shapes} />
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={6} fill="none" stroke={C.grid} strokeWidth={1.5} />
      {shapes.map((s, i) => (
        <ShapeEl key={`f${i}`} s={s} fill={colors[i]} fillOpacity={0.14} />
      ))}
      {lit.map((g, gi) => g.pats.map((p, pi) => <RegionFill key={`${gi}-${pi}-${p}`} id={id} shapes={shapes} pattern={p} w={w} h={h} fill={g.color} opacity={g.opacity} />))}
      {shapes.map((s, i) => (
        <ShapeEl key={`s${i}`} s={s} stroke={colors[i]} strokeWidth={2} />
      ))}
      {names.map((n) => (
        <text key={n.t} x={n.x} y={n.y} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill={C.muted}>
          {n.t}
        </text>
      ))}
      {Object.entries(pos).map(([p, [x, y]]) => (
        <text key={p} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={litAll.has(p) ? fs + 2 : fs} fontWeight={700} fill={values[p] < 0 ? C.red : C.ink}>
          {values[p]}
        </text>
      ))}
    </svg>
  );
}

/* ---------- 1. relation pictures ---------- */

type Circ = { cx: number; cy: number; r: number };
type Pic = { name: string; circles: Circ[]; labs: [number, number][] };

const PICS: Pic[] = [
  {
    name: "Three separate circles",
    circles: [{ cx: 25, cy: 45, r: 18 }, { cx: 65, cy: 45, r: 18 }, { cx: 105, cy: 45, r: 18 }],
    labs: [[25, 45], [65, 45], [105, 45]],
  },
  {
    name: "Three overlapping circles",
    circles: [{ cx: 50, cy: 34, r: 25 }, { cx: 80, cy: 34, r: 25 }, { cx: 65, cy: 58, r: 25 }],
    labs: [[36, 26], [94, 26], [65, 72]],
  },
  {
    name: "Circles inside circles (a chain)",
    circles: [{ cx: 65, cy: 45, r: 42 }, { cx: 65, cy: 55, r: 28 }, { cx: 65, cy: 65, r: 13 }],
    labs: [[65, 12], [65, 40], [65, 66]],
  },
  {
    name: "Two circles inside a big one",
    circles: [{ cx: 65, cy: 45, r: 42 }, { cx: 42, cy: 50, r: 15 }, { cx: 88, cy: 50, r: 15 }],
    labs: [[65, 13], [42, 50], [88, 50]],
  },
  {
    name: "One inside a big one, one outside",
    circles: [{ cx: 40, cy: 45, r: 34 }, { cx: 40, cy: 54, r: 15 }, { cx: 102, cy: 45, r: 20 }],
    labs: [[40, 23], [40, 54], [102, 45]],
  },
  {
    name: "Two overlapping, one outside",
    circles: [{ cx: 40, cy: 40, r: 26 }, { cx: 72, cy: 40, r: 26 }, { cx: 108, cy: 66, r: 14 }],
    labs: [[28, 40], [84, 40], [108, 66]],
  },
  {
    name: "Two overlapping inside a big one",
    circles: [{ cx: 65, cy: 45, r: 42 }, { cx: 50, cy: 48, r: 18 }, { cx: 80, cy: 48, r: 18 }],
    labs: [[65, 11], [40, 48], [90, 48]],
  },
  {
    name: "Big circle with one inside, cut by another",
    circles: [{ cx: 52, cy: 45, r: 36 }, { cx: 58, cy: 50, r: 16 }, { cx: 98, cy: 45, r: 28 }],
    labs: [[28, 45], [55, 50], [109, 45]],
  },
];

type Triple = { words: [string, string, string]; pic: number; order: [number, number, number]; why: string };

const TRIPLES: Triple[] = [
  { words: ["Cat", "Dog", "Cow"], pic: 0, order: [0, 1, 2], why: "A cat is not a dog and a dog is not a cow. They are different kinds, so the three circles stay apart." },
  { words: ["Teachers", "Women", "Singers"], pic: 1, order: [0, 1, 2], why: "One person can be a teacher, a woman and a singer. Every pair can share members, so all three circles overlap." },
  { words: ["Delhi", "India", "Asia"], pic: 2, order: [2, 1, 0], why: "Delhi is in India and India is in Asia. Smallest inside middle inside biggest: a chain." },
  { words: ["Fruits", "Mangoes", "Apples"], pic: 3, order: [0, 1, 2], why: "Mangoes and apples are both fruits, but a mango is never an apple. Two small circles inside a big one, not touching." },
  { words: ["Fruits", "Mangoes", "Vegetables"], pic: 4, order: [0, 1, 2], why: "Mangoes are fruits, so that circle is inside. Vegetables are not fruits, so that circle is outside." },
  { words: ["Doctors", "Women", "Tigers"], pic: 5, order: [0, 1, 2], why: "Some doctors are women, so those two overlap. Tigers have nothing to do with either." },
  { words: ["Teachers", "Humans", "Women"], pic: 6, order: [1, 0, 2], why: "Teachers and women are all humans, so both sit inside the big circle. Some women are teachers, so the two small circles overlap." },
  { words: ["Doctors", "Women", "Mothers"], pic: 7, order: [1, 2, 0], why: "Every mother is a woman, so Mothers is inside Women. A doctor may be a woman or a mother, or not, so Doctors cuts across both." },
  { words: ["Boys", "Students", "Girls"], pic: 3, order: [1, 0, 2], why: "Boys and girls are both students, but no boy is a girl. Two small circles inside a big one, apart." },
  { words: ["Pen", "Stationery", "Table"], pic: 4, order: [1, 0, 2], why: "A pen is stationery (inside). A table is not stationery (outside)." },
  { words: ["Hyderabad", "Telangana", "India"], pic: 2, order: [2, 1, 0], why: "Hyderabad is in Telangana and Telangana is in India. A chain, biggest to smallest." },
  { words: ["Cricketers", "Doctors", "Women"], pic: 1, order: [0, 1, 2], why: "A cricketer can be a doctor, a doctor can be a woman, and a woman can be a cricketer. All three overlap." },
];

const CIRC_COLORS = [C.blue, C.orange, C.green];

function PicSvg({ pic, labels }: { pic: Pic; labels?: string[] }) {
  return (
    <svg viewBox="0 0 130 90" className="block w-full" aria-hidden="true">
      {pic.circles.map((c, i) => (
        <circle key={i} cx={c.cx} cy={c.cy} r={c.r} fill={CIRC_COLORS[i]} fillOpacity={0.22} stroke={CIRC_COLORS[i]} strokeWidth={1.6} />
      ))}
      {labels
        ? pic.labs.map(([x, y], i) => (
            <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={6.5} fontWeight={700} fill={C.ink}>
              {labels[i]}
            </text>
          ))
        : null}
    </svg>
  );
}

export function RelationPictures() {
  const [ti, setTi] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const tr = TRIPLES[ti];
  const revealed = choice !== null;
  const right = choice === tr.pic;
  const labels = tr.order.map((w) => tr.words[w]);
  const go = (d: number) => {
    setTi((t) => (t + d + TRIPLES.length) % TRIPLES.length);
    setChoice(null);
  };
  return (
    <Figure
      title="Which picture fits the words?"
      caption="Think first: is one group inside another, do they overlap, or are they apart? Then tap a picture."
    >
      <div className="mb-3 rounded-lg border px-3 py-2 text-center" style={{ borderColor: C.grid }}>
        <div className="text-xs" style={{ color: C.muted }}>
          Set {ti + 1} of {TRIPLES.length}
        </div>
        <div className="text-base font-semibold" style={{ color: C.ink }}>
          {tr.words.join(",  ")}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PICS.map((p, i) => {
          const isRight = i === tr.pic;
          const isPick = i === choice;
          const border = revealed && isRight ? C.green : revealed && isPick ? C.red : C.grid;
          return (
            <button
              key={p.name}
              type="button"
              disabled={revealed}
              onClick={() => setChoice(i)}
              className="rounded-lg border-2 p-1.5 text-center transition-opacity disabled:cursor-default"
              style={{ borderColor: border, opacity: revealed && !isRight && !isPick ? 0.45 : 1, backgroundColor: "transparent" }}
              aria-label={p.name}
            >
              <PicSvg pic={p} labels={revealed && isRight ? labels : undefined} />
              <div className="mt-1 text-[11px] leading-tight" style={{ color: C.muted }}>
                {p.name}
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-3 min-h-[3.5rem] text-sm" style={{ color: C.text }} aria-live="polite">
        {revealed ? (
          <>
            <strong style={{ color: right ? C.green : C.red }}>{right ? "Correct. " : `Not quite. The right picture is "${PICS[tr.pic].name}". `}</strong>
            {tr.why}
          </>
        ) : (
          <span style={{ color: C.muted }}>Tap a picture to check your guess.</span>
        )}
      </div>
      <div className="mt-2 flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => go(-1)}>
          Previous set
        </Button>
        <Button variant="primary" size="sm" onClick={() => go(1)}>
          Next set
        </Button>
      </div>
    </Figure>
  );
}

/* ---------- 2. two-set survey ---------- */

const TWO: Shape[] = [{ k: "c", cx: 88, cy: 80, r: 52 }, { k: "c", cx: 152, cy: 80, r: 52 }];
const TWO_POS: Record<string, [number, number]> = { "10": [60, 82], "11": [120, 82], "01": [180, 82], "00": [218, 140] };
const TWO_HI: Record<string, string[]> = { all: [], "10": ["10"], "01": ["01"], "11": ["11"], "00": ["00"], u: ["10", "01", "11"] };

export function TwoSetSurvey() {
  const [total, setTotal] = useState(60);
  const [a, setA] = useState(35);
  const [b, setB] = useState(28);
  const [both, setBoth] = useState(12);
  const [hi, setHi] = useState("all");
  const union = a + b - both;
  const values: Record<string, number> = { "10": a - both, "01": b - both, "11": both, "00": total - union };
  const issues: string[] = [];
  if (a > total) issues.push(`A is ${a}, which is more than the total ${total}.`);
  if (b > total) issues.push(`B is ${b}, which is more than the total ${total}.`);
  if (both > a) issues.push(`"Both" is ${both} but A has only ${a}. Both cannot be bigger than A.`);
  if (both > b) issues.push(`"Both" is ${both} but B has only ${b}. Both cannot be bigger than B.`);
  if (union > total && a <= total && b <= total) issues.push(`A or B covers ${union} people, more than the total ${total}. Raise the total or lower A, B.`);
  const ok = issues.length === 0;
  return (
    <Figure
      title="A survey in two circles"
      caption="Move the sliders. The four regions fill in; a region with a negative count turns red and a warning appears."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Total people" value={total} onChange={setTotal} min={20} max={100} step={1} />
          <Slider label="Like A (circle A)" value={a} onChange={setA} min={0} max={100} step={1} />
          <Slider label="Like B (circle B)" value={b} onChange={setB} min={0} max={100} step={1} />
          <Slider label="Like both" value={both} onChange={setBoth} min={0} max={100} step={1} />
        </ControlGrid>
      }
    >
      <div className="mb-2">
        <Segmented
          label="Light up"
          value={hi}
          onChange={setHi}
          options={[
            { value: "all", label: "None" },
            { value: "10", label: "Only A" },
            { value: "01", label: "Only B" },
            { value: "11", label: "Both" },
            { value: "00", label: "Neither" },
            { value: "u", label: "A or B" },
          ]}
        />
      </div>
      <VennFigure
        id="v2"
        shapes={TWO}
        w={240}
        h={160}
        colors={[C.blue, C.orange]}
        names={[{ t: "A", x: 58, y: 32 }, { t: "B", x: 182, y: 32 }, { t: "neither", x: 212, y: 128 }]}
        pos={TWO_POS}
        values={values}
        lit={[{ pats: TWO_HI[hi], color: C.yellow, opacity: 0.6 }]}
        label="Two-circle Venn diagram with region counts"
      />
      {ok ? null : (
        <div className="mt-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: C.red, color: C.red }} role="alert">
          <strong>These numbers cannot happen.</strong>
          <ul className="ml-4 list-disc">
            {issues.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-3 text-center">
        <Tex>{String.raw`n(A\cup B)=n(A)+n(B)-n(A\cap B)=${a}+${b}-${both}=${union}`}</Tex>
      </div>
      <div className="mt-2">
        <Readouts cols={4}>
          <Readout label="Only A" value={a - both} sub="A − both" color={a - both < 0 ? C.red : undefined} />
          <Readout label="Only B" value={b - both} sub="B − both" color={b - both < 0 ? C.red : undefined} />
          <Readout label="A or B" value={union} sub="A + B − both" color={ok ? C.blue : C.red} />
          <Readout label="Neither" value={total - union} sub="total − (A or B)" color={total - union < 0 ? C.red : undefined} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ---------- 3. three-set regions ---------- */

const THREE: Shape[] = [
  { k: "c", cx: 95, cy: 85, r: 62 },
  { k: "c", cx: 165, cy: 85, r: 62 },
  { k: "c", cx: 130, cy: 145, r: 62 },
];
const THREE_POS: Record<string, [number, number]> = {
  "100": [65, 65],
  "010": [195, 65],
  "001": [122, 186],
  "110": [130, 55],
  "101": [95, 128],
  "011": [165, 128],
  "111": [130, 102],
  "000": [236, 208],
};
const THREE_NAMES = [{ t: "A", x: 62, y: 40 }, { t: "B", x: 198, y: 40 }, { t: "C", x: 182, y: 176 }, { t: "none", x: 236, y: 190 }];

type Read = { key: string; label: string; pats: string[] };
const READS: Read[] = [
  { key: "nA", label: "All of A", pats: ["100", "110", "101", "111"] },
  { key: "nB", label: "All of B", pats: ["010", "110", "011", "111"] },
  { key: "nC", label: "All of C", pats: ["001", "101", "011", "111"] },
  { key: "one", label: "Exactly one", pats: ["100", "010", "001"] },
  { key: "two", label: "Exactly two", pats: ["110", "101", "011"] },
  { key: "three", label: "All three", pats: ["111"] },
  { key: "ge2", label: "At least two", pats: ["110", "101", "011", "111"] },
  { key: "ge1", label: "At least one", pats: ["100", "010", "001", "110", "101", "011", "111"] },
  { key: "none", label: "None of them", pats: ["000"] },
];

const THREE_START: Record<string, number> = { "100": 20, "010": 15, "001": 12, "110": 8, "101": 6, "011": 5, "111": 4, "000": 10 };

const THREE_SLIDERS: { p: string; label: string }[] = [
  { p: "100", label: "Only A" },
  { p: "010", label: "Only B" },
  { p: "001", label: "Only C" },
  { p: "110", label: "A and B only" },
  { p: "101", label: "A and C only" },
  { p: "011", label: "B and C only" },
  { p: "111", label: "All three" },
  { p: "000", label: "None" },
];

export function ThreeSetRegions() {
  const [counts, setCounts] = useState<Record<string, number>>(THREE_START);
  const [sel, setSel] = useState<string | null>("two");
  const sum = (pats: string[]) => pats.reduce((t, p) => t + counts[p], 0);
  const active = READS.find((r) => r.key === sel);
  const total = sum(["100", "010", "001", "110", "101", "011", "111", "000"]);
  const nA = sum(READS[0].pats);
  const nB = sum(READS[1].pats);
  const nC = sum(READS[2].pats);
  const nAB = counts["110"] + counts["111"];
  const nAC = counts["101"] + counts["111"];
  const nBC = counts["011"] + counts["111"];
  const ge1 = sum(READS[7].pats);
  return (
    <Figure
      title="Seven regions, one diagram"
      caption="Set the seven region counts (plus the 'none' box). Tap a box below to light up exactly the regions it adds together."
      controls={
        <ControlGrid cols={2}>
          {THREE_SLIDERS.map((s) => (
            <Slider key={s.p} label={s.label} value={counts[s.p]} onChange={(v) => setCounts((c) => ({ ...c, [s.p]: v }))} min={0} max={30} step={1} />
          ))}
        </ControlGrid>
      }
    >
      <VennFigure
        id="v3"
        shapes={THREE}
        w={260}
        h={225}
        colors={[C.blue, C.orange, C.green]}
        names={THREE_NAMES}
        pos={THREE_POS}
        values={counts}
        lit={active ? [{ pats: active.pats, color: C.yellow, opacity: 0.65 }] : []}
        label="Three-circle Venn diagram with seven region counts"
      />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {READS.map((r) => {
          const on = r.key === sel;
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => setSel(r.key)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setSel(r.key);
              }}
              className="rounded-lg border-2 px-2 py-1.5 text-left"
              style={{ borderColor: on ? C.yellow : C.grid, backgroundColor: "transparent" }}
            >
              <div className="text-xs" style={{ color: C.muted }}>
                {r.label}
              </div>
              <div className="text-lg font-bold" style={{ color: C.ink }}>
                {sum(r.pats)}
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-2">
        <Button variant="ghost" size="sm" onClick={() => setSel(null)}>
          Clear highlight
        </Button>
      </div>
      <div className="mt-3 overflow-x-auto text-center">
        <Tex>{String.raw`n(A\cup B\cup C)=${nA}+${nB}+${nC}-${nAB}-${nAC}-${nBC}+${counts["111"]}=${ge1}`}</Tex>
      </div>
      <p className="mt-1 text-center text-xs" style={{ color: C.muted }}>
        Same as adding the seven regions. Total with the none box: {total}.
      </p>
    </Figure>
  );
}

/* ---------- 4. read the shape diagram ---------- */

const SHAPES3: Shape[] = [
  { k: "c", cx: 95, cy: 95, r: 62 },
  { k: "r", x: 105, y: 35, w: 130, h: 130 },
  { k: "p", pts: [[130, 80], [50, 210], [210, 210]] },
];
const SHAPE_POS: Record<string, [number, number]> = {
  "100": [62, 85],
  "010": [208, 80],
  "001": [130, 196],
  "110": [135, 55],
  "101": [96, 150],
  "011": [162, 152],
  "111": [130, 120],
  "000": [250, 216],
};
// Bit order is T (circle, teachers), W (square, women), S (triangle, singers).
const SHAPE_NUMS: Record<string, number> = { "100": 12, "010": 9, "001": 14, "110": 7, "101": 5, "011": 6, "111": 3, "000": 8 };

type RQ = { q: string; pats: string[]; wrong: string[][]; why: string };
const RQS: RQ[] = [
  {
    q: "How many women are teachers but not singers?",
    pats: ["110"],
    wrong: [["110", "111"], ["010", "110", "011", "111"], ["100", "110", "101", "111"]],
    why: "Inside the circle and the square, outside the triangle: only the 7 region. The 3 in the middle is also a singer, so leave it out.",
  },
  {
    q: "How many teachers are also singers?",
    pats: ["101", "111"],
    wrong: [["101"], ["111"], ["001", "101", "111"]],
    why: "Inside circle and triangle. That is two regions: 5 (teacher and singer only) and 3 (all three). 5 + 3 = 8.",
  },
  {
    q: "How many women are neither teachers nor singers?",
    pats: ["010"],
    wrong: [["010", "011"], ["010", "110"], ["010", "110", "011", "111"]],
    why: "Inside the square only, outside both the circle and the triangle. Just the 9 region.",
  },
  {
    q: "How many are in exactly two shapes?",
    pats: ["110", "101", "011"],
    wrong: [["110", "101", "011", "111"], ["111"], ["100", "010", "001"]],
    why: "Add the three overlaps that are not the centre: 7 + 5 + 6 = 18. The centre 3 is in three shapes, so it does not count.",
  },
  {
    q: "How many singers are not women?",
    pats: ["001", "101"],
    wrong: [["001"], ["001", "101", "011", "111"], ["101"]],
    why: "Inside the triangle but outside the square: 14 (singers only) and 5 (teacher singers). 14 + 5 = 19.",
  },
  {
    q: "How many are teachers or women (or both)?",
    pats: ["100", "010", "110", "101", "011", "111"],
    wrong: [["100", "010"], ["100", "110", "101", "111", "010", "110", "011", "111"], ["100", "010", "001", "110", "101", "011", "111"]],
    why: "Everything inside the circle or the square: all regions except 'singers only' and 'none'. 12 + 9 + 7 + 5 + 6 + 3 = 42. (Adding all teachers 27 and all women 25 gives 52, which counts the shared ones twice.)",
  },
];

function rqValue(pats: string[]): number {
  // A wrong option may list a region twice on purpose (double counting); that is a real classic mistake.
  return pats.reduce((t, p) => t + SHAPE_NUMS[p], 0);
}

function rqOptions(i: number): { values: number[]; pats: string[][]; answer: number } {
  const q = RQS[i];
  const all = [q.pats, ...q.wrong];
  const at = i % 4;
  const order = [1, 2, 3];
  const arranged: string[][] = [];
  let k = 0;
  for (let s = 0; s < 4; s++) arranged.push(s === at ? all[0] : all[order[k++]]);
  return { values: arranged.map(rqValue), pats: arranged, answer: at };
}

export function ReadTheDiagram() {
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = RQS[qi];
  const opts = rqOptions(qi);
  const lit: LitGroup[] = [];
  if (picked !== null) {
    if (picked !== opts.answer) lit.push({ pats: opts.pats[picked], color: C.red, opacity: 0.4 });
    lit.push({ pats: q.pats, color: C.green, opacity: 0.55 });
  }
  const go = (d: number) => {
    setQi((v) => (v + d + RQS.length) % RQS.length);
    setPicked(null);
  };
  return (
    <Figure
      title="Read the diagram"
      caption="Circle = teachers, square = women, triangle = singers. Each number is the people in that region only. Answer, then see which regions you needed."
    >
      <div className="mb-2 flex flex-wrap justify-center gap-3 text-xs" style={{ color: C.muted }}>
        <span style={{ color: C.blue }}>● circle: teachers</span>
        <span style={{ color: C.orange }}>■ square: women</span>
        <span style={{ color: C.green }}>▲ triangle: singers</span>
      </div>
      <VennFigure
        id="vs"
        shapes={SHAPES3}
        w={270}
        h={230}
        colors={[C.blue, C.orange, C.green]}
        names={[{ t: "none", x: 250, y: 200 }]}
        pos={SHAPE_POS}
        values={SHAPE_NUMS}
        lit={lit}
        label="Circle, square and triangle overlapping, with a number in each region"
      />
      <div className="mt-3 text-sm font-semibold" style={{ color: C.ink }}>
        Q{qi + 1}. {q.q}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {opts.values.map((v, i) => {
          const done = picked !== null;
          const border = done && i === opts.answer ? C.green : done && i === picked ? C.red : C.grid;
          return (
            <button
              key={i}
              type="button"
              disabled={done}
              onClick={() => setPicked(i)}
              className="rounded-lg border-2 px-3 py-2 text-lg font-bold disabled:cursor-default"
              style={{ borderColor: border, color: C.ink, backgroundColor: "transparent" }}
            >
              {v}
            </button>
          );
        })}
      </div>
      <div className="mt-2 min-h-[3.5rem] text-sm" style={{ color: C.text }} aria-live="polite">
        {picked === null ? (
          <span style={{ color: C.muted }}>Pick an answer. Green lights the right regions; a wrong pick shows in red.</span>
        ) : (
          <>
            <strong style={{ color: picked === opts.answer ? C.green : C.red }}>{picked === opts.answer ? "Correct. " : `Not quite, the answer is ${opts.values[opts.answer]}. `}</strong>
            {q.why}
          </>
        )}
      </div>
      <div className="mt-2 flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => go(-1)}>
          Previous
        </Button>
        <Button variant="primary" size="sm" onClick={() => go(1)}>
          Next question
        </Button>
      </div>
    </Figure>
  );
}

/* ---------- 5. practice drill ---------- */

function shuffled<T>(rng: Rng, arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const PAIRS: [string, string][] = [
  ["tea", "coffee"],
  ["cricket", "kabaddi"],
  ["Hindi", "Telugu"],
  ["The Hindu", "Eenadu"],
];

function genVenn(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 4);
  if (t === 0) {
    const tr = pick(rng, TRIPLES);
    const correct = PICS[tr.pic].name;
    const others = shuffled(rng, PICS.map((p) => p.name).filter((n) => n !== correct));
    const { options, answer } = choices(rng, correct, others);
    return {
      prompt: `Which picture fits these three groups: ${tr.words.join(", ")}?`,
      options,
      answer,
      solution: `${tr.why} The picture is: ${correct}.`,
      shortcut: "Ask three questions: is one always inside another? can two share a member? are any two completely apart?",
    };
  }
  if (t === 1) {
    const oa = ri(rng, 8, 30);
    const ob = ri(rng, 8, 30);
    const both = ri(rng, 3, 15);
    const nei = ri(rng, 3, 15);
    const A = oa + both;
    const B = ob + both;
    const total = oa + ob + both + nei;
    const union = oa + ob + both;
    const [x, y] = pick(rng, PAIRS);
    const kind = ri(rng, 0, 2);
    const head = `In a group of ${total} people, ${A} like ${x}, ${B} like ${y} and ${both} like both. `;
    if (kind === 0) {
      const { options, answer } = choices(rng, oa, [A, ob, oa + ob, A + B - total].filter((v) => v > 0));
      return {
        prompt: head + `How many like only ${x}?`,
        options,
        answer,
        solution: `Only ${x} = ${A} − ${both} = ${oa}. The ${both} who like both are inside the ${A}, so take them out.`,
        shortcut: "Only A = A − both.",
      };
    }
    if (kind === 1) {
      const { options, answer } = choices(rng, nei, [A + B - total, union, total - A, total - B, A + B].filter((v) => v > 0));
      return {
        prompt: head + "How many like neither?",
        options,
        answer,
        solution: `Either one = ${A} + ${B} − ${both} = ${union}. Neither = ${total} − ${union} = ${nei}.`,
        shortcut: "Neither = total − (A + B − both).",
      };
    }
    const { options, answer } = choices(rng, union, [A + B, total, union + both, union - both].filter((v) => v > 0));
    return {
      prompt: head + "How many like at least one of them?",
      options,
      answer,
      solution: `At least one = ${A} + ${B} − ${both} = ${union}. The ${both} are counted in both A and B, so subtract them once.`,
      shortcut: "A or B = A + B − both.",
    };
  }
  if (t === 2) {
    const c = {
      a: ri(rng, 2, 15),
      b: ri(rng, 2, 15),
      c: ri(rng, 2, 15),
      ab: ri(rng, 2, 15),
      ac: ri(rng, 2, 15),
      bc: ri(rng, 2, 15),
      abc: ri(rng, 2, 15),
    };
    const head = `A three-circle diagram has these region counts: only A = ${c.a}, only B = ${c.b}, only C = ${c.c}, A and B only = ${c.ab}, A and C only = ${c.ac}, B and C only = ${c.bc}, all three = ${c.abc}. `;
    const two = c.ab + c.ac + c.bc;
    const one = c.a + c.b + c.c;
    const kind = ri(rng, 0, 3);
    if (kind === 0) {
      const { options, answer } = choices(rng, two, [two + c.abc, one, c.ab + c.ac, two - c.abc].filter((v) => v > 0));
      return {
        prompt: head + "How many are in exactly two sets?",
        options,
        answer,
        solution: `Exactly two = ${c.ab} + ${c.ac} + ${c.bc} = ${two}. The centre (${c.abc}) is in three sets, so it is left out.`,
        shortcut: "Exactly two = the three 'only' overlaps. Never the centre.",
      };
    }
    if (kind === 1) {
      const { options, answer } = choices(rng, two + c.abc, [two, one + two, two + c.abc + c.a, c.abc].filter((v) => v > 0));
      return {
        prompt: head + "How many are in at least two sets?",
        options,
        answer,
        solution: `At least two = exactly two + all three = ${two} + ${c.abc} = ${two + c.abc}.`,
        shortcut: "At least two = the three overlaps + the centre.",
      };
    }
    if (kind === 2) {
      const nA = c.a + c.ab + c.ac + c.abc;
      const { options, answer } = choices(rng, nA, [c.a, c.a + c.ab + c.ac, c.a + c.ab + c.ac + c.bc + c.abc, nA + c.b].filter((v) => v > 0));
      return {
        prompt: head + "How many are in set A in all?",
        options,
        answer,
        solution: `All of A = ${c.a} + ${c.ab} + ${c.ac} + ${c.abc} = ${nA}. Circle A has four regions: itself, two overlaps and the centre.`,
        shortcut: "Circle A = only A + AB + AC + centre.",
      };
    }
    const all = one + two + c.abc;
    const { options, answer } = choices(rng, all, [one + two, all + c.a, two + c.abc, one + c.abc].filter((v) => v > 0));
    return {
      prompt: head + "How many are in at least one set?",
      options,
      answer,
      solution: `Add all seven regions: ${one} (exactly one) + ${two} (exactly two) + ${c.abc} (all three) = ${all}.`,
      shortcut: "At least one = every region inside the circles.",
    };
  }
  const oa = ri(rng, 6, 30);
  const ob = ri(rng, 6, 30);
  const both = ri(rng, 3, 15);
  const A = oa + both;
  const B = ob + both;
  const u = oa + ob + both;
  if (t === 3) {
    const { options, answer } = choices(rng, u, [A + B, A + B + both, A, B, u + both].filter((v) => v > 0));
    return {
      prompt: `n(A) = ${A}, n(B) = ${B} and n(A ∩ B) = ${both}. Find n(A ∪ B).`,
      options,
      answer,
      solution: `n(A ∪ B) = ${A} + ${B} − ${both} = ${u}.`,
      shortcut: "Add, then subtract the overlap once.",
    };
  }
  const { options, answer } = choices(rng, both, [A + B + u, A + B, u - A, Math.abs(A - B)].filter((v) => v > 0));
  return {
    prompt: `n(A) = ${A}, n(B) = ${B} and n(A ∪ B) = ${u}. Find n(A ∩ B).`,
    options,
    answer,
    solution: `n(A ∪ B) = n(A) + n(B) − n(A ∩ B), so n(A ∩ B) = ${A} + ${B} − ${u} = ${both}.`,
    shortcut: "Overlap = A + B − (A or B).",
  };
}

export function VennDrill() {
  return <PracticeDrill generate={genVenn} title="Venn diagram drill" />;
}
