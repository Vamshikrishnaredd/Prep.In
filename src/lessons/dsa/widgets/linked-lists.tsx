"use client";

import { useMemo, useState } from "react";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Legend } from "@/components/viz/plot";
import { C, mix, textOn } from "@/components/viz/colors";
import { mulberry32, newSeed, randInt } from "@/lib/rng";
import { CodeTrace, Vars } from "./_shared-a";

// ------------------------------------------------------------------
// Shared: a horizontal linked list drawn in SVG.
// ------------------------------------------------------------------

type Pos = number | "L" | "R"; // node position, or the None sentinel on the left / right
type ListPtr = { pos: Pos; label: string; color: string; lane: number }; // lane < 0 above, > 0 below

const GAP = 86;
const NW = 46;
const NH = 36;
const LANE_H = 22;

function ListSvg({
  labels,
  next,
  pointers,
  leftNone = false,
  rightNone = true,
  colors,
  dim,
  hotEdge = -1,
  span,
  ariaLabel,
  lanesAbove = 2,
  lanesBelow = 1,
}: {
  labels: readonly string[];
  /** Outgoing link of each node: target position, a None sentinel, or null (no arrow drawn). */
  next: readonly (Pos | null)[];
  pointers: readonly ListPtr[];
  leftNone?: boolean;
  rightNone?: boolean;
  colors?: readonly (string | null)[];
  dim?: readonly boolean[];
  /** Node whose outgoing arrow is emphasized. */
  hotEdge?: number;
  span?: { from: number; to: number; color: string; label: string } | null;
  ariaLabel: string;
  lanesAbove?: number;
  lanesBelow?: number;
}) {
  const n = labels.length;
  const padTop = lanesAbove * LANE_H + 34;
  const height = padTop + NH + lanesBelow * LANE_H + 16;
  const width = (n + 2) * GAP;
  const X = (p: Pos) => (p === "L" ? GAP * 0.5 : p === "R" ? GAP * (n + 1.5) : GAP * (p + 1.5));
  const cy = padTop + NH / 2;

  function arrow(from: number, to: Pos, hot: boolean, key: string) {
    const x1 = X(from);
    const x2 = X(to);
    const color = hot ? C.orange : C.muted;
    const w = hot ? 2.6 : 1.8;
    const dir = x2 > x1 ? 1 : -1;
    const adjacent = Math.abs(x2 - x1) <= GAP + 1;
    if (adjacent) {
      const sx = x1 + dir * (NW / 2 + 2);
      const ex = x2 - dir * ((typeof to === "number" ? NW / 2 : 13) + 4);
      return (
        <g key={key} className="pi-pop">
          <line x1={sx} y1={cy} x2={ex - dir * 6} y2={cy} stroke={color} strokeWidth={w} />
          <path d={`M${ex},${cy}L${ex - dir * 8},${cy - 4.5}L${ex - dir * 8},${cy + 4.5}Z`} fill={color} />
        </g>
      );
    }
    // Skip link: an arc above the nodes.
    const top = padTop - 26;
    const sx = x1 + dir * 8;
    const ex = x2 - dir * 8;
    return (
      <g key={key} className="pi-pop">
        <path d={`M${sx},${padTop}C${sx},${top} ${ex},${top} ${ex},${padTop - 6}`} fill="none" stroke={color} strokeWidth={w} />
        <path d={`M${ex},${padTop - 1}L${ex - 4.5},${padTop - 9}L${ex + 4.5},${padTop - 9}Z`} fill={color} />
      </g>
    );
  }

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block h-auto w-full" style={{ minWidth: (n + 2) * 58, maxWidth: width }} role="img" aria-label={ariaLabel}>
        {span && span.to >= span.from && (
          <g style={{ transition: "all 350ms" }}>
            <rect
              x={X(span.from) - NW / 2 - 8}
              y={padTop - 8}
              width={X(span.to) - X(span.from) + NW + 16}
              height={NH + 16}
              rx={12}
              fill={mix(span.color, "#ffffff", 0.88)}
              stroke={span.color}
              strokeWidth={1.5}
              strokeDasharray="5 4"
              style={{ transition: "all 350ms" }}
            />
            <text x={(X(span.from) + X(span.to)) / 2} y={padTop + NH + LANE_H + 30} textAnchor="middle" fontSize={11} fontWeight={700} fill={span.color}>
              {span.label}
            </text>
          </g>
        )}
        {leftNone && (
          <text x={X("L")} y={cy + 5} textAnchor="middle" fontSize={14} fontFamily="ui-monospace, monospace" fill={C.faint}>
            None
          </text>
        )}
        {rightNone && (
          <text x={X("R")} y={cy + 5} textAnchor="middle" fontSize={14} fontFamily="ui-monospace, monospace" fill={C.faint}>
            None
          </text>
        )}
        {next.map((t, k) => (t === null ? null : arrow(k, t, k === hotEdge, `e${k}-${String(t)}`)))}
        {labels.map((lab, k) => {
          const col = colors?.[k] ?? null;
          return (
            <g key={`n${k}`} opacity={dim?.[k] ? 0.3 : 1} style={{ transition: "opacity 300ms" }}>
              <rect
                x={X(k) - NW / 2}
                y={padTop}
                width={NW}
                height={NH}
                rx={9}
                fill={col ? mix(col, "#ffffff", 0.78) : "#ffffff"}
                stroke={col ?? "#a1a1aa"}
                strokeWidth={2}
                style={{ transition: "fill 300ms, stroke 300ms" }}
              />
              <text x={X(k)} y={cy + 5} textAnchor="middle" fontSize={15} fontWeight={700} fontFamily="ui-monospace, monospace" fill={C.ink}>
                {lab}
              </text>
            </g>
          );
        })}
        {pointers.map((p) => {
          const y = p.lane < 0 ? padTop - 8 + p.lane * LANE_H : padTop + NH + 8 + (p.lane - 1) * LANE_H;
          const tw = p.label.length * 7.4 + 12;
          return (
            <g key={p.label} style={{ transform: `translate(${X(p.pos)}px, ${y}px)`, transition: "transform 350ms ease-out" }}>
              <rect x={-tw / 2} y={p.lane < 0 ? -2 : 4} width={tw} height={17} rx={5} fill={p.color} />
              <text x={0} y={p.lane < 0 ? 11 : 17} textAnchor="middle" fontSize={11.5} fontWeight={700} fontFamily="ui-monospace, monospace" fill={textOn(p.color)}>
                {p.label}
              </text>
              {p.lane < 0 ? <path d="M-4,15L4,15L0,20Z" fill={p.color} /> : <path d="M-4,4L4,4L0,-1Z" fill={p.color} />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------
// 1. Reverse a linked list, pointer by pointer.
// ------------------------------------------------------------------

const REV_VALUES = ["1", "2", "3", "4", "5"];

type RevStep = { line: number; next: (Pos | null)[]; prev: Pos; curr: Pos; nxt: Pos | null; hot: number; note: string };

function reverseTrace(n: number): RevStep[] {
  const next: (Pos | null)[] = Array.from({ length: n }, (_, k) => (k < n - 1 ? k + 1 : "R"));
  let prev: Pos = "L";
  let curr: Pos = 0;
  let nxt: Pos | null = null;
  const name = (p: Pos | null) => (p === null ? "?" : typeof p === "number" ? `node ${REV_VALUES[p]}` : "None");
  const out: RevStep[] = [{ line: 2, next: next.slice(), prev, curr, nxt, hot: -1, note: "Start: prev = None, curr = head. Everything to the right of curr is still in the original order." }];
  while (typeof curr === "number") {
    const c: number = curr;
    nxt = next[c] as Pos;
    out.push({ line: 4, next: next.slice(), prev, curr, nxt, hot: c, note: `Save the rest of the list: nxt = curr.next (${name(nxt)}). Without this, flipping the link would lose it forever.` });
    next[c] = prev;
    out.push({ line: 5, next: next.slice(), prev, curr, nxt, hot: c, note: `Flip the link: curr.next = prev, so ${name(c)} now points back to ${name(prev)}. The list is temporarily in two pieces.` });
    prev = c;
    out.push({ line: 6, next: next.slice(), prev, curr, nxt, hot: -1, note: `Advance prev to curr: ${name(c)} is the head of the reversed part.` });
    curr = nxt;
    out.push({ line: 7, next: next.slice(), prev, curr, nxt, hot: -1, note: `Advance curr to nxt: continue with ${name(curr)}.` });
  }
  out.push({ line: 8, next: next.slice(), prev, curr, nxt, hot: -1, note: `curr is None, so the loop ends. prev (${name(prev)}) is the new head. Each node was visited once: O(n) time, O(1) extra space.` });
  return out;
}

const REV_CODE = `def reverse_list(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next     # 1. save the rest
        curr.next = prev    # 2. flip this link
        prev = curr         # 3. advance prev
        curr = nxt          # 4. advance curr
    return prev             # new head`;

export function ReverseList() {
  const steps = useMemo(() => reverseTrace(REV_VALUES.length), []);
  const st = useStepper(steps.length, { interval: 900 });
  const cur = steps[st.i];
  const flipped = cur.next.map((t, k) => t === "L" || (typeof t === "number" && t < k));
  const pointers: ListPtr[] = [
    { pos: cur.prev, label: "prev", color: C.blue, lane: 1 },
    { pos: cur.curr, label: "curr", color: C.orange, lane: -1 },
  ];
  if (cur.nxt !== null) pointers.push({ pos: cur.nxt, label: "nxt", color: C.aqua, lane: -2 });
  const reversedCount = flipped.filter(Boolean).length;

  return (
    <Figure
      title="Reverse a linked list, one pointer at a time"
      caption="Each click executes one line. Watch the order: save next, flip, then advance both pointers. Blue nodes form the reversed part (head = prev); the rest still hangs off nxt."
      controls={<StepControls stepper={st} label={`Line ${cur.line} · step ${st.i + 1} of ${steps.length}`} />}
    >
      <Narration>{cur.note}</Narration>
      <div className="mt-3">
        <ListSvg
          labels={REV_VALUES}
          next={cur.next}
          pointers={pointers}
          leftNone
          rightNone
          hotEdge={cur.hot}
          colors={flipped.map((f) => (f ? C.blue : null))}
          ariaLabel="Linked list being reversed with prev, curr and nxt pointers"
        />
      </div>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_13rem]">
        <CodeTrace code={REV_CODE} active={cur.line} />
        <div className="space-y-2">
          <Vars
            items={[
              { name: "prev", value: typeof cur.prev === "number" ? REV_VALUES[cur.prev] : "None", color: C.blue },
              { name: "curr", value: typeof cur.curr === "number" ? REV_VALUES[cur.curr] : "None", color: C.orange },
              { name: "nxt", value: cur.nxt === null ? "—" : typeof cur.nxt === "number" ? REV_VALUES[cur.nxt] : "None", color: C.aqua },
            ]}
          />
          <Readouts cols={2}>
            <Readout label="Reversed" value={`${reversedCount} / ${REV_VALUES.length}`} color={C.blue} />
            <Readout label="Extra space" value="O(1)" />
          </Readouts>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Floyd's cycle detection on a rho-shaped list.
// ------------------------------------------------------------------

type FloydStep = {
  phase: 0 | 1 | 2 | 3;
  slow: number;
  fast: number;
  p: number;
  steps: number;
  line: number[];
  note: string;
};

function floydTrace(mu: number, lam: number): FloydStep[] {
  const nx = (k: number) => (k < mu + lam - 1 ? k + 1 : mu);
  const out: FloydStep[] = [];
  let slow = 0;
  let fast = 0;
  let t = 0;
  out.push({ phase: 0, slow, fast, p: -1, steps: 0, line: [2], note: `Both pointers start at the head. The list has a tail of μ = ${mu} nodes before the cycle and a cycle of λ = ${lam} nodes.` });
  for (let guard = 0; guard < 200; guard++) {
    slow = nx(slow);
    fast = nx(nx(fast));
    t++;
    if (slow === fast) {
      const a = (((slow - mu) % lam) + lam) % lam;
      out.push({
        phase: 1,
        slow,
        fast,
        p: -1,
        steps: t,
        line: [6, 7],
        note: `They meet after ${t} steps, at node ${slow}: ${a} step${a === 1 ? "" : "s"} past the cycle entry. Slow walked ${t}, fast walked ${2 * t}; the difference ${t} is a multiple of λ = ${lam} because fast lapped slow.`,
      });
      break;
    }
    out.push({
      phase: 1,
      slow,
      fast,
      p: -1,
      steps: t,
      line: [3, 4, 5, 6],
      note:
        slow >= mu
          ? `Step ${t}: both are inside the cycle now. Each step, fast gains exactly one node on slow, so the gap closes by 1: they cannot jump past each other.`
          : `Step ${t}: slow moves 1, fast moves 2. Fast enters the cycle first and starts circling.`,
    });
  }
  let p = 0;
  let m = slow;
  out.push({ phase: 2, slow: m, fast, p, steps: 0, line: [10], note: `Phase 2: put p back at the head; keep slow at the meeting point. Now both move one step at a time.` });
  let k = 0;
  while (p !== m) {
    p = nx(p);
    m = nx(m);
    k++;
    out.push({ phase: 2, slow: m, fast, p, steps: k, line: [11, 12, 13], note: `Phase 2, step ${k}: p and slow each move one node.` });
  }
  out.push({
    phase: 3,
    slow: m,
    fast,
    p,
    steps: k,
    line: [11, 14],
    note: `They meet at node ${p}, the cycle entry, after exactly μ = ${mu} steps. Why: when phase 1 ended, μ + a was a multiple of λ, so walking μ more steps from the meeting point lands exactly on the entry.`,
  });
  return out;
}

const FLOYD_CODE = `def detect_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:          # phase 1: they meet in the cycle
            break
    else:
        return None               # fast fell off the end: no cycle
    p = head
    while p is not slow:          # phase 2: both walk mu steps
        p = p.next
        slow = slow.next
    return p                      # the cycle's entry node`;

export function FloydCycle() {
  const [mu, setMu] = useState(4);
  const [lam, setLam] = useState(6);
  const steps = useMemo(() => floydTrace(mu, lam), [mu, lam]);
  const st = useStepper(steps.length, { interval: 850 });
  const cur = steps[st.i];

  const W = 600;
  const H = 300;
  const R = Math.max(62, Math.min(110, (lam * 58) / (2 * Math.PI)));
  const cx = W - R - 40;
  const cy = H / 2 + 6;
  const tailGap = mu > 0 ? Math.min(78, (cx - R - 40) / mu) : 0;
  const pos = (k: number): [number, number] => {
    if (k < mu) return [cx - R - (mu - k) * tailGap, cy];
    const ang = Math.PI + ((k - mu) / lam) * 2 * Math.PI;
    return [cx + R * Math.cos(ang), cy - R * Math.sin(ang)];
  };
  const total = mu + lam;
  const nx = (k: number) => (k < total - 1 ? k + 1 : mu);
  const found = cur.phase === 3;
  const meetNode = steps.find((s) => s.phase === 1 && s.line.includes(7))?.slow ?? -1;
  const showMeet = st.i >= steps.findIndex((s) => s.phase === 1 && s.line.includes(7));

  const tags: { key: string; k: number; label: string; color: string; dy: number }[] = [];
  if (cur.phase <= 1) {
    tags.push({ key: "slow", k: cur.slow, label: "slow", color: C.blue, dy: -30 });
    tags.push({ key: "fast", k: cur.fast, label: "fast", color: C.orange, dy: cur.fast === cur.slow ? -52 : -30 });
  } else {
    tags.push({ key: "slow", k: cur.slow, label: "slow", color: C.blue, dy: -30 });
    tags.push({ key: "p", k: cur.p, label: "p", color: C.aqua, dy: cur.p === cur.slow ? -52 : -30 });
  }

  return (
    <Figure
      title="Floyd's tortoise and hare on a rho-shaped list"
      caption="Phase 1: slow moves one node per step, fast moves two. If there is a cycle they must meet inside it. Phase 2: restart one pointer at the head and move both one step at a time: they meet at the cycle's entry. Change μ and λ and check that phase 2 always takes exactly μ steps."
      controls={
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Slider
              label="Tail length μ"
              value={mu}
              min={0}
              max={6}
              step={1}
              onChange={(v) => {
                setMu(v);
                st.reset();
              }}
            />
            <Slider
              label="Cycle length λ"
              value={lam}
              min={2}
              max={10}
              step={1}
              onChange={(v) => {
                setLam(v);
                st.reset();
              }}
            />
          </div>
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{cur.note}</Narration>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Linked list with a tail and a cycle, with slow and fast pointers">
            {Array.from({ length: total }, (_, k) => {
              const [x1, y1] = pos(k);
              const [x2, y2] = pos(nx(k));
              const d = Math.hypot(x2 - x1, y2 - y1) || 1;
              const ux = (x2 - x1) / d;
              const uy = (y2 - y1) / d;
              const r0 = 17;
              const ex = x2 - ux * (r0 + 3);
              const ey = y2 - uy * (r0 + 3);
              return (
                <g key={`e${k}`} stroke={C.faint} fill={C.faint}>
                  <line x1={x1 + ux * r0} y1={y1 + uy * r0} x2={ex - ux * 6} y2={ey - uy * 6} strokeWidth={1.8} />
                  <path d={`M${ex},${ey}L${ex - ux * 8 - uy * 4.5},${ey - uy * 8 + ux * 4.5}L${ex - ux * 8 + uy * 4.5},${ey - uy * 8 - ux * 4.5}Z`} stroke="none" />
                </g>
              );
            })}
            {Array.from({ length: total }, (_, k) => {
              const [x, y] = pos(k);
              const entry = k === mu;
              const meet = showMeet && k === meetNode;
              return (
                <g key={`n${k}`}>
                  <circle
                    cx={x}
                    cy={y}
                    r={17}
                    fill={found && entry ? mix(C.green, "#ffffff", 0.6) : "#ffffff"}
                    stroke={entry ? C.green : meet ? C.magenta : "#a1a1aa"}
                    strokeWidth={entry || meet ? 3 : 2}
                    strokeDasharray={meet && !entry ? "4 3" : undefined}
                  />
                  <text x={x} y={y + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="ui-monospace, monospace" fill={C.ink}>
                    {k}
                  </text>
                </g>
              );
            })}
            <text x={pos(mu)[0]} y={pos(mu)[1] + 36} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.green}>
              entry
            </text>
            {mu > 0 && (
              <text x={pos(0)[0]} y={pos(0)[1] + 36} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.muted}>
                head
              </text>
            )}
            {tags.map((t) => {
              const [x, y] = pos(t.k);
              const tw = t.label.length * 7.4 + 12;
              return (
                <g key={t.key} style={{ transform: `translate(${x}px, ${y + t.dy}px)`, transition: "transform 450ms ease-in-out" }}>
                  <rect x={-tw / 2} y={-9} width={tw} height={17} rx={5} fill={t.color} />
                  <text x={0} y={4} textAnchor="middle" fontSize={11.5} fontWeight={700} fontFamily="ui-monospace, monospace" fill={textOn(t.color)}>
                    {t.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="min-w-0 space-y-3">
          <CodeTrace code={FLOYD_CODE} active={cur.line} size="xs" />
          <Readouts cols={3}>
            <Readout label="Phase" value={cur.phase <= 1 ? "1: meet" : cur.phase === 2 ? "2: entry" : "done"} />
            <Readout label="Steps" value={cur.steps} />
            <Readout label="Space" value="O(1)" />
          </Readouts>
        </div>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "slow (1 step)", color: C.blue, shape: "box" },
          { label: "fast (2 steps)", color: C.orange, shape: "box" },
          { label: "p (phase 2)", color: C.aqua, shape: "box" },
          { label: "cycle entry", color: C.green, shape: "dot" },
          { label: "meeting point", color: C.magenta, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Merge two sorted lists with a dummy head.
// ------------------------------------------------------------------

type MNode = { id: string; v: number };
type MergeStep = { where: Record<string, { row: 0 | 1 | 2; col: number }>; a: number; b: number; merged: string[]; line: number[]; note: string; pick: string | null };

function mergeTrace(A: readonly number[], B: readonly number[]): MergeStep[] {
  const where: Record<string, { row: 0 | 1 | 2; col: number }> = {};
  A.forEach((_, k) => (where[`a${k}`] = { row: 0, col: k + 1 }));
  B.forEach((_, k) => (where[`b${k}`] = { row: 1, col: k + 1 }));
  const merged: string[] = [];
  let a = 0;
  let b = 0;
  const out: MergeStep[] = [
    { where: { ...where }, a, b, merged: [], line: [2], note: "Create a dummy node; tail starts there. The dummy means the first real node needs no special case.", pick: null },
  ];
  while (a < A.length && b < B.length) {
    const takeA = A[a] <= B[b];
    const id = takeA ? `a${a}` : `b${b}`;
    const v = takeA ? A[a] : B[b];
    const other = takeA ? B[b] : A[a];
    merged.push(id);
    where[id] = { row: 2, col: merged.length };
    if (takeA) a++;
    else b++;
    out.push({
      where: { ...where },
      a,
      b,
      merged: merged.slice(),
      line: takeA ? [3, 4, 5, 8] : [3, 4, 6, 7, 8],
      note: `${v} ${takeA ? "≤" : "<"} ${other}: link ${v} after tail and advance ${takeA ? "a" : "b"}. ${takeA && A[a - 1] === other ? "Ties take from a, which keeps the merge stable." : ""}`,
      pick: id,
    });
  }
  const restA = a < A.length;
  const restIds = restA ? A.slice(a).map((_, k) => `a${a + k}`) : B.slice(b).map((_, k) => `b${b + k}`);
  restIds.forEach((id) => {
    merged.push(id);
    where[id] = { row: 2, col: merged.length };
  });
  out.push({
    where: { ...where },
    a: A.length,
    b: B.length,
    merged: merged.slice(),
    line: [9, 10],
    note: restIds.length
      ? `${restA ? "b" : "a"} is exhausted. The rest of ${restA ? "a" : "b"} (${restIds.length} node${restIds.length > 1 ? "s" : ""}) is already sorted, so one pointer assignment attaches all of it: O(1), no loop. Return dummy.next.`
      : "Both lists are exhausted. Return dummy.next.",
    pick: null,
  });
  return out;
}

const MERGE_CODE = `def merge_two_lists(a, b):
    dummy = tail = ListNode(0)
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b        # attach the leftover run
    return dummy.next`;

function randomSorted(rng: () => number, len: number): number[] {
  const out: number[] = [];
  let v = randInt(rng, 1, 4);
  for (let k = 0; k < len; k++) {
    out.push(v);
    v += randInt(rng, 1, 5);
  }
  return out;
}

export function MergeSorted() {
  const [lists, setLists] = useState<{ A: number[]; B: number[] }>({ A: [1, 4, 6, 9], B: [2, 3, 7, 8, 12] });
  const steps = useMemo(() => mergeTrace(lists.A, lists.B), [lists]);
  const st = useStepper(steps.length, { interval: 900 });
  const cur = steps[st.i];
  const nodes: MNode[] = [...lists.A.map((v, k) => ({ id: `a${k}`, v })), ...lists.B.map((v, k) => ({ id: `b${k}`, v }))];
  const cols = lists.A.length + lists.B.length + 1;
  const CW = 62;
  const RH = 70;
  const width = cols * CW + 20;
  const rowY = (r: number) => 22 + r * RH;
  const colX = (c: number) => 10 + c * CW;
  const aHead = cur.a < lists.A.length ? `a${cur.a}` : null;
  const bHead = cur.b < lists.B.length ? `b${cur.b}` : null;
  const tailCol = cur.merged.length;

  // Arrows between consecutive nodes in each row.
  const rowArrows: { r: number; c: number }[] = [];
  for (let k = cur.a; k < lists.A.length - 1; k++) rowArrows.push({ r: 0, c: k + 1 });
  for (let k = cur.b; k < lists.B.length - 1; k++) rowArrows.push({ r: 1, c: k + 1 });
  for (let k = 0; k < cur.merged.length; k++) rowArrows.push({ r: 2, c: k });

  return (
    <Figure
      title="Merge two sorted lists with a dummy head"
      caption="Each step links the smaller head after tail. Nodes are not copied, only re-linked, so the merge uses O(1) extra space. When one list runs out, the other's remainder is attached in a single step."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                const rng = mulberry32(newSeed());
                setLists({ A: randomSorted(rng, randInt(rng, 2, 6)), B: randomSorted(rng, randInt(rng, 2, 6)) });
                st.reset();
              }}
            >
              Random lists
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setLists({ A: [1, 4, 6, 9], B: [2, 3, 7, 8, 12] });
                st.reset();
              }}
            >
              Reset lists
            </Button>
          </div>
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{cur.note}</Narration>
      <div className="mt-3 overflow-x-auto">
        <div className="relative mx-auto" style={{ width, minWidth: width, height: rowY(2) + 58 }}>
          {["a", "b", "merged"].map((name, r) => (
            <div key={name} className="absolute font-mono text-[11px] font-semibold text-zinc-400" style={{ left: colX(0) + 2, top: rowY(r) + 12 }}>
              {name === "merged" ? "" : name}
            </div>
          ))}
          <div
            className="absolute flex items-center justify-center rounded-lg border-2 border-dashed border-zinc-400 bg-zinc-50 font-mono text-[11px] font-semibold text-zinc-500"
            style={{ left: colX(0) + 6, top: rowY(2), width: 46, height: 38 }}
          >
            dummy
          </div>
          {rowArrows.map((ar) => (
            <div
              key={`ar${ar.r}-${ar.c}`}
              className="absolute text-center text-[15px] text-zinc-400"
              style={{ left: colX(ar.c) + 50, top: rowY(ar.r) + 8, width: CW - 46 }}
            >
              →
            </div>
          ))}
          {nodes.map((nd) => {
            const w = cur.where[nd.id];
            const isPick = cur.pick === nd.id;
            const head = nd.id === aHead || nd.id === bHead;
            const fromA = nd.id.startsWith("a");
            const col = fromA ? C.blue : C.orange;
            return (
              <div
                key={nd.id}
                className="absolute flex items-center justify-center rounded-lg border-2 font-mono text-[15px] font-bold transition-all duration-500 ease-out"
                style={{
                  left: colX(w.col) + 6,
                  top: rowY(w.row),
                  width: 46,
                  height: 38,
                  borderColor: col,
                  background: w.row === 2 ? mix(col, "#ffffff", 0.75) : "#ffffff",
                  boxShadow: isPick ? `0 0 0 3px ${C.yellow}` : head ? `0 0 0 2px ${mix(col, "#ffffff", 0.5)}` : undefined,
                }}
              >
                {nd.v}
              </div>
            );
          })}
          {aHead && (
            <div className="absolute rounded px-1.5 font-mono text-[11px] font-bold text-white transition-all duration-500" style={{ left: colX(cur.where[aHead].col) + 17, top: rowY(0) - 18, background: C.blue }}>
              a
            </div>
          )}
          {bHead && (
            <div className="absolute rounded px-1.5 font-mono text-[11px] font-bold text-white transition-all duration-500" style={{ left: colX(cur.where[bHead].col) + 17, top: rowY(1) - 18, background: C.orange }}>
              b
            </div>
          )}
          <div className="absolute rounded px-1.5 font-mono text-[11px] font-bold text-white transition-all duration-500" style={{ left: colX(tailCol) + 12, top: rowY(2) + 42, background: C.ink }}>
            tail
          </div>
        </div>
      </div>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_12rem]">
        <CodeTrace code={MERGE_CODE} active={cur.line} size="xs" />
        <Readouts cols={2}>
          <Readout label="Linked" value={`${cur.merged.length} / ${nodes.length}`} />
          <Readout label="Extra space" value="O(1)" />
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Fast/slow and gap pointers: middle node, remove n-th from end.
// ------------------------------------------------------------------

type GapStep = { slow: number; fast: Pos; line: number[]; note: string; removed: boolean };

function middleTrace(L: number): GapStep[] {
  // positions: 0..L-1 nodes, "R" = None
  const nx = (p: Pos): Pos => (typeof p === "number" ? (p + 1 < L ? p + 1 : "R") : "R");
  let slow = 0;
  let fast: Pos = 0;
  const out: GapStep[] = [{ slow, fast, line: [2], note: "slow and fast start at the head. fast moves two nodes per step, slow one.", removed: false }];
  while (fast !== "R" && nx(fast) !== "R") {
    slow = slow + 1;
    fast = nx(nx(fast));
    out.push({ slow, fast, line: [3, 4, 5], note: `fast is at ${typeof fast === "number" ? `node ${fast + 1}` : "None"}, slow at node ${slow + 1}: slow has covered exactly half of fast's distance.`, removed: false });
  }
  out.push({
    slow,
    fast,
    line: [3, 6],
    note: `fast can't take two more steps, so stop. slow is at node ${slow + 1}, the middle${L % 2 === 0 ? " (the second of the two middles, for even length)" : ""}. One pass, O(1) space.`,
    removed: false,
  });
  return out;
}

function removeTrace(L: number, n: number): GapStep[] {
  // positions: 0 = dummy, 1..L nodes, "R" = None
  const nx = (p: Pos): Pos => (typeof p === "number" ? (p + 1 <= L ? p + 1 : "R") : "R");
  let slow = 0;
  let fast: Pos = 0;
  const out: GapStep[] = [{ slow, fast, line: [2, 3], note: `Both pointers start at the dummy node in front of the head. Goal: remove the ${n === 1 ? "last node" : `${n}th node from the end`}.`, removed: false }];
  for (let k = 0; k < n; k++) {
    fast = nx(fast);
    out.push({ slow, fast, line: [4, 5], note: `Open the gap: fast moves ahead (${k + 1} of ${n}).`, removed: false });
  }
  while (nx(fast) !== "R") {
    fast = nx(fast);
    slow++;
    out.push({ slow, fast, line: [6, 7, 8], note: "Slide the gap: both move one step. The distance between them never changes.", removed: false });
  }
  const target = slow + 1;
  out.push({
    slow,
    fast,
    line: [6, 9],
    note: `fast is on the last node, so slow is exactly n + 1 = ${n + 1} nodes from the end: right before the target (node ${target}). Unlink it: slow.next = slow.next.next.${slow === 0 ? " slow is still on the dummy: we are removing the head, and the dummy made that case need no special code." : ""}`,
    removed: false,
  });
  out.push({ slow, fast, line: [10], note: `Return dummy.next. One pass, O(L) time, O(1) space.`, removed: true });
  return out;
}

const MID_CODE = `def middle_node(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow`;

const REMOVE_CODE = `def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)
    slow = fast = dummy
    for _ in range(n):            # open a gap of n nodes
        fast = fast.next
    while fast.next:              # slide the gap to the end
        fast = fast.next
        slow = slow.next
    slow.next = slow.next.next    # skip the target
    return dummy.next`;

export function GapPointers() {
  const [mode, setMode] = useState<"middle" | "remove">("remove");
  const [L, setL] = useState(6);
  const [nth, setNth] = useState(2);
  const n = Math.min(nth, L);
  const steps = useMemo(() => (mode === "middle" ? middleTrace(L) : removeTrace(L, n)), [mode, L, n]);
  const st = useStepper(steps.length, { interval: 800 });
  const cur = steps[st.i];

  const withDummy = mode === "remove";
  const labels = withDummy ? ["D", ...Array.from({ length: L }, (_, k) => String(k + 1))] : Array.from({ length: L }, (_, k) => String(k + 1));
  const count = labels.length;
  const target = cur.slow + 1;
  const showUnlink = withDummy && (cur.removed || cur.line.includes(9));
  const next: (Pos | null)[] = labels.map((_, k) => {
    if (showUnlink && k === cur.slow) return target + 1 <= count - 1 ? target + 1 : "R";
    if (cur.removed && k === target) return null;
    return k + 1 < count ? k + 1 : "R";
  });
  const colors = labels.map((_, k) => (withDummy && k === 0 ? "#a1a1aa" : showUnlink && k === target ? C.red : mode === "middle" && st.atEnd && k === cur.slow ? C.green : null));
  const dim = labels.map((_, k) => cur.removed && k === target);
  const pointers: ListPtr[] = [
    { pos: cur.slow, label: "slow", color: C.blue, lane: 1 },
    { pos: cur.fast, label: "fast", color: C.orange, lane: -1 },
  ];
  const span =
    mode === "remove" && typeof cur.fast === "number" && cur.fast > cur.slow && !cur.removed
      ? { from: cur.slow, to: cur.fast, color: C.violet, label: `gap = ${cur.fast - cur.slow}` }
      : null;

  return (
    <Figure
      title="Fast/slow and gap pointers"
      caption="Middle node: fast moves twice as fast, so when it reaches the end slow is halfway. Remove n-th from end: keep a fixed gap of n nodes; when fast hits the last node, slow sits right before the target. Try n = list length to remove the head."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              size="sm"
              value={mode}
              onChange={(v) => {
                setMode(v);
                st.reset();
              }}
              options={[
                { value: "middle", label: "Find the middle" },
                { value: "remove", label: "Remove n-th from end" },
              ]}
            />
            <div className="min-w-[9rem] flex-1">
              <Slider
                label="List length"
                value={L}
                min={3}
                max={8}
                step={1}
                onChange={(v) => {
                  setL(v);
                  st.reset();
                }}
              />
            </div>
            {mode === "remove" && (
              <div className="min-w-[9rem] flex-1">
                <Slider
                  label="n"
                  value={n}
                  min={1}
                  max={L}
                  step={1}
                  onChange={(v) => {
                    setNth(v);
                    st.reset();
                  }}
                />
              </div>
            )}
          </div>
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{cur.note}</Narration>
      <div className="mt-3">
        <ListSvg
          labels={labels}
          next={next}
          pointers={pointers}
          colors={colors}
          dim={dim}
          hotEdge={showUnlink ? cur.slow : -1}
          span={span}
          ariaLabel="Linked list with slow and fast pointers"
          lanesBelow={2}
        />
      </div>
      <div className="mt-3">
        <CodeTrace code={mode === "middle" ? MID_CODE : REMOVE_CODE} active={cur.line} size="xs" />
      </div>
    </Figure>
  );
}
