"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Area, Bars, FnPath, HLine, Label, Legend, Plot, Polyline, Rect, Seg, VLine, type BarDatum } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { binomialPmf, choose, gammaPdf, incGamma, mean, normalCdf, normalPdf, std } from "@/lib/stats";
import { binomial, exponential, mulberry32, newSeed, randn, type Rng } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { niceMax } from "./_shared-b";

const cauchyDraw = (r: Rng) => Math.tan(Math.PI * (r() - 0.5));
const cauchyPdf = (x: number) => 1 / (Math.PI * (1 + x * x));

function skewness(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 3) return NaN;
  const m = mean(xs);
  let m2 = 0;
  let m3 = 0;
  for (const x of xs) {
    const d = x - m;
    m2 += d * d;
    m3 += d * d * d;
  }
  m2 /= n;
  m3 /= n;
  return m2 > 0 ? m3 / m2 ** 1.5 : 0;
}

// ------------------------------------------------------------------
// 1. Law of large numbers: running-average paths inside a σ/√n funnel.
// ------------------------------------------------------------------

type LlnSrc = "coin" | "die" | "lottery" | "cauchy";

const LLN: Record<LlnSrc, { mu: number; sigma: number; draw: (r: Rng) => number; y: [number, number]; what: string }> = {
  coin: { mu: 0.5, sigma: 0.5, draw: (r) => (r() < 0.5 ? 1 : 0), y: [0, 1], what: "heads" },
  die: { mu: 3.5, sigma: Math.sqrt(35 / 12), draw: (r) => 1 + Math.floor(r() * 6), y: [1, 6], what: "pips" },
  lottery: { mu: 1, sigma: Math.sqrt(99), draw: (r) => (r() < 0.01 ? 100 : 0), y: [0, 5], what: "winnings" },
  cauchy: { mu: 0, sigma: NaN, draw: cauchyDraw, y: [-4, 4], what: "value" },
};

const NMAX = 10000;
const MAX_PATHS = 100;
/** Log-spaced n values (1 ... 10,000) at which each path is recorded. */
const IDX: number[] = Array.from(new Set(Array.from({ length: 241 }, (_, k) => Math.round(10 ** ((4 * k) / 240)))));
const LOG_IDX = IDX.map((n) => Math.log10(n));
const N_LABEL = ["1", "10", "100", "1k", "10k"];

function simulatePaths(src: LlnSrc, seed: number): number[][] {
  const rng = mulberry32(seed);
  const draw = LLN[src].draw;
  return Array.from({ length: MAX_PATHS }, () => {
    const out: number[] = [];
    let s = 0;
    let j = 0;
    for (let n = 1; n <= NMAX; n++) {
      s += draw(rng);
      if (n === IDX[j]) {
        out.push(s / n);
        j++;
      }
    }
    return out;
  });
}

