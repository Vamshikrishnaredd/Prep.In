// One storey: lay the template out inside the house rectangle, then place the doors, the windows and the furniture.

import { CENTRE_SLIVER, centreRect, crosses, FLOOR_HEIGHT, overlap } from "./geom";
import { solve, type Placed } from "./layout";
import { doorSpan, readDoor, stairSteps, zoneOfRect } from "./rules";
import { DOOR_W, EXT, HALF, JOINT, MAIN_DOOR, POOJA, type Template } from "./templates";
import type { Door, EntryInfo, Facing, Fixture, FixtureType, Rect, Room, Side, WindowOpening } from "./types";

const eq = (a: number, b: number) => Math.abs(a - b) < 1e-4;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

export interface Storey {
  rooms: Room[];
  doors: Door[];
  windows: WindowOpening[];
  fixtures: Fixture[];
  entry?: EntryInfo;
  /** The pooja is a shelf in the north-east corner of the hall: the hall is too small for a walled room. */
  poojaShelf?: boolean;
}

/** The clear floor of a room: its rectangle less the walls (9 in on the outside of the house, half an inner wall elsewhere). */
export function inset(r: Rect, house: Rect): Rect {
  const l = eq(r.x, house.x) ? EXT : HALF;
  const t = eq(r.y, house.y) ? EXT : HALF;
  const rr = eq(r.x + r.w, house.x + house.w) ? EXT : HALF;
  const b = eq(r.y + r.h, house.y + house.h) ? EXT : HALF;
  return { x: r.x + l, y: r.y + t, w: r.w - l - rr, h: r.h - t - b };
}

export const hits = (a: Rect, b: Rect, gap = 0.02) => a.x < b.x + b.w - gap && b.x < a.x + a.w - gap && a.y < b.y + b.h - gap && b.y < a.y + a.h - gap;
// Positions are rounded to a thousandth of a foot, so allow that much.
const inside = (a: Rect, box: Rect) => a.x >= box.x - 2e-3 && a.y >= box.y - 2e-3 && a.x + a.w <= box.x + box.w + 2e-3 && a.y + a.h <= box.y + box.h + 2e-3;

/** The stretch of wall two rooms share, if any. */
export function shared(a: Rect, b: Rect): { vertical: boolean; at: number; from: number; to: number } | null {
  if (eq(a.x + a.w, b.x) || eq(b.x + b.w, a.x)) {
    const from = Math.max(a.y, b.y);
    const to = Math.min(a.y + a.h, b.y + b.h);
    if (to - from > 0.5) return { vertical: true, at: eq(a.x + a.w, b.x) ? b.x : a.x, from, to };
  }
  if (eq(a.y + a.h, b.y) || eq(b.y + b.h, a.y)) {
    const from = Math.max(a.x, b.x);
    const to = Math.min(a.x + a.w, b.x + b.w);
    if (to - from > 0.5) return { vertical: false, at: eq(a.y + a.h, b.y) ? b.y : a.y, from, to };
  }
  return null;
}

/** Which outer walls of the house a room touches. */
export function outerSides(r: Rect, house: Rect): Side[] {
  const out: Side[] = [];
  if (eq(r.y, house.y)) out.push("N");
  if (eq(r.x + r.w, house.x + house.w)) out.push("E");
  if (eq(r.y + r.h, house.y + house.h)) out.push("S");
  if (eq(r.x, house.x)) out.push("W");
  return out;
}

/** Floor area of a room in sq ft, wall to wall. */
export function clearArea(r: Room): number {
  const notch = r.notch ? r.notch.w * r.notch.h : 0;
  return r.clearW * r.clearH - notch;
}

export interface StoreyOpts {
  /** Give this storey a main door on the facing side. */
  mainDoor: boolean;
  /** Feet of the front wall, at its start (west or north end), taken by an outside staircase: no door or window there. */
  clearStart?: number;
  /** The same at the end of the front wall. */
  clearEnd?: number;
}

