"use client";

// Shared helpers for the deep-learning lessons (part A): a tiny MLP with manual backprop,
// Adam/SGD, 2D toy datasets, smooth heatmaps rendered as inline BMP images, and SVG network
// diagrams. Everything here is deterministic given a seed, so it is safe to call while rendering.

import { useId } from "react";
import { C, diverging } from "@/components/viz/colors";
import type { Scale } from "@/components/viz/plot";
import { erf } from "@/lib/stats";
import { mulberry32, randn, type Rng } from "@/lib/rng";

// ------------------------------------------------------------------
// Colors and inline images
// ------------------------------------------------------------------

export type RGB = [number, number, number];

export function rgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const WHITE: RGB = [255, 255, 255];
const ORANGE = rgb(C.orange);
const BLUE = rgb(C.blue);

/** Light orange (p = 0) -> white (p = 0.5) -> light blue (p = 1): background for class probabilities. */
export function probRgb(p: number, strength = 0.62): RGB {
  const t = Math.max(-1, Math.min(1, 2 * p - 1));
  return mixRgb(WHITE, t < 0 ? ORANGE : BLUE, strength * Math.pow(Math.abs(t), 0.75));
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function base64(bytes: ArrayLike<number>): string {
  const parts: string[] = [];
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    parts.push(B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63]);
  }
  const rem = bytes.length - i;
  if (rem === 1) {
    const n = bytes[i] << 16;
    parts.push(B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + "==");
  } else if (rem === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    parts.push(B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + "=");
  }
  return parts.join("");
}

/**
 * A w×h image as a BMP data URL. colorAt(i, j) gets the column i (left to right) and row j
 * (top to bottom). Pure, so it can run during render on the server and the client alike.
 * Browsers smooth the image when it is scaled up, which gives soft heatmaps from coarse grids.
 */
export function bmpDataUrl(w: number, h: number, colorAt: (i: number, j: number) => RGB): string {
  const rowBytes = (w * 3 + 3) & ~3;
  const size = 54 + rowBytes * h;
  const buf = new Uint8ClampedArray(size);
  const dv = new DataView(buf.buffer);
  buf[0] = 0x42;
  buf[1] = 0x4d;
  dv.setUint32(2, size, true);
  dv.setUint32(10, 54, true);
  dv.setUint32(14, 40, true);
  dv.setInt32(18, w, true);
  dv.setInt32(22, h, true);
  dv.setUint16(26, 1, true);
  dv.setUint16(28, 24, true);
  dv.setUint32(34, rowBytes * h, true);
  dv.setInt32(38, 2835, true);
  dv.setInt32(42, 2835, true);
  for (let j = 0; j < h; j++) {
    const row = 54 + (h - 1 - j) * rowBytes;
    for (let i = 0; i < w; i++) {
      const c = colorAt(i, j);
      const o = row + i * 3;
      buf[o] = Math.round(c[2]);
      buf[o + 1] = Math.round(c[1]);
      buf[o + 2] = Math.round(c[0]);
    }
  }
  return `data:image/bmp;base64,${base64(buf)}`;
}

/** Draw an image (e.g. from bmpDataUrl) stretched over a data-space rectangle of a Plot. */
export function HeatImage({
  s,
  href,
  x,
  y,
  opacity = 1,
  pixelated = false,
}: {
  s: Scale;
  href: string;
  x?: [number, number];
  y?: [number, number];
  opacity?: number;
  pixelated?: boolean;
}) {
  const [x0, x1] = x ?? s.xDomain;
  const [y0, y1] = y ?? s.yDomain;
  return (
    <image
      href={href}
      x={s.x(x0)}
      y={s.y(y1)}
      width={s.x(x1) - s.x(x0)}
      height={s.y(y0) - s.y(y1)}
      preserveAspectRatio="none"
      opacity={opacity}
      style={pixelated ? { imageRendering: "pixelated" } : undefined}
    />
  );
}

