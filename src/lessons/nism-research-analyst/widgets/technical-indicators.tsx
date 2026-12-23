"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { usePhone } from "@/components/viz/use-phone";
import { choices, PracticeDrill, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32, randn } from "@/lib/rng";

/* ------------------------------------------------------------------ helpers */

type N_ = number | null;

const rd = (v: number) => Math.round(v * 1000) / 1000;
const r2 = (v: number) => Math.round(v * 100) / 100;
const f1 = (v: N_) => (v === null ? "n/a" : (Math.round(v * 10) / 10).toFixed(1));
const f2 = (v: N_) => (v === null ? "n/a" : (Math.round(v * 100) / 100).toFixed(2));
const money = (v: number) => `₹ ${r2(v)}`;

/* ------------------------------------------------------------------ indicator maths */

/** Simple moving average: mean of the last n values. */
function sma(a: readonly N_[], n: number): N_[] {
  const out: N_[] = a.map(() => null);
  for (let i = n - 1; i < a.length; i++) {
    let s = 0;
    let ok = true;
    for (let j = i - n + 1; j <= i; j++) {
      const v = a[j];
      if (v === null) {
        ok = false;
        break;
      }
      s += v;
    }
    if (ok) out[i] = s / n;
  }
  return out;
}

/** Exponential moving average, multiplier k = 2/(n+1), seeded with the simple average of the first n values. */
function ema(a: readonly N_[], n: number): N_[] {
  const out: N_[] = a.map(() => null);
  const s = a.findIndex((v) => v !== null);
  if (s < 0 || s + n > a.length) return out;
  let prev = 0;
  for (let j = s; j < s + n; j++) prev += a[j] as number;
  prev /= n;
  out[s + n - 1] = prev;
  const k = 2 / (n + 1);
  for (let i = s + n; i < a.length; i++) {
    prev = ((a[i] as number) - prev) * k + prev;
    out[i] = prev;
  }
  return out;
}

const toRsi = (g: number, l: number) => (l === 0 ? (g === 0 ? 50 : 100) : 100 - 100 / (1 + g / l));

/** Wilder RSI: first average is a plain mean of n changes, later averages smooth with (prev*(n-1)+new)/n. */
function rsiSeries(c: readonly number[], n: number): N_[] {
  const out: N_[] = c.map(() => null);
  if (c.length <= n) return out;
  let ag = 0;
  let al = 0;
  for (let i = 1; i <= n; i++) {
    const d = c[i] - c[i - 1];
    ag += Math.max(d, 0);
    al += Math.max(-d, 0);
  }
  ag /= n;
  al /= n;
  out[n] = toRsi(ag, al);
  for (let i = n + 1; i < c.length; i++) {
    const d = c[i] - c[i - 1];
    ag = (ag * (n - 1) + Math.max(d, 0)) / n;
    al = (al * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = toRsi(ag, al);
  }
  return out;
}

function macdSeries(c: readonly number[], fast: number, slow: number, sig: number) {
  const ef = ema(c, fast);
  const es = ema(c, slow);
  const line: N_[] = c.map((_, i) => (ef[i] !== null && es[i] !== null ? (ef[i] as number) - (es[i] as number) : null));
  const signal = ema(line, sig);
  const hist: N_[] = c.map((_, i) => (line[i] !== null && signal[i] !== null ? (line[i] as number) - (signal[i] as number) : null));
  return { line, signal, hist };
}

/** Wilder ADX with +DI and -DI. */
function adxSeries(h: readonly number[], l: readonly number[], c: readonly number[], n: number) {
  const len = c.length;
  const pdi: N_[] = c.map(() => null);
  const mdi: N_[] = c.map(() => null);
  const adx: N_[] = c.map(() => null);
  if (len < 2 * n + 1) return { pdi, mdi, adx };
  const tr: number[] = [0];
  const pdm: number[] = [0];
  const mdm: number[] = [0];
  for (let i = 1; i < len; i++) {
    tr.push(Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])));
    const up = h[i] - h[i - 1];
    const dn = l[i - 1] - l[i];
    pdm.push(up > dn && up > 0 ? up : 0);
    mdm.push(dn > up && dn > 0 ? dn : 0);
  }
  let st = 0;
  let sp = 0;
  let sm = 0;
  for (let i = 1; i <= n; i++) {
    st += tr[i];
    sp += pdm[i];
    sm += mdm[i];
  }
  const dx: number[] = c.map(() => 0);
  const put = (i: number) => {
    const p = (100 * sp) / st;
    const m = (100 * sm) / st;
    pdi[i] = p;
    mdi[i] = m;
    dx[i] = p + m === 0 ? 0 : (100 * Math.abs(p - m)) / (p + m);
  };
  put(n);
  for (let i = n + 1; i < len; i++) {
    st = st - st / n + tr[i];
    sp = sp - sp / n + pdm[i];
    sm = sm - sm / n + mdm[i];
    put(i);
  }
  let a = 0;
  for (let i = n; i <= 2 * n - 1; i++) a += dx[i];
  a /= n;
  adx[2 * n - 1] = a;
  for (let i = 2 * n; i < len; i++) {
    a = (a * (n - 1) + dx[i]) / n;
    adx[i] = a;
  }
  return { pdi, mdi, adx };
}

function obvSeries(c: readonly number[], v: readonly number[]): number[] {
  const out = [0];
  for (let i = 1; i < c.length; i++) out.push(out[i - 1] + (c[i] > c[i - 1] ? v[i] : c[i] < c[i - 1] ? -v[i] : 0));
  return out;
}

/** Indices where series a crosses b. dir +1: a goes from below b to above b. */
function crosses(a: readonly N_[], b: readonly N_[]): { i: number; dir: 1 | -1 }[] {
  const out: { i: number; dir: 1 | -1 }[] = [];
  let last = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (x === null || y === null) continue;
    const d = Math.sign(x - y);
    if (d === 0) continue;
    if (last !== 0 && d !== last) out.push({ i, dir: d > 0 ? 1 : -1 });
    last = d;
  }
  return out;
}

/* ------------------------------------------------------------------ synthetic data (seeded, all invented) */

const N = 160;

const DATA = (() => {
  const rng = mulberry32(20260);
  const regimes: [number, number, number][] = [
    [0, 30, 0.0035],
    [30, 55, 0.0],
    [55, 85, 0.0055],
    [85, 112, -0.0055],
    [112, 135, 0.0],
    [135, 160, 0.0045],
  ];
  const close: number[] = [];
  const open: number[] = [];
  const high: number[] = [];
  const low: number[] = [];
  const vol: number[] = [];
  const bench: number[] = [];
  let px = 250;
  let bx = 1000;
  for (let i = 0; i < N; i++) {
    const drift = regimes.find((r) => i >= r[0] && i < r[1])?.[2] ?? 0;
    const m = 0.0004 + 0.007 * randn(rng);
    const r = drift + 0.6 * m + 0.009 * randn(rng);
    const o = i === 0 ? px : close[i - 1] * (1 + 0.002 * randn(rng));
    px = px * (1 + r);
    bx = bx * (1 + m);
    const c = r2(px);
    const op = r2(o);
    close.push(c);
    open.push(op);
    high.push(r2(Math.max(op, c) * (1 + 0.005 * Math.abs(randn(rng)))));
    low.push(r2(Math.min(op, c) * (1 - 0.005 * Math.abs(randn(rng)))));
    vol.push(Math.max(80, Math.round(400 * (1 + 14 * Math.abs(r)) * (1 + 0.15 * randn(rng)))));
    bench.push(r2(bx));
  }
  return { close, open, high, low, vol, bench };
})();

/* ------------------------------------------------------------------ chart panel */

type Line = { data: readonly N_[]; color: string; width?: number; dash?: string };
type Mark = { i: number; y: number; color: string; shape: "up" | "down" | "dot" | "ring"; title?: string };
type Bar = { i: number; v: number; color: string };

const WIDE_W = 640;
const PHONE_W = 350;
const PL = 40;
const PR = 8;
const PT = 8;
const PB = 6;

