"use client";

import { useState } from "react";
import { useLang, useT, type T } from "@/components/i18n/lang";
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
  const t = useT();
  const te = useLang() === "te";
  const [state, setState] = useState<Record<Corner, CornerState>>({ NW: "plain", NE: "plain", SE: "plain", SW: "plain" });
  const corners: Corner[] = ["NW", "NE", "SE", "SW"];
  const points = corners.flatMap((c) => cornerPoints(c, state[c])).map((p) => p.join(",")).join(" ");
  const cuts = corners.filter((c) => state[c] === "cut");
  const badBulges = corners.filter((c) => c !== "NE" && state[c] === "bulge");
  const names = (list: Corner[]) => list.map((c) => t(CORNER_NAME[c]).toLowerCase()).join(", ");
  const tap = (c: Corner) => setState((s) => ({ ...s, [c]: NEXT[s[c]] }));

  let color = FIT_COLOR.best;
  let title = t("All four corners are whole");
  let text = t("A plain square or rectangle. This is what you look for.");
  if (state.NE === "cut") {
    color = FIT_COLOR.never;
    title = t("Cut north-east: the worst case");
    text = t("A missing corner is bad, and a missing north-east is the worst of all.");
  } else if (cuts.length > 0 || badBulges.length > 0) {
    color = FIT_COLOR.avoid;
    title = t("Guides say avoid");
    text = [
      cuts.length > 0 ? t("Cut corner: {list}.", { list: names(cuts) }) : "",
      badBulges.length > 0 ? t("Bulge outside the north-east: {list}.", { list: names(badBulges) }) : "",
    ].join(" ").trim();
  } else if (state.NE === "bulge") {
    color = FIT_COLOR.good;
    title = t("North-east bulge: good");
    text = t("This is the one extension that guides welcome.");
  }

  return (
    <>
      <svg viewBox="0 0 300 260" className="mx-auto block h-auto w-full" style={{ maxWidth: 340 }} role="img" aria-label={t("A plot seen from above, north at the top, with corners you can change")}>
        <text x={150} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <polygon points={points} fill={PLOT_FILL} stroke={color} strokeWidth={3} />
        {corners.map((c) => {
          const { x, y, sx, sy } = CORNER_AT[c];
          const cx = x - sx * 20;
          const cy = y - sy * 20;
          return (
            <g key={c} onClick={() => tap(c)} style={{ cursor: "pointer" }} role="button" aria-label={t("{corner} corner: {state}. Tap to change.", { corner: t(CORNER_NAME[c]), state: t(STATE_LABEL[state[c]]) })}>
              <rect x={cx - (te ? 28 : 22)} y={cy - 22} width={te ? 56 : 44} height={44} rx={8} fill="transparent" stroke={C.muted} strokeDasharray="4 3" />
              <text x={cx} y={cy - 2} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{te ? t(CORNER_NAME[c]) : c}</text>
              <text x={cx} y={cy + 13} textAnchor="middle" fontSize={te ? 12 : 10} fill={C.muted}>{t(STATE_LABEL[state[c]])}</text>
            </g>
          );
        })}
      </svg>
      <p className="text-center text-xs text-zinc-500">{t("Tap a corner: whole → cut → bulges → whole.")}</p>
      <Verdict color={color} title={title}>{text}</Verdict>
    </>
  );
}

