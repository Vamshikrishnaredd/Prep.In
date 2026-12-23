"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { ArchCanvas, Chip, EventLog, Meter, type ArchEdge, type ArchNode, type Packet, type Tone } from "./_shared-b";

// ------------------------------------------------------------------
// Shared helpers
// ------------------------------------------------------------------

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

function group(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

function human(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${(n / 1e12).toFixed(2)} T`;
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2)} B`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(2)} M`;
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)} K`;
  return n.toFixed(abs < 10 ? 1 : 0);
}

function bytesH(n: number): string {
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let v = n;
  let u = 0;
  while (v >= 1000 && u < units.length - 1) {
    v /= 1000;
    u += 1;
  }
  return `${v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0)} ${units[u]}`;
}

/** Plain base62 of a non-negative integer (Number safe up to 2^53). */
function toBase62(n: number): string {
  if (n <= 0) return ALPHABET[0];
  let x = Math.floor(n);
  let out = "";
  while (x > 0) {
    out = ALPHABET[x % 62] + out;
    x = Math.floor(x / 62);
  }
  return out;
}

/** A small deterministic 32-bit hash (FNV-1a plus an avalanche step) standing in for MD5/SHA. */
function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

function pad(s: string, k: number): string {
  return s.length >= k ? s : ALPHABET[0].repeat(k - s.length) + s;
}

// ------------------------------------------------------------------
// 1. Back-of-envelope estimator
// ------------------------------------------------------------------

const PEAK = 3;

