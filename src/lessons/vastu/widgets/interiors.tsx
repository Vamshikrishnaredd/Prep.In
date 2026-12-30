"use client";

import { useState } from "react";
import { Figure } from "@/components/viz/figure";
import { Button, Segmented } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { DIRECTION, FACING_NAME, FIT_COLOR, ZONE_GRID, zoneAt } from "@/lib/vastu/rules";
import type { Rect, Side, Zone } from "@/lib/vastu/types";

/* ------------------------------------------------------------ the rules of this lesson (facts file, section 9) */

type Verdict = "best" | "good" | "disputed" | "off" | "avoid" | "never" | "none";

interface Judge {
  v: Verdict;
  note: string;
}

const LOOK: Record<Verdict, { label: string; color: string }> = {
  best: { label: "Best", color: FIT_COLOR.best },
  good: { label: "Good", color: FIT_COLOR.good },
  disputed: { label: "Disputed", color: FIT_COLOR.ok },
  off: { label: "Not the listed place", color: FIT_COLOR.avoid },
  avoid: { label: "Avoid", color: FIT_COLOR.avoid },
  never: { label: "Never", color: FIT_COLOR.never },
  none: { label: "No rule found", color: "#71717a" },
};

type Activity = "toilet" | "cook" | "pooja" | "dining" | "study" | "living";

const yes: Judge = { v: "good", note: "This is one of the two directions the guides give." };
const silent: Judge = { v: "none", note: "The guides name north and east. Our sources say nothing more about this direction." };
const northEast: Record<Side, Judge> = { N: yes, E: yes, S: silent, W: silent };

const INTERIOR: {
  bedHead: Record<Side, Judge>;
  bedPart: Zone;
  wardrobeWalls: Side[];
  mirrorWalls: Side[];
  clockWalls: Side[];
  storageWalls: Side[];
  kitchenDoorWalls: Side[];
  lockerBack: Side;
  lockerOpens: Side;
  stoveZone: Zone;
  sinkZones: Zone[];
  waterZone: Zone;
  fridgeBadZone: Zone;
  facing: Record<Activity, { label: string; doing: string; by: Record<Side, Judge> }>;
} = {
  bedHead: {
    S: { v: "best", note: "Head to the south is the first choice." },
    E: { v: "good", note: "Head to the east is the second choice." },
    W: { v: "disputed", note: "The old text forbids west along with north (Brihat Samhita 53.124). Several present-day guides allow it." },
    N: { v: "never", note: "The old text forbids it (Brihat Samhita 53.124), and most present-day guides agree." },
  },
  bedPart: "SW",
  wardrobeWalls: ["S", "W"],
  mirrorWalls: ["N", "E"],
  clockWalls: ["N", "E"],
  storageWalls: ["S", "W"],
  kitchenDoorWalls: ["N", "E", "W"],
  lockerBack: "S",
  lockerOpens: "N",
  stoveZone: "SE",
  sinkZones: ["N", "NE"],
  waterZone: "NE",
  fridgeBadZone: "NE",
  facing: {
    toilet: {
      label: "Toilet seat",
      doing: "sitting on the toilet",
      by: {
        N: { v: "good", note: "The seat is set so that you face north or south." },
        S: { v: "good", note: "The seat is set so that you face north or south." },
        E: { v: "avoid", note: "The guides say the seat should not make you face east or west." },
        W: { v: "avoid", note: "The guides say the seat should not make you face east or west." },
      },
    },
    cook: {
      label: "Cooking",
      doing: "cooking",
      by: {
        E: { v: "best", note: "The cook faces east." },
        W: { v: "disputed", note: "Two guides allow west. The others give only east." },
        S: { v: "avoid", note: "South is avoided." },
        N: { v: "none", note: "Our sources give no rule for a cook facing north." },
      },
    },
    pooja: { label: "Worship", doing: "praying", by: northEast },
    dining: { label: "Dining", doing: "eating", by: northEast },
    study: { label: "Study", doing: "reading", by: northEast },
    living: {
      label: "Sofa",
      doing: "sitting in the hall",
      by: {
        ...northEast,
        S: { v: "off", note: "The guides put the sofa on the south and west walls, so people face north or east. Facing this way means the sofa stands on the north or east wall." },
        W: { v: "off", note: "The guides put the sofa on the south and west walls, so people face north or east. Facing this way means the sofa stands on the north or east wall." },
      },
    },
  },
};

