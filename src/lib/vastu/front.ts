// The front wall of the house: the main door and an outside staircase both want a place on it.
// These are the plan maker's own rules (see buildStorey in floor.ts), kept here so that a lesson can show them.

import { doorSpan } from "./rules";
import { BLOCK_L, MAIN_DOOR } from "./templates";
import type { Side } from "./types";

/** Feet of the front wall an outside staircase covers when it is slid `lead` feet past the corner of the house. */
export const stairCover = (lead = 0): number => Math.max(0, BLOCK_L - lead);

/**
 * Where the main door goes on a front wall `length` feet long, measured from the wall's start (the west end of a north
 * or south wall, the north end of an east or west wall), or null when no place keeps the door rule.
 * The staircase stands at the start of a north or south wall and at the end of an east or west wall.
 */
export function doorBesideStair(side: Side, length: number, stair: boolean, lead = 0): [number, number] | null {
  if (!stair) return doorSpan(side, length, MAIN_DOOR);
  const cover = stairCover(lead);
  return side === "N" || side === "S" ? doorSpan(side, length, MAIN_DOOR, cover + 0.1, length) : doorSpan(side, length, MAIN_DOOR, 0, length - cover - 0.1);
}

/** The shortest front wall, to the nearest 3 in, on which the door (and the staircase, if there is one) has a place. */
export function shortestFront(side: Side, stair: boolean, lead = 0): number | null {
  for (let length = 10; length <= 60; length += 0.25) if (doorBesideStair(side, length, stair, lead)) return length;
  return null;
}
