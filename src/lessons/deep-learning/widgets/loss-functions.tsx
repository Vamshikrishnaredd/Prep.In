"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { DragPoint } from "@/components/viz/drag";
import { Dot, FnPath, HLine, Legend, Plot, VLine } from "@/components/viz/plot";
import { fmt } from "@/lib/format";
import { sigmoid, sci } from "./_shared-a";
import { ProbBars, logSumExp } from "./_shared-b";

function softmaxT(z: readonly number[], T: number): number[] {
  const s = z.map((v) => v / T);
  const l = logSumExp(s);
  return s.map((v) => Math.exp(v - l));
}

/* ------------------------------------------------------------------ */
/* 1. Softmax + cross-entropy                                          */
/* ------------------------------------------------------------------ */

const CLASSES = ["cat", "dog", "fox", "bird"];

export function SoftmaxCE() {
  const [z, setZ] = useState<number[]>([2.0, 1.0, 0.2, -1.0]);
  const [T, setT] = useState(1);
  const [truth, setTruth] = useState(1);

  const p = useMemo(() => softmaxT(z, T), [z, T]);
  const ce = -Math.log(Math.max(p[truth], 1e-300));
  const grad = p.map((pk, k) => (pk - (k === truth ? 1 : 0)) / T);
  const gmax = Math.max(1, ...grad.map(Math.abs));
  const onehot = CLASSES.map((_, k) => (k === truth ? 1 : 0));
  const pred = p.indexOf(Math.max(...p));

  return (
    <Figure
      title="Scores to shares to loss"
      caption="Raise the true class's score (logit) and watch the loss fall. Raise T to make the shares flatter, lower it to make them bolder. Each gradient is (p - y) / T: share given minus share wanted, divided by T."
      layout="side"
      controls={
        <div className="grid gap-3">
          <Segmented
            label="Right answer (true class)"
            options={CLASSES.map((c, k) => ({ value: String(k), label: c }))}
            value={String(truth)}
            onChange={(v) => setTruth(Number(v))}
          />
          <ControlGrid cols={1}>
            {CLASSES.map((c, k) => (
              <Slider
                key={c}
                label={`logit z (${c})`}
                value={z[k]}
                onChange={(v) => setZ((prev) => prev.map((x, i) => (i === k ? v : x)))}
                min={-6}
                max={6}
                step={0.1}
                format={(v) => fmt(v, 1)}
              />
            ))}
            <Slider label="Temperature T" value={T} onChange={setT} min={0.2} max={5} step={0.05} format={(v) => fmt(v, 2)} />
          </ControlGrid>
        </div>
      }
    >
      <div className="grid gap-4">
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-500">shares = softmax(z / T). Dashed outline: the wanted share (100% on the true class)</div>
          <ProbBars
            items={CLASSES.map((c, k) => ({ label: k === truth ? `${c} (true)` : c, p: p[k] }))}
            max={1}
            highlight={(k) => k === truth}
            ghost={onehot}
            digits={1}
          />
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-500">gradient dL/dz = (p - y) / T (how fast the loss rises if you raise a score)</div>
          <div className="grid gap-1">
            {grad.map((g, k) => (
              <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.6rem] items-center gap-2 text-[13px]">
                <div className="truncate text-right font-mono text-zinc-700">{CLASSES[k]}</div>
                <div className="relative h-5 rounded-md bg-zinc-100">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-zinc-400" />
                  <div
                    className="absolute inset-y-0 rounded-md"
                    style={{
                      backgroundColor: g < 0 ? C.green : C.red,
                      width: `${((50 * Math.abs(g)) / gmax).toFixed(2)}%`,
                      left: g < 0 ? `${(50 - (50 * Math.abs(g)) / gmax).toFixed(2)}%` : "50%",
                    }}
                  />
                </div>
                <div className="text-right font-mono tabular-nums text-zinc-800">{fmt(g, 3)}</div>
              </div>
            ))}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Green (negative): training raises this score. Red (positive): training lowers it.</div>
        </div>
        <Readouts cols={4}>
          <Readout label="share of true class" value={fmt(p[truth], 4)} color={C.blue} />
          <Readout label="loss = -ln(share)" value={fmt(ce, 3)} color={C.red} sub="natural log" />
          <Readout label="top guess" value={CLASSES[pred]} color={pred === truth ? C.green : C.red} sub={pred === truth ? "correct" : "wrong"} />
          <Readout label="sum of gradient" value={fmt(grad.reduce((a, b) => a + b, 0), 3)} sub="always 0" />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. MSE vs MAE vs Huber with a draggable outlier                     */
/* ------------------------------------------------------------------ */

const XS = [1, 2, 3, 4, 5, 6, 7, 8];
const NOISE = [0.35, -0.5, 0.2, -0.15, 0.55, -0.4, 0.1, -0.3];
const BASE_PTS: [number, number][] = XS.map((x, i) => [x, 1 + 0.9 * x + NOISE[i]]);
const OUT_X = 9;

type Line = { a: number; b: number };

function wls(xs: number[], ys: number[], w: number[]): Line {
  let sw = 0, swx = 0, swy = 0, swxx = 0, swxy = 0;
  for (let i = 0; i < xs.length; i++) {
    sw += w[i];
    swx += w[i] * xs[i];
    swy += w[i] * ys[i];
    swxx += w[i] * xs[i] * xs[i];
    swxy += w[i] * xs[i] * ys[i];
  }
  const det = sw * swxx - swx * swx;
  if (Math.abs(det) < 1e-12) return { a: swy / sw, b: 0 };
  return { a: (swy * swxx - swx * swxy) / det, b: (sw * swxy - swx * swy) / det };
}

function fitIrls(xs: number[], ys: number[], weight: (r: number) => number): Line {
  let line = wls(xs, ys, xs.map(() => 1));
  for (let it = 0; it < 60; it++) {
    const w = xs.map((x, i) => weight(ys[i] - line.a - line.b * x));
    line = wls(xs, ys, w);
  }
  return line;
}

export function RegressionLosses() {
  const [oy, setOy] = useState(1);
  const [delta, setDelta] = useState(1);

  const { xs, ys } = useMemo(
    () => ({ xs: [...BASE_PTS.map((p) => p[0]), OUT_X], ys: [...BASE_PTS.map((p) => p[1]), oy] }),
    [oy],
  );
  const mse = useMemo(() => fitIrls(xs, ys, () => 1), [xs, ys]);
  const mae = useMemo(() => fitIrls(xs, ys, (r) => 1 / Math.max(Math.abs(r), 1e-4)), [xs, ys]);
  const hub = useMemo(() => fitIrls(xs, ys, (r) => Math.min(1, delta / Math.max(Math.abs(r), 1e-9))), [xs, ys, delta]);

  const huber = (r: number) => (Math.abs(r) <= delta ? 0.5 * r * r : delta * (Math.abs(r) - 0.5 * delta));
  const lineAt = (l: Line, x: number) => l.a + l.b * x;
  const rOut = (l: Line) => oy - lineAt(l, OUT_X);
  const cleanSlope = 0.9;

  return (
    <Figure
      title="One wild point, three losses"
      caption="Drag the red point (the outlier) up or down. The MSE line follows it. The MAE line barely moves. Huber treats small misses like MSE and misses beyond delta like MAE."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Height of the red point" value={oy} onChange={setOy} min={-2} max={14} step={0.1} format={(v) => fmt(v, 1)} />
          <Slider label="Huber delta" value={delta} onChange={setDelta} min={0.1} max={4} step={0.05} format={(v) => fmt(v, 2)} />
        </ControlGrid>
      }
    >
      <div className="grid gap-4">
        <Plot x={[0, 10]} y={[-2, 14]} ariaLabel="Dots with one outlier and three fitted lines" xLabel="x" yLabel="y" height={300}>
          {(s) => (
            <>
              <FnPath s={s} f={(x) => lineAt(mse, x)} from={0} to={10} color={C.red} width={2.5} />
              <FnPath s={s} f={(x) => lineAt(mae, x)} from={0} to={10} color={C.blue} width={2.5} />
              <FnPath s={s} f={(x) => lineAt(hub, x)} from={0} to={10} color={C.green} width={2.5} dash="6 4" />
              {BASE_PTS.map(([x, y], i) => (
                <Dot key={i} s={s} x={x} y={y} r={4.5} color={C.ink} />
              ))}
              <DragPoint s={s} x={OUT_X} y={oy} onChange={(_, y) => setOy(Math.max(-2, Math.min(14, y)))} lock="y" color={C.red} r={8} label="outlier" />
            </>
          )}
        </Plot>
        <Legend
          items={[
            { label: "MSE (L2)", color: C.red },
            { label: "MAE (L1)", color: C.blue },
            { label: "Huber", color: C.green, dash: true },
          ]}
        />
        <Readouts cols={3}>
          <Readout label="MSE slope" value={fmt(mse.b, 3)} color={C.red} sub={`clean data: ${cleanSlope}`} />
          <Readout label="MAE slope" value={fmt(mae.b, 3)} color={C.blue} sub={`clean data: ${cleanSlope}`} />
          <Readout label="Huber slope" value={fmt(hub.b, 3)} color={C.green} sub={`clean data: ${cleanSlope}`} />
        </Readouts>
        <div className="text-xs font-semibold text-zinc-500">What one miss costs. Miss r = real y - prediction. The squared loss is drawn as r^2/2.</div>
        <Plot x={[-6, 6]} y={[0, 8]} ariaLabel="Cost of a miss under MSE, MAE and Huber" xLabel="miss r" yLabel="loss" height={260}>
          {(s) => (
            <>
              <FnPath s={s} f={(r) => 0.5 * r * r} from={-6} to={6} color={C.red} width={2.5} />
              <FnPath s={s} f={(r) => Math.abs(r)} from={-6} to={6} color={C.blue} width={2.5} />
              <FnPath s={s} f={huber} from={-6} to={6} color={C.green} width={2.5} dash="6 4" />
              <VLine s={s} x={delta} color={C.faint} dash="3 3" />
              <VLine s={s} x={-delta} color={C.faint} dash="3 3" />
              <HLine s={s} y={0} color={C.grid} />
              {(
                [
                  [mse, C.red],
                  [mae, C.blue],
                ] as [Line, string][]
              ).map(([l, col], i) => {
                const r = Math.max(-6, Math.min(6, rOut(l)));
                return <Dot key={i} s={s} x={r} y={i === 0 ? Math.min(8, 0.5 * r * r) : Math.abs(r)} r={5} color={col} title={`outlier residual ${fmt(r, 2)}`} />;
              })}
            </>
          )}
        </Plot>
        <div className="text-xs text-zinc-500">
          Dashed vertical lines mark +delta and -delta. The two dots show the red point&apos;s miss from the MSE line and from the MAE line. The squared cost grows much faster, so the MSE line bends to shrink that miss.
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. BCE vs MSE on a sigmoid output                                   */
/* ------------------------------------------------------------------ */

export function SigmoidLosses() {
  const [z, setZ] = useState(-5);
  const [y, setY] = useState(1);

  const p = sigmoid(z);
  const bce = (zz: number) => (y === 1 ? Math.log1p(Math.exp(-Math.abs(zz))) + Math.max(-zz, 0) : Math.log1p(Math.exp(-Math.abs(zz))) + Math.max(zz, 0));
  const mseL = (zz: number) => 0.5 * (sigmoid(zz) - y) ** 2;
  const gBce = (zz: number) => sigmoid(zz) - y;
  const gMse = (zz: number) => {
    const q = sigmoid(zz);
    return (q - y) * q * (1 - q);
  };
  const wrong = (y === 1 && z < -1) || (y === 0 && z > 1);

  return (
    <Figure
      title="Sure and wrong: why we avoid MSE on probabilities"
      caption="Pick the right answer y, then slide the score z. Cross-entropy's gradient is p - y, so it stays large when the model is wrong. Squared error also multiplies by p(1-p), which is near 0 when the model is sure and wrong."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="True label y"
            options={[
              { value: "1", label: "y = 1" },
              { value: "0", label: "y = 0" },
            ]}
            value={String(y)}
            onChange={(v) => setY(Number(v))}
          />
          <Slider label="Score (logit) z" value={z} onChange={setZ} min={-8} max={8} step={0.1} format={(v) => fmt(v, 1)} />
        </ControlGrid>
      }
    >
      <div className="grid gap-4">
        <div className="text-xs font-semibold text-zinc-500">Loss versus logit</div>
        <Plot x={[-8, 8]} y={[0, 8]} ariaLabel="Loss versus score for cross-entropy and MSE" xLabel="logit z" yLabel="loss" height={240}>
          {(s) => (
            <>
              <FnPath s={s} f={bce} from={-8} to={8} color={C.blue} width={2.5} />
              <FnPath s={s} f={mseL} from={-8} to={8} color={C.red} width={2.5} />
              <VLine s={s} x={z} color={C.faint} dash="3 3" />
              <Dot s={s} x={z} y={Math.min(8, bce(z))} r={5} color={C.blue} />
              <Dot s={s} x={z} y={mseL(z)} r={5} color={C.red} />
            </>
          )}
        </Plot>
        <div className="text-xs font-semibold text-zinc-500">Gradient dL/dz versus logit</div>
        <Plot x={[-8, 8]} y={[-1.1, 1.1]} ariaLabel="Gradient versus score for cross-entropy and MSE" xLabel="logit z" yLabel="dL/dz" height={240} axes="origin">
          {(s) => (
            <>
              <FnPath s={s} f={gBce} from={-8} to={8} color={C.blue} width={2.5} />
              <FnPath s={s} f={gMse} from={-8} to={8} color={C.red} width={2.5} />
              <VLine s={s} x={z} color={C.faint} dash="3 3" />
              <Dot s={s} x={z} y={gBce(z)} r={5} color={C.blue} />
              <Dot s={s} x={z} y={gMse(z)} r={5} color={C.red} />
            </>
          )}
        </Plot>
        <Legend
          items={[
            { label: "Binary cross-entropy", color: C.blue },
            { label: "MSE on sigmoid output", color: C.red },
          ]}
        />
        <Readouts cols={4}>
          <Readout label="share p = sigmoid(z)" value={fmt(p, 4)} />
          <Readout label="BCE loss" value={fmt(bce(z), 3)} color={C.blue} />
          <Readout label="BCE gradient" value={sci(gBce(z), 2)} color={C.blue} />
          <Readout label="MSE gradient" value={sci(gMse(z), 2)} color={C.red} sub={wrong ? "almost 0 while wrong" : undefined} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Numerical stability                                              */
/* ------------------------------------------------------------------ */

function show(v: number): string {
  if (Number.isNaN(v)) return "NaN";
  if (v === Infinity) return "inf";
  if (v === -Infinity) return "-inf";
  return Math.abs(v) < 1e-3 && v !== 0 ? sci(v, 2) : fmt(v, 3);
}

export function StableSoftmax() {
  const [shift, setShift] = useState(0);
  const [gap, setGap] = useState(10);

  // Class 0 and 1 are large; the true class (2) sits `gap` below class 1.
  const z = [shift + 5, shift, shift - gap];
  const truth = 2;

  const ex = z.map((v) => Math.exp(v));
  const denom = ex.reduce((a, b) => a + b, 0);
  const naiveP = ex.map((e) => e / denom);
  const naiveCE = -Math.log(naiveP[truth]);

  const lse = logSumExp(z);
  const stableCE = lse - z[truth];
  const stableP = z.map((v) => Math.exp(v - lse));

  const bad = !Number.isFinite(naiveCE);

  return (
    <Figure
      title="Plain formula vs log-sum-exp"
      caption="Adding the same number to every score cannot change the shares or the loss. Yet the plain formula overflows past z = 709 (64-bit numbers) and underflows when the true class is far below the top score. Subtracting the top score fixes the overflow. Computing the loss straight from logs fixes both."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Add to all scores" value={shift} onChange={setShift} min={0} max={1000} step={10} format={(v) => String(Math.round(v))} />
          <Slider label="True class sits this far below" value={gap} onChange={setGap} min={0} max={800} step={5} format={(v) => String(Math.round(v))} />
        </ControlGrid>
      }
    >
      <div className="grid gap-3">
        <div className="font-mono text-xs text-zinc-600">
          logits = [{show(z[0])}, {show(z[1])}, {show(z[2])}], true class = index 2
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-3" style={{ borderColor: bad ? C.red : C.grid }}>
            <div className="mb-1 text-sm font-semibold" style={{ color: C.red }}>Plain: exp(z) / sum(exp(z)), then -ln</div>
            <div className="font-mono text-[13px] text-zinc-700">exp(z) = [{ex.map(show).join(", ")}]</div>
            <div className="font-mono text-[13px] text-zinc-700">p = [{naiveP.map(show).join(", ")}]</div>
            <div className="mt-1 font-mono text-sm font-bold" style={{ color: bad ? C.red : C.ink }}>loss = {show(naiveCE)}</div>
          </div>
          <div className="rounded-lg border p-3" style={{ borderColor: C.green }}>
            <div className="mb-1 text-sm font-semibold" style={{ color: C.green }}>Stable: loss = logsumexp(z) - z_true</div>
            <div className="font-mono text-[13px] text-zinc-700">logsumexp(z) = {show(lse)}</div>
            <div className="font-mono text-[13px] text-zinc-700">p = [{stableP.map(show).join(", ")}]</div>
            <div className="mt-1 font-mono text-sm font-bold" style={{ color: C.ink }}>loss = {show(stableCE)}</div>
          </div>
        </div>
        <Readouts cols={3}>
          <Readout label="Largest score" value={show(Math.max(...z))} sub={Math.max(...z) > 709 ? "exp overflows" : "exp ok"} color={Math.max(...z) > 709 ? C.red : undefined} />
          <Readout label="Plain loss" value={show(naiveCE)} color={bad ? C.red : C.ink} />
          <Readout label="Stable loss" value={show(stableCE)} color={C.green} />
        </Readouts>
      </div>
    </Figure>
  );
}
