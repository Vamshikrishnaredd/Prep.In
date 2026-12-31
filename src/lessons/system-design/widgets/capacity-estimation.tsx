"use client";

import { useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Label, Plot, Rect, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { mulberry32, shuffle } from "@/lib/rng";
import { KindIcon, fmtBits, fmtBytes, fmtNum, fmtTime } from "./_shared-a";

const DAY = 86400;
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) =>
  String(n)
    .split("")
    .map((d) => (d === "-" ? "⁻" : SUP[Number(d)]))
    .join("");

/** Round to 2 significant digits for display of slider values. */
function nice(v: number): number {
  if (v <= 0) return v;
  const p = 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
}

// ==================================================================
// 1. The back-of-the-envelope calculator.
// ==================================================================

type Inputs = { dauE: number; wE: number; rE: number; sE: number; years: number; peak: number; repl: number; srvE: number };

const PRESETS: Record<string, { label: string; v: Inputs; note: string }> = {
  twitter: {
    label: "Twitter-like",
    v: { dauE: Math.log10(3e8), wE: Math.log10(2), rE: 2, sE: 3, years: 5, peak: 3, repl: 3, srvE: Math.log10(5000) },
    note: "300M daily users write 2 short posts a day (~1 KB each with details). Each post is read 100 times.",
  },
  photo: {
    label: "Photo sharing",
    v: { dauE: Math.log10(5e8), wE: Math.log10(0.2), rE: Math.log10(500), sE: Math.log10(5e5), years: 10, peak: 2, repl: 3, srvE: Math.log10(5000) },
    note: "500M daily users. 1 in 5 uploads a 500 KB photo a day. Each user views 100 photos (500 reads per write).",
  },
  shortener: {
    label: "URL shortener",
    v: { dauE: 7, wE: Math.log10(0.33), rE: 2, sE: Math.log10(500), years: 5, peak: 2, repl: 3, srvE: Math.log10(10000) },
    note: "About 100M new short links a month (10M users × 0.33 a day), 500 bytes each. Each link is opened 100 times.",
  },
  chat: {
    label: "Chat app",
    v: { dauE: 8, wE: Math.log10(40), rE: 0, sE: 2, years: 1, peak: 3, repl: 3, srvE: Math.log10(20000) },
    note: "100M daily users send 40 messages a day (100 bytes). Each is delivered once. Keep one year.",
  },
};

function Step({ n, label, expr, result, accent }: { n: number; label: string; expr: string; result: string; accent?: string }) {
  return (
    <div className="flex items-baseline gap-3 border-b border-dashed border-zinc-200 py-1.5 last:border-0 max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:gap-y-0.5">
      <span className="w-5 shrink-0 font-mono text-[11px] font-semibold text-zinc-400">{n}</span>
      <span className="text-[13px] font-medium text-zinc-700 sm:w-32 sm:shrink-0">{label}</span>
      <span className="min-w-0 flex-1 font-mono text-[12.5px] text-zinc-500 max-sm:order-1 max-sm:col-span-2 max-sm:col-start-2">{expr}</span>
      <span className="shrink-0 font-mono text-[13.5px] font-semibold tabular-nums" style={{ color: accent ?? C.ink }}>
        {result}
      </span>
    </div>
  );
}

function IconGrid({ count, kind, color, label }: { count: number; kind: "server" | "db"; color: string; label: string }) {
  const per = count <= 60 ? 1 : 10 ** Math.ceil(Math.log10(count / 60));
  const icons = Math.min(60, Math.ceil(count / per));
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3">
      <div className="flex items-baseline justify-between text-[11px] font-medium uppercase tracking-wide text-zinc-500">
        <span>{label}</span>
        <span className="font-mono normal-case tracking-normal text-zinc-700">{fmtNum(count)}</span>
      </div>
      <svg viewBox="0 0 300 64" className="mt-1 block h-auto w-full" aria-hidden>
        {Array.from({ length: icons }, (_, i) => (
          <g key={i} className="pi-pop">
            <rect x={(i % 20) * 15 + 0.5} y={Math.floor(i / 20) * 21 + 0.5} width={13} height={19} rx={3} fill={color} fillOpacity={0.12} stroke={color} strokeOpacity={0.5} />
            <KindIcon kind={kind} color={color} x={(i % 20) * 15 + 7} y={Math.floor(i / 20) * 21 + 10} size={10} />
          </g>
        ))}
      </svg>
      <div className="mt-1 text-[11px] text-zinc-500">each icon = {fmtNum(per)}</div>
    </div>
  );
}

