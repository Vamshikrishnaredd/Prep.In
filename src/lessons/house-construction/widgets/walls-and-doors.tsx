"use client";

import { useState } from "react";
import { VSrcChip } from "@/components/build/sources";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { ANGULA_IN, HASTA_IN, brickCount, mToFt, oldDoorPostIn, round } from "@/lib/build/rules";
import { DOOR_COUNT, FLOOR_TO_FLOOR, INNER_WALL_FT, LEVELS, OUTER_WALL_FT, STRUCT, WINDOW_COUNT } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";

/** Wall height under the beams of the sample house, feet. */
const WALL_H = FLOOR_TO_FLOOR - STRUCT.beamIn / 12;
const SILL = LEVELS.sill - LEVELS.floor;
const LINTEL = LEVELS.lintel - LEVELS.floor;
const METRE = mToFt(1);

const num = (v: number) => Math.round(v).toLocaleString("en-IN");

/* ------------------------------------------------------------------ 1. a wall goes up */

interface Day {
  side: 0 | 1;
  asked: number;
  rise: number;
  gap: number;
  heights: [number, number];
}

export function WallGoesUp() {
  const [rise, setRise] = useState(2.5);
  const [days, setDays] = useState<Day[]>([]);
  const heights: [number, number] = days.length ? days[days.length - 1].heights : [0, 0];
  const last = days.length ? days[days.length - 1] : null;

  const lay = (side: 0 | 1) =>
    setDays((d) => {
      const h: [number, number] = d.length ? [...d[d.length - 1].heights] : [0, 0];
      const add = Math.min(rise, WALL_H - h[side]);
      if (add <= 0) return d;
      h[side] += add;
      return [...d, { side, asked: rise, rise: add, gap: Math.abs(h[0] - h[1]), heights: h }];
    });

  const W = 340;
  const base = 250;
  const k = 23;
  const y = (ft: number) => round(base - ft * k, 2);
  const parts = [
    { x: 40, w: 110, name: "Left part" },
    { x: 150, w: 110, name: "Right part" },
  ];
  const badGap = days.filter((d) => d.gap > METRE + 1e-6).length;
  const done = heights[0] >= WALL_H - 1e-6 && heights[1] >= WALL_H - 1e-6;

  return (
    <Figure
      title="Raise the wall, one part at a time"
      caption={`Set how much height to add, then add it to the left or the right part. The dashed lines are the sill and the lintel of the sample house. The wall stops at ${ftIn(WALL_H)}, under the beam.`}
    >
      <svg viewBox={`0 0 ${W} 270`} className="mx-auto h-auto w-full max-w-sm" role="img" aria-label="A wall seen from the front, built in two parts">
        {parts.map((p, side) => {
          const h = heights[side];
          const courses = Math.ceil(h / 0.5 - 1e-6);
          return (
            <g key={p.name}>
              {Array.from({ length: courses }, (_, i) => {
                const lo = i * 0.5;
                const top = Math.min(h, lo + 0.5);
                const shift = i % 2 ? 11 : 0;
                return (
                  <g key={i}>
                    <rect x={p.x} y={y(top)} width={p.w} height={round((top - lo) * k, 2)} fill="#c2653a" stroke="#fff" strokeWidth={1} />
                    {[22, 44, 66, 88].map((j) => (
                      <line key={j} x1={p.x + j + shift} x2={p.x + j + shift} y1={y(top)} y2={y(lo)} stroke="#fff" strokeWidth={1} />
                    ))}
                  </g>
                );
              })}
              <text x={p.x + p.w / 2} y={265} textAnchor="middle" fontSize={12} fill="#3f3f46">
                {p.name}: {ftIn(h)}
              </text>
            </g>
          );
        })}
        <line x1={30} x2={270} y1={base} y2={base} stroke="#52525b" strokeWidth={2} />
        {[
          { at: SILL, name: "sill" },
          { at: LINTEL, name: "lintel" },
        ].map((b) => {
          const reached = Math.max(heights[0], heights[1]) >= b.at;
          return (
            <g key={b.name}>
              <line x1={30} x2={270} y1={y(b.at)} y2={y(b.at)} stroke={reached ? "#1d4ed8" : "#a1a1aa"} strokeWidth={reached ? 3 : 1} strokeDasharray={reached ? undefined : "4 4"} />
              <text x={274} y={y(b.at) + 4} fontSize={11} fill={reached ? "#1d4ed8" : "#71717a"}>
                {b.name} {ftIn(b.at)}
              </text>
            </g>
          );
        })}
        <line x1={30} x2={270} y1={y(WALL_H)} y2={y(WALL_H)} stroke="#52525b" strokeWidth={4} />
        <text x={274} y={y(WALL_H) + 4} fontSize={11} fill="#3f3f46">
          beam
        </text>
      </svg>
      <ControlGrid cols={1}>
        <Slider label="Height to add" value={rise} onChange={setRise} min={0.5} max={6} step={0.25} format={(v) => ftIn(v)} />
      </ControlGrid>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => lay(0)} disabled={heights[0] >= WALL_H - 1e-6}>
          Build on left
        </Button>
        <Button onClick={() => lay(1)} disabled={heights[1] >= WALL_H - 1e-6}>
          Build on right
        </Button>
        <Button variant="ghost" onClick={() => setDays([])}>
          Start again
        </Button>
      </div>
      <Readouts cols={3}>
        <Readout label="Lifts laid" value={String(days.length)} />
        <Readout label="Last lift" value={last ? ftIn(last.rise) : "none"} />
        <Readout label="Gap between parts" value={ftIn(Math.abs(heights[0] - heights[1]))} sub={`limit 1 m, about ${ftIn(METRE)}`} />
      </Readouts>
      <Narration>
        {!last
          ? "Nothing is laid yet. Add 6 ft to one part first and read the verdict."
          : `Lift ${days.length}: ${
              last.gap > METRE + 1e-6
                ? "STOP. One part now stands more than a metre above the other, against IS 2212:1991 cl. 11.1.4. Bring the lower part up before going higher. "
                : "Neither part is more than a metre above the other. "
            }${Math.abs(last.heights[0] - last.heights[1]) > 0 ? "Step the open end back in stairs, with no teeth sticking out." : ""}`}
        {done ? ` The wall is up in ${days.length} lifts. ${badGap === 0 ? "None of them" : `${badGap} of them`} left one part more than a metre above the other.` : ""}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. how many bricks */

type Thick = "1" | "2";

export function BrickCounter() {
  const [len, setLen] = useState(10);
  const [ht, setHt] = useState(WALL_H);
  const [thick, setThick] = useState<Thick>("2");
  const [open, setOpen] = useState(0);
  const face = len * ht;
  const openings = Math.min(open, face);
  const net = face - openings;
  const e = brickCount(net, thick === "2" ? 2 : 1);
  const spare = Math.round((brickCount(1, 1).withWaste / brickCount(1, 1).bricks - 1) * 100);

  const preset = (l: number, t: Thick) => {
    setLen(l);
    setHt(WALL_H);
    setThick(t);
    setOpen(0);
  };

  return (
    <Figure title="How many bricks?" caption="Pick a sample wall or set your own. Take off the area of doors and windows with the last slider. The count assumes the non-modular 230 × 110 × 70 mm brick that IS 1077:1992 also allows, and 10 mm joints.">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => preset(OUTER_WALL_FT, "2")}>
          Sample outer walls, one floor
        </Button>
        <Button variant="secondary" size="sm" onClick={() => preset(INNER_WALL_FT, "1")}>
          Sample inner walls, one floor
        </Button>
        <Button variant="ghost" size="sm" onClick={() => preset(10, "2")}>
          A 10 ft wall
        </Button>
      </div>
      <Segmented
        label="Wall thickness"
        value={thick}
        onChange={setThick}
        options={[
          { value: "1", label: "4½ inch" },
          { value: "2", label: "9 inch" },
        ]}
      />
      <ControlGrid cols={1}>
        <Slider label="Length of wall" value={len} onChange={setLen} min={4} max={125} step={0.25} format={(v) => ftIn(v)} />
        <Slider label="Height" value={ht} onChange={setHt} min={2} max={11} step={0.25} format={(v) => ftIn(v)} />
        <Slider label="Doors and windows to take off" value={open} onChange={setOpen} min={0} max={300} step={5} format={(v) => `${v} sq ft`} />
      </ControlGrid>
      <Readouts cols={3}>
        <Readout label="Brickwork face" value={`${num(net)} sq ft`} />
        <Readout label="Bricks per sq ft" value={String(round(e.perSqFt, 1))} />
        <Readout label={`With ${spare}% wastage`} value={num(e.withWaste)} sub={`${num(e.bricks)} without; ${spare}% is this calculator's allowance`} />
      </Readouts>
      <Narration>
        {net <= 0
          ? "The openings are as big as the wall. No bricks are needed."
          : `About ${num(e.withWaste)} bricks. This is an estimate: measure your own bricks, because sizes vary by kiln. The sample presets are whole walls: no openings or columns are taken out.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. the door in the old text */

export function OldDoorMeasure() {
  const [h, setH] = useState(7);
  const post = oldDoorPostIn(h);
  const head = post * 1.5;
  const hastas = (h * 12) / HASTA_IN;
  const k = 22;
  const postPx = round((post / 12) * k * 2.5, 2);
  const headPx = round((head / 12) * k * 2.5, 2);
  const openH = round(h * k, 2);
  const openW = 84;
  const x0 = 128;
  const floor = 248;

  return (
    <Figure
      title="The door frame as the old text measures it"
      caption="Slide the door height. This is history (Brihat Samhita 53.26), not a size to order. The frame parts are drawn thicker than scale so that you can see them."
    >
      <svg viewBox="0 0 340 300" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label="A door frame with two side posts, a head and a threshold">
        <rect x={x0} y={floor - openH} width={openW} height={openH} fill="#f4f4f5" />
        <rect x={x0 - postPx} y={floor - openH} width={postPx} height={openH} fill="#a8551e" />
        <rect x={x0 + openW} y={floor - openH} width={postPx} height={openH} fill="#a8551e" />
        <rect x={x0 - postPx} y={floor - openH - headPx} width={openW + 2 * postPx} height={headPx} fill="#7c3f16" />
        <rect x={x0 - postPx} y={floor} width={openW + 2 * postPx} height={headPx} fill="#7c3f16" />
        <text x={x0 + openW / 2} y={floor - openH - headPx - 6} textAnchor="middle" fontSize={12} fill="#3f3f46">
          head
        </text>
        <text x={x0 + openW / 2} y={floor + headPx + 14} textAnchor="middle" fontSize={12} fill="#3f3f46">
          threshold
        </text>
        <text x={x0 - postPx - 6} y={floor - openH / 2} textAnchor="end" fontSize={12} fill="#3f3f46">
          side post
        </text>
        <text x={x0 + openW + postPx + 6} y={floor - openH / 2} fontSize={12} fill="#3f3f46">
          {ftIn(h)} high
        </text>
      </svg>
      <ControlGrid cols={1}>
        <Slider label="Door height" value={h} onChange={setH} min={6} max={9} step={0.25} format={(v) => ftIn(v)} />
      </ControlGrid>
      <Readouts cols={3}>
        <Readout label="Height in hastas" value={String(round(hastas, 2))} sub={`1 hasta taken as ${HASTA_IN} in`} />
        <Readout label="Each side post" value={`${round(post, 2)} in`} sub={`1 angula = ${ANGULA_IN} in`} />
        <Readout label="Head and threshold" value={`${round(head, 2)} in`} sub="1½ × the post" />
      </Readouts>
      <Narration>
        {`A door ${round(hastas, 2)} hastas high gets posts ${round(hastas, 2)} angulas thick, which is ${round(post, 2)} inches here. Other lengths for the hasta are quoted elsewhere. Your frame size comes from your drawing and your carpenter.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. count them */

function Verdict({ n, what }: { n: number; what: string }) {
  const even = n % 2 === 0;
  const zero = n % 10 === 0;
  const ok = even && !zero;
  return (
    <div className="rounded-lg border p-3" style={{ borderColor: ok ? "#008a17" : "#c2410c" }}>
      <p className="text-sm font-semibold" style={{ color: ok ? "#008a17" : "#c2410c" }}>
        {n} {what}: {ok ? "passes this rule" : "breaks this rule"}
      </p>
      <p className="mt-1 text-[13px] text-zinc-600">
        {even ? "Even." : "Odd: the rule asks for even."} {zero ? "Ends in zero: the rule says it should not." : "Does not end in zero."}
      </p>
    </div>
  );
}

function Counter({ label, n, set }: { label: string; n: number; set: (v: number) => void }) {
  return (
    <div>
      <p className="text-sm font-medium text-zinc-700">{label}</p>
      <div className="mt-1 flex flex-wrap gap-1">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className="inline-block h-6 w-4 rounded-sm bg-amber-700" />
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => set(Math.max(1, n - 1))} disabled={n <= 1}>
          Remove one
        </Button>
        <Button size="sm" variant="secondary" onClick={() => set(Math.min(24, n + 1))} disabled={n >= 24}>
          Add one
        </Button>
      </div>
    </div>
  );
}

const SAMPLE_DOORS = DOOR_COUNT.main + DOOR_COUNT.inner;

export function CountThem() {
  const [doors, setDoors] = useState(SAMPLE_DOORS);
  const [windows, setWindows] = useState<number>(WINDOW_COUNT.windows);
  return (
    <Figure
      title="Count the doors and windows of one home"
      caption={`It starts with one home of the sample house: ${SAMPLE_DOORS} doors with shutters and ${WINDOW_COUNT.windows} windows. Its ${DOOR_COUNT.openings} open doorways and ${WINDOW_COUNT.ventilators} small ventilators are left out, because the sources do not say whether they count.`}
    >
      <Counter label="Doors with shutters" n={doors} set={setDoors} />
      <Verdict n={doors} what={doors === 1 ? "door" : "doors"} />
      <Counter label="Windows" n={windows} set={setWindows} />
      <Verdict n={windows} what={windows === 1 ? "window" : "windows"} />
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-zinc-600">
        <VSrcChip src="common" />
        <VSrcChip src="telugu" />
        <span>Present-day guides and Telugu columns. No old text that was read gives this rule.</span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setDoors(SAMPLE_DOORS);
          setWindows(WINDOW_COUNT.windows);
        }}
      >
        Back to the sample home
      </Button>
    </Figure>
  );
}
