"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Dot, Label, Plot, Seg, eventToData, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, diverging, mix } from "@/components/viz/colors";
import { eigSym2 } from "@/lib/linalg";
import { clamp } from "@/lib/stats";
import { fmt } from "@/lib/format";

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/* ------------------------------------------------------------------ */
/* Shared: marching-squares contours                                   */
/* ------------------------------------------------------------------ */

type ContourSet = { level: number; segs: number[] }[];

function contourSegs(
  f: (x: number, y: number) => number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  n: number,
  levels: number[],
): ContourSet {
  const dx = (x1 - x0) / n;
  const dy = (y1 - y0) / n;
  const g: number[][] = [];
  for (let j = 0; j <= n; j++) {
    const row: number[] = [];
    for (let i = 0; i <= n; i++) row.push(f(x0 + i * dx, y0 + j * dy));
    g.push(row);
  }
  return levels.map((level) => {
    const segs: number[] = [];
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const v00 = g[j][i];
        const v10 = g[j][i + 1];
        const v11 = g[j + 1][i + 1];
        const v01 = g[j + 1][i];
        const px = x0 + i * dx;
        const py = y0 + j * dy;
        const pts: [number, number][] = [];
        // bottom, right, top, left
        if (v00 < level !== v10 < level) pts.push([px + ((level - v00) / (v10 - v00)) * dx, py]);
        if (v10 < level !== v11 < level) pts.push([px + dx, py + ((level - v10) / (v11 - v10)) * dy]);
        if (v01 < level !== v11 < level) pts.push([px + ((level - v01) / (v11 - v01)) * dx, py + dy]);
        if (v00 < level !== v01 < level) pts.push([px, py + ((level - v00) / (v01 - v00)) * dy]);
        if (pts.length === 2) {
          segs.push(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
        } else if (pts.length === 4) {
          segs.push(pts[0][0], pts[0][1], pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
        }
      }
    }
    return { level, segs };
  });
}

