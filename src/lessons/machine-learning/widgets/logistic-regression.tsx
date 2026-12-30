"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { Bars, FnPath, HLine, Label, Legend, Plot, Polyline, Seg, VLine, eventToData, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { fmt, pct, signed } from "@/lib/format";
import { CLASS_COLORS, ClassMark, RegionRects, fitLogistic, gaussianBlobs, makeRegionGrid, nll, probTint, sigmoid, type LPt } from "./_shared-a";

type Pt = [number, number];

// ------------------------------------------------------------------
// 1. Sigmoid with w / b sliders and per-point log loss.
// ------------------------------------------------------------------

const HOURS = [0.5, 1.2, 1.8, 2.5, 3.0, 3.6, 4.1, 4.6, 5.0, 5.5, 6.1, 6.8, 7.4, 8.2, 9.0];
const PASS = [0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1];
const ODD: Pt = [9.6, 0];
const LOSS_CAP = 5;

export function SigmoidLoss() {
  const [w, setW] = useState(0.6);
  const [b, setB] = useState(-2);
  const [odd, setOdd] = useState(false);
  const [snapping, setSnapping] = useState(false);

  const pts: Pt[] = useMemo(() => [...HOURS.map((x, i) => [x, PASS[i]] as Pt), ...(odd ? [ODD] : [])], [odd]);
  const mle = useMemo(() => {
    const beta = fitLogistic(
      pts.map((p) => [1, p[0]]),
      pts.map((p) => p[1]),
      { l2: 1e-8, iters: 60 },
    );
    return { b: beta[0], w: beta[1] };
  }, [pts]);

  useAnimationFrame(snapping, (dt) => {
    const k = 1 - Math.exp(-dt * 6);
    const nw = w + (mle.w - w) * k;
    const nb = b + (mle.b - b) * k;
    setW(nw);
    setB(nb);
    if (Math.abs(nw - mle.w) < 0.002 && Math.abs(nb - mle.b) < 0.01) setSnapping(false);
  });

  const losses = pts.map(([x, y]) => {
    const p = sigmoid(w * x + b);
    return { x, y, p, loss: nll(y === 1 ? p : 1 - p), wrong: (p >= 0.5 ? 1 : 0) !== y };
  });
  const meanLoss = losses.reduce((a, l) => a + l.loss, 0) / losses.length;
  const acc = losses.filter((l) => !l.wrong).length / losses.length;
  const worst = losses.reduce((m, l) => (l.loss > m.loss ? l : m), losses[0]);
  const xStar = w !== 0 ? -b / w : NaN;
  const mleLoss = pts.reduce((a, [x, y]) => a + nll(y === 1 ? sigmoid(mle.w * x + mle.b) : 1 - sigmoid(mle.w * x + mle.b)), 0) / pts.length;

  const stop = () => setSnapping(false);

  return (
    <Figure
      title="The S-shaped curve and the penalty, student by student"
      caption={
        <>
          Each student studied x hours and passed (orange square, 1) or failed (blue circle, 0). The curve is the model&apos;s chance of passing. Each
          bar below is one student&apos;s penalty (log loss): the more surprised the model is, the taller the bar. Try a large weight, or add the odd
          student.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Weight w (steepness)" value={w} min={-0.5} max={3} step={0.01} onChange={(v) => {
                stop();
                setW(v);
              }} format={(v) => fmt(v, 2)} />
            <Slider label="Intercept b (shift)" value={b} min={-14} max={4} step={0.05} onChange={(v) => {
                stop();
                setB(v);
              }} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Average penalty" value={fmt(meanLoss, 3)} color={C.red} sub={`log loss; best ${fmt(mleLoss, 3)}`} />
            <Readout label="Right at cut-off 0.5" value={pct(acc, 0)} />
            <Readout label="50% chance at x =" value={Number.isFinite(xStar) ? fmt(xStar, 2) : "—"} sub="−b / w" />
            <Readout label="Biggest penalty" value={fmt(worst.loss, 2)} sub={`x = ${worst.x}, chance given to truth ${fmt(worst.y ? worst.p : 1 - worst.p, 3)}`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Add an odd student (9.6 h, failed)" checked={odd} onChange={setOdd} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                stop();
                setW(0.6);
                setB(-2);
              }}
            >
              Reset
            </Button>
            <Button variant="primary" onClick={() => setSnapping(true)}>
              Find the best fit
            </Button>
          </div>
        </div>
      }
    >
      <Plot x={[0, 10]} y={[-0.08, 1.08]} height={250} xLabel="hours studied x" yLabel="chance of pass" yTicks={[0, 0.5, 1]} ariaLabel="S-shaped curve of the chance of passing, over pass and fail data">
        {(s) => (
          <>
            <HLine s={s} y={0.5} color={C.faint} />
            {Number.isFinite(xStar) && xStar > 0 && xStar < 10 && <VLine s={s} x={xStar} color={C.violet} dash="5 4" width={1.5} />}
            {losses.map((l, i) => (
              <Seg key={`r${i}`} s={s} x1={l.x} y1={l.y} x2={l.x} y2={l.p} color={l.wrong ? C.red : C.faint} width={1.5} dash="3 3" />
            ))}
            <FnPath s={s} f={(x) => sigmoid(w * x + b)} color={C.ink} width={2.5} />
            {losses.map((l, i) => (
              <ClassMark key={i} s={s} x={l.x} y={l.y} c={l.y} r={5.5} stroke={l.wrong ? C.red : "#fff"} strokeWidth={l.wrong ? 2 : 1.5} />
            ))}
          </>
        )}
      </Plot>
      <Plot
        x={[0, 10]}
        y={[0, LOSS_CAP]}
        height={170}
        xLabel="hours studied x"
        yLabel="penalty"
        yTicks={[0, 1, 2, 3, 4, 5]}
        ariaLabel="Penalty bar for each student"
        overlay={(s) =>
          losses
            .filter((l) => l.loss > LOSS_CAP)
            .map((l, i) => (
              <Label key={i} s={s} x={l.x} y={LOSS_CAP} dy={-2} anchor="middle" size={10} color={C.red} weight={700}>
                {fmt(l.loss, 1)}↑
              </Label>
            ))
        }
      >
        {(s) => (
          <Bars
            s={s}
            gap={0}
            data={losses.map((l) => ({
              x0: l.x - 0.14,
              x1: l.x + 0.14,
              y: Math.min(LOSS_CAP, l.loss),
              color: l.wrong ? C.red : CLASS_COLORS[l.y],
              title: `x=${l.x}, y=${l.y}, p=${fmt(l.p, 3)}, loss=${fmt(l.loss, 3)}`,
            }))}
          />
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "Failed (y = 0)", color: CLASS_COLORS[0], shape: "dot" },
          { label: "Passed (y = 1)", color: CLASS_COLORS[1], shape: "box" },
          { label: "Wrong at cut-off 0.5", color: C.red, shape: "box" },
          { label: "50% point", color: C.violet, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Train a 2D logistic regression live with gradient descent.
// ------------------------------------------------------------------

const LR_OV = gaussianBlobs(8, [
  { cx: -1, cy: -0.6, sd: 1.0, n: 40, c: 0 },
  { cx: 1, cy: 0.7, sd: 1.0, n: 40, c: 1 },
]);
const LR_SP = gaussianBlobs(8, [
  { cx: -1.3, cy: -0.9, sd: 0.55, n: 40, c: 0 },
  { cx: 1.3, cy: 0.9, sd: 0.55, n: 40, c: 1 },
]);
const TR_X: [number, number] = [-3.6, 4.4];
const TR_Y: [number, number] = [-3.0, 3.0];
const W0: [number, number, number] = [0, -0.5, 1.5];
const MAX_EPOCH = 3000;
const L2 = 0.05;

function lossAndGrad(pts: readonly LPt[], w: readonly number[], l2: number) {
  const g = [0, 0, 0];
  let loss = 0;
  let correct = 0;
  for (const p of pts) {
    const pr = sigmoid(w[0] + w[1] * p.x + w[2] * p.y);
    loss += nll(p.c === 1 ? pr : 1 - pr);
    if ((pr >= 0.5 ? 1 : 0) === p.c) correct++;
    const r = pr - p.c;
    g[0] += r;
    g[1] += r * p.x;
    g[2] += r * p.y;
  }
  const n = pts.length;
  return {
    loss: loss / n + (l2 / 2) * (w[1] ** 2 + w[2] ** 2),
    acc: correct / n,
    grad: [g[0] / n, g[1] / n + l2 * w[1], g[2] / n + l2 * w[2]],
  };
}

/** Clip the line a*x + b*y + c = 0 to the plot box; returns two endpoints or null. */
function lineInBox(a: number, b: number, c: number, xr: [number, number], yr: [number, number]): [Pt, Pt] | null {
  if (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12) return null;
  if (Math.abs(b) >= Math.abs(a)) return [
    [xr[0], -(a * xr[0] + c) / b],
    [xr[1], -(a * xr[1] + c) / b],
  ];
  return [
    [-(b * yr[0] + c) / a, yr[0]],
    [-(b * yr[1] + c) / a, yr[1]],
  ];
}

export function LogRegTrainer() {
  const [dataset, setDataset] = useState<"overlap" | "separable">("overlap");
  const [pts, setPts] = useState<LPt[]>(LR_OV);
  const [w, setW] = useState<number[]>(W0);
  const [lr, setLr] = useState(0.5);
  const [thr, setThr] = useState(0.5);
  const [reg, setReg] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [hist, setHist] = useState<number[]>([]);
  const [addClass, setAddClass] = useState(1);

  const l2 = reg ? L2 : 0;
  const cur = lossAndGrad(pts, w, l2);
  const wn = Math.hypot(w[1], w[2]);
  const done = epoch >= MAX_EPOCH;

  function advance(steps: number) {
    let ww = w.slice();
    const add: number[] = [];
    for (let i = 0; i < steps; i++) {
      const { grad, loss } = lossAndGrad(pts, ww, l2);
      if (i === 0) add.push(loss);
      ww = ww.map((v, j) => v - lr * grad[j]);
    }
    setW(ww);
    setEpoch(epoch + steps);
    setHist([...hist, ...add].slice(-400));
  }

  useInterval(playing && !done, 50, () => advance(4));

  function reset(next: LPt[] = pts) {
    setPts(next);
    setW(W0);
    setEpoch(0);
    setHist([]);
    setPlaying(false);
  }

  function addAt(e: MouseEvent<SVGRectElement>, s: Scale) {
    if (pts.length >= 140) return;
    const [x, y] = eventToData(e, s);
    setPts([...pts, { x, y, c: addClass }]);
  }

  const grid = useMemo(() => makeRegionGrid(TR_X, TR_Y, 44, 32, (x, y) => probTint(sigmoid(w[0] + w[1] * x + w[2] * y))), [w]);
  const boundary = lineInBox(w[1], w[2], w[0], TR_X, TR_Y);
  const logitT = Math.log(thr / (1 - thr));
  const thrLine = lineInBox(w[1], w[2], w[0] - logitT, TR_X, TR_Y);
  const predictedPos = pts.filter((p) => sigmoid(w[0] + w[1] * p.x + w[2] * p.y) >= thr).length;

  const narr =
    epoch === 0
      ? "Press Play. Each step changes the intercept b and the weights w₁, w₂ a little, to lower the log loss (the average penalty). The background shows the chance of orange: blue where the model is sure of blue, orange where it is sure of orange, white near 50%."
      : dataset === "separable" && !reg
        ? `Step (epoch) ${epoch}: accuracy ${pct(cur.acc, 1)}. When one straight line can split the colours perfectly, bigger weights always lower the loss. So they keep growing (size ‖w‖ = ${fmt(wn, 2)}) and the colour change gets sharper. Turn on the L2 penalty to stop this.`
        : `Step (epoch) ${epoch}: loss ${fmt(cur.loss, 4)}, accuracy ${pct(cur.acc, 1)}. The solid line is where the score is 0, so the chance is 50%.${
            reg ? ` The L2 penalty stops the weights from growing without end (‖w‖ = ${fmt(wn, 2)}).` : ""
          }`;

  const histMax = Math.max(0.8, ...hist);

  return (
    <Figure
      title="Watch the model learn"
      caption={
        <>
          Press Play to train by gradient descent. Click the plot to add points of the chosen colour (try a few deep inside the other colour). The
          dashed line marks the threshold t: moving t slides that line without turning it and without training again.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Learning rate η (step size)" value={lr} min={0.05} max={3} step={0.05} onChange={setLr} format={(v) => fmt(v, 2)} />
            <Slider label="Threshold t (cut-off)" value={thr} min={0.05} max={0.95} step={0.01} onChange={setThr} format={(v) => fmt(v, 2)} hint={`${predictedPos} of ${pts.length} points predicted orange`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Steps (epochs)" value={epoch} />
            <Readout label={l2 > 0 ? "Log loss + L2 penalty" : "Log loss"} value={fmt(cur.loss, 4)} color={C.red} />
            <Readout label="Right at cut-off 0.5" value={pct(cur.acc, 1)} />
            <Readout label="Weight size ‖w‖" value={fmt(wn, 2)} sub={`w = (${fmt(w[1], 2)}, ${fmt(w[2], 2)}), b = ${fmt(w[0], 2)}`} />
          </Readouts>
          <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
            <Segmented
              label="Dataset"
              size="sm"
              value={dataset}
              onChange={(v) => {
                setDataset(v);
                reset(v === "overlap" ? LR_OV : LR_SP);
              }}
              options={[
                { value: "overlap", label: "Overlapping" },
                { value: "separable", label: "Separable" },
              ]}
            />
            <Segmented
              label="Click adds"
              size="sm"
              value={addClass}
              onChange={setAddClass}
              options={[
                { value: 0, label: "Blue (0)" },
                { value: 1, label: "Orange (1)" },
              ]}
            />
            <Toggle label={`L2 penalty on big weights (λ = ${L2})`} checked={reg} onChange={setReg} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => reset(dataset === "overlap" ? LR_OV : LR_SP)}>
              Reset
            </Button>
            <div className="flex-1" />
            <Button onClick={() => advance(1)} disabled={done}>
              Step
            </Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={done}>
              {playing && !done ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Plot x={TR_X} y={TR_Y} width={480} height={360} grid={false} xLabel="x₁" yLabel="x₂" ariaLabel="Two groups of points over a map of the model's chances">
          {(s) => (
            <>
              <RegionRects s={s} grid={grid} />
              <rect x={s.left} y={s.top} width={s.right - s.left} height={s.bottom - s.top} fill="transparent" style={{ cursor: "crosshair" }} onClick={(e) => addAt(e, s)} />
              {thrLine && Math.abs(thr - 0.5) > 0.005 && <Seg s={s} x1={thrLine[0][0]} y1={thrLine[0][1]} x2={thrLine[1][0]} y2={thrLine[1][1]} color={C.violet} width={2} dash="7 5" />}
              {boundary && <Seg s={s} x1={boundary[0][0]} y1={boundary[0][1]} x2={boundary[1][0]} y2={boundary[1][1]} color={C.ink} width={2.5} />}
              {pts.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={4.5} />
              ))}
            </>
          )}
        </Plot>
        <div>
          <Plot x={[0, Math.max(40, hist.length)]} y={[0, histMax]} width={340} height={230} xLabel="steps (most recent 400)" yLabel={l2 > 0 ? "log loss + penalty" : "log loss"} ariaLabel="Loss as training goes on">
            {(s) => <>{hist.length > 1 && <Polyline s={s} points={hist.map((v, i) => [i, v] as Pt)} color={C.red} width={2} />}</>}
          </Plot>
          <Legend
            className="mt-3"
            items={[
              { label: "Boundary (50%)", color: C.ink },
              { label: `Threshold line t = ${fmt(thr, 2)}`, color: C.violet, dash: true },
              { label: "Class 0 (blue)", color: CLASS_COLORS[0], shape: "dot" },
              { label: "Class 1 (orange)", color: CLASS_COLORS[1], shape: "box" },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Odds and log-odds: what a coefficient means.
// ------------------------------------------------------------------

export function OddsExplorer() {
  const [w, setW] = useState(0.8);
  const [b, setB] = useState(-4);
  const [x0, setX0] = useState(2);

  const z0 = w * x0 + b;
  const z1 = w * (x0 + 1) + b;
  const p0 = sigmoid(z0);
  const p1 = sigmoid(z1);
  const o0 = Math.exp(z0);
  const o1 = Math.exp(z1);
  const OMAX = 12;

  return (
    <Figure
      title="Add 1 to x: three ways to say what changes"
      caption={
        <>
          Drag the black dot on the chance curve. Adding 1 to x always adds w to the log-odds and always multiplies the odds by e<sup>w</sup>. The
          change in the chance depends on where you start: big near 50%, tiny near 0% or 100%.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Weight w" value={w} min={-1.5} max={2} step={0.05} onChange={setW} format={(v) => fmt(v, 2)} />
            <Slider label="Intercept b (shift)" value={b} min={-8} max={2} step={0.1} onChange={setB} format={(v) => fmt(v, 1)} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Log-odds (score): + w" value={signed(z1 - z0, 2)} sub={`${fmt(z0, 2)} → ${fmt(z1, 2)}`} color={C.blue} />
            <Readout label="Odds: × e^w" value={`× ${fmt(o1 / o0, 3)}`} sub={`${fmt(o0, 3)} → ${fmt(o1, 3)}`} color={C.orange} />
            <Readout label="Chance: change" value={signed(p1 - p0, 3)} sub={`${fmt(p0, 3)} → ${fmt(p1, 3)}`} color={C.aqua} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <div className="mb-1 text-center text-[12px] font-semibold text-zinc-600">log-odds (score) z = wx + b</div>
          <Plot x={[0, 10]} y={[-8, 8]} width={300} height={240} xLabel="x" yTicks={[-8, -4, 0, 4, 8]} ariaLabel="Log-odds as a straight line as x grows">
            {(s) => (
              <>
                <HLine s={s} y={0} color={C.faint} />
                <FnPath s={s} f={(x) => w * x + b} color={C.blue} width={2.5} />
                <Seg s={s} x1={x0} y1={z0} x2={x0 + 1} y2={z0} color={C.muted} width={1.25} dash="3 3" />
                <Seg s={s} x1={x0 + 1} y1={z0} x2={x0 + 1} y2={z1} color={C.blue} width={3} />
                <circle cx={s.x(x0)} cy={s.y(z0)} r={5} fill={C.ink} />
                <circle cx={s.x(x0 + 1)} cy={s.y(z1)} r={5} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-center text-[12px] font-semibold text-zinc-600">odds = yes ÷ no = e^z</div>
          <Plot x={[0, 10]} y={[0, OMAX]} width={300} height={240} xLabel="x" ariaLabel="Odds as a curve that multiplies by the same amount for each step in x">
            {(s) => (
              <>
                <HLine s={s} y={1} color={C.faint} />
                <FnPath s={s} f={(x) => Math.exp(w * x + b)} color={C.orange} width={2.5} />
                <Seg s={s} x1={x0 + 1} y1={Math.min(o0, OMAX)} x2={x0 + 1} y2={Math.min(o1, OMAX)} color={C.orange} width={3} />
                <circle cx={s.x(x0)} cy={s.y(Math.min(o0, OMAX))} r={5} fill={C.ink} />
                <circle cx={s.x(x0 + 1)} cy={s.y(Math.min(o1, OMAX))} r={5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-center text-[12px] font-semibold text-zinc-600">chance p = σ(z)</div>
          <Plot x={[0, 10]} y={[0, 1]} width={300} height={240} xLabel="x" yTicks={[0, 0.25, 0.5, 0.75, 1]} ariaLabel="Chance as an S-shaped curve, with a point you can drag">
            {(s) => (
              <>
                <HLine s={s} y={0.5} color={C.faint} />
                <FnPath s={s} f={(x) => sigmoid(w * x + b)} color={C.aqua} width={2.5} />
                <Seg s={s} x1={x0 + 1} y1={p0} x2={x0 + 1} y2={p1} color={C.aqua} width={3} />
                <circle cx={s.x(x0 + 1)} cy={s.y(p1)} r={5} fill={C.aqua} stroke="#fff" strokeWidth={1.5} />
                <DragPoint s={s} x={x0} y={p0} onChange={(nx) => setX0(Math.min(9, Math.max(0, nx)))} color={C.ink} label="Starting value of x" r={6} />
              </>
            )}
          </Plot>
        </div>
      </div>
      <Narration>
        Going from x = {fmt(x0, 1)} to {fmt(x0 + 1, 1)} adds {fmt(w, 2)} to the log-odds, multiplies the odds by e<sup>{fmt(w, 2)}</sup> ={" "}
        {fmt(Math.exp(w), 2)}, and changes the chance by {signed(p1 - p0, 3)}.{" "}
        {Math.abs(z0) > 3 ? "You are near a flat end of the S-curve, so the chance moves little." : "Near the middle of the S-curve the chance moves the most (at exactly 50% the slope is w/4)."}
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Why not mean squared error?
// ------------------------------------------------------------------

export function WhyNotMSE() {
  const [z, setZ] = useState(-5);
  const p = sigmoid(z);
  const ll = -Math.log(p);
  const se = (1 - p) ** 2;
  const gLL = p - 1;
  const gSE = -2 * (1 - p) * p * (1 - p);

  return (
    <Figure
      title="Log loss vs squared error for one student who passed"
      caption={
        <>
          The truth is “pass” (y = 1). Slide the score z from sure and wrong (left) to sure and right (right). Squared error can never exceed 1, and
          its push (gradient) almost disappears when the model is most wrong. Log loss keeps pushing with strength near 1.
        </>
      }
      controls={
        <div className="space-y-4">
          <Slider label="Score z (logit) for a student who passed" value={z} min={-8} max={8} step={0.1} onChange={setZ} format={(v) => `${fmt(v, 1)}  (p = ${fmt(sigmoid(v), 3)})`} />
          <Readouts cols={4}>
            <Readout label="Log loss" value={fmt(ll, 3)} color={C.blue} />
            <Readout label="Push: log loss" value={fmt(gLL, 4)} color={C.blue} sub="= p − y" />
            <Readout label="Squared error" value={fmt(se, 3)} color={C.orange} />
            <Readout label="Push: squared" value={fmt(gSE, 5)} color={C.orange} sub="= −2(1−p)·p(1−p)" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {z < -2
          ? `Sure and wrong (chance of pass = ${fmt(p, 4)}). Log loss is ${fmt(ll, 2)} and its gradient ${fmt(gLL, 3)} gives a strong push. The squared-error gradient is only ${fmt(gSE, 5)}: ${fmt(Math.abs(gLL / gSE), 0)}× weaker, because the S-curve is almost flat here. Training with squared error would barely move.`
          : z < 2
            ? `Not sure either way (chance of pass = ${fmt(p, 3)}). Both penalties give a useful push here. The trouble with squared error is at the flat ends.`
            : `Sure and right (chance of pass = ${fmt(p, 4)}). Both penalties and both pushes go towards zero, as they should.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[-8, 8]} y={[0, 8.5]} width={420} height={280} xLabel="score z" yLabel="penalty" ariaLabel="Log loss and squared error penalties as the score changes">
          {(s) => (
            <>
              <FnPath s={s} f={(t) => -Math.log(sigmoid(t))} color={C.blue} width={2.5} />
              <FnPath s={s} f={(t) => (1 - sigmoid(t)) ** 2} color={C.orange} width={2.5} dash="6 4" />
              <VLine s={s} x={z} color={C.indigo} dash="" opacity={0.35} />
              <circle cx={s.x(z)} cy={s.y(ll)} r={5.5} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(z)} cy={s.y(se)} r={5.5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
            </>
          )}
        </Plot>
        <Plot x={[-8, 8]} y={[0, 1.05]} width={420} height={280} xLabel="score z" yLabel="size of push" ariaLabel="Size of the push from log loss and from squared error">
          {(s) => (
            <>
              <FnPath s={s} f={(t) => 1 - sigmoid(t)} color={C.blue} width={2.5} />
              <FnPath s={s} f={(t) => 2 * (1 - sigmoid(t)) ** 2 * sigmoid(t)} color={C.orange} width={2.5} dash="6 4" />
              <VLine s={s} x={z} color={C.indigo} dash="" opacity={0.35} />
              <circle cx={s.x(z)} cy={s.y(Math.abs(gLL))} r={5.5} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(z)} cy={s.y(Math.abs(gSE))} r={5.5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Log loss (cross-entropy)", color: C.blue },
          { label: "Squared error on the probability", color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}
