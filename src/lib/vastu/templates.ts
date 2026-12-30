// Floor-plan templates. Each one is a slicing tree (see layout.ts) built for a house W wide (east–west) and H deep
// (north–south), plus the list of doors between its rooms. Four families cover the four facings:
//   A   deep houses: a west band (bedroom, toilets, master bedroom) beside the living room, dining and kitchen.
//       Door on any side: a south door enters through a foyer between the master bedroom and the kitchen, a west door
//       through a foyer in the west band.
//   B   wide, shallow houses: toilets and hall on the north, bedrooms and kitchen along the south. Door north, east or south.
//   WB  wide west-facing houses: toilet, entrance foyer and master bedroom down the west side; hall, bedrooms and kitchen beside them.
//   D   wide houses on two floors (a duplex): toilet, staircase and store down the west side.
// In every family the kitchen is the south-east room, the main bedroom is in the south-west or south, the pooja is the
// north-east corner of the hall, and toilets and staircases stay on the west or south side, clear of the central ninth of the house.

import { ceilG, col, distribute, floorG, leaf, minSize, row, type Leaf, type LNode } from "./layout";
import { doorCentreRange } from "./rules";
import type { Facing, RoomType } from "./types";

/** Outer walls are 9 in thick, inner walls 4.5 in. */
export const EXT = 0.75;
export const INT = 0.375;
export const HALF = INT / 2;
/** Wall allowance of a room that has one outer and one inner wall across a dimension. */
export const EDGE = EXT + HALF;
export const MAIN_DOOR = 3.5;
export const DOOR_W = 3;
export const TOILET_DOOR = 2.5;
export const POOJA = 4.5;
export const FOYER = 4.25;
/** Smallest gap between the frame of the main door and the corner of its room. */
export const JOINT = 0.05;
/**
 * Inside staircase: 21 steps of 6 in for a 10 ft 6 in floor, in two flights of 1.0 m: ten treads of 10 in in the
 * longer flight and a landing as deep as the flight is wide.
 * STAIR_IN is the width between two inner walls, STAIR_OUT against an outer wall.
 */
export const STAIR_IN = 7;
export const STAIR_OUT = 7.5;
/** Entered at its north end, landing at the south end. The tight size is for a house too shallow for the full one. */
export const STAIR_L = 12.5;
export const STAIR_L_TIGHT = 12.25;
/** Entered from the side, so it has a landing at both ends; the longer size is for a staircase that ends at an outer wall. */
export const STAIR_LONG = 15.5;
export const STAIR_LONG_END = 16;
/** Outside staircase (dog-leg) in the front yard: length along the house wall, and depth. */
export const BLOCK_L = 12.25;
export const BLOCK_D = 6.75;

/**
 * Clear floor areas aimed for, in sq ft. The Code asks for one habitable room of 9.5 sq m (the hall is that room) and
 * 7.5 sq m for the others, 5.0 sq m for a kitchen and 2.8 sq m for a combined bath and WC.
 */
export const AREA = { master: 92, bed: 81, kitchen: 54, toilet: 30.2 };
/** A kitchen is at least 7 ft wide, walls included (1.8 m clear). Open floor beside it is at least 4'6" wide. */
export const KITCHEN_MIN = 7;
export const NOOK_MIN = 4.5;

/** Smallest depth, walls included, that gives `area` clear in a room `w` wide. */
const need = (area: number, w: number, wallsW = EDGE, wallsH = EDGE) => ceilG(area / (w - wallsW) + wallsH);

/** Nearest and farthest the centre of the main door can be from the start of a foyer. */
const C_LO = HALF + JOINT + MAIN_DOOR / 2;
const C_HI = FOYER - C_LO;

export interface Link {
  a: string;
  /** One room, or several separated by "|": the first that shares a wall with `a` is used. */
  b: string;
  /** "main": the entrance of a home that is reached from a stair lobby inside the building. */
  kind?: "door" | "opening" | "main";
  w?: number;
  at?: "start" | "end" | "mid";
  /** The room the leaf swings into (default: `a`). */
  into?: string;
}

export interface Template {
  /** "P": a car bay inside the ground floor with the common staircase behind it (bay.ts). */
  family: "A" | "B" | "WB" | "D" | "P";
  /** Short description for the page, e.g. "Deep plan, two toilets". */
  label: string;
  tree: LNode;
  /** The room that holds the main door; null on the upper floor of a duplex. */
  entry: string | null;
  links: Link[];
  /** The room whose north-east corner carries the pooja. */
  pooja: string | null;
  /** The inside staircase: `long` when it is entered from the side and has a landing at both ends. */
  stair: { id: string; long: boolean } | null;
  /** The covered car bay on the road side, when the plan has one. */
  bay?: string;
  beds: number;
  toilets: number;
}

export interface TplOpts {
  bhk: number;
  door: Facing;
  /** An inside staircase joins two floors into one home. */
  duplex: boolean;
  /** The upper floor of a duplex. */
  upper?: boolean;
  /** Feet at the start of the front wall (its west or north end) that the main door must keep clear of: an outside staircase. */
  clearStart?: number;
  /** The same at the end of the front wall. */
  clearEnd?: number;
  /** Last resort on a small plot: let the kitchen, a store or a bedroom reach into the central ninth (it is reported). */
  relaxed?: boolean;
}

type Relabel = Record<string, { id?: string; type: RoomType; name: string; group?: string; of?: string }>;

/** A copy of the tree with some leaves renamed: same sizes, so both floors of a duplex line up. */
function relabel(n: LNode, map: Relabel): LNode {
  if (n.kind !== "leaf") return { ...n, kids: n.kids.map((k) => relabel(k, map)) };
  const m = map[n.id];
  if (!m) return n;
  const out: Leaf = { ...n, id: m.id ?? n.id, type: m.type, name: m.name, group: m.group, of: m.of };
  return out;
}

const fits = (tree: LNode, W: number, H: number) => {
  const [w, h] = minSize(tree);
  return w <= W + 1e-6 && h <= H + 1e-6;
};

/** Widths a row of cells gets when laid out in `total` feet. */
function widths(total: number, cells: LNode[]): number[] {
  return distribute(
    total,
    cells.map((k) => {
      const m = minSize(k)[0];
      return { min: k.fix ?? m, max: k.fix ?? Math.max(m, k.max?.[0] ?? Infinity), flex: k.fix != null ? 0 : (k.flex?.[0] ?? 1), absorb: Boolean(k.absorb) };
    }),
  );
}

/**
 * South wall: the places an entrance foyer may start (feet from the west end, nearest and farthest) so that a door with
 * its centre in the good band fits inside the foyer and clears `clearStart` feet at the west end.
 */
