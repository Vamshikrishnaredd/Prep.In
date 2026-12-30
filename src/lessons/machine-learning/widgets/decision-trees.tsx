"use client";

import { useMemo, useState } from "react";
import { FnPath, Label, Legend, Plot, Rect, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import {
  ClassMark,
  RegionFill,
  blobs,
  classColor,
  classTint,
  countLeaves,
  evalGrid,
  growTree,
  impurity,
  labelEdgesPath,
  leafOf,
  leafOfBy,
  leafRectsBy,
  moons,
  nodesBFS,
  pruningPath,
  treeDepth,
  type LP,
  type TNode,
} from "./_shared-b";

const FEAT = ["x₁", "x₂"];

// ------------------------------------------------------------------
// 1. Split finder: drag a threshold, watch impurity and gain.
// ------------------------------------------------------------------

const SF = blobs(7, [
  { cx: 2.6, cy: 2.4, sx: 1.1, sy: 1.0, n: 18, c: 0 },
  { cx: 5.4, cy: 3.9, sx: 1.1, sy: 1.1, n: 18, c: 1 },
]);
const SF_X: [number, number] = [0, 9.5];
const SF_Y: [number, number] = [0, 6.5];
type Axis = 0 | 1;
type Crit = "gini" | "entropy";

const coord = (p: LP, a: Axis) => (a === 0 ? p.x : p.y);

function splitStats(a: Axis, t: number, crit: Crit) {
  const L = [0, 0];
  const R = [0, 0];
  for (const p of SF) (coord(p, a) <= t ? L : R)[p.c]++;
  const nl = L[0] + L[1];
  const nr = R[0] + R[1];
  const n = nl + nr;
  const parent = impurity([L[0] + R[0], L[1] + R[1]], n, crit);
  const il = impurity(L, nl, crit);
  const ir = impurity(R, nr, crit);
  const weighted = (nl * il + nr * ir) / n;
  return { L, R, nl, nr, parent, il, ir, weighted, gain: parent - weighted };
}

function bestSplit(crit: Crit) {
  let best = { a: 0 as Axis, t: 0, gain: -1 };
  for (const a of [0, 1] as Axis[]) {
    const vals = [...new Set(SF.map((p) => coord(p, a)))].sort((u, v) => u - v);
    for (let i = 0; i < vals.length - 1; i++) {
      const t = (vals[i] + vals[i + 1]) / 2;
      const g = splitStats(a, t, crit).gain;
      if (g > best.gain + 1e-12) best = { a, t, gain: g };
    }
  }
  return best;
}

function NodeCard({ title, counts, imp, crit }: { title: string; counts: number[]; imp: number; crit: Crit }) {
  const n = counts[0] + counts[1];
  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
      <div className="flex items-baseline justify-between text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
        <span>{title}</span>
        <span className="font-mono normal-case">n = {n}</span>
      </div>
      <div className="mt-1.5 flex h-3 overflow-hidden rounded-full bg-zinc-100">
        {counts.map((k, c) => (
          <div key={c} className="h-full transition-[width] duration-200" style={{ width: n ? `${(k / n) * 100}%` : 0, background: classColor(c) }} />
        ))}
      </div>
      <div className="mt-1 flex items-baseline justify-between font-mono text-[12.5px] text-zinc-700">
        <span>
          <span style={{ color: C.blue }}>●{counts[0]}</span> <span style={{ color: C.orange }}>■{counts[1]}</span>
        </span>
        <span className="font-semibold text-zinc-900">
          {crit === "gini" ? "Gini" : "H"} {fmt(imp, 3)}
        </span>
      </div>
    </div>
  );
}

