"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { choices, pick, PracticeDrill, ri, type Rng } from "@/components/viz/drill";
import { fmt } from "@/lib/format";

/* ---------- shared helpers ---------- */

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const EMPTY = "#e5e7eb";

function usePlayback(days: number) {
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const cur = Math.min(day, days);
  const running = playing && cur < days;
  useInterval(running, 650, () => setDay((d) => Math.min(days, d + 1)));
  return {
    day: cur,
    days,
    running,
    next: () => {
      setPlaying(false);
      setDay(Math.min(days, cur + 1));
    },
    prev: () => {
      setPlaying(false);
      setDay(Math.max(0, cur - 1));
    },
    reset: () => {
      setPlaying(false);
      setDay(0);
    },
    toggle: () => {
      if (cur >= days) {
        setDay(0);
        setPlaying(true);
      } else {
        setPlaying(!running);
      }
    },
  };
}

function DayControls({ pb }: { pb: ReturnType<typeof usePlayback> }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={pb.prev} variant="secondary" size="sm" disabled={pb.day === 0}>
        Back
      </Button>
      <Button onClick={pb.toggle} variant="primary" size="sm">
        {pb.running ? "Pause" : pb.day >= pb.days ? "Replay" : "Play"}
      </Button>
      <Button onClick={pb.next} variant="secondary" size="sm" disabled={pb.day >= pb.days}>
        Next day
      </Button>
      <Button onClick={pb.reset} variant="ghost" size="sm">
        Reset
      </Button>
      <span className="text-sm text-slate-600">
        Day {pb.day} of {pb.days}
      </span>
    </div>
  );
}

/** One cell per work unit. owners: 0 = not done, 1 = A, 2 = B. */
function Strip({ owners, label }: { owners: number[]; label: string }) {
  const L = owners.length;
  const cols = Math.min(L, 40);
  return (
    <div
      className="grid gap-px rounded-lg bg-white p-1 ring-1 ring-slate-200"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      role="img"
      aria-label={label}
    >
      {owners.map((o, k) => (
        <div key={k} className="h-4 rounded-[2px]" style={{ backgroundColor: o === 1 ? C.blue : o === 2 ? C.orange : EMPTY }} />
      ))}
    </div>
  );
}

function StripLegend() {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-slate-600">
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: C.blue }} /> done by A
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: C.orange }} /> done by B
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: EMPTY }} /> still to do
      </span>
    </div>
  );
}

function timeText(L: number, s: number): string {
  const whole = Math.floor(L / s);
  const rem = L - whole * s;
  if (rem === 0) return `${whole} days`;
  const g = gcd(rem, s);
  const frac = `${rem / g}/${s / g}`;
  return whole === 0 ? `${frac} day` : `${whole} and ${frac} days`;
}

/* ---------- 1. LCM-units method ---------- */

