"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { Dot, FnPath, Plot, Polyline } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import {
  DOMAIN,
  HeatImage,
  accuracy,
  forward,
  initMLP,
  layoutOf,
  lossOf,
  makeDataset,
  newTrainer,
  nodePositions,
  probGrid,
  probImage,
  sci,
  trainAdam,
  weightAt,
  biasAt,
  type ActName,
  type DatasetName,
  type MLP,
  type Trainer,
} from "./_shared-a";

const f2 = (v: number) => v.toFixed(2).replace("-", "−");
const f3 = (v: number) => v.toFixed(3).replace("-", "−");
const sub = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷"];

// ------------------------------------------------------------------
// 1. Playground
// ------------------------------------------------------------------

type Cfg = { data: DatasetName; units: number; layers: number; act: ActName };

function build(cfg: Cfg): Trainer {
  const sizes = [2, ...Array.from({ length: cfg.layers }, () => cfg.units), 1];
  return newTrainer(initMLP(sizes, cfg.act, 21));
}

export function NetPlayground() {
  const [cfg, setCfg] = useState<Cfg>({ data: "circles", units: 6, layers: 2, act: "tanh" });
  const [tr, setTr] = useState<Trainer>(() => build({ data: "circles", units: 6, layers: 2, act: "tanh" }));
  const [lr, setLr] = useState(0.03);
  const [running, setRunning] = useState(false);

  const ds = useMemo(() => makeDataset(cfg.data, 7, 200, 0.06), [cfg.data]);

  const apply = (next: Cfg) => {
    setCfg(next);
    setTr(build(next));
    setRunning(false);
  };

  useAnimationFrame(running, () => {
    setTr((t) => trainAdam(t, ds.X, ds.Y, { lr, steps: 3 }));
  });

  const url = useMemo(() => probImage(probGrid(tr.net, 40), 40), [tr]);
  const loss = useMemo(() => lossOf(tr.net, ds.X, ds.Y), [tr, ds]);
  const acc = useMemo(() => accuracy(tr.net, ds.X, ds.Y), [tr, ds]);
  const first = tr.losses.length ? tr.losses[0][1] : 0.8;
  const xmax = Math.max(200, tr.epoch);

  return (
    <Figure
      title="Train a small network"
      caption="Pick a dataset and press Train. The dots are two groups, blue and orange. The background colour is the network's current guess. Try 1 neuron per layer on Circles, then add more."
      layout="side"
      controls={
        <>
          <Segmented
            label="Dataset"
            value={cfg.data}
            onChange={(v) => apply({ ...cfg, data: v as DatasetName })}
            options={[
              { value: "circles", label: "Circles" },
              { value: "xor", label: "XOR" },
              { value: "spiral", label: "Spiral" },
              { value: "gauss", label: "Blobs" },
            ]}
          />
          <Segmented
            label="Activation"
            value={cfg.act}
            onChange={(v) => apply({ ...cfg, act: v as ActName })}
            options={[
              { value: "tanh", label: "tanh" },
              { value: "relu", label: "ReLU" },
              { value: "linear", label: "None" },
            ]}
          />
          <ControlGrid cols={3} className="lg:grid-cols-1">
            <Slider label="Hidden layers" value={cfg.layers} onChange={(v) => apply({ ...cfg, layers: v })} min={1} max={3} step={1} />
            <Slider label="Neurons / layer" value={cfg.units} onChange={(v) => apply({ ...cfg, units: v })} min={1} max={10} step={1} />
            <Slider label="Learning rate" value={lr} onChange={setLr} min={0.003} max={0.3} step={0.001} format={(v) => v.toFixed(3)} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setRunning((r) => !r)}>{running ? "Pause" : "Train"}</Button>
            <Button variant="secondary" onClick={() => setTr((t) => trainAdam(t, ds.X, ds.Y, { lr, steps: 1 }))} disabled={running}>
              Step
            </Button>
            <Button variant="ghost" onClick={() => apply(cfg)}>
              Reset
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-3">
        <Plot x={DOMAIN} y={DOMAIN} width={420} height={420} equal axes="frame" ariaLabel="The network's coloured guess for every spot, with the training dots on top">
          {(s) => (
            <>
              <HeatImage s={s} href={url} />
              {ds.X.map((p, i) => (
                <Dot key={i} s={s} x={p[0]} y={p[1]} r={3.2} color={ds.Y[i] > 0.5 ? C.blue : C.orange} />
              ))}
            </>
          )}
        </Plot>
        <Readouts cols={4}>
          <Readout label="Epoch" value={tr.epoch} />
          <Readout label="Loss" value={sci(loss, 2)} />
          <Readout label="Accuracy" value={`${(acc * 100).toFixed(0)}%`} color={acc > 0.95 ? C.green : undefined} />
          <Readout label="Parameters" value={tr.net.params.length} />
        </Readouts>
        <Plot
          x={[0, xmax]}
          y={[0, Math.max(0.8, first) * 1.05]}
          width={420}
          height={170}
          axes="frame"
          xLabel="epoch"
          yLabel="loss"
          ariaLabel="How the loss (how wrong the network is) changes during training"
        >
          {(s) => <>{tr.losses.length > 1 && <Polyline s={s} points={tr.losses} color={C.violet} />}</>}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Forward pass step-through
// ------------------------------------------------------------------

const FP_SIZES = [2, 3, 2, 1];

function roundedNet(): MLP {
  const n = initMLP(FP_SIZES, "relu", 11);
  for (let i = 0; i < n.params.length; i++) n.params[i] = Math.round(n.params[i] * 100) / 100;
  return n;
}

export function ForwardPassSteps() {
  const net = useMemo(() => roundedNet(), []);
  const lay = useMemo(() => layoutOf(net.sizes), [net]);
  const [x1, setX1] = useState(0.8);
  const [x2, setX2] = useState(-0.5);
  const st = useStepper(FP_SIZES.length, { interval: 1400 });
  const fw = useMemo(() => forward(net, [x1, x2], lay), [net, x1, x2, lay]);

  const W = 600;
  const H = 270;
  const pos = nodePositions(FP_SIZES, W, H, 90, 60, 68);
  const step = st.i; // 0 = input, k = layer k computed
  const shapes = ["W¹ is 3×2, b¹ has 3", "W² is 2×3, b² has 2", "W³ is 1×2, b³ has 1"];
  const names = ["input a⁰", "hidden a¹", "hidden a²", "output ŷ"];
  const dims = ["(2 numbers)", "(3 numbers)", "(2 numbers)", "(1 number)"];

  const rows: { expr: string; z: number; a: number }[] = [];
  if (step >= 1) {
    const l = step - 1;
    const nIn = FP_SIZES[l];
    for (let i = 0; i < FP_SIZES[l + 1]; i++) {
      const terms = Array.from({ length: nIn }, (_, j) => `${f2(weightAt(net, lay, l, i, j))}·${f3(fw.post[l][j])}`);
      rows.push({ expr: `${terms.join(" + ")} + ${f2(biasAt(net, lay, l, i))}`, z: fw.pre[l][i], a: fw.post[l + 1][i] });
    }
  }
  const isOut = step === FP_SIZES.length - 1;

  return (
    <Figure
      title="From inputs to answer, one layer at a time"
      caption="Each layer multiplies by its weights, adds its biases, then applies an activation. Press the step buttons to move forward. Move the x₁ and x₂ sliders and watch the later numbers. Blue lines are positive weights, red lines negative."
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="x₁" value={x1} onChange={setX1} min={-1.5} max={1.5} step={0.1} format={(v) => v.toFixed(1)} />
            <Slider label="x₂" value={x2} onChange={setX2} min={-1.5} max={1.5} step={0.1} format={(v) => v.toFixed(1)} />
          </ControlGrid>
          <StepControls stepper={st} />
        </>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A network with 2 inputs, hidden layers of 3 and 2 neurons, and 1 output, computed step by step" className="block h-auto w-full select-none">
        {FP_SIZES.slice(0, -1).map((nIn, l) =>
          Array.from({ length: FP_SIZES[l + 1] * nIn }, (_, k) => {
            const to = Math.floor(k / nIn);
            const from = k % nIn;
            const w = weightAt(net, lay, l, to, from);
            const active = step === l + 1;
            const done = step > l + 1;
            return (
              <line
                key={`e${l}-${k}`}
                x1={pos[l][from][0] + 20}
                y1={pos[l][from][1]}
                x2={pos[l + 1][to][0] - 20}
                y2={pos[l + 1][to][1]}
                stroke={w >= 0 ? C.blue : C.red}
                strokeWidth={0.6 + 2.4 * Math.min(1, Math.abs(w) / 1.5)}
                strokeOpacity={active ? 0.95 : done ? 0.35 : 0.15}
                strokeDasharray={active ? "6 4" : undefined}
              >
                <title>{`w = ${f2(w)}`}</title>
              </line>
            );
          }),
        )}
        {pos.map((col, l) =>
          col.map(([x, y], i) => {
            const shown = l <= step;
            const v = l === 0 ? fw.post[0][i] : fw.post[l][i];
            const cur = l === step;
            return (
              <g key={`n${l}-${i}`}>
                <circle cx={x} cy={y} r={20} fill={shown ? "#fff" : C.panel} stroke={cur ? C.violet : C.faint} strokeWidth={cur ? 2.5 : 1} />
                <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={shown ? C.text : C.faint}>
                  {shown ? f2(v) : "·"}
                </text>
              </g>
            );
          }),
        )}
        {shapes.map((t, l) => (
          <text key={`s${l}`} x={(pos[l][0][0] + pos[l + 1][0][0]) / 2} y={16} textAnchor="middle" fontSize={10.5} fill={step === l + 1 ? C.violet : C.muted} fontWeight={step === l + 1 ? 700 : 400}>
            {t}
          </text>
        ))}
        {names.map((t, l) => (
          <text key={`c${l}`} x={pos[l][0][0]} y={H - 8} textAnchor="middle" fontSize={10.5} fill={C.muted}>
            {`${t} ${dims[l]}`}
          </text>
        ))}
      </svg>
      <Narration>
        {step === 0 ? (
          <>The inputs <b>a⁰ = (x₁, x₂)</b> are a list of 2 numbers. Nothing has been calculated yet.</>
        ) : (
          <div className="space-y-1">
            <div>
              <b>
                z{sub[step]} = W{sub[step]}·a{sub[step - 1]} + b{sub[step]}
              </b>
              , then <b>a{sub[step]} = {isOut ? "σ(z)" : "ReLU(z)"}</b>. Sizes: a {FP_SIZES[step]}×{FP_SIZES[step - 1]} weight grid times {FP_SIZES[step - 1]} numbers, plus {FP_SIZES[step]} {isOut ? "bias" : "biases"}, gives {FP_SIZES[step]} {isOut ? "number" : "numbers"}.{isOut ? " σ is the sigmoid: it squashes z into 0 to 1." : ""}
            </div>
            {rows.map((r, i) => (
              <div key={i} className="font-mono text-xs">
                neuron {i + 1}: {r.expr} ≈ {f3(r.z)} → {isOut ? `σ = ${f3(r.a)}` : `max(0, z) = ${f3(r.a)}`}
              </div>
            ))}
            {isOut && <div>The network’s chance for class 1 is <b>{f3(fw.post[3][0])}</b>. That is the whole forward pass: three matrix multiplications, each with biases and an activation.</div>}
          </div>
        )}
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Universal approximation with ReLU hinges
// ------------------------------------------------------------------

type TargetName = "sine" | "wiggle" | "step" | "bump";
const TARGETS: Record<TargetName, (x: number) => number> = {
  sine: (x) => Math.sin(2 * Math.PI * x),
  wiggle: (x) => 0.75 * Math.sin(2 * Math.PI * x) + 0.4 * Math.sin(6 * Math.PI * x),
  step: (x) => Math.tanh(14 * (x - 0.5)),
  bump: (x) => 1.3 * Math.exp(-(((x - 0.5) / 0.1) ** 2)) - 0.3,
};

export function HingeApproximation() {
  const [n, setN] = useState(4);
  const [target, setTarget] = useState<TargetName>("sine");
  const [showHinges, setShowHinges] = useState(true);
  const f = TARGETS[target];

  const model = useMemo(() => {
    const knots = Array.from({ length: n + 1 }, (_, k) => k / n);
    const ys = knots.map(f);
    const slopes = Array.from({ length: n }, (_, k) => (ys[k + 1] - ys[k]) * n);
    const c = slopes.map((sl, k) => (k === 0 ? sl : sl - slopes[k - 1]));
    const t = knots.slice(0, n);
    const g = (x: number) => {
      let acc = ys[0];
      for (let k = 0; k < n; k++) acc += c[k] * Math.max(0, x - t[k]);
      return acc;
    };
    let maxErr = 0;
    let sse = 0;
    const M = 400;
    for (let i = 0; i <= M; i++) {
      const x = i / M;
      const e = Math.abs(g(x) - f(x));
      maxErr = Math.max(maxErr, e);
      sse += e * e;
    }
    return { c, t, g, y0: ys[0], maxErr, mse: sse / (M + 1) };
  }, [n, f]);

  return (
    <Figure
      title="Build a curve from bent pieces (ReLU hinges)"
      caption="One hidden layer computes f(x) = b + Σ cₖ·ReLU(x − tₖ). Each neuron adds one bend. Choose a target curve and add neurons: the fit usually gets closer."
      controls={
        <>
          <Segmented
            label="Target curve"
            value={target}
            onChange={(v) => setTarget(v as TargetName)}
            options={[
              { value: "sine", label: "Sine" },
              { value: "wiggle", label: "Wiggly" },
              { value: "step", label: "Step" },
              { value: "bump", label: "Bump" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="Hidden neurons" value={n} onChange={setN} min={1} max={30} step={1} />
            <Toggle label="Show each hinge" checked={showHinges} onChange={setShowHinges} />
          </ControlGrid>
        </>
      }
    >
      <Plot x={[0, 1]} y={[-1.8, 1.8]} width={560} height={320} axes="frame" xLabel="x" yLabel="f(x)" ariaLabel="The target curve and the copy built from ReLU hinges">
        {(s) => (
          <>
            {showHinges &&
              model.t.map((tk, k) => (
                <FnPath key={k} s={s} f={(x) => model.y0 + model.c[k] * Math.max(0, x - tk)} from={0} to={1} color={C.faint} width={1} dash="3 3" />
              ))}
            <FnPath s={s} f={f} from={0} to={1} color={C.orange} width={2.5} />
            <FnPath s={s} f={model.g} from={0} to={1} color={C.blue} width={2.5} />
            {model.t.map((tk, k) => (
              <Dot key={`d${k}`} s={s} x={tk} y={model.g(tk)} r={3.5} color={C.blue} />
            ))}
          </>
        )}
      </Plot>
      <div className="mt-2 flex gap-4 text-xs text-[color:var(--muted,#555)]">
        <span style={{ color: C.orange }}>target</span>
        <span style={{ color: C.blue }}>network output</span>
        <span>dashed: each neuron&apos;s hinge (raised or lowered by the starting height b)</span>
      </div>
      <Readouts cols={4}>
        <Readout label="Hidden neurons" value={n} />
        <Readout label="Parameters" value={3 * n + 1} sub="3 per neuron, plus 1 output bias" />
        <Readout label="Biggest gap" value={model.maxErr.toFixed(3)} color={model.maxErr < 0.05 ? C.green : undefined} />
        <Readout label="Mean squared gap" value={sci(model.mse, 2)} />
      </Readouts>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Parameter counter
// ------------------------------------------------------------------

export function ParamCounter() {
  const [din, setDin] = useState(784);
  const [width, setWidth] = useState(128);
  const [depth, setDepth] = useState(2);
  const [dout, setDout] = useState(10);

  const sizes = [din, ...Array.from({ length: depth }, () => width), dout];
  const rows = sizes.slice(0, -1).map((a, l) => ({ l: l + 1, a, b: sizes[l + 1], w: a * sizes[l + 1], bias: sizes[l + 1] }));
  const total = rows.reduce((acc, r) => acc + r.w + r.bias, 0);
  // Width of a single hidden layer with the same budget: h(din + 1 + dout) + dout = total
  const single = Math.max(0, Math.round((total - dout) / (din + 1 + dout)));

  return (
    <Figure
      title="Count the parameters"
      caption="A Linear(in, out) layer has in × out weights and out biases. Change the sizes and see which layer holds most of them."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Input features" value={din} onChange={setDin} min={2} max={1024} step={1} />
          <Slider label="Hidden width" value={width} onChange={setWidth} min={1} max={512} step={1} />
          <Slider label="Hidden layers" value={depth} onChange={setDepth} min={1} max={8} step={1} />
          <Slider label="Outputs" value={dout} onChange={setDout} min={1} max={20} step={1} />
        </ControlGrid>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-[color:var(--muted,#555)]">
              <th className="py-1 pr-3">Layer</th>
              <th className="pr-3">Shape of W</th>
              <th className="pr-3">Weights</th>
              <th className="pr-3">Biases</th>
              <th>Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.l} className="border-t border-black/10">
                <td className="py-1 pr-3 font-mono">Linear({r.a}, {r.b})</td>
                <td className="pr-3 font-mono">{r.b}×{r.a}</td>
                <td className="pr-3 font-mono">{r.w.toLocaleString("en-US")}</td>
                <td className="pr-3 font-mono">{r.bias.toLocaleString("en-US")}</td>
                <td>
                  <div className="h-2 rounded bg-black/10" style={{ width: 90 }}>
                    <div className="h-2 rounded" style={{ width: `${((100 * (r.w + r.bias)) / total).toFixed(1)}%`, backgroundColor: C.violet }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Readouts cols={3}>
        <Readout label="Total parameters" value={total.toLocaleString("en-US")} color={C.violet} />
        <Readout label="Layers with weights" value={rows.length} />
        <Readout label="Same budget, 1 hidden layer" value={`width ≈ ${single.toLocaleString("en-US")}`} sub="same parameter count, but not the same abilities" />
      </Readouts>
    </Figure>
  );
}
