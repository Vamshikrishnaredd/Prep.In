"use client";

import { useMemo, useRef, useState } from "react";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { usePhone } from "@/components/viz/use-phone";
import { C, SERIES } from "@/components/viz/colors";
import { choose } from "@/lib/stats";
import { mulberry32, newSeed, type Rng } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { ArchCanvas, EventLog, useAutoPlay, type ArchEdge, type ArchNode, type Packet } from "./_shared-b";

// ==================================================================
// 1. Partition playground: three replicas, CP vs AP
// ==================================================================

type NodeId = "A" | "B" | "C";
const IDS: NodeId[] = ["A", "B", "C"];
type LinkId = "AB" | "AC" | "BC";
const linkOf = (a: NodeId, b: NodeId): LinkId => [a, b].sort().join("") as LinkId;
/** A replica's current value (a write id), its timestamp and every write id it has ever heard of. */
type Replica = { v: number; ts: number; seen: number[] };
type Reps = Record<NodeId, Replica>;
type Mode = "CP" | "AP";
type Seg = { from: string; to: string; start: number; dur: number; color: string; label?: string; drop?: boolean };
type LogItem = { id: number; text: string; color: string };
type CapStats = { ok: number; errors: number; stale: number; lost: number };
type Pending = { reps: Reps; hist: Record<number, number[]>; log: { text: string; color: string }[]; stats: Partial<CapStats> };
type CapState = {
  reps: Reps;
  links: Record<LinkId, boolean>;
  op: { segs: Seg[]; end: number; status: string } | null;
  pending: Pending | null;
  clock: number;
  writes: number;
  /** For each successful write: the writes it causally supersedes (what its writer had seen), plus itself. */
  hist: Record<number, number[]>;
  lost: number[];
  log: LogItem[];
  stats: CapStats;
  logId: number;
};

function initCap(): CapState {
  return {
    reps: { A: { v: 0, ts: 0, seen: [0] }, B: { v: 0, ts: 0, seen: [0] }, C: { v: 0, ts: 0, seen: [0] } },
    links: { AB: true, AC: true, BC: true },
    op: null,
    pending: null,
    clock: 0,
    writes: 0,
    hist: { 0: [0] },
    lost: [],
    log: [],
    stats: { ok: 0, errors: 0, stale: 0, lost: 0 },
    logId: 1,
  };
}

const union = (a: readonly number[], b: readonly number[]) => Array.from(new Set([...a, ...b])).sort((x, y) => x - y);
const copyReps = (r: Reps): Reps => ({ A: { ...r.A }, B: { ...r.B }, C: { ...r.C } });

/** Anti-entropy over every live link until stable: both sides keep the higher timestamp (last-write-wins). */
function antiEntropy(reps: Reps, links: Record<LinkId, boolean>) {
  const out = copyReps(reps);
  const synced = new Set<string>();
  for (let pass = 0; pass < 3; pass++) {
    for (const [a, b] of [
      ["A", "B"],
      ["A", "C"],
      ["B", "C"],
    ] as [NodeId, NodeId][]) {
      if (!links[linkOf(a, b)]) continue;
      const ra = out[a];
      const rb = out[b];
      if (ra.ts === rb.ts && ra.seen.length === rb.seen.length) continue;
      if (ra.ts !== rb.ts) synced.add(`${a}↔${b}`);
      const win = ra.ts >= rb.ts ? ra : rb;
      const seen = union(ra.seen, rb.seen);
      out[a] = { v: win.v, ts: win.ts, seen };
      out[b] = { v: win.v, ts: win.ts, seen };
    }
  }
  return { reps: out, synced: Array.from(synced) };
}

/** Writes that no replica holds and that no current value causally supersedes: silently lost. */
function newlyLost(reps: Reps, hist: Record<number, number[]>, lost: readonly number[]): number[] {
  const covered = new Set(IDS.flatMap((i) => hist[reps[i].v] ?? [reps[i].v]));
  return Object.keys(hist)
    .map(Number)
    .filter((w) => !covered.has(w) && !lost.includes(w));
}

const POS: Record<string, { x: number; y: number }> = { client: { x: 80, y: 150 }, A: { x: 300, y: 55 }, B: { x: 300, y: 245 }, C: { x: 590, y: 150 } };
const lostText = (w: number) => ({ text: `conflict: last-write-wins threw away the write x=${w}, telling nobody`, color: C.violet });

