"use client";

import { useState } from "react";
import { HousePlan, PlanKey } from "@/components/build/house-plan";
import { SrcChip } from "@/components/build/sources";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import {
  CFT_PER_M3,
  CUBES_PER_SAMPLE,
  CURING,
  EXPOSURE,
  PRE_POUR_CHECKS,
  RCC_WATER_PER_BAG_L,
  STRIP_NOTE,
  STRIP_TIMES,
  concreteMaterials,
  cubeSamples,
  curingDays,
  inToMm,
} from "@/lib/build/rules";
import { BEAMS, FURNITURE, ROOMS, STRUCT, STRUCT_NOTE, WALL_IN, WALL_OUT, HOUSE, clearSize, slabConcrete } from "@/lib/build/sample";
import { FIT_COLOR, ftIn } from "@/lib/vastu/rules";

/** Beams are 9 in wide (sample.ts). */
const HALF_BEAM = 9 / 12 / 2;

interface Box {
  x: number;
  y: number;
  w: number;
  d: number;
}

/** The beams that hang over a box, and by how many inches. */
function beamsOver(box: Box): { id: string; inches: number }[] {
  return BEAMS.flatMap((b) => {
    const x0 = Math.min(b.x1, b.x2) - HALF_BEAM;
    const x1 = Math.max(b.x1, b.x2) + HALF_BEAM;
    const y0 = Math.min(b.y1, b.y2) - HALF_BEAM;
    const y1 = Math.max(b.y1, b.y2) + HALF_BEAM;
    const ox = Math.min(x1, box.x + box.w) - Math.max(x0, box.x);
    const oy = Math.min(y1, box.y + box.d) - Math.max(y0, box.y);
    if (ox <= 0.02 || oy <= 0.02) return [];
    const across = b.x1 === b.x2 ? ox : oy;
    return [{ id: b.id.replace("e", "′"), inches: across * 12 }];
  });
}

/* ------------------------------------------------------------------ 1. bed and beams */

type BedRoomId = "nw" | "master";

/** Where the clear floor of a bedroom starts, inside its walls. */
function clearBox(id: BedRoomId): Box {
  const r = ROOMS.find((q) => q.id === id) ?? ROOMS[0];
  const size = clearSize(r);
  const x = r.x + (r.x === 0 ? WALL_OUT : WALL_IN / 2);
  const y = r.y + (r.y === 0 ? WALL_OUT : WALL_IN / 2);
  return { x, y, w: size.w, d: size.d };
}

function planSpot(id: BedRoomId) {
  const room = clearBox(id);
  const bed = FURNITURE.find((f) => f.room === id && f.type === "bed") ?? FURNITURE[0];
  return {
    room,
    bed,
    maxX: Math.floor((room.w - bed.w) * 12),
    maxY: Math.floor((room.d - bed.d) * 12),
    x: Math.max(0, Math.floor((bed.x - room.x) * 12)),
    y: Math.max(0, Math.floor((bed.y - room.y) * 12)),
  };
}

