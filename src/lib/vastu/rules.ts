// Vastu rule tables: one source of truth for the lessons, the plan maker and its checks.
//
// Where a rule comes from is written next to it:
//   BS      Brihat Samhita ch. 53 (Varahamihira, 6th century), N. C. Iyer's 1884 translation, verse numbers as printed there
//   Telugu  Telugu-language practice (the uccha / neecha rule and the newspaper columns that teach it)
//   common  repeated by most present-day guides that were opened
//   one     found in a single opened source
// Schools disagree in places and the entries say so. Nothing here is offered as proven science: these are a tradition's rules.
// The longer write-up, with every source link, is docs/vastu-facts.md.

import type { Rect, Side, Zone } from "./types";

/* ------------------------------------------------------------------ directions */

export interface DirectionInfo {
  key: Zone;
  name: string;
  sanskrit: string;
  telugu: string;
  /** Guardian of the direction (one of the eight dikpalas), or Brahma for the centre. */
  lord: string;
  lordOf: string;
  /** Planet that present-day consultants pair with the direction. */
  planet: string | null;
  /** One of the five elements, for the four corners and the centre. */
  element: string | null;
  nature: string;
  suits: string[];
  avoid: string[];
}

export const DIRECTIONS: DirectionInfo[] = [
  {
    key: "N", name: "North", sanskrit: "Uttara", telugu: "ఉత్తరం", lord: "Kubera", lordOf: "wealth", planet: "Mercury (Budha)", element: null,
    nature: "Kept open and low. More open ground is left here than on the south.",
    suits: ["Entrance", "Living room", "Sump or borewell (second choice)", "Balconies", "Locker that opens north"],
    avoid: ["Toilets", "Staircase", "Kitchen", "Heavy storage"],
  },
  {
    key: "NE", name: "North-east", sanskrit: "Ishanya", telugu: "ఈశాన్యం", lord: "Ishana (Shiva)", lordOf: "knowledge and worship", planet: "Jupiter (Guru)", element: "Water (jala)",
    nature: "The most sacred corner: the lowest, lightest and most open part of plot and house.",
    suits: ["Pooja room", "Borewell, well or sump", "Entrance", "Open space, tulsi"],
    avoid: ["Toilets", "Kitchen", "Staircase", "Overhead tank", "Septic tank", "Master bedroom", "Heavy storage", "Car parking"],
  },
  {
    key: "E", name: "East", sanskrit: "Purva", telugu: "తూర్పు", lord: "Indra", lordOf: "the gods; rain", planet: "Sun (Surya)", element: null,
    nature: "Kept open and low so the morning sun reaches the house. More open ground here than on the west.",
    suits: ["Entrance", "Living room", "Windows", "Balconies", "Study"],
    avoid: ["Staircase", "Overhead tank", "Tall trees close to the house"],
  },
  {
    key: "SE", name: "South-east", sanskrit: "Agneya", telugu: "ఆగ్నేయం", lord: "Agni", lordOf: "fire", planet: "Venus (Shukra)", element: "Fire (agni)",
    nature: "The fire corner.",
    suits: ["Kitchen", "Car parking (second choice)"],
    avoid: ["Borewell or sump", "Master bedroom", "Pooja room"],
  },
  {
    key: "S", name: "South", sanskrit: "Dakshina", telugu: "దక్షిణం", lord: "Yama", lordOf: "death and law", planet: "Mars (Kuja)", element: null,
    nature: "Kept closed, high and heavy. The least open ground is left here.",
    suits: ["Bedrooms", "Staircase", "Store room", "Overhead tank (second choice)", "Tall trees"],
    avoid: ["Borewell or sump", "Septic tank", "Large openings"],
  },
  {
    key: "SW", name: "South-west", sanskrit: "Nairutya", telugu: "నైరుతి", lord: "Nirriti", lordOf: "dissolution", planet: "Rahu", element: "Earth (prithvi)",
    nature: "The heaviest, highest and most closed corner of plot and house.",
    suits: ["Master bedroom", "Store room", "Overhead tank", "The tallest part of the building"],
    avoid: ["Borewell or sump", "Septic tank", "Toilets", "Entrance", "Kitchen", "Cuts and open pits"],
  },
  {
    key: "W", name: "West", sanskrit: "Paschima", telugu: "పడమర", lord: "Varuna", lordOf: "the waters", planet: "Saturn (Shani)", element: null,
    nature: "Kept higher and more closed than the east.",
    suits: ["Bedrooms", "Dining", "Staircase", "Toilets", "Overhead tank", "Tall trees"],
    avoid: ["Borewell or sump (most guides)"],
  },
  {
    key: "NW", name: "North-west", sanskrit: "Vayavya", telugu: "వాయవ్యం", lord: "Vayu", lordOf: "wind", planet: "Moon (Chandra)", element: "Air (vayu)",
    nature: "The corner of movement: things that come and go.",
    suits: ["Guest room", "Toilets", "Septic tank", "Car parking", "Kitchen (second choice)", "Grain store"],
    avoid: ["Borewell or sump"],
  },
  {
    key: "C", name: "Centre", sanskrit: "Brahmasthana", telugu: "బ్రహ్మస్థానం", lord: "Brahma", lordOf: "creation", planet: null, element: "Space (akasha)",
    nature: "The centre of the house is kept open, clean and free of load.",
    suits: ["Open hall", "Courtyard"],
    avoid: ["Toilets", "Staircase", "Kitchen", "Heavy walls", "Pits and tanks"],
  },
];

export const DIRECTION: Record<Zone, DirectionInfo> = Object.fromEntries(DIRECTIONS.map((d) => [d.key, d])) as Record<Zone, DirectionInfo>;

/** The nine zones laid out as on a north-up plan: rows from north to south, columns from west to east. */
export const ZONE_GRID: Zone[][] = [
  ["NW", "N", "NE"],
  ["W", "C", "E"],
  ["SW", "S", "SE"],
];

/** Which ninth of `box` the point falls in. */
export function zoneAt(px: number, py: number, box: Rect): Zone {
  const cx = Math.min(2, Math.max(0, Math.floor(((px - box.x) / box.w) * 3)));
  const cy = Math.min(2, Math.max(0, Math.floor(((py - box.y) / box.h) * 3)));
  return ZONE_GRID[cy][cx];
}

export function zoneOfRect(r: Rect, box: Rect): Zone {
  return zoneAt(r.x + r.w / 2, r.y + r.h / 2, box);
}

/* ------------------------------------------------------------------ fit scale */

/** How well a use suits a zone. */
export type Fit = "best" | "good" | "ok" | "avoid" | "never";

export const FIT_LABEL: Record<Fit, string> = { best: "Best", good: "Good", ok: "Acceptable", avoid: "Avoid", never: "Never" };
/** Colours for the fit scale (green to red). */
export const FIT_COLOR: Record<Fit, string> = { best: "#008a17", good: "#5aa832", ok: "#f2a600", avoid: "#f47230", never: "#d92d2d" };
export const FIT_RANK: Record<Fit, number> = { best: 4, good: 3, ok: 2, avoid: 1, never: 0 };