export function PartitionPlayground() {
  const [mode, setMode] = useState<Mode>("CP");
  const [via, setVia] = useState<NodeId>("A");
  const [st, setSt] = useState<CapState>(initCap);
  const busy = st.op !== null;

  /** Apply a state change and log any writes that just became lost. */
  function settle(base: CapState, reps: Reps, hist: Record<number, number[]>, items: { text: string; color: string }[], stats: Partial<CapStats>): CapState {
    const gone = newlyLost(reps, hist, base.lost);
    const all = [...items, ...gone.map(lostText)];
    const logged = all.map((it, i) => ({ ...it, id: base.logId + i })).reverse();
    return {
      ...base,
      reps,
      hist,
      lost: [...base.lost, ...gone],
      log: [...logged, ...base.log].slice(0, 30),
      logId: base.logId + all.length,
      stats: { ...base.stats, ...stats, lost: base.stats.lost + gone.length },
    };
  }

  useAnimationFrame(busy, (dt) => {
    const clock = st.clock + dt;
    if (st.op && clock >= st.op.end && st.pending) {
      const p = st.pending;
      setSt(settle({ ...st, clock: 0, op: null, pending: null }, p.reps, p.hist, p.log, p.stats));
    } else setSt({ ...st, clock });
  });

  const reach = (x: NodeId) => IDS.filter((y) => y !== x && st.links[linkOf(x, y)]);
  const latest = IDS.map((i) => st.reps[i]).reduce((a, b) => (b.ts > a.ts ? b : a));

  function start(segs: Seg[], status: string, pending: Pending, writes = st.writes) {
    const end = Math.max(...segs.map((s) => s.start + s.dur)) + 0.15;
    setSt({ ...st, writes, clock: 0, op: { segs, end, status }, pending });
  }

  function write() {
    const x = via;
    const others = IDS.filter((y) => y !== x);
    const ok = reach(x);
    const missed = others.filter((y) => !ok.includes(y));
    const v = st.writes + 1;
    const reps = copyReps(st.reps);
    const segs: Seg[] = [{ from: "client", to: x, start: 0, dur: 0.45, color: C.blue, label: `x=${v}` }];
    others.forEach((y) => segs.push({ from: x, to: y, start: 0.45, dur: 0.5, color: C.orange, drop: !ok.includes(y) }));
    const commit = (knownBefore: number[]) => {
      const h = union(knownBefore, [v]);
      for (const y of [x, ...ok]) reps[y] = { v, ts: v, seen: union(reps[y].seen, h) };
      return { ...st.hist, [v]: h };
    };
    if (mode === "CP") {
      ok.forEach((y) => segs.push({ from: y, to: x, start: 0.95, dur: 0.45, color: C.green, label: "ack" }));
      if (ok.length + 1 >= 2) {
        // A majority write first learns the majority's state, so it supersedes everything committed before it.
        const hist = commit([x, ...ok].reduce<number[]>((acc, y) => union(acc, st.reps[y].seen), []));
        segs.push({ from: x, to: "client", start: 1.45, dur: 0.45, color: C.green, label: "OK" });
        start(
          segs,
          "copying to most replicas…",
          { reps, hist, log: [{ text: `write x=${v} via ${x}: OK on ${[x, ...ok].join(" + ")}${missed.length ? ` (${missed.join(", ")} cannot be reached, will catch up)` : ""}`, color: C.green }], stats: { ok: st.stats.ok + 1 } },
          v,
        );
      } else {
        segs.push({ from: x, to: "client", start: 1.6, dur: 0.45, color: C.red, label: "ERR" });
        start(
          segs,
          "waiting for most replicas… gave up",
          { reps: st.reps, hist: st.hist, log: [{ text: `write x=${v} via ${x}: ERROR, cannot reach 2 of 3. CP refuses, so the copies do not split apart.`, color: C.red }], stats: { errors: st.stats.errors + 1 } },
          v,
        );
      }
    } else {
      const hist = commit(st.reps[x].seen);
      segs.push({ from: x, to: "client", start: 0.45, dur: 0.45, color: C.green, label: "OK" });
      start(
        segs,
        "saved here first, copying to the others later…",
        { reps, hist, log: [{ text: `write x=${v} via ${x}: OK${missed.length ? ` (never reached ${missed.join(", ")})` : ""}`, color: C.green }], stats: { ok: st.stats.ok + 1 } },
        v,
      );
    }
  }

  function read() {
    const x = via;
    const others = IDS.filter((y) => y !== x);
    const ok = reach(x);
    const segs: Seg[] = [{ from: "client", to: x, start: 0, dur: 0.45, color: C.blue, label: "get" }];
    if (mode === "CP") {
      others.forEach((y) => segs.push({ from: x, to: y, start: 0.45, dur: 0.45, color: C.violet, drop: !ok.includes(y) }));
      ok.forEach((y) => segs.push({ from: y, to: x, start: 0.9, dur: 0.45, color: C.violet }));
      if (ok.length + 1 >= 2) {
        const best = [x, ...ok].map((y) => st.reps[y]).reduce((a, b) => (b.ts > a.ts ? b : a));
        segs.push({ from: x, to: "client", start: 1.35, dur: 0.45, color: C.green, label: `x=${best.v}` });
        start(segs, "asking most replicas…", { reps: st.reps, hist: st.hist, log: [{ text: `read via ${x}: x=${best.v}, the latest (2 or more replicas answered)`, color: C.green }], stats: { ok: st.stats.ok + 1 } });
      } else {
        segs.push({ from: x, to: "client", start: 1.5, dur: 0.45, color: C.red, label: "ERR" });
        start(segs, "cannot reach 2 of 3… gave up", {
          reps: st.reps,
          hist: st.hist,
          log: [{ text: `read via ${x}: ERROR, ${x} is on the smaller side and will not risk an old answer`, color: C.red }],
          stats: { errors: st.stats.errors + 1 },
        });
      }
    } else {
      const r = st.reps[x];
      const stale = r.ts < latest.ts;
      segs.push({ from: x, to: "client", start: 0.45, dur: 0.45, color: stale ? C.yellow : C.green, label: `x=${r.v}` });
      start(segs, "answering from its own copy…", {
        reps: st.reps,
        hist: st.hist,
        log: [{ text: stale ? `read via ${x}: x=${r.v}, OLD (newest write is x=${latest.v})` : `read via ${x}: x=${r.v}`, color: stale ? C.yellow : C.green }],
        stats: stale ? { stale: st.stats.stale + 1, ok: st.stats.ok + 1 } : { ok: st.stats.ok + 1 },
      });
    }
  }

  function setLinks(links: Record<LinkId, boolean>, what: string) {
    if (busy) return;
    const healed = (Object.keys(links) as LinkId[]).some((l) => links[l] && !st.links[l]);
    if (!healed) {
      setSt({ ...st, links, log: [{ id: st.logId, text: what, color: C.red }, ...st.log].slice(0, 30), logId: st.logId + 1 });
      return;
    }
    const ae = antiEntropy(st.reps, links);
    setSt(settle({ ...st, links }, ae.reps, st.hist, [{ text: `${what}${ae.synced.length ? `: replicas repair each other, ${ae.synced.join(", ")}` : ""}`, color: C.aqua }], {}));
  }

  function toggleLink(l: LinkId) {
    const up = !st.links[l];
    setLinks({ ...st.links, [l]: up }, up ? `link ${l[0]}–${l[1]} healed` : `link ${l[0]}–${l[1]} cut: a network partition`);
  }

  // Animation of the current operation.
  const packets: Packet[] = [];
  const drops: { x: number; y: number; key: string }[] = [];
  if (st.op) {
    st.op.segs.forEach((s, i) => {
      const f = (st.clock - s.start) / s.dur;
      if (f < 0) return;
      if (s.drop) {
        if (f < 0.5) packets.push({ id: `s${i}`, from: s.from, to: s.to, t: f, color: s.color, r: 6 });
        else drops.push({ x: (POS[s.from].x + POS[s.to].x) / 2, y: (POS[s.from].y + POS[s.to].y) / 2, key: `d${i}` });
      } else if (f < 1) packets.push({ id: `s${i}`, from: s.from, to: s.to, t: f, color: s.color, r: s.label ? 10 : 6, label: s.label, shape: s.label && s.label.length > 3 ? "square" : "dot" });
    });
  }

  const minority = (x: NodeId) => reach(x).length + 1 < 2;
  const nodes: ArchNode[] = [
    { id: "client", ...POS.client, w: 104, label: "Client", sub: `talks to ${via}`, kind: "client", color: C.blue },
    ...IDS.map((id): ArchNode => {
      const r = st.reps[id];
      const stale = r.ts < latest.ts;
      const down = mode === "CP" && minority(id);
      return {
        id,
        ...POS[id],
        w: 132,
        h: 50,
        label: `Replica ${id}`,
        sub: down ? "cut off: refuses" : stale ? "old copy" : "up to date",
        kind: "db",
        color: id === via ? C.indigo : C.faint,
        tone: down ? "bad" : stale ? "warn" : id === via ? "active" : "normal",
        badge: `x=${r.v}`,
        badgeColor: r.v === 0 ? C.muted : SERIES[(r.v - 1) % SERIES.length],
      };
    }),
  ];
  const edges: ArchEdge[] = [
    ...(["AB", "AC", "BC"] as LinkId[]).map((l): ArchEdge => ({ from: l[0], to: l[1], arrow: false, tone: st.links[l] ? "normal" : "cut", id: l, label: st.links[l] ? undefined : "partition" })),
    { from: "client", to: via, dashed: true, color: C.blue },
  ];

  const status = st.op
    ? st.op.status
    : mode === "CP"
      ? "CP: each write and read needs 2 of the 3 replicas. During a cut, the smaller side gives an error, not an old value. Tap a line to cut it, then write and read."
      : "AP: every replica answers from its own copy and tells the others later. During a cut both sides keep working, so reads can be old and writes can clash. Heal the line to see last-write-wins pick one.";

  return (
    <Figure
      title="Cut the network: refuse, or answer anyway?"
      caption={
        <>
          <strong>Tap a line</strong> between replicas to cut it (or use &quot;Isolate C&quot;). Pick the replica to talk to, then write and read. Try
          this in both modes: isolate C, write via A, read via C. For a clash: in AP mode isolate C, write via A <em>and</em> via C, then heal.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
            <Segmented
              label="System type"
              value={mode}
              onChange={(m) => {
                if (!busy) setMode(m);
              }}
              options={[
                { value: "CP", label: "CP: consistent" },
                { value: "AP", label: "AP: available" },
              ]}
            />
            <Segmented
              label="Client talks to"
              value={via}
              onChange={(v) => {
                if (!busy) setVia(v);
              }}
              options={IDS.map((i) => ({ value: i, label: `Replica ${i}` }))}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={write} variant="primary" disabled={busy}>
              Write x = {st.writes + 1}
            </Button>
            <Button onClick={read} disabled={busy}>
              Read x
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setLinks({ AB: true, AC: false, BC: false }, "partition: C is cut off from A and B")} disabled={busy}>
              Isolate C
            </Button>
            <Button onClick={() => setLinks({ AB: true, AC: true, BC: true }, "all links healed")} disabled={busy}>
              Heal all
            </Button>
            <Button onClick={() => setSt(initCap())} variant="ghost">
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Successful requests" value={st.stats.ok} color={C.green} />
            <Readout label="Errors (no answer)" value={st.stats.errors} color={C.red} />
            <Readout label="Old-value reads" value={st.stats.stale} color={C.yellow} />
            <Readout label="Writes thrown away" value={st.stats.lost} color={C.violet} />
          </Readouts>
        </div>
      }
    >
      <Narration>{status}</Narration>
      <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem]">
        <ArchCanvas width={700} height={300} nodes={nodes} edges={edges} packets={packets} onEdgeClick={(e) => e.id && toggleLink(e.id as LinkId)} ariaLabel="Three replicas, a client, and lines between the replicas that you can tap to cut">
          {() => (
            <g>
              {drops.map((d) => (
                <g key={d.key} className="pi-pop">
                  <circle cx={d.x} cy={d.y} r={11} fill="#fff" stroke={C.red} strokeWidth={2} />
                  <text x={d.x} y={d.y + 4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill={C.red}>
                    ✗
                  </text>
                </g>
              ))}
            </g>
          )}
        </ArchCanvas>
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">History</div>
          <EventLog items={st.log} empty="Write or read to begin." height="h-56" />
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 2. Quorum playground: N, W, R and overlapping replica sets
// ==================================================================

const RTT = [2, 3, 15, 40, 75, 110, 150];
const PLACE = ["same rack", "same AZ", "other AZ", "other region", "other region", "far region", "far region"];

function pickK(rng: Rng, n: number, k: number): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, k).sort((a, b) => a - b);
}

