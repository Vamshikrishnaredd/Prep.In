"use client";

import { useState, type ReactNode } from "react";
import { Area, Bars, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, VLine, type Scale } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { CodeTrace, fmtLog10, groupDigits, pow10 } from "./_shared-a";

// ------------------------------------------------------------------
// 1. Growth race: six complexity classes on the same n.
// ------------------------------------------------------------------

type Growth = { key: string; label: string; color: string; dash?: string; l10: (n: number) => number };

const LOG10_2 = Math.log10(2);

/** log10 of the operation count for each class (at least one operation). */
const GROWTH: Growth[] = [
  { key: "1", label: "O(1)", color: C.blue, l10: () => 0 },
  { key: "log", label: "O(log n)", color: C.orange, dash: "2 4", l10: (n) => Math.log10(Math.max(1, Math.log2(n))) },
  { key: "n", label: "O(n)", color: C.aqua, dash: "9 4", l10: (n) => Math.log10(n) },
  { key: "nlogn", label: "O(n log n)", color: C.yellow, dash: "12 3 2 3", l10: (n) => Math.log10(n) + Math.log10(Math.max(1, Math.log2(n))) },
  { key: "n2", label: "O(n²)", color: C.magenta, l10: (n) => 2 * Math.log10(n) },
  { key: "2n", label: "O(2ⁿ)", color: C.green, dash: "3 3", l10: (n) => n * LOG10_2 },
];

const OPS_PER_SEC_L10 = 9; // 10⁹ simple operations per second
const YEAR = 365.25 * 86400;
const UNIVERSE_S = 13.8e9 * YEAR;

/** Largest integer n whose operation count fits in one second (integer binary search, fittingly). */
function maxNInOneSecond(g: Growth): string {
  if (g.key === "1") return "any n";
  if (g.key === "log") return "2^(10⁹)";
  let lo = 1;
  let hi = 1e13;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (g.l10(mid) <= OPS_PER_SEC_L10) lo = mid;
    else hi = mid - 1;
  }
  return groupDigits(lo);
}
const ONE_SECOND_LIMIT = GROWTH.map(maxNInOneSecond);

