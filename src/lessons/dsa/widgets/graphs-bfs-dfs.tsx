"use client";

import { useMemo, useRef, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { Legend } from "@/components/viz/plot";
import { C, SERIES, seq } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { ChipList, CodeTrace, GraphSvg, GridBoard, ROLE, lineOf, tint, type GEdge, type GNode, type GridCellLook } from "./_shared-b";

// ------------------------------------------------------------------
// Grid helpers.
// ------------------------------------------------------------------

const ROWS = 10;
const COLS = 16;
const DIRS: [number, number][] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
]; // up, right, down, left

const rc = (k: number): [number, number] => [Math.floor(k / COLS), k % COLS];
const key = (r: number, c: number) => r * COLS + c;

function neighbors(walls: readonly boolean[], k: number, rows = ROWS, cols = COLS): number[] {
  const r = Math.floor(k / cols);
  const c = k % cols;
  const out: number[] = [];
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !walls[nr * cols + nc]) out.push(nr * cols + nc);
  }
  return out;
}

type GridPreset = "walls" | "open" | "random";

function presetWalls(p: GridPreset, seed: number): boolean[] {
  const w = Array.from({ length: ROWS * COLS }, () => false);
  if (p === "walls") {
    for (let r = 0; r < ROWS; r++) {
      if (r !== 8) w[key(r, 5)] = true;
      if (r !== 1) w[key(r, 10)] = true;
    }
    for (let c = 6; c < 9; c++) w[key(4, c)] = true;
  } else if (p === "random") {
    const rng = mulberry32(seed);
    for (let k = 0; k < w.length; k++) w[k] = rng() < 0.28;
  }
  return w;
}

const START = key(5, 1);
const GOAL = key(4, 14);

// BFS: one frame per dequeued cell.
type BfsTrace = { order: number[]; discovered: number[]; expanded: number[]; dist: number[]; parent: number[]; frames: number; found: boolean; queueAt: (i: number) => number[] };

function bfsTrace(walls: readonly boolean[], start: number, goal: number): BfsTrace {
  const n = ROWS * COLS;
  const discovered = new Array(n).fill(Infinity);
  const expanded = new Array(n).fill(Infinity);
  const dist = new Array(n).fill(-1);
  const parent = new Array(n).fill(-1);
  const order: number[] = [start];
  discovered[start] = 0;
  dist[start] = 0;
  let head = 0;
  let step = 0;
  let found = false;
  while (head < order.length) {
    const cell = order[head++];
    step++;
    expanded[cell] = step;
    if (cell === goal) {
      found = true;
      break;
    }
    for (const nb of neighbors(walls, cell)) {
      if (dist[nb] < 0) {
        dist[nb] = dist[cell] + 1;
        parent[nb] = cell;
        discovered[nb] = step;
        order.push(nb);
      }
    }
  }
  return {
    order,
    discovered,
    expanded,
    dist,
    parent,
    frames: step + 1,
    found,
    queueAt: (i: number) => order.filter((c) => discovered[c] <= i && expanded[c] > i),
  };
}

// Recursive DFS: frames are "enter cell" and "backtrack" events; the stack is the current path.
type DfsTrace = { events: { cell: number; kind: "enter" | "back" }[]; stackAt: number[][]; visitedAt: number[]; found: boolean };

function dfsTrace(walls: readonly boolean[], start: number, goal: number): DfsTrace {
  const n = ROWS * COLS;
  const visitedAt = new Array(n).fill(Infinity);
  const events: DfsTrace["events"] = [];
  const stackAt: number[][] = [[]];
  const path: number[] = [];
  let found = false;
  const go = (cell: number): boolean => {
    path.push(cell);
    events.push({ cell, kind: "enter" });
    visitedAt[cell] = events.length;
    stackAt.push(path.slice());
    if (cell === goal) return true;
    for (const nb of neighbors(walls, cell)) {
      if (visitedAt[nb] === Infinity && go(nb)) return true;
    }
    path.pop();
    events.push({ cell, kind: "back" });
    stackAt.push(path.slice());
    return false;
  };
  found = go(start);
  return { events, stackAt, visitedAt, found };
}

const BFS_CODE = `from collections import deque

def bfs(grid, start, goal):
    dist = {start: 0}
    parent = {start: None}
    q = deque([start])
    while q:
        cell = q.popleft()
        if cell == goal:
            return dist[goal]
        for nb in neighbors(grid, cell):
            if nb not in dist:
                dist[nb] = dist[cell] + 1
                parent[nb] = cell
                q.append(nb)
    return -1  # unreachable`;

