"use client";

import { useState } from "react";
import { useLang, useT, type T } from "@/components/i18n/lang";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { ZoneMap } from "@/components/vastu/zone-map";
import { mix } from "@/lib/i18n";
import { mulberry32, shuffle } from "@/lib/rng";
import { BUILD_ORDER, DIRECTION, FIT_COLOR, ZONE_GRID } from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";

const DIG = "#9a5b2e";
const BUILD = "#4f46e5";

/* ------------------------------------------------------------------ figure 1: the steps on a plot */

// The plot is a square from 40 to 280; each of its nine zones is 80 wide.
const PLOT = 40;
const CELL = 80;

function zoneXY(zone: Zone) {
  const r = ZONE_GRID.findIndex((row) => row.includes(zone));
  const c = ZONE_GRID[r].indexOf(zone);
  return { x: PLOT + c * CELL, y: PLOT + r * CELL };
}

function ZoneShade({ zone, color, opacity = 0.35 }: { zone: Zone; color: string; opacity?: number }) {
  const { x, y } = zoneXY(zone);
  return <rect x={x + 2} y={y + 2} width={CELL - 4} height={CELL - 4} rx={6} fill={color} opacity={opacity} />;
}

function Tag({ x, y, text, color = C.ink, size = 12 }: { x: number; y: number; text: string; color?: string; size?: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={700} fill={color} stroke="#ffffff" strokeWidth={3} paintOrder="stroke">
      {text}
    </text>
  );
}

/** A diagonal arrow across the plot, between the north-east and south-west corners. */
function Diagonal({ toSW, color, faint = false }: { toSW: boolean; color: string; faint?: boolean }) {
  const ne = { x: 254, y: 66 };
  const sw = { x: 66, y: 254 };
  const head = toSW ? "66,254 90,244 76,230" : "254,66 230,76 244,90";
  return (
    <g opacity={faint ? 0.25 : 1}>
      <line x1={toSW ? ne.x : sw.x} y1={toSW ? ne.y : sw.y} x2={toSW ? 80 : 240} y2={toSW ? 240 : 80} stroke={color} strokeWidth={6} strokeLinecap="round" />
      <polygon points={head} fill={color} />
    </g>
  );
}

function House({ fill }: { fill: string }) {
  return <rect x={60} y={120} width={150} height={140} fill={fill} stroke={C.ink} strokeWidth={2} />;
}