export function buildStorey(tpl: Template, house: Rect, facing: Facing, opts: StoreyOpts): Storey | string {
  const placed: Placed[] = [];
  solve(tpl.tree, house, placed);
  const rooms: Room[] = placed.map((p) => {
    const c = inset(p, house);
    return { id: p.id, type: p.type, name: p.name, group: p.group, of: p.of, x: r3(p.x), y: r3(p.y), w: r3(p.w), h: r3(p.h), zone: zoneOfRect(p, house), clearW: r3(c.w), clearH: r3(c.h) };
  });
  for (const r of rooms) if (r.w < 2 || r.h < 2 || r.clearW < 1.5 || r.clearH < 1.5) return `room ${r.id} is too small`;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const doors: Door[] = [];
  // The stretch of wall each inner door may slide along.
  const reach = new Map<Door, [number, number]>();
  const horizontal = facing === "N" || facing === "S";
  const frontLength = horizontal ? house.w : house.h;

  // The pooja: a walled cell in the north-east corner of the hall, or a shelf there when the hall is small.
  let poojaShelf = false;
  if (tpl.pooja) {
    const living = byId.get(tpl.pooja);
    if (!living) return "no room for the pooja";
    if (living.w >= POOJA + 4 && living.h >= POOJA + 3.5 && living.clearW * living.clearH >= 135) {
      const cell: Rect = { x: r3(living.x + living.w - POOJA), y: living.y, w: POOJA, h: POOJA };
      living.notch = cell;
      const c = inset(cell, house);
      const pooja: Room = { id: "pooja", type: "pooja", name: "Pooja", ...cell, zone: zoneOfRect(cell, house), clearW: r3(c.w), clearH: r3(c.h) };
      rooms.push(pooja);
      byId.set("pooja", pooja);
      doors.push({ vertical: true, at: cell.x, from: r3(cell.y + EXT + 0.15), to: r3(cell.y + EXT + 0.15 + 2.5), kind: "door", a: "pooja", b: living.id, into: living.id, hingeAtFrom: true });
    } else poojaShelf = true;
  }

  // Doors between rooms.
  for (const link of tpl.links) {
    const a = byId.get(link.a);
    if (!a) return `missing room ${link.a}`;
    const width = link.w ?? DOOR_W;
    let done = false;
    for (const name of link.b.split("|")) {
      const b = byId.get(name);
      if (!b) continue;
      const edge = shared(a, b);
      if (!edge) continue;
      const ca = inset(a, house);
      const cb = inset(b, house);
      const lo = Math.max(edge.vertical ? ca.y : ca.x, edge.vertical ? cb.y : cb.x) + 0.1;
      const hi = Math.min(edge.vertical ? ca.y + ca.h : ca.x + ca.w, edge.vertical ? cb.y + cb.h : cb.x + cb.w) - 0.1;
      if (hi - lo < width - 1e-6) continue;
      const at = link.at ?? "start";
      const from = at === "start" ? lo : at === "end" ? hi - width : (lo + hi - width) / 2;
      const door: Door = { vertical: edge.vertical, at: r3(edge.at), from: r3(from), to: r3(from + width), kind: link.kind ?? "door", a: a.id, b: b.id, into: link.into ?? a.id, hingeAtFrom: at !== "end" };
      doors.push(door);
      reach.set(door, [lo, hi]);
      done = true;
      break;
    }
    if (!done) return `no wall for a door between ${link.a} and ${link.b}`;
  }

  // The open hall (living, dining, lobby, foyer) must be one connected space, each part open to the rest by 3'3" or more.
  const hall = rooms.filter((r) => r.group === "hall");
  if (hall.length > 1) {
    const open = new Map<string, number>();
    const next = new Map<string, string[]>();
    for (const a of hall) {
      for (const b of hall) {
        if (a.id === b.id) continue;
        const edge = shared(a, b);
        if (!edge) continue;
        open.set(a.id, (open.get(a.id) ?? 0) + edge.to - edge.from);
        next.set(a.id, [...(next.get(a.id) ?? []), b.id]);
      }
    }
    const seen = new Set([hall[0].id]);
    const queue = [hall[0].id];
    while (queue.length) {
      for (const id of next.get(queue.pop()!) ?? []) {
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push(id);
      }
    }
    if (seen.size !== hall.length || hall.some((r) => (open.get(r.id) ?? 0) < 3.2)) return "the hall is cut into separate parts";
  }
  // A covered car bay is open to the road across its whole clear width (a shutter or a grille gate, not a door leaf).
  if (tpl.bay) {
    const bay = byId.get(tpl.bay);
    if (!bay) return "no car bay";
    if (!outerSides(bay, house).includes(facing)) return "the car bay is not on the road side";
    const c = inset(bay, house);
    const lo = (horizontal ? c.x : c.y) + 0.25;
    const hi = (horizontal ? c.x + c.w : c.y + c.h) - 0.25;
    const at = facing === "N" ? house.y : facing === "S" ? house.y + house.h : facing === "W" ? house.x : house.x + house.w;
    doors.push({ vertical: !horizontal, at: r3(at), from: r3(lo), to: r3(hi), kind: "opening", a: "out", b: bay.id, into: bay.id, hingeAtFrom: true });
  }
  // Every closed room needs a door.
  for (const r of rooms) {
    if (r.group === "hall") continue;
    if (!doors.some((d) => d.a === r.id || d.b === r.id)) return `room ${r.id} has no door`;
  }

  // The main door: its centre line goes in the band where the door rules agree.
  let entry: EntryInfo | undefined;
  if (opts.mainDoor) {
    const room = tpl.entry ? byId.get(tpl.entry) : undefined;
    if (!room) return "no entrance room";
    if (!outerSides(room, house).includes(facing)) return "the entrance room is not on the road side";
    const c = inset(room, house);
    const start = horizontal ? house.x : house.y;
    let lo = horizontal ? c.x : c.y;
    let hi = horizontal ? c.x + c.w : c.y + c.h;
    if (room.notch && facing === "N") hi = Math.min(hi, room.notch.x - HALF);
    if (room.notch && facing === "E") lo = Math.max(lo, room.notch.y + room.notch.h + HALF);
    if (poojaShelf && room.id === tpl.pooja && facing === "E") lo = Math.max(lo, c.y + 3.6);
    if (poojaShelf && room.id === tpl.pooja && facing === "N") hi = Math.min(hi, c.x + c.w - 1.6);
    const first = Math.max(lo - start + JOINT, opts.clearStart ? opts.clearStart + 0.1 : 0);
    const last = Math.min(hi - start - JOINT, opts.clearEnd ? frontLength - opts.clearEnd - 0.1 : frontLength);
    const span = doorSpan(facing, frontLength, MAIN_DOOR, first, last);
    if (!span) return "the main door does not fit in the good part of the wall";
    const at = facing === "N" ? house.y : facing === "S" ? house.y + house.h : facing === "W" ? house.x : house.x + house.w;
    doors.push({ vertical: !horizontal, at: r3(at), from: r3(start + span[0]), to: r3(start + span[1]), kind: "main", a: "out", b: room.id, into: room.id, hingeAtFrom: facing === "N" || facing === "E" });
    const read = readDoor(facing, frontLength, span[0], span[1]);
    entry = { side: facing, from: r3(span[0]), to: r3(span[1]), wallLength: frontLength, padas: read.padas.map((p) => ({ n: p.n, share: r3(p.share) })), uccha: read.uccha };
  }

  hideStove(rooms, doors, house, reach);
  tuneDoorCount(doors, rooms);
  // The stretch of the front wall hidden behind an outside staircase gets no window.
  const hidden: { side: Side; from: number; to: number }[] = [];
  const frontStart = horizontal ? house.x : house.y;
  if (opts.clearStart) hidden.push({ side: facing, from: frontStart, to: frontStart + opts.clearStart });
  if (opts.clearEnd) hidden.push({ side: facing, from: frontStart + frontLength - opts.clearEnd, to: frontStart + frontLength });
  const windows = placeWindows(rooms, house, doors, hidden);
  const fixtures = furnish(rooms, house, doors, tpl, poojaShelf);
  return { rooms, doors, windows, fixtures, entry, poojaShelf: poojaShelf || undefined };
}

