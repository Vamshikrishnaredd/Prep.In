"use client";

import Link from "next/link";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useLang, useT, type T } from "@/components/i18n/lang";
import { PlanLegend, PlanView } from "@/components/vastu/plan-view";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { usePhone } from "@/components/viz/use-phone";
import { mix } from "@/lib/i18n";
import { DEFAULT_INPUT, makePlan } from "@/lib/vastu";
import { doorBesideStair, shortestFront, stairCover } from "@/lib/vastu/front";
import { planText } from "@/lib/vastu/plan-text";
import type { Plan, PlanInput, RoomType, Side, SiteItem, SiteItemType, Zone } from "@/lib/vastu";
import {
  DIRECTION,
  DOOR_CENTRE,
  DOOR_CHOICE,
  FACING_NAME,
  FIT_COLOR,
  OUTSIDE_STAIR,
  ROOM_RULE,
  SITE_RULE,
  doorCentreRange,
  ftIn,
  padaRange,
  readDoor,
  zoneOfRect,
} from "@/lib/vastu/rules";
import { BLOCK_D, BLOCK_L, MAIN_DOOR } from "@/lib/vastu/templates";

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const SIDES: Side[] = ["N", "E", "S", "W"];
const FACINGS: { value: Side; label: string }[] = SIDES.map((s) => ({ value: s, label: FACING_NAME[s] }));
/** "north-west", "north": a direction inside a sentence. */
const zoneName = (t: T, z: Zone) => t(z === "C" ? "Centre" : DIRECTION[z].name).toLowerCase();
const lower = (t: T, s: Side) => t(FACING_NAME[s]).toLowerCase();
/** "a north-facing", "an east-facing": the words before "house". */
const facingWords = (t: T, s: Side) => t(`${s === "E" ? "an" : "a"} ${FACING_NAME[s].toLowerCase()}-facing`);
/** The end a wall is measured from: the west end of a north or south wall, the north end of an east or west wall. */
const startEnd = (s: Side) => (s === "N" || s === "S" ? "west" : "north");

