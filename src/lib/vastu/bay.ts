// A car bay inside the ground floor of the building, with the common staircase behind it.
//
// The bay stands in a front corner that is not the north-east. The staircase behind it climbs to a lobby on each upper
// floor, and the upper homes are entered from that lobby. On the ground floor the home takes what is left beside the
// bay and the staircase. The rooms beside the bay keep the same walls on every floor, so that toilets stand over
// toilets and kitchens over kitchens.
//
// North-facing plot: bay in the north-west, staircase in the south-west (entered at its north end, first flight
// towards the south), living room in the north-east with the main door, kitchen on the east, bedroom on the south,
// toilet in the south-east. The kitchen cannot have the south-east here: the only places a toilet may take beside this
// bay are the south and the south-east, and it must not share a wall with the kitchen.

import { CAR_BAY } from "./geom";
import { ceilG, col, floorG, leaf, minSize, row, type LNode } from "./layout";
import { doorCentreRange, ftIn } from "./rules";
import { AREA, EDGE, FOYER, HALF, INT, JOINT, KITCHEN_MIN, MAIN_DOOR, NOOK_MIN, STAIR_L, STAIR_OUT, TOILET_DOOR, type Link, type Template } from "./templates";
import type { Facing } from "./types";

const C_LO = HALF + JOINT + MAIN_DOOR / 2;
/** The shortest car the bay is drawn for (a car under 4 m), the gap in front of it, and the way kept behind it to the staircase. */
export const CAR_SHORT = 13.25;
export const CAR_LONG = 14.5;
export const CAR_NOSE = 0.75;
export const CAR_BEHIND = 3;
/** Smallest bay, walls included: 9 ft clear across, and long enough for the short car with the way behind it. */
export const BAY_W = ceilG(CAR_BAY[0] + EDGE);
export const BAY_D = ceilG(CAR_NOSE + CAR_SHORT + CAR_BEHIND + EDGE);
/** Clear width of a bay asked for when none is typed in. */
export const BAY_ASK = 11;
/** The largest house (east–west, north–south) this family is drawn at; past it the rooms beside the bay lose their proportions. */
export const BAY_CAP: Partial<Record<Facing, [number, number]>> = { N: [26, 34] };

export interface BayFit {
  /** Width of the bay, walls included, and its clear width. */
  strip: number;
  clear: number;
  ground: Template;
  /** The home on an upper floor; null when one with that many bedrooms does not fit. */
  upper: (bhk: number) => Template | null;
}

const fits = (tree: LNode, W: number, H: number) => {
  const [w, h] = minSize(tree);
  return w <= W + 1e-6 && h <= H + 1e-6;
};

/** Why no bay is drawn for this facing yet, in plain words. */
export function bayRefusal(facing: Facing): string | null {
  if (facing === "N") return null;
  const why =
    facing === "E"
      ? "On an east-facing plot the bay would take the south-east, with the staircase behind it, and the home would be left with the north side of the house."
      : facing === "S"
        ? "On a south-facing plot the main door stands just east of the middle of the south wall, so the bay beside it would usually take the south-west: the best corner for the owner's bedroom, and one the guides disagree on for a car."
        : "On a west-facing plot the main door stands just north of the middle of the west wall, so the bay beside it would take the south-west or, on a wide house, the north-west with the staircase behind it in the north or north-east.";
  return `A car bay inside the ground floor is drawn for north-facing plots so far. ${why} No layout that keeps every room rule beside such a bay has been worked out for the plan maker yet. A stilt floor keeps the car under the house on this plot.`;
}

