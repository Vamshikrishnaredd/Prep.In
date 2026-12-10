"use client";

import { useMemo, useState } from "react";
import { Area, Bars, FnPath, HLine, Label, Legend, Plot, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C, seq } from "@/components/viz/colors";
import { mean, normalPdf, std } from "@/lib/stats";
import { exponential, mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt, pct, signed } from "@/lib/format";
import { histBars } from "./_shared-b";

const xlogy = (x: number, y: number) => (x === 0 ? 0 : x * Math.log(y));
const bernLL = (k: number, n: number, p: number) => xlogy(k, p) + xlogy(n - k, 1 - p);

function sci(v: number): string {
  if (v === 0) return "0";
  const e = Math.floor(Math.log10(v));
  const m = v / 10 ** e;
  return e >= -2 ? fmt(v, 4) : `${fmt(m, 2)}×10^${e}`;
}

// ------------------------------------------------------------------
// 1. Coin flips: likelihood and log-likelihood over p.
// ------------------------------------------------------------------

const START_FLIPS = [1, 0, 1, 1, 0, 1, 1, 1, 0, 1];

export function CoinLikelihood() {
  const [flips, setFlips] = useState<number[]>(START_FLIPS);
  const [p, setP] = useState(0.4);
  const [climbing, setClimbing] = useState(false);
  const n = flips.length;
  const k = flips.reduce((a, b) => a + b, 0);
  const phat = n ? k / n : 0.5;
  const llHat = bernLL(k, n, Math.min(1 - 1e-12, Math.max(1e-12, phat)));
  const ll = (q: number) => bernLL(k, n, q);
  const rel = (q: number) => Math.exp(ll(q) - llHat);
  const score = n ? k / p - (n - k) / (1 - p) : 0;
  const curLL = ll(p);
  const lik = Math.exp(curLL);
  const ratio = Math.exp(llHat - curLL);
  const atMax = Math.abs(p - phat) < 0.006;

  useAnimationFrame(climbing, (dt) => {
    const target = Math.min(0.995, Math.max(0.005, phat));
    const next = p + (target - p) * (1 - Math.exp(-dt * 3.5));
    setP(next);
    if (Math.abs(next - target) < 0.0015) {
      setP(target);
      setClimbing(false);
    }
  });

  function add(v: number[]) {
    setClimbing(false);
    setFlips([...flips, ...v].slice(-200));
  }

  const lo = llHat - 14;
  const story =
    n === 0
      ? "No data yet: every p is equally likely to have produced nothing. Flip some coins."
      : atMax
        ? `At p = ${fmt(phat, 3)} = ${k}/${n} the log-likelihood is flat (slope 0): no nearby p explains the data better. That's the maximum likelihood estimate.`
        : `At p = ${fmt(p, 3)} these ${n} flips are ${ratio < 1000 ? fmt(ratio, 1) : sci(ratio)}× less likely than at p̂ = ${fmt(phat, 3)}. The log-likelihood slope is ${signed(
            score,
            1,
          )}: ${score > 0 ? "uphill to the right" : "uphill to the left"}.`;

  return (
    <Figure
      title="Slide p until the data look most probable"
      caption={
        <>
          Drag the handle along p. Top: the likelihood L(p) = p<sup>k</sup>(1 − p)<sup>n − k</sup>, scaled so its peak is 1 (the raw values are tiny).
          Bottom: the log-likelihood, with the tangent at your p. Both peak at the same place, k/n, where the tangent is flat. Add flips and watch the
          curves sharpen: more data, less doubt about p.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => add([1])}>+ Heads</Button>
            <Button onClick={() => add([0])}>+ Tails</Button>
            <Button
              onClick={() => {
                const rng = mulberry32(newSeed());
                add(Array.from({ length: 20 }, () => (rng() < 0.7 ? 1 : 0)));
              }}
            >
              +20 flips of a 70% coin
            </Button>
            <Button onClick={() => setClimbing(true)} variant="primary" disabled={climbing || n === 0}>
              Climb to the max
            </Button>
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setClimbing(false);
                setFlips(START_FLIPS);
                setP(0.4);
              }}
            >
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Data" value={`${k} H / ${n - k} T`} />
            <Readout label="MLE p̂ = k/n" value={fmt(phat, 3)} color={C.orange} />
            <Readout label="L(p) at your p" value={sci(lik)} sub="tiny: a product of many probabilities" />
            <Readout label="log L(p)" value={fmt(curLL, 2)} color={C.blue} sub={`slope ${signed(score, 2)}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 flex flex-wrap gap-1">
        {flips.slice(-60).map((f, i) => (
          <span
            key={`${flips.length}-${i}`}
            className={`pi-pop flex size-6 items-center justify-center rounded-full text-[11px] font-bold ${f ? "bg-amber-400 text-amber-950" : "bg-zinc-200 text-zinc-600"}`}
          >
            {f ? "H" : "T"}
          </span>
        ))}
        {flips.length > 60 && <span className="self-center text-xs text-zinc-500">(last 60 of {flips.length})</span>}
      </div>
      <div className="mt-3 space-y-1">
        <Plot x={[0, 1]} y={[0, 1.12]} height={200} yTicks={[0, 0.5, 1]} xTicks={[]} yLabel="L(p) / L(p̂)" ariaLabel="Relative likelihood over p">
          {(s) => (
            <>
              <Area s={s} f={rel} from={0.001} to={0.999} color={C.orange} opacity={0.12} />
              <FnPath s={s} f={rel} from={0.001} to={0.999} color={C.orange} width={2.5} />
              <VLine s={s} x={phat} color={C.orange} dash="5 4" />
              <Seg s={s} x1={p} y1={0} x2={p} y2={rel(p)} color={C.ink} width={1.5} dash="3 3" />
              <DragPoint s={s} x={p} y={rel(p)} lock="y" step={0.01} label="Parameter p" color={C.ink} xRange={[0.005, 0.995]} onChange={(nx) => {
                  setClimbing(false);
                  setP(nx);
                }}
              />
            </>
          )}
        </Plot>
        <Plot x={[0, 1]} y={[lo, llHat + 1.5]} height={220} xLabel="p (probability of heads)" yLabel="log L(p)" ariaLabel="Log-likelihood over p with tangent line">
          {(s) => (
            <>
              <FnPath s={s} f={ll} from={0.001} to={0.999} color={C.blue} width={2.5} />
              <VLine s={s} x={phat} color={C.orange} dash="5 4" />
              <FnPath s={s} f={(q) => curLL + score * (q - p)} from={Math.max(0, p - 0.18)} to={Math.min(1, p + 0.18)} color={C.ink} width={2} />
              <circle cx={s.x(p)} cy={s.y(Math.max(lo, curLL))} r={6} fill={C.ink} stroke="#fff" strokeWidth={2} />
              <Label s={s} x={phat} y={llHat + 1.1} dx={6} color={C.orange} size={11.5} weight={600}>
                p̂ = k/n
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Likelihood (scaled)", color: C.orange },
          { label: "Log-likelihood", color: C.blue },
          { label: "Tangent: slope = score", color: C.ink },
          { label: "MLE", color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Normal MLE: fit μ and σ by hand, with the likelihood surface.
// ------------------------------------------------------------------

const MU_R: [number, number] = [2, 8];
const SG_R: [number, number] = [0.4, 4];
const SQ2PI = Math.sqrt(2 * Math.PI);

function makeNormalData(seed: number): number[] {
  const rng = mulberry32(seed);
  return Array.from({ length: 12 }, () => Math.min(9.6, Math.max(0.4, randn(rng, 5, 1.4))));
}

const normLL = (xs: readonly number[], mu: number, sg: number) => xs.reduce((a, x) => a + Math.log(normalPdf(x, mu, sg)), 0);
const BANDS = [0.5, 2, 4.5, 8, 12.5, 18, 24.5, 32, 40.5];

export function NormalMleExplorer() {
  const [xs, setXs] = useState<number[]>(() => makeNormalData(4));
  const [mu, setMu] = useState(3.4);
  const [sg, setSg] = useState(2.6);
  const [snapping, setSnapping] = useState(false);
  const [sticks, setSticks] = useState(true);

  const muHat = mean(xs);
  const sgHat = Math.max(0.05, std(xs));
  const llHat = normLL(xs, muHat, sgHat);
  const ll = normLL(xs, mu, sg);
  const gap = llHat - ll;

  useAnimationFrame(snapping, (dt) => {
    const a = 1 - Math.exp(-dt * 4);
    const nm = mu + (muHat - mu) * a;
    const ns = sg + (Math.min(SG_R[1], Math.max(SG_R[0], sgHat)) - sg) * a;
    setMu(nm);
    setSg(ns);
    if (Math.abs(nm - muHat) < 0.002 && Math.abs(ns - sgHat) < 0.002) setSnapping(false);
  });

  const grid = useMemo(() => {
    const top = normLL(xs, mean(xs), Math.max(0.05, std(xs)));
    const NM = 40;
    const NS = 30;
    const cells: { m: number; s: number; band: number }[] = [];
    for (let i = 0; i < NM; i++)
      for (let j = 0; j < NS; j++) {
        const m = MU_R[0] + ((i + 0.5) * (MU_R[1] - MU_R[0])) / NM;
        const s = SG_R[0] + ((j + 0.5) * (SG_R[1] - SG_R[0])) / NS;
        const d = top - normLL(xs, m, s);
        const band = BANDS.findIndex((b) => d < b);
        cells.push({ m, s, band: band === -1 ? BANDS.length : band });
      }
    return { cells, dm: (MU_R[1] - MU_R[0]) / NM, ds: (SG_R[1] - SG_R[0]) / NS };
  }, [xs]);

  const peak = 1 / (sg * SQ2PI);
  const verdict =
    gap < 0.02
      ? `That's the MLE: μ̂ = x̄ = ${fmt(muHat, 2)} and σ̂ = ${fmt(sgHat, 2)} (the divide-by-n standard deviation). No other bell makes these 12 points more probable.`
      : `log L = ${fmt(ll, 2)}, which is ${fmt(gap, 2)} below the best possible. In likelihood terms the data are ${gap > 30 ? "astronomically" : `${sci(Math.exp(gap))}×`} less probable under your bell than under the best one.`;

  return (
    <Figure
      title="Fit a normal by maximum likelihood"
      caption={
        <>
          Left: drag the bell&apos;s peak (left/right moves μ, up/down changes σ: a taller peak means a narrower bell) or drag any data point. Each gray
          stick is a point&apos;s density under your bell; the log-likelihood is the sum of their logs. Right: the same log-likelihood over every (μ, σ)
          pair. Each band is a drop of k²/2 from the peak (roughly k standard errors). Drag the dot there too: both panels stay in sync.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="μ" value={fmt(mu, 2)} color={C.blue} sub={`MLE x̄ = ${fmt(muHat, 2)}`} />
            <Readout label="σ" value={fmt(sg, 2)} color={C.blue} sub={`MLE = ${fmt(sgHat, 2)}`} />
            <Readout label="log L(μ, σ)" value={fmt(ll, 2)} />
            <Readout label="Gap to max" value={fmt(gap, 2)} sub="0 = MLE" />
          </Readouts>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Show per-point densities" checked={sticks} onChange={setSticks} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setSnapping(false);
                setXs(makeNormalData(newSeed()));
              }}
            >
              New data
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setSnapping(false);
                setXs([...xs.slice(0, -1), 9.5]);
              }}
            >
              Make one point an outlier
            </Button>
            <Button variant="primary" onClick={() => setSnapping(true)} disabled={snapping}>
              Snap to MLE
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{verdict}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[0, 10]} y={[-0.04, 1.02]} width={420} height={340} xLabel="x" yLabel="density" ariaLabel="Data points with an adjustable normal density">
          {(s) => (
            <>
              <Area s={s} f={(x) => normalPdf(x, mu, sg)} color={C.blue} opacity={0.1} />
              <FnPath s={s} f={(x) => normalPdf(x, mu, sg)} color={C.blue} width={2.5} />
              <FnPath s={s} f={(x) => normalPdf(x, muHat, sgHat)} color={C.orange} width={1.5} dash="5 5" />
              {sticks &&
                xs.map((x, i) => {
                  const d = normalPdf(x, mu, sg);
                  return <Seg key={`s${i}`} s={s} x1={x} y1={0} x2={x} y2={d} color={C.muted} width={2.5} />;
                })}
              {sticks &&
                xs.map((x, i) => <circle key={`c${i}`} cx={s.x(x)} cy={s.y(normalPdf(x, mu, sg))} r={2.8} fill={C.muted} />)}
              {xs.map((x, i) => (
                <DragPoint
                  key={`d${i}`}
                  s={s}
                  x={x}
                  y={0}
                  r={5.5}
                  lock="y"
                  label={`Data point ${i + 1}`}
                  color={C.ink}
                  xRange={[0.2, 9.8]}
                  onChange={(nx) => {
                    setSnapping(false);
                    setXs(xs.map((v, j) => (j === i ? nx : v)));
                  }}
                />
              ))}
              <DragPoint
                s={s}
                x={mu}
                y={peak}
                label="Bell peak (mu, sigma)"
                color={C.blue}
                xRange={MU_R}
                yRange={[1 / (SG_R[1] * SQ2PI), 1 / (SG_R[0] * SQ2PI)]}
                onChange={(nx, ny) => {
                  setSnapping(false);
                  setMu(nx);
                  setSg(1 / (ny * SQ2PI));
                }}
              />
            </>
          )}
        </Plot>
        <Plot x={MU_R} y={SG_R} width={420} height={340} grid={false} xLabel="μ" yLabel="σ" ariaLabel="Log-likelihood surface over mu and sigma">
          {(s) => (
            <>
              {grid.cells.map((c, i) => (
                <rect
                  key={i}
                  x={s.x(c.m - grid.dm / 2)}
                  y={s.y(c.s + grid.ds / 2)}
                  width={grid.dm * s.kx + 0.6}
                  height={grid.ds * s.ky + 0.6}
                  fill={seq(0.92 - c.band * 0.1)}
                />
              ))}
              <path
                d={`M${s.x(muHat) - 7},${s.y(sgHat)}h14M${s.x(muHat)},${s.y(sgHat) - 7}v14`}
                stroke={C.orange}
                strokeWidth={3}
              />
              <DragPoint
                s={s}
                x={mu}
                y={sg}
                label="Parameters (mu, sigma)"
                color={C.yellow}
                onChange={(nx, ny) => {
                  setSnapping(false);
                  setMu(nx);
                  setSg(ny);
                }}
              />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Your bell", color: C.blue },
          { label: "Your (μ, σ) on the map", color: C.yellow, shape: "dot" },
          { label: "MLE fit / ✚ MLE", color: C.orange, dash: true },
          { label: "Darker band = higher log-likelihood", color: seq(0.85), shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Curvature = Fisher information = precision.
// ------------------------------------------------------------------

function lrInterval(k: number, n: number) {
  const ph = k / n;
  const top = bernLL(k, n, ph);
  const f = (q: number) => bernLL(k, n, q) - top + 1.92;
  const solve = (a: number, b: number) => {
    let lo = a;
    let hi = b;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      if (f(lo) * f(m) <= 0) hi = m;
      else lo = m;
    }
    return (lo + hi) / 2;
  };
  return [solve(1e-9, ph), solve(ph, 1 - 1e-9)];
}

export function CurvatureFisher() {
  const [n, setN] = useState(20);
  const [quad, setQuad] = useState(true);
  const ph = 0.6;
  const k = ph * n;
  const info = n / (ph * (1 - ph));
  const se = 1 / Math.sqrt(info);
  const [lrLo, lrHi] = lrInterval(k, n);
  const rel = (q: number, nn: number) => bernLL(ph * nn, nn, q) - bernLL(ph * nn, nn, ph);

  return (
    <Figure
      title="Curvature is information"
      caption={
        <>
          Every curve is a coin-flip log-likelihood with the same MLE (60% heads), shifted so the peak sits at 0. More flips give a sharper peak. The
          sharpness (minus the second derivative at the peak) is the Fisher information I, and the standard error is 1/√I. The dashed parabola is the
          quadratic approximation behind the Wald interval; the shaded band is where the curve stays within 1.92 of its peak (the likelihood-ratio
          interval).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Number of flips n (60% heads)" value={n} min={5} max={500} step={5} onChange={setN} format={(v) => String(v)} />
            <div className="flex items-end">
              <Toggle label="Show quadratic approximation" checked={quad} onChange={setQuad} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Fisher info I(p̂)" value={fmt(info, 1)} sub="= n / (p̂(1 − p̂))" />
            <Readout label="SE = 1/√I" value={fmt(se, 4)} sub="= √(p̂(1 − p̂)/n)" />
            <Readout label="Wald 95% CI" value={`${fmt(Math.max(0, ph - 1.96 * se), 3)} – ${fmt(Math.min(1, ph + 1.96 * se), 3)}`} color={C.ink} />
            <Readout label="LR 95% interval" value={`${fmt(lrLo, 3)} – ${fmt(lrHi, 3)}`} color={C.blue} />
          </Readouts>
        </div>
      }
    >
      <Plot x={[0.2, 1]} y={[-6, 0.4]} height={340} xLabel="p" yLabel="log L(p) − log L(p̂)" ariaLabel="Relative log-likelihood curves for different sample sizes">
        {(s) => (
          <>
            <Area s={s} f={() => 0.4} from={lrLo} to={lrHi} base={-6} color={C.blue} opacity={0.1} />
            <HLine s={s} y={-1.92} color={C.blue} width={1.25} />
            <Label s={s} x={0.22} y={-1.92} dy={-6} color={C.blue} size={11}>
              −1.92 = −χ²₁(0.95)/2
            </Label>
            {[10, 40, 160].map((nn, i) => (
              <FnPath key={nn} s={s} f={(q) => rel(q, nn)} from={0.201} to={0.999} color={C.faint} width={1.25} dash={["2 4", "5 4", "9 4"][i]} />
            ))}
            {quad && <FnPath s={s} f={(q) => (-info * (q - ph) ** 2) / 2} color={C.ink} width={1.75} dash="6 5" />}
            <FnPath s={s} f={(q) => rel(q, n)} from={0.201} to={0.999} color={C.blue} width={3} />
            <VLine s={s} x={ph} color={C.orange} dash="4 4" />
            <Seg s={s} x1={ph - 1.96 * se} x2={ph + 1.96 * se} y1={-5.4} y2={-5.4} color={C.ink} width={3} />
            <Label s={s} x={ph + 1.96 * se} y={-5.4} dx={6} dy={4} color={C.ink} size={11}>
              p̂ ± 1.96·SE
            </Label>
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: `n = ${n}`, color: C.blue },
          { label: "n = 10, 40, 160 for reference", color: C.faint, dash: true },
          { label: "Quadratic approximation", color: C.ink, dash: true },
          { label: "LR interval", color: C.blue, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Asymptotic normality: the sampling distribution of an MLE.
// ------------------------------------------------------------------

const SIMS = 4000;

export function AsymptoticNormality() {
  const [n, setN] = useState(5);
  const [overlay, setOverlay] = useState(true);
  const est = useMemo(() => {
    const rng = mulberry32(1234 + n);
    return Array.from({ length: SIMS }, () => {
      let s = 0;
      for (let i = 0; i < n; i++) s += exponential(rng, 1);
      return n / s;
    });
  }, [n]);
  const shown = est.filter((v) => v <= 3);
  const bars = histBars(shown, 0, 3, 60, false, C.blue).map((b) => ({ ...b, y: b.y / (SIMS * 0.05) }));
  const asd = 1 / Math.sqrt(n);
  const ymax = Math.max(...bars.map((b) => b.y), normalPdf(1, 1, asd)) * 1.1;

  return (
    <Figure
      title="Asymptotic normality of the MLE"
      caption={
        <>
          Draw n waiting times from an exponential distribution with rate λ = 1 and estimate λ by maximum likelihood (λ̂ = 1/x̄). Repeat 4,000 times.
          With tiny n the estimates are skewed and biased upward (E[λ̂] = λ·n/(n − 1)). As n grows the histogram converges to the normal curve
          N(λ, 1/(n·I₁(λ))) with I₁(λ) = 1/λ², exactly as the theory promises.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Sample size n per experiment"
              value={n}
              onChange={setN}
              options={[3, 5, 10, 30, 100].map((v) => ({ value: v, label: String(v) }))}
            />
            <div className="flex items-end">
              <Toggle label="Overlay asymptotic normal" checked={overlay} onChange={setOverlay} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Mean of λ̂" value={fmt(mean(est), 3)} sub={n > 1 ? `theory n/(n−1) = ${fmt(n / (n - 1), 3)}` : ""} />
            <Readout label="SD of λ̂" value={fmt(std(est), 3)} color={C.blue} />
            <Readout label="Asymptotic SD 1/√(nI)" value={fmt(asd, 3)} color={C.orange} />
            <Readout label="Off chart (λ̂ > 3)" value={pct(1 - shown.length / SIMS, 1)} />
          </Readouts>
        </div>
      }
    >
      <Plot x={[0, 3]} y={[0, ymax]} height={300} xLabel="λ̂ (true λ = 1)" yLabel="density" ariaLabel="Histogram of maximum likelihood estimates with asymptotic normal curve">
        {(s) => (
          <>
            <Bars s={s} data={bars} opacity={0.75} gap={1} />
            {overlay && <FnPath s={s} f={(x) => normalPdf(x, 1, asd)} color={C.orange} width={2.5} />}
            <VLine s={s} x={1} color={C.ink} dash="" width={1.75} />
            <VLine s={s} x={mean(est)} color={C.blue} dash="4 4" width={1.5} />
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "4,000 MLEs", color: C.blue, shape: "box" },
          { label: "N(λ, λ²/n)", color: C.orange },
          { label: "True λ", color: C.ink },
          { label: "Mean of λ̂", color: C.blue, dash: true },
        ]}
      />
    </Figure>
  );
}
