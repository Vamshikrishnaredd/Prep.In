"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Plot, Polyline, Dot, Arrow, FnPath, Label } from "@/components/viz/plot";
import type { Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";

type Pt = readonly [number, number];
type PId = "line" | "circle" | "sum";

type Problem = {
  id: PId;
  label: string;
  title: string;
  fText: string;
  gText: string;
  goal: "max" | "min";
  f: (x: number, y: number) => number;
  gf: (x: number, y: number) => Pt;
  gg: (x: number, y: number) => Pt;
  c0: number;
  cMin: number;
  cMax: number;
  cStep: number;
  pt: (t: number, c: number) => Pt;
  tOf: (x: number, y: number) => number;
  tRange: [number, number];
  periodic: boolean;
  t0: number;
  view: [number, number];
  arrow: number;
  opt: (c: number) => Pt;
  levels: number[];
};

const R10 = Math.sqrt(10);

const PROBLEMS: Record<PId, Problem> = {
  line: {
    id: "line",
    label: "max xy on a line",
    title: "Maximize xy on the line x + y = c",
    fText: "f = xy",
    gText: "g = x + y",
    goal: "max",
    f: (x, y) => x * y,
    gf: (x, y) => [y, x],
    gg: () => [1, 1],
    c0: 4,
    cMin: 0.5,
    cMax: 8,
    cStep: 0.1,
    pt: (t, c) => [c / 2 + t, c / 2 - t],
    tOf: (x, y) => (x - y) / 2,
    tRange: [-4, 4],
    periodic: false,
    t0: 2.6,
    view: [-2, 8],
    arrow: 1.3,
    opt: (c) => [c / 2, c / 2],
    levels: [-12, -6, -3, -1, 1, 2, 3, 6, 9, 12, 16],
  },
  circle: {
    id: "circle",
    label: "closest point on a circle",
    title: "Minimize distance² to (3, 1) on the circle x² + y² = c",
    fText: "f = (x−3)² + (y−1)²",
    gText: "g = x² + y²",
    goal: "min",
    f: (x, y) => (x - 3) ** 2 + (y - 1) ** 2,
    gf: (x, y) => [2 * (x - 3), 2 * (y - 1)],
    gg: (x, y) => [2 * x, 2 * y],
    c0: 4,
    cMin: 1,
    cMax: 16,
    cStep: 0.1,
    pt: (t, c) => [Math.sqrt(c) * Math.cos(t), Math.sqrt(c) * Math.sin(t)],
    tOf: (x, y) => Math.atan2(y, x),
    tRange: [-Math.PI, Math.PI],
    periodic: true,
    t0: -2.4,
    view: [-5, 5],
    arrow: 1.1,
    opt: (c) => [(3 * Math.sqrt(c)) / R10, (1 * Math.sqrt(c)) / R10],
    levels: [1, 4, 9, 16, 25, 36, 49],
  },
  sum: {
    id: "sum",
    label: "x + y on the unit circle",
    title: "Maximize x + y on the circle x² + y² = c",
    fText: "f = x + y",
    gText: "g = x² + y²",
    goal: "max",
    f: (x, y) => x + y,
    gf: () => [1, 1],
    gg: (x, y) => [2 * x, 2 * y],
    c0: 1,
    cMin: 0.25,
    cMax: 4,
    cStep: 0.05,
    pt: (t, c) => [Math.sqrt(c) * Math.cos(t), Math.sqrt(c) * Math.sin(t)],
    tOf: (x, y) => Math.atan2(y, x),
    tRange: [-Math.PI, Math.PI],
    periodic: true,
    t0: 2.5,
    view: [-2.6, 2.6],
    arrow: 0.55,
    opt: (c) => [Math.sqrt(c / 2), Math.sqrt(c / 2)],
    levels: [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5],
  },
};

const PICKER = (Object.keys(PROBLEMS) as PId[]).map((k) => ({ value: k, label: PROBLEMS[k].label }));

// ---------- numeric helpers ----------

const norm = (v: Pt) => Math.hypot(v[0], v[1]);
const dotp = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const rnd = (v: number) => Math.round(v * 1000) / 1000;

function wrapPi(a: number): number {
  const twoPi = 2 * Math.PI;
  return a - twoPi * Math.floor((a + Math.PI) / twoPi);
}

/** Scan the constraint curve, then refine with golden-section search: the "numerical solver". */
function solveT(p: Problem, c: number): number {
  const sign = p.goal === "max" ? 1 : -1;
  const [a, b] = p.tRange;
  const N = 1440;
  const val = (t: number) => {
    const [x, y] = p.pt(t, c);
    return sign * p.f(x, y);
  };
  let best = a;
  let bv = -Infinity;
  for (let i = 0; i <= N; i++) {
    const t = a + ((b - a) * i) / N;
    const v = val(t);
    if (v > bv) {
      bv = v;
      best = t;
    }
  }
  const h = (b - a) / N;
  let lo = best - h;
  let hi = best + h;
  const gr = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 60; i++) {
    const m1 = hi - gr * (hi - lo);
    const m2 = lo + gr * (hi - lo);
    if (val(m1) > val(m2)) hi = m2;
    else lo = m1;
  }
  return (lo + hi) / 2;
}