/** Keyframes for "flowing" dashed edges: add className="dl-flow" (or dl-flow-back) to a dashed stroke. */
export function FlowStyle() {
  return (
    <style>{`@keyframes dl-flow{to{stroke-dashoffset:-20}}@keyframes dl-flow-back{to{stroke-dashoffset:20}}.dl-flow{animation:dl-flow .7s linear infinite}.dl-flow-back{animation:dl-flow-back .7s linear infinite}@media (prefers-reduced-motion:reduce){.dl-flow,.dl-flow-back{animation:none}}`}</style>
  );
}

// ------------------------------------------------------------------
// Activations
// ------------------------------------------------------------------

export type ActName = "linear" | "sigmoid" | "tanh" | "relu" | "leaky" | "elu" | "gelu" | "softplus";

export function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);
export const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
export const phi = (z: number) => INV_SQRT_2PI * Math.exp(-0.5 * z * z);
export const softplus = (z: number) => (z > 30 ? z : z < -30 ? Math.exp(z) : Math.log1p(Math.exp(z)));

export const LEAKY_SLOPE = 0.01;

export const ACTS: Record<ActName, { label: string; f: (z: number) => number; df: (z: number) => number }> = {
  linear: { label: "Linear (none)", f: (z) => z, df: () => 1 },
  sigmoid: {
    label: "Sigmoid",
    f: sigmoid,
    df: (z) => {
      const s = sigmoid(z);
      return s * (1 - s);
    },
  },
  tanh: {
    label: "tanh",
    f: Math.tanh,
    df: (z) => {
      const t = Math.tanh(z);
      return 1 - t * t;
    },
  },
  relu: { label: "ReLU", f: (z) => (z > 0 ? z : 0), df: (z) => (z > 0 ? 1 : 0) },
  leaky: { label: "Leaky ReLU", f: (z) => (z > 0 ? z : LEAKY_SLOPE * z), df: (z) => (z > 0 ? 1 : LEAKY_SLOPE) },
  elu: { label: "ELU", f: (z) => (z > 0 ? z : Math.expm1(z)), df: (z) => (z > 0 ? 1 : Math.exp(z)) },
  gelu: { label: "GELU", f: (z) => z * Phi(z), df: (z) => Phi(z) + z * phi(z) },
  softplus: { label: "Softplus", f: softplus, df: sigmoid },
};

// ------------------------------------------------------------------
// A tiny fully connected network with manual backprop
// ------------------------------------------------------------------

/**
 * Parameters live in one flat Float64Array. For layer l (0-based, mapping sizes[l] -> sizes[l+1])
 * the weight matrix W_l (rows = outputs, cols = inputs, row-major) starts at wOff[l] and the bias
 * vector b_l at bOff[l].
 */
export type MLP = {
  sizes: number[];
  act: ActName;
  /** "sigmoid": binary classifier trained with cross-entropy on the logit. "linear": regression with MSE. */
  out: "sigmoid" | "linear";
  params: Float64Array;
};

export type Layout = { wOff: number[]; bOff: number[]; total: number };

export function layoutOf(sizes: readonly number[]): Layout {
  const wOff: number[] = [];
  const bOff: number[] = [];
  let o = 0;
  for (let l = 0; l + 1 < sizes.length; l++) {
    wOff.push(o);
    o += sizes[l] * sizes[l + 1];
    bOff.push(o);
    o += sizes[l + 1];
  }
  return { wOff, bOff, total: o };
}

export type InitScheme = "auto" | "xavier" | "he" | "small" | "large";