const fmtLog = (v: number) => `10${sup(Math.round(v))}`;

export function CapacityCalculator() {
  const [v, setV] = useState<Inputs>(PRESETS.twitter.v);
  const [preset, setPreset] = useState<string>("twitter");
  const set = (k: keyof Inputs) => (x: number) => {
    setPreset("custom");
    setV({ ...v, [k]: x });
  };

  const dau = nice(10 ** v.dauE);
  const wpu = nice(10 ** v.wE);
  const rw = nice(10 ** v.rE);
  const size = nice(10 ** v.sE);
  const perServer = nice(10 ** v.srvE);
  const writesDay = dau * wpu;
  const wqps = writesDay / DAY;
  const rqps = wqps * rw;
  const peak = (wqps + rqps) * v.peak;
  const storeDay = writesDay * size;
  const storeTotal = storeDay * 365 * v.years * v.repl;
  const ingress = wqps * size * 8;
  const egress = rqps * size * 8;
  const servers = Math.max(1, Math.ceil(peak / (perServer * 0.7)));
  const disks = Math.max(1, Math.ceil(storeTotal / 20e12));

  return (
    <Figure
      title="Back-of-the-envelope calculator"
      caption={
        <>
          Pick a preset, then move any slider. Each line shows its sum. Make each item 10× bigger: storage and bandwidth grow 10×, but QPS
          (requests per second) stays. Raise reads per write: read QPS and egress (data going out) grow.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Preset"
            value={preset}
            onChange={(p) => {
              if (p === "custom") return;
              setPreset(p);
              setV(PRESETS[p].v);
            }}
            options={[...Object.entries(PRESETS).map(([k, p]) => ({ value: k, label: p.label })), { value: "custom", label: "Custom" }]}
          />
          <ControlGrid cols={4}>
            <Slider label="Daily active users" value={v.dauE} min={4} max={9} step={0.05} onChange={set("dauE")} format={() => fmtNum(dau)} />
            <Slider label="Writes / user / day" value={v.wE} min={-2} max={2} step={0.05} onChange={set("wE")} format={() => fmtNum(wpu)} />
            <Slider label="Reads per write" value={v.rE} min={0} max={3} step={0.05} onChange={set("rE")} format={() => `${fmtNum(rw)} : 1`} />
            <Slider label="Size of one item" value={v.sE} min={2} max={7} step={0.05} onChange={set("sE")} format={() => fmtBytes(size)} />
            <Slider label="Years kept" value={v.years} min={1} max={10} step={1} onChange={set("years")} format={(x) => `${x} yr`} />
            <Slider label="Peak / average" value={v.peak} min={1} max={10} step={0.5} onChange={set("peak")} format={(x) => `${x}×`} />
            <Slider label="Copies" value={v.repl} min={1} max={5} step={1} onChange={set("repl")} format={(x) => `${x}×`} />
            <Slider label="One server’s QPS" value={v.srvE} min={2} max={4.7} step={0.05} onChange={set("srvE")} format={() => fmtNum(perServer)} />
          </ControlGrid>
        </div>
      }
    >
      {preset !== "custom" && <Narration>{PRESETS[preset].note}</Narration>}
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="rounded-xl border border-zinc-200 bg-amber-50/40 px-3 py-1">
          <Step n={1} label="Writes / day" expr={`${fmtNum(dau)} × ${fmtNum(wpu)}`} result={fmtNum(writesDay)} />
          <Step n={2} label="Write QPS" expr={`${fmtNum(writesDay)} ÷ 86,400 s`} result={`${fmtNum(wqps)}/s`} accent={C.aqua} />
          <Step n={3} label="Read QPS" expr={`${fmtNum(wqps)} × ${fmtNum(rw)}`} result={`${fmtNum(rqps)}/s`} accent={C.blue} />
          <Step n={4} label="Peak QPS" expr={`(${fmtNum(wqps)} + ${fmtNum(rqps)}) × ${v.peak}`} result={`${fmtNum(peak)}/s`} accent={C.red} />
          <Step n={5} label="Storage / day" expr={`${fmtNum(writesDay)} × ${fmtBytes(size)}`} result={fmtBytes(storeDay)} />
          <Step n={6} label="Total storage" expr={`${fmtBytes(storeDay)} × 365 × ${v.years} yr × ${v.repl}`} result={fmtBytes(storeTotal)} accent={C.violet} />
          <Step n={7} label="Ingress" expr={`${fmtNum(wqps)}/s × ${fmtBytes(size)} × 8 bits`} result={fmtBits(ingress)} />
          <Step n={8} label="Egress" expr={`${fmtNum(rqps)}/s × ${fmtBytes(size)} × 8 bits`} result={fmtBits(egress)} accent={C.orange} />
          <Step n={9} label="Servers" expr={`${fmtNum(peak)} ÷ (${fmtNum(perServer)} × 70%)`} result={fmtNum(servers)} />
        </div>
        <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <IconGrid count={servers} kind="server" color={C.blue} label="App servers at peak" />
          <IconGrid count={disks} kind="db" color={C.aqua} label="20 TB drives (total)" />
        </div>
      </div>
      <div className="mt-4">
        <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">Your QPS against one machine (rough; each step is 10× more)</div>
        <Plot x={[0, 8]} y={[0, 3]} height={150} xTicks={[0, 1, 2, 3, 4, 5, 6, 7, 8]} yTicks={[]} formatX={fmtLog} grid={false} ariaLabel="Your requests per second compared with what one machine can roughly handle, each step ten times more">
          {(s) => (
            <>
              <Rect s={s} x0={3} x1={4} y0={2.15} y1={2.85} fill={C.blue} opacity={0.14} rx={5} />
              <Label s={s} x={3.05} y={2.38}>
                one app server
              </Label>
              <Rect s={s} x0={3} x1={4.3} y0={1.15} y1={1.85} fill={C.aqua} opacity={0.14} rx={5} />
              <Label s={s} x={3.05} y={1.38}>
                one SQL database (writes)
              </Label>
              <Rect s={s} x0={4.8} x1={5.7} y0={0.15} y1={0.85} fill={C.orange} opacity={0.14} rx={5} />
              <Label s={s} x={4.85} y={0.38}>
                one Redis cache server
              </Label>
              {(
                [
                  [wqps, C.aqua, "write"],
                  [rqps, C.blue, "read"],
                  [peak, C.red, "peak"],
                ] as const
              ).map(([q, col, name]) => {
                const x = Math.min(8, Math.max(0, Math.log10(Math.max(1, q))));
                return (
                  <g key={name}>
                    <VLine s={s} x={x} color={col} dash="" width={2.5} />
                    <Label s={s} x={x} y={2.9} dx={4} color={col} weight={700} size={11}>
                      {name}
                    </Label>
                  </g>
                );
              })}
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ==================================================================
// 2. Latency numbers every engineer should know.
// ==================================================================

type Lat = { name: string; t: number; kind: "cpu" | "net" | "disk" };
const LATS: Lat[] = [
  { name: "L1 cache reference", t: 0.5e-9, kind: "cpu" },
  { name: "Chip guesses the next step wrong", t: 5e-9, kind: "cpu" },
  { name: "L2 cache reference", t: 7e-9, kind: "cpu" },
  { name: "Lock and unlock (mutex)", t: 25e-9, kind: "cpu" },
  { name: "Main memory reference", t: 100e-9, kind: "cpu" },
  { name: "Shrink 1 KB (Snappy)", t: 3e-6, kind: "cpu" },
  { name: "Send 1 KB over 1 Gbps", t: 10e-6, kind: "net" },
  { name: "Read 4 KB randomly from SSD", t: 150e-6, kind: "disk" },
  { name: "Read 1 MB in order from RAM", t: 250e-6, kind: "cpu" },
  { name: "Round trip in one data centre", t: 500e-6, kind: "net" },
  { name: "Read 1 MB in order from SSD", t: 1e-3, kind: "disk" },
  { name: "Spinning disk (HDD) seek", t: 10e-3, kind: "disk" },
  { name: "Read 1 MB in order from HDD", t: 20e-3, kind: "disk" },
  { name: "Packet California → Netherlands → California", t: 150e-3, kind: "net" },
];
const KCOL = { cpu: C.blue, net: C.orange, disk: C.aqua } as const;
const LMIN = -10;
const LMAX = 0;
const barPct = (t: number) => ((Math.log10(t) - LMIN) / (LMAX - LMIN)) * 100;

function ratioText(a: number, b: number): string {
  const r = a / b;
  if (Math.abs(Math.log10(r)) < 0.02) return "same";
  return r > 1 ? `${fmtNum(r)}× slower` : `${fmtNum(1 / r)}× faster`;
}

function quizPair(q: number): [number, number] {
  const rng = mulberry32(4242 + q * 101);
  let a = Math.floor(rng() * LATS.length);
  let b = Math.floor(rng() * LATS.length);
  let guard = 0;
  while ((b === a || Math.abs(Math.log10(LATS[a].t / LATS[b].t)) < 0.25) && guard++ < 50) {
    a = Math.floor(rng() * LATS.length);
    b = Math.floor(rng() * LATS.length);
  }
  return [a, b];
}

export function LatencyNumbers() {
  const [sel, setSel] = useState<number | null>(4);
  const [human, setHuman] = useState(false);
  const [q, setQ] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  const [a, b] = quizPair(q);
  const faster = LATS[a].t < LATS[b].t ? a : b;

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === faster;
    setScore({ right: score.right + (ok ? 1 : 0), total: score.total + 1, streak: ok ? score.streak + 1 : 0 });
  };

  return (
    <Figure
      title="Latency numbers every engineer should know"
      caption={
        <>
          Each grid line is 1,000× longer than the one before. Click a row to compare the others with it. Turn on human scale: the fastest step
          (L1, a tiny memory inside the chip) then takes one second. Classic figures (Jeff Dean, Peter Norvig). New hardware shifts some,
          but the rough sizes still guide you.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Toggle label="Human scale (L1 hit = 1 second)" checked={human} onChange={setHuman} />
            <span className="inline-flex items-center gap-3 text-xs text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: KCOL.cpu }} /> CPU &amp; memory
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: KCOL.net }} /> network
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: KCOL.disk }} /> storage
              </span>
            </span>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-[13px] font-semibold text-zinc-900">Quick fire: which is faster?</div>
              <div className="font-mono text-xs text-zinc-500">
                score {score.right}/{score.total} · streak {score.streak}
              </div>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {[a, b].map((i) => {
                const style =
                  picked === null
                    ? "border-zinc-200 hover:border-indigo-300 hover:bg-indigo-50/40"
                    : i === faster
                      ? "border-emerald-300 bg-emerald-50"
                      : i === picked
                        ? "border-rose-300 bg-rose-50"
                        : "border-zinc-200 opacity-60";
                return (
                  <button key={i} type="button" onClick={() => pick(i)} className={`rounded-lg border px-3 py-2 text-left text-[13.5px] transition-colors ${style}`}>
                    {LATS[i].name}
                    {picked !== null && <span className="ml-2 font-mono text-xs text-zinc-500">{fmtTime(LATS[i].t)}</span>}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-zinc-700">
                <span>
                  {picked === faster ? "Right. " : "Nope. "}
                  {LATS[faster].name} is {fmtNum(Math.max(LATS[a].t, LATS[b].t) / Math.min(LATS[a].t, LATS[b].t))}× faster.
                </span>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setQ(q + 1);
                    setPicked(null);
                  }}
                >
                  Next pair →
                </Button>
              </div>
            )}
          </div>
        </div>
      }
    >
      <div className="relative">
        <div className="mb-1 ml-[42%] flex justify-between pr-[18%] font-mono text-[10px] text-zinc-400 sm:ml-[38%]">
          <span>0.1 ns</span>
          <span>100 ns</span>
          <span>100 µs</span>
          <span>100 ms</span>
        </div>
        <div className="space-y-1">
          {LATS.map((l, i) => {
            const on = sel === i;
            return (
              <button
                key={l.name}
                type="button"
                onClick={() => setSel(on ? null : i)}
                className={`grid w-full grid-cols-[42%_1fr_18%] items-center gap-2 rounded-md px-1 py-1 text-left transition-colors sm:grid-cols-[38%_1fr_18%] ${on ? "bg-indigo-50 ring-1 ring-indigo-200" : "hover:bg-zinc-50"}`}
              >
                <span className="truncate text-[12.5px] text-zinc-700 max-sm:whitespace-normal max-sm:leading-tight">{l.name}</span>
                <span className="relative h-4">
                  {[0, 1, 2, 3].map((k) => (
                    <span key={k} className="absolute inset-y-0 w-px bg-zinc-200" style={{ left: `${(k * 3 + 0) * 10}%` }} />
                  ))}
                  <span className="absolute inset-y-0.5 left-0 rounded-r-md transition-[width] duration-500" style={{ width: `${barPct(l.t)}%`, background: KCOL[l.kind], opacity: on ? 1 : 0.8 }} />
                </span>
                <span className="text-right font-mono text-[11.5px] tabular-nums text-zinc-700">
                  {human ? fmtTime(l.t * 2e9) : fmtTime(l.t)}
                  {sel !== null && !on && <span className="block text-[10px] text-zinc-400">{ratioText(l.t, LATS[sel].t)}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <Narration>
        {sel === null
          ? "Click any row to compare every other step with it."
          : `${LATS[sel].name}: ${fmtTime(LATS[sel].t)}${human ? ` (on the human scale: ${fmtTime(LATS[sel].t * 2e9)})` : ""}. ` +
            (sel === 4
              ? "Memory is ~200× slower than L1, but ~5,000× faster than a round trip in a data centre. So a copy in RAM beats a call to another machine."
              : sel === 9
                ? "One round trip in a data centre takes about as long as reading 2 MB from memory. Services that call each other often pay this every time."
                : sel === 13
                  ? "Light in a cable sets a limit on a trip across the world. Faster code cannot remove it. Move the data closer (CDNs, copies in each region)."
                  : sel === 11 || sel === 12
                    ? "A spinning disk spends its time moving to the right spot: about 100 jumps a second. So databases like to write in order (logs)."
                    : "Compare it with the rows around it. A 10× gap matters when you have millions of requests.")}
      </Narration>
    </Figure>
  );
}

// ==================================================================
// 3. Mental-math drill: pick the right order of magnitude.
// ==================================================================

type Unit = "qps" | "bytes" | "bits" | "count";
type DrillQ = { text: string; answer: number; unit: Unit; how: string; opts: number[] };

function fmtUnit(x: number, u: Unit) {
  return u === "qps" ? `~${fmtNum(x)}/s` : u === "bytes" ? `~${fmtBytes(x)}` : u === "bits" ? `~${fmtBits(x)}` : `~${fmtNum(x)}`;
}

function makeQ(i: number): DrillQ {
  const rng = mulberry32(9001 + i * 7919);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)];
  const kind = i % 4;
  let q: Omit<DrillQ, "opts">;
  if (kind === 0) {
    const dau = pick([1e6, 5e6, 1e7, 5e7, 1e8, 2e8, 5e8, 1e9]);
    const a = pick([1, 2, 5, 10, 20, 50]);
    q = {
      text: `${fmtNum(dau)} daily users each do ${a} requests a day. Average QPS?`,
      answer: (dau * a) / DAY,
      unit: "qps",
      how: `${fmtNum(dau)} × ${a} = ${fmtNum(dau * a)} per day; ÷ 86,400 (≈ 10⁵) ≈ ${fmtNum((dau * a) / DAY)}/s.`,
    };
  } else if (kind === 1) {
    const n = pick([1e6, 1e7, 1e8, 5e8]);
    const sz = pick([100, 1e3, 1e4, 1e5, 1e6, 5e6]);
    q = {
      text: `You store ${fmtNum(n)} new items a day at ${fmtBytes(sz)} each. Storage for one year?`,
      answer: n * sz * 365,
      unit: "bytes",
      how: `${fmtNum(n)} × ${fmtBytes(sz)} = ${fmtBytes(n * sz)} per day; × 365 ≈ ${fmtBytes(n * sz * 365)}.`,
    };
  } else if (kind === 2) {
    const qps = pick([1e3, 5e3, 1e4, 5e4, 1e5]);
    const sz = pick([1e3, 1e4, 1e5, 1e6]);
    q = {
      text: `${fmtNum(qps)} requests/s each return ${fmtBytes(sz)}. Data going out (egress) per second?`,
      answer: qps * sz * 8,
      unit: "bits",
      how: `${fmtNum(qps)} × ${fmtBytes(sz)} = ${fmtBytes(qps * sz)}/s; × 8 bits ≈ ${fmtBits(qps * sz * 8)}.`,
    };
  } else {
    const peak = pick([1e4, 5e4, 1e5, 1e6]);
    const per = pick([500, 1e3, 2e3, 5e3]);
    q = {
      text: `Peak traffic is ${fmtNum(peak)} req/s and one server handles ${fmtNum(per)} req/s. Servers needed (no spare)?`,
      answer: peak / per,
      unit: "count",
      how: `${fmtNum(peak)} ÷ ${fmtNum(per)} = ${fmtNum(peak / per)}. In a real plan, add ~30% spare room and one extra server in case one fails.`,
    };
  }
  const e = Math.round(Math.log10(q.answer));
  const shift = Math.floor(rng() * 3);
  const opts = [0, 1, 2, 3].map((k) => 10 ** (e - shift + k));
  return { ...q, opts };
}

export function MagnitudeDrill() {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0, best: 0 });
  const q = makeQ(i);
  const e = Math.round(Math.log10(q.answer));
  const correct = q.opts.findIndex((o) => Math.round(Math.log10(o)) === e);

  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    const ok = k === correct;
    const streak = ok ? score.streak + 1 : 0;
    setScore({ right: score.right + (ok ? 1 : 0), total: score.total + 1, streak, best: Math.max(score.best, streak) });
  };

  return (
    <Figure
      title="Drill: nearest power of ten"
      caption="You need the right rough size, not exact digits. Answer in your head first, then click. Use 86,400 ≈ 10⁵ seconds in a day and 1 byte = 8 bits."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Readouts cols={3}>
            <Readout label="Score" value={`${score.right} / ${score.total}`} />
            <Readout label="Streak" value={score.streak} color={score.streak >= 3 ? C.green : undefined} />
            <Readout label="Best streak" value={score.best} />
          </Readouts>
        </div>
      }
    >
      <div className="rounded-xl bg-zinc-50 px-4 py-4 ring-1 ring-zinc-200">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-600">Question {i + 1}</div>
        <div className="mt-1 text-[16px] font-medium leading-relaxed text-zinc-900">{q.text}</div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {q.opts.map((o, k) => {
            const style =
              picked === null
                ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40"
                : k === correct
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : k === picked
                    ? "border-rose-300 bg-rose-50 text-rose-900"
                    : "border-zinc-200 bg-white opacity-50";
            return (
              <button key={k} type="button" onClick={() => choose(k)} className={`rounded-xl border px-3 py-3 font-mono text-[15px] font-semibold transition-colors ${style}`}>
                {fmtUnit(o, q.unit)}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <div className="pi-pop mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-[14px] text-zinc-700 ring-1 ring-zinc-200">
            <span>
              <strong>{picked === correct ? "Correct." : "Not quite."}</strong> {q.how}
            </span>
            <Button
              variant="primary"
              onClick={() => {
                setI(i + 1);
                setPicked(null);
              }}
            >
              Next question →
            </Button>
          </div>
        )}
      </div>
    </Figure>
  );
}