export function southFoyerRange(W: number, clearStart = 0): [number, number] | null {
  const band = doorCentreRange("S", W, MAIN_DOOR);
  if (!band) return null;
  const first = clearStart > 0 ? clearStart + 0.1 + MAIN_DOOR / 2 : 0;
  if (first > band[1] + 1e-9) return null;
  const lo = ceilG(Math.max(band[0], first) - C_HI);
  const hi = floorG(band[1] - C_LO);
  return lo <= hi + 1e-9 ? [lo, hi] : null;
}

/** West wall: the same, measured from the north end, keeping `clearEnd` feet free at the south end. */
export function westFoyerRange(H: number, clearEnd = 0): [number, number] | null {
  const band = doorCentreRange("W", H, MAIN_DOOR);
  if (!band) return null;
  const last = clearEnd > 0 ? H - clearEnd - 0.1 - MAIN_DOOR / 2 : Infinity;
  if (band[0] > last + 1e-9) return null;
  const lo = ceilG(band[0] - C_HI);
  const hi = floorG(Math.min(band[1], last) - C_LO);
  return lo <= hi + 1e-9 ? [lo, hi] : null;
}

/** Depth a hall needs for a door on the east wall: the door clears the pooja corner and has its centre in the good band. */
const eastHallMin = (H: number) => ceilG(Math.max(doorCentreRange("E", H, MAIN_DOOR)?.[0] ?? H, POOJA + C_LO) + C_LO);

const lobbyLeaf = (id: string, w: number, h: number) => leaf(id, "passage", "Lobby", w, h, { group: "hall" });

/* ------------------------------------------------------------------ family A */

