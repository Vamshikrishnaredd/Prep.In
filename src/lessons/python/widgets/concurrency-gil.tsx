"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { Dot, Legend, Plot, Polyline } from "@/components/viz/plot";
import { C, SERIES, mix } from "@/components/viz/colors";
import { fmt } from "@/lib/format";

const tint = (c: string, t: number) => mix("#ffffff", c, t);

// ------------------------------------------------------------------
// Scheduler simulation shared by the timeline and the scaling curves
// ------------------------------------------------------------------

type Mode = "threads" | "processes" | "asyncio" | "free";
type Kind = "run" | "wait" | "io" | "spawn" | "ipc";
type Seg = { t0: number; t1: number; kind: Kind; job: number };
type TopSeg = { t0: number; t1: number; owner: number; job: number };
type Sim = { lanes: Seg[][]; top: TopSeg[]; makespan: number; cpuBusy: number; done: number[] };
type Phase = { kind: "cpu" | "io"; ms: number };

const DT = 0.5; // ms per tick
const SWITCH_MS = 5; // sys.getswitchinterval() = 0.005 s
const CORES = 4;
const SPAWN_MS = 25; // illustrative process start-up cost
const IPC_MS = 1; // pickling arguments/results per job
const FREE_PENALTY = 1.1; // illustrative single-thread slowdown of the free-threaded build

function phasesFor(cpu: number, io: number): Phase[] {
  if (io <= 0) return [{ kind: "cpu", ms: cpu }];
  if (cpu <= 0) return [{ kind: "io", ms: io }];
  return [
    { kind: "cpu", ms: cpu / 2 },
    { kind: "io", ms: io },
    { kind: "cpu", ms: cpu / 2 },
  ];
}

function simulate(mode: Mode, workers: number, jobs: number, phases: Phase[], record = true): Sim {
  const slots = mode === "threads" || mode === "asyncio" ? 1 : CORES;
  const quantum = mode === "asyncio" ? Infinity : SWITCH_MS;
  const ws = Array.from({ length: workers }, () => ({ job: -1, phase: 0, rem: 0, ipc: 0, spawn: mode === "processes" ? SPAWN_MS : 0, waitSince: 0, sliceStart: 0 }));
  const lanes: Seg[][] = Array.from({ length: workers }, () => []);
  const top: TopSeg[] = [];
  const done: number[] = [];
  let running: number[] = [];
  let next = 0;
  let t = 0;
  let cpuBusy = 0;

  const push = (arr: Seg[], kind: Kind, job: number) => {
    const last = arr[arr.length - 1];
    if (last && last.kind === kind && last.job === job && Math.abs(last.t1 - t) < 1e-9) last.t1 = t + DT;
    else arr.push({ t0: t, t1: t + DT, kind, job });
  };

  while (t < 5000) {
    // 1. Hand out jobs.
    for (const w of ws) {
      if (w.job < 0 && w.spawn <= 0 && next < jobs) {
        w.job = next++;
        w.phase = 0;
        w.rem = phases[0].ms;
        w.ipc = mode === "processes" ? IPC_MS : 0;
      }
    }
    if (next >= jobs && ws.every((w) => w.job < 0 && w.spawn <= 0)) break;

    // 2. Who wants a CPU?
    const wants = (i: number) => {
      const w = ws[i];
      return w.spawn <= 0 && w.job >= 0 && (w.ipc > 0 || phases[w.phase].kind === "cpu");
    };
    ws.forEach((w, i) => {
      if (wants(i) && !running.includes(i) && w.waitSince < 0) w.waitSince = t;
    });
    const waiting = ws.map((_, i) => i).filter((i) => wants(i) && !running.includes(i));
    // Drop runners that are done with the CPU, or whose quantum expired while someone waits.
    const before = running;
    running = running.filter((i) => wants(i) && !(t - ws[i].sliceStart >= quantum - 1e-9 && waiting.length > 0));
    for (const i of before) {
      // A preempted runner goes to the back of the queue; one that stopped wanting the CPU re-queues when it wants it again.
      if (!running.includes(i)) ws[i].waitSince = wants(i) ? t + 1e-6 : -1;
    }
    const queue = ws
      .map((w, i) => ({ i, since: w.waitSince }))
      .filter((x) => wants(x.i) && !running.includes(x.i))
      .sort((a, b) => a.since - b.since || a.i - b.i);
    for (const q of queue) {
      if (running.length >= slots) break;
      running.push(q.i);
      ws[q.i].sliceStart = t;
      ws[q.i].waitSince = -1;
    }
    for (const q of queue) if (!running.includes(q.i) && ws[q.i].waitSince < 0) ws[q.i].waitSince = t;

    // 3. Progress one tick.
    ws.forEach((w, i) => {
      if (w.spawn > 0) {
        if (record) push(lanes[i], "spawn", -1);
        w.spawn -= DT;
        return;
      }
      if (w.job < 0) return;
      const isRunning = running.includes(i);
      if (w.ipc > 0) {
        if (isRunning) {
          if (record) push(lanes[i], "ipc", w.job);
          w.ipc -= DT;
          cpuBusy += DT;
        } else if (record) push(lanes[i], "wait", w.job);
        return;
      }
      const ph = phases[w.phase];
      if (ph.kind === "io") {
        if (record) push(lanes[i], "io", w.job);
        w.rem -= DT;
      } else if (isRunning) {
        if (record) push(lanes[i], "run", w.job);
        w.rem -= DT / (mode === "free" ? FREE_PENALTY : 1);
        cpuBusy += DT;
      } else if (record) push(lanes[i], "wait", w.job);
    });
    if (record && slots === 1 && running.length) {
      const owner = running[0];
      const last = top[top.length - 1];
      if (last && last.owner === owner && last.job === ws[owner].job && Math.abs(last.t1 - t) < 1e-9) last.t1 = t + DT;
      else top.push({ t0: t, t1: t + DT, owner, job: ws[owner].job });
    }

    // 4. Phase / job completion.
    t += DT;
    ws.forEach((w) => {
      if (w.job >= 0 && w.ipc <= 0 && w.rem <= 1e-9) {
        w.phase += 1;
        if (w.phase >= phases.length) {
          done.push(t);
          w.job = -1;
          w.waitSince = -1;
        } else w.rem = phases[w.phase].ms;
      }
    });
  }
  return { lanes, top, makespan: t, cpuBusy, done };
}