// ==================================================================
// 4. Worked example: a photo-sharing app, guess then reveal.
// ==================================================================

const P = { dau: 5e8, uploads: 0.2, views: 100, photo: 2e6, served: 2e5, meta: 1e3, peak: 2, repl: 3 };
const UP_DAY = P.dau * P.uploads;
const VIEWS_DAY = P.dau * P.views;
const UP_QPS = UP_DAY / DAY;
const VIEW_QPS = VIEWS_DAY / DAY;

type WStep = { title: string; question: string; value: number; unit: Unit | "none"; calc: string; feel: string; napkin: string };

const WSTEPS: WStep[] = [
  {
    title: "State the assumptions",
    question: "First say your guesses aloud and write them down. The rest is multiplying and dividing.",
    value: 0,
    unit: "none",
    calc: "500M daily users · 20% upload one photo a day · each user views 100 photos a day · stored photo ≈ 2 MB (all sizes) · sent image ≈ 200 KB · details (metadata) ≈ 1 KB · peak = 2× average · 3 copies.",
    feel: "Round boldly: a day is about 10⁵ seconds, a year about 3 × 10⁷ seconds.",
    napkin: "500M users, 0.2 uploads & 100 views per user a day",
  },
  {
    title: "Upload QPS",
    question: "How many photo uploads per second, on average?",
    value: UP_QPS,
    unit: "qps",
    calc: `500M × 0.2 = 100M uploads/day; 100M ÷ 86,400 ≈ ${fmtNum(UP_QPS)}/s (peak ≈ ${fmtNum(UP_QPS * P.peak)}/s).`,
    feel: "Not many writes: a few thousand a second at the busiest time.",
    napkin: `uploads ≈ ${fmtNum(UP_QPS)}/s (peak ${fmtNum(UP_QPS * P.peak)}/s)`,
  },
  {
    title: "View QPS",
    question: "How many photo views per second, on average?",
    value: VIEW_QPS,
    unit: "qps",
    calc: `500M × 100 = 50B views/day; 50B ÷ 86,400 ≈ ${fmtNum(VIEW_QPS)}/s (peak ≈ ${fmtNum(VIEW_QPS * P.peak)}/s).`,
    feel: "500 views for each upload. This app mostly reads, so keep copies close: caches and a CDN.",
    napkin: `views ≈ ${fmtNum(VIEW_QPS)}/s (peak ${fmtNum(VIEW_QPS * P.peak)}/s)`,
  },
  {
    title: "New photo storage per day",
    question: "How much new photo data arrives per day (before copies)?",
    value: UP_DAY * P.photo,
    unit: "bytes",
    calc: `100M × 2 MB = ${fmtBytes(UP_DAY * P.photo)} per day.`,
    feel: `That is ${Math.round((UP_DAY * P.photo) / 20e12)} new 20 TB drives every day, before copies.`,
    napkin: `photos: ${fmtBytes(UP_DAY * P.photo)}/day`,
  },
  {
    title: "Storage per year, replicated",
    question: "Total photo storage added per year with 3 copies?",
    value: UP_DAY * P.photo * 365 * P.repl,
    unit: "bytes",
    calc: `${fmtBytes(UP_DAY * P.photo)} × 365 × 3 ≈ ${fmtBytes(UP_DAY * P.photo * 365 * P.repl)} per year.`,
    feel: "Hundreds of petabytes a year. Use a file store (S3-like), not a database. It can save space with check pieces and cheap slow storage.",
    napkin: `photos: ${fmtBytes(UP_DAY * P.photo * 365 * P.repl)}/year (×3)`,
  },
  {
    title: "Metadata per year",
    question: "Details (owner, caption, time, place), called metadata: how much per year, before copies?",
    value: UP_DAY * P.meta * 365,
    unit: "bytes",
    calc: `100M × 1 KB = ${fmtBytes(UP_DAY * P.meta)}/day; × 365 ≈ ${fmtBytes(UP_DAY * P.meta * 365)}/year.`,
    feel: "Tens of terabytes a year. A database split over machines can hold it. The newest week fits in the RAM of a group of cache servers.",
    napkin: `metadata: ${fmtBytes(UP_DAY * P.meta * 365)}/year`,
  },
  {
    title: "Egress bandwidth",
    question: "Average data going out per second (egress) to show images?",
    value: VIEW_QPS * P.served * 8,
    unit: "bits",
    calc: `${fmtNum(VIEW_QPS)}/s × 200 KB ≈ ${fmtBytes(VIEW_QPS * P.served)}/s × 8 ≈ ${fmtBits(VIEW_QPS * P.served * 8)} (peak ≈ ${fmtBits(VIEW_QPS * P.served * 8 * P.peak)}).`,
    feel: `About ${Math.round((VIEW_QPS * P.served * 8) / 1e10)} full 10 Gbps links on average. This is a job for a CDN (copy servers near users).`,
    napkin: `egress ≈ ${fmtBits(VIEW_QPS * P.served * 8)} → CDN`,
  },
  {
    title: "Ingress bandwidth",
    question: "Average data coming in per second (ingress) from uploads?",
    value: UP_QPS * P.photo * 8,
    unit: "bits",
    calc: `${fmtNum(UP_QPS)}/s × 2 MB ≈ ${fmtBytes(UP_QPS * P.photo)}/s × 8 ≈ ${fmtBits(UP_QPS * P.photo * 8)}.`,
    feel: "A few upload servers can take this. Better still, apps upload straight to the file store with a short-lived link.",
    napkin: `ingress ≈ ${fmtBits(UP_QPS * P.photo * 8)}`,
  },
];

