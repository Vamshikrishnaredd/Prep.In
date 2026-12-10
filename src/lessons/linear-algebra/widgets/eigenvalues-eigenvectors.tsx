"use client";

import { useMemo, useState } from "react";
import { Arrow, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Seg } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { MatrixView } from "@/components/viz/matrix";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { cross, det2, dot, eig2, mat2, mul2, mulVec, norm, transpose2, type Mat2, type Vec2 } from "@/lib/linalg";
import { fmt } from "@/lib/format";
import { m2rows, SpanLine } from "./_shared";
import { num, rot, vecStr } from "./_math";

const V_COLOR = C.ink;
const AV_COLOR = C.violet;
const E_COLORS = [C.blue, C.orange];
const toDeg = (r: number) => (r * 180) / Math.PI;

type Preset = { id: string; label: string; M: Mat2 };
const PRESETS: Preset[] = [
  { id: "two", label: "Two directions", M: mat2(2, 1, 0.5, 1.5) },
  { id: "sym", label: "Symmetric", M: mat2(2, 1, 1, 2) },
  { id: "neg", label: "Negative λ", M: mat2(1, 2, 2, 1) },
  { id: "shear", label: "Shear", M: mat2(1, 1, 0, 1) },
  { id: "rot", label: "Rotation", M: mat2(0, -1, 1, 0) },
];

/** Distinct real eigen-directions (unit vectors) with their eigenvalues. */
function eigenDirs(M: Mat2): { v: Vec2; l: number }[] {
  const e = eig2(M);
  if (!e.real) return [];
  const out = [{ v: e.vectors[0], l: e.values[0] }];
  if (Math.abs(cross(e.vectors[0], e.vectors[1])) > 1e-6) out.push({ v: e.vectors[1], l: e.values[1] });
  return out;
}

function eigText(M: Mat2): string {
  const e = eig2(M);
  if (!e.real) return `${fmt(e.re, 2)} ± ${fmt(e.im, 2)}i`;
  return Math.abs(e.values[0] - e.values[1]) < 1e-9 ? `${fmt(e.values[0], 2)} (twice)` : `${fmt(e.values[0], 2)}, ${fmt(e.values[1], 2)}`;
}

/** Index of the eigen-direction within 3° of v (either sign), or -1. */
function nearEigen(dirs: { v: Vec2; l: number }[], v: Vec2): number {
  const nv = norm(v);
  if (nv < 0.3) return -1;
  return dirs.findIndex((d) => Math.abs(cross(d.v, v)) / nv < Math.sin((3 * Math.PI) / 180));
}

// ------------------------------------------------------------------
// 1. Hunt for eigenvectors: drag v, watch Av.
// ------------------------------------------------------------------

