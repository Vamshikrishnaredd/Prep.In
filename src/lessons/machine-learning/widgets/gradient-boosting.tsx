"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts, Narration } from "@/components/viz/figure";
import { Segmented, Slider, ControlGrid } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Plot, Polyline, Dot, Seg, HLine, VLine, Label, Legend } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { mulberry32, randn } from "@/lib/rng";

// ---------------------------------------------------------------------------
// Seeded noisy 1D regression: y = 2 sin(0.9 x) + 0.25 x + noise
// ---------------------------------------------------------------------------

const trueF = (x: number) => 2 * Math.sin(0.9 * x) + 0.25 * x;

function makeData(seed: number, n: number, sd: number) {
  const rng = mulberry32(seed);
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const x = rng() * 10;
    pts.push({ x, y: trueF(x) + randn(rng, 0, sd) });
  }
  pts.sort((a, b) => a.x - b.x);
  return { x: pts.map((p) => p.x), y: pts.map((p) => p.y) };
}

const TRAIN = makeData(11, 40, 0.8);
const VAL = makeData(77, 80, 0.8);

type Node = { leaf: true; v: number } | { leaf: false; t: number; l: Node; r: Node };

// Greedy least-squares regression tree on x-sorted data; node covers the index range [a, b).
function build(xs: readonly number[], r: readonly number[], a: number, b: number, depth: number): Node {
  const n = b - a;
  let sum = 0;
  for (let i = a; i < b; i++) sum += r[i];
  const mean = n > 0 ? sum / n : 0;
  if (depth === 0 || n < 4) return { leaf: true, v: mean };
  let best = -1;
  let bestScore = sum * sum / n;
  let left = 0;
  for (let k = a; k < b - 1; k++) {
    left += r[k];
    const nl = k - a + 1;
    const nr = n - nl;
    if (nl < 2 || nr < 2 || xs[k] === xs[k + 1]) continue;
    const score = (left * left) / nl + ((sum - left) ** 2) / nr;
    if (score > bestScore + 1e-12) {
      bestScore = score;
      best = k;
    }
  }
  if (best < 0) return { leaf: true, v: mean };
  return {
    leaf: false,
    t: (xs[best] + xs[best + 1]) / 2,
    l: build(xs, r, a, best + 1, depth - 1),
    r: build(xs, r, best + 1, b, depth - 1),
  };
}

function predictTree(nd: Node, x: number): number {
  let cur = nd;
  while (!cur.leaf) cur = x <= cur.t ? cur.l : cur.r;
  return cur.v;
}

type Boost = { f0: number; trees: Node[]; lr: number; trainMse: number[]; valMse: number[] };

function mse(F: readonly number[], y: readonly number[]) {
  let s = 0;
  for (let i = 0; i < y.length; i++) s += (y[i] - F[i]) ** 2;
  return s / y.length;
}

function boost(lr: number, depth: number, M: number): Boost {
  const f0 = TRAIN.y.reduce((a, b) => a + b, 0) / TRAIN.y.length;
  const Ft = TRAIN.x.map(() => f0);
  const Fv = VAL.x.map(() => f0);
  const trees: Node[] = [];
  const trainMse = [mse(Ft, TRAIN.y)];
  const valMse = [mse(Fv, VAL.y)];
  for (let m = 0; m < M; m++) {
    const res = TRAIN.y.map((y, i) => y - Ft[i]);
    const tree = build(TRAIN.x, res, 0, res.length, depth);
    trees.push(tree);
    for (let i = 0; i < Ft.length; i++) Ft[i] += lr * predictTree(tree, TRAIN.x[i]);
    for (let i = 0; i < Fv.length; i++) Fv[i] += lr * predictTree(tree, VAL.x[i]);
    trainMse.push(mse(Ft, TRAIN.y));
    valMse.push(mse(Fv, VAL.y));
  }
  return { f0, trees, lr, trainMse, valMse };
}

function ensemble(b: Boost, m: number, x: number) {
  let s = b.f0;
  for (let k = 0; k < m; k++) s += b.lr * predictTree(b.trees[k], x);
  return s;
}

function argmin(a: readonly number[]) {
  let k = 0;
  for (let i = 1; i < a.length; i++) if (a[i] < a[k]) k = i;
  return k;
}

const GRID = Array.from({ length: 301 }, (_, i) => (i / 300) * 10);
const f2 = (v: number) => v.toFixed(2);

// ---------------------------------------------------------------------------
// 1. Stage-by-stage boosting stepper
// ---------------------------------------------------------------------------

