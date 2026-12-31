"use client";

import { useMemo, useState } from "react";
import { Arrow, Label, Legend, Plot, Polyline, Seg, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { MatrixView } from "@/components/viz/matrix";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { det2, I2, inv2, lerpMat2, mat2, mul2, mulVec, norm, type Mat2, type Vec2 } from "@/lib/linalg";
import { fmt } from "@/lib/format";
import { AngleArc, BasisHandles, colTint, GridLines, I_COLOR, J_COLOR, m2rows, Shape, SHAPE_COLOR, SpanLine, useMorph, usePlayhead } from "./_shared";
import { frac, gaussJordanSteps, num, smooth, vecStr } from "./_math";

const POS_FILL = C.blue;
const NEG_FILL = C.red;
const GRID = C.violet;

const colsOf = (M: Mat2): [Vec2, Vec2] => [
  [M[0][0], M[1][0]],
  [M[0][1], M[1][1]],
];

// ------------------------------------------------------------------
// 1. Determinant = signed area of the image of the unit square.
// ------------------------------------------------------------------

export function DeterminantArea() {
  const m = useMorph(mat2(2, 0.5, 0.5, 1.5), 1.3);
  const A = m.shown;
  const d = det2(A);
  const [c1, c2] = colsOf(A);
  const collapsed = Math.abs(d) < 0.03;
  const center: Vec2 = [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2];
  const T = m.target;
  const [t1, t2] = colsOf(T);
  // Doubling long arrows would leave the picture, so then the button halves instead: the area becomes a quarter.
  const scale = Math.max(...T.flat().map(Math.abs)) > 1.8 ? 0.5 : 2;

  function collapse() {
    const n1 = norm(t1) > 1e-9 ? t1 : t2;
    const n2 = n1 === t1 ? t2 : t1;
    const k = (n2[0] * n1[0] + n2[1] * n1[1]) / (n1[0] * n1[0] + n1[1] * n1[1] || 1);
    const p: Vec2 = [k * n1[0], k * n1[1]];
    m.animateTo(n1 === t1 ? mat2(t1[0], p[0], t1[1], p[1]) : mat2(p[0], t2[0], p[1], t2[1]));
  }

  const story = collapsed
    ? norm(c1) + norm(c2) < 1e-9
      ? "det = 0: both columns are (0, 0), so the whole plane lands on one point (rank 0). You cannot go back: there is no inverse."
      : "det = 0: the two columns point along one line. The square is flat, with no area. The whole plane lands on that line (rank 1). You cannot go back: there is no inverse."
    : d < 0
      ? `det = ${fmt(d, 2)}: areas grow ${fmt(Math.abs(d), 2)} times, and the minus sign means flipped. Turning from î to ĵ now goes clockwise, and the F is mirrored.`
      : `det = ${fmt(d, 2)}: every area is multiplied by ${fmt(d, 2)}, even each little grid cell. Turning from î to ĵ still goes anticlockwise, so nothing is flipped.`;

  return (
    <Figure
      title="The determinant is an area with a sign"
      caption={
        <>
          î (“i-hat”) is the arrow one step right and ĵ (“j-hat”) one step up, after the move. The shaded box was the unit square. Drag the tip of ĵ
          across the line of î: the area shrinks to 0, then comes back <strong>red</strong> (negative, mirrored).
        </>
      }
      layout="side"
      controls={
        <div className="space-y-4">
          <div className="flex justify-center">
            <MatrixView data={m2rows(A)} size="lg" cellStyle={(_, j) => colTint(j)} format={(v) => num(v)} />
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-center font-mono text-[13px] text-zinc-700">
            det = ({num(A[0][0])})({num(A[1][1])}) − ({num(A[0][1])})({num(A[1][0])})
            <div className="text-lg font-semibold" style={{ color: collapsed ? C.muted : d > 0 ? POS_FILL : NEG_FILL }}>
              = {fmt(d, 2)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Button size="sm" onClick={collapse}>
              Collapse (det → 0)
            </Button>
            <Button size="sm" onClick={() => m.animateTo(mat2(T[0][1], T[0][0], T[1][1], T[1][0]))}>
              Swap columns
            </Button>
            <Button size="sm" onClick={() => m.animateTo(mat2(scale * T[0][0], scale * T[0][1], scale * T[1][0], scale * T[1][1]))}>
              {scale === 2 ? "Double it (2A)" : "Halve it (½A)"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => m.animateTo(mat2(2, 0.5, 0.5, 1.5))}>
              Reset
            </Button>
          </div>
          <Readouts cols={2}>
            <Readout label="Area (size of det)" value={fmt(Math.abs(d), 2)} />
            <Readout label="Rank" value={collapsed ? (norm(c1) + norm(c2) < 1e-9 ? 0 : 1) : 2} sub={collapsed ? "plane → line" : "plane → plane"} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-3.6, 3.6]} y={[-3.2, 3.2]} equal axes="none" grid={false} width={540} height={470} ariaLabel="The unit square moved to a slanted box whose area, with a sign, is the determinant">
          {(s) => (
            <>
              <GridLines s={s} M={I2} color={C.faint} opacity={0.35} n={8} />
              <GridLines s={s} M={A} color={GRID} opacity={0.22} n={8} />
              <Polyline s={s} points={[[0, 0], [1, 0], [1, 1], [0, 1]]} closed color={C.faint} width={1.25} dash="4 3" />
              <Polyline
                s={s}
                points={[[0, 0], c1, [c1[0] + c2[0], c1[1] + c2[1]], c2]}
                closed
                fill={collapsed ? C.muted : d > 0 ? POS_FILL : NEG_FILL}
                fillOpacity={0.25}
                color={collapsed ? C.muted : d > 0 ? POS_FILL : NEG_FILL}
                width={2}
              />
              <Shape s={s} M={A} fillOpacity={0.3} />
              {collapsed && <SpanLine s={s} d={norm(c1) > norm(c2) ? c1 : c2} color={C.red} width={3} dash="" />}
              {!collapsed && <AngleArc s={s} a={c1} b={c2} r={0.42} color={d > 0 ? POS_FILL : NEG_FILL} />}
              {!collapsed && (
                <Label s={s} x={center[0]} y={center[1]} anchor="middle" dy={4} color={C.ink} weight={700} size={13}>
                  {`area ${fmt(Math.abs(d), 2)}${d < 0 ? " (flipped)" : ""}`}
                </Label>
              )}
              <Arrow s={s} to={c1} color={I_COLOR} width={3.25} label="î" />
              <Arrow s={s} to={c2} color={J_COLOR} width={3.25} label="ĵ" />
              <BasisHandles s={s} M={A} onChange={m.set} range={3} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "det > 0 (not flipped)", color: POS_FILL, shape: "box" },
          { label: "det < 0 (mirrored)", color: NEG_FILL, shape: "box" },
          { label: "unit square", color: C.faint, dash: true },
          { label: "the F", color: SHAPE_COLOR, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The inverse undoes the transform (unless information was lost).
// ------------------------------------------------------------------

const INV_PRESETS: { id: string; label: string; M: Mat2 }[] = [
  { id: "general", label: "Mixed", M: mat2(1.5, 0.5, -0.5, 1) },
  { id: "shear", label: "Shear", M: mat2(1, 1.5, 0, 1) },
  { id: "stretch", label: "Stretch & squash", M: mat2(2, 0, 0, 0.5) },
  { id: "reflect", label: "Swap x, y", M: mat2(0, 1, 1, 0) },
  { id: "singular", label: "Singular (no inverse)", M: mat2(1, 2, 0.5, 1) },
];

/** For a singular A: lines parallel to the null space, each crushed to one point. */
function singularFibers(A: Mat2, singular: boolean): [Vec2, Vec2][] {
  if (!singular) return [];
  const r: Vec2 = norm([A[0][0], A[0][1]]) > 1e-9 ? [A[0][0], A[0][1]] : [A[1][0], A[1][1]];
  const rl = norm(r);
  const ru: Vec2 = [r[0] / rl, r[1] / rl];
  const nu: Vec2 = [-ru[1], ru[0]];
  return [-2, -1, 0, 1, 2].map((k) => {
    const base: Vec2 = [ru[0] * k * 0.8, ru[1] * k * 0.8];
    return [
      [base[0] - nu[0] * 6, base[1] - nu[1] * 6],
      [base[0] + nu[0] * 6, base[1] + nu[1] * 6],
    ] as [Vec2, Vec2];
  });
}

export function InverseUndo() {
  const [id, setId] = useState("general");
  const ph = usePlayhead(2, 1.2);
  const A = INV_PRESETS.find((p) => p.id === id)!.M;
  const Ai = inv2(A);
  const t = ph.t;
  const singular = Ai === null;
  const M = t <= 1 ? lerpMat2(I2, A, smooth(t)) : singular ? A : lerpMat2(A, I2, smooth(t - 1));
  const d = det2(A);

  const fibers = singularFibers(A, singular);

  const story =
    t < 0.02
      ? "Press Play: first apply A, then apply its inverse A⁻¹ to the result."
      : t <= 1
        ? singular
          ? "Applying A. Watch each red line: all its points head to the same spot."
          : "Applying A: the F is stretched, slanted or flipped."
        : singular
          ? `Stuck. det A = 0, so each red line was squashed to one point. One output could have come from a whole line of inputs. Nothing can undo A: there is no A⁻¹.`
          : t < 1.98
            ? "Applying A⁻¹ to the result: it runs the move backwards."
            : `Back to the start: A⁻¹A = I, the matrix that changes nothing. det(A⁻¹) = 1/det(A) = ${fmt(1 / d, 3)}, so areas are back to normal.`;

  return (
    <Figure
      title="The inverse is the undo button"
      caption="A⁻¹ puts every point back where it started. It exists only when nothing was lost, so when det A ≠ 0. Try Singular: each red line shrinks to a point, and no matrix can spread it out again."
      controls={
        <div className="space-y-4">
          <Segmented value={id} onChange={(v) => { setId(v); ph.jump(0); }} options={INV_PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
          <ControlGrid cols={2}>
            <Slider label="Drag through time" value={t} min={0} max={2} step={0.01} onChange={ph.jump} format={(v) => (v <= 1 ? "applying A" : "applying A⁻¹")} />
            <div className="flex items-end gap-2">
              <Button variant="primary" onClick={() => { ph.jump(0); ph.playTo(2); }}>
                ▶ Do, then undo
              </Button>
              <Button variant="ghost" onClick={() => ph.jump(0)}>
                Reset
              </Button>
            </div>
          </ControlGrid>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-zinc-500">
            <MatrixView data={m2rows(A)} size="sm" format={(v) => num(v)} label="A" />
            {Ai ? (
              <>
                <MatrixView data={m2rows(Ai)} size="sm" format={(v) => frac(v)} label={`A⁻¹ = (1/${num(d)})·[d −b; −c a]`} />
                <MatrixView data={m2rows(mul2(Ai, A))} size="sm" format={(v) => num(v)} label="A⁻¹A = I" />
              </>
            ) : (
              <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">det A = 0 → cannot divide by 0 → no A⁻¹</div>
            )}
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-3.4, 3.4]} y={[-2.8, 2.8]} equal axes="none" grid={false} width={560} height={440} ariaLabel="A shape moved by A and then moved back by its inverse">
          {(s) => (
            <>
              <GridLines s={s} M={I2} color={C.faint} opacity={0.35} n={8} />
              <GridLines s={s} M={M} color={GRID} opacity={0.25} n={8} />
              {fibers.map(([p, q], i) => {
                const a = mulVec(M, p);
                const b = mulVec(M, q);
                return <Seg key={i} s={s} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} color={C.red} width={2} opacity={0.65} dash="5 4" />;
              })}
              <Shape s={s} M={I2} color={C.faint} fillOpacity={0.05} width={1.25} dash="4 3" />
              <Shape s={s} M={M} />
              <Arrow s={s} to={[M[0][0], M[1][0]]} color={I_COLOR} width={2.75} label="î" />
              <Arrow s={s} to={[M[0][1], M[1][1]]} color={J_COLOR} width={2.75} label="ĵ" />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Column space and null space, side by side.
// ------------------------------------------------------------------

const RANK_PRESETS: { id: string; label: string; M: Mat2 }[] = [
  { id: "r2", label: "Rank 2", M: mat2(1.5, -0.5, 0.5, 1) },
  { id: "r1", label: "Rank 1", M: mat2(1, 2, 0.5, 1) },
  { id: "r1b", label: "Rank 1 (other)", M: mat2(1, -1, -1, 1) },
  { id: "r0", label: "Rank 0", M: mat2(0, 0, 0, 0) },
];

function rankOf(M: Mat2): 0 | 1 | 2 {
  if (Math.abs(det2(M)) > 1e-9) return 2;
  return M.flat().some((v) => Math.abs(v) > 1e-9) ? 1 : 0;
}

function NullPanel({ s, M, x, setX }: { s: Scale; M: Mat2; x: Vec2; setX: (v: Vec2) => void }) {
  const rank = rankOf(M);
  const r: Vec2 = norm([M[0][0], M[0][1]]) >= norm([M[1][0], M[1][1]]) ? [M[0][0], M[0][1]] : [M[1][0], M[1][1]];
  const rl = norm(r);
  const ru: Vec2 = rl > 1e-9 ? [r[0] / rl, r[1] / rl] : [1, 0];
  const nu: Vec2 = [-ru[1], ru[0]];
  const xr = x[0] * ru[0] + x[1] * ru[1];
  const xRow: Vec2 = [ru[0] * xr, ru[1] * xr];
  return (
    <>
      {rank === 0 && <Polyline s={s} points={[[-9, -9], [9, -9], [9, 9], [-9, 9]]} closed fill={C.red} fillOpacity={0.08} color="none" width={0} />}
      <GridLines s={s} M={I2} color={C.faint} opacity={0.4} n={6} />
      {rank === 1 && (
        <>
          <SpanLine s={s} d={ru} color={C.muted} width={1.25} />
          <SpanLine s={s} d={nu} color={C.red} width={3.5} dash="" />
          <SpanLine s={s} d={nu} offset={x} color={C.red} width={1.5} dash="5 4" />
          <Label s={s} x={nu[0] * 2.6} y={nu[1] * 2.6} dx={8} color={C.red} weight={700} size={11}>
            null space
          </Label>
          <Arrow s={s} to={xRow} color={C.violet} width={2.5} />
          <Arrow s={s} from={xRow} to={x} color={C.red} width={2.5} />
        </>
      )}
      <Arrow s={s} to={x} color={C.ink} width={3} label="x" />
      <DragPoint s={s} x={x[0]} y={x[1]} step={0.1} xRange={[-3, 3]} yRange={[-3, 3]} color={C.ink} label="Input vector x" onChange={(a, b) => setX([a, b])} />
    </>
  );
}

export function RankNullSpace() {
  const [M, setM] = useState<Mat2>(RANK_PRESETS[1].M);
  const [x, setX] = useState<Vec2>([1.2, 1]);
  const rank = rankOf(M);
  const Ax = mulVec(M, x);
  const [c1, c2] = colsOf(M);
  const colDir = norm(c1) >= norm(c2) ? c1 : c2;
  const preset = RANK_PRESETS.find((p) => p.M.every((row, i) => row.every((v, j) => Math.abs(v - M[i][j]) < 1e-9)));

  const story =
    rank === 2
      ? "Rank 2: the columns point different ways, so the outputs fill the whole plane. Only 0 is sent to 0. Every output comes from one input: A has an inverse."
      : rank === 1
        ? "Rank 1: every output lands on one blue line, the column space. A whole red line of inputs, the null space, is squashed to 0. Drag x along the dashed red line: Ax does not move. Only the purple part of x matters."
        : "Rank 0: the matrix of all zeros. The only output is the point (0, 0). The null space is the whole plane.";

  return (
    <Figure
      title="Column space and null space"
      caption={
        <>
          Left: inputs. Right: outputs. Drag x on the left, and the two column tips on the right (they move in halves). Line the columns up to lower
          the rank. <strong>Rank + nullity = 2</strong> here: each direction lost on the right appears in the null space on the left.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented value={preset?.id ?? "custom"} onChange={(v) => { const p = RANK_PRESETS.find((q) => q.id === v); if (p) setM(p.M); }} options={RANK_PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
            <MatrixView data={m2rows(M)} size="sm" cellStyle={(_, j) => colTint(j)} format={(v) => num(v)} />
          </div>
          <Readouts cols={4}>
            <Readout label="rank (column space)" value={rank} color={C.blue} />
            <Readout label="nullity (null space)" value={2 - rank} color={C.red} />
            <Readout label="rank + nullity" value={2} sub="= number of columns" />
            <Readout label="Ax" value={vecStr(Ax)} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-zinc-500">Input: x</div>
          <Plot x={[-3.2, 3.2]} y={[-3.2, 3.2]} equal axes="none" grid={false} width={400} height={400} ariaLabel="Inputs, with the null space">
            {(s) => <NullPanel s={s} M={M} x={x} setX={setX} />}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-zinc-500">Output: Ax</div>
          <Plot x={[-4, 4]} y={[-4, 4]} equal axes="none" grid={false} width={400} height={400} ariaLabel="Outputs, with the column space">
            {(s) => (
              <>
                {rank === 2 && <Polyline s={s} points={[[-9, -9], [9, -9], [9, 9], [-9, 9]]} closed fill={C.blue} fillOpacity={0.07} color="none" width={0} />}
                <GridLines s={s} M={I2} color={C.faint} opacity={0.4} n={6} />
                {rank === 1 && (
                  <>
                    <SpanLine s={s} d={colDir} color={C.blue} width={3.5} dash="" />
                    <Label s={s} x={(colDir[0] / norm(colDir)) * 3.2} y={(colDir[1] / norm(colDir)) * 3.2} dx={-6} dy={-10} anchor="end" color={C.blue} weight={700} size={11}>
                      column space
                    </Label>
                  </>
                )}
                <Arrow s={s} to={c1} color={I_COLOR} width={2.25} opacity={0.8} label="col 1" />
                <Arrow s={s} to={c2} color={J_COLOR} width={2.25} opacity={0.8} label="col 2" />
                <Arrow s={s} to={Ax} color={C.ink} width={3} label="Ax" />
                <BasisHandles s={s} M={M} onChange={setM} snap={0.5} range={3} />
              </>
            )}
          </Plot>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "null space (sent to 0)", color: C.red },
          { label: "part of x that counts", color: C.violet },
          { label: "column space (all outputs)", color: C.blue },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Gaussian elimination, one row operation at a time.
// ------------------------------------------------------------------

type SysId = "unique" | "swap" | "infinite" | "none";
const SYSTEMS: Record<SysId, { A: number[][]; b: number[] }> = {
  unique: {
    A: [
      [2, 1, -1],
      [-3, -1, 2],
      [-2, 1, 2],
    ],
    b: [8, -11, -3],
  },
  swap: {
    A: [
      [0, 1, 2],
      [1, 2, 1],
      [2, 7, 9],
    ],
    b: [3, 1, 13],
  },
  infinite: {
    A: [
      [1, 2, -1],
      [2, 3, 1],
      [3, 5, 0],
    ],
    b: [2, 5, 7],
  },
  none: {
    A: [
      [1, 2, -1],
      [2, 3, 1],
      [3, 5, 0],
    ],
    b: [2, 5, 9],
  },
};

const VARS = ["x", "y", "z"];

function equation(row: number[]): string {
  const terms: string[] = [];
  for (let j = 0; j < 3; j++) {
    const c = row[j];
    if (Math.abs(c) < 1e-10) continue;
    const mag = frac(Math.abs(c));
    const body = `${mag === "1" ? "" : mag}${VARS[j]}`;
    terms.push(terms.length === 0 ? (c < 0 ? `−${body}` : body) : `${c < 0 ? "− " : "+ "}${body}`);
  }
  return `${terms.length ? terms.join(" ") : "0"} = ${frac(row[3])}`;
}

export function GaussianElimination() {
  const [sys, setSys] = useState<SysId>("unique");
  const result = useMemo(() => gaussJordanSteps(SYSTEMS[sys].A, SYSTEMS[sys].b), [sys]);
  const st = useStepper(result.steps.length, { interval: 1500 });
  const step = result.steps[st.i];
  const last = st.atEnd;

  return (
    <Figure
      title="Gaussian elimination, step by step"
      caption="Three allowed moves: swap two rows, multiply a row by a number (not 0), add some of one row to another. The answers never change. First make zeros below each pivot (the boxed number). Then make zeros above and turn pivots into 1. Try all four: you get one answer, endless answers, or none."
      controls={
        <div className="space-y-3">
          <Segmented
            value={sys}
            onChange={(v) => {
              setSys(v);
              st.reset();
            }}
            options={[
              { value: "unique", label: "One solution" },
              { value: "swap", label: "Needs a swap" },
              { value: "infinite", label: "Infinitely many" },
              { value: "none", label: "No solution" },
            ]}
          />
          <StepControls stepper={st} label={`Step ${st.i + 1} of ${result.steps.length} · ${step.phase === "start" ? "setup" : step.phase === "forward" ? "forward elimination" : step.phase === "backward" ? "back-substitution" : "answer"}`} />
          {last && (
            <Readouts cols={3}>
              <Readout label="rank of A" value={result.rank} />
              <Readout label="solutions" value={!result.consistent ? "none" : result.solution ? "exactly one" : "infinitely many"} />
              <Readout label="det A" value={result.detA === null ? "—" : frac(result.detA)} />
            </Readouts>
          )}
        </div>
      }
    >
      <Narration>
        <span className="mr-2 inline-block rounded-md bg-zinc-900 px-2 py-0.5 font-mono text-[13px] font-semibold text-white">{step.op}</span>
        {step.text}
      </Narration>
      <div className="mt-4 grid items-center gap-4 overflow-x-auto md:grid-cols-[auto_1fr]">
        <table className="mx-auto border-separate border-spacing-x-1 border-spacing-y-1 font-mono text-[15px] tabular-nums">
          <thead>
            <tr className="text-[11px] text-zinc-400">
              <th />
              <th className="font-normal">x</th>
              <th className="font-normal">y</th>
              <th className="font-normal">z</th>
              <th className="font-normal">b</th>
            </tr>
          </thead>
          <tbody>
            {step.M.map((row, i) => {
              const changed = step.rows.includes(i);
              return (
                <tr key={changed ? `${st.i}-${sys}-${i}` : `r${i}`} className={changed ? "pi-pop" : ""}>
                  <td className="pr-1 text-right text-[11px] font-semibold text-zinc-400">R{"₁₂₃"[i]}</td>
                  {row.map((v, j) => {
                    const isPivot = step.pivot && step.pivot[0] === i && step.pivot[1] === j;
                    const zeroBelow = Math.abs(v) < 1e-10 && j < 3;
                    return (
                      <td
                        key={j}
                        className={`h-10 min-w-12 rounded-md px-2 text-center transition-colors duration-300 ${j === 3 ? "border-l-2 border-zinc-400" : ""} ${
                          changed ? "bg-amber-100 text-zinc-900" : zeroBelow ? "bg-zinc-50 text-zinc-300" : "bg-zinc-100 text-zinc-900"
                        }`}
                        style={isPivot ? { boxShadow: `inset 0 0 0 2px ${C.indigo}`, fontWeight: 700 } : undefined}
                      >
                        {frac(v)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="space-y-1.5 rounded-xl bg-zinc-50 px-4 py-3 font-mono text-[14px] ring-1 ring-zinc-200">
          <div className="mb-1 font-sans text-[11px] font-semibold uppercase tracking-wide text-zinc-500">As equations</div>
          {step.M.map((row, i) => (
            <div key={i} className={`rounded px-1 transition-colors duration-300 ${step.rows.includes(i) ? "bg-amber-100" : ""}`} style={{ color: row.slice(0, 3).every((v) => Math.abs(v) < 1e-10) && Math.abs(row[3]) > 1e-9 ? C.red : C.ink }}>
              {equation(row)}
            </div>
          ))}
          {last && result.solution && <div className="mt-2 font-semibold" style={{ color: mix(C.green, "#000000", 0.1) }}>(x, y, z) = ({result.solution.map(frac).join(", ")})</div>}
        </div>
      </div>
    </Figure>
  );
}
