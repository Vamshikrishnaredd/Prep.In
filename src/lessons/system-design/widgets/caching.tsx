"use client";

import { useMemo, useRef, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { DragPoint } from "@/components/viz/drag";
import { Bars, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { exponential, mulberry32, type Rng } from "@/lib/rng";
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
  fmtNum,
  leftOf,
  rightOf,
  useLiveSim,
  type Box,
  type Packet,
  type Pt,
} from "./_shared-a";

/** Cumulative distribution for a Zipf(s) popularity over n keys (rank 1 = most popular). */
function zipfCdf(n: number, s: number): number[] {
  const w = Array.from({ length: n }, (_, i) => 1 / (i + 1) ** s);
  const tot = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  return w.map((x) => (acc += x / tot));
}
function sampleCdf(cdf: readonly number[], u: number): number {
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cdf[mid] < u) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// ==================================================================
// 1. Cache-aside read path.
// ==================================================================

const NKEYS = 30;
const T_HIT = 1; // ms shown for a cache hit
const T_DB = 10; // ms extra for a database read
const KCL: Box = { x: 58, y: 175, w: 92, h: 48 };
const KAPP: Box = { x: 220, y: 175, w: 108, h: 52 };
const KCACHE: Box = { x: 530, y: 78, w: 340, h: 124 };
const KDB: Box = { x: 530, y: 272, w: 340, h: 76 };
const CACHE_IN: Pt = [KCACHE.x - KCACHE.w / 2, KCACHE.y + 30];
const DB_IN: Pt = [KDB.x - KDB.w / 2, KDB.y];

type CEntry = { key: number; setAt: number; hitAt: number };
type CPM = { kind: "lookup" | "hitResp" | "toDb" | "fromDb" | "set" | "missResp" | "req"; key: number };
type CState = {
  t: number;
  nextId: number;
  nextArrival: number;
  packets: Packet<CPM>[];
  cache: CEntry[];
  evicted: { key: number; t: number }[];
  outcomes: boolean[];
  dbT: number[];
};

function initC(): CState {
  return { t: 0, nextId: 1, nextArrival: 0.3, packets: [], cache: [], evicted: [], outcomes: [], dbT: [] };
}

function stepC(st: CState, dt: number, rng: Rng, cdf: number[], cap: number, ttl: number): CState {
  const t = st.t + dt;
  let nextId = st.nextId;
  let cache = st.cache.filter((e) => ttl <= 0 || t - e.setAt < ttl);
  const evicted = st.evicted.filter((e) => t - e.t < 0.8);
  const outcomes = st.outcomes.slice(-150);
  const dbT = st.dbT.filter((x) => t - x < 4);
  const fresh: Packet<CPM>[] = [];
  const add = (route: Pt[], dur: number, color: string, kind: CPM["kind"], key: number, r = 4.6) =>
    fresh.push({ id: nextId++, route, t: 0, dur, color, r, text: `k${key + 1}`, meta: { kind, key } });

  const { moving, arrived } = advancePackets(st.packets, dt);
  for (const p of arrived) {
    const { kind, key } = p.meta;
    if (kind === "req") add([rightOf(KAPP), CACHE_IN], 0.45, OUT.req, "lookup", key);
    else if (kind === "lookup") {
      const i = cache.findIndex((e) => e.key === key);
      if (i >= 0) {
        const e = { ...cache[i], hitAt: t };
        cache = [e, ...cache.slice(0, i), ...cache.slice(i + 1)];
        outcomes.push(true);
        add([CACHE_IN, rightOf(KAPP), leftOf(KAPP), rightOf(KCL)], 0.7, OUT.hit, "hitResp", key);
      } else {
        outcomes.push(false);
        add([CACHE_IN, rightOf(KAPP), DB_IN], 0.7, OUT.miss, "toDb", key);
      }
    } else if (kind === "toDb") {
      dbT.push(t);
      add([DB_IN, [DB_IN[0] + 40, DB_IN[1] + 14], [DB_IN[0] + 6, DB_IN[1] + 4], rightOf(KAPP)], 1.0, OUT.miss, "fromDb", key);
    } else if (kind === "fromDb") {
      add([rightOf(KAPP), CACHE_IN], 0.4, C.aqua, "set", key, 3.4);
      add([leftOf(KAPP), rightOf(KCL)], 0.35, OUT.miss, "missResp", key);
    } else if (kind === "set") {
      if (!cache.some((e) => e.key === key)) {
        cache = [{ key, setAt: t, hitAt: t }, ...cache];
        while (cache.length > cap) {
          const gone = cache[cache.length - 1];
          evicted.push({ key: gone.key, t });
          cache = cache.slice(0, -1);
        }
      }
    }
  }
  while (cache.length > cap) {
    evicted.push({ key: cache[cache.length - 1].key, t });
    cache = cache.slice(0, -1);
  }
  let nextArrival = st.nextArrival - dt;
  let guard = 0;
  while (nextArrival <= 0 && guard++ < 4) {
    nextArrival += exponential(rng, 2.6);
    const key = sampleCdf(cdf, rng());
    add([rightOf(KCL), leftOf(KAPP)], 0.4, OUT.req, "req", key);
  }
  return { ...st, t, nextId, nextArrival, packets: [...moving, ...fresh], cache, evicted, outcomes, dbT };
}

export function CacheAsideFlow() {
  const root = useRef<HTMLDivElement>(null);
  const { running, playing, setPlaying } = useLiveSim(root);
  const [cap, setCap] = useState(6);
  const [skew, setSkew] = useState(1);
  const [ttl, setTtl] = useState(0);
  const [st, setSt] = useState<CState>(initC);
  const [rng] = useState<Rng>(() => mulberry32(8));
  const cdf = useMemo(() => zipfCdf(NKEYS, skew), [skew]);

  useAnimationFrame(running, (dt) => setSt(stepC(st, dt, rng, cdf, cap, ttl)));

  const n = st.outcomes.length;
  const h = n ? st.outcomes.filter(Boolean).length / n : 0;
  const avg = T_HIT + (1 - h) * T_DB;
  const ideal = cdf[Math.min(cap, NKEYS) - 1] ?? 0;
  const dbRate = st.dbT.length / Math.min(4, Math.max(st.t, 0.5));

  const slotW = 50;
  const slotH = 24;
  const perRow = 6;
  const x0 = KCACHE.x - KCACHE.w / 2 + 14;
  const y0 = KCACHE.y - KCACHE.h / 2 + 40;

  return (
    <Figure
      title="Cache-aside: a hit is fast, a miss reads the database and saves a copy"
      caption={
        <>
          Keys k1…k30 are asked for, k1 most often (Zipf). The cache lists the key used last first, and throws out from the
          end (red). Green dots are hits. Orange dots are misses: they go to the database, then a copy goes into the cache (aqua).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Cache size" value={cap} min={1} max={12} step={1} onChange={setCap} format={(v) => `${v} of ${NKEYS} keys`} />
            <Slider label="How uneven (Zipf s)" value={skew} min={0} max={1.6} step={0.1} onChange={setSkew} format={(v) => (v === 0 ? "all equal" : fmt(v, 1))} />
            <Slider label="TTL (use-by time)" value={ttl} min={0} max={12} step={1} onChange={setTtl} format={(v) => (v === 0 ? "none" : `${v} s`)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Hit rate" value={pct(h, 0)} color={OUT.hit} sub={`last ${n} requests`} />
            <Readout label="Average wait" value={`${fmt(avg, 1)} ms`} sub={`${T_HIT} + (1 − h) × ${T_DB}`} />
            <Readout label="Best fixed set" value={pct(ideal, 0)} sub={`top ${cap} keys cached`} />
            <Readout label="Database reads" value={`${fmt(dbRate, 1)}/s`} sub="(slow motion)" />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <PlayPause playing={playing} onChange={setPlaying} />
            <Button onClick={() => setSt({ ...st, cache: [], outcomes: [] })}>Empty the cache</Button>
          </div>
        </div>
      }
    >
      <Narration>
        {n < 10
          ? "Watch the first requests. The cache starts empty, so they miss. Popular keys get in first and the hit rate climbs (warm-up)."
          : skew === 0
            ? `All keys are equally popular, so a cache of ${cap} of ${NKEYS} keys hits only about ${pct(cap / NKEYS, 0)} of the time. Caching pays off when a few keys are far more popular.`
            : ttl > 0 && ttl < 4
              ? "A short TTL throws out even popular keys, so they keep missing. A TTL limits how old a copy gets, but costs hits."
              : `Hit rate is about ${pct(h, 0)}. The average wait is ${fmt(avg, 1)} ms instead of ${T_HIT + T_DB} ms, and the database sees only the misses.`}
      </Narration>
      <div ref={root} className="mt-3">
        <ArchCanvas width={720} height={330} ariaLabel="Client, app, cache and database, with moving dots for hits and misses">
          <Wire pts={[rightOf(KCL), leftOf(KAPP)]} arrow />
          <Wire pts={[rightOf(KAPP), CACHE_IN]} arrow />
          <Wire pts={[rightOf(KAPP), DB_IN]} arrow />
          <ArchNode {...KCL} kind="client" label="Client" />
          <ArchNode {...KAPP} kind="server" label="App" sub="cache-aside" />
          <rect x={KCACHE.x - KCACHE.w / 2} y={KCACHE.y - KCACHE.h / 2} width={KCACHE.w} height={KCACHE.h} rx={12} fill="#fff" stroke={C.orange} strokeWidth={1.6} />
          <text x={KCACHE.x - KCACHE.w / 2 + 14} y={KCACHE.y - KCACHE.h / 2 + 22} fontSize={12} fontWeight={600} fill={C.ink}>
            Cache (LRU) · {st.cache.length}/{cap}
          </text>
          <text x={KCACHE.x + KCACHE.w / 2 - 14} y={KCACHE.y - KCACHE.h / 2 + 22} textAnchor="end" fontSize={10} fill={C.muted}>
            used last → unused longest
          </text>
          {Array.from({ length: cap }, (_, i) => (
            <rect key={`slot${i}`} x={x0 + (i % perRow) * (slotW + 3)} y={y0 + Math.floor(i / perRow) * (slotH + 6)} width={slotW} height={slotH} rx={6} fill="#fafafa" stroke="#e4e4e7" strokeDasharray="3 3" />
          ))}
          {st.cache.map((e, i) => {
            const age = st.t - e.hitAt;
            const x = x0 + (i % perRow) * (slotW + 3);
            const y = y0 + Math.floor(i / perRow) * (slotH + 6);
            const ttlLeft = ttl > 0 ? 1 - (st.t - e.setAt) / ttl : 1;
            return (
              <g key={e.key} style={{ transform: `translate(${x}px, ${y}px)`, transition: "transform 300ms ease" }}>
                <rect width={slotW} height={slotH} rx={6} fill={age < 0.5 ? "#dcfce7" : "#fff7ed"} stroke={C.orange} strokeWidth={1.2} />
                <text x={slotW / 2} y={16} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>
                  k{e.key + 1}
                </text>
                {ttl > 0 && <rect x={4} y={slotH - 4} width={(slotW - 8) * Math.max(0, ttlLeft)} height={2} rx={1} fill={C.orange} />}
              </g>
            );
          })}
          {st.evicted.map((e) => (
            <text key={`ev${e.key}-${e.t}`} x={KCACHE.x + KCACHE.w / 2 - 16} y={KCACHE.y + KCACHE.h / 2 - 10 - (st.t - e.t) * 20} textAnchor="end" fontSize={11} fontWeight={700} fill={C.red} opacity={1 - (st.t - e.t) / 0.8}>
              evict k{e.key + 1}
            </text>
          ))}
          <ArchNode {...KDB} kind="db" label="Database" sub={`all ${NKEYS} keys · each read ≈ ${T_DB} ms`} />
          <PacketLayer packets={st.packets} />
          <CanvasText x={KAPP.x} y={KAPP.y + 48} size={10}>
            1. GET cache → 2. on miss, read DB → 3. SET cache
          </CanvasText>
        </ArchCanvas>
      </div>
    </Figure>
  );
}

// ==================================================================
// 2. Eviction policies, step by step.
// ==================================================================

type Policy = "lru" | "lfu" | "fifo" | "opt";
const POLICY_LABEL: Record<Policy, string> = { lru: "LRU", lfu: "LFU", fifo: "FIFO", opt: "OPT (Belady)" };
type Frame = { key: string; hit: boolean; evicted: string | null; order: string[]; freq: Record<string, number> };

const SEQS: Record<string, { label: string; seq: string }> = {
  mixed: { label: "Everyday mix", seq: "ABCADBEAFBACGAB" },
  loop: { label: "Loop bigger than cache", seq: "ABCDEABCDEABCDE" },
  scan: { label: "Hot keys + one-off scan", seq: "AABBABCDEFGABAB" },
  recency: { label: "Shifting hot set", seq: "AAABBBAACCCDDDCCDD" },
};

function simulate(seq: string, cap: number, policy: Policy): Frame[] {
  const order: string[] = []; // display order: index 0 = next to be kept longest / MRU
  const freq: Record<string, number> = {};
  const lastUse: Record<string, number> = {};
  const inserted: Record<string, number> = {};
  const frames: Frame[] = [];
  const keys = seq.split("");
  keys.forEach((k, i) => {
    const hit = order.includes(k);
    let evicted: string | null = null;
    freq[k] = (freq[k] ?? 0) + 1;
    if (!hit) {
      if (order.length >= cap) {
        let victim = order[0];
        if (policy === "lru") victim = order.reduce((a, b) => (lastUse[b] < lastUse[a] ? b : a));
        else if (policy === "fifo") victim = order.reduce((a, b) => (inserted[b] < inserted[a] ? b : a));
        else if (policy === "lfu") victim = order.reduce((a, b) => (freq[b] < freq[a] || (freq[b] === freq[a] && lastUse[b] < lastUse[a]) ? b : a));
        else {
          const nextUse = (x: string) => {
            const j = keys.indexOf(x, i + 1);
            return j < 0 ? Infinity : j;
          };
          victim = order.reduce((a, b) => (nextUse(b) > nextUse(a) ? b : a));
        }
        evicted = victim;
        order.splice(order.indexOf(victim), 1);
        if (policy === "lfu") freq[victim] = 0; // LFU only counts uses while an item is cached
      }
      order.push(k);
      inserted[k] = i;
    }
    lastUse[k] = i;
    // Display order: the item that would be evicted next sits at the right end.
    const sorted = order.slice().sort((a, b) => {
      if (policy === "lru") return lastUse[b] - lastUse[a];
      if (policy === "fifo") return inserted[b] - inserted[a];
      if (policy === "lfu") return freq[b] - freq[a] || lastUse[b] - lastUse[a];
      const nu = (x: string) => {
        const j = keys.indexOf(x, i + 1);
        return j < 0 ? Infinity : j;
      };
      return nu(a) - nu(b);
    });
    frames.push({ key: k, hit, evicted, order: sorted, freq: { ...freq } });
  });
  return frames;
}

const ORDER_HINT: Record<Policy, string> = {
  lru: "used last → unused longest (thrown out next)",
  lfu: "used most → used least (tie: unused longest)",
  fifo: "newest → oldest (thrown out next)",
  opt: "needed soonest → needed last or never (thrown out next)",
};

export function EvictionStepper() {
  const [seqKey, setSeqKey] = useState("mixed");
  const [cap, setCap] = useState(3);
  const [policy, setPolicy] = useState<Policy>("lru");
  const seq = SEQS[seqKey].seq;
  const frames = useMemo(() => simulate(seq, cap, policy), [seq, cap, policy]);
  const st = useStepper(frames.length + 1, { interval: 1000 });
  const all = useMemo(
    () => (["lru", "lfu", "fifo", "opt"] as Policy[]).map((p) => ({ p, hits: simulate(seq, cap, p).filter((f) => f.hit).length })),
    [seq, cap],
  );
  const f = st.i > 0 ? frames[st.i - 1] : null;
  const shown = f?.order ?? [];
  const hitsSoFar = frames.slice(0, st.i).filter((x) => x.hit).length;

  let story = `Cache holds ${cap} items. Press Play or Next to ask for them one at a time.`;
  if (f)
    story = f.hit
      ? `Ask for ${f.key}: hit. ${policy === "lru" ? `${f.key} moves to the front (used last).` : policy === "lfu" ? `${f.key}'s count goes up to ${f.freq[f.key]}.` : policy === "fifo" ? "FIFO does not move anything on a hit." : ""}`
      : f.evicted
        ? `Ask for ${f.key}: miss. The cache is full, so ${POLICY_LABEL[policy]} throws out ${f.evicted}${policy === "lru" ? " (unused longest)" : policy === "lfu" ? " (used fewest times while cached)" : policy === "fifo" ? " (came in first)" : " (needed again last, or never)"}.`
        : `Ask for ${f.key}: miss. There is room, so ${f.key} is added.`;

  return (
    <Figure
      title="Eviction policies, one request at a time"
      caption="Pick a request pattern and a policy, then step through. The right end of a full cache goes next. The scoreboard runs every policy on the same requests. OPT (Belady's method) looks into the future, so no real policy can beat it."
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <Segmented label="Policy" value={policy} onChange={setPolicy} options={(Object.keys(POLICY_LABEL) as Policy[]).map((p) => ({ value: p, label: POLICY_LABEL[p] }))} />
            <Segmented label="Cache size" value={cap} onChange={setCap} options={[2, 3, 4, 5].map((c) => ({ value: c, label: String(c) }))} />
          </div>
          <Segmented label="Request pattern" value={seqKey} onChange={setSeqKey} options={Object.entries(SEQS).map(([k, v]) => ({ value: k, label: v.label }))} size="sm" />
          <StepControls stepper={st} label={st.i === 0 ? "Ready" : `Request ${st.i} of ${frames.length}`} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 flex flex-wrap gap-1">
        {seq.split("").map((k, i) => {
          const done = i < st.i;
          const cur = i === st.i - 1;
          const fr = frames[i];
          return (
            <span
              key={i}
              className={`flex size-8 items-center justify-center rounded-lg font-mono text-sm font-bold ring-1 transition-colors ${cur ? "scale-110 ring-2 ring-indigo-500" : ""} ${
                done ? (fr.hit ? "bg-emerald-100 text-emerald-800 ring-emerald-300" : "bg-orange-100 text-orange-800 ring-orange-300") : "bg-white text-zinc-500 ring-zinc-200"
              }`}
            >
              {k}
            </span>
          );
        })}
      </div>
      <div className="mt-5">
        <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">Cache: {ORDER_HINT[policy]}</div>
        <div className="relative h-16 rounded-xl bg-zinc-50 ring-1 ring-zinc-200" style={{ width: `${cap * 64 + 16}px`, maxWidth: "100%" }}>
          {Array.from({ length: cap }, (_, i) => (
            <span key={i} className="absolute top-2 h-12 w-14 rounded-lg border border-dashed border-zinc-300" style={{ left: 8 + i * 64 }} />
          ))}
          {shown.map((k, i) => (
            <span
              key={k}
              className={`pi-pop absolute top-2 flex h-12 w-14 flex-col items-center justify-center rounded-lg font-mono text-lg font-bold shadow-sm transition-[left] duration-500 ${
                f && k === f.key ? (f.hit ? "bg-emerald-500 text-white" : "bg-orange-500 text-white") : "bg-white text-zinc-800 ring-1 ring-zinc-300"
              } ${i === shown.length - 1 && shown.length === cap ? "outline-2 outline-offset-2 outline-red-300 outline-dashed" : ""}`}
              style={{ left: 8 + i * 64 }}
            >
              {k}
              {policy === "lfu" && <span className="text-[10px] font-semibold opacity-80">×{f?.freq[k]}</span>}
            </span>
          ))}
        </div>
        {f?.evicted && (
          <div key={st.i} className="pi-pop mt-2 inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-1 text-sm text-red-700 ring-1 ring-red-200">
            thrown out: <span className="font-mono font-bold">{f.evicted}</span>
          </div>
        )}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {all.map(({ p, hits }) => (
          <div key={p} className={`rounded-xl border px-3 py-2 ${p === policy ? "border-indigo-300 bg-indigo-50/60" : "border-zinc-200 bg-white"}`}>
            <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{POLICY_LABEL[p]}</div>
            <div className="font-mono text-[15px] font-semibold text-zinc-900">
              {hits}/{seq.length} hits
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-200">
              <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${(hits / seq.length) * 100}%`, background: p === "opt" ? C.violet : C.green }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 text-xs text-zinc-500">
        So far with {POLICY_LABEL[policy]}: {hitsSoFar} hits in {st.i} requests.
      </div>
    </Figure>
  );
}

// ==================================================================
// 3. Hit rate vs cache size under a Zipf workload.
// ==================================================================

const ZN = 1000;
const SIZES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

function lruHitRate(cdf: number[], cap: number, n: number, seed: number) {
  const rng = mulberry32(seed);
  const m = new Map<number, true>();
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const k = sampleCdf(cdf, rng());
    if (m.has(k)) {
      hits += i >= n / 5 ? 1 : 0;
      m.delete(k);
    } else if (m.size >= cap) m.delete(m.keys().next().value as number);
    m.set(k, true);
  }
  return hits / (n - n / 5);
}

export function HitRateCurve() {
  const [s, setS] = useState(1);
  const [logSize, setLogSize] = useState(1); // log10 of percent of keys cached
  const cdf = useMemo(() => zipfCdf(ZN, s), [s]);
  const lru = useMemo(() => SIZES.map((k) => [Math.log10((k / ZN) * 100), lruHitRate(cdf, k, 25000, 77)] as [number, number]), [cdf]);
  const ideal = (lx: number) => {
    const k = Math.max(1, Math.min(ZN, Math.round((10 ** lx / 100) * ZN)));
    return cdf[k - 1];
  };
  const k = Math.max(1, Math.min(ZN, Math.round((10 ** logSize / 100) * ZN)));
  const h = cdf[k - 1];
  const for80 = cdf.findIndex((c) => c >= 0.8) + 1;
  const lat = 1 + (1 - h) * 20;

  return (
    <Figure
      title="Hit rate vs cache size (1,000 keys, a few very popular)"
      caption={
        <>
          The solid line is the best fixed choice: always hold the k most popular keys. Dots are an LRU cache tried on 25,000
          random requests. Drag the handle along the size axis, where each step is 10 times bigger. A higher skew means a more uneven popularity.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="How uneven (Zipf s)" value={s} min={0.4} max={1.4} step={0.05} onChange={setS} format={(v) => fmt(v, 2)} hint="web caches often see s of about 0.6–1.0" />
            <Slider label="Cache size" value={logSize} min={-1} max={2} step={0.02} onChange={setLogSize} format={() => `${k} keys (${fmt((k / ZN) * 100, 1, true)}%)`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Hit rate, fixed set" value={pct(h, 1)} color={C.blue} />
            <Readout label="Average wait" value={`${fmt(lat, 1)} ms`} sub="1 ms hit, +20 ms miss" />
            <Readout label="Database load" value={pct(1 - h, 0)} sub="of requests reach it" />
            <Readout label="Keys for 80% hits" value={`${for80} (${fmt((for80 / ZN) * 100, 1, true)}%)`} />
          </Readouts>
        </div>
      }
    >
      <Plot
        x={[-1, 2]}
        y={[0, 1]}
        height={320}
        xLabel="cache size, % of keys (steps of ×10)"
        yLabel="hit rate"
        xTicks={[-1, 0, 1, 2]}
        formatX={(v) => `${10 ** v}%`}
        formatY={(v) => `${Math.round(v * 100)}%`}
        ariaLabel="Hit rate against cache size when a few keys are very popular"
      >
        {(sc) => (
          <>
            <HLine s={sc} y={0.8} color={C.faint} />
            <FnPath s={sc} f={ideal} color={C.blue} width={2.75} samples={400} />
            <Polyline s={sc} points={lru} color={C.orange} width={1.5} dash="4 4" />
            {lru.map(([x, y], i) => (
              <Dot key={i} s={sc} x={x} y={y} r={4.5} color={C.orange} />
            ))}
            <VLine s={sc} x={logSize} color={C.indigo} />
            <DragPoint s={sc} x={logSize} y={h} color={C.indigo} label="Cache size" lock="y" xRange={[-1, 2]} onChange={(x) => setLogSize(x)} />
            <Label s={sc} x={logSize} y={h} dx={12} dy={18} color={C.indigo} weight={700}>
              {pct(h, 0)}
            </Label>
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "Best fixed set: top k keys", color: C.blue },
          { label: "LRU, simulated", color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}

// ==================================================================
// 4. Write strategies.
// ==================================================================

type WStrat = "through" | "back" | "around";
type LogRow = { op: string; ms: number; note: string; bad?: boolean };
type WState = { db: number; cache: number | null; dirty: boolean; unsaved: number; next: number; log: LogRow[]; lost: number; anim: { route: Pt[]; t: number; color: string } | null };

const WAPP: Box = { x: 90, y: 110, w: 100, h: 48 };
const WCACHE: Box = { x: 330, y: 50, w: 150, h: 56 };
const WDB: Box = { x: 330, y: 175, w: 150, h: 56 };

const STRAT_TEXT: Record<WStrat, string> = {
  through: "Write-through: each write changes the cache and the database, then says done. A read right after is a fresh hit. Each write waits for both.",
  back: "Write-back: a write changes only the cache and says done at once. The database gets it later. Writes are fastest, but a cache crash loses what was not copied yet.",
  around: "Write-around: a write goes to the database and the cached copy is deleted. The next read misses and fetches the new value. Good when new data is rarely read soon.",
};

const W0: WState = { db: 1, cache: 1, dirty: false, unsaved: 0, next: 2, log: [], lost: 0, anim: null };

export function WriteStrategies() {
  const [strat, setStrat] = useState<WStrat>("through");
  const [invalidate, setInvalidate] = useState(true);
  const [w, setW] = useState<WState>(W0);

  useAnimationFrame(w.anim !== null && w.anim.t < 1, (dt) => w.anim && setW({ ...w, anim: { ...w.anim, t: Math.min(1, w.anim.t + dt / 1.1) } }));

  const push = (s: WState, row: LogRow, route: Pt[], color: string): WState => ({ ...s, log: [row, ...s.log].slice(0, 6), anim: { route, t: 0, color } });
  const toC: Pt[] = [rightOf(WAPP), leftOf(WCACHE)];
  const toD: Pt[] = [rightOf(WAPP), leftOf(WDB)];

  const write = () => {
    const v = w.next;
    if (strat === "through") setW(push({ ...w, cache: v, db: v, next: v + 1 }, { op: `write x=${v}`, ms: 11, note: "cache + database, then done" }, [...toC, [WCACHE.x, WCACHE.y + 28], [WDB.x, WDB.y - 28], leftOf(WDB), rightOf(WAPP)], C.blue));
    else if (strat === "back") setW(push({ ...w, cache: v, dirty: true, unsaved: w.unsaved + 1, next: v + 1 }, { op: `write x=${v}`, ms: 1, note: "cache only, database is behind" }, [...toC, rightOf(WAPP)], C.blue));
    else {
      const stale = !invalidate && w.cache !== null;
      setW(
        push(
          { ...w, db: v, cache: invalidate ? null : w.cache, next: v + 1 },
          { op: `write x=${v}`, ms: 10, note: invalidate ? "database, then delete cached x" : "database only; cache keeps the old x", bad: stale },
          [...toD, rightOf(WAPP)],
          C.blue,
        ),
      );
    }
  };
  const read = () => {
    if (w.cache !== null) {
      const stale = strat !== "back" && w.cache !== w.db;
      setW(push(w, { op: `read x → ${w.cache}`, ms: 1, note: stale ? `STALE: database has ${w.db}` : "cache hit", bad: stale }, [...toC, rightOf(WAPP)], stale ? OUT.fail : OUT.hit));
    } else setW(push({ ...w, cache: w.db }, { op: `read x → ${w.db}`, ms: 11, note: "miss: read database, save a copy" }, [...toC, rightOf(WAPP), leftOf(WDB), rightOf(WAPP), leftOf(WCACHE)], OUT.miss));
  };
  const crash = () => {
    const lostNow = w.unsaved; // confirmed writes that never reached the database
    setW({
      ...w,
      cache: null,
      dirty: false,
      unsaved: 0,
      lost: w.lost + lostNow,
      log: [{ op: "cache node crashes", ms: 0, note: lostNow ? `LOST ${lostNow} confirmed write${lostNow > 1 ? "s" : ""}: database still has x=${w.db}` : "nothing lost, the cache fills again", bad: lostNow > 0 }, ...w.log].slice(0, 6),
      anim: null,
    });
  };
  const flush = () => {
    if (!w.dirty || w.cache === null) return;
    setW(push({ ...w, db: w.cache, dirty: false, unsaved: 0 }, { op: "background copy", ms: 0, note: `database gets x=${w.cache}` }, [[WCACHE.x, WCACHE.y + 28], [WDB.x, WDB.y - 28]], C.aqua));
  };
  const change = (s: WStrat) => {
    setStrat(s);
    setW(W0);
  };
  const packet: Packet<null>[] = w.anim && w.anim.t < 1 ? [{ id: 1, route: w.anim.route, t: w.anim.t, dur: 1, color: w.anim.color, r: 6, meta: null }] : [];
  const avgWrite = w.log.filter((r) => r.op.startsWith("write"));

  return (
    <Figure
      title="Write-through vs write-back vs write-around"
      caption="Write a few values, read, then crash the cache. Watch the two copies of x, the time each step takes, and which plan can give old data or lose writes."
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Strategy"
              value={strat}
              onChange={change}
              options={[
                { value: "through", label: "Write-through" },
                { value: "back", label: "Write-back" },
                { value: "around", label: "Write-around" },
              ]}
            />
            {strat === "around" && <Toggle label="Invalidate cache on write" checked={invalidate} onChange={setInvalidate} />}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={write}>
              Write x = {w.next}
            </Button>
            <Button onClick={read}>Read x</Button>
            {strat === "back" && (
              <Button onClick={flush} disabled={!w.dirty}>
                Copy to database
              </Button>
            )}
            <Button onClick={crash}>Crash the cache</Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setW(W0)}>
              Reset
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="Time for a write" value={avgWrite.length ? `${avgWrite[0].ms} ms` : "–"} />
            <Readout label="Old-data warnings" value={w.log.filter((r) => r.bad).length} color={w.log.some((r) => r.bad) ? C.red : undefined} sub="in the log below" />
            <Readout label="Lost writes" value={w.lost} color={w.lost ? C.red : undefined} />
          </Readouts>
        </div>
      }
    >
      <Narration>{STRAT_TEXT[strat]}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_17rem]">
        <ArchCanvas width={430} height={230} ariaLabel="An app, with a cache and a database that each hold x">
          <Wire pts={toC} arrow />
          <Wire pts={toD} arrow />
          <Wire pts={[[WCACHE.x, WCACHE.y + 28], [WDB.x, WDB.y - 28]]} dash="3 4" />
          <ArchNode {...WAPP} kind="server" label="App" />
          <ArchNode {...WCACHE} kind="cache" label={w.cache === null ? "Cache: (empty)" : `Cache: x = ${w.cache}`} sub={w.dirty ? "not yet in database" : "1 ms"} status={w.dirty ? "slow" : "ok"} badge={w.dirty ? "dirty" : undefined} />
          <ArchNode {...WDB} kind="db" label={`Database: x = ${w.db}`} sub="10 ms" status={w.cache !== null && w.cache !== w.db && strat !== "back" ? "hot" : "ok"} />
          <PacketLayer packets={packet} ease />
        </ArchCanvas>
        <div className="rounded-xl border border-zinc-200 bg-white p-2">
          <div className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Operation log (newest first)</div>
          {w.log.length === 0 && <div className="px-1 py-2 text-[13px] text-zinc-400">No operations yet.</div>}
          {w.log.map((r, i) => (
            <div key={`${w.log.length - i}`} className={`pi-pop border-t border-zinc-100 px-1 py-1.5 text-[12.5px] ${r.bad ? "bg-red-50" : ""}`}>
              <div className="flex justify-between font-mono">
                <span className="font-semibold text-zinc-800">{r.op}</span>
                <span className="text-zinc-500">{r.ms ? `${r.ms} ms` : ""}</span>
              </div>
              <div className={r.bad ? "font-medium text-red-700" : "text-zinc-500"}>{r.note}</div>
            </div>
          ))}
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 5. Cache stampede.
// ==================================================================

const SK = 100; // hot keys
const S_RATE = 50; // requests/s per key
const S_TTL = 20; // seconds
const S_RECOMPUTE = 0.5; // seconds a DB recompute takes
const S_END = 70;
const S_DT = 0.05;
const S_BIN = 0.5;
const DB_CAP = 2000;

function stampede(jitter: boolean, coalesce: boolean, early: boolean, seed: number) {
  const rng = mulberry32(seed);
  const ttl = Array.from({ length: SK }, () => S_TTL * (jitter ? 0.8 + 0.4 * rng() : 1));
  const expires = ttl.slice();
  const refreshDone: (number | null)[] = new Array(SK).fill(null);
  const bins = new Array(Math.ceil(S_END / S_BIN)).fill(0);
  let dbTotal = 0;
  let missedReqs = 0;
  let reqs = 0;
  const perTick = S_RATE * S_DT;
  for (let t = 0; t < S_END; t += S_DT) {
    const b = Math.floor(t / S_BIN);
    for (let k = 0; k < SK; k++) {
      reqs += perTick;
      // A recompute that finished refreshes the entry.
      if (refreshDone[k] !== null && t >= (refreshDone[k] as number)) {
        expires[k] = (refreshDone[k] as number) + ttl[k];
        refreshDone[k] = null;
      }
      const valid = t < expires[k];
      if (valid) {
        // XFetch-style early refresh: one request recomputes shortly before expiry.
        if (early && refreshDone[k] === null) {
          const p = 1 - Math.exp(-perTick * Math.exp(-(expires[k] - t) / S_RECOMPUTE));
          if (rng() < p) {
            refreshDone[k] = t + S_RECOMPUTE;
            bins[b] += 1;
            dbTotal += 1;
          }
        }
        continue;
      }
      missedReqs += perTick;
      if (coalesce) {
        if (refreshDone[k] === null) {
          refreshDone[k] = t + S_RECOMPUTE;
          bins[b] += 1;
          dbTotal += 1;
        }
      } else {
        bins[b] += perTick;
        dbTotal += perTick;
        if (refreshDone[k] === null) refreshDone[k] = t + S_RECOMPUTE;
      }
    }
  }
  const rate = bins.map((x) => x / S_BIN);
  return { rate, peak: Math.max(...rate), dbTotal, missFrac: missedReqs / reqs };
}

export function StampedeSim() {
  const [jitter, setJitter] = useState(false);
  const [coalesce, setCoalesce] = useState(false);
  const [early, setEarly] = useState(false);
  const res = useMemo(() => stampede(jitter, coalesce, early, 99), [jitter, coalesce, early]);
  const yMax = Math.max(DB_CAP * 1.4, res.peak * 1.1);
  const bars = res.rate.map((r, i) => ({ x0: i * S_BIN, x1: (i + 1) * S_BIN, y: r, color: r > DB_CAP ? C.red : C.blue }));
  const fixed = coalesce || early;

  return (
    <Figure
      title="Cache stampede: 100 popular keys, all cached at the same moment"
      caption={
        <>
          After a new release, 100 popular keys (50 requests a second each) are cached with the same 20 s TTL. Rebuilding one takes a 500 ms database query.
          Turn on the fixes one at a time. Red bars are above the 2,000 queries a second the database can do.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Toggle label="Random TTLs (±20%)" checked={jitter} onChange={setJitter} />
            <Toggle label="One rebuild per key" checked={coalesce} onChange={setCoalesce} />
            <Toggle label="Refresh early, by chance" checked={early} onChange={setEarly} />
          </div>
          <Readouts cols={3}>
            <Readout label="Peak database load" value={`${fmtNum(res.peak)} q/s`} color={res.peak > DB_CAP ? C.red : C.green} sub={`it can do ${fmtNum(DB_CAP)} q/s`} />
            <Readout label="Database queries (70 s)" value={fmtNum(res.dbTotal)} />
            <Readout label="Requests that missed" value={pct(res.missFrac, 1)} sub="not found fresh" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {!jitter && !fixed
          ? `About every 20 s all 100 keys expire together. While they are rebuilt (500 ms), every request misses and asks the database: a thundering herd of ${fmtNum(res.peak)} queries a second.`
          : jitter && !fixed
            ? "Random TTLs spread the expiry times over several seconds, so the herds no longer line up. Each key still has its own small herd, but the peaks are far lower."
            : coalesce && !early
              ? "One rebuild per key (a lock, or single-flight): the first miss rebuilds and the others wait for it. One query per expiry, but those requests still wait up to 500 ms."
              : "Early refresh: shortly before expiry, a request chosen by chance rebuilds the value in the background. The chance grows as expiry nears. The copy usually never expires, so nobody waits."}
      </Narration>
      <Plot x={[0, S_END]} y={[0, yMax]} height={300} xLabel="time (s)" yLabel="database queries a second" formatY={(v) => fmtNum(v)} ariaLabel="Database queries per second over time">
        {(s) => (
          <>
            <Bars s={s} data={bars} gap={0.5} />
            <HLine s={s} y={DB_CAP} color={C.red} dash="6 4" width={1.5} />
            <Label s={s} x={1} y={DB_CAP} dy={-6} color={C.red} size={11}>
              database limit
            </Label>
          </>
        )}
      </Plot>
    </Figure>
  );
}
