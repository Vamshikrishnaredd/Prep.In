"use client";

import { useState } from "react";
import { C } from "@/components/viz/colors";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import {
  FACING_NAME,
  FACING_RANK,
  FACING_TELUGU,
  FIT_COLOR,
  HASTA_IN,
  SQFT_PER_SQYD,
  STREET_FOCUS,
  UCCHA,
  ftIn,
  type StreetFocus,
} from "@/lib/vastu/rules";
import type { Side } from "@/lib/vastu/types";

const PLOT_FILL = "#eef1f4";
const ROAD = "#8b95a1";

const r2 = (v: number) => Math.round(v * 100) / 100;

function Verdict({ color, title, children }: { color: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-lg border-2 px-3 py-2 text-sm text-zinc-700" style={{ borderColor: color }} aria-live="polite">
      <p className="font-semibold" style={{ color: C.ink }}>
        <span className="mr-2 inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />
        {title}
      </p>
      <p className="mt-1">{children}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ plot shape and corners */

type Corner = "NW" | "NE" | "SE" | "SW";
type CornerState = "plain" | "cut" | "bulge";

const CORNER_NAME: Record<Corner, string> = { NW: "North-west", NE: "North-east", SE: "South-east", SW: "South-west" };
const CORNER_AT: Record<Corner, { x: number; y: number; sx: number; sy: number; flatFirst: boolean }> = {
  NW: { x: 80, y: 70, sx: -1, sy: -1, flatFirst: false },
  NE: { x: 220, y: 70, sx: 1, sy: -1, flatFirst: true },
  SE: { x: 220, y: 210, sx: 1, sy: 1, flatFirst: false },
  SW: { x: 80, y: 210, sx: -1, sy: 1, flatFirst: true },
};
const NEXT: Record<CornerState, CornerState> = { plain: "cut", cut: "bulge", bulge: "plain" };
const STATE_LABEL: Record<CornerState, string> = { plain: "whole", cut: "cut", bulge: "bulges" };

/** The outline points one corner adds, going clockwise round the plot. */
function cornerPoints(corner: Corner, state: CornerState): [number, number][] {
  const { x, y, sx, sy, flatFirst } = CORNER_AT[corner];
  const d = 40;
  const down: [number, number] = [x, y - sy * d];
  if (state === "plain") return [[x, y]];
  if (state === "cut") {
    const along: [number, number] = [x - sx * d, y];
    const inner: [number, number] = [x - sx * d, y - sy * d];
    return flatFirst ? [along, inner, down] : [down, inner, along];
  }
  const tip: [number, number] = [x + sx * d, y];
  const tipIn: [number, number] = [x + sx * d, y - sy * d];
  return flatFirst ? [tip, tipIn, down] : [down, tipIn, tip];
}

function CornerTester() {
  const [state, setState] = useState<Record<Corner, CornerState>>({ NW: "plain", NE: "plain", SE: "plain", SW: "plain" });
  const corners: Corner[] = ["NW", "NE", "SE", "SW"];
  const points = corners.flatMap((c) => cornerPoints(c, state[c])).map((p) => p.join(",")).join(" ");
  const cuts = corners.filter((c) => state[c] === "cut");
  const badBulges = corners.filter((c) => c !== "NE" && state[c] === "bulge");
  const names = (list: Corner[]) => list.map((c) => CORNER_NAME[c].toLowerCase()).join(", ");
  const tap = (c: Corner) => setState((s) => ({ ...s, [c]: NEXT[s[c]] }));

  let color = FIT_COLOR.best;
  let title = "All four corners are whole";
  let text = "A plain square or rectangle. This is what you look for.";
  if (state.NE === "cut") {
    color = FIT_COLOR.never;
    title = "Cut north-east: the worst case";
    text = "A missing corner is bad, and a missing north-east is the worst of all.";
  } else if (cuts.length > 0 || badBulges.length > 0) {
    color = FIT_COLOR.avoid;
    title = "Guides say avoid";
    text = [
      cuts.length > 0 ? `Cut corner: ${names(cuts)}.` : "",
      badBulges.length > 0 ? `Bulge outside the north-east: ${names(badBulges)}.` : "",
    ].join(" ").trim();
  } else if (state.NE === "bulge") {
    color = FIT_COLOR.good;
    title = "North-east bulge: good";
    text = "This is the one extension that guides welcome.";
  }

  return (
    <>
      <svg viewBox="0 0 300 260" className="mx-auto block h-auto w-full" style={{ maxWidth: 340 }} role="img" aria-label="A plot seen from above, north at the top, with corners you can change">
        <text x={150} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>N ↑</text>
        <polygon points={points} fill={PLOT_FILL} stroke={color} strokeWidth={3} />
        {corners.map((c) => {
          const { x, y, sx, sy } = CORNER_AT[c];
          const cx = x - sx * 20;
          const cy = y - sy * 20;
          return (
            <g key={c} onClick={() => tap(c)} style={{ cursor: "pointer" }} role="button" aria-label={`${CORNER_NAME[c]} corner: ${STATE_LABEL[state[c]]}. Tap to change.`}>
              <rect x={cx - 22} y={cy - 22} width={44} height={44} rx={8} fill="transparent" stroke={C.muted} strokeDasharray="4 3" />
              <text x={cx} y={cy - 2} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{c}</text>
              <text x={cx} y={cy + 13} textAnchor="middle" fontSize={10} fill={C.muted}>{STATE_LABEL[state[c]]}</text>
            </g>
          );
        })}
      </svg>
      <p className="text-center text-xs text-zinc-500">Tap a corner: whole → cut → bulges → whole.</p>
      <Verdict color={color} title={title}>{text}</Verdict>
    </>
  );
}

function SideTester() {
  const [front, setFront] = useState(30);
  const [back, setBack] = useState(30);
  const [depth, setDepth] = useState(40);
  const [use, setUse] = useState<"home" | "shop">("home");

  const scale = Math.min(240 / Math.max(front, back), 180 / depth);
  const top = 52;
  const bottom = r2(top + depth * scale);
  const fl = r2(150 - (front * scale) / 2);
  const fr = r2(150 + (front * scale) / 2);
  const bl = r2(150 - (back * scale) / 2);
  const br = r2(150 + (back * scale) / 2);
  const area = ((front + back) / 2) * depth;
  const ratio = Math.max(front, depth) / Math.min(front, depth);

  let color = FIT_COLOR.best;
  let title: string;
  let text: string;
  if (front === back) {
    if (front === depth) {
      title = "Square: the best shape";
      text = "Guides put the square first.";
    } else if (ratio <= 1.5) {
      color = FIT_COLOR.good;
      title = "Rectangle: good";
      text = "The long side is at most 1.5 times the short side, so it passes even the strictest limit we found.";
    } else if (ratio <= 2) {
      color = FIT_COLOR.ok;
      title = "Long rectangle: most guides accept it";
      text = "It is within 1 : 2, but beyond the 1 : 1.5 limit that one guide gives.";
    } else {
      color = FIT_COLOR.avoid;
      title = "Too long";
      text = "The long side is more than twice the short side. This is past the 1 : 2 limit.";
    }
  } else {
    const gomukhi = front < back;
    const fits = gomukhi === (use === "home");
    color = fits ? FIT_COLOR.good : FIT_COLOR.avoid;
    title = gomukhi ? "Gomukhi (cow-faced): narrow at the road, wide at the back" : "Shermukhi (lion-faced): wide at the road, narrow at the back";
    text = fits
      ? `Guides say this shape suits a ${use}.`
      : `Guides name this shape for a ${gomukhi ? "home" : "shop"}, not for a ${use}.`;
  }

  return (
    <>
      <div className="mb-3 flex justify-center">
        <Segmented label="I want to build a" options={[{ value: "home", label: "Home" }, { value: "shop", label: "Shop" }]} value={use} onChange={setUse} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label="Width at the road" value={front} onChange={setFront} min={15} max={60} step={1} format={ftIn} />
        <Slider label="Width at the back" value={back} onChange={setBack} min={15} max={60} step={1} format={ftIn} />
        <Slider label="Depth" value={depth} onChange={setDepth} min={15} max={80} step={1} format={ftIn} />
      </div>
      <svg viewBox="0 0 300 250" className="mx-auto mt-3 block h-auto w-full" style={{ maxWidth: 340 }} role="img" aria-label="The plot seen from above with the road on the north side">
        <text x={150} y={15} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>N ↑</text>
        <rect x={20} y={23} width={260} height={22} rx={4} fill={ROAD} />
        <text x={150} y={38} textAnchor="middle" fontSize={11} fontWeight={600} fill="#ffffff">road</text>
        <polygon points={`${fl},${top} ${fr},${top} ${br},${bottom} ${bl},${bottom}`} fill={PLOT_FILL} stroke={color} strokeWidth={3} />
      </svg>
      <Readouts cols={3}>
        <Readout label="Area" value={`${Math.round(area)} sq ft`} />
        <Readout label="In square yards" value={`${Math.round(area / SQFT_PER_SQYD)} sq yd`} sub="గజాలు" />
        <Readout label="Long side ÷ short side" value={front === back ? `1 : ${r2(ratio)}` : "not a rectangle"} />
      </Readouts>
      <Verdict color={color} title={title}>{text}</Verdict>
    </>
  );
}

export function ShapeTester() {
  const [mode, setMode] = useState<"sides" | "corners">("sides");
  return (
    <Figure title="Test a plot's shape" caption="The drawing with sliders puts the road on the north side. All sizes are only examples.">
      <div className="mb-4 flex justify-center">
        <Segmented options={[{ value: "sides", label: "Sides" }, { value: "corners", label: "Corners" }]} value={mode} onChange={setMode} />
      </div>
      {mode === "sides" ? <SideTester /> : <CornerTester />}
    </Figure>
  );
}

/* ------------------------------------------------------------------ the two soil tests */

type SoilTest = "earth" | "water";
type Outcome = "over" | "exact" | "short" | "stays" | "gone";

const SOIL_STEPS: Record<SoilTest, string[]> = {
  earth: ["Dig a pit one cubit deep.", "Put the same earth back into the pit.", "Look at what is left over."],
  water: ["Dig a pit one cubit deep.", "Fill the pit with water.", "Walk a hundred paces, come back and look."],
};

const OUTCOMES: Record<Outcome, { title: string; text: string; color: string }> = {
  over: { title: "Earth left over: good", text: "The soil more than fills its own pit (verse 92).", color: FIT_COLOR.best },
  exact: { title: "Just enough: middling", text: "The earth exactly fills the pit (verse 92).", color: FIT_COLOR.ok },
  short: { title: "Too little: bad", text: "The pit cannot be filled with its own earth (verse 92).", color: FIT_COLOR.never },
  stays: { title: "Water still standing: good", text: "The ground has held the water (verse 93). The Manasara waits overnight instead.", color: FIT_COLOR.best },
  gone: { title: "Water gone: not the good sign", text: "Verse 93 calls the ground good when the water is still standing.", color: FIT_COLOR.avoid },
};

export function SoilTests() {
  const [test, setTest] = useState<SoilTest>("earth");
  const [earth, setEarth] = useState<Outcome>("over");
  const [water, setWater] = useState<Outcome>("stays");
  const st = useStepper(3, { interval: 1400 });
  const outcome = test === "earth" ? earth : water;
  const done = st.i === 2;
  const result = OUTCOMES[outcome];

  const pitFull = test === "earth" && st.i >= 1;
  const earthTop = done && outcome === "short" ? 112 : 90;
  const waterTop = done && outcome === "gone" ? 160 : 94;

  return (
    <Figure title="The two soil tests of the old text" caption="Choose a test and a result, then step through it. These are traditional tests, not an engineer's soil report.">
      <div className="flex flex-col items-center gap-3">
        <Segmented
          options={[{ value: "earth", label: "Refill test" }, { value: "water", label: "Water test" }]}
          value={test}
          onChange={(v) => {
            setTest(v);
            st.reset();
          }}
        />
        {test === "earth" ? (
          <Segmented label="Suppose that" options={[{ value: "over", label: "Earth is left" }, { value: "exact", label: "Just enough" }, { value: "short", label: "Too little" }]} value={earth} onChange={setEarth} size="sm" />
        ) : (
          <Segmented label="Suppose that" options={[{ value: "stays", label: "Water stands" }, { value: "gone", label: "Water is gone" }]} value={water} onChange={setWater} size="sm" />
        )}
      </div>
      <svg viewBox="0 0 300 200" className="mx-auto mt-3 block h-auto w-full" style={{ maxWidth: 340 }} role="img" aria-label={`Side view of the soil pit. ${SOIL_STEPS[test][st.i]}`}>
        <rect x={0} y={90} width={300} height={110} fill="#d9b98c" />
        <rect x={90} y={90} width={90} height={80} fill="#ffffff" stroke="#8a6a3f" strokeWidth={2} />
        {pitFull ? <rect x={91} y={earthTop} width={88} height={169 - earthTop} fill="#b58b56" /> : null}
        {test === "water" && st.i >= 1 ? <rect x={91} y={waterTop} width={88} height={169 - waterTop} fill="#4a9bd9" /> : null}
        {st.i === 0 || test === "water" || (done && outcome === "over") ? (
          <path d={st.i >= 1 && test === "earth" ? "M208 90 Q225 66 242 90 Z" : "M195 90 Q232 34 270 90 Z"} fill="#b58b56" />
        ) : null}
        <line x1={78} y1={90} x2={78} y2={170} stroke={C.ink} strokeWidth={1.5} />
        <line x1={72} y1={90} x2={84} y2={90} stroke={C.ink} strokeWidth={1.5} />
        <line x1={72} y1={170} x2={84} y2={170} stroke={C.ink} strokeWidth={1.5} />
        <text x={68} y={134} textAnchor="end" fontSize={11} fill={C.ink}>1 cubit</text>
      </svg>
      <StepControls stepper={st} />
      <Narration>{SOIL_STEPS[test][st.i]}</Narration>
      {done ? (
        <Verdict color={result.color} title={result.title}>{result.text}</Verdict>
      ) : (
        <p className="mt-3 text-center text-xs text-zinc-500">{`A cubit (hasta) is taken by most guides as ${ftIn(HASTA_IN / 12)}. Step to the end to read the result.`}</p>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ roads on the sides */

const SIDES: Side[] = ["N", "E", "S", "W"];

function roadVerdict(on: Side[]): { color: string; title: string; text: string } {
  if (on.length === 0) return { color: C.muted, title: "No road yet", text: "Switch on at least one road." };
  if (on.length === 4) return { color: FIT_COLOR.best, title: "Roads on all four sides: the best", text: "Guides rate this above every other case." };
  if (on.length === 3)
    return { color: C.muted, title: "Three roads", text: "Our sources give no separate grade for three roads. Check each road for a street focus." };
  if (on.length === 1) {
    const s = on[0];
    const { rank, note } = FACING_RANK[s];
    const color = rank === 1 ? FIT_COLOR.best : rank === 3 ? FIT_COLOR.ok : FIT_COLOR.avoid;
    const place = rank === 1 ? "first choice" : rank === 3 ? "next after north and east" : "last choice";
    return { color, title: `${FACING_NAME[s]} facing (${FACING_TELUGU[s]}): ${place}`, text: note };
  }
  const has = (a: Side, b: Side) => on.includes(a) && on.includes(b);
  if (has("N", "E")) return { color: FIT_COLOR.best, title: "North + east: the best corner", text: "The two preferred sides together." };
  if (has("S", "W")) return { color: FIT_COLOR.avoid, title: "South + west: the least liked corner", text: "Both roads are on the sides the tradition wants closed and heavy." };
  if (has("N", "W")) return { color: FIT_COLOR.ok, title: "North + west: sources disagree", text: "One grades this corner high. Another calls it only average." };
  return { color: FIT_COLOR.ok, title: "Sources disagree on this pair", text: "They agree on north + east as best and south + west as least liked. The other pairs have no agreed grade." };
}

export function RoadSides() {
  const [roads, setRoads] = useState<Record<Side, boolean>>({ N: false, E: true, S: false, W: false });
  const on = SIDES.filter((s) => roads[s]);
  const v = roadVerdict(on);
  const boxes: Record<Side, { x: number; y: number; w: number; h: number }> = {
    N: { x: 62, y: 30, w: 176, h: 28 },
    S: { x: 62, y: 212, w: 176, h: 28 },
    W: { x: 30, y: 62, w: 28, h: 146 },
    E: { x: 242, y: 62, w: 28, h: 146 },
  };
  return (
    <Figure title="Which sides have a road?" caption="Switch roads on and off, or tap a strip in the drawing.">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SIDES.map((s) => (
          <Toggle key={s} label={`${FACING_NAME[s]} road`} checked={roads[s]} onChange={(c) => setRoads((r) => ({ ...r, [s]: c }))} />
        ))}
      </div>
      <svg viewBox="0 0 300 260" className="mx-auto mt-3 block h-auto w-full" style={{ maxWidth: 320 }} role="img" aria-label="A plot with a possible road on each side, north at the top">
        <text x={150} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>N ↑</text>
        <rect x={62} y={62} width={176} height={146} fill={PLOT_FILL} stroke={v.color} strokeWidth={3} />
        <text x={150} y={140} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.ink}>plot</text>
        {SIDES.map((s) => {
          const b = boxes[s];
          return (
            <g key={s} onClick={() => setRoads((r) => ({ ...r, [s]: !r[s] }))} style={{ cursor: "pointer" }} role="button" aria-label={`${FACING_NAME[s]} road ${roads[s] ? "on" : "off"}`}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={5} fill={roads[s] ? ROAD : "#ffffff"} stroke={ROAD} strokeDasharray={roads[s] ? undefined : "4 3"} />
              <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={roads[s] ? "#ffffff" : C.muted}>{s}</text>
            </g>
          );
        })}
      </svg>
      <Verdict color={v.color} title={v.title}>{v.text}</Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ street focus */

const FOCUS_COLOR: Record<StreetFocus["verdict"], string> = { good: FIT_COLOR.best, fair: FIT_COLOR.good, bad: FIT_COLOR.avoid, worst: FIT_COLOR.never };
const FOCUS_WORD: Record<StreetFocus["verdict"], string> = { good: "Very good", fair: "Good, with some doubt", bad: "Bad", worst: "Among the worst" };

/** The arrow for one hit: it runs from outside into the middle of one half of a side. */
function arrow(f: StreetFocus) {
  const along = f.half === "west" || f.half === "north" ? 115 : 185;
  if (f.side === "N") return { x1: along, y1: 30, x2: along, y2: 80 };
  if (f.side === "S") return { x1: along, y1: 270, x2: along, y2: 220 };
  if (f.side === "W") return { x1: 30, y1: along, x2: 80, y2: along };
  return { x1: 270, y1: along, x2: 220, y2: along };
}

function head(a: { x1: number; y1: number; x2: number; y2: number }) {
  const dx = Math.sign(a.x2 - a.x1);
  const dy = Math.sign(a.y2 - a.y1);
  return `${a.x2},${a.y2} ${a.x2 - dx * 15 - dy * 11},${a.y2 - dy * 15 - dx * 11} ${a.x2 - dx * 15 + dy * 11},${a.y2 - dy * 15 + dx * 11}`;
}

/** The exalted half of a side as a bar along that side of the drawn plot. */
function halfBar(side: Side) {
  const h = UCCHA[side].half;
  if (side === "N" || side === "S") return { x: h === "east" ? 150 : 80, y: side === "N" ? 80 : 212, w: 70, h: 8 };
  return { x: side === "W" ? 80 : 212, y: h === "north" ? 80 : 150, w: 8, h: 70 };
}

export function StreetFocusBoard() {
  const [pick, setPick] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const [halves, setHalves] = useState(false);
  const choose = (i: number) => {
    setPick(i);
    setSeen((s) => (s.includes(i) ? s : [...s, i]));
  };
  const f = pick === null ? null : STREET_FOCUS[pick];
  return (
    <Figure title="Street focus: eight ways a road can hit" caption="Each arrow is a road running straight at the plot. Guess first, then tap it.">
      <div className="mb-2 flex justify-center">
        <Toggle label="Shade the exalted halves" checked={halves} onChange={setHalves} />
      </div>
      <svg viewBox="0 0 300 300" className="mx-auto block h-auto w-full" style={{ maxWidth: 340 }} role="img" aria-label="A plot with eight roads aimed at it, north at the top">
        <text x={150} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>N ↑</text>
        <text x={150} y={294} textAnchor="middle" fontSize={12} fill={C.muted}>S</text>
        <text x={14} y={154} textAnchor="middle" fontSize={12} fill={C.muted}>W</text>
        <text x={286} y={154} textAnchor="middle" fontSize={12} fill={C.muted}>E</text>
        <rect x={80} y={80} width={140} height={140} fill={PLOT_FILL} stroke={C.muted} strokeWidth={2} />
        <line x1={150} y1={80} x2={150} y2={220} stroke={C.muted} strokeDasharray="4 4" />
        <line x1={80} y1={150} x2={220} y2={150} stroke={C.muted} strokeDasharray="4 4" />
        {halves
          ? SIDES.map((s) => {
              const b = halfBar(s);
              return <rect key={s} x={b.x} y={b.y} width={b.w} height={b.h} fill={C.violet} />;
            })
          : null}
        {STREET_FOCUS.map((s, i) => {
          const a = arrow(s);
          const color = seen.includes(i) ? FOCUS_COLOR[s.verdict] : ROAD;
          // The shaft stops under the arrow head so that the tip stays sharp.
          const endX = a.x2 - Math.sign(a.x2 - a.x1) * 13;
          const endY = a.y2 - Math.sign(a.y2 - a.y1) * 13;
          return (
            <g key={s.name} onClick={() => choose(i)} style={{ cursor: "pointer" }} role="button" aria-label={`Road hitting the ${s.name.toLowerCase()}`}>
              <line x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke="transparent" strokeWidth={46} />
              {pick === i ? <line x1={a.x1} y1={a.y1} x2={endX} y2={endY} stroke={C.ink} strokeWidth={22} /> : null}
              <line x1={a.x1} y1={a.y1} x2={endX} y2={endY} stroke={color} strokeWidth={16} />
              <polygon points={head(a)} fill={color} />
            </g>
          );
        })}
      </svg>
      {f ? (
        <Verdict color={FOCUS_COLOR[f.verdict]} title={`${f.name} (${f.telugu}): ${FOCUS_WORD[f.verdict]}`}>
          {`${f.note} ${halves ? (f.verdict === "good" || f.verdict === "fair" ? "It lands on an exalted half." : "It misses the exalted half of that side.") : ""}`}
        </Verdict>
      ) : (
        <p className="mt-3 text-center text-xs text-zinc-500">Tap an arrow to read its verdict.</p>
      )}
      <p className="mt-2 text-center text-xs text-zinc-500">{`Tried ${seen.length} of ${STREET_FOCUS.length}`}</p>
    </Figure>
  );
}
