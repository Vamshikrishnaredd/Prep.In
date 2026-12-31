"use client";

import { useMemo, useRef, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C, SERIES } from "@/components/viz/colors";
import { exponential, mulberry32, type Rng } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import {
  ArchCanvas,
  ArchNode,
  CanvasText,
  OUT,
  PacketLayer,
  Pill,
  PlayPause,
  QueueDots,
  Wire,
  advancePackets,
  fnv1a,
  leftOf,
  loadColor,
  rightOf,
  useLiveSim,
  type Box,
  type Packet,
  type Pt,
} from "./_shared-a";

// ==================================================================
// 1. The load-balancer playground.
// ==================================================================

type Algo = "rr" | "wrr" | "least" | "iphash" | "random" | "p2c";
const ALGO_LABEL: Record<Algo, string> = {
  rr: "Round robin",
  wrr: "Weighted RR",
  least: "Least connections",
  iphash: "IP hash",
  random: "Random",
  p2c: "Power of 2 choices",
};
const ALGO_TEXT: Record<Algo, string> = {
  rr: "Round robin sends requests to the servers in turn. Simple and fair when servers and requests are alike. But it keeps giving a slow server its full share.",
  wrr: "Weighted round robin gives Server 4 (twice the workers) two turns in each round. Fixed weights handle known size differences, not surprise slowness.",
  least: "Least connections picks the server with the fewest unfinished requests for its size. Work piles up on a slow server, so it gets fewer new requests.",
  iphash: "IP hash turns each client's network address into a server number. The same client lands on the same server (watch the colours). Heavy clients can overload it, and if the server list changes, most clients move.",
  random: "Random picks any healthy server. Fair over a long time, but chance bunches requests together and lines form.",
  p2c: "Power of two choices looks at two random servers and picks the less busy one. Almost as good as least connections, without checking every server.",
};

const NS = 4;
const WORKERS = [3, 3, 3, 6];
const WEIGHTS = [1, 1, 1, 2];
const SVC_LB = 1.0; // animation seconds (= 100 ms shown)
const HOP_LB = 0.5;
const QLIM = 14;
const HC_EVERY = 1.0;
const NCLIENT = 6;
const LCW = 720;
const LCH = 340;
const LCLIENT: Box[] = Array.from({ length: NCLIENT }, (_, i) => ({ x: 46, y: 36 + i * 53.6, w: 76, h: 36 }));
const CLIENT_IP = ["10.0.0.7", "10.0.3.2", "172.16.4.9", "192.168.1.5", "10.8.0.1", "172.20.1.3"];
const LLB: Box = { x: 256, y: 170, w: 120, h: 54 };
const LSRV: Box[] = Array.from({ length: NS }, (_, i) => ({ x: 600, y: 48 + i * 81, w: 168, h: 64 }));
const CCOL = SERIES.slice(0, NCLIENT);

type LJob = { client: number; arrived: number; left: number };
type LSrv = { active: LJob[]; queue: LJob[]; served: number };
type LPM = { kind: "req"; client: number; server: number } | { kind: "resp"; client: number } | { kind: "hc"; server: number; ok: boolean };
type LState = {
  t: number;
  nextId: number;
  nextArrival: number;
  rr: number;
  wrrCur: number[];
  srv: LSrv[];
  dead: boolean[];
  slow: boolean[];
  healthy: boolean[];
  fails: number[];
  oks: number[];
  hcT: number;
  packets: Packet<LPM>[];
  lats: number[];
  errors: number;
  done: number;
};

function initL(): LState {
  return {
    t: 0,
    nextId: 1,
    nextArrival: 0.2,
    rr: 0,
    wrrCur: [0, 0, 0, 0],
    srv: Array.from({ length: NS }, () => ({ active: [], queue: [], served: 0 })),
    dead: [false, false, false, false],
    slow: [false, false, false, false],
    healthy: [true, true, true, true],
    fails: [0, 0, 0, 0],
    oks: [0, 0, 0, 0],
    hcT: 0,
    packets: [],
    lats: [],
    errors: 0,
    done: 0,
  };
}

const srvIn = (i: number): Pt => [LSRV[i].x - LSRV[i].w / 2 - 2, LSRV[i].y];

function choose(st: LState, algo: Algo, client: number, rng: Rng, inflight: number[]): { server: number; rr: number; wrrCur: number[] } {
  const pool = [0, 1, 2, 3].filter((i) => st.healthy[i]);
  let rr = st.rr;
  let wrrCur = st.wrrCur;
  if (!pool.length) return { server: -1, rr, wrrCur };
  let server = pool[0];
  if (algo === "rr") {
    server = pool[rr % pool.length];
    rr++;
  } else if (algo === "wrr") {
    // Smooth weighted round robin (as in nginx): add weights, pick max, subtract total.
    wrrCur = st.wrrCur.slice();
    let total = 0;
    let best = pool[0];
    for (const i of pool) {
      wrrCur[i] += WEIGHTS[i];
      total += WEIGHTS[i];
      if (wrrCur[i] > wrrCur[best]) best = i;
    }
    wrrCur[best] -= total;
    server = best;
  } else if (algo === "least") {
    const min = Math.min(...pool.map((i) => inflight[i] / WORKERS[i]));
    const ties = pool.filter((i) => inflight[i] / WORKERS[i] === min);
    server = ties[Math.floor(rng() * ties.length)];
  } else if (algo === "iphash") {
    server = pool[fnv1a(CLIENT_IP[client]) % pool.length];
  } else if (algo === "random") {
    server = pool[Math.floor(rng() * pool.length)];
  } else {
    const a = pool[Math.floor(rng() * pool.length)];
    const b = pool[Math.floor(rng() * pool.length)];
    server = inflight[a] / WORKERS[a] <= inflight[b] / WORKERS[b] ? a : b;
  }
  return { server, rr, wrrCur };
}

