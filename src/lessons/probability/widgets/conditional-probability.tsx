"use client";

import { useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { HLine, Label, Legend, Plot, Rect, VLine } from "@/components/viz/plot";
import { C, mix } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { clamp } from "@/lib/stats";
import { fmt, pct } from "@/lib/format";
import { DieFace, fmtInt, reduced } from "./_shared-a";

// ------------------------------------------------------------------
// 1. Area view: condition on B (or A) and watch the space renormalize.
// ------------------------------------------------------------------

type View = "all" | "B" | "A";
type Probs = { a: number; b: number; x: number };

const PIECE_COLORS = [C.violet, C.blue, C.orange, "#d4d4d8"];

/** 4 pieces (A∩B, A∩Bᶜ, Aᶜ∩B, Aᶜ∩Bᶜ) as [x0, y0, x1, y1] in the unit square, then 4 opacities. */
function layoutFor({ a, b, x }: Probs, view: View): number[] {
  const h1 = x / a;
  const h2 = (b - x) / (1 - a);
  const w = x / b;
  if (view === "all") return [0, 0, a, h1, 0, h1, a, 1, a, 0, 1, h2, a, h2, 1, 1, 1, 1, 1, 1];
  if (view === "A") return [0, 0, 1, h1, 0, h1, 1, 1, 1, 0, 1, h2, 1, h2, 1, 1, 1, 1, 0, 0];
  return [0, 0, w, 1, 0, 1, w, 1, w, 0, 1, 1, w, 1, 1, 1, 1, 0, 1, 0];
}

function verdict({ a, b, x }: Probs): { text: string; color: string } {
  if (x < 1e-9) return { text: "Disjoint, so strongly dependent: B rules A out", color: C.red };
  if (Math.abs(x - a * b) < 0.004) return { text: "Independent: P(A | B) = P(A)", color: C.green };
  return x > a * b ? { text: "Dependent: B makes A more likely", color: C.orange } : { text: "Dependent: B makes A less likely", color: C.orange };
}

export function ConditionZoom() {
  const [p, setP] = useState<Probs>({ a: 0.4, b: 0.5, x: 0.3 });
  const [view, setView] = useState<View>("all");
  const [showRef, setShowRef] = useState(true);
  const target = layoutFor(p, view);
  const [cur, setCur] = useState<number[]>(() => layoutFor({ a: 0.4, b: 0.5, x: 0.3 }, "all"));
  const moving = cur.some((v, i) => Math.abs(v - target[i]) > 0.0015);
  useAnimationFrame(moving, (dt) => {
    const k = 1 - Math.exp(-dt * 7);
    setCur(cur.map((v, i) => v + (target[i] - v) * k));
  });

  const { a, b, x } = p;
  const lo = Math.max(0, a + b - 1);
  const hi = Math.min(a, b);
  const v = verdict(p);

  function update(next: Partial<Probs>) {
    const m = { ...p, ...next };
    m.x = clamp(m.x, Math.max(0, m.a + m.b - 1), Math.min(m.a, m.b));
    setP(m);
  }

  const labels: [string, string][] =
    view === "all"
      ? [
          ["A∩B", pct(x)],
          ["A, not B", pct(a - x)],
          ["B, not A", pct(b - x)],
          ["neither", pct(1 - a - b + x)],
        ]
      : view === "B"
        ? [
            ["A | B", pct(x / b)],
            ["", ""],
            ["Aᶜ | B", pct(1 - x / b)],
            ["", ""],
          ]
        : [
            ["B | A", pct(x / a)],
            ["Bᶜ | A", pct(1 - x / a)],
            ["", ""],
            ["", ""],
          ];

  const narration =
    view === "all"
      ? `The square is the whole sample space (area 1). A is the left column (width ${fmt(a, 2)}); B is the orange/purple floor. B fills ${pct(x / a)} of A's column but ${pct((b - x) / (1 - a))} of the rest. ${
          showRef ? "If A and B were independent, both heights would equal P(B) (dashed line)." : ""
        }`
      : view === "B"
        ? `Told that B happened, everything outside B is impossible: B becomes the new sample space, and every surviving piece is divided by P(B) = ${fmt(b, 2)}. The purple share is P(A | B) = ${fmt(x, 2)} / ${fmt(b, 2)} = ${fmt(x / b, 3)}.`
        : `Told that A happened, A's column stretches to fill the square (divide by P(A) = ${fmt(a, 2)}). The purple share is P(B | A) = ${fmt(x, 2)} / ${fmt(a, 2)} = ${fmt(x / a, 3)}. Compare with P(A | B) = ${fmt(x / b, 3)}: not the same thing!`;

  return (
    <Figure
      title="Conditioning zooms into the sample space"
      caption={
        <>
          Areas are probabilities. Set P(A), P(B) and their overlap, then press <strong>Condition on B</strong>: the parts outside B vanish and B is
          rescaled to area 1. That rescaling is the division in P(A | B) = P(A∩B) / P(B). Try the overlap at 0 (disjoint) and the{" "}
          <em>Make independent</em> button.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Sample space"
            value={view}
            onChange={setView}
            options={[
              { value: "all", label: "Everything (Ω)" },
              { value: "B", label: "Condition on B" },
              { value: "A", label: "Condition on A" },
            ]}
          />
          <ControlGrid cols={3}>
            <Slider label="P(A)" value={a} min={0.1} max={0.9} step={0.01} onChange={(v) => update({ a: v })} format={(t) => fmt(t, 2)} />
            <Slider label="P(B)" value={b} min={0.1} max={0.9} step={0.01} onChange={(v) => update({ b: v })} format={(t) => fmt(t, 2)} />
            <Slider
              label="Overlap P(A∩B)"
              value={x}
              min={lo}
              max={hi}
              step={0.005}
              onChange={(v) => update({ x: v })}
              format={(t) => fmt(t, 3)}
              hint={`between ${fmt(lo, 2)} and ${fmt(hi, 2)}`}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="P(A | B)" value={fmt(x / b, 3)} color={C.violet} sub="= P(A∩B) / P(B)" />
            <Readout label="P(B | A)" value={fmt(x / a, 3)} color={C.violet} sub="= P(A∩B) / P(A)" />
            <Readout label="P(A)·P(B)" value={fmt(a * b, 3)} sub={`vs P(A∩B) = ${fmt(x, 3)}`} />
            <Readout label="Verdict" value={<span style={{ color: v.color, fontSize: 13 }}>{v.text}</span>} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Show independence line" checked={showRef} onChange={setShowRef} />
            <div className="flex-1" />
            <Button onClick={() => update({ x: a * b })}>Make independent</Button>
            <Button onClick={() => update({ x: 0 })} variant="ghost">
              Make disjoint
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mx-auto mt-3 max-w-[30rem]">
        <Plot x={[0, 1]} y={[0, 1]} width={420} height={420} axes="none" grid={false} margin={{ top: 22, left: 10, right: 10, bottom: 10 }} ariaLabel="Unit square split into A, B and their overlap" clip={false}>
          {(s) => (
            <>
              <Rect s={s} x0={0} y0={0} x1={1} y1={1} fill="#ffffff" opacity={1} stroke={C.axis} />
              {[0, 1, 2, 3].map((i) => {
                const [x0, y0, x1, y1] = cur.slice(i * 4, i * 4 + 4);
                return <Rect key={i} s={s} x0={x0} y0={y0} x1={x1} y1={y1} fill={PIECE_COLORS[i]} opacity={0.82 * cur[16 + i]} stroke="#ffffff" strokeWidth={2} />;
              })}
              {view === "all" && showRef && <HLine s={s} y={b} color={C.ink} dash="6 5" width={1.75} />}
              {view === "all" && <VLine s={s} x={a} color={C.ink} dash="" width={2} />}
              {[0, 1, 2, 3].map((i) => {
                const [x0, y0, x1, y1] = target.slice(i * 4, i * 4 + 4);
                const [name, val] = labels[i];
                if (!name || x1 - x0 < 0.13 || y1 - y0 < 0.09) return null;
                const cx = (x0 + x1) / 2;
                const cy = (y0 + y1) / 2;
                return (
                  <g key={`l${i}-${view}`} className="pv-appear">
                    <Label s={s} x={cx} y={cy} dy={-2} anchor="middle" size={13} weight={700} color={C.ink}>
                      {name}
                    </Label>
                    <Label s={s} x={cx} y={cy} dy={15} anchor="middle" size={12.5} color={C.ink}>
                      {val}
                    </Label>
                  </g>
                );
              })}
              {view === "all" && (
                <>
                  <Label s={s} x={a / 2} y={1} dy={-7} anchor="middle" size={12} weight={700} color={C.blue}>
                    A
                  </Label>
                  <Label s={s} x={(1 + a) / 2} y={1} dy={-7} anchor="middle" size={12} weight={700} color={C.muted}>
                    not A
                  </Label>
                </>
              )}
              {view !== "all" && (
                <Label s={s} x={0.5} y={1} dy={-7} anchor="middle" size={12} weight={700} color={C.ink}>
                  {view === "B" ? "New sample space: B (area rescaled to 1)" : "New sample space: A (area rescaled to 1)"}
                </Label>
              )}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2 justify-center"
        items={[
          { label: "A∩B", color: C.violet, shape: "box" },
          { label: "A only", color: C.blue, shape: "box" },
          { label: "B only", color: C.orange, shape: "box" },
          { label: "neither", color: "#d4d4d8", shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Two dice: click a condition, count what survives.
// ------------------------------------------------------------------

type Ev = { label: string; f: (d1: number, d2: number) => boolean };

const A_EVENTS = {
  sum7: { label: "Sum is 7", f: (d1, d2) => d1 + d2 === 7 },
  sum10: { label: "Sum is 10", f: (d1, d2) => d1 + d2 === 10 },
  doubles: { label: "Doubles", f: (d1, d2) => d1 === d2 },
  both6: { label: "Both are 6", f: (d1, d2) => d1 === 6 && d2 === 6 },
  first6: { label: "First die is 6", f: (d1) => d1 === 6 },
  some6: { label: "At least one 6", f: (d1, d2) => d1 === 6 || d2 === 6 },
  secondBig: { label: "Second > first", f: (d1, d2) => d2 > d1 },
} satisfies Record<string, Ev>;

const B_EVENTS = {
  none: { label: "No condition", f: () => true },
  first6: { label: "First die is 6", f: (d1) => d1 === 6 },
  some6: { label: "At least one 6", f: (d1, d2) => d1 === 6 || d2 === 6 },
  sum9: { label: "Sum ≥ 9", f: (d1, d2) => d1 + d2 >= 9 },
  doubles: { label: "Doubles", f: (d1, d2) => d1 === d2 },
  firstOdd: { label: "First die is odd", f: (d1) => d1 % 2 === 1 },
  custom: { label: "Custom: click cells", f: () => false },
} satisfies Record<string, Ev>;

type AKey = keyof typeof A_EVENTS;
type BKey = keyof typeof B_EVENTS;

const DICE = [1, 2, 3, 4, 5, 6];

export function DiceConditioning() {
  const [aKey, setAKey] = useState<AKey>("both6");
  const [bKey, setBKey] = useState<BKey>("some6");
  const [custom, setCustom] = useState<number[]>([]);
  const [hide, setHide] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const A = A_EVENTS[aKey];
  const B = B_EVENTS[bKey];

  const inB = (d1: number, d2: number) => (bKey === "custom" ? custom.includes((d1 - 1) * 6 + (d2 - 1)) : B.f(d1, d2));
  let nA = 0;
  let nB = 0;
  let nAB = 0;
  for (const d1 of DICE)
    for (const d2 of DICE) {
      const a = A.f(d1, d2);
      const b = inB(d1, d2);
      if (a) nA++;
      if (b) nB++;
      if (a && b) nAB++;
    }
  const pAB = nB ? nAB / nB : NaN;
  const pA = nA / 36;
  const indep = nB > 0 && nAB * 36 === nA * nB;
  const hidden = hide && !revealed;

  function pickA(k: AKey) {
    setAKey(k);
    setRevealed(false);
  }
  function pickB(k: BKey) {
    setBKey(k);
    setRevealed(false);
  }
  function toggleCell(idx: number) {
    setCustom(custom.includes(idx) ? custom.filter((c) => c !== idx) : [...custom, idx]);
    setRevealed(false);
  }

  const verdictText =
    nB === 0
      ? "B is empty: conditioning on an impossible event is undefined. Click cells to build B."
      : `Given B, only the ${nB} outlined cells remain, each equally likely, so P(A | B) = ${nAB}/${nB}${hidden ? " = ?" : ` = ${reduced(nAB, nB)} ≈ ${fmt(pAB, 3)}`}. Without the condition, P(A) = ${nA}/36 = ${reduced(nA, 36)} ≈ ${fmt(pA, 3)}. ${
          hidden ? "Make your guess, then reveal." : indep ? "They're equal: A and B are independent." : pAB > pA ? "B makes A more likely." : "B makes A less likely."
        }`;

  return (
    <Figure
      title="Two dice: condition by clicking"
      caption={
        <>
          All 36 ordered outcomes are equally likely. Pick an event A (blue) and a condition B (outlined in orange); outcomes outside B fade away and
          the probability is recounted among the survivors. Try <strong>Both are 6 given At least one 6</strong> (most people guess 1/6), and{" "}
          <strong>Sum is 7 given First die is 6</strong>.
        </>
      }
      controls={
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-zinc-700">Event A</div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(A_EVENTS) as AKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => pickA(k)}
                  className={`rounded-full px-3 py-1 text-[12.5px] font-medium ring-1 transition-colors ${
                    aKey === k ? "bg-blue-600 text-white ring-blue-600" : "bg-white text-zinc-700 ring-zinc-200 hover:ring-blue-300"
                  }`}
                >
                  {A_EVENTS[k].label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-zinc-700">Condition B</div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(B_EVENTS) as BKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => pickB(k)}
                  className={`rounded-full px-3 py-1 text-[12.5px] font-medium ring-1 transition-colors ${
                    bKey === k ? "bg-orange-500 text-white ring-orange-500" : "bg-white text-zinc-700 ring-zinc-200 hover:ring-orange-300"
                  }`}
                >
                  {B_EVENTS[k].label}
                </button>
              ))}
            </div>
          </div>
          <Readouts cols={4}>
            <Readout label="|B|" value={nB} sub="outcomes left" color={C.orange} />
            <Readout label="|A ∩ B|" value={nAB} color={C.blue} />
            <Readout
              label="P(A | B)"
              value={nB === 0 ? "undefined" : hidden ? "?" : `${reduced(nAB, nB)} ≈ ${fmt(pAB, 3)}`}
              sub={nB ? `${nAB} / ${nB}` : ""}
            />
            <Readout label="P(A)" value={`${reduced(nA, 36)} ≈ ${fmt(pA, 3)}`} sub={`${nA} / 36`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle
              label="Predict first (hide the answer)"
              checked={hide}
              onChange={(v) => {
                setHide(v);
                setRevealed(false);
              }}
            />
            <div className="flex-1" />
            {hidden && (
              <Button onClick={() => setRevealed(true)} variant="primary">
                Reveal P(A | B)
              </Button>
            )}
            {bKey === "custom" && (
              <Button onClick={() => setCustom([])} variant="ghost">
                Clear custom B
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-[26rem]">
        <div className="grid grid-cols-[1.75rem_repeat(6,minmax(0,1fr))] gap-1 sm:grid-cols-[2.25rem_repeat(6,minmax(0,1fr))] sm:gap-1.5">
          <div className="flex items-end justify-center pb-0.5 text-[10px] font-semibold leading-tight text-zinc-400">1st ↓ 2nd →</div>
          {DICE.map((d) => (
            <div key={`h${d}`} className="flex justify-center">
              <DieFace value={d} size={26} />
            </div>
          ))}
          {DICE.map((d1) => (
            <div key={`r${d1}`} className="contents">
              <div className="flex items-center justify-center">
                <DieFace value={d1} size={26} />
              </div>
              {DICE.map((d2) => {
                const idx = (d1 - 1) * 6 + (d2 - 1);
                const b = inB(d1, d2);
                const a = A.f(d1, d2);
                const style = {
                  background: a ? (b ? C.blue : mix(C.blue, "#ffffff", 0.55)) : b ? "#fff7ed" : "#ffffff",
                  color: a && b ? "#ffffff" : C.text,
                  opacity: b ? 1 : 0.28,
                  transform: b ? "scale(1)" : "scale(0.84)",
                  boxShadow: b ? `inset 0 0 0 2.5px ${C.orange}` : `inset 0 0 0 1px ${C.grid}`,
                  transition: `all 450ms ease ${((d1 + d2) * 18) % 260}ms`,
                };
                const cls = "flex aspect-square items-center justify-center rounded-lg text-[13px] font-semibold tabular-nums sm:text-sm";
                return bKey === "custom" ? (
                  <button key={idx} type="button" aria-label={`Outcome ${d1}, ${d2}`} onClick={() => toggleCell(idx)} className={`${cls} cursor-pointer`} style={style}>
                    {d1 + d2}
                  </button>
                ) : (
                  <div key={idx} title={`(${d1}, ${d2}), sum ${d1 + d2}`} className={cls} style={style}>
                    {d1 + d2}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <Legend
          className="mt-3 justify-center"
          items={[
            { label: "in A and B", color: C.blue, shape: "box" },
            { label: "in B (still possible)", color: C.orange, shape: "line" },
            { label: "ruled out by B", color: "#e4e4e7", shape: "box" },
          ]}
        />
        <p className="mt-1 text-center text-[11px] text-zinc-500">Numbers in the cells are the sums.</p>
      </div>
      <div className="mt-3">
        <Narration>{verdictText}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Probability tree: multiplication rule, total probability, particles.
// ------------------------------------------------------------------

type TreePreset = {
  key: string;
  label: string;
  first: string[];
  event: [string, string];
  p: number[];
  q: number[];
  fixed?: boolean;
};

const TREES: TreePreset[] = [
  { key: "test", label: "Medical test", first: ["Sick", "Healthy"], event: ["Positive", "Negative"], p: [0.01, 0.99], q: [0.95, 0.05] },
  { key: "urns", label: "Two urns", first: ["Urn I", "Urn II"], event: ["Red", "Not red"], p: [0.5, 0.5], q: [0.7, 0.2] },
  { key: "machines", label: "Three machines", first: ["M1", "M2", "M3"], event: ["Defective", "OK"], p: [0.5, 0.3, 0.2], q: [0.02, 0.03, 0.05] },
  { key: "aces", label: "Two cards", first: ["1st is ace", "1st not ace"], event: ["2nd is ace", "2nd not ace"], p: [4 / 52, 48 / 52], q: [3 / 51, 4 / 51], fixed: true },
];

const PART_COLORS = [C.blue, C.aqua, C.yellow];
const TW = 640;

type Particle = { id: number; i: number; j: number; t: number };
type Pt = [number, number];

function bez(p0: Pt, p1: Pt, u: number): Pt {
  const mx = (p0[0] + p1[0]) / 2;
  const c1: Pt = [mx, p0[1]];
  const c2: Pt = [mx, p1[1]];
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0],
    v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1],
  ];
}

function bezD(p0: Pt, p1: Pt): string {
  const mx = (p0[0] + p1[0]) / 2;
  return `M${p0[0]},${p0[1]} C${mx},${p0[1]} ${mx},${p1[1]} ${p1[0]},${p1[1]}`;
}

function treeGeom(m: number) {
  const H = m === 2 ? 320 : 380;
  const root: Pt = [34, H / 2];
  const ys = m === 2 ? [0.27, 0.73] : [0.17, 0.5, 0.83];
  const gap = m === 2 ? 46 : 31;
  const nodes: Pt[] = ys.map((f) => [218, H * f]);
  const leaves: Pt[][] = nodes.map((nd) => [
    [400, nd[1] - gap],
    [400, nd[1] + gap],
  ]);
  return { H, root, nodes, leaves };
}

const fmtP = (v: number) => (v < 0.001 ? v.toExponential(2) : fmt(v, v < 0.1 ? 4 : 3));

export function ProbabilityTree() {
  const [presetKey, setPresetKey] = useState("test");
  const preset = TREES.find((t) => t.key === presetKey) ?? TREES[0];
  const [p, setPv] = useState<number[]>(preset.p);
  const [q, setQ] = useState<number[]>(preset.q);
  const [sel, setSel] = useState<[number, number]>([0, 0]);
  const m = preset.first.length;
  const [counts, setCounts] = useState<number[][]>(() => [
    [0, 0],
    [0, 0],
  ]);
  const [parts, setParts] = useState<Particle[]>([]);
  const [nextId, setNextId] = useState(0);
  const g = treeGeom(m);

  const joint = (i: number, j: number) => p[i] * (j === 0 ? q[i] : 1 - q[i]);
  const pB = p.reduce((acc, pi, i) => acc + pi * q[i], 0);
  const N = counts.reduce((acc, r) => acc + r[0] + r[1], 0);
  const nB = counts.reduce((acc, r) => acc + r[0], 0);

  function choosePreset(k: string) {
    const t = TREES.find((x) => x.key === k) ?? TREES[0];
    setPresetKey(k);
    setPv(t.p);
    setQ(t.q);
    setSel([0, 0]);
    setCounts(t.first.map(() => [0, 0]));
    setParts([]);
  }

  function resetCounts() {
    setCounts(preset.first.map(() => [0, 0]));
    setParts([]);
  }

  function setFirst(i: number, v: number) {
    const np = p.slice();
    if (m === 2) {
      np[0] = v;
      np[1] = 1 - v;
    } else {
      np[i] = v;
      const other = i === 0 ? 1 : 0;
      if (np[0] + np[1] > 1) np[other] = 1 - np[i];
      np[2] = Math.max(0, 1 - np[0] - np[1]);
    }
    setPv(np);
    resetCounts();
  }

  function setCond(i: number, v: number) {
    const nq = q.slice();
    nq[i] = v;
    setQ(nq);
    resetCounts();
  }

  function sample(rng: () => number): [number, number] {
    let u = rng();
    let i = 0;
    while (i < m - 1 && u >= p[i]) {
      u -= p[i];
      i++;
    }
    return [i, rng() < q[i] ? 0 : 1];
  }

  function send(k: number) {
    const rng = mulberry32(newSeed());
    const fresh: Particle[] = Array.from({ length: k }, (_, s) => {
      const [i, j] = sample(rng);
      return { id: nextId + s, i, j, t: -s * 0.035 };
    });
    setParts([...parts, ...fresh]);
    setNextId(nextId + k);
  }

  function sendInstant(k: number) {
    const rng = mulberry32(newSeed());
    const c = counts.map((r) => r.slice());
    for (let s = 0; s < k; s++) {
      const [i, j] = sample(rng);
      c[i][j]++;
    }
    setCounts(c);
  }

  useAnimationFrame(parts.length > 0, (dt) => {
    const moved = parts.map((pt) => ({ ...pt, t: pt.t + dt * 1.15 }));
    const arrived = moved.filter((pt) => pt.t >= 2);
    if (arrived.length) {
      const c = counts.map((r) => r.slice());
      for (const pt of arrived) c[pt.i][pt.j]++;
      setCounts(c);
    }
    setParts(moved.filter((pt) => pt.t < 2));
  });

  const [si, sj] = sel;
  const selName = `${preset.first[si]} ∩ ${preset.event[sj]}`;
  const condP = sj === 0 ? q[si] : 1 - q[si];

  return (
    <Figure
      title="Probability tree: multiply along, add across"
      caption={
        <>
          Branch thickness is the probability of reaching that point. <strong>Click a leaf</strong> to multiply along its path, and{" "}
          <strong>send people through the tree</strong> to watch the leaf counts settle on those products. The bar underneath adds up every route to{" "}
          {preset.event[0].toLowerCase()} (the law of total probability) and splits it by origin, which is Bayes&apos; theorem in disguise.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented label="Scenario" value={presetKey} onChange={choosePreset} options={TREES.map((t) => ({ value: t.key, label: t.label }))} />
          {!preset.fixed && (
            <ControlGrid cols={m === 2 ? 3 : 3}>
              {(m === 2 ? [0] : [0, 1]).map((i) => (
                <Slider
                  key={`p${i}`}
                  label={`P(${preset.first[i]})`}
                  value={p[i]}
                  min={0.005}
                  max={m === 2 ? 0.995 : 0.99}
                  step={0.005}
                  onChange={(v) => setFirst(i, v)}
                  format={(v) => fmt(v, 3)}
                />
              ))}
              {preset.first.map((nm, i) => (
                <Slider
                  key={`q${i}`}
                  label={`P(${preset.event[0]} | ${nm})`}
                  value={q[i]}
                  min={0}
                  max={1}
                  step={0.005}
                  onChange={(v) => setCond(i, v)}
                  format={(v) => fmt(v, 3)}
                />
              ))}
            </ControlGrid>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => send(60)} variant="primary">
              Send 60 people
            </Button>
            <Button onClick={() => sendInstant(10000)}>Send 10,000 (instant)</Button>
            <div className="flex-1" />
            <span className="font-mono text-[12.5px] text-zinc-600">
              {fmtInt(N)} arrived{N > 0 ? ` · ${preset.event[0]}: ${pct(nB / N)}` : ""}
            </span>
            <Button onClick={resetCounts} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${TW} ${g.H}`} className="block h-auto w-full min-w-[34rem]" role="img" aria-label="Probability tree diagram">
          {g.nodes.map((nd, i) => {
            const onSel = i === si;
            return (
              <g key={`b1${i}`}>
                <path
                  d={bezD(g.root, nd)}
                  fill="none"
                  stroke={PART_COLORS[i]}
                  strokeLinecap="round"
                  style={{ strokeWidth: 1.5 + 24 * p[i], strokeOpacity: onSel ? 0.9 : 0.4, transition: "stroke-width 300ms, stroke-opacity 300ms" }}
                />
                <text
                  x={(g.root[0] + nd[0]) / 2}
                  y={(g.root[1] + nd[1]) / 2 - 8}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill={C.ink}
                  paintOrder="stroke"
                  stroke="#fff"
                  strokeWidth={4}
                >
                  {fmtP(p[i])}
                </text>
              </g>
            );
          })}
          {g.leaves.map((pair, i) =>
            pair.map((lf, j) => {
              const onSel = i === si && j === sj;
              const mid = bez(g.nodes[i], lf, 0.5);
              return (
                <g key={`b2${i}${j}`}>
                  <path
                    d={bezD(g.nodes[i], lf)}
                    fill="none"
                    stroke={j === 0 ? C.orange : C.faint}
                    strokeLinecap="round"
                    style={{
                      strokeWidth: 1.5 + 24 * joint(i, j),
                      strokeOpacity: onSel ? 0.95 : 0.45,
                      transition: "stroke-width 300ms, stroke-opacity 300ms",
                    }}
                  />
                  <text x={mid[0]} y={mid[1] - 7} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.text} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
                    {fmtP(j === 0 ? q[i] : 1 - q[i])}
                  </text>
                </g>
              );
            }),
          )}
          <circle cx={g.root[0]} cy={g.root[1]} r={7} fill={C.ink} />
          {g.nodes.map((nd, i) => (
            <g key={`n${i}`}>
              <circle cx={nd[0]} cy={nd[1]} r={8} fill={PART_COLORS[i]} stroke="#fff" strokeWidth={2} />
              <text x={nd[0]} y={nd[1] + (nd[1] < g.H / 2 ? -14 : 24)} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.ink}>
                {preset.first[i]}
              </text>
            </g>
          ))}
          {parts.map((pt) => {
            if (pt.t < 0) return null;
            const pos = pt.t < 1 ? bez(g.root, g.nodes[pt.i], pt.t) : bez(g.nodes[pt.i], g.leaves[pt.i][pt.j], pt.t - 1);
            return <circle key={pt.id} cx={pos[0]} cy={pos[1]} r={4} fill={pt.t < 1 ? PART_COLORS[pt.i] : pt.j === 0 ? C.orange : C.muted} stroke="#fff" strokeWidth={1} />;
          })}
          {g.leaves.map((pair, i) =>
            pair.map((lf, j) => {
              const onSel = i === si && j === sj;
              const c = counts[i]?.[j] ?? 0;
              return (
                <g
                  key={`lf${i}${j}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Leaf ${preset.first[i]} and ${preset.event[j]}`}
                  onClick={() => setSel([i, j])}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSel([i, j]);
                    }
                  }}
                  style={{ cursor: "pointer", outline: "none" }}
                >
                  <rect x={lf[0] - 10} y={lf[1] - 22} width={TW - lf[0] + 6} height={42} rx={8} fill={onSel ? "#eef2ff" : "transparent"} stroke={onSel ? C.indigo : "none"} />
                  <circle cx={lf[0]} cy={lf[1]} r={6.5} fill={j === 0 ? C.orange : C.faint} stroke="#fff" strokeWidth={2} />
                  <text x={lf[0] + 14} y={lf[1] - 4} fontSize={12} fontWeight={700} fill={C.ink}>
                    {preset.first[i]} ∩ {preset.event[j]}
                  </text>
                  <text x={lf[0] + 14} y={lf[1] + 12} fontSize={11.5} fill={C.text} fontFamily="ui-monospace, monospace">
                    {fmtP(p[i])} × {fmtP(j === 0 ? q[i] : 1 - q[i])} = {fmtP(joint(i, j))}
                    {N > 0 ? `   (seen ${c})` : ""}
                  </text>
                </g>
              );
            }),
          )}
        </svg>
      </div>

      <div className="mt-3 rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
          <span className="font-semibold text-zinc-900">
            P({preset.event[0]}) = {preset.first.map((_, i) => `${fmtP(p[i])}·${fmtP(q[i])}`).join(" + ")} ={" "}
            <span style={{ color: C.orange }}>{fmtP(pB)}</span>
          </span>
          <span className="text-xs text-zinc-500">every orange leaf, added up</span>
        </div>
        <div className="mt-2 flex h-7 overflow-hidden rounded-lg ring-1 ring-zinc-200">
          {preset.first.map((nm, i) => {
            const share = pB > 0 ? (p[i] * q[i]) / pB : 0;
            return (
              <div
                key={nm}
                className="flex items-center justify-center overflow-hidden whitespace-nowrap text-[11.5px] font-semibold transition-[width] duration-300"
                style={{ width: `${share * 100}%`, background: PART_COLORS[i], color: i === 2 ? C.ink : "#ffffff" }}
              >
                {share > 0.09 && (
                  <span>
                    <span className={share < 0.3 ? "max-sm:hidden" : undefined}>{nm}: </span>
                    {pct(share)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[12.5px] text-zinc-600">
          Share of the {preset.event[0].toLowerCase()} outcomes by origin, i.e. P({preset.first[0]} | {preset.event[0]}) ={" "}
          {fmtP(p[0] * q[0])} / {fmtP(pB)} = <strong>{pct(pB > 0 ? (p[0] * q[0]) / pB : 0)}</strong>
          {nB > 0 && (
            <>
              {" "}
              · simulated: {counts[0][0]} / {nB} = {pct(counts[0][0] / nB)}
            </>
          )}
        </p>
      </div>
      <div className="mt-3">
        <Narration>
          <strong>Multiplication rule.</strong> P({selName}) = P({preset.first[si]}) × P({preset.event[sj]} | {preset.first[si]}) = {fmtP(p[si])} × {fmtP(condP)} ={" "}
          {fmtP(joint(si, sj))}.{" "}
          {preset.key === "aces"
            ? `Notice P(2nd is ace) = ${fmtP(pB)} = 1/13 exactly: before you look at the first card, the second card is just as likely to be an ace as the first.`
            : `Out of 10,000 people, about ${fmtInt(10000 * joint(si, sj))} end up on this leaf.`}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Pairwise independent but not mutually independent.
// ------------------------------------------------------------------

const OUTCOMES = ["HH", "HT", "TH", "TT"];
const COIN_EVENTS = [
  { name: "A", desc: "first coin is H", has: (o: string) => o[0] === "H", color: C.blue },
  { name: "B", desc: "second coin is H", has: (o: string) => o[1] === "H", color: C.orange },
  { name: "C", desc: "the coins match", has: (o: string) => o[0] === o[1], color: C.aqua },
];
const COMBOS: number[][] = [
  [0, 1],
  [0, 2],
  [1, 2],
  [0, 1, 2],
];

export function PairwiseNotMutual() {
  const [combo, setCombo] = useState(3);
  const sets = COMBOS[combo];
  const inter = OUTCOMES.filter((o) => sets.every((s) => COIN_EVENTS[s].has(o)));
  const pInter = inter.length / 4;
  const prod = 0.5 ** sets.length;
  const name = sets.map((s) => COIN_EVENTS[s].name).join(" ∩ ");

  return (
    <Figure
      title="Pairwise independent is not enough"
      caption={
        <>
          Two fair coins, four equally likely outcomes. Every <em>pair</em> of A, B, C passes the product test, but all three together fail it:
          knowing A and B tells you C for certain. <strong>Click a row</strong> to highlight its intersection.
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="grid grid-cols-2 gap-2 self-start">
          {OUTCOMES.map((o) => {
            const on = inter.includes(o);
            return (
              <div
                key={o}
                className={`rounded-xl border-2 p-3 text-center transition-all duration-300 ${on ? "border-indigo-500 bg-indigo-50 shadow-sm" : "border-zinc-200 bg-white"}`}
              >
                <div className="flex justify-center gap-1.5">
                  {o.split("").map((f, i) => (
                    <span
                      key={i}
                      className={`flex size-9 items-center justify-center rounded-full text-[15px] font-bold ring-2 ${
                        f === "H" ? "bg-amber-100 text-amber-800 ring-amber-300" : "bg-zinc-100 text-zinc-600 ring-zinc-300"
                      }`}
                    >
                      {f}
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex justify-center gap-1">
                  {COIN_EVENTS.map((e) =>
                    e.has(o) ? (
                      <span key={e.name} className="rounded px-1.5 text-[11px] font-bold text-white" style={{ background: e.color }}>
                        {e.name}
                      </span>
                    ) : null,
                  )}
                </div>
                <div className="mt-1 text-[11px] text-zinc-500">prob 1/4</div>
              </div>
            );
          })}
        </div>
        <div>
          <div className="space-y-1 text-[12.5px] text-zinc-600">
            {COIN_EVENTS.map((e) => (
              <div key={e.name}>
                <span className="mr-1.5 rounded px-1.5 font-bold text-white" style={{ background: e.color }}>
                  {e.name}
                </span>
                {e.desc}: P = 1/2
              </div>
            ))}
          </div>
          <table className="mt-3 w-full border-collapse text-[13px]">
            <thead>
              <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                <th className="py-1">Events</th>
                <th className="py-1 text-right">P(all)</th>
                <th className="py-1 text-right">Product</th>
                <th className="py-1 text-right">Test</th>
              </tr>
            </thead>
            <tbody>
              {COMBOS.map((cmb, r) => {
                const it = OUTCOMES.filter((o) => cmb.every((s) => COIN_EVENTS[s].has(o))).length / 4;
                const pr = 0.5 ** cmb.length;
                const ok = Math.abs(it - pr) < 1e-12;
                return (
                  <tr
                    key={r}
                    onClick={() => setCombo(r)}
                    className={`cursor-pointer border-t border-zinc-100 transition-colors ${combo === r ? "bg-indigo-50" : "hover:bg-zinc-50"}`}
                  >
                    <td className="py-1.5 font-mono">{cmb.map((s) => COIN_EVENTS[s].name).join(" ∩ ")}</td>
                    <td className="py-1.5 text-right font-mono">{reduced(it * 8, 8)}</td>
                    <td className="py-1.5 text-right font-mono">{reduced(pr * 8, 8)}</td>
                    <td className={`py-1.5 text-right font-semibold ${ok ? "text-emerald-700" : "text-rose-600"}`}>{ok ? "✓ equal" : "✗ differ"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-3">
        <Narration>
          P({name}) = {inter.length}/4 = {reduced(inter.length, 4)}, and the product of the individual probabilities is {reduced(prod * 8, 8)}.{" "}
          {Math.abs(pInter - prod) < 1e-12
            ? "They match, so this pair is independent: learning one coin's event tells you nothing about the other."
            : "They don't match. Each pair is independent, yet P(C | A ∩ B) = 1, not 1/2. Mutual independence needs the product rule for every sub-collection, not just pairs."}
        </Narration>
      </div>
    </Figure>
  );
}
