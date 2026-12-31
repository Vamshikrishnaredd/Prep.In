"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Arrow, Dot, FnPath, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { MatrixView } from "@/components/viz/matrix";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { I2, lerpMat2, mat2, mul2, mulVec, norm, type Mat2, type Vec2 } from "@/lib/linalg";
import { mulberry32, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { F_SHAPE, m2rows, RightAngle, Shape, SpanLine, usePlayhead } from "./_shared";
import { smooth, vecStr } from "./_math";

const RES = C.red;
const FIT = C.aqua;

// ------------------------------------------------------------------
// 1. The closest point on a line.
// ------------------------------------------------------------------

export function ClosestPointOnLine() {
  const [a, setA] = useState<Vec2>([3, 1]);
  const [b, setB] = useState<Vec2>([1.5, 2.5]);
  const [t, setT] = useState(1.1);
  const [snapping, setSnapping] = useState(false);
  const aa = a[0] * a[0] + a[1] * a[1];
  const tStar = aa > 1e-9 ? (a[0] * b[0] + a[1] * b[1]) / aa : 0;
  const p: Vec2 = [t * a[0], t * a[1]];
  const d2 = (b[0] - p[0]) ** 2 + (b[1] - p[1]) ** 2;
  const best = (b[0] - tStar * a[0]) ** 2 + (b[1] - tStar * a[1]) ** 2;
  const atBest = Math.abs(t - tStar) < 0.01;

  useAnimationFrame(snapping, (dt) => {
    const nt = t + (tStar - t) * (1 - Math.exp(-dt * 8));
    setT(Math.abs(nt - tStar) < 1e-4 ? tStar : nt);
    if (Math.abs(nt - tStar) < 1e-4) setSnapping(false);
  });

  const tRange: [number, number] = [Math.min(-0.5, tStar - 1.5), Math.max(2, tStar + 1.5)];
  return (
    <Figure
      title="Find the closest point on the line"
      caption={
        <>
          Slide the orange point along the line through <strong>a</strong>. On the right, watch the squared distance to <strong>b</strong>. It is smallest
          where the dashed gap meets the line at a right angle. Drag a and b too: w* = aᵀb / aᵀa always lands there.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setSnapping(true)}>
              Jump to the best w
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="your w" value={fmt(t, 3)} color={C.orange} />
            <Readout label="best w = aᵀb / aᵀa" value={fmt(tStar, 3)} sub={`${fmt(a[0] * b[0] + a[1] * b[1], 2)} / ${fmt(aa, 2)}`} />
            <Readout label="distance²" value={fmt(d2, 3)} color={atBest ? C.green : undefined} />
            <Readout label="gap · a" value={fmt((b[0] - p[0]) * a[0] + (b[1] - p[1]) * a[1], 3)} sub="0 = right angle" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {atBest
          ? `Closest point found: ${vecStr(p)}. The gap is at a right angle to a (their dot product is 0), so no other point on the line is closer. This is the projection.`
          : `Distance² is ${fmt(d2, 2)}, but it can be as low as ${fmt(best, 2)}. The gap is not at a right angle to the line yet.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[-3.5, 3.5]} y={[-3, 3.4]} equal axes="origin" width={400} height={380} ariaLabel="The closest point on a line to another point">
          {(s) => (
            <>
              <SpanLine s={s} d={a} color={C.blue} width={2} dash="" />
              <Seg s={s} x1={b[0]} y1={b[1]} x2={p[0]} y2={p[1]} color={atBest ? RES : C.muted} width={2} dash="5 4" />
              {atBest && <RightAngle s={s} at={p} d1={[-a[0], -a[1]]} d2={[b[0] - p[0], b[1] - p[1]]} size={0.22} color={RES} />}
              <Arrow s={s} to={a} color={C.blue} label="a" labelOffset={[6, 18]} />
              <Arrow s={s} to={b} color={C.ink} label="b" />
              <Dot s={s} x={tStar * a[0]} y={tStar * a[1]} r={4} color={C.green} />
              <DragPoint s={s} x={p[0]} y={p[1]} step={0.05} color={C.orange} label="Your point w·a on the line" onChange={(x, y) => { setSnapping(false); setT(aa > 1e-9 ? (x * a[0] + y * a[1]) / aa : 0); }} />
              <DragPoint s={s} x={a[0]} y={a[1]} step={0.1} r={6} color={C.blue} label="Direction a" onChange={(x, y) => Math.hypot(x, y) > 0.3 && setA([x, y])} />
              <DragPoint s={s} x={b[0]} y={b[1]} step={0.1} r={6} color={C.ink} label="Point b" onChange={(x, y) => setB([x, y])} />
            </>
          )}
        </Plot>
        <Plot x={tRange} y={[0, Math.max(4, best + 6)]} width={400} height={380} xLabel="w (position along the line)" yLabel="distance²" ariaLabel="Squared distance for each value of w">
          {(s) => (
            <>
              <FnPath s={s} f={(tt) => (b[0] - tt * a[0]) ** 2 + (b[1] - tt * a[1]) ** 2} color={C.blue} width={2.5} />
              <VLine s={s} x={tStar} color={C.green} />
              <Dot s={s} x={tStar} y={best} r={5} color={C.green} />
              <Dot s={s} x={t} y={d2} r={7} color={C.orange} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Regression as projection in R³ (rotatable).
// ------------------------------------------------------------------

type V3 = [number, number, number];
const ONES: V3 = [1, 1, 1];
const XS: V3 = [0, 1, 2];
const dot3 = (u: V3, v: V3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const add3 = (u: V3, v: V3): V3 => [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
const sc3 = (u: V3, k: number): V3 => [u[0] * k, u[1] * k, u[2] * k];
const sub3 = (u: V3, v: V3): V3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const norm3 = (u: V3) => Math.sqrt(dot3(u, u));

function fit3(y: V3) {
  const n = 3;
  const sx = XS[0] + XS[1] + XS[2];
  const sxx = dot3(XS, XS);
  const sy = y[0] + y[1] + y[2];
  const sxy = dot3(XS, y);
  const det = n * sxx - sx * sx;
  const b0 = (sxx * sy - sx * sxy) / det;
  const b1 = (n * sxy - sx * sy) / det;
  const yhat = add3(sc3(ONES, b0), sc3(XS, b1));
  return { b0, b1, yhat, e: sub3(y, yhat) };
}

function proj3(p: V3, yaw: number, pitch: number): Vec2 {
  const x1 = p[0] * Math.cos(yaw) - p[1] * Math.sin(yaw);
  const y1 = p[0] * Math.sin(yaw) + p[1] * Math.cos(yaw);
  return [x1, y1 * Math.sin(pitch) + p[2] * Math.cos(pitch)];
}

export function RegressionAsProjection() {
  const [y, setY] = useState<V3>([0.5, 2.5, 2]);
  const [yaw, setYaw] = useState(-2.3);
  const [pitch, setPitch] = useState(0.42);
  const [spin, setSpin] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const { b0, b1, yhat, e } = fit3(y);
  useAnimationFrame(spin, (dt) => setYaw((w) => w + dt * 0.5));

  const P = (p: V3) => proj3(p, yaw, pitch);
  const s0 = Math.min(0, b0) - 0.8;
  const s1 = Math.max(0, b0) + 0.8;
  const t0 = Math.min(0, b1) - 0.6;
  const t1 = Math.max(0, b1) + 0.6;
  const corner = (s: number, t: number) => P(add3(sc3(ONES, s), sc3(XS, t)));
  const eLen = norm3(e);
  const eU = eLen > 1e-9 ? sc3(e, 1 / eLen) : ([0, 0, 1] as V3);
  const inPlane = norm3(yhat) > 1e-6 ? sc3(yhat, -1 / norm3(yhat)) : sc3(ONES, -1 / Math.sqrt(3));
  const ra = 0.22;
  const rightAngle = [add3(yhat, sc3(eU, ra)), add3(add3(yhat, sc3(eU, ra)), sc3(inPlane, ra)), add3(yhat, sc3(inPlane, ra))].map(P);

  function onDown(ev: PointerEvent<SVGRectElement>) {
    ev.currentTarget.setPointerCapture(ev.pointerId);
    drag.current = { x: ev.clientX, y: ev.clientY };
    setGrabbing(true);
    setSpin(false);
  }
  function onMove(ev: PointerEvent<SVGRectElement>) {
    if (!drag.current) return;
    const dx = ev.clientX - drag.current.x;
    const dy = ev.clientY - drag.current.y;
    drag.current = { x: ev.clientX, y: ev.clientY };
    setYaw((w) => w - dx * 0.012);
    setPitch((p) => Math.max(-1.4, Math.min(1.4, p + dy * 0.012)));
  }
  function onUp() {
    drag.current = null;
    setGrabbing(false);
  }
  function onKey(ev: KeyboardEvent<SVGRectElement>) {
    const k: Record<string, [number, number]> = { ArrowLeft: [0.1, 0], ArrowRight: [-0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
    const mv = k[ev.key];
    if (!mv) return;
    ev.preventDefault();
    setYaw(yaw + mv[0]);
    setPitch(Math.max(-1.4, Math.min(1.4, pitch + mv[1])));
  }

  const axes: { v: V3; label: string }[] = [
    { v: [3.4, 0, 0], label: "pt 1" },
    { v: [0, 3.4, 0], label: "pt 2" },
    { v: [0, 0, 3.4], label: "pt 3" },
  ];

  return (
    <Figure
      title="Regression is a projection in 3-D"
      caption={
        <>
          Left: three data points and their best line. Right: the same data as <strong>arrows in 3-D</strong>, one axis per data point. All possible
          predictions β₀·<strong>1</strong> + β₁·<strong>x</strong> lie on the flat sheet made by the columns 1 and x. Least squares picks the point ŷ
          on it closest to y, so the gap e = y − ŷ is at a right angle to the sheet. Drag the data on the left. Drag the 3-D view (or use the arrow
          keys) to turn it.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <Toggle label="Auto-rotate" checked={spin} onChange={setSpin} />
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setY([0.5, 2.5, 2])}>
              Reset data
            </Button>
          </div>
          <Readouts cols={5}>
            <Readout label="start β₀, slope β₁" value={`${fmt(b0, 2)}, ${fmt(b1, 2)}`} />
            <Readout label="predictions ŷ" value={vecStr(yhat, 2)} color={FIT} />
            <Readout label="sum of sq. misses" value={fmt(eLen * eLen, 3)} color={RES} />
            <Readout label="e · 1" value={fmt(dot3(e, ONES), 6)} sub="misses add to 0" />
            <Readout label="e · x" value={fmt(dot3(e, XS), 6)} sub="right angle to x" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        The data y = {vecStr(y, 2)} drops onto the sheet at ŷ = {fmt(b0, 2)}·(1, 1, 1) + {fmt(b1, 2)}·(0, 1, 2). The misses e = {vecStr(e, 2)} have zero dot
        product with both columns. Written as Xᵀe = 0, that is the normal equations.
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <Plot x={[-0.5, 2.5]} y={[-1, 4]} width={300} height={380} xLabel="x" yLabel="y" xTicks={[0, 1, 2]} ariaLabel="Three data points with their best line">
          {(s) => (
            <>
              <FnPath s={s} f={(xx) => b0 + b1 * xx} color={FIT} width={2.5} />
              {XS.map((xv, i) => (
                <Seg key={`r${i}`} s={s} x1={xv} y1={y[i]} x2={xv} y2={yhat[i]} color={RES} width={2} dash="4 3" />
              ))}
              {XS.map((xv, i) => (
                <DragPoint
                  key={i}
                  s={s}
                  x={xv}
                  y={y[i]}
                  lock="x"
                  step={0.1}
                  color={C.ink}
                  label={`Data point ${i + 1}`}
                  onChange={(_, ny) => setY(y.map((v, j) => (j === i ? ny : v)) as V3)}
                />
              ))}
            </>
          )}
        </Plot>
        <Plot x={[-3.6, 3.6]} y={[-2.2, 4.6]} equal axes="none" grid={false} width={460} height={420} className="touch-pan-y" ariaLabel="3-D view of the data y dropping onto the sheet of all predictions">
          {(s) => (
            <>
              <rect
                x={s.left}
                y={s.top}
                width={s.right - s.left}
                height={s.bottom - s.top}
                fill="transparent"
                tabIndex={0}
                aria-label="Turn the 3-D view: drag, or use the arrow keys"
                style={{ cursor: grabbing ? "grabbing" : "grab", outline: "none" }}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={onKey}
              />
              <g pointerEvents="none">
                {axes.map((ax) => {
                  const q = P(ax.v);
                  return (
                    <g key={ax.label}>
                      <Seg s={s} x1={0} y1={0} x2={q[0]} y2={q[1]} color={C.faint} width={1.25} />
                      <Label s={s} x={q[0]} y={q[1]} dx={4} dy={-4} color={C.muted} size={11}>
                        {ax.label}
                      </Label>
                    </g>
                  );
                })}
                <Polyline s={s} points={[corner(s0, t0), corner(s1, t0), corner(s1, t1), corner(s0, t1)]} closed fill={FIT} fillOpacity={0.14} color={mix(FIT, "#ffffff", 0.3)} width={1.25} />
                {[0.25, 0.5, 0.75].map((f) => (
                  <g key={f}>
                    <Seg s={s} x1={corner(s0 + (s1 - s0) * f, t0)[0]} y1={corner(s0 + (s1 - s0) * f, t0)[1]} x2={corner(s0 + (s1 - s0) * f, t1)[0]} y2={corner(s0 + (s1 - s0) * f, t1)[1]} color={FIT} width={0.75} opacity={0.4} />
                    <Seg s={s} x1={corner(s0, t0 + (t1 - t0) * f)[0]} y1={corner(s0, t0 + (t1 - t0) * f)[1]} x2={corner(s1, t0 + (t1 - t0) * f)[0]} y2={corner(s1, t0 + (t1 - t0) * f)[1]} color={FIT} width={0.75} opacity={0.4} />
                  </g>
                ))}
                <Arrow s={s} from={P([0, 0, 0])} to={P(sc3(ONES, b0))} color={C.blue} width={1.5} dash="4 3" opacity={0.7} />
                <Arrow s={s} from={P(sc3(ONES, b0))} to={P(yhat)} color={C.orange} width={1.5} dash="4 3" opacity={0.7} />
                <Arrow s={s} to={P(ONES)} color={C.blue} width={3} label="1" />
                <Arrow s={s} to={P(XS)} color={C.orange} width={3} label="x" />
                <Arrow s={s} to={P(yhat)} color={FIT} width={3} label="ŷ" labelOffset={[8, 16]} />
                <Arrow s={s} to={P(y)} color={C.ink} width={3} label="y" />
                <Seg s={s} x1={P(yhat)[0]} y1={P(yhat)[1]} x2={P(y)[0]} y2={P(y)[1]} color={RES} width={2.5} dash="5 4" />
                <Label s={s} x={(P(yhat)[0] + P(y)[0]) / 2} y={(P(yhat)[1] + P(y)[1]) / 2} dx={8} color={RES} weight={700}>
                  e
                </Label>
                {eLen > 0.3 && <Polyline s={s} points={rightAngle} color={RES} width={1.4} />}
              </g>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "column 1 = (1, 1, 1)", color: C.blue },
          { label: "column x = (0, 1, 2)", color: C.orange },
          { label: "all predictions (column space)", color: FIT, shape: "box" },
          { label: "y (the data)", color: C.ink },
          { label: "misses e, at a right angle", color: RES, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Normal equations as two orthogonality meters.
// ------------------------------------------------------------------

const NE_DATA: Vec2[] = (() => {
  const rng = mulberry32(17);
  return Array.from({ length: 9 }, (_, i) => {
    const x = 0.5 + 0.62 * i + rng() * 0.3;
    return [x, 0.9 + 0.55 * x + randn(rng, 0, 0.45)] as Vec2;
  });
})();
const NE_N = NE_DATA.length;
const NE_SX = NE_DATA.reduce((a, p) => a + p[0], 0);
const NE_SXX = NE_DATA.reduce((a, p) => a + p[0] * p[0], 0);
const NE_SY = NE_DATA.reduce((a, p) => a + p[1], 0);
const NE_SXY = NE_DATA.reduce((a, p) => a + p[0] * p[1], 0);
const NE_DET = NE_N * NE_SXX - NE_SX * NE_SX;
const NE_B0 = (NE_SXX * NE_SY - NE_SX * NE_SXY) / NE_DET;
const NE_B1 = (NE_N * NE_SXY - NE_SX * NE_SY) / NE_DET;
const XA = 0.2;
const XB = 6.2;
// How close to 0 counts as “reads 0” for each meter.
const NE_TOL1 = 0.1;
const NE_TOL2 = 0.4;

function Meter({ label, value, scale, tol, sub }: { label: string; value: number; scale: number; tol: number; sub: string }) {
  const f = Math.max(-1, Math.min(1, value / scale));
  const ok = Math.abs(value) < tol;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
      <div className="flex items-baseline justify-between text-[11px] font-medium uppercase tracking-wide text-zinc-500">
        <span>{label}</span>
        <span className={`font-mono text-[14px] normal-case ${ok ? "text-emerald-700" : "text-zinc-900"}`}>{fmt(value, 3)}</span>
      </div>
      <div className="relative mt-2 h-3 rounded-full bg-zinc-100">
        <div className="absolute inset-y-0 left-1/2 w-px bg-zinc-400" />
        <div
          className="absolute inset-y-0 rounded-full transition-all duration-100"
          style={{ left: f < 0 ? `${50 + f * 50}%` : "50%", width: `${Math.abs(f) * 50}%`, background: ok ? C.green : f < 0 ? C.red : C.blue }}
        />
      </div>
      <div className="mt-1 text-[11px] text-zinc-500">{sub}</div>
    </div>
  );
}

export function NormalEquationsMeters() {
  const [ya, setYa] = useState(3.6);
  const [yb, setYb] = useState(2.4);
  const [snap, setSnap] = useState(false);
  const b1 = (yb - ya) / (XB - XA);
  const b0 = ya - b1 * XA;
  const res = NE_DATA.map(([x, y]) => y - (b0 + b1 * x));
  const s1 = res.reduce((a, r) => a + r, 0);
  const s2 = res.reduce((a, r, i) => a + r * NE_DATA[i][0], 0);
  const sse = res.reduce((a, r) => a + r * r, 0);
  const optSse = NE_DATA.reduce((a, [x, y]) => a + (y - NE_B0 - NE_B1 * x) ** 2, 0);
  const solved = Math.abs(s1) < NE_TOL1 && Math.abs(s2) < NE_TOL2;

  const ta = NE_B0 + NE_B1 * XA;
  const tb = NE_B0 + NE_B1 * XB;
  useAnimationFrame(snap, (dt) => {
    const k = 1 - Math.exp(-dt * 6);
    const na = ya + (ta - ya) * k;
    const nb = yb + (tb - yb) * k;
    const done = Math.abs(na - ta) < 1e-4 && Math.abs(nb - tb) < 1e-4;
    setYa(done ? ta : na);
    setYb(done ? tb : nb);
    if (done) setSnap(false);
  });

  return (
    <Figure
      title="The normal equations are two right-angle checks"
      caption={
        <>
          Drag the two handles to move the line. The first meter adds up the misses. The second multiplies each miss by its x, then adds. The best line
          makes both 0: its misses are at a right angle to every column of X. These two equations, written together, are XᵀXβ = Xᵀy.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Meter label="e · 1 = Σ eᵢ" value={s1} scale={8} tol={NE_TOL1} sub="not 0: the line is too high or too low" />
            <Meter label="e · x = Σ xᵢ eᵢ" value={s2} scale={30} tol={NE_TOL2} sub="not 0: the line needs to tilt" />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-600">
            <MatrixView data={[[NE_N, NE_SX], [NE_SX, NE_SXX]]} size="sm" format={(v) => fmt(v, 1)} label="XᵀX" />
            <MatrixView data={[[b0], [b1]]} size="sm" format={(v) => fmt(v, 3)} label="your β" />
            <span className="font-mono">{solved ? "=" : "≠"}</span>
            <MatrixView data={[[NE_SY], [NE_SXY]]} size="sm" format={(v) => fmt(v, 1)} label="Xᵀy" />
            <div className="flex-1" />
            <Button variant="primary" onClick={() => setSnap(true)}>
              Solve XᵀXβ = Xᵀy
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="your sum of sq." value={fmt(sse, 3)} color={C.orange} />
            <Readout label="best sum of sq." value={fmt(optSse, 3)} color={FIT} />
            <Readout label="best start, slope" value={`${fmt(NE_B0, 3)}, ${fmt(NE_B1, 3)}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {solved
          ? "Both meters read 0 (or very nearly): the misses are at a right angle to the column of 1s and to the x column. No change of slope or start can lower the squared error."
          : `Σeᵢ = ${fmt(s1, 2)} and Σxᵢeᵢ = ${fmt(s2, 2)}. ${s1 >= NE_TOL1 ? "The misses add to more than 0, so raise the line. Then fix the tilt until the second meter reads 0 too." : s1 <= -NE_TOL1 ? "The misses add to less than 0, so lower the line. Then fix the tilt until the second meter reads 0 too." : "The first meter is fine. Only the tilt is still wrong: raise one end and lower the other."}`}
      </Narration>
      <div className="mt-3">
        <Plot x={[0, 6.4]} y={[0, 5.4]} height={360} xLabel="x" yLabel="y" ariaLabel="Data, a line you can move, and the misses">
          {(s) => (
            <>
              {NE_DATA.map(([x, y], i) => (
                <Seg key={`r${i}`} s={s} x1={x} y1={y} x2={x} y2={b0 + b1 * x} color={res[i] >= 0 ? C.blue : C.red} width={3} opacity={0.6} />
              ))}
              <FnPath s={s} f={(x) => NE_B0 + NE_B1 * x} color={FIT} dash="6 5" width={1.75} />
              <FnPath s={s} f={(x) => b0 + b1 * x} color={C.ink} width={2.5} />
              {NE_DATA.map(([x, y], i) => (
                <Dot key={i} s={s} x={x} y={y} r={5} color={C.ink} />
              ))}
              <DragPoint s={s} x={XA} y={ya} lock="x" color={C.orange} label="Left end of the line" onChange={(_, v) => { setSnap(false); setYa(v); }} />
              <DragPoint s={s} x={XB} y={yb} lock="x" color={C.orange} label="Right end of the line" onChange={(_, v) => { setSnap(false); setYb(v); }} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "dot above your line", color: C.blue },
          { label: "dot below your line", color: C.red },
          { label: "your line", color: C.ink },
          { label: "best line", color: FIT, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. The projection matrix: P² = P.
// ------------------------------------------------------------------

const CLOUD: Vec2[] = (() => {
  const rng = mulberry32(5);
  return Array.from({ length: 14 }, () => [randn(rng, 0, 1.2), randn(rng, 0, 1.1)] as Vec2);
})();
const CLOUD_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet];

export function ProjectionMatrixLab() {
  const [dir, setDir] = useState<Vec2>([2.4, 1.2]);
  const [comp, setComp] = useState(false);
  const ph = usePlayhead(2, 1.1);
  const L = norm(dir);
  const u: Vec2 = [dir[0] / L, dir[1] / L];
  const P = mat2(u[0] * u[0], u[0] * u[1], u[0] * u[1], u[1] * u[1]);
  const Q = comp ? mat2(1 - P[0][0], -P[0][1], -P[1][0], 1 - P[1][1]) : P;
  const t = ph.t;
  const M: Mat2 = t <= 1 ? lerpMat2(I2, Q, smooth(t)) : lerpMat2(Q, mul2(Q, Q), smooth(t - 1));
  const QQ = mul2(Q, Q);
  const idemErr = Math.max(...QQ.flat().map((v, i) => Math.abs(v - Q.flat()[i])));
  const target: Vec2 = comp ? [-u[1], u[0]] : u;

  const story =
    t < 0.02
      ? `${comp ? "I − P projects onto the blue line, at a right angle to u." : "P = uuᵀ projects onto the blue line (u is the arrow of length 1 along it)."} Press “Apply once”.`
      : t <= 1
        ? "Every point slides to the blue line along a right-angle path. Points already on the line do not move."
        : t < 1.98
          ? "Applying it a second time..."
          : "Nothing moved the second time: every point was already on the line. So projecting twice equals once (P² = P), which defines a projection.";

  return (
    <Figure
      title="A projection matrix: apply it twice"
      caption={
        <>
          P = uuᵀ moves every point onto the line along u (an arrow of length 1), along right-angle paths (dashed). Apply it again and nothing moves.
          Drag the handle to turn the line. Try I − P, which projects onto the line at a right angle. Together they split every arrow into two
          right-angle pieces: x = Px + (I − P)x.
        </>
      }
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" onClick={() => { ph.jump(0); ph.playTo(1); }}>
                Apply once
              </Button>
              <Button onClick={() => { if (ph.t < 1) ph.jump(1); ph.playTo(2); }}>
                Apply again
              </Button>
              <Button variant="ghost" onClick={() => ph.jump(0)}>
                Reset
              </Button>
            </div>
            <Toggle label="Use I − P (the other part)" checked={comp} onChange={(v) => { setComp(v); ph.jump(0); }} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-3">
            <MatrixView data={m2rows(Q)} size="sm" format={(v) => fmt(v, 3)} label={comp ? "I − P" : "P"} />
            <MatrixView data={m2rows(QQ)} size="sm" format={(v) => fmt(v, 3)} label={comp ? "(I − P)²" : "P²"} />
            <Readouts cols={3}>
              <Readout label="max |P² − P|" value={idemErr < 1e-12 ? "0" : idemErr.toExponential(1)} sub="twice = once" />
              <Readout label="eigenvalues" value="1 and 0" sub="kept / removed" />
              <Readout label="trace = rank" value={fmt(Q[0][0] + Q[1][1], 3)} sub="symmetric: Pᵀ = P" />
            </Readouts>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-3.4, 3.4]} y={[-2.8, 2.8]} equal axes="origin" width={560} height={440} ariaLabel="Points moved onto a line by a projection matrix">
          {(s) => (
            <>
              <SpanLine s={s} d={target} color={C.blue} width={3} dash="" />
              <SpanLine s={s} d={comp ? u : [-u[1], u[0]]} color={C.faint} width={1} />
              {t > 0.02 &&
                CLOUD.map((p, i) => {
                  const q = mulVec(M, p);
                  return <Seg key={`g${i}`} s={s} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} color={C.muted} width={1} dash="3 3" opacity={0.7} />;
                })}
              <Shape s={s} M={I2} pts={F_SHAPE} color={C.faint} fillOpacity={0.05} dash="4 3" width={1} />
              <Shape s={s} M={M} pts={F_SHAPE} fillOpacity={0.3} />
              {CLOUD.map((p, i) => {
                const q = mulVec(M, p);
                return <Dot key={i} s={s} x={q[0]} y={q[1]} r={5} color={CLOUD_COLORS[i % CLOUD_COLORS.length]} />;
              })}
              <Label s={s} x={target[0] * 2.9} y={target[1] * 2.9} dx={-4} dy={-8} anchor="end" color={C.blue} weight={700}>
                {comp ? "range of I − P" : "range of P"}
              </Label>
              <DragPoint s={s} x={dir[0]} y={dir[1]} step={0.1} color={C.blue} label="Direction of the line" onChange={(x, y) => Math.hypot(x, y) > 0.4 && setDir([x, y])} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}
