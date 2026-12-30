// The sample house that every lesson of the `house-construction` track builds.
// It is one output of the plan maker (SAMPLE_INPUT), written out here as plain data so lessons stay light.
// scripts/check-build.cjs compares this file with makePlan(SAMPLE_INPUT) and fails if they drift apart.
//
// Coordinates are in feet. House coordinates: the origin is the north-west OUTER corner of the house,
// x runs east, y runs south. Plot coordinates: the origin is the north-west corner of the plot.
// The structure below (columns, beams, footings, levels) is an ILLUSTRATION made for these lessons.
// A structural engineer designs the real one from the soil and the loads.

import type { PlanInput, Zone } from "../vastu/types";

export const SAMPLE_INPUT: PlanInput = {
  frontage: 30,
  depth: 60,
  facing: "N",
  bhk: 2,
  upper: 1,
  mode: "separate",
  stilt: false,
  parking: "car",
  septic: true,
  borewell: true,
  setbacks: { N: 19, E: 3.75, S: 3.75, W: 3.25 },
};

export const PLOT = { w: 30, d: 60, sqYd: 200, facing: "N" as const, road: "north" };
/** The house on the plot, outer face to outer face. */
export const HOUSE = { x: 3.25, y: 19, w: 23, d: 37.25 };
export const OPEN_SPACE = { N: 19, E: 3.75, S: 3.75, W: 3.25 };
export const AREA_PER_FLOOR_SQFT = 857;
/** Outer walls 9 in, inner walls 4½ in. */
export const WALL_OUT = 0.75;
export const WALL_IN = 0.375;

export const toPlot = (x: number, y: number): [number, number] => [x + HOUSE.x, y + HOUSE.y];
export const toHouse = (x: number, y: number): [number, number] => [x - HOUSE.x, y - HOUSE.y];

export interface SampleRoom {
  id: string;
  name: string;
  zone: Zone;
  x: number;
  y: number;
  w: number;
  d: number;
  /** Part of the open hall: no wall between it and the other open rooms. */
  open?: boolean;
  wet?: boolean;
}

/** The rooms of one floor (both floors are the same). Sizes run to the outer face of outer walls and the middle of inner walls. */
export const ROOMS: SampleRoom[] = [
  { id: "nw", name: "Bedroom 2", zone: "NW", x: 0, y: 0, w: 10.5, d: 12.25 },
  { id: "tc", name: "Common toilet", zone: "W", x: 0, y: 12.25, w: 6.75, d: 6.25, wet: true },
  { id: "ta", name: "Attached toilet", zone: "W", x: 0, y: 18.5, w: 6.75, d: 6.5, wet: true },
  { id: "lobby", name: "Lobby", zone: "C", x: 6.75, y: 12.25, w: 3.75, d: 12.75, open: true },
  { id: "master", name: "Master bedroom", zone: "SW", x: 0, y: 25, w: 10.5, d: 12.25 },
  { id: "living", name: "Living room", zone: "NE", x: 10.5, y: 0, w: 12.5, d: 16.5, open: true },
  { id: "dining", name: "Dining", zone: "E", x: 10.5, y: 16.5, w: 12.5, d: 10.5, open: true },
  { id: "store", name: "Store", zone: "S", x: 10.5, y: 27, w: 4.5, d: 10.25 },
  { id: "kitchen", name: "Kitchen", zone: "SE", x: 15, y: 27, w: 8, d: 10.25, wet: true },
  { id: "pooja", name: "Pooja", zone: "NE", x: 18.5, y: 0, w: 4.5, d: 4.5 },
];

/**
 * The clear size of a room inside its walls, in feet, as the plan maker measures it:
 * an outer wall takes its full 9 in from the room, an inner wall half of its 4½ in.
 * The living room's area leaves out the pooja cell cut from its corner.
 */
