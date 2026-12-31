"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Area, Dot, FnPath, Label, Legend, Plot, Polyline, Rect, Seg } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { clamp } from "@/lib/stats";

/* ------------------------------------------------------------------ */
/* Function catalogue: exact Taylor coefficients c_k = f^(k)(a) / k!   */
/* ------------------------------------------------------------------ */

type FnDef = {
  id: string;
  label: string;
  name: string;
  f: (x: number) => number;
  /** Taylor coefficients c_0..c_n about a. */
  coeffs: (a: number, n: number) => number[];
  /** Radius of convergence about a (Infinity when entire). */
  radius: (a: number) => number;
  x: [number, number];
  y: [number, number];
  aMin: number;
  aMax: number;
  /** Intervals on which f is drawn (avoids poles / domain edges). */
  segs: [number, number][];
  /** Allowed range for the probe point in the error-vs-order figure. */
  eMin: number;
  eMax: number;
};

const FACT: number[] = (() => {
  const out = [1];
  for (let k = 1; k <= 13; k++) out.push(out[k - 1] * k);
  return out;
})();

function sigmoidCoeffs(a: number, n: number): number[] {
  // s' = s - s^2 with s(t) = sum c_k t^k  =>  (k+1) c_{k+1} = c_k - sum_{i<=k} c_i c_{k-i}
  const c: number[] = [1 / (1 + Math.exp(-a))];
  for (let k = 0; k < n; k++) {
    let conv = 0;
    for (let i = 0; i <= k; i++) conv += c[i] * c[k - i];
    c.push((c[k] - conv) / (k + 1));
  }
  return c;
}

const FN_LIST: FnDef[] = [
  {
    id: "exp",
    label: "eˣ",
    name: "e^x",
    f: (x) => Math.exp(x),
    coeffs: (a, n) => Array.from({ length: n + 1 }, (_, k) => Math.exp(a) / FACT[k]),
    radius: () => Infinity,
    x: [-5, 4],
    y: [-3, 13],
    aMin: -3,
    aMax: 2.5,
    segs: [[-5, 4]],
    eMin: -3,
    eMax: 3,
  },
  {
    id: "sin",
    label: "sin x",
    name: "sin x",
    f: (x) => Math.sin(x),
    coeffs: (a, n) => {
      const s = Math.sin(a);
      const c = Math.cos(a);
      const cyc = [s, c, -s, -c];
      return Array.from({ length: n + 1 }, (_, k) => cyc[k % 4] / FACT[k]);
    },
    radius: () => Infinity,
    x: [-8, 8],
    y: [-3, 3],
    aMin: -6,
    aMax: 6,
    segs: [[-8, 8]],
    eMin: -6,
    eMax: 6,
  },
  {
    id: "cos",
    label: "cos x",
    name: "cos x",
    f: (x) => Math.cos(x),
    coeffs: (a, n) => {
      const s = Math.sin(a);
      const c = Math.cos(a);
      const cyc = [c, -s, -c, s];
      return Array.from({ length: n + 1 }, (_, k) => cyc[k % 4] / FACT[k]);
    },
    radius: () => Infinity,
    x: [-8, 8],
    y: [-3, 3],
    aMin: -6,
    aMax: 6,
    segs: [[-8, 8]],
    eMin: -6,
    eMax: 6,
  },
  {
    id: "ln",
    label: "ln(1+x)",
    name: "ln(1+x)",
    f: (x) => Math.log(1 + x),
    coeffs: (a, n) =>
      Array.from({ length: n + 1 }, (_, k) => (k === 0 ? Math.log(1 + a) : (k % 2 === 1 ? 1 : -1) / (k * Math.pow(1 + a, k)))),
    radius: (a) => 1 + a,
    x: [-1, 5],
    y: [-4, 3],
    aMin: -0.8,
    aMax: 3,
    segs: [[-0.995, 5]],
    eMin: -0.95,
    eMax: 3,
  },
  {
    id: "geo",
    label: "1/(1−x)",
    name: "1/(1-x)",
    f: (x) => 1 / (1 - x),
    coeffs: (a, n) => Array.from({ length: n + 1 }, (_, k) => 1 / Math.pow(1 - a, k + 1)),
    radius: (a) => Math.abs(1 - a),
    x: [-4, 3],
    y: [-3, 7],
    aMin: -2.5,
    aMax: 0.8,
    segs: [
      [-4, 0.995],
      [1.005, 3],
    ],
    eMin: -2.5,
    eMax: 2.5,
  },
  {
    id: "sig",
    label: "sigmoid",
    name: "σ(x)",
    f: (x) => 1 / (1 + Math.exp(-x)),
    coeffs: sigmoidCoeffs,
    radius: (a) => Math.sqrt(a * a + Math.PI * Math.PI),
    x: [-8, 8],
    y: [-0.6, 1.6],
    aMin: -4,
    aMax: 4,
    segs: [[-8, 8]],
    eMin: -6,
    eMax: 6,
  },
];

