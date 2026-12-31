"use client";

import { useMemo, useState } from "react";
import { Bars, FnPath, Label, Legend, Plot, Seg, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { histogram, mean, normalPdf, std } from "@/lib/stats";
import { exponential, mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { NumberAxis } from "./_shared-a";

// ------------------------------------------------------------------
// 1. The sampling machine: draw samples, drop their means into a histogram.
// ------------------------------------------------------------------

const POP = (() => {
  const rng = mulberry32(17);
  return Array.from({ length: 2000 }, () => exponential(rng, 0.25) + exponential(rng, 0.25));
})();
const POP_MU = mean(POP);
const POP_SD = std(POP);
const POP_BINS = histogram(
  POP.filter((x) => x < 40),
  40,
  0,
  40,
);
const POP_MAX = Math.max(...POP_BINS.map((b) => b.count));

const SM_W = 1 / 3; // bin width for sample means
const SM_BINS = 120;
// Vertical layout (data units): sampling-distribution histogram 0..3.6, sample strip ~4.45, population 5.2..9.
const SD_TOP = 3.5;
const STRIP_Y = 4.45;
const POP_BASE = 5.25;
const POP_TOP = 9;

type Machine = { n: number; means: number[]; sample: number[]; fly: { x: number; t: number } | null };

function drawFrom(rng: () => number, n: number): number[] {
  return Array.from({ length: n }, () => POP[Math.floor(rng() * POP.length)]);
}

export function SamplingMachine() {
  const [st, setSt] = useState<Machine>({ n: 10, means: [], sample: [], fly: null });
  const [curve, setCurve] = useState(true);
  const { n, means, sample, fly } = st;
  const se = POP_SD / Math.sqrt(n);

  useAnimationFrame(fly !== null, (dt) => {
    if (!fly) return;
    const t = fly.t + dt * 1.6;
    if (t >= 1) setSt({ ...st, means: [...means, fly.x], fly: null });
    else setSt({ ...st, fly: { x: fly.x, t } });
  });

  function drawOne() {
    const rng = mulberry32(newSeed());
    const s = drawFrom(rng, n);
    const base = fly ? [...means, fly.x] : means;
    setSt({ n, means: base, sample: s, fly: { x: mean(s), t: 0 } });
  }

  function drawMany(k: number) {
    const rng = mulberry32(newSeed());
    const out = fly ? [...means, fly.x] : means.slice();
    let s = sample;
    for (let i = 0; i < k; i++) {
      s = drawFrom(rng, n);
      out.push(mean(s));
    }
    setSt({ n, means: out, sample: s, fly: null });
  }

  const bins = histogram(
    means.filter((x) => x >= 0 && x < 40),
    SM_BINS,
    0,
    40,
  );
  const maxCount = Math.max(0, ...bins.map((b) => b.count));
  const expectedPeak = means.length * SM_W * normalPdf(0, 0, se);
  const scale = SD_TOP / Math.max(4, maxCount, curve ? expectedPeak : 0);
  const count = means.length;
  const empSE = count > 1 ? std(means, 1) : NaN;

  // Where the flying mean lands: on top of its bin.
  let landY = 0;
  if (fly) {
    const bi = Math.min(SM_BINS - 1, Math.max(0, Math.floor(fly.x / SM_W)));
    landY = (bins[bi]?.count ?? 0) * scale;
  }
  const flyY = fly ? STRIP_Y - (STRIP_Y - landY) * fly.t * fly.t : 0;
  const xbar = sample.length ? mean(sample) : NaN;

  const story =
    count === 0
      ? `The top chart is the whole population: 2,000 visit lengths, mostly short with a long right tail. True average μ = ${fmt(POP_MU, 2)} min, SD σ = ${fmt(POP_SD, 2)}. Press "Draw 1 sample" to pick ${n} visits at random and average them.`
      : count < 20
        ? `Each orange sample gives a slightly different average x̄. That is the wobble. Keep drawing: every x̄ drops into the bottom chart.`
        : `${count.toLocaleString("en-US")} sample averages so far. They pile up around μ = ${fmt(POP_MU, 2)}. The larger n is, the more the pile looks like a bell (the central limit theorem). Its spread is ${fmt(empSE, 2)}, close to σ/√n = ${fmt(se, 2)}.`;

  return (
    <Figure
      title="The sampling machine"
      caption={
        <>
          Top: the population. Middle: one random sample (orange) and its average. Bottom: the averages of all samples drawn so far, on the same axis.
          The bottom chart shows the <strong>sampling distribution</strong> of x̄, and its SD is the <strong>standard error</strong>. Change n and see
          how much narrower it gets.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Sample size n"
              value={n}
              onChange={(v) => setSt({ n: v, means: [], sample: [], fly: null })}
              options={[2, 5, 10, 30, 100].map((v) => ({ value: v, label: String(v) }))}
            />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={drawOne} variant="primary">
                Draw 1 sample
              </Button>
              <Button onClick={() => drawMany(10)}>+10</Button>
              <Button onClick={() => drawMany(1000)}>+1,000</Button>
              <Button onClick={() => setSt({ n, means: [], sample: [], fly: null })} variant="ghost">
                Reset
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Samples" value={count.toLocaleString("en-US")} />
            <Readout label="Average of the x̄'s" value={count ? fmt(mean(means), 2) : "—"} sub={`μ = ${fmt(POP_MU, 2)}`} color={C.orange} />
            <Readout label="SD of the x̄'s" value={count > 1 ? fmt(empSE, 3) : "—"} sub="measured wobble (SE)" />
            <Readout label="σ / √n" value={fmt(se, 3)} sub="theory" color={C.blue} />
          </Readouts>
          <Toggle label="Show the bell curve that theory predicts" checked={curve} onChange={setCurve} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[0, 40]} y={[-0.9, 9.6]} height={460} phoneHeight={440} axes="none" grid={false} clip={false} margin={{ left: 16, right: 16, top: 8, bottom: 8 }} ariaLabel="Chart of the population, one sample, and a chart of sample averages">
          {(s) => (
            <>
              <text x={s.left} y={s.y(POP_TOP) - 2} fontSize={11} fontWeight={600} fill={C.muted}>
                POPULATION (N = 2,000)
              </text>
              <Bars s={s} base={POP_BASE} data={POP_BINS.map((b) => ({ x0: b.x0, x1: b.x1, y: POP_BASE + (b.count / POP_MAX) * (POP_TOP - POP_BASE - 0.4) }))} color={C.blue} opacity={0.28} gap={1} />
              <line x1={s.left} x2={s.right} y1={s.y(POP_BASE)} y2={s.y(POP_BASE)} stroke={C.axis} />
              <Seg s={s} x1={POP_MU} x2={POP_MU} y1={-0.2} y2={POP_TOP} color={C.ink} dash="5 4" width={1.25} />
              <Label s={s} x={POP_MU} y={POP_TOP} dx={6} dy={10} size={11} color={C.ink}>
                {`μ = ${fmt(POP_MU, 2)}`}
              </Label>

              {sample.map((x, i) => (
                <circle key={`${count}-${i}`} cx={s.x(Math.min(40, x))} cy={s.y(STRIP_Y) + ((i * 7) % 5) * 3 - 6} r={n > 30 ? 3 : 4.5} fill={C.orange} fillOpacity={0.75} className="pi-pop" />
              ))}
              {sample.length > 0 && (
                <>
                  <Seg s={s} x1={xbar} x2={xbar} y1={STRIP_Y - 0.45} y2={STRIP_Y + 0.45} color={C.orange} width={3} />
                  <Label s={s} x={xbar} y={STRIP_Y + 0.45} dy={-3} anchor="middle" size={11} weight={700} color={C.orange}>
                    {`x̄ = ${fmt(xbar, 2)}`}
                  </Label>
                </>
              )}

              <text x={s.left} y={s.y(SD_TOP + 0.1)} fontSize={11} fontWeight={600} fill={C.muted}>
                SAMPLE AVERAGES (one per sample)
              </text>
              <Bars s={s} base={0} data={bins.map((b) => ({ x0: b.x0, x1: b.x1, y: b.count * scale }))} color={C.orange} opacity={0.85} gap={0.5} />
              {curve && count > 0 && <FnPath s={s} f={(x) => count * SM_W * normalPdf(x, POP_MU, se) * scale} color={C.blue} width={2} samples={400} />}
              {fly && <circle cx={s.x(fly.x)} cy={s.y(flyY)} r={6} fill={C.orange} stroke="#fff" strokeWidth={2} />}
              <NumberAxis s={s} y={0} ticks={[0, 5, 10, 15, 20, 25, 30, 35, 40]} label="minutes" />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "Population", color: C.blue, shape: "box" },
          { label: "Current sample and its average", color: C.orange, shape: "dot" },
          { label: "Bell curve, SD = σ/√n", color: C.blue },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The square-root law: quadruple n, halve the standard error.
// ------------------------------------------------------------------

const SIG = 15;
const MU0 = 100;
const N_MAX = 1024;
const toN = (u: number) => Math.exp(u * Math.log(N_MAX));

export function SqrtNLab() {
  const [u, setU] = useState(Math.log(16) / Math.log(N_MAX));
  const [target, setTarget] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const nCont = toN(u);
  const n = Math.max(1, Math.round(nCont));
  const se = SIG / Math.sqrt(nCont);

  useAnimationFrame(target !== null, (dt) => {
    if (target === null) return;
    const next = u + (target - u) * (1 - Math.exp(-dt * 6));
    if (Math.abs(target - next) < 0.0015) {
      setU(target);
      setTarget(null);
    } else setU(next);
  });

  function jump(f: number) {
    const tn = Math.min(N_MAX, Math.max(1, n * f));
    setTarget(Math.log(tn) / Math.log(N_MAX));
  }

  const pinSE = pinned !== null ? SIG / Math.sqrt(pinned) : null;
  const peak = normalPdf(0, 0, Math.min(se, pinSE ?? se)) * 1.18;
  const ratio = pinned !== null ? se / (SIG / Math.sqrt(pinned)) : null;

  return (
    <Figure
      title="The square-root law"
      caption={
        <>
          The curve shows where the sample average x̄ can land, for a population with SD 15 (think IQ points). Pin a curve, then press ×4: the new curve
          is exactly half as wide. The wobble shrinks with √n, not n, so halving it costs four times the data.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Sample size n" value={u} min={0} max={1} step={0.001} onChange={(v) => {
                setTarget(null);
                setU(v);
              }} format={() => n.toLocaleString("en-US")} hint="Each quarter of the track multiplies n by 4." />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => jump(0.25)} disabled={n <= 1}>
                ÷ 4
              </Button>
              <Button onClick={() => jump(4)} variant="primary" disabled={n * 4 > N_MAX}>
                × 4
              </Button>
              <Button onClick={() => setPinned(n)}>Pin this curve</Button>
              {pinned !== null && (
                <Button variant="ghost" onClick={() => setPinned(null)}>
                  Unpin
                </Button>
              )}
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="n" value={n.toLocaleString("en-US")} />
            <Readout label="SE = σ/√n" value={fmt(SIG / Math.sqrt(n), 3)} color={C.blue} />
            <Readout label="95% margin (1.96 × SE)" value={`±${fmt((1.96 * SIG) / Math.sqrt(n), 2)}`} />
            <Readout label="vs pinned" value={ratio !== null ? `${fmt(ratio, 2)}×` : "—"} sub={pinned !== null ? `pinned n = ${pinned}` : "pin a curve"} color={C.faint} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[70, 130]} y={[0, peak]} width={420} height={300} xLabel="sample average x̄" yTicks={[]} ariaLabel="Where the sample average can land for the chosen n">
          {(s) => (
            <>
              {pinSE !== null && <FnPath s={s} f={(x) => normalPdf(x, MU0, pinSE)} color={C.faint} dash="6 5" width={2} />}
              <FnPath s={s} f={(x) => normalPdf(x, MU0, se)} color={C.blue} width={2.5} />
              <VLine s={s} x={MU0} color={C.ink} />
              <Seg s={s} x1={MU0 - se} x2={MU0 + se} y1={normalPdf(se, 0, se)} y2={normalPdf(se, 0, se)} color={C.orange} width={3} />
              <Label s={s} x={MU0 + se} y={normalPdf(se, 0, se)} dx={6} dy={4} color={C.orange} size={11.5} weight={700}>
                ±1 SE
              </Label>
            </>
          )}
        </Plot>
        <Plot
          x={[0, 5]}
          y={[0, 16]}
          width={420}
          height={300}
          xLabel="n (each step is ×4)"
          yLabel="standard error"
          xTicks={[0, 1, 2, 3, 4, 5]}
          formatX={(v) => String(4 ** v)}
          yTicks={[0, 3.75, 7.5, 15]}
          ariaLabel="Standard error against n, each step four times more data"
        >
          {(s) => (
            <>
              <FnPath s={s} f={(k) => SIG / Math.sqrt(4 ** k)} color={C.blue} width={2.25} />
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <circle key={k} cx={s.x(k)} cy={s.y(SIG / 2 ** k)} r={3.5} fill="#fff" stroke={C.blue} strokeWidth={1.5} />
              ))}
              {[0, 1, 2].map((k) => (
                <Label key={`h${k}`} s={s} x={k + 0.5} y={SIG / 2 ** k} dy={-4} anchor="middle" size={10.5} color={C.muted}>
                  ÷2
                </Label>
              ))}
              <circle cx={s.x(Math.log(nCont) / Math.log(4))} cy={s.y(se)} r={7} fill={C.orange} stroke="#fff" strokeWidth={2} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. SD vs SE, side by side.
// ------------------------------------------------------------------

const POOL = 400;

function poolFor(seed: number): number[] {
  const rng = mulberry32(seed);
  return Array.from({ length: POOL }, () => MU0 + SIG * randn(rng));
}

export function SdVsSe() {
  const [n, setN] = useState(25);
  const [seed, setSeed] = useState(5);
  const pool = useMemo(() => poolFor(seed), [seed]);
  const xs = pool.slice(0, n);
  const m = mean(xs);
  const s = std(xs, 1);
  const se = s / Math.sqrt(n);
  const peak = normalPdf(0, 0, SIG / Math.sqrt(n)) * 1.2;

  return (
    <Figure
      title="Standard deviation vs standard error"
      caption={
        <>
          Same data, two questions. Left: how different are the <em>individuals</em>? That is the SD, and more data only measures it better. Right: how
          unsure is the <em>average</em>? That is the SE = s/√n, and it keeps shrinking as n grows.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Sample size n" value={n} min={4} max={400} step={1} onChange={setN} format={(v) => String(v)} />
            <div className="flex items-end">
              <Button onClick={() => setSeed(newSeed())}>Draw a new sample</Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="x̄" value={fmt(m, 2)} />
            <Readout label="SD s" value={fmt(s, 2)} color={C.blue} sub="true σ = 15" />
            <Readout label="SE s/√n" value={fmt(se, 2)} color={C.orange} sub={`true ${fmt(SIG / Math.sqrt(n), 2)}`} />
            <Readout label="SD / SE" value={fmt(s / se, 1)} sub="= √n" />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">The data: n = {n} individual values</div>
          <Plot x={[40, 160]} y={[0, 1]} width={420} height={250} axes="frame" yTicks={[]} xLabel="value" ariaLabel="The sample values as dots, with a line marking one SD each side">
            {(sc) => (
              <>
                {xs.map((x, i) => (
                  <circle key={i} cx={sc.x(x)} cy={sc.y(0.12 + ((i * 0.6180339) % 1) * 0.6)} r={n > 150 ? 2.5 : 3.5} fill={C.blue} fillOpacity={0.6} />
                ))}
                <Seg s={sc} x1={m - s} x2={m + s} y1={0.86} y2={0.86} color={C.blue} width={3.5} />
                <Seg s={sc} x1={m - s} x2={m - s} y1={0.82} y2={0.9} color={C.blue} width={2} />
                <Seg s={sc} x1={m + s} x2={m + s} y1={0.82} y2={0.9} color={C.blue} width={2} />
                <Label s={sc} x={m} y={0.86} dy={-8} anchor="middle" color={C.blue} size={11.5} weight={700}>
                  {`±1 SD = ±${fmt(s, 1)}`}
                </Label>
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Where x̄ could land (sampling distribution)</div>
          <Plot x={[40, 160]} y={[0, peak]} width={420} height={250} axes="frame" yTicks={[]} xLabel="sample average" ariaLabel="Where the sample average can land, with a line marking one SE each side">
            {(sc) => (
              <>
                <FnPath s={sc} f={(x) => normalPdf(x, MU0, SIG / Math.sqrt(n))} color={C.orange} width={2.25} />
                <VLine s={sc} x={MU0} />
                <Seg s={sc} x1={m - se} x2={m + se} y1={peak * 0.08} y2={peak * 0.08} color={C.orange} width={3.5} />
                <circle cx={sc.x(m)} cy={sc.y(peak * 0.08)} r={5.5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
                <Label s={sc} x={m + se} y={peak * 0.08} dx={6} dy={4} color={C.orange} size={11.5} weight={700}>
                  {`x̄ ± 1 SE`}
                </Label>
              </>
            )}
          </Plot>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Sampling bias: a bigger sample from a bad frame is just confidently wrong.
// ------------------------------------------------------------------

const GCOLS = 30;
const GROWS = 20;
type Person = { row: number; col: number; yes: boolean; landline: boolean };

const PEOPLE: Person[] = (() => {
  const rng = mulberry32(314);
  const out: Person[] = [];
  for (let r = 0; r < GROWS; r++)
    for (let c = 0; c < GCOLS; c++) {
      const t = r / (GROWS - 1);
      out.push({ row: r, col: c, yes: rng() < 0.82 - 0.6 * t, landline: rng() < 0.08 + 0.84 * t });
    }
  return out;
})();
const TRUTH = PEOPLE.filter((p) => p.yes).length / PEOPLE.length;

type Frame = "random" | "phone" | "campus";
const FRAME_COLOR: Record<Frame, string> = { random: C.blue, phone: C.orange, campus: C.aqua };
const FRAME_LABEL: Record<Frame, string> = { random: "Simple random sample", phone: "Landline phone survey", campus: "Campus street poll" };
const ELIGIBLE: Record<Frame, number[]> = {
  random: PEOPLE.map((_, i) => i),
  phone: PEOPLE.flatMap((p, i) => (p.landline ? [i] : [])),
  campus: PEOPLE.flatMap((p, i) => (p.row < 4 ? [i] : [])),
};

function survey(rng: () => number, pool: readonly number[], n: number): number[] {
  const a = pool.slice();
  const k = Math.min(n, a.length);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rng() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, k);
}

const estimate = (idx: readonly number[]) => idx.filter((i) => PEOPLE[i].yes).length / idx.length;

export function BiasedFrame() {
  const [frame, setFrame] = useState<Frame>("phone");
  const [n, setN] = useState(60);
  const [picked, setPicked] = useState<number[]>([]);
  const [results, setResults] = useState<Record<Frame, number[]>>({ random: [], phone: [], campus: [] });

  const pool = ELIGIBLE[frame];
  const eligible = useMemo(() => new Set(pool), [pool]);
  const chosen = new Set(picked);
  const mine = results[frame];
  const avg = mine.length ? mean(mine) : NaN;
  const sd = mine.length > 1 ? std(mine, 1) : NaN;
  const bias = avg - TRUTH;
  const rmse = mine.length ? Math.sqrt(mean(mine.map((e) => (e - TRUTH) ** 2))) : NaN;

  function runOne() {
    const rng = mulberry32(newSeed());
    const idx = survey(rng, pool, n);
    setPicked(idx);
    setResults({ ...results, [frame]: [...mine, estimate(idx)] });
  }
  function runMany() {
    const rng = mulberry32(newSeed());
    const out = mine.slice();
    let idx: number[] = picked;
    for (let k = 0; k < 500; k++) {
      idx = survey(rng, pool, n);
      out.push(estimate(idx));
    }
    setPicked(idx);
    setResults({ ...results, [frame]: out });
  }

  const frames: Frame[] = ["random", "phone", "campus"];
  const binsFor = (vals: number[]) => histogram(vals, 50, 0, 1);
  const all = frames.map((f) => ({ f, bins: binsFor(results[f]) }));
  const maxC = Math.max(5, ...all.flatMap((a) => a.bins.map((b) => b.count)));
  const lastEst = picked.length ? estimate(picked) : NaN;

  const story =
    mine.length === 0
      ? `In truth, ${pct(TRUTH, 1)} of the town says yes. Pick a sampling frame (the list you pick people from) and run a survey. This frame can never reach the faded people.`
      : frame === "random"
        ? `A simple random sample does not lean: the estimates center on the truth (bias now ${fmt(bias * 100, 1)} points). Their spread is only the luck of the draw, and it shrinks as n grows.`
        : `This frame misses whole groups, so its estimates center ${fmt(Math.abs(bias) * 100, 1)} points ${bias < 0 ? "below" : "above"} the truth. Raise n and run again: the pile gets narrower around the wrong answer. Bigger samples cut wobble, not bias.`;

  const cell = 14;
  return (
    <Figure
      title="Sampling bias: confidently wrong"
      caption={
        <>
          600 residents, arranged by age (top row 18, bottom row 75). Filled squares say yes to the policy, hollow ones say no; younger residents say yes
          more often. Each frame decides who <em>can</em> be picked. Run 500 surveys with each frame at the same n and compare where the estimates
          pile up.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented label="Sampling frame" value={frame} onChange={(v) => {
                setFrame(v);
                setPicked([]);
              }} size="sm" options={frames.map((f) => ({ value: f, label: FRAME_LABEL[f] }))} />
            <Slider
              label="Sample size n"
              value={n}
              min={10}
              max={100}
              step={5}
              onChange={(v) => {
                setN(v);
                setPicked([]);
                setResults({ random: [], phone: [], campus: [] });
              }}
              hint="Changing n clears the results."
            />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button onClick={runOne}>Run 1 survey</Button>
            <Button onClick={runMany} variant="primary">
              Run 500 surveys
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => {
                setPicked([]);
                setResults({ random: [], phone: [], campus: [] });
              }}>
              Clear
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Surveys (this frame)" value={mine.length} sub={`last: ${Number.isFinite(lastEst) ? pct(lastEst, 0) : "—"}`} />
            <Readout label="Bias" value={Number.isFinite(bias) ? `${fmt(bias * 100, 1)} pts` : "—"} color={FRAME_COLOR[frame]} sub="average estimate − truth" />
            <Readout label="SE (wobble)" value={Number.isFinite(sd) ? `${fmt(sd * 100, 1)} pts` : "—"} sub="SD of estimates" />
            <Readout label="RMSE" value={Number.isFinite(rmse) ? `${fmt(rmse * 100, 1)} pts` : "—"} sub="√(bias² + SE²)" />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${GCOLS * cell + 36} ${GROWS * cell + 6}`} className="block h-auto w-full max-sm:min-w-[27rem]" role="img" aria-label="Grid of residents by age showing who the frame can reach and who was picked">
            {[0, 5, 10, 15, 19].map((r) => (
              <text key={r} x={30} y={r * cell + cell / 2 + 7} textAnchor="end" fontSize={9.5} fill={C.muted}>
                {18 + 3 * r}
              </text>
            ))}
            {PEOPLE.map((p, i) => {
              const x = 34 + p.col * cell;
              const y = 3 + p.row * cell;
              const on = eligible.has(i);
              const col = on ? FRAME_COLOR[frame] : C.faint;
              return (
                <g key={i} opacity={on ? 1 : 0.28}>
                  <rect x={x + 2} y={y + 2} width={cell - 4} height={cell - 4} rx={2} fill={p.yes ? col : "#fff"} stroke={col} strokeWidth={1.5} />
                  {chosen.has(i) && <rect x={x} y={y} width={cell} height={cell} rx={3} fill="none" stroke={C.ink} strokeWidth={2} className="pi-pop" />}
                </g>
              );
            })}
          </svg>
          <div className="mt-1 text-xs text-zinc-500">Age (rows) · filled = says yes · dark ring = in the latest sample</div>
        </div>
        <div>
          <Plot x={[0, 1]} y={[0, maxC * 1.12]} width={420} height={300} xLabel="estimated share of yes" yTicks={[]} formatX={(v) => `${Math.round(v * 100)}%`} ariaLabel="Charts of the survey results for each sampling frame">
            {(s) => (
              <>
                {all.map(({ f, bins }) => (
                  <Bars key={f} s={s} data={bins.map((b) => ({ x0: b.x0, x1: b.x1, y: b.count }))} color={FRAME_COLOR[f]} opacity={f === frame ? 0.75 : 0.35} gap={1} />
                ))}
                <VLine s={s} x={TRUTH} color={C.ink} dash="" width={2} />
                <Label s={s} x={TRUTH} y={maxC * 1.05} dx={5} size={11} weight={700} color={C.ink}>
                  {`truth ${pct(TRUTH, 0)}`}
                </Label>
              </>
            )}
          </Plot>
          <Legend className="mt-1" items={frames.map((f) => ({ label: `${FRAME_LABEL[f]} (${results[f].length})`, color: FRAME_COLOR[f], shape: "box" as const }))} />
        </div>
      </div>
    </Figure>
  );
}
