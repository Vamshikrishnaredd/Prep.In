"use client";

import { useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Bars, HLine, Label, Legend, Plot, Polyline, Rect, Seg, VLine, eventToData, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { ArchCanvas, Chip, advanceFlights, flightsToPackets, useAutoPlay, type ArchEdge, type ArchNode, type Flight, type Packet } from "./_shared-b";

// ------------------------------------------------------------------
// Traffic patterns: requests per 1-second slot, spread evenly inside the slot.
// ------------------------------------------------------------------

const SLOTS = 20;
const MAX_PER_SLOT = 10;
type Preset = "steady" | "bursty" | "spike" | "ramp";
const PRESETS: Record<Preset, number[]> = {
  steady: new Array(SLOTS).fill(3),
  bursty: [8, 0, 0, 1, 0, 8, 0, 1, 0, 0, 9, 0, 0, 0, 1, 8, 0, 0, 1, 0],
  spike: [2, 2, 2, 2, 2, 2, 10, 10, 10, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  ramp: Array.from({ length: SLOTS }, (_, i) => Math.min(MAX_PER_SLOT, Math.round(i / 2))),
};
const PRESET_OPTIONS = [
  { value: "steady" as const, label: "Steady" },
  { value: "bursty" as const, label: "Bursty" },
  { value: "spike" as const, label: "Spike" },
  { value: "ramp" as const, label: "Ramp" },
];

function requestTimes(pattern: readonly number[]): number[] {
  const out: number[] = [];
  pattern.forEach((k, i) => {
    for (let j = 0; j < k; j++) out.push(i + (j + 0.5) / k);
  });
  return out;
}

type TBEvent = { t: number; ok: boolean; before: number; after: number };

/** Token bucket: starts full; refills r tokens/s up to b; each request takes one token or is rejected. */
function runTokenBucket(times: readonly number[], r: number, b: number): TBEvent[] {
  const out: TBEvent[] = [];
  let tokens = b;
  let last = 0;
  for (const t of times) {
    tokens = Math.min(b, tokens + r * (t - last));
    last = t;
    const before = tokens;
    const ok = tokens >= 1 - 1e-9;
    if (ok) tokens -= 1;
    out.push({ t, ok, before, after: tokens });
  }
  return out;
}

function tokensAt(events: readonly TBEvent[], r: number, b: number, now: number): number {
  let tokens = b;
  let last = 0;
  for (const e of events) {
    if (e.t > now) break;
    tokens = e.after;
    last = e.t;
  }
  return Math.min(b, tokens + r * (now - last));
}

/** Token level over time as a polyline (sawtooth with flat tops at capacity). */
function tokenCurve(events: readonly TBEvent[], r: number, b: number, end: number): [number, number][] {
  const pts: [number, number][] = [[0, b]];
  let level = b;
  let last = 0;
  const refillTo = (t: number) => {
    const free = level + r * (t - last);
    if (free > b && level < b) pts.push([last + (b - level) / r, b]);
    level = Math.min(b, free);
    last = t;
    pts.push([t, level]);
  };
  for (const e of events) {
    refillTo(e.t);
    level = e.after;
    pts.push([e.t, level]);
  }
  refillTo(end);
  return pts;
}

// ==================================================================
// 1. Token bucket lab with an editable traffic pattern
// ==================================================================

const TRAVEL = 0.45;

export function TokenBucketLab() {
  const [pattern, setPattern] = useState<number[]>(PRESETS.bursty);
  const [r, setR] = useState(2);
  const [b, setB] = useState(5);
  const [now, setNow] = useState(0);
  const [painting, setPainting] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const { running, on, toggle } = useAutoPlay(box);

  const times = useMemo(() => requestTimes(pattern), [pattern]);
  const events = useMemo(() => runTokenBucket(times, r, b), [times, r, b]);
  const curve = useMemo(() => tokenCurve(events, r, b, SLOTS), [events, r, b]);

  useAnimationFrame(running, (dt) => setNow(now + dt > SLOTS + 0.8 ? 0 : now + dt));

  const tokens = tokensAt(events, r, b, Math.min(now, SLOTS));
  const seen = events.filter((e) => e.t <= now);
  const accepted = seen.filter((e) => e.ok).length;
  const rejected = seen.length - accepted;
  const totalOk = events.filter((e) => e.ok).length;
  const perSlot = pattern.map((_, i) => {
    const inSlot = events.filter((e) => e.t >= i && e.t < i + 1);
    const ok = inSlot.filter((e) => e.ok).length;
    return { ok, bad: inSlot.length - ok };
  });

  function paint(e: PointerEvent<SVGRectElement>, s: Scale) {
    const [x, y] = eventToData(e, s);
    const i = Math.floor(x);
    if (i < 0 || i >= SLOTS) return;
    const v = Math.max(0, Math.min(MAX_PER_SLOT, Math.round(y)));
    if (pattern[i] === v) return;
    setPattern(pattern.map((p, j) => (j === i ? v : p)));
  }

  const packets: Packet[] = [];
  for (const e of events) {
    if (now >= e.t - TRAVEL && now < e.t) packets.push({ id: `in${e.t}`, from: "client", to: "lim", t: (now - (e.t - TRAVEL)) / TRAVEL, color: C.blue, r: 6 });
    else if (now >= e.t && now < e.t + TRAVEL) {
      const f = (now - e.t) / TRAVEL;
      packets.push(e.ok ? { id: `ok${e.t}`, from: "lim", to: "api", t: f, color: C.green, r: 6 } : { id: `no${e.t}`, from: "lim", to: "client", t: f, color: C.red, r: 8, label: "429", shape: "square" });
    }
  }
  const lastDecision = [...seen].reverse()[0];
  const flashBad = lastDecision && !lastDecision.ok && now - lastDecision.t < 0.3;

  const nodes: ArchNode[] = [
    { id: "client", x: 80, y: 165, w: 120, label: "Client", sub: "your traffic", kind: "client", color: C.blue },
    { id: "lim", x: 360, y: 165, w: 150, h: 46, label: "Rate limiter", sub: `${fmt(tokens, 1)} tokens`, kind: "gateway", color: C.yellow, tone: flashBad ? "bad" : "normal" },
    { id: "api", x: 640, y: 165, w: 120, label: "API server", sub: `${accepted} served`, kind: "service", color: C.green },
  ];
  const edges: ArchEdge[] = [
    { from: "client", to: "lim" },
    { from: "lim", to: "api", color: C.green },
  ];

  const verdict =
    totalOk === events.length
      ? `Every request fits: the bucket (capacity ${b}) absorbs each burst and refills at ${fmt(r, 1)} tokens/s before the next one.`
      : `${events.length - totalOk} of ${events.length} requests get 429. A token bucket allows bursts of up to b = ${b} at once, but over any long stretch no more than r = ${fmt(r, 1)}/s on average (plus the initial b). Drag the bars to design your own traffic.`;

  return (
    <Figure
      title="Token bucket: bursts up to b, average rate r"
      caption={
        <>
          The bucket holds at most <strong>b</strong> tokens and gains <strong>r</strong> tokens per second. Every request spends one token; with
          the bucket empty it is rejected with HTTP 429. <strong>Click or drag on the bar chart</strong> to draw requests per second, or pick a
          preset. Notice how a long quiet gap refills the bucket, so the next burst gets through.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Refill rate r" value={r} min={0.5} max={8} step={0.5} onChange={setR} format={(v) => `${fmt(v, 1)} tokens/s`} />
            <Slider label="Bucket capacity b" value={b} min={1} max={10} step={1} onChange={setB} format={(v) => `${v} tokens`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Tokens now" value={fmt(tokens, 2)} color={C.yellow} />
            <Readout label="Accepted" value={accepted} color={C.green} />
            <Readout label="Rejected (429)" value={rejected} color={C.red} />
            <Readout label="Whole run" value={`${totalOk} / ${events.length}`} sub="accepted / sent" />
          </Readouts>
          <div className="flex flex-wrap items-end gap-2">
            <Segmented size="sm" label="Traffic preset" value={"" as string} onChange={(v) => setPattern(PRESETS[v as Preset].slice())} options={PRESET_OPTIONS} />
            <Button onClick={() => setPattern(new Array(SLOTS).fill(0))} variant="ghost">
              Clear
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setNow(0)} variant="ghost">
              Restart
            </Button>
            <Button onClick={toggle} variant="primary" className="w-24">
              {on ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <div ref={box}>
        <Narration>{verdict}</Narration>
        <div className="mt-3">
          <ArchCanvas width={720} height={215} nodes={nodes} edges={edges} packets={packets} ariaLabel="Client requests passing through a token bucket rate limiter">
            {(g) => {
              const L = g.node("lim");
              const top = 18;
              const bot = 112;
              const half = 62;
              const per = 5;
              const full = Math.floor(tokens + 1e-9);
              const frac = tokens - full;
              const dripY = top - 6 + ((now * r) % 1) * 34;
              return (
                <g>
                  <path d={`M${L.x - half},${top} L${L.x - half + 10},${bot} L${L.x + half - 10},${bot} L${L.x + half},${top}`} fill="#fffbeb" stroke={C.yellow} strokeWidth={2} />
                  <line x1={L.x} x2={L.x} y1={bot} y2={L.y - L.h / 2 - 2} stroke={C.yellow} strokeWidth={2} />
                  <circle cx={L.x + half - 16} cy={dripY} r={4} fill={C.yellow} opacity={tokens >= b - 1e-6 ? 0.25 : 0.9} />
                  <text x={L.x + half + 8} y={top + 8} fontSize={10.5} fill={C.muted}>
                    +{fmt(r, 1)}/s
                  </text>
                  <text x={L.x - half - 8} y={top + 8} textAnchor="end" fontSize={10.5} fill={C.muted}>
                    cap {b}
                  </text>
                  {Array.from({ length: b }, (_, i) => {
                    const row = Math.floor(i / per);
                    const col = i % per;
                    const cx = L.x - 40 + col * 20;
                    const cy = bot - 12 - row * 20;
                    const fill = i < full ? 1 : i === full ? frac : 0;
                    return (
                      <g key={i}>
                        <circle cx={cx} cy={cy} r={8} fill="none" stroke="#fcd34d" strokeDasharray="2 2" />
                        {fill > 0.02 && <circle cx={cx} cy={cy} r={8 * Math.sqrt(fill)} fill={C.yellow} stroke="#fff" strokeWidth={1} />}
                      </g>
                    );
                  })}
                </g>
              );
            }}
          </ArchCanvas>
        </div>
        <div className="mt-2 grid gap-2">
          <Plot
            x={[0, SLOTS]}
            y={[0, MAX_PER_SLOT]}
            height={190}
            xTicks={[0, 5, 10, 15, 20]}
            yTicks={[0, 5, 10]}
            yLabel="requests / s"
            className="touch-pan-y"
            ariaLabel="Editable bar chart of requests per second, split into accepted and rejected"
          >
            {(s) => (
              <>
                <Bars s={s} data={perSlot.map((p, i) => ({ x0: i, x1: i + 1, y: p.ok + p.bad, color: C.red, opacity: 0.85 }))} />
                <Bars s={s} data={perSlot.map((p, i) => ({ x0: i, x1: i + 1, y: p.ok, color: C.green, opacity: 0.9 }))} />
                <HLine s={s} y={r} color={C.yellow} dash="5 4" width={1.75} />
                <Label s={s} x={SLOTS - 0.2} y={r} dy={-5} anchor="end" color="#b45309" size={11}>
                  refill rate r
                </Label>
                <VLine s={s} x={Math.min(now, SLOTS)} color={C.ink} dash="" width={1.5} />
                <rect
                  x={s.left}
                  y={s.top}
                  width={s.right - s.left}
                  height={s.bottom - s.top}
                  fill="transparent"
                  style={{ cursor: "ns-resize" }}
                  // A finger paints on a tap or a sideways drag; an up/down swipe scrolls the page.
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    touch.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
                    setPainting(true);
                    if (!touch.current) paint(e, s);
                  }}
                  onPointerMove={(e) => {
                    if (!painting) return;
                    const t = touch.current;
                    if (t) {
                      const dx = Math.abs(e.clientX - t.x);
                      if (dx < 6 || dx < Math.abs(e.clientY - t.y)) return;
                      touch.current = null;
                    }
                    paint(e, s);
                  }}
                  onPointerUp={(e) => {
                    if (touch.current) paint(e, s);
                    setPainting(false);
                  }}
                  onPointerCancel={() => setPainting(false)}
                />
              </>
            )}
          </Plot>
          <Plot x={[0, SLOTS]} y={[0, 10.5]} height={130} xTicks={[0, 5, 10, 15, 20]} yTicks={[0, 5, 10]} xLabel="time (s)" yLabel="tokens" ariaLabel="Token level over time">
            {(s) => (
              <>
                <HLine s={s} y={b} color={C.yellow} dash="3 3" />
                <Polyline s={s} points={curve} color="#d97706" width={2} fill={C.yellow} fillOpacity={0.12} />
                <VLine s={s} x={Math.min(now, SLOTS)} color={C.ink} dash="" width={1.5} />
              </>
            )}
          </Plot>
          <Legend
            items={[
              { label: "Accepted", color: C.green, shape: "box" },
              { label: "Rejected (429)", color: C.red, shape: "box" },
              { label: "Tokens in bucket", color: "#d97706" },
              { label: "Refill rate r / capacity b", color: C.yellow, dash: true },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ==================================================================
// 2. Leaky bucket (shaping) vs token bucket (policing)
// ==================================================================

type LBEvent = { t: number; ok: boolean; out: number };

/** Leaky bucket as a queue: at most b waiting, drained at exactly r per second. */
function runLeaky(times: readonly number[], r: number, b: number): LBEvent[] {
  const out: LBEvent[] = [];
  const deps: number[] = [];
  let lastDep = -Infinity;
  for (const t of times) {
    const waiting = deps.filter((d) => d > t).length;
    if (waiting >= b) {
      out.push({ t, ok: false, out: NaN });
      continue;
    }
    const dep = Math.max(t, lastDep + 1 / r);
    lastDep = dep;
    deps.push(dep);
    out.push({ t, ok: true, out: dep });
  }
  return out;
}

function perSecond(ts: readonly number[], end: number): number[] {
  const bins = new Array(Math.ceil(end)).fill(0);
  for (const t of ts) if (t >= 0 && t < end) bins[Math.floor(t)]++;
  return bins;
}

export function LeakyVsToken() {
  const [preset, setPreset] = useState<Preset>("bursty");
  const [r, setR] = useState(2);
  const [b, setB] = useState(6);

  const times = useMemo(() => requestTimes(PRESETS[preset]), [preset]);
  const tb = useMemo(() => runTokenBucket(times, r, b), [times, r, b]);
  const lb = useMemo(() => runLeaky(times, r, b), [times, r, b]);
  const END = SLOTS + 6;
  const tbOut = perSecond(tb.filter((e) => e.ok).map((e) => e.t), END);
  const lbOut = perSecond(lb.filter((e) => e.ok).map((e) => e.out), END);
  const inBins = perSecond(times, END);
  const delays = lb.filter((e) => e.ok).map((e) => e.out - e.t);
  const avgDelay = delays.length ? delays.reduce((a, d) => a + d, 0) / delays.length : 0;
  const maxDelay = delays.length ? Math.max(...delays) : 0;
  const tbDrop = tb.filter((e) => !e.ok).length;
  const lbDrop = lb.filter((e) => !e.ok).length;

  return (
    <Figure
      title="Leaky bucket smooths, token bucket lets bursts through"
      caption={
        <>
          Same input, same r and b. The <strong>token bucket</strong> polices: allowed requests pass immediately, so output keeps the input&apos;s
          bursts (up to b at once). The <strong>leaky bucket</strong> shapes: requests wait in a queue of size b and leave at exactly r per second,
          so output is perfectly smooth but delayed. Gray lines show each request&apos;s wait.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented size="sm" label="Input" value={preset} onChange={setPreset} options={PRESET_OPTIONS} />
            <Slider label="Rate r" value={r} min={0.5} max={6} step={0.5} onChange={setR} format={(v) => `${fmt(v, 1)}/s`} />
            <Slider label="Size b" value={b} min={1} max={12} step={1} onChange={setB} format={(v) => String(v)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Peak output: token" value={`${Math.max(...tbOut)}/s`} color={C.orange} sub={`dropped ${tbDrop}`} />
            <Readout label="Peak output: leaky" value={`${Math.max(...lbOut)}/s`} color={C.blue} sub={`dropped ${lbDrop}`} />
            <Readout label="Leaky avg wait" value={`${fmt(avgDelay, 2)} s`} />
            <Readout label="Leaky max wait" value={`${fmt(maxDelay, 2)} s`} sub="≈ b / r when full" />
          </Readouts>
        </div>
      }
    >
      <Plot x={[0, END]} y={[-0.6, 2.6]} height={210} xTicks={[0, 5, 10, 15, 20, 25]} yTicks={[]} xLabel="time (s)" ariaLabel="Request timelines: input, token bucket output and leaky bucket output"
        margin={{ left: 96 }}
        overlay={(s) => (
          <g fontSize={11} fontWeight={600}>
            <text x={s.left - 8} y={s.y(2) + 4} textAnchor="end" fill={C.muted}>
              input
            </text>
            <text x={s.left - 8} y={s.y(1) + 4} textAnchor="end" fill={C.orange}>
              token bucket
            </text>
            <text x={s.left - 8} y={s.y(0) + 4} textAnchor="end" fill={C.blue}>
              leaky bucket
            </text>
          </g>
        )}
      >
        {(s) => (
          <>
            {lb.map((e, i) =>
              e.ok ? <Seg key={`d${i}`} s={s} x1={e.t} y1={2} x2={e.out} y2={0} color={C.faint} width={0.8} opacity={0.6} /> : null,
            )}
            {times.map((t, i) => (
              <circle key={`i${i}`} cx={s.x(t)} cy={s.y(2)} r={3.5} fill={C.muted} />
            ))}
            {tb.map((e, i) =>
              e.ok ? (
                <circle key={`t${i}`} cx={s.x(e.t)} cy={s.y(1)} r={3.5} fill={C.orange} />
              ) : (
                <path key={`tx${i}`} d={`M${s.x(e.t) - 3},${s.y(1) - 3}l6,6m0,-6l-6,6`} stroke={C.red} strokeWidth={1.5} />
              ),
            )}
            {lb.map((e, i) =>
              e.ok ? (
                <rect key={`l${i}`} x={s.x(e.out) - 3} y={s.y(0) - 3} width={6} height={6} fill={C.blue} />
              ) : (
                <path key={`lx${i}`} d={`M${s.x(e.t) - 3},${s.y(0.35) - 3}l6,6m0,-6l-6,6`} stroke={C.red} strokeWidth={1.5} />
              ),
            )}
          </>
        )}
      </Plot>
      <Plot x={[0, END]} y={[0, 10]} height={180} xTicks={[0, 5, 10, 15, 20, 25]} yTicks={[0, 5, 10]} xLabel="time (s)" yLabel="requests / s" ariaLabel="Output rate per second for both algorithms">
        {(s) => (
          <>
            <Bars s={s} data={inBins.map((v, i) => ({ x0: i, x1: i + 1, y: v }))} color={C.faint} opacity={0.35} />
            <Polyline s={s} points={tbOut.map((v, i) => [i + 0.5, v] as [number, number])} color={C.orange} width={2.25} />
            <Polyline s={s} points={lbOut.map((v, i) => [i + 0.5, v] as [number, number])} color={C.blue} width={2.25} dash="6 4" />
            <HLine s={s} y={r} color={C.ink} dash="2 3" width={1} />
          </>
        )}
      </Plot>
      <Legend
        className="mt-1"
        items={[
          { label: "Input per second", color: C.faint, shape: "box" },
          { label: "Token bucket output", color: C.orange },
          { label: "Leaky bucket output", color: C.blue, dash: true },
          { label: "Dropped", color: C.red, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ==================================================================
// 3. Fixed window vs sliding log vs sliding window counter
// ==================================================================

const WIN = 10;
const LIMIT = 5;
const T_END = 40;
type WinAlgo = "fixed" | "log" | "counter";
type WinPreset = "edge" | "steady" | "hammer";
const WIN_PRESETS: Record<WinPreset, number[]> = {
  edge: [2.5, 5.2, 8.6, 8.9, 9.2, 9.5, 9.8, 10.2, 10.5, 10.8, 11.1, 11.4, 23, 26, 31.5, 34],
  steady: Array.from({ length: 20 }, (_, i) => 1 + i * 1.9),
  hammer: [...Array.from({ length: 12 }, (_, i) => 3 + i * 0.5), ...Array.from({ length: 12 }, (_, i) => 20 + i * 0.9)],
};

function decideWindows(times: readonly number[], algo: WinAlgo): boolean[] {
  const sorted = times.map((t, i) => ({ t, i })).sort((a, b) => a.t - b.t);
  const ok = new Array(times.length).fill(false);
  const acceptedTimes: number[] = [];
  for (const { t, i } of sorted) {
    let allow: boolean;
    if (algo === "fixed") {
      const w = Math.floor(t / WIN);
      allow = acceptedTimes.filter((a) => Math.floor(a / WIN) === w).length < LIMIT;
    } else if (algo === "log") {
      allow = acceptedTimes.filter((a) => a > t - WIN && a <= t).length < LIMIT;
    } else {
      const w = Math.floor(t / WIN);
      const curr = acceptedTimes.filter((a) => Math.floor(a / WIN) === w).length;
      const prev = acceptedTimes.filter((a) => Math.floor(a / WIN) === w - 1).length;
      const overlap = 1 - (t - w * WIN) / WIN;
      allow = prev * overlap + curr + 1 <= LIMIT + 1e-9;
    }
    if (allow) {
      ok[i] = true;
      acceptedTimes.push(t);
    }
  }
  return ok;
}

function worstWindow(accepted: readonly number[]): { count: number; end: number } {
  let best = { count: 0, end: WIN };
  for (const e of accepted) {
    const c = accepted.filter((a) => a > e - WIN && a <= e).length;
    if (c > best.count) best = { count: c, end: e };
  }
  return best;
}

export function WindowAlgorithms() {
  const [algo, setAlgo] = useState<WinAlgo>("fixed");
  const [times, setTimes] = useState<number[]>(WIN_PRESETS.edge);
  const [probe, setProbe] = useState(11.5);

  const ok = useMemo(() => decideWindows(times, algo), [times, algo]);
  const acceptedTimes = times.filter((_, i) => ok[i]);
  const worst = worstWindow(acceptedTimes);
  const inProbe = acceptedTimes.filter((a) => a > probe - WIN && a <= probe).length;
  const w = Math.floor(probe / WIN);
  const curr = acceptedTimes.filter((a) => Math.floor(a / WIN) === w && a <= probe).length;
  const prev = acceptedTimes.filter((a) => Math.floor(a / WIN) === w - 1).length;
  const overlap = 1 - (probe - w * WIN) / WIN;
  const estimate = prev * overlap + curr;

  function add(e: MouseEvent<SVGRectElement>, s: Scale) {
    const [x] = eventToData(e, s);
    if (x < 0 || x > T_END || times.length >= 40) return;
    setTimes([...times, Math.round(x * 10) / 10]);
  }

  const algoText: Record<WinAlgo, string> = {
    fixed: `Fixed window: one counter per clock-aligned 10 s window, reset at 0, 10, 20 s. Cheap (one integer per key), but a client can spend its ${LIMIT} at the end of one window and ${LIMIT} more at the start of the next: up to 2 × ${LIMIT} in a 10 s span.`,
    log: `Sliding log: keep a timestamp per accepted request and count those in the last 10 s. Exact: no 10 s span ever holds more than ${LIMIT}. Cost: memory grows with the limit (one entry per request per key).`,
    counter: `Sliding window counter: estimate = previous window's count × overlap + current count. Two integers per key, and it smooths the boundary burst. The estimate assumes the previous window's requests were evenly spread, so it is approximate.`,
  };

  return (
    <Figure
      title="Window algorithms on a timeline"
      caption={
        <>
          Limit: {LIMIT} requests per {WIN} s. Green dots are accepted, red are rejected. <strong>Click the timeline to add a request</strong>, and
          drag the black probe to inspect any 10 s span. The &quot;edge&quot; preset fires a burst right across the 10 s boundary.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
            <Segmented
              label="Algorithm"
              value={algo}
              onChange={setAlgo}
              options={[
                { value: "fixed", label: "Fixed window" },
                { value: "log", label: "Sliding log" },
                { value: "counter", label: "Sliding window counter" },
              ]}
            />
            <Segmented
              label="Traffic"
              size="sm"
              value={"" as string}
              onChange={(v) => setTimes(WIN_PRESETS[v as WinPreset].slice())}
              options={[
                { value: "edge", label: "Boundary burst" },
                { value: "steady", label: "Steady" },
                { value: "hammer", label: "Hammering" },
              ]}
            />
            <Button onClick={() => setTimes([])} variant="ghost">
              Clear
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Accepted" value={`${acceptedTimes.length} / ${times.length}`} color={C.green} />
            <Readout label="Worst 10 s span" value={worst.count} sub={worst.count > LIMIT ? `${fmt(worst.count / LIMIT, 1)}× the limit!` : "within the limit"} color={worst.count > LIMIT ? C.red : C.green} />
            <Readout label="In probe window" value={inProbe} sub={`(${fmt(probe - WIN, 1)}, ${fmt(probe, 1)}] s`} />
            <Readout label={algo === "counter" ? "Counter estimate" : "Probe's fixed window"} value={algo === "counter" ? fmt(estimate, 2) : `${curr} so far`} sub={algo === "counter" ? `${prev} × ${fmt(overlap, 2)} + ${curr}` : `window ${w * WIN}–${w * WIN + WIN} s`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{algoText[algo]}</Narration>
      <div className="mt-3">
        <Plot x={[0, T_END]} y={[0, 3]} height={210} xTicks={[0, 10, 20, 30, 40]} yTicks={[]} xLabel="time (s)" ariaLabel="Timeline of requests with rate-limit decisions and a draggable 10-second probe window">
          {(s) => (
            <>
              {[0, 1, 2, 3].map((k) => (
                <Rect key={k} s={s} x0={k * WIN} x1={k * WIN + WIN} y0={0} y1={3} fill={k % 2 ? "#f4f4f5" : "#ffffff"} opacity={1} />
              ))}
              {algo !== "log" &&
                [0, 1, 2, 3].map((k) => {
                  const n = acceptedTimes.filter((a) => Math.floor(a / WIN) === k).length;
                  return (
                    <Label key={`c${k}`} s={s} x={k * WIN + WIN / 2} y={2.75} anchor="middle" color={n >= LIMIT ? C.red : C.muted} size={11}>
                      {s.x(WIN) - s.x(0) < 90 ? `${n} of ${LIMIT}` : `window ${k + 1}: ${n}/${LIMIT}`}
                    </Label>
                  );
                })}
              <rect x={s.left} y={s.top} width={s.right - s.left} height={s.bottom - s.top} fill="transparent" style={{ cursor: "copy" }} onClick={(e) => add(e, s)} />
              <Rect s={s} x0={Math.max(0, probe - WIN)} x1={probe} y0={0.35} y1={0.85} fill={inProbe > LIMIT ? C.red : C.indigo} opacity={0.18} stroke={inProbe > LIMIT ? C.red : C.indigo} />
              <Label s={s} x={probe - WIN / 2} y={0.6} dx={s.x(WIN) - s.x(0) < 90 ? -7 : 0} dy={4} anchor="middle" color={inProbe > LIMIT ? C.red : C.indigo} size={11} weight={700}>
                {s.x(WIN) - s.x(0) < 90 ? `${inProbe} in 10 s` : `${inProbe} in the last 10 s`}
              </Label>
              {worst.count > LIMIT && <Rect s={s} x0={worst.end - WIN} x1={worst.end} y0={1.05} y1={1.2} fill={C.red} opacity={0.5} />}
              {times.map((t, i) => (
                <circle
                  key={`${t}-${i}`}
                  cx={s.x(t)}
                  cy={s.y(1.6)}
                  r={6}
                  fill={ok[i] ? C.green : C.red}
                  stroke="#fff"
                  strokeWidth={1.5}
                  style={{ cursor: "pointer" }}
                  onClick={() => setTimes(times.filter((_, j) => j !== i))}
                >
                  <title>{`t = ${fmt(t, 1)} s: ${ok[i] ? "accepted" : "rejected"} (click to remove)`}</title>
                </circle>
              ))}
              <DragPoint s={s} x={probe} y={0.6} lock="y" label="Probe window end time" color={C.ink} r={7} step={0.5} xRange={[WIN, T_END]} onChange={(x) => setProbe(x)} />
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "Accepted", color: C.green, shape: "dot" },
            { label: "Rejected", color: C.red, shape: "dot" },
            { label: "Probe: last 10 s", color: C.indigo, shape: "box" },
            { label: "Worst span (if over limit)", color: C.red, shape: "box" },
          ]}
        />
      </div>
    </Figure>
  );
}

// ==================================================================
// 4. Distributed rate limiting: local counters vs a shared Redis counter
// ==================================================================

type DistMode = "local" | "split" | "atomic" | "race";
const DLIMIT = 10;
const DWIN = 8;
type DPay = { req: number; server: number; read?: number };
type DFl = Flight<DPay>;
type DReq = { id: number; server: number; status: "pending" | "ok" | "429" };
type DSimState = {
  clock: number;
  acc: number;
  flights: DFl[];
  reqs: DReq[];
  local: number[];
  redis: number;
  nextId: number;
  nextReq: number;
  history: { ok: number; bad: number }[];
  windowOk: number;
  windowBad: number;
  last: { status: "ok" | "429"; remaining: number; reset: number } | null;
};

function initDist(): DSimState {
  return { clock: 0, acc: 0, flights: [], reqs: [], local: [0, 0, 0], redis: 0, nextId: 1, nextReq: 1, history: [], windowOk: 0, windowBad: 0, last: null };
}

function stepDist(s: DSimState, dt: number, mode: DistMode, rate: number, skew: boolean): DSimState {
  const { moving, arrived } = advanceFlights(s.flights, dt);
  const flights = moving;
  let { clock, acc, redis, nextId, nextReq, windowOk, windowBad, last } = s;
  let local = s.local.slice();
  let history = s.history;
  const reqs = s.reqs.map((r) => ({ ...r }));
  const byId = new Map(reqs.map((r) => [r.id, r]));
  const fly = (from: string, to: string, pay: DPay, color: string, dur: number, label?: string, r = 5.5) =>
    flights.push({ id: nextId++, from, to, t: 0, dur, color, r, label, payload: pay });
  const reset = () => DWIN - (clock % DWIN);
  const decide = (req: DReq, allow: boolean, remaining: number) => {
    req.status = allow ? "ok" : "429";
    if (allow) windowOk++;
    else windowBad++;
    last = { status: allow ? "ok" : "429", remaining: Math.max(0, remaining), reset: Math.ceil(reset()) };
    fly(`s${req.server}`, "client", { req: req.id, server: req.server }, allow ? C.green : C.red, 0.5, allow ? "200" : "429", 8.5);
  };

  const prevWindow = Math.floor(clock / DWIN);
  clock += dt;
  if (Math.floor(clock / DWIN) !== prevWindow) {
    history = [...history, { ok: windowOk, bad: windowBad }].slice(-6);
    windowOk = 0;
    windowBad = 0;
    local = [0, 0, 0];
    redis = 0;
  }

  for (const f of arrived) {
    const req = byId.get(f.payload.req);
    if (!req) continue;
    const si = f.payload.server;
    if (f.to === "lb") fly("lb", `s${si}`, f.payload, C.blue, 0.35);
    else if (f.to === `s${si}` && f.from === "lb") {
      if (mode === "local" || mode === "split") {
        const cap = mode === "local" ? DLIMIT : Math.floor(DLIMIT / 3);
        const allow = local[si] < cap;
        if (allow) local[si]++;
        decide(req, allow, cap - local[si]);
      } else fly(`s${si}`, "redis", f.payload, C.violet, 0.3, mode === "atomic" ? "INCR" : "GET", 7);
    } else if (f.to === "redis") {
      if (f.payload.read === undefined) {
        if (mode === "atomic") {
          redis++;
          fly("redis", `s${si}`, { ...f.payload, read: redis }, C.violet, 0.3);
        } else fly("redis", `s${si}`, { ...f.payload, read: redis }, C.violet, 0.3);
      } else {
        // The SET of the racy GET-then-SET: overwrites with read + 1 (lost update if someone else wrote meanwhile).
        redis = f.payload.read + 1;
      }
    } else if (f.to === `s${si}` && f.from === "redis") {
      const v = f.payload.read ?? 0;
      if (mode === "atomic") decide(req, v <= DLIMIT, DLIMIT - v);
      else {
        const allow = v < DLIMIT;
        if (allow) fly(`s${si}`, "redis", { ...f.payload, read: v }, C.violet, 0.3, "SET", 7);
        decide(req, allow, DLIMIT - v - 1);
      }
    }
  }

  // Requests arrive in pairs (two concurrent calls from the same client), `rate` per second in total.
  acc += dt * rate;
  while (acc >= 2) {
    acc -= 2;
    for (let k = 0; k < 2; k++) {
      const id = nextReq++;
      const u = ((id * 0.6180339887) % 1 + 1) % 1;
      const server = skew ? (u < 0.7 ? 0 : u < 0.9 ? 1 : 2) : id % 3;
      reqs.push({ id, server, status: "pending" });
      fly("client", "lb", { req: id, server }, C.blue, 0.4);
    }
  }
  const live = new Set(flights.map((f) => f.payload.req));
  return { clock, acc, flights, reqs: reqs.filter((r) => live.has(r.id)), local, redis, nextId, nextReq, history, windowOk, windowBad, last };
}

const MODE_TEXT: Record<DistMode, string> = {
  local: `Each server keeps its own in-memory counter with the full limit of ${DLIMIT}. Behind a load balancer with 3 servers, the client actually gets up to 3 × ${DLIMIT} = ${3 * DLIMIT} per window.`,
  split: `Each server enforces ⌊${DLIMIT} / 3⌋ = ${Math.floor(DLIMIT / 3)}, so the client never gets its full ${DLIMIT}. Worse, with skewed routing the busy server rejects early while the others sit on unused quota: set the rate to 1 req/s (under the limit) with skewed routing and you still see 429s.`,
  atomic: `One shared counter in Redis: INCR is atomic, so concurrent requests each see a distinct value and exactly ${DLIMIT} get through per window. Cost: a network round trip (sub-millisecond in the same region) on every request.`,
  race: `GET, compare, then SET is a read-modify-write race: two concurrent requests read the same value, both pass, and one increment is lost. The counter under-counts, so more than ${DLIMIT} get through. Use INCR or a Lua script.`,
};

export function DistributedLimiter() {
  const [mode, setMode] = useState<DistMode>("local");
  const [rate, setRate] = useState(4);
  const [skew, setSkew] = useState(false);
  const [sim, setSim] = useState<DSimState>(initDist);
  const box = useRef<HTMLDivElement>(null);
  const { running, on, toggle } = useAutoPlay(box);

  useAnimationFrame(running, (dt) => setSim(stepDist(sim, dt, mode, rate, skew)));

  const central = mode === "atomic" || mode === "race";
  const capLabel = mode === "local" ? `${DLIMIT}` : mode === "split" ? `${Math.floor(DLIMIT / 3)}` : "—";
  const nodes: ArchNode[] = [
    { id: "client", x: 70, y: 130, w: 112, label: "Client", sub: "one API key", kind: "client", color: C.blue },
    { id: "lb", x: 225, y: 130, w: 104, label: "Load balancer", kind: "lb", color: C.indigo },
    ...[0, 1, 2].map(
      (i): ArchNode => ({
        id: `s${i}`,
        x: 430,
        y: 45 + i * 85,
        w: 150,
        label: `API server ${i + 1}`,
        sub: central ? "asks Redis" : `count ${sim.local[i]} / ${capLabel}`,
        kind: "service",
        color: C.aqua,
        level: central ? 0 : Math.min(1, sim.local[i] / (mode === "local" ? DLIMIT : Math.floor(DLIMIT / 3))),
        levelColor: C.aqua,
      }),
    ),
    {
      id: "redis",
      x: 640,
      y: 130,
      w: 120,
      h: 62,
      kind: "db",
      label: "Redis",
      sub: central ? `key = ${sim.redis}` : "unused",
      color: C.red,
      tone: central ? "normal" : "dim",
    },
  ];
  const edges: ArchEdge[] = [
    { from: "client", to: "lb" },
    ...[0, 1, 2].map((i): ArchEdge => ({ from: "lb", to: `s${i}` })),
    ...[0, 1, 2].map((i): ArchEdge => ({ from: `s${i}`, to: "redis", both: true, tone: central ? "normal" : "dim", color: C.violet })),
  ];
  const packets = flightsToPackets(sim.flights);
  const windowTotal = sim.windowOk;
  const over = windowTotal > DLIMIT;
  const resetIn = DWIN - (sim.clock % DWIN);
  const last = sim.last;

  return (
    <Figure
      title="Rate limiting across many servers"
      caption={
        <>
          One client sends pairs of concurrent requests through a load balancer to 3 API servers. The limit is <strong>{DLIMIT} requests per{" "}
          {DWIN} s window</strong> for this API key. Compare per-server counters with a shared Redis counter, and the atomic INCR with a racy GET +
          SET.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Where the counter lives"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setSim(initDist());
            }}
            options={[
              { value: "local", label: "Local, full limit each" },
              { value: "split", label: "Local, limit / 3 each" },
              { value: "atomic", label: "Redis INCR (atomic)" },
              { value: "race", label: "Redis GET + SET (racy)" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="Client request rate" value={rate} min={1} max={8} step={0.5} onChange={setRate} format={(v) => `${fmt(v, 1)} req/s`} />
            <Segmented
              size="sm"
              label="Load balancer routing"
              value={skew ? "skew" : "rr"}
              onChange={(v) => setSkew(v === "skew")}
              options={[
                { value: "rr", label: "Round robin" },
                { value: "skew", label: "Skewed 70/20/10" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Allowed this window" value={`${windowTotal} / ${DLIMIT}`} color={over ? C.red : C.green} sub={over ? `${fmt(windowTotal / DLIMIT, 1)}× the limit` : "within the limit"} />
            <Readout label="Rejected this window" value={sim.windowBad} color={C.red} />
            <Readout label="Window resets in" value={`${fmt(resetIn, 1)} s`} />
            <Readout label="Past windows (allowed)" value={sim.history.length ? sim.history.map((h) => h.ok).join(" · ") : "—"} />
          </Readouts>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setSim(initDist())} variant="ghost">
              Reset
            </Button>
            <Button onClick={toggle} variant="primary" className="w-24">
              {on ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <div ref={box}>
        <Narration>{MODE_TEXT[mode]}</Narration>
        <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_15rem]">
          <ArchCanvas width={710} height={262} nodes={nodes} edges={edges} packets={packets} ariaLabel="Client, load balancer, three API servers and a shared Redis counter" />
          <div className="self-center rounded-xl bg-zinc-900 px-3.5 py-3 font-mono text-[11.5px] leading-5 text-zinc-300">
            <div className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Last response</div>
            {last ? (
              <>
                <div className={last.status === "ok" ? "text-emerald-400" : "text-rose-400"}>{last.status === "ok" ? "HTTP/1.1 200 OK" : "HTTP/1.1 429 Too Many Requests"}</div>
                <div>X-RateLimit-Limit: {DLIMIT}</div>
                <div>X-RateLimit-Remaining: {central || mode === "split" ? last.remaining : `${last.remaining} (this server)`}</div>
                <div>X-RateLimit-Reset: {last.reset}</div>
                {last.status === "429" && <div className="text-rose-300">Retry-After: {last.reset}</div>}
              </>
            ) : (
              <div className="text-zinc-500">waiting for traffic…</div>
            )}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Chip color={C.blue}>● request</Chip>
          <Chip color={C.violet}>● Redis call</Chip>
          <Chip color={C.green}>● 200</Chip>
          <Chip color={C.red}>● 429</Chip>
        </div>
      </div>
    </Figure>
  );
}