function stepL(st: LState, dt: number, rng: Rng, algo: Algo, rate: number, hcOn: boolean): LState {
  const t = st.t + dt;
  let nextId = st.nextId;
  const srv: LSrv[] = st.srv.map((s) => ({ active: s.active.map((j) => ({ ...j })), queue: s.queue.slice(), served: s.served }));
  const healthy = st.healthy.slice();
  const fails = st.fails.slice();
  const oks = st.oks.slice();
  let { errors, done, rr, wrrCur } = st;
  const lats = st.lats.slice(-199);
  const fresh: Packet<LPM>[] = [];
  const resp = (client: number, from: Pt, ok: boolean, slowResp = false) => {
    fresh.push({
      id: nextId++,
      route: [from, rightOf(LLB), leftOf(LLB), rightOf(LCLIENT[client])],
      t: 0,
      dur: HOP_LB * 1.4,
      r: 4,
      color: !ok ? OUT.fail : slowResp ? OUT.slow : OUT.ok,
      meta: { kind: "resp", client },
    });
    if (!ok) errors++;
  };

  // Dead servers drop everything they hold.
  srv.forEach((s, i) => {
    if (st.dead[i] && (s.active.length || s.queue.length)) {
      for (const j of [...s.active, ...s.queue]) resp(j.client, srvIn(i), false);
      s.active = [];
      s.queue = [];
    }
  });

  const { moving, arrived } = advancePackets(st.packets, dt);
  for (const p of arrived) {
    const m = p.meta;
    if (m.kind === "req") {
      const s = srv[m.server];
      if (st.dead[m.server]) resp(m.client, srvIn(m.server), false);
      else {
        const svc = exponential(rng, 1 / SVC_LB) * (st.slow[m.server] ? 4 : 1);
        const job = { client: m.client, arrived: t, left: svc };
        if (s.active.length < WORKERS[m.server]) s.active.push(job);
        else if (s.queue.length < QLIM) s.queue.push(job);
        else resp(m.client, srvIn(m.server), false);
      }
    } else if (m.kind === "hc") {
      if (m.ok) {
        oks[m.server] += 1;
        fails[m.server] = 0;
        if (oks[m.server] >= 2) healthy[m.server] = true;
      } else {
        fails[m.server] += 1;
        oks[m.server] = 0;
        if (fails[m.server] >= 2) healthy[m.server] = false;
      }
    }
  }

  srv.forEach((s, i) => {
    if (st.dead[i]) return;
    const keep: LJob[] = [];
    for (const j of s.active) {
      j.left -= dt;
      if (j.left <= 0) {
        const ms = (t - j.arrived) * 100;
        lats.push(ms);
        s.served++;
        done++;
        resp(j.client, srvIn(i), true, ms > 250);
      } else keep.push(j);
    }
    while (keep.length < WORKERS[i] && s.queue.length) keep.push(s.queue.shift() as LJob);
    s.active = keep;
  });

  // Health checks: a ping to each server; dead servers don't answer.
  let hcT = st.hcT + dt;
  if (!hcOn) {
    for (let i = 0; i < NS; i++) healthy[i] = true;
  } else if (hcT >= HC_EVERY) {
    hcT = 0;
    for (let i = 0; i < NS; i++) {
      const ok = !st.dead[i];
      fresh.push({
        id: nextId++,
        route: ok ? [rightOf(LLB), srvIn(i), rightOf(LLB)] : [rightOf(LLB), srvIn(i)],
        t: 0,
        dur: ok ? 0.7 : 0.4,
        r: 2.6,
        color: ok ? C.faint : C.red,
        meta: { kind: "hc", server: i, ok },
      });
    }
  }

  // Arrivals.
  const inflight = srv.map((s, i) => s.active.length + s.queue.length + moving.filter((p) => p.meta.kind === "req" && p.meta.server === i).length);
  let nextArrival = st.nextArrival - dt;
  let guard = 0;
  while (nextArrival <= 0 && guard++ < 6) {
    nextArrival += exponential(rng, rate);
    const client = Math.floor(rng() * NCLIENT);
    const pick = choose({ ...st, rr, wrrCur, healthy }, algo, client, rng, inflight);
    rr = pick.rr;
    wrrCur = pick.wrrCur;
    if (pick.server < 0) {
      resp(client, leftOf(LLB), false);
      continue;
    }
    inflight[pick.server]++;
    fresh.push({
      id: nextId++,
      route: [rightOf(LCLIENT[client]), leftOf(LLB), rightOf(LLB), srvIn(pick.server)],
      t: 0,
      dur: HOP_LB * 1.4,
      color: CCOL[client],
      meta: { kind: "req", client, server: pick.server },
    });
  }
  if (nextArrival <= 0) nextArrival = exponential(rng, rate);

  return { ...st, t, nextId, nextArrival, rr, wrrCur, srv, healthy, fails, oks, hcT, packets: [...moving, ...fresh], lats, errors, done };
}

function quantile(xs: number[], q: number) {
  if (!xs.length) return 0;
  const s = xs.slice().sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}

