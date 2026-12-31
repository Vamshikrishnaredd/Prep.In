"use client";

import { useRef, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { exponential, mulberry32, newSeed, type Rng } from "@/lib/rng";
import { fmt } from "@/lib/format";
import {
  ArchCanvas,
  Chip,
  Spark,
  advanceFlights,
  flightsToPackets,
  useAutoPlay,
  type ArchEdge,
  type ArchNode,
  type Flight,
  type Packet,
} from "./_shared-b";

function PlayButton({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <Button onClick={onClick} variant="primary" className="w-24">
      {on ? "Pause" : "Play"}
    </Button>
  );
}

// ==================================================================
// 1. Producer → queue → consumers: backlog, utilization, back-pressure
// ==================================================================

const QCAP = 12;
const MAXC = 6;
const QSHOW = 13;
type BackMode = "unbounded" | "reject" | "block";
type QF = Flight<{ kind: "in" | "out" | "bounce"; c: number }>;
type Worker = { busy: boolean; incoming: boolean; left: number; dur: number; done: number };
type QSim = {
  nextArrival: number;
  burst: number;
  burstAcc: number;
  waiting: number;
  flights: QF[];
  queue: number[];
  workers: Worker[];
  processed: number;
  rejected: number;
  nextId: number;
  rr: number;
  history: number[];
  sampleAcc: number;
};

function initQSim(): QSim {
  return {
    nextArrival: 0.3,
    burst: 0,
    burstAcc: 0,
    waiting: 0,
    flights: [],
    queue: [],
    workers: Array.from({ length: MAXC }, () => ({ busy: false, incoming: false, left: 0, dur: 1, done: 0 })),
    processed: 0,
    rejected: 0,
    nextId: 1,
    rr: 0,
    history: [0],
    sampleAcc: 0,
  };
}

function stepQ(s: QSim, dt: number, lambda: number, consumers: number, svc: number, mode: BackMode, rng: Rng): QSim {
  const { moving, arrived } = advanceFlights(s.flights, dt);
  const flights = moving;
  const queue = s.queue.slice();
  const workers = s.workers.map((w) => ({ ...w }));
  let { nextArrival, burst, burstAcc, waiting, processed, rejected, nextId, rr, sampleAcc } = s;

  for (const f of arrived) {
    if (f.payload.kind === "in") {
      if (mode === "reject" && queue.length >= QCAP) {
        rejected++;
        flights.push({ id: f.id, from: "queue", to: "prod", t: 0, dur: 0.55, color: C.red, shape: "square", r: 5, payload: { kind: "bounce", c: -1 } });
      } else queue.push(f.id);
    } else if (f.payload.kind === "out") {
      const w = workers[f.payload.c];
      w.incoming = false;
      // It can land a moment before the last message is finished: finish that one first.
      let rest = 0;
      if (w.busy) {
        rest = Math.max(0, w.left);
        w.done++;
        processed++;
      }
      w.busy = true;
      w.dur = svc * (0.75 + 0.5 * rng());
      w.left = w.dur + rest;
    }
  }

  // Producer: Poisson arrivals at rate λ, plus any burst the user asked for.
  let emit = 0;
  if (lambda > 0) {
    nextArrival -= dt;
    while (nextArrival <= 0) {
      emit++;
      nextArrival += exponential(rng, lambda);
    }
  }
  if (burst > 0) {
    burstAcc += dt;
    while (burst > 0 && burstAcc >= 0.06) {
      burstAcc -= 0.06;
      burst--;
      emit++;
    }
  } else burstAcc = 0;

  if (mode === "block") {
    // Back-pressure: the producer may only send while the queue has room.
    waiting += emit;
    emit = 0;
    let inflight = flights.filter((f) => f.payload.kind === "in").length;
    while (waiting > 0 && queue.length + inflight < QCAP) {
      waiting--;
      inflight++;
      emit++;
    }
  } else waiting = 0;

  for (let k = 0; k < emit; k++) {
    flights.push({ id: nextId++, from: "prod", to: "queue", t: -k * 0.25, dur: 0.55, color: C.blue, shape: "square", r: 5, payload: { kind: "in", c: -1 } });
  }

  for (const w of workers) {
    if (!w.busy) continue;
    w.left -= dt;
    if (w.left <= 0) {
      w.busy = false;
      w.done++;
      processed++;
    }
  }
  // The next message sets off just before a consumer is free, so flying across the screen costs no working time.
  const fly = Math.min(0.4, svc * 0.5);
  for (let k = 0; k < consumers && queue.length > 0; k++) {
    const i = (rr + k) % consumers;
    const w = workers[i];
    if (!w.incoming && (!w.busy || w.left <= fly)) {
      const id = queue.shift() as number;
      w.incoming = true;
      flights.push({ id, from: "queue", to: `c${i}`, t: 0, dur: fly, color: C.blue, shape: "square", r: 5, payload: { kind: "out", c: i } });
      rr = (i + 1) % consumers;
    }
  }

  let history = s.history;
  sampleAcc += dt;
  if (sampleAcc >= 0.25) {
    sampleAcc -= 0.25;
    history = [...s.history, queue.length].slice(-120);
  }

  return { nextArrival, burst, burstAcc, waiting, flights, queue, workers, processed, rejected, nextId, rr, history, sampleAcc };
}

export function QueueBacklog() {
  const [lambda, setLambda] = useState(2.6);
  const [consumers, setConsumers] = useState(2);
  const [svc, setSvc] = useState(1);
  const [mode, setMode] = useState<BackMode>("unbounded");
  const [sim, setSim] = useState<QSim>(initQSim);
  const [rng] = useState(() => mulberry32(42));
  const box = useRef<HTMLDivElement>(null);
  const { running, on, toggle } = useAutoPlay(box);

  useAnimationFrame(running, (dt) => setSim(stepQ(sim, dt, lambda, consumers, svc, mode, rng)));

  const mu = 1 / svc;
  const capacity = consumers * mu;
  const rho = lambda / capacity;
  const depth = sim.queue.length;
  const waitS = depth / capacity;
  const blocked = mode === "block" && sim.waiting > 0;

  const H = 300;
  const spacing = Math.min(52, 236 / consumers);
  const cy = (i: number) => H / 2 + (i - (consumers - 1) / 2) * spacing;
  const QX = 330;
  const QW = 250;

  const nodes: ArchNode[] = [
    {
      id: "prod",
      x: 82,
      y: H / 2,
      w: 124,
      label: "Producer",
      sub: blocked ? "must wait" : `λ = ${fmt(lambda, 1)} msg/s`,
      kind: "service",
      color: C.blue,
      tone: blocked ? "warn" : "normal",
      badge: blocked ? `${sim.waiting} waiting` : undefined,
      badgeColor: C.yellow,
    },
    {
      id: "queue",
      x: QX,
      y: H / 2,
      w: QW,
      h: 40,
      kind: "queue",
      label: "Queue",
      sub: mode === "unbounded" ? `depth ${depth}` : `depth ${depth} / ${QCAP}`,
      color: depth > QCAP ? C.red : C.blue,
      tone: mode !== "unbounded" && depth >= QCAP ? "bad" : "normal",
    },
    ...Array.from({ length: consumers }, (_, i): ArchNode => {
      const w = sim.workers[i];
      return {
        id: `c${i}`,
        x: 628,
        y: cy(i),
        w: 140,
        h: Math.min(40, spacing - 8),
        label: `Consumer ${i + 1}`,
        sub: consumers <= 4 ? (w.busy ? "processing…" : "idle") : undefined,
        kind: "worker",
        color: C.aqua,
        tone: w.busy ? "active" : "normal",
        level: w.busy ? Math.max(0, 1 - w.left / w.dur) : 0,
        badge: w.done ? `✓${w.done}` : undefined,
        badgeColor: C.green,
      };
    }),
  ];
  const edges: ArchEdge[] = [
    { from: "prod", to: "queue", tone: blocked ? "dim" : "normal" },
    ...Array.from({ length: consumers }, (_, i): ArchEdge => ({ from: "queue", to: `c${i}`, tone: sim.workers[i].busy ? "active" : "normal", color: C.aqua })),
  ];
  const valid = new Set(nodes.map((n) => n.id));
  const packets = flightsToPackets(sim.flights.filter((f) => valid.has(f.to) && valid.has(f.from)));

  const verdict =
    Math.abs(lambda - capacity) < 0.05
      ? "Messages come in exactly as fast as the consumers can work, with nothing to spare. Random clumps make the line long, and it has no spare time to shrink. Add a consumer or slow the producer."
      : rho >= 1
      ? mode === "unbounded"
        ? `Too much work: ${fmt(lambda, 1)} msg/s come in, but the consumers can do only ${fmt(capacity, 1)} msg/s. The backlog grows by about ${fmt(lambda - capacity, 1)} every second. A bigger queue only delays the trouble. Add consumers or slow the producer.`
        : mode === "reject"
          ? `Too much work, but the queue holds at most ${QCAP}. When it is full, the broker rejects new messages (red). The producer must retry later or drop them. Memory use stays limited.`
          : `Too much work, so the full queue pushes back. The producer waits until there is room, and slows to the consumers' ${fmt(capacity, 1)} msg/s. That is back-pressure: the slowness travels back to the sender.`
      : rho > 0.85
        ? `Utilization ρ = ${fmt(rho, 2)}: there is enough capacity, but random clumps of messages make the line long and jumpy. In simple models the wait grows like ρ / (1 − ρ), so it shoots up near 1. Stay well below 1.`
        : `Utilization ρ = ${fmt(rho, 2)}: the consumers keep up. The queue is usually near empty. Press Burst: the queue holds the extra messages, and the consumers clear them at their own pace.`;

  return (
    <Figure
      title="Producer, queue, consumers: watch the backlog"
      caption={
        <>
          Each square is a message. The producer sends λ messages a second, at random moments. Each consumer does about 1 ÷ (processing time) a second. If
          more comes in than can be done, a queue with no limit keeps growing. Try a third consumer, press <strong>Burst</strong>, then change what a
          full queue does.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider
              label="Messages sent (λ)"
              value={lambda}
              min={0}
              max={10}
              step={0.1}
              onChange={(v) => {
                setLambda(v);
                if (v > 0) setSim({ ...sim, nextArrival: exponential(rng, v) });
              }}
              format={(v) => `${fmt(v, 1)} msg/s`}
            />
            <Slider label="Consumers" value={consumers} min={1} max={MAXC} step={1} onChange={setConsumers} format={(v) => String(v)} />
            <Slider label="Time per message" value={svc} min={0.2} max={2} step={0.05} onChange={setSvc} format={(v) => `${fmt(v * 1000, 0)} ms`} />
          </ControlGrid>
          <Readouts cols={5}>
            <Readout label="Capacity c·μ" value={`${fmt(capacity, 1)}/s`} color={C.aqua} />
            <Readout label="Utilization ρ" value={fmt(rho, 2)} sub={rho >= 1 ? "overloaded" : "λ / (c·μ)"} />
            <Readout label="Messages waiting" value={depth} color={C.blue} />
            <Readout label="Wait for a new one" value={`${fmt(waitS, 1)} s`} sub="waiting ÷ capacity" />
            <Readout label={mode === "reject" ? "Rejected" : "Processed"} value={mode === "reject" ? sim.rejected : sim.processed} color={mode === "reject" ? C.red : C.green} />
          </Readouts>
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              label="When the queue is full"
              size="sm"
              value={mode}
              onChange={(m) => {
                setMode(m);
                if (m === "unbounded") setSim({ ...sim, waiting: 0 });
              }}
              options={[
                { value: "unbounded", label: "No limit" },
                { value: "reject", label: `Limit ${QCAP}: reject` },
                { value: "block", label: `Limit ${QCAP}: producer waits` },
              ]}
            />
            <div className="flex-1" />
            <Button onClick={() => setSim(initQSim())} variant="ghost">
              Reset
            </Button>
            <Button onClick={() => setSim({ ...sim, burst: sim.burst + 20 })}>Burst +20</Button>
            <PlayButton on={on} onClick={toggle} />
          </div>
        </div>
      }
    >
      <div ref={box}>
        <Narration>{verdict}</Narration>
        <div className="mt-3">
          <ArchCanvas width={720} height={H} nodes={nodes} edges={edges} packets={packets} ariaLabel="Producer sending messages into a queue that consumers drain">
            {(g) => {
              const q = g.node("queue");
              const right = q.x + q.w / 2 - 10;
              const shown = Math.min(depth, QSHOW);
              return (
                <g>
                  {mode !== "unbounded" && (
                    <g>
                      <line x1={right - QCAP * 17.5 + 8.75} x2={right - QCAP * 17.5 + 8.75} y1={q.y - q.h / 2 - 3} y2={q.y + q.h / 2 + 3} stroke={C.red} strokeWidth={2} strokeDasharray="3 2" />
                      <text x={right - QCAP * 17.5 + 8.75} y={q.y + q.h / 2 + 26} textAnchor="middle" fontSize={10} fill={C.red}>
                        limit
                      </text>
                    </g>
                  )}
                  {Array.from({ length: shown }, (_, i) => (
                    <rect key={sim.queue[i]} x={right - i * 17.5 - 6} y={q.y - 6} width={12} height={12} rx={2.5} fill={i >= QCAP && mode !== "unbounded" ? C.red : C.blue} stroke="#fff" strokeWidth={1.2} />
                  ))}
                  {depth > QSHOW && (
                    <text x={q.x - q.w / 2 + 6} y={q.y + 4} fontSize={11} fontWeight={700} fill={C.blue}>
                      +{depth - QSHOW}
                    </text>
                  )}
                  <text x={right + 6} y={q.y - q.h / 2 - 7} textAnchor="end" fontSize={10} fill={C.muted}>
                    next out →
                  </text>
                </g>
              );
            }}
          </ArchCanvas>
        </div>
        <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Spark label="Messages waiting, last 30 s" values={sim.history} max={QCAP} color={C.blue} threshold={mode === "unbounded" ? undefined : QCAP} thresholdLabel="limit" height={44} width={420} />
          <div className="flex flex-wrap gap-1.5 sm:justify-end">
            <Chip color={C.blue}>■ message</Chip>
            {mode === "reject" && <Chip color={C.red}>■ rejected</Chip>}
            <Chip color={C.green}>✓ processed by consumer</Chip>
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 2. Work queue (competing consumers) vs pub/sub (fan-out)
// ==================================================================

type PSMode = "queue" | "pubsub";
type PF = Flight<{ msg: number }>;
type Station = { busy: number | null; left: number; dur: number; got: number[] };
type PSim = { flights: PF[]; queues: Record<string, number[]>; st: Record<string, Station>; published: number; deliveries: number; acc: number; nextId: number; rr: number };

const PS_STATIONS = ["w0", "w1", "w2", "svc0", "svc1", "svc2"] as const;

function initPSim(): PSim {
  const st: Record<string, Station> = {};
  for (const k of PS_STATIONS) st[k] = { busy: null, left: 0, dur: 1, got: [] };
  return { flights: [], queues: { q: [], s0: [], s1: [], s2: [] }, st, published: 0, deliveries: 0, acc: 0.6, nextId: 1, rr: 0 };
}

function stepPS(s: PSim, dt: number, mode: PSMode, slow: boolean, publishNow: boolean, auto: boolean): PSim {
  const { moving, arrived } = advanceFlights(s.flights, dt);
  const flights = moving;
  const queues: Record<string, number[]> = { q: s.queues.q.slice(), s0: s.queues.s0.slice(), s1: s.queues.s1.slice(), s2: s.queues.s2.slice() };
  const st: Record<string, Station> = {};
  for (const k of PS_STATIONS) st[k] = { ...s.st[k] };
  let { published, deliveries, acc, nextId, rr } = s;
  const fly = (from: string, to: string, msg: number, dur = 0.5) =>
    flights.push({ id: nextId++, from, to, t: 0, dur, color: C.blue, r: 9, label: String(msg), payload: { msg } });

  for (const f of arrived) {
    const m = f.payload.msg;
    if (f.to === "q" || f.to === "s0" || f.to === "s1" || f.to === "s2") queues[f.to].push(m);
    else if (f.to === "topic") for (let i = 0; i < 3; i++) fly("topic", `s${i}`, m, 0.45);
    else if (st[f.to]) {
      const service = f.to.startsWith("w") ? 2.4 : f.to === "svc2" && slow ? 3.2 : 0.8;
      st[f.to] = { ...st[f.to], busy: m, left: service, dur: service, got: [...st[f.to].got, m].slice(-14) };
      deliveries++;
    }
  }

  acc += auto ? dt : 0;
  if (publishNow || acc >= 1.2) {
    if (!publishNow) acc -= 1.2;
    published++;
    fly("pub", mode === "queue" ? "q" : "topic", published, 0.55);
  }

  for (const k of PS_STATIONS) {
    const x = st[k];
    if (x.busy !== null) {
      x.left -= dt;
      if (x.left <= 0) x.busy = null;
    }
  }
  const incoming = new Set(flights.map((f) => f.to));
  if (mode === "queue") {
    for (let k = 0; k < 3 && queues.q.length; k++) {
      const i = (rr + k) % 3;
      const id = `w${i}`;
      if (st[id].busy === null && !incoming.has(id)) {
        fly("q", id, queues.q.shift() as number, 0.45);
        incoming.add(id);
        rr = (i + 1) % 3;
      }
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const id = `svc${i}`;
      const qk = `s${i}`;
      if (queues[qk].length && st[id].busy === null && !incoming.has(id)) {
        fly(qk, id, queues[qk].shift() as number, 0.4);
        incoming.add(id);
      }
    }
  }
  return { flights, queues, st, published, deliveries, acc, nextId, rr };
}

const SUBS = ["Email service", "Analytics", "Search indexer"];

export function PubSubVsWorkQueue() {
  const [mode, setMode] = useState<PSMode>("queue");
  const [slow, setSlow] = useState(false);
  const [sim, setSim] = useState<PSim>(initPSim);
  const box = useRef<HTMLDivElement>(null);
  const { running, on, toggle } = useAutoPlay(box);

  useAnimationFrame(running, (dt) => setSim(stepPS(sim, dt, mode, slow, false, true)));

  const isQ = mode === "queue";
  const H = 270;
  const ys = [55, 135, 215];
  const nodes: ArchNode[] = isQ
    ? [
        { id: "pub", x: 75, y: 135, w: 116, label: "Publisher", sub: "image uploads", kind: "service", color: C.blue },
        { id: "q", x: 300, y: 135, w: 200, h: 38, kind: "queue", label: "Work queue: resize-image", sub: `${sim.queues.q.length} waiting`, color: C.blue },
        ...ys.map((y, i): ArchNode => ({
          id: `w${i}`,
          x: 610,
          y,
          w: 150,
          label: `Worker ${i + 1}`,
          sub: sim.st[`w${i}`].busy !== null ? `working on #${sim.st[`w${i}`].busy}` : "idle",
          kind: "worker",
          color: C.aqua,
          tone: sim.st[`w${i}`].busy !== null ? "active" : "normal",
          level: sim.st[`w${i}`].busy !== null ? 1 - sim.st[`w${i}`].left / sim.st[`w${i}`].dur : 0,
        })),
      ]
    : [
        { id: "pub", x: 75, y: 135, w: 116, label: "Publisher", sub: "order service", kind: "service", color: C.blue },
        { id: "topic", x: 235, y: 135, w: 108, label: "Topic", sub: "order-placed", kind: "lb", color: C.violet },
        ...ys.map((y, i): ArchNode => ({
          id: `s${i}`,
          x: 420,
          y,
          w: 130,
          h: 30,
          kind: "queue",
          label: `subscription ${i + 1}`,
          color: i === 2 && slow ? C.red : C.blue,
          badge: sim.queues[`s${i}`].length ? String(sim.queues[`s${i}`].length) : undefined,
          badgeColor: sim.queues[`s${i}`].length > 3 ? C.red : C.blue,
        })),
        ...ys.map((y, i): ArchNode => ({
          id: `svc${i}`,
          x: 630,
          y,
          w: 150,
          label: SUBS[i],
          sub: i === 2 && slow ? "slow!" : sim.st[`svc${i}`].busy !== null ? `handling #${sim.st[`svc${i}`].busy}` : "idle",
          kind: "service",
          color: [C.aqua, C.yellow, C.magenta][i],
          tone: sim.st[`svc${i}`].busy !== null ? "active" : "normal",
          level: sim.st[`svc${i}`].busy !== null ? 1 - sim.st[`svc${i}`].left / sim.st[`svc${i}`].dur : 0,
        })),
      ];
  const edges: ArchEdge[] = isQ
    ? [{ from: "pub", to: "q" }, ...ys.map((_, i): ArchEdge => ({ from: "q", to: `w${i}`, tone: sim.st[`w${i}`].busy !== null ? "active" : "normal", color: C.aqua }))]
    : [
        { from: "pub", to: "topic" },
        ...ys.map((_, i): ArchEdge => ({ from: "topic", to: `s${i}`, color: C.violet })),
        ...ys.map((_, i): ArchEdge => ({ from: `s${i}`, to: `svc${i}`, tone: sim.st[`svc${i}`].busy !== null ? "active" : "normal" })),
      ];
  const valid = new Set(nodes.map((n) => n.id));
  const packets = flightsToPackets(sim.flights.filter((f) => valid.has(f.from) && valid.has(f.to)));
  const names = isQ ? ["Worker 1", "Worker 2", "Worker 3"] : SUBS;
  const keys = isQ ? ["w0", "w1", "w2"] : ["svc0", "svc1", "svc2"];
  const ratio = sim.published ? sim.deliveries / sim.published : 0;

  return (
    <Figure
      title="Work queue vs pub/sub: who gets each message?"
      caption={
        <>
          Two ways to hand out messages. In a <strong>work queue</strong> each message goes to one worker, so the work is shared. In{" "}
          <strong>pub/sub</strong> every subscription gets its own copy. In pub/sub, switch on the slow reader: only its own line grows.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
            <Segmented
              label="Delivery model"
              value={mode}
              onChange={(m) => {
                setMode(m);
                setSim(initPSim());
              }}
              options={[
                { value: "queue", label: "Work queue (competing consumers)" },
                { value: "pubsub", label: "Pub/sub (fan-out)" },
              ]}
            />
            {!isQ && <Toggle label="Search indexer is slow" checked={slow} onChange={setSlow} />}
            <div className="flex-1" />
            <Button onClick={() => setSim(stepPS(sim, 0, mode, slow, true, false))}>Publish one</Button>
            <PlayButton on={on} onClick={toggle} />
          </div>
          <Readouts cols={3}>
            <Readout label="Messages published" value={sim.published} color={C.blue} />
            <Readout label="Deliveries" value={sim.deliveries} />
            <Readout label="Deliveries per message" value={sim.published ? `${fmt(ratio, 2)}×` : "—"} sub={isQ ? "→ 1× (each to one worker)" : "→ 3× (a copy per subscriber)"} />
          </Readouts>
        </div>
      }
    >
      <div ref={box}>
        <ArchCanvas width={720} height={H} nodes={nodes} edges={edges} packets={packets} ariaLabel={isQ ? "A work queue feeding three competing workers" : "A topic fanning out each message to three subscriptions"}>
          {(g) =>
            isQ ? (
              <g>
                {sim.queues.q.slice(0, 9).map((m, i) => {
                  const q = g.node("q");
                  return (
                    <g key={m}>
                      <circle cx={q.x + q.w / 2 - 14 - i * 20} cy={q.y} r={8} fill={C.blue} stroke="#fff" strokeWidth={1.2} />
                      <text x={q.x + q.w / 2 - 14 - i * 20} y={q.y + 3.3} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#fff">
                        {m}
                      </text>
                    </g>
                  );
                })}
              </g>
            ) : null
          }
        </ArchCanvas>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {keys.map((k, i) => (
            <div key={k} className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{names[i]} received</div>
              <div className="mt-1 flex min-h-6 flex-wrap gap-1">
                {sim.st[k].got.length === 0 ? (
                  <span className="text-xs text-zinc-400">nothing yet</span>
                ) : (
                  sim.st[k].got.map((m) => (
                    <span key={m} className="pi-pop rounded-md bg-blue-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 ring-1 ring-blue-100">
                      #{m}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 3. Delivery semantics: at-most-once, at-least-once, + idempotency key
// ==================================================================

type Sem = "amo" | "alo" | "idem";
type PhaseKind = "deliver" | "ack" | "charge" | "check-new" | "check-dup" | "crash" | "redeliver" | "lost";
type Phase = { kind: PhaseKind; msg: number; attempt: number };

const ORDERS = [25, 40, 15, 60, 30, 20];
const PH = 0.75;
// Hand-picked default failure schedule: order #2 crashes once, order #5 crashes twice.
const DEFAULT_FAILS: boolean[][] = [
  [false, false, false],
  [true, false, false],
  [false, false, false],
  [false, false, false],
  [true, true, false],
  [false, false, false],
];

function randomFails(seed: number, p: number): boolean[][] {
  const rng = mulberry32(seed);
  return ORDERS.map(() => [rng() < p, rng() < p, rng() < p]);
}

function buildScript(sem: Sem, fails: boolean[][]): Phase[] {
  const out: Phase[] = [];
  ORDERS.forEach((_, m) => {
    if (sem === "amo") {
      out.push({ kind: "deliver", msg: m, attempt: 0 }, { kind: "ack", msg: m, attempt: 0 });
      if (fails[m][0]) out.push({ kind: "crash", msg: m, attempt: 0 }, { kind: "lost", msg: m, attempt: 0 });
      else out.push({ kind: "charge", msg: m, attempt: 0 });
      return;
    }
    let charged = false;
    for (let a = 0; a < 4; a++) {
      out.push({ kind: "deliver", msg: m, attempt: a });
      if (sem === "idem") {
        if (charged) out.push({ kind: "check-dup", msg: m, attempt: a });
        else out.push({ kind: "check-new", msg: m, attempt: a }, { kind: "charge", msg: m, attempt: a });
      } else out.push({ kind: "charge", msg: m, attempt: a });
      charged = true;
      if (a < 3 && fails[m][a]) out.push({ kind: "crash", msg: m, attempt: a }, { kind: "redeliver", msg: m, attempt: a });
      else {
        out.push({ kind: "ack", msg: m, attempt: a });
        break;
      }
    }
  });
  return out;
}

const PHASE_TEXT: Record<Sem, Record<PhaseKind, (m: number, a: number) => string>> = {
  amo: {
    deliver: (m) => `Broker hands order #${m + 1} to the consumer.`,
    ack: (m) => `At-most-once: the consumer acks at once, so the broker deletes order #${m + 1} before any work is done.`,
    charge: (m) => `Consumer charges $${ORDERS[m]} for order #${m + 1}. Done.`,
    crash: (m) => `The consumer crashes before charging order #${m + 1}…`,
    lost: (m) => `…and the message is gone: it was already acked. Order #${m + 1} is never charged. Lost forever.`,
    "check-new": () => "",
    "check-dup": () => "",
    redeliver: () => "",
  },
  alo: {
    deliver: (m, a) => (a ? `Broker redelivers order #${m + 1} (attempt ${a + 1}).` : `Broker hands order #${m + 1} to the consumer; it is hidden from others until acked.`),
    charge: (m, a) => (a ? `The consumer charges $${ORDERS[m]} for order #${m + 1} AGAIN: the customer pays twice.` : `Consumer charges $${ORDERS[m]} for order #${m + 1}.`),
    ack: (m) => `Consumer acks only after the work succeeded; the broker deletes order #${m + 1}.`,
    crash: (m) => `The consumer crashes after charging but before acking order #${m + 1}.`,
    redeliver: (m) => `No ack came before the hiding time ran out (visibility timeout), so the broker shows order #${m + 1} again.`,
    lost: () => "",
    "check-new": () => "",
    "check-dup": () => "",
  },
  idem: {
    deliver: (m, a) => (a ? `Broker redelivers order #${m + 1} (attempt ${a + 1}).` : `Broker hands order #${m + 1} (idempotency key order-${m + 1}) to the consumer.`),
    "check-new": (m) => `Key order-${m + 1} is not in the processed table: this is new work.`,
    charge: (m) => `Charge $${ORDERS[m]} and save key order-${m + 1} in the same all-or-nothing step.`,
    "check-dup": (m) => `Key order-${m + 1} is already recorded: skip the charge, just ack. The duplicate is harmless.`,
    ack: (m) => `Ack: the broker deletes order #${m + 1}.`,
    crash: (m) => `The consumer crashes before it can ack order #${m + 1}. The charge is already made.`,
    redeliver: (m) => `The hiding time (visibility timeout) ends: the broker sends order #${m + 1} again.`,
    lost: () => "",
  },
};

export function DeliverySemantics() {
  const [sem, setSem] = useState<Sem>("alo");
  const [fails, setFails] = useState<boolean[][]>(DEFAULT_FAILS);
  const [p, setP] = useState(0.3);
  const [clock, setClock] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const script = buildScript(sem, fails);
  const total = script.length * PH;
  const idx = Math.min(script.length - 1, Math.floor(clock / PH));
  const f = Math.min(1, clock / PH - idx);
  const finished = clock >= total;
  const cur = script[idx];

  useAnimationFrame(playing, (dt) => {
    const next = clock + dt * speed;
    if (next >= total) {
      setClock(total);
      setPlaying(false);
    } else setClock(next);
  });

  // Replay the script up to (and including) completed phases.
  const doneCount = finished ? script.length : idx + (f > 0.55 ? 1 : 0);
  const charges = ORDERS.map(() => 0);
  const lost = ORDERS.map(() => false);
  const acked = ORDERS.map(() => false);
  script.slice(0, doneCount).forEach((ph) => {
    if (ph.kind === "charge") charges[ph.msg] += 1;
    if (ph.kind === "lost") lost[ph.msg] = true;
    if (ph.kind === "ack") acked[ph.msg] = true;
  });
  const started = ORDERS.map((_, m) => script.slice(0, doneCount + 1).some((ph) => ph.msg === m));
  const chargedTotal = ORDERS.reduce((a, amt, m) => a + amt * charges[m], 0);
  const expected = ORDERS.reduce((a, b) => a + b, 0);
  const dupes = charges.reduce((a, c) => a + Math.max(0, c - 1), 0);
  const lostN = lost.filter(Boolean).length;

  const packets: Packet[] = [];
  if (!finished && cur) {
    const kind = cur.kind;
    if (kind === "deliver") packets.push({ id: "d", from: "broker", to: "cons", t: f, color: C.blue, r: 9, label: `#${cur.msg + 1}`, shape: "square" });
    if (kind === "ack") packets.push({ id: "a", from: "cons", to: "broker", t: f, color: C.green, r: 8, label: "✓" });
    if (kind === "charge") packets.push({ id: "c", from: "cons", to: "db", t: f, color: C.orange, r: 9, label: "$" });
    if (kind === "check-new" || kind === "check-dup") packets.push({ id: "k", from: "cons", to: "db", t: f, color: C.violet, r: 8, label: "?" });
  }
  const crashing = !finished && cur?.kind === "crash";
  const nodes: ArchNode[] = [
    {
      id: "broker",
      x: 135,
      y: 120,
      w: 190,
      h: 40,
      kind: "queue",
      label: "Broker queue",
      sub: !finished && cur?.kind === "redeliver" ? "timeout → redeliver" : !finished && cur?.kind === "lost" ? "message already deleted" : "unacked messages",
      color: C.blue,
      tone: !finished && cur?.kind === "redeliver" ? "warn" : !finished && cur?.kind === "lost" ? "bad" : "normal",
    },
    { id: "cons", x: 395, y: 120, w: 130, label: "Consumer", sub: crashing ? "CRASHED" : "payment worker", kind: "worker", color: C.aqua, tone: crashing ? "bad" : "normal" },
    {
      id: "db",
      x: 625,
      y: 120,
      w: 140,
      h: 64,
      kind: "db",
      label: "Payments DB",
      sub: sem === "idem" ? "+ processed keys" : `${charges.reduce((a, b) => a + b, 0)} charges`,
      color: C.orange,
      tone: !finished && cur?.kind === "check-dup" ? "ok" : "normal",
    },
  ];
  const edges: ArchEdge[] = [
    { from: "broker", to: "cons", label: "deliver" },
    { from: "cons", to: "broker", curve: -46, dashed: true, label: "ack", color: C.green },
    { from: "cons", to: "db", label: "side effect" },
  ];
  const text = finished
    ? lostN
      ? `Done. ${lostN} order${lostN > 1 ? "s were" : " was"} never charged: at-most-once loses a message if the consumer dies between ack and work.`
      : dupes
        ? `Done. ${dupes} duplicate charge${dupes > 1 ? "s" : ""}: the customer paid $${chargedTotal} instead of $${expected}. At-least-once resends instead of losing, so a message may arrive more than once.`
        : `Done. Every order charged exactly once ($${chargedTotal}). ${sem === "idem" ? "At-least-once delivery + an idempotent consumer = effectively once." : "No repeats this run: pick new crashes or raise the crash chance."}`
    : cur
      ? PHASE_TEXT[sem][cur.kind](cur.msg, cur.attempt)
      : "";

  return (
    <Figure
      title="Delivery guarantees: lost, duplicated or exactly once?"
      caption={
        <>
          Six payments, the same crashes, three consumer designs. A crash always comes between “do the work” and “ack”. The order of those two steps
          decides if a message is lost or repeated. Switch the design and replay.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
            <Segmented
              label="Consumer design"
              value={sem}
              onChange={(v) => {
                setSem(v);
                setClock(0);
                setPlaying(true);
              }}
              options={[
                { value: "amo", label: "At-most-once (ack, then work)" },
                { value: "alo", label: "At-least-once (work, then ack)" },
                { value: "idem", label: "At-least-once + idempotency key" },
              ]}
            />
          </div>
          <ControlGrid cols={2}>
            <Slider label="Crash chance per try" value={p} min={0} max={0.6} step={0.05} onChange={setP} format={(v) => `${Math.round(v * 100)}%`} hint="Used when you pick new crashes." />
            <Slider label="Speed" value={speed} min={0.5} max={4} step={0.5} onChange={setSpeed} format={(v) => `${v}×`} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setFails(randomFails(newSeed(), p));
                setClock(0);
                setPlaying(true);
              }}
            >
              New crashes
            </Button>
            <Button
              onClick={() => {
                setClock(0);
                setPlaying(false);
              }}
              variant="ghost"
            >
              Reset
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setClock(Math.min(total, (Math.floor(clock / PH) + 1) * PH))} disabled={finished}>
              Step
            </Button>
            <Button
              variant="primary"
              className="w-24"
              onClick={() => {
                if (finished) {
                  setClock(0);
                  setPlaying(true);
                } else setPlaying(!playing);
              }}
            >
              {playing ? "Pause" : finished ? "Replay" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{clock === 0 && !playing ? "Press Play. Each order goes from broker to consumer to payments database, and the consumer acks the broker." : text}</Narration>
      <div className="mt-3">
        <ArchCanvas width={720} height={200} nodes={nodes} edges={edges} packets={packets} ariaLabel="Broker delivering payment messages to a consumer that charges a database">
          {(g) => {
            const b = g.node("broker");
            const pending = ORDERS.map((_, m) => m).filter((m) => !acked[m] && !lost[m]);
            return (
              <g>
                {pending.slice(0, 8).map((m, i) => {
                  const inFlight = !finished && cur?.msg === m && started[m];
                  return (
                    <g key={m} opacity={inFlight ? 0.35 : 1}>
                      <rect x={b.x + b.w / 2 - 26 - i * 22} y={b.y - 9} width={18} height={18} rx={3} fill={C.blue} stroke="#fff" strokeWidth={1.2} />
                      <text x={b.x + b.w / 2 - 17 - i * 22} y={b.y + 3.5} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fff">
                        {m + 1}
                      </text>
                    </g>
                  );
                })}
                {crashing && (
                  <text x={g.node("cons").x} y={g.node("cons").y + 42} textAnchor="middle" fontSize={12} fontWeight={800} fill={C.red} className="pi-pop">
                    ✗ process killed
                  </text>
                )}
              </g>
            );
          }}
        </ArchCanvas>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {ORDERS.map((amt, m) => {
          const c = charges[m];
          const state = lost[m] ? "lost" : c > 1 ? `charged ×${c}` : c === 1 ? "charged ×1" : started[m] ? "in progress" : "pending";
          const color = lost[m] || c > 1 ? C.red : c === 1 ? C.green : C.faint;
          return (
            <div key={m} className="rounded-xl border bg-white px-2.5 py-2 text-center transition-colors" style={{ borderColor: color }}>
              <div className="text-[11px] font-semibold text-zinc-500">
                Order #{m + 1} · ${amt}
              </div>
              <div className="mt-0.5 text-[12.5px] font-bold" style={{ color: color === C.faint ? C.muted : color }}>
                {state}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Should charge" value={`$${expected}`} />
          <Readout label="Actually charged" value={`$${chargedTotal}`} color={chargedTotal === expected ? C.green : C.red} />
          <Readout label="Lost messages" value={lostN} color={lostN ? C.red : undefined} />
          <Readout label="Duplicate charges" value={dupes} color={dupes ? C.red : undefined} />
        </Readouts>
      </div>
    </Figure>
  );
}

// ==================================================================
// 4. Poison messages, retries with backoff, and a dead-letter queue
// ==================================================================

type DMsg = { id: number; poison: boolean };
type DF = Flight<DMsg>;
type DCur = { m: DMsg; phase: "work" | "backoff"; left: number; dur: number; attempt: number };
type DSim = {
  flights: DF[];
  queue: DMsg[];
  cur: DCur | null;
  incoming: boolean;
  processed: number;
  dlq: DMsg[];
  retries: number;
  acc: number;
  nextId: number;
  history: number[];
  sampleAcc: number;
};

function initDSim(): DSim {
  return { flights: [], queue: [], cur: null, incoming: false, processed: 0, dlq: [], retries: 0, acc: 0.5, nextId: 1, history: [0], sampleAcc: 0 };
}

function stepD(s: DSim, dt: number, dlqOn: boolean, maxAttempts: number, poisonRate: number, rng: Rng): DSim {
  const { moving, arrived } = advanceFlights(s.flights, dt);
  const flights = moving;
  const queue = s.queue.slice();
  let cur: DCur | null = s.cur ? { ...s.cur } : null;
  let { incoming, processed, retries, acc, nextId, sampleAcc } = s;
  let dlq = s.dlq;

  for (const f of arrived) {
    if (f.to === "queue") queue.push(f.payload);
    else if (f.to === "cons") {
      incoming = false;
      cur = { m: f.payload, phase: "work", left: 0.45, dur: 0.45, attempt: 1 };
    } else if (f.to === "done") processed++;
    else if (f.to === "dlq") dlq = [...dlq, f.payload];
  }

  acc += dt;
  if (acc >= 0.9) {
    acc -= 0.9;
    const id = nextId++;
    const m = { id, poison: id === 4 || (id > 6 && rng() < poisonRate) };
    flights.push({ id, from: "prod", to: "queue", t: 0, dur: 0.5, color: m.poison ? C.violet : C.blue, shape: m.poison ? "diamond" : "square", r: 5.5, payload: m });
  }

  if (cur) {
    cur.left -= dt;
    if (cur.left <= 0) {
      if (cur.phase === "backoff") {
        cur = { ...cur, phase: "work", left: 0.45, dur: 0.45, attempt: cur.attempt + 1 };
      } else if (!cur.m.poison) {
        flights.push({ id: cur.m.id, from: "cons", to: "done", t: 0, dur: 0.45, color: C.green, shape: "square", r: 5.5, payload: cur.m });
        cur = null;
      } else {
        retries++;
        if (dlqOn && cur.attempt >= maxAttempts) {
          flights.push({ id: cur.m.id, from: "cons", to: "dlq", t: 0, dur: 0.6, color: C.violet, shape: "diamond", r: 6, payload: cur.m });
          cur = null;
        } else {
          const wait = Math.min(4, 0.4 * 2 ** (cur.attempt - 1));
          cur = { ...cur, phase: "backoff", left: wait, dur: wait };
        }
      }
    }
  }
  if (!cur && !incoming && queue.length) {
    const m = queue.shift() as DMsg;
    incoming = true;
    flights.push({ id: m.id, from: "queue", to: "cons", t: 0, dur: 0.35, color: m.poison ? C.violet : C.blue, shape: m.poison ? "diamond" : "square", r: 5.5, payload: m });
  }

  let history = s.history;
  sampleAcc += dt;
  if (sampleAcc >= 0.25) {
    sampleAcc -= 0.25;
    history = [...s.history, queue.length].slice(-120);
  }
  return { flights, queue, cur, incoming, processed, dlq, retries, acc, nextId, history, sampleAcc };
}

export function DeadLetterQueue() {
  const [dlqOn, setDlqOn] = useState(false);
  const [maxAttempts, setMaxAttempts] = useState(3);
  const [poisonRate, setPoisonRate] = useState(0.08);
  const [sim, setSim] = useState<DSim>(initDSim);
  const [rng] = useState(() => mulberry32(9));
  const box = useRef<HTMLDivElement>(null);
  const { running, on, toggle } = useAutoPlay(box);

  useAnimationFrame(running, (dt) => setSim(stepD(sim, dt, dlqOn, maxAttempts, poisonRate, rng)));

  const cur = sim.cur;
  const stuck = Boolean(cur?.m.poison);
  const nodes: ArchNode[] = [
    { id: "prod", x: 70, y: 100, w: 108, label: "Producer", sub: "1.1 msg/s", kind: "service", color: C.blue },
    { id: "queue", x: 285, y: 100, w: 230, h: 40, kind: "queue", label: "Orders queue (FIFO)", sub: `backlog ${sim.queue.length}`, color: sim.queue.length > 8 ? C.red : C.blue },
    {
      id: "cons",
      x: 500,
      y: 100,
      w: 132,
      label: "Consumer",
      sub: cur ? (cur.phase === "work" ? `try ${cur.attempt}` : `retry in ${fmt(cur.left, 1)} s`) : "idle",
      kind: "worker",
      color: C.aqua,
      tone: stuck ? (cur?.phase === "backoff" ? "warn" : "bad") : cur ? "active" : "normal",
      level: cur ? 1 - cur.left / cur.dur : 0,
      levelColor: cur?.phase === "backoff" ? C.yellow : C.aqua,
    },
    { id: "done", x: 660, y: 100, w: 100, label: "Done", sub: `${sim.processed} ok`, kind: "store", color: C.green },
    { id: "dlq", x: 500, y: 222, w: 200, h: 36, kind: "queue", label: "Dead-letter queue", sub: dlqOn ? `${sim.dlq.length} set aside · alarm if > 0` : "off", color: C.violet, tone: dlqOn ? "normal" : "dim" },
  ];
  const edges: ArchEdge[] = [
    { from: "prod", to: "queue" },
    { from: "queue", to: "cons", tone: cur ? "active" : "normal" },
    { from: "cons", to: "done", color: C.green },
    { from: "cons", to: "dlq", dashed: true, tone: dlqOn ? "normal" : "dim", label: dlqOn ? `after ${maxAttempts} tries` : undefined, color: C.violet },
  ];
  const packets = flightsToPackets(sim.flights);

  const text = stuck
    ? dlqOn
      ? `Message #${cur?.m.id} is poison (broken data): every try fails. The waits double (0.4 s, 0.8 s, 1.6 s…). After try ${maxAttempts} it moves to the dead-letter queue, so the line can move.`
      : `Message #${cur?.m.id} is poison: every try fails, so the consumer retries it for ever (try ${cur?.attempt}). This queue keeps strict order, so the ${sim.queue.length} messages behind it are stuck too. Turn on the dead-letter queue.`
    : sim.dlq.length
      ? `Flowing again. ${sim.dlq.length} poison message${sim.dlq.length > 1 ? "s" : ""} set aside in the dead-letter queue, for a person to check and send again after a fix. Set an alarm on it: a forgotten one means lost work.`
      : "Messages go through a first-in, first-out queue to one consumer. Violet diamonds are poison messages that can never succeed. Watch what happens when one reaches the front.";

  return (
    <Figure
      title="Poison messages and the dead-letter queue"
      caption={
        <>
          A message that fails every time (bad data, a bug, a deleted row) is a <em>poison message</em>. Retrying it for ever can stop all the work.
          A <strong>limit on tries</strong> plus a <strong>dead-letter queue</strong> sets it aside. Switch the queue on and watch the backlog chart.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Toggle label="Dead-letter queue" checked={dlqOn} onChange={setDlqOn} />
            <Slider label="Most tries" value={maxAttempts} min={1} max={6} step={1} onChange={setMaxAttempts} format={(v) => String(v)} />
            <Slider label="Share of poison" value={poisonRate} min={0} max={0.3} step={0.01} onChange={setPoisonRate} format={(v) => `${Math.round(v * 100)}%`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Processed" value={sim.processed} color={C.green} />
            <Readout label="Failed tries" value={sim.retries} color={C.yellow} />
            <Readout label="Set aside" value={sim.dlq.length} color={C.violet} />
            <Readout label="Backlog" value={sim.queue.length} color={sim.queue.length > 8 ? C.red : C.blue} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setSim(initDSim())} variant="ghost">
              Reset
            </Button>
            <div className="flex-1" />
            <PlayButton on={on} onClick={toggle} />
          </div>
        </div>
      }
    >
      <div ref={box}>
        <Narration>{text}</Narration>
        <div className="mt-3">
          <ArchCanvas width={720} height={262} nodes={nodes} edges={edges} packets={packets} ariaLabel="FIFO queue with a consumer, a done store and a dead-letter queue">
            {(g) => {
              const q = g.node("queue");
              const d = g.node("dlq");
              return (
                <g>
                  {sim.queue.slice(0, 12).map((m, i) => {
                    const x = q.x + q.w / 2 - 14 - i * 17.5;
                    return m.poison ? (
                      <path key={m.id} d={`M${x},${q.y - 7} L${x + 7},${q.y} L${x},${q.y + 7} L${x - 7},${q.y} Z`} fill={C.violet} stroke="#fff" strokeWidth={1.2} />
                    ) : (
                      <rect key={m.id} x={x - 6} y={q.y - 6} width={12} height={12} rx={2.5} fill={C.blue} stroke="#fff" strokeWidth={1.2} />
                    );
                  })}
                  {sim.queue.length > 12 && (
                    <text x={q.x - q.w / 2 + 6} y={q.y + 4} fontSize={11} fontWeight={700} fill={C.red}>
                      +{sim.queue.length - 12}
                    </text>
                  )}
                  {sim.dlq.slice(-9).map((m, i) => {
                    const x = d.x - d.w / 2 + 16 + i * 19;
                    return <path key={m.id} d={`M${x},${d.y - 7} L${x + 7},${d.y} L${x},${d.y + 7} L${x - 7},${d.y} Z`} fill={C.violet} stroke="#fff" strokeWidth={1.2} />;
                  })}
                  {cur && (
                    <text x={g.node("cons").x} y={g.node("cons").y - 34} textAnchor="middle" fontSize={11} fontWeight={700} fill={cur.m.poison ? C.red : C.aqua}>
                      {cur.m.poison ? (cur.phase === "backoff" ? `✗ failed · wait ${fmt(cur.dur, 1)} s` : `#${cur.m.id} ✗ fails…`) : `#${cur.m.id}`}
                    </text>
                  )}
                </g>
              );
            }}
          </ArchCanvas>
        </div>
        <div className="mt-2">
          <Spark label="Backlog, last 30 s" values={sim.history} max={10} color={sim.queue.length > 8 ? C.red : C.blue} height={40} width={520} />
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 5. Kafka: partitions, consumer groups and per-key ordering
// ==================================================================

const KEYS = ["A", "B", "C", "D", "E", "F"];
const KEY_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green];
const KSVC = [0.55, 0.95, 0.7, 1.2, 0.6, 0.85];
const KSHOW = 12;

type KMsg = { key: number; seq: number; off: number };
type KF = Flight<{ kind: "produce"; p: number; key: number; seq: number } | { kind: "fetch"; p: number; c: number; msg: KMsg }>;
type KCons = { busy: (KMsg & { p: number }) | null; left: number; rr: number; last: string; flash: number; done: number };
type KSim = {
  logs: KMsg[][];
  committed: number[];
  inflight: boolean[];
  seqs: number[];
  lastDone: number[];
  violations: number;
  processed: number;
  flights: KF[];
  acc: number;
  nextId: number;
  rrProduce: number;
  consumers: KCons[];
  rebalance: number;
};

// Toy partitioner so the mapping is easy to follow: hash(A) = 0, hash(B) = 1, ... (Kafka uses murmur2 of the key bytes).
const keyHash = (key: number) => key;

/** Kafka's range assignor: contiguous blocks, the first (P mod C) consumers get one extra partition. */
function rangeAssign(P: number, Cn: number): number[][] {
  const per = Math.floor(P / Cn);
  const extra = P % Cn;
  return Array.from({ length: Cn }, (_, i) => {
    const start = i * per + Math.min(i, extra);
    const n = per + (i < extra ? 1 : 0);
    return Array.from({ length: n }, (_, k) => start + k);
  });
}

function initKSim(P: number): KSim {
  return {
    logs: Array.from({ length: P }, () => []),
    committed: new Array(P).fill(0),
    inflight: new Array(P).fill(false),
    seqs: new Array(KEYS.length).fill(0),
    lastDone: new Array(KEYS.length).fill(0),
    violations: 0,
    processed: 0,
    flights: [],
    acc: 0.3,
    nextId: 1,
    rrProduce: 0,
    consumers: Array.from({ length: 6 }, () => ({ busy: null, left: 0, rr: 0, last: "", flash: 0, done: 0 })),
    rebalance: 0,
  };
}

function stepK(s: KSim, dt: number, P: number, Cn: number, keyed: boolean, rate: number, rng: Rng): KSim {
  const { moving, arrived } = advanceFlights(s.flights, dt);
  const flights = moving;
  const logs = s.logs.map((l) => l.slice());
  const committed = s.committed.slice();
  const inflight = s.inflight.slice();
  const seqs = s.seqs.slice();
  const lastDone = s.lastDone.slice();
  const consumers = s.consumers.map((c) => ({ ...c, flash: Math.max(0, c.flash - dt) }));
  let { violations, processed, acc, nextId, rrProduce, rebalance } = s;
  rebalance = Math.max(0, rebalance - dt);

  for (const f of arrived) {
    const pl = f.payload;
    if (pl.kind === "produce") logs[pl.p].push({ key: pl.key, seq: pl.seq, off: logs[pl.p].length });
    else {
      const c = consumers[pl.c];
      c.busy = { ...pl.msg, p: pl.p };
      c.left = KSVC[pl.c];
    }
  }

  acc += dt;
  const gap = 1 / rate;
  if (acc >= gap) {
    acc -= gap;
    const key = Math.floor(rng() * KEYS.length);
    const seq = ++seqs[key];
    const p = keyed ? keyHash(key) % P : rrProduce++ % P;
    flights.push({ id: nextId++, from: "prod", to: `p${p}`, t: 0, dur: 0.5, color: KEY_COLORS[key], r: 9, label: `${KEYS[key]}${seq}`, payload: { kind: "produce", p, key, seq } });
  }

  const owners = rangeAssign(P, Cn);
  for (let i = 0; i < 6; i++) {
    const c = consumers[i];
    if (c.busy) {
      c.left -= dt;
      if (c.left <= 0) {
        const m = c.busy;
        committed[m.p] = m.off + 1;
        inflight[m.p] = false;
        processed++;
        c.done++;
        if (m.seq < lastDone[m.key]) {
          violations++;
          c.flash = 0.9;
        }
        lastDone[m.key] = Math.max(lastDone[m.key], m.seq);
        c.last = `${KEYS[m.key]}${m.seq}`;
        c.busy = null;
      }
    }
    if (i >= Cn || rebalance > 0 || c.busy) continue;
    if (flights.some((f) => f.payload.kind === "fetch" && f.payload.c === i)) continue;
    const mine = owners[i];
    for (let k = 0; k < mine.length; k++) {
      const p = mine[(c.rr + k) % mine.length];
      if (!inflight[p] && committed[p] < logs[p].length) {
        inflight[p] = true;
        const msg = logs[p][committed[p]];
        flights.push({ id: nextId++, from: `p${p}`, to: `k${i}`, t: 0, dur: 0.4, color: KEY_COLORS[msg.key], r: 9, label: `${KEYS[msg.key]}${msg.seq}`, payload: { kind: "fetch", p, c: i, msg } });
        c.rr = (c.rr + k + 1) % mine.length;
        break;
      }
    }
  }

  return { logs, committed, inflight, seqs, lastDone, violations, processed, flights, acc, nextId, rrProduce, consumers, rebalance };
}

export function KafkaPartitions() {
  const [P, setP] = useState(3);
  const [Cn, setCn] = useState(2);
  const [keyed, setKeyed] = useState(true);
  const [rate, setRate] = useState(2.4);
  const [sim, setSim] = useState<KSim>(() => initKSim(3));
  const [rng] = useState(() => mulberry32(5));
  const box = useRef<HTMLDivElement>(null);
  const { running, on, toggle } = useAutoPlay(box);

  useAnimationFrame(running, (dt) => setSim(stepK(sim, dt, P, Cn, keyed, rate, rng)));

  const owners = rangeAssign(P, Cn);
  const ownerOf = (p: number) => owners.findIndex((ps) => ps.includes(p));
  const rows = Math.max(P, Cn);
  const ROW = 56;
  const H = rows * ROW + 46;
  const py = (i: number, n: number) => 30 + ((rows * ROW) / n) * (i + 0.5);
  const PX = 335;
  const PW = 292;
  const idle = Math.max(0, Cn - P);
  const lag = sim.logs.reduce((a, l, p) => a + l.length - sim.committed[p], 0);

  const nodes: ArchNode[] = [
    { id: "prod", x: 72, y: 30 + (rows * ROW) / 2, w: 116, label: "Producer", sub: keyed ? "key = user" : "no key", kind: "service", color: C.indigo },
    ...Array.from({ length: P }, (_, p): ArchNode => ({
      id: `p${p}`,
      x: PX,
      y: py(p, P),
      w: PW,
      h: 28,
      kind: "queue",
      label: `partition ${p}`,
      color: C.indigo,
      badge: `lag ${sim.logs[p].length - sim.committed[p]}`,
      badgeColor: sim.logs[p].length - sim.committed[p] > 6 ? C.red : C.muted,
    })),
    ...Array.from({ length: Cn }, (_, i): ArchNode => {
      const c = sim.consumers[i];
      const mine = owners[i];
      return {
        id: `k${i}`,
        x: 640,
        y: py(i, Cn),
        w: 140,
        h: 42,
        label: `Consumer ${i + 1}`,
        sub: sim.rebalance > 0 ? "rebalancing…" : mine.length ? `owns P${mine.join(", P")}` : "idle: no partition",
        kind: "worker",
        color: C.aqua,
        tone: c.flash > 0 ? "bad" : !mine.length || sim.rebalance > 0 ? "dim" : c.busy ? "active" : "normal",
        level: c.busy ? 1 - c.left / KSVC[i] : 0,
        badge: c.last || undefined,
        badgeColor: c.flash > 0 ? C.red : C.muted,
      };
    }),
  ];
  const edges: ArchEdge[] = [
    ...Array.from({ length: P }, (_, p): ArchEdge => ({ from: "prod", to: `p${p}`, color: "#d4d4d8" })),
    ...Array.from({ length: P }, (_, p): ArchEdge => ({ from: `p${p}`, to: `k${ownerOf(p)}`, color: C.aqua, tone: sim.inflight[p] ? "active" : "normal" })),
  ];
  const valid = new Set(nodes.map((n) => n.id));
  const packets = flightsToPackets(sim.flights.filter((f) => valid.has(f.from) && valid.has(f.to)));

  const text =
    sim.rebalance > 0
      ? "Rebalance: Kafka hands out the partitions again. Here every consumer pauses meanwhile. Newer settings pause fewer, but changing the group often still hurts."
      : idle > 0
        ? `${Cn} consumers but only ${P} partition${P > 1 ? "s" : ""}: ${idle} consumer${idle > 1 ? "s sit" : " sits"} idle. In a group, a partition has at most one consumer, so partitions limit how many can work at once.`
        : keyed
          ? `With keys: hash(key) mod ${P} sends all of one user's messages to the same partition. One consumer reads it in order (out-of-order count: ${sim.violations}). There is no order across partitions.`
          : `No key: messages go to the partitions in turn. One user's events land in different partitions, read at different speeds. Out of order so far: ${sim.violations}.`;

  return (
    <Figure
      title="Kafka partitions, consumer groups and ordering"
      caption={
        <>
          Each partition is a log: new messages go at the end. A cell such as A3 is user A&apos;s third event. The triangle marks how far reading has
          been saved (the committed offset); faded cells are done. Try 6 consumers with 3 partitions, then turn off the key.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider
              label="Partitions"
              value={P}
              min={1}
              max={6}
              step={1}
              onChange={(v) => {
                setP(v);
                setSim(initKSim(v));
              }}
              format={(v) => String(v)}
              hint="Changing it starts the topic again."
            />
            <Slider
              label="Consumers in the group"
              value={Cn}
              min={1}
              max={6}
              step={1}
              onChange={(v) => {
                setCn(v);
                setSim({ ...sim, rebalance: 1.2 });
              }}
              format={(v) => String(v)}
            />
            <Slider label="Messages sent" value={rate} min={0.5} max={5} step={0.1} onChange={setRate} format={(v) => `${fmt(v, 1)} msg/s`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Active consumers" value={`${Cn - idle} / ${Cn}`} sub={idle ? `${idle} idle` : "none left out"} />
            <Readout label="Total lag (waiting)" value={lag} color={lag > 12 ? C.red : C.blue} />
            <Readout label="Processed" value={sim.processed} />
            <Readout label="Out of order" value={sim.violations} color={sim.violations ? C.red : C.green} />
          </Readouts>
          <div className="flex flex-wrap items-end gap-2">
            <Segmented
              size="sm"
              value={keyed ? "key" : "rr"}
              onChange={(v) => {
                setKeyed(v === "key");
                setSim(initKSim(P));
              }}
              options={[
                { value: "key", label: "Partition by key (user id)" },
                { value: "rr", label: "No key (in turn)" },
              ]}
            />
            <div className="flex-1" />
            <Button onClick={() => setSim(initKSim(P))} variant="ghost">
              Reset
            </Button>
            <PlayButton on={on} onClick={toggle} />
          </div>
        </div>
      }
    >
      <div ref={box}>
        <Narration>{text}</Narration>
        <div className="mt-3">
          <ArchCanvas width={730} height={H} nodes={nodes} edges={edges} packets={packets} ariaLabel="Producer writing keyed messages to partitions consumed by a consumer group">
            {(g) => (
              <g>
                {sim.logs.map((log, p) => {
                  const b = g.node(`p${p}`);
                  const start = Math.max(0, log.length - KSHOW);
                  const x0 = b.x - b.w / 2 + 5;
                  const cw = (b.w - 10) / KSHOW;
                  const com = sim.committed[p];
                  return (
                    <g key={p}>
                      {log.slice(start).map((m) => {
                        const x = x0 + (m.off - start) * cw;
                        const consumed = m.off < com;
                        const reading = sim.inflight[p] && m.off === com;
                        return (
                          <g key={m.off} opacity={consumed ? 0.28 : 1}>
                            <rect x={x + 1} y={b.y - 10} width={cw - 2} height={20} rx={3} fill={KEY_COLORS[m.key]} stroke={reading ? C.ink : "#fff"} strokeWidth={reading ? 2 : 1} />
                            <text x={x + cw / 2} y={b.y + 3.5} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#fff">
                              {KEYS[m.key]}
                              {m.seq}
                            </text>
                          </g>
                        );
                      })}
                      {com >= start && com <= log.length && (
                        <path d={`M${x0 + (com - start) * cw + cw / 2 - 5},${b.y + 20} l5,-6 l5,6 Z`} fill={C.ink} />
                      )}
                      <text x={b.x - b.w / 2 - 6} y={b.y + 4} textAnchor="end" fontSize={9.5} fill={C.muted}>
                        {start > 0 ? `…${start}` : "0"}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </ArchCanvas>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {KEYS.map((k, i) => (
            <Chip key={k} color={KEY_COLORS[i]}>
              user {k}
              {keyed ? ` → P${keyHash(i) % P}` : ""}
            </Chip>
          ))}
        </div>
      </div>
    </Figure>
  );
}