const FN_OPTIONS = FN_LIST.map((d) => ({ value: d.id, label: d.label }));

function getFn(id: string): FnDef {
  return FN_LIST.find((d) => d.id === id) ?? FN_LIST[0];
}

/** Horner evaluation of sum_{k<=n} c_k (x-a)^k. */
function polyEval(c: number[], a: number, n: number, x: number): number {
  const t = x - a;
  let acc = 0;
  for (let k = Math.min(n, c.length - 1); k >= 0; k--) acc = acc * t + c[k];
  return acc;
}

function num(v: number, d = 3): string {
  if (!Number.isFinite(v)) return "∞";
  if (Math.abs(v) < 1e-12) return "0";
  return fmt(v, d);
}

function RadiusMarks({
  s,
  a,
  R,
  y,
  xDom,
}: {
  s: Parameters<typeof Seg>[0]["s"];
  a: number;
  R: number;
  y: [number, number];
  xDom: [number, number];
}) {
  if (!Number.isFinite(R)) return null;
  return (
    <g>
      <Rect s={s} x0={a - R} y0={y[0]} x1={a + R} y1={y[1]} fill={C.green} opacity={0.07} />
      <Seg s={s} x1={a - R} y1={y[0]} x2={a - R} y2={y[1]} color={C.green} dash="5 4" width={1.5} />
      <Seg s={s} x1={a + R} y1={y[0]} x2={a + R} y2={y[1]} color={C.green} dash="5 4" width={1.5} />
      {a + R < xDom[1] ? (
        <Label s={s} x={a + R} y={y[1]} dx={-4} dy={16} anchor="end" color={C.green} size={11}>
          {`a+R = ${num(a + R, 2)}`}
        </Label>
      ) : null}
      {a - R > xDom[0] ? (
        <Label s={s} x={a - R} y={y[1]} dx={4} dy={16} color={C.green} size={11}>
          {`a−R = ${num(a - R, 2)}`}
        </Label>
      ) : null}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: explorer                                                  */
/* ------------------------------------------------------------------ */

export function TaylorExplorer() {
  const [fid, setFid] = useState("sin");
  const [n, setN] = useState(3);
  const [aRaw, setA] = useState(0);
  const [showErr, setShowErr] = useState(true);
  const fn = getFn(fid);
  const a = clamp(aRaw, fn.aMin, fn.aMax);
  const c = useMemo(() => fn.coeffs(a, 12), [fn, a]);
  const R = fn.radius(a);
  const P = (x: number) => polyEval(c, a, n, x);

  let maxErr = 0;
  for (let i = 0; i <= 40; i++) {
    const x = a - 1 + i / 20;
    const e = Math.abs(fn.f(x) - P(x));
    if (Number.isFinite(e) && e > maxErr) maxErr = e;
  }

  return (
    <Figure
      title="Try a Taylor polynomial"
      caption="Drag the dot (or use the slider) to move the start point a. Raise the order: the orange copy follows the blue curve near a. For ln(1+x), 1/(1−x) and the sigmoid, the green band is within R of a. Outside it, adding terms makes things worse in the long run."
      controls={
        <div className="space-y-3">
          <Segmented options={FN_OPTIONS} value={fid} onChange={setFid} label="Function" size="sm" />
          <Slider label="Order n" value={n} onChange={setN} min={0} max={12} step={1} format={(v) => String(v)} />
          <Slider
            label="Start point a"
            value={a}
            onChange={setA}
            min={fn.aMin}
            max={fn.aMax}
            step={0.05}
            format={(v) => v.toFixed(2)}
          />
          <Toggle label="Shade the error" checked={showErr} onChange={setShowErr} />
        </div>
      }
    >
      <Plot
        x={fn.x}
        y={fn.y}
        ariaLabel={`Taylor polynomial of order ${n} for ${fn.name} about a = ${a.toFixed(2)}`}
        axes="origin"
        grid
      >
        {(s) => (
          <>
            <RadiusMarks s={s} a={a} R={R} y={fn.y} xDom={fn.x} />
            {showErr
              ? fn.segs.map(([lo, hi], i) => (
                  <Area key={`e${i}`} s={s} f={P} base={fn.f} from={lo} to={hi} color={C.red} opacity={0.2} />
                ))
              : null}
            {fn.segs.map(([lo, hi], i) => (
              <FnPath key={`f${i}`} s={s} f={fn.f} from={lo} to={hi} color={C.blue} width={2.5} />
            ))}
            <FnPath s={s} f={P} color={C.orange} width={2.5} />
            <Seg s={s} x1={a} y1={fn.y[0]} x2={a} y2={fn.f(a)} color={C.muted} dash="3 3" width={1} />
            <DragPoint
              s={s}
              x={a}
              y={fn.f(a)}
              lock="y"
              xRange={[fn.aMin, fn.aMax]}
              snap={0.05}
              color={C.magenta}
              label="a"
              onChange={(nx) => setA(nx)}
            />
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: fn.name, color: C.blue },
          { label: `Taylor polynomial, order ${n}`, color: C.orange },
          { label: "error", color: C.red },
        ]}
      />
      <Readouts cols={4}>
        <Readout label="Order n" value={String(n)} color={C.orange} />
        <Readout label="f(a)" value={num(fn.f(a), 4)} sub={`a = ${a.toFixed(2)}`} />
        <Readout
          label="Radius R"
          value={Number.isFinite(R) ? num(R, 3) : "∞"}
          color={C.green}
          sub={Number.isFinite(R) ? "series works for |x−a| < R" : "works for every x"}
        />
        <Readout label="Biggest error within 1 of a" value={maxErr < 1e-4 ? maxErr.toExponential(1) : num(maxErr, 3)} color={C.red} />
      </Readouts>
      <div className="mt-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
          Terms: c<sub>k</sub> = f<sup>(k)</sup>(a) / k!
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
          {c.map((ck, k) => (
            <div
              key={k}
              className="rounded-md border border-line px-2 py-1 text-xs"
              style={{
                opacity: k <= n ? 1 : 0.35,
                backgroundColor: k === n ? "rgba(255,140,0,0.14)" : undefined,
              }}
            >
              <span className="font-semibold">k={k}</span>
              <span className="ml-2 tabular-nums">c = {num(ck, 4)}</span>
              <div className="tabular-nums text-muted">f⁽ᵏ⁾(a) = {num(ck * FACT[k], 4)}</div>
            </div>
          ))}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: term-by-term build-up (Maclaurin, a = 0)                   */
/* ------------------------------------------------------------------ */

export function BuildUp() {
  const [fid, setFid] = useState("sin");
  const st = useStepper(13, { interval: 1100 });
  const fn = getFn(fid);
  const c = useMemo(() => fn.coeffs(0, 12), [fn]);
  const k = st.i;
  const ck = c[k];
  const R = fn.radius(0);
  const P = (x: number) => polyEval(c, 0, k, x);
  const Pprev = (x: number) => polyEval(c, 0, k - 1, x);
  const term = (x: number) => ck * Math.pow(x, k);
  const zero = Math.abs(ck) < 1e-12;

  return (
    <Figure
      title="Add one term at a time"
      caption="Step (or press play) to add the next term, starting at 0. The dashed magenta curve is the new term c·xᵏ. The orange curve is the sum so far. sin and cos skip every other term. For ln(1+x), 1/(1−x) and the sigmoid, the sum cannot follow the curve past the green lines."
      controls={
        <div className="space-y-3">
          <Segmented
            options={FN_OPTIONS}
            value={fid}
            onChange={(v) => {
              setFid(v);
              st.reset();
            }}
            label="Function"
            size="sm"
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <Plot x={fn.x} y={fn.y} ariaLabel={`Maclaurin series of ${fn.name} built up to order ${k}`} axes="origin" grid>
        {(s) => (
          <>
            <RadiusMarks s={s} a={0} R={R} y={fn.y} xDom={fn.x} />
            {fn.segs.map(([lo, hi], i) => (
              <FnPath key={`f${i}`} s={s} f={fn.f} from={lo} to={hi} color={C.blue} width={2.5} />
            ))}
            {k > 0 ? <FnPath s={s} f={Pprev} color={C.orange} width={1.5} dash="2 4" opacity={0.6} /> : null}
            {!zero && k > 0 ? <FnPath s={s} f={term} color={C.magenta} width={2} dash="6 4" /> : null}
            <FnPath s={s} f={P} color={C.orange} width={2.75} />
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: fn.name, color: C.blue },
          { label: `sum through order ${k}`, color: C.orange },
          { label: "newest term", color: C.magenta, dash: true },
        ]}
      />
      <Readouts cols={3}>
        <Readout label="Order" value={String(k)} color={C.orange} />
        <Readout label={`Coefficient c${k}`} value={num(ck, 5)} sub={`f⁽${k}⁾(0) / ${k}!`} color={C.magenta} />
        <Readout label="Value at x = 1" value={num(P(1), 5)} sub={`true: ${num(fn.f(1), 5)}`} />
      </Readouts>
      <Narration>
        {k === 0
          ? `Start with the fixed number f(0) = ${num(c[0], 4)}: a flat line through the right value at 0.`
          : zero
            ? `The number in front of x^${k} is exactly 0, because derivative number ${k} of ${fn.name} is 0 at 0. This step changes nothing.`
            : `Add ${num(ck, 4)}·x^${k}. This term is small near 0 and grows as you move away, so it changes the sum mostly farther out.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: linear vs quadratic approximation of a loss               */
/* ------------------------------------------------------------------ */

const LO = -4;
const HI = 5;
const spl = (z: number) => Math.max(z, 0) + Math.log1p(Math.exp(-Math.abs(z)));
const sg = (z: number) => 1 / (1 + Math.exp(-z));
const loss = (w: number) => spl(w - 2) + spl(-2 * (w + 1));
const d1 = (w: number) => sg(w - 2) - 2 * sg(-2 * (w + 1));
const d2 = (w: number) => {
  const p = sg(w - 2);
  const q = sg(-2 * (w + 1));
  return p * (1 - p) + 4 * q * (1 - q);
};

type PathPt = { w: number; kind: "start" | "gd" | "newton" };

export function LinearVsQuadratic() {
  const [path, setPath] = useState<PathPt[]>([{ w: -3, kind: "start" }]);
  const [eta, setEta] = useState(0.8);
  const cur = path[path.length - 1];
  const w = cur.w;
  const L0 = loss(w);
  const g = d1(w);
  const h = d2(w);
  const wNewtonRaw = w - g / h;
  const wGdRaw = w - eta * g;
  const lin = (x: number) => L0 + g * (x - w);
  const quad = (x: number) => L0 + g * (x - w) + 0.5 * h * (x - w) * (x - w);

  return (
    <Figure
      title="Straight copy or curved copy: gradient descent and Newton"
      caption="The orange line is the first-order copy of the loss at w. It has no bottom, so you must choose a step size η for gradient descent. The magenta parabola is the second-order copy. It has a lowest point, and Newton's method jumps to it. Try both buttons from the same start, then drag the point to a flat part and compare."
      controls={
        <div className="space-y-3">
          <Slider label="Learning rate η" value={eta} onChange={setEta} min={0.05} max={3} step={0.05} format={(v) => v.toFixed(2)} />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                setPath((p) => {
                  const last = p[p.length - 1].w;
                  return [...p, { w: clamp(last - eta * d1(last), LO, HI), kind: "gd" as const }];
                })
              }
            >
              Take a gradient step
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                setPath((p) => {
                  const last = p[p.length - 1].w;
                  return [...p, { w: clamp(last - d1(last) / d2(last), LO, HI), kind: "newton" as const }];
                })
              }
            >
              Take a Newton step
            </Button>
            <Button variant="ghost" onClick={() => setPath([{ w: -3, kind: "start" }])}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Plot x={[LO, HI]} y={[-0.5, 7]} ariaLabel="Loss curve with a straight copy and a curved copy at w" axes="frame" grid xLabel="w" yLabel="loss L(w)">
        {(s) => (
          <>
            <FnPath s={s} f={loss} color={C.blue} width={2.75} />
            <FnPath s={s} f={lin} color={C.orange} width={2} />
            <FnPath s={s} f={quad} color={C.magenta} width={2} dash="6 4" />
            {path.length > 1 ? <Polyline s={s} points={path.map((p) => [p.w, loss(p.w)] as [number, number])} color={C.muted} /> : null}
            {path.slice(0, -1).map((p, i) => (
              <Dot key={i} s={s} x={p.w} y={loss(p.w)} r={4} color={p.kind === "newton" ? C.magenta : p.kind === "gd" ? C.orange : C.muted} />
            ))}
            <Dot s={s} x={clamp(wNewtonRaw, LO, HI)} y={quad(clamp(wNewtonRaw, LO, HI))} r={5} color={C.magenta} title="Bottom of the parabola (where Newton jumps)" />
            <Dot s={s} x={clamp(wGdRaw, LO, HI)} y={lin(clamp(wGdRaw, LO, HI))} r={5} color={C.orange} title="Gradient step target" />
            <DragPoint
              s={s}
              x={w}
              y={L0}
              lock="y"
              xRange={[LO, HI]}
              snap={0.05}
              color={C.blue}
              label="w"
              onChange={(nx) => setPath([{ w: nx, kind: "start" }])}
            />
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "loss L(w)", color: C.blue },
          { label: "straight copy (1st order)", color: C.orange },
          { label: "curved copy (2nd order)", color: C.magenta, dash: true },
        ]}
      />
      <Readouts cols={4}>
        <Readout label="w" value={num(w, 4)} sub={`L = ${num(L0, 4)}`} color={C.blue} />
        <Readout label="L′(w), L″(w)" value={`${num(g, 3)}, ${num(h, 3)}`} sub="slope, bend" />
        <Readout label="Gradient step to" value={num(wGdRaw, 3)} sub="w − η L′(w)" color={C.orange} />
        <Readout label="Newton step to" value={num(wNewtonRaw, 3)} sub="w − L′(w) / L″(w)" color={C.magenta} />
      </Readouts>
      <Narration>
        {`Steps taken: ${path.length - 1}. Gradient descent acts as if the bend were 1/η everywhere. Newton measures the real bend, L″(w) = ${num(h, 3)}, and divides by it. Where L″ is tiny, Newton can leap very far. Where the curve bends sharply, it takes a small step.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: error vs order on a log scale                              */
/* ------------------------------------------------------------------ */

export function ErrorVsOrder() {
  const [fid, setFid] = useState("ln");
  const [xRaw, setX] = useState(0.5);
  const fn = getFn(fid);
  const x0 = clamp(xRaw, fn.eMin, fn.eMax);
  const x = fn.id === "geo" && Math.abs(x0 - 1) < 1e-6 ? 1.01 : x0;
  const R = fn.radius(0);
  const c = fn.coeffs(0, 12);
  const truth = fn.f(x);

  const pts: [number, number][] = [];
  let sum = 0;
  for (let k = 0; k <= 12; k++) {
    sum += c[k] * Math.pow(x, k);
    const err = Math.abs(truth - sum);
    pts.push([k, Math.log10(Math.max(err, 1e-17))]);
  }
  // ln(1+x) still settles at x = 1 itself (the edge of its radius), only very slowly.
  const inside = Math.abs(x) < R || (fn.id === "ln" && Math.abs(x - 1) < 1e-9);
  const first = pts[0][1];
  const last = pts[12][1];

  return (
    <Figure
      title="How fast does the error shrink?"
      caption="The error |f(x) − Pₙ(x)| at one x, for each order n, starting at 0. The scale is log: equal gaps mean equal times bigger. Inside the radius the error heads down in the long run. Slide x past the radius of ln(1+x), 1/(1−x) or σ and it heads up."
      controls={
        <div className="space-y-3">
          <Segmented options={FN_OPTIONS} value={fid} onChange={setFid} label="Function" size="sm" />
          <Slider label="Measure at x" value={x} onChange={setX} min={fn.eMin} max={fn.eMax} step={0.05} format={(v) => v.toFixed(2)} />
        </div>
      }
    >
      <Plot
        x={[-0.5, 12.5]}
        y={[-17, 6]}
        ariaLabel={`Log10 of the error for each polynomial order for ${fn.name} at x = ${x.toFixed(2)}`}
        axes="frame"
        grid
        xLabel="order n"
        yLabel="error (log10)"
        formatY={(v) => `1e${Math.round(v)}`}
        formatX={(v) => String(Math.round(v))}
      >
        {(s) => (
          <>
            <Polyline s={s} points={pts} color={inside ? C.green : C.red} />
            {pts.map((p, i) => (
              <Dot key={i} s={s} x={p[0]} y={p[1]} r={4} color={inside ? C.green : C.red} title={`n = ${i}, error = 10^${p[1].toFixed(2)}`} />
            ))}
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="x" value={num(x, 2)} sub={`f(x) = ${num(truth, 5)}`} />
        <Readout label="Radius R (from 0)" value={Number.isFinite(R) ? num(R, 3) : "∞"} color={C.green} />
        <Readout
          label="Verdict"
          value={inside ? "converging" : "diverging"}
          color={inside ? C.green : C.red}
          sub={`${last < first ? "down" : "up"} from 1e${Math.round(first)} to 1e${Math.round(last)}`}
        />
      </Readouts>
    </Figure>
  );
}