function tplA(W: number, H: number, o: TplOpts, toilets: 1 | 2, deep3 = false, stairPref: "S" | "W" = "S"): Template | null {
  const door = o.door;
  const three = o.bhk >= 3 && !o.duplex;
  if (deep3 && (!three || door === "W")) return null;
  const twoBeds = o.bhk >= 2;
  const wbWant = W >= 34 ? 13 : W >= 30 ? 12 : 11;
  // North door: the living room starts where the west band ends, and the door's centre must not pass the good band.
  const northBand = doorCentreRange("N", W, MAIN_DOOR);
  if (door === "N" && !northBand) return null;
  const northLimit = floorG((northBand?.[1] ?? W) - C_LO);
  const sRange = door === "S" ? southFoyerRange(W, o.clearStart) : null;
  const wRange = door === "W" ? westFoyerRange(H, o.clearEnd) : null;
  if ((door === "S" && !sRange) || (door === "W" && !wRange)) return null;
  // A short house: the south row cannot stop short of the middle third. Then only the kitchen, kept inside the eastern
  // third, and open floor go in it, and the hall above is one room.
  const lowRow = !o.duplex && floorG(H / 3) < 9.5;
  const kMax = Math.max(KITCHEN_MIN, floorG(W / 3));

  // Where the inside staircase of a duplex goes: the middle of the south side, or the middle of the west side.
  let stairAt: "S" | "W" | null = null;
  const sLen = H / 3 >= STAIR_L - 1e-6 ? STAIR_L : STAIR_L_TIGHT;
  if (o.duplex) {
    const southClear = H / 3 >= sLen - 1e-6;
    const southOk = southClear && (door === "S" ? Boolean(sRange && sRange[1] - STAIR_IN >= 9 && sRange[0] - STAIR_IN <= 15) : floorG(W - STAIR_IN - KITCHEN_MIN) >= 9);
    const westOk = door !== "W" && STAIR_OUT <= W / 3 + 1e-6;
    if (stairPref === "W" ? !westOk : !southOk) return null;
    stairAt = stairPref;
  }
  // Beside a staircase on the west side runs a passage: 3'9" wide, or 3'3" where a north door leaves no more.
  const passage = stairAt === "W" && door === "N" && northLimit < STAIR_OUT + 3.75 - 1e-6 ? 3.25 : 3.75;
  const bandMin = stairAt === "W" ? STAIR_OUT + passage : o.duplex ? 9 : 9.5;
  let wb = wbWant;
  let sCell = 0;
  let fs = 0;
  if (door === "S") {
    const lo = sRange![0];
    // The foyer may start no further east than leaves the kitchen its 7 ft.
    const hi = Math.min(sRange![1], floorG(W - FOYER - KITCHEN_MIN));
    if (hi < lo - 1e-6) return null;
    if (stairAt === "S") {
      fs = Math.min(hi, Math.max(lo, wbWant + STAIR_IN));
      wb = fs - STAIR_IN;
      sCell = STAIR_IN;
    } else if (three && !deep3) {
      // Bedroom 3 sits between the west band and the foyer.
      wb = Math.min(wbWant, hi - 10);
      if (wb < bandMin) return null;
      fs = Math.max(lo, wb + 10);
      sCell = fs - wb;
      if (sCell > 13) {
        sCell = 13;
        wb = fs - 13;
      }
    } else {
      const want = Math.max(wbWant, bandMin);
      // In a short house the foyer goes far enough east to keep the kitchen inside the eastern third.
      const first = lowRow ? Math.min(hi, Math.max(lo, ceilG(W - FOYER - kMax))) : lo;
      if (!lowRow && hi - want >= 4.5 - 1e-6) {
        fs = Math.max(first, want + 4.5);
        wb = want;
        sCell = fs - wb;
        if (sCell > 7.5) {
          sCell = 7.5;
          wb = fs - 7.5;
        }
      } else {
        fs = Math.min(hi, Math.max(first, want));
        wb = fs;
      }
    }
    if (wb > 15.5 || wb < bandMin - 1e-6) return null;
  } else {
    wb = door === "N" ? Math.min(wbWant, northLimit) : Math.min(wbWant, floorG(W - 8.5));
    if (stairAt === "S") wb = Math.min(wb, floorG(W - STAIR_IN - KITCHEN_MIN));
    if (stairAt === "W") wb = Math.max(wb, bandMin);
    if (door === "N" && wb > northLimit + 1e-6) return null;
    if (wb < bandMin - 1e-6) return null;
  }

  // Toilets sit against the west wall, inside the western third of the house.
  const tw = Math.min(7, floorG(W / 3), floorG(wb - 3.75));
  if (tw < 5) return null;
  const td = ceilG(AREA.toilet / (tw - EDGE) + INT);
  const stripD = stairAt === "W" ? STAIR_LONG : toilets === 2 ? 2 * td : td;

  // West door: the first room is as deep as the foyer is far from the north wall; the master bedroom takes what is
  // left below the foyer and the toilets, and the band is widened to keep the bedroom's area. In a deep house the
  // common toilet goes above the foyer with the bedroom, and only the attached toilet stays below it.
  let fy = 0;
  let splitToilets = false;
  if (door === "W") {
    const [lo, hi] = wRange!;
    const firstMin = twoBeds || o.duplex ? Math.max(9.5, need(AREA.bed, wb)) : 6;
    fy = Math.min(hi, Math.max(lo, firstMin));
    if (fy < firstMin - 1e-6) return null;
    splitToilets = (twoBeds || o.duplex) && fy - td >= firstMin - 1e-6 && fy > 14;
    if (!splitToilets && fy > 16) return null;
    const md = H - fy - FOYER - (splitToilets ? (toilets === 2 ? td : 0) : stripD);
    if (md < 9.5) return null;
    wb = Math.max(wb, ceilG(AREA.master / (md - EDGE) + EDGE));
    if (wb > 14.5) return null;
  }
  const e = W - wb;
  if (e < 8.5) return null;
  // The toilet next to the master bedroom must stay in the west zone, not the south-west: the bedroom below it is
  // deep enough to push the toilet's middle above the southern third.
  const masterD = Math.max(10.5, need(AREA.master, wb), stairAt === "W" ? 0 : ceilG(H / 3 - td / 2 + 0.25));
  const bedD = Math.max(9.5, need(AREA.bed, wb));

  /* --- the west band --- */
  const toiletStrip = (id: string, lobbyId: string, name: string, of?: string) =>
    row([leaf(id, "toilet", name, tw, td, { of }), lobbyLeaf(lobbyId, wb - tw, td)], { fix: td });
  const bothToilets = row(
    [col([leaf("tc", "toilet", "Common toilet", tw, td), leaf("ta", "toilet", "Attached toilet", tw, td, { of: "master" })]), lobbyLeaf("lobby", wb - tw, 2 * td)],
    { fix: 2 * td },
  );
  const strip = toilets === 2 ? bothToilets : toiletStrip("tc", "lobby", "Toilet");
  const master = leaf("master", "master", "Master bedroom", wb, masterD, { absorb: true });
  const nwBed = (fix?: number) => leaf("nw", "bed", "Bedroom 2", wb, bedD, fix ? { fix } : { max: [Infinity, 13.5] });
  // A utility room is kept out of the central ninth: no deeper than a third of the house unless the rule is relaxed.
  const nwCap = o.relaxed ? 9 : Math.max(6, Math.min(9, floorG(H / 3)));
  const nwUtil = (fix?: number) => leaf("nw", "utility", "Utility and store", wb, 6, fix ? { fix } : { max: [Infinity, nwCap] });
  let bandKids: (LNode | null)[];
  let bandStore: Leaf | null = null;
  if (stairAt === "W") {
    // The toilet above the staircase is 6'6" square. In a house too shallow for that it is as wide as the staircase
    // and only as deep as its area needs, and the space beside it is a wash place.
    const wideT = Math.min(STAIR_OUT, floorG(W / 3));
    const tight = H - STAIR_LONG - masterD < 6.5 - 1e-6 && wideT > 6.5 && wb - wideT >= 3.25 - 1e-6;
    const tcW = tight ? wideT : 6.5;
    const tcD = tight ? need(AREA.toilet, tcW) : 6.5;
    bandKids = [
      row([leaf("tc", "toilet", "Toilet", tcW, tcD, { fix: tcW }), leaf("nw", "utility", tight ? "Wash" : "Wash and utility", wb - tcW, tcD)], { max: [Infinity, 9] }),
      row([leaf("stair", "stair", "Staircase", STAIR_OUT, STAIR_LONG, { fix: STAIR_OUT }), lobbyLeaf("lobby", wb - STAIR_OUT, STAIR_LONG)], { fix: STAIR_LONG }),
      master,
    ];
  } else if (door === "W" && splitToilets) {
    bandKids = [
      nwBed(fy - td),
      toiletStrip("tc", "lobby", toilets === 2 ? "Common toilet" : "Toilet"),
      leaf("foyer", "foyer", "Entrance foyer", wb, FOYER, { fix: FOYER, group: "hall" }),
      toilets === 2 ? toiletStrip("ta", "lobby2", "Attached toilet", "master") : null,
      master,
    ];
  } else if (door === "W") {
    const first = twoBeds || o.duplex ? nwBed(fy) : nwUtil(fy);
    bandKids = [first, leaf("foyer", "foyer", "Entrance foyer", wb, FOYER, { fix: FOYER, group: "hall" }), strip, master];
  } else if (deep3) {
    bandKids = [
      nwBed(),
      toiletStrip("tc", "lobby", "Common toilet"),
      leaf("bed3", "bed", "Bedroom 3", wb, bedD, { max: [Infinity, 13.5] }),
      toiletStrip("ta", "lobby2", "Attached toilet", "master"),
      master,
    ];
  } else {
    // The plain band: a room at the north end, the toilets, the master bedroom. Both rooms stop at the edge of the
    // middle third of the house, so that only the lobby beside the toilets, which is open floor, lies in the centre.
    // Depth left over goes to a store between the toilets, or makes the toilets a little deeper.
    const third = floorG(H / 3);
    const isBed = twoBeds || o.duplex;
    const firstMin = isBed ? bedD : 6;
    const firstMax = isBed ? Math.max(bedD, Math.min(13.5, third)) : nwCap;
    const masterMax = Math.max(masterD, Math.min(14.5, third));
    const stripMin = toilets === 2 ? 2 * td : td;
    const firstD = Math.min(firstMax, Math.max(firstMin, H - stripMin - masterMax));
    const masterNow = Math.min(masterMax, H - stripMin - firstD);
    if (masterNow < masterD - 1e-6) return null;
    const extra = H - firstD - masterNow - stripMin;
    if (extra > 9 + 1e-6) return null;
    const depth = stripMin + extra;
    let stripNode: LNode = strip;
    if (extra >= 3.25 - 1e-6) {
      bandStore = leaf("wstore", "store", "Store", tw, extra, { fix: extra });
      const kids: LNode[] = [leaf("tc", "toilet", toilets === 2 ? "Common toilet" : "Toilet", tw, td, { fix: td }), bandStore];
      if (toilets === 2) kids.push(leaf("ta", "toilet", "Attached toilet", tw, td, { fix: td, of: "master" }));
      stripNode = row([col(kids), lobbyLeaf("lobby", wb - tw, depth)], { fix: depth });
    } else if (extra > 1e-6) {
      const first = toilets === 2 ? td + floorG(extra / 2) : depth;
      const kids: LNode[] = [leaf("tc", "toilet", toilets === 2 ? "Common toilet" : "Toilet", tw, td, { fix: first })];
      if (toilets === 2) kids.push(leaf("ta", "toilet", "Attached toilet", tw, td, { fix: depth - first, of: "master" }));
      stripNode = row([col(kids), lobbyLeaf("lobby", wb - tw, depth)], { fix: depth });
    }
    bandKids = [isBed ? nwBed(firstD) : nwUtil(firstD), stripNode, leaf("master", "master", "Master bedroom", wb, masterD, { fix: masterNow })];
  }
  const band = col(bandKids, { fix: wb });

  /* --- the east part: living room, dining, and the south row with the kitchen --- */
  const livingMin = door === "E" ? Math.max(10, eastHallMin(H)) : 10;
  const cells: LNode[] = [];
  let hasStore = false;
  let hasBed3 = false;
  let nookW = 0;
  let used = 0;
  const addStore = (w: number, fixed: boolean) => {
    hasStore = true;
    cells.push(leaf("store", "store", "Store", fixed ? w : 4.5, 8, fixed ? { fix: w } : { flex: [0.5, 1], max: [Math.max(4.5, w), Infinity] }));
    used += fixed ? w : 4.5;
  };
  let kitchen: Leaf = leaf("kitchen", "kitchen", "Kitchen", KITCHEN_MIN, 8, { absorb: true });
  if (door === "S") {
    if (stairAt === "S") cells.push(leaf("stair", "stair", "Staircase", STAIR_IN, sLen, { fix: STAIR_IN }));
    else if (three && !deep3) {
      hasBed3 = true;
      cells.push(leaf("bed3", "bed", "Bedroom 3", sCell, 10, { fix: sCell }));
    } else if (sCell > 0) addStore(sCell, true);
    cells.push(leaf("foyer", "foyer", "Entrance foyer", FOYER, 8, { fix: FOYER, group: "hall" }));
    used = fs - wb + FOYER;
  } else {
    if (stairAt === "S") {
      cells.push(leaf("stair", "stair", "Staircase", STAIR_IN, sLen, { fix: STAIR_IN }));
      used += STAIR_IN;
    }
    if (three && !deep3) {
      if (e - used < 17) return null;
      hasBed3 = true;
      const spare = lowRow && e - used - 13 - kMax < NOOK_MIN;
      cells.push(leaf("bed3", "bed", "Bedroom 3", 10, 10, spare ? { absorb: true } : { max: [13, Infinity] }));
      if (spare) kitchen = leaf("kitchen", "kitchen", "Kitchen", KITCHEN_MIN, 8, { max: [kMax, Infinity] });
      used += 10;
    }
    if (lowRow) {
      // Open floor between the rooms and the kitchen: the kitchen is entered from it, through its west wall.
      const rest = e - used - (hasBed3 ? 3 : 0) - kMax;
      if (rest >= NOOK_MIN - 1e-6 && kitchen.absorb) {
        nookW = rest;
        const dines = nookW >= 6.5;
        cells.push(leaf("nook", dines ? "dining" : "passage", dines ? "Dining" : "Lobby", NOOK_MIN, 8, { group: "hall", absorb: true, flex: [0, 1] }));
        kitchen = leaf("kitchen", "kitchen", "Kitchen", KITCHEN_MIN, 8, { max: [kMax, Infinity] });
        used += NOOK_MIN;
      }
    } else if (stairAt !== "S" && e - used >= 11.5) {
      // A store when there is width to spare; it grows so that the kitchen stays near 10 ft.
      addStore(Math.min(7.5, e - used - 9.5), false);
    }
  }
  if (e - used < KITCHEN_MIN - 1e-6) return null;
  cells.push(kitchen);
  const cellW = widths(e, cells);
  const kw = cellW[cellW.length - 1];
  // A store, a staircase or a kitchen that reaches into the middle third must stop short of the centre of the house.
  const sensitive = hasStore || stairAt === "S" || kw > W / 3 + 1e-6;
  const bed3W = hasBed3 ? cellW[cells.findIndex((c) => c.kind === "leaf" && c.id === "bed3")] : 0;
  const rowMin = Math.max(8.5, need(AREA.kitchen, Math.min(kw, 9)), hasBed3 ? need(AREA.bed, bed3W, INT, EDGE) : 0, stairAt === "S" ? sLen : 0);
  // The row stops at the edge of the middle third wherever its rooms allow, so that nothing in it reaches the centre.
  const rowThird = Math.min(13, floorG(H / 3));
  const rowMax = stairAt === "S" ? sLen : sensitive && !o.relaxed ? rowThird : Math.max(rowMin, rowThird);
  if (rowMin > rowMax + 1e-6) return null;
  // Two stores in one house: the one between the toilets is the dressing room.
  if (bandStore && hasStore) bandStore.name = "Dressing";
  // Living room and dining are two parts of one hall when the house is deep enough for both.
  const split = !lowRow && H - rowMin >= livingMin + 7 - 1e-6;
  if (o.duplex && !split) return null;
  const hallId = split ? "dining" : "living";
  const east = split
    ? col(
        [
          leaf("living", "living", "Living room", 8.5, livingMin, { group: "hall", flex: [1, 2] }),
          leaf("dining", "dining", "Dining", 8.5, 7, { group: "hall", flex: [1, 1.2] }),
          row(cells, { min: [0, rowMin], max: [Infinity, rowMax], flex: [1, 0.5] }),
        ],
        { absorb: true },
      )
    : col(
        [
          leaf("living", "living", nookW >= 6.5 ? "Living room" : "Living and dining hall", 8.5, Math.max(livingMin, 9.5), { group: "hall", absorb: true }),
          row(cells, lowRow ? { fix: rowMin } : { min: [0, rowMin], max: [Infinity, rowMax], flex: [1, 0.35] }),
        ],
        { absorb: true },
      );
  let tree: LNode = row([band, east]);
  if (!fits(tree, W, H)) return null;

  /* --- doors --- */
  const links: Link[] = [];
  if (stairAt === "W") {
    links.push({ a: "tc", b: "nw", w: TOILET_DOOR, at: "end" }, { a: "nw", b: "living|lobby", w: TOILET_DOOR, at: "end" });
    links.push({ a: "stair", b: "lobby", kind: "opening", w: 3, at: "start" }, { a: "master", b: "lobby" });
  } else if (deep3) {
    links.push({ a: "nw", b: "lobby" }, { a: "tc", b: "lobby", w: TOILET_DOOR }, { a: "bed3", b: "lobby", at: "end" });
    links.push({ a: "master", b: "lobby2" }, { a: "ta", b: "master", w: TOILET_DOOR, at: "end" });
  } else if (door === "W" && splitToilets) {
    links.push({ a: "nw", b: "lobby" }, { a: "tc", b: "lobby", w: TOILET_DOOR });
    if (toilets === 2) links.push({ a: "master", b: "lobby2" }, { a: "ta", b: "master", w: TOILET_DOOR, at: "end" });
    else links.push({ a: "master", b: "foyer", at: "end" });
  } else {
    links.push({ a: "nw", b: door === "W" ? "foyer" : "lobby", at: door === "W" ? "end" : "start" }, { a: "tc", b: "lobby", w: TOILET_DOOR });
    if (toilets === 2) links.push({ a: "ta", b: "master", w: TOILET_DOOR, at: "end" });
    links.push({ a: "master", b: "lobby" });
    if (bandStore) links.push({ a: "wstore", b: "lobby", w: TOILET_DOOR });
  }
  const toiletCount = stairAt === "W" ? 1 : deep3 ? 2 : toilets;
  const label = `Deep plan${stairAt ? ", staircase inside" : ""}, ${toiletCount === 2 ? "two toilets" : "one toilet"}`;
  const stair = stairAt ? { id: "stair", long: stairAt === "W" } : null;
  const stairLink: Link = { a: "stair", b: o.upper ? "lounge" : hallId, kind: "opening", w: STAIR_IN - INT - 0.4, at: "mid" };

  if (o.duplex && o.upper) {
    // Upstairs: the owner's bedroom over the south-west, a lounge over the dining, an open terrace over the living room.
    const thirdBed = o.bhk >= 3;
    const neBed = thirdBed && stairAt === "W";
    const map: Relabel = {
      living: neBed ? { id: "bedNE", type: "bed", name: "Bedroom 3" } : { id: "terrace", type: "terrace", name: "Open terrace" },
      dining: { id: "lounge", type: "lounge", name: "Family lounge", group: "hall" },
      kitchen: thirdBed || stairAt === "W" ? { id: "study", type: "study", name: "Study" } : { id: "util2", type: "utility", name: "Utility" },
      store: { id: "ta", type: "toilet", name: "Attached toilet", of: "master" },
      foyer: { id: "pass", type: "passage", name: "Passage", group: "hall" },
    };
    if (stairAt === "S") map.nw = thirdBed ? { type: "bed", name: "Bedroom 3" } : { type: "study", name: "Study" };
    tree = relabel(tree, map);
    if (stairAt === "S") links.push(stairLink);
    links.push(neBed ? { a: "bedNE", b: "lounge" } : { a: "terrace", b: "lounge", into: "lounge" });
    links.push({ a: thirdBed || stairAt === "W" ? "study" : "util2", b: "lounge", at: "start" });
    if (hasStore) links.push({ a: "ta", b: "master", w: TOILET_DOOR, at: "end" });
    const beds = 1 + (stairAt === "S" && thirdBed ? 1 : 0) + (neBed ? 1 : 0);
    return { family: "A", label, tree, entry: null, links, pooja: null, stair, beds, toilets: toiletCount + (hasStore ? 1 : 0) };
  }
  if (stairAt === "S") links.push(stairLink);
  links.push({ a: "kitchen", b: nookW > 0 ? "nook" : hallId, kind: "opening", w: 3.25, at: "start" });
  if (hasStore) links.push({ a: "store", b: hallId, w: TOILET_DOOR });
  if (hasBed3) links.push({ a: "bed3", b: hallId });
  let beds = 1 + (twoBeds ? 1 : 0) + (three ? 1 : 0);
  if (o.duplex) {
    // Ground floor of a duplex: one bedroom; the north-west room is for washing and storage.
    const map: Relabel = { master: { type: "master", name: "Bedroom (ground floor)" } };
    if (stairAt === "S") map.nw = { type: "utility", name: "Utility and store" };
    tree = relabel(tree, map);
    beds = 1;
  }
  return { family: "A", label, tree, entry: door === "S" || door === "W" ? "foyer" : "living", links, pooja: "living", stair, beds, toilets: toiletCount };
}

