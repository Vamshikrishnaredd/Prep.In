"use client";

import { useMemo, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Dot, HLine, Label, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { C, SERIES } from "@/components/viz/colors";
import { mulberry32, newSeed, randInt } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { Chip, GanttBar, JobTimeline, NumStepper, PanelTitle, type GanttSeg, type JobTimelineRow } from "./_shared";

// ------------------------------------------------------------------
// The simulator: one CPU, integer time, ticks of 1 unit.
// ------------------------------------------------------------------

export type Job = { id: number; arrival: number; burst: number; priority: number };
export type Algo = "fcfs" | "sjf" | "srtf" | "rr" | "prio" | "prio-p";

type JobStat = { completion: number; turnaround: number; waiting: number; response: number };
type Snapshot = { running: number | null; ready: number[]; rem: number[]; eff: number[] };
type Sim = {
  segs: { start: number; end: number; job: number | null }[];
  timeline: Snapshot[];
  stats: JobStat[];
  total: number;
  preemptions: number;
  dispatches: number;
  avgWait: number;
  avgTurn: number;
  avgResp: number;
  finished: boolean;
};

const PREEMPTIVE: Record<Algo, boolean> = { fcfs: false, sjf: false, srtf: true, rr: true, prio: false, "prio-p": true };

/**
 * Tie-breaks: earlier arrival, then lower job index. A preemptive scheduler keeps the running job on a tie.
 * Round robin: jobs arriving at time t join the queue before a job whose quantum expires at t.
 */
export function simulate(jobs: readonly Job[], algo: Algo, quantum = 2, agingEvery = 0, limit = 400): Sim {
  const n = jobs.length;
  const rem = jobs.map((j) => j.burst);
  const first = jobs.map(() => -1);
  const comp = jobs.map(() => -1);
  const waited = jobs.map(() => 0);
  const order = jobs.map((_, i) => i).sort((a, b) => jobs[a].arrival - jobs[b].arrival || a - b);
  const queue: number[] = [];
  const timeline: Snapshot[] = [];
  let cur: number | null = null;
  let qUsed = 0;
  let done = 0;
  let preemptions = 0;
  let t = 0;

  const eff = (i: number) => (agingEvery > 0 ? Math.max(1, jobs[i].priority - Math.floor(waited[i] / agingEvery)) : jobs[i].priority);
  const key = (i: number): number[] => {
    switch (algo) {
      case "sjf":
        return [jobs[i].burst, jobs[i].arrival, i];
      case "srtf":
        return [rem[i], jobs[i].arrival, i];
      case "prio":
      case "prio-p":
        return [eff(i), jobs[i].arrival, i];
      default:
        return [jobs[i].arrival, i];
    }
  };
  const less = (a: number[], b: number[]) => {
    for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] < b[k];
    return false;
  };
  const best = (cands: number[]) => cands.reduce((b, i) => (less(key(i), key(b)) ? i : b), cands[0]);

  while (done < n && t < limit) {
    for (const i of order) if (jobs[i].arrival === t) queue.push(i);

    if (algo === "rr") {
      if (cur !== null && qUsed >= quantum) {
        if (queue.length > 0) {
          queue.push(cur);
          preemptions++;
          cur = null;
        } else qUsed = 0;
      }
      if (cur === null && queue.length > 0) {
        cur = queue.shift()!;
        qUsed = 0;
      }
    } else if (!PREEMPTIVE[algo]) {
      if (cur === null && queue.length > 0) {
        const b = best(queue);
        queue.splice(queue.indexOf(b), 1);
        cur = b;
      }
    } else if (queue.length > 0) {
      const b = best(queue);
      if (cur === null) {
        queue.splice(queue.indexOf(b), 1);
        cur = b;
      } else if (less(key(b), key(cur))) {
        queue.splice(queue.indexOf(b), 1);
        queue.push(cur);
        preemptions++;
        cur = b;
      }
    }

    const ready = algo === "rr" ? queue.slice() : queue.slice().sort((a, b) => (less(key(a), key(b)) ? -1 : 1));
    timeline.push({ running: cur, ready, rem: rem.slice(), eff: jobs.map((_, i) => eff(i)) });

    for (const i of queue) waited[i]++;
    if (cur !== null) {
      if (first[cur] < 0) first[cur] = t;
      rem[cur]--;
      qUsed++;
      if (rem[cur] === 0) {
        comp[cur] = t + 1;
        done++;
        cur = null;
      }
    }
    t++;
  }

  const segs: Sim["segs"] = [];
  timeline.forEach((snap, k) => {
    const last = segs[segs.length - 1];
    if (last && last.job === snap.running && last.end === k) last.end = k + 1;
    else segs.push({ start: k, end: k + 1, job: snap.running });
  });
  const stats = jobs.map((j, i) => {
    const c = comp[i] < 0 ? t : comp[i];
    return { completion: comp[i], turnaround: c - j.arrival, waiting: c - j.arrival - j.burst + (comp[i] < 0 ? rem[i] : 0), response: first[i] < 0 ? NaN : first[i] - j.arrival };
  });
  const avg = (f: (s: JobStat) => number) => (n ? stats.reduce((a, s) => a + f(s), 0) / n : 0);
  return {
    segs,
    timeline,
    stats,
    total: t,
    preemptions,
    dispatches: segs.filter((s) => s.job !== null).length,
    avgWait: avg((s) => s.waiting),
    avgTurn: avg((s) => s.turnaround),
    avgResp: avg((s) => s.response),
    finished: done === n,
  };
}

