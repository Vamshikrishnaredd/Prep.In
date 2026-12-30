"use client";

import { useState } from "react";
import { SrcChip } from "@/components/build/sources";
import { HousePlan } from "@/components/build/house-plan";
import { HouseSection, sectionY } from "@/components/build/house-section";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { DRAIN_SLOPE, DRAIN_SLOPE_NOTE, WATER_DEMAND, dailyWater, fallMm, ftToM, headBar, mmToIn, type Src } from "@/lib/build/rules";
import { LEVELS, SHOWER_HEAD_FT, SUMP_LITRES, TANK, USERS } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";

const inchText = (mm: number) => `${Math.round(mmToIn(mm) * 2) / 2} in`;
const r2 = (v: number) => Math.round(v * 100) / 100;

/* ------------------------------------------------------------------ 1. enough fall? */

/** The range other pages of the same guide give for a 100 to 110 mm pipe (DRAIN_SLOPE_NOTE): 1 in 40 to 1 in 80. */
const STEEPEST = 40;
const FLATTEST = 80;
const SAMPLE_RUN_FT = 36;

export function FallChecker() {
  const [pipe, setPipe] = useState<"100" | "150">("100");
  const [run, setRun] = useState(SAMPLE_RUN_FT);
  const [oneIn, setOneIn] = useState(DRAIN_SLOPE[0].oneIn);

  const fall = fallMm(ftToM(run), oneIn);
  const quoted = DRAIN_SLOPE[pipe === "100" ? 0 : 1].oneIn;
  let verdict: string;
  let color: string = C.green;
  if (pipe === "100") {
    if (oneIn < STEEPEST) {
      verdict = `Too steep: steeper than the 1 in ${STEEPEST} that other pages of the same guide give. Water can run ahead and leave the solids behind.`;
      color = C.red;
    } else if (oneIn > FLATTEST) {
      verdict = `Too flat: flatter than the 1 in ${FLATTEST} that other pages of the same guide give. Solids can stay behind and block the pipe.`;
      color = C.red;
    } else {
      verdict = `Inside the range of 1 in ${STEEPEST} to 1 in ${FLATTEST} that other pages of the same guide give.`;
    }
  } else if (oneIn === quoted) {
    verdict = `This is the 1 in ${quoted} that one guide quotes for a 150 mm drain.`;
  } else {
    verdict = `${oneIn < quoted ? "Steeper" : "Flatter"} than the 1 in ${quoted} that one guide quotes for a 150 mm drain. Ask the plumber why.`;
    color = C.orange;
  }
  const dropPx = Math.min(95, fall / 10);

  return (
    <Figure
      title="Is there enough fall?"
      caption={`Change the length and the slope. 1 in ${quoted} for this pipe is from IS 1742, as one guide quotes it (the standard itself was not read). ${DRAIN_SLOPE_NOTE}`}
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="Pipe size"
            options={[
              { value: "100", label: "100 mm" },
              { value: "150", label: "150 mm" },
            ]}
            value={pipe}
            onChange={setPipe}
          />
          <Slider label="Length of the drain" value={run} onChange={setRun} min={10} max={60} step={1} format={(v) => `${v} ft`} />
          <Slider label="Slope" value={oneIn} onChange={setOneIn} min={20} max={150} step={1} format={(v) => `1 in ${v}`} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setPipe("100");
              setRun(SAMPLE_RUN_FT);
              setOneIn(DRAIN_SLOPE[0].oneIn);
            }}
          >
            Sample house: {SAMPLE_RUN_FT} ft at 1 in {DRAIN_SLOPE[0].oneIn}
          </Button>
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 340 150" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={`A drain ${run} feet long falling ${Math.round(fall)} millimetres`}>
        <line x1={20} y1={25} x2={320} y2={25} stroke={C.faint} strokeWidth={1.5} strokeDasharray="5 4" />
        <line x1={20} y1={25} x2={320} y2={r2(25 + dropPx)} stroke={color} strokeWidth={9} strokeLinecap="round" />
        <line x1={320} y1={25} x2={320} y2={r2(25 + dropPx)} stroke={C.ink} strokeWidth={1.5} />
        <text x={20} y={15} fontSize={11} fill={C.text}>
          Start (toilet end)
        </text>
        <text x={320} y={15} fontSize={11} fill={C.text} textAnchor="end">
          Level line
        </text>
        <text x={320} y={r2(dropPx + 46)} fontSize={12} fontWeight={700} fill={C.ink} textAnchor="end">
          fall about {Math.round(fall)} mm
        </text>
        <text x={20} y={144} fontSize={10} fill={C.muted}>
          The drop is drawn much bigger than life.
        </text>
      </svg>
      <Readouts cols={2}>
        <Readout label="Fall, end to end" value={`about ${Math.round(fall)} mm`} sub={`about ${inchText(fall)}`} />
        <Readout label="Fall on every 10 ft" value={`${Math.round(fallMm(ftToM(10), oneIn))} mm`} sub={`about ${inchText(fallMm(ftToM(10), oneIn))}`} />
      </Readouts>
      <Narration>
        <strong style={{ color }}>{verdict}</strong>
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. trace the pipes */