/** Level curves of f as polylines (data coordinates). */
function contourPaths(id: PId, k: number): Pt[][] {
  if (id === "line") {
    if (Math.abs(k) < 1e-9) return [];
    const a: Pt[] = [];
    const b: Pt[] = [];
    for (let x = 0.03; x < 12; x *= 1.07) {
      a.push([rnd(x), rnd(k / x)]);
      b.push([rnd(-x), rnd(-k / x)]);
    }
    return [a, b];
  }
  if (id === "circle") {
    if (k <= 0) return [];
    const r = Math.sqrt(k);
    const pts: Pt[] = [];
    for (let i = 0; i <= 90; i++) {
      const th = (2 * Math.PI * i) / 90;
      pts.push([rnd(3 + r * Math.cos(th)), rnd(1 + r * Math.sin(th))]);
    }
    return [pts];
  }
  return [
    [
      [-6, k + 6],
      [6, k - 6],
    ],
  ];
}

function constraintPath(p: Problem, c: number): Pt[] {
  const pts: Pt[] = [];
  const [a, b] = p.tRange;
  const n = p.periodic ? 120 : 2;
  const lo = p.periodic ? a : -8;
  const hi = p.periodic ? b : 8;
  for (let i = 0; i <= n; i++) {
    const t = lo + ((hi - lo) * i) / n;
    const [x, y] = p.pt(t, c);
    pts.push([rnd(x), rnd(y)]);
  }
  return pts;
}

function unit(v: Pt, len: number): Pt {
  const n = norm(v);
  if (n < 1e-9) return [0, 0];
  return [(v[0] / n) * len, (v[1] / n) * len];
}

function ContourSet({ s, p, highlight }: { s: Scale; p: Problem; highlight: number | null }) {
  return (
    <g>
      {p.levels.map((k) =>
        contourPaths(p.id, k).map((pts, j) => <Polyline key={`${k}-${j}`} s={s} points={pts} color={C.grid} width={1.2} />),
      )}
      {highlight !== null &&
        contourPaths(p.id, highlight).map((pts, j) => <Polyline key={`h-${j}`} s={s} points={pts} color={C.blue} width={2.5} />)}
    </g>
  );
}

// ---------- Figure 1: parallel gradients ----------

