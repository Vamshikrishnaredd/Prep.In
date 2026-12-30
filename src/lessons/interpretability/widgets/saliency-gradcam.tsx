"use client";

import { useState, type PointerEvent } from "react";
import { C, diverging, seq } from "@/components/viz/colors";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { noTouchScroll } from "@/components/viz/drag";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { mulberry32 } from "@/lib/rng";

/* ---------- the toy network: pure functions, all computed in the browser ---------- */

const N = 16;
const FACE = [
  "................",
  ".....oooooo.....",
  "...oo......oo...",
  "..o..........o..",
  ".o..EE....EE..o.",
  ".o..EE....EE..o.",
  ".o............o.",
  ".o............o.",
  ".o............o.",
  ".o............o.",
  ".o..M......M..o.",
  "..o..MMMMMM..o..",
  "..o..........o..",
  "...oo......oo...",
  ".....oooooo.....",
  "................",
];
const SHADE: Record<string, number> = { ".": 0, o: 0.35, M: 0.8, E: 1 };

type Img = number[];
type Net = { kernels: number[][]; bias: number[]; v: number[]; b: number };

const PICTURE: Img = FACE.join("")
  .split("")
  .map((ch) => SHADE[ch]);
const BLACK: Img = PICTURE.map(() => 0);

/** Filter 1 fires on a bright 2 × 2 block (an eye). Filter 2 fires on a bright flat line (a mouth). */
const TRAINED: Net = {
  kernels: [
    [0, 0, 0, 0, 0.625, 0.625, 0, 0.625, 0.625],
    [-1, -1, -1, 2, 2, 2, -1, -1, -1].map((k) => (k * 2.5) / 6),
  ],
  bias: [-1.5, -1],
  v: [8, 4],
  b: -4,
};

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const total = (a: number[]) => a.reduce((s, q) => s + q, 0);
const largest = (a: number[]) => a.reduce((m, q) => Math.max(m, Math.abs(q)), 0);

/** Convolution layer (3 × 3 filter, outside the picture counts as 0), before ReLU. */
function conv(x: Img, kernel: number[], bias: number): Img {
  const out: Img = new Array(N * N).fill(bias);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      for (let k = 0; k < 9; k++) {
        const rr = r + Math.floor(k / 3) - 1;
        const cc = c + (k % 3) - 1;
        if (rr >= 0 && rr < N && cc >= 0 && cc < N) out[r * N + c] += kernel[k] * x[rr * N + cc];
      }
    }
  }
  return out;
}

/** 2 × 2 average pooling: 16 × 16 becomes 8 × 8. */
function pool(map: Img): Img {
  return Array.from({ length: 64 }, (_, i) => {
    const r = Math.floor(i / 8) * 2;
    const c = (i % 8) * 2;
    return (map[r * N + c] + map[r * N + c + 1] + map[(r + 1) * N + c] + map[(r + 1) * N + c + 1]) / 4;
  });
}

function forward(x: Img, net: Net) {
  const raw = net.kernels.map((k, i) => conv(x, k, net.bias[i]));
  const maps = raw.map((m) => pool(m.map((q) => Math.max(0, q))));
  const logit = net.b + net.v[0] * total(maps[0]) + net.v[1] * total(maps[1]);
  return { raw, maps, logit, p: sigmoid(logit) };
}

/** Backward pass by hand: the slope of the score for every pixel. `ofLogit` skips the final sigmoid. */
function gradient(x: Img, net: Net, ofLogit = false): Img {
  const { raw, p } = forward(x, net);
  const top = ofLogit ? 1 : p * (1 - p);
  const g: Img = new Array(N * N).fill(0);
  net.kernels.forEach((kernel, i) => {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (raw[i][r * N + c] <= 0) continue; // ReLU was off: no slope flows back
        for (let k = 0; k < 9; k++) {
          const rr = r + Math.floor(k / 3) - 1;
          const cc = c + (k % 3) - 1;
          if (rr >= 0 && rr < N && cc >= 0 && cc < N) g[rr * N + cc] += (top * net.v[i] * kernel[k]) / 4;
        }
      }
    }
  });
  return g;
}