export function BoostingStepper() {
  const [lr, setLr] = useState(0.5);
  const [depth, setDepth] = useState(2);
  const model = useMemo(() => boost(lr, depth, 21), [lr, depth]);
  const st = useStepper(21, { interval: 900 });
  const m = st.i;

  const Ft = TRAIN.x.map((x) => ensemble(model, m, x));
  const resid = TRAIN.y.map((y, i) => y - Ft[i]);
  const next = model.trees[m];
  const curve = GRID.map((x) => [x, ensemble(model, m, x)] as [number, number]);
  const hCurve = GRID.map((x) => [x, predictTree(next, x)] as [number, number]);
  const lrCurve = GRID.map((x) => [x, model.lr * predictTree(next, x)] as [number, number]);

  return (
    <Figure
      title="Boosting, one tree at a time"
      caption="Top: data, the current ensemble F and its residuals (red). Bottom: those residuals are the new target; the tree h fits them and only a fraction eta of it is added."
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="Learning rate η" value={lr} onChange={setLr} min={0.05} max={1} step={0.05} format={f2} />
            <Slider label="Tree depth" value={depth} onChange={setDepth} min={1} max={4} step={1} />
          </ControlGrid>
          <StepControls stepper={st} />
        </>
      }
    >
      <Readouts cols={3}>
        <Readout label="Trees so far" value={String(m)} sub={m === 0 ? "F₀ = mean(y)" : "F_m = F_{m-1} + η·h_m"} />
        <Readout label="Train MSE" value={f2(model.trainMse[m])} color={C.blue} />
        <Readout label="Validation MSE" value={f2(model.valMse[m])} color={C.orange} />
      </Readouts>
      <Plot x={[0, 10]} y={[-3.5, 6]} ariaLabel="Data, ensemble prediction and residuals" height={260} axes="frame" grid>
        {(s) => (
          <>
            {TRAIN.x.map((x, i) => (
              <Seg key={i} s={s} x1={x} y1={Ft[i]} x2={x} y2={TRAIN.y[i]} color={C.red} width={1.4} />
            ))}
            <Polyline s={s} points={curve} color={C.blue} width={2.5} />
            {TRAIN.x.map((x, i) => (
              <Dot key={`d${i}`} s={s} x={x} y={TRAIN.y[i]} r={3.2} color={C.ink} />
            ))}
          </>
        )}
      </Plot>
      <Plot x={[0, 10]} y={[-3.5, 3.5]} ariaLabel="Residuals and the next tree" height={200} axes="frame" grid>
        {(s) => (
          <>
            <HLine s={s} y={0} color={C.muted} />
            <Polyline s={s} points={hCurve} color={C.orange} width={2.2} />
            <Polyline s={s} points={lrCurve} color={C.green} width={2.2} dash="5 4" />
            {TRAIN.x.map((x, i) => (
              <Dot key={i} s={s} x={x} y={resid[i]} r={3.2} color={C.red} />
            ))}
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "Ensemble F_m", color: C.blue },
          { label: "Residual y − F_m", color: C.red },
          { label: "Next tree h_{m+1}", color: C.orange },
          { label: "η · h_{m+1} (what is added)", color: C.green, dash: true },
        ]}
      />
      <Narration>
        {m === 0
          ? "Start from a constant, the mean of y. Every point's residual is its distance from that line. Step forward to fit the first tree to them."
          : `After ${m} tree${m === 1 ? "" : "s"} the residuals are smaller and no longer have an obvious pattern. Tree ${m + 1} is fitted to them, then scaled by η = ${f2(lr)} before being added.`}
      </Narration>
    </Figure>
  );
}

// ---------------------------------------------------------------------------
// 2. Train / validation error versus number of trees, early stopping
// ---------------------------------------------------------------------------

