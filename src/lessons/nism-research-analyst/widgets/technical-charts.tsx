"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { DragPoint } from "@/components/viz/drag";
import { Plot } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { usePhone } from "@/components/viz/use-phone";
import { choices, PracticeDrill, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32, randn, uniform } from "@/lib/rng";

/* ------------------------------------------------------------------ helpers */

type Candle = { o: number; h: number; l: number; c: number };

const rd = (v: number) => Math.round(v * 1000) / 1000;
const r2 = (v: number) => Math.round(v * 100) / 100;
const money = (v: number) => `₹ ${r2(v)}`;

/** Seeded random-walk candles. All synthetic. */
function walk(seed: number, n: number, start: number, vol: number, drift: number): Candle[] {
  const rng = mulberry32(seed);
  const out: Candle[] = [];
  let p = start;
  for (let i = 0; i < n; i++) {
    const o = p;
    const c = o + drift + randn(rng) * vol;
    const h = Math.max(o, c) + uniform(rng, 0.1, 0.9) * vol * 0.6;
    const l = Math.min(o, c) - uniform(rng, 0.1, 0.9) * vol * 0.6;
    out.push({ o: r2(o), h: r2(h), l: r2(l), c: r2(c) });
    p = c;
  }
  return out;
}

/** Closing prices that pass exactly through the pivots in `wps`, with small seeded wiggles in between. */
function wpCloses(wps: number[], steps: number, seed: number, noise: number): number[] {
  const rng = mulberry32(seed);
  const out: number[] = [wps[0]];
  for (let k = 0; k < wps.length - 1; k++) {
    const a = wps[k];
    const b = wps[k + 1];
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    for (let j = 1; j <= steps; j++) {
      const base = a + ((b - a) * j) / steps;
      const v = j === steps ? b : Math.min(hi, Math.max(lo, base + uniform(rng, -noise, noise)));
      out.push(r2(v));
    }
  }
  return out;
}

function barsFrom(closes: number[], seed: number, wick: number): Candle[] {
  const rng = mulberry32(seed);
  return closes.map((c, i) => {
    const o = i === 0 ? c : closes[i - 1];
    const h = Math.max(o, c) + uniform(rng, 0.1, wick);
    const l = Math.min(o, c) - uniform(rng, 0.1, wick);
    return { o, h: r2(h), l: r2(l), c };
  });
}

function Glyph({ x, w, k, sy, mode }: { x: number; w: number; k: Candle; sy: (v: number) => number; mode: "candle" | "ohlc" }) {
  const col = k.c >= k.o ? C.green : C.red;
  if (mode === "ohlc") {
    return (
      <g stroke={col} strokeWidth={2} strokeLinecap="round">
        <line x1={x} x2={x} y1={sy(k.h)} y2={sy(k.l)} />
        <line x1={rd(x - w / 2)} x2={x} y1={sy(k.o)} y2={sy(k.o)} />
        <line x1={x} x2={rd(x + w / 2)} y1={sy(k.c)} y2={sy(k.c)} />
      </g>
    );
  }
  const top = Math.min(sy(k.o), sy(k.c));
  const hgt = Math.max(1.5, Math.abs(sy(k.o) - sy(k.c)));
  return (
    <g>
      <line x1={x} x2={x} y1={sy(k.h)} y2={sy(k.l)} stroke={col} strokeWidth={1.5} />
      <rect x={rd(x - w / 2)} y={top} width={rd(w)} height={rd(hgt)} fill={col} stroke={col} rx={1} />
    </g>
  );
}

/* ---------------------------------------------------------------- figure 1 */

const TYPE_DATA = walk(7, 30, 100, 1.7, 0.2);

type Col = { dir: 1 | -1; lo: number; hi: number };
function pointFigure(closes: number[], box: number): Col[] {
  const bx = closes.map((c) => Math.floor(c / box));
  const cols: Col[] = [];
  const cur = bx[0];
  for (let i = 1; i < bx.length; i++) {
    const b = bx[i];
    const last = cols[cols.length - 1];
    if (!last) {
      if (b > cur) cols.push({ dir: 1, lo: cur, hi: b });
      else if (b < cur) cols.push({ dir: -1, lo: b, hi: cur });
    } else if (last.dir === 1) {
      if (b > last.hi) last.hi = b;
      else if (b <= last.hi - 3) cols.push({ dir: -1, lo: b, hi: last.hi - 1 });
    } else if (b < last.lo) last.lo = b;
    else if (b >= last.lo + 3) cols.push({ dir: 1, lo: last.lo + 1, hi: b });
  }
  return cols;
}

/** Chart width on phones: close to the real width there, so labels keep their size. */
const PHONE_W = 350;

export function ChartTypesFigure() {
  const [mode, setMode] = useState<"line" | "ohlc" | "candle" | "pf">("candle");
  const [hover, setHover] = useState(29);
  const [box, setBox] = useState(2);
  const W = usePhone() ? PHONE_W : 640;
  const H = 300;
  const L = 46;
  const R = W - 10;
  const T = 14;
  const B = 284;
  const n = TYPE_DATA.length;
  const lo = Math.floor(Math.min(...TYPE_DATA.map((k) => k.l)) - 1);
  const hi = Math.ceil(Math.max(...TYPE_DATA.map((k) => k.h)) + 1);
  const sy = (v: number) => rd(B - ((v - lo) / (hi - lo)) * (B - T));
  const step = (R - L) / n;
  const sx = (i: number) => rd(L + (i + 0.5) * step);
  const ticks = [0, 1, 2, 3, 4].map((t) => lo + ((hi - lo) * t) / 4);
  const k = TYPE_DATA[hover];
  const cols = useMemo(() => pointFigure(TYPE_DATA.map((d) => d.c), box), [box]);

  let pf: ReactNode = null;
  if (mode === "pf") {
    const rowLo = Math.min(...cols.map((c) => c.lo));
    const rowHi = Math.max(...cols.map((c) => c.hi));
    const rows = rowHi - rowLo + 1;
    const rh = (B - T) / rows;
    const cw = Math.min(26, (R - L) / Math.max(cols.length, 1));
    const fs = Math.max(8, Math.min(16, Math.min(rh, cw) * 0.95));
    const marks: ReactNode[] = [];
    cols.forEach((col, j) => {
      for (let b = col.lo; b <= col.hi; b++) {
        marks.push(
          <text key={`${j}-${b}`} x={rd(L + (j + 0.5) * cw)} y={rd(B - (b - rowLo + 0.5) * rh + fs * 0.35)} textAnchor="middle" fontSize={fs} fontWeight={700} fill={col.dir === 1 ? C.green : C.red}>
            {col.dir === 1 ? "X" : "O"}
          </text>,
        );
      }
    });
    pf = (
      <g>
        {Array.from({ length: rows }, (_, r) => (
          <g key={r}>
            <line x1={L} x2={R} y1={rd(B - (r + 1) * rh)} y2={rd(B - (r + 1) * rh)} stroke={C.grid} strokeWidth={0.5} />
            {(rows <= 14 || r % 2 === 0) && (
              <text x={L - 6} y={rd(B - (r + 0.5) * rh + 3)} textAnchor="end" fontSize={10} fill={C.muted}>
                {(rowLo + r) * box}
              </text>
            )}
          </g>
        ))}
        {marks}
      </g>
    );
  }

  const info: Record<typeof mode, string> = {
    line: "A line chart joins closing prices only. It is the cleanest picture of direction, but the open, high and low of each day are thrown away.",
    ohlc: "Each bar is a vertical line from the low to the high. The tick on the left is the open, the tick on the right is the close. The bar shows range and volatility.",
    candle: "Same four numbers as the bar, drawn as a body (open to close) plus thin shadows (to the high and low). Green means close above open, red means close below open.",
    pf: "Point & figure ignores time and volume. A column of X means price is rising, a column of O means it is falling, and a new column starts only after a reversal of three boxes.",
  };

  return (
    <Figure title="One price series, four chart types" caption="Thirty days of synthetic prices for a fictional stock. Switch the chart type, then touch a candle or bar to read its open, high, low and close." controls={
      <ControlGrid cols={2}>
        <Segmented label="Chart type" options={[{ value: "line", label: "Line" }, { value: "ohlc", label: "OHLC bar" }, { value: "candle", label: "Candlestick" }, { value: "pf", label: "Point & figure" }]} value={mode} onChange={(v) => setMode(v as typeof mode)} />
        {mode === "pf" ? <Slider label="Box size (₹)" value={box} onChange={setBox} min={1} max={4} step={1} /> : <div />}
      </ControlGrid>
    }>
      <svg viewBox={`0 0 ${W} ${H}`} className="pi-plot h-auto w-full" style={{ ["--phone" as string]: `${PHONE_W} / ${H}` }} role="img" aria-label="Synthetic price series drawn as the chosen chart type">
        {mode !== "pf" &&
          ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={R} y1={sy(t)} y2={sy(t)} stroke={C.grid} strokeWidth={0.5} />
              <text x={L - 6} y={rd(sy(t) + 3)} textAnchor="end" fontSize={10} fill={C.muted}>{Math.round(t)}</text>
            </g>
          ))}
        {mode === "line" && (
          <polyline points={TYPE_DATA.map((d, i) => `${sx(i)},${sy(d.c)}`).join(" ")} fill="none" stroke={C.blue} strokeWidth={2.5} strokeLinejoin="round" />
        )}
        {mode === "line" && TYPE_DATA.map((d, i) => <circle key={i} cx={sx(i)} cy={sy(d.c)} r={i === hover ? 5 : 2.5} fill={C.blue} />)}
        {(mode === "ohlc" || mode === "candle") && TYPE_DATA.map((d, i) => <Glyph key={i} x={sx(i)} w={rd(step * 0.6)} k={d} sy={sy} mode={mode} />)}
        {mode !== "pf" && (
          <rect x={rd(sx(hover) - step / 2)} y={T} width={rd(step)} height={B - T} fill={C.blue} opacity={0.12} />
        )}
        {mode !== "pf" &&
          TYPE_DATA.map((_, i) => (
            <rect key={i} x={rd(sx(i) - step / 2)} y={T} width={rd(step)} height={B - T} fill="transparent" onPointerEnter={() => setHover(i)} onClick={() => setHover(i)} style={{ cursor: "pointer" }} />
          ))}
        {pf}
      </svg>
      {mode === "pf" ? (
        <Readouts cols={3}>
          <Readout label="Box size" value={money(box)} sub="one X or O" />
          <Readout label="Columns" value={cols.length} sub="each column = one swing" />
          <Readout label="Reversal" value="3 boxes" sub="the usual setting" />
        </Readouts>
      ) : (
        <Readouts cols={5}>
          <Readout label="Open" value={r2(k.o)} />
          <Readout label="High" value={r2(k.h)} />
          <Readout label="Low" value={r2(k.l)} />
          <Readout label="Close" value={r2(k.c)} color={k.c >= k.o ? C.green : C.red} />
          <Readout label="Range (H − L)" value={r2(k.h - k.l)} sub={k.c >= k.o ? "up day" : "down day"} />
        </Readouts>
      )}
      <Narration>{info[mode]}</Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- figure 2 */

