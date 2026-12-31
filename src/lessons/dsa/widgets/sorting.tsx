"use client";

import { useMemo, useState } from "react";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { Label, Legend, Plot, Polyline } from "@/components/viz/plot";
import { C, SERIES } from "@/components/viz/colors";
import { mulberry32, newSeed, shuffle } from "@/lib/rng";
import { BarArray, CodeTrace, ROLE, SPEEDS, tint, type BarItem } from "./_shared-b";

// ------------------------------------------------------------------
// Instrumented sorting algorithms. Each records one frame per comparison or move.
// ------------------------------------------------------------------

type Item = { id: number; v: number };
type Role = "cmp" | "swap" | "pivot" | "key" | "min" | "write";
type Frame = {
  a: Item[];
  roles: [number, Role][];
  done: boolean[];
  line: number;
  msg: string;
  cmp: number;
  mv: number;
  op: boolean;
  range: [number, number] | null;
};

export type Algo = "bubble" | "insertion" | "selection" | "merge" | "quick" | "heap";
type Preset = "random" | "nearly" | "reversed" | "dups";

const ALGOS: Algo[] = ["bubble", "insertion", "selection", "merge", "quick", "heap"];
const NAMES: Record<Algo, string> = {
  bubble: "Bubble",
  insertion: "Insertion",
  selection: "Selection",
  merge: "Merge",
  quick: "Quick",
  heap: "Heap",
};
const ALGO_COLOR: Record<Algo, string> = {
  bubble: SERIES[0],
  insertion: SERIES[1],
  selection: SERIES[2],
  merge: SERIES[3],
  quick: SERIES[4],
  heap: SERIES[5],
};
const PRESETS: { value: Preset; label: string }[] = [
  { value: "random", label: "Random" },
  { value: "nearly", label: "Nearly sorted" },
  { value: "reversed", label: "Reversed" },
  { value: "dups", label: "Many duplicates" },
];

class Rec {
  a: Item[];
  done: boolean[];
  cmp = 0;
  mv = 0;
  frames: Frame[] = [];
  keep: boolean;
  range: [number, number] | null = null;
  private lastOps = 0;
  constructor(a: readonly Item[], keep: boolean) {
    this.a = a.slice();
    this.done = a.map(() => false);
    this.keep = keep;
  }
  snap(line: number, msg: () => string, roles: [number, Role][] = []) {
    if (!this.keep) return;
    const ops = this.cmp + this.mv;
    this.frames.push({ a: this.a.slice(), roles, done: this.done.slice(), line, msg: msg(), cmp: this.cmp, mv: this.mv, op: ops !== this.lastOps, range: this.range });
    this.lastOps = ops;
  }
  swap(i: number, j: number) {
    const t = this.a[i];
    this.a[i] = this.a[j];
    this.a[j] = t;
  }
}

const trimCode = (s: string) => s.replace(/^\n+|\s+$/g, "");
const lineOf = (code: string, needle: string) => trimCode(code).split("\n").findIndex((l) => l.includes(needle)) + 1;

const CODE: Record<Algo, string> = {
  bubble: `def bubble_sort(a):
    n = len(a)
    for i in range(n - 1):
        swapped = False
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break  # a pass with no swaps: sorted
    return a`,
  insertion: `def insertion_sort(a):
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]  # shift right
            j -= 1
        a[j + 1] = key
    return a`,
  selection: `def selection_sort(a):
    n = len(a)
    for i in range(n - 1):
        m = i  # index of the smallest so far
        for j in range(i + 1, n):
            if a[j] < a[m]:
                m = j
        if m != i:
            a[i], a[m] = a[m], a[i]
    return a`,
  merge: `def merge_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a)
    if hi - lo <= 1:
        return
    mid = (lo + hi) // 2
    merge_sort(a, lo, mid)
    merge_sort(a, mid, hi)
    merge(a, lo, mid, hi)

def merge(a, lo, mid, hi):
    left, right = a[lo:mid], a[mid:hi]
    i = j = 0
    for k in range(lo, hi):
        if j == len(right) or (i < len(left) and left[i] <= right[j]):
            a[k] = left[i]; i += 1  # ties take left: stable
        else:
            a[k] = right[j]; j += 1`,
  quick: `def quick_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo >= hi:
        return
    p = partition(a, lo, hi)
    quick_sort(a, lo, p - 1)
    quick_sort(a, p + 1, hi)

def partition(a, lo, hi):
    pivot = a[hi]  # Lomuto: last element
    i = lo         # a[lo:i] holds items < pivot
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]  # pivot to its final slot
    return i`,
  heap: `def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):  # build a max-heap
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]  # max to the back
        sift_down(a, 0, end)

def sift_down(a, i, n):
    while 2 * i + 1 < n:
        c = 2 * i + 1  # left child
        if c + 1 < n and a[c + 1] > a[c]:
            c += 1     # take the larger child
        if a[i] >= a[c]:
            return
        a[i], a[c] = a[c], a[i]
        i = c`,
};

