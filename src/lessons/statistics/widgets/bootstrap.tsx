"use client";

import { useMemo, useState } from "react";
import { Bars, Dot, FnPath, HLine, Label, Legend, Plot, Seg, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C, seq } from "@/components/viz/colors";
import { mean, median, quantile, std, tInv } from "@/lib/stats";
import { mulberry32, newSeed, randn, type Rng } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { histBars } from "./_shared-b";

// ------------------------------------------------------------------
// 1. The resampling machine: draw with replacement, ball by ball.
// ------------------------------------------------------------------

const SAMPLE = [3, 5, 6, 8, 9, 12, 14, 18, 25, 41];
const NS = SAMPLE.length;
type Stat = "mean" | "median";
const statOf = (xs: readonly number[], st: Stat) => (st === "mean" ? mean(xs) : median(xs));

function Ball({ v, tone, badge, pop }: { v: number; tone: "base" | "picked" | "dup" | "out"; badge?: number; pop?: boolean }) {
  const cls = {
    base: "bg-white text-zinc-800 ring-zinc-300",
    picked: "bg-sky-500 text-white ring-sky-600",
    dup: "bg-orange-500 text-white ring-orange-600",
    out: "bg-zinc-100 text-zinc-400 ring-zinc-200",
  }[tone];
  return (
    <span className={`relative inline-flex size-10 items-center justify-center rounded-full text-[13px] font-bold ring-2 transition-colors duration-300 ${cls} ${pop ? "pi-pop" : ""}`}>
      {v}
      {badge !== undefined && badge > 1 && (
        <span className="absolute -right-1.5 -top-1.5 rounded-full bg-zinc-900 px-1.5 text-[10px] font-bold leading-4 text-white">×{badge}</span>
      )}
    </span>
  );
}