const MODE_LABEL: Record<Mode, string> = { threads: "threading", processes: "multiprocessing", asyncio: "asyncio", free: "threads, free-threaded 3.13t+" };
const WAIT_LABEL: Record<Mode, string> = {
  threads: "runnable, waiting for the GIL",
  processes: "runnable, waiting for a free core",
  asyncio: "ready, waiting for the event loop",
  free: "runnable, waiting for a free core",
};
const KIND_STYLE: Record<Kind, { fill: string; stroke?: string; dash?: string; text: string }> = {
  run: { fill: C.blue, text: "#ffffff" },
  ipc: { fill: C.violet, text: "#ffffff" },
  spawn: { fill: C.yellow, text: C.ink },
  io: { fill: tint(C.aqua, 0.35), stroke: C.aqua, text: C.ink },
  wait: { fill: tint(C.red, 0.1), stroke: C.red, dash: "3 2", text: C.red },
};

// ------------------------------------------------------------------
// 1. Gantt timeline
// ------------------------------------------------------------------

type Workload = "cpu" | "io";
const JOBS = 8;
const WORKLOAD: Record<Workload, { cpu: number; io: number; axis: number; text: string }> = {
  cpu: { cpu: 40, io: 0, axis: 370, text: "8 jobs × 40 ms of pure Python computation" },
  io: { cpu: 6, io: 40, axis: 420, text: "8 jobs × (3 ms CPU, 40 ms waiting on the network, 3 ms CPU)" },
};

