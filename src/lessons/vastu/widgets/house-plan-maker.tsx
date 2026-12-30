"use client";

import { useCallback, useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { PlanLegend, PlanView, outsideOf, roomFit } from "@/components/vastu/plan-view";
import { Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { usePhone } from "@/components/viz/use-phone";
import { DEFAULT_INPUT, PLOT_PRESETS, clearArea, makePlan } from "@/lib/vastu";
import { KIND } from "@/lib/vastu/geom";
import { DIRECTION, FACING_NAME, FIT_COLOR, FIT_LABEL, ROOM_RULE, SITE_RULE, SQFT_PER_SQYD, ftIn, type Fit, type SiteKind } from "@/lib/vastu/rules";
import type { Check, CheckLevel, EntryInfo, Facing, Floor, Mode, Parking, Plan, PlanInput, Room, Side, SiteItem, Zone } from "@/lib/vastu/types";

/* ------------------------------------------------------------------ words */

/** A length for reading: 9" under a foot, else feet and inches. */
function len(feet: number): string {
  const inches = Math.round(feet * 12);
  return inches > 0 && inches < 12 ? `${inches}"` : ftIn(feet);
}

const zoneName = (z: Zone) => (z === "C" ? "centre" : DIRECTION[z].name.toLowerCase());
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const grouped = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const sqft = (n: number) => `${grouped(n)} sq ft`;

/** Where an opening sits along its wall: "north side of the plot, starting 13'9" from its west end, 4' wide". */
function along(e: EntryInfo, of: "plot" | "house"): string {
  const start = e.side === "N" || e.side === "S" ? "west" : "north";
  const wall = of === "plot" ? "side of the plot" : "wall of the house";
  return `${FACING_NAME[e.side]} ${wall}, starting ${len(e.from)} from its ${start} end, ${len(e.to - e.from)} wide`;
}

const SITE_KIND: Partial<Record<SiteItem["type"], SiteKind>> = { sump: "water", borewell: "water", septic: "septic", parking: "parking", bike: "parking", tank: "tank" };

/** Where something outside the rooms stands, in words a mason can set out. */
function whereText(item: SiteItem, plan: Plan, floor: Floor): string {
  if (item.type === "gate") {
    // A plan with the car inside has two gates: tell them apart by where they start.
    const from = item.side === "E" || item.side === "W" ? item.y - plan.plot.y : item.x - plan.plot.x;
    const info = plan.carGate && Math.abs(plan.carGate.from - from) < 0.01 ? plan.carGate : plan.gate;
    if (info) return along(info, "plot");
  }
  if (floor.kind === "terrace") return `Over the ${zoneName(item.zone)} of the house`;
  const { plot } = plan;
  const n = item.y - plot.y;
  const s = plot.y + plot.h - item.y - item.h;
  const w = item.x - plot.x;
  const e = plot.x + plot.w - item.x - item.w;
  const ns = n <= s ? `${len(n)} from the north side` : `${len(s)} from the south side`;
  const ew = w <= e ? `${len(w)} from the west side` : `${len(e)} from the east side`;
  return `${cap(zoneName(item.zone))} of the plot: ${ns}, ${ew}`;
}

function sizeText(item: SiteItem): string {
  if (item.type === "gate") return `${len(item.side === "E" || item.side === "W" ? item.h : item.w)} wide`;
  if (item.type === "borewell") return "A bore pit";
  const size = `${len(item.w)} × ${len(item.h)}`;
  return item.litres ? `${size}, about ${grouped(item.litres)} litres` : size;
}

/* ------------------------------------------------------------------ small parts */

function FitChip({ fit }: { fit: Fit }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-800 ring-1 ring-zinc-200">
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: FIT_COLOR[fit] }} />
      {FIT_LABEL[fit]}
    </span>
  );
}