export function ResamplingMachine() {
  const [stat, setStat] = useState<Stat>("mean");
  const [draws, setDraws] = useState<number[]>([]);
  const [dist, setDist] = useState<number[]>([]);
  const [auto, setAuto] = useState(false);
  const [bulk, setBulk] = useState(0);

  const counts = SAMPLE.map((_, i) => draws.filter((d) => d === i).length);
  const full = draws.length === NS;
  const resample = draws.map((i) => SAMPLE[i]);
  const unique = counts.filter((c) => c > 0).length;
  const last = draws[draws.length - 1];

  function drawOne() {
    if (full) return;
    const i = Math.floor(Math.random() * NS);
    const next = [...draws, i];
    setDraws(next);
    if (next.length === NS) {
      setDist([...dist, statOf(next.map((j) => SAMPLE[j]), stat)]);
      setAuto(false);
    }
  }

  useInterval(auto, 330, drawOne);
  useInterval(bulk > 0, 50, () => {
    const k = Math.min(100, bulk);
    const rng = mulberry32(newSeed());
    const add = Array.from({ length: k }, () => statOf(Array.from({ length: NS }, () => SAMPLE[Math.floor(rng() * NS)]), stat));
    setDist([...dist, ...add]);
    setBulk(bulk - k);
  });

  const bars = histBars(dist, 0, 36, 72, false, C.blue);
  const lastStat = full ? statOf(resample, stat) : NaN;
  const ymax = Math.max(4, ...bars.map((b) => b.y)) * 1.12;
  const ciLo = dist.length >= 100 ? quantile(dist, 0.025) : NaN;
  const ciHi = dist.length >= 100 ? quantile(dist, 0.975) : NaN;
  const orig = statOf(SAMPLE, stat);

  const story =
    draws.length === 0
      ? `This is your only sample: how long 10 users spent in the app (minutes). Its ${stat} is ${fmt(orig, 1)}. To ask "how much would that wobble in another sample?", draw 10 balls from it with replacement.`
      : !full
        ? `Draw ${draws.length}: picked ${SAMPLE[last]}. ${counts[last] > 1 ? `That ball was already drawn: duplicates are the whole point.` : "Each draw puts the ball back, so any ball can come up again."}`
        : `Resample complete: ${unique} distinct balls out of 10 (${NS - unique} never drawn), ${stat} = ${fmt(lastStat, 1)}. It joins the histogram. Repeat thousands of times and the histogram's spread is the bootstrap estimate of the standard error.`;

  return (
    <Figure
      title="The resampling machine"
      caption={
        <>
          Draw balls one at a time (or press Auto). Orange balls are repeats, gray originals were never drawn. Each finished resample contributes one
          value of the statistic to the histogram below; after 100+ resamples the 2.5th and 97.5th percentiles give a 95% percentile interval. Switch
          to the median and notice its bootstrap distribution is lumpy: the median of 10 numbers can only take a few values.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-2">
            <Segmented
              label="Statistic"
              value={stat}
              onChange={(v) => {
                setStat(v);
                setDist([]);
                setDraws([]);
                setAuto(false);
                setBulk(0);
              }}
              options={[
                { value: "mean", label: "Mean" },
                { value: "median", label: "Median" },
              ]}
            />
            <div className="flex-1" />
            <Button onClick={drawOne} disabled={full || auto}>
              Draw one ball
            </Button>
            <Button onClick={() => setAuto(true)} disabled={full || auto}>
              Auto
            </Button>
            <Button
              onClick={() => {
                setDraws([]);
                setAuto(false);
              }}
              disabled={!full}
              variant="primary"
            >
              Next resample
            </Button>
            <Button onClick={() => setBulk(2000)} disabled={bulk > 0}>
              Run 2,000 resamples
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setDraws([]);
                setDist([]);
                setAuto(false);
                setBulk(0);
              }}
            >
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label={`Original ${stat}`} value={fmt(orig, 2)} color={C.ink} />
            <Readout label="Resamples" value={dist.length} />
            <Readout label="Bootstrap SE" value={dist.length > 1 ? fmt(std(dist, 1), 2) : "—"} color={C.blue} sub={stat === "mean" ? `formula s/√n = ${fmt(std(SAMPLE, 1) / Math.sqrt(NS), 2)}` : "no simple formula"} />
            <Readout label="95% percentile CI" value={Number.isFinite(ciLo) ? `${fmt(ciLo, 1)} – ${fmt(ciHi, 1)}` : "need 100+"} color={C.orange} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 space-y-4">
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Original sample (the urn)</div>
          <div className="flex flex-wrap gap-2.5">
            {SAMPLE.map((v, i) => (
              <span key={i} className={`rounded-full transition-transform duration-200 ${i === last && !full ? "scale-110" : ""}`}>
                <Ball v={v} tone={full && counts[i] === 0 ? "out" : counts[i] > 1 ? "dup" : counts[i] === 1 ? "picked" : "base"} badge={counts[i]} />
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-baseline justify-between text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            <span>Bootstrap resample ({draws.length}/10)</span>
            {full && (
              <span className="font-mono normal-case tracking-normal text-zinc-700">
                {stat} = {fmt(lastStat, 1)}
              </span>
            )}
          </div>
          <div className="flex min-h-[2.75rem] flex-wrap gap-2.5 rounded-xl bg-zinc-50 p-1.5 ring-1 ring-zinc-200">
            {draws.map((idx, j) => (
              <Ball key={j} v={SAMPLE[idx]} pop tone={draws.slice(0, j).includes(idx) ? "dup" : "picked"} />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Plot x={[0, 36]} y={[0, ymax]} height={230} xLabel={`Bootstrap ${stat} (minutes)`} yLabel="Resamples" ariaLabel="Histogram of bootstrap statistics">
          {(s) => (
            <>
              {Number.isFinite(ciLo) && <rect x={s.x(ciLo)} y={s.top} width={s.x(ciHi) - s.x(ciLo)} height={s.bottom - s.top} fill={C.orange} opacity={0.1} />}
              <Bars s={s} data={bars} gap={1} />
              <VLine s={s} x={orig} color={C.ink} dash="" width={2} />
              {Number.isFinite(ciLo) && (
                <>
                  <VLine s={s} x={ciLo} color={C.orange} width={2} />
                  <VLine s={s} x={ciHi} color={C.orange} width={2} />
                </>
              )}
              {full && <Dot s={s} x={lastStat} y={ymax * 0.06} r={6} color={C.orange} />}
              <Label s={s} x={orig} y={ymax * 0.92} dx={6} color={C.ink} size={11}>
                original {stat}
              </Label>
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "Bootstrap distribution", color: C.blue, shape: "box" },
            { label: "Original statistic", color: C.ink },
            { label: "2.5% / 97.5% percentiles", color: C.orange },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Bootstrap percentile CI vs the t-interval, with coverage.
// ------------------------------------------------------------------

// Revenue-like skewed population: lognormal(mu = 3, sigma = 1). True mean = e^{3.5}.
const LN_MU = 3;
const LN_SIG = 1;
const TRUE_MEAN = Math.exp(LN_MU + (LN_SIG * LN_SIG) / 2);
const drawLN = (rng: Rng) => Math.exp(randn(rng, LN_MU, LN_SIG));
const B = 500;

type CiPair = { t: [number, number]; b: [number, number]; xs: number[] };

function cis(rng: Rng, n: number): CiPair {
  const xs = Array.from({ length: n }, () => drawLN(rng));
  const m = mean(xs);
  const half = tInv(0.975, n - 1) * (std(xs, 1) / Math.sqrt(n));
  const boots = new Array<number>(B);
  for (let b = 0; b < B; b++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += xs[Math.floor(rng() * n)];
    boots[b] = s / n;
  }
  boots.sort((a, c) => a - c);
  return { t: [m - half, m + half], b: [boots[Math.floor(0.025 * B)], boots[Math.ceil(0.975 * B) - 1]], xs };
}

const covers = (ci: [number, number]) => ci[0] <= TRUE_MEAN && TRUE_MEAN <= ci[1];

export function BootstrapVsFormula() {
  const [n, setN] = useState(10);
  const [hist, setHist] = useState<CiPair[]>(() => [cis(mulberry32(5), 10)]);
  const [pending, setPending] = useState(0);

  useInterval(pending > 0, 40, () => {
    const k = Math.min(10, pending);
    const rng = mulberry32(newSeed());
    setHist([...hist, ...Array.from({ length: k }, () => cis(rng, n))]);
    setPending(pending - k);
  });

  const cur = hist[hist.length - 1];
  const studies = hist.length;
  const tCov = hist.filter((h) => covers(h.t)).length / studies;
  const bCov = hist.filter((h) => covers(h.b)).length / studies;
  const recent = hist.slice(-40);
  const xmax = 120;

  return (
    <Figure
      title="Bootstrap vs formula: which interval keeps its promise?"
      caption={
        <>
          Data: revenue per user from a right-skewed (lognormal) population whose true mean is {fmt(TRUE_MEAN, 1)}. Each study draws n users and builds
          a 95% t-interval and a 95% bootstrap percentile interval ({B} resamples) for the mean. Lines that miss the true mean turn red. Run many studies
          and compare the actual coverage with the promised 95%: with small n and skewed data, both fall short, and both improve as n grows.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Sample size n"
              value={n}
              onChange={(v) => {
                setN(v);
                setPending(0);
                setHist([cis(mulberry32(5 + v), v)]);
              }}
              options={[10, 30, 100].map((v) => ({ value: v, label: String(v) }))}
            />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => setHist([...hist, cis(mulberry32(newSeed()), n)])} disabled={pending > 0}>
                New study
              </Button>
              <Button onClick={() => setPending(300)} variant="primary" disabled={pending > 0}>
                Run 300 studies
              </Button>
              <Button variant="ghost" onClick={() => {
                  setPending(0);
                  setHist([cis(mulberry32(5 + n), n)]);
                }}>
                Reset
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Studies" value={studies} />
            <Readout label="t-interval coverage" value={pct(tCov, 1)} color={C.blue} sub="promised 95%" />
            <Readout label="Bootstrap coverage" value={pct(bCov, 1)} color={C.orange} sub="promised 95%" />
          </Readouts>
        </div>
      }
    >
      <Plot x={[0, xmax]} y={[-1.2, 3.2]} height={150} yTicks={[]} xLabel="Revenue per user" ariaLabel="The latest sample with its two intervals">
        {(s) => (
          <>
            <VLine s={s} x={TRUE_MEAN} color={C.ink} dash="" width={2} />
            {cur.xs.map((x, i) => (
              <Dot key={i} s={s} x={Math.min(x, xmax - 1)} y={-0.4 + ((i * 37) % 10) / 14} r={3.5} color={C.faint} stroke="none" />
            ))}
            <Seg s={s} x1={cur.t[0]} x2={cur.t[1]} y1={1.6} y2={1.6} color={C.blue} width={5} />
            <Seg s={s} x1={cur.b[0]} x2={cur.b[1]} y1={2.5} y2={2.5} color={C.orange} width={5} />
            <Label s={s} x={Math.min(cur.t[1], xmax - 30)} y={1.6} dx={8} dy={4} color={C.blue} size={11}>
              t-interval
            </Label>
            <Label s={s} x={Math.min(cur.b[1], xmax - 30)} y={2.5} dx={8} dy={4} color={C.orange} size={11}>
              bootstrap
            </Label>
          </>
        )}
      </Plot>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {(["t", "b"] as const).map((which) => (
          <div key={which}>
            <div className="mb-1 text-[12px] font-semibold" style={{ color: which === "t" ? C.blue : C.orange }}>
              {which === "t" ? "t-interval: x̄ ± t·s/√n" : "Bootstrap percentile interval"} · last {recent.length}
            </div>
            <Plot x={[0, xmax]} y={[0, 41]} width={420} height={230} yTicks={[]} margin={{ left: 12 }} ariaLabel="Recent intervals stacked">
              {(s) => (
                <>
                  <VLine s={s} x={TRUE_MEAN} color={C.ink} dash="" width={1.5} />
                  {recent.map((h, i) => {
                    const ci = h[which];
                    const ok = covers(ci);
                    return <Seg key={i} s={s} x1={ci[0]} x2={Math.min(ci[1], xmax)} y1={i + 1} y2={i + 1} color={ok ? (which === "t" ? C.blue : C.orange) : C.red} width={ok ? 2 : 3} opacity={ok ? 0.75 : 1} />;
                  })}
                </>
              )}
            </Plot>
          </div>
        ))}
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "True mean", color: C.ink },
          { label: "Missed the true mean", color: C.red },
          { label: "Sampled users (latest study)", color: C.faint, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. The 63.2% fact.
// ------------------------------------------------------------------

export function UniqueFraction() {
  const [n, setN] = useState(20);
  const [counts, setCounts] = useState<number[]>(() => {
    const rng = mulberry32(3);
    const c = new Array<number>(20).fill(0);
    for (let i = 0; i < 20; i++) c[Math.floor(rng() * 20)]++;
    return c;
  });
  const [runs, setRuns] = useState<number[]>([]);

  function resampleOnce(nn: number, rng: Rng) {
    const c = new Array<number>(nn).fill(0);
    for (let i = 0; i < nn; i++) c[Math.floor(rng() * nn)]++;
    return c;
  }

  const shownCounts = counts.length === n ? counts : new Array<number>(n).fill(0);
  const uniq = shownCounts.filter((c) => c > 0).length / n;
  const theory = 1 - (1 - 1 / n) ** n;
  const avg = runs.length ? mean(runs) : NaN;

  return (
    <Figure
      title="Why about 63.2% of the points show up"
      caption={
        <>
          Each cell is one original data point; a resample draws n times with replacement. Darker = drawn more times, gray = never drawn
          (&quot;out-of-bag&quot;). Any given point is missed with probability (1 − 1/n)<sup>n</sup> → 1/e ≈ 36.8%, so a resample contains about
          63.2% of the distinct points. Random forests use the left-out 36.8% as free validation data.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Sample size n"
              value={n}
              min={2}
              max={200}
              step={1}
              onChange={(v) => {
                setN(v);
                setRuns([]);
                setCounts(new Array<number>(v).fill(0));
              }}
              format={(v) => String(v)}
            />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => setCounts(resampleOnce(n, mulberry32(newSeed())))}>One resample</Button>
              <Button
                variant="primary"
                onClick={() => {
                  const rng = mulberry32(newSeed());
                  const add = Array.from({ length: 1000 }, () => resampleOnce(n, rng).filter((c) => c > 0).length / n);
                  setRuns([...runs, ...add]);
                  setCounts(resampleOnce(n, rng));
                }}
              >
                Run 1,000 resamples
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Unique this resample" value={counts.length === n && counts.some((c) => c > 0) ? pct(uniq, 1) : "—"} color={C.blue} />
            <Readout label={`Average over ${runs.length}`} value={runs.length ? pct(avg, 2) : "—"} />
            <Readout label="Theory 1 − (1 − 1/n)ⁿ" value={pct(theory, 2)} color={C.orange} />
            <Readout label="Limit 1 − 1/e" value={pct(1 - Math.exp(-1), 2)} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-wrap content-start gap-1">
          {shownCounts.map((c, i) => (
            <span
              key={`${i}-${c}`}
              className="pi-pop flex size-6 items-center justify-center rounded-[5px] font-mono text-[10px] font-bold"
              style={{ background: c === 0 ? "#ececf0" : seq(0.35 + Math.min(3, c) * 0.2), color: c === 0 ? C.faint : c >= 2 ? "#fff" : C.ink }}
              title={`point ${i + 1}: drawn ${c}×`}
            >
              {c === 0 ? "" : c}
            </span>
          ))}
        </div>
        <Plot x={[1, 200]} y={[0.45, 1.02]} width={420} height={260} xLabel="n" yLabel="Expected unique fraction" ariaLabel="Expected fraction of distinct points in a bootstrap resample versus n">
          {(s) => (
            <>
              <HLine s={s} y={1 - Math.exp(-1)} color={C.ink} width={1.25} />
              <Label s={s} x={200} y={1 - Math.exp(-1)} dx={-4} dy={-6} anchor="end" color={C.ink} size={11}>
                1 − 1/e ≈ 0.632
              </Label>
              <FnPath s={s} f={(x) => 1 - (1 - 1 / x) ** x} from={1} to={200} color={C.orange} width={2.5} />
              <Dot s={s} x={n} y={theory} r={6} color={C.orange} />
              {runs.length > 0 && <Dot s={s} x={n} y={avg} r={4} color={C.blue} />}
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. When it fails: the bootstrap distribution of the maximum.
// ------------------------------------------------------------------

const THETA = 10;
const BOOT_N = 3000;

export function WhenBootstrapFails() {
  const [n, setN] = useState(20);
  const [stat, setStat] = useState<"max" | "mean">("max");
  const [seed, setSeed] = useState(11);
  const [showTruth, setShowTruth] = useState(true);

  const sample = useMemo(() => {
    const rng = mulberry32(seed * 1000 + n);
    return Array.from({ length: n }, () => rng() * THETA);
  }, [seed, n]);

  const boot = useMemo(() => {
    const rng = mulberry32(seed + 99);
    return Array.from({ length: BOOT_N }, () => {
      let mx = -Infinity;
      let s = 0;
      for (let i = 0; i < n; i++) {
        const v = sample[Math.floor(rng() * n)];
        if (v > mx) mx = v;
        s += v;
      }
      return stat === "max" ? mx : s / n;
    });
  }, [sample, n, stat, seed]);

  const sMax = Math.max(...sample);
  const sMean = mean(sample);
  const atMax = boot.filter((v) => v === sMax).length / BOOT_N;
  const theoryAtMax = 1 - (1 - 1 / n) ** n;
  const w = 0.1;
  const bars = histBars(boot, 0, THETA + 0.5, Math.round((THETA + 0.5) / w), false, C.blue).map((b) => ({ ...b, y: b.y / BOOT_N / w }));
  const trueDensity = (x: number) =>
    stat === "max" ? (x < 0 || x > THETA ? 0 : (n * x ** (n - 1)) / THETA ** n) : Math.exp(-0.5 * ((x - THETA / 2) / (THETA / Math.sqrt(12 * n))) ** 2) / ((THETA / Math.sqrt(12 * n)) * Math.sqrt(2 * Math.PI));
  const ymax = Math.min(12, Math.max(...bars.map((b) => b.y), trueDensity(stat === "max" ? THETA : THETA / 2)) * 1.1);

  return (
    <Figure
      title="When the bootstrap fails: the maximum"
      caption={
        <>
          The population is uniform on [0, 10], so the true maximum is 10 and the sample maximum is always a bit below it. Blue: the bootstrap
          distribution from one sample. Orange: the true sampling distribution of the statistic. For the mean they match in shape and spread. For the
          max, the bootstrap piles about 63% of its mass on a single value (the sample max) and can never exceed it: it cannot see beyond the data.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented
              label="Statistic"
              value={stat}
              onChange={setStat}
              options={[
                { value: "mean", label: "Mean" },
                { value: "max", label: "Maximum" },
              ]}
            />
            <Segmented label="n" value={n} onChange={setN} options={[5, 20, 100].map((v) => ({ value: v, label: String(v) }))} />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => setSeed(newSeed())}>New sample</Button>
              <Toggle label="True distribution" checked={showTruth} onChange={setShowTruth} />
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            {stat === "max" ? (
              <>
                <Readout label="Sample max" value={fmt(sMax, 2)} sub="true max is 10" />
                <Readout label="Boot. resamples = sample max" value={pct(atMax, 1)} color={C.blue} />
                <Readout label="Theory 1 − (1 − 1/n)ⁿ" value={pct(theoryAtMax, 1)} sub="true P(a single value) = 0" />
              </>
            ) : (
              <>
                <Readout label="Sample mean" value={fmt(sMean, 2)} sub="true mean is 5" />
                <Readout label="Bootstrap SE" value={fmt(std(boot), 3)} color={C.blue} />
                <Readout label="True SE 10/√(12n)" value={fmt(THETA / Math.sqrt(12 * n), 3)} color={C.orange} />
              </>
            )}
          </Readouts>
        </div>
      }
    >
      <Plot x={[0, THETA + 0.5]} y={[0, ymax]} height={300} xLabel={stat === "max" ? "Maximum" : "Mean"} yLabel="density" ariaLabel="Bootstrap distribution versus true sampling distribution">
        {(s) => (
          <>
            <Bars s={s} data={bars} gap={0.5} opacity={0.8} />
            {showTruth && <FnPath s={s} f={trueDensity} from={0} to={THETA} color={C.orange} width={2.5} />}
            {sample.map((x, i) => (
              <Dot key={i} s={s} x={x} y={ymax * 0.03} r={3} color={C.ink} stroke="none" opacity={0.6} />
            ))}
            <VLine s={s} x={stat === "max" ? THETA : THETA / 2} color={C.ink} dash="" width={1.75} />
            <Label s={s} x={stat === "max" ? THETA : THETA / 2} y={ymax * 0.93} dx={-6} anchor="end" color={C.ink} size={11}>
              true value
            </Label>
            {stat === "max" && (
              <Label s={s} x={sMax} y={Math.min(ymax * 0.9, atMax / w)} dx={-8} dy={6} anchor="end" color={C.blue} size={11} weight={700}>
                spike: {pct(atMax, 0)} of resamples ↑
              </Label>
            )}
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "Bootstrap distribution", color: C.blue, shape: "box" },
          { label: "True sampling distribution", color: C.orange },
          { label: "Sample points", color: C.ink, shape: "dot" },
        ]}
      />
    </Figure>
  );
}