export function clearSize(r: SampleRoom): { w: number; d: number; sqFt: number } {
  const edge = (outer: boolean) => (outer ? WALL_OUT : WALL_IN / 2);
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const w = r.w - edge(near(r.x, 0)) - edge(near(r.x + r.w, HOUSE.w));
  const d = r.d - edge(near(r.y, 0)) - edge(near(r.y + r.d, HOUSE.d));
  const pooja = r.id === "living" ? ROOMS.find((q) => q.id === "pooja") : undefined;
  return { w, d, sqFt: w * d - (pooja ? pooja.w * pooja.d : 0) };
}

export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Inner walls, by their middle lines. The hall (living, dining, lobby) has no walls inside it. */
export const INNER_WALLS: Seg[] = [
  { x1: 10.5, y1: 0, x2: 10.5, y2: 12.25 },
  { x1: 0, y1: 12.25, x2: 10.5, y2: 12.25 },
  { x1: 6.75, y1: 12.25, x2: 6.75, y2: 25 },
  { x1: 0, y1: 18.5, x2: 6.75, y2: 18.5 },
  { x1: 0, y1: 25, x2: 10.5, y2: 25 },
  { x1: 10.5, y1: 25, x2: 10.5, y2: 37.25 },
  { x1: 10.5, y1: 27, x2: 23, y2: 27 },
  { x1: 15, y1: 27, x2: 15, y2: 37.25 },
  { x1: 18.5, y1: 0, x2: 18.5, y2: 4.5 },
  { x1: 18.5, y1: 4.5, x2: 23, y2: 4.5 },
];

export interface SampleDoor {
  id: string;
  /** True for a door in a wall that runs north–south (fixed x). */
  vertical: boolean;
  at: number;
  from: number;
  to: number;
  kind: "main" | "door" | "opening";
}

export const DOORS: SampleDoor[] = [
  { id: "main", vertical: false, at: 0, from: 10.74, to: 14.24, kind: "main" },
  { id: "nw-lobby", vertical: false, at: 12.25, from: 7.04, to: 10.04, kind: "door" },
  { id: "tc-lobby", vertical: true, at: 6.75, from: 12.54, to: 15.04, kind: "door" },
  { id: "ta-master", vertical: false, at: 25, from: 3.96, to: 6.46, kind: "door" },
  { id: "master-lobby", vertical: false, at: 25, from: 7.04, to: 10.04, kind: "door" },
  { id: "kitchen-dining", vertical: false, at: 27, from: 15.29, to: 18.29, kind: "door" },
  { id: "store-dining", vertical: false, at: 27, from: 10.79, to: 13.29, kind: "opening" },
  { id: "pooja-living", vertical: true, at: 18.5, from: 0.9, to: 3.4, kind: "opening" },
];

/** The main door: 3 ft 6 in wide, on the north wall, in the fourth and fifth padas, in the exalted half. */
export const MAIN_DOOR = { from: 10.74, to: 14.24, width: 3.5, padas: "4 and 5", wall: "north" };
/** Doors of one home: the main door and five inner doors (two more are plain openings without a shutter). */
export const DOOR_COUNT = { main: 1, inner: 5, openings: 2 };
/** Windows of one home, and small high ventilators (toilets, store, pooja). */
export const WINDOW_COUNT = { windows: 6, ventilators: 4 };

export interface SiteThing {
  key: string;
  name: string;
  zone: Zone;
  /** Plot coordinates. */
  x: number;
  y: number;
  w: number;
  d: number;
  note?: string;
}

