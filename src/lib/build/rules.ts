// Building-the-house tables: one source of truth for the lessons of the `house-construction` track.
//
// Every engineering figure carries a source mark (Src):
//   IS      read in the text of the Indian Standard named in `cite` (December 2026, the edition published online)
//   IS2     guides quote an Indian Standard or the National Building Code for it; the text itself was not read
//   guides  two or more construction guides agree
//   one     a single guide
//   calc    arithmetic or geometry
//   sample  a choice made for the sample house of these lessons, not a rule
//   ours    a site check these lessons add themselves; no source was read for it
// Every Vastu statement carries a VSrc: old (an old text, read in the Sanskrit), common (most present-day guides
// that were opened), two (two present-day sources), telugu (two or more Telugu columns), one (a single source), none.
// Nothing here replaces the structural engineer's drawings or the local building rules.
// The longer write-up, with the sources and the disagreements, is docs/build-facts.md.

import { STAIRS, stairSteps } from "../vastu/rules";

/* ------------------------------------------------------------------ source marks */

export type Src = "IS" | "IS2" | "guides" | "one" | "calc" | "sample" | "ours";

export const SRC_LABEL: Record<Src, string> = {
  IS: "Indian Standard, read in its text",
  IS2: "a standard, quoted second-hand",
  guides: "construction guides agree",
  one: "one guide",
  calc: "arithmetic",
  sample: "chosen for the sample house",
  ours: "these lessons' own check",
};

export const SRC_COLOR: Record<Src, string> = {
  IS: "#008a17",
  IS2: "#3f7d20",
  guides: "#257de0",
  one: "#a16207",
  calc: "#6a4ce2",
  sample: "#71717a",
  ours: "#475569",
};

/** Where a Vastu statement comes from. */
export type VSrc = "old" | "common" | "two" | "telugu" | "one" | "none";

export const VSRC_LABEL: Record<VSrc, string> = {
  old: "Old text",
  common: "Most guides",
  two: "Two sources",
  telugu: "Telugu practice",
  one: "One source",
  none: "Nothing found",
};

export const VSRC_LONG: Record<VSrc, string> = {
  old: "an old text, read in the Sanskrit",
  common: "most present-day guides that were opened",
  two: "two present-day sources, and no more",
  telugu: "two or more Telugu-language Vastu columns",
  one: "a single source",
  none: "nothing was found in the sources that were read; the row says where we looked",
};

export const VSRC_COLOR: Record<VSrc, string> = {
  old: "#a8551e",
  common: "#257de0",
  two: "#4c5fd5",
  telugu: "#00866b",
  one: "#a16207",
  none: "#71717a",
};

/* ------------------------------------------------------------------ lessons and stages */

export const LESSONS = [
  "build-overview",
  "materials",
  "concrete-and-steel",
  "marking-out",
  "water-and-boundary-first",
  "foundation",
  "columns-and-plinth",
  "slab-and-beams",
  "staircase-building",
  "upper-floors-and-terrace",
  "walls-and-doors",
  "plumbing-and-drainage",
  "electrical-work",
  "finishes",
  "griha-pravesha",
] as const;
export type LessonSlug = (typeof LESSONS)[number];

export const LESSON_TITLE: Record<LessonSlug, string> = {
  "build-overview": "The whole build at a glance",
  materials: "Cement, steel, sand, bricks and water",
  "concrete-and-steel": "Concrete and steel",
  "marking-out": "Bhoomi puja and marking out",
  "water-and-boundary-first": "Water, site yard and compound wall",
  foundation: "Digging and the foundation",
  "columns-and-plinth": "Columns, plinth beam and floor level",
  "walls-and-doors": "Walls, door frames and windows",
  "slab-and-beams": "Beams and the roof slab",
  "staircase-building": "Building the staircase",
  "upper-floors-and-terrace": "Upper floors, terrace and water tank",
  "plumbing-and-drainage": "Plumbing and drainage",
  "electrical-work": "Electrical work",
  finishes: "Plaster, floors, woodwork and paint",
  "griha-pravesha": "Final checks and griha pravesha",
};

export interface Stage {
  id: string;
  title: string;
  lesson: LessonSlug;
  /** Rough weeks for the sample house: least and most. */
  weeks: [number, number];
  work: string;
  vastu: string;
  check: string;
}

/** The build in the order it happens on site. Weeks are a rough guide, not a promise: see STAGE_NOTE. */
export const STAGES: Stage[] = [
  {
    id: "plan",
    title: "Plan, drawings and permission",
    lesson: "build-overview",
    weeks: [4, 8],
    work: "Vastu plan, the architect's drawings, the structural engineer's drawings, soil test, building permission, the agreement with the contractor.",
    vastu: "These lessons' own advice: check the plan against the Vastu rules before any drawing is frozen. Once the columns are fixed, a room can no longer be moved.",
    check: "Building permission or registration, and the structural drawings, are in hand before anyone digs.",
  },
  {
    id: "mark",
    title: "Bhoomi puja and marking out",
    lesson: "marking-out",
    weeks: [1, 1],
    work: "Clear and level the plot, find north, mark the house on the ground with pegs, string and lime.",
    vastu: "The first of the five rites of the old text: the cord is laid starting at the north-east. The old texts ask that the house sit square to the directions.",
    check: "Opposite sides of the marked rectangle are equal and both diagonals are equal, and the open spaces match the approved plan.",
  },
  {
    id: "yard",
    title: "Water, power, yard and compound wall",
    lesson: "water-and-boundary-first",
    weeks: [2, 3],
    work: "Borewell or sump, a temporary power connection, a dry store for cement, a place for steel and sand, the compound wall.",
    vastu: "Single Telugu newspaper sources today: the borewell in the north-east first, the compound wall before the house, and sand, bricks and stone kept out of the north-east and the north, and stored in the south-west.",
    check: "Water and power work on site, and cement is off the floor in a dry shed.",
  },
  {
    id: "found",
    title: "Digging and foundation",
    lesson: "foundation",
    weeks: [3, 4],
    work: "Pits for the footings, a lean concrete bed, footing steel and concrete, column bars, then earth filled back in layers, with termite treatment of the soil against the concrete.",
    vastu: "Guides today: dig from the north-east towards the south-west, build from the south-west towards the north-east, and keep columns off the centre point.",
    check: "Pit sizes and depths match the drawing, and the engineer has seen the steel before concrete goes in.",
  },
  {
    id: "plinth",
    title: "Columns to plinth, plinth beam, filling",
    lesson: "columns-and-plinth",
    weeks: [2, 3],
    work: "Short columns up to floor level, the plinth beam that ties them, the damp-proof course, earth filling in layers.",
    vastu: "The second rite of the old text: raising the first pillar. One book wants the floor to slope from the south-west down to the north-east.",
    check: "Plinth level is marked on every column with a water level, and the filling is rammed in layers.",
  },
  {
    id: "gslab",
    title: "Ground-floor columns, beams, slab and stair",
    lesson: "slab-and-beams",
    weeks: [5, 6],
    work: "Columns to roof height, shuttering, beam and slab steel, conduits, the pour, curing. The staircase is built with this floor.",
    vastu: "Two guides today: no beam over where a bed or a seat will be. A Telugu column adds the stove, and a Telugu page the exact centre of the house.",
    check: "Cover blocks, bar sizes and spacing checked against the drawing before the pour. Curing every day after it.",
  },
  {
    id: "fslab",
    title: "First-floor columns, beams and slab",
    lesson: "upper-floors-and-terrace",
    weeks: [5, 6],
    work: "The same cycle one floor up: columns, shuttering, steel, pour, curing.",
    vastu: "Guides today: an upper floor built in part goes over the south-west, and nothing heavy stands over the north-east.",
    check: "Column bars are lapped where the drawing says, and props under the new slab stay until the standard allows.",
  },
  {
    id: "walls",
    title: "Walls, door frames and lintels",
    lesson: "walls-and-doors",
    weeks: [5, 7],
    work: "Brick or block walls, door and window frames, sills, lintels and sunshades.",
    vastu: "The third rite of the old text: raising the door and the roof beam. The old text lets no door of the house be larger or finer than the main door.",
    check: "Walls are plumb, no part stands more than a metre above the rest, and they are kept wet for seven days.",
  },
  {
    id: "terrace",
    title: "Parapet, tank and waterproofing",
    lesson: "upper-floors-and-terrace",
    weeks: [2, 3],
    work: "Parapet wall, stair-head room, the platform and the overhead tank, waterproofing with a fall to the rainwater pipes.",
    vastu: "Guides today: the tank over the south-west or the west. Two books: the terrace falls towards the north-east. One book adds a higher parapet on the south and west.",
    check: "A ponding test: water stands on the terrace for one to two days and nothing shows on the ceiling below.",
  },
  {
    id: "services",
    title: "Plumbing and electrical in the walls",
    lesson: "plumbing-and-drainage",
    weeks: [3, 4],
    work: "Water pipes, waste and soil pipes, conduits and boxes, all fixed and tested before plaster covers them.",
    vastu: "Guides today: waste water leaves towards the north or east. One Telugu page puts the electricity meter in the south-east, or else the north-west.",
    check: "A pressure test on the water pipes before plaster, and a flood test in each toilet before any tile is laid.",
  },
  {
    id: "finish",
    title: "Plaster, floors, woodwork and paint",
    lesson: "finishes",
    weeks: [10, 14],
    work: "Plaster, flooring and tiles, doors and windows, grills, putty and paint, taps, switches and lights.",
    vastu: "One book: floors fall from the south-west towards the north-east. Most guides prefer teak for doors.",
    check: "Plaster is kept wet for seven days, and paint waits until the plaster has dried out.",
  },
  {
    id: "enter",
    title: "Final checks and griha pravesha",
    lesson: "griha-pravesha",
    weeks: [1, 2],
    work: "A room-by-room list of defects, the papers, cleaning, and the house-warming.",
    vastu: "The fourth rite of the old text. It asks for a house with door leaves and a roof, a Vastu worship and a feeding before anyone enters.",
    check: "Water, power and drains work, the doors have their leaves, and every defect on the list is closed.",
  },
];

export const STAGE_NOTE =
  "The weeks for each stage are these lessons' own rough estimate for a two-storey house of this size: no source gives them stage by stage. One cement maker's guide gives 10 to 15 months when its stages are added up, and 12 to 24 months for a whole house. Stages overlap, and rain, money and labour change everything.";

/** Total weeks if every stage ran one after another. */
export function stageWeeks(): [number, number] {
  return [STAGES.reduce((s, x) => s + x.weeks[0], 0), STAGES.reduce((s, x) => s + x.weeks[1], 0)];
}

/** Matsya Purana 256.10–11: the Vastu worship is done at five times. */
export const RITES: { key: string; sanskrit: string; name: string; today: string; lesson: LessonSlug }[] = [
  { key: "cord", sanskrit: "sūtrapāta", name: "Laying the cord", today: "Marking the house out on the ground.", lesson: "marking-out" },
  { key: "pillar", sanskrit: "stambhodaya", name: "Raising the pillar", today: "Starting the first column.", lesson: "columns-and-plinth" },
  { key: "door", sanskrit: "dvāra-vaṃśocchraya", name: "Raising the door and the roof beam", today: "Fixing the main door frame. The text names the roof beam with it. In a concrete frame the slab is cast before the walls, so the priest says when this worship is done.", lesson: "walls-and-doors" },
  { key: "entry", sanskrit: "praveśa", name: "Entering the house", today: "The house-warming, griha pravesha.", lesson: "griha-pravesha" },
  { key: "calm", sanskrit: "vāstūpaśamana", name: "Calming the site", today: "The Vastu shanti worship, today usually joined to the house-warming.", lesson: "griha-pravesha" },
];

export const PEOPLE: { who: string; does: string }[] = [
  { who: "Owner", does: "Decides, pays stage by stage, and checks the work against the drawings." },
  { who: "Vastu consultant or priest", does: "Checks the plan against the Vastu rules and names the days for the rites." },
  { who: "Architect", does: "Draws the plan, elevations and sections, and the set of drawings for permission." },
  { who: "Structural engineer", does: "Designs the footings, columns, beams, slabs and staircase, and makes the structural drawings." },
  { who: "Contractor or site supervisor (mestri)", does: "Runs the site: labour, materials, the order of work." },
  { who: "Mason", does: "Brickwork, plaster, concrete work and levels." },
  { who: "Bar bender", does: "Cuts, bends and ties the steel exactly as the drawing shows." },
  { who: "Shuttering carpenter", does: "Builds the moulds and props that hold wet concrete." },
  { who: "Plumber and electrician", does: "Pipes, drains, conduits, wires and boards, before plaster and again after it." },
  { who: "Carpenter, tiler, painter", does: "Doors and windows, floors, and the final coats." },
];

export const DRAWINGS: { name: string; by: string; shows: string }[] = [
  { name: "Site plan", by: "Architect", shows: "The house on the plot: boundaries, road, setbacks and open space, north." },
  { name: "Floor plans", by: "Architect", shows: "Rooms, wall thickness, doors, windows and stairs, with every dimension." },
  { name: "Elevations and sections", by: "Architect", shows: "Heights: plinth, sill, lintel, slab, parapet, and the staircase cut through." },
  { name: "Centre-line drawing", by: "Architect or engineer", shows: "The grid of column centres. The house is marked on the ground from this." },
  { name: "Footing and column drawings", by: "Structural engineer", shows: "Size, depth and steel of each footing and column." },
  { name: "Beam, slab and staircase drawings", by: "Structural engineer", shows: "Bar sizes, spacing, laps, and where bars bend." },
  { name: "Plumbing drawing", by: "Ask your architect who draws it", shows: "Water lines, drain lines, slopes, tanks, sump and septic tank." },
  { name: "Electrical drawing", by: "Ask your architect who draws it", shows: "Every light, fan, switch and socket, the circuits and the main board." },
];

export const CONTRACTS: { kind: string; how: string; risk: string }[] = [
  { kind: "Labour contract", how: "You buy every material. The contractor brings only labour.", risk: "Most control over quality, most work for you." },
  { kind: "Item-rate contract", how: "Each item (a cubic metre of concrete, a square metre of plaster) has a price that covers labour and material. You pay for measured work.", risk: "Fair if measurements are honest and written down." },
  { kind: "Turnkey (lump sum)", how: "One price for the whole house to a written specification.", risk: "A loose specification lets cheaper materials in. Brands and grades must be written." },
];

