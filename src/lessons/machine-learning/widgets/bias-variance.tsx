"use client";

import { useMemo, useState } from "react";
import { FnPath, HLine, Label, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed, randn, type Rng } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { fitPoly } from "./_shared-a";

type Pt = [number, number];

// ------------------------------------------------------------------
// 1. Darts: bias = how far the average is from the bullseye; variance = spread.
// ------------------------------------------------------------------

const BIAS_ANGLE = (35 * Math.PI) / 180;

function throwDarts(rng: Rng, n: number, bias: number, spread: number): Pt[] {
  return Array.from({ length: n }, () => [bias * Math.cos(BIAS_ANGLE) + randn(rng, 0, spread), bias * Math.sin(BIAS_ANGLE) + randn(rng, 0, spread)] as Pt);
}

const PRESETS: { label: string; bias: number; spread: number }[] = [
  { label: "Low bias, low variance", bias: 0, spread: 0.12 },
  { label: "Low bias, high variance", bias: 0, spread: 0.5 },
  { label: "High bias, low variance", bias: 0.85, spread: 0.12 },
  { label: "High bias, high variance", bias: 0.85, spread: 0.5 },
];

export function DartBoard() {
  const [bias, setBias] = useState(0.85);
  const [spread, setSpread] = useState(0.12);
  const [darts, setDarts] = useState<Pt[]>(() => throwDarts(mulberry32(3), 12, 0.85, 0.12));
  const [auto, setAuto] = useState(false);

  function add(n: number) {
    const next = [...darts, ...throwDarts(mulberry32(newSeed()), n, bias, spread)];
    setDarts(next.slice(-200));
  }
  useInterval(auto && darts.length < 200, 140, () => add(1));

  const m = darts.length;
  const cx = m ? darts.reduce((a, d) => a + d[0], 0) / m : 0;
  const cy = m ? darts.reduce((a, d) => a + d[1], 0) / m : 0;
  const mse = m ? darts.reduce((a, d) => a + d[0] ** 2 + d[1] ** 2, 0) / m : 0;
  const b2 = cx ** 2 + cy ** 2;
  const v = m ? darts.reduce((a, d) => a + (d[0] - cx) ** 2 + (d[1] - cy) ** 2, 0) / m : 0;

  function preset(p: (typeof PRESETS)[number]) {
    setBias(p.bias);
    setSpread(p.spread);
    setDarts(throwDarts(mulberry32(newSeed()), 12, p.bias, p.spread));
  }

  return (
    <Figure
      title="Two ways to miss the bullseye"
      caption={
        <>
          Each dart is the guess of a model trained on a different list of examples. <strong>Bias</strong> is how far the average dart (the yellow
          cross) is from the bullseye; the readout shows it squared. <strong>Variance</strong> is the average squared distance of the darts from that
          cross. Check the numbers: mean (average) squared miss = bias² + variance.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Bias (lean to one side)" value={bias} min={0} max={1.2} step={0.05} onChange={setBias} format={(x) => fmt(x, 2)} />
            <Slider label="Spread (scatter of darts)" value={spread} min={0.03} max={0.8} step={0.01} onChange={setSpread} format={(x) => fmt(x, 2)} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button key={p.label} size="sm" onClick={() => preset(p)}>
                {p.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Toggle label="Keep throwing" checked={auto} onChange={setAuto} />
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setDarts([])}>
              Clear
            </Button>
            <Button onClick={() => add(1)}>Throw 1</Button>
            <Button variant="primary" onClick={() => add(20)}>
              Throw 20
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
        <Plot x={[-1.6, 1.6]} y={[-1.6, 1.6]} equal width={400} height={380} axes="none" grid={false} ariaLabel="Dart board with thrown darts and a cross at their average">
          {(s) => (
            <>
              {[1.5, 1.2, 0.9, 0.6, 0.3].map((r, i) => (
                <circle key={r} cx={s.x(0)} cy={s.y(0)} r={r * s.kx} fill={i % 2 === 0 ? "#f4f4f5" : "#ffffff"} stroke={C.grid} />
              ))}
              <circle cx={s.x(0)} cy={s.y(0)} r={0.1 * s.kx} fill={C.red} />
              {darts.map((d, i) => (
                <circle key={i} className="pi-pop" cx={s.x(d[0])} cy={s.y(d[1])} r={4.5} fill={C.blue} fillOpacity={0.75} stroke="#fff" strokeWidth={1} />
              ))}
              {m > 0 && (
                <>
                  <line x1={s.x(0)} y1={s.y(0)} x2={s.x(cx)} y2={s.y(cy)} stroke={C.orange} strokeWidth={2.5} strokeDasharray="5 3" />
                  <path d={`M${s.x(cx) - 8},${s.y(cy)}h16M${s.x(cx)},${s.y(cy) - 8}v16`} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
                  <path d={`M${s.x(cx) - 8},${s.y(cy)}h16M${s.x(cx)},${s.y(cy) - 8}v16`} stroke={C.yellow} strokeWidth={3} strokeLinecap="round" />
                </>
              )}
            </>
          )}
        </Plot>
        <div className="space-y-2">
          <Readout label="Darts thrown" value={m} />
          <Readout label="Mean squared miss" value={fmt(mse, 4)} sub="average of ‖dart − bullseye‖²" />
          <Readout label="Bias²" value={fmt(b2, 4)} color={C.orange} sub="‖average dart − bullseye‖²" />
          <Readout label="Variance" value={fmt(v, 4)} color={C.blue} sub="average ‖dart − average dart‖²" />
          <div className="rounded-xl bg-emerald-50 px-3 py-2 text-[12.5px] font-medium text-emerald-900">
            bias² + variance = {fmt(b2 + v, 4)}
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Shared polynomial-regression simulation.
// ------------------------------------------------------------------

const TRUE_F = (x: number) => Math.sin(2 * Math.PI * x);
const SIGMA = 0.3;
const GRID = Array.from({ length: 50 }, (_, i) => 0.01 + (0.98 * i) / 49);
const MAX_DEG = 12;

function drawData(rng: Rng, n: number): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const x = (i + rng()) / n;
    return [x, TRUE_F(x) + randn(rng, 0, SIGMA)] as Pt;
  });
}