/* ------------------------------------------------------------------ family B */

function tplB(W: number, H: number, o: TplOpts, toilets: 1 | 2): Template | null {
  if (o.duplex || o.door === "W") return null;
  const south = o.door === "S";
  const bhk = Math.min(3, o.bhk);
  // The toilet block is kept inside the western third so that it never reaches the centre of the house.
  const bw = Math.min(7.5, floorG(W / 3));
  if (bw < 5) return null;
  const td = need(AREA.toilet, bw);
  const mMin = Math.max(bhk === 1 ? 9.5 : 11, bw + 3.75);
  const kMin = bhk >= 3 ? 9 : bhk === 2 ? 7.5 : KITCHEN_MIN;
  // The kitchen stays inside the eastern third, so that it never reaches the centre either.
  const kCap = Math.max(kMin, Math.min(11, floorG(W / 3)));
  const lowRow = floorG(H / 3) < 9.5;
  const cells: Leaf[] = [];
  let hasStore = false;
  let hasNook = false;
  if (south) {
    const range = southFoyerRange(W, o.clearStart);
    if (!range || bhk >= 3) return null;
    const lo = range[0];
    const hi = Math.min(range[1], floorG(W - FOYER - KITCHEN_MIN));
    if (hi < lo - 1e-6) return null;
    // The foyer goes as far east as the kitchen's cap asks, so that the bedrooms take the width.
    const east = Math.min(hi, Math.max(lo, ceilG(W - FOYER - kCap)));
    let fs: number;
    if (bhk === 2) {
      // The master bedroom and bedroom 2 share the wall west of the foyer.
      let m = mMin;
      let b2 = 10;
      if (hi < m + b2 - 1e-6) {
        if (!o.relaxed) return null;
        m = Math.max(9.5, bw + 3.75);
        b2 = 8.75;
        if (hi < m + b2 - 1e-6) return null;
      }
      fs = Math.min(Math.max(east, m + b2), 16 + 13);
      const b2w = Math.min(13, b2 + floorG((fs - m - b2) * 0.45));
      if (fs - b2w > 16) return null;
      cells.push(leaf("master", "master", "Master bedroom", fs - b2w, 9, { fix: fs - b2w }), leaf("bed2", "bed", "Bedroom 2", b2w, 9, { fix: b2w }));
    } else {
      if (hi < mMin - 1e-6) return null;
      fs = Math.max(east, mMin);
      // A store beside the bedroom only in a house deep enough for the row to stay clear of the centre.
      const sw = !lowRow && fs - mMin >= 4.5 - 1e-6 ? Math.min(7, fs - mMin) : 0;
      if (fs - sw > 16) fs = Math.max(lo, mMin, Math.min(fs, 16 + sw));
      if (fs - sw > 16) return null;
      cells.push(leaf("master", "master", "Master bedroom", fs - sw, 9, { fix: fs - sw }));
      if (sw > 0) {
        hasStore = true;
        cells.push(leaf("store", "store", "Store", sw, 9, { fix: sw }));
      }
    }
    if (W - fs - FOYER < KITCHEN_MIN - 1e-6) return null;
    cells.push(leaf("foyer", "foyer", "Entrance foyer", FOYER, 9, { fix: FOYER, group: "hall" }));
    cells.push(leaf("kitchen", "kitchen", "Kitchen", KITCHEN_MIN, 9, { absorb: true }));
  } else {
    const beds: Leaf[] = [leaf("master", "master", "Master bedroom", mMin, 9, { max: [14.5, Infinity] })];
    if (bhk >= 2) beds.push(leaf("bed2", "bed", "Bedroom 2", 10, 9, { max: [13, Infinity] }));
    if (bhk >= 3) beds.push(leaf("bed3", "bed", "Bedroom 3", 10, 9, { max: [13, Infinity] }));
    const bedMin = beds.reduce((sum, c) => sum + c.min[0], 0);
    const bedMax = 14.5 + (bhk >= 2 ? 13 : 0) + (bhk >= 3 ? 13 : 0);
    // Open floor between the bedrooms and the kitchen when the rooms cannot use the whole width: the kitchen is
    // entered from it, through its west wall.
    hasNook = W >= bedMin + NOOK_MIN + kMin - 1e-6 && W > bedMax + kCap - 2;
    cells.push(...beds);
    if (hasNook) {
      const dines = W - bedMax - kCap >= 6.5;
      cells.push(leaf("nook", dines ? "dining" : "passage", dines ? "Dining" : "Lobby", NOOK_MIN, 9, { group: "hall", absorb: true, flex: [0, 1] }));
      cells.push(leaf("kitchen", "kitchen", "Kitchen", kMin, 9, { max: [kCap, Infinity] }));
    } else {
      beds[0].absorb = true;
      cells.push(leaf("kitchen", "kitchen", "Kitchen", kMin, 9, { max: [kCap, Infinity], flex: [0.7, 1] }));
    }
  }
  if (minSize(row(cells))[0] > W + 1e-6) return null;
  // Fix the widths now: the depth of the row follows from them, and a shallow row keeps the bedrooms out of the centre.
  const cw = widths(W, cells);
  let sr = 9.5;
  cells.forEach((c, i) => {
    if (c.id !== "kitchen") c.fix = cw[i];
    const outer = i === 0 || i === cells.length - 1;
    if (c.type === "master") sr = Math.max(sr, need(AREA.master, cw[i], outer ? EDGE : INT, EDGE));
    if (c.type === "bed") sr = Math.max(sr, need(AREA.bed, cw[i], INT, EDGE));
    if (c.type === "kitchen") sr = Math.max(sr, need(AREA.kitchen, Math.min(cw[i], 9), EDGE, EDGE));
  });
  if (sr > 13.5) return null;
  // The hall on the north: deep enough for the door when the door is on the east wall.
  const hallMin = o.door === "E" ? Math.max(9.5, eastHallMin(H)) : 9.5;
  const nr = H - sr;
  const blockMin = toilets === 2 ? 2 * td : td;
  if (nr < Math.max(hallMin, blockMin) - 1e-6) return null;
  const withUtil = nr >= blockMin + 3.25;
  let block: LNode;
  if (toilets === 2)
    block = withUtil
      ? col([leaf("tc", "toilet", "Common toilet", bw, td, { fix: td }), leaf("util", "utility", "Wash and utility", bw, 3.25, { absorb: true }), leaf("ta", "toilet", "Attached toilet", bw, td, { fix: td, of: "master" })], { fix: bw })
      : col([leaf("tc", "toilet", "Common toilet", bw, td), leaf("ta", "toilet", "Attached toilet", bw, td, { of: "master", absorb: true })], { fix: bw });
  else
    block = withUtil
      ? col([leaf("tc", "toilet", "Toilet", bw, td, { max: [Infinity, td + 1] }), leaf("util", "utility", "Wash and utility", bw, 3.25, { absorb: true })], { fix: bw })
      : col([leaf("tc", "toilet", "Toilet", bw, td, { absorb: true })], { fix: bw });
  const hallName = hasNook && cells.some((c) => c.id === "nook" && c.type === "dining") ? "Living room" : "Living and dining hall";
  const hall = leaf("living", "living", hallName, 9, hallMin, { group: "hall", absorb: true });
  // The south row grows only as far as the edge of the central ninth.
  const rowCap = Math.max(sr, floorG(H / 3));
  const tree = col([row([block, hall], { absorb: true }), row(cells, { min: [0, sr], max: [Infinity, rowCap], flex: [1, 0.35] })]);
  if (!fits(tree, W, H)) return null;

  const links: Link[] = [];
  if (toilets === 2) {
    links.push({ a: "tc", b: "living", w: TOILET_DOOR, at: "start" }, { a: "ta", b: "master", w: TOILET_DOOR, at: "start" });
    if (withUtil) links.push({ a: "util", b: "living", w: TOILET_DOOR, at: "mid" });
  } else if (withUtil) links.push({ a: "tc", b: "util", w: TOILET_DOOR, at: "end" }, { a: "util", b: "living", w: TOILET_DOOR, at: "end" });
  else links.push({ a: "tc", b: "living", w: TOILET_DOOR, at: "end" });
  links.push({ a: "master", b: "living", at: "end" });
  if (bhk >= 2) links.push({ a: "bed2", b: "living", at: "start" });
  if (bhk >= 3 && !south) links.push({ a: "bed3", b: "living", at: "start" });
  if (hasStore) links.push({ a: "store", b: "living", w: TOILET_DOOR });
  links.push({ a: "kitchen", b: hasNook ? "nook" : "living", kind: "opening", w: 3.25, at: "start" });
  return {
    family: "B",
    label: `Wide plan, ${toilets === 2 ? "two toilets" : "one toilet"}`,
    tree,
    entry: south ? "foyer" : "living",
    links,
    pooja: "living",
    stair: null,
    beds: bhk,
    toilets,
  };
}