function integrated(x: Img, net: Net, steps: number): Img {
  const sum: Img = new Array(N * N).fill(0);
  for (let s = 0; s < steps; s++) {
    const a = (s + 0.5) / steps;
    const g = gradient(x.map((v) => a * v), net);
    for (let i = 0; i < sum.length; i++) sum[i] += g[i];
  }
  return x.map((v, i) => (v * sum[i]) / steps);
}

const normal = (rng: () => number) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());

function smoothGrad(x: Img, net: Net, copies: number): Img {
  const rng = mulberry32(7);
  const sum: Img = new Array(N * N).fill(0);
  for (let s = 0; s < copies; s++) {
    const g = gradient(x.map((v) => v + 0.15 * normal(rng)), net);
    for (let i = 0; i < sum.length; i++) sum[i] += g[i];
  }
  return sum.map((q) => q / copies);
}

/* ---------- drawing helpers ---------- */

const grey = (v: number) => {
  const k = Math.round(Math.min(1, Math.max(0, v)) * 235 + 12);
  return `rgb(${k},${k},${k})`;
};

function Cells({ data, side, color }: { data: number[]; side: number; color: (v: number) => string }) {
  const size = 160 / side;
  return (
    <>
      {data.map((v, i) => (
        <rect key={i} x={(i % side) * size} y={Math.floor(i / side) * size} width={size} height={size} fill={color(v)} />
      ))}
    </>
  );
}

function Panel({ title, label, data, side = N, color }: { title: string; label: string; data: number[]; side?: number; color: (v: number) => string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-center text-xs font-medium">{title}</p>
      <svg viewBox="0 0 160 160" className="mx-auto h-auto w-full max-w-[15rem] rounded" role="img" aria-label={label}>
        <Cells data={data} side={side} color={color} />
      </svg>
    </div>
  );
}

const percent = (p: number) => `${(p * 100).toFixed(1)}%`;

/* ---------- figure a: cover it ---------- */

const PATCH_GREY = 0.3;

function covered(row: number, col: number, size: number): Img {
  return PICTURE.map((v, i) => {
    const r = Math.floor(i / N);
    const c = i % N;
    return r >= row && r < row + size && c >= col && c < col + size ? PATCH_GREY : v;
  });
}

/** How far the score falls for every patch position, row by row. */
function occlusionDrops(size: number): number[] {
  const across = N - size + 1;
  const full = forward(PICTURE, TRAINED).p;
  return Array.from({ length: across * across }, (_, i) => full - forward(covered(Math.floor(i / across), i % across, size), TRAINED).p);
}

const DROPS: Record<number, number[]> = { 2: occlusionDrops(2), 3: occlusionDrops(3), 4: occlusionDrops(4) };

/** Each pixel gets the average fall of all tried patches that covered it. */
function heatMap(drops: number[], seen: boolean[], size: number): number[] {
  const across = N - size + 1;
  const sum: number[] = new Array(N * N).fill(0);
  const count: number[] = new Array(N * N).fill(0);
  drops.forEach((d, i) => {
    if (!seen[i]) return;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const j = (Math.floor(i / across) + r) * N + (i % across) + c;
        sum[j] += d;
        count[j] += 1;
      }
    }
  });
  return sum.map((s, j) => (count[j] ? s / count[j] : 0));
}

type Sweep = { size: number; pos: number; seen: boolean[]; playing: boolean };

const freshSweep = (size: number): Sweep => {
  const across = N - size + 1;
  return { size, pos: 0, seen: Array.from({ length: across * across }, (_, i) => i === 0), playing: false };
};

const visit = (s: Sweep, pos: number): Sweep => ({ ...s, pos, seen: s.seen.map((v, i) => v || i === pos) });

const nextSpot = (s: Sweep): Sweep => (s.pos + 1 >= s.seen.length ? { ...s, playing: false } : visit(s, s.pos + 1));