/** Shares of the total cost, from one builders' guide: estimates only. */
export const COST_SHARE: { part: string; low: number; high: number }[] = [
  { part: "Foundation and plinth", low: 10, high: 15 },
  { part: "Columns, beams and slabs", low: 15, high: 20 },
  { part: "Brickwork and plaster", low: 12, high: 15 },
  { part: "Flooring and tiles", low: 10, high: 12 },
  { part: "Doors, windows and woodwork", low: 10, high: 12 },
  { part: "Electrical and plumbing", low: 10, high: 15 },
  { part: "Painting", low: 7, high: 10 },
  { part: "Kitchen, wardrobes and outside works", low: 10, high: 15 },
];

/* ------------------------------------------------------------------ units */

export const MM_PER_FT = 304.8;
export const FT_PER_M = 1000 / MM_PER_FT;
export const CFT_PER_M3 = FT_PER_M ** 3;
export const SQFT_PER_M2 = FT_PER_M ** 2;

export const mmToIn = (mm: number) => mm / 25.4;
export const inToMm = (inch: number) => inch * 25.4;
export const ftToM = (ft: number) => ft / FT_PER_M;
export const mToFt = (m: number) => m * FT_PER_M;
/** Round to a number of decimals. */
export const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

/* ------------------------------------------------------------------ materials */

export const DRAWINGS_NOTE = "The list follows one builders' guide. The centre-line drawing is added by these lessons. That guide does not list it, but another guide marks the house out from the centre lines of the walls and columns. The guide does not say who draws the plumbing and electrical drawings.";
export const CONTRACTS_NOTE = "The kinds of contract are as one builders' guide describes them.";
/** Two builders' guides. */
export const PAYMENT_RULE = {
  text: "Payments are tied to stages that are finished and checked, not to dates. The advance is kept small, and a part is held back until the end.",
  src: "guides" as Src,
};

/**
 * Building permission, as two state portals, one property site and one news page described it when they were read in
 * December 2026. Second-hand, and quick to change: PERMISSION_NOTE goes with every use.
 */
export const PERMISSION: { where: string; what: string; cite: string }[] = [
  { where: "Telangana: a plot up to 75 sq yd, with a ground or G+1 house", what: "No building permission. The house is registered online.", cite: "the state's BuildNow page of questions and answers" },
  {
    where: "Telangana: other houses",
    what: "The same page says a permission is processed in 21 days. The older TG-bPASS page spoke of approval at once, on the owner's self-certification, for plots up to 500 sq m and buildings up to 10 m high.",
    cite: "the BuildNow and TG-bPASS pages; one property site says BuildNow replaced TG-bPASS in December 2025",
  },
  { where: "Andhra Pradesh", what: "A self-certification scheme of 2025: a licensed technical person files the application online.", cite: "one news page" },
];
export const PERMISSION_NOTE = "These lines come from web pages read in December 2026, not from the text of the rules. Rules and portals change: check the current rule with your local authority before you rely on any of them.";

/** The state's own page of questions and answers, read in December 2026. PERMISSION_NOTE goes with it. */
export const OCCUPANCY = {
  what: "Telangana: the state's BuildNow page of questions and answers exempts individual residential buildings on plots up to 200 sq m, with a height up to 7 m, from the occupancy certificate.",
  plotM2: 200,
  heightM: 7,
};

/** Rainwater harvesting in Telangana: one Act as a law database shows it, and one news page. PERMISSION_NOTE goes with them. */
export const RAINWATER: { what: string; cite: string }[] = [
  {
    what: "Rainwater harvesting structures are required on premises of 200 sq m or more. Building approval requires them, and permanent water and electricity connections come only after they are made.",
    cite: "the Telangana Water, Land and Trees Act, 2002, section 17, as a law database shows it",
  },
  { what: "Hyderabad: the water board made rainwater pits compulsory for premises over 300 sq yd (July 2025).", cite: "one news page" },
];
/** One guide. */
export const RECHARGE_PIT = {
  text: "One guide gives a recharge pit 1.0 to 1.5 m square and 1.5 to 3.0 m deep, filled with boulders, gravel and sand, with a silt trap before it.",
  src: "one" as Src,
};
/**
 * Where a septic tank and its soak pit may stand. The first two rows are IS 2470 (part 1):1985 cl. 3.3.1 and
 * (part 2):1985 cl. 5.3, read in the editions published online (reaffirmed 2001). The last row is one site's.
 */
export const SEPTIC_LOCATION: { rule: string; src: Src; cite?: string }[] = [
  {
    rule: "A septic tank stands open to the sky, as far as possible from the outside wall of the building, not on swampy ground or ground that floods, and where it can be reached for cleaning. The standard gives no distance in metres for the tank itself.",
    src: "IS",
    cite: "IS 2470 (part 1):1985 cl. 3.3.1",
  },
  {
    rule: "The soak pit or trench that takes the tank's outflow into the ground is not closer than 18 m to any source of drinking water, such as a well, and not closer than 6 m to the nearest building people live in. The actual distance is fixed from the soil.",
    src: "IS",
    cite: "IS 2470 (part 2):1985 cl. 5.3",
  },
  {
    rule: "One site asks for the tank itself to stand 3 m from buildings, 5 m from the boundary and 15 m from any source of water. It names no clause for these figures.",
    src: "one",
  },
];
/** The two distances of IS 2470 (part 2):1985 cl. 5.3, for the soak pit or trench. */
export const SOAK_PIT_DISTANCE = { waterM: 18, buildingM: 6, cite: "IS 2470 (part 2):1985 cl. 5.3" };

/** One builders' guide, which cites the National Building Code and IS 1904 for it. Neither was read for this point. */
export const SOIL_TEST = {
  text: "One guide, citing the National Building Code and IS 1904, calls a soil test mandatory for a building above two storeys, and on swelling (black cotton) or filled ground.",
  src: "IS2" as Src,
};
/** One builders' guide on black cotton soil, and two other pages that differ. */
export const BLACK_COTTON = {
  text: "One guide on black cotton soil: a foundation never rests on it, and it is not used for filling back. Where it is only 1 to 1.5 m deep it is removed fully. Where it goes about 4 to 5 m deep, under-reamed piles are used; deeper still, piles or a raft.",
  src: "one" as Src,
  note: "Another guide rejects separate pad footings on this soil. It replaces the top 1.0 to 1.5 m with rammed soil that does not swell, or uses a raft with deep edge beams. A third page, with its rule of a deeper footing, implies that pads are allowed. The structural engineer decides.",
};

/** Uses as the standards body's own page describes them. Of these standards only IS 1489 part 1 was read. */
export const CEMENT_TYPES: { name: string; full: string; standard: string; use: string; src: Src }[] = [
  { name: "OPC 43 / 53", full: "Ordinary Portland cement", standard: "IS 269", use: "The common cement for reinforced concrete, brickwork and plaster in ordinary soil.", src: "IS2" },
  { name: "PPC", full: "Portland pozzolana cement (fly-ash based)", standard: "IS 1489 part 1", use: "Gives off less heat as it sets. Needs longer curing: IS 456 asks for at least 10 days.", src: "IS2" },
  { name: "PSC", full: "Portland slag cement", standard: "IS 455", use: "Resists chlorides and sulphates, the salts in some soils and waters.", src: "IS2" },
];

/** IS 4082:1996 clause 4.2.2: stacking and storage of cement at site. */
export const CEMENT_STORE = {
  cite: "IS 4082:1996 cl. 4.2.2",
  src: "IS" as Src,
  planksAboveFloorMm: [150, 200] as [number, number],
  gapFromOuterWallMm: 600,
  maxBagsHigh: 10,
  maxStackWidth: "four bags long, or 3 m",
  crossStackAbove: 8,
  rules: [
    "A dry, leak-proof shed with few windows and a close-fitting door.",
    "Bags on wooden planks, 150 to 200 mm clear above the floor.",
    "At least 600 mm between the stacks and the outside walls.",
    "No stack more than 10 bags high, so the bottom bags do not turn to lumps.",
    "Stacks more than 8 bags high are laid lengthwise and crosswise in turn, so they do not topple.",
    "Bags are used in the order they came. Each stack carries a label with the date of receipt.",
    "In the monsoon, or for long storage, the stack is wrapped in a plastic sheet that closes over the top.",
  ],
};

export const CEMENT_CHECKS: { check: string; src: Src; cite?: string }[] = [
  { check: "In the standard for PPC, which was read: a bag holds 50 kg on average (25 kg bags are allowed where buyer and maker agree). Cement that has been in a seller's store for more than three months after it was tested may be tested again before it is used, and rejected if it fails.", src: "IS", cite: "IS 1489 (part 1):1991 cl. 10.2, 10.2.1, 13.2" },
  { check: "The date of making is printed on the bag, as a week and year or a month and year. One cement maker says to use it within three months of that date.", src: "one" },
  { check: "No lumps (one builders' guide). One cement maker says to reject bags that are torn or have gone hard.", src: "one" },
  { check: "Rubbed between the fingers it feels smooth, not gritty.", src: "one" },
  { check: "A hand pushed into the bag feels cool.", src: "one" },
];

/** IS 1786:2008 Table 3: least elongation before breaking, in percent. More elongation = more warning before failure. */
export const STEEL_GRADES: { grade: string; yieldMPa: number; elongation: number; note?: string }[] = [
  { grade: "Fe 415", yieldMPa: 415, elongation: 14.5 },
  { grade: "Fe 415D", yieldMPa: 415, elongation: 18 },
  { grade: "Fe 500", yieldMPa: 500, elongation: 12 },
  { grade: "Fe 500D", yieldMPa: 500, elongation: 16, note: "D marks the more ductile bar: it must stretch at least 16% before it breaks, against 12% for Fe 500." },
  { grade: "Fe 550", yieldMPa: 550, elongation: 10 },
  { grade: "Fe 550D", yieldMPa: 550, elongation: 14.5 },
  { grade: "Fe 600", yieldMPa: 600, elongation: 10 },
];

/** IS 1786:2008 Table 2: how far a batch of bars may differ from the nominal mass per metre. */
export const BAR_MASS_TOLERANCE: { upToMm: number; label: string; percent: number; src: Src }[] = [
  { upToMm: 10, label: "up to 10 mm", percent: 7, src: "IS" },
  { upToMm: 16, label: "over 10 mm, up to 16 mm", percent: 5, src: "IS" },
  { upToMm: 99, label: "over 16 mm", percent: 3, src: "IS" },
];

export const BAR_SIZES_MM = [8, 10, 12, 16, 20, 25];

/** Mass of a steel bar in kg per metre: d² / 162 (from steel at 7,850 kg per cubic metre). */
export function barWeight(dMm: number): number {
  return (dMm * dMm) / 162;
}

/** The tolerance on mass for a bar size, in percent (batch). */
export function barTolerance(dMm: number): number {
  return (BAR_MASS_TOLERANCE.find((t) => dMm <= t.upToMm) ?? BAR_MASS_TOLERANCE[2]).percent;
}

export const STEEL_RULES: { rule: string; src: Src; cite?: string }[] = [
  { rule: "Each bar should carry marks rolled into it that show the maker's name or brand. The tag on each bundle gives the lot number, the grade and the size, and the maker gives a test certificate: ask for it.", src: "IS", cite: "IS 1786:2008 cl. 12.4, 13.2, 13.3" },
  { rule: "Weigh one metre cut from a few bars and compare with d² / 162. A batch may differ by 7% up to 10 mm, by 5% above 10 mm and up to 16 mm, and by 3% above 16 mm. One bar on its own may be lighter by up to 8%, 6% and 4%.", src: "IS", cite: "IS 1786:2008 Table 2" },
  { rule: "Bars of different kinds, sizes and lengths are stored apart. The standard calls it desirable to paint the bar ends in a separate colour for each class of steel.", src: "IS", cite: "IS 4082:1996 cl. 4.13.1, 4.13.3" },
  { rule: "Bars are stored so that they do not bend out of shape or rust. For long storage they are stacked at least 150 mm above the ground and given a coat of cement wash.", src: "IS", cite: "IS 4082:1996 cl. 4.13.2, 4.13.4" },
  { rule: "When the bars go into the work they are free of loose mill scale, loose rust, paint, oil, mud and anything else that weakens the grip of the concrete.", src: "IS", cite: "IS 456 cl. 5.6.1" },
  { rule: "Bars usually come 12 m long. The bar bender cuts and bends them to a list made from the structural drawing, the bar bending schedule: for each bar its diameter, shape, number and cut length.", src: "guides" },
];

/** IS 1077:1992 clauses 6.1 (sizes) and 7 (water absorption, efflorescence): common burnt clay bricks. */
export const BRICK = {
  cite: "IS 1077:1992",
  sizesMm: [
    { name: "Modular", l: 190, w: 90, h: 90, src: "IS" as Src },
    { name: "Non-modular", l: 230, w: 110, h: 70, src: "IS" as Src },
  ],
  absorption: { maxPct: 20, maxPctStrong: 15, text: "After 24 hours in cold water a brick may gain at most 20% of its weight (15% for the stronger classes, above class 12.5).", src: "IS" as Src },
  efflorescence: { text: "White salt on the surface may be no worse than 'moderate' (and 'slight' for the stronger classes).", src: "IS" as Src },
  siteChecks: [
    { check: "Two bricks struck together ring clearly. A dull sound means a crack or poor burning.", src: "guides" as Src },
    { check: "A fingernail or a steel point leaves no scratch.", src: "one" as Src },
    { check: "Dropped from about a metre, it does not break.", src: "one" as Src },
    { check: "A broken brick is the same colour right through, with no lumps or holes.", src: "one" as Src },
  ],
};

export const BLOCKS: { name: string; what: string; care: string; src: Src }[] = [
  { name: "Fly-ash brick", what: "Made from fly ash with lime or cement, gypsum and sand or stone dust. The standard sizes are the same as for clay bricks (IS 12894:2002).", care: "Quality depends on the mix, the pressing and the curing at the yard.", src: "guides" },
  { name: "Solid or hollow concrete block", what: "Larger units, so a wall has fewer joints and goes up faster.", care: "No site checks were found on the pages opened. The engineer names the block and its strength.", src: "one" },
  { name: "AAC block", what: "A light, airy block: a third to a quarter of the weight of clay brick.", care: "Laid in a thin bed of block adhesive, 2 to 5 mm, not in thick mortar. Not soaked: only the faces are dampened.", src: "guides" },
];