function Panel({
  lines,
  bars,
  marks,
  h = 170,
  domain,
  hlines,
  vline,
  label,
  n = N,
  aria,
}: {
  lines: Line[];
  bars?: Bar[];
  marks?: Mark[];
  h?: number;
  domain?: [number, number];
  hlines?: { y: number; color?: string; dash?: string }[];
  vline?: number;
  label: string;
  n?: number;
  aria: string;
}) {
  const W = usePhone() ? PHONE_W : WIDE_W;
  let lo = Infinity;
  let hi = -Infinity;
  if (domain) {
    lo = domain[0];
    hi = domain[1];
  } else {
    for (const ln of lines) for (const v of ln.data) if (v !== null) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (const b of bars ?? []) {
      lo = Math.min(lo, b.v, 0);
      hi = Math.max(hi, b.v, 0);
    }
    if (!Number.isFinite(lo)) {
      lo = 0;
      hi = 1;
    }
    const pad = (hi - lo) * 0.06 || 1;
    lo -= pad;
    hi += pad;
  }
  const X = (i: number) => rd(PL + (i / (n - 1)) * (W - PL - PR));
  const Y = (v: number) => rd(PT + (1 - (v - lo) / (hi - lo)) * (h - PT - PB));
  const ticks = [lo + (hi - lo) * 0.1, (lo + hi) / 2, hi - (hi - lo) * 0.1];
  const tk = (v: number) => (Math.abs(hi - lo) >= 20 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1));
  const bw = Math.max(1, rd(((W - PL - PR) / n) * 0.7));
  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="pi-plot h-auto w-full" style={{ ["--phone" as string]: `${PHONE_W} / ${h}` }} role="img" aria-label={aria}>
      <rect x={PL} y={PT} width={W - PL - PR} height={h - PT - PB} fill="none" stroke={C.grid} />
      {ticks.map((t, k) => (
        <g key={k}>
          <line x1={PL} x2={W - PR} y1={Y(t)} y2={Y(t)} stroke={C.grid} strokeDasharray="2 4" />
          <text x={PL - 4} y={Y(t) + 3} fontSize="10" textAnchor="end" fill={C.muted}>
            {tk(t)}
          </text>
        </g>
      ))}
      {(hlines ?? []).map((l, k) => (
        <line key={k} x1={PL} x2={W - PR} y1={Y(l.y)} y2={Y(l.y)} stroke={l.color ?? C.muted} strokeDasharray={l.dash ?? "5 4"} strokeWidth="1.2" />
      ))}
      {(bars ?? []).map((b, k) => (
        <rect key={k} x={rd(X(b.i) - bw / 2)} width={bw} y={Math.min(Y(b.v), Y(0))} height={rd(Math.abs(Y(b.v) - Y(0)))} fill={b.color} opacity="0.75" />
      ))}
      {lines.map((ln, k) => {
        let d = "";
        let pen = false;
        ln.data.forEach((v, i) => {
          if (v === null) {
            pen = false;
            return;
          }
          d += `${pen ? "L" : "M"}${X(i)} ${Y(v)}`;
          pen = true;
        });
        return <path key={k} d={d} fill="none" stroke={ln.color} strokeWidth={ln.width ?? 1.8} strokeDasharray={ln.dash} strokeLinejoin="round" />;
      })}
      {vline !== undefined && <line x1={X(vline)} x2={X(vline)} y1={PT} y2={h - PB} stroke={C.ink} strokeWidth="1" strokeDasharray="3 3" />}
      {(marks ?? []).map((m, k) => {
        const x = X(m.i);
        const y = Y(m.y);
        if (m.shape === "up")
          return (
            <polygon key={k} points={`${x},${rd(y - 5)} ${rd(x - 5)},${rd(y + 5)} ${rd(x + 5)},${rd(y + 5)}`} fill={m.color} stroke="#fff" strokeWidth="0.8">
              <title>{m.title ?? "signal"}</title>
            </polygon>
          );
        if (m.shape === "down")
          return (
            <polygon key={k} points={`${x},${rd(y + 5)} ${rd(x - 5)},${rd(y - 5)} ${rd(x + 5)},${rd(y - 5)}`} fill={m.color} stroke="#fff" strokeWidth="0.8">
              <title>{m.title ?? "signal"}</title>
            </polygon>
          );
        return (
          <circle key={k} cx={x} cy={y} r={m.shape === "ring" ? 4.5 : 3.2} fill={m.shape === "ring" ? "none" : m.color} stroke={m.color} strokeWidth="1.5">
            <title>{m.title ?? "point"}</title>
          </circle>
        );
      })}
      <text x={PL + 6} y={PT + 11} fontSize="11" fontWeight="600" fill={C.text}>
        {label}
      </text>
    </svg>
  );
}