export function GilTimeline() {
  const [mode, setMode] = useState<Mode>("threads");
  const [load, setLoad] = useState<Workload>("cpu");
  const [workers, setWorkers] = useState(4);
  const [tp, setTp] = useState<number | null>(null);
  const clipId = `gil-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const wl = WORKLOAD[load];
  const sim = useMemo(() => simulate(mode, workers, JOBS, phasesFor(WORKLOAD[load].cpu, WORKLOAD[load].io)), [mode, workers, load]);
  const base = useMemo(() => simulate(mode, 1, JOBS, phasesFor(WORKLOAD[load].cpu, WORKLOAD[load].io), false), [mode, load]);
  const playing = tp !== null && tp < sim.makespan;

  useAnimationFrame(playing, (dt) => {
    if (tp === null) return;
    const nt = tp + (dt * sim.makespan) / 3.2;
    setTp(nt >= sim.makespan ? null : nt);
  });

  const hasTop = mode === "threads" || mode === "asyncio";
  const L = 104;
  const R = 632;
  const x = (ms: number) => L + (ms / wl.axis) * (R - L);
  const laneH = workers > 5 ? 18 : 22;
  const gap = 6;
  const y0 = hasTop ? 40 : 14;
  const H = y0 + workers * (laneH + gap) + 26;
  const shown = tp ?? sim.makespan;
  const ticks = Array.from({ length: Math.floor(wl.axis / 50) + 1 }, (_, k) => k * 50);
  const util = sim.cpuBusy / (sim.makespan * CORES);
  const speedup = base.makespan / sim.makespan;

  const verdict: Record<Mode, Record<Workload, string>> = {
    threads: {
      cpu: `Only one thread holds the GIL at a time, so the blue bars never overlap: ${workers} threads finish in ${fmt(sim.makespan, 0)} ms, no faster than one thread (${fmt(base.makespan, 0)} ms). They take turns every 5 ms (the switch interval).`,
      io: `Threads release the GIL while they wait on I/O, so the waits (teal) overlap. ${workers} threads finish in ${fmt(sim.makespan, 0)} ms vs ${fmt(base.makespan, 0)} ms with one: a ${fmt(speedup, 1)}× speedup despite the GIL.`,
    },
    processes: {
      cpu: `Each process has its own interpreter and its own GIL, so up to ${CORES} cores compute in parallel (${fmt(speedup, 1)}× faster than one process). The price: start-up (yellow) and pickling data in and out (violet).${workers > CORES ? ` With ${workers} processes on ${CORES} cores, the extra ones just queue for a core.` : ""}`,
      io: `Processes also overlap I/O, but you paid ${SPAWN_MS} ms of start-up per process and IPC per job for parallelism you didn't need. Threads or asyncio do this job with less overhead.`,
    },
    asyncio: {
      cpu: "One thread, one event loop: a coroutine runs until it awaits, and pure computation never awaits. CPU-bound work gains nothing, and a long computation also freezes every other task.",
      io: `While a coroutine awaits I/O, the loop runs the next ready one. ${workers} concurrent tasks finish in ${fmt(sim.makespan, 0)} ms (${fmt(speedup, 1)}× faster), on a single thread with no locks and tiny per-task overhead.`,
    },
    free: {
      cpu: `Free-threaded CPython (PEP 703) has no GIL, so threads compute in parallel on up to ${CORES} cores: ${fmt(speedup, 1)}× faster. Each thread runs a bit slower (modeled here as ${Math.round((FREE_PENALTY - 1) * 100)}%) because of the extra synchronization.`,
      io: `I/O-bound work already overlapped under the GIL, so removing it changes little here: ${fmt(sim.makespan, 0)} ms.`,
    },
  };

  return (
    <Figure
      title="Timeline: who is actually running?"
      caption={
        <>
          Each row is a worker; time runs left to right. Blue = executing Python, teal = waiting on I/O, red dashed = ready to run but blocked (by
          the GIL, the event loop or a busy core). The top strip shows who holds the GIL (or the event loop). Press Replay to watch the schedule
          unfold. Timings come from a small simulation with illustrative costs.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Concurrency model"
              value={mode}
              onChange={(v) => {
                setMode(v);
                setTp(null);
              }}
              size="sm"
              options={[
                { value: "threads", label: "threading" },
                { value: "processes", label: "multiprocessing" },
                { value: "asyncio", label: "asyncio" },
                { value: "free", label: "free-threaded" },
              ]}
            />
            <Segmented
              label="Workload"
              value={load}
              onChange={(v) => {
                setLoad(v);
                setTp(null);
              }}
              size="sm"
              options={[
                { value: "cpu", label: "CPU-bound" },
                { value: "io", label: "I/O-bound" },
              ]}
            />
          </ControlGrid>
          <ControlGrid cols={2}>
            <Slider
              label={mode === "asyncio" ? "Concurrent tasks" : mode === "processes" ? "Worker processes" : "Worker threads"}
              value={workers}
              min={1}
              max={8}
              step={1}
              onChange={(v) => {
                setWorkers(v);
                setTp(null);
              }}
              hint={`${wl.text}, on a ${CORES}-core machine`}
            />
            <div className="flex items-end justify-end">
              <Button variant="primary" onClick={() => setTp(0)}>
                {playing ? "Playing…" : "Replay"}
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Total time" value={`${fmt(sim.makespan, 0)} ms`} />
            <Readout label="Throughput" value={`${fmt((JOBS / sim.makespan) * 1000, 0)} jobs/s`} />
            <Readout label="Speedup vs 1 worker" value={`${fmt(speedup, 2)}×`} />
            <Readout label={`CPU use of ${CORES} cores`} value={`${Math.round(util * 100)}%`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{verdict[mode][load]}</Narration>
      <svg viewBox={`0 0 640 ${H}`} className="mt-3 block h-auto w-full" role="img" aria-label={`Gantt chart of ${workers} workers using ${MODE_LABEL[mode]}`}>
        <defs>
          <clipPath id={clipId}>
            <rect x={0} y={0} width={x(shown)} height={H} />
          </clipPath>
        </defs>
        {ticks.map((ms) => (
          <g key={ms}>
            <line x1={x(ms)} x2={x(ms)} y1={y0 - (hasTop ? 30 : 6)} y2={H - 22} stroke={C.grid} />
            <text x={x(ms)} y={H - 8} fontSize={10} textAnchor="middle" fill={C.muted}>
              {ms} ms
            </text>
          </g>
        ))}
        {hasTop && (
          <text x={L - 8} y={y0 - 16} fontSize={10.5} textAnchor="end" fill={C.text} fontWeight={600}>
            {mode === "threads" ? "GIL held by" : "event loop runs"}
          </text>
        )}
        {Array.from({ length: workers }, (_, i) => (
          <g key={i}>
            <circle cx={12} cy={y0 + i * (laneH + gap) + laneH / 2} r={4} fill={SERIES[i % SERIES.length]} />
            <text x={20} y={y0 + i * (laneH + gap) + laneH / 2 + 3.5} fontSize={10.5} fill={C.text}>
              {mode === "processes" ? `process ${i + 1}` : mode === "asyncio" ? `task slot ${i + 1}` : `thread ${i + 1}`}
            </text>
          </g>
        ))}
        <g clipPath={`url(#${clipId})`}>
          {hasTop &&
            sim.top.map((s, k) => (
              <rect key={`t${k}`} x={x(s.t0)} y={y0 - 26} width={Math.max(0.6, x(s.t1) - x(s.t0))} height={14} fill={SERIES[s.owner % SERIES.length]} />
            ))}
          {sim.lanes.map((segs, i) =>
            segs.map((s, k) => {
              const st = KIND_STYLE[s.kind];
              const w = Math.max(0.6, x(s.t1) - x(s.t0));
              const yy = y0 + i * (laneH + gap);
              return (
                <g key={`${i}-${k}`}>
                  <rect x={x(s.t0)} y={yy} width={w} height={laneH} rx={2} fill={st.fill} stroke={st.stroke} strokeDasharray={st.dash} strokeWidth={st.stroke ? 1 : 0} />
                  {w > 18 && s.job >= 0 && (
                    <text x={x(s.t0) + w / 2} y={yy + laneH / 2 + 3.5} fontSize={9.5} textAnchor="middle" fill={st.text} fontWeight={600}>
                      j{s.job + 1}
                    </text>
                  )}
                </g>
              );
            }),
          )}
        </g>
        {tp !== null && <line x1={x(tp)} x2={x(tp)} y1={y0 - (hasTop ? 30 : 6)} y2={H - 22} stroke={C.ink} strokeWidth={1.5} />}
        {tp === null && (
          <g>
            <line x1={x(sim.makespan)} x2={x(sim.makespan)} y1={y0 - (hasTop ? 30 : 6)} y2={H - 22} stroke={C.ink} strokeWidth={1.5} strokeDasharray="4 3" />
            <text x={x(sim.makespan) + 4} y={y0 - (hasTop ? 32 : 8) + 10} fontSize={10} fill={C.ink} fontWeight={600}>
              done
            </text>
          </g>
        )}
      </svg>
      <Legend
        className="mt-2"
        items={[
          { label: "running Python", color: C.blue, shape: "box" },
          { label: "waiting on I/O (GIL released)", color: tint(C.aqua, 0.6), shape: "box" },
          { label: WAIT_LABEL[mode], color: tint(C.red, 0.45), shape: "box" },
          ...(mode === "processes"
            ? [
                { label: "process start-up", color: C.yellow, shape: "box" as const },
                { label: "pickling data (IPC)", color: C.violet, shape: "box" as const },
              ]
            : []),
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Scaling curves: throughput vs workers
// ------------------------------------------------------------------

const CURVE_MODES: { mode: Mode; color: string; dash?: string; label: string }[] = [
  { mode: "threads", color: C.blue, label: "threading (GIL)" },
  { mode: "processes", color: C.orange, dash: "7 4", label: "multiprocessing" },
  { mode: "asyncio", color: C.aqua, dash: "2 3", label: "asyncio" },
  { mode: "free", color: C.yellow, dash: "10 3 2 3", label: "free-threaded threads" },
];

export function ScalingCurves() {
  const [ioPct, setIoPct] = useState(0);
  const [focus, setFocus] = useState(4);
  const JOB = 40;
  const curves = useMemo(() => {
    const ph = phasesFor(JOB * (1 - ioPct / 100), JOB * (ioPct / 100));
    return CURVE_MODES.map((cm) => ({
      ...cm,
      pts: Array.from({ length: 8 }, (_, k) => {
        const s = simulate(cm.mode, k + 1, 16, ph, false);
        return [k + 1, (16 / s.makespan) * 1000] as [number, number];
      }),
    }));
  }, [ioPct]);
  const ymax = Math.max(...curves.flatMap((c) => c.pts.map((p) => p[1]))) * 1.12;
  const at = curves.map((c) => ({ label: c.label, color: c.color, v: c.pts[focus - 1][1] }));
  const best = at.reduce((a, b) => (b.v > a.v ? b : a));

  return (
    <Figure
      title="Which model scales? Drag the I/O share"
      caption={
        <>
          16 jobs of 40 ms each on a {CORES}-core machine. At 0% the work is pure computation; slide right and more of each job is spent waiting on
          the network. Watch the threading curve go from flat (GIL-bound) to nearly linear, and multiprocessing&apos;s start-up cost start to show.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Share of each job spent waiting on I/O" value={ioPct} min={0} max={95} step={5} onChange={setIoPct} format={(v) => `${v}%`} />
            <Slider label="Read off at workers =" value={focus} min={1} max={8} step={1} onChange={setFocus} />
          </ControlGrid>
          <Readouts cols={4}>
            {at.map((a) => (
              <Readout key={a.label} label={a.label} value={`${fmt(a.v, 0)}/s`} color={a.color} sub={a.label === best.label ? "best here" : undefined} />
            ))}
          </Readouts>
        </div>
      }
    >
      <Plot x={[1, 8]} y={[0, ymax]} height={300} xTicks={[1, 2, 3, 4, 5, 6, 7, 8]} xLabel="workers" yLabel="throughput (jobs / s)" ariaLabel="Throughput versus worker count for four concurrency models">
        {(s) => (
          <>
            <line x1={s.x(focus)} x2={s.x(focus)} y1={s.top} y2={s.bottom} stroke={C.faint} strokeDasharray="3 3" />
            {curves.map((c) => (
              <Polyline key={c.mode} s={s} points={c.pts} color={c.color} width={2.5} dash={c.dash} />
            ))}
            {curves.map((c) => c.pts.map((p) => <Dot key={`${c.mode}${p[0]}`} s={s} x={p[0]} y={p[1]} r={p[0] === focus ? 5 : 3} color={c.color} />))}
          </>
        )}
      </Plot>
      <Legend className="mt-2" items={CURVE_MODES.map((c) => ({ label: c.label, color: c.color, dash: !!c.dash }))} />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Race condition step-through
// ------------------------------------------------------------------

type Op = "ACQUIRE" | "LOAD" | "ADD" | "STORE" | "RELEASE";
const OPS_PLAIN: Op[] = ["LOAD", "ADD", "STORE"];
const OPS_LOCK: Op[] = ["ACQUIRE", "LOAD", "ADD", "STORE", "RELEASE"];
const OP_TEXT: Record<Op, string> = {
  ACQUIRE: "lock.acquire()",
  LOAD: "LOAD_GLOBAL counter",
  ADD: "BINARY_OP +=  (adds 1)",
  STORE: "STORE_GLOBAL counter",
  RELEASE: "lock.release()",
};

type RaceState = { pc: [number, number]; reg: [number | null, number | null]; counter: number; holder: number | null; log: { th: number; op: Op; note: string }[] };
const RACE0: RaceState = { pc: [0, 0], reg: [null, null], counter: 0, holder: null, log: [] };

function stepThread(s: RaceState, th: 0 | 1, ops: Op[]): RaceState {
  const op = ops[s.pc[th]];
  if (op === undefined) return s;
  if (op === "ACQUIRE" && s.holder !== null && s.holder !== th) return s; // blocked
  const pc: [number, number] = [s.pc[0], s.pc[1]];
  const reg: [number | null, number | null] = [s.reg[0], s.reg[1]];
  pc[th] += 1;
  let counter = s.counter;
  let holder = s.holder;
  let note = "";
  if (op === "ACQUIRE") {
    holder = th;
    note = "takes the lock";
  } else if (op === "RELEASE") {
    holder = null;
    note = "releases the lock";
  } else if (op === "LOAD") {
    reg[th] = counter;
    note = `reads counter = ${counter}`;
  } else if (op === "ADD") {
    reg[th] = (reg[th] ?? 0) + 1;
    note = `computes ${reg[th]} in its own stack`;
  } else {
    note = counter !== (reg[th] ?? 0) - 1 ? `writes ${reg[th]} over ${counter}` : `writes ${reg[th]}`;
    counter = reg[th] ?? 0;
  }
  return { pc, reg, counter, holder, log: [...s.log, { th, op, note }] };
}

const LOST_UPDATE: (0 | 1)[] = [0, 1, 0, 0, 1, 1];
const SERIAL_PLAIN: (0 | 1)[] = [0, 0, 0, 1, 1, 1];
const SERIAL_LOCK: (0 | 1)[] = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1];
// Tries to interleave like the lost update; T2's ACQUIRE is refused while T1 holds the lock (stepThread ignores blocked steps).
const ADVERSARIAL_LOCK: (0 | 1)[] = [0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1];

function stress(withLock: boolean, p: number, n: number, rand: () => number) {
  // Two threads each do n increments (LOAD, ADD, STORE). After every bytecode the scheduler may switch threads with probability p.
  let counter = 0;
  const left = [n, n];
  const stage = [0, 0];
  const reg = [0, 0];
  let holder = -1;
  let cur = 0;
  let guard = 0;
  while ((left[0] > 0 || left[1] > 0) && guard++ < 20 * n) {
    if (left[cur] === 0 || rand() < p) {
      const other = 1 - cur;
      if (left[other] > 0) cur = other;
    }
    const th = cur;
    if (withLock && stage[th] === 0 && holder !== -1 && holder !== th) {
      cur = 1 - th; // blocked: the other thread runs
      continue;
    }
    if (stage[th] === 0) {
      if (withLock) holder = th;
      reg[th] = counter;
      stage[th] = 1;
    } else if (stage[th] === 1) {
      reg[th] += 1;
      stage[th] = 2;
    } else {
      counter = reg[th];
      stage[th] = 0;
      left[th] -= 1;
      if (withLock) holder = -1;
    }
  }
  return counter;
}

export function RaceCondition() {
  const [withLock, setWithLock] = useState(false);
  const [s, setS] = useState<RaceState>(RACE0);
  const [p, setP] = useState(0.01);
  const [runs, setRuns] = useState<{ lock: boolean; result: number; p: number }[]>([]);
  const ops = withLock ? OPS_LOCK : OPS_PLAIN;
  const doneT = [s.pc[0] >= ops.length, s.pc[1] >= ops.length];
  const blocked = (th: 0 | 1) => ops[s.pc[th]] === "ACQUIRE" && s.holder !== null && s.holder !== th;
  const finished = doneT[0] && doneT[1];
  const lastWrite = [...s.log].reverse().find((l) => l.op === "STORE");

  function play(seq: (0 | 1)[]) {
    let st = RACE0;
    for (const th of seq) st = stepThread(st, th, ops);
    setS(st);
  }
  function randomSchedule() {
    let st = RACE0;
    let guard = 0;
    while ((st.pc[0] < ops.length || st.pc[1] < ops.length) && guard++ < 500) {
      const th: 0 | 1 = st.pc[0] >= ops.length ? 1 : st.pc[1] >= ops.length ? 0 : Math.random() < 0.5 ? 0 : 1;
      st = stepThread(st, th, ops);
    }
    setS(st);
  }

  const story = finished ? (
    s.counter === 2 ? (
      <>
        <strong>counter = 2.</strong> Correct this time.{" "}
        {withLock ? "With the lock, the read-modify-write can never interleave, whatever the schedule." : "But only because this schedule didn't interleave the read-modify-write. Try the lost-update schedule."}
      </>
    ) : (
      <>
        <strong>counter = 1: a lost update.</strong> Both threads read 0 before either wrote, so both computed 1 and the second STORE overwrote the
        first. Two increments ran; one vanished. The GIL didn&apos;t help: it protects each bytecode, not the three-bytecode sequence.
      </>
    )
  ) : s.log.length === 0 ? (
    <>
      You are the scheduler. Click a thread&apos;s button to execute its next bytecode. <code>counter += 1</code> is three steps: read, add, write.
      Can you make an increment disappear?
    </>
  ) : (
    <>
      Thread {s.log[s.log.length - 1].th + 1} {s.log[s.log.length - 1].note}.
      {blocked(0) || blocked(1) ? ` Thread ${blocked(0) ? 1 : 2} is blocked on the lock until thread ${s.holder !== null ? s.holder + 1 : ""} releases it.` : ""}
    </>
  );

  const thColor = [C.blue, C.orange];

  return (
    <Figure
      title="Race condition: counter += 1 is not atomic"
      caption={
        <>
          Each thread runs <code>counter += 1</code> once, so the answer should be 2. The bytecode is simplified from CPython 3.12&apos;s{" "}
          <code>dis</code> output. Step the threads in any order, try the presets, then turn on the lock and try to break it again.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle
              label="protect with threading.Lock"
              checked={withLock}
              onChange={(v) => {
                setWithLock(v);
                setS(RACE0);
              }}
            />
            <div className="flex-1" />
            <Button size="sm" onClick={() => play(withLock ? SERIAL_LOCK : SERIAL_PLAIN)}>
              Serial schedule
            </Button>
            <Button size="sm" onClick={() => play(withLock ? ADVERSARIAL_LOCK : LOST_UPDATE)}>
              {withLock ? "Adversarial schedule" : "Lost-update schedule"}
            </Button>
            <Button size="sm" onClick={randomSchedule}>
              Random schedule
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setS(RACE0)} disabled={s.log.length === 0}>
              Reset
            </Button>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="text-[13px] font-semibold text-zinc-900">Stress test: 2 threads × 100,000 increments</div>
            <div className="mt-2 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <Slider label="chance of a thread switch after any bytecode" value={p} min={0.001} max={0.2} step={0.001} onChange={setP} format={(v) => `${fmt(v * 100, 1)}%`} />
              <div className="flex gap-2">
                <Button size="sm" variant="primary" onClick={() => setRuns([{ lock: false, result: stress(false, p, 100000, Math.random), p }, ...runs].slice(0, 4))}>
                  Run without lock
                </Button>
                <Button size="sm" onClick={() => setRuns([{ lock: true, result: stress(true, p, 100000, Math.random), p }, ...runs].slice(0, 4))}>
                  Run with lock
                </Button>
              </div>
            </div>
            {runs.length > 0 && (
              <div className="mt-2 space-y-1 font-mono text-[12px]">
                {runs.map((r, k) => (
                  <div key={k} className={k === 0 ? "pi-pop" : "opacity-60"}>
                    {r.lock ? "with lock   " : "no lock     "} switch {fmt(r.p * 100, 1)}% → counter = {r.result.toLocaleString("en-US")}{" "}
                    {r.result === 200000 ? (
                      <span className="text-emerald-700">✓ exact</span>
                    ) : (
                      <span className="text-rose-600">✗ {(200000 - r.result).toLocaleString("en-US")} increments lost</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_minmax(0,1fr)]">
        {([0, 1] as const).map((th) => (
          <div key={th} className={`rounded-xl border p-3 ${th === 1 ? "sm:order-3" : ""}`} style={{ borderColor: tint(thColor[th], 0.5) }}>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold" style={{ color: thColor[th] }}>
                Thread {th + 1}
              </span>
              <span className="font-mono text-[11px] text-zinc-500">
                local value: <strong className="text-zinc-900">{s.reg[th] ?? "–"}</strong>
              </span>
            </div>
            <ol className="mt-2 space-y-1 font-mono text-[12px]">
              {ops.map((op, k) => {
                const cur = s.pc[th] === k;
                const past = s.pc[th] > k;
                return (
                  <li
                    key={op}
                    className={`flex items-center gap-2 rounded-md px-2 py-1 transition-colors ${cur ? "font-semibold text-zinc-900" : past ? "text-zinc-400" : "text-zinc-600"}`}
                    style={cur ? { background: tint(thColor[th], 0.16) } : undefined}
                  >
                    <span className="w-3">{cur ? "▶" : past ? "✓" : ""}</span>
                    {OP_TEXT[op]}
                  </li>
                );
              })}
            </ol>
            <Button
              size="sm"
              className="mt-2 w-full"
              variant={doneT[th] || blocked(th) ? "secondary" : "primary"}
              disabled={doneT[th] || blocked(th)}
              onClick={() => setS(stepThread(s, th, ops))}
            >
              {doneT[th] ? "finished" : blocked(th) ? "blocked on lock" : `Run thread ${th + 1} →`}
            </Button>
          </div>
        ))}
        <div className="flex flex-col items-center gap-3 sm:order-2">
          <div className="w-full rounded-xl border-2 border-zinc-800 bg-white p-3 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">shared counter</div>
            <div key={s.counter + "-" + s.log.length} className={`font-mono text-3xl font-bold text-zinc-900 ${lastWrite && s.log[s.log.length - 1]?.op === "STORE" ? "pi-pop" : ""}`}>
              {s.counter}
            </div>
            <div className="text-[11px] text-zinc-500">expected after both: 2</div>
          </div>
          {withLock && (
            <div className="w-full rounded-xl border border-zinc-200 bg-white p-2 text-center text-[12px]">
              <div className="font-semibold text-zinc-700">lock</div>
              <div className="font-mono" style={{ color: s.holder === null ? C.green : thColor[s.holder] }}>
                {s.holder === null ? "free" : `held by T${s.holder + 1}`}
              </div>
            </div>
          )}
          {finished && (
            <div className={`pi-pop w-full rounded-xl px-2 py-1.5 text-center text-[12px] font-semibold ${s.counter === 2 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
              {s.counter === 2 ? "correct" : "lost update!"}
            </div>
          )}
        </div>
      </div>
      {s.log.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          <span className="mr-1 self-center text-[11px] font-medium text-zinc-500">interleaving:</span>
          {s.log.map((l, k) => (
            <span key={k} className="pi-pop rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white" style={{ background: thColor[l.th] }}>
              T{l.th + 1} {l.op}
            </span>
          ))}
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. asyncio event loop step-through
// ------------------------------------------------------------------

type TaskId = "A" | "B" | "C";
const TASKS: { id: TaskId; io: number }[] = [
  { id: "A", io: 30 },
  { id: "B", io: 10 },
  { id: "C", io: 40 },
];
const TASK_COLOR: Record<TaskId, string> = { A: C.blue, B: C.orange, C: C.aqua };
const CPU_MS = 2;
const BLOCK_MS = 40;

type LoopStep = {
  t: number;
  running: TaskId | null;
  ready: TaskId[];
  waiting: { id: TaskId; wake: number }[];
  done: { id: TaskId; at: number }[];
  text: ReactNode;
  blocking: boolean;
};
type TaskSeg = { id: TaskId; t0: number; t1: number; kind: "run" | "await" | "ready" | "block" };

function loopSim(blockC: boolean): { steps: LoopStep[]; segs: TaskSeg[]; end: number } {
  const steps: LoopStep[] = [];
  const segs: TaskSeg[] = [];
  const phase: Record<TaskId, number> = { A: 0, B: 0, C: 0 };
  const readySince: Record<TaskId, number> = { A: 0, B: 0, C: 0 };
  const ready: TaskId[] = ["A", "B", "C"];
  let waiting: { id: TaskId; wake: number }[] = [];
  const done: { id: TaskId; at: number }[] = [];
  let t = 0;
  const snap = (running: TaskId | null, text: ReactNode, blocking = false) =>
    steps.push({ t, running, ready: [...ready], waiting: waiting.map((w) => ({ ...w })), done: done.map((d) => ({ ...d })), text, blocking });
  const wakeUp = () => {
    const woke = waiting.filter((w) => w.wake <= t).sort((a, b) => a.wake - b.wake);
    waiting = waiting.filter((w) => w.wake > t);
    for (const w of woke) {
      ready.push(w.id);
      readySince[w.id] = w.wake;
    }
    return woke;
  };

  snap(null, <>asyncio.gather schedules three tasks. Nothing has run yet: all three sit in the loop&apos;s <strong>ready queue</strong>.</>);
  let guard = 0;
  while (guard++ < 40) {
    if (ready.length) {
      const id = ready.shift() as TaskId;
      if (t > readySince[id]) segs.push({ id, t0: readySince[id], t1: t, kind: "ready" });
      const io = TASKS.find((x) => x.id === id)?.io ?? 0;
      if (phase[id] === 0) {
        segs.push({ id, t0: t, t1: t + CPU_MS, kind: "run" });
        t += CPU_MS;
        if (id === "C" && blockC) {
          snap(
            id,
            <>
              Task C runs its first 2 ms of CPU work, then calls <code>time.sleep(0.04)</code> instead of <code>await asyncio.sleep(0.04)</code>.
              That&apos;s a <em>blocking</em> call: it never yields to the loop.
            </>,
          );
          segs.push({ id, t0: t, t1: t + BLOCK_MS, kind: "block" });
          t += BLOCK_MS;
          const woke = wakeUp();
          snap(
            id,
            <>
              <strong>The whole loop was frozen for {BLOCK_MS} ms.</strong>{" "}
              {woke.length ? `${woke.map((w) => w.id).join(" and ")}'s data arrived meanwhile, but nobody could run ${woke.length > 1 ? "them" : "it"}.` : ""} Every
              other task waited on C.
            </>,
            true,
          );
          segs.push({ id, t0: t, t1: t + CPU_MS, kind: "run" });
          t += CPU_MS;
          done.push({ id, at: t });
          wakeUp();
          snap(id, <>C finishes its last 2 ms of work and completes at {t} ms.</>);
        } else {
          waiting.push({ id, wake: t + io });
          segs.push({ id, t0: t, t1: t + io, kind: "await" });
          phase[id] = 1;
          wakeUp();
          snap(
            id,
            <>
              The loop runs task {id} for {CPU_MS} ms until it hits <code>await</code>. {id} registers its socket with the selector and{" "}
              <strong>yields</strong>; its reply is due at {t + io} ms. The loop immediately moves on.
            </>,
          );
        }
      } else {
        segs.push({ id, t0: t, t1: t + CPU_MS, kind: "run" });
        t += CPU_MS;
        done.push({ id, at: t });
        wakeUp();
        snap(id, <>Task {id}&apos;s I/O is back, so it was put in the ready queue. It runs its last {CPU_MS} ms of work and finishes at {t} ms.</>);
      }
    } else if (waiting.length) {
      const next = Math.min(...waiting.map((w) => w.wake));
      const from = t;
      t = next;
      const woke = wakeUp();
      snap(
        null,
        <>
          Nothing is ready, so the loop sleeps inside <code>selector.select()</code> from {from} to {t} ms, using no CPU. The OS wakes it when{" "}
          {woke.map((w) => w.id).join(" and ")}&apos;s data arrives.
        </>,
      );
    } else break;
  }
  snap(null, <>All done at {t} ms. Run one after another, the three requests would take {TASKS.reduce((a, x) => a + 2 * CPU_MS + x.io, 0)} ms.</>);
  return { steps, segs, end: t };
}

const LOOP_CLEAN = loopSim(false);
const LOOP_BLOCK = loopSim(true);

export function EventLoopViz() {
  const [blockC, setBlockC] = useState(false);
  const sim = blockC ? LOOP_BLOCK : LOOP_CLEAN;
  const st = useStepper(sim.steps.length, { interval: 1600 });
  const cur = sim.steps[st.i];
  const axis = 90;
  const L = 34;
  const Rr = 630;
  const x = (ms: number) => L + (ms / axis) * (Rr - L);

  const col = (title: string, body: ReactNode, accent: string) => (
    <div className="min-h-[7.5rem] rounded-xl border border-zinc-200 bg-white p-2.5">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide" style={{ color: accent }}>
        {title}
      </div>
      <div className="flex flex-wrap gap-1.5">{body}</div>
    </div>
  );
  const chip = (id: TaskId, sub?: string) => (
    <span key={`${id}-${st.i}`} className="pi-pop inline-flex flex-col items-center rounded-lg px-2.5 py-1 font-mono text-[13px] font-bold text-white" style={{ background: TASK_COLOR[id] }}>
      {id}
      {sub && <span className="text-[9.5px] font-medium opacity-90">{sub}</span>}
    </span>
  );

  return (
    <Figure
      title="Inside the asyncio event loop"
      caption={
        <>
          Three coroutines each do 2 ms of work, await a network reply (30, 10 and 40 ms), then do 2 ms more. Step through and watch tasks move
          between the ready queue, the single running slot and the selector. Then flip the toggle so task C calls a blocking{" "}
          <code>time.sleep</code> and see the loop freeze.
        </>
      }
      controls={
        <div className="space-y-4">
          <Toggle
            label="task C waits with blocking time.sleep(0.04) instead of await asyncio.sleep(0.04)"
            checked={blockC}
            onChange={(v) => {
              setBlockC(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} label={`t = ${cur.t} ms`} />
          <Readouts cols={4}>
            <Readout label="Total time" value={`${sim.end} ms`} sub={blockC ? "loop was blocked" : "waits overlapped"} />
            {(["A", "B", "C"] as TaskId[]).map((id) => {
              const d = sim.steps[sim.steps.length - 1].done.find((x) => x.id === id);
              return <Readout key={id} label={`${id} finished at`} value={`${d?.at ?? "–"} ms`} color={TASK_COLOR[id]} />;
            })}
          </Readouts>
        </div>
      }
    >
      <Narration>{cur.text}</Narration>
      <div className="mt-3 grid gap-2 sm:grid-cols-4">
        {col("ready queue", cur.ready.length ? cur.ready.map((id) => chip(id)) : <span className="text-[12px] text-zinc-400">empty</span>, C.indigo)}
        <div
          className={`min-h-[7.5rem] rounded-xl border-2 p-2.5 transition-colors ${cur.blocking ? "border-rose-400 bg-rose-50" : "border-zinc-800 bg-white"}`}
        >
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-900">running on the loop</div>
          {cur.running ? chip(cur.running, cur.blocking ? "blocking!" : "running") : <span className="text-[12px] text-zinc-400">{st.i === 0 || st.atEnd ? "idle" : "sleeping in select()"}</span>}
        </div>
        {col("awaiting I/O (selector)", cur.waiting.length ? cur.waiting.map((w) => chip(w.id, `due ${w.wake} ms`)) : <span className="text-[12px] text-zinc-400">none</span>, C.aqua)}
        {col("done", cur.done.length ? cur.done.map((d) => chip(d.id, `${d.at} ms`)) : <span className="text-[12px] text-zinc-400">none yet</span>, C.green)}
      </div>
      <svg viewBox="0 0 640 120" className="mt-3 block h-auto w-full" role="img" aria-label="Per-task timeline of running, awaiting, ready and blocked time">
        {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map((ms) => (
          <g key={ms}>
            <line x1={x(ms)} x2={x(ms)} y1={6} y2={96} stroke={C.grid} />
            <text x={x(ms)} y={112} fontSize={10} textAnchor="middle" fill={C.muted}>
              {ms}
            </text>
          </g>
        ))}
        {(["A", "B", "C"] as TaskId[]).map((id, r) => (
          <text key={id} x={14} y={10 + r * 30 + 14} fontSize={12} fontWeight={700} fill={TASK_COLOR[id]}>
            {id}
          </text>
        ))}
        {sim.segs
          .filter((sg) => sg.t0 < cur.t || (sg.t0 === cur.t && sg.t1 === cur.t))
          .map((sg, k) => {
            const r = ["A", "B", "C"].indexOf(sg.id);
            const t1 = Math.min(sg.t1, cur.t);
            const fill = sg.kind === "run" ? TASK_COLOR[sg.id] : sg.kind === "await" ? tint(C.aqua, 0.3) : sg.kind === "block" ? tint(C.red, 0.5) : tint(C.red, 0.1);
            return (
              <rect
                key={k}
                x={x(sg.t0)}
                y={10 + r * 30}
                width={Math.max(0.8, x(t1) - x(sg.t0))}
                height={20}
                rx={2}
                fill={fill}
                stroke={sg.kind === "ready" ? C.red : sg.kind === "await" ? C.aqua : undefined}
                strokeDasharray={sg.kind === "ready" ? "3 2" : undefined}
              />
            );
          })}
        <line x1={x(cur.t)} x2={x(cur.t)} y1={4} y2={98} stroke={C.ink} strokeWidth={1.5} />
      </svg>
      <Legend
        className="mt-1"
        items={[
          { label: "running on the loop", color: C.blue, shape: "box" },
          { label: "awaiting I/O", color: tint(C.aqua, 0.6), shape: "box" },
          { label: "ready, waiting for the loop", color: tint(C.red, 0.3), shape: "box" },
          { label: "blocking call (loop frozen)", color: tint(C.red, 0.6), shape: "box" },
        ]}
      />
    </Figure>
  );
}
