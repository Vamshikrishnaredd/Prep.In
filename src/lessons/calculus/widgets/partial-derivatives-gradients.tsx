"use client";

import { useMemo, useState } from "react";
import { Arrow, Dot, FnPath, Label, Legend, Plot, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { C } from "@/components/viz/colors";
import { clamp } from "@/lib/stats";
import { mulberry32, newSeed } from "@/lib/rng";
import { fmt } from "@/lib/format";
import {
  buildLayers,
  ContourLayers,
  contourPath,
  DataLayer,
  equalDomains,
  grad2,
  HaloArrow,
  heatColor,
  quiverPaths,
  screenTip,
  signedHeat,
  wrapAngle,
  type Pt,
} from "./_shared";
import { SURFACE_KEYS, SURFACES, surfaceNorm, type Surface, type SurfaceKey } from "./_surfaces";

const MAP_W = 460;
const MAP_H = 420;

function useSurfaceLayers(S: Surface) {
  return useMemo(() => {
    const dom = equalDomains(S.x, S.y, MAP_W, MAP_H);
    const layers = buildLayers(S.f, dom.x, dom.y, { levels: S.levels, nx: 84, bands: 18, norm: surfaceNorm(S), color: S.signed ? signedHeat : heatColor });
    return { dom, layers };
  }, [S]);
}

/** Pixel length for a gradient arrow: grows with |∇f| but saturates. */
function arrowPx(S: Surface, g: number) {
  return 16 + 96 * Math.tanh(g / S.gscale);
}

const surfaceOptions = SURFACE_KEYS.map((k) => ({ value: k, label: SURFACES[k].label }));

// ------------------------------------------------------------------
// 1. Contours, gradient and the two slices.
// ------------------------------------------------------------------

export function GradientExplorer() {
  const [key, setKey] = useState<SurfaceKey>("hills");
  const [p, setP] = useState<Pt>([-0.2, 1.3]);
  const [quiver, setQuiver] = useState(false);
  const S: Surface = SURFACES[key];
  const { dom, layers } = useSurfaceLayers(S);
  const fP = S.f(p[0], p[1]);
  const [gx, gy] = S.grad(p[0], p[1]);
  const gnorm = Math.hypot(gx, gy);
  const num = grad2(S.f, p[0], p[1]);
  const levelPath = contourPath(layers.grid, fP);

  const msg =
    gnorm < 0.03
      ? `|∇f| ≈ 0 at (${fmt(p[0], 2)}, ${fmt(p[1], 2)}): a critical point. Both slices are flat here; it could be a peak, a pit or a saddle.`
      : `∂f/∂x = ${fmt(gx, 3)} is the slope of the blue slice; ∂f/∂y = ${fmt(gy, 3)} is the slope of the orange slice. Stack them into ∇f = (${fmt(gx, 2)}, ${fmt(gy, 2)}): it points uphill, at right angles to the contour through the point.`;

  return (
    <Figure
      title="Partial derivatives, the gradient and the contour map"
      caption={
        <>
          Drag the point. Darker means higher. The blue dashed line holds y fixed and the orange one holds x fixed; their profiles on the right are
          ordinary 1D functions whose slopes are the partial derivatives. The gradient (dark arrow) is built from those two slopes and is always
          perpendicular to the contour through the point (bold line).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented label="Surface f(x, y)" value={key} onChange={setKey} options={surfaceOptions} />
            <div className="flex items-end justify-end">
              <Toggle label="Show gradient field" checked={quiver} onChange={setQuiver} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="f(x, y)" value={fmt(fP, 3)} />
            <Readout label="∂f/∂x" value={fmt(gx, 3)} color={C.blue} sub={`numeric ${fmt(num[0], 3)}`} />
            <Readout label="∂f/∂y" value={fmt(gy, 3)} color={C.orange} sub={`numeric ${fmt(num[1], 3)}`} />
            <Readout label="|∇f|" value={fmt(gnorm, 3)} sub="steepest slope" />
          </Readouts>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Plot x={dom.x} y={dom.y} width={MAP_W} height={MAP_H} xLabel="x" yLabel="y" grid={false} ariaLabel={`Contour map of ${S.label} with gradient arrow`}>
          {(s) => {
            const L = arrowPx(S, gnorm);
            const tip = screenTip(s, p, [gx, gy], L);
            const c = gnorm > 1e-9 ? Math.hypot(tip[0] - p[0], tip[1] - p[1]) / gnorm : 0;
            const tan = screenTip(s, p, [-gy, gx], 46);
            const q = quiver ? quiverPaths(s, S.grad, 15, 13, 15) : null;
            return (
              <>
                <ContourLayers s={s} layers={layers} />
                {q && (
                  <g opacity={0.6}>
                    <path d={q.shafts} stroke={C.ink} strokeWidth={1.2} fill="none" />
                    <path d={q.heads} fill={C.ink} />
                  </g>
                )}
                <DataLayer s={s}>
                  <path d={levelPath} fill="none" stroke={C.ink} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
                </DataLayer>
                <Seg s={s} x1={dom.x[0]} y1={p[1]} x2={dom.x[1]} y2={p[1]} color={C.blue} dash="6 4" width={1.75} />
                <Seg s={s} x1={p[0]} y1={dom.y[0]} x2={p[0]} y2={dom.y[1]} color={C.orange} dash="6 4" width={1.75} />
                {gnorm > 1e-6 && (
                  <>
                    <Seg s={s} x1={2 * p[0] - tan[0]} y1={2 * p[1] - tan[1]} x2={tan[0]} y2={tan[1]} color={C.ink} dash="2 3" width={1.5} />
                    <Arrow s={s} from={p} to={[p[0] + c * gx, p[1]]} color={C.blue} width={2.25} head={9} />
                    <Arrow s={s} from={[p[0] + c * gx, p[1]]} to={tip} color={C.orange} width={2.25} head={9} />
                    <HaloArrow s={s} from={p} to={tip} color={C.ink} label="∇f" />
                  </>
                )}
                <DragPoint
                  s={s}
                  x={p[0]}
                  y={p[1]}
                  color={C.violet}
                  label="Point (x, y)"
                  onChange={(nx, ny) => setP([clamp(nx, S.x[0], S.x[1]), clamp(ny, S.y[0], S.y[1])])}
                />
              </>
            );
          }}
        </Plot>
        <div className="space-y-2">
          <SlicePlot
            title={`Slice y = ${fmt(p[1], 2)}: f as a function of x`}
            color={C.blue}
            dom={dom.x}
            at={p[0]}
            f={(t) => S.f(t, p[1])}
            slope={gx}
            axis="x"
          />
          <SlicePlot
            title={`Slice x = ${fmt(p[0], 2)}: f as a function of y`}
            color={C.orange}
            dom={dom.y}
            at={p[1]}
            f={(t) => S.f(p[0], t)}
            slope={gy}
            axis="y"
          />
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "∂f/∂x component", color: C.blue },
          { label: "∂f/∂y component", color: C.orange },
          { label: "Gradient ∇f", color: C.ink },
          { label: "Contour through the point", color: C.ink, dash: false },
        ]}
      />
    </Figure>
  );
}

