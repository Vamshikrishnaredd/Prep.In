// Shared types for the Vastu plan engine. Lengths are in feet. North is up: x runs west to east, y runs north to south.

export type Facing = "N" | "E" | "S" | "W";
export type Side = Facing;
export type Zone = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW" | "C";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type RoomType =
  | "living"
  | "dining"
  | "kitchen"
  | "master"
  | "bed"
  | "toilet"
  | "pooja"
  | "stair"
  | "store"
  | "utility"
  | "wash"
  | "foyer"
  | "passage"
  | "study"
  | "lounge"
  | "dress"
  | "terrace"
  | "parking";

/** Room types that are part of the open hall: no wall is drawn between two of them in the same group. */
export const OPEN_TYPES: RoomType[] = ["living", "dining", "foyer", "passage", "lounge"];

export interface Room extends Rect {
  id: string;
  type: RoomType;
  name: string;
  /** Rooms in one group form a single open space. */
  group?: string;
  /** Which ninth of the house the room's centre falls in. */
  zone: Zone;
  /** Inside (wall to wall) size. */
  clearW: number;
  clearH: number;
  /** For a toilet or dressing area: the bedroom it belongs to. */
  of?: string;
  /** A corner of this room that is walled off as another room (the pooja cell in the living room). */
  notch?: Rect;
}

export type DoorKind = "main" | "door" | "opening";

export interface Door {
  /** Wall line the door sits on. Vertical walls have fixed x, horizontal walls fixed y. */
  vertical: boolean;
  /** Position of the wall line (x for vertical, y for horizontal). */
  at: number;
  /** Start and end of the opening along the wall. */
  from: number;
  to: number;
  kind: DoorKind;
  /** Rooms on each side; "out" for the open air. */
  a: string;
  b: string;
  /** The leaf swings into this room. */
  into: string;
  /** Hinge at the `from` end when true, else at the `to` end. */
  hingeAtFrom: boolean;
}

export interface WindowOpening {
  vertical: boolean;
  at: number;
  from: number;
  to: number;
  side: Side;
  room: string;
  /** A small high-level opening (toilets, stores). */
  ventilator?: boolean;
}

export type FixtureType =
  | "bed"
  | "wardrobe"
  | "counter"
  | "stove"
  | "sink"
  | "fridge"
  | "wc"
  | "basin"
  | "shower"
  | "altar"
  | "sofa"
  | "tv"
  | "table"
  | "steps"
  | "landing"
  | "washer"
  | "desk"
  | "car";

export interface Fixture extends Rect {
  type: FixtureType;
  room: string;
  /** Direction the user faces (cook, worshipper, person on the WC), or the direction a bed's head points. */
  faces?: Side;
  /** For stair treads: the direction of climb. */
  climbs?: Side;
  label?: string;
}

export type SiteItemType =
  | "gate"
  | "wicket"
  | "sump"
  | "borewell"
  | "septic"
  | "parking"
  | "bike"
  | "sitout"
  | "stair"
  | "balcony"
  | "tank"
  | "headroom"
  | "tulsi"
  | "column";

/** One piece of an outside staircase: a flight (with the direction it climbs) or a landing. */
export interface StairPart extends Rect {
  kind: "flight" | "landing";
  climbs?: Side;
  /** 1 for the flight that starts at the ground, 2 for the one that arrives. */
  order?: number;
}

export interface SiteItem extends Rect {
  type: SiteItemType;
  label: string;
  /** Which ninth the item's centre falls in: of the plot for things on the ground, of the house for things on the roof. */
  zone: Zone;
  note?: string;
  /** For stairs: direction of the first flight's climb. */
  climbs?: Side;
  /** For gates: the side of the plot the gate is on. */
  side?: Side;
  /** For an outside staircase: its flights and landings. */
  parts?: StairPart[];
  /** For a sump or tank: what it holds, in litres. */
  litres?: number;
}

export type FloorKind = "home" | "duplex-ground" | "duplex-upper" | "stilt" | "terrace";

export interface Floor {
  /** 0 = ground. The terrace is the last entry. */
  level: number;
  label: string;
  kind: FloorKind;
  rooms: Room[];
  doors: Door[];
  windows: WindowOpening[];
  fixtures: Fixture[];
  /** Things drawn with this floor but outside the rooms: balconies, stairs, tank. Plot coordinates. */
  items: SiteItem[];
  /** The main entrance of this floor, if it has one. */
  entry?: EntryInfo;
}

