"use client";

import { useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { DragPoint } from "@/components/viz/drag";
import { Bars, HLine, Label, Legend, Plot, Polyline, Rect, Seg, VLine } from "@/components/viz/plot";
import { C, SERIES } from "@/components/viz/colors";
import { mulberry32, newSeed, randInt, shuffle } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { DieFace, comb, factorial, fmtInt, sub } from "./_shared-a";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ------------------------------------------------------------------
// 1. The mean is the balance point: drag bars, drag the fulcrum.
// ------------------------------------------------------------------

const XS = [0, 1, 2, 3, 4, 5, 6];
const BB_PRESETS = {
  skew: [0.3, 0.25, 0.18, 0.12, 0.08, 0.05, 0.02],
  uniform: XS.map(() => 1 / 7),
  bimodal: [0.3, 0.12, 0.04, 0.02, 0.04, 0.12, 0.36],
  binom: [1, 6, 15, 20, 15, 6, 1].map((c) => c / 64),
};
type BBKey = keyof typeof BB_PRESETS;
const PMAX = 0.7;
const BEAM_MARGIN = { left: 50, right: 16 };

function renorm(p: readonly number[], i: number, v: number): number[] {
  const nv = Math.max(0, Math.min(PMAX, v));
  const rest = 1 - p[i];
  return p.map((pj, j) => (j === i ? nv : rest > 1e-9 ? (pj * (1 - nv)) / rest : (1 - nv) / (p.length - 1)));
}

function moments(xs: readonly number[], ps: readonly number[]) {
  const mu = xs.reduce((a, x, i) => a + x * ps[i], 0);
  const v = xs.reduce((a, x, i) => a + (x - mu) ** 2 * ps[i], 0);
  return { mu, v, sd: Math.sqrt(v) };
}

export function BalanceBeam() {
  const [preset, setPreset] = useState<BBKey>("skew");
  const [p, setP] = useState<number[]>(BB_PRESETS.skew);
  const [f, setF] = useState(4.5);
  const [showMean, setShowMean] = useState(false);
  const [snapping, setSnapping] = useState(false);
  const { mu, sd } = moments(XS, p);
  const torque = mu - f;
  const balanced = Math.abs(torque) < 0.03;
  const angle = 15 * Math.tanh(torque / 0.9);
  let cum = 0;
  let median = XS[XS.length - 1];
  for (const x of XS) {
    cum += p[x];
    if (cum >= 0.5 - 1e-9) {
      median = x;
      break;
    }
  }

  useAnimationFrame(snapping, (dt) => {
    const nf = f + (mu - f) * (1 - Math.exp(-dt * 5));
    if (Math.abs(nf - mu) < 0.003) {
      setF(mu);
      setSnapping(false);
    } else setF(nf);
  });

  const reveal = showMean || balanced;
  const narration = balanced
    ? `Level! The fulcrum sits at ${fmt(f, 2)}, which is E[X] = Σ x·p(x) = ${fmt(mu, 3)}. ${
        Math.abs(median - mu) > 0.3 ? `Note the median is ${median}: the mean balances the weights, the median splits them in half.` : ""
      }`
    : `The ${torque > 0 ? "right" : "left"} side is heavier. Net torque Σ p(x)·(x − f) = E[X] − f = ${fmt(torque, 2)}, which is zero only when the fulcrum is at the mean. Drag the triangle ${
        torque > 0 ? "right" : "left"
      }.`;

  return (
    <Figure
      title="Game: balance the distribution"
      caption={
        <>
          Top: a PMF. <strong>Drag any bar</strong> and the others rescale so the total stays 1. Bottom: the same probabilities as weights on a
          beam. <strong>Drag the fulcrum</strong> until the beam is level. The balance point is exactly E[X]: far-out values have more leverage,
          which is why a long right tail drags the mean past the median.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Start from"
              value={preset}
              onChange={(k) => {
                setPreset(k);
                setP(BB_PRESETS[k]);
              }}
              options={[
                { value: "skew", label: "Skewed" },
                { value: "uniform", label: "Uniform" },
                { value: "bimodal", label: "Bimodal" },
                { value: "binom", label: "Binomial" },
              ]}
            />
            <div className="flex flex-wrap items-end gap-3">
              <Toggle label="Show E[X] and ±σ" checked={showMean} onChange={setShowMean} />
              <Button onClick={() => setSnapping(true)} variant="primary">
                Find the balance point
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Fulcrum f" value={fmt(f, 2)} />
            <Readout label="Net torque" value={fmt(torque, 3)} color={balanced ? C.green : C.red} sub="= E[X] − f" />
            <Readout label="E[X]" value={reveal ? fmt(mu, 3) : "?"} color={C.orange} />
            <Readout label="Median · SD" value={`${median} · ${fmt(sd, 2)}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-3">
        <Plot
          x={[-0.6, 6.6]}
          y={[0, 0.75]}
          height={250}
          xTicks={XS}
          yTicks={[0, 0.2, 0.4, 0.6]}
          yLabel="P(X = x)"
          margin={BEAM_MARGIN}
          ariaLabel="Probability mass function with draggable bars"
        >
          {(s) => (
            <>
              {reveal && <Rect s={s} x0={mu - sd} x1={mu + sd} y0={0} y1={0.75} fill={C.orange} opacity={0.07} />}
              <Bars s={s} data={XS.map((x) => ({ x0: x - 0.36, x1: x + 0.36, y: p[x], color: C.blue }))} opacity={0.85} />
              {XS.map((x) => (
                <Label key={`v${x}`} s={s} x={x} y={p[x]} dy={-12} anchor="middle" size={11} color={C.text}>
                  {pct(p[x], 0)}
                </Label>
              ))}
              <VLine s={s} x={f} color={C.ink} dash="3 4" width={1.25} />
              {reveal && <VLine s={s} x={mu} color={C.orange} dash="" width={2.5} />}
              {XS.map((x) => (
                <DragPoint
                  key={x}
                  s={s}
                  x={x}
                  y={p[x]}
                  r={6}
                  lock="x"
                  yRange={[0, PMAX]}
                  step={0.02}
                  label={`Probability of ${x}`}
                  color={C.blue}
                  onChange={(_, v) => setP(renorm(p, x, v))}
                />
              ))}
            </>
          )}
        </Plot>
        <Plot x={[-0.6, 6.6]} y={[-1.1, 1.25]} height={190} axes="none" grid={false} margin={{ ...BEAM_MARGIN, top: 6, bottom: 6 }} ariaLabel="Seesaw with weights" clip={false}>
          {(s) => {
            const by = s.y(0);
            return (
              <>
                <line x1={s.x(-0.6)} x2={s.x(6.6)} y1={s.y(-0.95)} y2={s.y(-0.95)} stroke={C.axis} strokeWidth={2} />
                <g
                  style={{
                    transform: `rotate(${angle}deg)`,
                    transformOrigin: `${s.x(f)}px ${by}px`,
                    transition: "transform 650ms cubic-bezier(.34,1.56,.64,1)",
                  }}
                >
                  <rect x={s.x(-0.5)} y={by - 4} width={s.x(6.5) - s.x(-0.5)} height={8} rx={4} fill={balanced ? C.green : C.ink} style={{ transition: "fill 300ms" }} />
                  {XS.map((x) => {
                    const r = 3 + 25 * Math.sqrt(p[x]);
                    return p[x] > 0.002 ? (
                      <g key={x}>
                        <circle cx={s.x(x)} cy={by - 4 - r} r={r} fill={C.blue} fillOpacity={0.85} stroke="#fff" strokeWidth={1.5} />
                        <text x={s.x(x)} y={by + 18} textAnchor="middle" fontSize={11} fill={C.muted}>
                          {x}
                        </text>
                      </g>
                    ) : null;
                  })}
                </g>
                <path d={`M${s.x(f)},${by + 4} L${s.x(f) - 17},${s.y(-0.95)} L${s.x(f) + 17},${s.y(-0.95)} Z`} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
                <DragPoint
                  s={s}
                  x={f}
                  y={-0.95}
                  r={8}
                  lock="y"
                  xRange={[0, 6]}
                  step={0.05}
                  label="Fulcrum position"
                  color={C.orange}
                  onChange={(x) => {
                    setSnapping(false);
                    setF(x);
                  }}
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
// 2. Variance as the average squared distance, and Var(aX + b).
// ------------------------------------------------------------------

const VS_BASE = {
  die: { label: "Fair die", xs: [1, 2, 3, 4, 5, 6], ps: [1, 1, 1, 1, 1, 1].map((v) => v / 6) },
  coin: { label: "0 or 4", xs: [0, 4], ps: [0.5, 0.5] },
  skew: { label: "Skewed", xs: [0, 1, 2, 5], ps: [0.4, 0.3, 0.2, 0.1] },
};
type VSKey = keyof typeof VS_BASE;

export function VarianceSquares() {
  const [base, setBase] = useState<VSKey>("die");
  const [a, setA] = useState(1);
  const [b, setB] = useState(0);
  const [avg, setAvg] = useState(false);
  const [t, setT] = useState(0);
  const target = avg ? 1 : 0;
  useAnimationFrame(Math.abs(t - target) > 0.001, (dt) => {
    const nt = t + Math.sign(target - t) * dt * 1.4;
    setT(Math.max(0, Math.min(1, nt)));
  });

  const B = VS_BASE[base];
  const X = moments(B.xs, B.ps);
  const ys = B.xs.map((x) => a * x + b);
  const Y = moments(ys, B.ps);
  const pmax = Math.max(...B.ps);
  const ease = t * t * (3 - 2 * t);
  const contrib = ys.map((y, i) => B.ps[i] * (y - Y.mu) ** 2);

  return (
    <Figure
      title="Variance, drawn as squares"
      caption={
        <>
          Each outcome gets a square whose side is its distance from the mean, so its <strong>area is the squared distance</strong>. Variance is the
          probability-weighted average of those areas. Press <em>Average the squares</em> to merge them into one square of area σ², whose side is the
          standard deviation σ. Then rescale with a and shift with b: shifting moves nothing relative to the mean; scaling multiplies every area by
          a².
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented label="X is" value={base} onChange={setBase} options={(Object.keys(VS_BASE) as VSKey[]).map((k) => ({ value: k, label: VS_BASE[k].label }))} />
            <Slider label="Scale a" value={a} min={-2} max={2} step={0.1} onChange={setA} format={(v) => fmt(v, 1)} />
            <Slider label="Shift b" value={b} min={-4} max={4} step={0.5} onChange={setB} format={(v) => fmt(v, 1)} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="E[aX + b]" value={fmt(Y.mu, 3)} sub={`${fmt(a, 1)}·${fmt(X.mu, 3)} + ${fmt(b, 1)}`} color={C.ink} />
            <Readout label="Var(aX + b)" value={fmt(Y.v, 3)} sub={`${fmt(a, 1)}² · ${fmt(X.v, 3)}`} color={C.orange} />
            <Readout label="SD(aX + b)" value={fmt(Y.sd, 3)} sub={`|${fmt(a, 1)}| · ${fmt(X.sd, 3)}`} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setAvg(!avg)} variant="primary">
              {avg ? "Show each square" : "Average the squares"}
            </Button>
            <Button
              onClick={() => {
                setA(1);
                setB(0);
              }}
              variant="ghost"
            >
              Reset a, b
            </Button>
          </div>
        </div>
      }
    >
      <Plot x={[-17, 17]} y={[0, 1]} height={240} yTicks={[]} xTicks={13} grid={false} xLabel="value of aX + b" ariaLabel="Outcomes on a number line with squared-distance squares" clip={false}>
        {(s) => {
          const base0 = s.y(0);
          return (
            <>
              {ys.map((y, i) => {
                const d = Math.abs(y - Y.mu);
                const side = lerp(d, Y.sd, ease) * s.kx;
                const left = lerp(Math.min(y, Y.mu), Y.mu - Y.sd / 2, ease);
                const col = SERIES[i % SERIES.length];
                return (
                  <rect
                    key={i}
                    x={s.x(left)}
                    y={base0 - side}
                    width={side}
                    height={side}
                    fill={col}
                    fillOpacity={lerp(0.1 + (0.45 * B.ps[i]) / pmax, 0.16, ease)}
                    stroke={col}
                    strokeWidth={1.5}
                  />
                );
              })}
              <Seg s={s} x1={Y.mu} x2={Y.mu} y1={0} y2={1} color={C.ink} dash="5 4" width={1.5} />
              <Label s={s} x={Y.mu} y={1} dy={4} anchor="middle" size={11.5} weight={700} color={C.ink}>
                mean {fmt(Y.mu, 2)}
              </Label>
              {ys.map((y, i) => (
                <circle key={`d${i}`} cx={s.x(y)} cy={base0} r={4 + 9 * Math.sqrt(B.ps[i])} fill={SERIES[i % SERIES.length]} stroke="#fff" strokeWidth={1.5} />
              ))}
              {ease > 0.95 && Y.sd > 0.05 && (
                <Label s={s} x={Y.mu} y={0} dy={-Y.sd * s.kx - 8} anchor="middle" size={12} weight={700} color={C.orange}>
                  σ² = {fmt(Y.v, 2)}, side σ = {fmt(Y.sd, 2)}
                </Label>
              )}
            </>
          );
        }}
      </Plot>
      <div className="mt-3">
        <div className="mb-1 flex justify-between text-xs text-zinc-500">
          <span>Var = Σ p·(x − μ)², one segment per outcome</span>
          <span className="font-mono font-semibold text-zinc-800">{fmt(Y.v, 3)}</span>
        </div>
        <div className="flex h-6 overflow-hidden rounded-lg bg-zinc-100 ring-1 ring-zinc-200">
          {contrib.map((c, i) => (
            <div
              key={i}
              className="flex items-center justify-center overflow-hidden whitespace-nowrap text-[10.5px] font-semibold text-white transition-[width] duration-300"
              style={{ width: Y.v > 1e-12 ? `${(c / Y.v) * 100}%` : 0, background: SERIES[i % SERIES.length] }}
              title={`x = ${fmt(ys[i], 1)}: p·d² = ${fmt(c, 3)}`}
            >
              {Y.v > 1e-12 && c / Y.v > 0.08 ? fmt(c, 2) : ""}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3">
        <Narration>
          Y = {fmt(a, 1)}·X {b >= 0 ? "+" : "−"} {fmt(Math.abs(b), 1)}.{" "}
          {Math.abs(a) < 1e-9
            ? "With a = 0, Y is the constant b: no spread at all, so Var = 0."
            : `The shift b slides every point and the mean together, so no distance changes. Scaling by a stretches every distance by |a| = ${fmt(Math.abs(a), 1)}, so every square's area by a² = ${fmt(
                a * a,
                2,
              )}: Var(Y) = ${fmt(a * a, 2)} × ${fmt(X.v, 3)} = ${fmt(Y.v, 3)}.`}{" "}
          {base === "skew" ? "Notice how the single far outcome (5) supplies most of the variance even though it has only 10% probability." : ""}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Linearity of expectation: hat check and two dice.
// ------------------------------------------------------------------

function derangements(m: number): number {
  if (m === 0) return 1;
  let a = 1;
  let b = 0;
  for (let i = 2; i <= m; i++) {
    const c = (i - 1) * (a + b);
    a = b;
    b = c;
  }
  return b;
}

type Exp = "hats" | "dice";
type LabState = { exp: Exp; n: number; last: number[]; T: number; S: number; S2: number; hist: number[]; trail: [number, number][] };

function freshLab(exp: Exp, n: number): LabState {
  return {
    exp,
    n,
    last: exp === "hats" ? shuffle(mulberry32(7), Array.from({ length: n }, (_, i) => i)) : [3, 5],
    T: 0,
    S: 0,
    S2: 0,
    hist: Array<number>(exp === "hats" ? n + 1 : 13).fill(0),
    trail: [],
  };
}

const powLabel = (v: number) => ["1", "10", "100", "1k", "10k", "100k", "1M", "10M"][Math.round(v)] ?? "";

export function LinearityLab() {
  const [st, setSt] = useState<LabState>(() => freshLab("hats", 8));
  const { exp, n, last, T, S, S2, hist, trail } = st;
  const theory = exp === "hats" ? 1 : 7;
  const theoryVar = exp === "hats" ? 1 : 35 / 6;
  const avg = T ? S / T : NaN;
  const sVar = T ? S2 / T - avg * avg : NaN;
  const exact =
    exp === "hats"
      ? Array.from({ length: n + 1 }, (_, k) => (comb(n, k) * derangements(n - k)) / factorial(n))
      : Array.from({ length: 13 }, (_, s) => (s < 2 ? 0 : (6 - Math.abs(s - 7)) / 36));
  const fixed = exp === "hats" ? last.filter((c, i) => c === i).length : 0;

  function run(m: number) {
    const rng = mulberry32(newSeed());
    const h = hist.slice();
    const tr = trail.slice();
    let tt = T;
    let ss = S;
    let ss2 = S2;
    let lastDraw = last;
    for (let r = 0; r < m; r++) {
      let k: number;
      if (exp === "hats") {
        lastDraw = shuffle(
          rng,
          Array.from({ length: n }, (_, i) => i),
        );
        k = lastDraw.filter((c, i) => c === i).length;
      } else {
        lastDraw = [randInt(rng, 1, 7), randInt(rng, 1, 7)];
        k = lastDraw[0] + lastDraw[1];
      }
      tt++;
      ss += k;
      ss2 += k * k;
      h[k]++;
      if (tt <= 100 || tt % 10 ** (Math.floor(Math.log10(tt)) - 1) === 0) tr.push([tt, ss / tt]);
    }
    setSt({ ...st, last: lastDraw, T: tt, S: ss, S2: ss2, hist: h, trail: tr });
  }

  const xMax = Math.max(2, Math.log10(Math.max(T, 1)) + 0.15);
  const yr: [number, number] = exp === "hats" ? [0, 2.5] : [4, 10];
  const hmax = Math.max(...exact, ...(T ? hist.map((c) => c / T) : [0])) * 1.18;

  return (
    <Figure
      title="Linearity of expectation, simulated"
      caption={
        <>
          <strong>Hat check:</strong> n people get their hats back in random order; K counts the people who get their own. Write K as a sum of
          indicators and linearity gives E[K] = 1 for every n, with no messy dependence calculations. <strong>Two dice:</strong> E[sum] = 3.5 + 3.5.
          Run trials and watch the running average (left) settle on the theory line, and the histogram (right) settle on the exact PMF.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Experiment"
              value={exp}
              onChange={(e) => setSt(freshLab(e, n))}
              options={[
                { value: "hats", label: "Hat check (fixed points)" },
                { value: "dice", label: "Sum of two dice" },
              ]}
            />
            {exp === "hats" ? (
              <Slider label="People n" value={n} min={2} max={12} step={1} onChange={(v) => setSt(freshLab("hats", v))} />
            ) : (
              <div />
            )}
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Trials" value={fmtInt(T)} />
            <Readout label="Running average" value={T ? fmt(avg, 3) : "–"} color={C.blue} />
            <Readout label="Theory E" value={theory} color={C.orange} />
            <Readout label="Variance" value={T > 1 ? fmt(sVar, 2) : "–"} sub={`theory ${fmt(theoryVar, 2)}`} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => run(1)} variant="primary">
              {exp === "hats" ? "Shuffle once" : "Roll once"}
            </Button>
            <Button onClick={() => run(100)}>×100</Button>
            <Button onClick={() => run(10000)}>×10,000</Button>
            <div className="flex-1" />
            <Button onClick={() => setSt(freshLab(exp, n))} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      {exp === "hats" ? (
        <div>
          <div className="relative h-14">
            {last.map((card, slot) => (
              <div
                key={card}
                className="absolute top-0 flex h-12 items-center justify-center p-0.5"
                style={{ left: `${(slot / n) * 100}%`, width: `${100 / n}%`, transition: "left 600ms cubic-bezier(.2,.8,.2,1)" }}
              >
                <span
                  className={`flex h-full w-full max-w-12 items-center justify-center rounded-lg border-2 font-mono text-[15px] font-bold transition-colors duration-500 ${
                    card === slot ? "border-emerald-500 bg-emerald-50 text-emerald-800" : "border-zinc-300 bg-white text-zinc-700"
                  }`}
                >
                  {card + 1}
                </span>
              </div>
            ))}
          </div>
          <div className="relative h-5">
            {last.map((_, slot) => (
              <div key={slot} className="absolute text-center text-[10.5px] text-zinc-400" style={{ left: `${(slot / n) * 100}%`, width: `${100 / n}%` }}>
                seat {slot + 1}
              </div>
            ))}
          </div>
          <p className="mt-1 text-center text-[13px] text-zinc-600">
            This shuffle: <strong className="text-emerald-700">{fixed}</strong> {fixed === 1 ? "person gets" : "people get"} their own hat.
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3">
          <span key={`a${T}`} className="pi-pop">
            <DieFace value={last[0]} size={46} />
          </span>
          <span className="text-xl text-zinc-400">+</span>
          <span key={`b${T}`} className="pi-pop">
            <DieFace value={last[1]} size={46} />
          </span>
          <span className="text-xl text-zinc-400">=</span>
          <span className="font-mono text-2xl font-bold text-zinc-900">{last[0] + last[1]}</span>
        </div>
      )}
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot
          x={[0, xMax]}
          y={yr}
          width={420}
          height={260}
          xTicks={Array.from({ length: Math.floor(xMax) + 1 }, (_, i) => i)}
          formatX={powLabel}
          xLabel="trials (log scale)"
          yLabel="running average"
          ariaLabel="Running average converging to the expected value"
        >
          {(s) => (
            <>
              <HLine s={s} y={theory} color={C.orange} dash="6 4" width={2} />
              {trail.length > 1 && <Polyline s={s} points={trail.map(([tt, m]) => [Math.log10(tt), m] as [number, number])} color={C.blue} width={2} />}
              {trail.length > 0 && <circle cx={s.x(Math.log10(trail[trail.length - 1][0]))} cy={s.y(trail[trail.length - 1][1])} r={4.5} fill={C.blue} />}
            </>
          )}
        </Plot>
        <Plot
          x={exp === "hats" ? [-0.6, n + 0.6] : [1.4, 12.6]}
          y={[0, hmax]}
          width={420}
          height={260}
          xTicks={exp === "hats" ? Array.from({ length: n + 1 }, (_, i) => i) : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]}
          xLabel={exp === "hats" ? "people with their own hat" : "sum of two dice"}
          yLabel="probability"
          ariaLabel="Histogram of simulated outcomes against the exact distribution"
        >
          {(s) => (
            <>
              {T > 0 && <Bars s={s} data={hist.map((c, k) => ({ x0: k - 0.4, x1: k + 0.4, y: c / T }))} color={C.blue} opacity={0.6} />}
              {exact.map((pk, k) =>
                pk > 0 ? <Seg key={k} s={s} x1={k - 0.42} x2={k + 0.42} y1={pk} y2={pk} color={C.orange} width={3} /> : null,
              )}
              <VLine s={s} x={theory} color={C.ink} dash="3 4" width={1.25} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "simulated", color: C.blue, shape: "box" },
          { label: "exact", color: C.orange },
          { label: "expected value", color: C.ink, dash: true },
        ]}
      />
      <div className="mt-3">
        <Narration>
          {exp === "hats"
            ? `K = I₁ + I₂ + … + I${sub(n)}, where Iᵢ = 1 if person i gets their own hat. Each P(Iᵢ = 1) = 1/${n}, so E[K] = ${n} × 1/${n} = 1. The indicators are dependent (if ${n - 1} people match, the last must too), but linearity doesn't care.`
            : "E[X + Y] = E[X] + E[Y] = 3.5 + 3.5 = 7. Here the dice are independent, so the variances add as well: 35/12 + 35/12 = 35/6 ≈ 5.83. Linearity of expectation would hold even if they weren't."}
          {T > 0 ? ` After ${fmtInt(T)} trials the average is ${fmt(avg, 3)}.` : ""}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. The reroll game: expectation as a decision rule.
// ------------------------------------------------------------------

const evOf = (t: number) => (XS.slice(1).reduce((acc, x) => acc + (x > t ? x : 0), 0) + t * 3.5) / 6;
const THRESH = [0, 1, 2, 3, 4, 5, 6];

export function RerollGame() {
  const [phase, setPhase] = useState<"start" | "first" | "done">("start");
  const [first, setFirst] = useState(1);
  const [second, setSecond] = useState<number | null>(null);
  const [rounds, setRounds] = useState(0);
  const [total, setTotal] = useState(0);
  const [agree, setAgree] = useState(0);
  const [selT, setSelT] = useState(3);
  const [sims, setSims] = useState<Record<number, { n: number; sum: number }>>({});
  const [lastChoice, setLastChoice] = useState<"keep" | "reroll" | null>(null);

  function roll() {
    setFirst(Math.floor(Math.random() * 6) + 1);
    setSecond(null);
    setLastChoice(null);
    setPhase("first");
  }
  function decide(choice: "keep" | "reroll") {
    const pay = choice === "keep" ? first : Math.floor(Math.random() * 6) + 1;
    if (choice === "reroll") setSecond(pay);
    setRounds(rounds + 1);
    setTotal(total + pay);
    setAgree(agree + ((first <= 3) === (choice === "reroll") ? 1 : 0));
    setLastChoice(choice);
    setPhase("done");
  }
  function simulate(t: number, m: number) {
    const rng = mulberry32(newSeed());
    let sum = 0;
    for (let r = 0; r < m; r++) {
      const a = randInt(rng, 1, 7);
      sum += a > t ? a : randInt(rng, 1, 7);
    }
    const prev = sims[t] ?? { n: 0, sum: 0 };
    setSims({ ...sims, [t]: { n: prev.n + m, sum: prev.sum + sum } });
  }

  const yourAvg = rounds ? total / rounds : NaN;
  const feedback =
    phase === "start"
      ? "Roll a die. You may keep it, or reroll once and take whatever comes up. What should you do with each first roll?"
      : phase === "first"
        ? `You rolled ${first}. Keep ${first}, or reroll for a fresh die worth 3.5 on average?`
        : lastChoice === "keep"
          ? `You kept ${first}. ${first <= 3 ? `Rerolling was worth 3.5 on average, more than ${first}.` : `Good call: ${first} beats the 3.5 a reroll is worth.`}`
          : `You rerolled and got ${second}. ${first >= 4 ? `Keeping ${first} was better on average than a reroll's 3.5.` : `Right decision: ${first} < 3.5, whatever the reroll showed.`}`;

  return (
    <Figure
      title="Game: keep or reroll?"
      caption={
        <>
          Play a few rounds, then look at the chart: each bar is the exact expected payout of the strategy &quot;reroll whenever the first die is ≤ t&quot;.
          The best rule compares the bird in the hand with the expected value of continuing, 3.5. <strong>Click a bar</strong> and simulate it.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Rounds" value={rounds} />
            <Readout label="Your average" value={rounds ? fmt(yourAvg, 3) : "–"} color={C.orange} />
            <Readout label="Matched optimal" value={rounds ? `${agree} / ${rounds}` : "–"} />
            <Readout label={`E[payout], t = ${selT}`} value={fmt(evOf(selT), 4)} color={C.blue} sub={sims[selT] ? `sim ${fmt(sims[selT].sum / sims[selT].n, 3)} (n=${fmtInt(sims[selT].n)})` : ""} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => simulate(selT, 10000)}>Simulate 10,000 rounds with t = {selT}</Button>
            <Button
              variant="ghost"
              onClick={() => {
                setRounds(0);
                setTotal(0);
                setAgree(0);
                setSims({});
                setPhase("start");
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl bg-zinc-50 p-4 ring-1 ring-zinc-200">
          <div className="flex min-h-[4rem] items-center gap-3">
            {phase === "start" ? (
              <span className="text-sm text-zinc-500">No die yet</span>
            ) : (
              <>
                <span key={`f${rounds}-${first}`} className={`pi-pop ${lastChoice === "reroll" ? "opacity-40" : ""}`}>
                  <DieFace value={first} size={56} />
                </span>
                {second !== null && (
                  <>
                    <span className="text-zinc-400">→</span>
                    <span key={`s${rounds}`} className="pi-pop">
                      <DieFace value={second} size={56} ring={C.orange} />
                    </span>
                  </>
                )}
              </>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {phase === "first" ? (
              <>
                <Button onClick={() => decide("keep")} variant="primary">
                  Keep {first}
                </Button>
                <Button onClick={() => decide("reroll")}>Reroll</Button>
              </>
            ) : (
              <Button onClick={roll} variant="primary">
                {phase === "start" ? "Roll" : "Next round"}
              </Button>
            )}
          </div>
          <p className="text-center text-[13px] leading-relaxed text-zinc-700">{feedback}</p>
        </div>
        <Plot x={[-0.6, 6.6]} y={[3, 4.5]} width={420} height={260} xTicks={THRESH} yTicks={[3, 3.5, 4, 4.5]} xLabel="reroll if first roll ≤ t" yLabel="expected payout" ariaLabel="Expected payout of each threshold strategy">
          {(s) => (
            <>
              <Bars s={s} base={3} data={THRESH.map((t) => ({ x0: t - 0.38, x1: t + 0.38, y: evOf(t), color: t === selT ? C.blue : "#bcd6f5" }))} />
              {THRESH.map((t) => (
                <Label key={`l${t}`} s={s} x={t} y={evOf(t)} dy={-7} anchor="middle" size={10.5} color={C.text}>
                  {fmt(evOf(t), 3)}
                </Label>
              ))}
              {THRESH.map((t) =>
                sims[t] ? <circle key={`m${t}`} cx={s.x(t)} cy={s.y(sims[t].sum / sims[t].n)} r={4.5} fill={C.ink} stroke="#fff" strokeWidth={1.5} /> : null,
              )}
              {rounds > 0 && yourAvg >= 3 && yourAvg <= 4.5 && <HLine s={s} y={yourAvg} color={C.orange} dash="6 4" width={2} />}
              {THRESH.map((t) => (
                <rect
                  key={`c${t}`}
                  x={s.x(t - 0.5)}
                  y={s.top}
                  width={s.x(t + 0.5) - s.x(t - 0.5)}
                  height={s.bottom - s.top}
                  fill="transparent"
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelT(t)}
                >
                  <title>{`Strategy: reroll if first roll ≤ ${t}`}</title>
                </rect>
              ))}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "exact E[payout] per strategy", color: C.blue, shape: "box" },
          { label: "simulated", color: C.ink, shape: "dot" },
          { label: "your average", color: C.orange, dash: true },
        ]}
      />
      <div className="mt-3">
        <Narration>
          Strategy t: E = (sum of faces above t + t × 3.5) / 6. t = {selT} gives {fmt(evOf(selT), 4)}. The maximum, 4.25 at t = 3, comes from the rule{" "}
          <strong>keep x only if x &gt; E[reroll] = 3.5</strong>. With two rerolls allowed, apply the same idea backwards: keep the first roll only if
          it beats 4.25, giving 14/3 ≈ 4.67.
        </Narration>
      </div>
    </Figure>
  );
}
