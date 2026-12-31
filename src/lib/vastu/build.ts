// The plan maker: from a plot and a wish list to a full plan, floor by floor.
//
// Order of work:
//   1. make the request consistent (a duplex is one home on two floors, a stilt needs a home above it);
//   2. try the request, then smaller versions of it, each first with the Vastu open spaces (more on the north and east)
//      and the central ninth kept clear, and only then with those two rules relaxed in turn;
//   3. set the house in the south-west of what is left, lay out the rooms, doors, windows and furniture;
//   4. place what stands outside: gate, staircase, parking, sump, borewell, septic tank, tulsi;
//   5. stack the floors, add the terrace, and run every rule over the result (check.ts).

import { BAY_ASK, BAY_CAP, bayPlan, bayRefusal, type BayFit } from "./bay";
import { runChecks } from "./check";
import { buildStorey, FLIGHT_TREADS, inset, TREAD, type Storey } from "./floor";
import { CAR_BAY, CAR_FRONT, CAR_GATE, CAR_WALK, CENTRE_AVOID, CENTRE_NEVER, CENTRE_SLIVER, centreShares, distance, KIND, LITRES_PER_PERSON, near, overlap, PEOPLE_PER_HOME, r3, SUMP_DAYS, WALK_GATE } from "./geom";
import { floorG } from "./layout";
import { DOOR_CENTRE, FIT_RANK, ftIn, LITRES_PER_CUFT, readDoor, ROOM_RULE, SITE_RULE, SQFT_PER_SQM, zoneOfRect } from "./rules";
import { BLOCK_D, BLOCK_L, candidates, type Template, type TplOpts } from "./templates";
import type { Door, EntryInfo, Facing, Floor, Parking, Plan, PlanInput, Rect, Room, Side, SiteItem, SiteItemType, StairPart, Zone } from "./types";

const SUMP_DEPTH = 5;
/** Septic tank footprints (outer), from the sizes in IS 2470 for 5 and 10 users. */
export const SEPTIC_SMALL: [number, number] = [5.75, 3.25];
export const SEPTIC_LARGE: [number, number] = [7.5, 3.75];

const SIDES: Side[] = ["N", "E", "S", "W"];
const FLOOR_NAMES = ["Ground floor", "First floor", "Second floor", "Third floor", "Fourth floor", "Fifth floor"];

/** House sizes to try under the largest one, nearest first. */
const SHRINK: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let a = 0; a <= 3; a += 0.5) for (let b = 0; b <= 3; b += 0.5) out.push([a, b]);
  return out.sort((p, q) => p[0] + p[1] - (q[0] + q[1]) || p[0] - q[0]);
})();

interface Ctx {
  input: PlanInput;
  ew: number;
  ns: number;
  plot: Rect;
  facing: Facing;
  horizontal: boolean;
  base: Record<Side, number>;
  given?: Partial<Record<Side, number>>;
}

interface Shape {
  bhk: number;
  duplex: boolean;
  upper: number;
  stilt: boolean;
  parking: Parking;
  /** A staircase outside the house, in the front yard. */
  outside: boolean;
  /** Bedrooms of each home, lowest home first. */
  floors: number[];
  /** The car stands in a covered bay inside the ground floor, with the staircase behind it. */
  inside?: boolean;
}

interface Trial {
  strict: boolean;
  /**
   * How the open spaces are set: "vastu" keeps the north more open than the south and the east more open than the west,
   * "north" and "east" keep one of the two when the plot is too small for both, "legal" keeps neither.
   */
  mode: Plan["setbackMode"];
}

interface SitePlan {
  items: SiteItem[];
  gate: EntryInfo;
  carGate?: EntryInfo;
  stair?: SiteItem;
  landing?: SiteItem;
  columns: SiteItem[];
  notes: string[];
}

interface Draft {
  shape: Shape;
  trial: Trial;
  house: Rect;
  tpl: Template;
  storey: Storey;
  upperTpl?: Template;
  upperStorey?: Storey;
  /** One storey for each home, lowest first, when the homes are not all the same. */
  storeys?: Storey[];
  /** The car bay plan, when the car stands inside. */
  fit?: BayFit;
  site: SitePlan;
  frontRaised?: [number, number];
}

const homesOf = (s: Shape) => (s.duplex ? 1 : s.upper + (s.stilt ? 0 : 1));

function normalise(raw: PlanInput): PlanInput {
  const half = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round((Number.isFinite(v) ? v : lo) * 2) / 2));
  const setbacks: Partial<Record<Side, number>> = {};
  for (const side of SIDES) {
    const v = raw.setbacks?.[side];
    if (typeof v === "number" && Number.isFinite(v)) setbacks[side] = Math.min(40, Math.max(0, Math.round(v * 4) / 4));
  }
  const facing: Facing = SIDES.includes(raw.facing) ? raw.facing : "N";
  const parking: Parking = raw.parking === "car" || raw.parking === "bike" ? raw.parking : "none";
  return {
    frontage: half(raw.frontage, 15, 120),
    depth: half(raw.depth, 15, 150),
    facing,
    bhk: Math.min(3, Math.max(1, Math.round(raw.bhk) || 1)) as 1 | 2 | 3,
    upper: Math.min(3, Math.max(0, Math.round(raw.upper) || 0)) as 0 | 1 | 2 | 3,
    mode: raw.mode === "duplex" ? "duplex" : "separate",
    stilt: Boolean(raw.stilt),
    parking,
    septic: Boolean(raw.septic),
    borewell: Boolean(raw.borewell),
    terraceStair: Boolean(raw.terraceStair),
    floorBhk: Array.isArray(raw.floorBhk) ? raw.floorBhk.slice(0, 4).map((b) => Math.min(3, Math.max(1, Math.round(b) || 1))) : undefined,
    carInside: Boolean(raw.carInside) && parking === "car",
    bayWidth: half(raw.bayWidth ?? BAY_ASK, 9, 14),
    setbacks: Object.keys(setbacks).length ? setbacks : undefined,
  };
}

/**
 * Open spaces used when none are typed in. They follow the pattern of one state's rules (Telangana, 2012) and are only
 * an example: the local authority fixes the real ones.
 */
export function defaultSetbacks(ew: number, ns: number, facing: Facing): Record<Side, number> {
  const sqm = (ew * ns) / SQFT_PER_SQM;
  const [front, other] = sqm <= 100 ? [5, 1.75] : sqm <= 200 ? [5, 3.25] : sqm <= 300 ? [6.75, 4] : sqm <= 400 ? [10, 5] : [10, 6.75];
  const s: Record<Side, number> = { N: other, E: other, S: other, W: other };
  s[facing] = front;
  return s;
}

function setbacksFor(ctx: Ctx, mode: Trial["mode"], front: number): Record<Side, number> {
  const s: Record<Side, number> = { ...ctx.base, ...(ctx.given ?? {}) };
  s[ctx.facing] = Math.max(s[ctx.facing], front);
  if (mode === "vastu" || mode === "north") s.N = Math.max(s.N, s.S + 0.5);
  if (mode === "vastu" || mode === "east") s.E = Math.max(s.E, s.W + 0.5);
  return s;
}

