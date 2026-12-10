"use client";

import { useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Slider, Toggle } from "@/components/viz/controls";
import { useInterval } from "@/components/viz/stepper";
import { Area, FnPath, Label, Legend, Plot, Polyline, Seg, VLine, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { fmt, pct } from "@/lib/format";
import { ConvergencePlot, commas, pushHistory } from "./_shared-b";

const P1 = C.blue;
const P2 = C.orange;
const P3 = C.aqua;
const OK = C.green;
const BAD = C.red;
const PIECE = [P1, P2, P3];

type Pt = [number, number];

function piecesOf(u: number, v: number): [number, number, number] {
  const lo = Math.min(u, v);
  const hi = Math.max(u, v);
  return [lo, hi - lo, 1 - hi];
}

const isTriangle = (p: readonly number[]) => Math.max(...p) < 0.5;

/** Valid region of the unit square (both orders of the two break points). */
const REGION_A: Pt[] = [
  [0, 0.5],
  [0.5, 0.5],
  [0.5, 1],
];
const REGION_B: Pt[] = [
  [0.5, 0],
  [1, 0.5],
  [0.5, 0.5],
];

function UnitSquare({
  children,
  shade,
  height = 330,
  ariaLabel,
}: {
  children: (s: Scale) => ReactNode;
  shade: boolean;
  height?: number;
  ariaLabel: string;
}) {
  return (
    <Plot x={[0, 1]} y={[0, 1]} equal height={height} width={360} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="first break X" yLabel="second break Y" ariaLabel={ariaLabel}>
      {(s) => (
        <>
          {shade && (
            <>
              <Polyline s={s} points={REGION_A} closed fill={OK} fillOpacity={0.16} color={OK} width={1.5} />
              <Polyline s={s} points={REGION_B} closed fill={OK} fillOpacity={0.16} color={OK} width={1.5} />
            </>
          )}
          {children(s)}
        </>
      )}
    </Plot>
  );
}

// ------------------------------------------------------------------
// 1. Drag the break points; build (or fail to build) the triangle.
// ------------------------------------------------------------------

export function BreakTheStick() {
  const [u, setU] = useState(0.28);
  const [v, setV] = useState(0.71);
  const [trailOn, setTrailOn] = useState(false);
  const [trail, setTrail] = useState<[number, number, boolean][]>([]);

  const p = piecesOf(u, v);
  const ok = isTriangle(p);
  const order = [0, 1, 2].sort((a, b) => p[b] - p[a]); // longest first
  const L = p[order[0]];
  const S1 = p[order[1]];
  const S2 = p[order[2]];

  function set(nu: number, nv: number) {
    setU(nu);
    setV(nv);
    if (trailOn) setTrail([...trail.slice(-399), [nu, nv, isTriangle(piecesOf(nu, nv))]]);
  }

  // Triangle geometry: longest piece as the base, the other two hinged at its ends.
  const apexX = (L * L + S1 * S1 - S2 * S2) / (2 * L);
  const apexY = Math.sqrt(Math.max(0, S1 * S1 - apexX * apexX));
  const off = 0.5 - L / 2; // center the base

  const lo = Math.min(u, v);
  const hi = Math.max(u, v);

  return (
    <Figure
      title="Break the stick yourself"
      caption={
        <>
          Drag the two break points on the stick, or drag the point in the square: they are the same thing. The pieces form a triangle exactly when the
          point lands in a green region, i.e. when <strong>no piece reaches half the stick</strong>. Turn on the trail and scribble to map the regions
          yourself.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Left piece" value={fmt(p[0], 3)} color={P1} />
            <Readout label="Middle piece" value={fmt(p[1], 3)} color={P2} />
            <Readout label="Right piece" value={fmt(p[2], 3)} color={P3} />
            <Readout label="Longest vs ½" value={`${fmt(L, 3)} ${L < 0.5 ? "<" : "≥"} 0.5`} color={ok ? OK : BAD} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle
              label="Leave a trail in the square"
              checked={trailOn}
              onChange={(c) => {
                setTrailOn(c);
                if (!c) setTrail([]);
              }}
            />
            <div className="flex-1" />
            <Button
              onClick={() => {
                const a = Math.random();
                const b = Math.random();
                set(a, b);
              }}
            >
              Random break
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {ok ? (
          <>
            <strong className="text-emerald-700">Triangle.</strong> The longest piece is {fmt(L, 3)} &lt; 1/2, so it is shorter than the other two combined (
            {fmt(S1 + S2, 3)}). They can meet above it.
          </>
        ) : (
          <>
            <strong className="text-rose-700">No triangle.</strong> The longest piece is {fmt(L, 3)} ≥ 1/2, so the other two add up to only {fmt(S1 + S2, 3)}.
            Even lying flat they fall short by {fmt(L - S1 - S2, 3)}.
          </>
        )}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div>
          <Plot x={[-0.02, 1.02]} y={[-0.16, 0.2]} height={120} axes="none" grid={false} ariaLabel="A stick with two draggable break points">
            {(s) => (
              <>
                <Seg s={s} x1={0} y1={0} x2={lo} y2={0} color={P1} width={16} />
                <Seg s={s} x1={lo} y1={0} x2={hi} y2={0} color={P2} width={16} />
                <Seg s={s} x1={hi} y1={0} x2={1} y2={0} color={P3} width={16} />
                <Seg s={s} x1={0.5} y1={-0.09} x2={0.5} y2={0.09} color={C.ink} dash="3 3" width={1.25} />
                <Label s={s} x={0.5} y={-0.14} anchor="middle" size={10.5} color={C.muted}>
                  half
                </Label>
                <Label s={s} x={lo / 2} y={0.1} anchor="middle" size={12} color={P1} weight={700}>
                  {fmt(p[0], 2)}
                </Label>
                <Label s={s} x={(lo + hi) / 2} y={0.1} anchor="middle" size={12} color={P2} weight={700}>
                  {fmt(p[1], 2)}
                </Label>
                <Label s={s} x={(hi + 1) / 2} y={0.1} anchor="middle" size={12} color={P3} weight={700}>
                  {fmt(p[2], 2)}
                </Label>
                <DragPoint s={s} x={u} y={0} lock="y" label="First break point" color={C.ink} step={0.01} xRange={[0, 1]} onChange={(nx) => set(nx, v)} />
                <DragPoint s={s} x={v} y={0} lock="y" label="Second break point" color={C.ink} step={0.01} xRange={[0, 1]} onChange={(nx) => set(u, nx)} />
              </>
            )}
          </Plot>
          <Plot x={[-0.02, 1.02]} y={[-0.1, 0.36]} equal height={210} axes="none" grid={false} ariaLabel="The three pieces arranged as a triangle, if possible">
            {(s) => {
              const c0 = PIECE[order[0]];
              const c1 = PIECE[order[1]];
              const c2 = PIECE[order[2]];
              if (ok)
                return (
                  <>
                    <Polyline s={s} points={[[off, 0], [off + L, 0], [off + apexX, apexY]]} closed fill={OK} fillOpacity={0.1} color="transparent" />
                    <Seg s={s} x1={off} y1={0} x2={off + L} y2={0} color={c0} width={7} />
                    <Seg s={s} x1={off} y1={0} x2={off + apexX} y2={apexY} color={c1} width={7} />
                    <Seg s={s} x1={off + L} y1={0} x2={off + apexX} y2={apexY} color={c2} width={7} />
                  </>
                );
              const gapA = off + S1;
              const gapB = off + L - S2;
              return (
                <>
                  <Seg s={s} x1={off} y1={0} x2={off + L} y2={0} color={c0} width={7} />
                  <Seg s={s} x1={off} y1={0.03} x2={gapA} y2={0.03} color={c1} width={7} />
                  <Seg s={s} x1={off + L} y1={0.03} x2={gapB} y2={0.03} color={c2} width={7} />
                  <Seg s={s} x1={gapA} y1={0.075} x2={gapB} y2={0.075} color={BAD} width={2} />
                  <Seg s={s} x1={gapA} y1={0.055} x2={gapA} y2={0.095} color={BAD} width={2} />
                  <Seg s={s} x1={gapB} y1={0.055} x2={gapB} y2={0.095} color={BAD} width={2} />
                  <Label s={s} x={(gapA + gapB) / 2} y={0.12} anchor="middle" color={BAD} size={12} weight={700}>
                    gap {fmt(gapB - gapA, 2)}
                  </Label>
                </>
              );
            }}
          </Plot>
        </div>
        <UnitSquare shade ariaLabel="Unit square of break-point pairs with the triangle region shaded">
          {(s) => (
            <>
              {trail.map(([a, b, t], i) => (
                <circle key={i} cx={s.x(a)} cy={s.y(b)} r={2.6} fill={t ? OK : BAD} fillOpacity={0.7} />
              ))}
              <DragPoint s={s} x={u} y={v} label="Break points (X, Y)" color={ok ? OK : BAD} step={0.01} onChange={(a, b) => set(a, b)} />
            </>
          )}
        </UnitSquare>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Left piece", color: P1 },
          { label: "Middle piece", color: P2 },
          { label: "Right piece", color: P3 },
          { label: "Triangle region (area 1/4)", color: OK, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Monte Carlo: throw thousands of break-point pairs into the square.
// ------------------------------------------------------------------

type McState = { total: number; hits: number; dots: [number, number, boolean][]; history: [number, number][] };
const EMPTY_MC: McState = { total: 0, hits: 0, dots: [], history: [] };
const MAX_DOTS = 1500;

function sampleMc(s: McState, count: number): McState {
  const dots = s.dots.slice();
  let hits = s.hits;
  for (let i = 0; i < count; i++) {
    const a = Math.random();
    const b = Math.random();
    const ok = isTriangle(piecesOf(a, b));
    if (ok) hits++;
    dots.push([a, b, ok]);
  }
  const total = s.total + count;
  return { total, hits, dots: dots.length > MAX_DOTS ? dots.slice(-MAX_DOTS) : dots, history: pushHistory(s.history, total, hits / total) };
}

export function MonteCarloSquare() {
  const [mc, setMc] = useState<McState>(EMPTY_MC);
  const [shade, setShade] = useState(false);
  const [todo, setTodo] = useState(0);

  useInterval(todo > 0, 35, () => {
    const batch = Math.min(todo, Math.max(1, Math.min(400, Math.round(mc.total * 0.06))));
    setMc(sampleMc(mc, batch));
    setTodo(todo - batch);
  });

  const est = mc.total ? mc.hits / mc.total : NaN;
  const last = mc.dots[mc.dots.length - 1];
  const lastP = last ? piecesOf(last[0], last[1]) : null;

  return (
    <Figure
      title="Throw 10,000 sticks"
      caption={
        <>
          Every dot is one stick: its x and y are the two break points. Green dots made a triangle. Watch the green dots organize themselves into two
          triangles, then switch on the shading: each has area 1/8, so the fraction of green dots converges to 1/4. (The square shows the latest{" "}
          {commas(MAX_DOTS)} sticks.)
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Sticks" value={commas(mc.total)} />
            <Readout label="Triangles" value={commas(mc.hits)} color={OK} />
            <Readout label="Estimate" value={mc.total ? fmt(est, 4) : "—"} />
            <Readout label="Error vs 1/4" value={mc.total ? fmt(est - 0.25, 4) : "—"} sub="shrinks like 1/√n" />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <Toggle label="Shade the triangle region" checked={shade} onChange={setShade} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setMc(EMPTY_MC);
                setTodo(0);
              }}
            >
              Reset
            </Button>
            <Button onClick={() => setMc(sampleMc(mc, 1))} disabled={todo > 0}>
              +1
            </Button>
            <Button onClick={() => setTodo(todo + 100)}>+100</Button>
            <Button variant="primary" onClick={() => setTodo(todo + 10000)}>
              +10,000
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <UnitSquare shade={shade} ariaLabel="Random break-point pairs colored by whether they form a triangle">
            {(s) => (
              <>
                {mc.dots.map(([a, b, ok], i) => (
                  <circle key={i} cx={s.x(a)} cy={s.y(b)} r={2.1} fill={ok ? OK : "#a1a1aa"} fillOpacity={ok ? 0.8 : 0.45} />
                ))}
                {last && <circle cx={s.x(last[0])} cy={s.y(last[1])} r={6} fill="none" stroke={C.ink} strokeWidth={2} />}
              </>
            )}
          </UnitSquare>
          {lastP && (
            <div className="mt-2">
              <div className="mb-1 text-[11.5px] font-medium text-zinc-500">
                Latest stick: {isTriangle(lastP) ? "triangle" : "no triangle"} (longest {fmt(Math.max(...lastP), 2)})
              </div>
              <div className="flex h-3 overflow-hidden rounded-full">
                {lastP.map((len, i) => (
                  <div key={i} style={{ width: `${len * 100}%`, background: PIECE[i] }} />
                ))}
              </div>
            </div>
          )}
        </div>
        <div>
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">Fraction of sticks that made a triangle</div>
          <ConvergencePlot history={mc.history} theory={0.25} y={[0, 0.6]} theoryLabel="exactly 1/4" color={OK} maxTrials={Math.max(10000, mc.total)} />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Viviani: every point of an equilateral triangle of height 1 is a broken stick.
// ------------------------------------------------------------------

const SIDE = 2 / Math.sqrt(3);
const VA: Pt = [0, 0];
const VB: Pt = [SIDE, 0];
const VC: Pt = [SIDE / 2, 1];

function bary([x, y]: Pt): [number, number, number] {
  const c = y;
  const b = (x - (y * SIDE) / 2) / SIDE;
  return [1 - b - c, b, c];
}

function fromBary(l: readonly number[]): Pt {
  return [l[1] * VB[0] + l[2] * VC[0], l[2] * VC[1]];
}

function clampToTriangle(pt: Pt): Pt {
  const l = bary(pt).map((v) => Math.max(0, v));
  const s = l[0] + l[1] + l[2];
  return fromBary(l.map((v) => v / s));
}

function foot(p: Pt, a: Pt, b: Pt): Pt {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [a[0] + t * dx, a[1] + t * dy];
}

export function VivianiProof() {
  const [pt, setPt] = useState<Pt>(() => fromBary([0.42, 0.33, 0.25]));
  const [dust, setDust] = useState<[number, number, boolean][]>([]);
  const l = bary(pt).map((v) => Math.max(0, v));
  const ok = Math.max(...l) < 0.5;
  // λA = distance to side BC (right), λB = distance to side AC (left), λC = distance to AB (bottom).
  const feet: Pt[] = [foot(pt, VB, VC), foot(pt, VA, VC), [pt[0], 0]];
  const hits = dust.filter((d) => d[2]).length;
  const worst = l.indexOf(Math.max(...l));

  function sprinkle() {
    const next = dust.slice();
    for (let i = 0; i < 300; i++) {
      const q = piecesOf(Math.random(), Math.random());
      const [x, y] = fromBary(q);
      next.push([x, y, isTriangle(q)]);
    }
    setDust(next.slice(-1500));
  }

  return (
    <Figure
      title="The equilateral-triangle proof"
      caption={
        <>
          In an equilateral triangle of height 1, the three perpendicular distances from any inside point add up to exactly 1 (Viviani&apos;s theorem). So
          every point <em>is</em> a way of breaking the stick, and two uniform breaks give a uniform point. The pieces form a triangle exactly when all three
          distances are below 1/2: the shaded middle triangle, one quarter of the area.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="To right side" value={fmt(l[0], 3)} color={P1} />
            <Readout label="To left side" value={fmt(l[1], 3)} color={P2} />
            <Readout label="To bottom" value={fmt(l[2], 3)} color={P3} />
            <Readout label="Sum" value={fmt(l[0] + l[1] + l[2], 3)} sub="always 1" />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] text-zinc-600">
              {dust.length ? (
                <>
                  {commas(hits)} of {commas(dust.length)} random sticks landed in the middle: <strong>{pct(hits / dust.length)}</strong>
                </>
              ) : (
                "Sprinkle random sticks to see them spread uniformly."
              )}
            </span>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setDust([])} disabled={!dust.length}>
              Clear
            </Button>
            <Button variant="primary" onClick={sprinkle}>
              Sprinkle 300 sticks
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {ok ? (
          <>
            The point is inside the middle triangle: every distance is below 1/2, so these three pieces form a triangle.
          </>
        ) : (
          <>
            The {["blue (right-side)", "orange (left-side)", "aqua (bottom)"][worst]} distance is {fmt(l[worst], 3)} ≥ 1/2: the point sits in a corner
            triangle, where one piece is at least half the stick.
          </>
        )}
      </Narration>
      <div className="mt-3 grid items-center gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Plot x={[-0.04, SIDE + 0.04]} y={[-0.04, 1.04]} equal height={360} width={420} axes="none" grid={false} ariaLabel="Equilateral triangle with a draggable point">
          {(s) => (
            <>
              <Polyline s={s} points={[VA, VB, VC]} closed fill={BAD} fillOpacity={0.06} color={C.ink} width={2} />
              <Polyline
                s={s}
                points={[
                  [SIDE / 2, 0],
                  [(3 * SIDE) / 4, 0.5],
                  [SIDE / 4, 0.5],
                ]}
                closed
                fill={OK}
                fillOpacity={0.18}
                color={OK}
                width={1.5}
                dash="5 4"
              />
              {dust.map(([x, y, t], i) => (
                <circle key={i} cx={s.x(x)} cy={s.y(y)} r={1.9} fill={t ? OK : "#a1a1aa"} fillOpacity={0.75} />
              ))}
              {feet.map((f, i) => (
                <Seg key={i} s={s} x1={pt[0]} y1={pt[1]} x2={f[0]} y2={f[1]} color={PIECE[i]} width={4} />
              ))}
              {feet.map((f, i) => (
                <circle key={`f${i}`} cx={s.x(f[0])} cy={s.y(f[1])} r={3.5} fill={PIECE[i]} />
              ))}
              <DragPoint s={s} x={pt[0]} y={pt[1]} label="Point inside the triangle" color={ok ? OK : BAD} step={0.02} onChange={(x, y) => setPt(clampToTriangle([x, y]))} />
            </>
          )}
        </Plot>
        <div>
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">The same three lengths as a stick</div>
          <div className="flex h-6 overflow-hidden rounded-lg">
            {l.map((len, i) => (
              <div key={i} className="flex items-center justify-center text-[11px] font-bold text-white transition-[width] duration-100" style={{ width: `${len * 100}%`, background: PIECE[i] }}>
                {len > 0.1 ? fmt(len, 2) : ""}
              </div>
            ))}
          </div>
          <div className="relative mt-1 h-4 text-[10.5px] text-zinc-500">
            <span className="absolute left-1/2 -translate-x-1/2">½</span>
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-zinc-600">
            The dashed triangle joins the midpoints of the sides. It splits the big triangle into four congruent copies, so it holds exactly{" "}
            <strong>1/4</strong> of the area. Each corner copy is where one particular piece is too long.
          </p>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Variants: break a piece again.
// ------------------------------------------------------------------

const LN2 = Math.log(2);
const VARIANTS = [
  { key: "two", label: "Two random breaks", theory: 0.25, tex: "1/4", color: P1 },
  { key: "rand", label: "Break, then break a randomly chosen piece", theory: LN2 - 0.5, tex: "ln 2 − 1/2", color: P2 },
  { key: "long", label: "Break, then break the longer piece", theory: 2 * LN2 - 1, tex: "2 ln 2 − 1", color: P3 },
  { key: "acute", label: "Two random breaks, acute triangle", theory: 3 * LN2 - 2, tex: "3 ln 2 − 2", color: C.yellow },
] as const;

type VarCounts = { n: number; hits: number[] };

function runVariants(c: VarCounts, count: number): VarCounts {
  const hits = c.hits.slice();
  for (let i = 0; i < count; i++) {
    const p = piecesOf(Math.random(), Math.random());
    if (isTriangle(p)) {
      hits[0]++;
      const q = p.slice().sort((a, b) => a - b);
      if (q[0] * q[0] + q[1] * q[1] > q[2] * q[2]) hits[3]++;
    }
    const x = Math.random();
    const longer = Math.max(x, 1 - x);
    const pick = Math.random() < 0.5 ? x : 1 - x;
    const y = Math.random() * pick;
    if (isTriangle([1 - pick, y, pick - y])) hits[1]++;
    const z = Math.random() * longer;
    if (isTriangle([1 - longer, z, longer - z])) hits[2]++;
  }
  return { n: c.n + count, hits };
}

export function VariantLab() {
  const [c, setC] = useState<VarCounts>({ n: 0, hits: [0, 0, 0, 0] });
  const [todo, setTodo] = useState(0);
  const [Lsel, setLsel] = useState(0.7);

  useInterval(todo > 0, 40, () => {
    const batch = Math.min(todo, 2000);
    setC(runVariants(c, batch));
    setTodo(todo - batch);
  });

  const condP = (1 - Lsel) / Lsel;

  return (
    <Figure
      title="Variant lab: how you break it matters"
      caption={
        <>
          All four procedures run on the same simulated sticks. Breaking sequentially is <em>not</em> the same as two uniform breaks: if you break a random
          piece, half the time you pick the short one and the long piece (≥ 1/2) survives intact. The right plot shows the chance of success given the
          longer piece has length L.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Longer piece L (right plot)"
              value={Lsel}
              min={0.5}
              max={1}
              step={0.01}
              onChange={setLsel}
              format={(v) => fmt(v, 2)}
              hint={`P(triangle | L) = (1 − L)/L = ${fmt(condP, 3)}`}
            />
            <Readouts cols={2}>
              <Readout label="Sticks per procedure" value={commas(c.n)} />
              <Readout label="Running" value={todo > 0 ? "yes" : "no"} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setC({ n: 0, hits: [0, 0, 0, 0] });
                setTodo(0);
              }}
            >
              Reset
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setTodo(todo + 1000)}>Run 1,000</Button>
            <Button variant="primary" onClick={() => setTodo(todo + 50000)}>
              Run 50,000
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-3.5">
          {VARIANTS.map((v, i) => {
            const est = c.n ? c.hits[i] / c.n : 0;
            return (
              <div key={v.key}>
                <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                  <span className="font-medium text-zinc-800">{v.label}</span>
                  <span className="shrink-0 font-mono text-zinc-600">
                    {c.n ? fmt(est, 3) : "—"} <span className="text-zinc-400">vs {fmt(v.theory, 3)}</span>
                  </span>
                </div>
                <div className="relative mt-1 h-4 rounded-full bg-zinc-100">
                  <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${(est / 0.5) * 100}%`, background: v.color }} />
                  <div className="absolute -top-1 h-6 w-0.5 bg-zinc-900" style={{ left: `${(v.theory / 0.5) * 100}%` }} title={`theory ${v.tex}`} />
                </div>
                <div className="mt-0.5 text-right font-mono text-[11px] text-zinc-500">theory = {v.tex}</div>
              </div>
            );
          })}
          <div className="text-[11px] text-zinc-400">Bars run from 0 to 0.5. Black tick = exact answer.</div>
        </div>
        <div>
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">Break the longer piece: success given L</div>
          <Plot x={[0.5, 1]} y={[0, 1]} height={250} xTicks={[0.5, 0.6, 0.7, 0.8, 0.9, 1]} xLabel="longer piece L" yLabel="P(triangle | L)" ariaLabel="Conditional probability of a triangle given the longer piece">
            {(s) => (
              <>
                <Area s={s} f={(x) => (1 - x) / x} from={0.5} to={1} color={P3} opacity={0.22} />
                <FnPath s={s} f={(x) => (1 - x) / x} from={0.5} to={1} color={P3} width={2.5} />
                <VLine s={s} x={Lsel} color={C.ink} />
                <circle cx={s.x(Lsel)} cy={s.y(condP)} r={5} fill={P3} stroke="#fff" strokeWidth={1.5} />
              </>
            )}
          </Plot>
          <Legend className="mt-1" items={[{ label: "(1 − L)/L; average over L ~ U(½, 1) = 2 ln 2 − 1", color: P3 }]} />
        </div>
      </div>
    </Figure>
  );
}

