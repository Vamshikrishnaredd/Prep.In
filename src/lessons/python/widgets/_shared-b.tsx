// Helpers shared by the pandas lessons (part B of the Python track). No hooks.

import type { ReactNode } from "react";
import { C, mix } from "@/components/viz/colors";

/** A cell value. null renders as NaN. */
export type Val = string | number | null;

export const tint = (color: string, t = 0.16) => mix("#ffffff", color, t);

/** pandas-style float formatting: 120 -> "120.0", 121.6667 -> "121.67", null -> NaN. */
export function fmtFloat(v: number | null, digits = 2): string {
  if (v === null || Number.isNaN(v)) return "NaN";
  if (Number.isInteger(v)) return `${v}.0`;
  return String(+v.toFixed(digits));
}

export function NaNCell() {
  return <span className="font-medium italic text-rose-500">NaN</span>;
}

export function show(v: Val, float = false): ReactNode {
  if (v === null) return <NaNCell />;
  if (typeof v === "number") return float ? fmtFloat(v) : String(v);
  return v;
}

export type TableCellStyle = { bg?: string; ring?: string; dim?: boolean; bold?: boolean; color?: string };

/**
 * A small DataFrame-looking table: optional index column, header row, per-cell styling,
 * optional positional numbers (for iloc) and a colored stripe per row (for group keys).
 */
export function DataTable({
  columns,
  rows,
  index,
  indexName,
  floatCols = [],
  cellStyle,
  rowStripe,
  rowDim,
  rowPop,
  positions = false,
  title,
  onRowClick,
  rowClassName,
  size = "md",
}: {
  columns: ReactNode[];
  rows: readonly (readonly Val[])[];
  index?: readonly ReactNode[];
  indexName?: ReactNode;
  floatCols?: number[];
  cellStyle?: (r: number, c: number) => TableCellStyle | undefined;
  rowStripe?: (r: number) => string | undefined;
  rowDim?: (r: number) => boolean;
  rowPop?: (r: number) => boolean;
  positions?: boolean;
  title?: ReactNode;
  onRowClick?: (r: number) => void;
  rowClassName?: (r: number) => string;
  size?: "sm" | "md";
}) {
  const pad = size === "sm" ? "px-2 py-1" : "px-2.5 py-1.5";
  const text = size === "sm" ? "text-[12px]" : "text-[13px]";
  return (
    <div className="min-w-0">
      {title && <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{title}</div>}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className={`w-full border-collapse font-mono tabular-nums ${text}`}>
          <thead>
            {positions && (
              <tr className="text-[10px] text-zinc-400">
                {positions && <th />}
                {index && <th />}
                {columns.map((_, c) => (
                  <th key={c} className="px-2.5 pt-1 text-right font-normal">
                    {c}
                  </th>
                ))}
              </tr>
            )}
            <tr className="border-b border-zinc-200 bg-zinc-50/80 text-zinc-600">
              {positions && <th className="w-6 px-1 text-right text-[10px] font-normal text-zinc-400">pos</th>}
              {index && <th className={`${pad} text-left font-semibold text-zinc-400`}>{indexName ?? ""}</th>}
              {columns.map((c, j) => (
                <th key={j} className={`${pad} text-right font-semibold`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => {
              const stripe = rowStripe?.(r);
              const dim = rowDim?.(r) ?? false;
              return (
                <tr
                  key={r}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={`border-b border-zinc-100 transition-opacity duration-300 last:border-0 ${dim ? "opacity-35" : ""} ${rowPop?.(r) ? "pi-pop" : ""} ${
                    onRowClick ? "cursor-pointer hover:bg-indigo-50/50" : ""
                  } ${rowClassName?.(r) ?? ""}`}
                >
                  {positions && <td className="px-1 text-right text-[10px] text-zinc-400">{r}</td>}
                  {index && (
                    <td
                      className={`${pad} text-left font-semibold text-zinc-900`}
                      style={stripe ? { boxShadow: `inset 3px 0 0 ${stripe}`, background: tint(stripe, 0.1) } : undefined}
                    >
                      {index[r]}
                    </td>
                  )}
                  {row.map((v, c) => {
                    const st = cellStyle?.(r, c);
                    return (
                      <td
                        key={c}
                        className={`${pad} text-right transition-colors duration-300 ${st?.bold ? "font-bold" : ""} ${st?.dim ? "text-zinc-300" : "text-zinc-800"}`}
                        style={{
                          background: st?.bg,
                          boxShadow: st?.ring ? `inset 0 0 0 2px ${st.ring}` : undefined,
                          color: st?.color,
                        }}
                      >
                        {show(v, floatCols.includes(c))}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + (index ? 1 : 0) + (positions ? 1 : 0)} className="px-3 py-3 text-center font-sans text-[12px] italic text-zinc-400">
                  (empty)
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** A colored pill for a group key. */
export function KeyChip({ label, color }: { label: ReactNode; color: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11.5px] font-semibold" style={{ background: tint(color, 0.18), color: C.ink, boxShadow: `inset 0 0 0 1.5px ${color}` }}>
      {label}
    </span>
  );
}

/** Dark "console" block for printing expressions and errors. */
export function Console({ prompt, children, error = false }: { prompt?: ReactNode; children?: ReactNode; error?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-xl bg-zinc-900 px-4 py-3 font-mono text-[13px] leading-6 max-sm:px-3 max-sm:text-[12px] max-sm:leading-[1.4rem]">
      {prompt && (
        <div className="whitespace-pre text-zinc-100 max-sm:whitespace-pre-wrap max-sm:pl-[4ch] max-sm:-indent-[4ch]">
          <span className="text-zinc-500">&gt;&gt;&gt; </span>
          {prompt}
        </div>
      )}
      {children && <div className={`whitespace-pre max-sm:whitespace-pre-wrap ${error ? "text-rose-300" : "text-emerald-300"}`}>{children}</div>}
    </div>
  );
}