/** y-range that fits f over the domain, with padding and a minimum span. */
function autoRange(f: (t: number) => number, dom: Pt): Pt {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 80; i++) {
    const v = f(dom[0] + ((dom[1] - dom[0]) * i) / 80);
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const span = Math.max(hi - lo, 0.4);
  const mid = (hi + lo) / 2;
  return [mid - span * 0.62, mid + span * 0.62];
}

function SlicePlot({
  title,
  color,
  dom,
  at,
  f,
  slope,
  axis,
}: {
  title: string;
  color: string;
  dom: Pt;
  at: number;
  f: (t: number) => number;
  slope: number;
  axis: "x" | "y";
}) {
  const yr = autoRange(f, dom);
  const v = f(at);
  return (
    <div className="rounded-xl border border-zinc-200 p-2">
      <div className="px-1 text-[12px] font-medium" style={{ color }}>
        {title}
      </div>
      <Plot x={dom} y={yr} width={360} height={185} xLabel={axis} ariaLabel={title}>
        {(s) => {
          const t = 42 / Math.hypot(s.kx, slope * s.ky);
          return (
            <>
              <VLine s={s} x={at} color={C.faint} />
              <FnPath s={s} f={f} color={color} width={2.5} />
              <Seg s={s} x1={at - t} y1={v - slope * t} x2={at + t} y2={v + slope * t} color={C.ink} width={2.5} />
              <Dot s={s} x={at} y={v} r={5} color={color} stroke={C.ink} />
              <Label s={s} x={at} y={v} dx={8} dy={slope > 0 ? 16 : -10} size={11} color={C.ink}>
                {`slope ${fmt(slope, 2)}`}
              </Label>
            </>
          );
        }}
      </Plot>
    </div>
  );
}