/** Things on the plot outside the house, in plot coordinates. */
export const SITE: SiteThing[] = [
  { key: "gate", name: "Gate", zone: "N", x: 9.975, y: 0, w: 12, d: 0.5, note: "12 ft wide, on the road" },
  { key: "parking", name: "Car", zone: "N", x: 12.975, y: 0.5, w: 9, d: 15.5 },
  { key: "sump", name: "Sump", zone: "NE", x: 22.5, y: 1, w: 3.5, d: 7, note: "2,430 litres, underground" },
  { key: "borewell", name: "Borewell", zone: "NE", x: 28, y: 1, w: 1, d: 1 },
  { key: "septic", name: "Septic tank", zone: "NW", x: 3.75, y: 1, w: 3.75, d: 7.5, note: "for 8 users, 15 ft from the water" },
  { key: "stair", name: "Staircase", zone: "NW", x: 0.25, y: 12.25, w: 12.25, d: 6.75, note: "outside, in the front open space" },
  { key: "tulsi", name: "Tulsi", zone: "NE", x: 25.25, y: 16.5, w: 2, d: 2 },
];

/** The overhead tank stands on the roof, over the south-west (plot coordinates). */
export const TANK = { x: 4.25, y: 51.25, w: 5, d: 4, zone: "SW" as Zone, litres: 1500 };
export const SUMP_LITRES = 2430;
/** Two homes of four people. */
export const USERS = 8;

/* ------------------------------------------------------------------ illustrative structure */

export const STRUCT_NOTE =
  "The columns, beams, footings and levels of the sample house are an illustration made for these lessons. A structural engineer designs the real ones from the soil test and the loads.";

/** Column lines, by the middle of the columns. The B line is set 3 in west of the wall line so the column clears the main door frame. */
export const LINE_X: Record<"A" | "B" | "C", number> = { A: 0.375, B: 10.25, C: 22.625 };
/** Cross lines. Lines 2 and 3 serve the A and B columns; 2e and 3e serve the east (C) columns. */
export const LINE_Y: Record<"1" | "2" | "3" | "4" | "2e" | "3e", number> = { "1": 0.375, "2": 12.25, "3": 25, "4": 36.875, "2e": 16.5, "3e": 27 };

export interface SampleColumn {
  id: string;
  line: "A" | "B" | "C";
  x: number;
  y: number;
}

/**
 * B2 and B3 stand beside Brahma's place. Each is set this far (feet) off its wall line, away from the centre, so that
 * its whole body stands clear of the middle ninth. On the wall line itself its face would reach 4 in into it.
 */
export const B_SETBACK = 0.5;

/** Twelve columns: an even number, no part of any of them inside Brahma's place, none over a vital point. */
export const COLUMNS: SampleColumn[] = [
  { id: "A1", line: "A", x: LINE_X.A, y: LINE_Y["1"] },
  { id: "A2", line: "A", x: LINE_X.A, y: LINE_Y["2"] },
  { id: "A3", line: "A", x: LINE_X.A, y: LINE_Y["3"] },
  { id: "A4", line: "A", x: LINE_X.A, y: LINE_Y["4"] },
  { id: "B1", line: "B", x: LINE_X.B, y: LINE_Y["1"] },
  { id: "B2", line: "B", x: LINE_X.B, y: LINE_Y["2"] - B_SETBACK },
  { id: "B3", line: "B", x: LINE_X.B, y: LINE_Y["3"] + B_SETBACK },
  { id: "B4", line: "B", x: LINE_X.B, y: LINE_Y["4"] },
  { id: "C1", line: "C", x: LINE_X.C, y: LINE_Y["1"] },
  { id: "C2", line: "C", x: LINE_X.C, y: LINE_Y["2e"] },
  { id: "C3", line: "C", x: LINE_X.C, y: LINE_Y["3e"] },
  { id: "C4", line: "C", x: LINE_X.C, y: LINE_Y["4"] },
];

/** A careless grid for comparison: 3 × 5 = 15 columns, evenly spaced, with one on the exact centre of the house. */
export const CARELESS_COLUMNS: SampleColumn[] = (["A", "B", "C"] as const).flatMap((line, i) =>
  [0.375, 9.5, 18.625, 27.75, 36.875].map((y, j) => ({ id: `${line}${j + 1}`, line, x: [0.375, 11.5, 22.625][i], y })),
);

