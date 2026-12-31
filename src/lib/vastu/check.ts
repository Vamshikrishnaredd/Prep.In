// The rule checker. It reads a finished plan the way a consultant would: every rule in the tables is looked at again,
// from the drawing itself, and reported as kept, disputed or broken. Nothing here trusts what the builder meant to do.

import { bayPlan, CAR_BEHIND, CAR_LONG, CAR_NOSE } from "./bay";
import { EXT } from "./templates";
import { clearArea, countDoors, FLIGHT_TREADS, goodDoorCount, inset, shared, stoveSight } from "./floor";
import { CAR_GATE, CENTRE_AVOID, CENTRE_NEVER, CENTRE_SLIVER, centreRect, centreShares, crosses, distance, FLOOR_HEIGHT, KIND, LITRES_PER_PERSON, overlap, PEOPLE_PER_HOME, SUMP_DAYS } from "./geom";
import {
  areaAyadi,
  CENTRE_OLD,
  DOOR_CHOICE,
  FACING_NAME,
  FACING_RANK,
  FIT_LABEL,
  ftIn,
  GAJA_IN,
  NBC_MIN,
  OPEN_SPACE_OLD,
  OUTSIDE_STAIR,
  PADAS,
  readDoor,
  ROOM_RULE,
  SITE_RULE,
  SQFT_PER_SQM,
  SQFT_PER_SQYD,
  STAIRS,
  stairSteps,
  type Fit,
  UCCHA,
  zoneOfRect,
} from "./rules";
import type { Check, CheckLevel, Door, Fixture, Floor, Plan, Rect, Side, Zone } from "./types";

const ZONE: Record<Zone, string> = { N: "north", NE: "north-east", E: "east", SE: "south-east", S: "south", SW: "south-west", W: "west", NW: "north-west", C: "centre" };
const SIDE: Record<Side, string> = { N: "north", E: "east", S: "south", W: "west" };
const FIT_LEVEL: Record<Fit, CheckLevel> = { best: "ok", good: "ok", ok: "info", avoid: "warn", never: "bad" };
const pct = (v: number) => `${Math.round(v * 100)}%`;
const sqm = (sqft: number) => (sqft / SQFT_PER_SQM).toFixed(1);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The end of a side that distances along it are measured from. */
const startOf = (side: Side) => (side === "N" || side === "S" ? "west" : "north");

/** How to make an odd door count even without landing on a count that guides avoid. From nine there is no such step. */
function evenDoors(doors: number): string {
  const [fewer, more] = [goodDoorCount(doors - 1), goodDoorCount(doors + 1)];
  if (fewer && more) return "Leave one inner doorway as an open arch, or add a door to an open one.";
  if (fewer) return "Leave one inner doorway as an open arch.";
  if (more) return "Add a door to an open doorway.";
  return "Leave one inner doorway as an open arch: that makes eight, an even count, though two guides avoid multiples of eight as well. One more door would make ten, which is avoided.";
}

