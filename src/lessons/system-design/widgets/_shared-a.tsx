"use client";

// Shared helpers for the system-design lessons in part A (scaling, capacity, load balancing,
// caching, replication/sharding, consistent hashing): an SVG "architecture canvas" with boxes
// for clients / load balancers / servers / caches / databases, wires between them, request
// packets animated along the wires, and small live-metric displays.

import { useEffect, useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { C } from "@/components/viz/colors";

export type Pt = [number, number];

// ------------------------------------------------------------------
// Formatting
// ------------------------------------------------------------------

function sig(x: number): string {
  const a = Math.abs(x);
  const s = a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : x.toFixed(2);
  return String(Number(s)).replace("-", "−");
}

/** 1234 -> "1.23k", 5.6e9 -> "5.6B". */
export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "∞";
  const a = Math.abs(n);
  if (a >= 1e12) return `${sig(n / 1e12)}T`;
  if (a >= 1e9) return `${sig(n / 1e9)}B`;
  if (a >= 1e6) return `${sig(n / 1e6)}M`;
  if (a >= 1e3) return `${sig(n / 1e3)}k`;
  return sig(n);
}

/** Decimal byte units (1 KB = 1000 B), the convention for back-of-the-envelope math. */
export function fmtBytes(b: number): string {
  const units = ["B", "KB", "MB", "GB", "TB", "PB", "EB"];
  let v = b;
  let i = 0;
  while (Math.abs(v) >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${sig(v)} ${units[i]}`;
}

/** Bits per second with decimal units. */
export function fmtBits(bitsPerSec: number): string {
  const units = ["bps", "Kbps", "Mbps", "Gbps", "Tbps", "Pbps"];
  let v = bitsPerSec;
  let i = 0;
  while (Math.abs(v) >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${sig(v)} ${units[i]}`;
}

/** Seconds -> "150 µs", "3.2 ms", "4.1 min", "3.5 days", "9.5 years". */
export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec)) return "∞";
  const a = Math.abs(sec);
  if (a < 1e-6) return `${sig(sec * 1e9)} ns`;
  if (a < 1e-3) return `${sig(sec * 1e6)} µs`;
  if (a < 1) return `${sig(sec * 1e3)} ms`;
  if (a < 120) return `${sig(sec)} s`;
  if (a < 7200) return `${sig(sec / 60)} min`;
  if (a < 2 * 86400) return `${sig(sec / 3600)} h`;
  if (a < 365 * 86400) return `${sig(sec / 86400)} days`;
  return `${sig(sec / (365 * 86400))} years`;
}

/** Utilization color: green when comfortable, yellow when warm, red when saturated. */
export function loadColor(u: number): string {
  return u < 0.6 ? C.green : u < 0.85 ? C.yellow : C.red;
}

/** Outcome colors for request packets, used consistently across lessons. */
export const OUT = {
  req: C.blue,
  ok: C.green,
  slow: C.orange,
  fail: C.red,
  hit: C.green,
  miss: C.orange,
} as const;

// ------------------------------------------------------------------
// Geometry and packets
// ------------------------------------------------------------------

export function polyLength(pts: readonly Pt[]): number {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}

/** Point at arc-length distance d along a polyline (clamped to its ends). */
export function pointAtDist(pts: readonly Pt[], d: number): Pt {
  if (pts.length === 0) return [0, 0];
  if (pts.length === 1 || d <= 0) return [pts[0][0], pts[0][1]];
  let rest = d;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const seg = Math.hypot(bx - ax, by - ay);
    if (rest <= seg || i === pts.length - 1) {
      const f = seg > 0 ? Math.min(1, rest / seg) : 1;
      return [ax + (bx - ax) * f, ay + (by - ay) * f];
    }
    rest -= seg;
  }
  const last = pts[pts.length - 1];
  return [last[0], last[1]];
}

/** Point at fraction u in [0, 1] of a polyline's length. */
export function pointAt(pts: readonly Pt[], u: number): Pt {
  return pointAtDist(pts, Math.max(0, Math.min(1, u)) * polyLength(pts));
}