const SIDES: Side[] = ["N", "E", "S", "W"];
const OPPOSITE: Record<Side, Side> = { N: "S", S: "N", E: "W", W: "E" };
const lower = (s: Side) => FACING_NAME[s].toLowerCase();
const ANGLE: Record<Side, number> = { N: 0, E: 90, S: 180, W: 270 };

function VerdictBox({ title, judge }: { title: string; judge: Judge }) {
  const look = LOOK[judge.v];
  return (
    <div className="rounded-lg border-2 bg-white p-3 text-sm" style={{ borderColor: look.color }} aria-live="polite">
      <p className="font-semibold text-zinc-900">
        <span className="mr-2 inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: look.color }} />
        {`${title}: ${look.label}`}
      </p>
      <p className="mt-1 text-zinc-600">{judge.note}</p>
    </div>
  );
}

/* ------------------------------------------------------------ 1. bed-head dial */

/** Where the wall buttons sit in the drawing. */
const WALL_TAG: Record<Side, { x: number; y: number }> = { N: { x: 130, y: 20 }, E: { x: 240, y: 130 }, S: { x: 130, y: 240 }, W: { x: 20, y: 130 } };

export function BedHeadDial() {
  const [head, setHead] = useState<Side>("N");
  const judge = INTERIOR.bedHead[head];
  const color = LOOK[judge.v].color;
  const feet = OPPOSITE[head];

  return (
    <Figure title="Turn the bed" caption="Tap a wall to put the head of the bed there. North is at the top.">
      <div className="space-y-3">
        <Segmented
          label="Head of the bed at the"
          options={SIDES.map((s) => ({ value: s, label: FACING_NAME[s] }))}
          value={head}
          onChange={setHead}
        />
        <svg viewBox="0 0 260 260" className="mx-auto block h-auto w-full" style={{ maxWidth: 320 }} role="img" aria-label={`A bedroom seen from above. The head of the bed is at the ${lower(head)} wall and the feet point ${lower(feet)}.`}>
          <rect x={40} y={40} width={180} height={180} fill="#fafafa" stroke={C.ink} strokeWidth={3} />
          <g transform={`rotate(${ANGLE[head]} 130 130)`}>
            {/* drawn with the head at the top, then turned */}
            <rect x={95} y={44} width={70} height={116} rx={6} fill="#ffffff" stroke={C.ink} strokeWidth={2} />
            <rect x={95} y={44} width={70} height={9} fill={color} />
            <rect x={106} y={58} width={48} height={22} rx={8} fill={color} />
            <circle cx={130} cy={92} r={10} fill="#e4e4e7" stroke={C.ink} />
            <line x1={130} y1={104} x2={130} y2={150} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
            <path d="M130 166 L130 196 M122 188 L130 198 L138 188" fill="none" stroke={C.ink} strokeWidth={2} />
          </g>
          {SIDES.map((s) => (
            <g key={s} onClick={() => setHead(s)} style={{ cursor: "pointer" }}>
              <circle cx={WALL_TAG[s].x} cy={WALL_TAG[s].y} r={17} fill={head === s ? color : "#eef1f4"} />
              <text x={WALL_TAG[s].x} y={WALL_TAG[s].y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={head === s ? "#ffffff" : C.ink}>
                {s === "N" ? "N ↑" : s}
              </text>
            </g>
          ))}
        </svg>
        <p className="text-center text-sm text-zinc-700">
          {`Head at the ${lower(head)} wall, so the sleeper's feet point ${lower(feet)}.`}
        </p>
        <VerdictBox title={`Head to the ${lower(head)}`} judge={judge} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------ 2. kitchen grid */

type Item = "stove" | "sink" | "water" | "fridge";
const ITEMS: { value: Item; label: string }[] = [
  { value: "stove", label: "Stove" },
  { value: "sink", label: "Sink" },
  { value: "water", label: "Drinking water" },
  { value: "fridge", label: "Fridge" },
];

type Placed = Partial<Record<Item, Zone>>;

function gridPos(zone: Zone): [number, number] {
  const r = ZONE_GRID.findIndex((row) => row.includes(zone));
  return [r, ZONE_GRID[r].indexOf(zone)];
}

/** True when two squares share an edge. */
function touches(a: Zone, b: Zone) {
  const [r1, c1] = gridPos(a);
  const [r2, c2] = gridPos(b);
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

const where = (z: Zone) => (z === "C" ? "the centre" : `the ${DIRECTION[z].name.toLowerCase()}`);
const zoneList = (zs: Zone[]) => zs.map(where).join(" or ");

function judgeItem(item: Item, placed: Placed): Judge | null {
  const z = placed[item];
  if (!z) return null;
  if (item === "stove") {
    return z === INTERIOR.stoveZone
      ? { v: "best", note: "The stove belongs in the south-east of the room, the fire corner." }
      : { v: "off", note: `The guides put the stove in ${where(INTERIOR.stoveZone)} of the room, not in ${where(z)}.` };
  }
  if (item === "sink") {
    if (placed.stove && touches(z, placed.stove)) {
      return { v: "avoid", note: "The sink is right beside the stove. Guides want the two apart. (This figure counts squares that share an edge as beside.)" };
    }
    return INTERIOR.sinkZones.includes(z)
      ? { v: "good", note: `The sink goes in ${zoneList(INTERIOR.sinkZones)}, away from the stove.` }
      : { v: "off", note: `The guides put the sink in ${zoneList(INTERIOR.sinkZones)}.` };
  }
  if (item === "water") {
    return z === INTERIOR.waterZone
      ? { v: "best", note: "Drinking water is kept in the north-east." }
      : { v: "off", note: `The guides keep drinking water in ${where(INTERIOR.waterZone)}.` };
  }
  return z === INTERIOR.fridgeBadZone
    ? { v: "avoid", note: "Guides contradict each other about the fridge. The one point they share: not the north-east." }
    : { v: "disputed", note: `Guides contradict each other about the fridge. Here it is at least out of ${where(INTERIOR.fridgeBadZone)}, the one point they share.` };
}

export function KitchenPlacer() {
  const [item, setItem] = useState<Item>("stove");
  const [placed, setPlaced] = useState<Placed>({});

  const put = (zone: Zone) =>
    setPlaced((prev) => {
      const next: Placed = { ...prev };
      for (const it of ITEMS) if (next[it.value] === zone) delete next[it.value];
      next[item] = zone;
      return next;
    });

  return (
    <Figure title="Fit out the kitchen" caption="Pick a thing, then tap a square of the room. One thing per square. North is at the top.">
      <div className="space-y-3">
        <Segmented options={ITEMS} value={item} onChange={setItem} />
        <div className="mx-auto max-w-sm">
          <p className="text-center text-sm font-bold text-zinc-900">N ↑</p>
          <div className="grid grid-cols-3 gap-1 rounded-lg border-4 border-zinc-800 p-1">
            {ZONE_GRID.flat().map((zone) => {
              const here = ITEMS.find((it) => placed[it.value] === zone);
              const judge = here ? judgeItem(here.value, placed) : null;
              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => put(zone)}
                  className="flex aspect-square min-w-0 flex-col items-center justify-center rounded-md border-2 bg-zinc-50 p-1 text-center"
                  style={{ borderColor: judge ? LOOK[judge.v].color : "#e4e4e7" }}
                >
                  <span className="text-[11px] text-zinc-500">{zone === "C" ? "Centre" : zone}</span>
                  <span className="text-xs font-semibold leading-tight text-zinc-900">{here ? here.label : "·"}</span>
                </button>
              );
            })}
          </div>
          <p className="text-center text-xs font-semibold text-zinc-500">S</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {ITEMS.map((it) => {
            const judge = judgeItem(it.value, placed);
            return judge ? (
              <VerdictBox key={it.value} title={it.label} judge={judge} />
            ) : (
              <div key={it.value} className="rounded-lg border border-dashed border-zinc-300 p-3 text-sm text-zinc-500">
                {`${it.label}: not placed yet`}
              </div>
            );
          })}
        </div>
        <Button variant="ghost" size="sm" onClick={() => setPlaced({})}>
          Clear the kitchen
        </Button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------ 3. which way do you face */

const ACTIVITIES = Object.keys(INTERIOR.facing) as Activity[];

export function FacingPicker() {
  const [activity, setActivity] = useState<Activity>("toilet");
  const [face, setFace] = useState<Side>("E");
  const info = INTERIOR.facing[activity];
  const judge = info.by[face];
  const color = LOOK[judge.v].color;

  return (
    <Figure title="Which way do you face?" caption="Choose the toilet seat or another activity, then turn the person. North is at the top.">
      <div className="space-y-3">
        <Segmented options={ACTIVITIES.map((a) => ({ value: a, label: INTERIOR.facing[a].label }))} value={activity} onChange={setActivity} />
        <Segmented label="You face" options={SIDES.map((s) => ({ value: s, label: FACING_NAME[s] }))} value={face} onChange={setFace} />
        <svg viewBox="0 0 220 220" className="mx-auto block h-auto w-full" style={{ maxWidth: 260 }} role="img" aria-label={`Seen from above: a person ${info.doing}, facing ${lower(face)}.`}>
          <circle cx={110} cy={110} r={88} fill="#fafafa" stroke="#d4d4d8" strokeWidth={2} />
          <g transform={`rotate(${ANGLE[face]} 110 110)`}>
            {activity === "toilet" ? (
              <>
                {/* cistern behind, bowl in front */}
                <rect x={86} y={140} width={48} height={20} rx={4} fill="#ffffff" stroke={C.ink} strokeWidth={2} />
                <ellipse cx={110} cy={118} rx={22} ry={28} fill="#ffffff" stroke={C.ink} strokeWidth={2} />
              </>
            ) : null}
            <ellipse cx={110} cy={116} rx={30} ry={13} fill={C.muted} />
            <circle cx={110} cy={110} r={13} fill="#e4e4e7" stroke={C.ink} strokeWidth={2} />
            <path d="M110 90 L110 48 M99 60 L110 46 L121 60" fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />
          </g>
          {SIDES.map((s) => {
            const x = s === "E" ? 209 : s === "W" ? 11 : 110;
            const y = s === "N" ? 17 : s === "S" ? 214 : 115;
            return (
              <text key={s} x={x} y={y} textAnchor="middle" fontSize={14} fontWeight={700} fill={face === s ? C.ink : C.muted} onClick={() => setFace(s)} style={{ cursor: "pointer" }}>
                {s === "N" ? "N ↑" : s}
              </text>
            );
          })}
        </svg>
        <VerdictBox title={`${info.label}, facing ${lower(face)}`} judge={judge} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------ 4. find the faults */

/** The inside of the room in the drawing. */
const ROOM: Rect = { x: 20, y: 30, w: 280, h: 280 };

type Thing = Rect & { id: string; label: string } & (
    | { kind: "bed"; head: Side }
    | { kind: "wardrobe" | "clock" | "storage" | "door"; wall: Side }
    | { kind: "mirror"; wall: Side; facesBed: boolean }
    | { kind: "locker"; back: Side; opens: Side }
    | { kind: "stove"; cook: Side }
    | { kind: "sink" | "water" | "fridge" }
  );

const ROOMS: Record<"bedroom" | "kitchen", Thing[]> = {
  bedroom: [
    { id: "bed", label: "Bed", kind: "bed", head: "N", x: 200, y: 34, w: 92, h: 126 },
    { id: "wardrobe", label: "Wardrobe", kind: "wardrobe", wall: "N", x: 24, y: 34, w: 96, h: 36 },
    { id: "mirror", label: "Mirror", kind: "mirror", wall: "S", facesBed: true, x: 206, y: 284, w: 80, h: 22 },
    { id: "locker", label: "Locker ↑", kind: "locker", back: "S", opens: "N", x: 100, y: 266, w: 70, h: 40 },
    { id: "clock", label: "Clock", kind: "clock", wall: "E", x: 248, y: 196, w: 48, h: 32 },
  ],
  kitchen: [
    { id: "stove", label: "Stove", kind: "stove", cook: "S", x: 214, y: 264, w: 70, h: 42 },
    { id: "sink", label: "Sink", kind: "sink", x: 120, y: 264, w: 70, h: 42 },
    { id: "water", label: "Water", kind: "water", x: 24, y: 264, w: 58, h: 42 },
    { id: "fridge", label: "Fridge", kind: "fridge", x: 236, y: 34, w: 60, h: 56 },
    { id: "storage", label: "Store", kind: "storage", wall: "W", x: 24, y: 120, w: 46, h: 96 },
    { id: "door", label: "Door", kind: "door", wall: "E", x: 258, y: 140, w: 40, h: 60 },
  ],
};

interface Finding {
  broken: boolean;
  lines: string[];
}

const walls = (ws: Side[]) => ws.map(lower).join(" or ");

function check(t: Thing): Finding {
  const zone = zoneAt(t.x + t.w / 2, t.y + t.h / 2, ROOM);
  const rule = (ok: boolean, good: string, bad: string): Finding => ({ broken: !ok, lines: [ok ? good : bad] });
  switch (t.kind) {
    case "bed": {
      const head = INTERIOR.bedHead[t.head];
      const headBad = head.v === "never" || head.v === "avoid";
      const partBad = zone !== INTERIOR.bedPart;
      return {
        broken: headBad || partBad,
        lines: [
          `The head is at the ${lower(t.head)} wall. ${head.note}`,
          partBad
            ? `The bed is in ${where(zone)} part of the room. It belongs in ${where(INTERIOR.bedPart)} part.`
            : `The bed is in ${where(zone)} part of the room, as it should be.`,
        ],
      };
    }
    case "wardrobe":
      return rule(
        INTERIOR.wardrobeWalls.includes(t.wall),
        `The wardrobe is on the ${lower(t.wall)} wall, which the guides allow.`,
        `The wardrobe is on the ${lower(t.wall)} wall. It belongs on the south, south-west or west side.`,
      );
    case "mirror": {
      const wallOk = INTERIOR.mirrorWalls.includes(t.wall);
      const lines = [wallOk ? `The ${lower(t.wall)} wall is fine for a mirror.` : `Mirrors go on the ${walls(INTERIOR.mirrorWalls)} wall, not the ${lower(t.wall)} wall.`];
      if (t.facesBed) lines.push("It faces the bed. A mirror should not face the bed.");
      return { broken: !wallOk || t.facesBed, lines };
    }
    case "locker":
      return rule(
        t.back === INTERIOR.lockerBack && t.opens === INTERIOR.lockerOpens,
        `Its back is to the ${lower(t.back)} wall and its door opens ${lower(t.opens)}. This is what two guides ask.`,
        `Two guides ask for the back to the ${lower(INTERIOR.lockerBack)} wall and the door opening ${lower(INTERIOR.lockerOpens)}.`,
      );
    case "clock":
      return rule(
        INTERIOR.clockWalls.includes(t.wall),
        `A clock on the ${lower(t.wall)} wall is as the guides ask.`,
        `Clocks go on the ${walls(INTERIOR.clockWalls)} wall.`,
      );
    case "storage":
      return rule(
        INTERIOR.storageWalls.includes(t.wall),
        `Heavy storage on the ${lower(t.wall)} side is right.`,
        `Heavy storage goes on the ${walls(INTERIOR.storageWalls)} side.`,
      );
    case "door":
      return rule(
        INTERIOR.kitchenDoorWalls.includes(t.wall),
        `A kitchen door on the ${lower(t.wall)} side is allowed.`,
        `A kitchen door goes on the ${walls(INTERIOR.kitchenDoorWalls)} side.`,
      );
    case "stove": {
      const cook = INTERIOR.facing.cook.by[t.cook];
      const placeOk = zone === INTERIOR.stoveZone;
      return {
        broken: !placeOk || cook.v === "avoid",
        lines: [
          placeOk ? `The stove is in ${where(zone)} of the room, which is right.` : `The stove belongs in ${where(INTERIOR.stoveZone)} of the room.`,
          `The cook faces ${lower(t.cook)}. ${cook.note}`,
        ],
      };
    }
    case "sink":
      return rule(
        INTERIOR.sinkZones.includes(zone),
        "The sink is in the north or north-east, as the guides ask.",
        `The sink is in ${where(zone)}, close to the stove. It goes in ${zoneList(INTERIOR.sinkZones)}, away from the stove.`,
      );
    case "water":
      return rule(
        zone === INTERIOR.waterZone,
        "Drinking water in the north-east is right.",
        `Drinking water is in ${where(zone)}. It goes in ${where(INTERIOR.waterZone)}.`,
      );
    case "fridge":
      return rule(
        zone !== INTERIOR.fridgeBadZone,
        "Guides disagree about the fridge, but it is out of the north-east.",
        "The fridge is in the north-east. Guides disagree about the fridge, but they share this one point: not there.",
      );
  }
}

export function FindTheFaults() {
  const [room, setRoom] = useState<"bedroom" | "kitchen">("bedroom");
  const [picked, setPicked] = useState<string | null>(null);
  const [tapped, setTapped] = useState<string[]>([]);
  const things = ROOMS[room];
  const faults = things.filter((t) => check(t).broken);
  const found = faults.filter((t) => tapped.includes(`${room}:${t.id}`)).length;
  const current = things.find((t) => t.id === picked);
  const finding = current ? check(current) : null;

  const tap = (id: string) => {
    setPicked(id);
    setTapped((prev) => (prev.includes(`${room}:${id}`) ? prev : [...prev, `${room}:${id}`]));
  };

  return (
    <Figure title="Find the faults" caption="Tap anything in the room. Some things break a rule and some are fine. North is at the top.">
      <div className="space-y-3">
        <Segmented
          options={[
            { value: "bedroom", label: "Bedroom" },
            { value: "kitchen", label: "Kitchen" },
          ]}
          value={room}
          onChange={(r) => {
            setRoom(r);
            setPicked(null);
          }}
        />
        <p className="text-center text-sm font-semibold text-zinc-800">{`Faults found: ${found} of ${faults.length}`}</p>
        <svg viewBox="0 0 320 320" className="mx-auto block h-auto w-full" style={{ maxWidth: 380 }} role="group" aria-label={`A ${room} seen from above, north at the top`}>
          <text x={160} y={19} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>N ↑</text>
          <text x={9} y={175} textAnchor="middle" fontSize={12} fill={C.muted}>W</text>
          <text x={311} y={175} textAnchor="middle" fontSize={12} fill={C.muted}>E</text>
          <rect x={ROOM.x} y={ROOM.y} width={ROOM.w} height={ROOM.h} fill="#fafafa" stroke={C.ink} strokeWidth={4} />
          {room === "bedroom" ? (
            <>
              {/* door in the west wall, and the pillow at the head of the bed */}
              <line x1={20} y1={190} x2={20} y2={244} stroke="#fafafa" strokeWidth={5} />
              <path d="M20 190 L68 190 A48 48 0 0 1 20 238" fill="none" stroke={C.muted} strokeDasharray="4 3" />
              <text x={30} y={258} fontSize={11} fill={C.muted}>door</text>
            </>
          ) : null}
          {things.map((t) => {
            const seen = tapped.includes(`${room}:${t.id}`);
            const color = seen ? (check(t).broken ? FIT_COLOR.never : FIT_COLOR.best) : C.ink;
            return (
              <g
                key={`${room}:${t.id}`}
                onClick={() => tap(t.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    tap(t.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={t.label}
                style={{ cursor: "pointer" }}
              >
                <rect x={t.x} y={t.y} width={t.w} height={t.h} rx={5} fill="#ffffff" stroke={color} strokeWidth={picked === t.id ? 4 : 2} />
                {t.kind === "bed" ? <rect x={t.x + 18} y={t.y + 8} width={t.w - 36} height={22} rx={8} fill="#d4d4d8" /> : null}
                <text x={t.x + t.w / 2} y={t.y + t.h / 2 + 5} textAnchor="middle" fontSize={13} fontWeight={600} fill={color}>
                  {t.label}
                </text>
              </g>
            );
          })}
          {room === "kitchen" ? (
            <g style={{ pointerEvents: "none" }}>
              <circle cx={249} cy={232} r={11} fill="#e4e4e7" stroke={C.ink} strokeWidth={2} />
              <path d="M249 245 L249 260 M243 254 L249 261 L255 254" fill="none" stroke={C.ink} strokeWidth={2} />
              <text x={232} y={236} textAnchor="end" fontSize={11} fill={C.muted}>cook</text>
            </g>
          ) : null}
        </svg>
        {current && finding ? (
          <div className="rounded-lg border-2 bg-white p-3 text-sm" style={{ borderColor: finding.broken ? FIT_COLOR.never : FIT_COLOR.best }} aria-live="polite">
            <p className="font-semibold text-zinc-900">{`${current.label.replace(" ↑", "")}: ${finding.broken ? "breaks a rule" : "fine"}`}</p>
            {finding.lines.map((line) => (
              <p key={line} className="mt-1 text-zinc-600">{line}</p>
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-zinc-500">Nothing tapped yet.</p>
        )}
      </div>
    </Figure>
  );
}
