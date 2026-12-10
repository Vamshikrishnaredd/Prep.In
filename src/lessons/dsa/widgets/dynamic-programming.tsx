"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { Key, TreeSvg, tint } from "./_shared-b";
import type { TreeEdgeSpec, TreeNodeSpec } from "./_shared-b";

/* ------------------------------------------------------------------ */
/* Small SVG helper: an arrow with a head, shortened at both ends.     */
/* ------------------------------------------------------------------ */

function Link({ a, b, color, w = 2, dash, pad = 12 }: { a: [number, number]; b: [number, number]; color: string; w?: number; dash?: string; pad?: number }) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const x1 = a[0] + ux * pad;
  const y1 = a[1] + uy * pad;
  const x2 = b[0] - ux * pad;
  const y2 = b[1] - uy * pad;
  const s = 6 + w;
  const p1 = [x2 - ux * s - uy * s * 0.55, y2 - uy * s + ux * s * 0.55];
  const p2 = [x2 - ux * s + uy * s * 0.55, y2 - uy * s - ux * s * 0.55];
  const f = (v: number) => v.toFixed(2);
  return (
    <g>
      <line x1={f(x1)} y1={f(y1)} x2={f(x2)} y2={f(y2)} stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" />
      <polygon points={`${f(x2)},${f(y2)} ${f(p1[0])},${f(p1[1])} ${f(p2[0])},${f(p2[1])}`} fill={color} />
    </g>
  );
}

const INF = Number.POSITIVE_INFINITY;
const show = (v: number) => (v === INF ? "∞" : String(v));

/* ================================================================== */
/* 1. Fibonacci recursion tree with a memo toggle                      */
/* ================================================================== */

type FNode = { id: number; n: number; parent: number; depth: number; hit: boolean; x: number };

function buildFib(n: number, memo: boolean): FNode[] {
  const nodes: FNode[] = [];
  const kids: number[][] = [];
  const seen = new Set<number>();
  function go(k: number, parent: number, depth: number): number {
    const id = nodes.length;
    const hit = memo && seen.has(k);
    nodes.push({ id, n: k, parent, depth, hit, x: 0 });
    kids.push([]);
    seen.add(k);
    if (hit || k < 2) return id;
    kids[id].push(go(k - 1, id, depth + 1));
    kids[id].push(go(k - 2, id, depth + 1));
    return id;
  }
  go(n, -1, 0);
  // leaves get consecutive slots, parents sit above the middle of their kids
  let slot = 0;
  function place(id: number) {
    if (kids[id].length === 0) {
      nodes[id].x = slot++;
      return;
    }
    for (const c of kids[id]) place(c);
    nodes[id].x = (nodes[kids[id][0]].x + nodes[kids[id][kids[id].length - 1]].x) / 2;
  }
  place(0);
  const span = Math.max(1, slot - 1);
  for (const nd of nodes) nd.x = slot <= 1 ? 0.5 : nd.x / span;
  return nodes;
}

const FIB_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet];

function fibCalls(n: number): number {
  let a = 0;
  let b = 1;
  for (let i = 0; i < n + 1; i++) [a, b] = [b, a + b];
  return 2 * a - 1; // calls(n) = 2*F(n+1) - 1
}