/** Seeded init. "auto" uses He for ReLU-like activations and Xavier (Glorot normal) otherwise. */
export function initMLP(
  sizes: number[],
  act: ActName,
  seed: number,
  { out = "sigmoid", scheme = "auto", gain = 1 }: { out?: MLP["out"]; scheme?: InitScheme; gain?: number } = {},
): MLP {
  const rng = mulberry32(seed);
  const L = layoutOf(sizes);
  const params = new Float64Array(L.total);
  const reluLike = act === "relu" || act === "leaky" || act === "elu" || act === "gelu";
  for (let l = 0; l + 1 < sizes.length; l++) {
    const fanIn = sizes[l];
    const fanOut = sizes[l + 1];
    const kind = scheme === "auto" ? (reluLike ? "he" : "xavier") : scheme;
    const std =
      kind === "he" ? Math.sqrt(2 / fanIn) : kind === "xavier" ? Math.sqrt(2 / (fanIn + fanOut)) : kind === "small" ? 0.01 : 1;
    for (let k = 0; k < fanIn * fanOut; k++) params[L.wOff[l] + k] = randn(rng, 0, std * gain);
    // Small positive biases keep ReLU units alive at the start; zero for the rest.
    for (let k = 0; k < fanOut; k++) params[L.bOff[l] + k] = reluLike ? 0.05 : 0;
  }
  return { sizes, act, out, params };
}

export function cloneMLP(net: MLP): MLP {
  return { ...net, params: net.params.slice() };
}

export function weightAt(net: MLP, lay: Layout, l: number, to: number, from: number): number {
  return net.params[lay.wOff[l] + to * net.sizes[l] + from];
}

export function biasAt(net: MLP, lay: Layout, l: number, to: number): number {
  return net.params[lay.bOff[l] + to];
}

/** Forward pass. pre[l] are the pre-activations of layer l+1, post[0] is the input, post[L] the output. */
export function forward(net: MLP, x: ArrayLike<number>, lay: Layout = layoutOf(net.sizes)) {
  const { sizes, params } = net;
  const f = ACTS[net.act].f;
  const post: Float64Array[] = [Float64Array.from(x as ArrayLike<number>)];
  const pre: Float64Array[] = [];
  const last = sizes.length - 2;
  for (let l = 0; l <= last; l++) {
    const nIn = sizes[l];
    const nOut = sizes[l + 1];
    const a = post[l];
    const z = new Float64Array(nOut);
    for (let i = 0; i < nOut; i++) {
      let acc = params[lay.bOff[l] + i];
      const row = lay.wOff[l] + i * nIn;
      for (let j = 0; j < nIn; j++) acc += params[row + j] * a[j];
      z[i] = acc;
    }
    pre.push(z);
    const h = new Float64Array(nOut);
    if (l === last) for (let i = 0; i < nOut; i++) h[i] = net.out === "sigmoid" ? sigmoid(z[i]) : z[i];
    else for (let i = 0; i < nOut; i++) h[i] = f(z[i]);
    post.push(h);
  }
  return { pre, post };
}

type Workspace = { pre: Float64Array[]; post: Float64Array[]; delta: Float64Array[] };

function makeWorkspace(sizes: readonly number[]): Workspace {
  return {
    pre: sizes.slice(1).map((n) => new Float64Array(n)),
    post: sizes.map((n) => new Float64Array(n)),
    delta: sizes.map((n) => new Float64Array(n)),
  };
}

/** Allocation-free forward pass into a workspace. */
function forwardInto(net: MLP, lay: Layout, x: ArrayLike<number>, ws: Workspace) {
  const { sizes, params } = net;
  const f = ACTS[net.act].f;
  const last = sizes.length - 2;
  const a0 = ws.post[0];
  for (let j = 0; j < sizes[0]; j++) a0[j] = x[j];
  for (let l = 0; l <= last; l++) {
    const nIn = sizes[l];
    const nOut = sizes[l + 1];
    const a = ws.post[l];
    const z = ws.pre[l];
    const h = ws.post[l + 1];
    const wo = lay.wOff[l];
    const bo = lay.bOff[l];
    for (let i = 0; i < nOut; i++) {
      let acc = params[bo + i];
      const row = wo + i * nIn;
      for (let j = 0; j < nIn; j++) acc += params[row + j] * a[j];
      z[i] = acc;
      h[i] = l === last ? (net.out === "sigmoid" ? sigmoid(acc) : acc) : f(acc);
    }
  }
}

