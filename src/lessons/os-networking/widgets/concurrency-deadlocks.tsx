"use client";

import { useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { AnimStyles, Chip, PanelTitle } from "./_shared";

const TC = { A: C.blue, B: C.orange } as const;

// ------------------------------------------------------------------
// 1. Find the lost update.
// ------------------------------------------------------------------

type Tid = "A" | "B";
type Op = "LOCK" | "LOAD" | "ADD" | "STORE" | "UNLOCK";
type ThreadSt = { pc: number; reg: number | null; blocked: boolean };
type RaceSt = { th: Record<Tid, ThreadSt>; counter: number; holder: Tid | null; log: { t: Tid; text: string }[] };

const OP_TEXT: Record<Op, string> = {
  LOCK: "lock(m)",
  LOAD: "r ← counter",
  ADD: "r ← r + 1",
  STORE: "counter ← r",
  UNLOCK: "unlock(m)",
};

const progOf = (mutex: boolean): Op[] => (mutex ? ["LOCK", "LOAD", "ADD", "STORE", "UNLOCK"] : ["LOAD", "ADD", "STORE"]);

const initRace = (): RaceSt => ({ th: { A: { pc: 0, reg: null, blocked: false }, B: { pc: 0, reg: null, blocked: false } }, counter: 0, holder: null, log: [] });

function raceStep(s: RaceSt, t: Tid, prog: Op[]): RaceSt {
  const me = s.th[t];
  if (me.pc >= prog.length) return s;
  const other: Tid = t === "A" ? "B" : "A";
  const op = prog[me.pc];
  const th = { A: { ...s.th.A }, B: { ...s.th.B } };
  let { counter, holder } = s;
  let text = "";
  switch (op) {
    case "LOCK":
      if (holder !== null && holder !== t) {
        if (me.blocked) return s;
        th[t].blocked = true;
        return { ...s, th, log: [...s.log, { t, text: `lock(m): ${holder} has it → ${t} sleeps` }] };
      }
      holder = t;
      th[t].blocked = false;
      text = "got lock(m)";
      break;
    case "LOAD":
      th[t].reg = counter;
      text = `r = counter = ${counter}`;
      break;
    case "ADD":
      th[t].reg = (th[t].reg ?? 0) + 1;
      text = `r = ${th[t].reg}`;
      break;
    case "STORE":
      counter = th[t].reg ?? 0;
      text = `counter = ${counter}`;
      break;
    case "UNLOCK":
      holder = null;
      if (th[other].blocked) th[other].blocked = false;
      text = th[other].blocked === false && s.th[other].blocked ? `unlock(m) → wakes ${other}` : "unlock(m)";
      break;
  }
  th[t].pc += 1;
  return { th, counter, holder, log: [...s.log, { t, text }] };
}

function randomRuns(mutex: boolean, runs: number): Record<number, number> {
  const prog = progOf(mutex);
  const rng = mulberry32(newSeed());
  const hist: Record<number, number> = { 1: 0, 2: 0 };
  for (let k = 0; k < runs; k++) {
    let s = initRace();
    let guard = 0;
    while ((s.th.A.pc < prog.length || s.th.B.pc < prog.length) && guard++ < 100) {
      const canA = s.th.A.pc < prog.length;
      const canB = s.th.B.pc < prog.length;
      const t: Tid = canA && canB ? (rng() < 0.5 ? "A" : "B") : canA ? "A" : "B";
      s = raceStep(s, t, prog);
    }
    hist[s.counter] = (hist[s.counter] ?? 0) + 1;
  }
  return hist;
}

export function LostUpdateGame() {
  const [mutex, setMutex] = useState(false);
  const [s, setS] = useState<RaceSt>(initRace);
  const [found, setFound] = useState(0);
  const [tries, setTries] = useState(0);
  const [hist, setHist] = useState<Record<number, number> | null>(null);
  const prog = progOf(mutex);
  const doneA = s.th.A.pc >= prog.length;
  const doneB = s.th.B.pc >= prog.length;
  const finished = doneA && doneB;
  const lost = finished && s.counter < 2;

  function step(t: Tid) {
    const n = raceStep(s, t, prog);
    setS(n);
    if (n.th.A.pc >= prog.length && n.th.B.pc >= prog.length) {
      setTries(tries + 1);
      if (n.counter < 2) setFound(found + 1);
    }
  }
  function reset(m = mutex) {
    setMutex(m);
    setS(initRace());
    setHist(null);
  }

  const story = finished
    ? lost
      ? `Lost update! Both threads loaded 0 before either stored, so each wrote 1. Two additions, but the counter is 1. ${mutex ? "" : "Now turn on the mutex and try to break it again."}`
      : mutex
        ? "counter = 2. With the mutex, load, add and store are a critical section. The thread that locks first finishes all three before the other can load."
        : "counter = 2: this order was safe, because one thread finished before the other loaded. Reset and find an order that loses an update."
    : s.log.length === 0
      ? `Each thread adds 1 to the counter, in these steps: ${mutex ? "lock, load, add, store, unlock" : "load into a register, add, store back"}. You choose: click which thread takes its next step.`
      : s.th.A.blocked || s.th.B.blocked
        ? `${s.th.A.blocked ? "A" : "B"} tried to lock the mutex, but the other thread has it. So it sleeps until unlock. The bad order can no longer happen.`
        : `Last step: ${s.log[s.log.length - 1].t}: ${s.log[s.log.length - 1].text}.`;

  const total = hist ? (hist[1] ?? 0) + (hist[2] ?? 0) : 0;

  return (
    <Figure
      title="Choose who moves: find the lost update"
      caption={
        <>
          Two threads each run <code>counter++</code> (add 1) once, starting from 0. Click to mix their steps. Can you end with counter = 1? Then turn
          on the mutex and try again. The random button plays 1,000 games, with a coin flip choosing who goes next.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Protect counter++ with a lock (mutex)" checked={mutex} onChange={(v) => reset(v)} />
            <div className="flex-1" />
            <Button onClick={() => reset()} variant="ghost">
              Reset
            </Button>
            <Button onClick={() => setHist(randomRuns(mutex, 1000))}>Random order × 1000</Button>
          </div>
          <Readouts cols={3}>
            <Readout label="Shared counter" value={s.counter} color={C.violet} />
            <Readout label="Your runs" value={tries} />
            <Readout label="Lost updates found" value={found} color={C.red} />
          </Readouts>
        </div>
      }
    >
      <AnimStyles />
      <Narration>{story}</Narration>
      <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_9rem_minmax(0,1fr)]">
        {(["A", "B"] as const).map((t, idx) => {
          const me = s.th[t];
          const done = me.pc >= prog.length;
          return (
            <div key={t} className={`rounded-xl border-2 p-3 ${idx === 1 ? "md:order-3" : ""}`} style={{ borderColor: TC[t] }}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[13px] font-semibold" style={{ color: TC[t] }}>
                  Thread {t}
                </span>
                <span key={`${me.reg}`} className="pi-pop font-mono text-[12px] text-zinc-600">
                  register r = <strong className="text-zinc-900">{me.reg ?? "?"}</strong>
                </span>
              </div>
              <div className="space-y-1 font-mono text-[12.5px]">
                {prog.map((op, i) => (
                  <div
                    key={op}
                    className={`flex items-center gap-2 rounded-md px-2 py-1 transition-colors ${i < me.pc ? "text-zinc-400 line-through decoration-zinc-300" : i === me.pc ? "font-semibold text-zinc-900" : "text-zinc-600"}`}
                    style={i === me.pc && !done ? { background: `${TC[t]}1c`, boxShadow: `inset 3px 0 0 ${TC[t]}` } : undefined}
                  >
                    <span className="w-3 text-zinc-400">{i === me.pc && !done ? "▶" : ""}</span>
                    {OP_TEXT[op]}
                  </div>
                ))}
              </div>
              <Button
                className="mt-3 w-full"
                variant={done ? "ghost" : "primary"}
                disabled={done || me.blocked}
                onClick={() => step(t)}
              >
                {done ? "finished" : me.blocked ? "sleeping: waiting for m" : `Run ${t}: ${OP_TEXT[prog[me.pc]]}`}
              </Button>
            </div>
          );
        })}
        <div className="flex flex-col items-center justify-center gap-2 md:order-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">shared memory</div>
          <div
            key={s.counter}
            className={`pi-pop flex size-24 flex-col items-center justify-center rounded-2xl border-2 ${lost ? "osn-shake border-red-400 bg-red-50" : finished ? "border-emerald-400 bg-emerald-50" : "border-violet-300 bg-violet-50"}`}
          >
            <span className="text-[11px] font-medium text-zinc-500">counter</span>
            <span className="font-mono text-3xl font-bold text-zinc-900">{s.counter}</span>
          </div>
          {mutex && (
            <Chip color={s.holder ? TC[s.holder] : C.muted} solid={!!s.holder}>
              mutex: {s.holder ? `held by ${s.holder}` : "free"}
            </Chip>
          )}
        </div>
      </div>
      <div className="mt-4">
        <PanelTitle>Steps so far</PanelTitle>
        <div className="flex min-h-8 flex-wrap gap-1.5">
          {s.log.length === 0 && <span className="text-[12.5px] text-zinc-400">nothing yet</span>}
          {s.log.map((e, i) => (
            <span key={i} className="pi-pop inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11.5px] text-white" style={{ background: TC[e.t] }}>
              <strong>{e.t}</strong> {e.text}
            </span>
          ))}
        </div>
      </div>
      {hist && (
        <div className="pi-pop mt-4 rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200">
          <PanelTitle>1,000 games in random order {mutex ? "(with mutex)" : "(no mutex)"}</PanelTitle>
          {[1, 2].map((v) => (
            <div key={v} className="mt-1.5 flex items-center gap-3">
              <div className="w-28 shrink-0 text-right font-mono text-[12.5px] text-zinc-700">counter = {v}</div>
              <div className="h-5 min-w-0 flex-1 overflow-hidden rounded bg-white ring-1 ring-zinc-200">
                <div className="h-full transition-[width] duration-500" style={{ width: `${((hist[v] ?? 0) / total) * 100}%`, background: v === 1 ? C.red : C.green }} />
              </div>
              <div className="w-14 shrink-0 font-mono text-[12.5px] text-zinc-700">{hist[v] ?? 0}</div>
            </div>
          ))}
          <p className="mt-2 text-[12px] text-zinc-500">
            {mutex
              ? "Always 2: the mutex removes every bad order."
              : "With a fair coin at every step, most games lose an update. Real threads switch far less often, so the bug may show up very rarely, and in live use."}
          </p>
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Deadlock: resource-allocation graph and the Coffman conditions.
// ------------------------------------------------------------------

type Res = "A" | "B";
type T2 = 0 | 1;
type Instr = { kind: "lock"; r: Res } | { kind: "lockAll" } | { kind: "work" } | { kind: "unlock"; r: Res } | { kind: "unlockAll" };
type Cond = { mutex: boolean; holdWait: boolean; noPreempt: boolean; circular: boolean };
type DlSt = { pc: [number, number]; held: Record<Res, T2[]>; wait: [Res | null, Res | null]; log: string[]; backoffs: number };

const I_TEXT = (i: Instr) =>
  i.kind === "lock" ? `lock(${i.r})` : i.kind === "unlock" ? `unlock(${i.r})` : i.kind === "lockAll" ? "lock(A and B) at once" : i.kind === "unlockAll" ? "unlock(A, B)" : "work (needs both)";

function programs(c: Cond): [Instr[], Instr[]] {
  if (!c.holdWait) {
    const p: Instr[] = [{ kind: "lockAll" }, { kind: "work" }, { kind: "unlockAll" }];
    return [p, p];
  }
  const p1: Instr[] = [{ kind: "lock", r: "A" }, { kind: "lock", r: "B" }, { kind: "work" }, { kind: "unlock", r: "B" }, { kind: "unlock", r: "A" }];
  const p2: Instr[] = c.circular
    ? [{ kind: "lock", r: "B" }, { kind: "lock", r: "A" }, { kind: "work" }, { kind: "unlock", r: "A" }, { kind: "unlock", r: "B" }]
    : p1;
  return [p1, p2];
}

const initDl = (): DlSt => ({ pc: [0, 0], held: { A: [], B: [] }, wait: [null, null], log: [], backoffs: 0 });

function free(s: DlSt, r: Res, t: T2, c: Cond) {
  return !c.mutex || s.held[r].length === 0 || (s.held[r].length === 1 && s.held[r][0] === t);
}

function dlStep(s: DlSt, t: T2, c: Cond): DlSt {
  const progs = programs(c);
  const prog = progs[t];
  if (s.pc[t] >= prog.length) return s;
  const ins = prog[s.pc[t]];
  const name = `T${t + 1}`;
  const held = { A: s.held.A.slice(), B: s.held.B.slice() };
  const pc: [number, number] = [s.pc[0], s.pc[1]];
  const wait: [Res | null, Res | null] = [s.wait[0], s.wait[1]];
  const log = s.log.slice();
  let backoffs = s.backoffs;
  const holds = (r: Res) => held[r].includes(t);

  if (ins.kind === "lock") {
    if (free({ ...s, held }, ins.r, t, c)) {
      if (!held[ins.r].includes(t)) held[ins.r].push(t);
      wait[t] = null;
      pc[t] += 1;
      log.push(`${name} locks ${ins.r}`);
    } else if (!c.noPreempt && (holds("A") || holds("B"))) {
      const gave = (["A", "B"] as Res[]).filter(holds);
      for (const r of gave) held[r] = held[r].filter((x) => x !== t);
      wait[t] = null;
      pc[t] = 0;
      backoffs += 1;
      log.push(`${name} can't get ${ins.r}: lets go of ${gave.join(", ")} and retries`);
    } else {
      if (s.wait[t] !== ins.r) log.push(`${name} waits for ${ins.r}`);
      wait[t] = ins.r;
    }
  } else if (ins.kind === "lockAll") {
    if (free({ ...s, held }, "A", t, c) && free({ ...s, held }, "B", t, c)) {
      for (const r of ["A", "B"] as Res[]) if (!held[r].includes(t)) held[r].push(t);
      wait[t] = null;
      pc[t] += 1;
      log.push(`${name} gets A and B together`);
    } else {
      if (s.wait[t] === null) log.push(`${name} waits (holding nothing)`);
      wait[t] = free({ ...s, held }, "A", t, c) ? "B" : "A";
    }
  } else if (ins.kind === "work") {
    pc[t] += 1;
    log.push(`${name} works`);
  } else if (ins.kind === "unlock") {
    held[ins.r] = held[ins.r].filter((x) => x !== t);
    pc[t] += 1;
    log.push(`${name} unlocks ${ins.r}`);
  } else {
    held.A = held.A.filter((x) => x !== t);
    held.B = held.B.filter((x) => x !== t);
    pc[t] += 1;
    log.push(`${name} unlocks A and B`);
  }
  return { pc, held, wait, log, backoffs };
}

function isDeadlocked(s: DlSt): boolean {
  const w0 = s.wait[0];
  const w1 = s.wait[1];
  return w0 !== null && w1 !== null && s.held[w0].includes(1) && s.held[w1].includes(0);
}

const POS = { T0: [95, 130], T1: [505, 130], A: [300, 45], B: [300, 215] } as const;

function Edge({ from, to, color, dashed, label }: { from: readonly [number, number]; to: readonly [number, number]; color: string; dashed?: boolean; label: string }) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const sx = x1 + ux * 34;
  const sy = y1 + uy * 34;
  const ex = x2 - ux * 36;
  const ey = y2 - uy * 36;
  return (
    <g className="osn-anim" style={{ animation: "osn-appear 300ms ease-out both" }}>
      <line x1={sx} y1={sy} x2={ex - ux * 8} y2={ey - uy * 8} stroke={color} strokeWidth={2.6} strokeDasharray={dashed ? "7 5" : undefined} />
      <path d={`M${ex},${ey}L${ex - ux * 11 - uy * 6},${ey - uy * 11 + ux * 6}L${ex - ux * 11 + uy * 6},${ey - uy * 11 - ux * 6}Z`} fill={color} />
      <text x={(sx + ex) / 2 + (uy > 0 ? 8 : -8) * (ux > 0 ? 1 : -1)} y={(sy + ey) / 2 - 6} textAnchor="middle" fontSize={10.5} fill={color} fontWeight={600} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
        {label}
      </text>
    </g>
  );
}

const COND_INFO: { key: keyof Cond; name: string; on: string; off: string }[] = [
  { key: "mutex", name: "Mutual exclusion", on: "a lock has one owner", off: "many threads can hold a lock (safe only if nobody writes)" },
  { key: "holdWait", name: "Hold and wait", on: "a thread keeps one lock while waiting", off: "take all locks at once, or none" },
  { key: "noPreempt", name: "No preemption", on: "nobody can take a held lock away", off: "a stuck thread lets go of its locks and retries" },
  { key: "circular", name: "Circular wait", on: "T1 locks A→B, T2 locks B→A", off: "one order: everyone locks A before B" },
];

export function DeadlockLab() {
  const [c, setC] = useState<Cond>({ mutex: true, holdWait: true, noPreempt: true, circular: true });
  const [s, setS] = useState<DlSt>(initDl);
  const [auto, setAuto] = useState(false);
  const [turn, setTurn] = useState<T2>(0);
  const progs = programs(c);
  const done = (t: T2) => s.pc[t] >= progs[t].length;
  const dead = isDeadlocked(s);
  const allDone = done(0) && done(1);
  const all4 = c.mutex && c.holdWait && c.noPreempt && c.circular;

  function step(t: T2) {
    if (done(t) || dead) return;
    setS(dlStep(s, t, c));
  }
  const blocked = (t: T2) => {
    const w = s.wait[t];
    return w !== null && !free(s, w, t, c);
  };
  useInterval(auto && !dead && !allDone, 750, () => {
    const other: T2 = turn === 0 ? 1 : 0;
    const t: T2 = done(turn) || (blocked(turn) && !done(other) && !blocked(other)) ? other : turn;
    setS(dlStep(s, t, c));
    setTurn(t === 0 ? 1 : 0);
  });
  function reset(nc: Cond = c) {
    setC(nc);
    setS(initDl());
    setAuto(false);
    setTurn(0);
  }

  const story = dead
    ? "DEADLOCK. T1 holds A and waits for B; T2 holds B and waits for A. The red circle of arrows shows it: nobody can ever move on. Now switch off any one of the four conditions and play again."
    : allDone
      ? `Both threads finished${s.backoffs ? ` (after ${s.backoffs} back-off${s.backoffs > 1 ? "s" : ""}: they could livelock if they keep clashing)` : ""}. ${all4 ? "This order got lucky. Now take turns: T1, T2, T1, T2." : "Breaking one condition was enough to make deadlock impossible."}`
      : s.log.length === 0
        ? all4
          ? "All four conditions are true. Step the threads yourself, or press Play the deadly schedule (T1, T2, T1, T2…)."
          : "At least one condition is off. Play the same turn-by-turn order that deadlocked before."
        : s.log[s.log.length - 1];

  const cycle = dead;
  return (
    <Figure
      title="Deadlock: who holds what, and the four conditions"
      caption={
        <>
          Circles are threads, squares are locks. A solid arrow from a lock to a thread means &quot;held by&quot;. A dashed arrow from a thread to a lock
          means &quot;waits for&quot;. Here a circle of arrows is a deadlock. Switch off any one condition and the same order cannot deadlock.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            {COND_INFO.map((ci) => (
              <div key={ci.key} className="rounded-lg bg-white px-3 py-2 ring-1 ring-zinc-200">
                <Toggle label={ci.name} checked={c[ci.key]} onChange={(v) => reset({ ...c, [ci.key]: v })} />
                <div className="mt-0.5 pl-[2.9rem] text-[11.5px] text-zinc-500">{c[ci.key] ? ci.on : ci.off}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => step(0)} disabled={done(0) || dead}>
              Step T1
            </Button>
            <Button onClick={() => step(1)} disabled={done(1) || dead}>
              Step T2
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setS(initDl());
                setTurn(0);
                setAuto(true);
              }}
            >
              Play the deadly schedule
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => reset()}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <AnimStyles />
      <Narration>{story}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox="0 0 600 260" className={`block h-auto w-full ${dead ? "osn-shake" : ""}`} role="img" aria-label="Threads and locks, with arrows for holding and waiting">
            {(["A", "B"] as Res[]).map((r) =>
              s.held[r].map((t) => (
                <Edge key={`h${r}${t}`} from={POS[r]} to={t === 0 ? POS.T0 : POS.T1} color={cycle ? C.red : C.green} label="held by" />
              )),
            )}
            {([0, 1] as T2[]).map((t) => {
              const w = s.wait[t];
              return w ? <Edge key={`w${t}${w}`} from={t === 0 ? POS.T0 : POS.T1} to={POS[w]} color={cycle ? C.red : C.yellow} dashed label="waits for" /> : null;
            })}
            {(["A", "B"] as Res[]).map((r) => {
              const [x, y] = POS[r];
              return (
                <g key={r}>
                  <rect x={x - 30} y={y - 26} width={60} height={52} rx={8} fill="#fff" stroke={C.ink} strokeWidth={2} />
                  <text x={x} y={y + 2} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.ink}>
                    lock {r}
                  </text>
                  <text x={x} y={y + 17} textAnchor="middle" fontSize={10} fill={C.muted}>
                    {s.held[r].length ? `owner: ${s.held[r].map((t) => `T${t + 1}`).join(", ")}` : "free"}
                  </text>
                </g>
              );
            })}
            {([0, 1] as T2[]).map((t) => {
              const [x, y] = t === 0 ? POS.T0 : POS.T1;
              const col = t === 0 ? C.blue : C.orange;
              return (
                <g key={t}>
                  <circle cx={x} cy={y} r={32} fill={done(t) ? "#ecfdf5" : "#fff"} stroke={col} strokeWidth={2.5} />
                  <text x={x} y={y + 2} textAnchor="middle" fontSize={15} fontWeight={700} fill={col}>
                    T{t + 1}
                  </text>
                  <text x={x} y={y + 17} textAnchor="middle" fontSize={9.5} fill={C.muted}>
                    {done(t) ? "done" : s.wait[t] ? "blocked" : "ready"}
                  </text>
                </g>
              );
            })}
            {dead && (
              <text x={300} y={135} textAnchor="middle" fontSize={20} fontWeight={800} fill={C.red} className="osn-pulse">
                CIRCLE = DEADLOCK
              </text>
            )}
          </svg>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {([0, 1] as T2[]).map((t) => (
            <div key={t} className="rounded-xl border p-2" style={{ borderColor: t === 0 ? C.blue : C.orange }}>
              <div className="mb-1 text-[12px] font-semibold" style={{ color: t === 0 ? C.blue : C.orange }}>
                T{t + 1}
              </div>
              <div className="space-y-0.5 font-mono text-[11.5px]">
                {progs[t].map((ins, i) => (
                  <div
                    key={i}
                    className={`rounded px-1.5 py-0.5 ${i < s.pc[t] ? "text-zinc-400" : i === s.pc[t] ? "font-semibold text-zinc-900" : "text-zinc-600"}`}
                    style={i === s.pc[t] && !done(t) ? { background: s.wait[t] ? "#fde2e1" : "#eef2ff" } : undefined}
                  >
                    {i === s.pc[t] && !done(t) ? "▶ " : "  "}
                    {I_TEXT(ins)}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="col-span-2 max-h-28 overflow-y-auto rounded-lg bg-zinc-50 p-2 font-mono text-[11px] text-zinc-600 ring-1 ring-zinc-200">
            {s.log.length === 0 ? "event log" : s.log.map((l, i) => <div key={i}>{l}</div>)}
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Dining philosophers.
// ------------------------------------------------------------------

type Strategy = "naive" | "ordered" | "waiter";
type PhState = "thinking" | "hungry" | "eating";
type Phil = { st: PhState; timer: number; meals: number; seated: boolean; wants: number | null; waited: number };
type Table = { ph: Phil[]; fork: number[]; seed: number; tick: number; deadlock: boolean };

const N = 5;
const left = (i: number) => i;
const right = (i: number) => (i + 1) % N;

function initTable(seed = 7): Table {
  const rng = mulberry32(seed);
  return {
    ph: Array.from({ length: N }, () => ({ st: "thinking" as PhState, timer: 1 + Math.floor(rng() * 6), meals: 0, seated: false, wants: null, waited: 0 })),
    fork: Array.from({ length: N }, () => -1),
    seed: Math.floor(rng() * 2 ** 31),
    tick: 0,
    deadlock: false,
  };
}

function tickTable(t: Table, strat: Strategy): Table {
  if (t.deadlock) return t;
  const rng = mulberry32(t.seed);
  const ph = t.ph.map((p) => ({ ...p }));
  const fork = t.fork.slice();
  let seatedCount = ph.filter((p) => p.seated).length;
  for (let i = 0; i < N; i++) {
    const p = ph[i];
    if (p.st === "thinking") {
      p.timer -= 1;
      if (p.timer <= 0) p.st = "hungry";
      continue;
    }
    if (p.st === "eating") {
      p.timer -= 1;
      if (p.timer <= 0) {
        fork[left(i)] = -1;
        fork[right(i)] = -1;
        p.meals += 1;
        p.st = "thinking";
        p.timer = 2 + Math.floor(rng() * 6);
        if (p.seated) {
          p.seated = false;
          seatedCount -= 1;
        }
      }
      continue;
    }
    // hungry
    p.waited += 1;
    if (strat === "waiter" && !p.seated) {
      if (seatedCount < N - 1) {
        p.seated = true;
        seatedCount += 1;
      } else {
        p.wants = null;
        continue;
      }
    }
    const order = strat === "ordered" ? [Math.min(left(i), right(i)), Math.max(left(i), right(i))] : [left(i), right(i)];
    const need = order.find((f) => fork[f] !== i);
    if (need === undefined) continue;
    if (fork[need] === -1) {
      fork[need] = i;
      p.wants = null;
      if (fork[left(i)] === i && fork[right(i)] === i) {
        p.st = "eating";
        p.timer = 2 + Math.floor(rng() * 3);
        p.waited = 0;
      }
    } else p.wants = need;
  }
  const deadlock = ph.every((p, i) => p.st === "hungry" && p.wants !== null && fork[p.wants] !== i && fork[p.wants] !== -1 && fork.filter((f) => f === i).length === 1);
  return { ph, fork, seed: Math.floor(rng() * 2 ** 31), tick: t.tick + 1, deadlock };
}

const PH_COL: Record<PhState, string> = { thinking: C.faint, hungry: C.yellow, eating: C.green };
const CX = 210;
const CY = 190;
const R_PH = 130;
const R_FORK = 82;

const angle = (k: number) => ((-90 + k * 72) * Math.PI) / 180;

export function DiningPhilosophers() {
  const [strat, setStrat] = useState<Strategy>("naive");
  const [t, setT] = useState<Table>(() => initTable());
  const [running, setRunning] = useState(false);
  useInterval(running && !t.deadlock, 420, () => setT(tickTable(t, strat)));

  function allHungry() {
    setT({ ...t, ph: t.ph.map((p) => ({ ...p, st: "hungry" as PhState, timer: 0, wants: null, seated: false })), fork: t.fork.map(() => -1), deadlock: false });
    setRunning(true);
  }
  const totalMeals = t.ph.reduce((a, p) => a + p.meals, 0);
  const minMeals = Math.min(...t.ph.map((p) => p.meals));
  const maxMeals = Math.max(...t.ph.map((p) => p.meals));

  const story = t.deadlock
    ? strat === "naive"
      ? `Deadlock at tick ${t.tick}. Each philosopher holds the left fork and waits for the right one, which a neighbour holds: a circle of five. Nobody will ever eat again.`
      : "Deadlock."
    : t.tick === 0
      ? "Five philosophers think, then eat, again and again. Eating needs both forks beside them. Press Run, then 'Everyone gets hungry at once'."
      : strat === "naive"
        ? `Tick ${t.tick}: each takes the left fork, then the right. It usually works, which is why this bug is dangerous. Force the worst case with 'Everyone gets hungry at once'.`
        : strat === "ordered"
          ? `Tick ${t.tick}: everyone takes the LOWER-numbered fork first. So philosopher 4 reaches for fork 0 before fork 4. No circle can form: deadlock is impossible.`
          : `Tick ${t.tick}: a waiter (a semaphore that starts at 4) lets at most four try for forks. With five forks and four people, someone can always get two.`;

  return (
    <Figure
      title="The dining philosophers"
      caption="Grey = thinking, yellow = hungry, green = eating. A fork moved toward a philosopher is held by them. A dashed line means waiting for that fork. Try 'Everyone gets hungry at once' with each strategy."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              label="Strategy"
              value={strat}
              onChange={(v) => {
                setStrat(v);
                setT(initTable());
                setRunning(false);
              }}
              options={[
                { value: "naive", label: "Left, then right" },
                { value: "ordered", label: "Lower fork first" },
                { value: "waiter", label: "Waiter (≤ 4 seated)" },
              ]}
            />
            <div className="flex-1" />
            <Button variant="primary" onClick={() => setRunning(!running)} disabled={t.deadlock}>
              {running && !t.deadlock ? "Pause" : "Run"}
            </Button>
            <Button onClick={allHungry}>Everyone gets hungry at once</Button>
            <Button
              variant="ghost"
              onClick={() => {
                setT(initTable(newSeed()));
                setRunning(false);
              }}
            >
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Ticks" value={t.tick} />
            <Readout label="Meals eaten" value={totalMeals} color={C.green} />
            <Readout label="Fewest / most meals" value={`${minMeals} / ${maxMeals}`} />
            <Readout label="Status" value={t.deadlock ? "deadlocked" : running ? "running" : "paused"} color={t.deadlock ? C.red : undefined} />
          </Readouts>
        </div>
      }
    >
      <AnimStyles />
      <Narration>{story}</Narration>
      <div className="mt-3 grid items-center gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <svg viewBox="0 0 420 380" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label="Five philosophers around a table with five forks">
          <circle cx={CX} cy={CY} r={96} fill={t.deadlock ? "#fef2f2" : "#fafaf9"} stroke={t.deadlock ? C.red : "#e7e5e4"} strokeWidth={2} />
          {t.ph.map((p, i) =>
            p.wants !== null && p.st === "hungry" ? (
              <line
                key={`w${i}`}
                x1={CX + R_PH * Math.cos(angle(i)) * 0.78}
                y1={CY + R_PH * Math.sin(angle(i)) * 0.78}
                x2={CX + R_FORK * Math.cos(angle(p.wants - 0.5)) * 0.9}
                y2={CY + R_FORK * Math.sin(angle(p.wants - 0.5)) * 0.9}
                stroke={t.deadlock ? C.red : C.yellow}
                strokeWidth={2}
                strokeDasharray="5 4"
              />
            ) : null,
          )}
          {t.fork.map((owner, j) => {
            const base = angle(j - 0.5);
            const d = owner === -1 ? 0 : Math.atan2(Math.sin(angle(owner) - base), Math.cos(angle(owner) - base));
            const a = base + d * 0.55;
            const r = owner === -1 ? R_FORK : R_FORK + 14;
            const x = CX + r * Math.cos(a);
            const y = CY + r * Math.sin(a);
            const rot = (a * 180) / Math.PI + 90;
            return (
              <g key={j} style={{ transform: `translate(${x}px, ${y}px) rotate(${rot}deg)`, transition: "transform 350ms ease-in-out" }}>
                <rect x={-3} y={-20} width={6} height={40} rx={3} fill={owner === -1 ? C.muted : C.ink} />
                <rect x={-7} y={-22} width={14} height={8} rx={2} fill={owner === -1 ? C.muted : C.ink} />
                <text x={0} y={33} textAnchor="middle" fontSize={10} fill={C.muted} transform={`rotate(${-rot})`}>
                  f{j}
                </text>
              </g>
            );
          })}
          {t.ph.map((p, i) => {
            const x = CX + R_PH * Math.cos(angle(i));
            const y = CY + R_PH * Math.sin(angle(i));
            const col = PH_COL[p.st];
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={30} fill={col} fillOpacity={p.st === "thinking" ? 0.25 : 0.9} stroke={t.deadlock ? C.red : col} strokeWidth={2.5} style={{ transition: "fill 300ms" }} />
                <text x={x} y={y - 2} textAnchor="middle" fontSize={14} fontWeight={700} fill={p.st === "thinking" ? C.text : "#fff"}>
                  P{i}
                </text>
                <text x={x} y={y + 13} textAnchor="middle" fontSize={9.5} fontWeight={600} fill={p.st === "thinking" ? C.muted : "#fff"}>
                  {p.st}
                </text>
                {strat === "waiter" && p.seated && <circle cx={x + 24} cy={y - 24} r={5} fill={C.violet} />}
              </g>
            );
          })}
        </svg>
        <div>
          <PanelTitle>Meals per philosopher</PanelTitle>
          <div className="space-y-1.5">
            {t.ph.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-7 font-mono text-[12px] font-semibold text-zinc-700">P{i}</span>
                <div className="h-4 min-w-0 flex-1 overflow-hidden rounded bg-zinc-100">
                  <div className="h-full rounded transition-[width] duration-300" style={{ width: `${(p.meals / Math.max(4, maxMeals)) * 100}%`, background: C.green }} />
                </div>
                <span className="w-6 text-right font-mono text-[12px] text-zinc-600">{p.meals}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-snug text-zinc-500">
            A fork order and a waiter both prevent deadlock. Neither promises fairness: one philosopher can stay unlucky for a long time. To stop
            starvation, serve in order of arrival, or pass the fork straight to whoever waits.
          </p>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Producer–consumer with semaphores.
// ------------------------------------------------------------------

type PcSt = {
  buf: (number | null)[];
  inP: number;
  outP: number;
  count: number;
  next: number;
  pTimer: number;
  cTimer: number;
  pBlocked: boolean;
  cBlocked: boolean;
  produced: number;
  consumed: number;
  pBlockedTicks: number;
  cBlockedTicks: number;
  ticks: number;
  lastIn: number | null;
  lastOut: number | null;
};

const initPc = (n: number): PcSt => ({
  buf: Array.from({ length: n }, () => null),
  inP: 0,
  outP: 0,
  count: 0,
  next: 1,
  pTimer: 1,
  cTimer: 3,
  pBlocked: false,
  cBlocked: false,
  produced: 0,
  consumed: 0,
  pBlockedTicks: 0,
  cBlockedTicks: 0,
  ticks: 0,
  lastIn: null,
  lastOut: null,
});

function pcTick(s: PcSt, pPeriod: number, cPeriod: number): PcSt {
  const n = s.buf.length;
  const buf = s.buf.slice();
  let { inP, outP, count, next, pTimer, cTimer, pBlocked, cBlocked, produced, consumed, pBlockedTicks, cBlockedTicks } = s;
  let lastIn: number | null = null;
  let lastOut: number | null = null;

  // consumer: wait(full); wait(mutex); take; signal(mutex); signal(empty); consume
  if (!cBlocked) cTimer -= 1;
  if (cBlocked || cTimer <= 0) {
    if (count > 0) {
      lastOut = outP;
      buf[outP] = null;
      outP = (outP + 1) % n;
      count -= 1;
      consumed += 1;
      cBlocked = false;
      cTimer = cPeriod;
    } else {
      cBlocked = true;
      cBlockedTicks += 1;
    }
  }
  // producer: produce an item, then wait(empty); wait(mutex); put; signal(mutex); signal(full)
  if (!pBlocked) pTimer -= 1;
  if (pBlocked || pTimer <= 0) {
    if (count < n) {
      buf[inP] = next;
      lastIn = inP;
      inP = (inP + 1) % n;
      count += 1;
      next += 1;
      produced += 1;
      pBlocked = false;
      pTimer = pPeriod;
    } else {
      pBlocked = true;
      pBlockedTicks += 1;
    }
  }
  return { buf, inP, outP, count, next, pTimer, cTimer, pBlocked, cBlocked, produced, consumed, pBlockedTicks, cBlockedTicks, ticks: s.ticks + 1, lastIn, lastOut };
}

function Sem({ name, value, color, hint }: { name: string; value: number; color: string; hint: string }) {
  return (
    <div className="rounded-xl bg-white px-3 py-2 text-center ring-1 ring-zinc-200">
      <div className="font-mono text-[11px] font-semibold" style={{ color }}>
        {name}
      </div>
      <div key={value} className="pi-pop font-mono text-2xl font-bold text-zinc-900">
        {value}
      </div>
      <div className="text-[10.5px] text-zinc-500">{hint}</div>
    </div>
  );
}

export function ProducerConsumer() {
  const [size, setSize] = useState(4);
  const [pPeriod, setPP] = useState(2);
  const [cPeriod, setCP] = useState(3);
  const [s, setS] = useState<PcSt>(() => initPc(4));
  const [running, setRunning] = useState(false);
  useInterval(running, 450, () => setS(pcTick(s, pPeriod, cPeriod)));

  const story =
    s.ticks === 0
      ? "The producer makes an item every few ticks and puts it in a buffer of fixed size. The consumer takes items out. Press Run, then make one side faster."
      : s.pBlocked
        ? "Buffer full: empty = 0, so wait(empty) puts the producer to sleep. It wakes when the consumer takes an item and calls signal(empty). Nothing overflows."
        : s.cBlocked && s.count > 0
          ? "The producer called signal(full), so the consumer wakes up. It takes the item on the next tick."
          : s.cBlocked
          ? "The consumer found nothing (full was 0), so wait(full) put it to sleep. It wakes when the producer calls signal(full). It never reads an empty slot."
          : `Both sides running. Here empty + full = ${size}, the buffer size, after every tick.`;

  return (
    <Figure
      title="Producer and consumer with a buffer of fixed size"
      caption={
        <>
          <code>empty</code> counts free slots, and the producer waits on it. <code>full</code> counts items, and the consumer waits on it. A mutex
          guards the buffer. Make the producer faster than the consumer, then the reverse.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider
              label="Buffer size"
              value={size}
              min={1}
              max={8}
              step={1}
              onChange={(v) => {
                setSize(v);
                setS(initPc(v));
              }}
            />
            <Slider label="Producer: one item every" value={pPeriod} min={1} max={6} step={1} onChange={setPP} format={(v) => `${v} tick${v > 1 ? "s" : ""}`} />
            <Slider label="Consumer: one item every" value={cPeriod} min={1} max={6} step={1} onChange={setCP} format={(v) => `${v} tick${v > 1 ? "s" : ""}`} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={() => setRunning(!running)}>
              {running ? "Pause" : "Run"}
            </Button>
            <Button onClick={() => setS(pcTick(s, pPeriod, cPeriod))} disabled={running}>
              Tick
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setS(initPc(size));
                setRunning(false);
              }}
            >
              Reset
            </Button>
            <div className="flex-1" />
            <span className="text-[12.5px] text-zinc-600">
              produced <strong>{s.produced}</strong> · consumed <strong>{s.consumed}</strong>
            </span>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 grid items-center gap-4 md:grid-cols-[8rem_minmax(0,1fr)_8rem]">
        <div className={`rounded-xl border-2 p-3 text-center transition-colors ${s.pBlocked ? "border-red-300 bg-red-50" : "border-sky-300 bg-sky-50"}`}>
          <div className="text-[13px] font-semibold text-sky-800">Producer</div>
          <div className="mt-1 text-[11.5px] text-zinc-600">{s.pBlocked ? "sleeping in wait(empty)" : "producing…"}</div>
          <div className="mt-1 font-mono text-[11px] text-zinc-500">blocked {s.ticks ? Math.round((s.pBlockedTicks / s.ticks) * 100) : 0}% of ticks</div>
        </div>
        <div>
          <div className="flex justify-center gap-1 sm:gap-1.5">
            {s.buf.map((v, i) => (
              <div key={i} className="flex min-w-0 max-w-11 flex-1 flex-col items-center gap-1">
                <div className="h-4 font-mono text-[10px] whitespace-nowrap font-semibold text-sky-700">{s.inP === i ? "in ↓" : ""}</div>
                <div
                  className="flex h-11 w-full items-center justify-center rounded-lg font-mono text-[12px] font-bold ring-1 transition-colors duration-300 sm:text-[13px]"
                  style={{ background: v === null ? "#fafafa" : C.violet, color: v === null ? C.faint : "#fff", boxShadow: s.lastOut === i ? `0 0 0 2px ${C.orange}` : undefined }}
                >
                  <span key={v ?? `e${s.ticks}`} className={v !== null && s.lastIn === i ? "pi-pop" : ""}>
                    {v === null ? "·" : `#${v}`}
                  </span>
                </div>
                <div className="h-4 font-mono text-[10px] whitespace-nowrap font-semibold text-orange-600">{s.outP === i ? "out ↑" : ""}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Sem name="empty" value={size - s.count} color={C.blue} hint="free slots" />
            <Sem name="full" value={s.count} color={C.violet} hint="items ready" />
            <Sem name="mutex" value={1} color={C.muted} hint="buffer lock" />
          </div>
        </div>
        <div className={`rounded-xl border-2 p-3 text-center transition-colors ${s.cBlocked ? "border-red-300 bg-red-50" : "border-orange-300 bg-orange-50"}`}>
          <div className="text-[13px] font-semibold text-orange-800">Consumer</div>
          <div className="mt-1 text-[11.5px] text-zinc-600">{s.cBlocked ? (s.count > 0 ? "waking up…" : "sleeping in wait(full)") : "consuming…"}</div>
          <div className="mt-1 font-mono text-[11px] text-zinc-500">blocked {s.ticks ? Math.round((s.cBlockedTicks / s.ticks) * 100) : 0}% of ticks</div>
        </div>
      </div>
    </Figure>
  );
}
