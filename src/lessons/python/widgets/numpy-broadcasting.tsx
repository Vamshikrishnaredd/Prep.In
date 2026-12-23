"use client";

import { useState, type ReactNode } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { Dot, FnPath, Label, Legend, Plot, VLine } from "@/components/viz/plot";
import { C, SERIES, mix } from "@/components/viz/colors";
import { mulberry32, newSeed, shuffle, type Rng } from "@/lib/rng";
import { fmt } from "@/lib/format";

// ------------------------------------------------------------------
// Shape helpers (exact NumPy broadcasting rules)
// ------------------------------------------------------------------

type Shape = number[];

/** Python repr of a shape tuple: (), (4,), (2, 3). */
function pyShape(s: readonly number[]): string {
  if (s.length === 0) return "()";
  if (s.length === 1) return `(${s[0]},)`;
  return `(${s.join(", ")})`;
}

/** NumPy's compact form used inside error messages: (4,3) (4,). */
function npErrShape(s: readonly number[]): string {
  if (s.length === 0) return "()";
  if (s.length === 1) return `(${s[0]},)`;
  return `(${s.join(",")})`;
}

type AxisStatus = "equal" | "stretchA" | "stretchB" | "both1" | "bad";
type Broadcast = {
  ok: boolean;
  nd: number;
  out: Shape;
  /** Per aligned axis (left to right): dims (null = missing, treated as 1) and status. */
  axes: { a: number | null; b: number | null; out: number | null; status: AxisStatus }[];
  error: string;
};

function broadcast(a: readonly number[], b: readonly number[]): Broadcast {
  const nd = Math.max(a.length, b.length);
  const axes: Broadcast["axes"] = [];
  let ok = true;
  for (let k = 0; k < nd; k++) {
    const da = k - (nd - a.length) >= 0 ? a[k - (nd - a.length)] : null;
    const db = k - (nd - b.length) >= 0 ? b[k - (nd - b.length)] : null;
    const ea = da ?? 1;
    const eb = db ?? 1;
    let status: AxisStatus;
    if (ea === eb) status = ea === 1 ? "both1" : "equal";
    else if (ea === 1) status = "stretchA";
    else if (eb === 1) status = "stretchB";
    else status = "bad";
    if (status === "bad") ok = false;
    axes.push({ a: da, b: db, out: status === "bad" ? null : Math.max(ea, eb), status });
  }
  const out = ok ? axes.map((x) => x.out as number) : [];
  const error = ok ? "" : `ValueError: operands could not be broadcast together with shapes ${npErrShape(a)} ${npErrShape(b)} `;
  return { ok, nd, out, axes, error };
}

const prod = (s: readonly number[]) => s.reduce((p, d) => p * d, 1);

/** Multi-index (C order) of flat position k in shape s. */
function unravel(k: number, s: readonly number[]): number[] {
  const idx = new Array(s.length).fill(0);
  let r = k;
  for (let d = s.length - 1; d >= 0; d--) {
    idx[d] = r % s[d];
    r = Math.floor(r / s[d]);
  }
  return idx;
}

function ravel(idx: readonly number[], s: readonly number[]): number {
  let k = 0;
  for (let d = 0; d < s.length; d++) k = k * s[d] + idx[d];
  return k;
}

/** Index into an operand of shape `own` for a position `idx` in the broadcast result. */
function sourceIndex(idx: readonly number[], own: readonly number[]): number[] {
  const off = idx.length - own.length;
  return own.map((d, k) => (d === 1 ? 0 : idx[k + off]));
}

/** True if the result position maps to the operand's real memory (not a virtual stretched copy). */
function isReal(idx: readonly number[], own: readonly number[]): boolean {
  const off = idx.length - own.length;
  return idx.every((v, k) => {
    const d = k - off >= 0 ? own[k - off] : 1;
    return d !== 1 || v === 0;
  });
}

function fmtIdx(idx: readonly number[]): string {
  return idx.length ? `[${idx.join(", ")}]` : "[()]";
}

// ------------------------------------------------------------------
// Small grid renderer for arrays up to 3-D
// ------------------------------------------------------------------

