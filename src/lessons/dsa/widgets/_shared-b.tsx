"use client";

// Shared visuals for the DSA lessons in part B (sorting, trees, heaps, graphs, shortest paths,
// recursion, DP): code with a moving highlight, stack/queue chips, animated bar arrays, array
// cells, binary trees with gliding nodes, graphs with weighted/directed edges, and paintable grids.

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C, mix, textOn } from "@/components/viz/colors";

// ------------------------------------------------------------------
// Status colors used consistently across the part-B lessons.
// ------------------------------------------------------------------

export const ROLE = {
  idle: "#9dc8f7",
  compare: C.yellow,
  swap: C.red,
  done: C.aqua,
  pivot: C.violet,
  active: C.orange,
  path: C.blue,
} as const;

export const tint = (color: string, t = 0.82) => mix(color, "#ffffff", t);

// ------------------------------------------------------------------
// Python code panel with the current line(s) highlighted.
// ------------------------------------------------------------------

const PY_TOKEN =
  /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(\d+(?:\.\d+)?)\b|\b(def|return|for|in|if|elif|else|while|import|from|as|class|lambda|and|or|not|is|None|True|False|yield|with|pass|break|continue|nonlocal|global)\b|\b(len|range|min|max|print|float|sorted|set|dict|list|deque|enumerate|zip|sum|abs|any|all|heapq|self)\b/g;