export function FibTreeWidget() {
  const [n, setN] = useState(5);
  const [memo, setMemo] = useState(false);
  const full = useMemo(() => buildFib(n, false), [n]);
  const pruned = useMemo(() => buildFib(n, true), [n]);
  const nodes = memo ? pruned : full;
  const st = useStepper(nodes.length, { interval: 600 });
  const k = Math.min(st.i, nodes.length - 1);

  const { specs, edges } = useMemo(() => {
    const sp: TreeNodeSpec[] = nodes.map((nd) => ({ id: nd.id, label: String(nd.n), x: nd.x, depth: nd.depth }));
    const ed: TreeEdgeSpec[] = nodes.filter((nd) => nd.parent >= 0).map((nd) => ({ from: nd.parent, to: nd.id }));
    return { specs: sp, edges: ed };
  }, [nodes]);
  const depth = n;

  const counts: number[] = Array.from({ length: n + 1 }, () => 0);
  for (let j = 0; j <= k; j++) counts[nodes[j].n]++;
  const cur = nodes[k];
  const firstTime = counts[cur.n] === 1;

  let text: string;
  if (cur.hit) text = `Call #${k + 1}: fib(${cur.n}) was already solved, so the memo returns it instantly. No children, the whole subtree is pruned.`;
  else if (cur.n < 2) text = `Call #${k + 1}: fib(${cur.n}) is a base case, it returns ${cur.n} straight away.`;
  else if (firstTime) text = `Call #${k + 1}: fib(${cur.n}), the first time we meet this subproblem. It calls fib(${cur.n - 1}) and fib(${cur.n - 2}).`;
  else text = `Call #${k + 1}: fib(${cur.n}) again. Same answer as before, but without a memo we recompute its entire subtree from scratch.`;

  const distinct = counts.filter((c) => c > 0).length;

  return (
    <Figure
      title="Fibonacci recursion tree"
      caption="Same color = same subproblem. Turn the memo on and every repeat collapses into a one-step lookup."
      controls={
        <ControlGrid cols={3}>
          <Slider
            label="n"
            value={n}
            min={2}
            max={6}
            step={1}
            onChange={(v) => {
              setN(v);
              st.reset();
            }}
          />
          <Toggle
            label="Memoize"
            checked={memo}
            onChange={(v) => {
              setMemo(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Calls so far" value={k + 1} color={memo ? C.green : C.red} />
        <Readout label="Calls in total" value={nodes.length} sub={memo ? "with memo" : "no memo"} />
        <Readout label="Distinct subproblems" value={n + 1} sub={`seen so far: ${distinct}`} />
        <Readout label={`At n = 30`} value={memo ? "59 calls" : fibCalls(30).toLocaleString("en-US")} color={memo ? C.green : C.red} sub={memo ? "2n − 1" : "2·F(31) − 1"} />
      </Readouts>
      <TreeSvg
        specs={specs}
        edges={edges}
        depth={depth}
        minDepth={depth}
        width={640}
        r={15}
        levelGap={54}
        ariaLabel={`Recursion tree of fib(${n})${memo ? " with memoization" : ""}`}
        look={(id) => {
          const nd = nodes[id];
          const col = FIB_COLORS[nd.n % FIB_COLORS.length];
          return {
            fill: nd.hit ? "#ffffff" : tint(col, 0.55),
            stroke: col,
            text: C.ink,
            dashed: nd.hit,
            opacity: id <= k ? 1 : 0.1,
            ring: id === k ? C.ink : undefined,
            pop: id === k,
          };
        }}
        linkLook={(_from, to) => ({ color: C.muted, opacity: to <= k ? 0.8 : 0.08 })}
      />
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        {counts.map((c, m) => (
          <Key key={m} color={FIB_COLORS[m % FIB_COLORS.length]}>
            fib({m}) &times; {c}
          </Key>
        ))}
      </div>
      <Narration>{text}</Narration>
    </Figure>
  );
}

/* ================================================================== */
/* 2. 0/1 knapsack table                                               */
/* ================================================================== */

const ITEMS = [
  { name: "A", w: 3, v: 4 },
  { name: "B", w: 4, v: 5 },
  { name: "C", w: 2, v: 3 },
  { name: "D", w: 5, v: 8 },
];

type KCur = { i: number; c: number; skip: number; take: number | null; choice: "skip" | "take" };
type KState = { filled: number; cur: KCur | null; path: [number, number][]; taken: number[]; tcell: [number, number] | null; note: string };

function knapsack(W: number) {
  const n = ITEMS.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array.from({ length: W + 1 }, () => 0));
  const states: KState[] = [{ filled: 0, cur: null, path: [], taken: [], tcell: null, note: "Row 0 (no items yet) is all zeros. We will fill the table one row at a time, item by item." }];
  let filled = 0;
  for (let i = 1; i <= n; i++) {
    const { name, w, v } = ITEMS[i - 1];
    for (let c = 0; c <= W; c++) {
      const skip = dp[i - 1][c];
      const take = c >= w ? dp[i - 1][c - w] + v : null;
      const choice: "skip" | "take" = take !== null && take > skip ? "take" : "skip";
      dp[i][c] = choice === "take" ? (take as number) : skip;
      filled++;
      let note: string;
      if (take === null) note = `Item ${name} (w=${w}) does not fit in capacity ${c}, so the only option is skip: dp[${i - 1}][${c}] = ${skip}.`;
      else if (take > skip) note = `Capacity ${c}, item ${name}: skip = ${skip}, take = dp[${i - 1}][${c - w}] + ${v} = ${take}. Taking wins, dp = ${take}.`;
      else if (take === skip) note = `Capacity ${c}, item ${name}: skip = ${skip}, take = ${take}. A tie, so we keep skip (fewer items): dp = ${skip}.`;
      else note = `Capacity ${c}, item ${name}: skip = ${skip}, take = ${take}. Skipping is better, dp = ${skip}.`;
      states.push({ filled, cur: { i, c, skip, take, choice }, path: [], taken: [], tcell: null, note });
    }
  }
  // traceback
  let c = W;
  const path: [number, number][] = [[n, W]];
  const taken: number[] = [];
  states.push({ filled, cur: null, path: path.slice(), taken: [], tcell: [n, W], note: `Table done: the best value is dp[${n}][${W}] = ${dp[n][W]}. To recover the items, start at the bottom-right cell and walk back up.` });
  for (let i = n; i >= 1; i--) {
    const { name, w } = ITEMS[i - 1];
    const here = dp[i][c];
    const above = dp[i - 1][c];
    const before: [number, number] = [i, c];
    let note: string;
    if (here !== above) {
      taken.push(i);
      note = `dp[${i}][${c}] = ${here} differs from the cell above (${above}), so item ${name} must have been taken. Remaining capacity ${c} − ${w} = ${c - w}.`;
      c -= w;
    } else {
      note = `dp[${i}][${c}] = ${here} equals the cell above, so item ${name} was skipped. Capacity stays ${c}.`;
    }
    path.push([i - 1, c]);
    states.push({ filled, cur: null, path: path.slice(), taken: taken.slice(), tcell: before, note });
  }
  return { dp, states };
}

export function KnapsackWidget() {
  const [W, setW] = useState(8);
  const { dp, states } = useMemo(() => knapsack(W), [W]);
  const st = useStepper(states.length, { interval: 350 });
  const s = states[Math.min(st.i, states.length - 1)];
  const n = ITEMS.length;
  const cw = 46;
  const ch = 34;
  const labelW = 118;
  const headH = 30;
  const width = labelW + (W + 1) * cw + 4;
  const height = headH + (n + 1) * ch + 6;
  const cx = (c: number) => labelW + c * cw + cw / 2;
  const cy = (i: number) => headH + i * ch + ch / 2;
  const maxV = Math.max(1, dp[n][W]);
  const onPath = new Set(s.path.map(([i, c]) => `${i},${c}`));
  const totalW = s.taken.reduce((a, i) => a + ITEMS[i - 1].w, 0);
  const totalV = s.taken.reduce((a, i) => a + ITEMS[i - 1].v, 0);
  const traceDone = s.tcell !== null && s.path.length === n + 1;

  return (
    <Figure
      title="0/1 knapsack: fill the table, then trace back"
      caption="Each cell dp[i][c] = best value using the first i items with capacity c. Blue arrow = skip, orange arrow = take; the thick one wins."
      controls={
        <ControlGrid cols={2}>
          <Slider
            label="Capacity"
            value={W}
            min={1}
            max={10}
            step={1}
            onChange={(v) => {
              setW(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Capacity" value={W} />
        <Readout label="Best value" value={st.atEnd || s.tcell ? dp[n][W] : "?"} color={C.green} sub="dp[n][W]" />
        <Readout label="Taken weight" value={s.tcell ? totalW : "-"} sub={`limit ${W}`} />
        <Readout label="Taken value" value={s.tcell ? totalV : "-"} />
      </Readouts>
      <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full select-none" role="img" aria-label="Knapsack dynamic programming table">
        {Array.from({ length: W + 1 }, (_, c) => (
          <text key={c} x={cx(c)} y={headH - 10} textAnchor="middle" fontSize={12} fill={C.muted}>
            {`c=${c}`}
          </text>
        ))}
        {Array.from({ length: n + 1 }, (_, i) => {
          const isTaken = s.taken.includes(i);
          return (
            <g key={i}>
              {isTaken && <rect x={2} y={headH + i * ch + 2} width={labelW - 8} height={ch - 4} rx={5} fill={tint(C.orange, 0.7)} />}
              <text x={8} y={cy(i) + 4} fontSize={12} fill={C.text} fontWeight={isTaken ? 700 : 400}>
                {i === 0 ? "no items" : `${ITEMS[i - 1].name}: w=${ITEMS[i - 1].w}, v=${ITEMS[i - 1].v}`}
              </text>
            </g>
          );
        })}
        {dp.map((row, i) =>
          row.map((v, c) => {
            const idx = (i - 1) * (W + 1) + c;
            const done = i === 0 || idx < s.filled;
            const isCur = s.cur !== null && s.cur.i === i && s.cur.c === c;
            const isSkipSrc = s.cur !== null && s.cur.i - 1 === i && s.cur.c === c;
            const isTakeSrc = s.cur !== null && s.cur.take !== null && s.cur.i - 1 === i && s.cur.c - ITEMS[s.cur.i - 1].w === c;
            const isTr = s.tcell !== null && s.tcell[0] === i && s.tcell[1] === c;
            let stroke: string = C.grid;
            let sw = 1;
            if (onPath.has(`${i},${c}`)) {
              stroke = C.green;
              sw = 2.5;
            }
            if (isSkipSrc) {
              stroke = C.blue;
              sw = 3;
            }
            if (isTakeSrc) {
              stroke = C.orange;
              sw = 3;
            }
            if (isCur || isTr) {
              stroke = C.ink;
              sw = 3;
            }
            return (
              <g key={`${i}-${c}`}>
                <rect
                  x={labelW + c * cw + 1.5}
                  y={headH + i * ch + 1.5}
                  width={cw - 3}
                  height={ch - 3}
                  rx={5}
                  fill={done ? mix("#ffffff", C.blue, 0.08 + (0.45 * v) / maxV) : "#f4f6f9"}
                  stroke={stroke}
                  strokeWidth={sw}
                />
                {done && (
                  <text x={cx(c)} y={cy(i) + 4.5} textAnchor="middle" fontSize={13} fill={C.ink} fontWeight={isCur ? 700 : 400}>
                    {v}
                  </text>
                )}
              </g>
            );
          }),
        )}
        {s.cur && (
          <g>
            <Link a={[cx(s.cur.c), cy(s.cur.i)]} b={[cx(s.cur.c), cy(s.cur.i - 1)]} color={C.blue} w={s.cur.choice === "skip" ? 3.5 : 1.5} dash={s.cur.choice === "skip" ? undefined : "4 3"} pad={13} />
            {s.cur.take !== null && (
              <Link
                a={[cx(s.cur.c), cy(s.cur.i)]}
                b={[cx(s.cur.c - ITEMS[s.cur.i - 1].w), cy(s.cur.i - 1)]}
                color={C.orange}
                w={s.cur.choice === "take" ? 3.5 : 1.5}
                dash={s.cur.choice === "take" ? undefined : "4 3"}
                pad={13}
              />
            )}
          </g>
        )}
      </svg>
      <Narration>
        {s.note}
        {traceDone && ` Items taken: ${s.taken.length ? s.taken.map((i) => ITEMS[i - 1].name).reverse().join(", ") : "none"} (weight ${totalW}, value ${totalV}).`}
      </Narration>
    </Figure>
  );
}

/* ================================================================== */
/* 3. LCS / edit distance grid                                         */
/* ================================================================== */

type Mode = "lcs" | "edit";
type Dir = "d" | "u" | "l";
type Pair = { a: string; b: string; op: "match" | "sub" | "del" | "ins" };
type GCur = { i: number; j: number; cands: { k: Dir; v: number }[]; pick: Dir };
type GState = { filled: number; cur: GCur | null; path: [number, number][]; pairs: Pair[]; note: string };

function gridTrace(a: string, b: string, mode: Mode) {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array.from({ length: n + 1 }, () => 0));
  const from: Dir[][] = Array.from({ length: m + 1 }, () => Array.from({ length: n + 1 }, () => "d" as Dir));
  if (mode === "edit") {
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
  }
  for (let i = 1; i <= m; i++) from[i][0] = "u";
  for (let j = 1; j <= n; j++) from[0][j] = "l";
  const states: GState[] = [{ filled: 0, cur: null, path: [], pairs: [], note: mode === "lcs" ? "Row 0 and column 0 are the empty-prefix base cases: the LCS with an empty string is 0." : "Row 0 and column 0 are the base cases: turning a prefix into the empty string (or back) costs its length." }];
  let filled = 0;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const eq = a[i - 1] === b[j - 1];
      let cands: { k: Dir; v: number }[];
      let note: string;
      if (mode === "lcs") {
        if (eq) {
          cands = [{ k: "d", v: dp[i - 1][j - 1] + 1 }];
          note = `'${a[i - 1]}' = '${b[j - 1]}': a match extends the best answer for the shorter prefixes, dp = ${dp[i - 1][j - 1]} + 1 = ${cands[0].v}.`;
        } else {
          const u = dp[i - 1][j];
          const l = dp[i][j - 1];
          cands = [
            { k: "u", v: u },
            { k: "l", v: l },
          ];
          note = `'${a[i - 1]}' ≠ '${b[j - 1]}': drop one letter and take the better neighbour, max(up ${u}, left ${l}) = ${Math.max(u, l)}.`;
        }
      } else if (eq) {
        cands = [{ k: "d", v: dp[i - 1][j - 1] }];
        note = `'${a[i - 1]}' = '${b[j - 1]}': the letters already agree, so the cost is the diagonal, ${cands[0].v}. No edit needed.`;
      } else {
        const d = dp[i - 1][j - 1] + 1;
        const u = dp[i - 1][j] + 1;
        const l = dp[i][j - 1] + 1;
        cands = [
          { k: "d", v: d },
          { k: "u", v: u },
          { k: "l", v: l },
        ];
        note = `'${a[i - 1]}' ≠ '${b[j - 1]}': substitute (diag + 1 = ${d}), delete (up + 1 = ${u}) or insert (left + 1 = ${l}). The cheapest is ${Math.min(d, u, l)}.`;
      }
      let pick = cands[0];
      for (const c of cands) if (mode === "lcs" ? c.v > pick.v : c.v < pick.v) pick = c;
      dp[i][j] = pick.v;
      from[i][j] = pick.k;
      filled++;
      states.push({ filled, cur: { i, j, cands, pick: pick.k }, path: [], pairs: [], note });
    }
  }
  // traceback
  let i = m;
  let j = n;
  const path: [number, number][] = [[i, j]];
  const pairs: Pair[] = [];
  states.push({ filled, cur: null, path: path.slice(), pairs: [], note: `Table done: the answer is dp[${m}][${n}] = ${dp[m][n]}. Now follow the stored choices from the bottom-right corner back to (0, 0).` });
  while (i > 0 || j > 0) {
    const f = from[i][j];
    let note: string;
    if (f === "d") {
      const eq = a[i - 1] === b[j - 1];
      pairs.push({ a: a[i - 1], b: b[j - 1], op: eq ? "match" : "sub" });
      note = eq ? `Diagonal: '${a[i - 1]}' matches '${b[j - 1]}', they line up.` : `Diagonal: substitute '${a[i - 1]}' → '${b[j - 1]}'.`;
      i--;
      j--;
    } else if (f === "u") {
      pairs.push({ a: a[i - 1], b: "-", op: "del" });
      note = mode === "lcs" ? `Up: '${a[i - 1]}' is not in the common subsequence.` : `Up: delete '${a[i - 1]}'.`;
      i--;
    } else {
      pairs.push({ a: "-", b: b[j - 1], op: "ins" });
      note = mode === "lcs" ? `Left: '${b[j - 1]}' is not in the common subsequence.` : `Left: insert '${b[j - 1]}'.`;
      j--;
    }
    path.push([i, j]);
    states.push({ filled, cur: null, path: path.slice(), pairs: pairs.slice(), note });
  }
  return { dp, states };
}

const OPCOL = { match: C.green, sub: C.orange, del: C.red, ins: C.violet } as const;

function cleanText(s: string) {
  return s.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 7);
}

export function SequenceGridWidget() {
  const [mode, setMode] = useState<Mode>("edit");
  const [a, setA] = useState("KITTEN");
  const [b, setB] = useState("SITTING");
  const { dp, states } = useMemo(() => gridTrace(a, b, mode), [a, b, mode]);
  const st = useStepper(states.length, { interval: 350 });
  const s = states[Math.min(st.i, states.length - 1)];
  const m = a.length;
  const n = b.length;
  const cw = 42;
  const ch = 34;
  const hd = 34;
  const width = hd + (n + 1) * cw + 4;
  const height = hd + (m + 1) * ch + 4;
  const cx = (j: number) => hd + j * cw + cw / 2;
  const cy = (i: number) => hd + i * ch + ch / 2;
  const maxV = Math.max(1, m, n);
  const onPath = new Set(s.path.map(([i, j]) => `${i},${j}`));
  const done = s.path.length > 0 && s.pairs.length > 0 && s.path[s.path.length - 1][0] === 0 && s.path[s.path.length - 1][1] === 0;
  const dcol: Record<Dir, string> = { d: C.green, u: C.blue, l: C.orange };
  const dlabel: Record<Mode, Record<Dir, string>> = {
    lcs: { d: "diag", u: "drop a", l: "drop b" },
    edit: { d: "substitute", u: "delete", l: "insert" },
  };
  const matches = s.pairs.filter((p) => p.op === "match").length;
  const edits = s.pairs.filter((p) => p.op !== "match").length;
  const lcsStr = [...s.pairs]
    .reverse()
    .filter((p) => p.op === "match")
    .map((p) => p.a)
    .join("");

  function reset() {
    st.reset();
  }
  const inputCls = "w-28 rounded-md border border-[color:var(--color-border,#d4d8de)] bg-transparent px-2 py-1 font-mono text-sm uppercase tracking-widest";

  return (
    <Figure
      title="LCS and edit distance on a grid"
      caption="Rows are prefixes of string a, columns are prefixes of string b. Type your own words (up to 7 letters)."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Segmented
              label="Problem"
              options={[
                { value: "edit", label: "Edit distance" },
                { value: "lcs", label: "LCS" },
              ]}
              value={mode}
              onChange={(v) => {
                setMode(v as Mode);
                reset();
              }}
            />
            <StepControls stepper={st} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-2">
              a
              <input
                className={inputCls}
                value={a}
                maxLength={7}
                aria-label="String a"
                onChange={(e) => {
                  setA(cleanText(e.target.value));
                  reset();
                }}
              />
            </label>
            <label className="flex items-center gap-2">
              b
              <input
                className={inputCls}
                value={b}
                maxLength={7}
                aria-label="String b"
                onChange={(e) => {
                  setB(cleanText(e.target.value));
                  reset();
                }}
              />
            </label>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setA("KITTEN");
                setB("SITTING");
                reset();
              }}
            >
              KITTEN / SITTING
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setA("ABCBDAB");
                setB("BDCABA");
                reset();
              }}
            >
              ABCBDAB / BDCABA
            </Button>
          </div>
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label={mode === "lcs" ? "LCS length" : "Edit distance"} value={dp[m][n]} color={C.green} sub={`dp[${m}][${n}]`} />
        <Readout label={mode === "lcs" ? "Matched letters" : "Edits on path"} value={s.pairs.length ? (mode === "lcs" ? matches : edits) : "-"} />
        <Readout label="Cells computed" value={Math.min(s.filled, m * n)} sub={`of ${m * n}`} />
      </Readouts>
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block h-auto w-full select-none" style={{ maxWidth: width * 1.4 }} role="img" aria-label="Sequence alignment dynamic programming grid">
        {Array.from({ length: n }, (_, j) => (
          <text key={`b${j}`} x={cx(j + 1)} y={hd - 10} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.text}>
            {b[j]}
          </text>
        ))}
        {Array.from({ length: m }, (_, i) => (
          <text key={`a${i}`} x={hd - 12} y={cy(i + 1) + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.text}>
            {a[i]}
          </text>
        ))}
        {dp.map((row, i) =>
          row.map((v, j) => {
            const filledCell = i === 0 || j === 0 || (i - 1) * n + (j - 1) < s.filled;
            const isCur = s.cur !== null && s.cur.i === i && s.cur.j === j;
            let stroke: string = C.grid;
            let sw = 1;
            if (onPath.has(`${i},${j}`)) {
              stroke = C.green;
              sw = 2.5;
            }
            if (s.cur) {
              const { i: ci, j: cj, cands } = s.cur;
              for (const cd of cands) {
                const ti = cd.k === "l" ? ci : ci - 1;
                const tj = cd.k === "u" ? cj : cj - 1;
                if (ti === i && tj === j) {
                  stroke = dcol[cd.k];
                  sw = 3;
                }
              }
            }
            if (isCur) {
              stroke = C.ink;
              sw = 3;
            }
            const t = mode === "lcs" ? v / maxV : v / Math.max(m, n, 1);
            return (
              <g key={`${i}-${j}`}>
                <rect
                  x={hd + j * cw + 1.5}
                  y={hd + i * ch + 1.5}
                  width={cw - 3}
                  height={ch - 3}
                  rx={5}
                  fill={filledCell ? mix("#ffffff", mode === "lcs" ? C.blue : C.magenta, 0.06 + 0.4 * Math.min(1, t)) : "#f4f6f9"}
                  stroke={stroke}
                  strokeWidth={sw}
                />
                {filledCell && (
                  <text x={cx(j)} y={cy(i) + 4.5} textAnchor="middle" fontSize={13} fill={C.ink} fontWeight={isCur ? 700 : 400}>
                    {v}
                  </text>
                )}
              </g>
            );
          }),
        )}
        {s.cur &&
          s.cur.cands.map((cd) => {
            const ci = s.cur!.i;
            const cj = s.cur!.j;
            const ti = cd.k === "l" ? ci : ci - 1;
            const tj = cd.k === "u" ? cj : cj - 1;
            const chosen = cd.k === s.cur!.pick;
            return <Link key={cd.k} a={[cx(cj), cy(ci)]} b={[cx(tj), cy(ti)]} color={dcol[cd.k]} w={chosen ? 3.5 : 1.5} dash={chosen ? undefined : "4 3"} pad={12} />;
          })}
      </svg>
      {s.cur && (
        <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
          {s.cur.cands.map((cd) => (
            <Key key={cd.k} color={dcol[cd.k]}>
              {dlabel[mode][cd.k]}: {cd.v}
              {cd.k === s.cur!.pick ? " ✓" : ""}
            </Key>
          ))}
        </div>
      )}
      {s.pairs.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <div className="flex w-max min-w-full flex-row-reverse justify-start gap-1 font-mono text-base" aria-label="Alignment built so far">
            {s.pairs.map((p, idx) => (
              <div key={idx} className="w-8 text-center leading-tight">
                <div style={{ color: p.a === "-" ? C.faint : C.ink }}>{p.a}</div>
                <div className="text-xs" style={{ color: OPCOL[p.op] }}>
                  {p.op === "match" ? "=" : p.op === "sub" ? "≠" : p.op === "del" ? "−" : "+"}
                </div>
                <div style={{ color: p.b === "-" ? C.faint : C.ink }}>{p.b}</div>
              </div>
            ))}
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
            <Key color={C.green}>= match</Key>
            {mode === "edit" && <Key color={C.orange}>{"≠"} substitute</Key>}
            <Key color={C.red}>{"−"} {mode === "edit" ? "delete from a" : "a letter unused"}</Key>
            <Key color={C.violet}>+ {mode === "edit" ? "insert from b" : "b letter unused"}</Key>
          </div>
        </div>
      )}
      <Narration>
        {s.note}
        {done && mode === "lcs" && ` The matches spell the longest common subsequence: "${lcsStr || "(empty)"}".`}
        {done && mode === "edit" && ` The path contains ${edits} edit${edits === 1 ? "" : "s"}, exactly the distance ${dp[m][n]}.`}
      </Narration>
    </Figure>
  );
}