export function LcmUnitsFigure() {
  const [A, setA] = useState(12);
  const [B, setB] = useState(18);
  const L = lcm(A, B);
  const a = L / A;
  const b = L / B;
  const s = a + b;
  const days = Math.ceil(L / s);
  const pb = usePlayback(days);
  const done = Math.min(L, pb.day * s);
  const owners: number[] = [];
  for (let k = 0; k < L; k++) {
    owners.push(k >= done ? 0 : k % s < a ? 1 : 2);
  }
  const finished = done >= L;
  const lastDay = pb.day > 0 && pb.day === days;
  const usedLast = L - (days - 1) * s;
  return (
    <Figure
      title="Total work = LCM units. Who fills how many cells each day?"
      caption="Change the days A and B need alone. The strip has one cell per unit of work. Press Play and watch both workers fill it."
      controls={
        <ControlGrid cols={2}>
          <Slider
            label="A alone (days)"
            value={A}
            min={2}
            max={20}
            step={1}
            onChange={(v) => {
              setA(v);
              pb.reset();
            }}
          />
          <Slider
            label="B alone (days)"
            value={B}
            min={2}
            max={20}
            step={1}
            onChange={(v) => {
              setB(v);
              pb.reset();
            }}
          />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Total work" value={`${L} units`} sub={`LCM of ${A} and ${B}`} />
        <Readout label="A per day" value={`${a} units`} color={C.blue} sub={`${L} ÷ ${A}`} />
        <Readout label="B per day" value={`${b} units`} color={C.orange} sub={`${L} ÷ ${B}`} />
        <Readout label="Together" value={`${s} per day`} sub={`${a} + ${b}`} />
      </Readouts>
      <Strip owners={owners} label={`Work strip with ${L} cells, ${done} filled`} />
      <StripLegend />
      <DayControls pb={pb} />
      <Narration>
        {pb.day === 0
          ? `Nothing done yet. Each day A adds ${a} cells and B adds ${b} cells.`
          : finished
            ? lastDay && usedLast < s
              ? `Day ${pb.day}: only ${usedLast} cells were left, so the last day is partly used. Total time = ${L} ÷ ${s} = ${fmt(L / s, 2)} days (${timeText(L, s)}).`
              : `All ${L} cells are full after ${pb.day} days. Total time = ${L} ÷ ${s} = ${timeText(L, s)}.`
            : `After day ${pb.day}: ${done} of ${L} cells filled. ${L - done} cells to go.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 2. Pipes and cisterns ---------- */

type Sim = { level: number; hours: number };

export function PipesFigure() {
  const [p1, setP1] = useState(6);
  const [p2, setP2] = useState(10);
  const [q, setQ] = useState(15);
  const [on1, setOn1] = useState(true);
  const [on2, setOn2] = useState(false);
  const [on3, setOn3] = useState(true);
  const [running, setRunning] = useState(false);
  const [sim, setSim] = useState<Sim>({ level: 0, hours: 0 });

  const L = lcm(lcm(p1, p2), q);
  const u1 = on1 ? L / p1 : 0;
  const u2 = on2 ? L / p2 : 0;
  const u3 = on3 ? L / q : 0;
  const net = u1 + u2 - u3;
  const rate = net / L; // fraction of tank per hour

  useAnimationFrame(running, (dt) => {
    setSim((s) => {
      const level = Math.min(1, Math.max(0, s.level + rate * dt * 3));
      return { level, hours: s.hours + dt * 3 };
    });
  });

  const level = r3(sim.level);
  const surface = r3(210 - level * 140);
  const full = level >= 0.999;
  const fillAll = net > 0 ? L / net : null;
  const remaining = net > 0 ? ((1 - level) * L) / net : null;

  const pipeColor = (on: boolean, c: string) => (on ? c : "#cbd5e1");
  return (
    <Figure
      title="Fill the tank: two inlet pipes and one leak"
      caption="Switch pipes on and off, change their times, then press Run. Inlets add units each hour, the leak takes units away."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Slider label="Pipe 1 fills in (h)" value={p1} min={2} max={30} step={1} onChange={setP1} />
            <Slider label="Pipe 2 fills in (h)" value={p2} min={2} max={30} step={1} onChange={setP2} />
            <Slider label="Leak empties in (h)" value={q} min={2} max={30} step={1} onChange={setQ} />
          </ControlGrid>
          <div className="flex flex-wrap gap-4">
            <Toggle label="Pipe 1 open" checked={on1} onChange={setOn1} />
            <Toggle label="Pipe 2 open" checked={on2} onChange={setOn2} />
            <Toggle label="Leak open" checked={on3} onChange={setOn3} />
          </div>
        </div>
      }
    >
      <svg viewBox="0 0 360 230" className="mx-auto w-full max-w-md" role="img" aria-label={`Tank ${Math.round(level * 100)} percent full`}>
        <path d="M30 40 H160 V72" fill="none" stroke={pipeColor(on1, C.blue)} strokeWidth={10} strokeLinejoin="round" />
        <path d="M330 40 H200 V72" fill="none" stroke={pipeColor(on2, C.green)} strokeWidth={10} strokeLinejoin="round" />
        <path d="M230 190 H335" fill="none" stroke={pipeColor(on3, C.red)} strokeWidth={10} />
        {on1 && level < 1 ? <line x1={160} y1={72} x2={160} y2={surface} stroke={C.blue} strokeWidth={3} strokeDasharray="4 4" /> : null}
        {on2 && level < 1 ? <line x1={200} y1={72} x2={200} y2={surface} stroke={C.green} strokeWidth={3} strokeDasharray="4 4" /> : null}
        <rect x={130} y={surface} width={100} height={r3(level * 140)} fill={C.aqua} opacity={0.65} />
        <rect x={130} y={70} width={100} height={140} fill="none" stroke="#334155" strokeWidth={3} rx={4} />
        <text x={34} y={30} fontSize={12} fill={on1 ? C.blue : "#94a3b8"}>{`Pipe 1: +${u1}/h`}</text>
        <text x={326} y={30} fontSize={12} textAnchor="end" fill={on2 ? C.green : "#94a3b8"}>{`Pipe 2: +${u2}/h`}</text>
        <text x={332} y={212} fontSize={12} textAnchor="end" fill={on3 ? C.red : "#94a3b8"}>{`Leak: -${u3}/h`}</text>
        <text x={180} y={146} fontSize={16} fontWeight={700} textAnchor="middle" fill="#0f172a">{`${Math.round(level * 100)}%`}</text>
        <text x={180} y={224} fontSize={11} textAnchor="middle" fill="#64748b">{`Tank = ${L} units`}</text>
      </svg>
      <Readouts cols={4}>
        <Readout label="Tank size" value={`${L} units`} sub="LCM of the three times" />
        <Readout label="Net per hour" value={`${net > 0 ? "+" : ""}${net} units`} color={net > 0 ? C.green : net < 0 ? C.red : C.muted} sub={`${u1} + ${u2} - ${u3}`} />
        <Readout label="Fill time from empty" value={fillAll === null ? "never" : `${fmt(fillAll, 2)} h`} color={fillAll === null ? C.red : undefined} sub={fillAll === null ? "net is zero or negative" : `${L} ÷ ${net}`} />
        <Readout label="Clock" value={`${fmt(sim.hours, 1)} h`} sub={full ? "tank is full" : remaining !== null ? `${fmt(remaining, 1)} h to full` : "not filling"} />
      </Readouts>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setRunning(!running)} variant="primary" size="sm">
          {running ? "Pause" : "Run"}
        </Button>
        <Button
          onClick={() => {
            setRunning(false);
            setSim({ level: 0, hours: 0 });
          }}
          variant="secondary"
          size="sm"
        >
          Empty the tank
        </Button>
        <Button onClick={() => setSim({ level: 1, hours: 0 })} variant="ghost" size="sm">
          Fill it up
        </Button>
      </div>
      <Narration>
        {net > 0
          ? `Inlets bring ${u1 + u2} units an hour and the leak takes ${u3}. The tank gains ${net} units an hour, so it fills in ${L} ÷ ${net} = ${fmt(L / net, 2)} hours.`
          : net === 0
            ? "Inflow equals outflow. The level never changes: the tank never fills."
            : `The leak (${u3} units/h) is faster than the inflow (${u1 + u2} units/h). The tank loses ${-net} units an hour and can never fill. It empties in ${fmt(L / -net, 2)} hours from full.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 3. Man-days ---------- */

function Crew({ n, days, xs, rowH, color, label }: { n: number; days: number; xs: number; rowH: number; color: string; label: string }) {
  const h = r3(n * rowH + 4);
  const rows = Array.from({ length: n }, (_, i) => i);
  return (
    <svg viewBox={`0 0 340 ${h}`} className="w-full" role="img" aria-label={label}>
      {rows.map((i) => (
        <rect key={i} x={2} y={r3(2 + i * rowH)} width={r3(Math.max(1, days * xs))} height={r3(rowH - 1.5)} rx={2} fill={color} opacity={0.85} />
      ))}
    </svg>
  );
}

export function ManDaysFigure() {
  const [M1, setM1] = useState(12);
  const [D1, setD1] = useState(10);
  const [H1, setH1] = useState(8);
  const [M2, setM2] = useState(20);
  const [H2, setH2] = useState(8);
  const [W, setW] = useState(1);
  const D2 = (M1 * D1 * H1 * W) / (M2 * H2);
  const total1 = M1 * D1 * H1;
  const total2 = M2 * D2 * H2;
  const xs = 320 / Math.max(D1, D2, 1);
  const rowH = Math.min(9, 150 / Math.max(M1, M2));
  return (
    <Figure
      title="Men × days × hours stays fixed for the same work"
      caption="Each bar is one worker; its length is the days he works. Add workers and the bars get shorter. Make the job bigger and they get longer."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Slider label="Job 1: workers" value={M1} min={2} max={24} step={1} onChange={setM1} />
            <Slider label="Job 1: days" value={D1} min={2} max={30} step={1} onChange={setD1} />
            <Slider label="Job 2: workers" value={M2} min={1} max={48} step={1} onChange={setM2} />
          </ControlGrid>
          <ControlGrid cols={3}>
            <Segmented
              label="Job 1: hours a day"
              options={[
                { value: 6, label: "6" },
                { value: 8, label: "8" },
                { value: 10, label: "10" },
              ]}
              value={H1}
              onChange={setH1}
            />
            <Segmented
              label="Job 2: hours a day"
              options={[
                { value: 6, label: "6" },
                { value: 8, label: "8" },
                { value: 10, label: "10" },
              ]}
              value={H2}
              onChange={setH2}
            />
            <Segmented
              label="Job 2 work size"
              options={[
                { value: 0.5, label: "Half" },
                { value: 1, label: "Same" },
                { value: 2, label: "Double" },
              ]}
              value={W}
              onChange={setW}
            />
          </ControlGrid>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-xs font-medium text-slate-600">{`Job 1: ${M1} workers, ${D1} days`}</div>
          <Crew n={M1} days={D1} xs={xs} rowH={rowH} color={C.blue} label={`${M1} workers each working ${D1} days`} />
        </div>
        <div>
          <div className="mb-1 text-xs font-medium text-slate-600">{`Job 2: ${M2} workers, ${fmt(D2, 2)} days`}</div>
          <Crew n={M2} days={D2} xs={xs} rowH={rowH} color={C.orange} label={`${M2} workers each working ${fmt(D2, 2)} days`} />
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Job 1 man-hours" value={`${total1}`} sub={`${M1} × ${D1} × ${H1}`} color={C.blue} />
        <Readout label="Job 2 man-hours" value={`${fmt(total2, 1)}`} sub={`${M2} × ${fmt(D2, 2)} × ${H2}`} color={C.orange} />
        <Readout label="Days for job 2" value={`${fmt(D2, 2)}`} sub={`${total1} × ${W} ÷ (${M2} × ${H2})`} />
      </Readouts>
      <Narration>
        {W === 1
          ? `Same work, so man-hours stay ${total1}. With ${M2} workers on ${H2} hours a day, days = ${total1} ÷ ${M2 * H2} = ${fmt(D2, 2)}.`
          : `The work is ${W === 2 ? "twice" : "half"} as big, so job 2 needs ${fmt(total2, 1)} man-hours. Days = ${fmt(total2, 1)} ÷ ${M2 * H2} = ${fmt(D2, 2)}.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 3b. Efficiency ---------- */

export function EfficiencyFigure() {
  const [k, setK] = useState(2);
  const [x, setX] = useState(12);
  const y = k * x;
  const t = (k * x) / (k + 1);
  const total = k * x;
  const bars = [
    { name: "A alone", days: x, color: C.blue },
    { name: "B alone", days: y, color: C.orange },
    { name: "Together", days: t, color: C.green },
  ];
  return (
    <Figure
      title={`A is ${k === 1 ? "as fast as" : `${k} times as fast as`} B`}
      caption="Efficiency ratio is the reverse of the time ratio. Pick how fast A is compared with B."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="A is ... times as fast as B"
            options={[
              { value: 1, label: "1" },
              { value: 2, label: "2" },
              { value: 3, label: "3" },
              { value: 4, label: "4" },
            ]}
            value={k}
            onChange={setK}
          />
          <Slider label="A alone takes (days)" value={x} min={2} max={30} step={1} onChange={setX} />
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        {bars.map((b) => (
          <div key={b.name} className="flex items-center gap-2 text-xs">
            <span className="w-16 shrink-0 text-slate-600">{b.name}</span>
            <div className="h-5 flex-1 rounded bg-slate-100">
              <div className="h-5 rounded" style={{ width: `${((b.days / y) * 100).toFixed(2)}%`, backgroundColor: b.color }} />
            </div>
            <span className="w-20 shrink-0 text-right font-medium text-slate-800">{`${fmt(b.days, 2)} days`}</span>
          </div>
        ))}
      </div>
      <Readouts cols={4}>
        <Readout label="A per day" value={`${k} units`} color={C.blue} />
        <Readout label="B per day" value="1 unit" color={C.orange} />
        <Readout label="Total work" value={`${total} units`} sub={`${k} × ${x}`} />
        <Readout label="Together" value={`${fmt(t, 2)} days`} color={C.green} sub={`${total} ÷ ${k + 1}`} />
      </Readouts>
      <Narration>{`Time ratio A : B = 1 : ${k}. Efficiency ratio A : B = ${k} : 1. Take B as 1 unit a day, A as ${k} units. B alone needs ${y} days, so the work is ${total} units.`}</Narration>
    </Figure>
  );
}

/* ---------- 4. Alternate days ---------- */

type DayStep = { who: 1 | 2; add: number; total: number };

function alternateTrace(a: number, b: number, L: number, firstA: boolean): DayStep[] {
  const out: DayStep[] = [];
  let total = 0;
  let day = 0;
  while (total < L && day < 2000) {
    const aTurn = (day % 2 === 0) === firstA;
    const rate = aTurn ? a : b;
    const add = Math.min(rate, L - total);
    total += add;
    out.push({ who: aTurn ? 1 : 2, add, total });
    day++;
  }
  return out;
}

export function AlternateFigure() {
  const [A, setA] = useState(12);
  const [B, setB] = useState(16);
  const [firstA, setFirstA] = useState(true);
  const L = lcm(A, B);
  const a = L / A;
  const b = L / B;
  const trace = alternateTrace(a, b, L, firstA);
  const days = trace.length;
  const pb = usePlayback(days);
  const owners: number[] = [];
  let k = 0;
  for (let d = 0; d < pb.day; d++) {
    for (let j = 0; j < trace[d].add; j++) {
      owners[k++] = trace[d].who;
    }
  }
  while (owners.length < L) owners.push(0);
  const last = trace[days - 1];
  const lastRate = last.who === 1 ? a : b;
  const exact = days - 1 + last.add / lastRate;
  const cur = pb.day > 0 ? trace[pb.day - 1] : null;
  return (
    <Figure
      title="A and B work on alternate days"
      caption="Only one person works each day. Step through and see why we first count a whole two-day cycle."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider
              label="A alone (days)"
              value={A}
              min={2}
              max={20}
              step={1}
              onChange={(v) => {
                setA(v);
                pb.reset();
              }}
            />
            <Slider
              label="B alone (days)"
              value={B}
              min={2}
              max={20}
              step={1}
              onChange={(v) => {
                setB(v);
                pb.reset();
              }}
            />
          </ControlGrid>
          <Segmented
            label="Who starts on day 1?"
            options={[
              { value: "A", label: "A starts" },
              { value: "B", label: "B starts" },
            ]}
            value={firstA ? "A" : "B"}
            onChange={(v) => {
              setFirstA(v === "A");
              pb.reset();
            }}
          />
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Total work" value={`${L} units`} />
        <Readout label="A / B per day" value={`${a} / ${b}`} sub="units" />
        <Readout label="Two-day cycle" value={`${a + b} units`} sub={`${a} + ${b}`} />
        <Readout label="Finishes at" value={`${fmt(exact, 2)} days`} color={C.green} sub={`day ${days} by ${last.who === 1 ? "A" : "B"}`} />
      </Readouts>
      <Strip owners={owners} label={`Work strip with ${L} cells, ${Math.min(L, cur ? cur.total : 0)} filled`} />
      <StripLegend />
      <DayControls pb={pb} />
      <Narration>
        {cur === null
          ? `Day 1 belongs to ${firstA ? "A" : "B"}. Every two days ${a + b} units get done.`
          : pb.day < days
            ? `Day ${pb.day}: ${cur.who === 1 ? "A" : "B"} adds ${cur.add} units. Total ${cur.total} of ${L}. ${Math.floor(cur.total / (a + b))} full two-day cycles done so far.`
            : `Day ${pb.day}: ${cur.who === 1 ? "A" : "B"} needs only ${cur.add} units, which is ${cur.add}/${lastRate} of a day. Total time = ${days - 1} + ${cur.add}/${lastRate} = ${fmt(exact, 2)} days.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 5. Practice drill ---------- */

const PAIRS: [number, number, number][] = [
  [10, 15, 6],
  [20, 30, 12],
  [12, 24, 8],
  [15, 30, 10],
  [30, 45, 18],
  [6, 12, 4],
  [8, 24, 6],
  [20, 60, 15],
  [12, 36, 9],
  [18, 36, 12],
  [24, 40, 15],
  [30, 60, 20],
];
const LEAKS: [number, number, number][] = [
  [6, 9, 18],
  [4, 12, 6],
  [10, 15, 30],
  [8, 12, 24],
  [12, 18, 36],
  [6, 8, 24],
  [15, 20, 60],
  [12, 16, 48],
  [9, 12, 36],
  [6, 12, 12],
];
const LEAVE_PAIRS: [number, number][] = [
  [12, 18],
  [20, 30],
  [10, 15],
  [15, 30],
  [12, 24],
  [24, 36],
  [30, 45],
  [20, 60],
];

function genTogether(rng: Rng) {
  const [x, y, t] = pick(rng, PAIRS);
  const c = choices(rng, t, [(x + y) / 2, t + 2, x - t, t - 1, y - x]);
  return {
    prompt: `A can do a job in ${x} days and B in ${y} days. Working together, in how many days do they finish it?`,
    options: c.options,
    answer: c.answer,
    solution: `Total work = LCM(${x}, ${y}) = ${(x * y) / gcd(x, y)} units. A does ${(x * y) / gcd(x, y) / x} a day, B does ${(x * y) / gcd(x, y) / y} a day, together ${(x * y) / gcd(x, y) / x + (x * y) / gcd(x, y) / y} a day. Days = ${(x * y) / gcd(x, y)} ÷ ${(x * y) / gcd(x, y) / x + (x * y) / gcd(x, y) / y} = ${t}.`,
    shortcut: `Two workers: (x × y) ÷ (x + y) = ${x * y} ÷ ${x + y} = ${t}.`,
  };
}

function genLeaves(rng: Rng) {
  const [x, y] = pick(rng, LEAVE_PAIRS);
  const L = lcm(x, y);
  const a = L / x;
  const b = L / y;
  const ks: number[] = [];
  for (let k = 1; k * (a + b) < L; k++) {
    if ((L - k * (a + b)) % b === 0) ks.push(k);
  }
  const k = pick(rng, ks);
  const rest = (L - k * (a + b)) / b;
  const total = k + rest;
  const c = choices(rng, total, [rest, k + Math.round((L - k * (a + b)) / a), x - k, total + 2, total - 1]);
  return {
    prompt: `A alone can finish a job in ${x} days, B alone in ${y} days. They start together, but A leaves after ${k} days. In how many days from the start is the job finished?`,
    options: c.options,
    answer: c.answer,
    solution: `Total = ${L} units. A: ${a} a day, B: ${b} a day. In ${k} days together: ${k} × ${a + b} = ${k * (a + b)} units. Left: ${L - k * (a + b)} units. B alone: ${L - k * (a + b)} ÷ ${b} = ${rest} days. Total = ${k} + ${rest} = ${total} days.`,
    shortcut: "Count the work done together first, then give the rest to the one who stays.",
  };
}

function genLeak(rng: Rng) {
  const [p, q, t] = pick(rng, LEAKS);
  const c = choices(rng, t, [q - p, (p + q) / 2, p + q, t / 2, t + p]);
  return {
    prompt: `A pipe fills a tank in ${p} hours. A leak at the bottom can empty the full tank in ${q} hours. If both work together, in how many hours is the empty tank filled?`,
    options: c.options,
    answer: c.answer,
    solution: `Tank = LCM(${p}, ${q}) = ${lcm(p, q)} units. Pipe: +${lcm(p, q) / p} a hour. Leak: -${lcm(p, q) / q} a hour. Net = ${lcm(p, q) / p - lcm(p, q) / q} a hour. Time = ${lcm(p, q)} ÷ ${lcm(p, q) / p - lcm(p, q) / q} = ${t} hours.`,
    shortcut: `Pipe and leak: (p × q) ÷ (q - p) = ${p * q} ÷ ${q - p} = ${t}.`,
  };
}

function genManDays(rng: Rng) {
  const M1 = pick(rng, [6, 8, 10, 12, 15, 20, 24]);
  const D1 = pick(rng, [6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30]);
  const total = M1 * D1;
  const opts: number[] = [];
  for (let m = 2; m <= 60; m++) {
    if (total % m === 0 && m !== M1) opts.push(m);
  }
  const M2 = pick(rng, opts);
  const D2 = total / M2;
  const c = choices(rng, D2, [Math.round((D1 * M2) / M1), D1 - (M2 - M1), D2 + 3, D2 - 2, D1 + M2 - M1]);
  return {
    prompt: `${M1} workers can finish a job in ${D1} days. How many days will ${M2} workers (same speed) need for the same job?`,
    options: c.options,
    answer: c.answer,
    solution: `Total work = ${M1} × ${D1} = ${total} man-days. Days for ${M2} workers = ${total} ÷ ${M2} = ${D2}.`,
    shortcut: "More workers, fewer days: multiply across, M1 × D1 = M2 × D2.",
  };
}

function genEfficiency(rng: Rng) {
  const k = pick(rng, [2, 3, 4]);
  const m = ri(rng, 1, 6);
  const x = (k + 1) * m;
  const t = k * m;
  const c = choices(rng, t, [x - m, x / 2 + m, k * x, (x + k * x) / 2, t + 1, t + 2]);
  return {
    prompt: `A is ${k} times as efficient as B. A alone can finish a job in ${x} days. In how many days will A and B together finish it?`,
    options: c.options,
    answer: c.answer,
    solution: `Efficiency A : B = ${k} : 1, so time A : B = 1 : ${k}. B alone takes ${k} × ${x} = ${k * x} days. Take B = 1 unit a day: total work = ${k * x} units. Together: ${k + 1} units a day. Days = ${k * x} ÷ ${k + 1} = ${t}.`,
    shortcut: `Together: (${k} × ${x}) ÷ (${k} + 1) = ${t}.`,
  };
}

function genTimeWork(rng: Rng) {
  const g = pick(rng, [genTogether, genLeaves, genLeak, genManDays, genEfficiency]);
  return g(rng);
}

export function TimeWorkDrill() {
  return <PracticeDrill generate={genTimeWork} title="Time and work drill" caption="Ten mixed questions. Try each in under 40 seconds." />;
}
