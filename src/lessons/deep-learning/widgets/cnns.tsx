"use client";

import { useMemo, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { MatrixView } from "@/components/viz/matrix";
import { Legend } from "@/components/viz/plot";
import { C, diverging, mix } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { PixelImage, compact, grayInk, signedColor, bytes } from "./_shared-b";

type Grid = number[][];

function fromRows(rows: string[]): Grid {
  return rows.map((r) => r.split("").map((ch) => (ch === "#" ? 1 : 0)));
}

// A 12×12 "4": vertical strokes, a horizontal bar, and a long right stroke.
const DIGIT: Grid = fromRows([
  "............",
  ".##....##...",
  ".##....##...",
  ".##....##...",
  ".##....##...",
  ".##########.",
  ".##########.",
  ".......##...",
  ".......##...",
  ".......##...",
  ".......##...",
  "............",
]);
const N = 12;

// ------------------------------------------------------------------
// 1. Convolution lab: slide a kernel, see products, fill the feature map.
// ------------------------------------------------------------------

type PresetKey = "vedge" | "hedge" | "blur" | "sharpen" | "identity";
const PRESETS: Record<PresetKey, { name: string; k: Grid; div: number; note: string }> = {
  vedge: {
    name: "Vertical edge",
    k: [
      [1, 0, -1],
      [2, 0, -2],
      [1, 0, -1],
    ],
    div: 1,
    note: "Left column minus right column (called Sobel-x): positive where ink turns to white paper, negative where paper turns to ink. Flat areas give 0 because the weights add to 0.",
  },
  hedge: {
    name: "Horizontal edge",
    k: [
      [1, 2, 1],
      [0, 0, 0],
      [-1, -2, -1],
    ],
    div: 1,
    note: "Top row minus bottom row (called Sobel-y): it responds to the top and bottom borders of flat strokes, and ignores the sides of upright ones.",
  },
  blur: {
    name: "Blur",
    k: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    div: 9,
    note: "Blur: each output is the average of a 3×3 window. The weights add to 1, so a flat area stays the same.",
  },
  sharpen: {
    name: "Sharpen",
    k: [
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ],
    div: 1,
    note: "Sharpen: 5 × the middle pixel minus its 4 neighbours. It makes a pixel stand out more from what is around it.",
  },
  identity: {
    name: "Identity",
    k: [
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ],
    div: 1,
    note: "Only the middle weight is 1, so each output copies the pixel in the middle of its window.",
  },
};

function pad(img: Grid, p: number): Grid {
  const n = img.length + 2 * p;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => img[i - p]?.[j - p] ?? 0));
}

const outSize = (n: number, k: number, p: number, s: number) => Math.floor((n + 2 * p - k) / s) + 1;