/** A request / response dot travelling along a route for `dur` seconds. */
export type Packet<M = null> = {
  id: number;
  route: Pt[];
  /** Seconds since launch. */
  t: number;
  /** Seconds to traverse the whole route. */
  dur: number;
  color: string;
  r?: number;
  /** Optional short text drawn next to the dot (e.g. a key). */
  text?: string;
  meta: M;
};

/** Advance packets by dt seconds. Returns the ones still moving and the ones that arrived. */
export function advancePackets<M>(ps: readonly Packet<M>[], dt: number): { moving: Packet<M>[]; arrived: Packet<M>[] } {
  const moving: Packet<M>[] = [];
  const arrived: Packet<M>[] = [];
  for (const p of ps) {
    const t = p.t + dt;
    if (t >= p.dur) arrived.push({ ...p, t: p.dur });
    else moving.push({ ...p, t });
  }
  return { moving, arrived };
}

const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

/** Renders packets as dots with a short fading trail. */
export function PacketLayer<M>({ packets, ease = false }: { packets: readonly Packet<M>[]; ease?: boolean }) {
  return (
    <g pointerEvents="none">
      {packets.map((p) => {
        const L = polyLength(p.route);
        const u = Math.min(1, p.t / p.dur);
        const d = (ease ? easeInOut(u) : u) * L;
        const r = p.r ?? 5;
        const [x, y] = pointAtDist(p.route, d);
        const [x1, y1] = pointAtDist(p.route, Math.max(0, d - r * 1.5));
        const [x2, y2] = pointAtDist(p.route, Math.max(0, d - r * 3));
        return (
          <g key={p.id}>
            <circle cx={x2} cy={y2} r={r * 0.55} fill={p.color} opacity={0.18} />
            <circle cx={x1} cy={y1} r={r * 0.75} fill={p.color} opacity={0.32} />
            <circle cx={x} cy={y} r={r} fill={p.color} stroke="#fff" strokeWidth={1.4} />
            {p.text && (
              <text x={x} y={y - r - 3} textAnchor="middle" fontSize={10} fontWeight={600} fill={p.color} paintOrder="stroke" stroke="#fff" strokeWidth={3}>
                {p.text}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

// ------------------------------------------------------------------
// Boxes, icons and wires
// ------------------------------------------------------------------

export type NodeKind = "client" | "user" | "lb" | "server" | "cache" | "db" | "cdn" | "dns" | "queue" | "store";

export const KIND_COLOR: Record<NodeKind, string> = {
  client: C.text,
  user: C.text,
  lb: C.violet,
  server: C.blue,
  cache: C.orange,
  db: C.aqua,
  cdn: C.yellow,
  dns: C.magenta,
  queue: C.green,
  store: C.orange,
};

export type Box = { x: number; y: number; w: number; h: number };
export const leftOf = (b: Box): Pt => [b.x - b.w / 2, b.y];
export const rightOf = (b: Box): Pt => [b.x + b.w / 2, b.y];
export const topOf = (b: Box): Pt => [b.x, b.y - b.h / 2];
export const bottomOf = (b: Box): Pt => [b.x, b.y + b.h / 2];

/** Icon for a node kind, drawn in a 24×24 box centred on (0, 0). */
export function KindIcon({ kind, color, x = 0, y = 0, size = 24 }: { kind: NodeKind; color: string; x?: number; y?: number; size?: number }) {
  const p = { fill: "none", stroke: color, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  let body: ReactNode;
  switch (kind) {
    case "client":
      body = (
        <g {...p}>
          <rect x={-8} y={-7} width={16} height={11} rx={1.5} />
          <path d="M-10.5 7.5h21" />
        </g>
      );
      break;
    case "user":
      body = (
        <g {...p}>
          <circle cx={0} cy={-4.5} r={4} />
          <path d="M-8 9c0-4.6 3.6-7.2 8-7.2s8 2.6 8 7.2" />
        </g>
      );
      break;
    case "lb":
      body = (
        <g {...p}>
          <path d="M-4.5 0L6 -7M-4.5 0H6M-4.5 0L6 7" />
          <circle cx={-6.5} cy={0} r={2.6} fill={color} />
          <circle cx={7.2} cy={-7.6} r={1.9} fill={color} />
          <circle cx={7.8} cy={0} r={1.9} fill={color} />
          <circle cx={7.2} cy={7.6} r={1.9} fill={color} />
        </g>
      );
      break;
    case "server":
      body = (
        <g {...p}>
          <rect x={-8.5} y={-9} width={17} height={7.5} rx={1.6} />
          <rect x={-8.5} y={1.5} width={17} height={7.5} rx={1.6} />
          <circle cx={-4.5} cy={-5.25} r={0.9} fill={color} />
          <circle cx={-4.5} cy={5.25} r={0.9} fill={color} />
          <path d="M1 -5.25h4M1 5.25h4" />
        </g>
      );
      break;
    case "cache":
      body = (
        <g {...p}>
          <path d="M2.5 -10L-6.5 2h6.5l-2.5 8 9-12h-6.5l2.5-8z" fill={color} fillOpacity={0.18} />
        </g>
      );
      break;
    case "db":
      body = (
        <g {...p}>
          <ellipse cx={0} cy={-6.5} rx={8} ry={3} />
          <path d="M-8 -6.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13" />
          <path d="M-8 0c0 1.7 3.6 3 8 3s8-1.3 8-3" />
        </g>
      );
      break;
    case "cdn":
      body = (
        <g {...p}>
          <circle cx={0} cy={0} r={9} />
          <ellipse cx={0} cy={0} rx={4} ry={9} />
          <path d="M-9 0h18M-7.6 -4.8h15.2M-7.6 4.8h15.2" />
        </g>
      );
      break;
    case "dns":
      body = (
        <g {...p}>
          <rect x={-8} y={-9.5} width={16} height={19} rx={2} />
          <path d="M-4 -4.5h8M-4 0h8M-4 4.5h5" />
        </g>
      );
      break;
    case "queue":
      body = (
        <g {...p}>
          <rect x={-10} y={-6} width={5} height={12} rx={1} />
          <rect x={-2.5} y={-6} width={5} height={12} rx={1} />
          <rect x={5} y={-6} width={5} height={12} rx={1} fill={color} fillOpacity={0.25} />
        </g>
      );
      break;
    default:
      body = (
        <g {...p}>
          <rect x={-9} y={-8} width={18} height={16} rx={2} />
          <path d="M-9 -2.5h18M-9 2.8h18M-2 -8v16" />
        </g>
      );
  }
  return <g transform={`translate(${x} ${y}) scale(${size / 24})`}>{body}</g>;
}

export type NodeStatus = "ok" | "down" | "slow" | "booting" | "hot";

/**
 * A box on the architecture canvas, positioned by its centre. Shows an icon, a label, an optional
 * sub-label and an optional load bar. Clickable when `onClick` is given (mouse and keyboard).
 */
export function ArchNode({
  x,
  y,
  w = 112,
  h = 52,
  kind,
  label,
  sub,
  color,
  status = "ok",
  load,
  selected = false,
  dim = false,
  badge,
  badgeColor,
  onClick,
  ariaLabel,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  kind: NodeKind;
  label: ReactNode;
  sub?: ReactNode;
  color?: string;
  status?: NodeStatus;
  /** Utilization 0..1 (may exceed 1). Draws a bar inside the box. */
  load?: number;
  selected?: boolean;
  dim?: boolean;
  badge?: string;
  badgeColor?: string;
  onClick?: () => void;
  ariaLabel?: string;
  /** Extra SVG drawn on top (in canvas coordinates). */
  children?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  const base = color ?? KIND_COLOR[kind];
  const down = status === "down";
  const booting = status === "booting";
  const stroke = down ? C.red : status === "slow" ? C.orange : status === "hot" ? C.red : booting ? C.faint : base;
  const iconCol = down || booting ? C.faint : base;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const row = w >= h * 1.45;
  const tile = Math.max(16, Math.min(row ? h - 14 : h * 0.46, 30));
  const hasLoad = load !== undefined;
  const textBlock = 12 + (sub ? 12 : 0) + (hasLoad ? 9 : 0);

  let content: ReactNode;
  if (row) {
    const tx = x0 + 7 + tile + 7;
    const top = y - textBlock / 2;
    content = (
      <>
        <rect x={x0 + 7} y={y - tile / 2} width={tile} height={tile} rx={7} fill={iconCol} fillOpacity={0.12} />
        <KindIcon kind={kind} color={iconCol} x={x0 + 7 + tile / 2} y={y} size={tile * 0.78} />
        <text x={tx} y={top + 10} fontSize={12} fontWeight={600} fill={down ? C.muted : C.ink}>
          {label}
        </text>
        {sub && (
          <text x={tx} y={top + 22} fontSize={10.5} fill={C.muted}>
            {sub}
          </text>
        )}
        {hasLoad && <LoadBarSvg x={tx} y={top + textBlock - 4} w={Math.max(12, x0 + w - 9 - tx)} u={load} />}
      </>
    );
  } else {
    const iy = y0 + 6 + tile / 2;
    const ty = iy + tile / 2 + 12;
    content = (
      <>
        <rect x={x - tile / 2} y={iy - tile / 2} width={tile} height={tile} rx={7} fill={iconCol} fillOpacity={0.12} />
        <KindIcon kind={kind} color={iconCol} x={x} y={iy} size={tile * 0.78} />
        <text x={x} y={ty} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={down ? C.muted : C.ink}>
          {label}
        </text>
        {sub && (
          <text x={x} y={ty + 12} textAnchor="middle" fontSize={10} fill={C.muted}>
            {sub}
          </text>
        )}
        {hasLoad && <LoadBarSvg x={x0 + 8} y={y0 + h - 8} w={w - 16} u={load} />}
      </>
    );
  }

  const interactive = Boolean(onClick);
  const onKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <g
      opacity={dim ? 0.35 : 1}
      style={{ transition: "opacity 300ms", cursor: interactive ? "pointer" : undefined, outline: "none" }}
      {...(interactive
        ? {
            role: "button",
            tabIndex: 0,
            "aria-label": ariaLabel ?? (typeof label === "string" ? label : undefined),
            onClick,
            onKeyDown: onKey,
            onFocus: () => setFocused(true),
            onBlur: () => setFocused(false),
          }
        : {})}
    >
      {(selected || focused) && (
        <rect x={x0 - 4} y={y0 - 4} width={w + 8} height={h + 8} rx={13} fill="none" stroke={C.indigo} strokeWidth={2} strokeOpacity={focused ? 1 : 0.7} />
      )}
      <rect
        x={x0}
        y={y0}
        width={w}
        height={h}
        rx={10}
        fill={down ? "#f4f4f5" : "#ffffff"}
        stroke={stroke}
        strokeWidth={status === "ok" ? 1.6 : 2.2}
        strokeDasharray={down || booting ? "5 4" : undefined}
        filter="drop-shadow(0 1px 1.5px rgba(24,24,27,0.10))"
      />
      {status === "hot" && <rect x={x0} y={y0} width={w} height={h} rx={10} fill={C.red} opacity={0.07} />}
      {content}
      {down && (
        <g transform={`translate(${x0 + w - 2} ${y0 + 2})`}>
          <circle r={8} fill={C.red} />
          <path d="M-3.2 -3.2L3.2 3.2M3.2 -3.2L-3.2 3.2" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        </g>
      )}
      {(badge || status === "slow" || booting) && !down && (
        <Pill x={x0 + w - 4} y={y0} text={badge ?? (booting ? "starting" : "slow")} color={badgeColor ?? (booting ? C.muted : C.orange)} />
      )}
      {children}
    </g>
  );
}

/** A small rounded label anchored at its right edge. */
export function Pill({ x, y, text, color, anchor = "end" }: { x: number; y: number; text: string; color: string; anchor?: "end" | "middle" | "start" }) {
  const w = text.length * 5.6 + 10;
  const left = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
  return (
    <g pointerEvents="none">
      <rect x={left} y={y - 7.5} width={w} height={15} rx={7.5} fill={color} />
      <text x={left + w / 2} y={y + 3.5} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#fff">
        {text}
      </text>
    </g>
  );
}

/** Horizontal utilization bar in SVG. */
export function LoadBarSvg({ x, y, w, u, h = 4.5 }: { x: number; y: number; w: number; u: number; h?: number }) {
  const f = Math.max(0, Math.min(1, u));
  return (
    <g pointerEvents="none">
      <rect x={x} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#e4e4e7" />
      <rect x={x} y={y - h / 2} width={Math.max(0, w * f)} height={h} rx={h / 2} fill={loadColor(u)} style={{ transition: "width 200ms" }} />
    </g>
  );
}

/** A wire between boxes: polyline with an optional arrowhead at the end. */
export function Wire({
  pts,
  color = C.faint,
  width = 1.6,
  dash,
  arrow = false,
  opacity = 1,
}: {
  pts: readonly Pt[];
  color?: string;
  width?: number;
  dash?: string;
  arrow?: boolean;
  opacity?: number;
}) {
  if (pts.length < 2) return null;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
  const [ax, ay] = pts[pts.length - 2];
  const [bx, by] = pts[pts.length - 1];
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const hx = bx - ux * 8;
  const hy = by - uy * 8;
  return (
    <g opacity={opacity} pointerEvents="none">
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" />
      {arrow && <path d={`M${bx},${by}L${hx - uy * 4},${hy + ux * 4}L${hx + uy * 4},${hy - ux * 4}Z`} fill={color} />}
    </g>
  );
}

/** A row of queued requests drawn as dots growing from (x, y) in direction dir (−1 = left). */
export function QueueDots({
  x,
  y,
  n,
  max = 10,
  dir = -1,
  color = C.blue,
  gap = 9,
  r = 3.4,
}: {
  x: number;
  y: number;
  n: number;
  max?: number;
  dir?: -1 | 1;
  color?: string;
  gap?: number;
  r?: number;
}) {
  const shown = Math.min(n, max);
  return (
    <g pointerEvents="none">
      {Array.from({ length: shown }, (_, i) => (
        <circle key={i} cx={x + dir * (i * gap + r + 2)} cy={y} r={r} fill={color} opacity={0.85} stroke="#fff" strokeWidth={1} />
      ))}
      {n > max && (
        <text x={x + dir * (shown * gap + 8)} y={y + 3.5} textAnchor={dir < 0 ? "end" : "start"} fontSize={10} fontWeight={700} fill={C.red}>
          +{n - max}
        </text>
      )}
    </g>
  );
}

/** Responsive SVG canvas with a dotted background. */
export function ArchCanvas({
  width,
  height,
  ariaLabel,
  children,
  grid = true,
  className = "",
}: {
  width: number;
  height: number;
  ariaLabel: string;
  children: ReactNode;
  grid?: boolean;
  className?: string;
}) {
  const pid = `dots${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className={`block h-auto w-full select-none ${className}`} style={{ fontVariantNumeric: "tabular-nums" }}>
        {grid && (
          <>
            <defs>
              <pattern id={pid} width={18} height={18} patternUnits="userSpaceOnUse">
                <circle cx={1.2} cy={1.2} r={1} fill="#e4e4e7" />
              </pattern>
            </defs>
            <rect x={0} y={0} width={width} height={height} rx={12} fill={`url(#${pid})`} />
          </>
        )}
        {children}
      </svg>
    </div>
  );
}

/** Plain SVG text helper with a white halo. */
export function CanvasText({
  x,
  y,
  children,
  anchor = "middle",
  size = 11,
  weight = 500,
  color = C.muted,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  size?: number;
  weight?: number;
  color?: string;
}) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={weight} fill={color} paintOrder="stroke" stroke="#fff" strokeWidth={3} strokeLinejoin="round" pointerEvents="none">
      {children}
    </text>
  );
}

// ------------------------------------------------------------------
// Live metric displays (HTML)
// ------------------------------------------------------------------

/** Labelled horizontal meter, 0..1 (values above 1 show as an overflowing red bar). */
export function Meter({ label, u, text, color }: { label: ReactNode; u: number; text?: ReactNode; color?: string }) {
  const f = Math.max(0, Math.min(1, u));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className="font-medium text-zinc-600">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-zinc-900">{text ?? `${Math.round(u * 100)}%`}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-200">
        <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${f * 100}%`, background: color ?? loadColor(u) }} />
      </div>
    </div>
  );
}

/** Tiny time-series chart. Values are plotted left (old) to right (new) against [0, yMax]. */
export function MiniChart({
  series,
  yMax,
  height = 70,
  refLine,
  label,
  right,
}: {
  series: { values: readonly number[]; color: string; dash?: boolean }[];
  yMax: number;
  height?: number;
  refLine?: { y: number; label: string };
  label?: ReactNode;
  right?: ReactNode;
}) {
  const W = 300;
  const H = height;
  const n = Math.max(2, ...series.map((s) => s.values.length));
  const px = (i: number) => (i / (n - 1)) * W;
  const py = (v: number) => H - 3 - (Math.min(v, yMax * 1.04) / yMax) * (H - 8);
  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
      {(label || right) && (
        <div className="mb-1 flex items-baseline justify-between gap-2 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
          <span>{label}</span>
          <span className="normal-case tracking-normal">{right}</span>
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block w-full" style={{ height: H }} aria-hidden>
        {refLine && (
          <line x1={0} x2={W} y1={py(refLine.y)} y2={py(refLine.y)} stroke={C.red} strokeDasharray="4 4" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.7} />
        )}
        {series.map((s, k) =>
          s.values.length > 1 ? (
            <path
              key={k}
              d={s.values.map((v, i) => `${i ? "L" : "M"}${px(i + n - s.values.length).toFixed(1)},${py(v).toFixed(1)}`).join("")}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dash ? "4 3" : undefined}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          ) : null,
        )}
      </svg>
      {refLine && <div className="mt-0.5 text-right text-[10.5px] text-red-500">{refLine.label}</div>}
    </div>
  );
}

// ------------------------------------------------------------------
// Running simulations only while visible
// ------------------------------------------------------------------

/** True while the element is on screen (state is set from the observer callback). */
export function useInView(ref: RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

const RM_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeRM(cb: () => void) {
  const mq = window.matchMedia(RM_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeRM,
    () => window.matchMedia(RM_QUERY).matches,
    () => false,
  );
}

/**
 * Play/pause state for a live simulation. It autoplays while on screen (unless the user prefers
 * reduced motion) and the user can pause or resume it.
 */
export function useLiveSim(ref: RefObject<Element | null>) {
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reduced;
  return { running: inView && playing, playing, setPlaying: setChoice };
}

/** A compact play / pause toggle for live simulations. */
export function PlayPause({ playing, onChange }: { playing: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!playing)}
      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-zinc-700 shadow-xs hover:bg-zinc-50"
      aria-label={playing ? "Pause simulation" : "Play simulation"}
    >
      {playing ? (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <rect x="2" y="1.5" width="3" height="9" rx="1" fill="currentColor" />
          <rect x="7" y="1.5" width="3" height="9" rx="1" fill="currentColor" />
        </svg>
      ) : (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <path d="M3 1.5v9l7.5-4.5z" fill="currentColor" />
        </svg>
      )}
      {playing ? "Pause" : "Play"}
    </button>
  );
}

/** Exponentially weighted moving average step with time constant tau (seconds). */
export function ewma(prev: number, sample: number, dt: number, tau: number): number {
  const k = 1 - Math.exp(-dt / tau);
  return prev + (sample - prev) * k;
}

/** 32-bit FNV-1a hash of a string (deterministic, good enough for teaching visuals). */
export function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Final avalanche (from murmur3's fmix32) so similar strings spread around the ring.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