/** Network output for one input (probability for classifiers, value for regressors). */
export function predict(net: MLP, x: ArrayLike<number>, lay?: Layout): number {
  const { post } = forward(net, x, lay);
  return post[post.length - 1][0];
}

/** Batch predictions (faster than calling predict in a loop). */
export function predictMany(net: MLP, X: readonly (readonly number[])[]): Float64Array {
  const lay = layoutOf(net.sizes);
  const ws = makeWorkspace(net.sizes);
  const out = new Float64Array(X.length);
  const L = net.sizes.length - 1;
  for (let s = 0; s < X.length; s++) {
    forwardInto(net, lay, X[s], ws);
    out[s] = ws.post[L][0];
  }
  return out;
}

/**
 * Mean loss over the batch and its gradient (written into `grad`, which is overwritten).
 * Classifiers use binary cross-entropy on the logit (dL/dz = p - y); regressors use MSE.
 */
export function lossAndGrad(net: MLP, X: readonly (readonly number[])[], Y: readonly number[], grad: Float64Array): number {
  const lay = layoutOf(net.sizes);
  const { sizes, params } = net;
  const df = ACTS[net.act].df;
  const ws = makeWorkspace(sizes);
  grad.fill(0);
  const n = X.length;
  let loss = 0;
  const L = sizes.length - 1;
  for (let s = 0; s < n; s++) {
    forwardInto(net, lay, X[s], ws);
    const z = ws.pre[L - 1][0];
    const y = Y[s];
    if (net.out === "sigmoid") {
      // BCE with logits, computed stably: softplus(z) - y z.
      loss += softplus(z) - y * z;
      ws.delta[L][0] = (sigmoid(z) - y) / n;
    } else {
      const e = z - y;
      loss += e * e;
      ws.delta[L][0] = (2 * e) / n;
    }
    for (let l = L - 1; l >= 0; l--) {
      const nIn = sizes[l];
      const nOut = sizes[l + 1];
      const a = ws.post[l];
      const delta = ws.delta[l + 1];
      const wo = lay.wOff[l];
      const bo = lay.bOff[l];
      for (let i = 0; i < nOut; i++) {
        const d = delta[i];
        if (d === 0) continue;
        const row = wo + i * nIn;
        for (let j = 0; j < nIn; j++) grad[row + j] += d * a[j];
        grad[bo + i] += d;
      }
      if (l > 0) {
        const prev = ws.delta[l];
        const zPrev = ws.pre[l - 1];
        for (let j = 0; j < nIn; j++) {
          let acc = 0;
          for (let i = 0; i < nOut; i++) acc += params[wo + i * nIn + j] * delta[i];
          prev[j] = acc * df(zPrev[j]);
        }
      }
    }
  }
  return loss / n;
}

export type AdamState = { m: Float64Array; v: Float64Array; t: number };

export function newAdam(size: number): AdamState {
  return { m: new Float64Array(size), v: new Float64Array(size), t: 0 };
}

/** losses holds [epoch, loss] pairs (thinned as training goes on). */
export type Trainer = { net: MLP; opt: AdamState; epoch: number; losses: [number, number][] };

export function newTrainer(net: MLP): Trainer {
  return { net, opt: newAdam(net.params.length), epoch: 0, losses: [] };
}

/**
 * Run `steps` full-batch Adam steps. Returns a fresh Trainer (inputs are not mutated), so it is
 * safe to call from animation-frame callbacks and pass the result to setState.
 */