export function Estimator() {
  const [perDayM, setPerDayM] = useState(100);
  const [ratio, setRatio] = useState(100);
  const [years, setYears] = useState(5);
  const [bytes, setBytes] = useState(500);

  const perDay = perDayM * 1e6;
  const writesPs = perDay / 86400;
  const readsPs = writesPs * ratio;
  const peakReads = readsPs * PEAK;
  const total = perDay * 365 * years;
  const storage = total * bytes;
  const readsDay = perDay * ratio;
  const hot = 0.2 * Math.min(readsDay, total);
  const cache = hot * bytes;
  let k = 1;
  while (Math.pow(62, k) < total) k += 1;
  const space = Math.pow(62, k);
  const lengths = [5, 6, 7, 8, 9];

  return (
    <Figure
      title="Back-of-envelope estimator"
      caption="Every number is recomputed from the four sliders. Round-number arithmetic is the point: 86,400 seconds in a day, 365 days in a year."
      controls={
        <ControlGrid cols={2}>
          <Slider label="New URLs per day (millions)" value={perDayM} onChange={setPerDayM} min={1} max={500} step={1} format={(v) => `${v} M`} />
          <Slider label="Read : write ratio" value={ratio} onChange={setRatio} min={1} max={1000} step={1} format={(v) => `${v} : 1`} />
          <Slider label="Retention (years)" value={years} onChange={setYears} min={1} max={20} step={1} format={(v) => `${v} y`} />
          <Slider label="Bytes per record" value={bytes} onChange={setBytes} min={100} max={2000} step={50} format={(v) => `${v} B`} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Writes / s" value={human(writesPs)} color={C.blue} sub="average" />
        <Readout label="Reads / s" value={human(readsPs)} color={C.green} sub="average" />
        <Readout label="Peak reads / s" value={human(peakReads)} color={C.orange} sub={`${PEAK}x average`} />
        <Readout label="Code length" value={`${k} chars`} color={C.violet} sub={`62^${k} = ${human(space)}`} />
        <Readout label="Total URLs" value={human(total)} color={C.blue} sub={`${years} y retention`} />
        <Readout label="Storage" value={bytesH(storage)} color={C.magenta} sub="all records" />
        <Readout label="Cache (hot 20%)" value={bytesH(cache)} color={C.aqua} sub="upper bound" />
        <Readout label="Reads / day" value={human(readsDay)} color={C.green} sub="new/day x ratio" />
      </Readouts>

      <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-3 font-mono text-[12.5px] leading-relaxed text-zinc-700">
        <div>writes/s = {group(perDay)} / 86,400 = <b>{writesPs.toFixed(1)}</b></div>
        <div>reads/s = writes/s x {ratio} = <b>{group(readsPs)}</b>, peak = x{PEAK} = <b>{group(peakReads)}</b></div>
        <div>total URLs = {group(perDay)} x 365 x {years} = <b>{group(total)}</b></div>
        <div>storage = total x {bytes} B = <b>{bytesH(storage)}</b></div>
        <div>cache = 0.2 x min(reads/day, total) x {bytes} B = <b>{bytesH(cache)}</b> (ceiling: reads repeat, so distinct URLs are far fewer)</div>
        <div>code length = smallest k with 62^k &gt;= {group(total)} → <b>k = {k}</b></div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {lengths.map((L) => {
          const cap = Math.pow(62, L);
          const ok = cap >= total;
          const chosen = L === k;
          return (
            <div
              key={L}
              className="rounded-lg px-2 py-1.5 text-center text-[11.5px]"
              style={{
                backgroundColor: chosen ? `${C.violet}22` : ok ? `${C.green}14` : `${C.red}10`,
                boxShadow: `inset 0 0 0 1px ${chosen ? C.violet : ok ? `${C.green}55` : `${C.red}40`}`,
              }}
            >
              <div className="font-semibold text-zinc-800">{L} chars</div>
              <div className="font-mono text-zinc-600">{human(cap)}</div>
              <div style={{ color: ok ? C.green : C.red }}>{ok ? "fits" : "too small"}</div>
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Key generation explorer
// ------------------------------------------------------------------

type Approach = "counter" | "hash" | "kgs";

const KEY_LEN = 7;
const KEY_SPACE = BigInt(62) ** BigInt(KEY_LEN);
const MULT = BigInt(1000003); // odd and not a multiple of 31, so coprime to 62^7: a bijection on the key space
const OFFS = BigInt(98765431);

function scramble(id: number): number {
  return Number((BigInt(id) * MULT + OFFS) % KEY_SPACE);
}

type Srv = { lo: number; hi: number; cur: number };
type KgsState = { next: number; servers: Srv[]; wasted: number; log: { id: number; text: string }[]; seq: number };

const KGS_INIT: KgsState = {
  next: 1,
  servers: [
    { lo: 0, hi: 0, cur: 0 },
    { lo: 0, hi: 0, cur: 0 },
    { lo: 0, hi: 0, cur: 0 },
  ],
  wasted: 0,
  log: [],
  seq: 0,
};

function issue(s: KgsState, idx: number, size: number, scr: boolean): KgsState {
  let { next } = s;
  const srv = { ...s.servers[idx] };
  let leased = "";
  if (srv.cur >= srv.hi) {
    srv.lo = next;
    srv.hi = next + size;
    srv.cur = srv.lo;
    next += size;
    leased = ` (leased range [${group(srv.lo)}, ${group(srv.hi)}) from coordinator)`;
  }
  const id = srv.cur;
  srv.cur += 1;
  const key = pad(toBase62(scr ? scramble(id) : id), KEY_LEN);
  const servers = s.servers.map((x, i) => (i === idx ? srv : x));
  const entry = { id: s.seq, text: `App ${"ABC"[idx]} issued id ${group(id)} → ${key}${leased}` };
  return { ...s, next, servers, seq: s.seq + 1, log: [entry, ...s.log].slice(0, 30) };
}

function crash(s: KgsState, idx: number): KgsState {
  const srv = s.servers[idx];
  const lost = Math.max(0, srv.hi - srv.cur);
  const servers = s.servers.map((x, i) => (i === idx ? { lo: 0, hi: 0, cur: 0 } : x));
  const entry = { id: s.seq, text: `App ${"ABC"[idx]} crashed: ${group(lost)} unused ids in its range are skipped forever (harmless)` };
  return { ...s, servers, wasted: s.wasted + lost, seq: s.seq + 1, log: [entry, ...s.log].slice(0, 30) };
}

const APPROACH_NOTES: Record<Approach, { pros: string[]; cons: string[] }> = {
  counter: {
    pros: ["No collisions by construction", "Shortest possible codes", "Trivial to implement and reason about"],
    cons: ["One counter is a coordination bottleneck and a single point of failure", "Sequential codes are guessable and enumerable (scraping, privacy leaks)", "Reveals how many URLs you have created"],
  },
  hash: {
    pros: ["Stateless on the app server: same long URL gives the same code (free dedupe)", "No central counter to coordinate", "Nothing to pre-allocate"],
    cons: ["Truncation makes collisions inevitable (birthday paradox)", "Every write needs a check-then-insert, and a retry with a salt on collision", "Same URL from two users shares one code, which breaks per-user analytics and expiry"],
  },
  kgs: {
    pros: ["No collisions and no DB lookup on the write path", "App servers allocate locally: the coordinator is touched once per range", "Scramble the ids and codes stop being guessable"],
    cons: ["Extra component (coordinator or key DB) that must be highly available", "A crashed server wastes the rest of its range (fine: the space is huge)", "Must hand out each range exactly once (persist the high-water mark)"],
  },
};

export function KeyGenExplorer() {
  const [mode, setMode] = useState<Approach>("counter");

  // counter
  const [text, setText] = useState("125");
  const parsed = Math.min(9e15, Math.max(0, parseInt(text || "0", 10) || 0));
  const steps: { n: number; q: number; r: number }[] = [];
  {
    let x = parsed;
    while (x > 0 && steps.length < 12) {
      const q = Math.floor(x / 62);
      steps.push({ n: x, q, r: x % 62 });
      x = q;
    }
  }
  const encoded = steps.length ? steps.map((s) => ALPHABET[s.r]).reverse().join("") : ALPHABET[0];

  // hash
  const [url, setUrl] = useState("https://example.com/articles/system-design");
  const [kLen, setKLen] = useState(3);
  const [n, setN] = useState(2000);
  const h = hash32(url);
  const hashCode = pad(toBase62(h % Math.pow(62, kLen)), kLen);
  const m = Math.pow(62, kLen);
  const seen = new Set<number>();
  let collisions = 0;
  for (let i = 0; i < n; i++) {
    const v = hash32(`https://example.com/p/${i}`) % m;
    if (seen.has(v)) collisions += 1;
    else seen.add(v);
  }
  const expected = n - m * (1 - Math.exp(n * Math.log1p(-1 / m)));
  const fifty = 1.1774 * Math.sqrt(m);

  // kgs
  const [kgs, setKgs] = useState<KgsState>(KGS_INIT);
  const [rangeSize, setRangeSize] = useState(100);
  const [scr, setScr] = useState(true);

  const notes = APPROACH_NOTES[mode];

  return (
    <Figure
      title="Three ways to mint a short code"
      caption="Switch approach, then poke it. The hash is a deterministic 32-bit stand-in for MD5/SHA (real digests are longer but you still truncate them, so the maths is identical)."
      controls={
        <Segmented
          label="Approach"
          value={mode}
          onChange={setMode}
          options={[
            { value: "counter", label: "Base62 counter" },
            { value: "hash", label: "Hash + truncate" },
            { value: "kgs", label: "Pre-generated ranges" },
          ]}
        />
      }
    >
      {mode === "counter" && (
        <div className="space-y-3">
          <label className="block text-[13px] font-medium text-zinc-700">
            Type an auto-increment id
            <input
              value={text}
              onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, "").slice(0, 15))}
              inputMode="numeric"
              className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[14px] text-zinc-900"
            />
          </label>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full text-left font-mono text-[12.5px]">
              <thead className="bg-zinc-50 text-zinc-500">
                <tr>
                  <th className="px-3 py-1.5">n</th>
                  <th className="px-3 py-1.5">n div 62</th>
                  <th className="px-3 py-1.5">n mod 62</th>
                  <th className="px-3 py-1.5">digit</th>
                </tr>
              </thead>
              <tbody>
                {steps.length === 0 && (
                  <tr>
                    <td className="px-3 py-1.5" colSpan={4}>0 encodes as the single digit 0</td>
                  </tr>
                )}
                {steps.map((s, i) => (
                  <tr key={i} className="border-t border-zinc-100">
                    <td className="px-3 py-1.5">{group(s.n)}</td>
                    <td className="px-3 py-1.5">{group(s.q)}</td>
                    <td className="px-3 py-1.5">{s.r}</td>
                    <td className="px-3 py-1.5 font-bold" style={{ color: C.violet }}>{ALPHABET[s.r]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Narration>
            Read the digits from the bottom up: <b className="font-mono" style={{ color: C.violet }}>{encoded}</b> ({encoded.length} chars). The first remainder is the least significant digit, which is why
            sequential ids change only the last character. Alphabet: 0-9, a-z, A-Z (62 symbols). Try 61, 62, 3844 and 125000000000.
          </Narration>
        </div>
      )}

      {mode === "hash" && (
        <div className="space-y-3">
          <label className="block text-[13px] font-medium text-zinc-700">
            Long URL
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value.slice(0, 120))}
              className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[13px] text-zinc-900"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-zinc-700">
            <Chip color={C.blue}>hash = 0x{h.toString(16).padStart(8, "0")}</Chip>
            <span>→ low {kLen} base62 digits →</span>
            <Chip color={C.violet} solid>{hashCode}</Chip>
          </div>
          <ControlGrid cols={2}>
            <Slider label="Code length k" value={kLen} onChange={setKLen} min={2} max={5} step={1} format={(v) => `${v} chars (${human(Math.pow(62, v))} codes)`} />
            <Slider label="URLs already stored" value={n} onChange={setN} min={100} max={20000} step={100} format={(v) => group(v)} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Collisions (simulated)" value={group(collisions)} color={C.red} sub={`${group(n)} distinct URLs hashed`} />
            <Readout label="Collisions (birthday formula)" value={expected < 10 ? expected.toFixed(2) : group(expected)} color={C.orange} sub="n - m(1 - (1 - 1/m)^n)" />
            <Readout label="50% chance of a first collision" value={`~${group(fifty)} URLs`} color={C.violet} sub="1.1774 sqrt(m)" />
          </Readouts>
          <Meter label="Fraction of the code space that is already taken" value={n} max={m} display={`${((n / m) * 100).toFixed(3)} %`} color={C.blue} />
          <Narration>
            With m = {human(m)} codes you hit your first collision after only about {group(fifty)} URLs, long before the space is full. That is the birthday paradox, and it is why hash-and-truncate needs a
            unique index plus a retry (append a salt and hash again) on every collision.
          </Narration>
        </div>
      )}

      {mode === "kgs" && (
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Segmented
              label="Range size handed out"
              value={String(rangeSize)}
              onChange={(v) => setRangeSize(Number(v))}
              options={[
                { value: "10", label: "10" },
                { value: "100", label: "100" },
                { value: "1000", label: "1,000" },
              ]}
            />
            <Toggle label="Scramble ids into unguessable codes" checked={scr} onChange={setScr} />
          </ControlGrid>
          <div className="grid gap-2 sm:grid-cols-3">
            {kgs.servers.map((s, i) => (
              <div key={i} className="rounded-xl border border-zinc-200 bg-white p-3">
                <div className="mb-1 flex items-center justify-between text-[13px] font-semibold text-zinc-800">
                  App {"ABC"[i]}
                  <span className="font-mono text-[11px] font-normal text-zinc-500">{s.hi ? `[${group(s.lo)}, ${group(s.hi)})` : "no range"}</span>
                </div>
                <Meter label="range used" value={s.hi ? s.cur - s.lo : 0} max={s.hi ? s.hi - s.lo : 1} display={s.hi ? `${group(s.cur - s.lo)} / ${group(s.hi - s.lo)}` : "-"} color={[C.blue, C.green, C.orange][i]} />
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => setKgs((st) => issue(st, i, rangeSize, scr))}>Shorten</Button>
                  <Button size="sm" variant="ghost" onClick={() => setKgs((st) => crash(st, i))}>Crash</Button>
                </div>
              </div>
            ))}
          </div>
          <Readouts cols={3}>
            <Readout label="Coordinator next id" value={group(kgs.next)} color={C.violet} sub="persisted high-water mark" />
            <Readout label="Ids wasted by crashes" value={group(kgs.wasted)} color={C.red} sub={`of ${human(Number(KEY_SPACE))} possible`} />
            <Readout label="Coordinator calls" value={group(Math.round((kgs.next - 1) / rangeSize))} color={C.blue} sub="roughly one per range" />
          </Readouts>
          <EventLog items={kgs.log} empty="Press Shorten on any app server. The first press on each leases a range." height="h-36" />
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl p-3 text-[13px]" style={{ backgroundColor: `${C.green}10`, boxShadow: `inset 0 0 0 1px ${C.green}40` }}>
          <div className="mb-1 font-semibold" style={{ color: C.green }}>Strengths</div>
          <ul className="list-disc space-y-0.5 pl-4 text-zinc-700">
            {notes.pros.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl p-3 text-[13px]" style={{ backgroundColor: `${C.red}0d`, boxShadow: `inset 0 0 0 1px ${C.red}40` }}>
          <div className="mb-1 font-semibold" style={{ color: C.red }}>Weaknesses</div>
          <ul className="list-disc space-y-0.5 pl-4 text-zinc-700">
            {notes.cons.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Request path
// ------------------------------------------------------------------

type Hop = { from: string; to: string; color: string; label?: string };
type Anim = { hops: Hop[]; i: number; t: number } | null;
type Stats = { clicks: number; seen: number; reads: number; hits: number; misses: number; sent: number };

const HOP_SECONDS = 0.45;
const INITIAL_KEYS = ["aB3xK9z", "promo", "Zk9Qp2x"];
const START_ID = 125_000_000_000;

function shardOf(key: string): 0 | 1 {
  return (hash32(key) % 2) as 0 | 1;
}

function buildHops(op: "shorten" | "redirect", key: string, o: { cache: boolean; replicas: boolean; shards: boolean; hit: boolean; code: 301 | 302 }): Hop[] {
  const s = shardOf(key);
  const primary = o.shards ? (s === 0 ? "shA" : "shB") : "db";
  const replica = o.shards ? (s === 0 ? "repA" : "repB") : "rep";
  const hops: Hop[] = [
    { from: "client", to: "lb", color: C.blue, label: op === "shorten" ? "POST" : "GET" },
    { from: "lb", to: "app", color: C.blue },
  ];
  if (op === "shorten") {
    hops.push({ from: "app", to: primary, color: C.blue, label: "INSERT" });
    hops.push({ from: primary, to: "app", color: C.green, label: "ok" });
    hops.push({ from: "app", to: "lb", color: C.green });
    hops.push({ from: "lb", to: "client", color: C.green, label: "201" });
    return hops;
  }
  if (o.cache) {
    hops.push({ from: "app", to: "cache", color: C.blue, label: "GET" });
    hops.push({ from: "cache", to: "app", color: o.hit ? C.green : C.orange, label: o.hit ? "hit" : "miss" });
  }
  if (!(o.cache && o.hit)) {
    const reader = o.replicas ? replica : primary;
    hops.push({ from: "app", to: reader, color: C.blue, label: "SELECT" });
    hops.push({ from: reader, to: "app", color: C.green, label: "row" });
  }
  hops.push({ from: "app", to: "lb", color: C.violet });
  hops.push({ from: "lb", to: "client", color: C.violet, label: String(o.code) });
  return hops;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function stepAnim(a: Anim, dt: number): Anim {
  if (!a) return a;
  const t = a.t + dt / HOP_SECONDS;
  if (t < 1) return { ...a, t };
  const i = a.i + 1;
  return i >= a.hops.length ? null : { ...a, i, t: 0 };
}

const STATS0: Stats = { clicks: 0, seen: 0, reads: 0, hits: 0, misses: 0, sent: 0 };

export function RequestPath() {
  const [cache, setCache] = useState(true);
  const [replicas, setReplicas] = useState(false);
  const [shards, setShards] = useState(false);
  const [code, setCode] = useState<301 | 302>(302);
  const [keys, setKeys] = useState<string[]>(INITIAL_KEYS);
  const [sel, setSel] = useState(0);
  const [cached, setCached] = useState<string[]>([]);
  const [browser, setBrowser] = useState<string[]>([]);
  const [anim, setAnim] = useState<Anim>(null);
  const [stats, setStats] = useState<Stats>(STATS0);
  const [note, setNote] = useState("Pick a key and press Redirect. The first read misses the cache; the second hits it. Then flip 301 and click again.");
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);

  useAnimationFrame(anim !== null, (dt) => setAnim((a) => stepAnim(a, dt)));

  const key = keys[Math.min(sel, keys.length - 1)];
  const busy = anim !== null;

  const addLog = (text: string) => setLog((l) => [{ id: stats.sent, text }, ...l].slice(0, 20));

  const redirect = () => {
    const isHit = cache && cached.includes(key);
    const viaBrowser = browser.includes(key);
    const nextStats: Stats = { ...stats, clicks: stats.clicks + 1, sent: stats.sent + 1 };
    if (viaBrowser) {
      setStats(nextStats);
      const msg = `Click on /${key}: the browser had a cached 301, so it jumped straight to the long URL. The service never saw this click, so analytics undercounts.`;
      setNote(msg);
      addLog(msg);
      return;
    }
    nextStats.seen += 1;
    if (cache) {
      if (isHit) nextStats.hits += 1;
      else nextStats.misses += 1;
    }
    if (!isHit) nextStats.reads += 1;
    setStats(nextStats);
    if (cache && !isHit) setCached((c) => [...c, key]);
    if (code === 301) setBrowser((b) => [...b, key]);
    const where = isHit ? "served from the cache" : replicas ? "read from a replica" : "read from the primary";
    const shardTxt = shards ? ` (shard ${shardOf(key) === 0 ? "A" : "B"} owns this key)` : "";
    const msg = `GET /${key}: ${where}${shardTxt}, answered ${code} ${code === 301 ? "Moved Permanently: the browser will remember it" : "Found: the browser asks us again next time"}.`;
    setNote(msg);
    addLog(msg);
    setAnim({ hops: buildHops("redirect", key, { cache, replicas, shards, hit: isHit, code }), i: 0, t: 0 });
  };

  const shorten = () => {
    const nk = pad(toBase62(START_ID + keys.length), 7);
    const msg = `POST /shorten: app server took the next id from its range, encoded it as ${nk}, and wrote it to ${shards ? `shard ${shardOf(nk) === 0 ? "A" : "B"}` : "the primary"}. Writes always go to a primary.`;
    setKeys((k) => [...k, nk].slice(-6));
    setSel(Math.min(keys.length, 5));
    setStats((s) => ({ ...s, sent: s.sent + 1 }));
    setNote(msg);
    addLog(msg);
    setAnim({ hops: buildHops("shorten", nk, { cache, replicas, shards, hit: false, code }), i: 0, t: 0 });
  };

  const reset = () => {
    setAnim(null);
    setStats(STATS0);
    setCached([]);
    setBrowser([]);
    setKeys(INITIAL_KEYS);
    setSel(0);
    setLog([]);
    setNote("Reset. Caches and browser memory are empty again.");
  };

  const active = anim ? anim.hops[anim.i].to : "";
  const tone = (id: string): Tone => (id === active ? "active" : "normal");

  const nodes: ArchNode[] = [
    { id: "client", x: 56, y: 150, w: 88, label: "Browser", sub: code === 301 ? "remembers 301" : "asks every time", kind: "client", tone: tone("client"), color: C.blue },
    { id: "lb", x: 170, y: 150, w: 88, label: "Load balancer", kind: "lb", tone: tone("lb"), color: C.violet },
    { id: "app", x: 300, y: 150, w: 100, label: "App servers", sub: "stateless x N", kind: "service", tone: tone("app"), color: C.green },
  ];
  const edges: ArchEdge[] = [
    { from: "client", to: "lb", both: true },
    { from: "lb", to: "app", both: true },
  ];
  if (cache) {
    nodes.push({ id: "cache", x: 450, y: 46, w: 96, label: "Cache", sub: "Redis, LRU", kind: "cache", tone: tone("cache"), color: C.aqua, badge: `${cached.length} keys`, badgeColor: C.aqua });
    edges.push({ from: "app", to: "cache", both: true });
  }
  const dbX = 600;
  const repX = 735;
  if (shards) {
    nodes.push({ id: "shA", x: dbX, y: 105, w: 92, label: "Shard A", sub: "primary", kind: "db", tone: tone("shA"), color: C.orange });
    nodes.push({ id: "shB", x: dbX, y: 205, w: 92, label: "Shard B", sub: "primary", kind: "db", tone: tone("shB"), color: C.orange });
    edges.push({ from: "app", to: "shA", both: true }, { from: "app", to: "shB", both: true });
    if (replicas) {
      nodes.push({ id: "repA", x: repX, y: 105, w: 80, label: "Replica A", kind: "db", tone: tone("repA"), color: C.yellow });
      nodes.push({ id: "repB", x: repX, y: 205, w: 80, label: "Replica B", kind: "db", tone: tone("repB"), color: C.yellow });
      edges.push({ from: "shA", to: "repA", dashed: true, label: "async" }, { from: "shB", to: "repB", dashed: true, label: "async" });
    }
  } else {
    nodes.push({ id: "db", x: dbX, y: 155, w: 92, label: "Database", sub: "primary", kind: "db", tone: tone("db"), color: C.orange });
    edges.push({ from: "app", to: "db", both: true });
    if (replicas) {
      nodes.push({ id: "rep", x: repX, y: 155, w: 80, label: "Replica", kind: "db", tone: tone("rep"), color: C.yellow });
      edges.push({ from: "db", to: "rep", dashed: true, label: "async" });
    }
  }
  const packets: Packet[] = anim
    ? [{ id: "pkt", from: anim.hops[anim.i].from, to: anim.hops[anim.i].to, t: easeInOut(Math.min(1, anim.t)), color: anim.hops[anim.i].color, label: anim.hops[anim.i].label, r: 6 }]
    : [];

  const hitRate = stats.hits + stats.misses > 0 ? `${Math.round((100 * stats.hits) / (stats.hits + stats.misses))} %` : "-";
  const undercount = stats.clicks - stats.seen;

  return (
    <Figure
      title="Follow a request through the system"
      caption="Blue is a request, green a response, orange a cache miss, violet the redirect. Turn the components on one at a time and watch the path change."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Toggle label="Cache (cache-aside)" checked={cache} onChange={setCache} />
            <Toggle label="Read replicas" checked={replicas} onChange={setReplicas} />
            <Toggle label="Shard by key (2 shards)" checked={shards} onChange={setShards} />
          </ControlGrid>
          <ControlGrid cols={2}>
            <Segmented
              label="Redirect status"
              value={String(code)}
              onChange={(v) => setCode(v === "301" ? 301 : 302)}
              options={[
                { value: "301", label: "301 permanent" },
                { value: "302", label: "302 temporary" },
              ]}
            />
            <Segmented label="Key to open" value={String(Math.min(sel, keys.length - 1))} onChange={(v) => setSel(Number(v))} options={keys.map((k, i) => ({ value: String(i), label: k }))} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button onClick={redirect} disabled={busy}>Redirect /{key}</Button>
            <Button variant="secondary" onClick={shorten} disabled={busy || keys.length >= 6}>Shorten a new URL</Button>
            <Button variant="ghost" onClick={reset}>Reset</Button>
          </div>
        </div>
      }
    >
      <ArchCanvas width={800} height={260} nodes={nodes} edges={edges} packets={packets} ariaLabel="URL shortener request path: browser, load balancer, app servers, optional cache, database with optional replicas and shards" />
      <div className="mt-3">
        <Narration>{busy ? "In flight..." : note}</Narration>
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Cache hit rate" value={hitRate} color={C.aqua} sub={`${stats.hits} hit, ${stats.misses} miss`} />
          <Readout label="DB reads" value={String(stats.reads)} color={C.orange} sub="redirects that reached a DB" />
          <Readout label="Real clicks" value={String(stats.clicks)} color={C.blue} sub="what users did" />
          <Readout label="Clicks the service saw" value={String(stats.seen)} color={undercount > 0 ? C.red : C.green} sub={undercount > 0 ? `${undercount} invisible (301 cached)` : "analytics is exact"} />
        </Readouts>
      </div>
      <div className="mt-3">
        <EventLog items={log} empty="Your requests will be logged here." height="h-28" />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Hot keys, aliases, expiry
// ------------------------------------------------------------------

type Topic = "hot" | "alias" | "expiry";

const RESERVED = ["api", "admin", "login", "static", "health", "www"];
const TAKEN = ["promo", "sale", "docs"];

function checkAlias(a: string): { ok: boolean; why: string } {
  if (a.length < 3 || a.length > 16) return { ok: false, why: "Length must be 3 to 16 characters." };
  if (!/^[A-Za-z0-9_-]+$/.test(a)) return { ok: false, why: "Only letters, digits, - and _ are allowed (no slashes, dots or spaces, which would break routing and enable path tricks)." };
  if (RESERVED.includes(a.toLowerCase())) return { ok: false, why: "Reserved: it would shadow one of our own routes." };
  if (TAKEN.includes(a)) return { ok: false, why: "Already taken. The unique index on the key column rejects the INSERT, and we return 409 Conflict." };
  if (/^[0-9a-zA-Z]{7}$/.test(a)) return { ok: false, why: "Seven alphanumeric characters is the shape of generated keys. Blocking it keeps custom aliases from colliding with future generated ones." };
  return { ok: true, why: "Free. Stored with the same INSERT as a generated key, so the unique index is the only arbiter." };
}

const NODE_CAP = 100_000;

export function EdgeCases() {
  const [topic, setTopic] = useState<Topic>("hot");
  const [rps, setRps] = useState(400_000);
  const [replicas, setReplicas] = useState(1);
  const [micro, setMicro] = useState(false);
  const [alias, setAlias] = useState("sale-2026");
  const [ttl, setTtl] = useState(30);

  const apps = 50;
  const toCache = micro ? Math.min(rps, apps) : rps;
  const perNode = toCache / replicas;
  const verdict = checkAlias(alias);

  return (
    <Figure
      title="The three questions interviewers ask next"
      caption="Hot keys, custom aliases and expiry are where a design either holds up or quietly breaks."
      controls={
        <Segmented
          label="Topic"
          value={topic}
          onChange={setTopic}
          options={[
            { value: "hot", label: "Viral (hot) key" },
            { value: "alias", label: "Custom alias" },
            { value: "expiry", label: "Expiry" },
          ]}
        />
      }
    >
      {topic === "hot" && (
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Requests/s for ONE key" value={rps} onChange={setRps} min={1000} max={2_000_000} step={1000} format={(v) => group(v)} />
            <Slider label="Cache copies of that key" value={replicas} onChange={setReplicas} min={1} max={16} step={1} format={(v) => `${v}`} />
          </ControlGrid>
          <Toggle label={`1-second in-process cache on each of ${apps} app servers`} checked={micro} onChange={setMicro} />
          <Meter label="Load on the busiest cache node" value={perNode} max={NODE_CAP} warnAt={0.8} display={`${group(perNode)} / ${group(NODE_CAP)} ops/s`} color={C.aqua} />
          <Narration>
            {perNode > NODE_CAP
              ? "That node is saturated: every request for this key hashes to the same cache shard, so adding shards does not help. Replicate the key or absorb reads in the app tier."
              : perNode > NODE_CAP * 0.8
                ? "Close to the limit. One more spike and this shard queues."
                : "Comfortable. Replicating a hot key across nodes, or giving each app server a tiny TTL cache, caps the per-node load regardless of fame."}
          </Narration>
        </div>
      )}
      {topic === "alias" && (
        <div className="space-y-3">
          <label className="block text-[13px] font-medium text-zinc-700">
            Requested alias (try: promo, api, abc1234, my link)
            <input
              value={alias}
              onChange={(e) => setAlias(e.target.value.slice(0, 24))}
              className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[14px] text-zinc-900"
            />
          </label>
          <div className="flex items-start gap-2">
            <Chip color={verdict.ok ? C.green : C.red} solid>{verdict.ok ? "accepted" : "rejected"}</Chip>
            <span className="text-[13.5px] text-zinc-700">{verdict.why}</span>
          </div>
        </div>
      )}
      {topic === "expiry" && (
        <div className="space-y-3">
          <Slider label="Link lifetime (TTL)" value={ttl} onChange={setTtl} min={1} max={365} step={1} format={(v) => `${v} days`} />
          <Meter label="Live rows at steady state (100 M new/day x TTL)" value={ttl * 100e6} max={365 * 100e6} display={`${human(ttl * 100e6)} rows`} color={C.green} />
          <Narration>
            Store an <span className="font-mono">expires_at</span> column. Expire <b>lazily</b>: on every read, compare to now and answer 404/410 if past (also set the cache TTL to the remaining lifetime so a cached copy
            cannot outlive the link). Reclaim space <b>in the background</b>: a sweeper deletes expired rows in small batches off-peak. Never run one giant delete at peak; it locks and floods replication.
          </Narration>
        </div>
      )}
    </Figure>
  );
}
