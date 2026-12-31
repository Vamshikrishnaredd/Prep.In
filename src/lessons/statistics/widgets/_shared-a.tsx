"use client";

// Helpers shared by the statistics lessons in part A (descriptive stats → choosing a test).

import { useState, type ReactNode } from "react";
import { Label, type Scale } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { incBeta, logGamma, mean, median, normalCdf, quantile, std } from "@/lib/stats";
import { randn, type Rng } from "@/lib/rng";

// ---------- numbers ----------

/** "p = 0.046", or "p < 0.0001" when it is too small to show. */
export function pIs(p: number): string {
  const t = fmtP(p);
  return t.startsWith("<") ? `p ${t}` : `p = ${t}`;
}

/** p-value for display. */
export function fmtP(p: number): string {
  if (!Number.isFinite(p)) return "—";
  if (p < 0.0001) return "< 0.0001";
  if (p < 0.001) return p.toFixed(4);
  return p.toFixed(3);
}

/** Two-sided p-value of a t statistic, computed without the 1 − cdf cancellation. */
export function tTwoSided(t: number, df: number): number {
  if (!Number.isFinite(t)) return 0;
  return incBeta(df / (df + t * t), df / 2, 0.5);
}

/** Upper-tail probability P(T > t). */
export function tUpper(t: number, df: number): number {
  const two = tTwoSided(t, df) / 2;
  return t >= 0 ? two : 1 - two;
}

/** Two-sided p-value of a z statistic. */
export const zTwoSided = (z: number) => 2 * (1 - normalCdf(Math.abs(z)));

/** F distribution density. */
export function fPdf(x: number, d1: number, d2: number): number {
  if (x <= 0) return 0;
  const lb = logGamma(d1 / 2) + logGamma(d2 / 2) - logGamma((d1 + d2) / 2);
  return Math.exp((d1 / 2) * Math.log(d1 / d2) + (d1 / 2 - 1) * Math.log(x) - ((d1 + d2) / 2) * Math.log(1 + (d1 * x) / d2) - lb);
}

/** Upper tail P(F > x). */
export function fUpper(x: number, d1: number, d2: number): number {
  if (x <= 0) return 1;
  return incBeta(d2 / (d2 + d1 * x), d2 / 2, d1 / 2);
}

/** n standard-normal draws rescaled to have mean exactly 0 and sample SD (n − 1) exactly 1. */
export function exactStandard(rng: Rng, n: number): number[] {
  const z = Array.from({ length: n }, () => randn(rng));
  const m = mean(z);
  const s = std(z, 1) || 1;
  return z.map((v) => (v - m) / s);
}

export type TTest = { t: number; df: number; p: number; se: number };

/** Student's two-sample t-test (pooled variance) from summary statistics. Difference is b − a. */
export function studentT(ma: number, sa: number, na: number, mb: number, sb: number, nb: number): TTest {
  const df = na + nb - 2;
  const sp2 = ((na - 1) * sa * sa + (nb - 1) * sb * sb) / df;
  const se = Math.sqrt(sp2 * (1 / na + 1 / nb));
  const t = (mb - ma) / se;
  return { t, df, p: tTwoSided(t, df), se };
}

/** Welch's two-sample t-test with the Welch–Satterthwaite degrees of freedom. Difference is b − a. */
export function welchT(ma: number, sa: number, na: number, mb: number, sb: number, nb: number): TTest {
  const va = (sa * sa) / na;
  const vb = (sb * sb) / nb;
  const se = Math.sqrt(va + vb);
  const df = (va + vb) ** 2 / (va ** 2 / (na - 1) + vb ** 2 / (nb - 1));
  const t = (mb - ma) / se;
  return { t, df, p: tTwoSided(t, df), se };
}

// ---------- box plots ----------

export type BoxStats = {
  q1: number;
  med: number;
  q3: number;
  iqr: number;
  loFence: number;
  hiFence: number;
  whiskLo: number;
  whiskHi: number;
  outliers: number[];
};

/** Tukey box-plot statistics (quartiles by linear interpolation, numpy's default). */
export function boxStats(xs: readonly number[]): BoxStats {
  const q1 = quantile(xs, 0.25);
  const q3 = quantile(xs, 0.75);
  const iqr = q3 - q1;
  const loFence = q1 - 1.5 * iqr;
  const hiFence = q3 + 1.5 * iqr;
  const inside = xs.filter((x) => x >= loFence && x <= hiFence);
  return {
    q1,
    med: median(xs),
    q3,
    iqr,
    loFence,
    hiFence,
    whiskLo: Math.min(...inside),
    whiskHi: Math.max(...inside),
    outliers: xs.filter((x) => x < loFence || x > hiFence),
  };
}

/** Horizontal box plot centered at data-y `y`, `h` pixels tall. */
export function BoxPlot({ s, b, y, h = 26, color = C.blue }: { s: Scale; b: BoxStats; y: number; h?: number; color?: string }) {
  const cy = s.y(y);
  const top = cy - h / 2;
  const x = s.x;
  return (
    <g>
      <line x1={x(b.whiskLo)} x2={x(b.q1)} y1={cy} y2={cy} stroke={C.text} strokeWidth={1.5} />
      <line x1={x(b.q3)} x2={x(b.whiskHi)} y1={cy} y2={cy} stroke={C.text} strokeWidth={1.5} />
      <line x1={x(b.whiskLo)} x2={x(b.whiskLo)} y1={cy - h / 4} y2={cy + h / 4} stroke={C.text} strokeWidth={1.5} />
      <line x1={x(b.whiskHi)} x2={x(b.whiskHi)} y1={cy - h / 4} y2={cy + h / 4} stroke={C.text} strokeWidth={1.5} />
      <rect x={x(b.q1)} y={top} width={Math.max(1, x(b.q3) - x(b.q1))} height={h} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.75} rx={3} />
      <line x1={x(b.med)} x2={x(b.med)} y1={top} y2={top + h} stroke={C.ink} strokeWidth={2.5} />
      {b.outliers.map((o, i) => (
        <circle key={i} cx={x(o)} cy={cy} r={4.5} fill="#fff" stroke={C.red} strokeWidth={2} />
      ))}
    </g>
  );
}