/** IS 456:2000 clause 5.4 and Table 1: water for mixing and curing. */
export const WATER_LIMITS = {
  cite: "IS 456:2000 cl. 5.4, Table 1",
  src: "IS" as Src,
  rule: "Clean, and free from harmful amounts of oils, acids, alkalis, salts, sugar and organic matter. Water fit to drink is generally fit for concrete.",
  /** All seven rows were read in the standard: clause 5.4.2 for the pH, Table 1 for the rest. */
  limits: [
    { what: "Organic solids", max: "200 mg per litre", src: "IS" as Src },
    { what: "Inorganic solids", max: "3,000 mg per litre", src: "IS" as Src },
    { what: "Sulphates (as SO3)", max: "400 mg per litre", src: "IS" as Src },
    { what: "Chlorides, plain concrete", max: "2,000 mg per litre", src: "IS" as Src },
    { what: "Chlorides, reinforced concrete", max: "500 mg per litre", src: "IS" as Src },
    { what: "Suspended matter", max: "2,000 mg per litre", src: "IS" as Src },
    { what: "pH", max: "not less than 6", src: "IS" as Src },
  ],
  borewell: "One builders' guide adds: have the water from every source tested before the work starts, ground water included.",
};

export const SAND_RULES: { rule: string; src: Src; cite?: string }[] = [
  { rule: "Sand is natural sand, or sand made by crushing stone or gravel. The standard sorts it by fineness into four grading zones.", src: "IS", cite: "IS 383:1970 cl. 2.1, 4.3 (the edition read; a 2016 edition exists)" },
  { rule: "Quarry dust is not the same thing as manufactured (crushed stone) sand.", src: "one" },
  { rule: "Silt and clay weaken the mix. Bottle test: shake sand in salt water, let it settle for three to four hours, and compare the silt layer on top with the sand below. One guide takes 8% as the limit.", src: "one" },
  { rule: "Damp sand takes up more room than dry sand: it 'bulks'. Two guides put the most bulking at 20 to 40%.", src: "guides" },
  { rule: "Where materials are measured by volume, an allowance is made for the bulking of damp sand.", src: "IS", cite: "IS 456 cl. 10.2.4" },
  { rule: "Sea sand: one cement maker's guide says its salt harms the steel and the plaster.", src: "one" },
];

export const AGGREGATE_RULES: { rule: string; src: Src; cite?: string }[] = [
  { rule: "For most work, stone of 20 mm is suitable.", src: "IS", cite: "IS 456 cl. 5.3.3" },
  { rule: "The standard's table of least cement and grade for each exposure is written for stone of 20 mm nominal size.", src: "IS", cite: "IS 456 Table 5" },
  { rule: "Stone is hard, strong, dense, durable and clean, free of coatings. Flaky and long pieces are avoided as far as possible.", src: "IS", cite: "IS 383:1970 cl. 3.1" },
];

/** Builders' thumb rules for a whole house, per square foot of built-up area: for a first rough order only. */
export const THUMB_QUANTITIES: { what: string; unit: string; low: number; high: number }[] = [
  { what: "Cement", unit: "bags", low: 0.4, high: 0.5 },
  { what: "Steel", unit: "kg", low: 3.5, high: 4.5 },
  { what: "Sand", unit: "cu ft", low: 0.8, high: 1.0 },
  { what: "Stone (aggregate)", unit: "cu ft", low: 1.0, high: 1.2 },
];
export const THUMB_NOTE = "Thumb rules from one builders' guide. The engineer's bill of quantities replaces them as soon as the drawings exist.";

/** Rough quantities for a built-up area in square feet: [low, high] for each row of THUMB_QUANTITIES. */
export function thumbQuantities(builtUpSqFt: number): { what: string; unit: string; low: number; high: number }[] {
  return THUMB_QUANTITIES.map((q) => ({ ...q, low: q.low * builtUpSqFt, high: q.high * builtUpSqFt }));
}

/* ------------------------------------------------------------------ concrete (IS 456:2000) */

export type Exposure = "Mild" | "Moderate" | "Severe" | "Very severe" | "Extreme";

/** IS 456:2000 Tables 3, 5 and 16: what each exposure means, the least grade for reinforced concrete, and the cover. */
export const EXPOSURE: { exposure: Exposure; means: string; house: string; minGrade: string; minCementKg: number; maxWaterCement: number; coverMm: number }[] = [
  { exposure: "Mild", means: "Surfaces protected against weather, away from the coast.", house: "Inside faces: floor slabs and beams within rooms, inner columns.", minGrade: "M20", minCementKg: 300, maxWaterCement: 0.55, coverMm: 20 },
  { exposure: "Moderate", means: "Exposed to rain or condensation, always under water, or buried in soil that is not aggressive.", house: "Footings and columns below ground, outside faces that take rain, sunshades, the roof.", minGrade: "M25", minCementKg: 300, maxWaterCement: 0.5, coverMm: 30 },
  { exposure: "Severe", means: "Severe rain, wetting and drying by turns, or the coast.", house: "A house near the sea.", minGrade: "M30", minCementKg: 320, maxWaterCement: 0.45, coverMm: 45 },
  { exposure: "Very severe", means: "Sea-water spray, corrosive fumes, or aggressive soil and ground water.", house: "Rare for a house.", minGrade: "M35", minCementKg: 340, maxWaterCement: 0.45, coverMm: 50 },
  { exposure: "Extreme", means: "In the tidal zone, or in direct touch with aggressive chemicals.", house: "Not a house.", minGrade: "M40", minCementKg: 360, maxWaterCement: 0.4, coverMm: 75 },
];

/** IS 456:2000 Table 9: nominal mix, by weight, for each 50 kg bag of cement. Clause 9.3 allows nominal mix only up to M20. */
export const NOMINAL_MIX: { grade: string; aggregateKg: number; waterL: number; siteRatio?: string }[] = [
  { grade: "M5", aggregateKg: 800, waterL: 60 },
  { grade: "M7.5", aggregateKg: 625, waterL: 45, siteRatio: "1 : 4 : 8" },
  { grade: "M10", aggregateKg: 480, waterL: 34, siteRatio: "1 : 3 : 6" },
  { grade: "M15", aggregateKg: 330, waterL: 32, siteRatio: "1 : 2 : 4" },
  { grade: "M20", aggregateKg: 250, waterL: 30, siteRatio: "1 : 1.5 : 3" },
];

/**
 * Most water for reinforced concrete, in litres for each 50 kg bag: the water-cement ratio of IS 456 Table 5 times 50.
 * Mild exposure 0.55 (27.5 L), moderate 0.50 (25 L). Table 9's own figure for M20 is 30 L, and its note 2 (Amendment 3)
 * says durability may need less.
 */
export const RCC_WATER_PER_BAG_L = { mild: Math.round(EXPOSURE[0].maxWaterCement * 500) / 10, moderate: Math.round(EXPOSURE[1].maxWaterCement * 500) / 10 };

export const NOMINAL_MIX_NOTE =
  "The standard gives the nominal mix by weight: the total of sand and stone for each 50 kg bag, and a top figure for water. Reinforced concrete may need less water than that to last (Table 9, note 2, as amended). Its own limit is 0.55 parts of water to 1 part of cement by weight in mild exposure, which is 27.5 litres a bag, and 0.50 in moderate exposure, 25 litres a bag (Table 5). Sand to stone is generally 1 : 2 (between 1 : 1½ and 1 : 2½). The ratios by volume (1 : 1.5 : 3 for M20) are site practice, as two builders' guides give them. Nominal mix is allowed only up to M20 (clause 9.3): above that the mix is designed.";

/** Grade name to strength: M20 = 20 N/mm² on a 150 mm cube at 28 days. */
export function gradeStrength(grade: string): number {
  return Number(grade.replace("M", ""));
}

export interface MixEstimate {
  cementBags: number;
  cementKg: number;
  sandM3: number;
  stoneM3: number;
  /** Table 9's top figure for water for this many bags, in litres. Reinforced concrete is further limited by Table 5: see RCC_WATER_PER_BAG_L. */
  waterMaxL: number | null;
}

/**
 * Materials for a volume of concrete mixed by volume ratio 1 : sand : stone. An estimate for ordering, not a mix design.
 * Dry materials take about 1.54 times the wet volume (a thumb rule on two builders' pages); cement is taken at 1,440 kg per cubic metre (one page).
 */
export function concreteMaterials(volumeM3: number, sand = 1.5, stone = 3, waterPerBagL: number | null = 30): MixEstimate {
  const dry = volumeM3 * DRY_FACTOR;
  const parts = 1 + sand + stone;
  const cementKg = (dry / parts) * CEMENT_KG_PER_M3;
  const cementBags = cementKg / 50;
  return {
    cementBags,
    cementKg,
    sandM3: (dry * sand) / parts,
    stoneM3: (dry * stone) / parts,
    waterMaxL: waterPerBagL === null ? null : cementBags * waterPerBagL,
  };
}
export const DRY_FACTOR = 1.54;
export const CEMENT_KG_PER_M3 = 1440;

/** IS 456:2000 clause 7.1: workability by slump. */
export const SLUMP: { work: string; degree: string; slumpMm: string }[] = [
  { work: "Lightly reinforced slabs, beams, walls and columns; floors; strip footings", degree: "Low", slumpMm: "25–75" },
  { work: "Heavily reinforced slabs, beams, walls and columns", degree: "Medium", slumpMm: "50–100" },
  { work: "Pumped concrete", degree: "Medium", slumpMm: "75–100" },
  { work: "Trench fill", degree: "High", slumpMm: "100–150" },
];

/** IS 456:2000 clauses 26.4.1, 26.4.2.1, 26.4.2.2 and Table 16. Nominal cover is measured to the outermost steel, links included (cl. 26.4.1). The column figure of cl. 26.4.2.1 is stated for the longitudinal (main) bar: see COVER_NOTE. */
export const COVER: { part: string; coverMm: string; rule: string; cite: string }[] = [
  { part: "Footing", coverMm: "50", rule: "At least 50 mm.", cite: "cl. 26.4.2.2" },
  { part: "Column", coverMm: "40", rule: "At least 40 mm to the main bars, and not less than the bar's own diameter. A column whose smaller side is 200 mm or less, with bars up to 12 mm, may have 25 mm.", cite: "cl. 26.4.2.1" },
  { part: "Beam or slab, inside (mild exposure)", coverMm: "20", rule: "At least 20 mm. With main bars up to 12 mm this may be 5 mm less.", cite: "Table 16 and note 1" },
  { part: "Beam or slab that takes rain (moderate exposure)", coverMm: "30", rule: "At least 30 mm.", cite: "Table 16" },
];

/** Where cover is measured from. */
export const COVER_NOTE =
  "Cover is measured from the concrete face to the nearest steel, links and stirrups included (IS 456 cl. 26.4.1). For a column the standard states its 40 mm for the main upright bars (cl. 26.4.2.1). The engineer's drawing says which is meant: follow it.";

export const COVER_TOLERANCE = "Unless the drawing says otherwise, the real cover should not be less than the figure, and not more than 10 mm over it (IS 456 cl. 12.3.2).";

/** IS 456:2000 clause 13.5.1: moist curing. */
export const CURING = {
  cite: "IS 456:2000 cl. 13.5.1",
  opcDays: 7,
  blendedDays: 10,
  hotDryDays: 10,
  recommendedBlendedDays: 14,
  how: "Keep the surface wet all the time: by ponding water on it, or under wet sacking or hessian.",
  other: [
    { what: "Brickwork in hot, dry weather (not brickwork in mud mortar)", days: 7, cite: "IS 2212:1991 cl. 11.10" },
    { what: "Plaster", days: 7, cite: "IS 1661:1972 cl. 16.2" },
  ],
};

/** Least days of curing for concrete. */
export function curingDays(cement: "OPC" | "PPC" | "PSC", hotDry = false): number {
  if (cement !== "OPC") return CURING.blendedDays;
  return hotDry ? CURING.hotDryDays : CURING.opcDays;
}

/** IS 456:2000 clause 11.3.1: least time before formwork is struck (ordinary Portland cement, 15°C or warmer, cured properly). */
export const STRIP_TIMES: { key: string; what: string; time: string; days: number; note?: string }[] = [
  { key: "sides", what: "Side forms of columns, walls and beams", time: "16 to 24 hours", days: 1 },
  { key: "slab-soffit", what: "Sheets under a slab", time: "3 days", days: 3, note: "Props are put back at once." },
  { key: "beam-soffit", what: "Sheets under a beam", time: "7 days", days: 7, note: "Props are put back at once." },
  { key: "slab-props-short", what: "Props under a slab spanning up to 4.5 m", time: "7 days", days: 7 },
  { key: "slab-props-long", what: "Props under a slab spanning over 4.5 m", time: "14 days", days: 14 },
  { key: "beam-props-short", what: "Props under a beam spanning up to 6 m", time: "14 days", days: 14 },
  { key: "beam-props-long", what: "Props under a beam spanning over 6 m", time: "21 days", days: 21 },
];

export const STRIP_NOTE =
  "These times are for ordinary Portland cement, in weather not colder than 15 °C, with proper curing. The standard's real test is strength: forms stay until the concrete is at least twice as strong as the stress it will then carry (IS 456 cl. 11.3). For other cements and colder weather it says the times may be suitably changed: with PPC, ask the engineer. Props left under a slab must safely carry its full weight together with any load that comes on it during curing or further building (IS 456 cl. 11.3.2).";

/** IS 456:2000 clause 15.2.2: least number of samples for a volume of one grade of concrete. Each sample makes three cubes. */
export function cubeSamples(volumeM3: number): number {
  if (volumeM3 <= 0) return 0;
  if (volumeM3 <= 5) return 1;
  if (volumeM3 <= 15) return 2;
  if (volumeM3 <= 30) return 3;
  if (volumeM3 <= 50) return 4;
  return 4 + Math.ceil((volumeM3 - 50) / 50);
}
export const CUBES_PER_SAMPLE = 3;
export const CUBE_NOTE = "Samples are taken at random, so that every batch has a fair chance of being tested. Three cubes are made from each sample and crushed at 28 days; the average of the three is the result (IS 456 cl. 15.2 to 15.4). At least one sample is taken in every work shift (note to cl. 15.2.2).";

/** IS 456:2000 clause 26.2.1.1: design bond stress for plain bars in tension, N/mm². Deformed (ribbed) bars: 60% more. */
export const BOND_STRESS: Record<string, number> = { M20: 1.2, M25: 1.4, M30: 1.5, M35: 1.7, M40: 1.9 };

/** Development length in bar diameters for a ribbed bar in tension: 0.87 fy / (4 × 1.6 × bond stress). */
export function devLengthFactor(fy: number, grade: string): number {
  const tau = BOND_STRESS[grade];
  if (!tau) return NaN;
  return (0.87 * fy) / (4 * 1.6 * tau);
}