const QUICK_RANDOM = CODE.quick.replace(
  "    pivot = a[hi]  # Lomuto: last element",
  "    r = random.randint(lo, hi)  # random pivot\n    a[r], a[hi] = a[hi], a[r]\n    pivot = a[hi]",
);

function bubble(r: Rec) {
  const a = r.a;
  const n = a.length;
  const L = (s: string) => lineOf(CODE.bubble, s);
  r.snap(L("n = len"), () => "Bubble sort walks left to right and swaps neighbours in the wrong order. Each pass carries the largest value left to the end.");
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - 1 - i; j++) {
      r.cmp++;
      const out = a[j].v > a[j + 1].v;
      r.snap(L("if a[j] > a[j + 1]"), () => `Pass ${i + 1}: compare ${a[j].v} and ${a[j + 1].v}${out ? ": wrong order." : ": fine."}`, [
        [j, "cmp"],
        [j + 1, "cmp"],
      ]);
      if (out) {
        r.mv++;
        r.swap(j, j + 1);
        swapped = true;
        r.snap(L("a[j], a[j + 1] ="), () => `Swap: ${a[j + 1].v} moves right.`, [
          [j, "swap"],
          [j + 1, "swap"],
        ]);
      }
    }
    r.done[n - 1 - i] = true;
    if (!swapped) {
      r.done.fill(true);
      r.snap(L("break"), () => `Pass ${i + 1} made no swaps, so the list is sorted: stop early. So sorted input costs only one pass, O(n).`);
      return;
    }
  }
  r.done.fill(true);
  r.snap(L("return a"), () => "Sorted.");
}

function insertion(r: Rec) {
  const a = r.a;
  const n = a.length;
  const L = (s: string) => lineOf(CODE.insertion, s);
  for (let i = 1; i < n; i++) {
    const key = a[i];
    let p = i;
    r.range = [0, i];
    r.snap(L("key = a[i]"), () => `Take the next card (the key) = ${key.v}. The shaded cards on its left are sorted. Slide the key left until it fits.`, [[i, "key"]]);
    while (p > 0) {
      r.cmp++;
      const bigger = a[p - 1].v > key.v;
      r.snap(L("while j >= 0"), () => `Is ${a[p - 1].v} > ${key.v}? ${bigger ? "Yes: shift it right." : "No: the key has found its place."}`, [
        [p - 1, "cmp"],
        [p, "key"],
      ]);
      if (!bigger) break;
      r.mv++;
      r.swap(p - 1, p);
      p--;
      r.snap(L("a[j + 1] = a[j]"), () => `Shift ${a[p + 1].v} one place right.`, [
        [p + 1, "swap"],
        [p, "key"],
      ]);
    }
    r.snap(L("a[j + 1] = key"), () => `Key ${key.v} drops into place ${p} (places start at 0). The sorted part grew by one.`, [[p, "key"]]);
  }
  r.range = null;
  r.done.fill(true);
  r.snap(L("return a"), () => "Sorted.");
}

function selection(r: Rec) {
  const a = r.a;
  const n = a.length;
  const L = (s: string) => lineOf(CODE.selection, s);
  for (let i = 0; i < n - 1; i++) {
    let m = i;
    r.snap(L("m = i"), () => `Pass ${i + 1}: find the smallest card not placed yet. Start with ${a[i].v}.`, [[i, "min"]]);
    for (let j = i + 1; j < n; j++) {
      r.cmp++;
      const smaller = a[j].v < a[m].v;
      r.snap(L("if a[j] < a[m]"), () => `Compare ${a[j].v} with the smallest so far, ${a[m].v}${smaller ? ": new smallest." : "."}`, [
        [j, "cmp"],
        [m, "min"],
      ]);
      if (smaller) m = j;
    }
    if (m !== i) {
      r.mv++;
      r.swap(i, m);
      r.done[i] = true;
      r.snap(L("a[i], a[m] ="), () => `One long swap puts ${a[i].v} at place ${i}. (Such jumps can pass equal keys, so selection sort is not stable.)`, [
        [i, "swap"],
        [m, "swap"],
      ]);
    } else {
      r.done[i] = true;
      r.snap(L("if m != i"), () => `The smallest card, ${a[i].v}, is already at place ${i}: no swap.`, [[i, "min"]]);
    }
  }
  r.done.fill(true);
  r.snap(L("return a"), () => "Sorted. At most n − 1 swaps, but always n(n−1)/2 comparisons.");
}

