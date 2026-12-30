"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { Area, Dot, FnPath, Label, Legend, Plot, Rect, Seg, eventToData, Polyline, HLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C, seq } from "@/components/viz/colors";
import { linearFit, mean } from "@/lib/stats";
import { eigSym2, mat2 } from "@/lib/linalg";
import { mulberry32, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";

type Pt = [number, number];

function makeData(seed: number, n = 12): Pt[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = 0.35 + (3.8 * (i + rng() * 0.8)) / n;
    return [x, 1.1 + 0.75 * x + randn(rng, 0, 0.42)] as Pt;
  });
}

const DATA = makeData(11);

const mse = (pts: readonly Pt[], w: number, b: number) => mean(pts.map(([x, y]) => (y - (w * x + b)) ** 2));

function fitOf(pts: readonly Pt[]) {
  return linearFit(
    pts.map((p) => p[0]),
    pts.map((p) => p[1]),
  );
}

// ------------------------------------------------------------------
// 1. Beat least squares: drag the line, errors drawn as real squares.
// ------------------------------------------------------------------

const XA = 0.3;
const XB = 4.2;

export function FitByHand() {
  const best = useMemo(() => fitOf(DATA), []);
  const [ya, setYa] = useState(3.2);
  const [yb, setYb] = useState(2.6);
  const [squares, setSquares] = useState(true);
  const [showBest, setShowBest] = useState(false);
  const [snapping, setSnapping] = useState(false);

  const w = (yb - ya) / (XB - XA);
  const b = ya - w * XA;
  const yours = mse(DATA, w, b);
  const optimal = mse(DATA, best.slope, best.intercept);
  const ratio = optimal / yours;

  const targetA = best.intercept + best.slope * XA;
  const targetB = best.intercept + best.slope * XB;
  useAnimationFrame(snapping, (dt) => {
    const k = 1 - Math.exp(-dt * 7);
    const na = ya + (targetA - ya) * k;
    const nb = yb + (targetB - yb) * k;
    setYa(na);
    setYb(nb);
    if (Math.abs(na - targetA) < 0.002 && Math.abs(nb - targetB) < 0.002) setSnapping(false);
  });

  const verdict =
    ratio > 0.995
      ? "That is the best line. No other straight line has a smaller total area of squares."
      : ratio > 0.95
        ? "Within 5% of the best possible score. Can you squeeze out the last bit?"
        : ratio > 0.75
          ? "Getting close. Shrink the biggest squares first: they make up most of the total."
          : "Drag the two round handles to move the line. Your goal: make the orange squares as small as possible in total.";

  return (
    <Figure
      title="Game: find the best line yourself"
      caption={
        <>
          Each orange square sits on one miss, so its <strong>area is the squared miss</strong>. The MSE is the average area. A miss twice as long
          makes a square four times as big, which is why one far point pulls the line so hard.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={3}>
            <Readout label="Your MSE" value={fmt(yours, 3)} color={C.orange} />
            <Readout label="Best possible" value={fmt(optimal, 3)} color={C.blue} />
            <Readout label="Your score" value={`${Math.round(ratio * 100)} / 100`} sub="100 = best possible" />
          </Readouts>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
            <div className="h-full rounded-full bg-gradient-to-r from-orange-400 to-emerald-500 transition-[width] duration-150" style={{ width: `${ratio * 100}%` }} />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Show squared errors" checked={squares} onChange={setSquares} />
            <Toggle label="Show best line" checked={showBest} onChange={setShowBest} />
            <div className="flex-1" />
            <Button
              onClick={() => {
                setYa(3.2);
                setYb(2.6);
                setSnapping(false);
              }}
              variant="ghost"
            >
              Reset
            </Button>
            <Button onClick={() => setSnapping(true)} variant="primary">
              Snap to best fit
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{verdict}</Narration>
      <div className="mt-3">
        <Plot x={[0, 4.6]} y={[0, 5]} equal height={400} xLabel="x" yLabel="y" ariaLabel="Scatter plot with a movable line and squared-error squares">
          {(s) => (
            <>
              {squares &&
                DATA.map(([x, y], i) => {
                  const yhat = w * x + b;
                  const r = y - yhat;
                  return (
                    <Rect key={i} s={s} x0={x} x1={x + Math.abs(r)} y0={y} y1={yhat} fill={C.orange} opacity={0.18} stroke={C.orange} strokeWidth={1} />
                  );
                })}
              {DATA.map(([x, y], i) => (
                <Seg key={`r${i}`} s={s} x1={x} y1={y} x2={x} y2={w * x + b} color={C.orange} width={1.5} />
              ))}
              {showBest && <FnPath s={s} f={(x) => best.slope * x + best.intercept} color={C.blue} dash="6 5" width={2} />}
              <FnPath s={s} f={(x) => w * x + b} color={C.ink} width={2.5} />
              {DATA.map(([x, y], i) => (
                <Dot key={`d${i}`} s={s} x={x} y={y} r={5} color={C.blue} />
              ))}
              <DragPoint s={s} x={XA} y={ya} lock="x" label="Left end of the line" color={C.ink} onChange={(_, v) => {
                  setSnapping(false);
                  setYa(v);
                }} />
              <DragPoint s={s} x={XB} y={yb} lock="x" label="Right end of the line" color={C.ink} onChange={(_, v) => {
                  setSnapping(false);
                  setYb(v);
                }} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Data", color: C.blue, shape: "dot" },
          { label: "Your line", color: C.ink },
          { label: "Least-squares line", color: C.blue, dash: true },
          { label: "Squared error", color: C.orange, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Drag the data: the OLS line responds instantly.
// ------------------------------------------------------------------

export function DragTheData() {
  const [pts, setPts] = useState<Pt[]>(() => makeData(5, 9));
  const fit = fitOf(pts);
  const xbar = mean(pts.map((p) => p[0]));
  const ybar = mean(pts.map((p) => p[1]));

  function addAt(e: MouseEvent<SVGRectElement>, s: Parameters<typeof eventToData>[1]) {
    if (pts.length >= 25) return;
    const [x, y] = eventToData(e, s);
    setPts([...pts, [x, y]]);
  }

  return (
    <Figure
      title="Drag the data, watch the fit"
      caption={
        <>
          Drag any point, or <strong>click empty space to add one</strong>. Notice two things. The best line always passes through the point
          of averages (x̄, ȳ). And one point far out to the side (high <em>leverage</em>) can swing the whole line.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Slope w" value={fmt(fit.slope, 3)} />
            <Readout label="Intercept b" value={fmt(fit.intercept, 3)} />
            <Readout label="R²" value={fmt(fit.r2, 3)} sub="share of the spread explained" />
            <Readout label="Points" value={pts.length} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPts([...pts, [4.6, 0.4]])} disabled={pts.length >= 25}>
              Add a high-leverage outlier
            </Button>
            <Button onClick={() => setPts([...pts, [2.2, 5.6]])} disabled={pts.length >= 25}>
              Add a mid-x outlier
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setPts(makeData(5, 9))} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Plot x={[0, 5]} y={[0, 6]} height={380} xLabel="x" yLabel="y" ariaLabel="Draggable scatter points with a live least-squares line">
        {(s) => (
          <>
            <rect
              x={s.left}
              y={s.top}
              width={s.right - s.left}
              height={s.bottom - s.top}
              fill="transparent"
              style={{ cursor: "crosshair" }}
              onClick={(e) => addAt(e, s)}
            />
            {pts.map(([x, y], i) => (
              <Seg key={`r${i}`} s={s} x1={x} y1={y} x2={x} y2={fit.slope * x + fit.intercept} color={C.orange} dash="3 3" width={1.5} />
            ))}
            <FnPath s={s} f={(x) => fit.slope * x + fit.intercept} color={C.ink} width={2.5} />
            <Dot s={s} x={xbar} y={ybar} r={6} color={C.yellow} stroke={C.ink} />
            <Label s={s} x={xbar} y={ybar} dx={10} dy={-8} color={C.text}>
              (x̄, ȳ)
            </Label>
            {pts.map(([x, y], i) => (
              <DragPoint
                key={i}
                s={s}
                x={x}
                y={y}
                r={6}
                label={`Data point ${i + 1}`}
                color={C.blue}
                onChange={(nx, ny) => setPts(pts.map((p, j) => (j === i ? [nx, ny] : p)))}
              />
            ))}
          </>
        )}
      </Plot>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Gradient descent on the loss surface.
// ------------------------------------------------------------------

const GD_DATA = DATA;
const GD_N = GD_DATA.length;
const SX = GD_DATA.reduce((a, p) => a + p[0], 0);
const SXX = GD_DATA.reduce((a, p) => a + p[0] * p[0], 0);
const GD_BEST = fitOf(GD_DATA);
const GD_MIN = mse(GD_DATA, GD_BEST.slope, GD_BEST.intercept);
// MSE(θ) = MSE* + (θ-θ*)ᵀ A (θ-θ*), with A = (1/n)[[Σx², Σx], [Σx, n]].
const A = mat2(SXX / GD_N, SX / GD_N, SX / GD_N, 1);
const EIG = eigSym2(A);
const LR_LIMIT = 1 / EIG.values[0]; // GD on MSE diverges when lr > 2 / λmax(H) = 1 / λmax(A).

function grad(w: number, b: number): [number, number] {
  let gw = 0;
  let gb = 0;
  for (const [x, y] of GD_DATA) {
    const r = w * x + b - y;
    gw += (2 / GD_N) * r * x;
    gb += (2 / GD_N) * r;
  }
  return [gw, gb];
}

const W_RANGE: [number, number] = [-1.2, 2.6];
const B_RANGE: [number, number] = [-2.2, 5.2];
const START: Pt = [-0.8, 4.4];

export function GradientDescentLab() {
  const [lr, setLr] = useState(0.1);
  const [path, setPath] = useState<Pt[]>([START]);
  const [playing, setPlaying] = useState(false);

  const cur = path[path.length - 1];
  const loss = mse(GD_DATA, cur[0], cur[1]);
  const diverged = !Number.isFinite(loss) || Math.abs(cur[0]) > 1e3 || Math.abs(cur[1]) > 1e3;
  const converged = loss - GD_MIN < 1e-5;
  const done = diverged || converged || path.length > 400;

  function step() {
    if (done) {
      setPlaying(false);
      return;
    }
    const [gw, gb] = grad(cur[0], cur[1]);
    setPath([...path, [cur[0] - lr * gw, cur[1] - lr * gb]]);
  }
  useInterval(playing && !done, 110, step);

  function restart(from: Pt = START) {
    setPath([from]);
    setPlaying(false);
  }

  // Background heat + contour ellipses (exact level sets of a quadratic).
  const levels = [0.05, 0.15, 0.4, 1, 2.2, 4.5, 9];
  const heat = useMemo(() => {
    const cells: { w: number; b: number; v: number }[] = [];
    const nw = 38;
    const nb = 30;
    for (let i = 0; i < nw; i++)
      for (let j = 0; j < nb; j++) {
        const w = W_RANGE[0] + ((i + 0.5) * (W_RANGE[1] - W_RANGE[0])) / nw;
        const b = B_RANGE[0] + ((j + 0.5) * (B_RANGE[1] - B_RANGE[0])) / nb;
        cells.push({ w, b, v: Math.log1p(mse(GD_DATA, w, b) - GD_MIN) });
      }
    return { cells, dw: (W_RANGE[1] - W_RANGE[0]) / nw, db: (B_RANGE[1] - B_RANGE[0]) / nb, max: Math.log1p(30) };
  }, []);

  const status = diverged
    ? `It blew up (it “diverged”). With a learning rate of ${fmt(lr, 3)}, each step jumps right across the valley and lands higher than before, so the error explodes. Lower it below ≈ ${fmt(LR_LIMIT, 3)}.`
    : converged
      ? `Arrived in ${path.length - 1} steps at w = ${fmt(cur[0], 3)}, b = ${fmt(cur[1], 3)}: the same line that the direct recipe gives.`
      : path.length === 1
        ? "Press Play. Each step moves (w, b) a little way downhill, straight across the rings. Click anywhere on the map to start from there."
        : `Step ${path.length - 1}: error ${fmt(loss, 4)}. The valley is long and narrow, so the path drops in fast and then creeps along the floor.`;

  return (
    <Figure
      title="Walk downhill on the error map"
      caption={
        <>
          Left: a map where every spot is one line, that is, one pair (w, b). Darker means a worse score, and each ring joins lines with the same
          score. Right: the line for the spot you are standing on. Try a tiny learning rate (a slow crawl), a medium one (smooth), one just under{" "}
          {fmt(LR_LIMIT, 3)} (zig-zag), and anything above it (it blows up).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Learning rate η" value={lr} min={0.005} max={0.2} step={0.005} onChange={setLr} format={(v) => fmt(v, 3)} hint={`Blows up above ≈ ${fmt(LR_LIMIT, 3)}`} />
            <Readouts cols={3}>
              <Readout label="Step" value={path.length - 1} />
              <Readout label="Error (MSE)" value={diverged ? "∞" : fmt(loss, 3)} />
              <Readout label="Best possible" value={fmt(GD_MIN, 3)} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => restart()} variant="ghost">
              Reset
            </Button>
            <div className="flex-1" />
            <Button onClick={step} disabled={done}>
              Step
            </Button>
            <Button onClick={() => setPlaying(!playing)} variant="primary" disabled={done}>
              {playing && !done ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{status}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot
          x={W_RANGE}
          y={B_RANGE}
          width={420}
          height={360}
          xLabel="slope w"
          yLabel="intercept b"
          grid={false}
          ariaLabel="Loss surface contour map with the gradient descent path"
        >
          {(s) => (
            <>
              {heat.cells.map((c, i) => (
                <rect
                  key={i}
                  x={s.x(c.w - heat.dw / 2)}
                  y={s.y(c.b + heat.db / 2)}
                  width={heat.dw * s.kx + 0.6}
                  height={heat.db * s.ky + 0.6}
                  fill={seq(Math.min(1, c.v / heat.max) * 0.85)}
                />
              ))}
              <rect
                x={s.left}
                y={s.top}
                width={s.right - s.left}
                height={s.bottom - s.top}
                fill="transparent"
                style={{ cursor: "crosshair" }}
                onClick={(e) => restart(eventToData(e, s) as Pt)}
              />
              {levels.map((L) => (
                <Polyline
                  key={L}
                  s={s}
                  color="#ffffff"
                  width={1.2}
                  opacity={0.85}
                  points={Array.from({ length: 121 }, (_, k) => {
                    const t = (k / 120) * 2 * Math.PI;
                    const a1 = Math.sqrt(L / EIG.values[0]) * Math.cos(t);
                    const a2 = Math.sqrt(L / EIG.values[1]) * Math.sin(t);
                    return [
                      GD_BEST.slope + a1 * EIG.vectors[0][0] + a2 * EIG.vectors[1][0],
                      GD_BEST.intercept + a1 * EIG.vectors[0][1] + a2 * EIG.vectors[1][1],
                    ] as Pt;
                  })}
                />
              ))}
              <Polyline s={s} points={path} color={C.orange} width={2} />
              {path.map(([w, b], i) => (
                <circle key={i} cx={s.x(w)} cy={s.y(b)} r={i === path.length - 1 ? 6 : 3} fill={i === path.length - 1 ? C.orange : "#fff"} stroke={C.orange} strokeWidth={1.5} />
              ))}
              <path
                d={`M${s.x(GD_BEST.slope) - 7},${s.y(GD_BEST.intercept)}h14M${s.x(GD_BEST.slope)},${s.y(GD_BEST.intercept) - 7}v14`}
                stroke={C.ink}
                strokeWidth={2.5}
              />
            </>
          )}
        </Plot>
        <Plot x={[0, 4.6]} y={[0, 5.5]} width={420} height={360} xLabel="x" yLabel="y" ariaLabel="Data with the line for the current gradient descent step">
          {(s) => (
            <>
              <FnPath s={s} f={(x) => GD_BEST.slope * x + GD_BEST.intercept} color={C.faint} dash="5 5" width={1.75} />
              {!diverged && <FnPath s={s} f={(x) => cur[0] * x + cur[1]} color={C.orange} width={2.75} />}
              {GD_DATA.map(([x, y], i) => (
                <Dot key={i} s={s} x={x} y={y} color={C.blue} />
              ))}
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Residual diagnostics.
// ------------------------------------------------------------------

type Scenario = "linear" | "curved" | "funnel" | "outlier";

function scenarioData(sc: Scenario): Pt[] {
  const rng = mulberry32(3);
  const xs = Array.from({ length: 40 }, (_, i) => 0.2 + (4.6 * i) / 39);
  return xs.map((x) => {
    switch (sc) {
      case "linear":
        return [x, 1 + 0.8 * x + randn(rng, 0, 0.35)] as Pt;
      case "curved":
        return [x, 0.6 + 0.28 * (x - 0.8) ** 2 + randn(rng, 0, 0.22)] as Pt;
      case "funnel":
        return [x, 1 + 0.8 * x + randn(rng, 0, 0.08 + 0.22 * x)] as Pt;
      default:
        return [x, x > 4.5 ? 0.5 : 1 + 0.8 * x + randn(rng, 0, 0.3)] as Pt;
    }
  });
}

const SCENARIO_TEXT: Record<Scenario, string> = {
  linear: "Healthy. The misses look like random dust around zero, with the same spread everywhere. The line has captured the pattern.",
  curved: "The misses form a U. The true pattern is curved, so the straight line is wrong in the same places every time. Fix: add an input such as x² (polynomial regression), or transform a variable.",
  funnel: "The misses grow as the prediction grows. The formal name is heteroscedasticity. The line is still right on average, but its p-values and intervals are wrong. Fix: predict log y, use robust standard errors, or use weighted least squares.",
  outlier: "One point with a huge miss, far out to the right (high leverage), drags the line toward itself. Check the data first. If the point is real, use a loss that cares less about big misses (Huber or MAE).",
};

export function ResidualDiagnostics() {
  const [sc, setSc] = useState<Scenario>("curved");
  const pts = useMemo(() => scenarioData(sc), [sc]);
  const fit = fitOf(pts);
  const res = pts.map(([x, y]) => [fit.slope * x + fit.intercept, y - (fit.slope * x + fit.intercept)] as Pt);
  const fx = res.map((r) => r[0]);
  const lo = Math.min(...fx) - 0.3;
  const hi = Math.max(...fx) + 0.3;
  const rmax = Math.max(1.2, ...res.map((r) => Math.abs(r[1]))) * 1.15;

  return (
    <Figure
      title="Read the residual plot"
      caption="Left: the data and the line. Right: only the misses. If you can see any pattern on the right, there is something the line has not learned."
      controls={
        <Segmented
          label="Dataset"
          value={sc}
          onChange={setSc}
          options={[
            { value: "linear", label: "Truly linear" },
            { value: "curved", label: "Curved" },
            { value: "funnel", label: "Funnel" },
            { value: "outlier", label: "Outlier" },
          ]}
        />
      }
    >
      <Narration>{SCENARIO_TEXT[sc]}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[0, 5]} y={[0, 6.5]} width={420} height={320} xLabel="x" yLabel="y" ariaLabel="Data and fitted line">
          {(s) => (
            <>
              <FnPath s={s} f={(x) => fit.slope * x + fit.intercept} color={C.ink} width={2.25} />
              {pts.map(([x, y], i) => (
                <Dot key={i} s={s} x={x} y={y} r={4} color={C.blue} />
              ))}
            </>
          )}
        </Plot>
        <Plot x={[lo, hi]} y={[-rmax, rmax]} width={420} height={320} xLabel="fitted value ŷ" yLabel="residual y − ŷ" ariaLabel="Residuals versus fitted values">
          {(s) => (
            <>
              <Area s={s} f={() => rmax * 0.12} base={-rmax * 0.12} color={C.aqua} opacity={0.08} />
              <HLine s={s} y={0} color={C.ink} dash="" width={1.25} />
              {res.map(([f, r], i) => (
                <Dot key={i} s={s} x={f} y={r} r={4} color={Math.abs(r) > rmax * 0.6 ? C.red : C.orange} />
              ))}
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}