/** Basic lap length for a bar in bending tension, in mm: the development length or 30 diameters, whichever is more (cl. 26.2.5.1). The 1.4 and 2.0 increases of cl. 26.2.5.1 (c) for some top and corner bars are not applied. */
export function lapLengthMm(dMm: number, fy = 500, grade = "M20"): number {
  return Math.ceil(Math.max(devLengthFactor(fy, grade), 30) * dMm);
}

export const LAP_RULES: { rule: string; cite: string }[] = [
  { rule: "A lap in bending tension is at least as long as the development length, and never less than 30 bar diameters. It is 1.4 times as long for a bar at the top of the concrete as cast, or at a corner, where the cover is less than twice the bar's thickness, and at a corner also where laps lie close together. It is twice as long where both are true.", cite: "IS 456 cl. 26.2.5.1 (c)" },
  { rule: "A lap in compression is as long as the development length in compression, and never less than 24 diameters.", cite: "IS 456 cl. 26.2.5.1" },
  { rule: "Bars thicker than 32 mm are not lapped; they are welded or joined with couplers.", cite: "IS 456 cl. 26.2.5.1, as amended" },
  { rule: "Where the earthquake code applies, column laps are made only in the middle half of the column's height. Not more than half the bars are lapped at one level. Links sit no more than 150 mm apart along the lap.", cite: "IS 13920:1993 cl. 7.2.1" },
];

export const POUR_RULES: { rule: string; cite: string }[] = [
  { rule: "Concrete is mixed in a mechanical mixer until it is the same colour all through. As a guide, the mixing time is at least 2 minutes.", cite: "IS 456 cl. 10.3, 10.3.1" },
  { rule: "It is placed as near as possible to where it stays, and placed and compacted before it starts to set.", cite: "IS 456 cl. 13.2" },
  { rule: "As a general guide, it is not dropped from more than 1.5 m, so that the stone does not separate from the mortar.", cite: "IS 456 cl. 13.2" },
  { rule: "It is compacted with a mechanical vibrator, worked around the bars and into the corners. Too much and too little vibration both do harm.", cite: "IS 456 cl. 13.3" },
  { rule: "Joints are a weakness. Concreting goes on without a stop up to a joint, and the designer shows where joints may be.", cite: "IS 456 cl. 13.4" },
];

/* ------------------------------------------------------------------ marking out */

/** The diagonal of a rectangle a × b. */
export function diagonal(a: number, b: number): number {
  return Math.hypot(a, b);
}

/** Is a corner square? Sides p and q meeting at the corner and the measured third side r. Returns the error in the units given. */
export function squareError(p: number, q: number, r: number): number {
  return r - Math.hypot(p, q);
}

export const SETTING_OUT: { step: string; src: Src }[] = [
  { step: "Work from the centre-line drawing: the grid of column centres with every distance written on it.", src: "guides" },
  { step: "Fix two base lines first, the front setback line and one side boundary line, from the sanctioned plan. Everything else is measured from them.", src: "one" },
  { step: "Turn a square corner with the 3-4-5 rule. A bigger triangle of the same shape (6-8-10, 9-12-15) may be used; one guide scales it up on long walls, where a small tape error matters less.", src: "guides" },
  { step: "Mark all four corners. Check that opposite sides are equal, then measure both diagonals. With equal opposite sides and equal diagonals, every corner is square.", src: "calc" },
  { step: "Carry every centre line out to reference pegs about 2 m beyond the digging, so the lines survive the pits.", src: "one" },
  { step: "Mark the width of each trench or pit on the ground with lime powder along a stretched thread.", src: "one" },
  { step: "One guide sets a fixed level mark, a benchmark, on a masonry pillar. Another carries levels from a fixed mark with a water-level tube.", src: "one" },
];

/* ------------------------------------------------------------------ foundation */

export const EXCAVATION = {
  minDepthM: { value: 0.5, text: "A foundation goes at least 50 cm below the natural ground. Only on rock, or other ground that the weather does not wear away, may removing the top soil be enough.", cite: "IS 1904:1986 cl. 7.2", src: "IS" as Src },
  berm: { fraction: 1 / 3, text: "Dug soil is kept back from the edge. The safety code asks for a clear strip at least a third as wide as the final depth of the digging, or as the design requires. The code is written for trenches 1.5 m deep and more.", cite: "IS 3764:1992 cl. 1.2, 7.1", src: "IS" as Src },
  deep: { overM: 1.5, text: "In soil, a trench more than 1.5 m deep has its sides shored (held up with supports), or sloped back. The need for support is to be looked at in shallower digging too.", cite: "IS 3764:1992 cl. 5.1.1 and its notes", src: "IS" as Src },
  typicalDepthM: { low: 1.2, high: 1.8, text: "For a two-storey house on firm soil, one guide gives 1.2 to 1.8 m. The engineer fixes the depth from the soil.", src: "one" as Src },
  bed: { text: "The bottom of the pit is watered and rammed, and no soft spot is left. Where a pit was dug too deep, the extra depth is filled with concrete.", src: "one" as Src },
  water: { text: "Water that collects in a pit is pumped out.", src: "one" as Src },
};

/** The clear strip of IS 3764 cl. 7.1 for a pit of this depth: a third of the depth (same unit as the depth). The code itself applies from 1.5 m. */
export function bermWidth(depth: number): number {
  return depth * EXCAVATION.berm.fraction;
}

/** IS 6313 (part 2):2001: anti-termite treatment of the soil before and during construction. Later editions exist. */
export const ANTI_TERMITE: { where: string; rate: string; litresPerM2: number; cite: string }[] = [
  { where: "Brick or stone (masonry) foundations: the bottom of each trench, and its sides up to about 300 mm", rate: "5 litres per square metre", litresPerM2: 5, cite: "cl. 7.2.1" },
  { where: "Brick or stone (masonry) foundations: the earth filled back against the foundation, on each side", rate: "7.5 litres per square metre of the vertical face", litresPerM2: 7.5, cite: "cl. 7.2.2" },
  {
    where: "Reinforced concrete foundations: the treatment need not start at the bottom of the pits, because termites cannot get through dense concrete. It starts 500 mm below ground level, on the soil that touches the vertical faces of the concrete",
    rate: "7.5 litres per square metre",
    litresPerM2: 7.5,
    cite: "cl. 7.3.1",
  },
  { where: "Top of the rammed earth filling inside the plinth, before the sand bed or sub-grade of the floor is laid", rate: "5 litres per square metre", litresPerM2: 5, cite: "cl. 7.4" },
  {
    where: "Along every junction of a wall or column with the floor, before the sub-grade is laid: poured into a small channel, with rod holes 150 mm apart going down to ground level",
    rate: "7.5 litres per square metre of the vertical wall or column face",
    litresPerM2: 7.5,
    cite: "cl. 7.5",
  },
];
/** The row for the top of the plinth filling (cl. 7.4). */
export const ANTI_TERMITE_FILLING = ANTI_TERMITE[3];
export const ANTI_TERMITE_NOTE =
  "The figures are from the 2001 edition, which was read. A later edition exists: ask which one the applicator follows.";

export const FOOTING_RULES: { rule: string; src: Src; cite?: string }[] = [
  { rule: "A bed of lean concrete (PCC) goes under every footing, on a clean, level pit bottom, and keeps soil out of the footing concrete. One guide gives 50 to 100 mm, another 75 to 150 mm.", src: "guides" },
  { rule: "The footing is at least 150 mm thick at its edge.", src: "IS", cite: "IS 456 cl. 34.1.2" },
  { rule: "Cover to the footing steel is at least 50 mm.", src: "IS", cite: "IS 456 cl. 26.4.2.2" },
  { rule: "The steel sits on small concrete cover blocks, never on soil or broken brick.", src: "guides" },
  { rule: "Concrete buried in soil that does not attack it is in 'moderate' exposure: the least grade for reinforced concrete there is M25. Soil or ground water that attacks concrete puts it in a harsher class.", src: "IS", cite: "IS 456 Tables 3 and 5" },
  { rule: "The column's bars are carried down into the footing, or starter bars (dowels) are left in it for them: at least four bars, and at least 0.5% of the column's cross-section.", src: "IS", cite: "IS 456 cl. 34.4.1, 34.4.3" },
  { rule: "Earth is filled back in layers of not more than 250 mm, each watered and rammed.", src: "one" },
];

/** The first three rows are plain definitions. The raft's rule of thumb and the pile depth are each from one guide. */
export const FOUNDATION_TYPES_NOTE = "The names are plain definitions. Which kind a house gets is the structural engineer's decision, from the soil.";
export const FOUNDATION_TYPES: { name: string; when: string }[] = [
  { name: "Isolated footing", when: "One pad under each column." },
  { name: "Combined footing", when: "One pad under two or more columns that stand so close that their footings would overlap." },
  { name: "Strip footing", when: "A continuous strip under a load-bearing wall or a close row of columns." },
  { name: "Raft", when: "One slab under the whole house. One guide uses it on weak soil, or where the footings would cover more than about half the area of the building." },
  { name: "Under-reamed piles", when: "Bored piles with a bulb near the bottom. One guide uses them where black cotton soil goes about 4 to 5 m deep." },
];

/* ------------------------------------------------------------------ columns and plinth */

/** One sentence on where the earthquake code applies, for notes under tables. The full note is SEISMIC_NOTE. */
export const SEISMIC_NOTE_SHORT =
  "The earthquake code (IS 13920) must be followed in seismic zones III, IV and V. Zone II is not on that list. Ask your engineer which zone your site is in.";

export const COLUMN_RULES: { rule: string; cite: string; src: Src }[] = [
  { rule: "A rectangular column has at least four main bars (a round one six), each at least 12 mm thick.", cite: "IS 456 cl. 26.5.3.1", src: "IS" },
  { rule: "The main steel is at least 0.8% and at most 6% of the column's cross-section. Where bars are lapped it should usually stay within 4%. In a column bigger than its load needs, the 0.8% is counted on the area the load needs.", cite: "IS 456 cl. 26.5.3.1 (a), (b)", src: "IS" },
  { rule: "Links (ties) are at least a quarter of the thickest main bar, and never under 6 mm.", cite: "IS 456 cl. 26.5.3.2, as corrected by Amendment 1", src: "IS" },
  { rule: "Links sit no further apart than the column's smaller side, 16 times the thinnest main bar, or 300 mm, whichever is least.", cite: "IS 456 cl. 26.5.3.2", src: "IS" },
  { rule: "Cover to a column's main bars is at least 40 mm, and not less than the bar's own thickness. A column whose smaller side is 200 mm or less, with bars up to 12 mm, may have 25 mm.", cite: "IS 456 cl. 26.4.2.1", src: "IS" },
  { rule: "In the earthquake code a link is a closed loop with its two ends bent 135° into the core, each end at least 10 link diameters long and not under 75 mm.", cite: "IS 13920:1993 cl. 3", src: "IS" },
  { rule: "Under the earthquake code a column is at least 200 mm on its smaller side, and 300 mm where beams span more than 5 m or the column stands more than 4 m unsupported.", cite: "IS 13920:1993 cl. 7.1.2", src: "IS" },
  { rule: "Under the earthquake code, laps are only in the middle half of the height, with not more than half the bars lapped at one level.", cite: "IS 13920:1993 cl. 7.2.1", src: "IS" },
  { rule: "Under the earthquake code, links are closer than the general rule: no more than half the column's smaller side apart. Near each beam joint they are closer still: no more than a quarter of the smaller side and never more than 100 mm apart, though they need not be closer than 75 mm.", cite: "IS 13920:1993 cl. 7.3.3, 7.4.1, 7.4.6", src: "IS" },
];

/** Where the earthquake code must be followed. IS 13920:1993 cl. 1.1.1 as amended and cl. 7.1.1; towns from IS 1893 (part 1):2002 Annex E. All read in their text. */
export const SEISMIC_NOTE =
  "IS 13920 is the code for reinforced concrete that has to resist earthquakes. Its 1993 edition, as amended, says it must be followed in seismic zones III, IV and V. Zone II is not on that list. Its column rules are written for columns that carry more than a set load (cl. 7.1.1), which the engineer checks. In the town list of IS 1893 (part 1):2002 (Annex E), Hyderabad, Kurnool and Visakhapatnam are in zone II, and Vijayawada and Nellore are in zone III. Both codes have newer editions, so ask your engineer which zone your site is in today, and whether your drawing follows the earthquake code.";
export const SEISMIC_TOWNS = { zone2: ["Hyderabad", "Kurnool", "Visakhapatnam"], zone3: ["Vijayawada", "Nellore"], cite: "IS 1893 (part 1):2002 Annex E" };

export const COLUMN_NOTE =
  SEISMIC_NOTE_SHORT + " IS 13920 was read in its 1993 edition. A 2016 edition is in force and one slide deck reports different figures from it (a least column width of 300 mm, which is more; hook ends of 6 diameters and at least 65 mm, which is less). The engineer's drawing follows the current code and settles it.";

export const PLINTH_RULES: { rule: string; src: Src; cite?: string }[] = [
  { rule: "The plinth beam links the columns at floor level and spreads the load of the ground-floor walls, which limits cracks from uneven settlement.", src: "guides" },
  { rule: "The floor of the house stands at least 450 mm above the ground around it, as one guide quotes the National Building Code. Another guide gives 300 mm as the least and 450 to 600 mm as better.", src: "IS2", cite: "National Building Code, as one guide quotes it" },
  { rule: "A damp-proof course of rich concrete with a waterproofing compound is laid at plinth level before the walls start. One guide gives 25 to 40 mm, another 25 mm.", src: "guides" },
  { rule: "The floor is filled with earth in layers of not more than 250 mm, each watered and rammed. Black cotton soil is not used for filling.", src: "one" },
  { rule: "The top of the rammed filling is treated against termites before the base of the floor is laid. The standard calls that base the sand bed or sub-grade.", src: "IS", cite: "IS 6313 (part 2):2001 cl. 7.4" },
];

/* ------------------------------------------------------------------ walls and doors */

