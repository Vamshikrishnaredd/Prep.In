// Top view of the sample house of the house-construction lessons. Drawn in FEET: inside this SVG one unit is one foot,
// the origin is the north-west outer corner of the house, x runs east and y runs south. North is up.
// A plain component without hooks: usable in lesson files and in widgets. Pass extra marks as children, in feet.

import type { ReactNode } from "react";
import { C } from "@/components/viz/colors";
import { BEAMS, BRAHMA, COLUMNS, DOORS, HOUSE, INNER_WALLS, LINE_X, LINE_Y, PLOT, ROOMS, SITE, STRUCT, WALL_IN, WALL_OUT, type SampleColumn } from "@/lib/build/sample";

const r2 = (v: number) => Math.round(v * 100) / 100;

const SHORT: Record<string, string> = {
  nw: "Bed 2",
  tc: "Toilet",
  ta: "Toilet",
  lobby: "Lobby",
  master: "Master bed",
  living: "Living",
  dining: "Dining",
  store: "Store",
  kitchen: "Kitchen",
  pooja: "Pooja",
};

export const PLAN_INK = {
  wall: "#3f3f46",
  floor: "#ffffff",
  soil: "#f3ece0",
  road: "#e4e4e7",
  column: "#18181b",
  footing: "#9aa3ad",
  beam: C.violet,
  brahma: "#fde9b0",
  line: "#2370cd",
  site: "#0e7490",
};

export interface HousePlanProps {
  /** Width in pixels; the height follows from the shape. */
  width?: number;
  /** Draw the whole plot with the road on the north, not only the house. */
  plot?: boolean;
  /** Room names. Default true. */
  rooms?: boolean;
  /** Inner walls and door gaps. Default true. */
  walls?: boolean;
  /** The twelve columns (or `columnSet`). */
  columns?: boolean;
  /** Another set of columns to draw in place of the sample's twelve. */
  columnSet?: SampleColumn[];
  /** Footing pads under the columns. */
  footings?: boolean;
  /** Beams of one floor. */
  beams?: boolean;
  /** Shade Brahma's place, the middle ninth. */
  brahma?: boolean;
  /** The 9 × 9 grid of squares. */
  mandala?: boolean;
  /** Column middle lines with their letters and numbers. */
  lines?: boolean;
  /** With `plot`: gate, sump, borewell, septic tank, staircase, car. Pass keys to draw only some. */
  site?: boolean | string[];
  /** A colour for some columns, by id ("B2"). */
  mark?: Record<string, string>;
  /** Makes the columns clickable. */
  onColumn?: (id: string) => void;
  /** Extra marks, in feet, in house coordinates. Drawn above everything else. */
  children?: ReactNode;
  ariaLabel?: string;
}