export function trainAdam(
  tr: Trainer,
  X: readonly (readonly number[])[],
  Y: readonly number[],
  { lr = 0.03, steps = 1, b1 = 0.9, b2 = 0.999, eps = 1e-8, maxLosses = 600 }: { lr?: number; steps?: number; b1?: number; b2?: number; eps?: number; maxLosses?: number } = {},
): Trainer {
  const net = cloneMLP(tr.net);
  const m = tr.opt.m.slice();
  const v = tr.opt.v.slice();
  let t = tr.opt.t;
  const p = net.params;
  const g = new Float64Array(p.length);
  const losses = tr.losses.slice();
  let epoch = tr.epoch;
  for (let k = 0; k < steps; k++) {
    const loss = lossAndGrad(net, X, Y, g);
    losses.push([epoch, loss]);
    t++;
    epoch++;
    const c1 = 1 - Math.pow(b1, t);
    const c2 = 1 - Math.pow(b2, t);
    for (let i = 0; i < p.length; i++) {
      m[i] = b1 * m[i] + (1 - b1) * g[i];
      v[i] = b2 * v[i] + (1 - b2) * g[i] * g[i];
      p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + eps);
    }
  }
  // Keep the loss history bounded by thinning old entries.
  const thinned = losses.length > maxLosses ? losses.filter((_, i) => i % 2 === 0 || i === losses.length - 1) : losses;
  return { net, opt: { m, v, t }, epoch, losses: thinned };
}

/** Mean loss without the gradient. */
export function lossOf(net: MLP, X: readonly (readonly number[])[], Y: readonly number[]): number {
  const g = new Float64Array(net.params.length);
  return lossAndGrad(net, X, Y, g);
}

export function accuracy(net: MLP, X: readonly (readonly number[])[], Y: readonly number[]): number {
  const p = predictMany(net, X);
  let ok = 0;
  for (let s = 0; s < X.length; s++) if (p[s] > 0.5 === Y[s] > 0.5) ok++;
  return ok / X.length;
}

// ------------------------------------------------------------------
// 2D toy datasets (inputs roughly in [-1, 1]²; labels 0 / 1)
// ------------------------------------------------------------------

export type DatasetName = "circles" | "xor" | "gauss" | "spiral";
export type Dataset = { X: number[][]; Y: number[] };

export const DOMAIN: [number, number] = [-1.25, 1.25];

export function makeDataset(kind: DatasetName, seed: number, n = 200, noise = 0.06): Dataset {
  const rng: Rng = mulberry32(seed);
  const X: number[][] = [];
  const Y: number[] = [];
  const push = (x: number, y: number, label: number) => {
    X.push([x, y]);
    Y.push(label);
  };
  if (kind === "circles") {
    for (let i = 0; i < n; i++) {
      const inner = i % 2 === 0;
      const r = inner ? 0.45 * Math.sqrt(rng()) : 0.68 + 0.32 * rng();
      const t = 2 * Math.PI * rng();
      push(r * Math.cos(t) + randn(rng, 0, noise), r * Math.sin(t) + randn(rng, 0, noise), inner ? 1 : 0);
    }
  } else if (kind === "xor") {
    for (let i = 0; i < n; i++) {
      const pad = 0.08;
      let x = -1 + 2 * rng();
      let y = -1 + 2 * rng();
      x += x > 0 ? pad : -pad;
      y += y > 0 ? pad : -pad;
      x = Math.max(-1.1, Math.min(1.1, x * 0.92));
      y = Math.max(-1.1, Math.min(1.1, y * 0.92));
      push(x + randn(rng, 0, noise * 0.5), y + randn(rng, 0, noise * 0.5), x * y > 0 ? 1 : 0);
    }
  } else if (kind === "gauss") {
    for (let i = 0; i < n; i++) {
      const pos = i % 2 === 0;
      const c = pos ? 0.45 : -0.45;
      push(randn(rng, c, 0.22 + noise), randn(rng, c, 0.22 + noise), pos ? 1 : 0);
    }
  } else {
    const half = Math.floor(n / 2);
    for (let cls = 0; cls < 2; cls++)
      for (let i = 0; i < half; i++) {
        const r = (i / half) * 1.0 + 0.04;
        const t = (1.75 * i * 2 * Math.PI) / half + cls * Math.PI;
        push(r * Math.sin(t) + randn(rng, 0, noise * 0.6), r * Math.cos(t) + randn(rng, 0, noise * 0.6), cls === 0 ? 1 : 0);
      }
  }
  return { X, Y };
}