const jobColor = (id: number) => SERIES[(id - 1) % SERIES.length];

function toSegs(sim: Sim, jobs: readonly Job[]): GanttSeg[] {
  return sim.segs.map((s) =>
    s.job === null ? { start: s.start, end: s.end, kind: "idle" as const } : { start: s.start, end: s.end, label: `P${jobs[s.job].id}`, color: jobColor(jobs[s.job].id) },
  );
}

function toRows(sim: Sim, jobs: readonly Job[], noteOf?: (i: number) => string): JobTimelineRow[] {
  return jobs.map((j, i) => ({
    label: `P${j.id}`,
    color: jobColor(j.id),
    arrival: j.arrival,
    runs: sim.segs.filter((s) => s.job === i).map((s) => [s.start, s.end] as [number, number]),
    finish: sim.stats[i].completion < 0 ? sim.total : sim.stats[i].completion,
    note: noteOf?.(i),
  }));
}

// ------------------------------------------------------------------
// 1. The scheduler lab.
// ------------------------------------------------------------------

const CLASSIC: Job[] = [
  { id: 1, arrival: 0, burst: 8, priority: 3 },
  { id: 2, arrival: 1, burst: 4, priority: 1 },
  { id: 3, arrival: 2, burst: 9, priority: 4 },
  { id: 4, arrival: 3, burst: 5, priority: 2 },
];

const ALGO_LABEL: Record<Algo, string> = { fcfs: "FCFS", sjf: "SJF", srtf: "SRTF", rr: "Round robin", prio: "Priority", "prio-p": "Priority (preemptive)" };

const ALGO_TEXT: Record<Algo, string> = {
  fcfs: "First come, first served: run jobs in arrival order, each to completion. Simple and fair in order, but one long job makes everyone behind it wait.",
  sjf: "Shortest job first (non-preemptive): whenever the CPU frees up, run the waiting job with the smallest burst. Optimal average waiting time among non-preemptive schedules, but it needs to know burst lengths.",
  srtf: "Shortest remaining time first: SJF with preemption. A newly arrived job with less remaining work than the running one takes the CPU immediately. Optimal average waiting time overall.",
  rr: "Round robin: a FIFO queue; each job runs for at most one quantum, then goes to the back. Great response time and no starvation; turnaround suffers when the quantum is small.",
  prio: "Priority (non-preemptive): run the waiting job with the best priority (lower number = more important) to completion.",
  "prio-p": "Priority (preemptive): a more important arrival kicks out the running job at once. Low-priority jobs can starve.",
};

