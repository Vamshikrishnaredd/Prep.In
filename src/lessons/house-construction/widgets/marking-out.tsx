"use client";

import { useState, type ReactNode } from "react";
import { HousePlan } from "@/components/build/house-plan";
import { VSrcChip } from "@/components/build/sources";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { DragPoint } from "@/components/viz/drag";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Plot, Polyline } from "@/components/viz/plot";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { diagonal, ftToM, mToFt, squareError, type VSrc } from "@/lib/build/rules";
import { B_SETBACK, COLUMNS, GRID_SIZE, HOUSE, LINE_X, LINE_Y, OPEN_SPACE, PLOT, STRUCT, STRUCT_NOTE } from "@/lib/build/sample";

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Feet and inches, keeping half inches (3'7½"). */
function feet(v: number): string {
  const total = Math.round(v * 24) / 2;
  const f = Math.floor(total / 12);
  const i = total - f * 12;
  const inches = `${Math.floor(i) || ""}${i % 1 ? "½" : ""}`;
  return inches ? `${f}'${inches}"` : `${f}'`;
}

function Verdict({ good, children }: { good: boolean; children: ReactNode }) {
  return (
    <div
      role="status"
      className={good ? "rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900" : "rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900"}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ 1. make the corner square */

type TriKey = "3" | "6" | "9";
const TRIANGLES: Record<TriKey, [number, number, number]> = { "3": [3, 4, 5], "6": [6, 8, 10], "9": [9, 12, 15] };
const ANGLE_MIN = 75;
const ANGLE_MAX = 105;

/** The measured third side when the corner is `deg` degrees. */
function thirdSide(q: number, p: number, deg: number): number {
  return Math.sqrt(p * p + q * q - 2 * p * q * Math.cos((deg * Math.PI) / 180));
}

export function SquareCorner() {
  const [tri, setTri] = useState<TriKey>("3");
  const [deg, setDeg] = useState(96);
  const [q, p, h] = TRIANGLES[tri];
  const rad = (deg * Math.PI) / 180;
  const x = q * Math.cos(rad);
  const y = q * Math.sin(rad);
  const measured = thirdSide(q, p, deg);
  const errIn = squareError(p, q, measured) * 12;
  const square = Math.abs(errIn) < 0.125;

  const swing = (d: number) => setDeg(Math.min(ANGLE_MAX, Math.max(ANGLE_MIN, Math.round(d * 2) / 2)));

  return (
    <Figure
      title="Make the corner square"
      caption="Peg 1 is the corner. Peg 2 is fixed on the first line. Drag the orange peg 3 (or use the slider) until the tape between pegs 2 and 3 reads the right number. North is up."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Triangle (feet)"
            options={[
              { value: "3", label: "3-4-5" },
              { value: "6", label: "6-8-10" },
              { value: "9", label: "9-12-15" },
            ]}
            value={tri}
            onChange={(v) => setTri(v as TriKey)}
          />
          <Slider label="Swing peg 3" value={deg} onChange={swing} min={ANGLE_MIN} max={ANGLE_MAX} step={0.5} format={(v) => `${v}°`} />
        </ControlGrid>
      }
    >
      <Plot x={[-q * 0.5, p * 1.15]} y={[-q * 0.2, q * 1.25]} equal axes="none" grid={false} width={560} height={360} ariaLabel="Three pegs making a corner">
        {(s) => (
          <>
            <Polyline s={s} points={[[0, 0], [p, 0]]} color={C.blue} />
            <Polyline s={s} points={[[0, 0], [x, y]]} color={C.blue} />
            <Polyline s={s} points={[[p, 0], [x, y]]} color={square ? C.green : C.red} />
            <circle cx={s.x(0)} cy={s.y(0)} r={6} fill={C.ink} />
            <circle cx={s.x(p)} cy={s.y(0)} r={6} fill={C.ink} />
            <text x={s.x(0) - 8} y={s.y(0) + 18} textAnchor="middle" fontSize={13} fill={C.ink}>
              1
            </text>
            <text x={s.x(p) + 6} y={s.y(0) + 18} textAnchor="middle" fontSize={13} fill={C.ink}>
              2
            </text>
            <text x={s.x(p / 2)} y={s.y(0) + 18} textAnchor="middle" fontSize={13} fill={C.blue}>
              {`${p} ft`}
            </text>
            <text x={s.x(x / 2) - 8} y={s.y(y / 2)} textAnchor="end" fontSize={13} fill={C.blue}>
              {`${q} ft`}
            </text>
            <text x={s.x((p + x) / 2) + 8} y={s.y(y / 2) - 6} fontSize={13} fill={C.ink}>
              {`${feet(measured)}`}
            </text>
            <DragPoint s={s} x={x} y={y} color={C.orange} label="Peg 3" step={q * 0.03} onChange={(nx, ny) => swing((Math.atan2(ny, nx) * 180) / Math.PI)} />
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="Tape reads" value={`${measured.toFixed(3)} ft`} />
        <Readout label="It should read" value={`${h} ft`} />
        <Readout label="Error" value={`${errIn >= 0 ? "+" : "−"}${Math.abs(errIn).toFixed(2)} in`} />
      </Readouts>
      <Verdict good={square}>
        {square
          ? "Square. The third side is right, so the corner is a right angle."
          : errIn > 0
            ? "Not square: the third side is too long, so the corner is too wide. Swing peg 3 towards peg 2."
            : "Not square: the third side is too short, so the corner is too narrow. Swing peg 3 away from peg 2."}
      </Verdict>
      <Narration>
        The same slip of the corner ({Math.abs(deg - 90)}°) shows on the tape as {(["3", "6", "9"] as TriKey[]).map((k) => `${Math.abs((thirdSide(TRIANGLES[k][0], TRIANGLES[k][1], deg) - TRIANGLES[k][2]) * 12).toFixed(2)} in on ${TRIANGLES[k].join("-")}`).join(", ")}. A bigger
        triangle makes the mistake easier to see. (This figure calls less than an eighth of an inch square; that is the figure&apos;s limit, not a building rule.)
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. the diagonal check */

const EXAGGERATE = 8;

export function DiagonalCheck() {
  const [east, setEast] = useState(3);
  const [south, setSouth] = useState(2);
  const w = GRID_SIZE.w;
  const d = GRID_SIZE.d;
  const target = diagonal(w, d);
  const d1 = diagonal(w + east / 12, d + south / 12);
  const d2 = diagonal(w, d);
  const eastSide = diagonal(east / 12, d + south / 12);
  const southSide = diagonal(w + east / 12, south / 12);
  const diffIn = (d1 - d2) * 12;
  const diagonalsAgree = Math.abs(diffIn) < 0.125;
  const sidesOk = Math.abs(eastSide - d) * 12 < 0.125 && Math.abs(southSide - w) * 12 < 0.125;
  const good = east === 0 && south === 0;
  const px = r2(w + (east / 12) * EXAGGERATE);
  const py = r2(d + (south / 12) * EXAGGERATE);

  return (
    <Figure
      title="The diagonal check"
      caption={`The rectangle through the column centres of the sample house, ${feet(w)} by ${feet(d)}. Push its south-east corner out of place. The drawing shows the push ${EXAGGERATE} times bigger so you can see it. The figure treats lengths less than 1/8 in apart as equal; that is the figure's limit, not a building rule.`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="Corner pushed east" value={east} onChange={setEast} min={-6} max={6} step={1} format={(v) => `${v} in`} />
          <Slider label="Corner pushed south" value={south} onChange={setSouth} min={-6} max={6} step={1} format={(v) => `${v} in`} />
        </ControlGrid>
      }
    >
      <svg viewBox="-5 -5 33 47" width={240} height={342} role="img" aria-label="Rectangle with its two diagonals, north up" className="mx-auto block h-auto max-w-full">
        <rect x={0} y={0} width={w} height={d} fill="none" stroke={C.faint} strokeWidth={0.15} strokeDasharray="0.8 0.6" />
        <polygon points={`0,0 ${w},0 ${px},${py} 0,${d}`} fill="none" stroke={C.ink} strokeWidth={0.3} />
        <line x1={0} y1={0} x2={px} y2={py} stroke={diagonalsAgree ? C.green : C.red} strokeWidth={0.25} />
        <line x1={w} y1={0} x2={0} y2={d} stroke={C.blue} strokeWidth={0.25} />
        <circle cx={px} cy={py} r={0.9} fill={C.orange} />
        <text x={r2(w / 2)} y={-1.5} textAnchor="middle" fontSize={1.8} fill={C.muted}>
          north
        </text>
        <text x={2.5} y={7} fontSize={1.9} fill={diagonalsAgree ? C.green : C.red}>
          1
        </text>
        <text x={r2(w - 3.5)} y={7} fontSize={1.9} fill={C.blue}>
          2
        </text>
      </svg>
      <Readouts cols={2}>
        <Readout label="Diagonal 1 (pushed corner)" value={feet(d1)} />
        <Readout label="Diagonal 2" value={feet(d2)} />
        <Readout label="1 minus 2" value={`${diffIn.toFixed(2)} in`} />
        <Readout label="Each should be" value={feet(target)} />
        <Readout label="East side" value={feet(eastSide)} sub={`drawing: ${feet(d)}`} />
        <Readout label="South side" value={feet(southSide)} sub={`drawing: ${feet(w)}`} />
      </Readouts>
      <Verdict good={good}>
        {good
          ? "True: opposite sides are equal and match the drawing, and both diagonals match."
          : diagonalsAgree && !sidesOk
            ? "Careful: the diagonals look equal, but a side is wrong. Equal diagonals alone do not prove square corners. Measure the sides too."
            : "Not square: the diagonals or sides do not match. Move the peg before any digging."}
      </Verdict>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => { setEast(5); setSouth(-3); }}>
          Show me a trap
        </Button>
        <Button size="sm" variant="secondary" onClick={() => { setEast(0); setSouth(0); }}>
          Put the peg right
        </Button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. lines on the ground */

const X_A = LINE_X.A;
const X_C = LINE_X.C;
const Y_1 = LINE_Y["1"];
const Y_4 = LINE_Y["4"];
/** Reference pegs: about 2 m beyond the edge of the pit. */
const PIT_HALF = STRUCT.footingFt / 2;
const BEYOND = PIT_HALF + mToFt(2);

const STEPS: { title: string; text: string }[] = [
  { title: "1. The first base line", text: `One guide fixes two base lines first, the front setback line and one side boundary line, from the sanctioned plan. Start with the side: line A is set from the west boundary, ${feet(HOUSE.x + LINE_X.A)} to the middle of the column. The outer face of the wall is then ${feet(OPEN_SPACE.W)} from the boundary.` },
  { title: "2. A square corner", text: `Now the front. At the north end of line A, turn line 1 with the 9-12-15 triangle. It is ${feet(HOUSE.y + LINE_Y["1"])} from the north boundary: the front setback of ${feet(OPEN_SPACE.N)} and half the outer wall.` },
  { title: "3. Four corners", text: `Mark all four: ${feet(GRID_SIZE.w)} east to west, ${feet(GRID_SIZE.d)} north to south. Check that opposite sides are equal.` },
  { title: "4. The diagonals", text: `Stretch the tape corner to corner, both ways. Both should read ${feet(diagonal(GRID_SIZE.w, GRID_SIZE.d))}. With equal opposite sides and equal diagonals, every corner is square.` },
  { title: "5. Inner lines", text: `Mark line B and the cross lines 2, 3, 2′ and 3′. Column centres are where two lines cross, except B2 and B3: each is ${B_SETBACK * 12} in off line 2 or 3, away from the centre of the house. Mark those two from the drawing.` },
  { title: "6. Reference pegs", text: `One guide carries each line out to pegs about 2 m beyond the digging, so it survives the pits. On this narrow plot there is not 2 m on the west, east and south: the red hollow pegs are stopped at the boundary. Ask your engineer or mason how to hold those lines.` },
  { title: "7. Lime marks", text: `One guide marks the width of each pit on the ground with lime powder along a stretched thread. Here each pit is drawn ${STRUCT.footingFt} ft square.` },
  { title: "8. The level mark", text: "One guide sets a fixed level mark, a benchmark, on a masonry pillar. Another carries levels from a fixed mark with a water-level tube. The place drawn here is only an example." },
];

export function GroundLines() {
  const st = useStepper(STEPS.length, { interval: 2200 });
  const i = st.i;
  const line = (x1: number, y1: number, x2: number, y2: number, key?: string, color: string = C.blue) => (
    <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={0.18} />
  );
  const west = -HOUSE.x;
  const east = PLOT.w - HOUSE.x;
  const north = -HOUSE.y;
  const south = PLOT.d - HOUSE.y;
  const pegs: [number, number][] = [
    ...[LINE_X.A, LINE_X.B, LINE_X.C].flatMap((x): [number, number][] => [[x, Y_1 - BEYOND], [x, Y_4 + BEYOND]]),
    ...[Y_1, LINE_Y["2"], LINE_Y["3"], Y_4].map((y): [number, number] => [X_A - BEYOND, y]),
    ...[Y_1, LINE_Y["2e"], LINE_Y["3e"], Y_4].map((y): [number, number] => [X_C + BEYOND, y]),
  ];
  return (
    <Figure
      title="Lines on the ground, one step at a time"
      caption="Press play or step through. The whole plot is shown with the road on the north. The columns are an illustration."
      controls={<StepControls stepper={st} />}
    >
      <HousePlan width={300} plot rooms={false} walls={false} columns={i >= 4} ariaLabel="Marking the sample house on the plot, north up">
        {line(X_A, i >= 1 ? Y_1 - 1 : -3, X_A, Y_4 + 1)}
        {i === 0 && (
          <g>
            {line(west, 18, X_A, 18, "dim", C.orange)}
            <text x={2} y={17} fontSize={1.3} fill={C.orange}>
              {feet(HOUSE.x + LINE_X.A)}
            </text>
          </g>
        )}
        {i >= 1 && line(X_A - 1, Y_1, i >= 2 ? X_C + 1 : X_A + 13, Y_1)}
        {i === 1 && (
          <g>
            <polygon points={`${X_A},${Y_1} ${X_A + 12},${Y_1} ${X_A},${Y_1 + 9}`} fill={C.orange} fillOpacity={0.15} stroke={C.orange} strokeWidth={0.2} />
            <text x={6} y={1.9} fontSize={1.2} textAnchor="middle" fill={C.ink}>
              12
            </text>
            <text x={1.8} y={5.5} fontSize={1.2} fill={C.ink}>
              9
            </text>
            <text x={7.5} y={7} fontSize={1.2} fill={C.ink}>
              15
            </text>
          </g>
        )}
        {i >= 2 && (
          <g>
            {line(X_C, Y_1 - 1, X_C, Y_4 + 1)}
            {line(X_A - 1, Y_4, X_C + 1, Y_4)}
            {[[X_A, Y_1], [X_C, Y_1], [X_C, Y_4], [X_A, Y_4]].map(([x, y], k) => (
              <circle key={k} cx={x} cy={y} r={0.6} fill={C.orange} />
            ))}
          </g>
        )}
        {i === 3 && (
          <g>
            {line(X_A, Y_1, X_C, Y_4, "d1", C.red)}
            {line(X_C, Y_1, X_A, Y_4, "d2", C.red)}
          </g>
        )}
        {i >= 4 && (
          <g>
            {line(LINE_X.B, Y_1 - 1, LINE_X.B, Y_4 + 1)}
            {line(X_A - 1, LINE_Y["2"], LINE_X.B + 1, LINE_Y["2"])}
            {line(X_A - 1, LINE_Y["3"], LINE_X.B + 1, LINE_Y["3"])}
            {line(LINE_X.B - 1, LINE_Y["2e"], X_C + 1, LINE_Y["2e"])}
            {line(LINE_X.B - 1, LINE_Y["3e"], X_C + 1, LINE_Y["3e"])}
          </g>
        )}
        {i >= 5 &&
          pegs.map(([x, y], k) => {
            const cx = Math.min(east - 0.5, Math.max(west + 0.5, x));
            const cy = Math.min(south - 0.5, Math.max(north + 0.5, y));
            const short = cx !== x || cy !== y;
            return <circle key={k} cx={r2(cx)} cy={r2(cy)} r={0.45} fill={short ? "#ffffff" : C.ink} stroke={short ? C.red : C.ink} strokeWidth={0.2} />;
          })}
        {i >= 6 && (
          <g fill="none" stroke={C.muted} strokeWidth={0.18} strokeDasharray="0.5 0.3">
            {COLUMNS.map((c) => (
              <rect key={c.id} x={r2(c.x - PIT_HALF)} y={r2(c.y - PIT_HALF)} width={STRUCT.footingFt} height={STRUCT.footingFt} />
            ))}
          </g>
        )}
        {i >= 7 && (
          <g>
            <rect x={19} y={-9} width={1.4} height={1.4} fill={C.magenta} />
            <text x={19.7} y={-10} textAnchor="middle" fontSize={1.2} fill={C.magenta}>
              level mark
            </text>
          </g>
        )}
      </HousePlan>
      <div aria-live="polite">
        <Narration>
          <strong>{STEPS[i].title}.</strong> {STEPS[i].text}
        </Narration>
      </div>
      <p className="text-xs text-zinc-500">
        2 m is about {feet(mToFt(2))}; {STRUCT.footingFt} ft is about {ftToM(STRUCT.footingFt).toFixed(1)} m. {STRUCT_NOTE}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. where does the first act go */

type SpotKey = "ne" | "se" | "navel" | "sw";
interface Act {
  what: string;
  chip?: VSrc;
  who: string;
}

const SPOTS: Record<SpotKey, { label: string; short: string; x: number; y: number; acts: Act[] }> = {
  ne: {
    label: "North-east (ఈశాన్యం)",
    short: "NE",
    x: PLOT.w - 6,
    y: 4,
    acts: [
      { what: "The cord is laid starting here.", chip: "old", who: "Matsya Purana 256.11" },
      { what: "Bhoomi puja is done here.", chip: "common", who: "present-day guides; a Telugu column calls it the usual practice" },
      { what: "One Telugu column calls a pit with the first bricks here the common practice, and argues against it. One English site gives this spot for the first stone on one page, and the south-west on two others. The 1884 English translation of Brihat Samhita 53.112 prints north-east for the first stone, but the Sanskrit reads south-east.", who: "present-day sources, each a single one" },
    ],
  },
  se: {
    label: "South-east (ఆగ్నేయం)",
    short: "SE",
    x: PLOT.w - 3,
    y: PLOT.d - 3,
    acts: [
      { what: "The first stone is laid here after worship, and the rest follow clockwise.", chip: "old", who: "Brihat Samhita 53.112, as the Sanskrit reads" },
      { what: "The first pillar is raised here (a later stage of the build).", chip: "old", who: "Matsya Purana 256.11; Brihat Samhita 53.112–113" },
    ],
  },
  navel: {
    label: "The navel of the site",
    short: "Navel",
    x: PLOT.w / 2,
    y: PLOT.d / 2,
    acts: [
      { what: "The peg (శంకువు, shanku) is planted near the navel, at half the length of the site.", chip: "old", who: "Narada Purana 1.56.572–578" },
      { what: "The same peg at the navel, and not at the north-east. The column says the north-east pit with bricks is the common practice, and argues against it.", chip: "one", who: "Telugu columns of one newspaper" },
    ],
  },
  sw: {
    label: "South-west (నైరుతి)",
    short: "SW",
    x: 3,
    y: PLOT.d - 3,
    acts: [{ what: "Most present-day guides and a Telugu column start the filling and the building here. For the first stone, one English site gives the south-west corner of the trenches on two pages, and one Telugu column gives the south-west too. The old Brihat Samhita (53.112) puts the first stone at the south-east.", who: "present-day guides" }],
  },
};
const SPOT_KEYS: SpotKey[] = ["ne", "se", "navel", "sw"];

export function FirstAct() {
  const [at, setAt] = useState<SpotKey>("ne");
  const spot = SPOTS[at];
  return (
    <Figure
      title="Where does the first act go?"
      caption="Tap a spot on the plot, or use the buttons. Each shows which act a source puts there."
      controls={<Segmented label="Spot" options={SPOT_KEYS.map((k) => ({ value: k, label: SPOTS[k].short }))} value={at} onChange={(v) => setAt(v as SpotKey)} />}
    >
      <HousePlan width={240} plot rooms={false} walls={false} ariaLabel="Plot with four spots, north up">
        {SPOT_KEYS.map((k) => {
          const s = SPOTS[k];
          const x = s.x - HOUSE.x;
          const y = s.y - HOUSE.y;
          return (
            <g key={k} onClick={() => setAt(k)} className="cursor-pointer">
              <circle cx={r2(x)} cy={r2(y)} r={3.2} fill={at === k ? C.orange : "#ffffff"} stroke={C.orange} strokeWidth={0.35} />
              <text x={r2(x)} y={r2(y + 0.5)} textAnchor="middle" fontSize={k === "navel" ? 1.5 : 1.8} fontWeight={700} fill={at === k ? "#ffffff" : C.ink}>
                {s.short}
              </text>
            </g>
          );
        })}
      </HousePlan>
      <div role="status" className="rounded-xl border border-zinc-200 bg-white p-3">
        <div className="text-sm font-semibold text-zinc-900">{spot.label}</div>
        <ul className="mt-2 space-y-2">
          {spot.acts.map((a) => (
            <li key={a.what} className="text-sm text-zinc-700">
              {a.what}
              <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                {a.chip && <VSrcChip src={a.chip} />}
                {a.who}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Narration>The sources do not agree on one spot. Ask your family priest which way your family follows.</Narration>
    </Figure>
  );
}
