"use client";

import { useMemo, useState } from "react";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Legend, Plot, Polyline, Label } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed, shuffle } from "@/lib/rng";
import { ArrayCells, ChipList, CodeTrace, ROLE, TreeSvg, layoutComplete, lineOf, tint, type CellLook, type NodeLook } from "./_shared-b";

// ------------------------------------------------------------------
// Heap frames over items with stable ids, so swapped nodes glide in the tree.
// ------------------------------------------------------------------

type HItem = { id: number; v: number };
type HRole = "cmp" | "swap" | "new" | "out" | "done" | "focus";
type HFrame = { a: HItem[]; roles: Record<number, HRole>; line: number[]; msg: string; popped: number | null; cmp: number; swaps: number };

const HEAP_CODE = `def push(h, x):
    h.append(x)                      # new leaf keeps the tree complete
    i = len(h) - 1
    while i > 0 and h[(i - 1) // 2] > h[i]:
        p = (i - 1) // 2
        h[i], h[p] = h[p], h[i]      # sift up
        i = p

def pop(h):
    h[0], h[-1] = h[-1], h[0]        # move the min to the end
    top = h.pop()
    i, n = 0, len(h)
    while 2 * i + 1 < n:
        c = 2 * i + 1
        if c + 1 < n and h[c + 1] < h[c]:
            c += 1                   # the smaller child
        if h[i] <= h[c]:
            break
        h[i], h[c] = h[c], h[i]      # sift down
        i = c
    return top`;

const HL = {
  append: lineOf(HEAP_CODE, "h.append(x)"),
  upWhile: lineOf(HEAP_CODE, "while i > 0"),
  upSwap: lineOf(HEAP_CODE, "# sift up"),
  popSwap: lineOf(HEAP_CODE, "move the min"),
  popPop: lineOf(HEAP_CODE, "top = h.pop()"),
  downWhile: lineOf(HEAP_CODE, "while 2 * i + 1"),
  downPick: lineOf(HEAP_CODE, "if c + 1 < n"),
  downCmp: lineOf(HEAP_CODE, "if h[i] <= h[c]"),
  downSwap: lineOf(HEAP_CODE, "# sift down"),
  ret: lineOf(HEAP_CODE, "return top"),
};

function swapA(a: HItem[], i: number, j: number) {
  const t = a[i];
  a[i] = a[j];
  a[j] = t;
}

function pushFrames(h: readonly HItem[], item: HItem, popped: number | null = null, counts = { cmp: 0, swaps: 0 }): HFrame[] {
  const a = [...h, item];
  const frames: HFrame[] = [];
  const snap = (roles: Record<number, HRole>, line: number[], msg: string) => frames.push({ a: a.slice(), roles, line, msg, popped, cmp: counts.cmp, swaps: counts.swaps });
  let i = a.length - 1;
  snap({ [i]: "new" }, [HL.append], `Append ${item.v} as the next leaf, index ${i}. The shape stays complete, but heap order may now be broken.`);
  while (i > 0) {
    const p = (i - 1) >> 1;
    counts.cmp++;
    const up = a[p].v > a[i].v;
    snap({ [i]: "cmp", [p]: "cmp" }, [HL.upWhile], `Parent of index ${i} is index (${i}−1)//2 = ${p}, holding ${a[p].v}. Is ${a[p].v} > ${a[i].v}? ${up ? "Yes: swap up." : "No: heap order holds."}`);
    if (!up) break;
    counts.swaps++;
    swapA(a, i, p);
    snap({ [p]: "swap", [i]: "swap" }, [HL.upSwap], `Swap: ${a[p].v} rises to index ${p}.`);
    i = p;
  }
  snap({ [i]: "done" }, [HL.upWhile], `${item.v} settles at index ${i}${i === 0 ? " (the new minimum)" : ""}. At most one swap per level: O(log n).`);
  return frames;
}