type Kind = "supply" | "soil" | "waste" | "rain";

const PIPES: Record<Kind, { label: string; color: string; paths: string[]; text: string; src: Src }> = {
  supply: {
    label: "Clean water",
    color: C.blue,
    // sump, pump, up to the tank on the roof, then down to the toilets and the kitchen
    paths: ["22.75,-13 23.7,-13 23.7,34 6,34", "1,33 0.5,33 0.5,15.4 1.8,15.4", "0.5,21.75 1.8,21.75", "6,35.6 19,35.6"],
    text: "A pump lifts water from the sump (north-east) to the tank on the roof (south-west). From the tank it comes down by its own weight to the taps. The pipes are pressure-tested before plaster.",
    src: "one",
  },
  soil: {
    label: "Soil",
    color: "#8b5a2b",
    paths: ["1.8,15.4 -0.3,15.4 -0.3,21.75", "1.8,21.75 -0.3,21.75 -1.6,21.75", "-1.6,21.75 -1.6,-11 0.5,-11"],
    text: "Soil is water from the toilets. The toilets of both floors are on the west, one above the other, so one soil pipe on the west wall serves them. The drain then runs north, about 36 ft, to the septic tank. It passes under the stair landing, so an inspection chamber stands before that point, where it can be reached. The small squares are chambers.",
    src: "sample",
  },
  waste: {
    label: "Waste",
    color: C.violet,
    paths: ["2.5,17 0.9,17 0.9,23.6 -0.9,23.6", "2.5,23.6 0.9,23.6"],
    text: "Waste is water from basins, baths and sinks. It goes down in its own pipe, apart from the soil pipe. Where it goes after it reaches the ground, and how the kitchen sink drains, is for your plumbing drawing.",
    src: "one",
  },
  rain: {
    label: "Rain",
    color: C.aqua,
    paths: ["20,-0.4 24.8,-3 24.8,-12.7", "23.4,2 24.8,2 24.8,-3"],
    text: "Rain from the terrace comes down in its own pipes to a recharge pit near the borewell, so that it soaks back into the ground. It does not go into the septic tank drain in this sketch.",
    src: "sample",
  },
};

const KINDS = Object.keys(PIPES) as Kind[];

