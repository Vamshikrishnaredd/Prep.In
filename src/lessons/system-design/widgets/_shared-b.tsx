"use client";

// Shared building blocks for the system-design lessons in part B (queues, rate limiting, CAP,
// URL shortener, ML systems): an SVG "architecture canvas" with boxes, edges and message dots
// that fly along the edges, plus small live-metric helpers.
//
//   <ArchCanvas width={720} height={260} nodes={nodes} edges={edges} packets={dots} ariaLabel="...">
//     {(g) => <circle cx={g.node("queue").x} ... />}   // optional custom overlay
//   </ArchCanvas>
//
// Coordinates are SVG units; the SVG scales to the container width. Nodes are positioned by center.

import { useEffect, useId, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { C } from "@/components/viz/colors";

// ------------------------------------------------------------------
// Types
// ------------------------------------------------------------------

export type NodeKind =
  | "client"
  | "service"
  | "lb"
  | "gateway"
  | "queue"
  | "db"
  | "cache"
  | "worker"
  | "store"
  | "model"
  | "monitor"
  | "plain";

export type Tone = "normal" | "active" | "ok" | "warn" | "bad" | "dim";

export type ArchNode = {
  id: string;
  /** Center, in SVG units. */
  x: number;
  y: number;
  w?: number;
  h?: number;
  label: string;
  sub?: string;
  kind?: NodeKind;
  /** Accent color (icon, top bar, active ring). */
  color?: string;
  tone?: Tone;
  /** Small pill on the top-right corner (e.g. a count). */
  badge?: string;
  badgeColor?: string;
  /** 0..1 fill level drawn inside the box (queues, buckets, disks). */
  level?: number;
  levelColor?: string;
};

export type ArchEdge = {
  from: string;
  to: string;
  label?: string;
  /** Perpendicular bend in SVG units (positive bends to the left of the from→to direction). */
  curve?: number;
  dashed?: boolean;
  tone?: "normal" | "active" | "cut" | "dim";
  color?: string;
  /** Arrowhead at the target end (default true). */
  arrow?: boolean;
  /** Arrowheads at both ends. */
  both?: boolean;
  /** Identifier passed to onEdgeClick. */
  id?: string;
};

export type Packet = {
  id: string | number;
  from: string;
  to: string;
  /** Progress along the edge, 0..1. */
  t: number;
  color: string;
  r?: number;
  label?: string;
  /** Bend to use when no edge connects from and to. */
  curve?: number;
  shape?: "dot" | "square" | "diamond";
  opacity?: number;
};

type Pt = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };

export const NODE_W = 112;
export const NODE_H = 46;

// ------------------------------------------------------------------
// Geometry (pure, exported so widgets can place their own decorations)
// ------------------------------------------------------------------

function boxOf(n: ArchNode): Box {
  return { x: n.x, y: n.y, w: n.w ?? NODE_W, h: n.h ?? NODE_H };
}

/** Point where the ray from the box center towards `toward` leaves the box (plus a small gap). */
function borderPoint(b: Box, toward: Pt, gap = 3): Pt {
  const dx = toward.x - b.x;
  const dy = toward.y - b.y;
  if (dx === 0 && dy === 0) return { x: b.x, y: b.y };
  const hw = b.w / 2 + gap;
  const hh = b.h / 2 + gap;
  const k = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  return { x: b.x + dx * k, y: b.y + dy * k };
}

export type EdgeGeom = { p0: Pt; c: Pt; p1: Pt; at: (t: number) => Pt; tangent: (t: number) => Pt; d: string; mid: Pt };

/** Geometry of a (possibly curved) edge between two boxes, as a quadratic Bézier. */
export function edgeGeom(a: Box, b: Box, curve = 0): EdgeGeom {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = -(b.y - a.y) / len;
  const ny = (b.x - a.x) / len;
  const c = { x: mx + nx * curve, y: my + ny * curve };
  const p0 = borderPoint(a, curve ? c : b);
  const p1 = borderPoint(b, curve ? c : a);
  const at = (t: number): Pt => {
    const u = 1 - t;
    return { x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y };
  };
  const tangent = (t: number): Pt => ({ x: 2 * (1 - t) * (c.x - p0.x) + 2 * t * (p1.x - c.x), y: 2 * (1 - t) * (c.y - p0.y) + 2 * t * (p1.y - c.y) });
  const d = curve ? `M${p0.x},${p0.y} Q${c.x},${c.y} ${p1.x},${p1.y}` : `M${p0.x},${p0.y} L${p1.x},${p1.y}`;
  return { p0, c, p1, at, tangent, d, mid: at(0.5) };
}

