"use client";

import { useMemo, useState, type PointerEvent } from "react";
import { Area, Bars, Dot, FnPath, HLine, Label, Legend, Plot, Rect, Seg, VLine, eventToData, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { betaCdf, betaPdf, clamp, exponentialPdf, gammaPdf, incGamma, normalCdf, normalPdf } from "@/lib/stats";
import { exponential, mulberry32, randn, type Rng } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { binCounts, invertCdf, niceMax, peakOf } from "./_shared-b";

// ------------------------------------------------------------------
// 1. PDF explorer: drag two bounds, read P(a < X < b), linked CDF.
// ------------------------------------------------------------------

type DistKey = "uniform" | "normal" | "exponential" | "beta" | "gamma";

type Params = { lo: number; hi: number; mu: number; sigma: number; rate: number; alpha: number; beta: number; k: number; theta: number };

const P0: Params = { lo: -1.5, hi: 2, mu: 0, sigma: 1, rate: 1, alpha: 2, beta: 5, k: 3, theta: 1.5 };

const BOUNDS0: Record<DistKey, [number, number]> = {
  uniform: [-1, 1],
  normal: [-1, 1],
  exponential: [0.5, 2],
  beta: [0.1, 0.4],
  gamma: [2, 6],
};

type Dist = {
  pdf: (x: number) => number;
  cdf: (x: number) => number;
  domain: [number, number];
  mean: number;
  sd: number;
  cap: number;
};

function makeDist(key: DistKey, p: Params): Dist {
  switch (key) {
    case "uniform": {
      const w = p.hi - p.lo;
      return {
        pdf: (x) => (x >= p.lo && x <= p.hi ? 1 / w : 0),
        cdf: (x) => clamp((x - p.lo) / w, 0, 1),
        domain: [-4, 4],
        mean: (p.lo + p.hi) / 2,
        sd: w / Math.sqrt(12),
        cap: Infinity,
      };
    }
    case "normal":
      return {
        pdf: (x) => normalPdf(x, p.mu, p.sigma),
        cdf: (x) => normalCdf(x, p.mu, p.sigma),
        domain: [-8, 8],
        mean: p.mu,
        sd: p.sigma,
        cap: Infinity,
      };
    case "exponential":
      return {
        pdf: (x) => exponentialPdf(x, p.rate),
        cdf: (x) => (x <= 0 ? 0 : 1 - Math.exp(-p.rate * x)),
        domain: [-0.5, 8],
        mean: 1 / p.rate,
        sd: 1 / p.rate,
        cap: Infinity,
      };
    case "beta": {
      const s = p.alpha + p.beta;
      return {
        pdf: (x) => betaPdf(x, p.alpha, p.beta),
        cdf: (x) => betaCdf(x, p.alpha, p.beta),
        domain: [0, 1],
        mean: p.alpha / s,
        sd: Math.sqrt((p.alpha * p.beta) / (s * s * (s + 1))),
        cap: 6,
      };
    }
    default:
      return {
        pdf: (x) => gammaPdf(x, p.k, 1 / p.theta),
        cdf: (x) => (x <= 0 ? 0 : incGamma(p.k, x / p.theta)),
        domain: [0, 20],
        mean: p.k * p.theta,
        sd: Math.sqrt(p.k) * p.theta,
        cap: 2,
      };
  }
}

function describe(key: DistKey, p: Params, d: Dist): string {
  switch (key) {
    case "uniform": {
      const h = 1 / (p.hi - p.lo);
      return h > 1
        ? `Flat at height 1/(max − min) = ${fmt(h, 2)}. That's above 1 and perfectly legal: a density only has to have total area 1.`
        : `Flat at height 1/(max − min) = ${fmt(h, 2)}. Squeeze the support below width 1 and the height climbs above 1. Still a valid density.`;
    }
    case "normal":
      return `Bell curve centered at μ = ${fmt(p.mu, 1)} with spread σ = ${fmt(p.sigma, 2)}. Press ±1 SD, ±2 SD, ±3 SD to see the 68–95–99.7 rule.`;
    case "exponential":
      return `Waiting time between random events at rate λ = ${fmt(p.rate, 2)}. Tallest at 0 with a long right tail, so the mean 1/λ = ${fmt(d.mean, 2)} sits right of the median ln 2/λ = ${fmt(Math.LN2 / p.rate, 2)}. Try ±1 SD: 86.5%, not 68%.`;
    case "beta":
      return `Lives on [0, 1], so it can describe an unknown probability. Mean α/(α + β) = ${fmt(d.mean, 3)}. α = β = 1 is flat; both below 1 piles mass at the edges.`;
    default:
      return `Waiting for the k-th event: for whole k, a sum of k independent exponential waits with mean θ. Mean kθ = ${fmt(d.mean, 2)}; skewed right, looking more normal as k grows.`;
  }
}

export function PdfExplorer() {
  const [key, setKey] = useState<DistKey>("normal");
  const [p, setP] = useState<Params>(P0);
  const [[a, b], setAB] = useState<[number, number]>(BOUNDS0.normal);
  const [target, setTarget] = useState<[number, number] | null>(null);

  const d = makeDist(key, p);
  const [x0, x1] = d.domain;
  const span = x1 - x0;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const Fa = d.cdf(lo);
  const Fb = d.cdf(hi);
  const prob = Math.max(0, Fb - Fa);
  const ymax = niceMax(peakOf(d.pdf, x0 + span * 0.004, x1, 300, d.cap) * 1.08);
  const fa = d.pdf(a);
  const fb = d.pdf(b);
  const point = hi - lo < span * 0.002;

  useAnimationFrame(target !== null, (dt) => {
    if (!target) return;
    const k = 1 - Math.exp(-dt * 6);
    const na = a + (target[0] - a) * k;
    const nb = b + (target[1] - b) * k;
    if (Math.abs(na - target[0]) < span * 2e-4 && Math.abs(nb - target[1]) < span * 2e-4) {
      setAB(target);
      setTarget(null);
    } else setAB([na, nb]);
  });

  function pick(k: DistKey) {
    setKey(k);
    setAB(BOUNDS0[k]);
    setTarget(null);
  }

  function sdBand(k: number) {
    setTarget([clamp(d.mean - k * d.sd, x0, x1), clamp(d.mean + k * d.sd, x0, x1)]);
  }

  function moveNearest(e: PointerEvent<SVGRectElement>, s: Scale) {
    const [x] = eventToData(e, s);
    if (!Number.isFinite(x)) return;
    const cx = clamp(x, x0, x1);
    setTarget(null);
    if (Math.abs(cx - a) <= Math.abs(cx - b)) setAB([cx, b]);
    else setAB([a, cx]);
  }

  const set = (patch: Partial<Params>) => setP({ ...p, ...patch });
  const dig = key === "beta" ? 3 : 2;

  const status = point
    ? `Zero width, zero probability: P(X = ${fmt(lo, dig)}) = 0 exactly, even though the density there is f = ${fmt(d.pdf(lo), 3)}. Density only becomes probability when you multiply by a width.`
    : `${describe(key, p, d)}`;

  return (
    <Figure
      title="PDF explorer: probability is area"
      caption={
        <>
          Drag the two handles (or click the plot) to choose <Tex2>a</Tex2> and <Tex2>b</Tex2>. The shaded <strong>area</strong> under the density is P(a &lt; X &lt; b),
          and the CDF below shows the same number as a vertical <em>rise</em>, F(b) − F(a). Then press <strong>Shrink to a point</strong> and watch the
          probability go to zero while the density stays put.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Distribution"
            value={key}
            onChange={pick}
            options={[
              { value: "uniform", label: "Uniform" },
              { value: "normal", label: "Normal" },
              { value: "exponential", label: "Exponential" },
              { value: "beta", label: "Beta" },
              { value: "gamma", label: "Gamma" },
            ]}
          />
          <ControlGrid cols={2}>
            {key === "uniform" && (
              <>
                <Slider label="min" value={p.lo} min={-3.5} max={3} step={0.05} onChange={(v) => set({ lo: Math.min(v, p.hi - 0.25) })} format={(v) => fmt(v, 2)} />
                <Slider label="max" value={p.hi} min={-3} max={3.5} step={0.05} onChange={(v) => set({ hi: Math.max(v, p.lo + 0.25) })} format={(v) => fmt(v, 2)} />
              </>
            )}
            {key === "normal" && (
              <>
                <Slider label="mean μ" value={p.mu} min={-2} max={2} step={0.1} onChange={(v) => set({ mu: v })} format={(v) => fmt(v, 1)} />
                <Slider label="standard deviation σ" value={p.sigma} min={0.3} max={2} step={0.05} onChange={(v) => set({ sigma: v })} format={(v) => fmt(v, 2)} />
              </>
            )}
            {key === "exponential" && (
              <Slider label="rate λ" value={p.rate} min={0.25} max={3} step={0.05} onChange={(v) => set({ rate: v })} format={(v) => fmt(v, 2)} hint="mean = 1/λ" />
            )}
            {key === "beta" && (
              <>
                <Slider label="α" value={p.alpha} min={0.5} max={10} step={0.1} onChange={(v) => set({ alpha: v })} format={(v) => fmt(v, 1)} />
                <Slider label="β" value={p.beta} min={0.5} max={10} step={0.1} onChange={(v) => set({ beta: v })} format={(v) => fmt(v, 1)} />
              </>
            )}
            {key === "gamma" && (
              <>
                <Slider label="shape k" value={p.k} min={0.5} max={8} step={0.1} onChange={(v) => set({ k: v })} format={(v) => fmt(v, 1)} />
                <Slider label="scale θ" value={p.theta} min={0.25} max={1.5} step={0.05} onChange={(v) => set({ theta: v })} format={(v) => fmt(v, 2)} />
              </>
            )}
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="P(a < X < b)" value={fmt(prob, 4)} color={C.orange} sub={pct(prob, 1)} />
            <Readout label="f(a)" value={fmt(fa, 3)} sub="density, not a probability" />
            <Readout label="f(b)" value={fmt(fb, 3)} sub="density, not a probability" />
            <Readout label="mean · SD" value={`${fmt(d.mean, 2)} · ${fmt(d.sd, 2)}`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => sdBand(1)}>
              ±1 SD
            </Button>
            <Button size="sm" onClick={() => sdBand(2)}>
              ±2 SD
            </Button>
            <Button size="sm" onClick={() => sdBand(3)}>
              ±3 SD
            </Button>
            <div className="flex-1" />
            <Button variant="primary" size="sm" onClick={() => setTarget([lo, lo])} disabled={point}>
              Shrink to a point
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{status}</Narration>
      <div className="mt-3">
        <Plot
          x={[x0, x1]}
          y={[-ymax * 0.1, ymax]}
          height={290}
          yTicks={[0, ymax / 2, ymax]}
          xLabel="x"
          yLabel="density f(x)"
          ariaLabel="Probability density with a shaded interval between two draggable bounds"
          overlay={(s) => (
            <>
              <DragPoint s={s} x={a} y={0} lock="y" r={7} color={C.ink} label="Bound a" step={span / 100} xRange={[x0, x1]} onChange={(nx) => {
                  setTarget(null);
                  setAB([nx, b]);
                }} />
              <DragPoint s={s} x={b} y={0} lock="y" r={7} color={C.ink} label="Bound b" step={span / 100} xRange={[x0, x1]} onChange={(nx) => {
                  setTarget(null);
                  setAB([a, nx]);
                }} />
            </>
          )}
        >
          {(s) => (
            <>
              <rect x={s.left} y={s.top} width={s.right - s.left} height={s.bottom - s.top} fill="transparent" style={{ cursor: "crosshair" }} onPointerDown={(e) => moveNearest(e, s)} />
              <g style={{ pointerEvents: "none" }}>
              <HLine s={s} y={0} color={C.axis} dash="" width={1.25} />
              <Area s={s} f={d.pdf} from={lo} to={hi} color={C.orange} opacity={0.3} samples={240} />
              <FnPath s={s} f={d.pdf} color={C.blue} width={2.5} samples={480} />
              <Seg s={s} x1={a} y1={0} x2={a} y2={Math.min(fa, ymax)} color={C.orange} width={2} />
              <Seg s={s} x1={b} y1={0} x2={b} y2={Math.min(fb, ymax)} color={C.orange} width={2} />
              {fa <= ymax && <Dot s={s} x={a} y={fa} r={4} color={C.orange} />}
              {fb <= ymax && <Dot s={s} x={b} y={fb} r={4} color={C.orange} />}
              {hi - lo > span * 0.09 && (
                <Label s={s} x={(lo + hi) / 2} y={Math.min(d.pdf((lo + hi) / 2), ymax) * 0.42} anchor="middle" color={C.ink} size={13} weight={700}>
                  P = {fmt(prob, 3)}
                </Label>
              )}
              <Label s={s} x={a} y={0} dx={0} dy={-14} anchor="middle" color={C.ink} size={12} weight={700} italic>
                a
              </Label>
              <Label s={s} x={b} y={0} dx={0} dy={-14} anchor="middle" color={C.ink} size={12} weight={700} italic>
                b
              </Label>
              </g>
            </>
          )}
        </Plot>
        <Plot
          x={[x0, x1]}
          y={[-0.04, 1.06]}
          height={190}
          yTicks={[0, 0.5, 1]}
          xLabel="x"
          yLabel="CDF F(x)"
          ariaLabel="Cumulative distribution function with F(a) and F(b) marked"
        >
          {(s) => (
            <>
              <HLine s={s} y={1} color={C.faint} />
              <Seg s={s} x1={x0} y1={Fa} x2={lo} y2={Fa} color={C.muted} dash="4 4" width={1.25} />
              <Seg s={s} x1={x0} y1={Fb} x2={hi} y2={Fb} color={C.muted} dash="4 4" width={1.25} />
              <VLine s={s} x={lo} color={C.faint} />
              <VLine s={s} x={hi} color={C.faint} />
              <FnPath s={s} f={d.cdf} color={C.blue} width={2.5} samples={480} />
              <Seg s={s} x1={x0 + span * 0.012} y1={Fa} x2={x0 + span * 0.012} y2={Fb} color={C.orange} width={6} />
              <Dot s={s} x={lo} y={Fa} r={4.5} color={C.ink} />
              <Dot s={s} x={hi} y={Fb} r={4.5} color={C.ink} />
              <Label s={s} x={x0 + span * 0.03} y={(Fa + Fb) / 2} dy={4} color={C.orange} size={12} weight={700}>
                F(b) − F(a) = {fmt(Fb, 3)} − {fmt(Fa, 3)}
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Density f(x)", color: C.blue },
          { label: "P(a < X < b) as area / as rise", color: C.orange, shape: "box" },
          { label: "Draggable bounds a, b", color: C.ink, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

/** Italic math-looking letter for captions (avoids shipping KaTeX to the client). */
function Tex2({ children }: { children: string }) {
  return <em className="font-serif">{children}</em>;
}

// ------------------------------------------------------------------
// 2. From histogram to density.
// ------------------------------------------------------------------

type Src = "normal" | "exponential" | "narrow";
type Mode = "count" | "prop" | "density";

const SOURCES: Record<Src, { domain: [number, number]; pdf: (x: number) => number; draw: (r: Rng) => number; ymaxDensity: number }> = {
  normal: { domain: [-4, 4], pdf: (x) => normalPdf(x), draw: (r) => randn(r), ymaxDensity: 0.5 },
  exponential: { domain: [0, 6], pdf: (x) => exponentialPdf(x, 1), draw: (r) => exponential(r, 1), ymaxDensity: 1.2 },
  narrow: { domain: [-1, 1], pdf: (x) => normalPdf(x, 0, 0.25), draw: (r) => randn(r, 0, 0.25), ymaxDensity: 2 },
};

const MAX_SAMPLES = 20000;

export function HistogramToDensity() {
  const [rng] = useState(() => mulberry32(2718));
  const [src, setSrc] = useState<Src>("normal");
  const [mode, setMode] = useState<Mode>("density");
  const [bins, setBins] = useState(20);
  const [xs, setXs] = useState<number[]>([]);
  const [pending, setPending] = useState(0);
  const [batch, setBatch] = useState(1);

  const S = SOURCES[src];
  const [x0, x1] = S.domain;
  const w = (x1 - x0) / bins;
  const n = xs.length;
  const counts = useMemo(() => binCounts(xs, bins, x0, x1), [xs, bins, x0, x1]);

  useInterval(pending > 0, 35, () => {
    const m = Math.min(pending, batch, MAX_SAMPLES - xs.length);
    if (m <= 0) {
      setPending(0);
      return;
    }
    const fresh = Array.from({ length: m }, () => S.draw(rng));
    setXs([...xs, ...fresh]);
    setPending(pending - m);
  });

  function draw(k: number) {
    setBatch(Math.max(1, Math.ceil(k / 24)));
    setPending(pending + k);
  }

  function reset(next: Src = src) {
    setSrc(next);
    setXs([]);
    setPending(0);
  }

  const height = (c: number) => (mode === "count" ? c : n === 0 ? 0 : mode === "prop" ? c / n : c / (n * w));
  const curve = (x: number) => (mode === "count" ? n * w * S.pdf(x) : mode === "prop" ? w * S.pdf(x) : S.pdf(x));
  const maxCount = Math.max(1, ...counts);
  const ymax = mode === "count" ? niceMax(Math.max(maxCount, n * w * S.pdf(0)) * 1.1) : mode === "prop" ? 0.7 : S.ymaxDensity;
  const tallest = Math.max(0, ...counts.map(height));
  const total = mode === "count" ? n : mode === "prop" ? (n ? counts.reduce((s, c) => s + c, 0) / n : 0) : n ? counts.reduce((s, c) => s + c / (n * w), 0) * w : 0;

  const narr =
    mode === "count"
      ? "Raw counts grow with the number of samples and with the bin width. Neither is a property of the distribution, so counts can't be compared to a curve directly."
      : mode === "prop"
        ? "Each bar is a probability, P(X falls in this bin). Slide the bin count up: every bar shrinks toward 0. With infinitely thin bins, each single point has probability 0."
        : src === "narrow"
          ? "Probability ÷ width. These bars rise above 1, and that's fine: heights × widths still add up to 1. Density is probability per unit of x, not a probability."
          : "Probability ÷ width. Now the bars stop depending on the bin width and settle onto the curve f(x) as n grows. That curve is the density.";

  return (
    <Figure
      title="Where density comes from"
      caption={
        <>
          Draw samples, then switch the y-axis between <strong>count</strong>, <strong>proportion</strong> and <strong>density</strong> and drag the bin
          slider. Only the density view is stable as bins get thinner, and its total <em>area</em> (not height) is 1.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Source"
              value={src}
              onChange={(v) => reset(v)}
              size="sm"
              options={[
                { value: "normal", label: "Normal(0, 1)" },
                { value: "exponential", label: "Exponential(1)" },
                { value: "narrow", label: "Normal(0, 0.25²)" },
              ]}
            />
            <Segmented
              label="Bar height shows"
              value={mode}
              onChange={setMode}
              size="sm"
              options={[
                { value: "count", label: "Count" },
                { value: "prop", label: "Proportion" },
                { value: "density", label: "Density" },
              ]}
            />
            <Slider label="Number of bins" value={bins} min={6} max={80} step={1} onChange={setBins} format={(v) => `${v} (width ${fmt((x1 - x0) / v, 3)})`} />
            <Readouts cols={3}>
              <Readout label="Samples" value={n.toLocaleString("en-US")} />
              <Readout label="Tallest bar" value={fmt(tallest, mode === "count" ? 0 : 3)} />
              <Readout
                label={mode === "count" ? "Σ counts" : mode === "prop" ? "Σ heights" : "Σ height × width"}
                value={fmt(total, mode === "count" ? 0 : 3)}
                color={C.blue}
              />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => draw(10)} disabled={n + pending >= MAX_SAMPLES}>
              Draw 10
            </Button>
            <Button onClick={() => draw(100)} disabled={n + pending >= MAX_SAMPLES}>
              Draw 100
            </Button>
            <Button onClick={() => draw(1000)} variant="primary" disabled={n + pending >= MAX_SAMPLES}>
              Draw 1,000
            </Button>
            <Button onClick={() => draw(10000)} disabled={n + pending >= MAX_SAMPLES}>
              Draw 10,000
            </Button>
            <div className="flex-1" />
            <Button onClick={() => reset()} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{n === 0 ? "No data yet. Press Draw 1,000 and watch the histogram build up." : narr}</Narration>
      <div className="mt-3">
        <Plot x={[x0, x1]} y={[0, ymax]} height={300} xLabel="x" yLabel={mode === "count" ? "count" : mode === "prop" ? "proportion" : "density"} ariaLabel="Histogram of samples with the theoretical curve">
          {(s) => (
            <>
              <Bars s={s} data={counts.map((c, i) => ({ x0: x0 + i * w, x1: x0 + (i + 1) * w, y: Math.min(height(c), ymax * 1.5) }))} color={C.blue} opacity={0.55} gap={bins > 50 ? 0.5 : 1.5} />
              {n > 0 && <FnPath s={s} f={curve} color={C.orange} width={2.5} />}
              {mode === "density" && src === "narrow" && <HLine s={s} y={1} color={C.red} dash="5 4" />}
              {mode === "density" && src === "narrow" && (
                <Label s={s} x={x1} y={1} dx={-6} dy={-6} anchor="end" color={C.red} size={11}>
                  density = 1
                </Label>
              )}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Histogram of samples", color: C.blue, shape: "box" },
          { label: mode === "density" ? "Density f(x)" : mode === "prop" ? "Expected proportion f(x)·width" : "Expected count n·f(x)·width", color: C.orange },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. z-scores: who did better?
// ------------------------------------------------------------------

type Person = {
  name: string;
  test: string;
  mu: number;
  sigma: number;
  range: [number, number];
  snap: number;
  color: string;
  init: number;
};

const PEOPLE: [Person, Person] = [
  { name: "Ana", test: "Test A (μ = 1050, σ = 200)", mu: 1050, sigma: 200, range: [400, 1600], snap: 10, color: C.blue, init: 1350 },
  { name: "Ben", test: "Test B (μ = 21, σ = 5)", mu: 21, sigma: 5, range: [1, 36], snap: 1, color: C.orange, init: 28 },
];

function RawPanel({ who, score, onScore }: { who: Person; score: number; onScore: (v: number) => void }) {
  const lo = who.mu - 3.5 * who.sigma;
  const hi = who.mu + 3.5 * who.sigma;
  const peak = normalPdf(who.mu, who.mu, who.sigma);
  const z = (score - who.mu) / who.sigma;
  const ticks = [-3, -2, -1, 0, 1, 2, 3].map((k) => who.mu + k * who.sigma);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[13px]">
        <span className="font-semibold" style={{ color: who.color }}>
          {who.name}: {score}
        </span>
        <span className="text-zinc-500">{who.test}</span>
      </div>
      <Plot
        x={[lo, hi]}
        y={[-peak * 0.12, peak * 1.12]}
        width={420}
        height={170}
        xTicks={ticks}
        yTicks={[]}
        margin={{ left: 14 }}
        ariaLabel={`${who.name}'s score on the raw scale of ${who.test}`}
        overlay={(s) => (
          <DragPoint
            s={s}
            x={score}
            y={0}
            lock="y"
            r={7}
            color={who.color}
            label={`${who.name}'s score`}
            step={who.snap}
            snap={who.snap}
            xRange={who.range}
            onChange={(nx) => onScore(Math.round(nx / who.snap) * who.snap)}
          />
        )}
      >
        {(s) => (
          <>
            <HLine s={s} y={0} color={C.axis} dash="" />
            <Area s={s} f={(x) => normalPdf(x, who.mu, who.sigma)} to={score} color={who.color} opacity={0.22} />
            <FnPath s={s} f={(x) => normalPdf(x, who.mu, who.sigma)} color={C.ink} width={2} />
            <Seg s={s} x1={score} y1={0} x2={score} y2={normalPdf(score, who.mu, who.sigma)} color={who.color} width={2.5} />
            <Label s={s} x={score} y={peak * 1.02} anchor={z > 2 ? "end" : "start"} dx={z > 2 ? -6 : 6} color={who.color} size={12} weight={700}>
              z = {fmt(z, 2)}
            </Label>
          </>
        )}
      </Plot>
    </div>
  );
}

export function ZScoreDuel() {
  const [scores, setScores] = useState<[number, number]>([PEOPLE[0].init, PEOPLE[1].init]);
  const [guess, setGuess] = useState<0 | 1 | null>(null);
  const [band, setBand] = useState<0 | 1 | 2 | 3>(2);

  const z = scores.map((v, i) => (v - PEOPLE[i].mu) / PEOPLE[i].sigma) as [number, number];
  const pc = z.map((v) => normalCdf(v)) as [number, number];
  const better = Math.abs(z[0] - z[1]) < 1e-9 ? -1 : z[0] > z[1] ? 0 : 1;
  const revealed = guess !== null;
  const bandP = band ? normalCdf(band) - normalCdf(-band) : 0;

  const verdict = !revealed
    ? "Ana scored 1350 on Test A; Ben scored 28 on Test B. Different tests, different scales. Who did better relative to the other test-takers? Make your call below."
    : better === -1
      ? `Dead heat: both are ${fmt(z[0], 2)} standard deviations from their test's mean.`
      : `${PEOPLE[better].name} did relatively better: z = ${fmt(z[better], 2)} vs ${fmt(z[1 - better], 2)}, i.e. the ${fmt(pc[better] * 100, 1)}th vs ${fmt(
          pc[1 - better] * 100,
          1,
        )}th percentile. Drag either score to change the contest.`;

  return (
    <Figure
      title="Who did better? Standardize, then compare"
      caption={
        <>
          The top panels are on each test&apos;s own scale (ticks at μ ± 1, 2, 3σ). Standardizing with z = (x − μ)/σ maps both onto the same standard
          normal at the bottom, where the scores become directly comparable. Pick a band to see the 68–95–99.7 rule.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Ana z" value={revealed ? fmt(z[0], 2) : "?"} color={C.blue} sub={`(${scores[0]} − 1050) / 200`} />
            <Readout label="Ana percentile" value={revealed ? pct(pc[0], 1) : "?"} color={C.blue} />
            <Readout label="Ben z" value={revealed ? fmt(z[1], 2) : "?"} color={C.orange} sub={`(${scores[1]} − 21) / 5`} />
            <Readout label="Ben percentile" value={revealed ? pct(pc[1], 1) : "?"} color={C.orange} />
          </Readouts>
          <ControlGrid cols={2}>
            <Segmented
              label="Shade the middle band"
              value={band}
              onChange={setBand}
              size="sm"
              options={[
                { value: 0, label: "Off" },
                { value: 1, label: "±1σ" },
                { value: 2, label: "±2σ" },
                { value: 3, label: "±3σ" },
              ]}
            />
            <div className="flex flex-wrap items-end justify-end gap-2">
              {!revealed ? (
                <>
                  <span className="mr-1 self-center text-[13px] font-medium text-zinc-700">My guess:</span>
                  <Button onClick={() => setGuess(0)}>Ana</Button>
                  <Button onClick={() => setGuess(1)}>Ben</Button>
                </>
              ) : (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setGuess(null);
                    setScores([PEOPLE[0].init, PEOPLE[1].init]);
                  }}
                >
                  Reset the duel
                </Button>
              )}
            </div>
          </ControlGrid>
        </div>
      }
    >
      <Narration>
        {revealed && scores[0] === PEOPLE[0].init && scores[1] === PEOPLE[1].init && (
          <strong className={guess === 0 ? "text-emerald-700" : "text-rose-700"}>{guess === 0 ? "You called it. " : "Not quite. "}</strong>
        )}
        {verdict}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <RawPanel who={PEOPLE[0]} score={scores[0]} onScore={(v) => setScores([v, scores[1]])} />
        <RawPanel who={PEOPLE[1]} score={scores[1]} onScore={(v) => setScores([scores[0], v])} />
      </div>
      <div className="relative mt-4">
        <div className="mb-1 text-[13px] font-semibold text-zinc-700">Both on the standard normal scale, Z ~ N(0, 1)</div>
        <div className={revealed ? "transition-[filter,opacity] duration-500" : "pointer-events-none opacity-40 blur-[3px] transition-[filter,opacity] duration-500"}>
          <Plot x={[-4, 4]} y={[-0.02, 0.46]} height={220} xTicks={[-3, -2, -1, 0, 1, 2, 3]} yTicks={[]} margin={{ left: 14 }} xLabel="z = (x − μ) / σ" ariaLabel="Standard normal with both z-scores">
            {(s) => (
              <>
                {band > 0 && <Area s={s} f={(x) => normalPdf(x)} from={-band} to={band} color={C.aqua} opacity={0.22} />}
                {band > 0 && (
                  <Label s={s} x={0} y={0.12} anchor="middle" color={C.ink} size={13} weight={700}>
                    {pct(bandP, 1)} within ±{band}σ
                  </Label>
                )}
                <HLine s={s} y={0} color={C.axis} dash="" />
                <FnPath s={s} f={(x) => normalPdf(x)} color={C.ink} width={2} />
                <Seg s={s} x1={z[0]} y1={0} x2={z[0]} y2={0.43} color={C.blue} width={2.5} />
                <Seg s={s} x1={z[1]} y1={0} x2={z[1]} y2={0.43} color={C.orange} width={2.5} dash="6 4" />
                <Label s={s} x={z[0]} y={0.41} dx={z[0] >= z[1] ? 6 : -6} anchor={z[0] >= z[1] ? "start" : "end"} color={C.blue} size={12} weight={700}>
                  Ana {fmt(z[0], 2)}
                </Label>
                <Label s={s} x={z[1]} y={0.35} dx={z[1] > z[0] ? 6 : -6} anchor={z[1] > z[0] ? "start" : "end"} color={C.orange} size={12} weight={700}>
                  Ben {fmt(z[1], 2)}
                </Label>
              </>
            )}
          </Plot>
        </div>
        {!revealed && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-zinc-800 shadow-sm ring-1 ring-zinc-200">Guess first, then reveal</span>
          </div>
        )}
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Ana (Test A)", color: C.blue },
          { label: "Ben (Test B)", color: C.orange, dash: true },
          { label: "Middle band", color: C.aqua, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Memorylessness: condition on having waited s.
// ------------------------------------------------------------------

type Wait = "exp" | "uniform" | "lomax";

const WAITS: Record<Wait, { pdf: (x: number) => number; surv: (x: number) => number; mrl: (s: number) => number; mrlText: string }> = {
  exp: {
    pdf: (x) => (x < 0 ? 0 : 0.25 * Math.exp(-0.25 * x)),
    surv: (x) => Math.exp(-0.25 * Math.max(0, x)),
    mrl: () => 4,
    mrlText: "4 (always)",
  },
  uniform: {
    pdf: (x) => (x >= 0 && x <= 8 ? 1 / 8 : 0),
    surv: (x) => clamp(1 - x / 8, 0, 1),
    mrl: (s) => (8 - s) / 2,
    mrlText: "(8 − s)/2",
  },
  lomax: {
    pdf: (x) => (x < 0 ? 0 : (3 / 8) * (1 + x / 8) ** -4),
    surv: (x) => (1 + Math.max(0, x) / 8) ** -3,
    mrl: (s) => (8 + s) / 2,
    mrlText: "(8 + s)/2",
  },
};

export function MemorylessLab() {
  const [kind, setKind] = useState<Wait>("exp");
  const [s, setS] = useState(3);
  const [cond, setCond] = useState(false);
  const [t, setT] = useState(0);

  const W = WAITS[kind];
  const goal = cond ? 1 : 0;
  useAnimationFrame(Math.abs(t - goal) > 1e-4, (dt) => {
    const step = dt * 1.4;
    setT(goal > t ? Math.min(goal, t + step) : Math.max(goal, t - step));
  });

  const Ss = W.surv(s);
  const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // ease in-out
  const shift = (1 - e) * s;
  const scaleK = 1 - e + e / Ss;
  const g = (x: number) => (x >= shift ? W.pdf(x - shift + s) * scaleK : 0);
  const ymax = niceMax(Math.max(W.pdf(0), W.pdf(s) / Ss) * 1.15);
  const mrl = W.mrl(s);
  const done = cond && t > 0.999;

  const story =
    kind === "exp"
      ? "Random arrivals (a Poisson process) with mean wait 4 min."
      : kind === "uniform"
        ? "A bus every 8 minutes and you show up at a random time: wait ~ Uniform(0, 8), mean 4 min."
        : "A heavy-tailed wait (Lomax, α = 3), mean 4 min: think 'time until a reply'.";
  const lesson = !done
    ? `${story} Pick how long you've already waited (s), then press "Condition on X > s": the orange tail slides back to 0 and is rescaled by 1/P(X > s) = ${fmt(1 / Ss, 2)} so it's a proper density again.`
    : kind === "exp"
      ? `The rescaled tail lands exactly on the original curve. Having waited ${fmt(s, 1)} min tells you nothing: the remaining wait is still Exponential with mean 4. That's memorylessness.`
      : kind === "uniform"
        ? `The rescaled tail is a taller, narrower box: the bus must come by minute 8, so time already spent counts. Expected remaining wait drops to (8 − s)/2 = ${fmt(mrl, 2)} min.`
        : `The rescaled tail is flatter and longer than the original: having waited this long is evidence you're in a slow case. Expected remaining wait grows to (8 + s)/2 = ${fmt(mrl, 2)} min.`;

  return (
    <Figure
      title="Memorylessness: does waiting help?"
      caption={
        <>
          All three waits have the same mean (4 minutes). Condition on having already waited s minutes, and only the exponential forgets: the leftover wait has
          the same distribution as a fresh one. Uniform waits &quot;wear out&quot; (the end is near); heavy tails get worse the longer you wait.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Waiting-time distribution"
              value={kind}
              onChange={(v) => {
                setKind(v);
                setCond(false);
                setT(0);
              }}
              size="sm"
              options={[
                { value: "exp", label: "Exponential" },
                { value: "uniform", label: "Uniform(0, 8)" },
                { value: "lomax", label: "Heavy tail" },
              ]}
            />
            <Slider label="Already waited s (minutes)" value={s} min={0} max={6} step={0.1} onChange={setS} format={(v) => fmt(v, 1)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="P(X > s)" value={fmt(Ss, 3)} />
            <Readout label="E[X] fresh" value="4.00" color={C.blue} />
            <Readout label="E[X − s | X > s]" value={fmt(mrl, 2)} color={C.orange} sub={WAITS[kind].mrlText} />
            <Readout label="Memoryless?" value={kind === "exp" ? "yes" : "no"} sub={kind === "exp" ? "same as a fresh wait" : mrl < 4 ? "less left to wait" : "more left to wait"} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <div className="flex-1" />
            <Button variant={cond ? "secondary" : "primary"} onClick={() => setCond(!cond)}>
              {cond ? "Undo conditioning" : "Condition on X > s"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{lesson}</Narration>
      <div className="mt-3">
        <Plot x={[0, 16]} y={[0, ymax]} height={300} xLabel="minutes" yLabel="density" ariaLabel="Waiting-time density and its conditional tail">
          {(sc) => (
            <>
              <Rect s={sc} x0={0} x1={s * (1 - e)} y0={0} y1={ymax} fill={C.faint} opacity={0.16} />
              {s * (1 - e) > 1.6 && (
                <Label s={sc} x={(s * (1 - e)) / 2} y={ymax * 0.92} anchor="middle" color={C.muted} size={11}>
                  already waited
                </Label>
              )}
              <FnPath s={sc} f={W.pdf} color={C.blue} width={2.25} dash={t > 0 ? "6 5" : undefined} samples={500} />
              <Area s={sc} f={g} from={shift} to={16} color={C.orange} opacity={0.25} samples={300} />
              <FnPath s={sc} f={g} from={shift} to={16} color={C.orange} width={2.75} samples={400} />
              <VLine s={sc} x={W.mrl(s) + (1 - e) * s} color={C.orange} dash="2 4" />
              <VLine s={sc} x={4} color={C.blue} dash="2 4" />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Fresh wait density", color: C.blue, dash: t > 0 },
          { label: "Tail beyond s (conditioned and rescaled when pressed)", color: C.orange },
          { label: "Dotted lines: means", color: C.muted, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Beta as a belief about a coin's bias.
// ------------------------------------------------------------------

type Prior = "flat" | "skeptic" | "jeffreys";
const PRIORS: Record<Prior, [number, number]> = { flat: [1, 1], skeptic: [10, 10], jeffreys: [0.5, 0.5] };

export function BetaCoin() {
  const [rng] = useState(() => mulberry32(31337));
  const [prior, setPrior] = useState<Prior>("flat");
  const [trueP, setTrueP] = useState(0.7);
  const [reveal, setReveal] = useState(false);
  const [flips, setFlips] = useState<number[]>([]);
  const [pending, setPending] = useState(0);
  const [shown, setShown] = useState<[number, number]>(PRIORS.flat);

  const heads = flips.reduce((acc, f) => acc + f, 0);
  const tails = flips.length - heads;
  const [a0, b0] = PRIORS[prior];
  const A = a0 + heads;
  const B = b0 + tails;

  useInterval(pending > 0, 45, () => {
    const m = Math.min(pending, Math.max(1, Math.ceil(pending / 12)));
    const fresh = Array.from({ length: m }, () => (rng() < trueP ? 1 : 0));
    setFlips([...flips, ...fresh]);
    setPending(pending - m);
  });

  useAnimationFrame(Math.abs(shown[0] - A) > 1e-3 || Math.abs(shown[1] - B) > 1e-3, (dt) => {
    const k = 1 - Math.exp(-dt * 9);
    const na = shown[0] + (A - shown[0]) * k;
    const nb = shown[1] + (B - shown[1]) * k;
    setShown(Math.abs(na - A) < 2e-3 && Math.abs(nb - B) < 2e-3 ? [A, B] : [na, nb]);
  });

  const [sa, sb] = shown;
  const f = (x: number) => betaPdf(x, sa, sb);
  const ymax = niceMax(peakOf(f, 0.004, 0.996, 300, 12) * 1.1);
  const mean = A / (A + B);
  const ciLo = invertCdf((x) => betaCdf(x, A, B), 0.025, 0, 1);
  const ciHi = invertCdf((x) => betaCdf(x, A, B), 0.975, 0, 1);
  const n = flips.length;

  function choosePrior(pr: Prior) {
    setPrior(pr);
  }

  return (
    <Figure
      title="Beta: a distribution over a probability"
      caption={
        <>
          A coin has an unknown bias p. Your belief about p is a Beta curve. Each head adds 1 to α, each tail adds 1 to β, and the curve narrows around the truth.
          Compare priors: a skeptical Beta(10, 10) needs more evidence to move than a flat Beta(1, 1).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Prior belief"
              value={prior}
              onChange={choosePrior}
              size="sm"
              options={[
                { value: "flat", label: "Flat Beta(1, 1)" },
                { value: "skeptic", label: "Skeptic Beta(10, 10)" },
                { value: "jeffreys", label: "Jeffreys Beta(½, ½)" },
              ]}
            />
            <div className="space-y-2">
              <Slider label="Secret coin bias p" value={trueP} min={0.05} max={0.95} step={0.01} onChange={setTrueP} format={(v) => (reveal ? fmt(v, 2) : "hidden")} />
              <Toggle label="Reveal the true p on the plot" checked={reveal} onChange={setReveal} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Flips" value={`${heads} H · ${tails} T`} />
            <Readout label="Posterior" value={`Beta(${fmt(A, A % 1 ? 1 : 0)}, ${fmt(B, B % 1 ? 1 : 0)})`} color={C.blue} />
            <Readout label="Posterior mean" value={fmt(mean, 3)} sub="α / (α + β)" />
            <Readout label="95% credible interval" value={`${fmt(ciLo, 2)} – ${fmt(ciHi, 2)}`} color={C.aqua} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPending(pending + 1)}>Flip 1</Button>
            <Button onClick={() => setPending(pending + 10)}>Flip 10</Button>
            <Button variant="primary" onClick={() => setPending(pending + 100)}>
              Flip 100
            </Button>
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setFlips([]);
                setPending(0);
              }}
            >
              Reset flips
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {n === 0
          ? "No data yet: the curve is just your prior. Flip the coin."
          : `After ${n} flip${n === 1 ? "" : "s"} the belief is Beta(${fmt(A, A % 1 ? 1 : 0)}, ${fmt(B, B % 1 ? 1 : 0)}): mean ${fmt(mean, 3)} (the raw proportion is ${fmt(
              heads / n,
              3,
            )}), and 95% of the belief lies in [${fmt(ciLo, 2)}, ${fmt(ciHi, 2)}].`}
      </Narration>
      <div className="mt-3 flex min-h-7 flex-wrap gap-1" aria-label="Most recent flips">
        {flips.slice(-48).map((fl, i) => (
          <span
            key={n - Math.min(48, n) + i}
            className={`pi-pop inline-flex size-6 items-center justify-center rounded-full text-[11px] font-bold ${fl ? "bg-blue-100 text-blue-800" : "bg-orange-100 text-orange-800"}`}
          >
            {fl ? "H" : "T"}
          </span>
        ))}
      </div>
      <div className="mt-2">
        <Plot x={[0, 1]} y={[0, ymax]} height={280} xLabel="coin bias p" yLabel="belief density" ariaLabel="Beta posterior over the coin's bias">
          {(s) => (
            <>
              <Area s={s} f={f} from={ciLo} to={ciHi} color={C.aqua} opacity={0.22} />
              <FnPath s={s} f={(x) => betaPdf(x, a0, b0)} color={C.faint} width={1.75} dash="5 5" />
              <FnPath s={s} f={f} color={C.blue} width={2.75} samples={400} />
              <VLine s={s} x={mean} color={C.blue} dash="3 4" />
              {reveal && <VLine s={s} x={trueP} color={C.red} dash="" width={2} />}
              {reveal && (
                <Label s={s} x={trueP} y={ymax * 0.93} dx={6} color={C.red} size={12} weight={700}>
                  true p = {fmt(trueP, 2)}
                </Label>
              )}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Current belief (posterior)", color: C.blue },
          { label: "Prior", color: C.faint, dash: true },
          { label: "95% credible interval", color: C.aqua, shape: "box" },
          ...(reveal ? [{ label: "True p", color: C.red }] : []),
        ]}
      />
    </Figure>
  );
}
