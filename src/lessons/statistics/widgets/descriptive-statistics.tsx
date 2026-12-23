"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { Bars, FnPath, Label, Legend, Plot, Polyline, Rect, Seg, eventToData, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { clamp, histogram, logGamma, mean, median, normalCdf, normalInv, normalPdf, std, sum } from "@/lib/stats";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { BoxPlot, Marker, NumberAxis, boxStats } from "./_shared-a";

// ------------------------------------------------------------------
// 1. Center: drag the data on a seesaw; box plot and histogram follow.
// ------------------------------------------------------------------

const CENTER_INIT = [14, 16, 17, 18, 18, 19, 21, 22, 24, 27, 31];
const CX: [number, number] = [0, 60];
const DOT_Y0 = 0.62;
const DOT_DY = 1.02;
const AXIS_Y = -1.7;
const BOX_Y = -3.5;
const HIST_BASE = -8.9;
const HIST_TOP = -4.75;

function modesOf(xs: readonly number[]): number[] {
  const counts = new Map<number, number>();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  let best = 0;
  for (const c of counts.values()) best = Math.max(best, c);
  if (best <= 1) return [];
  return [...counts.entries()]
    .filter(([, c]) => c === best)
    .map(([v]) => v)
    .sort((a, b) => a - b);
}

function stackLevels(xs: readonly number[]): number[] {
  const seen = new Map<number, number>();
  const out: number[] = [];
  for (const x of xs) {
    const k = seen.get(x) ?? 0;
    out.push(k);
    seen.set(x, k + 1);
  }
  return out;
}

