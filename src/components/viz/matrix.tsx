// Matrix / table-of-numbers display. No hooks.

import type { ReactNode } from "react";
import { textOn } from "./colors";

export type CellStyle = { bg?: string; color?: string; ring?: string; bold?: boolean };

/**
 * A bracketed matrix. `cellStyle(i, j)` can highlight cells (e.g. the row and column being
 * multiplied). Values can be numbers (formatted) or any ReactNode.
 */
export function MatrixView({
  data,
  format = (v) => String(+v.toFixed(2)).replace("-", "−"),
  cellStyle,
  label,
  size = "md",
  brackets = true,
  rowLabels,
  colLabels,
}: {
  data: readonly (readonly (number | ReactNode)[])[];
  format?: (v: number) => string;
  cellStyle?: (i: number, j: number) => CellStyle | undefined;
  label?: ReactNode;
  size?: "sm" | "md" | "lg";
  brackets?: boolean;
  rowLabels?: ReactNode[];
  colLabels?: ReactNode[];
}) {
  const cols = data[0]?.length ?? 0;
  const cell = { sm: "min-w-7 h-7 text-xs px-1", md: "min-w-10 h-9 text-sm px-1.5", lg: "min-w-12 h-11 text-base px-2" }[size];
  return (
    <div className="inline-flex flex-col items-center gap-1.5 align-middle">
      {colLabels && (
        <div className="grid gap-1 px-2" style={{ gridTemplateColumns: `repeat(${cols}, auto)`, marginLeft: rowLabels ? "1.75rem" : 0 }}>
          {colLabels.map((c, j) => (
            <div key={j} className="text-center font-mono text-[10px] text-zinc-400">
              {c}
            </div>
          ))}
        </div>
      )}
      <div className="flex items-stretch gap-1">
        {rowLabels && (
          <div className="flex flex-col justify-around gap-1 py-1.5">
            {rowLabels.map((r, i) => (
              <div key={i} className="w-6 text-right font-mono text-[10px] text-zinc-400">
                {r}
              </div>
            ))}
          </div>
        )}
        <div className="relative px-2 py-1.5">
          {brackets && (
            <>
              <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 rounded-l-sm border-y-2 border-l-2 border-zinc-700" />
              <span aria-hidden className="absolute inset-y-0 right-0 w-1.5 rounded-r-sm border-y-2 border-r-2 border-zinc-700" />
            </>
          )}
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}>
            {data.map((row, i) =>
              row.map((v, j) => {
                const st = cellStyle?.(i, j);
                return (
                  <div
                    key={`${i}-${j}`}
                    className={`flex items-center justify-center rounded-md font-mono tabular-nums transition-colors duration-200 ${cell} ${st?.bold ? "font-bold" : "font-medium"}`}
                    style={{
                      background: st?.bg,
                      color: st?.color ?? (st?.bg ? textOn(st.bg) : undefined),
                      boxShadow: st?.ring ? `inset 0 0 0 2px ${st.ring}` : undefined,
                    }}
                  >
                    {typeof v === "number" ? format(v) : v}
                  </div>
                );
              }),
            )}
          </div>
        </div>
      </div>
      {label && <div className="text-xs font-medium text-zinc-500">{label}</div>}
    </div>
  );
}

/** Grid heatmap for larger matrices (attention weights, confusion matrices, kernels). */
export function Heatmap({
  data,
  color,
  format,
  rowLabels,
  colLabels,
  cellSize = 34,
  showValues = true,
  highlight,
}: {
  data: readonly (readonly number[])[];
  /** Map a value to a background color. */
  color: (v: number, i: number, j: number) => string;
  format?: (v: number) => string;
  rowLabels?: ReactNode[];
  colLabels?: ReactNode[];
  cellSize?: number;
  showValues?: boolean;
  highlight?: (i: number, j: number) => boolean;
}) {
  const cols = data[0]?.length ?? 0;
  return (
    <div className="inline-block max-w-full overflow-x-auto">
      <div
        className="grid gap-[2px]"
        style={{ gridTemplateColumns: `${rowLabels ? "auto " : ""}repeat(${cols}, ${cellSize}px)` }}
      >
        {colLabels && (
          <>
            {rowLabels && <div />}
            {colLabels.map((c, j) => (
              <div key={`c${j}`} className="truncate pb-1 text-center text-[11px] font-medium text-zinc-500">
                {c}
              </div>
            ))}
          </>
        )}
        {data.map((row, i) => (
          <div key={`r${i}`} className="contents">
            {rowLabels && <div className="flex items-center justify-end pr-2 text-[11px] font-medium text-zinc-500">{rowLabels[i]}</div>}
            {row.map((v, j) => {
              const bg = color(v, i, j);
              const hl = highlight?.(i, j);
              return (
                <div
                  key={j}
                  title={format ? format(v) : String(Math.round(v * 1e6) / 1e6)}
                  className="flex items-center justify-center rounded-[4px] font-mono text-[10.5px] tabular-nums"
                  style={{
                    width: cellSize,
                    height: cellSize,
                    background: bg,
                    color: textOn(bg),
                    boxShadow: hl ? "inset 0 0 0 2px #18181b" : undefined,
                  }}
                >
                  {showValues ? (format ? format(v) : String(+v.toFixed(2))) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