export function OverfitCurve() {
  const [lr, setLr] = useState(0.3);
  const [depth, setDepth] = useState(3);
  const [shown, setShown] = useState(40);
  const M = 200;
  const model = useMemo(() => boost(lr, depth, M), [lr, depth]);
  const best = useMemo(() => argmin(model.valMse), [model]);
  const m = Math.min(shown, M);
  const fit = GRID.map((x) => [x, ensemble(model, m, x)] as [number, number]);
  const truth = GRID.map((x) => [x, trueF(x)] as [number, number]);
  const idx = Array.from({ length: M + 1 }, (_, i) => i);
  const trainPts = idx.map((i) => [i, model.trainMse[i]] as [number, number]);
  const valPts = idx.map((i) => [i, model.valMse[i]] as [number, number]);
  const yMax = Math.max(1.6, model.valMse[0] * 0.5);

  return (
    <Figure
      title="Overfitting and early stopping"
      caption="Training error only goes down. Validation error bottoms out and then creeps up as the trees start chasing noise. Stop at the minimum."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Learning rate η" value={lr} onChange={setLr} min={0.05} max={1} step={0.05} format={f2} />
          <Slider label="Tree depth" value={depth} onChange={setDepth} min={1} max={5} step={1} />
          <Slider label="Trees shown" value={shown} onChange={setShown} min={0} max={M} step={1} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Trees shown" value={String(m)} />
        <Readout label="Train MSE" value={f2(model.trainMse[m])} color={C.blue} />
        <Readout label="Validation MSE" value={f2(model.valMse[m])} color={C.orange} />
        <Readout label="Best n_trees" value={String(best)} sub={`val MSE ${f2(model.valMse[best])}`} color={C.green} />
      </Readouts>
      <Plot x={[0, M]} y={[0, yMax]} ariaLabel="Train and validation error against number of trees" height={240} xLabel="number of trees" yLabel="MSE" axes="frame" grid>
        {(s) => (
          <>
            <Polyline s={s} points={trainPts} color={C.blue} width={2.2} />
            <Polyline s={s} points={valPts} color={C.orange} width={2.2} />
            <VLine s={s} x={best} color={C.green} dash="5 4" />
            <Dot s={s} x={best} y={model.valMse[best]} r={5} color={C.green} />
            <Label s={s} x={best} y={yMax * 0.93} dx={6} color={C.green} size={12}>{`early stop: ${best}`}</Label>
            <VLine s={s} x={m} color={C.muted} />
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "Train MSE", color: C.blue },
          { label: "Validation MSE", color: C.orange },
          { label: "Early-stopping point", color: C.green, dash: true },
        ]}
      />
      <Plot x={[0, 10]} y={[-3.5, 6]} ariaLabel="Ensemble fit with the chosen number of trees" height={220} axes="frame" grid>
        {(s) => (
          <>
            <Polyline s={s} points={truth} color={C.green} width={1.8} dash="4 4" />
            <Polyline s={s} points={fit} color={C.blue} width={2.5} />
            {TRAIN.x.map((x, i) => (
              <Dot key={i} s={s} x={x} y={TRAIN.y[i]} r={3} color={C.ink} />
            ))}
          </>
        )}
      </Plot>
      <Narration>
        {m < best
          ? "Under-fitted: the ensemble is still too smooth. More trees help both curves."
          : m === best
            ? "At the validation minimum. This is where early stopping would halt."
            : "Past the minimum: the fit wiggles through individual training points (dashed green is the true curve). Training error keeps falling while validation error rises."}
      </Narration>
    </Figure>
  );
}

// ---------------------------------------------------------------------------
// 3. Learning rate versus number of trees
// ---------------------------------------------------------------------------

const LRS = [1, 0.3, 0.1, 0.03] as const;
const LR_COLORS = [C.red, C.orange, C.blue, C.green];

