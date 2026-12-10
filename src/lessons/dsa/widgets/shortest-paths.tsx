"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { ChipList, GraphSvg, GridBoard, Key, tint, type GEdge, type GNode } from "./_shared-b";

const INF = Infinity;
const dstr = (d: number) => (Number.isFinite(d) ? String(d) : "∞");
const ekey = (u: number, v: number, directed: boolean) => (directed ? `${u}>${v}` : `${Math.min(u, v)}-${Math.max(u, v)}`);

type WEdge = { u: number; v: number; w: number; bend?: number };

function toGEdges(edges: readonly WEdge[], directed: boolean): GEdge[] {
  return edges.map((e) => ({ key: ekey(e.u, e.v, directed), u: e.u, v: e.v, w: e.w, directed, bend: e.bend }));
}

// ------------------------------------------------------------------
// Dijkstra trace (lazy-deletion heap, exactly like the heapq version)
// ------------------------------------------------------------------

type DStep = {
  kind: "init" | "pop" | "stale" | "relax" | "noop" | "blocked" | "reopen" | "done";
  text: string;
  dist: number[];
  prev: number[];
  settled: boolean[];
  pq: [number, number][];
  cur: number;
  to: number;
  edgeKey: string | null;
};

function dijkstra(names: readonly string[], edges: readonly WEdge[], directed: boolean, src: number, reopen: boolean): DStep[] {
  const n = names.length;
  const adj = Array.from({ length: n }, () => [] as { v: number; w: number }[]);
  for (const e of edges) {
    adj[e.u].push({ v: e.v, w: e.w });
    if (!directed) adj[e.v].push({ v: e.u, w: e.w });
  }
  const dist = new Array<number>(n).fill(INF);
  const prev = new Array<number>(n).fill(-1);
  const settled = new Array<boolean>(n).fill(false);
  const pq: [number, number][] = [[0, src]];
  dist[src] = 0;
  const out: DStep[] = [];
  const snap = (kind: DStep["kind"], text: string, cur = -1, to = -1, edgeKey: string | null = null) => {
    out.push({ kind, text, dist: dist.slice(), prev: prev.slice(), settled: settled.slice(), pq: pq.map((p) => [p[0], p[1]] as [number, number]), cur, to, edgeKey });
  };
  snap("init", `Start: dist[${names[src]}] = 0 and every other node is ∞. Push (0, ${names[src]}) onto the priority queue.`);
  let guard = 0;
  while (pq.length > 0 && guard++ < 400) {
    pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const [d, u] = pq.shift()!;
    if (d > dist[u] || settled[u]) {
      snap("stale", `Pop (${d}, ${names[u]}): stale entry, because dist[${names[u]}] is already ${dist[u]}. Skip it (this is lazy deletion).`);
      continue;
    }
    settled[u] = true;
    snap("pop", `Pop (${d}, ${names[u]}), the smallest key in the queue. Dijkstra locks in dist[${names[u]}] = ${d} and now relaxes every edge out of ${names[u]}.`, u);
    for (const { v, w } of adj[u]) {
      const nd = d + w;
      const key = ekey(u, v, directed);
      const label = `${names[u]}→${names[v]}`;
      if (settled[v]) {
        if (nd >= dist[v]) continue;
        if (reopen) {
          const old = dist[v];
          dist[v] = nd;
          prev[v] = u;
          settled[v] = false;
          pq.push([nd, v]);
          snap("reopen", `Relax ${label} (w=${w}): ${d} + ${w} = ${nd} < ${old}, the locked value. Re-open ${names[v]} and push (${nd}, ${names[v]}) again. Correct, but a node can now be processed many times.`, u, v, key);
        } else {
          snap("blocked", `Relax ${label} (w=${w}) would give ${nd}, better than dist[${names[v]}] = ${dist[v]}. But ${names[v]} is already settled, and plain Dijkstra never looks back, so the better path is missed.`, u, v, key);
        }
        continue;
      }
      if (nd < dist[v]) {
        const old = dist[v];
        dist[v] = nd;
        prev[v] = u;
        pq.push([nd, v]);
        snap("relax", `Relax ${label} (w=${w}): ${d} + ${w} = ${nd} < ${dstr(old)}. Update dist[${names[v]}] = ${nd}, parent = ${names[u]}, push (${nd}, ${names[v]}).`, u, v, key);
      } else {
        snap("noop", `Relax ${label} (w=${w}): ${d} + ${w} = ${nd} is not better than dist[${names[v]}] = ${dist[v]}. No change.`, u, v, key);
      }
    }
  }
  snap(
    "done",
    reopen
      ? "Queue empty. With re-opening, the final distances are right even with a negative edge."
      : "Queue empty. The blue edges are the shortest-path tree: following parents back from any node gives its cheapest route.",
  );
  return out;
}