function nameCandle(o: number, h: number, l: number, c: number, prior: "down" | "up"): { name: string; note: string } {
  const range = h - l;
  const body = Math.abs(c - o);
  const upper = h - Math.max(o, c);
  const lower = Math.min(o, c) - l;
  const dir = c > o ? "Bullish" : c < o ? "Bearish" : "Neutral";
  if (range < 0.5) return { name: "Flat bar", note: "There is almost no range, so there is nothing to read." };
  if (body <= 0.1 * range) return { name: "Doji", note: "Open and close are almost equal: buyers and sellers fought to a draw. It signals indecision." };
  if (body >= 0.9 * range) return { name: `${dir} marubozu`, note: "A body with almost no shadows: one side controlled the whole session." };
  if (lower >= 2 * body && upper <= 0.1 * range) {
    return prior === "down"
      ? { name: "Hammer", note: "After a fall: sellers pushed price down, buyers pulled it back near the open. A bullish warning that needs a rising next candle." }
      : { name: "Hanging man", note: "After a rise: the same shape warns of a top, but only if the next candle closes lower." };
  }
  if (upper >= 2 * body && lower <= 0.1 * range) {
    return prior === "up"
      ? { name: "Shooting star", note: "After a rise: buyers pushed price up but sellers rejected it. A bearish warning (not defined in the workbook)." }
      : { name: "Inverted hammer", note: "After a fall: the same shape, a possible bullish warning (not defined in the workbook)." };
  }
  if (body <= 0.3 * range) return { name: "Spinning top", note: "A small body with shadows on both sides: a tug of war with no winner (not defined in the workbook)." };
  return { name: `${dir} candle`, note: `A plain ${dir.toLowerCase()} candle: close ${c > o ? "above" : "below"} open, with a body that is a sizeable part of the range.` };
}

const PRESETS: { label: string; o: number; h: number; l: number; c: number }[] = [
  { label: "Hammer shape", o: 100, h: 101.2, l: 93, c: 101 },
  { label: "Shooting-star shape", o: 100, h: 107, l: 98.8, c: 99 },
  { label: "Doji", o: 100, h: 104, l: 96, c: 100.2 },
  { label: "Marubozu", o: 95, h: 105, l: 95, c: 105 },
  { label: "Spinning top", o: 99, h: 105, l: 95, c: 101 },
  { label: "Big bullish", o: 96, h: 106, l: 94, c: 104 },
];

export function CandleBuilderFigure() {
  const [o, setO] = useState(100);
  const [c, setC] = useState(101);
  const [h, setH] = useState(101.2);
  const [l, setL] = useState(93);
  const [prior, setPrior] = useState<"down" | "up">("down");
  const hh = Math.max(h, o, c);
  const ll = Math.min(l, o, c);
  const res = nameCandle(o, hh, ll, c, prior);
  const lo = 78;
  const hi = 122;
  const sy = (v: number) => rd(200 - ((v - lo) / (hi - lo)) * 190);
  const k: Candle = { o, h: hh, l: ll, c };
  const body = Math.abs(c - o);
  return (
    <Figure title="Build a candle and name it" caption="Move the four prices. The candle redraws and the name updates. If you set the high or low inside the body, the drawing stretches it to fit." layout="side" controls={
      <>
        <ControlGrid cols={1}>
          <Slider label="Open" value={o} onChange={setO} min={80} max={120} step={0.5} format={(v) => String(v)} />
          <Slider label="High" value={h} onChange={setH} min={80} max={120} step={0.5} format={(v) => String(v)} />
          <Slider label="Low" value={l} onChange={setL} min={80} max={120} step={0.5} format={(v) => String(v)} />
          <Slider label="Close" value={c} onChange={setC} min={80} max={120} step={0.5} format={(v) => String(v)} />
          <Segmented label="Trend before this candle" options={[{ value: "down", label: "Falling" }, { value: "up", label: "Rising" }]} value={prior} onChange={(v) => setPrior(v as "down" | "up")} />
        </ControlGrid>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <Button key={p.label} variant="secondary" size="sm" onClick={() => { setO(p.o); setH(p.h); setL(p.l); setC(p.c); }}>
              {p.label}
            </Button>
          ))}
        </div>
      </>
    }>
      <svg viewBox="0 0 260 210" className="mx-auto h-auto w-full max-w-xs" role="img" aria-label={`Candle named ${res.name}`}>
        {[80, 90, 100, 110, 120].map((t) => (
          <g key={t}>
            <line x1={30} x2={250} y1={sy(t)} y2={sy(t)} stroke={C.grid} strokeWidth={0.5} />
            <text x={26} y={rd(sy(t) + 3)} textAnchor="end" fontSize={10} fill={C.muted}>{t}</text>
          </g>
        ))}
        <Glyph x={140} w={44} k={k} sy={sy} mode="candle" />
        <text x={190} y={sy(hh)} fontSize={10} fill={C.muted}>High {r2(hh)}</text>
        <text x={190} y={rd(Math.max(sy(ll), sy(hh) + 12))} fontSize={10} fill={C.muted}>Low {r2(ll)}</text>
      </svg>
      <Readouts cols={3}>
        <Readout label="Name" value={res.name} color={c >= o ? C.green : C.red} />
        <Readout label="Body" value={r2(body)} sub="|close − open|" />
        <Readout label="Upper / lower shadow" value={`${r2(hh - Math.max(o, c))} / ${r2(Math.min(o, c) - ll)}`} />
      </Readouts>
      <Narration>{res.note}</Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- figure 3 */

type ScenKey = "up" | "down" | "side" | "cycle";
type Swing = { k: number; idx: number; price: number; type: "H" | "L"; label: string; word: string };
const STEPS = 8;
const TOL = 0.012;

function buildScen(wps: number[], seed: number) {
  const closes = wpCloses(wps, STEPS, seed, 0.35);
  const swings: Swing[] = [];
  const lastOf: { H: number | null; L: number | null } = { H: null, L: null };
  for (let k = 1; k < wps.length - 1; k++) {
    const p = wps[k];
    const type: "H" | "L" = p > wps[k - 1] && p > wps[k + 1] ? "H" : "L";
    const prev = lastOf[type];
    let label = "";
    let word = "first " + (type === "H" ? "swing high: nothing to compare yet" : "swing low: nothing to compare yet");
    if (prev !== null) {
      const ratio = p / prev - 1;
      if (Math.abs(ratio) <= TOL) {
        label = type === "H" ? "EH" : "EL";
        word = type === "H" ? "equal high (about the same as the last high)" : "equal low (about the same as the last low)";
      } else if (ratio > 0) {
        label = type === "H" ? "HH" : "HL";
        word = type === "H" ? "higher high" : "higher low";
      } else {
        label = type === "H" ? "LH" : "LL";
        word = type === "H" ? "lower high" : "lower low";
      }
    }
    lastOf[type] = p;
    swings.push({ k, idx: k * STEPS, price: p, type, label, word });
  }
  return { closes, swings };
}

