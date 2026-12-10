"use client";

import { useMemo, useState } from "react";
import { Dot, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { CodePane, OutputPane } from "./_shared-a";

// ------------------------------------------------------------------
// 1. The iterator protocol: what a for loop really does.
// ------------------------------------------------------------------

type IterStep = { line: number; index: number | null; ret?: string; exc?: boolean; out: string[]; x?: string; note: string };
type IterScenario = "for" | "exhaust";

const NUMS = [10, 20, 30];

const ITER_CODE: Record<IterScenario, string[]> = {
  for: [
    "nums = [10, 20, 30]",
    "it = iter(nums)           # nums.__iter__()",
    "while True:",
    "    try:",
    "        x = next(it)      # it.__next__()",
    "    except StopIteration:",
    "        break",
    "    print(x)",
  ],
  exhaust: ["nums = [10, 20, 30]", "it = iter(nums)", "print(list(it))", "print(list(it))", "print(iter(it) is it)"],
};

function iterSteps(sc: IterScenario): IterStep[] {
  if (sc === "for") {
    const steps: IterStep[] = [
      { line: 0, index: null, out: [], note: "for x in nums: print(x) is shorthand for exactly this loop. Step through it." },
      { line: 1, index: null, out: [], note: "A list is an iterable: it can hand out iterators, but it doesn't track a position itself." },
      {
        line: 2,
        index: 0,
        out: [],
        note: "iter(nums) calls nums.__iter__(), which returns a fresh list_iterator object. Its only job: remember the next position (0).",
      },
    ];
    const out: string[] = [];
    NUMS.forEach((v, i) => {
      steps.push({ line: 5, index: i + 1, ret: String(v), out: [...out], x: String(v), note: `next(it) calls it.__next__(): returns nums[${i}] = ${v} and moves the position to ${i + 1}.` });
      out.push(String(v));
      steps.push({ line: 8, index: i + 1, out: [...out], x: String(v), note: `The loop body runs with x = ${v}.` });
    });
    steps.push({
      line: 5,
      index: 3,
      exc: true,
      out: [...out],
      x: "30",
      note: "Position 3 is past the end, so __next__ raises StopIteration instead of returning a value. That exception is the 'I'm done' signal.",
    });
    steps.push({ line: 7, index: 3, out: [...out], x: "30", note: "The loop catches StopIteration and stops silently. Every for loop, comprehension, sum() and list() works this way." });
    return steps;
  }
  return [
    { line: 0, index: null, out: [], note: "Iterators are one-shot. Predict both prints before stepping." },
    { line: 1, index: null, out: [], note: "The list itself." },
    { line: 2, index: 0, out: [], note: "One iterator, positioned at 0." },
    {
      line: 3,
      index: 3,
      out: ["[10, 20, 30]"],
      note: "list(it) calls next(it) until StopIteration. The iterator's position is now at the end, and it stays there.",
    },
    {
      line: 4,
      index: 3,
      exc: true,
      out: ["[10, 20, 30]", "[]"],
      note: "Same iterator: the very first next() raises StopIteration, so list() collects nothing. Nothing resets an exhausted iterator.",
    },
    {
      line: 5,
      index: 3,
      out: ["[10, 20, 30]", "[]", "True"],
      note: "An iterator's __iter__ returns itself. So looping over an iterator (or a generator) twice gives nothing the second time, while looping over the list again calls iter(nums) and gets a fresh iterator.",
    },
  ];
}

export function IteratorProtocol() {
  const [sc, setSc] = useState<IterScenario>("for");
  const steps = useMemo(() => iterSteps(sc), [sc]);
  const st = useStepper(steps.length, { interval: 1300 });
  const step = steps[st.i];

  return (
    <Figure
      title="What a for loop really does"
      caption={
        <>
          Two protocols: an <strong>iterable</strong> has <code>__iter__()</code> that returns an iterator; an <strong>iterator</strong> has{" "}
          <code>__next__()</code> that returns the next value or raises <code>StopIteration</code>, and its own <code>__iter__()</code> returns
          itself. Watch the position marker move under the list.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Program"
            value={sc}
            onChange={(v) => {
              setSc(v);
              st.reset();
            }}
            options={[
              { value: "for", label: "A for loop, desugared" },
              { value: "exhaust", label: "Using an iterator twice" },
            ]}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={ITER_CODE[sc]} active={step.line || null} tone={step.exc ? "rose" : "indigo"} />
          <OutputPane lines={step.out} />
        </div>
        <div className="min-w-0 space-y-4 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4">
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">nums: list (iterable)</div>
            <div className="flex gap-1.5">
              {step.line >= 1 &&
                NUMS.map((v, i) => {
                  const consumed = step.index !== null && i < step.index;
                  const justRet = step.ret === String(v) && step.index === i + 1;
                  return (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <span
                        className={`flex h-11 w-14 items-center justify-center rounded-lg border-2 font-mono text-base font-bold transition-colors duration-300 ${
                          justRet ? "border-indigo-500 bg-indigo-600 text-white" : consumed ? "border-zinc-200 bg-zinc-100 text-zinc-400" : "border-sky-300 bg-white text-sky-900"
                        }`}
                      >
                        {v}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">{i}</span>
                    </div>
                  );
                })}
              {step.line >= 1 && (
                <div className="flex flex-col items-center gap-1">
                  <span className="flex h-11 w-12 items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 font-mono text-[10px] text-zinc-400">end</span>
                  <span className="font-mono text-[10px] text-zinc-400">3</span>
                </div>
              )}
            </div>
            {step.index !== null && (
              <div className="relative mt-1 h-5">
                <span
                  className="absolute top-0 font-mono text-[13px] font-bold text-orange-600 transition-[left] duration-500"
                  style={{ left: `${step.index * 62 + 21}px` }}
                >
                  ▲
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-start gap-3">
            {step.index !== null ? (
              <div className="pi-pop rounded-xl border border-orange-300 bg-white px-3 py-2 shadow-xs">
                <div className="font-mono text-xs font-semibold text-violet-700">list_iterator</div>
                <div className="mt-1 font-mono text-[13px] text-zinc-800">
                  position = <span className="font-bold text-orange-600">{step.index}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500">iter(it) is it → True</div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-zinc-300 px-3 py-2 text-xs text-zinc-400">no iterator yet</div>
            )}
            {step.ret && (
              <div key={`r${st.i}`} className="pi-pop rounded-xl bg-indigo-600 px-3 py-2 font-mono text-[13px] font-semibold text-white shadow-sm">
                next(it) → {step.ret}
              </div>
            )}
            {step.exc && (
              <div key={`e${st.i}`} className="pi-pop rounded-xl bg-rose-600 px-3 py-2 font-mono text-[13px] font-semibold text-white shadow-sm">
                raise StopIteration
              </div>
            )}
            {step.x && (
              <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2 font-mono text-[13px] text-zinc-800">
                x = <span className="font-bold">{step.x}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Narration>{step.note}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Lazy pipeline vs eager lists.
// ------------------------------------------------------------------

type PMode = "lazy" | "eager";
type Consumer = "sum" | "first";
type PFrame = {
  stage: number; // -1 none, 0 nums, 1 squares, 2 evens, 3 consumer
  value: number | null;
  dropped: boolean;
  pulled: number; // how many values taken from nums
  squares: number[];
  evens: number[];
  total: number | null;
  result: string | null;
  computed: number;
  held: number;
  line: number;
  note: string;
};

const SRC = [1, 2, 3, 4, 5, 6, 7, 8];

function pipelineFrames(mode: PMode, consumer: Consumer): PFrame[] {
  const frames: PFrame[] = [];
  const base = { value: null, dropped: false, squares: [] as number[], evens: [] as number[], total: null, result: null };
  if (mode === "lazy") {
    frames.push({
      ...base,
      stage: -1,
      pulled: 0,
      computed: 0,
      held: 0,
      line: 3,
      note: "Lines 2–3 only built two paused generator objects. Nothing has been computed. Line 4 starts pulling values through the chain.",
    });
    let total = 0;
    let computed = 0;
    for (const x of SRC) {
      frames.push({
        ...base,
        stage: 0,
        value: x,
        pulled: x,
        total: consumer === "sum" ? total : null,
        computed,
        held: 1,
        line: 4,
        note: `${consumer === "sum" ? "sum()" : "next()"} asks evens for a value → evens asks squares → squares pulls x = ${x} from nums.`,
      });
      computed++;
      const v = x * x;
      frames.push({ ...base, stage: 1, value: v, pulled: x, total: consumer === "sum" ? total : null, computed, held: 1, line: 2, note: `squares computes ${x} * ${x} = ${v} and yields it, then pauses.` });
      if (v % 2) {
        frames.push({
          ...base,
          stage: 2,
          value: v,
          dropped: true,
          pulled: x,
          total: consumer === "sum" ? total : null,
          computed,
          held: 0,
          line: 3,
          note: `${v} is odd: evens drops it and immediately asks squares for another value. Nothing is stored.`,
        });
        continue;
      }
      frames.push({ ...base, stage: 2, value: v, pulled: x, total: consumer === "sum" ? total : null, computed, held: 1, line: 3, note: `${v} is even: evens yields it.` });
      if (consumer === "first") {
        frames.push({
          ...base,
          stage: 3,
          value: v,
          pulled: x,
          result: String(v),
          computed,
          held: 0,
          line: 4,
          note: `next() has its answer, ${v}, after computing just ${computed} square${computed > 1 ? "s" : ""}. The other ${SRC.length - x} numbers are never touched.`,
        });
        return frames;
      }
      total += v;
      frames.push({ ...base, stage: 3, value: v, pulled: x, total, computed, held: 0, line: 4, note: `sum adds it: running total = ${total}. Only this one value was ever in flight.` });
    }
    frames.push({
      ...base,
      stage: -1,
      pulled: 8,
      total,
      result: String(total),
      computed,
      held: 0,
      line: 4,
      note: `nums is exhausted, StopIteration ripples up the chain, and sum returns ${total}. Peak memory: one value at a time.`,
    });
    return frames;
  }
  // eager
  frames.push({ ...base, stage: -1, pulled: 0, computed: 0, held: 0, line: 2, note: "A list comprehension runs to completion before the next line starts." });
  const squares: number[] = [];
  for (const x of SRC) {
    squares.push(x * x);
    frames.push({ ...base, stage: 1, value: x * x, pulled: x, squares: [...squares], computed: squares.length, held: squares.length, line: 2, note: `squares[${x - 1}] = ${x * x}. The whole list is built and stored.` });
  }
  const evens: number[] = [];
  for (const s of squares) {
    const keep = s % 2 === 0;
    if (keep) evens.push(s);
    frames.push({
      ...base,
      stage: 2,
      value: s,
      dropped: !keep,
      pulled: 8,
      squares,
      evens: [...evens],
      computed: 8,
      held: 8 + evens.length,
      line: 3,
      note: keep ? `${s} is even → appended to evens. Both lists are alive now.` : `${s} is odd → skipped.`,
    });
  }
  if (consumer === "first") {
    frames.push({
      ...base,
      stage: 3,
      value: evens[0],
      pulled: 8,
      squares,
      evens,
      result: String(evens[0]),
      computed: 8,
      held: 12,
      line: 4,
      note: `evens[0] = ${evens[0]}. Correct answer, but we computed all 8 squares and stored 12 values to use one of them.`,
    });
    return frames;
  }
  let total = 0;
  for (const v of evens) {
    total += v;
    frames.push({ ...base, stage: 3, value: v, pulled: 8, squares, evens, total, computed: 8, held: 12, line: 4, note: `sum: running total = ${total}.` });
  }
  frames.push({
    ...base,
    stage: -1,
    pulled: 8,
    squares,
    evens,
    total,
    result: String(total),
    computed: 8,
    held: 12,
    line: 4,
    note: `Same answer, ${total}, but both lists (12 values) sat in memory. With 10 million inputs that is hundreds of megabytes.`,
  });
  return frames;
}

const STAGES = ["nums", "squares", "evens", "result"];

export function LazyPipeline() {
  const [mode, setMode] = useState<PMode>("lazy");
  const [consumer, setConsumer] = useState<Consumer>("sum");
  const frames = useMemo(() => pipelineFrames(mode, consumer), [mode, consumer]);
  const other = useMemo(() => pipelineFrames(mode === "lazy" ? "eager" : "lazy", consumer), [mode, consumer]);
  const st = useStepper(frames.length, { interval: 750 });
  const f = frames[st.i];
  const peak = Math.max(...frames.slice(0, st.i + 1).map((q) => q.held));

  const code =
    mode === "lazy"
      ? ["nums = range(1, 9)", "squares = (x * x for x in nums)", "evens = (s for s in squares if s % 2 == 0)", consumer === "sum" ? "result = sum(evens)" : "result = next(evens)"]
      : ["nums = range(1, 9)", "squares = [x * x for x in nums]", "evens = [s for s in squares if s % 2 == 0]", consumer === "sum" ? "result = sum(evens)" : "result = evens[0]"];

  const mine = frames.map((q, i) => [i, q.held] as [number, number]);
  const theirs = other.map((q, i) => [i, q.held] as [number, number]);
  const xMax = Math.max(frames.length, other.length) - 1;
  const lazyPts = mode === "lazy" ? mine : theirs;
  const eagerPts = mode === "lazy" ? theirs : mine;

  return (
    <Figure
      title="Lazy generators vs eager lists"
      caption={
        <>
          Generator expressions (round brackets) form a <strong>pull</strong> pipeline: the consumer asks for one value and it travels through every
          stage before the next one is even computed. List comprehensions (square brackets) finish each stage completely and store it. Compare the
          memory curves, then switch the consumer to <code>next</code> to see laziness skip work entirely.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Build with"
              value={mode}
              onChange={(v) => {
                setMode(v);
                st.reset();
              }}
              options={[
                { value: "lazy", label: "( generators )" },
                { value: "eager", label: "[ list comprehensions ]" },
              ]}
            />
            <Segmented
              label="Consumer"
              value={consumer}
              onChange={(v) => {
                setConsumer(v);
                st.reset();
              }}
              options={[
                { value: "sum", label: "sum: needs everything" },
                { value: "first", label: "first even square" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="squares computed" value={f.computed} />
            <Readout label="values held now" value={f.held} color={mode === "lazy" ? C.blue : C.orange} />
            <Readout label="peak held" value={peak} />
            <Readout label="result" value={f.result ?? (f.total !== null ? `${f.total} …` : "—")} />
          </Readouts>
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={code} active={f.line} />
          <Narration>{f.note}</Narration>
        </div>
        <div className="min-w-0">
          <div className="grid grid-cols-4 gap-2">
            {STAGES.map((name, si) => {
              const here = f.stage === si;
              return (
                <div key={name} className={`rounded-xl border p-2 transition-colors duration-300 ${here ? "border-indigo-300 bg-indigo-50/70" : "border-zinc-200 bg-white"}`}>
                  <div className="truncate font-mono text-[11px] font-semibold text-zinc-600">{name}</div>
                  <div className="mt-1 text-[10px] text-zinc-400">
                    {si === 0 ? "range" : si === 3 ? (consumer === "sum" ? "sum()" : mode === "lazy" ? "next()" : "[0]") : mode === "lazy" ? "generator ⏸" : "list"}
                  </div>
                  <div className="mt-2 flex min-h-16 flex-wrap content-start gap-1">
                    {si === 0 &&
                      SRC.map((x) => (
                        <span
                          key={x}
                          className={`flex size-6 items-center justify-center rounded font-mono text-[10.5px] font-semibold ${
                            here && f.value === x ? "bg-indigo-600 text-white" : x <= f.pulled ? "bg-zinc-100 text-zinc-300" : "bg-sky-50 text-sky-800 ring-1 ring-sky-200"
                          }`}
                        >
                          {x}
                        </span>
                      ))}
                    {si === 1 &&
                      (mode === "eager"
                        ? f.squares.map((v, i) => (
                            <span key={i} className={`flex h-6 min-w-6 items-center justify-center rounded bg-orange-50 px-1 font-mono text-[10.5px] font-semibold text-orange-800 ring-1 ring-orange-200 ${i === f.squares.length - 1 && here ? "pi-pop" : ""}`}>
                              {v}
                            </span>
                          ))
                        : here && (
                            <span key={st.i} className="pi-pop flex h-7 min-w-7 items-center justify-center rounded-full bg-indigo-600 px-1.5 font-mono text-[11px] font-bold text-white">
                              {f.value}
                            </span>
                          ))}
                    {si === 2 && (
                      <>
                        {mode === "eager" &&
                          f.evens.map((v, i) => (
                            <span key={i} className="flex h-6 min-w-6 items-center justify-center rounded bg-orange-50 px-1 font-mono text-[10.5px] font-semibold text-orange-800 ring-1 ring-orange-200">
                              {v}
                            </span>
                          ))}
                        {here && mode === "lazy" && (
                          <span
                            key={st.i}
                            className={`pi-pop flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-bold ${
                              f.dropped ? "bg-rose-100 text-rose-600 line-through" : "bg-indigo-600 text-white"
                            }`}
                          >
                            {f.value}
                          </span>
                        )}
                        {here && mode === "eager" && f.dropped && <span className="pi-pop font-mono text-[11px] text-rose-500 line-through">{f.value}</span>}
                      </>
                    )}
                    {si === 3 && (
                      <div className="font-mono text-[12px]">
                        {here && f.value !== null && (
                          <span key={st.i} className="pi-pop mb-1 flex h-7 min-w-7 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[11px] font-bold text-white">
                            {f.value}
                          </span>
                        )}
                        {f.total !== null && <div className="text-zinc-600">total {f.total}</div>}
                        {f.result !== null && <div className="font-bold text-emerald-700">= {f.result}</div>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3">
            <Plot x={[0, Math.max(1, xMax)]} y={[0, 13]} height={170} xTicks={[]} yTicks={[0, 4, 8, 12]} xLabel="time (steps)" yLabel="values in memory" ariaLabel="Values held in memory over time, lazy versus eager">
              {(s) => (
                <>
                  <Polyline s={s} points={eagerPts} color={C.orange} width={2.25} opacity={mode === "eager" ? 1 : 0.45} />
                  <Polyline s={s} points={lazyPts} color={C.blue} width={2.25} dash="5 3" opacity={mode === "lazy" ? 1 : 0.45} />
                  <VLine s={s} x={st.i} color={C.faint} />
                  <Dot s={s} x={st.i} y={f.held} r={5} color={mode === "lazy" ? C.blue : C.orange} />
                </>
              )}
            </Plot>
            <Legend
              items={[
                { label: "list comprehensions", color: C.orange },
                { label: "generator expressions", color: C.blue, dash: true },
              ]}
            />
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Drive a generator yourself: next, send, close, yield from.
// ------------------------------------------------------------------

type GStatus = "GEN_CREATED" | "GEN_SUSPENDED" | "GEN_CLOSED";
type GFrame = { fn: string; line: number; locals: [string, string][] };
type Snap = { line: number; frames: GFrame[]; printed?: string };
type Mem = { status: GStatus; n: number; total: number; count: number; avg: number | null; x: string | null; phase: number; r: string | null; frames: GFrame[] };
type Act = { kind: "next" } | { kind: "send"; v: number } | { kind: "close" };
type Outcome = { snaps: Snap[]; mem: Mem; reply: string; error?: string; note: string };
type Prog = "countdown" | "averager" | "delegate";

const PROG_CODE: Record<Prog, string[]> = {
  countdown: ["def countdown(n):", '    print("starting")', "    while n > 0:", "        yield n", "        n -= 1", '    return "liftoff"'],
  averager: ["def averager():", "    total, count = 0, 0", "    avg = None", "    while True:", "        x = yield avg", "        total += x", "        count += 1", "        avg = total / count"],
  delegate: ["def inner():", '    x = yield "a"', '    yield f"got {x}"', '    return "inner done"', "", "def outer():", "    r = yield from inner()", "    yield r"],
};
const PROG_CALL: Record<Prog, string> = { countdown: "g = countdown(3)", averager: "g = averager()", delegate: "g = outer()" };

const MEM0: Mem = { status: "GEN_CREATED", n: 3, total: 0, count: 0, avg: null, x: null, phase: 0, r: null, frames: [] };

const pyFloat = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
const SEND_TO_NEW = "TypeError: can't send non-None value to a just-started generator";

function closed(mem: Mem, note: string, reply = "None"): Outcome {
  return { snaps: [], mem: { ...mem, status: "GEN_CLOSED", frames: [] }, reply, note };
}

function runCountdown(mem: Mem, act: Act): Outcome {
  const fr = (n: number, line: number): GFrame[] => [{ fn: "countdown", line, locals: [["n", String(n)]] }];
  if (act.kind === "close") {
    if (mem.status === "GEN_SUSPENDED")
      return { ...closed(mem, "close() raises GeneratorExit at the paused yield. Nothing catches it, so the frame unwinds and is thrown away."), snaps: [{ line: 4, frames: fr(mem.n, 4) }] };
    return closed(mem, mem.status === "GEN_CREATED" ? "Closing a generator that never started: it just becomes closed." : "Already closed: close() does nothing.");
  }
  if (mem.status === "GEN_CLOSED") return { snaps: [], mem, reply: "", error: "StopIteration", note: "A finished generator raises StopIteration on every further next()." };
  if (mem.status === "GEN_CREATED") {
    if (act.kind === "send") return { snaps: [], mem, reply: "", error: SEND_TO_NEW, note: "The body hasn't reached a yield yet, so there is nowhere to deliver the value. Prime it with next(g) (or send(None)) first." };
    return {
      snaps: [
        { line: 2, frames: fr(mem.n, 2), printed: "starting" },
        { line: 3, frames: fr(mem.n, 3) },
        { line: 4, frames: fr(mem.n, 4) },
      ],
      mem: { ...mem, status: "GEN_SUSPENDED", frames: fr(mem.n, 4) },
      reply: String(mem.n),
      note: `Calling countdown(3) ran nothing. This first next() ran the body from the top until 'yield n', handed back ${mem.n} and froze the frame, n and all.`,
    };
  }
  const n = mem.n - 1;
  const ignored = act.kind === "send" ? ` (send(${act.v}) resumed it too: 'yield n' is a statement here, so the sent value is discarded.)` : "";
  const snaps: Snap[] = [
    { line: 5, frames: fr(n, 5) },
    { line: 3, frames: fr(n, 3) },
  ];
  if (n > 0) {
    snaps.push({ line: 4, frames: fr(n, 4) });
    return { snaps, mem: { ...mem, n, status: "GEN_SUSPENDED", frames: fr(n, 4) }, reply: String(n), note: `Resumed right after the yield: n -= 1, loop test, yield ${n}, freeze again.${ignored}` };
  }
  snaps.push({ line: 6, frames: fr(n, 6) });
  return {
    snaps,
    mem: { ...mem, n, status: "GEN_CLOSED", frames: [] },
    reply: "",
    error: "StopIteration: 'liftoff'",
    note: "The loop ended and the function returned. A generator's return value travels inside StopIteration (e.value); for loops ignore it, but yield from captures it.",
  };
}

function avgFrames(m: Mem, line: number): GFrame[] {
  const locals: [string, string][] = [];
  if (line >= 3 || m.count > 0) locals.push(["total", String(m.total)], ["count", String(m.count)]);
  if (line >= 4 || m.count > 0) locals.push(["avg", m.avg === null ? "None" : pyFloat(m.avg)]);
  if (m.x !== null) locals.push(["x", m.x]);
  return [{ fn: "averager", line, locals }];
}

function runAverager(mem: Mem, act: Act): Outcome {
  if (act.kind === "close") {
    if (mem.status === "GEN_SUSPENDED")
      return { ...closed(mem, "GeneratorExit is raised at 'x = yield avg'. The infinite loop can't catch it, so the coroutine ends cleanly."), snaps: [{ line: 5, frames: avgFrames(mem, 5) }] };
    return closed(mem, "Closed.");
  }
  if (mem.status === "GEN_CLOSED") return { snaps: [], mem, reply: "", error: "StopIteration", note: "Closed generators can't be resumed." };
  if (mem.status === "GEN_CREATED") {
    if (act.kind === "send") return { snaps: [], mem, reply: "", error: SEND_TO_NEW, note: "A coroutine must be primed: next(g) runs it to the first 'yield avg' so it can receive values." };
    const m1: Mem = { ...mem, total: 0, count: 0, avg: null };
    return {
      snaps: [
        { line: 2, frames: [{ fn: "averager", line: 2, locals: [["total", "0"], ["count", "0"]] }] },
        { line: 3, frames: avgFrames(m1, 3) },
        { line: 4, frames: avgFrames(m1, 4) },
        { line: 5, frames: avgFrames(m1, 5) },
      ],
      mem: { ...m1, status: "GEN_SUSPENDED", frames: avgFrames(m1, 5) },
      reply: "None",
      note: "Primed: the body ran to 'yield avg', yielded None (no average yet) and paused halfway through the assignment 'x = yield avg'.",
    };
  }
  if (act.kind === "next") {
    const m1: Mem = { ...mem, x: "None" };
    return {
      snaps: [
        { line: 5, frames: avgFrames(m1, 5) },
        { line: 6, frames: avgFrames(m1, 6) },
      ],
      mem: { ...m1, status: "GEN_CLOSED", frames: [] },
      reply: "",
      error: "TypeError: unsupported operand type(s) for +=: 'int' and 'NoneType'",
      note: "next(g) is send(None): the paused yield evaluates to None, so x = None and total += None blows up. The exception escapes the generator, which is now closed for good.",
    };
  }
  const v = act.v;
  const total = mem.total + v;
  const count = mem.count + 1;
  const avg = total / count;
  const mx: Mem = { ...mem, x: String(v) };
  const m6: Mem = { ...mx, total };
  const m7: Mem = { ...m6, count };
  const m8: Mem = { ...m7, avg };
  return {
    snaps: [
      { line: 5, frames: avgFrames(mx, 5) },
      { line: 6, frames: avgFrames(m6, 6) },
      { line: 7, frames: avgFrames(m7, 7) },
      { line: 8, frames: avgFrames(m8, 8) },
      { line: 4, frames: avgFrames(m8, 4) },
      { line: 5, frames: avgFrames(m8, 5) },
    ],
    mem: { ...m8, status: "GEN_SUSPENDED", frames: avgFrames(m8, 5) },
    reply: pyFloat(avg),
    note: `send(${v}) resumed the frame: the paused 'yield avg' evaluated to ${v}, the state updated, and the loop yielded the new average ${pyFloat(avg)}. The locals survive between calls: that's a coroutine.`,
  };
}

function delFrames(m: Mem, outerLine: number, innerLine: number | null): GFrame[] {
  const out: GFrame[] = [{ fn: "outer", line: outerLine, locals: m.r === null ? [] : [["r", `'${m.r}'`]] }];
  if (innerLine !== null) out.push({ fn: "inner", line: innerLine, locals: m.x === null ? [] : [["x", m.x]] });
  return out;
}

function runDelegate(mem: Mem, act: Act): Outcome {
  if (act.kind === "close") {
    if (mem.status !== "GEN_SUSPENDED") return closed(mem, "Closed.");
    if (mem.phase < 3)
      return {
        ...closed(mem, "yield from forwards close() to the sub-generator first: inner gets GeneratorExit and closes, then outer closes too."),
        snaps: [{ line: mem.phase === 1 ? 2 : 3, frames: delFrames(mem, 7, mem.phase === 1 ? 2 : 3) }],
      };
    return { ...closed(mem, "outer is closed at 'yield r'."), snaps: [{ line: 8, frames: delFrames(mem, 8, null) }] };
  }
  if (mem.status === "GEN_CLOSED") return { snaps: [], mem, reply: "", error: "StopIteration", note: "Finished." };
  if (mem.status === "GEN_CREATED") {
    if (act.kind === "send") return { snaps: [], mem, reply: "", error: SEND_TO_NEW, note: "Prime it with next(g) first." };
    return {
      snaps: [
        { line: 7, frames: delFrames(mem, 7, null) },
        { line: 2, frames: delFrames(mem, 7, 2) },
      ],
      mem: { ...mem, status: "GEN_SUSPENDED", phase: 1, frames: delFrames(mem, 7, 2) },
      reply: "'a'",
      note: "outer reached 'yield from inner()': it created inner and now acts as a transparent pipe. inner's 'a' comes straight out to you, and both frames are paused.",
    };
  }
  const sent = act.kind === "send" ? String(act.v) : "None";
  if (mem.phase === 1) {
    const m: Mem = { ...mem, x: sent };
    return {
      snaps: [
        { line: 2, frames: delFrames(m, 7, 2) },
        { line: 3, frames: delFrames(m, 7, 3) },
      ],
      mem: { ...m, phase: 2, frames: delFrames(m, 7, 3) },
      reply: `'got ${sent}'`,
      note: `Your ${act.kind === "send" ? `send(${act.v})` : "next()"} went through outer untouched and resumed inner: x = ${sent}. outer never saw the value.`,
    };
  }
  if (mem.phase === 2) {
    const m: Mem = { ...mem, r: "inner done" };
    return {
      snaps: [
        { line: 3, frames: delFrames(mem, 7, 3) },
        { line: 4, frames: delFrames(mem, 7, 4) },
        { line: 7, frames: delFrames(m, 7, null) },
        { line: 8, frames: delFrames(m, 8, null) },
      ],
      mem: { ...m, phase: 3, frames: delFrames(m, 8, null) },
      reply: "'inner done'",
      note: "inner returned, i.e. raised StopIteration('inner done'). yield from caught it and made the return value the result of the expression: r = 'inner done'. Then outer yields r.",
    };
  }
  return {
    snaps: [{ line: 8, frames: delFrames(mem, 8, null) }],
    mem: { ...mem, status: "GEN_CLOSED", phase: 4, frames: [] },
    reply: "",
    error: "StopIteration",
    note: "outer ran off its end: StopIteration (value None). Both frames are gone.",
  };
}

const RUNNERS: Record<Prog, (m: Mem, a: Act) => Outcome> = { countdown: runCountdown, averager: runAverager, delegate: runDelegate };

type Log = { cmd: string; reply: string; error?: string };
type Play = { outcome: Outcome; k: number; cmd: string };

export function GeneratorDriver() {
  const [prog, setProg] = useState<Prog>("countdown");
  const [mem, setMem] = useState<Mem>(MEM0);
  const [log, setLog] = useState<Log[]>([]);
  const [printed, setPrinted] = useState<string[]>([]);
  const [play, setPlay] = useState<Play | null>(null);
  const [sendV, setSendV] = useState(10);
  const [note, setNote] = useState("The generator object exists, but none of its body has run. Press next(g).");

  useInterval(play !== null, 430, () => {
    if (!play) return;
    if (play.k < play.outcome.snaps.length - 1) {
      const nk = play.k + 1;
      const p = play.outcome.snaps[nk].printed;
      if (p) setPrinted([...printed, p]);
      setPlay({ ...play, k: nk });
      return;
    }
    finish(play);
  });

  function finish(p: Play) {
    setMem(p.outcome.mem);
    setLog([...log, { cmd: p.cmd, reply: p.outcome.reply, error: p.outcome.error }].slice(-7));
    setNote(p.outcome.note);
    setPlay(null);
  }

  function act(a: Act) {
    if (play) return;
    const outcome = RUNNERS[prog](mem, a);
    const cmd = a.kind === "next" ? "next(g)" : a.kind === "send" ? `g.send(${a.v})` : "g.close()";
    if (outcome.snaps.length === 0) {
      finish({ outcome, k: 0, cmd });
      return;
    }
    const p0 = outcome.snaps[0].printed;
    if (p0) setPrinted([...printed, p0]);
    setPlay({ outcome, k: 0, cmd });
  }

  function restart(p: Prog = prog) {
    setProg(p);
    setMem(MEM0);
    setLog([]);
    setPrinted([]);
    setPlay(null);
    setNote("A new generator object. Calling a generator function runs none of its body.");
  }

  const snap = play ? play.outcome.snaps[play.k] : null;
  const frames = snap ? snap.frames : mem.frames;
  const status = play ? "GEN_RUNNING" : mem.status;
  const pausedLines = play ? frames.filter((fr) => fr.line !== snap?.line).map((fr) => fr.line) : mem.frames.map((fr) => fr.line);
  const badge =
    status === "GEN_RUNNING"
      ? "bg-indigo-600 text-white"
      : status === "GEN_SUSPENDED"
        ? "bg-amber-100 text-amber-800 ring-1 ring-amber-300"
        : status === "GEN_CLOSED"
          ? "bg-zinc-200 text-zinc-600"
          : "bg-sky-100 text-sky-800 ring-1 ring-sky-300";

  return (
    <Figure
      title="Drive a generator by hand"
      caption={
        <>
          You are the caller. <code>next(g)</code> resumes the frame until the next <code>yield</code>; <code>g.send(v)</code> does the same but makes
          the paused <code>yield</code> expression evaluate to <code>v</code>; <code>g.close()</code> raises <code>GeneratorExit</code> inside it. Watch
          the frame&apos;s locals survive between calls, and try the illegal moves too.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Generator"
            value={prog}
            onChange={(p) => restart(p)}
            options={[
              { value: "countdown", label: "countdown (next)" },
              { value: "averager", label: "averager (send)" },
              { value: "delegate", label: "outer / inner (yield from)" },
            ]}
          />
          <div className="flex flex-wrap items-end gap-2">
            <Button variant="primary" onClick={() => act({ kind: "next" })} disabled={play !== null}>
              next(g)
            </Button>
            <Button onClick={() => act({ kind: "send", v: sendV })} disabled={play !== null}>
              <span className="font-mono">g.send({sendV})</span>
            </Button>
            <Segmented
              size="sm"
              value={sendV}
              onChange={setSendV}
              options={[
                { value: 5, label: "5" },
                { value: 10, label: "10" },
                { value: 20, label: "20" },
                { value: 30, label: "30" },
              ]}
            />
            <Button onClick={() => act({ kind: "close" })} disabled={play !== null}>
              g.close()
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => restart()}>
              New generator
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={PROG_CODE[prog]} active={snap ? snap.line : null} paused={pausedLines} title={PROG_CALL[prog]} />
          <OutputPane label="printed by the generator" lines={printed} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">state</span>
            <span className={`rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold transition-colors ${badge}`}>{status}</span>
          </div>
          <div className="space-y-2">
            {frames.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 px-3 py-4 text-center text-xs text-zinc-400">
                {mem.status === "GEN_CREATED" ? "No frame running yet: the body starts at the first next()." : "Frame discarded: the generator is finished."}
              </div>
            ) : (
              frames.map((fr, i) => (
                <div key={fr.fn} className={`rounded-xl border bg-white px-3 py-2 shadow-xs ${fr.line === snap?.line ? "border-indigo-300 ring-2 ring-indigo-100" : "border-amber-300"}`} style={{ marginLeft: i * 16 }}>
                  <div className="flex items-center justify-between gap-2 font-mono text-[12px]">
                    <span className="font-semibold text-violet-700">frame: {fr.fn}()</span>
                    <span className="text-zinc-400">{fr.line === snap?.line ? `running line ${fr.line}` : `paused at line ${fr.line}`}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {fr.locals.length === 0 && <span className="text-[11px] text-zinc-400">no locals yet</span>}
                    {fr.locals.map(([k, v]) => (
                      <span key={k} className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[12px] text-zinc-800">
                        {k} = <span className="font-semibold">{v}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="rounded-xl bg-zinc-900 px-3.5 py-2.5 font-mono text-[12.5px] leading-6">
            <div className="mb-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-zinc-500">your session</div>
            <div className="text-zinc-400">&gt;&gt;&gt; {PROG_CALL[prog]}</div>
            {log.map((l, i) => (
              <div key={i}>
                <div className="text-zinc-300">&gt;&gt;&gt; {l.cmd}</div>
                {l.error ? <div className="text-rose-300">{l.error}</div> : l.reply && <div className="text-emerald-300">{l.reply}</div>}
              </div>
            ))}
            {play && <div className="text-zinc-300">&gt;&gt;&gt; {play.cmd} …</div>}
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Narration>{play ? `Running line ${snap?.line} …` : note}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Memory at scale.
// ------------------------------------------------------------------

function listCapacity(n: number): number {
  let c = 0;
  while (c < n) {
    const s = c + 1;
    c = (s + (s >> 3) + 6) & ~3;
  }
  return c;
}

/** sys.getsizeof of [x*x for x in range(n)] plus its int objects (ints > 256 aren't cached). Matches CPython 3.10 exactly. */
function listBytes(n: number) {
  const pointers = 56 + 8 * listCapacity(n);
  const ints = n <= 17 ? 0 : 28 * (Math.min(n, 32768) - 17) + 32 * Math.max(0, n - 32768);
  return { pointers, ints, total: pointers + ints };
}

const GEN_BYTES = 104; // sys.getsizeof((x*x for x in range(n))) on CPython 3.10; a few hundred with its frame

function human(b: number): string {
  const u = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = b;
  while (v >= 1000 && i < u.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${u[i]}`;
}

const LOG_MAX = 10; // bar scale: 1 B .. 10 GB

export function MemoryAtScale() {
  const [logN, setLogN] = useState(6);
  const n = 10 ** logN;
  const L = listBytes(n);
  const w = (b: number) => `${Math.max(1.5, (Math.log10(b) / LOG_MAX) * 100)}%`;

  return (
    <Figure
      title="Same computation, very different footprint"
      caption={
        <>
          <code>[x*x for x in range(n)]</code> stores n pointers <em>and</em> n int objects (28–32 bytes each; only −5…256 are cached).{" "}
          <code>(x*x for x in range(n))</code> stores one paused frame. Numbers are exact <code>sys.getsizeof</code> totals from CPython 3.10. The bar
          scale is logarithmic: each tick is 1000× the previous one.
        </>
      }
      controls={
        <ControlGrid cols={2}>
          <Slider label="n" value={logN} min={2} max={8} step={1} onChange={setLogN} format={(v) => (10 ** v).toLocaleString("en-US")} />
          <Readouts cols={2}>
            <Readout label="list total" value={human(L.total)} color={C.orange} sub={`${human(L.pointers)} of pointers`} />
            <Readout label="generator" value={`${GEN_BYTES} B`} color={C.blue} sub="independent of n" />
          </Readouts>
        </ControlGrid>
      }
    >
      <div className="space-y-4 py-2">
        {[
          { label: "list comprehension", bytes: L.total, color: C.orange, text: human(L.total) },
          { label: "generator expression", bytes: GEN_BYTES, color: C.blue, text: `${GEN_BYTES} B` },
        ].map((r) => (
          <div key={r.label}>
            <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
              <span className="font-medium text-zinc-700">{r.label}</span>
              <span className="font-mono font-semibold tabular-nums text-zinc-900">{r.text}</span>
            </div>
            <div className="relative h-7 rounded-md bg-zinc-100">
              <div className="h-full rounded-md transition-[width] duration-500" style={{ width: w(r.bytes), background: r.color }} />
            </div>
          </div>
        ))}
        <div className="relative h-4 font-mono text-[10px] text-zinc-400">
          {[
            [0, "1 B"],
            [3, "1 KB"],
            [6, "1 MB"],
            [9, "1 GB"],
          ].map(([e, t]) => (
            <span key={t} className="absolute -translate-x-1/2" style={{ left: `${((e as number) / LOG_MAX) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>
        <Narration>
          {logN >= 8
            ? `At n = 100 million the list needs about ${human(L.total)}: a MemoryError or heavy swapping on a typical laptop. The generator still needs ${GEN_BYTES} bytes, and sum() over it never holds more than one value.`
            : logN >= 6
              ? `${human(L.total)} for the list (${human(L.ints)} of it is the int objects themselves) versus ${GEN_BYTES} bytes. If you only iterate once, the list is pure overhead.`
              : `Small n: the list costs ${human(L.total)}, which is nothing. Lists win when you need len(), indexing or several passes; generators win when data is big or streaming.`}
        </Narration>
      </div>
    </Figure>
  );
}
