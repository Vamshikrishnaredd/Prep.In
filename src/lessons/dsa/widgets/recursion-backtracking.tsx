"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { tint } from "./_shared-b";

const fmtPath = (p: readonly number[]) => `[${p.join(", ")}]`;
const big = (v: number) => v.toLocaleString("en-US");

/* ------------------------------------------------------------------ */
/* 1. Call stack                                                       */
/* ------------------------------------------------------------------ */

type Frame = { label: string; ret: number | null; note: string };
type StackState = { stack: Frame[]; text: string; flow: number | null; calls: number; maxDepth: number; error: boolean };

const XS = [3, 1, 4, 2, 5];
const STACK_LIMIT = 9;

function traceStack(kind: "fact" | "sum", n: number, broken: boolean): StackState[] {
  const states: StackState[] = [];
  const stack: Frame[] = [];
  let calls = 0;
  let maxDepth = 0;
  const snap = (text: string, flow: number | null = null, error = false) =>
    states.push({ stack: stack.map((f) => ({ ...f })), text, flow, calls, maxDepth, error });
  const push = (f: Frame) => {
    stack.push(f);
    calls++;
    maxDepth = Math.max(maxDepth, stack.length);
  };

  if (broken) {
    for (let j = 0; j < STACK_LIMIT; j++) {
      const k = n - j;
      push({ label: `fact(${k})`, ret: null, note: `needs fact(${k - 1})` });
      snap(
        j === 0
          ? `Call fact(${k}). With no base case it must call fact(${k - 1}) ... and that one calls fact(${k - 2}).`
          : `Call fact(${k}). Still nothing stops the descent.`,
      );
    }
    snap(
      `RecursionError: maximum recursion depth exceeded. Nothing ever returned, so the stack only grew. Python stops at about 1000 frames; this demo cuts it off at ${STACK_LIMIT}.`,
      null,
      true,
    );
    return states;
  }

  const xs = XS.slice(0, n);
  const top = () => stack[stack.length - 1];

  const fact = (k: number): number => {
    push({ label: `fact(${k})`, ret: null, note: k <= 1 ? "base case" : `needs fact(${k - 1})` });
    snap(k <= 1 ? `Call fact(${k}). The base case: no more recursion.` : `Call fact(${k}). ${k} > 1, so it must wait for fact(${k - 1}).`);
    if (k <= 1) {
      top().ret = 1;
      snap(`fact(${k}) returns 1 immediately. This frame pops and the value 1 flows back down.`);
      stack.pop();
      return 1;
    }
    const r = fact(k - 1);
    const v = k * r;
    top().ret = v;
    top().note = `${k} x ${r}`;
    snap(`fact(${k - 1}) handed back ${r}. Now fact(${k}) = ${k} x ${r} = ${v}, and it returns ${v}.`, r);
    stack.pop();
    return v;
  };

  const sum = (i: number): number => {
    push({ label: `total(i=${i})`, ret: null, note: i === xs.length ? "base case" : `needs total(i=${i + 1})` });
    snap(
      i === xs.length
        ? `Call total(i=${i}). i == len(xs), the base case: an empty tail sums to 0.`
        : `Call total(i=${i}). It owns xs[${i}] = ${xs[i]} and waits for the sum of everything after it.`,
    );
    if (i === xs.length) {
      top().ret = 0;
      snap(`total(i=${i}) returns 0.`);
      stack.pop();
      return 0;
    }
    const r = sum(i + 1);
    const v = xs[i] + r;
    top().ret = v;
    top().note = `${xs[i]} + ${r}`;
    snap(`The tail returned ${r}. total(i=${i}) = xs[${i}] + ${r} = ${xs[i]} + ${r} = ${v}, and it returns ${v}.`, r);
    stack.pop();
    return v;
  };

  const answer = kind === "fact" ? fact(n) : sum(0);
  snap(`The stack is empty again. Final answer: ${answer}. Every frame was pushed once and popped once.`, answer);
  return states;
}

