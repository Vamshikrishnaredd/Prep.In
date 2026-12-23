"use client";

// Shared pieces for the OS & Networking lessons: animation keyframes, a sequence-diagram
// renderer (messages animating between lanes), Gantt bars, per-job timelines and small controls.

import type { CSSProperties, ReactNode } from "react";
import { C } from "@/components/viz/colors";
import { niceTicks } from "@/components/viz/plot";

// ------------------------------------------------------------------
// Keyframes. Rendered once per page (React hoists and de-duplicates <style href precedence>).
// ------------------------------------------------------------------

const ANIM_CSS = `
@keyframes osn-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes osn-fly {
  0% { transform: translate(calc(var(--x0) * 1px), calc(var(--y0) * 1px)); opacity: 1; }
  88% { opacity: 1; }
  100% { transform: translate(calc(var(--x1) * 1px), calc(var(--y1) * 1px)); opacity: 0; }
}
@keyframes osn-fly-stay {
  0% { transform: translate(calc(var(--x0) * 1px), calc(var(--y0) * 1px)); }
  100% { transform: translate(calc(var(--x1) * 1px), calc(var(--y1) * 1px)); }
}
@keyframes osn-rt {
  0% { transform: translate(calc(var(--x0) * 1px), calc(var(--y0) * 1px)); opacity: 1; }
  48% { transform: translate(calc(var(--x1) * 1px), calc(var(--y1) * 1px)); }
  52% { transform: translate(calc(var(--x1) * 1px), calc(var(--y1) * 1px)); }
  94% { opacity: 1; }
  100% { transform: translate(calc(var(--x0) * 1px), calc(var(--y0) * 1px)); opacity: 0; }
}
@keyframes osn-appear { from { opacity: 0; } to { opacity: 1; } }
@keyframes osn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes osn-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
.osn-pulse { animation: osn-pulse 1.1s ease-in-out infinite; }
.osn-shake { animation: osn-shake 0.25s ease-in-out 2; }
@media (prefers-reduced-motion: reduce) {
  .osn-anim, .osn-pulse, .osn-shake { animation: none !important; }
}
`;

/** Include once inside any widget that uses the osn-* animations. */
export function AnimStyles() {
  return (
    <style href="osn-anim-v1" precedence="default">
      {ANIM_CSS}
    </style>
  );
}

/** Inline style for an element that flies from (x0, y0) to (x1, y1) in SVG user units. */
export function flyStyle(x0: number, y0: number, x1: number, y1: number, ms = 700, kind: "fly" | "stay" | "rt" = "fly", delayMs = 0): CSSProperties {
  const name = kind === "fly" ? "osn-fly" : kind === "stay" ? "osn-fly-stay" : "osn-rt";
  const end = kind === "rt" ? [x0, y0] : [x1, y1];
  return {
    ["--x0" as string]: x0,
    ["--y0" as string]: y0,
    ["--x1" as string]: x1,
    ["--y1" as string]: y1,
    transform: `translate(${end[0]}px, ${end[1]}px)`,
    opacity: kind === "stay" ? 1 : 0,
    animation: `${name} ${ms}ms ease-in-out ${delayMs}ms both`,
  };
}

// ------------------------------------------------------------------
// Sequence diagram
// ------------------------------------------------------------------

export type SeqLane = { id: string; label: string; sub?: string; color?: string };

export type SeqMsg = {
  from: string;
  to: string;
  label: string;
  detail?: string;
  color?: string;
  dashed?: boolean;
  /** Arrow stops halfway with a red X. */
  lost?: boolean;
  /** Draw a note box spanning from..to instead of an arrow. */
  note?: boolean;
  /** Small padlock before the label (encrypted record). */
  locked?: boolean;
  /** State shown in the left / right margin after this row (for the first / last lane). */
  leftState?: string;
  rightState?: string;
};

function Padlock({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden>
      <path d="M-3.2,-3 v-2.2 a3.2,3.2 0 0 1 6.4,0 v2.2" fill="none" stroke={color} strokeWidth={1.4} />
      <rect x={-4.6} y={-3.2} width={9.2} height={7} rx={1.4} fill={color} />
    </g>
  );
}

/**
 * Lanes with lifelines; messages are slanted arrows (they take time to cross the network).
 * `shown` messages are drawn; the last shown one animates (line draws itself, a packet flies).
 */