const DFS_CODE = `def dfs(grid, cell, goal, seen, path):
    seen.add(cell)
    path.append(cell)
    if cell == goal:
        return True
    for nb in neighbors(grid, cell):  # up, right, down, left
        if nb not in seen and dfs(grid, nb, goal, seen, path):
            return True
    path.pop()                        # dead end: backtrack
    return False`;

type Brush = "wall" | "start" | "goal";

export function GridSearch() {
  const [preset, setPreset] = useState<GridPreset>("walls");
  const [walls, setWalls] = useState<boolean[]>(() => presetWalls("walls", 1));
  const [start, setStart] = useState(START);
  const [goal, setGoal] = useState(GOAL);
  const [brush, setBrush] = useState<Brush>("wall");
  const [showDist, setShowDist] = useState(true);
  const stroke = useRef(true);

  const bfs = useMemo(() => bfsTrace(walls, start, goal), [walls, start, goal]);
  const dfs = useMemo(() => dfsTrace(walls, start, goal), [walls, start, goal]);
  const total = Math.max(bfs.frames, dfs.events.length + 1);
  const st = useStepper(total, { interval: 140 });
  const i = st.i;
  const bi = Math.min(i, bfs.frames - 1);
  const di = Math.min(i, dfs.events.length);
  const bfsDone = bi >= bfs.frames - 1;
  const dfsDone = di >= dfs.events.length;

  const bfsPath = useMemo(() => {
    const p = new Set<number>();
    if (!bfs.found) return p;
    for (let c = goal; c !== -1; c = bfs.parent[c]) p.add(c);
    return p;
  }, [bfs, goal]);
  const dfsStack = dfs.stackAt[di];
  const dfsStackSet = new Set(dfsStack);

  function paint(r: number, c: number, first: boolean) {
    const k = key(r, c);
    if (brush === "start") {
      if (!walls[k] && k !== goal) setStart(k);
      st.reset();
      return;
    }
    if (brush === "goal") {
      if (!walls[k] && k !== start) setGoal(k);
      st.reset();
      return;
    }
    if (k === start || k === goal) return;
    if (first) stroke.current = !walls[k];
    if (walls[k] === stroke.current) return;
    const next = walls.slice();
    next[k] = stroke.current;
    setWalls(next);
    st.reset();
  }

  const maxD = Math.max(1, ...bfs.dist);
  const base = (k: number): GridCellLook | null => {
    if (walls[k]) return { bg: "#3f3f46" };
    if (k === start) return { bg: C.green, text: "S", textColor: "#fff" };
    if (k === goal) return { bg: C.red, text: "G", textColor: "#fff" };
    return null;
  };

  const bfsCell = (r: number, c: number): GridCellLook => {
    const k = key(r, c);
    const b = base(k);
    if (b) return { ...b, ring: bfsDone && bfsPath.has(k) && k !== start ? C.violet : undefined };
    if (bfsDone && bfsPath.has(k)) return { bg: C.violet, textColor: "#fff", text: showDist ? bfs.dist[k] : undefined };
    if (bfs.expanded[k] <= bi) {
      const isCur = bfs.expanded[k] === bi;
      return { bg: isCur ? ROLE.active : seq(0.15 + 0.55 * (bfs.dist[k] / maxD)), text: showDist ? bfs.dist[k] : undefined, pop: isCur };
    }
    if (bfs.discovered[k] <= bi) return { bg: ROLE.compare, text: showDist ? bfs.dist[k] : undefined };
    return { bg: "#ffffff" };
  };

  const dfsCell = (r: number, c: number): GridCellLook => {
    const k = key(r, c);
    const b = base(k);
    const cur = di > 0 ? dfs.events[di - 1].cell : -1;
    if (b) return { ...b, ring: dfsStackSet.has(k) && k !== start ? C.violet : undefined };
    if (dfsDone && dfs.found && dfsStackSet.has(k)) return { bg: C.violet };
    if (k === cur) return { bg: ROLE.active, ring: C.ink };
    if (dfsStackSet.has(k)) return { bg: tint(ROLE.active, 0.25) };
    if (dfs.visitedAt[k] <= di) return { bg: "#d4d4d8" };
    return { bg: "#ffffff" };
  };

  const queue = bfs.queueAt(bi);
  const bfsExpanded = Math.min(bi, bfs.frames - 1);
  const dfsVisited = dfs.events.slice(0, di).filter((e) => e.kind === "enter").length;
  const bfsLen = bfs.found ? bfs.dist[goal] : null;
  const dfsLen = dfs.found ? dfs.stackAt[dfs.stackAt.length - 1].length - 1 : null;

  const narration =
    i === 0
      ? "Press Play. Both walks start at S and stop at G. You can draw walls on either grid first."
      : bfsDone && dfsDone
        ? bfs.found
          ? `BFS: the shortest path is ${bfsLen} steps. It handled ${bfsExpanded} squares. DFS: its path is ${dfsLen} steps. It visited ${dfsVisited} squares${dfsLen !== null && bfsLen !== null && dfsLen > bfsLen ? `. That path is ${dfsLen - bfsLen} steps longer than needed.` : "."}`
          : "G is walled off. Both walks try every square they can reach and find no path."
        : `${bfsDone ? "BFS is done." : `BFS is at squares ${bfs.dist[bfs.order[bi - 1]]} steps from S. Its queue holds at most two neighbouring distances.`} ${dfsDone ? "DFS is done." : `DFS has ${dfsStack.length} squares on its current chain.`}`;

  return (
    <Figure
      title="BFS spreads, DFS goes deep"
      caption={
        <>
          Same grid, same start. BFS spreads ring by ring; the numbers are steps from S. So the first time it reaches G, its path is the{" "}
          <strong>shortest</strong>. DFS tries up, right, down, left, and steps back only at a dead end. Its stack (orange) is the current chain. The path
          it finds is only <em>a</em> path. Drag on a grid to draw or erase walls. Use the brush to move S or G.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} />
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Segmented
              label="Brush"
              size="sm"
              value={brush}
              onChange={setBrush}
              options={[
                { value: "wall", label: "Draw / erase walls" },
                { value: "start", label: "Move S" },
                { value: "goal", label: "Move G" },
              ]}
            />
            <Segmented
              label="Grid"
              size="sm"
              value={preset}
              onChange={(v) => {
                setPreset(v);
                setWalls(presetWalls(v, newSeed()));
                st.reset();
              }}
              options={[
                { value: "walls", label: "Two walls" },
                { value: "random", label: "Random rocks" },
                { value: "open", label: "Empty" },
              ]}
            />
            <Toggle label="Show distances" checked={showDist} onChange={setShowDist} />
          </div>
          <Readouts cols={4}>
            <Readout label="BFS squares done" value={bfsExpanded} color={C.blue} />
            <Readout label="BFS path" value={bfsDone ? (bfsLen ?? "none") : "…"} color={C.blue} />
            <Readout label="DFS squares seen" value={dfsVisited} color={ROLE.active} />
            <Readout label="DFS path" value={dfsDone ? (dfsLen ?? "none") : "…"} color={ROLE.active} />
          </Readouts>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="text-[13px] font-semibold text-zinc-800">BFS (queue)</div>
          <GridBoard rows={ROWS} cols={COLS} cell={bfsCell} onPaintStart={(r, c) => paint(r, c, true)} onPaint={(r, c) => paint(r, c, false)} ariaLabel="Grid explored by breadth-first search" />
          <ChipList title="Queue (steps from S)" head="front" tail="back" items={queue.map((k) => ({ key: k, label: bfs.dist[k], color: ROLE.compare }))} max={22} />
          <CodeTrace
            code={BFS_CODE}
            line={bfsDone ? [lineOf(BFS_CODE, "if cell == goal")] : bi === 0 ? [lineOf(BFS_CODE, "q = deque")] : [lineOf(BFS_CODE, "q.popleft"), lineOf(BFS_CODE, "q.append(nb)")]}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <div className="text-[13px] font-semibold text-zinc-800">DFS (recursion stack)</div>
          <GridBoard rows={ROWS} cols={COLS} cell={dfsCell} onPaintStart={(r, c) => paint(r, c, true)} onPaint={(r, c) => paint(r, c, false)} ariaLabel="Grid explored by depth-first search" />
          <ChipList
            title={`Stack: ${dfsStack.length} squares (newest first)`}
            items={dfsStack
              .slice()
              .reverse()
              .map((k, j) => {
                const [r, c] = rc(k);
                return { key: k, label: `${r},${c}`, color: ROLE.active, strong: j === 0 };
              })}
            max={14}
          />
          <CodeTrace
            code={DFS_CODE}
            line={di === 0 ? [] : dfs.events[di - 1].kind === "enter" ? [lineOf(DFS_CODE, "seen.add"), lineOf(DFS_CODE, "path.append")] : [lineOf(DFS_CODE, "path.pop()")]}
          />
        </div>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "Done (darker = farther)", color: seq(0.5), shape: "box" },
          { label: "In BFS queue", color: ROLE.compare, shape: "box" },
          { label: "DFS current chain", color: tint(ROLE.active, 0.25), shape: "box" },
          { label: "DFS dead end (stepped back)", color: "#d4d4d8", shape: "box" },
          { label: "Path found", color: C.violet, shape: "box" },
          { label: "Wall", color: "#3f3f46", shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Adjacency list vs adjacency matrix.
// ------------------------------------------------------------------

const AL_N = 6;
const AL_NAMES = ["A", "B", "C", "D", "E", "F"];
const AL_POS: GNode[] = AL_NAMES.map((label, i) => {
  const t = -Math.PI / 2 + (2 * Math.PI * i) / AL_N;
  return { id: i, label, x: 150 + 105 * Math.cos(t), y: 135 + 105 * Math.sin(t) };
});
const AL_START: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 4],
];

