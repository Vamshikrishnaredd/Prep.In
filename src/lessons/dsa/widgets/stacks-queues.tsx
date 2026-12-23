"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Legend } from "@/components/viz/plot";
import { C, SERIES, mix, textOn } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { ArrayStrip, CodeTrace, OpCounter, Presets, TextField, Vars, type Span } from "./_shared-a";

// ------------------------------------------------------------------
// Shared: a vertical stack drawing.
// ------------------------------------------------------------------

type StackItem = { key: string | number; label: ReactNode; color?: string };

function StackView({ items, title, ghost, minRows = 5, width = "w-28" }: { items: readonly StackItem[]; title: ReactNode; ghost?: ReactNode; minRows?: number; width?: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{title}</div>
      <div className="relative flex items-end gap-2">
        <div
          className={`flex ${width} flex-col-reverse gap-1 rounded-b-xl border-x-2 border-b-2 border-zinc-300 bg-zinc-50/60 p-1.5`}
          style={{ minHeight: minRows * 34 + 12 }}
        >
          {items.map((it, k) => (
            <div
              key={it.key}
              className="pi-pop relative flex h-[30px] items-center justify-center rounded-lg border-2 font-mono text-[14px] font-semibold"
              style={{
                borderColor: it.color ?? "#d4d4d8",
                background: it.color ? mix(it.color, "#ffffff", 0.8) : "#ffffff",
              }}
            >
              {it.label}
              {k === items.length - 1 && <span className="absolute -right-9 text-[10px] font-semibold uppercase text-indigo-600">← top</span>}
            </div>
          ))}
        </div>
        {ghost && <div className="pi-pop absolute -left-16 top-0">{ghost}</div>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 1. Valid parentheses.
// ------------------------------------------------------------------

const OPEN_OF: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

type ParenStep = {
  i: number;
  kind: "start" | "push" | "pop" | "bad-empty" | "bad-top" | "ok" | "leftover";
  stack: number[];
  pairs: [number, number][];
};

function parenTrace(s: string): ParenStep[] {
  const out: ParenStep[] = [{ i: -1, kind: "start", stack: [], pairs: [] }];
  const stack: number[] = [];
  const pairs: [number, number][] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch in OPEN_OF) {
      if (!stack.length) {
        out.push({ i, kind: "bad-empty", stack: stack.slice(), pairs: pairs.slice() });
        return out;
      }
      if (s[stack[stack.length - 1]] !== OPEN_OF[ch]) {
        out.push({ i, kind: "bad-top", stack: stack.slice(), pairs: pairs.slice() });
        return out;
      }
      const j = stack.pop() as number;
      pairs.push([j, i]);
      out.push({ i, kind: "pop", stack: stack.slice(), pairs: pairs.slice() });
    } else {
      stack.push(i);
      out.push({ i, kind: "push", stack: stack.slice(), pairs: pairs.slice() });
    }
  }
  out.push({ i: s.length, kind: stack.length ? "leftover" : "ok", stack: stack.slice(), pairs: pairs.slice() });
  return out;
}

const PAREN_CODE = `def is_valid(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in pairs:                     # a closer
            if not stack or stack[-1] != pairs[ch]:
                return False
            stack.pop()
        else:
            stack.append(ch)                # an opener
    return not stack`;

const PAREN_LINES: Record<ParenStep["kind"], number[]> = {
  start: [3],
  push: [4, 9, 10],
  pop: [4, 5, 6, 8],
  "bad-empty": [5, 6, 7],
  "bad-top": [5, 6, 7],
  ok: [11],
  leftover: [11],
};

export function ParenChecker() {
  const [s, setS] = useState("{[()()]}(");
  const steps = useMemo(() => parenTrace(s), [s]);
  const st = useStepper(steps.length, { interval: 650 });
  const cur = steps[st.i];
  const pairOf = new Map<number, number>();
  for (let k = 0; k < cur.pairs.length; k++) {
    pairOf.set(cur.pairs[k][0], k);
    pairOf.set(cur.pairs[k][1], k);
  }
  const colors = s.split("").map((_, k) => {
    if ((cur.kind === "bad-empty" || cur.kind === "bad-top") && k === cur.i) return C.red;
    if (cur.kind === "bad-top" && k === cur.stack[cur.stack.length - 1]) return C.red;
    if (cur.kind === "leftover" && cur.stack.includes(k)) return C.red;
    const p = pairOf.get(k);
    return p === undefined ? null : SERIES[p % 6];
  });
  const solid = s.split("").map((_, k) => pairOf.has(k));
  const stackItems: StackItem[] = cur.stack.map((k) => ({ key: k, label: s[k], color: cur.kind === "bad-top" && k === cur.stack[cur.stack.length - 1] ? C.red : C.blue }));
  const popped = cur.kind === "pop" ? cur.pairs[cur.pairs.length - 1][0] : -1;
  const ch = s[cur.i] ?? "";

  const story =
    s.length === 0
      ? "The empty string is balanced."
      : cur.kind === "start"
        ? "Scan left to right. Openers wait on the stack; each closer must match the most recent unmatched opener, which is exactly the top of the stack."
        : cur.kind === "push"
          ? `'${ch}' is an opener: push it. It will have to be closed before anything below it.`
          : cur.kind === "pop"
            ? `'${ch}' closes the '${s[popped]}' on top (from index ${popped}): pop. That pair is done.`
            : cur.kind === "bad-empty"
              ? `'${ch}' is a closer, but the stack is empty: nothing to close. Return False.`
              : cur.kind === "bad-top"
                ? `'${ch}' needs '${OPEN_OF[ch]}' on top, but the top is '${s[cur.stack[cur.stack.length - 1]]}'. Brackets cross: return False.`
                : cur.kind === "ok"
                  ? `End of string and the stack is empty: every opener was closed in the right order. Valid. O(n) time, O(n) space.`
                  : `End of string, but ${cur.stack.length} opener${cur.stack.length > 1 ? "s are" : " is"} still waiting on the stack: invalid.`;

  return (
    <Figure
      title="Valid parentheses: the stack remembers what must close next"
      caption="Type your own brackets (other characters are ignored). Matched pairs light up in the same color. The stack always holds the openers that are still waiting, innermost on top."
      controls={
        <div className="space-y-3">
          <TextField
            label="Brackets"
            value={s}
            maxLength={24}
            onChange={(v) => {
              setS(v.replace(/[^()[\]{}]/g, ""));
              st.reset();
            }}
          />
          <Presets
            items={["({[]})", "([)]", "((()", "())", "{[()()]}("]}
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
      <div className="mt-4 grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_10rem]">
        <div className="min-w-0 space-y-4">
          {s.length > 0 && (
            <ArrayStrip
              values={s.split("")}
              colors={colors}
              solid={solid}
              pointers={cur.i >= 0 && cur.i < s.length ? [{ i: cur.i, label: "ch", color: C.ink }] : []}
              topLanes={1}
              cell={40}
              minCell={26}
              fontSize={17}
            />
          )}
          <CodeTrace code={PAREN_CODE} active={PAREN_LINES[cur.kind]} size="xs" />
        </div>
        <StackView
          title="stack"
          items={stackItems}
          ghost={
            popped >= 0 ? (
              <span key={`g${cur.i}`} className="rounded-lg border-2 border-dashed border-zinc-300 px-2 py-0.5 font-mono text-[13px] text-zinc-400 line-through">
                {s[popped]}
              </span>
            ) : undefined
          }
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Monotonic stack: daily temperatures / next greater element.
// ------------------------------------------------------------------

const TEMPS = [73, 74, 75, 71, 69, 72, 76, 73];

type MonoStep = { i: number; kind: "start" | "pop" | "push" | "done"; stack: number[]; ans: (number | null)[]; j: number; pushes: number; pops: number };

function monoTrace(t: readonly number[]): MonoStep[] {
  const ans: (number | null)[] = t.map(() => null);
  const stack: number[] = [];
  let pushes = 0;
  let pops = 0;
  const out: MonoStep[] = [{ i: -1, kind: "start", stack: [], ans: ans.slice(), j: -1, pushes, pops }];
  for (let i = 0; i < t.length; i++) {
    while (stack.length && t[stack[stack.length - 1]] < t[i]) {
      const j = stack.pop() as number;
      ans[j] = i;
      pops++;
      out.push({ i, kind: "pop", stack: stack.slice(), ans: ans.slice(), j, pushes, pops });
    }
    stack.push(i);
    pushes++;
    out.push({ i, kind: "push", stack: stack.slice(), ans: ans.slice(), j: -1, pushes, pops });
  }
  out.push({ i: t.length, kind: "done", stack: stack.slice(), ans: ans.slice(), j: -1, pushes, pops });
  return out;
}

const MONO_CODE_DAYS = `def daily_temperatures(t):
    ans = [0] * len(t)
    stack = []                  # indices; temps strictly decreasing
    for i, x in enumerate(t):
        while stack and t[stack[-1]] < x:
            j = stack.pop()
            ans[j] = i - j      # i is j's first warmer day
        stack.append(i)
    return ans`;

const MONO_CODE_NGE = `def next_greater(nums):
    ans = [-1] * len(nums)
    stack = []                  # indices; values strictly decreasing
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:
            j = stack.pop()
            ans[j] = x          # x is j's next greater element
        stack.append(i)
    return ans`;

const MONO_LINES: Record<MonoStep["kind"], number[]> = { start: [2, 3], pop: [5, 6, 7], push: [5, 8], done: [9] };

export function MonotonicStack() {
  const [mode, setMode] = useState<"days" | "nge">("days");
  const steps = useMemo(() => monoTrace(TEMPS), []);
  const st = useStepper(steps.length, { interval: 800 });
  const cur = steps[st.i];
  const n = TEMPS.length;
  const lo = 64;
  const hi = 78;
  const W = 560;
  const H = 250;
  const padL = 10;
  const padB = 26;
  const colW = (W - 2 * padL) / n;
  const xc = (k: number) => padL + colW * (k + 0.5);
  const yv = (v: number) => H - padB - ((v - lo) / (hi - lo)) * (H - padB - 40);
  const inStack = new Set(cur.stack);
  const ansText = (k: number) => {
    const a = cur.ans[k];
    if (a === null) return st.atEnd ? (mode === "days" ? "0" : "−1") : "?";
    return mode === "days" ? String(a - k) : String(TEMPS[a]);
  };

  const story =
    cur.kind === "start"
      ? "The stack keeps the days still waiting for a warmer day. Their temperatures are strictly decreasing from bottom to top, which is why it's called a monotonic stack."
      : cur.kind === "pop"
        ? `Day ${cur.i} (${TEMPS[cur.i]}°) is warmer than day ${cur.j} (${TEMPS[cur.j]}°) on top of the stack. Day ${cur.j} finally has its answer: ${mode === "days" ? `${cur.i} − ${cur.j} = ${cur.i - cur.j} days` : `${TEMPS[cur.i]}`}. Pop it.`
        : cur.kind === "push"
          ? `Nothing left on the stack is colder than ${TEMPS[cur.i]}°, so day ${cur.i} joins the waiting list. The stack stays decreasing.`
          : `Done. Days still on the stack never get a warmer day (answer ${mode === "days" ? "0" : "−1"}). ${cur.pushes} pushes + ${cur.pops} pops ≤ 2n = ${2 * n}: O(n) despite the nested while loop.`;

  return (
    <Figure
      title="Monotonic stack: daily temperatures"
      caption="Bars are temperatures. Blue bars are on the stack (waiting); arcs connect each day to its first warmer day as soon as it is found. Every index is pushed once and popped at most once, so the total work is linear."
      controls={
        <div className="space-y-3">
          <Segmented
            size="sm"
            label="Answer"
            value={mode}
            onChange={setMode}
            options={[
              { value: "days", label: "Days until warmer" },
              { value: "nge", label: "Next greater value" },
            ]}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="min-w-0">
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Temperature bars with arcs to the next warmer day">
              {TEMPS.map((v, k) => {
                const active = k === cur.i;
                const waiting = inStack.has(k);
                const resolved = cur.ans[k] !== null;
                const fill = active ? C.orange : waiting ? C.blue : resolved ? "#d4d4d8" : "#e4e4e7";
                return (
                  <g key={k}>
                    <rect
                      x={xc(k) - colW * 0.32}
                      y={yv(v)}
                      width={colW * 0.64}
                      height={H - padB - yv(v)}
                      rx={4}
                      fill={fill}
                      style={{ transition: "fill 300ms" }}
                    />
                    <text x={xc(k)} y={yv(v) - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>
                      {v}°
                    </text>
                    <text x={xc(k)} y={H - 8} textAnchor="middle" fontSize={11} fill={C.muted} fontFamily="ui-monospace, monospace">
                      {k}
                    </text>
                  </g>
                );
              })}
              {cur.ans.map((a, j) => {
                if (a === null) return null;
                const x1 = xc(j);
                const x2 = xc(a);
                const top = Math.min(yv(TEMPS[j]), yv(TEMPS[a])) - 18 - (a - j) * 4;
                const fresh = cur.kind === "pop" && j === cur.j;
                return (
                  <path
                    key={`arc${j}`}
                    d={`M${x1},${yv(TEMPS[j]) - 18} C${x1},${top} ${x2},${top} ${x2},${yv(TEMPS[a]) - 18}`}
                    fill="none"
                    stroke={fresh ? C.orange : C.aqua}
                    strokeWidth={fresh ? 3 : 2}
                    className="pi-pop"
                    opacity={fresh ? 1 : 0.75}
                  />
                );
              })}
            </svg>
          </div>
          <div className="mt-2">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">ans</div>
            <ArrayStrip
              values={TEMPS.map((_, k) => ansText(k))}
              colors={TEMPS.map((_, k) => (cur.kind === "pop" && k === cur.j ? C.orange : cur.ans[k] !== null ? C.aqua : null))}
              cellHeight={36}
              fontSize={14}
            />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">stack (bottom → top)</div>
            <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50/60 p-2">
              {cur.stack.length === 0 && <span className="text-xs text-zinc-400">empty</span>}
              {cur.stack.map((k) => (
                <span key={k} className="pi-pop rounded-md px-2 py-0.5 font-mono text-[13px] font-semibold text-white" style={{ background: C.blue }}>
                  {k}:{TEMPS[k]}°
                </span>
              ))}
            </div>
          </div>
          <CodeTrace code={mode === "days" ? MONO_CODE_DAYS : MONO_CODE_NGE} active={MONO_LINES[cur.kind]} size="xs" />
          <div className="grid grid-cols-2 gap-2">
            <OpCounter label="Pushes" value={cur.pushes} color={C.blue} max={n} />
            <OpCounter label="Pops" value={cur.pops} color={C.orange} max={n} />
          </div>
        </div>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "current day i", color: C.orange, shape: "box" },
          { label: "on the stack (waiting)", color: C.blue, shape: "box" },
          { label: "answered", color: "#d4d4d8", shape: "box" },
          { label: "link to first warmer day", color: C.aqua },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Game: stack (LIFO) vs queue (FIFO).
// ------------------------------------------------------------------

type Op = { push: string } | { pop: true };

function makeOps(seed: number): Op[] {
  const rng = mulberry32(seed);
  const ops: Op[] = [];
  let next = 0;
  let size = 0;
  while (ops.length < 13) {
    const canPush = next < 8;
    const doPush = size === 0 || (canPush && rng() < (size < 2 ? 0.7 : 0.45));
    if (doPush && canPush) {
      ops.push({ push: String.fromCharCode(65 + next) });
      next++;
      size++;
    } else if (size > 0) {
      ops.push({ pop: true });
      size--;
    } else break;
  }
  return ops;
}

function runOps(ops: readonly Op[], upto: number, lifo: boolean) {
  const items: string[] = [];
  const outs: string[] = [];
  for (let k = 0; k < upto; k++) {
    const op = ops[k];
    if ("push" in op) items.push(op.push);
    else {
      const x = lifo ? items.pop() : items.shift();
      if (x) outs.push(x);
    }
  }
  return { items, outs };
}

export function StackQueueGame() {
  const [seed, setSeed] = useState(3);
  const [lifo, setLifo] = useState(true);
  const [k, setK] = useState(0);
  const [score, setScore] = useState(0);
  const [tries, setTries] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const ops = useMemo(() => makeOps(seed), [seed]);
  const state = runOps(ops, k, lifo);
  const nextOp = ops[k];
  const awaitingPop = Boolean(nextOp && "pop" in nextOp);
  const finished = k >= ops.length;
  const expected = awaitingPop ? (lifo ? state.items[state.items.length - 1] : state.items[0]) : null;

  function restart(newSeedValue?: number, newLifo?: boolean) {
    if (newSeedValue !== undefined) setSeed(newSeedValue);
    if (newLifo !== undefined) setLifo(newLifo);
    setK(0);
    setFeedback(null);
  }

  function advance() {
    if (!nextOp || awaitingPop) return;
    setFeedback(null);
    setK(k + 1);
  }

  function guess(x: string) {
    if (!awaitingPop || expected === null) return;
    const ok = x === expected;
    setTries(tries + 1);
    if (ok) setScore(score + 1);
    setFeedback({
      ok,
      text: ok
        ? `Yes: ${expected} comes out. ${lifo ? "It was the last one in, so it is the first one out." : "It has waited longest, so it is the first one out."}`
        : `No, ${expected} comes out, not ${x}. ${lifo ? "A stack always removes the newest item (the top)." : "A queue always removes the oldest item (the front)."}`,
    });
    setK(k + 1);
  }

  return (
    <Figure
      title="Game: what comes out next?"
      caption="Run the operation tape. Pushes happen when you press Next; at every pop you have to predict which item leaves. Switch between stack and queue: same tape, different order out."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            size="sm"
            value={lifo ? "stack" : "queue"}
            onChange={(v) => restart(undefined, v === "stack")}
            options={[
              { value: "stack", label: "Stack (LIFO)" },
              { value: "queue", label: "Queue (FIFO)" },
            ]}
          />
          <span className="font-mono text-[13px] font-semibold text-zinc-700">
            Score {score} / {tries}
          </span>
          <div className="flex-1" />
          <Button variant="ghost" onClick={() => restart(newSeed())}>
            New tape
          </Button>
          <Button variant="primary" onClick={advance} disabled={awaitingPop || finished}>
            {finished ? "Tape finished" : "Next op →"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-wrap gap-1.5">
        {ops.map((op, j) => (
          <span
            key={j}
            className={`rounded-md border px-2 py-0.5 font-mono text-[12.5px] font-semibold transition-colors ${
              j < k ? "border-zinc-200 bg-zinc-50 text-zinc-400" : j === k ? "border-indigo-400 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-200" : "border-zinc-200 bg-white text-zinc-700"
            }`}
          >
            {"push" in op ? `push ${op.push}` : "pop"}
          </span>
        ))}
      </div>
      <div className="mt-4 grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex justify-center">
          {lifo ? (
            <StackView title="stack" items={state.items.map((x) => ({ key: x, label: x, color: C.blue }))} minRows={6} />
          ) : (
            <div className="w-full">
              <div className="mb-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-500">queue</div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold uppercase text-indigo-600">front ←</span>
                <div className="flex min-h-12 flex-1 items-center gap-1 rounded-xl border-y-2 border-zinc-300 bg-zinc-50/60 px-1.5 py-1.5">
                  {state.items.map((x) => (
                    <span key={x} className="pi-pop flex h-[30px] w-10 items-center justify-center rounded-lg border-2 font-mono text-[14px] font-semibold" style={{ borderColor: C.orange, background: mix(C.orange, "#ffffff", 0.8) }}>
                      {x}
                    </span>
                  ))}
                </div>
                <span className="text-[10px] font-semibold uppercase text-indigo-600">← back</span>
              </div>
            </div>
          )}
        </div>
        <div className="space-y-3">
          {awaitingPop ? (
            <div className="pi-pop rounded-xl bg-indigo-50/70 p-3 ring-1 ring-indigo-100">
              <div className="text-[14px] font-semibold text-indigo-900">pop() — which item comes out?</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {state.items.map((x) => (
                  <button
                    key={x}
                    type="button"
                    onClick={() => guess(x)}
                    className="size-10 rounded-lg border-2 border-zinc-300 bg-white font-mono text-[16px] font-bold text-zinc-800 hover:border-indigo-400 hover:bg-indigo-50"
                  >
                    {x}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-zinc-50 p-3 text-[14px] text-zinc-600 ring-1 ring-zinc-200">
              {finished ? "Tape finished. Try the other structure on the same tape, or get a new tape." : nextOp && "push" in nextOp ? `Next: push ${nextOp.push}. Press Next.` : ""}
            </div>
          )}
          {feedback && (
            <div key={`${k}-${feedback.text}`} className={`pi-pop rounded-xl px-3 py-2 text-[14px] ${feedback.ok ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
              {feedback.text}
            </div>
          )}
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">came out, in order</div>
            <div className="flex min-h-9 flex-wrap gap-1.5">
              {state.outs.map((x) => (
                <span key={x} className="pi-pop rounded-md bg-zinc-800 px-2 py-0.5 font-mono text-[13px] font-semibold text-white">
                  {x}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Sliding window maximum with a deque.
// ------------------------------------------------------------------

const SW_NUMS = [1, 3, -1, -3, 5, 3, 6, 7, 2, 4];

type DqStep = { i: number; kind: "start" | "popback" | "push" | "expire" | "emit" | "done"; dq: number[]; out: number[]; gone: number };

function dequeTrace(nums: readonly number[], k: number): DqStep[] {
  const dq: number[] = [];
  const out: number[] = [];
  const steps: DqStep[] = [{ i: -1, kind: "start", dq: [], out: [], gone: -1 }];
  for (let i = 0; i < nums.length; i++) {
    while (dq.length && nums[dq[dq.length - 1]] <= nums[i]) {
      const g = dq.pop() as number;
      steps.push({ i, kind: "popback", dq: dq.slice(), out: out.slice(), gone: g });
    }
    dq.push(i);
    steps.push({ i, kind: "push", dq: dq.slice(), out: out.slice(), gone: -1 });
    if (dq[0] <= i - k) {
      const g = dq.shift() as number;
      steps.push({ i, kind: "expire", dq: dq.slice(), out: out.slice(), gone: g });
    }
    if (i >= k - 1) {
      out.push(nums[dq[0]]);
      steps.push({ i, kind: "emit", dq: dq.slice(), out: out.slice(), gone: -1 });
    }
  }
  steps.push({ i: nums.length - 1, kind: "done", dq: dq.slice(), out: out.slice(), gone: -1 });
  return steps;
}

const DQ_CODE = `from collections import deque

def max_sliding_window(nums, k):
    dq, out = deque(), []         # indices; values decreasing
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()              # can never be a max again
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()          # front slid out of the window
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out`;

const DQ_LINES: Record<DqStep["kind"], number[]> = { start: [4], popback: [6, 7], push: [8], expire: [9, 10], emit: [11, 12], done: [13] };

export function SlidingMaxDeque() {
  const [k, setK] = useState(3);
  const steps = useMemo(() => dequeTrace(SW_NUMS, k), [k]);
  const st = useStepper(steps.length, { interval: 700 });
  const cur = steps[st.i];
  const n = SW_NUMS.length;
  const winFrom = Math.max(0, cur.i - k + 1);
  const spans: Span[] = cur.i >= 0 ? [{ from: winFrom, to: cur.i, color: C.blue, fill: true }] : [];
  const front = cur.dq[0];
  const colors = SW_NUMS.map((_, j) => (cur.dq.includes(j) ? (j === front ? C.green : C.aqua) : j === cur.gone ? C.red : null));
  const x = SW_NUMS[cur.i];

  const story =
    cur.kind === "start"
      ? "The deque holds indices whose values are decreasing from front to back. The front is always the current window's maximum."
      : cur.kind === "popback"
        ? `${x} arrives. ${SW_NUMS[cur.gone]} (index ${cur.gone}) is ≤ ${x} and older, so it can never be the maximum of any future window: pop it from the back.`
        : cur.kind === "push"
          ? `Append index ${cur.i} (value ${x}) at the back. The deque is still decreasing.`
          : cur.kind === "expire"
            ? `Index ${cur.gone} at the front is outside the window [${winFrom}, ${cur.i}]: pop it from the front.`
            : cur.kind === "emit"
              ? `Window [${winFrom}, ${cur.i}] is full; its maximum is the front: nums[${front}] = ${SW_NUMS[front]}.`
              : `Done: ${cur.out.length} window maxima in O(n). Each index entered and left the deque at most once.`;

  return (
    <Figure
      title="Sliding window maximum with a monotonic deque"
      caption="The blue bracket is the window of size k. The deque keeps only candidates that could still become a maximum; a new value evicts every smaller value behind it. Change k and replay."
      controls={
        <div className="space-y-3">
          <Slider
            label="Window size k"
            value={k}
            min={1}
            max={5}
            step={1}
            onChange={(v) => {
              setK(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <ArrayStrip values={SW_NUMS} spans={spans} colors={colors} pointers={cur.i >= 0 ? [{ i: cur.i, label: "i", color: C.blue }] : []} topLanes={1} />
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex justify-between text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              <span>deque: front</span>
              <span>back</span>
            </div>
            <div className="flex min-h-12 items-center gap-1.5 rounded-xl border-y-2 border-zinc-300 bg-zinc-50/60 px-2 py-1.5">
              {cur.dq.map((j) => (
                <span
                  key={j}
                  className="pi-pop flex flex-col items-center rounded-lg border-2 px-2 py-0.5 font-mono"
                  style={{ borderColor: j === front ? C.green : C.aqua, background: mix(j === front ? C.green : C.aqua, "#ffffff", 0.82) }}
                >
                  <span className="text-[14px] font-bold">{SW_NUMS[j]}</span>
                  <span className="text-[10px] text-zinc-500">i={j}</span>
                </span>
              ))}
              {cur.gone >= 0 && (
                <span key={`gone${st.i}`} className="pi-pop ml-auto rounded-md border-2 border-dashed border-rose-300 px-2 py-0.5 font-mono text-[13px] text-rose-500 line-through">
                  {SW_NUMS[cur.gone]}
                </span>
              )}
            </div>
          </div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">output (max of each window)</div>
            <div className="flex min-h-9 flex-wrap gap-1.5">
              {cur.out.map((v, j) => (
                <span key={j} className="pi-pop rounded-md px-2 py-0.5 font-mono text-[13px] font-semibold" style={{ background: C.green, color: textOn(C.green) }}>
                  {v}
                </span>
              ))}
            </div>
          </div>
          <Readouts cols={2}>
            <Readout label="Windows" value={`${cur.out.length} / ${Math.max(0, n - k + 1)}`} />
            <Readout label="Naive cost" value={`${Math.max(0, n - k + 1) * k} ops`} sub="k per window" />
          </Readouts>
        </div>
        <CodeTrace code={DQ_CODE} active={DQ_LINES[cur.kind]} size="xs" />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Min stack.
// ------------------------------------------------------------------

const MIN_PUSHES = [5, 8, 3, 7, 3, 1, 9, 4];

export function MinStackDemo() {
  const [stack, setStack] = useState<{ v: number; m: number; id: number }[]>([
    { v: 5, m: 5, id: 0 },
    { v: 8, m: 5, id: 1 },
    { v: 3, m: 3, id: 2 },
  ]);
  const [nextId, setNextId] = useState(3);
  const [val, setVal] = useState(6);
  const [msg, setMsg] = useState("Each entry stores (value, minimum of everything at or below it). getMin() just reads the top pair.");
  const top = stack[stack.length - 1];

  function push(v: number) {
    if (stack.length >= 8) return;
    const m = top ? Math.min(v, top.m) : v;
    setStack([...stack, { v, m, id: nextId }]);
    setNextId(nextId + 1);
    setMsg(`push(${v}): new min = min(${v}, ${top ? top.m : "∞"}) = ${m}. Stored alongside it, so it is still known after later pushes and pops.`);
  }
  function pop() {
    if (!top) return;
    const below = stack[stack.length - 2];
    setStack(stack.slice(0, -1));
    setMsg(`pop() removed ${top.v}. The minimum instantly reverts to ${below ? below.m : "nothing (empty)"}: it was saved in the pair below, no rescan needed.`);
  }

  return (
    <Figure
      title="Min stack: O(1) getMin by remembering history"
      caption="Push and pop values. A single 'current min' variable would break on pop (what was the min before?). Storing the running minimum with every entry answers getMin in O(1) for the cost of O(n) extra space."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[12rem] flex-1">
              <Slider label="Value to push" value={val} min={0} max={9} step={1} onChange={setVal} format={(v) => String(v)} />
            </div>
            <Button variant="primary" onClick={() => push(val)} disabled={stack.length >= 8}>
              push({val})
            </Button>
            <Button onClick={pop} disabled={!top}>
              pop()
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                const rng = mulberry32(newSeed());
                push(MIN_PUSHES[Math.floor(rng() * MIN_PUSHES.length)]);
              }}
              disabled={stack.length >= 8}
            >
              Random push
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="top()" value={top ? top.v : "—"} color={C.blue} />
            <Readout label="getMin()" value={top ? top.m : "—"} color={C.green} />
            <Readout label="Size" value={stack.length} />
          </Readouts>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-4 flex flex-wrap items-start justify-center gap-8">
        <StackView title="value" items={stack.map((e) => ({ key: e.id, label: e.v, color: C.blue }))} minRows={8} width="w-24" />
        <StackView title="min so far" items={stack.map((e) => ({ key: e.id, label: e.m, color: C.green }))} minRows={8} width="w-24" />
      </div>
      <Vars className="mt-3 justify-center" items={[{ name: "pairs", value: `[${stack.map((e) => `(${e.v},${e.m})`).join(", ")}]` }]} />
    </Figure>
  );
}