/** The hard rules on rooms: nothing wet or heavy in the central ninth, and no room in a zone its table marks "never". */
function roomsPass(rooms: Room[], house: Rect, strict: boolean): boolean {
  for (const s of centreShares(rooms, house)) {
    if (CENTRE_NEVER.includes(s.type) && s.share > 0.002) return false;
    if (strict && CENTRE_AVOID.includes(s.type) && s.share > CENTRE_SLIVER) return false;
  }
  for (const r of rooms) {
    const kind = KIND[r.type];
    if (!kind) continue;
    const fit = ROOM_RULE[kind].fit[r.zone];
    // A room in a zone its table tells you to avoid is turned down as well: another size or layout is tried first.
    if (fit === "never" || (fit === "avoid" && r.zone !== "C")) return false;
  }
  return true;
}

/* ------------------------------------------------------------------ finding a place on the plot */

interface Spot {
  rect: Rect;
  zone: Zone;
  score: number;
}

interface ScanOpts {
  /** Sizes to try: east–west by north–south. */
  sizes: [number, number][];
  /** Gap kept from the compound wall and from the house. */
  clear: number;
  /** Things already placed, and the gap kept from them. */
  blocked: Rect[];
  gap: number;
  /** Search inside this rectangle (a stilt floor) instead of in the open yards. */
  inside?: Rect;
  /** Higher is better; null when the place is not allowed. */
  score: (r: Rect, zone: Zone) => number | null;
}

/** Tries every position on a quarter-foot grid in the open yards and returns the best one. */
function scan(plot: Rect, house: Rect, o: ScanOpts): Spot | null {
  const STEP = 0.25;
  let best: Spot | null = null;
  for (const [w, h] of o.sizes) {
    const ranges: [number, number, number, number][] = [];
    if (o.inside) ranges.push([o.inside.x + o.clear, o.inside.x + o.inside.w - o.clear - w, o.inside.y + o.clear, o.inside.y + o.inside.h - o.clear - h]);
    else {
      const x0 = plot.x + o.clear;
      const x1 = plot.x + plot.w - o.clear - w;
      const y0 = plot.y + o.clear;
      const y1 = plot.y + plot.h - o.clear - h;
      const north = house.y - o.clear - h;
      const south = house.y + house.h + o.clear;
      ranges.push([x0, x1, y0, Math.min(y1, north)]);
      ranges.push([x0, x1, Math.max(y0, south), y1]);
      const ya = Math.max(y0, north + STEP);
      const yb = Math.min(y1, south - STEP);
      ranges.push([x0, Math.min(x1, house.x - o.clear - w), ya, yb]);
      ranges.push([Math.max(x0, house.x + house.w + o.clear), x1, ya, yb]);
    }
    for (const [xa, xb, ya, yb] of ranges) {
      for (let y = ya; y <= yb + 1e-9; y += STEP) {
        for (let x = xa; x <= xb + 1e-9; x += STEP) {
          const rect: Rect = { x: r3(x), y: r3(y), w, h };
          const zone = zoneOfRect(rect, plot);
          const score = o.score(rect, zone);
          if (score === null || (best && score <= best.score)) continue;
          if (o.blocked.some((b) => near(rect, b, o.gap))) continue;
          best = { rect, zone, score };
        }
      }
    }
  }
  return best;
}

const bothWays = (sizes: [number, number][]): [number, number][] => sizes.flatMap(([w, h]) => (w === h ? [[w, h]] : [[w, h], [h, w]])) as [number, number][];

/** The ways of setting the open spaces, most complete first. */
const OPEN_MODES: Trial["mode"][] = ["vastu", "north", "east", "legal"];

/* ------------------------------------------------------------------ the outside staircase */

/** How close the outside staircase may come to the plot line when it stands in the corner of the plot. */
const STAIR_GAP = 0.25;

/**
 * A dog-leg staircase against the front wall, at the end of the wall the tradition gives for each facing:
 * north-west for a north front, south-east for an east front, south-west for a south or west front.
 * The first flight starts beside the main door and climbs west or south; the turn at the half landing is to the right.
 * `lead` is how far the far end of the staircase stands out past the corner of the house, into the side open space:
 * on a narrow front that keeps the good part of the wall free for the main door.
 */
function stairBlock(facing: Facing, house: Rect, door: Door, lead: number): { block: Rect; parts: StairPart[]; landing: Rect; climbs: Side } {
  const run = FLIGHT_TREADS * TREAD;
  const lane = BLOCK_D / 2;
  const { w: W, h: H } = house;
  // The corner the staircase is measured from: the west end of a north or south front, the south end of an east or west front.
  const hx = house.x - (facing === "N" || facing === "S" ? lead : 0);
  const hy = house.y + (facing === "E" || facing === "W" ? lead : 0);
  // u runs along the wall from the foot of the staircase (the end next to the door) away from the door; v runs outwards from the wall.
  const map = (u0: number, u1: number, v0: number, v1: number): Rect => {
    if (facing === "N") return { x: r3(hx + BLOCK_L - u1), y: r3(hy - v1), w: r3(u1 - u0), h: r3(v1 - v0) };
    if (facing === "S") return { x: r3(hx + BLOCK_L - u1), y: r3(hy + H + v0), w: r3(u1 - u0), h: r3(v1 - v0) };
    if (facing === "E") return { x: r3(hx + W + v0), y: r3(hy + H - BLOCK_L + u0), w: r3(v1 - v0), h: r3(u1 - u0) };
    return { x: r3(hx - v1), y: r3(hy + H - BLOCK_L + u0), w: r3(v1 - v0), h: r3(u1 - u0) };
  };
  const horizontal = facing === "N" || facing === "S";
  // The first flight takes the lane from which a right turn leads to the other lane.
  const firstInner = facing === "N" || facing === "W";
  const up: Side = horizontal ? "W" : "S";
  const back: Side = horizontal ? "E" : "N";
  const parts: StairPart[] = [
    { kind: "flight", order: 1, climbs: up, ...(firstInner ? map(0, run, 0, lane) : map(0, run, lane, BLOCK_D)) },
    { kind: "landing", ...map(run, BLOCK_L, 0, BLOCK_D) },
    { kind: "flight", order: 2, climbs: back, ...(firstInner ? map(0, run, lane, BLOCK_D) : map(0, run, 0, lane)) },
  ];
  // The landing at the top reaches from the staircase to the far side of the door of the floor above.
  const reach = horizontal ? door.to + 0.5 - (hx + BLOCK_L) : hy + H - BLOCK_L - (door.from - 0.5);
  const len = Math.max(3.5, reach);
  const landing = firstInner ? map(-len, 0, 0, BLOCK_D) : map(-len, 0, 0, 3.5);
  return { block: map(0, BLOCK_L, 0, BLOCK_D), parts, landing, climbs: up };
}

/* ------------------------------------------------------------------ the stilt floor */

function stiltBay(facing: Facing, house: Rect, centre: number, block?: Rect): Rect | null {
  const [bw, bl] = CAR_BAY;
  const m = 0.75;
  if (facing === "N" || facing === "S") {
    let lo = house.x + m;
    const hi = house.x + house.w - m - bw;
    if (block) lo = Math.max(lo, block.x + block.w + 0.25);
    if (hi < lo - 1e-9 || house.h < bl + 2 * m) return null;
    const x = Math.round(Math.min(hi, Math.max(lo, centre - bw / 2)) * 4) / 4;
    return { x: Math.min(hi, Math.max(lo, x)), y: facing === "N" ? house.y + m : house.y + house.h - m - bl, w: bw, h: bl };
  }
  const lo = house.y + m;
  let hi = house.y + house.h - m - bw;
  if (block) hi = Math.min(hi, block.y - 0.25 - bw);
  if (hi < lo - 1e-9 || house.w < bl + 2 * m) return null;
  const y = Math.round(Math.min(hi, Math.max(lo, centre - bw / 2)) * 4) / 4;
  return { x: facing === "W" ? house.x + m : house.x + house.w - m - bl, y: Math.min(hi, Math.max(lo, y)), w: bl, h: bw };
}

