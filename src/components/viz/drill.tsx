"use client";

// Timed exam-style practice: endless generated multiple-choice questions, a pace bar, and worked solutions.

import { useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { mulberry32, type Rng } from "@/lib/rng";
import { Figure } from "./figure";
import { Button } from "./controls";
import { useInterval } from "./stepper";
import { C } from "./colors";

export type { Rng };

export type DrillQuestion = {
  prompt: ReactNode;
  options: ReactNode[];
  /** Index of the correct option. */
  answer: number;
  /** Worked solution, shown after answering. */
  solution: ReactNode;
  /** Optional exam shortcut, shown under the solution. */
  shortcut?: ReactNode;
  /** Set on questions that are one part of a case-let (several questions on one data block). */
  caselet?: boolean;
};

/** Integer in [lo, hi], both ends included. */
export function ri(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** One random element. */
export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Shuffles the correct value in with distractors. Duplicates (and copies of the answer) are dropped; numeric options
 * are rounded to 2 decimals and padded with nearby values so there are always `n` distinct choices. Text options can't be
 * padded: pass at least 4 text distractors so a duplicate still leaves 4 choices.
 */
export function choices<T extends string | number>(rng: Rng, correct: T, distractors: readonly T[], n = 4): { options: T[]; answer: number } {
  // Numbers are rounded to 2 decimals so no option shows float noise like 653.3333333333334.
  const tidy = (v: T): T => (typeof v === "number" ? ((Math.round(v * 100) / 100) as T) : v);
  correct = tidy(correct);
  const seen = new Set<string>([String(correct)]);
  const pool: T[] = [];
  for (const raw of distractors) {
    const d = tidy(raw);
    const k = String(d);
    if (!seen.has(k) && pool.length < n - 1 && (typeof d !== "number" || Number.isFinite(d))) {
      seen.add(k);
      pool.push(d);
    }
  }
  if (typeof correct === "number") {
    const step = Number.isInteger(correct) ? 1 : 0.5;
    for (let k = 1; pool.length < n - 1 && k < 50; k++) {
      for (const v of [correct + k * step, correct - k * step]) {
        if (pool.length < n - 1 && !seen.has(String(v)) && v > 0) {
          seen.add(String(v));
          pool.push(v as T);
        }
      }
    }
  }
  const options = [correct, ...pool];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { options, answer: options.indexOf(correct) };
}

const LETTERS = ["A", "B", "C", "D", "E"];

type Result = { ok: boolean; ms: number; skip?: boolean };

export function PracticeDrill({
  title = "Timed practice",
  caption,
  generate,
  count = 10,
  target = 40,
  seed = 1,
  negative = 0,
  passMark = 0.6,
}: {
  title?: ReactNode;
  caption?: ReactNode;
  /** Build one question from a seeded random source. Choose the answer first and derive the givens, so it is always exact. */
  generate: (rng: Rng) => DrillQuestion;
  /** Questions per round. */
  count?: number;
  /** Target seconds per question (exam pace). */
  target?: number;
  seed?: number;
  /** Exam negative marking: marks lost per wrong answer (e.g. 0.25). When set, questions can also be left blank. */
  negative?: number;
  /** Pass mark as a fraction of the round (used with `negative`). */
  passMark?: number;
}) {
  const [round, setRound] = useState(seed);
  const [idx, setIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);
  const [best, setBest] = useState<number | null>(null);

  const q = useMemo(() => generate(mulberry32(round * 7919 + idx * 104729 + 17)), [generate, round, idx]);
  const done = results.length === count && picked !== null && idx === count - 1;
  const answering = started && picked === null;
  // One clock for the whole round: answers and question starts are stamped from it (±0.2 s is plenty for pacing).
  useInterval(started && !done, 200, () => setNow(performance.now()));

  const elapsed = answering ? Math.max(0, now - t0) / 1000 : picked !== null ? (results[results.length - 1]?.ms ?? 0) / 1000 : 0;
  const frac = Math.min(1, elapsed / target);
  const late = elapsed > target;
  const correct = results.filter((r) => r.ok).length;
  const wrong = results.filter((r) => !r.ok && !r.skip).length;
  const blank = results.length - correct - wrong;
  const marks = correct - negative * wrong;
  const fmt = (v: number) => String(Math.round(v * 100) / 100).replace("-", "−");
  let streak = 0;
  for (let k = results.length - 1; k >= 0 && results[k].ok; k--) streak++;

  function start() {
    const t = performance.now();
    setStarted(true);
    setT0(t);
    setNow(t);
  }
  function answer(i: number) {
    if (!started || picked !== null) return;
    const ms = Math.max(0, now - t0);
    const next = [...results, { ok: i === q.answer, ms, skip: i < 0 }];
    setPicked(i);
    setResults(next);
    if (next.length === count) {
      const score = next.filter((r) => r.ok).length - negative * next.filter((r) => !r.ok && !r.skip).length;
      setBest((b) => (b === null ? score : Math.max(b, score)));
    }
  }
  function nextQuestion() {
    if (picked === null || idx >= count - 1) return;
    setIdx(idx + 1);
    setPicked(null);
    setT0(now);
  }
  function newRound() {
    const t = performance.now();
    setRound(Math.floor(Math.random() * 1e9));
    setIdx(0);
    setPicked(null);
    setResults([]);
    setStarted(true);
    setT0(t);
    setNow(t);
  }
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const k = e.key.toLowerCase();
    const n = k.length === 1 ? ("12345".indexOf(k) >= 0 ? "12345".indexOf(k) : "abcde".indexOf(k)) : -1;
    if (n >= 0 && n < q.options.length && picked === null) {
      e.preventDefault();
      answer(n);
    } else if (negative > 0 && (k === "0" || k === "s") && picked === null) {
      e.preventDefault();
      answer(-1);
    } else if ((k === "enter" || k === "arrowright") && picked !== null && !done) {
      e.preventDefault();
      nextQuestion();
    }
  }

  const avg = results.length ? results.reduce((a, r) => a + r.ms, 0) / results.length / 1000 : 0;

  return (
    <Figure
      title={title}
      tag="Timed practice"
      caption={
        caption ?? (
          <>
            Fresh numbers every round. Aim for {target} seconds a question, the pace most exams need.
            {negative > 0 ? ` Exam marking: +1 for a right answer, −${negative} for a wrong one, 0 if you leave it blank.` : ""}
            <span className="pointer-coarse:hidden"> Keys: 1–5 to answer,{negative > 0 ? " S to leave it blank," : ""} Enter for the next question.</span>
          </>
        )
      }
    >
      <div onKeyDown={onKey} className="p-1.5 sm:p-5">
        {!started ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="text-lg font-semibold text-zinc-900">
              {count} questions · {target} s each{negative > 0 ? ` · −${negative} per wrong answer` : ""}
            </div>
            <p className="max-w-md text-sm text-zinc-600">Work it out on paper, pick an option, then read the solution and the shortcut.</p>
            <Button variant="primary" onClick={start}>
              Start the round
            </Button>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <span className="font-semibold text-zinc-700">
                Question {idx + 1} / {count}
              </span>
              <span className="flex gap-3 tabular-nums text-zinc-600">
                <span>
                  {negative > 0 ? (
                    <>
                      Marks <strong className="text-zinc-900">{fmt(marks)}</strong>/{results.length}
                    </>
                  ) : (
                    <>
                      Score <strong className="text-zinc-900">{correct}</strong>/{results.length}
                    </>
                  )}
                </span>
                {streak >= 2 && <span className="font-semibold text-emerald-700">Streak {streak}</span>}
                <span className={late ? "font-semibold text-orange-700" : ""}>{elapsed.toFixed(1)} s</span>
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100" aria-hidden>
              <div
                className="h-full rounded-full transition-[width] duration-200"
                style={{ width: `${(frac * 100).toFixed(1)}%`, backgroundColor: late ? C.orange : C.green }}
              />
            </div>

            <div className="mt-4 text-[1.05rem] leading-relaxed text-zinc-900">{q.prompt}</div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {q.options.map((o, i) => {
                const isAns = i === q.answer;
                const isPick = i === picked;
                const state = picked === null ? "idle" : isAns ? "right" : isPick ? "wrong" : "dim";
                const cls = {
                  idle: "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50",
                  right: "border-emerald-400 bg-emerald-50 ring-2 ring-emerald-300",
                  wrong: "border-rose-400 bg-rose-50 ring-2 ring-rose-300",
                  dim: "border-zinc-200 bg-white opacity-50",
                }[state];
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => answer(i)}
                    disabled={picked !== null}
                    aria-label={`Option ${LETTERS[i]}`}
                    className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:cursor-default ${cls}`}
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-zinc-100 font-mono text-xs font-semibold text-zinc-600">
                      {LETTERS[i]}
                    </span>
                    <span className="min-w-0 font-medium text-zinc-900">{o}</span>
                    {state === "right" && <span className="ml-auto text-sm font-semibold text-emerald-700">✓</span>}
                    {state === "wrong" && <span className="ml-auto text-sm font-semibold text-rose-700">✗</span>}
                  </button>
                );
              })}
            </div>

            {negative > 0 && picked === null && (
              <div className="mt-3">
                <Button onClick={() => answer(-1)}>Leave it blank (0 marks)</Button>
              </div>
            )}

            {picked !== null && (
              <div className="mt-4 space-y-3">
                <div className="rounded-xl bg-zinc-50 px-4 py-3 text-[15px] leading-relaxed text-zinc-700 ring-1 ring-zinc-200">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    {picked === q.answer
                      ? "Correct. Solution"
                      : picked < 0
                        ? `Left blank. Answer: ${LETTERS[q.answer]}. Solution`
                        : `Answer: ${LETTERS[q.answer]}. Solution${negative > 0 ? ` (−${negative} mark)` : ""}`}
                  </div>
                  {q.solution}
                </div>
                {q.shortcut && (
                  <div className="rounded-xl bg-amber-50 px-4 py-3 text-[15px] leading-relaxed text-amber-950 ring-1 ring-amber-200">
                    <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-700">Shortcut</div>
                    {q.shortcut}
                  </div>
                )}
                {!done ? (
                  <Button variant="primary" onClick={nextQuestion}>
                    {idx === count - 2 ? "Last question →" : "Next question →"}
                  </Button>
                ) : (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-4">
                    <div className="text-lg font-semibold text-zinc-900">
                      {negative > 0 ? `Round done: ${fmt(marks)} / ${count} marks` : `Round done: ${correct}/${count} correct`}
                    </div>
                    {negative > 0 && (
                      <div className="mt-1 text-sm text-zinc-700">
                        {correct} right − {wrong} wrong × {negative} = {fmt(marks)}
                        {blank > 0 ? ` (${blank} left blank)` : ""}. Pass mark {Math.round(passMark * 100)}%:{" "}
                        <strong className={marks >= passMark * count ? "text-emerald-700" : "text-rose-700"}>
                          {marks >= passMark * count ? "pass" : "below the pass mark"}
                        </strong>
                        .
                      </div>
                    )}
                    <div className="mt-1 text-sm text-zinc-600">
                      Average {avg.toFixed(1)} s a question (target {target} s){best !== null && best > 0 ? ` · best this session ${fmt(best)}/${count}` : ""}.{" "}
                      {correct === count && avg <= target ? "Exam ready." : correct >= count * 0.7 ? "Good. Another round to lock it in." : "Reread the shortcut, then try again."}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Results by question">
                      {results.map((r, k) => (
                        <span
                          key={k}
                          title={`Q${k + 1}: ${r.ok ? "correct" : r.skip ? "left blank" : "wrong"}, ${(r.ms / 1000).toFixed(1)} s`}
                          className="flex h-7 min-w-7 items-center justify-center rounded-md px-1 font-mono text-[11px] font-semibold text-white"
                          style={{ backgroundColor: r.ok ? (r.ms / 1000 <= target ? C.green : C.yellow) : r.skip ? C.muted : C.red }}
                        >
                          {Math.round(r.ms / 1000)}s
                        </span>
                      ))}
                    </div>
                    <div className="mt-3">
                      <Button variant="primary" onClick={newRound}>
                        New round
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Figure>
  );
}