function fitOn(data: readonly Pt[], deg: number) {
  return fitPoly(
    data.map((p) => p[0]),
    data.map((p) => p[1]),
    deg,
    0,
    1,
  );
}

function decompose(preds: readonly (readonly number[])[]) {
  const M = preds.length;
  let b2 = 0;
  let v = 0;
  const avg: number[] = [];
  GRID.forEach((x, j) => {
    let mu = 0;
    for (const p of preds) mu += p[j];
    mu /= M;
    avg.push(mu);
    b2 += (mu - TRUE_F(x)) ** 2;
    let vv = 0;
    for (const p of preds) vv += (p[j] - mu) ** 2;
    v += M > 1 ? vv / M : 0;
  });
  return { b2: b2 / GRID.length, v: v / GRID.length, avg };
}

// ------------------------------------------------------------------
// 2. Fit the same model on many datasets: spread = variance, average vs truth = bias.
// ------------------------------------------------------------------

const RF_N = 20;
const RF_MAX = 60;

export function ResampledFits() {
  const [deg, setDeg] = useState(1);
  const [count, setCount] = useState(1);
  const [base, setBase] = useState(100);
  const [playing, setPlaying] = useState(false);
  const [showFits, setShowFits] = useState(true);

  const datasets = useMemo(() => Array.from({ length: RF_MAX }, (_, m) => drawData(mulberry32(base + m), RF_N)), [base]);
  const fits = useMemo(() => datasets.map((d) => fitOn(d, deg)), [datasets, deg]);
  const used = fits.slice(0, count);
  const preds = used.map((f) => GRID.map(f.predict));
  const dec = decompose(preds);
  const latest = datasets[count - 1];

  useInterval(playing && count < RF_MAX, 220, () => {
    if (count + 1 >= RF_MAX) setPlaying(false);
    setCount(Math.min(RF_MAX, count + 1));
  });

  const narr =
    count < 5
      ? "Press Play. Each step draws a new list of 20 points from the same curve and fits the model again. One fit alone cannot show bias or variance. You need many."
      : deg <= 2
        ? `Degree ${deg}: the lines change little from list to list (low variance). But their average (thick line) cannot follow the wave. That steady miss is bias: bias² ≈ ${fmt(dec.b2, 3)}.`
        : deg <= 6
          ? `Degree ${deg}: the average line stays close to the true curve (bias² ≈ ${fmt(dec.b2, 3)}) and the lines stay fairly close together (variance ≈ ${fmt(dec.v, 3)}). This is a good balance.`
          : `Degree ${deg}: each line chases the noise in its own list, most of all near the edges. Variance ≈ ${fmt(dec.v, 3)}, so the one model you train could be far off. Bias² of the average so far ≈ ${fmt(dec.b2, 3)}.`;

  return (
    <Figure
      title="One model, many training lists"
      caption={
        <>
          Each thin line is the same kind of curve, fitted to a different list of examples. The thick line is their average. The dashed line is the
          truth. Bias is the gap between thick and dashed. Variance is how widely the thin lines spread around the thick one.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Polynomial degree" value={deg} min={0} max={MAX_DEG} step={1} onChange={setDeg} format={(x) => String(x)} />
            <Readouts cols={3}>
              <Readout label="Bias²" value={count > 1 ? fmt(dec.b2, 3) : "—"} color={C.orange} />
              <Readout label="Variance" value={count > 1 ? fmt(dec.v, 3) : "—"} color={C.blue} />
              <Readout label="Lists used" value={`${count} / ${RF_MAX}`} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            <Toggle label="Show single fits" checked={showFits} onChange={setShowFits} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setBase(newSeed());
                setCount(1);
                setPlaying(false);
              }}
            >
              New lists
            </Button>
            <Button onClick={() => setCount(RF_MAX)}>Draw all {RF_MAX}</Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={count >= RF_MAX}>
              {playing ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3">
        <Plot x={[0, 1]} y={[-2, 2]} height={360} xLabel="x" yLabel="y" ariaLabel="Curves fitted to many training lists, their average and the true curve">
          {(s) => (
            <>
              {showFits &&
                used.map((f, i) => (
                  <FnPath key={i} s={s} f={f.predict} samples={90} color={i === count - 1 ? C.blue : C.violet} width={i === count - 1 ? 2 : 1} opacity={i === count - 1 ? 0.9 : 0.22} />
                ))}
              <FnPath s={s} f={TRUE_F} color={C.ink} dash="7 5" width={2} />
              {count > 1 && <Polyline s={s} points={GRID.map((x, j) => [x, dec.avg[j]] as Pt)} color={C.orange} width={3.5} />}
              {latest.map(([x, y], i) => (
                <circle key={`${count}-${i}`} className="pi-pop" cx={s.x(x)} cy={s.y(y)} r={4} fill={C.blue} stroke="#fff" strokeWidth={1.25} />
              ))}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "True curve f(x) = sin 2πx", color: C.ink, dash: true },
          { label: "Average fit (bias)", color: C.orange },
          { label: "Single fits (their spread: variance)", color: C.violet },
          { label: "Latest list and its fit", color: C.blue },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. The decomposition by simulation, across degree and sample size.
// ------------------------------------------------------------------

const N_OPTIONS = [15, 20, 40, 100] as const;
const SIM_M = 150;
const LO = -2.2;
const HI = 2;

function simulate(n: number) {
  const rng = mulberry32(7 + n);
  const sets = Array.from({ length: SIM_M }, () => drawData(rng, n));
  // Fresh noisy targets at the grid to measure test error directly.
  const yNew = sets.map(() => GRID.map((x) => TRUE_F(x) + randn(rng, 0, SIGMA)));
  return Array.from({ length: MAX_DEG + 1 }, (_, d) => {
    const fits = sets.map((D) => fitOn(D, d));
    const preds = fits.map((f) => GRID.map(f.predict));
    const { b2, v } = decompose(preds);
    let test = 0;
    preds.forEach((p, m) => p.forEach((v2, j) => (test += (yNew[m][j] - v2) ** 2)));
    test /= SIM_M * GRID.length;
    let train = 0;
    fits.forEach((f, m) => sets[m].forEach(([x, y]) => (train += (f.predict(x) - y) ** 2)));
    train /= SIM_M * n;
    return { d, b2, v, test, train };
  });
}

export function TradeoffCurve() {
  const [deg, setDeg] = useState(3);
  const [n, setN] = useState<(typeof N_OPTIONS)[number]>(20);
  const rows = useMemo(() => simulate(n), [n]);
  const cur = rows[deg];
  const noise = SIGMA ** 2;
  const total = cur.b2 + cur.v + noise;
  const best = rows.reduce((bi, r, i) => (r.b2 + r.v < rows[bi].b2 + rows[bi].v ? i : bi), 0);
  const lg = (x: number) => Math.max(LO, Math.min(HI, Math.log10(Math.max(x, 1e-6))));
  const parts = [
    { label: "bias²", v: cur.b2, color: C.orange },
    { label: "variance", v: cur.v, color: C.blue },
    { label: "noise σ²", v: noise, color: C.faint },
  ];

  return (
    <Figure
      title="Expected test error = bias² + variance + noise"
      caption={
        <>
          A computer experiment: {SIM_M} training lists of n points for every degree, checked at 50 points with new noise. As the degree grows, bias²
          mostly falls and variance rises. The total, with the noise added, makes a U. More data pushes variance down and can move the best degree to
          the right.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Polynomial degree" value={deg} min={0} max={MAX_DEG} step={1} onChange={setDeg} format={(x) => String(x)} />
            <Segmented label="Points per training list (n)" value={n} onChange={setN} options={N_OPTIONS.map((v) => ({ value: v, label: String(v) }))} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Bias²" value={fmt(cur.b2, 3)} color={C.orange} />
            <Readout label="Variance" value={fmt(cur.v, 3)} color={C.blue} />
            <Readout label="bias² + var + σ²" value={fmt(total, 3)} color={C.red} />
            <Readout label="Measured test MSE" value={fmt(cur.test, 3)} sub="on new noisy points" />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Plot
          x={[-0.4, MAX_DEG + 0.4]}
          y={[LO, HI]}
          width={480}
          height={330}
          xLabel="degree (flexibility →)"
          yLabel="error (log scale)"
          xTicks={[0, 2, 4, 6, 8, 10, 12]}
          yTicks={[-2, -1, 0, 1, 2]}
          formatY={(x) => ["0.01", "0.1", "1", "10", "100"][x + 2] ?? ""}
          ariaLabel="Bias squared, variance, total error and training error for each degree"
        >
          {(s) => (
            <>
              <HLine s={s} y={Math.log10(noise)} color={C.faint} dash="3 4" />
              <Label s={s} x={12} y={Math.log10(noise)} dy={14} anchor="end" size={11} color={C.muted}>
                noise σ² = {fmt(noise, 2)}
              </Label>
              <VLine s={s} x={deg} color={C.indigo} dash="" opacity={0.35} width={1.5} />
              <Polyline s={s} points={rows.map((r) => [r.d, lg(r.train)] as Pt)} color={C.aqua} width={1.75} dash="2 4" />
              <Polyline s={s} points={rows.map((r) => [r.d, lg(r.b2)] as Pt)} color={C.orange} width={2.25} />
              <Polyline s={s} points={rows.map((r) => [r.d, lg(r.v)] as Pt)} color={C.blue} width={2.25} dash="6 4" />
              <Polyline s={s} points={rows.map((r) => [r.d, lg(r.b2 + r.v + noise)] as Pt)} color={C.red} width={3} />
              <circle cx={s.x(deg)} cy={s.y(lg(total))} r={6} fill={C.red} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(deg)} cy={s.y(lg(cur.b2))} r={4.5} fill={C.orange} stroke="#fff" strokeWidth={1.25} />
              <circle cx={s.x(deg)} cy={s.y(lg(cur.v))} r={4.5} fill={C.blue} stroke="#fff" strokeWidth={1.25} />
              <Label s={s} x={best} y={lg(rows[best].b2 + rows[best].v + noise)} dy={-12} anchor="middle" size={11} color={C.red} weight={600}>
                sweet spot
              </Label>
            </>
          )}
        </Plot>
        <div className="flex flex-col justify-center gap-3">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-zinc-500">Degree {deg}: where the error comes from</div>
          <div className="flex h-9 overflow-hidden rounded-lg ring-1 ring-zinc-200">
            {parts.map((p) => (
              <div
                key={p.label}
                className="flex items-center justify-center overflow-hidden text-[11px] font-semibold text-white transition-[width] duration-500"
                style={{ width: `${(p.v / total) * 100}%`, background: p.color }}
                title={`${p.label}: ${fmt(p.v, 4)}`}
              >
                {p.v / total > 0.14 ? p.label : ""}
              </div>
            ))}
          </div>
          {parts.map((p) => (
            <div key={p.label} className="flex items-center justify-between text-[13px]">
              <span className="inline-flex items-center gap-2 text-zinc-700">
                <span className="size-2.5 rounded-sm" style={{ background: p.color }} />
                {p.label}
              </span>
              <span className="font-mono tabular-nums text-zinc-900">
                {fmt(p.v, 3)} <span className="text-zinc-400">({Math.round((p.v / total) * 100)}%)</span>
              </span>
            </div>
          ))}
          <p className="text-[12.5px] leading-relaxed text-zinc-500">
            {cur.b2 > cur.v
              ? "Bias is the bigger part: the model is too stiff. More data will not fix this. More flexibility or better inputs will."
              : cur.v > noise
                ? "Variance is the bigger problem: the model reacts too much to its own list. More data, regularization (holding it back) or averaging many models will help."
                : "Bias and variance are both small. Most of what is left is noise, which no model can remove."}
          </p>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Bias²", color: C.orange },
          { label: "Variance", color: C.blue, dash: true },
          { label: "Expected test error", color: C.red },
          { label: "Average training error", color: C.aqua, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. One noisy dataset, one slider: underfit, fit, overfit, with train vs test error.
// ------------------------------------------------------------------

const FE_N = 16;
const TEST_N = 300;

export function FitExplorer() {
  const [deg, setDeg] = useState(1);
  const [seed, setSeed] = useState(21);
  const [showTest, setShowTest] = useState(false);

  const train = useMemo(() => drawData(mulberry32(seed), FE_N), [seed]);
  const test = useMemo(() => drawData(mulberry32(seed + 9999), TEST_N), [seed]);
  const rows = useMemo(
    () =>
      Array.from({ length: MAX_DEG + 1 }, (_, d) => {
        const f = fitOn(train, d);
        const mse = (data: readonly Pt[]) => data.reduce((a, [x, y]) => a + (f.predict(x) - y) ** 2, 0) / data.length;
        return { d, tr: mse(train), te: mse(test), predict: f.predict };
      }),
    [train, test],
  );
  const cur = rows[deg];
  const bestD = rows.reduce((bi, r, i) => (r.te < rows[bi].te ? i : bi), 0);
  const lg = (x: number) => Math.max(-3, Math.min(2, Math.log10(Math.max(x, 1e-9))));

  const verdict =
    deg === bestD
      ? "Lowest test error of all degrees for this list: the best choice here."
      : deg < bestD
        ? "Simpler than the best degree. When both errors are high and close together, the curve is too stiff: underfitting."
        : cur.te > 1.5 * cur.tr
          ? "Overfitting: the training error is much smaller than the test error. The curve is memorising noise."
          : "More flexible than the best degree: the test error is higher here.";

  return (
    <Figure
      title="Fit a curve to noisy data"
      caption={
        <>
          The dashed line is the truth, a wave (sin 2πx). The dots are {FE_N} noisy examples of it. Slide the degree from 0 (a flat line) to{" "}
          {MAX_DEG} (very wiggly). Watch the training error keep falling, while the error on {TEST_N} new points goes down and then up.
        </>
      }
      controls={
        <div className="space-y-4">
          <Slider label="Degree (how bendy the curve can be)" value={deg} min={0} max={MAX_DEG} step={1} onChange={setDeg} format={(x) => String(x)} />
          <div className="flex flex-wrap items-center gap-2">
            <Toggle label="Show test points" checked={showTest} onChange={setShowTest} />
            <div className="flex-1" />
            <Button onClick={() => setSeed(newSeed())}>New training list</Button>
          </div>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Degree" value={deg} />
        <Readout label="Training MSE" value={fmt(cur.tr, 3)} color={C.aqua} />
        <Readout label="Test MSE" value={fmt(cur.te, 3)} color={C.red} />
        <Readout label="Noise floor σ²" value={fmt(SIGMA ** 2, 3)} sub="no model beats this on average" />
      </Readouts>
      <Narration>{verdict}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[0, 1]} y={[-2, 2]} height={320} xLabel="x" yLabel="y" ariaLabel="Fitted curve, true curve and noisy training points">
          {(s) => (
            <>
              {showTest &&
                test.slice(0, 120).map(([x, y], i) => <circle key={i} cx={s.x(x)} cy={s.y(y)} r={2.5} fill={C.red} fillOpacity={0.35} />)}
              <FnPath s={s} f={TRUE_F} color={C.ink} dash="7 5" width={2} />
              <FnPath s={s} f={cur.predict} samples={140} color={C.orange} width={3} />
              {train.map(([x, y], i) => (
                <circle key={i} cx={s.x(x)} cy={s.y(y)} r={4.5} fill={C.blue} stroke="#fff" strokeWidth={1.25} />
              ))}
            </>
          )}
        </Plot>
        <Plot
          x={[-0.4, MAX_DEG + 0.4]}
          y={[-3, 2]}
          height={320}
          xLabel="degree"
          yLabel="MSE (log scale)"
          xTicks={[0, 2, 4, 6, 8, 10, 12]}
          yTicks={[-3, -2, -1, 0, 1, 2]}
          formatY={(x) => ["0.001", "0.01", "0.1", "1", "10", "100"][x + 3] ?? ""}
          ariaLabel="Training and test error for each degree"
        >
          {(s) => (
            <>
              <HLine s={s} y={Math.log10(SIGMA ** 2)} color={C.faint} dash="3 4" />
              <VLine s={s} x={deg} color={C.indigo} dash="" opacity={0.35} width={1.5} />
              <Polyline s={s} points={rows.map((r) => [r.d, lg(r.tr)] as Pt)} color={C.aqua} width={2.5} />
              <Polyline s={s} points={rows.map((r) => [r.d, lg(r.te)] as Pt)} color={C.red} width={2.5} />
              <circle cx={s.x(deg)} cy={s.y(lg(cur.tr))} r={5.5} fill={C.aqua} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(deg)} cy={s.y(lg(cur.te))} r={5.5} fill={C.red} stroke="#fff" strokeWidth={1.5} />
              <Label s={s} x={bestD} y={lg(rows[bestD].te)} dy={-12} anchor="middle" size={11} color={C.red} weight={600}>
                best test
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "True curve", color: C.ink, dash: true },
          { label: "Fitted polynomial", color: C.orange },
          { label: "Training error", color: C.aqua },
          { label: "Test error", color: C.red },
        ]}
      />
    </Figure>
  );
}