/* ------------------------------------------------------------------ family WB */

function tplWB(W: number, H: number, o: TplOpts): Template | null {
  if (o.door !== "W" || o.duplex) return null;
  const range = westFoyerRange(H, o.clearEnd);
  if (!range) return null;
  // The toilet in the north-west corner is as deep as the foyer is far from the north wall.
  const fy = Math.max(range[0], 7.25);
  if (fy > range[1] + 1e-6) return null;
  const bhk = Math.min(3, o.bhk);
  let md = H - fy - FOYER;
  if (md < 9.5) return null;
  // A second toilet, attached to the master bedroom, goes between the foyer and the bedroom when the house is deep
  // enough: it lands in the west zone, and a short passage beside it leads from the foyer to the bedroom door.
  const td = ceilG(AREA.toilet / (7 - EDGE) + INT);
  let strip = bhk >= 2 && md - td >= 10.5 && fy + FOYER + td / 2 < (2 * H) / 3 - 0.25;
  let wc = Math.max(11, ceilG(AREA.master / (md - (strip ? td : 0) - EDGE) + EDGE));
  if (strip && wc > 15) {
    strip = false;
    wc = Math.max(11, ceilG(AREA.master / (md - EDGE) + EDGE));
  }
  if (wc > 15) return null;
  if (strip) md -= td;
  const tcw = Math.max(5.5, ceilG(AREA.toilet / (fy - EDGE) + EDGE));
  if (wc - tcw < 3.5 || tcw > W / 3 + 1e-6) return null;
  const e = W - wc;
  const kMin = bhk >= 3 ? 9 : 7.5;
  const kCap = Math.max(kMin, Math.min(11, floorG(W / 3)));
  const base = (bhk >= 2 ? 10 : 0) + (bhk >= 3 ? 10 : 0) + kMin;
  if (e < base) return null;
  const beds: Leaf[] = [];
  if (bhk >= 2) beds.push(leaf("bed2", "bed", "Bedroom 2", 10, 9, { max: [13, Infinity] }));
  if (bhk >= 3) beds.push(leaf("bed3", "bed", "Bedroom 3", 10, 9, { max: [13, Infinity] }));
  const bedMax = beds.length * 13;
  // Open floor between the rooms and the kitchen when the rooms cannot use the whole width; the kitchen is entered
  // from it, through its west wall, and stays inside the eastern third of the house.
  const hasNook = e >= base + NOOK_MIN - 1e-6 && e > bedMax + kCap - 2;
  const cells: Leaf[] = [...beds];
  if (hasNook) {
    const dines = e - bedMax - kCap >= 6.5;
    cells.push(leaf("nook", dines ? "dining" : "passage", dines ? "Dining" : "Lobby", NOOK_MIN, 9, { group: "hall", absorb: true, flex: [0, 1] }));
    cells.push(leaf("kitchen", "kitchen", "Kitchen", kMin, 9, { max: [kCap, Infinity] }));
  } else if (beds.length) {
    beds[0].absorb = true;
    cells.push(leaf("kitchen", "kitchen", "Kitchen", kMin, 9, { max: [kCap, Infinity], flex: [0.7, 1] }));
  } else cells.push(leaf("kitchen", "kitchen", "Kitchen", kMin, 9, { absorb: true }));
  const cw = widths(e, cells);
  let sr = 9.5;
  cells.forEach((c, i) => {
    if (c.type === "bed") sr = Math.max(sr, need(AREA.bed, cw[i], INT, EDGE));
    if (c.type === "kitchen") sr = Math.max(sr, need(AREA.kitchen, Math.min(cw[i], 9), EDGE, EDGE));
    if (c.id !== "kitchen") c.fix = cw[i];
  });
  // The foyer must open into the hall: the hall reaches at least 3'6" below the top of the foyer.
  if (H - sr < fy + 3.5) return null;
  const westCol = col(
    [
      row([leaf("tc", "toilet", strip ? "Common toilet" : "Toilet", tcw, fy, { fix: tcw }), leaf("util", "utility", "Wash and utility", wc - tcw, fy)], { fix: fy }),
      leaf("foyer", "foyer", "Entrance foyer", wc, FOYER, { fix: FOYER, group: "hall" }),
      strip ? row([leaf("ta", "toilet", "Attached toilet", 7, td, { fix: 7, of: "master" }), lobbyLeaf("lobby", wc - 7, td)], { fix: td }) : null,
      leaf("master", "master", "Master bedroom", wc, md, { absorb: true }),
    ],
    { fix: wc },
  );
  const rowCap = Math.min(Math.max(sr, floorG(H / 3)), H - fy - 3.5);
  const hallName = hasNook && cells.some((c) => c.id === "nook" && c.type === "dining") ? "Living room" : "Living and dining hall";
  const east = col([leaf("living", "living", hallName, 9, 9.5, { group: "hall", absorb: true }), row(cells, { min: [0, sr], max: [Infinity, rowCap], flex: [1, 0.35] })], { absorb: true });
  const tree: LNode = row([westCol, east]);
  if (!fits(tree, W, H)) return null;

  const links: Link[] = [
    { a: "tc", b: "util", w: TOILET_DOOR, at: "end" },
    { a: "util", b: "living", w: TOILET_DOOR, at: "end" },
  ];
  if (strip) links.push({ a: "master", b: "lobby", at: "end" }, { a: "ta", b: "master", w: TOILET_DOOR, at: "start" });
  else links.push({ a: "master", b: "foyer", at: "end" });
  if (bhk >= 2) links.push({ a: "bed2", b: "living", at: "start" });
  if (bhk >= 3) links.push({ a: "bed3", b: "living", at: "start" });
  links.push({ a: "kitchen", b: hasNook ? "nook" : "living", kind: "opening", w: 3.25, at: "start" });
  const toilets = 1 + (strip ? 1 : 0);
  return { family: "WB", label: `West-entry plan, ${toilets === 2 ? "two toilets" : "one toilet"}`, tree, entry: "foyer", links, pooja: "living", stair: null, beds: bhk, toilets };
}