function fmtBytes(b: number): string {
  const u = ["B", "KB", "MB", "GB", "TB", "PB"];
  let i = 0;
  let x = b;
  while (x >= 1000 && i < u.length - 1) {
    x /= 1000;
    i++;
  }
  return `${x >= 100 ? Math.round(x) : x.toFixed(1)} ${u[i]}`;
}

export function AdjacencyViews() {
  const [edges, setEdges] = useState<[number, number][]>(AL_START);
  const [directed, setDirected] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [logV, setLogV] = useState(6);
  const [deg, setDeg] = useState(150);

  const has = (u: number, v: number) => edges.some(([a, b]) => (a === u && b === v) || (!directed && a === v && b === u));
  function toggle(u: number, v: number) {
    if (u === v) return;
    const exists = edges.findIndex(([a, b]) => (a === u && b === v) || (!directed && a === v && b === u));
    setEdges(exists >= 0 ? edges.filter((_, j) => j !== exists) : [...edges, [u, v]]);
  }
  const adj = AL_NAMES.map((_, u) =>
    AL_NAMES.map((__, v) => v).filter((v) => v !== u && (directed ? edges.some(([a, b]) => a === u && b === v) : has(u, v))),
  );
  const entries = adj.reduce((s, l) => s + l.length, 0);
  const gEdges: GEdge[] = edges.map(([u, v]) => ({ key: `${u}-${v}`, u, v, directed }));
  const focus = hover ?? pick;

  const V = Math.round(10 ** logV);
  const maxDeg = Math.min(1000, V - 1); // a node can link to every other node, but not to itself
  const links = Math.min(deg, maxDeg);
  const listBytes = (V + V * links) * 8;
  const matrixBytes = (V * V) / 8;

  return (
    <Figure
      title="One graph, stored two ways"
      caption={
        <>
          Click a circle, then another, to add or remove that link. You can also click a box in the table. The list keeps only the links that exist
          (O(V + E) memory). The table (matrix) keeps every possible pair (O(V²)), but answers “is there a link u→v?” in one look, O(1). Most real graphs
          have few links, so interview code usually uses a dict of lists.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <Toggle
              label="Directed"
              checked={directed}
              onChange={(v) => {
                setDirected(v);
                // A→B and B→A become one two-way link.
                if (!v) setEdges(edges.filter(([a, b], i) => !edges.some(([c, d], j) => j < i && c === b && d === a)));
                setPick(null);
              }}
            />
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setEdges([])}>
              Remove all edges
            </Button>
            <Button variant="ghost" onClick={() => setEdges(AL_START)}>
              Reset
            </Button>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="mb-2 text-[12px] font-semibold text-zinc-700">Scale it up: a social network</div>
            <ControlGrid cols={2}>
              <Slider label="Nodes V" value={logV} min={2} max={9} step={0.5} onChange={setLogV} format={(v) => (10 ** v).toExponential(0).replace("e+", "×10^")} />
              <Slider label="Links per node (average)" value={links} min={1} max={maxDeg} step={1} onChange={setDeg} />
            </ControlGrid>
            <Readouts cols={2}>
              <Readout label="Adjacency list" value={fmtBytes(listBytes)} color={C.blue} sub="(V + V·deg) × 8 bytes" />
              <Readout label="Adjacency matrix" value={fmtBytes(matrixBytes)} color={C.orange} sub="V² bits, packed" />
            </Readouts>
          </div>
        </div>
      }
    >
      <Narration>
        {pick !== null
          ? `${AL_NAMES[pick]} picked. Click another circle to add or remove the link ${AL_NAMES[pick]}${directed ? "→" : "–"}?`
          : `V = ${AL_N}, E = ${edges.length}. The list holds ${entries} entries${directed ? "" : " (each two-way link appears twice)"}; the matrix always holds ${AL_N * AL_N} boxes, ${AL_N * AL_N - entries} of them 0.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <GraphSvg
          nodes={AL_POS}
          edges={gEdges}
          width={300}
          height={270}
          r={20}
          look={(id) => (id === pick ? { fill: C.violet, stroke: C.violet, ring: C.violet } : id === focus ? { fill: tint(C.blue, 0.6), stroke: C.blue } : { fill: "#fff", stroke: C.blue })}
          edgeLook={(e) => (focus !== null && (e.u === focus || (!directed && e.v === focus)) ? { color: C.blue, width: 3.5 } : { color: "#a1a1aa", width: 2.5 })}
          onNodeClick={(id) => {
            if (pick === null) setPick(id);
            else {
              toggle(pick, id);
              setPick(null);
            }
          }}
          ariaLabel="Graph with six circles; click two circles to add or remove a link"
        />
        <div className="min-w-0 space-y-3">
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Adjacency list (dict of lists)</div>
            <div className="space-y-0.5 rounded-xl border border-zinc-200 bg-white p-2 font-mono text-[12.5px]">
              {adj.map((l, u) => (
                <div
                  key={u}
                  className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-colors ${focus === u ? "bg-blue-50" : ""}`}
                  onPointerEnter={() => setHover(u)}
                  onPointerLeave={() => setHover(null)}
                >
                  <span className="w-5 font-semibold text-zinc-800">{AL_NAMES[u]}:</span>
                  <span className="text-zinc-500">[</span>
                  {l.map((v, j) => (
                    <span key={v} className="pi-pop text-blue-700">
                      {AL_NAMES[v]}
                      {j < l.length - 1 ? "," : ""}
                    </span>
                  ))}
                  <span className="text-zinc-500">]</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Adjacency matrix (row → column)</div>
            <div className="inline-grid gap-[2px] rounded-xl border border-zinc-200 bg-white p-2" style={{ gridTemplateColumns: `repeat(${AL_N + 1}, 1.75rem)` }}>
              <span />
              {AL_NAMES.map((nm) => (
                <span key={nm} className="text-center font-mono text-[11px] text-zinc-400">
                  {nm}
                </span>
              ))}
              {AL_NAMES.map((nm, u) => (
                <div key={nm} className="contents">
                  <span className="flex items-center justify-center font-mono text-[11px] text-zinc-400">{nm}</span>
                  {AL_NAMES.map((_, v) => {
                    const on = directed ? edges.some(([a, b]) => a === u && b === v) : has(u, v);
                    return (
                      <button
                        key={v}
                        type="button"
                        disabled={u === v}
                        onClick={() => toggle(u, v)}
                        onPointerEnter={() => setHover(u)}
                        onPointerLeave={() => setHover(null)}
                        className="flex h-7 items-center justify-center rounded font-mono text-[12px] font-semibold transition-colors disabled:opacity-40"
                        style={{ background: on ? C.blue : focus === u ? "#eff6ff" : "#f4f4f5", color: on ? "#fff" : C.faint }}
                        aria-label={`Toggle edge ${AL_NAMES[u]} to ${AL_NAMES[v]}`}
                      >
                        {on ? 1 : 0}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Topological sort with Kahn's algorithm (and cycle detection).
// ------------------------------------------------------------------

const COURSES = ["Calc I", "Prog I", "Discrete", "Data Str", "Lin Alg", "Algos", "ML", "Databases"];
const COURSE_POS: [number, number][] = [
  [70, 60],
  [70, 160],
  [70, 260],
  [250, 210],
  [250, 60],
  [430, 260],
  [610, 110],
  [430, 140],
];
const PREREQS: [number, number][] = [
  [1, 3],
  [2, 3],
  [3, 5],
  [2, 5],
  [0, 4],
  [4, 6],
  [5, 6],
  [3, 7],
];
const CYCLE_EDGE: [number, number] = [5, 3];

type KahnState = { indeg: number[]; ready: number[]; order: number[]; touched: number[]; last: number | null; msg: string };

function kahnStart(edges: readonly [number, number][]): KahnState {
  const indeg = COURSES.map((_, v) => edges.filter((e) => e[1] === v).length);
  const ready = COURSES.map((_, i) => i).filter((i) => indeg[i] === 0);
  return { indeg, ready, order: [], touched: [], last: null, msg: `In-degree = how many courses you still need first. ${ready.map((i) => COURSES[i]).join(", ")} have 0, so you can take them now. They start in the queue.` };
}

function kahnStep(s: KahnState, edges: readonly [number, number][], pick?: number): KahnState {
  if (!s.ready.length) return s;
  const u = pick ?? s.ready[0];
  const indeg = s.indeg.slice();
  const ready = s.ready.filter((x) => x !== u);
  const touched: number[] = [];
  const freed: number[] = [];
  for (const [a, b] of edges)
    if (a === u) {
      indeg[b]--;
      touched.push(b);
      if (indeg[b] === 0) {
        ready.push(b);
        freed.push(b);
      }
    }
  const order = [...s.order, u];
  let msg = `Take ${COURSES[u]}. ${touched.length ? `Lower the in-degree of ${touched.map((x) => COURSES[x]).join(", ")} by 1.` : "No course waits for it."}${freed.length ? ` Now at 0 and added to the queue: ${freed.map((x) => COURSES[x]).join(", ")}.` : ""}`;
  if (!ready.length) {
    msg +=
      order.length === COURSES.length
        ? ` Done: all ${COURSES.length} courses are in order. Every arrow points forward.`
        : ` The queue is empty, but only ${order.length} of ${COURSES.length} courses are in order. The rest are stuck behind a loop.`;
  }
  return { indeg, ready, order, touched, last: u, msg };
}

const KAHN_CODE = `from collections import deque

def topo_sort(n, edges):
    graph = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:              # u must come before v
        graph[u].append(v)
        indeg[v] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in graph[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    if len(order) < n:
        return None                 # cycle: some in-degree never hit 0
    return order`;

export function KahnTopoSort() {
  const [cycle, setCycle] = useState(false);
  const [choose, setChoose] = useState(false);
  const edges = useMemo(() => (cycle ? [...PREREQS, CYCLE_EDGE] : PREREQS), [cycle]);
  const [hist, setHist] = useState<KahnState[]>(() => [kahnStart(PREREQS)]);
  const [playing, setPlaying] = useState(false);
  const s = hist[hist.length - 1];
  const finished = s.ready.length === 0;
  const stuck = finished && s.order.length < COURSES.length;

  useInterval(playing && !finished, 1100, () => {
    const nx = kahnStep(s, edges);
    setHist([...hist, nx]);
    if (!nx.ready.length) setPlaying(false);
  });

  function restart(withCycle = cycle) {
    setHist([kahnStart(withCycle ? [...PREREQS, CYCLE_EDGE] : PREREQS)]);
    setPlaying(false);
  }

  const nodes: GNode[] = COURSES.map((label, i) => ({ id: i, label: String(s.indeg[i]), x: COURSE_POS[i][0], y: COURSE_POS[i][1] }));
  const gEdges: GEdge[] = edges.map(([u, v]) => ({ key: `${u}-${v}`, u, v, directed: true, bend: u === 5 && v === 3 ? 30 : 0 }));

  const codeLine = hist.length === 1 ? [lineOf(KAHN_CODE, "q = deque")] : finished ? (stuck ? [lineOf(KAHN_CODE, "if len(order) < n"), lineOf(KAHN_CODE, "return None")] : [lineOf(KAHN_CODE, "return order")]) : [lineOf(KAHN_CODE, "u = q.popleft()"), lineOf(KAHN_CODE, "indeg[v] -= 1")];

  return (
    <Figure
      title="Topological sort: put courses in order"
      caption={
        <>
          Each arrow means “must come first”. The number in a circle is its in-degree: the arrows still coming in. Kahn’s algorithm takes a course with 0
          and removes its outgoing arrows, again and again. Switch on <strong>You choose</strong> to pick the course yourself. Any ready course is fine, so
          there are usually many correct orders. Then add the loop and watch the queue run dry.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle
              label="Add a loop (Algos → Data Str)"
              checked={cycle}
              onChange={(v) => {
                setCycle(v);
                restart(v);
              }}
            />
            <Toggle
              label="You choose"
              checked={choose}
              onChange={(v) => {
                setChoose(v);
                setPlaying(false);
              }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={() => restart()} disabled={hist.length === 1}>
              Reset
            </Button>
            <div className="flex-1" />
            <Button
              onClick={() => {
                setPlaying(false);
                if (hist.length > 1) setHist(hist.slice(0, -1));
              }}
              disabled={hist.length === 1}
            >
              ← Back
            </Button>
            {!choose && (
              <Button onClick={() => setPlaying(!playing)} disabled={finished}>
                {playing ? "Pause" : "Play"}
              </Button>
            )}
            {!choose && (
              <Button
                variant="primary"
                onClick={() => {
                  setPlaying(false);
                  setHist([...hist, kahnStep(s, edges)]);
                }}
                disabled={finished}
              >
                Next →
              </Button>
            )}
          </div>
        </div>
      }
    >
      <Narration>{choose && !finished ? `${s.last === null ? "" : `${s.msg} `}Click a highlighted (ready) course to take it next.` : s.msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        <div className="min-w-0 space-y-3">
          <GraphSvg
            nodes={nodes}
            edges={gEdges}
            width={680}
            height={320}
            r={21}
            look={(id) => {
              if (s.order.includes(id)) return { fill: ROLE.done, stroke: ROLE.done, opacity: id === s.last ? 1 : 0.55 };
              if (s.ready.includes(id)) return { fill: ROLE.compare, stroke: ROLE.compare, ring: choose ? ROLE.active : undefined };
              if (stuck) return { fill: tint(C.red, 0.6), stroke: C.red };
              if (s.touched.includes(id)) return { fill: tint(ROLE.active, 0.6), stroke: ROLE.active };
              return { fill: "#fff", stroke: "#71717a" };
            }}
            edgeLook={(e) =>
              s.order.includes(e.u)
                ? { color: "#d4d4d8", width: 1.5, dash: "4 4" }
                : e.u === 5 && e.v === 3
                  ? { color: C.red, width: 2.5 }
                  : { color: "#71717a", width: 2 }
            }
            badge={(id) => ({ text: COURSES[id], pos: "below", color: C.text })}
            onNodeClick={
              choose
                ? (id) => {
                    if (s.ready.includes(id)) setHist([...hist, kahnStep(s, edges, id)]);
                  }
                : undefined
            }
            ariaLabel="Courses joined by arrows, with in-degree numbers"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <ChipList title="Ready queue (in-degree 0)" head="front" items={s.ready.map((i) => ({ key: i, label: COURSES[i], color: ROLE.compare }))} empty={stuck ? "empty: stuck on a loop" : "empty"} />
            <ChipList title="Order" items={s.order.map((i, j) => ({ key: i, label: `${j + 1}. ${COURSES[i]}`, color: ROLE.done }))} empty="nothing yet" />
          </div>
        </div>
        <CodeTrace code={KAHN_CODE} line={codeLine} title="Kahn's algorithm" />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Number of islands (connected components on a grid).
// ------------------------------------------------------------------

const IR = 8;
const IC = 12;

function islandStart(seed: number): boolean[] {
  if (seed === 0) {
    const pic = ["110000000110", "110001000110", "000011100000", "001001000011", "011000000011", "000000110000", "100001110001", "110000000011"];
    return pic.join("").split("").map((ch) => ch === "1");
  }
  const rng = mulberry32(seed);
  return Array.from({ length: IR * IC }, () => rng() < 0.38);
}

type IslandTrace = { labelAt: number[]; island: number[]; scanAt: number[]; frames: { scan: number; cell: number | null; count: number; msg: string }[] };

function islandTrace(land: readonly boolean[]): IslandTrace {
  const n = IR * IC;
  const labelAt = new Array(n).fill(Infinity);
  const island = new Array(n).fill(-1);
  const frames: IslandTrace["frames"] = [{ scan: -1, cell: null, count: 0, msg: "Look at the grid row by row. Each new land square starts a new island. A DFS then fills that island." }];
  let count = 0;
  const sink = (k: number, id: number) => {
    const r = Math.floor(k / IC);
    const c = k % IC;
    if (r < 0 || r >= IR || c < 0 || c >= IC || !land[k] || island[k] >= 0) return;
    island[k] = id;
    frames.push({ scan: frames[frames.length - 1].scan, cell: k, count, msg: `Filling island #${id + 1}: mark (${r}, ${c}), then try its 4 neighbours.` });
    labelAt[k] = frames.length - 1;
    if (r > 0) sink(k - IC, id);
    if (c < IC - 1) sink(k + 1, id);
    if (r < IR - 1) sink(k + IC, id);
    if (c > 0) sink(k - 1, id);
  };
  for (let k = 0; k < n; k++) {
    if (land[k] && island[k] < 0) {
      count++;
      frames.push({ scan: k, cell: null, count, msg: `New land at (${Math.floor(k / IC)}, ${k % IC}). Island count is now ${count}. Fill the whole island so it is not counted again.` });
      sink(k, count - 1);
    }
  }
  frames.push({ scan: n, cell: null, count, msg: `Done: ${count} island${count === 1 ? "" : "s"}. Each square was looked at only a few times: O(rows × cols).` });
  return { labelAt, island, scanAt: [], frames };
}

const ISLAND_CODE = `def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    def sink(r, c):                       # flood-fill one island
        if not (0 <= r < rows and 0 <= c < cols) or grid[r][c] != "1":
            return
        grid[r][c] = "0"                  # mark visited by sinking it
        for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            sink(r + dr, c + dc)
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1                # a new island starts here
                sink(r, c)
    return count`;

export function IslandCounter() {
  const [land, setLand] = useState<boolean[]>(() => islandStart(0));
  const stroke = useRef(true);
  const trace = useMemo(() => islandTrace(land), [land]);
  const st = useStepper(trace.frames.length, { interval: 160 });
  const f = trace.frames[st.i];

  function paint(r: number, c: number, first: boolean) {
    const k = r * IC + c;
    if (first) stroke.current = !land[k];
    if (land[k] === stroke.current) return;
    const next = land.slice();
    next[k] = stroke.current;
    setLand(next);
    st.reset();
  }

  return (
    <Figure
      title="Count the islands"
      caption={
        <>
          An island is a group of land squares that touch side by side. The outer loop finds a first square. A DFS (or BFS) then fills the whole island,
          so it is counted once. Drag to paint land or water, then press Play. Squares that touch only at a corner are not joined.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setLand(islandStart(newSeed()));
                st.reset();
              }}
            >
              Random map
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setLand(islandStart(0));
                st.reset();
              }}
            >
              Reset map
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{f.msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="min-w-0 space-y-3">
          <GridBoard
            rows={IR}
            cols={IC}
            maxWidth={520}
            ariaLabel="Map of land and water"
            onPaintStart={(r, c) => paint(r, c, true)}
            onPaint={(r, c) => paint(r, c, false)}
            cell={(r, c) => {
              const k = r * IC + c;
              if (!land[k]) return { bg: k === f.scan ? "#bfdbfe" : "#dbeafe" };
              const id = trace.island[k];
              const labeled = trace.labelAt[k] <= st.i;
              if (labeled) {
                const col = SERIES[id % SERIES.length];
                return { bg: k === f.cell ? col : tint(col, 0.35), text: id + 1, textColor: "#fff", ring: k === f.cell ? C.ink : undefined, pop: k === f.cell };
              }
              return { bg: k === f.scan ? "#a3a3a3" : "#d6c7a1", ring: k === f.scan ? C.ink : undefined };
            }}
          />
          <Readouts cols={2}>
            <Readout label="Islands so far" value={f.count} color={SERIES[Math.max(0, f.count - 1) % SERIES.length]} />
            <Readout label="Scan position" value={f.scan < 0 ? "start" : f.scan >= IR * IC ? "done" : `(${Math.floor(f.scan / IC)}, ${f.scan % IC})`} />
          </Readouts>
        </div>
        <CodeTrace
          code={ISLAND_CODE}
          line={f.cell !== null ? [lineOf(ISLAND_CODE, 'grid[r][c] = "0"'), lineOf(ISLAND_CODE, "sink(r + dr")] : f.scan >= 0 && f.scan < IR * IC ? [lineOf(ISLAND_CODE, "count += 1")] : [lineOf(ISLAND_CODE, "return count")]}
          title="Flood fill"
        />
      </div>
    </Figure>
  );
}
