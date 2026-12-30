// A cut through the sample house from west (left) to east (right), looking north: the house as it grows, stage by stage.
// Drawn in FEET: x is the distance from the west face of the house; heights are feet above the ground outside,
// placed with `sectionY(level)`. Simplified: the three column lines A, B and C, both floors, the roof and the tank.
// A plain component without hooks: usable in lesson files and in widgets.

import type { ReactNode } from "react";
import { C } from "@/components/viz/colors";
import { HOUSE, LEVELS, LINE_X, STRUCT, WALL_OUT } from "@/lib/build/sample";

const r2 = (v: number) => Math.round(v * 100) / 100;
const TOP = 29;
/** The y coordinate inside the section drawing for a height in feet above the ground. */
export const sectionY = (level: number) => r2(TOP - level);

/** The stages of the drawing, in building order. `upTo` in HouseSection is an index into this list. */
export const SECTION_STAGES = [
  { key: "plot", label: "The bare plot" },
  { key: "pits", label: "Pits dug" },
  { key: "footings", label: "Concrete bed and footings" },
  { key: "plinth", label: "Columns to floor level, plinth beam" },
  { key: "fill", label: "Pits filled back, floor filled and rammed" },
  { key: "gcol", label: "Ground-floor columns" },
  { key: "gslab", label: "Beams and the first slab" },
  { key: "fcol", label: "First-floor columns" },
  { key: "roof", label: "Roof beams and slab" },
  { key: "walls", label: "Walls, sills and lintels" },
  { key: "top", label: "Parapet and water tank" },
  { key: "done", label: "Plaster, floors and paint" },
] as const;
export const SECTION_LAST = SECTION_STAGES.length - 1;

export type SectionPart = "pit" | "pcc" | "footing" | "stub" | "plinthBeam" | "fill" | "floor" | "gcol" | "gslab" | "fcol" | "roof" | "walls" | "parapet" | "tank";

export const SECTION_INK = {
  soil: "#e9dcc6",
  pit: "#fbf7f0",
  backfill: "#dccfb8",
  pcc: "#cfd4db",
  concrete: "#8b95a1",
  brick: "#c9714d",
  plaster: "#efe6d6",
  tank: "#374151",
  ghost: "#c4c4cc",
  mark: C.orange,
};

interface Shape {
  key: string;
  part: SectionPart;
  stage: number;
  x: number;
  w: number;
  lo: number;
  hi: number;
  fill: string;
  rx?: number;
}

const COLS = [LINE_X.A, LINE_X.B, LINE_X.C];
const CW = STRUCT.columnIn[0] / 12;
const PAD = STRUCT.footingFt;
const SLAB = STRUCT.slabIn / 12;
const BEAM = STRUCT.beamIn / 12;
const BED = STRUCT.pccIn / 12;
const PB = STRUCT.plinthBeamIn[1] / 12;
const LINTEL = 0.5;

