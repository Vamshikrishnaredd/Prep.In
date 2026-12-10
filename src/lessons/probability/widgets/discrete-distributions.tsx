"use client";

import { useMemo, useState } from "react";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Bars, Dot, Label, Legend, Plot, Polyline, Rect, Seg, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { binomialPmf, geometricPmf, poissonPmf } from "@/lib/stats";
import { binomial, mulberry32, newSeed, poisson } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { comb, fmtInt } from "./_shared-a";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fmtP = (v: number) => (v === 0 ? "0" : v < 0.0001 ? v.toExponential(1) : v < 0.01 ? fmt(v, 4) : fmt(v, 3));

// ------------------------------------------------------------------
// 1. Explorer: Bernoulli, binomial, geometric, Poisson.
// ------------------------------------------------------------------

type Dist = "bernoulli" | "binomial" | "geometric" | "poisson";
type Params = { p: number; n: number; lambda: number };

function support(d: Dist, { p, n, lambda }: Params): number[] {
  if (d === "bernoulli") return [0, 1];
  if (d === "binomial") return Array.from({ length: n + 1 }, (_, k) => k);
  if (d === "geometric") {
    let K = 1;
    while (K < 60 && (1 - p) ** K > 0.003) K++;
    return Array.from({ length: K }, (_, i) => i + 1);
  }
  const K = Math.ceil(lambda + 4.5 * Math.sqrt(lambda) + 3);
  return Array.from({ length: K + 1 }, (_, k) => k);
}

function pmfOf(d: Dist, k: number, { p, n, lambda }: Params): number {
  if (d === "bernoulli") return k === 1 ? p : k === 0 ? 1 - p : 0;
  if (d === "binomial") return binomialPmf(k, n, p);
  if (d === "geometric") return geometricPmf(k, p);
  return poissonPmf(k, lambda);
}

function momentsOf(d: Dist, { p, n, lambda }: Params): { mean: number; v: number; meanF: string; varF: string } {
  if (d === "bernoulli") return { mean: p, v: p * (1 - p), meanF: "p", varF: "p(1 − p)" };
  if (d === "binomial") return { mean: n * p, v: n * p * (1 - p), meanF: "np", varF: "np(1 − p)" };
  if (d === "geometric") return { mean: 1 / p, v: (1 - p) / p ** 2, meanF: "1/p", varF: "(1 − p)/p²" };
  return { mean: lambda, v: lambda, meanF: "λ", varF: "λ" };
}

function draw(d: Dist, rng: () => number, { p, n, lambda }: Params): number {
  if (d === "bernoulli") return rng() < p ? 1 : 0;
  if (d === "binomial") return binomial(rng, n, p);
  if (d === "geometric") {
    let k = 1;
    while (rng() >= p) k++;
    return k;
  }
  return poisson(rng, lambda);
}

const STORY: Record<Dist, string> = {
  bernoulli: "One trial that succeeds with probability p: a single coin flip, one visitor converting or not. X is 1 or 0.",
  binomial: "Successes in n independent trials with the same p: heads in n flips, conversions among n visitors. A sum of n Bernoullis.",
  geometric: "Trials up to and including the first success: flips until the first head, cold calls until the first sale.",
  poisson: "Events in a fixed window when they happen independently at a constant average rate λ: emails per hour, typos per page.",
};