/* ------------------------------------------------------------------ family D */

function tplD(W: number, H: number, o: TplOpts): Template | null {
  if (!o.duplex || STAIR_OUT > W / 3 + 1e-6) return null;
  const door = o.door;
  const cwid = STAIR_OUT;
  const e = W - cwid;
  let westCol: LNode;
  let entryTop: number; // where the staircase is entered, measured from the north wall
  let fromFoyer = false;
  let hasStore = false;
  if (door === "W") {
    // Toilet, entrance foyer, then the staircase: it is entered from the foyer and fills the south-west corner.
    const range = westFoyerRange(H, o.clearEnd);
    if (!range) return null;
    const fy = Math.max(range[0], 6.5);
    if (fy > range[1] + 1e-6 || H - fy - FOYER < STAIR_L) return null;
    fromFoyer = true;
    entryTop = fy;
    westCol = col(
      [leaf("tc", "toilet", "Toilet", cwid, fy, { fix: fy }), leaf("foyer", "foyer", o.upper ? "Lobby" : "Entrance foyer", cwid, FOYER, { fix: FOYER, group: "hall" }), leaf("stair", "stair", "Staircase", cwid, STAIR_L, { absorb: true })],
      { fix: cwid },
    );
  } else {
    // Toilet, the staircase on the west side, and a store in the south-west corner when there is room for its door.
    const rest = H - 6.5 - STAIR_LONG;
    if (rest >= 3.75) {
      hasStore = true;
      entryTop = 6.5;
      westCol = col([leaf("tc", "toilet", "Toilet", cwid, 6.5, { fix: 6.5 }), leaf("stair", "stair", "Staircase", cwid, STAIR_LONG, { fix: STAIR_LONG }), leaf("store", "store", "Store", cwid, 3.75, { absorb: true })], { fix: cwid });
    } else {
      if (H - STAIR_LONG_END < 6.5) return null;
      entryTop = H - STAIR_LONG_END;
      westCol = col([leaf("tc", "toilet", "Toilet", cwid, 6.5, { absorb: true }), leaf("stair", "stair", "Staircase", cwid, STAIR_LONG_END, { fix: STAIR_LONG_END })], { fix: cwid });
    }
  }
  // South row: the bedroom, then the kitchen in the south-east, kept inside the eastern third.
  const cells: Leaf[] = [];
  const kMax = floorG(W / 3);
  if (door === "S") {
    const range = southFoyerRange(W, o.clearStart);
    if (!range) return null;
    // The foyer as far east as the kitchen allows, so that the bedroom is as wide as possible.
    const fs = Math.min(range[1], Math.max(range[0], W - FOYER - 7.5 - 2.5));
    const bedW = fs - cwid;
    const kw = W - fs - FOYER;
    if (bedW < 10.5 || bedW > 16 || kw < 7.5 || kw > kMax) return null;
    cells.push(leaf("master", "master", "Bedroom", bedW, 9, { fix: bedW }), leaf("foyer", "foyer", "Entrance foyer", FOYER, 9, { fix: FOYER, group: "hall" }), leaf("kitchen", "kitchen", "Kitchen", 7.5, 9, { absorb: true }));
  } else {
    const kw = Math.min(kMax, Math.max(7.5, e - 14.5));
    const bedW = e - kw;
    if (bedW < 10.5 || bedW > 16 || kw < 7.5) return null;
    cells.push(leaf("master", "master", "Bedroom", bedW, 9, { fix: bedW }), leaf("kitchen", "kitchen", "Kitchen", 7.5, 9, { absorb: true }));
  }
  const cw = widths(e, cells);
  const sr = Math.max(9.5, need(AREA.master, cw[0], INT, EDGE), need(AREA.kitchen, Math.min(cw[cw.length - 1], 9), EDGE, EDGE));
  // The staircase is entered from the hall (or its foyer joins the hall): the hall must reach that far south.
  const reach = entryTop + 3.5;
  if (H - sr < reach || sr > 13) return null;
  const hallMin = door === "E" ? Math.max(9.5, eastHallMin(H)) : 9.5;
  if (H - sr < hallMin) return null;
  const thirdBed = o.bhk >= 3;
  if (o.upper && thirdBed && e < 19.5) return null;
  let north: LNode;
  if (o.upper)
    north = thirdBed
      ? row([leaf("lounge", "lounge", "Family lounge", 9, 9.5, { group: "hall", absorb: true }), leaf("bedNE", "bed", "Bedroom 3", 10.5, 9.5, { max: [13, Infinity] })])
      : leaf("lounge", "lounge", "Family lounge", 9, 9.5, { group: "hall", absorb: true });
  else north = leaf("living", "living", "Living and dining hall", 9, hallMin, { group: "hall", absorb: true });
  const rowCap = Math.min(Math.max(sr, floorG(H / 3)), H - reach);
  let tree: LNode = row([westCol, col([north, row(cells, { min: [0, sr], max: [Infinity, rowCap], flex: [1, 0.35] })], { absorb: true })]);
  if (!fits(tree, W, H)) return null;

  const hallId = o.upper ? "lounge" : "living";
  const links: Link[] = [{ a: "tc", b: hallId, w: TOILET_DOOR, at: "start" }];
  if (fromFoyer) links.push({ a: "stair", b: "foyer", kind: "opening", w: cwid - EDGE - 0.4, at: "mid" });
  else links.push({ a: "stair", b: hallId, kind: "opening", w: 3, at: "start" });
  if (hasStore) links.push({ a: "store", b: "master", w: TOILET_DOOR, at: "end" });
  links.push({ a: "master", b: hallId, at: "start" });
  const label = "Wide plan, staircase inside, one toilet on each floor";
  const stair = { id: "stair", long: !fromFoyer };
  if (o.upper) {
    tree = relabel(tree, {
      master: { type: "master", name: "Master bedroom" },
      kitchen: { id: "study", type: "study", name: "Study" },
      foyer: { id: "pass", type: "passage", name: "Lobby", group: "hall" },
    });
    for (const l of links) if (l.b === "foyer") l.b = "pass";
    links.push({ a: "study", b: "lounge", at: "start" });
    if (thirdBed) links.push({ a: "bedNE", b: "lounge", at: "end" });
    return { family: "D", label, tree, entry: null, links, pooja: null, stair, beds: thirdBed ? 2 : 1, toilets: 1 };
  }
  links.push({ a: "kitchen", b: "living", kind: "opening", w: 3.25, at: "start" });
  return { family: "D", label, tree, entry: door === "W" || door === "S" ? "foyer" : "living", links, pooja: "living", stair, beds: 1, toilets: 1 };
}