function SideTester() {
  const t = useT();
  const te = useLang() === "te";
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
      title = t("Square: the best shape");
      text = t("Guides put the square first.");
    } else if (ratio <= 1.5) {
      color = FIT_COLOR.good;
      title = t("Rectangle: good");
      text = t("The long side is at most 1.5 times the short side, so it passes even the strictest limit we found.");
    } else if (ratio <= 2) {
      color = FIT_COLOR.ok;
      title = t("Long rectangle: most guides accept it");
      text = t("It is within 1 : 2, but beyond the 1 : 1.5 limit that one guide gives.");
    } else {
      color = FIT_COLOR.avoid;
      title = t("Too long");
      text = t("The long side is more than twice the short side. This is past the 1 : 2 limit.");
    }
  } else {
    const gomukhi = front < back;
    const fits = gomukhi === (use === "home");
    color = fits ? FIT_COLOR.good : FIT_COLOR.avoid;
    title = gomukhi ? t("Gomukhi (cow-faced): narrow at the road, wide at the back") : t("Shermukhi (lion-faced): wide at the road, narrow at the back");
    text = fits
      ? t(use === "home" ? "Guides say this shape suits a home." : "Guides say this shape suits a shop.")
      : t(gomukhi ? "Guides name this shape for a home, not for a shop." : "Guides name this shape for a shop, not for a home.");
  }

  return (
    <>
      <div className="mb-3 flex justify-center">
        <Segmented label={t("I want to build a")} options={[{ value: "home", label: t("Home") }, { value: "shop", label: t("Shop") }]} value={use} onChange={setUse} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label={t("Width at the road")} value={front} onChange={setFront} min={15} max={60} step={1} format={ftIn} />
        <Slider label={t("Width at the back")} value={back} onChange={setBack} min={15} max={60} step={1} format={ftIn} />
        <Slider label={t("Depth")} value={depth} onChange={setDepth} min={15} max={80} step={1} format={ftIn} />
      </div>
      <svg viewBox="0 0 300 250" className="mx-auto mt-3 block h-auto w-full" style={{ maxWidth: 340 }} role="img" aria-label={t("The plot seen from above with the road on the north side")}>
        <text x={150} y={15} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <rect x={20} y={23} width={260} height={22} rx={4} fill={ROAD} />
        <text x={150} y={38} textAnchor="middle" fontSize={11} fontWeight={600} fill="#ffffff">{t("road")}</text>
        <polygon points={`${fl},${top} ${fr},${top} ${br},${bottom} ${bl},${bottom}`} fill={PLOT_FILL} stroke={color} strokeWidth={3} />
      </svg>
      <Readouts cols={3}>
        <Readout label={t("Area")} value={t("{n} sq ft", { n: Math.round(area) })} />
        <Readout label={t("In square yards")} value={t("{n} sq yd", { n: Math.round(area / SQFT_PER_SQYD) })} sub={te ? "వాడుకలో “గజాలు”" : "గజాలు"} />
        <Readout label={t("Long side ÷ short side")} value={front === back ? `1 : ${r2(ratio)}` : t("not a rectangle")} />
      </Readouts>
      <Verdict color={color} title={title}>{text}</Verdict>
    </>
  );
}

