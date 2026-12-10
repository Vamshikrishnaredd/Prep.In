"use client";

import { useMemo, useRef, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Dot, FnPath, HLine, Label, Plot, VLine } from "@/components/viz/plot";
import { C, SERIES } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import {
  ArchCanvas,
  ArchNode,
  CanvasText,
  OUT,
  PacketLayer,
  PlayPause,
  Wire,
  advancePackets,
  bottomOf,
  fnv1a,
  rightOf,
  topOf,
  useLiveSim,
  type Box,
  type Packet,
  type Pt,
} from "./_shared-a";

// ==================================================================
// 1. Replication lag and read-your-writes.
// ==================================================================

const RC: Box = { x: 70, y: 175, w: 104, h: 50 };
const RL: Box = { x: 380, y: 62, w: 176, h: 58 };
const RF: Box[] = [
  { x: 270, y: 280, w: 176, h: 58 },
  { x: 560, y: 280, w: 176, h: 58 },
];
const LAG_MULT = [1, 1.6];

type RPM =
  | { kind: "write"; v: number }
  | { kind: "repl"; v: number; to: number }
  | { kind: "ack"; v: number }
  | { kind: "read"; to: number }
  | { kind: "readResp"; v: number; fresh: boolean };
type RState = {
  t: number;
  nextId: number;
  packets: Packet<RPM>[];
  leader: number;
  followers: number[];
  myLast: number;
  pendingSync: number | null;
  writeStart: number;
  writeMs: number | null;
  stale: number;
  fresh: number;
  autoT: number;
  autoPhase: number;
  lastRead: { v: number; fresh: boolean } | null;
};

const R0: RState = {
  t: 0,
  nextId: 1,
  packets: [],
  leader: 1,
  followers: [1, 1],
  myLast: 1,
  pendingSync: null,
  writeStart: 0,
  writeMs: null,
  stale: 0,
  fresh: 0,
  autoT: 0.5,
  autoPhase: 0,
  lastRead: null,
};

const HOP_R = 0.5;
const lIn = (): Pt => [RL.x - RL.w / 2, RL.y];
const fIn = (i: number): Pt => [RF[i].x - RF[i].w / 2, RF[i].y];

function sendWrite(st: RState): RState {
  return {
    ...st,
    nextId: st.nextId + 1,
    writeStart: st.t,
    packets: [...st.packets, { id: st.nextId, route: [rightOf(RC), lIn()], t: 0, dur: HOP_R, color: OUT.req, text: `v${st.leader + 1}`, meta: { kind: "write", v: st.leader + 1 } }],
  };
}

function sendRead(st: RState, ryw: boolean, pickB: boolean): RState {
  let to = pickB ? 1 : 0; // follower index, or -1 for the leader
  if (ryw && st.followers[to] < st.myLast) to = -1;
  const dest = to < 0 ? lIn() : fIn(to);
  return {
    ...st,
    nextId: st.nextId + 1,
    packets: [...st.packets, { id: st.nextId, route: [rightOf(RC), dest], t: 0, dur: HOP_R, color: C.violet, text: "read", meta: { kind: "read", to } }],
  };
}

function stepR(st: RState, dt: number, lag: number, sync: boolean, ryw: boolean, auto: boolean, coin: () => number): RState {
  const t = st.t + dt;
  let nextId = st.nextId;
  let { leader, myLast, pendingSync, writeMs, stale, fresh, lastRead } = st;
  const followers = st.followers.slice();
  const fresh_: Packet<RPM>[] = [];
  const ack = (v: number) => fresh_.push({ id: nextId++, route: [lIn(), rightOf(RC)], t: 0, dur: HOP_R, color: OUT.ok, text: "ok", meta: { kind: "ack", v } });

  const { moving, arrived } = advancePackets(st.packets, dt);
  for (const p of arrived) {
    const m = p.meta;
    if (m.kind === "write") {
      leader = m.v;
      for (let i = 0; i < 2; i++)
        fresh_.push({ id: nextId++, route: [bottomOf(RL), topOf(RF[i])], t: 0, dur: Math.max(0.25, lag * LAG_MULT[i]), color: C.aqua, r: 4, text: `v${m.v}`, meta: { kind: "repl", v: m.v, to: i } });
      if (sync) pendingSync = m.v;
      else ack(m.v);
    } else if (m.kind === "repl") {
      followers[m.to] = Math.max(followers[m.to], m.v);
      if (sync && m.to === 0 && pendingSync !== null && m.v >= pendingSync) {
        ack(pendingSync);
        pendingSync = null;
      }
    } else if (m.kind === "ack") {
      myLast = Math.max(myLast, m.v);
      writeMs = (t - st.writeStart) * 1000;
    } else if (m.kind === "read") {
      const v = m.to < 0 ? leader : followers[m.to];
      const ok = v >= myLast;
      fresh_.push({ id: nextId++, route: [m.to < 0 ? lIn() : fIn(m.to), rightOf(RC)], t: 0, dur: HOP_R, color: ok ? OUT.ok : OUT.fail, text: `v${v}`, meta: { kind: "readResp", v, fresh: ok } });
    } else if (m.kind === "readResp") {
      if (m.fresh) fresh++;
      else stale++;
      lastRead = { v: m.v, fresh: m.fresh };
    }
  }
  let next: RState = { ...st, t, nextId, packets: [...moving, ...fresh_], leader, followers, myLast, pendingSync, writeMs, stale, fresh, lastRead };
  if (auto) {
    let autoT = st.autoT - dt;
    let autoPhase = st.autoPhase;
    if (autoT <= 0) {
      if (autoPhase === 0 && next.pendingSync === null) {
        next = sendWrite(next);
        autoPhase = 1;
        autoT = sync ? 0.3 : 0.7;
      } else if (autoPhase === 1 && next.pendingSync === null && !next.packets.some((p) => p.meta.kind === "write" || p.meta.kind === "ack")) {
        next = sendRead(next, ryw, coin() < 0.5);
        autoPhase = 0;
        autoT = 1.6;
      } else autoT = 0.1;
    }
    next = { ...next, autoT, autoPhase };
  }
  return next;
}