export function runChecks(plan: Plan): Check[] {
  const out: Check[] = [];
  const add = (id: string, group: Check["group"], level: CheckLevel, title: string, detail: string, basis?: string, old?: string) => out.push({ id, group, level, title, detail, basis, old });
  if (!plan.ok) return out;
  const { plot, house, input } = plan;
  const open = plan.setbacks;
  const facing = input.facing;
  // Floors that differ: a home repeated on every floor is checked once.
  const homes = plan.floors.filter((f) => f.kind === "home" || f.kind === "duplex-ground" || f.kind === "duplex-upper");
  const distinct: Floor[] = [];
  for (const f of homes) if (!distinct.some((g) => g.rooms === f.rooms)) distinct.push(f);
  const tag = (f: Floor) => (distinct.length > 1 ? `${f.label}: ` : "");
  const terrace = plan.floors.find((f) => f.kind === "terrace");
  const first = homes[0];

  /* ---------------------------------------------------------------- Plot */
  const long = Math.max(plot.w, plot.h);
  const short = Math.min(plot.w, plot.h);
  const ratio = long / short;
  const area = plot.w * plot.h;
  add(
    "plot-shape",
    "Plot",
    ratio <= 1.5 + 1e-9 ? "ok" : ratio <= 2 + 1e-9 ? "info" : "warn",
    `Plot ${ftIn(input.frontage)} × ${ftIn(input.depth)}: sides 1 : ${ratio.toFixed(2)}`,
    `${Math.round(area)} sq ft = ${(area / SQFT_PER_SQYD).toFixed(1)} sq yd (gajas) = ${sqm(area)} sq m. ` +
      (ratio <= 1.5 + 1e-9
        ? "A square is the best shape and a rectangle up to 1 : 1.5 comes next; this plot is inside that."
        : ratio <= 2 + 1e-9
          ? "Most guides accept a rectangle up to 1 : 2; one guide stops at 1 : 1.5."
          : "Longer than 1 : 2, which guides call too narrow a plot. The plan is drawn anyway."),
    "common",
  );
  add("plot-facing", "Plot", FACING_RANK[facing].rank === 1 ? "ok" : "info", `${FACING_NAME[facing]}-facing plot`, FACING_RANK[facing].note, "common");
  add(
    "open-ns",
    "Plot",
    open.N >= open.S + 0.25 - 1e-9 ? "ok" : "warn",
    `Open space: north ${ftIn(open.N)}, south ${ftIn(open.S)}`,
    open.N >= open.S + 0.25 - 1e-9 ? "More open ground is left on the north than on the south, and the house sits towards the south." : "The north is not more open than the south. The rule asks for more open ground on the north; this plot could not spare it.",
    "common, Telugu",
    `${OPEN_SPACE_OLD} On this plot one square is ${ftIn(plot.h / 9)} from north to south, so that rule keeps ${ftIn(plot.h / 9)} open on the north and on the south. Present-day guides do not ask for this.`,
  );
  add(
    "open-ew",
    "Plot",
    open.E >= open.W + 0.25 - 1e-9 ? "ok" : "warn",
    `Open space: east ${ftIn(open.E)}, west ${ftIn(open.W)}`,
    open.E >= open.W + 0.25 - 1e-9 ? "More open ground is left on the east than on the west, and the house sits towards the west." : "The east is not more open than the west. The rule asks for more open ground on the east; this plot could not spare it.",
    "common, Telugu",
    `${OPEN_SPACE_OLD} On this plot one square is ${ftIn(plot.w / 9)} from east to west, so that rule keeps ${ftIn(plot.w / 9)} open on the east and on the west. Present-day guides do not ask for this.`,
  );
  const bayRoom = first?.rooms.find((r) => r.type === "parking");
  if (bayRoom && plan.bay) {
    const fit = SITE_RULE.parking.fit[bayRoom.zone];
    add(
      "parking-bay",
      "Plot",
      FIT_LEVEL[fit],
      `Car bay inside the house: ${ZONE[bayRoom.zone]} (${FIT_LABEL[fit].toLowerCase()})`,
      `The car stands in a covered bay in the ${ZONE[bayRoom.zone]} of the ground floor, with rooms of the floor above over it. The tradition's first choice for vehicles is the north-west, the south-east comes next, and the north-east is never used. Park with the bonnet towards the road, which here is the ${SIDE[facing]}. No guide that was read speaks of a car bay inside the house with rooms above it, so the rules for a car porch are applied to it.`,
      "common",
      SITE_RULE.parking.old,
    );
  }
  if (bayRoom && plan.bay) {
    const b = plan.bay;
    const carFits = b.depth - CAR_NOSE - CAR_BEHIND;
    const beside = b.width - 5.75 - 0.5;
    add(
      "bay-size",
      "Sizes and law",
      carFits >= CAR_LONG - 1e-6 ? "ok" : "info",
      `Car bay ${ftIn(b.width)} × ${ftIn(b.depth)} inside its walls: a car up to ${ftIn(Math.floor(carFits * 4) / 4)} long`,
      `A car bay is 9 ft wide at the least. With the car against the outer wall there is a way ${ftIn(Math.floor(beside * 4) / 4)} wide beside it, and 3 ft is kept behind it to reach the staircase. ` +
        (carFits >= CAR_LONG - 1e-6 ? "A mid-size sedan (about 14 ft 6 in) fits." : "A car under 4 m long (most hatchbacks and compact sedans, about 13 ft) fits. A longer car would stand in the way to the staircase.") +
        (b.width < b.asked - 0.01 ? ` You asked for ${ftIn(b.asked)}: the main door has to stay in the good part of the road-side wall, and that limits the bay on this plot.` : ""),
      "practice",
    );
  }
  for (const item of plan.site) {
    if (item.type !== "parking" && item.type !== "bike") continue;
    const fit = SITE_RULE.parking.fit[item.zone];
    const isCar = item.type === "parking";
    add(
      `parking-${item.type}`,
      "Plot",
      FIT_LEVEL[fit],
      `${isCar ? "Car" : item.label}: ${ZONE[item.zone]} of the plot (${FIT_LABEL[fit].toLowerCase()})`,
      isCar
        ? plan.stilt
          ? "The car drives in through the gate and stands under the house. Park it with the bonnet towards the north or east. The north-west is the tradition's first choice for vehicles and the north-east is never used."
          : "The car stands just inside the gate. The gate is 12 ft wide: 9 ft for the car and a 3 ft way in beside it for people. The tradition's first choice for a car is the north-west, but the car has to come in through the gate, and the gate belongs in the good half of the road side; so the car stands behind the gate, and never in the north-east. Park it with the bonnet towards the north or east."
        : "Two-wheelers go in the north-west first, the south-east next, and never in the north-east.",
      "common",
      SITE_RULE.parking.old,
    );
  }

  /* ---------------------------------------------------------------- Entrance */
  const entry = first?.entry;
  const mainDoor = first?.doors.find((d) => d.kind === "main");
  if (entry && mainDoor && first) {
    const read = readDoor(entry.side, entry.wallLength, entry.from, entry.to);
    const choice = DOOR_CHOICE[entry.side];
    const cp = read.centrePada;
    const centre = (entry.from + entry.to) / 2;
    const good = choice.both.includes(cp.n) && read.uccha;
    // Whole percentages that add up to 100: the last one takes what is left.
    const parts = read.padas.map((p) => Math.round(p.share * 100));
    parts[parts.length - 1] = 100 - parts.slice(0, -1).reduce((sum, v) => sum + v, 0);
    const shares = read.padas.map((p, i) => `pada ${p.n} ${p.pada.deity} (${parts[i]}%)`).join(" and ");
    // Present-day 32-entrance lists: they agree with the old text on this pada, or name other padas of the same wall.
    const listed = PADAS[entry.side].filter((p) => p.modern).map((p) => `${p.deity} (${p.n})`);
    const today = cp.modern
      ? "Present-day 32-entrance lists count this pada as good too."
      : `Guides differ here: present-day 32-entrance lists do not name this pada. On this wall they name ${listed.join(" and ")}. ${choice.note}`;
    add(
      "door-pada",
      "Entrance",
      good ? "ok" : choice.classical.includes(cp.n) || choice.modern.includes(cp.n) ? "info" : "warn",
      `Main door: ${SIDE[entry.side]} wall, pada ${cp.n} (${cp.deity})`,
      `The centre of the door is ${ftIn(centre)} from the ${startOf(entry.side)} end of the wall, which is ${ftIn(entry.wallLength)} long (${pct(centre / entry.wallLength)} of the way). ` +
        `The old text's result for this pada: ${cp.result.charAt(0).toLowerCase() + cp.result.slice(1)}. ` +
        `${read.uccha ? `It lies in the exalted half, ${UCCHA[entry.side].english}.` : `It lies outside the exalted half, which is ${UCCHA[entry.side].english}.`} ` +
        `The opening covers ${shares}. ${today}`,
      "BS 53.72–75; Telugu",
    );
    add(
      "door-81",
      "Entrance",
      read.ninthDeity && read.ninthDeity.bs === "good" ? "ok" : "info",
      `81-square reading: square ${read.ninth} of 9${read.ninthDeity ? ` (${read.ninthDeity.deity})` : ""}`,
      "With the wall cut in nine, as the 81-square plan does, the centre of the door falls in this square. The door is placed where the eight-part and the nine-part readings both give a good square.",
      "BS 53",
    );
    const widths = first.doors.filter((d) => d.kind === "door").map((d) => d.to - d.from);
    const mainW = mainDoor.to - mainDoor.from;
    add(
      "door-size",
      "Entrance",
      widths.every((w) => w < mainW - 1e-6) ? "ok" : "warn",
      `Main door ${ftIn(mainW)} wide: the largest door of the house`,
      `Make it about ${ftIn(mainW * 2)} high: the old text gives the height as twice the width. The other doors here are ${[...new Set(widths.map((w) => ftIn(w)))].join(" and ")} wide.`,
      "BS 53.25; common",
    );
    const hingeRight = mainDoor.hingeAtFrom === (entry.side === "N" || entry.side === "E");
    add(
      "door-swing",
      "Entrance",
      hingeRight && mainDoor.into !== "out" ? "ok" : "warn",
      "The main door opens inwards, hinged on the right as you enter",
      "Drawn with the hinges on your right hand as you walk in, so that the door swings clockwise into the house.",
      "common",
    );
    // What the door looks straight at.
    const typeOf = (id: string) => first.rooms.find((r) => r.id === id)?.type;
    const walls = first.rooms.filter((r) => r.group !== "hall" && r.type !== "stair").map((r) => inset(r, house));
    // A staircase faces the door when its opening lies straight across from it with nothing closed in between.
    const stairAhead = first.doors.some((d) => {
      if (d === mainDoor || d.vertical !== mainDoor.vertical) return false;
      if (typeOf(d.a) !== "stair" && typeOf(d.b) !== "stair") return false;
      if (Math.min(d.to, mainDoor.to) - Math.max(d.from, mainDoor.from) <= 0.5) return false;
      const mid = (Math.max(d.from, mainDoor.from) + Math.min(d.to, mainDoor.to)) / 2;
      const p: [number, number] = mainDoor.vertical ? [mainDoor.at, mid] : [mid, mainDoor.at];
      const q: [number, number] = d.vertical ? [d.at, mid] : [mid, d.at];
      return !walls.some((w) => crosses(p, q, w));
    });
    const stove = first.fixtures.find((f) => f.type === "stove");
    const sight = stoveSight(first.rooms, first.doors, house, stove);
    const sightLevel: CheckLevel = stairAhead || sight === "open" ? "warn" : sight === "door" ? "info" : "ok";
    add(
      "door-sight",
      "Entrance",
      sightLevel,
      stairAhead
        ? "The staircase opens in line with the main door"
        : sight === "open"
          ? "The stove can be seen from the main door"
          : sight === "door"
            ? "The stove is in line with the main door: the kitchen has a door to hide it"
            : "Neither the stove nor the staircase faces the main door",
      stairAhead
        ? "Guides ask that the staircase should not face the main door. Put a screen or a half wall before the first step, so that the stairs are not the first thing seen on coming in."
        : sight === "open"
          ? "Guides ask that the kitchen fire should not be seen from the main door. Hang a door or a screen on the kitchen opening."
          : sight === "door"
            ? "No place for the kitchen doorway hides the stove from the main door on this plan, so the doorway is drawn with a door leaf. Keep it shut, or hang a curtain, when the main door is open."
            : "Standing at the main door you do not look at the stove or straight up the staircase.",
      "common",
    );
  }
  if (plan.gate) {
    const g = plan.gate;
    const read = readDoor(g.side, g.wallLength, g.from, g.to);
    const choice = DOOR_CHOICE[g.side];
    const cp = read.centrePada;
    const width = g.to - g.from;
    add(
      "gate",
      "Entrance",
      read.uccha && (choice.both.includes(cp.n) || choice.classical.includes(cp.n)) ? "ok" : read.uccha ? "info" : "warn",
      `Gate ${ftIn(width)} wide: pada ${cp.n} (${cp.deity}) of the ${SIDE[g.side]} side of the plot`,
      `The centre of the gate is ${ftIn((g.from + g.to) / 2)} from the ${startOf(g.side)} end of the ${ftIn(g.wallLength)} road side, ${read.uccha ? "in the exalted half:" : "outside the exalted half, which is"} ${UCCHA[g.side].english}. ` +
        (width >= CAR_GATE - 1e-6 ? "Gates open inwards: use a sliding gate, or keep 5 ft clear behind a pair of swing leaves. " : "Hang the gate to open inwards. ") +
        (plan.carGate ? "This is the walking gate and the main gate of the house; the car has a gate of its own in front of its bay." : "If you add a second gate, keep it smaller than this one and in the same half."),
      "Telugu; common",
    );
    if (plan.carGate) {
      const c = plan.carGate;
      const cr = readDoor(c.side, c.wallLength, c.from, c.to);
      const pada = cr.centrePada;
      const cw = c.to - c.from;
      const goodPada = choice.both.includes(pada.n) || choice.classical.includes(pada.n);
      // A wider bay moves the middle of its gate: say so when that would reach a pada the old text counts as good.
      let widerBay = 0;
      if (!goodPada && plan.bay) {
        for (let w = Math.ceil(plan.bay.width * 2) / 2 + 0.5; w <= 14; w += 0.5) {
          const fit = bayPlan(c.side, house.w, house.h, w);
          if (typeof fit === "string" || fit.clear < w - 0.01) break;
          const from = house.x + EXT + 0.25;
          const mid = from + (fit.clear - 0.5) / 2;
          const at = readDoor(c.side, c.wallLength, mid - cw / 2, mid + cw / 2).centrePada.n;
          if (choice.both.includes(at) || choice.classical.includes(at)) {
            widerBay = w;
            break;
          }
        }
      }
      add(
        "car-gate",
        "Entrance",
        cr.uccha ? (goodPada ? "ok" : "info") : "warn",
        `Car gate ${ftIn(cw)} wide: pada ${pada.n} (${pada.deity}), ${cr.uccha ? "in" : "outside"} the exalted half of the ${SIDE[c.side]} side`,
        cr.uccha
          ? `The car drives straight into its bay, so its gate stands in front of the bay: its centre is ${ftIn((c.from + c.to) / 2)} from the ${startOf(c.side)} end of the ${ftIn(c.wallLength)} road side, in the exalted half: ${UCCHA[c.side].english}. The walking gate in line with the main door is the main gate. Keep the car gate no taller than it.`
          : `The car drives straight into its bay, so its gate has to stand in front of the bay: its centre is ${ftIn((c.from + c.to) / 2)} from the ${startOf(c.side)} end of the ${ftIn(c.wallLength)} road side, outside the exalted half, which is ${UCCHA[c.side].english}. The gate rule keeps every gate in the exalted half and wants a second gate smaller than the main one; this one is in the other half and wider than the walking gate. No guide that was read allows that, so it is shown here as a cost of keeping the car inside the house. ` +
            (goodPada
              ? `By the old text's own table this stretch of the side is pada ${pada.n} (${pada.deity}), which it counts as a good position for an entrance. `
              : `By the old text's table this stretch of the side is pada ${pada.n} (${pada.deity}), which it does not count as a good position either.${widerBay ? ` A bay ${ftIn(widerBay)} wide would bring the centre of the car gate into a pada the old text counts as good.` : ""} `) +
            "What reduces it: the walking gate, in the good part and in line with the main door, is the main gate and the one used every day and for every ceremony. Keep the car gate shut except when the car moves, and no taller than the walking gate.",
        "Telugu; common",
      );
    }
    if (mainDoor && first?.entry) {
      const offset = (g.from + g.to) / 2 - (mainDoor.from + mainDoor.to) / 2;
      const horizontal = g.side === "N" || g.side === "S";
      add(
        "gate-door",
        "Entrance",
        Math.abs(offset) <= 1 ? "ok" : "info",
        Math.abs(offset) <= 1 ? "The gate is in line with the main door" : `The gate is ${ftIn(Math.abs(offset))} ${offset > 0 ? (horizontal ? "east" : "south") : horizontal ? "west" : "north"} of the door line`,
        Math.abs(offset) <= 1
          ? plan.floors[0].kind === "stilt"
            ? "The gate stands on the line of the door of the floor above."
            : "You walk straight from the gate to the door."
          : "The door is placed by the walls of the house and the gate by the sides of the plot, so on this plot the two good positions do not line up exactly. The walk from gate to door runs at a slant.",
        "common",
      );
    }
  }

  for (const f of distinct) {
    const d = f.level > 0 ? f.doors.find((x) => x.kind === "main" && x.a !== "out") : undefined;
    const into = d ? f.rooms.find((r) => r.id === d.into) : undefined;
    if (!d || !into) continue;
    const wall = d.vertical ? (into.x + into.w / 2 > d.at ? "west" : "east") : into.y + into.h / 2 > d.at ? "north" : "south";
    const sight = stoveSight(f.rooms, f.doors, house);
    const stove = sight === "open" ? "The stove is seen from this door: hang a door or a screen at the kitchen." : sight === "door" ? "The stove is seen from this door only while the kitchen door stands open." : "The stove is not seen from this door.";
    add(
      `upper-door-${f.level}`,
      "Entrance",
      sight === "open" ? "warn" : "info",
      `${tag(f)}The home is entered from the stair lobby, through a door in its ${wall} wall`,
      "No rule was found for where the entrance of an upper-floor home should be: the door rules that were read are about the main door of the house on the ground. Guides that mention flats prefer an entrance in a north or east wall. The staircase stands in the south-west, where it belongs, so its lobby is on the west side of the floor and the home is entered through its west wall. " + stove,
      undefined,
    );
  }

  // The one old door rule that reaches upstairs: a door directly above a door (Brihat Samhita 53.80; Matsya Purana 255.16).
  const doorOver = (a: Door, b: Door) => a.vertical === b.vertical && Math.abs(a.at - b.at) < 0.5 && a.from < b.to - 0.25 && a.to > b.from + 0.25;
  const entrances = plan.mode === "separate" ? homes.map((f) => ({ f, d: f.doors.find((x) => x.kind === "main") })) : [];
  const stackedDoors = entrances.filter((e, i) => e.d && entrances.slice(0, i).some((p) => p.d && doorOver(e.d as Door, p.d)));
  if (entrances.length > 1) {
    const short = stackedDoors.map((e) => e.f.label.toLowerCase().replace(/ floor$/, ""));
    const many = stackedDoors.length > 1;
    const width = stackedDoors[0]?.d ? ftIn(stackedDoors[0].d.to - stackedDoors[0].d.from) : "";
    const old =
      "A door above a door is not auspicious (Brihat Samhita 53.80). The Matsya Purana (255.16) is harsher and calls it the mouth of Death. Both verses stand in the passage on the doors of a house, beside the rules for the main door. The texts do not say whether inside doors are meant as well, so only the entrances are checked here.";
    if (stackedDoors.length)
      add(
        "door-over-door",
        "Entrance",
        "warn",
        many ? `The entrances of the ${short.slice(0, -1).join(", ")} and ${short[short.length - 1]} floors stand above the doors below them` : `The entrance of the ${short[0]} floor stands above the door below it`,
        `${many ? "These homes are" : "This home is"} entered at the same place on the wall as the home below, so one entrance door stands directly over another. Two old texts count a door above a door as a fault. The present-day guides that were read do not mention it. The old rule is kept only if the upper door is moved along the wall until no part of it stands over the door below: the door is ${width} wide, so it has to move at least that far. This plan maker does not draw that.`,
        "BS 53.80; Matsya Purana 255.16",
        old,
      );
    else add("door-over-door", "Entrance", "ok", "No entrance stands above another", "No entrance door of an upper home stands over the entrance door of a floor below it.", "BS 53.80; Matsya Purana 255.16", old);
  }

  /* ---------------------------------------------------------------- Rooms */
  for (const f of distinct) {
    for (const r of f.rooms) {
      const kind = KIND[r.type];
      if (!kind) continue;
      const rule = ROOM_RULE[kind];
      const fit = rule.fit[r.zone];
      add(
        `room-${f.level}-${r.id}`,
        "Rooms",
        FIT_LEVEL[fit],
        `${tag(f)}${r.name}: ${ZONE[r.zone]} (${FIT_LABEL[fit].toLowerCase()})`,
        `${ftIn(r.clearW)} × ${ftIn(r.clearH)} inside${r.id === "pooja" ? "" : `, ${Math.round(clearArea(r))} sq ft`}. ${rule.rule}${rule.conflict && fit !== "best" ? ` ${rule.conflict}` : ""}`,
        rule.basis,
        rule.old,
      );
    }
    if (f.kind !== "duplex-upper" && plan.poojaShelf) {
      add(`pooja-shelf-${f.level}`, "Rooms", "ok", `${tag(f)}Pooja shelf: north-east corner of the hall`, "The hall is too small for a walled pooja room, so the pooja is a shelf on the east wall at the north-east corner. You face east before it. Keep it clear of the door swing.", "common");
    }
    // Toilets beside the kitchen or the pooja.
    const toilets = f.rooms.filter((r) => r.type === "toilet");
    const sacred = f.rooms.filter((r) => r.type === "kitchen" || r.type === "pooja");
    const beside = toilets.flatMap((t) => sacred.filter((k) => shared(t, k)).map((k) => `${t.name} and ${k.name}`));
    add(
      `toilet-wall-${f.level}`,
      "Rooms",
      beside.length ? "warn" : "ok",
      `${tag(f)}${beside.length ? `A toilet shares a wall: ${beside.join("; ")}` : "No toilet shares a wall with the kitchen or the pooja"}`,
      "A toilet should not share a wall with the kitchen or the pooja room.",
      "common",
    );
  }
  // Toilets above or below a kitchen or pooja.
  const stacked: string[] = [];
  for (let i = 0; i + 1 < homes.length; i++) {
    const [lower, upper] = [homes[i], homes[i + 1]];
    for (const [wet, other, where] of [
      [upper, lower, "above"],
      [lower, upper, "below"],
    ] as [Floor, Floor, string][]) {
      for (const t of wet.rooms.filter((r) => r.type === "toilet")) {
        for (const k of other.rooms.filter((r) => r.type === "kitchen" || r.type === "pooja")) {
          if (overlap(t, k) > 1) stacked.push(`${t.name} (${wet.label}) is ${where} the ${k.name.toLowerCase()} (${other.label})`);
        }
      }
    }
  }
  if (homes.length > 1) {
    add(
      "toilet-stack",
      "Rooms",
      stacked.length ? "bad" : "ok",
      stacked.length ? `A toilet is over or under a kitchen or pooja: ${[...new Set(stacked)].join("; ")}` : "No toilet is above or below a kitchen or a pooja",
      plan.mode === "duplex" ? "Checked between the two floors of the duplex." : distinct.length > 1 ? "The floors do not all have the same plan, so each floor is checked against the floor above it." : "Every floor repeats the same plan, so toilets stand over toilets and kitchens over kitchens.",
      "common",
    );
  }
  if (plan.mode === "duplex") add("pooja-ground", "Rooms", "ok", "The pooja is on the lower floor of the home", "In a home on two floors the pooja stays on the entrance floor, and the owner's bedroom goes on the upper floor in the south-west.", "common");

  /* ---------------------------------------------------------------- Centre */
  for (const f of distinct) {
    // Furniture standing on the centre: heavy pieces are a fault, a dining table is disputed.
    const centre = centreRect(house);
    const onCentre = (types: Fixture["type"][]) => f.fixtures.filter((x) => types.includes(x.type) && overlap(x, centre) > CENTRE_SLIVER * centre.w * centre.h);
    const heavy = onCentre(["bed", "wardrobe", "sofa", "car"]);
    const tables = onCentre(["table"]);
    const names = (list: Fixture[]) => [...new Set(list.map((x) => (x.label ?? x.type).toLowerCase()))].join(", ");
    if (heavy.length) add(`centre-heavy-${f.level}`, "Centre", "warn", `${tag(f)}Heavy furniture stands on the central ninth: ${names(heavy)}`, "The middle of the house is kept unloaded. This room is too tight to keep the piece clear of it: when you furnish, move it towards the south or west wall.", "common");
    else if (f.fixtures.length) add(`centre-heavy-${f.level}`, "Centre", "ok", `${tag(f)}No heavy furniture stands on the central ninth`, "Beds, wardrobes and sofas are kept off the middle of the house; at most a corner of one touches it. Light furniture there is fine.", "common");
    if (tables.length) add(`centre-table-${f.level}`, "Centre", "info", `${tag(f)}The dining table reaches the central ninth`, "Guides differ on a dining table in the middle of the house: one allows it and two avoid it. This hall has no other free place for it.", "common (three guides)");
    const shares = centreShares(f.rooms, house);
    const hall = shares.filter((s) => f.rooms.find((r) => r.id === s.id)?.group === "hall" || s.type === "terrace").reduce((a, s) => a + s.share, 0);
    const closed = shares.filter((s) => !(f.rooms.find((r) => r.id === s.id)?.group === "hall" || s.type === "terrace"));
    const worst = closed.filter((s) => s.share > 0.002);
    if (!worst.length) {
      add(`centre-${f.level}`, "Centre", "ok", `${tag(f)}The central ninth is open floor`, `The middle of the house (the Brahmasthan) is ${f.kind === "duplex-upper" ? "lounge and passage" : "hall"}: ${pct(hall)} of it. No wall-enclosed room reaches it.`, "common", CENTRE_OLD);
      continue;
    }
    add(`centre-${f.level}`, "Centre", "info", `${tag(f)}Open hall covers ${pct(hall)} of the central ninth`, "The middle of the house (the Brahmasthan) is best left as open floor. The rooms that reach into it are listed below.", "common", CENTRE_OLD);
    for (const s of worst) {
      let level: CheckLevel;
      let why: string;
      if (CENTRE_NEVER.includes(s.type)) {
        level = "bad";
        why = "A toilet or a staircase must never stand on the centre.";
      } else if (CENTRE_AVOID.includes(s.type)) {
        level = s.centred || s.share > 0.25 ? "bad" : s.share > CENTRE_SLIVER ? "warn" : "info";
        why = s.share > CENTRE_SLIVER ? "A kitchen, a store or a wash area should stay out of the centre. On this plot no layout kept it out." : "Only a corner of it touches the centre.";
      } else if (s.type === "parking") {
        level = s.share > CENTRE_SLIVER ? "warn" : "info";
        why =
          s.share > CENTRE_SLIVER
            ? "The middle of the house is best left as open floor of the home. Here a strip of the car bay reaches it: the walkway beside the car, not the car, which stands against the outer wall clear of the centre. A bay wide enough for a car cannot stay out of the middle third of a house this size."
            : "Only a corner of it touches the centre.";
      } else if (s.type === "passage" || s.type === "foyer") {
        level = "info";
        why = "A lobby is open floor, which is what the centre should be. Only its walls stand there.";
      } else {
        level = s.share >= 0.05 ? "warn" : "info";
        why = s.share >= 0.05 ? "A bedroom over part of the centre is a mild fault: keep heavy furniture on its south and west walls, away from the middle of the house." : "Only a corner of it touches the centre.";
      }
      add(`centre-${f.level}-${s.id}`, "Centre", level, `${tag(f)}${s.name} covers ${pct(s.share)} of the central ninth`, why, "common");
    }
  }

  /* ---------------------------------------------------------------- Stairs and floors */
  const steps = stairSteps(FLOOR_HEIGHT);
  const riserMm = Math.round((FLOOR_HEIGHT * 304.8) / steps.risers);
  const stepText = Math.abs(steps.riserIn - Math.round(steps.riserIn)) < 0.005 ? `${Math.round(steps.riserIn)} in` : `${steps.riserIn.toFixed(1)} in`;
  const countText = `${steps.risers} steps of ${stepText} (${riserMm} mm) for a floor ${ftIn(FLOOR_HEIGHT)} high, in two flights of ${Math.ceil(steps.risers / 2)} and ${Math.floor(steps.risers / 2)}`;
  for (const f of distinct) {
    const room = f.rooms.find((r) => r.type === "stair");
    if (!room) continue;
    const flights = f.fixtures.filter((x) => x.type === "steps" && x.room === room.id);
    const landings = f.fixtures.filter((x) => x.type === "landing" && x.room === room.id);
    const firstFlight = flights.find((x) => x.climbs === "S");
    const second = flights.find((x) => x.climbs === "N");
    if (!firstFlight || !second) continue;
    const clockwise = second.x < firstFlight.x;
    add(
      `stair-in-${f.level}`,
      "Stairs and floors",
      clockwise ? "ok" : "warn",
      `${tag(f)}Inside staircase: climbs south, turns to the right`,
      `You start at the north end and climb towards the south on the east side; at the landing you turn right (clockwise seen from above) and come back up on the west side. ${STAIRS.climb}`,
      "Mayamata 21.95 (clockwise climb); common",
      STAIRS.old,
    );
    const widthM = (Math.min(firstFlight.w, second.w) * 0.3048).toFixed(2);
    const treadMm = Math.round((firstFlight.h / FLIGHT_TREADS) * 304.8);
    const landingFt = Math.min(...landings.map((l) => l.h));
    const widthOk = Math.min(firstFlight.w, second.w) * 0.3048 >= STAIRS.code.minWidthM - 0.005;
    const landingOk = landingFt >= Math.min(firstFlight.w, second.w) - 0.2;
    add(
      `stair-size-${f.level}`,
      "Sizes and law",
      widthOk && treadMm >= STAIRS.code.minTreadMm && landingOk ? "ok" : "warn",
      `${tag(f)}Inside staircase: flights ${widthM} m wide, treads ${treadMm} mm, landing ${ftIn(landingFt)}`,
      `The Code asks for flights at least ${STAIRS.code.minWidthM.toFixed(1)} m wide, treads of ${STAIRS.code.minTreadMm} mm or more, risers of ${STAIRS.code.maxRiserMm} mm or less and no more than ${STAIRS.code.maxRisersPerFlight} risers in a flight. ` +
        (widthOk && landingOk ? "" : "This house is tight: the landing or the flight is a little under that, so have the engineer adjust the stair well. ") +
        `Here: ${countText}.`,
      "National Building Code (secondary summaries)",
    );
  }
  const outside = plan.site.find((i) => i.type === "stair");
  if (outside) {
    const rule = OUTSIDE_STAIR[facing];
    // Where the staircase stands on the front of the house itself.
    const onHouse = zoneOfRect(outside, house);
    const okCorner = onHouse === rule.corner || onHouse === rule.second;
    // On a narrow front the staircase stands in the corner of the plot, its far end out past the corner of the house.
    const flat = facing === "N" || facing === "S";
    const past = flat ? house.x - outside.x : outside.y + outside.h - (house.y + house.h);
    const pastText =
      past > 0.1
        ? ` Its far end stands ${ftIn(past)} out past the ${flat ? "west" : "south"} end of the front wall, in the corner of the plot: that keeps the good part of the front wall free for the main door. ` +
          `The open space on the ${flat ? "west" : "south"} side is closed at the front by it, so the way to the back of the house is along the ${flat ? "east" : "north"} side.`
        : "";
    add(
      "stair-out",
      "Stairs and floors",
      outside.zone === "NE" || onHouse === "NE" ? "bad" : okCorner ? "ok" : "warn",
      `Outside staircase: ${ZONE[onHouse]} corner of the house front`,
      `For ${facing === "E" ? "an" : "a"} ${SIDE[facing]}-facing house the outside staircase goes at the ${rule.text}; it is never put in the north-east. On the plot it stands in the ${ZONE[outside.zone]}. ` +
        `The first flight starts beside the main door and climbs towards the ${outside.climbs === "W" ? "west" : "south"}; at the half landing you turn right (clockwise seen from above).` +
        pastText,
      "common (three guides)",
    );
    const flight = outside.parts?.find((p) => p.kind === "flight");
    const lane = flight ? Math.min(flight.w, flight.h) : 0;
    add(
      "stair-out-size",
      "Sizes and law",
      lane * 0.3048 >= STAIRS.code.minWidthM - 0.005 ? "ok" : "warn",
      `Outside staircase: flights ${(lane * 0.3048).toFixed(2)} m wide, treads 254 mm`,
      `${cap(countText)}. The Code asks for flights at least ${STAIRS.code.minWidthM.toFixed(1)} m wide, treads of ${STAIRS.code.minTreadMm} mm or more and risers of ${STAIRS.code.maxRiserMm} mm or less.`,
      "National Building Code (secondary summaries)",
    );
    if (facing === "S" || facing === "W") {
      add("stair-landing", "Stairs and floors", "info", `The stair landing is a balcony on the ${SIDE[facing]} side`, "Guides like balconies on the north and east and dispute them on the south and west. This one is the way in to the upper floor, so it stays; keep it no wider than it needs to be.", "common");
    }
  }
  const inside = distinct.some((f) => f.rooms.some((r) => r.type === "stair"));
  if (inside || outside) {
    add(
      "stair-count",
      "Stairs and floors",
      steps.ok ? "ok" : "warn",
      `${steps.risers} steps of ${stepText} to each floor`,
      `Each step is ${stepText} high and the floor is ${ftIn(FLOOR_HEIGHT)} from floor to floor (a room 10 ft high and the slab over it), which gives ${steps.risers} steps: an odd count, which is what the old text asks for. ` +
        (steps.strict
          ? "It also leaves 2 when divided by 3, so the stricter present-day tradition accepts it as well. "
          : `One present-day tradition also wants the count to leave 2 when divided by 3; ${steps.risers} leaves ${steps.risers % 3}${steps.listed ? ", though several guides name this very count" : ""}. To satisfy that tradition too with 6 in steps, make the floor 11 ft 6 in high: 23 steps. `) +
        "Count the steps of each floor on its own. A floor of exactly 10 ft would need 20 steps of 6 in, an even number that ends in zero, so it is not used.",
      "Mayamata 21.94 (odd number of steps); common; one tradition for the remainder rule",
      STAIRS.old,
    );
    add("stair-under", "Stairs and floors", "info", "Under the staircase: storage only", STAIRS.under, "common");
  } else {
    add("stair-none", "Stairs and floors", "info", "No staircase to the terrace is drawn", "This is a ground-floor house. If you want a staircase to the terrace, switch that option on: it goes outside, at the end of the front wall the tradition gives for this facing.", undefined);
  }
  const upperFloor = distinct.find((f) => f.kind === "duplex-upper");
  if (upperFloor) {
    const openPart = upperFloor.rooms.find((r) => r.type === "terrace");
    if (openPart) {
      add(
        "upper-terrace",
        "Stairs and floors",
        openPart.zone === "NE" || openPart.zone === "N" || openPart.zone === "E" ? "ok" : "warn",
        `Upper floor: open terrace in the ${ZONE[openPart.zone]}`,
        "When only part of the upper floor is built, it is built over the south and west, and the north and east are left as open terrace.",
        "common",
      );
    } else {
      add("upper-full", "Stairs and floors", "info", "The upper floor covers the whole house", "If you build only part of the upper floor later, build it over the south-west and leave the north and east open.", "common");
    }
  }
  if (plan.floors[0]?.kind === "stilt") {
    add("stilt", "Stairs and floors", "info", "Stilt floor: no rule of its own was found", "The texts and guides that were read say nothing about a stilt floor, so the parking rules are applied to it: vehicles in the north-west first, never in the north-east. The column positions drawn are only a guide for the structural engineer.", undefined);
  }
  if (homes.length > 1 && plan.mode === "separate") {
    if (distinct.length > 1)
      add(
        "floors-own",
        "Stairs and floors",
        "ok",
        `${homes.length} floors: ${plan.floorBhk.map((b, i) => `${homes[i].label.toLowerCase()} ${b}BHK`).join(", ")}`,
        `The floors are not one home repeated. The outer walls and the staircase keep their places on every floor, and so do the kitchen and the toilets that stand one over the other; every room is checked on its own floor above. ${plan.bay ? "The upper homes are entered from the stair lobby." : "The upper homes are entered from the stair landing."}${stackedDoors.length ? " One entrance door stands over another: see the check on a door above a door, under Entrance." : ""}`,
        undefined,
      );
    else add("floors-same", "Stairs and floors", "ok", `${homes.length} floors with the same plan`, "Each floor is its own home with the same rooms in the same places, so every room keeps its zone on every floor. The upper homes are entered from the stair landing." + (stackedDoors.length ? " One entrance door stands over another: see the check on a door above a door, under Entrance." : ""), undefined);
  }
  if (terrace) {
    const tank = terrace.items.find((i) => i.type === "tank");
    const head = terrace.items.find((i) => i.type === "headroom");
    if (tank) {
      const fit = SITE_RULE.tank.fit[tank.zone];
      add("tank", "Water", FIT_LEVEL[fit], `Overhead tank: ${ZONE[tank.zone]} of the roof (${FIT_LABEL[fit].toLowerCase()})`, `${tank.litres} litres, ${tank.note?.toLowerCase() ?? ""} ${SITE_RULE.tank.rule}`, SITE_RULE.tank.basis, SITE_RULE.tank.old);
    }
    if (head) {
      const z = head.zone;
      add(
        "stair-head",
        "Stairs and floors",
        z === "NE" ? "bad" : z === "SW" || z === "S" || z === "W" ? "ok" : "info",
        `Stair-head room: ${ZONE[z]} of the roof`,
        z === "SW" || z === "S" || z === "W"
          ? "The room over the staircase is on the south or west side of the roof, where the tall parts belong. One book lists a stair cover in the exact south-west as a fault; most guides allow it."
          : "The room over the staircase follows the staircase, which is on this side for a house facing this way. Keep it lower than the tank platform in the south-west, so that the south-west stays the highest point.",
        "common",
      );
    }
    add("roof", "Stairs and floors", "info", "Terrace: fall to the north-east, parapet higher on the south and west", "Slope the roof so that rain water runs towards the north-east, and take the down pipes there. Build the parapet a little higher on the south and west sides than on the north and east.", "common");
  }

  /* ---------------------------------------------------------------- Water */
  const target = plan.homes * PEOPLE_PER_HOME * LITRES_PER_PERSON * SUMP_DAYS;
  const clearOf = (r: Rect) => Math.min(r.x, r.y, plot.w - r.x - r.w, plot.h - r.y - r.h, distance(r, house));
  const onDiagonal = (r: Rect) => {
    const yAt = (x: number) => ((plot.w - x) * plot.h) / plot.w;
    return yAt(r.x + r.w) < r.y + r.h && yAt(r.x) > r.y;
  };
  const sump = plan.site.find((i) => i.type === "sump");
  if (sump) {
    const fit = SITE_RULE.water.fit[sump.zone];
    const clear = clearOf(sump);
    add(
      "sump",
      "Water",
      FIT_LEVEL[fit],
      `Sump: ${ZONE[sump.zone]} of the plot (${FIT_LABEL[fit].toLowerCase()})`,
      `${ftIn(sump.w)} × ${ftIn(sump.h)} outside, about ${sump.litres} litres at 5 ft deep. ${plan.homes} ${plan.homes > 1 ? `homes of ${PEOPLE_PER_HOME} people each use` : `home of ${PEOPLE_PER_HOME} people uses`} about ${target} litres in ${SUMP_DAYS} days, counted at ${LITRES_PER_PERSON} litres a person a day. ` +
        (sump.litres && sump.litres < target ? `This sump holds less, about ${((sump.litres / target) * SUMP_DAYS).toFixed(1)} days of water, so it has to fill up more often or be dug deeper. ` : "") +
        "The Indian standard (IS 1172) gives 150 to 200 litres for a large town with flush toilets, and lets it come down to 135 for lower-income housing; with the full figure you need a bigger sump. " +
        `It stands ${ftIn(clear)} clear of the walls${clear < 1 - 1e-6 ? ", which is tight: guides ask for the sump to stand clear of the compound wall and of the house" : ""}. ` +
        (onDiagonal(sump)
          ? "It lies on the line from the north-east corner to the south-west corner. Many consultants keep water off that line (this advice could not be confirmed in an opened source); there was no room to move it off."
          : "It is kept off the corner point itself (one source asks for that) and off the line that joins the north-east and south-west corners (advice that could not be confirmed in an opened source)."),
      SITE_RULE.water.basis,
      SITE_RULE.water.old,
    );
  } else add("sump", "Water", "warn", "No sump could be placed", "An underground sump belongs in the north-east, north or east and should stand clear of the walls. This plot has no open strip wide enough there.", SITE_RULE.water.basis);
  const bore = plan.site.find((i) => i.type === "borewell");
  if (bore) {
    const fit = SITE_RULE.water.fit[bore.zone];
    add("borewell", "Water", FIT_LEVEL[fit], `Borewell: ${ZONE[bore.zone]} of the plot (${FIT_LABEL[fit].toLowerCase()})`, `${SITE_RULE.water.rule} ${onDiagonal(bore) ? "It lies on the line from the north-east corner to the south-west corner, which many consultants avoid (advice that could not be confirmed in an opened source)." : "It is kept off the line that joins the north-east and south-west corners."}`, SITE_RULE.water.basis, SITE_RULE.water.old);
  } else if (input.borewell) add("borewell", "Water", "warn", "No place for a borewell", "A borewell belongs in the north-east, north or east of the plot. There is no free place there on this plot.", SITE_RULE.water.basis);
  const septic = plan.site.find((i) => i.type === "septic");
  if (septic) {
    const fit = SITE_RULE.septic.fit[septic.zone];
    const wet = plan.site.filter((i) => i.type === "sump" || i.type === "borewell");
    const d = wet.length ? Math.min(...wet.map((w) => distance(septic, w))) : null;
    add(
      "septic",
      "Water",
      FIT_LEVEL[fit],
      `Septic tank: ${ZONE[septic.zone]} of the plot (${FIT_LABEL[fit].toLowerCase()})`,
      `${ftIn(septic.w)} × ${ftIn(septic.h)} outside, long side ${septic.w >= septic.h ? "east–west" : "north–south (east–west is preferred)"}, ${ftIn(clearOf(septic))} clear of the walls. ${SITE_RULE.septic.rule}`,
      SITE_RULE.septic.basis,
      SITE_RULE.septic.old,
    );
    if (d !== null) {
      add(
        "septic-water",
        "Water",
        d >= 15 - 1e-6 ? "ok" : d >= 10 - 1e-6 ? "info" : "warn",
        `Septic tank is ${ftIn(d)} from the sump${wet.length > 1 ? " and borewell" : ""}`,
        d >= 10 - 1e-6 ? "Guides ask for 10 to 15 ft between the septic tank and any water stored in the ground." : "Guides ask for 10 to 15 ft between the septic tank and any water stored in the ground. Here they stand closer than that: line the tank well and keep the sump raised and sealed, or connect the house to the street sewer.",
        "common",
      );
    }
  } else if (input.septic) {
    add("septic", "Water", "warn", "No place for a septic tank", "No position on this plot keeps the rules for a septic tank: north-west or north, long side east–west, clear of the walls and the staircase, away from the water. Connect the house to the street sewer, or take a consultant's advice before placing a tank.", SITE_RULE.septic.basis);
  }
  add("drains", "Water", "info", "Drains and slopes", "Slope the floors and the open ground towards the north and east, and let rain water leave the plot at the north-east. Take the pipes from toilets out on the west or north-west side.", "common");

  /* ---------------------------------------------------------------- Inside the rooms */
  for (const f of distinct) {
    const roomOf = (x: Fixture) => f.rooms.find((r) => r.id === x.room);
    const beds = f.fixtures.filter((x) => x.type === "bed");
    for (const bed of beds) {
      const head = bed.faces ?? "S";
      add(
        `bed-${f.level}-${bed.room}`,
        "Inside the rooms",
        head === "S" || head === "E" ? "ok" : head === "W" ? "info" : "bad",
        `${tag(f)}${roomOf(bed)?.name ?? "Bedroom"}: head to the ${SIDE[head]}`,
        head === "S" ? "Head to the south is the first choice." : head === "E" ? "Head to the east is the second choice." : head === "W" ? "Head to the west is disputed: some guides allow it, some do not. The room is too short the other way for a bed on the south or east wall." : "Never sleep with the head to the north.",
        "common",
      );
    }
    const bedrooms = f.rooms.filter((r) => r.type === "master" || r.type === "bed");
    for (const r of bedrooms) if (!beds.some((x) => x.room === r.id)) add(`bed-${f.level}-${r.id}`, "Inside the rooms", "warn", `${tag(f)}${r.name}: no place found for a bed`, "The doors leave no wall free for a bed with its head to the south, east or west.", undefined);
    const kitchen = f.rooms.find((r) => r.type === "kitchen");
    const stove = f.fixtures.find((x) => x.type === "stove");
    const sink = f.fixtures.find((x) => x.type === "sink");
    if (kitchen && stove) {
      const box = inset(kitchen, house);
      const z = zoneOfRect(stove, box);
      add(
        `stove-${f.level}`,
        "Inside the rooms",
        (z === "SE" || z === "E" || z === "S") && stove.faces === "E" ? "ok" : "warn",
        `${tag(f)}Stove: ${ZONE[z]} of the kitchen, cook faces ${SIDE[stove.faces ?? "E"]}`,
        "The stove goes in the south-east of the kitchen, on the east wall, so that the cook faces east.",
        "common",
      );
      if (sink) {
        const zs = zoneOfRect(sink, box);
        const apart = distance(stove, sink);
        add(
          `sink-${f.level}`,
          "Inside the rooms",
          (zs === "NE" || zs === "N") && apart >= 1 ? "ok" : zs === "E" || apart < 1 ? "info" : "warn",
          `${tag(f)}Sink: ${ZONE[zs]} of the kitchen, ${ftIn(apart)} from the stove`,
          "Water goes in the north or north-east of the kitchen, kept apart from the fire. In a short kitchen the two share one counter: leave as much counter between them as the room allows.",
          "common",
        );
      }
    }
    const wcs = f.fixtures.filter((x) => x.type === "wc");
    if (wcs.length) {
      const bad = wcs.filter((x) => x.faces !== "N" && x.faces !== "S");
      add(`wc-${f.level}`, "Inside the rooms", bad.length ? "warn" : "ok", `${tag(f)}WC seats face ${[...new Set(wcs.map((x) => SIDE[x.faces ?? "N"]))].join(" and ")}`, "Set the seat so that you face north or south, never east or west.", "common");
    }
    const altar = f.fixtures.find((x) => x.type === "altar");
    if (altar) add(`altar-${f.level}`, "Inside the rooms", altar.faces === "E" || altar.faces === "N" ? "ok" : "warn", `${tag(f)}Pooja: you face ${SIDE[altar.faces ?? "E"]}`, "The idols stand on the east (or north) side, so that you face east (or north) when you pray.", "common");
    const sofa = f.fixtures.find((x) => x.type === "sofa");
    if (sofa) add(`sofa-${f.level}`, "Inside the rooms", sofa.faces === "E" || sofa.faces === "N" ? "ok" : "info", `${tag(f)}Seating: against the ${sofa.faces === "E" ? "west" : sofa.faces === "N" ? "south" : "other"} wall, facing ${SIDE[sofa.faces ?? "E"]}`, "Heavy seating goes against the south or west wall of the hall, so that the family faces north or east.", "common");
    const desk = f.fixtures.find((x) => x.type === "desk");
    if (desk) add(`desk-${f.level}`, "Inside the rooms", "ok", `${tag(f)}Study table: you face ${SIDE[desk.faces ?? "E"]}`, "Read and write facing east or north.", "common");
    const doors = countDoors(f.doors);
    add(
      `doors-${f.level}`,
      "Inside the rooms",
      goodDoorCount(doors) ? "ok" : doors % 2 === 1 || doors === 10 ? "warn" : "info",
      `${tag(f)}${doors} doors`,
      doors % 2 === 1
        ? `Doors are counted in even numbers; this floor has an odd count. ${evenDoors(doors)}`
        : doors === 10
          ? "Ten is an even count, but one that guides avoid. Put doors on two open doorways, which makes twelve."
          : doors % 8 === 0
            ? "An even count, which is right; two guides also avoid multiples of eight. Open archways are not counted as doors."
            : "Doors are counted in even numbers, avoiding ten. Open archways (the kitchen, the hall) are not counted.",
      "common",
    );
    const panes = f.windows.filter((w) => !w.ventilator);
    const light = panes.filter((w) => w.side === "N" || w.side === "E").length;
    add(
      `windows-${f.level}`,
      "Inside the rooms",
      panes.length % 2 === 0 && light >= panes.length - light ? "ok" : panes.length % 2 === 0 ? "info" : "warn",
      `${tag(f)}${panes.length} windows: ${light} on the north and east, ${panes.length - light} on the south and west`,
      "Windows are counted in even numbers, with more of them on the north and east than on the south and west. Small ventilators (toilets, stores) are not counted.",
      "common",
    );
  }

  /* ---------------------------------------------------------------- Sizes and law */
  const small: string[] = [];
  for (const f of distinct) {
    const halls = f.rooms.filter((r) => r.type === "living" || r.type === "lounge");
    for (const r of f.rooms) {
      const a = clearArea(r) / SQFT_PER_SQM;
      const w = Math.min(r.clearW, r.clearH) * 0.3048;
      const fail = (needArea: number, needWidth: number) => {
        if (a < needArea - 0.05 || w < needWidth - 0.02) small.push(`${tag(f)}${r.name} ${a.toFixed(1)} sq m, ${w.toFixed(2)} m wide (needs ${needArea} sq m, ${needWidth} m)`);
      };
      if (halls.includes(r) && r === halls[0]) fail(NBC_MIN.habitableSqM, NBC_MIN.habitableWidthM);
      else if (r.type === "master" || r.type === "bed" || r.type === "study") fail(NBC_MIN.secondRoomSqM, 2.1);
      else if (r.type === "kitchen") fail(NBC_MIN.kitchenSqM, NBC_MIN.kitchenWidthM);
      else if (r.type === "toilet") fail(NBC_MIN.bathWcSqM, NBC_MIN.bathWcWidthM);
    }
  }
  add(
    "sizes",
    "Sizes and law",
    small.length ? "warn" : "ok",
    small.length ? `Rooms under the Code's minimum: ${small.length}` : "Every room meets the Code's minimum size",
    (small.length ? `${small.join("; ")}. ` : "") +
      `The National Building Code asks for one habitable room of ${NBC_MIN.habitableSqM} sq m (the hall here), ${NBC_MIN.secondRoomSqM} sq m for the others, ${NBC_MIN.kitchenSqM} sq m for a kitchen and ${NBC_MIN.bathWcSqM} sq m for a bath with WC, and a ceiling of ${NBC_MIN.ceilingM} m. Check the current Code and your local rules.`,
    "National Building Code (secondary summaries)",
  );
  add(
    "setbacks",
    "Sizes and law",
    "info",
    `Open spaces: north ${ftIn(open.N)}, east ${ftIn(open.E)}, south ${ftIn(open.S)}, west ${ftIn(open.W)}`,
    plan.setbackMode === "given"
      ? "The open spaces you typed in are used, with any spare ground added on the north and east. Check them against your local building rules."
      : "The smallest open spaces used here follow the pattern of one state's 2012 rules and are only an example: your local authority fixes the real ones, and they change. Type your own figures into the plan maker.",
    undefined,
  );
  const footprint = house.w * house.h;
  add(
    "coverage",
    "Sizes and law",
    "info",
    `House ${ftIn(house.w)} × ${ftIn(house.h)}: ${Math.round(footprint)} sq ft on each floor`,
    `It covers ${pct(footprint / area)} of the plot. Built-up area over ${homes.length} floor${homes.length > 1 ? "s" : ""}: ${Math.round(footprint * homes.length)} sq ft. Sizes are measured to the outside of 9 in outer walls; inner walls are 4.5 in.`,
    undefined,
  );
  const sums = areaAyadi(Math.max(house.w, house.h), Math.min(house.w, house.h), GAJA_IN);
  add(
    "ayadi",
    "Sizes and law",
    "info",
    `Ayam of the outer size: ${sums.yoni.name} (${sums.yoni.good ? "a good yoni" : "a yoni to avoid"})`,
    `By the Telugu sum on the area in square gajas (${sums.area.toFixed(1)} × 9 ÷ 8), the remainder ${sums.aya} names ${sums.yoni.name}: ${sums.yoni.meaning}. Schools differ on which measurements go into this sum, and a pandit also matches it to the owner's star. A few inches on the length or breadth change the result.`,
    "Telugu practice; see the Ayadi lesson",
    "The sum × 9 ÷ 8 is the first of nine sums in a verse of Vishvakarma, which measures in hastas. An odd remainder is good and an even one bad; the Narada Samhita says the same. The passage asks for this check only for a house of more than 11 and up to 32 hastas, about 16 ft 6 in to 48 ft, and not when an old house is repaired.",
  );
  return out;
}