export function LoadBalancerPlayground() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [algo, setAlgo] = useState<Algo>("rr");
  const [rate, setRate] = useState(8);
  const [hcOn, setHcOn] = useState(true);
  const [st, setSt] = useState<LState>(initL);
  const [rng, setRng] = useState<Rng>(() => mulberry32(11));

  useAnimationFrame(running, (dt) => setSt(stepL(st, dt, rng, algo, rate, hcOn)));

  const toggle = (k: "dead" | "slow", i: number) => {
    const arr = st[k].slice();
    arr[i] = !arr[i];
    setSt({ ...st, [k]: arr });
  };
  const reset = () => {
    setSt(initL());
    setRng(() => mulberry32(11));
  };
  const inflight = st.srv.map((s) => s.active.length + s.queue.length);
  const p50 = quantile(st.lats, 0.5);
  const p95 = quantile(st.lats, 0.95);
  const capacity = WORKERS.reduce((a, w, i) => a + (st.dead[i] ? 0 : w / (SVC_LB * (st.slow[i] ? 4 : 1))), 0);
  const maxServed = Math.max(1, ...st.srv.map((s) => s.served));

  let story = ALGO_TEXT[algo];
  if (st.dead.some((d, i) => d && st.healthy[i]))
    story = hcOn
      ? "A server just died. It takes two failed checks in a row before the load balancer removes it. Until then its requests fail (red)."
      : "A server is dead but health checks are off. The load balancer keeps sending it requests, and all of them fail. Turn health checks on.";
  else if (st.dead.some((d) => d)) story = "Health checks took the dead server off the list. The others take its share. Revive it and it returns after two good checks.";
  else if (st.slow.some((s) => s) && (algo === "rr" || algo === "wrr" || algo === "iphash" || algo === "random"))
    story = `The slow server still passes health checks, so ${ALGO_LABEL[algo].toLowerCase()} keeps giving it a full share. Its line keeps growing. Switch to least connections or power of two choices.`;

  return (
    <Figure
      title="Load balancer playground"
      caption={
        <>
          Each dot is a request, coloured by client. A server shows busy workers (filled squares), a waiting line (dots) and a load bar. Server 4 has
          twice the workers. Try: make Server 2 slow, then kill Server 3 with health checks on and off.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented label="Algorithm" value={algo} onChange={setAlgo} options={(Object.keys(ALGO_LABEL) as Algo[]).map((a) => ({ value: a, label: ALGO_LABEL[a] }))} size="sm" />
          <ControlGrid cols={2}>
            <Slider label="Requests arriving" value={rate} min={2} max={14} step={0.5} onChange={setRate} format={(v) => `${Math.round(v * 10)} req/s`} hint={`servers can handle ≈ ${Math.round(capacity * 10)} req/s`} />
            <div className="flex flex-wrap items-end gap-2">
              <Toggle label="Health checks" checked={hcOn} onChange={setHcOn} />
            </div>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex gap-1 rounded-lg bg-white p-1 ring-1 ring-zinc-200">
                <span className="self-center px-1.5 text-xs font-semibold text-zinc-600">S{i + 1}</span>
                <Button size="sm" variant={st.slow[i] ? "primary" : "ghost"} onClick={() => toggle("slow", i)}>
                  {st.slow[i] ? "slow" : "make slow"}
                </Button>
                <Button size="sm" variant={st.dead[i] ? "primary" : "ghost"} onClick={() => toggle("dead", i)}>
                  {st.dead[i] ? "revive" : "kill"}
                </Button>
              </div>
            ))}
          </div>
          <Readouts cols={4}>
            <Readout label="p50 answer time" value={`${Math.round(p50)} ms`} />
            <Readout label="p95 answer time" value={`${Math.round(p95)} ms`} color={p95 > 400 ? C.red : undefined} />
            <Readout label="Errors" value={st.errors} color={st.errors ? C.red : undefined} sub={`of ${st.done + st.errors} requests`} />
            <Readout label="Busy share" value={pct(Math.min(1, rate / Math.max(capacity, 0.01)), 0)} color={loadColor(rate / Math.max(capacity, 0.01))} sub="arriving ÷ can handle" />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <PlayPause playing={playing} onChange={setPlaying} />
            <div className="flex-1" />
            <Button variant="ghost" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={LCW} height={LCH} ariaLabel="Six clients, a load balancer and four servers with waiting lines and health checks">
          {LCLIENT.map((c, i) => (
            <Wire key={`c${i}`} pts={[rightOf(c), leftOf(LLB)]} opacity={0.6} />
          ))}
          {LSRV.map((b, i) => (
            <Wire key={`s${i}`} pts={[rightOf(LLB), [b.x - b.w / 2, b.y]]} arrow dash={st.healthy[i] ? undefined : "4 4"} color={st.healthy[i] ? C.faint : C.red} />
          ))}
          {LCLIENT.map((c, i) => (
            <ArchNode key={i} {...c} kind="client" color={CCOL[i]} label={`C${i + 1}`} sub={algo === "iphash" ? CLIENT_IP[i] : undefined} />
          ))}
          <ArchNode {...LLB} kind="lb" label="Load balancer" sub={ALGO_LABEL[algo]} />
          {LSRV.map((b, i) => {
            const s = st.srv[i];
            const x0 = b.x - b.w / 2;
            const status = st.dead[i] ? "down" : st.slow[i] ? "slow" : "ok";
            return (
              <g key={i}>
                <ArchNode
                  {...b}
                  kind="server"
                  label={`Server ${i + 1}`}
                  sub={`${WORKERS[i]} workers · w=${WEIGHTS[i]}`}
                  status={status}
                  load={st.dead[i] ? 0 : inflight[i] / (WORKERS[i] * 2)}
                />
                {!st.healthy[i] && !st.dead[i] && <Pill x={x0 + b.w - 4} y={b.y + b.h / 2} text="waiting" color={C.muted} />}
                {!st.healthy[i] && st.dead[i] && <Pill x={x0 + b.w - 14} y={b.y + b.h / 2} text="removed" color={C.red} />}
                {Array.from({ length: WORKERS[i] }, (_, k) => (
                  <rect key={k} x={x0 + b.w - 12 - (WORKERS[i] - k) * 9} y={b.y - b.h / 2 + 8} width={7} height={7} rx={1.5} fill={k < s.active.length ? CCOL[s.active[k].client] : "#e4e4e7"} />
                ))}
                <QueueDots x={x0 - 3} y={b.y} n={s.queue.length} max={10} color={s.queue.length > 8 ? C.red : C.blue} gap={7.5} r={3} />
                {algo === "iphash" && (
                  <text x={x0 + 6} y={b.y + b.h / 2 + 12} fontSize={9.5} fill={C.muted}>
                    {CLIENT_IP.map((ip, c) => (st.healthy.filter(Boolean).length && [0, 1, 2, 3].filter((k) => st.healthy[k])[fnv1a(ip) % st.healthy.filter(Boolean).length] === i ? `C${c + 1} ` : "")).join("")}
                  </text>
                )}
              </g>
            );
          })}
          <PacketLayer packets={st.packets} />
          {hcOn && (
            <CanvasText x={LLB.x} y={LLB.y + 46} size={10}>
              checks every 100 ms · 2 misses = out
            </CanvasText>
          )}
        </ArchCanvas>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {st.srv.map((s, i) => (
          <div key={i} className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5">
            <div className="flex items-baseline justify-between text-[11px] text-zinc-500">
              <span className="font-semibold text-zinc-700">S{i + 1}</span>
              <span className="font-mono">{s.served} served</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-200">
              <div className="h-full rounded-full bg-blue-500 transition-[width] duration-300" style={{ width: `${(s.served / maxServed) * 100}%` }} />
            </div>
            <div className="mt-1 font-mono text-[10.5px] text-zinc-500">in flight {inflight[i]}</div>
          </div>
        ))}
      </div>
    </Figure>
  );
}