/* ------------------------------------------------------------------ choosing */

export interface Candidate {
  key: string;
  /** Largest house this template is drawn for; a bigger plot keeps the extra as open space on the north and east. */
  maxW: number;
  maxH: number;
  make: (W: number, H: number, upper?: boolean) => Template | null;
}

/** Templates to try, best first, for a house that may be up to `aw` × `ah`. */
export function candidates(o: TplOpts, aw: number, ah: number): Candidate[] {
  const big = o.bhk >= 3 ? 2 : o.bhk === 2 ? 1 : 0;
  const a = (t: 1 | 2, deep = false, stair: "S" | "W" = "S"): Candidate => ({
    key: `A${t}${deep ? "d" : ""}${o.duplex ? stair : ""}`,
    maxW: o.duplex ? 30 : deep ? 30 : [24, 28, 36][big],
    maxH: o.duplex ? 40 : deep ? 48 : [34, 40, 44][big],
    make: (W, H, upper) => tplA(W, H, { ...o, upper }, t, deep, stair),
  });
  const b = (t: 1 | 2): Candidate => ({ key: `B${t}`, maxW: [26, 38, 48][big], maxH: [26, 28, 30][big], make: (W, H, upper) => tplB(W, H, { ...o, upper }, t) });
  const wb: Candidate = { key: "WB", maxW: [30, 38, 48][big], maxH: [28, 32, 34][big], make: (W, H, upper) => tplWB(W, H, { ...o, upper }) };
  const d: Candidate = { key: "D", maxW: 34, maxH: 30, make: (W, H, upper) => tplD(W, H, { ...o, upper }) };
  const deepFirst = ah >= aw;
  if (o.duplex) {
    // A staircase in the middle of the south side would face a north door: there the west side is tried first.
    const deep = o.door === "N" ? [a(1, false, "W"), a(2), a(1)] : [a(2), a(1), a(1, false, "W")];
    return deepFirst ? [...deep, d] : [d, ...deep];
  }
  if (o.door === "W") return deepFirst ? [a(2), a(1), wb] : [wb, a(2), a(1)];
  if (o.bhk >= 3) return deepFirst ? [a(2), a(2, true), b(2), a(1), b(1)] : [b(2), a(2), a(2, true), b(1), a(1)];
  if (o.bhk === 2) return deepFirst ? [a(2), b(2), a(1), b(1)] : [b(2), a(2), b(1), a(1)];
  return deepFirst ? [a(1), b(1)] : [b(1), a(1)];
}