/** IS 2212:1991, code of practice for brickwork. */
export const BRICKWORK: { rule: string; cite: string }[] = [
  { rule: "Bricks are soaked just long enough for water to get right through them, and are dry on the skin when laid. A note in the standard gives one way to find the time: soak a few bricks and break them.", cite: "cl. 10" },
  { rule: "Every brick sits on a full bed of mortar, and every joint is filled, with no hollows.", cite: "cl. 11.1.1" },
  { rule: "A brick with a deep (20 mm) frog is laid frog down; with a shallow (10 mm) frog, either way.", cite: "cl. 11.1.2" },
  { rule: "No part of a wall rises more than one metre above the rest of the work.", cite: "cl. 11.1.4" },
  { rule: "Where work stops, the end is stepped back (racked back). Leaving teeth (toothing) is only for a future extension.", cite: "cl. 11.1.4, 11.1.6" },
  { rule: "Door and window frames are best fixed as the wall rises. Wooden frames are held by hold-fasts set firmly in the brickwork, or in slots that are filled afterwards with cement mortar or concrete. Iron hold-fasts get a coat of bitumen; wood that touches the wall gets a preservative.", cite: "cl. 11.7.1, 11.7.4" },
  { rule: "Where a half-brick (4½ inch) partition wall is reinforced, the steel generally goes in every third or fourth course and is anchored at its ends. Round bars are no thicker than 8 mm, and the mortar is generally about 1 : 4.", cite: "cl. 11.8" },
  { rule: "In hot, dry weather, brickwork is kept wet all the time for at least seven days. Brickwork in mud mortar is not cured.", cite: "cl. 11.10" },
  { rule: "Sleeves and chases for pipes are left while building, so finished work is not cut later.", cite: "cl. 11.11" },
];

export const WALL_PRACTICE: { rule: string; src: Src; cite?: string }[] = [
  { rule: "Mortar: builders' guides give 1 part cement to 6 parts sand for brickwork; one also allows 1 : 4. For reinforced brickwork, such as a half-brick wall with steel in it, the standard gives about 1 : 4.", src: "guides", cite: "IS 2212:1991 cl. 11.8.5 for reinforced brickwork" },
  { rule: "Mortar joints are not more than 10 mm thick, and vertical joints are broken: never one above another.", src: "guides" },
  { rule: "Where a wall meets a column or beam, chicken mesh is fixed along the whole joint before plaster, against separation cracks. Guides give a strip 150 to 300 mm wide.", src: "guides" },
  { rule: "One guide fills the gap left between the top of a wall and the beam above it with non-shrink grout.", src: "one" },
  { rule: "A lintel rests about 150 mm on the wall at each end.", src: "one" },
];

export interface BrickEstimate {
  perSqFt: number;
  bricks: number;
  withWaste: number;
}

/** Bricks for a wall face of `areaSqFt`, `layers` = 1 for a 4½ inch wall and 2 for a 9 inch wall. The default is the non-modular 230 × 110 × 70 mm brick that IS 1077 also allows (its standard modular brick is 190 × 90 × 90 mm), with 10 mm joints. Measure your own bricks: sizes vary by kiln. */
export function brickCount(areaSqFt: number, layers: 1 | 2, lengthMm = 230, heightMm = 70, jointMm = 10, waste = 0.05): BrickEstimate {
  const perM2 = (1e6 / ((lengthMm + jointMm) * (heightMm + jointMm))) * layers;
  const perSqFt = perM2 / SQFT_PER_M2;
  const bricks = perSqFt * areaSqFt;
  return { perSqFt, bricks, withWaste: bricks * (1 + waste) };
}

/* ------------------------------------------------------------------ slab and beams */

export const SLAB_RULES: { rule: string; src: Src; cite?: string }[] = [
  { rule: "House slabs are usually 125 to 150 mm thick. The drawing gives the figure.", src: "one" },
  { rule: "Main bars in a slab are no further apart than three times the slab's effective depth or 300 mm, whichever is less.", src: "IS", cite: "IS 456 cl. 26.3.3" },
  { rule: "Stirrups in a beam are no further apart than three quarters of its effective depth, and never over 300 mm.", src: "IS", cite: "IS 456 cl. 26.5.1.5" },
  { rule: "Where the earthquake code applies, beam stirrups close up near a column, over a length of twice the beam's depth. They are no further apart than a quarter of the depth or 8 times the thinnest main bar, whichever is less, though they need not be closer than 100 mm. The first one is within 50 mm of the column face.", src: "IS", cite: "IS 13920:1993 cl. 6.3.5" },
  { rule: "Unless the engineer says otherwise, bars are placed within 10 mm of the drawn position where the effective depth is 200 mm or less, as in a house slab.", src: "IS", cite: "IS 456 cl. 12.3.1" },
  { rule: "Electrical conduits, ceiling points and the openings or sleeves for pipes are in place before the pour.", src: "guides" },
  { rule: "A slab and its beams are concreted without a stop, up to a construction joint that the designer has shown.", src: "IS", cite: "IS 456 cl. 13.4" },
];

export const PRE_POUR_CHECKS: { check: string; why: string; src: Src; cite?: string }[] = [
  { check: "Props are upright and braced both ways, with no bricks under them.", why: "A prop that sinks or kicks out drops the slab.", src: "one" },
  { check: "Shutter joints are tight, so no cement slurry leaks. The release oil is a thin, even coat, and none of it is on the steel.", why: "Leaking joints let the cement slurry run out of the concrete.", src: "IS", cite: "IS 456 cl. 11.1, 11.2" },
  { check: "Bar sizes, numbers and spacing match the drawing.", why: "The standard asks that the steel and its placing be checked before it is covered.", src: "IS", cite: "IS 456 cl. 13.6" },
  { check: "Cover blocks under the bottom bars, chairs under the top bars.", why: "Steel that sinks to the bottom or is trodden down does no work.", src: "one" },
  { check: "Laps are kept away from the most stressed places as far as possible, and staggered. In beams and slabs the standard advises lapping no more than half the bars at one place.", why: "A lap is the weak spot of a bar.", src: "IS", cite: "IS 456 cl. 26.2.5" },
  { check: "Conduits, fan boxes and openings for pipes are fixed and checked.", why: "They cannot be put in after the pour.", src: "guides" },
  { check: "Chippings, shavings, sawdust and other rubbish are cleaned out of the forms.", why: "Dirt at the bottom of a beam is a hole in the beam.", src: "IS", cite: "IS 456 cl. 11.2" },
  { check: "The structural engineer has checked the steel before the mixer starts.", why: "This is the last moment anything can be changed.", src: "guides" },
];

/* ------------------------------------------------------------------ staircase */

export { STAIRS, stairSteps };

export const STAIR_BUILD: { rule: string; src: Src; cite?: string }[] = [
  { rule: "The sloping slab under the steps is the waist slab. Its thickness and steel come from the structural drawing.", src: "one" },
  { rule: "The main bars run along the slope. At the bend where the flight meets the landing, bars are crossed and anchored so they cannot straighten and burst out.", src: "one" },
  { rule: "The riser is the floor-to-floor height divided by the number of steps, so every riser comes out the same.", src: "calc" },
  { rule: "Two builders' pages, which are not independent of each other, pour the staircase with the floor slab on the same day, keep its formwork for 21 days and cure it through that time.", src: "one" },
  { rule: "The standard's table of stripping times names columns, walls, slabs, beams and arches, not staircases. Ask the engineer when the props under the flight may go.", src: "IS", cite: "IS 456 cl. 11.3.1" },
];

/* ------------------------------------------------------------------ terrace and tank */

export const TERRACE = {
  parapet: { text: "One guide, quoting the National Building Code, gives about 1.0 to 1.2 m for a parapet. Another guide says parapets are generally 600 to 900 mm.", src: "IS2" as Src },
  fall: { low: 100, high: 60, text: "The terrace surface falls towards the rainwater pipes at about 1 in 100 to 1 in 60.", src: "one" as Src },
  level: { text: "The roof slab is usually cast level. The fall is made in the layer on top of it: a screed, or brick-bat coba.", src: "guides" as Src },
  ponding: { hours: [24, 48] as [number, number], text: "After waterproofing, the outlets are plugged and water is held on the terrace, 2 to 4 inches deep, for one to two days. The water level and the ceiling below are watched.", src: "guides" as Src },
  rainPipes: { text: "One builders' guide gives one outlet for every 40 to 50 square metres of roof, and never fewer than two.", src: "one" as Src },
};

/** Water weighs one kilogram a litre. */
export function tankWeightKg(litres: number, tankKg = 0): number {
  return litres + tankKg;
}

/** Drop in mm along a run, for a slope of 1 in `oneIn`. */
export function fallMm(lengthM: number, oneIn: number): number {
  return (lengthM * 1000) / oneIn;
}

/* ------------------------------------------------------------------ plumbing and drainage */

export const WATER_DEMAND = {
  /**
   * IS 1172:1993 cl. 4.1, read in its text: 150 to 200 litres a head a day for towns of over 100,000 people with full
   * flushing, 100 to 150 for towns of 20,000 to 100,000, and a note that allows 135 for lower-income housing.
   * Cl. 4.1.1: 45 of the 150 to 200 litres are for flushing. The lessons count with 135, the reduced figure.
   */
  perHeadL: {
    value: 135,
    fullLow: 150,
    fullHigh: 200,
    text: "The standard gives 150 to 200 litres a head a day for a town of over 100,000 people with flush toilets, and lets it come down to 135 litres for lower-income housing. These lessons count with 135 litres. With the full figure the need is higher.",
    cite: "IS 1172:1993 cl. 4.1",
    src: "IS" as Src,
  },
  sump: { text: "In practice the sump holds about one day's need or more.", src: "one" as Src },
  /** IS 2065:1983 cl. 11.11: half a day's supply at least in the overhead tank where the hours of supply are irregular. */
  tank: { days: 0.5, text: "Where water comes only at some hours, and not at fixed ones, the standard wants the roof tank to hold at least half a day's need.", cite: "IS 2065:1983 cl. 11.11", src: "IS" as Src },
  head: { text: "Every 10.2 m of height gives 1 bar of pressure, so a tank 3 m above a tap gives about 0.3 bar.", src: "calc" as Src },
};

/** Litres a day for a number of people. */
export function dailyWater(people: number, perHead = WATER_DEMAND.perHeadL.value): number {
  return people * perHead;
}

/** Pressure in bar from a height of water in metres. */
export function headBar(heightM: number): number {
  return heightM / 10.2;
}

export const SUPPLY_PIPES_NOTE = "Sizes of CPVC supply pipe, from one builders' guide. The plumber sizes the lines for your house.";
/** CPVC pipe sizes, from one builders' guide. */
export const SUPPLY_PIPES: { use: string; size: string }[] = [
  { use: "Main indoor line or riser", size: "1 inch" },
  { use: "Branch to a bathroom or the kitchen", size: "¾ inch" },
  { use: "To each tap, toilet and geyser", size: "½ inch" },
];

export const DRAIN_PIPES_NOTE =
  "The standard's sizes: IS 5329:1983 (cl. 6.6.1, 6.7.1, 6.8.6 and Table 1) and IS 1742:1983 (cl. 4.6.2). The other sizes: one builders' guide. The plumbing drawing gives the sizes for your house.";
/** Drain pipe sizes: what the standards ask for, beside the sizes one builders' guide gives. */
export const DRAIN_PIPES: { use: string; standard: string; guide: string }[] = [
  { use: "Toilet (WC) branch and the soil pipe", standard: "At least 100 mm", guide: "110 mm, never reduced" },
  { use: "Wash basin waste", standard: "32 to 50 mm", guide: "32 to 40 mm" },
  { use: "Sink, shower and bath waste", standard: "40 to 50 mm", guide: "40 to 50 mm" },
  { use: "Floor trap outlet", standard: "At least 65 mm", guide: "50 to 75 mm" },
  { use: "Upright waste pipe", standard: "At least 75 mm", guide: "Not given" },
  { use: "Vent pipe of the drain", standard: "At least 75 mm", guide: "75 to 110 mm" },
  { use: "Drain under the ground", standard: "At least 100 mm", guide: "Not given" },
];

/** How fast the water runs in a drain that is half full, in metres a second. IS 1742:1983 cl. 4.6.1.2 to 4.6.1.4. */
export const DRAIN_SPEED = { keepsClean: 0.75, least: 0.61, tooFast: 2.4 };
/**
 * `oneIn` is the slope that keeps the pipe clean (0.75 m/s, half full); `steepOneIn` is the slope at which the water
 * reaches 2.4 m/s, above which the standard calls the slope undesirable.
 */
export const DRAIN_SLOPE: { pipe: string; oneIn: number; steepOneIn: number; src: Src; cite: string }[] = [
  { pipe: "100 mm drain", oneIn: 57, steepOneIn: 5.6, src: "IS", cite: "IS 1742:1983 cl. 4.6.1.2 and 4.6.1.4" },
  { pipe: "150 mm drain", oneIn: 100, steepOneIn: 9.7, src: "IS", cite: "IS 1742:1983 cl. 4.6.1.2 and 4.6.1.4" },
];
export const DRAIN_SLOPE_NOTE = "One builders' guide gives 1 in 40 on one page, and 1 in 40 to 1 in 80 on another, for a 100 to 110 mm pipe.";

/**
 * The flattest slope at which the water still runs at 0.61 m/s, the least the standard allows. Arithmetic, not a figure
 * the standard prints: at the same depth of water the speed goes with the square root of the slope.
 */
export function flattestOneIn(oneIn: number): number {
  return Math.round(oneIn * (DRAIN_SPEED.keepsClean / DRAIN_SPEED.least) ** 2);
}

/** Which list of the plumbing lesson a rule belongs to. */
export type PlumbGroup = "inside" | "drain" | "rain" | "supply" | "supply-test" | "drain-test" | "toilet";