/** A plain number line at data-y `y` with ticks. */
export function NumberAxis({
  s,
  y,
  ticks,
  format = (v: number) => String(v),
  label,
}: {
  s: Scale;
  y: number;
  ticks: readonly number[];
  format?: (v: number) => string;
  label?: string;
}) {
  const py = s.y(y);
  return (
    <g>
      <line x1={s.left} x2={s.right} y1={py} y2={py} stroke={C.axis} strokeWidth={1.25} />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={s.x(t)} x2={s.x(t)} y1={py} y2={py + 5} stroke={C.axis} strokeWidth={1.25} />
          <text x={s.x(t)} y={py + 17} textAnchor="middle" fontSize={11} fill={C.muted}>
            {format(t)}
          </text>
        </g>
      ))}
      {label && (
        <text x={s.right} y={py - 6} textAnchor="end" fontSize={11.5} fontWeight={500} fill={C.text}>
          {label}
        </text>
      )}
    </g>
  );
}

/** Small vertical marker line with a label on top (for mean / median / critical values). */
export function Marker({
  s,
  x,
  y0,
  y1,
  color,
  dash,
  label,
  labelY,
  anchor = "middle",
  width = 2,
}: {
  s: Scale;
  x: number;
  y0: number;
  y1: number;
  color: string;
  dash?: string;
  label?: ReactNode;
  labelY?: number;
  anchor?: "start" | "middle" | "end";
  width?: number;
}) {
  return (
    <g>
      <line x1={s.x(x)} x2={s.x(x)} y1={s.y(y0)} y2={s.y(y1)} stroke={color} strokeWidth={width} strokeDasharray={dash} />
      {label && (
        <Label s={s} x={x} y={labelY ?? y1} dy={-5} anchor={anchor} color={color} size={11.5} weight={600}>
          {label}
        </Label>
      )}
    </g>
  );
}

// ---------- quizzes ----------

export type TFItem = { statement: ReactNode; answer: boolean; why: ReactNode };

/** A "true or false?" card game with a running score. */
export function TrueFalseQuiz({ items, title }: { items: TFItem[]; title: ReactNode }) {
  const [picks, setPicks] = useState<(boolean | null)[]>(() => items.map(() => null));
  const answered = picks.filter((p) => p !== null).length;
  const score = picks.filter((p, i) => p !== null && p === items[i].answer).length;
  return (
    <figure className="my-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-2.5 sm:px-5">
        <div className="text-sm font-semibold text-zinc-900">{title}</div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
          Score {score} / {items.length}
        </span>
      </div>
      <div className="divide-y divide-zinc-100">
        {items.map((it, i) => {
          const p = picks[i];
          const done = p !== null;
          const right = done && p === it.answer;
          return (
            <div key={i} className="px-4 py-3.5 sm:px-5">
              <div className="flex flex-wrap items-start gap-3">
                <span className="mt-0.5 font-mono text-xs font-semibold text-zinc-400">{i + 1}</span>
                <div className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-zinc-800">{it.statement}</div>
                <div className="flex shrink-0 gap-1.5 max-sm:w-full max-sm:gap-2 max-sm:pl-5">
                  {[true, false].map((v) => {
                    const chosen = p === v;
                    const cls = !done
                      ? "border-zinc-200 bg-white text-zinc-700 hover:border-indigo-300 hover:bg-indigo-50/50"
                      : v === it.answer
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : chosen
                          ? "border-rose-300 bg-rose-50 text-rose-800"
                          : "border-zinc-200 bg-white text-zinc-400";
                    return (
                      <button
                        key={String(v)}
                        type="button"
                        disabled={done}
                        onClick={() => setPicks(picks.map((q, j) => (j === i ? v : q)))}
                        className={`rounded-lg border px-3 py-1 text-[13px] font-semibold transition-colors max-sm:flex-1 ${cls}`}
                      >
                        {v ? "True" : "False"}
                      </button>
                    );
                  })}
                </div>
              </div>
              {done && (
                <div className={`pi-pop mt-2.5 rounded-lg px-3.5 py-2.5 text-[14px] leading-relaxed sm:ml-6 ${right ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950"}`}>
                  <span className="font-semibold">{right ? "Right. " : `No: it's ${it.answer ? "true" : "false"}. `}</span>
                  {it.why}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/80 px-4 py-2.5 text-[13px] text-zinc-600 sm:px-5">
        <span>
          {answered < items.length
            ? `${items.length - answered} left. Choose your answer first, then read why.`
            : score === items.length
              ? "All correct. You could explain this to a friend now."
              : "Done. Read the ones you missed once more: most people fall into these traps."}
        </span>
        <button type="button" onClick={() => setPicks(items.map(() => null))} className="font-medium text-indigo-700 hover:underline">
          Reset
        </button>
      </div>
    </figure>
  );
}