/**
 * Beams of one floor, by their middle lines, each 9 in wide. The last two frame into the B-line beam, not into a column.
 * Beams 2 and 3 sit over 4½ in walls, so they are wider than the wall. Each is cast flush with the bedroom face of
 * its wall and projects on the other side, so that no beam edge hangs over the head of a bed.
 */
export const BEAMS: (Seg & { id: string; secondary?: boolean })[] = [
  { id: "A", x1: LINE_X.A, y1: LINE_Y["1"], x2: LINE_X.A, y2: LINE_Y["4"] },
  { id: "B", x1: LINE_X.B, y1: LINE_Y["1"], x2: LINE_X.B, y2: LINE_Y["4"] },
  { id: "C", x1: LINE_X.C, y1: LINE_Y["1"], x2: LINE_X.C, y2: LINE_Y["4"] },
  { id: "1", x1: LINE_X.A, y1: LINE_Y["1"], x2: LINE_X.C, y2: LINE_Y["1"] },
  { id: "4", x1: LINE_X.A, y1: LINE_Y["4"], x2: LINE_X.C, y2: LINE_Y["4"] },
  { id: "2", x1: LINE_X.A, y1: LINE_Y["2"] + 0.1875, x2: LINE_X.B, y2: LINE_Y["2"] + 0.1875 },
  { id: "3", x1: LINE_X.A, y1: LINE_Y["3"] - 0.1875, x2: LINE_X.B, y2: LINE_Y["3"] - 0.1875 },
  { id: "2e", x1: LINE_X.B, y1: LINE_Y["2e"], x2: LINE_X.C, y2: LINE_Y["2e"], secondary: true },
  { id: "3e", x1: LINE_X.B, y1: LINE_Y["3e"], x2: LINE_X.C, y2: LINE_Y["3e"], secondary: true },
];

/** Half the width of a beam on plan, feet: beams are 9 in wide. */
export const BEAM_HALF = 0.375;

/** The body of a beam on plan. House coordinates. */
export function beamBody(b: Seg): { x: number; y: number; w: number; d: number } {
  const x = Math.min(b.x1, b.x2);
  const y = Math.min(b.y1, b.y2);
  return b.x1 === b.x2
    ? { x: x - BEAM_HALF, y, w: 2 * BEAM_HALF, d: Math.abs(b.y2 - b.y1) }
    : { x, y: y - BEAM_HALF, w: Math.abs(b.x2 - b.x1), d: 2 * BEAM_HALF };
}

/** The beams whose body passes over a point (house coordinates). */
export function beamsOver(x: number, y: number): string[] {
  return BEAMS.filter((b) => {
    const r = beamBody(b);
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.d;
  }).map((b) => b.id);
}

/** Sizes chosen for the illustration. Every one of them is the engineer's to decide. */
export const STRUCT = {
  /** Column 9 × 12 in (230 × 300 mm). */
  columnIn: [9, 12] as [number, number],
  /** Square footing pad under each column, side in feet. One guide's thumb range for a two-storey house is 4 to 5 ft. */
  footingFt: 4,
  footingThickFt: 1,
  /** Lean concrete bed under the footing, inches. Guides give 3 to 6 in. */
  pccIn: 4,
  /** Depth of the pits below the ground, feet. Guides give 4 to 6 ft on firm soil; the standard's least is 50 cm. */
  pitDepthFt: 5,
  /** Plinth beam 9 × 12 in. */
  plinthBeamIn: [9, 12] as [number, number],
  /** Roof and floor slabs 5 in (127 mm; a drawing would say 125 mm). One guide gives 125 to 150 mm. */
  slabIn: 5,
  /** Beam depth below the top of the slab, inches. */
  beamIn: 15,
};

