"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { useT } from "@/components/i18n/lang";

export type Stepper = {
  /** Current step index, 0-based. */
  i: number;
  count: number;
  playing: boolean;
  atStart: boolean;
  atEnd: boolean;
  next: () => void;
  prev: () => void;
  reset: () => void;
  toggle: () => void;
  set: (i: number) => void;
};

/**
 * Step-through state with autoplay. Stops by itself on the last step.
 * If `count` shrinks (new data), the index is clamped automatically.
 */
export function useStepper(count: number, { interval = 900, initial = 0 }: { interval?: number; initial?: number } = {}): Stepper {
  const [raw, setRaw] = useState(initial);
  const [wantPlay, setWantPlay] = useState(false);
  const i = Math.max(0, Math.min(raw, count - 1));
  const atEnd = i >= count - 1;
  const playing = wantPlay && !atEnd;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setRaw((k) => Math.min(Math.min(k, count - 1) + 1, count - 1)), interval);
    return () => clearInterval(id);
  }, [playing, interval, count]);

  return {
    i,
    count,
    playing,
    atStart: i === 0,
    atEnd,
    next: () => {
      setWantPlay(false);
      setRaw(Math.min(i + 1, count - 1));
    },
    prev: () => {
      setWantPlay(false);
      setRaw(Math.max(i - 1, 0));
    },
    reset: () => {
      setWantPlay(false);
      setRaw(0);
    },
    toggle: () => {
      if (playing) setWantPlay(false);
      else {
        if (atEnd) setRaw(0);
        setWantPlay(true);
      }
    },
    set: (k: number) => {
      setWantPlay(false);
      setRaw(Math.max(0, Math.min(k, count - 1)));
    },
  };
}

/** Reset / Back / Play / Next controls with a progress bar. */
export function StepControls({ stepper, label }: { stepper: Stepper; label?: ReactNode }) {
  const t = useT();
  const { i, count, playing, atStart, atEnd } = stepper;
  const pct = count > 1 ? (i / (count - 1)) * 100 : 100;
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
        <span>{label ?? t("Step {n} of {all}", { n: i + 1, all: count })}</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-200">
        <div className="h-full rounded-full bg-indigo-500 transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
      {/* On phones the three step buttons share the row evenly, big enough to tap repeatedly. */}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={stepper.reset}
          disabled={atStart && !playing}
          className="rounded-lg px-2.5 py-1.5 text-[13px] whitespace-nowrap font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 max-sm:px-1.5 pointer-coarse:min-h-11"
        >
          {t("Reset")}
        </button>
        <div className="flex-1 max-sm:hidden" />
        <button
          type="button"
          onClick={stepper.prev}
          disabled={atStart}
          className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[13px] whitespace-nowrap font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 max-sm:flex-1 max-sm:px-1 pointer-coarse:min-h-11"
        >
          ← {t("Back")}
        </button>
        <button
          type="button"
          onClick={stepper.toggle}
          className="w-20 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[13px] whitespace-nowrap font-medium text-zinc-700 hover:bg-zinc-50 max-sm:w-auto max-sm:flex-1 max-sm:px-1 pointer-coarse:min-h-11"
        >
          {playing ? t("Pause") : atEnd ? t("Replay") : t("Play")}
        </button>
        <button
          type="button"
          onClick={stepper.next}
          disabled={atEnd}
          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-[13px] whitespace-nowrap font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-40 max-sm:flex-1 max-sm:px-1 pointer-coarse:min-h-11"
        >
          {t("Next")} →
        </button>
      </div>
    </div>
  );
}

/**
 * Calls onFrame(dt, elapsed) every animation frame while `running` is true.
 * dt is in seconds and capped at 50 ms so a background tab doesn't cause a jump.
 */
export function useAnimationFrame(running: boolean, onFrame: (dt: number, elapsed: number) => void) {
  const tick = useEffectEvent(onFrame);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const start = last;
    const loop = (now: number) => {
      // A frame's timestamp can predate the performance.now() taken above, so clamp at 0:
      // a negative dt would step simulations backwards (and index arrays at -1).
      tick(Math.min(0.05, Math.max(0, (now - last) / 1000)), Math.max(0, (now - start) / 1000));
      last = Math.max(last, now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}

/** Calls fn every `ms` while running (for simulations that add samples over time). */
export function useInterval(running: boolean, ms: number, fn: () => void) {
  const tick = useEffectEvent(fn);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => tick(), ms);
    return () => clearInterval(id);
  }, [running, ms]);
}