export function LearningRateTradeoff() {
  const [depth, setDepth] = useState("2");
  const M = 300;
  const models = useMemo(() => LRS.map((lr) => boost(lr, Number(depth), M)), [depth]);
  const bests = models.map((mo) => argmin(mo.valMse));
  const yMax = 1.6;
  const idx = Array.from({ length: M + 1 }, (_, i) => i);

  return (
    <Figure
      title="Small steps need more trees, and generalize slightly better"
      caption="Validation error against trees for four learning rates. Dots mark each curve's best point. Shrinking η moves the minimum right and usually lowers it."
      controls={
        <Segmented
          label="Tree depth"
          options={[
            { value: "1", label: "1 (stumps)" },
            { value: "2", label: "2" },
            { value: "3", label: "3" },
            { value: "4", label: "4" },
          ]}
          value={depth}
          onChange={setDepth}
        />
      }
    >
      <Plot x={[0, M]} y={[0.5, yMax]} ariaLabel="Validation MSE against trees for four learning rates" height={280} xLabel="number of trees" yLabel="validation MSE" axes="frame" grid>
        {(s) => (
          <>
            {models.map((mo, k) => (
              <Polyline key={k} s={s} points={idx.map((i) => [i, Math.min(mo.valMse[i], yMax)] as [number, number])} color={LR_COLORS[k]} width={2.2} />
            ))}
            {models.map((mo, k) => (
              <Dot key={`b${k}`} s={s} x={bests[k]} y={mo.valMse[bests[k]]} r={5} color={LR_COLORS[k]} />
            ))}
          </>
        )}
      </Plot>
      <Legend items={LRS.map((lr, k) => ({ label: `η = ${lr}`, color: LR_COLORS[k] }))} />
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-[var(--color-muted,#6b7280)]">
              <th className="py-1 pr-4">η</th>
              <th className="py-1 pr-4">Best n_trees</th>
              <th className="py-1 pr-4">Best validation MSE</th>
            </tr>
          </thead>
          <tbody>
            {LRS.map((lr, k) => (
              <tr key={lr} className="border-t border-black/10 dark:border-white/10">
                <td className="py-1 pr-4 font-semibold" style={{ color: LR_COLORS[k] }}>{lr}</td>
                <td className="py-1 pr-4 tabular-nums">{bests[k]}{bests[k] >= M ? "+ (not reached)" : ""}</td>
                <td className="py-1 pr-4 tabular-nums">{f2(models[k].valMse[bests[k]])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

// ---------------------------------------------------------------------------
// 4. Residuals are negative gradients
// ---------------------------------------------------------------------------

type LossKind = "l2" | "l1" | "huber";
const TARGET = 2;
const DELTA = 1;

function lossOf(kind: LossKind, y: number, F: number) {
  const e = y - F;
  if (kind === "l2") return 0.5 * e * e;
  if (kind === "l1") return Math.abs(e);
  return Math.abs(e) <= DELTA ? 0.5 * e * e : DELTA * (Math.abs(e) - DELTA / 2);
}

// negative gradient of the loss with respect to the prediction F
function pseudoResidual(kind: LossKind, y: number, F: number) {
  const e = y - F;
  if (kind === "l2") return e;
  if (kind === "l1") return Math.sign(e);
  return Math.max(-DELTA, Math.min(DELTA, e));
}

const OUTLIERS = [1.2, 1.8, 2.1, 2.4, 9];

export function NegativeGradient() {
  const [kind, setKind] = useState<LossKind>("l2");
  const [F, setF] = useState(0.5);
  const g = pseudoResidual(kind, TARGET, F);
  const curve = useMemo(
    () => Array.from({ length: 161 }, (_, i) => -2 + (i / 160) * 8).map((v) => [v, lossOf(kind, TARGET, v)] as [number, number]),
    [kind],
  );
  const L = lossOf(kind, TARGET, F);
  const slope = -g;
  const maxAbs = 7;

  return (
    <Figure
      title="Residual = negative gradient of the loss"
      caption="Slide the current prediction F for a point with target y = 2. The slope of the loss at F, negated, is the number the next tree is trained to predict."
      controls={
        <>
          <Segmented
            label="Loss"
            options={[
              { value: "l2", label: "Squared (½e²)" },
              { value: "l1", label: "Absolute |e|" },
              { value: "huber", label: "Huber (δ = 1)" },
            ]}
            value={kind}
            onChange={setKind}
          />
          <Slider label="Current prediction F" value={F} onChange={setF} min={-2} max={6} step={0.1} format={(v) => v.toFixed(1)} />
        </>
      }
    >
      <Readouts cols={3}>
        <Readout label="Loss L(y, F)" value={f2(L)} color={C.blue} />
        <Readout label="Slope ∂L/∂F" value={f2(slope)} color={C.red} />
        <Readout label="Pseudo-residual −∂L/∂F" value={f2(g)} color={C.green} sub={kind === "l2" ? "equals y − F exactly" : kind === "l1" ? "only the sign of y − F" : "y − F, clipped to ±δ"} />
      </Readouts>
      <Plot x={[-2, 6]} y={[-0.5, 8]} ariaLabel="Loss as a function of the prediction with its tangent" height={240} xLabel="prediction F" yLabel="loss" axes="frame" grid>
        {(s) => (
          <>
            <Polyline s={s} points={curve} color={C.blue} width={2.5} />
            <VLine s={s} x={TARGET} color={C.muted} dash="4 4" />
            <Label s={s} x={TARGET} y={7.4} dx={6} color={C.muted} size={12}>y = 2</Label>
            <Seg s={s} x1={F - 1} y1={L - slope} x2={F + 1} y2={L + slope} color={C.red} width={2} />
            <Dot s={s} x={F} y={L} r={5} color={C.red} />
          </>
        )}
      </Plot>
      <div className="mt-4">
        <p className="mb-2 text-sm font-semibold">Same F = 2 for five points, one of them an outlier (y = 9). Pseudo-residual each tree would chase:</p>
        <div className="space-y-1">
          {OUTLIERS.map((y) => {
            const r = pseudoResidual(kind, y, 2);
            const w = (Math.abs(r) / maxAbs) * 50;
            return (
              <div key={y} className="flex items-center gap-2 text-xs">
                <span className="w-14 shrink-0 tabular-nums">y = {y}</span>
                <div className="relative h-4 flex-1 rounded bg-black/5 dark:bg-white/10">
                  <div className="absolute top-0 h-4 w-px bg-black/40 dark:bg-white/40" style={{ left: "50%" }} />
                  <div
                    className="absolute top-0 h-4 rounded"
                    style={{ backgroundColor: y === 9 ? C.red : C.blue, width: `${w.toFixed(2)}%`, left: r >= 0 ? "50%" : `${(50 - w).toFixed(2)}%` }}
                  />
                </div>
                <span className="w-12 shrink-0 text-right tabular-nums">{r.toFixed(2)}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-[var(--color-muted,#6b7280)]">
          Squared loss lets the outlier dominate (residual 7). Absolute and Huber loss cap its influence at 1, which is why they are robust.
        </p>
      </div>
    </Figure>
  );
}