/** Column positions for a stilt floor: lines about 11 ft apart, moved to stand on either side of the car's lane. */
function stiltColumns(house: Rect, bay: Rect | null, horizontal: boolean): Rect[] {
  const lines = (len: number, lane: [number, number] | null): number[] => {
    const n = Math.max(1, Math.round(len / 11.5));
    let out = Array.from({ length: n + 1 }, (_, i) => (i * len) / n);
    if (lane) {
      const [a, b] = lane;
      out = out.filter((v) => v === 0 || v === len || v < a - 3 || v > b + 3);
      if (a > 3) out.push(a);
      if (b < len - 3) out.push(b);
    }
    return [...new Set(out.map((v) => r3(v)))].sort((p, q) => p - q);
  };
  const laneX: [number, number] | null = bay && horizontal ? [bay.x - house.x - 0.5, bay.x + bay.w - house.x + 0.5] : null;
  const laneY: [number, number] | null = bay && !horizontal ? [bay.y - house.y - 0.5, bay.y + bay.h - house.y + 0.5] : null;
  const out: Rect[] = [];
  for (const lx of lines(house.w, laneX)) {
    for (const ly of lines(house.h, laneY)) {
      out.push({ x: r3(house.x + Math.min(house.w - 0.75, Math.max(0, lx - 0.375))), y: r3(house.y + Math.min(house.h - 1, Math.max(0, ly - 0.5))), w: 0.75, h: 1 });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ everything outside the house */

function placeSite(ctx: Ctx, shape: Shape, house: Rect, storey: Storey, lead = 0): SitePlan | null {
  const { ew, ns, plot, facing, horizontal, input } = ctx;
  const items: SiteItem[] = [];
  const notes: string[] = [];
  const door = storey.doors.find((d) => d.kind === "main");
  if (!door) return null;
  const item = (type: SiteItemType, label: string, rect: Rect, extra: Partial<SiteItem> = {}): SiteItem => ({ type, label, ...rect, zone: zoneOfRect(rect, plot), ...extra });
  const homes = homesOf(shape);
  // A rectangle on the road side: `from`–`to` along the road, `d0`–`d1` feet in from the boundary.
  const front = (from: number, to: number, d0: number, d1: number): Rect => {
    if (facing === "N") return { x: r3(from), y: r3(d0), w: r3(to - from), h: r3(d1 - d0) };
    if (facing === "S") return { x: r3(from), y: r3(ns - d1), w: r3(to - from), h: r3(d1 - d0) };
    if (facing === "E") return { x: r3(ew - d1), y: r3(from), w: r3(d1 - d0), h: r3(to - from) };
    return { x: r3(d0), y: r3(from), w: r3(d1 - d0), h: r3(to - from) };
  };
  const yard = facing === "N" ? house.y : facing === "S" ? ns - house.y - house.h : facing === "E" ? ew - house.x - house.w : house.x;
  const side = horizontal ? ew : ns;

  /* The gate: its centre line sits in the same good band as a door, measured on the plot's own side. */
  // A car in a bay inside the building has a gate of its own in front of the bay; the gate here is then for people.
  const car = shape.parking === "car" && !shape.inside;
  // A car that stands on the ground just inside the gate would block the way in, so that gate is the car and a 3 ft way
  // in beside it: 12 ft. Under a stilt floor the car drives on, and a 10 ft gate is enough.
  let gw = car ? (shape.stilt ? CAR_GATE : CAR_BAY[0] + CAR_WALK) : WALK_GATE;
  const [a, b] = DOOR_CENTRE[facing];
  const doorLine = (door.from + door.to) / 2;
  let c = car ? ((a + b) / 2) * side : Math.min(b * side, Math.max(a * side, doorLine));
  c = Math.min(side - gw / 2 - 0.5, Math.max(gw / 2 + 0.5, c));
  let carSpan: [number, number] | null = null;
  if (shape.inside) {
    const mouth = storey.doors.find((d) => d.a === "out" && d.kind === "opening");
    if (!mouth) return null;
    const cw = Math.min(CAR_GATE, r3(mouth.to - mouth.from + 0.5));
    const from = r3(Math.min(side - cw - 0.5, Math.max(0.5, (mouth.from + mouth.to) / 2 - cw / 2)));
    carSpan = [from, r3(from + cw)];
    // The walking gate keeps its place in the good band, a gate pier clear of the car gate.
    const PIER = 0.75;
    const want = c;
    let found: [number, number] | null = null;
    for (const w of [WALK_GATE, 3.5, 3]) {
      const places = [want, carSpan[1] + PIER + w / 2, carSpan[0] - PIER - w / 2].filter(
        (v) => v >= a * side - 1e-6 && v <= b * side + 1e-6 && v - w / 2 >= 0.5 && v + w / 2 <= side - 0.5 && (v - w / 2 >= carSpan![1] + PIER - 1e-6 || v + w / 2 <= carSpan![0] - PIER + 1e-6),
      );
      if (!places.length) continue;
      found = [places.sort((p, q) => Math.abs(p - want) - Math.abs(q - want))[0], w];
      break;
    }
    if (!found) return null;
    [c, gw] = found;
  }
  const gFrom = r3(c - gw / 2);
  const gTo = r3(c + gw / 2);
  items.push(item("gate", `${carSpan ? "Walking gate, the main gate" : "Gate"} (${ftIn(gw)})`, front(gFrom, gTo, 0, 0.5), { side: facing }));
  const read = readDoor(facing, side, gFrom, gTo);
  const gate: EntryInfo = { side: facing, from: gFrom, to: gTo, wallLength: side, padas: read.padas.map((p) => ({ n: p.n, share: r3(p.share) })), uccha: read.uccha };

  // What later items must keep off: the walk from gate to door, the staircase, the car.
  const taken: Rect[] = [front(Math.min(gFrom, door.from), Math.max(gTo, door.to), 0, yard)];
  let carGate: EntryInfo | undefined;
  if (carSpan) {
    items.push(item("gate", `Car gate (${ftIn(carSpan[1] - carSpan[0])})`, front(carSpan[0], carSpan[1], 0, 0.5), { side: facing, note: "In front of the car bay." }));
    const cr = readDoor(facing, side, carSpan[0], carSpan[1]);
    carGate = { side: facing, from: carSpan[0], to: carSpan[1], wallLength: side, padas: cr.padas.map((p) => ({ n: p.n, share: r3(p.share) })), uccha: cr.uccha };
    taken.push(front(carSpan[0], carSpan[1], 0, yard));
  }

  /* The outside staircase. */
  let stair: SiteItem | undefined;
  let landing: SiteItem | undefined;
  if (shape.outside) {
    const s = stairBlock(facing, house, door, lead);
    if (s.block.x < 0.25 - 1e-6 || s.block.y < 0.25 - 1e-6 || s.block.x + s.block.w > ew - 0.25 + 1e-6 || s.block.y + s.block.h > ns - 0.25 + 1e-6) return null;
    stair = item("stair", "Outside staircase", s.block, { climbs: s.climbs, parts: s.parts });
    landing = item("balcony", "Stair landing", s.landing);
    items.push(stair);
    taken.push(s.block);
  }

  /* The car. On the ground it stands straight behind the gate; under a stilt it drives in under the house. */
  const columns: SiteItem[] = [];
  let bay: Rect | null = null;
  if (shape.stilt) {
    if (car) {
      bay = stiltBay(facing, house, c, stair);
      if (!bay) return null;
    }
    for (const col of stiltColumns(house, bay, horizontal)) columns.push(item("column", "Column", col));
  } else if (car) {
    if (yard < CAR_FRONT - 1e-6) return null;
    // The car takes one part of the gate and people walk in beside it. The car keeps to the side away from the outside
    // staircase and out of the north-east: the east part on a north or south road, the south part on an east road, the
    // north part on a west road.
    const lo = facing === "W" ? gFrom : gTo - CAR_BAY[0];
    bay = front(lo, lo + CAR_BAY[0], 0.5, 0.5 + CAR_BAY[1]);
    if (stair && near(bay, stair, 0.25)) return null;
  }
  if (bay) {
    items.push(item("parking", "Car", bay, { note: "Park with the bonnet towards the north or east." }));
    taken.push(bay);
  }

  /* Water: the sump first, in the north-east, then north or east. */
  const corner = (r: Rect) => Math.hypot(ew - (r.x + r.w / 2), r.y + r.h / 2);
  // The line from the north-east corner of the plot to the south-west corner.
  const onDiagonal = (r: Rect) => {
    const yAt = (x: number) => ((ew - x) * ns) / ew;
    return yAt(r.x + r.w) < r.y + r.h && yAt(r.x) > r.y;
  };
  const sumpLitres = (r: Rect) => Math.round(((r.w - 0.75) * (r.h - 0.75) * SUMP_DEPTH * LITRES_PER_CUFT) / 10) * 10;
  const target = homes * PEOPLE_PER_HOME * LITRES_PER_PERSON * SUMP_DAYS;
  const water: Rect[] = [];
  let sump: Spot | null = null;
  for (const clear of [1, 0.75, 0.5]) {
    sump = scan(plot, house, {
      sizes: bothWays([[9, 4.5], [8, 4], [7, 3.5], [6, 3.5], [6, 3], [5, 3], [5, 2.5], [8, 2.25], [6, 2.25]]),
      clear,
      blocked: taken,
      gap: 0.5,
      score: (r, zone) => {
        const fit = SITE_RULE.water.fit[zone];
        if (fit !== "best" && fit !== "good") return null;
        return FIT_RANK[fit] * 1000 + Math.min(1, sumpLitres(r) / target) * 300 + (onDiagonal(r) ? 0 : 100) - corner(r) * 2 - r.w * r.h * 0.5;
      },
    });
    if (sump) break;
  }
  if (sump) {
    items.push(item("sump", "Sump", sump.rect, { litres: sumpLitres(sump.rect) }));
    taken.push(sump.rect);
    water.push(sump.rect);
  } else notes.push("There is no room for an underground sump that stays clear of the walls: it needs an open strip 3'3\" wide or more on the north or east side.");

  if (input.borewell) {
    let bore: Spot | null = null;
    // Drawn as a 1 ft square: the casing itself is about 6 in across.
    for (const [clear, gap] of [[1, 1.5], [0.75, 1.5], [0.5, 1], [0.375, 0.75]]) {
      bore = scan(plot, house, {
        sizes: [[1, 1]],
        clear,
        blocked: taken,
        gap,
        score: (r, zone) => {
          const fit = SITE_RULE.water.fit[zone];
          if (fit !== "best" && fit !== "good") return null;
          return FIT_RANK[fit] * 1000 + (onDiagonal(r) ? 0 : 100) - corner(r) * 2;
        },
      });
      if (bore) break;
    }
    if (bore) {
      items.push(item("borewell", "Borewell", bore.rect));
      taken.push(bore.rect);
      water.push(bore.rect);
    } else notes.push("There is no free place for a borewell in the north-east, north or east of this plot.");
  }

  /* The septic tank: north-west first, on the north side, long side east–west, as far from the water as the plot allows. */
  if (input.septic) {
    const users = shape.floors.reduce((sum, beds) => sum + beds + 2, 0);
    const size = users <= 5 ? SEPTIC_SMALL : SEPTIC_LARGE;
    let tank: Spot | null = null;
    for (const clear of [1, 0.75, 0.5]) {
      tank = scan(plot, house, {
        sizes: bothWays([size]),
        clear,
        blocked: taken,
        gap: 1,
        score: (r, zone) => {
          const fit = SITE_RULE.septic.fit[zone];
          if (fit === "avoid" || fit === "never") return null;
          const d = water.length ? Math.min(...water.map((w) => distance(r, w))) : 99;
          const far = d >= 15 ? 300 : d >= 10 ? 150 : d * 5;
          // The Telugu column asks for the third of nine parts of the north side, counted from the north-west corner.
          const third = r.y + r.h <= house.y ? Math.max(0, 100 - Math.abs(r.x + r.w / 2 - (2.5 * ew) / 9) * 10) : 0;
          return FIT_RANK[fit] * 1000 + far + third + (r.w >= r.h ? 60 : 0);
        },
      });
      if (tank) break;
    }
    if (tank) {
      const d = water.length ? Math.min(...water.map((w) => distance(tank.rect, w))) : null;
      items.push(item("septic", "Septic tank", tank.rect, { note: `${users} users${d === null ? "" : `, ${ftIn(d)} from the water`}` }));
      taken.push(tank.rect);
      if (users > 10) notes.push(`The septic tank is drawn at the size for 10 users. This building has about ${users}: have the tank sized from IS 2470 by an engineer.`);
    } else notes.push("No place on this plot keeps the septic tank rules (north-west or north, away from the water, clear of the walls and the staircase). Connect the house to the street sewer, or ask a consultant before placing a tank.");
  }

  /* Two-wheelers: north-west first, never north-east. */
  if (shape.parking === "bike") {
    const gateSpot = front(gFrom, gTo, 0, 0.5);
    const pad = scan(plot, house, {
      sizes: [[6.5, 6], [6, 6.5], [12.5, 3], [3, 12.5], [6.5, 3], [3, 6.5]],
      clear: 0.25,
      blocked: shape.stilt ? [...taken, ...columns] : taken,
      gap: 0.25,
      inside: shape.stilt ? house : undefined,
      score: (r, zone) => {
        const fit = SITE_RULE.parking.fit[zone];
        if (fit === "avoid" || fit === "never") return null;
        return FIT_RANK[fit] * 1000 + (r.w * r.h > 30 ? 200 : 0) - distance(r, gateSpot) * 5;
      },
    });
    if (pad) items.push(item("bike", pad.rect.w * pad.rect.h > 30 ? "Two-wheelers" : "Two-wheeler", pad.rect));
    else notes.push("There is no free strip for two-wheelers outside the north-east; they will have to stand on the walk to the door.");
    if (pad) taken.push(pad.rect);
  }

  /* Tulsi: north-east, east or north of the house. */
  const tulsi = scan(plot, house, {
    sizes: [[2, 2]],
    clear: 0.5,
    blocked: taken,
    gap: 0.5,
    score: (r, zone) => {
      const rank = zone === "NE" ? 3 : zone === "E" || zone === "N" ? 2 : 0;
      if (!rank) return null;
      return rank * 1000 - Math.hypot(house.x + house.w - (r.x + 1), house.y - (r.y + 1)) * 2;
    },
  });
  if (tulsi) items.push(item("tulsi", "Tulsi", tulsi.rect));

  return { items, gate, carGate, stair, landing, columns, notes };
}

/* ------------------------------------------------------------------ floors that differ */

/** True when no toilet of one floor stands over or under a kitchen or a pooja of the other. */
function stacksClean(lower: Storey, upper: Storey): boolean {
  if (lower === upper) return true;
  for (const [wet, other] of [
    [upper, lower],
    [lower, upper],
  ]) {
    for (const t of wet.rooms) {
      if (t.type !== "toilet") continue;
      for (const k of other.rooms) if ((k.type === "kitchen" || k.type === "pooja") && overlap(t, k) > 1) return false;
    }
  }
  return true;
}

/**
 * The car inside the ground floor: a covered bay in a front corner, the common staircase behind it, a home beside
 * them, and a home on every upper floor that is entered from the stair lobby.
 */
function attemptInside(ctx: Ctx, shape: Shape, trial: Trial, seen?: Set<string>): Draft | null {
  const { ew, ns, facing } = ctx;
  const cap = BAY_CAP[facing];
  if (!cap) return null;
  const s = setbacksFor(ctx, trial.mode, 0);
  const key = `in|${trial.strict}|${s.N}|${s.E}|${s.S}|${s.W}`;
  if (seen?.has(key)) return null;
  seen?.add(key);
  const w0 = Math.min(floorG(ew - s.W - s.E), cap[0]);
  const h0 = Math.min(floorG(ns - s.N - s.S), cap[1]);
  for (const [dw, dh] of SHRINK) {
    const W = w0 - dw;
    const H = h0 - dh;
    const fit = bayPlan(facing, W, H, ctx.input.bayWidth ?? BAY_ASK);
    if (typeof fit === "string") continue;
    const house: Rect = { x: s.W, y: r3(ns - s.S - H), w: W, h: H };
    const storey = buildStorey(fit.ground, house, facing, { mainDoor: true });
    if (typeof storey === "string" || !roomsPass(storey.rooms, house, trial.strict)) continue;
    const bay = storey.rooms.find((r) => r.type === "parking");
    const bayFit = bay ? SITE_RULE.parking.fit[bay.zone] : "never";
    if (bayFit === "never" || bayFit === "avoid") continue;
    const storeys: Storey[] = [storey];
    const made = new Map<number, Storey | null>();
    for (let i = 1; i < shape.floors.length; i++) {
      const bhk = shape.floors[i];
      if (!made.has(bhk)) {
        const t = fit.upper(bhk);
        const u = t ? buildStorey(t, house, facing, { mainDoor: false }) : null;
        made.set(bhk, u && typeof u !== "string" && roomsPass(u.rooms, house, trial.strict) ? u : null);
      }
      const u = made.get(bhk);
      if (!u || !stacksClean(storeys[i - 1], u)) break;
      storeys.push(u);
    }
    if (storeys.length !== shape.floors.length) continue;
    const site = placeSite(ctx, shape, house, storey, 0);
    if (!site) continue;
    return { shape, trial, house, tpl: fit.ground, storey, storeys, fit, site };
  }
  return null;
}

/* ------------------------------------------------------------------ one attempt */

/**
 * One try at a shape. `seen` remembers the open spaces already tried for this shape, so that a mode which comes to the
 * same open spaces as an earlier one is not worked through twice.
 */
function attempt(ctx: Ctx, shape: Shape, trial: Trial, seen?: Set<string>): Draft | null {
  const { ew, ns, facing, horizontal } = ctx;
  const stairFront = shape.outside ? BLOCK_D + 0.5 : 0;
  const fronts = shape.parking === "car" && !shape.stilt ? (shape.outside ? [CAR_FRONT, 0.5 + CAR_BAY[1] + 0.25 + BLOCK_D] : [CAR_FRONT]) : [stairFront];
  for (const front of fronts) {
    const s = setbacksFor(ctx, trial.mode, front);
    const key = `${trial.strict}|${front}|${s.N}|${s.E}|${s.S}|${s.W}`;
    if (seen?.has(key)) continue;
    seen?.add(key);
    const aw = floorG(ew - s.W - s.E);
    const ah = floorG(ns - s.N - s.S);
    if (aw < 12 || ah < 12) continue;
    // The outside staircase stands against the house first. Where that leaves no good place for the main door, it is
    // moved into the corner of the plot: its far end then stands out past the house, 3 in short of the plot line.
    const corner = r3((horizontal ? s.W : s.S) - STAIR_GAP);
    const leads = shape.outside && corner >= 1 ? [0, corner] : [0];
    for (const lead of leads) {
      const cover = BLOCK_L - lead;
      const opts: TplOpts = {
        bhk: shape.bhk,
        door: facing,
        duplex: shape.duplex,
        relaxed: !trial.strict,
        clearStart: shape.outside && horizontal ? cover : undefined,
        clearEnd: shape.outside && !horizontal ? cover : undefined,
      };
      let siteFailed = false;
      // Homes that differ from floor to floor share one outline, and the largest home sets its size: a smaller home
      // on another floor simply has larger rooms. `opts.bhk` is the lowest home's.
      const mixed = !shape.duplex && shape.floors.some((b) => b !== shape.floors[0]);
      const most = Math.max(...shape.floors);
      const grown = mixed && most > shape.floors[0];
      const caps: [number, number][] = [];
      if (grown) {
        for (const c of candidates({ ...opts, bhk: most }, aw, ah)) if (!caps.some((k) => k[0] === c.maxW && k[1] === c.maxH)) caps.push([c.maxW, c.maxH]);
      } else caps.push([Infinity, Infinity]);
      for (const cand of candidates(opts, aw, ah)) for (const limit of caps) {
        if (siteFailed) break;
        const w0 = Math.min(aw, grown ? limit[0] : cand.maxW);
        const h0 = Math.min(ah, grown ? limit[1] : cand.maxH);
        for (const [dw, dh] of SHRINK) {
          const W = w0 - dw;
          const H = h0 - dh;
          if (W < 12 || H < 12) continue;
          const tpl = cand.make(W, H);
          if (!tpl) continue;
          const house: Rect = { x: s.W, y: r3(ns - s.S - H), w: W, h: H };
          const storey = buildStorey(tpl, house, facing, { mainDoor: true, clearStart: opts.clearStart, clearEnd: opts.clearEnd });
          if (typeof storey === "string" || !roomsPass(storey.rooms, house, trial.strict)) continue;
          let upperTpl: Template | undefined;
          let upperStorey: Storey | undefined;
          if (shape.duplex) {
            const t = cand.make(W, H, true);
            if (!t) continue;
            const u = buildStorey(t, house, facing, { mainDoor: false });
            if (typeof u === "string" || !roomsPass(u.rooms, house, trial.strict)) continue;
            upperTpl = t;
            upperStorey = u;
          }
          // The other homes: each on the same outline, with its main door in the same place (the stair landing
          // reaches it there), and no toilet over or under a kitchen or pooja of the floor next to it.
          let storeys: Storey[] | undefined;
          if (mixed) {
            const made = new Map<number, Storey[]>();
            const options = (bhk: number): Storey[] => {
              if (bhk === shape.floors[0]) return [storey];
              let list = made.get(bhk);
              if (!list) {
                list = [];
                for (const c2 of candidates({ ...opts, bhk }, aw, ah)) {
                  const t = c2.make(W, H);
                  const u = t ? buildStorey(t, house, facing, { mainDoor: true, clearStart: opts.clearStart, clearEnd: opts.clearEnd }) : null;
                  if (!u || typeof u === "string" || !roomsPass(u.rooms, house, trial.strict)) continue;
                  if (!u.entry || !storey.entry || Math.abs(u.entry.from - storey.entry.from) > 0.02) continue;
                  list.push(u);
                  if (list.length >= 4) break;
                }
                made.set(bhk, list);
              }
              return list;
            };
            const list: Storey[] = [storey];
            for (let i = 1; i < shape.floors.length; i++) {
              const next = options(shape.floors[i]).find((u) => stacksClean(list[i - 1], u));
              if (!next) break;
              list.push(next);
            }
            if (list.length !== shape.floors.length) continue;
            storeys = list;
          }
          const site = placeSite(ctx, shape, house, storey, lead);
          if (!site) {
            // The car or the staircase does not fit in front: a different house size will not change that.
            siteFailed = true;
            break;
          }
          const asked = ctx.given?.[facing];
          const frontRaised: [number, number] | undefined = asked !== undefined && s[facing] > asked + 1e-6 ? [asked, s[facing]] : undefined;
          return { shape, trial, house, tpl, storey, upperTpl, upperStorey, storeys, site, frontRaised };
        }
      }
    }
  }
  return null;
}

/* ------------------------------------------------------------------ floors */

function terraceFloor(level: number, house: Rect, homes: number, head: Rect | null, reached: boolean): Floor {
  const clear = inset(house, house);
  const roof: Room = { id: "roof", type: "terrace", name: "Terrace", x: house.x, y: house.y, w: house.w, h: house.h, zone: "C", clearW: r3(clear.w), clearH: r3(clear.h) };
  const items: SiteItem[] = [];
  const zone = (r: Rect) => zoneOfRect(r, house);
  if (head) items.push({ type: "headroom", label: "Stair-head room", ...head, zone: zone(head) });
  // The tank stands in the south-west, the highest point of the house: on the stair-head room when that is in the south-west.
  const headZone = head ? zone(head) : null;
  let tank: Rect = { x: r3(house.x + 1), y: r3(house.y + house.h - 5), w: 5, h: 4 };
  if (head && headZone === "SW") {
    const [w, h] = head.w >= head.h ? [5, 4] : [4, 5];
    tank = { x: r3(head.x + (head.w - w) / 2), y: r3(head.y + (head.h - h) / 2), w, h };
  }
  const litres = Math.max(1000, Math.ceil((homes * PEOPLE_PER_HOME * LITRES_PER_PERSON) / 500) * 500);
  items.push({ type: "tank", label: "Overhead tank", ...tank, zone: zone(tank), litres, note: head && headZone === "SW" ? "On the roof of the stair-head room." : "On a raised platform." });
  return { level, label: reached ? "Terrace" : "Terrace (no staircase)", kind: "terrace", rooms: [roof], doors: [], windows: [], fixtures: [], items };
}

function stackFloors(draft: Draft): Floor[] {
  const { shape, storey, upperStorey, storeys, site, house } = draft;
  const floors: Floor[] = [];
  let level = 0;
  const outsideItems = () => (site.stair && site.landing ? [site.stair, site.landing] : []);
  if (shape.stilt) floors.push({ level: level++, label: "Stilt floor (parking)", kind: "stilt", rooms: [], doors: [], windows: [], fixtures: [], items: site.columns });
  if (shape.duplex && upperStorey) {
    floors.push({ level, label: FLOOR_NAMES[level], kind: "duplex-ground", ...storey, items: level > 0 ? outsideItems() : [] });
    level++;
    floors.push({ level, label: FLOOR_NAMES[level], kind: "duplex-upper", ...upperStorey, items: [] });
    level++;
  } else {
    for (let i = 0; i < homesOf(shape); i++) {
      floors.push({ level, label: FLOOR_NAMES[level], kind: "home", ...(storeys?.[i] ?? storey), items: level > 0 ? outsideItems() : [] });
      level++;
    }
  }
  // What rises above the roof: the cover of the inside staircase, or of the outside one when it climbs to the terrace.
  const inner = (upperStorey ?? (shape.inside ? (storeys?.[storeys.length - 1] ?? storey) : undefined))?.rooms.find((r) => r.type === "stair");
  const head: Rect | null = inner ? { x: inner.x, y: inner.y, w: inner.w, h: inner.h } : site.stair && !shape.duplex ? { x: site.stair.x, y: site.stair.y, w: site.stair.w, h: site.stair.h } : null;
  floors.push(terraceFloor(level, house, homesOf(shape), head, Boolean(head)));
  return floors;
}

/* ------------------------------------------------------------------ the plan */

export function makePlan(raw: PlanInput): Plan {
  const input = normalise(raw);
  const facing = input.facing;
  const horizontal = facing === "N" || facing === "S";
  const ew = horizontal ? input.frontage : input.depth;
  const ns = horizontal ? input.depth : input.frontage;
  const plot: Rect = { x: 0, y: 0, w: ew, h: ns };
  const ctx: Ctx = { input, ew, ns, plot, facing, horizontal, base: defaultSetbacks(ew, ns, facing), given: input.setbacks };
  const notes: string[] = [];

  /* 1. Make the request consistent. */
  let duplex = input.mode === "duplex";
  let upper: number = input.upper;
  if (duplex && input.bhk < 2) {
    duplex = false;
    notes.push("A duplex needs two bedrooms or more, so each floor is drawn as its own home.");
  }
  if (duplex) {
    const two = input.stilt ? 2 : 1;
    if (upper !== two) {
      upper = two;
      notes.push(input.stilt ? "A duplex is one home on two floors: drawn as a stilt floor with two floors above it." : "A duplex is one home on two floors: drawn as ground and first floor.");
    }
  } else if (input.stilt && upper === 0) {
    upper = 1;
    notes.push("A stilt floor needs a home above it: drawn as a stilt floor with one floor above.");
  }

  /* 2. What to try, in order. */
  const parkings: Parking[] = input.parking === "car" ? ["car", "bike"] : [input.parking];
  const shapes: Shape[] = [];
  // What was asked for the home on each level, and the same list with no home larger than `cap`.
  const wish = (level: number) => input.floorBhk?.[level] ?? input.bhk;
  const levelsOf = (up: number, stilt: boolean) => Array.from({ length: up + (stilt ? 0 : 1) }, (_, i) => i + (stilt ? 1 : 0));
  const capped = (levels: number[], cap: number) => levels.map((l) => Math.min(wish(l), cap));
  const steps = (levels: number[]) => {
    // Each smaller version of the request, largest first, without repeats.
    const out: number[][] = [];
    for (let cap = Math.max(...levels.map(wish)); cap >= 1; cap--) {
      const list = capped(levels, cap);
      if (!out.some((o) => o.join() === list.join())) out.push(list);
    }
    return out;
  };
  // The car inside the ground floor: a one-bedroom home beside the bay, and homes of one or two bedrooms above.
  const wantInside = Boolean(input.carInside) && input.parking === "car";
  const tryInside = wantInside && !duplex && !input.stilt;
  if (wantInside && !tryInside) notes.push(input.stilt ? "With a stilt floor the car already stands under the house, so no car bay is drawn inside a home's floor." : "A car bay inside the ground floor is drawn for separate homes on each floor, not for a duplex, so the car is placed outside.");
  if (tryInside) {
    const levels = levelsOf(upper, false);
    for (let cap = Math.min(2, Math.max(1, ...levels.slice(1).map(wish))); cap >= 1; cap--) {
      const floors = [1, ...levels.slice(1).map((l) => Math.min(wish(l), cap))];
      if (!shapes.some((o) => o.floors.join() === floors.join())) shapes.push({ bhk: 1, duplex: false, upper, stilt: false, parking: "car", outside: false, floors, inside: true });
    }
  }
  if (duplex) for (let bhk = input.bhk; bhk >= 2; bhk--) for (const parking of parkings) shapes.push({ bhk, duplex: true, upper, stilt: input.stilt, parking, outside: input.stilt, floors: [bhk] });
  const needsStair = upper > 0 || input.stilt;
  if (needsStair) {
    for (const floors of steps(levelsOf(upper, input.stilt))) for (const parking of parkings) shapes.push({ bhk: floors[0], duplex: false, upper, stilt: input.stilt, parking, outside: true, floors });
    // Last: the ground floor alone, with no staircase outside.
    for (const floors of steps([0])) for (const parking of parkings) shapes.push({ bhk: floors[0], duplex: false, upper: 0, stilt: false, parking, outside: false, floors });
  } else {
    // A staircase to the terrace is an extra: the bedrooms and the parking asked for come first, then the staircase.
    const stairs = input.terraceStair ? [true, false] : [false];
    for (const floors of steps([0])) for (const parking of parkings) for (const outside of stairs) shapes.push({ bhk: floors[0], duplex: false, upper: 0, stilt: false, parking, outside, floors });
  }
  const trials: Trial[] = ctx.given
    ? [{ strict: true, mode: "given" }, { strict: false, mode: "given" }]
    : [true, false].flatMap((strict) => OPEN_MODES.map((mode): Trial => ({ strict, mode })));

  let draft: Draft | null = null;
  for (const shape of shapes) {
    const seen = new Set<string>();
    for (const trial of trials) {
      draft = shape.inside ? attemptInside(ctx, shape, trial, seen) : attempt(ctx, shape, trial, seen);
      if (draft) break;
    }
    if (draft) break;
  }

  if (!draft) {
    const s = setbacksFor(ctx, ctx.given ? "given" : "legal", 0);
    const aw = Math.max(0, ew - s.W - s.E);
    const ah = Math.max(0, ns - s.N - s.S);
    let reason = `After the open spaces the house can be at most ${ftIn(aw)} wide (east–west) and ${ftIn(ah)} deep (north–south), and no layout here keeps the rules in that space.`;
    if (facing === "S") reason += " On a south-facing plot the door has to sit just east of the middle of the south wall, between the main bedroom in the south-west and the kitchen in the south-east. The smallest one-bedroom home drawn here is about 22 ft by 22 ft, or 24 ft east–west by 19 ft north–south.";
    else if (facing === "W") reason += " On a west-facing plot the door has to sit just north of the middle of the west wall, with the main bedroom south of it. The smallest one-bedroom home drawn here is about 21 ft east–west by 22 ft north–south.";
    else reason += " The smallest one-bedroom home drawn here is about 17 ft east–west by 21 ft north–south, or 22 ft by 19 ft.";
    return {
      ok: false, reason, input, plot, house: { x: 0, y: 0, w: 0, h: 0 }, setbacks: s, bhk: input.bhk, mode: duplex ? "duplex" : "separate", stilt: input.stilt, parking: input.parking,
      template: "", homes: 0, floorBhk: [], setbackMode: ctx.given ? "given" : "legal", relaxed: false, outsideStair: false, poojaShelf: false, floors: [], site: [], notes, checks: [],
    };
  }

  /* 3. Say what changed from the request. */
  const { shape, trial, house, tpl } = draft;
  const drawnLevels = shape.duplex ? [] : levelsOf(shape.upper, shape.stilt);
  const asked = drawnLevels.map(wish);
  const uniform = (list: number[]) => list.every((b) => b === list[0]);
  const floorName = (level: number) => FLOOR_NAMES[level].toLowerCase();
  if (shape.duplex) {
    if (shape.bhk < input.bhk) notes.push(`A ${input.bhk}BHK does not fit this plot with the rules kept, so a ${shape.bhk}BHK is drawn.`);
  } else if (shape.inside) {
    if (asked[0] > 1) notes.push(`With the car bay inside, the bay and the staircase take the west side of the ground floor, and the home beside them is drawn with one bedroom, not the ${asked[0]}BHK asked for.`);
    const cap = BAY_CAP[facing];
    const sl = setbacksFor(ctx, ctx.given ? "given" : "legal", 0);
    if (cap && (floorG(ew - sl.W - sl.E) > cap[0] + 2 || floorG(ns - sl.N - sl.S) > cap[1] + 2))
      notes.push(`This layout is drawn up to a house ${ftIn(cap[0])} wide and ${ftIn(cap[1])} deep, so on this plot it leaves more open space than the rules ask for. A larger house with the car inside needs its own design.`);
    const less = drawnLevels.filter((l, i) => i > 0 && shape.floors[i] < asked[i]);
    if (less.length) notes.push(`A ${Math.max(...less.map(wish))}BHK does not fit over this plan with the rules kept: the ${less.map(floorName).join(" and the ")} ${less.length > 1 ? "are" : "is"} drawn as a ${shape.floors[drawnLevels.indexOf(less[0])]}BHK.`);
  } else if (uniform(asked) && uniform(shape.floors)) {
    if (shape.floors[0] < asked[0]) notes.push(`A ${asked[0]}BHK does not fit this plot with the rules kept, so a ${shape.floors[0]}BHK is drawn.`);
  } else {
    const less = drawnLevels.filter((_, i) => shape.floors[i] < asked[i]);
    if (less.length)
      notes.push(`Not every floor fits what was asked with the rules kept: ${less.map((l) => `the ${floorName(l)} is drawn as a ${shape.floors[drawnLevels.indexOf(l)]}BHK (${wish(l)}BHK asked)`).join(", ")}. Homes of different sizes share one outline, the main door stays in the same place on every floor, and no toilet may stand over a kitchen or a pooja.`);
  }
  if (tryInside && !shape.inside) {
    // Say why the bay inside was not drawn: the facing, the size of the house, or the rules.
    const why = bayRefusal(facing);
    const sl = setbacksFor(ctx, ctx.given ? "given" : "legal", 0);
    const tried = why ? why : bayPlan(facing, floorG(ew - sl.W - sl.E), floorG(ns - sl.N - sl.S), input.bayWidth ?? BAY_ASK);
    notes.push(typeof tried === "string" ? `${tried} The car is placed outside the house instead, where the plot allows it.` : "A car bay inside the ground floor does not fit this plot with every rule kept, so the car is placed outside the house instead, where the plot allows it.");
  }
  if (shape.inside && draft.fit) {
    const want = input.bayWidth ?? BAY_ASK;
    if (draft.fit.clear < want - 0.01) {
      let need = 0;
      for (let w = house.w + 0.25; w <= house.w + 14; w += 0.25) {
        const f = bayPlan(facing, w, house.h, want);
        if (typeof f !== "string" && f.clear >= want - 0.01) {
          need = w;
          break;
        }
      }
      const all = `The full ${ftIn(want)} needs a house ${ftIn(need)} wide`;
      const how = !need
        ? ""
        : need > ew
          ? ` ${all}, and this plot is only ${ftIn(ew)} wide.`
          : ` ${all}; this one is ${ftIn(house.w)}. On this plot that means open spaces on the east and west sides adding up to ${ftIn(ew - need)} or less; they add up to ${ftIn(ew - house.w)} here. If your town allows that, type your own open spaces and the bay widens.`;
      notes.push(`You asked for a car bay ${ftIn(want)} wide. The main door has to stay in the good part of the north wall, east of the bay, so on this plot the bay is ${ftIn(draft.fit.clear)} wide inside its walls.${how}`);
    }
    notes.push("The car needs a gate straight in front of its bay, and that falls in the north-west part of the road side. The walking gate, which is the main gate, keeps its place in the good part in line with the main door. See the car gate in the checks.");
  }
  if (duplex && !shape.duplex) notes.push("A duplex with the staircase inside does not fit this plot, so each floor is drawn as its own home. If your local rules allow smaller open spaces at the sides, type them in: a house a foot or two wider often has room for the staircase inside.");
  if (shape.upper < upper || (input.stilt && !shape.stilt)) {
    const why =
      facing === "N" || facing === "E"
        ? `The staircase belongs at the ${facing === "N" ? "north-west" : "south-east"} end of the front wall, and on a house this small it would cover the place where the main door must be.`
        : "On a house this small the staircase at the south-west end of the front wall would cover the place where the main door must be.";
    notes.push(`Only the ground floor is drawn. ${why} A wider plot, or smaller open spaces, would make room for it.`);
  }
  if (input.terraceStair && !shape.outside && shape.upper === 0 && !shape.stilt && input.upper === 0 && !input.stilt)
    notes.push("The staircase to the terrace is left out: in front of this house it would cover the place of the main door, or take the depth the rooms need. A smaller home, a wider plot or smaller open spaces would make room for it.");
  if (input.terraceStair && shape.outside && shape.upper === 0 && !shape.stilt) {
    // What the same home would have without the staircase: say so if the staircase costs a toilet.
    const bare: Shape = { ...shape, outside: false };
    let alt: Draft | null = null;
    for (const t of trials) {
      alt = attempt(ctx, bare, t);
      if (alt) break;
    }
    if (alt && alt.tpl.toilets > tpl.toilets) notes.push("The staircase to the terrace takes 2 ft of depth from the house. Without it there would be room for an attached toilet as well: switch the staircase off to see that plan.");
  }
  if (input.parking === "car" && shape.parking !== "car") {
    notes.push(
      shape.stilt
        ? "The car does not fit under this stilt floor beside the staircase; two-wheeler parking is drawn."
        : `A car on the ground needs ${CAR_FRONT} ft of open space in front (a ${ftIn(CAR_BAY[1])} bay just inside the gate and a 3 ft walk to the door), and this plot cannot spare that and keep the home. Two-wheeler parking is drawn; a stilt floor would take the car under the house.`,
    );
  }
  if (!trial.strict) notes.push("No layout on this plot keeps the kitchen, store and utility wholly out of the central ninth. The closest one is drawn, and what reaches the centre is listed in the checks.");
  const open: Record<Side, number> = { N: r3(house.y), S: r3(ns - house.y - house.h), W: r3(house.x), E: r3(ew - house.x - house.w) };
  const keptNorth = open.N >= open.S + 0.25;
  const keptEast = open.E >= open.W + 0.25;
  if (trial.mode !== "vastu" && trial.mode !== "given") {
    const lost: string[] = [];
    if (!keptNorth) lost.push("more open space on the north than on the south");
    if (!keptEast) lost.push("more open space on the east than on the west");
    const kept = keptNorth && !keptEast ? " The north is still kept more open than the south." : keptEast && !keptNorth ? " The east is still kept more open than the west." : "";
    if (lost.length) notes.push(`This plot is too small to keep ${lost.join(" and ")} and still fit the home, so the smallest open ${lost.length === 2 ? "spaces are" : "space is"} used there.${kept}`);
  }
  if (trial.mode !== "legal" && trial.mode !== "given" && !shape.inside) {
    // What the bare legal open spaces would have allowed: say so if it is more than what is drawn.
    const alt = attempt(ctx, shape, { strict: trial.strict, mode: "legal" });
    const sides = keptNorth && keptEast ? "the north and east stay more open than the south and west" : keptNorth ? "the north stays more open than the south" : "the east stays more open than the west";
    if (alt && alt.tpl.toilets > tpl.toilets) notes.push(`With the smallest legal open spaces there would be room for an attached toilet as well. It is left out so that ${sides}.`);
  }
  if (shape.parking === "car" && !shape.stilt && !shape.inside) {
    // What the same home would keep with two-wheelers in place of the car: say so, so that the stricter plan is not hidden.
    const bikes: Shape = { ...shape, parking: "bike" };
    let alt: Draft | null = null;
    for (const t of trials) {
      alt = attempt(ctx, bikes, t);
      if (alt) break;
    }
    if (alt) {
      const gains: string[] = [];
      if (alt.trial.strict && !trial.strict) gains.push("the kitchen and the stores stay out of the centre of the house");
      const altNorth = alt.house.y >= ns - alt.house.y - alt.house.h + 0.25;
      const altEast = ew - alt.house.x - alt.house.w >= alt.house.x + 0.25;
      if (altNorth && !keptNorth) gains.push("the north stays more open than the south");
      if (altEast && !keptEast) gains.push("the east stays more open than the west");
      if (alt.tpl.toilets > tpl.toilets) gains.push("there is room for an attached toilet");
      if (!alt.storey.poojaShelf && draft.storey.poojaShelf) gains.push("the pooja gets a room of its own");
      if (gains.length) {
        const list = gains.length === 1 ? gains[0] : `${gains.slice(0, -1).join(", ")} and ${gains[gains.length - 1]}`;
        notes.push(`The car on the ground costs this plan something. With two-wheelers in its place, ${list}. Switch the parking to two-wheelers to see that plan, or choose a stilt floor to keep the car under the house.`);
      }
    }
  }
  if (draft.frontRaised) notes.push(`The open space in front was raised from ${ftIn(draft.frontRaised[0])} to ${ftIn(draft.frontRaised[1])} to make room for ${shape.parking === "car" && !shape.stilt ? "the car" : "the staircase"}.`);
  if (draft.storey.poojaShelf) notes.push("The hall is small, so the pooja is a shelf on the east wall at the north-east corner of the hall, not a separate room.");
  notes.push(...draft.site.notes);

  /* 4. The plan. */
  const plan: Plan = {
    ok: true,
    input,
    plot,
    house,
    setbacks: open,
    bhk: shape.bhk,
    mode: shape.duplex ? "duplex" : "separate",
    stilt: shape.stilt,
    parking: shape.parking,
    template: tpl.label,
    homes: homesOf(shape),
    floorBhk: shape.floors,
    setbackMode: trial.mode,
    relaxed: !trial.strict,
    outsideStair: shape.outside,
    poojaShelf: Boolean(draft.storey.poojaShelf),
    floors: stackFloors(draft),
    site: draft.site.items,
    gate: draft.site.gate,
    carGate: draft.site.carGate,
    notes,
    checks: [],
  };
  const bayRoom = shape.inside ? draft.storey.rooms.find((r) => r.type === "parking") : undefined;
  if (bayRoom) plan.bay = { width: bayRoom.clearW, depth: bayRoom.clearH, asked: input.bayWidth ?? BAY_ASK, zone: bayRoom.zone };
  plan.checks = runChecks(plan);
  return plan;
}