function pyLine(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(PY_TOKEN)) {
    const i = m.index ?? 0;
    if (i > last) out.push(line.slice(last, i));
    const cls = m[1]
      ? "text-zinc-400 italic"
      : m[2]
        ? "text-emerald-700"
        : m[3]
          ? "text-orange-700"
          : m[4]
            ? "font-medium text-violet-700"
            : "text-sky-700";
    out.push(
      <span key={i} className={cls}>
        {m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/** 1-based line number of the first line containing `needle` (code trimmed like CodeTrace). */
export function lineOf(code: string, needle: string): number {
  return code.replace(/^\n+|\s+$/g, "").split("\n").findIndex((l) => l.includes(needle)) + 1;
}

export function CodeTrace({
  code,
  line,
  title,
  className = "",
}: {
  code: string;
  /** 1-based line(s) to highlight. */
  line?: number | readonly number[];
  title?: ReactNode;
  className?: string;
}) {
  const lines = code.replace(/^\n+|\s+$/g, "").split("\n");
  const on = new Set<number>(typeof line === "number" ? [line] : (line ?? []));
  return (
    <div className={`overflow-hidden rounded-xl border border-zinc-200 bg-white ${className}`}>
      {title && (
        <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/80 px-3 py-1.5 text-[11px] font-medium text-zinc-500">
          <span>{title}</span>
          <span className="font-mono uppercase tracking-wider text-zinc-400">py</span>
        </div>
      )}
      <pre className="overflow-x-auto py-2 font-mono text-[11.5px] leading-[1.3rem]">
        <code className="grid min-w-max grid-cols-[auto_1fr]">
          {lines.map((l, i) => {
            const a = on.has(i + 1);
            return (
              <span key={i} className="contents">
                <span
                  className={`select-none pl-3 pr-2.5 text-right transition-colors duration-150 ${
                    a ? "bg-indigo-100 font-semibold text-indigo-600 shadow-[inset_3px_0_0_#4f46e5]" : "text-zinc-300"
                  }`}
                >
                  {i + 1}
                </span>
                <span className={`pr-4 text-zinc-800 transition-colors duration-150 ${a ? "bg-indigo-100" : ""}`}>{l ? pyLine(l) : " "}</span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

// ------------------------------------------------------------------
// Chips for stacks, queues, priority queues and output sequences.
// ------------------------------------------------------------------

export type Chip = { key: string | number; label: ReactNode; color?: string; struck?: boolean; strong?: boolean };

export function ChipList({
  title,
  items,
  dir = "row",
  empty = "empty",
  head,
  tail,
  max = 40,
  className = "",
}: {
  title?: ReactNode;
  items: readonly Chip[];
  dir?: "row" | "col";
  empty?: ReactNode;
  /** Label shown before the first item (e.g. "front", "top"). */
  head?: ReactNode;
  /** Label shown after the last item (e.g. "back"). */
  tail?: ReactNode;
  max?: number;
  className?: string;
}) {
  const shown = items.slice(0, max);
  const extra = items.length - shown.length;
  return (
    <div className={`min-w-0 rounded-xl border border-zinc-200 bg-white p-2.5 ${className}`}>
      {title && <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{title}</div>}
      <div className={`flex gap-1.5 ${dir === "col" ? "flex-col items-stretch" : "flex-wrap items-center"}`}>
        {items.length > 0 && head && <span className="text-[10.5px] font-medium uppercase tracking-wide text-zinc-400">{head}</span>}
        {items.length === 0 && <span className="text-xs italic text-zinc-400">{empty}</span>}
        {shown.map((it) => {
          const col = it.color ?? C.blue;
          return (
            <span
              key={it.key}
              className={`pi-pop inline-flex items-center justify-center rounded-md px-2 py-0.5 font-mono text-[12px] tabular-nums transition-colors duration-200 ${
                it.strong ? "font-bold" : "font-medium"
              } ${it.struck ? "line-through opacity-45" : ""}`}
              style={{ background: it.strong ? col : tint(col), color: it.strong ? textOn(col) : C.ink, boxShadow: `inset 0 0 0 1.5px ${col}` }}
            >
              {it.label}
            </span>
          );
        })}
        {extra > 0 && <span className="text-xs text-zinc-400">+{extra} more</span>}
        {items.length > 0 && tail && <span className="text-[10.5px] font-medium uppercase tracking-wide text-zinc-400">{tail}</span>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// Animated bar array. Bars carry a stable id, so reordering slides them.
// ------------------------------------------------------------------

export type BarItem = { id: number; v: number; tag?: ReactNode };

export function BarArray({
  items,
  max,
  color,
  height = 220,
  showValues,
  showIndex,
  range,
  marker,
  className = "",
}: {
  items: readonly BarItem[];
  max: number;
  /** Fill color for the bar at a given index. */
  color: (index: number, item: BarItem) => string;
  height?: number;
  showValues?: boolean;
  showIndex?: boolean;
  /** Highlight a sub-range [lo, hi] (inclusive) with a band behind the bars. */
  range?: readonly [number, number] | null;
  /** Small label under the bar at an index (e.g. "pivot", "i"). */
  marker?: (index: number) => ReactNode;
  className?: string;
}) {
  const n = items.length;
  const w = 100 / Math.max(1, n);
  const values = showValues ?? n <= 20;
  const idx = showIndex ?? n <= 20;
  const order = items.map((it, i) => ({ it, i })).sort((a, b) => a.it.id - b.it.id);
  return (
    <div className={className}>
      <div className="relative w-full" style={{ height }}>
        {range && (
          <div
            className="absolute inset-y-0 rounded-md bg-indigo-50 ring-1 ring-indigo-100 transition-all duration-200"
            style={{ left: `${range[0] * w}%`, width: `${(range[1] - range[0] + 1) * w}%` }}
          />
        )}
        {order.map(({ it, i }) => {
          const fill = color(i, it);
          return (
            <div
              key={it.id}
              className="absolute bottom-0 transition-[left,height] duration-200 ease-out"
              style={{ left: `${i * w}%`, width: `${w}%`, height: `${Math.max(2, (it.v / max) * 100)}%` }}
            >
              <div
                className="mx-[1.5px] flex h-full items-start justify-center rounded-t-[4px] transition-colors duration-150"
                style={{ background: fill }}
              >
                {values && (
                  <span className="mt-0.5 font-mono text-[10.5px] font-semibold tabular-nums" style={{ color: textOn(fill) }}>
                    {it.tag ?? it.v}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {(idx || marker) && (
        <div className="relative mt-1 h-4 w-full">
          {items.map((_, i) => (
            <div key={i} className="absolute text-center font-mono text-[10px] leading-4 text-zinc-400" style={{ left: `${i * w}%`, width: `${w}%` }}>
              {marker?.(i) ?? (idx ? i : null)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// A row of array cells with indices (heap arrays, DP rows, outputs).
// ------------------------------------------------------------------

export type CellLook = { bg?: string; ring?: string; color?: string; faded?: boolean; bold?: boolean };

export function ArrayCells({
  values,
  look,
  indices = true,
  size = "md",
  onHover,
  label,
  indexLabel,
}: {
  values: readonly ReactNode[];
  look?: (i: number) => CellLook | undefined;
  indices?: boolean;
  size?: "sm" | "md";
  onHover?: (i: number | null) => void;
  label?: ReactNode;
  indexLabel?: (i: number) => ReactNode;
}) {
  const box = size === "sm" ? "h-7 min-w-7 text-[11.5px]" : "h-9 min-w-9 text-[13px]";
  return (
    <div className="inline-flex max-w-full items-start gap-2 overflow-x-auto pb-1">
      {label && <div className="pt-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{label}</div>}
      <div className="flex gap-1">
        {values.map((v, i) => {
          const st = look?.(i);
          const bg = st?.bg ?? "#ffffff";
          return (
            <div key={i} className="flex flex-col items-center" onPointerEnter={() => onHover?.(i)} onPointerLeave={() => onHover?.(null)}>
              <div
                className={`flex items-center justify-center rounded-md px-1 font-mono tabular-nums transition-all duration-200 ${box} ${st?.bold ? "font-bold" : "font-medium"}`}
                style={{
                  background: bg,
                  color: st?.color ?? textOn(bg),
                  boxShadow: `inset 0 0 0 ${st?.ring ? 2 : 1}px ${st?.ring ?? "#d4d4d8"}`,
                  opacity: st?.faded ? 0.35 : 1,
                }}
              >
                {v}
              </div>
              {indices && <div className="mt-0.5 font-mono text-[10px] text-zinc-400">{indexLabel ? indexLabel(i) : i}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// Immutable binary search tree helpers (ids are stable across edits).
// ------------------------------------------------------------------

export type BstTree = { nodes: Record<number, BinNode>; root: number | null; next: number };

export const emptyTree = (): BstTree => ({ nodes: {}, root: null, next: 0 });

/** Insert a key (duplicates ignored). Returns the new tree, the visited path and the new id. */
export function bstInsert(t: BstTree, key: number): { tree: BstTree; path: number[]; id: number | null } {
  const nodes = { ...t.nodes };
  const path: number[] = [];
  const id = t.next;
  if (t.root === null) {
    nodes[id] = { id, key, left: null, right: null };
    return { tree: { nodes, root: id, next: id + 1 }, path, id };
  }
  let cur = t.root;
  for (;;) {
    path.push(cur);
    const nd = nodes[cur];
    if (key === nd.key) return { tree: t, path, id: null };
    const goLeft = key < nd.key;
    const child = goLeft ? nd.left : nd.right;
    if (child === null) {
      nodes[id] = { id, key, left: null, right: null };
      nodes[cur] = goLeft ? { ...nd, left: id } : { ...nd, right: id };
      return { tree: { nodes, root: t.root, next: id + 1 }, path, id };
    }
    cur = child;
  }
}

export function buildBst(keys: readonly number[]): BstTree {
  let t = emptyTree();
  for (const k of keys) t = bstInsert(t, k).tree;
  return t;
}

export function treeHeight(t: BstTree): number {
  const h = (id: number | null): number => (id === null ? -1 : 1 + Math.max(h(t.nodes[id].left), h(t.nodes[id].right)));
  return h(t.root);
}

export function idOfKey(t: BstTree, key: number): number | null {
  let cur = t.root;
  while (cur !== null) {
    const nd = t.nodes[cur];
    if (nd.key === key) return cur;
    cur = key < nd.key ? nd.left : nd.right;
  }
  return null;
}

// ------------------------------------------------------------------
// Smoothly tween a set of 2D positions keyed by id.
// ------------------------------------------------------------------

type PosMap = Record<string, readonly [number, number]>;

export function useTween(targets: PosMap, speed = 9): PosMap {
  const [cur, setCur] = useState<PosMap>(targets);
  const keys = Object.keys(targets);
  const moving = keys.some((k) => {
    const c = cur[k];
    const t = targets[k];
    return !c || Math.abs(c[0] - t[0]) > 0.4 || Math.abs(c[1] - t[1]) > 0.4;
  });
  useAnimationFrame(moving, (dt) => {
    const f = 1 - Math.exp(-dt * speed);
    setCur((prev) => {
      const next: Record<string, readonly [number, number]> = {};
      for (const k of Object.keys(targets)) {
        const t = targets[k];
        const p = prev[k];
        if (!p) {
          next[k] = t;
          continue;
        }
        const nx = p[0] + (t[0] - p[0]) * f;
        const ny = p[1] + (t[1] - p[1]) * f;
        next[k] = Math.abs(nx - t[0]) < 0.4 && Math.abs(ny - t[1]) < 0.4 ? t : [nx, ny];
      }
      return next;
    });
  });
  const out: Record<string, readonly [number, number]> = {};
  for (const k of keys) out[k] = cur[k] ?? targets[k];
  return out;
}

// ------------------------------------------------------------------
// Binary trees.
// ------------------------------------------------------------------

/** x in [0, 1] across the width, depth = level (0 = root). */
export type TreeNodeSpec = { id: number; label: ReactNode; x: number; depth: number };
export type TreeEdgeSpec = { from: number; to: number; side?: "L" | "R" };
export type NodeLook = { fill?: string; stroke?: string; text?: string; ring?: string; opacity?: number; dashed?: boolean; pop?: boolean };
export type LinkLook = { color?: string; width?: number; dash?: string; opacity?: number };
export type Badge = { text: ReactNode; color?: string; pos?: "above" | "below" | "left" | "right" };

/** Pointer-based binary tree: `left`/`right` hold child ids or null. */
export type BinNode = { id: number; key: number; left: number | null; right: number | null };

/** Layout by in-order rank (no overlaps, BST order reads left to right). */
export function layoutBinary(
  nodes: Record<number, BinNode>,
  root: number | null,
  label: (nd: BinNode) => ReactNode = (nd) => String(nd.key),
): { specs: TreeNodeSpec[]; edges: TreeEdgeSpec[]; depth: number } {
  const order: { id: number; depth: number }[] = [];
  const edges: TreeEdgeSpec[] = [];
  let maxDepth = 0;
  const walk = (id: number | null, d: number) => {
    if (id === null) return;
    const nd = nodes[id];
    maxDepth = Math.max(maxDepth, d);
    if (nd.left !== null) edges.push({ from: id, to: nd.left, side: "L" });
    walk(nd.left, d + 1);
    order.push({ id, depth: d });
    if (nd.right !== null) edges.push({ from: id, to: nd.right, side: "R" });
    walk(nd.right, d + 1);
  };
  walk(root, 0);
  const n = order.length;
  const specs = order.map((o, i) => ({ id: o.id, label: label(nodes[o.id]), x: n === 1 ? 0.5 : i / (n - 1), depth: o.depth }));
  return { specs, edges, depth: maxDepth };
}

/** Layout of a complete binary tree stored in an array (heaps): node i sits in its slot. */
export function layoutComplete(n: number, labels: readonly ReactNode[]): { specs: TreeNodeSpec[]; edges: TreeEdgeSpec[]; depth: number } {
  const specs: TreeNodeSpec[] = [];
  const edges: TreeEdgeSpec[] = [];
  let depth = 0;
  for (let i = 0; i < n; i++) {
    const d = Math.floor(Math.log2(i + 1));
    depth = Math.max(depth, d);
    const p = i - (2 ** d - 1);
    specs.push({ id: i, label: labels[i], x: (p + 0.5) / 2 ** d, depth: d });
    if (i > 0) edges.push({ from: (i - 1) >> 1, to: i, side: i % 2 === 1 ? "L" : "R" });
  }
  // Rescale x so the bottom level of a full tree spans the width.
  const levels = depth + 1;
  const half = 0.5 / 2 ** (levels - 1);
  for (const s of specs) s.x = (s.x - half) / (1 - 2 * half || 1);
  return { specs, edges, depth };
}

function TreeSvgInner({
  specs,
  edges,
  pos,
  r,
  look,
  linkLook,
  badge,
  onNodeClick,
  onNodeHover,
}: {
  specs: readonly TreeNodeSpec[];
  edges: readonly TreeEdgeSpec[];
  pos: PosMap;
  r: number;
  look?: (id: number) => NodeLook | undefined;
  linkLook?: (from: number, to: number) => LinkLook | undefined;
  badge?: (id: number) => Badge | undefined;
  onNodeClick?: (id: number) => void;
  onNodeHover?: (id: number | null) => void;
}) {
  return (
    <>
      {edges.map((e) => {
        const a = pos[e.from];
        const b = pos[e.to];
        if (!a || !b) return null;
        const st = linkLook?.(e.from, e.to);
        return (
          <line
            key={`${e.from}-${e.to}`}
            x1={a[0]}
            y1={a[1]}
            x2={b[0]}
            y2={b[1]}
            stroke={st?.color ?? "#d4d4d8"}
            strokeWidth={st?.width ?? 2}
            strokeDasharray={st?.dash}
            strokeOpacity={st?.opacity ?? 1}
            strokeLinecap="round"
            className="transition-[stroke,stroke-width] duration-200"
          />
        );
      })}
      {specs.map((nd) => {
        const p = pos[nd.id];
        if (!p) return null;
        const st = look?.(nd.id);
        const fill = st?.fill ?? "#ffffff";
        const bd = badge?.(nd.id);
        const bp = bd?.pos ?? "above";
        const bx = bp === "left" ? -r - 5 : bp === "right" ? r + 5 : 0;
        const by = bp === "above" ? -r - 7 : bp === "below" ? r + 14 : 4;
        return (
          <g
            key={nd.id}
            transform={`translate(${p[0]} ${p[1]})`}
            onClick={onNodeClick ? () => onNodeClick(nd.id) : undefined}
            onPointerEnter={onNodeHover ? () => onNodeHover(nd.id) : undefined}
            onPointerLeave={onNodeHover ? () => onNodeHover(null) : undefined}
            style={{ cursor: onNodeClick ? "pointer" : undefined }}
            opacity={st?.opacity ?? 1}
          >
            <g className={st?.pop ? "pi-pop" : undefined} style={{ transformOrigin: "0 0" }}>
              {st?.ring && <circle r={r + 5} fill="none" stroke={st.ring} strokeWidth={3} opacity={0.9} />}
              <circle
                r={r}
                fill={fill}
                stroke={st?.stroke ?? "#a1a1aa"}
                strokeWidth={2}
                strokeDasharray={st?.dashed ? "4 3" : undefined}
                className="transition-[fill,stroke] duration-200"
              />
              <text
                textAnchor="middle"
                dy="0.35em"
                fontSize={r > 15 ? 13 : 11}
                fontWeight={600}
                fill={st?.text ?? textOn(fill)}
                style={{ fontFamily: "var(--font-mono, ui-monospace, monospace)", pointerEvents: "none" }}
              >
                {nd.label}
              </text>
            </g>
            {bd && (
              <text
                x={bx}
                y={by}
                textAnchor={bp === "left" ? "end" : bp === "right" ? "start" : "middle"}
                fontSize={10.5}
                fontWeight={600}
                fill={bd.color ?? C.muted}
                paintOrder="stroke"
                stroke="#ffffff"
                strokeWidth={3.5}
                strokeLinejoin="round"
                style={{ pointerEvents: "none" }}
              >
                {bd.text}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}

export function TreeSvg({
  specs,
  edges,
  depth,
  width = 560,
  levelGap = 62,
  r = 17,
  padX = 28,
  padTop = 30,
  padBottom = 26,
  look,
  linkLook,
  badge,
  onNodeClick,
  onNodeHover,
  ariaLabel,
  minDepth = 0,
  children,
}: {
  specs: readonly TreeNodeSpec[];
  edges: readonly TreeEdgeSpec[];
  depth: number;
  width?: number;
  levelGap?: number;
  r?: number;
  padX?: number;
  padTop?: number;
  padBottom?: number;
  look?: (id: number) => NodeLook | undefined;
  linkLook?: (from: number, to: number) => LinkLook | undefined;
  badge?: (id: number) => Badge | undefined;
  onNodeClick?: (id: number) => void;
  onNodeHover?: (id: number | null) => void;
  ariaLabel: string;
  /** Reserve height for at least this many levels (avoids jumping). */
  minDepth?: number;
  /** Extra SVG drawn on top, given the node pixel positions. */
  children?: (pos: PosMap) => ReactNode;
}) {
  const d = Math.max(depth, minDepth);
  const height = padTop + d * levelGap + r + padBottom;
  const targets: Record<string, readonly [number, number]> = {};
  for (const s of specs) targets[s.id] = [padX + s.x * (width - 2 * padX), padTop + s.depth * levelGap];
  const pos = useTween(targets);
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full select-none overflow-visible" role="img" aria-label={ariaLabel}>
        <TreeSvgInner
          specs={specs}
          edges={edges}
          pos={pos}
          r={r}
          look={look}
          linkLook={linkLook}
          badge={badge}
          onNodeClick={onNodeClick}
          onNodeHover={onNodeHover}
        />
        {children?.(pos)}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------
// Graphs with fixed node positions (pixel coordinates in the viewBox).
// ------------------------------------------------------------------

export type GNode = { id: number; x: number; y: number; label: ReactNode };
export type GEdge = { key: string; u: number; v: number; w?: ReactNode; directed?: boolean; bend?: number };
export type EdgeLook = { color?: string; width?: number; dash?: string; opacity?: number; labelColor?: string; labelBg?: string };

function edgeGeom(a: GNode, b: GNode, r: number, bend: number, directed: boolean) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const mx = (a.x + b.x) / 2 + nx * bend;
  const my = (a.y + b.y) / 2 + ny * bend;
  // Start/end directions toward the control point.
  const s0 = Math.hypot(mx - a.x, my - a.y) || 1;
  const s1 = Math.hypot(b.x - mx, b.y - my) || 1;
  const sx = a.x + ((mx - a.x) / s0) * r;
  const sy = a.y + ((my - a.y) / s0) * r;
  const tipGap = directed ? r + 2 : r;
  const ex = b.x - ((b.x - mx) / s1) * tipGap;
  const ey = b.y - ((b.y - my) / s1) * tipGap;
  // Label at the curve's midpoint (t = 0.5 on the quadratic).
  const lx = 0.25 * sx + 0.5 * mx + 0.25 * ex;
  const ly = 0.25 * sy + 0.5 * my + 0.25 * ey;
  const tx = (ex - mx) / (Math.hypot(ex - mx, ey - my) || 1);
  const ty = (ey - my) / (Math.hypot(ex - mx, ey - my) || 1);
  return { d: `M${sx},${sy} Q${mx},${my} ${ex},${ey}`, lx, ly, ex, ey, tx, ty };
}

export function GraphSvg({
  nodes,
  edges,
  width,
  height,
  r = 18,
  look,
  edgeLook,
  badge,
  onNodeClick,
  onEdgeClick,
  ariaLabel,
  children,
}: {
  nodes: readonly GNode[];
  edges: readonly GEdge[];
  width: number;
  height: number;
  r?: number;
  look?: (id: number) => NodeLook | undefined;
  edgeLook?: (e: GEdge) => EdgeLook | undefined;
  badge?: (id: number) => Badge | undefined;
  onNodeClick?: (id: number) => void;
  onEdgeClick?: (e: GEdge) => void;
  ariaLabel: string;
  children?: ReactNode;
}) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <div className="min-w-0 overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className={`block h-auto w-full select-none ${width >= 440 ? "max-sm:min-w-[26rem]" : ""}`} role="img" aria-label={ariaLabel}>
        {edges.map((e) => {
          const a = byId.get(e.u);
          const b = byId.get(e.v);
          if (!a || !b) return null;
          const st = edgeLook?.(e);
          const g = edgeGeom(a, b, r, e.bend ?? 0, !!e.directed);
          const col = st?.color ?? "#c4c4cc";
          const wd = st?.width ?? 2;
          const ah = 7 + wd;
          return (
            <g key={e.key} opacity={st?.opacity ?? 1} onClick={onEdgeClick ? () => onEdgeClick(e) : undefined} style={{ cursor: onEdgeClick ? "pointer" : undefined }}>
              {onEdgeClick && <path d={g.d} stroke="transparent" strokeWidth={16} fill="none" />}
              <path d={g.d} stroke={col} strokeWidth={wd} strokeDasharray={st?.dash} fill="none" strokeLinecap="round" className="transition-[stroke,stroke-width] duration-200" />
              {e.directed && (
                <path
                  d={`M${g.ex},${g.ey} L${g.ex - g.tx * ah - g.ty * ah * 0.5},${g.ey - g.ty * ah + g.tx * ah * 0.5} L${g.ex - g.tx * ah + g.ty * ah * 0.5},${g.ey - g.ty * ah - g.tx * ah * 0.5} Z`}
                  fill={col}
                  className="transition-[fill] duration-200"
                />
              )}
              {e.w !== undefined && (
                <g transform={`translate(${g.lx} ${g.ly})`}>
                  <rect x={-11} y={-9} width={22} height={18} rx={5} fill={st?.labelBg ?? "#ffffff"} stroke={col} strokeWidth={1} />
                  <text textAnchor="middle" dy="0.35em" fontSize={11.5} fontWeight={700} fill={st?.labelColor ?? C.text} style={{ pointerEvents: "none" }}>
                    {e.w}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {nodes.map((nd) => {
          const st = look?.(nd.id);
          const fill = st?.fill ?? "#ffffff";
          const bd = badge?.(nd.id);
          const bp = bd?.pos ?? "above";
          const bx = bp === "left" ? -r - 5 : bp === "right" ? r + 5 : 0;
          const by = bp === "above" ? -r - 7 : bp === "below" ? r + 14 : 4;
          return (
            <g
              key={nd.id}
              transform={`translate(${nd.x} ${nd.y})`}
              onClick={onNodeClick ? () => onNodeClick(nd.id) : undefined}
              style={{ cursor: onNodeClick ? "pointer" : undefined }}
              opacity={st?.opacity ?? 1}
            >
              {st?.ring && <circle r={r + 5} fill="none" stroke={st.ring} strokeWidth={3} />}
              <circle r={r} fill={fill} stroke={st?.stroke ?? "#a1a1aa"} strokeWidth={2} strokeDasharray={st?.dashed ? "4 3" : undefined} className="transition-[fill,stroke] duration-200" />
              <text textAnchor="middle" dy="0.35em" fontSize={13} fontWeight={700} fill={st?.text ?? textOn(fill)} style={{ pointerEvents: "none" }}>
                {nd.label}
              </text>
              {bd && (
                <text
                  x={bx}
                  y={by}
                  textAnchor={bp === "left" ? "end" : bp === "right" ? "start" : "middle"}
                  fontSize={11}
                  fontWeight={700}
                  fill={bd.color ?? C.muted}
                  paintOrder="stroke"
                  stroke="#ffffff"
                  strokeWidth={3.5}
                  strokeLinejoin="round"
                  style={{ pointerEvents: "none" }}
                >
                  {bd.text}
                </text>
              )}
            </g>
          );
        })}
        {children}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------
// Paintable grid (walls, land/water, terrain). Mouse, pen and touch.
// ------------------------------------------------------------------

export type GridCellLook = { bg: string; text?: ReactNode; textColor?: string; ring?: string; pop?: boolean };

export function GridBoard({
  rows,
  cols,
  cell,
  onPaintStart,
  onPaint,
  ariaLabel,
  maxWidth = 560,
}: {
  rows: number;
  cols: number;
  cell: (r: number, c: number) => GridCellLook;
  /** First cell under the pointer when a stroke starts. */
  onPaintStart?: (r: number, c: number) => void;
  /** Every further cell the stroke enters. */
  onPaint?: (r: number, c: number) => void;
  ariaLabel: string;
  maxWidth?: number;
}) {
  const last = useRef<string | null>(null);
  const interactive = !!(onPaintStart || onPaint);

  function cellAt(e: PointerEvent<HTMLDivElement>): [number, number] | null {
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * cols);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * rows);
    if (r < 0 || c < 0 || r >= rows || c >= cols) return null;
    return [r, c];
  }

  return (
    <div
      role="grid"
      aria-label={ariaLabel}
      className={`mx-auto grid w-full gap-px overflow-hidden rounded-lg bg-zinc-200 ring-1 ring-zinc-200 ${interactive ? "cursor-crosshair touch-none" : ""}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, maxWidth }}
      onPointerDown={
        interactive
          ? (e) => {
              const rc = cellAt(e);
              if (!rc) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              last.current = `${rc[0]},${rc[1]}`;
              onPaintStart?.(rc[0], rc[1]);
            }
          : undefined
      }
      onPointerMove={
        interactive
          ? (e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const rc = cellAt(e);
              if (!rc) return;
              const k = `${rc[0]},${rc[1]}`;
              if (k === last.current) return;
              last.current = k;
              onPaint?.(rc[0], rc[1]);
            }
          : undefined
      }
      onPointerUp={
        interactive
          ? (e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
              last.current = null;
            }
          : undefined
      }
    >
      {Array.from({ length: rows * cols }, (_, k) => {
        const r = Math.floor(k / cols);
        const c = k % cols;
        const st = cell(r, c);
        return (
          <div
            key={k}
            className="relative flex aspect-square items-center justify-center font-mono text-[9.5px] font-semibold tabular-nums transition-colors duration-150 sm:text-[10.5px]"
            style={{ background: st.bg, color: st.textColor ?? textOn(st.bg), boxShadow: st.ring ? `inset 0 0 0 2px ${st.ring}` : undefined }}
          >
            {st.text !== undefined && st.text !== null && <span className={st.pop ? "pi-pop" : undefined}>{st.text}</span>}
          </div>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------
// Small helpers.
// ------------------------------------------------------------------

/** Inline colored key used in narration and legends. */
export function Key({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded px-1 font-medium" style={{ background: tint(color, 0.8), boxShadow: `inset 0 0 0 1px ${color}` }}>
      {children}
    </span>
  );
}

/** Speed presets for step-through widgets (ms per step). */
export const SPEEDS = [
  { value: 1100, label: "Slow" },
  { value: 550, label: "Normal" },
  { value: 160, label: "Fast" },
] as const;