function shapes(): Shape[] {
  const s: Shape[] = [];
  const ink = SECTION_INK;
  COLS.forEach((cx, i) => {
    s.push({ key: `pit${i}`, part: "pit", stage: 1, x: cx - PAD / 2, w: PAD, lo: LEVELS.pitBottom, hi: 0, fill: ink.pit });
  });
  COLS.forEach((cx, i) => {
    s.push({ key: `pcc${i}`, part: "pcc", stage: 2, x: cx - PAD / 2, w: PAD, lo: LEVELS.pitBottom, hi: LEVELS.pitBottom + BED, fill: ink.pcc });
    s.push({ key: `foot${i}`, part: "footing", stage: 2, x: cx - PAD / 2, w: PAD, lo: LEVELS.pitBottom + BED, hi: LEVELS.footingTop, fill: ink.concrete });
    s.push({ key: `stub${i}`, part: "stub", stage: 3, x: cx - CW / 2, w: CW, lo: LEVELS.footingTop, hi: LEVELS.floor - PB, fill: ink.concrete });
  });
  s.push({ key: "fill", part: "fill", stage: 4, x: WALL_OUT, w: HOUSE.w - 2 * WALL_OUT, lo: 0, hi: LEVELS.floor - BED, fill: ink.backfill });
  s.push({ key: "floor", part: "floor", stage: 4, x: WALL_OUT, w: HOUSE.w - 2 * WALL_OUT, lo: LEVELS.floor - BED, hi: LEVELS.floor, fill: ink.pcc });
  COLS.forEach((cx, i) => {
    s.push({ key: `pb${i}`, part: "plinthBeam", stage: 3, x: cx - CW / 2, w: CW, lo: LEVELS.floor - PB, hi: LEVELS.floor, fill: ink.concrete });
    s.push({ key: `gcol${i}`, part: "gcol", stage: 5, x: cx - CW / 2, w: CW, lo: LEVELS.floor, hi: LEVELS.firstFloor - BEAM, fill: ink.concrete });
    s.push({ key: `gbeam${i}`, part: "gslab", stage: 6, x: cx - CW / 2, w: CW, lo: LEVELS.firstFloor - BEAM, hi: LEVELS.firstFloor - SLAB, fill: ink.concrete });
    s.push({ key: `fcol${i}`, part: "fcol", stage: 7, x: cx - CW / 2, w: CW, lo: LEVELS.firstFloor, hi: LEVELS.roof - BEAM, fill: ink.concrete });
    s.push({ key: `rbeam${i}`, part: "roof", stage: 8, x: cx - CW / 2, w: CW, lo: LEVELS.roof - BEAM, hi: LEVELS.roof - SLAB, fill: ink.concrete });
  });
  s.push({ key: "gslab", part: "gslab", stage: 6, x: 0, w: HOUSE.w, lo: LEVELS.firstFloor - SLAB, hi: LEVELS.firstFloor, fill: ink.concrete });
  s.push({ key: "rslab", part: "roof", stage: 8, x: 0, w: HOUSE.w, lo: LEVELS.roof - SLAB, hi: LEVELS.roof, fill: ink.concrete });
  // walls: below the sill, the lintel band, above the lintel; on both outer faces and both floors
  for (const [fi, base, sill, lintel, top] of [
    [0, LEVELS.floor, LEVELS.sill, LEVELS.lintel, LEVELS.firstFloor - BEAM],
    [1, LEVELS.firstFloor, LEVELS.firstSill, LEVELS.firstLintel, LEVELS.roof - BEAM],
  ] as const) {
    for (const [si, x] of [
      [0, 0],
      [1, HOUSE.w - WALL_OUT],
    ] as const) {
      s.push({ key: `w${fi}${si}a`, part: "walls", stage: 9, x, w: WALL_OUT, lo: base, hi: sill, fill: ink.brick });
      s.push({ key: `w${fi}${si}b`, part: "walls", stage: 9, x, w: WALL_OUT, lo: lintel, hi: lintel + LINTEL, fill: ink.concrete });
      s.push({ key: `w${fi}${si}c`, part: "walls", stage: 9, x, w: WALL_OUT, lo: lintel + LINTEL, hi: top, fill: ink.brick });
    }
  }
  s.push({ key: "par0", part: "parapet", stage: 10, x: 0, w: WALL_OUT / 2, lo: LEVELS.roof, hi: LEVELS.parapetTop, fill: ink.brick });
  s.push({ key: "par1", part: "parapet", stage: 10, x: HOUSE.w - WALL_OUT / 2, w: WALL_OUT / 2, lo: LEVELS.roof, hi: LEVELS.parapetTop, fill: ink.brick });
  s.push({ key: "leg0", part: "tank", stage: 10, x: 1.6, w: 0.35, lo: LEVELS.roof, hi: LEVELS.tankBase, fill: ink.concrete });
  s.push({ key: "leg1", part: "tank", stage: 10, x: 6.05, w: 0.35, lo: LEVELS.roof, hi: LEVELS.tankBase, fill: ink.concrete });
  s.push({ key: "deck", part: "tank", stage: 10, x: 1.3, w: 5.4, lo: LEVELS.tankBase, hi: LEVELS.tankBase + 0.3, fill: ink.concrete });
  s.push({ key: "tank", part: "tank", stage: 10, x: 1.8, w: 4.4, lo: LEVELS.tankBase + 0.3, hi: LEVELS.tankBase + 3.7, fill: ink.tank, rx: 0.5 });
  return s;
}

const SHAPES = shapes();

const LABELS: { level: number; text: string; stage: number }[] = [
  { level: LEVELS.roof, text: "Roof 22′6″", stage: 8 },
  { level: LEVELS.firstFloor, text: "First floor 12′", stage: 6 },
  { level: LEVELS.floor, text: "Floor 1′6″", stage: 3 },
  { level: 0, text: "Ground 0", stage: 0 },
  { level: LEVELS.pitBottom, text: "Pit bottom −5′", stage: 1 },
];