function Grid2({ rows, cols, render }: { rows: number; cols: number; render: (i: number, j: number) => ReactNode }) {
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 2rem)` }}>
      {Array.from({ length: rows * cols }, (_, k) => (
        <div key={k}>{render(Math.floor(k / cols), k % cols)}</div>
      ))}
    </div>
  );
}

/** Renders an nd <= 3 array as slices of 2-D grids. render gets the full multi-index. */
function GridND({ shape, render }: { shape: readonly number[]; render: (idx: number[]) => ReactNode }) {
  if (shape.length === 0) return <Grid2 rows={1} cols={1} render={() => render([])} />;
  if (shape.length === 1) return <Grid2 rows={1} cols={shape[0]} render={(_, j) => render([j])} />;
  if (shape.length === 2) return <Grid2 rows={shape[0]} cols={shape[1]} render={(i, j) => render([i, j])} />;
  return (
    <div className="flex flex-wrap gap-3">
      {Array.from({ length: shape[0] }, (_, s) => (
        <div key={s}>
          <div className="mb-0.5 font-mono text-[10px] text-zinc-400">[{s}, :, :]</div>
          <Grid2 rows={shape[1]} cols={shape[2]} render={(i, j) => render([s, i, j])} />
        </div>
      ))}
    </div>
  );
}

function Cell({
  value,
  color,
  ghost = false,
  active = false,
  empty = false,
  pop = false,
}: {
  value: ReactNode;
  color: string;
  ghost?: boolean;
  active?: boolean;
  empty?: boolean;
  pop?: boolean;
}) {
  const bg = empty ? "#ffffff" : ghost ? mix("#ffffff", color, 0.1) : mix("#ffffff", color, 0.28);
  return (
    <div
      className={`flex h-8 w-8 items-center justify-center rounded-md font-mono text-[11.5px] font-semibold tabular-nums transition-all duration-200 ${pop ? "pi-pop" : ""}`}
      style={{
        background: bg,
        color: empty ? C.faint : ghost ? mix(C.ink, "#ffffff", 0.45) : C.ink,
        border: `1.5px ${ghost || empty ? "dashed" : "solid"} ${empty ? "#d4d4d8" : ghost ? mix(color, "#ffffff", 0.35) : color}`,
        boxShadow: active ? `0 0 0 2.5px ${C.ink}` : undefined,
        transform: active ? "scale(1.08)" : undefined,
      }}
    >
      {value}
    </div>
  );
}

// ------------------------------------------------------------------
// 1. Loop vs vectorized race
// ------------------------------------------------------------------

type Op = "affine" | "sumsq";
// Illustrative cost model (nanoseconds), in line with a typical laptop running CPython 3.12 + NumPy.
const MODEL: Record<Op, { pyPer: number; pyFixed: number; npPer: number; npFixed: number; py: string; np: string }> = {
  affine: { pyPer: 60, pyFixed: 300, npPer: 1.2, npFixed: 2000, py: "[x * 2.0 + 1.0 for x in lst]", np: "arr * 2.0 + 1.0" },
  sumsq: { pyPer: 50, pyFixed: 300, npPer: 0.5, npFixed: 1000, py: "sum(x * x for x in lst)", np: "arr @ arr" },
};

function fmtTime(ns: number): string {
  if (ns < 1000) return `${fmt(ns, 0)} ns`;
  if (ns < 1e6) return `${fmt(ns / 1e3, ns < 1e4 ? 2 : 1)} µs`;
  if (ns < 1e9) return `${fmt(ns / 1e6, ns < 1e7 ? 2 : 1)} ms`;
  return `${fmt(ns / 1e9, 2)} s`;
}

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
const pow10 = (v: number) => `10${String(Math.round(v))
  .split("")
  .map((ch) => SUP[ch] ?? ch)
  .join("")}`;
const TIME_TICK: Record<number, string> = { [-1]: "100 ns", 0: "1 µs", 1: "10 µs", 2: "100 µs", 3: "1 ms", 4: "10 ms", 5: "100 ms", 6: "1 s" };

const RACE_SECONDS = 3.2;
const MEM_N = 16;
// Scattered heap slots for the Python float objects (seeded, so server and client agree).
const HEAP_SLOTS = (() => {
  const rng = mulberry32(42);
  const slots = Array.from({ length: 22 }, (_, k) => ({ x: 22 + (k % 11) * 55 + rng() * 14, y: k < 11 ? 92 : 132 }));
  return shuffle(rng, slots).slice(0, MEM_N);
})();

function MemoryLane({ kind, active, done }: { kind: "py" | "np"; active: number; done: boolean }) {
  const W = 640;
  if (kind === "py") {
    return (
      <div className="min-w-0">
        <svg viewBox={`0 0 ${W} 160`} className="block h-auto w-full" role="img" aria-label="Python list: an array of pointers to float objects scattered on the heap">
          <text x={8} y={14} fontSize={11} fill={C.muted}>
            list object: array of pointers (8 B each)
          </text>
          {HEAP_SLOTS.map((h, i) => {
            const px = 8 + i * 39 + 18;
            const on = !done && i === active;
            return (
              <g key={i}>
                <line x1={px} y1={44} x2={h.x + 22} y2={h.y - 12} stroke={on ? C.orange : "#d4d4d8"} strokeWidth={on ? 2.2 : 1} />
                <rect x={8 + i * 39} y={22} width={36} height={22} rx={4} fill={on ? mix("#ffffff", C.orange, 0.35) : "#f4f4f5"} stroke={on ? C.orange : "#d4d4d8"} />
                <text x={px} y={37} fontSize={10} textAnchor="middle" fill={C.text} fontFamily="monospace">
                  •→
                </text>
                <rect x={h.x} y={h.y - 12} width={44} height={26} rx={4} fill={on ? mix("#ffffff", C.orange, 0.35) : "#ffffff"} stroke={on ? C.orange : C.faint} />
                <text x={h.x + 22} y={h.y + 5} fontSize={10} textAnchor="middle" fill={C.text} fontFamily="monospace">
                  {i}.0
                </text>
              </g>
            );
          })}
          <text x={8} y={156} fontSize={11} fill={C.muted}>
            heap: each float is a separate 24-byte object (refcount, type pointer, value), wherever the allocator put it
          </text>
        </svg>
      </div>
    );
  }
  const lo = Math.floor(active / 4) * 4;
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${W} 74`} className="block h-auto w-full" role="img" aria-label="NumPy array: one contiguous buffer of raw doubles processed four at a time">
        <text x={8} y={14} fontSize={11} fill={C.muted}>
          one contiguous buffer of raw float64 (8 B each), no per-element objects
        </text>
        {Array.from({ length: MEM_N }, (_, i) => {
          const on = !done && i >= lo && i < lo + 4;
          return (
            <g key={i}>
              <rect x={8 + i * 39} y={24} width={39} height={26} fill={on ? mix("#ffffff", C.blue, 0.4) : "#ffffff"} stroke={on ? C.blue : C.faint} />
              <text x={8 + i * 39 + 19.5} y={41} fontSize={10} textAnchor="middle" fill={C.text} fontFamily="monospace">
                {i}.0
              </text>
            </g>
          );
        })}
        {!done && (
          <rect x={8 + lo * 39} y={21} width={156} height={32} rx={5} fill="none" stroke={C.blue} strokeWidth={2.5} className="transition-all duration-75" />
        )}
        <text x={8} y={68} fontSize={11} fill={C.muted}>
          SIMD: one AVX2 instruction handles 4 doubles (outlined), AVX-512 handles 8
        </text>
      </svg>
    </div>
  );
}

