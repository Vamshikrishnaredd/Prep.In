"use client";

import { useMemo, useState } from "react";
import { Area, FnPath, HLine, Label, Legend, Plot, Seg, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { betaCdf, binomialPmf, linspace, mean, normalInv, normalPdf, std, tInv, tPdf } from "@/lib/stats";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { tTwoSided } from "./_shared-a";

// ------------------------------------------------------------------
// 1. 100 repeated studies.
// ------------------------------------------------------------------

const MU = 50;
const SIGMA = 10;
const MAX_STUDIES = 20000;

type Study = { m: number; s: number };
type Method = "z" | "t" | "zs";

function runStudies(rng: () => number, n: number, k: number): Study[] {
  const out: Study[] = [];
  for (let j = 0; j < k; j++) {
    const xs: number[] = [];
    for (let i = 0; i < n; i++) xs.push(MU + SIGMA * randn(rng));
    out.push({ m: mean(xs), s: std(xs, 1) });
  }
  return out;
}

function critical(level: number, method: Method, n: number): number {
  const p = 1 - (1 - level) / 2;
  return method === "t" ? tInv(p, n - 1) : normalInv(p);
}

function halfWidth(st: Study, crit: number, method: Method, n: number): number {
  return (crit * (method === "z" ? SIGMA : st.s)) / Math.sqrt(n);
}

type Sim = { n: number; studies: Study[]; shown: number };

export function HundredStudies() {
  const [level, setLevel] = useState(0.95);
  const [method, setMethod] = useState<Method>("t");
  const [sim, setSim] = useState<Sim>(() => {
    const studies = runStudies(mulberry32(7), 10, 100);
    return { n: 10, studies, shown: studies.length };
  });
  const { n, studies, shown } = sim;
  const animating = shown < studies.length;

  useInterval(animating, 35, () => setSim({ ...sim, shown: Math.min(studies.length, shown + 3) }));

  function run(k: number, animate: boolean) {
    const fresh = runStudies(mulberry32(newSeed()), n, k);
    const all = studies.concat(fresh).slice(-MAX_STUDIES);
    setSim({ n, studies: all, shown: animate ? all.length - k : all.length });
  }

  const crit = critical(level, method, n);
  const done = studies.slice(0, shown);
  let covered = 0;
  for (const st of done) if (Math.abs(st.m - MU) <= halfWidth(st, crit, method, n)) covered++;
  const view = done.slice(-100);
  const viewMiss = view.filter((st) => Math.abs(st.m - MU) > halfWidth(st, crit, method, n)).length;
  const avgW = view.length ? mean(view.map((st) => 2 * halfWidth(st, crit, method, n))) : 0;
  const coverage = done.length ? covered / done.length : NaN;
  const se = SIGMA / Math.sqrt(n);
  const span = 4.6 * se;

  const story =
    method === "zs" && n <= 10
      ? `Plugging the sample SD into z* = ${fmt(crit, 2)} ignores the extra uncertainty in s. With n = ${n} the real coverage falls well short of ${pct(level, 1)}. Switch to t and watch the red intervals recover.`
      : done.length >= 1000
        ? `${done.length.toLocaleString("en-US")} studies: ${pct(coverage, 1)} of the intervals caught μ, close to the promised ${pct(level, 1)}. Any single interval either contains μ or doesn't; the ${pct(level, 1)} is a property of the procedure.`
        : `Each row is one study: a sample of n = ${n}, its mean (dot) and its ${pct(level, 0)} interval. The black line is the true μ = 50, which a real analyst never gets to see. Red rows missed it.`;

  return (
    <Figure
      title="100 studies, 100 intervals"
      caption={
        <>
          Run studies and count how often the interval captures μ. Then slide the confidence level: the same 100 samples instantly get wider or
          narrower intervals, and red rows turn blue (or back). The coverage counter tracks every study you have run.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Confidence level" value={level} min={0.5} max={0.999} step={0.001} onChange={setLevel} format={(v) => pct(v, 1)} />
            <Segmented
              label="Sample size n"
              value={n}
              size="sm"
              onChange={(v) => {
                const studies2 = runStudies(mulberry32(newSeed()), v, 100);
                setSim({ n: v, studies: studies2, shown: 0 });
              }}
              options={[3, 5, 10, 30, 100].map((v) => ({ value: v, label: String(v) }))}
            />
            <Segmented
              label="Interval"
              value={method}
              size="sm"
              onChange={setMethod}
              options={[
                { value: "z", label: "z, σ known" },
                { value: "t", label: "t, s from data" },
                { value: "zs", label: "z with s ✗" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Coverage (all runs)" value={Number.isFinite(coverage) ? pct(coverage, 1) : "—"} sub={`${covered.toLocaleString("en-US")} of ${done.length.toLocaleString("en-US")}`} color={C.blue} />
            <Readout label="Promised" value={pct(level, 1)} sub={`critical value ${fmt(crit, 3)}`} />
            <Readout label="Misses in view" value={`${viewMiss} / ${view.length}`} color={C.red} />
            <Readout label="Avg width" value={fmt(avgW, 2)} sub={`n = ${n}`} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => run(100, true)} variant="primary" disabled={animating}>
              Run 100 studies
            </Button>
            <Button onClick={() => run(1000, false)} disabled={animating}>
              +1,000 instantly
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setSim({ n, studies: runStudies(mulberry32(newSeed()), n, 100), shown: 0 })}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[MU - span, MU + span]} y={[0, 101]} height={520} phoneHeight={460} xLabel="value of the mean" yTicks={[]} ariaLabel="One hundred confidence intervals with the true mean marked">
          {(s) => (
            <>
              {view.map((st, i) => {
                const h = halfWidth(st, crit, method, n);
                const miss = Math.abs(st.m - MU) > h;
                const y = 100 - i;
                const col = miss ? C.red : C.blue;
                return (
                  <g key={i}>
                    <line x1={s.x(st.m - h)} x2={s.x(st.m + h)} y1={s.y(y)} y2={s.y(y)} stroke={col} strokeWidth={miss ? 2.6 : 1.8} strokeOpacity={miss ? 1 : 0.7} />
                    <circle cx={s.x(st.m)} cy={s.y(y)} r={2.2} fill={col} />
                  </g>
                );
              })}
              <VLine s={s} x={MU} color={C.ink} dash="" width={2} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "Interval covers μ", color: C.blue },
          { label: "Interval misses μ", color: C.red },
          { label: "True μ = 50", color: C.ink },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. What sets the width.
// ------------------------------------------------------------------

export function WidthLab() {
  const [level, setLevel] = useState(0.95);
  const [n, setN] = useState(25);
  const [sigma, setSigma] = useState(15);
  const [target, setTarget] = useState(3);
  const z = normalInv(1 - (1 - level) / 2);
  const se = sigma / Math.sqrt(n);
  const moe = z * se;
  const needed = Math.ceil(((z * sigma) / target) ** 2);
  const xbar = 103.2;

  return (
    <Figure
      title="Three dials control the width"
      caption={
        <>
          Margin of error = z* × σ / √n. The curve shows where the middle {pct(level, 1)} of a standard normal sits; its edge is z*. Higher confidence
          pushes z* out, more noise (σ) stretches every interval, and more data (n) shrinks them, but only by √n.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Confidence level" value={level} min={0.5} max={0.999} step={0.001} onChange={setLevel} format={(v) => pct(v, 1)} />
            <Slider label="Population SD σ" value={sigma} min={2} max={30} step={0.5} onChange={setSigma} format={(v) => fmt(v, 1)} />
            <Slider label="Sample size n" value={n} min={2} max={400} step={1} onChange={setN} format={(v) => String(v)} />
          </ControlGrid>
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl bg-white px-3 py-3 font-mono text-[14px] ring-1 ring-zinc-200">
            <span className="text-zinc-500">margin =</span>
            <span className="rounded-md bg-violet-50 px-2 py-0.5 font-semibold text-violet-800 ring-1 ring-violet-200">z* {fmt(z, 3)}</span>
            <span>×</span>
            <span className="rounded-md bg-orange-50 px-2 py-0.5 font-semibold text-orange-800 ring-1 ring-orange-200">σ {fmt(sigma, 1)}</span>
            <span>÷</span>
            <span className="rounded-md bg-sky-50 px-2 py-0.5 font-semibold text-sky-800 ring-1 ring-sky-200">√n {fmt(Math.sqrt(n), 2)}</span>
            <span>=</span>
            <span className="rounded-md bg-zinc-900 px-2 py-0.5 font-semibold text-white">±{fmt(moe, 2)}</span>
          </div>
          <ControlGrid cols={2}>
            <Slider label="Target margin E" value={target} min={0.5} max={10} step={0.1} onChange={setTarget} format={(v) => `±${fmt(v, 1)}`} />
            <Readout label="n needed for that margin" value={needed.toLocaleString("en-US")} sub="n = (z*·σ / E)², rounded up" color={C.violet} />
          </ControlGrid>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[-4, 4]} y={[0, 0.45]} width={420} height={260} xLabel="z (standard errors from the mean)" yTicks={[]} ariaLabel="Standard normal curve with the central confidence area shaded">
          {(s) => (
            <>
              <Area s={s} f={(x) => normalPdf(x)} from={-z} to={z} color={C.violet} opacity={0.25} />
              <Area s={s} f={(x) => normalPdf(x)} from={-4} to={-z} color={C.red} opacity={0.2} />
              <Area s={s} f={(x) => normalPdf(x)} from={z} to={4} color={C.red} opacity={0.2} />
              <FnPath s={s} f={(x) => normalPdf(x)} color={C.ink} width={2} />
              <Seg s={s} x1={-z} x2={-z} y1={0} y2={normalPdf(z) + 0.05} color={C.violet} width={2} />
              <Seg s={s} x1={z} x2={z} y1={0} y2={normalPdf(z) + 0.05} color={C.violet} width={2} />
              <Label s={s} x={z} y={normalPdf(z) + 0.05} dy={-4} anchor="middle" color={C.violet} size={11.5} weight={700}>
                {`z* = ${fmt(z, 2)}`}
              </Label>
              <Label s={s} x={0} y={0.12} anchor="middle" color={C.violet} size={13} weight={700}>
                {pct(level, 1)}
              </Label>
            </>
          )}
        </Plot>
        <Plot x={[60, 146]} y={[0, 1]} width={420} height={260} xLabel="your estimate, with its interval" yTicks={[]} ariaLabel="The resulting confidence interval drawn on the measurement scale">
          {(s) => (
            <>
              <Seg s={s} x1={xbar - moe} x2={xbar + moe} y1={0.5} y2={0.5} color={C.ink} width={6} />
              <Seg s={s} x1={xbar - moe} x2={xbar - moe} y1={0.4} y2={0.6} color={C.ink} width={2.5} />
              <Seg s={s} x1={xbar + moe} x2={xbar + moe} y1={0.4} y2={0.6} color={C.ink} width={2.5} />
              <circle cx={s.x(xbar)} cy={s.y(0.5)} r={7} fill={C.orange} stroke="#fff" strokeWidth={2} />
              <Label s={s} x={xbar} y={0.66} anchor="middle" size={12} weight={700} color={C.ink}>
                {`${fmt(xbar - moe, 1)} to ${fmt(xbar + moe, 1)}`}
              </Label>
              <Label s={s} x={xbar} y={0.32} anchor="middle" size={11} color={C.muted}>
                {`x̄ = ${xbar} · width ${fmt(2 * moe, 2)}`}
              </Label>
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. z vs t.
// ------------------------------------------------------------------

export function ZvsT() {
  const [df, setDf] = useState(4);
  const [level, setLevel] = useState(0.95);
  const z = normalInv(1 - (1 - level) / 2);
  const t = tInv(1 - (1 - level) / 2, df);
  const realCover = 1 - tTwoSided(z, df);
  const story =
    df <= 3
      ? `With df = ${df} the t curve has very heavy tails: t* = ${fmt(t, 2)} vs z* = ${fmt(z, 2)}. A "z interval" built with s would only cover ${pct(realCover, 1)} of the time.`
      : df >= 30
        ? `At df = ${df} the curves nearly coincide (t* = ${fmt(t, 3)} vs ${fmt(z, 3)}). That is why "use z when n > 30" became a rule of thumb; software just uses t always.`
        : `The red tails hold P(|T| > z*) = ${pct(1 - realCover, 1)}: how often a z interval built with s would miss, instead of the promised ${pct(1 - level, 0)}. Using t* = ${fmt(t, 3)} widens the interval by ${pct(t / z - 1, 0)} to pay for estimating σ.`;

  return (
    <Figure
      title="Why small samples need t"
      caption={
        <>
          When σ is estimated by s, the standardized mean <em>(x̄ − μ)/(s/√n)</em> follows a t distribution with n − 1 degrees of freedom, not a normal. Its tails are
          fatter because s itself is noisy and is sometimes much too small. Drag df down to see the cost.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Degrees of freedom (n − 1)" value={df} min={1} max={40} step={1} onChange={setDf} format={(v) => String(v)} />
            <Segmented
              label="Confidence level"
              value={level}
              onChange={setLevel}
              options={[
                { value: 0.9, label: "90%" },
                { value: 0.95, label: "95%" },
                { value: 0.99, label: "99%" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="z*" value={fmt(z, 3)} color={C.muted} />
            <Readout label="t*" value={fmt(t, 3)} color={C.blue} />
            <Readout label="t interval is" value={`${pct(t / z - 1, 0)} wider`} />
            <Readout label="Real coverage of z-with-s" value={pct(realCover, 1)} color={C.red} sub={`promised ${pct(level, 0)}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-6, 6]} y={[0, 0.43]} height={300} xLabel="standardized mean (x̄ − μ) / (s/√n)" yTicks={[]} ariaLabel="Standard normal and t densities with critical values">
          {(s) => (
            <>
              <Area s={s} f={(x) => tPdf(x, df)} from={z} to={6} color={C.red} opacity={0.35} />
              <Area s={s} f={(x) => tPdf(x, df)} from={-6} to={-z} color={C.red} opacity={0.35} />
              <FnPath s={s} f={(x) => normalPdf(x)} color={C.muted} dash="6 5" width={2} />
              <FnPath s={s} f={(x) => tPdf(x, df)} color={C.blue} width={2.5} />
              {[-1, 1].map((sg) => (
                <g key={sg}>
                  <Seg s={s} x1={sg * z} x2={sg * z} y1={0} y2={0.33} color={C.muted} dash="4 3" width={1.5} />
                  <Seg s={s} x1={sg * t} x2={sg * t} y1={0} y2={0.38} color={C.blue} width={2} />
                </g>
              ))}
              <Label s={s} x={z} y={0.33} dy={-4} anchor="end" size={11} color={C.muted}>
                {`z* ${fmt(z, 2)}`}
              </Label>
              <Label s={s} x={Math.min(t, 5.6)} y={0.38} dy={-4} anchor="start" size={11} weight={700} color={C.blue}>
                {`t* ${fmt(t, 2)}`}
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "Standard normal", color: C.muted, dash: true },
          { label: `t with ${df} df`, color: C.blue },
          { label: "t mass beyond ±z* (missed by a z interval)", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Intervals for a proportion: Wald vs Wilson vs Clopper–Pearson.
// ------------------------------------------------------------------

const Z95 = 1.959963984540054;

function wald(k: number, n: number): [number, number] {
  const p = k / n;
  const h = Z95 * Math.sqrt((p * (1 - p)) / n);
  return [p - h, p + h];
}

function wilson(k: number, n: number): [number, number] {
  const p = k / n;
  const z2 = Z95 * Z95;
  const c = (p + z2 / (2 * n)) / (1 + z2 / n);
  const h = (Z95 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [c - h, c + h];
}

function betaQuantile(q: number, a: number, b: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (betaCdf(mid, a, b) < q) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function clopper(k: number, n: number): [number, number] {
  const lo = k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1);
  const hi = k === n ? 1 : betaQuantile(0.975, k + 1, n - k);
  return [lo, hi];
}

type PMethod = "wald" | "wilson" | "cp";
const PM_COLOR: Record<PMethod, string> = { wilson: C.blue, wald: C.orange, cp: C.aqua };
const PM_LABEL: Record<PMethod, string> = { wilson: "Wilson", wald: "Wald (p̂ ± 1.96·SE)", cp: "Clopper–Pearson (exact)" };
const PGRID = linspace(0.005, 0.995, 199);

export function ProportionCI() {
  const [n, setN] = useState(30);
  const [p, setP] = useState(0.1);
  const [k, setK] = useState(2);
  const kk = Math.min(k, n);

  const curves = useMemo(() => {
    const ints: Record<PMethod, [number, number][]> = { wald: [], wilson: [], cp: [] };
    for (let j = 0; j <= n; j++) {
      ints.wald.push(wald(j, n));
      ints.wilson.push(wilson(j, n));
      ints.cp.push(clopper(j, n));
    }
    const cov = (pv: number) => {
      const out: Record<PMethod, number> = { wald: 0, wilson: 0, cp: 0 };
      for (let j = 0; j <= n; j++) {
        const w = binomialPmf(j, n, pv);
        for (const m of ["wald", "wilson", "cp"] as PMethod[]) {
          const [lo, hi] = ints[m][j];
          if (lo <= pv && pv <= hi) out[m] += w;
        }
      }
      return out;
    };
    const pts = PGRID.map((pv) => ({ pv, c: cov(pv) }));
    return { ints, pts, at: cov };
  }, [n]);

  const here = curves.at(p);
  const methods: PMethod[] = ["wilson", "wald", "cp"];
  const avgCov = (m: PMethod) => mean(curves.pts.map((q) => q.c[m]));

  return (
    <Figure
      title="Confidence intervals for a proportion: which one keeps its promise?"
      caption={
        <>
          Left: the exact probability that each 95% method covers the true p, computed by summing the binomial distribution over every possible
          count. The textbook Wald interval falls far below 95% near 0 or 1 and for small n, and its coverage zig-zags with p. Right: the three
          intervals for one observed count.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Sample size n" value={n} min={5} max={200} step={1} onChange={setN} format={(v) => String(v)} />
            <Slider label="True p (marker on the left)" value={p} min={0.01} max={0.99} step={0.005} onChange={setP} format={(v) => fmt(v, 3)} />
            <Slider label="Observed successes k (right)" value={kk} min={0} max={n} step={1} onChange={setK} format={(v) => `${v} of ${n}`} />
          </ControlGrid>
          <Readouts cols={3}>
            {methods.map((m) => (
              <Readout key={m} label={`${PM_LABEL[m].split(" (")[0]} coverage at p`} value={pct(here[m], 1)} color={PM_COLOR[m]} sub={`average over p: ${pct(avgCov(m), 1)}`} />
            ))}
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[0, 1]} y={[0.6, 1]} width={420} height={300} xLabel="true proportion p" yLabel="actual coverage" yTicks={[0.6, 0.7, 0.8, 0.9, 0.95, 1]} formatY={(v) => `${Math.round(v * 100)}%`} ariaLabel="Exact coverage of three 95% interval methods across p">
          {(s) => (
            <>
              <HLine s={s} y={0.95} color={C.ink} dash="5 4" width={1.5} />
              {methods.map((m) => (
                <path
                  key={m}
                  d={curves.pts.map((q, i) => `${i ? "L" : "M"}${s.x(q.pv).toFixed(1)},${s.y(Math.max(0.58, q.c[m])).toFixed(1)}`).join("")}
                  fill="none"
                  stroke={PM_COLOR[m]}
                  strokeWidth={m === "wald" ? 1.8 : 1.6}
                  strokeDasharray={m === "cp" ? "4 3" : undefined}
                />
              ))}
              <VLine s={s} x={p} color={C.ink} dash="2 3" />
              {methods.map((m) => (
                <circle key={m} cx={s.x(p)} cy={s.y(Math.max(0.6, here[m]))} r={4.5} fill={PM_COLOR[m]} stroke="#fff" strokeWidth={1.5} />
              ))}
            </>
          )}
        </Plot>
        <Plot x={[-0.15, 1.05]} y={[0, 4]} width={420} height={300} xLabel="p" yTicks={[]} ariaLabel="The three intervals for the observed count">
          {(s) => (
            <>
              <Area s={s} f={() => 4} from={-0.15} to={0} color={C.red} opacity={0.08} />
              <VLine s={s} x={0} color={C.faint} dash="" />
              <VLine s={s} x={1} color={C.faint} dash="" />
              <VLine s={s} x={kk / n} color={C.ink} dash="3 3" />
              <Label s={s} x={kk / n} y={3.75} dx={4} size={11} color={C.ink}>
                {`p̂ = ${fmt(kk / n, 3)}`}
              </Label>
              {methods.map((m, i) => {
                const [lo, hi] = curves.ints[m][kk];
                const y = 2.8 - i * 0.95;
                const width0 = hi - lo < 1e-9;
                return (
                  <g key={m}>
                    <Seg s={s} x1={lo} x2={hi} y1={y} y2={y} color={PM_COLOR[m]} width={6} />
                    <Seg s={s} x1={lo} x2={lo} y1={y - 0.15} y2={y + 0.15} color={PM_COLOR[m]} width={2} />
                    <Seg s={s} x1={hi} x2={hi} y1={y - 0.15} y2={y + 0.15} color={PM_COLOR[m]} width={2} />
                    <Label s={s} x={lo > 0.45 ? hi : Math.max(-0.14, lo)} y={y + 0.2} dy={-4} anchor={lo > 0.45 ? "end" : "start"} size={11} weight={600} color={PM_COLOR[m]}>
                      {`${PM_LABEL[m].split(" (")[0]}: [${fmt(lo, 3)}, ${fmt(hi, 3)}]${width0 ? "  zero width!" : lo < 0 ? "  below 0!" : ""}`}
                    </Label>
                  </g>
                );
              })}
            </>
          )}
        </Plot>
      </div>
      <Legend className="mt-2" items={methods.map((m) => ({ label: PM_LABEL[m], color: PM_COLOR[m], dash: m === "cp" }))} />
    </Figure>
  );
}