export function DistributionExplorer() {
  const [d, setD] = useState<Dist>("binomial");
  const [prm, setPrm] = useState<Params>({ p: 0.3, n: 12, lambda: 4 });
  const [hist, setHist] = useState<Record<number, number>>({});
  const [draws, setDraws] = useState(0);
  const [lastDraw, setLastDraw] = useState<number | null>(null);
  const [selK, setSelK] = useState<number | null>(null);

  const ks = support(d, prm);
  const pm = ks.map((k) => pmfOf(d, k, prm));
  const m = momentsOf(d, prm);
  const sd = Math.sqrt(m.v);
  const ymax = Math.max(...pm, ...ks.map((k) => (draws ? (hist[k] ?? 0) / draws : 0))) * 1.2;
  const k0 = selK !== null && ks.includes(selK) ? selK : null;
  const cdf = k0 === null ? 0 : ks.filter((k) => k <= k0).reduce((a, k) => a + pmfOf(d, k, prm), 0);
  const sampleMean = draws ? Object.entries(hist).reduce((a, [k, c]) => a + Number(k) * c, 0) / draws : NaN;

  function resetSim() {
    setHist({});
    setDraws(0);
    setLastDraw(null);
  }
  function change(next: Partial<Params>) {
    setPrm({ ...prm, ...next });
    resetSim();
  }
  function run(count: number) {
    const rng = mulberry32(newSeed());
    const h = { ...hist };
    let x = 0;
    for (let i = 0; i < count; i++) {
      x = draw(d, rng, prm);
      h[x] = (h[x] ?? 0) + 1;
    }
    setHist(h);
    setDraws(draws + count);
    setLastDraw(x);
  }

  const lo = ks[0] - 0.6;
  const hi = ks[ks.length - 1] + 0.6;

  return (
    <Figure
      title="Distribution explorer"
      caption={
        <>
          Pick a distribution and move its parameters: the bars are the exact PMF, the orange line is the mean and the band is ±1 standard
          deviation. <strong>Click a bar</strong> to get P(X = k) and P(X ≤ k). Then draw samples and watch the orange dots (simulated frequencies)
          land on the bars.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Distribution"
            value={d}
            onChange={(v) => {
              setD(v);
              setSelK(null);
              resetSim();
            }}
            options={[
              { value: "bernoulli", label: "Bernoulli" },
              { value: "binomial", label: "Binomial" },
              { value: "geometric", label: "Geometric" },
              { value: "poisson", label: "Poisson" },
            ]}
          />
          <ControlGrid cols={2}>
            {d === "binomial" && <Slider label="Trials n" value={prm.n} min={1} max={40} step={1} onChange={(v) => change({ n: v })} />}
            {d !== "poisson" && (
              <Slider
                label="Success probability p"
                value={d === "geometric" ? Math.max(0.08, prm.p) : prm.p}
                min={d === "geometric" ? 0.08 : 0.01}
                max={d === "geometric" ? 0.95 : 0.99}
                step={0.01}
                onChange={(v) => change({ p: v })}
                format={(v) => fmt(v, 2)}
              />
            )}
            {d === "poisson" && <Slider label="Rate λ" value={prm.lambda} min={0.2} max={20} step={0.1} onChange={(v) => change({ lambda: v })} format={(v) => fmt(v, 1)} />}
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label={`Mean = ${m.meanF}`} value={fmt(m.mean, 3)} color={C.orange} sub={draws ? `sample ${fmt(sampleMean, 3)}` : ""} />
            <Readout label={`Var = ${m.varF}`} value={fmt(m.v, 3)} sub={`SD ${fmt(sd, 3)}`} />
            <Readout label={k0 === null ? "P(X = k)" : `P(X = ${k0})`} value={k0 === null ? "click a bar" : fmtP(pmfOf(d, k0, prm))} color={C.blue} />
            <Readout label={k0 === null ? "P(X ≤ k)" : `P(X ≤ ${k0}) · P(X > ${k0})`} value={k0 === null ? "–" : `${fmtP(cdf)} · ${fmtP(1 - cdf)}`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => run(1)} variant="primary">
              Draw 1
            </Button>
            <Button onClick={() => run(100)}>Draw 100</Button>
            <Button onClick={() => run(10000)}>Draw 10,000</Button>
            <div className="flex-1" />
            <span className="font-mono text-[12.5px] text-zinc-600">
              {fmtInt(draws)} draws{lastDraw !== null ? ` · last X = ${lastDraw}` : ""}
            </span>
            <Button onClick={resetSim} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{STORY[d]}</Narration>
      <div className="mt-3">
        <Plot
          x={[lo, hi]}
          y={[0, ymax]}
          height={300}
          xTicks={ks.length <= 21 ? ks : undefined}
          xLabel={d === "geometric" ? "k = trial of the first success" : "k"}
          yLabel="P(X = k)"
          ariaLabel="Probability mass function with simulated frequencies"
        >
          {(s) => (
            <>
              <Rect s={s} x0={m.mean - sd} x1={m.mean + sd} y0={0} y1={ymax} fill={C.orange} opacity={0.07} />
              <Bars
                s={s}
                gap={ks.length > 30 ? 1 : 2}
                data={ks.map((k, i) => ({
                  x0: k - 0.42,
                  x1: k + 0.42,
                  y: pm[i],
                  color: k0 !== null && k <= k0 ? C.blue : "#8fbcef",
                  title: `P(X = ${k}) = ${fmtP(pm[i])}`,
                }))}
              />
              <VLine s={s} x={m.mean} color={C.orange} dash="" width={2.5} />
              {draws > 0 &&
                ks.map((k) => {
                  const f = (hist[k] ?? 0) / draws;
                  return f > 0 ? (
                    <g key={`h${k}`}>
                      <Seg s={s} x1={k} x2={k} y1={0} y2={f} color={C.orange} width={1.25} opacity={0.6} />
                      <Dot s={s} x={k} y={f} r={ks.length > 30 ? 2.8 : 4} color={C.orange} />
                    </g>
                  ) : null;
                })}
              {ks.map((k) => (
                <rect
                  key={`c${k}`}
                  x={s.x(k - 0.5)}
                  y={s.top}
                  width={s.x(k + 0.5) - s.x(k - 0.5)}
                  height={s.bottom - s.top}
                  fill="transparent"
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelK(k)}
                />
              ))}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "exact PMF", color: "#8fbcef", shape: "box" },
          { label: "P(X ≤ k) for the clicked k", color: C.blue, shape: "box" },
          { label: "simulated frequency", color: C.orange, shape: "dot" },
          { label: "mean ± SD", color: C.orange },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Binomial(n, λ/n) → Poisson(λ).
// ------------------------------------------------------------------

const NMAX = 1000;
const nFromU = (u: number, lam: number) => Math.max(Math.ceil(lam), Math.round(10 ** (u * 3)));

function tvDistance(n: number, lam: number): number {
  const p = lam / n;
  const K = Math.max(60, Math.ceil(lam * 4 + 20));
  let s = 0;
  for (let k = 0; k <= K; k++) s += Math.abs((k <= n ? binomialPmf(k, n, p) : 0) - poissonPmf(k, lam));
  return s / 2;
}

export function PoissonLimit() {
  const [lam, setLam] = useState(3);
  const [u, setU] = useState(Math.log10(5) / 3);
  const [playing, setPlaying] = useState(false);
  const n = nFromU(u, lam);
  const p = lam / n;
  const K = Math.ceil(lam + 4 * Math.sqrt(lam) + 4);
  const ks = Array.from({ length: K + 1 }, (_, k) => k);
  const tv = tvDistance(n, lam);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 90; i++) {
      const nn = nFromU(i / 90, lam);
      pts.push([Math.log10(nn), tvDistance(nn, lam)]);
    }
    return pts;
  }, [lam]);
  const tvMax = Math.max(...curve.map((c) => c[1]), 0.05) * 1.1;

  useAnimationFrame(playing, (dt) => {
    const nu = u + dt * 0.16;
    if (nu >= 1) {
      setU(1);
      setPlaying(false);
    } else setU(nu);
  });

  const ymax = Math.max(...ks.map((k) => Math.max(binomialPmf(k, n, p), poissonPmf(k, lam)))) * 1.18;

  return (
    <Figure
      title="Rare events: binomial(n, λ/n) becomes Poisson(λ)"
      caption={
        <>
          Keep the expected count λ = np fixed while slicing time into more and more trials, each less likely to succeed. Press{" "}
          <strong>Play</strong> to grow n from {Math.ceil(lam)} to 1,000: the blue binomial bars melt onto the orange Poisson markers, and the distance
          between them (right) falls roughly like 1/n.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="λ = np (expected count)"
              value={lam}
              min={0.5}
              max={10}
              step={0.5}
              onChange={(v) => {
                setLam(v);
                setPlaying(false);
              }}
              format={(v) => fmt(v, 1)}
            />
            <Slider
              label="Trials n (log scale)"
              value={u}
              min={0}
              max={1}
              step={0.002}
              onChange={(v) => {
                setU(v);
                setPlaying(false);
              }}
              format={() => fmtInt(n)}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="n" value={fmtInt(n)} />
            <Readout label="p = λ/n" value={fmtP(p)} />
            <Readout label="Total variation" value={fmt(tv, 4)} color={C.blue} sub="½ Σ |binomial − Poisson|" />
            <Readout label="Le Cam bound" value={fmt(Math.min(1, (lam * lam) / n), 4)} sub="TV ≤ λ²/n" />
          </Readouts>
          <div className="flex gap-2">
            <Button
              onClick={() => {
                if (u >= 0.999) setU(0);
                setPlaying(!playing);
              }}
              variant="primary"
            >
              {playing ? "Pause" : u >= 0.999 ? "Replay" : "Play: n → 1,000"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Plot x={[-0.6, K + 0.6]} y={[0, ymax]} width={480} height={290} xTicks={K <= 20 ? ks : undefined} xLabel="k" yLabel="P(X = k)" ariaLabel="Binomial bars against Poisson markers">
          {(s) => (
            <>
              <Bars s={s} data={ks.map((k) => ({ x0: k - 0.4, x1: k + 0.4, y: binomialPmf(k, n, p) }))} color={C.blue} opacity={0.75} />
              {ks.map((k) => (
                <Seg key={k} s={s} x1={k - 0.44} x2={k + 0.44} y1={poissonPmf(k, lam)} y2={poissonPmf(k, lam)} color={C.orange} width={3} />
              ))}
            </>
          )}
        </Plot>
        <Plot
          x={[0, 3]}
          y={[0, tvMax]}
          width={360}
          height={290}
          xTicks={[0, 1, 2, 3]}
          formatX={(v) => ["1", "10", "100", "1k"][v] ?? ""}
          xLabel="n (log scale)"
          yLabel="total variation distance"
          ariaLabel="Distance between binomial and Poisson as n grows"
        >
          {(s) => (
            <>
              <Polyline s={s} points={curve} color={C.blue} width={2} />
              <Dot s={s} x={Math.log10(n)} y={tv} r={6} color={C.blue} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: `Binomial(${fmtInt(n)}, ${fmtP(p)})`, color: C.blue, shape: "box" },
          { label: `Poisson(${fmt(lam, 1)})`, color: C.orange },
        ]}
      />
      <div className="mt-3">
        <Narration>
          {n <= lam * 2
            ? `With only ${n} trials, each must succeed with probability ${fmtP(p)}: the binomial is squeezed (it can't exceed ${n}) and less spread out than the Poisson, whose variance is λ = ${fmt(lam, 1)}.`
            : `Binomial variance np(1 − p) = ${fmt(n * p * (1 - p), 3)} vs Poisson variance λ = ${fmt(lam, 1)}: they differ only by the factor (1 − p) = ${fmt(1 - p, 4)}, which goes to 1. That's why "many trials, each rare" is Poisson.`}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Memorylessness: condition on having waited, rescale, compare.
// ------------------------------------------------------------------

const KMAX_MEM = 24;
const UNIF_N = 12;

export function Memoryless() {
  const [kind, setKind] = useState<"geo" | "unif">("geo");
  const [p, setP] = useState(0.2);
  const [s0, setS0] = useState(4);
  const [cond, setCond] = useState(false);
  const [t, setT] = useState(0);
  const target = cond ? 1 : 0;
  useAnimationFrame(Math.abs(t - target) > 0.001, (dt) => {
    setT(Math.max(0, Math.min(1, t + Math.sign(target - t) * dt * 1.3)));
  });
  const e = t * t * (3 - 2 * t);

  const sMax = kind === "geo" ? 10 : UNIF_N - 2;
  const s = Math.min(s0, sMax);
  const pmf = (k: number) => (kind === "geo" ? geometricPmf(k, p) : k >= 1 && k <= UNIF_N ? 1 / UNIF_N : 0);
  const surv = (k: number) => (kind === "geo" ? (1 - p) ** k : Math.max(0, (UNIF_N - k) / UNIF_N));
  const ks = Array.from({ length: KMAX_MEM }, (_, i) => i + 1);
  const tail = surv(s);
  const ymax = Math.max(...ks.map((k) => pmf(k))) * (kind === "geo" ? 1.3 : 2.4);
  const tt = 3;
  const lhs = surv(s + tt) / tail;
  const rhs = surv(tt);

  return (
    <Figure
      title="Memorylessness: the wait starts over"
      caption={
        <>
          Suppose you&apos;ve already failed s times. Press <strong>Condition on X &gt; s</strong>: the first s bars are ruled out, the rest are
          rescaled by 1/P(X &gt; s) and shifted back by s. For the geometric they land exactly on the original PMF (dashed): the remaining wait has the
          same distribution as a fresh start. Switch to a uniform wait (a bus due within 12 minutes) and it doesn&apos;t.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented
              label="Waiting time"
              value={kind}
              onChange={(v) => {
                setKind(v);
                setCond(false);
              }}
              options={[
                { value: "geo", label: "Geometric(p)" },
                { value: "unif", label: "Uniform 1–12" },
              ]}
            />
            {kind === "geo" ? (
              <Slider label="Success probability p" value={p} min={0.1} max={0.5} step={0.01} onChange={setP} format={(v) => fmt(v, 2)} />
            ) : (
              <div />
            )}
            <Slider label="Already failed s times" value={s} min={0} max={sMax} step={1} onChange={setS0} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label={`P(X > ${s} + ${tt} | X > ${s})`} value={fmt(lhs, 4)} color={C.orange} />
            <Readout label={`P(X > ${tt})`} value={fmt(rhs, 4)} color={C.blue} />
            <Readout
              label={`E[X − ${s} | X > ${s}]`}
              value={kind === "geo" ? fmt(1 / p, 2) : fmt((UNIF_N - s + 1) / 2, 2)}
              sub={`fresh start: ${kind === "geo" ? fmt(1 / p, 2) : fmt((UNIF_N + 1) / 2, 2)}`}
            />
          </Readouts>
          <Button onClick={() => setCond(!cond)} variant="primary">
            {cond ? "Undo conditioning" : `Condition on X > ${s}`}
          </Button>
        </div>
      }
    >
      <Plot x={[0.4, KMAX_MEM + 0.6]} y={[0, ymax]} height={290} xLabel="trial number k" yLabel="probability" ariaLabel="Waiting time distribution before and after conditioning">
        {(sc) => (
          <>
            <Bars
              s={sc}
              data={ks.map((k) => {
                const ruled = k <= s;
                const x = ruled ? k : lerp(k, k - s, e);
                const y = ruled ? pmf(k) * (1 - e) : lerp(pmf(k), pmf(k) / tail, e);
                return { x0: x - 0.4, x1: x + 0.4, y, color: ruled ? "#d4d4d8" : C.orange, opacity: ruled ? 0.8 : 0.8 };
              })}
            />
            {ks.map((k) => (
              <Seg key={k} s={sc} x1={k - 0.45} x2={k + 0.45} y1={pmf(k)} y2={pmf(k)} color={C.blue} width={2.5} dash="4 3" />
            ))}
            {s > 0 && e < 0.5 && <VLine s={sc} x={s + 0.5} color={C.ink} dash="5 4" width={1.5} />}
            {s > 0 && e < 0.5 && (
              <Label s={sc} x={s + 0.5} y={ymax} dx={6} dy={14} size={11.5} color={C.ink}>
                already waited {s}
              </Label>
            )}
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "original PMF", color: C.blue, dash: true },
          { label: e > 0.5 ? "remaining wait, rescaled" : "still possible", color: C.orange, shape: "box" },
          { label: "ruled out", color: "#d4d4d8", shape: "box" },
        ]}
      />
      <div className="mt-3">
        <Narration>
          {kind === "geo"
            ? `P(X > s + t | X > s) = (1 − p)^(s+t) / (1 − p)^s = (1 − p)^t = P(X > t). Having failed ${s} times changes nothing: you still expect ${fmt(
                1 / p,
                2,
              )} more trials. The coin has no memory, which is exactly the gambler's fallacy in reverse.`
            : `After waiting ${s} minutes for a bus due within ${UNIF_N}, only ${UNIF_N - s} possibilities remain, so the rest of the wait is uniform on 1–${UNIF_N - s}: shorter than a fresh start. Waiting gives information here, so the distribution is not memoryless.`}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Game: which distribution tells this story?
// ------------------------------------------------------------------

type DName = "Bernoulli" | "Binomial" | "Geometric" | "Poisson" | "Hypergeometric" | "Negative binomial";
const DNAMES: DName[] = ["Bernoulli", "Binomial", "Geometric", "Poisson", "Hypergeometric", "Negative binomial"];

type Story = {
  text: string;
  answer: DName;
  also?: DName;
  params: string;
  why: string;
  pmf: (k: number) => number;
  ks: [number, number];
};

const hyper = (N: number, K: number, n: number) => (k: number) => (comb(K, k) * comb(N - K, n - k)) / comb(N, n);
const negbin = (r: number, p: number) => (k: number) => (k < r ? 0 : comb(k - 1, r - 1) * p ** r * (1 - p) ** (k - r));

const STORIES: Story[] = [
  {
    text: "The number of heads in 20 fair coin flips.",
    answer: "Binomial",
    params: "Binomial(n = 20, p = 0.5)",
    why: "A fixed number of independent trials, counting successes.",
    pmf: (k) => binomialPmf(k, 20, 0.5),
    ks: [0, 20],
  },
  {
    text: "Customers arriving at a coffee shop in one hour, 12 per hour on average.",
    answer: "Poisson",
    params: "Poisson(λ = 12)",
    why: "Counts of independent arrivals in a time window at a steady rate, with no fixed number of trials.",
    pmf: (k) => poissonPmf(k, 12),
    ks: [0, 26],
  },
  {
    text: "Job applications sent until the first offer, if each succeeds independently with probability 10%.",
    answer: "Geometric",
    params: "Geometric(p = 0.1), mean 10",
    why: "Counting trials until the first success.",
    pmf: (k) => geometricPmf(k, 0.1),
    ks: [1, 30],
  },
  {
    text: "The number of aces in a 5-card poker hand.",
    answer: "Hypergeometric",
    params: "Hypergeometric(N = 52, K = 4 aces, n = 5)",
    why: "Successes in draws without replacement from a finite population: each ace drawn makes the next less likely.",
    pmf: hyper(52, 4, 5),
    ks: [0, 4],
  },
  {
    text: "Whether a single visitor clicks an ad that has a 3% click-through rate.",
    answer: "Bernoulli",
    params: "Bernoulli(p = 0.03)",
    why: "One trial, two outcomes.",
    pmf: (k) => (k === 1 ? 0.03 : k === 0 ? 0.97 : 0),
    ks: [0, 1],
  },
  {
    text: "Rolls of a die needed to see a six three times.",
    answer: "Negative binomial",
    params: "Negative binomial(r = 3, p = 1/6), mean 18",
    why: "Trials until the r-th success: a sum of r independent geometric waits.",
    pmf: negbin(3, 1 / 6),
    ks: [3, 50],
  },
  {
    text: "Defective chips in a batch of 500 when each is defective independently with probability 0.4%.",
    answer: "Binomial",
    also: "Poisson",
    params: "Binomial(500, 0.004) ≈ Poisson(2)",
    why: "Exactly binomial (fixed n, independent trials). With n large and p small, Poisson(np = 2) is an excellent approximation, so either answer shows understanding.",
    pmf: (k) => binomialPmf(k, 500, 0.004),
    ks: [0, 10],
  },
  {
    text: "Women on a 6-person committee chosen at random from 10 women and 15 men.",
    answer: "Hypergeometric",
    params: "Hypergeometric(N = 25, K = 10, n = 6)",
    why: "Choosing people without replacement from a small pool: the binomial would wrongly let the same person be picked twice.",
    pmf: hyper(25, 10, 6),
    ks: [0, 6],
  },
  {
    text: "Typos on one page of a long manuscript averaging 1.5 typos per page.",
    answer: "Poisson",
    params: "Poisson(λ = 1.5)",
    why: "Many letters, each with a tiny chance of a typo: a rare-events count with a known average rate.",
    pmf: (k) => poissonPmf(k, 1.5),
    ks: [0, 8],
  },
  {
    text: "Free throws a 70% shooter attempts until the first miss.",
    answer: "Geometric",
    params: "Geometric(p = 0.3), mean 10/3",
    why: "Trials until the first 'success', where success here means a miss, with probability 0.3.",
    pmf: (k) => geometricPmf(k, 0.3),
    ks: [1, 16],
  },
];

export function DistributionMatch() {
  const [q, setQ] = useState(0);
  const [picked, setPicked] = useState<DName | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const st = STORIES[q % STORIES.length];
  const ok = picked !== null && (picked === st.answer || picked === st.also);
  const ks = Array.from({ length: st.ks[1] - st.ks[0] + 1 }, (_, i) => st.ks[0] + i);
  const pm = ks.map((k) => st.pmf(k));

  function pick(dn: DName) {
    if (picked) return;
    setPicked(dn);
    const good = dn === st.answer || dn === st.also;
    setScore({ right: score.right + (good ? 1 : 0), total: score.total + 1 });
  }

  return (
    <Figure
      title="Game: name that distribution"
      caption={
        <>
          The fastest way to solve a probability question is to recognize the story. Ask: one trial or many? Fixed number of trials, or waiting for
          a success? With or without replacement? Counting events in a window?
        </>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-[13px] text-zinc-700">
            Score {score.right} / {score.total}
          </span>
          <div className="flex-1" />
          <Button
            variant="primary"
            disabled={!picked}
            onClick={() => {
              setQ(q + 1);
              setPicked(null);
            }}
          >
            Next story →
          </Button>
        </div>
      }
    >
      <div className="rounded-xl bg-zinc-50 p-4 ring-1 ring-zinc-200">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
          Story {(q % STORIES.length) + 1} of {STORIES.length}
        </div>
        <p className="mt-1 text-[15.5px] font-medium text-zinc-900">{st.text}</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {DNAMES.map((dn) => {
          const isAns = dn === st.answer || dn === st.also;
          const style = !picked
            ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40"
            : isAns
              ? "border-emerald-400 bg-emerald-50 text-emerald-900"
              : dn === picked
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-zinc-200 bg-white opacity-50";
          return (
            <button key={dn} type="button" onClick={() => pick(dn)} className={`rounded-xl border px-3 py-2.5 text-[14px] font-semibold transition-colors ${style}`}>
              {dn}
            </button>
          );
        })}
      </div>
      {picked && (
        <div key={q} className="pi-pop mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className={`rounded-xl px-4 py-3 text-[14px] leading-relaxed ${ok ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950"}`}>
            <strong>{ok ? "Correct. " : "Not quite. "}</strong>
            It&apos;s <strong>{st.params}</strong>. {st.why}
          </div>
          <Plot
            x={[st.ks[0] - 0.6, st.ks[1] + 0.6]}
            y={[0, Math.max(...pm) * 1.2]}
            width={380}
            height={170}
            xTicks={ks.length <= 12 ? ks : 6}
            yTicks={3}
            ariaLabel={`PMF of ${st.params}`}
          >
            {(s) => <Bars s={s} data={ks.map((k, i) => ({ x0: k - 0.4, x1: k + 0.4, y: pm[i] }))} color={C.blue} />}
          </Plot>
        </div>
      )}
      <div className="mt-3">
        <Narration>
          {picked
            ? `Mean of this story: ${fmt(
                ks.reduce((a, k, i) => a + k * pm[i], 0),
                2,
              )}. Tail beyond the plotted range: ${pct(Math.max(0, 1 - pm.reduce((a, b) => a + b, 0)), 2)}.`
            : "Pick the distribution that matches the story."}
        </Narration>
      </div>
    </Figure>
  );
}
