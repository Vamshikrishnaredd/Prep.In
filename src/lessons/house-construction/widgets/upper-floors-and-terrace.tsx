"use client";

import { useState, type ReactNode } from "react";
import { HousePlan } from "@/components/build/house-plan";
import { HouseSection, SECTION_STAGES, type SectionPart } from "@/components/build/house-section";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { SQFT_PER_M2, TERRACE, WATER_DEMAND, dailyWater, fallMm, ftToM, headBar, mmToIn, tankWeightKg } from "@/lib/build/rules";
import { HOUSE, LEVELS, SHOWER_HEAD_FT, STRUCT_NOTE, TANK, USERS } from "@/lib/build/sample";
import { FIT_COLOR, FIT_LABEL, ftIn, type Fit } from "@/lib/vastu/rules";

const r2 = (v: number) => Math.round(v * 100) / 100;
/** Inches to the nearest quarter. */
const quarterIn = (mm: number) => `${Math.round(mmToIn(mm) * 4) / 4} in`;

function Verdict({ fit, head, children }: { fit: Fit; head?: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 bg-zinc-50 px-3 py-2 text-sm leading-relaxed text-zinc-700" style={{ borderColor: FIT_COLOR[fit] }} aria-live="polite">
      <strong style={{ color: fit === "ok" ? "#8a5d00" : FIT_COLOR[fit] }}>{head ?? FIT_LABEL[fit]}. </strong>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ 1. the upper half of the house */

const UPPER: { stage: number; parts: SectionPart[]; text: string; check: string }[] = [
  { stage: 6, parts: ["gslab"], text: "The first slab and its beams are poured. It is the roof of the ground floor and the floor of the next one.", check: "Do not let anyone pull the props out before the standard's times." },
  { stage: 7, parts: ["fcol"], text: "First-floor columns go up on the same lines as the ones below. Their bars are lapped (overlapped and tied) to the bars coming up from below.", check: "Each upper column stands exactly over the lower one. Laps are away from the floor." },
  { stage: 8, parts: ["roof"], text: "Roof beams and the roof slab: the same cycle of mould, steel, pour and curing again.", check: "Any props left under the slab below must safely carry the load of this work. Ask the engineer." },
  { stage: 9, parts: ["walls"], text: "Walls, sills and lintels fill the frame. The next lesson is about this stage.", check: "In a concrete frame the walls come after the frame." },
  { stage: 10, parts: ["parapet", "tank"], text: "The house is closed at the top: the parapet wall, waterproofing, and the water tank on a raised platform.", check: "The engineer must already know the tank's size and place." },
];

export function HouseGrowsUpper() {
  const [i, setI] = useState(0);
  const s = UPPER[i];
  return (
    <Figure
      title="The house grows: upper half"
      caption={<>Step forward and back. The new part is orange. Faint dashed shapes are still to come. {STRUCT_NOTE}</>}
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>
              Back
            </Button>
            <span className="text-[13px] font-medium text-zinc-600">
              {i + 1} of {UPPER.length}
            </span>
            <Button size="sm" onClick={() => setI(Math.min(UPPER.length - 1, i + 1))} disabled={i === UPPER.length - 1}>
              Next
            </Button>
          </div>
          <Narration>
            <strong>{SECTION_STAGES[s.stage].label}.</strong> {s.text}
          </Narration>
          <Verdict fit="good" head="You check">
            {s.check}
          </Verdict>
        </div>
      }
    >
      <HouseSection upTo={s.stage} highlight={s.parts} ghost />
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. which way does the rain run? */

interface Outlet {
  id: string;
  name: string;
  /** House coordinates in feet. */
  x: number;
  y: number;
  fit: Fit;
}

const OUTLETS: Outlet[] = [
  { id: "NW", name: "north-west corner", x: 0, y: 0, fit: "ok" },
  { id: "N", name: "north side", x: HOUSE.w / 2, y: 0, fit: "ok" },
  { id: "NE", name: "north-east corner", x: HOUSE.w, y: 0, fit: "best" },
  { id: "W", name: "west side", x: 0, y: HOUSE.d / 2, fit: "ok" },
  { id: "E", name: "east side", x: HOUSE.w, y: HOUSE.d / 2, fit: "ok" },
  { id: "SW", name: "south-west corner", x: 0, y: HOUSE.d, fit: "ok" },
  { id: "S", name: "south side", x: HOUSE.w / 2, y: HOUSE.d, fit: "ok" },
  { id: "SE", name: "south-east corner", x: HOUSE.w, y: HOUSE.d, fit: "ok" },
];

const CORNERS: [number, number][] = [
  [0, 0],
  [HOUSE.w, 0],
  [0, HOUSE.d],
  [HOUSE.w, HOUSE.d],
];

const SLOPES = [
  { value: 0, label: "Flat" },
  { value: 200, label: "1 in 200" },
  { value: TERRACE.fall.low, label: `1 in ${TERRACE.fall.low}` },
  { value: TERRACE.fall.high, label: `1 in ${TERRACE.fall.high}` },
  { value: 30, label: "1 in 30" },
];

const ROOF_M2 = (HOUSE.w * HOUSE.d) / SQFT_PER_M2;
const OUTLETS_LOW = Math.max(2, Math.ceil(ROOF_M2 / 50));
const OUTLETS_HIGH = Math.max(2, Math.ceil(ROOF_M2 / 40));

export function RainRun() {
  const [id, setId] = useState("SW");
  const [oneIn, setOneIn] = useState(0);
  const out = OUTLETS.find((o) => o.id === id) ?? OUTLETS[0];
  const far = CORNERS.reduce((best, c) => (Math.hypot(c[0] - out.x, c[1] - out.y) > Math.hypot(best[0] - out.x, best[1] - out.y) ? c : best), CORNERS[0]);
  const runFt = Math.hypot(far[0] - out.x, far[1] - out.y);
  const mm = oneIn === 0 ? 0 : fallMm(ftToM(runFt), oneIn);
  const slopeOk = oneIn >= TERRACE.fall.high && oneIn <= TERRACE.fall.low;
  // the arrow runs from the farthest corner to the pipe, drawn a little inside the roof
  const inset = (x: number, y: number): [number, number] => [r2(Math.min(HOUSE.w - 1.6, Math.max(1.6, x))), r2(Math.min(HOUSE.d - 1.6, Math.max(1.6, y)))];
  const a = inset(far[0], far[1]);
  const b = inset(out.x, out.y);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const tip = (d: number) => `${r2(b[0] - 2.2 * Math.cos(ang + d))},${r2(b[1] - 2.2 * Math.sin(ang + d))}`;
  return (
    <Figure
      title="Which way does the rain run?"
      caption="This is the roof seen from above, north up. Tap a dot to put the rainwater pipe there, then pick a slope. The arrow starts at the corner farthest from the pipe."
      controls={
        <div className="space-y-3">
          <Segmented label="Slope of the finished surface" size="sm" options={SLOPES} value={oneIn} onChange={setOneIn} />
          <Readouts cols={3}>
            <Readout label="Longest run" value={ftIn(runFt)} sub="far corner to pipe" />
            <Readout label="Fall it gives" value={`${Math.round(mm)} mm`} sub={`about ${quarterIn(mm)}`} />
            <Readout label="Roof area" value={`${Math.round(ROOF_M2)} m²`} sub={`pipes: ${OUTLETS_LOW === OUTLETS_HIGH ? OUTLETS_LOW : `${OUTLETS_LOW} to ${OUTLETS_HIGH}`} or more (one guide)`} />
          </Readouts>
          <Verdict fit={oneIn === 0 ? "never" : slopeOk ? "best" : "avoid"} head={oneIn === 0 ? "Flat: water stays" : slopeOk ? "Within one guide's range" : oneIn > TERRACE.fall.low ? "Flatter than one guide gives" : "Steeper than one guide gives"}>
            One guide gives about 1 in {TERRACE.fall.low} to 1 in {TERRACE.fall.high}.
          </Verdict>
          <Verdict fit={out.fit} head={`Vastu, ${out.name}: ${out.fit === "best" ? "what two books ask" : "not the corner two books name"}`}>
            {out.fit === "best" && "The terrace falls from the south-west towards the north-east (two present-day books). Answers on forums are split."}
            {out.fit === "ok" && "Two present-day books ask for the fall towards the north-east; answers on forums are split. The fall and the pipes are made where the roof can drain."}
          </Verdict>
        </div>
      }
    >
      <HousePlan width={270} rooms={false} walls={false} ariaLabel="The roof of the sample house seen from above, with places for the rainwater pipe">
        {oneIn > 0 && (
          <g stroke="#2370cd" strokeWidth={0.3} fill="#2370cd">
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
            <polygon points={`${b[0]},${b[1]} ${tip(0.4)} ${tip(-0.4)}`} strokeWidth={0.05} />
          </g>
        )}
        {OUTLETS.map((o) => {
          const [x, y] = inset(o.x, o.y);
          const on = o.id === id;
          return (
            <g key={o.id} onClick={() => setId(o.id)} className="cursor-pointer" role="button" aria-label={`Pipe at the ${o.name}`}>
              <circle cx={x} cy={y} r={2.3} fill="transparent" />
              <circle cx={x} cy={y} r={1.3} fill={on ? FIT_COLOR[o.fit] : "#ffffff"} stroke={on ? "#18181b" : "#71717a"} strokeWidth={0.2} />
              <text x={x} y={r2(y + 0.35)} textAnchor="middle" fontSize={1} fontWeight={700} fill={on ? "#ffffff" : "#3f3f46"}>
                {o.id}
              </text>
            </g>
          );
        })}
      </HousePlan>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. where on the roof? */

type Thing = "tank" | "head";
const PARTS = ["NW", "N", "NE", "W", "C", "E", "SW", "S", "SE"] as const;
type Part = (typeof PARTS)[number];
const PART_NAME: Record<Part, string> = { NW: "North-west", N: "North", NE: "North-east", W: "West", C: "Centre", E: "East", SW: "South-west", S: "South", SE: "South-east" };

/** The tank: present-day guides and a Telugu page. The head room: the inside-staircase rule applied to it. */
const PLACE: Record<Thing, Record<Part, Fit>> = {
  tank: { NW: "avoid", N: "avoid", NE: "never", W: "best", C: "avoid", E: "avoid", SW: "best", S: "good", SE: "avoid" },
  head: { NW: "avoid", N: "avoid", NE: "never", W: "good", C: "never", E: "avoid", SW: "good", S: "good", SE: "avoid" },
};

function placeText(thing: Thing, part: Part): string {
  const fit = PLACE[thing][part];
  if (thing === "tank") {
    if (part === "SW") return "South-west or west is the first choice for the tank. The sample house puts it here.";
    if (part === "W") return "South-west or west is the first choice for the tank.";
    if (fit === "good") return "The south is the second choice.";
    if (fit === "never") return "The tank is never put over the north-east.";
    if (part === "NW") return "One guide allows a small tank here, another counts it a defect.";
    return "No source that was read puts the tank here.";
  }
  if (fit === "good") return "The inside-staircase rule names the south, west and south-west.";
  if (fit === "never") return "The inside-staircase rule rules out the north-east and the centre.";
  return "The inside-staircase rule does not name this part. Ask your consultant.";
}

export function RoofPlace() {
  const [thing, setThing] = useState<Thing>("tank");
  const [part, setPart] = useState<Part>("NE");
  const w = HOUSE.w / 3;
  const d = HOUSE.d / 3;
  const fit = PLACE[thing][part];
  return (
    <Figure
      title="Where on the roof?"
      caption="The roof from above in nine parts, north up. Choose what you are placing, then tap a part. The tank rule is from most present-day guides and a Telugu page. We have no separate rule for the stair-head room, so for a stair inside the house we apply the inside-staircase rule (most guides and Telugu columns) to it: that is our own reading. The sample house's stair is outside, so its stair-head room is not on this roof: it stands over the staircase, at the north-west of the front."
      controls={
        <div className="space-y-3">
          <Segmented
            label="What are you placing?"
            options={[
              { value: "tank", label: "Water tank" },
              { value: "head", label: "Inside stair-head room" },
            ]}
            value={thing}
            onChange={(v) => setThing(v as Thing)}
          />
          <Verdict fit={fit} head={`${PART_NAME[part]}: ${thing === "tank" && part === "NW" ? "sources disagree" : fit === "avoid" ? "not named" : FIT_LABEL[fit].toLowerCase()}`}>
            {placeText(thing, part)}
          </Verdict>
        </div>
      }
    >
      <HousePlan width={270} rooms={false} walls={false} ariaLabel="The roof of the sample house in nine parts">
        {PARTS.map((p, i) => {
          const x = r2((i % 3) * w);
          const y = r2(Math.floor(i / 3) * d);
          const on = p === part;
          return (
            <g key={p} onClick={() => setPart(p)} className="cursor-pointer" role="button" aria-label={PART_NAME[p]}>
              <rect x={x} y={y} width={r2(w)} height={r2(d)} fill={on ? FIT_COLOR[PLACE[thing][p]] : "#f4f4f5"} fillOpacity={on ? 0.45 : 0.6} stroke="#71717a" strokeWidth={on ? 0.3 : 0.1} />
              <text x={r2(x + w / 2)} y={r2(y + d / 2 + 0.4)} textAnchor="middle" fontSize={1.3} fontWeight={700} fill="#27272a">
                {p === "C" ? "Centre" : p}
              </text>
              {on && (
                <text x={r2(x + w / 2)} y={r2(y + d / 2 + 2.4)} textAnchor="middle" fontSize={1.1} fill="#27272a">
                  {thing === "tank" ? "tank" : "stair room"}
                </text>
              )}
            </g>
          );
        })}
      </HousePlan>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. weight and pressure */

const PLATFORM = LEVELS.tankBase - LEVELS.roof;
const PX = 7;
const LAND = 270;
const py = (level: number) => r2(LAND - level * PX);

export function TankPressure() {
  const [litres, setLitres] = useState(TANK.litres);
  const [platform, setPlatform] = useState(PLATFORM);
  const kg = tankWeightKg(litres);
  const base = LEVELS.roof + platform;
  const shower = LEVELS.firstFloor + SHOWER_HEAD_FT;
  const upFt = base - shower;
  const upBar = headBar(ftToM(upFt));
  const downBar = headBar(ftToM(base - (LEVELS.floor + SHOWER_HEAD_FT)));
  const perDay = dailyWater(USERS);
  const tankH = r2(14 + (litres / 3000) * 30);
  return (
    <Figure
      title="Weight and pressure"
      caption={`Move both sliders. Pressure is worked out from the tank base down to a shower head taken as ${ftIn(SHOWER_HEAD_FT)} above its floor. It is the height alone, with no loss in the pipes.`}
      controls={
        <div className="space-y-3">
          <Slider label="Water in the tank" value={litres} onChange={setLitres} min={500} max={3000} step={250} format={(v) => `${v.toLocaleString("en-IN")} litres`} />
          <Slider label="Tank base above the roof" value={platform} onChange={setPlatform} min={0} max={6} step={0.5} format={(v) => ftIn(v)} />
          <Readouts cols={2}>
            <Readout label="Water weighs" value={`${kg.toLocaleString("en-IN")} kg`} sub={`${kg / 1000} ${kg === 1000 ? "tonne" : "tonnes"}, full`} />
            <Readout label="Lasts" value={`${(litres / perDay).toFixed(1)} days`} sub={`${USERS} people × ${WATER_DEMAND.perHeadL.value} L a day (${WATER_DEMAND.perHeadL.cite})`} />
            <Readout label="First-floor shower" value={`${upBar.toFixed(2)} bar`} sub={`${ftIn(upFt)} of height`} />
            <Readout label="Ground-floor shower" value={`${downBar.toFixed(2)} bar`} sub="one floor lower" />
          </Readouts>
          <Verdict
            fit={litres > TANK.litres ? "avoid" : "good"}
            head={litres > TANK.litres ? "Tell the engineer first" : litres === TANK.litres ? "The sample house tank" : "Lighter than the sample tank"}
          >
            {litres > TANK.litres
              ? `That is ${(litres - TANK.litres).toLocaleString("en-IN")} kg more water than a ${TANK.litres.toLocaleString("en-IN")} litre design. A roof designed for the smaller tank was not designed for this.`
              : "The size still has to be given to the engineer before the roof is designed."}
          </Verdict>
        </div>
      }
    >
      <svg viewBox="0 0 340 290" width={340} height={290} role="img" aria-label="The tank on its platform above the roof, and the height down to a first-floor shower" className="mx-auto block h-auto max-w-full select-none">
        <rect x={0} y={LAND} width={340} height={20} fill="#e9dcc6" />
        {[
          { level: LEVELS.floor, name: "Ground floor" },
          { level: LEVELS.firstFloor, name: "First floor" },
          { level: LEVELS.roof, name: "Roof" },
        ].map((l) => (
          <g key={l.name}>
            <rect x={20} y={py(l.level)} width={220} height={4} fill="#8b95a1" />
            <text x={244} y={r2(py(l.level) + 6)} fontSize={11} fill="#52525b">
              {l.name} {ftIn(l.level)}
            </text>
          </g>
        ))}
        {/* platform and tank */}
        <rect x={52} y={py(base)} width={6} height={r2(platform * PX)} fill="#8b95a1" />
        <rect x={104} y={py(base)} width={6} height={r2(platform * PX)} fill="#8b95a1" />
        <rect x={46} y={r2(py(base) - 3)} width={70} height={3} fill="#8b95a1" />
        <rect x={52} y={r2(py(base) - 3 - tankH)} width={58} height={tankH} rx={5} fill="#374151" />
        <text x={81} y={r2(py(base) - 3 - tankH / 2 + 4)} textAnchor="middle" fontSize={11} fill="#ffffff">
          {litres} L
        </text>
        {/* pipe down to the shower */}
        <path d={`M110 ${r2(py(base) - 5)} H150 V${py(shower)} H176`} fill="none" stroke="#2370cd" strokeWidth={2.5} />
        <circle cx={180} cy={py(shower)} r={5} fill="#2370cd" />
        <text x={180} y={r2(py(shower) + 18)} textAnchor="middle" fontSize={11} fill="#2370cd">
          shower
        </text>
        <g stroke="#e8590c" strokeWidth={1.5}>
          <line x1={200} y1={py(base)} x2={200} y2={py(shower)} />
          <line x1={194} y1={py(base)} x2={206} y2={py(base)} />
          <line x1={194} y1={py(shower)} x2={206} y2={py(shower)} />
        </g>
        <text x={210} y={r2((py(base) + py(shower)) / 2 + 4)} fontSize={12} fontWeight={700} fill="#c2410c">
          {ftIn(upFt)}
        </text>
      </svg>
    </Figure>
  );
}
