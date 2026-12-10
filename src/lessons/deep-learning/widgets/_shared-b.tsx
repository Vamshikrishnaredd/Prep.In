"use client";

// Helpers shared by the part-B deep-learning lessons (regularization, CNNs, RNNs, attention,
// embeddings, LLM decoding). Pure functions and hook-free components only.

import type { ReactNode } from "react";
import { C, diverging, mix, seq, textOn } from "@/components/viz/colors";
import { fmt } from "@/lib/format";

/** Grayscale for pixel intensities in [0, 1]: 0 = white paper, 1 = ink. */
export function grayInk(v: number): string {
  return mix("#ffffff", "#18181b", Math.max(0, Math.min(1, v)));
}

/** Signed value -> diverging color, scaled so |v| = maxAbs is full saturation. */
export function signedColor(v: number, maxAbs: number): string {
  return diverging(maxAbs > 0 ? v / maxAbs : 0);
}

/** Magnitude in [0, max] -> sequential blue. */
export function magColor(v: number, max: number): string {
  return seq(max > 0 ? v / max : 0);
}

/**
 * A small image drawn as an SVG grid of square pixels. `color` maps a value to a fill;
 * `outline(i, j)` can return a stroke color to ring a pixel; `box` draws a rectangle
 * (in pixel units) on top, e.g. the current kernel window.
 */
export function PixelImage({
  data,
  size = 12,
  color = grayInk,
  gap = 0,
  outline,
  box,
  boxColor = C.orange,
  label,
  className = "",
  values,
  valueFormat,
  dim,
}: {
  data: readonly (readonly number[])[];
  /** Pixel size in SVG units. */
  size?: number;
  color?: (v: number, i: number, j: number) => string;
  gap?: number;
  outline?: (i: number, j: number) => string | undefined;
  box?: { r: number; c: number; h: number; w: number } | null;
  boxColor?: string;
  label?: ReactNode;
  className?: string;
  /** Print the value inside each pixel. */
  values?: boolean;
  valueFormat?: (v: number) => string;
  /** Fade a pixel (e.g. not yet computed). */
  dim?: (i: number, j: number) => boolean;
}) {
  const rows = data.length;
  const cols = data[0]?.length ?? 0;
  const W = cols * size;
  const H = rows * size;
  return (
    <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <svg viewBox={`-1 -1 ${W + 2} ${H + 2}`} className="block h-auto w-full" role="img" aria-label={typeof label === "string" ? label : "pixel grid"}>
        <rect x={-0.5} y={-0.5} width={W + 1} height={H + 1} fill="#ffffff" stroke={C.grid} />
        {data.map((row, i) =>
          row.map((v, j) => {
            const faded = dim?.(i, j);
            const fill = faded ? "#f4f4f5" : color(v, i, j);
            const ring = outline?.(i, j);
            return (
              <g key={`${i}-${j}`}>
                <rect
                  x={j * size + gap / 2}
                  y={i * size + gap / 2}
                  width={size - gap}
                  height={size - gap}
                  fill={fill}
                  stroke={ring ?? (gap ? "none" : "#e4e4e7")}
                  strokeWidth={ring ? 2 : 0.4}
                  style={{ transition: "fill 180ms" }}
                />
                {values && !faded && (
                  <text
                    x={j * size + size / 2}
                    y={i * size + size / 2 + size * 0.13}
                    textAnchor="middle"
                    fontSize={size * 0.36}
                    fontFamily="ui-monospace, monospace"
                    fill={textOn(fill)}
                  >
                    {valueFormat ? valueFormat(v) : fmt(v, 1, true)}
                  </text>
                )}
              </g>
            );
          }),
        )}
        {box && (
          <rect
            x={box.c * size}
            y={box.r * size}
            width={box.w * size}
            height={box.h * size}
            fill="none"
            stroke={boxColor}
            strokeWidth={Math.max(2, size * 0.12)}
            rx={2}
            style={{ transition: "x 160ms ease-out, y 160ms ease-out" }}
          />
        )}
      </svg>
      {label && <div className="text-center text-xs font-medium text-zinc-500">{label}</div>}
    </div>
  );
}

/** A vector shown as a row (or column) of colored cells, e.g. a hidden state. */
export function VectorCells({
  values,
  maxAbs = 1,
  cell = 30,
  vertical = false,
  showValues = true,
  digits = 2,
  highlight,
  className = "",
}: {
  values: readonly number[];
  maxAbs?: number;
  cell?: number;
  vertical?: boolean;
  showValues?: boolean;
  digits?: number;
  highlight?: (k: number) => boolean;
  className?: string;
}) {
  return (
    <div className={`inline-flex ${vertical ? "flex-col" : "flex-row"} gap-[2px] ${className}`}>
      {values.map((v, k) => {
        const bg = signedColor(v, maxAbs);
        return (
          <div
            key={k}
            className="flex items-center justify-center rounded-[4px] font-mono tabular-nums transition-colors duration-300"
            style={{
              width: cell,
              height: cell,
              background: bg,
              color: textOn(bg),
              fontSize: Math.max(8.5, cell * 0.3),
              boxShadow: highlight?.(k) ? `inset 0 0 0 2px ${C.ink}` : undefined,
            }}
          >
            {showValues ? fmt(v, digits) : null}
          </div>
        );
      })}
    </div>
  );
}

