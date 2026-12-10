"use client";

import { useMemo, useState, type PointerEvent } from "react";
import { Arrow, Bars, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Rect, VLine, eventToData, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { MatrixView } from "@/components/viz/matrix";
import { C, diverging } from "@/components/viz/colors";
import { clamp, linearFit, mean, normalPdf, pearson, variance } from "@/lib/stats";
import { eigSym2, mat2 } from "@/lib/linalg";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt, signed } from "@/lib/format";
import { binCounts, niceMax } from "./_shared-b";

type Pt = [number, number];

/** Sample covariance with the n − 1 denominator. */
function sampleCov(pts: readonly Pt[]): number {
  const n = pts.length;
  if (n < 2) return NaN;
  const mx = mean(pts.map((p) => p[0]));
  const my = mean(pts.map((p) => p[1]));
  let s = 0;
  for (const [x, y] of pts) s += (x - mx) * (y - my);
  return s / (n - 1);
}

/** Average ranks (ties share the mean rank). */
function ranks(v: readonly number[]): number[] {
  const idx = v.map((x, i) => [x, i] as Pt).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(v.length).fill(0);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    for (let k = i; k <= j; k++) out[idx[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return out;
}

const spearman = (x: readonly number[], y: readonly number[]) => pearson(ranks(x), ranks(y));
const showR = (r: number, d = 3) => (Number.isFinite(r) ? fmt(r, d) : "undefined");

// ------------------------------------------------------------------
// 1. Quadrant products: what covariance adds up.
// ------------------------------------------------------------------

function makeCloud(seed: number, slope: number, n = 10): Pt[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = clamp(1.2 + (7.6 * (i + 0.5)) / n + randn(rng, 0, 0.35), 0.4, 9.6);
    const y = clamp(5 + slope * (x - 5) + randn(rng, 0, slope === 0 ? 2.2 : 1.2), 0.4, 9.6);
    return [x, y] as Pt;
  });
}

const START = makeCloud(21, 0.7);

