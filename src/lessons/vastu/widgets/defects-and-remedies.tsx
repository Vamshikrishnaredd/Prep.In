"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/lang";
import { FitLegend, ZoneMap } from "@/components/vastu/zone-map";
import { C, textOn } from "@/components/viz/colors";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration } from "@/components/viz/figure";
import { mix } from "@/lib/i18n";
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
  return ZONE_GRID.flat().filter((z) => fit[z] === level);
}

export function SeverityBoard() {
  const t = useT();
  const zoneName = (z: Zone) => t(DIRECTION[z].name).toLowerCase();
  const [use, setUse] = useState<UseKey>("toilet");
  const [zone, setZone] = useState<Zone>("NE");
  const chosen = USES.find((u) => u.value === use) ?? USES[0];
  const { fit, rule, conflict } = chosen.rule;
  const never = zonesWith(fit, "never").map(zoneName);
  const avoid = zonesWith(fit, "avoid").map(zoneName);
  const level = fit[zone];
  const verdict =
    level === "never"
      ? "This is the gravest kind of defect in these tables."
      : level === "avoid"
        ? "A defect, but a lighter one than a “never”."
        : "Not a defect in these tables.";

  return (
    <Figure
      title={t("How grave is it?")}
      caption={t("Pick a use, then tap a zone on the map. North is at the top.")}
      controls={<Segmented label={t("Use")} size="sm" options={USES.map((u) => ({ value: u.value, label: t(u.label) }))} value={use} onChange={(v) => setUse(v as UseKey)} />}
    >
      <ZoneMap fit={fit} value={zone} onPick={setZone} ariaLabel={t("Fit of {use} in the nine zones, north at the top", { use: t(chosen.label) })} />
      <div className="mt-2">
        <FitLegend />
      </div>
      <p className="mt-3 text-center text-sm font-semibold" aria-live="polite">
        {mix(t("{use} in the {zone}: {fit}. {verdict}"), {
          use: t(chosen.label),
          zone: zoneName(zone),
          fit: <span style={{ color: FIT_COLOR[level] }}>{t(FIT_LABEL[level])}</span>,
          verdict: t(verdict),
        })}
      </p>
      <div className="mt-3 space-y-1 text-sm text-zinc-700">
        <p>
          <strong>{t("Never:")}</strong> {never.length ? never.join(", ") : t("no zone")}.
        </p>
        <p>
          <strong>{t("Avoid:")}</strong> {avoid.length ? avoid.join(", ") : t("no zone")}.
        </p>
        <p>{t(rule)}</p>
        {conflict ? <p className="text-zinc-500">{t("Sources differ: {conflict}", { conflict: t(conflict) })}</p> : null}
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
  const t = useT();
  const [key, setKey] = useState(DEFECTS[0].key);
  const d = DEFECTS.find((x) => x.key === key) ?? DEFECTS[0];
  const badHits = STREET_FOCUS.filter((s) => s.verdict === "bad" || s.verdict === "worst").map((s) => t(s.name).toLowerCase());

  return (
    <Figure title={t("Choose a fault, see both kinds of fix")} caption={t("Only what the research notes hold is listed. A listed fix is not a promise that it works.")}>
      <div className="flex flex-wrap gap-2">
        {DEFECTS.map((x) => (
          <Button key={x.key} size="sm" variant={x.key === key ? "primary" : "secondary"} onClick={() => setKey(x.key)}>
            {t(x.label)}
          </Button>
        ))}
      </div>
      <p className="mt-3 text-sm font-semibold" aria-live="polite">
        {mix(t("{fault}: {fixes}, {items}."), {
          fault: t(d.label),
          fixes: d.change.length === 1 ? t("{n} building or use fix", { n: 1 }) : t("{n} building or use fixes", { n: d.change.length }),
          items: d.symbols.length === 1 ? t("{n} symbolic item", { n: 1 }) : t("{n} symbolic items", { n: d.symbols.length }),
        })}
      </p>
      {d.key === "road" ? <p className="mt-1 text-sm text-zinc-600">{t("Not every road hit is a fault. The bad ones are: {list}.", { list: badHits.join(", ") })}</p> : null}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border-2 border-emerald-600 p-3 text-sm">
          <p className="font-bold">{t("Changes the building or its use")}</p>
          <ul className="mt-1 list-disc pl-5">
            {d.change.map((c) => (
              <li key={c}>{t(c)}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border-2 border-dashed border-zinc-400 p-3 text-sm">
          <p className="font-bold">{t("Symbolic objects")}</p>
          {d.symbols.length ? (
            <ul className="mt-1 list-disc pl-5">
              {d.symbols.map((c) => (
                <li key={c}>{t(c)}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-zinc-600">{t("The notes give no example for this fault.")}</p>
          )}
          {d.habit ? <p className="mt-2 text-zinc-600">{t("Also listed with these, though it is a habit and not an object: {habit}", { habit: t(d.habit) })}</p> : null}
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
  const t = useT();
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<Kind | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= REMEDIES.length;
  const item = done ? null : REMEDIES[i];

  return (
    <Figure title={t("Sort the remedy")} caption={t("Does the fix change the house, or place a symbol in it?")}>
      {item ? (
        <div>
          <p className="text-xs text-zinc-500">
            {t("{i} of {n} · score {score}", { i: i + 1, n: REMEDIES.length, score })}
          </p>
          <p className="mt-1 rounded-lg border border-zinc-300 p-3 text-base font-semibold">{t(item.text)}</p>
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
                {t(KIND_LABEL[k])}
              </Button>
            ))}
          </div>
          {pick ? (
            <div className="mt-3">
              <p className="text-sm" aria-live="polite" style={{ color: pick === item.kind ? FIT_COLOR.best : FIT_COLOR.never }}>
                <strong>{pick === item.kind ? t("Right.") : t("Not quite.")}</strong> {t(KIND_LABEL[item.kind])}.
              </p>
              <p className="text-sm text-zinc-700">{t(item.why)}</p>
              <div className="mt-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setI(i + 1);
                    setPick(null);
                  }}
                >
                  {i + 1 === REMEDIES.length ? t("See score") : t("Next")}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div>
          <p className="text-base font-semibold" aria-live="polite">
            {t("You sorted {score} of {n} correctly.", { score, n: REMEDIES.length })}
          </p>
          <div className="mt-2">
            <Button
              size="sm"
              onClick={() => {
                setI(0);
                setScore(0);
              }}
            >
              {t("Play again")}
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
  const t = useT();
  const [side, setSide] = useState<Side>("S");
  const [pct, setPct] = useState(START.S);

  const horizontal = side === "N" || side === "S";
  const at = pct / 100;
  const pada = PADAS[side][padaAt(side, at) - 1];
  const targets = PADAS[side].filter((p) => p.bs === "good" && p.uccha);
  const middle = at === 0.5;
  const exalted = isUccha(side, at);
  const fixed = pada.bs === "good" && exalted;
  const mids = targets.map((p) => {
    const [a, b] = padaRange(side, p.n);
    return (a + b) / 2;
  });
  const nearest = mids.reduce((best, m) => (Math.abs(m - at) < Math.abs(best - at) ? m : best), mids[0]);
  const way = horizontal ? (nearest > at ? "east" : "west") : nearest > at ? "south" : "north";

  const len = 280;
  const from = 30;
  const doorAt = Math.round(from + at * len);

  return (
    <Figure
      title={t("Move the door, keep the wall")}
      caption={t("Slide the centre of the door along one wall. Colours show the old text’s verdict for each pada. The thick line marks the exalted half.")}
      controls={
        <div className="space-y-3">
          <Segmented
            size="sm"
            options={SIDES.map((s) => ({ value: s.value, label: t(s.label) }))}
            value={side}
            onChange={(v) => {
              setSide(v as Side);
              setPct(START[v as Side]);
            }}
          />
          <Slider
            label={t("Centre of the door")}
            value={pct}
            onChange={setPct}
            min={2}
            max={98}
            step={1}
            format={(v) => (horizontal ? t("{v}% from the west end", { v }) : t("{v}% from the north end", { v }))}
          />
        </div>
      }
    >
      <svg
        viewBox={horizontal ? "0 0 340 130" : "0 0 200 340"}
        className="mx-auto block h-auto w-full"
        style={{ maxWidth: horizontal ? 420 : 220 }}
        role="img"
        aria-label={t("The {side} wall cut into eight padas, north at the top", { side: t(side === "N" ? "north" : side === "S" ? "south" : side === "E" ? "east" : "west") })}
      >
        <text x={horizontal ? 170 : 40} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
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
            <text x={30} y={112} fontSize={12} fill={C.muted}>{t("west end")}</text>
            <text x={310} y={112} fontSize={12} textAnchor="end" fill={C.muted}>{t("east end")}</text>
          </>
        ) : (
          <>
            <path d={`M 131 ${doorAt} l 16 -8 v 16 z`} fill={C.ink} />
            <text x={105} y={25} fontSize={12} textAnchor="middle" fill={C.muted}>{t("north end")}</text>
            <text x={105} y={327} fontSize={12} textAnchor="middle" fill={C.muted}>{t("south end")}</text>
          </>
        )}
      </svg>
      <Narration>
        <span aria-live="polite">
          {mix(t("Door centre in pada {n} ({deity}). The old text: {result} ({word})."), {
            n: pada.n,
            deity: t(pada.deity, undefined, "pada"),
            result: t(pada.result).toLowerCase(),
            word: t(PADA_WORD[pada.bs]),
          })}{" "}
          {middle ? null : <>{exalted ? t("It is in the exalted (uccha) half.") : t("It is in the debilitated (neecha) half.")} </>}
          <strong>
            {middle
              ? t("The centre is on the exact middle of the wall, which most guides avoid (one Telugu column allows it). Move it a little into the exalted half.")
              : fixed
                ? t("Both readings are satisfied here.")
                : mix(t("Move the door {way}, to pada {padas}, to satisfy both."), { way: t(way), padas: targets.map((p) => p.n).join(t(" or ")) })}
          </strong>
        </span>
      </Narration>
      <p className="mt-2 text-xs text-zinc-500">
        {mix(t("Exalted half of this wall: {half}. Present-day lists differ from the old text for some padas. On the 81-square plan the wall is cut in nine and the good stretch is narrower; the Main door and gate lesson gives the band where the eight-part, nine-part and exalted-half readings agree. An engineer should check any change to a wall opening."), { half: t(UCCHA[side].english) })}
      </p>
    </Figure>
  );
}
