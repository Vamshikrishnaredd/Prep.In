"use client";

import { useState } from "react";
import { Arrow, Dot, Label, Legend, Plot } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { MatrixView, type CellStyle } from "@/components/viz/matrix";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { I2, lerpMat2, mat2, mul2, type Mat2, type Vec2 } from "@/lib/linalg";
import { fmt } from "@/lib/format";
import { GridLines, I_COLOR, J_COLOR, m2rows, Shape, SHAPE_COLOR, usePlayhead } from "./_shared";
import { num, rot, smooth, vecStr } from "./_math";

const ROW_TINT = mix(C.blue, "#ffffff", 0.8);
const COL_TINT = mix(C.orange, "#ffffff", 0.78);
const OUT_TINT = mix(C.aqua, "#ffffff", 0.75);

// ------------------------------------------------------------------
// 1. Row times column, one term at a time.
// ------------------------------------------------------------------

const A0 = [
  [2, -1, 0],
  [1, 3, 2],
  [0, 1, -2],
];
const B0 = [
  [1, 4],
  [2, -1],
  [3, 0],
];

const sub = (k: number) => "₀₁₂₃₄₅₆₇₈₉"[k];

export function RowColumnProduct() {
  const [A, setA] = useState<number[][]>(A0);
  const [B, setB] = useState<number[][]>(B0);
  const st = useStepper(19, { interval: 800 });
  const k = st.i;
  const cell = k === 0 ? -1 : Math.floor((k - 1) / 3);
  const term = k === 0 ? -1 : (k - 1) % 3;
  const ci = cell >= 0 ? Math.floor(cell / 2) : -1;
  const cj = cell >= 0 ? cell % 2 : -1;
  const full = A.map((row) => [0, 1].map((j) => row.reduce((acc, a, t) => acc + a * B[t][j], 0)));
  const partial = cell >= 0 ? A[ci].slice(0, term + 1).reduce((acc, a, t) => acc + a * B[t][cj], 0) : 0;

  const Cshow = full.map((row, i) =>
    row.map((v, j) => {
      const idx = i * 2 + j;
      if (idx < cell) return v;
      if (idx === cell) return partial;
      return "·";
    }),
  );

  const aStyle = (i: number, j: number): CellStyle | undefined =>
    i === ci ? { bg: j === term ? C.blue : ROW_TINT, color: j === term ? "#ffffff" : C.ink, bold: j === term } : undefined;
  const bStyle = (i: number, j: number): CellStyle | undefined =>
    j === cj ? { bg: i === term ? C.orange : COL_TINT, color: i === term ? "#ffffff" : C.ink, bold: i === term } : undefined;
  const cStyle = (i: number, j: number): CellStyle | undefined => {
    const idx = i * 2 + j;
    if (idx === cell) return { bg: OUT_TINT, ring: C.aqua, bold: true };
    if (idx < cell) return { bg: "#f4f4f5" };
    return { color: C.faint };
  };

  function randomize() {
    const r = () => Math.floor(Math.random() * 8) - 3;
    setA(A0.map((row) => row.map(r)));
    setB(B0.map((row) => row.map(r)));
    st.reset();
  }

  const story =
    k === 0 ? (
      <>
        A is 3×3 and B is 3×2, so AB is 3×2. Each entry of AB is a dot product: <strong>row i of A</strong> with <strong>column j of B</strong>. Press
        Play or Next to fill it in, one multiplication at a time.
      </>
    ) : (
      <>
        Entry ({ci + 1}, {cj + 1}) = row {ci + 1} of A · column {cj + 1} of B. Term {term + 1}: a{sub(ci + 1)}
        {sub(term + 1)} × b{sub(term + 1)}
        {sub(cj + 1)} = {num(A[ci][term])} × {num(B[term][cj])} = <strong>{num(A[ci][term] * B[term][cj])}</strong>. Running sum: {num(partial)}
        {term === 2 ? " ✓ done." : "."}
      </>
    );

  return (
    <Figure
      title="Row times column, one term at a time"
      caption="The blue row of A slides across the orange column of B: multiply matching entries, add them up, write the total into AB. Six entries × three multiplications = 18 multiply-adds in total. Use “New numbers” and predict each entry before you step."
      controls={
        <div className="space-y-3">
          <StepControls stepper={st} label={k === 0 ? "Ready" : `Entry ${cell + 1} of 6 · term ${term + 1} of 3`} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-zinc-600">Jump to entry:</span>
            {[0, 1, 2, 3, 4, 5].map((c) => (
              <Button key={c} size="sm" variant={c === cell ? "primary" : "secondary"} onClick={() => st.set(c * 3 + 3)}>
                ({Math.floor(c / 2) + 1},{(c % 2) + 1})
              </Button>
            ))}
            <div className="flex-1" />
            <Button size="sm" variant="ghost" onClick={randomize}>
              New numbers
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 overflow-x-auto">
        <div className="flex min-w-max items-center justify-center gap-3 py-2">
          <MatrixView data={A} cellStyle={aStyle} label="A (3×3)" size="lg" />
          <span className="text-xl text-zinc-400">×</span>
          <MatrixView data={B} cellStyle={bStyle} label="B (3×2)" size="lg" />
          <span className="text-xl text-zinc-400">=</span>
          <MatrixView data={Cshow} cellStyle={cStyle} label="AB (3×2)" size="lg" />
        </div>
      </div>
      <div className="mt-3 flex min-h-[2.5rem] flex-wrap items-center justify-center gap-1.5 font-mono text-[14px]">
        {cell >= 0 &&
          [0, 1, 2].map((t) => (
            <span key={`${cell}-${t}`} className="flex items-center gap-1.5">
              {t > 0 && <span className="text-zinc-400">+</span>}
              <span
                className={`rounded-md px-2 py-1 transition-colors ${t <= term ? "pi-pop bg-zinc-100 text-zinc-900" : "text-zinc-300"} ${t === term ? "ring-2 ring-indigo-300" : ""}`}
              >
                <span style={{ color: t <= term ? C.blue : undefined }}>{num(A[ci][t])}</span>×<span style={{ color: t <= term ? C.orange : undefined }}>{num(B[t][cj])}</span>
              </span>
            </span>
          ))}
        {cell >= 0 && (
          <>
            <span className="text-zinc-400">=</span>
            <span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-800">{term === 2 ? num(partial) : `${num(partial)} so far`}</span>
          </>
        )}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Shape checker.
// ------------------------------------------------------------------

function Block({ rows, cols, color, hiRow, hiCol, onCell, label, ok = true }: { rows: number; cols: number; color: string; hiRow?: number; hiCol?: number; onCell?: (i: number, j: number) => void; label: string; ok?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cols}, 20px)` }}>
        {Array.from({ length: rows * cols }, (_, idx) => {
          const i = Math.floor(idx / cols);
          const j = idx % cols;
          const hi = i === hiRow || j === hiCol;
          const both = i === hiRow && j === hiCol;
          const background = both ? C.ink : hi ? color : mix(color, "#ffffff", ok ? 0.78 : 0.9);
          // Decorative cells (no onCell) are plain spans, so screen readers don't announce empty buttons.
          if (!onCell) return <span key={idx} aria-hidden className="size-5 rounded-[4px] transition-colors duration-200" style={{ background }} />;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onCell(i, j)}
              aria-label={`Entry row ${i + 1}, column ${j + 1}`}
              className="size-5 cursor-pointer rounded-[4px] transition-colors duration-200"
              style={{ background }}
            />
          );
        })}
      </div>
      <div className="font-mono text-xs font-semibold text-zinc-600">{label}</div>
    </div>
  );
}

const SIZES = [1, 2, 3, 4, 5, 6] as const;

function DimPicker({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return <Segmented size="sm" label={label} value={value} onChange={onChange} options={SIZES.map((v) => ({ value: v, label: String(v) }))} />;
}

export function ShapeChecker() {
  const [m, setM] = useState(4);
  const [n, setN] = useState(3);
  const [p, setP] = useState(3);
  const [q, setQ] = useState(2);
  const [sel, setSel] = useState<[number, number]>([0, 0]);
  const ok = n === p;
  const okBA = q === m;
  const si = Math.min(sel[0], m - 1);
  const sj = Math.min(sel[1], q - 1);

  function preset(a: number, b: number, c: number, d: number) {
    setM(a);
    setN(b);
    setP(c);
    setQ(d);
    setSel([0, 0]);
  }

  return (
    <Figure
      title="Do the shapes fit?"
      caption={
        <>
          An (m×n)·(p×q) product needs <strong>n = p</strong>: each row of A (n numbers) is dotted with a column of B (p numbers). The result takes the
          outer dimensions, m×q. Click any cell of the result to see which row and column produce it. Then try the presets: the same two vectors give a
          single number one way round and a whole matrix the other.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-wrap gap-3">
              <DimPicker label="A rows m" value={m} onChange={setM} />
              <DimPicker label="A cols n" value={n} onChange={setN} />
            </div>
            <div className="flex flex-wrap gap-3">
              <DimPicker label="B rows p" value={p} onChange={setP} />
              <DimPicker label="B cols q" value={q} onChange={setQ} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => preset(1, 4, 4, 1)}>
              row · column (1×4)(4×1)
            </Button>
            <Button size="sm" onClick={() => preset(4, 1, 1, 4)}>
              column · row (4×1)(1×4)
            </Button>
            <Button size="sm" onClick={() => preset(5, 3, 3, 2)}>
              data × weights (5×3)(3×2)
            </Button>
            <Button size="sm" onClick={() => preset(2, 3, 2, 3)}>
              mismatch (2×3)(2×3)
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="AB" value={ok ? `${m}×${q}` : "undefined"} color={ok ? C.green : C.red} />
            <Readout label="BA" value={okBA ? `${p}×${n}` : "undefined"} color={okBA ? C.green : C.red} />
            <Readout label="multiplies for AB" value={ok ? m * n * q : "—"} sub="m · n · q" />
            <Readout label="adds for AB" value={ok ? m * q * (n - 1) : "—"} sub="m · q · (n − 1)" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {ok ? (
          m === 1 && q === 1 ? (
            <>Row times column: the inner dimensions match and the outer ones are 1, so the answer is a single number. That&apos;s the dot product.</>
          ) : n === 1 ? (
            <>Column times row: inner dimension 1, so each entry is a single product aᵢbⱼ. The result is an {m}×{q} outer product of rank 1.</>
          ) : (
            <>
              Inner dimensions match ({n} = {p}). Entry ({si + 1}, {sj + 1}) of AB is row {si + 1} of A · column {sj + 1} of B: {n} multiplications.
              {okBA ? ` BA also exists, but it is ${p}×${n}${p === m && n === q ? " (same shape, usually different numbers)" : ""}.` : " BA does not exist: B's columns don't match A's rows."}
            </>
          )
        ) : (
          <>
            A row of A has {n} numbers but a column of B has {p}. There is no way to pair them up, so AB is undefined.
          </>
        )}
      </Narration>
      <div className="mt-4 overflow-x-auto">
        <div className="flex min-w-max items-center justify-center gap-4 py-3">
          <Block rows={m} cols={n} color={C.blue} hiRow={ok ? si : undefined} label={`A: ${m}×${n}`} />
          <span className="text-xl text-zinc-400">×</span>
          <Block rows={p} cols={q} color={C.orange} hiCol={ok ? sj : undefined} label={`B: ${p}×${q}`} />
          <span className="text-xl text-zinc-400">=</span>
          {ok ? (
            <div key={`${m}-${q}`} className="pi-pop">
              <Block rows={m} cols={q} color={C.aqua} hiRow={si} hiCol={sj} onCell={(i, j) => setSel([i, j])} label={`AB: ${m}×${q}`} />
            </div>
          ) : (
            <div className="flex h-20 w-28 items-center justify-center rounded-xl border-2 border-dashed border-rose-300 bg-rose-50 text-center text-xs font-semibold text-rose-700">
              {n} ≠ {p}
              <br />
              no product
            </div>
          )}
        </div>
        <div className="mt-1 text-center font-mono text-sm">
          <span className="text-zinc-500">({m}×</span>
          <span className={ok ? "font-bold text-emerald-700" : "font-bold text-rose-600"}>{n}</span>
          <span className="text-zinc-500">)·(</span>
          <span className={ok ? "font-bold text-emerald-700" : "font-bold text-rose-600"}>{p}</span>
          <span className="text-zinc-500">×{q})</span>
          <span className="text-zinc-400"> → </span>
          <span className="font-semibold text-zinc-800">{ok ? `${m}×${q}` : "✗"}</span>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Composition: AB vs BA.
// ------------------------------------------------------------------

const TRANSFORMS: { id: string; label: string; M: Mat2 }[] = [
  { id: "rot90", label: "Rotate 90°", M: mat2(0, -1, 1, 0) },
  { id: "rot45", label: "Rotate 45°", M: rot(Math.PI / 4) },
  { id: "shear", label: "Shear", M: mat2(1, 1, 0, 1) },
  { id: "stretch", label: "Stretch x ×2", M: mat2(2, 0, 0, 1) },
  { id: "reflect", label: "Mirror (y-axis)", M: mat2(-1, 0, 0, 1) },
  { id: "zoom", label: "Zoom ×1.5", M: mat2(1.5, 0, 0, 1.5) },
];

const close = (A: Mat2, B: Mat2) => A.every((r, i) => r.every((v, j) => Math.abs(v - B[i][j]) < 1e-9));

function stageMatrix(first: Mat2, second: Mat2, t: number): Mat2 {
  if (t <= 1) return lerpMat2(I2, first, smooth(t));
  return lerpMat2(first, mul2(second, first), smooth(t - 1));
}

function CompositionPanel({ title, first, second, t, product, productLabel }: { title: string; first: Mat2; second: Mat2; t: number; product: Mat2; productLabel: string }) {
  const M = stageMatrix(first, second, t);
  return (
    <div>
      <div className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-zinc-500">{title}</div>
      <Plot x={[-3.2, 3.2]} y={[-3.2, 3.2]} equal axes="none" grid={false} width={380} height={380} ariaLabel={title}>
        {(s) => (
          <>
            <GridLines s={s} M={I2} color={C.faint} opacity={0.35} n={6} />
            <GridLines s={s} M={M} color={C.violet} opacity={0.28} n={6} />
            <Shape s={s} M={I2} color={C.faint} fillOpacity={0.06} dash="4 3" width={1.25} />
            <Shape s={s} M={M} />
            <Arrow s={s} to={[M[0][0], M[1][0]]} color={I_COLOR} width={2.5} label="î" />
            <Arrow s={s} to={[M[0][1], M[1][1]]} color={J_COLOR} width={2.5} label="ĵ" />
          </>
        )}
      </Plot>
      <div className="mt-2 flex justify-center">
        <MatrixView data={m2rows(product)} size="sm" format={(v) => num(v)} label={productLabel} />
      </div>
    </div>
  );
}

export function CompositionOrder() {
  const [aId, setAId] = useState("rot90");
  const [bId, setBId] = useState("shear");
  const ph = usePlayhead(2, 1.1);
  const A = TRANSFORMS.find((x) => x.id === aId)!;
  const B = TRANSFORMS.find((x) => x.id === bId)!;
  const AB = mul2(A.M, B.M);
  const BA = mul2(B.M, A.M);
  const same = close(AB, BA);
  const t = ph.t;

  return (
    <Figure
      title="Order matters: AB vs BA"
      caption={
        <>
          Matrices act right to left: <strong>AB·x = A(B·x)</strong>, so B happens first. Both panels use the same two transforms in opposite orders.
          Press Play and compare the final F. Hunt for pairs that do commute: two rotations, or a rotation with a uniform zoom.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Segmented size="sm" label="A" value={aId} onChange={(v) => { setAId(v); ph.jump(0); }} options={TRANSFORMS.map((x) => ({ value: x.id, label: x.label }))} />
            <Segmented size="sm" label="B" value={bId} onChange={(v) => { setBId(v); ph.jump(0); }} options={TRANSFORMS.map((x) => ({ value: x.id, label: x.label }))} />
          </div>
          <ControlGrid cols={2}>
            <Slider label="Scrub" value={t} min={0} max={2} step={0.01} onChange={ph.jump} format={(v) => (v < 1 ? "1st transform" : v < 2 ? "2nd transform" : "done")} />
            <div className="flex items-end gap-2">
              <Button variant="primary" onClick={() => { ph.jump(0); ph.playTo(2); }}>
                ▶ Play both orders
              </Button>
              <Button variant="ghost" onClick={() => ph.jump(0)}>
                Reset
              </Button>
            </div>
          </ControlGrid>
        </div>
      }
    >
      <Narration>
        {t < 0.02
          ? `Left applies B (${B.label}) first, then A (${A.label}). Right does it the other way round.`
          : t < 1
            ? `Step 1: left applies ${B.label}, right applies ${A.label}.`
            : t < 1.98
              ? `Step 2: now each side applies the other transform.`
              : same
                ? `Same result: these two commute, so AB = BA. That is the exception, not the rule.`
                : `Different results, so AB ≠ BA. Matrix multiplication is not commutative; compare the two products below.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <CompositionPanel title={`AB: first ${B.label}, then ${A.label}`} first={B.M} second={A.M} t={t} product={AB} productLabel="AB" />
        <CompositionPanel title={`BA: first ${A.label}, then ${B.label}`} first={A.M} second={B.M} t={t} product={BA} productLabel="BA" />
      </div>
      <Legend
        className="mt-3 justify-center"
        items={[
          { label: "start", color: C.faint, dash: true },
          { label: "the F, transformed", color: SHAPE_COLOR, shape: "box" },
          { label: "where î lands", color: I_COLOR },
          { label: "where ĵ lands", color: J_COLOR },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Matrix–vector product as a weighted sum of columns (2×3).
// ------------------------------------------------------------------

const COLS: Vec2[] = [
  [2, 0.5],
  [-0.5, 1.5],
  [1, -1],
];
const COL_COLORS = [C.blue, C.orange, C.aqua];
const TARGET: Vec2 = [2, 1.5];
// Null space of [[2, -0.5, 1], [0.5, 1.5, -1]]: cross product of the two rows.
const NULL = [-1, 2.5, 3.25];
const NULL_LEN = Math.hypot(...NULL);
const NULL_UNIT = NULL.map((v) => v / NULL_LEN);

const apply = (x: readonly number[]): Vec2 => [
  COLS[0][0] * x[0] + COLS[1][0] * x[1] + COLS[2][0] * x[2],
  COLS[0][1] * x[0] + COLS[1][1] * x[1] + COLS[2][1] * x[2],
];

export function ColumnRecipe() {
  const [x, setX] = useState<number[]>([1, 0.5, 0]);
  const [sliding, setSliding] = useState(false);
  const [phase, setPhase] = useState(0);
  const [found, setFound] = useState<number[][]>([]);

  const amp = 0.9 * Math.sin(phase);
  const xs = sliding ? x.map((v, i) => v + amp * NULL_UNIT[i]) : x;
  const Ax = apply(xs);
  const miss = Math.hypot(Ax[0] - TARGET[0], Ax[1] - TARGET[1]);
  const hit = miss < 0.08;

  useAnimationFrame(sliding, (dt) => setPhase((p) => p + dt * 1.6));

  function setComp(i: number, v: number) {
    const nx = x.map((xv, k) => (k === i ? v : xv));
    setX(nx);
    const nAx = apply(nx);
    if (Math.hypot(nAx[0] - TARGET[0], nAx[1] - TARGET[1]) < 0.08 && !found.some((f) => Math.hypot(f[0] - nx[0], f[1] - nx[1], f[2] - nx[2]) < 0.25)) {
      setFound([...found, nx]);
    }
  }

  const pts: Vec2[] = [[0, 0]];
  for (let i = 0; i < 3; i++) pts.push([pts[i][0] + xs[i] * COLS[i][0], pts[i][1] + xs[i] * COLS[i][1]]);

  return (
    <Figure
      title="Ax is a recipe: how much of each column?"
      caption={
        <>
          A is 2×3, so x has three entries, one weight per column of A. Ax walks x₁ copies of column 1, then x₂ of column 2, then x₃ of column 3. Land on
          the star, then find a <em>different</em> recipe that also lands there. Three columns in a 2-D plane can&apos;t be independent, so there are
          infinitely many, and “slide along the null space” shows them all.
        </>
      }
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            {[0, 1, 2].map((i) => (
              <Slider key={i} label={`x${"₁₂₃"[i]} (weight on column ${i + 1})`} value={xs[i]} min={-2.5} max={2.5} step={0.1} disabled={sliding} onChange={(v) => setComp(i, v)} format={(v) => fmt(v, 2)} />
            ))}
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle
              label="Slide along the null space"
              checked={sliding}
              onChange={(on) => {
                if (!on) setX(xs.map((v) => Math.round(v * 100) / 100));
                setSliding(on);
              }}
            />
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => { setX([1, 0.5, 0]); setFound([]); setSliding(false); }}>
              Reset
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="Ax" value={vecStr(Ax)} sub={`row 1·x = ${fmt(Ax[0], 2)}, row 2·x = ${fmt(Ax[1], 2)}`} />
            <Readout label="distance to star" value={fmt(miss, 2)} color={hit ? C.green : undefined} />
            <Readout label="recipes found" value={found.length} sub="that hit the star" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {sliding ? (
          <>
            x is moving along n = (−1, 2.5, 3.25), where An = 0. The three arrows reshuffle, yet the endpoint Ax never moves: adding anything from the
            null space changes the recipe but not the result.
          </>
        ) : hit ? (
          <>
            <strong className="text-emerald-700">On target!</strong> x = {vecStr(xs)} gives Ax = {vecStr(Ax)}.{" "}
            {found.length < 2 ? "Now find another x that also hits the star." : `${found.length} different recipes so far: they all differ by multiples of the null-space vector (−1, 2.5, 3.25).`}
          </>
        ) : (
          <>
            Ax = {fmt(xs[0], 1)}·{vecStr(COLS[0])} + {fmt(xs[1], 1)}·{vecStr(COLS[1])} + {fmt(xs[2], 1)}·{vecStr(COLS[2])} = {vecStr(Ax)}. Steer the
            endpoint onto the star at {vecStr(TARGET)}.
          </>
        )}
      </Narration>
      <div className="mt-3">
        <Plot x={[-3.5, 5]} y={[-3, 4]} equal axes="origin" width={600} height={420} ariaLabel="Matrix-vector product as a chain of scaled columns">
          {(s) => (
            <>
              {COLS.map((c, i) => (
                <Arrow key={`c${i}`} s={s} to={c} color={COL_COLORS[i]} opacity={0.3} width={2} head={8} />
              ))}
              <path
                d={`M${s.x(TARGET[0])},${s.y(TARGET[1]) - 11}l3.2,6.8 7.3,0.9 -5.4,5 1.4,7.3 -6.5,-3.6 -6.5,3.6 1.4,-7.3 -5.4,-5 7.3,-0.9z`}
                fill={hit ? C.green : C.yellow}
                stroke={C.ink}
                strokeWidth={1}
              />
              {[0, 1, 2].map((i) => (
                <Arrow key={i} s={s} from={pts[i]} to={pts[i + 1]} color={COL_COLORS[i]} width={3.25} label={`${fmt(xs[i], 1)}·a${"₁₂₃"[i]}`} labelOffset={[6, 16]} />
              ))}
              <Arrow s={s} to={Ax} color={C.ink} width={2.5} dash="6 4" />
              <Dot s={s} x={Ax[0]} y={Ax[1]} r={6} color={C.ink} />
              <Label s={s} x={Ax[0]} y={Ax[1]} dx={10} dy={-10} color={C.ink} weight={700}>
                Ax
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "a₁ = column 1 (2, 0.5)", color: COL_COLORS[0] },
          { label: "a₂ = column 2 (−0.5, 1.5)", color: COL_COLORS[1] },
          { label: "a₃ = column 3 (1, −1)", color: COL_COLORS[2] },
          { label: "Ax", color: C.ink, dash: true },
        ]}
      />
    </Figure>
  );
}