export function CenterLab() {
  const [xs, setXs] = useState<number[]>(CENTER_INIT);
  const [game, setGame] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [fulcrum, setFulcrum] = useState(35);
  const [angle, setAngle] = useState(0);

  const n = xs.length;
  const m = mean(xs);
  const med = median(xs);
  const sd = std(xs, 1);
  const box = boxStats(xs);
  const mo = modesOf(xs);
  const levels = stackLevels(xs);
  const bins = histogram(xs, 12, 0, 60);
  const maxCount = Math.max(1, ...bins.map((b) => b.count));
  const k = Math.min(0.9, (HIST_TOP - HIST_BASE) / maxCount);

  const f = game ? fulcrum : m;
  const torque = sum(xs.map((x) => x - f));
  const target = clamp(torque * 0.28, -11, 11);
  const balanced = game && Math.abs(f - m) < 0.3;
  const showStats = !game || revealed || balanced;

  useAnimationFrame(Math.abs(angle - target) > 0.02, (dt) => {
    setAngle(angle + (target - angle) * (1 - Math.exp(-dt * 9)));
  });

  function addAt(e: MouseEvent<SVGRectElement>, s: Scale) {
    if (xs.length >= 25) return;
    const [x] = eventToData(e, s);
    if (!Number.isFinite(x)) return;
    setXs([...xs, Math.round(clamp(x, 0, 60))]);
  }

  const gap = m - med;
  let story: string;
  if (game) {
    story = balanced
      ? `Balanced! The fulcrum sits at ${fmt(m, 2)}, the mean. Deviations to the left exactly cancel those to the right: Σ(xᵢ − x̄) = 0.`
      : `The plank tips ${torque > 0 ? "right" : "left"}: the total distance of the dots on that side outweighs the other. Slide the fulcrum until the plank is level.`;
  } else if (Math.abs(gap) < 0.12 * sd) {
    story = `Mean ${fmt(m, 2)} and median ${fmt(med, 1)} almost agree: neither tail pulls harder. Now drag one dot far to the right and watch which one moves.`;
  } else if (gap > 0) {
    story = `The mean (${fmt(m, 2)}) sits ${fmt(gap, 2)} min above the median (${fmt(med, 1)}). Far-right values pull the mean by their distance; the median only cares that they are "above the middle".`;
  } else {
    story = `The mean (${fmt(m, 2)}) sits ${fmt(-gap, 2)} min below the median (${fmt(med, 1)}): the left tail pulls the balance point down.`;
  }

  const hidden = "?";
  return (
    <Figure
      title="Delivery times on a seesaw"
      caption={
        <>
          Drag any dot (they snap to whole minutes), or <strong>click empty space to add one</strong>. The fulcrum sits at the <strong>mean</strong>,
          the balance point. The <strong>median</strong> is the middle dot in sorted order, and the <strong>mode</strong> is the tallest stack. The box
          plot and histogram below redraw from the same data.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={3}>
            <Readout label="Mean x̄" value={showStats ? fmt(m, 2) : hidden} color={C.orange} />
            <Readout label="Median" value={showStats ? fmt(med, 1) : hidden} color={C.aqua} />
            <Readout label="Mode" value={mo.length === 0 ? "none" : mo.length > 3 ? `${mo.length} tied` : mo.join(", ")} sub={mo.length > 1 ? "multimodal" : "tallest stack"} />
            <Readout label="SD s" value={fmt(sd, 2)} sub="sample, n − 1" />
            <Readout label="IQR" value={fmt(box.iqr, 2)} sub={`Q1 ${fmt(box.q1, 1)} · Q3 ${fmt(box.q3, 1)}`} />
            <Readout label="n" value={n} sub={`range ${Math.min(...xs)}–${Math.max(...xs)}`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <Toggle
              label="Balance game: you place the fulcrum"
              checked={game}
              onChange={(v) => {
                setGame(v);
                setRevealed(false);
                if (v) setFulcrum(m < 30 ? 42 : 12);
              }}
            />
            {game && !balanced && (
              <Button size="sm" variant="ghost" onClick={() => setRevealed(true)}>
                Reveal mean
              </Button>
            )}
            <div className="flex-1" />
            <Button onClick={() => setXs([...xs, 58])} disabled={xs.length >= 25}>
              Add a 58-min outlier
            </Button>
            <Button onClick={() => setXs(xs.slice(0, -1))} disabled={xs.length <= 3} variant="ghost">
              Remove last
            </Button>
            <Button onClick={() => setXs(CENTER_INIT)} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={CX} y={[-9.2, 8]} height={500} phoneHeight={480} axes="none" grid={false} clip={false} margin={{ left: 18, right: 18, top: 8, bottom: 8 }} ariaLabel="Dot plot of delivery times balanced on a fulcrum at the mean, with a box plot and histogram below">
          {(s) => {
            const px = s.x(f);
            const py = s.y(0);
            return (
              <>
                <rect x={s.left} y={s.top} width={s.right - s.left} height={s.y(AXIS_Y) - s.top} fill="transparent" style={{ cursor: "crosshair" }} onClick={(e) => addAt(e, s)} />
                <g transform={`rotate(${angle} ${px} ${py})`}>
                  <line x1={s.x(0)} x2={s.x(60)} y1={py} y2={py} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
                  {showStats && <Marker s={s} x={med} y0={0} y1={7.2} color={C.aqua} dash="5 4" label={`median ${fmt(med, 1)}`} labelY={7.2} />}
                  {xs.map((x, i) => (
                    <DragPoint
                      key={i}
                      s={s}
                      x={x}
                      y={DOT_Y0 + levels[i] * DOT_DY}
                      r={8}
                      lock="y"
                      snap={1}
                      step={1}
                      xRange={[0, 60]}
                      label={`Delivery ${i + 1}: ${x} minutes`}
                      color={x >= 45 ? C.red : C.blue}
                      onChange={(nx) => setXs(xs.map((v, j) => (j === i ? nx : v)))}
                    />
                  ))}
                </g>
                <path d={`M${px},${py + 3}L${px - 13},${py + 24}L${px + 13},${py + 24}Z`} fill={balanced || !game ? C.orange : C.muted} stroke="#fff" strokeWidth={1.5} />
                {game ? (
                  <DragPoint s={s} x={fulcrum} y={-0.95} r={7} lock="y" step={0.1} xRange={[1, 59]} label="Fulcrum position" color={C.orange} onChange={(nx) => setFulcrum(nx)} />
                ) : null}
                {showStats && (
                  <Label s={s} x={m} y={-0.95} dx={16} dy={4} color={C.orange} size={11.5} weight={600}>
                    {`mean ${fmt(m, 2)}`}
                  </Label>
                )}

                <NumberAxis s={s} y={AXIS_Y} ticks={[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]} label="minutes" />

                <text x={s.left} y={s.y(BOX_Y) - 18} fontSize={11} fontWeight={600} fill={C.muted}>
                  BOX PLOT
                </text>
                <BoxPlot s={s} b={box} y={BOX_Y} h={24} />
                <line x1={s.x(box.hiFence)} x2={s.x(box.hiFence)} y1={s.y(BOX_Y) - 14} y2={s.y(BOX_Y) + 14} stroke={C.red} strokeDasharray="3 3" strokeOpacity={0.7} />
                {box.loFence > 0 && <line x1={s.x(box.loFence)} x2={s.x(box.loFence)} y1={s.y(BOX_Y) - 14} y2={s.y(BOX_Y) + 14} stroke={C.red} strokeDasharray="3 3" strokeOpacity={0.7} />}

                <text x={s.left} y={s.y(HIST_TOP) - 4} fontSize={11} fontWeight={600} fill={C.muted}>
                  {s.right - s.left < 400 ? "HISTOGRAM" : "HISTOGRAM (5-min bins)"}
                </text>
                <Bars s={s} base={HIST_BASE} data={bins.map((b) => ({ x0: b.x0, x1: b.x1, y: HIST_BASE + b.count * k, title: `${b.x0}–${b.x1} min: ${b.count}` }))} color={C.blue} opacity={0.75} />
                {bins.map((b, i) =>
                  b.count > 0 ? (
                    <text key={i} x={s.x((b.x0 + b.x1) / 2)} y={s.y(HIST_BASE + b.count * k) - 4} textAnchor="middle" fontSize={10.5} fill={C.text}>
                      {b.count}
                    </text>
                  ) : null,
                )}
                <line x1={s.left} x2={s.right} y1={s.y(HIST_BASE)} y2={s.y(HIST_BASE)} stroke={C.axis} />
                {showStats && <Marker s={s} x={m} y0={HIST_BASE} y1={HIST_TOP + 0.2} color={C.orange} width={2} />}
                {showStats && <Marker s={s} x={med} y0={HIST_BASE} y1={HIST_TOP + 0.2} color={C.aqua} dash="5 4" width={2} />}
              </>
            );
          }}
        </Plot>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "Mean (fulcrum)", color: C.orange },
          { label: "Median", color: C.aqua, dash: true },
          { label: "Box-plot outlier (beyond 1.5 × IQR fence)", color: C.red, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Shape: skew presets, mean vs median vs mode.
// ------------------------------------------------------------------

type Shape = "income" | "symmetric" | "exam" | "bimodal";

type Family = {
  xLabel: string;
  unit: string;
  domain: [number, number];
  pdf: (x: number) => number;
  cdf: (x: number) => number;
  sample: (u: number, v: number) => number;
  mean: number;
};

const kumaPdf = (x: number, a: number, b: number) => (x <= 0 || x >= 1 ? 0 : a * b * x ** (a - 1) * (1 - x ** a) ** (b - 1));
const kumaCdf = (x: number, a: number, b: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x ** a) ** b);

function family(shape: Shape, t: number): Family {
  switch (shape) {
    case "income": {
      const sl = 0.15 + 0.75 * t;
      const mu = Math.log(55);
      return {
        xLabel: "household income ($k)",
        unit: "$k",
        domain: [0, 250],
        pdf: (x) => (x <= 0 ? 0 : normalPdf(Math.log(x), mu, sl) / x),
        cdf: (x) => (x <= 0 ? 0 : normalCdf(Math.log(x), mu, sl)),
        sample: (u) => Math.exp(mu + sl * normalInv(u)),
        mean: Math.exp(mu + (sl * sl) / 2),
      };
    }
    case "symmetric": {
      const sd = 4 + 6 * t;
      return {
        xLabel: "adult height (cm)",
        unit: "cm",
        domain: [130, 210],
        pdf: (x) => normalPdf(x, 170, sd),
        cdf: (x) => normalCdf(x, 170, sd),
        sample: (u) => 170 + sd * normalInv(u),
        mean: 170,
      };
    }
    case "exam": {
      const a = 3 + 7 * t;
      const b = 2;
      return {
        xLabel: "exam score (out of 100)",
        unit: "pts",
        domain: [0, 100],
        pdf: (x) => kumaPdf(x / 100, a, b) / 100,
        cdf: (x) => kumaCdf(x / 100, a, b),
        sample: (u) => 100 * (1 - (1 - u) ** (1 / b)) ** (1 / a),
        mean: 100 * b * Math.exp(logGamma(1 + 1 / a) + logGamma(b) - logGamma(1 + 1 / a + b)),
      };
    }
    default: {
      const sep = 15 + 35 * t;
      const w = 0.55;
      return {
        xLabel: "commute time (min): walkers + drivers",
        unit: "min",
        domain: [0, 90],
        pdf: (x) => w * normalPdf(x, 12, 4) + (1 - w) * normalPdf(x, 12 + sep, 6),
        cdf: (x) => w * normalCdf(x, 12, 4) + (1 - w) * normalCdf(x, 12 + sep, 6),
        sample: (u, v) => (u < w ? 12 + 4 * normalInv(v) : 12 + sep + 6 * normalInv(v)),
        mean: w * 12 + (1 - w) * (12 + sep),
      };
    }
  }
}

const SHAPE_N = 1000;
const SHAPE_U = (() => {
  const rng = mulberry32(2024);
  return Array.from({ length: SHAPE_N }, () => [Math.min(1 - 1e-9, Math.max(1e-9, rng())), Math.min(1 - 1e-9, Math.max(1e-9, rng()))] as const);
})();

const SHAPE_TEXT: Record<Shape, string> = {
  income: "Right-skewed: a long tail of high earners. The few huge values drag the mean far above the median, which is why governments report median household income.",
  symmetric: "Symmetric: mean, median and mode coincide. Moving the slider only changes the spread, never the center.",
  exam: "Left-skewed: most students score high, a few bomb. The low tail drags the mean below the median, and the mode sits highest of all.",
  bimodal: "Bimodal: two groups glued together. The mean and median land in the valley where almost nobody is. A single 'center' describes no one: split the groups.",
};

export function ShapeExplorer() {
  const [shape, setShape] = useState<Shape>("income");
  const [t, setT] = useState(0.55);
  const fam = useMemo(() => family(shape, t), [shape, t]);
  const xs = useMemo(() => SHAPE_U.map(([u, v]) => fam.sample(u, v)), [fam]);

  const stats = useMemo(() => {
    const [a, b] = fam.domain;
    let lo = a;
    let hi = b;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (fam.cdf(mid) < 0.5) lo = mid;
      else hi = mid;
    }
    let mode = a;
    let best = -1;
    for (let i = 0; i <= 2000; i++) {
      const x = a + ((b - a) * i) / 2000;
      const p = fam.pdf(x);
      if (p > best) {
        best = p;
        mode = x;
      }
    }
    const m = mean(xs);
    const m2 = mean(xs.map((x) => (x - m) ** 2));
    const m3 = mean(xs.map((x) => (x - m) ** 3));
    return { median: (lo + hi) / 2, mode, peak: best, skew: m3 / m2 ** 1.5, sampleMean: m, sampleMedian: median(xs) };
  }, [fam, xs]);

  const [a, b] = fam.domain;
  const nb = 40;
  const bw = (b - a) / nb;
  const bins = histogram(
    xs.filter((x) => x >= a && x <= b),
    nb,
    a,
    b,
  );
  const dens = bins.map((bn) => ({ x0: bn.x0, x1: bn.x1, y: bn.count / (SHAPE_N * bw) }));
  const yMax = Math.max(stats.peak, ...dens.map((d) => d.y)) * 1.32;

  const trio = [
    { name: "mean", v: fam.mean },
    { name: "median", v: stats.median },
    { name: "mode", v: stats.mode },
  ];
  const spread = Math.max(...trio.map((q) => q.v)) - Math.min(...trio.map((q) => q.v));
  const order =
    spread < (b - a) * 0.004
      ? "mean = median = mode"
      : [...trio]
          .sort((p, q) => p.v - q.v)
          .map((q) => q.name)
          .join("  <  ");

  return (
    <Figure
      title="Skew decides who wins: mean, median or mode"
      caption={
        <>
          A sample of 1,000 values (bars) from the population curve. Switch the shape, then push the slider to stretch the tail. Mean, median and
          mode line up in a predictable order: the mean is always pulled furthest toward the long tail.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Shape"
              value={shape}
              onChange={setShape}
              size="sm"
              options={[
                { value: "income", label: "Right-skewed income" },
                { value: "symmetric", label: "Symmetric" },
                { value: "exam", label: "Left-skewed exam" },
                { value: "bimodal", label: "Bimodal" },
              ]}
            />
            <Slider
              label={shape === "symmetric" ? "Spread" : shape === "bimodal" ? "Distance between the groups" : "Tail strength"}
              value={t}
              min={0}
              max={1}
              step={0.01}
              onChange={setT}
              format={(v) => `${Math.round(v * 100)}%`}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Mean" value={`${fmt(fam.mean, 1)}`} color={C.orange} sub={`sample ${fmt(stats.sampleMean, 1)}`} />
            <Readout label="Median" value={`${fmt(stats.median, 1)}`} color={C.aqua} sub={`sample ${fmt(stats.sampleMedian, 1)}`} />
            <Readout label="Mode (peak)" value={`${fmt(stats.mode, 1)}`} color={C.violet} sub={fam.unit} />
            <Readout label="Skewness" value={fmt(stats.skew, 2)} sub={stats.skew > 0.2 ? "right tail" : stats.skew < -0.2 ? "left tail" : "≈ symmetric"} />
          </Readouts>
          <div className="rounded-xl bg-white px-4 py-2.5 text-center font-mono text-[15px] font-semibold text-zinc-800 ring-1 ring-zinc-200">{order}</div>
        </div>
      }
    >
      <Narration>{SHAPE_TEXT[shape]}</Narration>
      <div className="mt-3">
        <Plot x={fam.domain} y={[0, yMax]} height={330} xLabel={fam.xLabel} yTicks={[]} ariaLabel="Histogram of a sample with the population density and mean, median and mode markers">
          {(s) => (
            <>
              <Bars s={s} data={dens} color={C.blue} opacity={0.35} gap={1} />
              <FnPath s={s} f={fam.pdf} color={C.blue} width={2.25} samples={400} />
              <Marker s={s} x={stats.mode} y0={0} y1={yMax * 0.7} color={C.violet} dash="2 3" label="mode" labelY={yMax * 0.7} />
              <Marker s={s} x={stats.median} y0={0} y1={yMax * 0.8} color={C.aqua} dash="6 4" label="median" labelY={yMax * 0.8} />
              <Marker s={s} x={fam.mean} y0={0} y1={yMax * 0.9} color={C.orange} label="mean" labelY={yMax * 0.9} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Sample (n = 1,000)", color: C.blue, shape: "box" },
          { label: "Mean", color: C.orange },
          { label: "Median", color: C.aqua, dash: true },
          { label: "Mode", color: C.violet, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Variance as the average squared distance, drawn as real squares.
// ------------------------------------------------------------------

const SQ_INIT = [2, 4, 5, 6, 8, 11];

export function VarianceSquares() {
  const [xs, setXs] = useState<number[]>(SQ_INIT);
  const [ddof, setDdof] = useState<0 | 1>(1);
  const n = xs.length;
  const m = mean(xs);
  const devs = xs.map((x) => x - m);
  const ss = sum(devs.map((d) => d * d));
  const v = ss / (n - ddof);
  const sd = Math.sqrt(v);
  const sdz = Math.sqrt(ss / (n - 1));
  const order = xs.map((x, i) => [x, i] as const).sort((p, q) => p[0] - q[0]);
  const biggest = devs.reduce((bi, d, i) => (Math.abs(d) > Math.abs(devs[bi]) ? i : bi), 0);
  const share = ss > 0 ? (devs[biggest] ** 2 / ss) * 100 : 0;

  return (
    <Figure
      title="Variance is literally an average area"
      caption={
        <>
          Each orange square has side = one point&apos;s distance from the mean, so its area is that point&apos;s squared deviation. Average the
          areas and you get the variance: the violet square. Its side is the standard deviation, back in the original units. Drag a point outward
          and watch its square balloon quadratically.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Average the squares by dividing by"
              value={ddof}
              onChange={setDdof}
              options={[
                { value: 0, label: "n (population)" },
                { value: 1, label: "n − 1 (sample)" },
              ]}
            />
            <Readouts cols={2}>
              <Readout label="Mean x̄" value={fmt(m, 2)} color={C.ink} />
              <Readout label="Σ(x − x̄)²" value={fmt(ss, 2)} sub="total orange area" color={C.orange} />
            </Readouts>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label={ddof ? "Sample variance s²" : "Population variance σ²"} value={fmt(v, 2)} sub={`${fmt(ss, 2)} ÷ ${n - ddof}`} color={C.violet} />
            <Readout label={ddof ? "Sample SD s" : "Population SD σ"} value={fmt(sd, 2)} sub="side of the violet square" />
            <Readout label="Biggest square" value={`${fmt(share, 0)}%`} sub="of the total area" />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setXs(xs.map((x, i) => (i === biggest ? clamp(Math.round((m + (x - m) * 1.5) * 2) / 2, 0, 14) : x)))}>Push the farthest point out</Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setXs(SQ_INIT)}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Plot x={[0, 14]} y={[-5.6, 7]} equal height={470} axes="none" grid={false} margin={{ left: 14, right: 14, top: 8, bottom: 8 }} ariaLabel="Points on a number line with their squared deviations drawn as squares">
        {(s) => (
          <>
            {xs.map((x, i) => {
              const d = x - m;
              return <Rect key={`q${i}`} s={s} x0={m} x1={x} y0={0} y1={Math.abs(d)} fill={C.orange} opacity={0.13} stroke={C.orange} strokeWidth={1.25} />;
            })}
            {xs.map((x, i) => {
              const d = x - m;
              return Math.abs(d) >= 1.3 ? (
                <Label key={`l${i}`} s={s} x={(x + m) / 2} y={Math.abs(d) - 0.55} anchor="middle" color={C.orange} size={11.5} weight={700}>
                  {fmt(d * d, 1)}
                </Label>
              ) : null;
            })}
            <NumberAxis s={s} y={0} ticks={[0, 2, 4, 6, 8, 10, 12, 14]} />
            <Seg s={s} x1={m} x2={m} y1={-0.2} y2={6.8} color={C.ink} dash="5 4" width={1.5} />
            <Label s={s} x={m} y={6.5} dx={6} color={C.ink} size={12} weight={600}>
              {`x̄ = ${fmt(m, 2)}`}
            </Label>
            <Rect s={s} x0={m - sd / 2} x1={m + sd / 2} y0={-0.85} y1={-0.85 - sd} fill={C.violet} opacity={0.22} stroke={C.violet} strokeWidth={2} />
            <Label s={s} x={m + sd / 2} y={-0.85 - sd / 2} dx={8} dy={4} color={C.violet} size={12} weight={700}>
              {`area = ${ddof ? "s²" : "σ²"} = ${fmt(v, 2)}`}
            </Label>
            <Label s={s} x={m} y={-0.85 - sd} dy={16} anchor="middle" color={C.violet} size={11.5} weight={600}>
              {`side = ${fmt(sd, 2)}`}
            </Label>
            {xs.map((x, i) => (
              <DragPoint key={i} s={s} x={x} y={0} r={7} lock="y" snap={0.5} step={0.5} xRange={[0, 14]} label={`Point ${i + 1} at ${x}`} color={C.blue} onChange={(nx) => setXs(xs.map((q, j) => (j === i ? nx : q)))} />
            ))}
          </>
        )}
      </Plot>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {order.map(([x, i]) => {
          const z = sdz > 0 ? (x - m) / sdz : 0;
          return (
            <span key={i} className="rounded-lg bg-zinc-50 px-2.5 py-1 font-mono text-[12px] text-zinc-700 ring-1 ring-zinc-200">
              x = {fmt(x, 1)} → z = <span style={{ color: Math.abs(z) >= 1.5 ? C.red : C.ink }}>{fmt(z, 2)}</span>
            </span>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-zinc-500">z-scores use the sample SD s = {fmt(sdz, 2)}: z = (x − x̄) / s counts how many SDs a point sits from the mean.</p>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Outlier rules: z-score vs IQR fences vs robust z.
// ------------------------------------------------------------------

function baseTimes(n: number, seed: number): number[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => Math.round(200 + randn(rng, 0, 16)));
}
const BASE: Record<10 | 30, number[]> = { 10: baseTimes(9, 41), 30: baseTimes(29, 43) };

export function OutlierRules() {
  const [n, setN] = useState<10 | 30>(10);
  const [sus, setSus] = useState(420);
  const all = [...BASE[n], sus];
  const m = mean(all);
  const s1 = std(all, 1);
  const z = (sus - m) / s1;
  const cap = (n - 1) / Math.sqrt(n);
  const box = boxStats(all);
  const iqrFlag = sus > box.hiFence || sus < box.loFence;
  const med = median(all);
  const mad = median(all.map((x) => Math.abs(x - med)));
  const rz = (0.6745 * (sus - med)) / mad;
  const zFlag = Math.abs(z) > 3;
  const rzFlag = Math.abs(rz) > 3.5;
  const s0 = std(BASE[n], 1);

  const story = !iqrFlag
    ? `${sus} ms sits inside the box-plot fences. Drag the orange point to the right and see which rule catches it first.`
    : n === 10 && !zFlag
      ? `The IQR fence${rzFlag ? " and the robust z" : ""} flag ${sus} ms, but its z-score is only ${fmt(z, 2)}. With n = 10 it can never exceed (n − 1)/√n = ${fmt(cap, 2)}, however far you drag: the outlier inflates the SD it is measured with (s went from ${fmt(s0, 0)} to ${fmt(s1, 0)} ms). This is called masking.`
      : !zFlag
        ? `Flagged by the IQR fence, yet z = ${fmt(z, 2)} is still under 3: the suspect has inflated s from ${fmt(s0, 0)} to ${fmt(s1, 0)} ms. With n = 30 the cap is ${fmt(cap, 2)}, so the z-rule can fire, just later.`
        : `Now the z-rule fires too (z = ${fmt(z, 2)}), but compare the robust z of ${fmt(rz, 1)}: the median and MAD ignore the outlier, while the outlier itself inflated s from ${fmt(s0, 0)} to ${fmt(s1, 0)} ms.`;

  return (
    <Figure
      title="Catch the outlier: three rules race"
      caption={
        <>
          Nine (or 29) normal-looking API latencies plus one orange suspect you control. The grey ticks mark x̄ ± 1, 2, 3 SDs; the red dashed
          lines are the box-plot fences Q1 − 1.5·IQR and Q3 + 1.5·IQR. Quartiles barely react to one extreme value; the SD does.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Sample size"
            value={n}
            onChange={(v) => setN(v)}
            options={[
              { value: 10, label: "n = 10" },
              { value: 30, label: "n = 30" },
            ]}
          />
          <Readouts cols={3}>
            <Readout label="z-score  (|z| > 3)" value={`${fmt(z, 2)} ${zFlag ? "⚑" : ""}`} color={zFlag ? C.red : undefined} sub={`max possible ${fmt(cap, 2)}`} />
            <Readout label="IQR fence" value={iqrFlag ? "outlier ⚑" : "inside"} color={iqrFlag ? C.red : undefined} sub={`fence at ${fmt(box.hiFence, 0)} ms`} />
            <Readout label="Robust z (MAD)  > 3.5" value={`${fmt(rz, 1)} ${rzFlag ? "⚑" : ""}`} color={rzFlag ? C.red : undefined} sub="0.6745 (x − median) / MAD" />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[120, 800]} y={[0, 4.2]} height={250} axes="none" grid={false} clip={false} margin={{ left: 16, right: 16, top: 10, bottom: 8 }} ariaLabel="Latency values with z-score ticks and box-plot fences">
          {(sc) => (
            <>
              {[1, 2, 3].map((kk) =>
                [-1, 1].map((sg) => {
                  const xv = m + sg * kk * s1;
                  if (xv < 120 || xv > 800) return null;
                  return (
                    <g key={`${kk}${sg}`}>
                      <line x1={sc.x(xv)} x2={sc.x(xv)} y1={sc.y(0.55)} y2={sc.y(1.25)} stroke={kk === 3 ? C.ink : C.faint} strokeWidth={kk === 3 ? 2 : 1.25} />
                      <text x={sc.x(xv)} y={sc.y(0.55) + 13} textAnchor="middle" fontSize={10.5} fill={kk === 3 ? C.ink : C.muted} fontWeight={kk === 3 ? 600 : 400}>
                        {`${sg > 0 ? "+" : "−"}${kk}s`}
                      </text>
                    </g>
                  );
                }),
              )}
              <line x1={sc.x(Math.max(120, m - 3 * s1))} x2={sc.x(Math.min(800, m + 3 * s1))} y1={sc.y(0.9)} y2={sc.y(0.9)} stroke={C.faint} strokeWidth={1} />
              <text x={sc.left} y={sc.y(1.25) - 4} fontSize={10.5} fontWeight={600} fill={C.muted}>
                x̄ ± k·s
              </text>
              <BoxPlot s={sc} b={box} y={2.05} h={22} />
              <line x1={sc.x(box.hiFence)} x2={sc.x(box.hiFence)} y1={sc.y(2.05) - 18} y2={sc.y(2.05) + 18} stroke={C.red} strokeDasharray="4 3" strokeWidth={1.75} />
              <text x={sc.x(box.hiFence)} y={sc.y(2.05) - 21} textAnchor="middle" fontSize={10.5} fill={C.red} fontWeight={600}>
                fence
              </text>
              <NumberAxis s={sc} y={2.9} ticks={[200, 300, 400, 500, 600, 700, 800]} label="latency (ms)" />
              {BASE[n].map((x, i) => (
                <circle key={i} cx={sc.x(x)} cy={sc.y(3.45) - (i % 3) * 7} r={4.5} fill={C.blue} fillOpacity={0.8} stroke="#fff" />
              ))}
              <DragPoint s={sc} x={sus} y={3.45} r={8} lock="y" snap={5} step={10} xRange={[150, 800]} label="Suspect latency" color={C.orange} onChange={(nx) => setSus(nx)} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Why n − 1: simulate the two variance estimators.
// ------------------------------------------------------------------

const MU = 50;
const SIGMA = 10;
const MAX_SAMPLES = 20000;

function drawSample(rng: () => number, n: number): number[] {
  return Array.from({ length: n }, () => MU + SIGMA * randn(rng));
}

type BesselState = { n: number; last: number[]; biased: number[]; unbiased: number[] };

function besselStart(n: number): BesselState {
  const rng = mulberry32(99 + n);
  const last = drawSample(rng, n);
  const ss = sum(last.map((x) => (x - mean(last)) ** 2));
  return { n, last, biased: [ss / n], unbiased: [ss / (n - 1)] };
}

export function BesselLab() {
  const [st, setSt] = useState<BesselState>(() => besselStart(3));
  const { n, last } = st;

  function draw(k: number) {
    const rng = mulberry32(newSeed());
    const b = st.biased.slice();
    const u = st.unbiased.slice();
    let sample = last;
    for (let i = 0; i < k && b.length < MAX_SAMPLES; i++) {
      sample = drawSample(rng, n);
      const mm = mean(sample);
      let ss = 0;
      for (const x of sample) ss += (x - mm) ** 2;
      b.push(ss / n);
      u.push(ss / (n - 1));
    }
    setSt({ n, last: sample, biased: b, unbiased: u });
  }

  const xbar = mean(last);
  const ssBar = sum(last.map((x) => (x - xbar) ** 2));
  const ssMu = sum(last.map((x) => (x - MU) ** 2));
  const count = st.biased.length;
  const avgB = mean(st.biased);
  const avgU = mean(st.unbiased);

  const running = useMemo(() => {
    const step = Math.max(1, Math.floor(count / 300));
    const pb: [number, number][] = [];
    const pu: [number, number][] = [];
    let cb = 0;
    let cu = 0;
    for (let i = 0; i < count; i++) {
      cb += st.biased[i];
      cu += st.unbiased[i];
      if (i % step === 0 || i === count - 1) {
        pb.push([i + 1, Math.min(240, cb / (i + 1))]);
        pu.push([i + 1, Math.min(240, cu / (i + 1))]);
      }
    }
    return { pb, pu };
  }, [st, count]);

  const xMax = Math.max(10, count);
  const target = (SIGMA * SIGMA * (n - 1)) / n;

  return (
    <Figure
      title="Why divide by n − 1? Simulate it"
      caption={
        <>
          The population is normal with σ² = 100. Each sample gives two variance estimates: Σ(x − x̄)²/n and Σ(x − x̄)²/(n − 1). Draw thousands of
          samples and track the average of each. The ÷n version settles at σ²·(n − 1)/n, too low; the ÷(n − 1) version settles at 100. Small n makes
          the gap dramatic.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Sample size n"
              value={n}
              onChange={(v) => setSt(besselStart(v))}
              options={[2, 3, 5, 10, 30].map((v) => ({ value: v, label: String(v) }))}
            />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => draw(1)}>Draw 1</Button>
              <Button onClick={() => draw(100)}>+100</Button>
              <Button onClick={() => draw(2000)} variant="primary">
                +2,000
              </Button>
              <Button onClick={() => setSt(besselStart(n))} variant="ghost">
                Reset
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Samples" value={count.toLocaleString("en-US")} />
            <Readout label="Avg of ÷n" value={fmt(avgB, 1)} color={C.orange} sub={`theory ${fmt(target, 1)}`} />
            <Readout label="Avg of ÷(n − 1)" value={fmt(avgU, 1)} color={C.blue} sub="theory 100" />
            <Readout label="Σ(x−x̄)² vs Σ(x−μ)²" value={`${fmt(ssBar, 0)} ≤ ${fmt(ssMu, 0)}`} sub="last sample" />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Latest sample (n = {n})</div>
          <Plot x={[15, 85]} y={[-1, 1.6]} height={230} width={360} axes="none" grid={false} clip={false} margin={{ left: 12, right: 12, top: 10, bottom: 6 }} ariaLabel="The latest sample with distances to the sample mean and the true mean">
            {(s) => (
              <>
                <Seg s={s} x1={MU} x2={MU} y1={-0.45} y2={1.45} color={C.ink} dash="5 4" width={1.5} />
                <Label s={s} x={MU} y={1.45} dy={-2} anchor="middle" size={11} color={C.ink}>
                  μ = 50
                </Label>
                <Seg s={s} x1={xbar} x2={xbar} y1={-0.45} y2={1.15} color={C.orange} width={2.25} />
                <Label s={s} x={xbar} y={1.15} dy={-3} anchor="middle" size={11} color={C.orange} weight={700}>
                  x̄
                </Label>
                {last.map((x, i) => {
                  const yy = 0.2 + (i % 5) * 0.16;
                  return (
                    <g key={`${count}-${i}`}>
                      <Seg s={s} x1={x} x2={xbar} y1={yy} y2={yy} color={C.orange} width={2} opacity={0.6} />
                      <circle cx={s.x(x)} cy={s.y(yy)} r={5.5} fill={C.blue} stroke="#fff" strokeWidth={1.5} className="pi-pop" />
                    </g>
                  );
                })}
                <NumberAxis s={s} y={-0.5} ticks={[20, 30, 40, 50, 60, 70, 80]} />
              </>
            )}
          </Plot>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            The points always sit closer to their own mean x̄ than to the true μ (x̄ minimizes the sum of squares), so Σ(x − x̄)² underestimates the
            spread around μ.
          </p>
        </div>
        <Plot x={[1, xMax]} y={[0, 160]} height={300} width={460} xLabel="samples drawn" yLabel="running average" yTicks={[0, 40, 80, 100, 120, 160]} ariaLabel="Running average of the two variance estimators">
          {(s) => (
            <>
              <Seg s={s} x1={1} x2={xMax} y1={100} y2={100} color={C.blue} dash="5 4" width={1.5} />
              <Seg s={s} x1={1} x2={xMax} y1={target} y2={target} color={C.orange} dash="2 4" width={1.5} />
              <Polyline s={s} points={running.pu} color={C.blue} width={2.25} />
              <Polyline s={s} points={running.pb} color={C.orange} width={2.25} />
              <Label s={s} x={xMax} y={100} dy={-6} anchor="end" color={C.blue} size={11}>
                σ² = 100
              </Label>
              <Label s={s} x={xMax} y={target} dy={14} anchor="end" color={C.orange} size={11}>
                {`σ²(n−1)/n = ${fmt(target, 1)}`}
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "÷(n − 1): unbiased", color: C.blue },
          { label: "÷n: biased low", color: C.orange },
          { label: "Targets", color: C.muted, dash: true },
        ]}
      />
    </Figure>
  );
}