export type CanvasGeom = {
  /** Box of a node (center x, y and size). */
  node: (id: string) => Box;
  /** Point at progress t along the edge from → to (uses the edge's bend if it exists). */
  point: (from: string, to: string, t: number, curve?: number) => Pt;
};

function makeGeom(nodes: readonly ArchNode[], edges: readonly ArchEdge[]): CanvasGeom {
  const byId = new Map(nodes.map((n) => [n.id, boxOf(n)]));
  const bend = new Map<string, number>();
  for (const e of edges) {
    bend.set(`${e.from}>${e.to}`, e.curve ?? 0);
    if (!bend.has(`${e.to}>${e.from}`)) bend.set(`${e.to}>${e.from}`, -(e.curve ?? 0));
  }
  const node = (id: string) => byId.get(id) ?? { x: 0, y: 0, w: 0, h: 0 };
  return {
    node,
    point: (from, to, t, curve) => edgeGeom(node(from), node(to), bend.get(`${from}>${to}`) ?? curve ?? 0).at(Math.max(0, Math.min(1, t))),
  };
}

// ------------------------------------------------------------------
// Icons (16 × 16, stroked)
// ------------------------------------------------------------------

const ICON: Partial<Record<NodeKind, string>> = {
  client: "M3 3.5h10v7H3z M1 13h14",
  service: "M2 2.5h12v4.5H2z M2 9h12v4.5H2z M4.5 4.75h.5 M4.5 11.25h.5",
  lb: "M1.5 8h5 M6.5 8l7-4.5 M6.5 8h7 M6.5 8l7 4.5",
  gateway: "M8 1.5l5.5 2v4c0 3.5-2.4 5.6-5.5 7-3.1-1.4-5.5-3.5-5.5-7v-4z",
  cache: "M9.5 1L3 9h4.5l-1 6L13 7H8.5z",
  worker: "M8 5a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M8 1v2 M8 13v2 M1 8h2 M13 8h2 M3 3l1.4 1.4 M11.6 11.6L13 13 M3 13l1.4-1.4 M11.6 4.4L13 3",
  store: "M1.5 4h4.5l1.5 2h7v7.5h-13z",
  model: "M8 1.5l1.6 4.4 4.4 1.6-4.4 1.6L8 13.5l-1.6-4.4L2 7.5l4.4-1.6z",
  monitor: "M1.5 14h13 M2.5 11l3.5-4 3 2.5 4.5-6",
  db: "M2.5 3.5c0-1.2 2.5-2 5.5-2s5.5.8 5.5 2v9c0 1.2-2.5 2-5.5 2s-5.5-.8-5.5-2z M2.5 3.5c0 1.2 2.5 2 5.5 2s5.5-.8 5.5-2",
};

const TONE_STROKE: Record<Tone, string | null> = {
  normal: null,
  active: null,
  ok: C.green,
  warn: C.yellow,
  bad: C.red,
  dim: null,
};

const TONE_FILL: Record<Tone, string> = {
  normal: "#ffffff",
  active: "#ffffff",
  ok: "#f0fbf3",
  warn: "#fff8e6",
  bad: "#fff1f1",
  dim: "#fafafa",
};

// ------------------------------------------------------------------
// Node + edge renderers
// ------------------------------------------------------------------

