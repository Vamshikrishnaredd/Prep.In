"use client";

// Reusable table + SQL display pieces for the SQL track. All client-side (they take function props).

import type { CSSProperties, ReactNode } from "react";
import { C, SERIES, mix } from "@/components/viz/colors";
import type { Row, TV, Val } from "./_engine";

export type { Row, Val, TV } from "./_engine";

/** Group colors in the categorical order. */
export const GROUP_COLORS = SERIES;
export const groupColor = (i: number) => SERIES[((i % SERIES.length) + SERIES.length) % SERIES.length];
/** A light tint of a hex color for row backgrounds. */
export const tint = (color: string, t = 0.86) => mix(color, "#ffffff", t);

// ------------------------------------------------------------------
// Cells
// ------------------------------------------------------------------

export function NullTag({ title }: { title?: string }) {
  return (
    <span
      title={title ?? "NULL: unknown / missing"}
      className="inline-block rounded border border-dashed border-zinc-300 bg-zinc-50 px-1 font-mono text-[10.5px] font-semibold not-italic leading-4 tracking-wide text-zinc-400"
    >
      NULL
    </span>
  );
}

/** Render a SQL value: NULL tag, TRUE/FALSE, numbers without float noise. */
export function fmtVal(v: Val, digits = 2): ReactNode {
  if (v === null) return <NullTag />;
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") {
    if (Number.isInteger(v)) return String(v).replace("-", "−");
    return String(+v.toFixed(digits)).replace("-", "−");
  }
  return v;
}

export function TruthBadge({ v, size = "md" }: { v: TV; size?: "sm" | "md" }) {
  const cls =
    v === true
      ? "bg-emerald-100 text-emerald-800 ring-emerald-300"
      : v === false
        ? "bg-rose-100 text-rose-800 ring-rose-300"
        : "bg-amber-100 text-amber-800 ring-amber-300";
  const sz = size === "sm" ? "px-1.5 py-0 text-[10px]" : "px-2 py-0.5 text-[11px]";
  return (
    <span className={`inline-flex items-center rounded-md font-mono font-bold tracking-wide ring-1 transition-colors duration-300 ${cls} ${sz}`}>
      {v === true ? "TRUE" : v === false ? "FALSE" : "UNKNOWN"}
    </span>
  );
}

// ------------------------------------------------------------------
// Static table (normal flow)
// ------------------------------------------------------------------

export type ColSpec = {
  key: string;
  label?: ReactNode;
  align?: "left" | "right" | "center";
  /** Pixel width (used by MovingTable; optional min-width in SqlTable). */
  w?: number;
  /** Mark as a computed / newly added column. */
  fresh?: boolean;
  render?: (v: Val, row: Row) => ReactNode;
};

export type RowState = "keep" | "out" | "unk" | "dim" | "focus" | "new" | "hit" | "gone";

const STATE_CLS: Record<RowState, string> = {
  keep: "",
  out: "bg-rose-50/80 text-zinc-400 line-through decoration-rose-400/70",
  unk: "bg-amber-50/90 text-zinc-400 line-through decoration-amber-500/70",
  dim: "opacity-35",
  focus: "bg-indigo-50 shadow-[inset_3px_0_0_#4f46e5]",
  new: "pi-pop bg-emerald-50/70",
  hit: "bg-amber-50",
  gone: "opacity-0",
};