export function BeamBedCheck() {
  const [id, setId] = useState<BedRoomId>("nw");
  const [x, setX] = useState(() => planSpot("nw").x);
  const [y, setY] = useState(() => planSpot("nw").y);
  const [own, setOwn] = useState(false);
  const spot = planSpot(id);
  const bed: Box = { x: spot.room.x + x / 12, y: spot.room.y + y / 12, w: spot.bed.w, d: spot.bed.d };
  const over = beamsOver(bed);
  const color = over.length ? FIT_COLOR.never : FIT_COLOR.best;
  const pick = (next: BedRoomId) => {
    const s = planSpot(next);
    setId(next);
    setX(s.x);
    setY(s.y);
  };

  return (
    <Figure title="Is anything under a beam?" caption={`Slide the bed towards the east wall and watch the verdict. The bands on the plan are beams. ${STRUCT_NOTE}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          options={[
            { value: "nw", label: "Bedroom 2" },
            { value: "master", label: "Master bedroom" },
          ]}
          value={id}
          onChange={(v) => pick(v as BedRoomId)}
        />
        <Button variant="secondary" size="sm" onClick={() => pick(id)}>
          Bed as planned
        </Button>
      </div>
      <Slider label="Gap from the west wall" value={x} onChange={setX} min={0} max={spot.maxX} step={1} format={(v) => ftIn(v / 12)} />
      <Slider label="Gap from the north wall" value={y} onChange={setY} min={0} max={spot.maxY} step={1} format={(v) => ftIn(v / 12)} />
      <Toggle label="Also check all the sample furniture" checked={own} onChange={setOwn} />
      <HousePlan beams ariaLabel="Plan of the sample house with its beams and a bed you can move">
        <rect x={bed.x} y={bed.y} width={bed.w} height={bed.d} rx={0.3} fill={color} fillOpacity={0.45} stroke={color} strokeWidth={0.2} />
        <text x={bed.x + bed.w / 2} y={bed.y + bed.d / 2 + 0.4} textAnchor="middle" fontSize={1.2} fontWeight={700} fill="#18181b">
          Bed
        </text>
        {own &&
          FURNITURE.filter((f) => !(f.room === id && f.type === "bed")).map((f) => (
            <rect key={f.name} x={f.x} y={f.y} width={f.w} height={f.d} fill={beamsOver(f).length ? FIT_COLOR.never : FIT_COLOR.best} fillOpacity={0.35} stroke="#3f3f46" strokeWidth={0.1} />
          ))}
      </HousePlan>
      <PlanKey items={["beam"]} />
      <div className="rounded-xl border-2 p-3 text-sm" style={{ borderColor: color }} aria-live="polite">
        <strong style={{ color }}>{over.length ? "Under a beam." : "Clear of every beam."}</strong>{" "}
        {over.length
          ? `The beam on line ${over.map((o) => `${o.id} hangs over about ${Math.max(1, Math.round(o.inches))} in of the bed`).join(", and line ")}. Two guides and a Telugu column say no bed directly under a beam.`
          : "No beam hangs over any part of this bed."}
      </div>
      {own && (
        <ul className="space-y-1 text-sm">
          <li className="text-zinc-500">The Vastu rule is about beds and seats; a Telugu column adds the stove.</li>
          {FURNITURE.map((f) => (
            <li key={f.name}>
              {f.name} (as planned): <strong>{beamsOver(f).length ? "under a beam" : "clear"}</strong>
            </li>
          ))}
        </ul>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. the walk before the pour */

export function PrePourWalk() {
  const [done, setDone] = useState<boolean[]>(() => PRE_POUR_CHECKS.map(() => false));
  const n = done.filter(Boolean).length;
  const ready = n === PRE_POUR_CHECKS.length;
  const color = ready ? FIT_COLOR.best : FIT_COLOR.never;

  return (
    <Figure title="The walk before the pour" caption="Tap a check when you have seen it with your own eyes. Each tap shows why it matters. Each line is marked with its own source, and the clause where a standard was read.">
      <div className="space-y-2">
        {PRE_POUR_CHECKS.map((c, i) => (
          <button
            key={c.check}
            type="button"
            aria-pressed={done[i]}
            onClick={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
            className="flex w-full items-start gap-3 rounded-xl border border-zinc-200 bg-white p-3 text-left text-sm"
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 text-xs font-bold text-white" style={{ borderColor: done[i] ? FIT_COLOR.best : C.faint, backgroundColor: done[i] ? FIT_COLOR.best : "#ffffff" }}>
              {done[i] ? "✓" : ""}
            </span>
            <span>
              <span className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <SrcChip src={c.src} />
                {c.cite && <span className="text-xs text-zinc-500">{c.cite}</span>}
              </span>
              <span className="font-medium text-zinc-800">{c.check}</span>
              {done[i] && <span className="mt-1 block text-zinc-600">Why: {c.why}</span>}
            </span>
          </button>
        ))}
      </div>
      <div className="rounded-xl border-2 p-3 text-sm" style={{ borderColor: color }} aria-live="polite">
        <strong style={{ color }}>{ready ? "Ready to pour." : "Do not start the mixer yet."}</strong> {n} of {PRE_POUR_CHECKS.length} checks done.
      </div>
      <Button variant="ghost" size="sm" onClick={() => setDone(PRE_POUR_CHECKS.map(() => false))}>
        Clear all ticks
      </Button>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. after the pour */

type Cement = "OPC" | "PPC" | "PSC";

/** The rows of STRIP_TIMES that apply to the sample house: slab spans up to 4.5 m, beam spans up to 6 m. */
const SAMPLE_STRIP_KEYS = ["sides", "slab-soffit", "beam-soffit", "slab-props-short", "beam-props-short"];

export function AfterPour() {
  const [day, setDay] = useState(3);
  const [cement, setCement] = useState<Cement>("OPC");
  const [hot, setHot] = useState(false);
  const need = curingDays(cement, hot);
  const left = Math.max(0, need - day);
  const rows = STRIP_TIMES.filter((r) => SAMPLE_STRIP_KEYS.includes(r.key));

  return (
    <Figure title="After the pour: what may come out?" caption={`Day 0 is the day of the pour. Slide forward. ${STRIP_NOTE}`}>
      <Segmented
        label="Cement in the slab"
        options={[
          { value: "OPC", label: "OPC" },
          { value: "PPC", label: "PPC" },
          { value: "PSC", label: "PSC" },
        ]}
        value={cement}
        onChange={(v) => setCement(v as Cement)}
      />
      <Toggle label="Hot, dry weather" checked={hot} onChange={setHot} />
      <Slider label="Days after the pour" value={day} onChange={setDay} min={0} max={16} step={1} format={(v) => `day ${v}`} />
      <Readouts cols={2}>
        <Readout label="Least curing" value={`${need} days`} sub={CURING.cite} />
        <Readout
          label="Curing still to do"
          value={left === 0 ? "Least reached" : `${left} days`}
          color={left === 0 ? FIT_COLOR.best : FIT_COLOR.avoid}
          sub={cement === "OPC" ? "keep it wet all the time" : `${CURING.recommendedBlendedDays} days is recommended`}
        />
      </Readouts>
      <div className="space-y-2" aria-live="polite">
        {rows.map((r) => {
          const passed = day >= r.days;
          const verdict = !passed ? "Stays" : cement === "OPC" ? "May come out" : "Ask the engineer";
          const color = !passed ? FIT_COLOR.never : cement === "OPC" ? FIT_COLOR.best : FIT_COLOR.avoid;
          return (
            <div key={r.key} className="rounded-xl border border-zinc-200 bg-white p-3 text-sm" style={{ borderLeftWidth: 5, borderLeftColor: color }}>
              <div className="font-medium text-zinc-800">{r.what}</div>
              <div className="text-zinc-500">
                Least time: {r.time}. {r.note ?? ""}
              </div>
              <div className="font-semibold" style={{ color }}>
                {verdict}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-sm text-zinc-600">
        These times are for OPC at 15°C or warmer, with proper curing. With PPC or PSC the day shown is not enough by itself: the engineer gives a longer time.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. how much concrete */

type SlabKind = "floor" | "roof";

/** Beam concrete below the slab: a rough sum along the sample beams (junctions are not deducted). */
function beamsBelowSlabM3(slabIn: number): number {
  const lengthFt = BEAMS.reduce((s, b) => s + Math.hypot(b.x2 - b.x1, b.y2 - b.y1), 0);
  return (lengthFt * HALF_BEAM * 2 * ((STRUCT.beamIn - slabIn) / 12)) / CFT_PER_M3;
}

export function SlabConcreteCalc() {
  const [t, setT] = useState(STRUCT.slabIn);
  const [kind, setKind] = useState<SlabKind>("floor");
  const [withBeams, setWithBeams] = useState(false);
  const slab = slabConcrete(t).m3;
  const beams = withBeams ? beamsBelowSlabM3(t) : 0;
  const total = slab + beams;
  const samples = cubeSamples(total);
  const grade = EXPOSURE.find((e) => e.exposure === (kind === "floor" ? "Mild" : "Moderate"))?.minGrade ?? "M20";
  const mix = concreteMaterials(total);

  return (
    <Figure title="How much concrete in one pour?" caption={`Sample house, ${ftIn(HOUSE.w)} × ${ftIn(HOUSE.d)}, no openings deducted, no waste added. An estimate for ordering, not a mix design. ${STRUCT_NOTE}`}>
      <Segmented
        label="Which slab"
        options={[
          { value: "floor", label: "First floor" },
          { value: "roof", label: "Roof" },
        ]}
        value={kind}
        onChange={(v) => setKind(v as SlabKind)}
      />
      <Slider label="Slab thickness" value={t} onChange={setT} min={4} max={6} step={0.5} format={(v) => `${v} in (${Math.round(inToMm(v))} mm)`} />
      <Toggle label="Add the beams below the slab (rough)" checked={withBeams} onChange={setWithBeams} />
      <Readouts cols={2}>
        <Readout label="Wet concrete" value={`${total.toFixed(1)} m³`} sub={`${Math.round(total * CFT_PER_M3)} cu ft`} />
        <Readout label="Least cubes" value={`${samples * CUBES_PER_SAMPLE}`} sub={`${samples} samples of ${CUBES_PER_SAMPLE}`} />
        <Readout label="Least grade" value={grade} sub={kind === "floor" ? "inside rooms (mild)" : "takes rain (moderate)"} />
        <Readout label="Slab alone" value={`${slab.toFixed(1)} m³`} sub={withBeams ? `beams add ${beams.toFixed(1)} m³` : "beams not counted"} />
      </Readouts>
      <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm text-zinc-700" aria-live="polite">
        {kind === "floor" ? (
          <>
            <strong>If mixed on site as M20 (1 : 1.5 : 3 by volume, as two builders&apos; guides give it):</strong> about {Math.ceil(mix.cementBags)} bags of 50 kg cement, {mix.sandM3.toFixed(1)} m³ ({Math.round(mix.sandM3 * CFT_PER_M3)} cu ft) of sand and{" "}
            {mix.stoneM3.toFixed(1)} m³ ({Math.round(mix.stoneM3 * CFT_PER_M3)} cu ft) of stone. Water: at most about {Math.round(mix.cementBags * RCC_WATER_PER_BAG_L.mild)} litres, which is 0.55 of the cement by weight (IS 456 Table 5, reinforced concrete in mild exposure).
          </>
        ) : (
          <>
            <strong>M25 is not a nominal site mix.</strong> Above M20 the standard asks for a designed mix (IS 456 cl. 9.3). This estimate is about {total.toFixed(1)} m³; the engineer&apos;s quantity settles it.
          </>
        )}
      </div>
    </Figure>
  );
}