export function QuorumPlayground() {
  const [N, setN] = useState(5);
  const [W, setW] = useState(3);
  const [R, setR] = useState(2);
  const [writeSet, setWriteSet] = useState<number[]>([0, 2, 3]);
  const [readSet, setReadSet] = useState<number[]>([1, 4]);
  const [trials, setTrials] = useState<{ n: number; stale: number }>({ n: 0, stale: 0 });

  const w = Math.min(W, N);
  const r = Math.min(R, N);
  const ws = writeSet.filter((i) => i < N).slice(0, w);
  const rs = readSet.filter((i) => i < N).slice(0, r);
  const overlap = rs.filter((i) => ws.includes(i));
  const readComplete = rs.length === r;
  const fresh = overlap.length > 0;
  const strict = r + w > N;
  const pStale = r <= N - w ? choose(N - w, r) / choose(N, r) : 0;
  const sorted = RTT.slice(0, N).sort((a, b) => a - b);
  const writeLat = sorted[w - 1];
  const readLat = sorted[r - 1];

  function fitSets(n: number, ww: number, rr: number, seed = 3) {
    const rng = mulberry32(seed);
    setWriteSet(pickK(rng, n, Math.min(ww, n)));
    setReadSet(pickK(rng, n, Math.min(rr, n)));
    setTrials({ n: 0, stale: 0 });
  }

  function toggleRead(i: number) {
    if (rs.includes(i)) setReadSet(rs.filter((j) => j !== i));
    else if (rs.length < r) setReadSet([...rs, i]);
    else setReadSet([...rs.slice(1), i]);
  }

  function runTrials() {
    const rng = mulberry32(newSeed());
    let stale = 0;
    for (let k = 0; k < 1000; k++) {
      const a = pickK(rng, N, w);
      const b = pickK(rng, N, r);
      if (!b.some((i) => a.includes(i))) stale++;
    }
    setTrials({ n: trials.n + 1000, stale: trials.stale + stale });
  }

  const cx = 360;
  const cy = 165;
  const rad = 118;
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / N;
    return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
  };

  return (
    <Figure
      title="Does every read see the latest write?"
      caption={
        <>
          A write is confirmed once <strong>W</strong> replicas have it (orange, new value v2). The others still hold v1. A read asks <strong>R</strong>{" "}
          replicas and keeps the newest version. <strong>Tap replicas to choose the ones you read.</strong> If R + W &gt; N, every possible choice
          shares a replica with the writes (gold ring), so you see v2. The waiting times show the cost: bigger groups wait for farther replicas.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider
              label="Replicas N"
              value={N}
              min={1}
              max={7}
              step={1}
              onChange={(v) => {
                setN(v);
                const ww = Math.min(W, v);
                const rr = Math.min(R, v);
                setW(ww);
                setR(rr);
                fitSets(v, ww, rr);
              }}
              format={(v) => String(v)}
            />
            <Slider
              label="Write quorum W"
              value={w}
              min={1}
              max={N}
              step={1}
              onChange={(v) => {
                setW(v);
                fitSets(N, v, r);
              }}
              format={(v) => String(v)}
            />
            <Slider
              label="Read quorum R"
              value={r}
              min={1}
              max={N}
              step={1}
              onChange={(v) => {
                setR(v);
                fitSets(N, w, v);
              }}
              format={(v) => String(v)}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="R + W vs N" value={`${r + w} ${strict ? ">" : "≤"} ${N}`} color={strict ? C.green : C.red} sub={strict ? "always shares one" : "can miss the write"} />
            <Readout label="Chance of old read" value={pct(pStale, 1)} sub={trials.n ? `test: ${pct(trials.stale / trials.n, 1)} of ${trials.n}` : "random choices"} />
            <Readout label="Write wait" value={`${writeLat} ms`} sub={`survives ${N - w} down`} />
            <Readout label="Read wait" value={`${readLat} ms`} sub={`survives ${N - r} down`} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            {(
              [
                [3, 2, 2, "N=3, W=2, R=2"],
                [3, 3, 1, "N=3, W=3, R=1"],
                [3, 1, 1, "N=3, W=1, R=1"],
                [5, 3, 3, "N=5, W=3, R=3"],
              ] as const
            ).map(([n, ww, rr, label]) => (
              <Button
                key={label}
                size="sm"
                onClick={() => {
                  setN(n);
                  setW(ww);
                  setR(rr);
                  fitSets(n, ww, rr, n * 10 + ww + rr);
                }}
              >
                {label}
              </Button>
            ))}
            <div className="flex-1" />
            <Button size="sm" onClick={() => fitSets(N, w, r, newSeed())}>
              New random write + read
            </Button>
            <Button size="sm" variant="primary" onClick={runTrials}>
              Run 1,000 random reads
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {!readComplete
          ? `Pick ${r - rs.length} more replica${r - rs.length > 1 ? "s" : ""} to read.`
          : fresh
            ? `Up-to-date read: replica${overlap.length > 1 ? "s" : ""} ${overlap.map((i) => i + 1).join(", ")} ${overlap.length > 1 ? "are" : "is"} in both groups, so the newest version (v2) wins.${strict ? " With R + W > N any choice of reads does this." : " Lucky this time: with R + W ≤ N some choices miss every written replica."}`
            : `Old read: none of the ${r} replicas you asked has v2. The client gets v1, although the write was confirmed. This can happen only because R + W ≤ N.`}
      </Narration>
      <div className="mt-3">
        <div className="min-w-0">
          <svg viewBox="0 0 720 330" className="block h-auto w-full select-none" role="img" aria-label="Replicas around a middle machine, coloured by version. The ones you read have a dark ring.">
            {Array.from({ length: N }, (_, i) => {
              const p = pos(i);
              return (
                <g key={`l${i}`}>
                  <line x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#e4e4e7" strokeWidth={1.5} />
                  <text x={(cx + p.x) / 2} y={(cy + p.y) / 2 - 4} textAnchor="middle" fontSize={10} fill={C.muted} paintOrder="stroke" stroke="#fff" strokeWidth={3}>
                    {RTT[i]} ms
                  </text>
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r={34} fill="#fff" stroke={C.indigo} strokeWidth={2} />
            <text x={cx} y={cy - 3} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.ink}>
              coordinator
            </text>
            <text x={cx} y={cy + 12} textAnchor="middle" fontSize={11} fontWeight={700} fill={readComplete ? (fresh ? C.green : C.red) : C.muted}>
              {readComplete ? (fresh ? "reads v2 ✓" : "reads v1 ✗") : "…"}
            </text>
            {Array.from({ length: N }, (_, i) => {
              const p = pos(i);
              const inW = ws.includes(i);
              const inR = rs.includes(i);
              const both = inW && inR;
              return (
                <g
                  key={i}
                  role="button"
                  tabIndex={0}
                  aria-label={`Replica ${i + 1}, ${inW ? "has v2" : "has v1"}${inR ? ", in read set" : ""}`}
                  style={{ cursor: "pointer", outline: "none" }}
                  onClick={() => toggleRead(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleRead(i);
                    }
                  }}
                >
                  {both && <circle cx={p.x} cy={p.y} r={36} fill={C.yellow} opacity={0.3} className="pi-pop" />}
                  <circle cx={p.x} cy={p.y} r={27} fill={inW ? C.orange : C.blue} stroke={inR ? C.ink : "#fff"} strokeWidth={inR ? 3.5 : 2} strokeDasharray={inR ? undefined : undefined} />
                  <text x={p.x} y={p.y - 2} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff">
                    {inW ? "v2" : "v1"}
                  </text>
                  <text x={p.x} y={p.y + 11} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#fff">
                    #{i + 1}
                  </text>
                  <text x={p.x} y={p.y + (p.y > cy ? 44 : -34)} textAnchor="middle" fontSize={9.5} fill={C.muted}>
                    {PLACE[i]}
                  </text>
                  {inR && (
                    <text x={p.x + 30} y={p.y - 22} fontSize={10} fontWeight={700} fill={C.ink}>
                      R
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full" style={{ background: C.orange }} /> has the new write (v2): the W group
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full" style={{ background: C.blue }} /> still v1
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full border-[3px] border-zinc-900 bg-white" /> you read it (R)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full" style={{ background: C.yellow, opacity: 0.6 }} /> in both
          </span>
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 3. Gossip anti-entropy and last-write-wins with clock skew
// ==================================================================

const GN = 6;
type GNode = { v: number; ts: number };
type GState = {
  nodes: GNode[];
  clock: number;
  roundAcc: number;
  round: number;
  pairs: [number, number][];
  sinceWrite: number;
  convergedAt: number | null;
  log: LogItem[];
  logId: number;
  nextV: number;
  written: { v: number; real: number; ts: number; node: number }[];
};

function initGossip(): GState {
  return {
    nodes: Array.from({ length: GN }, () => ({ v: 0, ts: 0 })),
    clock: 0,
    roundAcc: 0,
    round: 0,
    pairs: [],
    sinceWrite: 0,
    convergedAt: null,
    log: [],
    logId: 1,
    nextV: 1,
    written: [],
  };
}

const ROUND = 1.1;

/** A node keeps a write only if its timestamp is not older than what it already has. */
const putAt = (nodes: GNode[], node: number, v: number, ts: number) => nodes.map((n, i) => (i === node && ts >= n.ts ? { v, ts } : n));

function gossipStep(s: GState, dt: number, rng: Rng): GState {
  let { roundAcc, round, pairs, sinceWrite, convergedAt } = s;
  let nodes = s.nodes;
  const clock = s.clock + dt;
  roundAcc += dt;
  if (roundAcc >= ROUND) {
    roundAcc -= ROUND;
    // Apply the exchanges of the round that just finished (push-pull: both keep the higher timestamp).
    nodes = s.nodes.map((n) => ({ ...n }));
    for (const [a, b] of pairs) {
      const win = nodes[a].ts >= nodes[b].ts ? nodes[a] : nodes[b];
      nodes[a] = { ...win };
      nodes[b] = { ...win };
    }
    round++;
    sinceWrite++;
    const agree = nodes.every((n) => n.ts === nodes[0].ts);
    if (agree && convergedAt === null && s.written.length) convergedAt = sinceWrite;
    pairs = Array.from({ length: GN }, (_, a) => {
      let b = Math.floor(rng() * (GN - 1));
      if (b >= a) b++;
      return [a, b] as [number, number];
    });
  }
  return { ...s, nodes, clock, roundAcc, round, pairs, sinceWrite, convergedAt };
}

export function GossipConvergence() {
  const [skew, setSkew] = useState(0);
  const [st, setSt] = useState<GState>(initGossip);
  const [rng] = useState(() => mulberry32(17));
  const box = useRef<HTMLDivElement>(null);
  const { running, on, toggle } = useAutoPlay(box);

  useAnimationFrame(running, (dt) => setSt(gossipStep(st, dt, rng)));

  const nodeClock = (i: number) => st.clock + (i === 0 ? skew : 0);

  function writeAt(node: number, extraLog?: string) {
    const v = st.nextV;
    const ts = nodeClock(node);
    const nodes = putAt(st.nodes, node, v, ts);
    const ignored = ts < st.nodes[node].ts ? `. Ignored: this node already holds timestamp ${fmt(st.nodes[node].ts, 1)}` : "";
    const item: LogItem = { id: st.logId, text: `${extraLog ?? ""}node ${node + 1} writes v${v} at real time ${fmt(st.clock, 1)} s, timestamp ${fmt(ts, 1)}${ignored}`, color: SERIES[v % SERIES.length] };
    return { ...st, nodes, nextV: v + 1, sinceWrite: 0, convergedAt: null, log: [item, ...st.log].slice(0, 20), logId: st.logId + 1, written: [...st.written, { v, real: st.clock, ts, node }] };
  }

  function skewDemo() {
    // Node 1 (clock ahead) writes first; node 4 writes a moment later in real time. LWW keeps the older write.
    const a = writeAt(0, "");
    const v2 = a.nextV;
    const real = st.clock + 0.5;
    const ts2 = real;
    const nodes = putAt(a.nodes, 3, v2, ts2);
    const item: LogItem = { id: a.logId, text: `node 4 writes v${v2} 0.5 s LATER (real time ${fmt(real, 1)} s), timestamp ${fmt(ts2, 1)}`, color: SERIES[v2 % SERIES.length] };
    setSt({ ...a, nodes, nextV: v2 + 1, log: [item, ...a.log].slice(0, 20), logId: a.logId + 1, written: [...a.written, { v: v2, real, ts: ts2, node: 3 }] });
    if (!on) toggle();
  }

  const latestReal = st.written.length ? st.written.reduce((x, y) => (y.real > x.real ? y : x)) : null;
  const winner = st.nodes.reduce((a, b) => (b.ts > a.ts ? b : a));
  const agree = st.nodes.filter((n) => n.ts === winner.ts).length;
  const lostNewest = latestReal && agree === GN && winner.v !== latestReal.v;
  // How fast node 1's clock was when it made the winning write (the slider may have moved since).
  const winWrite = st.written.find((x) => x.v === winner.v);
  const lead = winWrite ? winWrite.ts - winWrite.real : 0;

  const phone = usePhone();
  const cx = 360;
  const cy = 160;
  const rad = 120;
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / GN;
    return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
  };
  const f = st.roundAcc / ROUND;

  const text = !st.written.length
    ? "Every node (replica) holds v0. Press “Write at a random node”. Each round, every node compares with one random other node, and both keep the higher timestamp. This is gossip."
    : lostNewest
      ? `All agree on v${winner.v}, but the last write in real time was v${latestReal?.v}. Node 1's clock was ${fmt(lead, 1)} s fast. So its older write has the bigger timestamp, and last-write-wins drops the newer one.`
      : agree === GN
        ? `All agree: all ${GN} replicas hold v${winner.v} after ${st.convergedAt ?? st.sinceWrite} gossip round${(st.convergedAt ?? st.sinceWrite) === 1 ? "" : "s"}. Gossip usually needs about log₂(N) rounds, plus a few for late ones.`
        : `${agree} of ${GN} replicas have v${winner.v}. Until all agree, a read may return an older value. That gap is the price of eventual consistency.`;

  return (
    <Figure
      title="Copies catch up: gossip and last-write-wins"
      caption={
        <>
          Six replicas compare with random others each round (anti-entropy, the repair work). Watch a write spread. Then try two writes at once: last-write-wins
          (LWW) keeps the one with the larger timestamp. Now give node 1 a fast clock and press <strong>Skew demo</strong>. Node 4&apos;s write
          happens later in real time, but it loses.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Node 1 clock runs fast by" value={skew} min={0} max={5} step={0.5} onChange={setSkew} format={(v) => `+${fmt(v, 1)} s`} hint="Clock-sync tools usually keep real clocks within about 100 ms. A bad machine can be far more wrong." />
            <Readouts cols={2}>
              <Readout label="Replicas that agree" value={`${agree} / ${GN}`} color={agree === GN ? C.green : C.yellow} />
              <Readout label="Rounds since write" value={st.written.length ? st.sinceWrite : "—"} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setSt(writeAt(Math.floor(rng() * GN)));
                if (!on) toggle();
              }}
              variant="primary"
            >
              Write at a random node
            </Button>
            <Button
              onClick={() => {
                const a = writeAt(1);
                const v2 = a.nextV;
                const ts2 = st.clock + 0.01;
                const nodes = putAt(a.nodes, 4, v2, ts2);
                const item: LogItem = { id: a.logId, text: `node 5 writes v${v2} at the same moment, timestamp ${fmt(ts2, 2)}`, color: SERIES[v2 % SERIES.length] };
                setSt({ ...a, nodes, nextV: v2 + 1, log: [item, ...a.log].slice(0, 20), logId: a.logId + 1, written: [...a.written, { v: v2, real: st.clock + 0.01, ts: ts2, node: 4 }] });
                if (!on) toggle();
              }}
            >
              Two writes at once
            </Button>
            <Button onClick={skewDemo} disabled={skew < 1}>
              Skew demo
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setSt(initGossip())} variant="ghost">
              Reset
            </Button>
            <Button onClick={toggle} className="w-24">
              {on ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <div ref={box}>
        <Narration>{text}</Narration>
        <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="min-w-0">
            <svg viewBox={phone ? `${cx - 172} -10 344 340` : "0 0 720 320"} className="pi-plot block h-auto w-full overflow-visible" style={{ ["--phone" as string]: "344 / 340" }} role="img" aria-label="Six replicas in a ring comparing values by gossip">
              {st.pairs.map(([a, b], k) => {
                const p = pos(a);
                const q = pos(b);
                const t = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
                return (
                  <g key={k}>
                    <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#e4e4e7" strokeWidth={1.2} />
                    <circle cx={p.x + (q.x - p.x) * t} cy={p.y + (q.y - p.y) * t} r={5} fill={SERIES[st.nodes[a].v % SERIES.length]} stroke="#fff" strokeWidth={1.2} />
                    <circle cx={q.x + (p.x - q.x) * t} cy={q.y + (p.y - q.y) * t} r={5} fill={SERIES[st.nodes[b].v % SERIES.length]} stroke="#fff" strokeWidth={1.2} />
                  </g>
                );
              })}
              {st.nodes.map((n, i) => {
                const p = pos(i);
                const color = SERIES[n.v % SERIES.length];
                const isWinner = n.ts === winner.ts;
                return (
                  <g key={i}>
                    {isWinner && st.written.length > 0 && <circle cx={p.x} cy={p.y} r={36} fill={color} opacity={0.15} />}
                    <circle cx={p.x} cy={p.y} r={28} fill={color} stroke="#fff" strokeWidth={2} style={{ transition: "fill 300ms" }} />
                    <text x={p.x} y={p.y + 1} textAnchor="middle" fontSize={14} fontWeight={800} fill="#fff">
                      v{n.v}
                    </text>
                    <text x={p.x} y={p.y + 14} textAnchor="middle" fontSize={9} fill="#fff">
                      ts {fmt(n.ts, 1)}
                    </text>
                    <text x={p.x} y={p.y + (p.y > cy ? 46 : -36)} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={i === 0 && skew > 0 ? C.red : C.muted}>
                      node {i + 1}
                      {i === 0 && skew > 0 ? ` (clock +${fmt(skew, 1)} s)` : ""}
                    </text>
                  </g>
                );
              })}
              <text x={cx} y={cy + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.muted}>
                round {st.round}
              </text>
            </svg>
          </div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Writes</div>
            <EventLog items={st.log} empty="No writes yet." height="h-56" />
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 4. Consistency models game: which is the strongest model this history satisfies?
// ==================================================================

type Model = "lin" | "seq" | "causal" | "eventual";
const MODELS: { id: Model; name: string; one: string }[] = [
  { id: "lin", name: "Linearizable", one: "Each operation seems to happen at one instant between its start and end. All agree on that real-time order." },
  { id: "seq", name: "Sequential", one: "There is one order of all operations that keeps each client's own order. Real time between clients may be ignored." },
  { id: "causal", name: "Causal", one: "Everyone sees a cause before its effect. Writes that did not know of each other may appear in different orders." },
  { id: "eventual", name: "Eventual", one: "No promise about what reads return meanwhile. Replicas agree once writes stop." },
];
type HOp = { p: number; kind: "w" | "r"; key: "x" | "y"; v: number; s: number; e: number };
type Hist = { name: string; ops: HOp[]; procs: number; strongest: Model; why: Record<Model, string> };

const HISTS: Hist[] = [
  {
    name: "Stale after fresh",
    procs: 3,
    ops: [
      { p: 0, kind: "w", key: "x", v: 1, s: 0.5, e: 3 },
      { p: 1, kind: "r", key: "x", v: 1, s: 3.5, e: 5 },
      { p: 2, kind: "r", key: "x", v: 0, s: 6, e: 7.5 },
    ],
    strongest: "seq",
    why: {
      lin: "✗ P3's read starts after P2's read has already returned 1, so in real time it must also see 1. Returning 0 goes back in time.",
      seq: "✓ The order r₃(x)=0, w₁(x)=1, r₂(x)=1 is allowed and keeps each client's own order. Sequential consistency ignores real time between clients.",
      causal: "✓ Sequential includes it.",
      eventual: "✓ Always allowed.",
    },
  },
  {
    name: "Time runs backwards",
    procs: 2,
    ops: [
      { p: 0, kind: "w", key: "x", v: 1, s: 0.5, e: 2 },
      { p: 0, kind: "w", key: "x", v: 2, s: 2.5, e: 4 },
      { p: 1, kind: "r", key: "x", v: 2, s: 5, e: 6.5 },
      { p: 1, kind: "r", key: "x", v: 1, s: 7, e: 8.5 },
    ],
    strongest: "eventual",
    why: {
      lin: "✗ Not even sequential.",
      seq: "✗ P1 wrote 1 then 2, so any single order puts w(1) before w(2). P2 reading 2 and then 1 needs the opposite.",
      causal: "✗ w(x)=1 comes before w(x)=2 (same client), like cause and effect. P2 saw them backwards. This also breaks monotonic reads.",
      eventual: "✓ A client that switches between an up-to-date and a late replica sees exactly this.",
    },
  },
  {
    name: "Lost my own write",
    procs: 2,
    ops: [
      { p: 0, kind: "w", key: "x", v: 1, s: 0.5, e: 2.5 },
      { p: 0, kind: "r", key: "x", v: 0, s: 3.5, e: 5 },
      { p: 1, kind: "r", key: "x", v: 1, s: 6, e: 7.5 },
    ],
    strongest: "eventual",
    why: {
      lin: "✗ Not even sequential.",
      seq: "✗ In P1's own order the write comes before the read, and no one else writes x, so the read must return 1.",
      causal: "✗ Your own earlier write is a cause for you: causal consistency includes read-your-writes.",
      eventual: "✓ Write to the leader, read from a late follower (a copy): the classic replication-lag bug.",
    },
  },
  {
    name: "Overlapping calls",
    procs: 3,
    ops: [
      { p: 0, kind: "w", key: "x", v: 1, s: 1, e: 6 },
      { p: 1, kind: "r", key: "x", v: 0, s: 1.5, e: 3 },
      { p: 2, kind: "r", key: "x", v: 1, s: 4, e: 5.5 },
      { p: 1, kind: "r", key: "x", v: 1, s: 6.5, e: 8 },
    ],
    strongest: "lin",
    why: {
      lin: "✓ Say the write takes effect at time 3.5: after P2's first read (which may return 0) and before P3's read. Overlapping operations may go either way.",
      seq: "✓ Linearizable includes it.",
      causal: "✓ Linearizable includes it.",
      eventual: "✓ Always allowed.",
    },
  },
  {
    name: "Concurrent writes, two views",
    procs: 4,
    ops: [
      { p: 0, kind: "w", key: "x", v: 1, s: 0.5, e: 2 },
      { p: 1, kind: "w", key: "x", v: 2, s: 0.5, e: 2 },
      { p: 2, kind: "r", key: "x", v: 1, s: 3, e: 4.5 },
      { p: 2, kind: "r", key: "x", v: 2, s: 5.5, e: 7 },
      { p: 3, kind: "r", key: "x", v: 2, s: 3, e: 4.5 },
      { p: 3, kind: "r", key: "x", v: 1, s: 5.5, e: 7 },
    ],
    strongest: "causal",
    why: {
      lin: "✗ Not even sequential.",
      seq: "✗ P3 needs w(1) before w(2); P4 needs w(2) before w(1). No single order satisfies both.",
      causal: "✓ The two writes are concurrent (neither saw the other), so different clients may see them in different orders.",
      eventual: "✓ Allowed (replicas must still agree on one value in the end).",
    },
  },
  {
    name: "Effect before cause",
    procs: 3,
    ops: [
      { p: 0, kind: "w", key: "x", v: 1, s: 0.5, e: 2 },
      { p: 1, kind: "r", key: "x", v: 1, s: 2.5, e: 4 },
      { p: 1, kind: "w", key: "y", v: 1, s: 4.5, e: 6 },
      { p: 2, kind: "r", key: "y", v: 1, s: 6.5, e: 8 },
      { p: 2, kind: "r", key: "x", v: 0, s: 8.5, e: 10 },
    ],
    strongest: "eventual",
    why: {
      lin: "✗ Not even sequential.",
      seq: "✗ w(x)=1 → r₂(x)=1 → w(y)=1 → r₃(y)=1 → r₃(x) forces the last read to see 1.",
      causal: "✗ P2 wrote y after reading x=1, so y depends on x. P3 saw y=1 (the effect) and then x=0 (no cause). Think of a reply shown without the post it answers.",
      eventual: "✓ Allowed: different keys (x and y) are copied separately.",
    },
  },
];

export function ConsistencyGame() {
  const [h, setH] = useState(0);
  const [guess, setGuess] = useState<(Model | null)[]>(() => HISTS.map(() => null));
  const hist = HISTS[h];
  const g = guess[h];
  const score = guess.filter((x, i) => x === HISTS[i].strongest).length;
  const answered = guess.filter((x) => x !== null).length;
  const strongestIdx = MODELS.findIndex((m) => m.id === hist.strongest);

  const X0 = 70;
  const X1 = 700;
  const sx = (t: number) => X0 + ((X1 - X0) * t) / 10.5;
  const laneY = (p: number) => 34 + p * 46;
  const HH = laneY(hist.procs - 1) + 40;

  const lanes = useMemo(() => Array.from({ length: hist.procs }, (_, p) => p), [hist.procs]);

  return (
    <Figure
      title="Game: name the strongest consistency model"
      caption={
        <>
          Each bar is one read or write by a client (P1, P2…), from its start to its end. x and y start at 0. Pick the{" "}
          <strong>strongest</strong> model that allows this history, then read why. The ladder runs from strongest to weakest.
          What one model allows, every model below it allows too.
        </>
      }
      controls={
        <div className="flex flex-wrap items-end gap-3">
          <Segmented label="History" size="sm" value={h} onChange={setH} options={HISTS.map((x, i) => ({ value: i, label: `${i + 1}. ${x.name}` }))} />
          <div className="flex-1" />
          <Readout label="Score" value={`${score} / ${HISTS.length}`} sub={`${answered} answered`} />
          <Button variant="ghost" onClick={() => setGuess(HISTS.map(() => null))}>
            Reset game
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_14.5rem]">
        <div className="min-w-0">
          <div className="min-w-0">
            <svg viewBox={`0 0 720 ${HH}`} className="block h-auto w-full" role="img" aria-label={`History of reads and writes: ${hist.name}`}>
              {lanes.map((p) => (
                <g key={p}>
                  <line x1={X0} x2={X1} y1={laneY(p)} y2={laneY(p)} stroke="#e4e4e7" strokeWidth={1.5} />
                  <text x={X0 - 12} y={laneY(p) + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={C.text}>
                    P{p + 1}
                  </text>
                </g>
              ))}
              {hist.ops.map((o, i) => {
                const color = o.kind === "w" ? C.orange : C.blue;
                return (
                  <g key={`${h}-${i}`} className="pi-pop">
                    <rect x={sx(o.s)} y={laneY(o.p) - 13} width={sx(o.e) - sx(o.s)} height={26} rx={6} fill={color} opacity={0.15} stroke={color} strokeWidth={1.5} />
                    <text x={(sx(o.s) + sx(o.e)) / 2} y={laneY(o.p) + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={o.kind === "w" ? "#c2410c" : "#1d4ed8"}>
                      {o.kind === "w" ? `w(${o.key})=${o.v}` : `r(${o.key})=${o.v}`}
                    </text>
                  </g>
                );
              })}
              <line x1={X0} x2={X1} y1={HH - 12} y2={HH - 12} stroke={C.axis} />
              <text x={X1} y={HH - 1} textAnchor="end" fontSize={10.5} fill={C.muted}>
                real time →
              </text>
            </svg>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MODELS.map((m) => {
              const picked = g === m.id;
              const right = g !== null && m.id === hist.strongest;
              const style = g === null ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50" : right ? "border-emerald-300 bg-emerald-50" : picked ? "border-rose-300 bg-rose-50" : "border-zinc-200 bg-white opacity-60";
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={g !== null}
                  onClick={() => setGuess(guess.map((x, i) => (i === h ? m.id : x)))}
                  className={`rounded-xl border px-3 py-2 text-left text-[13px] font-semibold transition-colors ${style}`}
                >
                  {m.name}
                  {g !== null && right && " ✓"}
                  {picked && !right && " ✗"}
                </button>
              );
            })}
          </div>
          {g !== null && (
            <div className="pi-pop mt-3 space-y-1.5 rounded-xl bg-zinc-50 px-4 py-3 text-[13.5px] leading-relaxed text-zinc-700 ring-1 ring-zinc-200">
              {MODELS.map((m) => (
                <div key={m.id}>
                  <span className="font-semibold text-zinc-900">{m.name}:</span> {hist.why[m.id]}
                </div>
              ))}
              <button type="button" className="text-sm font-medium text-indigo-700 hover:underline" onClick={() => setGuess(guess.map((x, i) => (i === h ? null : x)))}>
                Try again
              </button>
            </div>
          )}
        </div>
        <ol className="space-y-1.5">
          {MODELS.map((m, i) => {
            const ok = g !== null && i >= strongestIdx;
            const bad = g !== null && i < strongestIdx;
            return (
              <li
                key={m.id}
                className={`rounded-xl border px-3 py-2 transition-colors ${ok ? "border-emerald-200 bg-emerald-50/70" : bad ? "border-rose-200 bg-rose-50/60" : "border-zinc-200 bg-white"}`}
              >
                <div className="flex items-center justify-between text-[12.5px] font-semibold text-zinc-900">
                  <span>
                    {i + 1}. {m.name}
                  </span>
                  {g !== null && <span className={ok ? "text-emerald-600" : "text-rose-600"}>{ok ? "allowed" : "violated"}</span>}
                </div>
                <div className="mt-0.5 text-[11.5px] leading-snug text-zinc-600">{m.one}</div>
              </li>
            );
          })}
          <li className="px-1 text-[11px] text-zinc-500">stronger ↑ · weaker ↓ (session guarantees like read-your-writes and monotonic reads sit between causal and eventual)</li>
        </ol>
      </div>
    </Figure>
  );
}