const SCEN: Record<ScenKey, { label: string; wps: number[]; seed: number }> = {
  up: { label: "Uptrend", wps: [100, 112, 105, 121, 112, 130, 121, 140, 133], seed: 3 },
  down: { label: "Downtrend", wps: [140, 128, 135, 118, 126, 108, 116, 98, 104], seed: 4 },
  side: { label: "Sideways", wps: [100, 112, 102, 111, 101, 112, 102, 111, 104], seed: 5 },
  cycle: { label: "Full cycle", wps: [80, 86, 81, 87, 83, 97, 91, 108, 102, 120, 114, 130, 122, 129, 121, 128, 119, 123, 108, 113, 96, 101, 85], seed: 6 },
};
const BUILT = {
  up: buildScen(SCEN.up.wps, SCEN.up.seed),
  down: buildScen(SCEN.down.wps, SCEN.down.seed),
  side: buildScen(SCEN.side.wps, SCEN.side.seed),
  cycle: buildScen(SCEN.cycle.wps, SCEN.cycle.seed),
};

const PHASES = [
  { name: "Accumulation", from: 0, to: 4, color: C.violet },
  { name: "Public participation", from: 4, to: 11, color: C.green },
  { name: "Distribution", from: 11, to: 16, color: C.orange },
  { name: "Bear market", from: 16, to: 22, color: C.red },
];

function structure(swings: Swing[]): string {
  const cmp = swings.filter((s) => s.label !== "").slice(-4);
  if (cmp.length < 2) return "Too early to call";
  const up = cmp.filter((s) => s.label === "HH" || s.label === "HL").length;
  const down = cmp.filter((s) => s.label === "LH" || s.label === "LL").length;
  if (up - down >= 2) return "Uptrend";
  if (down - up >= 2) return "Downtrend";
  return "Sideways / unclear";
}

function TrendBody({ sc, showPhases }: { sc: ScenKey; showPhases: boolean }) {
  const data = BUILT[sc];
  const wps = SCEN[sc].wps;
  const st = useStepper(data.swings.length);
  const shown = data.swings.slice(0, st.i + 1);
  const cur = data.swings[st.i];
  const W = usePhone() ? PHONE_W : 640;
  const H = 280;
  const L = 40;
  const R = W - 10;
  const T = 16;
  const B = 262;
  const lo = Math.floor(Math.min(...wps) - 4);
  const hi = Math.ceil(Math.max(...wps) + 6);
  const n = data.closes.length;
  const sx = (i: number) => rd(L + (i / (n - 1)) * (R - L));
  const sy = (v: number) => rd(B - ((v - lo) / (hi - lo)) * (B - T));
  const verdict = structure(shown);
  const phase = sc === "cycle" ? PHASES.find((p) => cur.k > p.from && cur.k <= p.to) : undefined;
  const upto = cur.idx;
  const colorFor = (lab: string) => (lab === "HH" || lab === "HL" ? C.green : lab === "LH" || lab === "LL" ? C.red : C.muted);
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="pi-plot h-auto w-full" style={{ ["--phone" as string]: `${PHONE_W} / ${H}` }} role="img" aria-label="Synthetic price series with swing highs and lows marked">
        {sc === "cycle" && showPhases && PHASES.map((p) => (
          <g key={p.name}>
            <rect x={sx(p.from * STEPS)} y={T} width={rd(sx(p.to * STEPS) - sx(p.from * STEPS))} height={B - T} fill={p.color} opacity={0.12} />
            <text x={rd((sx(p.from * STEPS) + sx(p.to * STEPS)) / 2)} y={T + 12} textAnchor="middle" fontSize={10} fill={p.color} fontWeight={700}>{p.name}</text>
          </g>
        ))}
        <polyline points={data.closes.map((v, i) => `${sx(i)},${sy(v)}`).join(" ")} fill="none" stroke={C.faint} strokeWidth={1.5} />
        <polyline points={data.closes.slice(0, upto + 1).map((v, i) => `${sx(i)},${sy(v)}`).join(" ")} fill="none" stroke={C.blue} strokeWidth={2.5} strokeLinejoin="round" />
        {shown.map((s) => (
          <g key={s.k}>
            <circle cx={sx(s.idx)} cy={sy(s.price)} r={s.k === cur.k ? 6 : 4} fill={s.type === "H" ? C.magenta : C.aqua} stroke="#fff" strokeWidth={1} />
            {s.label && (
              <text x={sx(s.idx)} y={rd(sy(s.price) + (s.type === "H" ? -10 : 18))} textAnchor="middle" fontSize={11} fontWeight={700} fill={colorFor(s.label)}>{s.label}</text>
            )}
          </g>
        ))}
      </svg>
      <StepControls stepper={st} label="Swing" />
      <Readouts cols={sc === "cycle" ? 4 : 3}>
        <Readout label="This swing" value={`${cur.type === "H" ? "High" : "Low"} ${money(cur.price)}`} />
        <Readout label="Compared with the last one" value={cur.label || "none yet"} color={colorFor(cur.label)} sub={cur.word} />
        <Readout label="Structure so far" value={verdict} color={verdict === "Uptrend" ? C.green : verdict === "Downtrend" ? C.red : C.muted} />
        {sc === "cycle" && <Readout label="Dow phase" value={phase ? phase.name : "-"} sub="shade shows the answer" />}
      </Readouts>
      <Narration>
        HH = higher high, HL = higher low, LH = lower high, LL = lower low, EH / EL = about equal (within 1.2%). The call uses the last four comparisons: an uptrend needs
        higher highs and higher lows to outnumber the lower ones by two or more, and the reverse for a downtrend.
      </Narration>
    </>
  );
}

export function TrendReaderFigure() {
  const [sc, setSc] = useState<ScenKey>("up");
  const [showPhases, setShowPhases] = useState(false);
  return (
    <Figure title="Read the trend swing by swing" caption="Step through the swing highs and lows of a synthetic chart. Each swing is compared with the previous one of its own kind. Pick Full cycle to see Dow's three phases." controls={
      <ControlGrid cols={2}>
        <Segmented label="Chart" options={(Object.keys(SCEN) as ScenKey[]).map((k) => ({ value: k, label: SCEN[k].label }))} value={sc} onChange={(v) => setSc(v as ScenKey)} />
        <Toggle label="Shade the Dow phases (full cycle only)" checked={showPhases} onChange={setShowPhases} />
      </ControlGrid>
    }>
      <TrendBody key={sc} sc={sc} showPhases={showPhases} />
    </Figure>
  );
}

/* ---------------------------------------------------------------- figure 4 */

function ctx(dir: "down" | "up", ref: number): Candle[] {
  const out: Candle[] = [];
  for (let j = 0; j < 4; j++) {
    if (dir === "down") {
      const o = ref + 11 - j * 2.5;
      out.push({ o, c: o - 2.5, h: o + 0.5, l: o - 3 });
    } else {
      const o = ref - 11 + j * 2.5;
      out.push({ o, c: o + 2.5, h: o + 3, l: o - 0.5 });
    }
  }
  return out;
}

type Chk = [string, boolean];
type PatternDef = {
  key: string;
  label: string;
  bias: string;
  trend: "down" | "up";
  ref: number;
  slider: { label: string; min: number; max: number; def: number };
  confirm?: string;
  build: (x: number) => Candle[];
  checks: (x: number) => Chk[];
};
const bk = (o: number, c: number, h?: number, l?: number): Candle => ({ o, c, h: h ?? Math.max(o, c) + 0.5, l: l ?? Math.min(o, c) - 0.5 });

