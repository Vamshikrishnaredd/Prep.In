// The Vastu plan engine: rule tables, the plan maker and its checks.

export { makePlan, defaultSetbacks } from "./build";
export { runChecks } from "./check";
export { CAR_BAY, CAR_FRONT, CAR_GATE, FLOOR_HEIGHT, WALK_GATE, centreRect, centreShares } from "./geom";
export { clearArea, countDoors, inset } from "./floor";
export type * from "./types";

import type { PlanInput } from "./types";

/** Plot sizes people ask for most: frontage × depth in feet. */
export const PLOT_PRESETS: { label: string; frontage: number; depth: number }[] = [
  { label: "30 × 40", frontage: 30, depth: 40 },
  { label: "30 × 50", frontage: 30, depth: 50 },
  { label: "40 × 60", frontage: 40, depth: 60 },
  { label: "20 × 30", frontage: 20, depth: 30 },
  { label: "25 × 40", frontage: 25, depth: 40 },
  { label: "40 × 40", frontage: 40, depth: 40 },
  { label: "50 × 80", frontage: 50, depth: 80 },
  { label: "60 × 40", frontage: 60, depth: 40 },
];

export const DEFAULT_INPUT: PlanInput = {
  frontage: 30,
  depth: 40,
  facing: "N",
  bhk: 2,
  upper: 0,
  mode: "separate",
  stilt: false,
  parking: "bike",
  septic: true,
  borewell: true,
  terraceStair: false,
};
