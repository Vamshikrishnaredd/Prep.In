"use client";

import { useState, type ReactNode } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { HOUSE, STAIR, STAIR_PARTS } from "@/lib/build/sample";
import { STAIRS, inToMm, mmToIn, stairSteps } from "@/lib/build/rules";
import { FIT_COLOR, ftIn } from "@/lib/vastu/rules";

const r2 = (v: number) => Math.round(v * 100) / 100;
const num = (v: number, d = 2) => String(Number(v.toFixed(d)));

type Tone = "good" | "ok" | "never";

function Verdict({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <div role="status" className="rounded-lg border-l-4 bg-zinc-50 px-3 py-2 text-sm text-zinc-800" style={{ borderColor: FIT_COLOR[tone] }}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ 1. step counter */

export function StepCounter() {
  const [inches, setInches] = useState(126);
  const floorFt = inches / 12;
  const exactCount = inches / STAIR.riserIn;
  const whole = Math.abs(exactCount - Math.round(exactCount)) < 1e-9;
  const odd = whole && Math.round(exactCount) % 2 === 1;
  const nearest = stairSteps(floorFt);
  const n = whole ? Math.round(exactCount) : nearest.risers;
  const first = Math.ceil(n / 2);
  const second = n - first;
  const max = STAIRS.code.maxRisersPerFlight;
  const flightsOk = first <= max;

  // Floor heights near this one that give an odd number of 6 in steps.
  const oddHeights: number[] = [];
  for (let k = 3; k <= 2 * max - 1; k += 2) oddHeights.push(k * STAIR.riserIn);
  const below = [...oddHeights].reverse().find((h) => h < inches);
  const above = oddHeights.find((h) => h > inches);
  const fixes = [below, above].filter((h): h is number => h !== undefined);

  return (
    <Figure title="Count the steps" caption="Slide the floor-to-floor height: from the top of one finished floor to the top of the next. Each step stays 6 in unless the box says otherwise.">
      <Slider label="Floor to floor" value={inches} onChange={setInches} min={108} max={156} step={3} format={(v) => ftIn(v / 12)} />
      <Readouts cols={2}>
        <Readout label="Steps at exactly 6 in" value={num(exactCount)} sub={whole ? "a whole number" : "not a whole number"} />
        <Readout label="Odd or even" value={whole ? (odd ? "Odd" : "Even") : "not exact"} />
        <Readout label="Two flights" value={whole ? `${first} + ${second}` : "not exact"} sub={whole ? (flightsOk ? `at most ${max} in each` : `over the limit of ${max}`) : undefined} />
        <Readout label="Divided by 3, left over" value={whole ? String(n % 3) : "not exact"} sub="one tradition asks for 2" />
      </Readouts>
      {whole && odd && flightsOk && (
        <Verdict tone="good">
          <strong>Works.</strong> {n} steps of 6 in, an odd count, and neither flight is longer than {max} (the building code limit, as guides quote it).{" "}
          {n % 3 === 2 ? "It also leaves 2 when divided by 3, so the stricter tradition accepts it too." : "It does not leave 2 when divided by 3, so a follower of that one tradition would not accept it."}
        </Verdict>
      )}
      {whole && odd && !flightsOk && (
        <Verdict tone="never">
          <strong>Odd, but two flights are not enough.</strong> A flight of {first} is over the limit of {max} (building code, as guides quote it). This height needs one more flight and landing.
        </Verdict>
      )}
      {whole && !odd && (
        <Verdict tone="never">
          <strong>Even count: {n}.</strong> Keep 6 in steps and change the floor height, to {fixes.map((h) => ftIn(h / 12)).join(" or ")} ({fixes.map((h) => h / STAIR.riserIn).join(" or ")} steps). Settle this before the columns are cast.
        </Verdict>
      )}
      {!whole && (
        <Verdict tone="ok">
          <strong>6 in does not divide this height.</strong> The nearest odd count is {nearest.risers}, with steps of {num(nearest.riserIn)} in each. To keep 6 in, use {fixes.map((h) => ftIn(h / 12)).join(" or ")}.{nearest.risers > 2 * max ? ` ${nearest.risers} steps are too many for two flights of at most ${max}.` : ""}
        </Verdict>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. one flight from the side */

export function FlightSide() {
  const [riser, setRiser] = useState<number>(STAIR.riserIn);
  const [tread, setTread] = useState<number>(STAIR.treadIn);
  const risers = STAIR.flights[0];
  const treads = risers - 1;
  const rise = risers * riser;
  const going = treads * tread;
  const slabIn = Math.hypot(going, treads * riser);
  const angle = (Math.atan2(riser, tread) * 180) / Math.PI;
  const riserMm = inToMm(riser);
  const treadMm = inToMm(tread);
  const riseText = `${Number.isInteger(rise) ? "" : "about "}${ftIn(rise / 12)}`;
  const riserOk = riserMm <= STAIRS.code.maxRiserMm;
  const treadOk = treadMm >= STAIRS.code.minTreadMm;

  const S = 2.3;
  const X0 = 26;
  const BASE = 240;
  const d = 22;
  const px = (inX: number) => r2(X0 + inX * S);
  const py = (inY: number) => r2(BASE - inY * S);
  const pts: string[] = [`${px(0)},${py(0)}`];
  for (let i = 0; i < risers; i++) {
    pts.push(`${px(i * tread)},${py((i + 1) * riser)}`);
    if (i < treads) pts.push(`${px((i + 1) * tread)},${py((i + 1) * riser)}`);
  }
  const endX = r2(px(going) + 22);
  pts.push(`${endX},${py(rise)}`, `${endX},${r2(py(treads * riser) + d)}`, `${px(going)},${r2(py(treads * riser) + d)}`, `${px(0)},${r2(py(0) + d)}`);

  return (
    <Figure title="One flight from the side" caption={`The first flight of the sample house: ${risers} risers and ${treads} treads. Change the step and watch the slope, the slab length and the two code checks (National Building Code figures, as guides quote them). The slab thickness is drawn only as a sketch: the structural drawing gives it.`}>
      <ControlGrid cols={2}>
        <Slider label="Riser (step height)" value={riser} onChange={setRiser} min={5} max={8} step={0.5} format={(v) => `${v} in`} />
        <Slider label="Tread (step depth)" value={tread} onChange={setTread} min={8} max={12} step={0.5} format={(v) => `${v} in`} />
      </ControlGrid>
      <svg viewBox="0 0 340 280" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label="Side view of one flight with the sloping slab under the steps">
        <polygon points={pts.join(" ")} fill="#d4d8de" stroke={C.ink} strokeWidth={1.2} strokeLinejoin="round" />
        <line x1={px(0)} y1={r2(py(0) + d + 6)} x2={px(going)} y2={r2(py(treads * riser) + d + 6)} stroke={C.orange} strokeWidth={2} strokeDasharray="5 3" />
        <text x={r2(px(going / 2) + 14)} y={r2(py((treads * riser) / 2) + d + 24)} fontSize={11} fill={C.ink}>
          {`slab about ${ftIn(slabIn / 12)}`}
        </text>
        <line x1={X0} y1={BASE} x2={X0 + 70} y2={BASE} stroke={C.muted} strokeWidth={1} />
        <text x={X0 + 36} y={BASE - 5} fontSize={11} fill={C.ink}>
          {`${num(angle, 0)}°`}
        </text>
        <text x={X0} y={16} fontSize={11} fill={C.muted}>
          {`rise ${riseText}, going ${ftIn(going / 12)}`}
        </text>
      </svg>
      <Readouts cols={2}>
        <Readout label="Riser" value={`${num(riserMm, 1)} mm`} sub={`code: at most ${STAIRS.code.maxRiserMm} mm`} color={riserOk ? FIT_COLOR.best : FIT_COLOR.never} />
        <Readout label="Tread" value={`${num(treadMm, 0)} mm`} sub={`code: at least ${STAIRS.code.minTreadMm} mm`} color={treadOk ? FIT_COLOR.best : FIT_COLOR.never} />
      </Readouts>
      <Verdict tone={!riserOk || !treadOk ? "never" : riser === STAIR.riserIn ? "good" : "ok"}>
        {!riserOk && <strong>The step is too high for the code figure. </strong>}
        {!treadOk && <strong>The tread is too shallow for the code figure. </strong>}
        {riserOk && treadOk && riser === STAIR.riserIn && <strong>Passes both code figures, with the 6 in step of these lessons.</strong>}
        {riserOk && treadOk && riser !== STAIR.riserIn && <strong>Passes both code figures, but the step is not the 6 in used in these lessons.</strong>}
        {riser !== STAIR.riserIn && ` ${risers} such risers climb ${riseText}, not the sample's ${ftIn((risers * STAIR.riserIn) / 12)}.`}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. which way does it turn */

export function TurnFigure() {
  const [first, setFirst] = useState<"house" | "outer">("house");
  const [landingEnd, setLandingEnd] = useState<"W" | "E">("W");

  const landing = STAIR_PARTS.find((p) => p.kind === "landing")!;
  const flights = STAIR_PARTS.filter((p) => p.kind === "flight");
  const x0 = landing.x;
  const y0 = landing.y;
  const fullW = landing.w + flights[0].w;
  const flightX = landingEnd === "W" ? x0 + landing.w : x0;
  const landingX = landingEnd === "W" ? x0 : x0 + flights[0].w;
  const fw = flights[0].w;
  const fd = flights[0].d;
  const houseY = y0 + fd; // the row beside the house (south)
  const firstY = first === "house" ? houseY : y0;
  const secondY = first === "house" ? y0 : houseY;

  // Heading of the first flight, and of the walk across the landing (y grows to the south).
  const dx = landingEnd === "W" ? -1 : 1;
  const dy = secondY < firstY ? -1 : 1;
  const clockwise = dx * dy > 0; // on a north-up screen, a positive cross product is a right turn

  const tread = STAIR.treadIn / 12;
  // Riser lines are spaced one tread apart, counted from the landing edge.
  const riserLines = (count: number, y: number) =>
    Array.from({ length: count }, (_, i) => {
      const x = landingEnd === "W" ? flightX + i * tread : flightX + fw - i * tread;
      return <line key={i} x1={r2(x)} y1={r2(y)} x2={r2(x)} y2={r2(y + fd)} stroke={C.muted} strokeWidth={0.05} />;
    });

  const arrow = (y: number, west: boolean, color: string, label: string) => {
    const a = flightX + 0.8;
    const b = flightX + fw - 0.8;
    const from = west ? b : a;
    const to = west ? a : b;
    const back = west ? 0.5 : -0.5;
    const cy = y + fd / 2;
    return (
      <g>
        <line x1={r2(from)} y1={r2(cy)} x2={r2(to + back / 2)} y2={r2(cy)} stroke={color} strokeWidth={0.18} />
        <polygon points={`${r2(to)},${r2(cy)} ${r2(to + back)},${r2(cy - 0.3)} ${r2(to + back)},${r2(cy + 0.3)}`} fill={color} />
        <rect x={r2(flightX + fw / 2 - 2.5)} y={r2(cy - 0.9)} width={5} height={0.7} fill="#ffffff" />
        <text x={r2(flightX + fw / 2)} y={r2(cy - 0.37)} textAnchor="middle" fontSize={0.55} fontWeight={700} fill={color}>
          {label}
        </text>
      </g>
    );
  };

  return (
    <Figure title="Which way does it turn?" caption="The sample house's outside stair from above, north at the top, the house below it. Move the first flight or the landing and read the turn. The same two flights are climbed again from the first floor to the terrace.">
      <ControlGrid cols={2}>
        <Segmented label="First flight" options={[{ value: "house", label: "By the house" }, { value: "outer", label: "Outer side" }]} value={first} onChange={setFirst} />
        <Segmented label="Landing at" options={[{ value: "W", label: "West end" }, { value: "E", label: "East end" }]} value={landingEnd} onChange={setLandingEnd} />
      </ControlGrid>
      <svg viewBox="-0.4 10.4 14 10.6" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={`Top view of the staircase, turning ${clockwise ? "clockwise" : "anticlockwise"}`}>
        <text x={6.4} y={11.4} textAnchor="middle" fontSize={0.65} fontWeight={700} fill={C.ink}>
          N ↑
        </text>
        <rect x={HOUSE.x} y={HOUSE.y} width={r2(13.4 - HOUSE.x)} height={1.6} fill="#e4e4e7" stroke="#3f3f46" strokeWidth={0.1} />
        <text x={8.4} y={20.05} textAnchor="middle" fontSize={0.65} fill={C.muted}>
          House
        </text>
        <rect x={r2(x0)} y={r2(y0)} width={r2(fullW)} height={r2(2 * fd)} fill="#ffffff" stroke={C.ink} strokeWidth={0.08} />
        <rect x={r2(landingX)} y={r2(y0)} width={r2(landing.w)} height={r2(2 * fd)} fill="#dbe4ee" stroke={C.ink} strokeWidth={0.06} />
        <text x={r2(landingX + landing.w / 2)} y={r2(y0 + fd + 0.2)} textAnchor="middle" fontSize={0.55} fill={C.ink}>
          Landing
        </text>
        {riserLines(STAIR.flights[0], firstY)}
        {riserLines(STAIR.flights[1], secondY)}
        <line x1={r2(flightX)} y1={r2(houseY)} x2={r2(flightX + fw)} y2={r2(houseY)} stroke={C.ink} strokeWidth={0.1} />
        {arrow(firstY, landingEnd === "W", C.blue, `1: ${STAIR.flights[0]} steps up`)}
        {arrow(secondY, landingEnd === "E", C.orange, `2: ${STAIR.flights[1]} steps up`)}
      </svg>
      <Verdict tone={clockwise ? "good" : "never"}>
        <strong>{clockwise ? "Clockwise: you turn right at the landing." : "Anticlockwise: you turn left at the landing."}</strong>{" "}
        {landingEnd === "W"
          ? "You start by climbing west. Most present-day guides ask for a climb that rises towards the south or the west."
          : "You start by climbing east. Most present-day guides ask for a climb that rises towards the south or the west."}{" "}
        {!clockwise && "The old text (Mayamata 21.94–95) asks for a clockwise climb."}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. one odd step */

export function OddStep() {
  const [bottom, setBottom] = useState(0);
  const [steps, setSteps] = useState(0);
  const [top, setTop] = useState(25);

  const base = inToMm(STAIR.riserIn);
  const count = STAIR.flights[0] + STAIR.flights[1];
  const firstMm = base + steps - bottom;
  const lastMm = base + top - steps;
  const equal = Math.abs(firstMm - base) < 0.5 && Math.abs(lastMm - base) < 0.5;
  const heights = Array.from({ length: count }, (_, i) => (i === 0 ? firstMm : i === count - 1 ? lastMm : base));
  const maxMm = 210;

  return (
    <Figure title="The odd step that trips people" caption={`Start: all ${count} concrete risers cast at exactly 6 in (${num(base, 1)} mm). Then floor finishes go on; the landing gets the same finish as the steps. Set the thickness of each finish and watch the first and last riser.`}>
      <ControlGrid cols={3}>
        <Slider label="Upper floor finish" value={top} onChange={setTop} min={0} max={50} step={5} format={(v) => `${v} mm`} />
        <Slider label="Finish on the steps" value={steps} onChange={setSteps} min={0} max={50} step={5} format={(v) => `${v} mm`} />
        <Slider label="Lower floor finish" value={bottom} onChange={setBottom} min={0} max={50} step={5} format={(v) => `${v} mm`} />
      </ControlGrid>
      <svg viewBox="0 0 340 150" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={`Heights of the ${count} finished risers`}>
        {heights.map((h, i) => {
          const bh = (h / maxMm) * 100;
          const odd = Math.abs(h - base) >= 0.5;
          return <rect key={i} x={r2(8 + i * 15.6)} y={r2(125 - bh)} width={12} height={r2(bh)} fill={odd ? FIT_COLOR.never : C.blue} />;
        })}
        <line x1={4} x2={336} y1={r2(125 - (base / maxMm) * 100)} y2={r2(125 - (base / maxMm) * 100)} stroke={C.ink} strokeWidth={0.8} strokeDasharray="4 3" />
        <text x={8} y={140} fontSize={10} fill={C.muted}>
          first riser
        </text>
        <text x={332} y={140} fontSize={10} fill={C.muted} textAnchor="end">
          last riser
        </text>
        <text x={170} y={14} fontSize={10} fill={C.muted} textAnchor="middle">
          dashed line: 6 in
        </text>
      </svg>
      <Readouts cols={3}>
        <Readout label="First riser" value={`${num(firstMm, 0)} mm`} sub={`${num(mmToIn(firstMm))} in`} />
        <Readout label="Middle risers" value={`${num(base, 0)} mm`} sub="6 in" />
        <Readout label="Last riser" value={`${num(lastMm, 0)} mm`} sub={`${num(mmToIn(lastMm))} in`} />
      </Readouts>
      {equal ? (
        <Verdict tone="good">
          <strong>All {count} risers are equal.</strong> The three finishes match, so the ends did not change.
        </Verdict>
      ) : (
        <Verdict tone="never">
          <strong>Unequal: people trip here.</strong> To finish at 6 in, the concrete needs a first riser of {num(base - steps + bottom, 0)} mm and a last riser of {num(base - top + steps, 0)} mm (arithmetic). Give the thicknesses to the engineer before the mould is made.
        </Verdict>
      )}
    </Figure>
  );
}