/** Where the stove stands: on the east wall of the kitchen, at its south end (the south-east of the room). */
export function stoveSpot(kitchen: Room, house: Rect): Rect {
  const box = inset(kitchen, house);
  return { x: r3(box.x + box.w - 2), y: r3(box.y + box.h - 2.25), w: 2, h: 2 };
}

/**
 * Can someone standing in the main doorway see the stove? Lines are drawn from three points of the doorway to three
 * points of the stove. A line counts when it enters the kitchen through one of its doorways and crosses no closed room.
 * "open": seen through an open archway. "door": seen only through a doorway that has a door leaf. null: not seen.
 */
export function stoveSight(rooms: Room[], doors: Door[], house: Rect, stove?: Rect): "open" | "door" | null {
  const main = doors.find((d) => d.kind === "main");
  const kitchen = rooms.find((r) => r.type === "kitchen");
  if (!main || !kitchen) return null;
  const t = stove ?? stoveSpot(kitchen, house);
  const eyes = [0.15, 0.5, 0.85].map((f): [number, number] => {
    const v = main.from + (main.to - main.from) * f;
    return main.vertical ? [main.at, v] : [v, main.at];
  });
  const marks: [number, number][] = [
    [t.x + t.w / 2, t.y + t.h / 2],
    [t.x + 0.15, t.y + 0.15],
    [t.x + 0.15, t.y + t.h - 0.15],
  ];
  const closed = rooms.filter((r) => r.id !== kitchen.id && r.group !== "hall").map((r) => inset(r, house));
  let seen: "open" | "door" | null = null;
  for (const d of doors) {
    if (d.kind === "main" || (d.a !== kitchen.id && d.b !== kitchen.id)) continue;
    const gap: Rect = d.vertical ? { x: d.at - 0.3, y: d.from, w: 0.6, h: d.to - d.from } : { x: d.from, y: d.at - 0.3, w: d.to - d.from, h: 0.6 };
    const through = eyes.some((p) => marks.some((q) => crosses(p, q, gap) && !closed.some((c) => crosses(p, q, c))));
    if (!through) continue;
    if (d.kind === "opening") return "open";
    seen = "door";
  }
  return seen;
}

/**
 * The kitchen fire should not be seen from the main door. Slide the kitchen's archway along its wall until the stove
 * is hidden; if no place hides it, hang a door there, which hides the fire when it is shut.
 */
