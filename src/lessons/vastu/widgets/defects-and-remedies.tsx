"use client";

import { useState } from "react";
import { FitLegend, ZoneMap } from "@/components/vastu/zone-map";
import { C, textOn } from "@/components/viz/colors";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration } from "@/components/viz/figure";
import {
  DIRECTION,
  FIT_COLOR,
  FIT_LABEL,
  PADAS,
  ROOM_RULE,
  SITE_RULE,
  STREET_FOCUS,
  UCCHA,
  ZONE_GRID,
  isUccha,
  padaAt,
  padaRange,
  type Fit,
} from "@/lib/vastu/rules";
import type { Side, Zone } from "@/lib/vastu/types";

const zoneName = (z: Zone) => DIRECTION[z].name.toLowerCase();

/* ------------------------------------------------------------------ 1. how grave is it */

const USES = [
  { value: "toilet", label: "Toilet", rule: ROOM_RULE.toilet },
  { value: "kitchen", label: "Kitchen", rule: ROOM_RULE.kitchen },
  { value: "stair", label: "Staircase", rule: ROOM_RULE.stair },
  { value: "water", label: "Borewell or sump", rule: SITE_RULE.water },
  { value: "tank", label: "Overhead tank", rule: SITE_RULE.tank },
  { value: "septic", label: "Septic tank", rule: SITE_RULE.septic },
] as const;

type UseKey = (typeof USES)[number]["value"];

function zonesWith(fit: Record<Zone, Fit>, level: Fit) {
  return ZONE_GRID.flat()
    .filter((z) => fit[z] === level)
    .map(zoneName);
}

