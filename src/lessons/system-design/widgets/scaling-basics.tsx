"use client";

import { useRef, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { DragPoint } from "@/components/viz/drag";
import { Dot, FnPath, Label, Legend, Plot, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { exponential, mulberry32, type Rng } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import {
  ArchCanvas,
  ArchNode,
  CanvasText,
  KindIcon,
  LoadBarSvg,
  MiniChart,
  OUT,
  PacketLayer,
  PlayPause,
  QueueDots,
  Wire,
  advancePackets,
  ewma,
  fmtNum,
  leftOf,
  loadColor,
  rightOf,
  useLiveSim,
  type Box,
  type Packet,
  type Pt,
} from "./_shared-a";

// ==================================================================
// 1. Scale a single server up or out.
// ==================================================================

const SLOW = 10; // the animation runs 10x slower than the system it depicts
const SVC = 0.4; // mean service time in animation seconds (= 40 ms real)
const PER_VCPU = 1000 / (SVC * 100); // real req/s one vCPU can serve (25)
const QMAX = 12;
const HOP = 0.45;
const RESTART = 1.3;
const BOOT = 1.0;
const MAX_SERVERS = 4;
const TIERS = [
  { vcpu: 2, price: 0.085 },
  { vcpu: 4, price: 0.17 },
  { vcpu: 8, price: 0.34 },
  { vcpu: 16, price: 0.68 },
] as const;

type Job = { id: number; client: number; arrived: number; left: number };
type Srv = { id: number; tier: number; pendingTier: number | null; restartAt: number | null; bootUntil: number; downUntil: number; queue: Job[]; busy: Job[] };
type PM = { kind: "req"; client: number; server: number } | { kind: "resp"; client: number };
type Sim = {
  t: number;
  nextId: number;
  nextArrival: number;
  rr: number;
  servers: Srv[];
  packets: Packet<PM>[];
  util: number;
  thr: number;
  lat: number;
  err: number;
  sampleT: number;
  hist: { lat: number; util: number }[];
  spikeUntil: number;
  served: number;
  failed: number;
};

const CW = 720;
const CH = 340;
const CLIENTS: Box[] = [0, 1, 2].map((i) => ({ x: 62, y: 85 + i * 85, w: 100, h: 44 }));
const CLIENT_NAMES = ["Web", "iOS", "Android"];
const LBB: Box = { x: 272, y: 170, w: 110, h: 50 };
const SX = 608;

function newServer(id: number, tier: number, t: number, boot: boolean): Srv {
  return { id, tier, pendingTier: null, restartAt: null, bootUntil: boot ? t + BOOT : 0, downUntil: 0, queue: [], busy: [] };
}

function initSim(): Sim {
  return {
    t: 0,
    nextId: 1,
    nextArrival: 0.3,
    rr: 0,
    servers: [newServer(0, 0, 0, false)],
    packets: [],
    util: 0,
    thr: 0,
    lat: 0,
    err: 0,
    sampleT: 0,
    hist: [],
    spikeUntil: -1,
    served: 0,
    failed: 0,
  };
}

const restarting = (s: Srv, t: number) => s.restartAt !== null && t >= s.restartAt && t < s.restartAt + RESTART;
const isUp = (s: Srv, t: number) => t >= s.bootUntil && t >= s.downUntil && !restarting(s, t);
const slots = (s: Srv) => TIERS[s.tier].vcpu;

function serverBoxes(servers: readonly Srv[]): Box[] {
  const n = servers.length;
  const top = 14;
  const gap = 12;
  const avail = (CH - 2 * top - gap * (n - 1)) / n;
  return servers.map((s, i) => {
    const h = Math.min(avail, s.tier === 3 ? 68 : 56);
    const w = 124 + s.tier * 12;
    const cy = n === 1 ? CH / 2 : top + avail / 2 + i * (avail + gap);
    return { x: SX, y: cy, w, h };
  });
}

function reqRoute(client: number, box: Box, n: number): Pt[] {
  const c = rightOf(CLIENTS[client]);
  const end: Pt = [box.x - box.w / 2 - 2, box.y];
  return n === 1 ? [c, end] : [c, leftOf(LBB), rightOf(LBB), end];
}

function stepSim(sim: Sim, dt: number, rng: Rng, lambda: number): Sim {
  const t = sim.t + dt;
  let nextId = sim.nextId;
  let rr = sim.rr;
  let { util, thr, lat, err, served, failed } = sim;
  const servers: Srv[] = sim.servers.map((s) => ({ ...s, queue: s.queue.slice(), busy: s.busy.map((j) => ({ ...j })) }));
  const boxes = serverBoxes(servers);
  const fresh: Packet<PM>[] = [];
  let completions = 0;

  const respond = (client: number, from: Pt, outcome: "ok" | "slow" | "fail", viaLb: boolean) => {
    const c = rightOf(CLIENTS[client]);
    const route: Pt[] = viaLb ? [from, rightOf(LBB), leftOf(LBB), c] : [from, c];
    fresh.push({ id: nextId++, route, t: 0, dur: HOP, color: outcome === "ok" ? OUT.ok : outcome === "slow" ? OUT.slow : OUT.fail, r: 4.2, meta: { kind: "resp", client } });
    if (outcome === "fail") {
      failed++;
      err += (1 - err) * 0.06;
    } else {
      err += (0 - err) * 0.06;
    }
  };

  // Finish restarts, apply pending upgrades, and fail work on servers that are not up.
  servers.forEach((s, i) => {
    if (s.restartAt !== null && t >= s.restartAt + RESTART) {
      s.tier = s.pendingTier ?? s.tier;
      s.pendingTier = null;
      s.restartAt = null;
    }
    if (!isUp(s, t) && (s.queue.length || s.busy.length)) {
      const b = boxes[i];
      for (const j of [...s.busy, ...s.queue]) respond(j.client, [b.x - b.w / 2 - 2, b.y], "fail", servers.length > 1);
      s.queue = [];
      s.busy = [];
    }
  });

  // Packets in flight.
  const { moving, arrived } = advancePackets(sim.packets, dt);
  for (const p of arrived) {
    if (p.meta.kind !== "req") continue;
    const { client, server } = p.meta;
    const idx = servers.findIndex((s) => s.id === server);
    const end = p.route[p.route.length - 1];
    if (idx < 0 || !isUp(servers[idx], t)) {
      respond(client, end, "fail", servers.length > 1);
      continue;
    }
    const s = servers[idx];
    const job: Job = { id: p.id, client, arrived: t, left: exponential(rng, 1 / SVC) };
    if (s.busy.length < slots(s)) s.busy.push(job);
    else if (s.queue.length < QMAX) s.queue.push(job);
    else respond(client, end, "fail", servers.length > 1);
  }

  // Service.
  let busySlots = 0;
  let totalSlots = 0;
  servers.forEach((s, i) => {
    if (!isUp(s, t)) return;
    const b = boxes[i];
    const still: Job[] = [];
    for (const j of s.busy) {
      j.left -= dt;
      if (j.left <= 0) {
        const ms = (t - j.arrived) * 100;
        completions++;
        served++;
        lat += (ms - lat) * 0.12;
        respond(j.client, [b.x - b.w / 2 - 2, b.y], ms < 100 ? "ok" : "slow", servers.length > 1);
      } else still.push(j);
    }
    while (still.length < slots(s) && s.queue.length) {
      const j = s.queue.shift() as Job;
      still.push(j);
    }
    s.busy = still;
    busySlots += s.busy.length;
    totalSlots += slots(s);
  });

  // New arrivals (Poisson).
  let nextArrival = sim.nextArrival - dt;
  const rate = (lambda / SLOW) * (t < sim.spikeUntil ? 3 : 1);
  let spawned = 0;
  while (nextArrival <= 0 && spawned < 8) {
    spawned++;
    nextArrival += exponential(rng, rate);
    const client = Math.floor(rng() * 3);
    const n = servers.length;
    let target = -1;
    if (n === 1) target = 0;
    else {
      for (let k = 0; k < n; k++) {
        const cand = (rr + k) % n;
        if (isUp(servers[cand], t)) {
          target = cand;
          rr = cand + 1;
          break;
        }
      }
    }
    if (target < 0) {
      respond(client, leftOf(LBB), "fail", false);
      continue;
    }
    fresh.push({
      id: nextId++,
      route: reqRoute(client, boxes[target], n),
      t: 0,
      dur: HOP,
      color: OUT.req,
      meta: { kind: "req", client, server: servers[target].id },
    });
  }
  if (nextArrival <= 0) nextArrival = exponential(rng, rate);

  util = ewma(util, totalSlots ? busySlots / totalSlots : 0, dt, 1.0);
  thr = ewma(thr, (completions / Math.max(dt, 1e-3)) * SLOW, dt, 1.5);
  let sampleT = sim.sampleT + dt;
  let hist = sim.hist;
  if (sampleT >= 0.25) {
    sampleT = 0;
    hist = [...hist.slice(-79), { lat, util }];
  }

  return { ...sim, t, nextId, nextArrival, rr, servers, packets: [...moving, ...fresh], util, thr, lat, err, sampleT, hist, served, failed };
}

function ServerBox({ s, b, index, t }: { s: Srv; b: Box; index: number; t: number }) {
  const up = isUp(s, t);
  const x0 = b.x - b.w / 2;
  const y0 = b.y - b.h / 2;
  const state = t < s.downUntil ? "crashed" : restarting(s, t) ? "resizing…" : t < s.bootUntil ? "booting…" : null;
  const vcpu = slots(s);
  const col = up ? C.blue : C.faint;
  const sq = 8;
  const perRow = 8;
  const rows = Math.ceil(vcpu / perRow);
  const compact = b.h < 38 + rows * 11;
  return (
    <g className="pi-pop">
      <rect
        x={x0}
        y={y0}
        width={b.w}
        height={b.h}
        rx={10}
        fill={up ? "#fff" : "#f4f4f5"}
        stroke={state === "crashed" ? C.red : up ? C.blue : C.faint}
        strokeWidth={up ? 1.6 : 2.2}
        strokeDasharray={up ? undefined : "5 4"}
        filter="drop-shadow(0 1px 1.5px rgba(24,24,27,0.10))"
        style={{ transition: "all 400ms" }}
      />
      <rect x={x0 + 7} y={y0 + 7} width={22} height={22} rx={6} fill={col} fillOpacity={0.12} />
      <KindIcon kind="server" color={col} x={x0 + 18} y={y0 + 18} size={17} />
      <text x={x0 + 36} y={y0 + 17} fontSize={12} fontWeight={600} fill={C.ink}>
        Server {index + 1}
      </text>
      <text x={x0 + 36} y={y0 + 29} fontSize={10} fill={state ? C.red : C.muted}>
        {state ?? `${vcpu} vCPU`}
      </text>
      {compact ? (
        <LoadBarSvg x={x0 + 8} y={y0 + b.h - 7} w={b.w - 16} u={s.busy.length / vcpu} />
      ) : (
        Array.from({ length: vcpu }, (_, k) => (
          <rect
            key={k}
            x={x0 + 8 + (k % perRow) * (sq + 3)}
            y={y0 + 37 + Math.floor(k / perRow) * (sq + 3)}
            width={sq}
            height={sq}
            rx={2}
            fill={k < s.busy.length ? C.blue : "#e4e4e7"}
          />
        ))
      )}
      <QueueDots x={x0 - 3} y={b.y} n={s.queue.length} max={QMAX} color={s.queue.length >= QMAX ? C.red : C.blue} gap={8} r={3.2} />
    </g>
  );
}

export function ScaleOutSimulator() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [rng, setRng] = useState<Rng>(() => mulberry32(42));
  const [sim, setSim] = useState<Sim>(initSim);
  const [lambda, setLambda] = useState(35);

  useAnimationFrame(running, (dt) => setSim(stepSim(sim, dt, rng, lambda)));

  const t = sim.t;
  const n = sim.servers.length;
  const boxes = serverBoxes(sim.servers);
  const fleetTier = Math.max(...sim.servers.map((s) => s.pendingTier ?? s.tier));
  const resizing = sim.servers.some((s) => s.restartAt !== null);
  const upServers = sim.servers.filter((s) => isUp(s, t));
  const capacity = upServers.reduce((a, s) => a + slots(s) * PER_VCPU, 0);
  const offered = lambda * (t < sim.spikeUntil ? 3 : 1);
  const cost = sim.servers.reduce((a, s) => a + TIERS[s.pendingTier ?? s.tier].price, 0);
  const crashed = sim.servers.some((s) => t < s.downUntil);

  let story: string;
  if (resizing && n === 1)
    story = "Scaling up means stopping the machine and restarting it on bigger hardware. With one server that is downtime: every request fails until it is back.";
  else if (resizing) story = "Rolling resize: one server restarts at a time while the load balancer sends traffic to the others. Slower to finish, but no outage.";
  else if (crashed && n === 1) story = "The only server crashed. One machine is a single point of failure: no server, no service.";
  else if (crashed) story = "Server 1 crashed and the load balancer routes around it. Capacity dropped, but users still get answers.";
  else if (fleetTier === 3 && n === 1 && sim.util > 0.9)
    story = "This is the biggest machine our toy cloud sells and it is still saturated. Vertical scaling has hit its ceiling: scale out instead.";
  else if (sim.err > 0.05) story = "Overloaded: queues are full, so new requests are rejected (red). Add capacity, up or out.";
  else if (sim.util > 0.8) story = "Utilization above 80%: requests now wait in the queue (dots left of the server) and latency climbs fast. Small load increases now hurt a lot.";
  else if (sim.util < 0.3 && t > 3 && cost > 0.2) story = "Lots of idle capacity. In production an autoscaler would now remove servers to save money.";
  else story = "Blue dots are requests, green/orange are fast/slow responses. Push the traffic slider up until the server struggles, then fix it by scaling up or out.";

  const reset = () => {
    setRng(() => mulberry32(42));
    setSim(initSim());
    setLambda(35);
  };
  const scaleUp = () =>
    setSim({
      ...sim,
      servers: sim.servers.map((s, i) => ({ ...s, pendingTier: Math.min(3, s.tier + 1), restartAt: t + 0.1 + i * (RESTART + 0.25) })),
    });
  const scaleOut = () => setSim({ ...sim, servers: [...sim.servers, newServer(Math.max(...sim.servers.map((s) => s.id)) + 1, fleetTier, t, true)] });
  const scaleIn = () => setSim({ ...sim, servers: sim.servers.slice(0, -1) });
  const crash = () => setSim({ ...sim, servers: sim.servers.map((s, i) => (i === 0 ? { ...s, downUntil: t + 3 } : s)) });
  const spike = () => setSim({ ...sim, spikeUntil: t + 4 });

  return (
    <Figure
      title="Scale it: up (bigger box) or out (more boxes)"
      caption={
        <>
          The animation runs in 10× slow motion. Each vCPU serves one request at a time (40 ms on average, so 25 req/s per vCPU); extra requests wait in
          a queue of at most {QMAX}, and beyond that they are rejected. Try: traffic to 150 → scale up twice → crash the server → scale out instead.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Offered traffic" value={lambda} min={10} max={500} step={5} onChange={setLambda} format={(v) => `${v} req/s`} />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={scaleUp} disabled={fleetTier >= 3 || resizing} variant="primary" title="Replace each server with the next size up">
                Scale up {fleetTier >= 3 ? "(max size)" : `→ ${TIERS[fleetTier + 1].vcpu} vCPU`}
              </Button>
              <Button onClick={scaleOut} disabled={n >= MAX_SERVERS} variant="primary">
                Scale out +1
              </Button>
              <Button onClick={scaleIn} disabled={n <= 1}>
                −1
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Offered / capacity" value={`${Math.round(offered)} / ${Math.round(capacity)}`} sub="req/s" />
            <Readout label="CPU utilization" value={pct(sim.util, 0)} color={loadColor(sim.util)} />
            <Readout label="Avg latency" value={`${Math.round(sim.lat)} ms`} sub="queue wait + service" />
            <Readout label="Errors" value={pct(sim.err, 1)} color={sim.err > 0.02 ? C.red : undefined} sub="recent requests" />
            <Readout label="Throughput" value={`${Math.round(sim.thr)} req/s`} />
            <Readout label="Cost" value={`$${cost.toFixed(2)}/h`} sub={`${n} × ${TIERS[fleetTier].vcpu} vCPU`} />
          </Readouts>
          <div className="grid gap-2 sm:grid-cols-2">
            <MiniChart label="Latency (last 20 s)" right={`${Math.round(sim.lat)} ms`} series={[{ values: sim.hist.map((h) => h.lat), color: C.orange }]} yMax={600} refLine={{ y: 200, label: "200 ms SLO" }} />
            <MiniChart label="CPU utilization" right={pct(sim.util, 0)} series={[{ values: sim.hist.map((h) => h.util), color: C.blue }]} yMax={1} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PlayPause playing={playing} onChange={setPlaying} />
            <Button onClick={spike}>Flash crowd ×3</Button>
            <Button onClick={crash}>Crash server 1</Button>
            <div className="flex-1" />
            <Button onClick={reset} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={CW} height={CH} ariaLabel="Clients sending requests to one or more servers, with queues and CPU slots">
          {CLIENTS.map((c, i) =>
            n === 1 ? (
              <Wire key={i} pts={[rightOf(c), [boxes[0].x - boxes[0].w / 2, boxes[0].y]]} arrow />
            ) : (
              <Wire key={i} pts={[rightOf(c), leftOf(LBB)]} arrow />
            ),
          )}
          {n > 1 && boxes.map((b, i) => <Wire key={`s${i}`} pts={[rightOf(LBB), [b.x - b.w / 2, b.y]]} arrow />)}
          {CLIENTS.map((c, i) => (
            <ArchNode key={i} {...c} kind="client" label={CLIENT_NAMES[i]} sub="client" />
          ))}
          {n > 1 && (
            <g className="pi-pop">
              <ArchNode {...LBB} kind="lb" label="Load balancer" sub="round robin" />
            </g>
          )}
          {sim.servers.map((s, i) => (
            <ServerBox key={s.id} s={s} b={boxes[i]} index={i} t={t} />
          ))}
          <PacketLayer packets={sim.packets} />
          {t < sim.spikeUntil && (
            <CanvasText x={62} y={26} color={C.red} weight={700} size={12}>
              flash crowd ×3
            </CanvasText>
          )}
        </ArchCanvas>
      </div>
    </Figure>
  );
}

// ==================================================================
// 2. The hockey stick: latency vs utilization for an M/M/1 queue.
// ==================================================================

const S_MS = 10; // mean service time in ms (so one server handles 100 req/s)
const LN100 = Math.log(100);
const mm1Mean = (r: number) => S_MS / (1 - r);
const mm1P99 = (r: number) => (LN100 * S_MS) / (1 - r);

/** Erlang C: probability an arrival has to wait in an M/M/c queue with offered load a = λ/μ. */
function erlangC(c: number, a: number): number {
  let sum = 0;
  let term = 1;
  for (let k = 0; k < c; k++) {
    if (k > 0) term *= a / k;
    sum += term;
  }
  const termC = (term * a) / c;
  const rho = a / c;
  const top = termC / (1 - rho);
  return top / (sum + top);
}
const mmcMean = (c: number, r: number) => S_MS + (erlangC(c, c * r) * S_MS) / (c * (1 - r));

function simulateMM1(rho: number, n: number, seed: number) {
  const rng = mulberry32(seed);
  const lam = rho / S_MS;
  const mu = 1 / S_MS;
  let w = 0;
  const ts: number[] = [];
  for (let i = 0; i < n + 2000; i++) {
    const s = exponential(rng, mu);
    if (i >= 2000) ts.push(w + s);
    w = Math.max(0, w + s - exponential(rng, lam));
  }
  ts.sort((a, b) => a - b);
  return { mean: ts.reduce((a, b) => a + b, 0) / ts.length, p99: ts[Math.floor(0.99 * ts.length)] };
}

export function HockeyStick() {
  const [rho, setRho] = useState(0.5);
  const [showP99, setShowP99] = useState(true);
  const [showPool, setShowPool] = useState(false);
  const [runs, setRuns] = useState<{ rho: number; mean: number; p99: number }[]>([]);

  const L = rho / (1 - rho);
  const mean = mm1Mean(rho);
  const p99 = mm1P99(rho);
  const pooled = mmcMean(4, rho);

  const simulate = () => {
    const r = simulateMM1(rho, 20000, 900 + runs.length * 17);
    setRuns([...runs, { rho, ...r }]);
  };

  const shown = Math.min(Math.round(L), 28);
  return (
    <Figure
      title="Why latency explodes near 100% utilization"
      caption={
        <>
          One server with random (Poisson) arrivals and random service times averaging 10 ms: the M/M/1 queue. Drag the orange handle along the
          curve or use the slider. Then press <strong>Simulate</strong> to push 20,000 random requests through a simulated server at that load and
          see where the measured average lands.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Utilization ρ = λ / μ" value={rho} min={0.02} max={0.97} step={0.01} onChange={setRho} format={(v) => pct(v, 0)} hint="μ = 100 req/s, so λ = ρ × 100 req/s" />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Toggle label="Show p99" checked={showP99} onChange={setShowP99} />
              <Toggle label="4 servers, one shared queue" checked={showPool} onChange={setShowPool} />
            </div>
          </ControlGrid>
          <Readouts cols={5}>
            <Readout label="Arrivals λ" value={`${Math.round(rho * 100)}/s`} />
            <Readout label="Mean latency" value={`${fmt(mean, 0)} ms`} color={C.blue} sub={`${fmt(1 / (1 - rho), 1)}× service time`} />
            <Readout label="p99 latency" value={`${fmt(p99, 0)} ms`} sub="4.6 × mean" />
            <Readout label="In system L" value={fmt(L, 1)} sub="ρ / (1 − ρ)" />
            <Readout label="Pooled (4 servers)" value={`${fmt(pooled, 1)} ms`} color={C.aqua} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={simulate} variant="primary">
              Simulate 20,000 requests at {pct(rho, 0)}
            </Button>
            <Button onClick={() => setRuns([])} variant="ghost" disabled={!runs.length}>
              Clear runs
            </Button>
          </div>
        </div>
      }
    >
      <Plot
        x={[0, 1]}
        y={[0, 400]}
        height={330}
        xLabel="utilization ρ"
        yLabel="response time (ms)"
        formatX={(v) => `${Math.round(v * 100)}%`}
        xTicks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
        ariaLabel="Mean and p99 response time versus utilization for an M/M/1 queue"
      >
        {(s) => (
          <>
            <rect x={s.x(0.7)} y={s.top} width={s.x(0.85) - s.x(0.7)} height={s.bottom - s.top} fill={C.yellow} opacity={0.08} />
            <rect x={s.x(0.85)} y={s.top} width={s.x(1) - s.x(0.85)} height={s.bottom - s.top} fill={C.red} opacity={0.07} />
            <Label s={s} x={0.86} y={385} color={C.red} size={11}>
              danger zone
            </Label>
            {showP99 && <FnPath s={s} f={mm1P99} to={0.995} color={C.blue} dash="6 5" width={2} />}
            {showPool && <FnPath s={s} f={(r) => mmcMean(4, r)} to={0.995} color={C.aqua} width={2.5} />}
            <FnPath s={s} f={mm1Mean} to={0.995} color={C.blue} width={2.75} />
            <VLine s={s} x={rho} color={C.orange} />
            {runs.map((r, i) => (
              <g key={i}>
                <Dot s={s} x={r.rho} y={Math.min(r.mean, 399)} r={5} color={C.orange} />
                {showP99 && <circle cx={s.x(r.rho)} cy={s.y(Math.min(r.p99, 399))} r={5} fill="#fff" stroke={C.orange} strokeWidth={2} />}
              </g>
            ))}
            <DragPoint s={s} x={rho} y={Math.min(mean, 400)} color={C.orange} label="Operating point" xRange={[0.02, 0.97]} step={0.01} onChange={(x) => setRho(Math.round(Math.min(0.97, Math.max(0.02, x)) * 100) / 100)} />
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "M/M/1 mean = S / (1 − ρ)", color: C.blue },
          ...(showP99 ? [{ label: "M/M/1 p99 ≈ 4.6 S / (1 − ρ)", color: C.blue, dash: true }] : []),
          ...(showPool ? [{ label: "M/M/4 mean (shared queue)", color: C.aqua }] : []),
          { label: "Simulated mean (hollow: p99)", color: C.orange, shape: "dot" as const },
        ]}
      />
      <div className="mt-4 rounded-xl bg-zinc-50 px-3 py-2 ring-1 ring-zinc-200">
        <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">Average requests in the system at {pct(rho, 0)}</div>
        <div className="min-w-0 overflow-hidden">
          {/* The queue grows to the left, so a phone shows the end next to the server. */}
          <svg viewBox="0 0 640 44" className="mt-1 block h-auto w-full max-sm:float-right max-sm:w-[34rem]" aria-hidden>
            <rect x={560} y={6} width={72} height={32} rx={8} fill="#fff" stroke={C.blue} strokeWidth={1.6} />
            <KindIcon kind="server" color={C.blue} x={578} y={22} size={16} />
            <text x={592} y={26} fontSize={11} fontWeight={600} fill={C.ink}>
              server
            </text>
            {Array.from({ length: shown }, (_, i) => (
              <circle key={i} cx={548 - i * 19} cy={22} r={7} fill={i === 0 ? C.blue : C.orange} opacity={i === 0 ? 1 : 0.85} />
            ))}
            {Math.round(L) > shown && (
              <text x={548 - shown * 19} y={26} textAnchor="end" fontSize={12} fontWeight={700} fill={C.red}>
                +{Math.round(L) - shown}
              </text>
            )}
            {Math.round(L) === 0 && (
              <text x={540} y={26} textAnchor="end" fontSize={12} fill={C.muted}>
                usually nobody waiting
              </text>
            )}
          </svg>
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 3. Stateless vs stateful servers.
// ==================================================================

type Mode = "memory" | "sticky" | "shared";
const USERS = ["Alice", "Bob", "Cara"] as const;
const UCOL = [C.blue, C.orange, C.aqua];
const UBOX: Box[] = [0, 1, 2].map((i) => ({ x: 82, y: 70 + i * 95, w: 150, h: 50 }));
const SLB: Box = { x: 288, y: 165, w: 104, h: 48 };
const SBOX: Box[] = [0, 1, 2].map((i) => ({ x: 470, y: 70 + i * 95, w: 132, h: 66 }));
const STORE: Box = { x: 645, y: 165, w: 120, h: 56 };

type SPM =
  | { kind: "req"; user: number; server: number }
  | { kind: "toStore"; user: number; server: number }
  | { kind: "fromStore"; user: number; server: number }
  | { kind: "resp"; user: number; ok: boolean; count: number | null };

type SState = {
  t: number;
  nextId: number;
  packets: Packet<SPM>[];
  mem: number[][];
  store: number[];
  truth: number[];
  seen: (number | null)[];
  seenOk: (boolean | null)[];
  down: boolean[];
  pin: (number | null)[];
  rr: number;
  served: number;
  wrong: number;
  failed: number;
  nextAuto: number;
};

function initS(): SState {
  return {
    t: 0,
    nextId: 1,
    packets: [],
    mem: [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
    store: [0, 0, 0],
    truth: [0, 0, 0],
    seen: [null, null, null],
    seenOk: [null, null, null],
    down: [false, false, false],
    pin: [null, null, null],
    rr: 0,
    served: 0,
    wrong: 0,
    failed: 0,
    nextAuto: 0.4,
  };
}

const sEdge = (i: number): Pt => [SBOX[i].x - SBOX[i].w / 2, SBOX[i].y];
const uEdge = (u: number): Pt => rightOf(UBOX[u]);

function sendReq(st: SState, user: number, mode: Mode): SState {
  const alive = [0, 1, 2].filter((i) => !st.down[i]);
  let rr = st.rr;
  const pin = st.pin.slice();
  let server = -1;
  if (alive.length) {
    if (mode === "sticky" && pin[user] !== null && !st.down[pin[user] as number]) server = pin[user] as number;
    else {
      server = alive[rr % alive.length];
      rr++;
      if (mode === "sticky") pin[user] = server;
    }
  }
  const nextId = st.nextId + 1;
  if (server < 0) {
    return {
      ...st,
      nextId,
      packets: [...st.packets, { id: st.nextId, route: [leftOf(SLB), uEdge(user)], t: 0, dur: 0.5, color: OUT.fail, meta: { kind: "resp", user, ok: false, count: null } }],
    };
  }
  return {
    ...st,
    rr,
    pin,
    nextId,
    packets: [
      ...st.packets,
      { id: st.nextId, route: [uEdge(user), leftOf(SLB), rightOf(SLB), sEdge(server)], t: 0, dur: 0.9, color: UCOL[user], meta: { kind: "req", user, server } },
    ],
  };
}

function stepS(st: SState, dt: number, mode: Mode, auto: boolean, rng: Rng): SState {
  const t = st.t + dt;
  let nextId = st.nextId;
  const mem = st.mem.map((r) => r.slice());
  const store = st.store.slice();
  const truth = st.truth.slice();
  const seen = st.seen.slice();
  const seenOk = st.seenOk.slice();
  let { served, wrong, failed } = st;
  const fresh: Packet<SPM>[] = [];
  const resp = (user: number, server: number, ok: boolean, count: number | null) =>
    fresh.push({
      id: nextId++,
      route: [sEdge(server), rightOf(SLB), leftOf(SLB), uEdge(user)],
      t: 0,
      dur: 0.9,
      color: count === null ? OUT.fail : ok ? OUT.ok : OUT.fail,
      text: count === null ? "502" : `cart ${count}`,
      meta: { kind: "resp", user, ok, count },
    });

  const { moving, arrived } = advancePackets(st.packets, dt);
  for (const p of arrived) {
    const m = p.meta;
    if (m.kind === "req") {
      if (st.down[m.server]) resp(m.user, m.server, false, null);
      else if (mode === "shared")
        fresh.push({ id: nextId++, route: [rightOf(SBOX[m.server]), leftOf(STORE)], t: 0, dur: 0.35, color: UCOL[m.user], r: 3.5, meta: { kind: "toStore", user: m.user, server: m.server } });
      else {
        mem[m.server][m.user] += 1;
        truth[m.user] += 1;
        const c = mem[m.server][m.user];
        resp(m.user, m.server, c === truth[m.user], c);
      }
    } else if (m.kind === "toStore") {
      store[m.user] += 1;
      truth[m.user] += 1;
      fresh.push({ id: nextId++, route: [leftOf(STORE), rightOf(SBOX[m.server])], t: 0, dur: 0.35, color: UCOL[m.user], r: 3.5, meta: { kind: "fromStore", user: m.user, server: m.server } });
    } else if (m.kind === "fromStore") {
      if (st.down[m.server]) resp(m.user, m.server, false, null);
      else resp(m.user, m.server, true, store[m.user]);
    } else {
      seen[m.user] = m.count;
      seenOk[m.user] = m.count === null ? false : m.ok;
      if (m.count === null) failed++;
      else if (m.ok) served++;
      else wrong++;
    }
  }
  let next: SState = { ...st, t, nextId, mem, store, truth, seen, seenOk, served, wrong, failed, packets: [...moving, ...fresh] };
  if (auto) {
    let nextAuto = st.nextAuto - dt;
    if (nextAuto <= 0) {
      nextAuto = 0.55 + rng() * 0.4;
      next = sendReq(next, Math.floor(rng() * 3), mode);
    }
    next = { ...next, nextAuto };
  }
  return next;
}

const MODE_TEXT: Record<Mode, string> = {
  memory:
    "Each server keeps the cart in its own memory. Round robin sends a user's next request to a different server, which has never seen their earlier items, so the cart they see jumps around (red).",
  sticky:
    "Sticky sessions pin each user to one server (via a cookie). Carts look right… until that server dies or is removed: its users are re-pinned elsewhere and their carts are gone. Load can also become uneven.",
  shared:
    "Servers are stateless: the cart lives in a shared session store (e.g. Redis). Any server can handle any request, and crashing a server loses nothing. The cost: one extra network hop per request.",
};

export function StatelessDemo() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [mode, setMode] = useState<Mode>("memory");
  const [st, setSt] = useState<SState>(initS);
  const [auto, setAuto] = useState(true);
  const [rng, setRng] = useState<Rng>(() => mulberry32(5));

  useAnimationFrame(running, (dt) => setSt(stepS(st, dt, mode, auto, rng)));

  const changeMode = (m: Mode) => {
    setMode(m);
    setSt(initS());
    setRng(() => mulberry32(5));
  };
  const toggleCrash = () => {
    const down = st.down.slice();
    const mem = st.mem.map((r) => r.slice());
    down[1] = !down[1];
    if (down[1]) mem[1] = [0, 0, 0];
    setSt({ ...st, down, mem });
  };

  return (
    <Figure
      title="Where does the session live?"
      caption="Each request adds one item to the user's cart and returns the cart size that server sees. Green = correct, red = wrong cart or error. Switch the mode, then crash Server 2 in each mode."
      controls={
        <div className="space-y-4">
          <Segmented
            label="Session state"
            value={mode}
            onChange={changeMode}
            options={[
              { value: "memory", label: "In server memory" },
              { value: "sticky", label: "Sticky sessions" },
              { value: "shared", label: "Shared store (stateless)" },
            ]}
          />
          <Readouts cols={3}>
            <Readout label="Correct carts" value={st.served} color={OUT.ok} />
            <Readout label="Wrong carts" value={st.wrong} color={st.wrong ? OUT.fail : undefined} />
            <Readout label="Errors (5xx)" value={st.failed} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            {USERS.map((u, i) => (
              <Button key={u} onClick={() => setSt(sendReq(st, i, mode))}>
                <span className="size-2.5 rounded-full" style={{ background: UCOL[i] }} />
                {u}: add item
              </Button>
            ))}
            <Toggle label="Auto traffic" checked={auto} onChange={setAuto} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PlayPause playing={playing} onChange={setPlaying} />
            <Button onClick={toggleCrash} variant="primary">
              {st.down[1] ? "Restart Server 2" : "Crash Server 2"}
            </Button>
            <div className="flex-1" />
            <Button onClick={() => changeMode(mode)} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{MODE_TEXT[mode]}</Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={720} height={330} ariaLabel="Three users, a load balancer, three servers and an optional session store">
          {UBOX.map((b, i) => (
            <Wire key={`u${i}`} pts={[rightOf(b), leftOf(SLB)]} />
          ))}
          {SBOX.map((b, i) => (
            <Wire key={`s${i}`} pts={[rightOf(SLB), leftOf(b)]} arrow />
          ))}
          {mode === "shared" && SBOX.map((b, i) => <Wire key={`st${i}`} pts={[rightOf(b), leftOf(STORE)]} dash="4 4" />)}
          {UBOX.map((b, i) => (
            <ArchNode
              key={i}
              {...b}
              kind="user"
              color={UCOL[i]}
              label={USERS[i]}
              sub={`added ${st.truth[i]} · sees ${st.seen[i] ?? "–"}`}
              badge={st.seenOk[i] === null ? undefined : st.seenOk[i] ? "ok" : "wrong"}
              badgeColor={st.seenOk[i] ? OUT.ok : OUT.fail}
            />
          ))}
          <ArchNode {...SLB} kind="lb" label="LB" sub={mode === "sticky" ? "sticky cookie" : "round robin"} />
          {SBOX.map((b, i) => (
            <ArchNode key={i} {...b} kind="server" label={`Server ${i + 1}`} sub={mode === "shared" ? "stateless" : "memory:"} status={st.down[i] ? "down" : "ok"}>
              {mode !== "shared" &&
                [0, 1, 2].map((u) => (
                  <g key={u} opacity={st.down[i] ? 0.3 : 1}>
                    <rect x={b.x - b.w / 2 + 44 + u * 27} y={b.y + 13} width={24} height={14} rx={4} fill={UCOL[u]} opacity={0.16} />
                    <text x={b.x - b.w / 2 + 56 + u * 27} y={b.y + 24} textAnchor="middle" fontSize={10} fontWeight={700} fill={UCOL[u]}>
                      {USERS[u][0]}:{st.mem[i][u]}
                    </text>
                  </g>
                ))}
            </ArchNode>
          ))}
          {mode === "shared" && (
            <g className="pi-pop">
              <ArchNode {...STORE} kind="store" label="Session store" sub="Redis">
                {[0, 1, 2].map((u) => (
                  <text key={u} x={STORE.x - 40 + u * 34} y={STORE.y + 42} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={UCOL[u]}>
                    {USERS[u][0]}:{st.store[u]}
                  </text>
                ))}
              </ArchNode>
            </g>
          )}
          <PacketLayer packets={st.packets} />
        </ArchCanvas>
      </div>
    </Figure>
  );
}

// ==================================================================
// 4. Find the bottleneck: a puzzle.
// ==================================================================

type Cfg = { app: number; cache: boolean; replicas: number; shards: number; bigDb: boolean };
type Level = { name: string; story: string; demand: number; appCap: number; dbCap: number; reads: number; writes: number; hit: number; start: Cfg; par: number };

const LEVELS: Level[] = [
  {
    name: "Launch day",
    story: "Traffic is 1,500 req/s. Each app server handles 500 req/s. Each request makes 1 DB read and 0.1 writes; the DB handles 5,000 queries/s.",
    demand: 1500,
    appCap: 500,
    dbCap: 5000,
    reads: 1,
    writes: 0.1,
    hit: 0.9,
    start: { app: 1, cache: false, replicas: 0, shards: 1, bigDb: false },
    par: 3,
  },
  {
    name: "Viral feed",
    story: "Traffic is 3,000 req/s. App servers handle 1,000 req/s each. Rendering a feed makes 3 DB reads and 0.1 writes. A cache would absorb 90% of reads.",
    demand: 3000,
    appCap: 1000,
    dbCap: 5000,
    reads: 3,
    writes: 0.1,
    hit: 0.9,
    start: { app: 4, cache: false, replicas: 0, shards: 1, bigDb: false },
    par: 1,
  },
  {
    name: "Write storm",
    story: "An IoT ingest API: 6,000 req/s, each doing 1.5 DB writes and 0.2 reads. App servers handle 1,500 req/s; the DB 5,000 queries/s (10,000 on the biggest box).",
    demand: 6000,
    appCap: 1500,
    dbCap: 5000,
    reads: 0.2,
    writes: 1.5,
    hit: 0.9,
    start: { app: 5, cache: false, replicas: 0, shards: 1, bigDb: false },
    par: 2,
  },
];

type Utils = { lb: number; app: number; cache: number; primary: number; replica: number };

function utilsOf(L: Level, c: Cfg): Utils {
  const readsToDb = L.demand * L.reads * (c.cache ? 1 - L.hit : 1);
  const perShardReads = readsToDb / c.shards;
  const perShardWrites = (L.demand * L.writes) / c.shards;
  const dbCap = L.dbCap * (c.bigDb ? 2 : 1);
  return {
    lb: L.demand / 50000,
    app: L.demand / (c.app * L.appCap),
    cache: c.cache ? (L.demand * L.reads) / 100000 : 0,
    primary: (perShardWrites + perShardReads / (c.replicas + 1)) / dbCap,
    replica: c.replicas ? perShardReads / (c.replicas + 1) / L.dbCap : 0,
  };
}

const TIER_NAME: Record<keyof Utils, string> = { lb: "load balancer", app: "app tier", cache: "cache", primary: "DB primary", replica: "DB replicas" };

function bottleneck(u: Utils): keyof Utils {
  return (Object.keys(u) as (keyof Utils)[]).reduce((a, b) => (u[b] > u[a] ? b : a));
}

type Move = "app" | "cache" | "replica" | "shard" | "bigDb";
const MOVE_LABEL: Record<Move, string> = { app: "+ App server", cache: "+ Cache", replica: "+ Read replica", shard: "+ DB shard", bigDb: "Bigger DB box" };

type Puff = { id: number; x: number; y: number; t: number; color: string };
type GPM = { drop: boolean };
type GState = { t: number; nextId: number; acc: number; packets: Packet<GPM>[]; puffs: Puff[] };

const GU: Box = { x: 56, y: 165, w: 96, h: 50 };
const GLB: Box = { x: 178, y: 165, w: 84, h: 46 };
const GCACHE: Box = { x: 470, y: 46, w: 104, h: 44 };

function appBoxes(n: number): Box[] {
  const top = 26;
  const avail = 300 - top;
  const gap = 5;
  const h = Math.min(36, (avail - gap * (n - 1)) / n);
  const total = n * h + (n - 1) * gap;
  const start = 165 - total / 2 + h / 2 + 10;
  return Array.from({ length: n }, (_, i) => ({ x: 318, y: start + i * (h + gap), w: 112, h }));
}
function shardBoxes(n: number): Box[] {
  const ys = n === 1 ? [190] : Array.from({ length: n }, (_, i) => 110 + (i * 190) / (n - 1));
  return ys.map((y) => ({ x: 580, y, w: 104, h: n > 3 ? 40 : 46 }));
}
const replicaPos = (shard: Box, k: number): Pt => [shard.x + shard.w / 2 + 16 + k * 22, shard.y];

function stepG(g: GState, dt: number, rng: Rng, L: Level, c: Cfg): GState {
  const t = g.t + dt;
  let nextId = g.nextId;
  const u = utilsOf(L, c);
  const { moving, arrived } = advancePackets(g.packets, dt);
  const puffs = g.puffs.filter((p) => t - p.t < 0.6);
  for (const p of arrived) {
    const [x, y] = p.route[p.route.length - 1];
    puffs.push({ id: nextId++, x, y, t, color: p.meta.drop ? OUT.fail : OUT.ok });
  }
  let acc = g.acc + dt * 7;
  const fresh: Packet<GPM>[] = [];
  const apps = appBoxes(c.app);
  const shards = shardBoxes(c.shards);
  while (acc >= 1) {
    acc -= 1;
    const dropAt = (util: number) => util > 1 && rng() < 1 - 1 / util;
    const route: Pt[] = [rightOf(GU), leftOf(GLB), rightOf(GLB)];
    let drop = false;
    const a = apps[Math.floor(rng() * apps.length)];
    route.push(leftOf(a));
    if (dropAt(u.app)) drop = true;
    else {
      route.push(rightOf(a));
      const isRead = rng() < L.reads / (L.reads + L.writes);
      const sh = shards[Math.floor(rng() * shards.length)];
      if (isRead && c.cache && rng() < L.hit) route.push(leftOf(GCACHE));
      else {
        if (isRead && c.cache) route.push(leftOf(GCACHE));
        const k = isRead ? Math.floor(rng() * (c.replicas + 1)) : 0;
        if (k === 0) {
          route.push(leftOf(sh));
          drop = dropAt(u.primary);
        } else {
          route.push(replicaPos(sh, k - 1));
          drop = dropAt(u.replica);
        }
      }
    }
    fresh.push({ id: nextId++, route, t: 0, dur: 0.35 * (route.length - 1), color: OUT.req, r: 4, meta: { drop } });
  }
  return { t, nextId, acc, packets: [...moving, ...fresh], puffs };
}

export function BottleneckGame() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [lv, setLv] = useState(0);
  const L = LEVELS[lv];
  const [cfg, setCfg] = useState<Cfg>(LEVELS[0].start);
  const [moves, setMoves] = useState(0);
  const [wasted, setWasted] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [meters, setMeters] = useState(true);
  const [g, setG] = useState<GState>({ t: 0, nextId: 1, acc: 0, packets: [], puffs: [] });
  const [rng] = useState<Rng>(() => mulberry32(77));

  useAnimationFrame(running, (dt) => setG(stepG(g, dt, rng, L, cfg)));

  const u = utilsOf(L, cfg);
  const worst = Math.max(...Object.values(u));
  const thr = L.demand / Math.max(1, worst);
  const won = worst <= 0.8;
  const bn = bottleneck(u);

  const can: Record<Move, boolean> = {
    app: cfg.app < 8,
    cache: !cfg.cache,
    replica: cfg.replicas < 3,
    shard: cfg.shards < 4,
    bigDb: !cfg.bigDb,
  };

  const apply = (m: Move) => {
    const next: Cfg =
      m === "app"
        ? { ...cfg, app: cfg.app + 1 }
        : m === "cache"
          ? { ...cfg, cache: true }
          : m === "replica"
            ? { ...cfg, replicas: cfg.replicas + 1 }
            : m === "shard"
              ? { ...cfg, shards: cfg.shards + 1 }
              : { ...cfg, bigDb: true };
    const nu = utilsOf(L, next);
    const nWorst = Math.max(...Object.values(nu));
    const nThr = L.demand / Math.max(1, nWorst);
    const wasteful = Math.abs(nWorst - worst) < 1e-9;
    setCfg(next);
    setMoves(moves + 1);
    if (wasteful) setWasted(wasted + 1);
    const done = nWorst <= 0.8;
    setMsg(
      wasteful
        ? `Wasted move: the ${TIER_NAME[bn]} is still the bottleneck at ${pct(worst, 0)}, so throughput is unchanged at ${fmtNum(thr)} req/s.`
        : done
          ? `Solved in ${moves + 1} move${moves ? "s" : ""} (par ${L.par}). Every component is at or below 80%: you have headroom for spikes.`
          : `Throughput ${fmtNum(thr)} → ${fmtNum(nThr)} req/s. The bottleneck is now the ${TIER_NAME[bottleneck(nu)]} at ${pct(nWorst, 0)}.`,
    );
  };

  const loadLevel = (i: number) => {
    setLv(i);
    setCfg(LEVELS[i].start);
    setMoves(0);
    setWasted(0);
    setMsg(null);
  };

  const apps = appBoxes(cfg.app);
  const shards = shardBoxes(cfg.shards);
  const show = (x: number) => (meters ? x : undefined);

  return (
    <Figure
      title="Game: find the bottleneck"
      caption={
        <>
          Goal: get every component to 80% utilization or less (headroom for spikes) in as few moves as possible. A move on a tier that is not the
          bottleneck changes nothing. Turn the meters off for hard mode and reason from the numbers in the brief, as you would in an interview.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {LEVELS.map((l, i) => (
              <Button key={l.name} size="sm" variant={i === lv ? "primary" : "secondary"} onClick={() => loadLevel(i)}>
                {i + 1}. {l.name}
              </Button>
            ))}
            <div className="flex-1" />
            <Toggle label="Show meters" checked={meters} onChange={setMeters} />
          </div>
          <p className="rounded-lg bg-white px-3 py-2 text-[13.5px] leading-relaxed text-zinc-700 ring-1 ring-zinc-200">
            <strong>Brief:</strong> {L.story}
          </p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MOVE_LABEL) as Move[]).map((m) => (
              <Button key={m} onClick={() => apply(m)} disabled={!can[m]}>
                {MOVE_LABEL[m]}
              </Button>
            ))}
          </div>
          <Readouts cols={4}>
            <Readout label="Throughput" value={`${fmtNum(thr)} / ${fmtNum(L.demand)}`} sub="served / offered req/s" color={thr < L.demand ? C.red : C.green} />
            <Readout label="Worst utilization" value={meters ? pct(worst, 0) : "?"} color={meters ? loadColor(worst) : undefined} />
            <Readout label="Moves" value={`${moves}`} sub={`par ${L.par}`} />
            <Readout label="Wasted moves" value={wasted} color={wasted ? C.red : undefined} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <PlayPause playing={playing} onChange={setPlaying} />
            <div className="flex-1" />
            {won && lv < LEVELS.length - 1 && (
              <Button variant="primary" onClick={() => loadLevel(lv + 1)}>
                Next level →
              </Button>
            )}
            <Button variant="ghost" onClick={() => loadLevel(lv)}>
              Restart level
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {msg ??
          `Level ${lv + 1}: ${L.name}. Requests are being dropped (red) wherever a component is over 100%. Which tier is the bottleneck? Fix that one first.`}
      </Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={720} height={330} ariaLabel="Users, load balancer, app tier, optional cache and sharded database with utilization meters">
          <Wire pts={[rightOf(GU), leftOf(GLB)]} arrow />
          {apps.map((a, i) => (
            <Wire key={`a${i}`} pts={[rightOf(GLB), leftOf(a)]} opacity={0.7} />
          ))}
          {apps.map((a, i) =>
            shards.map((s, j) => <Wire key={`d${i}-${j}`} pts={[rightOf(a), leftOf(s)]} opacity={0.35} />),
          )}
          {cfg.cache && apps.map((a, i) => <Wire key={`c${i}`} pts={[rightOf(a), leftOf(GCACHE)]} opacity={0.35} dash="3 4" />)}
          <ArchNode {...GU} kind="user" label="Users" sub={`${fmtNum(L.demand)} req/s`} />
          <ArchNode {...GLB} kind="lb" label="LB" load={show(u.lb)} />
          <CanvasText x={318} y={18} weight={600} color={C.text}>
            App tier {meters ? `· ${pct(u.app, 0)}` : ""}
          </CanvasText>
          {apps.map((a, i) => (
            <ArchNode key={i} {...a} kind="server" label={`App ${i + 1}`} load={show(u.app)} status={meters && u.app > 1 ? "hot" : "ok"} />
          ))}
          {cfg.cache ? (
            <g className="pi-pop">
              <ArchNode {...GCACHE} kind="cache" label="Cache" sub={`${Math.round(L.hit * 100)}% of reads`} load={show(u.cache)} />
            </g>
          ) : (
            <ArchNode {...GCACHE} kind="cache" label="(no cache)" dim />
          )}
          <CanvasText x={600} y={shards[0].y - shards[0].h / 2 - 10} weight={600} color={C.text}>
            {cfg.shards > 1 ? `${cfg.shards} DB shards` : "Database"} {cfg.bigDb ? "(big box)" : ""}
          </CanvasText>
          {shards.map((s, i) => (
            <g key={i}>
              <ArchNode {...s} kind="db" label={cfg.shards > 1 ? `Shard ${i + 1}` : "Primary"} sub={meters ? pct(u.primary, 0) : undefined} load={show(u.primary)} status={meters && u.primary > 1 ? "hot" : "ok"} />
              {Array.from({ length: cfg.replicas }, (_, k) => {
                const [rx, ry] = replicaPos(s, k);
                return (
                  <g key={k} className="pi-pop">
                    <rect x={rx - 10} y={ry - 13} width={20} height={26} rx={5} fill="#fff" stroke={C.aqua} strokeWidth={1.4} />
                    <KindIcon kind="db" color={C.aqua} x={rx} y={ry - 2} size={13} />
                    {meters && <LoadBarSvg x={rx - 7} y={ry + 9} w={14} u={u.replica} h={3} />}
                  </g>
                );
              })}
            </g>
          ))}
          <PacketLayer packets={g.packets} />
          {g.puffs.map((p) => {
            const age = (g.t - p.t) / 0.6;
            return <circle key={p.id} cx={p.x} cy={p.y} r={4 + age * 10} fill="none" stroke={p.color} strokeWidth={2} opacity={1 - age} />;
          })}
          {meters && (
            <CanvasText x={360} y={322} size={11} color={C.red} weight={600}>
              bottleneck: {TIER_NAME[bn]} ({pct(worst, 0)})
            </CanvasText>
          )}
        </ArchCanvas>
      </div>
    </Figure>
  );
}
