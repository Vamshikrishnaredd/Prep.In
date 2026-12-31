"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { Bars, HLine, Label, Legend, Plot, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { mulberry32, newSeed, randInt } from "@/lib/rng";
import { ArrayStrip, CodeTrace, Vars, groupDigits, type Ptr, type Span } from "./_shared-a";

// ------------------------------------------------------------------
// 1. Guessing game: you vs binary search.
// ------------------------------------------------------------------

type Guess = { g: number; verdict: "higher" | "lower" | "found" };

function algoGuesses(secret: number, N: number): Guess[] {
  const out: Guess[] = [];
  let lo = 1;
  let hi = N;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (mid === secret) {
      out.push({ g: mid, verdict: "found" });
      break;
    }
    if (mid < secret) {
      out.push({ g: mid, verdict: "higher" });
      lo = mid + 1;
    } else {
      out.push({ g: mid, verdict: "lower" });
      hi = mid - 1;
    }
  }
  return out;
}

function rangeAfter(guesses: readonly Guess[], N: number): [number, number] {
  let lo = 1;
  let hi = N;
  for (const q of guesses) {
    if (q.verdict === "higher") lo = Math.max(lo, q.g + 1);
    else if (q.verdict === "lower") hi = Math.min(hi, q.g - 1);
    else {
      lo = q.g;
      hi = q.g;
    }
  }
  return [lo, hi];
}

const N_OPTIONS = [100, 1000, 1000000] as const;