export function ShapeTester() {
  const t = useT();
  const [mode, setMode] = useState<"sides" | "corners">("sides");
  return (
    <Figure title={t("Test a plot's shape")} caption={t("The drawing with sliders puts the road on the north side. All sizes are only examples.")}>
      <div className="mb-4 flex justify-center">
        <Segmented options={[{ value: "sides", label: t("Sides") }, { value: "corners", label: t("Corners") }]} value={mode} onChange={setMode} />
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
  const t = useT();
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
    <Figure title={t("The two soil tests of the old text")} caption={t("Choose a test and a result, then step through it. These are traditional tests, not an engineer's soil report.")}>
      <div className="flex flex-col items-center gap-3">
        <Segmented
          options={[{ value: "earth", label: t("Refill test") }, { value: "water", label: t("Water test") }]}
          value={test}
          onChange={(v) => {
            setTest(v);
            st.reset();
          }}
        />
        {test === "earth" ? (
          <Segmented label={t("Suppose that")} options={[{ value: "over", label: t("Earth is left") }, { value: "exact", label: t("Just enough") }, { value: "short", label: t("Too little") }]} value={earth} onChange={setEarth} size="sm" />
        ) : (
          <Segmented label={t("Suppose that")} options={[{ value: "stays", label: t("Water stands") }, { value: "gone", label: t("Water is gone") }]} value={water} onChange={setWater} size="sm" />
        )}
      </div>
      <svg viewBox="0 0 300 200" className="mx-auto mt-3 block h-auto w-full" style={{ maxWidth: 340 }} role="img" aria-label={t("Side view of the soil pit. {step}", { step: t(SOIL_STEPS[test][st.i]) })}>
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
        <text x={68} y={134} textAnchor="end" fontSize={11} fill={C.ink}>{t("1 cubit")}</text>
      </svg>
      <StepControls stepper={st} />
      <Narration>{t(SOIL_STEPS[test][st.i])}</Narration>
      {done ? (
        <Verdict color={result.color} title={t(result.title)}>{t(result.text)}</Verdict>
      ) : (
        <p className="mt-3 text-center text-xs text-zinc-500">{t("A cubit (hasta) is taken by most guides as {length}. Step to the end to read the result.", { length: ftIn(HASTA_IN / 12) })}</p>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ roads on the sides */

const SIDES: Side[] = ["N", "E", "S", "W"];

function roadVerdict(on: Side[], t: T, te: boolean): { color: string; title: string; text: string } {
  if (on.length === 0) return { color: C.muted, title: t("No road yet"), text: t("Switch on at least one road.") };
  if (on.length === 4) return { color: FIT_COLOR.best, title: t("Roads on all four sides: the best"), text: t("Guides rate this above every other case.") };
  if (on.length === 3)
    return { color: C.muted, title: t("Three roads"), text: t("Our sources give no separate grade for three roads. Check each road for a street focus.") };
  if (on.length === 1) {
    const s = on[0];
    const { rank, note } = FACING_RANK[s];
    const color = rank === 1 ? FIT_COLOR.best : rank === 3 ? FIT_COLOR.ok : FIT_COLOR.avoid;
    const place = rank === 1 ? "first choice" : rank === 3 ? "next after north and east" : "last choice";
    const title = te ? t("{side} facing: {place}", { side: t(FACING_NAME[s]), place: t(place) }) : `${FACING_NAME[s]} facing (${FACING_TELUGU[s]}): ${place}`;
    return { color, title, text: t(note) };
  }
  const has = (a: Side, b: Side) => on.includes(a) && on.includes(b);
  if (has("N", "E")) return { color: FIT_COLOR.best, title: t("North + east: the best corner"), text: t("The two preferred sides together.") };
  if (has("S", "W")) return { color: FIT_COLOR.avoid, title: t("South + west: the least liked corner"), text: t("Both roads are on the sides the tradition wants closed and heavy.") };
  if (has("N", "W")) return { color: FIT_COLOR.ok, title: t("North + west: sources disagree"), text: t("One grades this corner high. Another calls it only average.") };
  return { color: FIT_COLOR.ok, title: t("Sources disagree on this pair"), text: t("They agree on north + east as best and south + west as least liked. The other pairs have no agreed grade.") };
}

export function RoadSides() {
  const t = useT();
  const te = useLang() === "te";
  const [roads, setRoads] = useState<Record<Side, boolean>>({ N: false, E: true, S: false, W: false });
  const on = SIDES.filter((s) => roads[s]);
  const v = roadVerdict(on, t, te);
  const boxes: Record<Side, { x: number; y: number; w: number; h: number }> = {
    N: { x: 62, y: 30, w: 176, h: 28 },
    S: { x: 62, y: 212, w: 176, h: 28 },
    W: { x: 30, y: 62, w: 28, h: 146 },
    E: { x: 242, y: 62, w: 28, h: 146 },
  };
  return (
    <Figure title={t("Which sides have a road?")} caption={t("Switch roads on and off, or tap a strip in the drawing.")}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SIDES.map((s) => (
          <Toggle key={s} label={t("{side} road", { side: t(FACING_NAME[s]) })} checked={roads[s]} onChange={(c) => setRoads((r) => ({ ...r, [s]: c }))} />
        ))}
      </div>
      <svg viewBox="0 0 300 260" className="mx-auto mt-3 block h-auto w-full" style={{ maxWidth: 320 }} role="img" aria-label={t("A plot with a possible road on each side, north at the top")}>
        <text x={150} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <rect x={62} y={62} width={176} height={146} fill={PLOT_FILL} stroke={v.color} strokeWidth={3} />
        <text x={150} y={140} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.ink}>{t("plot")}</text>
        {SIDES.map((s) => {
          const b = boxes[s];
          return (
            <g key={s} onClick={() => setRoads((r) => ({ ...r, [s]: !r[s] }))} style={{ cursor: "pointer" }} role="button" aria-label={t(roads[s] ? "{side} road on" : "{side} road off", { side: t(FACING_NAME[s]) })}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={5} fill={roads[s] ? ROAD : "#ffffff"} stroke={ROAD} strokeDasharray={roads[s] ? undefined : "4 3"} />
              <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={roads[s] ? "#ffffff" : C.muted}>{t(s)}</text>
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
  const t = useT();
  const te = useLang() === "te";
  const [pick, setPick] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const [halves, setHalves] = useState(false);
  const choose = (i: number) => {
    setPick(i);
    setSeen((s) => (s.includes(i) ? s : [...s, i]));
  };
  const f = pick === null ? null : STREET_FOCUS[pick];
  return (
    <Figure title={t("Street focus: eight ways a road can hit")} caption={t("Each arrow is a road running straight at the plot. Guess first, then tap it.")}>
      <div className="mb-2 flex justify-center">
        <Toggle label={t("Shade the exalted halves")} checked={halves} onChange={setHalves} />
      </div>
      <svg viewBox="0 0 300 300" className="mx-auto block h-auto w-full" style={{ maxWidth: 340 }} role="img" aria-label={t("A plot with eight roads aimed at it, north at the top")}>
        <text x={150} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <text x={150} y={294} textAnchor="middle" fontSize={12} fill={C.muted}>{t("S")}</text>
        <text x={14} y={154} textAnchor="middle" fontSize={12} fill={C.muted}>{t("W")}</text>
        <text x={286} y={154} textAnchor="middle" fontSize={12} fill={C.muted}>{t("E")}</text>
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
            <g key={s.name} onClick={() => choose(i)} style={{ cursor: "pointer" }} role="button" aria-label={t("Road hitting the {name}", { name: t(s.name).toLowerCase() })}>
              <line x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke="transparent" strokeWidth={46} />
              {pick === i ? <line x1={a.x1} y1={a.y1} x2={endX} y2={endY} stroke={C.ink} strokeWidth={22} /> : null}
              <line x1={a.x1} y1={a.y1} x2={endX} y2={endY} stroke={color} strokeWidth={16} />
              <polygon points={head(a)} fill={color} />
            </g>
          );
        })}
      </svg>
      {f ? (
        <Verdict color={FOCUS_COLOR[f.verdict]} title={te ? `${t(f.name)}: ${t(FOCUS_WORD[f.verdict])}` : `${f.name} (${f.telugu}): ${FOCUS_WORD[f.verdict]}`}>
          {`${t(f.note)} ${halves ? (f.verdict === "good" || f.verdict === "fair" ? t("It lands on an exalted half.") : t("It misses the exalted half of that side.")) : ""}`}
        </Verdict>
      ) : (
        <p className="mt-3 text-center text-xs text-zinc-500">{t("Tap an arrow to read its verdict.")}</p>
      )}
      <p className="mt-2 text-center text-xs text-zinc-500">{t("Tried {n} of {all}", { n: seen.length, all: STREET_FOCUS.length })}</p>
    </Figure>
  );
}