function bellmanFordDist(n: number, edges: readonly WEdge[], src: number): number[] {
  const dist = new Array<number>(n).fill(INF);
  dist[src] = 0;
  for (let r = 0; r < n - 1; r++) {
    for (const e of edges) if (dist[e.u] + e.w < dist[e.v]) dist[e.v] = dist[e.u] + e.w;
  }
  return dist;
}

function DijkstraPanel({
  names,
  nodes,
  edges,
  directed,
  steps,
  truth,
  width,
  height,
}: {
  names: readonly string[];
  nodes: readonly GNode[];
  edges: readonly GEdge[];
  directed: boolean;
  steps: readonly DStep[];
  truth?: readonly number[];
  width: number;
  height: number;
}) {
  const st = useStepper(steps.length, { interval: 1100 });
  const s = steps[st.i];
  const tree = new Map<string, boolean>();
  s.prev.forEach((p, v) => {
    if (p >= 0) tree.set(ekey(p, v, directed), s.settled[v]);
  });
  const bad = s.kind === "blocked";

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-[1.35fr_1fr]">
        <div className="rounded-xl border border-zinc-200 bg-white p-2">
          <GraphSvg
            nodes={nodes}
            edges={edges}
            width={width}
            height={height}
            ariaLabel="Weighted graph with Dijkstra distances"
            look={(id) => {
              if (id === s.cur) return { fill: tint(C.orange, 0.5), stroke: C.orange, ring: C.orange };
              if (id === s.to) return { fill: tint(bad ? C.red : C.yellow, 0.55), stroke: bad ? C.red : C.yellow, ring: bad ? C.red : C.yellow };
              if (s.settled[id]) return { fill: tint(C.aqua, 0.45), stroke: C.aqua };
              if (Number.isFinite(s.dist[id])) return { fill: tint(C.yellow, 0.6), stroke: C.yellow };
              return undefined;
            }}
            badge={(id) => ({ text: `d=${dstr(s.dist[id])}`, color: s.settled[id] ? "#0f766e" : C.muted, pos: "below" })}
            edgeLook={(e) => {
              if (e.key === s.edgeKey) return { color: bad ? C.red : C.orange, width: 5, dash: bad ? "6 4" : undefined };
              const t = tree.get(e.key);
              if (t === undefined) return { color: "#d4d4d8", width: 2 };
              return t ? { color: C.blue, width: 4.5 } : { color: mix(C.blue, "#ffffff", 0.45), width: 3.5, dash: "5 4" };
            }}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <ChipList
            title="Priority queue (min-heap of (dist, node))"
            head="pop →"
            empty="empty"
            items={s.pq.map(([d, v], k) => ({
              key: `${k}-${d}-${v}`,
              label: `(${d}, ${names[v]})`,
              color: k === 0 ? C.orange : undefined,
              strong: k === 0,
              struck: d > s.dist[v] || s.settled[v],
            }))}
          />
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <table className="w-full text-xs tabular-nums">
              <thead className="bg-zinc-50 text-zinc-500">
                <tr>
                  <th className="px-2 py-1 text-left font-semibold">Node</th>
                  <th className="px-2 py-1 text-right font-semibold">dist</th>
                  <th className="px-2 py-1 text-center font-semibold">parent</th>
                  <th className="px-2 py-1 text-left font-semibold">status</th>
                  {truth && <th className="px-2 py-1 text-right font-semibold">true</th>}
                </tr>
              </thead>
              <tbody>
                {names.map((nm, v) => {
                  const hot = v === s.to || v === s.cur;
                  const wrong = truth && st.atEnd && s.dist[v] !== truth[v];
                  return (
                    <tr key={nm} style={{ backgroundColor: hot ? tint(v === s.cur ? C.orange : C.yellow, 0.85) : undefined }}>
                      <td className="px-2 py-1 font-bold">{nm}</td>
                      <td className="px-2 py-1 text-right font-semibold" style={{ color: wrong ? C.red : undefined }}>
                        {dstr(s.dist[v])}
                      </td>
                      <td className="px-2 py-1 text-center text-zinc-500">{s.prev[v] >= 0 ? names[s.prev[v]] : "–"}</td>
                      <td className="px-2 py-1 text-zinc-500">{s.settled[v] ? "settled" : Number.isFinite(s.dist[v]) ? "in queue" : "unseen"}</td>
                      {truth && (
                        <td className="px-2 py-1 text-right font-semibold" style={{ color: st.atEnd ? (wrong ? C.red : "#0f766e") : C.faint }}>
                          {st.atEnd ? dstr(truth[v]) : "?"}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <Narration>{s.text}</Narration>
      <StepControls stepper={st} />
    </div>
  );
}

// ------------------------------------------------------------------
// Figure 1: Dijkstra walkthrough with selectable source
// ------------------------------------------------------------------

const G1_NAMES = ["A", "B", "C", "D", "E", "F", "G"] as const;
const G1_NODES: GNode[] = [
  { id: 0, x: 50, y: 150, label: "A" },
  { id: 1, x: 165, y: 55, label: "B" },
  { id: 2, x: 165, y: 245, label: "C" },
  { id: 3, x: 305, y: 55, label: "D" },
  { id: 4, x: 305, y: 245, label: "E" },
  { id: 5, x: 430, y: 150, label: "F" },
  { id: 6, x: 520, y: 245, label: "G" },
];
const G1_EDGES: WEdge[] = [
  { u: 0, v: 1, w: 4 },
  { u: 0, v: 2, w: 2 },
  { u: 1, v: 2, w: 1 },
  { u: 1, v: 3, w: 5 },
  { u: 2, v: 4, w: 10 },
  { u: 3, v: 4, w: 2 },
  { u: 3, v: 5, w: 6 },
  { u: 4, v: 5, w: 3 },
  { u: 5, v: 6, w: 1 },
  { u: 4, v: 6, w: 5 },
];
const G1_GEDGES = toGEdges(G1_EDGES, false);

export function DijkstraWalkthrough() {
  const [src, setSrc] = useState(0);
  const steps = useMemo(() => dijkstra(G1_NAMES, G1_EDGES, false, src, false), [src]);
  return (
    <Figure
      title="Dijkstra, one relaxation at a time"
      caption={
        <>
          Step through and watch the queue. <Key color={C.aqua}>settled</Key> nodes are final, <Key color={C.yellow}>in queue</Key> nodes carry a tentative distance, and the
          orange edge is the one being relaxed. Try source A, then source G: the tree changes shape. Note how B first gets 4 and is improved to 3 once C is settled.
        </>
      }
      controls={<Segmented label="Source" options={G1_NAMES.map((n, i) => ({ value: i, label: n }))} value={src} onChange={setSrc} />}
    >
      <DijkstraPanel key={src} names={G1_NAMES} nodes={G1_NODES} edges={G1_GEDGES} directed={false} steps={steps} width={570} height={300} />
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 2: negative edge breaks Dijkstra
// ------------------------------------------------------------------

const G2_NAMES = ["S", "A", "B", "C"] as const;
const G2_NODES: GNode[] = [
  { id: 0, x: 60, y: 150, label: "S" },
  { id: 1, x: 230, y: 55, label: "A" },
  { id: 2, x: 230, y: 245, label: "B" },
  { id: 3, x: 400, y: 55, label: "C" },
];

export function NegativeEdgeBreaksDijkstra() {
  const [w, setW] = useState(-3);
  const [reopen, setReopen] = useState(false);
  const edges = useMemo<WEdge[]>(
    () => [
      { u: 0, v: 1, w: 3 },
      { u: 0, v: 2, w: 4 },
      { u: 2, v: 1, w },
      { u: 1, v: 3, w: 1 },
    ],
    [w],
  );
  const gedges = useMemo(() => toGEdges(edges, true), [edges]);
  const steps = useMemo(() => dijkstra(G2_NAMES, edges, true, 0, reopen), [edges, reopen]);
  const truth = useMemo(() => bellmanFordDist(4, edges, 0), [edges]);
  const final = steps[steps.length - 1].dist;
  const wrong = G2_NAMES.filter((_, i) => final[i] !== truth[i]);
  return (
    <Figure
      title="Break Dijkstra with one negative edge"
      caption="Slide the weight of B→A. At -1 or above the greedy order still works (S→B→A costs 3 or more, never beating 3). Below that, A is settled at 3 before B is even popped, and plain Dijkstra keeps the wrong answer. Switch on re-opening to see the patch, and why it is not free."
      controls={
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider label="Weight of B→A" value={w} onChange={setW} min={-6} max={0} step={1} format={(v) => String(v)} />
          <Toggle label="Re-open settled nodes (re-insertion variant)" checked={reopen} onChange={setReopen} />
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="True dist to A" value={String(truth[1])} sub={`min(3, 4 ${w < 0 ? "−" : "+"} ${Math.abs(w)})`} />
        <Readout label="Dijkstra gets (end)" value={String(final[1])} color={final[1] === truth[1] ? "#0f766e" : C.red} />
        <Readout label="Verdict" value={wrong.length === 0 ? "Correct" : `Wrong: ${wrong.join(", ")}`} color={wrong.length === 0 ? "#0f766e" : C.red} />
      </Readouts>
      <div className="mt-3">
        <DijkstraPanel key={`${w}-${reopen}`} names={G2_NAMES} nodes={G2_NODES} edges={gedges} directed steps={steps} truth={truth} width={470} height={300} />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 3: Bellman-Ford rounds
// ------------------------------------------------------------------

const BF_NAMES = ["s", "t", "x", "y", "z"] as const;
const BF_NODES: GNode[] = [
  { id: 0, x: 50, y: 150, label: "s" },
  { id: 1, x: 190, y: 55, label: "t" },
  { id: 2, x: 400, y: 55, label: "x" },
  { id: 3, x: 190, y: 245, label: "y" },
  { id: 4, x: 400, y: 245, label: "z" },
];
function bfEdges(cycle: boolean): WEdge[] {
  return [
    { u: 1, v: 2, w: 5, bend: 0.25 },
    { u: 1, v: 3, w: 8 },
    { u: 1, v: 4, w: -4, bend: 0.25 },
    { u: 2, v: 1, w: cycle ? -6 : -2, bend: 0.25 },
    { u: 3, v: 2, w: -3, bend: 0.25 },
    { u: 3, v: 4, w: 9 },
    { u: 4, v: 0, w: 2, bend: 0.15 },
    { u: 4, v: 2, w: 7 },
    { u: 0, v: 1, w: 6 },
    { u: 0, v: 3, w: 7 },
  ];
}

type BStep = {
  kind: "init" | "edge" | "converged" | "cycle";
  text: string;
  round: number;
  ei: number;
  roundDone: boolean;
  improved: boolean;
  dist: number[];
  prev: number[];
  hist: number[][];
};

function bfTrace(names: readonly string[], edges: readonly WEdge[], src: number): BStep[] {
  const n = names.length;
  const dist = new Array<number>(n).fill(INF);
  const prev = new Array<number>(n).fill(-1);
  dist[src] = 0;
  const hist: number[][] = [dist.slice()];
  const out: BStep[] = [];
  const push = (kind: BStep["kind"], text: string, round: number, ei: number, roundDone: boolean, improved: boolean) => {
    out.push({ kind, text, round, ei, roundDone, improved, dist: dist.slice(), prev: prev.slice(), hist: hist.map((h) => h.slice()) });
  };
  push("init", `Start: dist[${names[src]}] = 0, all others ∞. Each round relaxes every edge once, in the fixed order of the edge list. A shortest path has at most V−1 = ${n - 1} edges, so ${n - 1} rounds are enough.`, 0, -1, false, false);
  for (let r = 1; r <= n; r++) {
    let any = false;
    edges.forEach((e, ei) => {
      const label = `${names[e.u]}→${names[e.v]} (${e.w})`;
      let improved = false;
      let text: string;
      if (!Number.isFinite(dist[e.u])) {
        text = `Round ${r}, edge ${label}: dist[${names[e.u]}] is still ∞, so there is nothing to relax yet.`;
      } else if (dist[e.u] + e.w < dist[e.v]) {
        const nd = dist[e.u] + e.w;
        text = `Round ${r}, edge ${label}: ${dist[e.u]} + ${e.w} = ${nd} < ${dstr(dist[e.v])}. Update dist[${names[e.v]}] = ${nd}.`;
        dist[e.v] = nd;
        prev[e.v] = e.u;
        improved = true;
        any = true;
      } else {
        text = `Round ${r}, edge ${label}: ${dist[e.u]} + ${e.w} = ${dist[e.u] + e.w} is not better than ${dstr(dist[e.v])}. No change.`;
      }
      const last = ei === edges.length - 1;
      if (last) hist.push(dist.slice());
      push("edge", text, r, ei, last, improved);
    });
    if (!any) {
      push("converged", `Round ${r} changed nothing, so the distances have converged (after ${r - 1} useful round${r - 1 === 1 ? "" : "s"}) and we can stop early. No negative cycle.`, r, -1, true, false);
      break;
    }
    if (r === n) {
      push("cycle", `Round ${n} (= V) still improved a distance. Without a negative cycle that is impossible after V−1 rounds, so a negative cycle is reachable from ${names[src]}. The red nodes keep dropping forever.`, r, -1, true, true);
    }
  }
  return out;
}

function BfPanel({ cycle }: { cycle: boolean }) {
  const wedges = useMemo(() => bfEdges(cycle), [cycle]);
  const gedges = useMemo(() => toGEdges(wedges, true), [wedges]);
  const steps = useMemo(() => bfTrace(BF_NAMES, wedges, 0), [wedges]);
  const st = useStepper(steps.length, { interval: 650 });
  const s = steps[st.i];
  const cur = s.kind === "edge" ? wedges[s.ei] : undefined;
  const tree = new Set<string>();
  s.prev.forEach((p, v) => {
    if (p >= 0) tree.add(ekey(p, v, true));
  });
  const flaggedEdges = new Set<string>();
  const flaggedNodes = new Set<number>();
  if (s.kind === "cycle") {
    for (const e of wedges) {
      if (s.dist[e.u] + e.w < s.dist[e.v]) {
        flaggedEdges.add(ekey(e.u, e.v, true));
        flaggedNodes.add(e.v);
      }
    }
  }
  const rows: { label: string; d: number[]; live: boolean }[] = s.hist.map((d, k) => ({ label: k === 0 ? "init" : `round ${k}`, d, live: false }));
  if (s.kind === "edge" && !s.roundDone) rows.push({ label: `round ${s.round}…`, d: s.dist, live: true });

  function nextRound() {
    const j = steps.findIndex((x, k) => k > st.i && (x.roundDone || x.kind !== "edge"));
    st.set(j < 0 ? steps.length - 1 : j);
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-[1.25fr_1fr]">
        <div className="rounded-xl border border-zinc-200 bg-white p-2">
          <GraphSvg
            nodes={BF_NODES}
            edges={gedges}
            width={450}
            height={300}
            ariaLabel="Directed graph with negative edges for Bellman-Ford"
            look={(id) => {
              if (flaggedNodes.has(id)) return { fill: tint(C.red, 0.7), stroke: C.red, ring: C.red };
              if (cur && cur.v === id && s.improved) return { fill: tint(C.green, 0.55), stroke: C.green, ring: C.green };
              if (cur && cur.u === id) return { fill: tint(C.orange, 0.6), stroke: C.orange };
              if (Number.isFinite(s.dist[id])) return { fill: tint(C.aqua, 0.55), stroke: C.aqua };
              return undefined;
            }}
            badge={(id) => ({ text: dstr(s.dist[id]), color: flaggedNodes.has(id) ? C.red : "#0f766e", pos: id === 0 || id === 3 || id === 4 ? "below" : "above" })}
            edgeLook={(e) => {
              if (flaggedEdges.has(e.key)) return { color: C.red, width: 5 };
              if (cur && e.key === ekey(cur.u, cur.v, true)) return { color: s.improved ? C.green : C.orange, width: 5 };
              if (tree.has(e.key)) return { color: C.blue, width: 4 };
              return { color: "#d4d4d8", width: 2 };
            }}
          />
        </div>
        <div className="min-w-0 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-xs tabular-nums">
            <thead className="bg-zinc-50 text-zinc-500">
              <tr>
                <th className="px-2 py-1 text-left font-semibold">dist after…</th>
                {BF_NAMES.map((nm) => (
                  <th key={nm} className="px-2 py-1 text-right font-semibold">
                    {nm}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, k) => (
                <tr key={r.label} style={{ backgroundColor: r.live ? tint(C.yellow, 0.85) : undefined }}>
                  <td className="px-2 py-1 font-semibold text-zinc-600">{r.label}</td>
                  {r.d.map((v, j) => {
                    const prevRow = k > 0 ? rows[k - 1].d[j] : v;
                    const changed = v !== prevRow;
                    return (
                      <td key={j} className="px-2 py-1 text-right font-semibold" style={{ backgroundColor: changed ? tint(C.green, 0.7) : undefined, color: changed ? "#166534" : undefined }}>
                        {dstr(v)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-zinc-100 px-2 py-1.5 text-[11px] text-zinc-500">Edge order: {wedges.map((e) => `${BF_NAMES[e.u]}${BF_NAMES[e.v]}`).join(", ")}. Green cells changed.</p>
        </div>
      </div>
      <Narration>{s.text}</Narration>
      <div className="flex flex-wrap items-center gap-3">
        <StepControls stepper={st} />
        <Button variant="secondary" size="sm" onClick={nextRound} disabled={st.atEnd}>
          Skip to end of round
        </Button>
      </div>
    </div>
  );
}

export function BellmanFordRounds() {
  const [cycle, setCycle] = useState(false);
  return (
    <Figure
      title="Bellman-Ford: relax everything, V−1 times"
      caption="Every round blindly relaxes all edges. Watch the table converge, with negative edges handled correctly. Then switch on the negative cycle (x→t becomes -6, so t→x→t costs 5−6 = −1 per lap): the distances never settle, and the V-th round still improves, which is exactly the detection test."
      controls={<Toggle label="Add a negative cycle (x→t = -6)" checked={cycle} onChange={setCycle} />}
    >
      <BfPanel key={String(cycle)} cycle={cycle} />
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 4: BFS vs Dijkstra vs A* on a weighted grid
// ------------------------------------------------------------------

const GRID = [
  "......#.......",
  "......#.......",
  "......#.......",
  "..mmm.#.mm....",
  ".Smmm.#.mm...G",
  "..mmm.#.......",
  "..mmm.........",
  "..............",
];
const ROWS = GRID.length;
const COLS = GRID[0].length;
const START = 4 * COLS + 1;
const GOAL = 4 * COLS + 13;
const cellCost = (id: number) => (GRID[Math.floor(id / COLS)][id % COLS] === "m" ? 5 : 1);
const isWall = (id: number) => GRID[Math.floor(id / COLS)][id % COLS] === "#";
const manhattan = (id: number) => Math.abs(Math.floor(id / COLS) - Math.floor(GOAL / COLS)) + Math.abs((id % COLS) - (GOAL % COLS));

type Algo = "bfs" | "dijkstra" | "astar";
type GState = { cur: number; closed: number[]; frontier: number[] };
type GResult = { states: GState[]; path: number[]; cost: number; moves: number; expanded: number };

function gridSearch(algo: Algo): GResult {
  const N = ROWS * COLS;
  const best = new Array<number>(N).fill(INF);
  const gcost = new Array<number>(N).fill(INF);
  const prev = new Array<number>(N).fill(-1);
  const closedSet = new Set<number>();
  const closed: number[] = [];
  type Ent = { id: number; k: number; h: number; seq: number };
  const open: Ent[] = [];
  let seq = 0;
  const h = (id: number) => (algo === "astar" ? manhattan(id) : 0);
  const key = (id: number) => (algo === "bfs" ? best[id] : algo === "dijkstra" ? gcost[id] : gcost[id] + manhattan(id));
  best[START] = 0;
  gcost[START] = 0;
  open.push({ id: START, k: key(START), h: h(START), seq: seq++ });
  const frontierNow = () => Array.from(new Set(open.filter((e) => !closedSet.has(e.id)).map((e) => e.id)));
  const states: GState[] = [{ cur: -1, closed: [], frontier: [START] }];
  const dirs = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];
  while (open.length > 0) {
    open.sort((a, b) => a.k - b.k || a.h - b.h || a.seq - b.seq);
    const { id } = open.shift()!;
    if (closedSet.has(id)) continue;
    closedSet.add(id);
    closed.push(id);
    if (id !== GOAL) {
      const r = Math.floor(id / COLS);
      const c = id % COLS;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) continue;
        const nb = nr * COLS + nc;
        if (isWall(nb) || closedSet.has(nb)) continue;
        if (algo === "bfs") {
          if (best[nb] === INF) {
            best[nb] = best[id] + 1;
            gcost[nb] = gcost[id] + cellCost(nb);
            prev[nb] = id;
            open.push({ id: nb, k: best[nb], h: 0, seq: seq++ });
          }
        } else {
          const ng = gcost[id] + cellCost(nb);
          if (ng < gcost[nb]) {
            gcost[nb] = ng;
            best[nb] = ng;
            prev[nb] = id;
            open.push({ id: nb, k: key(nb), h: h(nb), seq: seq++ });
          }
        }
      }
    }
    states.push({ cur: id, closed: closed.slice(), frontier: frontierNow() });
    if (id === GOAL) break;
  }
  const path: number[] = [];
  for (let v = GOAL; v !== -1; v = prev[v]) path.push(v);
  path.reverse();
  return { states, path, cost: gcost[GOAL], moves: path.length - 1, expanded: closed.length };
}

const RESULTS: Record<Algo, GResult> = { bfs: gridSearch("bfs"), dijkstra: gridSearch("dijkstra"), astar: gridSearch("astar") };
const ALGO_LABEL: Record<Algo, string> = { bfs: "BFS (ignores weights)", dijkstra: "Dijkstra", astar: "A* (Manhattan)" };

function GridPanel({ algo }: { algo: Algo }) {
  const res = RESULTS[algo];
  const st = useStepper(res.states.length, { interval: 160 });
  const s = res.states[st.i];
  const order = new Map<number, number>();
  s.closed.forEach((id, k) => order.set(id, k));
  const frontier = new Set(s.frontier);
  const pathSet = new Set(st.atEnd ? res.path : []);
  const total = res.states.length - 1;
  const rc = (id: number) => `(${Math.floor(id / COLS)}, ${id % COLS})`;
  const text =
    st.i === 0
      ? `Start with S in the frontier. ${algo === "bfs" ? "BFS pops the oldest cell (FIFO), so it explores in rings by number of moves." : algo === "dijkstra" ? "Dijkstra pops the cell with the smallest cost so far, so it explores in rings by total cost (mud is expensive)." : "A* pops the smallest cost-so-far plus Manhattan distance to G, so it leans toward the goal."}`
      : st.atEnd
        ? `Goal reached after expanding ${res.expanded} cells. Path: ${res.moves} moves, total cost ${res.cost}.${algo === "bfs" ? " BFS minimises moves, not cost, so it happily wades through mud." : ""}`
        : `Expansion ${st.i}: cell ${rc(s.cur)}. Its unvisited neighbours join the frontier (yellow).`;
  return (
    <div className="space-y-3">
      <Readouts cols={3}>
        <Readout label="Cells expanded" value={`${s.closed.length}`} sub={`of ${total} total for this run`} />
        <Readout label="Path cost" value={st.atEnd ? String(res.cost) : "…"} color={algo === "bfs" ? C.red : "#0f766e"} sub={st.atEnd ? `${res.moves} moves` : undefined} />
        <Readout label="Frontier size" value={String(s.frontier.length)} />
      </Readouts>
      <GridBoard
        rows={ROWS}
        cols={COLS}
        ariaLabel="Grid with walls and mud showing search expansion"
        maxWidth={620}
        cell={(r, c) => {
          const id = r * COLS + c;
          const ch = GRID[r][c];
          if (ch === "#") return { bg: "#52525b" };
          const mud = ch === "m";
          if (id === START) return { bg: C.green, text: "S", textColor: "#ffffff", pop: true };
          if (id === GOAL) return { bg: C.red, text: "G", textColor: "#ffffff", pop: true };
          if (pathSet.has(id)) return { bg: C.blue, text: mud ? "5" : "•", textColor: "#ffffff" };
          const k = order.get(id);
          if (id === s.cur) return { bg: tint(C.orange, 0.4), ring: C.orange, text: mud ? "5" : undefined, pop: true };
          if (k !== undefined) return { bg: mix("#dbeafe", "#7fb2f0", Math.min(1, k / Math.max(1, total))), text: mud ? "5" : undefined, textColor: "#52525b" };
          if (frontier.has(id)) return { bg: tint(C.yellow, 0.55), ring: C.yellow, text: mud ? "5" : undefined, textColor: "#52525b" };
          return { bg: mud ? "#e8dcc0" : "#ffffff", text: mud ? "5" : undefined, textColor: "#8a7a55" };
        }}
      />
      <Narration>{text}</Narration>
      <div className="flex flex-wrap items-center gap-3">
        <StepControls stepper={st} />
        <Button variant="secondary" size="sm" onClick={() => st.set(res.states.length - 1)} disabled={st.atEnd}>
          Jump to end
        </Button>
      </div>
    </div>
  );
}

export function GridSearchCompare() {
  const [algo, setAlgo] = useState<Algo>("bfs");
  return (
    <Figure
      title="BFS vs Dijkstra vs A* on a muddy grid"
      caption={
        <>
          Each step is a cell expansion. Brown cells marked 5 are mud (moving in costs 5); every other move costs 1. <Key color={C.yellow}>frontier</Key> cells wait in the
          queue, blue cells are expanded. Compare the three runs: same grid, same start and goal, very different amounts of work and, for BFS, a different (worse) path.
        </>
      }
      controls={
        <Segmented
          label="Algorithm"
          options={[
            { value: "bfs" as Algo, label: "BFS" },
            { value: "dijkstra" as Algo, label: "Dijkstra" },
            { value: "astar" as Algo, label: "A*" },
          ]}
          value={algo}
          onChange={setAlgo}
        />
      }
    >
      <GridPanel key={algo} algo={algo} />
      <div className="mt-3 overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-xs tabular-nums">
          <thead className="bg-zinc-50 text-zinc-500">
            <tr>
              <th className="px-2 py-1 text-left font-semibold">Algorithm</th>
              <th className="px-2 py-1 text-right font-semibold">Cells expanded</th>
              <th className="px-2 py-1 text-right font-semibold">Moves</th>
              <th className="px-2 py-1 text-right font-semibold">Path cost</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(RESULTS) as Algo[]).map((a) => (
              <tr key={a} style={{ backgroundColor: a === algo ? tint(C.blue, 0.88) : undefined }}>
                <td className="px-2 py-1 font-semibold">{ALGO_LABEL[a]}</td>
                <td className="px-2 py-1 text-right">{RESULTS[a].expanded}</td>
                <td className="px-2 py-1 text-right">{RESULTS[a].moves}</td>
                <td className="px-2 py-1 text-right font-semibold" style={{ color: a === "bfs" ? C.red : undefined }}>
                  {RESULTS[a].cost}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Figure>
  );
}
