"use client";

import { useState } from "react";
import { SrcChip } from "@/components/build/sources";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { BAR_SIZES_MM, BRICK, CEMENT_STORE, THUMB_NOTE, barTolerance, barWeight, thumbQuantities } from "@/lib/build/rules";
import { AREA_PER_FLOOR_SQFT } from "@/lib/build/sample";

/* ------------------------------------------------------------------ 1. weigh a metre of bar */

export function BarScale() {
  const [dia, setDia] = useState("12");
  const [grams, setGrams] = useState<number | null>(null);

  const d = Number(dia);
  const nominal = barWeight(d) * 1000;
  const tol = barTolerance(d);
  const low = nominal * (1 - tol / 100);
  const high = nominal * (1 + tol / 100);
  const min = Math.round(nominal * 0.85);
  const max = Math.round(nominal * 1.15);
  const value = grams ?? Math.round(nominal);
  const off = (value / nominal - 1) * 100;
  const ok = value >= low && value <= high;
  const at = (g: number) => `${Math.min(100, Math.max(0, ((g - min) / (max - min)) * 100)).toFixed(2)}%`;
  const kg = (g: number) => `${(g / 1000).toFixed(3)} kg`;

  return (
    <Figure
      title="Weigh a metre of bar"
      caption="Pick the bar size on the drawing. Then move the slider to the weight your scale shows for exactly one metre."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Bar size (mm)"
            size="sm"
            value={dia}
            onChange={(v) => {
              setDia(v);
              setGrams(null);
            }}
            options={BAR_SIZES_MM.map((s) => ({ value: String(s), label: String(s) }))}
          />
          <Slider label="Weight of 1 metre on the scale" value={value} onChange={setGrams} min={min} max={max} step={1} format={kg} />
        </div>
      }
    >
      <div className="relative h-10 overflow-hidden rounded-lg bg-zinc-100" role="img" aria-label={`Allowed weight from ${kg(low)} to ${kg(high)}. Your bar weighs ${kg(value)}.`}>
        <div className="absolute inset-y-0" style={{ left: at(low), width: `${(((high - low) / (max - min)) * 100).toFixed(2)}%`, backgroundColor: "#bbf7d0" }} />
        <div className="absolute inset-y-0 w-1 -translate-x-1/2 rounded" style={{ left: at(value), backgroundColor: ok ? C.green : C.red }} />
      </div>
      <p className="mt-1 text-center text-xs text-zinc-500">The green band is the allowed weight.</p>
      <Readouts cols={3}>
        <Readout label="d² / 162" value={kg(nominal)} sub={`${d} × ${d} ÷ 162`} />
        <Readout label="Allowed band" value={`± ${tol}%`} sub={`${(low / 1000).toFixed(3)} to ${(high / 1000).toFixed(3)} kg`} />
        <Readout label="Your bar" value={`${off > 0 ? "+" : ""}${off.toFixed(1)}%`} color={ok ? C.green : C.red} sub={ok ? "inside the band" : "outside the band"} />
      </Readouts>
      <Narration>
        {ok
          ? "Inside the band. The standard sets this limit for a batch, so weigh pieces from a few bars, not only one."
          : off < 0
            ? "Too light: the bar has less steel than its size says. Weigh more pieces and show the supplier and your engineer before the steel is used."
            : "Too heavy: outside the allowed band. Check that the piece is exactly one metre and the size is right, then ask the supplier."}
      </Narration>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <SrcChip src="IS" />
        IS 1786:2008 Table 2.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. stack the cement */

interface Check {
  label: string;
  ok: boolean;
  say: string;
}

export function CementStack() {
  const [bags, setBags] = useState(12);
  const [gap, setGap] = useState(300);
  const [plank, setPlank] = useState(0);
  const [cross, setCross] = useState(false);

  const [plankLow, plankHigh] = CEMENT_STORE.planksAboveFloorMm;
  const needCross = bags > CEMENT_STORE.crossStackAbove;
  const checks: Check[] = [
    {
      label: "Height of the stack",
      ok: bags <= CEMENT_STORE.maxBagsHigh,
      say: bags <= CEMENT_STORE.maxBagsHigh ? `${bags} bags is within the limit of ${CEMENT_STORE.maxBagsHigh}.` : `${bags} bags is too high. The limit is ${CEMENT_STORE.maxBagsHigh}: bottom bags turn to lumps.`,
    },
    {
      label: "Gap from the outer wall",
      ok: gap >= CEMENT_STORE.gapFromOuterWallMm,
      say: gap >= CEMENT_STORE.gapFromOuterWallMm ? `${gap} mm is enough.` : `${gap} mm is too close. Keep at least ${CEMENT_STORE.gapFromOuterWallMm} mm.`,
    },
    {
      label: "Planks above the floor",
      ok: plank >= plankLow && plank <= plankHigh,
      say: plank < plankLow ? `${plank} mm is too low. Keep ${plankLow} to ${plankHigh} mm.` : plank > plankHigh ? `${plank} mm is above the ${plankLow} to ${plankHigh} mm the standard gives.` : `${plank} mm is right.`,
    },
    {
      label: "Crosswise layers",
      ok: !needCross || cross,
      say: !needCross ? `Needed only above ${CEMENT_STORE.crossStackAbove} bags.` : cross ? "Done: the tall stack will not topple so easily." : `Above ${CEMENT_STORE.crossStackAbove} bags, lay them lengthwise and crosswise in turn.`,
    },
  ];
  const bad = checks.filter((c) => !c.ok).length;

  const floor = 214;
  const bagH = 12;
  const left = 14 + Math.round(gap / 10);
  const base = floor - Math.round(plank / 10);

  return (
    <Figure
      title="Stack the cement"
      caption="This stack has mistakes. Change it until all four checks pass."
      controls={
        <div className="space-y-3">
          <Slider label="Bags high" value={bags} onChange={setBags} min={1} max={14} step={1} />
          <Slider label="Gap from the outer wall" value={gap} onChange={setGap} min={0} max={900} step={50} format={(v) => `${v} mm`} />
          <Slider label="Height of planks above the floor" value={plank} onChange={setPlank} min={0} max={300} step={10} format={(v) => `${v} mm`} />
          <Toggle label="Lay layers lengthwise and crosswise" checked={cross} onChange={setCross} />
        </div>
      }
    >
      <svg viewBox="0 0 260 232" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={`A stack of ${bags} cement bags, ${gap} mm from the wall, on planks ${plank} mm high.`}>
        <rect x={2} y={6} width={12} height={floor - 6} fill="#a8a29e" />
        <rect x={2} y={floor} width={256} height={8} fill="#a8a29e" />
        {plank > 0 && (
          <>
            <rect x={left} y={base} width={112} height={4} fill="#a16207" />
            <rect x={left + 4} y={base} width={9} height={floor - base} fill="#a16207" />
            <rect x={left + 99} y={base} width={9} height={floor - base} fill="#a16207" />
          </>
        )}
        {Array.from({ length: bags }, (_, i) => {
          const y = base - (i + 1) * bagH;
          const turned = cross && i % 2 === 1;
          return Array.from({ length: turned ? 4 : 2 }, (_, j) => (
            <rect
              key={`${i}-${j}`}
              x={left + j * (turned ? 28 : 56)}
              y={y}
              width={turned ? 27 : 55}
              height={bagH - 1}
              rx={3}
              fill={i >= CEMENT_STORE.maxBagsHigh ? "#fca5a5" : turned ? "#d6d3d1" : "#e7e5e4"}
              stroke="#57534e"
              strokeWidth={0.8}
            />
          ));
        })}
        <text x={18} y={228} fontSize={10} fill="#57534e">
          wall on the left · bags not to scale
        </text>
      </svg>
      <ul className="mt-3 space-y-1.5">
        {checks.map((c) => (
          <li key={c.label} className="flex gap-2 text-sm leading-snug text-zinc-700">
            <span className="font-bold" style={{ color: c.ok ? C.green : C.red }}>
              {c.ok ? "✓" : "✗"}
            </span>
            <span>
              <strong>{c.label}:</strong> {c.say}
            </span>
          </li>
        ))}
      </ul>
      <Narration>{bad === 0 ? "All four checks pass. Now use the oldest bags first and write the date of receipt on the stack." : `${bad} ${bad === 1 ? "check fails" : "checks fail"}. Move the sliders.`}</Narration>
      <p className="mt-2 text-xs text-zinc-500">{CEMENT_STORE.cite}.</p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. how much water does a brick drink */

const ABSORB_LIMIT = { ordinary: BRICK.absorption.maxPct, strong: BRICK.absorption.maxPctStrong } as const;

export function BrickSoak() {
  const [dry, setDry] = useState(3000);
  const [gain, setGain] = useState(750);
  const [cls, setCls] = useState<"ordinary" | "strong">("ordinary");

  const pct = (gain / dry) * 100;
  const limit = ABSORB_LIMIT[cls];
  const ok = pct <= limit;

  return (
    <Figure
      title="Does this brick drink too much?"
      caption="Weigh a dry brick. Keep it in cold water for 24 hours. Weigh it again, and set both weights here."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Brick class"
            size="sm"
            value={cls}
            onChange={setCls}
            options={[
              { value: "ordinary", label: "Up to 12.5" },
              { value: "strong", label: "Above 12.5" },
            ]}
          />
          <Slider label="Dry weight" value={dry} onChange={setDry} min={2000} max={4000} step={50} format={(v) => `${v} g`} />
          <Slider label="Weight after 24 hours in water" value={dry + gain} onChange={(v) => setGain(v - dry)} min={dry} max={dry + 1200} step={10} format={(v) => `${v} g`} />
        </div>
      }
    >
      <div className="relative h-8 overflow-hidden rounded-lg bg-zinc-100" role="img" aria-label={`The brick gained ${pct.toFixed(1)} percent. The limit is ${limit} percent.`}>
        <div className="absolute inset-y-0 left-0" style={{ width: `${Math.min(100, (pct / 40) * 100).toFixed(2)}%`, backgroundColor: ok ? "#86efac" : "#fca5a5" }} />
        <div className="absolute inset-y-0 w-0.5 bg-zinc-800" style={{ left: `${((limit / 40) * 100).toFixed(2)}%` }} />
      </div>
      <p className="mt-1 text-center text-xs text-zinc-500">The dark line is the limit.</p>
      <Readouts cols={3}>
        <Readout label="Water taken in" value={`${gain} g`} />
        <Readout label="Gain" value={`${pct.toFixed(1)}%`} sub={`${gain} ÷ ${dry}`} color={ok ? C.green : C.red} />
        <Readout label="Limit" value={`${limit}%`} sub={ok ? "passes" : "fails"} />
      </Readouts>
      <Narration>
        {ok
          ? "This brick passes the water test. Test a few bricks from the load, not only one."
          : "This brick takes in too much water. Test a few more, and show your engineer before you accept the load."}
      </Narration>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <SrcChip src={BRICK.absorption.src} />
        {BRICK.cite}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. rough order */

const SAMPLE_AREA = 2 * AREA_PER_FLOOR_SQFT;
const AREA_MIN = SAMPLE_AREA - 24 * 50;
const AREA_MAX = SAMPLE_AREA + 46 * 50;
const whole = (v: number) => (Math.round(v / 10) * 10).toLocaleString("en-IN");

export function RoughOrder() {
  const [area, setArea] = useState(SAMPLE_AREA);
  const rows = thumbQuantities(area);
  const top = thumbQuantities(AREA_MAX);
  const isSample = area === SAMPLE_AREA;

  return (
    <Figure
      title="A first rough order"
      caption="Set the built-up area: the floor area of all floors added together, walls included."
      controls={
        <div className="space-y-3">
          <Slider label="Built-up area (all floors)" value={area} onChange={setArea} min={AREA_MIN} max={AREA_MAX} step={50} format={(v) => `${v} sq ft`} />
          <Button size="sm" variant="secondary" onClick={() => setArea(SAMPLE_AREA)}>
            Sample house ({SAMPLE_AREA} sq ft)
          </Button>
        </div>
      }
    >
      <ul className="space-y-3">
        {rows.map((r, i) => {
          const tonnes = r.unit === "kg";
          const text = tonnes ? `${(r.low / 1000).toFixed(1)} to ${(r.high / 1000).toFixed(1)} tonnes` : `${whole(r.low)} to ${whole(r.high)} ${r.unit}`;
          return (
            <li key={r.what}>
              <div className="flex flex-wrap justify-between gap-x-2 text-sm text-zinc-700">
                <strong>{r.what}</strong>
                <span>about {text}</span>
              </div>
              <div className="relative mt-1 h-3 overflow-hidden rounded bg-zinc-100">
                <div className="absolute inset-y-0 left-0" style={{ width: `${((r.low / top[i].high) * 100).toFixed(2)}%`, backgroundColor: C.blue }} />
                <div
                  className="absolute inset-y-0 opacity-40"
                  style={{ left: `${((r.low / top[i].high) * 100).toFixed(2)}%`, width: `${(((r.high - r.low) / top[i].high) * 100).toFixed(2)}%`, backgroundColor: C.blue }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <Narration>
        {isSample ? "This is the sample house: two floors. " : ""}
        Dark part: the low figure. Light part: up to the high figure. These are estimates for a first talk with the supplier, not an order.
      </Narration>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <SrcChip src="one" />
        {THUMB_NOTE}
      </p>
    </Figure>
  );
}