function hideStove(rooms: Room[], doors: Door[], house: Rect, reach: Map<Door, [number, number]>) {
  if (stoveSight(rooms, doors, house) !== "open") return;
  const kitchen = rooms.find((r) => r.type === "kitchen");
  if (!kitchen) return;
  const gaps = doors.filter((d) => d.kind === "opening" && (d.a === kitchen.id || d.b === kitchen.id));
  for (const d of gaps) {
    const range = reach.get(d);
    if (!range) continue;
    const width = d.to - d.from;
    const was = d.from;
    const tries: number[] = [];
    for (let v = range[0]; v <= range[1] - width + 1e-9; v += 0.25) tries.push(v);
    tries.sort((p, q) => Math.abs(p - was) - Math.abs(q - was));
    for (const v of tries) {
      d.from = r3(v);
      d.to = r3(v + width);
      if (stoveSight(rooms, doors, house) !== "open") return;
    }
    d.from = was;
    d.to = r3(was + width);
  }
  for (const d of gaps) {
    d.kind = "door";
    d.to = r3(d.from + DOOR_W);
    d.into = kitchen.id;
  }
}

/** Doors that count: the main door and every door leaf. Open archways are not doors. */
export const countDoors = (doors: Door[]) => doors.filter((d) => d.kind !== "opening").length;
/** Door counts the tradition accepts: even, and not 8, 10 or 16. */
export const goodDoorCount = (n: number) => n % 2 === 0 && n !== 8 && n !== 10 && n !== 16;

/** If the door count is odd (or 8, 10, 16), give the kitchen a door leaf, or make the store or pooja an open archway. */
function tuneDoorCount(doors: Door[], rooms: Room[]) {
  if (goodDoorCount(countDoors(doors))) return;
  const typeOf = (id: string) => rooms.find((r) => r.id === id)?.type;
  const kitchen = doors.find((d) => d.kind === "opening" && (typeOf(d.a) === "kitchen" || typeOf(d.b) === "kitchen"));
  const store = doors.find((d) => d.kind === "door" && typeOf(d.a) === "store");
  const pooja = doors.find((d) => d.kind === "door" && d.a === "pooja");
  const utility = doors.find((d) => d.kind === "door" && typeOf(d.a) === "utility" && typeOf(d.b) !== "toilet");
  const n = countDoors(doors);
  const toDoor = (d: Door) => {
    d.kind = "door";
    d.to = r3(d.from + DOOR_W);
    d.into = typeOf(d.a) === "kitchen" ? d.a : d.b;
  };
  if (store && goodDoorCount(n - 1)) store.kind = "opening";
  else if (kitchen && goodDoorCount(n + 1)) toDoor(kitchen);
  else if (pooja && goodDoorCount(n - 1)) pooja.kind = "opening";
  else if (utility && goodDoorCount(n - 1)) utility.kind = "opening";
  else if (store && kitchen && goodDoorCount(n)) return;
  else if (store && pooja && goodDoorCount(n - 2)) {
    store.kind = "opening";
    pooja.kind = "opening";
  } else if (kitchen && store && goodDoorCount(n + 2)) {
    toDoor(kitchen);
  }
}

/* ------------------------------------------------------------------ windows */

const HABITABLE = new Set(["living", "dining", "kitchen", "master", "bed", "study", "lounge"]);
const VENTILATED = new Set(["toilet", "store", "utility", "stair", "pooja"]);

interface WallRun {
  side: Side;
  vertical: boolean;
  at: number;
  lo: number;
  hi: number;
}

/** The walls of a room that face the open air: the outer walls of the house, and walls beside an open terrace. */
function openWalls(room: Room, rooms: Room[], house: Rect): WallRun[] {
  const c = inset(room, house);
  const out: WallRun[] = [];
  for (const side of outerSides(room, house)) {
    if (side === "N" || side === "S") out.push({ side, vertical: false, at: side === "N" ? room.y : room.y + room.h, lo: c.x, hi: c.x + c.w });
    else out.push({ side, vertical: true, at: side === "W" ? room.x : room.x + room.w, lo: c.y, hi: c.y + c.h });
  }
  for (const t of rooms) {
    if (t.type !== "terrace" || t.id === room.id) continue;
    const edge = shared(room, t);
    if (!edge) continue;
    const side: Side = edge.vertical ? (t.x >= room.x + room.w - 1e-4 ? "E" : "W") : t.y >= room.y + room.h - 1e-4 ? "S" : "N";
    if (out.some((w) => w.side === side)) continue;
    out.push({ side, vertical: edge.vertical, at: edge.at, lo: Math.max(edge.from, edge.vertical ? c.y : c.x), hi: Math.min(edge.to, edge.vertical ? c.y + c.h : c.x + c.w) });
  }
  return out;
}

