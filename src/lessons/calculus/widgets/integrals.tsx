"use client";

import { useMemo, useState } from "react";
import { Area, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { clamp, normalCdf, normalPdf } from "@/lib/stats";
import { mulberry32, newSeed } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { dotsPath, type Fn1, type Pt } from "./_shared";

// ------------------------------------------------------------------
// 1. Riemann sums.
// ------------------------------------------------------------------

type RsKey = "square" | "sin" | "exp" | "wiggle";
const RS: Record<RsKey, { label: string; f: Fn1; a: number; b: number; exact: number; exactLabel: string; y: Pt }> = {
  square: { label: "x² on [0, 2]", f: (x) => x * x, a: 0, b: 2, exact: 8 / 3, exactLabel: "8/3", y: [-0.3, 4.4] },
  sin: { label: "sin x on [0, π]", f: Math.sin, a: 0, b: Math.PI, exact: 2, exactLabel: "2", y: [-0.15, 1.25] },
  exp: { label: "eˣ on [0, 2]", f: Math.exp, a: 0, b: 2, exact: Math.E ** 2 - 1, exactLabel: "e² − 1", y: [-0.5, 7.9] },
  wiggle: {
    label: "1 + 0.3x + 0.5 sin 3x on [0, 3]",
    f: (x) => 1 + 0.3 * x + 0.5 * Math.sin(3 * x),
    a: 0,
    b: 3,
    exact: 3 + 1.35 + (1 - Math.cos(9)) / 6,
    exactLabel: "4.35 + (1 − cos 9)/6",
    y: [-0.2, 2.6],
  },
};

type Method = "left" | "right" | "mid" | "trap";
const METHODS: { value: Method; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
  { value: "mid", label: "Midpoint" },
  { value: "trap", label: "Trapezoid" },
];
const METHOD_COLOR: Record<Method, string> = { left: C.blue, right: C.orange, mid: C.aqua, trap: C.yellow };
const METHOD_ORDER: Record<Method, number> = { left: 1, right: 1, mid: 2, trap: 2 };

function riemann(f: Fn1, a: number, b: number, n: number, m: Method): number {
  const h = (b - a) / n;
  let s = 0;
  if (m === "trap") {
    s = (f(a) + f(b)) / 2;
    for (let i = 1; i < n; i++) s += f(a + i * h);
    return s * h;
  }
  const off = m === "left" ? 0 : m === "right" ? 1 : 0.5;
  for (let i = 0; i < n; i++) s += f(a + (i + off) * h);
  return s * h;
}

const N_MAX_ERR = 256;

export function RiemannSums() {
  const [key, setKey] = useState<RsKey>("square");
  const [method, setMethod] = useState<Method>("left");
  const [n, setN] = useState(4);
  const [auto, setAuto] = useState(false);
  const F = RS[key];
  const approx = riemann(F.f, F.a, F.b, n, method);
  const err = approx - F.exact;
  const err2 = riemann(F.f, F.a, F.b, 2 * n, method) - F.exact;
  const ratio = Math.abs(err2) > 1e-15 ? Math.abs(err / err2) : Infinity;

  useInterval(auto, 750, () => {
    if (n >= 64) setAuto(false);
    else setN(Math.min(64, n * 2));
  });

  const errCurves = useMemo(() => {
    const out = {} as Record<Method, Pt[]>;
    for (const m of METHODS) {
      const pts: Pt[] = [];
      for (let k = 1; k <= N_MAX_ERR; k++) {
        const e = Math.abs(riemann(F.f, F.a, F.b, k, m.value) - F.exact);
        pts.push([Math.log2(k), e > 0 ? Math.max(-12, Math.log10(e)) : -12]);
      }
      out[m.value] = pts;
    }
    return out;
  }, [F]);

  const h = (F.b - F.a) / n;
  const shapes = Array.from({ length: n }, (_, i) => {
    const x0 = F.a + i * h;
    const x1 = x0 + h;
    if (method === "trap") return { x0, x1, y0: F.f(x0), y1: F.f(x1), xs: NaN };
    const xs = x0 + (method === "left" ? 0 : method === "right" ? h : h / 2);
    const y = F.f(xs);
    return { x0, x1, y0: y, y1: y, xs };
  });

  const order = METHOD_ORDER[method];
  const measured = Number.isFinite(ratio) && ratio > 0 ? Math.log2(ratio) : NaN;
  const power = Math.abs(measured - 2) < 0.35 ? "²" : Math.abs(measured - 1) < 0.35 ? "" : null;
  const special = key === "sin" && order === 1 ? " Here f(0) = f(π) = 0, so the left sum, the right sum and the trapezoid rule are identical, and the endpoint error cancels." : "";
  const msg =
    n === 1
      ? "One strip is a crude guess. Increase n: each strip gets narrower and the staircase hugs the curve."
      : `With n = ${n} strips the ${METHODS.find((m) => m.value === method)?.label.toLowerCase()} sum is off by ${fmt(Math.abs(err), 5)}. Doubling n divides the error by about ${Number.isFinite(ratio) ? fmt(ratio, 2) : "∞"}${power !== null ? `: the signature of an error ∝ 1/n${power}` : ""}.${special}`;

  return (
    <Figure
      title="Riemann sums converge to the area"
      caption={
        <>
          Approximate the area under the curve with n strips. Left and right sums use one endpoint per strip (error ∝ 1/n); the midpoint and
          trapezoid rules cancel the first-order error (∝ 1/n²). The right panel is the error against n on log-log axes: slope −1 vs slope −2.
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
                setAuto(false);
              }}
              options={(Object.keys(RS) as RsKey[]).map((k) => ({ value: k, label: RS[k].label.split(" on ")[0] }))}
            />
            <Segmented label="Rule" value={method} onChange={setMethod} options={METHODS} />
            <Slider
              label="Number of strips n"
              value={n}
              min={1}
              max={64}
              step={1}
              onChange={(v) => {
                setAuto(false);
                setN(v);
              }}
            />
            <div className="flex items-end justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setAuto(false);
                  setN(1);
                }}
              >
                n = 1
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (n >= 64) setN(1);
                  setAuto(true);
                }}
                disabled={auto}
              >
                Keep doubling n
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Riemann sum" value={fmt(approx, 6)} color={METHOD_COLOR[method]} />
            <Readout label="Exact area" value={fmt(F.exact, 6)} sub={F.exactLabel} />
            <Readout label="Error" value={fmt(err, 6)} />
            <Readout label="err(n) / err(2n)" value={Number.isFinite(ratio) ? fmt(ratio, 2) : "∞"} sub="2 means 1/n, 4 means 1/n²" />
          </Readouts>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Plot x={[F.a - (F.b - F.a) * 0.06, F.b + (F.b - F.a) * 0.06]} y={F.y} height={340} width={520} xLabel="x" ariaLabel="Curve with Riemann strips">
          {(s) => (
            <>
              <Area s={s} f={F.f} from={F.a} to={F.b} color={C.blue} opacity={0.08} />
              {shapes.map((r, i) =>
                method === "trap" ? (
                  <Polyline
                    key={i}
                    s={s}
                    closed
                    points={[
                      [r.x0, 0],
                      [r.x0, r.y0],
                      [r.x1, r.y1],
                      [r.x1, 0],
                    ]}
                    color={METHOD_COLOR[method]}
                    width={n > 32 ? 0.6 : 1.2}
                    fill={METHOD_COLOR[method]}
                    fillOpacity={0.3}
                  />
                ) : (
                  <Polyline
                    key={i}
                    s={s}
                    closed
                    points={[
                      [r.x0, 0],
                      [r.x0, r.y0],
                      [r.x1, r.y0],
                      [r.x1, 0],
                    ]}
                    color={METHOD_COLOR[method]}
                    width={n > 32 ? 0.6 : 1.2}
                    fill={METHOD_COLOR[method]}
                    fillOpacity={0.3}
                  />
                ),
              )}
              <HLine s={s} y={0} color={C.axis} dash="" />
              <FnPath s={s} f={F.f} color={C.ink} width={2.25} />
              {n <= 24 && method !== "trap" && shapes.map((r, i) => <Dot key={`d${i}`} s={s} x={r.xs} y={r.y0} r={3.5} color={METHOD_COLOR[method]} stroke={C.ink} strokeWidth={1} />)}
            </>
          )}
        </Plot>
        <Plot
          x={[0, 8]}
          y={[-12, 1]}
          height={340}
          width={380}
          xLabel="strips n (log scale)"
          yLabel="|error|"
          xTicks={[0, 2, 4, 6, 8]}
          formatX={(v) => String(2 ** v)}
          yTicks={[-12, -9, -6, -3, 0]}
          formatY={(v) => `1e${v}`.replace("-", "−")}
          ariaLabel="Error against number of strips on log-log axes"
        >
          {(s) => (
            <>
              {METHODS.map((m) => (
                <Polyline
                  key={m.value}
                  s={s}
                  points={errCurves[m.value]}
                  color={METHOD_COLOR[m.value]}
                  width={m.value === method ? 2.75 : 1.25}
                  opacity={m.value === method ? 1 : 0.45}
                  dash={m.value === "right" || m.value === "trap" ? "5 3" : undefined}
                />
              ))}
              <Dot s={s} x={Math.log2(n)} y={Math.abs(err) > 0 ? Math.max(-12, Math.log10(Math.abs(err))) : -12} r={6} color={METHOD_COLOR[method]} stroke={C.ink} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={METHODS.map((m) => ({ label: m.label, color: METHOD_COLOR[m.value], dash: m.value === "right" || m.value === "trap" }))}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Accumulation function and the fundamental theorem.
// ------------------------------------------------------------------

type AcKey = "wave" | "poly" | "bell";
const AC: Record<AcKey, { label: string; f: Fn1; A: Fn1; a: number; b: number; y: Pt; ay: Pt }> = {
  wave: {
    label: "1.2 sin(1.4t) + 0.35",
    f: (t) => 1.2 * Math.sin(1.4 * t) + 0.35,
    A: (x) => (1.2 / 1.4) * (1 - Math.cos(1.4 * x)) + 0.35 * x,
    a: 0,
    b: 6.5,
    y: [-1.1, 1.8],
    ay: [-0.3, 4.3],
  },
  poly: {
    label: "t²/2 − 2t + 1.2",
    f: (t) => (t * t) / 2 - 2 * t + 1.2,
    A: (x) => x ** 3 / 6 - x * x + 1.2 * x,
    a: 0,
    b: 4.6,
    y: [-1.1, 2.7],
    ay: [-1.25, 0.75],
  },
  bell: {
    label: "standard normal density φ(t)",
    f: (t) => normalPdf(t),
    A: (x) => normalCdf(x) - normalCdf(-3.5),
    a: -3.5,
    b: 3.5,
    y: [-0.05, 0.48],
    ay: [-0.08, 1.12],
  },
};
const STRIP = 0.12;

export function AccumulationFTC() {
  const [key, setKey] = useState<AcKey>("wave");
  const [x, setX] = useState(1.6);
  const [playing, setPlaying] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const F = AC[key];
  const fx = F.f(x);
  const Ax = F.A(x);
  const slopeA = (F.A(x + 1e-5) - F.A(x - 1e-5)) / 2e-5;

  useAnimationFrame(playing, (dt) => {
    const nx = x + dt * (F.b - F.a) * 0.11;
    if (nx >= F.b) {
      setX(F.b);
      setPlaying(false);
    } else setX(nx);
  });

  const pos = (t: number) => Math.max(0, F.f(t));
  const neg = (t: number) => Math.min(0, F.f(t));
  const msg =
    Math.abs(fx) < 0.03
      ? `f(x) ≈ 0 here, so A(x) is momentarily flat: adding a thin strip adds almost no area. This is a peak or valley of A.`
      : fx > 0
        ? `f(x) = ${fmt(fx, 3)} > 0: each extra sliver of width Δx adds about f(x)·Δx of area, so A(x) is climbing with slope exactly f(x).`
        : `f(x) = ${fmt(fx, 3)} < 0: the curve is below the axis, so new area counts as negative and A(x) is going down.`;

  return (
    <Figure
      title="The accumulated area A(x), and why its slope is f(x)"
      caption={
        <>
          Drag the upper limit x (or press Play). Top: the signed area from {F.a} to x, blue above the axis and orange below it. Bottom: A(x), the
          running total. The tangent to A always has slope f(x): the fundamental theorem of calculus, seen live. The thin dark strip is the next
          ΔA ≈ f(x)·Δx.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Integrand f(t)"
              value={key}
              onChange={(k) => {
                setKey(k);
                setPlaying(false);
                setX(k === "bell" ? -1 : 1.6);
              }}
              options={[
                { value: "wave", label: "Wave" },
                { value: "poly", label: "Parabola" },
                { value: "bell", label: "Bell curve" },
              ]}
            />
            <div className="flex items-end justify-end gap-3">
              <Toggle label="Show all of A" checked={showAll} onChange={setShowAll} />
              <Button
                variant="primary"
                onClick={() => {
                  if (!playing && x >= F.b - 1e-6) setX(F.a);
                  setPlaying(!playing);
                }}
              >
                {playing ? "Pause" : "Play"}
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Upper limit x" value={fmt(x, 3)} />
            <Readout label="A(x) = ∫ f" value={fmt(Ax, 4)} color={C.violet} />
            <Readout label="Height f(x)" value={fmt(fx, 4)} color={C.blue} />
            <Readout label="Slope of A at x" value={fmt(slopeA, 4)} color={C.orange} sub="numerically" />
          </Readouts>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 space-y-1">
        <Plot x={[F.a, F.b]} y={F.y} height={240} axes="origin" yLabel={`f(t) = ${F.label}`} ariaLabel="Integrand with the signed area up to x shaded">
          {(s) => (
            <>
              <Area s={s} f={pos} from={F.a} to={x} color={C.blue} opacity={0.28} />
              <Area s={s} f={neg} from={F.a} to={x} color={C.orange} opacity={0.32} />
              <Area s={s} f={F.f} from={x} to={Math.min(F.b, x + STRIP)} color={C.ink} opacity={0.55} />
              <FnPath s={s} f={F.f} color={C.blue} width={2.5} />
              <VLine s={s} x={x} color={C.muted} />
              <DragPoint s={s} x={x} y={fx} color={C.blue} label="Upper limit x" step={0.05} onChange={(nx) => {
                  setPlaying(false);
                  setX(clamp(nx, F.a, F.b));
                }} />
            </>
          )}
        </Plot>
        <Plot x={[F.a, F.b]} y={F.ay} height={210} axes="origin" xLabel="x" yLabel="A(x)" ariaLabel="Accumulation function with tangent line">
          {(s) => {
            const t = 55 / Math.hypot(s.kx, fx * s.ky);
            return (
              <>
                {showAll && <FnPath s={s} f={F.A} color={C.violet} width={1.5} dash="5 4" opacity={0.6} />}
                <FnPath s={s} f={F.A} from={F.a} to={x} color={C.violet} width={2.75} />
                <VLine s={s} x={x} color={C.muted} />
                <Seg s={s} x1={x - t} y1={Ax - fx * t} x2={x + t} y2={Ax + fx * t} color={C.orange} width={3} />
                <Dot s={s} x={x} y={Ax} r={6} color={C.violet} />
              </>
            );
          }}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "f(t)", color: C.blue },
          { label: "Positive area", color: C.blue, shape: "box" },
          { label: "Negative area", color: C.orange, shape: "box" },
          { label: "A(x) = ∫ f(t) dt", color: C.violet },
          { label: "Tangent to A, slope f(x)", color: C.orange },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Area under a density = probability.
// ------------------------------------------------------------------

type DnKey = "normal" | "exp" | "uniform" | "mix";
const DN: Record<DnKey, { label: string; pdf: Fn1; cdf: Fn1; x: Pt; y: Pt; a: number; b: number }> = {
  normal: { label: "Normal(0, 1)", pdf: (x) => normalPdf(x), cdf: (x) => normalCdf(x), x: [-4, 4], y: [-0.03, 0.46], a: -1, b: 1 },
  exp: { label: "Exponential(1)", pdf: (x) => (x < 0 ? 0 : Math.exp(-x)), cdf: (x) => (x < 0 ? 0 : 1 - Math.exp(-x)), x: [-1, 6], y: [-0.06, 1.12], a: 0.5, b: 2 },
  uniform: {
    label: "Uniform(0, 0.5)",
    pdf: (x) => (x >= 0 && x <= 0.5 ? 2 : 0),
    cdf: (x) => clamp(x / 0.5, 0, 1),
    x: [-0.5, 1],
    y: [-0.1, 2.4],
    a: 0.1,
    b: 0.3,
  },
  mix: {
    label: "Mixture of two normals",
    pdf: (x) => 0.5 * normalPdf(x, -1.5, 0.6) + 0.5 * normalPdf(x, 1.5, 0.8),
    cdf: (x) => 0.5 * normalCdf(x, -1.5, 0.6) + 0.5 * normalCdf(x, 1.5, 0.8),
    x: [-4, 4.5],
    y: [-0.03, 0.4],
    a: -0.5,
    b: 2,
  },
};

export function AreaUnderDensity() {
  const [key, setKey] = useState<DnKey>("normal");
  const [a, setA] = useState(DN.normal.a);
  const [b, setB] = useState(DN.normal.b);
  const D = DN[key];
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const p = D.cdf(hi) - D.cdf(lo);
  const peak = D.pdf(hi);

  return (
    <Figure
      title="Probability is area under a density"
      caption={
        <>
          Drag the two handles on the axis. P(a &lt; X &lt; b) is the shaded area, and it equals F(b) − F(a), the rise of the CDF (bottom). The CDF is
          the accumulation function of the density: the fundamental theorem again. Try the uniform density, whose height is 2.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Density"
            value={key}
            onChange={(k) => {
              setKey(k);
              setA(DN[k].a);
              setB(DN[k].b);
            }}
            options={(Object.keys(DN) as DnKey[]).map((k) => ({ value: k, label: DN[k].label }))}
          />
          <Readouts cols={4}>
            <Readout label="Interval" value={`[${fmt(lo, 2)}, ${fmt(hi, 2)}]`} />
            <Readout label="P(a < X < b)" value={fmt(p, 4)} color={C.blue} sub="area = F(b) − F(a)" />
            <Readout label="Density at b" value={fmt(peak, 3)} sub={peak > 1 ? "> 1 is fine: not a probability" : "height, not probability"} />
            <Readout label="P(X = b)" value="0" sub="a line has no area" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {key === "uniform"
          ? "The density is 2 on [0, 0.5]: a height above 1 is perfectly legal, because only areas are probabilities. The total area is 2 × 0.5 = 1."
          : p > 0.95
            ? `This interval holds ${fmt(p * 100, 1)}% of the probability: almost all of the area.`
            : `The shaded area is ${fmt(p, 4)}, so a random draw lands in [${fmt(lo, 2)}, ${fmt(hi, 2)}] about ${fmt(p * 100, 1)}% of the time.`}
      </Narration>
      <div className="mt-3 space-y-1">
        <Plot x={D.x} y={D.y} height={240} yLabel="density f(x)" ariaLabel="Density with the area between a and b shaded">
          {(s) => (
            <>
              <Area s={s} f={D.pdf} from={lo} to={hi} color={C.blue} opacity={0.35} samples={300} />
              <FnPath s={s} f={D.pdf} color={C.blue} width={2.5} samples={600} />
              <DragPoint s={s} x={a} y={0} lock="y" color={C.ink} r={6} label="Lower limit a" step={0.05} onChange={(nx) => setA(nx)} />
              <DragPoint s={s} x={b} y={0} lock="y" color={C.ink} r={6} label="Upper limit b" step={0.05} onChange={(nx) => setB(nx)} />
            </>
          )}
        </Plot>
        <Plot x={D.x} y={[-0.05, 1.08]} height={200} xLabel="x" yLabel="CDF F(x)" ariaLabel="Cumulative distribution function with F(b) − F(a) marked">
          {(s) => (
            <>
              <FnPath s={s} f={D.cdf} color={C.violet} width={2.5} samples={600} />
              <Seg s={s} x1={D.x[0]} y1={D.cdf(lo)} x2={lo} y2={D.cdf(lo)} dash="3 3" color={C.muted} />
              <Seg s={s} x1={D.x[0]} y1={D.cdf(hi)} x2={hi} y2={D.cdf(hi)} dash="3 3" color={C.muted} />
              <Seg s={s} x1={lo} y1={0} x2={lo} y2={D.cdf(lo)} dash="3 3" color={C.muted} />
              <Seg s={s} x1={hi} y1={0} x2={hi} y2={D.cdf(hi)} dash="3 3" color={C.muted} />
              <Seg s={s} x1={D.x[0] + (D.x[1] - D.x[0]) * 0.03} y1={D.cdf(lo)} x2={D.x[0] + (D.x[1] - D.x[0]) * 0.03} y2={D.cdf(hi)} color={C.blue} width={5} />
              <Label s={s} x={D.x[0] + (D.x[1] - D.x[0]) * 0.05} y={(D.cdf(lo) + D.cdf(hi)) / 2} dy={4} color={C.blue} weight={700}>
                {`F(b) − F(a) = ${fmt(p, 3)}`}
              </Label>
              <Dot s={s} x={lo} y={D.cdf(lo)} r={4.5} color={C.violet} />
              <Dot s={s} x={hi} y={D.cdf(hi)} r={4.5} color={C.violet} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Monte Carlo integration.
// ------------------------------------------------------------------

type McKey = "square" | "sin" | "bell";
const MC: Record<McKey, { label: string; f: Fn1; a: number; b: number; top: number; exact: number }> = {
  square: { label: "x² on [0, 2]", f: (x) => x * x, a: 0, b: 2, top: 4, exact: 8 / 3 },
  sin: { label: "sin x on [0, π]", f: Math.sin, a: 0, b: Math.PI, top: 1, exact: 2 },
  bell: { label: "e^(−x²) on [−2, 2]", f: (x) => Math.exp(-x * x), a: -2, b: 2, top: 1, exact: 1.7641627815347871 },
};
const MAX_DARTS = 30000;
const SHOW_DARTS = 2500;

type McState = { hits: Pt[]; misses: Pt[]; n: number; k: number; hist: Pt[] };
const EMPTY: McState = { hits: [], misses: [], n: 0, k: 0, hist: [] };

function throwDarts(st: McState, m: number, F: (typeof MC)[McKey]): McState {
  const rng = mulberry32(newSeed());
  const hits = st.hits.slice();
  const misses = st.misses.slice();
  const hist = st.hist.slice();
  let n = st.n;
  let k = st.k;
  const box = (F.b - F.a) * F.top;
  const count = Math.min(m, MAX_DARTS - n);
  for (let i = 0; i < count; i++) {
    const x = F.a + rng() * (F.b - F.a);
    const y = rng() * F.top;
    const hit = y <= F.f(x);
    n++;
    if (hit) k++;
    if (hits.length + misses.length < SHOW_DARTS) (hit ? hits : misses).push([x, y]);
    if (n <= 100 || (n <= 1000 && n % 10 === 0) || n % 100 === 0) hist.push([Math.log10(n), (box * k) / n]);
  }
  return { hits, misses, n, k, hist };
}

export function MonteCarloIntegration() {
  const [key, setKey] = useState<McKey>("bell");
  const [st, setSt] = useState<McState>(EMPTY);
  const [auto, setAuto] = useState(false);
  const F = MC[key];
  const box = (F.b - F.a) * F.top;
  const est = st.n ? (box * st.k) / st.n : NaN;
  const pTrue = F.exact / box;
  const se = (n: number) => box * Math.sqrt((pTrue * (1 - pTrue)) / n);

  useInterval(auto, 60, () => {
    if (st.n >= MAX_DARTS) setAuto(false);
    else setSt(throwDarts(st, st.n < 200 ? 5 : st.n < 2000 ? 40 : 300, F));
  });

  const add = (m: number) => setSt(throwDarts(st, m, F));
  const yr: Pt = [F.exact - box * 0.32, F.exact + box * 0.32];

  return (
    <Figure
      title="Monte Carlo: integrate by throwing darts"
      caption={
        <>
          Throw random points into the box. The fraction that lands under the curve, times the box area, estimates the integral. The right panel
          tracks the estimate as darts accumulate (log scale): it wanders, then tightens inside the ±2 standard-error band, which narrows like 1/√n.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Integral"
              value={key}
              onChange={(k) => {
                setKey(k);
                setSt(EMPTY);
                setAuto(false);
              }}
              options={(Object.keys(MC) as McKey[]).map((k) => ({ value: k, label: MC[k].label }))}
            />
            <div className="flex flex-wrap items-end justify-end gap-2">
              <Button onClick={() => add(1)} disabled={st.n >= MAX_DARTS}>
                +1
              </Button>
              <Button onClick={() => add(100)} disabled={st.n >= MAX_DARTS}>
                +100
              </Button>
              <Button onClick={() => add(1000)} disabled={st.n >= MAX_DARTS}>
                +1,000
              </Button>
              <Button variant="primary" onClick={() => setAuto(!auto)} disabled={st.n >= MAX_DARTS}>
                {auto ? "Pause" : "Auto"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setSt(EMPTY);
                  setAuto(false);
                }}
              >
                Reset
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Darts n" value={st.n.toLocaleString("en-US")} />
            <Readout label="Under the curve" value={st.n ? `${st.k.toLocaleString("en-US")} (${fmt((100 * st.k) / st.n, 1)}%)` : "—"} color={C.blue} />
            <Readout label="Estimate" value={st.n ? fmt(est, 4) : "—"} sub={st.n ? `± ${fmt(2 * se(st.n), 3)} (2 SE)` : "box area × hit rate"} />
            <Readout label="Exact" value={fmt(F.exact, 4)} sub={st.n ? `error ${fmt(est - F.exact, 4)}` : undefined} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {st.n === 0
          ? `The box has area ${fmt(box, 3)}. Throw darts uniformly into it; the hit rate estimates what fraction of the box lies under the curve.`
          : st.n < 50
            ? `Only ${st.n} darts: the estimate ${fmt(est, 3)} is still very noisy. Keep throwing.`
            : `After ${st.n.toLocaleString("en-US")} darts, ${fmt((100 * st.k) / st.n, 1)}% landed under the curve, giving ${fmt(est, 4)}. To halve the error you need 4× as many darts.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[F.a, F.b]} y={[0, F.top]} width={420} height={320} xLabel="x" ariaLabel="Random darts in a box under a curve">
          {(s) => (
            <>
              <Area s={s} f={F.f} from={F.a} to={F.b} color={C.blue} opacity={0.08} />
              <path d={dotsPath(s, st.misses, 1.7)} fill={C.faint} fillOpacity={0.7} />
              <path d={dotsPath(s, st.hits, 1.7)} fill={C.blue} fillOpacity={0.85} />
              <FnPath s={s} f={F.f} color={C.ink} width={2.25} />
            </>
          )}
        </Plot>
        <Plot
          x={[0, Math.log10(MAX_DARTS)]}
          y={yr}
          width={420}
          height={320}
          xLabel="darts n (log scale)"
          yLabel="estimate"
          xTicks={[0, 1, 2, 3, 4]}
          formatX={(v) => (v === 0 ? "1" : v === 1 ? "10" : v === 2 ? "100" : v === 3 ? "1k" : "10k")}
          ariaLabel="Running Monte Carlo estimate with standard error band"
        >
          {(s) => (
            <>
              <Area
                s={s}
                f={(lx) => F.exact + 2 * se(10 ** lx)}
                base={(lx) => F.exact - 2 * se(10 ** lx)}
                from={0}
                to={Math.log10(MAX_DARTS)}
                color={C.aqua}
                opacity={0.16}
              />
              <HLine s={s} y={F.exact} color={C.ink} dash="5 4" />
              {st.hist.length > 1 && <Polyline s={s} points={st.hist} color={C.blue} width={1.75} />}
              {st.n > 0 && <Dot s={s} x={Math.log10(st.n)} y={clamp(est, yr[0], yr[1])} r={5} color={C.blue} />}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Dart under the curve", color: C.blue, shape: "dot" },
          { label: "Dart above", color: C.faint, shape: "dot" },
          { label: "Running estimate", color: C.blue },
          { label: "Exact value", color: C.ink, dash: true },
          { label: "±2 standard errors", color: C.aqua, shape: "box" },
        ]}
      />
    </Figure>
  );
}