export function ConvolutionLab() {
  const [preset, setPreset] = useState<PresetKey | "custom">("vedge");
  const [kernel, setKernel] = useState<Grid>(PRESETS.vedge.k);
  const [div, setDiv] = useState(1);
  const [p, setP] = useState(0);
  const [s, setS] = useState(1);
  const [relu, setRelu] = useState(false);

  const K = 3;
  const padded = useMemo(() => pad(DIGIT, p), [p]);
  const out = outSize(N, K, p, s);
  const full = useMemo(() => {
    const o: Grid = [];
    for (let a = 0; a < out; a++) {
      const row: number[] = [];
      for (let b = 0; b < out; b++) {
        let acc = 0;
        for (let u = 0; u < K; u++) for (let v = 0; v < K; v++) acc += padded[a * s + u][b * s + v] * kernel[u][v];
        row.push(acc / div);
      }
      o.push(row);
    }
    return o;
  }, [padded, kernel, div, out, s]);
  const shown = relu ? full.map((r) => r.map((v) => Math.max(0, v))) : full;
  const maxAbs = Math.max(1e-9, ...shown.flat().map(Math.abs));

  const st = useStepper(out * out, { interval: 140 });
  const a = Math.floor(st.i / out);
  const b = st.i % out;
  const products = kernel.map((row, u) => row.map((w, v) => padded[a * s + u][b * s + v] * w));
  const rawSum = products.flat().reduce((x, y) => x + y, 0);
  const NP = N + 2 * p;
  const reach = (out - 1) * s + K; // padded rows/cols actually visited

  function choose(k: PresetKey) {
    setPreset(k);
    setKernel(PRESETS[k].k.map((r) => r.slice()));
    setDiv(PRESETS[k].div);
  }
  function edit(u: number, v: number, val: number) {
    if (!Number.isFinite(val)) return;
    const next = kernel.map((r) => r.slice());
    next[u][v] = Math.max(-9, Math.min(9, Math.round(val)));
    setKernel(next);
    setPreset("custom");
  }

  const val = shown[a][b];
  const skipped = reach < NP;
  const note = preset === "custom" ? "Your own filter. Try to find slanted edges: −1 on one side of a diagonal, +1 on the other side, 0 on the diagonal itself." : PRESETS[preset].note;

  return (
    <Figure
      title="Slide a filter over an image"
      caption={
        <>
          The orange window shows where the filter (kernel) sits. Each output is made by multiplying the nine pixels by the nine weights and adding. Press{" "}
          <strong>Play</strong>, then switch filters: the same picture gives very different feature maps. Type in any filter cell to make your own.
          Padding adds a border of zeros (blue). Stride makes the filter jump.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Filter"
            value={preset}
            onChange={(k) => (k === "custom" ? setPreset("custom") : choose(k))}
            size="sm"
            options={[
              ...(Object.keys(PRESETS) as PresetKey[]).map((k) => ({ value: k as PresetKey | "custom", label: PRESETS[k].name })),
              { value: "custom", label: "Custom" },
            ]}
          />
          <ControlGrid cols={3}>
            <Slider
              label="Padding p"
              value={p}
              min={0}
              max={2}
              step={1}
              onChange={(v) => {
                setP(v);
                st.reset();
              }}
            />
            <Slider
              label="Stride s"
              value={s}
              min={1}
              max={3}
              step={1}
              onChange={(v) => {
                setS(v);
                st.reset();
              }}
            />
            <div className="flex items-end">
              <Toggle label="Apply ReLU to the output" checked={relu} onChange={setRelu} />
            </div>
          </ControlGrid>
          <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13.5px] text-zinc-700">
            <span className="font-medium text-zinc-500">Output size </span>
            <span className="font-mono">
              ⌊(n + 2p − k) / s⌋ + 1 = ⌊({N} + {2 * p} − {K}) / {s}⌋ + 1 = ⌊{fmt((N + 2 * p - K) / s, 2, true)}⌋ + 1 ={" "}
              <strong className="text-zinc-900">{out}</strong>
            </span>
            <span className="text-zinc-500">
              {" "}
              → {out}×{out} feature map{p === 1 && s === 1 ? " (\"same\" padding: size preserved)" : ""}
            </span>
            {skipped && (
              <span className="mt-1 block text-[12.5px] text-rose-700">
                Rounding down leaves pixels out: the filter never reaches the last {NP - reach} row(s) and column(s) of the padded input (red outline). Those
                pixels are ignored.
              </span>
            )}
          </div>
          <StepControls stepper={st} label={`Output pixel (${a}, ${b}) · ${st.i + 1} of ${out * out}`} />
          <div className="flex justify-end">
            <Button size="sm" onClick={() => st.set(out * out - 1)}>
              Fill the whole map
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{note}</Narration>
      <div className="mt-4 grid items-start gap-5 md:grid-cols-[minmax(0,1.1fr)_auto_minmax(0,1fr)]">
        <div>
          <PixelImage
            data={padded}
            size={10}
            color={(v, i, j) => (i < p || j < p || i >= p + N || j >= p + N ? "#dbeafe" : grayInk(v))}
            outline={(i, j) => (i >= reach || j >= reach ? C.red : undefined)}
            box={{ r: a * s, c: b * s, h: K, w: K }}
            label={`input ${N}×${N}${p ? ` + padding → ${NP}×${NP}` : ""}`}
          />
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-col items-center">
            <div className="mb-1 text-xs font-medium text-zinc-500">filter {div !== 1 ? `(÷ ${div})` : ""}</div>
            <div className="grid grid-cols-3 gap-1">
              {kernel.map((row, u) =>
                row.map((w, v) => (
                  <input
                    key={`${u}-${v}`}
                    type="number"
                    min={-9}
                    max={9}
                    step={1}
                    value={w}
                    aria-label={`Filter weight row ${u + 1} column ${v + 1}`}
                    onChange={(e) => edit(u, v, Number(e.target.value))}
                    className="h-9 w-11 rounded-md border border-zinc-200 text-center font-mono text-sm tabular-nums focus:border-indigo-400 focus:outline-none"
                    style={{ background: signedColor(w, 5), color: Math.abs(w) > 3 ? "#ffffff" : C.ink }}
                  />
                )),
              )}
            </div>
            {preset === "custom" && (
              <label className="mt-1.5 flex items-center gap-1.5 text-xs text-zinc-500">
                divide by
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={div}
                  onChange={(e) => setDiv(Math.max(1, Math.min(16, Math.round(Number(e.target.value) || 1))))}
                  className="h-7 w-12 rounded-md border border-zinc-200 text-center font-mono text-xs"
                />
              </label>
            )}
          </div>
          <MatrixView
            data={products}
            size="sm"
            format={(x) => fmt(x, 0)}
            cellStyle={(u, v) => ({ bg: products[u][v] === 0 ? "#f4f4f5" : diverging(products[u][v] / 4) })}
            label="window × filter"
          />
          <div className="rounded-lg bg-zinc-50 px-3 py-1.5 text-center font-mono text-[12.5px] text-zinc-700 ring-1 ring-zinc-200">
            Σ = {fmt(rawSum, 0)}
            {div !== 1 ? ` ÷ ${div} = ${fmt(rawSum / div, 2)}` : ""}
            {relu ? ` → ReLU ${fmt(val, 2)}` : ""}
          </div>
        </div>
        <div>
          <PixelImage
            data={shown}
            size={10}
            color={(v) => signedColor(v, maxAbs)}
            dim={(i, j) => i * out + j > st.i}
            outline={(i, j) => (i === a && j === b ? C.orange : undefined)}
            label={`feature map ${out}×${out}`}
          />
          <Legend
            className="mt-2 justify-center"
            items={[
              { label: "negative", color: diverging(-0.8), shape: "box" },
              { label: "zero", color: diverging(0), shape: "box" },
              { label: "positive", color: diverging(0.8), shape: "box" },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Pooling: max vs average, forward and backward.
// ------------------------------------------------------------------

const FMAP: Grid = [
  [1, 3, 2, 0, 1, 4],
  [5, 6, 1, 2, 0, 2],
  [0, 2, 7, 1, 3, 1],
  [1, 0, 3, 8, 2, 0],
  [4, 1, 0, 2, 9, 3],
  [2, 3, 1, 0, 5, 6],
];
const UPSTREAM: Grid = [
  [0.5, -1, 2],
  [1, 0.3, -0.7],
  [1.5, 0.2, -2],
];

function pool(m: Grid, kind: "max" | "avg") {
  const out: Grid = [];
  const arg: [number, number][][] = [];
  for (let a = 0; a < 3; a++) {
    const row: number[] = [];
    const arow: [number, number][] = [];
    for (let b = 0; b < 3; b++) {
      const cells: [number, number, number][] = [];
      for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) cells.push([m[2 * a + u][2 * b + v], 2 * a + u, 2 * b + v]);
      // First maximum in row-major order (PyTorch's tie-break).
      const best = cells.reduce((x, y) => (y[0] > x[0] ? y : x));
      row.push(kind === "max" ? best[0] : cells.reduce((acc, c) => acc + c[0], 0) / 4);
      arow.push([best[1], best[2]]);
    }
    out.push(row);
    arg.push(arow);
  }
  return { out, arg };
}

const WINDOW_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet, C.red, "#0e7490"];

export function PoolingLab() {
  const [kind, setKind] = useState<"max" | "avg">("max");
  const [backward, setBackward] = useState(false);
  const [shift, setShift] = useState(false);
  const st = useStepper(9, { interval: 800 });

  const m = useMemo(() => (shift ? FMAP.map((r) => [0, ...r.slice(0, 5)]) : FMAP), [shift]);
  const { out, arg } = useMemo(() => pool(m, kind), [m, kind]);
  const base = useMemo(() => pool(FMAP, kind).out, [kind]);
  const same = out.flat().filter((v, i) => v === base.flat()[i]).length;
  const a = Math.floor(st.i / 3);
  const b = st.i % 3;

  const grad: Grid = FMAP.map((r, i) =>
    r.map((_, j) => {
      const wa = Math.floor(i / 2);
      const wb = Math.floor(j / 2);
      const g = UPSTREAM[wa][wb];
      if (kind === "avg") return g / 4;
      const [ai, aj] = arg[wa][wb];
      return ai === i && aj === j ? g : 0;
    }),
  );

  const win = (i: number, j: number) => Math.floor(i / 2) * 3 + Math.floor(j / 2);
  const cellsNow = [0, 1].flatMap((u) => [0, 1].map((v) => m[2 * a + u][2 * b + v]));

  return (
    <Figure
      title="Pooling: keep one number from each window"
      caption={
        <>
          A 2×2 window moving 2 steps cuts the 6×6 feature map into nine blocks and keeps the largest value (or the average) of each. Step through the
          windows. Then show the <strong>backward pass</strong> used in training: with max pooling, the whole gradient goes back to the winning input.
          Shift the input by one pixel to see how many outputs stay the same.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Segmented
              label="Pooling"
              value={kind}
              onChange={setKind}
              options={[
                { value: "max", label: "Max pooling" },
                { value: "avg", label: "Average pooling" },
              ]}
            />
            <Toggle label="Show backward pass" checked={backward} onChange={setBackward} />
            <Toggle label="Shift input 1 px right" checked={shift} onChange={setShift} />
          </div>
          <StepControls stepper={st} label={`Window ${st.i + 1} of 9`} />
        </div>
      }
    >
      <Narration>
        {backward
          ? kind === "max"
            ? "Backward: each gradient coming from the next layer goes to the one input that was largest in its window. The other three inputs get exactly 0."
            : "Backward: average pooling shares each gradient g equally, g/4 to every input in its window."
          : shift
            ? `Input shifted one pixel right. ${same} of 9 ${kind === "max" ? "max" : "average"}-pooled outputs are unchanged: pooling hides only some of a small shift.`
            : `Window (${a}, ${b}) covers [${cellsNow.join(", ")}] → ${kind === "max" ? `max = ${fmt(out[a][b], 0)}` : `mean = ${fmt(out[a][b], 2)}`}. The output is 3×3: a quarter as many numbers, and nothing to learn.`}
      </Narration>
      <div className="mt-4 grid items-center gap-6 sm:grid-cols-[auto_auto_auto] sm:justify-center">
        <div className="flex flex-col items-center">
          <div className="mb-1 text-xs font-medium text-zinc-500">{backward ? "gradient reaching the input" : "input feature map 6×6"}</div>
          <MatrixView
            data={backward ? grad : m}
            size="md"
            brackets={false}
            format={(v) => (backward ? (v === 0 ? "0" : fmt(v, kind === "avg" ? 3 : 1, true)) : fmt(v, 0))}
            cellStyle={(i, j) => {
              const w = win(i, j);
              const inWin = w === st.i;
              const isArg = kind === "max" && arg[Math.floor(i / 2)][Math.floor(j / 2)][0] === i && arg[Math.floor(i / 2)][Math.floor(j / 2)][1] === j;
              if (backward) {
                const g = grad[i][j];
                return { bg: g === 0 ? "#f4f4f5" : diverging(g / 2), bold: g !== 0 };
              }
              return {
                bg: mix("#ffffff", WINDOW_COLORS[w], w <= st.i ? 0.3 : 0.08),
                ring: inWin ? C.ink : undefined,
                bold: isArg && w <= st.i,
                color: isArg && w <= st.i ? C.ink : undefined,
              };
            }}
          />
        </div>
        <div className="text-center text-2xl text-zinc-400">{backward ? "←" : "→"}</div>
        <div className="flex flex-col items-center">
          <div className="mb-1 text-xs font-medium text-zinc-500">{backward ? "gradient from next layer 3×3" : `${kind} pooled 3×3`}</div>
          <MatrixView
            data={backward ? UPSTREAM : out.map((r, i) => r.map((v, j) => (i * 3 + j <= st.i ? v : "·")))}
            size="lg"
            brackets={false}
            format={(v) => (backward ? fmt(v, 1, true) : kind === "max" ? fmt(v, 0) : fmt(v, 2))}
            cellStyle={(i, j) => {
              const w = i * 3 + j;
              if (backward) return { bg: diverging(UPSTREAM[i][j] / 2) };
              const changed = shift && out[i][j] !== base[i][j];
              return {
                bg: mix("#ffffff", WINDOW_COLORS[w], w <= st.i ? 0.45 : 0.05),
                ring: w === st.i ? C.ink : changed ? C.red : undefined,
                bold: w === st.i,
              };
            }}
          />
          {shift && !backward && <div className="mt-1 text-[11px] text-rose-600">red ring = changed by the shift</div>}
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Receptive field growth (1D cross-section of a stack of layers).
// ------------------------------------------------------------------

type Layer = { name: string; k: number; s: number; d: number };
type Arch = "conv3" | "conv5" | "pool" | "dilated";

const ARCHS: Record<Arch, { name: string; layers: Layer[] }> = {
  conv3: { name: "3-wide convs", layers: Array.from({ length: 6 }, (_, i) => ({ name: `conv${i + 1} k3`, k: 3, s: 1, d: 1 })) },
  conv5: { name: "5-wide convs", layers: Array.from({ length: 6 }, (_, i) => ({ name: `conv${i + 1} k5`, k: 5, s: 1, d: 1 })) },
  pool: {
    name: "conv + 2× pool",
    layers: [
      { name: "conv k3", k: 3, s: 1, d: 1 },
      { name: "pool k2 s2", k: 2, s: 2, d: 1 },
      { name: "conv k3", k: 3, s: 1, d: 1 },
      { name: "pool k2 s2", k: 2, s: 2, d: 1 },
      { name: "conv k3", k: 3, s: 1, d: 1 },
      { name: "pool k2 s2", k: 2, s: 2, d: 1 },
    ],
  },
  dilated: {
    name: "dilated 1, 2, 4, 8",
    layers: [1, 2, 4, 8].map((d) => ({ name: `conv k3 d${d}`, k: 3, s: 1, d })),
  },
};

const RF_N = 48;

type LayerGeo = { n: number; jump: number; off: number };

function geometry(layers: readonly Layer[]): LayerGeo[] {
  const g: LayerGeo[] = [{ n: RF_N, jump: 1, off: 0 }];
  for (const L of layers) {
    const prev = g[g.length - 1];
    const n = Math.floor((prev.n - (L.k - 1) * L.d - 1) / L.s) + 1;
    g.push({ n, jump: prev.jump * L.s, off: prev.off + (((L.k - 1) * L.d) / 2) * prev.jump });
  }
  return g;
}

/** Indices at every layer that influence unit `top` of the last layer. */
function cone(layers: readonly Layer[], top: number): Set<number>[] {
  const sets: Set<number>[] = new Array(layers.length + 1);
  sets[layers.length] = new Set([top]);
  for (let l = layers.length; l >= 1; l--) {
    const L = layers[l - 1];
    const below = new Set<number>();
    for (const i of sets[l]) for (let j = 0; j < L.k; j++) below.add(i * L.s + j * L.d);
    sets[l - 1] = below;
  }
  return sets;
}

export function ReceptiveFieldLab() {
  const [arch, setArch] = useState<Arch>("conv3");
  const maxDepth = ARCHS[arch].layers.length;
  const [depthRaw, setDepth] = useState(3);
  const depth = Math.min(depthRaw, maxDepth);
  const layers = ARCHS[arch].layers.slice(0, depth);
  const geo = geometry(layers);
  const topN = geo[depth].n;
  const [pick, setPick] = useState<number | null>(null);
  const top = pick !== null && pick < topN ? pick : Math.floor((topN - 1) / 2);
  const sets = cone(layers, top);
  const inputSet = sets[0];
  const lo = Math.min(...inputSet);
  const hi = Math.max(...inputSet);
  const counted = hi - lo + 1;
  // Formula: r_l = r_{l-1} + (k_l - 1) * d_l * J_{l-1}
  const rf = layers.reduce((r, L, i) => r + (L.k - 1) * L.d * geo[i].jump, 1);

  const W = 640;
  const rowH = 44;
  const Hh = (depth + 1) * rowH + 26;
  const px = (pos: number) => 14 + ((pos + 0.5) * (W - 28)) / RF_N;
  const py = (l: number) => Hh - 22 - l * rowH;

  return (
    <Figure
      title="Receptive field: how much of the input one unit can see"
      caption={
        <>
          Each row of dots is a layer, with the input at the bottom. It shows one line of pixels, not a whole picture. Click any dot in the top row: the
          orange cone shows everything that can affect it. Add layers and compare the designs. A 3-wide layer adds 2 pixels while the stride is 1. A
          stride-2 pool doubles what every later layer adds. Doubling the dilation (gaps in the filter) makes the field grow very fast.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Design"
              value={arch}
              onChange={(v) => {
                setArch(v);
                setPick(null);
              }}
              size="sm"
              options={(Object.keys(ARCHS) as Arch[]).map((k) => ({ value: k, label: ARCHS[k].name }))}
            />
            <Slider
              label="Number of layers"
              value={depth}
              min={1}
              max={maxDepth}
              step={1}
              onChange={(v) => {
                setDepth(v);
                setPick(null);
              }}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Receptive field (formula)" value={`${rf} px`} color={C.orange} />
            <Readout label="Counted in the picture" value={`${counted} px`} />
            <Readout label="Jump (strides multiplied)" value={geo[depth].jump} />
            <Readout label="Units in top layer" value={topN} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        Field r = 1 + each layer’s (k − 1) × dilation × jump = 1 + Σ (kₗ − 1)·dₗ·Jₗ₋₁ = 1 + {layers.map((L, i) => `(${L.k}−1)·${L.d}·${geo[i].jump}`).join(" + ")} = {rf}. Here Jₗ₋₁ is all
        the strides below layer l multiplied together. On a picture the field is {rf}×{rf} pixels.
      </Narration>
      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${Hh}`} className="block h-auto w-full min-w-[34rem]" role="img" aria-label="Cone showing which inputs can affect one unit through a stack of layers">
          <rect x={px(lo) - 7} y={py(0) - 9} width={px(hi) - px(lo) + 14} height={18} rx={5} fill={C.orange} opacity={0.15} />
          {layers.map((L, li) => {
            const l = li + 1;
            return [...sets[l]].flatMap((i) =>
              Array.from({ length: L.k }, (_, j) => {
                const below = i * L.s + j * L.d;
                return (
                  <line
                    key={`${l}-${i}-${j}`}
                    x1={px(geo[l].off + i * geo[l].jump)}
                    y1={py(l)}
                    x2={px(geo[l - 1].off + below * geo[l - 1].jump)}
                    y2={py(l - 1)}
                    stroke={C.orange}
                    strokeOpacity={0.35}
                    strokeWidth={1}
                  />
                );
              }),
            );
          })}
          {geo.map((g, l) =>
            Array.from({ length: g.n }, (_, i) => {
              const on = sets[l].has(i);
              const isTop = l === depth;
              const cx = px(g.off + i * g.jump);
              return (
                <circle
                  key={`${l}-${i}`}
                  cx={cx}
                  cy={py(l)}
                  r={isTop && i === top ? 6.5 : 4.2}
                  fill={on ? (isTop ? C.ink : C.orange) : "#e4e4e7"}
                  stroke={isTop ? C.ink : "none"}
                  strokeWidth={isTop ? 1 : 0}
                  style={{ cursor: isTop ? "pointer" : undefined, transition: "fill 200ms" }}
                  onClick={isTop ? () => setPick(i) : undefined}
                >
                  {isTop && <title>{`Select top unit ${i}`}</title>}
                </circle>
              );
            }),
          )}
          {geo.map((_, l) => (
            <text key={`t${l}`} x={W - 4} y={py(l) - 9} textAnchor="end" fontSize={10.5} fill={C.muted}>
              {l === 0 ? `input (${RF_N} px)` : layers[l - 1].name}
            </text>
          ))}
          <text x={(px(lo) + px(hi)) / 2} y={Hh - 3} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.orange}>
            receptive field = {counted} px
          </text>
        </svg>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Channels, filters and parameter counts vs a dense layer.
// ------------------------------------------------------------------

const SIZES = [28, 32, 64, 128, 224];
const CINS = [1, 3, 16, 32, 64, 128, 256];
const COUTS = [8, 16, 32, 64, 128, 256, 512];
const KS = [1, 3, 5, 7];

/** An isometric box: front face at (x, y) with size w×h, extruded up-right by depth dd. */
function Box({ x, y, w, h, dd, fill, stroke = "#ffffff", opacity = 1 }: { x: number; y: number; w: number; h: number; dd: number; fill: string; stroke?: string; opacity?: number }) {
  const dx = dd * 0.7;
  const dy = -dd * 0.5;
  return (
    <g opacity={opacity}>
      <path d={`M${x},${y}L${x + dx},${y + dy}L${x + w + dx},${y + dy}L${x + w},${y}Z`} fill={mix(fill, "#ffffff", 0.35)} stroke={stroke} strokeWidth={0.8} />
      <path d={`M${x + w},${y}L${x + w + dx},${y + dy}L${x + w + dx},${y + h + dy}L${x + w},${y + h}Z`} fill={mix(fill, "#000000", 0.15)} stroke={stroke} strokeWidth={0.8} />
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={0.8} />
    </g>
  );
}

export function ChannelsAndParams() {
  const [si, setSi] = useState(4);
  const [ci, setCi] = useState(1);
  const [co, setCo] = useState(3);
  const [ki, setKi] = useState(1);
  const [filter, setFilter] = useState(0);

  const Hs = SIZES[si];
  const Cin = CINS[ci];
  const Cout = COUTS[co];
  const k = KS[ki];
  const conv = (k * k * Cin + 1) * Cout;
  const dense = Hs * Hs * Cin * Hs * Hs * Cout + Hs * Hs * Cout;
  const macs = Hs * Hs * k * k * Cin * Cout;
  const ratio = dense / conv;

  const slabsIn = Math.min(Cin, 6);
  const slabsOut = Math.min(Cout, 8);
  const shownFilter = Math.min(filter, slabsOut - 1);
  const logMax = Math.log10(dense) * 1.02;

  return (
    <Figure
      title="Channels, filters and why convolution is cheap"
      caption={
        <>
          A filter is a small k×k block that goes through <strong>all</strong> input channels and makes one output channel. So C_out filters make C_out
          channels. Click a filter to see which output slice it makes. Then compare its parameter count (numbers to learn) with a dense layer that has
          an output of the same size.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={4}>
            <Slider label="Image size H = W" value={si} min={0} max={SIZES.length - 1} step={1} onChange={setSi} format={(v) => `${SIZES[v]}`} />
            <Slider label="Input channels C_in" value={ci} min={0} max={CINS.length - 1} step={1} onChange={setCi} format={(v) => `${CINS[v]}`} />
            <Slider label="Filters C_out" value={co} min={0} max={COUTS.length - 1} step={1} onChange={setCo} format={(v) => `${COUTS[v]}`} />
            <Slider label="Filter size k" value={ki} min={0} max={KS.length - 1} step={1} onChange={setKi} format={(v) => `${KS[v]}×${KS[v]}`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Conv parameters" value={compact(conv)} color={C.blue} sub={`(${k}·${k}·${Cin} + 1)·${Cout}`} />
            <Readout label="Dense parameters" value={compact(dense)} color={C.orange} sub={`${bytes(dense * 4)} to store`} />
            <Readout label="Dense / conv" value={`${compact(ratio)}×`} />
            <Readout label="Conv multiply-adds" value={compact(macs)} sub="per image, same padding" />
          </Readouts>
        </div>
      }
    >
      <div className="grid items-center gap-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="min-w-0 overflow-x-auto">
          <svg viewBox="0 0 470 250" className="block h-auto w-full max-sm:min-w-[26rem]" role="img" aria-label="Input volume, filters and output volume">
            {/* input volume */}
            {/* channel 0 is in front; draw back to front so nearer slabs cover farther ones */}
            {Array.from({ length: slabsIn }, (_, r) => slabsIn - 1 - r).map((c) => (
              <Box key={`in${c}`} x={20 + c * 9} y={70 - c * 6} w={92} h={92} dd={7} fill={Cin === 3 ? [C.red, C.green, C.blue][c] : mix(C.aqua, "#ffffff", c * 0.08)} />
            ))}
            <Box x={42} y={94} w={(92 * k) / 9} h={(92 * k) / 9} dd={7 + ((slabsIn - 1) * 9) / 0.7} fill={C.orange} opacity={0.85} />
            <text x={70} y={190} textAnchor="middle" fontSize={11.5} fill={C.text}>
              input {Hs}×{Hs}×{Cin}
            </text>
            <text x={70} y={204} textAnchor="middle" fontSize={10.5} fill={C.orange}>
              one filter: {k}×{k}×{Cin}
            </text>
            {/* filter bank */}
            {Array.from({ length: slabsOut }, (_, f) => (
              <g key={`f${f}`} onClick={() => setFilter(f)} style={{ cursor: "pointer" }}>
                <Box x={196 + (f % 4) * 26} y={78 + Math.floor(f / 4) * 46} w={16} h={16} dd={10} fill={f === shownFilter ? C.orange : C.faint} />
                <title>{`Filter ${f + 1}`}</title>
              </g>
            ))}
            <text x={246} y={190} textAnchor="middle" fontSize={11.5} fill={C.text}>
              {Cout} filters{Cout > slabsOut ? ` (${slabsOut} drawn)` : ""}
            </text>
            <text x={246} y={204} textAnchor="middle" fontSize={10.5} fill={C.muted}>
              click one
            </text>
            {/* output volume */}
            {Array.from({ length: slabsOut }, (_, r) => slabsOut - 1 - r).map((c) => (
              <Box
                key={`out${c}`}
                x={340 + c * 8}
                y={78 - c * 5.5}
                w={80}
                h={80}
                dd={6}
                fill={c === shownFilter ? C.orange : mix(C.blue, "#ffffff", 0.25 + 0.06 * c)}
                opacity={c === shownFilter ? 1 : 0.85}
              />
            ))}
            <text x={392} y={190} textAnchor="middle" fontSize={11.5} fill={C.text}>
              output {Hs}×{Hs}×{Cout}
            </text>
            <text x={392} y={204} textAnchor="middle" fontSize={10.5} fill={C.orange}>
              channel {shownFilter + 1} ← filter {shownFilter + 1}
            </text>
            <path d="M150,118 L186,118" stroke={C.muted} strokeWidth={1.5} markerEnd="url(#cnn-arrow)" />
            <path d="M306,118 L332,118" stroke={C.muted} strokeWidth={1.5} markerEnd="url(#cnn-arrow)" />
            <defs>
              <marker id="cnn-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0L10,5L0,10Z" fill={C.muted} />
              </marker>
            </defs>
            <text x={235} y={236} textAnchor="middle" fontSize={11} fill={C.text}>
              each filter: {k * k * Cin} weights + 1 bias, reused at all {Hs * Hs} positions
            </text>
          </svg>
        </div>
        <div>
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">Parameters (log scale)</div>
          {[
            { name: "Conv layer", v: conv, color: C.blue },
            { name: "Dense layer", v: dense, color: C.orange },
          ].map((r) => (
            <div key={r.name} className="mb-3">
              <div className="flex justify-between text-[13px]">
                <span className="font-medium text-zinc-700">{r.name}</span>
                <span className="font-mono text-zinc-900">{compact(r.v)}</span>
              </div>
              <div className="mt-1 h-4 rounded-md bg-zinc-100">
                <div className="h-full rounded-md transition-[width] duration-300" style={{ width: `${(100 * Math.log10(r.v)) / logMax}%`, background: r.color }} />
              </div>
            </div>
          ))}
          <p className="text-[12.5px] leading-relaxed text-zinc-600">
            The conv layer&apos;s count does not depend on the image size. The dense layer&apos;s grows with the side length to the power 4. Two reasons:
            the same filter is used everywhere, and it looks only at a k×k window, not the whole image.
          </p>
        </div>
      </div>
    </Figure>
  );
}