function placeWindows(rooms: Room[], house: Rect, doors: Door[], hidden: { side: Side; from: number; to: number }[]): WindowOpening[] {
  const out: WindowOpening[] = [];
  const spare: WindowOpening[] = [];
  const make = (room: Room, wall: WallRun, want: number, ventilator: boolean): WindowOpening | null => {
    let lo = wall.lo + 0.6;
    let hi = wall.hi - 0.6;
    if (room.notch) {
      if (wall.side === "N") hi = Math.min(hi, room.notch.x - 0.6);
      if (wall.side === "E") lo = Math.max(lo, room.notch.y + room.notch.h + 0.6);
    }
    // Keep clear of a door in the same wall and of an outside staircase: use the longer free stretch.
    const taken: [number, number][] = [];
    for (const d of doors) if (d.vertical === wall.vertical && eq(d.at, wall.at)) taken.push([d.from - 0.75, d.to + 0.75]);
    const outer = wall.vertical ? eq(wall.at, house.x) || eq(wall.at, house.x + house.w) : eq(wall.at, house.y) || eq(wall.at, house.y + house.h);
    if (outer) for (const h of hidden) if (h.side === wall.side) taken.push([h.from, h.to + 0.5]);
    for (const [a, b] of taken) {
      if (b < lo || a > hi) continue;
      if (a - lo >= hi - b) hi = a;
      else lo = b;
    }
    const width = Math.min(want, hi - lo);
    if (width < (ventilator ? 1.5 : 2.5)) return null;
    const from = (lo + hi - width) / 2;
    return { vertical: wall.vertical, at: r3(wall.at), from: r3(from), to: r3(from + width), side: wall.side, room: room.id, ventilator: ventilator || undefined };
  };
  for (const room of rooms) {
    const walls = openWalls(room, rooms, house);
    if (!walls.length) continue;
    if (VENTILATED.has(room.type)) {
      const order: Side[] = room.type === "pooja" ? ["E", "N"] : ["W", "N", "S", "E"];
      for (const side of order) {
        const wall = walls.find((w) => w.side === side);
        const v = wall && make(room, wall, 2, true);
        if (v) {
          out.push(v);
          break;
        }
      }
      continue;
    }
    if (!HABITABLE.has(room.type)) continue;
    // Openings go on the north and east walls first; a room with neither gets one window on the west or south.
    const light = walls.filter((w) => w.side === "N" || w.side === "E");
    const heavy = walls.filter((w) => w.side === "W" || w.side === "S");
    let got = 0;
    for (const wall of light) {
      const w = make(room, wall, room.type === "living" || room.type === "lounge" ? 5 : 4, false);
      if (w) {
        out.push(w);
        got++;
      }
    }
    for (const wall of heavy) {
      const w = make(room, wall, 3.5, false);
      if (!w) continue;
      if (got === 0) {
        out.push(w);
        got++;
      } else spare.push(w);
    }
  }
  // Windows are counted in even numbers: add one more on a west or south wall if the count is odd.
  if (out.filter((w) => !w.ventilator).length % 2 === 1 && spare.length) out.push(spare[0]);
  return out;
}

/* ------------------------------------------------------------------ furniture */

/** Floor to keep free in `room` because of a door: the sweep of the leaf, or standing room at an opening. */
export function doorZone(d: Door, room: Room): Rect {
  const depth = d.kind !== "opening" && d.into === room.id ? d.to - d.from + 0.1 : d.kind === "opening" ? 2 : 1.6;
  if (d.vertical) {
    const east = room.x + room.w / 2 > d.at;
    return { x: east ? d.at : d.at - depth, y: d.from - 0.1, w: depth, h: d.to - d.from + 0.2 };
  }
  const south = room.y + room.h / 2 > d.at;
  return { x: d.from - 0.1, y: south ? d.at : d.at - depth, w: d.to - d.from + 0.2, h: depth };
}

/** Width of the way kept free where two parts of the open hall meet. */
const PASS = 3.5;

/**
 * The stretch of an open edge between two parts of the hall that is kept free to walk through. A short edge is kept
 * free whole. On a long one the way through is put at the end nearest the middle of the house, so that people walk
 * around the centre and the furniture stands towards the outer walls.
 */
export function passBand(edge: { vertical: boolean; from: number; to: number }, house: Rect): [number, number] {
  if (edge.to - edge.from <= PASS + 1) return [edge.from, edge.to];
  const centre = edge.vertical ? house.y + house.h / 2 : house.x + house.w / 2;
  const from = Math.min(edge.to - PASS, Math.max(edge.from, centre - PASS / 2));
  return [from, from + PASS];
}

type Pos = "start" | "mid" | "end";

/** A rectangle `len` long against wall `side` of `box`, reaching `depth` into the room. */
function along(box: Rect, side: Side, len: number, depth: number, pos: Pos): Rect {
  const slide = (lo: number, size: number) => (pos === "start" ? lo : pos === "end" ? lo + size - len : lo + (size - len) / 2);
  if (side === "N" || side === "S") return { x: r3(slide(box.x, box.w)), y: r3(side === "N" ? box.y : box.y + box.h - depth), w: len, h: depth };
  return { x: r3(side === "W" ? box.x : box.x + box.w - depth), y: r3(slide(box.y, box.h)), w: depth, h: len };
}