/** Evaluate a 2-input classifier on an n×n grid over [lo, hi]² (row 0 = top). */
export function probGrid(net: MLP, n = 40, [lo, hi]: [number, number] = DOMAIN): Float64Array {
  const lay = layoutOf(net.sizes);
  const ws = makeWorkspace(net.sizes);
  const L = net.sizes.length - 1;
  const out = new Float64Array(n * n);
  const xy = [0, 0];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      xy[0] = lo + ((i + 0.5) * (hi - lo)) / n;
      xy[1] = hi - ((j + 0.5) * (hi - lo)) / n;
      forwardInto(net, lay, xy, ws);
      out[j * n + i] = ws.post[L][0];
    }
  return out;
}

export function probImage(grid: Float64Array, n: number, strength = 0.62): string {
  return bmpDataUrl(n, n, (i, j) => probRgb(grid[j * n + i], strength));
}

/**
 * Every hidden neuron's activation over an n×n input grid, as images (TensorFlow Playground style).
 * Returns images[layer][unit] for the hidden layers only.
 */
export function neuronImages(net: MLP, n = 18, [lo, hi]: [number, number] = DOMAIN): string[][] {
  const lay = layoutOf(net.sizes);
  const ws = makeWorkspace(net.sizes);
  const H = net.sizes.length - 2;
  const vals: Float64Array[][] = Array.from({ length: H }, (_, l) => Array.from({ length: net.sizes[l + 1] }, () => new Float64Array(n * n)));
  const xy = [0, 0];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      xy[0] = lo + ((i + 0.5) * (hi - lo)) / n;
      xy[1] = hi - ((j + 0.5) * (hi - lo)) / n;
      forwardInto(net, lay, xy, ws);
      for (let l = 0; l < H; l++) for (let u = 0; u < net.sizes[l + 1]; u++) vals[l][u][j * n + i] = ws.post[l + 1][u];
    }
  const bounded = net.act === "tanh" || net.act === "sigmoid";
  return vals.map((layer) =>
    layer.map((v) => {
      let scale = 1;
      if (!bounded) {
        let m = 1e-9;
        for (let k = 0; k < v.length; k++) m = Math.max(m, Math.abs(v[k]));
        scale = m;
      }
      const shift = net.act === "sigmoid" ? 0.5 : 0;
      const k = net.act === "sigmoid" ? 2 : 1;
      return bmpDataUrl(n, n, (i, j) => probRgb(0.5 + (0.5 * k * (v[j * n + i] - shift)) / scale, 0.85));
    }),
  );
}

// ------------------------------------------------------------------
// Network diagram (SVG)
// ------------------------------------------------------------------

export function nodePositions(sizes: readonly number[], width: number, height: number, padX = 40, padY = 26, gap = 40) {
  const cols = sizes.length;
  return sizes.map((n, l) => {
    const x = cols === 1 ? width / 2 : padX + ((width - 2 * padX) * l) / (cols - 1);
    const span = Math.min(height - 2 * padY, (n - 1) * gap);
    return Array.from({ length: n }, (_, i) => [x, height / 2 - span / 2 + (n === 1 ? 0 : (span * i) / (n - 1))] as [number, number]);
  });
}

/**
 * Network diagram: edge color = sign of the weight (blue +, red −), thickness = |weight|.
 * Hidden nodes can show a thumbnail image of what they compute.
 */