type FitRow = Record<Zone, Fit>;
/** Zones in the order N NE E SE S SW W NW C. */
function fits(s: string): FitRow {
  const v = s.trim().split(/\s+/) as Fit[];
  const keys: Zone[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW", "C"];
  return Object.fromEntries(keys.map((k, i) => [k, v[i]])) as FitRow;
}

/* ------------------------------------------------------------------ rooms by zone */

export type RoomKind = "living" | "dining" | "kitchen" | "pooja" | "master" | "bed" | "guest" | "toilet" | "store" | "stair" | "study" | "utility";

export interface RoomRule {
  kind: RoomKind;
  label: string;
  telugu: string;
  fit: FitRow;
  /** The rule in one or two sentences. */
  rule: string;
  /** Where the present-day guides disagree with each other. */
  conflict?: string;
  /** What the old texts say about this room, as read in the Sanskrit (docs/vastu-facts.md, section 14). */
  old: string;
  basis: string;
}

export const ROOM_RULES: RoomRule[] = [
  {
    kind: "living", label: "Living room", telugu: "హాలు",
    //          N    NE   E    SE  S   SW    W   NW   C
    fit: fits("best best best ok  ok  avoid ok  good good"),
    rule: "North, east or north-east, so the hall takes the entrance and the morning light. Heavy seating goes on the south and west walls so people sit facing north or east.",
    conflict: "One guide prefers the north-west for north- and east-facing houses.",
    old: "No old text that was read names a living room.",
    basis: "common",
  },
  {
    kind: "dining", label: "Dining", telugu: "భోజనాల గది",
    fit: fits("ok   ok   good good ok avoid best good ok"),
    rule: "West is named most often, next to the kitchen. People eat facing east or north.",
    conflict: "Guides differ: west, north-west, east and south-east are all listed. Two guides say not in the centre of the house; one allows it.",
    old: "West in the Agni Purana (106.18–19), the Narada Samhita (chapter 31) and the sixteen-room verse of Vishvakarma. The Mayamata (27.114–119) puts it on the south side beside its south-east kitchen, and the Manasara (36.26–41) in the south or south-west. On which way to face, the Manu Smriti (2.52) gives a result for every side and forbids none: east long life, south fame, west wealth, north truth.",
    basis: "Agni Purana 106.18–19 and others (west); common",
  },
  {
    kind: "kitchen", label: "Kitchen", telugu: "వంటగది",
    fit: fits("avoid never ok best ok avoid ok good never"),
    rule: "South-east, the fire corner. North-west is the usual second choice. Never the north-east.",
    conflict: "One guide calls an east kitchen very favourable; two tell you to avoid the north.",
    old: "South-east in the Brihat Samhita (53.118), the Matsya Purana (256.33–35), the Agni Purana (106.18–19), the Garuda Purana (1.46.14–17), the Narada Samhita and the Vishvakarma verse. The two South Indian texts allow another place: the Mayamata has a south-east kitchen in one layout (27.114–119) but also calls a cooking place in the north-east good for all (27.100), and the Manasara (36.26) puts the kitchen in the north or north-east. Telugu practice and every present-day guide that was read rule the north-east out.",
    basis: "BS 53.118 (kitchen in the south-east); common",
  },
  {
    kind: "pooja", label: "Pooja room", telugu: "పూజ గది",
    fit: fits("good best good avoid avoid avoid ok ok ok"),
    rule: "North-east first, then north or east. West is a last resort. Not under a staircase and not beside, above or below a toilet. The ground floor is preferred.",
    old: "North-east in the Brihat Samhita (53.118), the Matsya Purana (256.33–35), the Agni Purana (106.18–19), the Mayamata (27.114–119) and the Vishvakarma verse.",
    basis: "BS 53.118 (shrine in the north-east); common",
  },
  {
    kind: "master", label: "Master bedroom", telugu: "పడక గది (యజమాని)",
    fit: fits("ok   avoid ok avoid good best good ok avoid"),
    rule: "South-west, the heaviest corner, for the head of the family. South is the next choice. Not the north-east or south-east.",
    old: "No old text that was read puts the bed in the south-west. The Agni Purana (106.18–19), the Narada Samhita and the Vishvakarma verse put sleeping in the south and give the south-west to weapons; the Brihat Samhita and the Matsya Purana give it to household goods. The Manasara (36.26–41) puts bedrooms on the east side. The south-west bedroom is present-day and Telugu practice.",
    basis: "common; Telugu",
  },
  {
    kind: "bed", label: "Bedroom", telugu: "పడక గది",
    fit: fits("ok   ok   ok avoid good ok best good avoid"),
    rule: "Children's and other bedrooms go in the west or north-west; south is fine. The south-east is avoided.",
    conflict: "For children, some guides also allow east and north; opinions on the north-east differ.",
    old: "The Agni Purana, the Narada Samhita and the Vishvakarma verse name one sleeping place, the south. The Vishvakarma verse adds a couple's room between the north-west and the north, and the Manasara (36.26–41) puts bedrooms on the east side.",
    basis: "common",
  },
  {
    kind: "guest", label: "Guest room", telugu: "అతిథి గది",
    fit: fits("good ok  good ok ok avoid good best avoid"),
    rule: "North-west, the corner of movement. Not the south-west, which is kept for the owner.",
    old: "The Garuda Purana (1.46.14–17) puts the guest house in the south, with a bed and a seat. No old text that was read names the north-west for guests.",
    basis: "common",
  },
  {
    kind: "toilet", label: "Toilet and bath", telugu: "మరుగుదొడ్డి, స్నానాల గది",
    fit: fits("avoid never avoid ok ok avoid good best never"),
    rule: "North-west first, then west. Never the north-east or the centre; not the south-west corner. No wall shared with the kitchen or the pooja room, and not above or below them.",
    conflict: "The strip just south of the south-west corner is recommended by some present-day schools and avoided by others. South-east is 'acceptable' in one guide and 'avoid' in another. East is allowed by two charts and avoided by a third.",
    old: "The old texts keep the two apart. Bathing is in the east (Narada Samhita, chapter 31; Vishvakarma verse), in the north (Manasara 36.26–41) or outside the house (Matsya Purana 256.33–35). The privy is placed only in the Vishvakarma verse: between the south and the south-west. The Narada Samhita's list, read the same way round, has urine in the same place. No old text that was read puts a toilet in the north-west or west: that is present-day practice.",
    basis: "common; Telugu (north-west or west)",
  },
  {
    kind: "store", label: "Store room", telugu: "స్టోర్ రూమ్",
    fit: fits("avoid avoid avoid ok good best good good avoid"),
    rule: "South-west, south or west, where weight belongs. Grain and valuables were kept in the north-west in the old text.",
    old: "Household goods in the south-west: Brihat Samhita (53.118), Matsya Purana (256.33–35). Weapons in the south-west: Agni Purana (106.18–19), Garuda Purana (1.46.14–17), Narada Samhita, Vishvakarma verse. Grain in the north-west: Brihat Samhita, Matsya Purana, Agni Purana, Narada Samhita, Vishvakarma verse. Valuables go with the grain in the north-west in the Brihat Samhita and the Matsya Purana, and in the north in the Agni Purana (106.18–19), the Mayamata (27.114–119), the Manasara (36.26–41) and the Vishvakarma verse. The Garuda Purana also puts its storehouse in the north.",
    basis: "BS 53.118 (household goods south-west; treasury and granary north-west); common",
  },
  {
    kind: "stair", label: "Staircase (inside)", telugu: "మెట్లు",
    fit: fits("avoid never avoid ok best good best ok never"),
    rule: "South or west side of the house. Never the north-east or the centre. Climb towards the south or the west and turn clockwise.",
    conflict: "Most guides name the south-west first; one Telugu guide counts the exact south-west corner as bad and prefers the middle of the west or south side. South and west satisfy both.",
    old: "The Mayamata (21.94–95) gives two rules: the number of steps is odd, and the climb turns clockwise; it says the reverse brings ruin. No old text that was read says on which side of the house a staircase stands.",
    basis: "Mayamata 21.94–95 (odd number of steps, clockwise climb); common; Telugu",
  },
  {
    kind: "study", label: "Study", telugu: "చదువుల గది",
    fit: fits("best best best ok ok ok good ok ok"),
    rule: "East, north or north-east, with the reader facing east or north.",
    conflict: "One guide prefers the west or south-west for a study.",
    old: "The Vishvakarma verse puts the room for study between the south-west and the west. No old text that was read names the north or the east for it.",
    basis: "common",
  },
  {
    kind: "utility", label: "Utility and wash", telugu: "వాష్ ఏరియా",
    fit: fits("ok   avoid ok good ok ok good best avoid"),
    rule: "North-west, or south-east beside the kitchen. The washing machine is placed in one of these two.",
    old: "No old text that was read names this room.",
    basis: "common (washing machine); no rule found for the room itself",
  },
];

export const ROOM_RULE: Record<RoomKind, RoomRule> = Object.fromEntries(ROOM_RULES.map((r) => [r.kind, r])) as Record<RoomKind, RoomRule>;

/* ------------------------------------------------------------------ things on the plot */

export type SiteKind = "water" | "tank" | "septic" | "parking";

export interface SiteRule {
  kind: SiteKind;
  label: string;
  telugu: string;
  fit: FitRow;
  rule: string;
  conflict?: string;
  /** What the old texts say about it, as read in the Sanskrit (docs/vastu-facts.md, section 14). */
  old: string;
  basis: string;
}

export const SITE_RULES: SiteRule[] = [
  {
    kind: "water", label: "Borewell, well or sump", telugu: "బోరు, బావి, సంపు",
    //          N    NE   E    SE    S     SW    W     NW    C
    fit: fits("good best good never never never avoid avoid never"),
    rule: "Water under the ground belongs in the north-east, then north or east. Keep the pit clear of the compound wall and of the house wall, and dig it before the house is built.",
    conflict: "The old text counts north and north-east as the only good directions and east as bad; present-day guides accept east. One guide accepts the fifth part of the west side. One opened source says not to dig on the exact corner point but a little to the north or east of it. Many consultants also keep the pit off the line joining the north-east and south-west corners: that advice was seen only in search summaries, not in an opened source.",
    old: "Brihat Samhita 53.119 gives a result for water in each of the eight directions: north and north-east good, the other six bad. The Mayamata puts the well in the north-east (23.86, 27.117, 29.54). The Matsya Purana (256.33–35) keeps water beside the kitchen, on its north. One text differs: the Manasara (36.26–41), as translated, puts wells at the south-east.",
    basis: "BS 53.119; common; Telugu (sump east or north, no pit in the east part of the south-east)",
  },
  {
    kind: "tank", label: "Overhead tank", telugu: "ఓవర్‌హెడ్ ట్యాంక్",
    fit: fits("avoid never avoid avoid good best best ok avoid"),
    rule: "On the roof over the south-west or the west, the heavy side; south is the second choice. Raise it a foot or two on a platform.",
    conflict: "North-west: one guide allows a small tank, another treats it as a defect.",
    old: "Not in any old text that was read. An overhead tank is a modern thing.",
    basis: "common",
  },
  {
    kind: "septic", label: "Septic tank", telugu: "సెప్టిక్ ట్యాంక్",
    fit: fits("good never ok avoid avoid never ok best never"),
    rule: "North-west, on the north side: divide the north side into nine parts and use the third part from the north-west corner. Long side east to west, a foot or two clear of the walls, never above plinth level.",
    conflict: "A Telugu newspaper column wants the middle of the north or the middle of the east side and rules out both the south-east and the north-west corner. The third-ninth position lies between the two views.",
    old: "Not in any old text that was read. A septic tank is a modern thing.",
    basis: "common; Telugu",
  },
  {
    kind: "parking", label: "Car parking", telugu: "కార్ పార్కింగ్",
    fit: fits("ok   never ok good ok ok ok best ok"),
    rule: "North-west first, south-east second. Never the north-east. Park with the car facing north or east.",
    conflict: "South-west: one guide accepts it, one avoids it.",
    old: "Not in any old text that was read. The nearest thing is the cowshed, which the Garuda Purana (1.46.14–17) puts in the north-west.",
    basis: "common",
  },
];

export const SITE_RULE: Record<SiteKind, SiteRule> = Object.fromEntries(SITE_RULES.map((r) => [r.kind, r])) as Record<SiteKind, SiteRule>;

/** Brihat Samhita 53.119: the result of a well or water store in each direction of the house. */
export const WATER_BY_DIRECTION: { zone: Zone; result: string; good: boolean }[] = [
  { zone: "N", result: "More wealth", good: true },
  { zone: "NE", result: "More sons", good: true },
  { zone: "E", result: "Loss of sons", good: false },
  { zone: "SE", result: "Danger from fire", good: false },
  { zone: "S", result: "Enemies", good: false },
  { zone: "SW", result: "Quarrels among the women", good: false },
  { zone: "W", result: "Loss of the women's good name", good: false },
  { zone: "NW", result: "Poverty", good: false },
];

/* ------------------------------------------------------------------ doors: the 32 padas and the exalted halves */

export type Verdict = "good" | "mixed" | "bad";

export interface Pada {
  side: Side;
  /** 1 to 8, counted the classical way (see PADA_START). */
  n: number;
  deity: string;
  alt?: string;
  /** Result of a door here in Brihat Samhita 53.72–75, in plain words. Where the 1884 translation and the Sanskrit differ, the Sanskrit is followed. */
  result: string;
  /** Set where the Sanskrit and N. C. Iyer's 1884 translation word the result differently. */
  note?: string;
  bs: Verdict;
  /** Whether present-day "32 entrance" lists count it as favourable. */
  modern: boolean;
  /** Whether it lies in the exalted (uccha) half of the side in Telugu practice. */
  uccha: boolean;
}

/** The corner each side is counted from. The count runs clockwise round the house. */
export const PADA_START: Record<Side, { corner: Zone; runs: string }> = {
  E: { corner: "NE", runs: "from the north-east corner southwards" },
  S: { corner: "SE", runs: "from the south-east corner westwards" },
  W: { corner: "SW", runs: "from the south-west corner northwards" },
  N: { corner: "NW", runs: "from the north-west corner eastwards" },
};

const MODERN_GOOD: Record<Side, number[]> = { N: [3, 4, 5], E: [3, 4], S: [3, 4], W: [3, 4] };
/** Padas that lie in the exalted half: the last four on the north and west sides, the first four on the east and south. */
const UCCHA_PADAS: Record<Side, number[]> = { N: [5, 6, 7, 8], E: [1, 2, 3, 4], S: [1, 2, 3, 4], W: [5, 6, 7, 8] };

function padaRow(side: Side, rows: [string, string, Verdict, string?, string?][]): Pada[] {
  return rows.map(([deity, result, bs, alt, note], i) => ({
    side, n: i + 1, deity, alt, result, bs, note,
    modern: MODERN_GOOD[side].includes(i + 1),
    uccha: UCCHA_PADAS[side].includes(i + 1),
  }));
}

export const PADAS: Record<Side, Pada[]> = {
  E: padaRow("E", [
    ["Shikhi", "Injury from fire", "bad", "Agni"],
    ["Parjanya", "Birth of daughters", "mixed"],
    ["Jayanta", "Great wealth", "good"],
    ["Indra", "Friendship of the ruler", "good", "Mahendra"],
    ["Surya", "More anger", "bad"],
    ["Satya", "Untruthfulness", "bad"],
    ["Bhrisha", "Cruelty", "bad"],
    ["Antariksha", "Theft", "bad", "Akasha"],
  ]),
  S: padaRow("S", [
    ["Anila", "Few sons", "bad", "Vayu"],
    ["Pusha", "Servitude", "bad"],
    ["Vitatha", "Loss of standing", "bad"],
    ["Brihatkshata", "Plenty of food and drink, and more sons", "good", "Grihakshata"],
    ["Yama", "Anger", "bad"],
    ["Gandharva", "Ingratitude", "bad"],
    ["Bhringaraja", "Poverty", "bad"],
    ["Mriga", "Loss of sons and of valour", "bad"],
  ]),
  W: padaRow("W", [
    ["Pitri", "Suffering of the sons", "bad", "Pitru"],
    ["Dauvarika", "More enemies", "bad"],
    ["Sugriva", "Want of wealth and sons", "bad"],
    ["Kusumadanta", "More sons, wealth and strength", "good", "Pushpadanta"],
    ["Varuna", "Opulence", "good"],
    ["Asura", "Fear from rulers", "bad"],
    ["Shosha", "Loss of wealth", "bad"],
    ["Papayakshma", "Disease", "bad"],
  ]),
  N: padaRow("N", [
    ["Roga", "Death or imprisonment", "bad", undefined, "The Sanskrit reads vadha-bandha, death and imprisonment. N. C. Iyer’s 1884 translation words it as “increase of cruelty”."],
    ["Ahi", "More enemies", "bad", "Naga"],
    ["Mukhya", "Gain of wealth and sons", "good"],
    ["Bhallata", "All virtues", "good"],
    ["Soma", "Sons and wealth", "good"],
    ["Bhujaga", "Hatred of the sons", "bad"],
    ["Aditi", "Loss of the women's good name", "bad"],
    ["Diti", "Loss of wealth", "bad"],
  ]),
};

/**
 * Where a pada lies along its wall, as fractions of the wall length.
 * Walls are measured from their start: the west end for north and south walls, the north end for east and west walls.
 */
export function padaRange(side: Side, n: number): [number, number] {
  const a = (n - 1) / 8;
  const b = n / 8;
  return side === "N" || side === "E" ? [a, b] : [1 - b, 1 - a];
}

/** The pada (1 to 8) at fraction `t` of the wall, measured from the wall's start. */
export function padaAt(side: Side, t: number): number {
  const u = Math.min(0.999999, Math.max(0, t));
  const fromStart = Math.floor(u * 8) + 1;
  return side === "N" || side === "E" ? fromStart : 9 - fromStart;
}

export interface UcchaInfo {
  side: Side;
  /** Which half of the side is exalted. */
  half: "east" | "north";
  /** Telugu name of the exalted half and of the other half. */
  uccha: string;
  neecha: string;
  english: string;
}

/** Telugu practice: each side is split at its middle; a door, gate or street in the exalted half is good. */
export const UCCHA: Record<Side, UcchaInfo> = {
  N: { side: "N", half: "east", uccha: "ఉత్తర ఈశాన్యం", neecha: "ఉత్తర వాయవ్యం", english: "the east half of the north side (towards the north-east)" },
  E: { side: "E", half: "north", uccha: "తూర్పు ఈశాన్యం", neecha: "తూర్పు ఆగ్నేయం", english: "the north half of the east side (towards the north-east)" },
  S: { side: "S", half: "east", uccha: "దక్షిణ ఆగ్నేయం", neecha: "దక్షిణ నైరుతి", english: "the east half of the south side (towards the south-east)" },
  W: { side: "W", half: "north", uccha: "పశ్చిమ వాయవ్యం", neecha: "పశ్చిమ నైరుతి", english: "the north half of the west side (towards the north-west)" },
};

/** True when fraction `t` of the wall (from its start) lies in the exalted half. */
export function isUccha(side: Side, t: number): boolean {
  return side === "N" || side === "S" ? t > 0.5 : t < 0.5;
}

export interface DoorChoice {
  side: Side;
  /** Padas that are good in the old text AND lie in the exalted half: the plan maker uses these. */
  both: number[];
  /** Good in Brihat Samhita. */
  classical: number[];
  /** Good in present-day 32-entrance lists. */
  modern: number[];
  /** If the door is wider than the chosen padas, the neighbour it may spill into. */
  spill: number;
  where: string;
  note: string;
}

export const DOOR_CHOICE: Record<Side, DoorChoice> = {
  N: {
    side: "N", both: [5], classical: [3, 4, 5], modern: [3, 4, 5], spill: 4,
    where: "the fifth eighth of the north wall counted from the north-west corner: just east of the middle",
    note: "Soma (5) is the only north pada that is good in the old text and also in the exalted east half. Mukhya (3) and Bhallata (4) are good padas too, but they lie in the west half.",
  },
  E: {
    side: "E", both: [3, 4], classical: [3, 4], modern: [3, 4], spill: 3,
    where: "the third and fourth eighths of the east wall counted from the north-east corner: between one quarter and one half of the wall",
    note: "Jayanta (3) and Indra (4): every school agrees on these two.",
  },
  S: {
    side: "S", both: [4], classical: [4], modern: [3, 4], spill: 3,
    where: "the fourth eighth of the south wall counted from the south-east corner: just east of the middle",
    note: "Brihatkshata (4) is the one good south pada in the old text. Present-day lists also accept Vitatha (3), which the old text counts as bad.",
  },
  W: {
    side: "W", both: [5], classical: [4, 5], modern: [3, 4], spill: 4,
    where: "the fifth eighth of the west wall counted from the south-west corner: just north of the middle",
    note: "Varuna (5) is good in the old text and lies in the exalted north half. Kusumadanta (4) is good in the old text and in present-day lists, but lies in the south half. Present-day lists also accept Sugriva (3), which the old text counts as bad.",
  },
};

/**
 * The same wall read on the 81-square plan, where a side has nine squares: eight for the side's own deities
 * (counted from the same corner as the padas) and a ninth, the corner square, that belongs to the next side.
 * Returns 1 to 9.
 */
export function ninthAt(side: Side, t: number): number {
  const u = Math.min(0.999999, Math.max(0, t));
  const fromStart = Math.floor(u * 9) + 1;
  return side === "N" || side === "E" ? fromStart : 10 - fromStart;
}

/**
 * Where the centre line of the main door may fall, as fractions of the wall measured from the wall's start
 * (west end of a north or south wall, north end of an east or west wall).
 * Inside this band three readings agree: the pada is good in the old text with the wall cut in eight (the 64-square plan),
 * the square is good with the wall cut in nine (the 81-square plan), and the door is in the exalted half (Telugu practice).
 * Present-day 32-entrance lists accept the same padas on the north, east and south walls. On the west wall they do not:
 * they leave Varuna (5) out and name Sugriva (3) and Kusumadanta (4), which lie in the south half (see DOOR_CHOICE.W).
 * The band stops a little short of the exact middle of the wall, which guides tell you to avoid.
 */
export const DOOR_CENTRE: Record<Side, [number, number]> = {
  N: [0.51, 0.555], // Soma: 4/8–5/8 and 4/9–5/9 from the north-west corner overlap in 50–55.6%
  E: [0.26, 0.44], //  Jayanta and Indra: 2/8–4/8 and 2/9–4/9 from the north-east corner overlap in 25–44.4%
  S: [0.56, 0.62], //  Brihatkshata: 37.5–44.4% from the south-east corner, i.e. 55.6–62.5% from the south-west end
  W: [0.445, 0.49], // Varuna: 50–55.6% from the south-west corner, i.e. 44.4–50% from the north end
};

/**
 * Start and end of the door along its wall, in feet from the wall's start, for a wall `length` long and a door `width` wide.
 * `lo` and `hi` are the ends of the stretch of wall the door may use (a room's wall); the centre line stays inside DOOR_CENTRE
 * whenever that stretch allows it. Returns null when the door cannot be placed with its centre in the band.
 */
export function doorSpan(side: Side, length: number, width: number, lo = 0, hi = length): [number, number] | null {
  const range = doorCentreRange(side, length, width);
  if (!range) return null;
  const cLo = Math.max(range[0], lo + width / 2);
  const cHi = Math.min(range[1], hi - width / 2);
  if (cLo > cHi + 1e-9) return null;
  const [a, b] = DOOR_CENTRE[side];
  const ideal = ((a + b) / 2) * length;
  const c = Math.min(cHi, Math.max(cLo, ideal));
  return [c - width / 2, c + width / 2];
}

/**
 * The stretch of wall the whole opening must stay inside, as fractions from the wall's start: the chosen pada and the one
 * neighbour a door may spill into (DOOR_CHOICE.spill). A door never reaches the pada on the other side.
 */
export const DOOR_REACH: Record<Side, [number, number]> = {
  N: [0.375, 0.625], // Bhallata (4) and Soma (5): 3/8 to 5/8 from the north-west corner
  E: [0.25, 0.5], //    Jayanta (3) and Indra (4): 2/8 to 4/8 from the north-east corner
  S: [0.5, 0.75], //    Brihatkshata (4) and Vitatha (3), counted from the south-east corner: 4/8 to 6/8 from the west end
  W: [0.375, 0.625], // Varuna (5) and Kusumadanta (4), counted from the south-west corner: 3/8 to 5/8 from the north end
};

/**
 * Where the centre line of a door `width` wide may fall on a wall `length` long, in feet from the wall's start:
 * inside DOOR_CENTRE, and with the whole opening inside DOOR_REACH. Null when the wall is too short for that.
 */
export function doorCentreRange(side: Side, length: number, width: number): [number, number] | null {
  const [a, b] = DOOR_CENTRE[side];
  const [r0, r1] = DOOR_REACH[side];
  const lo = Math.max(a * length, r0 * length + width / 2);
  const hi = Math.min(b * length, r1 * length - width / 2);
  return lo <= hi + 1e-9 ? [lo, hi] : null;
}

/** What a door spanning `from`–`to` (feet from the wall's start) touches: padas with their share, and whether its centre is exalted. */
export function readDoor(side: Side, length: number, from: number, to: number) {
  const centre = (from + to) / 2 / length;
  const shares = new Map<number, number>();
  const steps = 40;
  for (let i = 0; i < steps; i++) {
    const t = (from + ((i + 0.5) / steps) * (to - from)) / length;
    const n = padaAt(side, t);
    shares.set(n, (shares.get(n) ?? 0) + 1 / steps);
  }
  const padas = [...shares.entries()].map(([n, share]) => ({ n, share, pada: PADAS[side][n - 1] })).sort((p, q) => q.share - p.share);
  const centrePada = PADAS[side][padaAt(side, centre) - 1];
  const ninth = ninthAt(side, centre);
  return {
    centre,
    centrePada,
    /** The deity of the square the centre falls in on the 81-square plan (the ninth square is the next side's corner). */
    ninth,
    ninthDeity: ninth <= 8 ? PADAS[side][ninth - 1] : null,
    uccha: isUccha(side, centre),
    padas,
  };
}

/* ------------------------------------------------------------------ roads, gates, stairs outside */

export interface StreetFocus {
  /** The side of the plot the road runs into, and the half of that side it hits. */
  side: Side;
  half: "north" | "south" | "east" | "west";
  name: string;
  telugu: string;
  verdict: "good" | "fair" | "bad" | "worst";
  note: string;
}

/** A road that runs straight at the plot (veedhi shoola, వీధి పోటు). The four good hits are the four exalted halves. */
/**
 * Door positions each old text counts as good, read in the Sanskrit (the Manasara in translation). Positions are numbered
 * 1 to 8 as in PADAS. The plan maker's choice on every side (DOOR_CHOICE.both) is good in at least three of these.
 */
export const DOOR_TEXTS: { text: string; ref: string; good: Record<Side, number[]> }[] = [
  { text: "Brihat Samhita", ref: "53.72–75", good: { N: [3, 4, 5], E: [3, 4], S: [4], W: [4, 5] } },
  { text: "Matsya Purana", ref: "255.8–9", good: { N: [4, 5], E: [3, 4], S: [3, 5], W: [4, 5] } },
  { text: "Narada Samhita", ref: "chapter 31", good: { N: [4, 5, 6], E: [3, 4, 5], S: [4, 5, 6], W: [3, 4, 5] } },
  { text: "Mayamata", ref: "27.45–54", good: { N: [4], E: [4], S: [4], W: [4] } },
  { text: "Manasara", ref: "36.66–67; 38.15–30", good: { N: [3, 4], E: [4], S: [4], W: [4] } },
];

/** The old-text ground for open space round the house: Narada Purana 1.56.554–556 (the Narada Samhita's house rules), read in Sanskrit. */
export const OPEN_SPACE_OLD =
  "The Narada Samhita divides the ground inside the compound wall into 81 squares, nine by nine. The 32 squares next to the wall are the pishacha share: a house begun there brings sorrow and fear. The nine in the middle are the Brahma place, strongly condemned for building. The 40 squares between give sons and wealth (Narada Purana 1.56.554–556).";

/** The old texts on the centre. */
export const CENTRE_OLD =
  "The Narada Samhita calls building on the middle nine of 81 squares, the Brahma place, strongly condemned (Narada Purana 1.56.554). The Mayamata (27.96) makes the centre an open court, lower than the floors of the house.";

/** What the old texts say about a road that runs straight at the house. */
export const STREET_FOCUS_OLD =
  "The old texts that were read have no list of good and bad street hits on a plot. They speak only of a road that runs straight at the door: the Brihat Samhita (53.76–78) says it brings ruin, and the Matsya Purana (255.10–14) says it ruins the whole family. Both add that there is no harm once the thing in front is farther away than twice the height of the house. The good hits in this lesson come from present-day lists and Telugu practice.";

export const STREET_FOCUS: StreetFocus[] = [
  { side: "N", half: "east", name: "North of north-east", telugu: "ఉత్తర ఈశాన్యం", verdict: "good", note: "Counted as very good by every list that was opened." },
  { side: "E", half: "north", name: "East of north-east", telugu: "తూర్పు ఈశాన్యం", verdict: "good", note: "Counted as very good by every list that was opened." },
  { side: "W", half: "north", name: "West of north-west", telugu: "పశ్చిమ వాయవ్యం", verdict: "fair", note: "Good in most lists; one calls it average." },
  { side: "S", half: "east", name: "South of south-east", telugu: "దక్షిణ ఆగ్నేయం", verdict: "fair", note: "Good in the English lists; 'medium' in a Telugu column." },
  { side: "E", half: "south", name: "East of south-east", telugu: "తూర్పు ఆగ్నేయం", verdict: "bad", note: "Bad in every list." },
  { side: "N", half: "west", name: "North of north-west", telugu: "ఉత్తర వాయవ్యం", verdict: "bad", note: "Bad in every list; one Telugu column says it is tolerable in a rented house, not in one you buy." },
  { side: "S", half: "west", name: "South of south-west", telugu: "దక్షిణ నైరుతి", verdict: "worst", note: "Counted among the worst." },
  { side: "W", half: "south", name: "West of south-west", telugu: "పశ్చిమ నైరుతి", verdict: "worst", note: "Counted among the worst." },
];

/** Where the outside staircase goes for each facing (three guides agree). It is never placed in the north-east. */
export const OUTSIDE_STAIR: Record<Side, { corner: Zone; second?: Zone; text: string }> = {
  N: { corner: "NW", text: "north-west corner of the front" },
  E: { corner: "SE", second: "NW", text: "south-east corner of the front" },
  S: { corner: "SW", text: "south-west corner of the front" },
  W: { corner: "SW", text: "south-west corner of the front" },
};

export const FACING_NAME: Record<Side, string> = { N: "North", E: "East", S: "South", W: "West" };
export const FACING_TELUGU: Record<Side, string> = { N: "ఉత్తర ముఖం", E: "తూర్పు ముఖం", S: "దక్షిణ ముఖం", W: "పడమర ముఖం" };

/** How the tradition ranks plots by the side the road is on. */
export const FACING_RANK: Record<Side, { rank: number; note: string }> = {
  N: { rank: 1, note: "Preferred with east. The door, the gate, the open space and the water all want the north-east, and the road is already there." },
  E: { rank: 1, note: "Preferred with north, for the same reason: the front is the side that should stay open." },
  W: { rank: 3, note: "Workable. The front is the side that should be closed, so the open space is kept at the back (east) and the door goes just north of the middle." },
  S: { rank: 4, note: "The least preferred, but not forbidden: the old text gives a good door position on the south side too. The door goes just east of the middle and the open space is kept at the back (north)." },
};

/* ------------------------------------------------------------------ stairs */

/** The height from one step to the next that this site works to, in inches: the usual size on site. */
export const STEP_IN = 6;

export const STAIRS = {
  /** Step counts that are odd and leave remainder 2 when divided by 3: every tradition accepts these. */
  goodCounts: [5, 11, 17, 23, 29],
  /** Odd counts that several guides name although they leave no remainder. */
  listedCounts: [9, 15, 21],
  rule: "An odd number of steps, which also means a number that does not end in zero. One tradition adds: divided by three it should leave two (11, 17, 23), counting each floor on its own.",
  conflict: "Several guides suggest 9, 15 or 21 steps, which are odd but leave no remainder; one guide says the count should be even.",
  /** The old-text basis, read in the Sanskrit. */
  old: "The Mayamata (21.94–95) says the steps are odd in number and the climb turns clockwise; the reverse brings ruin. It has no rule of dividing by three, and no old text that was read gives the side of the house.",
  climb: "Climb towards the south or the west (start at the north or east end) and turn clockwise, to the right, at the landing.",
  under: "The space under a staircase is for ordinary storage only: no pooja, kitchen, toilet or locker there.",
  /** Building-code figures quoted by secondary summaries of the National Building Code (check the current code). */
  code: { maxRiserMm: 190, minTreadMm: 250, minWidthM: 1.0, maxRisersPerFlight: 12, headroomM: 2.2 },
};

export interface StepCount {
  /** Number of steps (risers) from one floor to the next. */
  risers: number;
  /** Height of each step, inches. */
  riserIn: number;
  /** The count is odd. */
  ok: boolean;
  /** It also leaves 2 when divided by 3, so every tradition accepts it. */
  strict: boolean;
  /** It is one of the odd counts several guides name (9, 15, 21). */
  listed: boolean;
  /** Each step is exactly the height asked for. */
  exact: boolean;
}

/**
 * The step count for a floor: the odd count whose step height comes nearest to `stepIn` (6 in by default) without
 * passing the Code's highest step. Between two counts about equally near, the one that leaves 2 on dividing by 3 wins.
 */
export function stairSteps(floorHeightFt: number, stepIn = STEP_IN): StepCount {
  const total = floorHeightFt * 12;
  const maxIn = STAIRS.code.maxRiserMm / 25.4;
  const options: { n: number; gap: number }[] = [];
  for (let n = 3; n <= 45; n += 2) if (total / n <= maxIn + 1e-9) options.push({ n, gap: Math.abs(total / n - stepIn) });
  const least = Math.min(...options.map((o) => o.gap));
  const near = options.filter((o) => o.gap <= least + 0.05);
  const pick = (near.find((o) => o.n % 3 === 2) ?? near.reduce((a, b) => (b.gap < a.gap ? b : a))).n;
  return {
    risers: pick,
    riserIn: total / pick,
    ok: pick % 2 === 1,
    strict: pick % 3 === 2,
    listed: STAIRS.listedCounts.includes(pick),
    exact: Math.abs(total / pick - stepIn) < 0.005,
  };
}

/* ------------------------------------------------------------------ the mandala */

/**
 * The inner part of the 81-square plan (Brihat Samhita 53.42–50), drawn north-up: rows 0–8 from north to south,
 * columns 0–8 from west to east. Brahma holds the nine central squares and twelve more deities sit round him.
 * MANDALA_INNER is the drawing in common use: every deity of the outer ring keeps to one square, the four on the sides
 * of Brahma fill six squares each, and each inner corner block of four squares is shared by a pair.
 * The Brihat Samhita itself shares the squares out differently (53.49–50): see mandalaTextCell below.
 */
export interface MandalaRegion {
  names: string[];
  where: string;
  /** Inclusive row and column ranges. */
  r0: number;
  r1: number;
  c0: number;
  c1: number;
  ring: "brahma" | "inner";
}

export const MANDALA_INNER: MandalaRegion[] = [
  { names: ["Brahma"], where: "the nine central squares: the Brahmasthana", r0: 3, r1: 5, c0: 3, c1: 5, ring: "brahma" },
  { names: ["Aryaman"], where: "east of Brahma", r0: 3, r1: 5, c0: 6, c1: 7, ring: "inner" },
  { names: ["Vivasvan"], where: "south of Brahma", r0: 6, r1: 7, c0: 3, c1: 5, ring: "inner" },
  { names: ["Mitra"], where: "west of Brahma", r0: 3, r1: 5, c0: 1, c1: 2, ring: "inner" },
  { names: ["Prithvidhara"], where: "north of Brahma", r0: 1, r1: 2, c0: 3, c1: 5, ring: "inner" },
  { names: ["Apa", "Apavatsa"], where: "inner north-east corner", r0: 1, r1: 2, c0: 6, c1: 7, ring: "inner" },
  { names: ["Savitra", "Savita"], where: "inner south-east corner", r0: 6, r1: 7, c0: 6, c1: 7, ring: "inner" },
  { names: ["Jaya", "Indra"], where: "inner south-west corner", r0: 6, r1: 7, c0: 1, c1: 2, ring: "inner" },
  { names: ["Rudra", "Rajayakshma"], where: "inner north-west corner", r0: 1, r1: 2, c0: 1, c1: 2, ring: "inner" },
];

/** Who holds a square of the 81-square plan (north-up; row 0 is the north edge, column 0 the west edge). */
export function mandalaCell(row: number, col: number): { ring: "outer" | "inner" | "brahma"; names: string[]; where: string; pada?: Pada } {
  let pada: Pada | undefined;
  if (row === 0 && col <= 7) pada = PADAS.N[col];
  else if (col === 8 && row <= 7) pada = PADAS.E[row];
  else if (row === 8 && col >= 1) pada = PADAS.S[8 - col];
  else if (col === 0 && row >= 1) pada = PADAS.W[8 - row];
  if (pada) {
    const side = FACING_NAME[pada.side].toLowerCase();
    return { ring: "outer", names: [pada.deity], where: `outer ring, ${side} side, position ${pada.n}`, pada };
  }
  const region = MANDALA_INNER.find((m) => row >= m.r0 && row <= m.r1 && col >= m.c0 && col <= m.c1);
  if (!region) return { ring: "inner", names: [], where: "" };
  return { ring: region.ring, names: region.names, where: region.where };
}

/**
 * The same 81 squares as the Brihat Samhita itself shares them out (53.46–50, checked against the Sanskrit):
 * Brahma nine squares; Aryaman, Vivasvan, Mitra and Prithvidhara three squares each, along the four sides of Brahma's
 * block ("tripada"); five deities at each corner one square each ("padika": the corner of the outer ring, its two
 * neighbours on the edge, and the two inner corner deities); the other twenty deities of the outer ring two squares each
 * ("dvipada": their own square on the edge and the one behind it). 9 + 12 + 20 + 40 = 81.
 */
export type MandalaHold = "brahma" | "three" | "two" | "one";

export interface MandalaTextCell {
  /** The deity that holds this square in the old text. */
  name: string;
  /** How many squares that deity holds in the old text. */
  squares: number;
  hold: MandalaHold;
  /** 0 on the outer ring, 1 on the ring behind it, 2 on the ring round Brahma, 3 inside Brahma's block. */
  depth: number;
  where: string;
  /** The door position, when the holder is a deity of the outer ring (also set on the second square of a two-square deity). */
  pada?: Pada;
}

export function mandalaTextCell(row: number, col: number): MandalaTextCell {
  const depth = Math.min(row, col, 8 - row, 8 - col, 3);
  if (depth === 3) return { name: "Brahma", squares: 9, hold: "brahma", depth, where: "the nine central squares: the Brahmasthana" };
  const corner = (row === depth || row === 8 - depth) && (col === depth || col === 8 - depth);
  const cornerName = `${row < 4 ? "north" : "south"}-${col > 4 ? "east" : "west"}`;
  if (depth === 2) {
    if (corner) {
      const name = row < 4 ? (col > 4 ? "Apavatsa" : "Rajayakshma") : col > 4 ? "Savita" : "Indra";
      return { name, squares: 1, hold: "one", depth, where: `ring round Brahma, ${cornerName} corner` };
    }
    const [name, side] = row === 2 ? ["Prithvidhara", "north"] : row === 6 ? ["Vivasvan", "south"] : col === 2 ? ["Mitra", "west"] : ["Aryaman", "east"];
    return { name, squares: 3, hold: "three", depth, where: `ring round Brahma, ${side} side` };
  }
  if (depth === 1 && corner) {
    const name = row < 4 ? (col > 4 ? "Apa" : "Rudra") : col > 4 ? "Savitra" : "Jaya";
    return { name, squares: 1, hold: "one", depth, where: `second ring, ${cornerName} corner` };
  }
  // An edge square, or the square just behind one: both belong to the deity of the edge square.
  const [r, c] = depth === 0 ? [row, col] : row === 1 ? [0, col] : row === 7 ? [8, col] : col === 1 ? [row, 0] : [row, 8];
  const pada = mandalaCell(r, c).pada as Pada;
  const two = pada.n >= 3 && pada.n <= 7;
  const side = FACING_NAME[pada.side].toLowerCase();
  return {
    name: pada.deity,
    squares: two ? 2 : 1,
    hold: two ? "two" : "one",
    depth,
    where: depth === 0 ? `outer ring, ${side} side, position ${pada.n}` : `second ring, behind ${side} position ${pada.n}`,
    pada,
  };
}

/* ------------------------------------------------------------------ Ayadi */

/*
 * Checked against the texts on 30 December 2026 (docs/vastu-facts.md, section 14).
 * Six formulas: Manasara 9.63–93 and 35.396–398, in P. K. Acharya's English translation. Aya and the star use the length,
 * vyaya and yoni the breadth, vara and tithi the circumference of the house. Summary articles give the height for the last
 * two; the text does not, so the height is no longer used here.
 * Area sums: a verse of Vishvakarma, read in the Sanskrit as the Vachaspatyam quotes it under "griha".
 */

export interface AyadiFormula {
  key: "aya" | "vyaya" | "nakshatra" | "yoni" | "vara" | "tithi";
  name: string;
  meaning: string;
  /** Which measurement is used. */
  of: "length" | "breadth" | "perimeter";
  times: number;
  mod: number;
  good: string;
}

/** The six formulas attributed to the Manasara. Measurements are in hastas (cubits); a remainder of zero counts as the divisor. */
export const AYADI: AyadiFormula[] = [
  { key: "aya", name: "Aya", meaning: "income", of: "length", times: 8, mod: 12, good: "Must be larger than Vyaya." },
  { key: "vyaya", name: "Vyaya", meaning: "expense", of: "breadth", times: 9, mod: 10, good: "Must be smaller than Aya." },
  { key: "nakshatra", name: "Nakshatra (Rksha)", meaning: "star", of: "length", times: 8, mod: 27, good: "Read as one of the 27 stars, counted from Ashwini, and compared with the owner's birth star by an astrologer." },
  { key: "yoni", name: "Yoni", meaning: "source, direction", of: "breadth", times: 3, mod: 8, good: "Odd remainders are good: 1 Dhwaja (east), 3 Simha (south), 5 Vrishabha (west), 7 Gaja (north)." },
  { key: "vara", name: "Vara", meaning: "weekday", of: "perimeter", times: 9, mod: 7, good: "Read as a weekday counted from Sunday. Good: Monday, Wednesday, Thursday and Friday (Manasara 9.75–85)." },
  { key: "tithi", name: "Tithi", meaning: "lunar day", of: "perimeter", times: 9, mod: 30, good: "Read as a day of the lunar month. Summary articles often give the height here; the Manasara takes the distance all round the house." },
];

/** Weekday names for the vara remainder: 1 is Sunday. */
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Vara remainders the Manasara (9.75–85) counts as good: Monday, Wednesday, Thursday, Friday. */
export const GOOD_VARA = [2, 4, 5, 6];

/** The eight yonis, from the remainder of (breadth × 3) ÷ 8, or of (area × 9) ÷ 8 in the area method. */
export const YONIS: { n: number; name: string; meaning: string; good: boolean; note: string }[] = [
  { n: 1, name: "Dhwaja", meaning: "flag", good: true, note: "East. Good." },
  { n: 2, name: "Dhuma", meaning: "smoke", good: false, note: "South-east. Bad for a house." },
  { n: 3, name: "Simha", meaning: "lion", good: true, note: "South. Good." },
  { n: 4, name: "Shwana", meaning: "dog", good: false, note: "South-west. Bad for a house." },
  { n: 5, name: "Vrishabha", meaning: "bull", good: true, note: "West. Good." },
  { n: 6, name: "Khara", meaning: "donkey", good: false, note: "North-west. Bad for a house." },
  { n: 7, name: "Gaja", meaning: "elephant", good: true, note: "North. Good." },
  { n: 8, name: "Kaka", meaning: "crow", good: false, note: "North-east. Bad for a house." },
];

/** Length of one hasta in inches. Texts use more than one hasta; 18 in (24 angulas of 3/4 in) is the value most guides use. */
export const HASTA_IN = 18;

/** Remainder that counts a zero remainder as the divisor, as the texts do. */
export function remainder(value: number, mod: number): number {
  // A product that is exactly a half must round up every time, so floating-point noise is taken out first.
  const r = Math.round(value + 1e-9) % mod;
  return r === 0 ? mod : r;
}

/** The six Ayadi values for a building `length` × `breadth` in feet. The perimeter is the distance all round: twice the length plus twice the breadth. */
export function ayadi(lengthFt: number, breadthFt: number, hastaIn = HASTA_IN) {
  const h = (ft: number) => (ft * 12) / hastaIn;
  const dims = { length: h(lengthFt), breadth: h(breadthFt), perimeter: h(2 * (lengthFt + breadthFt)) };
  const out = Object.fromEntries(AYADI.map((f) => [f.key, remainder(dims[f.of] * f.times, f.mod)])) as Record<AyadiFormula["key"], number>;
  return { ...out, hastas: dims, ayaBeatsVyaya: out.aya > out.vyaya, yoni: YONIS[out.yoni - 1] };
}

/** One gaja (గజం) is a yard: 36 inches. Telugu practice measures the house in gajas for the ఆయం sum. */
export const GAJA_IN = 36;

export interface AreaFormula {
  key: "dhana" | "rina" | "aya" | "nakshatra" | "vara" | "amsha";
  name: string;
  meaning: string;
  /** value = remainder of (area × times) ÷ mod, a zero remainder counting as the divisor. */
  times: number;
  mod: number;
  good: string;
}

/**
 * The sums worked on the area (length × breadth) instead of on each measurement. They are the first six of a nine-sum verse
 * of Vishvakarma ("pinde navanka..."), read in the Sanskrit as the Vachaspatyam quotes it from the Piyushadhara commentary on
 * the Muhurta Chintamani. A present-day manual, the Bhavan Bhaskar, is quoted for the same six. The last three sums of the
 * verse are in AREA_AYADI_MORE.
 */
export const AREA_AYADI: AreaFormula[] = [
  { key: "dhana", name: "Dhana", meaning: "wealth", times: 8, mod: 12, good: "Should be larger than Rina." },
  { key: "rina", name: "Rina", meaning: "debt", times: 3, mod: 8, good: "Should be smaller than Dhana." },
  { key: "aya", name: "Aya (names the yoni)", meaning: "income", times: 9, mod: 8, good: "Odd remainders are good: 1 Dhwaja, 3 Simha, 5 Vrishabha, 7 Gaja." },
  { key: "nakshatra", name: "Nakshatra", meaning: "star", times: 8, mod: 27, good: "Read as one of the 27 stars, counted from Ashwini, and compared with the owner's birth star by an astrologer." },
  { key: "vara", name: "Vara", meaning: "weekday", times: 9, mod: 7, good: "Read as a weekday counted from Sunday. Sunday and Tuesday bring fear of fire; the other days are good (Vishvakarma verse; Narada Samhita). On Saturday the same passage is in two minds: some praise it, and it also warns of thieves." },
  { key: "amsha", name: "Amsha", meaning: "share", times: 6, mod: 9, good: "A share from 1 to 9. An astrologer reads it with the star to find the sign of the house; a share ruled by the Sun or Mars is counted bad (Vishvakarma verse)." },
];

/** The last three sums of the same verse. An astrologer reads them; this site only works them out. */
export const AREA_AYADI_MORE: { key: "tithi" | "yoga" | "ayus"; name: string; meaning: string; times: number; mod: number; good: string }[] = [
  { key: "tithi", name: "Tithi", meaning: "lunar day", times: 8, mod: 15, good: "The fourth, ninth and fourteenth days and the new moon are avoided." },
  { key: "yoga", name: "Yoga", meaning: "one of the 27 yogas", times: 4, mod: 27, good: "A bad yoga is counted as loss of wealth and grain." },
  { key: "ayus", name: "Ayus", meaning: "years the house stands", times: 8, mod: 120, good: "Read as a number of years." },
];

/** The three further sums for an area in square hastas. */
export function areaAyadiMoreOf(area: number) {
  return Object.fromEntries(AREA_AYADI_MORE.map((f) => [f.key, remainder(area * f.times, f.mod)])) as Record<"tithi" | "yoga" | "ayus", number>;
}

/** The six area sums for an area already measured in square units (square hastas, or square gajas in Telugu practice). */
export function areaAyadiOf(area: number) {
  const out = Object.fromEntries(AREA_AYADI.map((f) => [f.key, remainder(area * f.times, f.mod)])) as Record<AreaFormula["key"], number>;
  return { ...out, area, dhanaBeatsRina: out.dhana > out.rina, yoni: YONIS[out.aya - 1] };
}

/** The six area sums for a building `length` × `breadth` in feet, measured in units of `unitIn` inches (HASTA_IN or GAJA_IN). */
export function areaAyadi(lengthFt: number, breadthFt: number, unitIn = HASTA_IN) {
  return areaAyadiOf(((lengthFt * 12) / unitIn) * ((breadthFt * 12) / unitIn));
}

/** The area method's first sum only: remainder of (length × breadth × 9) ÷ 8 names the yoni. Pass GAJA_IN for the Telugu ఆయం. */
export function areaYoni(lengthFt: number, breadthFt: number, unitIn = HASTA_IN) {
  return areaAyadi(lengthFt, breadthFt, unitIn).yoni;
}

/* ------------------------------------------------------------------ order of work */

export const BUILD_ORDER: { step: string; rule: string; note?: string }[] = [
  { step: "Bhoomi puja", rule: "Done at the north-east of the plot before any digging.", note: "Days and months are chosen by a priest; that is outside these lessons." },
  { step: "Water first", rule: "Sink the borewell or build the sump in the north-east (or north, east) before anything else: the site needs water anyway." },
  { step: "Compound wall", rule: "Build it before the house. South and west sides first; the north side is finished last.", note: "Guides differ on the starting corner (south-east or south-west)." },
  { step: "Digging", rule: "Start digging at the north-east and finish at the south-west, so the north-east is lowered first." },
  { step: "Foundation", rule: "Start the concrete and masonry at the south-west and finish at the north-east, so the south-west rises first.", note: "The old text starts elsewhere: in the Sanskrit, Brihat Samhita 53.112 lays the first stone at the south-east corner and goes round clockwise. The 1884 translation prints north-east. The Matsya Purana (256.11, 256.25–26) agrees with the Sanskrit: the measuring cord is first laid at the north-east, the first pillar is set at the south-east, and the rest follow clockwise." },
  { step: "Walls and slab", rule: "Raise walls in the same order: south-west first, north-east last." },
  { step: "Materials", rule: "Stack bricks, sand and steel in the south-west, south or west, never in the north-east." },
  { step: "Upper floors", rule: "If only part of the upper floor is built, build it over the south-west and leave the north and east as open terrace." },
  { step: "Griha pravesha", rule: "The house-warming is held once the house is complete, on a day chosen by a priest." },
];

/* ------------------------------------------------------------------ sizes and codes */

/** Minimum room sizes quoted by secondary summaries of the National Building Code of India. Check the current code and local rules. */
export const NBC_MIN = {
  habitableSqM: 9.5,
  habitableWidthM: 2.4,
  secondRoomSqM: 7.5,
  kitchenSqM: 5.0,
  kitchenWidthM: 1.8,
  bathSqM: 1.8,
  wcSqM: 1.1,
  bathWcSqM: 2.8,
  bathWcWidthM: 1.2,
  ceilingM: 2.75,
};

export const SQFT_PER_SQM = 10.7639;
export const SQFT_PER_SQYD = 9;
export const LITRES_PER_CUFT = 28.317;

/** Feet and inches: 10.5 → 10'6". */
export function ftIn(feet: number): string {
  const total = Math.round(feet * 12);
  const f = Math.floor(total / 12);
  const i = total - f * 12;
  return i === 0 ? `${f}'` : `${f}'${i}"`;
}

/* ------------------------------------------------------------------ sources */

export const SOURCES: { key: string; label: string; url: string }[] = [
  { key: "BS", label: "Brihat Samhita ch. 53, tr. N. C. Iyer (1884)", url: "https://www.wisdomlib.org/hinduism/book/brihat-samhita/d/doc229297.html" },
  { key: "BS-Sanskrit", label: "Brihat Samhita, the Sanskrit text of the same chapter (numbered 52 there), GRETIL", url: "https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_varAhamihira-bRhatsaMhitA.htm" },
  { key: "Manasara", label: "Manasara, English translation by P. K. Acharya (soil tests; Ayadi, chapter 9; rooms, chapter 36; doors, chapter 38)", url: "https://www.wisdomlib.org/hinduism/book/manasara-english-translation/d/doc421056.html" },
  { key: "Matsya", label: "Matsya Purana, chapters 255 and 256 in Sanskrit (doors, rooms, first stone), Sanskrit Wikisource", url: "https://sa.wikisource.org/wiki/मत्स्यपुराणम्/अध्यायः_२५६" },
  { key: "Agni", label: "Agni Purana in Sanskrit (rooms, 106.18–19), GRETIL", url: "https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_agnipurANa.htm" },
  { key: "Garuda", label: "Garuda Purana in Sanskrit (rooms, door count, 1.46), GRETIL", url: "https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_garuDapurANa.htm" },
  { key: "Narada", label: "Narada Purana in Sanskrit (1.56.540–599: ground, doors, rooms, Ayadi), GRETIL", url: "https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_nAradapurANa.htm" },
  { key: "Mayamata", label: "Mayamata in Sanskrit (doors and rooms, chapter 27; staircase, chapter 21), Sanskrit Wikisource", url: "https://sa.wikisource.org/wiki/मयमतम्/अध्याय_२६-३०" },
  { key: "Vishvakarma", label: "Verses of Vishvakarma quoted in the Vachaspatyam under “griha” (sixteen rooms, ground slope, Ayadi sums), Sanskrit Wikisource", url: "https://sa.wikisource.org/wiki/वाचस्पत्यम्/गुहाचर" },
  { key: "Telugu-uccha", label: "Oneindia Telugu: exalted and debilitated positions for doors and gates", url: "https://telugu.oneindia.com/jyotishyam/feature/vastu-tips-why-should-the-entrances-and-doors-be-placed-in-certain-places-what-are-the-high-low-p-332218.html" },
  { key: "Ayadi", label: "Boloji: Vastu and building formulae (Ayadi)", url: "https://www.boloji.com/articles/666/vastu-and-building-formulae" },
  { key: "IS2470", label: "IS 2470 Part 1 (1985): septic tank sizes", url: "https://archive.org/stream/gov.law.is.2470.1.1985/is.2470.1.1985_djvu.txt" },
];
