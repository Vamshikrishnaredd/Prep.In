"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Dot, Label, Plot, Polyline } from "@/components/viz/plot";
import { C, diverging, seq, textOn } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import {
  CENTERS,
  CLASS_NAMES,
  CLIP_N,
  CLIP_START,
  T,
  clipLoss,
  clipTrain,
  epsGuided,
  epsIdeal,
  meanStd,
  noiseTo,
  sampleData,
  sampleReverse,
  shareOnBlobs,
  simMatrix,
  softmaxRow,
  sqrtAb,
  sqrtOneMinusAb,
  startNoise,
  type ClipState,
  type Pt,
} from "./diffusion-models-core";

const COLORS = [C.blue, C.orange, C.aqua, C.magenta];
const DATA = sampleData(300, 11);
const START = startNoise(200, 5);

function circle(cx: number, cy: number, r: number, n = 40): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    out.push([Math.round((cx + r * Math.cos(a)) * 1000) / 1000, Math.round((cy + r * Math.sin(a)) * 1000) / 1000]);
  }
  return out;
}

function nearest(p: Pt, maxDist: number): number {
  let best = -1;
  let bd = maxDist;
  for (let k = 0; k < CENTERS.length; k++) {
    const d = Math.hypot(p[0] - CENTERS[k][0], p[1] - CENTERS[k][1]);
    if (d <= bd) {
      bd = d;
      best = k;
    }
  }
  return best;
}

// ---------------------------------------------------------------- Figure 1: forward noising
export function ForwardFigure() {
  const [t, setT] = useState(0);
  const [ghost, setGhost] = useState(true);
  const pts = useMemo(() => DATA.x0.map((p, i) => noiseTo(p, DATA.eps[i], t)), [t]);
  const spread = meanStd(pts.flatMap((p) => [p[0], p[1]])).std;
  return (
    <Figure
      title="Forward process: drag t and watch the data dissolve"
      caption="300 points from a mixture of four blobs, each point noised in one jump with the same fixed noise draw. Linear schedule: beta goes from 0.0001 to 0.02 over T = 1000 steps."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Noise step t" value={t} onChange={setT} min={0} max={T} step={5} format={(v) => `t = ${v}`} />
          <Toggle label="Show the original points faintly" checked={ghost} onChange={setGhost} />
        </ControlGrid>
      }
    >
      <Plot x={[-4, 4]} y={[-4, 4]} equal grid ariaLabel="Four blobs of points being blurred into a round Gaussian cloud as t grows" width={420} height={420}>
        {(s) => (
          <>
            {ghost && DATA.x0.map((p, i) => <Dot key={`g${i}`} s={s} x={p[0]} y={p[1]} r={1.6} color={C.faint} />)}
            {pts.map((p, i) => <Dot key={i} s={s} x={p[0]} y={p[1]} r={3} color={COLORS[DATA.cls[i]]} />)}
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="t" value={String(t)} sub={`of ${T}`} />
        <Readout label="√ᾱ_t (signal kept)" value={fmt(sqrtAb(t), 4)} color={C.blue} />
        <Readout label="√(1−ᾱ_t) (noise added)" value={fmt(sqrtOneMinusAb(t), 4)} color={C.orange} />
        <Readout label="Spread of the cloud" value={fmt(spread, 2)} sub="std per axis; pure noise = 1" />
      </Readouts>
    </Figure>
  );
}

// ---------------------------------------------------------------- Figure 2: reverse sampling
function ReverseInner({ steps, onSteps }: { steps: number; onSteps: (n: number) => void }) {
  const traj = useMemo(() => sampleReverse(START, steps, (p, t) => epsIdeal(p, t)), [steps]);
  const dest = useMemo(() => traj.xs[steps].map((p) => nearest(p, 0.9)), [traj, steps]);
  const st = useStepper(steps + 1, { interval: steps >= 20 ? 140 : 650 });
  const [hat, setHat] = useState(false);
  const j = Math.max(0, Math.min(st.i, steps));
  const pts = hat ? traj.x0hat[j] : traj.xs[j];
  const t = traj.ts[j];
  const share = shareOnBlobs(pts);
  return (
    <Figure
      title="Reverse process: start from noise, remove it step by step"
      caption="The denoiser here is the exact ideal one for this toy data (a trained network learns to approximate it). Each step is a deterministic DDIM update. Points are coloured by the blob they end up in; grey = not inside any blob."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Number of reverse steps"
            options={[1, 3, 5, 10, 20, 50].map((v) => ({ value: String(v), label: String(v) }))}
            value={String(steps)}
            onChange={(v) => onSteps(Number(v))}
          />
          <Toggle label="Show the denoiser's one-shot guess x̂₀ instead of x_t" checked={hat} onChange={setHat} />
        </ControlGrid>
      }
    >
      <Plot x={[-4, 4]} y={[-4, 4]} equal grid ariaLabel="Points flowing from a round noise cloud into four blobs" width={420} height={420}>
        {(s) => (
          <>
            {CENTERS.map((c, k) => <Polyline key={`c${k}`} s={s} points={circle(c[0], c[1], 0.9)} closed color={C.faint} />)}
            {pts.map((p, i) => <Dot key={i} s={s} x={p[0]} y={p[1]} r={3} color={dest[i] >= 0 ? COLORS[dest[i]] : C.muted} />)}
          </>
        )}
      </Plot>
      <div className="mt-2"><StepControls stepper={st} /></div>
      <Readouts cols={4}>
        <Readout label="Step" value={`${j} / ${steps}`} />
        <Readout label="Noise level t" value={String(t)} sub={`√(1−ᾱ) = ${fmt(sqrtOneMinusAb(t), 3)}`} />
        <Readout label="Inside a blob" value={`${fmt(share * 100, 0)}%`} sub="within 0.9 of a centre" color={share > 0.9 ? C.green : C.orange} />
        <Readout label="Showing" value={hat ? "x̂₀ guess" : "x_t"} />
      </Readouts>
      <Narration>
        {j === 0
          ? "Pure noise. The denoiser's guess x̂₀ (try the toggle) is already a blurry average: with this much noise every blob is equally likely, so it points at the middle."
          : j === steps
            ? steps <= 3
              ? "Done, but with so few steps the points were never pulled apart: many sit between blobs, the average of several possible images."
              : "Done: the points have settled into the blobs."
            : `Step ${j}: remove a little noise. With ${steps} steps each jump spans about ${Math.round(T / steps)} of the 1,000 training noise levels.`}
      </Narration>
    </Figure>
  );
}