/** Every place along a wall, a quarter foot apart, nearest to `pos` first. */
function slides(box: Rect, side: Side, len: number, depth: number, pos: Pos): Rect[] {
  const horizontal = side === "N" || side === "S";
  const size = horizontal ? box.w : box.h;
  const lo = horizontal ? box.x : box.y;
  const free = size - len;
  if (free < 0) return [];
  const want = pos === "start" ? 0 : pos === "end" ? free : free / 2;
  const offsets: number[] = [];
  for (let o = 0; o <= free + 1e-9; o += 0.25) offsets.push(o);
  offsets.sort((p, q) => Math.abs(p - want) - Math.abs(q - want));
  return offsets.map((o) =>
    horizontal ? { x: r3(lo + o), y: r3(side === "N" ? box.y : box.y + box.h - depth), w: len, h: depth } : { x: r3(side === "W" ? box.x : box.x + box.w - depth), y: r3(lo + o), w: depth, h: len },
  );
}

const OPPOSITE: Record<Side, Side> = { N: "S", S: "N", E: "W", W: "E" };

/** One tread: 10 in, or the 250 mm the Code allows when the staircase is tight. */
export const TREAD = 10 / 12;
export const TREAD_MIN = 250 / 304.8;
/** Steps from one floor to the next, and the treads of the longer flight: the last step of a flight lands on the landing. */
export const RISERS = stairSteps(FLOOR_HEIGHT).risers;
export const FLIGHT_TREADS = Math.ceil(RISERS / 2) - 1;

/** Places for a dining table in `area`: the middle first, then a foot at a time away from it. */
function tableSpots(area: Rect, t: { w: number; h: number }): Rect[] {
  const cx = area.x + (area.w - t.w) / 2;
  const cy = area.y + (area.h - t.h) / 2;
  const steps = [0, 1, -1, 2, -2, 3, -3, 4, -4];
  return steps
    .flatMap((dy) => steps.map((dx) => ({ dx, dy })))
    .sort((a, b) => Math.abs(a.dx) + Math.abs(a.dy) - Math.abs(b.dx) - Math.abs(b.dy))
    .map(({ dx, dy }) => ({ x: r3(cx + dx), y: r3(cy + dy), ...t }));
}