export function CoverIt() {
  const [sw, setSw] = useState<Sweep>(() => freshSweep(3));
  const across = N - sw.size + 1;
  const row = Math.floor(sw.pos / across);
  const col = sw.pos % across;
  const drops = DROPS[sw.size];
  const full = forward(PICTURE, TRAINED).p;
  const now = full - drops[sw.pos];
  const heat = heatMap(drops, sw.seen, sw.size);
  const top = Math.max(0.05, largest(DROPS[sw.size]));

  useInterval(sw.playing, 60, () => setSw(nextSpot));

  const moveTo = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const box = svg.getBoundingClientRect();
    const spot = (at: number) => Math.min(across - 1, Math.max(0, Math.round((at / box.width) * N - sw.size / 2)));
    const c = spot(clientX - box.left);
    const r = spot(clientY - box.top);
    setSw((s) => ({ ...visit(s, r * across + c), playing: false }));
  };
  const drag = (e: PointerEvent<SVGRectElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (svg && e.currentTarget.hasPointerCapture(e.pointerId)) moveTo(svg, e.clientX, e.clientY);
  };

  return (
    <Figure
      title="Cover it and ask again"
      caption="A tiny network with two 3 × 3 filters scores “is this a face?”. Brighter cells on the right mean the score fell more when that spot was covered."
      controls={
        <div className="space-y-3">
          <Slider label="Patch size" value={sw.size} onChange={(v) => setSw(freshSweep(v))} min={2} max={4} step={1} format={(v) => `${v} × ${v}`} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setSw((s) => ({ ...s, playing: !s.playing }))}>
              {sw.playing ? "Pause" : "Sweep"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSw((s) => ({ ...nextSpot(s), playing: false }))}>
              One step
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSw((s) => ({ ...s, seen: s.seen.map(() => true), playing: false }))}>
              Try every spot
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSw(freshSweep(sw.size))}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-center text-xs font-medium">Drag the patch, or tap</p>
          <svg
            viewBox="0 0 160 160"
            className="mx-auto h-auto w-full max-w-[15rem] rounded"
            role="img"
            aria-label="A drawn face with a grey patch covering part of it"
            onClick={(e) => moveTo(e.currentTarget, e.clientX, e.clientY)}
          >
            <Cells data={PICTURE} side={N} color={grey} />
            <rect
              ref={noTouchScroll}
              x={col * 10}
              y={row * 10}
              width={sw.size * 10}
              height={sw.size * 10}
              fill={grey(PATCH_GREY)}
              stroke={C.orange}
              strokeWidth={2}
              className="cursor-grab"
              onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerMove={drag}
            />
          </svg>
        </div>
        <Panel title="Heat map: how far the score fell" label="Heat map of score drops" data={heat} color={(v) => seq(Math.max(0, v) / top)} />
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded bg-zinc-500/20">
        <div className="h-3" style={{ width: `${(now * 100).toFixed(1)}%`, backgroundColor: C.blue }} />
      </div>
      <Readouts cols={3}>
        <Readout label="Score, nothing covered" value={percent(full)} />
        <Readout label="Score with the patch here" value={percent(now)} color={C.blue} />
        <Readout label="Spots tried" value={`${sw.seen.filter(Boolean).length} of ${sw.seen.length}`} />
      </Readouts>
    </Figure>
  );
}

/* ---------- figure b: three (four) maps ---------- */

type Method = "grad" | "gxi" | "ig" | "smooth";