const PATTERNS: PatternDef[] = [
  {
    key: "be", label: "Bullish engulfing", bias: "Bullish reversal after a fall", trend: "down", ref: 100,
    slider: { label: "Close of the green candle", min: 94, max: 104, def: 99 },
    build: (x) => [bk(100, 97, 100.5, 96.5), bk(96, x)],
    checks: (x) => [["First candle is red (down day)", true], ["Second candle is green", x > 96], ["Second body completely covers the first body (closes at or above 100)", x >= 100], ["Comes after four or more red candles", true]],
  },
  {
    key: "se", label: "Bearish engulfing", bias: "Bearish reversal after a rise", trend: "up", ref: 100,
    slider: { label: "Close of the red candle", min: 95, max: 104, def: 101 },
    build: (x) => [bk(100, 103, 103.5, 99.5), bk(104, x)],
    checks: (x) => [["First candle is green (up day)", true], ["Second candle is red", x < 104], ["Second body completely covers the first body (closes at or below 100)", x <= 100]],
  },
  {
    key: "dc", label: "Dark cloud cover", bias: "Bearish reversal near the top of a range", trend: "up", ref: 100,
    slider: { label: "Close of the second candle", min: 98, max: 109, def: 105 },
    build: (x) => [bk(100, 106, 106.5, 99.5), bk(108, x, 108.5)],
    checks: (x) => [["First candle is bullish", true], ["Second candle gaps up (opens at 108, above the first close of 106)", true], ["Second candle is bearish", x < 108], ["Closes below the midpoint of the first body (below 103)", x < 103]],
  },
  {
    key: "pp", label: "Piercing pattern", bias: "Bullish reversal near the bottom of a range", trend: "down", ref: 106,
    slider: { label: "Close of the green candle", min: 97, max: 108, def: 101 },
    build: (x) => [bk(106, 100, 106.5, 99.5), bk(98, x)],
    checks: (x) => [["First candle is red", true], ["Green candle opens with a gap below the red close (98 vs 100)", true], ["Second candle is green", x > 98], ["Its body covers at least half the red body (closes at or above 103)", x >= 103]],
  },
  {
    key: "ha", label: "Hammer", bias: "Bullish warning after a fall", trend: "down", ref: 100,
    slider: { label: "Close of the candle", min: 96, max: 106, def: 101 }, confirm: "Next candle closes higher",
    build: (x) => [bk(100, x, Math.max(100, x) + 0.3, 92)],
    checks: (x) => {
      const body = Math.abs(x - 100);
      const lower = Math.min(100, x) - 92;
      const range = Math.max(100, x) + 0.3 - 92;
      return [["Small real body: close is near the open", body <= 4], ["Lower shadow at least twice the body", lower >= 2 * body], ["Little or no upper shadow", 0.3 <= 0.1 * range], ["Comes after a price decline", true]];
    },
  },
  {
    key: "hm", label: "Hanging man", bias: "Bearish warning after a rise", trend: "up", ref: 100,
    slider: { label: "Close of the candle", min: 96, max: 106, def: 101 }, confirm: "Next candle closes lower",
    build: (x) => [bk(100, x, Math.max(100, x) + 0.3, 92)],
    checks: (x) => {
      const body = Math.abs(x - 100);
      const lower = Math.min(100, x) - 92;
      const range = Math.max(100, x) + 0.3 - 92;
      return [["Small real body: close is near the open", body <= 4], ["Lower shadow at least twice the body", lower >= 2 * body], ["Little or no upper shadow", 0.3 <= 0.1 * range], ["Comes after a price advance", true]];
    },
  },
  {
    key: "ms", label: "Morning star", bias: "Bullish reversal, three candles", trend: "down", ref: 110,
    slider: { label: "Close of the third (green) candle", min: 99, max: 112, def: 102 },
    build: (x) => [bk(110, 100, 110.5, 99.5), bk(98.5, 99, 101.5, 96), bk(99.5, x, Math.max(99.5, x) + 0.5, 99)],
    checks: (x) => [["First candle is tall and red", true], ["Middle candle has a short body and long wicks (indecision)", true], ["Third candle is green", x > 99.5], ["Third candle closes at or above the middle of the first body (105)", x >= 105]],
  },
  {
    key: "es", label: "Evening star", bias: "Bearish reversal, three candles", trend: "up", ref: 100,
    slider: { label: "Close of the third (red) candle", min: 98, max: 111, def: 108 },
    build: (x) => [bk(100, 110, 110.5, 99.5), bk(111.5, 111, 114, 110.5), bk(110.5, x, 111, Math.min(110.5, x) - 0.5)],
    checks: (x) => [["First candle is tall and green, inside an uptrend", true], ["Middle candle is small and closes above the first candle", true], ["Third candle opens below the middle candle (110.5 vs 111)", true], ["Third candle is red", x < 110.5], ["It closes near the centre of the first body (within 2.5 of 105)", Math.abs(x - 105) <= 2.5]],
  },
];

function CandlePatternBody({ pk }: { pk: string }) {
  const def = PATTERNS.find((p) => p.key === pk) ?? PATTERNS[0];
  const [x, setX] = useState(def.slider.def);
  const [conf, setConf] = useState(false);
  const pat = def.build(x);
  const before = ctx(def.trend, def.ref);
  const lastC = pat[pat.length - 1].c;
  const wantUp = def.key === "ha";
  const next: Candle[] = def.confirm
    ? [conf === wantUp ? bk(lastC, lastC + 3.5) : bk(lastC, lastC - 3.5)]
    : [];
  const all = [...before, ...pat, ...next];
  const lo = Math.floor(Math.min(...all.map((k) => k.l)) - 2);
  const hi = Math.ceil(Math.max(...all.map((k) => k.h)) + 2);
  const W = usePhone() ? PHONE_W : 480;
  const T = 12;
  const B = 190;
  const sy = (v: number) => rd(B - ((v - lo) / (hi - lo)) * (B - T));
  const step = W / (all.length + 1);
  const checks = def.checks(x);
  const okAll = checks.every((c) => c[1]);
  const confirmed = !def.confirm || conf;
  return (
    <>
      <Slider label={def.slider.label} value={x} onChange={setX} min={def.slider.min} max={def.slider.max} step={0.5} format={(v) => String(v)} />
      {def.confirm && <Toggle label={`${def.confirm} (confirmation)`} checked={conf} onChange={setConf} />}
      <svg viewBox={`0 0 ${W} 200`} className="pi-plot h-auto w-full" style={{ ["--phone" as string]: `${PHONE_W} / ${200}` }} role="img" aria-label={`${def.label} drawn from synthetic candles`}>
        {all.map((k, i) => {
          const inPat = i >= before.length && i < before.length + pat.length;
          return (
            <g key={i}>
              {inPat && <rect x={rd((i + 1) * step - step * 0.45)} y={T - 4} width={rd(step * 0.9)} height={B - T + 8} fill={C.yellow} opacity={0.18} />}
              <Glyph x={rd((i + 1) * step)} w={rd(step * 0.5)} k={k} sy={sy} mode="candle" />
            </g>
          );
        })}
      </svg>
      <ul className="mt-1 space-y-1 text-sm">
        {checks.map((c, i) => (
          <li key={i} style={{ color: c[1] ? C.green : C.red }}>
            {c[1] ? "✓ " : "✗ "}
            {c[0]}
          </li>
        ))}
      </ul>
      <Readouts cols={2}>
        <Readout label="Pattern" value={okAll ? "Valid shape" : "Not a valid pattern"} color={okAll ? C.green : C.red} sub={def.bias} />
        <Readout label="Signal status" value={!okAll ? "No signal" : confirmed ? "Confirmed" : "Warning only"} color={okAll && confirmed ? C.green : C.muted} sub={def.confirm ? (conf ? "next candle did what was needed" : "wait for the next candle") : "pattern complete"} />
      </Readouts>
    </>
  );
}

/* triangles and flags */

type Cons = "asc" | "desc" | "sym" | "flag" | "pennant";
const CONS_LABEL: Record<Cons, string> = { asc: "Ascending triangle", desc: "Descending triangle", sym: "Symmetrical triangle", flag: "Flag", pennant: "Pennant" };

function consSeries(kind: Cons, h: number, up: boolean) {
  const base = 200;
  const N = 28; // bars inside the pattern
  const piv = 4; // bars between touches
  let upper: (i: number) => number;
  let lower: (i: number) => number;
  let pole = 0;
  const lead = kind === "flag" || kind === "pennant" ? 10 : 0;
  if (kind === "asc") {
    upper = () => base + h;
    lower = (i) => base + (h * i) / N;
  } else if (kind === "desc") {
    upper = (i) => base + h - (h * i) / N;
    lower = () => base;
  } else if (kind === "sym") {
    upper = (i) => base + h / 2 + h / 2 - ((h / 2) * i) / N;
    lower = (i) => base + ((h / 2) * i) / N;
  } else if (kind === "flag") {
    pole = 3 * h;
    upper = (i) => base + pole + h * 0.5 - (h * 0.25 * i) / N;
    lower = (i) => base + pole - h * 0.5 - (h * 0.25 * i) / N;
  } else {
    pole = 3 * h;
    upper = (i) => base + pole + h * 0.5 - (h * 0.3 * i) / N;
    lower = (i) => base + pole - h * 0.5 + (h * 0.3 * i) / N;
  }
  const rng = mulberry32(11);
  const closes: number[] = [];
  const vol: number[] = [];
  const bar = (v: number, vv: number) => { closes.push(r2(v)); vol.push(vv); };
  for (let i = 0; i < lead; i++) bar(base + (pole * (i + 1)) / lead, 1.3);
  const startIdx = closes.length;
  for (let i = 0; i <= N; i++) {
    const k = Math.floor(i / piv);
    const f = (i % piv) / piv;
    const a = k % 2 === 0 ? lower(k * piv) : upper(k * piv);
    const b = k % 2 === 0 ? upper((k + 1) * piv) : lower((k + 1) * piv);
    const v = a + (b - a) * f;
    bar(Math.min(upper(i), Math.max(lower(i), v + uniform(rng, -0.02, 0.02) * h)), r2(0.7 + uniform(rng, 0, 0.3) - i / (N * 4)));
  }
  const endIdx = closes.length - 1;
  const bp = up ? upper(N) : lower(N);
  const sign = up ? 1 : -1;
  for (let j = 1; j <= 6; j++) bar(bp + sign * (j * h) / 6, 1);
  return { closes, vol, startIdx, endIdx, upper, lower, N, bp, pole, lead };
}

