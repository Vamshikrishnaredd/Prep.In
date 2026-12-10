"use client";

// Shared building blocks for the DSA part-A lessons (big-o, two pointers, hash maps, stacks,
// linked lists, binary search, sliding window): an animated array strip with sliding pointer
// markers, a code panel with the current line highlighted, variable chips and small inputs.

import { useId, type ReactNode } from "react";
import { C, mix, textOn } from "@/components/viz/colors";

// ------------------------------------------------------------------
// Array strip
// ------------------------------------------------------------------

export type Ptr = {
  /** Index the pointer sits under/over. May be `values.length` when `extraSlot` is on. */
  i: number;
  label: string;
  color: string;
  side?: "top" | "bottom";
};

/** An outlined range of cells, inclusive on both ends (a window, a partition region...). */
export type Span = { from: number; to: number; color: string; fill?: boolean };

const LANE = 24;

/**
 * A row of array cells with optional pointer markers that slide between cells (CSS transitions),
 * per-cell accent colors, dimming, highlighted spans and click handling. Pass `ids` (stable identity
 * per value) and the cells themselves slide when elements are swapped.
 */
export function ArrayStrip({
  values,
  ids,
  colors,
  solid,
  dim,
  rings,
  pointers = [],
  spans = [],
  showIndex = true,
  extraSlot = false,
  cell = 50,
  minCell = 30,
  cellHeight = 44,
  topLanes = 0,
  bottomLanes = 0,
  onCellClick,
  ariaLabel,
  fontSize = 15,
  indexBase = 0,
  className = "",
}: {
  values: readonly (number | string)[];
  ids?: readonly (number | string)[];
  /** Accent color per cell (border + light fill). */
  colors?: readonly (string | null | undefined)[];
  /** Cells drawn fully filled with their accent color. */
  solid?: readonly boolean[];
  dim?: readonly boolean[];
  /** Cells with a thick outer ring (e.g. "just compared"). */
  rings?: readonly (string | null | undefined)[];
  pointers?: readonly Ptr[];
  spans?: readonly Span[];
  showIndex?: boolean;
  /** Reserve one empty slot after the last cell (for half-open ranges where hi = n). */
  extraSlot?: boolean;
  /** Max cell width in px. */
  cell?: number;
  /** Min cell width in px (the strip scrolls horizontally below this). */
  minCell?: number;
  cellHeight?: number;
  /** Minimum pointer lanes to reserve above / below, so the layout doesn't jump. */
  topLanes?: number;
  bottomLanes?: number;
  onCellClick?: (i: number) => void;
  ariaLabel?: string;
  fontSize?: number;
  indexBase?: number;
  className?: string;
}) {
  const n = values.length;
  const slots = Math.max(1, n + (extraSlot ? 1 : 0));

  // Stack pointers that share a cell into lanes.
  const lanes: number[] = [];
  const usedTop = new Map<number, number>();
  const usedBottom = new Map<number, number>();
  let nTop = topLanes;
  let nBottom = bottomLanes;
  for (const p of pointers) {
    const m = p.side === "bottom" ? usedBottom : usedTop;
    const lane = m.get(p.i) ?? 0;
    m.set(p.i, lane + 1);
    lanes.push(lane);
    if (p.side === "bottom") nBottom = Math.max(nBottom, lane + 1);
    else nTop = Math.max(nTop, lane + 1);
  }
  const top = nTop * LANE + (nTop ? 4 : 0);
  const idxH = showIndex ? 18 : 0;
  const height = top + cellHeight + idxH + nBottom * LANE + (nBottom ? 4 : 0);
  const pctOf = (k: number) => `${(k / slots) * 100}%`;

  return (
    <div className={`overflow-x-auto ${className}`}>
      <div
        role="img"
        aria-label={ariaLabel ?? `Array: ${values.join(", ")}`}
        className="relative mx-auto"
        style={{ width: `min(100%, ${slots * cell}px)`, minWidth: slots * minCell, height }}
      >
        {spans.map((sp, k) =>
          sp.to >= sp.from ? (
            <div
              key={`span${k}`}
              className="absolute rounded-xl transition-all duration-300 ease-out"
              style={{
                left: `calc(${pctOf(sp.from)} - 1px)`,
                width: `calc(${pctOf(sp.to - sp.from + 1)} + 2px)`,
                top: top - 4,
                height: cellHeight + 8,
                border: `2px solid ${sp.color}`,
                background: sp.fill === false ? "transparent" : mix(sp.color, "#ffffff", 0.88),
              }}
            />
          ) : null,
        )}

        {values.map((v, i) => {
          const col = colors?.[i];
          const isSolid = Boolean(solid?.[i] && col);
          const bg = col ? (isSolid ? col : mix(col, "#ffffff", 0.82)) : "#ffffff";
          const ring = rings?.[i];
          const clickable = Boolean(onCellClick);
          const inner = (
            <span
              className={`flex h-full w-full items-center justify-center rounded-lg border-2 font-mono font-semibold tabular-nums transition-[background-color,border-color,color,opacity,box-shadow] duration-300 ${
                clickable ? "cursor-pointer hover:brightness-95" : ""
              }`}
              style={{
                background: bg,
                borderColor: col ?? "#d4d4d8",
                color: isSolid && col ? textOn(col) : C.ink,
                opacity: dim?.[i] ? 0.32 : 1,
                fontSize,
                boxShadow: ring ? `0 0 0 3px ${ring}` : undefined,
              }}
            >
              {v}
            </span>
          );
          return (
            <div
              key={ids ? `id${ids[i]}` : `ix${i}`}
              className="absolute p-[3px] transition-[left] duration-300 ease-out"
              style={{ left: pctOf(i), width: pctOf(1), top, height: cellHeight }}
            >
              {clickable ? (
                <button type="button" className="block h-full w-full" onClick={() => onCellClick?.(i)} aria-label={`Cell ${i}: ${v}`}>
                  {inner}
                </button>
              ) : (
                inner
              )}
            </div>
          );
        })}

        {extraSlot && (
          <div className="absolute p-[3px]" style={{ left: pctOf(n), width: pctOf(1), top, height: cellHeight }}>
            <span className="flex h-full w-full items-center justify-center rounded-lg border-2 border-dashed border-zinc-200 text-xs text-zinc-300">end</span>
          </div>
        )}

        {showIndex &&
          Array.from({ length: slots }, (_, i) => (
            <div
              key={`n${i}`}
              className="absolute text-center font-mono text-[10.5px] text-zinc-400"
              style={{ left: pctOf(i), width: pctOf(1), top: top + cellHeight + 2 }}
            >
              {i + indexBase}
            </div>
          ))}

        {pointers.map((p, k) => {
          const lane = lanes[k];
          const bottomSide = p.side === "bottom";
          const y = bottomSide ? top + cellHeight + idxH + lane * LANE + 2 : top - (lane + 1) * LANE - 2;
          return (
            <div
              key={`p-${p.label}`}
              className="pointer-events-none absolute flex -translate-x-1/2 flex-col items-center transition-all duration-300 ease-out"
              style={{ left: `${((p.i + 0.5) / slots) * 100}%`, top: y, height: LANE }}
            >
              {bottomSide && <Tri color={p.color} up />}
              <span
                className="whitespace-nowrap rounded-md px-1.5 py-px font-mono text-[11px] font-bold leading-4 shadow-sm"
                style={{ background: p.color, color: textOn(p.color) }}
              >
                {p.label}
              </span>
              {!bottomSide && <Tri color={p.color} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Tri({ color, up = false }: { color: string; up?: boolean }) {
  return (
    <svg width="10" height="5" viewBox="0 0 10 5" aria-hidden className="shrink-0">
      <path d={up ? "M0,5L5,0L10,5Z" : "M0,0L10,0L5,5Z"} fill={color} />
    </svg>
  );
}

// ------------------------------------------------------------------
// Code panel with the current line highlighted
// ------------------------------------------------------------------

const PY_RE =
  /(#.*$)|((?:[rbfu]|rb|br|fr|rf)?(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'))|\b(\d+(?:\.\d+)?)\b|\b(def|return|for|in|if|elif|else|while|import|from|as|class|lambda|and|or|not|is|None|True|False|break|continue|yield|with|pass|raise|try|except|nonlocal|global)\b|\b(len|range|min|max|sum|abs|sorted|enumerate|zip|set|dict|list|print|float|int|str|tuple|any|all|map|ord|chr|reversed|self|isalnum|lower|append|pop|popleft|appendleft|get|deque|Counter|defaultdict)\b/gm;

function highlightPy(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  PY_RE.lastIndex = 0;
  for (const m of line.matchAll(PY_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push(line.slice(last, i));
    const cls = m[1]
      ? "text-zinc-400 italic"
      : m[2]
        ? "text-emerald-700"
        : m[3]
          ? "text-orange-700"
          : m[4]
            ? "text-violet-700 font-medium"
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

/** Python source with one or more "currently executing" lines highlighted (1-based). */
export function CodeTrace({
  code,
  active,
  title,
  className = "",
  size = "sm",
}: {
  code: string;
  active?: number | readonly number[];
  title?: ReactNode;
  className?: string;
  size?: "xs" | "sm";
}) {
  const lines = code.replace(/^\n+|\s+$/g, "").split("\n");
  const act = new Set<number>(active === undefined ? [] : typeof active === "number" ? [active] : active);
  return (
    <div className={`overflow-hidden rounded-xl border border-zinc-200 bg-white ${className}`}>
      {title !== undefined && (
        <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/80 px-3 py-1.5 text-[11px] font-medium text-zinc-500">
          <span>{title}</span>
          <span className="font-mono uppercase tracking-wider text-zinc-400">py</span>
        </div>
      )}
      <pre className={`overflow-x-auto py-2 font-mono ${size === "xs" ? "text-[11.5px] leading-[1.15rem]" : "text-[12.5px] leading-[1.32rem]"}`}>
        <code className="grid min-w-max grid-cols-[auto_1fr]">
          {lines.map((line, idx) => {
            const on = act.has(idx + 1);
            return (
              <span key={idx} className="contents">
                <span
                  className={`select-none border-l-[3px] pl-2 pr-3 text-right transition-colors duration-200 ${
                    on ? "border-indigo-500 bg-indigo-50 text-indigo-500" : "border-transparent text-zinc-300"
                  }`}
                >
                  {idx + 1}
                </span>
                <span className={`pr-4 text-zinc-800 transition-colors duration-200 ${on ? "bg-indigo-50" : ""}`}>{line ? highlightPy(line) : " "}</span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

// ------------------------------------------------------------------
// Small pieces
// ------------------------------------------------------------------

/** Variable chips: `lo = 0   hi = 7   mid = 3`. */
export function Vars({ items, className = "" }: { items: readonly { name: string; value: ReactNode; color?: string }[]; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {items.map((it) => (
        <span key={it.name} className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-mono text-[12.5px] ring-1 ring-zinc-200">
          <span className="font-semibold" style={{ color: it.color ?? C.muted }}>
            {it.name}
          </span>
          <span className="text-zinc-400">=</span>
          <span className="font-semibold text-zinc-900">{it.value}</span>
        </span>
      ))}
    </div>
  );
}

/** A labeled single-line text input. */
export function TextField({
  label,
  value,
  onChange,
  placeholder,
  maxLength = 40,
  hint,
}: {
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-[13px] font-medium text-zinc-700">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[14px] text-zinc-900 shadow-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
      />
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

/** A row of small preset buttons. */
export function Presets({ items, onPick, label = "Try" }: { items: readonly string[]; onPick: (v: string) => void; label?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-medium text-zinc-500">{label}:</span>
      {items.map((it) => (
        <button
          key={it}
          type="button"
          onClick={() => onPick(it)}
          className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[12px] text-zinc-700 hover:border-indigo-300 hover:bg-indigo-50/50"
        >
          {it}
        </button>
      ))}
    </div>
  );
}

/** A big counter for "operations so far" races. */
export function OpCounter({ label, value, color, max, sub }: { label: ReactNode; value: number; color: string; max: number; sub?: ReactNode }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</span>
        <span className="font-mono text-[17px] font-bold tabular-nums" style={{ color }}>
          {value}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: color }} />
      </div>
      {sub && <div className="mt-1 text-[11px] text-zinc-500">{sub}</div>}
    </div>
  );
}

/** Integer with thin-space thousands separators (deterministic, unlike toLocaleString). */
export function groupDigits(n: number): string {
  const s = String(Math.round(Math.abs(n)));
  const g = s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return n < 0 ? `−${g}` : g;
}

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };

/** "10" followed by a superscript exponent, e.g. 10¹⁸. */
export function pow10(k: number): string {
  return `10${String(k)
    .split("")
    .map((ch) => SUP[ch] ?? ch)
    .join("")}`;
}

/** Format a number given by its base-10 logarithm: plain with commas below a million, else m × 10ᵏ. */
export function fmtLog10(l: number): string {
  if (!Number.isFinite(l)) return "∞";
  if (l < 6) {
    const v = 10 ** l;
    return v < 10 ? String(+v.toFixed(v < 1 ? 2 : 1)) : groupDigits(v);
  }
  const e = Math.floor(l);
  const m = 10 ** (l - e);
  if (e > 99) return pow10(e);
  return `${m.toFixed(1)}×${pow10(e)}`;
}
