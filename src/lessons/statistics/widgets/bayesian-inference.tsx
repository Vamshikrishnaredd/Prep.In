"use client";

import { useMemo, useState } from "react";
import { Area, Bars, Dot, FnPath, Label, Legend, Plot, Polyline, Rect, Seg, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { betaCdf, betaPdf, binomialPmf, logChoose, logGamma, mean, normalInv, quantile } from "@/lib/stats";
import { mulberry32, newSeed } from "@/lib/rng";
import { fmt, pct, signed } from "@/lib/format";
import { betaInv, randBeta } from "./_shared-b";

const GRID = Array.from({ length: 199 }, (_, i) => (i + 1) / 200);
const peakOf = (f: (x: number) => number) => Math.max(...GRID.map(f));

// ------------------------------------------------------------------
// 1. Beta prior + coin flips -> posterior, animated.
// ------------------------------------------------------------------

export function BetaCoinUpdater() {
  const [a0, setA0] = useState(2);
  const [b0, setB0] = useState(2);
  const [trueP, setTrueP] = useState(0.7);
  const [showTrue, setShowTrue] = useState(false);
  const [flips, setFlips] = useState<number[]>([]);
  const [auto, setAuto] = useState(false);
  const h = flips.filter((f) => f === 1).length;
  const t = flips.length - h;
  const ta = a0 + h;
  const tb = b0 + t;
  const [disp, setDisp] = useState<[number, number]>([2, 2]);
  const moving = Math.abs(disp[0] - ta) > 1e-3 || Math.abs(disp[1] - tb) > 1e-3;

  useAnimationFrame(moving, (dt) => {
    const k = 1 - Math.exp(-dt * 9);
    const na = disp[0] + (ta - disp[0]) * k;
    const nb = disp[1] + (tb - disp[1]) * k;
    setDisp(Math.abs(na - ta) < 2e-3 && Math.abs(nb - tb) < 2e-3 ? [ta, tb] : [na, nb]);
  });

  function flip(v?: number) {
    const x = v ?? (Math.random() < trueP ? 1 : 0);
    setFlips([...flips, x]);
  }
  useInterval(auto, 350, () => {
    if (flips.length >= 500) setAuto(false);
    else flip();
  });

  const [da, db] = disp;
  const post = (x: number) => betaPdf(x, da, db);
  const prior = (x: number) => betaPdf(x, a0, b0);
  const n = flips.length;
  const likRaw = (x: number) => Math.exp((h ? h * Math.log(x) : 0) + (t ? t * Math.log(1 - x) : 0));
  const postPeak = peakOf(post);
  const likPeak = peakOf(likRaw);
  const lik = (x: number) => (n ? (likRaw(x) / likPeak) * postPeak : NaN);
  const ymax = Math.min(16, Math.max(2.2, postPeak, peakOf(prior))) * 1.1;
  const lo = betaInv(0.025, ta, tb);
  const hi = betaInv(0.975, ta, tb);
  const pm = ta / (ta + tb);
  const pGt = 1 - betaCdf(0.5, ta, tb);

  const story =
    n === 0
      ? `Your prior Beta(${fmt(a0, 1)}, ${fmt(b0, 1)}) is worth ${fmt(a0 + b0, 1)} imaginary flips, with mean ${fmt(a0 / (a0 + b0), 2)}. Flip the coin and watch the belief move.`
      : `After ${h} heads and ${t} tails the posterior is Beta(${fmt(ta, 1)}, ${fmt(tb, 1)}): just add heads to α and tails to β. There is a 95% probability that p lies in [${fmt(lo, 3)}, ${fmt(hi, 3)}], given this prior and data.`;

  return (
    <Figure
      title="Prior × likelihood = posterior, one flip at a time"
      caption={
        <>
          Set a prior with the sliders, then add flips. The posterior (blue) is a compromise between the prior (gray dashed) and the likelihood
          (orange dotted, scaled to fit). Early on the prior matters; after a few dozen flips the data dominate and the shaded 95% credible interval
          narrows around the truth. Try a strong wrong prior like Beta(30, 30) with a 70% coin.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Prior α (pseudo-heads)" value={a0} min={0.5} max={30} step={0.5} onChange={setA0} format={(v) => fmt(v, 1)} />
            <Slider label="Prior β (pseudo-tails)" value={b0} min={0.5} max={30} step={0.5} onChange={setB0} format={(v) => fmt(v, 1)} />
            <Slider label="The coin's true p" value={trueP} min={0.05} max={0.95} step={0.01} onChange={setTrueP} format={(v) => (showTrue ? fmt(v, 2) : "hidden")} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => flip(1)}>+ Heads</Button>
            <Button onClick={() => flip(0)}>+ Tails</Button>
            <Button onClick={() => flip()}>Flip the coin</Button>
            <Button variant="primary" onClick={() => setAuto(!auto)}>
              {auto ? "Pause" : "Auto-flip"}
            </Button>
            <Toggle label="Reveal true p" checked={showTrue} onChange={setShowTrue} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setAuto(false);
                setFlips([]);
              }}
            >
              Reset flips
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Data" value={`${h} H · ${t} T`} />
            <Readout label="Posterior" value={`Beta(${fmt(ta, 1)}, ${fmt(tb, 1)})`} color={C.blue} />
            <Readout label="Posterior mean" value={fmt(pm, 3)} sub={`MLE ${n ? fmt(h / n, 3) : "—"}`} />
            <Readout label="P(p > 0.5 | data)" value={pct(pGt, 1)} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 flex min-h-7 flex-wrap gap-1">
        {flips.slice(-48).map((f, i) => (
          <span key={`${flips.length}-${i}`} className={`pi-pop flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${f ? "bg-amber-400 text-amber-950" : "bg-zinc-200 text-zinc-600"}`}>
            {f ? "H" : "T"}
          </span>
        ))}
      </div>
      <div className="mt-2">
        <Plot x={[0, 1]} y={[0, ymax]} height={330} xLabel="p (probability of heads)" yLabel="density" ariaLabel="Prior, likelihood and posterior densities over p">
          {(s) => (
            <>
              <Area s={s} f={post} from={lo} to={hi} color={C.blue} opacity={0.18} />
              <FnPath s={s} f={prior} from={0.002} to={0.998} color={C.muted} dash="6 5" width={2} />
              {n > 0 && <FnPath s={s} f={lik} from={0.002} to={0.998} color={C.orange} dash="2 4" width={2.25} />}
              <FnPath s={s} f={post} from={0.002} to={0.998} color={C.blue} width={3} />
              <VLine s={s} x={pm} color={C.blue} width={1.25} />
              {showTrue && <VLine s={s} x={trueP} color={C.ink} dash="" width={2} />}
              {showTrue && (
                <Label s={s} x={trueP} y={ymax * 0.94} dx={5} color={C.ink} size={11}>
                  true p
                </Label>
              )}
              <Label s={s} x={(lo + hi) / 2} y={ymax * 0.05} anchor="middle" color={C.blue} size={11} weight={600}>
                95% credible
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Prior", color: C.muted, dash: true },
          { label: "Likelihood (rescaled)", color: C.orange, dash: true },
          { label: "Posterior", color: C.blue },
          { label: "95% credible interval", color: C.blue, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Weak vs strong prior: data win eventually.
// ------------------------------------------------------------------

const STREAM_MAX = 1000;
const P_TRUE = 0.3;
function stream(seed: number) {
  const rng = mulberry32(seed);
  return Array.from({ length: STREAM_MAX }, () => (rng() < P_TRUE ? 1 : 0));
}

export function PriorStrength() {
  const [strength, setStrength] = useState(50);
  const [seed, setSeed] = useState(21);
  const [n, setN] = useState(0);
  const [auto, setAuto] = useState(false);
  const flips = useMemo(() => stream(seed), [seed]);
  const cum = useMemo(() => {
    const out = [0];
    for (const f of flips) out.push(out[out.length - 1] + f);
    return out;
  }, [flips]);
  const sa = 0.8 * strength;
  const sb = 0.2 * strength;
  const h = cum[n];
  const weakMean = (1 + h) / (2 + n);
  const strongMean = (sa + h) / (strength + n);

  useInterval(auto, 60, () => {
    if (n >= STREAM_MAX) setAuto(false);
    else setN(Math.min(STREAM_MAX, n + Math.max(1, Math.round(n / 25))));
  });

  const xmax = Math.max(20, n);
  const step = Math.max(1, Math.floor(xmax / 200));
  const traj = (a: number, b: number) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i += step) pts.push([i, (a + cum[i]) / (a + b + i)]);
    pts.push([n, (a + cum[n]) / (a + b + n)]);
    return pts;
  };
  const weak = (x: number) => betaPdf(x, 1 + h, 1 + n - h);
  const strong = (x: number) => betaPdf(x, sa + h, sb + n - h);
  const ymax = Math.min(40, Math.max(peakOf(weak), peakOf(strong), 3)) * 1.1;

  return (
    <Figure
      title="Weak vs strong prior: the data win eventually"
      caption={
        <>
          The coin lands heads 30% of the time. The skeptic starts from a flat Beta(1, 1). The believer is sure the coin favors heads: a prior with
          mean 0.8 worth {strength} imaginary flips. Add data and watch both posterior means (right) slide toward 0.3. A strong prior is just a head
          start in pseudo-observations; it takes a comparable number of real flips to overrule it.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Believer's prior strength (α + β)" value={strength} min={2} max={300} step={2} onChange={setStrength} format={(v) => `${v} flips`} />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => setN(Math.min(STREAM_MAX, n + 1))}>+1</Button>
              <Button onClick={() => setN(Math.min(STREAM_MAX, n + 10))}>+10</Button>
              <Button onClick={() => setN(Math.min(STREAM_MAX, n + 100))}>+100</Button>
              <Button variant="primary" onClick={() => setAuto(!auto)} disabled={n >= STREAM_MAX}>
                {auto ? "Pause" : "Play"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setAuto(false);
                  setN(0);
                  setSeed(newSeed());
                }}
              >
                New coin
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Flips" value={`${n} (${h} H)`} />
            <Readout label="Skeptic's mean" value={fmt(weakMean, 3)} color={C.blue} />
            <Readout label="Believer's mean" value={fmt(strongMean, 3)} color={C.orange} />
            <Readout label="Disagreement" value={fmt(Math.abs(strongMean - weakMean), 3)} sub={`≈ ${fmt(strength, 0)}/(${fmt(strength, 0)} + n) of the prior gap`} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[0, 1]} y={[0, ymax]} width={420} height={300} xLabel="p" yTicks={[]} ariaLabel="Posterior densities of both analysts">
          {(s) => (
            <>
              <Area s={s} f={weak} from={0.002} to={0.998} color={C.blue} opacity={0.12} />
              <Area s={s} f={strong} from={0.002} to={0.998} color={C.orange} opacity={0.12} />
              <FnPath s={s} f={weak} from={0.002} to={0.998} color={C.blue} width={2.5} />
              <FnPath s={s} f={strong} from={0.002} to={0.998} color={C.orange} width={2.5} dash="7 4" />
              <VLine s={s} x={P_TRUE} color={C.ink} dash="" width={1.75} />
            </>
          )}
        </Plot>
        <Plot x={[0, xmax]} y={[0, 1]} width={420} height={300} xLabel="Number of flips" yLabel="Posterior mean" ariaLabel="Posterior means as data accumulate">
          {(s) => (
            <>
              <Seg s={s} x1={0} x2={xmax} y1={P_TRUE} y2={P_TRUE} color={C.ink} width={1.5} />
              <Polyline s={s} points={traj(1, 1)} color={C.blue} width={2.5} />
              <Polyline s={s} points={traj(sa, sb)} color={C.orange} width={2.5} dash="7 4" />
              <Dot s={s} x={n} y={weakMean} r={5} color={C.blue} />
              <Dot s={s} x={n} y={strongMean} r={5} color={C.orange} />
              <Label s={s} x={xmax} y={P_TRUE} dy={14} anchor="end" color={C.ink} size={11}>
                true p = 0.3
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Skeptic: Beta(1, 1) prior", color: C.blue },
          { label: `Believer: Beta(${fmt(sa, 1)}, ${fmt(sb, 1)}) prior`, color: C.orange, dash: true },
          { label: "True p", color: C.ink },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Credible vs confidence intervals, with exact coverage curves.
// ------------------------------------------------------------------

type Iv = [number, number];
const Z = normalInv(0.975);

function wald(k: number, n: number): Iv {
  const p = k / n;
  const h = Z * Math.sqrt((p * (1 - p)) / n);
  return [Math.max(0, p - h), Math.min(1, p + h)];
}
function wilson(k: number, n: number): Iv {
  const p = k / n;
  const den = 1 + (Z * Z) / n;
  const c = (p + (Z * Z) / (2 * n)) / den;
  const h = (Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n))) / den;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
function credible(k: number, n: number, a: number): Iv {
  return [betaInv(0.025, a + k, a + n - k), betaInv(0.975, a + k, a + n - k)];
}

const IV_COLORS = { wald: C.red, wilson: C.aqua, cred: C.blue } as const;

export function CredibleVsConfidence() {
  const [n, setN] = useState(20);
  const [k, setK] = useState(2);
  const [prior, setPrior] = useState<"flat" | "jeffreys">("jeffreys");
  const a = prior === "flat" ? 1 : 0.5;
  const kk = Math.min(k, n);
  const ivs = { wald: wald(kk, n), wilson: wilson(kk, n), cred: credible(kk, n, a) };
  const post = (x: number) => betaPdf(x, a + kk, a + n - kk);
  const ymax = Math.min(20, peakOf(post)) * 1.15;

  const coverage = useMemo(() => {
    const table = Array.from({ length: n + 1 }, (_, j) => ({ wald: wald(j, n), wilson: wilson(j, n), cred: credible(j, n, a) }));
    const ps = Array.from({ length: 99 }, (_, i) => (i + 1) / 100);
    const curve = (key: "wald" | "wilson" | "cred") =>
      ps.map((p) => {
        let c = 0;
        for (let j = 0; j <= n; j++) {
          const iv = table[j][key];
          if (iv[0] <= p && p <= iv[1]) c += binomialPmf(j, n, p);
        }
        return [p, c] as [number, number];
      });
    return { wald: curve("wald"), wilson: curve("wilson"), cred: curve("cred") };
  }, [n, a]);

  const avgCov = (key: "wald" | "wilson" | "cred") => mean(coverage[key].map((q) => q[1]));

  return (
    <Figure
      title="Credible interval vs confidence interval"
      caption={
        <>
          Top: with k successes in n trials, the posterior (Beta prior) and three 95% intervals. The credible interval is a probability statement
          about p given these data. The Wald and Wilson intervals are confidence intervals: statements about the procedure. Bottom: the exact coverage
          of each procedure for every true p: how often its interval would contain p across repeated experiments. Try k = 0: Wald collapses to [0, 0].
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Trials n" value={n} min={5} max={100} step={1} onChange={setN} format={(v) => String(v)} />
            <Slider label="Successes k" value={kk} min={0} max={n} step={1} onChange={setK} format={(v) => String(v)} />
            <Segmented
              label="Prior for the credible interval"
              value={prior}
              onChange={setPrior}
              options={[
                { value: "jeffreys", label: "Jeffreys B(½,½)" },
                { value: "flat", label: "Flat B(1,1)" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Wald p̂ ± 1.96·SE" value={`[${fmt(ivs.wald[0], 3)}, ${fmt(ivs.wald[1], 3)}]`} color={C.red} sub={`avg coverage ${pct(avgCov("wald"), 1)}`} />
            <Readout label="Wilson" value={`[${fmt(ivs.wilson[0], 3)}, ${fmt(ivs.wilson[1], 3)}]`} color={C.aqua} sub={`avg coverage ${pct(avgCov("wilson"), 1)}`} />
            <Readout label="95% credible" value={`[${fmt(ivs.cred[0], 3)}, ${fmt(ivs.cred[1], 3)}]`} color={C.blue} sub={`avg coverage ${pct(avgCov("cred"), 1)}`} />
          </Readouts>
        </div>
      }
    >
      <Plot x={[0, 1]} y={[-ymax * 0.42, ymax]} height={300} yTicks={[]} xLabel="p" ariaLabel="Posterior density with three interval estimates">
        {(s) => (
          <>
            <Area s={s} f={post} from={ivs.cred[0]} to={ivs.cred[1]} color={C.blue} opacity={0.15} />
            <FnPath s={s} f={post} from={0.001} to={0.999} color={C.blue} width={2.5} />
            <VLine s={s} x={kk / n} color={C.muted} />
            {(["wald", "wilson", "cred"] as const).map((key, i) => {
              const y = -ymax * (0.1 + i * 0.11);
              const iv = ivs[key];
              return (
                <g key={key}>
                  <Seg s={s} x1={iv[0]} x2={iv[1]} y1={y} y2={y} color={IV_COLORS[key]} width={5} />
                  {iv[1] - iv[0] < 0.004 && <Dot s={s} x={iv[0]} y={y} r={4} color={IV_COLORS[key]} />}
                  <Label s={s} x={Math.min(iv[1], 0.8)} y={y} dx={8} dy={4} color={IV_COLORS[key]} size={11}>
                    {key === "wald" ? "Wald" : key === "wilson" ? "Wilson" : "Credible"}
                  </Label>
                </g>
              );
            })}
          </>
        )}
      </Plot>
      <div className="mt-2">
        <Plot x={[0, 1]} y={[0.6, 1.005]} height={230} xLabel="True p" yLabel="Coverage" yTicks={[0.6, 0.7, 0.8, 0.9, 0.95, 1]} ariaLabel="Exact coverage of each interval method versus the true p">
          {(s) => (
            <>
              <Rect s={s} x0={0} x1={1} y0={0.6} y1={0.95} fill={C.red} opacity={0.03} />
              <Seg s={s} x1={0} x2={1} y1={0.95} y2={0.95} color={C.ink} width={1.5} />
              <Polyline s={s} points={coverage.wald} color={C.red} width={1.75} />
              <Polyline s={s} points={coverage.wilson} color={C.aqua} width={1.75} dash="6 4" />
              <Polyline s={s} points={coverage.cred} color={C.blue} width={1.75} dash="2 3" />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Wald", color: C.red },
          { label: "Wilson", color: C.aqua, dash: true },
          { label: `Credible (${prior === "flat" ? "flat" : "Jeffreys"} prior)`, color: C.blue, dash: true },
          { label: "Promised 95%", color: C.ink },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Posterior predictive: beta-binomial vs plug-in binomial.
// ------------------------------------------------------------------

function betaBinomPmf(j: number, m: number, a: number, b: number) {
  const lB = (x: number, y: number) => logGamma(x) + logGamma(y) - logGamma(x + y);
  return Math.exp(logChoose(m, j) + lB(j + a, m - j + b) - lB(a, b));
}

export function PosteriorPredictive() {
  const [n, setN] = useState(10);
  const [k, setK] = useState(7);
  const [m, setM] = useState(20);
  const kk = Math.min(k, n);
  const a = 1 + kk;
  const b = 1 + n - kk;
  const phat = kk / n;
  const js = Array.from({ length: m + 1 }, (_, j) => j);
  const pred = js.map((j) => betaBinomPmf(j, m, a, b));
  const plug = js.map((j) => binomialPmf(j, m, phat));
  const ymax = Math.min(1, Math.max(...pred, ...plug)) * 1.12;
  const sdPred = Math.sqrt(js.reduce((acc, j) => acc + j * j * pred[j], 0) - js.reduce((acc, j) => acc + j * pred[j], 0) ** 2);
  const sdPlug = Math.sqrt(m * phat * (1 - phat));
  const w = 0.38;

  return (
    <Figure
      title="Posterior predictive: what will the next flips look like?"
      caption={
        <>
          You saw k heads in n flips. How many heads in the next m? The plug-in answer pretends p = k/n exactly (orange). The Bayesian answer averages
          the binomial over every p the posterior still allows (blue, a beta-binomial). It is wider because it includes your uncertainty about p.
          Shrink n and the gap explodes; grow n and they converge.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Flips seen n" value={n} min={1} max={200} step={1} onChange={setN} format={(v) => String(v)} />
            <Slider label="Heads seen k" value={kk} min={0} max={n} step={1} onChange={setK} format={(v) => String(v)} />
            <Slider label="Future flips m" value={m} min={1} max={40} step={1} onChange={setM} format={(v) => String(v)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="P(next flip = H)" value={fmt(a / (a + b), 3)} color={C.blue} sub="(k + 1)/(n + 2)" />
            <Readout label="Plug-in p̂" value={fmt(phat, 3)} color={C.orange} />
            <Readout label="SD, predictive" value={fmt(sdPred, 2)} color={C.blue} />
            <Readout label="SD, plug-in" value={fmt(sdPlug, 2)} color={C.orange} />
          </Readouts>
        </div>
      }
    >
      <Plot x={[-0.6, m + 0.6]} y={[0, ymax]} height={280} xLabel={`Heads in the next ${m} flips`} yLabel="probability" ariaLabel="Posterior predictive versus plug-in binomial distributions">
        {(s) => (
          <>
            <Bars s={s} data={js.map((j) => ({ x0: j - w, x1: j, y: plug[j] }))} color={C.orange} gap={0.5} />
            <Bars s={s} data={js.map((j) => ({ x0: j, x1: j + w, y: pred[j] }))} color={C.blue} gap={0.5} />
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "Plug-in Binomial(m, k/n)", color: C.orange, shape: "box" },
          { label: "Posterior predictive (beta-binomial)", color: C.blue, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Bayesian A/B test: P(B > A) by sampling the posteriors.
// ------------------------------------------------------------------

const MC = 4000;
const SHOW = 700;

export function BayesianAB() {
  const [rateA, setRateA] = useState(0.1);
  const [rateB, setRateB] = useState(0.115);
  const [data, setData] = useState({ nA: 1200, cA: 120, nB: 1200, cB: 141 });
  const [auto, setAuto] = useState(false);

  function day() {
    const rng = mulberry32(newSeed());
    let cA = 0;
    let cB = 0;
    for (let i = 0; i < 500; i++) {
      if (rng() < rateA) cA++;
      if (rng() < rateB) cB++;
    }
    setData({ nA: data.nA + 500, cA: data.cA + cA, nB: data.nB + 500, cB: data.cB + cB });
  }
  useInterval(auto, 400, () => {
    if (data.nA >= 30000) setAuto(false);
    else day();
  });

  const aA = 1 + data.cA;
  const bA = 1 + data.nA - data.cA;
  const aB = 1 + data.cB;
  const bB = 1 + data.nB - data.cB;

  const draws = useMemo(() => {
    const rng = mulberry32(data.nA * 7919 + data.cA * 31 + data.cB);
    return Array.from({ length: MC }, () => [randBeta(rng, aA, bA), randBeta(rng, aB, bB)] as [number, number]);
  }, [data, aA, bA, aB, bB]);

  const pBgt = draws.filter(([x, y]) => y > x).length / MC;
  const lifts = draws.map(([x, y]) => (y - x) / x);
  const liftLo = quantile(lifts, 0.025);
  const liftHi = quantile(lifts, 0.975);
  const lossB = mean(draws.map(([x, y]) => Math.max(0, x - y)));

  const mA = aA / (aA + bA);
  const mB = aB / (aB + bB);
  const sdA = Math.sqrt((mA * (1 - mA)) / (aA + bA + 1));
  const sdB = Math.sqrt((mB * (1 - mB)) / (aB + bB + 1));
  const lo = Math.max(0, Math.min(mA - 4.5 * sdA, mB - 4.5 * sdB));
  const hi = Math.min(1, Math.max(mA + 4.5 * sdA, mB + 4.5 * sdB));
  const dens = (x: number, a: number, b: number) => betaPdf(x, a, b);
  const ymax = Math.max(dens(mA, aA, bA), dens(mB, aB, bB)) * 1.15;

  return (
    <Figure
      title="Bayesian A/B test: P(B beats A) by sampling"
      caption={
        <>
          Each arm&apos;s conversion rate gets a Beta(1 + conversions, 1 + non-conversions) posterior (left). To get P(B &gt; A), draw a rate from each
          posterior many times and count how often B&apos;s draw is larger: those are the dots above the diagonal (right). Add days of traffic and
          watch the cloud tighten and slide away from (or onto) the diagonal.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="True rate A (hidden from the analysis)" value={rateA} min={0.05} max={0.2} step={0.001} onChange={setRateA} format={(v) => pct(v, 1)} />
            <Slider label="True rate B" value={rateB} min={0.05} max={0.2} step={0.001} onChange={setRateB} format={(v) => pct(v, 1)} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button onClick={day}>+1 day (500 users/arm)</Button>
            <Button variant="primary" onClick={() => setAuto(!auto)}>
              {auto ? "Pause" : "Run days"}
            </Button>
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setAuto(false);
                setData({ nA: 1200, cA: 120, nB: 1200, cB: 141 });
              }}
            >
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="A: conversions / users" value={`${data.cA} / ${data.nA}`} color={C.blue} />
            <Readout label="B: conversions / users" value={`${data.cB} / ${data.nB}`} color={C.orange} />
            <Readout label="P(B > A)" value={pct(pBgt, 1)} sub={`${MC} posterior draws`} />
            <Readout label="Relative lift, 95% CrI" value={`${signed(liftLo * 100, 1)}% to ${signed(liftHi * 100, 1)}%`} sub={`expected loss if ship B: ${fmt(lossB * 100, 3)} pp`} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[lo, hi]} y={[0, ymax]} width={420} height={320} yTicks={[]} formatX={(v) => `${fmt(v * 100, 1, true)}%`} xLabel="Conversion rate" ariaLabel="Posterior densities of both conversion rates">
          {(s) => (
            <>
              <Area s={s} f={(x) => dens(x, aA, bA)} color={C.blue} opacity={0.15} />
              <Area s={s} f={(x) => dens(x, aB, bB)} color={C.orange} opacity={0.15} />
              <FnPath s={s} f={(x) => dens(x, aA, bA)} color={C.blue} width={2.5} />
              <FnPath s={s} f={(x) => dens(x, aB, bB)} color={C.orange} width={2.5} dash="7 4" />
              <Label s={s} x={mA} y={dens(mA, aA, bA)} dy={-8} anchor="middle" color={C.blue} size={12} weight={700}>
                A
              </Label>
              <Label s={s} x={mB} y={dens(mB, aB, bB)} dy={-8} anchor="middle" color={C.orange} size={12} weight={700}>
                B
              </Label>
            </>
          )}
        </Plot>
        <Plot x={[lo, hi]} y={[lo, hi]} width={420} height={320} formatX={(v) => `${fmt(v * 100, 1, true)}%`} formatY={(v) => `${fmt(v * 100, 1, true)}%`} xLabel="Draw of A's rate" yLabel="Draw of B's rate" ariaLabel="Joint posterior draws with the diagonal B equals A">
          {(s) => (
            <>
              <path d={`M${s.x(lo)},${s.y(lo)}L${s.x(hi)},${s.y(hi)}L${s.x(lo)},${s.y(hi)}Z`} fill={C.orange} opacity={0.06} />
              {draws.slice(0, SHOW).map(([x, y], i) => (
                <circle key={i} cx={s.x(x)} cy={s.y(y)} r={2} fill={y > x ? C.orange : C.blue} fillOpacity={0.55} />
              ))}
              <Seg s={s} x1={lo} y1={lo} x2={hi} y2={hi} color={C.ink} width={1.75} />
              <Label s={s} x={lo} y={hi} dx={8} dy={16} color={C.orange} size={12} weight={700}>
                B &gt; A: {pct(pBgt, 1)}
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "A posterior / draws where A wins", color: C.blue },
          { label: "B posterior / draws where B wins", color: C.orange, dash: true },
          { label: "B = A", color: C.ink },
        ]}
      />
    </Figure>
  );
}
