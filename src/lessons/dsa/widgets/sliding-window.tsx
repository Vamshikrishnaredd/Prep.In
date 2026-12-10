"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Slider, Button } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Plot, FnPath, Polyline, Dot, Seg, Legend } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { ArrayStrip, CodeTrace, OpCounter, Presets, TextField, Vars, type Ptr, type Span } from "./_shared-a";

// ------------------------------------------------------------------
// 1. Fixed-size window: running sum
// ------------------------------------------------------------------

const FIXED_CODE = `
def max_window_sum(a, k):
    s = sum(a[:k])
    best = s
    for r in range(k, len(a)):
        s += a[r]
        s -= a[r - k]
        best = max(best, s)
    return best
`;

type FixedState = {
  line: number;
  lo: number;
  hi: number;
  sum: number;
  best: number;
  bestLo: number;
  add: number | null;
  drop: number | null;
  r: number | null;
  msg: string;
};

const FIXED_DATA = [2, 1, 5, 1, 3, 2, 9, 1, 4];

function fixedTrace(a: readonly number[], k: number): FixedState[] {
  const out: FixedState[] = [];
  let s = 0;
  for (let i = 0; i < k; i++) s += a[i];
  let best = s;
  let bestLo = 0;
  out.push({
    line: 2, lo: 0, hi: k - 1, sum: s, best: NaN, bestLo: -1, add: null, drop: null, r: null,
    msg: `Pay full price once: add the first k = ${k} numbers to get s = ${s}. This is the only time we loop over a whole window.`,
  });
  out.push({
    line: 3, lo: 0, hi: k - 1, sum: s, best, bestLo, add: null, drop: null, r: null,
    msg: `The first window is the best so far: best = ${best}.`,
  });
  for (let r = k; r < a.length; r++) {
    const lo = r - k;
    out.push({
      line: 4, lo, hi: r - 1, sum: s, best, bestLo, add: null, drop: null, r,
      msg: `r = ${r}. Window [${lo}..${r - 1}] has sum ${s}. Slide it one step right without recomputing.`,
    });
    s += a[r];
    out.push({
      line: 5, lo, hi: r, sum: s, best, bestLo, add: r, drop: null, r,
      msg: `Add the entering element a[${r}] = ${a[r]}: s = ${s}. The window briefly has k + 1 elements.`,
    });
    s -= a[r - k];
    out.push({
      line: 6, lo: lo + 1, hi: r, sum: s, best, bestLo, add: null, drop: lo, r,
      msg: `Drop the leaving element a[${lo}] = ${a[lo]}: s = ${s}. That is the sum of a[${lo + 1}..${r}], computed in 2 operations instead of ${k}.`,
    });
    const improved = s > best;
    if (improved) {
      best = s;
      bestLo = lo + 1;
    }
    out.push({
      line: 7, lo: lo + 1, hi: r, sum: s, best, bestLo, add: null, drop: null, r,
      msg: improved ? `${s} beats the old best, so best = ${best} (window starts at ${bestLo}).` : `${s} does not beat best = ${best}. Keep going.`,
    });
  }
  out.push({
    line: 8, lo: bestLo, hi: bestLo + k - 1, sum: best, best, bestLo, add: null, drop: null, r: null,
    msg: `Done: the best window of size ${k} starts at index ${bestLo} with sum ${best}. Each element entered once and left once.`,
  });
  return out;
}