// ==================================================================
// 2. Race the algorithms on the same workload.
// ==================================================================

const RACE_ALGOS: Algo[] = ["rr", "wrr", "random", "iphash", "least", "p2c"];
const N_JOBS = 20000;
const SVC_MS = 10;

function race(load: number, slowF: number, seed: number) {
  const workers = [2, 2, 2, 4];
  const weights = [1, 1, 1, 2];
  const speed = [1 / slowF, 1, 1, 1];
  const cap = workers.reduce((a, w, i) => a + (w * speed[i]) / SVC_MS, 0);
  const lam = load * cap;
  // One shared workload: arrival gaps, service sizes, client ids (a few heavy clients, e.g. corporate NATs).
  const rng = mulberry32(seed);
  const gaps = Array.from({ length: N_JOBS }, () => exponential(rng, lam));
  const sizes = Array.from({ length: N_JOBS }, () => exponential(rng, 1 / SVC_MS));
  const clients = Array.from({ length: N_JOBS }, () => {
    const u = rng();
    return u < 0.25 ? 0 : u < 0.4 ? 1 : 2 + Math.floor(rng() * 60);
  });
  const out: Record<string, { p50: number; p99: number; mean: number; share: number[] }> = {};
  for (const algo of RACE_ALGOS) {
    const pick = mulberry32(seed + 1);
    const free = workers.map((w) => new Array(w).fill(0));
    const finishes: number[][] = workers.map(() => []);
    const lat: number[] = [];
    const count = [0, 0, 0, 0];
    let t = 0;
    let rr = 0;
    const cur = [0, 0, 0, 0];
    for (let n = 0; n < N_JOBS; n++) {
      t += gaps[n];
      const conns = finishes.map((f, i) => {
        while (f.length && f[0] <= t) f.shift();
        return f.length / workers[i];
      });
      let s = 0;
      if (algo === "rr") s = rr++ % 4;
      else if (algo === "wrr") {
        let best = 0;
        for (let i = 0; i < 4; i++) {
          cur[i] += weights[i];
          if (cur[i] > cur[best]) best = i;
        }
        cur[best] -= 5;
        s = best;
      } else if (algo === "random") s = Math.floor(pick() * 4);
      else if (algo === "iphash") s = fnv1a(`client-${clients[n]}`) % 4;
      else if (algo === "least") {
        const m = Math.min(...conns);
        const ties = [0, 1, 2, 3].filter((i) => conns[i] === m);
        s = ties[Math.floor(pick() * ties.length)];
      } else {
        const a = Math.floor(pick() * 4);
        const b = Math.floor(pick() * 4);
        s = conns[a] <= conns[b] ? a : b;
      }
      const fw = free[s];
      let k = 0;
      for (let i = 1; i < fw.length; i++) if (fw[i] < fw[k]) k = i;
      const start = Math.max(t, fw[k]);
      const end = start + sizes[n] / speed[s];
      fw[k] = end;
      const f = finishes[s];
      let pos = f.length;
      while (pos > 0 && f[pos - 1] > end) pos--;
      f.splice(pos, 0, end);
      count[s]++;
      if (n > 1000) lat.push(end - t);
    }
    lat.sort((a, b) => a - b);
    out[algo] = {
      p50: lat[Math.floor(lat.length * 0.5)],
      p99: lat[Math.floor(lat.length * 0.99)],
      mean: lat.reduce((a, b) => a + b, 0) / lat.length,
      share: count.map((c) => c / N_JOBS),
    };
  }
  return out;
}

