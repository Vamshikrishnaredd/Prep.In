"use client";

import { useState } from "react";
import { HousePlan } from "@/components/build/house-plan";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { CEMENT_STORE, CFT_PER_M3, EXCAVATION, STEEL_RULES, WATER_DEMAND, bermWidth, dailyWater, mToFt } from "@/lib/build/rules";
import { HOUSE, PLOT, SUMP_LITRES, USERS } from "@/lib/build/sample";
import { FIT_COLOR, FIT_LABEL, ftIn, type Fit } from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";

const r2 = (v: number) => Math.round(v * 100) / 100;
const litres = (v: number) => Math.round(v).toLocaleString("en-US");

/* ------------------------------------------------------------------ 1. lay out the yard */

type Item = "cement" | "sand" | "steel";

/** The storage rule for bars, found by its clause so that a change in the table's order cannot swap it. */
const STEEL_OFF_GROUND = STEEL_RULES.find((r) => r.cite?.includes("4.13.2")) ?? STEEL_RULES[0];

const ITEMS: { value: Item; label: string; mark: string; care: string }[] = [
  { value: "cement", label: "Cement shed", mark: "C", care: `${CEMENT_STORE.rules[0]} ${CEMENT_STORE.rules[1]} (${CEMENT_STORE.cite})` },
  { value: "sand", label: "Sand heap", mark: "Sa", care: "Keep it on clean, hard ground, so mud does not get mixed into it." },
  { value: "steel", label: "Steel stack", mark: "St", care: `${STEEL_OFF_GROUND.rule} (${STEEL_OFF_GROUND.cite})` },
];

/** The nine parts of the plot, row by row from the north, west to east. */
const NINTHS: { zone: Zone; name: string }[] = [
  { zone: "NW", name: "North-west" },
  { zone: "N", name: "North" },
  { zone: "NE", name: "North-east" },
  { zone: "W", name: "West" },
  { zone: "C", name: "Centre" },
  { zone: "E", name: "East" },
  { zone: "SW", name: "South-west" },
  { zone: "S", name: "South" },
  { zone: "SE", name: "South-east" },
];

/** A Vastu source speaks of sand (with bricks and stone), not of cement or steel. `null`: no rule was read. */
function stockFit(item: Item, z: Zone): Fit | null {
  if (item !== "sand") return z === "NE" ? "avoid" : null;
  if (z === "NE") return "never";
  if (z === "N") return "avoid";
  if (z === "SW") return "best";
  if (z === "S" || z === "W") return "good";
  return "ok";
}

const fitColor = (f: Fit | null) => (f ? FIT_COLOR[f] : "#71717a");

/** On the sample plot only the front row of ninths is open yard. */
const hasRoom = (z: Zone) => z === "NW" || z === "N" || z === "NE";

