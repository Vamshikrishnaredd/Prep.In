"use client";

import { useMemo, useState } from "react";
import { Bars, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Rect, Seg, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mean } from "@/lib/stats";
import { mulberry32, randn, type Rng } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { PixelImage } from "./_shared-b";

type Pt = [number, number];

// ------------------------------------------------------------------
// 1. Overfitting lab: a 1-40-1 tanh network trained live with Adam.
// ------------------------------------------------------------------

const H = 40;
const truth = (x: number) => Math.sin(1.4 * x) + 0.25 * x;
const NOISE = 0.38;

function makeData(seed: number, n: number, even: boolean): Pt[] {
  const r = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = even ? -2.8 + (5.6 * (i + 0.2 + 0.6 * r())) / n : -2.9 + 5.8 * r();
    return [x, truth(x) + randn(r, 0, NOISE)] as Pt;
  });
}

const TRAIN = makeData(7, 14, true);
const VAL = makeData(99, 80, false);
const MAX_EPOCH = 1500;
const BATCH = 7;
const LR = 0.005;

type Params = { w1: number[]; b1: number[]; w2: number[]; b2: number };
type Sim = {
  p: Params;
  m: Params;
  v: Params;
  t: number;
  epoch: number;
  /** [epoch, train loss, val loss] */
  hist: [number, number, number][];
  best: { epoch: number; val: number; p: Params };
};

const zerosP = (): Params => ({ w1: new Array(H).fill(0), b1: new Array(H).fill(0), w2: new Array(H).fill(0), b2: 0 });
const copyP = (p: Params): Params => ({ w1: p.w1.slice(), b1: p.b1.slice(), w2: p.w2.slice(), b2: p.b2 });

function initParams(): Params {
  const r = mulberry32(3);
  return {
    w1: Array.from({ length: H }, () => randn(r, 0, 1.6)),
    b1: Array.from({ length: H }, () => randn(r, 0, 1.6)),
    w2: Array.from({ length: H }, () => randn(r, 0, 1 / Math.sqrt(H))),
    b2: 0,
  };
}

function predict(p: Params, x: number): number {
  let y = p.b2;
  for (let j = 0; j < H; j++) y += p.w2[j] * Math.tanh(p.w1[j] * x + p.b1[j]);
  return y;
}

const lossOn = (p: Params, D: readonly Pt[]) => mean(D.map(([x, y]) => (predict(p, x) - y) ** 2));

function freshSim(): Sim {
  const p = initParams();
  const val = lossOn(p, VAL);
  return { p, m: zerosP(), v: zerosP(), t: 0, epoch: 0, hist: [[0, lossOn(p, TRAIN), val]], best: { epoch: 0, val, p: copyP(p) } };
}

/** Run `k` epochs of minibatch Adam (decoupled weight decay, dropout on the hidden layer). Returns a new Sim. */
function advance(sim: Sim, k: number, wd: number, drop: number): Sim {
  const p = copyP(sim.p);
  const m = copyP(sim.m);
  const v = copyP(sim.v);
  let t = sim.t;
  let epoch = sim.epoch;
  const hist = sim.hist.slice();
  let best = sim.best;
  const B1 = 0.9;
  const B2 = 0.999;
  const keys = ["w1", "b1", "w2"] as const;
  for (let e = 0; e < k && epoch < MAX_EPOCH; e++) {
    epoch++;
    const rng = mulberry32(epoch * 7919 + 17);
    const idx = TRAIN.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    for (let s0 = 0; s0 < idx.length; s0 += BATCH) {
      t++;
      const batch = idx.slice(s0, s0 + BATCH);
      const n = batch.length;
      const g = zerosP();
      for (const ii of batch) {
        const [x, y] = TRAIN[ii];
        const a = new Array<number>(H);
        const mask = new Array<number>(H);
        let yh = p.b2;
        for (let j = 0; j < H; j++) {
          mask[j] = drop > 0 ? (rng() < drop ? 0 : 1 / (1 - drop)) : 1;
          a[j] = Math.tanh(p.w1[j] * x + p.b1[j]);
          yh += p.w2[j] * a[j] * mask[j];
        }
        const d = (2 * (yh - y)) / n;
        g.b2 += d;
        for (let j = 0; j < H; j++) {
          g.w2[j] += d * a[j] * mask[j];
          const da = d * p.w2[j] * mask[j] * (1 - a[j] * a[j]);
          g.w1[j] += da * x;
          g.b1[j] += da;
        }
      }
      const c1 = 1 - B1 ** t;
      const c2 = 1 - B2 ** t;
      for (const key of keys) {
        for (let j = 0; j < H; j++) {
          m[key][j] = B1 * m[key][j] + (1 - B1) * g[key][j];
          v[key][j] = B2 * v[key][j] + (1 - B2) * g[key][j] ** 2;
          p[key][j] -= (LR * (m[key][j] / c1)) / (Math.sqrt(v[key][j] / c2) + 1e-8);
          if (key !== "b1") p[key][j] -= LR * wd * p[key][j]; // decoupled weight decay (AdamW), not on biases
        }
      }
      m.b2 = B1 * m.b2 + (1 - B1) * g.b2;
      v.b2 = B2 * v.b2 + (1 - B2) * g.b2 ** 2;
      p.b2 -= (LR * (m.b2 / c1)) / (Math.sqrt(v.b2 / c2) + 1e-8);
    }
    const tr = lossOn(p, TRAIN);
    const va = lossOn(p, VAL);
    hist.push([epoch, tr, va]);
    if (va < best.val) best = { epoch, val: va, p: copyP(p) };
  }
  return { p, m, v, t, epoch, hist, best };
}