function sig(v: number): string {
  const s = v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

/** Human time for a duration given as log10(seconds). */
function fmtTime(l: number): string {
  if (l < -6) return `${sig(10 ** (l + 9))} ns`;
  if (l < -3) return `${sig(10 ** (l + 6))} µs`;
  if (l < 0) return `${sig(10 ** (l + 3))} ms`;
  if (l < Math.log10(60)) return `${sig(10 ** l)} s`;
  if (l < Math.log10(3600)) return `${sig(10 ** l / 60)} min`;
  if (l < Math.log10(86400)) return `${sig(10 ** l / 3600)} hours`;
  if (l < Math.log10(YEAR)) return `${sig(10 ** l / 86400)} days`;
  const ly = l - Math.log10(YEAR);
  return `${ly < 6 ? groupDigits(10 ** ly) : fmtLog10(ly)} years`;
}

function compact(v: number): string {
  if (v >= 1e9) return `${+(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `${+(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${+(v / 1e3).toFixed(1)}k`;
  return String(+v.toFixed(1));
}

/** Spread label y positions so they are at least `gap` px apart (bottom-up). */
function spreadLabels(ys: readonly number[], gap: number, minY: number): number[] {
  const order = ys.map((y, k) => ({ y, k })).sort((a, b) => b.y - a.y);
  const out = new Array<number>(ys.length);
  let prev = Infinity;
  for (const o of order) {
    const y = Math.min(o.y, prev - gap);
    out[o.k] = y;
    prev = y;
  }
  // If the stack ran off the top, shift everything down.
  const lowest = Math.min(...out);
  if (lowest < minY) for (let k = 0; k < out.length; k++) out[k] += minY - lowest;
  return out;
}

const PRESETS: { label: string; e: number }[] = [
  { label: "10", e: 1 },
  { label: "30", e: Math.log10(30) },
  { label: "1,000", e: 3 },
  { label: "10⁶", e: 6 },
  { label: "10⁹", e: 9 },
];

export function GrowthRace() {
  const [e, setE] = useState(1);
  const [logY, setLogY] = useState(false);
  const [playing, setPlaying] = useState(false);
  const n = Math.max(1, Math.round(10 ** e));

  useAnimationFrame(playing, (dt) => {
    const next = Math.min(9, e + dt * 0.95);
    setE(next);
    if (next >= 9) setPlaying(false);
  });

  const xMax = Math.max(n, 4);
  const yTopLin = Math.max(10, n * n) * 1.06;
  const yTopLog = Math.max(2, 2 * Math.log10(xMax)) * 1.06 + 0.2;
  const yTop = logY ? yTopLog : yTopLin;
  const decStep = Math.max(1, Math.ceil(yTopLog / 6));
  const logTicks = Array.from({ length: Math.floor(yTopLog / decStep) + 1 }, (_, k) => k * decStep);
  const yOf = (g: Growth, x: number) => (logY ? g.l10(x) : 10 ** g.l10(x));
  // Where the exponential leaves the top of the chart (so we can sample it densely up to there).
  const expCross = logY ? yTopLog / LOG10_2 : Math.log2(yTopLin);

  const rows = GROWTH.map((g) => {
    const l = g.l10(n);
    const tl = l - OPS_PER_SEC_L10;
    return { g, l, tl, slow: tl > 0 };
  });
  const nSlow = rows.filter((r) => r.slow).length;

  const story =
    nSlow === 0
      ? `n = ${groupDigits(n)}: everything finishes in under a second. Small inputs hide the difference between classes.`
      : nSlow === 1
        ? `n = ${groupDigits(n)}: the exponential algorithm is already hopeless (${fmtTime(rows[5].tl)}), while every polynomial one is still instant.`
        : `n = ${groupDigits(n)}: ${nSlow} of 6 classes now take over a second. The O(n²) algorithm needs ${fmtTime(rows[4].tl)}; the O(n log n) one needs ${fmtTime(rows[3].tl)}.`;

  const barPos = (tl: number) => Math.max(0, Math.min(1, (tl + 9) / 30));

  return (
    <Figure
      title="The growth race"
      caption={
        <>
          Drag n (or press <strong>Race</strong>) and watch the table: at 10⁹ simple operations per second, every row turns red once it needs more
          than a second. Toggle the log scale to see all six curves at once; on linear axes the fastest-growing curve flattens everything else.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Input size n" value={e} min={0} max={9} step={0.01} onChange={(v) => setE(v)} format={() => groupDigits(n)} hint="Log-spaced slider: 1 to 10⁹" />
            <div className="flex flex-wrap items-end gap-2">
              {PRESETS.map((p) => (
                <Button key={p.label} size="sm" onClick={() => { setPlaying(false); setE(p.e); }}>
                  n = {p.label}
                </Button>
              ))}
            </div>
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Log scale (y)" checked={logY} onChange={setLogY} />
            <div className="flex-1" />
            <Button variant="primary" onClick={() => { if (!playing && e >= 9) setE(0); setPlaying(!playing); }}>
              {playing ? "Pause" : "Race n from 1 to 10⁹"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot
          x={[1, xMax]}
          y={[0, yTop]}
          height={330}
          margin={{ right: 92 }}
          xLabel="input size n"
          yLabel={logY ? "operations (log scale)" : "operations"}
          formatX={compact}
          formatY={logY ? (v) => pow10(v) : compact}
          yTicks={logY ? logTicks : 5}
          ariaLabel="Operation count of six complexity classes as n grows"
          overlay={(s: Scale) => {
            const ys = GROWTH.map((g) => {
              const v = yOf(g, n);
              return v > yTop ? s.top + 4 : s.y(v);
            });
            const placed = spreadLabels(ys, 14, s.top + 4);
            return (
              <g>
                {GROWTH.map((g, k) => (
                  <text key={g.key} x={s.right + 8} y={placed[k] + 4} fontSize={11.5} fontWeight={700} fill={g.color}>
                    {g.label}
                    {yOf(g, n) > yTop ? " ↑" : ""}
                  </text>
                ))}
              </g>
            );
          }}
        >
          {(s) => (
            <>
              {GROWTH.map((g) => (
                <FnPath
                  key={g.key}
                  s={s}
                  f={(x) => yOf(g, x)}
                  to={g.key === "2n" ? Math.min(xMax, expCross * 1.02) : undefined}
                  color={g.color}
                  dash={g.dash}
                  width={2.5}
                />
              ))}
              {GROWTH.map((g) => {
                const v = yOf(g, n);
                return v <= yTop ? <Dot key={`d${g.key}`} s={s} x={n} y={v} r={4.5} color={g.color} /> : null;
              })}
            </>
          )}
        </Plot>
      </div>

      <div className="mt-4 overflow-x-auto">
        <div className="min-w-[36rem] overflow-hidden rounded-xl border border-zinc-200 text-[13px]">
          <div className="grid grid-cols-[6.5rem_7rem_8.5rem_minmax(0,1fr)_7rem] gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            <span>Class</span>
            <span>Operations</span>
            <span>Time @ 10⁹/s</span>
            <span>1 ns ··· 1 s ··· 1 yr ··· universe</span>
            <span className="text-right">Max n in 1 s</span>
          </div>
          {rows.map((r, k) => (
            <div
              key={r.g.key}
              className={`grid grid-cols-[6.5rem_7rem_8.5rem_minmax(0,1fr)_7rem] items-center gap-2 border-b border-zinc-100 px-3 py-1.5 transition-colors duration-300 last:border-0 ${
                r.slow ? "bg-red-50" : ""
              }`}
            >
              <span className="flex items-center gap-1.5 font-semibold" style={{ color: r.g.color }}>
                <svg width="18" height="6" aria-hidden>
                  <line x1="1" y1="3" x2="17" y2="3" stroke={r.g.color} strokeWidth="2.5" strokeDasharray={r.g.dash} />
                </svg>
                {r.g.label}
              </span>
              <span className="font-mono tabular-nums text-zinc-800">{fmtLog10(r.l)}</span>
              <span className={`font-mono font-semibold tabular-nums ${r.slow ? "text-red-600" : "text-zinc-800"}`}>{fmtTime(r.tl)}</span>
              <span className="relative h-3 rounded-full bg-zinc-100">
                <span
                  className="absolute inset-y-0 left-0 rounded-full transition-[width,background-color] duration-200"
                  style={{ width: `${barPos(r.tl) * 100}%`, background: r.slow ? C.red : r.g.color }}
                />
                {[0, Math.log10(YEAR), Math.log10(UNIVERSE_S)].map((m) => (
                  <span key={m} className="absolute inset-y-[-2px] w-px bg-zinc-400" style={{ left: `${barPos(m) * 100}%` }} />
                ))}
              </span>
              <span className="text-right font-mono text-[12px] tabular-nums text-zinc-600">{ONE_SECOND_LIMIT[k]}</span>
            </div>
          ))}
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The definition: find c and n₀ yourself.
// ------------------------------------------------------------------

export function BigOProof() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(30);
  const [c, setC] = useState(200);
  const [K, setK] = useState(3);
  const [g, setG] = useState<"n2" | "n">("n2");
  const [shareE, setShareE] = useState(1);

  const f = (x: number) => a * x * x + b * x + c;
  const gf = (x: number) => (g === "n2" ? x * x : x);
  const N = 60;
  const yMax = f(N) * 1.08;

  // n₀: first integer n ≥ 1 with f(n) ≤ K·g(n) for all larger n too.
  let n0: number | null = null;
  if (g === "n2") {
    if (K > a) {
      const r = (b + Math.sqrt(b * b + 4 * (K - a) * c)) / (2 * (K - a));
      n0 = Math.max(1, Math.ceil(r - 1e-9));
    } else if (K === a && b === 0 && c === 0) n0 = 1;
  }

  const verdict =
    g === "n"
      ? `No constant works against g(n) = n. Whatever K you choose, a·n² eventually outgrows K·n and the red region never ends, so f is not O(n). (It is Ω(n), though: f is at least n.)`
      : n0 === null
        ? `K = ${fmt(K, 1)} is not bigger than the leading coefficient a = ${fmt(a, 1)}, so K·n² never catches up. Raise K above ${fmt(a, 1)}.`
        : n0 > N
          ? `It works, but only from n₀ = ${n0} (off this chart). Any K > a eventually wins; a bigger K just makes n₀ smaller.`
          : `Proof found: f(n) ≤ ${fmt(K, 1)}·n² for every n ≥ n₀ = ${n0}. That pair (c = ${fmt(K, 1)}, n₀ = ${n0}) is exactly what "f is O(n²)" asks for.`;

  const nShare = Math.round(10 ** shareE);
  const parts = [a * nShare * nShare, b * nShare, c];
  const tot = parts[0] + parts[1] + parts[2];
  const shares = parts.map((p) => (tot > 0 ? p / tot : 0));
  const SHARE_COLORS = [C.blue, C.orange, C.aqua];

  return (
    <Figure
      title="Prove it: find c and n₀"
      caption={
        <>
          The red region is where f(n) is still above K·g(n). Big-O only cares about what happens <em>eventually</em>: you win if, after some n₀, the
          red never comes back. Then slide n in the bar below and watch the lower-order terms vanish from the total.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={4}>
            <Slider label="a (n² coefficient)" value={a} min={0.5} max={5} step={0.5} onChange={setA} format={(v) => fmt(v, 1)} />
            <Slider label="b (n coefficient)" value={b} min={0} max={80} step={5} onChange={setB} format={(v) => fmt(v, 0)} />
            <Slider label="c (constant)" value={c} min={0} max={600} step={20} onChange={setC} format={(v) => fmt(v, 0)} />
            <Slider label="Multiplier K" value={K} min={0.5} max={10} step={0.1} onChange={setK} format={(v) => fmt(v, 1)} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-4">
            <Segmented
              size="sm"
              label="Compare f against"
              value={g}
              onChange={setG}
              options={[
                { value: "n2", label: "g(n) = n²" },
                { value: "n", label: "g(n) = n" },
              ]}
            />
            <Readouts cols={2}>
              <Readout label="n₀" value={g === "n2" && n0 !== null ? n0 : "none"} color={C.green} />
              <Readout label="f(n₀)" value={g === "n2" && n0 !== null ? groupDigits(f(n0)) : "—"} />
            </Readouts>
          </div>
        </div>
      }
    >
      <Narration>{verdict}</Narration>
      <div className="mt-3">
        <Plot x={[0, N]} y={[0, yMax]} height={300} xLabel="n" yLabel="cost" formatY={compact} ariaLabel="f(n) against K times g(n), with the region where f is larger shaded">
          {(s) => (
            <>
              <Area s={s} f={(x) => Math.max(f(x), K * gf(x))} base={(x) => K * gf(x)} color={C.red} opacity={0.18} />
              {g === "n2" && n0 !== null && n0 <= N && (
                <>
                  <Area s={s} from={n0} to={N} f={(x) => K * gf(x)} base={f} color={C.green} opacity={0.12} />
                  <VLine s={s} x={n0} color={C.green} dash="5 4" width={1.75} />
                  <Label s={s} x={n0} y={yMax * 0.94} dx={6} color={C.green} weight={700}>
                    n₀ = {n0}
                  </Label>
                </>
              )}
              <FnPath s={s} f={(x) => K * gf(x)} color={C.orange} dash="7 4" width={2.5} />
              <FnPath s={s} f={f} color={C.blue} width={2.75} />
            </>
          )}
        </Plot>
        <Legend
          className="mt-2"
          items={[
            { label: `f(n) = ${fmt(a, 1, true)}n² + ${fmt(b, 0)}n + ${fmt(c, 0)}`, color: C.blue },
            { label: `K·g(n) = ${fmt(K, 1)}·${g === "n2" ? "n²" : "n"}`, color: C.orange, dash: true },
            { label: "f still bigger", color: C.red, shape: "box" },
          ]}
        />
      </div>

      <div className="mt-5 rounded-xl border border-zinc-200 p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
          <span className="font-medium text-zinc-700">Where does the work go at n = {groupDigits(nShare)}?</span>
          <span className="font-mono text-zinc-500">f(n) = {fmtLog10(Math.log10(tot))}</span>
        </div>
        <div className="mt-2 flex h-7 overflow-hidden rounded-lg">
          {shares.map((sh, k) => (
            <div
              key={k}
              className="flex items-center justify-center overflow-hidden whitespace-nowrap font-mono text-[11px] font-semibold text-white transition-[width] duration-200"
              style={{ width: `${sh * 100}%`, background: SHARE_COLORS[k] }}
            >
              {sh > 0.08 ? `${fmt(sh * 100, sh > 0.999 ? 2 : 1)}%` : ""}
            </div>
          ))}
        </div>
        <Legend
          className="mt-2"
          items={[
            { label: `a·n²: ${fmt(shares[0] * 100, 3)}%`, color: SHARE_COLORS[0], shape: "box" },
            { label: `b·n: ${fmt(shares[1] * 100, 3)}%`, color: SHARE_COLORS[1], shape: "box" },
            { label: `c: ${fmt(shares[2] * 100, 3)}%`, color: SHARE_COLORS[2], shape: "box" },
          ]}
        />
        <div className="mt-3">
          <Slider label="n for the breakdown" value={shareE} min={0} max={6} step={0.01} onChange={setShareE} format={() => groupDigits(nShare)} />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Game: match the snippet to its complexity.
// ------------------------------------------------------------------

type QuizItem = { code: string; options: string[]; answer: number; why: ReactNode };

const QUIZ: QuizItem[] = [
  {
    code: `def first_item(arr):
    return arr[0] if arr else None`,
    options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
    answer: 0,
    why: "Indexing a Python list is a constant-time address computation, no matter how long the list is.",
  },
  {
    code: `total = 0
for x in arr:
    total += x
for x in arr:
    total -= x`,
    options: ["O(1)", "O(n)", "O(n log n)", "O(n²)"],
    answer: 1,
    why: "Sequential loops add: n + n = 2n, and constants drop. Only nesting multiplies.",
  },
  {
    code: `i = n
while i > 1:
    i //= 2`,
    options: ["O(1)", "O(log n)", "O(√n)", "O(n)"],
    answer: 1,
    why: "Halving reaches 1 after about log₂ n iterations (n = 1,000,000 takes 19 steps). Any loop that divides the problem by a constant is logarithmic.",
  },
  {
    code: `for i in range(n):
    for j in range(i + 1, n):
        if arr[i] == arr[j]:
            return True
return False`,
    options: ["O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"],
    answer: 2,
    why: "The inner loop runs n−1, n−2, …, 1, 0 times: n(n−1)/2 comparisons in the worst case. Half of n² is still Θ(n²).",
  },
  {
    code: `for i in range(n):
    j = 1
    while j < n:
        j *= 2`,
    options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
    answer: 1,
    why: "n outer iterations, each running a doubling loop of about log₂ n steps. Nested loops multiply: n · log n.",
  },
  {
    code: `def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)`,
    options: ["O(n)", "O(n²)", "O(2ⁿ)", "O(n log n)"],
    answer: 2,
    why: "Each call spawns two more, so the call tree has exponentially many nodes. The tight bound is Θ(φⁿ) ≈ 1.618ⁿ; O(2ⁿ) is a valid upper bound. Memoization drops it to O(n).",
  },
  {
    code: `hits = 0
for x in queries:          # m queries
    if x in arr_list:      # arr_list has n items
        hits += 1`,
    options: ["O(m)", "O(m + n)", "O(m · n)", "O(m log n)"],
    answer: 2,
    why: "`x in list` is a linear scan, hidden behind one keyword. Convert arr_list to a set first and the total becomes O(n + m).",
  },
  {
    code: `arr.sort()
for i in range(1, len(arr)):
    if arr[i] == arr[i - 1]:
        return True
return False`,
    options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
    answer: 1,
    why: "Sorting costs O(n log n) and the scan O(n). In a sum, the bigger term wins: O(n log n + n) = O(n log n).",
  },
  {
    code: `for i in range(n):
    for j in range(100):
        work(i, j)`,
    options: ["O(1)", "O(n)", "O(n²)", "O(100ⁿ)"],
    answer: 1,
    why: "The inner loop runs a fixed 100 times regardless of n: 100n operations, which is O(n). Only loops whose bounds grow with the input count.",
  },
  {
    code: `while arr:
    first = arr.pop(0)
    process(first)`,
    options: ["O(n)", "O(n log n)", "O(n²)", "O(1)"],
    answer: 2,
    why: "list.pop(0) shifts every remaining element left: n−1 + n−2 + … = O(n²) total. collections.deque.popleft() is O(1), making the loop O(n).",
  },
];

export function ComplexityQuiz() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<(boolean | null)[]>(() => QUIZ.map(() => null));
  const done = idx >= QUIZ.length;
  const score = results.filter((r) => r === true).length;
  const q = QUIZ[Math.min(idx, QUIZ.length - 1)];

  function pick(i: number) {
    if (picked !== null || done) return;
    setPicked(i);
    setResults(results.map((r, k) => (k === idx ? i === q.answer : r)));
  }
  function next() {
    setPicked(null);
    setIdx(idx + 1);
  }
  function restart() {
    setPicked(null);
    setIdx(0);
    setResults(QUIZ.map(() => null));
  }

  return (
    <Figure
      title="Game: name that complexity"
      caption="Read each snippet, count how the work grows with n, then commit to an answer. Most misses come from hidden loops (in, pop(0), sort) or from multiplying loops that only add."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5" aria-label="Progress">
            {results.map((r, k) => (
              <span
                key={k}
                className={`size-3 rounded-full ring-1 transition-colors ${
                  r === true ? "bg-emerald-500 ring-emerald-500" : r === false ? "bg-rose-500 ring-rose-500" : k === idx ? "bg-indigo-200 ring-indigo-400" : "bg-white ring-zinc-300"
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[13px] font-semibold text-zinc-700">
            Score {score} / {QUIZ.length}
          </span>
          <div className="flex-1" />
          <Button variant="ghost" onClick={restart}>
            Restart
          </Button>
          {!done && (
            <Button variant="primary" onClick={next} disabled={picked === null}>
              {idx === QUIZ.length - 1 ? "See result" : "Next snippet →"}
            </Button>
          )}
        </div>
      }
    >
      {done ? (
        <div className="pi-pop rounded-xl bg-indigo-50/70 p-6 text-center ring-1 ring-indigo-100">
          <div className="text-3xl font-bold text-indigo-700">
            {score} / {QUIZ.length}
          </div>
          <p className="mt-2 text-[15px] text-zinc-700">
            {score === QUIZ.length
              ? "Perfect. You read loops like an interviewer does."
              : score >= 7
                ? "Strong. Review the red dots: those are the traps interviewers like."
                : "Worth another pass. Count iterations per loop, multiply when nested, add when sequential, and watch for hidden linear calls."}
          </p>
          <div className="mt-4">
            <Button variant="primary" onClick={restart}>
              Play again
            </Button>
          </div>
        </div>
      ) : (
        <div key={idx} className="pi-pop grid gap-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <CodeTrace code={q.code} title={`Snippet ${idx + 1} of ${QUIZ.length}`} />
          <div>
            <div className="text-[13px] font-medium text-zinc-700">Time complexity?</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {q.options.map((o, i) => {
                const isAns = i === q.answer;
                const isPick = i === picked;
                const style =
                  picked === null
                    ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50"
                    : isAns
                      ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                      : isPick
                        ? "border-rose-400 bg-rose-50 text-rose-900"
                        : "border-zinc-200 bg-white opacity-50";
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={picked !== null}
                    onClick={() => pick(i)}
                    className={`rounded-xl border-2 px-3 py-2.5 font-mono text-[15px] font-semibold transition-colors ${style}`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className={`pi-pop mt-3 rounded-xl px-3.5 py-2.5 text-[14px] leading-relaxed ${picked === q.answer ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950"}`}>
                <span className="font-semibold">{picked === q.answer ? "Correct. " : `It's ${q.options[q.answer]}. `}</span>
                {q.why}
              </div>
            )}
          </div>
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Amortized analysis: appending to a dynamic array.
// ------------------------------------------------------------------

type Strategy = "double" | "x1.5" | "plus4";
const MAX_APPENDS = 64;

function grow(cap: number, st: Strategy): number {
  if (st === "double") return cap * 2;
  if (st === "x1.5") return Math.max(cap + 1, Math.floor(cap * 1.5));
  return cap + 4;
}

function simulateAppends(st: Strategy, count: number) {
  let cap = 1;
  let size = 0;
  const costs: number[] = [];
  const copies: number[] = [];
  let resizes = 0;
  for (let k = 0; k < count; k++) {
    let copied = 0;
    if (size === cap) {
      copied = size;
      cap = grow(cap, st);
      resizes++;
    }
    size++;
    copies.push(copied);
    costs.push(1 + copied);
  }
  return { cap, size, costs, copies, resizes };
}

const STRAT_TEXT: Record<Strategy, string> = {
  double: "doubles",
  "x1.5": "grows 1.5×",
  plus4: "adds 4 slots",
};

export function AmortizedAppend() {
  const [st, setSt] = useState<Strategy>("double");
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const sim = simulateAppends(st, count);
  const total = sim.costs.reduce((x, y) => x + y, 0);
  const avg = count ? total / count : 0;
  const lastCopied = count ? sim.copies[count - 1] : 0;
  const atMax = count >= MAX_APPENDS;

  useInterval(playing && !atMax, 90, () => {
    const nc = Math.min(MAX_APPENDS, count + 1);
    setCount(nc);
    if (nc >= MAX_APPENDS) setPlaying(false);
  });

  const running = sim.costs.map((_, k) => {
    const sub = sim.costs.slice(0, k + 1);
    return [k + 1, sub.reduce((x, y) => x + y, 0) / (k + 1)] as [number, number];
  });

  const story =
    count === 0
      ? `An empty dynamic array with room for 1 item. Its growth rule: when full, it ${STRAT_TEXT[st]}. Press Append.`
      : lastCopied > 0
        ? `Append #${count}: the array was full (${lastCopied}/${lastCopied}), so it allocated ${sim.cap} slots, copied ${lastCopied} items over and then wrote the new one. Cost ${lastCopied + 1}.`
        : `Append #${count}: there was a free slot, so it is a single write. Cost 1. Average so far: ${fmt(avg, 2)} per append.`;

  return (
    <Figure
      title="Amortized O(1): pay for the copies in advance"
      caption={
        <>
          Each orange spike is a resize that copies every element. With doubling the spikes get rarer exactly as fast as they get taller, so the
          average cost per append stays below 3 forever. Switch to &quot;+4 slots&quot; and the average climbs without limit: that is O(n) per append, O(n²)
          in total.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              size="sm"
              label="When full, the array…"
              value={st}
              onChange={(v) => {
                setSt(v);
              }}
              options={[
                { value: "double", label: "doubles (×2)" },
                { value: "x1.5", label: "grows ×1.5" },
                { value: "plus4", label: "adds 4 slots" },
              ]}
            />
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => { setPlaying(false); setCount(0); }}>
              Reset
            </Button>
            <Button onClick={() => setCount(Math.min(MAX_APPENDS, count + 1))} disabled={atMax}>
              Append
            </Button>
            <Button onClick={() => setCount(Math.min(MAX_APPENDS, count + 8))} disabled={atMax}>
              Append ×8
            </Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={atMax}>
              {playing ? "Pause" : `Run to ${MAX_APPENDS}`}
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Size / capacity" value={`${sim.size} / ${sim.cap}`} />
            <Readout label="Resizes" value={sim.resizes} />
            <Readout label="Total work" value={total} sub="writes + copies" color={C.orange} />
            <Readout label="Average per append" value={count ? fmt(avg, 2) : "—"} color={C.blue} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4">
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Memory: {sim.cap} slots allocated</div>
        <div className="flex flex-wrap gap-[3px]">
          {Array.from({ length: sim.cap }, (_, k) => {
            const filled = k < sim.size;
            const copiedNow = lastCopied > 0 && k < lastCopied;
            const newest = k === sim.size - 1 && count > 0;
            return (
              <span
                key={`${st}-${sim.cap}-${k}`}
                className={`size-4 rounded-[4px] border transition-colors duration-300 ${lastCopied > 0 ? "pi-pop" : ""}`}
                style={{
                  background: newest ? C.blue : copiedNow ? C.orange : filled ? "#93c5fd" : "#ffffff",
                  borderColor: filled ? "transparent" : "#d4d4d8",
                }}
              />
            );
          })}
        </div>
        <Legend
          className="mt-2"
          items={[
            { label: "just written", color: C.blue, shape: "box" },
            { label: "copied during this resize", color: C.orange, shape: "box" },
            { label: "occupied", color: "#93c5fd", shape: "box" },
          ]}
        />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-[12px] font-medium text-zinc-600">Cost of each append</div>
          <Plot x={[0.5, MAX_APPENDS + 0.5]} y={[0, 66]} width={420} height={230} xLabel="append #" yLabel="cost" ariaLabel="Cost of each append, with spikes at resizes">
            {(s) => (
              <Bars
                s={s}
                gap={1}
                data={sim.costs.map((cst, k) => ({ x0: k + 0.5, x1: k + 1.5, y: cst, color: sim.copies[k] > 0 ? C.orange : C.blue }))}
              />
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-[12px] font-medium text-zinc-600">Average cost per append so far</div>
          <Plot x={[0.5, MAX_APPENDS + 0.5]} y={[0, 10]} width={420} height={230} xLabel="append #" yLabel="average" ariaLabel="Running average cost per append">
            {(s) => (
              <>
                <HLine s={s} y={3} color={C.ink} dash="5 4" />
                <Label s={s} x={2} y={3} dy={-6} color={C.text} size={11}>
                  3: the doubling bound
                </Label>
                {running.length > 1 && <Polyline s={s} points={running} color={C.blue} width={2.5} />}
                {running.length > 0 && <Dot s={s} x={running[running.length - 1][0]} y={Math.min(9.9, running[running.length - 1][1])} r={4.5} color={C.blue} />}
              </>
            )}
          </Plot>
        </div>
      </div>
    </Figure>
  );
}