export function SplitFinder() {
  const [axis, setAxis] = useState<Axis>(1);
  const [t, setT] = useState(4.9);
  const [crit, setCrit] = useState<Crit>("gini");
  const st = splitStats(axis, t, crit);
  const best = useMemo(() => bestSplit(crit), [crit]);
  const bestOnAxis = useMemo(() => {
    let b = { t: 0, gain: -1 };
    const vals = [...new Set(SF.map((p) => coord(p, axis)))].sort((u, v) => u - v);
    for (let i = 0; i < vals.length - 1; i++) {
      const tt = (vals[i] + vals[i + 1]) / 2;
      const g = splitStats(axis, tt, crit).gain;
      if (g > b.gain + 1e-12) b = { t: tt, gain: g };
    }
    return b;
  }, [axis, crit]);
  const score = Math.max(0, st.gain / best.gain);
  const range = axis === 0 ? SF_X : SF_Y;
  const gMax = crit === "gini" ? 0.5 : 1;

  const msg =
    score > 0.999
      ? `This is the best split of all: ${FEAT[best.a]} ≤ ${fmt(best.t, 2)}, with gain ${fmt(best.gain, 3)}. The tree tries every feature and every halfway point between values, and keeps this one.`
      : st.nl === 0 || st.nr === 0
        ? "All points are on one side. This cut separates nothing, so the gain is 0."
        : (st.il < 1e-9 || st.ir < 1e-9) && score < 0.95
          ? `One group is pure (one class only), yet the gain is only ${fmt(st.gain, 3)}. The other group is still mixed, and a bigger group counts more.`
          : `Gain ${fmt(st.gain, 3)} = mix before ${fmt(st.parent, 3)} − average mix after ${fmt(st.weighted, 3)}. ${best.a !== axis ? `Try splitting on ${FEAT[best.a]} instead.` : "Slide the line to make the gain higher."}`;

  return (
    <Figure
      title="Find the best split"
      caption={
        <>
          Drag the line, and switch between cutting on x₁ and on x₂. The cards show the mix in each of the two groups (“children”). The curve below
          shows the gain for every position of the line. Can you reach a score of 100 before pressing the button?
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Split on"
              value={axis}
              onChange={(v) => {
                setAxis(v);
                setT(v === 0 ? 6.5 : 4.9);
              }}
              options={[
                { value: 0, label: "x₁ (vertical line)" },
                { value: 1, label: "x₂ (horizontal line)" },
              ]}
            />
            <Segmented
              label="Measure of mixing"
              value={crit}
              onChange={setCrit}
              options={[
                { value: "gini", label: "Gini" },
                { value: "entropy", label: "Entropy" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Mix before" value={fmt(st.parent, 3)} />
            <Readout label="Mix after" value={fmt(st.weighted, 3)} />
            <Readout label="Gain" value={fmt(st.gain, 3)} color={C.violet} />
            <Readout label="Score" value={`${Math.round(score * 100)} / 100`} sub="best split = 100" />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => {
                setAxis(best.a);
                setT(best.t);
              }}
            >
              Snap to best split
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <div>
          <Plot x={SF_X} y={SF_Y} height={330} xLabel="x₁" yLabel="x₂" ariaLabel="Points of two classes and a cutting line you can drag">
            {(s) => (
              <>
                {axis === 0 ? (
                  <>
                    <Rect s={s} x0={SF_X[0]} x1={t} y0={SF_Y[0]} y1={SF_Y[1]} fill={classColor(st.L[1] > st.L[0] ? 1 : 0)} opacity={0.08} />
                    <Rect s={s} x0={t} x1={SF_X[1]} y0={SF_Y[0]} y1={SF_Y[1]} fill={classColor(st.R[1] > st.R[0] ? 1 : 0)} opacity={0.08} />
                  </>
                ) : (
                  <>
                    <Rect s={s} x0={SF_X[0]} x1={SF_X[1]} y0={SF_Y[0]} y1={t} fill={classColor(st.L[1] > st.L[0] ? 1 : 0)} opacity={0.08} />
                    <Rect s={s} x0={SF_X[0]} x1={SF_X[1]} y0={t} y1={SF_Y[1]} fill={classColor(st.R[1] > st.R[0] ? 1 : 0)} opacity={0.08} />
                  </>
                )}
                {SF.map((p, i) => (
                  <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={5} />
                ))}
                {axis === 0 ? (
                  <>
                    <Seg s={s} x1={t} x2={t} y1={SF_Y[0]} y2={SF_Y[1]} color={C.ink} width={2.5} />
                    <Label s={s} x={t} y={SF_Y[1]} dx={-6} dy={16} anchor="end" size={11} weight={700}>
                      left: x₁ ≤ {fmt(t, 2)}
                    </Label>
                    <DragPoint s={s} x={t} y={SF_Y[1] * 0.5} lock="y" color={C.ink} label="Split threshold on x1" onChange={(nx) => setT(nx)} />
                  </>
                ) : (
                  <>
                    <Seg s={s} x1={SF_X[0]} x2={SF_X[1]} y1={t} y2={t} color={C.ink} width={2.5} />
                    <Label s={s} x={SF_X[1]} y={t} dx={-6} dy={16} anchor="end" size={11} weight={700}>
                      left: x₂ ≤ {fmt(t, 2)}
                    </Label>
                    <DragPoint s={s} x={SF_X[1] * 0.5} y={t} lock="x" color={C.ink} label="Split threshold on x2" onChange={(_, ny) => setT(ny)} />
                  </>
                )}
              </>
            )}
          </Plot>
        </div>
        <div className="space-y-2">
          <NodeCard title={`left (${FEAT[axis]} ≤ t)`} counts={st.L} imp={st.il} crit={crit} />
          <NodeCard title={`right (${FEAT[axis]} > t)`} counts={st.R} imp={st.ir} crit={crit} />
          <div className="rounded-xl bg-zinc-100/70 px-3 py-2 font-mono text-[12px] leading-relaxed text-zinc-700">
            gain = {fmt(st.parent, 3)} − ({st.nl}·{fmt(st.il, 3)} + {st.nr}·{fmt(st.ir, 3)}) / {st.nl + st.nr}
            <br />= <strong className="text-zinc-900">{fmt(st.gain, 3)}</strong>
          </div>
        </div>
      </div>
      <div className="mt-2">
        <Plot
          x={range}
          y={[0, gMax * 0.75]}
          height={150}
          xLabel={`threshold on ${FEAT[axis]}`}
          yLabel="gain"
          yTicks={3}
          ariaLabel="Gain for each position of the cutting line"
        >
          {(s) => (
            <>
              <FnPath s={s} f={(x) => splitStats(axis, x, crit).gain} color={C.violet} width={2} samples={480} />
              <VLine s={s} x={t} color={C.ink} dash="" width={1.5} />
              <circle cx={s.x(t)} cy={s.y(st.gain)} r={5} fill={C.ink} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(bestOnAxis.t)} cy={s.y(bestOnAxis.gain)} r={5} fill="none" stroke={C.green} strokeWidth={2} />
              <Label s={s} x={bestOnAxis.t} y={bestOnAxis.gain} dx={8} dy={-4} color={C.green} size={11} weight={700}>
                best on {FEAT[axis]}: {fmt(bestOnAxis.gain, 3)}
              </Label>
            </>
          )}
        </Plot>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Grow a tree split by split, with partitions and the tree diagram.
// ------------------------------------------------------------------

const GD = blobs(12, [
  { cx: 2.5, cy: 5.5, sd: 1.0, n: 22, c: 0 },
  { cx: 6.8, cy: 5.8, sd: 1.0, n: 22, c: 1 },
  { cx: 4.6, cy: 2.3, sd: 1.05, n: 22, c: 2 },
]);
const GD_B: [number, number, number, number] = [0, 9.6, 0, 8.4];
const G_TREE = growTree(
  GD.map((p) => [p.x, p.y]),
  GD.map((p) => p.c),
  { maxDepth: 4, nClasses: 3 },
);
const G_SPLITS = nodesBFS(G_TREE).filter((n) => n.left && n.right);

/** In-order layout: leaves get consecutive slots, parents sit above the middle of their children. */
function layoutTree(root: TNode) {
  const pos = new Map<number, { x: number; y: number }>();
  let slot = 0;
  const rec = (nd: TNode): number => {
    if (!nd.left || !nd.right) {
      const x = slot++;
      pos.set(nd.id, { x, y: nd.depth });
      return x;
    }
    const a = rec(nd.left);
    const b = rec(nd.right);
    const x = (a + b) / 2;
    pos.set(nd.id, { x, y: nd.depth });
    return x;
  };
  rec(root);
  return { pos, slots: slot };
}
const G_LAYOUT = layoutTree(G_TREE);

function nodeBounds(root: TNode, b: [number, number, number, number]) {
  const out = new Map<number, [number, number, number, number]>();
  const rec = (nd: TNode, x0: number, x1: number, y0: number, y1: number) => {
    out.set(nd.id, [x0, x1, y0, y1]);
    if (!nd.left || !nd.right) return;
    if (nd.feature === 0) {
      rec(nd.left, x0, nd.threshold, y0, y1);
      rec(nd.right, nd.threshold, x1, y0, y1);
    } else {
      rec(nd.left, x0, x1, y0, nd.threshold);
      rec(nd.right, x0, x1, nd.threshold, y1);
    }
  };
  rec(root, ...b);
  return out;
}
const G_BOUNDS = nodeBounds(G_TREE, GD_B);

function visibleNodes(root: TNode, revealed: ReadonlySet<number>): TNode[] {
  const out: TNode[] = [];
  const walk = (nd: TNode) => {
    out.push(nd);
    if (nd.left && nd.right && revealed.has(nd.id)) {
      walk(nd.left);
      walk(nd.right);
    }
  };
  walk(root);
  return out;
}

function TreeDiagram({
  root,
  revealed,
  selected,
  onSelect,
  newest,
}: {
  root: TNode;
  revealed: ReadonlySet<number>;
  selected: number;
  onSelect: (id: number) => void;
  newest: number | null;
}) {
  const W = 92;
  const H = 74;
  const bw = 80;
  const bh = 46;
  const width = G_LAYOUT.slots * W;
  const height = (treeDepth(root) + 1) * H;
  const visible = visibleNodes(root, revealed);
  const P = (nd: TNode) => {
    const p = G_LAYOUT.pos.get(nd.id)!;
    return { cx: p.x * W + W / 2, cy: p.y * H + bh / 2 + 4 };
  };
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full select-none" role="img" aria-label="Decision tree diagram">
        {visible.map((nd) =>
          nd.left && nd.right && revealed.has(nd.id)
            ? [nd.left, nd.right].map((ch, k) => {
                const a = P(nd);
                const b = P(ch);
                return (
                  <g key={`${nd.id}-${k}`}>
                    <line x1={a.cx} y1={a.cy + bh / 2} x2={b.cx} y2={b.cy - bh / 2} stroke={C.faint} strokeWidth={1.5} />
                    <text x={(a.cx + b.cx) / 2 + (k ? 6 : -6)} y={(a.cy + bh / 2 + b.cy - bh / 2) / 2} fontSize={10} fill={C.muted} textAnchor={k ? "start" : "end"}>
                      {k ? "no" : "yes"}
                    </text>
                  </g>
                );
              })
            : null,
        )}
        {visible.map((nd) => {
          const { cx, cy } = P(nd);
          const split = nd.left && nd.right && revealed.has(nd.id);
          const n = nd.n;
          const sel = nd.id === selected;
          const starts = nd.counts.map((_, c) => nd.counts.slice(0, c).reduce((a, b) => a + b, 0));
          return (
            <g key={nd.id} onClick={() => onSelect(nd.id)} style={{ cursor: "pointer" }}>
              <rect
                x={cx - bw / 2}
                y={cy - bh / 2}
                width={bw}
                height={bh}
                rx={8}
                fill={split ? "#ffffff" : classTint(nd.value, 0.72)}
                stroke={sel ? C.ink : nd.id === newest ? C.violet : C.faint}
                strokeWidth={sel ? 2.5 : nd.id === newest ? 2 : 1}
              />
              <text x={cx} y={cy - 7} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>
                {split ? `${FEAT[nd.feature]} ≤ ${fmt(nd.threshold, 2)}` : `leaf → ${["●", "■", "▲"][nd.value]}`}
              </text>
              <text x={cx} y={cy + 7} textAnchor="middle" fontSize={10} fill={C.text}>
                n={n} · G {fmt(nd.impurity, 2)}
              </text>
              {nd.counts.map((k, c) => (
                <rect key={c} x={cx - bw / 2 + 8 + ((bw - 16) * starts[c]) / n} y={cy + 12} width={((bw - 16) * k) / n} height={5} fill={classColor(c)} />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function TreeGrower() {
  const st = useStepper(G_SPLITS.length + 1, { interval: 1500 });
  const k = st.i;
  const revealed = useMemo(() => new Set(G_SPLITS.slice(0, k).map((n) => n.id)), [k]);
  const [pick, setPick] = useState<{ id: number; step: number } | null>(null);
  const newest = k > 0 ? G_SPLITS[k - 1] : null;
  const selected = pick && pick.step === k ? pick.id : (newest?.id ?? G_TREE.id);
  const stop = (nd: TNode) => !revealed.has(nd.id);
  const rects = leafRectsBy(G_TREE, GD_B, stop);
  const trainAcc = GD.filter((p) => leafOfBy(G_TREE, [p.x, p.y], stop).value === p.c).length / GD.length;
  const selNode = nodesBFS(G_TREE).find((n) => n.id === selected)!;
  const sb = G_BOUNDS.get(selected)!;

  let msg: string;
  if (k === 0) msg = `The first box (the root) holds all ${G_TREE.n} points, 22 of each class. Its Gini mix is ${fmt(G_TREE.impurity, 3)}. Guessing the most common class gets only ${pct(trainAcc, 0)} right. Press Next to ask a question.`;
  else {
    const nd = newest!;
    const wl = (nd.left!.n * nd.left!.impurity + nd.right!.n * nd.right!.impurity) / nd.n;
    msg = `Split ${k}: the box with ${nd.n} points (Gini ${fmt(nd.impurity, 3)}) is cut at ${FEAT[nd.feature]} ≤ ${fmt(nd.threshold, 2)}. The average Gini of the two new boxes is ${fmt(wl, 3)}. The tree now gets ${pct(trainAcc, 0)} of these points right.`;
    if (k === G_SPLITS.length) msg += ` Every final box (leaf) is now pure or 4 questions deep: ${countLeaves(G_TREE)} leaves, ${G_SPLITS.length} questions.`;
  }

  return (
    <Figure
      title="Grow a tree, one question at a time"
      caption={
        <>
          Each question is the best single cut for the points in one box, found as in the figure above. Then the same is done inside both new boxes.
          In the diagram, “n” is the number of points and “G” is the Gini mix. Click any box in the diagram to outline its area.
        </>
      }
      controls={<StepControls stepper={st} label={`${k} of ${G_SPLITS.length} splits`} />}
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Plot x={[GD_B[0], GD_B[1]]} y={[GD_B[2], GD_B[3]]} width={400} height={350} xLabel="x₁" yLabel="x₂" grid={false} ariaLabel="The points, cut into rectangles by the tree">
          {(s) => (
            <>
              {rects.map((r) => (
                <Rect key={r.node.id} s={s} x0={r.x0} x1={r.x1} y0={r.y0} y1={r.y1} fill={classTint(r.node.value, 0.55)} opacity={0.55} />
              ))}
              {G_SPLITS.slice(0, k).map((nd) => {
                const b = G_BOUNDS.get(nd.id)!;
                const fresh = nd.id === newest?.id;
                return nd.feature === 0 ? (
                  <Seg key={nd.id} s={s} x1={nd.threshold} x2={nd.threshold} y1={b[2]} y2={b[3]} color={fresh ? C.violet : C.ink} width={fresh ? 3 : 1.75} />
                ) : (
                  <Seg key={nd.id} s={s} x1={b[0]} x2={b[1]} y1={nd.threshold} y2={nd.threshold} color={fresh ? C.violet : C.ink} width={fresh ? 3 : 1.75} />
                );
              })}
              <rect
                x={s.x(sb[0]) + 1.5}
                y={s.y(sb[3]) + 1.5}
                width={Math.max(0, s.x(sb[1]) - s.x(sb[0]) - 3)}
                height={Math.max(0, s.y(sb[2]) - s.y(sb[3]) - 3)}
                fill="none"
                stroke={C.ink}
                strokeWidth={2.5}
                strokeDasharray="6 4"
              />
              {GD.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={4.2} />
              ))}
            </>
          )}
        </Plot>
        <div>
          <div className="overflow-x-auto">
            <div className="min-w-[30rem]">
              <TreeDiagram root={G_TREE} revealed={revealed} selected={selected} newest={newest?.id ?? null} onSelect={(id) => setPick({ id, step: k })} />
            </div>
          </div>
          <div className="mt-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13px] text-zinc-700">
            <span className="font-semibold text-zinc-900">Selected box</span> (dashed): {selNode.n} points, by class{" "}
            <span className="font-mono">
              <span style={{ color: C.blue }}>●{selNode.counts[0]}</span> <span style={{ color: C.orange }}>■{selNode.counts[1]}</span>{" "}
              <span style={{ color: C.aqua }}>▲{selNode.counts[2]}</span>
            </span>
            , Gini {fmt(selNode.impurity, 3)}, guesses {["●", "■", "▲"][selNode.value]}.
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Overfitting: depth, min_samples_leaf and cost-complexity pruning.
// ------------------------------------------------------------------

const O_X: [number, number] = [-1.6, 2.6];
const O_Y: [number, number] = [-1.2, 1.7];

function noisyMoons(seed: number, n: number): LP[] {
  const r = mulberry32(seed + 1000);
  return moons(seed, n, 0.25).map((p) => (r() < 0.1 ? { ...p, c: 1 - p.c } : p));
}
const O_TEST = noisyMoons(99, 1000);

type Knob = "depth" | "leaf" | "ccp";
const accBy = (root: TNode, pts: readonly LP[], stop: (n: TNode) => boolean) => pts.filter((p) => leafOfBy(root, [p.x, p.y], stop).value === p.c).length / pts.length;

function leavesBy(root: TNode, stop: (n: TNode) => boolean): number {
  return !root.left || !root.right || stop(root) ? 1 : leavesBy(root.left, stop) + leavesBy(root.right, stop);
}

export function OverfitLab() {
  const [seed, setSeed] = useState(5);
  const [knob, setKnob] = useState<Knob>("depth");
  const [depth, setDepth] = useState(3);
  const [leaf, setLeaf] = useState(1);
  const [alpha, setAlpha] = useState(0);

  const train = useMemo(() => noisyMoons(seed, 150), [seed]);
  const model = useMemo(() => {
    const X = train.map((p) => [p.x, p.y]);
    const y = train.map((p) => p.c);
    const full = growTree(X, y, { maxDepth: 30 });
    const byLeaf = Array.from({ length: 30 }, (_, i) => growTree(X, y, { maxDepth: 30, minSamplesLeaf: i + 1 }));
    const path = pruningPath(full);
    const never = () => false;
    const curves = {
      depth: Array.from({ length: 12 }, (_, i) => {
        const stop = (n: TNode) => n.depth >= i + 1;
        return [i + 1, accBy(full, train, stop), accBy(full, O_TEST, stop)] as const;
      }),
      leaf: byLeaf.map((t, i) => [i + 1, accBy(t, train, never), accBy(t, O_TEST, never)] as const),
      ccp: Array.from({ length: 41 }, (_, i) => {
        const a = i * 0.001;
        const stop = (n: TNode) => (path.prunedAt.get(n.id) ?? Infinity) <= a;
        return [a, accBy(full, train, stop), accBy(full, O_TEST, stop)] as const;
      }),
    };
    return { full, byLeaf, path, curves };
  }, [train]);

  const tree = knob === "leaf" ? model.byLeaf[leaf - 1] : model.full;
  const stop =
    knob === "depth"
      ? (n: TNode) => n.depth >= depth
      : knob === "ccp"
        ? (n: TNode) => (model.path.prunedAt.get(n.id) ?? Infinity) <= alpha + 1e-12
        : () => false;
  const grid = evalGrid(O_X, O_Y, 84, 58, (x, y) => leafOfBy(tree, [x, y], stop).value);
  const trAcc = accBy(tree, train, stop);
  const teAcc = accBy(tree, O_TEST, stop);
  const nLeaves = leavesBy(tree, stop);
  const curve = model.curves[knob];
  const cur = knob === "depth" ? depth : knob === "leaf" ? leaf : alpha;
  const bestRow = curve.reduce((b, r) => (r[2] > b[2] ? r : b), curve[0]);
  const xr: [number, number] = knob === "depth" ? [1, 12] : knob === "leaf" ? [1, 30] : [0, 0.04];

  const gap = trAcc - teAcc;
  const msg =
    gap > 0.12
      ? `Overfitting: ${nLeaves} leaves learn the training points by heart (${pct(trAcc, 0)} right), even the wrong labels. On new points only ${pct(teAcc, 0)} are right. Look for tiny islands around single points.`
      : nLeaves <= 3
        ? `Too simple (underfitting): ${nLeaves} leaves cannot follow the two curved shapes. Train ${pct(trAcc, 0)}, test ${pct(teAcc, 0)}.`
        : `Train and test are fairly close: ${nLeaves} leaves, train ${pct(trAcc, 0)}, test ${pct(teAcc, 0)}. The best test accuracy on this curve is ${pct(bestRow[2], 1)}.`;

  return (
    <Figure
      title="How complex should the tree be?"
      caption={
        <>
          The points form two curved shapes (“moons”), and 10% of the labels are flipped on purpose. Pick a setting and slide it. Left: what the tree
          guesses in each area. Right: the share it gets right on training points and on new (test) points. Then set max_depth to 12 and press “New
          training sample”. The areas jump around: that is high variance.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Setting that limits the tree"
            value={knob}
            onChange={setKnob}
            options={[
              { value: "depth", label: "max_depth" },
              { value: "leaf", label: "min_samples_leaf" },
              { value: "ccp", label: "ccp_alpha (pruning)" },
            ]}
          />
          <ControlGrid cols={2}>
            {knob === "depth" && <Slider label="max_depth" value={depth} min={1} max={12} step={1} onChange={setDepth} format={(v) => `${v}`} />}
            {knob === "leaf" && <Slider label="min_samples_leaf" value={leaf} min={1} max={30} step={1} onChange={setLeaf} format={(v) => `${v}`} />}
            {knob === "ccp" && <Slider label="ccp_alpha" value={alpha} min={0} max={0.04} step={0.001} onChange={setAlpha} format={(v) => fmt(v, 3)} hint="Cut branches that save less than α of mixing per extra leaf" />}
            <Readouts cols={3}>
              <Readout label="Leaves" value={nLeaves} />
              <Readout label="Train acc" value={pct(trAcc, 0)} color={C.blue} />
              <Readout label="Test acc" value={pct(teAcc, 0)} color={C.orange} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setSeed(newSeed())}>
              New training sample
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSeed(5)}>
              Original sample
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={O_X} y={O_Y} width={420} height={320} grid={false} ariaLabel="The tree's guess in each area, with the training points">
          {(s) => (
            <>
              <RegionFill s={s} grid={grid} color={(v) => classTint(v, 0.7)} />
              <path d={labelEdgesPath(s, grid)} stroke={C.ink} strokeWidth={1.25} fill="none" opacity={0.6} />
              {train.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={3.8} />
              ))}
            </>
          )}
        </Plot>
        <Plot
          x={xr}
          y={[0.5, 1.02]}
          width={420}
          height={320}
          xLabel={knob === "depth" ? "max_depth (more complex →)" : knob === "leaf" ? "min_samples_leaf (← more complex)" : "ccp_alpha (← more complex)"}
          yLabel="accuracy"
          formatY={(v) => `${Math.round(v * 100)}%`}
          ariaLabel="Train and test accuracy for each value of the setting"
        >
          {(s) => (
            <>
              <VLine s={s} x={cur} color={C.ink} dash="" width={1.5} />
              <polyline
                points={curve.map((r) => `${s.x(r[0])},${s.y(r[1])}`).join(" ")}
                fill="none"
                stroke={C.blue}
                strokeWidth={2.25}
                strokeLinejoin="round"
              />
              <polyline
                points={curve.map((r) => `${s.x(r[0])},${s.y(r[2])}`).join(" ")}
                fill="none"
                stroke={C.orange}
                strokeWidth={2.25}
                strokeDasharray="6 4"
                strokeLinejoin="round"
              />
              <circle cx={s.x(cur)} cy={s.y(trAcc)} r={5} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(cur)} cy={s.y(teAcc)} r={5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(bestRow[0])} cy={s.y(bestRow[2])} r={7} fill="none" stroke={C.green} strokeWidth={2} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "train accuracy", color: C.blue },
          { label: "test accuracy", color: C.orange, dash: true },
          { label: "best test setting", color: C.green, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Regression tree: piecewise-constant fit on draggable points.
// ------------------------------------------------------------------

type P2 = [number, number];
const R_PTS: P2[] = (() => {
  const rng = mulberry32(31);
  return Array.from({ length: 24 }, (_, i) => {
    const x = 0.3 + (9.4 * (i + 0.2 + 0.6 * rng())) / 24;
    // rounded, so the server and the browser agree to the last digit
    return [x, +(3 + 1.7 * Math.sin(0.75 * x) + 0.25 * x - 1 + randn(rng, 0, 0.35)).toFixed(6)] as P2;
  });
})();

function leafIntervals(root: TNode, lo: number, hi: number, maxDepth: number) {
  const out: { a: number; b: number; v: number; n: number }[] = [];
  const rec = (nd: TNode, a: number, b: number) => {
    if (!nd.left || !nd.right || nd.depth >= maxDepth) {
      out.push({ a, b, v: nd.value, n: nd.n });
      return;
    }
    rec(nd.left, a, nd.threshold);
    rec(nd.right, nd.threshold, b);
  };
  rec(root, lo, hi);
  return out;
}

export function RegressionTreeLab() {
  const [pts, setPts] = useState<P2[]>(R_PTS);
  const [depth, setDepth] = useState(2);
  const [minLeaf, setMinLeaf] = useState(1);
  const tree = growTree(
    pts.map((p) => [p[0]]),
    pts.map((p) => p[1]),
    { criterion: "mse", maxDepth: depth, minSamplesLeaf: minLeaf },
  );
  const segs = leafIntervals(tree, 0, 10, depth);
  const pred = (x: number) => leafOf(tree, [x]).value;
  const mse = pts.reduce((a, p) => a + (p[1] - pred(p[0])) ** 2, 0) / pts.length;
  const ybar = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const sst = pts.reduce((a, p) => a + (p[1] - ybar) ** 2, 0) / pts.length;
  const splits = nodesBFS(tree).filter((n) => n.left && n.right);
  const root = tree;
  const rootGain = root.left && root.right ? root.impurity - (root.left.n * root.left.impurity + root.right.n * root.right.impurity) / root.n : 0;

  return (
    <Figure
      title="Regression trees: flat steps of averages"
      caption={
        <>
          Each leaf guesses the <strong>average</strong> of its points, so the line is made of flat steps. Each cut is chosen to make the squared
          misses (MSE, mean squared error) small. Drag points and watch steps jump. Raise the depth until almost every point has its own step.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="max_depth" value={depth} min={1} max={6} step={1} onChange={setDepth} format={(v) => `${v}`} hint={`Up to ${2 ** depth} leaves`} />
            <Slider label="min_samples_leaf" value={minLeaf} min={1} max={8} step={1} onChange={setMinLeaf} format={(v) => `${v}`} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Leaves" value={segs.length} />
            <Readout label="Train MSE" value={fmt(mse, 3)} />
            <Readout label="R² (share explained)" value={fmt(1 - mse / sst, 3)} />
            <Readout label="First cut" value={root.left ? `x ≤ ${fmt(root.threshold, 2)}` : "none"} sub={root.left ? `spread falls by ${fmt(rootGain, 3)}` : undefined} />
          </Readouts>
          <Button size="sm" variant="ghost" onClick={() => setPts(R_PTS)}>
            Reset points
          </Button>
        </div>
      }
    >
      <Narration>
        {segs.length >= pts.length - 2
          ? `${segs.length} leaves for ${pts.length} points: almost every point is its own average. Train MSE ${fmt(mse, 3)} looks great, but the tree has only memorized.`
          : `${segs.length} leaves. The first cut, at x = ${fmt(root.threshold, 2)}, is the one that shrinks the spread of y the most. Each leaf is flat, and past the last cut the line stays flat.`}
      </Narration>
      <div className="mt-3">
        <Plot x={[0, 10]} y={[0, 6.5]} height={340} xLabel="x" yLabel="y" ariaLabel="Flat steps of a regression tree through points you can drag">
          {(s) => (
            <>
              {splits.map((n) => (
                <VLine key={n.id} s={s} x={n.threshold} color={C.faint} dash="3 4" width={1.25} />
              ))}
              {pts.map((p, i) => (
                <Seg key={`r${i}`} s={s} x1={p[0]} y1={p[1]} x2={p[0]} y2={pred(p[0])} color={C.orange} width={1.25} opacity={0.7} />
              ))}
              {segs.map((g, i) => (
                <g key={i}>
                  {i > 0 && <Seg s={s} x1={g.a} x2={g.a} y1={segs[i - 1].v} y2={g.v} color={C.violet} width={1.5} dash="3 3" />}
                  <Seg s={s} x1={g.a} x2={g.b} y1={g.v} y2={g.v} color={C.violet} width={3.5} />
                </g>
              ))}
              {pts.map((p, i) => (
                <DragPoint
                  key={i}
                  s={s}
                  x={p[0]}
                  y={p[1]}
                  r={5.5}
                  color={C.blue}
                  label={`Point ${i + 1}`}
                  onChange={(nx, ny) => setPts(pts.map((q, j) => (j === i ? ([nx, ny] as P2) : q)))}
                />
              ))}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "training points (drag)", color: C.blue, shape: "dot" },
          { label: "tree prediction (leaf means)", color: C.violet },
          { label: "miss (residual)", color: C.orange },
          { label: "cut point", color: C.faint, dash: true },
        ]}
      />
    </Figure>
  );
}
