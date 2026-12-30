// A small layout solver: a floor plan is a tree of rows and columns ("slicing tree") whose leaves are rooms.
// Each node has a minimum size, an optional maximum and a share of the spare space. Lengths are in feet.

import type { Rect, RoomType } from "./types";

/** Sizes are snapped to 3 inches. */
export const GRID = 0.25;

export interface LeafSpec {
  id: string;
  type: RoomType;
  name: string;
  /** Rooms in one group form one open space (no wall between them). */
  group?: string;
  /** For an attached toilet: the bedroom it belongs to. */
  of?: string;
}

interface NodeBase {
  /** Largest size [width, height]; only the size along the parent's direction is enforced. */
  max?: [number, number];
  /** Share of spare space [along a row, along a column]. Default 1. */
  flex?: [number, number];
  /** Exact size along the parent's direction. */
  fix?: number;
  /** Takes whatever is left once the others are sized. */
  absorb?: boolean;
}

export interface Leaf extends NodeBase, LeafSpec {
  kind: "leaf";
  /** Smallest size [width, height], walls included. */
  min: [number, number];
}

export interface Split extends NodeBase {
  kind: "row" | "col";
  kids: LNode[];
  /** Extra floor on the size worked out from the children. */
  min?: [number, number];
}

export type LNode = Leaf | Split;

export interface Placed extends Rect, LeafSpec {}

type LeafOpts = Partial<Pick<Leaf, "group" | "of" | "max" | "flex" | "fix" | "absorb">>;
type SplitOpts = Partial<Pick<Split, "max" | "flex" | "fix" | "absorb" | "min">>;

export function leaf(id: string, type: RoomType, name: string, minW: number, minH: number, opts: LeafOpts = {}): Leaf {
  return { kind: "leaf", id, type, name, min: [minW, minH], ...opts };
}

/** Children side by side, west to east. */
export function row(kids: (LNode | null | false | undefined)[], opts: SplitOpts = {}): Split {
  return { kind: "row", kids: kids.filter(Boolean) as LNode[], ...opts };
}

/** Children stacked, north to south. */
export function col(kids: (LNode | null | false | undefined)[], opts: SplitOpts = {}): Split {
  return { kind: "col", kids: kids.filter(Boolean) as LNode[], ...opts };
}

/** Smallest [width, height] a node can take. */
export function minSize(n: LNode): [number, number] {
  if (n.kind === "leaf") return n.min;
  const main = n.kind === "row" ? 0 : 1;
  const cross = 1 - main;
  let along = 0;
  let across = 0;
  for (const k of n.kids) {
    const m = minSize(k);
    along += k.fix ?? m[main];
    across = Math.max(across, m[cross]);
  }
  const out: [number, number] = [0, 0];
  out[main] = Math.max(along, n.min?.[main] ?? 0);
  out[cross] = Math.max(across, n.min?.[cross] ?? 0);
  return out;
}

interface Item {
  min: number;
  max: number;
  flex: number;
  absorb: boolean;
}

/** Share `total` among items: everyone gets their minimum, the spare goes by flex up to each maximum. */
export function distribute(total: number, items: Item[]): number[] {
  const size = items.map((i) => i.min);
  let free = total - size.reduce((a, b) => a + b, 0);
  let active = items.map((_, i) => i).filter((i) => items[i].flex > 0 && size[i] < items[i].max - 1e-9);
  for (let guard = 0; guard < 24 && free > 1e-9 && active.length; guard++) {
    const flexSum = active.reduce((s, i) => s + items[i].flex, 0);
    const next: number[] = [];
    let used = 0;
    for (const i of active) {
      const want = (free * items[i].flex) / flexSum;
      const room = items[i].max - size[i];
      if (want >= room - 1e-9) {
        size[i] += room;
        used += room;
      } else {
        size[i] += want;
        used += want;
        next.push(i);
      }
    }
    free -= used;
    if (next.length === active.length) break;
    active = next;
  }
  // Snap to the grid; the absorber takes the odd inches (and any space nobody could use).
  let a = items.findIndex((i) => i.absorb);
  if (a < 0) {
    let best = -1;
    items.forEach((it, i) => {
      if (it.flex > 0 && it.max === Infinity && it.flex > best) {
        a = i;
        best = it.flex;
      }
    });
    if (a < 0)
      items.forEach((it, i) => {
        if (it.flex > best) {
          a = i;
          best = it.flex;
        }
      });
    if (a < 0) a = items.length - 1;
  }
  let others = 0;
  for (let i = 0; i < items.length; i++) {
    if (i === a) continue;
    size[i] = Math.max(items[i].min, Math.floor(size[i] / GRID + 1e-6) * GRID);
    others += size[i];
  }
  size[a] = total - others;
  return size;
}

/** Lay the tree out inside `rect`; leaves are appended to `out`. */
export function solve(n: LNode, rect: Rect, out: Placed[]): void {
  if (n.kind === "leaf") {
    out.push({ id: n.id, type: n.type, name: n.name, group: n.group, of: n.of, x: rect.x, y: rect.y, w: rect.w, h: rect.h });
    return;
  }
  const main = n.kind === "row" ? 0 : 1;
  const total = main === 0 ? rect.w : rect.h;
  const sizes = distribute(
    total,
    n.kids.map((k) => {
      const m = minSize(k)[main];
      return {
        min: k.fix ?? m,
        max: k.fix ?? Math.max(m, k.max?.[main] ?? Infinity),
        flex: k.fix != null ? 0 : (k.flex?.[main] ?? 1),
        absorb: Boolean(k.absorb),
      };
    }),
  );
  let at = main === 0 ? rect.x : rect.y;
  n.kids.forEach((k, i) => {
    const r: Rect = main === 0 ? { x: at, y: rect.y, w: sizes[i], h: rect.h } : { x: rect.x, y: at, w: rect.w, h: sizes[i] };
    solve(k, r, out);
    at += sizes[i];
  });
}

/** Round down to the grid. */
export function floorG(v: number): number {
  return Math.floor(v / GRID + 1e-6) * GRID;
}

/** Round up to the grid. */
export function ceilG(v: number): number {
  return Math.ceil(v / GRID - 1e-6) * GRID;
}