export function PipeTracer() {
  const [kind, setKind] = useState<Kind>("soil");
  const sel = PIPES[kind];
  return (
    <Figure title="Trace the pipes" caption="Choose a kind of water, or tap a line. The routes are a sketch on the sample house; your plumbing drawing fixes the real ones.">
      <Segmented options={KINDS.map((k) => ({ value: k, label: PIPES[k].label }))} value={kind} onChange={setKind} size="sm" />
      <HousePlan width={320} plot site={["gate", "sump", "borewell", "septic", "stair"]} ariaLabel={`Plan of the plot with the ${sel.label} pipes lit`}>
        <rect x={1} y={32.25} width={5} height={4} fill="#dbeafe" stroke={C.blue} strokeWidth={0.15} />
        <text x={3.5} y={31.7} textAnchor="middle" fontSize={0.95} fill={C.blue}>
          Roof tank
        </text>
        <rect x={23.2} y={-12.7} width={3.3} height={3.3} fill="#ccfbf1" stroke={C.aqua} strokeWidth={0.15} />
        <text x={24.8} y={-8.2} textAnchor="middle" fontSize={0.95} fill={C.text}>
          Pit
        </text>
        {KINDS.map((k) =>
          PIPES[k].paths.map((p, i) => (
            <g key={`${k}${i}`} onClick={() => setKind(k)} className="cursor-pointer">
              <polyline points={p} fill="none" stroke="transparent" strokeWidth={1.6} />
              <polyline points={p} fill="none" stroke={PIPES[k].color} strokeWidth={k === kind ? 0.55 : 0.3} strokeOpacity={k === kind ? 1 : 0.2} />
            </g>
          )),
        )}
        {kind === "waste" && (
          <text x={-0.7} y={24.7} fontSize={0.95} fill={PIPES.waste.color}>
            to the drain
          </text>
        )}
        {kind === "soil" &&
          [21.75, 1, -11].map((y) => <rect key={y} x={-2.3} y={r2(y - 0.7)} width={1.4} height={1.4} fill="#ffffff" stroke={PIPES.soil.color} strokeWidth={0.25} />)}
      </HousePlan>
      <Narration>
        <strong style={{ color: sel.color }}>{sel.label}.</strong> {sel.text} <SrcChip src={sel.src} />
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. a day of water */

export function WaterDay() {
  const [people, setPeople] = useState(USERS);
  const [perHead, setPerHead] = useState(WATER_DEMAND.perHeadL.value);
  const [sump, setSump] = useState(SUMP_LITRES);
  const [tank, setTank] = useState(TANK.litres);

  const day = dailyWater(people, perHead);
  const sumpDays = sump / day;
  const tankDays = tank / day;
  const longest = Math.max(sumpDays, tankDays, 2);
  const low = perHead < WATER_DEMAND.perHeadL.value;

  return (
    <Figure
      title="A day of water"
      caption={`${WATER_DEMAND.perHeadL.cite} gives ${WATER_DEMAND.perHeadL.fullLow} to ${WATER_DEMAND.perHeadL.fullHigh} litres a head a day for a large town with flush toilets, and ${WATER_DEMAND.perHeadL.value} litres as its reduced figure. The sample house: ${USERS} people, a ${SUMP_LITRES.toLocaleString("en-IN")} litre sump, a ${TANK.litres.toLocaleString("en-IN")} litre tank.`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="People" value={people} onChange={setPeople} min={1} max={16} step={1} />
          <Slider label="Litres a head a day" value={perHead} onChange={setPerHead} min={100} max={250} step={5} />
          <Slider label="Sump" value={sump} onChange={setSump} min={500} max={6000} step={10} format={(v) => `${v} L`} />
          <Slider label="Roof tank" value={tank} onChange={setTank} min={500} max={3000} step={500} format={(v) => `${v} L`} />
        </ControlGrid>
      }
    >
      <Readouts cols={3}>
        <Readout label="One day's need" value={`${day.toLocaleString("en-IN")} L`} />
        <Readout label="Sump lasts" value={`${sumpDays.toFixed(sumpDays < 1 ? 2 : 1)} days`} />
        <Readout label="Tank lasts" value={`${tankDays.toFixed(tankDays < 1 ? 2 : 1)} days`} />
      </Readouts>
      <div className="my-3 space-y-2 text-xs text-zinc-600">
        {[
          { name: "Sump", days: sumpDays, color: C.blue },
          { name: "Roof tank", days: tankDays, color: C.aqua },
        ].map((b) => (
          <div key={b.name}>
            <div>{b.name}</div>
            <div className="h-4 w-full rounded bg-zinc-100">
              <div className="h-4 rounded" style={{ width: `${((b.days / longest) * 100).toFixed(2)}%`, backgroundColor: b.color }} />
            </div>
          </div>
        ))}
      </div>
      <Narration>
        <strong style={{ color: sumpDays >= 1 ? C.green : C.red }}>
          {sumpDays >= 1 ? "The sump holds a day's need or more, as one guide says it usually does." : "The sump holds less than one day's need. One guide says it usually holds a day's need or more."}
        </strong>{" "}
        {tankDays < 1 ? "The tank has to be filled more than once a day." : "A full tank covers at least one day."}
        {low ? ` You are planning below ${WATER_DEMAND.perHeadL.value} litres a head, the standard's reduced figure.` : ""}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. pressure at the tap */

const STAND_FT = LEVELS.tankBase - LEVELS.roof;

export function TapPressure() {
  const [stand, setStand] = useState(STAND_FT);
  const [tap, setTap] = useState(SHOWER_HEAD_FT);
  const [floor, setFloor] = useState<"ground" | "first">("first");

  const base = LEVELS.roof + stand;
  const bar = (floorLevel: number) => headBar(ftToM(base - (floorLevel + tap)));
  const first = bar(LEVELS.firstFloor);
  const ground = bar(LEVELS.floor);
  const chosen = floor === "first" ? first : ground;
  const tapLevel = (floor === "first" ? LEVELS.firstFloor : LEVELS.floor) + tap;
  const heightFt = base - tapLevel;

  return (
    <Figure
      title="Pressure at the tap"
      caption={`Height is measured from the bottom of the tank, the weakest case (a nearly empty tank). The shower head ${ftIn(SHOWER_HEAD_FT)} above its floor is an assumption for these sums. The pipe drawn is a sketch (your plumbing drawing decides), and the columns and footings are an illustration.`}
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="Which floor"
            options={[
              { value: "first", label: "First floor" },
              { value: "ground", label: "Ground floor" },
            ]}
            value={floor}
            onChange={setFloor}
          />
          <Slider label="Tank bottom above the roof" value={stand} onChange={setStand} min={0} max={3.5} step={0.5} format={(v) => ftIn(v)} />
          <Slider label="Tap or shower above its floor" value={tap} onChange={setTap} min={1.5} max={7} step={0.5} format={(v) => ftIn(v)} />
        </ControlGrid>
      }
    >
      <HouseSection upTo={9} ariaLabel="Cut through the house with the roof tank and one shower">
        <rect x={1.8} y={sectionY(base + 2.5)} width={4.4} height={2.5} rx={0.4} fill="#374151" />
        <rect x={1.8} y={sectionY(base)} width={4.4} height={r2(Math.max(stand, 0.05))} fill="#8b95a1" />
        <line x1={3} y1={sectionY(base)} x2={3} y2={sectionY(tapLevel)} stroke={C.blue} strokeWidth={0.3} />
        <circle cx={3} cy={sectionY(tapLevel)} r={0.55} fill={C.orange} />
        <line x1={7.5} y1={sectionY(base)} x2={7.5} y2={sectionY(tapLevel)} stroke={C.ink} strokeWidth={0.12} />
        <text x={8} y={r2((sectionY(base) + sectionY(tapLevel)) / 2 + 0.4)} fontSize={1.4} fontWeight={700} fill={C.ink}>
          {ftIn(heightFt)}
        </text>
      </HouseSection>
      <Readouts cols={2}>
        <Readout label="First floor" value={`${first.toFixed(2)} bar`} color={floor === "first" ? C.orange : undefined} />
        <Readout label="Ground floor" value={`${ground.toFixed(2)} bar`} color={floor === "ground" ? C.orange : undefined} />
      </Readouts>
      <Narration>
        {ftIn(heightFt)} is {ftToM(heightFt).toFixed(2)} m, so this point gets <strong>{chosen.toFixed(2)} bar</strong>.{" "}
        {floor === "first"
          ? `It is the weakest floor: the ground floor has ${(ground / first).toFixed(1)} times as much. Check what your shower and geyser need on their leaflets before you fix the tank height.`
          : "The ground floor is farther below the tank, so it has more pressure than the floor above."}
      </Narration>
    </Figure>
  );
}