function ConsolidationBody({ kind }: { kind: Cons }) {
  const [h, setH] = useState(20);
  const [up, setUp] = useState(true);
  const [vmult, setVmult] = useState(2);
  const forceUp = kind === "flag" || kind === "pennant" ? true : up;
  const d = consSeries(kind, h, forceUp);
  const n = d.closes.length;
  const lo = 200 - 6;
  const hi = Math.max(...d.closes) + h * 0.6 + (kind === "flag" || kind === "pennant" ? d.pole * 0.4 : 0);
  const W = usePhone() ? PHONE_W : 640;
  const T = 14;
  const B = 220;
  const L = 36;
  const R = W - 10;
  const sx = (i: number) => rd(L + (i / (n + 6)) * (R - L));
  const sy = (v: number) => rd(B - ((v - lo) / (hi - lo)) * (B - T));
  const width = d.upper(0) - d.lower(0);
  const target = kind === "flag" || kind === "pennant" ? d.bp + d.pole : d.bp + (forceUp ? 1 : -1) * h;
  const confirmed = vmult > 1;
  const barW = Math.min(6, rd(sx(1) - sx(0) - 1));
  const bIdx = d.endIdx + 1;
  const tl = (f: (i: number) => number) => `${sx(d.startIdx)},${sy(f(0))} ${sx(d.endIdx)},${sy(f(d.N))}`;
  return (
    <>
      <ControlGrid cols={2}>
        <Slider label={kind === "flag" || kind === "pennant" ? "Flag height (₹); the pole is 3× this" : "Height at the widest point (₹)"} value={h} onChange={setH} min={8} max={36} step={2} />
        <Slider label="Volume on the breakout bar (× its recent average)" value={vmult} onChange={setVmult} min={0.5} max={3} step={0.5} format={(v) => `${v}×`} />
      </ControlGrid>
      {kind !== "flag" && kind !== "pennant" && <Toggle label="Breakout upward (off = breakdown through the lower line)" checked={up} onChange={setUp} />}
      <svg viewBox={`0 0 ${W} 250`} className="pi-plot h-auto w-full" style={{ ["--phone" as string]: `${PHONE_W} / ${250}` }} role="img" aria-label={`${CONS_LABEL[kind]} drawn from synthetic prices`}>
        <polyline points={d.closes.map((v, i) => `${sx(i)},${sy(v)}`).join(" ")} fill="none" stroke={C.blue} strokeWidth={2.2} strokeLinejoin="round" />
        <polyline points={tl(d.upper)} fill="none" stroke={C.magenta} strokeWidth={1.6} strokeDasharray="6 4" />
        <polyline points={tl(d.lower)} fill="none" stroke={C.aqua} strokeWidth={1.6} strokeDasharray="6 4" />
        <line x1={sx(d.endIdx)} x2={sx(n + 5)} y1={sy(target)} y2={sy(target)} stroke={C.orange} strokeWidth={1.6} strokeDasharray="2 3" />
        <text x={sx(n + 5)} y={rd(sy(target) - 4)} textAnchor="end" fontSize={11} fill={C.orange} fontWeight={700}>target {money(target)}</text>
        <circle cx={sx(bIdx)} cy={sy(d.closes[bIdx] ?? d.bp)} r={5} fill={C.orange} />
        {d.pole > 0 && <text x={sx(Math.floor(d.lead / 2))} y={rd(sy(d.closes[Math.floor(d.lead / 2)]) - 14)} fontSize={11} fill={C.muted}>flagpole</text>}
        {d.closes.map((_, i) => (
          <rect key={i} x={rd(sx(i) - barW / 2)} y={rd(244 - 20 * (i === bIdx ? Math.min(vmult, 3) * 0.9 : d.vol[i] * 0.9))} width={barW} height={rd(20 * (i === bIdx ? Math.min(vmult, 3) * 0.9 : d.vol[i] * 0.9))} fill={i === bIdx ? (confirmed ? C.green : C.red) : C.faint} opacity={0.8} />
        ))}
        <line x1={L} x2={R} y1={244} y2={244} stroke={C.grid} />
      </svg>
      <Readouts cols={3}>
        <Readout label={kind === "flag" || kind === "pennant" ? "Flag height" : "Height at thickest point"} value={money(kind === "flag" || kind === "pennant" ? h : width)} />
        <Readout label="Breakout point" value={money(d.bp)} sub={forceUp ? "above the upper line" : "below the lower line"} />
        <Readout label={kind === "flag" || kind === "pennant" ? "Rule-of-thumb target" : "Workbook target"} value={money(target)} color={C.orange} sub={kind === "flag" || kind === "pennant" ? "breakout + pole (common practice, not given in the workbook)" : "breakout point ± height"} />
      </Readouts>
      <Narration>
        {confirmed ? "Breakout volume is above its recent average, so the move is more credible." : "Breakout volume is at or below average, so treat the move with suspicion: it may be a false breakout."}{" "}
        {kind === "asc" && "Ascending triangle: flat resistance on top, higher lows underneath. Normally a bullish continuation in an uptrend."}
        {kind === "desc" && "Descending triangle: flat support underneath, lower highs on top. Normally a bearish continuation in a downtrend."}
        {kind === "sym" && "Symmetrical triangle: highs fall and lows rise towards a point. Price must eventually break out up (new bullish trend) or down (new bearish trend)."}
        {kind === "flag" && "Flag: a sharp rally (the flagpole), then a short sideways or slightly lower rectangle. Traders watch for a break above the upper line."}
        {kind === "pennant" && "Pennant: the same idea as a flag, but the pause is a small triangle instead of a rectangle."}
      </Narration>
    </>
  );
}

export function PatternGalleryFigure() {
  const [fam, setFam] = useState<"candle" | "cons">("candle");
  const [pk, setPk] = useState("be");
  const [ck, setCk] = useState<Cons>("asc");
  return (
    <Figure title="Pattern gallery: build it, break it, measure it" caption="Candlestick patterns: drag the last candle's close and watch the rules switch between met and failed. Consolidation patterns: change the height and the breakout volume to see the target move." controls={
      <ControlGrid cols={1}>
        <Segmented label="Family" options={[{ value: "candle", label: "Candlestick reversals" }, { value: "cons", label: "Triangles, flags & pennants" }]} value={fam} onChange={(v) => setFam(v as "candle" | "cons")} />
        {fam === "candle" ? (
          <Segmented label="Pattern" options={PATTERNS.map((p) => ({ value: p.key, label: p.label }))} value={pk} onChange={(v) => setPk(String(v))} />
        ) : (
          <Segmented label="Pattern" options={(Object.keys(CONS_LABEL) as Cons[]).map((k) => ({ value: k, label: CONS_LABEL[k] }))} value={ck} onChange={(v) => setCk(v as Cons)} />
        )}
      </ControlGrid>
    }>
      {fam === "candle" ? <CandlePatternBody key={pk} pk={pk} /> : <ConsolidationBody key={ck} kind={ck} />}
    </Figure>
  );
}

/* ---------------------------------------------------------------- figure 5 */

const BARS_H = barsFrom(wpCloses([92, 99, 92.5, 99.3, 92, 99.4, 95, 104, 100.4, 111], 6, 21, 0.4), 22, 0.5);
const BARS_T = barsFrom(wpCloses([100, 110, 104, 114, 108, 118, 112, 122, 106], 8, 31, 0.4), 32, 0.5);
const TOLH = 1;

function levelStats(bars: Candle[], lvl: number, tol: number) {
  let last: "above" | "below" | "none" = "none";
  let prevTouch = false;
  const res: number[] = [];
  const sup: number[] = [];
  let breakUp: number | null = null;
  let breakDown: number | null = null;
  let flips = 0;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const side = b.c > lvl + tol ? "above" : b.c < lvl - tol ? "below" : "in";
    const rTouch = b.h >= lvl - tol && side !== "above" && last === "below";
    const sTouch = b.l <= lvl + tol && side !== "below" && last === "above";
    if ((rTouch || sTouch) && !prevTouch) (rTouch ? res : sup).push(i);
    prevTouch = rTouch || sTouch;
    if (side === "above" && last === "below" && breakUp === null) breakUp = i;
    if (side === "below" && last === "above" && breakDown === null) breakDown = i;
    if (side !== "in") {
      if (last !== "none" && last !== side) flips++;
      last = side;
    }
  }
  return { res, sup, breakUp, breakDown, flips };
}

function BarsSvg({ s, bars }: { s: { x: (v: number) => number; y: (v: number) => number }; bars: Candle[] }) {
  return (
    <g>
      {bars.map((k, i) => {
        const col = k.c >= k.o ? C.green : C.red;
        const top = Math.min(s.y(k.o), s.y(k.c));
        return (
          <g key={i}>
            <line x1={s.x(i)} x2={s.x(i)} y1={s.y(k.h)} y2={s.y(k.l)} stroke={col} strokeWidth={1} />
            <rect x={rd(s.x(i) - 3)} y={top} width={6} height={Math.max(1.5, rd(Math.abs(s.y(k.o) - s.y(k.c))))} fill={col} />
          </g>
        );
      })}
    </g>
  );
}