function popFrames(h: readonly HItem[], counts = { cmp: 0, swaps: 0 }): HFrame[] {
  const a = h.slice();
  const frames: HFrame[] = [];
  let popped: number | null = null;
  const snap = (roles: Record<number, HRole>, line: number[], msg: string) => frames.push({ a: a.slice(), roles, line, msg, popped, cmp: counts.cmp, swaps: counts.swaps });
  const top = a[0];
  const last = a.length - 1;
  snap({ 0: "out" }, [HL.popSwap], `The minimum, ${top.v}, is always at index 0. Removing the root directly would leave a hole, so…`);
  if (last > 0) {
    swapA(a, 0, last);
    snap({ 0: "swap", [last]: "out" }, [HL.popSwap], `…swap it with the last leaf (${a[0].v}), then pop it off the end in O(1).`);
  }
  a.pop();
  popped = top.v;
  if (a.length === 0) {
    snap({}, [HL.popPop, HL.ret], `Returned ${top.v}. The heap is now empty.`);
    return frames;
  }
  snap({ 0: "focus" }, [HL.popPop], `Returned ${top.v}. Now ${a[0].v} sits at the root and is probably too big: sift it down.`);
  let i = 0;
  const n = a.length;
  while (2 * i + 1 < n) {
    let c = 2 * i + 1;
    if (c + 1 < n) {
      counts.cmp++;
      const ci = c;
      snap({ [ci]: "cmp", [ci + 1]: "cmp", [i]: "focus" }, [HL.downPick], `Children of ${a[i].v}: ${a[ci].v} (index ${ci}) and ${a[ci + 1].v} (index ${ci + 1}). Pick the smaller, ${Math.min(a[ci].v, a[ci + 1].v)}.`);
      if (a[c + 1].v < a[c].v) c++;
    }
    counts.cmp++;
    const stay = a[i].v <= a[c].v;
    snap({ [i]: "cmp", [c]: "cmp" }, [HL.downCmp], `Is ${a[i].v} ≤ ${a[c].v}? ${stay ? "Yes: heap order restored." : "No: swap down."}`);
    if (stay) break;
    counts.swaps++;
    swapA(a, i, c);
    snap({ [i]: "swap", [c]: "swap" }, [HL.downSwap], `Swap: ${a[c].v} sinks to index ${c}.`);
    i = c;
  }
  snap({ [i]: "done" }, [HL.ret], `Done: ${top.v} returned, the new minimum is ${a[0].v}. One path from root to leaf: O(log n).`);
  return frames;
}

function roleFill(role: HRole | undefined): NodeLook | undefined {
  if (role === "cmp") return { fill: ROLE.compare, stroke: ROLE.compare };
  if (role === "swap") return { fill: ROLE.swap, stroke: ROLE.swap };
  if (role === "new") return { fill: ROLE.active, stroke: ROLE.active, pop: true };
  if (role === "out") return { fill: C.violet, stroke: C.violet };
  if (role === "done") return { fill: ROLE.done, stroke: ROLE.done };
  if (role === "focus") return { fill: tint(ROLE.active, 0.6), stroke: ROLE.active };
  return undefined;
}

function heapLayout(a: readonly HItem[]) {
  const lay = layoutComplete(
    a.length,
    a.map((x) => x.v),
  );
  return {
    specs: lay.specs.map((s) => ({ ...s, id: a[s.id].id })),
    edges: lay.edges.map((e) => ({ ...e, from: a[e.from].id, to: a[e.to].id })),
    depth: lay.depth,
  };
}

const INIT_HEAP: HItem[] = [3, 8, 5, 12, 10, 7, 9].map((v, id) => ({ id, v }));