export function ReplicationLag() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [lag, setLag] = useState(1.2);
  const [sync, setSync] = useState(false);
  const [ryw, setRyw] = useState(false);
  const [auto, setAuto] = useState(true);
  const [st, setSt] = useState<RState>(R0);
  const [coin] = useState(() => mulberry32(21));

  useAnimationFrame(running, (dt) => setSt(stepR(st, dt, lag, sync, ryw, auto, coin)));

  const story = sync
    ? "Synchronous replication to Follower A: the leader only acknowledges after A has applied the write, so writes take longer (watch the write latency), but A is never behind an acknowledged write."
    : ryw
      ? "Read-your-writes: the client remembers the log position of its last write; a follower that hasn't reached it can't serve the read, so it goes to the leader instead. No more stale reads of your own data."
      : st.stale > 0
        ? "Stale read! You saved v" + st.myLast + " and got an OK, but your next read went to a follower that hasn't received it yet. To the user, their edit vanished."
        : "You update your profile (write to the leader), then reload the page (read from a random follower). Followers apply the change only after the replication lag.";

  return (
    <Figure
      title="Replication lag: why your edit 'disappears'"
      caption="Writes go to the leader and stream asynchronously to two followers (B lags 1.6× more than A). Reads are spread over followers. Raise the lag, watch for red stale reads, then fix them with synchronous replication or read-your-writes routing."
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Replication lag (Follower A)" value={lag} min={0.2} max={3} step={0.1} onChange={setLag} format={(v) => `${fmt(v, 1)} s`} />
            <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
              <Toggle label="Sync to Follower A" checked={sync} onChange={setSync} />
              <Toggle label="Read-your-writes routing" checked={ryw} onChange={setRyw} />
              <Toggle label="Auto: write, then read" checked={auto} onChange={setAuto} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Fresh reads" value={st.fresh} color={OUT.ok} />
            <Readout label="Stale reads" value={st.stale} color={st.stale ? OUT.fail : undefined} />
            <Readout label="Last write latency" value={st.writeMs === null ? "–" : `${Math.round(st.writeMs)} ms`} sub="until the client got OK" />
            <Readout label="Follower lag" value={`A: ${st.leader - st.followers[0]} · B: ${st.leader - st.followers[1]}`} sub="versions behind" />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <PlayPause playing={playing} onChange={setPlaying} />
            <Button variant="primary" onClick={() => setSt(sendWrite(st))} disabled={st.pendingSync !== null}>
              Write v{st.leader + 1}
            </Button>
            <Button onClick={() => setSt(sendRead(st, ryw, false))}>Read from A</Button>
            <Button onClick={() => setSt(sendRead(st, ryw, true))}>Read from B</Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setSt({ ...R0, t: st.t })}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={720} height={330} ariaLabel="A client, a leader database and two followers with replication arrows">
          <Wire pts={[rightOf(RC), lIn()]} arrow />
          {RF.map((f, i) => (
            <g key={i}>
              <Wire pts={[bottomOf(RL), topOf(f)]} color={C.aqua} dash={sync && i === 0 ? undefined : "5 4"} width={sync && i === 0 ? 2.2 : 1.6} arrow />
              <Wire pts={[rightOf(RC), fIn(i)]} opacity={0.6} />
            </g>
          ))}
          <ArchNode {...RC} kind="user" label="You" sub={`saw OK for v${st.myLast}`} />
          <ArchNode {...RL} kind="db" label={`Leader · name = v${st.leader}`} sub="all writes go here" badge={st.pendingSync !== null ? "waiting for A" : undefined} badgeColor={C.violet} />
          {RF.map((f, i) => (
            <ArchNode
              key={i}
              {...f}
              kind="db"
              label={`Follower ${i ? "B" : "A"} · v${st.followers[i]}`}
              sub={st.followers[i] < st.leader ? `${st.leader - st.followers[i]} behind` : "up to date"}
              status={st.followers[i] < st.myLast ? "slow" : "ok"}
              badge={st.followers[i] < st.myLast ? "stale" : undefined}
            />
          ))}
          <CanvasText x={(RL.x + RF[0].x) / 2 - 36} y={180} size={10.5} color={C.aqua}>
            {sync ? "sync" : "async"} log shipping
          </CanvasText>
          <PacketLayer packets={st.packets} />
        </ArchCanvas>
      </div>
    </Figure>
  );
}