function LevelMode() {
  const [lvl, setLvl] = useState(96);
  const st = levelStats(BARS_H, lvl, TOLH);
  const total = st.res.length + st.sup.length;
  const afterBreak = st.breakUp === null ? 0 : st.sup.filter((i) => i > (st.breakUp as number)).length;
  const strength = st.flips >= 3 ? "Price slices through it: not a level" : total >= 4 ? "Strong level" : total >= 3 ? "Solid level" : total >= 2 ? "Forming" : "Not a level yet";
  return (
    <>
      <Plot x={[0, BARS_H.length - 1]} y={[86, 116]} width={640} height={320} axes="frame" xLabel="bar" yLabel="₹" ariaLabel="Synthetic prices with a draggable horizontal level">
        {(s) => (
          <>
            <BarsSvg s={s} bars={BARS_H} />
            <rect x={s.left} width={s.right - s.left} y={s.y(lvl + TOLH)} height={rd(s.y(lvl - TOLH) - s.y(lvl + TOLH))} fill={C.orange} opacity={0.2} />
            <line x1={s.left} x2={s.right} y1={s.y(lvl)} y2={s.y(lvl)} stroke={C.orange} strokeWidth={2} />
            {st.res.map((i) => <circle key={`r${i}`} cx={s.x(i)} cy={s.y(BARS_H[i].h)} r={5} fill="none" stroke={C.magenta} strokeWidth={2} />)}
            {st.sup.map((i) => <circle key={`s${i}`} cx={s.x(i)} cy={s.y(BARS_H[i].l)} r={5} fill="none" stroke={C.aqua} strokeWidth={2} />)}
            {st.breakUp !== null && <line x1={s.x(st.breakUp)} x2={s.x(st.breakUp)} y1={s.top} y2={s.bottom} stroke={C.violet} strokeDasharray="4 4" />}
            <DragPoint s={s} x={4} y={lvl} lock="y" yRange={[88, 114]} step={0.1} onChange={(_, y) => setLvl(r2(y))} color={C.orange} label="drag" />
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Level" value={money(lvl)} sub="zone ± 1" />
        <Readout label="Tests from below" value={st.res.length} color={C.magenta} sub="pink rings: resistance" />
        <Readout label="Tests from above" value={st.sup.length} color={C.aqua} sub="blue rings: support" />
        <Readout label="Verdict" value={strength} sub={st.flips >= 3 ? "price crosses it back and forth" : st.breakUp !== null && afterBreak > 0 ? `broke out at bar ${st.breakUp}, then held as support ${afterBreak}×: role reversal` : st.breakUp !== null ? `broke out at bar ${st.breakUp}` : "no breakout through this level"} />
      </Readouts>
      <Narration>Drag the orange line. Resting at the repeated tops, the same line is tested many times, and after price breaks through, the old resistance holds as support. A line in empty space is tested by nobody.</Narration>
    </>
  );
}

function lowOf(i: number) {
  return BARS_T[i].l;
}

function isSwing(i: number, key: "h" | "l"): boolean {
  for (let j = Math.max(0, i - 3); j <= Math.min(BARS_T.length - 1, i + 3); j++) {
    if (key === "l" ? BARS_T[j].l < BARS_T[i].l : BARS_T[j].h > BARS_T[i].h) return false;
  }
  return true;
}

function trendStats(start: number, lineAt: (x: number) => number, width: number, channel: boolean) {
  const tol = 1;
  let touches = 0;
  let cut = 0;
  let broken: number | null = null;
  for (let i = start; i < BARS_T.length; i++) {
    const k = BARS_T[i];
    const v = lineAt(i);
    if (k.c < v - tol) {
      broken = i;
      break;
    }
    if (k.l < v - tol * 1.5) cut++;
    if (Math.abs(k.l - v) <= tol && isSwing(i, "l")) touches++;
  }
  let upTouch = 0;
  if (channel) {
    for (let i = start; i < (broken ?? BARS_T.length); i++) {
      if (Math.abs(BARS_T[i].h - (lineAt(i) + width)) <= tol && isSwing(i, "h")) upTouch++;
    }
  }
  return { touches, cut, broken, upTouch };
}

function TrendMode({ channel }: { channel: boolean }) {
  const [p1, setP1] = useState<[number, number]>([0, 98]);
  const [p2, setP2] = useState<[number, number]>([32, 112]);
  const [width, setWidth] = useState(5);
  const best1: [number, number] = [0, r2(lowOf(0))];
  const best2: [number, number] = [32, r2(lowOf(32))];
  const a: [number, number] = channel ? best1 : p1;
  const b: [number, number] = channel ? best2 : p2;
  const slope = (b[1] - a[1]) / (b[0] - a[0]);
  const lineAt = (x: number) => a[1] + slope * (x - a[0]);
  const an = trendStats(a[0], lineAt, width, channel);
  const { touches, cut, upTouch } = an;
  const brk = an.broken;
  const brkLevel = brk === null ? null : lineAt(brk);
  return (
    <>
      <Plot x={[0, BARS_T.length - 1]} y={[94, 128]} width={640} height={320} axes="frame" xLabel="bar" yLabel="₹" ariaLabel={channel ? "Synthetic uptrend with a channel" : "Synthetic uptrend with a draggable trendline"}>
        {(s) => (
          <>
            <BarsSvg s={s} bars={BARS_T} />
            <line x1={s.x(0)} y1={s.y(lineAt(0))} x2={s.x(BARS_T.length - 1)} y2={s.y(lineAt(BARS_T.length - 1))} stroke={C.orange} strokeWidth={2} />
            {channel && <line x1={s.x(0)} y1={s.y(lineAt(0) + width)} x2={s.x(BARS_T.length - 1)} y2={s.y(lineAt(BARS_T.length - 1) + width)} stroke={C.magenta} strokeWidth={2} />}
            {brk !== null && <line x1={s.x(brk)} x2={s.x(brk)} y1={s.top} y2={s.bottom} stroke={C.violet} strokeDasharray="4 4" />}
            {!channel && <DragPoint s={s} x={p1[0]} y={p1[1]} xRange={[0, 20]} yRange={[94, 128]} step={0.1} label="A" onChange={(x, y) => setP1([Math.round(x), r2(y)])} color={C.orange} />}
            {!channel && <DragPoint s={s} x={p2[0]} y={p2[1]} xRange={[24, 56]} yRange={[94, 128]} step={0.1} label="B" onChange={(x, y) => setP2([Math.round(x), r2(y)])} color={C.orange} />}
          </>
        )}
      </Plot>
      {channel ? (
        <>
          <Slider label="Channel width (₹): the parallel line is this far above the support line" value={width} onChange={setWidth} min={2} max={16} step={1} />
          <Readouts cols={4}>
            <Readout label="Lows on support" value={touches} color={C.aqua} />
            <Readout label="Highs on upper line" value={upTouch} color={C.magenta} sub="a good channel touches both" />
            <Readout label="Breakdown" value={brk === null ? "none" : `bar ${brk}`} sub="close below the lower line" />
            <Readout label="Width target" value={brkLevel === null ? "-" : money(brkLevel - width)} color={C.orange} sub="breakdown level − width" />
          </Readouts>
        </>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => { setP1(best1); setP2(best2); }}>Snap to the two main lows</Button>
            <Button variant="ghost" size="sm" onClick={() => { setP1([0, 98]); setP2([32, 112]); }}>Reset</Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Touches (lows on the line)" value={touches} sub={touches >= 3 ? "three or more: more reliable" : touches === 2 ? "two points: a valid line" : "fewer than two: no trendline yet"} color={touches >= 2 ? C.green : C.red} />
            <Readout label="Bars slicing through" value={cut} sub="line should sit under the lows" color={cut === 0 ? C.green : C.red} />
            <Readout label="Slope" value={`${r2(slope)} / bar`} />
            <Readout label="Break" value={brk === null ? "none" : `bar ${brk}`} sub={brk === null ? "line never broken" : `close below the line near ${money(brkLevel ?? 0)}`} />
          </Readouts>
        </>
      )}
      <Narration>{channel ? "A channel is a trendline plus a parallel line through the opposite swing points. Its width reflects volatility, and traders project that width from a breakout to get a target." : "Drag the two orange dots. A trendline needs two points; a third touch makes it more reliable. When price closes through the line, the trend is in question."}</Narration>
    </>
  );
}

export function SupportResistanceFigure() {
  const [mode, setMode] = useState<"level" | "trend" | "channel">("level");
  return (
    <Figure title="Levels, trendlines and channels you can drag" caption="Synthetic prices. Count the touches, find the breakout and see how a broken level changes role." controls={
      <Segmented label="Tool" options={[{ value: "level", label: "Horizontal level" }, { value: "trend", label: "Trendline" }, { value: "channel", label: "Channel" }]} value={mode} onChange={(v) => setMode(v as "level" | "trend" | "channel")} />
    }>
      {mode === "level" ? <LevelMode /> : <TrendMode key={mode} channel={mode === "channel"} />}
    </Figure>
  );
}

/* ------------------------------------------------------------------- drill */

type Fact = { q: string; a: string; w: string[]; e: string };

const FACTS: Fact[] = [
  { q: "Which of these is a core assumption of technical analysis?", a: "Price already reflects all known information", w: ["Price always equals intrinsic value", "Past prices have no link to future prices", "Company financial statements matter more than charts", "Volume is irrelevant to price moves"], e: "Technical analysis starts from 'price discounts everything', 'price moves in trends' and 'history repeats itself'." },
  { q: "A line chart is drawn using which price?", a: "The closing price of each period", w: ["The opening price of each period", "The high of each period", "The average of the high and low", "The volume-weighted price"], e: "A line chart joins closing prices. It does not show open, high or low." },
  { q: "Which chart type ignores both time and volume and only tracks price movement?", a: "Point and figure", w: ["Line chart", "OHLC bar chart", "Candlestick chart", "Heikin-Ashi chart"], e: "Point and figure uses columns of X and O that change only when price moves enough." },
  { q: "Heikin-Ashi charts are built from:", a: "Averaged price data that reduces noise", w: ["Closing prices only", "Fixed-size price bricks", "Columns of X and O", "Volume bars"], e: "They are adjusted candlesticks that average data, which helps trend-followers stay in a trade through whipsaws." },
  { q: "Renko charts are built from:", a: "Fixed price movements (bricks) rather than time intervals", w: ["Closing prices joined by a line", "Open, high, low and close bars", "Averaged candlesticks", "Weekly volume totals", "Moving averages"], e: "A Renko brick forms only when price moves by a set amount, which smooths out minor fluctuations." },
  { q: "How many tenets does Dow Theory have in this workbook?", a: "Six", w: ["Three", "Four", "Five", "Seven"], e: "Market discounts everything; three trends; three phases; indices confirm each other; volume confirms the trend; trends persist until a clear reversal." },
  { q: "According to Dow Theory, the three trends are:", a: "Primary, secondary and tertiary", w: ["Bull, bear and sideways", "Accumulation, participation and distribution", "Short, medium and long-term moving averages", "Daily, weekly and monthly"], e: "Primary is long-term, secondary is a correction or rally inside it, tertiary is short-term noise." },
  { q: "In the three phases of a primary trend, smart money enters quietly during:", a: "The accumulation phase", w: ["The public participation phase", "The distribution phase", "The secondary reaction", "The tertiary phase"], e: "Accumulation comes first, then public participation as momentum builds, then distribution when smart money exits." },
  { q: "Which phase is when the broader market joins in as momentum builds?", a: "Public participation", w: ["Accumulation", "Distribution", "Correction", "Consolidation"], e: "Public participation is the middle phase of the primary trend." },
  { q: "The Dow Theory tenet that Nifty and Sensex should move together is:", a: "Indices must confirm each other", w: ["Volume confirms the trend", "The market discounts everything", "Trends persist until a clear reversal", "The market has three trends"], e: "A trend is valid only if the major indices confirm it." },
  { q: "According to Dow Theory, volume should:", a: "Increase in the direction of the primary trend", w: ["Increase against the primary trend", "Stay flat in every trend", "Fall when the trend is strong", "Rise only during corrections"], e: "Volume confirms the trend: it expands with the primary move and tends to dry up in the reaction." },
  { q: "A primary trend typically lasts:", a: "One year or more", w: ["A few days", "Two to three weeks", "Three to six weeks", "Exactly three months"], e: "The workbook describes the primary trend as the dominant movement lasting typically one year or more." },
  { q: "Per Dow Theory, a secondary reaction typically retraces what part of the previous primary move?", a: "One-third to two-thirds", w: ["Less than one-tenth", "Exactly one-half", "Three-quarters to all of it", "More than the whole move"], e: "The usual range is 1/3 to 2/3 of the earlier move, usually on lower volume." },
  { q: "A temporary decline inside a bull market is called a:", a: "Correction (pullback)", w: ["Relief rally", "Distribution", "Breakout", "Primary reversal"], e: "In a bear market the matching counter-move is a rally (relief rally)." },
  { q: "A hanging man is a valid reversal only if:", a: "The next candle closes lower", w: ["The next candle gaps up", "It has a long upper shadow", "It forms after a decline", "Volume falls on the next day"], e: "The hanging man is only an early warning; the following candle must close lower to confirm." },
  { q: "A hammer appears after:", a: "A price decline", w: ["A price advance", "A sideways range only", "A gap up", "Heavy volume only"], e: "The hammer shows sellers failing to hold prices down. It needs a rising next candle to confirm." },
  { q: "The lower shadow of a hammer or hanging man should be at least how many times the real body?", a: "Two times", w: ["Half", "One time", "Three times", "Ten times"], e: "Small body, long lower shadow (at least twice the body), little or no upper shadow." },
  { q: "A bullish engulfing pattern is most likely to signal a reversal when preceded by:", a: "Four or more red candles", w: ["One green candle", "A gap down", "A doji only", "No prior trend"], e: "The green body must completely engulf the previous red body, and a preceding fall adds weight." },
  { q: "In a dark cloud cover, the bearish candle must:", a: "Close below the midpoint of the previous bullish candle", w: ["Close above the previous high", "Open below the previous close", "Have a long lower shadow", "Be smaller than the previous candle's body"], e: "It gaps up, then turns bearish and closes below the middle of the first candle's body." },
  { q: "In a piercing pattern, the green candle's body must cover:", a: "At least half of the previous red candle", w: ["Less than a quarter of it", "Exactly its high-low range", "Nothing, only the gap matters", "More than the previous two candles"], e: "A red candle, a gap down, then a green candle that closes at least half-way into the red body." },
  { q: "A morning star is made of:", a: "Three candles and is bullish", w: ["Two candles and is bullish", "Three candles and is bearish", "Two candles and is bearish", "One candle and is neutral"], e: "Tall red, small-bodied middle candle, tall green. The evening star is the bearish mirror." },
  { q: "An ascending triangle has:", a: "A flat resistance line and rising lows", w: ["A flat support line and falling highs", "Falling highs and rising lows only", "Two parallel rising lines", "A sharp pole followed by a rectangle"], e: "It is usually a bullish continuation pattern seen in an uptrend." },
  { q: "A descending triangle has:", a: "Lower highs and a flat support level", w: ["Higher lows and a flat resistance level", "Two parallel falling lines", "A flat top and flat bottom", "A sharp pole followed by a small triangle"], e: "It is usually a bearish continuation pattern seen in a downtrend." },
  { q: "The flagpole in a flag or pennant is:", a: "The sharp price move that comes before the sideways phase", w: ["The sideways phase itself", "The volume spike on the breakout", "The upper trendline of the pattern", "The stop-loss level"], e: "After the pole, price pauses in a rectangle (flag) or small triangle (pennant), then traders watch for a break above the upper line." },
  { q: "When a support level is broken, it often becomes:", a: "A new resistance level", w: ["A stronger support level", "A moving average", "A gap", "An irrelevant price"], e: "This is role reversal: trapped traders exit at breakeven and sentiment shifts." },
  { q: "A false breakout is when price:", a: "Briefly moves past a level but quickly reverses", w: ["Moves past a level and keeps going on high volume", "Never reaches the level", "Gaps over a level and stays there", "Stays inside a channel"], e: "False breakouts trap traders; volume and candlestick confirmation help tell them apart." },
  { q: "The strength of a support or resistance level increases with:", a: "More touches, higher volume at the level and more recent testing", w: ["Fewer touches", "Lower volume at the level", "Older levels", "A shorter time near the level"], e: "Number of touches, volume at the level, time spent near it and recency all matter." },
  { q: "The minimum number of points needed to draw a trendline is:", a: "Two", w: ["One", "Three", "Four", "Five"], e: "Two points make a line; three or more make it more reliable." },
  { q: "The width of a channel reflects:", a: "Volatility", w: ["Trading volume", "Company earnings", "Dividend yield", "The number of touches"], e: "A wider channel means bigger price swings." },
  { q: "A trader going long uses a stop-loss placed:", a: "Just below support", w: ["Just above resistance", "At the breakout price exactly", "At the profit target", "Far above the entry"], e: "A long trade fails if support fails, so the stop goes just under it. A short trade places the stop just above resistance." },
  { q: "Pivot points are calculated from:", a: "The previous period's high, low and close", w: ["The next period's open", "Round numbers only", "The 50-day moving average", "Fibonacci ratios of the volume"], e: "They are generally used in intraday trading." },
];

function fact(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f.a, f.w);
  return { prompt: f.q, options, answer, solution: f.e };
}