export function ReverseFigure() {
  const [steps, setSteps] = useState(20);
  return <ReverseInner key={steps} steps={steps} onSteps={setSteps} />;
}

// ---------------------------------------------------------------- Figure 3: classifier-free guidance
export function GuidanceFigure() {
  const [cls, setCls] = useState(1);
  const [w, setW] = useState(1);
  const final = useMemo(() => sampleReverse(START, 50, (p, t) => epsGuided(p, t, cls, w)).xs[50], [cls, w]);
  const cx = CENTERS[cls][0];
  const cy = CENTERS[cls][1];
  const onClass = shareOnBlobs(final, 0.9, cls);
  // how far from the middle the samples sit, along the direction of the chosen blob (blob centre = 2.0)
  const u: Pt = [cx / 2, cy / 2];
  const along = meanStd(final.map((p) => p[0] * u[0] + p[1] * u[1])).mean;
  const sp = meanStd(final.flatMap((p) => [p[0] - cx, p[1] - cy])).std;
  const clamp = (v: number) => Math.max(-4, Math.min(4, v));
  return (
    <Figure
      title="Classifier-free guidance: push the samples toward one class"
      caption="Same 200 starting noises and 50 steps every time. Mixed score: ε̂ = ε_uncond + w · (ε_cond − ε_uncond). w = 0 ignores the class, w = 1 is the plain conditional model, w > 1 extrapolates past it."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Class to ask for" options={CLASS_NAMES.map((n, i) => ({ value: String(i), label: n }))} value={String(cls)} onChange={(v) => setCls(Number(v))} />
          <Slider label="Guidance scale w" value={w} onChange={setW} min={0} max={8} step={0.25} format={(v) => `w = ${fmt(v, 2)}`} />
        </ControlGrid>
      }
    >
      <Plot x={[-4, 4]} y={[-4, 4]} equal grid ariaLabel="Samples drawn with classifier-free guidance toward one blob" width={420} height={420}>
        {(s) => (
          <>
            {CENTERS.map((c, k) => <Polyline key={`c${k}`} s={s} points={circle(c[0], c[1], 0.9)} closed color={k === cls ? COLORS[k] : C.faint} />)}
            {final.map((p, i) => <Dot key={i} s={s} x={clamp(p[0])} y={clamp(p[1])} r={3} color={COLORS[cls]} />)}
            <Label s={s} x={cx} y={cy} dy={-14} size={11} color={COLORS[cls]}>{CLASS_NAMES[cls]}</Label>
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Guidance w" value={fmt(w, 2)} sub={w === 0 ? "ignores the class" : w === 1 ? "plain conditional" : w > 1 ? "extrapolated" : "weakly conditioned"} />
        <Readout label="Inside the class blob" value={`${fmt(onClass * 100, 0)}%`} color={onClass > 0.9 ? C.green : C.orange} />
        <Readout label="Spread of samples" value={fmt(sp, 2)} sub="std around the class centre (blob = 0.30)" />
        <Readout label="Mean distance out from the middle" value={fmt(along, 2)} sub="the class centre sits at 2.00" color={Math.abs(along - 2) > 0.3 ? C.red : C.ink} />
      </Readouts>
      <Narration>
        {w === 0
          ? "w = 0: the class is ignored, so samples cover all four blobs (the shown colour is just the class you asked for)."
          : w < 1
            ? "0 < w < 1: a blend. Samples drift toward the class but many are caught between blobs."
            : w === 1
              ? "w = 1: exactly the conditional distribution. Samples fill the chosen blob with its natural spread."
              : w <= 3
                ? "w > 1: the push is stronger than the data itself. Samples are tighter (less diversity) and sit a bit further out than the true blob."
                : "Very high w: tiny spread, and the samples overshoot away from the other classes, past the blob. Some land outside it entirely."}
      </Narration>
    </Figure>
  );
}

// ---------------------------------------------------------------- Figure 4: latent compression
export function LatentFigure() {
  const [size, setSize] = useState(512);
  const [f, setF] = useState(8);
  const ch = 4;
  const lat = size / f;
  const pixelVals = size * size * 3;
  const latentVals = lat * lat * ch;
  const posRatio = (size * size) / (lat * lat);
  const box = (n: number) => Math.max(8, Math.round((n / 1024) * 150));
  return (
    <Figure
      title="Latent diffusion: shrink the picture before you diffuse"
      caption="An autoencoder squeezes the image into a small grid with 4 channels. The diffusion model works there; a decoder paints the pixels at the end. The factor f is how much the width and height shrink."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Image size (pixels per side)" options={[256, 512, 1024].map((v) => ({ value: String(v), label: `${v}` }))} value={String(size)} onChange={(v) => setSize(Number(v))} />
          <Segmented label="Downsample factor f" options={[4, 8, 16].map((v) => ({ value: String(v), label: `f = ${v}` }))} value={String(f)} onChange={(v) => setF(Number(v))} />
        </ControlGrid>
      }
    >
      <div className="flex items-end justify-center gap-6 py-2">
        <div className="text-center text-xs text-[var(--muted,#6b7280)]">
          <div className="mx-auto border-2 border-current" style={{ width: `${box(size)}px`, height: `${box(size)}px`, backgroundColor: "rgba(59,130,246,0.18)" }} />
          <div className="mt-1">pixels {size}×{size}×3</div>
        </div>
        <div className="pb-8 text-2xl" aria-hidden>→</div>
        <div className="text-center text-xs text-[var(--muted,#6b7280)]">
          <div className="mx-auto border-2 border-current" style={{ width: `${box(lat)}px`, height: `${box(lat)}px`, backgroundColor: "rgba(232,121,36,0.25)" }} />
          <div className="mt-1">latent {lat}×{lat}×{ch}</div>
        </div>
      </div>
      <Readouts cols={4}>
        <Readout label="Numbers in the image" value={pixelVals.toLocaleString("en-US")} />
        <Readout label="Numbers in the latent" value={latentVals.toLocaleString("en-US")} />
        <Readout label="Compression" value={`${fmt(pixelVals / latentVals, 0)}×`} color={C.green} sub={`${size}×${size}×3 ÷ ${lat}×${lat}×${ch}`} />
        <Readout label="Positions to process" value={`${fmt(posRatio, 0)}× fewer`} sub={`attention pairs ~${fmt(posRatio * posRatio, 0)}× fewer`} />
      </Readouts>
    </Figure>
  );
}

