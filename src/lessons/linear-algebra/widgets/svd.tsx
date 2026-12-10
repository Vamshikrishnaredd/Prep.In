"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Arrow, Bars, Dot, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32 } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* 2x2 SVD helpers                                                     */
/* ------------------------------------------------------------------ */

type M2 = [[number, number], [number, number]];

function mm(A: M2, B: M2): M2 {
  return [
    [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
    [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
  ];
}

function rot(a: number): M2 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [c, -s],
    [s, c],
  ];
}

function apply(M: M2, x: number, y: number): [number, number] {
  return [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y];
}

type Svd2 = {
  theta: number; // V = R(theta)
  s1: number;
  s2: number;
  u1: [number, number];
  u2: [number, number];
  phi: number; // u1 = R(phi) e1
  refl: boolean; // det(U) = -1
};

function svd22(A: M2): Svd2 {
  const a = A[0][0];
  const b = A[0][1];
  const c = A[1][0];
  const d = A[1][1];
  const p = a * a + c * c;
  const q = a * b + c * d;
  const r = b * b + d * d;
  const mean = (p + r) / 2;
  const diff = (p - r) / 2;
  const rad = Math.hypot(diff, q);
  const s1 = Math.sqrt(mean + rad);
  const s2 = Math.sqrt(Math.max(0, mean - rad));
  const theta = 0.5 * Math.atan2(q, diff);
  const v1: [number, number] = [Math.cos(theta), Math.sin(theta)];
  const v2: [number, number] = [-Math.sin(theta), Math.cos(theta)];
  const w1 = apply(A, v1[0], v1[1]);
  const w2 = apply(A, v2[0], v2[1]);
  const u1: [number, number] = s1 > 1e-9 ? [w1[0] / s1, w1[1] / s1] : [1, 0];
  const u2: [number, number] = s2 > 1e-9 ? [w2[0] / s2, w2[1] / s2] : [-u1[1], u1[0]];
  const phi = Math.atan2(u1[1], u1[0]);
  const refl = u1[0] * u2[1] - u1[1] * u2[0] < 0;
  return { theta, s1, s2, u1, u2, phi, refl };
}

const CIRCLE = Array.from({ length: 97 }, (_, i) => {
  const t = (i / 96) * 2 * Math.PI;
  return [Math.cos(t), Math.sin(t)] as [number, number];
});

/* ------------------------------------------------------------------ */
/* Figure 1: drag the columns, watch the ellipse                       */
/* ------------------------------------------------------------------ */