function tri(rng: Rng): DrillQuestion {
  const down = rng() < 0.5;
  const base = ri(rng, 10, 40) * 20;
  const h = ri(rng, 2, 9) * 10;
  const target = down ? base - h : base + h;
  const ds = down ? [base + h, base - 2 * h, base - h / 2, h, base] : [base - h, base + 2 * h, base + h / 2, h, base];
  const { options, answer } = choices(rng, `₹ ${target}`, ds.map((d) => `₹ ${d}`));
  return {
    prompt: down
      ? `Kaveri Foods Ltd forms a descending triangle with flat support at ₹ ${base}. The upper trendline started ₹ ${h} above support, at the thickest point of the pattern. Price breaks below ₹ ${base}. What is the workbook's profit target?`
      : `Sahyadri Cement Ltd forms an ascending triangle with flat resistance at ₹ ${base}. At its thickest point the triangle is ₹ ${h} high. Price breaks above ₹ ${base}. What is the workbook's profit target?`,
    options,
    answer,
    solution: `Height at the thickest point = ₹ ${h}. Target = breakout point ${down ? "−" : "+"} height = ${base} ${down ? "−" : "+"} ${h} = ₹ ${target}.`,
    shortcut: "Triangle target = breakout level ± the widest height of the triangle.",
  };
}