export function VectorRace() {
  const [logN, setLogN] = useState(6);
  const [op, setOp] = useState<Op>("affine");
  const [t, setT] = useState(0);
  const [racing, setRacing] = useState(false);

  const n = Math.round(10 ** logN);
  const m = MODEL[op];
  const tPy = m.pyFixed + m.pyPer * n;
  const tNp = m.npFixed + m.npPer * n;
  const tMax = Math.max(tPy, tNp);
  const sim = (t / RACE_SECONDS) * tMax;
  const ePy = Math.min(tPy, sim);
  const eNp = Math.min(tNp, sim);
  const pPy = ePy / tPy;
  const pNp = eNp / tNp;
  const started = t > 0;
  const crossover = (m.npFixed - m.pyFixed) / (m.pyPer - m.npPer);

  useAnimationFrame(racing, (dt) => {
    const nt = t + dt;
    if (nt >= RACE_SECONDS) {
      setT(RACE_SECONDS);
      setRacing(false);
    } else setT(nt);
  });

  function reset() {
    setT(0);
    setRacing(false);
  }

  const speedup = tPy / tNp;
  const lanes = [
    { key: "py" as const, name: "Python loop", code: m.py, total: tPy, el: ePy, p: pPy, color: C.orange },
    { key: "np" as const, name: "NumPy", code: m.np, total: tNp, el: eNp, p: pNp, color: C.blue },
  ];
  const winner = tPy < tNp ? "py" : "np";

  const story = !started
    ? `Press Race. Both lanes process n = ${n.toLocaleString("en-US")} numbers with the same arithmetic.`
    : racing
      ? pNp >= 1 && pPy < 1
        ? `NumPy finished in ${fmtTime(tNp)}. The Python loop is still walking pointers, one boxed float at a time.`
        : pPy >= 1 && pNp < 1
          ? `Python finished first: at n = ${n}, NumPy's fixed call overhead (${fmtTime(m.npFixed)}) is bigger than the whole loop.`
          : "Racing…"
      : speedup >= 1
        ? `NumPy wins by ${fmt(speedup, speedup < 10 ? 1 : 0)}×. Same math, but one compiled loop over raw doubles instead of ${n.toLocaleString("en-US")} trips through the interpreter.`
        : `Python wins (${fmt(1 / speedup, 1)}× faster). Below roughly ${Math.round(crossover)} elements, NumPy's per-call overhead dominates.`;

  return (
    <Figure
      title="Race: Python loop vs NumPy"
      caption={
        <>
          Drag n from 10 to 10 million and race. Watch the memory pictures: the loop chases a pointer to a separate heap object for every element,
          while NumPy streams through one contiguous buffer several values per instruction. Timings come from a simple cost model calibrated to a
          typical laptop (your machine will differ by a small factor, not the shape of the curves).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Number of elements n"
              value={logN}
              min={1}
              max={7}
              step={0.25}
              onChange={(v) => {
                setLogN(v);
                reset();
              }}
              format={(v) => Math.round(10 ** v).toLocaleString("en-US")}
            />
            <Segmented
              label="Operation"
              value={op}
              onChange={(v) => {
                setOp(v);
                reset();
              }}
              options={[
                { value: "affine", label: "x·2 + 1 (elementwise)" },
                { value: "sumsq", label: "Σ x² (reduction)" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Python loop" value={fmtTime(tPy)} color={C.orange} sub={`≈ ${m.pyPer} ns per element`} />
            <Readout label="NumPy" value={fmtTime(tNp)} color={C.blue} sub={`${fmtTime(m.npFixed)} call + ${m.npPer} ns/elt`} />
            <Readout label="Speedup" value={speedup >= 1 ? `${fmt(speedup, speedup < 10 ? 1 : 0)}×` : `${fmt(speedup, 2)}×`} sub={speedup >= 1 ? "NumPy faster" : "Python faster"} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={reset} variant="ghost">
              Reset
            </Button>
            <div className="flex-1" />
            <Button
              variant="primary"
              onClick={() => {
                setT(0);
                setRacing(true);
              }}
            >
              {started && !racing ? "Race again" : "Race"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 space-y-4">
        {lanes.map((L) => {
          const processed = Math.floor(L.p * n);
          const done = L.p >= 1;
          return (
            <div key={L.key} className="rounded-xl border border-zinc-200 p-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="size-2.5 rounded-full" style={{ background: L.color }} />
                <span className="text-sm font-semibold text-zinc-900">{L.name}</span>
                <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[12px] text-zinc-700">{L.code}</code>
                <div className="flex-1" />
                {done && started && L.key === winner && (
                  <span className="pi-pop rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">Winner</span>
                )}
                <span className="font-mono text-[13px] font-semibold tabular-nums text-zinc-900">{fmtTime(L.el)}</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-zinc-100">
                <div className="h-full rounded-full" style={{ width: `${L.p * 100}%`, background: L.color }} />
              </div>
              <div className="mt-1 text-[11px] text-zinc-500 tabular-nums">
                {processed.toLocaleString("en-US")} / {n.toLocaleString("en-US")} elements
              </div>
              <div className="mt-2">
                <MemoryLane kind={L.key} active={processed % MEM_N} done={done || !started} />
              </div>
              <ul className="mt-1 grid gap-x-4 text-[12px] leading-5 text-zinc-600 sm:grid-cols-2">
                {L.key === "py" ? (
                  <>
                    <li>• ~9 bytecode instructions dispatched per element</li>
                    <li>• type check + unbox every operand, at every step</li>
                    <li>• a new float object allocated per intermediate result</li>
                    <li>• refcount updates and a pointer chase to the heap</li>
                  </>
                ) : (
                  <>
                    <li>• dtype checked once per call, then a tight C loop</li>
                    <li>• raw doubles: no boxing, no refcounts</li>
                    <li>• SIMD: 4–8 values per CPU instruction</li>
                    <li>• sequential reads the prefetcher can predict</li>
                  </>
                )}
              </ul>
            </div>
          );
        })}
        <div>
          <div className="mb-1 text-[12px] font-medium text-zinc-600">Time vs n (log–log). The dashed line marks your n.</div>
          <Plot
            x={[1, 7]}
            y={[-1, 6]}
            height={250}
            xLabel="n (elements)"
            yLabel="time"
            xTicks={[1, 2, 3, 4, 5, 6, 7]}
            yTicks={[-1, 0, 1, 2, 3, 4, 5, 6]}
            formatX={pow10}
            formatY={(v) => TIME_TICK[Math.round(v)] ?? ""}
            margin={{ left: 64 }}
            ariaLabel="Log-log plot of run time versus n for a Python loop and NumPy"
          >
            {(s) => (
              <>
                <FnPath s={s} f={(x) => Math.log10((m.pyFixed + m.pyPer * 10 ** x) / 1000)} color={C.orange} width={2.5} />
                <FnPath s={s} f={(x) => Math.log10((m.npFixed + m.npPer * 10 ** x) / 1000)} color={C.blue} width={2.5} dash="7 4" />
                <VLine s={s} x={logN} color={C.ink} />
                <Dot s={s} x={logN} y={Math.log10(tPy / 1000)} color={C.orange} />
                <Dot s={s} x={logN} y={Math.log10(tNp / 1000)} color={C.blue} />
                <Dot s={s} x={Math.log10(crossover)} y={Math.log10((m.pyFixed + m.pyPer * crossover) / 1000)} r={4} color={C.ink} />
                <Label s={s} x={Math.log10(crossover)} y={Math.log10((m.pyFixed + m.pyPer * crossover) / 1000)} dx={8} dy={16} color={C.text} size={11}>
                  crossover ≈ {Math.round(crossover)} elements
                </Label>
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "Python loop", color: C.orange },
              { label: "NumPy (vectorized)", color: C.blue, dash: true },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Broadcasting shape aligner
// ------------------------------------------------------------------

const PRESETS: { label: string; a: Shape; b: Shape }[] = [
  { label: "(3, 1) + (4,)", a: [3, 1], b: [4] },
  { label: "(2, 3) + (3,)", a: [2, 3], b: [3] },
  { label: "(4, 3) + (4,)", a: [4, 3], b: [4] },
  { label: "(4, 3) + (4, 1)", a: [4, 3], b: [4, 1] },
  { label: "(1, 4) + (3, 1)", a: [1, 4], b: [3, 1] },
  { label: "(2, 1, 3) + (4, 1)", a: [2, 1, 3], b: [4, 1] },
  { label: "() + (2, 3)", a: [], b: [2, 3] },
];

const STATUS_TEXT: Record<AxisStatus, { text: string; color: string }> = {
  equal: { text: "equal ✓", color: C.green },
  both1: { text: "both 1 ✓", color: C.green },
  stretchA: { text: "stretch A", color: C.blue },
  stretchB: { text: "stretch B", color: C.orange },
  bad: { text: "mismatch ✗", color: C.red },
};

function ShapeEditor({ name, shape, color, onChange }: { name: string; shape: Shape; color: string; onChange: (s: Shape) => void }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-zinc-700">
        <span className="size-2.5 rounded-sm" style={{ background: color }} />
        Shape of {name} <span className="text-xs font-normal text-zinc-400">(click a dim to cycle 1–4)</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-sm">
        <Button size="sm" variant="ghost" disabled={shape.length >= 3} onClick={() => onChange([1, ...shape])} title="Add a leading dimension">
          + dim
        </Button>
        <span className="text-zinc-400">(</span>
        {shape.map((d, k) => (
          <button
            key={k}
            type="button"
            onClick={() => onChange(shape.map((x, j) => (j === k ? (x % 4) + 1 : x)))}
            className="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-semibold text-zinc-900 shadow-xs hover:border-indigo-400"
            aria-label={`Dimension ${k} of ${name}: ${d}. Click to change.`}
          >
            {d}
          </button>
        ))}
        {shape.length === 1 && <span className="text-zinc-400">,</span>}
        <span className="text-zinc-400">)</span>
        <Button size="sm" variant="ghost" disabled={shape.length === 0} onClick={() => onChange(shape.slice(1))} title="Remove the leading dimension">
          − dim
        </Button>
      </div>
    </div>
  );
}

function aVal(k: number) {
  return 10 * (k + 1);
}
function bVal(k: number) {
  return k + 1;
}

export function BroadcastAligner() {
  const [a, setA] = useState<Shape>([3, 1]);
  const [b, setB] = useState<Shape>([4]);
  const bc = broadcast(a, b);
  const N = bc.ok ? prod(bc.out) : 0;
  const st = useStepper(bc.ok ? N + 2 : 2, { interval: 420 });
  const step = st.i;
  const stretched = step >= 1;
  const cur = step - 2; // index of the result cell being computed
  const curIdx = bc.ok && cur >= 0 ? unravel(cur, bc.out) : null;

  function load(na: Shape, nb: Shape) {
    setA(na);
    setB(nb);
    st.reset();
  }

  let story: ReactNode;
  if (step === 0) {
    story = (
      <>
        <strong>Step 1, align right.</strong> Write the shapes right-aligned and pad the shorter one with 1s on the left (shown as ·). Then compare
        column by column: each pair must be <em>equal</em>, or one of them must be <em>1</em>.
      </>
    );
  } else if (!bc.ok) {
    const badAxes = bc.axes.map((x, k) => (x.status === "bad" ? k - bc.nd : null)).filter((x) => x !== null);
    story = (
      <>
        <strong>Mismatch on axis {badAxes.join(", ")}.</strong> Neither size is 1, so NumPy can&apos;t stretch either side and refuses. Fix it by
        reshaping, e.g. adding a length-1 axis with <code>[:, None]</code> so the sizes line up where you mean them to.
      </>
    );
  } else if (step === 1) {
    story = (
      <>
        <strong>Step 2, stretch.</strong> Every size-1 (or missing) axis is repeated to match: faded dashed cells are <em>virtual copies</em>. No
        memory is copied; NumPy just uses a stride of 0 on that axis. Result shape: <code>{pyShape(bc.out)}</code>.
      </>
    );
  } else if (curIdx) {
    const ia = sourceIndex(curIdx, a);
    const ib = sourceIndex(curIdx, b);
    const va = aVal(ravel(ia, a));
    const vb = bVal(ravel(ib, b));
    const virtA = !isReal(curIdx, a);
    const virtB = !isReal(curIdx, b);
    story = (
      <>
        <strong>out{fmtIdx(curIdx)}</strong> = A{fmtIdx(ia)} + B{fmtIdx(ib)} = {va} + {vb} = <strong>{va + vb}</strong>.{" "}
        {virtA && virtB
          ? "Both values come from virtual copies: on every stretched axis the index is pinned to 0."
          : virtA
            ? "A's value comes from a virtual copy: on its stretched axes the index is pinned to 0."
            : virtB
              ? "B's value comes from a virtual copy: on its stretched axes the index is pinned to 0."
              : "Both values are read from real memory here."}
      </>
    );
  }

  const renderOperand = (own: Shape, color: string, val: (k: number) => number) => {
    if (!stretched || !bc.ok) {
      return <GridND shape={own} render={(idx) => <Cell value={val(ravel(idx, own))} color={color} />} />;
    }
    return (
      <GridND
        shape={bc.out}
        render={(idx) => {
          const real = isReal(idx, own);
          const src = sourceIndex(idx, own);
          const active = !!curIdx && ravel(idx, bc.out) === cur;
          return <Cell value={val(ravel(src, own))} color={color} ghost={!real} pop={!real} active={active} />;
        }}
      />
    );
  };

  return (
    <Figure
      title="Broadcasting shape aligner"
      caption={
        <>
          Pick a preset or edit the shapes (click a dimension to cycle it). A&apos;s values are multiples of 10 and B&apos;s are 1, 2, 3, … so every result
          cell tells you which two elements were added: 23 = 20 from A + 3 from B. Step through to watch the result fill cell by cell.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => {
              const on = pyShape(p.a) === pyShape(a) && pyShape(p.b) === pyShape(b);
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => load(p.a, p.b)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[12px] font-medium transition-colors ${
                    on ? "border-indigo-300 bg-indigo-50 text-indigo-800" : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <ControlGrid cols={2}>
            <ShapeEditor name="A" shape={a} color={C.blue} onChange={(s) => load(s, b)} />
            <ShapeEditor name="B" shape={b} color={C.orange} onChange={(s) => load(a, s)} />
          </ControlGrid>
          <StepControls stepper={st} label={step === 0 ? "Align" : step === 1 ? (bc.ok ? "Stretch" : "Error") : `Compute cell ${cur + 1} of ${N}`} />
        </div>
      }
    >
      <Narration>{story}</Narration>

      <div className="mt-4 overflow-x-auto">
        <table className="mx-auto border-separate border-spacing-x-1 font-mono text-[13px]">
          <thead>
            <tr className="text-[11px] text-zinc-400">
              <th className="pr-3 text-right font-medium">axis</th>
              {bc.axes.map((_, k) => (
                <th key={k} className="w-20 text-center font-medium">
                  {k - bc.nd}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="pr-3 text-right text-[12px] font-semibold" style={{ color: C.blue }}>
                A {pyShape(a)}
              </td>
              {bc.axes.map((x, k) => (
                <td key={k} className="rounded-md bg-zinc-50 py-1 text-center font-semibold text-zinc-900">
                  {x.a ?? <span className="text-zinc-400">·</span>}
                </td>
              ))}
            </tr>
            <tr>
              <td className="pr-3 text-right text-[12px] font-semibold" style={{ color: C.orange }}>
                B {pyShape(b)}
              </td>
              {bc.axes.map((x, k) => (
                <td key={k} className="rounded-md bg-zinc-50 py-1 text-center font-semibold text-zinc-900">
                  {x.b ?? <span className="text-zinc-400">·</span>}
                </td>
              ))}
            </tr>
            <tr>
              <td className="pr-3 text-right text-[12px] text-zinc-500">rule</td>
              {bc.axes.map((x, k) => (
                <td key={k} className="py-1 text-center text-[11px] font-semibold" style={{ color: STATUS_TEXT[x.status].color }}>
                  {STATUS_TEXT[x.status].text}
                </td>
              ))}
            </tr>
            <tr>
              <td className="pr-3 text-right text-[12px] font-semibold text-zinc-900">result</td>
              {bc.axes.map((x, k) => (
                <td
                  key={k}
                  className="rounded-md py-1 text-center font-bold"
                  style={{ background: x.status === "bad" ? mix("#ffffff", C.red, 0.15) : mix("#ffffff", C.aqua, 0.18), color: x.status === "bad" ? C.red : C.ink }}
                >
                  {x.out ?? "✗"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        {bc.nd === 0 && <p className="mt-2 text-center text-xs text-zinc-500">Both operands are scalars: the result is a scalar too.</p>}
      </div>

      {bc.ok || step === 0 ? (
        <div className="mt-5 flex flex-wrap items-start justify-center gap-x-4 gap-y-4">
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: C.blue }}>
              A {stretched && bc.ok ? `stretched to ${pyShape(bc.out)}` : pyShape(a)}
            </div>
            {renderOperand(a, C.blue, aVal)}
          </div>
          <div className="self-center pt-4 text-xl font-semibold text-zinc-400">+</div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: C.orange }}>
              B {stretched && bc.ok ? `stretched to ${pyShape(bc.out)}` : pyShape(b)}
            </div>
            {renderOperand(b, C.orange, bVal)}
          </div>
          {bc.ok && stretched && (
            <>
              <div className="self-center pt-4 text-xl font-semibold text-zinc-400">=</div>
              <div>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: C.green }}>
                  result {pyShape(bc.out)}
                </div>
                <GridND
                  shape={bc.out}
                  render={(idx) => {
                    const k = ravel(idx, bc.out);
                    const filled = k <= cur;
                    const v = aVal(ravel(sourceIndex(idx, a), a)) + bVal(ravel(sourceIndex(idx, b), b));
                    return <Cell value={filled ? v : "?"} color={C.aqua} empty={!filled} active={k === cur} pop={k === cur} />;
                  }}
                />
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="pi-pop mt-5 overflow-x-auto rounded-xl bg-zinc-900 px-4 py-3 font-mono text-[13px] text-rose-300">
          <div className="text-zinc-500">&gt;&gt;&gt; np.ones({pyShape(a)}) + np.ones({pyShape(b)})</div>
          <div className="whitespace-pre max-sm:whitespace-pre-wrap">{bc.error}</div>
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Shape prediction game
// ------------------------------------------------------------------

type Round = { a: Shape; b: Shape; options: string[]; answer: string };

function makeRound(rng: Rng): Round {
  const nd = 2 + Math.floor(rng() * 2); // result ndim 2..3
  const out = Array.from({ length: nd }, () => 2 + Math.floor(rng() * 5)); // 2..6
  const take = (len: number) => out.slice(nd - len).map((d) => (rng() < 0.35 ? 1 : d));
  const a = take(nd - (rng() < 0.4 ? 1 : 0));
  const b = take(1 + Math.floor(rng() * nd));
  if (rng() < 0.35) {
    // Corrupt one trailing-aligned axis of b so it mismatches a.
    const k = b.length - 1 - Math.floor(rng() * Math.min(b.length, a.length));
    const ak = a[a.length - (b.length - k)];
    if (ak !== undefined && ak !== 1) b[k] = ak === 6 ? 5 : ak + 1;
  }
  const bc = broadcast(a, b);
  const answer = bc.ok ? pyShape(bc.out) : "ValueError";
  const cands: string[] = [];
  const add = (s: string) => {
    if (s !== answer && !cands.includes(s)) cands.push(s);
  };
  add("ValueError");
  // Left-aligned (wrong) alignment.
  const la = [...a, ...new Array(Math.max(0, b.length - a.length)).fill(1)];
  const lb = [...b, ...new Array(Math.max(0, a.length - b.length)).fill(1)];
  const left = broadcast(la, lb);
  if (left.ok) add(pyShape(left.out));
  // Element-wise max of the right-aligned shapes, ignoring the rules.
  add(pyShape(bc.axes.map((x) => Math.max(x.a ?? 1, x.b ?? 1))));
  // Just the longer operand's shape.
  add(pyShape(a.length >= b.length ? a : b));
  let guard = 0;
  while (cands.length < 3 && guard++ < 30) add(pyShape(out.map((d) => (rng() < 0.5 ? d : 1 + Math.floor(rng() * 6)))));
  const options = shuffle(rng, [answer, ...cands.slice(0, 3)]);
  return { a, b, options, answer };
}

const FIRST_ROUND = makeRound(mulberry32(2024));

export function ShapeQuiz() {
  const [round, setRound] = useState<Round>(FIRST_ROUND);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0, best: 0 });
  const bc = broadcast(round.a, round.b);

  function pick(o: string) {
    if (picked) return;
    setPicked(o);
    const ok = o === round.answer;
    const streak = ok ? score.streak + 1 : 0;
    setScore({ right: score.right + (ok ? 1 : 0), total: score.total + 1, streak, best: Math.max(score.best, streak) });
  }

  function next() {
    setRound(makeRound(mulberry32(newSeed())));
    setPicked(null);
  }

  return (
    <Figure
      title="Game: predict the shape"
      caption="Read both shapes right to left, column by column, before you click. Interviewers love asking for the output shape of a broadcast before any code runs."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Readouts cols={3}>
            <Readout label="Score" value={`${score.right} / ${score.total}`} />
            <Readout label="Streak" value={score.streak} />
            <Readout label="Best streak" value={score.best} />
          </Readouts>
          <div className="flex-1" />
          <Button variant="primary" onClick={next}>
            {picked ? "Next pair →" : "Skip"}
          </Button>
        </div>
      }
    >
      <div className="rounded-xl bg-zinc-900 px-4 py-3 font-mono text-[14px] text-zinc-100">
        <span className="text-zinc-500">&gt;&gt;&gt; </span>
        (np.ones(<span className="text-sky-300">{pyShape(round.a)}</span>) + np.ones(<span className="text-orange-300">{pyShape(round.b)}</span>)).shape
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {round.options.map((o) => {
          const isAns = o === round.answer;
          const isPick = o === picked;
          const style = !picked
            ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40"
            : isAns
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : isPick
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-zinc-200 bg-white opacity-50";
          return (
            <button key={o} type="button" disabled={!!picked} onClick={() => pick(o)} className={`rounded-xl border px-4 py-2.5 text-left font-mono text-[14px] font-semibold transition-colors ${style}`}>
              {o}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="pi-pop mt-3">
          <Narration>
            {picked === round.answer ? "Correct. " : "Not quite. "}
            Right-aligned:{" "}
            {bc.axes.map((x, k) => (
              <span key={k} className="mr-2 inline-block font-mono text-[13px]">
                {x.a ?? "·"}/{x.b ?? "·"}→<span style={{ color: STATUS_TEXT[x.status].color }}>{x.out ?? "✗"}</span>
              </span>
            ))}
            {bc.ok ? (
              <>
                so the result is <code>{pyShape(bc.out)}</code>.
              </>
            ) : (
              <>
                : a pair of unequal sizes with neither equal to 1, so NumPy raises <code>ValueError</code>.
              </>
            )}
          </Narration>
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. axis= collapser
// ------------------------------------------------------------------

type Agg = "sum" | "mean" | "max";
type AxisOpt = "none" | "0" | "1" | "2";

function reduce(vals: number[], agg: Agg) {
  if (agg === "sum") return vals.reduce((p, v) => p + v, 0);
  if (agg === "mean") return vals.reduce((p, v) => p + v, 0) / vals.length;
  return Math.max(...vals);
}

/** Nested-list repr (like .tolist()) of a flat C-order array. */
function toList(flat: number[], shape: readonly number[], f: (v: number) => string): string {
  if (shape.length === 0) return f(flat[0]);
  const [d, ...rest] = shape;
  const size = prod(rest);
  return `[${Array.from({ length: d }, (_, i) => toList(flat.slice(i * size, (i + 1) * size), rest, f)).join(", ")}]`;
}

export function AxisCollapser() {
  const [three, setThree] = useState(false);
  const [agg, setAgg] = useState<Agg>("sum");
  const [axis, setAxis] = useState<AxisOpt>("0");
  const [keep, setKeep] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const shape = three ? [2, 3, 4] : [3, 4];
  const nd = shape.length;
  const ax = axis === "none" ? null : Number(axis);
  const validAxis = ax === null || ax < nd;
  const axEff = validAxis ? ax : null;

  const CS = three ? 32 : 40;
  const P = CS + (three ? 4 : 6);
  const R = 3; // rows per slice
  const Cn = 4;
  const SW = Cn * P - (P - CS);
  const SG = three ? P + 26 : 0;
  const sliceX = (k: number) => k * (SW + SG);
  const nSlices = three ? 2 : 1;
  const below = R * P + 14;
  const right = (k: number) => sliceX(k) + Cn * P + 10;

  // Input cells with positions and their target (output) position + group id.
  const outShapeNoKeep = axEff === null ? [] : shape.filter((_, k) => k !== axEff);
  const outShapeKeep = shape.map((d, k) => (axEff === null || k === axEff ? 1 : d));
  const outShape = keep ? outShapeKeep : outShapeNoKeep;

  type CellPos = { v: number; x: number; y: number; tx: number; ty: number; g: number };
  const cells: CellPos[] = [];
  const groups = new Map<number, { vals: number[]; x: number; y: number }>();
  for (let k = 0; k < prod(shape); k++) {
    const idx = unravel(k, shape);
    const [s, i, j] = three ? idx : [0, idx[0], idx[1]];
    const x = sliceX(s) + j * P;
    const y = i * P;
    let tx = 0;
    let ty = 0;
    let g = 0;
    if (axEff === null) {
      tx = right(nSlices - 1);
      ty = below;
      g = 0;
    } else if (!three) {
      if (axEff === 0) {
        tx = x;
        ty = below;
        g = j;
      } else {
        tx = right(0);
        ty = y;
        g = i;
      }
    } else if (axEff === 0) {
      tx = sliceX(2) + j * P;
      ty = y;
      g = i * 4 + j;
    } else if (axEff === 1) {
      tx = x;
      ty = below;
      g = s * 4 + j;
    } else {
      tx = right(s);
      ty = y;
      g = s * 3 + i;
    }
    cells.push({ v: k, x, y, tx, ty, g });
    const gr = groups.get(g) ?? { vals: [], x: tx, y: ty };
    gr.vals.push(k);
    groups.set(g, gr);
  }
  const outs = [...groups.entries()].map(([g, gr]) => ({ g, x: gr.x, y: gr.y, value: reduce(gr.vals, agg), n: gr.vals.length }));
  const groupColor = (g: number) => (axEff === null ? C.blue : SERIES[g % SERIES.length]);
  const width = Math.max(...cells.map((c) => Math.max(c.x, c.tx))) + CS + 4;
  const height = Math.max(...cells.map((c) => Math.max(c.y, c.ty))) + CS + 4;
  const fv = (v: number) => fmt(v, 2, true);

  // Flat result values in C order of the (non-keepdims) output shape. Cell values equal their flat index.
  const resultFlat = Array.from({ length: prod(outShapeNoKeep) }, (_, p) => {
    const oi = unravel(p, outShapeNoKeep);
    const members = Array.from({ length: prod(shape) }, (_, k) => k).filter((k) => {
      const rest = axEff === null ? [] : unravel(k, shape).filter((_, d) => d !== axEff);
      return rest.every((v, d) => v === oi[d]);
    });
    return reduce(members, agg);
  });
  const printed = axEff === null && !keep ? fv(resultFlat[0]) : toList(resultFlat, outShape, fv);

  const useIt = broadcast(shape, outShape);
  const callStr = `x.${agg}(${axEff === null ? "" : `axis=${axEff}`}${keep ? `${axEff === null ? "" : ", "}keepdims=True` : ""})`;

  const resetTo = (fn: () => void) => {
    fn();
    setCollapsed(false);
  };

  return (
    <Figure
      title="axis= collapser"
      caption={
        <>
          Cells with the same color end up in the same output cell. The rule that never fails: <strong>the axis you pass is the axis that
          disappears</strong>. <code>axis=0</code> on a 2-D array runs <em>down</em> the rows and leaves one value per column. Toggle keepdims to
          keep the reduced axis as length 1, then check whether <code>x − result</code> still broadcasts.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented
              label="Array x"
              value={three ? "3" : "2"}
              onChange={(v) => resetTo(() => setThree(v === "3"))}
              options={[
                { value: "2", label: "2-D (3, 4)" },
                { value: "3", label: "3-D (2, 3, 4)" },
              ]}
            />
            <Segmented
              label="Reduction"
              value={agg}
              onChange={(v) => resetTo(() => setAgg(v))}
              options={[
                { value: "sum", label: "sum" },
                { value: "mean", label: "mean" },
                { value: "max", label: "max" },
              ]}
            />
            <Segmented
              label="axis"
              value={axis}
              onChange={(v) => resetTo(() => setAxis(v))}
              options={[
                { value: "none", label: "None" },
                { value: "0", label: "0" },
                { value: "1", label: "1" },
                ...(three ? [{ value: "2" as AxisOpt, label: "2" }] : []),
              ]}
            />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="keepdims=True" checked={keep} onChange={setKeep} />
            <div className="flex-1" />
            <Button variant="primary" onClick={() => setCollapsed(!collapsed)}>
              {collapsed ? "Spread back out" : "Collapse!"}
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="x.shape" value={pyShape(shape)} />
            <Readout label="result shape" value={pyShape(axEff === null && !keep ? [] : outShape)} color={C.aqua} />
            <Readout
              label="x − result"
              value={useIt.ok ? "broadcasts ✓" : "ValueError ✗"}
              sub={useIt.ok ? `${pyShape(shape)} − ${pyShape(axEff === null && !keep ? [] : outShape)}` : `${pyShape(shape)} vs ${pyShape(outShape)}`}
            />
          </Readouts>
        </div>
      }
    >
      <Narration>
        <code>{callStr}</code>: shape{" "}
        <span className="font-mono">
          (
          {shape.map((d, k) => (
            <span key={k}>
              {k > 0 && ", "}
              {axEff === null || k === axEff ? (
                keep ? (
                  <span style={{ color: C.orange }} className="font-bold">
                    1
                  </span>
                ) : (
                  <span className="text-rose-500 line-through">{d}</span>
                )
              ) : (
                d
              )}
            </span>
          ))}
          )
        </span>{" "}
        → <span className="font-mono font-semibold">{pyShape(axEff === null && !keep ? [] : outShape)}</span>.{" "}
        {axEff === null
          ? `axis=None reduces over every axis: all ${prod(shape)} numbers become one.`
          : `Each output combines the ${prod(shape) / prod(outShapeNoKeep)} values that differ only in their axis-${axEff} index.`}{" "}
        {collapsed && (
          <>
            Result: <code>{printed}</code>
          </>
        )}
      </Narration>
      <div className="mt-4 overflow-x-auto">
        <div className="relative mx-auto" style={{ width, height: height + 18 }}>
          {three &&
            [0, 1].map((s) => (
              <div key={s} className="absolute font-mono text-[10px] text-zinc-400" style={{ left: sliceX(s), top: -2 }}>
                x[{s}]
              </div>
            ))}
          {three && axEff === 0 && (
            <div className="absolute font-mono text-[10px] text-zinc-400" style={{ left: sliceX(2), top: -2 }}>
              result
            </div>
          )}
          {/* result placeholders */}
          {outs.map((o) => (
            <div
              key={`o${o.g}`}
              className="absolute flex items-center justify-center rounded-md font-mono text-[11px] font-bold tabular-nums transition-all duration-500"
              style={{
                left: o.x,
                top: o.y + 14,
                width: CS,
                height: CS,
                background: collapsed ? groupColor(o.g) : "transparent",
                color: collapsed ? "#ffffff" : C.faint,
                border: collapsed ? `1.5px solid ${groupColor(o.g)}` : `1.5px dashed ${mix("#ffffff", groupColor(o.g), 0.6)}`,
                transitionDelay: collapsed ? "550ms" : "0ms",
                zIndex: 2,
              }}
            >
              {collapsed ? fv(o.value) : "?"}
            </div>
          ))}
          {cells.map((c) => {
            const col = groupColor(c.g);
            return (
              <div
                key={c.v}
                className="absolute flex items-center justify-center rounded-md font-mono text-[11.5px] font-semibold tabular-nums text-zinc-900 transition-[transform,opacity] duration-700 ease-in-out"
                style={{
                  left: c.x,
                  top: c.y + 14,
                  width: CS,
                  height: CS,
                  background: mix("#ffffff", col, 0.3),
                  border: `1.5px solid ${col}`,
                  transform: collapsed ? `translate(${c.tx - c.x}px, ${c.ty - c.y}px) scale(0.9)` : "none",
                  opacity: collapsed ? 0 : 1,
                  zIndex: 3,
                }}
              >
                {c.v}
              </div>
            );
          })}
        </div>
      </div>
      {!validAxis && <p className="mt-2 text-xs text-rose-600">axis 2 doesn&apos;t exist for a 2-D array (numpy.exceptions.AxisError).</p>}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Views vs copies with shared memory cells
// ------------------------------------------------------------------

type VPreset = {
  id: string;
  code: string;
  kind: "view" | "copy" | "setitem";
  shape: number[];
  /** View: element offset and element strides into a. */
  offset?: number;
  strides?: number[];
  /** Copy / setitem: indices of a that are read or written, in order. */
  indices?: number[];
  why: string;
};

const VPRESETS: VPreset[] = [
  { id: "slice", code: "b = a[2:6]", kind: "view", shape: [4], offset: 2, strides: [1], why: "Basic slicing returns a view: same buffer, new offset (16 bytes in) and the same stride." },
  { id: "step", code: "b = a[::3]", kind: "view", shape: [4], offset: 0, strides: [3], why: "A step is still basic slicing: the view just uses a bigger stride (24 bytes), skipping elements in place." },
  { id: "reshape", code: "b = a.reshape(3, 4)", kind: "view", shape: [3, 4], offset: 0, strides: [4, 1], why: "reshape on a contiguous array is a view: only the shape and strides (32, 8) change, the bytes don't move." },
  { id: "T", code: "b = a.reshape(3, 4).T", kind: "view", shape: [4, 3], offset: 0, strides: [1, 4], why: "Transpose swaps the strides to (8, 32). Still a view, but no longer C-contiguous (rows aren't adjacent in memory)." },
  { id: "col", code: "b = a.reshape(3, 4)[:, 1]", kind: "view", shape: [3], offset: 1, strides: [4], why: "A column of a 2-D array is a strided view (stride 32 bytes)." },
  { id: "fancy", code: "b = a[[1, 3, 5]]", kind: "copy", shape: [3], indices: [1, 3, 5], why: "Fancy (integer-array) indexing can pick any elements in any order, which no single stride can describe, so NumPy copies." },
  { id: "mask", code: "b = a[a > 7]", kind: "copy", shape: [4], indices: [8, 9, 10, 11], why: "Boolean indexing always copies, even when the selected elements happen to be adjacent." },
  { id: "copy", code: "b = a[2:6].copy()", kind: "copy", shape: [4], indices: [2, 3, 4, 5], why: ".copy() forces a new buffer. Do this when you need a slice that outlives or must not alias the original." },
  { id: "set", code: "a[a > 7] = 0", kind: "setitem", shape: [4], indices: [8, 9, 10, 11], why: "On the left of =, fancy and boolean indexing write straight into a (this calls __setitem__). Only reading through them makes a copy." },
];

const A_N = 12;
const CELL_W = 46;
const A_X0 = (640 - A_N * CELL_W) / 2;

export function ViewsVsCopies() {
  const [pid, setPid] = useState("slice");
  const [mut, setMut] = useState<null | "first" | "scale">(null);
  const p = VPRESETS.find((x) => x.id === pid) ?? VPRESETS[0];
  const nb = prod(p.shape);

  // Element of a backing each b position (views and copies alike: where the value came from).
  const srcOf = (k: number) => {
    if (p.kind === "view") {
      const idx = unravel(k, p.shape);
      return (p.offset ?? 0) + idx.reduce((acc, v, d) => acc + v * (p.strides ?? [])[d], 0);
    }
    return (p.indices ?? [])[k];
  };

  const aVals = Array.from({ length: A_N }, (_, i) => i as number);
  const bVals = Array.from({ length: nb }, (_, k) => aVals[srcOf(k)]);
  const touchedA = new Set<number>();
  const touchedB = new Set<number>();
  if (mut && p.kind !== "setitem") {
    for (let k = 0; k < nb; k++) {
      if (mut === "first" && k > 0) continue;
      bVals[k] = mut === "first" ? 99 : bVals[k] * 10;
      touchedB.add(k);
      if (p.kind === "view") {
        aVals[srcOf(k)] = bVals[k];
        touchedA.add(srcOf(k));
      }
    }
  }
  if (mut && p.kind === "setitem") {
    for (const i of p.indices ?? []) {
      aVals[i] = 0;
      touchedA.add(i);
    }
  }

  const twoD = p.shape.length === 2;
  const bRows = twoD ? p.shape[0] : 1;
  const bCols = twoD ? p.shape[1] : p.shape[0];
  const BW = 40;
  const BP = 46;
  const bX0 = (640 - bCols * BP) / 2;
  const bY0 = 150;
  const bPos = (k: number) => {
    const i = twoD ? Math.floor(k / bCols) : 0;
    const j = twoD ? k % bCols : k;
    return { x: bX0 + j * BP, y: bY0 + i * BP };
  };
  const H = p.kind === "setitem" ? 120 : bY0 + bRows * BP + 34;
  const firstLabel = twoD ? "b[0, 0] = 99" : "b[0] = 99";
  const view = p.kind === "view";
  const byteStrides = view ? `(${(p.strides ?? []).map((s) => s * 8).join(", ")}${p.shape.length === 1 ? "," : ""})` : `(${twoD ? `${bCols * 8}, 8` : "8,"})`;
  const contiguous = view ? (p.strides ?? []).every((s, d) => s === prod(p.shape.slice(d + 1))) : true;

  let story: ReactNode = p.why;
  if (mut && p.kind === "setitem") story = <>Ran <code>{p.code}</code>: the four selected elements of <code>a</code> were overwritten in place.</>;
  else if (mut && view)
    story = (
      <>
        You wrote through <code>b</code> and <strong>a changed too</strong> (orange cells): they are two windows onto the same bytes.
      </>
    );
  else if (mut && !view)
    story = (
      <>
        Only <code>b</code> changed. It owns a separate buffer, so <code>a</code> is untouched.
      </>
    );

  return (
    <Figure
      title="Views vs copies: who owns the bytes?"
      caption={
        <>
          Top row: the 96-byte buffer of <code>a = np.arange(12.0)</code> (float64, byte offsets below). Lines show which bytes each element of{" "}
          <code>b</code> reads. Pick an expression, then mutate <code>b</code> and see whether <code>a</code> changes.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {VPRESETS.map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => {
                  setPid(x.id);
                  setMut(null);
                }}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[12px] font-medium transition-colors ${
                  x.id === pid ? "border-indigo-300 bg-indigo-50 text-indigo-800" : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {x.code}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {p.kind === "setitem" ? (
              <Button variant="primary" onClick={() => setMut("first")} disabled={!!mut}>
                Run it
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => setMut("first")} disabled={!!mut}>
                  {firstLabel}
                </Button>
                <Button onClick={() => setMut("scale")} disabled={!!mut}>
                  b *= 10
                </Button>
              </>
            )}
            <Button variant="ghost" onClick={() => setMut(null)} disabled={!mut}>
              Reset
            </Button>
          </div>
          {p.kind !== "setitem" && (
            <Readouts cols={4}>
              <Readout label="np.shares_memory(a, b)" value={view ? "True" : "False"} color={view ? C.blue : C.orange} />
              <Readout label="b.base is a" value={view ? "True" : "False"} />
              <Readout label="b.flags.owndata" value={view ? "False" : "True"} />
              <Readout label="b.strides (bytes)" value={byteStrides} sub={contiguous ? "C-contiguous" : "not contiguous"} />
            </Readouts>
          )}
        </div>
      }
    >
      <Narration>{story}</Narration>
      <svg viewBox={`0 0 640 ${H}`} className="mt-3 block h-auto w-full" role="img" aria-label="Memory buffer of a and the elements of b pointing into it">
        <text x={A_X0} y={22} fontSize={12} fontWeight={600} fill={C.blue}>
          a&apos;s buffer
        </text>
        {aVals.map((v, i) => {
          const hot = touchedA.has(i);
          return (
            <g key={i}>
              <rect
                x={A_X0 + i * CELL_W}
                y={30}
                width={CELL_W}
                height={34}
                fill={hot ? mix("#ffffff", C.orange, 0.45) : mix("#ffffff", C.blue, 0.14)}
                stroke={hot ? C.orange : C.blue}
                strokeWidth={hot ? 2 : 1}
                className="transition-all duration-300"
              />
              <text x={A_X0 + i * CELL_W + CELL_W / 2} y={52} fontSize={13} textAnchor="middle" fill={C.ink} fontFamily="monospace" fontWeight={600}>
                {fmt(v, 0)}.
              </text>
              <text x={A_X0 + i * CELL_W + CELL_W / 2} y={78} fontSize={9.5} textAnchor="middle" fill={C.faint} fontFamily="monospace">
                {i * 8}
              </text>
            </g>
          );
        })}
        {p.kind !== "setitem" && (
          <>
            {Array.from({ length: nb }, (_, k) => {
              const s = srcOf(k);
              const { x, y } = bPos(k);
              const hot = view && touchedB.has(k);
              return (
                <line
                  key={`l${pid}${k}`}
                  x1={x + BW / 2}
                  y1={y}
                  x2={A_X0 + s * CELL_W + CELL_W / 2}
                  y2={84}
                  stroke={view ? (hot ? C.orange : C.blue) : C.faint}
                  strokeWidth={view ? (hot ? 2.2 : 1.4) : 1}
                  strokeDasharray={view ? undefined : "3 4"}
                  opacity={view ? 0.85 : 0.6}
                  className="pi-pop"
                />
              );
            })}
            <text x={bX0} y={bY0 - 10} fontSize={12} fontWeight={600} fill={view ? C.blue : C.orange}>
              {view ? "b: a view (no bytes of its own)" : "b: a copy in its own new buffer"}
            </text>
            {Array.from({ length: nb }, (_, k) => {
              const { x, y } = bPos(k);
              const hot = touchedB.has(k);
              const base = view ? C.blue : C.orange;
              return (
                <g key={`b${pid}${k}`} className="pi-pop">
                  <rect
                    x={x}
                    y={y}
                    width={BW}
                    height={BW}
                    rx={view ? 6 : 2}
                    fill={hot ? mix("#ffffff", C.orange, 0.5) : view ? "#ffffff" : mix("#ffffff", C.orange, 0.14)}
                    stroke={hot ? C.orange : base}
                    strokeWidth={hot ? 2 : 1.25}
                    strokeDasharray={view ? "4 3" : undefined}
                  />
                  <text x={x + BW / 2} y={y + BW / 2 + 4.5} fontSize={13} textAnchor="middle" fill={C.ink} fontFamily="monospace" fontWeight={600}>
                    {fmt(bVals[k], 0)}.
                  </text>
                </g>
              );
            })}
            <text x={bX0} y={bY0 + bRows * BP + 16} fontSize={11} fill={C.muted}>
              {view
                ? `b${twoD ? "[i, j]" : "[i]"} lives at byte ${(p.offset ?? 0) * 8} + ${twoD ? `i×${(p.strides ?? [])[0] * 8} + j×${(p.strides ?? [])[1] * 8}` : `i×${(p.strides ?? [])[0] * 8}`} of a's buffer`
                : `values copied once at creation; ${nb * 8} new bytes`}
            </text>
          </>
        )}
      </svg>
    </Figure>
  );
}