function Key({ items }: { items: { label: string; color: string; dash?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: C.muted }}>
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span style={{ display: "inline-block", width: 16, height: 0, borderTop: `3px ${it.dash ? "dashed" : "solid"} ${it.color}` }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ 1. moving averages */

export function MovingAverageLab() {
  const [kind, setKind] = useState<"sma" | "ema">("ema");
  const [mode, setMode] = useState<"pair" | "ribbon">("pair");
  const [fast, setFast] = useState(13);
  const [slow, setSlow] = useState(34);
  const [other, setOther] = useState(false);
  const [day, setDay] = useState(100);
  const close = DATA.close;
  const slowP = Math.max(slow, fast + 1);
  const m = useMemo(() => {
    const f = kind === "sma" ? sma(close, fast) : ema(close, fast);
    const s = kind === "sma" ? sma(close, slowP) : ema(close, slowP);
    const alt = kind === "sma" ? ema(close, fast) : sma(close, fast);
    return { f, s, alt, x: crosses(f, s) };
  }, [close, kind, fast, slowP]);
  const rib = useMemo(() => ({ a: ema(close, 13), b: ema(close, 21), c: ema(close, 34) }), [close]);

  const last = N - 1;
  const aboveSlow = (m.s[last] as number) < close[last];
  const golden = m.x.filter((x) => x.dir === 1).length;
  const death = m.x.filter((x) => x.dir === -1).length;
  const marks: Mark[] = m.x.map((x) => ({
    i: x.i,
    y: close[x.i],
    color: x.dir === 1 ? C.green : C.red,
    shape: x.dir === 1 ? "up" : "down",
    title: x.dir === 1 ? `Fast crosses above slow on day ${x.i + 1}` : `Fast crosses below slow on day ${x.i + 1}`,
  }));

  const d = Math.max(0, Math.min(N - 1, day));
  const e13 = rib.a[d];
  const e21 = rib.b[d];
  const e34 = rib.c[d];
  const px = close[d];
  let state = "Not enough history yet (the 34 EMA needs 34 days)";
  let strong = "";
  if (e13 !== null && e21 !== null && e34 !== null) {
    const up = px > e13 && e13 > e21 && e21 > e34;
    const dn = px < e13 && e13 < e21 && e21 < e34;
    const back = Math.max(33, d - 5);
    const b13 = rib.a[back] as number;
    const b21 = rib.b[back] as number;
    const b34 = rib.c[back] as number;
    state = up ? "Uptrend stack: Price > 13 EMA > 21 EMA > 34 EMA" : dn ? "Downtrend stack: Price < 13 EMA < 21 EMA < 34 EMA" : "Mixed: the lines are tangled, no clear trend";
    if (up && e13 > b13 && e21 > b21 && e34 > b34 && e13 - e34 > b13 - b34) strong = "All three rising and fanning out: strong bull market";
    if (dn && e13 < b13 && e21 < b21 && e34 < b34 && e34 - e13 > b34 - b13) strong = "All three falling and fanning out: strong selling pressure";
  }
  const stackDays = rib.c.map((_, i) => {
    const a = rib.a[i];
    const b = rib.b[i];
    const c = rib.c[i];
    if (a === null || b === null || c === null) return 0;
    return close[i] > a && a > b && b > c ? 1 : close[i] < a && a < b && b < c ? -1 : 0;
  });
  const nUp = stackDays.filter((v) => v === 1).length;
  const nDn = stackDays.filter((v) => v === -1).length;

  const name = kind === "sma" ? "SMA" : "EMA";
  return (
    <Figure
      title="Moving average lab"
      caption="Synthetic price series, 160 days. Move the sliders and watch how the average lags, and where the fast line crosses the slow one."
      controls={
        <>
          <ControlGrid cols={2}>
            <Segmented
              label="View"
              options={[
                { value: "pair", label: "Fast vs slow" },
                { value: "ribbon", label: "13-21-34 EMA ribbon" },
              ]}
              value={mode}
              onChange={setMode}
            />
            {mode === "pair" ? (
              <Segmented
                label="Average type"
                options={[
                  { value: "sma", label: "Simple (SMA)" },
                  { value: "ema", label: "Exponential (EMA)" },
                ]}
                value={kind}
                onChange={setKind}
              />
            ) : (
              <Slider label="Look at day" value={day} onChange={setDay} min={34} max={N} step={1} format={(v) => `day ${v}`} />
            )}
          </ControlGrid>
          {mode === "pair" && (
            <ControlGrid cols={3}>
              <Slider label="Fast period" value={fast} onChange={setFast} min={3} max={30} step={1} format={(v) => `${v} days`} />
              <Slider label="Slow period" value={slow} onChange={setSlow} min={10} max={80} step={1} format={(v) => `${Math.max(v, fast + 1)} days`} />
              <Toggle label="Overlay the other type (fast)" checked={other} onChange={setOther} />
            </ControlGrid>
          )}
        </>
      }
    >
      {mode === "pair" ? (
        <>
          <Panel
            h={260}
            label={`Close, ${fast}-day and ${slowP}-day ${name}`}
            aria={`Price with ${fast}-day and ${slowP}-day ${name} and crossover markers`}
            lines={[
              { data: close, color: C.faint, width: 1.4 },
              ...(other ? [{ data: m.alt, color: C.violet, width: 1.6, dash: "4 3" }] : []),
              { data: m.f, color: C.blue, width: 2 },
              { data: m.s, color: C.orange, width: 2.2 },
            ]}
            marks={marks}
          />
          <Key
            items={[
              { label: "Close", color: C.faint },
              { label: `${fast}-day ${name}`, color: C.blue },
              { label: `${slowP}-day ${name}`, color: C.orange },
              ...(other ? [{ label: `${fast}-day ${kind === "sma" ? "EMA" : "SMA"}`, color: C.violet, dash: true }] : []),
            ]}
          />
          <Readouts cols={4}>
            <Readout label="Last close" value={money(close[last])} />
            <Readout label={`${slowP}-day ${name}`} value={f1(m.s[last])} sub={aboveSlow ? "price above: trend filter says up" : "price below: trend filter says down"} color={aboveSlow ? C.green : C.red} />
            <Readout label="Fast crosses above slow" value={String(golden)} sub="green triangles" color={C.green} />
            <Readout label="Fast crosses below slow" value={String(death)} sub="red triangles" color={C.red} />
          </Readouts>
          <Narration>
            {kind === "ema" ? "The EMA gives recent days more weight, so it turns sooner than the SMA. Switch on the overlay to see the dashed SMA trail behind it." : "The SMA weighs every day in the window equally, so it turns later than the EMA. Switch on the overlay to see the dashed EMA hug the price."} A
            short average crossing above a long one is often called a golden cross, and crossing below a death cross. Both are lagging signals: the move has already started when they appear, and in a sideways market they whipsaw.
          </Narration>
        </>
      ) : (
        <>
          <Panel
            h={260}
            label="Close with 13, 21 and 34-day EMA"
            aria="Price with 13, 21 and 34 day exponential moving averages and a marker on the chosen day"
            lines={[
              { data: close, color: C.faint, width: 1.4 },
              { data: rib.a, color: C.blue, width: 1.8 },
              { data: rib.b, color: C.aqua, width: 1.8 },
              { data: rib.c, color: C.orange, width: 2.2 },
            ]}
            vline={d}
          />
          <Key
            items={[
              { label: "Close", color: C.faint },
              { label: "13 EMA", color: C.blue },
              { label: "21 EMA", color: C.aqua },
              { label: "34 EMA", color: C.orange },
            ]}
          />
          <Readouts cols={4}>
            <Readout label="Close" value={money(px)} />
            <Readout label="13 / 21 / 34 EMA" value={`${f1(e13)} / ${f1(e21)} / ${f1(e34)}`} />
            <Readout label="Days in uptrend stack" value={`${nUp} of ${N}`} color={C.green} />
            <Readout label="Days in downtrend stack" value={`${nDn} of ${N}`} color={C.red} />
          </Readouts>
          <Narration>
            <strong>{state}.</strong> {strong}
            {strong === "" ? " In a bull market, price usually finds support near its 34 EMA; in a bear market it tends to meet resistance there." : ""}
          </Narration>
        </>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. RSI */

export function RsiLab() {
  const [n, setN] = useState(14);
  const close = DATA.close;
  const rsi = useMemo(() => rsiSeries(close, n), [close, n]);
  const [view, setView] = useState<"chart" | "table">("chart");
  const st = useStepper(n + 5, { interval: 900 });
  const step = Math.min(st.i, n + 4);

  const marks: Mark[] = [];
  const pmarks: Mark[] = [];
  let over = 0;
  let under = 0;
  rsi.forEach((v, i) => {
    if (v === null) return;
    if (v > 70) {
      over++;
      marks.push({ i, y: v, color: C.red, shape: "dot", title: `RSI ${f1(v)} on day ${i + 1}: overbought` });
      pmarks.push({ i, y: close[i], color: C.red, shape: "dot" });
    } else if (v < 30) {
      under++;
      marks.push({ i, y: v, color: C.green, shape: "dot", title: `RSI ${f1(v)} on day ${i + 1}: oversold` });
      pmarks.push({ i, y: close[i], color: C.green, shape: "dot" });
    }
  });
  const valid = rsi.filter((v) => v !== null) as number[];
  const lastR = rsi[N - 1] as number;

  // first RSI value, step by step
  const rows = Array.from({ length: n }, (_, k) => {
    const i = k + 1;
    const d = close[i] - close[i - 1];
    return { day: i + 1, px: close[i], d, g: Math.max(d, 0), l: Math.max(-d, 0) };
  });
  const shown = rows.slice(0, Math.min(step, n));
  const sumG = shown.reduce((a, r) => a + r.g, 0);
  const sumL = shown.reduce((a, r) => a + r.l, 0);
  const avgG = rows.reduce((a, r) => a + r.g, 0) / n;
  const avgL = rows.reduce((a, r) => a + r.l, 0) / n;
  const rs = avgG / avgL;
  const first = toRsi(avgG, avgL);

  return (
    <Figure
      title="RSI lab: from price changes to a 0-100 oscillator"
      caption="Red dots: RSI above 70 (overbought). Green dots: RSI below 30 (oversold). Change the period, then walk through how the very first RSI value is built."
      controls={
        <ControlGrid cols={2}>
          <Slider label="RSI period" value={n} onChange={setN} min={5} max={21} step={1} format={(v) => `${v} days`} hint="The usual default is 14." />
          <Segmented
            label="Show"
            options={[
              { value: "chart", label: "Charts" },
              { value: "table", label: "First value, step by step" },
            ]}
            value={view}
            onChange={setView}
          />
        </ControlGrid>
      }
    >
      {view === "chart" ? (
        <>
          <Panel h={180} label="Close" aria="Price with markers on days when RSI is overbought or oversold" lines={[{ data: close, color: C.blue, width: 1.8 }]} marks={pmarks} />
          <Panel
            h={150}
            label={`RSI (${n})`}
            aria={`RSI with ${n} day period and 70 and 30 bands`}
            domain={[0, 100]}
            lines={[{ data: rsi, color: C.violet, width: 1.8 }]}
            hlines={[
              { y: 70, color: C.red },
              { y: 30, color: C.green },
              { y: 50, color: C.faint, dash: "2 4" },
            ]}
            marks={marks}
          />
          <Readouts cols={4}>
            <Readout label="RSI today" value={f1(lastR)} color={lastR > 70 ? C.red : lastR < 30 ? C.green : undefined} />
            <Readout label="Days above 70" value={String(over)} color={C.red} />
            <Readout label="Days below 30" value={String(under)} color={C.green} />
            <Readout label="Range seen" value={`${f1(Math.min(...valid))} to ${f1(Math.max(...valid))}`} sub="always inside 0 to 100" />
          </Readouts>
          <Narration>
            Overbought is a warning, not a sell order. In a strong run RSI can stay above 70 for weeks (look at the long red stretch), and in a very weak market it can stay below 30. A shorter period makes RSI swing wider and touch the bands more often.
          </Narration>
        </>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ color: C.muted, textAlign: "right" }}>
                  <th className="px-2 py-1 text-left">Day</th>
                  <th className="px-2 py-1">Close</th>
                  <th className="px-2 py-1">Change</th>
                  <th className="px-2 py-1">Gain</th>
                  <th className="px-2 py-1">Loss</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.day} style={{ textAlign: "right", borderTop: `1px solid ${C.grid}` }}>
                    <td className="px-2 py-0.5 text-left">{r.day}</td>
                    <td className="px-2 py-0.5">{f2(r.px)}</td>
                    <td className="px-2 py-0.5">{f2(r.d)}</td>
                    <td className="px-2 py-0.5" style={{ color: r.g > 0 ? C.green : C.faint }}>{f2(r.g)}</td>
                    <td className="px-2 py-0.5" style={{ color: r.l > 0 ? C.red : C.faint }}>{f2(r.l)}</td>
                  </tr>
                ))}
                {step === 0 && (
                  <tr>
                    <td colSpan={5} className="px-2 py-2" style={{ color: C.muted }}>
                      Press Next. Each press adds one day&apos;s change (today&apos;s close minus yesterday&apos;s close).
                    </td>
                  </tr>
                )}
                {step >= 1 && (
                  <tr style={{ textAlign: "right", borderTop: `2px solid ${C.muted}`, fontWeight: 600 }}>
                    <td className="px-2 py-1 text-left" colSpan={3}>
                      Sum so far
                    </td>
                    <td className="px-2 py-1">{f2(sumG)}</td>
                    <td className="px-2 py-1">{f2(sumL)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Readouts cols={4}>
            <Readout label={`Average gain (÷ ${n})`} value={step >= n + 1 ? f2(avgG) : "-"} color={C.green} />
            <Readout label={`Average loss (÷ ${n})`} value={step >= n + 2 ? f2(avgL) : "-"} color={C.red} />
            <Readout label="RS = avg gain ÷ avg loss" value={step >= n + 3 ? f2(rs) : "-"} />
            <Readout label="RSI = 100 − 100 ÷ (1 + RS)" value={step >= n + 4 ? f2(first) : "-"} sub={step >= n + 4 ? `chart value on day ${n + 1}: ${f2(rsi[n])}` : undefined} color={C.violet} />
          </Readouts>
          <StepControls stepper={st} />
          <Narration>
            {step < n
              ? "Collecting the daily changes. A rise counts as a gain and a fall as a loss; the other column gets zero."
              : step === n
                ? `All ${n} changes are in. Divide each total by ${n} to get the averages.`
                : step === n + 1
                  ? "Average gain done. Next, the average loss."
                  : step === n + 2
                    ? "Relative strength is how big the average gain is next to the average loss."
                    : step === n + 3
                      ? "Squash RS onto a 0 to 100 scale. Equal gains and losses give RS 1 and RSI 50."
                      : "Later days update the averages with (previous average × (period − 1) + today's value) ÷ period, so the chart value for the first day matches this table."}
          </Narration>
        </>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. MACD */

export function MacdLab() {
  const [fast, setFast] = useState(12);
  const [slow, setSlow] = useState(26);
  const [sig, setSig] = useState(9);
  const close = DATA.close;
  const slowP = Math.max(slow, fast + 1);
  const m = useMemo(() => macdSeries(close, fast, slowP, sig), [close, fast, slowP, sig]);
  const x = useMemo(() => crosses(m.line, m.signal), [m]);
  const marks: Mark[] = x.map((c) => ({
    i: c.i,
    y: m.line[c.i] as number,
    color: c.dir === 1 ? C.green : C.red,
    shape: c.dir === 1 ? "up" : "down",
    title: c.dir === 1 ? `MACD crosses above signal, day ${c.i + 1}` : `MACD crosses below signal, day ${c.i + 1}`,
  }));
  const pmarks: Mark[] = x.map((c) => ({ i: c.i, y: close[c.i], color: c.dir === 1 ? C.green : C.red, shape: c.dir === 1 ? "up" : "down" }));
  const bars: Bar[] = [];
  m.hist.forEach((v, i) => {
    if (v !== null) bars.push({ i, v, color: v >= 0 ? C.green : C.red });
  });
  const last = N - 1;
  const l = m.line[last] as number;
  const s = m.signal[last] as number;
  const buys = x.filter((c) => c.dir === 1).length;
  const sells = x.length - buys;
  return (
    <Figure
      title="MACD lab"
      caption="MACD line = fast EMA minus slow EMA. Signal line = EMA of the MACD line. Histogram = MACD minus signal. Triangles mark crossovers of the two lines."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Fast EMA" value={fast} onChange={setFast} min={5} max={20} step={1} format={(v) => `${v}`} hint="Default 12" />
          <Slider label="Slow EMA" value={slow} onChange={setSlow} min={15} max={40} step={1} format={(v) => `${Math.max(v, fast + 1)}`} hint="Default 26" />
          <Slider label="Signal EMA" value={sig} onChange={setSig} min={3} max={15} step={1} format={(v) => `${v}`} hint="Default 9" />
        </ControlGrid>
      }
    >
      <Panel h={150} label="Close" aria="Price with MACD crossover markers" lines={[{ data: close, color: C.blue, width: 1.8 }]} marks={pmarks} />
      <Panel
        h={190}
        label={`MACD (${fast}, ${slowP}, ${sig})`}
        aria="MACD line, signal line and histogram"
        lines={[
          { data: m.line, color: C.blue, width: 2 },
          { data: m.signal, color: C.orange, width: 1.8 },
        ]}
        bars={bars}
        hlines={[{ y: 0, color: C.muted, dash: "none" }]}
        marks={marks}
      />
      <Key
        items={[
          { label: "MACD (fast line)", color: C.blue },
          { label: "Signal (slow line)", color: C.orange },
          { label: "Histogram: green above 0, red below 0", color: C.green },
        ]}
      />
      <Readouts cols={4}>
        <Readout label="MACD today" value={f2(l)} color={l >= 0 ? C.green : C.red} sub={l >= 0 ? "above zero: confirmed bull zone" : "below zero: confirmed bear zone"} />
        <Readout label="Signal today" value={f2(s)} />
        <Readout label="Histogram" value={f2(l - s)} sub={l > s ? "fast above slow line" : "fast below slow line"} />
        <Readout label="Crossovers" value={`${buys} up, ${sells} down`} />
      </Readouts>
      <Narration>
        The histogram is the gap between the two lines: it widens when momentum builds and shrinks before a crossover, so it hints at the cross early. Raise the slow period and the lines get smoother but later. Several crossovers in the flat stretches are false signals: use MACD together with price action, and treat a zero-line cross as context, not as a trade trigger.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. ADX, OBV, RSC */

export function StrengthLab() {
  const [view, setView] = useState<"adx" | "obv" | "rsc">("adx");
  const [n, setN] = useState(14);
  const [wait, setWait] = useState(20);
  const { close, high, low, vol, bench } = DATA;
  const a = useMemo(() => adxSeries(high, low, close, n), [high, low, close, n]);
  const obv = useMemo(() => obvSeries(close, vol), [close, vol]);
  const obv20 = useMemo(() => sma(obv, 20), [obv]);
  const rsc = useMemo(() => close.map((c, i) => ((c / bench[i]) / (close[0] / bench[0])) * 100), [close, bench]);
  const stockRb = close.map((c) => (c / close[0]) * 100);
  const benchRb = bench.map((b) => (b / bench[0]) * 100);

  const dmi = useMemo(() => crosses(a.pdi, a.mdi), [a]);
  let good = 0;
  let ignored = 0;
  const amarks: Mark[] = [];
  for (const c of dmi) {
    const cur = a.adx[c.i];
    const prev = a.adx[c.i - 1];
    const strong = cur !== null && prev !== null && cur > 25 && cur > prev;
    if (strong) {
      good++;
      amarks.push({ i: c.i, y: close[c.i], color: c.dir === 1 ? C.green : C.red, shape: c.dir === 1 ? "up" : "down", title: c.dir === 1 ? "Buy signal: +DI crosses above -DI with ADX above 25 and rising" : "Sell signal: -DI crosses above +DI with ADX above 25 and rising" });
    } else {
      ignored++;
      amarks.push({ i: c.i, y: close[c.i], color: C.faint, shape: "ring", title: "DMI cross ignored: ADX weak or not rising" });
    }
  }
  const adxVals = a.adx.filter((v) => v !== null) as number[];
  const lastAdx = a.adx[N - 1];

  const oc = useMemo(() => crosses(obv, obv20), [obv, obv20]);
  const omarks: Mark[] = oc.map((c) => ({ i: c.i, y: obv[c.i], color: c.dir === 1 ? C.green : C.red, shape: c.dir === 1 ? "up" : "down", title: c.dir === 1 ? "OBV crosses above its 20-day average: buy" : "OBV crosses below its 20-day average: sell" }));
  const vbars: Bar[] = vol.map((v, i) => ({ i, v, color: i > 0 && close[i] < close[i - 1] ? C.red : C.green }));

  const rmarks: Mark[] = [];
  let below = 0;
  rsc.forEach((v, i) => {
    if (v < 100) below++;
    else {
      if (i > 0 && rsc[i - 1] < 100 && below >= wait) rmarks.push({ i, y: v, color: C.green, shape: "up", title: `RSC crosses above 100 after ${below} days below` });
      below = 0;
    }
  });
  const lastRsc = rsc[N - 1];
  const daysAbove = rsc.filter((v) => v > 100).length;

  return (
    <Figure
      title="Strength, volume and relative strength"
      caption="Three more indicators on the same synthetic stock: ADX (how strong is the trend), OBV (is volume backing the move), RSC (is it beating a benchmark)."
      controls={
        <>
          <Segmented
            options={[
              { value: "adx", label: "ADX and DMI" },
              { value: "obv", label: "On Balance Volume" },
              { value: "rsc", label: "Relative strength (RSC)" },
            ]}
            value={view}
            onChange={setView}
          />
          {view === "adx" && <Slider label="ADX period" value={n} onChange={setN} min={7} max={21} step={1} format={(v) => `${v} bars`} hint="Default 14" />}
          {view === "rsc" && <Slider label="Must have stayed below 100 for at least" value={wait} onChange={setWait} min={1} max={40} step={1} format={(v) => `${v} days`} />}
        </>
      }
    >
      {view === "adx" && (
        <>
          <Panel h={170} label="Close (triangle: valid signal, grey ring: ignored)" aria="Price with ADX-confirmed buy and sell signals" lines={[{ data: close, color: C.blue, width: 1.8 }]} marks={amarks} />
          <Panel
            h={170}
            label={`ADX (${n}) with +DI and -DI`}
            aria="ADX line with plus DI and minus DI and the 25 level"
            domain={[0, 70]}
            lines={[
              { data: a.adx, color: C.blue, width: 2.4 },
              { data: a.pdi, color: C.green, width: 1.4 },
              { data: a.mdi, color: C.red, width: 1.4 },
            ]}
            hlines={[{ y: 25, color: C.muted }]}
          />
          <Key
            items={[
              { label: "ADX (strength only)", color: C.blue },
              { label: "+DI", color: C.green },
              { label: "-DI", color: C.red },
              { label: "25 level", color: C.muted, dash: true },
            ]}
          />
          <Readouts cols={4}>
            <Readout label="ADX today" value={f1(lastAdx)} color={lastAdx !== null && lastAdx > 25 ? C.green : C.muted} sub={lastAdx !== null && lastAdx > 25 ? "strong trend" : "weak or no trend"} />
            <Readout label="Highest ADX" value={f1(Math.max(...adxVals))} />
            <Readout label="DMI crosses taken" value={String(good)} sub="ADX above 25 and rising" color={C.green} />
            <Readout label="DMI crosses ignored" value={String(ignored)} sub="ADX weak" />
          </Readouts>
          <Narration>
            ADX never says up or down: it only says how strong the trend is. The direction comes from the DMI lines. Buy when +DI crosses above -DI while ADX is rising through 25; sell when -DI crosses above +DI under the same condition. Grey rings are crosses in a weak-ADX market, which the workbook says to avoid.
          </Narration>
        </>
      )}
      {view === "obv" && (
        <>
          <Panel h={150} label="Close" aria="Price with OBV crossover markers" lines={[{ data: close, color: C.blue, width: 1.8 }]} marks={omarks.map((m) => ({ ...m, y: close[m.i] }))} />
          <Panel h={90} label="Volume (thousand shares), red on down days" aria="Daily volume bars" bars={vbars} lines={[]} />
          <Panel
            h={170}
            label="OBV and its 20-day average"
            aria="On balance volume with its 20 day average"
            lines={[
              { data: obv, color: C.blue, width: 1.8 },
              { data: obv20, color: C.orange, width: 2 },
            ]}
            marks={omarks}
          />
          <Key
            items={[
              { label: "OBV (OBV 1)", color: C.blue },
              { label: "20-day average (OBV 20)", color: C.orange },
            ]}
          />
          <Readouts cols={3}>
            <Readout label="OBV today" value={String(Math.round(obv[N - 1]))} sub="thousand shares, running total" />
            <Readout label="OBV vs its 20-day average" value={obv[N - 1] > (obv20[N - 1] as number) ? "above" : "below"} color={obv[N - 1] > (obv20[N - 1] as number) ? C.green : C.red} />
            <Readout label="Crosses" value={`${oc.filter((c) => c.dir === 1).length} up, ${oc.filter((c) => c.dir === -1).length} down`} />
          </Readouts>
          <Narration>
            Each day adds its whole volume to the running total if the close is higher than yesterday, and subtracts it if the close is lower. OBV should rise with prices and fall with prices. When price makes a new high but OBV does not, buying pressure is fading, and volume often turns before price does.
          </Narration>
        </>
      )}
      {view === "rsc" && (
        <>
          <Panel h={170} label="Stock and benchmark, both rebased to 100" aria="Stock and benchmark index rebased to 100" lines={[{ data: stockRb, color: C.blue, width: 2 }, { data: benchRb, color: C.faint, width: 2, dash: "4 3" }]} />
          <Panel
            h={150}
            label="RSC = (stock ÷ benchmark) rebased to 100"
            aria="Relative strength comparative line with the 100 level"
            lines={[{ data: rsc, color: C.violet, width: 2 }]}
            hlines={[{ y: 100, color: C.muted }]}
            marks={rmarks}
          />
          <Key
            items={[
              { label: "Stock", color: C.blue },
              { label: "Benchmark index", color: C.faint, dash: true },
              { label: "RSC", color: C.violet },
            ]}
          />
          <Readouts cols={3}>
            <Readout label="RSC today" value={f1(lastRsc)} color={lastRsc > 100 ? C.green : C.red} sub={lastRsc > 100 ? "outperforming the benchmark" : "underperforming the benchmark"} />
            <Readout label="Days above 100" value={`${daysAbove} of ${N}`} />
            <Readout label="Turn-up signals" value={String(rmarks.length)} sub="long under 100, then cross above" color={C.green} />
          </Readouts>
          <Narration>
            RSC divides the stock by the benchmark and sets the starting value to 100. Above 100 means the stock has beaten the index since the start; below 100 means it has lagged. The workbook calls it a good buy set-up when RSC stays under 100 for a long time and then turns up through 100. The slider decides what &quot;a long time&quot; means here.
          </Narration>
        </>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 5. divergence spotter */

type DivKind = "bear" | "bull" | "confirmUp" | "confirmDown";
type DivChart = { close: number[]; rsi: N_[]; kind: DivKind; p1: number; p2: number };

const LEAD = 22;
const DIV_KINDS: DivKind[] = ["bear", "bull", "confirmUp", "confirmDown"];

function buildDiv(intended: DivKind, seed: number): DivChart {
  const dir = intended === "bear" || intended === "confirmUp" ? 1 : -1;
  const weak = intended === "bear" || intended === "bull";
  const legs: [number, number][] = [
    [8, weak ? 0.022 : 0.012],
    [7, -0.012],
    weak ? [16, 0.009] : [16, 0.02],
  ];
  const rng = mulberry32(seed);
  const close: number[] = [100];
  for (let i = 0; i < LEAD; i++) close.push(close[close.length - 1] * (1 + 0.005 * randn(rng)));
  for (const [len, g] of legs) for (let i = 0; i < len; i++) close.push(close[close.length - 1] * (1 + dir * g + 0.004 * randn(rng)));
  const rsi = rsiSeries(close, 14);
  const e2 = LEAD + 1 + legs[0][0] + legs[1][0];
  const better = (a: number, b: number) => (dir === 1 ? a > b : a < b);
  let p1 = LEAD;
  for (let i = LEAD; i <= e2; i++) if (better(close[i], close[p1])) p1 = i;
  let p2 = e2;
  for (let i = e2; i < close.length; i++) if (better(close[i], close[p2])) p2 = i;
  const r1 = rsi[p1] as number;
  const r2_ = rsi[p2] as number;
  let kind: DivKind;
  if (dir === 1) kind = close[p2] > close[p1] ? (r2_ < r1 ? "bear" : "confirmUp") : "confirmDown";
  else kind = close[p2] < close[p1] ? (r2_ > r1 ? "bull" : "confirmDown") : "confirmUp";
  return { close: close.map(r2), rsi, kind, p1, p2 };
}

function makeDiv(round: number): DivChart {
  const intended = DIV_KINDS[Math.floor(mulberry32(round * 7919 + 13)() * 4)];
  let out = buildDiv(intended, round * 1000);
  for (let k = 0; k < 60 && out.kind !== intended; k++) out = buildDiv(intended, round * 1000 + k);
  return out;
}

export function DivergenceSpotter() {
  const [round, setRound] = useState(1);
  const [pickd, setPickd] = useState<"bear" | "bull" | "none" | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const ch = useMemo(() => makeDiv(round), [round]);
  const truth: "bear" | "bull" | "none" = ch.kind === "bear" ? "bear" : ch.kind === "bull" ? "bull" : "none";
  const done = pickd !== null;
  const nPts = ch.close.length;
  const pmarks: Mark[] = done ? [ch.p1, ch.p2].map((i) => ({ i, y: ch.close[i], color: C.orange, shape: "ring" as const, title: `Price ${f2(ch.close[i])}` })) : [];
  const rmarks: Mark[] = done ? [ch.p1, ch.p2].map((i) => ({ i, y: ch.rsi[i] as number, color: C.orange, shape: "ring" as const, title: `RSI ${f1(ch.rsi[i])}` })) : [];
  const upSide = ch.kind === "bear" || ch.kind === "confirmUp";
  const word = upSide ? ["high", "peak"] : ["low", "trough"];

  const answer = (v: "bear" | "bull" | "none") => {
    if (pickd !== null) return;
    setPickd(v);
    setScore((s) => ({ right: s.right + (v === truth ? 1 : 0), total: s.total + 1 }));
  };
  const next = () => {
    setRound((r) => r + 1);
    setPickd(null);
  };

  let feedback: ReactNode = "Compare the two highlighted swings in price and in RSI before you answer.";
  if (done) {
    const p = `price ${f2(ch.close[ch.p1])} then ${f2(ch.close[ch.p2])}`;
    const r = `RSI ${f1(ch.rsi[ch.p1])} then ${f1(ch.rsi[ch.p2])}`;
    const why =
      truth === "bear"
        ? `Price made a higher ${word[0]} (${p}) but RSI made a lower one (${r}): the stock is losing upward momentum. That is a bearish divergence, an early sell warning.`
        : truth === "bull"
          ? `Price made a lower ${word[0]} (${p}) but RSI made a higher one (${r}): downward momentum is fading. That is a bullish divergence, an early buy signal.`
          : `Price and RSI moved the same way (${p}; ${r}), so the indicator confirms the trend. No divergence here.`;
    feedback = (
      <>
        <strong style={{ color: pickd === truth ? C.green : C.red }}>{pickd === truth ? "Correct. " : "Not quite. "}</strong>
        {why}
      </>
    );
  }

  return (
    <Figure
      title="Divergence spotter"
      caption="Each chart is generated in code and RSI(14) is computed from it. Decide what the last two swings say, then check the numbers."
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => answer("bear")} variant="secondary" disabled={done}>
            Bearish divergence
          </Button>
          <Button onClick={() => answer("bull")} variant="secondary" disabled={done}>
            Bullish divergence
          </Button>
          <Button onClick={() => answer("none")} variant="secondary" disabled={done}>
            No divergence (RSI confirms)
          </Button>
          <Button onClick={next} variant="primary" disabled={!done}>
            Next chart
          </Button>
        </div>
      }
    >
      <Panel h={170} n={nPts} label="Close" aria="Generated price chart" lines={[{ data: ch.close, color: C.blue, width: 1.8 }]} marks={pmarks} />
      <Panel h={140} n={nPts} label="RSI (14)" aria="RSI of the generated chart" domain={[0, 100]} lines={[{ data: ch.rsi, color: C.violet, width: 1.8 }]} hlines={[{ y: 70, color: C.red }, { y: 30, color: C.green }]} marks={rmarks} />
      <Readouts cols={2}>
        <Readout label="Your score" value={`${score.right} of ${score.total}`} />
        <Readout label="Chart number" value={String(round)} />
      </Readouts>
      <Narration>{feedback}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ exam drill */

type Fact = readonly [string, string, readonly string[]];

const FACTS: Fact[] = [
  ["A moving average is best described as", "A lagging indicator that smooths prices", ["A leading indicator that predicts reversals", "A volume-based indicator", "An indicator of valuation", "A measure of trend strength only"]],
  ["In an uptrend described by the 13, 21 and 34 EMA combination, the correct order is", "Price > 13 EMA > 21 EMA > 34 EMA", ["Price < 13 EMA < 21 EMA < 34 EMA", "13 EMA > Price > 34 EMA > 21 EMA", "34 EMA > 21 EMA > 13 EMA > Price", "All three EMAs equal the price"]],
  ["The 13, 21 and 34 periods used for the three EMAs come from the", "Fibonacci series", ["Dow Theory", "Elliott wave count", "Fixed trading-day calendar", "Lunar cycle"]],
  ["In a bull market, price usually finds support around its", "34 EMA", ["13 EMA", "RSI of 70", "Zero line of the MACD", "Previous day's volume"]],
  ["The default MACD line is the difference between the", "12-period EMA and the 26-period EMA", ["12-period EMA and the 9-period EMA", "26-period EMA and the 9-period EMA", "21-period EMA and the 34-period EMA", "14-period RSI and the 26-period EMA"]],
  ["The MACD slow (signal) line is", "A 9-period EMA of the MACD line", ["A 26-period EMA of the price", "A 14-period average of the RSI", "A 20-period average of volume", "A 12-period SMA of the price"]],
  ["Price makes a higher high but MACD makes a lower high. This suggests", "The stock is losing upward momentum", ["The uptrend is accelerating", "The stock is about to fall for sure", "The volume is rising", "The stock is outperforming the index"]],
  ["The workbook's view on a MACD crossover of the zero baseline is that it", "Should not be used for trading", ["Is the strongest buy signal", "Is a sell signal", "Confirms the ADX reading", "Marks the end of the trend"]],
  ["The RSI is displayed as an oscillator on a scale of", "0 to 100", ["-100 to +100", "0 to 25", "0 to 1,000", "1 to 10"]],
  ["A stock is usually considered overbought and oversold when RSI is, respectively,", "Above 70 and below 30", ["Above 30 and below 70", "Above 50 and below 50", "Above 100 and below 0", "Above 25 and below 10"]],
  ["In a bull market, RSI will rarely fall below about", "44-45", ["10-15", "25-30", "60-65", "70-75"]],
  ["In a bear market, RSI will rarely rise above about", "50-55", ["20-25", "70-75", "90-95", "10-15"]],
  ["The stock makes a new low but RSI does not. This is called", "Bullish divergence", ["Bearish divergence", "A golden cross", "A confirmed downtrend", "A buying climax"]],
  ["The stock makes a new high but RSI does not. This is called", "Bearish divergence", ["Bullish divergence", "A confirmed uptrend", "An oversold signal", "A trend continuation"]],
  ["RSI tends to work best in a market that is", "In a trading range", ["In a steady one-way bull run", "Gapping up on sudden news", "In a steady one-way bear run", "Driven only by news"]],
  ["The ADX measures", "The strength of a trend, not its direction", ["The direction of a trend only", "Overbought and oversold levels", "Volume on up days", "Relative performance against an index"]],
  ["The default ADX setting is", "14 bars", ["9 bars", "26 bars", "34 bars", "50 bars"]],
  ["An ADX reading below 25 is generally taken as", "A weak or no trend", ["A strong uptrend", "A strong downtrend", "A sell signal", "A buy signal"]],
  ["Buy signal from the directional indicators is", "+DMI crosses above -DMI while ADX is rising", ["-DMI crosses above +DMI while ADX is rising", "+DMI crosses above -DMI while ADX is weak and falling", "ADX falls below 25", "ADX falls below the RSI"]],
  ["An RSC value above 100 means the stock is", "Outperforming the benchmark", ["Underperforming the benchmark", "Overbought", "In a downtrend", "Trading above its 34 EMA"]],
  ["Relative Strength Comparative (RSC) is built from", "A ratio of one security's price to another's, normalised to 100", ["The 14-day average gain divided by loss", "The difference of two EMAs", "Cumulative volume", "A 20-day price range"]],
  ["On Balance Volume adds the day's volume when the close is", "Higher than the previous close", ["Lower than the previous close", "Equal to the open", "Above the 34 EMA", "Above the 20-day average volume"]],
  ["The OBV line is normally read together with its", "20-period average", ["9-period average", "14-period average", "200-day average of price", "26-period average"]],
  ["Price makes a higher high but OBV does not. This most likely means", "Buying pressure is fading", ["Buying pressure is rising", "The ADX is above 25", "RSI must be above 70", "A new uptrend has started"]],
  ["Between price and volume, the workbook says that volume often", "Gives advance warning, moving before price", ["Always lags price", "Is irrelevant", "Matches price exactly", "Moves only with the Nifty"]],
  ["The workbook advises avoiding a stock when its weekly or monthly MACD is", "Clearly trending down", ["Above the zero line", "Trending up", "Flat", "Showing a crossover"]],
  ["A reading of RSI above 100 is", "Impossible: RSI is capped at 100", ["Normal in a very strong bull market", "A sell signal", "Common in small-cap stocks", "A sign of high ADX"]],
];

const fix = (v: number) => String(r2(v));

function factQ(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const ch = choices(rng, f[1], f[2]);
  return { prompt: f[0], options: ch.options, answer: ch.answer, solution: <>The workbook&apos;s answer: {f[1]}.</> };
}

function smaQ(rng: Rng): DrillQuestion {
  const base = ri(rng, 20, 90) * 10;
  const p = Array.from({ length: 5 }, () => base + ri(rng, -4, 4) * 5);
  const sum = p.reduce((a, b) => a + b, 0);
  const avg = sum / 5;
  const ch = choices(rng, avg, [(p[0] + p[4]) / 2, sum / 4, p[4], Math.max(...p)]);
  return {
    prompt: `Closing prices of Kaveri Foods over five days: ₹ ${p.join(", ₹ ")}. What is the 5-day simple moving average?`,
    options: ch.options.map((v) => money(v)),
    answer: ch.answer,
    solution: (
      <>
        SMA = sum ÷ 5 = {sum} ÷ 5 = ₹ {fix(avg)}. In Excel: <code>=AVERAGE(B2:B6)</code>.
      </>
    ),
  };
}

function emaMultQ(rng: Rng): DrillQuestion {
  const n = pick(rng, [9, 12, 13, 21, 26, 34]);
  const k = 2 / (n + 1);
  const ch = choices(rng, r2(k), [r2(1 / n), r2(2 / n), r2(2 / (n - 1)), r2(1 / (n + 1))]);
  return {
    prompt: `What is the smoothing multiplier of a ${n}-period EMA? (answers to 2 decimals)`,
    options: ch.options.map((v) => v.toFixed(2)),
    answer: ch.answer,
    solution: (
      <>
        k = 2 ÷ (n + 1) = 2 ÷ {n + 1} = {(2 / (n + 1)).toFixed(4)}, which rounds to {r2(k).toFixed(2)}. In Excel: <code>=2/({n}+1)</code>.
      </>
    ),
  };
}

function emaStepQ(rng: Rng): DrillQuestion {
  const [n, unit] = pick(rng, [
    [4, 5],
    [9, 5],
    [19, 10],
  ] as const);
  const k = 2 / (n + 1);
  const prev = ri(rng, 40, 120) * 5;
  const m = ri(rng, -8, 8) || 5;
  const price = prev + m * unit;
  const ema1 = prev + (price - prev) * k;
  const ch = choices(rng, ema1, [(prev + price) / 2, price, prev + (price - prev) / n, prev - (price - prev) * k]);
  return {
    prompt: `A ${n}-period EMA stood at ₹ ${prev} yesterday. Today's close is ₹ ${price}. What is today's EMA?`,
    options: ch.options.map((v) => money(v)),
    answer: ch.answer,
    solution: (
      <>
        k = 2 ÷ ({n} + 1) = {r2(k)}. EMA = (price − previous EMA) × k + previous EMA = ({price} − {prev}) × {r2(k)} + {prev} = ₹ {fix(ema1)}. In Excel: <code>=({price}-{prev})*2/({n}+1)+{prev}</code>.
      </>
    ),
    shortcut: "Move the EMA towards today's price by the fraction k of the gap.",
  };
}

function rsiQ(rng: Rng): DrillQuestion {
  const rsv = pick(rng, [1.5, 2, 3, 4]);
  const l = pick(rng, [2, 4, 6, 8]);
  const g = l * rsv;
  const rsiV = 100 - 100 / (1 + rsv);
  const ch = choices(rng, rsiV, [100 - 100 / rsv, (100 * l) / (g + l), rsv * 10, 100 * rsv / (rsv + 2)]);
  return {
    prompt: `Over the RSI period, a stock's average gain is ₹ ${g} and its average loss is ₹ ${l}. What is the RSI?`,
    options: ch.options.map((v) => fix(v)),
    answer: ch.answer,
    solution: (
      <>
        RS = {g} ÷ {l} = {rsv}. RSI = 100 − 100 ÷ (1 + RS) = 100 − 100 ÷ {r2(1 + rsv)} = {fix(rsiV)}. In Excel: <code>=100-100/(1+{g}/{l})</code>.
      </>
    ),
    shortcut: "RSI = 100 × avg gain ÷ (avg gain + avg loss).",
  };
}

function macdQ(rng: Rng): DrillQuestion {
  const slow = ri(rng, 40, 120) * 5;
  const fastE = slow + ri(rng, 1, 8) * 2.5 * (rng() < 0.5 ? -1 : 1);
  const macd = fastE - slow;
  const sig = r2(macd - ri(rng, 1, 4) * 0.5 * (rng() < 0.5 ? -1 : 1));
  const hist = macd - sig;
  const wantHist = rng() < 0.5;
  const target = wantHist ? hist : macd;
  const ch = choices(rng, target, wantHist ? [macd, -hist, macd + sig, sig - macd + 0.5] : [-macd, macd + sig, slow - fastE + 1, fastE]);
  return {
    prompt: wantHist
      ? `A stock's 12-period EMA is ${fix(fastE)} and its 26-period EMA is ${fix(slow)}. The 9-period signal line is ${fix(sig)}. MACD line = 12 EMA − 26 EMA. What is the histogram (MACD line − signal line)?`
      : `A stock's 12-period EMA is ${fix(fastE)} and its 26-period EMA is ${fix(slow)}. What is the MACD line (12 EMA − 26 EMA)?`,
    options: ch.options.map((v) => fix(v)),
    answer: ch.answer,
    solution: wantHist ? (
      <>
        MACD = {fix(fastE)} − {fix(slow)} = {fix(macd)}. Histogram = {fix(macd)} − {fix(sig)} = {fix(hist)}. A positive histogram means the MACD line is above the signal line. In Excel: <code>=({fix(fastE)}-{fix(slow)})-{fix(sig)}</code>.
      </>
    ) : (
      <>
        MACD = {fix(fastE)} − {fix(slow)} = {fix(macd)}. {macd >= 0 ? "Above the zero line: the confirmed-bull side." : "Below the zero line: the confirmed-bear side."}
      </>
    ),
  };
}

function obvQ(rng: Rng): DrillQuestion {
  const prices: number[] = [ri(rng, 100, 140)];
  for (let i = 0; i < 4; i++) prices.push(prices[i] + ri(rng, 1, 6) * (rng() < 0.5 ? -1 : 1));
  const vols = Array.from({ length: 5 }, () => ri(rng, 2, 9) * 10);
  let obv = 0;
  const parts: string[] = [];
  for (let i = 1; i < 5; i++) {
    const s = prices[i] > prices[i - 1] ? 1 : -1;
    obv += s * vols[i];
    parts.push(`${s > 0 ? "+" : "−"}${vols[i]}`);
  }
  const total = vols.slice(1).reduce((a, b) => a + b, 0);
  const ch = choices(rng, obv, [total, -obv, obv + vols[0], obv - vols[0]]);
  return {
    prompt: `Closes (₹) over five days: ${prices.join(", ")}. Volumes (thousand shares): ${vols.join(", ")}. OBV is 0 at the end of day 1. What is OBV at the end of day 5 (in thousand shares)?`,
    options: ch.options.map(String),
    answer: ch.answer,
    solution: (
      <>
        Add the volume on days the close rose and subtract it on days it fell: {parts.join(" ")} = {obv}. Day 1 only sets the starting point.
      </>
    ),
  };
}

function rscQ(rng: Rng): DrillQuestion {
  const [a, b] = pick(rng, [
    [1.5, 1.2],
    [1.2, 1.5],
    [0.9, 1.2],
    [1.05, 1.5],
    [1.8, 1.2],
    [0.8, 1.6],
  ] as const);
  const s0 = pick(rng, [200, 400]);
  const b0 = pick(rng, [1000, 2000]);
  const s1 = Math.round(s0 * a);
  const b1 = Math.round(b0 * b);
  const rscV = ((s1 / b1) / (s0 / b0)) * 100;
  const ch = choices(rng, rscV, [a * 100, 100 + (a - b) * 100, (b / a) * 100]);
  return {
    prompt: `A stock moved from ₹ ${s0} to ₹ ${s1} while the Nifty-type index moved from ${b0} to ${b1}. With RSC set to 100 at the start, what is the RSC now?`,
    options: ch.options.map((v) => fix(v)),
    answer: ch.answer,
    solution: (
      <>
        RSC = ({s1} ÷ {b1}) ÷ ({s0} ÷ {b0}) × 100 = {fix(rscV)}. {rscV > 100 ? "Above 100: the stock has outperformed the benchmark." : "Below 100: the stock has underperformed the benchmark."} In Excel: <code>=({s1}/{b1})/({s0}/{b0})*100</code>.
      </>
    ),
  };
}

function caseQ(rng: Rng, force?: number): DrillQuestion {
  return { ...caseQPart(rng, force), caselet: true };
}

function caseQPart(rng: Rng, force?: number): DrillQuestion {
  // five closes and volumes, no ties
  let c: number[] = [];
  let ok = false;
  while (!ok) {
    c = [ri(rng, 40, 80) * 5];
    for (let i = 0; i < 4; i++) c.push(c[i] + ri(rng, 1, 5) * 5 * (rng() < 0.5 ? -1 : 1));
    ok = c.every((v, i) => i === 0 || v !== c[i - 1]) && c.every((v) => v > 0);
  }
  const v = Array.from({ length: 5 }, () => ri(rng, 2, 9) * 10);
  const avg = c.reduce((a, b) => a + b, 0) / 5;
  let obv = 0;
  let G = 0;
  let L = 0;
  for (let i = 1; i < 5; i++) {
    const d = c[i] - c[i - 1];
    obv += d > 0 ? v[i] : -v[i];
    if (d > 0) G += d;
    else L -= d;
  }
  const rsiV = (100 * G) / (G + L);
  const above = c[4] > avg;
  const q = force === undefined ? ri(rng, 1, 4) : force + 1;
  const data = (
    <>
      Sahyadri Cement Ltd, last five closes (₹): {c.join(", ")}. Volumes (thousand shares): {v.join(", ")}. Treat OBV as 0 at the end of day 1, and compute a first RSI from the four changes.
    </>
  );
  if (q === 1) {
    const ch = choices(rng, avg, [(c[0] + c[4]) / 2, c.reduce((a, b) => a + b, 0) / 4, c[4], Math.max(...c)]);
    return { prompt: <>{data} Question 1 of 4: what is the 5-day SMA of the closes?</>, options: ch.options.map((x) => money(x)), answer: ch.answer, solution: <>({c.join(" + ")}) ÷ 5 = ₹ {fix(avg)}. Excel: <code>=AVERAGE(B2:B6)</code>.</> };
  }
  if (q === 2) {
    const ch = choices(rng, obv, [-obv, v.slice(1).reduce((a, b) => a + b, 0), obv + v[0], obv - v[0]]);
    return { prompt: <>{data} Question 2 of 4: what is the OBV at the end of day 5 (thousand shares)?</>, options: ch.options.map(String), answer: ch.answer, solution: <>Add volume when the close rises, subtract when it falls, over days 2 to 5: result {obv}.</> };
  }
  if (q === 3) {
    const ch = choices(rng, rsiV, [(100 * L) / (G + L), 100 - rsiV + 5, G / L, 100 * G / (G + L) + 10]);
    return { prompt: <>{data} Question 3 of 4: what is the RSI from the four changes?</>, options: ch.options.map((x) => fix(x)), answer: ch.answer, solution: <>Total gain {G}, total loss {L} (the period cancels out). RSI = 100 × {G} ÷ ({G} + {L}) = {fix(rsiV)}.</> };
  }
  const opts = ["Above the SMA", "Below the SMA", "Equal to the SMA", "Cannot be compared"];
  return {
    prompt: <>{data} Question 4 of 4: how does the last close compare with the 5-day SMA?</>,
    options: opts,
    answer: above ? 0 : c[4] < avg ? 1 : 2,
    solution: <>SMA is {fix(avg)} and the last close is {c[4]}, so the close is {c[4] > avg ? "above" : c[4] < avg ? "below" : "equal to"} its average.</>,
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 11);
  if (t <= 4) return factQ(rng);
  if (t === 5) return smaQ(rng);
  if (t === 6) return rng() < 0.5 ? emaMultQ(rng) : emaStepQ(rng);
  if (t === 7) return emaStepQ(rng);
  if (t === 8) return rsiQ(rng);
  if (t === 9) return rng() < 0.5 ? macdQ(rng) : obvQ(rng);
  if (t === 10) return rscQ(rng);
  return caseQ(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseQ(mulberry32(seed), k));
}
