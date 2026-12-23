"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Arrow, Bars, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32, randn } from "@/lib/rng";

/* ---------- shared numerics ---------- */

/** Cyclic Jacobi eigenvalue algorithm for a symmetric matrix. Returns eigenvalues descending, eigenvectors as rows. */
function jacobiEig(Ain: number[][]): { values: number[]; vectors: number[][] } {
  const n = Ain.length;
  const A = Ain.map((r) => r.slice());
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 80; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p];
          const akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k];
          const aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p];
          const vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
  const values = order.map((i) => A[i][i]);
  const vectors = order.map((i) => {
    const v = V.map((row) => row[i]);
    // sign convention: largest-magnitude entry positive
    let big = 0;
    for (let k = 1; k < n; k++) if (Math.abs(v[k]) > Math.abs(v[big])) big = k;
    return v[big] < 0 ? v.map((x) => -x) : v;
  });
  return { values, vectors };
}

/** Column-center (and optionally z-score) an n x d matrix. */
function prepare(X: number[][], standardize: boolean): number[][] {
  const n = X.length;
  const d = X[0].length;
  const mu = Array.from({ length: d }, (_, j) => X.reduce((s, r) => s + r[j], 0) / n);
  const sd = Array.from({ length: d }, (_, j) => Math.sqrt(X.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / (n - 1)));
  return X.map((r) => r.map((v, j) => (v - mu[j]) / (standardize ? sd[j] : 1)));
}

/** Sample covariance of an already-centered n x d matrix. */
function covOf(Xc: number[][]): number[][] {
  const n = Xc.length;
  const d = Xc[0].length;
  const S = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  for (const r of Xc) for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) S[i][j] += (r[i] * r[j]) / (n - 1);
  return S;
}