export interface HouseSectionProps {
  /** Width in pixels; the height follows. */
  width?: number;
  /** Draw the house built up to this stage: an index into SECTION_STAGES (0 to SECTION_LAST). Default: finished. */
  upTo?: number;
  /** Parts to draw in the accent colour. */
  highlight?: SectionPart[];
  /** Show the parts that are still to come as faint outlines. */
  ghost?: boolean;
  /** Level names on the right. Default true. */
  labels?: boolean;
  /** Extra marks, in feet: x from the west face, y from `sectionY(level)`. */
  children?: ReactNode;
  ariaLabel?: string;
}

export function HouseSection({ width = 340, upTo = SECTION_LAST, highlight = [], ghost = false, labels = true, children, ariaLabel }: HouseSectionProps) {
  const ink = SECTION_INK;
  const vbW = labels ? 40.5 : 29;
  const vbH = 36;
  const height = Math.round((width * vbH) / vbW);
  const done = upTo >= SECTION_LAST;
  const stage = SECTION_STAGES[Math.max(0, Math.min(SECTION_LAST, upTo))];
  return (
    <svg
      viewBox={`-3 0 ${vbW} ${vbH}`}
      width={width}
      height={height}
      role="img"
      aria-label={ariaLabel ?? `Cut through the sample house from west to east. Stage: ${stage.label}.`}
      className="mx-auto block h-auto max-w-full select-none"
    >
      <rect x={-3} y={sectionY(0)} width={29} height={7} fill={ink.soil} />
      {SHAPES.map((s) => {
        const on = s.stage <= upTo;
        if (!on && !ghost) return null;
        const hot = highlight.includes(s.part);
        let fill = s.fill;
        if (s.part === "pit" && upTo >= 4) fill = ink.backfill;
        if (s.part === "walls" && done && s.fill === ink.brick) fill = ink.plaster;
        if (s.part === "parapet" && done) fill = ink.plaster;
        if (hot && on) fill = ink.mark;
        const common = { x: r2(s.x), y: sectionY(s.hi), width: r2(s.w), height: r2(s.hi - s.lo), rx: s.rx };
        if (!on) return <rect key={s.key} {...common} fill="none" stroke={ink.ghost} strokeWidth={0.08} strokeDasharray="0.4 0.3" />;
        const edge = s.part === "pit" ? (hot ? ink.mark : "#b9a888") : done && (s.part === "walls" || s.part === "parapet") ? "#b8ab93" : "none";
        return <rect key={s.key} {...common} fill={fill} stroke={edge} strokeWidth={edge === "none" ? 0 : 0.08} />;
      })}
      {/* window panes once the house is finished */}
      {done &&
        [LEVELS.sill, LEVELS.firstSill].flatMap((sill, fi) =>
          [0.25, HOUSE.w - WALL_OUT + 0.25].map((x, si) => <rect key={`pane${fi}${si}`} x={r2(x)} y={sectionY(sill + 4)} width={0.25} height={4} fill="#9fd0f5" />),
        )}
      {/* the ground line */}
      <line x1={-3} y1={sectionY(0)} x2={26} y2={sectionY(0)} stroke="#8a7a5c" strokeWidth={0.14} />
      <text x={-2.6} y={r2(sectionY(0) + 6.4)} fontSize={1.05} fill="#8a7a5c">
        West
      </text>
      <text x={25.6} y={r2(sectionY(0) + 6.4)} fontSize={1.05} fill="#8a7a5c" textAnchor="end">
        East
      </text>
      {labels && (
        <g fontSize={1.15} fill={C.text}>
          {LABELS.filter((l) => l.stage <= upTo || ghost).map((l) => (
            <g key={l.text}>
              <line x1={26.4} y1={sectionY(l.level)} x2={27.6} y2={sectionY(l.level)} stroke={C.muted} strokeWidth={0.1} />
              <text x={28} y={r2(sectionY(l.level) + 0.4)}>
                {l.text}
              </text>
            </g>
          ))}
          {upTo >= 9 && (
            <g fontSize={0.95} fill={C.muted}>
              <text x={23.4} y={r2(sectionY(LEVELS.lintel) + 0.2)}>Lintel</text>
              <text x={23.4} y={r2(sectionY(LEVELS.sill) + 0.6)}>Sill</text>
            </g>
          )}
        </g>
      )}
      {children}
    </svg>
  );
}
