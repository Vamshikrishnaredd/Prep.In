"use client";

import { useState, type ReactNode } from "react";
import { Arrow, Dot, Label, Legend, Plot, Polyline, Seg, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { MatrixView } from "@/components/viz/matrix";
import { C } from "@/components/viz/colors";
import { add, det2, I2, mat2, mulVec, norm, sub, type Mat2, type Vec2 } from "@/lib/linalg";
import { fmt } from "@/lib/format";
import { BasisHandles, colTint, F_SHAPE, GridLines, I_COLOR, J_COLOR, m2rows, Shape, SHAPE_COLOR, SpanLine, useMorph } from "./_shared";
import { num, rot, vecStr } from "./_math";

const GRID_COLOR = C.violet;
const sameMat = (A: Mat2, B: Mat2, tol = 1e-6) =>
  Math.abs(A[0][0] - B[0][0]) < tol && Math.abs(A[0][1] - B[0][1]) < tol && Math.abs(A[1][0] - B[1][0]) < tol && Math.abs(A[1][1] - B[1][1]) < tol;

/** Shared picture: original grid, transformed grid, images of the axes, the F, and î/ĵ arrows. */
function TransformScene({ s, M, ghost = true, showShape = true }: { s: Scale; M: Mat2; ghost?: boolean; showShape?: boolean }) {
  const c1: Vec2 = [M[0][0], M[1][0]];
  const c2: Vec2 = [M[0][1], M[1][1]];
  return (
    <>
      <GridLines s={s} M={I2} color={C.faint} opacity={0.35} n={8} />
      <GridLines s={s} M={M} color={GRID_COLOR} opacity={0.3} n={8} />
      <SpanLine s={s} d={c1} color={I_COLOR} dash="" width={1.5} />
      <SpanLine s={s} d={c2} color={J_COLOR} dash="" width={1.5} />
      {ghost && <Shape s={s} M={I2} color={C.faint} fillOpacity={0.08} width={1.25} dash="4 3" />}
      {showShape && <Shape s={s} M={M} />}
      {ghost && (
        <>
          <Arrow s={s} to={[1, 0]} color={I_COLOR} opacity={0.3} width={2} head={8} />
          <Arrow s={s} to={[0, 1]} color={J_COLOR} opacity={0.3} width={2} head={8} />
        </>
      )}
      <Arrow s={s} to={c1} color={I_COLOR} width={3.25} label="î" />
      <Arrow s={s} to={c2} color={J_COLOR} width={3.25} label="ĵ" />
    </>
  );
}

// ------------------------------------------------------------------
// 1. The grid transform.
// ------------------------------------------------------------------

const PRESETS: { id: string; label: string; M: Mat2; text: string }[] = [
  { id: "id", label: "Identity", M: mat2(1, 0, 0, 1), text: "The identity matrix changes nothing: î stays at (1, 0) and ĵ stays at (0, 1)." },
  {
    id: "rot45",
    label: "Rotate 45°",
    M: rot(Math.PI / 4),
    text: "A turn by θ sends î to (cos θ, sin θ) and ĵ to (−sin θ, cos θ). Lengths and angles stay the same, so the F only turns. Areas are unchanged (det = 1).",
  },
  { id: "rot90", label: "Rotate 90°", M: mat2(0, -1, 1, 0), text: "A quarter turn: î goes to (0, 1) and ĵ to (−1, 0). Those two places are the columns." },
  { id: "shear", label: "Shear", M: mat2(1, 1, 0, 1), text: "A slant (shear) keeps î where it is and slides ĵ to (1, 1). Flat lines stay flat, upright lines lean. Areas are unchanged (det = 1)." },
  { id: "scale", label: "Scale", M: mat2(2, 0, 0, 0.5), text: "A stretch works on each direction on its own: x times 2, y times 0.5. Areas are multiplied by 2 × 0.5 = 1." },
  { id: "reflect", label: "Reflect", M: mat2(-1, 0, 0, 1), text: "A mirror in the y-axis sends î to (−1, 0). The F now reads backwards. A flipped picture shows as det below 0." },
  { id: "project", label: "Project", M: mat2(1, 0, 0, 0), text: "Flattening onto the x-axis sends ĵ to (0, 0). The whole plane becomes one line, so this can never be undone." },
  { id: "singular", label: "Singular", M: mat2(1, 2, 0.5, 1), text: "The columns (1, 0.5) and (2, 1) point the same way, so every point lands on one line through the origin. det = 0, and only 1 direction survives (rank 1)." },
];

export function GridTransform() {
  const m = useMorph(mat2(1, 1, 0, 1), 1.1);
  const A = m.shown;
  const d = det2(A);
  const preset = PRESETS.find((p) => sameMat(p.M, m.target));
  const T = m.target;
  const story = preset
    ? preset.text
    : `î lands at (${num(T[0][0])}, ${num(T[1][0])}) and ĵ at (${num(T[0][1])}, ${num(T[1][1])}): those are the columns. Every other point follows: (x, y) goes to x·column 1 + y·column 2.${
        Math.abs(det2(T)) < 1e-9 ? " The columns lie on one line, so the whole plane is flattened." : det2(T) < 0 ? " The F is mirrored: the picture is flipped." : ""
      }`;

  return (
    <Figure
      title="A matrix moves the whole grid"
      layout="side"
      caption={
        <>
          Drag the <strong style={{ color: I_COLOR }}>blue</strong> and <strong style={{ color: J_COLOR }}>orange</strong> tips (where î and ĵ land) or pick a
          button. The columns of the matrix change as you drag: <strong>column 1 is where î lands, column 2 is where ĵ lands</strong>. Grid lines stay straight,
          parallel and evenly spaced (unless the grid is flattened), and the origin never moves. This is what a linear rule does.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex justify-center">
            <MatrixView data={m2rows(A)} size="lg" cellStyle={(_, j) => colTint(j)} format={(v) => num(v)} colLabels={["î lands", "ĵ lands"]} />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((p) => (
              <Button key={p.id} size="sm" variant={preset?.id === p.id ? "primary" : "secondary"} onClick={() => m.animateTo(p.M)}>
                {p.label}
              </Button>
            ))}
          </div>
          <Button onClick={() => m.animateTo(m.target, I2)} className="w-full">
            ▶ Replay from the start
          </Button>
          <Readouts cols={2}>
            <Readout label="Area times (det)" value={fmt(d, 2)} />
            <Readout label="Picture" value={Math.abs(d) < 1e-9 ? "flattened" : d > 0 ? "not flipped" : "flipped"} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-4.2, 4.2]} y={[-3.6, 3.6]} equal axes="none" grid={false} width={560} height={480} ariaLabel="A grid moved by a 2 by 2 matrix">
          {(s) => (
            <>
              <TransformScene s={s} M={A} />
              <BasisHandles s={s} M={A} onChange={m.set} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "original grid", color: C.faint },
          { label: "moved grid", color: GRID_COLOR },
          { label: "î → column 1", color: I_COLOR },
          { label: "ĵ → column 2", color: J_COLOR },
          { label: "the letter F", color: SHAPE_COLOR, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Where does v land? Same coefficients, new basis.
// ------------------------------------------------------------------

export function WhereDoesVLand() {
  const [M, setM] = useState<Mat2>(mat2(2, -1, 1, 1));
  const [v, setV] = useState<Vec2>([1.5, 1]);
  const c1: Vec2 = [M[0][0], M[1][0]];
  const c2: Vec2 = [M[0][1], M[1][1]];
  const xc1: Vec2 = [v[0] * c1[0], v[0] * c1[1]];
  const Av = mulVec(M, v);

  return (
    <Figure
      title="Same recipe, new arrows"
      caption={
        <>
          Left: v is x steps of î plus y steps of ĵ. Right: the matrix puts its columns in place of î and ĵ, and Av follows the
          <em> same recipe</em> with the new arrows. Drag v on the left or the column tips on the right. On the grid, v keeps its address, because the grid
          moves with it.
        </>
      }
      controls={
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-zinc-600">
          <MatrixView data={m2rows(M)} size="sm" cellStyle={(_, j) => colTint(j)} format={(x) => num(x)} />
          <MatrixView data={[[v[0]], [v[1]]]} size="sm" format={(x) => num(x)} />
          <span className="font-mono">=</span>
          <span className="font-mono">{num(v[0])} ×</span>
          <MatrixView data={[[c1[0]], [c1[1]]]} size="sm" cellStyle={() => colTint(0)} format={(x) => num(x)} />
          <span className="font-mono">+ {num(v[1])} ×</span>
          <MatrixView data={[[c2[0]], [c2[1]]]} size="sm" cellStyle={() => colTint(1)} format={(x) => num(x)} />
          <span className="font-mono">=</span>
          <MatrixView data={[[Av[0]], [Av[1]]]} size="sm" cellStyle={() => ({ bg: C.ink, color: "#fff" })} format={(x) => num(x)} />
        </div>
      }
    >
      <Narration>
        Av = {num(v[0])}·{vecStr(c1)} + {num(v[1])}·{vecStr(c2)} = {vecStr(Av)}. Row by row gives the same: the first number is{" "}
        {num(M[0][0])}·{num(v[0])} + ({num(M[0][1])})·{num(v[1])} = {num(Av[0])}.
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-zinc-500">Before: v</div>
          <Plot x={[-3.6, 3.6]} y={[-3.6, 3.6]} equal axes="none" grid={false} width={400} height={400} ariaLabel="The arrow v built from i-hat and j-hat">
            {(s) => (
              <>
                <GridLines s={s} M={I2} color={C.faint} opacity={0.45} n={6} />
                <Seg s={s} x1={0} y1={0} x2={v[0]} y2={0} color={I_COLOR} width={5} opacity={0.75} />
                <Seg s={s} x1={v[0]} y1={0} x2={v[0]} y2={v[1]} color={J_COLOR} width={5} opacity={0.75} />
                <Arrow s={s} to={[1, 0]} color={I_COLOR} label="î" />
                <Arrow s={s} to={[0, 1]} color={J_COLOR} label="ĵ" />
                <Arrow s={s} to={v} color={C.ink} width={3} label="v" />
                <DragPoint s={s} x={v[0]} y={v[1]} snap={0.5} step={0.5} xRange={[-3, 3]} yRange={[-3, 3]} color={C.ink} label="Vector v" onChange={(x, y) => setV([x, y])} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-zinc-500">After: Av</div>
          <Plot x={[-5, 5]} y={[-5, 5]} equal axes="none" grid={false} width={400} height={400} ariaLabel="The moved arrow Av built from the columns of the matrix">
            {(s) => (
              <>
                <GridLines s={s} M={I2} color={C.faint} opacity={0.25} n={8} />
                <GridLines s={s} M={M} color={GRID_COLOR} opacity={0.3} n={8} />
                <Seg s={s} x1={0} y1={0} x2={xc1[0]} y2={xc1[1]} color={I_COLOR} width={5} opacity={0.75} />
                <Seg s={s} x1={xc1[0]} y1={xc1[1]} x2={Av[0]} y2={Av[1]} color={J_COLOR} width={5} opacity={0.75} />
                <Arrow s={s} to={c1} color={I_COLOR} label="col 1" />
                <Arrow s={s} to={c2} color={J_COLOR} label="col 2" />
                <Arrow s={s} to={Av} color={C.ink} width={3} label="Av" />
                <BasisHandles s={s} M={M} onChange={setM} snap={0.5} range={3} />
              </>
            )}
          </Plot>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Game: build the matrix that matches the target.
// ------------------------------------------------------------------

const LEVELS: { name: string; M: Mat2; after: string }[] = [
  { name: "Stretch horizontally by 2", M: mat2(2, 0, 0, 1), after: "Only î changes: it lands at (2, 0). A diagonal matrix stretches each direction on its own." },
  { name: "Rotate 90° counterclockwise", M: mat2(0, -1, 1, 0), after: "î → (0, 1) and ĵ → (−1, 0). The columns of a turn have length 1 and meet at a right angle." },
  { name: "Mirror left–right", M: mat2(-1, 0, 0, 1), after: "Flip î to (−1, 0). A mirror has det = −1: the F reads backwards." },
  { name: "Shear to the right", M: mat2(1, 1, 0, 1), after: "î stays, ĵ leans over to (1, 1). The base of the F doesn't move." },
  { name: "Turn upside down (180°)", M: mat2(-1, 0, 0, -1), after: "Every arrow now points the opposite way. Two mirrors make this half turn (det = +1)." },
  { name: "Swap x and y", M: mat2(0, 1, 1, 0), after: "A mirror in the line y = x: î and ĵ trade places. It swaps the two numbers of every point." },
  { name: "Flatten onto the x-axis", M: mat2(1, 0, 0, 0), after: "ĵ goes to (0, 0) and the F becomes a short line. This projection (shadow) cannot be undone." },
  { name: "Rotate 45° and grow by √2", M: mat2(1, -1, 1, 1), after: "Columns (1, 1) and (−1, 1): at a right angle and equally long. So it is a turn plus growth by √2." },
];

export function MatchTheMatrix() {
  const [level, setLevel] = useState(0);
  const [M, setM] = useState<Mat2>(I2);
  const [hint, setHint] = useState(false);
  const [solved, setSolved] = useState<boolean[]>(() => LEVELS.map(() => false));
  const L = LEVELS[level];
  const done = sameMat(M, L.M);
  const nSolved = solved.filter(Boolean).length + (done && !solved[level] ? 1 : 0);

  function go(i: number) {
    if (done && !solved[level]) setSolved(solved.map((x, k) => (k === level ? true : x)));
    setLevel(i);
    setM(I2);
    setHint(false);
  }

  return (
    <Figure
      title="Game: build the matrix"
      tag="Game"
      caption="Drag the column tips (they jump in half steps) until your solid F covers the dashed one. Ask: where must î go? Where must ĵ go? Then read the matrix."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {LEVELS.map((lv, i) => (
              <button
                key={lv.name}
                type="button"
                onClick={() => go(i)}
                aria-label={`Level ${i + 1}`}
                className={`size-8 rounded-lg text-xs font-semibold transition-colors ${
                  i === level ? "bg-indigo-600 text-white" : solved[i] || (i === level && done) ? "bg-emerald-100 text-emerald-800" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                }`}
              >
                {i + 1}
              </button>
            ))}
            <div className="flex-1" />
            <span className="text-xs font-medium text-zinc-500">
              {nSolved} / {LEVELS.length} solved
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <MatrixView data={m2rows(M)} size="md" cellStyle={(_, j) => colTint(j)} format={(x) => num(x)} label="your matrix" />
            <div className="flex-1" />
            <Toggle label="Show where î and ĵ should go" checked={hint} onChange={setHint} />
            <Button variant="ghost" onClick={() => setM(I2)}>
              Reset
            </Button>
            <Button variant="primary" disabled={!done || level === LEVELS.length - 1} onClick={() => go(level + 1)}>
              Next level →
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {done ? (
          <>
            <strong className="text-emerald-700">Matched!</strong> {L.after}
          </>
        ) : (
          <>
            <strong>Level {level + 1}:</strong> {L.name}.
          </>
        )}
      </Narration>
      <div className="mt-3">
        <Plot x={[-3.2, 3.2]} y={[-2.6, 2.6]} equal axes="none" grid={false} width={560} height={440} ariaLabel="The target shape and your moved shape">
          {(s) => (
            <>
              <GridLines s={s} M={I2} color={C.faint} opacity={0.4} n={6} />
              <GridLines s={s} M={M} color={GRID_COLOR} opacity={0.22} n={6} />
              <Shape s={s} M={L.M} color={C.ink} fillOpacity={0.05} width={2} dash="6 4" />
              <Shape s={s} M={M} color={done ? C.green : SHAPE_COLOR} fillOpacity={0.4} />
              {hint && (
                <>
                  <Arrow s={s} to={[L.M[0][0], L.M[1][0]]} color={I_COLOR} dash="4 4" width={2} opacity={0.6} />
                  <Arrow s={s} to={[L.M[0][1], L.M[1][1]]} color={J_COLOR} dash="4 4" width={2} opacity={0.6} />
                </>
              )}
              <Arrow s={s} to={[M[0][0], M[1][0]]} color={I_COLOR} width={3} label="î" />
              <Arrow s={s} to={[M[0][1], M[1][1]]} color={J_COLOR} width={3} label="ĵ" />
              <BasisHandles s={s} M={M} onChange={setM} snap={0.5} range={2.5} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "target", color: C.ink, dash: true },
          { label: "your F", color: SHAPE_COLOR, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Linear or not?
// ------------------------------------------------------------------

type MapKind = "shear" | "rotate" | "translate" | "bend";

function mapFn(kind: MapKind, a: number): (p: Vec2) => Vec2 {
  switch (kind) {
    case "shear":
      return ([x, y]) => [x + 0.9 * a * y, y];
    case "rotate": {
      const R = rot((a * Math.PI) / 3);
      return (p) => mulVec(R, p);
    }
    case "translate":
      return ([x, y]) => [x + 1.4 * a, y + 0.7 * a];
    default:
      return ([x, y]) => [x + 0.16 * a * y * y, y + 0.45 * a * Math.sin(1.1 * x)];
  }
}

const MAP_TEXT: Record<MapKind, string> = {
  shear: "Slant: linear. Lines stay straight and evenly spaced, the origin stays put, and T(u + v) lands exactly on T(u) + T(v).",
  rotate: "Turn: linear. Every check passes, and it even keeps lengths and angles.",
  translate:
    "Shift: lines stay straight and parallel, but the origin moves. With shift b, T(u + v) = u + v + b but T(u) + T(v) = u + v + 2b. So it is affine, not linear. (A 3×3 matrix can still do it.)",
  bend: "Bend: the origin stays put, but grid lines curve, so no matrix can do this. Keeping the origin is needed, but it is not enough.",
};

const U_TEST: Vec2 = [2, 0.5];
const V_TEST: Vec2 = [-0.5, 1.5];

function densify(pts: readonly Vec2[], k = 10): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    for (let j = 0; j < k; j++) out.push([p[0] + ((q[0] - p[0]) * j) / k, p[1] + ((q[1] - p[1]) * j) / k]);
  }
  return out;
}
const F_DENSE = densify(F_SHAPE);

function Check({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
      <span className="w-4 text-center font-bold">{ok ? "✓" : "✗"}</span>
      {children}
    </div>
  );
}

export function LinearOrNot() {
  const [kind, setKind] = useState<MapKind>("translate");
  const [a, setA] = useState(1);
  const T = mapFn(kind, a);
  const T0 = T([0, 0]);
  const Tu = T(U_TEST);
  const Tv = T(V_TEST);
  const Tsum = T(add(U_TEST, V_TEST));
  const sumT = add(Tu, Tv);
  const gap = norm(sub(Tsum, sumT));
  // Straightness: midpoints map to midpoints for affine maps.
  const probes: [Vec2, Vec2][] = [
    [
      [-2, 1],
      [2, 1.5],
    ],
    [
      [-1, -2],
      [1.5, 2],
    ],
    [
      [-2.5, -1],
      [2.5, -1],
    ],
  ];
  const straight = probes.every(([p, q]) => {
    const m = T([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
    const tp = T(p);
    const tq = T(q);
    return norm(sub(m, [(tp[0] + tq[0]) / 2, (tp[1] + tq[1]) / 2])) < 1e-9;
  });
  const originFixed = norm(T0) < 1e-9;
  const additive = gap < 1e-9;

  const lines: Vec2[][] = [];
  for (let k = -5; k <= 5; k++) {
    lines.push(Array.from({ length: 31 }, (_, i) => T([k, -5 + (10 * i) / 30])));
    lines.push(Array.from({ length: 31 }, (_, i) => T([-5 + (10 * i) / 30, k])));
  }

  return (
    <Figure
      title="Is it linear? Check it"
      caption={
        <>
          A rule T is linear when T(u + v) = T(u) + T(v) and T(c·u) = c·T(u). Pick a rule and move the slider. The hollow circle is T(u) + T(v) (built
          with the dashed lines). The black dot is T(u + v). For a linear rule the two always meet, whatever u and v are.
        </>
      }
      controls={
        <div className="space-y-3">
          <Segmented
            value={kind}
            onChange={setKind}
            options={[
              { value: "shear", label: "Slant" },
              { value: "rotate", label: "Turn" },
              { value: "translate", label: "Shift" },
              { value: "bend", label: "Bend" },
            ]}
          />
          <Slider label="Strength" value={a} min={0} max={1} step={0.01} onChange={setA} format={(x) => fmt(x, 2)} />
          <div className="grid gap-1.5 sm:grid-cols-3">
            <Check ok={originFixed}>Origin stays at 0</Check>
            <Check ok={straight}>Lines stay straight, evenly spaced</Check>
            <Check ok={additive}>T(u+v) = T(u) + T(v)</Check>
          </div>
          <Readouts cols={2}>
            <Readout label="Verdict" value={originFixed && straight && additive ? "linear: a matrix" : straight ? "affine, not linear" : "not linear"} />
            <Readout label="gap ‖T(u+v) − T(u) − T(v)‖" value={fmt(gap, 3)} />
          </Readouts>
        </div>
      }
    >
      <Narration>{a === 0 ? "At strength 0 nothing moves at all. That is the identity, which is linear. Move the slider to see what this rule does." : MAP_TEXT[kind]}</Narration>
      <div className="mt-3">
        <Plot x={[-4.4, 4.4]} y={[-3.4, 3.4]} equal axes="none" grid={false} width={560} height={430} ariaLabel="A rule applied to the grid, with a check for linearity">
          {(s) => (
            <>
              <GridLines s={s} M={I2} color={C.faint} opacity={0.3} n={6} />
              {lines.map((ln, i) => (
                <Polyline key={i} s={s} points={ln} color={GRID_COLOR} width={i === 10 || i === 11 ? 1.8 : 1} opacity={i === 10 || i === 11 ? 0.7 : 0.35} />
              ))}
              <Polyline s={s} points={F_DENSE.map(T)} closed fill={SHAPE_COLOR} fillOpacity={0.3} color={SHAPE_COLOR} width={2} />
              <Polyline s={s} points={[Tu, sumT, Tv]} color={C.muted} dash="4 4" width={1.25} />
              <Arrow s={s} to={Tu} color={I_COLOR} label="T(u)" />
              <Arrow s={s} to={Tv} color={J_COLOR} label="T(v)" />
              <circle cx={s.x(sumT[0])} cy={s.y(sumT[1])} r={9} fill="none" stroke={C.aqua} strokeWidth={2.5} />
              <Dot s={s} x={Tsum[0]} y={Tsum[1]} r={5} color={C.ink} />
              <Label s={s} x={Tsum[0]} y={Tsum[1]} dx={12} dy={-10} color={C.ink} weight={700}>
                T(u+v)
              </Label>
              <Dot s={s} x={T0[0]} y={T0[1]} r={4.5} color={originFixed ? C.green : C.red} />
              <Label s={s} x={T0[0]} y={T0[1]} dx={-8} dy={16} anchor="end" color={originFixed ? C.green : C.red} size={11}>
                T(0)
              </Label>
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}
