"use client";

import { useMemo, useState } from "react";
import { Arrow, Dot, Label, Legend, Plot, Polyline, Seg, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { C, mix } from "@/components/viz/colors";
import { add, angleBetween, cross, dot, eigSym2, inv2, mat2, mulVec, norm, normalize, scale, sub, type Mat2, type Vec2 } from "@/lib/linalg";
import { mulberry32, newSeed, randInt } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { AngleArc, HalfPlanes, RightAngle, SpanLine } from "./_shared";
import { num, vecStr } from "./_math";

const U_COLOR = C.blue;
const V_COLOR = C.orange;
const W_COLOR = C.aqua;
const POS = C.green;
const NEG = C.red;
const POS_BG = mix(C.green, "#ffffff", 0.9);
const NEG_BG = mix(C.red, "#ffffff", 0.9);
const deg = (r: number) => (r * 180) / Math.PI;

// ------------------------------------------------------------------
// 1. Add, scale and combine.
// ------------------------------------------------------------------

type ComboMode = "sum" | "combo";

export function VectorSum() {
  const [u, setU] = useState<Vec2>([3, 1]);
  const [v, setV] = useState<Vec2>([1, 2]);
  const [mode, setMode] = useState<ComboMode>("sum");
  const [a, setA] = useState(1.5);
  const [b, setB] = useState(-1);
  const [showSpan, setShowSpan] = useState(false);

  const au = scale(u, a);
  const w = mode === "sum" ? add(u, v) : add(au, scale(v, b));
  const parallel = Math.abs(cross(u, v)) < 1e-9;

  const lattice = useMemo(() => {
    const pts: Vec2[] = [];
    for (let i = -10; i <= 10; i++)
      for (let j = -10; j <= 10; j++) {
        const p: Vec2 = [i * u[0] + j * v[0], i * u[1] + j * v[1]];
        if (Math.abs(p[0]) < 7.5 && Math.abs(p[1]) < 5.5) pts.push(p);
      }
    return pts;
  }, [u, v]);

  const story =
    mode === "sum"
      ? `u + v = (${num(u[0])} + ${num(v[0])}, ${num(u[1])} + ${num(v[1])}) = ${vecStr(w)}. Walk along u then v, or v then u: both routes end at the same corner of the parallelogram, so u + v = v + u.`
      : showSpan
        ? parallel
          ? "u and v lie on the same line, so every combination a·u + b·v stays on that line. Their span is a line, not the plane: this is what “linearly dependent” looks like."
          : "Each dot is a combination i·u + j·v with whole numbers i, j. Slide a and b to reach anything in between: any two non-parallel vectors span the whole plane."
        : `${num(a, 1)}·u + ${num(b, 1)}·v = ${num(a, 1)}·${vecStr(u)} + ${num(b, 1)}·${vecStr(v)} = ${vecStr(w)}. Scaling stretches (or flips, if negative) along the vector's own line; adding chains arrows tip to tail.`;

  return (
    <Figure
      title="Add, scale and combine vectors"
      caption={
        <>
          Drag the tips of <strong style={{ color: U_COLOR }}>u</strong> and <strong style={{ color: V_COLOR }}>v</strong>. In “a·u + b·v” mode, try making
          u and v parallel with the span turned on and watch the grid of reachable points collapse onto one line.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: "sum", label: "u + v (parallelogram)" },
              { value: "combo", label: "a·u + b·v (linear combination)" },
            ]}
          />
          {mode === "combo" && (
            <ControlGrid cols={3}>
              <Slider label="a" value={a} min={-3} max={3} step={0.1} onChange={setA} format={(x) => fmt(x, 1)} />
              <Slider label="b" value={b} min={-3} max={3} step={0.1} onChange={setB} format={(x) => fmt(x, 1)} />
              <div className="flex items-end pb-1">
                <Toggle label="Show span" checked={showSpan} onChange={setShowSpan} />
              </div>
            </ControlGrid>
          )}
          <Readouts cols={4}>
            <Readout label="u" value={vecStr(u)} color={U_COLOR} />
            <Readout label="v" value={vecStr(v)} color={V_COLOR} />
            <Readout label={mode === "sum" ? "u + v" : "a·u + b·v"} value={vecStr(w)} color={W_COLOR} />
            <Readout label="length" value={fmt(norm(w), 2)} sub="√(x² + y²)" />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-6, 6]} y={[-4.5, 4.5]} equal axes="origin" width={600} height={430} ariaLabel="Two draggable vectors with their sum or linear combination">
          {(s) => (
            <>
              {mode === "sum" && (
                <>
                  <Polyline s={s} points={[[0, 0], u, w, v]} closed fill={W_COLOR} fillOpacity={0.1} color="none" width={0} />
                  <Arrow s={s} from={u} to={w} color={V_COLOR} dash="5 4" width={2} opacity={0.6} />
                  <Arrow s={s} from={v} to={w} color={U_COLOR} dash="5 4" width={2} opacity={0.6} />
                  <Arrow s={s} to={w} color={W_COLOR} width={3.25} label="u + v" />
                  <Arrow s={s} to={u} color={U_COLOR} label="u" />
                  <Arrow s={s} to={v} color={V_COLOR} label="v" />
                </>
              )}
              {mode === "combo" && (
                <>
                  {showSpan && (parallel ? <SpanLine s={s} d={norm(u) > 1e-9 ? u : v} color={W_COLOR} width={3} dash="" /> : lattice.map((p, i) => <Dot key={i} s={s} x={p[0]} y={p[1]} r={2.6} color={W_COLOR} stroke="none" opacity={0.55} />))}
                  <SpanLine s={s} d={u} color={mix(U_COLOR, "#ffffff", 0.55)} width={1} />
                  <SpanLine s={s} d={v} color={mix(V_COLOR, "#ffffff", 0.55)} width={1} />
                  <Arrow s={s} to={u} color={U_COLOR} opacity={0.35} width={2} label="u" />
                  <Arrow s={s} to={v} color={V_COLOR} opacity={0.35} width={2} label="v" />
                  <Arrow s={s} to={au} color={U_COLOR} width={3} label={`${num(a, 1)}u`} labelOffset={[6, 16]} />
                  <Arrow s={s} from={au} to={w} color={V_COLOR} width={3} label={`${num(b, 1)}v`} labelOffset={[6, 16]} />
                  <Arrow s={s} to={w} color={W_COLOR} width={3.25} />
                  <Dot s={s} x={w[0]} y={w[1]} r={5} color={W_COLOR} />
                </>
              )}
              <DragPoint s={s} x={u[0]} y={u[1]} snap={0.5} step={0.5} color={U_COLOR} label="Tip of vector u" onChange={(x, y) => setU([x, y])} />
              <DragPoint s={s} x={v[0]} y={v[1]} snap={0.5} step={0.5} color={V_COLOR} label="Tip of vector v" onChange={(x, y) => setV([x, y])} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Shared overlay: half-planes, projection shadow, right angle and angle arc.
// ------------------------------------------------------------------

function DotOverlay({ s, u, v, arcR = 0.8 }: { s: Scale; u: Vec2; v: Vec2; arcR?: number }) {
  const vv = dot(v, v);
  if (vv < 1e-12) return null;
  const d = dot(u, v);
  const foot = scale(v, d / vv);
  const sgnColor = d > 1e-9 ? POS : d < -1e-9 ? NEG : C.muted;
  const perp = sub(u, foot);
  const theta = deg(angleBetween(u, v));
  return (
    <>
      <HalfPlanes s={s} n={v} pos={POS_BG} neg={NEG_BG} />
      <SpanLine s={s} d={v} color={C.faint} />
      <SpanLine s={s} d={[-v[1], v[0]]} color={mix(C.muted, "#ffffff", 0.4)} width={1} dash="2 4" />
      {norm(perp) > 0.12 && <Seg s={s} x1={u[0]} y1={u[1]} x2={foot[0]} y2={foot[1]} color={C.muted} dash="4 4" width={1.5} />}
      {norm(perp) > 0.3 && norm(foot) > 0.3 && <RightAngle s={s} at={foot} d1={scale(foot, -1)} d2={perp} size={0.24} color={C.muted} />}
      <Seg s={s} x1={0} y1={0} x2={foot[0]} y2={foot[1]} color={sgnColor} width={7} opacity={0.7} />
      <AngleArc s={s} a={u} b={v} r={arcR} color={C.ink} label={`${theta.toFixed(0)}°`} />
    </>
  );
}

// ------------------------------------------------------------------
// 2. The dot product: algebra, angle and shadow.
// ------------------------------------------------------------------

export function DotProductExplorer() {
  const [u, setU] = useState<Vec2>([3, 1]);
  const [v, setV] = useState<Vec2>([1, 2]);
  const [unit, setUnit] = useState(false);
  const vv: Vec2 = unit ? normalize(v) : v;
  const d = dot(u, vv);
  const nu = norm(u);
  const nv = norm(vv);
  const th = angleBetween(u, vv);
  const cos = nu * nv > 0 ? d / (nu * nv) : 0;

  const story =
    nu < 1e-9 || nv < 1e-9
      ? "A zero vector has no direction, so the angle is undefined (and every dot product with it is 0)."
      : Math.abs(d) < 1e-9
        ? "u·v = 0 exactly: u and v are perpendicular (orthogonal). u casts no shadow on v's line."
        : d > 0
          ? `u·v = ${num(d)} > 0: the angle is acute (${deg(th).toFixed(1)}° < 90°), so u's shadow on v's line points the same way as v (green).`
          : `u·v = ${num(d)} < 0: the angle is obtuse (${deg(th).toFixed(1)}° > 90°), so u's shadow points backwards, against v (red).`;

  return (
    <Figure
      title="The dot product is a shadow"
      caption={
        <>
          Drag <strong style={{ color: U_COLOR }}>u</strong> across the dotted perpendicular line and watch the sign flip: the green half-plane is every
          vector with a positive dot product with v. Turn on “unit v” to see that u·v̂ is exactly the signed length of u&apos;s shadow.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="u · v" value={num(d)} sub={unit ? "u₁v̂₁ + u₂v̂₂" : `${num(u[0])}·${num(v[0])} + ${num(u[1])}·${num(v[1])}`} color={d > 1e-9 ? POS : d < -1e-9 ? NEG : C.muted} />
            <Readout label="|u| |v| cos θ" value={fmt(nu * nv * cos, 2)} sub={`${fmt(nu, 2)} × ${fmt(nv, 2)} × ${fmt(cos, 3)}`} />
            <Readout label="angle θ" value={`${deg(th).toFixed(1)}°`} sub={`cos θ = ${fmt(cos, 3)}`} />
            <Readout label="shadow of u on v" value={nv > 0 ? fmt(d / nv, 2) : "—"} sub="u·v / |v|" />
          </Readouts>
          <Toggle label="Make v a unit vector (v̂ = v / |v|)" checked={unit} onChange={setUnit} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-5, 5]} y={[-4, 4]} equal axes="origin" width={600} height={430} ariaLabel="Dot product as a projection shadow">
          {(s) => (
            <>
              <DotOverlay s={s} u={u} v={vv} />
              {unit && <Polyline s={s} points={Array.from({ length: 73 }, (_, k) => [Math.cos((k / 72) * 2 * Math.PI), Math.sin((k / 72) * 2 * Math.PI)] as Vec2)} color={V_COLOR} width={1} dash="3 3" opacity={0.6} />}
              <Arrow s={s} to={u} color={U_COLOR} label="u" />
              <Arrow s={s} to={vv} color={V_COLOR} label={unit ? "v̂" : "v"} />
              <DragPoint s={s} x={u[0]} y={u[1]} snap={0.5} step={0.5} color={U_COLOR} label="Tip of vector u" onChange={(x, y) => setU([x, y])} />
              <DragPoint
                s={s}
                x={vv[0]}
                y={vv[1]}
                snap={unit ? undefined : 0.5}
                step={unit ? 0.1 : 0.5}
                color={V_COLOR}
                label="Tip of vector v"
                onChange={(x, y) => {
                  if (unit && Math.hypot(x, y) < 1e-6) return;
                  setV([x, y]);
                }}
              />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "u·v > 0 region", color: POS_BG, shape: "box" },
          { label: "u·v < 0 region", color: NEG_BG, shape: "box" },
          { label: "shadow (projection of u onto v)", color: POS },
          { label: "perpendicular drop", color: C.muted, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Game: predict the sign of the dot product.
// ------------------------------------------------------------------

type Sign = "+" | "0" | "-";
const signOf = (x: number): Sign => (x > 1e-9 ? "+" : x < -1e-9 ? "-" : "0");
const SIGN_WORD: Record<Sign, string> = { "+": "positive", "0": "zero", "-": "negative" };

function makeRound(seed: number): { u: Vec2; v: Vec2 } {
  const rng = mulberry32(seed);
  const rv = (): Vec2 => {
    for (;;) {
      const w: Vec2 = [randInt(rng, -4, 5), randInt(rng, -4, 5)];
      if (w[0] !== 0 || w[1] !== 0) return w;
    }
  };
  const u = rv();
  const kind = rng();
  if (kind < 0.28) {
    const k = rng() < 0.5 ? 1 : -1;
    return { u, v: [-u[1] * k, u[0] * k] };
  }
  if (kind < 0.75) {
    for (let tries = 0; tries < 300; tries++) {
      const v = rv();
      const c = dot(u, v) / (norm(u) * norm(v));
      if (Math.abs(c) < 0.3 && dot(u, v) !== 0) return { u, v };
    }
  }
  return { u, v: rv() };
}

export function DotSignGame() {
  const [seed, setSeed] = useState(424242);
  const [guess, setGuess] = useState<Sign | null>(null);
  const [stats, setStats] = useState({ right: 0, total: 0, streak: 0, best: 0 });
  const { u, v } = useMemo(() => makeRound(seed), [seed]);
  const d = dot(u, v);
  const truth = signOf(d);
  const ok = guess === truth;

  function pick(g: Sign) {
    if (guess) return;
    setGuess(g);
    const hit = g === truth;
    setStats((st) => {
      const streak = hit ? st.streak + 1 : 0;
      return { right: st.right + (hit ? 1 : 0), total: st.total + 1, streak, best: Math.max(st.best, streak) };
    });
  }

  function next() {
    setSeed(newSeed());
    setGuess(null);
  }

  const th = deg(angleBetween(u, v));
  const calc = `(${num(u[0])})(${num(v[0])}) + (${num(u[1])})(${num(v[1])}) = ${num(d)}`;

  return (
    <Figure
      title="Game: predict the sign of u · v"
      tag="Game"
      caption="No calculator: decide from the picture whether the angle is acute, right or obtuse. Near-perpendicular pairs are the hard ones: count grid squares to check whether the vectors really meet at 90°."
      controls={
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {(["+", "0", "-"] as const).map((g) => {
              const chosen = guess === g;
              const correct = guess !== null && g === truth;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => pick(g)}
                  disabled={guess !== null}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                    correct
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : chosen
                        ? "border-rose-300 bg-rose-50 text-rose-800"
                        : guess === null
                          ? "border-zinc-200 bg-white text-zinc-800 hover:border-indigo-300 hover:bg-indigo-50/50"
                          : "border-zinc-200 bg-white text-zinc-400"
                  }`}
                >
                  {g === "+" ? "u·v > 0" : g === "0" ? "u·v = 0" : "u·v < 0"}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Readouts cols={3}>
              <Readout label="Score" value={`${stats.right} / ${stats.total}`} />
              <Readout label="Streak" value={stats.streak} />
              <Readout label="Best streak" value={stats.best} />
            </Readouts>
            <div className="flex-1" />
            <Button onClick={next} variant={guess ? "primary" : "secondary"}>
              {guess ? "Next pair →" : "Skip"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {guess === null ? (
          <>
            u = {vecStr(u)}, v = {vecStr(v)}. Is their dot product positive, zero or negative?
          </>
        ) : (
          <>
            <strong className={ok ? "text-emerald-700" : "text-rose-700"}>{ok ? "Correct!" : "Not this time."}</strong> u·v = {calc}, so it is{" "}
            {SIGN_WORD[truth]}. The angle is {th.toFixed(1)}°
            {truth === "0" ? ": exactly perpendicular." : truth === "+" ? ", acute." : ", obtuse."}
          </>
        )}
      </Narration>
      <div className="mt-3">
        <Plot x={[-5, 5]} y={[-4.6, 4.6]} equal axes="origin" width={560} height={400} xTicks={10} yTicks={9} ariaLabel="Two vectors for the dot product sign game">
          {(s) => (
            <>
              {guess !== null && <DotOverlay s={s} u={u} v={v} arcR={0.9} />}
              <Arrow s={s} to={u} color={U_COLOR} label={`u ${vecStr(u)}`} />
              <Arrow s={s} to={v} color={V_COLOR} label={`v ${vecStr(v)}`} />
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Norms and their unit balls.
// ------------------------------------------------------------------

type NormKind = "l1" | "l2" | "linf" | "lp";
const NORM_COLOR: Record<NormKind, string> = { l1: C.blue, l2: C.orange, linf: C.aqua, lp: C.yellow };

function pNorm(p: Vec2, k: NormKind, pe: number): number {
  const ax = Math.abs(p[0]);
  const ay = Math.abs(p[1]);
  if (k === "l1") return ax + ay;
  if (k === "l2") return Math.hypot(ax, ay);
  if (k === "linf") return Math.max(ax, ay);
  return (ax ** pe + ay ** pe) ** (1 / pe);
}

function ballPts(k: NormKind, r: number, pe: number): Vec2[] {
  if (k === "l1")
    return [
      [r, 0],
      [0, r],
      [-r, 0],
      [0, -r],
      [r, 0],
    ];
  if (k === "linf")
    return [
      [r, r],
      [-r, r],
      [-r, -r],
      [r, -r],
      [r, r],
    ];
  const ex = k === "l2" ? 1 : 2 / pe;
  return Array.from({ length: 241 }, (_, i) => {
    const t = (i / 240) * 2 * Math.PI;
    const c = Math.cos(t);
    const sn = Math.sin(t);
    return [r * Math.sign(c) * Math.abs(c) ** ex, r * Math.sign(sn) * Math.abs(sn) ** ex] as Vec2;
  });
}

const NORM_TEXT: Record<NormKind, (p: Vec2, pe: number) => string> = {
  l1: (p) =>
    `L1 (Manhattan): walk along the grid. |${num(p[0])}| + |${num(p[1])}| = ${num(pNorm(p, "l1", 1))}. Its unit ball is a diamond whose corners sit on the axes: remember those corners, they are why L1 regularization zeroes out weights.`,
  l2: (p) => `L2 (Euclidean): straight-line length √(${num(p[0])}² + ${num(p[1])}²) = ${num(pNorm(p, "l2", 2))}. Its unit ball is the familiar circle, with no corners anywhere.`,
  linf: (p) => `L∞ (max norm): only the biggest coordinate counts, max(|${num(p[0])}|, |${num(p[1])}|) = ${num(pNorm(p, "linf", 1))}. Its unit ball is a square.`,
  lp: (p, pe) =>
    pe < 1
      ? `p = ${pe.toFixed(1)} < 1: the “ball” caves in and is no longer convex, so the triangle inequality fails and this isn't a true norm. Still, it shows the trend: smaller p means pointier corners on the axes.`
      : `Lp with p = ${pe.toFixed(1)}: ‖x‖ₚ = (|x₁|ᵖ + |x₂|ᵖ)^(1/p) = ${num(pNorm(p, "lp", pe), 3)}. Slide p from 1 (diamond) through 2 (circle) toward ∞ (square).`,
};

export function NormBalls() {
  const [p, setP] = useState<Vec2>([1.5, 1]);
  const [kind, setKind] = useState<NormKind>("l1");
  const [pe, setPe] = useState(3);
  const r = pNorm(p, kind, pe);
  const col = NORM_COLOR[kind];

  return (
    <Figure
      title="Three ways to measure length"
      caption={
        <>
          Drag the point. The solid shapes are the <strong>unit balls</strong> (all points with norm 1); the dashed shape is the level set through your
          point. Notice the ordering never changes: ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁, so the square always contains the circle, which contains the diamond.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Highlight"
              value={kind}
              onChange={setKind}
              options={[
                { value: "l1", label: "L1" },
                { value: "l2", label: "L2" },
                { value: "linf", label: "L∞" },
                { value: "lp", label: "Lp" },
              ]}
            />
            <Slider label="p (for Lp)" value={pe} min={0.5} max={8} step={0.1} onChange={setPe} disabled={kind !== "lp"} format={(x) => x.toFixed(1)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="‖x‖₁" value={fmt(pNorm(p, "l1", 1), 2)} color={NORM_COLOR.l1} sub="|x₁| + |x₂|" />
            <Readout label="‖x‖₂" value={fmt(pNorm(p, "l2", 2), 2)} color={NORM_COLOR.l2} sub="√(x₁² + x₂²)" />
            <Readout label="‖x‖∞" value={fmt(pNorm(p, "linf", 1), 2)} color={NORM_COLOR.linf} sub="max(|x₁|, |x₂|)" />
            <Readout label={`‖x‖ₚ, p = ${pe.toFixed(1)}`} value={fmt(pNorm(p, "lp", pe), 2)} color={NORM_COLOR.lp} sub="(Σ|xᵢ|ᵖ)^(1/p)" />
          </Readouts>
        </div>
      }
    >
      <Narration>{NORM_TEXT[kind](p, pe)}</Narration>
      <div className="mt-3">
        <Plot x={[-2.7, 2.7]} y={[-2.5, 2.5]} equal axes="origin" width={560} height={460} ariaLabel="Unit balls of the L1, L2 and L-infinity norms with a draggable point">
          {(s) => (
            <>
              <Polyline s={s} points={ballPts(kind, 1, pe)} fill={col} fillOpacity={0.12} color="none" width={0} />
              {(["linf", "l2", "l1"] as const).map((k) => (
                <Polyline key={k} s={s} points={ballPts(k, 1, pe)} color={NORM_COLOR[k]} width={k === kind ? 3 : 1.75} opacity={k === kind ? 1 : 0.6} />
              ))}
              {kind === "lp" && <Polyline s={s} points={ballPts("lp", 1, pe)} color={NORM_COLOR.lp} width={3} />}
              <Polyline s={s} points={ballPts(kind, r, pe)} color={col} width={2} dash="6 5" />
              {kind === "l1" && (
                <>
                  <Seg s={s} x1={0} y1={0} x2={p[0]} y2={0} color={col} width={4} />
                  <Seg s={s} x1={p[0]} y1={0} x2={p[0]} y2={p[1]} color={col} width={4} />
                  <Label s={s} x={p[0] / 2} y={0} dy={p[1] >= 0 ? 16 : -8} anchor="middle" color={col} weight={700}>
                    {`|x₁| = ${num(Math.abs(p[0]))}`}
                  </Label>
                  <Label s={s} x={p[0]} y={p[1] / 2} dx={p[0] >= 0 ? 8 : -8} anchor={p[0] >= 0 ? "start" : "end"} color={col} weight={700}>
                    {`|x₂| = ${num(Math.abs(p[1]))}`}
                  </Label>
                </>
              )}
              {(kind === "l2" || kind === "lp") && <Seg s={s} x1={0} y1={0} x2={p[0]} y2={p[1]} color={col} width={4} />}
              {kind === "linf" &&
                (Math.abs(p[0]) >= Math.abs(p[1]) ? (
                  <>
                    <Seg s={s} x1={0} y1={0} x2={p[0]} y2={0} color={col} width={5} />
                    <Seg s={s} x1={p[0]} y1={0} x2={p[0]} y2={p[1]} color={C.faint} width={1.5} dash="4 4" />
                  </>
                ) : (
                  <>
                    <Seg s={s} x1={0} y1={0} x2={0} y2={p[1]} color={col} width={5} />
                    <Seg s={s} x1={0} y1={p[1]} x2={p[0]} y2={p[1]} color={C.faint} width={1.5} dash="4 4" />
                  </>
                ))}
              <Label s={s} x={-0.5} y={0.5} dx={-3} dy={-3} anchor="end" color={NORM_COLOR.l1} size={11} weight={700}>
                L1
              </Label>
              <Label s={s} x={-0.71} y={0.71} dx={-3} dy={-3} anchor="end" color={NORM_COLOR.l2} size={11} weight={700}>
                L2
              </Label>
              <Label s={s} x={-1} y={1} dx={-3} dy={-3} anchor="end" color={NORM_COLOR.linf} size={11} weight={700}>
                L∞
              </Label>
              <DragPoint s={s} x={p[0]} y={p[1]} step={0.1} color={C.ink} xRange={[-2.4, 2.4]} yRange={[-2.3, 2.3]} label="Point x" onChange={(x, y) => setP([x, y])} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "L1 unit ball (diamond)", color: NORM_COLOR.l1 },
          { label: "L2 unit ball (circle)", color: NORM_COLOR.l2 },
          { label: "L∞ unit ball (square)", color: NORM_COLOR.linf },
          { label: "level set through x", color: C.muted, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Why the L1 ball gives exact zeros (regularization).
// ------------------------------------------------------------------

const H: Mat2 = mat2(1, 0.55, 0.55, 0.6);
const HE = eigSym2(H);
const quad = (w: Vec2, c: Vec2) => {
  const d = sub(w, c);
  return dot(d, mulVec(H, d));
};

function solveL1(c: Vec2, t: number): Vec2 {
  if (Math.abs(c[0]) + Math.abs(c[1]) <= t) return c;
  const corners: Vec2[] = [
    [t, 0],
    [0, t],
    [-t, 0],
    [0, -t],
  ];
  let best: Vec2 = corners[0];
  let bestF = Infinity;
  for (let i = 0; i < 4; i++) {
    const A = corners[i];
    const B = corners[(i + 1) % 4];
    const d = sub(B, A);
    const sOpt = Math.max(0, Math.min(1, -dot(d, mulVec(H, sub(A, c))) / dot(d, mulVec(H, d))));
    const w: Vec2 = sOpt <= 0 ? A : sOpt >= 1 ? B : [A[0] + sOpt * d[0], A[1] + sOpt * d[1]];
    const f = quad(w, c);
    if (f < bestF - 1e-12) {
      bestF = f;
      best = w;
    }
  }
  return best;
}

function solveL2(c: Vec2, t: number): Vec2 {
  if (norm(c) <= t) return c;
  const Hc = mulVec(H, c);
  const wAt = (mu: number): Vec2 => mulVec(inv2(mat2(H[0][0] + mu, H[0][1], H[1][0], H[1][1] + mu)) ?? mat2(0, 0, 0, 0), Hc);
  let lo = 0;
  let hi = 1;
  while (norm(wAt(hi)) > t && hi < 1e8) hi *= 2;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (norm(wAt(mid)) > t) lo = mid;
    else hi = mid;
  }
  return wAt(hi);
}

const isZero = (x: number) => Math.abs(x) < 1e-9;

function ellipse(c: Vec2, level: number): Vec2[] {
  const [l1, l2] = HE.values;
  const [e1, e2] = HE.vectors;
  const a1 = Math.sqrt(level / l1);
  const a2 = Math.sqrt(level / l2);
  return Array.from({ length: 97 }, (_, k) => {
    const t = (k / 96) * 2 * Math.PI;
    const x = a1 * Math.cos(t);
    const y = a2 * Math.sin(t);
    return [c[0] + x * e1[0] + y * e2[0], c[1] + x * e1[1] + y * e2[1]] as Vec2;
  });
}

type Trial = { c: Vec2; sparse: boolean };

function ConstraintPanel({
  kind,
  c,
  t,
  trials,
  onDrag,
}: {
  kind: "l1" | "l2";
  c: Vec2;
  t: number;
  trials: readonly Trial[];
  onDrag: (c: Vec2) => void;
}) {
  const w = kind === "l1" ? solveL1(c, t) : solveL2(c, t);
  const f = quad(w, c);
  const levels = f > 1e-9 ? [f * 0.2, f * 0.5, f, f * 1.8] : [0.08, 0.3, 0.7];
  const sparse = isZero(w[0]) || isZero(w[1]);
  const col = kind === "l1" ? C.blue : C.orange;
  return (
    <Plot x={[-3, 3]} y={[-3, 3]} equal axes="origin" width={400} height={400} xLabel="w₁" yLabel="w₂" ariaLabel={`Loss contours touching the ${kind === "l1" ? "L1 diamond" : "L2 circle"}`}>
      {(s) => (
        <>
          {trials.map((tr, i) => (
            <Dot key={i} s={s} x={tr.c[0]} y={tr.c[1]} r={2.4} stroke="none" color={kind === "l1" && tr.sparse ? C.green : C.faint} opacity={0.7} />
          ))}
          <Polyline s={s} points={ballPts(kind, t, 2)} closed fill={col} fillOpacity={0.14} color={col} width={2.25} />
          {levels.map((L, i) => (
            <Polyline key={i} s={s} points={ellipse(c, L)} color={L === f ? C.ink : C.muted} width={L === f ? 2 : 1} opacity={L === f ? 1 : 0.55} />
          ))}
          <Seg s={s} x1={c[0]} y1={c[1]} x2={w[0]} y2={w[1]} color={C.muted} dash="3 3" />
          <Dot s={s} x={w[0]} y={w[1]} r={7} color={sparse ? C.green : C.violet} />
          <Label s={s} x={w[0]} y={w[1]} dx={10} dy={14} color={sparse ? C.green : C.violet} weight={700}>
            {sparse ? "w* (sparse!)" : "w*"}
          </Label>
          <Label s={s} x={c[0]} y={c[1]} dx={10} dy={-10} color={C.ink} weight={700}>
            ŵ
          </Label>
          <DragPoint s={s} x={c[0]} y={c[1]} step={0.1} color={C.ink} xRange={[-2.9, 2.9]} yRange={[-2.9, 2.9]} label="Unregularized optimum ŵ" onChange={(x, y) => onDrag([x, y])} />
        </>
      )}
    </Plot>
  );
}

export function L1VersusL2() {
  const [c, setC] = useState<Vec2>([2.2, 1.3]);
  const [t, setT] = useState(1);
  const [trials, setTrials] = useState<Trial[]>([]);
  const w1 = solveL1(c, t);
  const w2 = solveL2(c, t);
  const zeros1 = (isZero(w1[0]) ? 1 : 0) + (isZero(w1[1]) ? 1 : 0);
  const zeros2 = (isZero(w2[0]) ? 1 : 0) + (isZero(w2[1]) ? 1 : 0);
  const pctSparse = trials.length ? trials.filter((x) => x.sparse).length / trials.length : 0;

  function drop() {
    const batch: Trial[] = [];
    while (batch.length < 100) {
      const cc: Vec2 = [(Math.random() * 2 - 1) * 2.9, (Math.random() * 2 - 1) * 2.9];
      if (Math.abs(cc[0]) + Math.abs(cc[1]) <= t) continue;
      const w = solveL1(cc, t);
      batch.push({ c: cc, sparse: isZero(w[0]) || isZero(w[1]) });
    }
    setTrials([...trials, ...batch].slice(-600));
  }

  return (
    <Figure
      title="Why L1 regularization zeroes out weights"
      caption={
        <>
          The ellipses are contours of the training loss around its unconstrained minimum ŵ. Regularization says “stay inside the ball”, so the answer
          w* is where the smallest contour first touches the ball. Drag ŵ around: the diamond is touched at a <strong>corner</strong> (one weight exactly
          0) far more often than on an edge. The circle has no corners, so L2 only shrinks weights. Press the button to drop random ŵ and map where
          corners win (green).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Budget t (smaller = stronger regularization)" value={t} min={0.4} max={2} step={0.05} onChange={(x) => { setT(x); setTrials([]); }} format={(x) => fmt(x, 2)} />
            <div className="flex items-end gap-2">
              <Button onClick={drop}>Drop 100 random ŵ</Button>
              <Button onClick={() => setTrials([])} variant="ghost">
                Clear
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="L1 solution w*" value={vecStr(w1)} color={C.blue} sub={zeros1 ? `${zeros1} weight exactly 0` : "no zeros"} />
            <Readout label="L2 solution w*" value={vecStr(w2)} color={C.orange} sub={zeros2 ? `${zeros2} weight exactly 0` : "no zeros, just shrunk"} />
            <Readout label="Random ŵ tried" value={trials.length} />
            <Readout label="L1 gave a zero" value={trials.length ? `${Math.round(pctSparse * 100)}%` : "—"} sub="L2: essentially never" />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-zinc-500">L1 constraint: |w₁| + |w₂| ≤ t</div>
          <ConstraintPanel kind="l1" c={c} t={t} trials={trials} onDrag={setC} />
        </div>
        <div>
          <div className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-zinc-500">L2 constraint: w₁² + w₂² ≤ t²</div>
          <ConstraintPanel kind="l2" c={c} t={t} trials={trials} onDrag={setC} />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 6. Cosine similarity for embeddings.
// ------------------------------------------------------------------

const GROUPS = [
  { name: "animals", color: C.blue },
  { name: "fruit", color: C.orange },
  { name: "royalty", color: C.aqua },
  { name: "filler word", color: C.yellow },
];

const polar = (degAngle: number, r: number): Vec2 => [r * Math.cos((degAngle * Math.PI) / 180), r * Math.sin((degAngle * Math.PI) / 180)];

const WORDS: { w: string; v: Vec2; g: number }[] = [
  { w: "cat", v: polar(28, 2.2), g: 0 },
  { w: "dog", v: polar(38, 2.6), g: 0 },
  { w: "kitten", v: polar(18, 1.3), g: 0 },
  { w: "puppy", v: polar(47, 1.2), g: 0 },
  { w: "apple", v: polar(112, 2.3), g: 1 },
  { w: "banana", v: polar(124, 1.6), g: 1 },
  { w: "mango", v: polar(134, 1.1), g: 1 },
  { w: "king", v: polar(214, 2.4), g: 2 },
  { w: "queen", v: polar(226, 2.1), g: 2 },
  { w: "prince", v: polar(240, 1.4), g: 2 },
  { w: "the", v: polar(76, 4.2), g: 3 },
];

type Ranked = { w: string; g: number; val: number };

function RankList({ title, items, better, fmtV }: { title: string; items: Ranked[]; better: "high" | "low"; fmtV: (v: number) => string }) {
  const vals = items.map((x) => x.val);
  const lo = Math.min(...vals, 0);
  const hi = Math.max(...vals, 1e-9);
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
        {title} <span className="font-normal normal-case text-zinc-400">({better === "high" ? "higher = closer" : "lower = closer"})</span>
      </div>
      <ol className="space-y-1">
        {items.slice(0, 5).map((it, i) => {
          const frac = better === "high" ? (it.val - lo) / (hi - lo || 1) : 1 - (it.val - lo) / (hi - lo || 1);
          return (
            <li key={it.w} className={`flex items-center gap-2 rounded-md px-1.5 py-0.5 text-[13px] ${i === 0 ? "bg-zinc-100 font-semibold" : ""}`}>
              <span className="w-3 font-mono text-[11px] text-zinc-400">{i + 1}</span>
              <span className="size-2 shrink-0 rounded-full" style={{ background: GROUPS[it.g].color }} />
              <span className="w-14 truncate text-zinc-800">{it.w}</span>
              <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                <span className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-200" style={{ width: `${Math.max(4, frac * 100)}%`, background: GROUPS[it.g].color }} />
              </span>
              <span className="w-11 text-right font-mono text-[12px] tabular-nums text-zinc-700">{fmtV(it.val)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function EmbeddingSimilarity() {
  const [q, setQ] = useState<Vec2>(polar(30, 1.6));
  const [from, setFrom] = useState<string | null>(null);
  const [unitAll, setUnitAll] = useState(false);
  const R = unitAll ? 1.45 : 4.6;
  const view = (v: Vec2): Vec2 => (unitAll ? normalize(v) : v);
  const qv = view(q);
  const pool = WORDS.filter((x) => x.w !== from).map((x) => ({ ...x, vv: view(x.v) }));
  const cosR: Ranked[] = pool.map((x) => ({ w: x.w, g: x.g, val: dot(qv, x.vv) / (norm(qv) * norm(x.vv) || 1) })).sort((a, b) => b.val - a.val);
  const dotR: Ranked[] = pool.map((x) => ({ w: x.w, g: x.g, val: dot(qv, x.vv) })).sort((a, b) => b.val - a.val);
  const distR: Ranked[] = pool.map((x) => ({ w: x.w, g: x.g, val: norm(sub(qv, x.vv)) })).sort((a, b) => a.val - b.val);
  const topCos = pool.find((x) => x.w === cosR[0].w);
  const agree = cosR[0].w === dotR[0].w && cosR[0].w === distR[0].w;

  const story = unitAll
    ? "Every vector now has length 1. Then u·v = cos θ and ‖u − v‖² = 2 − 2 cos θ, so all three rankings are the same. This is why vector databases normalize embeddings once and then use a fast dot product."
    : dotR[0].w === "the"
      ? `Dot product ranks “the” first only because its vector is long (‖the‖ = ${fmt(norm(WORDS[10].v), 1)}), not because it points your way. Cosine divides lengths out and keeps only direction: its top match is “${cosR[0].w}”.`
      : agree
        ? `All three measures agree on “${cosR[0].w}” here. Move the query or shorten it to see them disagree.`
        : `Cosine picks “${cosR[0].w}” (smallest angle) while Euclidean distance picks “${distR[0].w}”: distance also cares about length, so short vectors near a short query win.`;

  return (
    <Figure
      title="Cosine similarity vs dot product vs distance"
      caption={
        <>
          Toy 2-D word embeddings (real ones have hundreds of dimensions, but the geometry is the same). Drag the black query vector, or click a word to
          search for its neighbors. Watch the over-long filler word “the” hijack the dot-product ranking, then normalize everything and watch all three
          rankings agree.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[13px] font-medium text-zinc-700">Query = </span>
            {WORDS.map((x) => (
              <button
                key={x.w}
                type="button"
                onClick={() => {
                  setQ(x.v);
                  setFrom(x.w);
                }}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${from === x.w ? "border-zinc-800 bg-zinc-800 text-white" : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"}`}
              >
                {x.w}
              </button>
            ))}
          </div>
          <Toggle label="Normalize every vector to length 1" checked={unitAll} onChange={setUnitAll} />
          <div className="grid gap-2 sm:grid-cols-3">
            <RankList title="Cosine similarity" items={cosR} better="high" fmtV={(v) => fmt(v, 3)} />
            <RankList title="Dot product" items={dotR} better="high" fmtV={(v) => fmt(v, 2)} />
            <RankList title="Euclidean distance" items={distR} better="low" fmtV={(v) => fmt(v, 2)} />
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-R, R]} y={[-R * 0.8, R * 1.0]} equal axes="origin" width={600} height={440} xTicks={unitAll ? 6 : 8} ariaLabel="Word vectors and a draggable query vector">
          {(s) => (
            <>
              <Polyline s={s} points={Array.from({ length: 97 }, (_, k) => polar((k / 96) * 360, 1))} color={C.faint} width={1} dash="3 3" />
              {pool.map((x) => (
                <Arrow key={x.w} s={s} to={x.vv} color={GROUPS[x.g].color} width={1.75} head={8} opacity={0.9} />
              ))}
              {topCos && <AngleArc s={s} a={qv} b={topCos.vv} r={unitAll ? 0.35 : 0.9} color={C.muted} />}
              {pool.map((x) => (
                <Label key={`l${x.w}`} s={s} x={x.vv[0]} y={x.vv[1]} dx={x.vv[0] >= 0 ? 6 : -6} dy={x.vv[1] >= 0 ? -5 : 14} anchor={x.vv[0] >= 0 ? "start" : "end"} color={GROUPS[x.g].color} size={12} weight={700}>
                  {x.w}
                </Label>
              ))}
              <Arrow s={s} to={qv} color={C.ink} width={3.25} label={from ? `query: ${from}` : "query"} labelOffset={[8, 18]} />
              <DragPoint
                s={s}
                x={qv[0]}
                y={qv[1]}
                step={unitAll ? 0.05 : 0.1}
                color={C.ink}
                label="Query vector"
                onChange={(x, y) => {
                  if (Math.hypot(x, y) < 1e-6) return;
                  setQ([x, y]);
                  setFrom(null);
                }}
              />
            </>
          )}
        </Plot>
      </div>
      <Legend className="mt-2" items={GROUPS.map((g) => ({ label: g.name, color: g.color }))} />
    </Figure>
  );
}
