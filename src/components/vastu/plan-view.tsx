"use client";

// The drawing of one floor of a plan: the plot, the house, its rooms, doors, windows and furniture, and what stands
// outside. North is up. Lengths come in feet and are turned into pixels here.

import type { ReactNode } from "react";
import { useT, type T } from "@/components/i18n/lang";
import { textLength } from "@/lib/i18n";
import { inset, shared } from "@/lib/vastu/floor";
import { KIND, centreRect } from "@/lib/vastu/geom";
import { planText } from "@/lib/vastu/plan-text";
import { FIT_COLOR, FIT_LABEL, ROOM_RULE, SITE_RULE, ZONE_GRID, ftIn, type Fit } from "@/lib/vastu/rules";
import { EXT, HALF } from "@/lib/vastu/templates";
import type { Door, Fixture, Floor, Plan, Rect, Room, RoomType, Side, SiteItem, WindowOpening } from "@/lib/vastu/types";

const WALL = "#3f3f46";
const LINE = "#a1a1aa";
const INK = "#27272a";
const MUTED = "#71717a";
const GROUND = "#f3f6ec";
const ROAD = "#e4e4e7";
const WATER = "#1d4ed8";
const STAIR = "#6d28d9";
const SELECT = "#4f46e5";
const DOOR = "#b45309";

const FLOOR_COLOR: Record<RoomType, string> = {
  living: "#fffbeb",
  lounge: "#fffbeb",
  dining: "#fffbeb",
  foyer: "#fffbeb",
  passage: "#fffbeb",
  kitchen: "#ffedd5",
  master: "#e0f2fe",
  bed: "#e0f2fe",
  toilet: "#e2e8f0",
  pooja: "#fef3c7",
  stair: "#ede9fe",
  store: "#f1f5f9",
  utility: "#f1f5f9",
  wash: "#f1f5f9",
  dress: "#f1f5f9",
  study: "#dcfce7",
  terrace: "#f5f5f4",
  parking: "#f4f4f5",
};

const OPPOSITE: Record<Side, Side> = { N: "S", S: "N", E: "W", W: "E" };

/** How well a room's zone suits it, from the rule table. Passages, foyers and terraces have no rule. */
export function roomFit(room: Room): Fit | null {
  // A car bay inside the house is judged by the parking rule.
  if (room.type === "parking") return SITE_RULE.parking.fit[room.zone];
  const kind = KIND[room.type];
  return kind ? ROOM_RULE[kind].fit[room.zone] : null;
}

/** What is drawn outside the rooms on a floor: everything on the ground for the lowest floor, else only that floor's own parts. */
export function outsideOf(plan: Plan, floor: Floor): SiteItem[] {
  return floor.level === 0 ? [...plan.site, ...floor.items] : floor.items;
}

/** A colour mixed with white: t = 0 keeps it, t = 1 gives white. */
function tint(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => Math.round(((n >> shift) & 255) * (1 - t) + 255 * t);
  return `#${[16, 8, 0].map((sft) => ch(sft).toString(16).padStart(2, "0")).join("")}`;
}

interface View {
  /** Pixels in a foot. */
  s: number;
  ox: number;
  oy: number;
}

const p = (n: number) => Math.round(n * 100) / 100;
const X = (v: View, x: number) => p(v.ox + x * v.s);
const Y = (v: View, y: number) => p(v.oy + y * v.s);
const box = (v: View, r: Rect) => ({ x: X(v, r.x), y: Y(v, r.y), width: p(r.w * v.s), height: p(r.h * v.s) });

/** The part of a pixel box that lies against one of its sides. */
function strip(b: { x: number; y: number; width: number; height: number }, side: Side, frac: number) {
  if (side === "N") return { x: b.x, y: b.y, width: b.width, height: p(b.height * frac) };
  if (side === "S") return { x: b.x, y: p(b.y + b.height * (1 - frac)), width: b.width, height: p(b.height * frac) };
  if (side === "W") return { x: b.x, y: b.y, width: p(b.width * frac), height: b.height };
  return { x: p(b.x + b.width * (1 - frac)), y: b.y, width: p(b.width * frac), height: b.height };
}

/** Where a wall lies across its thickness: 9 in inside the outer line of the house, or 4.5 in about an inner line. */
function wallBand(at: number, vertical: boolean, house: Rect): [number, number] {
  const lo = vertical ? house.x : house.y;
  const hi = vertical ? house.x + house.w : house.y + house.h;
  if (Math.abs(at - lo) < 1e-3) return [at, at + EXT];
  if (Math.abs(at - hi) < 1e-3) return [at - EXT, at];
  return [at - HALF, at + HALF];
}

/** A closed room with the half wall around it on every side that is not an outer wall. */
function ring(r: Rect, house: Rect): Rect {
  const l = Math.abs(r.x - house.x) < 1e-3 ? 0 : HALF;
  const t = Math.abs(r.y - house.y) < 1e-3 ? 0 : HALF;
  const rr = Math.abs(r.x + r.w - house.x - house.w) < 1e-3 ? 0 : HALF;
  const bb = Math.abs(r.y + r.h - house.y - house.h) < 1e-3 ? 0 : HALF;
  return { x: r.x - l, y: r.y - t, w: r.w + l + rr, h: r.h + t + bb };
}

/* ------------------------------------------------------------------ text */

const TELUGU = /[\u0C00-\u0C7F]/;
const textWidth = (text: string, font: number) => textLength(text) * font * 0.55;
/** Telugu letters carry signs above and below them, so they are written a little larger and with more room between lines. */
const sizeFor = (text: string, font: number) => (TELUGU.test(text) ? font + 1.5 : font);
const lineFor = (text: string) => (TELUGU.test(text) ? 1.45 : 1.25);

const SHORT: Record<string, string> = {
  "Master bedroom": "Master bed",
  "Bedroom (ground floor)": "Bedroom",
  "Common toilet": "Toilet",
  "Attached toilet": "Toilet",
  "Entrance foyer": "Foyer",
  "Wash and utility": "Utility",
  "Utility and store": "Utility",
  "Family lounge": "Lounge",
  "Living room": "Living",
  "Living and dining hall": "Living, dining",
  Staircase: "Stairs",
  "Open terrace": "Terrace",
  Dressing: "Dress",
};
const shortName = (name: string) => SHORT[name] ?? name.replace("Bedroom", "Bed");