/** A length typed in feet, with a button on each side to step it. */
function Feet({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  grid = 0.5,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  grid?: number;
}) {
  // What is being typed, and the value it was typed over: a new value from outside replaces the typing.
  const [draft, setDraft] = useState({ text: String(value), over: value });
  const text = draft.over === value ? draft.text : String(value);
  const commit = (raw: string) => {
    const n = Number(raw.replace(",", "."));
    if (raw.trim() === "" || !Number.isFinite(n)) {
      setDraft({ text: String(value), over: value });
      return;
    }
    const v = Math.min(max, Math.max(min, Math.round(n / grid) * grid));
    setDraft({ text: String(v), over: v });
    if (v !== value) onChange(v);
  };
  const button = "grid size-9 shrink-0 place-items-center text-lg font-semibold text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-40 pointer-coarse:size-10";
  return (
    <div>
      <div className="mb-1.5 text-[13px] font-medium text-zinc-700">{label}</div>
      <div className="inline-flex items-center overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
        <button type="button" className={button} aria-label={`${label}: less`} disabled={value <= min} onClick={() => commit(String(value - step))}>
          −
        </button>
        <input
          type="text"
          inputMode="decimal"
          aria-label={`${label}, in feet`}
          value={text}
          onChange={(e) => setDraft({ text: e.target.value, over: value })}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(e.currentTarget.value);
          }}
          className="h-9 w-14 border-x border-zinc-200 bg-transparent text-center font-mono text-[15px] font-semibold tabular-nums text-zinc-900 outline-none focus:bg-indigo-50 pointer-coarse:h-10"
        />
        <button type="button" className={button} aria-label={`${label}: more`} disabled={value >= max} onClick={() => commit(String(value + step))}>
          +
        </button>
        <span className="border-l border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium leading-9 text-zinc-500 pointer-coarse:leading-10">ft</span>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t border-zinc-100 first:border-t-0">
      <div className="px-4 pt-3.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500 sm:px-5">{title}</div>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-4 px-4 pb-4 pt-2.5 sm:px-5">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ the checks */

const LEVELS: CheckLevel[] = ["bad", "warn", "info", "ok"];
const LEVEL_WORD: Record<CheckLevel, string> = { ok: "Met", info: "Note", warn: "Look again", bad: "Broken" };
const LEVEL_CLASS: Record<CheckLevel, string> = {
  ok: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  info: "bg-sky-50 text-sky-800 ring-sky-200",
  warn: "bg-amber-50 text-amber-900 ring-amber-300",
  bad: "bg-red-50 text-red-800 ring-red-300",
};
const GROUPS: Check["group"][] = ["Plot", "Entrance", "Rooms", "Centre", "Stairs and floors", "Water", "Inside the rooms", "Sizes and law"];
const GROUP_HINT: Record<Check["group"], string> = {
  Plot: "Shape, facing, open space and parking",
  Entrance: "Main door, gate and what faces them",
  Rooms: "Which zone each room is in",
  Centre: "The middle ninth of the house",
  "Stairs and floors": "Staircase, upper floors and the roof",
  Water: "Sump, borewell, tanks, septic tank and drains",
  "Inside the rooms": "Beds, stove, seats, doors and windows",
  "Sizes and law": "Building Code sizes, open spaces and areas",
};

