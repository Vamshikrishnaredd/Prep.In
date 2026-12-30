"use client";

import { useState } from "react";
import { C } from "@/components/viz/colors";
import { ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { FitLegend, ZoneMap } from "@/components/vastu/zone-map";
import {
  DIRECTION,
  FIT_COLOR,
  FIT_LABEL,
  LITRES_PER_CUFT,
  SITE_RULE,
  SQFT_PER_SQM,
  WATER_BY_DIRECTION,
  ftIn,
  type Fit,
} from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";

type Item = "water" | "tank" | "septic";

function Verdict({ fit, children }: { fit: Fit; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-l-4 bg-zinc-50 p-3 text-sm text-zinc-700" style={{ borderColor: FIT_COLOR[fit] }}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ place the three things */

export function PlaceWaterFigure() {
  const [item, setItem] = useState<Item>("water");
  const [zone, setZone] = useState<Zone>("SE");
  const [all, setAll] = useState(false);
  const rule = SITE_RULE[item];
  const fit = rule.fit[zone];
  return (
    <Figure
      title="Put it on the plot"
      caption="North is at the top. Choose what you are placing, then tap one of the nine zones."
      controls={
        <ControlGrid cols={1}>
          <Segmented
            options={[
              { value: "water", label: "Sump / bore" },
              { value: "tank", label: "Roof tank" },
              { value: "septic", label: "Septic" },
            ]}
            value={item}
            onChange={(v) => setItem(v as Item)}
          />
          <Toggle label="Colour every zone" checked={all} onChange={setAll} />
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <ZoneMap
          fit={all ? rule.fit : undefined}
          fill={all ? undefined : { [zone]: FIT_COLOR[fit] }}
          text={all ? undefined : { [zone]: FIT_LABEL[fit] }}
          value={zone}
          onPick={setZone}
        />
        <FitLegend />
        <Verdict fit={fit}>
          <p className="font-semibold text-zinc-900">
            {rule.label} in the {DIRECTION[zone].name.toLowerCase()}: {FIT_LABEL[fit]}
          </p>
          <p className="mt-1">{rule.rule}</p>
          {rule.conflict ? (
            <p className="mt-2">
              <span className="font-semibold">Where guides differ: </span>
              {rule.conflict}
            </p>
          ) : null}
        </Verdict>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ the old text, direction by direction */

export function OldTextBoard() {
  const [seen, setSeen] = useState<Zone[]>([]);
  const [zone, setZone] = useState<Zone | null>(null);
  const fill: Partial<Record<Zone, string>> = {};
  const text: Partial<Record<Zone, string>> = {};
  for (const row of WATER_BY_DIRECTION) {
    if (!seen.includes(row.zone)) continue;
    fill[row.zone] = row.good ? FIT_COLOR.good : FIT_COLOR.never;
    text[row.zone] = row.good ? "Text: good" : "Text: bad";
  }
  const row = WATER_BY_DIRECTION.find((r) => r.zone === zone);
  const today = zone ? SITE_RULE.water.fit[zone] : null;
  const todayGood = today === "best" || today === "good";
  const count = WATER_BY_DIRECTION.filter((r) => seen.includes(r.zone)).length;
  const pick = (z: Zone) => {
    setZone(z);
    setSeen((s) => (s.includes(z) ? s : [...s, z]));
  };
  return (
    <Figure
      title="A well in each direction: the old text"
      caption="Guess good or bad, then tap the zone. North is at the top."
    >
      <div className="space-y-3">
        <ZoneMap fill={fill} text={text} value={zone} onPick={pick} />
        <p className="text-center text-xs text-zinc-600">
          {count} of {WATER_BY_DIRECTION.length} directions opened
        </p>
        {zone && today ? (
          <Verdict fit={row ? (row.good ? "good" : "never") : today}>
            {row ? (
              <>
                <p className="font-semibold text-zinc-900">
                  {DIRECTION[zone].name}: the text says &ldquo;{row.result}&rdquo; ({row.good ? "good" : "bad"}).
                </p>
                <p className="mt-1">
                  Present-day guides: {FIT_LABEL[today]}.{" "}
                  {row.good === todayGood ? "Old and new agree." : "Old and new disagree here."}
                </p>
              </>
            ) : (
              <p>
                <span className="font-semibold text-zinc-900">Centre:</span> this list of eight results does not include it.
                Present-day guides: {FIT_LABEL[today]}.
              </p>
            )}
          </Verdict>
        ) : (
          <Narration>Tap any zone to read the result.</Narration>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ septic tank locator */

/** Feet in one metre, and the long side of the 5-user tank in IS 2470. */
const FT_PER_M = Math.sqrt(SQFT_PER_SQM);
const TANK5_LONG_FT = 1.5 * FT_PER_M;

export function SepticLocator() {
  const [side, setSide] = useState(36);
  const part = side / 9;
  const from = part * 2;
  const to = part * 3;
  const x0 = 16;
  const w = 288;
  const px = (ft: number) => Math.round((x0 + (ft / side) * w) * 1000) / 1000;
  // Compared in whole inches, the way both lengths are printed in the verdict.
  const fits = Math.round(TANK5_LONG_FT * 12) <= Math.round(part * 12);
  return (
    <Figure
      title="Find the third ninth"
      caption="Slide to the length of your plot's north side. The count starts at the north-west corner."
      controls={
        <Slider label="North side" value={side} onChange={setSide} min={18} max={80} step={1} format={(v) => ftIn(v)} />
      }
    >
      <div className="space-y-3">
        <svg
          viewBox="0 0 320 170"
          className="mx-auto block h-auto w-full max-w-md"
          role="img"
          aria-label={`North side of ${ftIn(side)} cut into nine parts. The third part from the north-west corner runs from ${ftIn(from)} to ${ftIn(to)}.`}
        >
          <text x={160} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>N ↑</text>
          <rect x={x0} y={42} width={w} height={112} fill="#eef1f4" stroke={C.muted} />
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i}>
              <rect x={px(i * part)} y={42} width={px(part) - x0} height={34} fill={i === 2 ? FIT_COLOR.best : "#ffffff"} stroke={C.muted} />
              <text x={px((i + 0.5) * part)} y={63} textAnchor="middle" fontSize={12} fontWeight={700} fill={i === 2 ? "#ffffff" : C.muted}>
                {i + 1}
              </text>
            </g>
          ))}
          <line x1={px(side / 2)} x2={px(side / 2)} y1={76} y2={108} stroke={C.ink} strokeDasharray="4 3" />
          <text x={px(side / 2)} y={122} textAnchor="middle" fontSize={11} fill={C.ink}>middle of north side</text>
          <text x={x0} y={34} fontSize={11} fontWeight={600} fill={C.ink}>NW corner</text>
          <text x={x0 + w} y={34} textAnchor="end" fontSize={11} fontWeight={600} fill={C.ink}>NE corner</text>
          <text x={160} y={146} textAnchor="middle" fontSize={11} fill={C.muted}>your plot, north side {ftIn(side)}</text>
        </svg>
        <Readouts cols={3}>
          <Readout label="One ninth" value={ftIn(part)} />
          <Readout label="Starts" value={ftIn(from)} sub="from NW corner" />
          <Readout label="Ends" value={ftIn(to)} sub="from NW corner" />
        </Readouts>
        <Verdict fit={fits ? "best" : "ok"}>
          {fits
            ? `The long side of a 5-user tank (${ftIn(TANK5_LONG_FT)}) fits inside this one part.`
            : `The long side of a 5-user tank (${ftIn(TANK5_LONG_FT)}) is longer than this one part (${ftIn(part)}), so it will run into the parts next to it. The sources used here give no rule for that case.`}
        </Verdict>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ tank size */

const litres = (v: number) => Math.round(v).toLocaleString("en-IN");

export function TankCalculator() {
  const [people, setPeople] = useState(5);
  const [each, setEach] = useState(100);
  const [days, setDays] = useState(2);
  const [length, setLength] = useState(6);
  const [breadth, setBreadth] = useState(5);
  const [depth, setDepth] = useState(5);
  const need = people * each * days;
  const holds = length * breadth * depth * LITRES_PER_CUFT;
  const enough = holds >= need;
  // Rounded up to a tenth of a foot, so the breadth that is printed really holds the need.
  const needBreadth = Math.ceil((need / (length * depth * LITRES_PER_CUFT)) * 10) / 10;
  const pct = Math.min(100, (need / holds) * 100);
  return (
    <Figure
      title="How big should the sump be?"
      caption="Engineering, not Vastu. Set the need, then change the inside size of the tank."
      controls={
        <ControlGrid cols={2}>
          <Slider label="People" value={people} onChange={setPeople} min={1} max={15} step={1} />
          <Slider label="Litres a person a day" value={each} onChange={setEach} min={50} max={250} step={5} />
          <Slider label="Days to store" value={days} onChange={setDays} min={1} max={4} step={1} />
          <Slider label="Length" value={length} onChange={setLength} min={3} max={12} step={0.5} format={(v) => ftIn(v)} />
          <Slider label="Breadth" value={breadth} onChange={setBreadth} min={3} max={10} step={0.5} format={(v) => ftIn(v)} />
          <Slider label="Water depth" value={depth} onChange={setDepth} min={3} max={8} step={0.5} format={(v) => ftIn(v)} />
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <Readouts cols={2}>
          <Readout label="You need" value={`${litres(need)} L`} sub={`${people} × ${each} × ${days}`} />
          <Readout label="Tank holds" value={`${litres(holds)} L`} sub={`${ftIn(length)} × ${ftIn(breadth)} × ${ftIn(depth)}`} color={enough ? FIT_COLOR.best : FIT_COLOR.never} />
        </Readouts>
        <div className="h-4 overflow-hidden rounded-full bg-zinc-200" aria-hidden="true">
          <div className="h-full" style={{ width: `${pct.toFixed(2)}%`, backgroundColor: enough ? FIT_COLOR.best : FIT_COLOR.never }} />
        </div>
        <Verdict fit={enough ? "best" : "never"}>
          {enough
            ? `Big enough: ${litres(holds - need)} litres to spare.`
            : `Too small by ${litres(need - holds)} litres. With this length and depth, the breadth must be at least ${needBreadth.toFixed(1)} ft.`}
        </Verdict>
      </div>
    </Figure>
  );
}