export function LlnPaths() {
  const [src, setSrc] = useState<LlnSrc>("coin");
  const [mode, setMode] = useState<"avg" | "dev">("avg");
  const [count, setCount] = useState(20);
  const [seed, setSeed] = useState(7);
  const [logN, setLogN] = useState(4);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current && !reduce) {
        started.current = true;
        setLogN(0);
        setPlaying(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useAnimationFrame(playing, (dt) => {
    const next = Math.min(4, logN + dt * 0.7);
    setLogN(next);
    if (next >= 4) setPlaying(false);
  });

  const paths = useMemo(() => simulatePaths(src, seed), [src, seed]);
  const S = LLN[src];
  const dev = mode === "dev" && src !== "cauchy";
  const finite = Number.isFinite(S.sigma);

  // Index of the last recorded n not beyond the current animation time.
  let j = 0;
  while (j + 1 < IDX.length && LOG_IDX[j + 1] <= logN + 1e-9) j++;
  const nNow = IDX[j];
  const val = (path: number[], k: number) => (dev ? IDX[k] * (path[k] - S.mu) : path[k]);
  const shown = paths.slice(0, count);
  const now = shown.map((p) => val(p, j));
  const band = dev ? S.sigma * Math.sqrt(nNow) : S.sigma / Math.sqrt(nNow);
  const inside = finite ? now.filter((v) => Math.abs(v - (dev ? 0 : S.mu)) <= 2 * band).length / now.length : NaN;
  const spread = now.length > 1 ? std(now, 1) : NaN;

  const yr: [number, number] = dev ? [-3.2 * S.sigma * Math.sqrt(NMAX), 3.2 * S.sigma * Math.sqrt(NMAX)] : S.y;
  const center = dev ? 0 : S.mu;
  const half = (v: number, k: number) => (dev ? k * S.sigma * Math.sqrt(10 ** v) : (k * S.sigma) / Math.sqrt(10 ** v));

  const narr =
    src === "cauchy"
      ? "The Cauchy distribution has no mean. Every so often one enormous draw yanks the running average, no matter how large n is. The law of large numbers needs E|X| < ∞."
      : dev
        ? `Same runs, but now the y-axis is the total minus its expectation, S_n − nμ. The excess does not shrink: it typically grows like σ√n (≈ ${fmt(
            S.sigma * Math.sqrt(nNow),
            1,
          )} at n = ${nNow.toLocaleString("en-US")}). The average still converges because dividing by n beats √n. Nothing compensates.`
        : src === "lottery"
          ? "A ticket pays 100 with probability 1%, so μ = 1 but σ ≈ 9.95. The average sits at 0, then jumps by 100/n at each rare win. Heavy skew makes the LLN slow and lumpy."
          : `Each line is one person ${src === "coin" ? "flipping a coin" : "rolling a die"} and tracking the running average. Early on it swings wildly; by n = ${nNow.toLocaleString(
              "en-US",
            )} every run is squeezed into μ ± σ/√n = ${fmt(S.mu, 1)} ± ${fmt(band, 3)}.`;

  return (
    <Figure
      title="The law of large numbers, many runs at once"
      caption={
        <>
          The x-axis is logarithmic: each tick is 10× more data. The shaded funnel is μ ± σ/√n (dark) and μ ± 2σ/√n (light); about 95% of runs should sit
          inside the light band at any n. Switch to <strong>Total − nμ</strong> to see the gambler&apos;s fallacy die: the raw excess grows, only the average
          converges.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Each draw is"
              value={src}
              onChange={(v) => {
                setSrc(v);
                setLogN(0);
                setPlaying(true);
              }}
              size="sm"
              options={[
                { value: "coin", label: "Coin flip" },
                { value: "die", label: "Die roll" },
                { value: "lottery", label: "Lottery ticket" },
                { value: "cauchy", label: "Cauchy" },
              ]}
            />
            <Segmented
              label="Plot"
              value={dev ? "dev" : "avg"}
              onChange={(v) => setMode(v)}
              size="sm"
              options={[
                { value: "avg", label: "Running average" },
                { value: "dev", label: "Total − nμ" },
              ]}
            />
            <Segmented
              label="Number of runs"
              value={count}
              onChange={setCount}
              size="sm"
              options={[
                { value: 1, label: "1" },
                { value: 20, label: "20" },
                { value: 100, label: "100" },
              ]}
            />
            <div className="flex flex-wrap items-end justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setSeed(newSeed());
                  setLogN(0);
                  setPlaying(true);
                }}
              >
                New runs
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (playing) setPlaying(false);
                  else {
                    if (logN >= 4) setLogN(0);
                    setPlaying(true);
                  }
                }}
              >
                {playing ? "Pause" : logN >= 4 ? "Replay" : "Play"}
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="n" value={nNow.toLocaleString("en-US")} />
            <Readout label="Spread across runs" value={Number.isFinite(spread) ? fmt(spread, dev ? 1 : 3) : "—"} color={C.blue} sub="SD of the current values" />
            <Readout label={dev ? "Theory σ√n" : "Theory σ/√n"} value={finite ? fmt(band, dev ? 1 : 3) : "undefined"} color={C.aqua} />
            <Readout label="Inside ±2 bands" value={finite ? pct(inside, 0) : "—"} sub="≈ 95% expected" />
          </Readouts>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div ref={root} className="mt-3">
        <Plot
          x={[0, 4]}
          y={yr}
          height={340}
          xTicks={[0, 1, 2, 3, 4]}
          formatX={(v) => N_LABEL[Math.round(v)] ?? ""}
          xLabel="number of draws n (log scale)"
          yLabel={dev ? "total − nμ" : `running average of ${S.what}`}
          ariaLabel="Running averages of many independent runs converging inside a shrinking funnel"
        >
          {(s) => (
            <>
              {finite && <Area s={s} f={(v) => center + half(v, 2)} base={(v) => center - half(v, 2)} color={C.aqua} opacity={0.12} samples={160} />}
              {finite && <Area s={s} f={(v) => center + half(v, 1)} base={(v) => center - half(v, 1)} color={C.aqua} opacity={0.2} samples={160} />}
              <HLine s={s} y={center} color={C.ink} dash="5 4" width={1.25} />
              {shown.slice(1).map((p, i) => (
                <Polyline
                  key={i}
                  s={s}
                  points={p.slice(0, j + 1).map((_, k) => [LOG_IDX[k], val(p, k)] as [number, number])}
                  color={C.blue}
                  width={1}
                  opacity={count > 20 ? 0.22 : 0.4}
                />
              ))}
              <Polyline s={s} points={shown[0].slice(0, j + 1).map((_, k) => [LOG_IDX[k], val(shown[0], k)] as [number, number])} color={C.orange} width={2.25} />
              <VLine s={s} x={LOG_IDX[j]} color={C.faint} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "One highlighted run", color: C.orange },
          { label: "Other runs", color: C.blue },
          { label: dev ? "±σ√n, ±2σ√n" : "±σ/√n, ±2σ/√n", color: C.aqua, shape: "box" },
          { label: dev ? "0" : "true mean μ", color: C.ink, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The CLT machine.
// ------------------------------------------------------------------

type CltSrc = "uniform" | "exponential" | "bimodal" | "die" | "cauchy";

const DIE0 = [8, 4, 2, 1, 1, 1];
const MAX_MEANS = 20000;

const DOMAIN: Record<CltSrc, [number, number]> = {
  uniform: [-0.1, 1.1],
  exponential: [0, 5],
  bimodal: [-4, 4],
  die: [0.5, 6.5],
  cauchy: [-6, 6],
};

function dieMoments(w: readonly number[]) {
  const tot = w.reduce((a, b) => a + b, 0);
  const p = w.map((v) => v / tot);
  const mu = p.reduce((a, pk, k) => a + pk * (k + 1), 0);
  const v = p.reduce((a, pk, k) => a + pk * (k + 1 - mu) ** 2, 0);
  const m3 = p.reduce((a, pk, k) => a + pk * (k + 1 - mu) ** 3, 0);
  return { p, mu, sigma: Math.sqrt(v), skew: v > 0 ? m3 / v ** 1.5 : 0 };
}

function moments(src: CltSrc, w: readonly number[]): { mu: number; sigma: number; skew: number } {
  switch (src) {
    case "uniform":
      return { mu: 0.5, sigma: Math.sqrt(1 / 12), skew: 0 };
    case "exponential":
      return { mu: 1, sigma: 1, skew: 2 };
    case "bimodal":
      return { mu: 0, sigma: Math.sqrt(4.25), skew: 0 };
    case "die":
      return dieMoments(w);
    default:
      return { mu: NaN, sigma: NaN, skew: NaN };
  }
}

function drawOne(src: CltSrc, r: Rng, cum: readonly number[]): number {
  switch (src) {
    case "uniform":
      return r();
    case "exponential":
      return exponential(r, 1);
    case "bimodal":
      return (r() < 0.5 ? -2 : 2) + randn(r, 0, 0.5);
    case "die": {
      const u = r();
      let k = 0;
      while (k < 5 && u >= cum[k]) k++;
      return k + 1;
    }
    default:
      return cauchyDraw(r);
  }
}

const sourcePdf: Record<Exclude<CltSrc, "die">, (x: number) => number> = {
  uniform: (x) => (x >= 0 && x <= 1 ? 1 : 0),
  exponential: (x) => (x < 0 ? 0 : Math.exp(-x)),
  bimodal: (x) => 0.5 * normalPdf(x, -2, 0.5) + 0.5 * normalPdf(x, 2, 0.5),
  cauchy: cauchyPdf,
};

/** Histogram geometry for the sample means. Die means live on a lattice of step 1/n, so bins follow it. */
function meanBins(src: CltSrc, n: number): { edges: number[]; binOf: (m: number) => number } {
  if (src === "die") {
    const k = Math.ceil((5 * n + 1) / 60);
    const nb = Math.ceil((5 * n + 1) / k);
    const edges = Array.from({ length: nb + 1 }, (_, i) => (n + i * k - 0.5) / n);
    return { edges, binOf: (m) => Math.floor((Math.round(m * n) - n) / k) };
  }
  const [a, b] = DOMAIN[src];
  const nb = 60;
  const w = (b - a) / nb;
  const edges = Array.from({ length: nb + 1 }, (_, i) => a + i * w);
  return { edges, binOf: (m) => (m < a || m >= b ? -1 : Math.min(nb - 1, Math.floor((m - a) / w))) };
}

/** Tallest the means' density can get (exact where cheap), so the y-axis doesn't jump around. */
function expectedPeak(src: CltSrc, n: number, w: readonly number[], sigma: number): number {
  const normalPeak = Number.isFinite(sigma) ? Math.sqrt(n) / (sigma * Math.sqrt(2 * Math.PI)) : 0;
  switch (src) {
    case "uniform":
      return n === 1 ? 1 : n === 2 ? 2 : normalPeak * 1.03;
    case "exponential":
      return n === 1 ? 1 : gammaPdf((n - 1) / n, n, n);
    case "bimodal": {
      let best = 0;
      for (let i = 0; i <= 400; i++) {
        const x = -3 + (6 * i) / 400;
        let d = 0;
        for (let k = 0; k <= n; k++) d += (choose(n, k) / 2 ** n) * normalPdf(x, (4 * k - 2 * n) / n, 0.5 / Math.sqrt(n));
        if (d > best) best = d;
      }
      return best;
    }
    case "die": {
      const { p } = dieMoments(w);
      let pmf = [1];
      for (let t = 0; t < n; t++) {
        const next = new Array<number>(pmf.length + 5).fill(0);
        for (let i = 0; i < pmf.length; i++) for (let f = 0; f < 6; f++) next[i + f] += pmf[i] * p[f];
        pmf = next;
      }
      const k = Math.ceil((5 * n + 1) / 60);
      let best = 0;
      for (let i = 0; i < pmf.length; i += k) {
        let s = 0;
        for (let q = i; q < Math.min(pmf.length, i + k); q++) s += pmf[q];
        best = Math.max(best, (s * n) / k);
      }
      return Math.max(best, normalPeak);
    }
    default:
      return 1 / Math.PI;
  }
}

export function CltMachine() {
  const [rng] = useState(() => mulberry32(1729));
  const [src, setSrc] = useState<CltSrc>("exponential");
  const [n, setN] = useState(5);
  const [weights, setWeights] = useState<number[]>(DIE0);
  const [means, setMeans] = useState<number[]>([]);
  const [last, setLast] = useState<number[]>([]);
  const [pending, setPending] = useState(0);
  const [batch, setBatch] = useState(1);

  const mom = moments(src, weights);
  const finite = Number.isFinite(mom.sigma);
  const cum = useMemo(() => {
    const tot = weights.reduce((a, b) => a + b, 0);
    const out: number[] = [];
    for (let i = 0; i < weights.length; i++) out.push((i ? out[i - 1] : 0) + weights[i] / tot);
    return out;
  }, [weights]);
  const { edges, binOf } = useMemo(() => meanBins(src, n), [src, n]);
  const counts = useMemo(() => {
    const out = new Array<number>(edges.length - 1).fill(0);
    for (const m of means) {
      const i = binOf(m);
      if (i >= 0 && i < out.length) out[i]++;
    }
    return out;
  }, [means, edges, binOf]);
  const peak = useMemo(() => expectedPeak(src, n, weights, mom.sigma), [src, n, weights, mom.sigma]);

  function sample(): number[] {
    return Array.from({ length: n }, () => drawOne(src, rng, cum));
  }

  useInterval(pending > 0, 30, () => {
    const m = Math.min(pending, batch, MAX_MEANS - means.length);
    if (m <= 0) {
      setPending(0);
      return;
    }
    let draws: number[] = [];
    const fresh: number[] = [];
    for (let i = 0; i < m; i++) {
      draws = sample();
      fresh.push(mean(draws));
    }
    setMeans([...means, ...fresh]);
    setLast(draws);
    setPending(pending - m);
  });

  function drawMany(k: number) {
    setBatch(Math.max(1, Math.ceil(k / 25)));
    setPending(pending + k);
  }

  function drawSingle() {
    if (means.length >= MAX_MEANS) return;
    const d = sample();
    setLast(d);
    setMeans([...means, mean(d)]);
  }

  function reset() {
    setMeans([]);
    setLast([]);
    setPending(0);
  }

  const [d0, d1] = DOMAIN[src];
  const N = means.length;
  const se = mom.sigma / Math.sqrt(n);
  const ymax = niceMax(Math.max(peak, finite ? Math.sqrt(n) / (mom.sigma * Math.sqrt(2 * Math.PI)) : 0) * 1.12);
  const lastMean = last.length ? mean(last) : NaN;
  const lastBin = Number.isFinite(lastMean) ? binOf(lastMean) : -1;
  const bars: BarDatum[] = counts.map((c, i) => ({
    x0: edges[i],
    x1: edges[i + 1],
    y: N ? Math.min(c / (N * (edges[i + 1] - edges[i])), ymax * 1.3) : 0,
    color: i === lastBin ? C.aqua : C.blue,
    opacity: i === lastBin ? 0.95 : 0.55,
  }));
  const sdMeans = N > 1 ? std(means, 1) : NaN;
  const skMeans = skewness(means);

  // Source panel.
  const srcPeak = src === "die" ? 10 : niceMax(src === "uniform" ? 1.15 : src === "exponential" ? 1.1 : src === "bimodal" ? 0.45 : 0.36);
  const dotY = (i: number) => srcPeak * (0.06 + 0.16 * ((i * 0.618034) % 1));

  const narr =
    src === "cauchy"
      ? `The Cauchy has no mean and infinite variance. The average of n Cauchy draws is again a standard Cauchy, so the histogram does not narrow at all as n grows. Try n = 1 and n = 50: same picture. Finite variance is not a technicality.`
      : n === 1
        ? "With n = 1 the 'sample mean' is just one draw, so the histogram simply copies the source distribution. Now raise n."
        : `Each sample averages n = ${n} draws. The means pile up into a bell centered at μ = ${fmt(mom.mu, 2)} with spread σ/√n = ${fmt(se, 3)}${
            src === "exponential" || (src === "die" && Math.abs(mom.skew) > 0.3)
              ? `, even though the source is skewed. Leftover skew shrinks like γ/√n = ${fmt(mom.skew / Math.sqrt(n), 2)}.`
              : src === "bimodal"
                ? n < 12
                  ? ", but with two far-apart humps it takes a while: small n gives several bumps (how many draws came from each hump)."
                  : ". The bumps have merged into one bell."
                : "."
          }`;

  return (
    <Figure
      title="The CLT machine"
      caption={
        <>
          Left: the population you draw from (for the die, <strong>drag the bar tops</strong> to load it however you like). Each sample takes n draws (teal
          dots) and records their mean. Right: the histogram of many sample means, with the normal curve the CLT predicts, N(μ, σ²/n). Change n and watch
          the shape morph.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Population"
              value={src}
              onChange={(v) => {
                setSrc(v);
                reset();
              }}
              size="sm"
              options={[
                { value: "uniform", label: "Uniform" },
                { value: "exponential", label: "Exponential" },
                { value: "bimodal", label: "Bimodal" },
                { value: "die", label: "Custom die" },
                { value: "cauchy", label: "Cauchy" },
              ]}
            />
            <Slider
              label="Sample size n"
              value={n}
              min={1}
              max={50}
              step={1}
              onChange={(v) => {
                setN(v);
                reset();
              }}
              hint="Changing n clears the histogram"
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Sample means" value={N.toLocaleString("en-US")} />
            <Readout label="Mean of means" value={N ? fmt(mean(means), 3) : "—"} sub={finite ? `theory μ = ${fmt(mom.mu, 3)}` : "μ undefined"} />
            <Readout label="SD of means" value={Number.isFinite(sdMeans) ? fmt(sdMeans, 3) : "—"} color={C.blue} sub={finite ? `theory σ/√n = ${fmt(se, 3)}` : "σ = ∞"} />
            <Readout label="Skewness of means" value={Number.isFinite(skMeans) ? fmt(skMeans, 2) : "—"} sub={finite ? `theory γ/√n = ${fmt(mom.skew / Math.sqrt(n), 2)}` : "undefined"} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={drawSingle} disabled={N >= MAX_MEANS}>
              Draw 1 sample
            </Button>
            <Button onClick={() => drawMany(100)} disabled={N + pending >= MAX_MEANS}>
              Draw 100
            </Button>
            <Button variant="primary" onClick={() => drawMany(1000)} disabled={N + pending >= MAX_MEANS}>
              Draw 1,000
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-[13px] font-semibold text-zinc-700">Population (one draw)</div>
          <Plot
            x={[d0, d1]}
            y={[0, srcPeak]}
            width={420}
            height={290}
            xLabel="x"
            yLabel={src === "die" ? "weight (drag the tops)" : "density"}
            xTicks={src === "die" ? [1, 2, 3, 4, 5, 6] : 6}
            ariaLabel="The population distribution with the latest sample's draws"
            overlay={
              src === "die"
                ? (s) => (
                    <>
                      {weights.map((wv, k) => (
                        <DragPoint
                          key={k}
                          s={s}
                          x={k + 1}
                          y={wv}
                          lock="x"
                          r={6}
                          color={C.blue}
                          label={`Weight of face ${k + 1}`}
                          step={0.5}
                          yRange={[0.1, 10]}
                          onChange={(_, v) => {
                            setWeights(weights.map((q, i) => (i === k ? v : q)));
                            reset();
                          }}
                        />
                      ))}
                    </>
                  )
                : undefined
            }
          >
            {(s) => (
              <>
                {src === "die" ? (
                  <>
                    <Bars s={s} data={weights.map((wv, k) => ({ x0: k + 0.62, x1: k + 1.38, y: wv }))} color={C.blue} opacity={0.5} />
                    {dieMoments(weights).p.map((pk, k) => (
                      <Label key={k} s={s} x={k + 1} y={Math.min(weights[k], 8.6)} dy={-16} anchor="middle" size={11} color={C.text}>
                        {pct(pk, 0)}
                      </Label>
                    ))}
                  </>
                ) : (
                  <>
                    <Area s={s} f={sourcePdf[src]} color={C.blue} opacity={0.15} samples={300} />
                    <FnPath s={s} f={sourcePdf[src]} color={C.blue} width={2.25} samples={400} />
                  </>
                )}
                {finite && <VLine s={s} x={mom.mu} color={C.ink} dash="5 4" />}
                {last.map((x, i) => (
                  <circle
                    key={`${N}-${i}`}
                    className="pi-pop"
                    cx={s.x(src === "die" ? x + (((i * 0.37) % 1) - 0.5) * 0.5 : x)}
                    cy={s.y(dotY(i))}
                    r={4}
                    fill={C.aqua}
                    stroke="#fff"
                    strokeWidth={1}
                    style={{ transformBox: "fill-box", transformOrigin: "center" }}
                  />
                ))}
                {Number.isFinite(lastMean) && <Seg s={s} x1={lastMean} y1={0} x2={lastMean} y2={srcPeak * 0.3} color={C.aqua} width={3} />}
                {Number.isFinite(lastMean) && (
                  <Label s={s} x={lastMean} y={srcPeak * 0.3} dy={-6} anchor="middle" color={C.aqua} size={12} weight={700}>
                    x̄
                  </Label>
                )}
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-[13px] font-semibold text-zinc-700">Sample means (n = {n} each)</div>
          <Plot x={[d0, d1]} y={[0, ymax]} width={420} height={290} xLabel="sample mean x̄" yLabel="density" ariaLabel="Histogram of sample means with the CLT normal curve">
            {(s) => (
              <>
                <Bars s={s} data={bars} gap={src === "die" && n * 5 + 1 > 30 ? 0.5 : 1} />
                {finite ? (
                  <FnPath s={s} f={(x) => normalPdf(x, mom.mu, se)} color={C.orange} width={2.5} samples={500} />
                ) : (
                  <FnPath s={s} f={cauchyPdf} color={C.orange} width={2.5} dash="6 4" />
                )}
              </>
            )}
          </Plot>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Histogram of sample means", color: C.blue, shape: "box" },
          { label: finite ? "CLT prediction N(μ, σ²/n)" : "Standard Cauchy (= one draw)", color: C.orange, dash: !finite },
          { label: "Latest sample: draws, mean and its bin", color: C.aqua, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. How large is "large enough"? Exact distribution of the mean vs the normal.
// ------------------------------------------------------------------

type AccSrc = "exp" | "coin" | "rare5" | "rare1";
const N_LIST = [1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 500, 1000];
const Z95 = 1.6449;

const ACC: Record<AccSrc, { p?: number; name: string }> = {
  exp: { name: "Exponential(1)" },
  coin: { p: 0.5, name: "Bernoulli(0.5)" },
  rare5: { p: 0.05, name: "Bernoulli(0.05)" },
  rare1: { p: 0.01, name: "Bernoulli(0.01)" },
};

export function CltAccuracy() {
  const [src, setSrc] = useState<AccSrc>("exp");
  const [ni, setNi] = useState(6);
  const n = N_LIST[ni];
  const p = ACC[src].p;

  const exact = useMemo(() => {
    if (p === undefined) {
      const rt = n > 0 ? 1 - incGamma(n, n * (1 + Z95 / Math.sqrt(n))) : 0;
      const lo = 1 - Z95 / Math.sqrt(n);
      const lt = lo > 0 ? incGamma(n, n * lo) : 0;
      return { right: rt, left: lt, skew: 2 / Math.sqrt(n), bars: [] as BarDatum[], sd: 1 };
    }
    const sd = Math.sqrt(n * p * (1 - p));
    const mu = n * p;
    let right = 0;
    let left = 0;
    const bars: BarDatum[] = [];
    for (let k = 0; k <= n; k++) {
      const pk = binomialPmf(k, n, p);
      const z = (k - mu) / sd;
      if (z > Z95) right += pk;
      if (z < -Z95) left += pk;
      if (z > -5.5 && z < 5.5)
        bars.push({ x0: z - 0.5 / sd, x1: z + 0.5 / sd, y: pk * sd, color: Math.abs(z) > Z95 ? C.red : C.blue, opacity: Math.abs(z) > Z95 ? 0.5 : 0.45 });
    }
    return { right, left, skew: (1 - 2 * p) / sd, bars, sd };
  }, [n, p]);

  const expZ = (z: number) => gammaPdf(1 + z / Math.sqrt(n), n, n) * (1 / Math.sqrt(n)) * 1;
  const ymax = p === undefined ? niceMax(Math.min(1.2, Math.max(0.42, ...Array.from({ length: 81 }, (_, i) => expZ(-4 + i * 0.1)))) * 1.08) : niceMax(Math.min(1.2, Math.max(0.42, ...exact.bars.map((b) => b.y))) * 1.08);
  const ok = Math.abs(exact.right - 0.05) < 0.005 && Math.abs(exact.left - 0.05) < 0.005;
  const np = p !== undefined ? n * p : NaN;

  const narr = ok
    ? `Close enough: both tails are within half a percentage point of the promised 5%. Skewness of the mean is down to ${fmt(exact.skew, 2)}.`
    : `The normal approximation promises 5% beyond each of ±1.645 SE. The exact answer: ${pct(exact.right, 1)} in the right tail and ${pct(exact.left, 1)} in the left. Skewness of the mean is ${fmt(
        exact.skew,
        2,
      )}${p !== undefined && np < 10 ? `, and np = ${fmt(np, np < 1 ? 2 : 1)}: with so few expected successes the sum is still lumpy and lopsided` : ""}.`;

  return (
    <Figure
      title="How large is “large enough”?"
      caption={
        <>
          Exact distribution of the standardized sample mean (no simulation) against the standard normal. Red marks the probability beyond ±1.645, which
          the normal approximation says is 5% on each side. Skewed sources (exponential, rare events) need far more than the folklore n = 30.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Each observation is"
              value={src}
              onChange={setSrc}
              size="sm"
              options={[
                { value: "exp", label: "Exponential" },
                { value: "coin", label: "Bernoulli 0.5" },
                { value: "rare5", label: "Bernoulli 0.05" },
                { value: "rare1", label: "Bernoulli 0.01" },
              ]}
            />
            <Slider label="Sample size n" value={ni} min={0} max={N_LIST.length - 1} step={1} onChange={setNi} format={(v) => String(N_LIST[v])} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Skewness of x̄" value={fmt(exact.skew, 2)} sub="0 for a normal" />
            <Readout label="Right tail (exact)" value={pct(exact.right, 1)} color={C.red} sub="normal says 5.0%" />
            <Readout label="Left tail (exact)" value={pct(exact.left, 1)} color={C.red} sub="normal says 5.0%" />
            <Readout label={p !== undefined ? "np (expected successes)" : "n"} value={p !== undefined ? fmt(np, np < 10 ? 2 : 0) : String(n)} />
          </Readouts>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3">
        <Plot x={[-4, 4]} y={[0, ymax]} height={300} xTicks={[-3, -2, -1, 0, 1, 2, 3]} xLabel="standardized mean z = (x̄ − μ) / (σ/√n)" yLabel="density" ariaLabel="Exact distribution of the standardized mean against the standard normal">
          {(s) => (
            <>
              {p === undefined ? (
                <>
                  <Area s={s} f={expZ} from={-4} to={-Z95} color={C.red} opacity={0.35} />
                  <Area s={s} f={expZ} from={Z95} to={4} color={C.red} opacity={0.35} />
                  <Area s={s} f={expZ} from={-Z95} to={Z95} color={C.blue} opacity={0.15} />
                  <FnPath s={s} f={expZ} color={C.blue} width={2.5} samples={500} />
                </>
              ) : (
                <Bars s={s} data={exact.bars} gap={exact.sd > 8 ? 0.4 : 1} />
              )}
              <FnPath s={s} f={(z) => normalPdf(z)} color={C.orange} width={2.25} dash="6 4" />
              <VLine s={s} x={-Z95} color={C.red} />
              <VLine s={s} x={Z95} color={C.red} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: `Exact distribution of the mean (${ACC[src].name}, n = ${n})`, color: C.blue, shape: "box" },
          { label: "Standard normal (CLT)", color: C.orange, dash: true },
          { label: "Mass beyond ±1.645", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Why it matters: the CLT inside an A/B test.
// ------------------------------------------------------------------

const BASE = 0.1;
const AB_N = [500, 1000, 2000, 4000, 8000];
const MAX_EXP = 3000;
const AB_BINS = 44;

type Exp = { d: number; sig: boolean };

export function AbTestClt() {
  const [rng] = useState(() => mulberry32(4242));
  const [lift, setLift] = useState(1);
  const [ni, setNi] = useState(2);
  const [runs, setRuns] = useState<Exp[]>([]);
  const [pending, setPending] = useState(0);
  const [batch, setBatch] = useState(1);

  const n = AB_N[ni];
  const pA = BASE;
  const pB = BASE + lift / 100;
  const pbar = (pA + pB) / 2;
  const se0 = Math.sqrt((2 * pbar * (1 - pbar)) / n) * 100;
  const se1 = Math.sqrt((pA * (1 - pA) + pB * (1 - pB)) / n) * 100;
  const crit = 1.96 * se0;
  const power = normalCdf((lift - crit) / se1) + normalCdf((-lift - crit) / se1);

  function runOne(): Exp {
    const a = binomial(rng, n, pA);
    const b = binomial(rng, n, pB);
    const pooled = (a + b) / (2 * n);
    const se = Math.sqrt((2 * pooled * (1 - pooled)) / n);
    const d = (b - a) / n;
    return { d: d * 100, sig: se > 0 && Math.abs(d / se) > 1.96 };
  }

  useInterval(pending > 0, 40, () => {
    const m = Math.min(pending, batch, MAX_EXP - runs.length);
    if (m <= 0) {
      setPending(0);
      return;
    }
    const fresh = Array.from({ length: m }, runOne);
    setRuns([...runs, ...fresh]);
    setPending(pending - m);
  });

  function run(k: number) {
    setBatch(Math.max(1, Math.ceil(k / 25)));
    setPending(pending + k);
  }

  function reset() {
    setRuns([]);
    setPending(0);
  }

  const lo = Math.min(-4.2 * se0, lift - 4.2 * se1);
  const hi = Math.max(4.2 * se0, lift + 4.2 * se1);
  const nb = AB_BINS;
  const w = (hi - lo) / nb;
  const hist = useMemo(() => {
    const sig = new Array<number>(AB_BINS).fill(0);
    const non = new Array<number>(AB_BINS).fill(0);
    for (const r of runs) {
      if (r.d < lo || r.d >= hi) continue;
      const i = Math.min(AB_BINS - 1, Math.floor((r.d - lo) / w));
      if (r.sig) sig[i]++;
      else non[i]++;
    }
    return { sig, non };
  }, [runs, lo, hi, w]);
  const N = runs.length;
  const share = N ? runs.filter((r) => r.sig).length / N : NaN;
  const ymax = niceMax((1 / (se1 * Math.sqrt(2 * Math.PI))) * 1.35);
  const dens = (c: number) => (N ? c / (N * w) : 0);

  const narr =
    N === 0
      ? `Variant B truly converts at ${fmt(pB * 100, 2)}% vs A's 10%, with ${n.toLocaleString("en-US")} users per arm. Run experiments and see what lifts you'd actually observe.`
      : lift === 0
        ? `No true difference, yet ${pct(share, 1)} of experiments come out "significant". That's the false-positive rate α = 5% the ±1.96 cutoff was built for, and the CLT is what makes 1.96 the right number.`
        : `Observed lifts scatter around the true +${fmt(lift, 2)} pp with standard error ${fmt(se1, 2)} pp, the bell the CLT predicts for a difference of two means. Only experiments beyond the dashed cutoffs (blue) are declared wins: ${pct(
            share,
            1,
          )} so far, vs ${pct(power, 1)} predicted power.`;

  return (
    <Figure
      title="Why it matters: the CLT inside every A/B test"
      caption={
        <>
          Each experiment shows {n.toLocaleString("en-US")} users each variant and records the observed lift p̂_B − p̂_A. Individual users are 0/1, nothing
          like a bell curve, but the <em>difference of averages</em> is normal by the CLT, centered on the true lift with standard error √(p_A(1−p_A)/n +
          p_B(1−p_B)/n). That is the whole justification for z-tests and ±1.96·SE confidence intervals.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="True lift of B (percentage points)" value={lift} min={0} max={3} step={0.25} onChange={(v) => {
                setLift(v);
                reset();
              }} format={(v) => `+${fmt(v, 2)} pp`} />
            <Slider label="Users per arm n" value={ni} min={0} max={AB_N.length - 1} step={1} onChange={(v) => {
                setNi(v);
                reset();
              }} format={(v) => AB_N[v].toLocaleString("en-US")} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Experiments" value={N.toLocaleString("en-US")} />
            <Readout label="SE of the lift" value={`${fmt(se1, 2)} pp`} color={C.orange} />
            <Readout label="Declared significant" value={Number.isFinite(share) ? pct(share, 1) : "—"} color={C.blue} sub="simulated" />
            <Readout label={lift === 0 ? "Expected (α)" : "CLT power"} value={pct(power, 1)} sub="from the normal curve" />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => run(1)} disabled={N + pending >= MAX_EXP}>
              Run 1 experiment
            </Button>
            <Button onClick={() => run(100)} disabled={N + pending >= MAX_EXP}>
              Run 100
            </Button>
            <Button variant="primary" onClick={() => run(1000)} disabled={N + pending >= MAX_EXP}>
              Run 1,000
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3">
        <Plot x={[lo, hi]} y={[0, ymax]} height={300} xLabel="observed lift p̂_B − p̂_A (percentage points)" yLabel="density" ariaLabel="Histogram of observed lifts across simulated A/B tests">
          {(s) => (
            <>
              {hist.non.map((c, i) => (
                <Rect key={`n${i}`} s={s} x0={lo + i * w + w * 0.04} x1={lo + (i + 1) * w - w * 0.04} y0={0} y1={dens(c)} fill={C.faint} opacity={0.55} />
              ))}
              {hist.sig.map((c, i) => (
                <Rect key={`s${i}`} s={s} x0={lo + i * w + w * 0.04} x1={lo + (i + 1) * w - w * 0.04} y0={dens(hist.non[i])} y1={dens(hist.non[i] + c)} fill={C.blue} opacity={0.75} />
              ))}
              <FnPath s={s} f={(x) => normalPdf(x, 0, se0)} color={C.muted} width={1.75} dash="3 4" />
              <FnPath s={s} f={(x) => normalPdf(x, lift, se1)} color={C.orange} width={2.5} />
              <VLine s={s} x={crit} color={C.ink} dash="6 4" />
              <VLine s={s} x={-crit} color={C.ink} dash="6 4" />
              <Label s={s} x={crit} y={ymax * 0.93} dx={5} color={C.ink} size={11}>
                +1.96 SE
              </Label>
              <VLine s={s} x={0} color={C.faint} dash="" />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Not significant", color: C.faint, shape: "box" },
          { label: "Declared significant", color: C.blue, shape: "box" },
          { label: "CLT: N(true lift, SE²)", color: C.orange },
          { label: "If there were no lift (null)", color: C.muted, dash: true },
        ]}
      />
    </Figure>
  );
}