/** A name of two or more words cut into two lines near its middle. */
function twoLines(name: string): string[] | null {
  const words = name.split(" ");
  if (words.length < 2) return null;
  let best = 1;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ").length;
    const b = words.slice(0, best).join(" ").length;
    if (Math.abs(a - name.length / 2) < Math.abs(b - name.length / 2)) best = i;
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

interface Label {
  lines: string[];
  /** The last line is the size of the room, drawn smaller. */
  sized: boolean;
  font: number;
  rotate: boolean;
}

/** The largest way of writing a room's name (or its short name), and its size if there is room, inside w × h pixels. */
function fitLabel(name: string, short: string, size: string, w: number, h: number): Label | null {
  const names: string[][] = [[name]];
  const cut = twoLines(name);
  if (cut) names.push(cut);
  if (short !== name) names.push([short]);
  const fits = (lines: string[], sized: boolean, font: number, bw: number, bh: number) => {
    const widest = Math.max(...lines.map((t, i) => textWidth(t, sized && i === lines.length - 1 ? font - 1.5 : font)));
    return widest <= bw - 5 && lines.length * font * lineFor(name) <= bh - 3;
  };
  for (let font = 12; font >= 8; font -= 0.5) for (const n of names) if (fits([...n, size], true, font, w, h)) return { lines: [...n, size], sized: true, font, rotate: false };
  for (let font = 11; font >= 7; font -= 0.5) for (const n of names) if (fits(n, false, font, w, h)) return { lines: n, sized: false, font, rotate: false };
  for (let font = 10; font >= 7; font -= 0.5) if (fits([short], false, font, h, w)) return { lines: [short], sized: false, font, rotate: true };
  return null;
}

/** The clear part of a room where its name goes: beside or below a corner that is walled off as another room. */
function labelArea(room: Room, house: Rect): Rect {
  const c = inset(room, house);
  const n = room.notch;
  if (!n) return c;
  const top = n.y <= room.y + 1e-3;
  const right = n.x + n.w >= room.x + room.w - 1e-3;
  const rest: Rect = top ? { x: c.x, y: n.y + n.h, w: c.w, h: c.y + c.h - n.y - n.h } : { x: c.x, y: c.y, w: c.w, h: n.y - c.y };
  const beside: Rect = right ? { x: c.x, y: c.y, w: n.x - c.x, h: c.h } : { x: n.x + n.w, y: c.y, w: c.x + c.w - n.x - n.w, h: c.h };
  return rest.w * rest.h >= beside.w * beside.h ? rest : beside;
}

/** What stands on a room's floor: its furniture, a walled-off corner, and the swing of the doors that open into it. */
function takenIn(room: Room, floor: Floor): Rect[] {
  const out: Rect[] = floor.fixtures.filter((f) => f.room === room.id);
  if (room.notch) out.push(room.notch);
  for (const d of floor.doors) {
    if (d.into !== room.id || d.kind === "opening") continue;
    const leaf = d.to - d.from;
    const inside = (d.vertical ? room.x + room.w / 2 : room.y + room.h / 2) > d.at;
    const lo = inside ? d.at : d.at - leaf - 0.5;
    out.push(d.vertical ? { x: lo, y: d.from, w: leaf + 0.5, h: leaf } : { x: d.from, y: lo, w: leaf, h: leaf + 0.5 });
  }
  return out;
}

/** The best empty rectangle of `area` for a name: wide enough for a line of text, a few lines tall, near the middle. */
function freeArea(area: Rect, taken: Rect[]): Rect | null {
  const cell = 0.5;
  const cols = Math.floor(area.w / cell);
  const rows = Math.floor(area.h / cell);
  if (cols < 1 || rows < 1) return null;
  const run = new Array<number>(cols).fill(0);
  let best: Rect | null = null;
  let bestScore = 0;
  for (let r = 0; r < rows; r++) {
    const y = area.y + r * cell;
    for (let c = 0; c < cols; c++) {
      const x = area.x + c * cell;
      const free = !taken.some((t) => x < t.x + t.w && t.x < x + cell && y < t.y + t.h && t.y < y + cell);
      run[c] = free ? run[c] + 1 : 0;
    }
    for (let c = 0; c < cols; c++) {
      let h = run[c];
      for (let k = c; k < cols && run[k] > 0; k++) {
        h = Math.min(h, run[k]);
        const w = (k - c + 1) * cell;
        const tall = h * cell;
        const rect: Rect = { x: area.x + c * cell, y: y + cell - tall, w, h: tall };
        const off = Math.abs(rect.x + w / 2 - area.x - area.w / 2) + Math.abs(rect.y + tall / 2 - area.y - area.h / 2);
        const score = Math.min(w, 9) * Math.min(tall, 3.5) + 0.01 * Math.min(w * tall, 80) - 0.002 * off;
        if (score > bestScore) {
          bestScore = score;
          best = rect;
        }
      }
    }
  }
  return best;
}

function tag(
  key: string,
  text: string,
  x: number,
  y: number,
  o: { size?: number; fill?: string; anchor?: "start" | "middle" | "end"; rotate?: boolean; weight?: number } = {},
): ReactNode {
  const { size = 9, fill = INK, anchor = "middle", rotate = false, weight = 500 } = o;
  return (
    <text
      key={key}
      x={p(x)}
      y={p(y)}
      fontSize={sizeFor(text, size)}
      fontWeight={weight}
      fill={fill}
      textAnchor={anchor}
      dominantBaseline="central"
      stroke="#ffffff"
      strokeWidth={2.5}
      paintOrder="stroke"
      strokeLinejoin="round"
      transform={rotate ? `rotate(-90 ${p(x)} ${p(y)})` : undefined}
      style={{ pointerEvents: "none" }}
    >
      {text}
    </text>
  );
}

/* ------------------------------------------------------------------ stairs */

/** One flight: its treads, and an arrow that points the way up. `up` is the word at its foot, or null for none. */
function flight(key: string, r: Rect, climbs: Side, v: View, up: string | null): ReactNode {
  const b = box(v, r);
  const vertical = climbs === "N" || climbs === "S";
  const n = Math.max(1, Math.round((vertical ? r.h : r.w) / (10 / 12)));
  const treads: ReactNode[] = [];
  for (let i = 1; i < n; i++) {
    treads.push(
      vertical ? (
        <line key={i} x1={b.x} x2={p(b.x + b.width)} y1={p(b.y + (i * b.height) / n)} y2={p(b.y + (i * b.height) / n)} />
      ) : (
        <line key={i} y1={b.y} y2={p(b.y + b.height)} x1={p(b.x + (i * b.width) / n)} x2={p(b.x + (i * b.width) / n)} />
      ),
    );
  }
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const from: [number, number] = climbs === "S" ? [cx, b.y + b.height * 0.1] : climbs === "N" ? [cx, b.y + b.height * 0.9] : climbs === "E" ? [b.x + b.width * 0.1, cy] : [b.x + b.width * 0.9, cy];
  const to: [number, number] = climbs === "S" ? [cx, b.y + b.height * 0.9] : climbs === "N" ? [cx, b.y + b.height * 0.1] : climbs === "E" ? [b.x + b.width * 0.9, cy] : [b.x + b.width * 0.1, cy];
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const ux = (to[0] - from[0]) / len;
  const uy = (to[1] - from[1]) / len;
  const head = Math.min(5, len / 3);
  const a: [number, number] = [to[0] - ux * head - uy * head * 0.7, to[1] - uy * head + ux * head * 0.7];
  const c: [number, number] = [to[0] - ux * head + uy * head * 0.7, to[1] - uy * head - ux * head * 0.7];
  return (
    <g key={key}>
      <rect {...b} fill="#ede9fe" stroke={STAIR} strokeWidth={0.8} />
      <g stroke={STAIR} strokeWidth={0.5} opacity={0.55}>
        {treads}
      </g>
      <path d={`M ${p(from[0])} ${p(from[1])} L ${p(to[0])} ${p(to[1])} M ${p(a[0])} ${p(a[1])} L ${p(to[0])} ${p(to[1])} L ${p(c[0])} ${p(c[1])}`} fill="none" stroke={STAIR} strokeWidth={1.3} strokeLinecap="round" />
      {up && tag("up", up, from[0], from[1], { size: 7.5, fill: STAIR, weight: 700 })}
    </g>
  );
}

/* ------------------------------------------------------------------ furniture */

function fixtureMarks(f: Fixture, i: number, v: View, up: string): ReactNode {
  const b = box(v, f);
  const key = `fx-${i}`;
  const small = Math.min(b.width, b.height);
  switch (f.type) {
    case "steps":
      return flight(key, f, f.climbs ?? "S", v, f.label === "Up" ? up : null);
    case "landing":
      return <rect key={key} {...b} fill="#f5f3ff" stroke={STAIR} strokeWidth={0.8} />;
    case "bed": {
      const head = f.faces ?? "S";
      const pillow = strip(b, head, 0.2);
      const fold = strip(b, head, 0.4);
      const foldLine =
        head === "N" || head === "S" ? (
          <line x1={b.x} x2={p(b.x + b.width)} y1={head === "N" ? p(fold.y + fold.height) : fold.y} y2={head === "N" ? p(fold.y + fold.height) : fold.y} stroke={LINE} strokeWidth={0.8} />
        ) : (
          <line y1={b.y} y2={p(b.y + b.height)} x1={head === "W" ? p(fold.x + fold.width) : fold.x} x2={head === "W" ? p(fold.x + fold.width) : fold.x} stroke={LINE} strokeWidth={0.8} />
        );
      return (
        <g key={key}>
          <rect {...b} rx={2} fill="#ffffff" stroke={LINE} strokeWidth={1} />
          <rect x={p(pillow.x + 2)} y={p(pillow.y + 2)} width={p(Math.max(1, pillow.width - 4))} height={p(Math.max(1, pillow.height - 4))} rx={2} fill="#e4e4e7" />
          {foldLine}
        </g>
      );
    }
    case "wardrobe":
      return (
        <g key={key}>
          <rect {...b} fill="#e7e5e4" stroke={LINE} strokeWidth={1} />
          <line x1={b.x} y1={b.y} x2={p(b.x + b.width)} y2={p(b.y + b.height)} stroke={LINE} strokeWidth={0.7} />
        </g>
      );
    case "counter":
      return <rect key={key} {...b} fill="#e7e5e4" stroke={LINE} strokeWidth={1} />;
    case "stove": {
      const tall = b.height >= b.width;
      const r = p(small * 0.24);
      return (
        <g key={key}>
          <rect {...b} fill="#fff7ed" stroke="#c2410c" strokeWidth={1} />
          <circle cx={p(tall ? b.x + b.width / 2 : b.x + b.width * 0.3)} cy={p(tall ? b.y + b.height * 0.3 : b.y + b.height / 2)} r={r} fill="none" stroke="#c2410c" strokeWidth={1} />
          <circle cx={p(tall ? b.x + b.width / 2 : b.x + b.width * 0.7)} cy={p(tall ? b.y + b.height * 0.7 : b.y + b.height / 2)} r={r} fill="none" stroke="#c2410c" strokeWidth={1} />
        </g>
      );
    }
    case "sink":
      return (
        <g key={key}>
          <rect {...b} fill="#f0f9ff" stroke="#0369a1" strokeWidth={0.9} />
          <rect x={p(b.x + b.width * 0.2)} y={p(b.y + b.height * 0.2)} width={p(b.width * 0.6)} height={p(b.height * 0.6)} rx={2} fill="none" stroke="#0369a1" strokeWidth={0.8} />
        </g>
      );
    case "fridge":
      return (
        <g key={key}>
          <rect {...b} fill="#f4f4f5" stroke={MUTED} strokeWidth={1} />
          <line x1={b.x} x2={p(b.x + b.width)} y1={p(b.y + b.height * 0.35)} y2={p(b.y + b.height * 0.35)} stroke={MUTED} strokeWidth={0.7} />
        </g>
      );
    case "wc": {
      const faces = f.faces ?? "N";
      const tank = strip(b, OPPOSITE[faces], 0.28);
      const bowl = strip(b, faces, 0.72);
      return (
        <g key={key}>
          <rect {...tank} fill="#ffffff" stroke={MUTED} strokeWidth={0.9} />
          <ellipse cx={p(bowl.x + bowl.width / 2)} cy={p(bowl.y + bowl.height / 2)} rx={p(bowl.width * 0.42)} ry={p(bowl.height * 0.44)} fill="#ffffff" stroke={MUTED} strokeWidth={0.9} />
        </g>
      );
    }
    case "basin":
      return (
        <g key={key}>
          <rect {...b} fill="#ffffff" stroke={LINE} strokeWidth={0.9} />
          <ellipse cx={p(b.x + b.width / 2)} cy={p(b.y + b.height / 2)} rx={p(b.width * 0.3)} ry={p(b.height * 0.3)} fill="none" stroke="#0369a1" strokeWidth={0.8} />
        </g>
      );
    case "shower":
      return (
        <g key={key}>
          <rect {...b} fill="#f0f9ff" stroke="#0369a1" strokeWidth={0.8} strokeDasharray="3 2" />
          <circle cx={p(b.x + b.width / 2)} cy={p(b.y + b.height / 2)} r={p(Math.min(3, small * 0.16))} fill="#0369a1" />
        </g>
      );
    case "altar":
      return (
        <g key={key}>
          <rect {...b} fill="#fde68a" stroke={DOOR} strokeWidth={1} />
          <circle cx={p(b.x + b.width / 2)} cy={p(b.y + b.height / 2)} r={p(Math.min(3, small * 0.3))} fill="#f59e0b" />
        </g>
      );
    case "sofa": {
      const back = strip(b, OPPOSITE[f.faces ?? "E"], 0.28);
      return (
        <g key={key}>
          <rect {...b} rx={3} fill="#f4f4f5" stroke={MUTED} strokeWidth={1} />
          <rect {...back} rx={2} fill="#d4d4d8" />
        </g>
      );
    }
    case "tv":
      return <rect key={key} {...b} fill="#52525b" />;
    case "table": {
      const wide = b.width >= b.height;
      const top = wide
        ? { x: b.x, y: p(b.y + b.height * 0.22), width: b.width, height: p(b.height * 0.56) }
        : { x: p(b.x + b.width * 0.22), y: b.y, width: p(b.width * 0.56), height: b.height };
      const chairs: ReactNode[] = [];
      for (const t of [0.2, 0.5, 0.8]) {
        for (const far of [false, true]) {
          chairs.push(
            wide ? (
              <rect key={`${t}-${far}`} x={p(b.x + b.width * t - b.width * 0.08)} y={p(far ? b.y + b.height * 0.82 : b.y)} width={p(b.width * 0.16)} height={p(b.height * 0.18)} rx={1.5} fill="#e4e4e7" stroke={LINE} strokeWidth={0.6} />
            ) : (
              <rect key={`${t}-${far}`} y={p(b.y + b.height * t - b.height * 0.08)} x={p(far ? b.x + b.width * 0.82 : b.x)} height={p(b.height * 0.16)} width={p(b.width * 0.18)} rx={1.5} fill="#e4e4e7" stroke={LINE} strokeWidth={0.6} />
            ),
          );
        }
      }
      return (
        <g key={key}>
          {chairs}
          <rect {...top} rx={2} fill="#ffffff" stroke={MUTED} strokeWidth={1} />
        </g>
      );
    }
    case "car": {
      // The bonnet end carries the windscreen.
      const tall = f.faces === "N" || f.faces === "S";
      const head = f.faces === "N" || f.faces === "W";
      const glass = tall
        ? { x: p(b.x + b.width * 0.12), y: p(b.y + b.height * (head ? 0.26 : 0.6)), width: p(b.width * 0.76), height: p(b.height * 0.14) }
        : { x: p(b.x + b.width * (head ? 0.26 : 0.6)), y: p(b.y + b.height * 0.12), width: p(b.width * 0.14), height: p(b.height * 0.76) };
      return (
        <g key={key}>
          <rect {...b} rx={p(small * 0.22)} fill="#d4d4d8" stroke={MUTED} strokeWidth={0.9} />
          <rect {...glass} rx={1.5} fill="#f4f4f5" stroke={MUTED} strokeWidth={0.6} />
        </g>
      );
    }
    case "washer":
      return (
        <g key={key}>
          <rect {...b} rx={1.5} fill="#ffffff" stroke={MUTED} strokeWidth={0.9} />
          <circle cx={p(b.x + b.width / 2)} cy={p(b.y + b.height / 2)} r={p(small * 0.3)} fill="none" stroke={MUTED} strokeWidth={0.8} />
        </g>
      );
    case "desk":
      return <rect key={key} {...b} fill="#e7e5e4" stroke={LINE} strokeWidth={1} />;
    default:
      return <rect key={key} {...b} fill="none" stroke={LINE} strokeWidth={0.8} />;
  }
}

/* ------------------------------------------------------------------ doors and windows */

function doorMarks(d: Door, i: number, rooms: Room[], house: Rect, v: View): ReactNode {
  const [lo, hi] = wallBand(d.at, d.vertical, house);
  const gap: Rect = d.vertical ? { x: lo, y: d.from, w: hi - lo, h: d.to - d.from } : { x: d.from, y: lo, w: d.to - d.from, h: hi - lo };
  const g = box(v, gap);
  const key = `door-${i}`;
  if (d.kind === "opening") {
    const ends = d.vertical ? (
      <path d={`M ${g.x} ${g.y} V ${p(g.y + g.height)} M ${p(g.x + g.width)} ${g.y} V ${p(g.y + g.height)}`} />
    ) : (
      <path d={`M ${g.x} ${g.y} H ${p(g.x + g.width)} M ${g.x} ${p(g.y + g.height)} H ${p(g.x + g.width)}`} />
    );
    return (
      <g key={key}>
        <rect {...g} fill="#ffffff" />
        <g fill="none" stroke={MUTED} strokeWidth={0.8} strokeDasharray="2.5 2">
          {ends}
        </g>
      </g>
    );
  }
  const main = d.kind === "main";
  const into = rooms.find((r) => r.id === d.into);
  const mid = into ? (d.vertical ? into.x + into.w / 2 : into.y + into.h / 2) : d.at + 1;
  const positive = mid > d.at;
  const face = positive ? hi : lo;
  const leaf = d.to - d.from;
  const hinge = d.hingeAtFrom ? d.from : d.to;
  const other = d.hingeAtFrom ? d.to : d.from;
  const tip = face + (positive ? leaf : -leaf);
  const hp: [number, number] = d.vertical ? [X(v, face), Y(v, hinge)] : [X(v, hinge), Y(v, face)];
  const tp: [number, number] = d.vertical ? [X(v, tip), Y(v, hinge)] : [X(v, hinge), Y(v, tip)];
  const op: [number, number] = d.vertical ? [X(v, face), Y(v, other)] : [X(v, other), Y(v, face)];
  const cross = (tp[0] - hp[0]) * (op[1] - hp[1]) - (tp[1] - hp[1]) * (op[0] - hp[0]);
  const r = p(leaf * v.s);
  const colour = main ? DOOR : MUTED;
  // A small arrow outside the main door, pointing in.
  let arrow: ReactNode = null;
  if (main) {
    const out = positive ? lo : hi;
    const dir = positive ? -1 : 1;
    const centre = (d.from + d.to) / 2;
    const a = 7;
    const base: [number, number] = d.vertical ? [X(v, out) + dir * 4, Y(v, centre)] : [X(v, centre), Y(v, out) + dir * 4];
    const pts = d.vertical
      ? `${p(base[0])},${p(base[1])} ${p(base[0] + dir * a)},${p(base[1] - a * 0.6)} ${p(base[0] + dir * a)},${p(base[1] + a * 0.6)}`
      : `${p(base[0])},${p(base[1])} ${p(base[0] - a * 0.6)},${p(base[1] + dir * a)} ${p(base[0] + a * 0.6)},${p(base[1] + dir * a)}`;
    arrow = <polygon points={pts} fill={DOOR} />;
  }
  return (
    <g key={key}>
      <rect {...g} fill="#ffffff" />
      <path d={`M ${hp[0]} ${hp[1]} L ${tp[0]} ${tp[1]}`} stroke={colour} strokeWidth={main ? 2.2 : 1.3} strokeLinecap="round" fill="none" />
      <path d={`M ${tp[0]} ${tp[1]} A ${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${op[0]} ${op[1]}`} stroke={colour} strokeWidth={0.8} strokeDasharray="2 2" fill="none" />
      {arrow}
    </g>
  );
}

function windowMarks(w: WindowOpening, i: number, house: Rect, v: View): ReactNode {
  const [lo, hi] = wallBand(w.at, w.vertical, house);
  const r: Rect = w.vertical ? { x: lo, y: w.from, w: hi - lo, h: w.to - w.from } : { x: w.from, y: lo, w: w.to - w.from, h: hi - lo };
  const b = box(v, r);
  const mid = w.vertical ? (
    <line x1={p(b.x + b.width / 2)} x2={p(b.x + b.width / 2)} y1={b.y} y2={p(b.y + b.height)} />
  ) : (
    <line y1={p(b.y + b.height / 2)} y2={p(b.y + b.height / 2)} x1={b.x} x2={p(b.x + b.width)} />
  );
  return (
    <g key={`win-${i}`} stroke={w.ventilator ? MUTED : "#0369a1"} strokeWidth={0.9}>
      <rect {...b} fill={w.ventilator ? "#f4f4f5" : "#e0f2fe"} strokeDasharray={w.ventilator ? "2 1.5" : undefined} />
      {!w.ventilator && mid}
    </g>
  );
}

/* ------------------------------------------------------------------ outside the house */

const SITE_NAMES: Partial<Record<SiteItem["type"], string[]>> = {
  sump: ["Sump"],
  borewell: ["Borewell"],
  septic: ["Septic tank", "Septic"],
  parking: ["Car"],
  bike: ["Two-wheelers", "Bikes"],
  tulsi: ["Tulsi"],
  balcony: ["Landing"],
  tank: ["Water tank", "Tank"],
  headroom: ["Stair-head room", "Stair head"],
  sitout: ["Sit-out"],
  wicket: ["Small gate"],
};

type Box = ReturnType<typeof box>;
/** The area two boxes share. */
const meet = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
/** The first of the places that covers the least of what is already drawn. */
function leastCovered(places: Box[], drawn: Box[]): Box {
  const covers = (place: Box) => drawn.reduce((sum, d) => sum + meet(place, d), 0);
  return places.reduce((best, place) => (covers(place) < covers(best) - 0.5 ? place : best));
}

/** The name of a thing outside the house: on the thing itself if it fits there, else beside it. `solid` is everything drawn on the plot, `beside` the names written so far. */
function siteLabel(item: SiteItem, i: number, v: View, plot: Rect, t: T, solid: Box[], beside: Box[]): ReactNode {
  const names = SITE_NAMES[item.type]?.map((name) => t(name));
  if (!names) return null;
  const wide = (name: string, size = 9) => textWidth(name, sizeFor(name, size));
  const b = box(v, item);
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const key = `site-label-${i}`;
  const colour = item.type === "sump" || item.type === "borewell" || item.type === "tank" ? WATER : item.type === "septic" ? "#92400e" : item.type === "headroom" || item.type === "balcony" ? STAIR : INK;
  // Something smaller can stand on it, as the tank does on the stair-head room: the name keeps clear of that.
  const on = solid.filter((s) => s.width * s.height < b.width * b.height && meet(s, b) > 0);
  const clear = (area: Box) => !on.some((s) => meet(area, s) > 0);
  for (const name of names) {
    const w = wide(name);
    const h = sizeFor(name, 9) * 1.2;
    if (w <= b.width - 4 && b.height >= 12) {
      const y = [cy, b.y + h / 2 + 2, b.y + b.height - h / 2 - 2].find((at) => clear({ x: cx - w / 2, y: at - h / 2, width: w, height: h }));
      if (y !== undefined) return tag(key, name, cx, y, { fill: colour });
    }
    if (w <= b.height - 4 && b.width >= 12) {
      const x = [cx, b.x + h / 2 + 2, b.x + b.width - h / 2 - 2].find((at) => clear({ x: at - h / 2, y: cy - w / 2, width: h, height: w }));
      if (x !== undefined) return tag(key, name, x, cy, { fill: colour, rotate: true });
    }
  }
  // It does not fit inside: write it to the right, to the left, below or above, wherever it covers least, and a little smaller if it must.
  const name = names[names.length - 1];
  const ground = box(v, plot);
  let best: { x: number; y: number; anchor: "start" | "middle" | "end"; size: number; area: Box } | null = null;
  let least = Infinity;
  for (const size of [9, 8, 7.5]) {
    const w = wide(name, size);
    const h = sizeFor(name, size) * 1.2;
    const middle = Math.min(Math.max(cx, ground.x + w / 2 + 3), ground.x + ground.width - w / 2 - 3);
    const places: { x: number; y: number; anchor: "start" | "middle" | "end" }[] = [
      { x: b.x + b.width + 4, y: cy, anchor: "start" },
      { x: b.x - 4, y: cy, anchor: "end" },
    ];
    // A small gate stands in the compound wall: its name stays in line with the wall.
    if (item.type !== "wicket") places.push({ x: middle, y: b.y + b.height + 2 + h / 2, anchor: "middle" }, { x: middle, y: b.y - 2 - h / 2, anchor: "middle" });
    for (const at of places) {
      const area: Box = { x: at.anchor === "start" ? at.x : at.anchor === "end" ? at.x - w : at.x - w / 2, y: at.y - h / 2, width: w, height: h };
      const outside = item.type === "wicket" ? Math.max(0, area.x + w - ground.x - ground.width) + Math.max(0, ground.x - area.x) : (w * h - meet(area, ground)) * 3;
      // Hiding a small mark such as the borewell is as bad as covering a whole name.
      const hides = (s: Box) => (meet(area, s) > 0.2 * s.width * s.height ? w * h : meet(area, s));
      const covers = outside + [...solid, ...beside].reduce((sum, s) => sum + (s.x === b.x && s.y === b.y && s.width === b.width ? 0 : hides(s)), 0);
      if (covers < least - 1) {
        least = covers;
        best = { ...at, size, area };
      }
    }
    if (least < 0.08 * w * h) break;
  }
  if (!best) return null;
  beside.push(best.area);
  return tag(key, name, best.x, best.y, { fill: colour, anchor: best.anchor, size: best.size });
}

function siteMarks(item: SiteItem, i: number, v: View, up: string): ReactNode {
  const b = box(v, item);
  const key = `site-${i}`;
  switch (item.type) {
    case "gate":
      return null;
    case "sump":
      return <rect key={key} {...b} rx={2} fill="#bfdbfe" stroke={WATER} strokeWidth={1.1} />;
    case "tank":
      return <rect key={key} {...b} rx={2} fill="#bfdbfe" stroke={WATER} strokeWidth={1.1} />;
    case "borewell": {
      const r = Math.max(3.5, (item.w * v.s) / 2);
      return (
        <g key={key}>
          <circle cx={p(b.x + b.width / 2)} cy={p(b.y + b.height / 2)} r={p(r)} fill="#bfdbfe" stroke={WATER} strokeWidth={1.1} />
          <circle cx={p(b.x + b.width / 2)} cy={p(b.y + b.height / 2)} r={1.2} fill={WATER} />
        </g>
      );
    }
    case "septic": {
      const wide = b.width >= b.height;
      return (
        <g key={key} stroke="#92400e" strokeWidth={1.1}>
          <rect {...b} rx={2} fill="#ead7c3" />
          {wide ? (
            <line x1={p(b.x + b.width * 0.66)} x2={p(b.x + b.width * 0.66)} y1={b.y} y2={p(b.y + b.height)} strokeWidth={0.7} />
          ) : (
            <line y1={p(b.y + b.height * 0.66)} y2={p(b.y + b.height * 0.66)} x1={b.x} x2={p(b.x + b.width)} strokeWidth={0.7} />
          )}
        </g>
      );
    }
    case "parking": {
      // The bonnet points north when the bay runs north–south, east when it runs east–west.
      const tall = b.height >= b.width;
      const car = { x: p(b.x + b.width * (tall ? 0.14 : 0.06)), y: p(b.y + b.height * (tall ? 0.06 : 0.14)), width: p(b.width * (tall ? 0.72 : 0.88)), height: p(b.height * (tall ? 0.88 : 0.72)) };
      const glass = tall
        ? { x: p(car.x + car.width * 0.12), y: p(car.y + car.height * 0.26), width: p(car.width * 0.76), height: p(car.height * 0.14) }
        : { x: p(car.x + car.width * 0.6), y: p(car.y + car.height * 0.12), width: p(car.width * 0.14), height: p(car.height * 0.76) };
      return (
        <g key={key}>
          <rect {...b} fill="#fafafa" stroke={MUTED} strokeWidth={0.9} strokeDasharray="4 3" />
          <rect {...car} rx={p(Math.min(car.width, car.height) * 0.22)} fill="#d4d4d8" stroke={MUTED} strokeWidth={0.9} />
          <rect {...glass} rx={1.5} fill="#f4f4f5" stroke={MUTED} strokeWidth={0.6} />
        </g>
      );
    }
    case "bike":
      return <rect key={key} {...b} fill="#fafafa" stroke={MUTED} strokeWidth={0.9} strokeDasharray="4 3" />;
    case "tulsi":
      return (
        <g key={key}>
          <rect {...b} fill="#ffffff" stroke="#15803d" strokeWidth={0.9} />
          <circle cx={p(b.x + b.width / 2)} cy={p(b.y + b.height / 2)} r={p(Math.min(b.width, b.height) * 0.3)} fill="#22c55e" />
        </g>
      );
    case "stair":
      return (
        <g key={key}>
          {(item.parts ?? []).map((part, j) =>
            part.kind === "flight" ? flight(`part-${j}`, part, part.climbs ?? "S", v, part.order === 1 ? up : null) : <rect key={`part-${j}`} {...box(v, part)} fill="#f5f3ff" stroke={STAIR} strokeWidth={0.8} />,
          )}
          <rect {...b} fill="none" stroke={STAIR} strokeWidth={1.3} />
        </g>
      );
    case "balcony":
      return <rect key={key} {...b} fill="#faf5ff" stroke={STAIR} strokeWidth={0.9} strokeDasharray="4 2" />;
    case "headroom":
      return <rect key={key} {...b} fill="#ede9fe" stroke={STAIR} strokeWidth={1.2} />;
    case "column":
      return <rect key={key} {...b} fill="#52525b" />;
    default:
      return <rect key={key} {...b} fill="#ffffff" stroke={MUTED} strokeWidth={0.9} />;
  }
}

/** A measured length: a line with a tick at each end and the figure beside it. */
function measure(key: string, x1: number, y1: number, x2: number, y2: number, text: string, where: "above" | "below" | "left" | "right", bold = false): ReactNode {
  const horizontal = Math.abs(y1 - y2) < 0.5;
  const t = 3;
  const ticks = horizontal ? `M ${p(x1)} ${p(y1 - t)} V ${p(y1 + t)} M ${p(x2)} ${p(y2 - t)} V ${p(y2 + t)}` : `M ${p(x1 - t)} ${p(y1)} H ${p(x1 + t)} M ${p(x2 - t)} ${p(y2)} H ${p(x2 + t)}`;
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const size = bold ? 10 : 8.5;
  const label =
    where === "above"
      ? tag("t", text, cx, cy - 7, { size, fill: bold ? INK : MUTED, weight: bold ? 700 : 600 })
      : where === "below"
        ? tag("t", text, cx, cy + 8, { size, fill: bold ? INK : MUTED, weight: bold ? 700 : 600 })
        : where === "left" || bold
          ? tag("t", text, where === "left" ? cx - 8 : cx + 8, cy, { size, fill: bold ? INK : MUTED, weight: bold ? 700 : 600, rotate: true })
          : tag("t", text, cx + 5, cy, { size, fill: bold ? INK : MUTED, weight: bold ? 700 : 600, anchor: "start" });
  return (
    <g key={key}>
      <path d={`M ${p(x1)} ${p(y1)} L ${p(x2)} ${p(y2)} ${ticks}`} stroke={bold ? INK : MUTED} strokeWidth={bold ? 0.9 : 0.7} fill="none" />
      {label}
    </g>
  );
}

/* ------------------------------------------------------------------ the drawing */

export interface PlanViewProps {
  plan: Plan;
  floor: Floor;
  /** Width the drawing may use, in pixels. */
  width: number;
  /** The tallest the drawing may be, in pixels. */
  maxHeight?: number;
  /** Colour the rooms by what they are, or by how well their zone suits them. */
  colour?: "type" | "verdict";
  /** Draw the nine zones of the house. */
  zones?: boolean;
  furniture?: boolean;
  /** The room (its id) or outside item ("site:" and its number) that is picked. */
  selected?: string | null;
  onSelect?: (id: string | null) => void;
}

export function PlanView({ plan, floor, width, maxHeight = 760, colour = "type", zones = false, furniture = true, selected = null, onSelect }: PlanViewProps) {
  const t = useT();
  const { plot, house } = plan;
  const facing = plan.input.facing;
  const margin = 30;
  const road = 20;
  const pad: Record<Side, number> = { N: margin + (facing === "N" ? road : 0), S: margin + (facing === "S" ? road : 0), W: margin + (facing === "W" ? road : 0), E: margin + (facing === "E" ? road : 0) };
  const s = Math.max(7.5, Math.min((width - pad.W - pad.E) / plot.w, (maxHeight - pad.N - pad.S) / plot.h));
  const v: View = { s, ox: pad.W, oy: pad.N };
  const W = p(plot.w * s + pad.W + pad.E);
  const H = p(plot.h * s + pad.N + pad.S);
  const left = X(v, 0);
  const top = Y(v, 0);
  const right = X(v, plot.w);
  const bottom = Y(v, plot.h);
  const ground = floor.level === 0;
  const outside = outsideOf(plan, floor);
  const hall = floor.rooms.filter((r) => r.group === "hall");
  const closed = floor.rooms.filter((r) => r.group !== "hall");
  const fill = (r: Room) => {
    if (colour === "verdict") {
      const fit = roomFit(r);
      return fit ? tint(FIT_COLOR[fit], 0.7) : "#fafafa";
    }
    return FLOOR_COLOR[r.type];
  };

  /* The road. */
  const band =
    facing === "N"
      ? { x: left, y: top - road - 3, width: right - left, height: road }
      : facing === "S"
        ? { x: left, y: bottom + 3, width: right - left, height: road }
        : facing === "W"
          ? { x: left - road - 3, y: top, width: road, height: bottom - top }
          : { x: right + 3, y: top, width: road, height: bottom - top };
  const flat = facing === "N" || facing === "S";
  const gates = ground ? plan.site.filter((i) => i.type === "gate") : [];
  const gateMids = gates.map((g) => (flat ? g.x + g.w / 2 : g.y + g.h / 2) / (flat ? plot.w : plot.h));
  // The word ROAD goes at the end of the road that is farther from every gate.
  const far = (at: number) => Math.min(1, ...gateMids.map((m) => Math.abs(m - at)));
  const roadAt = far(0.14) >= far(0.86) ? 0.14 : 0.86;
  const roadLabel = flat
    ? tag("road", t("ROAD"), band.x + band.width * roadAt, band.y + band.height / 2, { size: 9, fill: MUTED, weight: 700 })
    : tag("road", t("ROAD"), band.x + band.width / 2, band.y + band.height * roadAt, { size: 9, fill: MUTED, weight: 700, rotate: true });
  const gateMarks = gates.map((gate, gi) => {
    const g = box(v, gate);
    const from = flat ? g.x : g.y;
    const to = flat ? g.x + g.width : g.y + g.height;
    const line = facing === "N" ? top : facing === "S" ? bottom : facing === "W" ? left : right;
    const text = `${t(gate.label.startsWith("Car") ? "Car gate" : "Gate")} ${ftIn(flat ? gate.w : gate.h)}`;
    return (
      <g key={`gate-${gi}`}>
        {flat ? (
          <>
            <line x1={p(from)} x2={p(to)} y1={line} y2={line} stroke={GROUND} strokeWidth={5} />
            <line x1={p(from)} x2={p(to)} y1={line} y2={line} stroke={DOOR} strokeWidth={1.4} strokeDasharray="5 3" />
            <rect x={p(from - 2.5)} y={p(line - 2.5)} width={5} height={5} fill={INK} />
            <rect x={p(to - 2.5)} y={p(line - 2.5)} width={5} height={5} fill={INK} />
            {tag("gate-t", text, (from + to) / 2, band.y + band.height / 2, { size: 9, fill: DOOR, weight: 700 })}
          </>
        ) : (
          <>
            <line y1={p(from)} y2={p(to)} x1={line} x2={line} stroke={GROUND} strokeWidth={5} />
            <line y1={p(from)} y2={p(to)} x1={line} x2={line} stroke={DOOR} strokeWidth={1.4} strokeDasharray="5 3" />
            <rect y={p(from - 2.5)} x={p(line - 2.5)} width={5} height={5} fill={INK} />
            <rect y={p(to - 2.5)} x={p(line - 2.5)} width={5} height={5} fill={INK} />
            {tag("gate-t", text, band.x + band.width / 2, (from + to) / 2, { size: 9, fill: DOOR, weight: 700, rotate: true })}
          </>
        )}
      </g>
    );
  });

  /* The house: walls, then the open hall as one floor, then every closed room inside its own walls. */
  const hb = box(v, house);
  const outerWalls: Rect[] = [
    { x: house.x, y: house.y, w: house.w, h: EXT },
    { x: house.x, y: house.y + house.h - EXT, w: house.w, h: EXT },
    { x: house.x, y: house.y, w: EXT, h: house.h },
    { x: house.x + house.w - EXT, y: house.y, w: EXT, h: house.h },
  ];
  const hallEdges: ReactNode[] = [];
  for (let i = 0; i < hall.length; i++) {
    for (let j = i + 1; j < hall.length; j++) {
      const e = shared(hall[i], hall[j]);
      if (!e) continue;
      hallEdges.push(
        e.vertical ? (
          <line key={`${i}-${j}`} x1={X(v, e.at)} x2={X(v, e.at)} y1={Y(v, e.from + HALF)} y2={Y(v, e.to - HALF)} />
        ) : (
          <line key={`${i}-${j}`} y1={Y(v, e.at)} y2={Y(v, e.at)} x1={X(v, e.from + HALF)} x2={X(v, e.to - HALF)} />
        ),
      );
    }
  }

  /* The centre and the nine zones. */
  const centre = box(v, centreRect(house));
  const zoneMarks: ReactNode[] = [];
  if (zones && floor.rooms.length > 0) {
    for (const f of [1 / 3, 2 / 3]) {
      zoneMarks.push(<line key={`zx-${f}`} x1={X(v, house.x + house.w * f)} x2={X(v, house.x + house.w * f)} y1={hb.y} y2={p(hb.y + hb.height)} />);
      zoneMarks.push(<line key={`zy-${f}`} y1={Y(v, house.y + house.h * f)} y2={Y(v, house.y + house.h * f)} x1={hb.x} x2={p(hb.x + hb.width)} />);
    }
  }

  /* Names of the rooms: where each goes, keeping clear of the rectangles in `keep`. */
  const nameOf = (r: Room, keep: Rect[] = []) => {
    // First choice: clear floor, away from the furniture. If the name and size do not fit there, write over the furniture.
    const size = `${ftIn(r.clearW)} × ${ftIn(r.clearH)}`;
    const empty = freeArea(inset(r, house), [...takenIn(r, floor), ...keep]);
    const clear = empty ? box(v, empty) : null;
    const all = labelArea(r, house);
    const whole = box(v, (keep.length > 0 && freeArea(all, keep)) || all);
    const name = planText(t, r.name);
    const short = planText(t, shortName(r.name));
    const inClear = clear ? fitLabel(name, short, size, clear.width, clear.height) : null;
    const inWhole = inClear?.sized ? null : fitLabel(name, short, size, whole.width, whole.height);
    const useClear = Boolean(inClear && (inClear.sized || !inWhole?.sized));
    const label = useClear ? inClear : inWhole;
    const b = useClear && clear ? clear : whole;
    if (!label) return null;
    const cx = p(b.x + b.width / 2);
    const cy = p(b.y + b.height / 2);
    const lh = label.font * lineFor(name);
    const long = Math.max(...label.lines.map((line, i) => textWidth(line, label.sized && i === label.lines.length - 1 ? label.font - 1.5 : label.font)));
    const [w, h] = label.rotate ? [lh, long] : [long, label.lines.length * lh];
    return { room: r, label, cx, cy, lh, area: { x: cx - w / 2, y: cy - h / 2, width: w, height: h } };
  };
  let placed = floor.rooms.map((r) => nameOf(r)).filter((n) => n !== null);

  /* What stands outside. On the terrace that is on the roof itself, so it is drawn after the roof. */
  const roof = floor.kind === "terrace";
  const siteDrawn = outside.map((item, i) => siteMarks(item, i, v, t("UP")));
  const beside: Box[] = [];
  const solid = [...(floor.rooms.length > 0 ? [hb] : []), ...outside.filter((i) => i.type !== "gate").map((i) => box(v, i))];
  const siteNames = outside.map((item, i) => siteLabel(item, i, v, plot, t, solid, beside));

  /* Names of the nine zones, each in a corner of its zone, or wherever else in the zone it covers least of the other names. */
  const zoneNames: ReactNode[] = [];
  if (zones && floor.rooms.length > 0) {
    const written = [...placed.map((n) => n.area), ...beside, ...(roof ? outside : floor.fixtures.filter((f) => f.type === "steps")).map((r) => box(v, r))];
    const areas: Box[] = [];
    ZONE_GRID.forEach((row, ri) =>
      row.forEach((z, ci) => {
        const x0 = X(v, house.x + (house.w * ci) / 3) + 5 + (ci === 0 ? EXT * s : 0);
        const x1 = X(v, house.x + (house.w * (ci + 1)) / 3) - 5 - (ci === 2 ? EXT * s : 0);
        const y0 = Y(v, house.y + (house.h * ri) / 3) + 8 + (ri === 0 ? EXT * s : 0);
        const y1 = Y(v, house.y + (house.h * (ri + 1)) / 3) - 8 - (ri === 2 ? EXT * s : 0);
        const whole = z === "C" ? "Centre" : z;
        let best: { name: string; at: Box; hidden: number } | null = null;
        // The whole word, or its short form where the zone is too small for the word.
        for (const name of [t(whole, undefined, "zone"), t(whole, undefined, "zone, short")]) {
          const w = textWidth(name, sizeFor(name, 7.5));
          const h = sizeFor(name, 7.5) * 1.2;
          const room = Math.max(0, x1 - x0 - w);
          const places = [0, 1, 0.5, 0.25, 0.75, 0.125, 0.375, 0.625, 0.875].flatMap((down) => [0, 1, 0.5].map((along) => ({ x: x0 + room * along, y: y0 + (y1 - y0) * down - h / 2, width: w, height: h })));
          const at = leastCovered(places, written);
          const hidden = (written.reduce((sum, r) => sum + meet(at, r), 0) + Math.max(0, w - (x1 - x0)) * h) / (w * h);
          if (!best || hidden < best.hidden - 0.02) best = { name, at, hidden };
          if (best.hidden < 0.08) break;
        }
        if (!best) return;
        areas.push(best.at);
        zoneNames.push(tag(`zn-${z}`, best.name, best.at.x, best.at.y + best.at.height / 2, { size: 7.5, fill: SELECT, weight: 700, anchor: "start" }));
      }),
    );
    // A room's name that still runs into the name of a zone moves aside, if there is space for it.
    const keep = areas.map((b): Rect => ({ x: (b.x - v.ox) / s, y: (b.y - v.oy) / s, w: b.width / s, h: b.height / s }));
    const hit = (area: Box) => areas.reduce((sum, b) => sum + meet(area, b), 0);
    placed = placed.map((n) => {
      if (hit(n.area) < 1) return n;
      const moved = nameOf(n.room, keep);
      return moved && (moved.label.sized || !n.label.sized) && hit(moved.area) < hit(n.area) ? moved : n;
    });
  }
  const names = placed.map(({ room, label, cx, cy, lh }) => (
    <text
      key={`name-${room.id}`}
      textAnchor="middle"
      dominantBaseline="central"
      stroke="#ffffff"
      strokeWidth={2.6}
      paintOrder="stroke"
      strokeLinejoin="round"
      transform={label.rotate ? `rotate(-90 ${cx} ${cy})` : undefined}
      style={{ pointerEvents: "none" }}
    >
      {label.lines.map((line, i) => {
        const size = label.sized && i === label.lines.length - 1;
        return (
          <tspan key={i} x={cx} y={p(cy + (i - (label.lines.length - 1) / 2) * lh)} fontSize={size ? label.font - 1.5 : label.font} fontWeight={size ? 500 : 650} fill={size ? MUTED : INK}>
            {line}
          </tspan>
        );
      })}
    </text>
  ));

  /* An open floor on columns says what is above it, where nothing stands and no other name is. */
  let openNote: ReactNode = null;
  if (floor.rooms.length === 0) {
    const note = t("The home stands above this floor");
    const w = textWidth(note, sizeFor(note, 10));
    const h = sizeFor(note, 10) * 1.2;
    const cx = hb.x + hb.width / 2;
    const places = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82, 0.1, 0.9].map((f) => ({ x: cx - w / 2, y: hb.y + hb.height * f - h / 2, width: w, height: h }));
    openNote = tag("above", note, cx, leastCovered(places, [...solid, ...beside]).y + h / 2, { size: 10, fill: MUTED, weight: 600 });
  }

  /* The open space on each side: a small measured line where nothing stands in the way. */
  const gaps: ReactNode[] = [];
  const free = (r: Rect) =>
    !outside.some((i) => i.type !== "gate" && i.x < r.x + r.w && r.x < i.x + i.w && i.y < r.y + r.h && r.y < i.y + i.h) && !beside.some((b) => meet(b, box(v, r)) > 0);
  const spots = [0.5, 0.3, 0.7, 0.15, 0.85, 0.05, 0.95, 0.4, 0.6, 0.22, 0.78, 0.1, 0.9, 0, 1];
  const open: Record<Side, number> = { N: house.y - plot.y, S: plot.y + plot.h - house.y - house.h, W: house.x - plot.x, E: plot.x + plot.w - house.x - house.w };
  for (const side of ["N", "S", "W", "E"] as Side[]) {
    const size = open[side];
    if (size * s < 14) continue;
    const text = ftIn(Math.round(size * 4) / 4);
    for (const at of spots) {
      if (side === "N" || side === "S") {
        const x = house.x + house.w * at;
        const y0 = side === "N" ? plot.y : house.y + house.h;
        if (!free({ x: x - 0.6, y: y0, w: 3.4, h: size })) continue;
        gaps.push(measure(`gap-${side}`, X(v, x), Y(v, y0), X(v, x), Y(v, y0 + size), text, "right"));
        break;
      }
      const y = house.y + house.h * at;
      const x0 = side === "W" ? plot.x : house.x + house.w;
      if (!free({ x: x0, y: y - 1.6, w: size, h: 2.2 })) continue;
      gaps.push(measure(`gap-${side}`, X(v, x0), Y(v, y), X(v, x0 + size), Y(v, y), text, "above"));
      break;
    }
  }

  const picked = selected && !selected.startsWith("site:") ? floor.rooms.find((r) => r.id === selected) : undefined;
  const pickedSite = selected && selected.startsWith("site:") ? outside[Number(selected.slice(5))] : undefined;

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        role="img"
        aria-label={t("{floor}: plan of a house on a plot {w} wide and {h} deep, north at the top", { floor: planText(t, floor.label), w: ftIn(plot.w), h: ftIn(plot.h) })}
        className="mx-auto block select-none"
        style={{ maxWidth: "none", fontFamily: "inherit" }}
      >
        <rect {...band} fill={ROAD} rx={3} />
        {roadLabel}
        <rect x={left} y={top} width={p(right - left)} height={p(bottom - top)} fill={GROUND} stroke={ground ? INK : LINE} strokeWidth={ground ? 2.4 : 1.2} strokeDasharray={ground ? undefined : "6 4"} onClick={onSelect ? () => onSelect(null) : undefined} />
        {gateMarks}
        {!roof && siteDrawn}

        {floor.rooms.length > 0 ? (
          <g>
            <rect {...hb} fill={WALL} />
            {hall.map((r) => (
              <rect key={`hall-${r.id}`} {...box(v, r)} fill={fill(r)} />
            ))}
            {outerWalls.map((r, i) => (
              <rect key={`outer-${i}`} {...box(v, r)} fill={WALL} />
            ))}
            {closed.map((r) => (
              <rect key={`ring-${r.id}`} {...box(v, ring(r, house))} fill={WALL} />
            ))}
            {closed.map((r) => (
              <rect key={`room-${r.id}`} {...box(v, inset(r, house))} fill={fill(r)} />
            ))}
            <g stroke={LINE} strokeWidth={0.8} strokeDasharray="3 3">
              {hallEdges}
            </g>
          </g>
        ) : (
          <g>
            <rect {...hb} fill="#ffffff" fillOpacity={0.6} stroke={MUTED} strokeWidth={1.2} strokeDasharray="6 4" />
          </g>
        )}

        {roof && siteDrawn}

        {floor.rooms.length > 0 && !roof && <rect {...centre} fill="none" stroke="#d97706" strokeWidth={1.1} strokeDasharray="5 3" />}
        <g stroke={SELECT} strokeWidth={0.7} strokeDasharray="2 3" opacity={0.7}>
          {zoneMarks}
        </g>

        {floor.windows.map((w, i) => windowMarks(w, i, house, v))}
        {floor.doors.map((d, i) => doorMarks(d, i, floor.rooms, house, v))}
        {floor.fixtures.filter((f) => furniture || f.type === "steps" || f.type === "landing").map((f, i) => fixtureMarks(f, i, v, t("UP")))}

        {openNote}
        {names}
        {zoneNames}
        {siteNames}
        {gaps}

        {picked && <rect {...box(v, inset(picked, house))} fill={SELECT} fillOpacity={0.08} stroke={SELECT} strokeWidth={2.4} rx={1.5} style={{ pointerEvents: "none" }} />}
        {pickedSite && <rect {...box(v, pickedSite)} fill="none" stroke={SELECT} strokeWidth={2.4} rx={1.5} style={{ pointerEvents: "none" }} />}

        {onSelect &&
          [...hall, ...closed].map((r) => (
            <rect key={`hit-${r.id}`} {...box(v, inset(r, house))} fill="transparent" style={{ cursor: "pointer" }} onClick={() => onSelect(selected === r.id ? null : r.id)}>
              <title>{`${planText(t, r.name)}: ${ftIn(r.clearW)} × ${ftIn(r.clearH)}`}</title>
            </rect>
          ))}
        {onSelect &&
          outside.map((item, i) =>
            item.type === "column" || item.type === "gate" ? null : (
              <rect key={`hit-site-${i}`} {...box(v, item)} fill="transparent" style={{ cursor: "pointer" }} onClick={() => onSelect(selected === `site:${i}` ? null : `site:${i}`)}>
                <title>{`${planText(t, item.label)}: ${ftIn(item.w)} × ${ftIn(item.h)}`}</title>
              </rect>
            ),
          )}

        {facing === "S"
          ? measure("plot-w", left, top - 13, right, top - 13, ftIn(plot.w), "above", true)
          : measure("plot-w", left, bottom + 12, right, bottom + 12, ftIn(plot.w), "below", true)}
        {facing === "W"
          ? measure("plot-h", right + 12, top, right + 12, bottom, ftIn(plot.h), "right", true)
          : measure("plot-h", left - 12, top, left - 12, bottom, ftIn(plot.h), "left", true)}

        <g transform={`translate(${p(W - 16)} 16)`}>
          <circle r={12} fill="#ffffff" stroke={INK} strokeWidth={1} />
          <path d="M 0 -9 L 4 1 L 0 -1.5 L -4 1 Z" fill={INK} />
          <text y={6.5} fontSize={sizeFor(t("N"), 7.5)} fontWeight={700} textAnchor="middle" fill={INK}>
            {t("N")}
          </text>
        </g>
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ the legend */

function Swatch({ children, label }: { children: ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 22 12" width={22} height={12} aria-hidden="true">
        {children}
      </svg>
      <span>{label}</span>
    </span>
  );
}

/** What the marks in the drawing mean. */
export function PlanLegend({ colour = "type" }: { colour?: "type" | "verdict" }) {
  const t = useT();
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-600">
      <Swatch label={t("Main door (opens in)")}>
        <line x1={2} y1={10} x2={12} y2={2} stroke={DOOR} strokeWidth={2.2} strokeLinecap="round" />
        <polygon points="14,6 21,2 21,10" fill={DOOR} />
      </Swatch>
      <Swatch label={t("Door")}>
        <line x1={3} y1={10} x2={3} y2={1} stroke={MUTED} strokeWidth={1.3} />
        <path d="M 3 1 A 9 9 0 0 1 12 10" fill="none" stroke={MUTED} strokeWidth={0.8} strokeDasharray="2 2" />
      </Swatch>
      <Swatch label={t("Window")}>
        <rect x={1} y={3} width={20} height={6} fill="#e0f2fe" stroke="#0369a1" strokeWidth={0.9} />
        <line x1={1} x2={21} y1={6} y2={6} stroke="#0369a1" strokeWidth={0.9} />
      </Swatch>
      <Swatch label={t("Ventilator")}>
        <rect x={4} y={3} width={14} height={6} fill="#f4f4f5" stroke={MUTED} strokeWidth={0.9} strokeDasharray="2 1.5" />
      </Swatch>
      <Swatch label={t("Centre of the house (kept open)")}>
        <rect x={2} y={1.5} width={18} height={9} fill="none" stroke="#d97706" strokeWidth={1.1} strokeDasharray="4 2.5" />
      </Swatch>
      <Swatch label={t("Water")}>
        <rect x={2} y={2} width={18} height={8} rx={2} fill="#bfdbfe" stroke={WATER} strokeWidth={1.1} />
      </Swatch>
      <Swatch label={t("Septic tank")}>
        <rect x={2} y={2} width={18} height={8} rx={2} fill="#ead7c3" stroke="#92400e" strokeWidth={1.1} />
      </Swatch>
      <Swatch label={t("Stairs (arrow points up)")}>
        <rect x={1} y={2} width={20} height={8} fill="#ede9fe" stroke={STAIR} strokeWidth={0.8} />
        <path d="M 4 6 H 17 M 14 3.5 L 17 6 L 14 8.5" fill="none" stroke={STAIR} strokeWidth={1.2} strokeLinecap="round" />
      </Swatch>
      {colour === "verdict" &&
        (Object.keys(FIT_LABEL) as Fit[]).map((fit) => (
          <Swatch key={fit} label={t(FIT_LABEL[fit])}>
            <rect x={2} y={1.5} width={18} height={9} rx={2} fill={tint(FIT_COLOR[fit], 0.7)} stroke={FIT_COLOR[fit]} strokeWidth={1} />
          </Swatch>
        ))}
    </div>
  );
}