// ==================================================================
// 2. Failover: what async replication can lose.
// ==================================================================

type FMode = "async" | "semi" | "sync";
type FNode = { name: string; alive: boolean; log: number[] };
type FWrite = { id: number; t0: number; acked: boolean; lost: boolean };
type FState = {
  t: number;
  nextWrite: number;
  nextId: number;
  nodes: FNode[];
  leader: number;
  pending: { id: number; to: number; at: number; t0: number }[];
  writes: FWrite[];
  failoverAt: number | null;
  rejected: number;
  discarded: number;
  lastAckMs: number | null;
};

const F_LAG = [0.6, 1.4];
const F_EVERY = 0.55;
const F_DETECT = 1.2;
const FB: Box[] = [
  { x: 150, y: 70, w: 150, h: 52 },
  { x: 150, y: 175, w: 150, h: 52 },
  { x: 150, y: 280, w: 150, h: 52 },
];

function initF(): FState {
  return {
    t: 0,
    nextWrite: 0.3,
    nextId: 1,
    nodes: [
      { name: "DB 1", alive: true, log: [] },
      { name: "DB 2", alive: true, log: [] },
      { name: "DB 3", alive: true, log: [] },
    ],
    leader: 0,
    pending: [],
    writes: [],
    failoverAt: null,
    rejected: 0,
    discarded: 0,
    lastAckMs: null,
  };
}

function stepF(s: FState, dt: number, mode: FMode): FState {
  const t = s.t + dt;
  const nodes = s.nodes.map((n) => ({ ...n, log: n.log.slice() }));
  let { leader, failoverAt, rejected, lastAckMs, nextId } = s;
  const { discarded } = s;
  const writes = s.writes.map((w) => ({ ...w }));
  // Deliver replication.
  const pending = s.pending.filter((p) => {
    if (p.at > t) return true;
    const n = nodes[p.to];
    if (n.alive && !n.log.includes(p.id)) n.log.push(p.id);
    return false;
  });
  // New writes.
  let nextWrite = s.nextWrite;
  if (t >= nextWrite) {
    nextWrite = t + F_EVERY;
    if (nodes[leader].alive && failoverAt === null) {
      const id = nextId++;
      nodes[leader].log.push(id);
      writes.push({ id, t0: t, acked: false, lost: false });
      let k = 0;
      nodes.forEach((_, i) => {
        if (i !== leader) pending.push({ id, to: i, at: t + F_LAG[k++], t0: t });
      });
    } else rejected++;
  }
  // Acknowledge.
  const followers = nodes.map((_, i) => i).filter((i) => i !== leader);
  for (const w of writes) {
    if (w.acked || w.lost || !nodes[leader].log.includes(w.id)) continue;
    const has = (i: number) => nodes[i].log.includes(w.id);
    let ok = false;
    if (mode === "async") ok = true;
    else if (mode === "semi") ok = followers.some(has) || (t - w.t0 > 2.5 && !followers.some((i) => nodes[i].alive)); // falls back to async if no replica is up
    else ok = followers.every(has);
    if (ok && nodes[leader].alive) {
      w.acked = true;
      lastAckMs = (t - w.t0) * 1000;
    }
  }
  // Failover once the dead leader has been detected.
  if (failoverAt !== null && t >= failoverAt) {
    const cands = followers.filter((i) => nodes[i].alive);
    if (cands.length) {
      const best = cands.reduce((a, b) => (nodes[b].log.length > nodes[a].log.length ? b : a));
      const have = new Set(nodes[best].log);
      for (const w of writes) if (!have.has(w.id)) w.lost = true;
      for (const i of cands) if (i !== best) nodes[i].log = nodes[i].log.filter((id) => have.has(id));
      leader = best;
      failoverAt = null;
      for (let p = pending.length - 1; p >= 0; p--) if (!have.has(pending[p].id)) pending.splice(p, 1);
    }
  }
  return { ...s, t, nodes, leader, pending, writes, failoverAt, rejected, discarded, lastAckMs, nextWrite, nextId };
}