function NodeShape({ n, uid, onClick }: { n: ArchNode; uid: string; onClick?: (id: string) => void }) {
  const b = boxOf(n);
  const kind = n.kind ?? "service";
  const tone = n.tone ?? "normal";
  const accent = n.color ?? C.indigo;
  const stroke = TONE_STROKE[tone] ?? (tone === "active" ? accent : "#d4d4d8");
  const sw = tone === "normal" || tone === "dim" ? 1.25 : 2;
  const fill = TONE_FILL[tone];
  const x0 = b.x - b.w / 2;
  const y0 = b.y - b.h / 2;
  const glow = tone === "active" || tone === "bad" ? { filter: `drop-shadow(0 0 6px ${tone === "bad" ? C.red : accent}55)` } : undefined;
  const clickable = Boolean(onClick);
  const a11y = clickable
    ? {
        role: "button" as const,
        tabIndex: 0,
        "aria-label": `${n.label}${n.sub ? ` (${n.sub})` : ""}`,
        onClick: () => onClick?.(n.id),
        onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick?.(n.id);
          }
        },
        style: { cursor: "pointer", outline: "none", ...glow },
      }
    : { style: glow };

  const badge = n.badge ? (
    <g>
      <rect
        x={x0 + b.w - 6 - Math.max(18, n.badge.length * 6.4 + 8)}
        y={y0 - 9}
        width={Math.max(18, n.badge.length * 6.4 + 8)}
        height={17}
        rx={8.5}
        fill={n.badgeColor ?? accent}
        stroke="#fff"
        strokeWidth={1.5}
      />
      <text x={x0 + b.w - 6 - Math.max(18, n.badge.length * 6.4 + 8) / 2} y={y0 + 3.5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#fff">
        {n.badge}
      </text>
    </g>
  ) : null;

  const levelRect =
    n.level !== undefined && n.level > 0 ? (
      <rect
        x={x0 + 3}
        y={y0 + 3 + (b.h - 6) * (1 - Math.min(1, n.level))}
        width={b.w - 6}
        height={(b.h - 6) * Math.min(1, n.level)}
        rx={5}
        fill={n.levelColor ?? accent}
        opacity={0.16}
        style={{ transition: "y 200ms ease, height 200ms ease" }}
      />
    ) : null;

  if (kind === "queue") {
    // A pipe with slots; label above, sub below. Widgets usually draw messages inside it.
    const slots = Math.max(0, Math.floor(b.w / 18) - 1);
    return (
      <g opacity={tone === "dim" ? 0.45 : 1} {...a11y}>
        <rect x={x0} y={y0} width={b.w} height={b.h} rx={9} fill={tone === "normal" ? "#fafafa" : fill} stroke={stroke} strokeWidth={sw} style={{ transition: "stroke 200ms, fill 200ms" }} />
        {n.level !== undefined && n.level > 0 && (
          <rect
            x={x0 + 2}
            y={y0 + 2}
            width={(b.w - 4) * Math.min(1, n.level)}
            height={b.h - 4}
            rx={7}
            fill={n.levelColor ?? accent}
            opacity={0.14}
            style={{ transition: "width 200ms ease" }}
          />
        )}
        {Array.from({ length: slots }, (_, i) => (
          <line key={i} x1={x0 + (b.w * (i + 1)) / (slots + 1)} x2={x0 + (b.w * (i + 1)) / (slots + 1)} y1={y0 + 6} y2={y0 + b.h - 6} stroke="#ececf0" strokeWidth={1} />
        ))}
        <text x={b.x} y={y0 - 7} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={C.ink}>
          {n.label}
        </text>
        {n.sub && (
          <text x={b.x} y={y0 + b.h + 13} textAnchor="middle" fontSize={10.5} fill={C.muted}>
            {n.sub}
          </text>
        )}
        {badge}
      </g>
    );
  }

  if (kind === "db") {
    const ry = Math.min(7, b.h / 6);
    const top = y0 + ry;
    const bot = y0 + b.h - ry;
    return (
      <g opacity={tone === "dim" ? 0.45 : 1} {...a11y}>
        <path
          d={`M${x0},${top} A${b.w / 2},${ry} 0 0 1 ${x0 + b.w},${top} V${bot} A${b.w / 2},${ry} 0 0 1 ${x0},${bot} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          style={{ transition: "stroke 200ms, fill 200ms" }}
        />
        {levelRect}
        <path d={`M${x0},${top} A${b.w / 2},${ry} 0 0 0 ${x0 + b.w},${top}`} fill="none" stroke={stroke} strokeWidth={sw} />
        <path d={`M${x0 + 1},${top} A${b.w / 2 - 1},${ry} 0 0 1 ${x0 + b.w - 1},${top}`} fill="none" stroke={accent} strokeWidth={2.5} opacity={0.85} />
        <text x={b.x} y={b.y + (n.sub ? 3 : 7)} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.ink}>
          {n.label}
        </text>
        {n.sub && (
          <text x={b.x} y={b.y + 16} textAnchor="middle" fontSize={10} fill={C.muted}>
            {n.sub}
          </text>
        )}
        {badge}
      </g>
    );
  }

  const icon = kind === "plain" ? undefined : ICON[kind];
  const withIcon = Boolean(icon) && b.w >= 92;
  const tx = withIcon ? x0 + 31 : b.x;
  const anchor = withIcon ? "start" : "middle";
  return (
    <g opacity={tone === "dim" ? 0.45 : 1} {...a11y}>
      <rect x={x0} y={y0} width={b.w} height={b.h} rx={10} fill={fill} stroke={stroke} strokeWidth={sw} style={{ transition: "stroke 200ms, fill 200ms" }} filter={`url(#${uid}-sh)`} />
      {levelRect}
      <path d={`M${x0 + 10},${y0 + 0.6} H${x0 + b.w - 10}`} stroke={accent} strokeWidth={3} strokeLinecap="round" opacity={0.9} />
      {withIcon && (
        <path
          d={icon}
          transform={`translate(${x0 + 9} ${b.y - 8})`}
          fill="none"
          stroke={accent}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <text x={tx} y={b.y + (n.sub ? -1.5 : 4.5)} textAnchor={anchor} fontSize={12.5} fontWeight={600} fill={C.ink}>
        {n.label}
      </text>
      {n.sub && (
        <text x={tx} y={b.y + 12.5} textAnchor={anchor} fontSize={10.5} fill={C.muted}>
          {n.sub}
        </text>
      )}
      {badge}
    </g>
  );
}

function arrowHead(tip: Pt, dir: Pt, size = 8): string {
  const len = Math.hypot(dir.x, dir.y) || 1;
  const ux = dir.x / len;
  const uy = dir.y / len;
  const bx = tip.x - ux * size;
  const by = tip.y - uy * size;
  const w = size * 0.55;
  return `M${tip.x},${tip.y} L${bx - uy * w},${by + ux * w} L${bx + uy * w},${by - ux * w} Z`;
}

function EdgeShape({ e, g, onClick }: { e: ArchEdge; g: EdgeGeom; onClick?: (e: ArchEdge) => void }) {
  const tone = e.tone ?? "normal";
  const color = tone === "cut" ? C.red : tone === "active" ? (e.color ?? C.indigo) : (e.color ?? "#b4b4bd");
  const width = tone === "active" ? 2.2 : 1.6;
  const dash = tone === "cut" ? "5 5" : e.dashed ? "5 4" : undefined;
  const opacity = tone === "dim" ? 0.35 : 1;
  const showArrow = e.arrow ?? true;
  const label = e.label ? (
    <text x={g.mid.x} y={g.mid.y - 6} textAnchor="middle" fontSize={10.5} fontWeight={500} fill={tone === "cut" ? C.red : C.text} paintOrder="stroke" stroke="#fff" strokeWidth={4} strokeLinejoin="round">
      {e.label}
    </text>
  ) : null;
  return (
    <g opacity={opacity}>
      <path d={g.d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" className={tone === "active" && !e.dashed ? "sdb-flow" : undefined} />
      {showArrow && tone !== "cut" && <path d={arrowHead(g.p1, g.tangent(1))} fill={color} />}
      {e.both && tone !== "cut" && <path d={arrowHead(g.p0, { x: -g.tangent(0).x, y: -g.tangent(0).y })} fill={color} />}
      {tone === "cut" && (
        <g>
          <circle cx={g.mid.x} cy={g.mid.y} r={9} fill="#fff" stroke={C.red} strokeWidth={1.6} />
          <path d={`M${g.mid.x - 4},${g.mid.y - 4} L${g.mid.x + 4},${g.mid.y + 4} M${g.mid.x + 4},${g.mid.y - 4} L${g.mid.x - 4},${g.mid.y + 4}`} stroke={C.red} strokeWidth={2} strokeLinecap="round" />
        </g>
      )}
      {label}
      {onClick && (
        <path
          d={g.d}
          fill="none"
          stroke="transparent"
          strokeWidth={18}
          role="button"
          tabIndex={0}
          aria-label={`Link ${e.from} to ${e.to}${tone === "cut" ? " (cut)" : ""}`}
          style={{ cursor: "pointer", outline: "none" }}
          onClick={() => onClick(e)}
          onKeyDown={(ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              onClick(e);
            }
          }}
        />
      )}
    </g>
  );
}

function PacketShape({ p, at }: { p: Packet; at: Pt }) {
  const r = p.r ?? 5.5;
  const common = { fill: p.color, stroke: "#fff", strokeWidth: 1.5 };
  return (
    <g opacity={p.opacity ?? 1}>
      {p.shape === "square" ? (
        <rect x={at.x - r} y={at.y - r} width={2 * r} height={2 * r} rx={2.5} {...common} />
      ) : p.shape === "diamond" ? (
        <path d={`M${at.x},${at.y - r * 1.25} L${at.x + r * 1.25},${at.y} L${at.x},${at.y + r * 1.25} L${at.x - r * 1.25},${at.y} Z`} {...common} />
      ) : (
        <circle cx={at.x} cy={at.y} r={r} {...common} />
      )}
      {p.label && (
        <text x={at.x} y={at.y + 3.3} textAnchor="middle" fontSize={Math.min(10, r * 1.3)} fontWeight={700} fill="#fff">
          {p.label}
        </text>
      )}
    </g>
  );
}

// ------------------------------------------------------------------
// The canvas
// ------------------------------------------------------------------

export function ArchCanvas({
  width,
  height,
  nodes,
  edges = [],
  packets = [],
  ariaLabel,
  onNodeClick,
  onEdgeClick,
  background,
  children,
  className = "",
}: {
  width: number;
  height: number;
  nodes: readonly ArchNode[];
  edges?: readonly ArchEdge[];
  packets?: readonly Packet[];
  ariaLabel: string;
  onNodeClick?: (id: string) => void;
  onEdgeClick?: (e: ArchEdge) => void;
  /** Drawn under the edges (zones, region boxes). */
  background?: (g: CanvasGeom) => ReactNode;
  /** Drawn on top of everything (queued messages, labels, effects). */
  children?: (g: CanvasGeom) => ReactNode;
  className?: string;
}) {
  const uid = `ac${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const geom = makeGeom(nodes, edges);
  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className={`block h-auto w-full select-none ${className}`} style={{ fontVariantNumeric: "tabular-nums" }}>
        <defs>
          <filter id={`${uid}-sh`} x="-10%" y="-20%" width="120%" height="150%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.2" floodColor="#18181b" floodOpacity="0.08" />
          </filter>
          <style>{`.sdb-flow{stroke-dasharray:6 5;animation:sdb-march 0.9s linear infinite}@keyframes sdb-march{to{stroke-dashoffset:-11}}@media (prefers-reduced-motion: reduce){.sdb-flow{animation:none}}`}</style>
        </defs>
        {background?.(geom)}
        {edges.map((e, i) => (
          <EdgeShape key={e.id ?? `${e.from}-${e.to}-${i}`} e={e} g={edgeGeom(geom.node(e.from), geom.node(e.to), e.curve ?? 0)} onClick={onEdgeClick} />
        ))}
        {nodes.map((n) => (
          <NodeShape key={n.id} n={n} uid={uid} onClick={onNodeClick} />
        ))}
        {packets.map((p) => (
          <PacketShape key={p.id} p={p} at={geom.point(p.from, p.to, p.t, p.curve)} />
        ))}
        {children?.(geom)}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------
// Flights: messages in transit, advanced by a pure function inside rAF callbacks.
// ------------------------------------------------------------------

export type Flight<P = undefined> = {
  id: number;
  from: string;
  to: string;
  /** Progress 0..1. */
  t: number;
  /** Seconds to traverse the edge. */
  dur: number;
  color: string;
  label?: string;
  shape?: Packet["shape"];
  r?: number;
  payload: P;
};

/** Advance every flight by dt seconds. Returns the ones still moving and the ones that arrived. Pure. */
export function advanceFlights<P>(flights: readonly Flight<P>[], dt: number): { moving: Flight<P>[]; arrived: Flight<P>[] } {
  const moving: Flight<P>[] = [];
  const arrived: Flight<P>[] = [];
  for (const f of flights) {
    const t = f.t + dt / f.dur;
    if (t >= 1) arrived.push({ ...f, t: 1 });
    else moving.push({ ...f, t });
  }
  return { moving, arrived };
}

/** Flights → canvas packets (with an ease-in-out so dots accelerate and settle). */
export function flightsToPackets<P>(flights: readonly Flight<P>[]): Packet[] {
  return flights.map((f) => {
    const t = Math.max(0, Math.min(1, f.t));
    return {
      id: f.id,
      from: f.from,
      to: f.to,
      t: t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,
      color: f.color,
      label: f.label,
      shape: f.shape,
      r: f.r,
    };
  });
}

// ------------------------------------------------------------------
// Visibility: run animations only while on screen (and never under reduced motion).
// ------------------------------------------------------------------

/** Whether the element behind `ref` is on screen. `reduced` is true if the user prefers reduced motion. */
export function useInView(ref: RefObject<Element | null>) {
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      setReduced(mq.matches);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return { visible, reduced };
}

/**
 * Autoplay that starts when the element behind `ref` scrolls into view (unless the user prefers reduced
 * motion) and pauses off screen. `on` is the play/pause choice; `running` is what drives the loop.
 *
 *   const box = useRef<HTMLDivElement>(null);
 *   const { running, on, toggle } = useAutoPlay(box);
 *   ... <div ref={box}> ...
 */
export function useAutoPlay(ref: RefObject<Element | null>) {
  const { visible, reduced } = useInView(ref);
  const [choice, setChoice] = useState<boolean | null>(null);
  const on = choice ?? !reduced;
  return { running: visible && on, on, toggle: () => setChoice(!on), setOn: (v: boolean) => setChoice(v) };
}

// ------------------------------------------------------------------
// Live metric helpers
// ------------------------------------------------------------------

/** Tiny line chart of the most recent values (e.g. queue depth over time). */
export function Spark({
  values,
  max,
  color = C.blue,
  height = 48,
  width = 240,
  threshold,
  thresholdLabel,
  label,
  fill = true,
}: {
  values: readonly number[];
  max?: number;
  color?: string;
  height?: number;
  width?: number;
  threshold?: number;
  thresholdLabel?: string;
  label?: ReactNode;
  fill?: boolean;
}) {
  const top = Math.max(max ?? 0, ...values, threshold ?? 0, 1e-9);
  const n = Math.max(2, values.length);
  const px = (i: number) => 2 + ((width - 4) * i) / (n - 1);
  const py = (v: number) => height - 3 - ((height - 8) * Math.max(0, v)) / top;
  const d = values.map((v, i) => `${i ? "L" : "M"}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join("");
  return (
    <div className="min-w-0">
      {label && <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</div>}
      <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full rounded-lg bg-white ring-1 ring-zinc-200" role="img" aria-label="Recent values">
        {threshold !== undefined && (
          <g>
            <line x1={0} x2={width} y1={py(threshold)} y2={py(threshold)} stroke={C.red} strokeDasharray="4 3" strokeWidth={1} />
            {thresholdLabel && (
              <text x={width - 4} y={py(threshold) - 3} textAnchor="end" fontSize={9.5} fill={C.red}>
                {thresholdLabel}
              </text>
            )}
          </g>
        )}
        {values.length > 1 && fill && <path d={`${d}L${px(values.length - 1)},${height}L${px(0)},${height}Z`} fill={color} opacity={0.12} />}
        {values.length > 1 && <path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />}
      </svg>
    </div>
  );
}

/** Horizontal meter: value out of max with an optional warning threshold. */
export function Meter({
  label,
  value,
  max,
  color = C.blue,
  display,
  warnAt,
}: {
  label: ReactNode;
  value: number;
  max: number;
  color?: string;
  display?: ReactNode;
  /** Fraction of max above which the bar turns red. */
  warnAt?: number;
}) {
  const f = Math.max(0, Math.min(1, value / max));
  const hot = warnAt !== undefined && f >= warnAt;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className="font-medium text-zinc-600">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-zinc-900">{display ?? value}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-zinc-200">
        <div className="h-full rounded-full transition-[width,background-color] duration-200" style={{ width: `${f * 100}%`, background: hot ? C.red : color }} />
      </div>
    </div>
  );
}

/** Small colored status chip. */
export function Chip({ children, color = C.muted, solid = false }: { children: ReactNode; color?: string; solid?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={solid ? { background: color, color: "#fff" } : { background: `${color}1a`, color, boxShadow: `inset 0 0 0 1px ${color}40` }}
    >
      {children}
    </span>
  );
}

/** Scrolling event log, newest first. */
export function EventLog({ items, empty = "Nothing yet.", height = "h-36" }: { items: readonly { id: number | string; text: ReactNode; color?: string }[]; empty?: ReactNode; height?: "h-28" | "h-36" | "h-44" | "h-56" }) {
  return (
    <div className={`${height} overflow-y-auto rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12.5px] leading-relaxed`}>
      {items.length === 0 ? (
        <div className="text-zinc-400">{empty}</div>
      ) : (
        <ul className="space-y-1">
          {items.map((it) => (
            <li key={it.id} className="pi-pop flex items-start gap-2">
              <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: it.color ?? C.faint }} />
              <span className="min-w-0 text-zinc-700">{it.text}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