function StackRun({ states, kind, broken, n }: { states: StackState[]; kind: "fact" | "sum"; broken: boolean; n: number }) {
  const st = useStepper(states.length, { interval: 1000 });
  const s = states[st.i];
  const code =
    kind === "fact"
      ? broken
        ? "def fact(n):\n    return n * fact(n - 1)   # no base case!"
        : "def fact(n):\n    if n <= 1: return 1        # base case\n    return n * fact(n - 1)   # shrink and recurse"
      : "def total(xs, i=0):\n    if i == len(xs): return 0   # base case\n    return xs[i] + total(xs, i + 1)";
  const bottomUp = s.stack;
  return (
    <div className="space-y-4">
      <Readouts cols={4}>
        <Readout label="Depth now" value={s.stack.length} />
        <Readout label="Max depth" value={s.maxDepth} />
        <Readout label="Calls so far" value={s.calls} />
        <Readout label="Value flowing back" value={s.flow === null ? "-" : s.flow} color={C.green} />
      </Readouts>
      <div className="grid gap-4 md:grid-cols-[1fr_1.15fr]">
        <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-3 text-[12.5px] leading-relaxed text-zinc-100">{code}</pre>
        <div className="flex min-h-[220px] flex-col-reverse gap-1.5 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-2">
          {bottomUp.length === 0 && <div className="py-8 text-center text-sm text-zinc-500">call stack is empty</div>}
          {bottomUp.map((f, idx) => {
            const isTop = idx === bottomUp.length - 1;
            const color = s.error ? C.red : f.ret !== null ? C.green : C.blue;
            return (
              <div
                key={`${f.label}-${idx}`}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm"
                style={{
                  backgroundColor: tint(color, isTop ? 0.78 : 0.9),
                  boxShadow: `inset 0 0 0 ${isTop ? 2 : 1}px ${isTop ? color : tint(color, 0.5)}`,
                }}
              >
                <span className="font-mono font-semibold text-zinc-900">{f.label}</span>
                <span className="text-xs text-zinc-600">{f.note}</span>
                <span className="min-w-[4.5rem] text-right font-mono text-xs font-semibold" style={{ color: f.ret !== null ? C.green : "#a1a1aa" }}>
                  {f.ret !== null ? `returns ${f.ret}` : "waiting"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <Narration>{s.text}</Narration>
      <StepControls stepper={st} />
      <div className="sr-only">{`Trace for ${kind} with n=${n}`}</div>
    </div>
  );
}

export function CallStackFigure() {
  const [kind, setKind] = useState<"fact" | "sum">("fact");
  const [n, setN] = useState(4);
  const [broken, setBroken] = useState(false);
  const isBroken = kind === "fact" && broken;
  const states = useMemo(() => traceStack(kind, n, isBroken), [kind, n, isBroken]);
  return (
    <Figure
      title="Watch the call stack grow and unwind"
      caption="Frames pile up on the way down and the answer is built on the way back up. Flip on 'remove base case' to see why every recursion needs one."
      controls={
        <ControlGrid cols={3}>
          <Segmented
            label="Function"
            options={[
              { value: "fact", label: "factorial(n)" },
              { value: "sum", label: "sum of list" },
            ]}
            value={kind}
            onChange={(v) => setKind(v as "fact" | "sum")}
          />
          <Slider label={kind === "fact" ? "n" : "list length"} value={n} onChange={setN} min={2} max={5} step={1} />
          <Toggle label="Remove base case (factorial only)" checked={isBroken} onChange={setBroken} />
        </ControlGrid>
      }
    >
      <StackRun key={`${kind}-${n}-${isBroken}`} states={states} kind={kind} broken={isBroken} n={n} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Generic DFS tree (subsets, permutations, combination sum)        */
/* ------------------------------------------------------------------ */

type TNode = { id: number; parent: number; depth: number; x: number; edge: string; label: string; kind: "inner" | "result" | "fail" | "cut"; path: string };
type TStep = { node: number; phase: "choose" | "collect" | "unchoose" | "cut" | "done"; maxId: number; results: number; text: string };
type Built = { nodes: TNode[]; steps: TStep[]; results: string[]; leaves: number; maxDepth: number };

function makeBuilder() {
  const nodes: TNode[] = [];
  const steps: TStep[] = [];
  const results: string[] = [];
  const add = (parent: number, edge: string, path: string, kind: TNode["kind"], label = "") => {
    const id = nodes.length;
    nodes.push({ id, parent, depth: parent < 0 ? 0 : nodes[parent].depth + 1, x: 0, edge, label, kind, path });
    return id;
  };
  const step = (node: number, phase: TStep["phase"], text: string) =>
    steps.push({ node, phase, maxId: nodes.length - 1, results: results.length, text });
  const finish = (): Built => {
    const kids: number[][] = nodes.map(() => []);
    for (const nd of nodes) if (nd.parent >= 0) kids[nd.parent].push(nd.id);
    let leaf = 0;
    for (const nd of nodes) if (kids[nd.id].length === 0) nd.x = leaf++;
    for (let i = nodes.length - 1; i >= 0; i--) {
      if (kids[i].length) nodes[i].x = (nodes[kids[i][0]].x + nodes[kids[i][kids[i].length - 1]].x) / 2;
    }
    return { nodes, steps, results, leaves: leaf, maxDepth: Math.max(...nodes.map((nd) => nd.depth)) };
  };
  return { nodes, results, add, step, finish };
}

function buildSubsets(n: number): Built {
  const b = makeBuilder();
  const rec = (i: number, path: number[], parent: number, edge: string, verb: string) => {
    const id = b.add(parent, edge, fmtPath(path), i === n ? "result" : "inner");
    b.step(
      id,
      "choose",
      parent < 0 ? `Start with an empty path. We decide, element by element, whether to take it.` : `${verb}: path = ${fmtPath(path)}.`,
    );
    if (i === n) {
      b.results.push(fmtPath(path));
      b.step(id, "collect", `All ${n} decisions made, so this leaf is one complete subset. Record ${fmtPath(path)}.`);
    } else {
      rec(i + 1, [...path, i + 1], id, `+${i + 1}`, `Take ${i + 1}`);
      rec(i + 1, path, id, `−${i + 1}`, `Skip ${i + 1}`);
    }
    if (parent >= 0) b.step(parent, "unchoose", `Branch "${edge}" is fully explored. Un-choose it: path back to ${b.nodes[parent].path}.`);
    else b.step(id, "done", `Finished. ${b.results.length} subsets collected, which is 2^${n} = ${2 ** n}.`);
  };
  rec(0, [], -1, "", "");
  return b.finish();
}

function buildPerms(n: number): Built {
  const b = makeBuilder();
  const rec = (path: number[], parent: number, edge: string, picked: number) => {
    const id = b.add(parent, edge, fmtPath(path), path.length === n ? "result" : "inner");
    b.step(id, "choose", parent < 0 ? "Start with an empty path. At each level we pick one unused element." : `Choose ${picked}: path = ${fmtPath(path)}.`);
    if (path.length === n) {
      b.results.push(fmtPath(path));
      b.step(id, "collect", `The path uses all ${n} elements: record the permutation ${fmtPath(path)}.`);
    } else {
      for (let e = 1; e <= n; e++) if (!path.includes(e)) rec([...path, e], id, `${e}`, e);
    }
    if (parent >= 0) b.step(parent, "unchoose", `Un-choose ${picked}: path back to ${b.nodes[parent].path}, freeing ${picked} for other branches.`);
    else b.step(id, "done", `Finished. ${b.results.length} permutations collected, which is ${n}! = ${b.results.length}.`);
  };
  rec([], -1, "", 0);
  return b.finish();
}

const CANDS = [2, 3, 5];

function buildCombos(target: number, prune: boolean): Built {
  const b = makeBuilder();
  const rec = (start: number, rem: number, path: number[], parent: number, edge: string, c: number) => {
    const kind: TNode["kind"] = rem === 0 ? "result" : rem < 0 ? "fail" : "inner";
    const id = b.add(parent, edge, fmtPath(path), kind, String(rem));
    if (kind === "fail") {
      b.step(id, "cut", `Add ${c}: remaining = ${rem} < 0. Overshot, so this call returns at once. That call was wasted work.`);
    } else {
      b.step(
        id,
        "choose",
        parent < 0 ? `Start: remaining = ${target}. Candidates ${fmtPath(CANDS)} may be reused.` : `Add ${c}: path = ${fmtPath(path)}, remaining = ${rem}.`,
      );
      if (kind === "result") {
        b.results.push(fmtPath(path));
        b.step(id, "collect", `Remaining is exactly 0: record ${fmtPath(path)}.`);
      } else {
        for (let i = start; i < CANDS.length; i++) {
          const cand = CANDS[i];
          if (prune && cand > rem) {
            const cid = b.add(id, `+${cand}`, fmtPath([...path, cand]), "cut", "✂");
            b.step(cid, "cut", `${cand} > remaining ${rem}. The list is sorted, so ${cand} and everything after it overshoot. Prune: do not even call.`);
            break;
          }
          rec(i, rem - cand, [...path, cand], id, `+${cand}`, cand);
        }
      }
    }
    if (parent >= 0) b.step(parent, "unchoose", `Back up: un-choose ${c}, path = ${b.nodes[parent].path}.`);
    else b.step(id, "done", `Finished with ${b.results.length} combinations.`);
  };
  rec(0, target, [], -1, "", 0);
  return b.finish();
}

const PHASE: Record<TStep["phase"], { label: string; color: string }> = {
  choose: { label: "CHOOSE", color: C.blue },
  collect: { label: "COLLECT", color: C.green },
  unchoose: { label: "UN-CHOOSE", color: C.orange },
  cut: { label: "CUT", color: C.red },
  done: { label: "DONE", color: "#71717a" },
};

const UNIT = 36;
const DY = 56;

function ancestors(nodes: TNode[], id: number): Set<number> {
  const set = new Set<number>();
  let k = id;
  while (k >= 0) {
    set.add(k);
    k = nodes[k].parent;
  }
  return set;
}

function TreeCanvas({ built, step }: { built: Built; step: TStep }) {
  const { nodes } = built;
  const onPath = ancestors(nodes, step.node);
  const W = 40 + Math.max(built.leaves - 1, 1) * UNIT;
  const H = 44 + built.maxDepth * DY;
  const px = (x: number) => 20 + x * UNIT + (built.leaves <= 1 ? W / 2 - 20 : 0);
  const py = (d: number) => 22 + d * DY;
  const phase = PHASE[step.phase];
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full" style={{ minWidth: Math.min(W, 560), maxWidth: W * 1.25 }} role="img" aria-label="Recursion tree being explored depth first">
        {nodes.map((nd) => {
          if (nd.parent < 0) return null;
          const p = nodes[nd.parent];
          const seen = nd.id <= step.maxId;
          const hot = onPath.has(nd.id);
          const skip = nd.edge.startsWith("−") || nd.kind === "cut";
          return (
            <g key={`e${nd.id}`}>
              <line
                x1={px(p.x)}
                y1={py(p.depth)}
                x2={px(nd.x)}
                y2={py(nd.depth)}
                stroke={hot ? C.blue : seen ? "#a1a1aa" : "#e4e4e7"}
                strokeWidth={hot ? 2.6 : 1.4}
                strokeDasharray={skip ? "4 3" : undefined}
              />
              {seen && (
                <text
                  x={(px(p.x) + px(nd.x)) / 2}
                  y={(py(p.depth) + py(nd.depth)) / 2 - 2}
                  textAnchor="middle"
                  fontSize={10}
                  fill={hot ? C.blue : "#71717a"}
                  stroke="#fff"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {nd.edge}
                </text>
              )}
            </g>
          );
        })}
        {nodes.map((nd) => {
          const seen = nd.id <= step.maxId;
          const cur = nd.id === step.node;
          const hot = onPath.has(nd.id);
          let fill = "#ffffff";
          let stroke = "#d4d4d8";
          let sw = 1.4;
          if (seen) {
            if (nd.kind === "result") [fill, stroke] = [tint(C.green, 0.7), C.green];
            else if (nd.kind === "fail") [fill, stroke] = [tint(C.red, 0.75), C.red];
            else if (nd.kind === "cut") [fill, stroke] = [tint(C.orange, 0.75), C.orange];
            else [fill, stroke] = ["#f4f4f5", "#a1a1aa"];
            if (hot) [fill, stroke, sw] = [nd.kind === "inner" ? tint(C.blue, 0.75) : fill, nd.kind === "inner" ? C.blue : stroke, 2.4];
          }
          if (cur) [fill, stroke, sw] = [phase.color, "#18181b", 2.4];
          const r = nd.label ? 12 : 9;
          return (
            <g key={`n${nd.id}`} opacity={seen ? 1 : 0.45}>
              <circle cx={px(nd.x)} cy={py(nd.depth)} r={r} fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={nd.kind === "cut" ? "3 2" : undefined} />
              {nd.label && seen && (
                <text x={px(nd.x)} y={py(nd.depth) + 3.5} textAnchor="middle" fontSize={nd.kind === "cut" ? 11 : 10.5} fontWeight={600} fill={cur ? "#fff" : "#27272a"}>
                  {nd.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function TreeRun({ built, extra, legend }: { built: Built; extra: { label: string; value: ReactNode; color?: string }[]; legend: ReactNode }) {
  const st = useStepper(built.steps.length, { interval: 450 });
  const s = built.steps[st.i];
  const phase = PHASE[s.phase];
  const calls = built.nodes.filter((nd) => nd.id <= s.maxId && nd.kind !== "cut").length;
  return (
    <div className="space-y-4">
      <Readouts cols={4}>
        <Readout label="Calls made" value={calls} />
        <Readout label="Depth now" value={built.nodes[s.node].depth} />
        <Readout label="Results" value={s.results} color={C.green} />
        {extra.map((e) => (
          <Readout key={e.label} label={e.label} value={e.value} color={e.color} />
        ))}
      </Readouts>
      <TreeCanvas built={built} step={s} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide text-white" style={{ backgroundColor: phase.color }}>
          {phase.label}
        </span>
        <span className="text-zinc-600">
          current path <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[13px] text-zinc-900">{built.nodes[s.node].path}</code>
        </span>
        <span className="text-xs text-zinc-500">{legend}</span>
      </div>
      <div className="flex min-h-[2rem] flex-wrap gap-1.5">
        {built.results.slice(0, s.results).map((r, idx) => (
          <code key={`${r}-${idx}`} className="rounded-md px-1.5 py-0.5 font-mono text-xs text-zinc-900" style={{ backgroundColor: tint(C.green, 0.8), boxShadow: `inset 0 0 0 1px ${C.green}` }}>
            {r}
          </code>
        ))}
        {s.results === 0 && <span className="text-xs text-zinc-400">results collected at leaves appear here</span>}
      </div>
      <Narration>{s.text}</Narration>
      <StepControls stepper={st} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => st.set(st.i + 10)}>
          Skip 10 steps
        </Button>
        <Button size="sm" variant="ghost" onClick={() => st.set(built.steps.length - 1)}>
          Jump to end
        </Button>
      </div>
    </div>
  );
}

export function DecisionTreeFigure() {
  const [mode, setMode] = useState<"subsets" | "perms">("subsets");
  const [n, setN] = useState(3);
  const built = useMemo(() => (mode === "subsets" ? buildSubsets(n) : buildPerms(n)), [mode, n]);
  const total = mode === "subsets" ? 2 ** n : [1, 1, 2, 6, 24][n];
  return (
    <Figure
      title="Grow a decision tree depth first"
      caption="The blue path is the current partial solution. Every CHOOSE is matched by an UN-CHOOSE, which is exactly what makes backtracking correct. Leaves turn green and drop their path into the results."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Problem"
            options={[
              { value: "subsets", label: "Subsets (take / skip)" },
              { value: "perms", label: "Permutations (pick unused)" },
            ]}
            value={mode}
            onChange={(v) => setMode(v as "subsets" | "perms")}
          />
          <Slider label="n (elements 1..n)" value={n} onChange={setN} min={2} max={4} step={1} />
        </ControlGrid>
      }
    >
      <TreeRun
        key={`${mode}-${n}`}
        built={built}
        extra={[{ label: mode === "subsets" ? `2^${n} expected` : `${n}! expected`, value: total, color: C.violet }]}
        legend={mode === "subsets" ? "edge +k = take k (solid), −k = skip k (dashed)" : "edge label = element picked"}
      />
    </Figure>
  );
}

export function CombinationSumFigure() {
  const [target, setTarget] = useState(8);
  const [prune, setPrune] = useState(true);
  const built = useMemo(() => buildCombos(target, prune), [target, prune]);
  const other = useMemo(() => buildCombos(target, !prune), [target, prune]);
  const callsOf = (b: Built) => b.nodes.filter((nd) => nd.kind !== "cut").length;
  return (
    <Figure
      title="Pruning: combination sum"
      caption={`Find all multisets of ${fmtPath(CANDS)} that add up to the target (reuse allowed). Node numbers show the remaining sum. Turn pruning off and watch overshooting branches (red) get called just to return immediately.`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="Target sum" value={target} onChange={setTarget} min={5} max={10} step={1} />
          <Toggle label="Prune when candidate > remaining" checked={prune} onChange={setPrune} />
        </ControlGrid>
      }
    >
      <TreeRun
        key={`${target}-${prune}`}
        built={built}
        extra={[
          { label: "Total calls (full run)", value: callsOf(built), color: C.violet },
          { label: prune ? "Without pruning" : "With pruning", value: callsOf(other), color: "#71717a" },
        ]}
        legend="red = overshoot (wasted call), orange scissors = pruned before calling, green = valid combination"
      />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. N-Queens                                                         */
/* ------------------------------------------------------------------ */

type QKind = "start" | "place" | "dead" | "back" | "solved";
type QState = { cols: number[]; kind: QKind; fr: number; fc: number; nodes: number; backs: number; checks: number; text: string };

function traceQueens(n: number): QState[] {
  const states: QState[] = [];
  const cols: number[] = [];
  let nodes = 0;
  let backs = 0;
  let checks = 0;
  const snap = (kind: QKind, fr: number, fc: number, text: string) => states.push({ cols: [...cols], kind, fr, fc, nodes, backs, checks, text });
  const safe = (r: number, c: number) => cols.every((cc, rr) => cc !== c && Math.abs(cc - c) !== r - rr);
  snap("start", 0, -1, `Empty ${n} x ${n} board. We fill one row at a time, so two queens can never share a row.`);
  const rec = (r: number): boolean => {
    const skipped: number[] = [];
    let placed = false;
    for (let c = 0; c < n; c++) {
      checks++;
      if (!safe(r, c)) {
        skipped.push(c);
        continue;
      }
      cols.push(c);
      nodes++;
      placed = true;
      const why = skipped.length ? `Columns ${skipped.join(", ")} are attacked or already tried. ` : "";
      if (r === n - 1) {
        snap("solved", r, c, `Row ${r}: ${why}place the last queen at column ${c}. All ${n} queens are safe: first solution found.`);
        return true;
      }
      snap("place", r, c, `Row ${r}: ${why}place a queen at column ${c} (choose). Red squares in the rows below are now attacked.`);
      if (rec(r + 1)) return true;
      cols.pop();
      backs++;
      snap("back", r, c, `Un-choose the queen at (${r}, ${c}) and try the next column in row ${r}.`);
      skipped.push(c);
    }
    snap(
      "dead",
      r,
      -1,
      placed
        ? `Row ${r}: every column has been tried and none leads to a solution. Return failure to row ${r - 1}.`
        : `Row ${r}: every square is attacked. Dead end: backtrack to row ${r - 1} without trying anything here.`,
    );
    return false;
  };
  rec(0);
  return states;
}

function fullStats(n: number): { nodes: number; solutions: number } {
  const cols: number[] = [];
  let nodes = 0;
  let solutions = 0;
  const rec = (r: number) => {
    if (r === n) {
      solutions++;
      return;
    }
    for (let c = 0; c < n; c++) {
      if (cols.every((cc, rr) => cc !== c && Math.abs(cc - c) !== r - rr)) {
        cols.push(c);
        nodes++;
        rec(r + 1);
        cols.pop();
      }
    }
  };
  rec(0);
  return { nodes, solutions };
}

function chooseNK(a: number, k: number): number {
  let res = 1;
  for (let i = 1; i <= k; i++) res = (res * (a - k + i)) / i;
  return Math.round(res);
}

function attacked(cols: number[], r: number, c: number): boolean {
  return cols.some((cc, rr) => cc === c || Math.abs(cc - c) === r - rr);
}

function QueensRun({ states, n }: { states: QState[]; n: number }) {
  const st = useStepper(states.length, { interval: 350 });
  const s = states[st.i];
  const stats = useMemo(() => fullStats(n), [n]);
  const nextRow = s.cols.length;
  const kindColor: Record<QKind, string> = { start: "#71717a", place: C.blue, dead: C.red, back: C.orange, solved: C.green };
  const kindLabel: Record<QKind, string> = { start: "START", place: "CHOOSE", dead: "DEAD END", back: "UN-CHOOSE", solved: "SOLVED" };
  return (
    <div className="space-y-4">
      <Readouts cols={4}>
        <Readout label="Queens placed (nodes)" value={s.nodes} color={C.blue} />
        <Readout label="Backtracks" value={s.backs} color={C.orange} />
        <Readout label="Squares tested" value={s.checks} />
        <Readout label="Brute force n^n boards" value={big(n ** n)} color="#71717a" sub={`C(${n * n},${n}) = ${big(chooseNK(n * n, n))} if rows are not fixed`} />
      </Readouts>
      <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-start">
        <div className="mx-auto w-full max-w-[380px]">
          <div className="grid overflow-hidden rounded-lg border border-zinc-300" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {Array.from({ length: n * n }, (_, idx) => {
              const r = Math.floor(idx / n);
              const c = idx % n;
              const base = (r + c) % 2 === 0 ? "#fafafa" : "#e4e4e7";
              const hasQ = s.cols[r] === c;
              const atk = r >= nextRow && attacked(s.cols, r, c);
              const isFocus = r === s.fr && c === s.fc;
              const ghost = s.kind === "back" && isFocus;
              const rowDead = s.kind === "dead" && r === s.fr;
              let ring = "none";
              if (isFocus && s.kind === "place") ring = `inset 0 0 0 3px ${C.blue}`;
              else if (isFocus && s.kind === "solved") ring = `inset 0 0 0 3px ${C.green}`;
              else if (ghost) ring = `inset 0 0 0 3px ${C.orange}`;
              else if (rowDead) ring = `inset 0 0 0 2px ${C.red}`;
              return (
                <div
                  key={idx}
                  className="flex aspect-square items-center justify-center text-[clamp(16px,4.6vw,28px)] leading-none"
                  style={{ backgroundColor: atk ? tint(C.red, 0.66) : base, boxShadow: ring, color: ghost ? C.orange : "#18181b" }}
                  aria-label={hasQ ? `queen at row ${r} column ${c}` : undefined}
                >
                  {hasQ ? "♛" : ghost ? "♛" : atk ? <span className="text-[0.55em] text-red-400">{"×"}</span> : ""}
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 text-center text-xs text-zinc-500">red squares are attacked by a queen above; the orange ghost queen was just removed</div>
        </div>
        <div className="space-y-3">
          <span className="inline-block rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide text-white" style={{ backgroundColor: kindColor[s.kind] }}>
            {kindLabel[s.kind]}
          </span>
          <Narration>{s.text}</Narration>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm leading-relaxed text-zinc-700">
            Searching <b>every</b> solution for n = {n} places only <b className="text-zinc-900">{big(stats.nodes)}</b> queens in total ({stats.solutions} solutions found), versus{" "}
            <b className="text-zinc-900">{big(n ** n)}</b> boards if you enumerated one queen per row blindly. Pruning cuts whole subtrees the moment a queen is attacked.
          </div>
        </div>
      </div>
      <StepControls stepper={st} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => st.set(st.i + 10)}>
          Skip 10 steps
        </Button>
        <Button size="sm" variant="ghost" onClick={() => st.set(states.length - 1)}>
          Jump to the solution
        </Button>
      </div>
    </div>
  );
}

export function NQueensFigure() {
  const [n, setN] = useState(6);
  const states = useMemo(() => traceQueens(n), [n]);
  return (
    <Figure
      title="N-Queens: place, attack, backtrack"
      caption="Queens go in row by row. When a row has no safe square the search retreats one row, moves that queen right, and tries again. Compare the queens placed with the brute-force count."
      controls={<Slider label="Board size n" value={n} onChange={setN} min={4} max={8} step={1} />}
    >
      <QueensRun key={n} states={states} n={n} />
    </Figure>
  );
}