/** Heights in feet above the ground outside the house. */
export const LEVELS = {
  pitBottom: -5,
  footingTop: -5 + 4 / 12 + 1,
  ground: 0,
  /** Plinth: the floor of the house, 1 ft 6 in above the ground: three steps of 6 in. */
  floor: 1.5,
  sill: 1.5 + 3,
  lintel: 1.5 + 7,
  /** Floor to floor 10 ft 6 in: 21 steps of 6 in. */
  firstFloor: 12,
  firstSill: 15,
  firstLintel: 19,
  roof: 22.5,
  /** Parapet 3 ft 6 in (1.07 m): within the 1.0 to 1.2 m that one guide quotes from the National Building Code (TERRACE.parapet). */
  parapetTop: 22.5 + 3.5,
  tankBase: 22.5 + 1.5,
};
export const FLOOR_TO_FLOOR = 10.5;
export const PLINTH_STEPS = 3;
export const STAIR = { risers: 21, riserIn: 6, treadIn: 10, flights: [11, 10] as [number, number], widthFt: 3.375 };
/** The same staircase climbs a second time, from the first floor to the terrace: the roof is one more floor height up, so 21 more steps. */
export const STAIR_RUNS = 2;
/** The stair-head room covers the top of the staircase where it opens on to the terrace. It stands over the staircase, in the north-west of the front (plot coordinates), as the plan maker places it. */
export const STAIR_HEAD = { x: 0.25, y: 12.25, w: 12.25, d: 6.75, zone: "NW" as Zone };
/** An assumption for the pressure sums only: a shower head 6 ft 6 in above its floor. */
export const SHOWER_HEAD_FT = 6.5;

/** The outside staircase in plot coordinates: up towards the west beside the house, a landing, then back towards the east. A clockwise climb. */
export const STAIR_PARTS: { kind: "flight" | "landing"; order?: number; climbs?: "W" | "E"; x: number; y: number; w: number; d: number }[] = [
  { kind: "flight", order: 1, climbs: "W", x: 4.167, y: 15.625, w: 8.333, d: 3.375 },
  { kind: "landing", x: 0.25, y: 12.25, w: 3.917, d: 6.75 },
  { kind: "flight", order: 2, climbs: "E", x: 4.167, y: 12.25, w: 8.333, d: 3.375 },
];

/** Furniture the plan maker places, in house coordinates: used to check that nothing stands under a beam. */
export const FURNITURE: { room: string; type: "bed" | "sofa" | "table" | "stove"; name: string; x: number; y: number; w: number; d: number }[] = [
  { room: "nw", type: "bed", name: "Bed, bedroom 2", x: 0.75, y: 5.56, w: 4, d: 6.5 },
  { room: "master", type: "bed", name: "Bed, master bedroom", x: 0.75, y: 30, w: 5, d: 6.5 },
  { room: "living", type: "sofa", name: "Sofa", x: 10.69, y: 5.03, w: 2.75, d: 7 },
  { room: "dining", type: "table", name: "Dining table", x: 14.97, y: 20.13, w: 5, d: 3.25 },
  { room: "kitchen", type: "stove", name: "Stove", x: 20.25, y: 34.25, w: 2, d: 2 },
];

/** Middle-line size of the column grid, the rectangle that is pegged out on the ground. */
export const GRID_SIZE = { w: LINE_X.C - LINE_X.A, d: LINE_Y["4"] - LINE_Y["1"] };

/* ------------------------------------------------------------------ the grid of 81 squares over the house */

/** One square (pada) of the 9 × 9 grid laid over the house. */
export const PADA = { w: HOUSE.w / 9, d: HOUSE.d / 9 };

/** Brahma's place: the middle nine squares, a third of the breadth by a third of the length. House coordinates. */
export const BRAHMA = { x: HOUSE.w / 3, y: HOUSE.d / 3, w: HOUSE.w / 3, d: HOUSE.d / 3 };

/**
 * The beams that lie over Brahma's place, with how much of each lies inside it (feet).
 * `across` is true when the beam runs right through it, false when it only runs along its edge.
 */