export const PLUMBING_RULES: { group: PlumbGroup; rule: string; src: Src; cite?: string }[] = [
  {
    group: "inside",
    rule: "Soil and waste may come down in two separate pipes: soil goes straight to the drain, and waste enters it through a gully trap. The standard also allows one shared pipe: either with every trap vented, or a single 100 mm pipe for up to 5 storeys.",
    src: "IS",
    cite: "IS 5329:1983 cl. 2.20 and 6.1.1",
  },
  {
    group: "inside",
    rule: "The soil pipe is at least 100 mm in diameter. It carries on upwards at full size to an open end, and it has no trap in it.",
    src: "IS",
    cite: "IS 5329:1983 cl. 6.6.1 to 6.6.3",
  },
  {
    group: "inside",
    rule: "Every basin, bath and sink has a trap right under it, unless it drains through a floor trap. The water in a toilet's trap or a floor trap stands at least 50 mm deep. In other traps it is at least 40 mm, or 75 mm where a thin branch pipe (under 75 mm) joins a single shared pipe.",
    src: "IS",
    cite: "IS 5329:1983 cl. 6.7.1 and Table 2",
  },
  {
    group: "inside",
    rule: "The vent pipe ends at least 1.5 m above the flat roof or its parapet, whichever is higher, or above the top of any window within 3 m of it. A cowl covers its open end.",
    src: "IS",
    cite: "IS 5329:1983 cl. 6.8.4",
  },
  {
    group: "inside",
    rule: "A branch pipe that runs sideways inside the house falls at least 1 in 50 and at most 1 in 10.",
    src: "IS",
    cite: "IS 5329:1983 cl. 6.2.2",
  },
  {
    group: "drain",
    rule: "The drainage plan is approved along with the building plan, before any drain is laid. A licensed plumber does the work.",
    src: "IS",
    cite: "IS 1742:1983 cl. 4.4 and IS 5329:1983 cl. 3.2",
  },
  {
    group: "drain",
    rule: "The drain is at least 100 mm in diameter. It runs in straight lines at an even slope.",
    src: "IS",
    cite: "IS 1742:1983 cl. 4.6.2 and 4.3.4",
  },
  {
    group: "drain",
    rule: "An inspection chamber stands wherever the drain turns, or changes its slope or its size. Pipes join at a slant of not more than 60°, never square.",
    src: "IS",
    cite: "IS 1742:1983 cl. 4.9 and 4.3.4.2",
  },
  {
    group: "drain",
    rule: "A chamber up to 1 m deep is at least 0.8 m by 0.8 m inside. One that is 1 to 1.5 m deep is at least 1.2 m by 0.9 m.",
    src: "IS",
    cite: "IS 1742:1983 cl. 4.9.2",
  },
  {
    group: "drain",
    rule: "A drain runs under a building only when it cannot be avoided. That part is cast iron, in one straight line, with a chamber just outside at each end. Under a staircase or a passage is better than under a living room or kitchen.",
    src: "IS",
    cite: "IS 1742:1983 cl. 4.3.4.3 and 4.3.4.4",
  },
  {
    group: "rain",
    rule: "A rainwater pipe is never joined to a soil pipe, a waste pipe or their vent pipes. It never empties straight into a closed drain.",
    src: "IS",
    cite: "IS 1742:1983 cl. 4.10.3.3 and 4.10.3.6",
  },
  {
    group: "rain",
    rule: "The first wash from the roof is led away, because it carries dirt. A mosquito-proof net covers the mouth of every pipe.",
    src: "IS",
    cite: "IS 1742:1983 cl. 4.10.5.5",
  },
  {
    group: "supply",
    rule: "CPVC pipe is used for hot and cold water under pressure; uPVC only for cold water. Pipes are never chased into columns, beams or slabs.",
    src: "one",
  },
  {
    group: "supply",
    rule: "A PVC pipe is not laid on a hot surface or close to a hot water pipe.",
    src: "IS",
    cite: "IS 2065:1983 cl. 6.2.6",
  },
  {
    group: "supply",
    rule: "Pipes in walls run straight up or straight across, never on a slant, and are photographed before plaster.",
    src: "one",
  },
  {
    group: "supply",
    rule: "A water pipe never passes through or beside a sewer, a drain or a drain's chamber.",
    src: "IS",
    cite: "IS 2065:1983 cl. 7.6",
  },
  {
    group: "supply-test",
    rule: "Water lines are capped, filled, pumped above working pressure and watched on a gauge for an hour or more, before any plaster.",
    src: "one",
  },
  {
    group: "supply-test",
    rule: "The standard's check for the pipe that brings water to the house: fill it slowly so that all the air escapes, then look at it at its working pressure. With every tap shut it must be completely watertight.",
    src: "IS",
    cite: "IS 2065:1983 cl. 14.3",
  },
  {
    group: "drain-test",
    rule: "Nothing is covered or set in concrete before it has been inspected and approved. The trench is filled only after its pipes have been tested and passed.",
    src: "IS",
    cite: "IS 1742:1983 cl. 8.1.4.2 and 5.14.1",
  },
  {
    group: "drain-test",
    rule: "Water test of the drain in the ground: plug the ends and fill it, with the water standing at least 1.5 m above its highest point, for ten minutes. The standard writes this for stoneware and concrete pipes.",
    src: "IS",
    cite: "IS 1742:1983 cl. 8.2.3.1",
  },
  {
    group: "drain-test",
    rule: "Smoke test of the soil, waste and vent pipes above ground: fill every trap, then press smoke into the pipes at 25 mm of water for 15 minutes. None may escape.",
    src: "IS",
    cite: "IS 1742:1983 cl. 8.2.2",
  },
  {
    group: "toilet",
    rule: "The toilet slab is sunk below the room floor to take the pipes, and waterproofed before it is filled.",
    src: "guides",
  },
  {
    group: "toilet",
    rule: "Each toilet floor is flooded 25 to 50 mm deep after waterproofing and watched for 24 to 48 hours; one guide asks for 48 to 72. No tile is laid until nothing shows damp below.",
    src: "guides",
  },
];
/** The rules of one list, in order. */
export const plumbingRules = (group: PlumbGroup) => PLUMBING_RULES.filter((r) => r.group === group);

/** What a septic tank is made for, and where its outflow may not go. */
export const SEPTIC_USE: { rule: string; src: Src; cite: string }[] = [
  {
    rule: "A septic tank is normally made for the water from toilets only. Water from basins, baths and sinks may go to the garden, or to a seepage pit or trench placed so that it cannot spoil the ground water.",
    src: "IS",
    cite: "IS 2470 (part 1):1985 cl. 3.1.2",
  },
  {
    rule: "The water that leaves a septic tank never runs untreated into an open drain, a stream or a pond.",
    src: "IS",
    cite: "IS 2470 (part 1):1985 cl. 3.1.3",
  },
];

/** Roof area, in square metres, that one rainwater pipe can drain, by its size and by how hard it rains. */
export const RAIN_PIPES = {
  cite: "IS 1742:1983 cl. 4.10.3.8 and Table 5",
  src: "IS" as Src,
  mmAnHour: [50, 75, 100, 125, 150, 200],
  roofM2: { 75: [40.8, 27.0, 20.4, 16.3, 13.6, 10.2], 100: [85.4, 57.0, 42.7, 34.2, 28.5, 21.3] } as Record<75 | 100, number[]>,
};
/** Rainwater pipes a roof needs, from the standard's table. `mmAnHour` must be one of the table's columns. */
export function rainPipesFor(roofM2: number, pipe: 75 | 100, mmAnHour: number): number {
  return Math.ceil(roofM2 / RAIN_PIPES.roofM2[pipe][RAIN_PIPES.mmAnHour.indexOf(mmAnHour)]);
}

/* ------------------------------------------------------------------ electrical */

export const WIRE_SIZES: { circuit: string; wire: string; breaker: string }[] = [
  { circuit: "Lights and fans", wire: "1.0 to 1.5 sq mm", breaker: "6 A" },
  { circuit: "Ordinary sockets", wire: "2.5 sq mm", breaker: "16 A" },
  { circuit: "Kitchen and other power points", wire: "4 sq mm", breaker: "20 A" },
  { circuit: "Geyser, air conditioner", wire: "4 to 6 sq mm", breaker: "20 to 32 A" },
];
export const WIRE_NOTE = "Copper wire sizes and breaker ratings from two pages of one builders' guide. The electrician sizes each circuit from its load and the length of the run.";

export const WIRE_COLOURS: { wire: string; colour: string; old: string }[] = [
  { wire: "Phase (live)", colour: "Brown. With a three-phase supply, also black and grey", old: "Red. With a three-phase supply, also yellow and blue" },
  { wire: "Neutral", colour: "Blue", old: "Black" },
  { wire: "Earth", colour: "Green, or green and yellow", old: "Green and yellow stripes only" },
];
export const WIRE_COLOURS_NOTE =
  "Newer set: several guides, which name IS 732:2019 or IS 11353:2023; neither was read. Older set: IS 11353:1985 (cl. 2.1, 2.2 and Table 1), read in its text.";

export const POINT_HEIGHTS_NOTE = "From one builders' guide. Your own height and habit may differ.";
/** Heights above the finished floor, from one builders' guide. */
export const POINT_HEIGHTS: { point: string; mm: [number, number]; standard: string }[] = [
  { point: "Switches", mm: [1200, 1350], standard: "Gives no height" },
  { point: "Ordinary sockets", mm: [300, 450], standard: "More than 200 mm" },
  { point: "Kitchen counter sockets", mm: [1220, 1370], standard: "Gives no other height" },
  { point: "Air-conditioner point", mm: [2100, 2400], standard: "Gives no height" },
];
/** The heights that the wiring standard itself gives, in mm: IS 732:1989 appendix C (C-2.4, C-7.1 and C-8.1). */
export const POINT_LIMITS = { socketAbove: 200, fanLowest: 2400, fanBelowCeiling: 300, lampLowest: 2500 };

/** Which list of the electrical lesson a rule belongs to. */
export type ElecGroup = "order" | "conduit" | "circuits" | "board" | "guards" | "bath" | "earth" | "points" | "test";

export const ELECTRICAL_RULES: { group: ElecGroup; rule: string; src: Src; cite?: string }[] = [
  {
    group: "order",
    rule: "Conduits and boxes in the slab go in before the pour; those in walls go in before plaster. Wires are pulled after plaster.",
    src: "one",
  },
  { group: "order", rule: "The hooks for ceiling fans (fan clamps) are buried in a concrete roof when it is cast.", src: "IS", cite: "IS 732:1989 C-8.1 (c)" },
  { group: "order", rule: "All the conduits of a circuit are in place before any wire is drawn into them.", src: "IS", cite: "IS 732:1989 cl. 8.1.5.2" },
  { group: "order", rule: "Walk every room with the furniture plan before plaster: a switch behind a door or a wardrobe is found then, not later.", src: "ours" },
  {
    group: "conduit",
    rule: "In a new building the chases are made while the walls go up, wide enough for the pipe. The pipe is held at least every 60 cm, and the chase is then filled up neatly.",
    src: "IS",
    cite: "IS 732:1989 B-5.2.1, B-5.2.2 and B-5.3.8",
  },
  {
    group: "conduit",
    rule: "Bends are wide, so that wires pull through easily. From one box to the next there are not more than four quarter turns. (The standard writes the count for steel conduit.)",
    src: "IS",
    cite: "IS 732:1989 B-5.1.7 and B-5.2.2",
  },
  {
    group: "conduit",
    rule: "Wherever wires are joined there is a box with enough room. Inspection boxes of at least 75 by 75 mm, level with the wall, let the wires be checked and replaced later.",
    src: "IS",
    cite: "IS 732:1989 cl. 8.7.10 and B-5.2.3",
  },
  {
    group: "circuits",
    rule: "The wiring is divided into circuits, so that a fault in one does not put the others out. Each circuit has its own way in the board. The standard gives no fixed number of points for a circuit.",
    src: "IS",
    cite: "IS 732:1989 cl. 3.1.5",
  },
  {
    group: "circuits",
    rule: "Lights, sockets, the kitchen, the geyser, the air conditioners and the pump have circuits of their own, each with its own breaker (MCB).",
    src: "one",
  },
  {
    group: "circuits",
    rule: "The standard has no table of wire sizes for each kind of circuit. The size follows from how hot the wire may get, the voltage lost along it, and what the breaker needs in order to work.",
    src: "IS",
    cite: "IS 732:1989 cl. 6.1.5",
  },
  { group: "board", rule: "One main switch or breaker can cut off the whole house.", src: "IS", cite: "IS 732:1989 cl. 5.6.4.2" },
  {
    group: "board",
    rule: "A fuse, an MCB or a one-pole switch sits in the phase wire only, never in the neutral.",
    src: "IS",
    cite: "IS 732:1989 cl. 6.1.7.1",
  },
  { group: "board", rule: "The board can be reached for use, testing and repair. Boards and switches carry clear, permanent labels.", src: "IS", cite: "IS 732:1989 cl. 6.1.11 and E-1.1.4 (9)" },
  { group: "board", rule: "The main board stands in a dry place and has spare ways.", src: "one" },
  {
    group: "guards",
    rule: "An MCB protects the wiring. An RCCB of about 30 mA protects people: it has a test button, and it is pressed to test it.",
    src: "one",
  },
  {
    group: "guards",
    rule: "The law asks for one in every home: a residual current device of not more than 30 mA. (The regulation is given here as one guide quotes it. It was not read.)",
    src: "IS2",
    cite: "Central Electricity Authority safety regulations, 2023, regulation 44",
  },
  {
    group: "guards",
    rule: "The older wiring standard asks for one of 30 mA or less on every socket circuit where the earthing is not effective, or where the house relies on an earth electrode of its own.",
    src: "IS",
    cite: "IS 732:1989 cl. 5.1.3.1, application (c)",
  },
  {
    group: "guards",
    rule: "Such a device is an extra guard, never the only one. Live parts must still be insulated or covered.",
    src: "IS",
    cite: "IS 732:1989 cl. 5.1.3.1, note, and 5.1.2.0",
  },
  {
    group: "bath",
    rule: "A room with a fixed bath or shower has no socket, and nothing to plug a movable appliance into. Only a shaver unit made for the purpose is allowed.",
    src: "IS",
    cite: "IS 732:1989 cl. 5.1.6.1 (a) and (d)",
  },
  {
    group: "bath",
    rule: "A person using the bath or shower cannot reach any switch. A switch worked by a cord, and the controls on an instant water heater, are allowed.",
    src: "IS",
    cite: "IS 732:1989 cl. 5.1.6.1 (f)",
  },
  {
    group: "bath",
    rule: "Metal parts there that can be touched at the same time, such as pipes and the body of a water heater, are joined together by an extra bonding wire.",
    src: "IS",
    cite: "IS 732:1989 cl. 5.1.6.1 (b)",
  },
  {
    group: "earth",
    rule: "A plate electrode for earthing is at least 600 mm square; of galvanised iron or steel it is at least 6.3 mm thick, of copper 3.15 mm.",
    src: "IS",
    cite: "IS 3043:1987 cl. 9.2.1",
  },
  {
    group: "earth",
    rule: "A separate earth wire serves the sockets, the light fittings and the appliances. Every socket has three pins, and the third is joined to the earth.",
    src: "IS",
    cite: "IS 732:1989 E-1.1.4 (3) and (6), and C-2.5",
  },
  {
    group: "earth",
    rule: "The main water pipe, the gas pipe and the bare metal of the building are joined to the main earth terminal. But a gas or water pipe is never used as the earth itself.",
    src: "IS",
    cite: "IS 732:1989 cl. 5.1.3.1 (a) and B-5.1.10",
  },
  {
    group: "points",
    rule: "An ordinary socket sits more than 200 mm above the floor, safe from knocks. Where a child can reach it, it has a shutter that closes when the plug comes out, or a plug that is locked with its switch.",
    src: "IS",
    cite: "IS 732:1989 C-2.4",
  },
  { group: "points", rule: "Every socket has a switch, best right beside it or built into it.", src: "IS", cite: "IS 732:1989 C-2.2" },
  {
    group: "points",
    rule: "The lowest part of a ceiling fan is at least 2.4 m above the floor, unless something else is specified. Its blades are at least 300 mm below the ceiling.",
    src: "IS",
    cite: "IS 732:1989 C-8.1 (f)",
  },
  { group: "points", rule: "A lamp hangs at least 2.5 m above the floor, unless it has to be lower and is protected.", src: "IS", cite: "IS 732:1989 C-7.1" },
  {
    group: "test",
    rule: "The finished wiring is inspected and tested before the power is switched on. The tests cover the earth wires, the earth electrode, the insulation, the switches (all in the phase wire) and the RCCB.",
    src: "IS",
    cite: "IS 732:1989 cl. 12.1.1 and 12.3",
  },
  {
    group: "test",
    rule: "The insulation measures at least 1 megohm (a million ohms). An appendix of the same standard accepts less on a circuit with more than 50 points.",
    src: "IS",
    cite: "IS 732:1989 cl. 12.3.5 and E-2.1.5",
  },
  {
    group: "test",
    rule: "The RCCB is also tested with an instrument, apart from its own test button.",
    src: "IS",
    cite: "IS 732:1989 cl. 12.3.12",
  },
  {
    group: "test",
    rule: "The contractor gives a completion certificate, signed also by the certified supervisor, in the form the electricity company asks for.",
    src: "IS",
    cite: "IS 732:1989 E-2.1.5",
  },
];
/** The rules of one list, in order. */
export const electricalRules = (group: ElecGroup) => ELECTRICAL_RULES.filter((r) => r.group === group);