function mergeSort(r: Rec) {
  const a = r.a;
  const n = a.length;
  const L = (s: string) => lineOf(CODE.merge, s);
  const merge = (lo: number, mid: number, hi: number) => {
    const top = lo === 0 && hi === n;
    const nl = mid - lo;
    const nr = hi - mid;
    let i = 0;
    let j = 0;
    r.range = [lo, hi - 1];
    r.snap(L("left, right ="), () => `Merge the sorted piles at places [${lo}..${mid - 1}] and [${mid}..${hi - 1}]: take the smaller front card each time.`);
    for (let k = lo; k < hi; k++) {
      const li = k;
      const ri = k + (nl - i);
      if (i < nl && j < nr) {
        r.cmp++;
        const takeLeft = a[li].v <= a[ri].v;
        r.snap(L("if j == len(right)"), () => `Front cards: ${a[li].v} (left pile) and ${a[ri].v} (right pile). Take the ${takeLeft ? (a[li].v === a[ri].v ? "left one: ties go left, which keeps merge sort stable." : "left one.") : "right one."}`, [
          [li, "cmp"],
          [ri, "cmp"],
        ]);
        r.mv++;
        if (takeLeft) {
          i++;
          if (top) r.done[k] = true;
          r.snap(L("a[k] = left[i]"), () => `a[${k}] = ${a[k].v}`, [[k, "write"]]);
        } else {
          const [x] = a.splice(ri, 1);
          a.splice(k, 0, x);
          j++;
          if (top) r.done[k] = true;
          r.snap(L("a[k] = right[j]"), () => `a[${k}] = ${a[k].v}`, [[k, "write"]]);
        }
      } else {
        r.mv++;
        const fromLeft = i < nl;
        if (fromLeft) i++;
        else j++;
        if (top) r.done[k] = true;
        r.snap(L(fromLeft ? "a[k] = left[i]" : "a[k] = right[j]"), () => `The ${fromLeft ? "right" : "left"} pile is used up: copy ${a[k].v} into a[${k}].`, [[k, "write"]]);
      }
    }
  };
  const sort = (lo: number, hi: number) => {
    if (hi - lo <= 1) return;
    const mid = (lo + hi) >> 1;
    r.range = [lo, hi - 1];
    r.snap(L("mid = (lo + hi)"), () => `Split [${lo}..${hi - 1}] at ${mid}: sort each half the same way, then merge.`);
    sort(lo, mid);
    sort(mid, hi);
    merge(lo, mid, hi);
  };
  sort(0, n);
  r.range = null;
  r.done.fill(true);
  r.snap(L("merge(a, lo, mid, hi)"), () => "Sorted: about log₂ n levels of merging, each touching all n cards.");
}

function quick(r: Rec, randomPivot: boolean, seed: number) {
  const a = r.a;
  const n = a.length;
  const code = randomPivot ? QUICK_RANDOM : CODE.quick;
  const L = (s: string) => lineOf(code, s);
  const rng = mulberry32(seed * 7919 + 1);
  const qs = (lo: number, hi: number) => {
    if (lo > hi) return;
    if (lo === hi) {
      r.done[lo] = true;
      r.range = [lo, hi];
      r.snap(L("if lo >= hi"), () => `[${lo}..${hi}] has one card: already in place.`, [[lo, "pivot"]]);
      return;
    }
    r.range = [lo, hi];
    if (randomPivot) {
      const k = lo + Math.floor(rng() * (hi - lo + 1));
      if (k !== hi) {
        r.mv++;
        r.swap(k, hi);
        r.snap(L("a[r], a[hi] ="), () => `Random pivot (the card to compare with): swap ${a[hi].v} to the end of [${lo}..${hi}].`, [
          [k, "swap"],
          [hi, "pivot"],
        ]);
      }
    }
    const pivot = a[hi];
    r.snap(L("pivot = a[hi]"), () => `Partition [${lo}..${hi}] around pivot ${pivot.v}: smaller cards are gathered on the left, up to place i.`, [[hi, "pivot"]]);
    let i = lo;
    for (let j = lo; j < hi; j++) {
      r.cmp++;
      const less = a[j].v < pivot.v;
      r.snap(L("if a[j] < pivot"), () => `Is ${a[j].v} < ${pivot.v}? ${less ? "Yes: it joins the left group." : "No: leave it."}`, [
        [j, "cmp"],
        [hi, "pivot"],
      ]);
      if (less) {
        if (i !== j) {
          r.mv++;
          r.swap(i, j);
          r.snap(L("a[i], a[j] ="), () => `Swap ${a[i].v} into the left group at place ${i}.`, [
            [i, "swap"],
            [j, "swap"],
            [hi, "pivot"],
          ]);
        }
        i++;
      }
    }
    if (i !== hi) {
      r.mv++;
      r.swap(i, hi);
    }
    r.done[i] = true;
    const p = i;
    r.snap(L("a[i], a[hi] ="), () => `Pivot ${a[p].v} lands at place ${p}, its final place: smaller cards are left of it, the rest (≥ ${a[p].v}) are right.`, [[p, "pivot"]]);
    qs(lo, p - 1);
    qs(p + 1, hi);
  };
  qs(0, n - 1);
  r.range = null;
  r.done.fill(true);
  r.snap(L("return i"), () => "Sorted.");
}

