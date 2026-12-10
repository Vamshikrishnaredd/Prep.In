"use client";

// Helpers shared by the part-b puzzle lessons (poisoned wine, airplane seat, broken stick,
// gambler's ruin, coupon collector).

import { useState, type ReactNode } from "react";
import { Figure } from "@/components/viz/figure";
import { Button, Slider } from "@/components/viz/controls";
import { HLine, Label, Plot, Polyline } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";

export type GuessFormat = "int" | "pct" | "pct1" | "dec2" | "dec3";

/** Thousands separator without toLocaleString (server and client must render the same string). */
export function commas(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatGuess(v: number, f: GuessFormat): string {
  switch (f) {
    case "pct":
      return `${(v * 100).toFixed(0)}%`;
    case "pct1":
      return `${(v * 100).toFixed(1)}%`;
    case "dec2":
      return v.toFixed(2);
    case "dec3":
      return v.toFixed(3);
    default:
      return commas(v);
  }
}

/**
 * "Make your guess": commit to a number before the lesson reveals the answer.
 * With `log`, the slider moves on a log scale (for answers spanning orders of magnitude).
 */
export function MakeYourGuess({
  question,
  min,
  max,
  step = 1,
  initial,
  answer,
  format = "int",
  log = false,
  tolerance = 0.03,
  reveal,
  typical,
  answerLabel,
}: {
  question: ReactNode;
  min: number;
  max: number;
  step?: number;
  initial: number;
  answer: number;
  format?: GuessFormat;
  log?: boolean;
  /** "Spot on" if the guess is within this fraction of the slider's range. */
  tolerance?: number;
  /** Shown after the guess is locked in. */
  reveal: ReactNode;
  /** What most people guess (shown after locking in). */
  typical?: ReactNode;
  /** Override the formatted answer text. */
  answerLabel?: string;
}) {
  const [guess, setGuess] = useState(initial);
  const [locked, setLocked] = useState(false);

  const pos = (v: number) => (log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min));
  const fromPos = (t: number) => (log ? min * (max / min) ** t : min + t * (max - min));
  const snap = (v: number) => Math.max(min, Math.min(max, Math.round(v / step) * step));

  const err = Math.abs(pos(guess) - pos(answer));
  const verdict =
    err <= tolerance
      ? { text: "Spot on. Now let's see why.", cls: "bg-emerald-50 text-emerald-900 ring-emerald-200" }
      : err <= tolerance * 4
        ? { text: "Close, but not quite. The details below matter.", cls: "bg-amber-50 text-amber-950 ring-amber-200" }
        : { text: "Way off, and you're in good company: most people miss this one.", cls: "bg-rose-50 text-rose-900 ring-rose-200" };

  const shown = formatGuess(guess, format);
  const truth = answerLabel ?? formatGuess(answer, format);
  const gp = Math.max(0, Math.min(1, pos(guess))) * 100;
  const ap = Math.max(0, Math.min(1, pos(answer))) * 100;

  return (
    <Figure title="Make your guess" tag="Predict first" caption="Commit to a number before reading on. Predicting first is what makes the answer stick.">
      <div className="text-[15px] font-medium leading-relaxed text-zinc-900">{question}</div>
      <div className="mt-4 grid items-center gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <div className="rounded-xl bg-indigo-50 px-3 py-3 text-center ring-1 ring-indigo-100">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">Your guess</div>
          <div className="font-mono text-3xl font-bold tabular-nums text-zinc-900">{shown}</div>
        </div>
        <div>
          {log ? (
            <Slider
              label="Drag to guess"
              value={Math.round(pos(guess) * 1000)}
              min={0}
              max={1000}
              step={1}
              disabled={locked}
              format={() => shown}
              onChange={(t) => setGuess(snap(fromPos(t / 1000)))}
            />
          ) : (
            <Slider label="Drag to guess" value={guess} min={min} max={max} step={step} disabled={locked} format={() => shown} onChange={(v) => setGuess(snap(v))} />
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {!locked ? (
              <Button variant="primary" onClick={() => setLocked(true)}>
                Lock in my guess
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setLocked(false)}>
                Change my guess
              </Button>
            )}
          </div>
        </div>
      </div>

      {locked && (
        <div className="pi-pop mt-5 space-y-3">
          <div className="relative mx-2 h-14">
            <div className="absolute inset-x-0 top-6 h-2 rounded-full bg-zinc-200" />
            <div
              className="absolute top-6 h-2 rounded-full bg-rose-300/70"
              style={{ left: `${Math.min(gp, ap)}%`, width: `${Math.abs(gp - ap)}%` }}
            />
            <div className="absolute top-0 -translate-x-1/2 text-center" style={{ left: `${gp}%` }}>
              <div className="whitespace-nowrap text-[11px] font-semibold text-indigo-700">You: {shown}</div>
              <div className="mx-auto mt-0.5 size-4 rounded-full border-2 border-white bg-indigo-600 shadow" />
            </div>
            <div className="pi-pop absolute top-5 -translate-x-1/2 text-center" style={{ left: `${ap}%` }}>
              <div className="mx-auto size-4 rotate-45 rounded-[3px] border-2 border-white bg-emerald-600 shadow" />
              <div className="mt-0.5 whitespace-nowrap text-[11px] font-semibold text-emerald-700">Answer: {truth}</div>
            </div>
          </div>
          <div className={`rounded-xl px-4 py-3 text-[14.5px] leading-relaxed ring-1 ${verdict.cls}`}>
            <span className="font-semibold">{verdict.text}</span> {typical}
          </div>
          <div className="rounded-xl bg-zinc-50 px-4 py-3 text-[14.5px] leading-relaxed text-zinc-800 ring-1 ring-zinc-200">{reveal}</div>
        </div>
      )}
    </Figure>
  );
}

const LOG_TICKS = [0, 1, 2, 3, 4, 5, 6];
const LOG_TICK_TEXT = ["1", "10", "100", "1k", "10k", "100k", "1M"];

/**
 * Running estimate vs number of trials (log x axis), with the exact answer as a dashed line.
 * `history` holds [trials, estimate] pairs.
 */
export function ConvergencePlot({
  history,
  theory,
  y,
  theoryLabel,
  height = 220,
  color = C.blue,
  maxTrials = 10000,
  ariaLabel = "Running estimate versus number of trials",
  formatY,
}: {
  history: readonly (readonly [number, number])[];
  theory: number;
  y: [number, number];
  theoryLabel: string;
  height?: number;
  color?: string;
  maxTrials?: number;
  ariaLabel?: string;
  formatY?: (v: number) => string;
}) {
  const xmax = Math.max(1, Math.log10(Math.max(10, maxTrials)));
  const pts = history.filter((h) => h[0] >= 1).map((h) => [Math.log10(h[0]), Math.max(y[0], Math.min(y[1], h[1]))] as [number, number]);
  return (
    <Plot
      x={[0, xmax]}
      y={y}
      height={height}
      xTicks={LOG_TICKS.filter((t) => t <= xmax + 1e-9)}
      formatX={(v) => LOG_TICK_TEXT[Math.round(v)] ?? String(v)}
      formatY={formatY}
      xLabel="trials (log scale)"
      yLabel="estimate"
      ariaLabel={ariaLabel}
      overlay={(s) => (
        <Label s={s} x={xmax} y={theory} dx={-4} dy={-7} anchor="end" color={C.ink} size={11.5}>
          {theoryLabel}
        </Label>
      )}
    >
      {(s) => (
        <>
          <HLine s={s} y={theory} color={C.ink} dash="6 4" width={1.5} />
          {pts.length > 1 && <Polyline s={s} points={pts} color={color} width={2.25} />}
          {pts.length > 0 && <circle cx={s.x(pts[pts.length - 1][0])} cy={s.y(pts[pts.length - 1][1])} r={4.5} fill={color} stroke="#fff" strokeWidth={1.5} />}
        </>
      )}
    </Plot>
  );
}

/** Append [trials, estimate] to a history, thinning it so it never exceeds ~600 points. */
export function pushHistory(h: readonly (readonly [number, number])[], trials: number, est: number): [number, number][] {
  const next = [...h, [trials, est] as [number, number]] as [number, number][];
  if (next.length <= 600) return next;
  return next.filter((_, i) => i % 2 === 0 || i === next.length - 1);
}