function northBay(W: number, H: number, asked: number): BayFit | string {
  const band = doorCentreRange("N", W, MAIN_DOOR);
  const most = band ? floorG(band[1] - C_LO) : 0;
  if (most < BAY_W - 1e-9) {
    // The narrowest house whose good door position still lies east of a 9 ft bay.
    let need = 0;
    for (let w = W + 0.25; w <= W + 12 && !need; w += 0.25) {
      const b = doorCentreRange("N", w, MAIN_DOOR);
      if (b && floorG(b[1] - C_LO) >= BAY_W - 1e-9) need = w;
    }
    return `The house can be ${ftIn(W)} wide here. A 9 ft car bay in the north-west would push the main door east of the good part of the north wall${need ? `; that needs a house ${ftIn(need)} wide or more` : ""}.`;
  }
  const s = Math.min(Math.max(BAY_W, ceilG(asked + EDGE)), most);
  const hTop = H - STAIR_L;
  if (hTop < BAY_D - 1e-9) return `The house can be ${ftIn(H)} deep here. A car bay with a 3 ft way behind the car to the staircase, and the staircase behind that, needs ${ftIn(BAY_D + STAIR_L)}.`;
  const east = W - s;
  // The kitchen stays out of the central ninth: no wider than a third of the house.
  const kW = Math.max(KITCHEN_MIN, Math.min(floorG(W / 3), 8.5));
  const livingH = Math.max(10.5, ceilG(104 / (east - EDGE) + EDGE));
  const bandH = ceilG(AREA.kitchen / (kW - EDGE) + INT + 0.02);
  if (east - kW < NOOK_MIN - 1e-9) return `With the bay, the home beside it is ${ftIn(east)} wide: too narrow for a kitchen with a way past it.`;

  const eastBlock = () =>
    col([
      leaf("living", "living", "Living room", east, livingH, { group: "hall", flex: [1, 2] }),
      row([leaf("dining", "dining", "Dining", NOOK_MIN, bandH, { group: "hall" }), leaf("kitchen", "kitchen", "Kitchen", kW, bandH, { fix: kW })], { max: [Infinity, bandH + 2] }),
    ]);
  // The rooms beside the staircase stop short of the central ninth where the house is shallow: a strip of the hall
  // is left above the bedroom.
  const spare = STAIR_L - floorG(H / 3);
  const strips = spare >= 0.75 ? [Math.max(2, spare), 0] : [0];
  const tW = 6;
  const tH = 7;
  const south = (strip: number, name: string) => {
    const hR = STAIR_L - strip;
    const bedW = ceilG(AREA.bed / (hR - EDGE) + INT + 0.02);
    const bed = leaf("master", "master", name, bedW, hR);
    return row([
      strip > 0 ? col([leaf("pass", "passage", "Passage", bedW, strip, { group: "hall", fix: strip }), bed]) : bed,
      col([leaf("utility", "utility", "Wash area", tW, STAIR_L - tH), leaf("toilet", "toilet", "Toilet", tW, tH, { fix: tH, of: "master" })], { fix: tW }),
    ]);
  };
  const stair = () => leaf("stair", "stair", "Staircase", STAIR_OUT, STAIR_L, { fix: STAIR_OUT });
  const groundTree = (strip: number) =>
    col([row([leaf("bay", "parking", "Car parking", s, BAY_D, { fix: s }), eastBlock()]), row([stair(), south(strip, "Bedroom")], { fix: STAIR_L })]);
  const strip = strips.find((t) => fits(groundTree(t), W, H));
  if (strip === undefined) return `The house can be ${ftIn(W)} by ${ftIn(H)} here: too small for a car bay, the staircase behind it and a one-bedroom home beside them.`;

  const inner: Link[] = [
    { a: "kitchen", b: "dining", kind: "opening", w: 3.25, at: "start" },
    { a: "master", b: "pass|dining", at: "mid" },
    { a: "utility", b: "kitchen", w: TOILET_DOOR },
    { a: "toilet", b: "master", w: TOILET_DOOR, at: "start" },
  ];
  const label = "Car bay inside, staircase behind it";
  const ground: Template = {
    family: "P",
    label,
    tree: groundTree(strip),
    entry: "living",
    links: [...inner, { a: "stair", b: "bay", kind: "opening", w: floorG(STAIR_OUT - EDGE - 0.3), at: "mid" }],
    pooja: "living",
    stair: { id: "stair", long: false },
    bay: "bay",
    beds: 1,
    toilets: 1,
  };

  // Upper floors: the same rooms beside the bay, and over the bay a second room, a toilet and the stair lobby.
  const lobbyH = FOYER;
  const toiletH = 5;
  const upper = (bhk: number): Template | null => {
    if (bhk > 2) return null;
    const roomH = ceilG(AREA.bed / (s - EDGE) + EDGE + 0.02);
    const second = bhk === 2 ? leaf("bed2", "bed", "Bedroom 2", s, roomH) : leaf("study", "study", "Study", s, roomH);
    const west = col(
      [
        second,
        row([leaf("tc", "toilet", "Toilet", STAIR_OUT, toiletH, { fix: STAIR_OUT }), leaf("wash", "passage", "Passage", s - STAIR_OUT, toiletH, { group: "hall" })], { fix: toiletH }),
        leaf("lobby", "passage", "Stair lobby", s, lobbyH, { fix: lobbyH }),
      ],
      { fix: s },
    );
    const tree = col([row([west, eastBlock()]), row([stair(), south(strip, bhk === 2 ? "Master bedroom" : "Bedroom")], { fix: STAIR_L })]);
    if (!fits(tree, W, H)) return null;
    return {
      family: "P",
      label,
      tree,
      entry: null,
      links: [
        ...inner,
        { a: "dining", b: "lobby", kind: "main", w: MAIN_DOOR, at: "end", into: "dining" },
        { a: "stair", b: "lobby", kind: "opening", w: floorG(STAIR_OUT - EDGE - 0.3), at: "mid" },
        { a: second.id, b: "living", at: "end" },
        { a: "tc", b: "wash", w: TOILET_DOOR, at: "start" },
      ],
      pooja: "living",
      stair: { id: "stair", long: false },
      beds: bhk,
      toilets: 2,
    };
  };
  return { strip: s, clear: s - EDGE, ground, upper };
}

/** The bay plan for a house `W` wide (east–west) and `H` deep (north–south), or why there is none. */
export function bayPlan(facing: Facing, W: number, H: number, asked: number): BayFit | string {
  if (facing === "N") return northBay(W, H, asked);
  return bayRefusal(facing) ?? "No car bay is drawn for this facing.";
}