function Contours({ s, data, color }: { s: Scale; data: ContourSet; color: (level: number, idx: number) => string }) {
  return (
    <g>
      {data.map((c, idx) => {
        let d = "";
        for (let k = 0; k + 3 < c.segs.length; k += 4) {
          d += `M${s.x(c.segs[k])} ${s.y(c.segs[k + 1])}L${s.x(c.segs[k + 2])} ${s.y(c.segs[k + 3])}`;
        }
        return <path key={idx} d={d} fill="none" stroke={color(c.level, idx)} strokeWidth={1.4} strokeLinecap="round" />;
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: chord test in 1D                                          */
/* ------------------------------------------------------------------ */

type Curve = {
  id: string;
  label: string;
  f: (x: number) => number;
  d2: (x: number) => number;
  xr: [number, number];
  yr: [number, number];
  p: number;
  q: number;
};

const CURVES: Curve[] = [
  { id: "sq", label: "x²", f: (x) => x * x, d2: () => 2, xr: [-3, 3], yr: [-1, 9], p: -1.5, q: 1.8 },
  { id: "abs", label: "|x|", f: (x) => Math.abs(x), d2: () => 0, xr: [-3, 3], yr: [-0.5, 3.5], p: -2, q: 1.5 },
  { id: "x4", label: "x⁴", f: (x) => x ** 4, d2: (x) => 12 * x * x, xr: [-2.5, 2.5], yr: [-4, 40], p: -1.5, q: 1.5 },
  { id: "sin", label: "sin x", f: (x) => Math.sin(x), d2: (x) => -Math.sin(x), xr: [-1, 7.5], yr: [-1.6, 1.6], p: 0.5, q: 2.6 },
  { id: "cube", label: "x³", f: (x) => x ** 3, d2: (x) => 6 * x, xr: [-2.5, 2.5], yr: [-16, 16], p: -1.5, q: 1.5 },
  { id: "lse", label: "log(eˣ+e⁻ˣ)", f: (x) => Math.log(Math.exp(x) + Math.exp(-x)), d2: (x) => 1 / Math.cosh(x) ** 2, xr: [-3, 3], yr: [-0.5, 3.6], p: -2, q: 1.5 },
];

export function ChordTest() {
  const [id, setId] = useState("sq");
  const base = CURVES.find((c) => c.id === id) ?? CURVES[0];
  const [pq, setPq] = useState<[number, number]>([base.p, base.q]);

  const pick = (v: string) => {
    const c = CURVES.find((k) => k.id === v) ?? CURVES[0];
    setId(v);
    setPq([c.p, c.q]);
  };

  const { f, d2, xr } = base;
  const lo = Math.min(pq[0], pq[1]);
  const hi = Math.max(pq[0], pq[1]);

  const info = useMemo(() => {
    const flo = f(lo);
    const fhi = f(hi);
    const span = Math.max(hi - lo, 1e-9);
    const chord = (t: number) => flo + ((fhi - flo) * (t - lo)) / span;
    const N = 160;
    const regions: [number, number][][] = [];
    let cur: [number, number][] = [];
    let maxViol = 0;
    let minD2 = Infinity;
    for (let k = 0; k <= N; k++) {
      const t = lo + (span * k) / N;
      const gap = f(t) - chord(t);
      minD2 = Math.min(minD2, d2(t));
      if (gap > 1e-9) {
        cur.push([t, f(t)]);
        maxViol = Math.max(maxViol, gap);
      } else if (cur.length) {
        regions.push(cur);
        cur = [];
      }
    }
    if (cur.length) regions.push(cur);
    return { chord, regions, maxViol, minD2 };
  }, [f, d2, lo, hi]);

  const violated = info.maxViol > 1e-6;
  const mid = (lo + hi) / 2;

  return (
    <Figure
      title={"String test: does the chord stay above the curve?"}
      caption="Drag the two dots along the curve. The chord is the straight string between them. Convex means NO string ever dips below the curve. Red shading shows where the curve pokes above it."
      controls={
        <Segmented
          label={"Function"}
          size="sm"
          value={id}
          onChange={pick}
          options={CURVES.map((c) => ({ value: c.id, label: c.label }))}
        />
      }
    >
      <Plot x={xr} y={base.yr} ariaLabel="Curve with a string (chord) between two points you can drag" axes="origin" grid>
        {(s) => {
          const xa = xr[0];
          const xb = xr[1];
          let d = "";
          const M = 140;
          for (let k = 0; k <= M; k++) {
            const x = xa + ((xb - xa) * k) / M;
            d += `${k === 0 ? "M" : "L"}${s.x(x)} ${s.y(f(x))}`;
          }
          return (
            <g>
              <path d={d} fill="none" stroke={C.blue} strokeWidth={2.6} />
              {info.regions.map((reg, idx) => {
                let p = "";
                reg.forEach(([x, y], k) => {
                  p += `${k === 0 ? "M" : "L"}${s.x(x)} ${s.y(y)}`;
                });
                for (let k = reg.length - 1; k >= 0; k--) {
                  p += `L${s.x(reg[k][0])} ${s.y(info.chord(reg[k][0]))}`;
                }
                return <path key={idx} d={`${p}Z`} fill={C.red} fillOpacity={0.35} stroke="none" />;
              })}
              <Seg s={s} x1={lo} y1={f(lo)} x2={hi} y2={f(hi)} color={violated ? C.red : C.green} width={2.4} />
              <DragPoint
                s={s}
                x={pq[0]}
                y={f(pq[0])}
                lock="x"
                xRange={xr}
                color={C.orange}
                label="p"
                onChange={(x) => setPq([clamp(x, xr[0], xr[1]), pq[1]])}
              />
              <DragPoint
                s={s}
                x={pq[1]}
                y={f(pq[1])}
                lock="x"
                xRange={xr}
                color={C.violet}
                label="q"
                onChange={(x) => setPq([pq[0], clamp(x, xr[0], xr[1])])}
              />
            </g>
          );
        }}
      </Plot>
      <Readouts cols={4}>
        <Readout label={"String vs curve"} value={violated ? "curve pokes above" : "string on top"} color={violated ? C.red : C.green} sub={violated ? "not convex on [p, q]" : "this string passes"} />
        <Readout label="Biggest poke" value={fmt(info.maxViol, 3)} sub="curve minus string" />
        <Readout label={"f″ in the middle"} value={id === "abs" && Math.abs(mid) < 1e-9 ? "corner" : fmt(d2(mid), 3)} />
        <Readout label={"lowest f″ on [p, q]"} value={id === "abs" ? "0 (corner at 0)" : fmt(info.minD2, 3)} color={info.minD2 >= -1e-9 ? C.green : C.red} sub={info.minD2 >= -1e-9 ? "never below 0" : "goes below 0"} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: quadratic surface explorer                                */
/* ------------------------------------------------------------------ */

type Verdict = { name: string; color: string; note: string };

function classifyEig(l1: number, l2: number): Verdict {
  const tol = 0.08;
  const z1 = Math.abs(l1) < tol;
  const z2 = Math.abs(l2) < tol;
  if (z1 && z2) return { name: "Flat plane", color: C.muted, note: "H ≈ 0: no bending at all" };
  if (z2) return l1 > 0 ? { name: "Flat valley", color: C.aqua, note: "convex, with a whole line of lowest points" } : { name: "Flat ridge", color: C.magenta, note: "a whole line of highest points" };
  if (l1 > 0 && l2 > 0) return { name: "Bowl", color: C.blue, note: "both λ positive: one lowest point" };
  if (l1 < 0 && l2 < 0) return { name: "Dome", color: C.magenta, note: "both λ negative: one highest point" };
  return { name: "Saddle", color: C.orange, note: "opposite signs: up one way, down another" };
}

function Wireframe({ a, b, c, az }: { a: number; b: number; c: number; az: number }) {
  const lines = useMemo(() => {
    const n = 12;
    const L = 2;
    const f = (x: number, y: number) => 0.5 * (a * x * x + 2 * b * x * y + c * y * y);
    let zmax = 2;
    for (const [x, y] of [[L, L], [L, -L], [-L, L], [-L, -L], [L, 0], [0, L], [-L, 0], [0, -L]]) zmax = Math.max(zmax, Math.abs(f(x, y)));
    const phi = (az * Math.PI) / 180;
    const sp = Math.sin(phi);
    const cp = Math.cos(phi);
    const elev = 0.55;
    const proj = (x: number, y: number): [number, number, number] => {
      const z = (f(x, y) / zmax) * 1.9;
      const xr = x * cp - y * sp;
      const yr = x * sp + y * cp;
      return [150 + xr * 52, 118 + yr * 52 * elev - z * 52 * 0.95, z];
    };
    const out: { x1: number; y1: number; x2: number; y2: number; col: string }[] = [];
    const step = (2 * L) / n;
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j < n; j++) {
        const u = -L + i * step;
        const v0 = -L + j * step;
        const v1 = v0 + step;
        const A = proj(u, v0);
        const B = proj(u, v1);
        out.push({ x1: r3(A[0]), y1: r3(A[1]), x2: r3(B[0]), y2: r3(B[1]), col: diverging(clamp((A[2] + B[2]) / 3.4, -1, 1)) });
        const A2 = proj(v0, u);
        const B2 = proj(v1, u);
        out.push({ x1: r3(A2[0]), y1: r3(A2[1]), x2: r3(B2[0]), y2: r3(B2[1]), col: diverging(clamp((A2[2] + B2[2]) / 3.4, -1, 1)) });
      }
    }
    return out;
  }, [a, b, c, az]);
  return (
    <svg viewBox="0 0 300 250" className="w-full rounded-lg border border-zinc-200 bg-white" role="img" aria-label={"3D-style net drawing of the surface"}>
      {lines.map((l, i) => (
        <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.col} strokeWidth={1.2} />
      ))}
    </svg>
  );
}

const PRESETS: { id: string; label: string; v: [number, number, number] }[] = [
  { id: "bowl", label: "Bowl", v: [2, 0.5, 1] },
  { id: "dome", label: "Dome", v: [-2, 0.5, -1] },
  { id: "saddle", label: "Saddle", v: [1, 0, -1] },
  { id: "valley", label: "Flat valley", v: [1.5, 1.5, 1.5] },
  { id: "tilt", label: "Tilted bowl", v: [2, 1.6, 2] },
];

export function QuadraticExplorer() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(0.5);
  const [c, setC] = useState(1);
  const [az, setAz] = useState(35);

  const eig = eigSym2([[a, b], [b, c]]);
  const [l1, l2] = eig.values;
  const verdict = classifyEig(l1, l2);
  const det = a * c - b * b;
  const data = useMemo(
    () => contourSegs((x, y) => 0.5 * (a * x * x + 2 * b * x * y + c * y * y), -2, 2, -2, 2, 56, [-3, -2, -1, -0.5, -0.15, 0, 0.15, 0.5, 1, 2, 3]),
    [a, b, c],
  );
  const bothSame = l1 * l2 > 0 && Math.abs(l1) > 0.08 && Math.abs(l2) > 0.08;
  const kappa = bothSame ? Math.max(Math.abs(l1), Math.abs(l2)) / Math.min(Math.abs(l1), Math.abs(l2)) : null;

  return (
    <Figure
      title="Hessian explorer: f(x, y) = ½ (a x² + 2b xy + c y²)"
      caption="The Hessian is H = [[a, b], [b, c]]. Its eigenvalues λ (“lambda”) say how the surface bends along the dashed lines: blue = bends up, orange = bends down."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant="secondary"
                onClick={() => {
                  setA(p.v[0]);
                  setB(p.v[1]);
                  setC(p.v[2]);
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <ControlGrid cols={4}>
            <Slider label="a  (H₁₁)" value={a} onChange={setA} min={-3} max={3} step={0.1} format={(v) => fmt(v, 1)} />
            <Slider label="b  (H₁₂)" value={b} onChange={setB} min={-3} max={3} step={0.1} format={(v) => fmt(v, 1)} />
            <Slider label="c  (H₂₂)" value={c} onChange={setC} min={-3} max={3} step={0.1} format={(v) => fmt(v, 1)} />
            <Slider label="Turn the 3D view" value={az} onChange={setAz} min={-90} max={90} step={1} format={(v) => `${Math.round(v)}°`} />
          </ControlGrid>
        </div>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Plot x={[-2, 2]} y={[-2, 2]} equal axes="origin" ariaLabel="Height rings of the surface with its two main directions" width={400} height={400}>
          {(s) => (
            <g>
              <Contours s={s} data={data} color={(lv) => (Math.abs(lv) < 1e-9 ? C.muted : diverging(clamp(lv / 3, -1, 1)))} />
              {[0, 1].map((k) => {
                const lam = eig.values[k];
                const v = eig.vectors[k];
                const col = Math.abs(lam) < 0.08 ? C.muted : lam > 0 ? C.blue : C.orange;
                return (
                  <g key={k}>
                    <Seg s={s} x1={-2.4 * v[0]} y1={-2.4 * v[1]} x2={2.4 * v[0]} y2={2.4 * v[1]} color={col} width={2} dash="6 4" />
                    <Label s={s} x={1.55 * v[0]} y={1.55 * v[1]} dx={6} dy={-6} color={col} size={12}>
                      {`λ=${fmt(lam, 2)}`}
                    </Label>
                  </g>
                );
              })}
            </g>
          )}
        </Plot>
        <Wireframe a={a} b={b} c={c} az={az} />
      </div>
      <Readouts cols={4}>
        <Readout label="Shape" value={verdict.name} color={verdict.color} sub={verdict.note} />
        <Readout label={"λ₁, λ₂"} value={`${fmt(l1, 2)}, ${fmt(l2, 2)}`} sub={`det H = ${fmt(det, 2)}, tr H = ${fmt(a + c, 2)}`} />
        <Readout label="Convex?" value={l2 >= -1e-9 ? "yes" : "no"} color={l2 >= -1e-9 ? C.green : C.red} sub={"yes if no λ is below 0"} />
        <Readout label={"Condition number"} value={kappa === null ? "n/a" : fmt(kappa, 1)} sub={kappa === null ? "needs both λ of one sign" : "bigger |λ| ÷ smaller |λ|"} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: critical point classifier                                 */
/* ------------------------------------------------------------------ */

type Mat = [[number, number], [number, number]];

type Fn2 = {
  id: string;
  label: string;
  f: (x: number, y: number) => number;
  g: (x: number, y: number) => [number, number];
  h: (x: number, y: number) => Mat;
  dx: [number, number];
  dy: [number, number];
  levels: number[];
  crit: [number, number, string][];
  start: [number, number];
  n: number;
};

const FNS: Fn2[] = [
  {
    id: "saddle",
    label: "x² − y²",
    f: (x, y) => x * x - y * y,
    g: (x, y) => [2 * x, -2 * y],
    h: () => [[2, 0], [0, -2]],
    dx: [-2, 2],
    dy: [-2, 2],
    levels: [-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3],
    crit: [[0, 0, "saddle"]],
    start: [1.2, 0.8],
    n: 60,
  },
  {
    id: "quartic",
    label: "x⁴ + y⁴",
    f: (x, y) => x ** 4 + y ** 4,
    g: (x, y) => [4 * x ** 3, 4 * y ** 3],
    h: (x, y) => [[12 * x * x, 0], [0, 12 * y * y]],
    dx: [-1.5, 1.5],
    dy: [-1.5, 1.5],
    levels: [0.05, 0.2, 0.5, 1, 2, 3.5],
    crit: [[0, 0, "degenerate min"]],
    start: [0.8, -0.6],
    n: 60,
  },
  {
    id: "cubic",
    label: "x³ − 3x + y²",
    f: (x, y) => x ** 3 - 3 * x + y * y,
    g: (x, y) => [3 * x * x - 3, 2 * y],
    h: (x) => [[6 * x, 0], [0, 2]],
    dx: [-2.5, 2.5],
    dy: [-2, 2],
    levels: [-1.9, -1.5, -1, 0, 1, 2, 3, 5, 8],
    crit: [[1, 0, "local min"], [-1, 0, "saddle"]],
    start: [0.3, 1.2],
    n: 70,
  },
  {
    id: "rosen",
    label: "Rosenbrock",
    f: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
    g: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)],
    h: (x, y) => [[2 - 400 * y + 1200 * x * x, -400 * x], [-400 * x, 200]],
    dx: [-1.5, 2],
    dy: [-0.5, 3],
    levels: [0.3, 1, 3, 10, 30, 100, 300, 1000],
    crit: [[1, 1, "global min"]],
    start: [-1, 2],
    n: 100,
  },
];

function fmtSmall(v: number): string {
  if (Math.abs(v) < 1e-9) return "0";
  if (Math.abs(v) < 0.001) return v.toExponential(1);
  return fmt(v, 3);
}

export function CriticalPointClassifier() {
  const [fi, setFi] = useState("saddle");
  const fn = FNS.find((k) => k.id === fi) ?? FNS[0];
  const [probe, setProbe] = useState<[number, number]>(FNS[0].start);
  const [reveal, setReveal] = useState(false);

  const pick = (v: string) => {
    const k = FNS.find((q) => q.id === v) ?? FNS[0];
    setFi(v);
    setProbe(k.start);
  };

  const snap = (x: number, y: number): [number, number] => {
    const rad = 0.09 * (fn.dx[1] - fn.dx[0]);
    let best: [number, number] | null = null;
    let bd = rad;
    for (const [cx, cy] of fn.crit) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < bd) {
        bd = d;
        best = [cx, cy];
      }
    }
    return best ?? [clamp(x, fn.dx[0], fn.dx[1]), clamp(y, fn.dy[0], fn.dy[1])];
  };

  const data = useMemo(() => contourSegs(fn.f, fn.dx[0], fn.dx[1], fn.dy[0], fn.dy[1], fn.n, fn.levels), [fn]);

  const [px, py] = probe;
  const g = fn.g(px, py);
  const gn = Math.hypot(g[0], g[1]);
  const H = fn.h(px, py);
  const { values } = eigSym2(H);
  const [l1, l2] = values;
  const isCrit = gn < 1e-9;
  const z1 = Math.abs(l1) < 1e-9;
  const z2 = Math.abs(l2) < 1e-9;
  let verdict: Verdict;
  if (!isCrit) verdict = { name: "Not critical", color: C.muted, note: "the ground still slopes here" };
  else if (z1 && z2) verdict = { name: "No verdict", color: C.violet, note: "H = 0: look further (here it is still a minimum)" };
  else if (z2 || z1) verdict = { name: "No verdict", color: C.violet, note: "a zero λ: this test cannot decide" };
  else if (l1 > 0 && l2 > 0) verdict = { name: "Local minimum", color: C.blue, note: "both λ positive" };
  else if (l1 < 0 && l2 < 0) verdict = { name: "Local maximum", color: C.magenta, note: "both λ negative" };
  else verdict = { name: "Saddle point", color: C.orange, note: "λ of opposite signs" };
  const cond = isCrit && !z1 && !z2 && l1 > 0 && l2 > 0 ? l1 / l2 : null;

  return (
    <Figure
      title="What kind of flat point is it?"
      caption="Drag the red probe, or click. Near a flat (critical) point it snaps on: the gradient becomes exactly zero. Then the Hessian's eigenvalues λ tell you what kind of point it is."
      controls={
        <div className="flex flex-wrap items-center gap-4">
          <Segmented label={"Function"} size="sm" value={fi} onChange={pick} options={FNS.map((q) => ({ value: q.id, label: q.label }))} />
          <Toggle label="Show critical points" checked={reveal} onChange={setReveal} />
        </div>
      }
    >
      <Plot x={fn.dx} y={fn.dy} axes="frame" ariaLabel="Height rings with a probe point you can drag" grid>
        {(s) => (
          <g>
            <Contours s={s} data={data} color={(_lv, idx) => mix(C.blue, C.orange, data.length > 1 ? idx / (data.length - 1) : 0)} />
            <rect
              x={s.left}
              y={s.top}
              width={s.right - s.left}
              height={s.bottom - s.top}
              fill="transparent"
              onClick={(e) => {
                const [x, y] = eventToData(e, s);
                setProbe(snap(x, y));
              }}
            />
            {reveal &&
              fn.crit.map(([cx, cy, name], k) => (
                <g key={k}>
                  <Dot s={s} x={cx} y={cy} r={9} color={C.green} title={name} />
                  <Label s={s} x={cx} y={cy} dx={12} dy={-10} color={C.green} size={12}>
                    {name}
                  </Label>
                </g>
              ))}
            <DragPoint s={s} x={px} y={py} xRange={fn.dx} yRange={fn.dy} color={C.red} r={7} label="probe" onChange={(x, y) => setProbe(snap(x, y))} />
          </g>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Probe (x, y)" value={`${fmt(px, 2)}, ${fmt(py, 2)}`} />
        <Readout label={"Steepness ‖∇f‖"} value={fmtSmall(gn)} color={isCrit ? C.green : C.red} sub={isCrit ? "flat here" : "still sloping"} />
        <Readout label={"Hessian λ₁, λ₂"} value={`${fmtSmall(l1)}, ${fmtSmall(l2)}`} sub={cond ? `condition number ${fmt(cond, 0)}` : "curvatures at the probe"} />
        <Readout label="Verdict" value={verdict.name} color={verdict.color} sub={verdict.note} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: ill-conditioning, GD vs Newton                            */
/* ------------------------------------------------------------------ */

const START: [number, number] = [4, 1.2];
const STEPS = 40;

export function IllConditioning() {
  const [kappa, setKappa] = useState(20);
  const [frac, setFrac] = useState(0.9);
  const st = useStepper(STEPS + 1, { interval: 140 });

  const eta = (frac * 2) / kappa;
  const f = (x: number, y: number) => 0.5 * (x * x + kappa * y * y);

  const path = useMemo(() => {
    const pts: [number, number][] = [START];
    let x = START[0];
    let y = START[1];
    for (let k = 0; k < STEPS; k++) {
      x = x - eta * x;
      y = y - eta * kappa * y;
      pts.push([clamp(x, -1e4, 1e4), clamp(y, -1e4, 1e4)]);
      x = pts[k + 1][0];
      y = pts[k + 1][1];
    }
    return pts;
  }, [eta, kappa]);

  const f0 = f(START[0], START[1]);
  const data = useMemo(
    () => contourSegs((x, y) => 0.5 * (x * x + kappa * y * y), -5, 5, -3, 3, 80, [0.02, 0.05, 0.12, 0.25, 0.5, 1].map((m) => m * f0)),
    [kappa, f0],
  );

  const rho = Math.max(Math.abs(1 - eta), Math.abs(1 - eta * kappa));
  const cur = path[Math.min(st.i, STEPS)];
  const loss = f(cur[0], cur[1]);
  const shown = path.slice(0, st.i + 1);
  const stepsNeeded = rho < 1 ? Math.max(1, Math.ceil(Math.log(1e-3) / Math.log(rho))) : null;

  return (
    <Figure
      title="A narrow valley: gradient descent vs Newton"
      caption={"f(x, y) = ½ (x² + κ y²). Gradient descent must keep its step below 2/L, or the steep direction blows up. So it crawls along the flat one. Newton divides by the curvature and reaches the bottom in one step."}
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider
              label={"Condition number κ"}
              value={kappa}
              onChange={(v) => {
                setKappa(v);
                st.reset();
              }}
              min={1}
              max={100}
              step={1}
              format={(v) => fmt(v, 0)}
            />
            <Slider
              label={"Step size, as a share of 2/L"}
              value={frac}
              onChange={(v) => {
                setFrac(v);
                st.reset();
              }}
              min={0.05}
              max={1.1}
              step={0.01}
              format={(v) => fmt(v, 2)}
              hint={"above 1.0 the steep direction blows up"}
            />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setFrac(kappa / (kappa + 1));
                st.reset();
              }}
            >
              Best fixed step
            </Button>
            <StepControls stepper={st} />
          </div>
        </div>
      }
    >
      <Plot x={[-5, 5]} y={[-3, 3]} axes="origin" ariaLabel="Zig-zag path of gradient descent and the single Newton step on a stretched bowl">
        {(s) => (
          <g>
            <Contours s={s} data={data} color={(_l, idx) => mix(C.blue, C.aqua, idx / 5)} />
            <Seg s={s} x1={START[0]} y1={START[1]} x2={0} y2={0} color={C.green} width={2.4} dash="7 5" />
            <Dot s={s} x={0} y={0} r={6} color={C.green} title={"minimum"} />
            <Label s={s} x={0} y={0} dx={10} dy={-12} color={C.green} size={12}>
              Newton: 1 step
            </Label>
            {shown.slice(1).map((p, k) => (
              <Seg key={k} s={s} x1={shown[k][0]} y1={shown[k][1]} x2={p[0]} y2={p[1]} color={C.orange} width={1.8} />
            ))}
            {shown.map((p, k) => (
              <Dot key={k} s={s} x={p[0]} y={p[1]} r={k === shown.length - 1 ? 5 : 3} color={C.orange} title={`GD step ${k}`} />
            ))}
          </g>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Steps taken" value={`${st.i} / ${STEPS}`} color={C.orange} sub={`f = ${fmtSmall(loss)}`} />
        <Readout label="Step size η" value={fmt(eta, 4)} sub={`L = ${fmt(kappa, 0)}, m = 1`} />
        <Readout label="Shrink per step" value={rho < 1 ? fmt(rho, 3) : "≥ 1"} color={rho < 1 ? undefined : C.red} sub={rho < 1 ? "error is multiplied by this" : "error does not shrink"} />
        <Readout label={"Steps to cut error 1000×"} value={stepsNeeded === null ? "never" : `GD ${stepsNeeded}`} color={C.orange} sub="Newton: 1" />
      </Readouts>
    </Figure>
  );
}