export function ParallelGradients() {
  const [pid, setPid] = useState<PId>("line");
  const [t, setT] = useState(PROBLEMS.line.t0);
  const [anim, setAnim] = useState<{ from: number; to: number } | null>(null);
  const p = PROBLEMS[pid];
  const c = p.c0;

  useAnimationFrame(anim !== null, (_dt, el) => {
    if (!anim) return;
    const k = Math.min(1, el / 0.8);
    const e = k * k * (3 - 2 * k);
    setT(anim.from + (anim.to - anim.from) * e);
    if (k >= 1) setAnim(null);
  });

  const [x, y] = p.pt(t, c);
  const fv = p.f(x, y);
  const gf = p.gf(x, y);
  const gg = p.gg(x, y);
  const nf = norm(gf);
  const ng = norm(gg);
  const cosA = nf > 1e-9 && ng > 1e-9 ? dotp(gf, gg) / (nf * ng) : NaN;
  const angle = Number.isNaN(cosA) ? NaN : (Math.acos(Math.max(-1, Math.min(1, cosA))) * 180) / Math.PI;
  const sinA = nf > 1e-9 && ng > 1e-9 ? Math.abs(gf[0] * gg[1] - gf[1] * gg[0]) / (nf * ng) : 0;
  const lambda = ng > 1e-9 ? dotp(gf, gg) / dotp(gg, gg) : NaN;
  const h = 1e-4;
  const [xa, ya] = p.pt(t + h, c);
  const [xb, yb] = p.pt(t - h, c);
  const slope = (p.f(xa, ya) - p.f(xb, yb)) / (2 * h);

  const tOpt = solveT(p, c);
  const [xo, yo] = p.pt(tOpt, c);
  const fOpt = p.f(xo, yo);
  const parallel = sinA < 0.03;
  const isOpt = Math.abs(fv - fOpt) < 1e-2 * Math.max(1, Math.abs(fOpt));

  const tShown = p.periodic ? wrapPi(t) : t;
  const [t0, t1] = p.tRange;
  let fMin = Infinity;
  let fMax = -Infinity;
  for (let i = 0; i <= 80; i++) {
    const tt = t0 + ((t1 - t0) * i) / 80;
    const [px, py] = p.pt(tt, c);
    const v = p.f(px, py);
    fMin = Math.min(fMin, v);
    fMax = Math.max(fMax, v);
  }
  const pad = (fMax - fMin) * 0.12 + 1e-6;

  function pick(v: PId) {
    setPid(v);
    setAnim(null);
    setT(PROBLEMS[v].t0);
  }
  function snap() {
    let to = tOpt;
    if (p.periodic) to = t + wrapPi(tOpt - t);
    setAnim({ from: t, to });
  }

  return (
    <Figure
      title="Drag the point along the constraint"
      caption="Blue curves are level sets of f; the orange curve is the constraint g = c. Gradients are drawn at unit length so you can compare directions. Watch the angle: it only hits 0° (or 180°) where f stops changing along the curve."
      controls={
        <div className="space-y-3">
          <Segmented options={PICKER} value={pid} onChange={pick} label="Problem" size="sm" />
          <div className="text-sm text-zinc-600">
            <span className="font-medium text-zinc-800">{p.title}.</span> {p.fText}, {p.gText} = {fmt(c, 2)}.
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={snap} size="sm">
              Snap to the {p.goal === "max" ? "maximum" : "minimum"}
            </Button>
            <Button onClick={() => pick(pid)} variant="secondary" size="sm">
              Reset point
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="f(x, y)" value={fmt(fv, 3)} color={C.blue} sub={`best on curve: ${fmt(fOpt, 3)}`} />
            <Readout label="angle ∠(∇f, ∇g)" value={Number.isNaN(angle) ? "n/a" : `${fmt(angle, 1)}°`} color={parallel ? C.green : C.red} sub={parallel ? "parallel" : "not parallel"} />
            <Readout label="λ = ∇f·∇g / |∇g|²" value={Number.isNaN(lambda) ? "n/a" : fmt(lambda, 3)} color={C.violet} sub={parallel ? "exact ratio" : "best-fit ratio"} />
            <Readout label="df/dt along curve" value={fmt(slope, 3)} color={Math.abs(slope) < 0.05 ? C.green : C.orange} sub="0 means stationary" />
          </Readouts>
          <div
            className="rounded-lg px-3 py-2 text-sm font-medium"
            style={{ backgroundColor: parallel ? "#dcfce7" : "#f4f4f5", color: parallel ? "#166534" : "#52525b" }}
          >
            {parallel
              ? isOpt
                ? `Gradients are parallel and this is the constrained ${p.goal === "max" ? "maximum" : "minimum"}: ∇f = λ∇g with λ ≈ ${fmt(lambda, 3)}.`
                : "Parallel gradients again, but this is the other stationary point (the opposite extreme). Lagrange finds all candidates; you still compare their f values."
              : "Not parallel: part of ∇f points along the curve, so sliding that way still changes f. Keep dragging."}
          </div>
        </div>
      }
    >
      <div className="grid gap-3 p-3 md:grid-cols-[1.25fr_1fr]">
        <Plot x={p.view} y={p.view} equal width={440} height={420} ariaLabel={`Contours of f with the constraint curve and the gradients at the point (${fmt(x, 2)}, ${fmt(y, 2)})`}>
          {(s) => (
            <>
              <ContourSet s={s} p={p} highlight={Math.abs(fv) > 1e-9 ? fv : null} />
              <Polyline s={s} points={constraintPath(p, c)} color={C.orange} width={3.5} />
              <Dot s={s} x={xo} y={yo} r={4} color={C.green} opacity={0.6} title="Constrained optimum" />
              {nf > 1e-9 && <Arrow s={s} from={[x, y]} to={[x + unit(gf, p.arrow)[0], y + unit(gf, p.arrow)[1]]} color={C.blue} label="∇f" />}
              {ng > 1e-9 && <Arrow s={s} from={[x, y]} to={[x + unit(gg, p.arrow)[0], y + unit(gg, p.arrow)[1]]} color={C.orange} label="∇g" />}
              <DragPoint
                s={s}
                x={x}
                y={y}
                color={C.magenta}
                label="Point on the constraint"
                step={0.1}
                onChange={(nx, ny) => {
                  setAnim(null);
                  setT(p.tOf(nx, ny));
                }}
              />
            </>
          )}
        </Plot>
        <Plot
          x={[t0, t1]}
          y={[fMin - pad, fMax + pad]}
          width={300}
          height={420}
          xLabel={p.periodic ? "angle t on the circle" : "position t along the line"}
          yLabel="f along the constraint"
          ariaLabel="f restricted to the constraint as a function of position along it"
        >
          {(s) => (
            <>
              <FnPath s={s} f={(tt) => {
                const [px, py] = p.pt(tt, c);
                return p.f(px, py);
              }} color={C.blue} />
              <Dot s={s} x={wrapForPlot(p, tOpt)} y={fOpt} r={4} color={C.green} opacity={0.6} title="Optimum" />
              <Dot s={s} x={tShown} y={fv} color={C.magenta} r={6} />
              <Label s={s} x={tShown} y={fv} dy={-12} anchor="middle" size={11}>{`slope ${fmt(slope, 2)}`}</Label>
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

function wrapForPlot(p: Problem, t: number): number {
  return p.periodic ? wrapPi(t) : t;
}

// ---------- Figure 2: shadow price ----------

export function ShadowPrice() {
  const [pid, setPid] = useState<PId>("line");
  const p = PROBLEMS[pid];
  const [c, setC] = useState(p.c0);

  const [xo, yo] = p.opt(c);
  const fstar = (cc: number) => {
    const [a, b] = p.opt(cc);
    return p.f(a, b);
  };
  const fv = fstar(c);
  const gf = p.gf(xo, yo);
  const gg = p.gg(xo, yo);
  const lambda = dotp(gf, gg) / dotp(gg, gg);
  const h = 1e-4;
  const slope = (fstar(c + h) - fstar(c - h)) / (2 * h);
  const delta = Math.min(0.5, p.cMax - c);
  const gain = fstar(c + delta) - fv;

  let lo = Infinity;
  let hi = -Infinity;
  const curve: Pt[] = [];
  for (let i = 0; i <= 80; i++) {
    const cc = p.cMin + ((p.cMax - p.cMin) * i) / 80;
    const v = fstar(cc);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
    curve.push([rnd(cc), rnd(v)]);
  }
  const pad = (hi - lo) * 0.1 + 1e-6;
  const w = (p.cMax - p.cMin) * 0.22;
  const tan: Pt[] = [
    [c - w, fv - lambda * w],
    [c + w, fv + lambda * w],
  ];
  const level = Math.abs(fv) > 1e-9 ? fv : null;

  function pick(v: PId) {
    setPid(v);
    setC(PROBLEMS[v].c0);
  }

  return (
    <Figure
      title="Relax the constraint: λ is the exchange rate"
      caption="Slide c. The right plot is the best achievable f for each c; the dashed tangent has slope exactly λ, the multiplier from the left plot's parallel gradients. For c where λ = 0 in the circle problem, the constraint is not hurting you at all."
      controls={
        <div className="space-y-3">
          <Segmented options={PICKER} value={pid} onChange={pick} label="Problem" size="sm" />
          <ControlGrid cols={1}>
            <Slider label={`Constraint level c (${p.gText} = c)`} value={c} onChange={setC} min={p.cMin} max={p.cMax} step={p.cStep} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="optimal value f*(c)" value={fmt(fv, 3)} color={C.blue} />
            <Readout label="λ from ∇f = λ∇g" value={fmt(lambda, 3)} color={C.violet} />
            <Readout label="slope df*/dc (numeric)" value={fmt(slope, 3)} color={C.green} sub="matches λ" />
            <Readout label={`gain if c rises by ${fmt(delta, 2)}`} value={fmt(gain, 3)} color={C.orange} sub={`first-order λΔ = ${fmt(lambda * delta, 3)}`} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-3 p-3 md:grid-cols-[1fr_1fr]">
        <Plot x={p.view} y={p.view} equal width={380} height={380} ariaLabel="Contours, the constraint at level c and its optimum">
          {(s) => (
            <>
              <ContourSet s={s} p={p} highlight={level} />
              <Polyline s={s} points={constraintPath(p, c)} color={C.orange} width={3.5} />
              {norm(gf) > 1e-9 && <Arrow s={s} from={[xo, yo]} to={[xo + unit(gf, p.arrow)[0], yo + unit(gf, p.arrow)[1]]} color={C.blue} label="∇f" />}
              <Arrow s={s} from={[xo, yo]} to={[xo + unit(gg, p.arrow)[0], yo + unit(gg, p.arrow)[1]]} color={C.orange} label="∇g" />
              <Dot s={s} x={xo} y={yo} color={C.green} r={6} title="Constrained optimum" />
            </>
          )}
        </Plot>
        <Plot x={[p.cMin, p.cMax]} y={[lo - pad, hi + pad]} width={380} height={380} xLabel="constraint level c" yLabel="optimal value f*(c)" ariaLabel="Optimal value as a function of the constraint level, with its tangent line of slope lambda">
          {(s) => (
            <>
              <Polyline s={s} points={curve} color={C.blue} width={3} />
              <Polyline s={s} points={tan} color={C.violet} width={2} dash="6 4" />
              <Dot s={s} x={c} y={fv} color={C.green} r={6} />
              <Label s={s} x={c} y={fv} dy={18} anchor="middle" size={11} color={C.violet}>{`slope λ = ${fmt(lambda, 2)}`}</Label>
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ---------- Figure 3: KKT (inequality constraint) ----------

export function KktActiveInactive() {
  const [a, setA] = useState(3);
  const [b, setB] = useState(1);
  const [R, setR] = useState(2);

  const pn = Math.hypot(a, b);
  const active = pn > R + 1e-9;
  const xs = active ? (R * a) / pn : a;
  const ys = active ? (R * b) / pn : b;
  const mu = active ? pn / R - 1 : 0;
  const hv = xs * xs + ys * ys - R * R;
  const fstar = (xs - a) ** 2 + (ys - b) ** 2;

  const disk: Pt[] = [];
  for (let i = 0; i < 120; i++) {
    const th = (2 * Math.PI * i) / 120;
    disk.push([rnd(R * Math.cos(th)), rnd(R * Math.sin(th))]);
  }
  const ring = (rad: number): Pt[] => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 80; i++) {
      const th = (2 * Math.PI * i) / 80;
      pts.push([rnd(a + rad * Math.cos(th)), rnd(b + rad * Math.sin(th))]);
    }
    return pts;
  };
  const radii = [0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.6, 6.4, 7.2];
  const through = Math.sqrt(fstar);

  const pull = active ? unit([a - xs, b - ys], 1.1) : ([0, 0] as Pt);
  const wall = active ? unit([xs, ys], 1.1) : ([0, 0] as Pt);

  return (
    <Figure
      title="Inequality constraint: x² + y² ≤ R²  (KKT)"
      caption="Drag the violet dot, the unconstrained minimum of f = (x−a)² + (y−b)². Inside the shaded disk the constraint is irrelevant (inactive, μ = 0). Outside, the answer is pinned to the boundary and the wall pushes back with μ > 0."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Radius R of the feasible disk" value={R} onChange={setR} min={0.5} max={4} step={0.05} format={(v) => fmt(v, 2)} />
            <div className="flex items-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => { setA(0.8); setB(0.6); }}>
                Optimum inside
              </Button>
              <Button variant="secondary" size="sm" onClick={() => { setA(3); setB(1); }}>
                Optimum outside
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="constraint status" value={active ? "ACTIVE" : "INACTIVE"} color={active ? C.red : C.green} sub={active ? "solution on the boundary" : "solution in the interior"} />
            <Readout label="multiplier μ" value={fmt(mu, 3)} color={C.violet} sub={active ? "μ = |p|/R − 1 > 0" : "μ = 0"} />
            <Readout label="slack h(x*) = |x*|² − R²" value={fmt(hv, 3)} color={C.orange} sub={`μ · h = ${fmt(mu * hv, 3)} (complementary)`} />
            <Readout label="optimal f*" value={fmt(fstar, 3)} color={C.blue} sub={`x* = (${fmt(xs, 2)}, ${fmt(ys, 2)})`} />
          </Readouts>
        </div>
      }
    >
      <div className="p-3">
        <Plot x={[-5, 5]} y={[-5, 5]} equal width={460} height={440} ariaLabel="Feasible disk, contours of the objective, the unconstrained minimum and the constrained solution">
          {(s) => (
            <>
              <Polyline s={s} points={disk} closed color={C.orange} width={3} fill={C.orange} fillOpacity={0.12} />
              {radii.map((r) => (
                <Polyline key={r} s={s} points={ring(r)} color={C.grid} width={1.2} />
              ))}
              {through > 1e-6 && <Polyline s={s} points={ring(through)} color={C.blue} width={2.5} />}
              {active && <Arrow s={s} from={[xs, ys]} to={[xs + pull[0], ys + pull[1]]} color={C.blue} label="−∇f" />}
              {active && <Arrow s={s} from={[xs, ys]} to={[xs + wall[0], ys + wall[1]]} color={C.red} label="∇h" />}
              <Dot s={s} x={xs} y={ys} color={C.green} r={6} title="Constrained solution" />
              <Label s={s} x={xs} y={ys} dy={active ? 22 : -14} anchor="middle" size={11} color={C.green}>x*</Label>
              <DragPoint s={s} x={a} y={b} color={C.violet} label="Unconstrained minimum" step={0.1} onChange={(nx, ny) => { setA(nx); setB(ny); }} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ---------- Figure 4: ridge as constrained least squares ----------

const QA = 2;
const QB = 0.8;
const QD = 1;
const W0: Pt = [2, 1.5];
const W0N = norm(W0);

function ridgeW(lam: number): Pt {
  const r0 = QA * W0[0] + QB * W0[1];
  const r1 = QB * W0[0] + QD * W0[1];
  const m00 = QA + lam;
  const m11 = QD + lam;
  const det = m00 * m11 - QB * QB;
  return [(m11 * r0 - QB * r1) / det, (-QB * r0 + m00 * r1) / det];
}

function lamForRho(rho: number): number {
  if (rho >= W0N) return 0;
  let lo = 0;
  let hi = 1e4;
  for (let i = 0; i < 90; i++) {
    const mid = (lo + hi) / 2;
    if (norm(ridgeW(mid)) > rho) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const qLoss = (w: Pt) => {
  const d0 = w[0] - W0[0];
  const d1 = w[1] - W0[1];
  return QA * d0 * d0 + 2 * QB * d0 * d1 + QD * d1 * d1;
};

function ellipse(k: number): Pt[] {
  const th = 0.5 * Math.atan2(2 * QB, QA - QD);
  const cs = Math.cos(th);
  const sn = Math.sin(th);
  const l1 = QA * cs * cs + 2 * QB * cs * sn + QD * sn * sn;
  const l2 = QA * sn * sn - 2 * QB * cs * sn + QD * cs * cs;
  const pts: Pt[] = [];
  for (let i = 0; i <= 90; i++) {
    const ph = (2 * Math.PI * i) / 90;
    const u = Math.cos(ph) / Math.sqrt(l1);
    const v = Math.sin(ph) / Math.sqrt(l2);
    pts.push([rnd(W0[0] + Math.sqrt(k) * (u * cs - v * sn)), rnd(W0[1] + Math.sqrt(k) * (u * sn + v * cs))]);
  }
  return pts;
}

const LAM_MAX = 10;
const NORM_CURVE: Pt[] = Array.from({ length: 101 }, (_, i) => {
  const l = (LAM_MAX * i) / 100;
  return [l, rnd(norm(ridgeW(l)))] as Pt;
});

export function RidgeConstraint() {
  const [mode, setMode] = useState<"budget" | "penalty">("budget");
  const [rho, setRho] = useState(1.2);
  const [lamIn, setLamIn] = useState(1);

  const lam = mode === "budget" ? lamForRho(rho) : lamIn;
  const w = ridgeW(lam);
  const wn = norm(w);
  const radius = mode === "budget" ? rho : wn;
  const loss = qLoss(w);
  const circle: Pt[] = Array.from({ length: 100 }, (_, i) => {
    const th = (2 * Math.PI * i) / 100;
    return [rnd(radius * Math.cos(th)), rnd(radius * Math.sin(th))] as Pt;
  });
  const levels = [0.5, 1, 2, 3.5, 5, 7, 9];
  const slack = mode === "budget" && rho >= W0N;

  return (
    <Figure
      title="Ridge regression, two ways"
      caption="Left: least-squares loss contours (blue ellipses, minimum at the unregularized fit) and the ball ‖w‖ ≤ t. The constrained solution touches the ball where the gradients are parallel. Right: the penalty λ that produces the same weights. Switch which one you control; the other follows."
      controls={
        <div className="space-y-3">
          <Segmented
            options={[
              { value: "budget", label: "I set the budget t (constrained form)" },
              { value: "penalty", label: "I set the penalty λ (penalized form)" },
            ]}
            value={mode}
            onChange={setMode}
            size="sm"
          />
          <ControlGrid cols={2}>
            <Slider label="Weight-norm budget √t = ‖w‖" value={mode === "budget" ? rho : wn} onChange={setRho} min={0.1} max={3} step={0.02} format={(v) => fmt(v, 2)} disabled={mode !== "budget"} />
            <Slider label="Penalty λ in loss + λ‖w‖²" value={lam} onChange={setLamIn} min={0} max={LAM_MAX} step={0.05} format={(v) => fmt(v, 2)} disabled={mode !== "penalty"} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="weights w" value={`(${fmt(w[0], 2)}, ${fmt(w[1], 2)})`} color={C.green} sub={`unregularized: (${fmt(W0[0], 1)}, ${fmt(W0[1], 1)})`} />
            <Readout label="multiplier λ" value={fmt(lam, 3)} color={C.violet} sub={slack ? "budget slack, λ = 0" : "ridge penalty"} />
            <Readout label="‖w‖" value={fmt(wn, 3)} color={C.orange} sub={`vs ${fmt(W0N, 2)} unregularized`} />
            <Readout label="training loss" value={fmt(loss, 3)} color={C.blue} sub="rises as the ball shrinks" />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-3 p-3 md:grid-cols-[1.25fr_1fr]">
        <Plot x={[-1.5, 3.5]} y={[-1.5, 3.5]} equal width={440} height={420} xLabel="w₁" yLabel="w₂" ariaLabel="Loss contours, the weight-norm ball and the ridge solution">
          {(s) => (
            <>
              <Polyline s={s} points={circle} closed color={C.orange} width={3} fill={C.orange} fillOpacity={0.12} />
              {levels.map((k) => (
                <Polyline key={k} s={s} points={ellipse(k)} color={C.grid} width={1.2} />
              ))}
              {loss > 1e-6 && <Polyline s={s} points={ellipse(loss)} color={C.blue} width={2.5} />}
              <Dot s={s} x={W0[0]} y={W0[1]} color={C.muted} r={5} title="Unregularized least squares" />
              <Label s={s} x={W0[0]} y={W0[1]} dx={8} dy={-8} size={11} color={C.muted}>OLS</Label>
              <Dot s={s} x={w[0]} y={w[1]} color={C.green} r={6.5} title="Ridge solution" />
            </>
          )}
        </Plot>
        <Plot x={[0, LAM_MAX]} y={[0, 3]} width={300} height={420} xLabel="penalty λ" yLabel="‖w(λ)‖" ariaLabel="Weight norm of the ridge solution as the penalty grows">
          {(s) => (
            <>
              <Polyline s={s} points={NORM_CURVE} color={C.violet} width={3} />
              <Dot s={s} x={Math.min(lam, LAM_MAX)} y={wn} color={C.green} r={6} />
              <Label s={s} x={Math.min(lam, LAM_MAX)} y={wn} dx={8} dy={-10} size={11}>{`λ = ${fmt(lam, 2)}`}</Label>
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}