/** Replay early stopping with a given patience over a finished history. */
function earlyStop(hist: readonly [number, number, number][], patience: number) {
  let bestE = 0;
  let bestV = Infinity;
  for (const [e, , va] of hist) {
    if (va < bestV) {
      bestV = va;
      bestE = e;
    }
    if (e - bestE >= patience) return { stop: e, bestE, bestV };
  }
  return { stop: null as number | null, bestE, bestV };
}

const LOSS_TOP = 0.8;

export function OverfitLab() {
  const [sim, setSim] = useState<Sim>(freshSim);
  const [running, setRunning] = useState(false);
  const [wd, setWd] = useState(0);
  const [drop, setDrop] = useState(0);
  const [patience, setPatience] = useState(100);
  const [stopEarly, setStopEarly] = useState(false);

  const es = useMemo(() => earlyStop(sim.hist, patience), [sim.hist, patience]);
  const halted = stopEarly && es.stop !== null;
  const finished = sim.epoch >= MAX_EPOCH || halted;

  useAnimationFrame(running && !finished, () => {
    setSim(advance(sim, 6, wd, drop));
  });

  const last = sim.hist[sim.hist.length - 1];
  const shown = halted ? sim.best.p : sim.p;
  const gap = last[2] - last[1];

  function reset() {
    setRunning(false);
    setSim(freshSim());
  }

  const status =
    sim.epoch === 0
      ? "Press Train. 14 noisy points, a network with 121 adjustable numbers. Watch the two loss (error) curves on the right."
      : halted
        ? `Training stopped at epoch ${es.stop}: no new best validation loss for ${patience} epochs. The network went back to the saved copy from epoch ${es.bestE} (val loss ${fmt(es.bestV, 3)}).`
        : sim.epoch >= MAX_EPOCH
          ? `Done. Training loss ${fmt(last[1], 3)}, validation loss ${fmt(last[2], 3)}. ${
              gap > 0.15
                ? "The curve bends through the training points and wiggles elsewhere: it learned the noise by heart."
                : "The gap between the two losses stayed small: the network did not learn the noise by heart."
            }`
          : last[2] > es.bestV + 0.03
            ? `Epoch ${sim.epoch}: training loss keeps falling, but validation loss has risen from its best (${fmt(es.bestV, 3)} at epoch ${es.bestE}). The network is now fitting noise.`
            : last[2] > es.bestV && sim.epoch > es.bestE + 40
              ? `Epoch ${sim.epoch}: no new best validation loss since epoch ${es.bestE} (${fmt(es.bestV, 3)}). A chance bump, or the start of fitting noise? Keep watching.`
              : `Epoch ${sim.epoch}: the network is still learning the broad pattern.`;

  return (
    <Figure
      title="Watch a network learn noise, then stop it"
      caption={
        <>
          Left: 14 training points (blue) from a noisy wave, and 80 validation points (orange) it never learns from. Right: loss per epoch. Train with both
          sliders at 0 and see validation loss turn upward while training loss nears zero. Then <strong>reset</strong> and try weight decay
          0.5 or dropout 0.3, or stop early. With weight decay 1.5 or more, both losses stay high: the network underfits.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Weight decay λ" value={wd} min={0} max={2} step={0.1} onChange={setWd} format={(v) => fmt(v, 1)} />
            <Slider label="Dropout p (hidden layer)" value={drop} min={0} max={0.6} step={0.05} onChange={setDrop} format={(v) => fmt(v, 2)} />
            <Slider
              label="Patience (epochs)"
              value={patience}
              min={10}
              max={400}
              step={10}
              onChange={setPatience}
              hint="Epochs to wait for a new best."
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Epoch" value={sim.epoch} />
            <Readout label="Train loss" value={fmt(last[1], 3)} color={C.blue} />
            <Readout label="Val loss" value={fmt(last[2], 3)} color={C.orange} />
            <Readout label="Best val" value={fmt(es.bestV, 3)} sub={`at epoch ${es.bestE}`} color={C.aqua} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Stop early & reload the best copy" checked={stopEarly} onChange={setStopEarly} />
            <div className="flex-1" />
            <Button onClick={reset} variant="ghost">
              Reset
            </Button>
            <Button onClick={() => setRunning(!running)} variant="primary" disabled={finished}>
              {running && !finished ? "Pause" : sim.epoch === 0 ? "Train" : "Resume"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{status}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <Plot x={[-3, 3]} y={[-2.4, 2.4]} width={420} height={330} xLabel="x" yLabel="y" ariaLabel="Training data, validation data and the network's current fit">
            {(s) => (
              <>
                <FnPath s={s} f={truth} color={C.faint} dash="5 5" width={1.75} />
                {VAL.map(([x, y], i) => (
                  <Dot key={`v${i}`} s={s} x={x} y={y} r={2.6} color={C.orange} opacity={0.55} stroke="none" />
                ))}
                {!halted && sim.best.epoch > 0 && sim.best.epoch < sim.epoch - 20 && (
                  <FnPath s={s} f={(x) => predict(sim.best.p, x)} color={C.aqua} dash="7 5" width={2} samples={160} />
                )}
                <FnPath s={s} f={(x) => predict(shown, x)} color={C.ink} width={2.5} samples={200} />
                {TRAIN.map(([x, y], i) => (
                  <Dot key={`t${i}`} s={s} x={x} y={y} r={5} color={C.blue} />
                ))}
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "Network", color: C.ink },
              { label: "Best checkpoint", color: C.aqua, dash: true },
              { label: "True function", color: C.faint, dash: true },
            ]}
          />
        </div>
        <div>
          <Plot
            x={[0, MAX_EPOCH]}
            y={[0, LOSS_TOP]}
            width={420}
            height={330}
            xLabel="epoch"
            yLabel="mean squared error"
            ariaLabel="Training and validation loss curves with early stopping markers"
          >
            {(s) => (
              <>
                <HLine s={s} y={NOISE * NOISE} color={C.faint} dash="2 4" />
                {es.stop !== null && <Rect s={s} x0={es.stop} x1={MAX_EPOCH} y0={0} y1={LOSS_TOP} fill={C.red} opacity={0.06} />}
                <Polyline s={s} points={sim.hist.map(([e, tr]) => [e, Math.min(tr, LOSS_TOP * 1.5)] as Pt)} color={C.blue} width={2} />
                <Polyline s={s} points={sim.hist.map(([e, , va]) => [e, Math.min(va, LOSS_TOP * 1.5)] as Pt)} color={C.orange} width={2} dash="6 3" />
                {sim.epoch > 0 && <VLine s={s} x={es.bestE} color={C.aqua} dash="3 3" width={1.5} />}
                {sim.epoch > 0 && <Dot s={s} x={es.bestE} y={es.bestV} r={5} color={C.aqua} />}
                {es.stop !== null && <VLine s={s} x={es.stop} color={C.red} dash="" width={2} />}
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "Train loss", color: C.blue },
              { label: "Validation loss", color: C.orange, dash: true },
              { label: "Best epoch", color: C.aqua, shape: "dot" },
              { label: "Early stop", color: C.red },
            ]}
          />
          <p className="mt-1 text-[11.5px] text-zinc-500">Dotted line: the noise level σ² = {fmt(NOISE * NOISE, 3)}. On average, no model can do better on new data.</p>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Dropout on a network diagram, plus the inverted-dropout expectation.
// ------------------------------------------------------------------

const LAYERS = [4, 6, 6, 2];
const DX = 150;
const NET_W = 600;
const NET_H = 270;

function nodePos(l: number, k: number): Pt {
  const n = LAYERS[l];
  const gapY = 40;
  const y0 = NET_H / 2 - ((n - 1) * gapY) / 2;
  return [75 + l * DX, y0 + k * gapY];
}

/** Keep-mask for the two hidden layers at a given training step (seeded, so render is deterministic). */
function masksAt(step: number, p: number): boolean[][] {
  const r = mulberry32(1000 + step * 31);
  return LAYERS.map((n, l) => Array.from({ length: n }, () => (l === 1 || l === 2 ? r() >= p : true)));
}

// Activations of hidden layer 2 and the weights into one output unit (the worked example).
const A2 = [0.9, 0.2, 0.7, 0.5, 1.1, 0.4];
const W_OUT = [0.8, -0.5, 0.6, 0.3, -0.4, 0.9];
const Z_INFER = A2.reduce((s, a, j) => s + a * W_OUT[j], 0);
const POS_SUM = A2.reduce((s, a, j) => s + Math.max(0, a * W_OUT[j]), 0);
const NEG_SUM = A2.reduce((s, a, j) => s + Math.min(0, a * W_OUT[j]), 0);

function zAt(step: number, p: number, scale: boolean): number {
  const keep = masksAt(step, p)[2];
  const k = scale ? 1 / (1 - p) : 1;
  return A2.reduce((s, a, j) => s + (keep[j] ? a * W_OUT[j] * k : 0), 0);
}

export function DropoutNetwork() {
  const [p, setP] = useState(0.5);
  const [mode, setMode] = useState<"train" | "infer">("train");
  const [step, setStep] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [scale, setScale] = useState(true);

  useInterval(playing && mode === "train", 650, () => setStep(step + 1));

  const train = mode === "train";
  const masks = train ? masksAt(step, p) : LAYERS.map((n) => new Array<boolean>(n).fill(true));
  const kept = masks[1].filter(Boolean).length + masks[2].filter(Boolean).length;
  const k = 1 / (1 - p);

  // z at every step so far, and its running mean.
  const { zs, cum } = useMemo(() => {
    const zsOut: number[] = [];
    const cumOut: number[] = [];
    let total = 0;
    for (let i = 0; i < step; i++) {
      const z = zAt(i + 1, p, scale);
      total += z;
      zsOut.push(z);
      cumOut.push(total / (i + 1));
    }
    return { zs: zsOut, cum: cumOut };
  }, [step, p, scale]);
  const zNow = train ? zs[zs.length - 1] : Z_INFER;
  const avg = cum[cum.length - 1];
  const target = scale ? Z_INFER : (1 - p) * Z_INFER;
  const kz = scale ? k : 1;
  const yLo = Math.min(-0.4, kz * NEG_SUM) - 0.3;
  const yHi = kz * POS_SUM + 0.3;

  const verdict = !train
    ? `Eval mode: every unit is on and nothing is rescaled. The orange unit gets z = sum of (weight × input) = ${fmt(Z_INFER, 3)}.`
    : scale
      ? `Training step ${step}: ${12 - kept} of 12 hidden units dropped. Kept ones are multiplied by 1/(1−p) = ${fmt(k, 2)}. Average z so far: ${fmt(avg, 3)}. Over many steps it approaches the eval value ${fmt(Z_INFER, 3)}.`
      : `Bug: no rescaling. Average training z so far: ${fmt(avg, 3)}. Over many steps it approaches (1−p) × ${fmt(Z_INFER, 3)} = ${fmt(target, 3)}. In eval mode the unit suddenly gets ${fmt(Z_INFER, 3)}: ${fmt(1 / (1 - p), 2)}× its average in training.`;

  return (
    <Figure
      title="Dropout: a different smaller network every step"
      caption={
        <>
          Each training step flips new coins: every hidden unit is dropped with probability p. Step through a few, then press{" "}
          <strong>Run 1000 steps</strong> and compare the average of z, the input of the orange unit, with its value in eval mode. Turn off the
          rescaling to see why &quot;inverted&quot; dropout divides by 1−p during training.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Drop probability p" value={p} min={0.1} max={0.8} step={0.05} onChange={setP} format={(v) => fmt(v, 2)} />
            <Segmented
              label="Mode"
              value={mode}
              onChange={(m) => {
                setMode(m);
                setPlaying(false);
              }}
              options={[
                { value: "train", label: "Training (model.train())" },
                { value: "infer", label: "Eval (model.eval())" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Hidden units on" value={`${kept} / 12`} />
            <Readout label="Kept are scaled" value={train && scale ? `×${fmt(k, 2)}` : "×1"} />
            <Readout label="z this step" value={fmt(zNow, 3)} color={C.orange} />
            <Readout label={`Mean z over ${step} steps`} value={fmt(avg, 3)} color={C.blue} sub={`target ${fmt(Z_INFER, 3)}`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Divide kept numbers by 1−p" checked={scale} onChange={setScale} />
            <div className="flex-1" />
            <Button onClick={() => setStep(1)} variant="ghost">
              Reset
            </Button>
            <Button onClick={() => setStep(step + 1)} disabled={!train}>
              Training step
            </Button>
            <Button onClick={() => setStep(Math.min(step + 1000, 5000))} disabled={!train}>
              Run 1000 steps
            </Button>
            <Button onClick={() => setPlaying(!playing)} variant="primary" disabled={!train}>
              {playing ? "Pause" : "Auto-step"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{verdict}</Narration>
      <div className="mt-3 grid items-center gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox={`0 0 ${NET_W} ${NET_H}`} className="block h-auto w-full" role="img" aria-label="Network diagram with dropped neurons">
            {LAYERS.slice(0, -1).map((n, l) =>
              Array.from({ length: n }, (_, a) =>
                Array.from({ length: LAYERS[l + 1] }, (_, b) => {
                  const on = masks[l][a] && masks[l + 1][b];
                  const [x1, y1] = nodePos(l, a);
                  const [x2, y2] = nodePos(l + 1, b);
                  const focus = l === 2 && b === 0;
                  return (
                    <line
                      key={`${l}-${a}-${b}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={focus && on ? C.orange : C.faint}
                      strokeWidth={focus && on ? 2 : 1}
                      strokeOpacity={on ? (focus ? 0.9 : 0.45) : 0.06}
                      style={{ transition: "stroke-opacity 250ms" }}
                    />
                  );
                }),
              ),
            )}
            {LAYERS.map((n, l) =>
              Array.from({ length: n }, (_, a) => {
                const [x, y] = nodePos(l, a);
                const on = masks[l][a];
                const hidden = l === 1 || l === 2;
                return (
                  <g key={`n${l}-${a}`}>
                    <circle
                      cx={x}
                      cy={y}
                      r={13}
                      fill={!on ? "#f4f4f5" : hidden ? C.blue : l === 0 ? C.aqua : C.orange}
                      stroke={on ? "#ffffff" : C.faint}
                      strokeWidth={on ? 2 : 1.2}
                      strokeDasharray={on ? undefined : "3 2"}
                      style={{ transition: "fill 250ms" }}
                    />
                    {!on && (
                      <path d={`M${x - 6},${y - 6}L${x + 6},${y + 6}M${x + 6},${y - 6}L${x - 6},${y + 6}`} stroke={C.red} strokeWidth={2} strokeLinecap="round" />
                    )}
                    {on && hidden && train && scale && (
                      <text x={x} y={y + 3.5} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#ffffff">
                        ×{fmt(k, 1)}
                      </text>
                    )}
                  </g>
                );
              }),
            )}
            {["input", "hidden 1", "hidden 2", "output"].map((t, l) => (
              <text key={t} x={75 + l * DX} y={NET_H - 4} textAnchor="middle" fontSize={11} fill={C.muted}>
                {t}
              </text>
            ))}
          </svg>
        </div>
        <div>
          <Plot
            x={[0, Math.max(20, step)]}
            y={[yLo, yHi]}
            width={360}
            height={250}
            xLabel="training step"
            yLabel="z into the orange unit"
            ariaLabel="Input of the orange unit at each step, and its average so far"
          >
            {(s) => (
              <>
                <HLine s={s} y={Z_INFER} color={C.ink} dash="5 4" width={1.5} />
                {!scale && <HLine s={s} y={target} color={C.red} dash="2 3" width={1.5} />}
                {zs.length <= 400 &&
                  zs.map((z, i) => <Dot key={i} s={s} x={i + 1} y={z} r={zs.length > 60 ? 1.8 : 3} color={C.orange} opacity={0.6} stroke="none" />)}
                {zs.length > 400 && <Polyline s={s} points={zs.map((z, i) => [i + 1, z] as Pt)} color={C.orange} width={0.6} opacity={0.35} />}
                <Polyline s={s} points={cum.map((c, i) => [i + 1, c] as Pt)} color={C.blue} width={2.5} />
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "z per step", color: C.orange, shape: "dot" },
              { label: "running mean", color: C.blue },
              { label: "eval z", color: C.ink, dash: true },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Weight decay shrinks the weight histogram.
// ------------------------------------------------------------------

type Wt = { t: number; a: number; strong: boolean };

const WEIGHTS: Wt[] = (() => {
  const r = mulberry32(21);
  const out: Wt[] = [];
  for (let i = 0; i < 36; i++) {
    const sign = r() < 0.5 ? -1 : 1;
    out.push({ t: sign * (0.8 + r()), a: 1.5 + 2.5 * r(), strong: true });
  }
  for (let i = 0; i < 124; i++) out.push({ t: randn(r, 0, 0.55), a: 0.02 + 0.13 * r(), strong: false });
  return out;
})();

const W0 = WEIGHTS.map((w) => w.t);
const ETA = 0.1;
const soft = (x: number, th: number) => Math.sign(x) * Math.max(Math.abs(x) - th, 0);

function wdStep(w: readonly number[], lam: number, kind: "l2" | "l1"): number[] {
  return w.map((wi, i) => {
    const { a, t } = WEIGHTS[i];
    if (kind === "l2") return wi - ETA * (a * (wi - t) + lam * wi);
    return soft(wi - ETA * a * (wi - t), ETA * lam);
  });
}

function equilibrium(lam: number, kind: "l2" | "l1"): number[] {
  return WEIGHTS.map(({ a, t }) => (kind === "l2" ? (a * t) / (a + lam) : soft(t, lam / a)));
}

const HBINS = 36;
const HLO = -2.25;
const HHI = 2.25;

/** Histogram of weights, optionally only the strong (or weak) group. */
function hist(ws: readonly number[], group?: boolean) {
  const w = (HHI - HLO) / HBINS;
  const counts = new Array<number>(HBINS).fill(0);
  ws.forEach((v, i) => {
    if (group !== undefined && WEIGHTS[i].strong !== group) return;
    counts[Math.min(HBINS - 1, Math.max(0, Math.floor((v - HLO) / w)))] += 1;
  });
  return counts.map((c, i) => ({ x0: HLO + i * w, x1: HLO + (i + 1) * w, y: c }));
}

export function WeightDecayLab() {
  const [lam, setLam] = useState(0.3);
  const [kind, setKind] = useState<"l2" | "l1">("l2");
  const [w, setW] = useState<number[]>(W0);
  const [running, setRunning] = useState(false);

  useAnimationFrame(running, () => {
    let next = w;
    for (let k = 0; k < 3; k++) next = wdStep(next, lam, kind);
    const moved = Math.max(...next.map((v, i) => Math.abs(v - w[i])));
    setW(next);
    if (moved < 2e-4) setRunning(false);
  });

  const eq = useMemo(() => equilibrium(lam, kind), [lam, kind]);
  const sq = w.reduce((s, v) => s + v * v, 0);
  const sq0 = W0.reduce((s, v) => s + v * v, 0);
  const zeros = w.filter((v) => Math.abs(v) < 1e-9).length;
  const near = w.filter((v) => Math.abs(v) < 0.05).length;
  const dataLoss = w.reduce((s, v, i) => s + 0.5 * WEIGHTS[i].a * (v - WEIGHTS[i].t) ** 2, 0);
  const strongKeep = mean(WEIGHTS.map((x, i) => (x.strong ? w[i] / x.t : NaN)).filter(Number.isFinite));
  const weakKeep = mean(WEIGHTS.map((x, i) => (!x.strong ? Math.abs(w[i]) / Math.max(1e-9, Math.abs(x.t)) : NaN)).filter(Number.isFinite));
  const h0 = useMemo(() => hist(W0), []);
  const h = hist(w);
  const hWeak = hist(w, false);
  const ymax = Math.max(40, ...h.map((b) => b.y));

  return (
    <Figure
      title="Weight decay shrinks the weights the data doesn't need"
      caption={
        <>
          160 weights start at the values training found with no penalty. 36 of them are <strong>held firmly</strong> by the data (steep
          loss, blue); 124 barely change the loss (flat directions, orange). Press <strong>Apply decay</strong>: each step pulls every weight toward 0
          while the data pulls it back. The orange ones lose the tug-of-war. Switch to L1 to see exact zeros appear.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Penalty strength λ"
              value={lam}
              min={0}
              max={1.5}
              step={0.05}
              onChange={(v) => {
                setLam(v);
                setRunning(true);
              }}
              format={(v) => fmt(v, 2)}
            />
            <Segmented
              label="Penalty"
              value={kind}
              onChange={(k) => {
                setKind(k);
                setRunning(true);
              }}
              options={[
                { value: "l2", label: "L2 / weight decay" },
                { value: "l1", label: "L1 (lasso)" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="‖w‖²" value={fmt(sq, 1)} sub={`was ${fmt(sq0, 1)}`} />
            <Readout label="Blue weights kept" value={`${Math.round(strongKeep * 100)}%`} color={C.blue} sub="share of start" />
            <Readout label="Orange weights kept" value={`${Math.round(weakKeep * 100)}%`} color={C.orange} sub="share of start size" />
            <Readout label={kind === "l1" ? "Exact zeros" : "|w| < 0.05"} value={kind === "l1" ? zeros : near} sub={`data loss +${fmt(dataLoss, 2)}`} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setW(W0);
                setRunning(false);
              }}
              variant="ghost"
            >
              Reset to no penalty
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setW(eq)}>Jump to equilibrium</Button>
            <Button onClick={() => setRunning(!running)} variant="primary">
              {running ? "Pause" : "Apply decay"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Plot x={[HLO, HHI]} y={[0, ymax * 1.08]} width={420} height={300} xLabel="weight value" yLabel="count" ariaLabel="Histogram of weights">
            {(s) => (
              <>
                <Bars s={s} data={h0} color={C.faint} opacity={0.35} gap={1} />
                {/* Stacked: total in blue, the weak group drawn over its lower part in orange. */}
                <Bars s={s} data={h} color={C.blue} opacity={0.9} gap={1} />
                <Bars s={s} data={hWeak} color={C.orange} opacity={0.95} gap={1} />
                <VLine s={s} x={0} color={C.ink} dash="2 3" width={1} />
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "Before decay", color: C.faint, shape: "box" },
              { label: "Flat-direction weights", color: C.orange, shape: "box" },
              { label: "Steep-direction weights", color: C.blue, shape: "box" },
            ]}
          />
        </div>
        <div>
          <Plot
            x={[-2, 2]}
            y={[-2, 2]}
            width={420}
            height={300}
            xLabel="weight with no penalty"
            yLabel="current weight"
            ariaLabel="Each weight's current value against its value with no penalty"
          >
            {(s) => (
              <>
                <Seg s={s} x1={-2} y1={-2} x2={2} y2={2} color={C.faint} dash="4 4" />
                <HLine s={s} y={0} color={C.ink} dash="2 3" width={1} />
                {WEIGHTS.map((x, i) => (
                  <Dot key={i} s={s} x={x.t} y={w[i]} r={x.strong ? 4.5 : 3.2} color={x.strong ? C.blue : C.orange} opacity={0.85} />
                ))}
                <Label s={s} x={1.9} y={1.25} anchor="end" color={C.muted} size={11}>
                  y = x (no shrink)
                </Label>
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "Steep direction (data cares)", color: C.blue, shape: "dot" },
              { label: "Flat direction (data barely cares)", color: C.orange, shape: "dot" },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Data augmentation playground.
// ------------------------------------------------------------------

type Img = number[][];

function fromRows(rows: string[]): Img {
  return rows.map((r) => r.split("").map((ch) => (ch === "#" ? 1 : ch === "+" ? 0.6 : 0)));
}

const IMAGES = {
  digit: {
    name: "Digit “7”",
    label: "7",
    img: fromRows([
      "............",
      "............",
      "..########..",
      "..########..",
      "........##..",
      ".......##...",
      "......##+...",
      "......##....",
      ".....##.....",
      ".....##.....",
      "....+##.....",
      "............",
    ]),
  },
  shirt: {
    name: "T-shirt",
    label: "T-shirt",
    img: fromRows([
      "............",
      "...##..##...",
      ".####..####.",
      "############",
      "##.######.##",
      "...######...",
      "...######...",
      "...######...",
      "...######...",
      "...######...",
      "...######...",
      "............",
    ]),
  },
  arrow: {
    name: "Arrow “→”",
    label: "right",
    img: fromRows([
      "............",
      "............",
      "......#.....",
      "......##....",
      "......###...",
      ".##########.",
      ".##########.",
      "......###...",
      "......##....",
      "......#.....",
      "............",
      "............",
    ]),
  },
} as const;

type ImgKey = keyof typeof IMAGES;
type Aug = { flip: boolean; dx: number; dy: number; rot: number; noise: number; cut: [number, number] | null };

function sample(img: Img, y: number, x: number): number {
  const y0 = Math.floor(y);
  const x0 = Math.floor(x);
  const fy = y - y0;
  const fx = x - x0;
  const at = (r: number, c: number) => (r >= 0 && r < 12 && c >= 0 && c < 12 ? img[r][c] : 0);
  return at(y0, x0) * (1 - fy) * (1 - fx) + at(y0, x0 + 1) * (1 - fy) * fx + at(y0 + 1, x0) * fy * (1 - fx) + at(y0 + 1, x0 + 1) * fy * fx;
}

function applyAug(src: Img, a: Aug, noiseRng: Rng): Img {
  const th = (a.rot * Math.PI) / 180;
  const cs = Math.cos(th);
  const sn = Math.sin(th);
  const c = 5.5;
  const out: Img = [];
  for (let i = 0; i < 12; i++) {
    const row: number[] = [];
    for (let j = 0; j < 12; j++) {
      // Undo shift, then undo rotation, then undo flip (inverse mapping from output to source).
      const yi = i - a.dy - c;
      const xj = j - a.dx - c;
      const sy = -sn * xj + cs * yi + c;
      let sx = cs * xj + sn * yi + c;
      if (a.flip) sx = 11 - sx;
      let v = sample(src, sy, sx);
      if (a.cut && i >= a.cut[0] && i < a.cut[0] + 4 && j >= a.cut[1] && j < a.cut[1] + 4) v = 0;
      if (a.noise > 0) v += randn(noiseRng, 0, a.noise);
      row.push(Math.max(0, Math.min(1, v)));
    }
    out.push(row);
  }
  return out;
}

type Policy = { flip: boolean; shift: number; rot: number; noise: number; cutout: boolean };

function randomAug(rng: Rng, pol: Policy): Aug {
  const flip = pol.flip && rng() < 0.5;
  const dx = pol.shift ? Math.round((rng() * 2 - 1) * pol.shift) : 0;
  const dy = pol.shift ? Math.round((rng() * 2 - 1) * pol.shift) : 0;
  const rot = pol.rot ? (rng() * 2 - 1) * pol.rot : 0;
  const cut: [number, number] | null = pol.cutout ? [Math.floor(rng() * 9), Math.floor(rng() * 9)] : null;
  return { flip, dx, dy, rot, noise: pol.noise, cut };
}

function labelAfter(key: ImgKey, flip: boolean): { text: string; ok: "same" | "changed" | "invalid" } {
  if (!flip) return { text: IMAGES[key].label, ok: "same" };
  if (key === "digit") return { text: "not a digit", ok: "invalid" };
  if (key === "arrow") return { text: "left!", ok: "changed" };
  return { text: IMAGES[key].label, ok: "same" };
}

export function AugmentationLab() {
  const [key, setKey] = useState<ImgKey>("digit");
  const [pol, setPol] = useState<Policy>({ flip: false, shift: 1, rot: 12, noise: 0.1, cutout: false });
  const [seed, setSeed] = useState(4);

  const src = IMAGES[key].img;
  const batch = useMemo(() => {
    const rng = mulberry32(seed * 101 + 7);
    return Array.from({ length: 8 }, () => {
      const a = randomAug(rng, pol);
      return { a, img: applyAug(src, a, rng) };
    });
  }, [seed, pol, src]);

  const bad = batch.filter((b) => labelAfter(key, b.a.flip).ok !== "same").length;

  return (
    <Figure
      title="Data augmentation: new training examples for free"
      caption={
        <>
          Each epoch the network sees a freshly transformed copy of every image, so it cannot easily learn exact pixels by heart. Choose the changes with the controls,
          press <strong>New batch</strong> a few times, and then turn on horizontal flips for the digit and the arrow: an augmentation is only safe if it
          keeps the label true.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Training image"
            value={key}
            onChange={setKey}
            options={(Object.keys(IMAGES) as ImgKey[]).map((k) => ({ value: k, label: IMAGES[k].name }))}
          />
          <ControlGrid cols={3}>
            <Slider label="Max shift (pixels)" value={pol.shift} min={0} max={3} step={1} onChange={(v) => setPol({ ...pol, shift: v })} />
            <Slider label="Max rotation (°)" value={pol.rot} min={0} max={30} step={1} onChange={(v) => setPol({ ...pol, rot: v })} />
            <Slider label="Noise σ" value={pol.noise} min={0} max={0.4} step={0.02} onChange={(v) => setPol({ ...pol, noise: v })} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Random horizontal flip (p = 0.5)" checked={pol.flip} onChange={(v) => setPol({ ...pol, flip: v })} />
            <Toggle label="Cutout (erase a 4×4 patch)" checked={pol.cutout} onChange={(v) => setPol({ ...pol, cutout: v })} />
            <div className="flex-1" />
            <Button onClick={() => setSeed(seed + 1)} variant="primary">
              New batch
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {bad > 0
          ? `${bad} of 8 augmented images now carry the wrong label. ${
              key === "digit" ? "A mirrored 7 isn't a digit at all." : "A mirrored right-arrow is a left-arrow."
            } The network would learn from wrong answers: switch flips off.`
          : key === "shirt" && pol.flip
            ? "Flips are safe here: a mirrored T-shirt is still a T-shirt. That is why random horizontal flips are standard for natural images."
            : "All 8 variants keep their label. Same class, different pixels: the network has to learn the shape, not the exact pixel positions."}
      </Narration>
      <div className="mt-4 grid items-start gap-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <div className="mx-auto w-36">
          <PixelImage data={src} size={12} label={`original · label “${IMAGES[key].label}”`} />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {batch.map((b, i) => {
            const lab = labelAfter(key, b.a.flip);
            return (
              <div key={`${seed}-${i}`} className="pi-pop">
                <PixelImage data={b.img} size={12} />
                <div
                  className={`mt-1 truncate text-center font-mono text-[10.5px] ${
                    lab.ok === "same" ? "text-zinc-500" : "font-semibold text-rose-600"
                  }`}
                >
                  {lab.ok === "same" ? `✓ ${lab.text}` : `✗ ${lab.text}`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Figure>
  );
}