function LevelChip({ level, children }: { level: CheckLevel; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${LEVEL_CLASS[level]}`}>{children}</span>;
}

function CheckGroup({ name, checks }: { name: Check["group"]; checks: Check[] }) {
  const count = (l: CheckLevel) => checks.filter((c) => c.level === l).length;
  return (
    <details open className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 px-3.5 py-2.5 marker:text-zinc-400">
        <span className="text-sm font-semibold text-zinc-900">{name}</span>
        <span className="mr-auto text-xs text-zinc-500 max-sm:hidden">{GROUP_HINT[name]}</span>
        <span className="ml-auto inline-flex flex-wrap gap-1 sm:ml-0">
          {LEVELS.map((l) =>
            count(l) > 0 ? (
              <LevelChip key={l} level={l}>
                {count(l)} {LEVEL_WORD[l].toLowerCase()}
              </LevelChip>
            ) : null,
          )}
        </span>
      </summary>
      <ul className="divide-y divide-zinc-100 border-t border-zinc-100">
        {checks.map((c, i) => (
          <li key={`${c.id}-${i}`} className="px-3.5 py-2.5">
            <div className="flex items-start gap-2">
              <span className="mt-0.5">
                <LevelChip level={c.level}>{LEVEL_WORD[c.level]}</LevelChip>
              </span>
              <span className="text-[14.5px] font-semibold leading-snug text-zinc-900">{c.title}</span>
            </div>
            <p className="mt-1 text-[13.5px] leading-relaxed text-zinc-600">{c.detail}</p>
            {c.basis && <p className="mt-1 text-xs text-zinc-500">Basis: {c.basis}</p>}
            {c.old && (
              <details className="mt-1 text-xs leading-relaxed text-zinc-500">
                <summary className="cursor-pointer font-medium text-zinc-600 marker:text-zinc-400">What the old texts say</summary>
                <p className="mt-1">{c.old}</p>
              </details>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Checks({ checks }: { checks: Check[] }) {
  const count = (l: CheckLevel) => checks.filter((c) => c.level === l).length;
  const attention = checks.filter((c) => c.level === "warn" || c.level === "bad");
  return (
    <div className="my-8">
      <h3 className="text-lg font-semibold text-zinc-900">Every rule, checked on this plan</h3>
      <p className="mt-1 text-[14.5px] leading-relaxed text-zinc-600">
        {count("ok")} rules are met and {count("info")} are notes to read.{" "}
        {attention.length === 0 ? "Nothing on this plan breaks a rule." : `${attention.length} ${attention.length === 1 ? "point needs" : "points need"} a second look:`}
      </p>
      {attention.length > 0 && (
        <ul className="mt-2 space-y-1.5 rounded-xl bg-amber-50 px-3.5 py-3 text-[14px] leading-snug text-amber-950 ring-1 ring-amber-200">
          {attention.map((c, i) => (
            <li key={`${c.id}-${i}`}>
              <span className="font-semibold">{c.group}:</span> {c.title}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 space-y-2.5">
        {GROUPS.map((g) => {
          const list = checks.filter((c) => c.group === g);
          return list.length > 0 ? <CheckGroup key={g} name={g} checks={list} /> : null;
        })}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-zinc-500">
        How to read “Basis”: <strong>BS 53</strong> is chapter 53 of the Brihat Samhita, the old text (the numbers are its verses). <strong>common</strong> means the present-day guides agree.{" "}
        <strong>Telugu</strong> is the practice of Telugu vastu writers. <strong>What the old texts say</strong> gives what the old texts that were read say on the same point. They were read in Sanskrit, except the
        Manasara, which was read in English. The plan follows today&apos;s practice where the two differ, and says so. The National Building Code figures are from summaries of the Code, so check them against the current Code and your local rules.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ what was tapped */

function RoomCard({ room }: { room: Room }) {
  const kind = KIND[room.type];
  const bay = room.type === "parking";
  const rule = bay ? SITE_RULE.parking : kind ? ROOM_RULE[kind] : null;
  const fit = roomFit(room);
  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[15px] font-semibold text-zinc-900">{room.name}</span>
        {fit && <FitChip fit={fit} />}
      </div>
      <p className="mt-1 text-[13.5px] text-zinc-700">
        {cap(zoneName(room.zone))} of the house. Inside size {ftIn(room.clearW)} × {ftIn(room.clearH)} (east–west × north–south), {sqft(clearArea(room))}.
      </p>
      {rule ? (
        <>
          <p className="mt-2 text-[14px] leading-relaxed text-zinc-800">{rule.rule}</p>
          {bay && (
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-600">
              The car stands against the outer wall with its bonnet to the road. The way beside it and the 3 ft behind it lead to the staircase. No guide that was read speaks of a car bay inside the house, so the rule for a car
              porch is used.
            </p>
          )}
          {rule.conflict && (
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-600">
              <span className="font-semibold text-zinc-700">Where the guides differ:</span> {rule.conflict}
            </p>
          )}
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-600">
            <span className="font-semibold text-zinc-700">What the old texts say:</span> {rule.old}
          </p>
          <p className="mt-1.5 text-xs text-zinc-500">Basis: {rule.basis}</p>
        </>
      ) : (
        <p className="mt-2 text-[14px] leading-relaxed text-zinc-800">This is space for walking through. The guides give no zone rule for it; it only has to keep the centre of the house open.</p>
      )}
    </div>
  );
}

function SiteCard({ item, plan, floor }: { item: SiteItem; plan: Plan; floor: Floor }) {
  const kind = SITE_KIND[item.type];
  const rule = kind ? SITE_RULE[kind] : null;
  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[15px] font-semibold text-zinc-900">{item.label}</span>
        {rule && <FitChip fit={rule.fit[item.zone]} />}
      </div>
      <p className="mt-1 text-[13.5px] text-zinc-700">
        {whereText(item, plan, floor)}. {sizeText(item)}.{item.note ? ` ${cap(item.note)}${item.note.endsWith(".") ? "" : "."}` : ""}
      </p>
      {rule && (
        <>
          <p className="mt-2 text-[14px] leading-relaxed text-zinc-800">{rule.rule}</p>
          {rule.conflict && (
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-600">
              <span className="font-semibold text-zinc-700">Where the guides differ:</span> {rule.conflict}
            </p>
          )}
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-600">
            <span className="font-semibold text-zinc-700">What the old texts say:</span> {rule.old}
          </p>
          <p className="mt-1.5 text-xs text-zinc-500">Basis: {rule.basis}</p>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ the tables */

const TH = "px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-zinc-500";
const TD = "px-3 py-2 align-top text-[13.5px] text-zinc-800";

function RoomTable({ floor, selected, onSelect }: { floor: Floor; selected: string | null; onSelect: (id: string | null) => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200">
      <table className="w-full min-w-[30rem] border-collapse bg-white">
        <thead className="bg-zinc-50">
          <tr>
            <th className={TH}>Room</th>
            <th className={TH}>Part of the house</th>
            <th className={TH}>Inside size</th>
            <th className={TH}>Area</th>
            <th className={TH}>Vastu</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {floor.rooms.map((r) => {
            const fit = roomFit(r);
            const on = selected === r.id;
            return (
              <tr key={r.id} onClick={() => onSelect(on ? null : r.id)} className={on ? "cursor-pointer bg-indigo-50" : "cursor-pointer hover:bg-zinc-50"}>
                <td className={`${TD} font-semibold`}>{r.name}</td>
                <td className={TD}>{cap(zoneName(r.zone))}</td>
                <td className={`${TD} whitespace-nowrap font-mono text-[13px]`}>
                  {ftIn(r.clearW)} × {ftIn(r.clearH)}
                </td>
                <td className={`${TD} whitespace-nowrap`}>{sqft(clearArea(r))}</td>
                <td className={TD}>{fit ? <FitChip fit={fit} /> : <span className="text-zinc-400">no rule</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function OutsideTable({ plan, floor, selected, onSelect }: { plan: Plan; floor: Floor; selected: string | null; onSelect: (id: string | null) => void }) {
  const items = outsideOf(plan, floor);
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200">
      <table className="w-full min-w-[30rem] border-collapse bg-white">
        <thead className="bg-zinc-50">
          <tr>
            <th className={TH}>What</th>
            <th className={TH}>Where</th>
            <th className={TH}>Size</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {floor.entry && (
            <tr>
              <td className={`${TD} font-semibold`}>Main door</td>
              <td className={TD}>{along(floor.entry, "house")}</td>
              <td className={`${TD} whitespace-nowrap`}>{len(floor.entry.to - floor.entry.from)} wide</td>
            </tr>
          )}
          {items.map((item, i) => {
            if (item.type === "column") return null;
            const id = `site:${i}`;
            const on = selected === id;
            const kind = SITE_KIND[item.type];
            const pick = item.type === "gate" ? undefined : () => onSelect(on ? null : id);
            return (
              <tr key={id} onClick={pick} className={on ? "cursor-pointer bg-indigo-50" : pick ? "cursor-pointer hover:bg-zinc-50" : undefined}>
                <td className={`${TD} font-semibold`}>
                  <span className="mr-2">{item.label}</span>
                  {kind && <FitChip fit={SITE_RULE[kind].fit[item.zone]} />}
                </td>
                <td className={TD}>{whereText(item, plan, floor)}</td>
                <td className={`${TD} whitespace-nowrap`}>{sizeText(item)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ the plan maker */

const FACINGS: { value: Facing; label: string }[] = [
  { value: "N", label: "North" },
  { value: "E", label: "East" },
  { value: "S", label: "South" },
  { value: "W", label: "West" },
];
const BHKS: { value: PlanInput["bhk"]; label: string }[] = [
  { value: 1, label: "1 BHK" },
  { value: 2, label: "2 BHK" },
  { value: 3, label: "3 BHK" },
];
const UPPERS: { value: PlanInput["upper"]; label: string }[] = [
  { value: 0, label: "G" },
  { value: 1, label: "G+1" },
  { value: 2, label: "G+2" },
  { value: 3, label: "G+3" },
];
const MODES: { value: Mode; label: string }[] = [
  { value: "separate", label: "A home on each floor" },
  { value: "duplex", label: "One duplex home" },
];
const PARKINGS: { value: Parking; label: string }[] = [
  { value: "none", label: "None" },
  { value: "bike", label: "Two-wheelers" },
  { value: "car", label: "Car" },
];
const CAR_PLACES: { value: "outside" | "inside"; label: string }[] = [
  { value: "outside", label: "In the open" },
  { value: "inside", label: "Inside the ground floor" },
];
const LEVEL_NAMES = ["Ground floor", "First floor", "Second floor", "Third floor"];
const COLOURS: { value: "type" | "verdict"; label: string }[] = [
  { value: "type", label: "Kind of room" },
  { value: "verdict", label: "Vastu fit" },
];
const SIDES: Side[] = ["N", "E", "S", "W"];
const OPEN_MODE: Record<Plan["setbackMode"], string> = {
  vastu: "The north is kept more open than the south, and the east more open than the west.",
  north: "The north is kept more open than the south. The plot is too narrow to keep the east more open than the west as well.",
  east: "The east is kept more open than the west. The plot is too short to keep the north more open than the south as well.",
  legal: "The plot is too small to keep the north and east more open, so the smallest sizes are used.",
  given: "These are the sizes you typed.",
};

export function PlanMaker() {
  const [input, setInput] = useState<PlanInput>(DEFAULT_INPUT);
  const [floorAt, setFloorAt] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [colour, setColour] = useState<"type" | "verdict">("type");
  const [zones, setZones] = useState(false);
  const [furniture, setFurniture] = useState(true);
  const phone = usePhone();
  // The width the drawing may use: measured from its box, so it fits any screen. Until then, a safe guess.
  const [space, setSpace] = useState(0);
  const frame = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => setSpace(Math.floor(entry.contentRect.width)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const width = space > 0 ? space : phone ? 350 : 620;
  const live = useDeferredValue(input);
  const plan = useMemo(() => makePlan(live), [live]);
  const busy = live !== input;

  const change = (patch: Partial<PlanInput>) => {
    setInput((v) => ({ ...v, ...patch }));
    setSelected(null);
  };
  const flat = input.facing === "N" || input.facing === "S";
  // A home of its own size on each floor: for separate homes on two floors or more.
  const canDiffer = input.mode === "separate" && input.upper + (input.stilt ? 0 : 1) > 1;
  const perFloor = canDiffer && input.floorBhk !== undefined;
  const homeLevels = Array.from({ length: input.upper + 1 }, (_, i) => i).filter((l) => !(input.stilt && l === 0));
  // The car inside the ground floor: for separate homes without a stilt floor.
  const canInside = input.parking === "car" && !input.stilt && input.mode === "separate";
  const typed = input.setbacks !== undefined;
  const quarter = (v: number) => Math.round(v * 4) / 4;

  const at = Math.min(floorAt, Math.max(0, plan.floors.length - 1));
  const floor: Floor | undefined = plan.floors[at];
  const outside = floor ? outsideOf(plan, floor) : [];
  const room = floor && selected && !selected.startsWith("site:") ? floor.rooms.find((r) => r.id === selected) : undefined;
  const item = selected && selected.startsWith("site:") ? outside[Number(selected.slice(5))] : undefined;
  const built = plan.floors.filter((f) => f.rooms.length > 0 && f.kind !== "terrace").length;
  // Bedrooms of the home on the floor shown: a stilt floor and the terrace have none.
  const homeFloors = plan.floors.filter((f) => f.kind === "home");
  const floorBeds = !floor ? 0 : plan.mode === "duplex" ? (floor.kind === "duplex-ground" || floor.kind === "duplex-upper" ? plan.bhk : 0) : (plan.floorBhk[homeFloors.indexOf(floor)] ?? 0);
  const sameHomes = plan.floorBhk.every((b) => b === plan.floorBhk[0]);
  const plotArea = plan.plot.w * plan.plot.h;
  const houseArea = plan.house.w * plan.house.h;

  return (
    <div>
      <div className="my-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm max-sm:-mx-2">
        <div className="border-b border-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-900 sm:px-5">Tell it about your plot and your house</div>

        <Block title="The plot">
          <div className="w-full">
            <div className="mb-1.5 text-[13px] font-medium text-zinc-700">Common sizes (width along the road × depth, in feet)</div>
            <div className="flex flex-wrap gap-1.5">
              {PLOT_PRESETS.map((preset) => {
                const on = preset.frontage === input.frontage && preset.depth === input.depth;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => change({ frontage: preset.frontage, depth: preset.depth })}
                    className={
                      on
                        ? "rounded-full border border-indigo-600 bg-indigo-600 px-3 py-1 text-[13px] font-semibold text-white pointer-coarse:min-h-9"
                        : "rounded-full border border-zinc-200 bg-white px-3 py-1 text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 pointer-coarse:min-h-9"
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
          <Feet label="Width along the road" value={input.frontage} min={15} max={120} onChange={(v) => change({ frontage: v })} />
          <Feet label="Depth, away from the road" value={input.depth} min={15} max={150} onChange={(v) => change({ depth: v })} />
          <Segmented label="The road is on the" value={input.facing} onChange={(v) => change({ facing: v })} options={FACINGS} />
          <p className="w-full text-[13px] leading-relaxed text-zinc-500">
            {input.facing === "E" ? "An" : "A"} {FACING_NAME[input.facing].toLowerCase()}-facing plot has the road on its {FACING_NAME[input.facing].toLowerCase()} side. This one is {ftIn(flat ? input.frontage : input.depth)} east to west and{" "}
            {ftIn(flat ? input.depth : input.frontage)} north to south.
          </p>
        </Block>

        <Block title="The house">
          {!perFloor && <Segmented label="Each home has" value={input.bhk} onChange={(v) => change({ bhk: v })} options={BHKS} />}
          <Segmented label="Floors" value={input.upper} onChange={(v) => change(v === 0 ? { upper: v, mode: "separate", floorBhk: undefined } : { upper: v, terraceStair: false })} options={UPPERS} />
          {input.upper > 0 && <Segmented label="The floors are" value={input.mode} onChange={(v) => change(v === "duplex" ? { mode: v, floorBhk: undefined } : { mode: v })} options={MODES} />}
          {canDiffer && (
            <div className="w-full">
              <Toggle label="A different home on each floor" checked={perFloor} onChange={(v) => change({ floorBhk: v ? Array.from({ length: input.upper + 1 }, () => input.bhk) : undefined })} />
            </div>
          )}
          {perFloor &&
            homeLevels.map((level) => (
              <Segmented
                key={level}
                label={LEVEL_NAMES[level]}
                value={(input.floorBhk?.[level] ?? input.bhk) as 1 | 2 | 3}
                onChange={(v) => change({ floorBhk: Array.from({ length: input.upper + 1 }, (_, i) => (i === level ? v : (input.floorBhk?.[i] ?? input.bhk))) })}
                options={BHKS}
              />
            ))}
          <Segmented label="Parking" value={input.parking} onChange={(v) => change({ parking: v })} options={PARKINGS} />
          {canInside && <Segmented label="The car stands" value={input.carInside ? "inside" : "outside"} onChange={(v) => change({ carInside: v === "inside" })} options={CAR_PLACES} />}
          {canInside && input.carInside && <Feet label="Width of the car bay" value={input.bayWidth ?? 11} min={9} max={14} step={0.5} onChange={(v) => change({ bayWidth: v })} />}
          <div className="flex w-full flex-wrap gap-x-6 gap-y-2">
            <Toggle label="Stilt floor: parking below, homes above" checked={input.stilt} onChange={(v) => change({ stilt: v, terraceStair: v ? false : input.terraceStair })} />
            {input.upper === 0 && !input.stilt && <Toggle label="Staircase to the terrace" checked={Boolean(input.terraceStair)} onChange={(v) => change({ terraceStair: v })} />}
          </div>
        </Block>

        <Block title="Water, drains and open space">
          <div className="flex w-full flex-wrap gap-x-6 gap-y-2">
            <Toggle label="Borewell" checked={input.borewell} onChange={(v) => change({ borewell: v })} />
            <Toggle label="Septic tank (switch off if the street has a sewer)" checked={input.septic} onChange={(v) => change({ septic: v })} />
            <Toggle
              label="I will type the open spaces (setbacks) myself"
              checked={typed}
              onChange={(v) => change({ setbacks: v ? { N: quarter(plan.setbacks.N), E: quarter(plan.setbacks.E), S: quarter(plan.setbacks.S), W: quarter(plan.setbacks.W) } : undefined })}
            />
          </div>
          {typed &&
            SIDES.map((side) => (
              <Feet
                key={side}
                label={`${FACING_NAME[side]}${side === input.facing ? " (road side)" : ""}`}
                value={input.setbacks?.[side] ?? quarter(plan.setbacks[side])}
                min={0}
                max={40}
                step={0.5}
                grid={0.25}
                onChange={(v) => change({ setbacks: { ...input.setbacks, [side]: v } })}
              />
            ))}
          {typed && <p className="w-full text-[13px] leading-relaxed text-zinc-500">Use the open spaces your own town or panchayat asks for. They are measured from the plot line to the outside of the house wall.</p>}
        </Block>
      </div>

      {!plan.ok || !floor ? (
        <div className="my-8 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-amber-950 sm:px-5" aria-live="polite">
          <div className="text-[15px] font-semibold">No plan here keeps the rules on this plot</div>
          <p className="mt-1.5 text-[14.5px] leading-relaxed">{plan.reason}</p>
          <p className="mt-2 text-[14px] leading-relaxed">
            Things to try: fewer bedrooms; no car on the ground; or, if your local rules allow it, switch on “I will type the open spaces myself” and enter smaller ones.
          </p>
        </div>
      ) : (
        <>
          {plan.notes.length > 0 && (
            <div className="my-6 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-amber-950 sm:px-5" aria-live="polite">
              <div className="text-[14px] font-semibold">What is different from what you asked for</div>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed">
                {plan.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          <Figure
            title={`${floor.label}: ${floorBeds ? `${floorBeds} BHK, ` : ""}${FACING_NAME[plan.input.facing].toLowerCase()}-facing plot ${ftIn(plan.plot.w)} × ${ftIn(plan.plot.h)}`}
            tag={busy ? "Drawing…" : "Live"}
            caption="North is at the top. The size written in a room is its inside size, wall to wall, east–west first. Tap a room, or anything outside the house, to read its rule."
            controls={
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <Segmented label="Colour the rooms by" size="sm" value={colour} onChange={setColour} options={COLOURS} />
                <Toggle label="Nine zones" checked={zones} onChange={setZones} />
                <Toggle label="Furniture" checked={furniture} onChange={setFurniture} />
              </div>
            }
          >
            {plan.floors.length > 1 && (
              <div className="mb-3">
                <Segmented
                  size="sm"
                  value={at}
                  onChange={(v) => {
                    setFloorAt(v);
                    setSelected(null);
                  }}
                  options={plan.floors.map((f, i) => ({ value: i, label: f.label }))}
                />
              </div>
            )}
            <div ref={frame} className={busy ? "opacity-60 transition-opacity" : "transition-opacity"}>
              <PlanView plan={plan} floor={floor} width={width} maxHeight={phone ? 640 : 780} colour={colour} zones={zones} furniture={furniture} selected={selected} onSelect={setSelected} />
            </div>
            <PlanLegend colour={colour} />
          </Figure>

          {room ? (
            <RoomCard room={room} />
          ) : item ? (
            <SiteCard item={item} plan={plan} floor={floor} />
          ) : (
            <p className="rounded-xl bg-zinc-50 px-4 py-3 text-[14px] text-zinc-600 ring-1 ring-zinc-200">Tap a room, the sump, the septic tank or the staircase in the drawing to see the rule it follows.</p>
          )}

          <div className="my-6">
            <Readouts cols={4}>
              <Readout label="Plot" value={`${ftIn(plan.plot.w)} × ${ftIn(plan.plot.h)}`} sub={`${sqft(plotArea)} · ${(plotArea / SQFT_PER_SQYD).toFixed(1)} sq yd`} />
              <Readout label="House, outside" value={`${ftIn(plan.house.w)} × ${ftIn(plan.house.h)}`} sub={`${sqft(houseArea)} on a floor`} />
              <Readout label="Built-up area" value={sqft(houseArea * built)} sub={`${built} ${built === 1 ? "floor" : "floors"} of rooms`} />
              <Readout
                label="Homes"
                value={sameHomes ? `${plan.homes} × ${plan.bhk} BHK` : `${plan.floorBhk.join(" + ")} BHK`}
                sub={plan.mode === "duplex" ? "A duplex on two floors" : plan.homes === 1 ? "One home" : sameHomes ? "One on each floor" : "A different home on each floor, lowest first"}
              />
            </Readouts>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-zinc-600">
              Open space kept around the house: north {len(plan.setbacks.N)}, east {len(plan.setbacks.E)}, south {len(plan.setbacks.S)}, west {len(plan.setbacks.W)}. {OPEN_MODE[plan.setbackMode]}
            </p>
          </div>

          {floor.rooms.length > 0 && (
            <div className="my-6">
              <h3 className="mb-2 text-lg font-semibold text-zinc-900">Rooms on the {floor.label.toLowerCase()}</h3>
              <RoomTable floor={floor} selected={selected} onSelect={setSelected} />
            </div>
          )}

          {(outside.some((i) => i.type !== "column") || floor.entry) && (
            <div className="my-6">
              <h3 className="mb-2 text-lg font-semibold text-zinc-900">{floor.level === 0 ? "Door, gate and everything outside the house" : `Outside the rooms on the ${floor.label.toLowerCase()}`}</h3>
              <OutsideTable plan={plan} floor={floor} selected={selected} onSelect={setSelected} />
            </div>
          )}

          <Checks checks={plan.checks} />
        </>
      )}
    </div>
  );
}