export function WorkedExample() {
  const st = useStepper(WSTEPS.length, { interval: 2600 });
  const [guess, setGuess] = useState<(number | null)[]>(() => WSTEPS.map(() => null));
  const [shown, setShown] = useState<boolean[]>(() => WSTEPS.map((_, k) => k === 0));
  const step = WSTEPS[st.i];
  const e = step.value > 0 ? Math.round(Math.log10(step.value)) : 0;
  const opts = step.value > 0 ? shuffle(mulberry32(31 + st.i), [e - 2, e - 1, e, e + 1]).map((x) => 10 ** x) : [];
  const revealed = shown[st.i] || guess[st.i] !== null;
  const right = guess.filter((g, k) => g !== null && WSTEPS[k].value > 0 && Math.round(Math.log10(g)) === Math.round(Math.log10(WSTEPS[k].value))).length;
  const answered = guess.filter((g) => g !== null).length;

  const choose = (o: number) => {
    if (guess[st.i] !== null) return;
    setGuess(guess.map((g, k) => (k === st.i ? o : g)));
  };

  return (
    <Figure
      title="Worked example: estimate a photo-sharing app"
      caption="At each step, guess the rough size before you see it. The napkin collects the results. Leave a summary like this on the whiteboard."
      controls={
        <div className="space-y-3">
          <StepControls stepper={st} label={`Step ${st.i + 1} of ${WSTEPS.length}: ${step.title}`} />
          <div className="text-xs text-zinc-500">
            Guesses: {right} of {answered} within the right rough size (power of ten)
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">{step.title}</div>
          <div className="mt-1 text-[16px] font-medium text-zinc-900">{step.question}</div>
          {opts.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {opts.map((o) => {
                const isRight = Math.round(Math.log10(o)) === e;
                const g = guess[st.i];
                const style = !revealed
                  ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40"
                  : isRight
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : g === o
                      ? "border-rose-300 bg-rose-50 text-rose-900"
                      : "border-zinc-200 bg-white opacity-50";
                return (
                  <button key={o} type="button" onClick={() => choose(o)} disabled={revealed} className={`rounded-xl border px-2 py-2.5 font-mono text-[14px] font-semibold transition-colors ${style}`}>
                    {fmtUnit(o, step.unit as Unit)}
                  </button>
                );
              })}
            </div>
          )}
          {revealed ? (
            <div key={st.i} className="pi-pop mt-3 space-y-2">
              <div className="rounded-xl bg-amber-50/70 px-4 py-3 font-mono text-[13px] leading-relaxed text-zinc-800 ring-1 ring-amber-200">{step.calc}</div>
              <div className="rounded-xl bg-indigo-50/60 px-4 py-2.5 text-[14px] leading-relaxed text-zinc-800 ring-1 ring-indigo-100">{step.feel}</div>
            </div>
          ) : (
            <div className="mt-3">
              <Button variant="ghost" onClick={() => setShown(shown.map((s, k) => (k === st.i ? true : s)))}>
                Just show me
              </Button>
            </div>
          )}
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 font-mono text-[12px] leading-relaxed text-zinc-800 shadow-inner">
          <div className="mb-1 font-sans text-[11px] font-semibold uppercase tracking-wider text-amber-700">Napkin</div>
          {WSTEPS.map((w, k) =>
            k < st.i || (k === st.i && revealed) ? (
              <div key={k} className="pi-pop border-b border-dashed border-amber-200 py-1 last:border-0">
                {w.napkin}
              </div>
            ) : null,
          )}
        </div>
      </div>
    </Figure>
  );
}