export function HousePlan({
  width = 340,
  plot = false,
  rooms = true,
  walls = true,
  columns = false,
  columnSet,
  footings = false,
  beams = false,
  brahma = false,
  mandala = false,
  lines = false,
  site = false,
  mark,
  onColumn,
  children,
  ariaLabel = "Plan of the sample house, north at the top",
}: HousePlanProps) {
  const cols = columnSet ?? COLUMNS;
  const m = lines ? 3.4 : footings ? 2.6 : 1.6;
  const vb = plot ? { x: -HOUSE.x - 1.2, y: -HOUSE.y - 4.2, w: PLOT.w + 2.4, h: PLOT.d + 5.6 } : { x: -m, y: -m, w: HOUSE.w + 2 * m, h: HOUSE.d + 2 * m };
  const height = Math.round((width * vb.h) / vb.w);
  const half = STRUCT.footingFt / 2;
  const siteKeys = Array.isArray(site) ? site : site ? SITE.map((s) => s.key) : [];
  const cw = STRUCT.columnIn[0] / 12;
  const cd = STRUCT.columnIn[1] / 12;

  return (
    <svg viewBox={`${r2(vb.x)} ${r2(vb.y)} ${r2(vb.w)} ${r2(vb.h)}`} width={width} height={height} role="img" aria-label={ariaLabel} className="mx-auto block h-auto max-w-full select-none">
      {plot && (
        <g>
          <rect x={-HOUSE.x - 1.2} y={-HOUSE.y - 4.2} width={PLOT.w + 2.4} height={3.4} fill={PLAN_INK.road} />
          <text x={r2(-HOUSE.x + PLOT.w / 2)} y={r2(-HOUSE.y - 2.1)} textAnchor="middle" fontSize={1.5} fill={C.muted}>
            Road (north)
          </text>
          <rect x={-HOUSE.x} y={-HOUSE.y} width={PLOT.w} height={PLOT.d} fill={PLAN_INK.soil} stroke={C.muted} strokeWidth={0.25} />
        </g>
      )}

      <rect x={0} y={0} width={HOUSE.w} height={HOUSE.d} fill={PLAN_INK.floor} />

      {brahma && <rect x={r2(BRAHMA.x)} y={r2(BRAHMA.y)} width={r2(BRAHMA.w)} height={r2(BRAHMA.d)} fill={PLAN_INK.brahma} stroke="#d9a400" strokeWidth={0.12} />}

      {mandala && (
        <g stroke={C.faint} strokeWidth={0.06}>
          {Array.from({ length: 8 }, (_, i) => (
            <line key={`v${i}`} x1={r2(((i + 1) * HOUSE.w) / 9)} y1={0} x2={r2(((i + 1) * HOUSE.w) / 9)} y2={HOUSE.d} />
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={r2(((i + 1) * HOUSE.d) / 9)} x2={HOUSE.w} y2={r2(((i + 1) * HOUSE.d) / 9)} />
          ))}
        </g>
      )}

      {footings && (
        <g fill={PLAN_INK.footing} fillOpacity={0.28} stroke={PLAN_INK.footing} strokeWidth={0.12} strokeDasharray="0.5 0.35">
          {cols.map((c) => (
            <rect key={c.id} x={r2(c.x - half)} y={r2(c.y - half)} width={STRUCT.footingFt} height={STRUCT.footingFt} />
          ))}
        </g>
      )}

      {rooms && (
        <g fontSize={plot ? 1.25 : 1} fill={C.muted} textAnchor="middle">
          {ROOMS.map((r) => (
            <text key={r.id} x={r2(r.x + r.w / 2)} y={r2(r.y + r.d / 2 + (r.id === "living" ? 1.6 : 0.35))} fontSize={r.id === "lobby" ? (plot ? 1 : 0.85) : undefined}>
              {SHORT[r.id] ?? r.name}
            </text>
          ))}
        </g>
      )}

      {/* outer walls: a 9 in band inside the outer face */}
      <rect x={WALL_OUT / 2} y={WALL_OUT / 2} width={HOUSE.w - WALL_OUT} height={HOUSE.d - WALL_OUT} fill="none" stroke={PLAN_INK.wall} strokeWidth={WALL_OUT} />
      {walls && (
        <g stroke={PLAN_INK.wall} strokeWidth={WALL_IN} strokeLinecap="butt">
          {INNER_WALLS.map((w, i) => (
            <line key={i} x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} />
          ))}
        </g>
      )}
      {walls && (
        <g strokeLinecap="butt">
          {DOORS.map((d) => {
            const outer = d.at === 0;
            const at = outer ? WALL_OUT / 2 : d.at;
            const sw = (outer ? WALL_OUT : WALL_IN) + 0.08;
            const stroke = d.kind === "main" ? C.orange : PLAN_INK.floor;
            return d.vertical ? <line key={d.id} x1={at} y1={d.from} x2={at} y2={d.to} stroke={stroke} strokeWidth={sw} /> : <line key={d.id} x1={d.from} y1={at} x2={d.to} y2={at} stroke={stroke} strokeWidth={sw} />;
          })}
        </g>
      )}

      {beams && (
        <g stroke={PLAN_INK.beam} strokeWidth={0.75} strokeOpacity={0.45} strokeLinecap="butt">
          {BEAMS.map((b) => (
            <line key={b.id} x1={r2(b.x1)} y1={r2(b.y1)} x2={r2(b.x2)} y2={r2(b.y2)} strokeDasharray={b.secondary ? "1 0.5" : undefined} />
          ))}
        </g>
      )}

      {lines && (
        <g>
          <g stroke={PLAN_INK.line} strokeWidth={0.07} strokeDasharray="0.9 0.3 0.2 0.3">
            {(Object.keys(LINE_X) as (keyof typeof LINE_X)[]).map((k) => (
              <line key={k} x1={LINE_X[k]} y1={-1.5} x2={LINE_X[k]} y2={HOUSE.d + 0.8} />
            ))}
            {(["1", "2", "3", "4"] as const).map((k) => (
              <line key={k} x1={-1.5} y1={LINE_Y[k]} x2={k === "2" || k === "3" ? LINE_X.B + 1 : HOUSE.w + 0.8} y2={LINE_Y[k]} />
            ))}
            {(["2e", "3e"] as const).map((k) => (
              <line key={k} x1={LINE_X.B - 1} y1={LINE_Y[k]} x2={HOUSE.w + 1.5} y2={LINE_Y[k]} />
            ))}
          </g>
          <g fontSize={1.1} fontWeight={700} textAnchor="middle" fill={PLAN_INK.line}>
            {(Object.keys(LINE_X) as (keyof typeof LINE_X)[]).map((k) => (
              <g key={k}>
                <circle cx={LINE_X[k]} cy={-2.3} r={0.85} fill="#ffffff" stroke={PLAN_INK.line} strokeWidth={0.1} />
                <text x={LINE_X[k]} y={-1.9}>
                  {k}
                </text>
              </g>
            ))}
            {(["1", "2", "3", "4"] as const).map((k) => (
              <g key={k}>
                <circle cx={-2.3} cy={LINE_Y[k]} r={0.85} fill="#ffffff" stroke={PLAN_INK.line} strokeWidth={0.1} />
                <text x={-2.3} y={r2(LINE_Y[k] + 0.4)}>
                  {k}
                </text>
              </g>
            ))}
            {(["2e", "3e"] as const).map((k) => (
              <g key={k}>
                <circle cx={HOUSE.w + 2.3} cy={LINE_Y[k]} r={0.85} fill="#ffffff" stroke={PLAN_INK.line} strokeWidth={0.1} />
                <text x={HOUSE.w + 2.3} y={r2(LINE_Y[k] + 0.4)}>
                  {k === "2e" ? "2′" : "3′"}
                </text>
              </g>
            ))}
          </g>
        </g>
      )}

      {(columns || columnSet) && (
        <g>
          {cols.map((c) => (
            <g key={c.id} onClick={onColumn ? () => onColumn(c.id) : undefined} className={onColumn ? "cursor-pointer" : undefined}>
              {onColumn && <rect x={r2(c.x - 1.4)} y={r2(c.y - 1.4)} width={2.8} height={2.8} fill="transparent" />}
              <rect x={r2(c.x - cw / 2 - 0.12)} y={r2(c.y - cd / 2 - 0.12)} width={r2(cw + 0.24)} height={r2(cd + 0.24)} fill={mark?.[c.id] ?? PLAN_INK.column} stroke="#ffffff" strokeWidth={0.1} />
            </g>
          ))}
        </g>
      )}

      {plot && siteKeys.length > 0 && (
        <g>
          {SITE.filter((s) => siteKeys.includes(s.key)).map((s) => {
            const x = s.x - HOUSE.x;
            const y = s.y - HOUSE.y;
            const below = s.key === "gate";
            // Small things carry their name outside the box: the borewell below it, the tulsi above it.
            const ty = below ? y + 1.9 : s.key === "borewell" ? y + s.d + 1.25 : s.key === "tulsi" ? y - 0.45 : y + s.d / 2 + 0.4;
            return (
              <g key={s.key}>
                <rect x={r2(x)} y={r2(y)} width={s.w} height={s.d} fill={PLAN_INK.site} fillOpacity={s.key === "parking" || s.key === "stair" ? 0.1 : 0.3} stroke={PLAN_INK.site} strokeWidth={0.14} />
                <text x={r2(x + s.w / 2)} y={r2(ty)} textAnchor="middle" fontSize={1.1} fill={PLAN_INK.site}>
                  {s.key === "borewell" ? "Bore" : s.key === "septic" ? "Septic" : s.name}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {children}

      {/* north arrow */}
      <g transform={`translate(${r2(vb.x + vb.w - (plot ? 2.4 : 1.3))} ${r2(vb.y + (plot ? 1.75 : 1.9))})`}>
        <path d="M0 -1.1 L0.5 0.3 L0 0 L-0.5 0.3 Z" fill={C.ink} />
        <text x={0} y={1.45} textAnchor="middle" fontSize={1.05} fontWeight={700} fill={C.ink}>
          N
        </text>
      </g>
    </svg>
  );
}

/** A small key for the plan: pass the layers you switched on. */
export function PlanKey({ items }: { items: ("column" | "footing" | "beam" | "brahma" | "line" | "door")[] }) {
  const all: Record<string, { label: string; color: string; dash?: boolean }> = {
    column: { label: "Column", color: PLAN_INK.column },
    footing: { label: "Footing pad", color: PLAN_INK.footing, dash: true },
    beam: { label: "Beam", color: PLAN_INK.beam },
    brahma: { label: "Brahma's place", color: "#e2ad00" },
    line: { label: "Column middle line", color: PLAN_INK.line, dash: true },
    door: { label: "Main door", color: C.orange },
  };
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-zinc-600">
      {items.map((k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={all[k].dash ? { border: `2px dashed ${all[k].color}` } : { backgroundColor: all[k].color }} />
          {all[k].label}
        </span>
      ))}
    </div>
  );
}