export function EigenHunt() {
  const [pid, setPid] = useState("two");
  const [v, setV] = useState<Vec2>([1.6, 1.4]);
  const [found, setFound] = useState<boolean[]>([false, false]);
  const [reveal, setReveal] = useState(false);
  const M = PRESETS.find((p) => p.id === pid)!.M;
  const dirs = eigenDirs(M);
  const Av = mulVec(M, v);
  const nearIdx = nearEigen(dirs, v);
  const aligned = nearIdx >= 0;
  const lam = aligned ? dirs[nearIdx].l : null;
  const nFound = found.slice(0, dirs.length).filter(Boolean).length;

  function drag(x: number, y: number) {
    const w: Vec2 = [x, y];
    setV(w);
    const hit = nearEigen(dirs, w);
    if (hit >= 0 && !found[hit]) setFound(found.map((f, i) => (i === hit ? true : f)));
  }

  const total = dirs.length;
  const story =
    pid === "rot"
      ? "A 90° rotation turns every vector, so Av is never along v. Try as you might: there is no real eigenvector. (Its eigenvalues are ±i.)"
      : aligned
        ? `Eigenvector! Av = ${fmt(lam ?? 0, 2)}·v: the matrix only ${lam !== null && lam < 0 ? "flips and " : ""}stretches this direction, by λ = ${fmt(lam ?? 0, 2)}.`
        : nFound === total
          ? `You found ${total === 1 ? "the only eigen-direction" : "both eigen-directions"}. ${pid === "shear" ? "A shear has a repeated eigenvalue 1 but just one direction: it's defective (not diagonalizable)." : "Every other direction gets knocked off its own line."}`
          : "Drag v. Most vectors get knocked off their line: Av points somewhere else. Hunt for directions where Av lands exactly on v's dashed line.";

  return (
    <Figure
      title="Game: find the eigenvectors"
      tag="Game"
      caption={
        <>
          An eigenvector is a direction the matrix doesn&apos;t turn: <strong>Av = λv</strong>. Drag the black v and watch the purple Av. When they line up
          (same or opposite direction) the picture lights up. Find every eigen-direction for each matrix, then reveal them to check.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              value={pid}
              onChange={(id) => {
                setPid(id);
                setFound([false, false]);
                setReveal(false);
              }}
              options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            />
            <MatrixView data={m2rows(M)} size="sm" format={(x) => num(x)} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Reveal eigen-directions" checked={reveal} onChange={setReveal} />
          </div>
          <Readouts cols={4}>
            <Readout label="v" value={vecStr(v, 1)} color={V_COLOR} />
            <Readout label="Av" value={vecStr(Av, 1)} color={AV_COLOR} />
            <Readout label="angle v → Av" value={`${toDeg(Math.atan2(cross(v, Av), dot(v, Av))).toFixed(1)}°`} sub={aligned ? `λ = ${fmt(lam ?? 0, 2)}` : "0° or 180° = eigen"} color={aligned ? C.green : undefined} />
            <Readout label="found" value={`${nFound} / ${total}`} sub={total === 0 ? "none exist" : "eigen-directions"} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-4, 4]} y={[-3.4, 3.4]} equal axes="origin" width={560} height={440} ariaLabel="A draggable vector v and its image Av">
          {(s) => (
            <>
              {(reveal ? dirs : dirs.filter((_, i) => found[i])).map((d, i) => (
                <g key={i}>
                  <SpanLine s={s} d={d.v} color={C.green} width={2.5} dash="8 5" />
                  <Label s={s} x={d.v[0] * 3} y={d.v[1] * 3} dx={6} dy={-6} color={C.green} weight={700}>
                    {`λ = ${fmt(d.l, 2)}`}
                  </Label>
                </g>
              ))}
              <SpanLine s={s} d={v} color={aligned ? C.green : C.faint} width={1.5} />
              {aligned && <circle cx={s.x(Av[0])} cy={s.y(Av[1])} r={16} fill={C.green} fillOpacity={0.18} />}
              <Arrow s={s} to={Av} color={aligned ? C.green : AV_COLOR} width={3.25} label="Av" />
              <Arrow s={s} to={v} color={V_COLOR} width={3} label="v" labelOffset={[8, 16]} />
              <DragPoint s={s} x={v[0]} y={v[1]} step={0.05} color={V_COLOR} xRange={[-3.6, 3.6]} yRange={[-3, 3]} label="Vector v" onChange={drag} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Sweep v around the circle and track the angle between v and Av.
// ------------------------------------------------------------------

function signedAngle(M: Mat2, th: number): number {
  const v: Vec2 = [Math.cos(th), Math.sin(th)];
  const Av = mulVec(M, v);
  return toDeg(Math.atan2(cross(v, Av), dot(v, Av)));
}

export function EigenSweep() {
  const [M, setM] = useState<Mat2>(PRESETS[0].M);
  const [th, setTh] = useState(20);
  const [playing, setPlaying] = useState(false);
  useAnimationFrame(playing, (dt) => setTh((t) => (t + dt * 45) % 360));

  const rad = (th * Math.PI) / 180;
  const v: Vec2 = [Math.cos(rad), Math.sin(rad)];
  const Av = mulVec(M, v);
  const phi = signedAngle(M, rad);
  const dirs = eigenDirs(M);
  const e = eig2(M);

  const curve = useMemo(() => {
    const segs: [number, number][][] = [[]];
    let prev: number | null = null;
    for (let i = 0; i <= 720; i++) {
      const t = i / 2;
      const y = signedAngle(M, (t * Math.PI) / 180);
      if (prev !== null && Math.abs(y - prev) > 180) segs.push([]);
      segs[segs.length - 1].push([t, y]);
      prev = y;
    }
    return segs;
  }, [M]);

  const marks = dirs.flatMap((d) => {
    const a = (toDeg(Math.atan2(d.v[1], d.v[0])) + 360) % 360;
    return [a, (a + 180) % 360].map((x) => ({ x, y: d.l >= 0 ? 0 : 180, l: d.l }));
  });

  const spokes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, k) => {
        const t = (k / 24) * 2 * Math.PI;
        const p: Vec2 = [Math.cos(t), Math.sin(t)];
        return [p, mulVec(M, p)] as [Vec2, Vec2];
      }),
    [M],
  );

  const setEntry = (i: number, j: number, val: number) => setM(M.map((r, a) => r.map((x, b) => (a === i && b === j ? val : x))) as Mat2);

  return (
    <Figure
      title="Sweep every direction at once"
      caption={
        <>
          Left: v runs around the unit circle and Av traces the ellipse. Right: the angle from v to Av for every direction. Eigenvectors are exactly where
          that curve hits 0° (same direction, λ &gt; 0) or ±180° (flipped, λ &lt; 0). Pick the rotation, or push b and c to opposite signs, and the curve
          lifts off zero entirely: complex eigenvalues.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <Button key={p.id} size="sm" onClick={() => setM(p.M)}>
                {p.label}
              </Button>
            ))}
          </div>
          <ControlGrid cols={4}>
            <Slider label="a" value={M[0][0]} min={-3} max={3} step={0.1} onChange={(x) => setEntry(0, 0, x)} format={(x) => fmt(x, 1)} />
            <Slider label="b" value={M[0][1]} min={-3} max={3} step={0.1} onChange={(x) => setEntry(0, 1, x)} format={(x) => fmt(x, 1)} />
            <Slider label="c" value={M[1][0]} min={-3} max={3} step={0.1} onChange={(x) => setEntry(1, 0, x)} format={(x) => fmt(x, 1)} />
            <Slider label="d" value={M[1][1]} min={-3} max={3} step={0.1} onChange={(x) => setEntry(1, 1, x)} format={(x) => fmt(x, 1)} />
          </ControlGrid>
          <ControlGrid cols={2}>
            <Slider label="direction θ of v" value={th} min={0} max={359.5} step={0.5} onChange={(x) => { setPlaying(false); setTh(x); }} format={(x) => `${x.toFixed(1)}°`} />
            <div className="flex items-end gap-2">
              <Button variant="primary" onClick={() => setPlaying(!playing)}>
                {playing ? "Pause" : "▶ Sweep"}
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="angle v → Av" value={`${phi.toFixed(1)}°`} />
            <Readout label="eigenvalues" value={eigText(M)} />
            <Readout label="real eigen-directions" value={dirs.length} sub={!e.real ? "complex pair: none" : undefined} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Plot x={[-3.4, 3.4]} y={[-3.4, 3.4]} equal axes="origin" width={380} height={380} ariaLabel="Unit circle and its image under the matrix">
          {(s) => (
            <>
              {spokes.map(([p, q], i) => (
                <Seg key={i} s={s} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} color={C.faint} width={1} opacity={0.7} />
              ))}
              <Polyline s={s} points={Array.from({ length: 121 }, (_, k) => [Math.cos((k / 120) * 2 * Math.PI), Math.sin((k / 120) * 2 * Math.PI)] as Vec2)} color={C.muted} width={1.25} dash="3 3" />
              <Polyline s={s} points={Array.from({ length: 121 }, (_, k) => mulVec(M, [Math.cos((k / 120) * 2 * Math.PI), Math.sin((k / 120) * 2 * Math.PI)]))} color={AV_COLOR} width={1.75} opacity={0.7} />
              {dirs.map((d, i) => (
                <SpanLine key={i} s={s} d={d.v} color={C.green} width={2} dash="8 5" />
              ))}
              <Arrow s={s} to={Av} color={AV_COLOR} width={3} label="Av" />
              <Arrow s={s} to={v} color={V_COLOR} width={2.75} label="v" labelOffset={[8, 16]} />
            </>
          )}
        </Plot>
        <Plot
          x={[0, 360]}
          y={[-180, 180]}
          width={460}
          height={380}
          xTicks={[0, 90, 180, 270, 360]}
          yTicks={[-180, -90, 0, 90, 180]}
          formatX={(x) => `${x}°`}
          formatY={(y) => `${y}°`}
          xLabel="direction θ of v"
          yLabel="angle from v to Av"
          ariaLabel="Angle between v and Av as v sweeps around the circle"
        >
          {(s) => (
            <>
              <HLine s={s} y={0} color={C.green} dash="" width={1.5} opacity={0.6} />
              {curve.map((seg, i) => (
                <Polyline key={i} s={s} points={seg} color={AV_COLOR} width={2.25} />
              ))}
              {marks.map((mk, i) => (
                <g key={i}>
                  <Dot s={s} x={mk.x} y={mk.y} r={6} color={C.green} />
                  {mk.y === 180 && <Dot s={s} x={mk.x} y={-180} r={6} color={C.green} />}
                </g>
              ))}
              <Seg s={s} x1={th} y1={-180} x2={th} y2={180} color={V_COLOR} width={1.25} dash="3 3" />
              <Dot s={s} x={th} y={phi} r={6} color={V_COLOR} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "v (on the unit circle)", color: V_COLOR },
          { label: "Av and its ellipse", color: AV_COLOR },
          { label: "eigen-directions", color: C.green, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Power iteration.
// ------------------------------------------------------------------

/** Symmetric matrix with eigenvalues l1, l2 and first eigenvector at angle thDeg. */
function symWith(thDeg: number, l1: number, l2: number): Mat2 {
  const Q = rot((thDeg * Math.PI) / 180);
  return mul2(mul2(Q, mat2(l1, 0, 0, l2)), transpose2(Q));
}

const POWER_PRESETS: { id: string; label: string; l1: number; l2: number; note: string }[] = [
  { id: "fast", label: "Big gap", l1: 2, l2: 0.5, note: "|λ₂/λ₁| = 0.25: the error shrinks 4× per step." },
  { id: "slow", label: "Small gap", l1: 2, l2: 1.8, note: "|λ₂/λ₁| = 0.9: each step only removes 10% of the error. Convergence crawls." },
  { id: "negdom", label: "λ₁ < 0", l1: -2, l2: 1, note: "λ₁ = −2 dominates, so the vector flips sign every step while its line converges." },
  { id: "tie", label: "|λ₁| = |λ₂|", l1: 2, l2: -2, note: "λ = 2 and −2 tie in magnitude: no dominant direction, so the iterates bounce forever." },
];
const EV_ANGLE = 35;
const MAX_IT = 30;

export function PowerIteration() {
  const [pid, setPid] = useState("fast");
  const [x0, setX0] = useState<Vec2>([-0.3, 1]);
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const P = POWER_PRESETS.find((p) => p.id === pid)!;
  const M = useMemo(() => symWith(EV_ANGLE, P.l1, P.l2), [P.l1, P.l2]);
  const v1: Vec2 = [Math.cos((EV_ANGLE * Math.PI) / 180), Math.sin((EV_ANGLE * Math.PI) / 180)];
  const ratio = P.l2 / P.l1;

  const iters = useMemo(() => {
    const out: Vec2[] = [];
    let x: Vec2 = [x0[0] / norm(x0), x0[1] / norm(x0)];
    out.push(x);
    for (let i = 0; i < MAX_IT; i++) {
      const y = mulVec(M, x);
      const n = norm(y);
      x = [y[0] / n, y[1] / n];
      out.push(x);
    }
    return out;
  }, [M, x0]);

  const err = (x: Vec2) => Math.max(1e-12, Math.abs(cross(x, v1)));
  const theta0 = Math.atan2(cross(v1, iters[0]), dot(v1, iters[0]));
  const predicted = (i: number) => Math.max(1e-12, Math.abs(Math.sin(Math.atan(Math.abs(Math.tan(theta0)) * Math.abs(ratio) ** i))));
  const cur = iters[k];
  const rq = dot(cur, mulVec(M, cur));

  useInterval(playing && k < MAX_IT, 450, () => {
    if (k + 1 >= MAX_IT) setPlaying(false);
    setK(k + 1);
  });

  const recent = iters.slice(Math.max(0, k - 6), k + 1);
  return (
    <Figure
      title="Power iteration: multiply, normalize, repeat"
      caption={
        <>
          Start anywhere (drag the gray start vector while at step 0) and keep applying A. Each step multiplies the component along eigenvector k by λₖ, so
          the dominant direction wins at rate <strong>|λ₂/λ₁|</strong> per step. Right: the error on a log scale falls on a straight line with exactly that
          slope (dashed). This is how PageRank finds its ranking vector.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              value={pid}
              onChange={(id) => {
                setPid(id);
                setK(0);
                setPlaying(false);
              }}
              options={POWER_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            />
            <MatrixView data={m2rows(M)} size="sm" format={(x) => num(x)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => { setK(0); setPlaying(false); }}>
              Reset
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setK(Math.min(MAX_IT, k + 1))} disabled={k >= MAX_IT}>
              Step
            </Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={k >= MAX_IT}>
              {playing ? "Pause" : "▶ Iterate"}
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="step k" value={k} />
            <Readout label="Rayleigh quotient xᵀAx" value={fmt(rq, 4)} sub={`→ λ₁ = ${fmt(P.l1, 2)}`} />
            <Readout label="angle to v₁" value={`${toDeg(Math.asin(Math.min(1, err(cur)))).toFixed(pid === "tie" ? 1 : 3)}°`} />
            <Readout label="|λ₂ / λ₁|" value={fmt(Math.abs(ratio), 2)} sub="convergence rate" />
          </Readouts>
        </div>
      }
    >
      <Narration>{k === 0 ? `Step 0. ${P.note}` : `Step ${k}: x ← Ax / ‖Ax‖. ${P.note}`}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[-1.5, 1.5]} y={[-1.5, 1.5]} equal axes="origin" width={380} height={380} ariaLabel="Power iteration iterates on the unit circle">
          {(s) => (
            <>
              <Polyline s={s} points={Array.from({ length: 97 }, (_, i) => [Math.cos((i / 96) * 2 * Math.PI), Math.sin((i / 96) * 2 * Math.PI)] as Vec2)} color={C.faint} width={1} dash="3 3" />
              <SpanLine s={s} d={v1} color={C.green} width={2} dash="8 5" />
              <Label s={s} x={v1[0] * 1.3} y={v1[1] * 1.3} dx={6} color={C.green} weight={700} size={11}>
                v₁
              </Label>
              <Arrow s={s} to={iters[0]} color={C.faint} width={2} label="x₀" />
              {recent.map((x, i) => (
                <Arrow key={`${k}-${i}`} s={s} to={x} color={C.blue} width={i === recent.length - 1 ? 3.25 : 1.75} opacity={0.25 + (0.75 * (i + 1)) / recent.length} />
              ))}
              {k === 0 && <DragPoint s={s} x={iters[0][0]} y={iters[0][1]} step={0.05} color={C.muted} label="Start vector x0" onChange={(a, b) => Math.hypot(a, b) > 0.05 && setX0([a, b])} />}
            </>
          )}
        </Plot>
        <Plot
          x={[0, MAX_IT]}
          y={[-12.5, 0.3]}
          width={420}
          height={380}
          yTicks={[-12, -10, -8, -6, -4, -2, 0]}
          formatY={(y) => (y === 0 ? "1" : `1e${y}`)}
          xLabel="iteration k"
          yLabel="error |sin ∠(x, v₁)|"
          ariaLabel="Power iteration error on a log scale"
        >
          {(s) => (
            <>
              <FnPath s={s} f={(i) => Math.log10(predicted(i))} color={C.muted} dash="5 4" width={1.5} />
              <Polyline s={s} points={iters.slice(0, k + 1).map((x, i) => [i, Math.log10(err(x))] as [number, number])} color={C.blue} width={2} />
              {iters.slice(0, k + 1).map((x, i) => (
                <Dot key={i} s={s} x={i} y={Math.log10(err(x))} r={i === k ? 5 : 3} color={C.blue} />
              ))}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "iterates xₖ (newest darkest)", color: C.blue },
          { label: "dominant eigenvector v₁", color: C.green, dash: true },
          { label: "theory: tan θₖ = tan θ₀ · |λ₂/λ₁|ᵏ", color: C.muted, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Characteristic polynomial, trace/determinant, symmetric matrices.
// ------------------------------------------------------------------

export function CharPolyLab() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(1);
  const [c, setC] = useState(0.5);
  const [d, setD] = useState(1.5);
  const [sym, setSym] = useState(false);
  const cc = sym ? b : c;
  const M = mat2(a, b, cc, d);
  const tr = a + d;
  const det = det2(M);
  const disc = tr * tr - 4 * det;
  const e = eig2(M);
  const dirs = eigenDirs(M);
  const angleBetween = dirs.length === 2 ? toDeg(Math.acos(Math.min(1, Math.abs(dot(dirs[0].v, dirs[1].v))))) : null;

  return (
    <Figure
      title="The characteristic polynomial, live"
      caption={
        <>
          Eigenvalues are the roots of <strong>det(A − λI) = λ² − (tr A)λ + det A</strong>. Change the entries and watch the parabola: two crossings mean two
          real eigenvalues; when it lifts off the axis, the eigenvalues become a complex pair. Then turn on “symmetric”: whatever you do, the eigenvalues stay
          real and the eigenvectors stay perpendicular.
        </>
      }
      controls={
        <div className="space-y-3">
          <ControlGrid cols={4}>
            <Slider label="a" value={a} min={-3} max={3} step={0.1} onChange={setA} format={(x) => fmt(x, 1)} />
            <Slider label="b" value={b} min={-3} max={3} step={0.1} onChange={setB} format={(x) => fmt(x, 1)} />
            <Slider label={sym ? "c (= b)" : "c"} value={cc} min={-3} max={3} step={0.1} onChange={setC} disabled={sym} format={(x) => fmt(x, 1)} />
            <Slider label="d" value={d} min={-3} max={3} step={0.1} onChange={setD} format={(x) => fmt(x, 1)} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-4">
            <Toggle label="Force symmetric (c = b)" checked={sym} onChange={setSym} />
            <MatrixView data={m2rows(M)} size="sm" format={(x) => num(x)} />
          </div>
          <Readouts cols={4}>
            <Readout label="trace = λ₁ + λ₂" value={fmt(tr, 2)} />
            <Readout label="det = λ₁ · λ₂" value={fmt(det, 2)} />
            <Readout label="eigenvalues" value={eigText(M)} color={e.real ? C.green : C.red} sub={`tr² − 4 det = ${fmt(disc, 2)}`} />
            <Readout label="angle between eigenvectors" value={angleBetween === null ? "—" : `${angleBetween.toFixed(1)}°`} sub={sym ? "always 90° when symmetric" : undefined} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {e.real
          ? `p(λ) = λ² − ${num(tr)}λ + ${num(det)} crosses zero at λ = ${eigText(M)}. Check: they add to the trace (${num(tr)}) and multiply to the determinant (${num(det)}).`
          : `tr² − 4·det = ${fmt(disc, 2)} < 0, so the parabola never touches the axis: λ = ${eigText(M)}. No real direction stays on its own line: in a suitable basis A is a rotation (by φ with tan φ = ${fmt(e.im, 2)}/${fmt(e.re, 2)}) times a scaling by √det = ${fmt(Math.sqrt(det), 2)}.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[-5, 6]} y={[-7, 10]} width={420} height={360} xLabel="λ" yLabel="p(λ)" ariaLabel="Characteristic polynomial">
          {(s) => (
            <>
              <HLine s={s} y={0} color={C.ink} dash="" width={1.25} />
              <FnPath s={s} f={(l) => l * l - tr * l + det} color={C.violet} width={2.5} />
              <Dot s={s} x={tr / 2} y={det - (tr * tr) / 4} r={4} color={C.muted} />
              {e.real &&
                [e.values[0], e.values[1]].map((l, i) => (
                  <g key={i}>
                    <Dot s={s} x={l} y={0} r={6.5} color={E_COLORS[i]} />
                    <Label s={s} x={l} y={0} dy={i === 0 ? -12 : 22} anchor="middle" color={E_COLORS[i]} weight={700}>
                      {`λ${i === 0 ? "₁" : "₂"} = ${fmt(l, 2)}`}
                    </Label>
                  </g>
                ))}
              {!e.real && (
                <Label s={s} x={tr / 2} y={det - (tr * tr) / 4} dy={-12} anchor="middle" color={C.red} weight={700}>
                  no real roots
                </Label>
              )}
            </>
          )}
        </Plot>
        <Plot x={[-3.5, 3.5]} y={[-3.5, 3.5]} equal axes="origin" width={380} height={360} ariaLabel="Eigenvectors in the plane">
          {(s) => (
            <>
              <Polyline s={s} points={Array.from({ length: 121 }, (_, k) => mulVec(M, [Math.cos((k / 120) * 2 * Math.PI), Math.sin((k / 120) * 2 * Math.PI)]))} color={C.violet} width={1.5} opacity={0.5} />
              <Polyline s={s} points={Array.from({ length: 121 }, (_, k) => [Math.cos((k / 120) * 2 * Math.PI), Math.sin((k / 120) * 2 * Math.PI)] as Vec2)} color={C.faint} width={1} dash="3 3" />
              {dirs.map((dd, i) => (
                <g key={i}>
                  <SpanLine s={s} d={dd.v} color={E_COLORS[i]} width={1.25} />
                  <Arrow s={s} to={[dd.v[0] * dd.l, dd.v[1] * dd.l]} color={E_COLORS[i]} width={3} label={`λ${i === 0 ? "₁" : "₂"}v${i === 0 ? "₁" : "₂"}`} />
                </g>
              ))}
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}