function Verdict({ color, children }: { color: string; children: ReactNode }) {
  return (
    <div className="mt-3 rounded-lg border border-l-4 border-zinc-200 bg-white px-3 py-2 text-sm leading-relaxed text-zinc-700" style={{ borderLeftColor: color }} aria-live="polite">
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ the same home on four plots */

export const PLOTS = [
  { value: "30x40", label: "30 × 40", frontage: 30, depth: 40 },
  { value: "30x50", label: "30 × 50", frontage: 30, depth: 50 },
  { value: "40x60", label: "40 × 60", frontage: 40, depth: 60 },
] as const;
type PlotKey = (typeof PLOTS)[number]["value"];
const HOMES: { value: 1 | 2 | 3; label: string }[] = [
  { value: 1, label: "1 BHK" },
  { value: 2, label: "2 BHK" },
  { value: 3, label: "3 BHK" },
];
const LEVELS: { value: 0 | 1; label: string }[] = [
  { value: 0, label: "Ground only" },
  { value: 1, label: "G+1" },
];

interface Ask {
  plot: PlotKey;
  bhk: 1 | 2 | 3;
  upper: 0 | 1;
}
/** The request the lesson page draws on the server: it must stay the plan maker's own default. */
const FIRST: Ask = { plot: "30x40", bhk: 2, upper: 0 };
const isFirst = (a: Ask) => a.plot === FIRST.plot && a.bhk === FIRST.bhk && a.upper === FIRST.upper;

function inputFor(ask: Ask, facing: Side): PlanInput {
  const plot = PLOTS.find((p) => p.value === ask.plot) ?? PLOTS[0];
  return { ...DEFAULT_INPUT, frontage: plot.frontage, depth: plot.depth, facing, bhk: ask.bhk, upper: ask.upper, mode: "separate" };
}

/** Plans already made in this visit, so that going back to a choice costs nothing. */
const MADE = new Map<string, Plan[]>();
function plansFor(ask: Ask): Plan[] {
  const key = `${ask.plot}|${ask.bhk}|${ask.upper}`;
  const old = MADE.get(key);
  if (old) return old;
  const plans = SIDES.map((facing) => makePlan(inputFor(ask, facing)));
  MADE.set(key, plans);
  return plans;
}

function openOf(plan: Plan): Record<Side, number> {
  const { plot, house } = plan;
  return { N: r3(house.y - plot.y), S: r3(plot.y + plot.h - house.y - house.h), W: r3(house.x - plot.x), E: r3(plot.x + plot.w - house.x - house.w) };
}

/* --- the small drawings --- */

const CELL = 150;
const ROAD = 9;
const LETTER: Partial<Record<RoomType, string>> = { kitchen: "K", master: "M", bed: "B", toilet: "T", pooja: "P", living: "L", dining: "D" };
const TINT: Partial<Record<RoomType, string>> = { kitchen: "#fed7aa", master: "#bfdbfe", bed: "#dbeafe", toilet: "#e2e8f0", pooja: "#fde68a" };

function siteMark(item: SiteItem, i: number, X: (v: number) => number, Y: (v: number) => number, L: (v: number) => number): ReactNode {
  const key = `${item.type}-${i}`;
  const box = { x: X(item.x), y: Y(item.y), width: Math.max(3, L(item.w)), height: Math.max(3, L(item.h)) };
  const cx = X(item.x + item.w / 2);
  const cy = Y(item.y + item.h / 2);
  switch (item.type) {
    case "gate":
      return <rect key={key} {...box} fill="#b45309" />;
    case "stair":
      return <rect key={key} {...box} fill="#ddd6fe" stroke="#6d28d9" strokeWidth={0.8} />;
    case "sump":
      return <rect key={key} {...box} fill="#bfdbfe" stroke="#1d4ed8" strokeWidth={0.8} />;
    case "borewell":
      return <circle key={key} cx={cx} cy={cy} r={2.2} fill="#1d4ed8" />;
    case "septic":
      return <rect key={key} {...box} fill="#e7d3b5" stroke="#92400e" strokeWidth={0.8} />;
    case "bike":
    case "parking":
      return <rect key={key} {...box} fill="none" stroke="#71717a" strokeWidth={0.8} strokeDasharray="2 1.5" />;
    case "tulsi":
      return <circle key={key} cx={cx} cy={cy} r={2} fill="#15803d" />;
    default:
      return null;
  }
}

function Thumb({ plan, k, on, onPick }: { plan: Plan; k: number; on: boolean; onPick: () => void }) {
  const t = useT();
  const te = useLang() === "te";
  const facing = plan.input.facing;
  const { plot, house } = plan;
  const flat = facing === "N" || facing === "S";
  const ox = (CELL - plot.w * k - (flat ? 0 : ROAD)) / 2 + (facing === "W" ? ROAD : 0);
  const oy = (CELL - plot.h * k - (flat ? ROAD : 0)) / 2 + (facing === "N" ? ROAD : 0);
  const X = (x: number) => r3(ox + x * k);
  const Y = (y: number) => r3(oy + y * k);
  const L = (v: number) => r3(v * k);
  const road =
    facing === "N"
      ? { x: X(0), y: r3(Y(0) - ROAD), width: L(plot.w), height: ROAD - 2 }
      : facing === "S"
        ? { x: X(0), y: r3(Y(plot.h) + 2), width: L(plot.w), height: ROAD - 2 }
        : facing === "W"
          ? { x: r3(X(0) - ROAD), y: Y(0), width: ROAD - 2, height: L(plot.h) }
          : { x: r3(X(plot.w) + 2), y: Y(0), width: ROAD - 2, height: L(plot.h) };
  const floor = plan.ok ? plan.floors[0] : undefined;
  const door = floor?.doors.find((d) => d.kind === "main");
  const again = plan.checks.filter((c) => c.level === "warn" || c.level === "bad").length;
  const name = t("{side} facing", { side: t(FACING_NAME[facing], undefined, "facing") });
  const status = !plan.ok
    ? t("No plan fits")
    : again === 0
      ? t("{bhk} BHK · nothing to look at again", { bhk: plan.bhk })
      : t("{bhk} BHK · {n} to look at again", { bhk: plan.bhk, n: again });
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={
        on
          ? "flex min-w-0 flex-col rounded-xl border-2 border-indigo-600 bg-indigo-50/60 p-1.5 text-left"
          : "flex min-w-0 flex-col rounded-xl border-2 border-zinc-200 bg-white p-1.5 text-left hover:border-zinc-300"
      }
    >
      <div className="px-1 text-[13px] font-semibold text-zinc-900">{name}</div>
      <svg viewBox={`0 0 ${CELL} ${CELL}`} className="block h-auto w-full" role="img" aria-label={t("{name}: small plan, north at the top", { name })}>
        <rect {...road} fill="#d4d4d8" />
        <rect x={X(0)} y={Y(0)} width={L(plot.w)} height={L(plot.h)} fill="#f3f6ec" stroke="#71717a" />
        {floor && <rect x={X(house.x)} y={Y(house.y)} width={L(house.w)} height={L(house.h)} fill="#ffffff" stroke="#27272a" strokeWidth={1.4} />}
        {floor?.rooms.map((room) => {
          const open = room.group === "hall";
          const letter = LETTER[room.type];
          const fits = L(room.w) >= 12 && L(room.h) >= 11;
          return (
            <g key={room.id}>
              {!open && <rect x={X(room.x)} y={Y(room.y)} width={L(room.w)} height={L(room.h)} fill={TINT[room.type] ?? "#fafafa"} stroke="#a1a1aa" strokeWidth={0.6} />}
              {letter && fits && (
                <text x={X(room.x + room.w / 2)} y={Y(room.y + room.h / 2)} textAnchor="middle" dominantBaseline="central" fontSize={te ? 10.5 : 9} fontWeight={700} fill="#27272a">
                  {t(letter)}
                </text>
              )}
            </g>
          );
        })}
        {plan.site.map((item, i) => siteMark(item, i, X, Y, L))}
        {door &&
          (door.vertical ? (
            <line x1={X(door.at)} y1={Y(door.from)} x2={X(door.at)} y2={Y(door.to)} stroke="#b45309" strokeWidth={3.2} />
          ) : (
            <line x1={X(door.from)} y1={Y(door.at)} x2={X(door.to)} y2={Y(door.at)} stroke="#b45309" strokeWidth={3.2} />
          ))}
      </svg>
      <div className="px-1 text-[12px] leading-snug text-zinc-600">{status}</div>
    </button>
  );
}

/* --- what stays and what moves --- */

interface Line {
  label: string;
  /** What is shown for each facing, in the order north, east, south, west. */
  cells: string[];
  /** What is compared to decide "the same on all four"; the cells themselves when left out. */
  keys?: string[];
  /** A part of the front: it is placed by the road, not by a compass direction. */
  front?: boolean;
}

/** Which half of a side a stretch of it lies in: sides are measured from the west end (north, south) or the north end (east, west). */
function halfOf(side: Side, from: number, to: number, length: number): string {
  const first = (from + to) / 2 < length / 2;
  return side === "N" || side === "S" ? (first ? "west" : "east") : first ? "north" : "south";
}

/** The corner of the front of the house an outside staircase stands at. */
function stairCorner(plan: Plan): Zone | null {
  const stair = plan.site.find((s) => s.type === "stair");
  if (!stair) return null;
  const facing = plan.input.facing;
  const { house } = plan;
  if (facing === "N" || facing === "S") return `${facing}${stair.x + stair.w / 2 < house.x + house.w / 2 ? "W" : "E"}` as Zone;
  return `${stair.y + stair.h / 2 < house.y + house.h / 2 ? "N" : "S"}${facing}` as Zone;
}

const listed = (zones: Zone[]) => (zones.length ? [...new Set(zones)].join(", ") : "–");

function linesOf(plans: Plan[]): Line[] {
  const rooms = (label: string, types: RoomType[]): Line => ({
    label,
    cells: plans.map((p) => (p.ok ? listed(p.floors[0].rooms.filter((r) => types.includes(r.type)).map((r) => r.zone)) : "–")),
  });
  const site = (label: string, types: SiteItemType[]): Line => ({
    label,
    cells: plans.map((p) => (p.ok ? listed(p.site.filter((s) => types.includes(s.type)).map((s) => s.zone)) : "–")),
  });
  // The pooja: a room of its own, or a shelf in the hall when the hall is small.
  const poojaZone = plans.map((p) => {
    if (!p.ok) return { zone: "–", shelf: false };
    const room = p.floors[0].rooms.find((r) => r.type === "pooja");
    if (room) return { zone: room.zone as string, shelf: false };
    const shelf = p.floors[0].fixtures.find((f) => f.type === "altar");
    return shelf ? { zone: zoneOfRect(shelf, p.house) as string, shelf: true } : { zone: "–", shelf: false };
  });
  const open = plans.map((p) => (p.ok ? openOf(p) : null));
  const lines: Line[] = [
    rooms("Kitchen", ["kitchen"]),
    rooms("Master bedroom", ["master"]),
    rooms("Other bedrooms", ["bed"]),
    { label: "Pooja", cells: poojaZone.map((z) => (z.shelf ? `${z.zone}*` : z.zone)), keys: poojaZone.map((z) => z.zone) },
    rooms("Toilets", ["toilet"]),
    rooms("Living room", ["living"]),
    site("Sump", ["sump"]),
    site("Borewell", ["borewell"]),
    site("Septic tank", ["septic"]),
    {
      label: "Roof tank",
      cells: plans.map((p) => (p.ok ? (p.floors[p.floors.length - 1].items.find((i) => i.type === "tank")?.zone ?? "–") : "–")),
    },
    site("Tulsi", ["tulsi"]),
    { label: "North more open than south", cells: open.map((o) => (o ? (o.N > o.S ? "yes" : "no") : "–")) },
    { label: "East more open than west", cells: open.map((o) => (o ? (o.E > o.W ? "yes" : "no") : "–")) },
    site("Two-wheelers", ["bike", "parking"]),
    { label: "Main door: wall of the house", front: true, cells: plans.map((p) => (p.ok ? (p.floors[0].entry?.side ?? "–") : "–")) },
    {
      label: "Main door: half of that wall",
      front: true,
      cells: plans.map((p) => {
        const e = p.ok ? p.floors[0].entry : undefined;
        return e ? halfOf(e.side, e.from, e.to, e.wallLength) : "–";
      }),
    },
    { label: "Gate: side of the plot", front: true, cells: plans.map((p) => (p.ok && p.gate ? p.gate.side : "–")) },
    {
      label: "Gate: half of that side",
      front: true,
      cells: plans.map((p) => {
        const g = p.ok ? p.gate : undefined;
        return g ? halfOf(g.side, g.from, g.to, g.side === "N" || g.side === "S" ? p.plot.w : p.plot.h) : "–";
      }),
    },
    { label: "Outside staircase: corner of the house front", front: true, cells: plans.map((p) => (p.ok ? (stairCorner(p) ?? "–") : "–")) },
  ];
  return lines.filter((line) => line.cells.some((c) => c !== "–"));
}

const same = (line: Line) => {
  const keys = line.keys ?? line.cells;
  return keys[0] !== "–" && keys.every((c) => c === keys[0]);
};

/** A cell on the Telugu page: the letters of a zone, and words such as "yes" and "west", become whole Telugu words. */
function cellWords(t: T, cell: string): string {
  return cell
    .split(", ")
    .map((part) => {
      const code = part.replace("*", "");
      return t(code === "C" ? "Centre" : code in DIRECTION ? DIRECTION[code as Zone].name : code) + part.slice(code.length);
    })
    .join(", ");
}

function ZoneTable({ title, tone, lines, at }: { title: string; tone: string; lines: Line[]; at: number }) {
  const t = useT();
  const te = useLang() === "te";
  // Whole Telugu words need wider columns than letters do: the longest must fit on a phone 360 px wide.
  const cell = te ? "px-0 py-1.5 text-center text-[12px] leading-snug font-medium text-zinc-900" : "px-1 py-1.5 text-center font-mono text-[12.5px] font-semibold text-zinc-900";
  if (lines.length === 0) return null;
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200">
      <div className="border-l-4 bg-zinc-50 px-3 py-1.5 text-[13px] font-semibold text-zinc-800" style={{ borderLeftColor: tone }}>
        {title}
      </div>
      <table className="w-full table-fixed text-[13px]">
        <thead>
          <tr>
            <th className={te ? "w-[26%] py-1 pr-1 pl-2 text-left text-[12px] font-medium text-zinc-500" : "w-[40%] px-2 py-1 text-left text-[11.5px] font-medium text-zinc-500"}>{t("Road on the")}</th>
            {SIDES.map((s, i) => (
              <th key={s} className={`${te ? "px-0" : "px-1"} py-1 text-center font-semibold ${i === at ? "bg-indigo-50 text-indigo-800" : "text-zinc-600"}`}>
                <abbr title={t(FACING_NAME[s])} className="no-underline">
                  {te ? t(FACING_NAME[s]) : s}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.label} className="border-t border-zinc-100">
              <td className={te ? "py-1.5 pr-1 pl-2 leading-snug text-zinc-700" : "px-2 py-1.5 leading-snug text-zinc-700"}>{t(line.label)}</td>
              {line.cells.map((c, i) => (
                <td key={SIDES[i]} className={i === at ? `bg-indigo-50 ${cell}` : cell}>
                  {te ? cellWords(t, c) : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* --- the chosen plot in words --- */

function Facts({ plan }: { plan: Plan }) {
  const t = useT();
  const facing = plan.input.facing;
  const entry = plan.floors[0]?.entry;
  const gate = plan.gate;
  const open = openOf(plan);
  const again = plan.checks.filter((c) => c.level === "warn" || c.level === "bad");
  const read = entry ? readDoor(entry.side, entry.wallLength, entry.from, entry.to) : null;
  const rows: [string, string][] = [];
  if (entry && read) {
    const values = {
      side: t(FACING_NAME[entry.side]),
      from: ftIn(entry.from),
      to: ftIn(entry.to),
      end: t(startEnd(entry.side)),
      length: ftIn(entry.wallLength),
      pada: read.centrePada.n,
      deity: t(read.centrePada.deity, undefined, "pada"),
    };
    rows.push([
      t("Main door"),
      read.uccha
        ? t(
            "{side} wall of the house, from {from} to {to} measured from its {end} end. The wall is {length} long. The centre of the door is in pada {pada} ({deity}), in the exalted half.",
            values,
          )
        : t("{side} wall of the house, from {from} to {to} measured from its {end} end. The wall is {length} long. The centre of the door is in pada {pada} ({deity}).", values),
    ]);
  }
  if (gate) {
    rows.push([
      t("Gate"),
      t("{side} side of the plot, from {from} to {to} measured from its {end} end.", { side: t(FACING_NAME[gate.side]), from: ftIn(gate.from), to: ftIn(gate.to), end: t(startEnd(gate.side)) }),
    ]);
  }
  const ns = { a: ftIn(open.N), b: ftIn(open.S) };
  const ew = { a: ftIn(open.E), b: ftIn(open.W) };
  rows.push([
    t("Open space"),
    `${open.N > open.S ? t("North {a} and south {b}: north is the more open of the two, as the rule asks.", ns) : t("North {a} and south {b}: north is not the more open of the two.", ns)} ` +
      (open.E > open.W ? t("East {a} and west {b}: east is the more open of the two, as the rule asks.", ew) : t("East {a} and west {b}: east is not the more open of the two.", ew)),
  ]);
  const size = { w: ftIn(plan.house.w), h: ftIn(plan.house.h), bhk: plan.bhk, n: plan.homes };
  rows.push([
    t("House"),
    plan.homes > 1 ? t("{w} east to west and {h} north to south. {bhk} BHK, one home on each of {n} floors.", size) : t("{w} east to west and {h} north to south. {bhk} BHK.", size),
  ]);
  const corner = stairCorner(plan);
  if (corner) {
    const rule = OUTSIDE_STAIR[facing];
    rows.push([
      t("Outside staircase"),
      `${t("Against the front wall, at the {zone} corner of the front of the house.", { zone: zoneName(t, corner) })} ` +
        (corner === rule.corner || corner === rule.second
          ? t("That is where guides put it for {facing} house.", { facing: facingWords(t, facing) })
          : t("Guides give the {place} for {facing} house.", { place: t(rule.text), facing: facingWords(t, facing) })),
    ]);
  }
  const titles = again.map((c) => planText(t, c.title)).join("; ");
  rows.push([
    t("Checks"),
    again.length === 0
      ? t("Every check is met, or is only a note.")
      : again.length === 1
        ? t("1 check says Look again: {titles}.", { titles })
        : t("{n} checks say Look again: {titles}.", { n: again.length, titles }),
  ]);
  return (
    <dl className="mt-3 space-y-1.5 text-[13.5px] leading-relaxed">
      {rows.map(([name, text]) => (
        <div key={name} className="sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3">
          <dt className="font-semibold text-zinc-600">{name}</dt>
          <dd className="text-zinc-800">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FourPlots({ initial }: { initial: Plan[] }) {
  const t = useT();
  const te = useLang() === "te";
  const [ask, setAsk] = useState<Ask>(FIRST);
  const [side, setSide] = useState<Side>("N");
  const phone = usePhone();
  // The width the big drawing may use: measured from its box, so it fits any screen. Until then, a safe guess.
  const [space, setSpace] = useState(0);
  const frame = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => setSpace(Math.floor(entry.contentRect.width)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const width = space > 0 ? space : phone ? 330 : 620;
  const live = useDeferredValue(ask);
  const plans = useMemo(() => (isFirst(live) ? initial : plansFor(live)), [live, initial]);
  const lines = useMemo(() => linesOf(plans), [plans]);
  const busy = live !== ask;
  const k = (CELL - ROAD - 8) / Math.max(...plans.map((p) => Math.max(p.plot.w, p.plot.h)));
  const at = SIDES.indexOf(side);
  const plan = plans[at];
  const floor = plan.ok ? plan.floors[0] : undefined;
  const change = (patch: Partial<Ask>) => setAsk((old) => ({ ...old, ...patch }));
  const flat = side === "N" || side === "S";

  return (
    <Figure
      title={t("The same home on four plots")}
      caption={t(
        "Each plot is the same size and holds the same home. Only the road changes side. North is at the top of every drawing. In the tables, rooms are read in the nine zones of the house and things outside in the nine zones of the plot: N, NE, E, SE, S, SW, W, NW and C for the centre.",
      )}
    >
      <ControlGrid cols={3}>
        <Segmented label={t("Plot: along the road × depth, in feet")} options={PLOTS} value={ask.plot} onChange={(plot) => change({ plot })} />
        <Segmented label={t("Home")} options={HOMES} value={ask.bhk} onChange={(bhk) => change({ bhk })} />
        <Segmented label={t("Floors (G+1: a home on each floor)")} options={LEVELS.map((o) => ({ ...o, label: t(o.label) }))} value={ask.upper} onChange={(upper) => change({ upper })} />
      </ControlGrid>
      <p className="mt-3 text-[13px] text-zinc-500" aria-live="polite">
        {busy ? t("Drawing the four plans…") : t("Tap a plot to open its full drawing further down.")}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {plans.map((p, i) => (
          <Thumb key={SIDES[i]} plan={p} k={k} on={i === at} onPick={() => setSide(SIDES[i])} />
        ))}
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-zinc-500">
        {t(
          "K kitchen, M master bedroom, B bedroom, T toilet, P pooja, L living, D dining. Brown bars: the main door and the gate. Blue: sump and borewell. Tan: septic tank. Purple: outside staircase. Dashed: parking. Green dot: tulsi. Grey band: the road.",
        )}
      </p>

      <ZoneTable title={t("The same on all four plots")} tone={FIT_COLOR.best} lines={lines.filter(same)} at={at} />
      <ZoneTable title={t("Moves with the road", undefined, "table")} tone="#b45309" lines={lines.filter((line) => line.front && !same(line))} at={at} />
      <ZoneTable title={t("Changes with the room that is left")} tone="#71717a" lines={lines.filter((line) => !line.front && !same(line))} at={at} />
      <p className="mt-2 text-[12.5px] leading-relaxed text-zinc-500">
        {t(
          "– means it was not drawn, or no place kept its rules. * a shelf in the hall, not a room of its own. Turning the road turns the plot too: this plot is {a} east to west with the road on the north or the south, and {b} east to west with the road on the east or the west. The house changes shape with it, and the front takes its share of the open space. So a part with more than one accepted place can land in a different one.",
          { a: ftIn(plans[0].plot.w), b: ftIn(plans[1].plot.w) },
        )}
      </p>

      <div className="mt-6 text-sm font-semibold text-zinc-900">
        {t("{side}-facing plot, {w} east to west and {h} north to south", { side: t(FACING_NAME[side], undefined, "facing"), w: ftIn(plan.plot.w), h: ftIn(plan.plot.h) })}
      </div>
      <p className="mt-1 text-[13px] leading-relaxed text-zinc-500">
        {flat
          ? t("The road runs east to west along the {side} side, so the side that is along the road is the east–west size of this plot.", { side: lower(t, side) })
          : t("The road runs north to south along the {side} side, so the side that is along the road is the north–south size of this plot.", { side: lower(t, side) })}
      </p>
      <div ref={frame} className="mt-2">
        {floor ? (
          <PlanView plan={plan} floor={floor} width={width} maxHeight={phone ? 520 : 640} />
        ) : (
          <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">{plan.reason && planText(t, plan.reason)}</p>
        )}
      </div>
      {floor && <PlanLegend />}
      {floor && <Facts plan={plan} />}
      {plan.notes.length > 0 && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13.5px] leading-relaxed text-amber-950">
          <div className="font-semibold">{t("What the plan maker changed or could not keep on this plot")}</div>
          <ul className="mt-1 list-disc pl-5">
            {plan.notes.map((note) => (
              <li key={note}>{planText(t, note)}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[13.5px] text-zinc-600">
        {mix(t("To change the parking, the open spaces or the number of floors, and to read every check, open the {link}."), {
          link: (
            <Link href={te ? "/te/vastu/house-plan-maker" : "/vastu/house-plan-maker"} className="font-semibold text-indigo-700 underline underline-offset-2">
              {t("house plan maker")}
            </Link>
          ),
        })}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ the front wall: door and staircase */

const FT = 6; // pixels to a foot
const INSIDE = 9; // feet of the house drawn behind the wall
const OUTSIDE = 11; // feet drawn in front of it, up to the road

export function FrontWall() {
  const t = useT();
  const te = useLang() === "te";
  const [side, setSide] = useState<Side>("N");
  const [len, setLen] = useState(23);
  const [stair, setStair] = useState(true);
  const [lead, setLead] = useState(0);
  const flat = side === "N" || side === "S";
  const cover = stair ? stairCover(lead) : 0;
  const band = doorCentreRange(side, len, MAIN_DOOR);
  const span = doorBesideStair(side, len, stair, lead);
  const least = shortestFront(side, stair, lead);
  const read = span ? readDoor(side, len, span[0], span[1]) : null;
  const gap = span ? (flat ? span[0] - cover : len - cover - span[1]) : 0;
  const end = t(startEnd(side));
  const [bandA, bandB] = DOOR_CENTRE[side];
  // The exalted half: the east half of a north or south wall, the north half of an east or west wall.
  const half: [number, number] = flat ? [len / 2, len] : [0, len / 2];

  // The Telugu names of the corners are longer than two letters: a little more of the house is drawn to hold them.
  const inside = te ? 12.5 : INSIDE;
  /* The drawing: `a` runs along the wall from its start, `d` runs outwards from the wall (negative is inside the house). */
  const wallPx = len * FT;
  const VW = 340;
  const VH = flat ? (inside + OUTSIDE) * FT + 24 : wallPx + 64;
  const x0 = (VW - wallPx) / 2;
  const y0 = 32;
  const yWall = 12 + (side === "N" ? OUTSIDE : inside) * FT;
  const xWall = (VW - (inside + OUTSIDE) * FT) / 2 + (side === "E" ? inside : OUTSIDE) * FT;
  const P = (a: number, d: number): [number, number] =>
    flat ? [r3(x0 + a * FT), r3(side === "N" ? yWall - d * FT : yWall + d * FT)] : [r3(side === "E" ? xWall + d * FT : xWall - d * FT), r3(y0 + a * FT)];
  const R = (a0: number, a1: number, d0: number, d1: number) => {
    const [xa, ya] = P(a0, d0);
    const [xb, yb] = P(a1, d1);
    return { x: Math.min(xa, xb), y: Math.min(ya, yb), width: r3(Math.abs(xb - xa)), height: r3(Math.abs(yb - ya)) };
  };
  const [wx0, wy0] = P(0, 0);
  const [wx1, wy1] = P(len, 0);
  const stairFrom = flat ? -lead : len - BLOCK_L + lead;
  const [sx, sy] = P(stairFrom + BLOCK_L / 2, BLOCK_D / 2 + 0.25);
  const doorMid = span ? (span[0] + span[1]) / 2 : 0;
  const [dx, dy] = P(doorMid, te ? -6.2 : -4.6);
  const corners: Zone[] = side === "N" ? ["NW", "NE"] : side === "S" ? ["SW", "SE"] : side === "E" ? ["NE", "SE"] : ["NW", "SW"];
  const [corner0, corner1] = corners.map((z) => (te ? t(DIRECTION[z].name) : z));
  const nameSize = te ? 12 : 10;
  const [c0x, c0y] = P(te ? 1.4 : 0.8, -(inside - 1.4));
  const [c1x, c1y] = P(len - (te ? 1.4 : 0.8), -(inside - 1.4));
  const anchor0 = flat || side === "E" ? "start" : "end";
  const anchor1 = flat ? "end" : anchor0;
  const want = band ?? [bandA * len, bandB * len];

  const color = span ? FIT_COLOR.best : FIT_COLOR.avoid;
  const spot = (pada: { n: number; deity: string }) => ({ n: ftIn(doorMid), end, pada: pada.n, deity: t(pada.deity, undefined, "pada") });

  return (
    <Figure
      title={t("One wall, two claims: the door and the staircase")}
      caption={t(
        "The grey band is the road and north is at the top. The numbers are the eight door positions of the wall, the green tint is the exalted half and the solid green bar is the stretch where the centre of the door may fall. The staircase is {length} long and {depth} deep, the size this site draws: that is building practice, not a Vastu rule. Rooms inside can narrow the door's place further.",
        { length: ftIn(BLOCK_L), depth: ftIn(BLOCK_D) },
      )}
    >
      <ControlGrid cols={2}>
        <Segmented label={t("The road is on the")} options={FACINGS.map((o) => ({ ...o, label: t(o.label) }))} value={side} onChange={setSide} />
        <Toggle label={t("Outside staircase (a home on each floor)")} checked={stair} onChange={setStair} />
      </ControlGrid>
      <svg viewBox={`0 0 ${VW} ${r3(VH)}`} className="mx-auto mt-3 block h-auto w-full max-w-md" role="img" aria-label={t("The {side} wall of a house seen from above, with its door and its outside staircase", { side: lower(t, side) })}>
        <text x={8} y={14} fontSize={12} fontWeight={700} fill="#27272a">
          {t("N ↑")}
        </text>
        <rect {...R(-2, len + 2, OUTSIDE - 1.6, OUTSIDE)} fill="#d4d4d8" />
        <rect {...R(0, len, -inside, 0)} fill="#f4f4f5" stroke="#a1a1aa" />
        <rect {...R(half[0], half[1], -2.6, 0)} fill={FIT_COLOR.good} opacity={0.2} />
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
          const [f0, f1] = padaRange(side, n);
          const [tx, ty] = P(((f0 + f1) / 2) * len, -1.3);
          return (
            <g key={n}>
              <rect {...R(f0 * len, f1 * len, -2.6, 0)} fill="none" stroke="#a1a1aa" strokeWidth={0.6} />
              <text x={tx} y={ty} textAnchor="middle" dominantBaseline="central" fontSize={9.5} fill="#52525b">
                {n}
              </text>
            </g>
          );
        })}
        <text x={c0x} y={c0y} textAnchor={anchor0} dominantBaseline="central" fontSize={nameSize} fill="#71717a">
          {corner0}
        </text>
        <text x={c1x} y={c1y} textAnchor={anchor1} dominantBaseline="central" fontSize={nameSize} fill="#71717a">
          {corner1}
        </text>
        <line x1={wx0} y1={wy0} x2={wx1} y2={wy1} stroke="#27272a" strokeWidth={3} />
        <rect {...R(bandA * len, bandB * len, -0.5, 0.5)} fill={FIT_COLOR.best} />
        {stair && (
          <>
            <rect {...R(stairFrom, stairFrom + BLOCK_L, 0.25, BLOCK_D + 0.25)} fill="#ede9fe" stroke="#6d28d9" />
            <text x={sx} y={sy} textAnchor="middle" dominantBaseline="central" fontSize={nameSize} fontWeight={700} fill="#5b21b6">
              {t("stairs")}
            </text>
          </>
        )}
        {span ? (
          <>
            <rect {...R(span[0], span[1], -0.9, 0.9)} fill="#b45309" />
            <text x={dx} y={dy} textAnchor="middle" dominantBaseline="central" fontSize={nameSize} fontWeight={700} fill="#92400e">
              {t("door")}
            </text>
          </>
        ) : (
          <rect {...R(want[0] - MAIN_DOOR / 2, want[1] + MAIN_DOOR / 2, -0.9, 0.9)} fill="none" stroke={FIT_COLOR.never} strokeWidth={1.4} strokeDasharray="4 3" />
        )}
      </svg>
      <ControlGrid cols={2}>
        <Slider label={t("Front wall of the house")} value={len} onChange={setLen} min={16} max={40} step={0.5} format={ftIn} />
        <Slider label={t("Staircase slid into the side open space by")} value={lead} onChange={setLead} min={0} max={4} step={0.25} format={ftIn} disabled={!stair} />
      </ControlGrid>
      <Readouts cols={3}>
        <Readout
          label={t("Door centre may be")}
          value={band ? t("{a} to {b}", { a: ftIn(band[0]), b: ftIn(band[1]) }) : t("no place")}
          sub={t("from the {end} end of the wall", { end })}
        />
        <Readout
          label={t("Staircase takes")}
          value={!stair ? t("nothing") : flat ? t("the first {n}", { n: ftIn(cover) }) : t("the last {n}", { n: ftIn(cover) })}
          sub={t("of the front wall")}
        />
        <Readout label={t("Shortest wall that works")} value={least ? ftIn(least) : t("none")} sub={stair ? t("with the staircase where it is") : t("for the door alone")} />
      </Readouts>
      <Verdict color={color}>
        {span && read ? (
          <p>
            <strong>{stair ? t("Both fit.") : t("The door fits.")}</strong>{" "}
            {read.uccha
              ? t("The centre of the door is {n} from the {end} end, in pada {pada} ({deity}), in the exalted half.", spot(read.centrePada))
              : t("The centre of the door is {n} from the {end} end, in pada {pada} ({deity}).", spot(read.centrePada))}{" "}
            {stair ? t("The staircase stops {n} short of the door.", { n: ftIn(gap) }) : ""}
          </p>
        ) : band && stair ? (
          <p>
            <strong>{t("The staircase covers the door's place.")}</strong>{" "}
            {flat
              ? t("The centre of the door has to lie between {a} and {b} from the {end} end, and the staircase takes the first {n} of the wall.", { a: ftIn(band[0]), b: ftIn(band[1]), end, n: ftIn(cover) })
              : t("The centre of the door has to lie between {a} and {b} from the {end} end, and the staircase takes the last {n} of the wall.", { a: ftIn(band[0]), b: ftIn(band[1]), end, n: ftIn(cover) })}{" "}
            {least
              ? t("Slide the staircase towards the corner of the plot, or make the front wall longer: with the staircase where it is now, both fit from {n}.", { n: ftIn(least) })
              : t("Slide the staircase towards the corner of the plot, or make the front wall longer.")}
          </p>
        ) : (
          <p>
            <strong>{t("This wall is too short.")}</strong> {t("A {n} door cannot sit in the agreed place on it. Make the wall longer.", { n: ftIn(MAIN_DOOR) })}
          </p>
        )}
        <p className="mt-1.5">
          {OUTSIDE_STAIR[side].second
            ? t("Guides put the outside staircase of {facing} house at the {place} ({second} is the other choice).", {
                facing: facingWords(t, side),
                place: t(OUTSIDE_STAIR[side].text),
                second: zoneName(t, OUTSIDE_STAIR[side].second),
              })
            : t("Guides put the outside staircase of {facing} house at the {place}.", { facing: facingWords(t, side), place: t(OUTSIDE_STAIR[side].text) })}{" "}
          {t("The door goes at {where}.", { where: t(DOOR_CHOICE[side].where) })}
        </p>
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ stays or moves */

type Answer = "stays" | "moves";
interface Card {
  label: string;
  answer: Answer;
  why: (t: T) => string;
}

const firstSentence = (s: string) => {
  const i = s.indexOf(". ");
  return i < 0 ? s : s.slice(0, i + 1);
};
/** The plain-words part of a door position: what follows the colon. */
const plain = (s: string) => s.slice(s.indexOf(": ") + 2);

const CARDS: Card[] = [
  { label: "Kitchen", answer: "stays", why: (t) => t(ROOM_RULE.kitchen.rule) },
  {
    label: "Main door",
    answer: "moves",
    why: (t) =>
      t(
        "It is always on the road side, and every side has its own good place. North wall: {north}. East wall: {east}, counted from the north-east corner. South wall: {south}. West wall: {west}.",
        { north: plain(t(DOOR_CHOICE.N.where)), east: plain(t(DOOR_CHOICE.E.where)), south: plain(t(DOOR_CHOICE.S.where)), west: plain(t(DOOR_CHOICE.W.where)) },
      ),
  },
  { label: "Sump and borewell", answer: "stays", why: (t) => firstSentence(t(SITE_RULE.water.rule)) },
  {
    label: "Gate",
    answer: "moves",
    why: (t) =>
      t("It follows the road and sits in the exalted half of that side: towards the north-east on a north or an east side, towards the south-east on a south side, towards the north-west on a west side."),
  },
  { label: "Master bedroom", answer: "stays", why: (t) => firstSentence(t(ROOM_RULE.master.rule)) },
  {
    label: "Outside staircase",
    answer: "moves",
    why: (t) =>
      t("North-facing: the {north}. East-facing: the {east}. South-facing and west-facing: the {south}.", {
        north: t(OUTSIDE_STAIR.N.text),
        east: t(OUTSIDE_STAIR.E.text),
        south: t(OUTSIDE_STAIR.S.text),
      }),
  },
  { label: "Pooja", answer: "stays", why: (t) => firstSentence(t(ROOM_RULE.pooja.rule)) },
  {
    label: "The sides that get more open space",
    answer: "stays",
    why: (t) =>
      t("More on the north than on the south and more on the east than on the west, whichever side the road is on. On a south- or west-facing plot that puts the larger open space at the back. On a small plot with a staircase in front it cannot always be kept, and the plan maker says so."),
  },
  { label: "Roof tank", answer: "stays", why: (t) => firstSentence(t(SITE_RULE.tank.rule)) },
  { label: "Tulsi", answer: "stays", why: (t) => t("It goes in the north, the north-east or the east of the plot, whichever side the road is on.") },
];

export function StaysOrMoves() {
  const t = useT();
  const [picked, setPicked] = useState<Record<number, Answer>>({});
  const done = Object.keys(picked).length;
  const right = CARDS.reduce((n, card, i) => n + (picked[i] === card.answer ? 1 : 0), 0);
  const choose = (i: number, answer: Answer) => setPicked((old) => (old[i] ? old : { ...old, [i]: answer }));
  return (
    <Figure
      title={t("Stays or moves?")}
      caption={t(
        "Think of the same home on a north-facing plot and then on a south-facing plot. For each part, decide first, then tap. A rule that names a direction keeps its place. A rule that names the road side moves with the road.",
      )}
    >
      <ol className="space-y-2">
        {CARDS.map((card, i) => {
          const mine = picked[i];
          const ok = mine === card.answer;
          return (
            <li key={card.label} className="rounded-xl border border-zinc-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[14.5px] font-semibold text-zinc-900">{t(card.label)}</span>
                <span className="flex gap-1.5">
                  <Button size="sm" variant={mine === "stays" ? "primary" : "secondary"} disabled={mine !== undefined} onClick={() => choose(i, "stays")}>
                    {t("Stays")}
                  </Button>
                  <Button size="sm" variant={mine === "moves" ? "primary" : "secondary"} disabled={mine !== undefined} onClick={() => choose(i, "moves")}>
                    {t("Moves with the road")}
                  </Button>
                </span>
              </div>
              {mine && (
                <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-700" aria-live="polite">
                  <strong style={{ color: ok ? FIT_COLOR.best : FIT_COLOR.never }}>{ok ? t("✓ Right.") : t("✗ Not quite.")}</strong>{" "}
                  <strong>{card.answer === "stays" ? t("It stays.") : t("It moves.")}</strong> {card.why(t)}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-700" aria-live="polite">
        <span>
          {done === 0 ? t("Ten parts of a plan.") : done === CARDS.length ? t("{n} of {all} right. That is all ten.", { n: right, all: done }) : t("{n} of {all} right", { n: right, all: done })}
        </span>
        <Button size="sm" variant="ghost" onClick={() => setPicked({})}>
          {t("Start again")}
        </Button>
      </div>
    </Figure>
  );
}