function scene(step: string, t: T) {
  switch (step) {
    case "Bhoomi puja":
      return (
        <>
          <ZoneShade zone="NE" color={FIT_COLOR.best} />
          <circle cx={240} cy={80} r={10} fill={C.orange} />
          <line x1={252} y1={80} x2={268} y2={80} stroke={C.ink} strokeWidth={2} />
          <polygon points="276,80 266,75 266,85" fill={C.ink} />
          <Tag x={240} y={106} text={t("puja, facing east")} />
        </>
      );
    case "Water first":
      return (
        <>
          <ZoneShade zone="NE" color={C.blue} opacity={0.4} />
          <ZoneShade zone="N" color={C.blue} opacity={0.18} />
          <ZoneShade zone="E" color={C.blue} opacity={0.18} />
          <circle cx={240} cy={80} r={14} fill={C.blue} stroke="#ffffff" strokeWidth={2} />
          <Tag x={240} y={112} text={t("first choice")} />
          <Tag x={160} y={84} text={t("or north")} />
          <Tag x={240} y={164} text={t("or east")} />
        </>
      );
    case "Compound wall":
      return (
        <>
          <path d="M40 40 L40 280 L280 280" fill="none" stroke={BUILD} strokeWidth={10} />
          <line x1={280} y1={280} x2={280} y2={40} stroke={C.muted} strokeWidth={5} />
          <line x1={40} y1={40} x2={280} y2={40} stroke={C.muted} strokeWidth={5} strokeDasharray="10 7" />
          <Tag x={160} y={268} text={t("south: first")} color={BUILD} />
          <Tag x={82} y={164} text={t("west: first")} color={BUILD} />
          <Tag x={160} y={60} text={t("north: finished last")} />
        </>
      );
    case "Digging":
      return (
        <>
          <Diagonal toSW color={DIG} />
          <Tag x={240} y={106} text={t("start here")} color={DIG} />
          <Tag x={80} y={220} text={t("finish")} color={DIG} />
        </>
      );
    case "Foundation":
      return (
        <>
          <Diagonal toSW={false} color={BUILD} />
          <Tag x={80} y={220} text={t("start here")} color={BUILD} />
          <Tag x={240} y={106} text={t("finish")} color={BUILD} />
        </>
      );
    case "Walls and slab":
      return (
        <>
          <House fill="#e0e7ff" />
          <Diagonal toSW={false} color={BUILD} />
          <Tag x={80} y={220} text={t("walls first")} color={BUILD} />
          <Tag x={240} y={106} text={t("walls last")} color={BUILD} />
        </>
      );
    case "Materials":
      return (
        <>
          <ZoneShade zone="SW" color={FIT_COLOR.good} opacity={0.55} />
          <ZoneShade zone="S" color={FIT_COLOR.good} opacity={0.4} />
          <ZoneShade zone="W" color={FIT_COLOR.good} opacity={0.4} />
          <ZoneShade zone="NE" color={FIT_COLOR.never} opacity={0.4} />
          <Tag x={80} y={244} text={t("stack")} />
          <Tag x={160} y={244} text={t("or here")} />
          <Tag x={80} y={164} text={t("or here")} />
          <Tag x={240} y={84} text={t("never here")} />
        </>
      );
    case "Upper floors":
      return (
        <>
          <House fill="#ffffff" />
          <rect x={60} y={190} width={75} height={70} fill="#a5b4fc" stroke={C.ink} strokeWidth={2} />
          <Tag x={98} y={230} text={t("build up")} />
          <Tag x={135} y={152} text={t("open terrace: north")} />
          <Tag x={172} y={230} text={t("east")} />
        </>
      );
    case "Griha pravesha":
      return (
        <>
          <House fill="#fde68a" />
          <polygon points="60,120 135,82 210,120" fill="#f59e0b" stroke={C.ink} strokeWidth={2} />
          <Tag x={135} y={195} text={t("house complete")} />
        </>
      );
    default:
      return null;
  }
}