export function ThreeMaps() {
  const [method, setMethod] = useState<Method>("grad");
  const [steps, setSteps] = useState(50);
  const full = forward(PICTURE, TRAINED).p;
  const empty = forward(BLACK, TRAINED).p;
  let map: Img;
  if (method === "grad") map = gradient(PICTURE, TRAINED);
  else if (method === "gxi") map = gradient(PICTURE, TRAINED).map((g, i) => g * PICTURE[i]);
  else if (method === "ig") map = integrated(PICTURE, TRAINED, steps);
  else map = smoothGrad(PICTURE, TRAINED, 40);
  const top = largest(map) || 1;
  const isShare = method === "gxi" || method === "ig";

  return (
    <Figure
      title="One picture, four maps"
      caption="Red pixels push the score up, blue pixels pull it down, white does nothing. Each map is stretched so that its strongest pixel has the strongest colour."
      controls={
        <div className="space-y-3">
          <Segmented<Method>
            label="Method"
            size="sm"
            value={method}
            onChange={setMethod}
            options={[
              { value: "grad", label: "Gradient" },
              { value: "gxi", label: "Grad × input" },
              { value: "ig", label: "Integrated" },
              { value: "smooth", label: "SmoothGrad" },
            ]}
          />
          <Slider label="Steps (integrated gradients only)" value={steps} onChange={setSteps} min={1} max={100} step={1} disabled={method !== "ig"} />
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Panel title="The picture" label="The drawn face" data={PICTURE} color={grey} />
        <Panel title="The map" label="Attribution map for the chosen method" data={map} color={(v) => diverging(v / top)} />
      </div>
      <Readouts cols={3}>
        <Readout label="Sum of all parts" value={isShare ? (total(map) * 100).toFixed(1) : "not a share"} sub={isShare ? "points of score" : "these are slopes"} />
        <Readout label="Score minus empty score" value={((full - empty) * 100).toFixed(1)} sub={`${percent(full)} − ${percent(empty)}`} />
        <Readout label="Strongest pixel" value={(largest(map) * 100).toFixed(1)} sub="in score points" />
      </Readouts>
    </Figure>
  );
}

/* ---------- figure c: Grad-CAM ---------- */

type Ask = "eyes" | "mouth";

const HEADS: Record<Ask, { v: number[]; b: number }> = {
  eyes: { v: [8, -2], b: -1 },
  mouth: { v: [-2, 4], b: -2 },
};

/** Bilinear stretch of an 8 × 8 map to 16 × 16. */
function stretch(map: number[]): number[] {
  const at = (r: number, c: number) => map[Math.min(7, Math.max(0, r)) * 8 + Math.min(7, Math.max(0, c))];
  return Array.from({ length: N * N }, (_, i) => {
    const y = (Math.floor(i / N) + 0.5) / 2 - 0.5;
    const x = ((i % N) + 0.5) / 2 - 0.5;
    const r = Math.floor(y);
    const c = Math.floor(x);
    const fy = y - r;
    const fx = x - c;
    return (at(r, c) * (1 - fx) + at(r, c + 1) * fx) * (1 - fy) + (at(r + 1, c) * (1 - fx) + at(r + 1, c + 1) * fx) * fy;
  });
}

export function GradCamByHand() {
  const [ask, setAsk] = useState<Ask>("eyes");
  const head = HEADS[ask];
  const { maps, logit } = forward(PICTURE, { ...TRAINED, ...head });
  const cam = maps[0].map((a, i) => Math.max(0, head.v[0] * a + head.v[1] * maps[1][i]));
  const mapTop = Math.max(largest(maps[0]), largest(maps[1])) || 1;
  const camTop = largest(cam) || 1;
  const big = stretch(cam);
  const signed = (v: number) => (v > 0 ? `+${v}` : `−${Math.abs(v)}`);

  return (
    <Figure
      title="Grad-CAM, one piece at a time"
      caption="Read left to right: two small feature maps, their weighted sum with negatives set to 0, then that light stretched over the picture. Switch the question."
      controls={
        <Segmented<Ask>
          label="Which class do you ask about?"
          value={ask}
          onChange={setAsk}
          options={[
            { value: "eyes", label: "Wide eyes" },
            { value: "mouth", label: "Big mouth" },
          ]}
        />
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Panel title={`Eye map, weight ${signed(head.v[0])}`} label="Feature map of the eye filter" data={maps[0]} side={8} color={(v) => seq(v / mapTop)} />
        <Panel title={`Mouth map, weight ${signed(head.v[1])}`} label="Feature map of the mouth filter" data={maps[1]} side={8} color={(v) => seq(v / mapTop)} />
        <Panel title="Weighted sum, then ReLU" label="Coarse Grad-CAM map" data={cam} side={8} color={(v) => seq(v / camTop)} />
        <div className="min-w-0">
          <p className="mb-1 text-center text-xs font-medium">Light on the picture</p>
          <svg viewBox="0 0 160 160" className="mx-auto h-auto w-full max-w-[15rem] rounded" role="img" aria-label={`Grad-CAM light for the class ${ask}`}>
            <Cells data={PICTURE} side={N} color={grey} />
            {big.map((v, i) =>
              v > 0 ? <rect key={i} x={(i % N) * 10} y={Math.floor(i / N) * 10} width={10} height={10} fill={C.orange} opacity={Math.round((v / camTop) * 850) / 1000} /> : null,
            )}
          </svg>
        </div>
      </div>
      <Readouts cols={2}>
        <Readout label="Class score before the sigmoid" value={logit.toFixed(1)} />
        <Readout label="As a chance" value={percent(sigmoid(logit))} />
      </Readouts>
    </Figure>
  );
}

/* ---------- figure d: sanity check ---------- */

function randomNet(seed: number): Net {
  const rng = mulberry32(seed);
  return {
    kernels: [0, 1].map(() => Array.from({ length: 9 }, () => 0.6 * normal(rng))),
    bias: [0, 0],
    v: [4 * normal(rng), 4 * normal(rng)],
    b: 0,
  };
}

/** Looks only at the picture: how much each pixel differs from its right and lower neighbour. */
const EDGES: Img = PICTURE.map((v, i) => {
  const right = i % N < N - 1 ? PICTURE[i + 1] : v;
  const down = i < N * (N - 1) ? PICTURE[i + N] : v;
  return Math.abs(v - right) + Math.abs(v - down);
});

/** Correlation of two maps: 1 means the same shape, near 0 means unrelated. */
function alike(a: number[], b: number[]) {
  const ma = total(a) / a.length;
  const mb = total(b) / b.length;
  const cov = total(a.map((q, i) => (q - ma) * (b[i] - mb)));
  const spread = Math.sqrt(total(a.map((q) => (q - ma) ** 2)) * total(b.map((q) => (q - mb) ** 2)));
  return spread ? cov / spread : 0;
}

const slopeMap = (net: Net) => gradient(PICTURE, net, true).map(Math.abs);
const HONEST = slopeMap(TRAINED);

export function SanityCheck() {
  const [seed, setSeed] = useState(0);
  const now = seed === 0 ? HONEST : slopeMap(randomNet(seed));
  const topNow = largest(now) || 1;
  const topHonest = largest(HONEST);
  const topEdge = largest(EDGES);

  return (
    <Figure
      title="Break the network and look again"
      caption="Top row: the maps from the trained network. Bottom row: the same two methods after its weights are replaced by random numbers."
      controls={
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setSeed((s) => s + 1)}>Randomise the weights</Button>
          <Button variant="secondary" onClick={() => setSeed(0)} disabled={seed === 0}>
            Restore the trained weights
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Panel title="Gradient map, trained" label="Gradient map of the trained network" data={HONEST} color={(v) => seq(v / topHonest)} />
        <Panel title="Edge drawer, trained" label="Edge map of the picture" data={EDGES} color={(v) => seq(v / topEdge)} />
        <Panel title={seed === 0 ? "Gradient map, now" : "Gradient map, random"} label="Gradient map now" data={now} color={(v) => seq(v / topNow)} />
        <Panel title={seed === 0 ? "Edge drawer, now" : "Edge drawer, random"} label="Edge map now" data={EDGES} color={(v) => seq(v / topEdge)} />
      </div>
      <Readouts cols={2}>
        <Readout label="Gradient map: likeness to before" value={alike(HONEST, now).toFixed(2)} sub="1.00 = same shape" />
        <Readout label="Edge drawer: likeness to before" value={alike(EDGES, EDGES).toFixed(2)} sub="it never reads a weight" />
      </Readouts>
    </Figure>
  );
}