export function HeapPlayground() {
  const [frames, setFrames] = useState<HFrame[]>(() => [
    { a: INIT_HEAP, roles: {}, line: [], msg: "A min-heap: every parent ≤ its children, stored level by level in a plain array. Push a value or pop the minimum.", popped: null, cmp: 0, swaps: 0 },
  ]);
  const [nextId, setNextId] = useState(INIT_HEAP.length);
  const [text, setText] = useState("4");
  const [hover, setHover] = useState<number | null>(null);
  const st = useStepper(frames.length, { interval: 750 });
  const f = frames[st.i];
  const committed = frames[frames.length - 1].a;
  const value = Number.parseInt(text, 10);
  const valid = Number.isFinite(value) && value >= 0 && value <= 99;
  const lay = heapLayout(f.a);
  const slotOfId = new Map(f.a.map((x, i) => [x.id, i]));
  const n = f.a.length;

  function run(fr: HFrame[]) {
    setFrames(fr);
    st.reset();
    st.toggle();
  }

  const rel = (i: number): string | null => {
    if (hover === null || hover >= n) return null;
    if (i === hover) return "i";
    if (hover > 0 && i === (hover - 1) >> 1) return "parent";
    if (i === 2 * hover + 1) return "left";
    if (i === 2 * hover + 2) return "right";
    return null;
  };

  const slotLook = (i: number): NodeLook | undefined => {
    const r = rel(i);
    const base = roleFill(f.roles[i]);
    if (r) return { ...(base ?? {}), ring: r === "i" ? C.indigo : C.violet };
    return base;
  };

  return (
    <Figure
      title="One heap, two views"
      caption={
        <>
          The tree is only a picture: the data is the array. Node <code>i</code> has children <code>2i+1</code> and <code>2i+2</code> and parent{" "}
          <code>(i−1)//2</code>. Hover any node or cell to see its family light up in both views. Push sifts a new leaf <strong>up</strong>; pop moves
          the last leaf to the root and sifts it <strong>down</strong>.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-[13px] font-medium text-zinc-700">
              Value
              <input
                type="number"
                min={0}
                max={99}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-20 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <Button
              variant="primary"
              disabled={!valid || st.playing || committed.length >= 15}
              onClick={() => {
                run(pushFrames(committed, { id: nextId, v: value }));
                setNextId(nextId + 1);
              }}
            >
              Push
            </Button>
            <Button
              disabled={st.playing || committed.length >= 15}
              onClick={() => {
                const v = 1 + Math.floor(Math.random() * 99);
                setText(String(v));
                run(pushFrames(committed, { id: nextId, v }));
                setNextId(nextId + 1);
              }}
            >
              Push random
            </Button>
            <Button disabled={st.playing || committed.length === 0} onClick={() => run(popFrames(committed))}>
              Pop min
            </Button>
            <div className="flex-1" />
            <Button
              variant="ghost"
              disabled={st.playing}
              onClick={() => {
                setFrames([{ a: INIT_HEAP, roles: {}, line: [], msg: "Back to the starting heap.", popped: null, cmp: 0, swaps: 0 }]);
                st.reset();
              }}
            >
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Size n" value={n} />
            <Readout label="Height" value={n ? Math.floor(Math.log2(n)) : "—"} sub="⌊log₂ n⌋" />
            <Readout label="Comparisons" value={f.cmp} color={ROLE.compare} />
            <Readout label="Swaps" value={f.swaps} color={ROLE.swap} />
          </Readouts>
        </div>
      }
    >
      <Narration>{f.msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        <div className="min-w-0 space-y-3">
          <TreeSvg
            specs={lay.specs}
            edges={lay.edges}
            depth={lay.depth}
            minDepth={3}
            width={540}
            r={17}
            look={(id) => slotLook(slotOfId.get(id)!)}
            onNodeHover={(id) => setHover(id === null ? null : slotOfId.get(id)!)}
            badge={(id) => {
              const i = slotOfId.get(id)!;
              const r = rel(i);
              return { text: r && r !== "i" ? `${r} [${i}]` : `[${i}]`, pos: "below", color: r ? C.violet : C.faint };
            }}
            ariaLabel="Min-heap drawn as a tree"
          />
          <div className="flex flex-wrap items-end gap-4">
            <ArrayCells
              values={f.a.map((x) => x.v)}
              look={(i): CellLook | undefined => {
                const nl = slotLook(i);
                return nl ? { bg: nl.fill, ring: nl.ring, bold: !!nl.ring } : undefined;
              }}
              onHover={setHover}
              label="array"
            />
            {f.popped !== null && <ChipList title="Returned" items={[{ key: "p", label: f.popped, color: C.violet, strong: true }]} />}
          </div>
          {hover !== null && hover < n && (
            <p className="text-[13px] text-zinc-600">
              index <strong>{hover}</strong>: parent <code>({hover}−1)//2 = {hover > 0 ? (hover - 1) >> 1 : "none"}</code>, children{" "}
              <code>
                {2 * hover + 1}, {2 * hover + 2}
              </code>
              {2 * hover + 1 >= n ? " (both outside the array: a leaf)" : 2 * hover + 2 >= n ? " (only the left one exists)" : ""}
            </p>
          )}
        </div>
        <CodeTrace code={HEAP_CODE} line={f.line} title="Binary min-heap" />
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "Comparing", color: ROLE.compare, shape: "dot" },
          { label: "Swapping", color: ROLE.swap, shape: "dot" },
          { label: "New / moving item", color: ROLE.active, shape: "dot" },
          { label: "Minimum leaving", color: C.violet, shape: "dot" },
          { label: "Settled", color: ROLE.done, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Heapify bottom-up (O(n)) vs n pushes (O(n log n)).
// ------------------------------------------------------------------

type BuildFrame = HFrame & { inserted: number; range: [number, number] | null };

function heapifyFrames(input: readonly HItem[]): BuildFrame[] {
  const a = input.slice();
  const n = a.length;
  const frames: BuildFrame[] = [];
  const counts = { cmp: 0, swaps: 0 };
  const snap = (roles: Record<number, HRole>, msg: string, range: [number, number] | null = null) =>
    frames.push({ a: a.slice(), roles, line: [], msg, popped: null, cmp: counts.cmp, swaps: counts.swaps, inserted: n, range });
  snap({}, `Start from the raw array. Leaves (indices ${n >> 1}…${n - 1}) are already one-node heaps, so begin at the last internal node, index ${(n >> 1) - 1}.`);
  for (let s = (n >> 1) - 1; s >= 0; s--) {
    let i = s;
    snap({ [s]: "focus" }, `Sift down index ${s} (${a[s].v}). Its subtrees are already heaps.`);
    while (2 * i + 1 < n) {
      let c = 2 * i + 1;
      if (c + 1 < n) {
        counts.cmp++;
        if (a[c + 1].v < a[c].v) c++;
      }
      counts.cmp++;
      const cc = c;
      if (a[i].v <= a[c].v) {
        snap({ [i]: "cmp", [cc]: "cmp" }, `${a[i].v} ≤ smaller child ${a[cc].v}: stop.`);
        break;
      }
      counts.swaps++;
      swapA(a, i, c);
      snap({ [i]: "swap", [cc]: "swap" }, `${a[cc].v} > ${a[i].v}: swap down one level.`);
      i = c;
    }
  }
  snap({ 0: "done" }, `Heap built with ${counts.swaps} swaps and ${counts.cmp} comparisons. Most nodes are near the bottom and barely move.`);
  return frames;
}

function pushAllFrames(input: readonly HItem[]): BuildFrame[] {
  let h: HItem[] = [];
  const frames: BuildFrame[] = [];
  const counts = { cmp: 0, swaps: 0 };
  frames.push({ a: [], roles: {}, line: [], msg: "Start from an empty heap and push the inputs one at a time.", popped: null, cmp: 0, swaps: 0, inserted: 0, range: null });
  input.forEach((item, k) => {
    const fr = pushFrames(h, item, null, counts);
    // Keep only the frames where something happens to stay readable.
    for (const x of fr) frames.push({ ...x, inserted: k + 1, range: null });
    h = fr[fr.length - 1].a;
  });
  const last = frames[frames.length - 1];
  frames.push({ ...last, roles: { 0: "done" }, msg: `Heap built with ${counts.swaps} swaps and ${counts.cmp} comparisons: every late arrival may climb the full height.` });
  return frames;
}

function countBuild(vals: readonly number[], method: "heapify" | "push"): number {
  const a = vals.slice();
  const n = a.length;
  let swaps = 0;
  if (method === "heapify") {
    for (let s = (n >> 1) - 1; s >= 0; s--) {
      let i = s;
      while (2 * i + 1 < n) {
        let c = 2 * i + 1;
        if (c + 1 < n && a[c + 1] < a[c]) c++;
        if (a[i] <= a[c]) break;
        [a[i], a[c]] = [a[c], a[i]];
        swaps++;
        i = c;
      }
    }
  } else {
    const h: number[] = [];
    for (const v of vals) {
      h.push(v);
      let i = h.length - 1;
      while (i > 0 && h[(i - 1) >> 1] > h[i]) {
        const p = (i - 1) >> 1;
        [h[i], h[p]] = [h[p], h[i]];
        swaps++;
        i = p;
      }
    }
  }
  return swaps;
}

type BuildInput = "random" | "descending" | "ascending";
const BUILD_N = 15;

function buildInput(kind: BuildInput, seed: number): HItem[] {
  const base = Array.from({ length: BUILD_N }, (_, i) => (i + 1) * 3);
  const vals = kind === "ascending" ? base : kind === "descending" ? base.slice().reverse() : shuffle(mulberry32(seed), base);
  return vals.map((v, id) => ({ id, v }));
}

const GROWTH_NS = Array.from({ length: 32 }, (_, i) => 8 * (i + 1));

export function HeapifyVsPushes() {
  const [method, setMethod] = useState<"heapify" | "push">("heapify");
  const [kind, setKind] = useState<BuildInput>("descending");
  const [seed, setSeed] = useState(2);
  const input = useMemo(() => buildInput(kind, seed), [kind, seed]);
  const frames = useMemo(() => (method === "heapify" ? heapifyFrames(input) : pushAllFrames(input)), [method, input]);
  const st = useStepper(frames.length, { interval: method === "heapify" ? 700 : 450 });
  const f = frames[st.i];
  const lay = heapLayout(f.a);
  const slotOfId = new Map(f.a.map((x, i) => [x.id, i]));
  const vals = input.map((x) => x.v);
  const totalHeapify = countBuild(vals, "heapify");
  const totalPush = countBuild(vals, "push");
  const curve = useMemo(
    () =>
      (["heapify", "push"] as const).map((m) =>
        GROWTH_NS.map((nn) => [nn, countBuild(Array.from({ length: nn }, (_, i) => nn - i), m)] as [number, number]),
      ),
    [],
  );
  const nmax = GROWTH_NS[GROWTH_NS.length - 1];
  const ymax = Math.max(...curve[1].map((p) => p[1])) * 1.08;

  return (
    <Figure
      title="Building a heap: bottom-up beats one-by-one"
      caption={
        <>
          Both methods produce a valid heap. Pushing one at a time lets late items climb up to log₂ n levels each: <strong>O(n log n)</strong>.
          Bottom-up heapify (what <code>heapq.heapify</code> does) sifts each internal node <em>down</em>, and a node’s cost is bounded by its height. Half
          the nodes are leaves (cost 0), a quarter have height 1, and so on, so the total is <strong>O(n)</strong>. Descending input is the worst case
          for pushes into a min-heap.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} />
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Segmented
              label="Method"
              size="sm"
              value={method}
              onChange={(v) => {
                setMethod(v);
                st.reset();
              }}
              options={[
                { value: "heapify", label: "Bottom-up heapify" },
                { value: "push", label: "n pushes" },
              ]}
            />
            <Segmented
              label="Input"
              size="sm"
              value={kind}
              onChange={(v) => {
                setKind(v);
                st.reset();
              }}
              options={[
                { value: "descending", label: "Descending" },
                { value: "random", label: "Random" },
                { value: "ascending", label: "Ascending" },
              ]}
            />
            {kind === "random" && (
              <Button
                variant="ghost"
                onClick={() => {
                  setSeed(newSeed());
                  st.reset();
                }}
              >
                Shuffle
              </Button>
            )}
          </div>
          <Readouts cols={4}>
            <Readout label="Comparisons" value={f.cmp} color={ROLE.compare} />
            <Readout label="Swaps so far" value={f.swaps} color={ROLE.swap} />
            <Readout label="Heapify total" value={`${totalHeapify} swaps`} color={C.blue} />
            <Readout label="Pushes total" value={`${totalPush} swaps`} color={C.orange} />
          </Readouts>
        </div>
      }
    >
      <Narration>{f.msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]">
        <div className="min-w-0 space-y-3">
          <TreeSvg
            specs={lay.specs}
            edges={lay.edges}
            depth={lay.depth}
            minDepth={3}
            width={540}
            r={16}
            look={(id) => roleFill(f.roles[slotOfId.get(id)!])}
            ariaLabel="Heap being built"
          />
          <ArrayCells
            values={(method === "push" ? input : f.a).map((x) => x.v)}
            label={method === "push" ? "input" : "array"}
            look={(i) => {
              if (method === "push") return i < f.inserted ? { bg: "#f4f4f5", faded: true } : i === f.inserted ? { bg: tint(ROLE.active, 0.7) } : undefined;
              const nl = roleFill(f.roles[i]);
              return nl ? { bg: nl.fill } : undefined;
            }}
          />
        </div>
        <div className="min-w-0">
          <div className="mb-1 text-[12px] font-semibold text-zinc-700">Total swaps on descending input of size n</div>
          <Plot x={[0, nmax]} y={[0, ymax]} width={320} height={240} xLabel="n" ariaLabel="Swaps to build a heap versus n, for heapify and repeated pushes">
            {(s) => (
              <>
                <Polyline s={s} points={[[0, 0], [nmax, nmax]]} color={C.faint} dash="4 4" width={1.5} />
                <Polyline s={s} points={curve[1]} color={C.orange} width={2.5} dash="7 3" />
                <Polyline s={s} points={curve[0]} color={C.blue} width={2.5} />
                <Label s={s} x={nmax} y={nmax} dx={-4} dy={-6} anchor="end" color={C.muted} size={11}>
                  y = n
                </Label>
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "n pushes", color: C.orange, dash: true },
              { label: "heapify", color: C.blue },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Top-k largest from a stream with a size-k min-heap.
// ------------------------------------------------------------------

function hPush(h: number[], x: number) {
  h.push(x);
  let i = h.length - 1;
  while (i > 0 && h[(i - 1) >> 1] > h[i]) {
    const p = (i - 1) >> 1;
    [h[i], h[p]] = [h[p], h[i]];
    i = p;
  }
}
function hSiftDown(h: number[], start: number) {
  let i = start;
  const n = h.length;
  while (2 * i + 1 < n) {
    let c = 2 * i + 1;
    if (c + 1 < n && h[c + 1] < h[c]) c++;
    if (h[i] <= h[c]) break;
    [h[i], h[c]] = [h[c], h[i]];
    i = c;
  }
}
function hPop(h: number[]): number {
  const top = h[0];
  const last = h.pop()!;
  if (h.length) {
    h[0] = last;
    hSiftDown(h, 0);
  }
  return top;
}
function hReplace(h: number[], x: number): number {
  const top = h[0];
  h[0] = x;
  hSiftDown(h, 0);
  return top;
}

type TopFrame = { i: number; heap: number[]; action: "start" | "push" | "replace" | "skip"; x: number | null; out: number | null; dropped: number[]; msg: string };

function topKFrames(stream: readonly number[], k: number): TopFrame[] {
  const h: number[] = [];
  const dropped: number[] = [];
  const frames: TopFrame[] = [{ i: -1, heap: [], action: "start", x: null, out: null, dropped: [], msg: `Keep a min-heap of at most k = ${k} items: the best ${k} seen so far, with the weakest of them at the root.` }];
  stream.forEach((x, i) => {
    if (h.length < k) {
      hPush(h, x);
      frames.push({ i, heap: h.slice(), action: "push", x, out: null, dropped: dropped.slice(), msg: `${x} arrives. The heap has fewer than ${k} items, so push it.` });
    } else if (x > h[0]) {
      const out = hReplace(h, x);
      dropped.push(out);
      frames.push({ i, heap: h.slice(), action: "replace", x, out, dropped: dropped.slice(), msg: `${x} beats the weakest champion ${out}: heapreplace evicts ${out} and sifts ${x} into place. O(log k).` });
    } else {
      dropped.push(x);
      frames.push({ i, heap: h.slice(), action: "skip", x, out: null, dropped: dropped.slice(), msg: `${x} ≤ root ${h[0]}: it cannot be in the top ${k}. One comparison, O(1), discard.` });
    }
  });
  const sorted = h.slice().sort((p, q) => q - p);
  frames.push({ i: stream.length, heap: h.slice(), action: "start", x: null, out: null, dropped: dropped.slice(), msg: `Stream done. Top ${k}: ${sorted.join(", ")}. Total O(n log k) time and O(k) memory, however long the stream.` });
  return frames;
}

const STREAM_N = 24;

export function TopKStream() {
  const [k, setK] = useState(4);
  const [seed, setSeed] = useState(9);
  const stream = useMemo(() => {
    const rng = mulberry32(seed);
    return Array.from({ length: STREAM_N }, () => 1 + Math.floor(rng() * 99));
  }, [seed]);
  const frames = useMemo(() => topKFrames(stream, k), [stream, k]);
  const st = useStepper(frames.length, { interval: 800 });
  const f = frames[st.i];
  const seen = stream.slice(0, Math.max(0, Math.min(f.i + 1, STREAM_N)));
  const truth = seen
    .slice()
    .sort((a, b) => b - a)
    .slice(0, k);
  const mine = f.heap.slice().sort((a, b) => b - a);
  const agree = truth.join() === mine.join();
  const lay = layoutComplete(
    f.heap.length,
    f.heap.map((v) => v),
  );
  const changed = f.action === "push" || f.action === "replace" ? f.heap.indexOf(f.x!) : -1;

  return (
    <Figure
      title="Top-k of a stream with a size-k min-heap"
      caption={
        <>
          To keep the k <em>largest</em>, use a <em>min</em>-heap: its root is the smallest of your current champions, the exact bar a newcomer must
          clear. Most arrivals fail that single comparison and cost O(1). Change k and watch how rarely the heap actually changes.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} />
          <ControlGrid cols={2}>
            <Slider
              label="k"
              value={k}
              min={1}
              max={7}
              step={1}
              onChange={(v) => {
                setK(v);
                st.reset();
              }}
            />
            <div className="flex items-end justify-end">
              <Button
                variant="ghost"
                onClick={() => {
                  setSeed(newSeed());
                  st.reset();
                }}
              >
                New stream
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Seen" value={seen.length} />
            <Readout label="Heap = true top-k?" value={agree ? "yes ✓" : "no"} color={ROLE.done} />
            <Readout label="Evicted or skipped" value={f.dropped.length} />
          </Readouts>
        </div>
      }
    >
      <Narration>{f.msg}</Narration>
      <div className="mt-3 space-y-4">
        <ArrayCells
          values={stream}
          size="sm"
          label="stream"
          look={(i) =>
            i === f.i
              ? { bg: f.action === "skip" ? "#e4e4e7" : ROLE.active, ring: f.action === "skip" ? C.faint : ROLE.active, bold: true }
              : i < f.i
                ? { bg: "#f4f4f5", faded: true }
                : undefined
          }
        />
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
          <div className="min-w-0">
            <TreeSvg
              specs={lay.specs}
              edges={lay.edges}
              depth={lay.depth}
              minDepth={2}
              width={420}
              r={17}
              look={(id) => (id === 0 ? { fill: tint(C.violet, 0.55), stroke: C.violet, ring: changed === 0 ? ROLE.active : undefined } : id === changed ? { fill: tint(ROLE.active, 0.5), stroke: ROLE.active, pop: true } : { fill: tint(ROLE.done, 0.7), stroke: ROLE.done })}
              badge={(id) => (id === 0 ? { text: "root = bar to beat", pos: "above", color: C.violet } : undefined)}
              ariaLabel="Size-k min-heap"
            />
          </div>
          <div className="min-w-0 space-y-3">
            <ChipList title={`Current top ${k} (sorted)`} items={mine.map((v, j) => ({ key: `${v}-${j}`, label: v, color: ROLE.done }))} />
            <ChipList title="Evicted / skipped" items={f.dropped.map((v, j) => ({ key: j, label: v, color: C.faint }))} max={24} />
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. K-way merge of sorted lists.
// ------------------------------------------------------------------

type MFrame = { heap: [number, number][]; ptr: number[]; out: [number, number][]; msg: string; hot: number | null };
const LIST_COLORS = [C.blue, C.orange, C.aqua, C.magenta];

function kWayFrames(lists: readonly number[][]): MFrame[] {
  const k = lists.length;
  const heap: [number, number][] = [];
  const ptr = lists.map(() => 0);
  const out: [number, number][] = [];
  const less = (a: [number, number], b: [number, number]) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const push = (x: [number, number]) => {
    heap.push(x);
    let i = heap.length - 1;
    while (i > 0 && less(heap[i], heap[(i - 1) >> 1])) {
      const p = (i - 1) >> 1;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++;
        if (!less(heap[c], heap[i])) break;
        [heap[i], heap[c]] = [heap[c], heap[i]];
        i = c;
      }
    }
    return top;
  };
  const frames: MFrame[] = [];
  const snap = (msg: string, hot: number | null) => frames.push({ heap: heap.map((x) => [x[0], x[1]] as [number, number]), ptr: ptr.slice(), out: out.slice(), msg, hot });
  for (let j = 0; j < k; j++) if (lists[j].length) push([lists[j][0], j]);
  snap(`Seed the heap with the head of each of the ${k} lists. The global minimum must be one of these heads.`, null);
  while (heap.length) {
    const [v, j] = pop();
    out.push([v, j]);
    ptr[j]++;
    if (ptr[j] < lists[j].length) {
      push([lists[j][ptr[j]], j]);
      snap(`Pop ${v} (list ${j + 1}) to the output, then push list ${j + 1}'s next item, ${lists[j][ptr[j]]}.`, j);
    } else snap(`Pop ${v} (list ${j + 1}) to the output. List ${j + 1} is exhausted, so the heap shrinks.`, j);
  }
  snap(`Merged ${out.length} items. Each passed through a heap of size ≤ ${k}: O(N log k).`, null);
  return frames;
}

const DEFAULT_LISTS = [
  [1, 4, 9, 15],
  [2, 3, 11, 12],
  [5, 6, 7, 20],
];

export function KWayMerge() {
  const [seed, setSeed] = useState(0);
  const lists = useMemo(() => {
    if (seed === 0) return DEFAULT_LISTS;
    const rng = mulberry32(seed);
    return Array.from({ length: 3 + Math.floor(rng() * 2) }, () =>
      Array.from({ length: 2 + Math.floor(rng() * 4) }, () => 1 + Math.floor(rng() * 30)).sort((a, b) => a - b),
    );
  }, [seed]);
  const frames = useMemo(() => kWayFrames(lists), [lists]);
  const st = useStepper(frames.length, { interval: 900 });
  const f = frames[st.i];
  const lay = layoutComplete(
    f.heap.length,
    f.heap.map((x) => x[0]),
  );

  return (
    <Figure
      title="K-way merge with a heap of list heads"
      caption={
        <>
          The heap never holds more than one item per list, so each pop and push costs O(log k), not O(log N). This is the merge step of external
          sorting and of “merge k sorted linked lists”. Ties are broken by list index, which is why the heap stores (value, list) pairs.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} />
          <div className="flex justify-end">
            <Button
              variant="ghost"
              onClick={() => {
                setSeed(newSeed());
                st.reset();
              }}
            >
              New lists
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{f.msg}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]">
        <div className="min-w-0 space-y-2">
          {lists.map((l, j) => (
            <div key={j} className="flex items-center gap-2">
              <span className="w-12 text-[12px] font-semibold" style={{ color: LIST_COLORS[j] }}>
                list {j + 1}
              </span>
              <ArrayCells
                values={l}
                size="sm"
                indices={false}
                look={(i) =>
                  i < f.ptr[j]
                    ? { bg: "#f4f4f5", faded: true }
                    : i === f.ptr[j]
                      ? { bg: tint(LIST_COLORS[j], 0.6), ring: LIST_COLORS[j], bold: true }
                      : { bg: tint(LIST_COLORS[j], 0.88) }
                }
              />
            </div>
          ))}
          <div className="pt-2">
            <ArrayCells
              values={f.out.map((x) => x[0])}
              size="sm"
              label="output"
              look={(i) => ({ bg: tint(LIST_COLORS[f.out[i][1]], i === f.out.length - 1 && f.hot !== null ? 0.4 : 0.75), bold: i === f.out.length - 1 })}
            />
          </div>
        </div>
        <div className="min-w-0">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Min-heap of (value, list)</div>
          <TreeSvg
            specs={lay.specs}
            edges={lay.edges}
            depth={lay.depth}
            minDepth={2}
            width={260}
            r={16}
            padX={24}
            look={(id) => (id < f.heap.length ? { fill: tint(LIST_COLORS[f.heap[id][1]], 0.55), stroke: LIST_COLORS[f.heap[id][1]] } : undefined)}
            badge={(id) => (id === 0 ? { text: "next out", pos: "above", color: C.muted } : undefined)}
            ariaLabel="Heap of list heads"
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Running median with two heaps.
// ------------------------------------------------------------------

type MedState = { low: number[]; high: number[]; all: number[]; log: string[] };
// low is a max-heap stored negated (like Python's heapq trick); high is a min-heap.

function addValue(s: MedState, x: number): MedState {
  const low = s.low.slice();
  const high = s.high.slice();
  const log: string[] = [];
  hPush(low, -x);
  const moved = -hPop(low);
  hPush(high, moved);
  log.push(`push ${x} into low, then move low's max (${moved}) to high`);
  if (high.length > low.length) {
    const back = hPop(high);
    hPush(low, -back);
    log.push(`high is now bigger, so move its min (${back}) back to low`);
  }
  return { low, high, all: [...s.all, x], log };
}

function median(s: MedState): number | null {
  if (!s.low.length) return null;
  return s.low.length > s.high.length ? -s.low[0] : (-s.low[0] + s.high[0]) / 2;
}

const MEDIAN_CODE = `import heapq

class MedianFinder:
    def __init__(self):
        self.low = []    # max-heap via negation: smaller half
        self.high = []   # min-heap: larger half

    def add(self, x):
        heapq.heappush(self.low, -x)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2`;

const MED_START: MedState = [41, 12, 77, 30, 55].reduce<MedState>((s, x) => addValue(s, x), { low: [], high: [], all: [], log: [] });

export function RunningMedian() {
  const [state, setState] = useState<MedState>(MED_START);
  const [text, setText] = useState("63");
  const value = Number.parseInt(text, 10);
  const valid = Number.isFinite(value) && value >= 0 && value <= 99;
  const med = median(state);
  const sorted = state.all.slice().sort((a, b) => a - b);
  const lowVals = state.low.map((v) => -v);
  const lowLay = layoutComplete(lowVals.length, lowVals);
  const highLay = layoutComplete(state.high.length, state.high);
  const full = state.all.length >= 21;
  const last = state.all[state.all.length - 1];

  function add(x: number) {
    if (full) return;
    setState(addValue(state, x));
  }

  return (
    <Figure
      title="Median of a stream: two heaps facing each other"
      caption={
        <>
          The smaller half lives in a <strong>max-heap</strong> (blue), the larger half in a <strong>min-heap</strong> (orange). Their roots are the two
          middle values, so the median is one root or the average of both: O(1) to read, O(log n) to add. The invariant: every blue value ≤ every
          orange value, and blue has the same size as orange or one more.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-[13px] font-medium text-zinc-700">
              Value
              <input
                type="number"
                min={0}
                max={99}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && valid) add(value);
                }}
                className="w-20 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <Button variant="primary" disabled={!valid || full} onClick={() => add(value)}>
              Add
            </Button>
            <Button disabled={full} onClick={() => add(1 + Math.floor(Math.random() * 99))}>
              Add random
            </Button>
            <Button disabled={full} onClick={() => add(99)}>
              Add a huge value
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setState({ low: [], high: [], all: [], log: [] })}>
              Clear
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="Median" value={med === null ? "—" : med} color={C.violet} />
            <Readout label="Low size (max-heap)" value={state.low.length} color={C.blue} />
            <Readout label="High size (min-heap)" value={state.high.length} color={C.orange} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {state.all.length === 0
          ? "Empty. Add a few values."
          : `Added ${last}: ${state.log.join("; ")}. ${full ? "That's enough values for this demo." : ""}`}
      </Narration>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-zinc-200 p-2" style={{ borderTop: `3px solid ${C.blue}` }}>
          <div className="text-center text-[12px] font-semibold text-zinc-700">low: max-heap (smaller half)</div>
          <TreeSvg
            specs={lowLay.specs}
            edges={lowLay.edges}
            depth={lowLay.depth}
            minDepth={2}
            width={300}
            r={14}
            padX={18}
            look={(id) => (id === 0 ? { fill: C.blue, stroke: C.blue } : { fill: tint(C.blue, 0.8), stroke: C.blue })}
            ariaLabel="Max-heap of the smaller half"
          />
        </div>
        <div className="min-w-0 rounded-xl border border-zinc-200 p-2" style={{ borderTop: `3px solid ${C.orange}` }}>
          <div className="text-center text-[12px] font-semibold text-zinc-700">high: min-heap (larger half)</div>
          <TreeSvg
            specs={highLay.specs}
            edges={highLay.edges}
            depth={highLay.depth}
            minDepth={2}
            width={300}
            r={14}
            padX={18}
            look={(id) => (id === 0 ? { fill: C.orange, stroke: C.orange } : { fill: tint(C.orange, 0.8), stroke: C.orange })}
            ariaLabel="Min-heap of the larger half"
          />
        </div>
      </div>
      <div className="mt-3">
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">All values, sorted (for checking only)</div>
        <div className="flex flex-wrap gap-1">
          {sorted.map((v, i) => {
            const inLow = i < state.low.length;
            const mid = inLow ? i === state.low.length - 1 : i === state.low.length && state.low.length === state.high.length;
            return (
              <span
                key={`${v}-${i}`}
                className="pi-pop rounded-md px-1.5 py-0.5 font-mono text-[12px] font-semibold"
                style={{ background: tint(inLow ? C.blue : C.orange, mid ? 0.35 : 0.82), boxShadow: mid ? `inset 0 0 0 2px ${C.violet}` : undefined }}
              >
                {v}
              </span>
            );
          })}
        </div>
      </div>
      <div className="mt-4">
        <CodeTrace code={MEDIAN_CODE} line={state.all.length ? [9, 10, 11, 12] : []} title="Two-heap median (heapq has only min-heaps: negate for max)" />
      </div>
    </Figure>
  );
}