export function BuildStepper() {
  const t = useT();
  const st = useStepper(BUILD_ORDER.length, { interval: 2600 });
  const cur = BUILD_ORDER[Math.max(0, st.i)];
  return (
    <Figure
      title={t("Nine entries, one plot")}
      tag={t("Step through")}
      caption={t("The drawing shows the place each rule names. The house outline is only an example.")}
      controls={<StepControls stepper={st} />}
    >
      <svg viewBox="0 0 320 320" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={t("Plot with north at the top: {step}", { step: t(cur.step) })}>
        <text x={160} y={24} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <text x={160} y={306} textAnchor="middle" fontSize={12} fill={C.muted}>{t("S")}</text>
        <text x={20} y={164} textAnchor="middle" fontSize={12} fill={C.muted}>{t("W")}</text>
        <text x={300} y={164} textAnchor="middle" fontSize={12} fill={C.muted}>{t("E")}</text>
        <rect x={PLOT} y={PLOT} width={240} height={240} fill="#f8f5ee" stroke={C.muted} strokeWidth={1.5} />
        <path d="M120 40 V280 M200 40 V280 M40 120 H280 M40 200 H280" stroke="#d6d3d1" strokeDasharray="4 4" fill="none" />
        {scene(cur.step, t)}
      </svg>
      <Narration>
        <strong>
          {st.i + 1}. {t(cur.step)}.
        </strong>{" "}
        {t(cur.rule)}
        {cur.note ? <span className="mt-1 block text-sm text-zinc-600">{t(cur.note)}</span> : null}
        {cur.step === "Materials" ? (
          <span className="mt-1 block text-sm text-zinc-600">{t("This is a rule of place that holds all through the work, not a job that waits for the walls.")}</span>
        ) : null}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ figure 2: dig against build */

const N = 6;
// Squares ordered from the north-east corner (row 0, last column) to the south-west corner.
const FROM_NE = Array.from({ length: N * N }, (_, i) => ({ r: Math.floor(i / N), c: i % N })).sort(
  (a, b) => a.r + (N - 1 - a.c) - (b.r + (N - 1 - b.c)) || a.r - b.r,
);
const FROM_SW = FROM_NE.slice().reverse();
const key = (r: number, c: number) => r * N + c;

/** Share of the 2 × 2 corner block that is done. */
function cornerShare(done: Set<number>, corner: "NE" | "SW") {
  const rows = corner === "NE" ? [0, 1] : [N - 2, N - 1];
  const cols = corner === "NE" ? [N - 2, N - 1] : [0, 1];
  let k = 0;
  for (const r of rows) for (const c of cols) if (done.has(key(r, c))) k += 1;
  return k * 25;
}

export function DigBuild() {
  const t = useT();
  const [mode, setMode] = useState<"dig" | "build">("dig");
  const [progress, setProgress] = useState(30);
  const digging = mode === "dig";
  const color = digging ? DIG : BUILD;
  const count = Math.round((N * N * progress) / 100);
  const done = new Set((digging ? FROM_NE : FROM_SW).slice(0, count).map((p) => key(p.r, p.c)));
  const ne = cornerShare(done, "NE");
  const sw = cornerShare(done, "SW");

  const verdict =
    count === 0
      ? t("Nothing has started yet. Move the slider.")
      : count === N * N
        ? digging
          ? t("All digging is finished. It ended at the south-west.")
          : t("All building is finished. The north-east rose last.")
        : digging
          ? ne > sw
            ? t("✓ The north-east has been lowered first. The south-west is dug later.")
            : t("✓ The digging is moving towards the south-west. The north-east was lowered first.")
          : ne < sw
            ? t("✓ The south-west is rising first. The north-east is still the lower, lighter corner.")
            : t("✓ The building work is moving towards the north-east, which rises last.");

  return (
    <Figure
      title={t("Two directions that cross")}
      tag={t("Slide and switch")}
      caption={t("A toy plot of 36 squares. Real work does not move in neat squares; only the direction matters here.")}
      controls={
        <div className="space-y-3">
          <Segmented
            options={[
              { value: "dig", label: t("Digging") },
              { value: "build", label: t("Building") },
            ]}
            value={mode}
            onChange={setMode}
          />
          <Slider label={t("Progress")} value={progress} onChange={setProgress} min={0} max={100} step={1} format={(v) => `${v}%`} />
        </div>
      }
    >
      <svg viewBox="0 0 320 320" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={digging ? t("North-up plot, digging {n}% done", { n: progress }) : t("North-up plot, building {n}% done", { n: progress })}>
        <text x={160} y={24} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <text x={160} y={306} textAnchor="middle" fontSize={12} fill={C.muted}>{t("S")}</text>
        <text x={20} y={164} textAnchor="middle" fontSize={12} fill={C.muted}>{t("W")}</text>
        <text x={300} y={164} textAnchor="middle" fontSize={12} fill={C.muted}>{t("E")}</text>
        {Array.from({ length: N }, (_, r) =>
          Array.from({ length: N }, (_, c) => (
            <rect key={key(r, c)} x={40 + c * 40 + 1} y={40 + r * 40 + 1} width={38} height={38} rx={4} fill={done.has(key(r, c)) ? color : "#eef1f4"} />
          )),
        )}
        <Diagonal toSW color={DIG} faint={!digging} />
        <Diagonal toSW={false} color={BUILD} faint={digging} />
        <Tag x={256} y={56} text={t("NE")} />
        <Tag x={64} y={272} text={t("SW")} />
      </svg>
      <Readouts cols={2}>
        <Readout label={digging ? t("North-east corner dug") : t("North-east corner raised")} value={`${ne}%`} color={color} sub={digging ? t("digging starts here") : t("building ends here")} />
        <Readout label={digging ? t("South-west corner dug") : t("South-west corner raised")} value={`${sw}%`} color={color} sub={digging ? t("digging ends here") : t("building starts here")} />
      </Readouts>
      <Narration>{verdict}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ figure 3: put the steps in order */

// "Materials" is a rule about place that holds all through the work, so it has no position in time.
const TIMED = BUILD_ORDER.filter((s) => s.step !== "Materials");
const SHUFFLED = shuffle(mulberry32(1234), TIMED);

export function OrderGame() {
  const t = useT();
  const [placed, setPlaced] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const finished = placed === TIMED.length;
  const picked = TIMED.find((s) => s.step === wrong);

  function tap(step: string) {
    if (step === TIMED[placed].step) {
      setPlaced(placed + 1);
      setWrong(null);
    } else {
      setWrong(step);
      setMisses(misses + 1);
    }
  }

  function restart() {
    setPlaced(0);
    setWrong(null);
    setMisses(0);
  }

  return (
    <Figure
      title={t("Put the steps in order")}
      tag={t("Tap")}
      caption={t("Materials is left out: where to stack them is a rule for the whole period of work, not one moment.")}
      controls={
        <Button variant="secondary" size="sm" onClick={restart}>
          {t("Start again")}
        </Button>
      }
    >
      <ol className="space-y-1.5">
        {TIMED.slice(0, placed).map((s, i) => (
          <li key={s.step} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900">
            {i + 1}. {t(s.step)}
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        {SHUFFLED.filter((s) => TIMED.indexOf(s) >= placed).map((s) => (
          <button
            key={s.step}
            type="button"
            onClick={() => tap(s.step)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800 hover:border-indigo-400"
          >
            {t(s.step)}
          </button>
        ))}
      </div>
      <Narration>
        {finished ? (
          <span>
            {misses === 1
              ? t("✓ All {n} in order, with 1 wrong tap.", { n: TIMED.length })
              : t("✓ All {n} in order, with {misses} wrong taps.", { n: TIMED.length, misses })}
          </span>
        ) : picked ? (
          <span>
            {mix(t("✗ Not yet. {step} comes later. Its rule: {rule} Look for what must happen before that."), {
              step: <strong key="step">{t(picked.step)}</strong>,
              rule: t(picked.rule),
            })}
          </span>
        ) : placed === 0 ? (
          <span>{t("Tap the step that comes first.")}</span>
        ) : (
          <span>
            {mix(t("✓ Right. {step}: {rule}"), {
              step: <strong key="step">{t(TIMED[placed - 1].step)}</strong>,
              rule: t(TIMED[placed - 1].rule),
            })}
          </span>
        )}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ figure 4: the materials yard */

const MATERIALS = BUILD_ORDER.find((s) => s.step === "Materials");
const YARD: Zone[] = ["SW", "S", "W"];

const yardColor = (z: Zone) => (YARD.includes(z) ? FIT_COLOR.good : z === "NE" ? FIT_COLOR.never : FIT_COLOR.ok);
const yardMark = (z: Zone) => (YARD.includes(z) ? "✓ stack" : z === "NE" ? "✗ never" : "not named");

export function MaterialsYard() {
  const t = useT();
  const te = useLang() === "te";
  const [zone, setZone] = useState<Zone | null>(null);
  const [tried, setTried] = useState<Zone[]>([]);

  function pick(z: Zone) {
    setZone(z);
    setTried((prev) => (prev.includes(z) ? prev : [...prev, z]));
  }

  const fill: Partial<Record<Zone, string>> = {};
  const text: Partial<Record<Zone, string>> = {};
  for (const z of tried) {
    fill[z] = yardColor(z);
    text[z] = t(yardMark(z));
  }
  const found = tried.filter((z) => YARD.includes(z)).length;

  return (
    <Figure title={t("Where do the bricks and sand go?")} tag={t("Tap a zone")} caption={t("Green: named by the rule. Amber: the rule does not name it. Red: the rule says never.")}>
      <ZoneMap fill={fill} text={text} value={zone} onPick={pick} ariaLabel={t("Plot in nine zones, north at the top. Tap a zone to stack materials there.")} />
      <Narration>
        {zone === null ? (
          <span>{t("A lorry of bricks and sand has arrived. Tap the part of the plot where you would unload it.")}</span>
        ) : (
          <span>
            <strong>{t(DIRECTION[zone].name)}</strong>
            {te ? null : <> ({DIRECTION[zone].telugu})</>}:{" "}
            {YARD.includes(zone)
              ? `${zone === "SW" ? t("good. A storage shed also goes here.") : t("good.")} `
              : zone === "NE"
                ? `${t("no. This corner should stay the lower, lighter one.")} `
                : `${t("the rule does not name this zone. Use the south-west, south or west instead.")} `}
            {MATERIALS ? t("The rule: {rule}", { rule: t(MATERIALS.rule) }) : ""}
          </span>
        )}
      </Narration>
      <p className="mt-2 text-center text-xs text-zinc-500">
        {t("Good places found: {found} of {all}", { found, all: YARD.length })}
      </p>
    </Figure>
  );
}