function heapSort(r: Rec) {
  const a = r.a;
  const n = a.length;
  const L = (s: string) => lineOf(CODE.heap, s);
  const sift = (start: number, end: number) => {
    let i = start;
    while (2 * i + 1 < end) {
      let c = 2 * i + 1;
      if (c + 1 < end) {
        r.cmp++;
        const right = a[c + 1].v > a[c].v;
        const ci = c;
        r.snap(L("if c + 1 < n"), () => `Children of ${a[i].v}: ${a[ci].v} and ${a[ci + 1].v}. The larger is ${Math.max(a[ci].v, a[ci + 1].v)}.`, [
          [ci, "cmp"],
          [ci + 1, "cmp"],
          [i, "key"],
        ]);
        if (right) c++;
      }
      r.cmp++;
      const ok = a[i].v >= a[c].v;
      const cc = c;
      r.snap(L("if a[i] >= a[c]"), () => `Parent ${a[i].v} vs larger child ${a[cc].v}: ${ok ? "the parent is not smaller, stop." : "the child is bigger, swap down."}`, [
        [i, "cmp"],
        [cc, "cmp"],
      ]);
      if (ok) return;
      r.mv++;
      r.swap(i, c);
      r.snap(L("a[i], a[c] ="), () => `Swap: ${a[cc].v} sinks one level.`, [
        [i, "swap"],
        [cc, "swap"],
      ]);
      i = c;
    }
  };
  r.range = [0, n - 1];
  r.snap(L("for i in range(n // 2"), () => "Step 1: build a max-heap (no parent smaller than its children), from the bottom up. Place i has children at 2i+1 and 2i+2.");
  for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
  r.snap(L("for end in range"), () => `Max-heap built: the largest value, ${a[0].v}, sits at place 0.`, [[0, "pivot"]]);
  for (let end = n - 1; end > 0; end--) {
    r.mv++;
    r.swap(0, end);
    r.done[end] = true;
    r.range = [0, end - 1];
    const e = end;
    r.snap(L("a[0], a[end] ="), () => `Swap the max ${a[e].v} to place ${e}. The heap shrinks to [0..${e - 1}], and the new front card moves down.`, [
      [0, "swap"],
      [e, "swap"],
    ]);
    sift(0, end);
  }
  r.range = null;
  r.done.fill(true);
  r.snap(L("sift_down(a, 0, end)"), () => "Sorted, with no second list, in O(n log n) even in the worst case.");
}

function runSort(algo: Algo, input: readonly Item[], keep: boolean, opts: { randomPivot?: boolean; seed?: number } = {}) {
  const r = new Rec(input, keep);
  if (algo === "bubble") bubble(r);
  else if (algo === "insertion") insertion(r);
  else if (algo === "selection") selection(r);
  else if (algo === "merge") mergeSort(r);
  else if (algo === "quick") quick(r, !!opts.randomPivot, opts.seed ?? 1);
  else heapSort(r);
  return r;
}

function makeInput(preset: Preset, n: number, seed: number): Item[] {
  const rng = mulberry32(seed);
  let vals: number[];
  if (preset === "random") vals = shuffle(rng, Array.from({ length: n }, (_, i) => i + 1));
  else if (preset === "reversed") vals = Array.from({ length: n }, (_, i) => n - i);
  else if (preset === "nearly") {
    vals = Array.from({ length: n }, (_, i) => i + 1);
    const swaps = Math.max(1, Math.round(n / 8));
    for (let k = 0; k < swaps; k++) {
      const i = Math.floor(rng() * (n - 1));
      const j = Math.min(n - 1, i + 1 + Math.floor(rng() * 2));
      [vals[i], vals[j]] = [vals[j], vals[i]];
    }
  } else {
    const levels = [0.25, 0.5, 0.75, 1].map((f) => Math.max(1, Math.round(f * n)));
    vals = Array.from({ length: n }, () => levels[Math.floor(rng() * 4)]);
  }
  return vals.map((v, id) => ({ id, v }));
}

function barColor(f: Frame, i: number): string {
  const role = f.roles.find((x) => x[0] === i)?.[1];
  if (role === "cmp") return ROLE.compare;
  if (role === "swap") return ROLE.swap;
  if (role === "pivot" || role === "min") return ROLE.pivot;
  if (role === "key" || role === "write") return ROLE.active;
  return f.done[i] ? ROLE.done : ROLE.idle;
}