/* ================================================================== */
/* 4. Coin change, 1D table                                            */
/* ================================================================== */

type CState = { filled: number; cur: number | null; cands: { coin: number; from: number; val: number }[]; pick: number | null; used: number[]; tcur: number | null; note: string };

function coinChange(coins: number[], amount: number) {
  const dp: number[] = Array.from({ length: amount + 1 }, () => INF);
  const choice: number[] = Array.from({ length: amount + 1 }, () => 0);
  dp[0] = 0;
  const states: CState[] = [{ filled: 1, cur: null, cands: [], pick: null, used: [], tcur: null, note: "dp[0] = 0: zero coins make amount 0. Everything else starts unknown (infinity)." }];
  for (let a = 1; a <= amount; a++) {
    const cands = coins.filter((c) => c <= a).map((c) => ({ coin: c, from: a - c, val: dp[a - c] + 1 }));
    let pick: (typeof cands)[number] | null = null;
    for (const c of cands) if (c.val < (pick ? pick.val : INF)) pick = c;
    if (pick) {
      dp[a] = pick.val;
      choice[a] = pick.coin;
    }
    const note = cands.length === 0
      ? `Amount ${a}: every coin is bigger than ${a}, so it is unreachable (infinity).`
      : pick
        ? `Amount ${a}: ${cands.map((c) => `coin ${c.coin} → dp[${c.from}] + 1 = ${show(c.val)}`).join(", ")}. Best is ${show(pick.val)} using coin ${pick.coin}.`
        : `Amount ${a}: every option leads to an unreachable amount, so dp[${a}] stays infinity.`;
    states.push({ filled: a + 1, cur: a, cands, pick: pick ? pick.coin : null, used: [], tcur: null, note });
  }
  if (dp[amount] === INF) {
    states.push({ filled: amount + 1, cur: null, cands: [], pick: null, used: [], tcur: null, note: `dp[${amount}] is infinity: this amount cannot be made with these coins (the usual answer is -1).` });
  } else {
    const used: number[] = [];
    let a = amount;
    states.push({ filled: amount + 1, cur: null, cands: [], pick: null, used: [], tcur: a, note: `Table done: dp[${amount}] = ${dp[amount]}. Follow the remembered best coin from ${amount} down to 0.` });
    while (a > 0) {
      const c = choice[a];
      used.push(c);
      a -= c;
      states.push({ filled: amount + 1, cur: null, cands: [], pick: null, used: used.slice(), tcur: a, note: `Coin ${c} was best here, so step back to ${a}. Coins so far: ${used.join(" + ")}.` });
    }
  }
  return { dp, states };
}

