"use client";

import { useMemo, useState } from "react";
import { Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Seg } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { clamp, mean } from "@/lib/stats";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { buildLayers, ContourLayers, d2, dotsPath, equalDomains, heatColor, type Fn1, type Fn2, type Pt } from "./_shared";

// ------------------------------------------------------------------
// 1. 1D gradient descent and the learning-rate regimes.
// ------------------------------------------------------------------

type G1Key = "parabola" | "quartic" | "plateau";
const G1: Record<G1Key, { label: string; f: Fn1; df: Fn1; x: Pt; y: Pt; x0: number; lr: number }> = {
  parabola: { label: "x²", f: (x) => x * x, df: (x) => 2 * x, x: [-3.2, 3.2], y: [-0.6, 10.5], x0: 2.6, lr: 0.1 },
  quartic: { label: "x⁴/4 − x² + 0.3x", f: (x) => x ** 4 / 4 - x * x + 0.3 * x, df: (x) => x ** 3 - 2 * x + 0.3, x: [-2.4, 2.4], y: [-1.7, 3.4], x0: 2.1, lr: 0.1 },
  plateau: { label: "1 − e^(−x²/2)", f: (x) => 1 - Math.exp((-x * x) / 2), df: (x) => x * Math.exp((-x * x) / 2), x: [-4.5, 4.5], y: [-0.08, 1.12], x0: 3.8, lr: 0.5 },
};

/** Local minima of f on its range: scan for sign changes of f' from - to +, then refine by bisection. */
function minimaOf(F: (typeof G1)[G1Key]): { x: number; L: number }[] {
  const out: { x: number; L: number }[] = [];
  const n = 400;
  for (let i = 0; i < n; i++) {
    let a = F.x[0] + ((F.x[1] - F.x[0]) * i) / n;
    let b = F.x[0] + ((F.x[1] - F.x[0]) * (i + 1)) / n;
    if (F.df(a) < 0 && F.df(b) >= 0) {
      for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2;
        if (F.df(m) < 0) a = m;
        else b = m;
      }
      const x = (a + b) / 2;
      out.push({ x, L: d2(F.f, x) });
    }
  }
  return out;
}
const MINIMA: Record<G1Key, { x: number; L: number }[]> = {
  parabola: minimaOf(G1.parabola),
  quartic: minimaOf(G1.quartic),
  plateau: minimaOf(G1.plateau),
};
const LR_MAX = 2.2;

