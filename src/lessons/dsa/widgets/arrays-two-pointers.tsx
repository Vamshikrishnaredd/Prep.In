"use client";

import { useMemo, useState } from "react";
import { DragPoint } from "@/components/viz/drag";
import { Label, Legend, Plot, Rect } from "@/components/viz/plot";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, diverging } from "@/components/viz/colors";
import { mulberry32, newSeed, randInt } from "@/lib/rng";
import { ArrayStrip, CodeTrace, OpCounter, Presets, TextField, Vars, type Ptr, type Span } from "./_shared-a";

// ------------------------------------------------------------------
// 1. Two-sum on a sorted array: two pointers vs brute force.
// ------------------------------------------------------------------

const TS_ARR = [1, 3, 4, 6, 8, 11, 14, 17, 20, 23];

type TpStep = { l: number; r: number; sum: number; verdict: "less" | "more" | "found" | "none" };
type BfStep = { i: number; j: number; sum: number; found: boolean };

function twoPointerTrace(a: readonly number[], target: number): TpStep[] {
  const out: TpStep[] = [];
  let l = 0;
  let r = a.length - 1;
  while (l < r) {
    const s = a[l] + a[r];
    if (s === target) {
      out.push({ l, r, sum: s, verdict: "found" });
      return out;
    }
    out.push({ l, r, sum: s, verdict: s < target ? "less" : "more" });
    if (s < target) l++;
    else r--;
  }
  out.push({ l, r, sum: NaN, verdict: "none" });
  return out;
}

function bruteTrace(a: readonly number[], target: number): BfStep[] {
  const out: BfStep[] = [];
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++) {
      const s = a[i] + a[j];
      out.push({ i, j, sum: s, found: s === target });
      if (s === target) return out;
    }
  return out;
}

const TS_CODE = `def two_sum_sorted(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return l, r
        if s < target:
            l += 1        # a[l] is too small for every partner
        else:
            r -= 1        # a[r] is too big for every partner
    return None`;

const TS_LINES: Record<TpStep["verdict"], number[]> = { less: [4, 7, 8], more: [4, 9, 10], found: [4, 5, 6], none: [3, 11] };