export function SeverityBoard() {
  const [use, setUse] = useState<UseKey>("toilet");
  const [zone, setZone] = useState<Zone>("NE");
  const chosen = USES.find((u) => u.value === use) ?? USES[0];
  const { fit, rule, conflict } = chosen.rule;
  const never = zonesWith(fit, "never");
  const avoid = zonesWith(fit, "avoid");
  const level = fit[zone];
  const verdict =
    level === "never"
      ? "This is the gravest kind of defect in these tables."
      : level === "avoid"
        ? "A defect, but a lighter one than a “never”."
        : "Not a defect in these tables.";

  return (
    <Figure
      title="How grave is it?"
      caption="Pick a use, then tap a zone on the map. North is at the top."
      controls={<Segmented label="Use" size="sm" options={USES.map((u) => ({ value: u.value, label: u.label }))} value={use} onChange={(v) => setUse(v as UseKey)} />}
    >
      <ZoneMap fit={fit} value={zone} onPick={setZone} ariaLabel={`Fit of ${chosen.label} in the nine zones, north at the top`} />
      <div className="mt-2">
        <FitLegend />
      </div>
      <p className="mt-3 text-center text-sm font-semibold" aria-live="polite">
        {chosen.label} in the {zoneName(zone)}: <span style={{ color: FIT_COLOR[level] }}>{FIT_LABEL[level]}</span>. {verdict}
      </p>
      <div className="mt-3 space-y-1 text-sm text-zinc-700">
        <p>
          <strong>Never:</strong> {never.length ? never.join(", ") : "no zone"}.
        </p>
        <p>
          <strong>Avoid:</strong> {avoid.length ? avoid.join(", ") : "no zone"}.
        </p>
        <p>{rule}</p>
        {conflict ? <p className="text-zinc-500">Sources differ: {conflict}</p> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. defect picker */

interface Defect {
  key: string;
  label: string;
  /** Fixes that change the building or how it is used. */
  change: string[];
  /** Symbolic objects that the research notes list for this fault. */
  symbols: string[];
  /** A habit listed beside the symbols: it is not an object and does not alter the building. */
  habit?: string;
}

const DEFECTS: Defect[] = [
  {
    key: "ne-toilet",
    label: "North-east toilet",
    change: ["Stop using the toilet, or make the room a store (the tables still rate a north-east store “avoid”, a lighter fault than “never”).", "Swap the uses of rooms."],
    symbols: ["Pale paint", "Salt", "Mirror", "Yantra", "Metal strips"],
    habit: "Keep the door shut.",
  },
  {
    key: "sw-bore",
    label: "South-west borewell",
    change: ["Add a sump in the north-east and use it for drinking water."],
    symbols: ["Red paint", "Yantras", "Buried pyramids"],
  },
  {
    key: "sw-door",
    label: "South-west door",
    change: ["Move the door leaf to a better pada (door position) in the same wall."],
    symbols: ["Symbols", "Metal strips"],
    habit: "Keep the door closed.",
  },
  {
    key: "cut-ne",
    label: "Cut north-east corner",
    change: ["Square off the irregular plot with a compound wall or fence.", "Mark the cut north-east and keep it open."],
    symbols: [],
  },
  {
    key: "ext-sw",
    label: "Extended south-west",
    change: ["Square off the irregular plot with a compound wall or fence."],
    symbols: ["Copper wire", "Metal strips"],
  },
  {
    key: "road",
    label: "Road hitting the plot",
    change: ["Build a wall.", "Plant dense trees.", "Shift the gate off the road’s line."],
    symbols: [],
  },
  {
    key: "slope",
    label: "Ground sloping to south or west",
    change: ["Raise soil on the south and west so that the north-east is lowest."],
    symbols: [],
  },
];

export function DefectPicker() {
  const [key, setKey] = useState(DEFECTS[0].key);
  const d = DEFECTS.find((x) => x.key === key) ?? DEFECTS[0];
  const badHits = STREET_FOCUS.filter((s) => s.verdict === "bad" || s.verdict === "worst").map((s) => s.name.toLowerCase());

  return (
    <Figure title="Choose a fault, see both kinds of fix" caption="Only what the research notes hold is listed. A listed fix is not a promise that it works.">
      <div className="flex flex-wrap gap-2">
        {DEFECTS.map((x) => (
          <Button key={x.key} size="sm" variant={x.key === key ? "primary" : "secondary"} onClick={() => setKey(x.key)}>
            {x.label}
          </Button>
        ))}
      </div>
      <p className="mt-3 text-sm font-semibold" aria-live="polite">
        {d.label}: {d.change.length} building or use {d.change.length === 1 ? "fix" : "fixes"}, {d.symbols.length} symbolic {d.symbols.length === 1 ? "item" : "items"}.
      </p>
      {d.key === "road" ? <p className="mt-1 text-sm text-zinc-600">Not every road hit is a fault. The bad ones are: {badHits.join(", ")}.</p> : null}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border-2 border-emerald-600 p-3 text-sm">
          <p className="font-bold">Changes the building or its use</p>
          <ul className="mt-1 list-disc pl-5">
            {d.change.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border-2 border-dashed border-zinc-400 p-3 text-sm">
          <p className="font-bold">Symbolic objects</p>
          {d.symbols.length ? (
            <ul className="mt-1 list-disc pl-5">
              {d.symbols.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-zinc-600">The notes give no example for this fault.</p>
          )}
          {d.habit ? <p className="mt-2 text-zinc-600">Also listed with these, though it is a habit and not an object: {d.habit}</p> : null}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. sorting game */

type Kind = "change" | "object";

const KIND_LABEL: Record<Kind, string> = { change: "Changes the building or its use", object: "Symbolic object" };

const REMEDIES: { text: string; kind: Kind; why: string }[] = [
  { text: "Move the door leaf to a better position in the same wall.", kind: "change", why: "The opening itself is in a new place." },
  { text: "A bowl of sea salt for a north-east toilet.", kind: "object", why: "The toilet stays where it is and is still used." },
  { text: "Stop using a wrongly placed toilet and make it a store.", kind: "change", why: "The room now has a different use." },
  { text: "Buried pyramids for a south-west borewell.", kind: "object", why: "The borewell is still in the south-west." },
  { text: "Add a sump in the north-east and drink its water.", kind: "change", why: "A new water store is built and the daily use moves to it." },
  { text: "A mirror for a north-east toilet.", kind: "object", why: "Nothing moves. Consultant pages say mirror cures came from Feng Shui." },
  { text: "Square off an irregular plot with a compound wall or fence.", kind: "change", why: "The shape of the walled plot changes." },
  { text: "Copper wire for an extended south-west.", kind: "object", why: "The plot keeps its shape." },
  { text: "Raise the soil on the south and west.", kind: "change", why: "The slope of the ground changes." },
  { text: "Red paint for a south-west borewell.", kind: "object", why: "A colour is a symbol. The water has not moved." },
];

export function RemedySort() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<Kind | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= REMEDIES.length;
  const item = done ? null : REMEDIES[i];

  return (
    <Figure title="Sort the remedy" caption="Does the fix change the house, or place a symbol in it?">
      {item ? (
        <div>
          <p className="text-xs text-zinc-500">
            {i + 1} of {REMEDIES.length} · score {score}
          </p>
          <p className="mt-1 rounded-lg border border-zinc-300 p-3 text-base font-semibold">{item.text}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["change", "object"] as Kind[]).map((k) => (
              <Button
                key={k}
                variant={pick === k ? "primary" : "secondary"}
                disabled={pick !== null && pick !== k}
                onClick={() => {
                  if (pick !== null) return;
                  setPick(k);
                  if (k === item.kind) setScore((s) => s + 1);
                }}
              >
                {KIND_LABEL[k]}
              </Button>
            ))}
          </div>
          {pick ? (
            <div className="mt-3">
              <p className="text-sm" aria-live="polite" style={{ color: pick === item.kind ? FIT_COLOR.best : FIT_COLOR.never }}>
                <strong>{pick === item.kind ? "Right." : "Not quite."}</strong> {KIND_LABEL[item.kind]}.
              </p>
              <p className="text-sm text-zinc-700">{item.why}</p>
              <div className="mt-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setI(i + 1);
                    setPick(null);
                  }}
                >
                  {i + 1 === REMEDIES.length ? "See score" : "Next"}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div>
          <p className="text-base font-semibold" aria-live="polite">
            You sorted {score} of {REMEDIES.length} correctly.
          </p>
          <div className="mt-2">
            <Button
              size="sm"
              onClick={() => {
                setI(0);
                setScore(0);
              }}
            >
              Play again
            </Button>
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. move the door leaf */

const SIDES: { value: Side; label: string }[] = [
  { value: "S", label: "South wall" },
  { value: "W", label: "West wall" },
  { value: "N", label: "North wall" },
  { value: "E", label: "East wall" },
];

/** Starting door position: near the south-west end of the south and west walls, near the other poor end elsewhere. */
const START: Record<Side, number> = { S: 10, W: 90, N: 10, E: 90 };

const PADA_COLOR = { good: FIT_COLOR.best, mixed: FIT_COLOR.ok, bad: FIT_COLOR.avoid };
const PADA_WORD = { good: "good", mixed: "a lesser result", bad: "bad" };

export function DoorMove() {
  const [side, setSide] = useState<Side>("S");
  const [pct, setPct] = useState(START.S);

  const horizontal = side === "N" || side === "S";
  const t = pct / 100;
  const pada = PADAS[side][padaAt(side, t) - 1];
  const targets = PADAS[side].filter((p) => p.bs === "good" && p.uccha);
  const middle = t === 0.5;
  const exalted = isUccha(side, t);
  const fixed = pada.bs === "good" && exalted;
  const mids = targets.map((p) => {
    const [a, b] = padaRange(side, p.n);
    return (a + b) / 2;
  });
  const nearest = mids.reduce((best, m) => (Math.abs(m - t) < Math.abs(best - t) ? m : best), mids[0]);
  const way = horizontal ? (nearest > t ? "east" : "west") : nearest > t ? "south" : "north";

  const len = 280;
  const from = 30;
  const doorAt = Math.round(from + t * len);

  return (
    <Figure
      title="Move the door, keep the wall"
      caption="Slide the centre of the door along one wall. Colours show the old text’s verdict for each pada. The thick line marks the exalted half."
      controls={
        <div className="space-y-3">
          <Segmented
            size="sm"
            options={SIDES}
            value={side}
            onChange={(v) => {
              setSide(v as Side);
              setPct(START[v as Side]);
            }}
          />
          <Slider
            label="Centre of the door"
            value={pct}
            onChange={setPct}
            min={2}
            max={98}
            step={1}
            format={(v) => `${v}% from the ${horizontal ? "west" : "north"} end`}
          />
        </div>
      }
    >
      <svg
        viewBox={horizontal ? "0 0 340 130" : "0 0 200 340"}
        className="mx-auto block h-auto w-full"
        style={{ maxWidth: horizontal ? 420 : 220 }}
        role="img"
        aria-label={`The ${side === "N" ? "north" : side === "S" ? "south" : side === "E" ? "east" : "west"} wall cut into eight padas, north at the top`}
      >
        <text x={horizontal ? 170 : 40} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>N ↑</text>
        {PADAS[side].map((p) => {
          const [a, b] = padaRange(side, p.n);
          const start = Math.round((from + a * len) * 1000) / 1000;
          const size = Math.round((b - a) * len * 1000) / 1000;
          const color = PADA_COLOR[p.bs];
          return (
            <g key={p.n}>
              <rect x={horizontal ? start : 80} y={horizontal ? 45 : start} width={horizontal ? size : 50} height={horizontal ? 40 : size} fill={color} stroke="#ffffff" />
              <text
                x={horizontal ? start + size / 2 : 105}
                y={horizontal ? 70 : start + size / 2 + 5}
                textAnchor="middle"
                fontSize={13}
                fontWeight={700}
                fill={textOn(color)}
              >
                {p.n}
              </text>
              {p.uccha ? (
                <rect x={horizontal ? start : 72} y={horizontal ? 89 : start} width={horizontal ? size : 5} height={horizontal ? 5 : size} fill={C.ink} />
              ) : null}
            </g>
          );
        })}
        {horizontal ? (
          <>
            <path d={`M ${doorAt} 44 l -8 -16 h 16 z`} fill={C.ink} />
            <text x={30} y={112} fontSize={12} fill={C.muted}>west end</text>
            <text x={310} y={112} fontSize={12} textAnchor="end" fill={C.muted}>east end</text>
          </>
        ) : (
          <>
            <path d={`M 131 ${doorAt} l 16 -8 v 16 z`} fill={C.ink} />
            <text x={105} y={25} fontSize={12} textAnchor="middle" fill={C.muted}>north end</text>
            <text x={105} y={327} fontSize={12} textAnchor="middle" fill={C.muted}>south end</text>
          </>
        )}
      </svg>
      <Narration>
        <span aria-live="polite">
          Door centre in pada {pada.n} ({pada.deity}). The old text: {pada.result.toLowerCase()} ({PADA_WORD[pada.bs]}).{" "}
          {middle ? null : `It is in the ${exalted ? "exalted (uccha)" : "debilitated (neecha)"} half. `}
          <strong>
            {middle
              ? "The centre is on the exact middle of the wall, which most guides avoid (one Telugu column allows it). Move it a little into the exalted half."
              : fixed
                ? "Both readings are satisfied here."
                : `Move the door ${way}, to pada ${targets.map((p) => p.n).join(" or ")}, to satisfy both.`}
          </strong>
        </span>
      </Narration>
      <p className="mt-2 text-xs text-zinc-500">
        Exalted half of this wall: {UCCHA[side].english}. Present-day lists differ from the old text for some padas. On the 81-square plan the wall is cut in nine and the good stretch is narrower; the Main door and gate lesson gives the band where the eight-part, nine-part and exalted-half readings agree. An engineer should check any change to a wall opening.
      </p>
    </Figure>
  );
}