// ---------------------------------------------------------------- Figure 5: CLIP
const SHAPE_COLORS = ["#e5484d", "#3b82f6", "#22a06b", "#d99a00", "#8b5cf6"];
const CAPTIONS = ["a red circle", "a blue square", "a green triangle", "a yellow star", "a purple plus"];

function ToyImage({ k, size = 34 }: { k: number; size?: number }) {
  const col = SHAPE_COLORS[k];
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} role="img" aria-label={CAPTIONS[k].replace("a ", "image of ")}>
      <rect x="1" y="1" width="38" height="38" rx="4" fill="#f4f4f5" stroke="#d4d4d8" />
      {k === 0 && <circle cx="20" cy="20" r="11" fill={col} />}
      {k === 1 && <rect x="9" y="9" width="22" height="22" fill={col} />}
      {k === 2 && <polygon points="20,8 32,31 8,31" fill={col} />}
      {k === 3 && <polygon points="20,7 23,16 33,16 25,22 28,32 20,26 12,32 15,22 7,16 17,16" fill={col} />}
      {k === 4 && <path d="M16 8 H24 V16 H32 V24 H24 V32 H16 V24 H8 V16 H16 Z" fill={col} />}
    </svg>
  );
}

function MatrixTable({ data, mode, hot }: { data: number[][]; mode: "sim" | "prob"; hot?: number }) {
  return (
    <table className="mx-auto border-separate border-spacing-[2px] text-xs">
      <thead>
        <tr>
          <th className="p-0" />
          {CAPTIONS.map((c, j) => (
            <th key={c} className="px-0.5 pb-1 text-center align-bottom font-medium" style={{ color: SHAPE_COLORS[j], maxWidth: "4.2rem" }}>
              <span className="block leading-tight">{c.replace("a ", "")}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={i}>
            <th className="p-0 pr-1"><ToyImage k={i} size={26} /></th>
            {row.map((v, j) => {
              const bg = mode === "sim" ? diverging(v) : seq(v);
              return (
                <td
                  key={j}
                  className="h-8 w-12 rounded text-center font-mono tabular-nums"
                  style={{ backgroundColor: bg, color: textOn(bg), outline: i === j ? "2px solid #111827" : hot === i ? "1px dashed #6b7280" : "none" }}
                >
                  {fmt(v, 2)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ClipFigure() {
  const [state, setState] = useState<ClipState>(CLIP_START);
  const [tau, setTau] = useState(0.2);
  const [pick, setPick] = useState(0);
  const [trained, setTrained] = useState(0);
  const S = useMemo(() => simMatrix(state), [state]);
  const P = useMemo(() => S.map((r) => softmaxRow(r, tau)), [S, tau]);
  const loss = clipLoss(state, tau);
  const right = S.filter((r, i) => r.indexOf(Math.max(...r)) === i).length;
  const diag = S.reduce((a, r, i) => a + r[i], 0) / CLIP_N;
  const off = S.reduce((a, r, i) => a + r.reduce((b, v, j) => b + (i === j ? 0 : v), 0), 0) / (CLIP_N * (CLIP_N - 1));
  const pred = P[pick].indexOf(Math.max(...P[pick]));
  return (
    <Figure
      title="CLIP-style contrastive learning, five pairs"
      caption="Each image and caption has a tiny 2-D embedding (a point on a circle; real models use hundreds of numbers). Similarity = cosine. Train: each click runs 3 gradient steps that raise the diagonal and push the off-diagonal down."
      controls={
        <ControlGrid cols={3}>
          <div className="flex items-end gap-2">
            <Button onClick={() => { setState((s) => clipTrain(s, tau, 3, 0.3)); setTrained((n) => n + 1); }}>Train 3 steps</Button>
            <Button variant="secondary" onClick={() => { setState(CLIP_START); setTrained(0); }}>Reset</Button>
          </div>
          <Slider label="Temperature τ" value={tau} onChange={setTau} min={0.05} max={1} step={0.05} format={(v) => `τ = ${fmt(v, 2)}`} />
          <Segmented label="Zero-shot: classify image" options={[0, 1, 2, 3, 4].map((v) => ({ value: String(v), label: String(v + 1) }))} value={String(pick)} onChange={(v) => setPick(Number(v))} />
        </ControlGrid>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <Plot x={[-1.4, 1.4]} y={[-1.4, 1.4]} equal ariaLabel="Image and text embeddings as points on a circle" width={280} height={280} axes="none">
          {(s) => (
            <>
              <Polyline s={s} points={circle(0, 0, 1, 72)} closed color={C.faint} />
              {state.img.map((a, i) => (
                <g key={`i${i}`}>
                  <Dot s={s} x={Math.cos(a)} y={Math.sin(a)} r={7} color={SHAPE_COLORS[i]} />
                  <Label s={s} x={Math.cos(a)} y={Math.sin(a)} dy={-12} size={10} color={C.ink}>{`img ${i + 1}`}</Label>
                </g>
              ))}
              {state.txt.map((a, i) => (
                <g key={`t${i}`}>
                  <Dot s={s} x={0.82 * Math.cos(a)} y={0.82 * Math.sin(a)} r={4} color={SHAPE_COLORS[i]} />
                  <Label s={s} x={0.82 * Math.cos(a)} y={0.82 * Math.sin(a)} dy={14} size={10} color={C.muted}>{`txt ${i + 1}`}</Label>
                </g>
              ))}
            </>
          )}
        </Plot>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-center text-xs font-semibold">Similarity (image row × caption column)</div>
            <MatrixTable data={S} mode="sim" hot={pick} />
          </div>
          <div>
            <div className="mb-1 text-center text-xs font-semibold">Softmax of each row (τ = {fmt(tau, 2)})</div>
            <MatrixTable data={P} mode="prob" hot={pick} />
          </div>
        </div>
      </div>
      <div className="mt-3 rounded-lg border border-[var(--border,#e5e7eb)] p-3 text-sm">
        <div className="mb-2 flex items-center gap-2 font-semibold">
          <ToyImage k={pick} size={30} /> Zero-shot: which caption fits image {pick + 1}?
        </div>
        <div className="space-y-1">
          {CAPTIONS.map((c, j) => (
            <div key={c} className="flex items-center gap-2">
              <span className="w-32 shrink-0 text-xs" style={{ fontWeight: j === pred ? 700 : 400 }}>{c}</span>
              <div className="h-3 flex-1 rounded bg-[var(--surface-2,#f3f4f6)]">
                <div className="h-3 rounded" style={{ width: `${(P[pick][j] * 100).toFixed(2)}%`, backgroundColor: j === pred ? (pred === pick ? C.green : C.red) : C.faint }} />
              </div>
              <span className="w-12 text-right font-mono text-xs tabular-nums">{fmt(P[pick][j] * 100, 1)}%</span>
            </div>
          ))}
        </div>
        <div className="mt-2 text-xs">
          Picks <strong>{CAPTIONS[pred]}</strong>: {pred === pick ? "correct." : `wrong (the right caption is "${CAPTIONS[pick]}").`}
        </div>
      </div>
      <Readouts cols={4}>
        <Readout label="Contrastive loss" value={fmt(loss, 3)} sub="lower is better" color={loss < 0.5 ? C.green : C.orange} />
        <Readout label="Zero-shot right" value={`${right} of ${CLIP_N}`} color={right === CLIP_N ? C.green : C.orange} />
        <Readout label="Mean matched similarity" value={fmt(diag, 2)} />
        <Readout label="Mean mismatched similarity" value={fmt(off, 2)} sub={`after ${trained} click${trained === 1 ? "" : "s"}`} />
      </Readouts>
    </Figure>
  );
}

// ---------------------------------------------------------------- Figure 6: vision-transformer patches
export function PatchFigure() {
  const [p, setP] = useState(16);
  const [sel, setSel] = useState(0);
  const side = 224 / p;
  const n = side * side;
  const idx = Math.min(sel, n - 1);
  const row = Math.floor(idx / side);
  const col = idx % side;
  const lines: number[] = [];
  for (let i = 0; i <= side; i++) lines.push(i * p);
  return (
    <Figure
      title="Vision transformer: an image becomes a sequence of patch tokens"
      caption="A 224×224 colour image is cut into square patches. Each patch is flattened into one vector and treated like a word token."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Patch size (pixels)" options={[8, 16, 32, 56].map((v) => ({ value: String(v), label: `${v}×${v}` }))} value={String(p)} onChange={(v) => { setP(Number(v)); setSel(0); }} />
          <Slider label="Highlight patch number" value={idx} onChange={setSel} min={0} max={n - 1} step={1} format={(v) => `#${v + 1}`} />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 224 224" className="mx-auto h-auto w-full max-w-xs" role="img" aria-label={`A 224 by 224 image cut into ${n} patches`}>
        <rect x="0" y="0" width="224" height="224" fill="#eef2ff" />
        <circle cx="112" cy="112" r="60" fill="#c7d2fe" />
        <polygon points="112,70 150,140 74,140" fill="#818cf8" />
        <rect x={col * p} y={row * p} width={p} height={p} fill="#f59e0b" opacity="0.65" />
        {lines.map((v) => (
          <g key={v}>
            <line x1={v} y1="0" x2={v} y2="224" stroke="#6b7280" strokeWidth="0.5" />
            <line x1="0" y1={v} x2="224" y2={v} stroke="#6b7280" strokeWidth="0.5" />
          </g>
        ))}
      </svg>
      <Readouts cols={4}>
        <Readout label="Grid" value={`${side} × ${side}`} />
        <Readout label="Tokens" value={String(n)} color={C.blue} sub={`(224 ÷ ${p})²`} />
        <Readout label="Numbers per token" value={String(p * p * 3)} sub={`${p}×${p}×3 before the linear layer`} />
        <Readout label="Attention pairs" value={(n * n).toLocaleString("en-US")} sub={`patch #${idx + 1}: row ${row + 1}, col ${col + 1}`} color={C.orange} />
      </Readouts>
    </Figure>
  );
}