export function FixedWindowFigure() {
  const [k, setK] = useState(3);
  const states = useMemo(() => fixedTrace(FIXED_DATA, k), [k]);
  const st = useStepper(states.length, { interval: 1100 });
  const s = states[st.i];

  const colors = FIXED_DATA.map((_, i) => (i === s.add ? C.green : i === s.drop ? C.red : null));
  const rings = FIXED_DATA.map((_, i) => (s.bestLo >= 0 && i >= s.bestLo && i < s.bestLo + k ? C.orange : null));
  const pointers: Ptr[] = [{ i: s.lo, label: "left", color: C.blue, side: "bottom" }];
  if (s.r !== null) pointers.push({ i: s.r, label: "r", color: C.violet, side: "top" });
  const spans: Span[] = [{ from: s.lo, to: s.hi, color: C.blue }];

  return (
    <Figure
      title="Fixed window of size k"
      caption="Step through. The orange rings mark the best window found so far."
      controls={
        <Segmented
          label="Window size k"
          value={String(k)}
          onChange={(v) => {
            setK(Number(v));
            st.set(0);
          }}
          options={[2, 3, 4, 5].map((v) => ({ value: String(v), label: String(v) }))}
        />
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <CodeTrace code={FIXED_CODE} active={s.line} title="max_window_sum" />
        <div className="space-y-3">
          <ArrayStrip
            values={FIXED_DATA}
            colors={colors}
            rings={rings}
            pointers={pointers}
            spans={spans}
            topLanes={1}
            bottomLanes={1}
            ariaLabel="Array with the current window outlined"
          />
          <Vars
            items={[
              { name: "s", value: s.sum, color: C.blue },
              { name: "best", value: Number.isNaN(s.best) ? "-" : s.best, color: C.orange },
            ]}
          />
        </div>
      </div>
      <Narration>{s.msg}</Narration>
      <StepControls stepper={st} />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Variable window: longest substring without repeating characters
// ------------------------------------------------------------------

const LONGEST_CODE = `
def longest_unique(s):
    last = {}
    l = best = 0
    for r, ch in enumerate(s):
        if ch in last and last[ch] >= l:
            l = last[ch] + 1
        last[ch] = r
        best = max(best, r - l + 1)
    return best
`;

type LongState = {
  line: number | number[];
  l: number;
  r: number;
  spanTo: number;
  last: [string, number][];
  best: number;
  bestL: number;
  conflict: number | null;
  msg: string;
};

function longestTrace(s: string): LongState[] {
  const out: LongState[] = [];
  const last = new Map<string, number>();
  let l = 0;
  let best = 0;
  let bestL = 0;
  const push = (line: number | number[], r: number, spanTo: number, conflict: number | null, msg: string) =>
    out.push({ line, l, r, spanTo, last: [...last.entries()], best, bestL, conflict, msg });
  push([2, 3], -1, -1, null, "Start with an empty last-seen map, l = 0 and best = 0. The window is empty.");
  for (let r = 0; r < s.length; r++) {
    const ch = s[r];
    const seen = last.get(ch);
    if (seen !== undefined && seen >= l) {
      push(5, r, r - 1, seen, `r = ${r}, ch = '${ch}'. Last seen at ${seen}, which is inside the window [${l}..${r - 1}]: a repeat! The window must shrink.`);
      l = seen + 1;
      push(6, r, r - 1, null, `Jump l to ${l}, just past the old '${ch}'. Everything left of l is now forgotten. No need to move l one step at a time.`);
    } else if (seen !== undefined) {
      push(5, r, r - 1, null, `r = ${r}, ch = '${ch}'. It was seen at ${seen}, but that is left of l = ${l}, so the entry is stale. Not a repeat of anything in the window.`);
    } else {
      push(5, r, r - 1, null, `r = ${r}, ch = '${ch}'. Never seen before, so the window can grow.`);
    }
    last.set(ch, r);
    push(7, r, r, null, `Record last['${ch}'] = ${r}. The window is now [${l}..${r}] with all-distinct characters.`);
    const len = r - l + 1;
    if (len > best) {
      best = len;
      bestL = l;
    }
    push(8, r, r, null, len === best && bestL === l ? `Length ${len} is a new best.` : `Length ${len} does not beat best = ${best}.`);
  }
  push(9, s.length - 1, s.length - 1, null, `Return ${best}. Each character was visited by r exactly once.`);
  return out;
}

const LONGEST_PRESETS = ["abcabcbb", "pwwkew", "abba", "tmmzuxt"];

export function LongestUniqueFigure() {
  const [text, setText] = useState("abcabcbb");
  const str = text.slice(0, 20);
  const states = useMemo(() => longestTrace(str), [str]);
  const st = useStepper(states.length, { interval: 1000 });
  const s = states[Math.min(st.i, states.length - 1)];

  const chars = str.split("");
  const bestSpan = s.best > 0 ? { from: s.bestL, to: s.bestL + s.best - 1 } : null;
  const rings = chars.map((_, i) => (bestSpan && i >= bestSpan.from && i <= bestSpan.to ? C.orange : null));
  const colors = chars.map((_, i) => (s.conflict === i ? C.red : null));
  const pointers: Ptr[] = [{ i: s.l, label: "l", color: C.blue, side: "bottom" }];
  if (s.r >= 0) pointers.push({ i: s.r, label: "r", color: C.violet, side: "top" });
  const spans: Span[] = s.spanTo >= s.l && s.r >= 0 ? [{ from: s.l, to: s.spanTo, color: C.blue }] : [];

  return (
    <Figure
      title="Variable window: longest substring without repeats"
      caption="Type your own string (up to 20 characters). The red cell is the earlier copy that caused a shrink."
      controls={
        <div className="space-y-2">
          <TextField
            label="String"
            value={text}
            maxLength={20}
            onChange={(v) => {
              setText(v);
              st.set(0);
            }}
            placeholder="abcabcbb"
          />
          <Presets items={LONGEST_PRESETS} onPick={(v) => { setText(v); st.set(0); }} />
        </div>
      }
    >
      {str.length === 0 ? (
        <p className="text-sm text-zinc-500">Type at least one character.</p>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
            <CodeTrace code={LONGEST_CODE} active={s.line} title="longest_unique" />
            <div className="space-y-3">
              <ArrayStrip
                values={chars}
                colors={colors}
                rings={rings}
                pointers={pointers}
                spans={spans}
                topLanes={1}
                bottomLanes={1}
                ariaLabel="String with the current window outlined"
              />
              <Vars
                items={[
                  { name: "l", value: s.l, color: C.blue },
                  { name: "r", value: s.r < 0 ? "-" : s.r, color: C.violet },
                  { name: "best", value: s.best, color: C.orange },
                ]}
              />
              <div>
                <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">last (char to last index)</div>
                <div className="flex min-h-7 flex-wrap gap-1.5">
                  {s.last.length === 0 && <span className="text-xs text-zinc-400">empty</span>}
                  {s.last.map(([ch, idx]) => {
                    const stale = idx < s.l;
                    return (
                      <span
                        key={ch}
                        className="rounded-md px-2 py-0.5 font-mono text-[12.5px] ring-1"
                        style={{
                          backgroundColor: stale ? "#f4f4f5" : "#eef2ff",
                          color: stale ? C.faint : C.ink,
                          boxShadow: undefined,
                        }}
                        title={stale ? "stale: left of l" : "inside the window"}
                      >
                        {ch}: {idx}
                      </span>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">Grey entries are stale (index &lt; l). That is why the code checks <code>last[ch] &gt;= l</code>.</p>
              </div>
            </div>
          </div>
          <Narration>{s.msg}</Narration>
          <StepControls stepper={st} />
        </>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Minimum window substring
// ------------------------------------------------------------------

const MINWIN_CODE = `
def min_window(s, t):
    need, have = Counter(t), Counter()
    formed, l = 0, 0
    best = (float("inf"), 0)
    for r, ch in enumerate(s):
        have[ch] += 1
        if ch in need and have[ch] == need[ch]:
            formed += 1
        while formed == len(need):
            if r - l + 1 < best[0]:
                best = (r - l + 1, l)
            have[s[l]] -= 1
            if s[l] in need and have[s[l]] < need[s[l]]:
                formed -= 1
            l += 1
    if best[0] == float("inf"):
        return ""
    return s[best[1]:best[1] + best[0]]
`;

type MinState = {
  line: number | number[];
  l: number;
  r: number;
  counts: [string, number, number][]; // char, have, need
  formed: number;
  nNeed: number;
  best: { len: number; l: number } | null;
  msg: string;
};

function minWindowTrace(s: string, t: string): MinState[] {
  const out: MinState[] = [];
  const need = new Map<string, number>();
  for (const c of t) need.set(c, (need.get(c) ?? 0) + 1);
  const have = new Map<string, number>();
  let formed = 0;
  let l = 0;
  let best: { len: number; l: number } | null = null;
  const push = (line: number | number[], r: number, msg: string) =>
    out.push({
      line, l, r,
      counts: [...need.entries()].map(([c, n]) => [c, have.get(c) ?? 0, n] as [string, number, number]),
      formed, nNeed: need.size, best: best ? { ...best } : null, msg,
    });
  push([2, 3, 4], -1, `need counts how many of each letter t requires (${[...need.entries()].map(([c, n]) => `${c}x${n}`).join(", ")}). formed counts how many distinct letters are fully satisfied.`);
  for (let r = 0; r < s.length; r++) {
    const ch = s[r];
    have.set(ch, (have.get(ch) ?? 0) + 1);
    push(6, r, `Expand: r = ${r} takes in '${ch}'. have['${ch}'] = ${have.get(ch)}.`);
    const nd = need.get(ch);
    if (nd !== undefined && have.get(ch) === nd) {
      formed++;
      push([7, 8], r, `have['${ch}'] just reached need['${ch}'] = ${nd}, so one more letter is satisfied: formed = ${formed} of ${need.size}.`);
    } else {
      push(7, r, nd === undefined ? `'${ch}' is not in t, so it changes nothing about formed.` : `have['${ch}'] = ${have.get(ch)} versus need ${nd}: ${have.get(ch)! < nd ? "still short" : "already satisfied, extra copy"}. formed stays ${formed}.`);
    }
    while (formed === need.size) {
      push(9, r, `formed = ${formed} = len(need): the window [${l}..${r}] contains everything. Now shrink from the left while it stays valid.`);
      const len = r - l + 1;
      if (best === null || len < best.len) {
        best = { len, l };
        push([10, 11], r, `Length ${len} is the shortest valid window so far: "${s.slice(l, r + 1)}".`);
      } else {
        push(10, r, `Length ${len} is not shorter than best (${best.len}).`);
      }
      const c = s[l];
      have.set(c, (have.get(c) ?? 0) - 1);
      push(12, r, `Drop s[${l}] = '${c}' from the window: have['${c}'] = ${have.get(c)}.`);
      const nc = need.get(c);
      if (nc !== undefined && have.get(c)! < nc) {
        formed--;
        push([13, 14], r, `have['${c}'] = ${have.get(c)} fell below need ${nc}: the window is no longer valid. formed = ${formed}.`);
      } else {
        push(13, r, nc === undefined ? `'${c}' is not needed, so dropping it keeps the window valid.` : `have['${c}'] = ${have.get(c)} still meets need ${nc}: the window stays valid.`);
      }
      l++;
      push(15, r, `l moves to ${l}.`);
    }
    if (r < s.length - 1 || formed < need.size) push(9, r, `formed = ${formed} < ${need.size}: the window is invalid, so go expand r.`);
  }
  push(best ? 18 : 17, s.length - 1, best ? `Answer: "${s.slice(best.l, best.l + best.len)}" (length ${best.len}).` : `No window ever contained all of t, so return "".`);
  return out;
}

const MIN_PRESETS: [string, string][] = [
  ["ADOBECODEBANC", "ABC"],
  ["AAABBC", "ABB"],
  ["XYZ", "XZ"],
  ["AB", "AAB"],
];

export function MinWindowFigure() {
  const [s, setS] = useState("ADOBECODEBANC");
  const [t, setT] = useState("ABC");
  const S = s.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 16);
  const T = t.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);
  const states = useMemo(() => (S && T ? minWindowTrace(S, T) : []), [S, T]);
  const st = useStepper(Math.max(1, states.length), { interval: 800 });
  const cur = states.length ? states[Math.min(st.i, states.length - 1)] : null;

  const chars = S.split("");
  const colors = chars.map((c) => (T.includes(c) ? "#fde68a" : null));
  const rings = chars.map((_, i) => (cur?.best && i >= cur.best.l && i < cur.best.l + cur.best.len ? C.orange : null));

  return (
    <Figure
      title="Minimum window substring"
      caption="Expand r until the window covers t, then shrink l for as long as it stays covered. Yellow cells are letters of t; orange rings mark the best window."
      controls={
        <div className="space-y-2">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <TextField label="s (letters)" value={s} maxLength={16} onChange={(v) => { setS(v); st.set(0); }} />
            <TextField label="t (needed)" value={t} maxLength={5} onChange={(v) => { setT(v); st.set(0); }} />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Presets items={MIN_PRESETS.map(([a, b]) => `${a} / ${b}`)} onPick={(v) => { const [a, b] = v.split(" / "); setS(a); setT(b); st.set(0); }} />
          </div>
        </div>
      }
    >
      {!cur ? (
        <p className="text-sm text-zinc-500">Enter both s and t (letters only).</p>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
            <CodeTrace code={MINWIN_CODE} active={cur.line} title="min_window" size="xs" />
            <div className="space-y-3">
              <ArrayStrip
                values={chars}
                colors={colors}
                rings={rings}
                pointers={[
                  { i: cur.l, label: "l", color: C.blue, side: "bottom" },
                  ...(cur.r >= 0 ? [{ i: cur.r, label: "r", color: C.violet, side: "top" } as Ptr] : []),
                ]}
                spans={cur.r >= cur.l ? [{ from: cur.l, to: cur.r, color: C.blue }] : []}
                topLanes={1}
                bottomLanes={1}
                cell={44}
                ariaLabel="String s with the current window outlined"
              />
              <div>
                <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">have / need for each letter of t</div>
                <div className="flex flex-wrap gap-1.5">
                  {cur.counts.map(([c, h, n]) => {
                    const ok = h >= n;
                    return (
                      <span
                        key={c}
                        className="rounded-md px-2 py-1 font-mono text-[12.5px] font-semibold"
                        style={{ backgroundColor: ok ? "#dcfce7" : "#fee2e2", color: ok ? "#166534" : "#991b1b" }}
                      >
                        {c}: {h}/{n}
                      </span>
                    );
                  })}
                </div>
              </div>
              <Vars
                items={[
                  { name: "formed", value: `${cur.formed} / ${cur.nNeed}`, color: C.green },
                  { name: "best", value: cur.best ? `"${S.slice(cur.best.l, cur.best.l + cur.best.len)}"` : "none", color: C.orange },
                ]}
              />
            </div>
          </div>
          <Narration>{cur.msg}</Narration>
          <StepControls stepper={st} />
        </>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Why it is O(n): each pointer only moves right
// ------------------------------------------------------------------

function bruteWindowOps(n: number, k: number): number {
  return (n - k + 1) * k;
}
function slideWindowOps(n: number, k: number): number {
  return k + 2 * (n - k);
}

function randomString(n: number, sigma: number, seed: number): string {
  const rng = mulberry32(seed);
  let out = "";
  for (let i = 0; i < n; i++) out += String.fromCharCode(97 + Math.floor(rng() * sigma));
  return out;
}

function windowWalk(s: string) {
  const last = new Map<string, number>();
  let l = 0;
  const points: [number, number][] = [];
  let brute = 0;
  for (let r = 0; r < s.length; r++) {
    const seen = last.get(s[r]);
    if (seen !== undefined && seen >= l) l = seen + 1;
    last.set(s[r], r);
    points.push([r, l]);
  }
  // Brute force: restart a scan at every start index until the first repeat.
  for (let i = 0; i < s.length; i++) {
    const seen = new Set<string>();
    for (let j = i; j < s.length; j++) {
      brute++;
      if (seen.has(s[j])) break;
      seen.add(s[j]);
    }
  }
  return { points, lTravel: l, brute };
}

export function PointerBudgetFigure() {
  const [n, setN] = useState(40);
  const [sigma, setSigma] = useState(5);
  const [seed, setSeed] = useState(1234);
  const k = Math.floor(n / 2);
  const str = useMemo(() => randomString(n, sigma, seed), [n, sigma, seed]);
  const walk = useMemo(() => windowWalk(str), [str]);
  const brute = bruteWindowOps(n, k);
  const slide = slideWindowOps(n, k);

  return (
    <Figure
      title="Counting the work: each pointer only moves right"
      caption="Left plot: fixed window with k = n / 2, additions and subtractions. Right plot: the left pointer l against r on a random string. l never decreases, so its total travel is at most n."
      controls={
        <div className="grid gap-3 sm:grid-cols-3">
          <Slider label="Length n" value={n} onChange={setN} min={8} max={60} step={1} />
          <Slider label="Alphabet size (right plot)" value={sigma} onChange={setSigma} min={2} max={12} step={1} />
          <div className="flex items-end">
            <Button variant="secondary" size="sm" onClick={() => setSeed(newSeed())}>
              New random string
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Plot x={[0, 60]} y={[0, 1000]} ariaLabel="Operation counts for brute force versus sliding window as n grows" xLabel="n" yLabel="operations" height={260} axes="frame" grid>
            {(s) => (
              <>
                <FnPath s={s} f={(x) => bruteWindowOps(x, Math.floor(x / 2))} from={2} to={60} color={C.red} />
                <FnPath s={s} f={(x) => slideWindowOps(x, Math.floor(x / 2))} from={2} to={60} color={C.blue} />
                <Dot s={s} x={n} y={brute} color={C.red} title={`brute force: ${brute}`} />
                <Dot s={s} x={n} y={slide} color={C.blue} title={`sliding window: ${slide}`} />
              </>
            )}
          </Plot>
          <Legend items={[{ label: "Recompute each window: k(n-k+1)", color: C.red }, { label: "Slide: k + 2(n-k)", color: C.blue }]} />
        </div>
        <div>
          <Plot x={[0, n]} y={[0, n]} ariaLabel="Left pointer position against right pointer position" xLabel="r" yLabel="l" height={260} axes="frame" grid>
            {(s) => (
              <>
                <Seg s={s} x1={0} y1={0} x2={n} y2={n} color={C.faint} />
                <Polyline s={s} points={walk.points.flatMap(([r, l], i) => (i === 0 ? [[r, l] as [number, number]] : [[r, walk.points[i - 1][1]] as [number, number], [r, l] as [number, number]]))} color={C.blue} />
              </>
            )}
          </Plot>
          <p className="mt-1 text-xs text-zinc-500">Grey diagonal is l = r (an empty window). The blue staircase never goes down or left.</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <OpCounter label="Fixed window, recompute every time" value={brute} color={C.red} max={Math.max(brute, 1)} sub={`k = ${k}, n = ${n}: about n^2 / 4`} />
        <OpCounter label="Fixed window, slide" value={slide} color={C.blue} max={Math.max(brute, 1)} sub="grows linearly in n" />
      </div>
      <Readouts cols={4}>
        <Readout label="r moves" value={String(n)} sub="exactly n" color={C.violet} />
        <Readout label="l travel" value={String(walk.lTravel)} sub={`at most n = ${n}`} color={C.blue} />
        <Readout label="pointer steps total" value={String(n + walk.lTravel)} sub={`bound 2n = ${2 * n}`} />
        <Readout label="restart-every-start scan" value={String(walk.brute)} sub="char checks, brute force" color={C.red} />
      </Readouts>
      <p className="mt-2 text-xs text-zinc-500">
        On a small alphabet the brute-force scan stops early at the first repeat, so it looks cheap. Its worst case is a string of all-distinct characters, where it checks about n^2 / 2 characters.
      </p>
    </Figure>
  );
}