function barMarker(f: Frame, i: number): string | null {
  const role = f.roles.find((x) => x[0] === i)?.[1];
  if (role === "pivot") return "pivot";
  if (role === "min") return "min";
  if (role === "key") return "key";
  return null;
}

const ROLE_LEGEND = [
  { label: "Comparing", color: ROLE.compare, shape: "box" as const },
  { label: "Swapping / moving", color: ROLE.swap, shape: "box" as const },
  { label: "Key / written", color: ROLE.active, shape: "box" as const },
  { label: "Pivot / smallest so far", color: ROLE.pivot, shape: "box" as const },
  { label: "In final position", color: ROLE.done, shape: "box" as const },
];

// ------------------------------------------------------------------
// 1. Step-through visualizer with code.
// ------------------------------------------------------------------

export function SortingVisualizer() {
  const [algo, setAlgo] = useState<Algo>("insertion");
  const [preset, setPreset] = useState<Preset>("random");
  const [n, setN] = useState(12);
  const [seed, setSeed] = useState(7);
  const [randomPivot, setRandomPivot] = useState(false);
  const [speed, setSpeed] = useState(550);
  const input = useMemo(() => makeInput(preset, n, seed), [preset, n, seed]);
  const rec = useMemo(() => runSort(algo, input, true, { randomPivot, seed }), [algo, input, randomPivot, seed]);
  const frames = rec.frames;
  const st = useStepper(frames.length, { interval: speed });
  const f = frames[st.i];
  const code = algo === "quick" && randomPivot ? QUICK_RANDOM : CODE[algo];
  const items: BarItem[] = f.a;

  return (
    <Figure
      title="Watch each sort work, step by step"
      caption={
        <>
          Steps show comparisons and moves, and the matching Python line lights up. Try <strong>insertion</strong> on{" "}
          <strong>nearly sorted</strong> (little work). Then try <strong>quick</strong> on <strong>reversed</strong> with the last-element pivot: every
          split is very uneven. Then switch to the random pivot.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} label={`Step ${st.i + 1} of ${frames.length}`} />
          <Segmented
            label="Algorithm"
            size="sm"
            value={algo}
            onChange={(v) => {
              setAlgo(v);
              st.reset();
            }}
            options={ALGOS.map((a) => ({ value: a, label: NAMES[a] }))}
          />
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Segmented
              label="Input"
              size="sm"
              value={preset}
              onChange={(v) => {
                setPreset(v);
                st.reset();
              }}
              options={PRESETS}
            />
            <Segmented label="Speed" size="sm" value={speed} onChange={setSpeed} options={SPEEDS} />
            {algo === "quick" && (
              <Segmented
                label="Pivot"
                size="sm"
                value={randomPivot ? "random" : "last"}
                onChange={(v) => {
                  setRandomPivot(v === "random");
                  st.reset();
                }}
                options={[
                  { value: "last", label: "Last element" },
                  { value: "random", label: "Random" },
                ]}
              />
            )}
          </div>
          <ControlGrid cols={2}>
            <Slider
              label="List size n"
              value={n}
              min={6}
              max={24}
              step={1}
              onChange={(v) => {
                setN(v);
                st.reset();
              }}
            />
            <div className="flex items-end justify-end">
              <Button
                onClick={() => {
                  setSeed(newSeed());
                  st.reset();
                }}
              >
                New random data
              </Button>
            </div>
          </ControlGrid>
        </div>
      }
    >
      <Narration>{f.msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="min-w-0">
          <Readouts cols={3}>
            <Readout label="Comparisons" value={f.cmp} color={ROLE.compare} />
            <Readout label="Moves" value={f.mv} color={ROLE.swap} sub="swaps, shifts or writes" />
            <Readout label="Total ops" value={f.cmp + f.mv} />
          </Readouts>
          <BarArray className="mt-4" items={items} max={n} color={(i) => barColor(f, i)} height={210} range={f.range} marker={(i) => barMarker(f, i)} />
          <Legend className="mt-3" items={ROLE_LEGEND} />
        </div>
        <CodeTrace code={code} line={f.line} title={`${NAMES[algo]} sort`} />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Race: all six on the same data, one operation per tick.
// ------------------------------------------------------------------

type Run = { algo: Algo; frames: Frame[]; total: number; cmp: number; mv: number };

function MiniRace({ run, t, n, rank, guessed }: { run: Run; t: number; n: number; rank: number | null; guessed: boolean }) {
  const k = Math.max(0, Math.min(Math.floor(t), run.frames.length - 1));
  const f = run.frames[k];
  const finished = k >= run.frames.length - 1;
  return (
    <div className={`rounded-xl border bg-white p-2.5 transition-shadow ${guessed ? "border-indigo-300 ring-2 ring-indigo-200" : "border-zinc-200"}`}>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[12px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800">
          <span className="size-2.5 rounded-sm" style={{ background: ALGO_COLOR[run.algo] }} />
          {NAMES[run.algo]}
          {guessed && <span className="rounded bg-indigo-50 px-1 text-[10px] font-semibold text-indigo-600">your pick</span>}
        </span>
        {finished && rank !== null ? (
          <span className={`pi-pop rounded-full px-2 py-0.5 text-[10.5px] font-bold ${rank === 1 ? "bg-amber-100 text-amber-800" : "bg-zinc-100 text-zinc-600"}`}>
            {rank === 1 ? "🏆 1st" : `#${rank}`}
          </span>
        ) : (
          <span className="font-mono text-[11px] tabular-nums text-zinc-500">{f.cmp + f.mv} ops</span>
        )}
      </div>
      <BarArray items={f.a} max={n} color={(i) => (finished ? tint(ROLE.done, 0.2) : barColor(f, i))} height={84} showValues={false} showIndex={false} />
      <div className="mt-1.5 flex justify-between font-mono text-[10.5px] tabular-nums text-zinc-500">
        <span>cmp {f.cmp}</span>
        <span>moves {f.mv}</span>
      </div>
    </div>
  );
}

export function SortRace() {
  const [preset, setPreset] = useState<Preset>("random");
  const [n, setN] = useState(32);
  const [seed, setSeed] = useState(3);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(90);
  const [guess, setGuess] = useState<Algo | null>(null);

  const runs: Run[] = useMemo(() => {
    const input = makeInput(preset, n, seed);
    return ALGOS.map((algo) => {
      const r = runSort(algo, input, true);
      const ops = r.frames.filter((f) => f.op);
      return { algo, frames: [r.frames[0], ...ops], total: r.cmp + r.mv, cmp: r.cmp, mv: r.mv };
    });
  }, [preset, n, seed]);

  const maxT = Math.max(...runs.map((r) => r.frames.length - 1));
  const ranking = runs
    .map((r, i) => ({ algo: r.algo, total: r.total, i }))
    .sort((a, b) => a.total - b.total || a.i - b.i)
    .map((r) => r.algo);
  const rankOf = (a: Algo) => {
    const total = runs.find((r) => r.algo === a)!.total;
    return runs.filter((r) => r.total < total).length + 1;
  };
  const finished = t >= maxT;
  const winner = ranking[0];

  useAnimationFrame(running, (dt) => {
    const nt = Math.min(maxT, t + dt * speed);
    setT(nt);
    if (nt >= maxT) setRunning(false);
  });

  function restart() {
    setT(0);
    setRunning(false);
  }

  const status = finished
    ? `${NAMES[winner]} sort wins with ${runs.find((r) => r.algo === winner)!.total} operations; ${NAMES[ranking[5]]} sort is last with ${runs.find((r) => r.algo === ranking[5])!.total}.${
        guess ? (rankOf(guess) === 1 ? " Your prediction was right!" : ` You picked ${NAMES[guess]}: it finished #${rankOf(guess)}.`) : ""
      }`
    : t === 0
      ? "Predict the winner for this input (click a panel), then start the race. Every comparison or move costs one tick."
      : `Racing… ${Math.floor(t)} operations elapsed.`;

  return (
    <Figure
      title="Race: six sorts, the same cards"
      caption={
        <>
          All six get the same list. Each tick is one comparison or one move, so the race counts work, not seconds. Change the input and the order
          of finishing changes. Insertion and bubble are fast on nearly sorted data. Quick sort (last-element pivot) is slow on reversed data. Merge
          and heap change much less.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Segmented
              label="Input"
              size="sm"
              value={preset}
              onChange={(v) => {
                setPreset(v);
                restart();
              }}
              options={PRESETS}
            />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setSeed(newSeed());
                restart();
              }}
            >
              New data
            </Button>
            <Button variant="ghost" onClick={restart} disabled={t === 0}>
              Reset
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (finished) setT(0);
                setRunning(!running);
              }}
            >
              {running ? "Pause" : finished ? "Race again" : t > 0 ? "Resume" : "Start race"}
            </Button>
          </div>
          <ControlGrid cols={2}>
            <Slider
              label="List size n"
              value={n}
              min={12}
              max={60}
              step={4}
              onChange={(v) => {
                setN(v);
                restart();
              }}
            />
            <Slider label="Speed (operations per second)" value={speed} min={20} max={600} step={10} onChange={setSpeed} />
          </ControlGrid>
        </div>
      }
    >
      <Narration>{status}</Narration>
      <div className="mt-3 grid grid-cols-2 gap-2.5 md:grid-cols-3">
        {runs.map((r) => (
          <button
            key={r.algo}
            type="button"
            className="text-left"
            onClick={() => {
              if (t === 0) setGuess(r.algo);
            }}
            aria-label={`Predict ${NAMES[r.algo]} sort wins`}
          >
            <MiniRace run={r} t={t} n={n} rank={rankOf(r.algo)} guessed={guess === r.algo} />
          </button>
        ))}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Operation counts vs n.
// ------------------------------------------------------------------

const NS = Array.from({ length: 16 }, (_, i) => 8 * (i + 1));

export function OpsGrowth() {
  const [preset, setPreset] = useState<Preset>("random");
  const [metric, setMetric] = useState<"cmp" | "ops">("cmp");
  const [hidden, setHidden] = useState<Algo[]>([]);

  const series = useMemo(
    () =>
      ALGOS.map((algo) => ({
        algo,
        pts: NS.map((n) => {
          const seeds = preset === "reversed" ? [1] : [11, 12, 13];
          let tot = 0;
          for (const s of seeds) {
            const r = runSort(algo, makeInput(preset, n, s), false);
            tot += metric === "cmp" ? r.cmp : r.cmp + r.mv;
          }
          return [n, tot / seeds.length] as [number, number];
        }),
      })),
    [preset, metric],
  );
  const visible = series.filter((s) => !hidden.includes(s.algo));
  const ymax = Math.max(200, ...visible.flatMap((s) => s.pts.map((p) => p[1]))) * 1.08;
  const nmax = NS[NS.length - 1];
  const at = (a: Algo) => series.find((s) => s.algo === a)!.pts[NS.length - 1][1];

  return (
    <Figure
      title="How the work grows as the list gets longer"
      caption={
        <>
          Counts from the same code (an average of 3 lists; 1 for reversed). Dashed lines: n²/2 and n·log₂ n. Switch sorts off to zoom in. On{" "}
          <strong>nearly sorted</strong> input, insertion and bubble stay low. On <strong>reversed</strong> input, quick sort with a last-element pivot
          follows the n²/2 line, like selection sort.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Segmented label="Input" size="sm" value={preset} onChange={setPreset} options={PRESETS} />
            <Segmented
              label="Count"
              size="sm"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "cmp", label: "Comparisons" },
                { value: "ops", label: "Comparisons + moves" },
              ]}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ALGOS.map((a) => {
              const off = hidden.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => setHidden(off ? hidden.filter((h) => h !== a) : [...hidden, a])}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    off ? "border-zinc-200 bg-white text-zinc-400" : "border-zinc-300 bg-white text-zinc-800 shadow-xs"
                  }`}
                >
                  <span className="size-2.5 rounded-sm" style={{ background: off ? "#d4d4d8" : ALGO_COLOR[a] }} />
                  {NAMES[a]}
                  <span className="font-mono font-normal tabular-nums text-zinc-500">{Math.round(at(a))}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-zinc-500">The numbers on the buttons are the counts at n = {nmax}.</p>
        </div>
      }
    >
      <Plot x={[0, nmax + 4]} y={[0, ymax]} height={330} xLabel="list size n" yLabel={metric === "cmp" ? "comparisons" : "operations"} ariaLabel="Number of steps against list size for six sorts">
        {(s) => (
          <>
            <Polyline s={s} points={NS.map((n) => [n, (n * n) / 2] as [number, number])} color={C.faint} dash="5 5" width={1.5} />
            <Polyline s={s} points={NS.map((n) => [n, n * Math.log2(n)] as [number, number])} color={C.faint} dash="2 4" width={1.5} />
            {visible.map((sr, k) => (
              <Polyline key={sr.algo} s={s} points={sr.pts} color={ALGO_COLOR[sr.algo]} width={2.5} dash={k % 2 === 1 ? "7 3" : undefined} />
            ))}
            {visible.map((sr) => (
              <circle key={`e${sr.algo}`} cx={s.x(sr.pts[sr.pts.length - 1][0])} cy={s.y(sr.pts[sr.pts.length - 1][1])} r={3.5} fill={ALGO_COLOR[sr.algo]} />
            ))}
            {(nmax * nmax) / 2 < ymax && (
              <Label s={s} x={nmax} y={(nmax * nmax) / 2} dx={-4} dy={-6} anchor="end" color={C.muted} size={11}>
                n²/2
              </Label>
            )}
            <Label s={s} x={nmax} y={nmax * Math.log2(nmax)} dx={-4} dy={-6} anchor="end" color={C.muted} size={11}>
              n log₂ n
            </Label>
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={visible.map((sr, k) => ({ label: `${NAMES[sr.algo]} sort`, color: ALGO_COLOR[sr.algo], dash: k % 2 === 1 }))}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Stability: sort a name-sorted roster by team.
// ------------------------------------------------------------------

const NAMES_ROSTER = ["Ava", "Ben", "Cal", "Dee", "Eli", "Fay", "Gus", "Hal"];
const TEAMS = ["A", "B", "C"] as const;
const TEAM_COLOR = [C.blue, C.orange, C.aqua];
const DEFAULT_TEAMS = [1, 0, 2, 0, 1, 0, 2, 1];

function rosterTeams(seed: number): number[] {
  if (seed === 0) return DEFAULT_TEAMS;
  const rng = mulberry32(seed);
  return NAMES_ROSTER.map(() => Math.floor(rng() * 3));
}

function Roster({ algo, teams, sorted }: { algo: Algo; teams: number[]; sorted: boolean }) {
  const items = teams.map((t, id) => ({ id, v: t + 1 }));
  const out = runSort(algo, items, false).a;
  const posOf = new Map(out.map((it, k) => [it.id, k]));
  // Within each team the ids must stay increasing (names started alphabetical).
  const broken = new Set<number>();
  for (let k = 0; k < out.length; k++)
    for (let m = k + 1; m < out.length; m++) if (out[k].v === out[m].v && out[k].id > out[m].id) broken.add(out[k].id).add(out[m].id);
  const stable = broken.size === 0;
  const rank = teams.map((t, id) => teams.slice(0, id).filter((x) => x === t).length + 1);
  const rowH = 34;
  return (
    <div className="min-w-0">
      <div className="relative" style={{ height: rowH * NAMES_ROSTER.length }}>
        {NAMES_ROSTER.map((name, id) => {
          const k = sorted ? posOf.get(id)! : id;
          const bad = sorted && broken.has(id);
          const col = TEAM_COLOR[teams[id]];
          return (
            <div
              key={id}
              className="absolute inset-x-0 flex items-center gap-2 rounded-lg border bg-white px-2.5 transition-[top] duration-700 ease-in-out"
              style={{ top: k * rowH, height: rowH - 5, borderColor: bad ? C.red : "#e4e4e7", boxShadow: bad ? `0 0 0 1px ${C.red}` : undefined }}
            >
              <span className="w-9 font-medium text-zinc-800">{name}</span>
              <span className="rounded px-1.5 py-px font-mono text-[11.5px] font-bold" style={{ background: tint(col, 0.75), color: C.ink, boxShadow: `inset 0 0 0 1px ${col}` }}>
                {TEAMS[teams[id]]}
                <sub className="ml-px font-medium">{rank[id]}</sub>
              </span>
              <span className="flex-1" />
              {bad && <span className="text-[11px] font-semibold text-red-600">order broken</span>}
            </div>
          );
        })}
      </div>
      {sorted && (
        <div className={`pi-pop mt-1 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold ${stable ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {stable ? "Each team is still in A to Z order ✓" : "Equal keys changed order ✗"}
        </div>
      )}
    </div>
  );
}

const STABLE_OPTS = ALGOS.map((a) => ({ value: a, label: NAMES[a] }));

export function StabilityDemo() {
  const [left, setLeft] = useState<Algo>("merge");
  const [right, setRight] = useState<Algo>("selection");
  const [seed, setSeed] = useState(0);
  const [sorted, setSorted] = useState(false);
  const teams = useMemo(() => rosterTeams(seed), [seed]);

  return (
    <Figure
      title="Stability: does a tie keep its order?"
      caption={
        <>
          The list starts <strong>sorted by name</strong>. Sort it <strong>by team</strong> with a stable sort, and each team stays in A to Z order
          (the small numbers stay 1, 2, 3). Unstable sorts may mix up ties: selection sort&apos;s long swaps jump over equal keys. Unstable means “no
          promise”, so some inputs get lucky. Press New teams to find a failure.
        </>
      }
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              setSeed(newSeed());
              setSorted(false);
            }}
          >
            New teams
          </Button>
          <div className="flex-1" />
          <Button variant="primary" onClick={() => setSorted(!sorted)}>
            {sorted ? "Back to name order" : "Sort by team"}
          </Button>
        </div>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {[
          { algo: left, set: setLeft },
          { algo: right, set: setRight },
        ].map((side, k) => (
          <div key={k} className="min-w-0 space-y-3">
            <Segmented
              size="sm"
              value={side.algo}
              onChange={(v) => {
                side.set(v);
                setSorted(false);
              }}
              options={STABLE_OPTS}
            />
            <Roster algo={side.algo} teams={teams} sorted={sorted} />
          </div>
        ))}
      </div>
    </Figure>
  );
}