/* ------------------------------------------------------------------ finishes */

/** IS 1661:1972 clause 7.3.2 (thickness) and clause 16.2 (curing). */
export const PLASTER = {
  cite: "IS 1661:1972",
  twoCoatMaxMm: 20,
  soffitMaxMm: 15,
  threeCoatMaxMm: 25,
  /** One maker's checklist, not the standard. */
  makerOneCoatMaxMm: 15,
  wetDays: 7,
  rules: [
    { rule: "Two coats together are about 20 mm and should not normally be more. On a concrete ceiling the limit is 15 mm. Three coats: about 25 mm. These figures leave out the mortar used first to fill hollows.", src: "IS" as Src },
    { rule: "After the last coat, plaster is kept wet for at least seven days and protected from extremes of temperature and weather.", src: "IS" as Src },
    { rule: "One maker's checklist: at most 15 mm in one coat, and 20 mm in two.", src: "one" as Src },
    { rule: "Mix: one maker's guide gives 1 part cement to 6 parts sand on inside walls, 1 : 4 on outside walls and 1 : 3 on ceilings.", src: "one" as Src },
    { rule: "Before plaster: joints raked, the wall cleaned and wetted, mesh fixed at every joint with concrete, level dots made on the wall.", src: "guides" as Src },
    { rule: "The ceiling is plastered before the walls.", src: "guides" as Src },
    { rule: "On outside walls, two builders' guides scratch the first coat and put on a second coat two to five days later.", src: "guides" as Src },
    { rule: "One guide counts thick coats, put on to hide an uneven wall, among the causes of cracks in plaster.", src: "one" as Src },
  ],
};

export interface PlasterEstimate {
  cementBags: number;
  sandM3: number;
  sandCft: number;
}

/** Cement and sand for plaster of a thickness over an area, for a mix of 1 : sand. Dry mortar is taken as 1.33 times the wet volume, as two builders' pages do: an estimate. */
export function plasterMaterials(areaSqFt: number, thicknessMm: number, sand = 4): PlasterEstimate {
  const wet = (areaSqFt / SQFT_PER_M2) * (thicknessMm / 1000);
  const dry = wet * 1.33;
  const cementBags = ((dry / (1 + sand)) * CEMENT_KG_PER_M3) / 50;
  const sandM3 = (dry * sand) / (1 + sand);
  return { cementBags, sandM3, sandCft: sandM3 * CFT_PER_M3 };
}

/** Tiles for a floor, with wastage. */
export function tileCount(areaSqFt: number, tileMmA: number, tileMmB: number, waste = 0.08): number {
  const tileSqFt = ((tileMmA / 1000) * (tileMmB / 1000)) * SQFT_PER_M2;
  return Math.ceil((areaSqFt / tileSqFt) * (1 + waste));
}

/**
 * The finishing jobs and what each one waits for. `after` lists only the links that an opened page gives;
 * where no page fixes the order of two jobs, either may come first.
 */
export const FINISH_ORDER: { key: string; step: string; after: string[]; why: string; src: Src }[] = [
  { key: "services", step: "Pipes and conduits into the walls, pressure-tested", after: [], why: "They are tested before the plaster hides them.", src: "guides" },
  { key: "flood", step: "Toilet floors waterproofed and flood-tested", after: [], why: "No tile is laid until the flood test shows nothing damp below.", src: "guides" },
  { key: "plaster", step: "Plaster: ceiling first, then walls", after: ["services"], why: "It covers the pipes and conduits, so they are fixed and tested first. Two guides plaster the ceiling before the walls.", src: "guides" },
  { key: "shutters", step: "Door and window shutters", after: ["plaster"], why: "One guide fits the door and window shutters after the plaster.", src: "one" },
  { key: "fittings", step: "Taps, basins, switches and lights", after: ["plaster"], why: "Both guides list the electrical and plumbing fittings after the plaster.", src: "guides" },
  { key: "tiles", step: "Wall tiles, then floor tiles", after: ["plaster", "flood"], why: "Tiles wait for the plaster, and in a toilet for the flood test.", src: "guides" },
  { key: "paint", step: "Painting, with its putty and primer", after: ["tiles"], why: "One guide puts the painting after the tiles; the other names tiling and painting together. New plaster has to dry first.", src: "one" },
];
export const FINISH_ORDER_NOTE =
  "The links come from two builders' guides and from guides on concealed plumbing and bathroom waterproofing. Both builders' guides list the electrical and plumbing fittings, and one of them the door and window shutters, after the plaster and ahead of the tiles and the paint, without saying which fittings they mean. So here those two jobs may come at any time after the plaster.";

export const FINISH_RULES: { rule: string; src: Src }[] = [
  { rule: "New plaster dries before putty and paint. One paint maker's page says 28 days; another guide asks for three to six months at the least.", src: "one" },
  { rule: "Putty goes on in thin coats, not more than 1.5 mm in all. Each coat dries before the next.", src: "one" },
  { rule: "Putty and paint: one paint maker's page gives the order as cleaning the wall, repairing cracks, putty, sanding, primer and then two finish coats. Follow the label of what you buy.", src: "one" },
  { rule: "Wet floors fall towards the floor trap. One guide gives about 1 in 80 to 1 in 100; a steeper 1 in 48 to 1 in 60 is reported from another guide, which was not opened.", src: "one" },
  { rule: "Wall tiles are laid before floor tiles.", src: "one" },
];
/** The fall of a wet floor towards its trap, as the one guide that was opened gives it: 1 in `low` to 1 in `high`. */
export const WET_FLOOR_FALL = { low: 100, high: 80, src: "one" as Src };

/* ------------------------------------------------------------------ house-warming */

export type ReadyKind = "old" | "guides" | "ours";

export const READY_KIND_LABEL: Record<ReadyKind, string> = {
  old: "Old text",
  guides: "Present-day sources",
  ours: "These lessons' own check",
};

/** old: Narada Purana 1.56.619 (a Telugu column says the same). guides: two present-day guides, and two Telugu columns of one publisher. ours: practical checks, no source read. */
export const READY_CHECKS: { check: string; kind: ReadyKind }[] = [
  { check: "The doors have their leaves.", kind: "old" },
  { check: "The roof is on.", kind: "old" },
  { check: "The windows are fitted.", kind: "guides" },
  { check: "The kitchen can be cooked in. A Telugu column adds a finished pooja room and main door.", kind: "guides" },
  { check: "Water runs at the taps.", kind: "guides" },
  { check: "Paint and the electrical fittings are finished. One guide asks for this; a Telugu column lets electrical work, plumbing and woodwork wait if the day is near.", kind: "guides" },
  { check: "Every drain empties, and the roof does not leak.", kind: "ours" },
  { check: "Power is on, and the RCCB trips when its test button is pressed.", kind: "ours" },
  { check: "Stairs, balconies and the terrace have their railings and parapets.", kind: "ours" },
  { check: "The approved plan or the registration, the structural drawings, bills and guarantees are in one file.", kind: "ours" },
  { check: "The list of defects has been walked room by room and closed.", kind: "ours" },
];

/* ------------------------------------------------------------------ old-text measures */

/** The hasta of the old texts as these lessons take it: 24 angulas, 18 inches. Other lengths are quoted elsewhere. */
export const HASTA_IN = 18;
export const ANGULA_IN = HASTA_IN / 24;

/** Brihat Samhita 53.23: the wall of a burnt-brick house is one sixteenth of the house's breadth. Returns inches. */
export function oldWallThicknessIn(breadthFt: number): number {
  return (breadthFt * 12) / 16;
}

/** Brihat Samhita 53.22: a storey is one sixteenth of the breadth plus four hastas high. Returns feet. */
export function oldStoreyHeightFt(breadthFt: number): number {
  return breadthFt / 16 + (4 * HASTA_IN) / 12;
}

/** Brihat Samhita 53.26: each side post of the door frame is as many angulas thick as the door is hastas high. Returns inches. */
export function oldDoorPostIn(doorHeightFt: number): number {
  return ((doorHeightFt * 12) / HASTA_IN) * ANGULA_IN;
}

/* ------------------------------------------------------------------ Vastu at each stage */

export interface VRule {
  rule: string;
  src: VSrc;
  /** The text and verse, or the kind of source. */
  cite: string;
  /** A disagreement or a caution, shown under the rule. */
  note?: string;
}

/** Narada Purana 1.56.615, read in the Sanskrit. The English is these lessons' own translation. */
export const VASTU_PRAYER = {
  sanskrit: "vāstupuruṣa namas te 'stu bhūśayyānirata prabho / madgṛhe dhanadhānyādisamṛddhaṃ kuru sarvadā",
  english: "Salutation to you, Vastu Purusha, lord who lies on the bed of the earth; make my house always rich in wealth, grain and the rest.",
  cite: "Narada Purana 1.56.615",
};

