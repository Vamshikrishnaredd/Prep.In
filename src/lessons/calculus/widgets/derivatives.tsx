"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { clamp, sigmoid } from "@/lib/stats";
import { fmt } from "@/lib/format";
import { d1, dotsPath, type Fn1, type Pt } from "./_shared";

/** Shows `v` with the leading characters that agree with `target` highlighted. */
function Agree({ v, target, digits = 5 }: { v: number; target: number; digits?: number }) {
  const a = fmt(v, digits);
  const b = fmt(target, digits);
  let k = 0;
  while (k < a.length && a[k] === b[k]) k++;
  return (
    <span className="font-mono tabular-nums">
      <span className="font-semibold text-emerald-700">{a.slice(0, k)}</span>
      <span className="text-zinc-400">{a.slice(k)}</span>
    </span>
  );
}

// ------------------------------------------------------------------
// 1. Secant -> tangent.
// ------------------------------------------------------------------

type SecKey = "square" | "cubic" | "sin" | "exp";
const SEC: Record<SecKey, { label: string; f: Fn1; df: Fn1; x: Pt; y: Pt; x0: number }> = {
  square: { label: "x²", f: (x) => x * x, df: (x) => 2 * x, x: [-2.5, 2.5], y: [-1, 6.25], x0: 1 },
  cubic: { label: "x³ − 3x", f: (x) => x ** 3 - 3 * x, df: (x) => 3 * x * x - 3, x: [-2.6, 2.6], y: [-4.5, 4.5], x0: -1.6 },
  sin: { label: "sin x", f: Math.sin, df: Math.cos, x: [-4, 4], y: [-1.9, 1.9], x0: 0.6 },
  exp: { label: "eˣ", f: Math.exp, df: Math.exp, x: [-3, 2], y: [-0.6, 6.5], x0: 0.5 },
};
const H_TABLE = [1, 0.1, 0.01, 0.001, 0.0001];