export interface EntryInfo {
  side: Side;
  /** Door opening measured along the wall from the wall's start (west end for N/S walls, north end for E/W walls). */
  from: number;
  to: number;
  wallLength: number;
  /** Pada numbers (1 to 8, counted the classical way) the opening touches, with the share of the opening in each. */
  padas: { n: number; share: number }[];
  /** True when the centre of the door is in the exalted (uccha) half of the wall. */
  uccha: boolean;
}

/* ------------------------------------------------------------------ the plan maker */

export type Mode = "separate" | "duplex";
export type Parking = "none" | "bike" | "car";

export interface PlanInput {
  /** Width of the plot along the road, and its depth away from the road, in feet. */
  frontage: number;
  depth: number;
  /** The side the road is on. */
  facing: Facing;
  /** Bedrooms in each home. */
  bhk: 1 | 2 | 3;
  /** Floors above the ground level: 0 = ground only, 1 = G+1, up to 3. */
  upper: 0 | 1 | 2 | 3;
  /** A home on every floor reached by an outside staircase, or one home on two floors with the staircase inside. */
  mode: Mode;
  /** Ground level left open for parking, homes above. */
  stilt: boolean;
  parking: Parking;
  /** A septic tank on the plot (false: the house drains to a sewer). */
  septic: boolean;
  borewell: boolean;
  /** Ground floor only: also draw an outside staircase to the terrace. */
  terraceStair?: boolean;
  /** Bedrooms of the home on each floor, ground floor first. Floors left out use `bhk`. */
  floorBhk?: number[];
  /** The car stands inside the ground floor of the building, in a covered bay, with the staircase behind it. */
  carInside?: boolean;
  /** Clear width asked for that bay, in feet. */
  bayWidth?: number;
  /** Open space kept on each side, in feet. Sides left out use the defaults. */
  setbacks?: Partial<Record<Side, number>>;
}

export type CheckLevel = "ok" | "warn" | "bad" | "info";

export interface Check {
  id: string;
  group: "Plot" | "Entrance" | "Rooms" | "Centre" | "Stairs and floors" | "Water" | "Inside the rooms" | "Sizes and law";
  level: CheckLevel;
  title: string;
  detail: string;
  /** Where the rule comes from. */
  basis?: string;
  /** What the old texts say on the same point, where they were read. */
  old?: string;
}

export interface Plan {
  ok: boolean;
  /** Why nothing could be drawn, when ok is false. */
  reason?: string;
  input: PlanInput;
  /** The plot: x from 0 (west) to its width, y from 0 (north) to its depth. */
  plot: Rect;
  house: Rect;
  setbacks: Record<Side, number>;
  /** What was drawn, which can differ from what was asked for. */
  bhk: number;
  mode: Mode;
  stilt: boolean;
  parking: Parking;
  template: string;
  /** Homes in the building. */
  homes: number;
  /** Bedrooms of the home on each floor that has one, lowest first. */
  floorBhk: number[];
  /** The car bay inside the ground floor, when there is one: clear size, and the clear width that was asked for. */
  bay?: { width: number; depth: number; asked: number; zone: Zone };
  /** The second gate, in front of that bay. */
  carGate?: EntryInfo;
  /**
   * How the open spaces were chosen: with the Vastu margins (more on the north and east), with only one of the two
   * ("north": more on the north than the south; "east": more on the east than the west), the bare legal sizes, or as typed in.
   */
  setbackMode: "vastu" | "north" | "east" | "legal" | "given";
  /** True when no plan kept the kitchen and stores wholly out of the central ninth and that rule had to be relaxed. */
  relaxed: boolean;
  /** The outside staircase, when there is one. */
  outsideStair: boolean;
  /** The pooja is a shelf in the hall, not a room. */
  poojaShelf: boolean;
  floors: Floor[];
  /** Things on the ground outside the house: gates, sump, septic tank, parking, outside stairs. */
  site: SiteItem[];
  gate?: EntryInfo;
  /** What had to change from the request, in plain words. */
  notes: string[];
  checks: Check[];
}