export const VASTU_AT_STAGE: Record<LessonSlug, VRule[]> = {
  "build-overview": [
    { rule: "The Vastu worship is done at five times: laying the cord, raising the pillar, raising the door and the roof beam, entering the house, and calming the site.", src: "old", cite: "Matsya Purana 256.10–11" },
    { rule: "Good months to begin a house: Margashira, Phalguna, Vaishakha, Magha, Shravana and Kartika.", src: "old", cite: "Narada Purana 1.56.558–559", note: "Telugu columns agree on Magha, Vaishakha and Kartika and rule out Ashadha and Bhadrapada; they differ on the rest. The day and hour are named by a priest." },
    { rule: "The work begins at the hour an astrologer names, after worship, and the builders are honoured.", src: "old", cite: "Brihat Samhita 53.98–100; Matsya Purana 256.5–9" },
    { rule: "Finish within six months to a year of an auspicious start.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "Stopping the work half-way is not a Vastu fault in itself. Protect the bars that stick out and keep water away from the foundations.", src: "one", cite: "a Telugu newspaper column" },
  ],
  materials: [
    { rule: "Timber: no tree with birds' nests, no tree broken, dried, burnt or struck by lightning, none from a temple ground or a cremation ground, no milky-sapped tree. Neem and vibhitaka are named among those to avoid.", src: "old", cite: "Brihat Samhita 53.120; Matsya Purana 257.4–8" },
    { rule: "A house is built with one, two or three kinds of wood. Many kinds bring many fears.", src: "old", cite: "Matsya Purana 257.9–10" },
    { rule: "The tree is worshipped the night before and cut by day. One that falls to the north or east is taken; one that falls any other way is left.", src: "old", cite: "Brihat Samhita 53.121; Matsya Purana 257.3" },
    { rule: "If the cut face shows no change of colour, the wood is fit for the house. A coloured ring is read as a creature, a stone or water inside, and that log is left.", src: "old", cite: "Brihat Samhita 53.122–123; Matsya Purana 257.12–14" },
    { rule: "Teak is the preferred timber for doors.", src: "common", cite: "present-day guides" },
    { rule: "Two present-day guides advise against reusing old wood, doors, bricks and stones from another building. One of the two allows old material of assured quality. One guide adds: least of all an old main door.", src: "two", cite: "two present-day guides", note: "A Telugu consultant also allows old material if it is free of termites and rust." },
    { rule: "Sand, bricks and stone are not kept in the north-east or the north of the plot. They are stored in the south-west.", src: "one", cite: "Telugu columns of one newspaper", note: "The construction-order lesson of the Vastu track gives the south-west, south or west. No opened page says where the steel, the cement, the workers' shed or the water drums go." },
  ],
  "concrete-and-steel": [
    { rule: "No old text that was read speaks of concrete or steel bars: they did not exist. The old rules are about brick, stone, timber and the order of work.", src: "none", cite: "Brihat Samhita, Matsya Purana, Narada Purana, Mayamata" },
    { rule: "What Vastu asks of the structure is position and number: no pillar on a vital point of the grid, and pillars even in number.", src: "old", cite: "Brihat Samhita 53.57–58; Narada Purana 1.56.592" },
    { rule: "Nothing heavy stands over the north-east; the weight of the house is kept to the south and west.", src: "common", cite: "present-day guides; Telugu columns" },
  ],
  "marking-out": [
    { rule: "Before the line is drawn: the ground is ploughed and sown, cows have stayed on it, the gods are worshipped with food, curds, unbroken rice, flowers and incense, and the builders are honoured.", src: "old", cite: "Brihat Samhita 53.98–100" },
    { rule: "The cord is laid starting at the north-east.", src: "old", cite: "Matsya Purana 256.11" },
    { rule: "The lines are drawn going round clockwise. Anticlockwise is taken as a sign of enmity.", src: "old", cite: "Brihat Samhita 53.101–104; Matsya Purana 256.12" },
    { rule: "A house is never set off the directions (dig-mūḍha): the old text says no children are born in it. A crooked house, it says, loses its kin.", src: "old", cite: "Brihat Samhita 53.115; Matsya Purana 256.27–28" },
    { rule: "The true directions are fixed before any building begins.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "Bhoomi puja is done at the north-east of the plot.", src: "common", cite: "present-day guides; a Telugu column calls it the usual practice" },
    { rule: "Shankusthapana: a wooden peg is planted near the navel of the site. The navel is at half the length; the peg is of khadira or a like wood, in three parts, four-sided, eight-sided and many-sided, set at the hour named.", src: "old", cite: "Narada Purana 1.56.572–578", note: "A Telugu column describes the same peg at the navel and calls the usual north-east pit with bricks a later custom. Practice differs from priest to priest." },
  ],
  "water-and-boundary-first": [
    { rule: "Sink the borewell or well in the north-east first, and build with its water.", src: "one", cite: "a Telugu newspaper column", note: "The place is old: the Brihat Samhita (53.119) praises water in the north-east, north and east." },
    { rule: "The compound wall is built before the house is started.", src: "one", cite: "a Telugu newspaper column", note: "One English guide builds only the south and west sides first, to protect the materials, and the other sides after the main structure." },
    { rule: "The compound wall is higher on the south and west than on the north and east. Thickness: thicker on the south and west, or equal all round.", src: "telugu", cite: "Telugu columns" },
    { rule: "House walls are not joined to the compound wall.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "Sand, bricks and stone stay out of the north-east and the north. They are stored in the south-west.", src: "one", cite: "Telugu columns of one newspaper" },
    { rule: "No pits or mounds are left in the compound.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "Where the workers' shed, the watchman's room or the site toilet should stand: no source that was opened gives a rule.", src: "none", cite: "nothing found" },
  ],
  foundation: [
    { rule: "Digging starts at the north-east and ends at the south-west. Filling and building start at the south-west and end at the north-east.", src: "common", cite: "present-day guides; a Telugu column" },
    { rule: "The first stone is laid at the south-east corner after worship, and the rest follow clockwise.", src: "old", cite: "Brihat Samhita 53.112", note: "The 1884 English translation prints north-east; the Sanskrit reads south-east. Present-day sources differ again. One English site gives the south-west corner of the trenches on two pages and the north-east of the marking on a third. One Telugu column gives the south-west. Another calls a north-east pit the common practice, and argues for the navel point of the plot instead." },
    { rule: "Pillars are set going round clockwise. Anticlockwise brings fear.", src: "old", cite: "Matsya Purana 256.25–26" },
    { rule: "The vital points (marmas) are where the six named lines of the grid meet, and the exact middle of each square. Pillars, pegs, unclean things and buried objects must not press on them: the old text says the master of the house suffers in the matching limb.", src: "old", cite: "Brihat Samhita 53.57–58" },
    { rule: "Six named lines of the grid meet at nine points. These are the most vital points (atimarma). A marma is one eighth of a square in size.", src: "old", cite: "Brihat Samhita 53.57–66 (the lines are named in the Sanskrit)" },
    { rule: "Brahma, who stays at the middle of the house, is guarded with care and kept clean.", src: "old", cite: "Brihat Samhita 53.57–66" },
    { rule: "A deposit is placed in a pit one hasta deep at the middle of the house: a brick with gold dust and grain.", src: "old", cite: "Narada Purana 1.56.571", note: "One present-day guide describes a pot (kalash) with nine gems, a little gold, a silver coin and grains placed with the first stones, and says the contents differ by region and community." },
    { rule: "Depth of the foundation: no Vastu source that was opened gives a figure. The engineer's drawing decides.", src: "none", cite: "nothing found" },
  ],
  "columns-and-plinth": [
    { rule: "The first pillar is planted at the south-east, decked with garlands and cloth, with worship.", src: "old", cite: "Matsya Purana 256.11; Brihat Samhita 53.112–113" },
    { rule: "The pillars of a house are even in number, not odd.", src: "old", cite: "Narada Purana 1.56.592", note: "Guides and a Telugu page say the same; one adds that the count should not end in zero." },
    { rule: "No pillar stands on a vital point (marma) of the grid: where the six named lines of the grid meet, or the exact middle of a square.", src: "old", cite: "Brihat Samhita 53.57–58" },
    { rule: "No pillar stands in Brahma's place, the middle ninth of the house.", src: "common", cite: "present-day guides; a Telugu page", note: "One of the guides allows a structural column there, but not a full wall. The old text asks that Brahma at the centre be guarded and kept clean (Brihat Samhita 53.57–66)." },
    { rule: "No pillar stands in front of the main door.", src: "old", cite: "Matsya Purana 255.12" },
    { rule: "A pillar is square (Ruchaka), eight-sided, sixteen-sided, thirty-two-sided or round. Square is the first named.", src: "old", cite: "Brihat Samhita 53.28; Matsya Purana 255.2–3" },
    { rule: "A house raised at the north-east brings loss of wealth and of sons, the old text says. The ground is made to fall towards the north-east.", src: "old", cite: "Brihat Samhita 53.115; Matsya Purana 256.27" },
    { rule: "One book wants the floor to slope from the south-west down to the north-east. One guide wants the thresholds on the south and west higher than those on the east and north.", src: "one", cite: "one present-day book; one present-day guide" },
    { rule: "Round or many-sided pillars are avoided in the north-east, and no pillar there to carry a porch.", src: "one", cite: "a present-day guide" },
  ],
  "walls-and-doors": [
    { rule: "The raising of the door is done with the same care and worship as the raising of the pillar.", src: "old", cite: "Brihat Samhita 53.113; Matsya Purana 256.10" },
    { rule: "No door of the house is finer or larger than the main door.", src: "old", cite: "Matsya Purana 255.18" },
    { rule: "The main door is decked with pots, leaves and creepers, and honoured every day with unbroken rice and water.", src: "old", cite: "Matsya Purana 255.19" },
    { rule: "A door that swings open or shut by itself is a fault. A door larger or smaller than its measure is a fault.", src: "old", cite: "Matsya Purana 255.15–16" },
    { rule: "A door above a door is called the mouth of Death.", src: "old", cite: "Matsya Purana 255.16", note: "A Telugu column advises the opposite: keep upper-floor doors in the same place as those below." },
    { rule: "Each side post of the door frame is as many angulas thick as the door is hastas high; the head and the threshold are one and a half times that.", src: "old", cite: "Brihat Samhita 53.26" },
    { rule: "The wall of a burnt-brick house is one sixteenth of the house's breadth.", src: "old", cite: "Brihat Samhita 53.23", note: "A history: in a concrete frame the wall carries no load and is 9 inches." },
    { rule: "The main door has a raised threshold (gadapa).", src: "two", cite: "two present-day guides; a Telugu page says the same" },
    { rule: "When the main door is fixed, a puja is done and nine gems and five-metal pieces are placed under the threshold. The page calls it custom.", src: "one", cite: "a Telugu page" },
    { rule: "Doors and windows are even in number, counted separately, and the count does not end in zero.", src: "common", cite: "present-day guides; Telugu columns", note: "No old text that was read gives this. The sources do not say whether open doorways and ventilators are counted." },
    { rule: "Walls start from the south or the west. The south-west corner is finished first, then the north-west and the south-east, and the north-east last.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "South and west walls are at least as thick as the north and east walls; a Telugu column makes them a little thicker and higher.", src: "two", cite: "one present-day book; a Telugu newspaper column" },
    { rule: "No window in the south-west.", src: "telugu", cite: "Telugu columns" },
    { rule: "Windows are long and wide on the north and east, and few in the south-west.", src: "one", cite: "a present-day guide", note: "Another guide says the opposite: large on the south and west, small on the east and north." },
  ],
  "slab-and-beams": [
    { rule: "The main beams are as thick as the pillars; the beams over them are each a quarter less.", src: "old", cite: "Brihat Samhita 53.30; Matsya Purana 255.5" },
    { rule: "One should not sleep along a vaṃśa, nor with the head to the north or west. In this chapter vaṃśa names the lines of the grid; the word also means a roof beam, and the 1884 English translation takes it that way.", src: "old", cite: "Brihat Samhita 53.124" },
    { rule: "No bed and no seat directly under a beam. A Telugu column adds the stove.", src: "two", cite: "two present-day guides; a Telugu column" },
    { rule: "No column stands at the centre of the house. A Telugu page adds: no beam or cross-beam over the exact centre either.", src: "common", cite: "present-day guides; a Telugu page" },
    { rule: "Roof level: highest at the south-west, lowest at the north-east.", src: "one", cite: "a Telugu newspaper column", note: "One book says the opposite: the roof slab is cast level, with no slope. Builders' guides cast the slab level and make the fall in the layer on top of it." },
    { rule: "On a north- or east-facing house, lintels and sunshades are not left cut off at the north-east, north-west or south-east corner.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "The day or the direction for pouring the slab: no source that was opened gives a rule.", src: "none", cite: "nothing found" },
  ],
  "staircase-building": [
    { rule: "The steps are odd in number and the climb turns clockwise.", src: "old", cite: "Mayamata 21.94–95" },
    { rule: "An inside staircase stands in the south, west or south-west part of the house, never in the north-east or at the centre.", src: "common", cite: "present-day guides; Telugu columns", note: "No old text that was read names the side." },
    { rule: "An outside staircase goes at a corner of the front that depends on the facing. For a north-facing house it is the north-west corner of the front. It is never in the north-east.", src: "common", cite: "three present-day guides", note: "One guide says south-east or north-west for every house." },
    { rule: "The climb rises towards the south or the west, starting from the north or east end.", src: "common", cite: "present-day guides", note: "The old text that was read gives the clockwise turn only, not the direction of the climb." },
    { rule: "The space under a staircase is for ordinary storage only.", src: "common", cite: "present-day guides" },
    { rule: "Where a wide, double-height stair leaves a void on the south or west, a cut-out of the slab on the opposite side balances it.", src: "telugu", cite: "two Telugu columns, probably by one writer" },
  ],
  "upper-floors-and-terrace": [
    { rule: "A house above a house follows the same rules; walls are neither too high nor too low.", src: "old", cite: "Narada Purana 1.56.593" },
    { rule: "Each storey is one twelfth lower than the one below.", src: "old", cite: "Brihat Samhita 53.22" },
    { rule: "If only part of the upper floor is built, it goes over the south-west; the north and east stay open terrace.", src: "common", cite: "present-day guides" },
    { rule: "The overhead tank stands over the south-west or the west; the south is the second choice. Never the north-east. A Telugu page sets it on a platform about 1.5 ft above the slab, not on the slab itself.", src: "common", cite: "present-day guides; a Telugu page", note: "North-west: one guide allows a small tank there, another counts it a defect. No old text that was read speaks of an overhead tank." },
    { rule: "The parapet is higher and thicker on the south and west.", src: "one", cite: "one present-day book" },
    { rule: "The terrace falls from the south-west towards the north-east.", src: "two", cite: "two present-day books", note: "Forum answers are split: one agrees, one says the opposite. One of the books says the roof slab itself is cast level." },
  ],
  "plumbing-and-drainage": [
    { rule: "Water (wells) is praised in the north-east, north and east and faulted in the south-east, south and south-west.", src: "old", cite: "Brihat Samhita 53.119" },
    { rule: "Waste water leaves towards the north or east, best at the north-east, by an underground pipe.", src: "common", cite: "present-day guides; a Telugu column", note: "One Telugu page lets a west-facing house drain to the west-north-west and a south-facing one to the south-south-east." },
    { rule: "The sump is never in the south-west, north-west or south-east.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "Rainwater recharge pits go near the borewell, in the east or north, and are planned at the start.", src: "one", cite: "a Telugu page" },
    { rule: "Septic tank: north-west is the usual choice; never the north-east, south-west or centre.", src: "common", cite: "present-day guides", note: "One book differs: the middle of the north side on one page, the middle of the east side on another." },
  ],
  "electrical-work": [
    { rule: "The electricity meter goes in the south-east, the corner of fire, or else the north-west. Never the north-east or south-west.", src: "one", cite: "a Telugu news page", note: "No old text speaks of electricity. Where the meter may stand is the supply company's decision: ask it first." },
    { rule: "The geyser goes in the south-east of the bathroom.", src: "one", cite: "a present-day guide", note: "Taken from this site's Vastu lesson on interiors. How many guides say it was not counted again for these lessons." },
    { rule: "The main board, the inverter and the switches: no source that was opened gives a rule.", src: "none", cite: "nothing found" },
  ],
  finishes: [
    { rule: "Floors fall from the south-west towards the north-east, and water leaves at the north-east.", src: "one", cite: "one present-day book", note: "No other guide that was read asks for sloped room floors." },
    { rule: "Ceilings are painted white.", src: "one", cite: "a Telugu page" },
    { rule: "Built-in cupboards go into the south and west walls.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "Paint and electrical fittings are finished before the house-warming.", src: "one", cite: "a present-day guide" },
  ],
  "griha-pravesha": [
    { rule: "One should not enter a house that has no door leaves, no roof, and where the offering and the feeding have not been given: such a house is a mine of misfortunes.", src: "old", cite: "Narada Purana 1.56.619" },
    { rule: "The Vastu worship before entering: 81 squares are drawn on rice in the middle of the house, and 45 deities are worshipped there, 32 on the outside and 13 inside. Then the Vastu Purusha is asked to keep the house rich in wealth and grain.", src: "old", cite: "Narada Purana 1.56.600–617" },
    { rule: "Whoever enters a new house without the Vastu worship meets illness and trouble.", src: "old", cite: "Narada Purana 1.56.618" },
    { rule: "Brahmins go in front with a full pot dressed with curds, unbroken rice, mango leaves, flowers and fruit. The owner enters in white clothes, with incense.", src: "old", cite: "Matsya Purana 257.22–23" },
    { rule: "The house is strewn with flowers and hung with festoons, with pots full of water and the sound of chanting.", src: "old", cite: "Brihat Samhita 53.125" },
    { rule: "Three kinds of entry: apurva, the first entry into a new house; sapurva, a return after a long absence; dvandva, a return after rebuilding or damage.", src: "common", cite: "present-day guides" },
    { rule: "The owner couple walk round the house from the north-east with a cow and calf and a full pot, enter right foot first, and stay three nights.", src: "one", cite: "a Telugu newspaper column" },
    { rule: "Milk is boiled in a new vessel until it runs over.", src: "one", cite: "a present-day guide" },
    { rule: "Good months: Vaishakha, Jyeshtha, Shravana, Kartika, Magha, Phalguna.", src: "one", cite: "the columns of one Telugu newspaper", note: "One present-day guide lists Vaishakha, Jyeshtha, Magha and Phalguna. Two present-day guides say to avoid Chaturmasa, the four months of the rains that run from Ashadha into Kartika, so the sources disagree on Shravana and Kartika. The day is named by a priest." },
  ],
};

/** All Vastu rules of one source kind for a lesson. */
export function vastuRules(lesson: LessonSlug, src?: VSrc): VRule[] {
  const all = VASTU_AT_STAGE[lesson];
  return src ? all.filter((r) => r.src === src) : all;
}