export function AlgorithmRace() {
  const [load, setLoad] = useState(0.75);
  const [slowF, setSlowF] = useState(3);
  const res = useMemo(() => race(load, slowF, 2024), [load, slowF]);
  const maxP99 = Math.max(...RACE_ALGOS.map((a) => res[a].p99));
  const scale = (v: number) => (Math.log10(Math.max(v, 1)) / Math.log10(Math.max(maxP99, 10) * 1.2)) * 100;
  const best = RACE_ALGOS.reduce((a, b) => (res[b].p99 < res[a].p99 ? b : a));
  const worst = RACE_ALGOS.reduce((a, b) => (res[b].p99 > res[a].p99 ? b : a));

  return (
    <Figure
      title="Race: same 20,000 requests, six algorithms"
      caption={
        <>
          Every algorithm gets the same requests (same arrival times, lengths and clients). Server 4 is twice as big. You choose how slow Server 1 is,
          and fixed weights don&apos;t know it. One client sends 25% of requests and another 15% (like a whole office behind one address). Bars use a
          log scale, so long bars are squeezed.
        </>
      }
      controls={
        <ControlGrid cols={2}>
          <Slider label="Load (arriving ÷ can handle)" value={load} min={0.3} max={0.95} step={0.05} onChange={setLoad} format={(v) => pct(v, 0)} />
          <Slider label="Server 1 slowdown" value={slowF} min={1} max={8} step={0.5} onChange={setSlowF} format={(v) => `${v}×`} />
        </ControlGrid>
      }
    >
      <Narration>
        Best p99: <strong>{ALGO_LABEL[best]}</strong> ({fmt(res[best].p99, 0)} ms). Worst: <strong>{ALGO_LABEL[worst]}</strong> ({fmt(res[worst].p99, 0)} ms
        {res[worst].p99 > 2000 ? ", the line at one server never empties" : ""}).
        {slowF > 1.5 ? " Rules that count unfinished requests adapt to the slow server. Rules that don't count keep feeding it." : " With little or no slowdown, the gap comes mostly from chance bunching and heavy clients."}
      </Narration>
      <div className="mt-3 space-y-2.5">
        {RACE_ALGOS.map((a) => {
          const r = res[a];
          return (
            <div key={a} className="grid grid-cols-[8.5rem_1fr] items-center gap-3">
              <div className="text-[13px] font-medium text-zinc-700">{ALGO_LABEL[a]}</div>
              <div>
                <div className="relative h-5 rounded-md bg-zinc-100">
                  <div className="absolute inset-y-0 left-0 rounded-md transition-[width] duration-500" style={{ width: `${scale(r.p99)}%`, background: a === best ? C.green : a === worst ? C.red : C.blue, opacity: 0.35 }} />
                  <div className="absolute inset-y-0 left-0 rounded-md transition-[width] duration-500" style={{ width: `${scale(r.p50)}%`, background: a === best ? C.green : a === worst ? C.red : C.blue }} />
                  <span className="absolute inset-y-0 right-2 flex items-center font-mono text-[11px] text-zinc-600">
                    p50 {fmt(r.p50, 0)} · p99 {r.p99 > 99999 ? "∞" : fmt(r.p99, 0)} ms
                  </span>
                </div>
                <div className="mt-0.5 flex h-1.5 overflow-hidden rounded-full">
                  {r.share.map((s, i) => (
                    <div key={i} style={{ width: `${s * 100}%`, background: SERIES[i], opacity: 0.75 }} title={`Server ${i + 1}: ${pct(s, 0)}`} />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600">
        <span>Dark bar: p50 · light bar: p99 · thin strip: share of requests sent to S1–S4</span>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-sm" style={{ background: SERIES[i] }} />S{i + 1}
          </span>
        ))}
      </div>
    </Figure>
  );
}

// ==================================================================
// 3. L4 vs L7: what can the load balancer see?
// ==================================================================

type ReqKind = "api" | "static" | "beta" | "ws";
const REQS: Record<ReqKind, { label: string; method: string; path: string; headers: string[]; port: number }> = {
  api: { label: "GET /api/cart", method: "GET", path: "/api/cart", headers: ["Host: shop.example.com", "Cookie: session=7f3a"], port: 51544 },
  static: { label: "GET /static/logo.png", method: "GET", path: "/static/logo.png", headers: ["Host: shop.example.com", "Accept: image/png"], port: 51545 },
  beta: { label: "GET /api/cart (beta user)", method: "GET", path: "/api/cart", headers: ["Host: shop.example.com", "Cookie: beta=1"], port: 51546 },
  ws: { label: "WebSocket /chat", method: "GET", path: "/chat", headers: ["Upgrade: websocket", "Connection: Upgrade"], port: 51547 },
};
const POOLS = ["API servers", "Static file servers", "Canary (new version)", "Chat servers"] as const;
const RULES: { when: string; pool: number; match: (k: ReqKind) => boolean }[] = [
  { when: "Cookie beta=1", pool: 2, match: (k) => k === "beta" },
  { when: "path /static/*", pool: 1, match: (k) => k === "static" },
  { when: "Upgrade: websocket", pool: 3, match: (k) => k === "ws" },
  { when: "path /api/*", pool: 0, match: (k) => k === "api" },
];

const PB: Box[] = POOLS.map((_, i) => ({ x: 590, y: 52 + i * 76, w: 190, h: 52 }));
const L7C: Box = { x: 70, y: 170, w: 112, h: 50 };
const L7LB: Box = { x: 300, y: 170, w: 130, h: 60 };

function Field({ label, value, visible, hl }: { label: string; value: string; visible: boolean; hl?: boolean }) {
  return (
    <div className={`flex items-baseline gap-2 rounded px-1.5 py-0.5 ${hl && visible ? "bg-amber-100" : ""}`}>
      <span className="w-14 shrink-0 text-[10.5px] uppercase tracking-wide text-zinc-400">{label}</span>
      <span className={`font-mono text-[12px] ${visible ? "text-zinc-800" : "select-none text-zinc-300 blur-[3px]"}`}>{value}</span>
    </div>
  );
}

export function L4vsL7() {
  const [layer, setLayer] = useState<"l4" | "l7">("l7");
  const [req, setReq] = useState<ReqKind>("api");
  const [anim, setAnim] = useState<{ t: number; pool: number } | null>(null);
  const r = REQS[req];
  const l4Pool = fnv1a(`203.0.113.7:${r.port}->198.51.100.10:443`) % 4;
  const rule = RULES.find((x) => x.match(req));
  const pool = layer === "l4" ? l4Pool : (rule?.pool ?? 0);
  const wrong = layer === "l4" && ((req === "static" && pool !== 1) || (req === "ws" && pool !== 3) || (req === "beta" && pool !== 2) || (req === "api" && pool !== 0));

  useAnimationFrame(anim !== null && anim.t < 1, (dt) => anim && setAnim({ ...anim, t: Math.min(1, anim.t + dt / 1.4) }));

  const send = () => setAnim({ t: 0, pool });
  const route: Pt[] = anim ? [rightOf(L7C), leftOf(L7LB), rightOf(L7LB), leftOf(PB[anim.pool])] : [];
  const packet: Packet<null>[] = anim && anim.t < 1 ? [{ id: 1, route, t: anim.t, dur: 1, color: C.blue, r: 6, meta: null }] : [];

  return (
    <Figure
      title="L4 vs L7: what can the load balancer see?"
      caption="Pick a request and a layer, then send it. A layer-4 balancer sees only IP addresses and ports, because the request is locked by TLS. It picks by a hash, so every server must handle everything. A layer-7 balancer unlocks TLS, reads the request and picks by path, header or cookie."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-4">
            <Segmented
              label="Load balancer type"
              value={layer}
              onChange={(v) => {
                setLayer(v);
                setAnim(null);
              }}
              options={[
                { value: "l4", label: "Layer 4 (TCP)" },
                { value: "l7", label: "Layer 7 (HTTP)" },
              ]}
            />
            <Segmented
              label="Request"
              value={req}
              onChange={(v) => {
                setReq(v);
                setAnim(null);
              }}
              options={(Object.keys(REQS) as ReqKind[]).map((k) => ({ value: k, label: REQS[k].label }))}
              size="sm"
            />
          </div>
          <Button variant="primary" onClick={send}>
            Send request
          </Button>
        </div>
      }
    >
      <Narration>
        {layer === "l4"
          ? `Layer 4 choice: a hash of the sender 203.0.113.7:${r.port} and the target 198.51.100.10:443 gives backend ${pool + 1}. ${wrong ? `That box is in the ${POOLS[pool].toLowerCase()} group, so every backend must be able to serve every kind of request.` : "It lands on a suitable group only by luck of the hash."} Cheap and fast: nothing is unlocked, and it can carry millions of connections.`
          : `Layer 7 choice: the balancer unlocks TLS, reads the request and matches the rule "${rule?.when}" → ${POOLS[pool]}. This costs more computer time, but it can route by path, send a few users to a new version, and retry.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">What the balancer sees</div>
          <div className="rounded-lg bg-white p-1.5 ring-1 ring-zinc-200">
            <div className="px-1.5 text-[10px] font-semibold text-violet-600">IP (layer 3)</div>
            <Field label="src" value="203.0.113.7" visible hl={layer === "l4"} />
            <Field label="dst" value="198.51.100.10" visible hl={layer === "l4"} />
          </div>
          <div className="rounded-lg bg-white p-1.5 ring-1 ring-zinc-200">
            <div className="px-1.5 text-[10px] font-semibold text-violet-600">TCP (layer 4)</div>
            <Field label="ports" value={`${r.port} → 443`} visible hl={layer === "l4"} />
          </div>
          <div className="rounded-lg bg-white p-1.5 ring-1 ring-zinc-200">
            <div className="px-1.5 text-[10px] font-semibold text-violet-600">HTTP (layer 7) {layer === "l4" && <span className="text-zinc-400">· locked by TLS</span>}</div>
            <Field label="line" value={`${r.method} ${r.path}`} visible={layer === "l7"} hl={rule?.when.startsWith("path")} />
            {r.headers.map((h) => (
              <Field key={h} label="header" value={h} visible={layer === "l7"} hl={rule !== undefined && !rule.when.startsWith("path") && h.toLowerCase().includes(rule.when.split(" ")[0].toLowerCase().replace(":", ""))} />
            ))}
          </div>
          {layer === "l7" && (
            <div className="rounded-lg bg-white p-1.5 ring-1 ring-zinc-200">
              <div className="px-1.5 text-[10px] font-semibold text-violet-600">Routing rules (first match wins)</div>
              {RULES.map((x) => (
                <div key={x.when} className={`flex justify-between rounded px-1.5 py-0.5 font-mono text-[11px] ${x === rule ? "bg-emerald-100 text-emerald-900" : "text-zinc-500"}`}>
                  <span>{x.when}</span>
                  <span>→ {POOLS[x.pool].split(" ")[0]}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <ArchCanvas width={720} height={330} ariaLabel="A client, a load balancer and four groups of servers">
          {PB.map((b, i) => (
            <Wire key={i} pts={[rightOf(L7LB), leftOf(b)]} arrow color={i === pool ? C.violet : C.faint} width={i === pool ? 2.4 : 1.4} />
          ))}
          <Wire pts={[rightOf(L7C), leftOf(L7LB)]} arrow />
          <ArchNode {...L7C} kind="client" label="Browser" sub="203.0.113.7" />
          <ArchNode {...L7LB} kind="lb" label={layer === "l4" ? "L4 balancer" : "L7 balancer"} sub={layer === "l4" ? "passes bytes on" : "unlocks TLS"} />
          {PB.map((b, i) => (
            <ArchNode key={i} {...b} kind="server" color={SERIES[i]} label={layer === "l4" ? `Backend ${i + 1}` : POOLS[i]} sub={layer === "l4" ? POOLS[i].toLowerCase() : undefined} selected={i === pool} />
          ))}
          <CanvasText x={185} y={160} size={10.5}>
            {layer === "l4" ? "locked bytes" : "HTTPS"}
          </CanvasText>
          {layer === "l7" && (
            <CanvasText x={420} y={330 - 12} size={10.5}>
              locked again, or plain HTTP, inside the data center
            </CanvasText>
          )}
          <PacketLayer packets={packet} ease />
        </ArchCanvas>
      </div>
    </Figure>
  );
}

// ==================================================================
// 4. The load balancer as a single point of failure: active-passive.
// ==================================================================

type HState = {
  t: number;
  nextId: number;
  aAlive: boolean;
  active: "A" | "B";
  lastBeatAtB: number;
  lastBeatAtA: number;
  beatT: number;
  partitionUntil: number;
  packets: Packet<{ kind: "beat" | "req" | "resp"; from?: "A" | "B"; ok?: boolean }>[];
  failovers: number;
  needless: number;
  dropped: number;
  outageStart: number | null;
  lastOutage: number;
  splitUntil: number;
  reqAcc: number;
};

const HC: Box = { x: 60, y: 165, w: 96, h: 46 };
const HA: Box = { x: 330, y: 85, w: 126, h: 54 };
const HB: Box = { x: 330, y: 245, w: 126, h: 54 };
const HSRV: Box[] = [0, 1, 2].map((i) => ({ x: 610, y: 75 + i * 90, w: 120, h: 46 }));
const VIP: Pt = [190, 165];

function initH(): HState {
  return {
    t: 0,
    nextId: 1,
    aAlive: true,
    active: "A",
    lastBeatAtB: 0,
    lastBeatAtA: 0,
    beatT: 0,
    partitionUntil: -1,
    packets: [],
    failovers: 0,
    needless: 0,
    dropped: 0,
    outageStart: null,
    lastOutage: 0,
    splitUntil: -1,
    reqAcc: 0,
  };
}

/** Spare time for a heartbeat still on its way: 0.5 s on screen, shown as 50 ms. */
const LATE_BEAT = 0.5;

function stepH(h: HState, dt: number, interval: number, misses: number, rng: Rng): HState {
  const t = h.t + dt;
  let nextId = h.nextId;
  let { active, lastBeatAtB, lastBeatAtA, failovers, needless, dropped, outageStart, lastOutage, splitUntil } = h;
  const partitioned = t < h.partitionUntil;
  const fresh: HState["packets"] = [];
  const { moving, arrived } = advancePackets(h.packets, dt);
  for (const p of arrived) {
    if (p.meta.kind === "beat") {
      if (p.meta.from === "A") lastBeatAtB = t;
      else lastBeatAtA = t;
    }
  }
  // Heartbeats both ways.
  let beatT = h.beatT + dt;
  if (beatT >= interval) {
    beatT = 0;
    if (h.aAlive && !partitioned)
      fresh.push({ id: nextId++, route: [bottomOfBox(HA), topOfBox(HB)], t: 0, dur: Math.min(0.5, interval * 0.8), r: 3.2, color: C.violet, meta: { kind: "beat", from: "A" } });
    if (!partitioned)
      fresh.push({ id: nextId++, route: [[HB.x + 18, HB.y - HB.h / 2], [HA.x + 18, HA.y + HA.h / 2]], t: 0, dur: Math.min(0.5, interval * 0.8), r: 3.2, color: C.magenta, meta: { kind: "beat", from: "B" } });
  }
  // B takes over after `misses` intervals of silence, plus a little time for a late heartbeat.
  if (active === "A" && t - lastBeatAtB > interval * misses + LATE_BEAT) {
    active = "B";
    failovers++;
    if (h.aAlive) {
      needless++;
      splitUntil = t + 1.5;
    }
  }
  // When A is alive and hears B is active, it stays passive (no preemption) after the split resolves.
  const activeAlive = active === "A" ? h.aAlive : true;
  // Client traffic.
  let reqAcc = h.reqAcc + dt * 4;
  while (reqAcc >= 1) {
    reqAcc -= 1;
    const lb = active === "A" ? HA : HB;
    const s = HSRV[Math.floor(rng() * 3)];
    if (activeAlive) fresh.push({ id: nextId++, route: [rightOf(HC), VIP, leftOf(lb), rightOf(lb), leftOf(s)], t: 0, dur: 1.1, color: OUT.req, r: 4, meta: { kind: "req", ok: true } });
    else {
      fresh.push({ id: nextId++, route: [rightOf(HC), VIP, leftOf(HA)], t: 0, dur: 0.6, color: OUT.fail, r: 4, meta: { kind: "req", ok: false } });
      dropped++;
    }
  }
  if (!activeAlive && outageStart === null) outageStart = t;
  if (activeAlive && outageStart !== null) {
    lastOutage = t - outageStart;
    outageStart = null;
  }
  return { ...h, t, nextId, active, lastBeatAtB, lastBeatAtA, beatT, packets: [...moving, ...fresh], failovers, needless, dropped, outageStart, lastOutage, splitUntil, reqAcc };
}

const bottomOfBox = (b: Box): Pt => [b.x - 18, b.y + b.h / 2];
const topOfBox = (b: Box): Pt => [b.x - 18, b.y - b.h / 2];

export function ActivePassiveFailover() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [interval, setInterval_] = useState(0.5);
  const [misses, setMisses] = useState(3);
  const [h, setH] = useState<HState>(initH);
  const [rng] = useState<Rng>(() => mulberry32(3));

  useAnimationFrame(running, (dt) => setH(stepH(h, dt, interval, misses, rng)));

  const detection = interval * misses + LATE_BEAT;
  const outageNow = h.outageStart !== null ? h.t - h.outageStart : null;
  const story =
    h.t < h.splitUntil
      ? "Split brain risk! Heartbeats were lost but LB-A is alive. The standby wrongly thought A was dead and took the virtual IP. Real setups force the old one off (fencing) or ask a third machine (witness), so only one is active."
      : !h.aAlive && h.active === "A"
        ? `LB-A is dead, but the standby notices only after ${misses} missed heartbeats (${fmt(detection * 100, 0)} ms). Until then every request is lost.`
        : !h.aAlive
          ? `The standby took over: LB-B now holds the virtual IP and told the local network. The outage lasted about ${fmt((h.lastOutage || outageNow || 0) * 100, 0)} ms. Clients kept using the same address.`
          : h.active === "B"
            ? "LB-B is now active after taking over. LB-A is healthy and is now the standby."
            : "Clients connect to one virtual IP held by the active balancer (LB-A). The standby (LB-B) listens for its heartbeats. Kill LB-A, or drop the heartbeats to act like a shaky network.";

  return (
    <Figure
      title="Don't let the load balancer be the single point of failure"
      caption={
        <>
          An active–passive pair (tools such as keepalived do this): both can serve, but only the active one holds the virtual IP. Faster heartbeats
          and fewer allowed misses find a dead balancer sooner. But a short network glitch can then cause a needless takeover. Shown 10× slower than
          real time.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Heartbeat interval" value={interval} min={0.2} max={1.5} step={0.1} onChange={setInterval_} format={(v) => `${Math.round(v * 100)} ms`} />
            <Slider label="Missed beats before takeover" value={misses} min={1} max={6} step={1} onChange={setMisses} format={(v) => `${v}`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Time to notice" value={`${Math.round(detection * 100)} ms`} sub="interval × misses + 50 ms spare" />
            <Readout label="Requests lost" value={h.dropped} color={h.dropped ? C.red : undefined} />
            <Readout label="Takeovers" value={h.failovers} />
            <Readout label="Needless takeovers" value={h.needless} color={h.needless ? C.orange : undefined} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <PlayPause playing={playing} onChange={setPlaying} />
            <Button variant="primary" onClick={() => setH({ ...h, aAlive: !h.aAlive, lastBeatAtA: h.t })}>
              {h.aAlive ? "Kill LB-A" : "Repair LB-A"}
            </Button>
            <Button onClick={() => setH({ ...h, partitionUntil: h.t + 1.6 })}>Drop heartbeats for 160 ms</Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setH({ ...initH(), t: h.t, lastBeatAtA: h.t, lastBeatAtB: h.t })}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={720} height={330} ariaLabel="Clients connect to a virtual IP held by one of two load balancers, which pass requests to three servers">
          <Wire pts={[rightOf(HC), VIP]} arrow />
          <Wire pts={[VIP, leftOf(HA)]} color={h.active === "A" ? C.violet : C.faint} width={h.active === "A" ? 2.2 : 1.2} dash={h.active === "A" ? undefined : "4 4"} />
          <Wire pts={[VIP, leftOf(HB)]} color={h.active === "B" ? C.violet : C.faint} width={h.active === "B" ? 2.2 : 1.2} dash={h.active === "B" ? undefined : "4 4"} />
          {HSRV.map((s, i) => (
            <g key={i}>
              <Wire pts={[rightOf(HA), leftOf(s)]} opacity={h.active === "A" ? 0.8 : 0.25} />
              <Wire pts={[rightOf(HB), leftOf(s)]} opacity={h.active === "B" ? 0.8 : 0.25} />
            </g>
          ))}
          <Wire pts={[bottomOfBox(HA), topOfBox(HB)]} color={h.t < h.partitionUntil ? C.red : C.violet} dash="3 4" />
          <Wire pts={[[HB.x + 18, HB.y - HB.h / 2], [HA.x + 18, HA.y + HA.h / 2]]} color={h.t < h.partitionUntil ? C.red : C.magenta} dash="3 4" />
          <CanvasText x={HA.x + 62} y={168} size={10}>
            heartbeats
          </CanvasText>
          <ArchNode {...HC} kind="client" label="Clients" />
          <circle cx={VIP[0]} cy={VIP[1]} r={16} fill="#fff" stroke={C.violet} strokeWidth={2} />
          <text x={VIP[0]} y={VIP[1] + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill={C.violet}>
            VIP
          </text>
          <ArchNode {...HA} kind="lb" label="LB-A" sub={h.active === "A" ? "active · owns VIP" : "standby"} status={h.aAlive ? "ok" : "down"} selected={h.active === "A" && h.aAlive} />
          <ArchNode {...HB} kind="lb" label="LB-B" sub={h.active === "B" ? "active · owns VIP" : "standby"} selected={h.active === "B"} badge={h.t < h.splitUntil ? "split brain?" : undefined} badgeColor={C.red} />
          {HSRV.map((s, i) => (
            <ArchNode key={i} {...s} kind="server" label={`Server ${i + 1}`} />
          ))}
          <PacketLayer packets={h.packets} />
          {outageNow !== null && (
            <CanvasText x={VIP[0]} y={VIP[1] + 36} color={C.red} weight={700} size={12}>
              outage {Math.round(outageNow * 100)} ms
            </CanvasText>
          )}
        </ArchCanvas>
      </div>
    </Figure>
  );
}