export function SvdGeometry() {
  const [A, setA] = useState<M2>([
    [1.6, 0.6],
    [0.5, 1.1],
  ]);
  const sv = useMemo(() => svd22(A), [A]);
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const ellipse = CIRCLE.map(([x, y]) => apply(A, x, y));
  const cond = sv.s2 > 1e-9 ? sv.s1 / sv.s2 : Infinity;

  return (
    <Figure
      title="Drag the columns: the unit circle becomes an ellipse"
      caption="Drag the orange tip (first column of A) and the green tip (second column). The ellipse's semi-axes are the singular values, and the purple axes are the left singular vectors u1, u2."
      layout="side"
      tag="drag"
      controls={
        <>
          <Readouts cols={2}>
            <Readout label="σ₁ (long axis)" value={fmt(sv.s1, 3)} color={C.violet} />
            <Readout label="σ₂ (short axis)" value={fmt(sv.s2, 3)} color={C.red} />
            <Readout label="det A" value={fmt(det, 3)} sub={`σ₁σ₂ = ${fmt(sv.s1 * sv.s2, 3)}`} />
            <Readout label="condition σ₁/σ₂" value={Number.isFinite(cond) ? fmt(cond, 2) : "∞"} sub={sv.s2 < 0.05 ? "nearly singular" : undefined} />
          </Readouts>
          <Narration>
            |det A| equals σ₁σ₂ always, because rotations do not change area. Squash the ellipse flat (make the columns parallel) and σ₂ goes to 0: the matrix has lost a dimension.
          </Narration>
        </>
      }
    >
      <Plot x={[-3.5, 3.5]} y={[-3.5, 3.5]} width={420} height={420} equal grid axes="origin" ariaLabel="Unit circle and its image under a 2 by 2 matrix">
        {(s) => (
          <>
            <Polyline s={s} points={CIRCLE} color={C.faint} closed />
            <Polyline s={s} points={ellipse} color={C.blue} closed />
            <Seg s={s} x1={0} y1={0} x2={sv.s1 * sv.u1[0]} y2={sv.s1 * sv.u1[1]} color={C.violet} />
            <Seg s={s} x1={0} y1={0} x2={sv.s2 * sv.u2[0]} y2={sv.s2 * sv.u2[1]} color={C.red} />
            <Arrow s={s} to={[A[0][0], A[1][0]]} color={C.orange} />
            <Arrow s={s} to={[A[0][1], A[1][1]]} color={C.green} />
            <DragPoint
              s={s}
              x={A[0][0]}
              y={A[1][0]}
              color={C.orange}
              label="a₁"
              step={0.05}
              xRange={[-3.4, 3.4]}
              yRange={[-3.4, 3.4]}
              onChange={(x, y) => setA((m) => [[x, m[0][1]], [y, m[1][1]]])}
            />
            <DragPoint
              s={s}
              x={A[0][1]}
              y={A[1][1]}
              color={C.green}
              label="a₂"
              step={0.05}
              xRange={[-3.4, 3.4]}
              yRange={[-3.4, 3.4]}
              onChange={(x, y) => setA((m) => [[m[0][0], x], [m[1][0], y]])}
            />
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: rotate, stretch, rotate                                   */
/* ------------------------------------------------------------------ */

const PRESETS: Record<string, M2> = {
  general: [
    [1.6, 0.6],
    [0.5, 1.1],
  ],
  shear: [
    [1, 1.3],
    [0, 1],
  ],
  mirror: [
    [2, 0.6],
    [0.6, -0.8],
  ],
  rank1: [
    [1.5, 1],
    [1.5, 1],
  ],
};

const STAGE_NAMES = ["Start: unit circle", "After Vᵀ: rotate", "After Σ: stretch", "After U: rotate again"];

function stageMatrix(sv: Svd2, prog: number): M2 {
  const R0 = rot(-sv.theta);
  if (prog <= 1) return rot(-sv.theta * prog);
  const Sg = (t: number): M2 => [
    [1 + (sv.s1 - 1) * t, 0],
    [0, 1 + (sv.s2 - 1) * t],
  ];
  if (prog <= 2) return mm(Sg(prog - 1), R0);
  const t = prog - 2;
  const flip: M2 = [
    [1, 0],
    [0, sv.refl ? 1 - 2 * t : 1],
  ];
  return mm(mm(rot(sv.phi * t), flip), mm(Sg(1), R0));
}

export function SvdSteps() {
  const [preset, setPreset] = useState("general");
  const [prog, setProg] = useState(0);
  const [playing, setPlaying] = useState(false);
  const A = PRESETS[preset];
  const sv = useMemo(() => svd22(A), [A]);

  useAnimationFrame(playing, (dt) => {
    if (prog >= 3) {
      setPlaying(false);
      return;
    }
    setProg((p) => Math.min(3, p + dt * 0.55));
  });

  const T = stageMatrix(sv, prog);
  const pts = CIRCLE.map(([x, y]) => apply(T, x, y));
  const mark = apply(T, Math.cos(0.7), Math.sin(0.7));
  const e1 = apply(T, 1, 0);
  const e2 = apply(T, 0, 1);
  const stage = Math.min(3, Math.round(prog));
  const final = Math.abs(prog - 3) < 1e-6;
  const target = CIRCLE.map(([x, y]) => apply(A, x, y));

  const narr = [
    "The unit circle with a marked point and the two basis arrows. Every direction is equally long.",
    "Vᵀ is a pure rotation (orthogonal): lengths and angles are untouched. It lines the right singular vectors v₁, v₂ up with the coordinate axes.",
    "Σ is diagonal: it stretches the x-axis by σ₁ and the y-axis by σ₂. This is the only step that changes shape, and the circle is now an axis-aligned ellipse.",
    sv.refl
      ? "U is orthogonal again, here containing a reflection because det A < 0. The ellipse swings onto its final axes, with semi-axes σ₁u₁ and σ₂u₂."
      : "U is a rotation: it swings the ellipse onto its final orientation. The semi-axes are σ₁u₁ and σ₂u₂.",
  ];

  return (
    <Figure
      title="Rotate, stretch, rotate"
      caption="Scrub the slider or press play. The dotted outline is where A·(unit circle) must end up. The marked point follows one specific direction through all three stages."
      layout="side"
      tag="step"
      controls={
        <>
          <Segmented
            label="Matrix"
            options={[
              { value: "general", label: "General" },
              { value: "shear", label: "Shear" },
              { value: "mirror", label: "With reflection" },
              { value: "rank1", label: "Rank 1" },
            ]}
            value={preset}
            onChange={(v) => {
              setPreset(v);
              setProg(0);
              setPlaying(false);
            }}
          />
          <Slider label="Progress" value={prog} onChange={(v) => { setProg(v); setPlaying(false); }} min={0} max={3} step={0.01} format={(v) => `${fmt(v, 2)} / 3`} />
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                if (prog >= 3) setProg(0);
                setPlaying((p) => !p);
              }}
            >
              {playing ? "Pause" : "Play"}
            </Button>
            {[0, 1, 2, 3].map((k) => (
              <Button key={k} variant={stage === k ? "primary" : "secondary"} size="sm" onClick={() => { setPlaying(false); setProg(k); }}>
                {["Circle", "Vᵀ", "Σ", "U"][k]}
              </Button>
            ))}
          </div>
          <Readouts cols={2}>
            <Readout label="σ₁" value={fmt(sv.s1, 3)} color={C.violet} />
            <Readout label="σ₂" value={fmt(sv.s2, 3)} color={C.red} />
          </Readouts>
          <Narration>
            <strong>{STAGE_NAMES[stage]}.</strong> {narr[stage]}
          </Narration>
        </>
      }
    >
      <Plot x={[-3.2, 3.2]} y={[-3.2, 3.2]} width={420} height={420} equal grid axes="origin" ariaLabel="Unit circle transformed stage by stage by V transpose, Sigma and U">
        {(s) => (
          <>
            <Polyline s={s} points={target} color={C.faint} closed />
            <Polyline s={s} points={pts} color={C.blue} closed />
            <Seg s={s} x1={0} y1={0} x2={e1[0]} y2={e1[1]} color={C.orange} />
            <Seg s={s} x1={0} y1={0} x2={e2[0]} y2={e2[1]} color={C.green} />
            <Seg s={s} x1={0} y1={0} x2={mark[0]} y2={mark[1]} color={C.magenta} />
            <Dot s={s} x={mark[0]} y={mark[1]} r={6} color={C.magenta} title="marked point" />
            {final && (
              <>
                <Arrow s={s} to={[sv.s1 * sv.u1[0], sv.s1 * sv.u1[1]]} color={C.violet} label={`σ₁ = ${fmt(sv.s1, 2)}`} />
                <Arrow s={s} to={[sv.s2 * sv.u2[0], sv.s2 * sv.u2[1]]} color={C.red} label={`σ₂ = ${fmt(sv.s2, 2)}`} />
              </>
            )}
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Image SVD (one-sided Jacobi)                                        */
/* ------------------------------------------------------------------ */

const N = 48;

function makeImage(): number[][] {
  const rng = mulberry32(2024);
  const img: number[][] = [];
  for (let i = 0; i < N; i++) {
    const row: number[] = [];
    for (let j = 0; j < N; j++) {
      let v = 0.12 + 0.28 * (j / N) + 0.08 * Math.sin(i / 6);
      // bright disk
      if ((i - 16) ** 2 + (j - 17) ** 2 < 81) v = 0.95;
      // bar with hard edges
      if (i >= 6 && i <= 12 && j >= 30 && j <= 43) v = 0.7;
      // diagonal stripes in the lower band
      if (i >= 30 && i <= 43) v = 0.5 + 0.4 * Math.sin((i + j) * 0.55);
      // hard diagonal line
      if (Math.abs(i - j) <= 1 && i > 20) v = 1;
      v += 0.025 * (rng() - 0.5);
      row.push(Math.min(1, Math.max(0, v)));
    }
    img.push(row);
  }
  return img;
}

type ImgSvd = { U: number[][]; V: number[][]; S: number[] }; // U[r], V[r] are the r-th singular vectors

function svdJacobi(A: number[][]): ImgSvd {
  const m = A.length;
  const n = A[0].length;
  const U = A.map((r) => r.slice());
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let i = 0; i < m; i++) {
          alpha += U[i][p] * U[i][p];
          beta += U[i][q] * U[i][q];
          gamma += U[i][p] * U[i][q];
        }
        if (gamma === 0 || Math.abs(gamma) <= 1e-13 * Math.sqrt(alpha * beta)) continue;
        rotated = true;
        const zeta = (beta - alpha) / (2 * gamma);
        const t = (zeta >= 0 ? 1 : -1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let i = 0; i < m; i++) {
          const up = U[i][p];
          const uq = U[i][q];
          U[i][p] = c * up - s * uq;
          U[i][q] = s * up + c * uq;
        }
        for (let i = 0; i < n; i++) {
          const vp = V[i][p];
          const vq = V[i][q];
          V[i][p] = c * vp - s * vq;
          V[i][q] = s * vp + c * vq;
        }
      }
    }
    if (!rotated) break;
  }
  const norms = Array.from({ length: n }, (_, j) => {
    let t = 0;
    for (let i = 0; i < m; i++) t += U[i][j] * U[i][j];
    return Math.sqrt(t);
  });
  const order = norms.map((_, j) => j).sort((a, b) => norms[b] - norms[a]);
  return {
    S: order.map((j) => norms[j]),
    U: order.map((j) => Array.from({ length: m }, (_, i) => (norms[j] > 1e-12 ? U[i][j] / norms[j] : 0))),
    V: order.map((j) => Array.from({ length: n }, (_, i) => V[i][j])),
  };
}

const IMG = makeImage();
const SVD = svdJacobi(IMG);
const ENERGY = SVD.S.reduce((a, s) => a + s * s, 0);
const FRO = Math.sqrt(ENERGY);

function reconstruct(k: number): number[][] {
  const out = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (let r = 0; r < k; r++) {
    const s = SVD.S[r];
    const u = SVD.U[r];
    const v = SVD.V[r];
    for (let i = 0; i < N; i++) {
      const su = s * u[i];
      for (let j = 0; j < N; j++) out[i][j] += su * v[j];
    }
  }
  return out;
}

function frobDiff(X: number[][], Y: number[][]): number {
  let t = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) t += (X[i][j] - Y[i][j]) ** 2;
  return Math.sqrt(t);
}

// tail[k] = sum of sigma_i^2 for i >= k  (i is 0-based, so k singular values kept)
const TAIL = (() => {
  const t = new Array<number>(N + 1).fill(0);
  for (let i = N - 1; i >= 0; i--) t[i] = t[i + 1] + SVD.S[i] * SVD.S[i];
  return t;
})();

// Baseline: project onto the span of the k largest-norm columns of the image.
const BASELINE = (() => {
  const cols = Array.from({ length: N }, (_, j) => IMG.map((row) => row[j]));
  const order = cols.map((_, j) => j).sort((a, b) => cols[b].reduce((s, x) => s + x * x, 0) - cols[a].reduce((s, x) => s + x * x, 0));
  const basis: number[][] = [];
  const err = [FRO];
  let captured = 0;
  for (let t = 0; t < N; t++) {
    const v = cols[order[t]].slice();
    for (const q of basis) {
      let d = 0;
      for (let i = 0; i < N; i++) d += q[i] * v[i];
      for (let i = 0; i < N; i++) v[i] -= d * q[i];
    }
    const nv = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    if (nv < 1e-9) {
      err.push(Math.sqrt(Math.max(0, ENERGY - captured)));
      continue;
    }
    const q = v.map((x) => x / nv);
    basis.push(q);
    for (let j = 0; j < N; j++) {
      let d = 0;
      for (let i = 0; i < N; i++) d += q[i] * IMG[i][j];
      captured += d * d;
    }
    err.push(Math.sqrt(Math.max(0, ENERGY - captured)));
  }
  return err;
})();

function GrayCanvas({ data, mode, label }: { data: number[][]; mode: "img" | "err"; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const im = ctx.createImageData(N, N);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const v = mode === "img" ? data[i][j] : 1 - Math.min(1, Math.abs(data[i][j]) * 3);
        const g = Math.round(255 * Math.min(1, Math.max(0, v)));
        const o = (i * N + j) * 4;
        im.data[o] = g;
        im.data[o + 1] = g;
        im.data[o + 2] = g;
        im.data[o + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  }, [data, mode]);
  return <canvas ref={ref} width={N} height={N} role="img" aria-label={label} className="w-full rounded-lg border border-black/10" style={{ imageRendering: "pixelated", aspectRatio: "1 / 1" }} />;
}

/* ------------------------------------------------------------------ */
/* Figure 3: low-rank image compression + spectrum                     */
/* ------------------------------------------------------------------ */

export function SvdImageLab() {
  const [k, setK] = useState(5);
  const recon = useMemo(() => reconstruct(k), [k]);
  const diff = useMemo(() => recon.map((row, i) => row.map((v, j) => IMG[i][j] - v)), [recon]);
  const relErr = Math.sqrt(TAIL[k]) / FRO;
  const stored = k * (N + N + 1);
  const full = N * N;
  const kept = 100 * (1 - TAIL[k] / ENERGY);
  const cum = useMemo(() => {
    const pts: [number, number][] = [[0, 0]];
    let acc = 0;
    for (let i = 0; i < N; i++) {
      acc += SVD.S[i] * SVD.S[i];
      pts.push([i + 1, (100 * acc) / ENERGY]);
    }
    return pts;
  }, []);
  const bars = SVD.S.map((s, i) => ({ x0: i + 0.1, x1: i + 0.9, y: s, color: i < k ? C.blue : C.grid, title: `σ${i + 1} = ${fmt(s, 3)}` }));

  return (
    <Figure
      title="Compress an image by keeping k singular values"
      caption="A 48×48 grayscale picture (disk, bar, stripes, diagonal line, light noise). Slide k and watch the reconstruction sharpen. Dark spots on the error image are where the rank-k copy still differs."
      tag="slide"
      controls={
        <>
          <Slider label="Rank k" value={k} onChange={(v) => setK(Math.round(v))} min={1} max={N} step={1} format={(v) => `${Math.round(v)}`} />
          <Readouts cols={4}>
            <Readout label="Relative error" value={`${fmt(100 * relErr, 2)}%`} sub="‖A−Aₖ‖ / ‖A‖" color={C.red} />
            <Readout label="Energy kept" value={`${fmt(kept, 2)}%`} sub="Σσ² kept / total" color={C.green} />
            <Readout label="Numbers stored" value={`${stored}`} sub={`vs ${full} for the pixels`} />
            <Readout label="Storage" value={`${fmt((100 * stored) / full, 0)}%`} sub={stored >= full ? "no saving at this k" : "of the original"} color={stored >= full ? C.red : C.blue} />
          </Readouts>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <div>
          <GrayCanvas data={IMG} mode="img" label="Original 48 by 48 image" />
          <p className="mt-1 text-center text-xs text-[color:var(--muted)]">Original A</p>
        </div>
        <div>
          <GrayCanvas data={recon} mode="img" label={`Rank ${k} reconstruction`} />
          <p className="mt-1 text-center text-xs text-[color:var(--muted)]">{`Rank-${k} copy Aₖ`}</p>
        </div>
        <div>
          <GrayCanvas data={diff} mode="err" label="Error image, darker means larger error" />
          <p className="mt-1 text-center text-xs text-[color:var(--muted)]">Error A − Aₖ (×3)</p>
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-1 text-sm font-semibold">Singular values σᵢ</p>
          <Plot x={[0, N]} y={[0, SVD.S[0] * 1.05]} width={380} height={240} axes="frame" xLabel="index i" yLabel="σᵢ" ariaLabel="Singular value spectrum of the image">
            {(s) => (
              <>
                <Bars s={s} data={bars} />
                <VLine s={s} x={k} color={C.orange} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold">Cumulative energy (Σσ² share)</p>
          <Plot x={[0, N]} y={[0, 100]} width={380} height={240} axes="frame" grid xLabel="k" yLabel="% of ‖A‖²" formatY={(v) => `${v}%`} ariaLabel="Cumulative energy captured by the first k singular values">
            {(s) => (
              <>
                <Polyline s={s} points={cum} color={C.blue} />
                <VLine s={s} x={k} color={C.orange} />
                <Dot s={s} x={k} y={cum[k][1]} r={5} color={C.orange} title={`k = ${k}`} />
                <Label s={s} x={k} y={cum[k][1]} dx={8} dy={16} color={C.orange}>{`${fmt(cum[k][1], 1)}%`}</Label>
              </>
            )}
          </Plot>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: Eckart-Young                                              */
/* ------------------------------------------------------------------ */

export function SvdOptimality() {
  const [k, setK] = useState(8);
  const direct = useMemo(() => frobDiff(IMG, reconstruct(k)), [k]);
  const formula = Math.sqrt(TAIL[k]);
  const base = BASELINE[k];
  const svdCurve = useMemo(() => Array.from({ length: N + 1 }, (_, i) => [i, Math.sqrt(TAIL[i])] as [number, number]), []);
  const baseCurve = useMemo(() => BASELINE.map((e, i) => [i, e] as [number, number]), []);

  return (
    <Figure
      title="Eckart–Young: no rank-k matrix gets closer"
      caption="The SVD truncation's error is exactly the square root of the sum of the discarded σ². The rival keeps the k largest-norm columns of the image and projects everything onto their span, which is also a rank-k approximation."
      tag="verify"
      controls={
        <>
          <Slider label="Rank k" value={k} onChange={(v) => setK(Math.round(v))} min={1} max={N - 1} step={1} format={(v) => `${Math.round(v)}`} />
          <Readouts cols={3}>
            <Readout label="‖A − Aₖ‖_F (measured)" value={fmt(direct, 4)} sub="rebuilt pixel by pixel" color={C.blue} />
            <Readout label="√(σₖ₊₁² + … + σ₄₈²)" value={fmt(formula, 4)} sub="from the spectrum alone" color={C.violet} />
            <Readout label="Column-subset rival" value={fmt(base, 4)} sub={`${fmt(base / Math.max(formula, 1e-12), 2)}× worse`} color={C.red} />
          </Readouts>
        </>
      }
    >
      <Legend
        items={[
          { label: "SVD truncation (optimal)", color: C.blue },
          { label: "Best-column subset projection", color: C.red, dash: true },
        ]}
      />
      <Plot x={[0, N]} y={[0, FRO * 1.03]} width={560} height={300} axes="frame" grid xLabel="rank k" yLabel="Frobenius error" ariaLabel="Approximation error versus rank for SVD truncation and a column-subset baseline">
        {(s) => (
          <>
            <Polyline s={s} points={baseCurve} color={C.red} />
            <Polyline s={s} points={svdCurve} color={C.blue} />
            <VLine s={s} x={k} color={C.orange} />
            <Dot s={s} x={k} y={base} r={5} color={C.red} title="rival" />
            <Dot s={s} x={k} y={formula} r={5} color={C.blue} title="SVD" />
          </>
        )}
      </Plot>
    </Figure>
  );
}