export function beamsInBrahma(): { id: string; w: number; d: number; across: boolean }[] {
  const out: { id: string; w: number; d: number; across: boolean }[] = [];
  for (const b of BEAMS) {
    const r = beamBody(b);
    const w = Math.min(r.x + r.w, BRAHMA.x + BRAHMA.w) - Math.max(r.x, BRAHMA.x);
    const d = Math.min(r.y + r.d, BRAHMA.y + BRAHMA.d) - Math.max(r.y, BRAHMA.y);
    if (w <= 1e-6 || d <= 1e-6) continue;
    const vertical = b.x1 === b.x2;
    // "across": the whole width of the beam is inside, so it does not merely overlap the edge.
    out.push({ id: b.id, w, d, across: vertical ? w >= 2 * BEAM_HALF - 1e-6 : d >= 2 * BEAM_HALF - 1e-6 });
  }
  return out;
}

/** The body of a column on plan: 9 in east to west and 12 in north to south, about its middle. House coordinates. */
export function columnBody(c: { x: number; y: number }): { x: number; y: number; w: number; d: number } {
  const w = STRUCT.columnIn[0] / 12;
  const d = STRUCT.columnIn[1] / 12;
  return { x: c.x - w / 2, y: c.y - d / 2, w, d };
}

/**
 * How far (feet) a column's body stands clear of Brahma's place. Negative when the body reaches inside:
 * the number is then how deep it reaches.
 */
export function brahmaClearance(c: { x: number; y: number }): number {
  const b = columnBody(c);
  const dx = Math.max(BRAHMA.x - (b.x + b.w), b.x - (BRAHMA.x + BRAHMA.w));
  const dy = Math.max(BRAHMA.y - (b.y + b.d), b.y - (BRAHMA.y + BRAHMA.d));
  if (dx > 0 || dy > 0) return Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  return Math.max(dx, dy);
}

/** Does any part of a column's body lie inside Brahma's place? Touching its edge does not count. */
export function bodyInBrahma(c: { x: number; y: number }): boolean {
  return brahmaClearance(c) < -1e-6;
}

/** Is a point (house coordinates) inside Brahma's place? */
export function inBrahma(x: number, y: number): boolean {
  return x > BRAHMA.x && x < BRAHMA.x + BRAHMA.w && y > BRAHMA.y && y < BRAHMA.y + BRAHMA.d;
}

/**
 * The six lines the Brihat Samhita names (Roga to Vayu, Pitri to Agni, Vitatha to Shosha, Mukhya to Bhrisha,
 * Jayanta to Bhringa, Aditi to Sugriva), each taken from the middle of one deity's square to the middle of the other's.
 * In square units (0 to 9, x east, y south) three of them are y = x + k and three are x + y = s.
 */
export const VAMSHA_LINES: { name: string; from: [number, number]; to: [number, number] }[] = [
  { name: "Roga to Vayu", from: [0.5, 0.5], to: [8.5, 8.5] },
  { name: "Mukhya to Bhrisha", from: [2.5, 0.5], to: [8.5, 6.5] },
  { name: "Shosha to Vitatha", from: [0.5, 2.5], to: [6.5, 8.5] },
  { name: "Agni to Pitri", from: [8.5, 0.5], to: [0.5, 8.5] },
  { name: "Aditi to Sugriva", from: [6.5, 0.5], to: [0.5, 6.5] },
  { name: "Jayanta to Bhringa", from: [8.5, 2.5], to: [2.5, 8.5] },
];

/** The nine most vital points (atimarma): where those six lines meet. Returned in feet, house coordinates. */
export function atimarmas(): { x: number; y: number; px: number; py: number }[] {
  const out: { x: number; y: number; px: number; py: number }[] = [];
  for (const k of [-2, 0, 2]) {
    for (const s of [7, 9, 11]) {
      const px = (s - k) / 2;
      const py = (s + k) / 2;
      out.push({ px, py, x: px * PADA.w, y: py * PADA.d });
    }
  }
  return out;
}

/** A marma is one eighth of a square in size (Brihat Samhita 53.57–66). Half of that, each way, in square units. */
export const MARMA_HALF = 1 / 16;