function furnish(rooms: Room[], house: Rect, doors: Door[], tpl: Template, poojaShelf: boolean): Fixture[] {
  const out: Fixture[] = [];
  for (const room of rooms) {
    const box = inset(room, house);
    const blocked: Rect[] = doors.filter((d) => d.a === room.id || d.b === room.id).map((d) => doorZone(d, room));
    if (room.notch) blocked.push({ x: room.notch.x - 0.2, y: room.notch.y, w: room.notch.w + 0.2, h: room.notch.h + 0.2 });
    // Keep a way through where two parts of the open hall meet.
    if (room.group === "hall") {
      for (const other of rooms) {
        if (other.id === room.id || other.group !== "hall") continue;
        const edge = shared(room, other);
        if (!edge) continue;
        const [from, to] = passBand(edge, house);
        if (edge.vertical) blocked.push({ x: room.x + room.w / 2 > edge.at ? edge.at : edge.at - 2, y: from, w: 2, h: to - from });
        else blocked.push({ x: from, y: room.y + room.h / 2 > edge.at ? edge.at : edge.at - 2, w: to - from, h: 2 });
      }
    }
    let keepOff: Rect | null = null;
    const put = (type: FixtureType, options: Rect[], extra: Partial<Fixture> = {}, area: Rect = box): Fixture | null => {
      for (const rect of options) {
        if (rect.w <= 0 || rect.h <= 0 || !inside(rect, area) || blocked.some((b) => hits(rect, b))) continue;
        if (keepOff && overlap(rect, keepOff) > CENTRE_SLIVER * keepOff.w * keepOff.h) continue;
        const f: Fixture = { type, room: room.id, ...rect, ...extra };
        out.push(f);
        blocked.push(rect);
        return f;
      }
      return null;
    };
    /** Runs a placement with the central ninth of the house closed to it: a piece may touch a corner of it, no more. */
    const offCentre = <T,>(place: () => T): T => {
      keepOff = centreRect(house);
      const done = place();
      keepOff = null;
      return done;
    };
    const tryWalls = (type: FixtureType, plan: [Side, Pos[]][], lens: number[], depth: number, extra: (side: Side) => Partial<Fixture>, area: Rect = box): { f: Fixture; side: Side } | null => {
      for (const len of lens) {
        for (const [side, positions] of plan) {
          const f = put(type, positions.map((p) => along(area, side, len, depth, p)), extra(side), area);
          if (f) return { f, side };
        }
      }
      // Nothing fits at the ends or the middle of a wall: slide along each wall in 3 in steps, nearest the first choice first.
      for (const len of lens) {
        for (const [side, positions] of plan) {
          const f = put(type, slides(area, side, len, depth, positions[0]), extra(side), area);
          if (f) return { f, side };
        }
      }
      return null;
    };

    if (room.type === "master" || room.type === "bed") {
      const wide = room.type === "master" ? 5 : 4;
      const long = 6.5;
      // Head to the south first, then east. West is disputed and comes last; north is never used.
      const plan: [Side, Pos[]][] = [];
      if (box.h >= long + 1.75) plan.push(["S", ["start", "mid", "end"]]);
      if (box.w >= long + 1.75) plan.push(["E", ["end", "mid", "start"]], ["W", ["end", "mid", "start"]]);
      if (!plan.length) plan.push(["S", ["start", "mid", "end"]], ["E", ["end", "mid", "start"]]);
      // A bedroom that reaches the middle of the house keeps its bed and wardrobe off the central ninth where it can.
      const bedAt = (sizes: number[]) => tryWalls("bed", plan, sizes, long, (side) => ({ faces: side, label: "Bed" }));
      if (!offCentre(() => bedAt([wide, wide - 0.5]))) bedAt([wide, wide - 0.5, wide - 1]);
      const robeAt = () => tryWalls("wardrobe", [["W", ["start", "end", "mid"]], ["S", ["start", "end"]], ["N", ["start", "end"]], ["E", ["start", "end"]]], [6, 5, 4, 3], 2, () => ({ label: "Wardrobe" }));
      if (!offCentre(robeAt)) robeAt();
    } else if (room.type === "kitchen") {
      // Counter on the east wall: the stove at its south end (the south-east of the room), the sink at its north end.
      let top = box.y;
      while (top < box.y + box.h - 5 && blocked.some((b) => hits({ x: box.x + box.w - 2, y: top, w: 2, h: box.y + box.h - top }, b))) top += 0.25;
      const counter: Rect = { x: r3(box.x + box.w - 2), y: r3(top), w: 2, h: r3(box.y + box.h - top) };
      out.push({ type: "counter", room: room.id, ...counter, label: "Counter" });
      blocked.push(counter);
      out.push({ type: "stove", room: room.id, ...stoveSpot(room, house), faces: "E", label: "Stove" });
      out.push({ type: "sink", room: room.id, x: counter.x, y: r3(counter.y + 0.25), w: 2, h: 1.75, label: "Sink" });
      tryWalls("fridge", [["S", ["start"]], ["W", ["end", "mid"]], ["N", ["start"]]], [2.5], 2.5, () => ({ label: "Fridge" }));
    } else if (room.type === "toilet") {
      // The seat is set so that you face north or south, and is kept out of the north-east corner.
      tryWalls("wc", [["S", ["start", "mid", "end"]], ["N", ["start", "mid"]]], [1.5], 2.25, (side) => ({ faces: OPPOSITE[side], label: "WC" }));
      const size = Math.min(box.w - 0.2, box.h - 0.2) >= 3 ? 3 : 2.5;
      tryWalls("shower", [["N", ["end", "start", "mid"]], ["E", ["end", "mid", "start"]]], [size, 2.5], size, () => ({ label: "Shower" }));
      tryWalls("basin", [["N", ["mid", "start", "end"]], ["E", ["mid", "start", "end"]], ["W", ["mid", "start"]], ["S", ["mid", "end"]]], [1.75], 1.25, () => ({ label: "Basin" }));
    } else if (room.type === "pooja") {
      out.push({ type: "altar", room: room.id, ...along(box, "E", box.h, 1.25, "start"), faces: "E", label: "Altar" });
    } else if (room.type === "living" || room.type === "lounge") {
      if (poojaShelf && room.id === tpl.pooja) {
        // A shelf on the east wall at the north-east corner: you stand facing east before it.
        const shelf: Rect = { x: r3(box.x + box.w - 1.25), y: r3(box.y + 0.25), w: 1.25, h: 3 };
        out.push({ type: "altar", room: room.id, ...shelf, faces: "E", label: "Pooja shelf" });
        blocked.push({ x: shelf.x - 2, y: box.y, w: 3.25, h: 3.5 });
      }
      // A long hall is split in two: one part for seating, the other for the dining table. Heavy seating stands against a
      // real wall on the south or west, clear of the central ninth. The east part is tried first (it is nearer the main
      // door on most plans); if it has no such wall, the family sits at the west end and eats on the east.
      const dines = room.name.includes("dining");
      const split = dines && box.w >= 15;
      const part = (from: number, share: number): Rect => ({ x: r3(box.x + box.w * from), y: box.y, w: r3(box.w * share), h: box.h });
      const wallW: [Side, Pos[]] = ["W", ["mid", "end", "start"]];
      const wallS: [Side, Pos[]] = ["S", ["mid", "end", "start"]];
      const sofaAt = (walls: [Side, Pos[]][], area: Rect) => tryWalls("sofa", walls, [7, 6, 5, 4], 2.75, (side) => ({ faces: OPPOSITE[side], label: "Sofa" }), area);
      let seat = split ? part(0.45, 0.55) : box;
      let eat = split ? part(0, 0.45) : box;
      let sofa = offCentre(() => sofaAt(split ? [wallS] : [wallW, wallS], seat));
      if (!sofa && split) {
        sofa = offCentre(() => sofaAt([wallW, wallS], part(0, 0.55)));
        if (sofa) {
          seat = part(0, 0.55);
          eat = part(0.55, 0.45);
        }
      }
      if (!sofa) sofa = sofaAt(split ? [wallS, wallW] : [wallW, wallS], seat);
      if (sofa) {
        // The TV faces the sofa when that side of the seating part is a wall; otherwise it goes on a side wall.
        const side = OPPOSITE[sofa.side];
        const wall = side === "W" ? Math.abs(seat.x - box.x) < 0.01 : side === "E" ? Math.abs(seat.x + seat.w - box.x - box.w) < 0.01 : true;
        const places: [Side, Pos[]][] = wall ? [[side, ["mid", "end", "start"]]] : [["N", ["mid", "end", "start"]], ["S", ["mid", "end", "start"]]];
        tryWalls("tv", places, [5, 4], 1.25, () => ({ label: "TV" }), seat);
      }
      if (dines) {
        const spots = tableSpots(eat, { w: 5, h: 3.25 });
        if (!offCentre(() => put("table", spots, { label: "Dining table" }, eat))) put("table", spots, { label: "Dining table" }, eat);
      }
    } else if (room.type === "dining") {
      const spots = tableSpots(box, box.w >= box.h ? { w: 5, h: 3.25 } : { w: 3.25, h: 5 });
      if (!offCentre(() => put("table", spots, { label: "Dining table" }))) put("table", spots, { label: "Dining table" });
    } else if (room.type === "study") {
      // The reader faces east (or north).
      tryWalls("desk", [["E", ["mid", "start", "end"]], ["N", ["mid", "end", "start"]]], [4, 3.5], 2, (side) => ({ faces: side, label: "Desk" }));
    } else if (room.type === "utility") {
      tryWalls("washer", [["N", ["start", "end"]], ["W", ["start", "end"]], ["S", ["start"]]], [2.25], 2.25, () => ({ label: "Washer" }));
    } else if (room.type === "parking") {
      // The car stands against the outer side wall with its bonnet to the road, which leaves a way along its other
      // side and 3 ft behind it to reach the staircase.
      const tall = outerSides(room, house).some((s) => s === "N" || s === "S");
      const cw = 5.75;
      const cl = r3(Math.min(14.5, (tall ? box.h : box.w) - 0.75 - 3));
      const north = outerSides(room, house).includes("N");
      const east = outerSides(room, house).includes("E");
      const car: Rect = tall
        ? { x: r3(box.x + 0.5), y: r3(north ? box.y + 0.75 : box.y + box.h - 0.75 - cl), w: cw, h: cl }
        : { x: r3(east ? box.x + box.w - 0.75 - cl : box.x + 0.75), y: r3(box.y + box.h - 0.5 - cw), w: cl, h: cw };
      out.push({ type: "car", room: room.id, ...car, faces: tall ? (north ? "N" : "S") : east ? "E" : "W", label: "Car" });
    } else if (room.type === "stair" && tpl.stair) {
      // Two flights side by side: the first climbs south on the east side, the turn at the south landing is to the
      // right (clockwise seen from above), and the second flight comes back north on the west side.
      const half = r3(box.w / 2);
      let top: number;
      let run: number;
      if (tpl.stair.long) {
        // Entered from the side: a landing at each end.
        run = FLIGHT_TREADS * TREAD;
        const land = r3((box.h - run) / 2);
        top = r3(box.y + land);
        out.push({ type: "landing", room: room.id, x: box.x, y: box.y, w: box.w, h: land, label: "Landing" });
      } else {
        // Entered at its open north end: the first riser stands on the line of the opening.
        top = room.y;
        const length = box.y + box.h - top;
        run = FLIGHT_TREADS * (length - FLIGHT_TREADS * TREAD >= half - 0.01 ? TREAD : TREAD_MIN);
      }
      out.push({ type: "landing", room: room.id, x: box.x, y: r3(top + run), w: box.w, h: r3(box.y + box.h - top - run), label: "Landing" });
      out.push({ type: "steps", room: room.id, x: r3(box.x + half), y: top, w: r3(box.w - half), h: r3(run), climbs: "S", label: "Up" });
      out.push({ type: "steps", room: room.id, x: box.x, y: top, w: half, h: r3(run), climbs: "N" });
    }
  }
  return out;
}