export function QuadrantCovariance() {
  const [pts, setPts] = useState<Pt[]>(START);
  const n = pts.length;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const mx = mean(xs);
  const my = mean(ys);
  const prods = pts.map(([x, y]) => (x - mx) * (y - my));
  const maxAbs = Math.max(1e-9, ...prods.map((p) => Math.abs(p)));
  const pos = prods.filter((p) => p > 0).reduce((a, b) => a + b, 0);
  const neg = -prods.filter((p) => p < 0).reduce((a, b) => a + b, 0);
  const cov = (pos - neg) / (n - 1);
  const r = pearson(xs, ys);
  const share = pos + neg > 0 ? pos / (pos + neg) : 0.5;

  function addAt(e: PointerEvent<SVGRectElement>, s: Scale) {
    if (pts.length >= 25) return;
    const [x, y] = eventToData(e, s);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    setPts([...pts, [clamp(x, 0.2, 9.8), clamp(y, 0.2, 9.8)]]);
  }

  const verdict =
    Math.abs(r) < 0.15
      ? "Blue and red contributions nearly cancel: covariance ≈ 0, no linear trend."
      : r > 0
        ? `Blue (same-side) products outweigh red ones, so covariance is positive: when x is above its mean, y tends to be too. r = ${fmt(r, 2)}.`
        : `Red (opposite-side) products win, so covariance is negative: above-average x goes with below-average y. r = ${fmt(r, 2)}.`;

  return (
    <Figure
      title="What covariance adds up"
      caption={
        <>
          The crosshair sits at the mean point (x̄, ȳ). Each rectangle spans from it to a data point, so its signed area is (xᵢ − x̄)(yᵢ − ȳ).{" "}
          <strong>Blue</strong> rectangles (top-right, bottom-left) add to the covariance, <strong>red</strong> ones (top-left, bottom-right) subtract. Drag
          points, or click empty space to add one, and watch the tug of war.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Cov(x, y)" value={fmt(cov, 3)} sub="Σ products / (n − 1)" />
            <Readout label="Correlation r" value={showR(r, 3)} color={C.ink} />
            <Readout label="Σ blue products" value={fmt(pos, 2)} color={diverging(0.9)} />
            <Readout label="Σ red products" value={fmt(-neg, 2)} color={diverging(-0.9)} />
          </Readouts>
          <div>
            <div className="flex justify-between text-[11px] font-medium uppercase tracking-wide text-zinc-500">
              <span>positive pull</span>
              <span>negative pull</span>
            </div>
            <div className="mt-1 flex h-3 overflow-hidden rounded-full bg-zinc-200">
              <div className="h-full transition-[width] duration-200" style={{ width: `${share * 100}%`, background: diverging(0.85) }} />
              <div className="h-full flex-1" style={{ background: diverging(-0.85) }} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => pts.length < 25 && setPts([...pts, [1.2, 8.8]])} disabled={pts.length >= 25}>
              Add a top-left point
            </Button>
            <Button size="sm" onClick={() => setPts(pts.map(([x, y]) => [x, 10 - y] as Pt))}>
              Flip the trend
            </Button>
            <Button size="sm" onClick={() => setPts(makeCloud(newSeed(), 0))}>
              Unrelated cloud
            </Button>
            <div className="flex-1" />
            <Button size="sm" variant="ghost" onClick={() => setPts(START)}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{verdict}</Narration>
      <div className="mt-3">
        <Plot x={[0, 10]} y={[0, 10]} equal height={400} xLabel="x" yLabel="y" ariaLabel="Scatter plot with signed rectangles from the mean point to each data point">
          {(s) => (
            <>
              <rect x={s.left} y={s.top} width={s.right - s.left} height={s.bottom - s.top} fill="transparent" style={{ cursor: "crosshair" }} onPointerDown={(e) => addAt(e, s)} />
              <g style={{ pointerEvents: "none" }}>
                {pts.map(([x, y], i) => {
                  const t = prods[i] / maxAbs;
                  const col = diverging(Math.sign(t) * (0.45 + 0.55 * Math.abs(t)));
                  return <Rect key={i} s={s} x0={mx} x1={x} y0={my} y1={y} fill={col} opacity={0.28} stroke={col} strokeWidth={1} />;
                })}
                <VLine s={s} x={mx} color={C.ink} dash="5 4" />
                <HLine s={s} y={my} color={C.ink} dash="5 4" />
                <Label s={s} x={9.8} y={9.6} anchor="end" color={diverging(0.9)} size={12} weight={700}>
                  (+)(+) = +
                </Label>
                <Label s={s} x={0.2} y={9.6} color={diverging(-0.9)} size={12} weight={700}>
                  (−)(+) = −
                </Label>
                <Label s={s} x={0.2} y={0.3} color={diverging(0.9)} size={12} weight={700}>
                  (−)(−) = +
                </Label>
                <Label s={s} x={9.8} y={0.3} anchor="end" color={diverging(-0.9)} size={12} weight={700}>
                  (+)(−) = −
                </Label>
                <Dot s={s} x={mx} y={my} r={6} color={C.yellow} stroke={C.ink} />
              </g>
              {pts.map(([x, y], i) => (
                <DragPoint key={i} s={s} x={x} y={y} r={6} color={C.ink} label={`Data point ${i + 1}`} onChange={(nx, ny) => setPts(pts.map((p, j) => (j === i ? [nx, ny] : p)))} />
              ))}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Positive contribution", color: diverging(0.8), shape: "box" },
          { label: "Negative contribution", color: diverging(-0.8), shape: "box" },
          { label: "Mean point (x̄, ȳ)", color: C.yellow, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Correlation explorer + "guess the correlation" game.
// ------------------------------------------------------------------

const NPTS = 150;

/** Two standardized, exactly uncorrelated columns, so the cloud's sample r equals the target ρ. */
function basis(seed: number): [number[], number[]] {
  const rng = mulberry32(seed);
  const a = Array.from({ length: NPTS }, () => randn(rng));
  const b = Array.from({ length: NPTS }, () => randn(rng));
  const ma = mean(a);
  const mb = mean(b);
  const ac = a.map((v) => v - ma);
  const bc0 = b.map((v) => v - mb);
  const proj = ac.reduce((s, v, i) => s + v * bc0[i], 0) / ac.reduce((s, v) => s + v * v, 0);
  const bc = bc0.map((v, i) => v - proj * ac[i]);
  const sa = Math.sqrt(ac.reduce((s, v) => s + v * v, 0) / NPTS);
  const sb = Math.sqrt(bc.reduce((s, v) => s + v * v, 0) / NPTS);
  return [ac.map((v) => v / sa), bc.map((v) => v / sb)];
}

function verdictFor(err: number) {
  return err < 0.05 ? "Bullseye!" : err < 0.1 ? "Very close." : err < 0.2 ? "Not bad." : "Way off.";
}

export function CorrelationExplorer() {
  const [mode, setMode] = useState<"explore" | "guess">("explore");
  const [rho, setRho] = useState(0.6);
  const [seed, setSeed] = useState(99);
  const [both, setBoth] = useState(false);
  const [hidden, setHidden] = useState(-0.42);
  const [guess, setGuess] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [errors, setErrors] = useState<number[]>([]);

  const [z1, z2] = useMemo(() => basis(seed), [seed]);
  const rr = mode === "explore" ? rho : hidden;
  const k = Math.sqrt(Math.max(0, 1 - rr * rr));
  const pts = z1.map((a, i) => [a, rr * a + k * z2[i]] as Pt);
  const showLines = mode === "explore" || revealed;

  function newRound() {
    const s = newSeed();
    const u = mulberry32(s)();
    setSeed(s);
    setHidden(Math.round((u * 2 - 1) * 100) / 100);
    setRevealed(false);
  }

  function check() {
    setRevealed(true);
    setErrors([...errors, Math.abs(guess - hidden)]);
  }

  const avgErr = errors.length ? mean(errors) : NaN;
  const narr =
    mode === "explore"
      ? Math.abs(rho) > 0.97
        ? "Near ±1 the points collapse onto a line: one variable is (almost) an exact linear function of the other."
        : Math.abs(rho) < 0.1
          ? "A round, patternless cloud. Knowing x tells you nothing (linear) about y."
          : `r = ${fmt(rho, 2)}. Notice how ${Math.abs(rho) < 0.5 ? "weak" : "strong"}-looking ${fmt(Math.abs(rho), 1)} is: correlations below about 0.5 look like blobs. ${
              both
                ? "The two regression lines differ: predicting y from x (blue) is flatter than the 45° SD line, and so is predicting x from y. That is regression to the mean."
                : ""
            }`
      : !revealed
        ? "Move the slider to your guess for this cloud's correlation, then press Check."
        : `${verdictFor(Math.abs(guess - hidden))} You said ${fmt(guess, 2)}; the cloud's r is ${fmt(hidden, 2)} (off by ${fmt(Math.abs(guess - hidden), 2)}).`;

  return (
    <Figure
      title="Correlation: slide it, then guess it"
      caption={
        <>
          150 points from a bivariate normal with both standard deviations equal to 1. In <strong>Explore</strong>, drag ρ and watch the cloud stretch along
          a diagonal. In <strong>Guess r</strong>, you see a fresh cloud and must estimate its correlation by eye; most people overestimate weak ones and
          underestimate strong ones.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Mode"
              value={mode}
              onChange={(v) => {
                setMode(v);
                if (v === "guess") newRound();
              }}
              options={[
                { value: "explore", label: "Explore" },
                { value: "guess", label: "Guess r" },
              ]}
            />
            {mode === "explore" ? (
              <Slider label="Correlation ρ" value={rho} min={-1} max={1} step={0.01} onChange={setRho} format={(v) => signed(v, 2)} />
            ) : (
              <Slider label="Your guess" value={guess} min={-1} max={1} step={0.01} onChange={setGuess} format={(v) => signed(v, 2)} disabled={revealed} />
            )}
          </ControlGrid>
          {mode === "explore" ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Toggle label="Show both regression lines and the SD line" checked={both} onChange={setBoth} />
              <div className="flex-1" />
              <Button size="sm" variant="ghost" onClick={() => setSeed(newSeed())}>
                New sample
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <Readouts cols={3}>
                <Readout label="Rounds" value={errors.length} />
                <Readout label="Average error" value={Number.isFinite(avgErr) ? fmt(avgErr, 3) : "—"} />
                <Readout label="Last error" value={errors.length ? fmt(errors[errors.length - 1], 2) : "—"} />
              </Readouts>
              <div className="flex flex-wrap gap-2">
                <div className="flex-1" />
                <Button onClick={check} disabled={revealed} variant={revealed ? "secondary" : "primary"}>
                  Check
                </Button>
                <Button onClick={newRound} variant={revealed ? "primary" : "secondary"}>
                  Next cloud
                </Button>
              </div>
            </div>
          )}
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3">
        <Plot x={[-3.6, 3.6]} y={[-3.6, 3.6]} equal height={380} xLabel="x (standardized)" yLabel="y (standardized)" ariaLabel="Scatter of a bivariate normal sample">
          {(s) => (
            <>
              {pts.map(([x, y], i) => (
                <circle key={i} cx={s.x(x)} cy={s.y(y)} r={3.6} fill={C.blue} fillOpacity={0.55} stroke="#fff" strokeWidth={0.8} />
              ))}
              {showLines && <FnPath s={s} f={(x) => rr * x} color={C.blue} width={2.5} />}
              {showLines && both && mode === "explore" && Math.abs(rr) > 0.02 && <FnPath s={s} f={(x) => x / rr} color={C.orange} width={2.5} dash="7 5" />}
              {showLines && both && mode === "explore" && <FnPath s={s} f={(x) => (rr >= 0 ? x : -x)} color={C.faint} width={1.5} dash="3 4" />}
              {mode === "guess" && revealed && (
                <Label s={s} x={-3.4} y={3.2} color={C.ink} size={14} weight={700}>
                  r = {fmt(hidden, 2)}
                </Label>
              )}
            </>
          )}
        </Plot>
      </div>
      {mode === "explore" && (
        <Legend
          className="mt-2"
          items={[
            { label: "Regression of y on x (slope r)", color: C.blue },
            ...(both
              ? [
                  { label: "Regression of x on y", color: C.orange, dash: true },
                  { label: "SD line (slope ±1)", color: C.faint, dash: true },
                ]
              : []),
          ]}
        />
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Anscombe's quartet and friends: same r, different pictures.
// ------------------------------------------------------------------

type Quartet = "I" | "II" | "III" | "IV" | "parabola" | "circle";

const AX = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
const zip = (x: readonly number[], y: readonly number[]) => x.map((v, i) => [v, y[i]] as Pt);
const DATA: Record<Quartet, Pt[]> = {
  I: zip(AX, [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68]),
  II: zip(AX, [9.14, 8.14, 8.74, 8.77, 9.26, 8.1, 6.13, 3.1, 9.13, 7.26, 4.74]),
  III: zip(AX, [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73]),
  IV: zip([8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8], [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.5, 5.56, 7.91, 6.89]),
  parabola: Array.from({ length: 11 }, (_, i) => [4 + i, 12 - 0.28 * (i - 5) ** 2] as Pt),
  circle: Array.from({ length: 11 }, (_, i) => [9 + 4.5 * Math.cos((2 * Math.PI * i) / 11), 8 + 3.5 * Math.sin((2 * Math.PI * i) / 11)] as Pt),
};

const SET_TEXT: Record<Quartet, string> = {
  I: "A noisy linear relationship: exactly the situation r = 0.816 and a straight line are meant to summarize.",
  II: "A smooth curve. The relationship is perfect but not linear, so the line misses systematically and r understates how tightly y depends on x.",
  III: "A perfect line plus one outlier, which drags r down from 1 to 0.816 and tilts the fit. Click the outlier to drop it.",
  IV: "Ten points share the same x, so there's no information about a trend at all. One high-leverage point manufactures r = 0.817. Click it to drop it.",
  parabola: "y is an exact function of x, yet r = 0: the rising and falling halves cancel. Correlation measures linear association only.",
  circle: "Points on a circle: knowing x pins y down to two values, so x and y are strongly dependent. Still r = 0.",
};

export function AnscombeLab() {
  const [which, setWhich] = useState<Quartet>("I");
  const [shown, setShown] = useState<Pt[]>(DATA.I);
  const [dropped, setDropped] = useState<number[]>([]);

  const target = DATA[which];
  const moving = shown.some((p, i) => Math.abs(p[0] - target[i][0]) + Math.abs(p[1] - target[i][1]) > 1e-3);
  useAnimationFrame(moving, (dt) => {
    const k = 1 - Math.exp(-dt * 6);
    setShown(shown.map((p, i) => [p[0] + (target[i][0] - p[0]) * k, p[1] + (target[i][1] - p[1]) * k] as Pt));
  });

  const kept = target.filter((_, i) => !dropped.includes(i));
  const xs = kept.map((p) => p[0]);
  const ys = kept.map((p) => p[1]);
  const r = pearson(xs, ys);
  const rs = spearman(xs, ys);
  const fit = linearFit(xs, ys);
  const vx = variance(xs, 1);
  const fitOk = vx > 1e-9;

  function toggle(i: number) {
    setDropped(dropped.includes(i) ? dropped.filter((j) => j !== i) : [...dropped, i]);
  }

  return (
    <Figure
      title="Same correlation, different stories"
      caption={
        <>
          Anscombe&apos;s quartet (1973): four datasets with the same means, variances, correlation (0.816) and regression line (y = 3.00 + 0.500x), but
          completely different pictures. The last two sets have r = 0 despite perfect dependence. <strong>Click a point</strong> to drop it from the
          calculations. Always plot your data.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Dataset"
            value={which}
            onChange={(v) => {
              setWhich(v);
              setDropped([]);
            }}
            size="sm"
            options={[
              { value: "I", label: "I" },
              { value: "II", label: "II" },
              { value: "III", label: "III" },
              { value: "IV", label: "IV" },
              { value: "parabola", label: "Parabola" },
              { value: "circle", label: "Circle" },
            ]}
          />
          <Readouts cols={5}>
            <Readout label="x̄ · ȳ" value={`${fmt(mean(xs), 2)} · ${fmt(mean(ys), 2)}`} />
            <Readout label="s²ₓ · s²ᵧ" value={`${fmt(vx, 2)} · ${fmt(variance(ys, 1), 2)}`} />
            <Readout label="Pearson r" value={showR(r, 3)} color={C.blue} />
            <Readout label="Spearman ρ" value={showR(rs, 3)} color={C.orange} sub="rank correlation" />
            <Readout label="Fitted line" value={fitOk ? `${fmt(fit.intercept, 2)} + ${fmt(fit.slope, 3)}x` : "undefined"} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {SET_TEXT[which]}
        {dropped.length > 0 && ` With ${dropped.length} point${dropped.length > 1 ? "s" : ""} dropped: r = ${showR(r, 3)}${Number.isFinite(r) ? "" : " (x no longer varies)"}.`}
      </Narration>
      <div className="mt-3">
        <Plot x={[2, 20]} y={[2, 14]} height={360} xLabel="x" yLabel="y" ariaLabel="Scatter plot of the selected dataset with its regression line">
          {(s) => (
            <>
              {fitOk && <FnPath s={s} f={(x) => fit.intercept + fit.slope * x} color={C.blue} width={2.25} />}
              {shown.map(([x, y], i) => {
                const off = dropped.includes(i);
                return (
                  <circle
                    key={i}
                    cx={s.x(x)}
                    cy={s.y(y)}
                    r={7}
                    fill={off ? "#fff" : C.ink}
                    fillOpacity={off ? 1 : 0.85}
                    stroke={off ? C.faint : "#fff"}
                    strokeWidth={off ? 2 : 1.5}
                    strokeDasharray={off ? "3 2" : undefined}
                    style={{ cursor: "pointer" }}
                    onPointerDown={() => toggle(i)}
                  >
                    <title>{off ? "Click to restore this point" : "Click to drop this point"}</title>
                  </circle>
                );
              })}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Data (click to drop)", color: C.ink, shape: "dot" },
          { label: "Least-squares line", color: C.blue },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Covariance matrix ellipse and Var(X ± Y).
// ------------------------------------------------------------------

const ELL_N = 300;
const BASE: Pt[] = (() => {
  const rng = mulberry32(5);
  return Array.from({ length: ELL_N }, () => [randn(rng), randn(rng)] as Pt);
})();

export function CovarianceEllipse() {
  const [sx, setSx] = useState(1.5);
  const [sy, setSy] = useState(1);
  const [rho, setRho] = useState(0.6);
  const [op, setOp] = useState<"sum" | "diff">("sum");

  const k = Math.sqrt(1 - rho * rho);
  const pts = BASE.map(([a, b]) => [sx * a, sy * (rho * a + k * b)] as Pt);
  const cov = rho * sx * sy;
  const sigma = mat2(sx * sx, cov, cov, sy * sy);
  const eig = eigSym2(sigma);
  const sign = op === "sum" ? 1 : -1;
  const varTheory = sx * sx + sy * sy + 2 * sign * cov;

  const vals = pts.map(([x, y]) => x + sign * y);
  const svx = variance(pts.map((p) => p[0]), 1);
  const svy = variance(pts.map((p) => p[1]), 1);
  const scov = sampleCov(pts);
  const svs = variance(vals, 1);

  const H = 10;
  const NB = 40;
  const counts = binCounts(vals, NB, -H, H);
  const bw = (2 * H) / NB;
  const ymax = niceMax(Math.max(normalPdf(0, 0, Math.sqrt(varTheory)) * 1.3, 0.15));

  const ellipse = (m: number) =>
    Array.from({ length: 121 }, (_, i) => {
      const t = (i / 120) * 2 * Math.PI;
      const a = m * Math.sqrt(Math.max(0, eig.values[0])) * Math.cos(t);
      const b = m * Math.sqrt(Math.max(0, eig.values[1])) * Math.sin(t);
      return [a * eig.vectors[0][0] + b * eig.vectors[1][0], a * eig.vectors[0][1] + b * eig.vectors[1][1]] as Pt;
    });
  const pc1: Pt = [Math.sqrt(eig.values[0]) * eig.vectors[0][0], Math.sqrt(eig.values[0]) * eig.vectors[0][1]];
  const pc2: Pt = [Math.sqrt(Math.max(0, eig.values[1])) * eig.vectors[1][0], Math.sqrt(Math.max(0, eig.values[1])) * eig.vectors[1][1]];
  const opName = op === "sum" ? "X + Y" : "X − Y";

  const narr = `Var(${opName}) = σx² + σy² ${sign > 0 ? "+" : "−"} 2·Cov = ${fmt(sx * sx, 2)} + ${fmt(sy * sy, 2)} ${sign > 0 ? "+" : "−"} ${fmt(2 * Math.abs(cov), 2)}${
    cov < 0 ? " (Cov is negative)" : ""
  } → ${fmt(varTheory, 2)}. ${
    sign * cov > 0.05
      ? `The cloud is stretched along the ${opName} direction, so the two variables reinforce each other and ${opName} varies more than with independence.`
      : sign * cov < -0.05
        ? `The cloud runs across the ${opName} direction, so deviations cancel: ${opName} varies less than either variable would add up to independently. That is hedging and diversification.`
        : "With no covariance, variances simply add."
  }`;

  return (
    <Figure
      title="The covariance matrix as an ellipse, and the variance of a sum"
      caption={
        <>
          Left: 300 draws with the covariance matrix Σ shown below, its 1σ and 2σ ellipses, and the principal axes (eigenvectors of Σ scaled by √eigenvalue:
          the directions PCA would find). Right: the distribution of {opName}, whose variance is exactly the formula on the right, for the population and
          (with the same n − 1 convention) for the sample too.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="σ of X" value={sx} min={0.4} max={2} step={0.05} onChange={setSx} format={(v) => fmt(v, 2)} />
            <Slider label="σ of Y" value={sy} min={0.4} max={2} step={0.05} onChange={setSy} format={(v) => fmt(v, 2)} />
            <Slider label="Correlation ρ" value={rho} min={-0.95} max={0.95} step={0.05} onChange={setRho} format={(v) => signed(v, 2)} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-6">
            <MatrixView
              data={[
                [sx * sx, cov],
                [cov, sy * sy],
              ]}
              label="Σ = [[σx², ρσxσy], [ρσxσy, σy²]]"
              cellStyle={(i, j) => (i !== j ? { bg: diverging(clamp(cov / 2, -1, 1)) } : undefined)}
            />
            <Segmented
              label="Combine"
              value={op}
              onChange={setOp}
              options={[
                { value: "sum", label: "X + Y" },
                { value: "diff", label: "X − Y" },
              ]}
            />
          </div>
          <Readouts cols={5}>
            <Readout label="s²ₓ" value={fmt(svx, 2)} sub={`theory ${fmt(sx * sx, 2)}`} />
            <Readout label="s²ᵧ" value={fmt(svy, 2)} sub={`theory ${fmt(sy * sy, 2)}`} />
            <Readout label={sign > 0 ? "+2·Cov" : "−2·Cov"} value={signed(2 * sign * scov, 2)} sub={`theory ${signed(2 * sign * cov, 2)}`} />
            <Readout label={`Sum of the three`} value={fmt(svx + svy + 2 * sign * scov, 3)} color={C.orange} />
            <Readout label={`Sample Var(${opName})`} value={fmt(svs, 3)} color={C.orange} sub="identical, always" />
          </Readouts>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[-6, 6]} y={[-6, 6]} equal width={420} height={380} axes="origin" xTicks={[-4, -2, 2, 4]} yTicks={[-4, -2, 2, 4]} xLabel="X" yLabel="Y" ariaLabel="Scatter with covariance ellipses and principal axes">
          {(s) => (
            <>
              <FnPath s={s} f={(x) => sign * x} color={C.orange} width={1.5} dash="6 5" />
              {pts.map(([x, y], i) => (
                <circle key={i} cx={s.x(x)} cy={s.y(y)} r={2.6} fill={C.blue} fillOpacity={0.45} />
              ))}
              <Polyline s={s} points={ellipse(2)} color={C.ink} width={1.25} dash="5 4" closed />
              <Polyline s={s} points={ellipse(1)} color={C.ink} width={2} closed fill={C.aqua} fillOpacity={0.12} />
              <Arrow s={s} to={pc1} color={C.aqua} width={3} label="PC1" />
              <Arrow s={s} to={pc2} color={C.violet} width={3} label="PC2" />
            </>
          )}
        </Plot>
        <Plot x={[-H, H]} y={[0, ymax]} width={420} height={380} xLabel={opName} yLabel="density" ariaLabel={`Histogram of ${opName}`}>
          {(s) => (
            <>
              <Bars s={s} data={counts.map((c, i) => ({ x0: -H + i * bw, x1: -H + (i + 1) * bw, y: c / (ELL_N * bw) }))} color={C.orange} opacity={0.45} />
              <FnPath s={s} f={(x) => normalPdf(x, 0, Math.sqrt(varTheory))} color={C.orange} width={2.5} />
              <Label s={s} x={H * 0.95} y={ymax * 0.9} anchor="end" color={C.ink} size={12} weight={700}>
                SD of {opName} = {fmt(Math.sqrt(varTheory), 2)}
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Draws (X, Y)", color: C.blue, shape: "dot" },
          { label: "1σ ellipse (solid) and 2σ ellipse (dashed)", color: C.ink },
          { label: "Principal axes", color: C.aqua },
          { label: `${opName} direction and its distribution`, color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}