export function SequenceDiagram({
  lanes,
  messages,
  shown,
  ariaLabel,
  width = 680,
  rowH = 46,
  margin = 104,
  animate = true,
  highlight,
}: {
  lanes: SeqLane[];
  messages: SeqMsg[];
  shown: number;
  ariaLabel: string;
  width?: number;
  rowH?: number;
  /** Width of the left/right margins used for state chips. */
  margin?: number;
  animate?: boolean;
  /** Index of a message to emphasize (defaults to the last shown). */
  highlight?: number;
}) {
  const top = 50;
  const height = top + messages.length * rowH + 14;
  const usable = width - 2 * margin;
  const laneX = new Map(lanes.map((l, i) => [l.id, lanes.length === 1 ? width / 2 : margin + (usable * i) / (lanes.length - 1)]));
  const hi = highlight ?? shown - 1;
  const hasLeft = messages.some((m) => m.leftState);
  const hasRight = messages.some((m) => m.rightState);

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className="block h-auto w-full select-none" style={{ fontVariantNumeric: "tabular-nums" }}>
        {/* lane headers and lifelines */}
        {lanes.map((l) => {
          const x = laneX.get(l.id) ?? 0;
          const col = l.color ?? C.ink;
          return (
            <g key={l.id}>
              <line x1={x} x2={x} y1={top - 4} y2={height - 6} stroke={C.faint} strokeDasharray="3 4" strokeWidth={1.25} />
              <rect x={x - 62} y={4} width={124} height={l.sub ? 38 : 30} rx={9} fill="#fff" stroke={col} strokeWidth={1.75} />
              <text x={x} y={l.sub ? 20 : 24} textAnchor="middle" fontSize={13} fontWeight={650} fill={col}>
                {l.label}
              </text>
              {l.sub && (
                <text x={x} y={34} textAnchor="middle" fontSize={10.5} fill={C.muted}>
                  {l.sub}
                </text>
              )}
            </g>
          );
        })}
        {hasLeft && (
          <text x={8} y={top - 6} fontSize={10} fontWeight={600} fill={C.faint} letterSpacing={0.6}>
            STATE
          </text>
        )}
        {hasRight && (
          <text x={width - 8} y={top - 6} textAnchor="end" fontSize={10} fontWeight={600} fill={C.faint} letterSpacing={0.6}>
            STATE
          </text>
        )}

        {messages.map((m, k) => {
          if (k >= shown) return null;
          const y0 = top + k * rowH + 10;
          const y1 = y0 + rowH * 0.5;
          const xf = laneX.get(m.from) ?? 0;
          const xt = laneX.get(m.to) ?? 0;
          const col = m.color ?? C.blue;
          const isActive = animate && k === shown - 1;
          const emph = k === hi;
          const faded = !emph && shown > 1 ? 0.78 : 1;

          const states = (
            <>
              {m.leftState && (
                <g className={isActive ? "osn-anim" : undefined} style={isActive ? { animation: "osn-appear 300ms ease-out 550ms both" } : undefined}>
                  <rect x={4} y={y1 - 11} width={margin - 22} height={19} rx={5} fill={emph ? C.ink : "#f4f4f5"} />
                  <text x={4 + (margin - 22) / 2} y={y1 + 2.5} textAnchor="middle" fontSize={9.5} fontWeight={650} fill={emph ? "#fff" : C.text} fontFamily="ui-monospace, monospace">
                    {m.leftState}
                  </text>
                </g>
              )}
              {m.rightState && (
                <g className={isActive ? "osn-anim" : undefined} style={isActive ? { animation: "osn-appear 300ms ease-out 550ms both" } : undefined}>
                  <rect x={width - margin + 18} y={y1 - 11} width={margin - 22} height={19} rx={5} fill={emph ? C.ink : "#f4f4f5"} />
                  <text x={width - margin + 18 + (margin - 22) / 2} y={y1 + 2.5} textAnchor="middle" fontSize={9.5} fontWeight={650} fill={emph ? "#fff" : C.text} fontFamily="ui-monospace, monospace">
                    {m.rightState}
                  </text>
                </g>
              )}
            </>
          );

          if (m.note) {
            const xa = Math.min(xf, xt) - 50;
            const xb = Math.max(xf, xt) + 50;
            return (
              <g key={k} opacity={faded} className={isActive ? "osn-anim" : undefined} style={isActive ? { animation: "osn-appear 400ms ease-out both" } : undefined}>
                <rect x={xa} y={y0 - 2} width={xb - xa} height={rowH - 12} rx={8} fill={col} fillOpacity={0.1} stroke={col} strokeOpacity={0.5} />
                <text x={(xa + xb) / 2} y={y0 + (m.detail ? 13 : 19)} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.ink}>
                  {m.label}
                </text>
                {m.detail && (
                  <text x={(xa + xb) / 2} y={y0 + 27} textAnchor="middle" fontSize={10.5} fill={C.text}>
                    {m.detail}
                  </text>
                )}
                {states}
              </g>
            );
          }

          const xe = m.lost ? xf + (xt - xf) * 0.55 : xt;
          const ye = m.lost ? y0 + (y1 - y0) * 0.55 : y1;
          const dir = Math.sign(xt - xf) || 1;
          const len = Math.hypot(xe - xf, ye - y0);
          const ux = (xe - xf) / len;
          const uy = (ye - y0) / len;
          const hx = xe - ux * 9;
          const hy = ye - uy * 9;
          const mx = (xf + xt) / 2;
          const my = (y0 + y1) / 2;
          return (
            <g key={k} opacity={faded}>
              <line
                x1={xf}
                y1={y0}
                x2={hx}
                y2={hy}
                stroke={col}
                strokeWidth={emph ? 2.6 : 2}
                strokeDasharray={m.dashed ? "6 4" : isActive ? "1" : undefined}
                pathLength={isActive && !m.dashed ? 1 : undefined}
                className={isActive ? "osn-anim" : undefined}
                style={isActive && !m.dashed ? { animation: "osn-draw 650ms ease-in-out both" } : undefined}
              />
              {!m.lost && (
                <path
                  d={`M${xe},${ye}L${hx - uy * 5},${hy + ux * 5}L${hx + uy * 5},${hy - ux * 5}Z`}
                  fill={col}
                  className={isActive ? "osn-anim" : undefined}
                  style={isActive ? { animation: "osn-appear 150ms ease-out 560ms both" } : undefined}
                />
              )}
              {m.lost && (
                <g stroke={C.red} strokeWidth={3} strokeLinecap="round" className={isActive ? "osn-anim" : undefined} style={isActive ? { animation: "osn-appear 150ms ease-out 560ms both" } : undefined}>
                  <line x1={xe - 7} y1={ye - 7} x2={xe + 7} y2={ye + 7} />
                  <line x1={xe - 7} y1={ye + 7} x2={xe + 7} y2={ye - 7} />
                </g>
              )}
              {isActive && (
                <g className="osn-anim" style={flyStyle(xf, y0, xe, ye, 650)}>
                  <circle r={6.5} fill={col} stroke="#fff" strokeWidth={2} />
                </g>
              )}
              <text
                x={mx}
                y={my - 7 - (dir > 0 ? 0 : 0)}
                textAnchor="middle"
                fontSize={12.5}
                fontWeight={700}
                fill={m.lost ? C.red : col}
                paintOrder="stroke"
                stroke="#fff"
                strokeWidth={4}
                strokeLinejoin="round"
              >
                {m.label}
              </text>
              {m.locked && <Padlock x={mx - m.label.length * 4.1 - 12} y={my - 11} color={col} />}
              {m.detail && (
                <text
                  x={mx}
                  y={my + 15}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill={C.text}
                  fontFamily="ui-monospace, monospace"
                  paintOrder="stroke"
                  stroke="#fff"
                  strokeWidth={4}
                  strokeLinejoin="round"
                >
                  {m.detail}
                </text>
              )}
              {states}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------
// Gantt chart (one CPU) and per-job timelines
// ------------------------------------------------------------------

export type GanttSeg = { start: number; end: number; label?: string; color?: string; kind?: "run" | "idle" | "cs" };

const IDLE_BG = "repeating-linear-gradient(135deg, #f4f4f5 0 6px, #e4e4e7 6px 8px)";

function tickStep(total: number) {
  if (total <= 12) return 1;
  if (total <= 30) return 2;
  if (total <= 60) return 5;
  if (total <= 150) return 10;
  return niceTicks(0, total, 10)[1] ?? 20;
}

/** Integer time axis labels under a bar of width 100%. */
export function TimeAxis({ total, ticks, unit = "" }: { total: number; ticks?: number[]; unit?: string }) {
  const step = tickStep(total);
  const ts = ticks ?? Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => i * step);
  return (
    <div className="relative mt-1 h-4 font-mono text-[10.5px] text-zinc-500">
      {ts.map((t) => (
        <span key={t} className="absolute -translate-x-1/2" style={{ left: `${(t / total) * 100}%` }}>
          {t}
          {unit}
        </span>
      ))}
    </div>
  );
}

/** A single-CPU Gantt bar. Segments after `cursor` are hidden, the current one grows. */
export function GanttBar({ segs, total, cursor = Infinity, height = 40, showCursor = false, className = "" }: { segs: GanttSeg[]; total: number; cursor?: number; height?: number; showCursor?: boolean; className?: string }) {
  const cur = Math.min(cursor, total);
  return (
    <div className={className}>
      <div className="relative overflow-hidden rounded-lg bg-zinc-100 ring-1 ring-zinc-200" style={{ height }}>
        {segs.map((sg, i) => {
          if (sg.start >= cur) return null;
          const end = Math.min(sg.end, cur);
          const w = ((end - sg.start) / total) * 100;
          const isIdle = sg.kind === "idle";
          const isCs = sg.kind === "cs";
          const bg = isIdle ? undefined : isCs ? C.ink : (sg.color ?? C.blue);
          return (
            <div
              key={i}
              className="absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-white/80 text-[12px] font-bold"
              style={{
                left: `${(sg.start / total) * 100}%`,
                width: `${w}%`,
                background: isIdle ? IDLE_BG : bg,
                color: isIdle ? C.muted : "#fff",
              }}
              title={`${sg.label ?? (isIdle ? "idle" : isCs ? "context switch" : "")} ${sg.start}–${sg.end}`}
            >
              {!isCs && w > 3.2 && <span className="truncate px-0.5">{isIdle ? (w > 6 ? "idle" : "") : sg.label}</span>}
            </div>
          );
        })}
        {showCursor && cur < total && <div className="absolute inset-y-0 w-0.5 bg-zinc-900" style={{ left: `${(cur / total) * 100}%` }} />}
      </div>
      <TimeAxis total={total} />
    </div>
  );
}

export type JobTimelineRow = {
  label: string;
  color: string;
  arrival: number;
  runs: [number, number][];
  finish: number;
  note?: ReactNode;
  /** Aggregate row: no waiting hatch and no arrival marker. */
  plain?: boolean;
};

/** One row per job: arrival marker, hatched waiting, solid running. */
export function JobTimeline({ rows, total, cursor = Infinity, labelW = 44 }: { rows: JobTimelineRow[]; total: number; cursor?: number; labelW?: number }) {
  const cur = Math.min(cursor, total);
  return (
    <div className="space-y-1.5">
      {rows.map((r, i) => {
        const waitBg = `repeating-linear-gradient(135deg, ${r.color}33 0 5px, ${r.color}14 5px 9px)`;
        const end = Math.min(r.finish, cur);
        return (
          <div key={i} className="flex items-center gap-2">
            <div className="shrink-0 text-right font-mono text-[11.5px] font-semibold" style={{ width: labelW, color: r.color }}>
              {r.label}
            </div>
            <div className="relative h-5 min-w-0 flex-1 rounded bg-zinc-50 ring-1 ring-zinc-100">
              {!r.plain && r.arrival < cur && end > r.arrival && (
                <div className="absolute inset-y-0.5 rounded-sm" style={{ left: `${(r.arrival / total) * 100}%`, width: `${((end - r.arrival) / total) * 100}%`, background: waitBg }} />
              )}
              {r.runs.map(([a, b], k) =>
                a >= cur ? null : (
                  <div
                    key={k}
                    className="absolute inset-y-0 rounded-sm"
                    style={{ left: `${(a / total) * 100}%`, width: `${((Math.min(b, cur) - a) / total) * 100}%`, background: r.color }}
                  />
                ),
              )}
              {!r.plain && r.arrival <= cur && (
                <div className="absolute -top-1 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[6px] border-x-transparent" style={{ left: `${(r.arrival / total) * 100}%`, borderTopColor: C.ink }} />
              )}
            </div>
            {r.note !== undefined && <div className="w-16 shrink-0 text-right font-mono text-[11px] text-zinc-600">{r.note}</div>}
          </div>
        );
      })}
      <div className="flex gap-2">
        <div className="shrink-0" style={{ width: labelW }} />
        <div className="min-w-0 flex-1">
          <TimeAxis total={total} />
        </div>
        {rows.some((r) => r.note !== undefined) && <div className="w-16 shrink-0" />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// Small UI bits
// ------------------------------------------------------------------

/** − value + stepper for editable tables. */
export function NumStepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-lg bg-white ring-1 ring-zinc-200">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="px-2 py-0.5 text-sm font-semibold text-zinc-500 hover:text-zinc-900 disabled:opacity-30"
      >
        −
      </button>
      <span className="w-6 text-center font-mono text-[13px] font-semibold tabular-nums text-zinc-900">{value}</span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="px-2 py-0.5 text-sm font-semibold text-zinc-500 hover:text-zinc-900 disabled:opacity-30"
      >
        +
      </button>
    </div>
  );
}

/** Rounded label; pass a color for a tinted chip. */
export function Chip({ children, color, solid = false, className = "" }: { children: ReactNode; color?: string; solid?: boolean; className?: string }) {
  const col = color ?? C.muted;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11.5px] font-semibold ${className}`}
      style={solid ? { background: col, color: "#fff" } : { background: `${col}1a`, color: col, boxShadow: `inset 0 0 0 1px ${col}40` }}
    >
      {children}
    </span>
  );
}

/** Small uppercase heading inside a figure. */
export function PanelTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 ${className}`}>{children}</div>;
}