export function GuessingGame() {
  const [N, setN] = useState<number>(100);
  const [seed, setSeed] = useState(12345);
  const secret = useMemo(() => randInt(mulberry32(seed + N), 1, N + 1), [seed, N]);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [text, setText] = useState("");
  const [algoShown, setAlgoShown] = useState(0);
  const [algoPlaying, setAlgoPlaying] = useState(false);
  const algo = useMemo(() => algoGuesses(secret, N), [secret, N]);
  const bound = Math.ceil(Math.log2(N + 1));
  const [lo, hi] = rangeAfter(guesses, N);
  const won = guesses.some((q) => q.verdict === "found");
  const algoDone = algoShown >= algo.length;
  const [alo, ahi] = rangeAfter(algo.slice(0, algoShown), N);

  useInterval(algoPlaying && !algoDone, 650, () => {
    const k = algoShown + 1;
    setAlgoShown(k);
    if (k >= algo.length) setAlgoPlaying(false);
  });

  function newGame(nextN = N) {
    setN(nextN);
    setSeed(newSeed());
    setGuesses([]);
    setText("");
    setAlgoShown(0);
    setAlgoPlaying(false);
  }

  function guess(g: number) {
    if (won || !Number.isFinite(g)) return;
    const v = Math.max(1, Math.min(N, Math.round(g)));
    const verdict: Guess["verdict"] = v === secret ? "found" : v < secret ? "higher" : "lower";
    setGuesses([...guesses, { g: v, verdict }]);
    setText("");
  }

  function clickBar(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - r.left) / r.width;
    guess(1 + Math.floor(f * N));
  }

  const last = guesses[guesses.length - 1];
  const pct = (v: number) => ((v - 1) / Math.max(1, N - 1)) * 100;
  const story = won
    ? `Got it: ${groupDigits(secret)} in ${guesses.length} guess${guesses.length > 1 ? "es" : ""}. Binary search never needs more than ⌈log₂(${groupDigits(N + 1)})⌉ = ${bound}.${guesses.length <= bound ? " You stayed within that limit." : ""}`
    : last
      ? `${groupDigits(last.g)} is too ${last.verdict === "higher" ? "low: go higher" : "high: go lower"}. ${groupDigits(hi - lo + 1)} number${hi === lo ? "" : "s"} left (${groupDigits(lo)} to ${groupDigits(hi)}).`
      : `I picked a number from 1 to ${groupDigits(N)}. Type a guess or click the bar. Tip: guess the middle of what is left, so each answer halves it.`;

  return (
    <Figure
      title="Game: beat binary search"
      caption={
        <>
          At best, one “higher” or “lower” halves what is left. So no plan can promise fewer than ⌈log₂(N+1)⌉ guesses. Try N = 1,000,000:
          binary search always needs 20 at most. Then let it play your number.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              size="sm"
              label="Range 1 … N"
              value={N}
              onChange={(v) => newGame(v)}
              options={N_OPTIONS.map((v) => ({ value: v, label: groupDigits(v) }))}
            />
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                guess(Number(text));
              }}
            >
              <label className="text-[13px] font-medium text-zinc-700">
                Your guess
                <input
                  type="number"
                  min={1}
                  max={N}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  disabled={won}
                  className="mt-1.5 block w-32 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[14px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </label>
              <Button variant="primary" disabled={won || text === ""} onClick={() => guess(Number(text))}>
                Guess
              </Button>
            </form>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => newGame()}>
              New number
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Your guesses" value={guesses.length} color={C.orange} />
            <Readout label="Most needed" value={`≤ ${bound}`} sub="⌈log₂(N+1)⌉" />
            <Readout label="Numbers left" value={groupDigits(hi - lo + 1)} />
            <Readout label="Binary search" value={algoShown ? `${algoShown} / ${algo.length}` : "—"} color={C.blue} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 space-y-5">
        <div>
          <div className="mb-1 flex justify-between font-mono text-[11px] text-zinc-500">
            <span>1</span>
            <span className="font-sans font-semibold uppercase tracking-wide">you · click to guess</span>
            <span>{groupDigits(N)}</span>
          </div>
          <div
            role="button"
            tabIndex={-1}
            aria-label="Range bar: click to guess"
            onClick={clickBar}
            className={`relative h-11 overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-zinc-200 ${won ? "" : "cursor-crosshair"}`}
          >
            <div
              className="absolute inset-y-0 transition-all duration-500 ease-out"
              style={{ left: `${pct(lo)}%`, width: `max(3px, ${pct(hi) - pct(lo)}%)`, background: mix(C.orange, "#ffffff", 0.6) }}
            />
            {guesses.map((q, k) => (
              <div
                key={k}
                className="pi-pop absolute inset-y-0 w-[3px] -translate-x-1/2"
                style={{ left: `${pct(q.g)}%`, background: q.verdict === "found" ? C.green : C.orange }}
                title={`${q.g}: ${q.verdict}`}
              />
            ))}
          </div>
          <div className="mt-1.5 flex min-h-7 flex-wrap gap-1">
            {guesses.map((q, k) => (
              <span
                key={k}
                className="pi-pop rounded-md px-1.5 py-0.5 font-mono text-[11.5px] font-semibold text-white"
                style={{ background: q.verdict === "found" ? C.green : C.orange }}
              >
                {groupDigits(q.g)} {q.verdict === "higher" ? "↑" : q.verdict === "lower" ? "↓" : "✓"}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">binary search on the same number</span>
            <Button
              size="sm"
              variant={algoDone ? "ghost" : "secondary"}
              onClick={() => {
                if (algoDone) {
                  setAlgoShown(0);
                  setAlgoPlaying(true);
                } else setAlgoPlaying(!algoPlaying);
              }}
            >
              {algoPlaying ? "Pause" : algoDone ? "Replay" : "Let binary search play"}
            </Button>
          </div>
          <div className="relative h-11 overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-zinc-200">
            <div
              className="absolute inset-y-0 transition-all duration-500 ease-out"
              style={{ left: `${pct(alo)}%`, width: `max(3px, ${pct(ahi) - pct(alo)}%)`, background: mix(C.blue, "#ffffff", 0.6) }}
            />
            {algo.slice(0, algoShown).map((q, k) => (
              <div
                key={k}
                className="pi-pop absolute inset-y-0 w-[3px] -translate-x-1/2"
                style={{ left: `${pct(q.g)}%`, background: q.verdict === "found" ? C.green : C.blue }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex min-h-7 flex-wrap gap-1">
            {algo.slice(0, algoShown).map((q, k) => (
              <span
                key={k}
                className="pi-pop rounded-md px-1.5 py-0.5 font-mono text-[11.5px] font-semibold text-white"
                style={{ background: q.verdict === "found" ? C.green : C.blue }}
              >
                {groupDigits(q.g)} {q.verdict === "higher" ? "↑" : q.verdict === "lower" ? "↓" : "✓"}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. lo / mid / hi with invariants, variants and planted bugs.
// ------------------------------------------------------------------

const BS_ARR = [2, 3, 5, 5, 5, 8, 11, 13, 17, 19, 23, 29];

type Variant = "exact" | "lower" | "upper";
type BsStep = { lo: number; hi: number; mid: number; kind: "start" | "eq" | "go-right" | "go-left" | "end" | "stuck"; result: number | null };

function bsTrace(a: readonly number[], t: number, v: Variant, bug: boolean): BsStep[] {
  const out: BsStep[] = [];
  const n = a.length;
  if (v === "exact") {
    let lo = 0;
    let hi = n - 1;
    out.push({ lo, hi, mid: -1, kind: "start", result: null });
    for (let it = 0; it < 40; it++) {
      if (!(bug ? lo < hi : lo <= hi)) break;
      const mid = Math.floor((lo + hi) / 2);
      if (a[mid] === t) {
        out.push({ lo, hi, mid, kind: "eq", result: mid });
        return out;
      }
      if (a[mid] < t) {
        out.push({ lo, hi, mid, kind: "go-right", result: null });
        lo = mid + 1;
      } else {
        out.push({ lo, hi, mid, kind: "go-left", result: null });
        hi = mid - 1;
      }
    }
    out.push({ lo, hi, mid: -1, kind: "end", result: -1 });
    return out;
  }
  let lo = 0;
  let hi = n;
  out.push({ lo, hi, mid: -1, kind: "start", result: null });
  for (let it = 0; it < 40; it++) {
    if (!(lo < hi)) break;
    const mid = Math.floor((lo + hi) / 2);
    const goRight = v === "lower" ? a[mid] < t : a[mid] <= t;
    if (goRight) {
      out.push({ lo, hi, mid, kind: "go-right", result: null });
      const nlo = bug && v === "lower" ? mid : mid + 1;
      if (nlo === lo) {
        out.push({ lo, hi, mid, kind: "stuck", result: null });
        return out;
      }
      lo = nlo;
    } else {
      out.push({ lo, hi, mid, kind: "go-left", result: null });
      hi = bug && v === "upper" ? mid - 1 : mid;
    }
  }
  out.push({ lo, hi, mid: -1, kind: "end", result: lo });
  return out;
}

function truth(a: readonly number[], t: number, v: Variant): number {
  if (v === "exact") return a.indexOf(t) >= 0 ? -2 : -1; // any index with a[i] == t is fine; -2 marks "found expected"
  const k = a.findIndex((x) => (v === "lower" ? x >= t : x > t));
  return k < 0 ? a.length : k;
}

const CODES: Record<Variant, [string, string]> = {
  exact: [
    `def binary_search(a, target):
    lo, hi = 0, len(a) - 1        # search a[lo..hi], inclusive
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
    `def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo < hi:                # BUG: skips the lo == hi case
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
  ],
  lower: [
    `def lower_bound(a, target):       # first i with a[i] >= target
    lo, hi = 0, len(a)            # answer lies in [lo, hi]
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1          # mid and everything left: too small
        else:
            hi = mid              # mid may be the answer: keep it
    return lo`,
    `def lower_bound(a, target):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid              # BUG: can stop making progress
        else:
            hi = mid
    return lo`,
  ],
  upper: [
    `def upper_bound(a, target):       # first i with a[i] > target
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] <= target:      # only change: <= instead of <
            lo = mid + 1
        else:
            hi = mid
    return lo`,
    `def upper_bound(a, target):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] <= target:
            lo = mid + 1
        else:
            hi = mid - 1          # BUG: throws away a possible answer
    return lo`,
  ],
};

function activeLines(v: Variant, k: BsStep["kind"]): number[] {
  if (v === "exact") return { start: [2], eq: [4, 5, 6], "go-right": [4, 7, 8], "go-left": [4, 9, 10], end: [3, 11], stuck: [3] }[k];
  return { start: [2], eq: [4], "go-right": [4, 5, 6], "go-left": [4, 7, 8], end: [3, 9], stuck: [5, 6] }[k];
}

const INVARIANT: Record<Variant, string> = {
  exact: "Always true: if the target is in the list, it is in boxes lo to hi (both ends count). The loop ends when no box is left.",
  lower: "Always true: left of lo is smaller than the target, and from hi on is the target or bigger. The answer is between lo and hi. Stop when lo == hi.",
  upper: "Always true: left of lo is the target or smaller, and from hi on is bigger. It is lower_bound with one comparison changed.",
};

export function BinarySearchTrace() {
  const [variant, setVariant] = useState<Variant>("lower");
  const [bug, setBug] = useState(false);
  const [target, setTarget] = useState(5);
  const a = BS_ARR;
  const n = a.length;
  const steps = useMemo(() => bsTrace(a, target, variant, bug), [a, target, variant, bug]);
  const st = useStepper(steps.length, { interval: 900 });
  const cur = steps[st.i];
  const half = variant !== "exact";
  const expect = truth(a, target, variant);

  const leftKnown = (k: number) => k < cur.lo;
  const rightKnown = (k: number) => (half ? k >= cur.hi : k > cur.hi);
  const colors = a.map((_, k) =>
    k === cur.mid ? C.violet : leftKnown(k) ? (half ? C.red : null) : rightKnown(k) ? (half ? C.blue : null) : null,
  );
  const dim = a.map((_, k) => !half && (leftKnown(k) || rightKnown(k)));
  const spans: Span[] = half ? [{ from: cur.lo, to: cur.hi - 1, color: C.yellow, fill: false }] : [{ from: cur.lo, to: cur.hi, color: C.yellow, fill: false }];
  const pointers: Ptr[] = [
    { i: cur.lo, label: "lo", color: C.blue, side: "bottom" },
    { i: Math.max(-1, cur.hi), label: "hi", color: C.orange, side: "bottom" },
  ];
  if (cur.mid >= 0) pointers.push({ i: cur.mid, label: "mid", color: C.violet });
  const visiblePtrs = pointers.filter((p) => p.i >= 0 && p.i <= (half ? n : n - 1));

  const m = cur.mid >= 0 ? a[cur.mid] : 0;
  let story: string;
  if (cur.kind === "start") story = INVARIANT[variant];
  else if (cur.kind === "eq") story = `a[${cur.mid}] = ${m} is the target. Return ${cur.mid}.`;
  else if (cur.kind === "go-right")
    story =
      variant === "exact"
        ? `a[${cur.mid}] = ${m} < ${target}: the target can only be to the right. So lo = mid + 1.`
        : `a[${cur.mid}] = ${m} ${variant === "lower" ? "<" : "≤"} ${target}: mid and everything left of it cannot be the answer. ${bug && variant === "lower" ? "lo = mid (the bug!)." : "lo = mid + 1."}`;
  else if (cur.kind === "go-left")
    story =
      variant === "exact"
        ? `a[${cur.mid}] = ${m} > ${target}: the target can only be to the left. So hi = mid − 1.`
        : `a[${cur.mid}] = ${m} ${variant === "lower" ? "≥" : ">"} ${target}: mid might be the answer. ${bug && variant === "upper" ? "hi = mid − 1 (the bug: mid is thrown away)." : "hi = mid (keep it)."}`;
  else if (cur.kind === "stuck")
    story = `lo = mid = ${cur.lo} does not move. hi − lo = 1, so mid equals lo and the range never gets smaller. The loop never ends! That is why we need mid + 1.`;
  else if (variant === "exact")
    story =
      cur.result === -1 && expect === -2
        ? `Returned −1, but ${target} IS in the array. With while lo < hi the loop stopped with box ${cur.lo} never checked.`
        : cur.result === -1
          ? `The search is over: ${target} is not in the array. Return −1. A list of ${n} needs ${Math.ceil(Math.log2(n + 1))} looks at most.`
          : `Found.`;
  else {
    const ok = cur.result === expect;
    story = ok
      ? `lo == hi = ${cur.result}: ${cur.result === n ? `every number is ${variant === "lower" ? "<" : "≤"} ${target}, so the answer is len(a) = ${n} (it goes at the end)` : `a[${cur.result}] = ${a[cur.result as number]} is the first number ${variant === "lower" ? "≥" : ">"} ${target}`}. Same as bisect.${variant === "lower" ? "bisect_left" : "bisect_right"}.`
      : `Returned ${cur.result}, but the correct answer is ${expect}. The bug threw away the box that held the answer.`;
  }

  return (
    <Figure
      title="lo, mid, hi: step by step, with planted bugs"
      caption={
        <>
          Red boxes are ruled out on the small side, blue boxes on the big side. The yellow bracket is still undecided. The three 5s show how
          lower_bound and upper_bound differ. Now plant a bug: try target 29 (exact match), 3 (lower_bound) and 8 (upper_bound).
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              size="sm"
              label="Search type"
              value={variant}
              onChange={(v) => {
                setVariant(v);
                st.reset();
              }}
              options={[
                { value: "exact", label: "Exact match" },
                { value: "lower", label: "lower_bound (first ≥)" },
                { value: "upper", label: "upper_bound (first >)" },
              ]}
            />
            <Segmented
              size="sm"
              label="Code"
              value={bug ? "bug" : "ok"}
              onChange={(v) => {
                setBug(v === "bug");
                st.reset();
              }}
              options={[
                { value: "ok", label: "Correct" },
                { value: "bug", label: "Plant a bug" },
              ]}
            />
          </div>
          <Slider
            label="Target"
            value={target}
            min={1}
            max={30}
            step={1}
            onChange={(v) => {
              setTarget(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <ArrayStrip values={a} colors={colors} dim={dim} spans={spans} pointers={visiblePtrs} extraSlot={half} topLanes={1} bottomLanes={2} />
      </div>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_14rem]">
        <CodeTrace code={CODES[variant][bug ? 1 : 0]} active={activeLines(variant, cur.kind)} size="xs" />
        <div className="space-y-2">
          <Vars
            items={[
              { name: "lo", value: cur.lo, color: C.blue },
              { name: "hi", value: cur.hi, color: C.orange },
              { name: "mid", value: cur.mid >= 0 ? cur.mid : "—", color: C.violet },
            ]}
          />
          <Readouts cols={2}>
            <Readout label="Looks" value={steps.slice(1, st.i + 1).filter((s) => s.mid >= 0 && s.kind !== "stuck").length} />
            <Readout
              label={variant === "exact" ? "In the array?" : variant === "lower" ? "bisect_left" : "bisect_right"}
              value={variant === "exact" ? (expect === -2 ? "yes" : "no") : expect}
            />
          </Readouts>
        </div>
      </div>
      {half && (
        <Legend
          className="mt-3"
          items={[
            { label: variant === "lower" ? "known < target" : "known ≤ target", color: C.red, shape: "box" },
            { label: variant === "lower" ? "known ≥ target" : "known > target", color: C.blue, shape: "box" },
            { label: "not decided yet [lo, hi)", color: C.yellow, shape: "box" },
          ]}
        />
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Binary search on the answer: Koko / ship capacity.
// ------------------------------------------------------------------

type Problem = "koko" | "ship";
const PILES = [30, 11, 23, 4, 20];
const WEIGHTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function kokoHours(k: number) {
  return PILES.reduce((s, p) => s + Math.ceil(p / k), 0);
}
function shipDays(cap: number) {
  let days = 1;
  let load = 0;
  for (const w of WEIGHTS) {
    if (load + w > cap) {
      days++;
      load = 0;
    }
    load += w;
  }
  return days;
}
function shipPlan(cap: number): number[][] {
  const out: number[][] = [[]];
  let load = 0;
  for (const w of WEIGHTS) {
    if (load + w > cap) {
      out.push([]);
      load = 0;
    }
    out[out.length - 1].push(w);
    load += w;
  }
  return out;
}

const CFG = {
  koko: { xMin: 1, xMax: Math.max(...PILES), cost: kokoHours, limitMin: 5, limitMax: 20, limitDefault: 6, xName: "speed k (bananas/hour)", costName: "hours needed", limitName: "hours h" },
  ship: { xMin: Math.max(...WEIGHTS), xMax: WEIGHTS.reduce((s, w) => s + w, 0), cost: shipDays, limitMin: 1, limitMax: 10, limitDefault: 5, xName: "ship capacity", costName: "days needed", limitName: "days D" },
} as const;

type AnsStep = { lo: number; hi: number; mid: number; feasible: boolean | null };

function answerTrace(p: Problem, limit: number): AnsStep[] {
  const cfg = CFG[p];
  let lo: number = cfg.xMin;
  let hi: number = cfg.xMax;
  const out: AnsStep[] = [{ lo, hi, mid: -1, feasible: null }];
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const ok = cfg.cost(mid) <= limit;
    out.push({ lo, hi, mid, feasible: ok });
    if (ok) hi = mid;
    else lo = mid + 1;
  }
  out.push({ lo, hi, mid: -1, feasible: null });
  return out;
}

const ANSWER_CODE = `def min_feasible(lo, hi, feasible):
    # feasible(x) is False ... False True ... True as x grows
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid          # mid works; maybe something smaller does too
        else:
            lo = mid + 1      # mid fails, so does everything below it
    return lo

# Koko: feasible(k) = sum(ceil(p / k) for p in piles) <= h
# Ships: feasible(c) = days_needed(weights, c) <= D`;

export function SearchOnAnswer() {
  const [p, setP] = useState<Problem>("koko");
  const cfg = CFG[p];
  const [limit, setLimit] = useState<number>(cfg.limitDefault);
  const [x, setX] = useState<number>(12);
  const steps = useMemo(() => answerTrace(p, limit), [p, limit]);
  const st = useStepper(steps.length, { interval: 900 });
  const cur = steps[st.i];
  const xs = Array.from({ length: cfg.xMax - cfg.xMin + 1 }, (_, k) => cfg.xMin + k);
  const costs = xs.map((v) => cfg.cost(v));
  const yMax = Math.max(...costs, limit) * 1.1;
  const answer = steps[steps.length - 1].lo;
  const xc = Math.max(cfg.xMin, Math.min(cfg.xMax, x));
  const costX = cfg.cost(xc);
  const okX = costX <= limit;

  const story =
    cur.mid < 0 && st.i === 0
      ? `The answer is between ${cfg.xMin} and ${cfg.xMax}. If one ${p === "koko" ? "speed" : "capacity"} works, every bigger one works too. So binary search for the first one that works.`
      : cur.mid < 0
        ? `lo == hi = ${cur.lo}: the smallest ${p === "koko" ? "speed" : "capacity"} that works. It took ${steps.length - 2} checks instead of up to ${cfg.xMax - cfg.xMin + 1}.`
        : cur.feasible
          ? `Try ${cur.mid}: needs ${cfg.cost(cur.mid)} ≤ ${limit}. It works, so the answer is ${cur.mid} or smaller: hi = ${cur.mid}.`
          : `Try ${cur.mid}: needs ${cfg.cost(cur.mid)} > ${limit}. It fails, and so does everything below it: lo = ${cur.mid + 1}.`;

  return (
    <Figure
      title="Search for the smallest answer that works"
      caption="Each bar shows the hours or days one choice needs. Green bars are within the limit (dashed line). A bigger choice never needs more, so the green bars form one block on the right. Binary search finds its left edge. Try the explore slider, then step."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              size="sm"
              value={p}
              onChange={(v) => {
                setP(v);
                setLimit(CFG[v].limitDefault);
                setX(v === "koko" ? 12 : 20);
                st.reset();
              }}
              options={[
                { value: "koko", label: "Koko eating bananas" },
                { value: "ship", label: "Ship packages in D days" },
              ]}
            />
          </div>
          <ControlGrid cols={2}>
            <Slider
              label={`Limit: ${cfg.limitName}`}
              value={limit}
              min={cfg.limitMin}
              max={cfg.limitMax}
              step={1}
              onChange={(v) => {
                setLimit(v);
                st.reset();
              }}
            />
            <Slider label={`Explore: ${cfg.xName}`} value={xc} min={cfg.xMin} max={cfg.xMax} step={1} onChange={setX} hint={`needs ${costX} → ${okX ? "works" : "fails"}`} />
          </ControlGrid>
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot
          x={[cfg.xMin - 0.5, cfg.xMax + 0.5]}
          y={[0, yMax]}
          height={280}
          xLabel={cfg.xName}
          yLabel={cfg.costName}
          ariaLabel="Hours or days needed for each choice, with the limit line"
          overlay={(s) =>
            cur.mid >= 0 || st.i > 0 ? (
              <g>
                {[
                  { v: cur.lo, label: "lo", color: C.blue },
                  { v: cur.hi, label: "hi", color: C.orange },
                ].map((m) => (
                  <g key={m.label} style={{ transform: `translate(${s.x(m.v)}px, ${s.bottom + 4}px)`, transition: "transform 350ms" }}>
                    <path d="M0,0L-5,8L5,8Z" fill={m.color} />
                  </g>
                ))}
              </g>
            ) : null
          }
        >
          {(s) => (
            <>
              <Bars
                s={s}
                gap={1}
                data={xs.map((v, k) => ({
                  x0: v - 0.5,
                  x1: v + 0.5,
                  y: costs[k],
                  color: costs[k] <= limit ? C.green : C.red,
                  opacity: (cur.mid >= 0 || st.i > 0) && (v < cur.lo || v > cur.hi) ? 0.25 : 0.8,
                }))}
              />
              <HLine s={s} y={limit} color={C.ink} dash="6 4" width={1.75} />
              <Label s={s} x={cfg.xMax} y={limit} dy={-6} anchor="end" color={C.ink} size={11}>
                limit = {limit}
              </Label>
              <VLine s={s} x={xc} color={C.aqua} dash="3 3" width={2} />
              {cur.mid >= 0 && <VLine s={s} x={cur.mid} color={C.violet} dash="" width={2.5} />}
              {cur.mid >= 0 && (
                <Label s={s} x={cur.mid} y={yMax * 0.92} dx={5} color={C.violet} weight={700}>
                  mid = {cur.mid}
                </Label>
              )}
              {st.atEnd && (
                <Label s={s} x={answer} y={yMax * 0.92} dx={5} color={C.green} weight={700}>
                  answer = {answer}
                </Label>
              )}
            </>
          )}
        </Plot>
      </div>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-zinc-200 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            At {p === "koko" ? "speed" : "capacity"} {xc} (explore):{" "}
            <span style={{ color: okX ? C.green : C.red }}>
              {costX} {p === "koko" ? "hours" : "days"} {okX ? "≤" : ">"} {limit}
            </span>
          </div>
          {p === "koko" ? (
            <div className="mt-2 space-y-1">
              {PILES.map((pile, k) => (
                <div key={k} className="flex items-center gap-2 font-mono text-[12px]">
                  <span className="w-14 text-zinc-500">pile {pile}</span>
                  <div className="flex flex-wrap gap-0.5">
                    {Array.from({ length: Math.ceil(pile / xc) }, (_, h) => (
                      <span key={h} className="size-3.5 rounded-[3px]" style={{ background: C.yellow }} />
                    ))}
                  </div>
                  <span className="text-zinc-500">⌈{pile}/{xc}⌉ = {Math.ceil(pile / xc)} h</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-2 space-y-1">
              {shipPlan(xc).map((day, k) => (
                <div key={k} className="flex items-center gap-2 font-mono text-[12px]">
                  <span className="w-12 text-zinc-500">day {k + 1}</span>
                  <div className="flex flex-wrap gap-0.5">
                    {day.map((w) => (
                      <span key={w} className="rounded-[4px] px-1.5 py-px text-white" style={{ background: C.blue }}>
                        {w}
                      </span>
                    ))}
                  </div>
                  <span className="text-zinc-500">load {day.reduce((s, w) => s + w, 0)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <CodeTrace code={ANSWER_CODE} active={cur.mid < 0 ? (st.i === 0 ? [] : [9]) : cur.feasible ? [4, 5, 6] : [4, 7, 8]} size="xs" />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Search in a rotated sorted array.
// ------------------------------------------------------------------

const ROT_BASE = [3, 5, 8, 12, 15, 19, 23, 27, 31, 36];

type RotStep = { lo: number; hi: number; mid: number; kind: "start" | "found" | "left-sorted-in" | "left-sorted-out" | "right-sorted-in" | "right-sorted-out" | "miss" };

function rotTrace(a: readonly number[], t: number): RotStep[] {
  const out: RotStep[] = [];
  let lo = 0;
  let hi = a.length - 1;
  out.push({ lo, hi, mid: -1, kind: "start" });
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (a[mid] === t) {
      out.push({ lo, hi, mid, kind: "found" });
      return out;
    }
    if (a[lo] <= a[mid]) {
      if (a[lo] <= t && t < a[mid]) {
        out.push({ lo, hi, mid, kind: "left-sorted-in" });
        hi = mid - 1;
      } else {
        out.push({ lo, hi, mid, kind: "left-sorted-out" });
        lo = mid + 1;
      }
    } else if (a[mid] < t && t <= a[hi]) {
      out.push({ lo, hi, mid, kind: "right-sorted-in" });
      lo = mid + 1;
    } else {
      out.push({ lo, hi, mid, kind: "right-sorted-out" });
      hi = mid - 1;
    }
  }
  out.push({ lo, hi, mid: -1, kind: "miss" });
  return out;
}

const ROT_CODE = `def search_rotated(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[lo] <= a[mid]:                  # left half is sorted
            if a[lo] <= target < a[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                # right half is sorted
            if a[mid] < target <= a[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1`;

const ROT_LINES: Record<RotStep["kind"], number[]> = {
  start: [2],
  found: [4, 5, 6],
  "left-sorted-in": [7, 8, 9],
  "left-sorted-out": [7, 8, 10, 11],
  "right-sorted-in": [7, 12, 13, 14],
  "right-sorted-out": [7, 12, 13, 15, 16],
  miss: [3, 17],
};

export function RotatedSearch() {
  const [rot, setRot] = useState(4);
  const [target, setTarget] = useState(8);
  const a = useMemo(() => [...ROT_BASE.slice(rot), ...ROT_BASE.slice(0, rot)], [rot]);
  const steps = useMemo(() => rotTrace(a, target), [a, target]);
  const st = useStepper(steps.length, { interval: 1000 });
  const cur = steps[st.i];
  const n = a.length;
  const leftSorted = cur.mid >= 0 && a[cur.lo] <= a[cur.mid];
  const sortedFrom = cur.mid < 0 ? -1 : leftSorted ? cur.lo : cur.mid;
  const sortedTo = cur.mid < 0 ? -1 : leftSorted ? cur.mid : cur.hi;
  const colors = a.map((_, k) => (k === cur.mid ? (cur.kind === "found" ? C.green : C.violet) : k >= sortedFrom && k <= sortedTo ? C.aqua : null));
  const dim = a.map((_, k) => k < cur.lo || k > cur.hi);
  const pointers: Ptr[] = [];
  if (cur.lo < n) pointers.push({ i: cur.lo, label: "lo", color: C.blue, side: "bottom" });
  if (cur.hi >= 0) pointers.push({ i: cur.hi, label: "hi", color: C.orange, side: "bottom" });
  if (cur.mid >= 0) pointers.push({ i: cur.mid, label: "mid", color: C.violet });
  const maxV = Math.max(...a);

  const m = cur.mid >= 0 ? a[cur.mid] : 0;
  const story =
    cur.kind === "start"
      ? "A sorted list was cut and the two pieces swapped. Plain binary search breaks here. But at every mid one half is still sorted, and its two ends tell you if the target can be in it."
      : cur.kind === "found"
        ? `a[${cur.mid}] = ${m}: found in ${steps.length - 2} look${steps.length - 2 === 1 ? "" : "s"}. Still O(log n).`
        : cur.kind === "left-sorted-in"
          ? `a[lo] = ${a[cur.lo]} ≤ a[mid] = ${m}, so the left half is sorted (aqua). ${target} is from ${a[cur.lo]} up to below ${m}, so it can only be there: hi = mid − 1.`
          : cur.kind === "left-sorted-out"
            ? `The left half [${a[cur.lo]} … ${m}] is sorted and ${target} is not in its range, so search the right half: lo = mid + 1.`
            : cur.kind === "right-sorted-in"
              ? `a[lo] > a[mid], so the drop is on the left and the right half [${m} … ${a[cur.hi]}] is sorted. ${target} is above ${m} and at most ${a[cur.hi]}: lo = mid + 1.`
              : cur.kind === "right-sorted-out"
                ? `The right half [${m} … ${a[cur.hi]}] is sorted and ${target} is not above ${m} and at most ${a[cur.hi]}, so look on the left: hi = mid − 1.`
                : `The range is empty: ${target} is not in the array. Return −1.`;

  return (
    <Figure
      title="Search in a rotated sorted array"
      caption="The bars show the sudden drop made by the rotation. The aqua boxes are the half that is surely sorted. One check of its two ends picks the way. Change the rotation and try targets on both sides of the drop."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider
              label="Rotation"
              value={rot}
              min={0}
              max={n - 1}
              step={1}
              onChange={(v) => {
                setRot(v);
                st.reset();
              }}
            />
            <Slider
              label="Target"
              value={target}
              min={1}
              max={40}
              step={1}
              onChange={(v) => {
                setTarget(v);
                st.reset();
              }}
              hint={ROT_BASE.includes(target) ? "in the array" : "not in the array"}
            />
          </ControlGrid>
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <div className="mx-auto flex h-20 items-end" style={{ width: `min(100%, ${n * 50}px)`, minWidth: n * 30 }}>
          {a.map((v, k) => (
            <div key={k} className="flex h-full flex-1 items-end justify-center px-[5px]">
              <div
                className="w-full rounded-t-md transition-colors duration-300"
                style={{ height: `${(v / maxV) * 100}%`, background: colors[k] ?? "#d4d4d8", opacity: dim[k] ? 0.35 : 1 }}
              />
            </div>
          ))}
        </div>
        <ArrayStrip values={a} colors={colors} dim={dim} pointers={pointers} topLanes={1} bottomLanes={2} />
      </div>
      <div className="mt-3">
        <CodeTrace code={ROT_CODE} active={ROT_LINES[cur.kind]} size="xs" />
      </div>
    </Figure>
  );
}