export function FailoverLab() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [mode, setMode] = useState<FMode>("async");
  const [s, setS] = useState<FState>(initF);

  useAnimationFrame(running, (dt) => setS(stepF(s, dt, mode)));

  const killLeader = () => {
    const nodes = s.nodes.map((n, i) => (i === s.leader ? { ...n, alive: false } : n));
    setS({ ...s, nodes, failoverAt: s.t + F_DETECT });
  };
  const toggleNode = (i: number) => {
    const n = s.nodes[i];
    if (i === s.leader && n.alive) return killLeader();
    let discarded = s.discarded;
    let log = n.log;
    if (!n.alive) {
      // Rejoin as a follower: drop writes the current leader never had, then catch up.
      const have = new Set(s.nodes[s.leader].log);
      const extra = n.log.filter((id) => !have.has(id));
      discarded += extra.length;
      log = s.nodes[s.leader].log.slice();
    }
    setS({ ...s, discarded, nodes: s.nodes.map((m, j) => (j === i ? { ...m, alive: !m.alive, log } : m)) });
  };
  const lost = s.writes.filter((w) => w.lost && w.acked).length;
  const acked = s.writes.filter((w) => w.acked).length;
  const blocked = s.writes.filter((w) => !w.acked && !w.lost && s.t - w.t0 > 2).length;
  const recent = s.writes.slice(-16);

  const packets: Packet<null>[] = s.pending.map((p) => {
    const from = FB[s.leader];
    const to = FB[p.to];
    return {
      id: p.id * 10 + p.to,
      route: [[from.x + from.w / 2 + 6, from.y], [from.x + from.w / 2 + 40, (from.y + to.y) / 2], [to.x + to.w / 2 + 6, to.y]],
      t: Math.min(s.t - p.t0, p.at - p.t0),
      dur: p.at - p.t0,
      color: C.aqua,
      r: 3.6,
      meta: null,
    };
  });

  const story =
    s.failoverAt !== null
      ? `The leader is dead. Writes are rejected until the failure is detected (${Math.round(F_DETECT * 1000)} ms here) and the most up-to-date follower is promoted.`
      : lost > 0
        ? `${lost} write${lost > 1 ? "s were" : " was"} acknowledged to clients and then lost: the promoted follower never received ${lost > 1 ? "them" : "it"}. That is the price of asynchronous replication.`
        : blocked > 0 && mode === "sync"
          ? "Fully synchronous: a follower is down, so no write can be acknowledged. Durability is perfect, availability is not."
          : mode === "async"
            ? "Asynchronous: the leader acknowledges immediately (fast) and ships the write to followers afterwards. Kill the leader mid-stream."
            : mode === "semi"
              ? "Semi-synchronous: the leader waits until at least one follower has the write. Kill the leader: the promoted follower has every acknowledged write."
              : "Synchronous to all followers: the slowest follower sets the write latency, and any follower failure blocks writes.";

  return (
    <Figure
      title="Failover lab: what does the new leader know?"
      caption="Each square is a write (numbered). Filled = stored on that node; red = acknowledged to the client but lost. Writes arrive every 55 ms (slowed down); DB 2 and DB 3 receive them after different delays. Kill the leader, then bring it back."
      controls={
        <div className="space-y-4">
          <Segmented
            label="Replication mode"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setS(initF());
            }}
            options={[
              { value: "async", label: "Asynchronous" },
              { value: "semi", label: "Semi-sync (1 follower)" },
              { value: "sync", label: "Synchronous (all)" },
            ]}
          />
          <Readouts cols={4}>
            <Readout label="Write ack latency" value={s.lastAckMs === null ? "–" : `${Math.round(s.lastAckMs / 10)} ms`} sub="slowed down 10×" />
            <Readout label="Acknowledged" value={acked} />
            <Readout label="Acked then lost" value={lost} color={lost ? C.red : undefined} />
            <Readout label="Rejected / blocked" value={`${s.rejected} / ${blocked}`} color={s.rejected + blocked ? C.orange : undefined} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <PlayPause playing={playing} onChange={setPlaying} />
            {s.nodes.map((n, i) => (
              <Button key={i} size="sm" variant={n.alive ? "secondary" : "primary"} onClick={() => toggleNode(i)}>
                {n.alive ? `Kill ${n.name}${i === s.leader ? " (leader)" : ""}` : `Revive ${n.name}`}
              </Button>
            ))}
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setS(initF())}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={720} height={340} ariaLabel="Three database nodes with their replicated write logs">
          {FB.map((b, i) => {
            const n = s.nodes[i];
            const have = new Set(n.log);
            return (
              <g key={i}>
                <ArchNode {...b} kind="db" label={`${n.name} · ${i === s.leader ? "leader" : "follower"}`} sub={`${n.log.length} writes`} status={n.alive ? "ok" : "down"} selected={i === s.leader && n.alive} />
                {recent.map((w, k) => {
                  const x = 252 + k * 28;
                  const lostHere = w.lost && w.acked;
                  const stored = have.has(w.id);
                  return (
                    <g key={w.id}>
                      <rect
                        x={x}
                        y={b.y - 12}
                        width={24}
                        height={24}
                        rx={5}
                        fill={stored ? (i === s.leader ? C.blue : C.aqua) : lostHere && i === s.leader ? "#fee2e2" : "#fff"}
                        fillOpacity={stored ? 0.85 : 1}
                        stroke={lostHere ? C.red : stored ? "none" : "#d4d4d8"}
                        strokeDasharray={stored ? undefined : "3 3"}
                        strokeWidth={lostHere ? 1.8 : 1}
                        style={{ transition: "fill 250ms" }}
                      />
                      <text x={x + 12} y={b.y + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill={stored ? "#fff" : lostHere ? C.red : C.faint}>
                        {w.id}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
          {recent.map((w, k) => (
            <text key={w.id} x={264 + k * 28} y={330} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={w.lost && w.acked ? C.red : w.acked ? C.green : C.faint}>
              {w.lost && w.acked ? "LOST" : w.acked ? "ack" : "…"}
            </text>
          ))}
          <PacketLayer packets={packets} />
          {s.discarded > 0 && (
            <CanvasText x={150} y={330} color={C.orange} size={10.5}>
              old leader discarded {s.discarded} unreplicated write{s.discarded > 1 ? "s" : ""}
            </CanvasText>
          )}
        </ArchCanvas>
      </div>
    </Figure>
  );
}

// ==================================================================
// 3. Sharding strategies and hot partitions.
// ==================================================================

type Strat = "range" | "hash";
type Load = "uniform" | "time" | "celebrity";
const NSH = 4;
const N_REQ = 4000;

function shardOf(strat: Strat, key: number, salted: string | null): number {
  if (strat === "hash") return fnv1a(salted ?? `k${key}`) % NSH;
  return Math.min(NSH - 1, Math.floor(key / (1_000_000 / NSH)));
}

function shardLoads(strat: Strat, load: Load, salt: boolean) {
  const rng = mulberry32(606);
  const reqs = new Array(NSH).fill(0);
  const sample: { shard: number; hot: boolean }[] = [];
  for (let i = 0; i < N_REQ; i++) {
    let key: number;
    let hot = false;
    if (load === "time") key = 1_000_000 - 1 - Math.floor(rng() * 5000); // new events: keys = latest timestamps
    else if (load === "celebrity" && rng() < 0.3) {
      key = 424_242;
      hot = true;
    } else key = Math.floor(rng() * 1_000_000);
    const salted = hot && salt ? `k${key}#${Math.floor(rng() * 8)}` : null;
    const s = shardOf(strat, key, salted);
    reqs[s]++;
    if (i < 400) sample.push({ shard: s, hot });
  }
  return { share: reqs.map((r) => r / N_REQ), sample };
}

const SHB: Box[] = Array.from({ length: NSH }, (_, i) => ({ x: 600, y: 50 + i * 78, w: 190, h: 56 }));
const ROUTER: Box = { x: 300, y: 167, w: 128, h: 54 };
const SRC: Box = { x: 70, y: 167, w: 104, h: 50 };

export function ShardingHotspots() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [strat, setStrat] = useState<Strat>("range");
  const [load, setLoad] = useState<Load>("uniform");
  const [salt, setSalt] = useState(false);
  const { share, sample } = useMemo(() => shardLoads(strat, load, salt), [strat, load, salt]);
  const [anim, setAnim] = useState<{ t: number; k: number; acc: number; packets: Packet<null>[] }>({ t: 0, k: 0, acc: 0, packets: [] });

  useAnimationFrame(running, (dt) => {
    const { moving } = advancePackets(anim.packets, dt);
    let acc = anim.acc + dt * 9;
    let k = anim.k;
    const fresh: Packet<null>[] = [];
    while (acc >= 1) {
      acc -= 1;
      const smp = sample[k % sample.length];
      k++;
      const b = SHB[smp.shard];
      fresh.push({ id: k, route: [rightOf(SRC), [ROUTER.x - ROUTER.w / 2, ROUTER.y], [ROUTER.x + ROUTER.w / 2, ROUTER.y], [b.x - b.w / 2, b.y]], t: 0, dur: 1.1, color: smp.hot ? C.red : SERIES[smp.shard], r: smp.hot ? 4.6 : 3.8, meta: null });
    }
    setAnim({ t: anim.t + dt, k, acc, packets: [...moving, ...fresh] });
  });

  const maxShare = Math.max(...share);
  const hotIdx = share.indexOf(maxShare);
  const skew = maxShare * NSH;
  const rangeLabel = (i: number) =>
    load === "time" ? ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec (now)"][i] : `ids ${i * 250}k–${(i + 1) * 250}k`;

  let story: string;
  if (load === "time" && strat === "range")
    story = "Range-partitioning by timestamp: every new event has a 'now' timestamp, so 100% of writes hit the last shard while the others sit idle. Classic hot partition.";
  else if (load === "celebrity" && !salt)
    story = `One key (user 424242, a celebrity) gets 30% of all traffic. ${strat === "hash" ? "Hashing spreads keys, not load on a single key:" : "Its range shard is"} shard ${hotIdx + 1} handles ${pct(maxShare, 0)}. Try salting the hot key.`;
  else if (load === "celebrity" && salt)
    story = `Salting: writes for the hot key go to key#0…key#7 ${strat === "hash" ? "which hash to different shards, so the load spreads" : "but range partitioning keeps them adjacent, so it doesn't help here: switch to hash"}. Reads must now gather all 8 pieces.`;
  else if (strat === "hash")
    story = "Hash partitioning: hash(key) mod N scatters keys evenly, so load is balanced for almost any key pattern. The price: range queries (all events in March) must ask every shard.";
  else story = "Range partitioning by user id with uniformly random ids: balanced, and range scans stay on one shard. It breaks when keys arrive in order (time) or one key is hot.";

  return (
    <Figure
      title="Range vs hash sharding, and the hot partition"
      caption="Requests flow through a router to four shards; the bars show each shard's share of traffic (ideal = 25%). Pick a workload and a strategy and find the combination that melts one shard."
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <Segmented
              label="Partition by"
              value={strat}
              onChange={setStrat}
              options={[
                { value: "range", label: "Key range" },
                { value: "hash", label: "Hash of key" },
              ]}
            />
            <Segmented
              label="Workload"
              value={load}
              onChange={setLoad}
              options={[
                { value: "uniform", label: "Random user ids" },
                { value: "time", label: "Time-series events" },
                { value: "celebrity", label: "Celebrity key" },
              ]}
            />
            {load === "celebrity" && <Toggle label="Salt the hot key (×8)" checked={salt} onChange={setSalt} />}
          </div>
          <Readouts cols={3}>
            <Readout label="Hottest shard" value={`#${hotIdx + 1}: ${pct(maxShare, 0)}`} color={skew > 1.5 ? C.red : C.green} />
            <Readout label="Skew (max / ideal)" value={`${fmt(skew, 2)}×`} sub="1.00× = perfectly balanced" />
            <Readout label="Capacity wasted" value={pct(1 - 1 / skew, 0)} sub="the cluster saturates when the hottest shard does" />
          </Readouts>
          <PlayPause playing={playing} onChange={setPlaying} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={720} height={340} ariaLabel="Requests routed to four shards with per-shard load bars">
          <Wire pts={[rightOf(SRC), [ROUTER.x - ROUTER.w / 2, ROUTER.y]]} arrow />
          {SHB.map((b, i) => (
            <Wire key={i} pts={[[ROUTER.x + ROUTER.w / 2, ROUTER.y], [b.x - b.w / 2, b.y]]} arrow />
          ))}
          <ArchNode {...SRC} kind="client" label="Writes" sub={load === "time" ? "events" : "users"} />
          <ArchNode {...ROUTER} kind="lb" label="Shard router" sub={strat === "hash" ? "hash(key) mod 4" : "key → range"} />
          {SHB.map((b, i) => (
            <ArchNode key={i} {...b} kind="db" color={SERIES[i]} label={`Shard ${i + 1} · ${pct(share[i], 0)}`} sub={strat === "range" ? rangeLabel(i) : `hash mod 4 = ${i}`} load={share[i] * NSH * 0.5} status={share[i] * NSH > 1.5 ? "hot" : "ok"} />
          ))}
          <PacketLayer packets={anim.packets} />
        </ArchCanvas>
      </div>
    </Figure>
  );
}

// ==================================================================
// 4. Resharding cost: how many keys move when you add a shard?
// ==================================================================

type RStrat = "mod" | "ring" | "fixed" | "split";
const NK = 120;
const KEYS = Array.from({ length: NK }, (_, i) => `user:${1000 + i * 37}`);

function ringOwner(key: string, n: number, vnodes = 64): number {
  const pts: [number, number][] = [];
  for (let s = 0; s < n; s++) for (let v = 0; v < vnodes; v++) pts.push([fnv1a(`shard-${s}-vn-${v}`), s]);
  pts.sort((a, b) => a[0] - b[0]);
  const h = fnv1a(key);
  for (const [p, s] of pts) if (p >= h) return s;
  return pts[0][1];
}

function assign(strat: RStrat, n: number): number[] {
  if (strat === "mod") return KEYS.map((k) => fnv1a(k) % n);
  if (strat === "ring") return KEYS.map((k) => ringOwner(k, n));
  if (strat === "fixed") {
    const P = 24;
    const owner = Array.from({ length: P }, (_, p) => p % 2); // start with 2 nodes
    for (let m = 2; m < n; m++) {
      // the new node m steals partitions from the most loaded nodes until balanced
      const target = Math.floor(P / (m + 1));
      for (let k = 0; k < target; k++) {
        const counts = Array.from({ length: m }, (_, i) => owner.filter((o) => o === i).length);
        const donor = counts.indexOf(Math.max(...counts));
        const idx = owner.lastIndexOf(donor);
        owner[idx] = m;
      }
    }
    return KEYS.map((k) => owner[fnv1a(k) % P]);
  }
  // Range: sorted keys; start with 2 equal ranges and split the largest range each time.
  const sorted = KEYS.map((k, i) => [fnv1a(`r${k}`), i] as [number, number]).sort((a, b) => a[0] - b[0]);
  let ranges: { lo: number; hi: number; owner: number }[] = [
    { lo: 0, hi: NK / 2, owner: 0 },
    { lo: NK / 2, hi: NK, owner: 1 },
  ];
  for (let m = 2; m < n; m++) {
    const big = ranges.reduce((a, b) => (b.hi - b.lo > a.hi - a.lo ? b : a));
    const mid = Math.floor((big.lo + big.hi) / 2);
    ranges = [...ranges.filter((r) => r !== big), { lo: big.lo, hi: mid, owner: big.owner }, { lo: mid, hi: big.hi, owner: m }];
  }
  const out = new Array(NK).fill(0);
  sorted.forEach(([, idx], pos) => {
    out[idx] = (ranges.find((r) => pos >= r.lo && pos < r.hi) ?? ranges[0]).owner;
  });
  return out;
}

const RS_TEXT: Record<RStrat, string> = {
  mod: "hash(key) mod N: changing N changes almost every key's remainder, so about N/(N+1) of all data moves. Resharding = rewriting nearly the whole dataset.",
  ring: "Consistent hashing: the new shard takes over a few arcs of the ring, so only about 1/(N+1) of the keys move, all of them to the new shard.",
  fixed: "Fixed partitions (e.g. 24 partitions, as in Kafka, Elasticsearch or Riak): keys never change partition; whole partitions are reassigned to the new node, so ~1/(N+1) of the data moves.",
  split: "Range splitting (Bigtable, HBase, MongoDB): split the biggest range in two and hand one half to the new shard. Only that half moves, but balance depends on which range you split.",
};

export function ReshardingCost() {
  const [strat, setStrat] = useState<RStrat>("mod");
  const [n, setN] = useState(4);
  const [after, setAfter] = useState(false);
  const before = useMemo(() => assign(strat, n), [strat, n]);
  const next = useMemo(() => assign(strat, n + 1), [strat, n]);
  const cur = after ? next : before;
  const moved = before.filter((s, i) => s !== next[i]).length;
  const expected = strat === "mod" ? n / (n + 1) : strat === "split" ? 1 / (2 * (2 ** Math.floor(Math.log2(n)))) : 1 / (n + 1);
  const ideal = 1 / (n + 1);

  return (
    <Figure
      title="Resharding cost: add one shard, count the moves"
      caption="120 keys, coloured by the shard that stores them. Press 'Add shard' to go from N to N+1: keys with a ring changed shards and must be copied across the network while the system is live."
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <Segmented
              label="Placement"
              value={strat}
              onChange={(v) => {
                setStrat(v);
                setAfter(false);
              }}
              options={[
                { value: "mod", label: "hash mod N" },
                { value: "ring", label: "Consistent hashing" },
                { value: "fixed", label: "Fixed partitions" },
                { value: "split", label: "Range split" },
              ]}
              size="sm"
            />
          </div>
          <ControlGrid cols={2}>
            <Slider
              label="Shards before"
              value={n}
              min={2}
              max={7}
              step={1}
              onChange={(v) => {
                setN(v);
                setAfter(false);
              }}
              format={(v) => `${v} → ${v + 1}`}
            />
            <div className="flex items-end gap-2">
              <Button variant="primary" onClick={() => setAfter(!after)}>
                {after ? `Back to ${n} shards` : `Add shard ${n + 1}`}
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Keys moved" value={`${moved} / ${NK}`} color={moved / NK > 0.5 ? C.red : C.green} />
            <Readout label="Fraction moved" value={pct(moved / NK, 0)} sub={`theory ≈ ${pct(expected, 0)}`} />
            <Readout label="Minimum possible" value={pct(ideal, 0)} sub="the new shard's fair share" />
          </Readouts>
        </div>
      }
    >
      <Narration>{RS_TEXT[strat]}</Narration>
      <div className="mt-3 grid grid-cols-12 gap-1">
        {KEYS.map((k, i) => {
          const mv = before[i] !== next[i];
          return (
            <div
              key={k}
              title={`${k}: shard ${before[i] + 1} → ${next[i] + 1}`}
              className={`flex h-7 items-center justify-center rounded-md font-mono text-[9.5px] font-semibold text-white transition-colors duration-500 ${after && mv ? "ring-2 ring-zinc-900 ring-offset-1" : ""}`}
              style={{ background: SERIES[cur[i] % SERIES.length], opacity: after && !mv ? 0.45 : 1 }}
            >
              {cur[i] + 1}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-zinc-600">
        {Array.from({ length: n + 1 }, (_, i) => (
          <span key={i} className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-sm" style={{ background: SERIES[i] }} />
            shard {i + 1} ({cur.filter((s) => s === i).length})
          </span>
        ))}
      </div>
    </Figure>
  );
}

// ==================================================================
// 5. Scatter-gather: tail latency of cross-shard queries.
// ==================================================================

export function FanoutTail() {
  const [n, setN] = useState(20);
  const [p, setP] = useState(0.01);
  const [seed, setSeed] = useState(5);
  const prob = 1 - (1 - p) ** n;
  const slow = useMemo(() => {
    const rng = mulberry32(seed);
    return Array.from({ length: n }, () => rng() < p);
  }, [n, p, seed]);
  const anySlow = slow.some(Boolean);

  return (
    <Figure
      title="Why cross-shard queries are slow: the tail at scale"
      caption="A query that cannot be routed to one shard (a secondary-index lookup, a global sort) is sent to every shard and must wait for the slowest reply. Each shard is slow on a small fraction p of requests (its p99 if p = 1%)."
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Shards queried (fan-out)" value={n} min={1} max={100} step={1} onChange={setN} format={(v) => String(v)} />
            <Segmented
              label="Per-shard slow probability"
              value={p}
              onChange={setP}
              options={[
                { value: 0.001, label: "0.1%" },
                { value: 0.01, label: "1% (p99)" },
                { value: 0.05, label: "5%" },
              ]}
            />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-3">
            <Readouts cols={2}>
              <Readout label="P(query is slow)" value={pct(prob, 1)} color={prob > 0.3 ? C.red : C.green} sub="1 − (1 − p)^N" />
              <Readout label="Equivalent" value={`p${fmt(100 * (1 - prob), 1)} of the query`} sub="= the shards' p99" />
            </Readouts>
            <Button onClick={() => setSeed(newSeed())}>Run one query</Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_14rem]">
        <Plot x={[1, 100]} y={[0, 1]} height={280} xLabel="shards queried N" yLabel="P(at least one slow reply)" formatY={(v) => `${Math.round(v * 100)}%`} ariaLabel="Probability a fan-out query is slow versus number of shards">
          {(s) => (
            <>
              <FnPath s={s} f={(x) => 1 - (1 - 0.001) ** x} color={C.aqua} width={1.5} dash="4 4" />
              <FnPath s={s} f={(x) => 1 - (1 - 0.01) ** x} color={C.blue} width={p === 0.01 ? 2.75 : 1.5} dash={p === 0.01 ? undefined : "4 4"} />
              <FnPath s={s} f={(x) => 1 - (1 - 0.05) ** x} color={C.orange} width={1.5} dash="4 4" />
              <HLine s={s} y={0.5} color={C.faint} />
              <VLine s={s} x={n} color={C.indigo} />
              <Dot s={s} x={n} y={prob} r={6} color={C.indigo} />
              <Label s={s} x={n} y={prob} dx={8} dy={-8} color={C.indigo} weight={700}>
                {pct(prob, 0)}
              </Label>
            </>
          )}
        </Plot>
        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">One query, {n} shards</div>
          <div className="flex flex-wrap gap-1">
            {slow.map((sl, i) => (
              <span key={`${seed}-${i}`} className={`pi-pop size-4 rounded-sm ${sl ? "bg-red-500" : "bg-emerald-400"}`} />
            ))}
          </div>
          <div className={`mt-2 rounded-lg px-3 py-2 text-[13px] ${anySlow ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>
            {anySlow ? "At least one shard was slow, so the whole query was slow." : "All shards answered quickly this time."}
          </div>
        </div>
      </div>
    </Figure>
  );
}
