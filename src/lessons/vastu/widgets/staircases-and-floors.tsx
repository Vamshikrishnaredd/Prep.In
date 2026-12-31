"use client";

import { useState } from "react";
import { useLang, useT } from "@/components/i18n/lang";
import { ZoneMap } from "@/components/vastu/zone-map";
import { C } from "@/components/viz/colors";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { FACING_NAME, FACING_TELUGU, FIT_COLOR, OUTSIDE_STAIR, STAIRS, STEP_IN, ftIn, stairSteps, type Fit } from "@/lib/vastu/rules";
import type { Side, Zone } from "@/lib/vastu/types";

const SIDE_OPTIONS: { value: Side; label: string }[] = [
  { value: "N", label: "North" },
  { value: "E", label: "East" },
  { value: "S", label: "South" },
  { value: "W", label: "West" },
];

function Verdict({ fit, children }: { fit: Fit; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 bg-zinc-50 px-3 py-2 text-sm text-zinc-800" style={{ borderColor: FIT_COLOR[fit] }} aria-live="polite">
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ step calculator */

const MAX_RISER_IN = STAIRS.code.maxRiserMm / 25.4;

export function StepCalculator() {
  const t = useT();
  const [height, setHeight] = useState(10.5);
  const [count, setCount] = useState(21);
  const riser = (height * 12) / count;
  const pick = stairSteps(height);
  const flights = Math.ceil(count / STAIRS.code.maxRisersPerFlight);
  const checks = [
    { name: "Odd number", ok: count % 2 === 1, why: count % 2 === 1 ? t("{count} is odd.", { count }) : t("{count} is even.", { count }) },
    { name: "Does not end in zero", ok: count % 10 !== 0, why: t("{count} ends in {digit}.", { count, digit: count % 10 }) },
    { name: "Remainder 2 on dividing by 3 (one tradition)", ok: count % 3 === 2, why: t("{count} ÷ 3 leaves {left}.", { count, left: count % 3 }) },
  ];
  const inCode = riser <= MAX_RISER_IN;
  return (
    <Figure
      title={t("Count the steps of one floor")}
      caption={t("A riser is the height of one step. Every step of one floor is taken as equally high.")}
      controls={
        <>
          <Slider label={t("Floor-to-floor height")} value={height} onChange={setHeight} min={8} max={12} step={0.25} format={(v) => ftIn(v)} />
          <Slider label={t("Number of risers (steps)")} value={count} onChange={setCount} min={9} max={29} step={1} />
        </>
      }
    >
      <Readouts cols={3}>
        <Readout label={t("Each riser")} value={t("{n} in", { n: riser.toFixed(2) })} sub={t("limit {n} in", { n: MAX_RISER_IN.toFixed(2) })} />
        <Readout label={t("Building code")} value={t(inCode ? "Within limit" : "Too high")} color={inCode ? FIT_COLOR.best : FIT_COLOR.never} sub={t("riser height only")} />
        <Readout label={t("Flights needed")} value={flights} sub={t("at most {n} risers each", { n: STAIRS.code.maxRisersPerFlight })} />
      </Readouts>
      <ul className="mt-3 space-y-2">
        {checks.map((c) => (
          <li key={c.name} className="flex items-start gap-2 text-sm">
            <span className="mt-0.5 shrink-0 rounded px-2 py-0.5 text-xs font-bold text-white" style={{ backgroundColor: c.ok ? FIT_COLOR.best : FIT_COLOR.never }}>
              {t(c.ok ? "Pass" : "Fail")}
            </span>
            <span>
              <strong>{t(c.name)}.</strong> {c.why}
            </span>
          </li>
        ))}
      </ul>
      <Narration>
        {t("For a {height} floor, the pick is {n} steps of {riser} in each. It is the odd count whose step comes nearest to {step} in, the step height this site works to.", {
          height: ftIn(height),
          n: pick.risers,
          riser: pick.riserIn.toFixed(2),
          step: STEP_IN,
        })}{" "}
        {pick.strict
          ? t("It also leaves 2 when divided by 3, so the stricter tradition accepts it too.")
          : t("Divided by 3 it leaves {left}, so the tradition that wants a remainder of 2 does not accept it.", { left: pick.risers % 3 })}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ climb and turn */

const OPPOSITE: Record<Side, Side> = { N: "S", S: "N", E: "W", W: "E" };
const RIGHT_OF: Record<Side, Side> = { N: "E", E: "S", S: "W", W: "N" };

/** Turns a point drawn for a north-bound climb so that the climb heads `heading`. */
function rot(heading: Side, x: number, y: number): [number, number] {
  if (heading === "E") return [-y, x];
  if (heading === "S") return [-x, -y];
  if (heading === "W") return [y, -x];
  return [x, y];
}

export function ClimbAndTurn() {
  const t = useT();
  const te = useLang() === "te";
  const [start, setStart] = useState<Side>("S");
  const [turn, setTurn] = useState<"left" | "right">("left");
  const heading = OPPOSITE[start];
  const second = turn === "right" ? RIGHT_OF[heading] : OPPOSITE[RIGHT_OF[heading]];
  const climbOk = heading === "S" || heading === "W";
  const turnOk = turn === "right";
  const fit: Fit = climbOk && turnOk ? "best" : climbOk || turnOk ? "ok" : "avoid";

  // Drawn as if the first flight climbs north, then rotated: a right turn puts the second flight on the right.
  const s = turn === "right" ? 1 : -1;
  const at = (x: number, y: number) => rot(heading, x, y);
  const pts = (list: [number, number][]) => list.map(([x, y]) => at(x, y).join(",")).join(" ");
  const box = (x0: number, y0: number, x1: number, y1: number) =>
    pts([
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]);
  const treads = [-13, 1, 15, 29, 43, 57];
  const path = pts([
    [-30 * s, 66],
    [-30 * s, -52],
    [30 * s, -52],
    [30 * s, 46],
  ]);
  const head = pts([
    [30 * s, 64],
    [30 * s - 9, 45],
    [30 * s + 9, 45],
  ]);
  const [sx, sy] = at(-30 * s, 80);
  const [ex, ey] = at(30 * s, 80);

  return (
    <Figure
      title={t("Climb and turn, seen from above")}
      caption={t("A two-flight staircase with one landing. The arrow is your path going up. North is at the top.")}
      controls={
        <>
          <Segmented label={t("You start at this end")} value={start} onChange={setStart} options={SIDE_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))} />
          <Segmented
            label={t("At the landing you turn")}
            value={turn}
            onChange={setTurn}
            options={[
              { value: "left", label: t("Left") },
              { value: "right", label: t("Right") },
            ]}
          />
        </>
      }
    >
      <svg viewBox="-130 -130 260 260" className="mx-auto block h-auto w-full max-w-xs" role="img" aria-label={t("Staircase that climbs {dir} and turns {turn}", { dir: t(FACING_NAME[heading]), turn: t(turn) })}>
        <text x={0} y={-114} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <text x={0} y={125} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.muted}>{t("S")}</text>
        <text x={-118} y={4} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.muted}>{t("W")}</text>
        <text x={118} y={4} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.muted}>{t("E")}</text>
        <polygon points={box(-60, -80, 60, -27)} fill="#e4e8ee" stroke={C.muted} />
        <polygon points={box(-60, -27, -3, 72)} fill="#f6f7f9" stroke={C.muted} />
        <polygon points={box(3, -27, 60, 72)} fill="#f6f7f9" stroke={C.muted} />
        {treads.map((y) => (
          <g key={y} stroke={C.faint}>
            <polyline points={pts([[-60, y], [-3, y]])} />
            <polyline points={pts([[3, y], [60, y]])} />
          </g>
        ))}
        <polyline points={path} fill="none" stroke={FIT_COLOR[fit]} strokeWidth={5} strokeLinejoin="round" />
        <polygon points={head} fill={FIT_COLOR[fit]} />
        <text x={sx} y={sy + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>{t("Start")}</text>
        <text x={ex} y={ey + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>{t("Up")}</text>
      </svg>
      <Verdict fit={fit}>
        <strong>{t(climbOk && turnOk ? "Follows both rules." : climbOk || turnOk ? "Follows one rule of two." : "Follows neither rule.")}</strong>{" "}
        {te ? (
          <>
            {t("The first flight climbs towards the {dir} ({note}).", { dir: t(FACING_NAME[heading]), note: t(climbOk ? "good" : "the guides want south or west") })}{" "}
            {t("You turn {turn}, which is {kind}.", { turn: t(turn), kind: t(turnOk ? "clockwise (good)" : "anticlockwise (the guides want clockwise)") })}{" "}
            {t("After the first turn you walk {dir}.", { dir: t(FACING_NAME[second]) })}
          </>
        ) : (
          <>
            The first flight climbs towards the {FACING_NAME[heading].toLowerCase()} ({climbOk ? "good" : "the guides want south or west"}). You turn{" "}
            {turn}, which is {turnOk ? "clockwise (good)" : "anticlockwise (the guides want clockwise)"}. After the first turn you walk{" "}
            {FACING_NAME[second].toLowerCase()}.
          </>
        )}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ outside staircase */

/** The corners one guide names for every house, whatever the facing. */
const ONE_GUIDE: Zone[] = ["SE", "NW"];
const CORNERS: Zone[] = ["NE", "SE", "SW", "NW"];

export function OutsideStair() {
  const t = useT();
  const [facing, setFacing] = useState<Side>("N");
  const [picked, setPicked] = useState<Zone | null>(null);
  const rule = OUTSIDE_STAIR[facing];
  const main: Zone[] = rule.second ? [rule.corner, rule.second] : [rule.corner];

  const colorOf = (z: Zone): string | undefined => {
    if (z === "NE") return FIT_COLOR.never;
    if (main.includes(z)) return FIT_COLOR.best;
    if (ONE_GUIDE.includes(z)) return FIT_COLOR.ok;
    return undefined;
  };
  const fill: Partial<Record<Zone, string>> = {};
  if (picked) for (const z of CORNERS) fill[z] = colorOf(z);

  let fit: Fit = "ok";
  let message = t("Tap a corner: north-east, south-east, south-west or north-west.");
  if (picked && !CORNERS.includes(picked)) message = t("That is not a corner. These rules name corners, so tap one of the four.");
  else if (picked === "NE") {
    fit = "never";
    message = t("Never the north-east.");
  } else if (picked && main.includes(picked)) {
    fit = "best";
    message = t("Yes. Three guides agree for a {side}-facing house.", { side: t(FACING_NAME[facing]).toLowerCase() });
    if (ONE_GUIDE.includes(picked)) message += " " + t("The one guide with a single rule for all houses accepts it too.");
  } else if (picked && ONE_GUIDE.includes(picked)) {
    message = t("Only partly. One guide allows south-east or north-west for every house, but the three-guide rule for this facing names another corner.");
  } else if (picked) {
    fit = "avoid";
    message = t("Not a corner the sources name for this facing.");
  }

  return (
    <Figure
      title={t("Where does the outside staircase go?")}
      caption={t("Choose the facing (the side with the road), then tap the corner you would use.")}
      controls={
        <Segmented
          label={t("The house faces")}
          value={facing}
          onChange={(v) => {
            setFacing(v);
            setPicked(null);
          }}
          options={SIDE_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
        />
      }
    >
      <ZoneMap fill={fill} text={{ [facing]: t("road side") }} value={picked} onPick={setPicked} size={280} />
      <p className="my-2 text-center text-xs text-zinc-500">{FACING_TELUGU[facing]}</p>
      <Verdict fit={picked ? fit : "ok"}>
        {message}
        {picked && CORNERS.includes(picked) ? (
          <span className="mt-1 block">
            {rule.second
              ? t("The rule for this facing: the {rule}, or the north-west. Green = three guides, amber = one guide only, red = never.", { rule: t(rule.text) })
              : t("The rule for this facing: the {rule}. Green = three guides, amber = one guide only, red = never.", { rule: t(rule.text) })}
          </span>
        ) : null}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ partial upper floor */

type Quarter = "NW" | "NE" | "SW" | "SE";
const QUARTERS: { key: Quarter; name: string }[] = [
  { key: "NW", name: "North-west" },
  { key: "NE", name: "North-east" },
  { key: "SW", name: "South-west" },
  { key: "SE", name: "South-east" },
];

export function UpperFloorQuarters() {
  const t = useT();
  const [built, setBuilt] = useState<Record<Quarter, boolean>>({ NW: false, NE: true, SW: false, SE: false });
  const count = QUARTERS.filter((q) => built[q.key]).length;

  let fit: Fit = "ok";
  let message = t("Nothing is built upstairs: the whole roof is open terrace. Switch on a quarter.");
  if (count === 4) message = t("A full upper floor. The rule about which part to build applies only when you build a part.");
  else if (count > 0 && !built.SW) {
    fit = "avoid";
    message = t("Against the rule. Part of the floor is built but the south-west is left open. Build over the south-west first.");
  } else if (count > 0 && built.NE) {
    fit = "avoid";
    message = t("Against the rule. The north-east is built over. Leave the north and east open as terrace.");
  } else if (count === 1) {
    fit = "best";
    message = t("Follows the rule. The room sits over the south-west, and the north and east stay open as terrace.");
  } else if (count > 1) {
    const parts = [built.SE ? t("the east side") : "", built.NW ? t("the north side") : ""].filter(Boolean).join(t(" and "));
    message = t("Partly. The south-west is right, but you also cover part of {parts}, which the guides ask you to leave open.", { parts });
  }

  return (
    <Figure
      title={t("Which part do I build upstairs?")}
      caption={t("The roof of the ground floor, cut into four quarters. North is at the top.")}
      controls={
        <>
          {QUARTERS.map((q) => (
            <Toggle key={q.key} label={t("Build {quarter}", { quarter: t(q.name).toLowerCase() })} checked={built[q.key]} onChange={(v) => setBuilt((b) => ({ ...b, [q.key]: v }))} />
          ))}
        </>
      }
    >
      <p className="mb-1 text-center text-sm font-bold text-zinc-800">{t("N ↑")}</p>
      <div className="mx-auto grid max-w-xs grid-cols-2 gap-1">
        {QUARTERS.map((q) => (
          <button
            key={q.key}
            type="button"
            aria-pressed={built[q.key]}
            onClick={() => setBuilt((b) => ({ ...b, [q.key]: !b[q.key] }))}
            className={`flex h-24 flex-col items-center justify-center rounded-lg border text-sm ${built[q.key] ? "border-zinc-700 bg-zinc-600 text-white" : "border-dashed border-zinc-400 bg-white text-zinc-600"}`}
          >
            <span className="font-bold">{t(q.name)}</span>
            <span className="text-xs">{t(built[q.key] ? "room upstairs" : "open terrace")}</span>
          </button>
        ))}
      </div>
      <div className="mt-3">
        <Verdict fit={fit}>{message}</Verdict>
      </div>
    </Figure>
  );
}