export function TwoSumSorted() {
  const a = TS_ARR;
  const n = a.length;
  const [target, setTarget] = useState(25);
  const tp = useMemo(() => twoPointerTrace(a, target), [a, target]);
  const bf = useMemo(() => bruteTrace(a, target), [a, target]);
  const steps = Math.max(tp.length, bf.length);
  const st = useStepper(steps, { interval: 650 });
  const ti = Math.min(st.i, tp.length - 1);
  const bi = Math.min(st.i, bf.length - 1);
  const t = tp[ti];
  const b = bf[bi];
  const tpCount = tp.slice(0, ti + 1).filter((x) => x.verdict !== "none").length;
  const tpTotal = tp.filter((x) => x.verdict !== "none").length;
  const bfCount = bi + 1;
  const allPairs = (n * (n - 1)) / 2;

  const pointers: Ptr[] = [
    { i: t.l, label: "L", color: C.blue },
    { i: t.r, label: "R", color: C.orange },
    { i: b.i, label: "i", color: C.muted, side: "bottom" },
    { i: b.j, label: "j", color: C.faint, side: "bottom" },
  ];
  const colors = a.map((_, k) => (k < t.l || k > t.r ? null : k === t.l ? C.blue : k === t.r ? C.orange : null));
  const dim = a.map((_, k) => k < t.l || k > t.r);

  const story =
    t.verdict === "less"
      ? `a[L] + a[R] = ${a[t.l]} + ${a[t.r]} = ${t.sum} < ${target}. a[R] is the biggest value still available, and even it is not enough for a[L]. So a[L] is in no answer: L += 1 (a whole row of pairs is ruled out).`
      : t.verdict === "more"
        ? `a[L] + a[R] = ${a[t.l]} + ${a[t.r]} = ${t.sum} > ${target}. a[L] is the smallest value still available, and even it is too much for a[R]. So a[R] is in no answer: R −= 1 (a whole column of pairs is ruled out).`
        : t.verdict === "found"
          ? `a[L] + a[R] = ${a[t.l]} + ${a[t.r]} = ${target}. Found after ${tpTotal} comparisons.${b.found ? ` Brute force needed ${bf.length} checks for the same answer.` : " Brute force is still grinding…"}`
          : `L and R met: no pair sums to ${target}. Two pointers proved it with ${tpTotal} comparisons${bi === bf.length - 1 ? `; brute force had to check all ${allPairs} pairs.` : ". Brute force is still checking…"}`;

  const CELL = 26;
  const PAD = 28;
  const size = PAD + n * CELL + 2;
  const tpPath = tp.slice(0, ti + 1).filter((x) => x.verdict !== "none");
  const bfSeen = new Set(bf.slice(0, bi + 1).map((x) => x.i * 100 + x.j));

  return (
    <Figure
      title="Two-sum on a sorted array: two pointers vs brute force"
      caption={
        <>
          The grid holds every pair (i, j): cell color = a[i] + a[j] compared with the target (red too small, blue too big, green exact). Because the
          array is sorted, sums grow to the right and downward. Two pointers start in the top-right corner and every comparison deletes a whole row or
          column. Brute force (dots) checks pairs one by one.
        </>
      }
      controls={
        <div className="space-y-4">
          <Slider
            label="Target"
            value={target}
            min={4}
            max={43}
            step={1}
            onChange={(v) => {
              setTarget(v);
              st.reset();
            }}
            hint="Some targets have no pair at all (try 30). 4 and 43 sit in the corners of the grid."
          />
          <StepControls stepper={st} label={`Race step ${st.i + 1} of ${steps}`} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <ArrayStrip values={a} pointers={pointers} colors={colors} dim={dim} topLanes={1} bottomLanes={1} ariaLabel="Sorted array with two-pointer and brute-force markers" />
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
        <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto block w-full max-w-[300px]" role="img" aria-label="Pair matrix showing eliminated rows and columns">
          {a.map((v, k) => (
            <g key={`lab${k}`} fontSize={10} fill={C.muted} textAnchor="middle" fontFamily="ui-monospace, monospace">
              <text x={PAD + k * CELL + CELL / 2} y={PAD - 8}>
                {v}
              </text>
              <text x={PAD - 12} y={PAD + k * CELL + CELL / 2 + 3.5}>
                {v}
              </text>
            </g>
          ))}
          {a.map((_, i) =>
            a.map((__, j) => {
              if (j <= i) return null;
              const s = a[i] + a[j];
              const fill = s === target ? C.green : diverging(Math.max(-1, Math.min(1, (s - target) / 18)) * 0.8);
              const elim = i < t.l || j > t.r;
              return (
                <g key={`c${i}-${j}`}>
                  <rect x={PAD + j * CELL + 1} y={PAD + i * CELL + 1} width={CELL - 2} height={CELL - 2} rx={4} fill={fill} />
                  <rect
                    x={PAD + j * CELL + 1}
                    y={PAD + i * CELL + 1}
                    width={CELL - 2}
                    height={CELL - 2}
                    rx={4}
                    fill="#f4f4f5"
                    style={{ opacity: elim ? 0.85 : 0, transition: "opacity 300ms" }}
                  />
                  <text
                    x={PAD + j * CELL + CELL / 2}
                    y={PAD + i * CELL + CELL / 2 + 3.5}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontFamily="ui-monospace, monospace"
                    fill={elim ? "#c4c4c8" : s === target ? "#fff" : C.ink}
                  >
                    {s}
                  </text>
                  {bfSeen.has(i * 100 + j) && <circle cx={PAD + j * CELL + CELL - 6} cy={PAD + i * CELL + 6} r={2.6} fill={C.ink} />}
                </g>
              );
            }),
          )}
          <path
            d={tpPath.map((p, k) => `${k ? "L" : "M"}${PAD + p.r * CELL + CELL / 2},${PAD + p.l * CELL + CELL / 2}`).join("")}
            fill="none"
            stroke={C.ink}
            strokeWidth={2}
            strokeLinejoin="round"
            opacity={0.75}
          />
          {t.verdict !== "none" && (
            <rect
              x={PAD + t.r * CELL - 1}
              y={PAD + t.l * CELL - 1}
              width={CELL + 2}
              height={CELL + 2}
              rx={5}
              fill="none"
              stroke={C.indigo}
              strokeWidth={3}
              style={{ transition: "x 300ms, y 300ms" }}
            />
          )}
        </svg>
        <div className="min-w-0 space-y-3">
          <CodeTrace code={TS_CODE} active={TS_LINES[t.verdict]} title="Two pointers" size="xs" />
          <div className="grid grid-cols-2 gap-2">
            <OpCounter label="Two pointers" value={tpCount} color={C.blue} max={allPairs} sub={`at most n − 1 = ${n - 1}`} />
            <OpCounter label="Brute force" value={bfCount} color={C.orange} max={allPairs} sub={`up to n(n−1)/2 = ${allPairs}`} />
          </div>
        </div>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "sum < target", color: diverging(-0.7), shape: "box" },
          { label: "sum > target", color: diverging(0.7), shape: "box" },
          { label: "sum = target", color: C.green, shape: "box" },
          { label: "checked by brute force", color: C.ink, shape: "dot" },
          { label: "two-pointer path", color: C.ink },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Valid palindrome with in-place skipping.
// ------------------------------------------------------------------

type PalKind = "start" | "skipL" | "skipR" | "match" | "mismatch" | "done";
type PalStep = { kind: PalKind; l: number; r: number; matched: number[] };

const isAlnum = (ch: string) => /^[a-z0-9]$/i.test(ch);

function palTrace(s: string): PalStep[] {
  const out: PalStep[] = [];
  let l = 0;
  let r = s.length - 1;
  const matched: number[] = [];
  out.push({ kind: "start", l, r, matched: [] });
  while (l < r) {
    while (l < r && !isAlnum(s[l])) {
      out.push({ kind: "skipL", l, r, matched: matched.slice() });
      l++;
    }
    while (l < r && !isAlnum(s[r])) {
      out.push({ kind: "skipR", l, r, matched: matched.slice() });
      r--;
    }
    if (s[l].toLowerCase() !== s[r].toLowerCase()) {
      out.push({ kind: "mismatch", l, r, matched: matched.slice() });
      return out;
    }
    out.push({ kind: "match", l, r, matched: matched.slice() });
    matched.push(l, r);
    l++;
    r--;
  }
  out.push({ kind: "done", l, r, matched: matched.slice() });
  return out;
}

const PAL_CODE = `def is_palindrome(s):
    l, r = 0, len(s) - 1
    while l < r:
        while l < r and not s[l].isalnum():
            l += 1
        while l < r and not s[r].isalnum():
            r -= 1
        if s[l].lower() != s[r].lower():
            return False
        l += 1
        r -= 1
    return True`;

const PAL_LINES: Record<PalKind, number[]> = { start: [2], skipL: [4, 5], skipR: [6, 7], match: [8, 10, 11], mismatch: [8, 9], done: [3, 12] };

export function PalindromeCheck() {
  const [s, setS] = useState("A man, a plan, a canal: Panama");
  const steps = useMemo(() => palTrace(s), [s]);
  const st = useStepper(steps.length, { interval: 420 });
  const cur = steps[st.i];
  const chars = s.split("").map((ch) => (ch === " " ? "␣" : ch));
  const matched = new Set(cur.matched);
  const passed = (k: number) => k < cur.l || k > cur.r;
  const colors = chars.map((_, k) => {
    if (cur.kind === "mismatch" && (k === cur.l || k === cur.r)) return C.red;
    if ((cur.kind === "match" && (k === cur.l || k === cur.r)) || matched.has(k)) return C.green;
    return null;
  });
  const dim = chars.map((_, k) => !isAlnum(s[k] ?? "") && passed(k));
  const rings = chars.map((_, k) => ((cur.kind === "skipL" && k === cur.l) || (cur.kind === "skipR" && k === cur.r) ? C.faint : null));
  const valid = steps[steps.length - 1].kind === "done";
  const comparisons = steps.slice(0, st.i + 1).filter((x) => x.kind === "match" || x.kind === "mismatch").length;
  const showPtr = s.length > 0 && cur.l <= cur.r;
  const pointers: Ptr[] = showPtr
    ? [
        { i: cur.l, label: "l", color: C.blue },
        { i: cur.r, label: "r", color: C.orange },
      ]
    : [];

  const q = (k: number) => `'${s[k] ?? ""}'`;
  const story =
    s.length === 0
      ? "An empty string reads the same both ways: True."
      : cur.kind === "start"
        ? "Two pointers start at the ends. No cleaned copy of the string is built: non-alphanumeric characters are skipped in place, so extra space is O(1)."
        : cur.kind === "skipL"
          ? `s[l] = ${q(cur.l)} is not a letter or digit: skip it, l += 1.`
          : cur.kind === "skipR"
            ? `s[r] = ${q(cur.r)} is not a letter or digit: skip it, r −= 1.`
            : cur.kind === "match"
              ? cur.l === cur.r
                ? `l and r landed on the same character ${q(cur.l)}: the middle of an odd-length palindrome. It always matches itself.`
                : `${q(cur.l)} vs ${q(cur.r)}: equal ignoring case. Move both pointers inward.`
              : cur.kind === "mismatch"
                ? `${q(cur.l)} vs ${q(cur.r)}: different. Return False immediately; nothing else can fix this pair.`
                : `The pointers crossed without a mismatch: it's a palindrome. ${comparisons} character comparisons for ${s.length} characters.`;

  return (
    <Figure
      title="Valid palindrome, skipping junk in place"
      caption="Type any sentence. Punctuation and spaces are skipped by the pointers themselves, so the check uses O(n) time and O(1) extra space. Watch the trap in &quot;0P&quot;: digits count as alphanumeric."
      controls={
        <div className="space-y-3">
          <TextField
            label="String"
            value={s}
            maxLength={40}
            onChange={(v) => {
              setS(v);
              st.reset();
            }}
          />
          <Presets
            items={["A man, a plan, a canal: Panama", "race a car", "Was it a car or a cat I saw?", "0P", "ab_a"]}
            onPick={(v) => {
              setS(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        {s.length > 0 ? (
          <ArrayStrip values={chars} pointers={pointers} colors={colors} dim={dim} rings={rings} cell={34} minCell={24} cellHeight={38} fontSize={14} topLanes={1} />
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">Type something above.</div>
        )}
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_14rem]">
        <CodeTrace code={PAL_CODE} active={PAL_LINES[cur.kind]} size="xs" />
        <Readouts cols={2}>
          <Readout label="Comparisons" value={comparisons} />
          <Readout label="Verdict" value={st.atEnd ? (valid ? "True" : "False") : "…"} color={st.atEnd ? (valid ? C.green : C.red) : undefined} />
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Container with most water.
// ------------------------------------------------------------------

const WATER_DEFAULT = [1, 8, 6, 2, 5, 4, 8, 3, 7];

type WaterStep = { l: number; r: number; area: number; best: number; bestL: number; bestR: number; move: "l" | "r" | null };

function waterTrace(h: readonly number[], wrong: boolean): WaterStep[] {
  const out: WaterStep[] = [];
  let l = 0;
  let r = h.length - 1;
  let best = 0;
  let bl = 0;
  let br = 0;
  while (l < r) {
    const area = Math.min(h[l], h[r]) * (r - l);
    if (area > best) {
      best = area;
      bl = l;
      br = r;
    }
    const moveL = wrong ? h[l] >= h[r] : h[l] < h[r];
    out.push({ l, r, area, best, bestL: bl, bestR: br, move: moveL ? "l" : "r" });
    if (moveL) l++;
    else r--;
  }
  out.push({ l, r, area: 0, best, bestL: bl, bestR: br, move: null });
  return out;
}

function bruteWater(h: readonly number[]) {
  let best = 0;
  let bl = 0;
  let br = 0;
  for (let i = 0; i < h.length; i++)
    for (let j = i + 1; j < h.length; j++) {
      const a = Math.min(h[i], h[j]) * (j - i);
      if (a > best) {
        best = a;
        bl = i;
        br = j;
      }
    }
  return { best, bl, br };
}

const WATER_CODE = `def max_area(h):
    l, r = 0, len(h) - 1
    best = 0
    while l < r:
        area = min(h[l], h[r]) * (r - l)
        best = max(best, area)
        if h[l] < h[r]:      # shorter wall moves
            l += 1
        else:
            r -= 1
    return best`;

const WATER_CODE_WRONG = `def max_area_wrong(h):
    l, r = 0, len(h) - 1
    best = 0
    while l < r:
        area = min(h[l], h[r]) * (r - l)
        best = max(best, area)
        if h[l] >= h[r]:     # taller wall moves (WRONG)
            l += 1
        else:
            r -= 1
    return best`;

export function ContainerWater() {
  const [h, setH] = useState<number[]>(WATER_DEFAULT);
  const [wrong, setWrong] = useState(false);
  const [ghosts, setGhosts] = useState(true);
  const steps = useMemo(() => waterTrace(h, wrong), [h, wrong]);
  const truth = useMemo(() => bruteWater(h), [h]);
  const st = useStepper(steps.length, { interval: 900 });
  const cur = steps[st.i];
  const n = h.length;
  const done = cur.move === null;
  const height = Math.min(h[cur.l], h[cur.r]);

  // Containers ruled out by this step's move.
  const skipped: { i: number; j: number; area: number }[] = [];
  if (!done) {
    for (let k = cur.l + 1; k < cur.r; k++) {
      const i = cur.move === "l" ? cur.l : k;
      const j = cur.move === "l" ? k : cur.r;
      skipped.push({ i, j, area: Math.min(h[i], h[j]) * (j - i) });
    }
  }
  const missed = skipped.filter((x) => x.area > cur.best);
  const reset = () => st.reset();

  const shorter = h[cur.l] < h[cur.r] ? "left" : h[cur.l] > h[cur.r] ? "right" : "equal";
  const story = done
    ? wrong
      ? cur.best < truth.best
        ? `Done. Moving the taller wall found ${cur.best}, but the true maximum is ${truth.best} (walls ${truth.bl} and ${truth.br}). The greedy rule matters.`
        : `Done: best ${cur.best}. Moving the taller wall happened to work on these heights, but it has no guarantee. Try the default heights.`
      : `Done in ${n - 1} moves instead of ${(n * (n - 1)) / 2} pairs: best area ${cur.best} between walls ${cur.bestL} and ${cur.bestR}${cur.best === truth.best ? ", which matches brute force." : "."}`
    : `Walls ${cur.l} and ${cur.r}: width ${cur.r - cur.l} × height min(${h[cur.l]}, ${h[cur.r]}) = ${cur.area}. ` +
      (wrong
        ? `Moving the taller wall (${cur.move === "l" ? "left" : "right"}) instead. ${missed.length ? `That throws away a container of area ${Math.max(...missed.map((m) => m.area))}, bigger than anything seen!` : "Nothing bigger is lost this time, but there is no guarantee."}`
        : `The ${shorter === "equal" ? "walls are equal, so either" : `${shorter} wall is shorter, so it`} can go: every container that keeps it is narrower and at most ${height} tall, so none can beat ${cur.area}. ${ghosts ? "(The dashed outlines are those containers: they all fit inside the water.)" : ""}`);

  return (
    <Figure
      title="Container with most water: why moving the shorter wall is safe"
      caption={
        <>
          <strong>Drag the bar tops</strong> to change the heights. The water is limited by the shorter wall. Moving the taller wall inward can only
          shrink the width while the height stays capped by the shorter one, so it can never help. Switch to the wrong rule to watch it throw away the
          optimum (red outlines).
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              size="sm"
              value={wrong ? "wrong" : "right"}
              onChange={(v) => {
                setWrong(v === "wrong");
                reset();
              }}
              options={[
                { value: "right", label: "Move the shorter wall" },
                { value: "wrong", label: "Move the taller wall (wrong)" },
              ]}
            />
            <Toggle label="Show skipped containers" checked={ghosts} onChange={setGhosts} />
            <div className="flex-1" />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                const rng = mulberry32(newSeed());
                setH(Array.from({ length: 9 }, () => randInt(rng, 1, 11)));
                reset();
              }}
            >
              Random heights
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setH(WATER_DEFAULT);
                reset();
              }}
            >
              Reset heights
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Current area" value={done ? "—" : cur.area} color={C.aqua} />
            <Readout label="Best so far" value={cur.best} color={C.green} />
            <Readout label="True maximum" value={truth.best} sub="by brute force" />
            <Readout label="Moves" value={`${Math.min(st.i, n - 1)} / ${n - 1}`} />
          </Readouts>
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Plot x={[-0.6, n - 0.4]} y={[0, 11]} height={320} xTicks={h.map((_, k) => k)} yTicks={[0, 2, 4, 6, 8, 10]} xLabel="index" yLabel="height" ariaLabel="Bars with the water between the two pointers">
          {(s) => (
            <>
              {!done && <Rect s={s} x0={cur.l} x1={cur.r} y0={0} y1={height} fill={C.aqua} opacity={0.28} />}
              <Rect s={s} x0={cur.bestL} x1={cur.bestR} y0={0} y1={Math.min(h[cur.bestL], h[cur.bestR])} fill="none" opacity={0} stroke={C.green} strokeWidth={2} />
              {h.map((v, k) => (
                <Rect
                  key={k}
                  s={s}
                  x0={k - 0.16}
                  x1={k + 0.16}
                  y0={0}
                  y1={v}
                  rx={2}
                  fill={!done && k === cur.l ? C.blue : !done && k === cur.r ? C.orange : "#a1a1aa"}
                  opacity={!done && (k < cur.l || k > cur.r) ? 0.35 : 1}
                />
              ))}
              {ghosts &&
                skipped.map((g) => (
                  <rect
                    key={`g${g.i}-${g.j}`}
                    x={s.x(g.i)}
                    y={s.y(Math.min(h[g.i], h[g.j]))}
                    width={s.x(g.j) - s.x(g.i)}
                    height={s.y(0) - s.y(Math.min(h[g.i], h[g.j]))}
                    fill="none"
                    stroke={g.area > cur.best ? C.red : C.ink}
                    strokeWidth={g.area > cur.best ? 2 : 1.1}
                    strokeDasharray="4 3"
                    opacity={0.8}
                  />
                ))}
              {!done && (
                <Label s={s} x={(cur.l + cur.r) / 2} y={height / 2} anchor="middle" dy={4} color={C.ink} weight={700} size={13}>
                  {cur.area}
                </Label>
              )}
              {h.map((v, k) => (
                <DragPoint
                  key={`d${k}`}
                  s={s}
                  x={k}
                  y={v}
                  r={5}
                  lock="x"
                  snap={1}
                  step={1}
                  yRange={[1, 10]}
                  color={C.ink}
                  label={`Height of bar ${k}`}
                  onChange={(_, ny) => {
                    if (ny === h[k]) return;
                    setH(h.map((x, j) => (j === k ? ny : x)));
                    reset();
                  }}
                />
              ))}
            </>
          )}
        </Plot>
        <div className="min-w-0 space-y-3">
          <CodeTrace
            code={wrong ? WATER_CODE_WRONG : WATER_CODE}
            active={done ? [4, 11] : cur.move === "l" ? [5, 6, 7, 8] : [5, 6, 9, 10]}
            size="xs"
            title={wrong ? "The wrong greedy rule" : "Greedy two pointers"}
          />
          <Vars
            items={[
              { name: "l", value: cur.l, color: C.blue },
              { name: "r", value: cur.r, color: C.orange },
              { name: "best", value: cur.best, color: C.green },
            ]}
          />
        </div>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "left wall l", color: C.blue, shape: "box" },
          { label: "right wall r", color: C.orange, shape: "box" },
          { label: "water at (l, r)", color: C.aqua, shape: "box" },
          { label: "best so far", color: C.green },
          { label: "skipped container", color: C.ink, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Dutch national flag: 3-way partition in one pass.
// ------------------------------------------------------------------

type FlagStep = { arr: number[]; ids: number[]; low: number; mid: number; high: number; action: "start" | "zero" | "one" | "two" | "done"; touched: number[]; swaps: number };

function flagTrace(init: readonly number[]): FlagStep[] {
  const arr = init.slice();
  const ids = init.map((_, k) => k);
  let low = 0;
  let mid = 0;
  let high = arr.length - 1;
  let swaps = 0;
  const out: FlagStep[] = [{ arr: arr.slice(), ids: ids.slice(), low, mid, high, action: "start", touched: [], swaps }];
  const swap = (x: number, y: number) => {
    [arr[x], arr[y]] = [arr[y], arr[x]];
    [ids[x], ids[y]] = [ids[y], ids[x]];
    if (x !== y) swaps++;
  };
  while (mid <= high) {
    if (arr[mid] === 0) {
      const touched = [low, mid];
      swap(low, mid);
      low++;
      mid++;
      out.push({ arr: arr.slice(), ids: ids.slice(), low, mid, high, action: "zero", touched, swaps });
    } else if (arr[mid] === 1) {
      const touched = [mid];
      mid++;
      out.push({ arr: arr.slice(), ids: ids.slice(), low, mid, high, action: "one", touched, swaps });
    } else {
      const touched = [mid, high];
      swap(mid, high);
      high--;
      out.push({ arr: arr.slice(), ids: ids.slice(), low, mid, high, action: "two", touched, swaps });
    }
  }
  out.push({ ...out[out.length - 1], action: "done", touched: [] });
  return out;
}

const FLAG_CODE = `def sort_colors(a):
    low, mid, high = 0, 0, len(a) - 1
    while mid <= high:
        if a[mid] == 0:
            a[low], a[mid] = a[mid], a[low]
            low += 1
            mid += 1
        elif a[mid] == 1:
            mid += 1
        else:
            a[mid], a[high] = a[high], a[mid]
            high -= 1      # don't advance mid: new a[mid] is unseen`;

const FLAG_LINES: Record<FlagStep["action"], number[]> = { start: [2], zero: [4, 5, 6, 7], one: [8, 9], two: [10, 11, 12], done: [3] };
const FLAG_COLORS = [C.red, "#ffffff", C.blue];
const FLAG_NAMES = ["red (0)", "white (1)", "blue (2)"];

function flagArray(seed: number): number[] {
  const rng = mulberry32(seed);
  return Array.from({ length: 12 }, () => randInt(rng, 0, 3));
}

export function DutchFlag() {
  const [seed, setSeed] = useState(7);
  const steps = useMemo(() => flagTrace(flagArray(seed)), [seed]);
  const st = useStepper(steps.length, { interval: 800 });
  const cur = steps[st.i];
  const prev = steps[Math.max(0, st.i - 1)];
  const n = cur.arr.length;
  const labels = cur.arr.map((v) => String(v));
  const colors = cur.arr.map((v) => (v === 1 ? "#a1a1aa" : FLAG_COLORS[v]));
  const solid = cur.arr.map((v) => v !== 1);
  const rings = cur.arr.map((_, k) => (cur.touched.includes(k) ? C.yellow : null));
  const spans: Span[] = [
    { from: 0, to: cur.low - 1, color: C.red, fill: true },
    { from: cur.low, to: cur.mid - 1, color: "#a1a1aa", fill: true },
    { from: cur.high + 1, to: n - 1, color: C.blue, fill: true },
  ];
  const pointers: Ptr[] = [
    { i: cur.low, label: "low", color: C.red },
    { i: cur.mid, label: "mid", color: C.ink },
    { i: cur.high, label: "high", color: C.blue, side: "bottom" },
  ];

  const seen = prev.arr[prev.mid];
  const story =
    cur.action === "start"
      ? "Invariant: [0, low) is all 0s, [low, mid) all 1s, (high, end] all 2s, and [mid, high] is still unknown. Each step shrinks the unknown zone by one."
      : cur.action === "zero"
        ? `a[mid] was ${seen} (red): swap it with a[low], the first white, then advance both low and mid. The value coming back from low is a known 1 (or mid itself), so mid can move on.`
        : cur.action === "one"
          ? "a[mid] was 1 (white): it is already in the right zone. Just advance mid."
          : cur.action === "two"
            ? "a[mid] was 2 (blue): swap it to the end with a[high] and shrink high. Do NOT advance mid: the value that just arrived from high has never been looked at."
            : `Done in one pass: ${steps.length - 2} iterations and ${cur.swaps} swaps for ${n} elements. O(n) time, O(1) space, no counting pass needed.`;

  return (
    <Figure
      title="Dutch national flag: three regions, three pointers"
      caption={
        <>
          The shaded brackets are the invariant: red zone, white zone, unknown, blue zone. Elements slide when swapped. Count how many times each
          element is touched: at most twice, so the pass is linear.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Legend items={FLAG_NAMES.map((name, k) => ({ label: name, color: k === 1 ? "#d4d4d8" : FLAG_COLORS[k], shape: "box" as const }))} />
            <div className="flex-1" />
            <Button
              size="sm"
              onClick={() => {
                setSeed(newSeed());
                st.reset();
              }}
            >
              Shuffle
            </Button>
          </div>
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <ArrayStrip values={labels} ids={cur.ids} colors={colors} solid={solid} rings={rings} spans={spans} pointers={pointers} topLanes={2} bottomLanes={1} />
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_13rem]">
        <CodeTrace code={FLAG_CODE} active={FLAG_LINES[cur.action]} size="xs" />
        <div className="space-y-2">
          <Vars
            items={[
              { name: "low", value: cur.low, color: C.red },
              { name: "mid", value: cur.mid, color: C.ink },
              { name: "high", value: cur.high, color: C.blue },
            ]}
          />
          <Readouts cols={2}>
            <Readout label="Unknown left" value={Math.max(0, cur.high - cur.mid + 1)} />
            <Readout label="Swaps" value={cur.swaps} />
          </Readouts>
        </div>
      </div>
    </Figure>
  );
}