function keyLabel(algo: Algo, i: number, jobs: readonly Job[], snap: Snapshot): string {
  switch (algo) {
    case "sjf":
      return `burst ${jobs[i].burst}`;
    case "srtf":
      return `rem ${snap.rem[i]}`;
    case "prio":
    case "prio-p":
      return `pri ${snap.eff[i]}`;
    case "rr":
      return `rem ${snap.rem[i]}`;
    default:
      return `arr ${jobs[i].arrival}`;
  }
}

export function SchedulerLab() {
  const [jobs, setJobs] = useState<Job[]>(CLASSIC);
  const [algo, setAlgo] = useState<Algo>("fcfs");
  const [q, setQ] = useState(2);
  const [cursor, setCursor] = useState(Infinity);
  const [playing, setPlaying] = useState(false);

  const sim = useMemo(() => simulate(jobs, algo, q), [jobs, algo, q]);
  const compare = useMemo(
    () => (Object.keys(ALGO_LABEL) as Algo[]).map((a) => ({ a, w: simulate(jobs, a, q).avgWait })),
    [jobs, q],
  );
  const total = sim.total;
  const cur = Math.min(cursor, total);
  const T = Math.min(Math.floor(cur), total - 1);
  const snap = sim.timeline[T];
  const atEnd = cur >= total;

  useAnimationFrame(playing, (dt) => {
    const next = cur + dt * 4;
    if (next >= total) {
      setCursor(Infinity);
      setPlaying(false);
    } else setCursor(next);
  });

  function edit(i: number, field: "arrival" | "burst" | "priority", v: number) {
    setJobs(jobs.map((j, k) => (k === i ? { ...j, [field]: v } : j)));
    setCursor(Infinity);
    setPlaying(false);
  }
  function addJob() {
    const used = new Set(jobs.map((j) => j.id));
    let id = 1;
    while (used.has(id)) id++;
    setJobs([...jobs, { id, arrival: Math.min(15, (jobs[jobs.length - 1]?.arrival ?? 0) + 2), burst: 3, priority: 2 }]);
    setCursor(Infinity);
  }
  function randomize() {
    const rng = mulberry32(newSeed());
    const n = randInt(rng, 4, 5);
    setJobs(Array.from({ length: n }, (_, i) => ({ id: i + 1, arrival: i === 0 ? 0 : randInt(rng, 0, 10), burst: randInt(rng, 1, 10), priority: randInt(rng, 1, 5) })));
    setCursor(Infinity);
    setPlaying(false);
  }
  function play() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (atEnd) setCursor(0);
    setPlaying(true);
  }

  const maxW = Math.max(1, ...compare.map((c) => c.w));
  const bestW = Math.min(...compare.map((c) => c.w));

  return (
    <Figure
      title="Scheduler lab: edit jobs, pick a policy, watch the Gantt chart"
      caption={
        <>
          Edit arrival, burst and priority (lower number = more important). Press <strong>Play</strong> to watch the schedule unfold with the ready queue
          at each instant, or drag the time slider. The bars on the right compare the average waiting time of every policy on <em>your</em> jobs.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              size="sm"
              label="Policy"
              value={algo}
              onChange={(a) => {
                setAlgo(a);
                setCursor(Infinity);
                setPlaying(false);
              }}
              options={(Object.keys(ALGO_LABEL) as Algo[]).map((a) => ({ value: a, label: ALGO_LABEL[a] }))}
            />
            <Slider label="Round-robin quantum" value={q} min={1} max={8} step={1} onChange={(v) => setQ(v)} disabled={algo !== "rr"} hint={algo === "rr" ? "time units per turn" : "used by round robin only"} />
          </ControlGrid>
          <Readouts cols={5}>
            <Readout label="Avg waiting" value={fmt(sim.avgWait, 2)} color={C.orange} />
            <Readout label="Avg turnaround" value={fmt(sim.avgTurn, 2)} />
            <Readout label="Avg response" value={fmt(sim.avgResp, 2)} />
            <Readout label="Preemptions" value={sim.preemptions} />
            <Readout label="Context switches" value={Math.max(0, sim.dispatches - 1)} />
          </Readouts>
        </div>
      }
    >
      <Narration>{ALGO_TEXT[algo]}</Narration>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-zinc-200 text-left text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              <th className="py-1.5 pr-2">Job</th>
              <th className="px-1">Arrival</th>
              <th className="px-1">Burst</th>
              <th className="px-1">Priority</th>
              <th className="px-1 text-right">Finish</th>
              <th className="px-1 text-right">Turnaround</th>
              <th className="px-1 text-right">Waiting</th>
              <th className="px-1 text-right">Response</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {jobs.map((j, i) => {
              const st = sim.stats[i];
              const show = atEnd || (st.completion >= 0 && st.completion <= cur);
              return (
                <tr key={j.id} className="border-b border-zinc-100">
                  <td className="py-1 pr-2">
                    <Chip solid color={jobColor(j.id)}>
                      P{j.id}
                    </Chip>
                  </td>
                  <td className="px-1">
                    <NumStepper label={`arrival of P${j.id}`} value={j.arrival} min={0} max={20} onChange={(v) => edit(i, "arrival", v)} />
                  </td>
                  <td className="px-1">
                    <NumStepper label={`burst of P${j.id}`} value={j.burst} min={1} max={12} onChange={(v) => edit(i, "burst", v)} />
                  </td>
                  <td className="px-1">
                    <NumStepper label={`priority of P${j.id}`} value={j.priority} min={1} max={9} onChange={(v) => edit(i, "priority", v)} />
                  </td>
                  <td className="px-1 text-right font-mono tabular-nums">{show ? st.completion : "…"}</td>
                  <td className="px-1 text-right font-mono tabular-nums">{show ? st.turnaround : "…"}</td>
                  <td className="px-1 text-right font-mono font-semibold tabular-nums" style={{ color: show ? C.orange : undefined }}>
                    {show ? st.waiting : "…"}
                  </td>
                  <td className="px-1 text-right font-mono tabular-nums">{show ? st.response : "…"}</td>
                  <td className="pl-1 text-right">
                    <button
                      type="button"
                      aria-label={`Remove P${j.id}`}
                      disabled={jobs.length <= 1}
                      onClick={() => {
                        setJobs(jobs.filter((_, k) => k !== i));
                        setCursor(Infinity);
                      }}
                      className="rounded px-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" onClick={addJob} disabled={jobs.length >= 6}>
            + Add job
          </Button>
          <Button size="sm" onClick={randomize}>
            Random jobs
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setJobs(CLASSIC);
              setCursor(Infinity);
            }}
          >
            Classic example
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="min-w-0">
          <div className="mb-1.5 flex items-center justify-between">
            <PanelTitle className="mb-0">Gantt chart: {ALGO_LABEL[algo]}</PanelTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="primary" onClick={play}>
                {playing ? "Pause" : atEnd ? "Replay" : "Play"}
              </Button>
            </div>
          </div>
          <GanttBar segs={toSegs(sim, jobs)} total={total} cursor={cur} showCursor height={42} />
          <div className="mt-2">
            <Slider
              label="Time"
              value={Math.min(cur, total)}
              min={0}
              max={total}
              step={1}
              onChange={(v) => {
                setPlaying(false);
                setCursor(v >= total ? Infinity : v);
              }}
              format={(v) => `t = ${Math.floor(v)}`}
            />
          </div>
          <div className="mt-3 rounded-xl bg-zinc-50 px-3 py-2.5 ring-1 ring-zinc-200">
            {atEnd ? (
              <div className="text-[13px] text-zinc-700">
                All jobs done at <strong>t = {total}</strong>. Press Play to watch the ready queue evolve, or drag the time slider.
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="font-mono font-semibold text-zinc-900">t = {T}</span>
                <span className="text-zinc-400">|</span>
                <span className="text-zinc-600">CPU:</span>
                {snap.running === null ? (
                  <Chip>idle</Chip>
                ) : (
                  <Chip solid color={jobColor(jobs[snap.running].id)}>
                    P{jobs[snap.running].id} · {keyLabel(algo, snap.running, jobs, snap)}
                  </Chip>
                )}
                <span className="text-zinc-400">|</span>
                <span className="text-zinc-600">{algo === "rr" ? "Ready queue (front → back):" : "Waiting (best first):"}</span>
                {snap.ready.length === 0 && <span className="text-zinc-400">empty</span>}
                {snap.ready.map((i) => (
                  <Chip key={i} color={jobColor(jobs[i].id)}>
                    P{jobs[i].id} · {keyLabel(algo, i, jobs, snap)}
                  </Chip>
                ))}
              </div>
            )}
          </div>
          <div className="mt-4">
            <PanelTitle>Per job: hatched = waiting, solid = running, ▼ = arrival</PanelTitle>
            <JobTimeline rows={toRows(sim, jobs, (i) => (atEnd || (sim.stats[i].completion >= 0 && sim.stats[i].completion <= cur) ? `wait ${sim.stats[i].waiting}` : ""))} total={total} cursor={cur} />
          </div>
        </div>
        <div>
          <PanelTitle>Avg waiting, all policies</PanelTitle>
          <div className="space-y-1.5">
            {compare.map((c) => (
              <button
                key={c.a}
                type="button"
                onClick={() => {
                  setAlgo(c.a);
                  setCursor(Infinity);
                  setPlaying(false);
                }}
                className={`block w-full rounded-lg px-2 py-1 text-left transition-colors ${c.a === algo ? "bg-indigo-50 ring-1 ring-indigo-200" : "hover:bg-zinc-50"}`}
              >
                <div className="flex justify-between text-[11.5px] font-medium text-zinc-700">
                  <span>{ALGO_LABEL[c.a]}</span>
                  <span className="font-mono">
                    {fmt(c.w, 2)}
                    {Math.abs(c.w - bestW) < 1e-9 ? " ★" : ""}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-200">
                  <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${(c.w / maxW) * 100}%`, background: c.a === algo ? C.indigo : C.faint }} />
                </div>
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11.5px] leading-snug text-zinc-500">★ = lowest. SRTF always ties or wins on average waiting; it pays for it with preemptions and needs to know the future.</p>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The convoy effect.
// ------------------------------------------------------------------

type Rival = "sjf" | "srtf" | "rr";

function convoyJobs(longBurst: number, nShort: number, shortBurst: number, late: boolean): Job[] {
  return [
    { id: 1, arrival: 0, burst: longBurst, priority: 1 },
    ...Array.from({ length: nShort }, (_, k) => ({ id: k + 2, arrival: late ? 1 : 0, burst: shortBurst, priority: 1 })),
  ];
}

export function ConvoyEffect() {
  const [longBurst, setLong] = useState(24);
  const [nShort, setN] = useState(3);
  const [shortBurst, setShort] = useState(3);
  const [late, setLate] = useState(false);
  const [rival, setRival] = useState<Rival>("sjf");
  const jobs = useMemo(() => convoyJobs(longBurst, nShort, shortBurst, late), [longBurst, nShort, shortBurst, late]);
  const a = useMemo(() => simulate(jobs, "fcfs"), [jobs]);
  const b = useMemo(() => simulate(jobs, rival, 2), [jobs, rival]);
  const total = Math.max(a.total, b.total);
  const note = (s: Sim) => (i: number) => `wait ${s.stats[i].waiting}`;
  const rivalName = rival === "sjf" ? "SJF" : rival === "srtf" ? "SRTF" : "Round robin (q = 2)";

  const story =
    late && rival === "sjf"
      ? `The long job starts at t = 0 before the short ones exist. Non-preemptive SJF can't take the CPU back, so it is just as stuck as FCFS (avg wait ${fmt(b.avgWait, 1)}). Switch to SRTF.`
      : b.avgWait < a.avgWait
        ? `FCFS makes ${nShort} short job${nShort > 1 ? "s" : ""} queue behind one ${longBurst}-unit job: average wait ${fmt(a.avgWait, 1)}. ${rivalName} lets them slip ahead: ${fmt(b.avgWait, 1)}, ${fmt(a.avgWait / Math.max(b.avgWait, 1e-9), 1)}× better. The long job only loses a little.`
        : `Here ${rivalName} doesn't help: avg wait ${fmt(b.avgWait, 1)} vs ${fmt(a.avgWait, 1)}.`;

  return (
    <Figure
      title="The convoy effect: short jobs stuck behind a truck"
      caption="All jobs are ready at the start, with the long one first in line. Make the long job longer and add short ones: FCFS waiting explodes. Then delay the short jobs by one tick to see why non-preemptive SJF isn't enough."
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Long job burst" value={longBurst} min={6} max={40} step={1} onChange={setLong} />
            <Slider label="Number of short jobs" value={nShort} min={1} max={5} step={1} onChange={setN} />
            <Slider label="Short job burst" value={shortBurst} min={1} max={5} step={1} onChange={setShort} />
          </ControlGrid>
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              size="sm"
              label="Compare FCFS with"
              value={rival}
              onChange={setRival}
              options={[
                { value: "sjf", label: "SJF" },
                { value: "srtf", label: "SRTF" },
                { value: "rr", label: "RR (q=2)" },
              ]}
            />
            <Toggle label="Short jobs arrive at t = 1 (just after the long one starts)" checked={late} onChange={setLate} />
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 space-y-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <PanelTitle className="mb-0">FCFS</PanelTitle>
            <span className="font-mono text-[12.5px] font-semibold" style={{ color: C.orange }}>
              avg wait {fmt(a.avgWait, 2)}
            </span>
          </div>
          <JobTimeline rows={toRows(a, jobs, note(a))} total={total} />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <PanelTitle className="mb-0">{rivalName}</PanelTitle>
            <span className="font-mono text-[12.5px] font-semibold" style={{ color: C.aqua }}>
              avg wait {fmt(b.avgWait, 2)}
            </span>
          </div>
          <JobTimeline rows={toRows(b, jobs, note(b))} total={total} />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Starvation and aging.
// ------------------------------------------------------------------

const LOW_PRI = 5;
const STREAM_END = 40;

function starvationJobs(every: number): Job[] {
  const jobs: Job[] = [{ id: 1, arrival: 0, burst: 4, priority: LOW_PRI }];
  for (let t = 0, k = 2; t < STREAM_END; t += every, k++) jobs.push({ id: k, arrival: t, burst: 2, priority: 1 });
  return jobs;
}

export function StarvationAging() {
  const [every, setEvery] = useState(2);
  const [aging, setAging] = useState(false);
  const [k, setK] = useState(3);
  const jobs = useMemo(() => starvationJobs(every), [every]);
  const sim = useMemo(() => simulate(jobs, "prio-p", 2, aging ? k : 0), [jobs, aging, k]);
  const total = Math.max(sim.total, STREAM_END + 6);
  const low = sim.stats[0];
  const lowRuns = sim.segs.filter((s) => s.job === 0).map((s) => [s.start, s.end] as [number, number]);
  const streamRuns = sim.segs.filter((s) => s.job !== null && s.job > 0).map((s) => [s.start, s.end] as [number, number]);
  const effPts = sim.timeline.map((snap, t) => [t, -snap.eff[0]] as [number, number]);
  const stepPts: [number, number][] = effPts.flatMap(([t, v], i) => (i > 0 ? [[t, effPts[i - 1][1]] as [number, number], [t, v] as [number, number]] : [[t, v] as [number, number]]));
  const firstRun = lowRuns.length ? lowRuns[0][0] : Infinity;
  const load = 2 / every;

  const rows: JobTimelineRow[] = [
    { label: "Low", color: C.orange, arrival: 0, runs: lowRuns, finish: low.completion, note: `wait ${low.waiting}` },
    { label: "High", color: C.blue, arrival: 0, runs: streamRuns, finish: Math.max(...streamRuns.map((r) => r[1])), note: `${jobs.length - 1} jobs`, plain: true },
  ];

  const story =
    load < 1 && !aging
      ? `The high-priority stream only uses ${Math.round(load * 100)}% of the CPU, so the low-priority job gets the leftover slots and finishes at t = ${low.completion}. Starvation needs sustained overload.`
      : !aging
        ? `The high-priority stream keeps the CPU 100% busy, so the priority-${LOW_PRI} job waits ${low.waiting} ticks: it runs only when the stream ends at t = ${STREAM_END}. In a real system the stream never ends: that is starvation.`
        : firstRun < (LOW_PRI - 1) * k
          ? `The stream leaves idle slots, so the low job first runs at t = ${firstRun}, before aging even matters, and finishes at t = ${low.completion}.`
          : `Aging: every ${k} ticks spent waiting improve the job's priority by 1. After ${(LOW_PRI - 1) * k} ticks it ties the stream's priority 1; as the oldest job it wins the tie and finishes at t = ${low.completion} (waited ${low.waiting}).`;

  return (
    <Figure
      title="Starvation, and aging as the cure"
      caption="Preemptive priority scheduling. A low-priority job (priority 5) arrives at t = 0 alongside a stream of short priority-1 jobs. Turn on aging and change how fast priority improves; slow the stream down to see that starvation needs a saturated CPU."
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="High-priority job every" value={every} min={2} max={4} step={1} onChange={setEvery} format={(v) => `${v} ticks`} hint={`stream load ${Math.round(load * 100)}%`} />
            <div className="flex items-center">
              <Toggle label="Aging" checked={aging} onChange={setAging} />
            </div>
            <Slider label="Aging: +1 priority per" value={k} min={1} max={8} step={1} onChange={setK} format={(v) => `${v} ticks waited`} disabled={!aging} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Low job waited" value={low.waiting} color={C.orange} />
            <Readout label="Low job finished at" value={`t = ${low.completion}`} />
            <Readout label="Stream avg wait" value={fmt(sim.stats.slice(1).reduce((a, s) => a + s.waiting, 0) / Math.max(1, jobs.length - 1), 2)} color={C.blue} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4">
        <JobTimeline rows={rows} total={total} />
      </div>
      <div className="mt-4">
        <Plot
          x={[0, total]}
          y={[-LOW_PRI - 0.5, -0.5]}
          height={190}
          yTicks={[-5, -4, -3, -2, -1]}
          formatY={(v) => String(-v)}
          xLabel="time"
          yLabel="priority"
          ariaLabel="Effective priority of the low-priority job over time"
        >
          {(s) => (
            <>
              <HLine s={s} y={-1} color={C.blue} dash="6 4" width={1.5} />
              <Label s={s} x={total} y={-1} dx={-4} dy={-6} anchor="end" color={C.blue} size={11}>
                stream priority 1
              </Label>
              <Polyline s={s} points={stepPts} color={C.orange} width={2.5} />
              {low.completion > 0 && <VLine s={s} x={low.completion} color={C.orange} dash="3 3" />}
              {lowRuns.length > 0 && <Dot s={s} x={lowRuns[0][0]} y={-sim.timeline[lowRuns[0][0]].eff[0]} color={C.orange} r={5} />}
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "low job's effective priority (1 = most important)", color: C.orange },
            { label: "stream's priority", color: C.blue, dash: true },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Quantum size vs overhead and responsiveness.
// ------------------------------------------------------------------

const WINDOW = 60;

export function QuantumTradeoff() {
  const [q, setQ] = useState(4);
  const [s, setS] = useState(0.5);
  const [n, setN] = useState(5);
  const eff = q / (q + s);
  const resp = (n - 1) * (q + s);
  const segs = useMemo(() => {
    const out: GanttSeg[] = [];
    let t = 0;
    let k = 0;
    while (t < WINDOW && out.length < 400) {
      const e = Math.min(WINDOW, t + q);
      out.push({ start: t, end: e, label: `P${(k % 3) + 1}`, color: SERIES[k % 3] });
      t = e;
      if (t >= WINDOW) break;
      const e2 = Math.min(WINDOW, t + s);
      out.push({ start: t, end: e2, kind: "cs" });
      t = e2;
      k++;
    }
    return out;
  }, [q, s]);
  const lost = segs.filter((g) => g.kind === "cs").reduce((a, g) => a + g.end - g.start, 0);

  const story =
    eff < 0.8
      ? `Quantum ${q} ms with ${s} ms switches: ${Math.round((1 - eff) * 100)}% of the CPU goes to switching, not work. Look at all the black slivers.`
      : resp > 100
        ? `Overhead is only ${fmt((1 - eff) * 100, 1)}%, but with ${n} runnable jobs you may wait ${fmt(resp, 0)} ms for your next turn: typing would feel laggy. Long quanta drift toward FCFS.`
        : `A sweet spot: ${fmt((1 - eff) * 100, 1)}% overhead and at most ${fmt(resp, 0)} ms until each job runs again.`;

  return (
    <Figure
      title="Choosing the quantum: overhead vs responsiveness"
      caption="Every quantum ends with a context switch that does no useful work. Small quanta mean snappy response but more overhead; large quanta waste little but make jobs wait longer for their turn. Real kernels switch in microseconds and use quanta of milliseconds."
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Quantum q" value={q} min={1} max={50} step={1} onChange={setQ} format={(v) => `${v} ms`} />
            <Slider label="Context-switch cost s" value={s} min={0.1} max={3} step={0.1} onChange={setS} format={(v) => `${fmt(v, 1)} ms`} hint="exaggerated so you can see it" />
            <Slider label="Runnable jobs n" value={n} min={2} max={10} step={1} onChange={setN} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="CPU doing real work" value={`${fmt(eff * 100, 1)}%`} sub="q / (q + s)" color={C.green} />
            <Readout label="Worst wait for next turn" value={`${fmt(resp, 1)} ms`} sub="(n − 1)(q + s)" color={C.orange} />
            <Readout label="Switch time in 60 ms" value={`${fmt(lost, 1)} ms`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4">
        <PanelTitle>Round robin over 60 ms (black = context switch)</PanelTitle>
        <GanttBar segs={segs} total={WINDOW} height={34} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Plot x={[1, 50]} y={[0, 1]} height={230} xLabel="quantum q (ms)" yLabel="useful CPU fraction" ariaLabel="CPU efficiency as a function of quantum">
          {(sc) => (
            <>
              <Polyline s={sc} points={Array.from({ length: 50 }, (_, i) => [i + 1, (i + 1) / (i + 1 + s)] as [number, number])} color={C.green} width={2.5} />
              <VLine s={sc} x={q} color={C.ink} dash="3 3" />
              <Dot s={sc} x={q} y={eff} color={C.green} r={6} />
            </>
          )}
        </Plot>
        <Plot x={[1, 50]} y={[0, Math.max(60, 9 * 53.1)]} height={230} xLabel="quantum q (ms)" yLabel="worst wait (ms)" ariaLabel="Worst-case wait for the next turn as a function of quantum">
          {(sc) => (
            <>
              <Polyline s={sc} points={Array.from({ length: 50 }, (_, i) => [i + 1, (n - 1) * (i + 1 + s)] as [number, number])} color={C.orange} width={2.5} />
              <HLine s={sc} y={100} color={C.red} dash="5 4" />
              <Label s={sc} x={2} y={100} dy={-6} color={C.red} size={11}>
                ~100 ms: humans notice lag
              </Label>
              <VLine s={sc} x={q} color={C.ink} dash="3 3" />
              <Dot s={sc} x={q} y={resp} color={C.orange} r={6} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}