// ------------------------------------------------------------------
// 2. Directional derivatives: a dial.
// ------------------------------------------------------------------

export function DirectionalDial() {
  const [key, setKey] = useState<SurfaceKey>("bowl");
  const [p, setP] = useState<Pt>([1.4, 0.9]);
  const [theta, setTheta] = useState(Math.PI * 0.85);
  const S: Surface = SURFACES[key];
  const { dom, layers } = useSurfaceLayers(S);
  const [gx, gy] = S.grad(p[0], p[1]);
  const gnorm = Math.hypot(gx, gy);
  const u: Pt = [Math.cos(theta), Math.sin(theta)];
  const Du = gx * u[0] + gy * u[1];
  const thetaG = Math.atan2(gy, gx);
  const angle = Math.abs(wrapAngle(theta - thetaG));
  const deg = (r: number) => ((r * 180) / Math.PI + 360) % 360;

  const msg =
    gnorm < 0.03
      ? "The gradient is zero here, so every direction is flat to first order."
      : angle < 0.06
        ? `u points along ∇f: the directional derivative reaches its maximum, |∇f| = ${fmt(gnorm, 3)}. No direction climbs faster.`
        : Math.abs(angle - Math.PI / 2) < 0.06
          ? "u is perpendicular to ∇f, i.e. tangent to the contour: f is not changing to first order (D_u f ≈ 0)."
          : angle > Math.PI - 0.06
            ? `u points along −∇f: steepest descent, D_u f = −|∇f| = ${fmt(-gnorm, 3)}. This is the direction gradient descent steps in.`
            : `D_u f = ∇f · u = |∇f| cos(angle) = ${fmt(gnorm, 3)} × cos ${fmt((angle * 180) / Math.PI, 0)}° = ${fmt(Du, 3)}. Turn the dial to find the largest value.`;

  return (
    <Figure
      title="Directional derivatives: which way is steepest?"
      caption={
        <>
          Drag the handle on the dial to choose a unit direction u (purple), and drag the point to move. The orange arrow is the projection of ∇f
          onto u, whose signed length is the directional derivative ∇f·u. Bottom left: D_u f for every direction, a cosine wave peaking exactly at the
          gradient direction. Bottom right: the profile of f along the line through the point in direction u; its slope at the point is D_u f.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented label="Surface f(x, y)" value={key} onChange={setKey} options={surfaceOptions} />
          <Readouts cols={4}>
            <Readout label="Direction θ" value={`${fmt(deg(theta), 0)}°`} color={C.violet} />
            <Readout label="D_u f = ∇f·u" value={fmt(Du, 3)} color={C.orange} />
            <Readout label="Max possible |∇f|" value={fmt(gnorm, 3)} sub={`at θ = ${fmt(deg(thetaG), 0)}°`} />
            <Readout label="Angle(u, ∇f)" value={`${fmt((angle * 180) / Math.PI, 0)}°`} />
          </Readouts>
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="sm" onClick={() => setTheta(thetaG)}>
              Steepest ascent (∇f)
            </Button>
            <Button size="sm" onClick={() => setTheta(thetaG + Math.PI / 2)}>
              Along the contour
            </Button>
            <Button size="sm" onClick={() => setTheta(thetaG + Math.PI)}>
              Steepest descent (−∇f)
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Plot x={dom.x} y={dom.y} width={MAP_W} height={MAP_H} xLabel="x" yLabel="y" grid={false} ariaLabel="Contour map with a direction dial">
          {(s) => {
            const R = 70;
            const handle = screenTip(s, p, u, R);
            const L = arrowPx(S, gnorm);
            const gtip = screenTip(s, p, [gx, gy], L);
            const c = gnorm > 1e-9 ? Math.hypot(gtip[0] - p[0], gtip[1] - p[1]) / gnorm : 0;
            const foot: Pt = [p[0] + c * Du * u[0], p[1] + c * Du * u[1]];
            return (
              <>
                <ContourLayers s={s} layers={layers} />
                <circle cx={s.x(p[0])} cy={s.y(p[1])} r={R} fill="#ffffff" fillOpacity={0.35} stroke={C.violet} strokeDasharray="3 4" strokeWidth={1.5} />
                {gnorm > 1e-6 && (
                  <>
                    <HaloArrow s={s} from={p} to={gtip} color={C.ink} label="∇f" width={2.5} />
                    <Seg s={s} x1={gtip[0]} y1={gtip[1]} x2={foot[0]} y2={foot[1]} color={C.ink} dash="3 3" width={1.25} />
                    <HaloArrow s={s} from={p} to={foot} color={C.orange} width={4} />
                  </>
                )}
                <Arrow s={s} from={p} to={handle} color={C.violet} width={2.5} head={10} label="u" labelOffset={[10, 4]} />
                <DragPoint
                  s={s}
                  x={p[0]}
                  y={p[1]}
                  r={6}
                  color={C.ink}
                  label="Point"
                  onChange={(nx, ny) => setP([clamp(nx, S.x[0], S.x[1]), clamp(ny, S.y[0], S.y[1])])}
                />
                <DragPoint
                  s={s}
                  x={handle[0]}
                  y={handle[1]}
                  r={7}
                  color={C.violet}
                  label="Direction handle"
                  step={0.15}
                  onChange={(nx, ny) => setTheta(Math.atan2(ny - p[1], nx - p[0]))}
                />
              </>
            );
          }}
        </Plot>
        <div className="space-y-2">
          <div className="rounded-xl border border-zinc-200 p-2">
            <div className="px-1 text-[12px] font-medium text-zinc-600">D_u f for every direction θ</div>
            <Plot
              x={[0, 360]}
              y={[-Math.max(0.5, gnorm) * 1.2, Math.max(0.5, gnorm) * 1.2]}
              width={360}
              height={185}
              xLabel="θ (degrees)"
              xTicks={[0, 90, 180, 270, 360]}
              axes="frame"
              ariaLabel="Directional derivative as a function of direction"
            >
              {(s) => (
                <>
                  <Seg s={s} x1={0} y1={0} x2={360} y2={0} color={C.axis} />
                  <FnPath s={s} f={(d) => gnorm * Math.cos((d * Math.PI) / 180 - thetaG)} color={C.orange} width={2.25} />
                  <VLine s={s} x={deg(thetaG)} color={C.ink} />
                  <Dot s={s} x={deg(theta)} y={Du} r={6} color={C.violet} />
                  <Label s={s} x={deg(thetaG)} y={gnorm * 1.2} dx={4} dy={12} size={10.5} color={C.ink}>
                    ∇f direction
                  </Label>
                </>
              )}
            </Plot>
          </div>
          <div className="rounded-xl border border-zinc-200 p-2">
            <div className="px-1 text-[12px] font-medium text-zinc-600">f along the line p + t·u</div>
            <Plot
              x={[-1.2, 1.2]}
              y={autoRange((t) => S.f(p[0] + t * u[0], p[1] + t * u[1]), [-1.2, 1.2])}
              width={360}
              height={185}
              xLabel="t"
              ariaLabel="Profile of f along direction u"
            >
              {(s) => {
                const f0 = S.f(p[0], p[1]);
                const t = 40 / Math.hypot(s.kx, Du * s.ky);
                return (
                  <>
                    <VLine s={s} x={0} color={C.faint} />
                    <FnPath s={s} f={(t2) => S.f(p[0] + t2 * u[0], p[1] + t2 * u[1])} color={C.violet} width={2.5} />
                    <Seg s={s} x1={-t} y1={f0 - Du * t} x2={t} y2={f0 + Du * t} color={C.orange} width={3} />
                    <Dot s={s} x={0} y={f0} r={5} color={C.ink} />
                  </>
                );
              }}
            </Plot>
          </div>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Gradient ∇f", color: C.ink },
          { label: "Unit direction u", color: C.violet },
          { label: "Projection: D_u f = ∇f·u", color: C.orange },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Game: guess the gradient.
// ------------------------------------------------------------------

type Round = { key: SurfaceKey; p: Pt };
const FIRST_ROUND: Round = { key: "hills", p: [0.2, -0.6] };

function randomRound(): Round {
  const rng = mulberry32(newSeed());
  for (let tries = 0; tries < 200; tries++) {
    const key = SURFACE_KEYS[Math.floor(rng() * SURFACE_KEYS.length)];
    const S: Surface = SURFACES[key];
    const x = S.x[0] + (0.12 + 0.76 * rng()) * (S.x[1] - S.x[0]);
    const y = S.y[0] + (0.12 + 0.76 * rng()) * (S.y[1] - S.y[0]);
    const g = S.grad(x, y);
    if (Math.hypot(g[0], g[1]) > 0.25 * S.gscale) return { key, p: [x, y] };
  }
  return FIRST_ROUND;
}

export function GuessTheGradient() {
  const [round, setRound] = useState<Round>(FIRST_ROUND);
  const [guess, setGuess] = useState(Math.PI / 2);
  const [revealed, setRevealed] = useState(false);
  const [errors, setErrors] = useState<number[]>([]);
  const S: Surface = SURFACES[round.key];
  const { dom, layers } = useSurfaceLayers(S);
  const p = round.p;
  const [gx, gy] = S.grad(p[0], p[1]);
  const thetaG = Math.atan2(gy, gx);
  const err = (Math.abs(wrapAngle(guess - thetaG)) * 180) / Math.PI;
  const points = (e: number) => Math.round(100 * Math.max(0, Math.cos((e * Math.PI) / 180)));
  const total = errors.reduce((a, e) => a + points(e), 0);
  const avg = errors.length ? errors.reduce((a, e) => a + e, 0) / errors.length : NaN;

  const msg = !revealed
    ? `Round ${errors.length + 1} on “${S.label}”. Drag the purple handle to point where f increases fastest from the black dot, then press Reveal. Clues: darker is higher, and the answer crosses the contours at right angles.`
    : err < 10
      ? `Excellent: only ${fmt(err, 0)}° off. ${points(err)} points.`
      : err < 35
        ? `Close: ${fmt(err, 0)}° off, ${points(err)} points. Check that your arrow crosses the contour lines at a right angle.`
        : `${fmt(err, 0)}° off, ${points(err)} points. The gradient points to higher values and is perpendicular to the contour through the point.`;

  return (
    <Figure
      title="Game: guess the gradient"
      caption={
        <>
          Reading gradients off a contour map is an interview favorite (and how you sanity-check an optimizer). Score = 100 × cos(angle error), so
          perpendicular-to-the-truth scores zero. Each new point lands on a random surface.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Rounds" value={errors.length} />
            <Readout label="Last error" value={revealed ? `${fmt(err, 0)}°` : "—"} />
            <Readout label="Average error" value={errors.length ? `${fmt(avg, 0)}°` : "—"} />
            <Readout label="Score" value={`${total} / ${errors.length * 100}`} color={C.orange} />
          </Readouts>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setErrors([]);
                setRound(FIRST_ROUND);
                setRevealed(false);
                setGuess(Math.PI / 2);
              }}
            >
              Restart
            </Button>
            <Button
              variant={revealed ? "primary" : "secondary"}
              onClick={() => {
                setRound(randomRound());
                setRevealed(false);
              }}
              disabled={!revealed}
            >
              Next point
            </Button>
            <Button
              variant={revealed ? "secondary" : "primary"}
              onClick={() => {
                setRevealed(true);
                setErrors([...errors, err]);
              }}
              disabled={revealed}
            >
              Reveal
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mx-auto mt-3 max-w-[34rem]">
        <Plot x={dom.x} y={dom.y} width={MAP_W} height={MAP_H} xLabel="x" yLabel="y" grid={false} ariaLabel="Contour map: guess the gradient direction">
          {(s) => {
            const handle = screenTip(s, p, [Math.cos(guess), Math.sin(guess)], 80);
            const truth = screenTip(s, p, [gx, gy], 80);
            return (
              <>
                <ContourLayers s={s} layers={layers} lineOpacity={0.5} />
                <circle cx={s.x(p[0])} cy={s.y(p[1])} r={80} fill="none" stroke={C.violet} strokeOpacity={0.4} strokeDasharray="3 4" />
                {revealed && <HaloArrow s={s} from={p} to={truth} color={C.aqua} label="∇f" width={3.5} />}
                <Arrow s={s} from={p} to={handle} color={C.violet} width={3} head={12} />
                <Dot s={s} x={p[0]} y={p[1]} r={6} color={C.ink} />
                {!revealed && (
                  <DragPoint s={s} x={handle[0]} y={handle[1]} color={C.violet} label="Your guess for the gradient direction" step={0.15} onChange={(nx, ny) => setGuess(Math.atan2(ny - p[1], nx - p[0]))} />
                )}
              </>
            );
          }}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Your guess", color: C.violet },
          { label: "True gradient", color: C.aqua },
        ]}
      />
    </Figure>
  );
}