function greedyCoins(coins: number[], amount: number): number {
  let left = amount;
  let cnt = 0;
  for (const c of [...coins].sort((x, y) => y - x)) {
    const k = Math.floor(left / c);
    cnt += k;
    left -= k * c;
  }
  return left === 0 ? cnt : INF;
}

const COIN_SETS: { value: string; label: string; coins: number[] }[] = [
  { value: "a", label: "{1, 3, 4}", coins: [1, 3, 4] },
  { value: "b", label: "{1, 5, 10, 25}", coins: [1, 5, 10, 25] },
  { value: "c", label: "{2, 5}", coins: [2, 5] },
];
const COIN_COLORS = [C.blue, C.orange, C.aqua, C.magenta];

export function CoinChangeWidget() {
  const [setKey, setSetKey] = useState("a");
  const [amount, setAmount] = useState(6);
  const coins = COIN_SETS.find((x) => x.value === setKey)!.coins;
  const { dp, states } = useMemo(() => coinChange(coins, amount), [coins, amount]);
  const st = useStepper(states.length, { interval: 450 });
  const s = states[Math.min(st.i, states.length - 1)];
  const greedy = greedyCoins(coins, amount);
  const colorOf = (coin: number) => COIN_COLORS[coins.indexOf(coin) % COIN_COLORS.length];

  return (
    <Figure
      title="Coin change: fewest coins, one table"
      caption="dp[a] = fewest coins that sum to a. Each coin gives one candidate, dp[a − coin] + 1; the minimum wins."
      controls={
        <ControlGrid cols={3}>
          <Segmented
            label="Coins"
            options={COIN_SETS.map((x) => ({ value: x.value, label: x.label }))}
            value={setKey}
            onChange={(v) => {
              setSetKey(v);
              st.reset();
            }}
          />
          <Slider
            label="Amount"
            value={amount}
            min={1}
            max={20}
            step={1}
            onChange={(v) => {
              setAmount(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </ControlGrid>
      }
    >
      <Readouts cols={3}>
        <Readout label="DP answer" value={show(dp[amount]) + (dp[amount] === INF ? "" : " coins")} color={C.green} />
        <Readout label="Greedy answer" value={show(greedy) + (greedy === INF ? "" : " coins")} color={greedy !== dp[amount] ? C.red : undefined} sub={greedy !== dp[amount] ? "greedy is wrong here" : "same this time"} />
        <Readout label="Coins used" value={s.used.length ? s.used.join(" + ") : "-"} />
      </Readouts>
      <div className="flex flex-wrap gap-1.5" role="img" aria-label="Coin change dp table">
        {dp.map((v, a) => {
          const known = a < s.filled;
          const isCur = s.cur === a;
          let ring: string | undefined;
          let rw = 1;
          const src = s.cands.find((c) => c.from === a);
          if (src) {
            ring = colorOf(src.coin);
            rw = src.coin === s.pick && s.cands.find((c) => c.coin === s.pick)?.from === a ? 4 : 2.5;
          }
          if (isCur || s.tcur === a) {
            ring = C.ink;
            rw = 3;
          }
          return (
            <div
              key={a}
              className="w-11 rounded-md py-1 text-center"
              style={{
                backgroundColor: known ? mix("#ffffff", C.blue, v === INF ? 0 : 0.08 + Math.min(0.4, v * 0.06)) : "#f4f6f9",
                boxShadow: `inset 0 0 0 ${rw}px ${ring ?? C.grid}`,
              }}
            >
              <div className="text-[10px]" style={{ color: C.muted }}>{`a=${a}`}</div>
              <div className="text-sm font-semibold" style={{ color: C.ink }}>{known ? show(v) : "·"}</div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        {coins.map((c) => (
          <Key key={c} color={colorOf(c)}>
            coin {c}
          </Key>
        ))}
      </div>
      <Narration>{s.note}</Narration>
    </Figure>
  );
}