/**
 * Does a column centre (house coordinates) sit on a vital point as the Brihat Samhita gives them:
 * a meeting point of the six lines, or the exact middle of a square?
 */
export function onMarma(x: number, y: number): "atimarma" | "middle" | null {
  const px = x / PADA.w;
  const py = y / PADA.d;
  if (atimarmas().some((m) => Math.abs(m.px - px) <= MARMA_HALF && Math.abs(m.py - py) <= MARMA_HALF)) return "atimarma";
  const fx = px - Math.floor(px);
  const fy = py - Math.floor(py);
  if (Math.abs(fx - 0.5) <= MARMA_HALF && Math.abs(fy - 0.5) <= MARMA_HALF) return "middle";
  return null;
}

/**
 * Does a column's body cover a vital point? Stricter than `onMarma`: the point, one eighth of a square in size,
 * must lie wholly outside the body of the column.
 */
export function bodyOnMarma(c: { x: number; y: number }): "atimarma" | "middle" | null {
  const b = columnBody(c);
  const hx = b.w / 2 / PADA.w + MARMA_HALF;
  const hy = b.d / 2 / PADA.d + MARMA_HALF;
  const px = c.x / PADA.w;
  const py = c.y / PADA.d;
  if (atimarmas().some((m) => Math.abs(m.px - px) < hx && Math.abs(m.py - py) < hy)) return "atimarma";
  if (Math.abs(Math.floor(px) + 0.5 - px) < hx && Math.abs(Math.floor(py) + 0.5 - py) < hy) return "middle";
  return null;
}

export interface ColumnVerdict {
  count: number;
  even: boolean;
  inBrahma: string[];
  onMarma: string[];
  ok: boolean;
}

/**
 * The three Vastu checks on a set of columns: even in number, none in Brahma's place, none on a vital point.
 * The last two test the whole body of each column, not only its middle.
 */
export function columnVerdict(cols: SampleColumn[]): ColumnVerdict {
  const brahma = cols.filter((c) => bodyInBrahma(c)).map((c) => c.id);
  const marma = cols.filter((c) => bodyOnMarma(c) !== null).map((c) => c.id);
  const even = cols.length % 2 === 0;
  return { count: cols.length, even, inBrahma: brahma, onMarma: marma, ok: even && brahma.length === 0 && marma.length === 0 };
}

/* ------------------------------------------------------------------ quantities of the sample house (arithmetic) */

const CFT_PER_M3 = 35.3147;

/** Soil dug for the twelve pits, in cubic feet and cubic metres. */
export function pitVolume(n = COLUMNS.length, side = STRUCT.footingFt, depth = STRUCT.pitDepthFt) {
  const cft = n * side * side * depth;
  return { cft, m3: cft / CFT_PER_M3 };
}

/** Concrete in the footing pads, and in the lean bed under them. */
export function footingConcrete(n = COLUMNS.length, side = STRUCT.footingFt) {
  const pad = n * side * side * STRUCT.footingThickFt;
  const bed = n * side * side * (STRUCT.pccIn / 12);
  return { padCft: pad, padM3: pad / CFT_PER_M3, bedCft: bed, bedM3: bed / CFT_PER_M3 };
}

/** Concrete in one floor slab (the slab alone, without beams), for a thickness in inches. */
export function slabConcrete(thicknessIn = STRUCT.slabIn, areaSqFt = HOUSE.w * HOUSE.d) {
  const cft = areaSqFt * (thicknessIn / 12);
  return { cft, m3: cft / CFT_PER_M3 };
}

/** Length of the outer walls of one floor, feet. */
export const OUTER_WALL_FT = 2 * (HOUSE.w + HOUSE.d);
/** Length of the inner walls of one floor, feet. */
export const INNER_WALL_FT = INNER_WALLS.reduce((s, w) => s + Math.hypot(w.x2 - w.x1, w.y2 - w.y1), 0);