const deg2rad = (d: number) => (d * Math.PI) / 180;
const pctStr = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`;

/* ---------- Figure 1: find the best direction ---------- */

const CLOUD1: number[][] = (() => {
  const rng = mulberry32(2024);
  const a = deg2rad(28);
  const pts: number[][] = [];
  for (let i = 0; i < 45; i++) {
    const z1 = randn(rng) * 1.9;
    const z2 = randn(rng) * 0.6;
    pts.push([z1 * Math.cos(a) - z2 * Math.sin(a), z1 * Math.sin(a) + z2 * Math.cos(a)]);
  }
  return prepare(pts, false);
})();
const S1 = covOf(CLOUD1);
const E1 = jacobiEig(S1);
const T1 = S1[0][0] + S1[1][1];
const PC1_DEG = ((Math.atan2(E1.vectors[0][1], E1.vectors[0][0]) * 180) / Math.PI + 360) % 180;
const varAt = (deg: number) => {
  const c = Math.cos(deg2rad(deg));
  const s = Math.sin(deg2rad(deg));
  return S1[0][0] * c * c + 2 * S1[0][1] * c * s + S1[1][1] * s * s;
};

export function BestDirectionGame() {
  const [theta, setTheta] = useState(100);
  const [animating, setAnimating] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useAnimationFrame(animating, (dt) => {
    let d = (((PC1_DEG - theta) % 180) + 180) % 180;
    if (d > 90) d -= 180;
    if (Math.abs(d) < 0.25) {
      setTheta((((theta + d) % 360) + 360) % 360);
      setAnimating(false);
      return;
    }
    setTheta((((theta + d * (1 - Math.exp(-6 * dt))) % 360) + 360) % 360);
  });

  const u = [Math.cos(deg2rad(theta)), Math.sin(deg2rad(theta))];
  const v = varAt(theta);
  const e = T1 - v;
  const best = E1.values[0];
  const phase = theta % 180;
  let off = Math.abs(phase - PC1_DEG);
  off = Math.min(off, 180 - off);
  const projs = useMemo(
    () =>
      CLOUD1.map((p) => {
        const t = p[0] * u[0] + p[1] * u[1];
        return { p, q: [t * u[0], t * u[1]] as [number, number] };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theta],
  );

  return (
    <Figure
      title="Find the direction that keeps the most information"
      caption="Drag the handle (or use the slider). Every point is dropped straight onto your line. Watch how the two numbers trade off."
      controls={
        <ControlGrid cols={2}>
          <Slider
            label="Line angle"
            value={theta}
            onChange={(x) => {
              setAnimating(false);
              setTheta(x);
            }}
            min={0}
            max={359}
            step={1}
            format={(x) => `${x.toFixed(0)}°`}
          />
          <div className="flex items-end gap-2">
            <Button
              onClick={() => {
                setRevealed(true);
                setAnimating(true);
              }}
            >
              Reveal PC1
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setAnimating(false);
                setRevealed(false);
                setTheta(100);
              }}
            >
              Reset
            </Button>
          </div>
        </ControlGrid>
      }
    >
      <Plot x={[-5.5, 5.5]} y={[-3.3, 3.3]} ariaLabel="Centered 2D cloud with a rotatable line, projections and perpendicular errors" grid>
        {(s) => (
          <>
            {revealed && <Seg s={s} x1={-7 * E1.vectors[0][0]} y1={-7 * E1.vectors[0][1]} x2={7 * E1.vectors[0][0]} y2={7 * E1.vectors[0][1]} color={C.green} width={6} opacity={0.3} />}
            {projs.map((r, i) => (
              <Seg key={`e${i}`} s={s} x1={r.p[0]} y1={r.p[1]} x2={r.q[0]} y2={r.q[1]} color={C.orange} width={1.5} opacity={0.85} />
            ))}
            <Seg s={s} x1={-7 * u[0]} y1={-7 * u[1]} x2={7 * u[0]} y2={7 * u[1]} color={C.blue} width={2.5} />
            {projs.map((r, i) => (
              <Dot key={`q${i}`} s={s} x={r.q[0]} y={r.q[1]} r={2.6} color={C.blue} stroke="none" strokeWidth={0} />
            ))}
            {CLOUD1.map((p, i) => (
              <Dot key={`p${i}`} s={s} x={p[0]} y={p[1]} r={3.6} color={C.muted} />
            ))}
            <DragPoint
              s={s}
              x={4.4 * u[0]}
              y={4.4 * u[1]}
              color={C.blue}
              r={9}
              label="drag"
              onChange={(x, y) => {
                setAnimating(false);
                const t = (Math.atan2(y, x) * 180) / Math.PI;
                setTheta(((t % 360) + 360) % 360);
              }}
            />
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "your line (a unit direction u)", color: C.blue },
          { label: "projection onto the line", color: C.blue, shape: "dot" },
          { label: "reconstruction error (perpendicular)", color: C.orange },
          ...(revealed ? [{ label: "PC1 = top eigenvector of the covariance", color: C.green }] : []),
        ]}
      />
      <Readouts cols={4}>
        <Readout label="Projected variance" value={fmt(v, 2)} color={C.blue} sub={`${pctStr(v / T1)} of total`} />
        <Readout label="Mean squared error" value={fmt(e, 2)} color={C.orange} sub={`${pctStr(e / T1)} of total`} />
        <Readout label="Sum (always)" value={fmt(v + e, 2)} sub="= trace of covariance" />
        <Readout label="Off from the best" value={`${off.toFixed(1)}°`} color={off < 3 ? C.green : undefined} sub={revealed ? `PC1 variance ${fmt(best, 2)}` : "reveal to compare"} />
      </Readouts>
      <div className="mt-3">
        <Plot
          x={[0, 180]}
          y={[0, T1 * 1.05]}
          height={190}
          axes="frame"
          xTicks={[0, 45, 90, 135, 180]}
          formatX={(t) => `${t}°`}
          xLabel="line angle (a line at 10° and at 190° is the same line)"
          ariaLabel="Projected variance and error as a function of line angle"
        >
          {(s) => (
            <>
              <FnPath s={s} f={varAt} from={0} to={180} color={C.blue} />
              <FnPath s={s} f={(t) => T1 - varAt(t)} from={0} to={180} color={C.orange} />
              <VLine s={s} x={phase} color={C.faint} />
              <Dot s={s} x={phase} y={v} r={5} color={C.blue} />
              <Dot s={s} x={phase} y={e} r={5} color={C.orange} />
              {revealed && <VLine s={s} x={PC1_DEG} color={C.green} />}
            </>
          )}
        </Plot>
        <Legend className="mt-1" items={[{ label: "projected variance (maximize)", color: C.blue }, { label: "reconstruction error (minimize)", color: C.orange }]} />
      </div>
    </Figure>
  );
}

/* ---------- Figure 2: covariance ellipse ---------- */

const Z2: number[][] = (() => {
  const rng = mulberry32(77);
  return Array.from({ length: 150 }, () => [randn(rng), randn(rng)]);
})();

export function CovarianceEllipse() {
  const [s1, setS1] = useState(2.4);
  const [s2, setS2] = useState(0.9);
  const [rot, setRot] = useState(35);

  const { pts, S, eig } = useMemo(() => {
    const a = deg2rad(rot);
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const raw = Z2.map(([z1, z2]) => [z1 * s1 * c - z2 * s2 * sn, z1 * s1 * sn + z2 * s2 * c]);
    const centered = prepare(raw, false);
    const cov = covOf(centered);
    return { pts: centered, S: cov, eig: jacobiEig(cov) };
  }, [s1, s2, rot]);

  const [l1, l2] = eig.values;
  const [v1, v2] = eig.vectors;
  const r1 = Math.sqrt(l1);
  const r2 = Math.sqrt(l2);
  const ring = (k: number) =>
    Array.from({ length: 73 }, (_, i) => {
      const t = (i / 72) * 2 * Math.PI;
      const a = k * r1 * Math.cos(t);
      const b = k * r2 * Math.sin(t);
      return [a * v1[0] + b * v2[0], a * v1[1] + b * v2[1]] as [number, number];
    });

  return (
    <Figure
      title="The covariance matrix as an ellipse"
      caption="Eigenvectors of the covariance point along the ellipse axes; each axis has length proportional to the square root of its eigenvalue."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Spread along main axis" value={s1} onChange={setS1} min={0.4} max={3} step={0.1} format={(x) => x.toFixed(1)} />
          <Slider label="Spread along the other axis" value={s2} onChange={setS2} min={0.4} max={3} step={0.1} format={(x) => x.toFixed(1)} />
          <Slider label="Rotation" value={rot} onChange={setRot} min={0} max={180} step={1} format={(x) => `${x.toFixed(0)}°`} />
        </ControlGrid>
      }
    >
      <Plot x={[-8, 8]} y={[-4.8, 4.8]} ariaLabel="Point cloud with covariance ellipse and eigenvector arrows" grid>
        {(s) => (
          <>
            {pts.map((p, i) => (
              <Dot key={i} s={s} x={p[0]} y={p[1]} r={3} color={C.muted} opacity={0.75} />
            ))}
            <Polyline s={s} points={ring(2)} closed color={C.violet} width={1.5} dash="5 4" />
            <Polyline s={s} points={ring(1)} closed color={C.violet} width={2.25} fill={C.violet} fillOpacity={0.1} />
            <Arrow s={s} to={[r1 * v1[0], r1 * v1[1]]} color={C.blue} label="√λ₁ · v₁" />
            <Arrow s={s} to={[r2 * v2[0], r2 * v2[1]]} color={C.orange} label="√λ₂ · v₂" />
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "1 standard-deviation ellipse", color: C.violet },
          { label: "2 standard deviations", color: C.violet, dash: true },
          { label: "PC1 direction", color: C.blue },
          { label: "PC2 direction", color: C.orange },
        ]}
      />
      <Readouts cols={3}>
        <Readout label="Covariance matrix" value={`[${fmt(S[0][0], 2)}, ${fmt(S[0][1], 2)}; ${fmt(S[1][0], 2)}, ${fmt(S[1][1], 2)}]`} sub="sample, divides by n−1" />
        <Readout label="Eigenvalues λ₁, λ₂" value={`${fmt(l1, 2)}, ${fmt(l2, 2)}`} sub={`trace = ${fmt(S[0][0] + S[1][1], 2)} = λ₁ + λ₂`} />
        <Readout label="PC1 explains" value={pctStr(l1 / (l1 + l2))} color={C.blue} sub={`PC1 angle ${((Math.atan2(v1[1], v1[0]) * 180) / Math.PI + 360) % 180 < 0.05 ? "0" : (((Math.atan2(v1[1], v1[0]) * 180) / Math.PI + 360) % 180).toFixed(0)}°`} />
      </Readouts>
    </Figure>
  );
}

/* ---------- Figure 3: scree plot ---------- */

const D3 = 8;
const DATA3: number[][] = (() => {
  const rng = mulberry32(99);
  const W = [
    [1.6, 1.4, 1.2, 1.0, 0.3, 0.0, 0.2, 0.1],
    [0.0, 0.2, 0.0, 0.9, 1.3, 1.1, 0.1, 0.0],
    [0.1, 0.0, 0.2, 0.0, 0.0, 0.7, 1.0, 0.9],
  ];
  return Array.from({ length: 240 }, () => {
    const z = [randn(rng), randn(rng), randn(rng)];
    return Array.from({ length: D3 }, (_, j) => z[0] * W[0][j] + z[1] * W[1][j] + z[2] * W[2][j] + randn(rng) * 0.45);
  });
})();
const XC3 = prepare(DATA3, false);
const E3 = jacobiEig(covOf(XC3));
const TOT3 = E3.values.reduce((a, b) => a + b, 0);
const CUM3 = E3.values.map((_, i) => E3.values.slice(0, i + 1).reduce((a, b) => a + b, 0) / TOT3);

export function ScreePlot() {
  const [k, setK] = useState(3);
  const err = useMemo(() => {
    let sum = 0;
    for (const x of XC3) {
      const xh = new Array<number>(D3).fill(0);
      for (let j = 0; j < k; j++) {
        let sc = 0;
        for (let m = 0; m < D3; m++) sc += x[m] * E3.vectors[j][m];
        for (let m = 0; m < D3; m++) xh[m] += sc * E3.vectors[j][m];
      }
      for (let m = 0; m < D3; m++) sum += (x[m] - xh[m]) ** 2;
    }
    return sum / (XC3.length - 1);
  }, [k]);
  const k90 = CUM3.findIndex((c) => c >= 0.9) + 1;

  return (
    <Figure
      title="Scree plot and cumulative explained variance"
      caption="240 samples of 8 correlated features, built from 3 hidden factors plus noise. Pick k and see what you keep."
      controls={<Slider label="Components kept (k)" value={k} onChange={setK} min={1} max={D3} step={1} format={(x) => `${x}`} />}
    >
      <Plot
        x={[0.4, D3 + 0.6]}
        y={[0, 1.05]}
        height={300}
        xTicks={[1, 2, 3, 4, 5, 6, 7, 8]}
        formatX={(t) => `PC${t}`}
        formatY={(t) => `${Math.round(t * 100)}%`}
        axes="frame"
        ariaLabel="Bars of explained variance ratio per component and a cumulative line"
      >
        {(s) => (
          <>
            <HLine s={s} y={0.9} color={C.faint} />
            <Label s={s} x={D3 + 0.5} y={0.9} dy={-6} anchor="end" color={C.muted} size={11}>90% line</Label>
            <Bars
              s={s}
              data={E3.values.map((l, i) => ({
                x0: i + 0.6,
                x1: i + 1.4,
                y: l / TOT3,
                color: i < k ? C.blue : C.grid,
                title: `${`PC${i + 1}`}: ${pctStr(l / TOT3)}`,
              }))}
            />
            <Polyline s={s} points={CUM3.map((c, i) => [i + 1, c] as [number, number])} color={C.orange} width={2.25} />
            {CUM3.map((c, i) => (
              <Dot key={i} s={s} x={i + 1} y={c} r={i + 1 === k ? 6.5 : 4} color={C.orange} />
            ))}
          </>
        )}
      </Plot>
      <Legend className="mt-2" items={[{ label: "variance ratio λᵢ / Σλ (kept in blue)", color: C.blue, shape: "box" }, { label: "cumulative explained variance", color: C.orange }]} />
      <Readouts cols={4}>
        <Readout label="Variance kept" value={pctStr(CUM3[k - 1])} color={C.orange} />
        <Readout label="Variance discarded" value={fmt(E3.values.slice(k).reduce((a, b) => a + b, 0), 2)} sub={`of ${fmt(TOT3, 2)} total`} />
        <Readout label="Reconstruction MSE" value={fmt(err, 2)} sub="per sample, from actual x̂" />
        <Readout label="Smallest k for 90%" value={`${k90}`} color={C.green} sub={`of ${D3} features`} />
      </Readouts>
    </Figure>
  );
}

/* ---------- Figure 4: scale hijacks PC1 ---------- */

const FEATS = ["income ($)", "hours / week", "tenure (yrs)", "satisfaction (1-10)"];
const DATA4: number[][] = (() => {
  const rng = mulberry32(31337);
  return Array.from({ length: 200 }, () => {
    const L = randn(rng);
    return [
      55000 + 15000 * (0.25 * L + 0.97 * randn(rng)),
      40 + 6 * (0.8 * L + 0.6 * randn(rng)),
      8 + 4 * (0.85 * L + 0.53 * randn(rng)),
      6 + 1.5 * (0.75 * L + 0.66 * randn(rng)),
    ];
  });
})();

export function StandardizeHijack() {
  const [mode, setMode] = useState<"raw" | "std">("raw");
  const std = mode === "std";
  const { eig, sds } = useMemo(() => {
    const Xc = prepare(DATA4, std);
    const S = covOf(Xc);
    return { eig: jacobiEig(S), sds: S.map((r, i) => Math.sqrt(r[i])) };
  }, [std]);
  const tot = eig.values.reduce((a, b) => a + b, 0);
  const v1 = eig.vectors[0];
  const share = (i: number) => eig.values[i] / tot;

  return (
    <Figure
      title="Units decide who wins PC1"
      caption="Raw PCA chases whichever column has the biggest numbers. Standardizing puts every feature on the same footing before looking for structure."
      controls={
        <div className="flex flex-wrap items-center gap-4">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: "raw", label: "Centered only" },
              { value: "std", label: "Standardized (z-scores)" },
            ]}
          />
        </div>
      }
    >
      <div className="space-y-2" role="img" aria-label="PC1 loadings per feature">
        <div className="text-xs font-medium text-zinc-600">PC1 loadings (the entries of v₁)</div>
        {FEATS.map((f, i) => {
          const w = Math.abs(v1[i]) * 50;
          const pos = v1[i] >= 0;
          return (
            <div key={f} className="flex items-center gap-3 text-xs max-sm:gap-2">
              <div className="w-36 shrink-0 text-zinc-700 max-sm:w-20 max-sm:leading-tight">{f}</div>
              <div className="relative h-5 flex-1 rounded bg-zinc-100">
                <div className="absolute inset-y-0 left-1/2 w-px bg-zinc-400" />
                <div
                  className="absolute inset-y-0.5 rounded-sm"
                  style={{ backgroundColor: pos ? C.blue : C.orange, left: pos ? "50%" : `${(50 - w).toFixed(2)}%`, width: `${w.toFixed(2)}%` }}
                />
              </div>
              <div className="w-14 shrink-0 text-right tabular-nums text-zinc-700 max-sm:w-11">{fmt(v1[i], 3)}</div>
              <div className="w-24 shrink-0 text-right tabular-nums text-zinc-500 max-sm:w-[4.2rem]">sd {sds[i] >= 100 ? sds[i].toFixed(0) : sds[i].toFixed(2)}</div>
            </div>
          );
        })}
      </div>
      <Readouts cols={4}>
        <Readout label="PC1 explains" value={pctStr(share(0))} color={C.blue} />
        <Readout label="PC2 explains" value={pctStr(share(1))} />
        <Readout label="PC3 explains" value={pctStr(share(2))} />
        <Readout label="Income's loading on PC1" value={fmt(Math.abs(v1[0]), 3)} color={Math.abs(v1[0]) > 0.9 ? C.red : C.green} sub={Math.abs(v1[0]) > 0.9 ? "hijacked by units" : "just one voice among four"} />
      </Readouts>
    </Figure>
  );
}