export function SecantToTangent() {
  const [key, setKey] = useState<SecKey>("square");
  const [x0, setX0] = useState(SEC.square.x0);
  const [h, setH] = useState(1.5);
  const [animating, setAnimating] = useState(false);
  const [showTangent, setShowTangent] = useState(true);
  const F = SEC[key];
  const y0 = F.f(x0);
  const x1 = x0 + h;
  const y1 = F.f(x1);
  const m = (y1 - y0) / h;
  const exact = F.df(x0);

  useAnimationFrame(animating, (dt) => {
    const nh = h * Math.exp(-dt * 1.7);
    if (Math.abs(nh) <= 0.001) {
      setH(Math.sign(h) * 0.001);
      setAnimating(false);
    } else setH(nh);
  });

  function setSafeH(v: number) {
    setAnimating(false);
    setH(Math.abs(v) < 0.001 ? 0.001 * (Math.sign(v) || 1) : v);
  }

  const small = Math.abs(h) < 0.02;
  const msg = small
    ? `h = ${fmt(h, 3)}: Q is almost on P, so the secant is almost the tangent. Its slope ${fmt(m, 3)} is very close to the derivative f′(${fmt(x0, 2)}) = ${fmt(exact, 3)}.`
    : `The line through P and Q rises Δy = ${fmt(y1 - y0, 2)} over a run of h = ${fmt(h, 2)}. So its slope is ${fmt(m, 3)}. The tangent at P has slope ${fmt(exact, 3)}. Shrink h and watch the gap close.`;

  return (
    <Figure
      title="From secant to tangent"
      caption={
        <>
          Drag <strong>P</strong> along the curve and <strong>Q</strong> towards it, or press <em>Animate h → 0</em>. The secant slope is the average
          rate between P and Q. As h shrinks it heads for one number, the rate at P. In the table, green digits already match the true slope.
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
                setX0(SEC[k].x0);
                setH(1.5);
                setAnimating(false);
              }}
              options={(Object.keys(SEC) as SecKey[]).map((k) => ({ value: k, label: SEC[k].label }))}
            />
            <Slider label="Step h" value={h} min={-2} max={2} step={0.01} onChange={setSafeH} format={(v) => fmt(v, 3)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Secant slope Δy/h" value={fmt(m, 4)} color={C.orange} />
            <Readout label="Tangent slope f′(x)" value={fmt(exact, 4)} color={C.aqua} />
            <Readout label="Gap" value={fmt(m - exact, 4)} sub={key === "square" ? "exactly h for x²" : "shrinks like h"} />
            <Readout label="Point P" value={`x = ${fmt(x0, 2)}`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Show tangent" checked={showTangent} onChange={setShowTangent} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setAnimating(false);
                setH(1.5);
              }}
            >
              Reset h
            </Button>
            <Button variant="primary" onClick={() => setAnimating(true)} disabled={animating || Math.abs(h) <= 0.0011}>
              Animate h → 0
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <Plot x={F.x} y={F.y} height={380} axes="origin" xLabel="x" yLabel="y" ariaLabel="Curve with a secant line through P and Q and the tangent at P">
          {(s) => (
            <>
              <FnPath s={s} f={F.f} color={C.blue} width={2.75} />
              {showTangent && <FnPath s={s} f={(x) => y0 + exact * (x - x0)} color={C.aqua} width={2} dash="7 5" />}
              <FnPath s={s} f={(x) => y0 + m * (x - x0)} color={C.orange} width={2.25} />
              {!small && (
                <>
                  <Seg s={s} x1={x0} y1={y0} x2={x1} y2={y0} color={C.muted} dash="3 3" />
                  <Seg s={s} x1={x1} y1={y0} x2={x1} y2={y1} color={C.muted} dash="3 3" />
                  <Label s={s} x={(x0 + x1) / 2} y={y0} dy={y1 >= y0 ? 16 : -8} anchor="middle" color={C.muted} size={12}>
                    h
                  </Label>
                  <Label s={s} x={x1} y={(y0 + y1) / 2} dx={h > 0 ? 6 : -6} anchor={h > 0 ? "start" : "end"} color={C.muted} size={12}>
                    Δy
                  </Label>
                </>
              )}
              <Label s={s} x={x0} y={y0} dx={-10} dy={-12} anchor="end" color={C.blue} weight={700}>
                P
              </Label>
              {!small && (
                <Label s={s} x={x1} y={y1} dx={10} dy={-12} color={C.orange} weight={700}>
                  Q
                </Label>
              )}
              <DragPoint
                s={s}
                x={x1}
                y={y1}
                r={6}
                color={C.orange}
                label="Point Q at x + h"
                onChange={(nx) => setSafeH(clamp(nx, F.x[0], F.x[1]) - x0)}
              />
              <DragPoint
                s={s}
                x={x0}
                y={y0}
                color={C.blue}
                label="Point P on the curve"
                onChange={(nx) => {
                  setAnimating(false);
                  setX0(clamp(nx, F.x[0] + 0.05, F.x[1] - 0.05));
                }}
              />
            </>
          )}
        </Plot>
        <div className="self-start overflow-hidden rounded-xl border border-zinc-200 text-[13px]">
          <div className="border-b border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            Slopes for smaller h (x = {fmt(x0, 2)})
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-[11px] text-zinc-500">
                <th className="px-3 py-1.5 text-left font-medium">h</th>
                <th className="px-2 py-1.5 text-right font-medium">from right</th>
                <th className="px-3 py-1.5 text-right font-medium">from left</th>
              </tr>
            </thead>
            <tbody>
              {H_TABLE.map((hh) => (
                <tr key={hh} className="border-t border-zinc-100">
                  <td className="px-3 py-1.5 font-mono text-zinc-600">{hh}</td>
                  <td className="px-2 py-1.5 text-right">
                    <Agree v={(F.f(x0 + hh) - y0) / hh} target={exact} />
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    <Agree v={(y0 - F.f(x0 - hh)) / hh} target={exact} />
                  </td>
                </tr>
              ))}
              <tr className="border-t border-zinc-200 bg-emerald-50/60">
                <td className="px-3 py-1.5 font-mono text-emerald-800">→ 0</td>
                <td colSpan={2} className="px-3 py-1.5 text-right font-mono font-semibold text-emerald-800">
                  f′ = {fmt(exact, 5)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: `f(x) = ${F.label}`, color: C.blue },
          { label: "Secant through P and Q", color: C.orange },
          { label: "Tangent at P", color: C.aqua, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The derivative is a function: drag along f, trace f'.
// ------------------------------------------------------------------

type TrKey = "cubic" | "sin" | "bump" | "softplus";
const TR: Record<TrKey, { label: string; dlabel: string; f: Fn1; df: Fn1; x: Pt; y: Pt; dy: Pt; x0: number }> = {
  cubic: { label: "x³/3 − x", dlabel: "x² − 1", f: (x) => x ** 3 / 3 - x, df: (x) => x * x - 1, x: [-2.6, 2.6], y: [-2.4, 2.4], dy: [-1.6, 5.9], x0: -2.2 },
  sin: { label: "sin x", dlabel: "cos x", f: Math.sin, df: Math.cos, x: [-6.3, 6.3], y: [-1.5, 1.5], dy: [-1.5, 1.5], x0: -5.5 },
  bump: { label: "e^(−x²)", dlabel: "−2x·e^(−x²)", f: (x) => Math.exp(-x * x), df: (x) => -2 * x * Math.exp(-x * x), x: [-3, 3], y: [-0.25, 1.25], dy: [-1, 1], x0: -2.4 },
  softplus: { label: "softplus ln(1 + eˣ)", dlabel: "σ(x), the sigmoid", f: (x) => Math.log1p(Math.exp(x)), df: sigmoid, x: [-5, 5], y: [-0.5, 5.5], dy: [-0.25, 1.25], x0: -4.5 },
};
const TRACE_STEP = 0.03;

export function DerivativeTracer() {
  const [key, setKey] = useState<TrKey>("cubic");
  const [x, setX] = useState(TR.cubic.x0);
  const [trace, setTrace] = useState<number[]>([Math.round(TR.cubic.x0 / TRACE_STEP)]);
  const [reveal, setReveal] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const F = TR[key];
  const fx = F.f(x);
  const slope = F.df(x);
  const numeric = d1(F.f, x);

  function move(nx: number) {
    const cx = clamp(nx, F.x[0], F.x[1]);
    setX(cx);
    const q = Math.round(cx / TRACE_STEP);
    setTrace((t) => (t.includes(q) ? t : [...t, q]));
  }

  useAnimationFrame(sweeping, (dt) => {
    const span = F.x[1] - F.x[0];
    const nx = x + dt * span * 0.16;
    if (nx >= F.x[1]) {
      move(F.x[1]);
      setSweeping(false);
    } else {
      // Fill every trace slot we skipped over this frame.
      const from = Math.round(x / TRACE_STEP);
      const to = Math.round(nx / TRACE_STEP);
      setX(nx);
      setTrace((t) => {
        const add: number[] = [];
        for (let q = from; q <= to; q++) if (!t.includes(q)) add.push(q);
        return add.length ? [...t, ...add] : t;
      });
    }
  });

  const tracePts = useMemo(() => trace.map((q) => [q * TRACE_STEP, F.df(q * TRACE_STEP)] as Pt), [trace, F]);
  const flat = Math.abs(slope) < 0.06;
  const msg = flat
    ? `Slope ≈ 0 at x = ${fmt(x, 2)}: the tangent is flat. Look for peaks, valleys and flat stretches of f where f′ is 0.`
    : slope > 0
      ? `Slope ${fmt(slope, 2)}: f is rising here, so the derivative plot sits above zero${Math.abs(slope) > 1.5 ? ", far above, because f is steep" : ""}.`
      : `Slope ${fmt(slope, 2)}: f is falling here, so the derivative plot sits below zero.`;

  return (
    <Figure
      title="Trace the derivative"
      caption={
        <>
          Drag the point along f (top). Each spot drops a dot below, at the height of the slope f′(x). Guess the shape of f′ before you press{" "}
          <em>Reveal</em>. For softplus, the dots draw the sigmoid.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Function"
            value={key}
            onChange={(k) => {
              setKey(k);
              setX(TR[k].x0);
              setTrace([Math.round(TR[k].x0 / TRACE_STEP)]);
              setReveal(false);
              setSweeping(false);
            }}
            options={(Object.keys(TR) as TrKey[]).map((k) => ({ value: k, label: TR[k].label }))}
          />
          <Readouts cols={4}>
            <Readout label="x" value={fmt(x, 2)} />
            <Readout label="f(x)" value={fmt(fx, 3)} color={C.blue} />
            <Readout label="f′(x) by the rules" value={fmt(slope, 4)} color={C.orange} />
            <Readout label="f′(x) numerically" value={fmt(numeric, 4)} sub="central difference" />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <Toggle label="Reveal f′" checked={reveal} onChange={setReveal} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setSweeping(false);
                setTrace([Math.round(x / TRACE_STEP)]);
              }}
            >
              Clear trace
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setX(F.x[0]);
                setTrace([Math.round(F.x[0] / TRACE_STEP)]);
                setSweeping(true);
              }}
              disabled={sweeping}
            >
              Auto-sweep
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 space-y-1">
        <Plot x={F.x} y={F.y} height={250} axes="origin" yLabel="f(x)" ariaLabel="The function with a draggable point and its tangent line">
          {(s) => {
            const t = 58 / Math.hypot(s.kx, slope * s.ky);
            return (
              <>
                <VLine s={s} x={x} color={C.faint} />
                <FnPath s={s} f={F.f} color={C.blue} width={2.75} />
                <Seg s={s} x1={x - t} y1={fx - slope * t} x2={x + t} y2={fx + slope * t} color={C.orange} width={3} />
                {flat && (
                  <Label s={s} x={x} y={fx} dy={fx > (F.y[0] + F.y[1]) / 2 ? 24 : -16} anchor="middle" color={C.orange} weight={700}>
                    flat: f′ = 0
                  </Label>
                )}
                <DragPoint s={s} x={x} y={fx} color={C.blue} label="Point on f" step={0.05} onChange={(nx) => move(nx)} />
              </>
            );
          }}
        </Plot>
        <Plot x={F.x} y={F.dy} height={210} axes="origin" xLabel="x" yLabel="f′(x)" ariaLabel="The derivative traced as dots">
          {(s) => (
            <>
              <VLine s={s} x={x} color={C.faint} />
              {reveal && <FnPath s={s} f={F.df} color={C.orange} width={2} dash="6 4" opacity={0.85} />}
              <path d={dotsPath(s, tracePts, 2.2)} fill={C.orange} fillOpacity={0.55} />
              <Seg s={s} x1={x} y1={0} x2={x} y2={slope} color={C.orange} width={2} />
              <Dot s={s} x={x} y={slope} r={6} color={C.orange} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: `f(x) = ${F.label}`, color: C.blue },
          { label: "Tangent and its slope", color: C.orange },
          { label: `f′(x) = ${F.dlabel}`, color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Where derivatives fail: left and right slopes at 0.
// ------------------------------------------------------------------

type FailKey = "smooth" | "abs" | "relu" | "jump" | "cbrt";
const FAIL: Record<
  FailKey,
  { label: string; f: Fn1; pieces: Pt[]; L: number | null; R: number | null; verdict: string; detail: string }
> = {
  smooth: {
    label: "x²",
    f: (x) => x * x,
    pieces: [[-2.2, 2.2]],
    L: 0,
    R: 0,
    verdict: "Differentiable: f′(0) = 0",
    detail: "The slopes from both sides head for the same number, 0. There is one tangent line.",
  },
  abs: {
    label: "|x|",
    f: Math.abs,
    pieces: [[-2.2, 2.2]],
    L: -1,
    R: 1,
    verdict: "Not differentiable: corner",
    detail: "Left slope −1, right slope +1, for every h. The two sides disagree, so there is no single tangent.",
  },
  relu: {
    label: "ReLU max(0, x)",
    f: (x) => Math.max(0, x),
    pieces: [[-2.2, 2.2]],
    L: 0,
    R: 1,
    verdict: "Not differentiable: corner",
    detail: "Left slope 0, right slope 1. ML libraries usually choose ReLU′(0) = 0. Any value from 0 to 1 is a valid subgradient (stand-in slope).",
  },
  jump: {
    label: "step + 0.3x",
    f: (x) => (x >= 0 ? 1 : 0) + 0.3 * x,
    pieces: [
      [-2.2, -1e-9],
      [0, 2.2],
    ],
    L: null,
    R: 0.3,
    verdict: "Not differentiable: jump",
    detail: "From the left the line has to climb the jump, so its slope ≈ 1/h grows without limit. A function with a jump has no derivative there.",
  },
  cbrt: {
    label: "∛x",
    f: Math.cbrt,
    pieces: [[-2.2, 2.2]],
    L: null,
    R: null,
    verdict: "Not differentiable: vertical tangent",
    detail: "Both slopes equal h^(−2/3) and grow without limit. The tangent stands straight up, so the slope is not an ordinary number.",
  },
};

export function WhereDerivativesFail() {
  const [key, setKey] = useState<FailKey>("abs");
  const [lh, setLh] = useState(-0.1); // log10 h
  const [animating, setAnimating] = useState(false);
  const F = FAIL[key];
  const h = 10 ** lh;
  const f0 = F.f(0);
  const left = (f0 - F.f(-h)) / h;
  const right = (F.f(h) - f0) / h;

  useAnimationFrame(animating, (dt) => {
    const n = lh - dt * 0.9;
    if (n <= -3) {
      setLh(-3);
      setAnimating(false);
    } else setLh(n);
  });

  const yCap = 4.6;
  return (
    <Figure
      title="Where the derivative does not exist"
      caption={
        <>
          At 0, a derivative exists only if the left slope and the right slope head for the <em>same finite</em> number. Shrink h. Compare the two
          lines (left chart) and their slopes (right chart). On the right, each step on the h axis is 10 times smaller.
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
                setAnimating(false);
              }}
              options={(Object.keys(FAIL) as FailKey[]).map((k) => ({ value: k, label: FAIL[k].label }))}
            />
            <Slider label="Step h" value={lh} min={-3} max={0.2} step={0.01} onChange={(v) => {
                setAnimating(false);
                setLh(v);
              }} format={(v) => fmt(10 ** v, v < -2 ? 4 : 3)} hint="log scale" />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Slope from left" value={fmt(left, 3)} color={C.orange} />
            <Readout label="Slope from right" value={fmt(right, 3)} color={C.aqua} />
            <Readout label="Verdict" value={<span className="text-[13px]">{F.verdict}</span>} />
          </Readouts>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setAnimating(false);
                setLh(-0.1);
              }}
            >
              Reset
            </Button>
            <Button variant="primary" onClick={() => setAnimating(true)} disabled={animating || lh <= -2.99}>
              Animate h → 0
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{F.detail}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[-2.2, 2.2]} y={[-1.6, 2.6]} width={420} height={330} axes="origin" xLabel="x" ariaLabel="Function near zero with left and right secant lines">
          {(s) => (
            <>
              {F.pieces.map(([a, b], i) => (
                <FnPath key={i} s={s} f={F.f} from={a} to={b} color={C.blue} width={2.75} />
              ))}
              <FnPath s={s} f={(x) => f0 + left * x} from={-2.2} to={0} color={C.orange} width={2} />
              <FnPath s={s} f={(x) => f0 + right * x} from={0} to={2.2} color={C.aqua} width={2} />
              {key === "jump" && <circle cx={s.x(0)} cy={s.y(0)} r={5} fill="#fff" stroke={C.blue} strokeWidth={2} />}
              <Dot s={s} x={-h} y={F.f(-h)} r={5} color={C.orange} />
              <Dot s={s} x={h} y={F.f(h)} r={5} color={C.aqua} />
              <Dot s={s} x={0} y={f0} r={6} color={C.ink} />
            </>
          )}
        </Plot>
        <Plot
          x={[-3, 0.2]}
          y={[-1.6, yCap]}
          width={420}
          height={330}
          xLabel="step h (log scale)"
          yLabel="secant slope"
          formatX={(v) => (Number.isInteger(v) ? `10${v < 0 ? "⁻" : ""}${"⁰¹²³"[Math.abs(v)]}` : "")}
          xTicks={[-3, -2, -1, 0]}
          ariaLabel="Left and right secant slopes as h shrinks"
        >
          {(s) => (
            <>
              {F.L !== null && <HLine s={s} y={F.L} color={C.orange} opacity={0.5} />}
              {F.R !== null && <HLine s={s} y={F.R} color={C.aqua} opacity={0.5} />}
              <FnPath s={s} f={(k) => (f0 - F.f(-(10 ** k))) / 10 ** k} color={C.orange} width={2.25} />
              <FnPath s={s} f={(k) => (F.f(10 ** k) - f0) / 10 ** k} color={C.aqua} width={2.25} dash={key === "smooth" || key === "cbrt" ? "6 4" : undefined} />
              <VLine s={s} x={lh} color={C.muted} />
              {left < yCap && <Dot s={s} x={lh} y={left} r={5} color={C.orange} />}
              {right < yCap && <Dot s={s} x={lh} y={right} r={5} color={C.aqua} />}
              {(left > yCap || right > yCap) && (
                <Label s={s} x={lh} y={yCap} dy={16} dx={6} color={C.red} weight={700}>
                  ↑ off the chart
                </Label>
              )}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: `f(x) = ${F.label}`, color: C.blue },
          { label: "Secant from the left", color: C.orange },
          { label: "Secant from the right", color: C.aqua, dash: key === "smooth" || key === "cbrt" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Finite differences in floating point: the h trade-off.
// ------------------------------------------------------------------

type FdKey = "sin" | "exp" | "cube";
const FD: Record<FdKey, { label: string; f: Fn1; df: number; f0: number; f2: number; f3: number; at: number }> = {
  sin: { label: "sin x at x = 1", f: Math.sin, df: Math.cos(1), f0: Math.sin(1), f2: -Math.sin(1), f3: -Math.cos(1), at: 1 },
  exp: { label: "eˣ at x = 1", f: Math.exp, df: Math.E, f0: Math.E, f2: Math.E, f3: Math.E, at: 1 },
  cube: { label: "x³ at x = 2", f: (x) => x * x * x, df: 12, f0: 8, f2: 12, f3: 6, at: 2 },
};
const EPS = 2.220446049250313e-16;
const LOG_FLOOR = -17;

// The rounding errors themselves differ in the last digit between server and browser, so those two lines are drawn in the browser only.
const noChange = () => () => {};

function logErr(e: number) {
  return e > 0 ? Math.max(LOG_FLOOR, Math.log10(e)) : LOG_FLOOR;
}

export function FiniteDifferenceError() {
  const [key, setKey] = useState<FdKey>("sin");
  const [k, setK] = useState(-3);
  const inBrowser = useSyncExternalStore(noChange, () => true, () => false);
  const F = FD[key];

  const curves = useMemo(() => {
    const fwd: Pt[] = [];
    const cen: Pt[] = [];
    for (let i = 0; i <= 320; i++) {
      const kk = -16 + i * 0.05;
      const hh = 10 ** kk;
      const a = F.at;
      fwd.push([kk, logErr(Math.abs((F.f(a + hh) - F.f(a)) / hh - F.df))]);
      cen.push([kk, logErr(Math.abs((F.f(a + hh) - F.f(a - hh)) / (2 * hh) - F.df))]);
    }
    return { fwd, cen };
  }, [F]);

  const h = 10 ** k;
  const fwd = (F.f(F.at + h) - F.f(F.at)) / h;
  const cen = (F.f(F.at + h) - F.f(F.at - h)) / (2 * h);
  const ef = Math.abs(fwd - F.df);
  const ec = Math.abs(cen - F.df);
  const sci = (v: number) => (v === 0 ? "0 (exact)" : v.toExponential(1).replace("-", "−"));

  const msg =
    k > -4.5
      ? "h is still large, so the error comes from h itself (truncation). Each 10× smaller h usually cuts the forward error 10× and the central error 100×."
      : k < -10
        ? "h is too small. f(x + h) and f(x) agree in almost every digit, so their difference keeps few correct ones (round-off). Dividing by a tiny h blows that up."
        : "Near the best range. Forward differences do best around h ≈ 1e−8. Central differences do best around h ≈ 1e−5, with a far smaller error.";

  return (
    <Figure
      title="How small should h be? Not too small"
      caption={
        <>
          Your browser works these out now. The chart shows the error of the forward difference (f(x+h) − f(x))/h and the central difference
          (f(x+h) − f(x−h))/(2h), for h from 10⁻¹⁶ to 1. The dotted lines are what theory predicts.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented label="Function" value={key} onChange={setKey} options={(Object.keys(FD) as FdKey[]).map((q) => ({ value: q, label: FD[q].label }))} />
            <Slider label="Step h" value={k} min={-16} max={0} step={0.1} onChange={setK} format={(v) => `1e${v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="True f′" value={fmt(F.df, 10)} />
            <Readout label="Forward estimate" value={fmt(fwd, 10)} color={C.orange} />
            <Readout label="Central estimate" value={fmt(cen, 10)} color={C.aqua} />
            <Readout label="Errors (fwd / cen)" value={<span className="text-[13px]">{`${sci(ef)} / ${sci(ec)}`}</span>} />
          </Readouts>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3">
        <Plot
          x={[-16, 0]}
          y={[LOG_FLOOR, 1]}
          height={360}
          xLabel="step h"
          yLabel="absolute error"
          xTicks={[-16, -14, -12, -10, -8, -6, -4, -2, 0]}
          yTicks={[-16, -12, -8, -4, 0]}
          formatX={(v) => `1e${v}`.replace("-", "−")}
          formatY={(v) => `1e${v}`.replace("-", "−")}
          ariaLabel="Log-log plot of finite difference error versus step size"
        >
          {(s) => (
            <>
              <FnPath s={s} f={(kk) => Math.log10((Math.abs(F.f2) * 10 ** kk) / 2)} color={C.orange} dash="3 5" width={1.25} opacity={0.6} />
              <FnPath s={s} f={(kk) => Math.log10((Math.abs(F.f3) * 10 ** (2 * kk)) / 6)} color={C.aqua} dash="3 5" width={1.25} opacity={0.6} />
              <FnPath s={s} f={(kk) => Math.log10((EPS * Math.abs(F.f0)) / 10 ** kk)} color={C.muted} dash="3 5" width={1.25} opacity={0.7} />
              {inBrowser && <Polyline s={s} points={curves.fwd} color={C.orange} width={1.75} />}
              {inBrowser && <Polyline s={s} points={curves.cen} color={C.aqua} width={1.75} />}
              <VLine s={s} x={k} color={C.ink} dash="2 3" />
              <Dot s={s} x={k} y={logErr(ef)} r={5.5} color={C.orange} />
              <Dot s={s} x={k} y={logErr(ec)} r={5.5} color={C.aqua} />
              <Label s={s} x={-15.7} y={Math.log10(EPS * Math.abs(F.f0)) + 14 - 2.5} color={C.muted} size={11}>
                round-off ∝ ε/h
              </Label>
              <Label s={s} x={-6} y={Math.log10(Math.abs(F.f2) / 2) - 6 + 0.9} color={C.orange} size={11} anchor="middle">
                truncation ∝ h
              </Label>
              <Label s={s} x={-2.5} y={Math.log10(Math.abs(F.f3) / 6) - 5 - 1} color={C.aqua} size={11}>
                ∝ h²
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Forward difference error", color: C.orange },
          { label: "Central difference error", color: C.aqua },
          { label: "What theory predicts", color: C.muted, dash: true },
        ]}
      />
    </Figure>
  );
}