export function TableFrame({
  title,
  badge,
  children,
  className = "",
  accent,
}: {
  title?: ReactNode;
  badge?: ReactNode;
  children: ReactNode;
  className?: string;
  accent?: string;
}) {
  return (
    <div
      className={`min-w-0 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs ${className}`}
      style={accent ? { borderTop: `3px solid ${accent}` } : undefined}
    >
      {(title || badge !== undefined) && (
        <div className="flex items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50/80 px-3 py-1.5">
          <span className="truncate font-mono text-[12px] font-semibold text-zinc-700">{title}</span>
          {badge !== undefined && <span className="shrink-0 font-mono text-[11px] text-zinc-500">{badge}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

export function SqlTable({
  cols,
  rows,
  state,
  rowTint,
  cellStyle,
  title,
  badge,
  onRowClick,
  empty = "(0 rows)",
  className = "",
  accent,
  dense = false,
  rowKey,
}: {
  cols: ColSpec[];
  rows: readonly Row[];
  state?: (row: Row, i: number) => RowState | undefined;
  rowTint?: (row: Row, i: number) => string | undefined;
  cellStyle?: (row: Row, key: string, i: number) => CSSProperties | undefined;
  title?: ReactNode;
  badge?: ReactNode;
  onRowClick?: (i: number) => void;
  empty?: ReactNode;
  className?: string;
  accent?: string;
  dense?: boolean;
  rowKey?: (row: Row, i: number) => string;
}) {
  const pad = dense ? "px-2 py-1" : "px-2.5 py-1.5";
  return (
    <TableFrame title={title} badge={badge ?? `${rows.length} row${rows.length === 1 ? "" : "s"}`} className={className} accent={accent}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse font-mono text-[12.5px] tabular-nums">
          <thead>
            <tr className="border-b border-zinc-200">
              {cols.map((c) => (
                <th
                  key={c.key}
                  className={`whitespace-nowrap ${pad} text-[11px] font-semibold ${c.fresh ? "bg-indigo-50 text-indigo-700" : "text-zinc-500"} ${
                    c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"
                  }`}
                  style={c.w ? { minWidth: c.w } : undefined}
                >
                  {c.label ?? c.key}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={cols.length} className="px-3 py-3 text-center font-sans text-[12.5px] italic text-zinc-400">
                  {empty}
                </td>
              </tr>
            )}
            {rows.map((r, i) => {
              const st = state?.(r, i) ?? "keep";
              const t = rowTint?.(r, i);
              return (
                <tr
                  key={rowKey ? rowKey(r, i) : i}
                  onClick={onRowClick ? () => onRowClick(i) : undefined}
                  className={`border-b border-zinc-100 transition-[background-color,opacity,color] duration-300 last:border-0 ${STATE_CLS[st]} ${
                    onRowClick ? "cursor-pointer hover:bg-indigo-50/60" : ""
                  }`}
                  style={t && st !== "out" && st !== "unk" && st !== "focus" ? { background: tint(t, 0.84), boxShadow: `inset 3px 0 0 ${t}` } : undefined}
                >
                  {cols.map((c) => (
                    <td
                      key={c.key}
                      className={`whitespace-nowrap ${pad} ${c.fresh ? "font-semibold text-indigo-800" : "text-zinc-800"} ${
                        c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"
                      }`}
                      style={cellStyle?.(r, c.key, i)}
                    >
                      {c.render ? c.render(r[c.key] ?? null, r) : fmtVal(r[c.key] ?? null)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </TableFrame>
  );
}

// ------------------------------------------------------------------
// Moving table: rows are absolutely positioned so they glide when they re-sort,
// fold into groups or fade away.
// ------------------------------------------------------------------

export type MRow = {
  key: string;
  /** Vertical slot (0-based, fractional allowed). */
  slot: number;
  cells: Row;
  state?: RowState;
  /** Group color: tints the row and draws a left stripe. */
  color?: string;
  /** Extra content shown in a trailing note column. */
  note?: ReactNode;
};

export function MovingTable({
  cols,
  rows,
  slots,
  rowH = 30,
  title,
  badge,
  noteW = 0,
  className = "",
  accent,
}: {
  cols: ColSpec[];
  rows: readonly MRow[];
  slots?: number;
  rowH?: number;
  title?: ReactNode;
  badge?: ReactNode;
  /** Width of a trailing note column (0 = none). */
  noteW?: number;
  className?: string;
  accent?: string;
}) {
  const widths = cols.map((c) => c.w ?? 80);
  const template = [...widths.map((w) => `${w}px`), ...(noteW ? [`minmax(${noteW}px,1fr)`] : [])].join(" ");
  const minW = widths.reduce((a, b) => a + b, 0) + noteW;
  const n = slots ?? Math.max(1, ...rows.filter((r) => r.state !== "gone").map((r) => r.slot + 1));
  const visible = rows.filter((r) => r.state !== "gone").length;
  return (
    <TableFrame title={title} badge={badge ?? `${visible} row${visible === 1 ? "" : "s"}`} className={className} accent={accent}>
      <div className="overflow-x-auto">
        <div style={{ minWidth: minW }}>
          <div className="grid border-b border-zinc-200 font-mono text-[11px] font-semibold" style={{ gridTemplateColumns: template }}>
            {cols.map((c) => (
              <div
                key={c.key}
                className={`truncate px-2.5 py-1.5 transition-colors duration-300 ${c.fresh ? "bg-indigo-50 text-indigo-700" : "text-zinc-500"} ${
                  c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"
                }`}
              >
                {c.label ?? c.key}
              </div>
            ))}
            {noteW > 0 && <div />}
          </div>
          <div className="relative transition-[height] duration-500" style={{ height: n * rowH }}>
            {rows.map((r) => {
              const st = r.state ?? "keep";
              const out = st === "out" || st === "unk";
              const gone = st === "gone";
              const style: CSSProperties = {
                height: rowH,
                gridTemplateColumns: template,
                transform: `translateY(${r.slot * rowH}px)`,
                opacity: gone ? 0 : st === "dim" ? 0.35 : 1,
                background: st === "unk" ? "#fffbeb" : out ? "#fff1f2" : st === "focus" ? "#eef2ff" : st === "new" ? "#ecfdf5" : r.color ? tint(r.color, 0.85) : "#ffffff",
                boxShadow: st === "focus" ? `inset 3px 0 0 ${C.indigo}` : r.color ? `inset 3px 0 0 ${r.color}` : undefined,
                pointerEvents: gone ? "none" : undefined,
              };
              return (
                <div
                  key={r.key}
                  className={`absolute inset-x-0 top-0 grid items-center border-b border-zinc-100 font-mono text-[12.5px] tabular-nums transition-[transform,opacity,background-color,box-shadow] duration-500 ease-out ${
                    st === "new" ? "pi-pop" : ""
                  }`}
                  style={style}
                >
                  {cols.map((c) => (
                    <div
                      key={c.key}
                      className={`truncate px-2.5 ${out ? "text-zinc-400 line-through decoration-rose-400/70" : c.fresh ? "font-semibold text-indigo-800" : "text-zinc-800"} ${
                        c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"
                      }`}
                    >
                      {c.render ? c.render(r.cells[c.key] ?? null, r.cells) : fmtVal(r.cells[c.key] ?? null)}
                    </div>
                  ))}
                  {noteW > 0 && <div className="truncate px-2 font-sans text-[11.5px] text-zinc-500">{r.note}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </TableFrame>
  );
}

// ------------------------------------------------------------------
// SQL display with clause highlighting
// ------------------------------------------------------------------

const KW =
  "select|from|where|join|left|right|inner|outer|full|cross|on|using|group|by|order|having|limit|offset|as|and|or|not|in|is|null|case|when|then|else|end|with|recursive|over|partition|rows|range|between|unbounded|preceding|following|current|row|distinct|union|all|exists|desc|asc|like|filter|interval|true|false|nulls|first|last|materialized|insert|into|values|update|delete|create|index|explain|analyze|lateral|unique|include";
const FN =
  "count|sum|avg|min|max|row_number|rank|dense_rank|ntile|lag|lead|first_value|last_value|nth_value|coalesce|nullif|cast|round|date_trunc|extract|abs|length|lower|upper|string_agg|array_agg|generate_series|greatest|least|now|percent_rank|cume_dist|concat|reverse";
const SQL_RE = new RegExp(`(--.*$)|('(?:[^'\\\\]|\\\\.)*')|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(${KW})\\b|\\b(${FN})(?=\\s*\\()`, "gi");

function hl(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(SQL_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push(line.slice(last, i));
    const cls = m[1] ? "text-zinc-400 italic" : m[2] ? "text-emerald-700" : m[3] ? "text-orange-700" : m[4] ? "text-violet-700 font-semibold" : "text-sky-700";
    out.push(
      <span key={i} className={cls}>
        {m[4] ? m[0].toUpperCase() : m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/**
 * A SQL query with per-line highlighting. `active` lines get an indigo bar, `bad` lines a red one,
 * `good` lines a green one. With `dimOthers`, all other lines fade.
 */
export function SqlView({
  code,
  active = [],
  bad = [],
  good = [],
  dimOthers = false,
  title,
  className = "",
  numbers = true,
}: {
  code: string;
  active?: number[];
  bad?: number[];
  good?: number[];
  dimOthers?: boolean;
  title?: ReactNode;
  className?: string;
  numbers?: boolean;
}) {
  const lines = code.replace(/^\n+|\s+$/g, "").split("\n");
  const A = new Set(active);
  const B = new Set(bad);
  const G = new Set(good);
  const anyMark = A.size + B.size + G.size > 0;
  return (
    <div className={`min-w-0 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs ${className}`}>
      {title !== undefined && (
        <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/80 px-3 py-1.5 text-[11.5px] font-medium text-zinc-500">
          <span>{title}</span>
          <span className="font-mono uppercase tracking-wider text-zinc-400">sql</span>
        </div>
      )}
      <pre className="overflow-x-auto py-2 font-mono text-[12.5px] leading-[1.6rem]">
        <code className={`grid min-w-max ${numbers ? "grid-cols-[auto_1fr]" : "grid-cols-1"}`}>
          {lines.map((line, i) => {
            const n = i + 1;
            const mark = B.has(n) ? "bad" : G.has(n) ? "good" : A.has(n) ? "on" : "";
            const bg =
              mark === "bad"
                ? "bg-rose-50 shadow-[inset_3px_0_0_#ec4647]"
                : mark === "good"
                  ? "bg-emerald-50 shadow-[inset_3px_0_0_#008a17]"
                  : mark === "on"
                    ? "bg-indigo-50 shadow-[inset_3px_0_0_#4f46e5]"
                    : "";
            const fade = dimOthers && anyMark && !mark ? "opacity-40" : "";
            return (
              <span key={i} className="contents">
                {numbers && <span className={`select-none pl-3 pr-3 text-right text-zinc-300 transition-colors duration-300 ${bg}`}>{n}</span>}
                <span className={`pr-5 text-zinc-800 transition-[background-color,opacity] duration-300 ${numbers ? "" : "pl-3"} ${bg} ${fade}`}>
                  {line ? hl(line) : " "}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

/** PostgreSQL-style error output. */
export function ErrorBox({ message, detail, hint }: { message: ReactNode; detail?: ReactNode; hint?: ReactNode }) {
  return (
    <div className="pi-pop rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed text-rose-900">
      <div>
        <span className="font-bold">ERROR:</span> {message}
      </div>
      {detail && <div className="text-rose-800/80">{detail}</div>}
      {hint && (
        <div className="mt-1 font-sans text-[12.5px] text-rose-900/90">
          <span className="font-semibold">Fix:</span> {hint}
        </div>
      )}
    </div>
  );
}

/** Small colored chip (stage names, labels). */
export function Chip({ children, color, active = false, muted = false }: { children: ReactNode; color?: string; active?: boolean; muted?: boolean }) {
  const c = color ?? C.indigo;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold ring-1 transition-colors duration-300 ${
        muted ? "opacity-40" : ""
      }`}
      style={{ background: active ? c : tint(c, 0.88), color: active ? "#fff" : c, boxShadow: `inset 0 0 0 1px ${tint(c, 0.5)}` }}
    >
      {children}
    </span>
  );
}

/** A dot + label color key for groups. */
export function GroupKey({ items }: { items: { label: ReactNode; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-zinc-600">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}