export function GradientDescent1D() {
  const [key, setKey] = useState<G1Key>("parabola");
  const [lr, setLr] = useState(0.1);
  const [x0, setX0] = useState(G1.parabola.x0);
  const [path, setPath] = useState<number[]>([G1.parabola.x0]);
  const [playing, setPlaying] = useState(false);
  const F = G1[key];

  const cur = path[path.length - 1];
  const g = F.df(cur);
  const diverged = !Number.isFinite(cur) || Math.abs(cur) > 50;
  const converged = !diverged && Math.abs(g) < 1e-4;
  const done = diverged || converged || path.length > 300;
  const mins = MINIMA[key];
  const near = mins.reduce((best, m) => (Math.abs(m.x - (diverged ? x0 : cur)) < Math.abs(best.x - (diverged ? x0 : cur)) ? m : best), mins[0]);
  const L = near.L;
  const etaL = lr * L;
  const regime = etaL < 0.1 ? "crawl" : etaL <= 1 ? "converge" : etaL < 2 ? "oscillate" : "diverge";

  function step() {
    if (done) {
      setPlaying(false);
      return;
    }
    setPath([...path, cur - lr * g]);
  }
  useInterval(playing && !done, 260, step);

  function restart(from = x0) {
    setPath([from]);
    setPlaying(false);
  }

  const regimeText: Record<string, string> = {
    crawl: `η·f″ = ${fmt(etaL, 2)}: tiny steps. Each step only removes about ${fmt(etaL * 100, 0)}% of the distance to the minimum, so it crawls.`,
    converge: `η·f″ = ${fmt(etaL, 2)} ≤ 1: every step lands on the same side of the minimum, closing the gap geometrically.${Math.abs(etaL - 1) < 0.03 ? " At exactly 1 a parabola is solved in one step." : ""}`,
    oscillate: `1 < η·f″ = ${fmt(etaL, 2)} < 2: each step overshoots to the other side, but by less than before, so it zig-zags inward.`,
    diverge: `η·f″ = ${fmt(etaL, 2)} ≥ 2: each overshoot is larger than the last. The iterates bounce outward and blow up.`,
  };
  const status = diverged
    ? `Diverged after ${path.length - 1} steps. ${regimeText.diverge}`
    : converged
      ? `Converged in ${path.length - 1} steps to x = ${fmt(cur, 4)} (f′ ≈ 0).${key === "quartic" && near.x > 0 ? " Note: this is the shallower local minimum; the global one is on the left." : ""}`
      : path.length === 1
        ? `Press Play or Step. The update is x ← x − η·f′(x). ${regimeText[regime]}`
        : `Step ${path.length - 1}: x = ${fmt(cur, 4)}, f′(x) = ${fmt(g, 4)}. ${regimeText[regime]}`;

  const pts: Pt[] = path.filter((x) => Number.isFinite(x) && Math.abs(x) < 50).map((x) => [x, F.f(x)]);
  const losses: Pt[] = path.map((x, i) => [i, Number.isFinite(x) ? F.f(x) : NaN] as Pt).filter((p) => Number.isFinite(p[1]) && Math.abs(p[1]) < 1e6);
  const maxIt = Math.max(20, path.length + 2);
  const zones = [
    { to: 0.1 / L, cls: "bg-zinc-300", label: "crawl" },
    { to: 1 / L, cls: "bg-emerald-400", label: "converge" },
    { to: 2 / L, cls: "bg-amber-400", label: "oscillate" },
    { to: LR_MAX, cls: "bg-rose-400", label: "diverge" },
  ];

  return (
    <Figure
      title="Learning rate: crawl, converge, oscillate, diverge"
      caption={
        <>
          Drag the start point and choose a learning rate η. Each step jumps from x to x − η·f′(x); the trail shows every iterate. Near a minimum
          with curvature f″ = L, the behavior depends only on η·L: below 1 it converges smoothly, between 1 and 2 it oscillates inward, and at 2 or
          more it diverges. The bar below the plot shows those zones for the minimum nearest to the current point.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Function"
              value={key}
              onChange={(k) => {
                setKey(k);
                setX0(G1[k].x0);
                setLr(G1[k].lr);
                setPath([G1[k].x0]);
                setPlaying(false);
              }}
              options={(Object.keys(G1) as G1Key[]).map((k) => ({ value: k, label: G1[k].label }))}
            />
            <Slider
              label="Learning rate η"
              value={lr}
              min={0.01}
              max={LR_MAX}
              step={0.01}
              onChange={(v) => {
                setLr(v);
                restart();
              }}
            />
          </ControlGrid>
          <div>
            <div className="relative flex h-3 overflow-hidden rounded-full">
              {zones.map((z, i) => {
                const from = i === 0 ? 0 : Math.min(LR_MAX, zones[i - 1].to);
                const to = Math.min(LR_MAX, z.to);
                return <div key={z.label} className={`h-full ${z.cls}`} style={{ width: `${(Math.max(0, to - from) / LR_MAX) * 100}%` }} title={z.label} />;
              })}
              <div className="absolute top-0 h-full w-1 -translate-x-1/2 rounded-full bg-zinc-900 transition-[left] duration-150" style={{ left: `${(lr / LR_MAX) * 100}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
              <span>η = 0</span>
              <span>
                1/L = {fmt(1 / L, 2)} · 2/L = {fmt(2 / L, 2)} (L = f″ = {fmt(L, 2)} at x = {fmt(near.x, 2)})
              </span>
              <span>η = {LR_MAX}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Readouts cols={3}>
              <Readout label="Step" value={path.length - 1} />
              <Readout label="x" value={diverged ? "∞" : fmt(cur, 4)} />
              <Readout label="Regime" value={regime} />
            </Readouts>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => restart()}>
              Reset
            </Button>
            <Button onClick={step} disabled={done}>
              Step
            </Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={done}>
              {playing && !done ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{status}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Plot x={F.x} y={F.y} width={520} height={330} axes="origin" xLabel="x" yLabel="f(x)" ariaLabel="Function with the gradient descent trail">
          {(s) => (
            <>
              <FnPath s={s} f={F.f} color={C.blue} width={2.5} />
              {mins.map((m) => (
                <Dot key={m.x} s={s} x={m.x} y={F.f(m.x)} r={4} color={C.ink} />
              ))}
              <Polyline s={s} points={pts} color={C.orange} width={1.75} opacity={0.85} />
              <path d={dotsPath(s, pts.slice(0, -1), 3.2)} fill="#ffffff" stroke={C.orange} strokeWidth={1.5} />
              {!diverged && <Dot s={s} x={cur} y={F.f(cur)} r={6.5} color={C.orange} />}
              <DragPoint
                s={s}
                x={x0}
                y={F.f(x0)}
                r={6}
                color={C.violet}
                label="Start point"
                step={0.05}
                onChange={(nx) => {
                  const c = clamp(nx, F.x[0] * 0.98, F.x[1] * 0.98);
                  setX0(c);
                  restart(c);
                }}
              />
            </>
          )}
        </Plot>
        <Plot
          x={[0, maxIt]}
          y={[Math.min(F.y[0], ...losses.map((p) => p[1])) - 0.05, Math.max(F.f(x0), 0.2) * 1.15]}
          width={360}
          height={330}
          xLabel="iteration"
          yLabel="f(x)"
          ariaLabel="Loss against iteration"
        >
          {(s) => (
            <>
              {mins.map((m) => (
                <HLine key={m.x} s={s} y={F.f(m.x)} color={C.faint} />
              ))}
              <Polyline s={s} points={losses} color={C.orange} width={2} />
              <path d={dotsPath(s, losses, 2.4)} fill={C.orange} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "f(x)", color: C.blue },
          { label: "Gradient descent iterates", color: C.orange },
          { label: "Start (drag me)", color: C.violet, shape: "dot" },
          { label: "Local minima", color: C.ink, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. 2D gradient descent with momentum and stopping rules.
// ------------------------------------------------------------------

type G2Key = "valley" | "banana" | "basins";
const PHI = 0.4;
const KAPPA = 12;
const G2: Record<G2Key, { label: string; f: Fn2; grad: (x: number, y: number) => Pt; x: Pt; y: Pt; levels: number[]; start: Pt; lr: number; lrMax: number; note: string }> = {
  valley: {
    label: "Narrow valley (κ = 12)",
    f: (x, y) => {
      const a = Math.cos(PHI) * x + Math.sin(PHI) * y;
      const b = -Math.sin(PHI) * x + Math.cos(PHI) * y;
      return 0.5 * (a * a + KAPPA * b * b);
    },
    grad: (x, y) => {
      const a = Math.cos(PHI) * x + Math.sin(PHI) * y;
      const b = -Math.sin(PHI) * x + Math.cos(PHI) * y;
      return [a * Math.cos(PHI) - KAPPA * b * Math.sin(PHI), a * Math.sin(PHI) + KAPPA * b * Math.cos(PHI)];
    },
    x: [-3, 3],
    y: [-2.6, 2.6],
    levels: [0.1, 0.4, 1, 2, 3.5, 5.5, 8, 11],
    start: [-2.6, 0.6],
    lr: 0.12,
    lrMax: 0.25,
    note: "Curvatures 1 and 12: stable only for η < 2/12 ≈ 0.167.",
  },
  banana: {
    label: "Banana (Rosenbrock)",
    f: (x, y) => (1 - x) ** 2 + 4 * (y - x * x) ** 2,
    grad: (x, y) => [-2 * (1 - x) - 16 * x * (y - x * x), 8 * (y - x * x)],
    x: [-2, 2],
    y: [-1.2, 3],
    levels: [0.05, 0.25, 0.75, 1.5, 3, 6, 12, 24],
    start: [-1.6, 2.4],
    lr: 0.03,
    lrMax: 0.08,
    note: "A curved valley: the floor is nearly flat, the walls steep (curvature ratio ≈ 110 at the minimum).",
  },
  basins: {
    label: "Two basins",
    f: (x, y) => 0.25 * x ** 4 - x * x + 0.25 * x + 0.9 * y * y + 0.3 * x * y,
    grad: (x, y) => [x ** 3 - 2 * x + 0.25 + 0.3 * y, 1.8 * y + 0.3 * x],
    x: [-2.6, 2.6],
    y: [-2.2, 2.2],
    levels: [-1.3, -1.0, -0.6, -0.2, 0.3, 1, 2, 3.5],
    start: [0.6, 1.8],
    lr: 0.1,
    lrMax: 0.5,
    note: "Non-convex: where you start decides which minimum you reach.",
  },
};
type StopRule = "grad" | "change" | "budget";
const MAX_STEPS = 600;

export function GradientDescent2D() {
  const [key, setKey] = useState<G2Key>("valley");
  const [lr, setLr] = useState(G2.valley.lr);
  const [beta, setBeta] = useState(0);
  const [rule, setRule] = useState<StopRule>("grad");
  const [path, setPath] = useState<Pt[]>([G2.valley.start]);
  const [vel, setVel] = useState<Pt>([0, 0]);
  const [playing, setPlaying] = useState(false);
  const P = G2[key];

  const map = useMemo(() => {
    const dom = equalDomains(P.x, P.y, 480, 420);
    const lo = Math.min(...P.levels);
    const layers = buildLayers(P.f, dom.x, dom.y, {
      levels: P.levels,
      nx: 84,
      bands: 18,
      norm: (v, g) => Math.sqrt(Math.max(0, (v - lo) / (g.max - lo))),
      color: heatColor,
    });
    return { dom, layers };
  }, [P]);

  const cur = path[path.length - 1];
  const fx = P.f(cur[0], cur[1]);
  const g = P.grad(cur[0], cur[1]);
  const gn = Math.hypot(g[0], g[1]);
  const prevF = path.length > 1 ? P.f(path[path.length - 2][0], path[path.length - 2][1]) : Infinity;
  const diverged = !Number.isFinite(fx) || Math.abs(cur[0]) > 1e3 || Math.abs(cur[1]) > 1e3;
  const stopGrad = gn < 1e-3;
  const stopChange = Math.abs(prevF - fx) < 1e-6;
  const stopBudget = path.length - 1 >= (rule === "budget" ? 100 : MAX_STEPS);
  const stopped = diverged || (rule === "grad" ? stopGrad : rule === "change" ? stopChange : false) || stopBudget;

  function step() {
    if (stopped) {
      setPlaying(false);
      return;
    }
    const nv: Pt = [beta * vel[0] - lr * g[0], beta * vel[1] - lr * g[1]];
    setVel(nv);
    setPath([...path, [cur[0] + nv[0], cur[1] + nv[1]]]);
  }
  useInterval(playing && !stopped, 70, step);

  function restart(from: Pt = path[0]) {
    setPath([from]);
    setVel([0, 0]);
    setPlaying(false);
  }

  const reason = diverged
    ? "Diverged: the learning rate is too large for the steepest direction."
    : stopped
      ? rule === "grad" && stopGrad
        ? `Stopped: ‖∇f‖ = ${fmt(gn, 5)} < 10⁻³ after ${path.length - 1} steps.`
        : rule === "change" && stopChange
          ? `Stopped: f changed by less than 10⁻⁶ in one step (after ${path.length - 1} steps). Careful: on a flat plateau this rule can fire far from the minimum.`
          : `Stopped: step budget of ${rule === "budget" ? 100 : MAX_STEPS} reached. f = ${fmt(fx, 5)}.`
      : path.length === 1
        ? `${P.note} Drag the start point or click the map, then press Play.`
        : `Step ${path.length - 1}: f = ${fmt(fx, 5)}, ‖∇f‖ = ${fmt(gn, 4)}.${beta > 0 ? " Momentum accumulates velocity along the consistent direction and damps the zig-zag across the valley." : ""}`;

  return (
    <Figure
      title="Gradient descent on a 2D landscape"
      caption={
        <>
          Every step moves against the gradient, i.e. perpendicular to the contour it is on. In a narrow valley that direction points mostly across
          the valley, so plain gradient descent zig-zags. Add momentum (β) and steps average out: progress along the valley adds up, the back-and-forth
          cancels. Try the banana with β = 0 and then β = 0.9.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Landscape"
              value={key}
              onChange={(k) => {
                setKey(k);
                setLr(G2[k].lr);
                setPath([G2[k].start]);
                setVel([0, 0]);
                setPlaying(false);
              }}
              options={(Object.keys(G2) as G2Key[]).map((k) => ({ value: k, label: G2[k].label }))}
            />
            <Segmented
              label="Stop when"
              value={rule}
              onChange={setRule}
              options={[
                { value: "grad", label: "‖∇f‖ < 10⁻³" },
                { value: "change", label: "|Δf| < 10⁻⁶" },
                { value: "budget", label: "100 steps" },
              ]}
            />
            <Slider
              label="Learning rate η"
              value={lr}
              min={0.002}
              max={P.lrMax}
              step={0.001}
              onChange={(v) => {
                setLr(v);
                restart();
              }}
              format={(v) => fmt(v, 3)}
            />
            <Slider
              label="Momentum β"
              value={beta}
              min={0}
              max={0.95}
              step={0.05}
              onChange={(v) => {
                setBeta(v);
                restart();
              }}
              hint="v ← βv − η∇f,  x ← x + v"
            />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            <Readouts cols={3}>
              <Readout label="Steps" value={path.length - 1} />
              <Readout label="f(x, y)" value={diverged ? "∞" : fmt(fx, 5)} />
              <Readout label="‖∇f‖" value={diverged ? "∞" : fmt(gn, 4)} />
            </Readouts>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => restart()}>
              Reset
            </Button>
            <Button onClick={step} disabled={stopped}>
              Step
            </Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={stopped}>
              {playing && !stopped ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{reason}</Narration>
      <div className="mx-auto mt-3 max-w-[36rem]">
        <Plot x={map.dom.x} y={map.dom.y} width={480} height={420} xLabel="x" yLabel="y" grid={false} ariaLabel="Contour map with a gradient descent path">
          {(s) => {
            const shown = path.filter((p) => Math.abs(p[0]) < 50 && Math.abs(p[1]) < 50);
            return (
              <>
                <ContourLayers s={s} layers={map.layers} />
                <rect
                  x={s.left}
                  y={s.top}
                  width={s.right - s.left}
                  height={s.bottom - s.top}
                  fill="transparent"
                  style={{ cursor: "crosshair" }}
                  onPointerDown={(e) => {
                    const svg = (e.currentTarget as Element).closest("svg[data-plot]") as SVGSVGElement | null;
                    if (!svg) return;
                    const ctm = svg.getScreenCTM();
                    if (!ctm) return;
                    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
                    restart([s.ix(pt.x), s.iy(pt.y)]);
                  }}
                />
                <Polyline s={s} points={shown} color={C.orange} width={2} />
                <path d={dotsPath(s, shown.slice(1, -1), 2.2)} fill="#ffffff" stroke={C.orange} strokeWidth={1.25} />
                {!diverged && <Dot s={s} x={cur[0]} y={cur[1]} r={6} color={C.orange} />}
                <DragPoint
                  s={s}
                  x={path[0][0]}
                  y={path[0][1]}
                  r={6}
                  color={C.violet}
                  label="Start point"
                  onChange={(nx, ny) => restart([nx, ny])}
                />
              </>
            );
          }}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Batch vs stochastic gradient descent on linear regression.
// ------------------------------------------------------------------

const SG_N = 40;
const SG_DATA: Pt[] = (() => {
  const rng = mulberry32(21);
  return Array.from({ length: SG_N }, () => {
    const x = -2 + 4 * rng();
    return [x, 1.5 * x + 0.5 + randn(rng, 0, 0.8)] as Pt;
  });
})();
const sgLoss = (w: number, b: number) => mean(SG_DATA.map(([x, y]) => (w * x + b - y) ** 2));
function sgGrad(w: number, b: number, idx: number[]): Pt {
  let gw = 0;
  let gb = 0;
  for (const i of idx) {
    const [x, y] = SG_DATA[i];
    const r = w * x + b - y;
    gw += 2 * r * x;
    gb += 2 * r;
  }
  return [gw / idx.length, gb / idx.length];
}
const SG_OPT = (() => {
  // Closed form for the reference minimum.
  const mx = mean(SG_DATA.map((p) => p[0]));
  const my = mean(SG_DATA.map((p) => p[1]));
  const sxy = SG_DATA.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0);
  const sxx = SG_DATA.reduce((a, [x]) => a + (x - mx) ** 2, 0);
  const w = sxy / sxx;
  return { w, b: my - w * mx, loss: 0 };
})();
const SG_MIN = sgLoss(SG_OPT.w, SG_OPT.b);
const SG_START: Pt = [-0.6, 2.3];
const SG_W: Pt = [-1, 3.6];
const SG_B: Pt = [-1.4, 2.6];
const ALL = Array.from({ length: SG_N }, (_, i) => i);

type SgRun = { batch: Pt[]; sgd: Pt[] };

export function BatchVsStochastic() {
  const [bs, setBs] = useState(1);
  const [lr, setLr] = useState(0.08);
  const [decay, setDecay] = useState(false);
  const [run, setRun] = useState<SgRun>({ batch: [SG_START], sgd: [SG_START] });
  const [playing, setPlaying] = useState(false);
  const t = run.sgd.length - 1;
  const done = t >= 300;

  const map = useMemo(() => {
    const dom = equalDomains(SG_W, SG_B, 460, 400);
    const layers = buildLayers(sgLoss, dom.x, dom.y, {
      levels: [0.75, 0.9, 1.2, 1.7, 2.5, 3.6, 5, 7, 9.5].map((v) => SG_MIN + v - 0.6),
      nx: 72,
      bands: 16,
      norm: (v, g) => Math.sqrt(Math.max(0, (v - g.min) / (g.max - g.min))),
      color: heatColor,
    });
    return { dom, layers };
  }, []);

  function step() {
    if (done) {
      setPlaying(false);
      return;
    }
    const rng = mulberry32(newSeed());
    const eta = decay ? lr / (1 + t / 30) : lr;
    const idx = bs >= SG_N ? ALL : Array.from({ length: bs }, () => Math.floor(rng() * SG_N));
    const sb = run.sgd[run.sgd.length - 1];
    const gs = sgGrad(sb[0], sb[1], idx);
    const fb = run.batch[run.batch.length - 1];
    const gb = sgGrad(fb[0], fb[1], ALL);
    setRun({
      batch: [...run.batch, [fb[0] - eta * gb[0], fb[1] - eta * gb[1]]],
      sgd: [...run.sgd, [sb[0] - eta * gs[0], sb[1] - eta * gs[1]]],
    });
  }
  useInterval(playing && !done, 60, step);

  function reset() {
    setRun({ batch: [SG_START], sgd: [SG_START] });
    setPlaying(false);
  }

  const lb = run.batch.map((p, i) => [i, sgLoss(p[0], p[1]) - SG_MIN] as Pt);
  const ls = run.sgd.map((p, i) => [i, sgLoss(p[0], p[1]) - SG_MIN] as Pt);
  const toLog = (pts: Pt[]) => pts.map(([i, v]) => [i, Math.log10(Math.max(1e-6, v))] as Pt);
  const recent = ls.slice(-30).map((p) => p[1]);
  const floor = recent.length ? mean(recent) : NaN;
  const sNow = run.sgd[run.sgd.length - 1];
  const bNow = run.batch[run.batch.length - 1];

  return (
    <Figure
      title="Batch vs stochastic gradient descent"
      caption={
        <>
          Fitting y = w·x + b to 40 points. Both runs start together with the same learning rate. Batch GD (blue) uses all 40 points per step and glides
          smoothly. SGD (orange) uses a random minibatch, so each step is a noisy but unbiased estimate of the true gradient: cheaper, wobbly, and with
          a constant learning rate it never settles; it keeps bouncing in a noise ball around the minimum. Turn on decay to make it settle.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented
              label="Minibatch size"
              value={bs}
              onChange={(v) => {
                setBs(v);
                reset();
              }}
              options={[
                { value: 1, label: "1" },
                { value: 4, label: "4" },
                { value: 16, label: "16" },
                { value: 40, label: "40 (full)" },
              ]}
            />
            <Slider
              label="Learning rate η"
              value={lr}
              min={0.01}
              max={0.3}
              step={0.01}
              onChange={(v) => {
                setLr(v);
                reset();
              }}
            />
            <div className="flex items-end">
              <Toggle
                label="Decay η: η₀ / (1 + t/30)"
                checked={decay}
                onChange={(v) => {
                  setDecay(v);
                  reset();
                }}
              />
            </div>
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            <Readouts cols={3}>
              <Readout label="Updates" value={t} />
              <Readout label="Batch excess loss" value={fmt(lb[lb.length - 1][1], 4)} color={C.blue} />
              <Readout label="SGD excess loss (avg last 30)" value={fmt(floor, 4)} color={C.orange} />
            </Readouts>
            <div className="flex-1" />
            <Button variant="ghost" onClick={reset}>
              Reset
            </Button>
            <Button onClick={step} disabled={done}>
              Step
            </Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={done}>
              {playing && !done ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {t === 0
          ? `Each SGD step costs ${bs} gradient evaluation${bs > 1 ? "s" : ""} instead of 40. Press Play and compare the paths.`
          : bs === SG_N
            ? "With the full batch the two runs are identical: SGD with batch size n is just gradient descent."
            : decay
              ? `With a decaying learning rate the SGD noise shrinks over time, so the orange path tightens onto the minimum (excess loss ${fmt(floor, 4)}).`
              : `SGD's excess loss hovers around ${fmt(floor, 4)} instead of going to 0: with a constant η the gradient noise keeps kicking it. Bigger batches or a smaller η shrink this noise floor.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={map.dom.x} y={map.dom.y} width={460} height={400} xLabel="slope w" yLabel="intercept b" grid={false} ariaLabel="Loss contours over w and b with batch and SGD paths">
          {(s) => (
            <>
              <ContourLayers s={s} layers={map.layers} />
              <Polyline s={s} points={run.batch} color={C.blue} width={2.25} />
              <Polyline s={s} points={run.sgd} color={C.orange} width={1.5} opacity={0.9} />
              <Dot s={s} x={bNow[0]} y={bNow[1]} r={5.5} color={C.blue} />
              <Dot s={s} x={sNow[0]} y={sNow[1]} r={5.5} color={C.orange} />
              <path d={`M${s.x(SG_OPT.w) - 7},${s.y(SG_OPT.b)}h14M${s.x(SG_OPT.w)},${s.y(SG_OPT.b) - 7}v14`} stroke={C.ink} strokeWidth={2.5} />
            </>
          )}
        </Plot>
        <Plot x={[0, Math.max(40, t + 5)]} y={[-4, 1.2]} width={460} height={400} xLabel="update t" yLabel="loss − min (log₁₀)" yTicks={[-4, -3, -2, -1, 0, 1]} formatY={(v) => `1e${v}`.replace("-", "−")} ariaLabel="Excess loss against updates">
          {(s) => (
            <>
              <Polyline s={s} points={toLog(ls)} color={C.orange} width={1.5} />
              <Polyline s={s} points={toLog(lb)} color={C.blue} width={2.5} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Batch gradient descent", color: C.blue },
          { label: `SGD, batch size ${bs}`, color: C.orange },
          { label: "Minimum", color: C.ink },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Learning-rate schedules on noisy gradients.
// ------------------------------------------------------------------

type Sched = "constant" | "step" | "exp" | "cosine" | "warmup" | "inv";
const T_SCHED = 200;
const SCHEDS: Record<Sched, { label: string; eta: (t: number, e0: number) => number; color: string; dash?: boolean }> = {
  constant: { label: "Constant", eta: (_t, e0) => e0, color: C.muted },
  step: { label: "Step decay", eta: (t, e0) => e0 * 0.3 ** Math.floor(t / 60), color: C.blue },
  exp: { label: "Exponential", eta: (t, e0) => e0 * 0.98 ** t, color: C.orange, dash: true },
  cosine: { label: "Cosine", eta: (t, e0) => e0 * 0.5 * (1 + Math.cos((Math.PI * t) / T_SCHED)), color: C.aqua },
  warmup: { label: "Warmup + cosine", eta: (t, e0) => (t < 20 ? (e0 * (t + 1)) / 20 : e0 * 0.5 * (1 + Math.cos((Math.PI * (t - 20)) / (T_SCHED - 20)))), color: C.violet, dash: true },
  inv: { label: "1/t", eta: (t, e0) => e0 / (1 + t / 20), color: C.yellow },
};
const SIGMA = 1;

function runSchedule(sched: Sched, e0: number, seed: number): Pt[] {
  const rng = mulberry32(seed);
  const noise = Array.from({ length: T_SCHED }, () => randn(rng));
  const out: Pt[] = [];
  let x = 6;
  for (let t = 0; t < T_SCHED; t++) {
    out.push([t, Math.log10(Math.max(1e-7, 0.5 * x * x))]);
    const eta = SCHEDS[sched].eta(t, e0);
    x = x - eta * (x + SIGMA * noise[t]);
  }
  return out;
}

export function LearningRateSchedules() {
  const [sel, setSel] = useState<Sched>("cosine");
  const [e0, setE0] = useState(0.5);
  const [seed, setSeed] = useState(7);
  const runs = useMemo(() => {
    const out = {} as Record<Sched, Pt[]>;
    for (const k of Object.keys(SCHEDS) as Sched[]) out[k] = runSchedule(k, e0, seed);
    return out;
  }, [e0, seed]);
  const tail = (k: Sched) => mean(runs[k].slice(-20).map((p) => 10 ** p[1]));
  const floorConst = (0.5 * e0 * SIGMA * SIGMA) / (2 - e0);

  return (
    <Figure
      title="Learning-rate schedules: fast early, precise late"
      caption={
        <>
          SGD on f(x) = x²/2 with noisy gradients (gradient + N(0, 1) noise), starting at x = 6. A big learning rate makes fast early progress, but
          noise keeps the loss bouncing at a floor proportional to η (dashed line, ≈ η/(2(2 − η)) for this problem). Schedules start large and shrink η
          so the iterate settles. Every schedule sees the same noise sequence.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented label="Highlight schedule" value={sel} onChange={setSel} options={(Object.keys(SCHEDS) as Sched[]).map((k) => ({ value: k, label: SCHEDS[k].label }))} />
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Slider label="Initial learning rate η₀" value={e0} min={0.05} max={1.5} step={0.05} onChange={setE0} />
              </div>
              <Button onClick={() => setSeed(newSeed())}>New noise</Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label={`${SCHEDS[sel].label}: final loss`} value={fmt(tail(sel), 4)} color={SCHEDS[sel].color} sub="mean of last 20 steps" />
            <Readout label="Constant η: final loss" value={fmt(tail("constant"), 4)} color={C.muted} />
            <Readout label="Theory floor (constant)" value={fmt(floorConst, 4)} sub="E[f] = η/(2(2−η))" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {sel === "constant"
          ? `A constant η = ${fmt(e0, 2)} gets close quickly, then stalls at a noise floor of about ${fmt(floorConst, 3)}: every step adds η × noise.`
          : `${SCHEDS[sel].label} ends at about ${fmt(tail(sel), 4)} vs ${fmt(tail("constant"), 4)} for a constant rate: shrinking η late in training averages away the gradient noise.${sel === "warmup" ? " Warmup starts tiny, which matters for large models where early gradients are unreliable and Adam's statistics are not yet estimated." : ""}`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[0, T_SCHED]} y={[0, e0 * 1.1]} width={420} height={300} xLabel="step t" yLabel="η_t" ariaLabel="Learning rate schedules">
          {(s) => (
            <>
              {(Object.keys(SCHEDS) as Sched[]).map((k) => (
                <FnPath
                  key={k}
                  s={s}
                  f={(t) => SCHEDS[k].eta(Math.floor(t), e0)}
                  samples={400}
                  color={SCHEDS[k].color}
                  width={k === sel ? 3 : 1.25}
                  opacity={k === sel ? 1 : 0.4}
                  dash={SCHEDS[k].dash ? "6 4" : undefined}
                />
              ))}
            </>
          )}
        </Plot>
        <Plot x={[0, T_SCHED]} y={[-5, 1.5]} width={420} height={300} xLabel="step t" yLabel="loss (log₁₀)" yTicks={[-5, -4, -3, -2, -1, 0, 1]} formatY={(v) => `1e${v}`.replace("-", "−")} ariaLabel="Loss under each schedule">
          {(s) => (
            <>
              <HLine s={s} y={Math.log10(floorConst)} color={C.ink} />
              <Label s={s} x={T_SCHED} y={Math.log10(floorConst)} dx={-4} dy={-6} anchor="end" size={10.5} color={C.ink}>
                constant-η noise floor
              </Label>
              {(Object.keys(SCHEDS) as Sched[]).map((k) =>
                k === sel ? null : <Polyline key={k} s={s} points={runs[k]} color={SCHEDS[k].color} width={1} opacity={0.3} />,
              )}
              <Polyline s={s} points={runs[sel]} color={SCHEDS[sel].color} width={2.25} />
              <Seg s={s} x1={0} y1={-5} x2={0} y2={1.5} color={C.axis} />
            </>
          )}
        </Plot>
      </div>
      <Legend className="mt-2" items={(Object.keys(SCHEDS) as Sched[]).map((k) => ({ label: SCHEDS[k].label, color: SCHEDS[k].color, dash: SCHEDS[k].dash }))} />
    </Figure>
  );
}