/** Horizontal probability bars with labels (token distributions, attention rows). */
export function ProbBars({
  items,
  max,
  color = C.blue,
  highlight,
  muted,
  ghost,
  digits = 1,
  barHeight = 20,
}: {
  items: readonly { label: ReactNode; p: number }[];
  /** Value mapped to a full-width bar (defaults to the largest p). */
  max?: number;
  color?: string;
  highlight?: (k: number) => boolean;
  /** Muted items are drawn in gray (e.g. truncated by top-k). */
  muted?: (k: number) => boolean;
  /** Optional faint reference bars (e.g. the distribution before a change). */
  ghost?: readonly number[];
  digits?: number;
  barHeight?: number;
}) {
  const top = max ?? Math.max(1e-9, ...items.map((it) => it.p), ...(ghost ?? []));
  return (
    <div className="grid gap-1">
      {items.map((it, k) => {
        const off = muted?.(k);
        const hl = highlight?.(k);
        return (
          <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.4rem] items-center gap-2 text-[13px]">
            <div className={`truncate text-right font-mono ${hl ? "font-bold text-zinc-900" : off ? "text-zinc-400 line-through" : "text-zinc-700"}`}>{it.label}</div>
            <div className="relative rounded-md bg-zinc-100" style={{ height: barHeight }}>
              {ghost && (
                <div
                  className="absolute inset-y-0 left-0 rounded-md border border-dashed border-zinc-400"
                  style={{ width: `${(100 * (ghost[k] ?? 0)) / top}%` }}
                />
              )}
              <div
                className="absolute inset-y-0 left-0 rounded-md transition-[width] duration-300 ease-out"
                style={{
                  width: `${((100 * it.p) / top).toFixed(3)}%`,
                  backgroundColor: off ? "#d4d4d8" : color,
                  boxShadow: hl ? `0 0 0 2px ${C.ink}` : undefined,
                }}
              />
            </div>
            <div className={`text-right font-mono tabular-nums ${off ? "text-zinc-400" : "text-zinc-800"}`}>{(it.p * 100).toFixed(digits)}%</div>
          </div>
        );
      })}
    </div>
  );
}

/** A pill-shaped token chip. */
export function TokenChip({
  children,
  active,
  tint,
  onClick,
  title,
}: {
  children: ReactNode;
  active?: boolean;
  /** Background color (e.g. attention weight). */
  tint?: string;
  onClick?: () => void;
  title?: string;
}) {
  const bg = tint ?? (active ? C.indigo : "#f4f4f5");
  const cls = `inline-flex items-center rounded-lg px-2 py-1 font-mono text-[13px] transition-colors duration-200 ${
    active ? "ring-2 ring-zinc-900" : "ring-1 ring-zinc-200"
  } ${onClick ? "cursor-pointer hover:ring-indigo-400" : ""}`;
  const style = { background: bg, color: textOn(bg) };
  return onClick ? (
    <button type="button" onClick={onClick} title={title} className={cls} style={style} aria-pressed={active}>
      {children}
    </button>
  ) : (
    <span title={title} className={cls} style={style}>
      {children}
    </span>
  );
}

/** Small "pill" stat used inside diagrams. */
export function Chip({ children, color = C.text }: { children: ReactNode; color?: string }) {
  return (
    <span className="inline-flex items-center rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-zinc-200" style={{ color }}>
      {children}
    </span>
  );
}

/** Numerically safe log-sum-exp. */
export function logSumExp(xs: readonly number[]): number {
  const m = Math.max(...xs);
  if (!Number.isFinite(m)) return m;
  let s = 0;
  for (const x of xs) s += Math.exp(x - m);
  return m + Math.log(s);
}

/** Shannon entropy in nats. */
export function entropy(ps: readonly number[]): number {
  let h = 0;
  for (const p of ps) if (p > 0) h -= p * Math.log(p);
  return h;
}

/** Cosine similarity of two equal-length vectors. */
export function cosine(a: readonly number[], b: readonly number[]): number {
  let d = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    d += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? d / Math.sqrt(na * nb) : 0;
}

export function dotN(a: readonly number[], b: readonly number[]): number {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += a[i] * b[i];
  return d;
}

/** Format a big integer with thin separators: 1234567 -> "1,234,567". */
export function big(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

/** Human-readable bytes. */
export function bytes(n: number): string {
  const u = ["B", "KB", "MB", "GB", "TB"];
  let k = 0;
  let v = n;
  while (v >= 1024 && k < u.length - 1) {
    v /= 1024;
    k++;
  }
  return `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)} ${u[k]}`;
}

/** Compact number: 1.2k, 3.4M, 5.6B. */
export function compact(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e12) return `${+(n / 1e12).toFixed(2)}T`;
  if (a >= 1e9) return `${+(n / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${+(n / 1e6).toFixed(2)}M`;
  if (a >= 1e4) return `${+(n / 1e3).toFixed(1)}k`;
  return big(n);
}