export function NetDiagram({
  net,
  width = 460,
  height = 260,
  images,
  inputLabels,
  outputImage,
  nodeSize = 30,
  ariaLabel = "Network diagram; edge color shows the weight's sign and thickness its size",
}: {
  net: MLP;
  width?: number;
  height?: number;
  images?: string[][];
  inputLabels?: string[];
  outputImage?: string;
  nodeSize?: number;
  ariaLabel?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const lay = layoutOf(net.sizes);
  const gap = Math.min(nodeSize + 10, (height - 30) / Math.max(1, Math.max(...net.sizes) - 1));
  const pos = nodePositions(net.sizes, width, height, nodeSize / 2 + 26, nodeSize / 2 + 6, gap);
  let maxW = 1e-9;
  for (let l = 0; l + 1 < net.sizes.length; l++)
    for (let k = 0; k < net.sizes[l] * net.sizes[l + 1]; k++) maxW = Math.max(maxW, Math.abs(net.params[lay.wOff[l] + k]));
  const half = nodeSize / 2;
  const last = net.sizes.length - 1;
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className="block h-auto w-full select-none">
        {net.sizes.slice(0, -1).map((nIn, l) =>
          Array.from({ length: net.sizes[l + 1] * nIn }, (_, k) => {
            const to = Math.floor(k / nIn);
            const from = k % nIn;
            const w = weightAt(net, lay, l, to, from);
            const t = w / maxW;
            const [x1, y1] = pos[l][from];
            const [x2, y2] = pos[l + 1][to];
            return (
              <line
                key={`e${l}-${k}`}
                x1={x1 + half}
                y1={y1}
                x2={x2 - half}
                y2={y2}
                stroke={diverging(Math.sign(t) * (0.35 + 0.65 * Math.abs(t)))}
                strokeWidth={0.6 + 4 * Math.abs(t)}
                strokeOpacity={0.9}
              >
                <title>{`weight ${w.toFixed(3)}`}</title>
              </line>
            );
          }),
        )}
        {pos.map((col, l) =>
          col.map(([x, y], i) => {
            const img = l === 0 ? undefined : l === last ? outputImage : images?.[l - 1]?.[i];
            return (
              <g key={`n${l}-${i}`}>
                <rect x={x - half} y={y - half} width={nodeSize} height={nodeSize} rx={l === 0 ? half : 5} fill={l === 0 ? C.panel : "#fff"} stroke={C.faint} strokeWidth={1} />
                {img && (
                  <>
                    <clipPath id={`${uid}-c${l}-${i}`}>
                      <rect x={x - half + 1} y={y - half + 1} width={nodeSize - 2} height={nodeSize - 2} rx={4} />
                    </clipPath>
                    <image
                      href={img}
                      x={x - half + 1}
                      y={y - half + 1}
                      width={nodeSize - 2}
                      height={nodeSize - 2}
                      preserveAspectRatio="none"
                      clipPath={`url(#${uid}-c${l}-${i})`}
                    />
                  </>
                )}
                {l === 0 && (
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.text}>
                    {inputLabels?.[i] ?? `x${i + 1}`}
                  </text>
                )}
              </g>
            );
          }),
        )}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------
// Small helpers
// ------------------------------------------------------------------

/** Log-spaced value from a 0..1 slider position. */
export function logScale(t: number, lo: number, hi: number): number {
  return lo * Math.pow(hi / lo, t);
}

export function invLogScale(v: number, lo: number, hi: number): number {
  return Math.log(v / lo) / Math.log(hi / lo);
}

/** Compact number for readouts: 0.000123 -> "1.23e-4", 12.5 -> "12.5". */
export function sci(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return v > 0 ? "∞" : v < 0 ? "−∞" : "—";
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1e-2 && a < 1e4) return (+v.toPrecision(digits + 1)).toString().replace("-", "−");
  const e = Math.floor(Math.log10(a));
  const m = v / Math.pow(10, e);
  return `${m.toFixed(digits - 1)}e${e}`.replace(/-/g, "−");
}
