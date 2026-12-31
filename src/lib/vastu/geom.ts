// Small geometry helpers shared by the plan builder and the rule checker.

import type { RoomKind } from "./rules";
import type { Rect, Room, RoomType } from "./types";

/** Floor-to-floor height, feet: a room 10 ft high and the slab over it. With 6 in steps that is 21 steps. */
export const FLOOR_HEIGHT = 10.5;
/** A car bay: width and length. */
export const CAR_BAY: [number, number] = [9, 15.5];
export const CAR_GATE = 10;
export const WALK_GATE = 4;
/** The way in for people beside a car that stands just inside the gate: that gate is the car bay plus this, 12 ft. */
export const CAR_WALK = 3;
/** Open space in front that a car on the ground needs: the bay just inside the gate, and a 3 ft walk between car and door. */
export const CAR_FRONT = 19;
/**
 * Litres a person uses in a day, people in a home, and days of storage in the sump. 135 is the reduced figure of
 * IS 1172:1993 cl. 4.1; its full figure for a town of over 100,000 people is 150 to 200.
 */
export const LITRES_PER_PERSON = 135;
export const PEOPLE_PER_HOME = 4;
export const SUMP_DAYS = 2;

export const r3 = (v: number) => Math.round(v * 1000) / 1000;

export const grow = (r: Rect, g: number): Rect => ({ x: r.x - g, y: r.y - g, w: r.w + 2 * g, h: r.h + 2 * g });

/** Area two rectangles have in common. */
export const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** True when the rectangles overlap or come closer than `gap`. */
export const near = (a: Rect, b: Rect, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/** Shortest distance between two rectangles (0 when they touch or overlap). */
export function distance(a: Rect, b: Rect): number {
  const dx = Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w));
  const dy = Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h));
  return Math.hypot(dx, dy);
}

/** True when the straight line from p to q passes through the rectangle. */
export function crosses(p: [number, number], q: [number, number], r: Rect): boolean {
  let t0 = 0;
  let t1 = 1;
  const d = [q[0] - p[0], q[1] - p[1]];
  const edges: [number, number][] = [
    [-d[0], p[0] - r.x],
    [d[0], r.x + r.w - p[0]],
    [-d[1], p[1] - r.y],
    [d[1], r.y + r.h - p[1]],
  ];
  for (const [den, num] of edges) {
    if (Math.abs(den) < 1e-12) {
      if (num < 0) return false;
      continue;
    }
    const t = num / den;
    if (den < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return t1 - t0 > 1e-6;
}

/** The rule table a room is judged by. Foyers, passages and terraces have none. */
export const KIND: Partial<Record<RoomType, RoomKind>> = {
  living: "living",
  lounge: "living",
  dining: "dining",
  kitchen: "kitchen",
  master: "master",
  bed: "bed",
  toilet: "toilet",
  pooja: "pooja",
  stair: "stair",
  store: "store",
  utility: "utility",
  study: "study",
};

/** The central ninth of the house: the Brahmasthan. */
export const centreRect = (house: Rect): Rect => ({ x: house.x + house.w / 3, y: house.y + house.h / 3, w: house.w / 3, h: house.h / 3 });

export interface CentreShare {
  id: string;
  name: string;
  type: RoomType;
  /** Part of the central ninth this room covers, 0 to 1. */
  share: number;
  /** True when the middle of the room itself lies in the central ninth. */
  centred: boolean;
}

/** How much of the central ninth each room covers. Rooms that do not reach it are left out. */
export function centreShares(rooms: Room[], house: Rect): CentreShare[] {
  const c = centreRect(house);
  const out: CentreShare[] = [];
  for (const r of rooms) {
    const area = overlap(r, c) - (r.notch ? overlap(r.notch, c) : 0);
    const share = area / (c.w * c.h);
    if (share > 0.001) out.push({ id: r.id, name: r.name, type: r.type, share, centred: r.zone === "C" });
  }
  return out;
}

/** Rooms that must stay wholly out of the centre, and rooms that should. */
export const CENTRE_NEVER: RoomType[] = ["toilet", "stair"];
export const CENTRE_AVOID: RoomType[] = ["kitchen", "store", "utility"];
/** A sliver smaller than this share of the centre is not counted against a kitchen, store or utility. */
export const CENTRE_SLIVER = 0.02;