function retrace(rng: Rng): DrillQuestion {
  const A = ri(rng, 10, 40) * 10;
  const k = ri(rng, 8, 40);
  const B = A + 3 * k;
  const correct = `₹ ${B - 2 * k} to ₹ ${B - k}`;
  const ds = [`₹ ${B - k} to ₹ ${B}`, `₹ ${A} to ₹ ${A + k}`, `₹ ${B - 2 * k} to ₹ ${B}`, `₹ ${A} to ₹ ${B - k}`, `₹ ${B - k} to ₹ ${B + k}`].filter((d) => d !== correct);
  const { options, answer } = choices(rng, correct, ds);
  return {
    prompt: `A fictional index rallied in a bull market from ₹ ${A} to ₹ ${B}. A secondary reaction then follows. Using the Dow Theory rule of one-third to two-thirds, which zone is the likely retracement?`,
    options,
    answer,
    solution: `Move = ${B} − ${A} = ${3 * k}. One-third = ${k}, two-thirds = ${2 * k}. Price falls to between ${B} − ${2 * k} = ${B - 2 * k} and ${B} − ${k} = ${B - k}.`,
  };
}

function midpoint(rng: Rng): DrillQuestion {
  const dark = rng() < 0.5;
  const o = ri(rng, 20, 90) * 10;
  const body = 2 * ri(rng, 3, 12);
  const mid = o + body / 2;
  const hiC = o + body;
  const correct = `${dark ? "Below" : "At or above"} ₹ ${mid}`;
  const ds = dark
    ? [`Below ₹ ${o}`, `Below ₹ ${hiC}`, `Above ₹ ${mid}`, `Below ₹ ${hiC + body / 2}`, `At or above ₹ ${mid}`]
    : [`At or above ₹ ${o}`, `At or above ₹ ${hiC}`, `Below ₹ ${mid}`, `At or above ₹ ${o - body / 2}`, `Below ₹ ${o}`];
  const { options, answer } = choices(rng, correct, ds);
  return {
    prompt: dark
      ? `Day 1: a bullish candle opens at ₹ ${o} and closes at ₹ ${hiC}. Day 2 gaps up and turns bearish. For a dark cloud cover, Day 2 must close:`
      : `Day 1: a red candle opens at ₹ ${hiC} and closes at ₹ ${o}. Day 2 opens lower and turns green. For a piercing pattern, Day 2 must close:`,
    options,
    answer,
    solution: `Midpoint of the first body = (${o} + ${hiC}) / 2 = ₹ ${mid}. ${dark ? "Dark cloud cover: the close must be below this midpoint." : "Piercing pattern: the green body must cover at least half the red body, so the close must be at or above this midpoint."}`,
  };
}

function channel(rng: Rng): DrillQuestion {
  const up = rng() < 0.5;
  const w = 2 * ri(rng, 5, 25);
  const lvl = ri(rng, 30, 80) * 10;
  const t = up ? lvl + w : lvl - w;
  const ds = up ? [lvl - w, lvl + 2 * w, lvl + w / 2, w, lvl] : [lvl + w, lvl - 2 * w, lvl - w / 2, w, lvl];
  const { options, answer } = choices(rng, `₹ ${t}`, ds.map((d) => `₹ ${d}`));
  return {
    prompt: up
      ? `An ascending channel for a fictional stock is ₹ ${w} wide. Price breaks above the upper line at ₹ ${lvl}. Using the channel-width projection, what is the target?`
      : `A descending channel for a fictional stock is ₹ ${w} wide. Price breaks below the lower line at ₹ ${lvl}. Using the channel-width projection, what is the target?`,
    options,
    answer,
    solution: `Channel width = ₹ ${w}. Target = breakout level ${up ? "+" : "−"} width = ${lvl} ${up ? "+" : "−"} ${w} = ₹ ${t}.`,
  };
}

function fib(rng: Rng): DrillQuestion {
  const L = ri(rng, 10, 60) * 10;
  const d = 4 * ri(rng, 5, 30);
  const H = L + d;
  const mid = L + d / 2;
  const { options, answer } = choices(rng, `₹ ${mid}`, [`₹ ${H - d / 4}`, `₹ ${H - (3 * d) / 4}`, `₹ ${L}`, `₹ ${H}`, `₹ ${d / 2}`]);
  return {
    prompt: `A fictional stock rose from a swing low of ₹ ${L} to a swing high of ₹ ${H}, and now pulls back. Where is the 50% Fibonacci retracement level?`,
    options,
    answer,
    solution: `Rise = ${H} − ${L} = ${d}. Half = ${d / 2}. 50% level = ${H} − ${d / 2} = ₹ ${mid}. (The other common levels are 38.2% and 61.8%.)`,
  };
}

function caselet(rng: Rng, force?: number): DrillQuestion {
  return { ...caseletPart(rng, force), caselet: true };
}

function caseletPart(rng: Rng, force?: number): DrillQuestion {
  const names = ["Sahyadri Cement Ltd", "Kaveri Foods Ltd", "Godavari Steel Ltd", "Nilgiri Tea Ltd"];
  const nm = pick(rng, names);
  const R = ri(rng, 15, 60) * 10;
  const h = ri(rng, 3, 10) * 10;
  const touches = ri(rng, 3, 5);
  const vol = pick(rng, ["2.3", "2.0", "1.8", "2.6"]);
  const which = force ?? ri(rng, 0, 3);
  const block = (
    <div className="mb-2 rounded-lg border p-3 text-sm" style={{ borderColor: C.grid }}>
      <div className="font-semibold">Case-let: {nm}</div>
      <div>
        The stock has been in an uptrend. Over the last 30 sessions it hit ₹ {R} on {touches} separate occasions and failed each time, while each dip bottomed higher than the one before. The lowest dip began ₹ {h} below ₹ {R}. Today it closed at ₹ {R + 5} with volume {vol} times its recent average, with a bullish candle.
      </div>
    </div>
  );
  if (which === 0) {
    const { options, answer } = choices(rng, "Ascending triangle, a bullish continuation pattern", ["Descending triangle, a bearish continuation pattern", "Symmetrical triangle with no bias", "Bearish engulfing pattern", "Downward channel", "Dark cloud cover"]);
    return { prompt: <>{block}Which pattern has formed?</>, options, answer, solution: "A flat resistance tested repeatedly plus a series of higher lows is an ascending triangle, normally a bullish continuation in an uptrend." };
  }
  if (which === 1) {
    const { options, answer } = choices(rng, `₹ ${R + h}`, [`₹ ${R - h}`, `₹ ${R + 2 * h}`, `₹ ${R + h / 2}`, `₹ ${h}`, `₹ ${R}`]);
    return { prompt: <>{block}Using the workbook&apos;s measuring rule, what is the profit target after the breakout above ₹ {R}?</>, options, answer, solution: `Height at the thickest point = ₹ ${h}. Target = breakout point + height = ${R} + ${h} = ₹ ${R + h}.` };
  }
  if (which === 2) {
    const { options, answer } = choices(rng, "A close above the level on above-average volume, supported by a bullish candle", ["A single intraday spike above the level on thin volume", "The number of touches alone", "A fall in volume on the breakout day", "The company's last dividend", "Any move above the level, however brief"]);
    return { prompt: <>{block}Which feature of today&apos;s session best supports the view that this is a genuine breakout?</>, options, answer, solution: "Volume and candlestick confirmation validate a breakout. A brief poke through the level that reverses would be a false breakout." };
  }
  const { options, answer } = choices(rng, `Just below ₹ ${R}, the old resistance that should now act as support`, [`Just above ₹ ${R}`, `At the profit target of ₹ ${R + h}`, "No stop-loss is needed after a breakout", `At ₹ ${R + 2 * h}`, "At the highest price of the last 30 sessions"]);
  return { prompt: <>{block}A trader goes long on the breakout. Where does the stop-loss logically go?</>, options, answer, solution: "A long trade places the stop just below support. After the breakout, the old resistance is expected to turn into support (role reversal), so a close back below it means the breakout failed." };
}

export function genNism(rng: Rng): DrillQuestion {
  const r = rng();
  if (r < 0.5) return fact(rng);
  return pick(rng, [tri, retrace, midpoint, channel, fib, caselet])(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caselet(mulberry32(seed), k));
}