export function YardLayout() {
  const [item, setItem] = useState<Item>("cement");
  const [placed, setPlaced] = useState<Partial<Record<Item, Zone>>>({});
  const cw = PLOT.w / 3;
  const cd = PLOT.d / 3;
  const zone = placed[item];
  const current = ITEMS.find((i) => i.value === item) ?? ITEMS[0];
  const name = NINTHS.find((n) => n.zone === zone)?.name;
  const fit = zone ? stockFit(item, zone) : undefined;

  const place = (z: Zone) => setPlaced((p) => ({ ...p, [item]: z }));

  return (
    <Figure
      title="Lay out the yard"
      caption="Choose a thing, then tap a part of the plot. The plot is cut into nine equal parts, north at the top. For sand: Telugu columns of one newspaper name the south-west and keep it out of the north-east and north; a note from the Vastu track also gives south and west. Calling the other parts acceptable, and keeping cement and steel out of the north-east, are this lesson's own working."
      controls={<Segmented label="What are you placing?" options={ITEMS.map((i) => ({ value: i.value, label: i.label }))} value={item} onChange={setItem} />}
    >
      <HousePlan plot site rooms={false} width={300} ariaLabel="The sample plot cut into nine parts: tap a part to place the chosen thing">
        {NINTHS.map((n, k) => {
          const x = -HOUSE.x + (k % 3) * cw;
          const y = -HOUSE.y + Math.floor(k / 3) * cd;
          const on = zone === n.zone;
          return (
            <g key={n.zone}>
              <rect
                x={r2(x)}
                y={r2(y)}
                width={r2(cw)}
                height={r2(cd)}
                fill={on ? fitColor(stockFit(item, n.zone)) : "#ffffff"}
                fillOpacity={on ? 0.28 : 0}
                stroke={C.faint}
                strokeWidth={0.12}
                strokeDasharray="0.6 0.4"
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${n.name} part of the plot`}
                onClick={() => place(n.zone)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    place(n.zone);
                  }
                }}
              />
              <text x={r2(x + 0.5)} y={r2(y + cd - 0.6)} fontSize={1.2} fontWeight={700} fill={C.muted} pointerEvents="none">
                {n.zone === "C" ? "Centre" : n.zone}
              </text>
            </g>
          );
        })}
        {ITEMS.map((it, j) => {
          const z = placed[it.value];
          if (!z) return null;
          const k = NINTHS.findIndex((n) => n.zone === z);
          const x = -HOUSE.x + (k % 3) * cw + 2.2 + j * 2.8;
          const y = -HOUSE.y + Math.floor(k / 3) * cd + 10.5;
          return (
            <g key={it.value} pointerEvents="none">
              <circle cx={r2(x)} cy={r2(y)} r={1.3} fill={fitColor(stockFit(it.value, z))} stroke="#ffffff" strokeWidth={0.2} />
              <text x={r2(x)} y={r2(y + 0.45)} textAnchor="middle" fontSize={1.2} fontWeight={700} fill="#ffffff">
                {it.mark}
              </text>
            </g>
          );
        })}
      </HousePlan>

      <Readouts cols={2}>
        <Readout label="Verdict" value={!zone ? "Tap a part" : fit ? FIT_LABEL[fit] : "No Vastu rule read"} color={zone ? fitColor(fit ?? null) : undefined} sub={name} />
        <Readout label="Room on this plot" value={zone ? (hasRoom(zone) ? "Front yard" : "No") : "–"} sub={zone ? (hasRoom(zone) ? "open space in front" : "house or a narrow strip") : undefined} />
      </Readouts>

      <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700" aria-live="polite">
        {!zone && <p>Nothing placed yet. Try the north-east first and read what happens.</p>}
        {zone === "NE" && (
          <p>
            {item === "sand" ? (
              <>
                <strong>Never here.</strong> Telugu columns of one newspaper keep sand, bricks and stone out of the north-east.{" "}
              </>
            ) : (
              <>
                <strong>Better not.</strong> This is the lesson&apos;s own advice, not a Vastu rule that was read.{" "}
              </>
            )}
            The sump and borewell are there. Move the {current.label.toLowerCase()}.
          </p>
        )}
        {zone && zone !== "NE" && !hasRoom(zone) && (
          <p>
            {fit === "best" || fit === "good" ? <strong>A Vastu source names this side, but it does not fit here. </strong> : <strong>It does not fit here. </strong>}
            The house covers most of this part. The side open spaces are too narrow for stock. Use the front yard.
          </p>
        )}
        {zone === "N" && item === "sand" && (
          <p>
            <strong>Avoid.</strong> Telugu columns of one newspaper keep sand, bricks and stone out of the north as well as the north-east. Try the north-west.
          </p>
        )}
        {(zone === "NW" || (zone === "N" && item !== "sand")) && (
          <p>
            <strong>Workable.</strong>{" "}
            {item === "sand"
              ? "The same columns store sand in the south-west. That side is under the house here, so the front yard is used."
              : "No source that was read says where cement or steel goes. The front yard has the room."}{" "}
            Keep clear of the septic tank, the staircase and the car space shown on the plan when their work starts.
          </p>
        )}
        {zone && <p className="mt-2 text-zinc-600">{current.care}</p>}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. how big a sump? */

/** 1 cubic foot holds about 28.3 litres. */
const L_PER_CFT = 1000 / CFT_PER_M3;

export function SumpSizer() {
  const [people, setPeople] = useState(USERS);
  const [days, setDays] = useState(1);
  const [depth, setDepth] = useState(4);
  const need = dailyWater(people) * days;
  const cft = need / L_PER_CFT;
  const side = Math.sqrt(cft / depth);
  const berm = bermWidth(depth);
  const deepFrom = mToFt(EXCAVATION.deep.overM);
  const deep = depth > deepFrom;
  const sampleDays = SUMP_LITRES / dailyWater(people);
  const enough = SUMP_LITRES >= need;

  const s = 19;
  const ground = 30;
  const left = 14;
  const w = side * s;
  const h = depth * s;
  const heapX = left + w + berm * s;

  return (
    <Figure
      title="How big a sump?"
      caption={`Each person is taken to need ${WATER_DEMAND.perHeadL.value} litres a day, the reduced figure of ${WATER_DEMAND.perHeadL.cite}; its full figure for a large town is ${WATER_DEMAND.perHeadL.fullLow} to ${WATER_DEMAND.perHeadL.fullHigh} litres. Change the numbers and read the inside size.`}
      controls={
        <ControlGrid cols={3}>
          <Slider label="People" value={people} onChange={setPeople} min={2} max={16} step={1} />
          <Slider label="Days of water stored" value={days} onChange={setDays} min={1} max={3} step={0.5} />
          <Slider label="Water depth" value={depth} onChange={setDepth} min={3} max={8} step={0.5} format={(v) => ftIn(v)} />
        </ControlGrid>
      }
    >
      <svg viewBox={`0 0 320 ${ground + 8 * s + 14}`} className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label="A cut through the sump pit, with the dug soil kept back from the edge">
        <rect x={0} y={ground} width={320} height={8 * s + 14} fill="#e9dcc6" />
        <rect x={left} y={ground} width={r2(w)} height={r2(h)} fill="#bfdbfe" stroke="#1d4ed8" strokeWidth={2} />
        <path d={`M ${r2(heapX)} ${ground} L ${r2(heapX + 28)} ${ground - 22} L ${r2(Math.min(318, heapX + 56))} ${ground} Z`} fill="#a98e63" />
        <line x1={r2(left + w)} y1={ground - 6} x2={r2(heapX)} y2={ground - 6} stroke={C.ink} strokeWidth={1.5} />
        <line x1={r2(left + w)} y1={ground - 10} x2={r2(left + w)} y2={ground - 2} stroke={C.ink} strokeWidth={1.5} />
        <line x1={r2(heapX)} y1={ground - 10} x2={r2(heapX)} y2={ground - 2} stroke={C.ink} strokeWidth={1.5} />
        <text x={r2(left + w + (berm * s) / 2)} y={ground - 14} textAnchor="middle" fontSize={12} fill={C.ink}>
          {`${ftIn(berm)}+`}
        </text>
        <text x={r2(left + w + 6)} y={r2(ground + h / 2 + 4)} fontSize={12} fill={C.ink}>
          {`depth ${ftIn(depth)}`}
        </text>
      </svg>

      <Readouts cols={3}>
        <Readout label="Water to store" value={`${litres(need)} L`} sub={`${people} people × ${WATER_DEMAND.perHeadL.value} L × ${days} day${days === 1 ? "" : "s"}`} />
        <Readout label="Inside, if square" value={`${ftIn(side)} × ${ftIn(side)}`} sub={`${cft.toFixed(1)} cu ft, ${ftIn(depth)} deep`} />
        <Readout label="Soil stays back" value={`${ftIn(berm)} or more`} sub="a third of the water depth; the pit is deeper" />
      </Readouts>

      <div className="mt-3 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700" aria-live="polite">
        <p>
          <strong style={{ color: enough ? FIT_COLOR.best : FIT_COLOR.avoid }}>{enough ? "The sample sump is enough for this. " : "The sample sump is too small for this. "}</strong>
          It holds {litres(SUMP_LITRES)} litres: about {sampleDays.toFixed(1)} days for {people} people.
        </p>
        <p>
          {deep
            ? `A pit this deep is more than 1.5 m (${ftIn(deepFrom)}): its sides are shored or sloped back (${EXCAVATION.deep.cite}).`
            : `The water depth is 1.5 m (${ftIn(deepFrom)}) or less. The pit is dug deeper than the water, for the floor, so check its real depth.`}
        </p>
        <p className="text-zinc-600">The pit is bigger than the inside size, because the floor and walls take room too. The engineer designs them.</p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. compound wall heights */

export function WallHeights() {
  const [n, setN] = useState(5);
  const [e, setE] = useState(5);
  const [s, setS] = useState(5);
  const [w, setW] = useState(4.5);
  const walls = [
    { key: "N", name: "North", v: n, set: setN },
    { key: "E", name: "East", v: e, set: setE },
    { key: "S", name: "South", v: s, set: setS },
    { key: "W", name: "West", v: w, set: setW },
  ];
  const lowHigh = Math.max(n, e);
  const bad = [
    { name: "south", v: s },
    { name: "west", v: w },
  ].filter((x) => x.v < lowHigh);
  const pass = bad.length === 0;
  const equal = pass && Math.min(s, w) === lowHigh;

  return (
    <Figure
      title="Compound wall heights"
      caption="Set the height on each side. Telugu practice asks for the south and west walls to be higher than the north and east walls."
      controls={
        <ControlGrid cols={4}>
          {walls.map((x) => (
            <Slider key={x.key} label={x.name} value={x.v} onChange={x.set} min={3} max={8} step={0.5} format={(v) => ftIn(v)} />
          ))}
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 320 190" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label="Heights of the compound wall on the north, east, south and west sides">
        <line x1={0} y1={160} x2={320} y2={160} stroke={C.muted} strokeWidth={2} />
        {walls.map((x, i) => {
          const h = x.v * 17;
          const low = (x.key === "S" || x.key === "W") && x.v < lowHigh;
          return (
            <g key={x.key}>
              <rect x={20 + i * 76} y={160 - h} width={52} height={h} rx={2} fill={low ? FIT_COLOR.avoid : x.key === "S" || x.key === "W" ? "#c9714d" : "#dba28a"} />
              <text x={46 + i * 76} y={152 - h} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>
                {ftIn(x.v)}
              </text>
              <text x={46 + i * 76} y={178} textAnchor="middle" fontSize={13} fill={C.muted}>
                {x.name}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700" aria-live="polite">
        <p>
          <strong style={{ color: !pass ? FIT_COLOR.avoid : equal ? FIT_COLOR.ok : FIT_COLOR.best }}>{!pass ? "Does not pass. " : equal ? "Not lower, but not higher. " : "Passes. "}</strong>
          {pass
            ? equal
              ? "No south or west wall is lower than the north and east, but at least one is only equal. The Telugu rule asks for higher."
              : "South and west are both higher than north and east."
            : `The ${bad.map((b) => b.name).join(" and ")} ${bad.length > 1 ? "walls are" : "wall is"} lower than ${ftIn(lowHigh)}, the tallest of north and east.`}
        </p>
        <p className="mt-2 text-zinc-600">These heights are only for trying the rule. Local building rules decide how high a compound wall may be.</p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. which comes first? */

type Job = "wall" | "shed" | "pits" | "water" | "power";

const JOBS: { id: Job; label: string; why: string }[] = [
  { id: "wall", label: "Compound wall", why: "A Telugu newspaper column says: before the house. One English guide builds only the south and west sides first. The wall also marks your boundary and guards the stock." },
  { id: "shed", label: "Cement shed", why: "Cement needs a dry, closed place on the day it arrives." },
  { id: "pits", label: "Digging the pits", why: "This begins the house itself. Water, power, shed and wall are ready before it." },
  { id: "water", label: "Borewell or sump", why: "A Telugu newspaper column says to sink the borewell in the north-east first, and to build with its water." },
  { id: "power", label: "Power connection", why: "A temporary connection runs the pump, the mixer and the vibrator." },
];

function placeOk(id: Job, pos: number): boolean {
  if (id === "water") return pos === 0;
  if (id === "pits") return pos === JOBS.length - 1;
  return pos > 0 && pos < JOBS.length - 1;
}

export function FirstWorks() {
  const [seq, setSeq] = useState<Job[]>([]);
  const right = seq.filter((id, i) => placeOk(id, i)).length;
  const done = seq.length === JOBS.length;

  return (
    <Figure title="Which comes first?" caption="Tap the five jobs in the order you would do them. Each one is checked as you place it.">
      <div className="flex flex-wrap justify-center gap-2">
        {JOBS.map((j) => (
          <Button key={j.id} variant="secondary" size="sm" disabled={seq.includes(j.id)} onClick={() => setSeq((q) => (q.includes(j.id) ? q : [...q, j.id]))}>
            {j.label}
          </Button>
        ))}
      </div>

      <ol className="mt-4 space-y-2" aria-live="polite">
        {JOBS.map((_, i) => {
          const job = JOBS.find((j) => j.id === seq[i]);
          const ok = job ? placeOk(job.id, i) : false;
          return (
            <li key={i} className="rounded-xl border border-zinc-200 bg-white p-3 text-sm" style={job ? { borderColor: ok ? FIT_COLOR.best : FIT_COLOR.avoid } : undefined}>
              <span className="font-semibold text-zinc-900">
                {i + 1}. {job ? job.label : "…"}
              </span>
              {job && (
                <>
                  <span className="ml-2 font-semibold" style={{ color: ok ? FIT_COLOR.best : FIT_COLOR.avoid }}>
                    {ok ? "✓ fits here" : "✗ not here"}
                  </span>
                  <span className="mt-1 block text-zinc-600">{job.why}</span>
                </>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-700">
        <span>
          {done
            ? right === JOBS.length
              ? "All five fit. Power, shed and wall may swap among themselves: no source read for this lesson fixes their order."
              : `${right} of ${JOBS.length} fit. Start again and move the red ones.`
            : `${seq.length} of ${JOBS.length} placed.`}
        </span>
        <span className="flex gap-2">
          <Button variant="ghost" size="sm" disabled={seq.length === 0} onClick={() => setSeq((q) => q.slice(0, -1))}>
            Undo
          </Button>
          <Button variant="ghost" size="sm" disabled={seq.length === 0} onClick={() => setSeq([])}>
            Start again
          </Button>
        </span>
      </div>
    </Figure>
  );
}
