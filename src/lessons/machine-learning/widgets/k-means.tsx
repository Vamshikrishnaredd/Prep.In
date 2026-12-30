"use client";

import { useMemo, useState } from "react";
import { Arrow, Bars, Label, Legend, Plot, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import {
  ClassMark,
  RegionFill,
  blobs,
  classColor,
  classTint,
  evalGrid,
  kmeans,
  kmeansBest,
  kmeansPPIdx,
  matchAccuracy,
  moons,
  nearest,
  silhouettes,
  type Centroid,
  type LP,
  type XY,
} from "./_shared-b";
import type { Scale } from "@/components/viz/plot";

/** A centroid marker: a ringed cross in the cluster color. */
function CentroidMark({ s, x, y, c, r = 9 }: { s: Scale; x: number; y: number; c: number; r?: number }) {
  const cx = s.x(x);
  const cy = s.y(y);
  return (
    <g pointerEvents="none">
      <circle cx={cx} cy={cy} r={r} fill={classColor(c)} stroke={C.ink} strokeWidth={2} />
      <path d={`M${cx - r * 0.5},${cy}h${r}M${cx},${cy - r * 0.5}v${r}`} stroke="#fff" strokeWidth={2.2} />
    </g>
  );
}

function inertiaOf(pts: readonly XY[], labels: readonly number[], cents: readonly Centroid[]) {
  return pts.reduce((a, p, i) => a + (p.x - cents[labels[i]][0]) ** 2 + (p.y - cents[labels[i]][1]) ** 2, 0);
}

// ------------------------------------------------------------------
// 1. Lloyd's algorithm, step by step, with draggable starting centroids.
// ------------------------------------------------------------------

const L_PTS = blobs(41, [
  { cx: 2.2, cy: 5.2, sd: 0.7, n: 30, c: 0 },
  { cx: 7.6, cy: 5.6, sd: 0.75, n: 30, c: 1 },
  { cx: 3.2, cy: 1.8, sd: 0.7, n: 30, c: 2 },
  { cx: 7.4, cy: 1.7, sd: 0.8, n: 30, c: 3 },
]);
const L_X: [number, number] = [0, 10];
const L_Y: [number, number] = [0, 7];
const L_DEFAULT: Centroid[] = [
  [1, 1],
  [2, 1.5],
  [1.5, 2.6],
  [9, 6.5],
];

type LStep = { phase: "init" | "assign" | "update"; cents: Centroid[]; prev?: Centroid[]; labels: number[] | null; inertia: number; moved: number };

function lloydSteps(init: Centroid[]): LStep[] {
  const run = kmeans(L_PTS, init);
  const H = run.history;
  const steps: LStep[] = [{ phase: "init", cents: init, labels: null, inertia: NaN, moved: 0 }];
  for (let i = 0; i < H.length; i++) {
    const before = i > 0 ? H[i - 1].labels : null;
    const moved = before ? H[i].labels.filter((v, j) => v !== before[j]).length : L_PTS.length;
    steps.push({ phase: "assign", cents: H[i].cents, labels: H[i].labels, inertia: H[i].inertia, moved });
    if (i < H.length - 1) steps.push({ phase: "update", cents: H[i + 1].cents, prev: H[i].cents, labels: H[i].labels, inertia: inertiaOf(L_PTS, H[i].labels, H[i + 1].cents), moved: 0 });
  }
  return steps;
}

function randomCentroids(k: number): Centroid[] {
  const rng = mulberry32(newSeed());
  return Array.from({ length: k }, () => [L_X[0] + 0.5 + rng() * 9, L_Y[0] + 0.5 + rng() * 6] as Centroid);
}

export function LloydLab() {
  const [init, setInit] = useState<Centroid[]>(L_DEFAULT);
  const steps = useMemo(() => lloydSteps(init), [init]);
  const st = useStepper(steps.length, { interval: 1000 });
  const cur = steps[st.i];
  const k = init.length;
  const best = useMemo(() => kmeansBest(L_PTS, k, 1, 30).inertia, [k]);
  const grid = useMemo(() => evalGrid(L_X, L_Y, 60, 42, (x, y) => nearest({ x, y }, cur.cents).k), [cur]);
  const trail = steps.slice(0, st.i + 1).filter((s) => s.phase !== "assign");
  const bars = steps.filter((s) => s.phase !== "init");
  const shown = st.i;
  const last = st.i === steps.length - 1;

  function restartFrom(cents: Centroid[]) {
    setInit(cents);
    st.reset();
  }

  let msg: string;
  if (cur.phase === "init") msg = `${k} starting centroids (the ringed crosses). Press Next, or drag them somewhere else first. Each shaded area is the region closer to that centroid than to any other (its Voronoi cell).`;
  else if (cur.phase === "assign")
    msg = last
      ? `Converged: no point changed cluster, so the centroids will not move again. Final inertia ${fmt(cur.inertia, 1)} after ${bars.filter((b) => b.phase === "update").length} updates.${cur.inertia > best * 1.01 ? ` That is a local minimum: ${fmt(best, 1)} is possible with ${k} centroids. Drag a centroid or press k-means++ start.` : ""}`
      : `Assign: every point joins its nearest centroid (${cur.moved} point${cur.moved === 1 ? "" : "s"} ${st.i === 1 ? "assigned" : "changed cluster"}). Inertia (all squared distances to the chosen centroids, added up) = ${fmt(cur.inertia, 1)}.`;
  else msg = `Update: each centroid jumps to the mean (average) of its points. For a fixed group, the mean gives the smallest total squared distance, so inertia is now ${fmt(cur.inertia, 1)}.`;

  return (
    <Figure
      title="Assign, update, repeat"
      caption={
        <>
          Press Next to make one move at a time. Neither move can raise the inertia (the total of the squared distances), so the process always
          stops. It may stop at a <em>local</em> minimum: an answer that depends on where the centroids started. Drag a centroid at any time to
          restart from there.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} label={cur.phase === "init" ? "Initial centroids" : `${cur.phase === "assign" ? "Assign" : "Update"} step · ${shown} of ${steps.length - 1}`} />
          <ControlGrid cols={2}>
            <Slider label="k (number of clusters)" value={k} min={2} max={6} step={1} onChange={(v) => restartFrom(v === 4 ? L_DEFAULT : randomCentroids(v))} format={(v) => `${v}`} />
            <div className="flex flex-wrap items-end gap-2">
              <Button size="sm" onClick={() => restartFrom(randomCentroids(k))}>
                Random start
              </Button>
              <Button size="sm" onClick={() => restartFrom(kmeansPPIdx(L_PTS, k, mulberry32(newSeed())).map((i) => [L_PTS[i].x, L_PTS[i].y] as Centroid))}>
                k-means++ start
              </Button>
              <Button size="sm" variant="ghost" onClick={() => restartFrom(L_DEFAULT)}>
                Reset
              </Button>
            </div>
          </ControlGrid>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <Plot x={L_X} y={L_Y} width={460} height={330} grid={false} ariaLabel="Points, centroids and Voronoi cells during k-means">
          {(s) => (
            <>
              <RegionFill s={s} grid={grid} color={(v) => classTint(v, 0.84)} />
              {L_PTS.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={cur.labels ? cur.labels[i] : 0} color={cur.labels ? undefined : C.faint} r={4} />
              ))}
              {Array.from({ length: k }, (_, j) => (
                <polyline
                  key={`t${j}`}
                  points={trail.map((t) => `${s.x(t.cents[j][0])},${s.y(t.cents[j][1])}`).join(" ")}
                  fill="none"
                  stroke={C.ink}
                  strokeWidth={1.25}
                  strokeDasharray="3 3"
                  opacity={0.6}
                />
              ))}
              {cur.phase === "update" &&
                cur.prev &&
                cur.cents.map((c, j) => <Arrow key={`a${j}`} s={s} from={cur.prev![j]} to={c} color={C.ink} width={2} head={9} />)}
              {cur.cents.map((c, j) => (
                <CentroidMark key={`c${j}`} s={s} x={c[0]} y={c[1]} c={j} />
              ))}
              {cur.cents.map((c, j) => (
                <DragPoint
                  key={`d${j}`}
                  s={s}
                  x={c[0]}
                  y={c[1]}
                  r={9}
                  color="transparent"
                  label={`Centroid ${j + 1}`}
                  onChange={(nx, ny) => restartFrom(cur.cents.map((q, m) => (m === j ? ([nx, ny] as Centroid) : q)))}
                />
              ))}
            </>
          )}
        </Plot>
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Inertia after each step</div>
          <Plot
            x={[0.4, Math.max(6, bars.length) + 0.6]}
            y={[0, Math.max(...bars.map((b) => b.inertia)) * 1.1]}
            width={300}
            height={300}
            xTicks={[]}
            yTicks={4}
            ariaLabel="Inertia after each assign and update step"
          >
            {(s) => (
              <Bars
                s={s}
                gap={3}
                data={bars.map((b, i) => ({
                  x0: i + 0.5,
                  x1: i + 1.5,
                  y: b.inertia,
                  color: b.phase === "assign" ? C.blue : C.orange,
                  opacity: i + 1 <= st.i ? 0.9 : 0.12,
                }))}
              />
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "after assign", color: C.blue, shape: "box" },
              { label: "after update", color: C.orange, shape: "box" },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Choosing k: elbow and silhouette.
// ------------------------------------------------------------------

const K_PTS = blobs(5, [
  { cx: 2, cy: 5.5, sd: 0.8, n: 40, c: 0 },
  { cx: 7.5, cy: 5.8, sd: 0.8, n: 40, c: 1 },
  { cx: 3, cy: 1.8, sd: 0.8, n: 40, c: 2 },
  { cx: 7.8, cy: 1.9, sd: 0.8, n: 40, c: 3 },
]);
const K_MAX = 8;

export function ChooseKLab() {
  const [k, setK] = useState(3);
  const res = useMemo(
    () =>
      Array.from({ length: K_MAX }, (_, i) => {
        const kk = i + 1;
        const r = kmeansBest(K_PTS, kk, 7, 5);
        const sil = kk > 1 ? silhouettes(K_PTS, r.labels, kk) : K_PTS.map(() => 0);
        return { k: kk, ...r, sil, meanSil: kk > 1 ? sil.reduce((a, b) => a + b, 0) / sil.length : NaN };
      }),
    [],
  );
  const cur = res[k - 1];
  const bestSil = res.slice(1).reduce((b, r) => (r.meanSil > b.meanSil ? r : b), res[1]);
  const silBars = useMemo(
    () =>
      Array.from({ length: k }, (_, c) =>
        cur.sil
          .map((v, i) => ({ s: v, c: cur.labels[i] }))
          .filter((o) => o.c === c)
          .sort((a, b) => b.s - a.s),
      ).flat(),
    [cur, k],
  );
  const drop = k > 1 ? res[k - 2].inertia - cur.inertia : NaN;

  return (
    <Figure
      title="How many clusters? Elbow and silhouette"
      caption={
        <>
          Slide k. Inertia keeps falling as k grows (one cluster per point gives 0), so look for the <strong>elbow</strong>, where extra
          clusters stop paying off. The <strong>silhouette</strong> compares a point&apos;s average distance to its own cluster (a) with that to
          the nearest other cluster (b): s = (b − a) / max(a, b). It runs from −1 (wrong cluster) to +1 (well separated).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="k" value={k} min={1} max={K_MAX} step={1} onChange={setK} format={(v) => `${v}`} />
            <Readouts cols={3}>
              <Readout label="Inertia" value={fmt(cur.inertia, 0)} color={C.blue} />
              <Readout label="Drop vs k−1" value={k > 1 ? fmt(drop, 0) : "—"} />
              <Readout label="Mean silhouette" value={k > 1 ? fmt(cur.meanSil, 3) : "—"} color={C.orange} />
            </Readouts>
          </ControlGrid>
        </div>
      }
    >
      <Narration>
        {k === 1
          ? "One cluster: the inertia is the total spread of the data. The silhouette needs at least two clusters."
          : k < 4
            ? `k = ${k}: real groups are being merged, so adding a cluster still cuts inertia a lot (by ${fmt(drop, 0)}). Look for the bend.`
            : k === 4
              ? `k = 4: the elbow. Going from 3 to 4 removed ${fmt(drop, 0)}; going to 5 removes only ${fmt(res[3].inertia - res[4].inertia, 0)}. The silhouette also peaks here (${fmt(cur.meanSil, 3)}).`
              : `k = ${k}: a real blob is being split in two. Inertia improves only a little and the silhouette drops (best was ${fmt(bestSil.meanSil, 3)} at k = ${bestSil.k}): points of a split group sit close to the other half, so b is not much bigger than a.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[0, 10]} y={[0, 7.6]} width={420} height={300} grid={false} ariaLabel="Data colored by k-means cluster">
          {(s) => (
            <>
              {K_PTS.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={cur.labels[i]} r={4} opacity={+(0.35 + 0.65 * Math.max(0, cur.sil[i])).toFixed(3)} />
              ))}
              {cur.cents.map((c, j) => (
                <CentroidMark key={j} s={s} x={c[0]} y={c[1]} c={j} r={8} />
              ))}
            </>
          )}
        </Plot>
        <div className="space-y-2">
          <Plot x={[0.5, K_MAX + 0.5]} y={[0, 2000]} width={420} height={150} xTicks={K_MAX} yTicks={3} yLabel="inertia" ariaLabel="Elbow plot">
            {(s) => (
              <>
                <VLine s={s} x={k} color={C.ink} dash="" width={1.25} />
                <polyline points={res.map((r) => `${s.x(r.k)},${s.y(r.inertia)}`).join(" ")} fill="none" stroke={C.blue} strokeWidth={2.25} />
                {res.map((r) => (
                  <circle key={r.k} cx={s.x(r.k)} cy={s.y(r.inertia)} r={r.k === k ? 6 : 3.5} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
                ))}
              </>
            )}
          </Plot>
          <Plot x={[0.5, K_MAX + 0.5]} y={[0, 0.8]} width={420} height={150} xTicks={K_MAX} yTicks={4} xLabel="k" yLabel="silhouette" ariaLabel="Mean silhouette versus k">
            {(s) => (
              <>
                <VLine s={s} x={k} color={C.ink} dash="" width={1.25} />
                <polyline
                  points={res
                    .slice(1)
                    .map((r) => `${s.x(r.k)},${s.y(r.meanSil)}`)
                    .join(" ")}
                  fill="none"
                  stroke={C.orange}
                  strokeWidth={2.25}
                  strokeDasharray="6 4"
                />
                {res.slice(1).map((r) => (
                  <circle key={r.k} cx={s.x(r.k)} cy={s.y(r.meanSil)} r={r.k === k ? 6 : 3.5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
                ))}
              </>
            )}
          </Plot>
        </div>
      </div>
      {k > 1 && (
        <div className="mt-3">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Silhouette of every point, grouped by cluster</div>
          <svg viewBox={`0 0 ${silBars.length * 4 + 4} 64`} className="block h-16 w-full" preserveAspectRatio="none" role="img" aria-label="Silhouette plot">
            <line x1={0} x2={silBars.length * 4 + 4} y1={40} y2={40} stroke={C.axis} strokeWidth={1} vectorEffect="non-scaling-stroke" />
            {silBars.map((o, i) => (
              <rect key={i} x={2 + i * 4} width={3.2} y={o.s >= 0 ? 40 - o.s * 38 : 40} height={Math.abs(o.s) * 38} fill={classColor(o.c)} />
            ))}
          </svg>
          <p className="mt-1 text-[12px] text-zinc-500">Bars below the line are points closer to another cluster than to their own.</p>
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Initialization: random vs k-means++.
// ------------------------------------------------------------------

const I_PTS = blobs(9, [
  { cx: 1.5, cy: 5.5, sd: 0.45, n: 25, c: 0 },
  { cx: 4.8, cy: 5.8, sd: 0.45, n: 25, c: 1 },
  { cx: 8.3, cy: 5.4, sd: 0.45, n: 25, c: 2 },
  { cx: 1.8, cy: 1.6, sd: 0.45, n: 25, c: 3 },
  { cx: 5.1, cy: 1.9, sd: 0.45, n: 25, c: 4 },
  { cx: 8.4, cy: 1.5, sd: 0.45, n: 25, c: 5 },
]);
const I_K = 6;
const I_BEST = kmeansBest(I_PTS, I_K, 1, 20).inertia;

function randomIdx(seed: number): number[] {
  const rng = mulberry32(seed);
  const s = new Set<number>();
  while (s.size < I_K) s.add(Math.floor(rng() * I_PTS.length));
  return [...s];
}

function finalInertia(idx: number[]) {
  return kmeans(
    I_PTS,
    idx.map((i) => [I_PTS[i].x, I_PTS[i].y] as Centroid),
  ).inertia;
}

export function InitLab() {
  const [method, setMethod] = useState<"random" | "pp">("pp");
  const [seed, setSeed] = useState(1006);
  const [trials, setTrials] = useState<{ random: number[]; pp: number[] } | null>(null);
  const idx = useMemo(() => (method === "pp" ? kmeansPPIdx(I_PTS, I_K, mulberry32(seed)) : randomIdx(seed)), [method, seed]);
  const final = useMemo(
    () =>
      kmeans(
        I_PTS,
        idx.map((i) => [I_PTS[i].x, I_PTS[i].y] as Centroid),
      ),
    [idx],
  );
  const st = useStepper(I_K + 1, { interval: 1100 });
  const k = st.i;
  const seeding = k < I_K;
  const chosen = idx.slice(0, Math.min(k + 1, I_K));
  const d2 = seeding ? I_PTS.map((p) => nearest(p, chosen.map((i) => [I_PTS[i].x, I_PTS[i].y] as Centroid)).d2) : [];
  const d2max = Math.max(1e-9, ...d2);
  const optimal = final.inertia < I_BEST * 1.01;

  function runTrials() {
    const base = newSeed();
    const random: number[] = [];
    const pp: number[] = [];
    for (let t = 0; t < 300; t++) {
      random.push(finalInertia(randomIdx(base + t)));
      pp.push(finalInertia(kmeansPPIdx(I_PTS, I_K, mulberry32(base + 7919 * (t + 1)))));
    }
    setTrials({ random, pp });
  }

  const msg = seeding
    ? method === "pp"
      ? k === 0
        ? "k-means++ picks the first center at random, every point equally likely. From the next step, a point's size shows D(x)²: its squared distance to the nearest chosen center."
        : `Center ${k + 1} was picked with a chance that grows with D(x)². Small dots are near a center and unlikely to be picked next. Big dots are far from every center and likely to be picked.`
      : `Random start: center ${k + 1} is a random data point, every point equally likely. Nothing stops two centers from landing in the same blob.`
    : optimal
      ? `The moves stopped at inertia ${fmt(final.inertia, 1)}: the best answer found for this data (${fmt(I_BEST, 1)}). One centroid per blob.`
      : `Stuck in a local minimum: inertia ${fmt(final.inertia, 1)}, but ${fmt(I_BEST, 1)} is possible. Some blob holds more than one centroid while another centroid covers several blobs, and the small moves cannot fix it.`;

  const histo = (vals: number[]) => {
    const edges = [0, 1.01, 1.5, 2, 2.5, 3, 4, 6, 100];
    return edges.slice(0, -1).map((e, i) => vals.filter((v) => v / I_BEST >= e && v / I_BEST < edges[i + 1]).length / vals.length);
  };

  return (
    <Figure
      title="Bad starts and k-means++"
      caption={
        <>
          Six clear blobs, k = 6. Step through how the starting centers are picked. The last step runs the two moves until they stop. Press
          &quot;New seed&quot; (a new random draw) a few times for each method, then run 300 trials. See which one reaches the best answer more often.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} label={seeding ? `Seeding: center ${k + 1} of ${I_K}` : "Moves finished (converged)"} />
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              label="How to start"
              value={method}
              onChange={(v) => {
                setMethod(v);
                st.reset();
              }}
              options={[
                { value: "random", label: "Random points" },
                { value: "pp", label: "k-means++" },
              ]}
            />
            <Button
              onClick={() => {
                setSeed(newSeed());
                st.reset();
              }}
            >
              New seed
            </Button>
            <Button variant="primary" onClick={runTrials}>
              Run 300 trials of each
            </Button>
          </div>
          {trials && (
            <Readouts cols={2}>
              <Readout label="Random: best answer" value={pct(trials.random.filter((v) => v < I_BEST * 1.01).length / 300, 0)} color={C.blue} />
              <Readout label="k-means++: best answer" value={pct(trials.pp.filter((v) => v < I_BEST * 1.01).length / 300, 0)} color={C.orange} />
            </Readouts>
          )}
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Plot x={[0, 10]} y={[0, 7.3]} width={460} height={330} grid={false} ariaLabel="k-means++ seeding and final clustering">
          {(s) => (
            <>
              {I_PTS.map((p, i) =>
                seeding ? (
                  <circle
                    key={i}
                    cx={s.x(p.x)}
                    cy={s.y(p.y)}
                    r={method === "pp" && k > 0 ? 1.5 + 7.5 * Math.sqrt(d2[i] / d2max) : 3.5}
                    fill={C.violet}
                    fillOpacity={0.45}
                    style={{ transition: "r 300ms ease" }}
                  />
                ) : (
                  <ClassMark key={i} s={s} x={p.x} y={p.y} c={final.labels[i]} r={4} />
                ),
              )}
              {seeding
                ? chosen.map((ci, j) => (
                    <g key={`s${j}`} className={j === chosen.length - 1 ? "pi-pop" : undefined}>
                      <CentroidMark s={s} x={I_PTS[ci].x} y={I_PTS[ci].y} c={j} r={8} />
                    </g>
                  ))
                : final.cents.map((c, j) => <CentroidMark key={`f${j}`} s={s} x={c[0]} y={c[1]} c={j} r={8} />)}
            </>
          )}
        </Plot>
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Final inertia ÷ best, over 300 runs</div>
          {trials ? (
            <div className="space-y-3">
              {(["random", "pp"] as const).map((m) => (
                <div key={m}>
                  <div className="text-[12px] font-semibold" style={{ color: m === "pp" ? C.orange : C.blue }}>
                    {m === "pp" ? "k-means++" : "Random start"}
                  </div>
                  <div className="mt-1 grid grid-cols-8 items-end gap-1" style={{ height: 70 }}>
                    {histo(trials[m]).map((h, i) => (
                      <div key={i} className="rounded-t transition-[height] duration-500" style={{ height: `${(h * 100).toFixed(2)}%`, background: m === "pp" ? C.orange : C.blue, opacity: i === 0 ? 1 : 0.55 }} title={pct(h, 0)} />
                    ))}
                  </div>
                  <div className="grid grid-cols-8 gap-1 text-center font-mono text-[9.5px] text-zinc-500">
                    {["1×", "1–1.5", "1.5–2", "2–2.5", "2.5–3", "3–4", "4–6", "6+"].map((l) => (
                      <span key={l}>{l}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-zinc-50 px-3 py-6 text-center text-[13px] text-zinc-500 ring-1 ring-zinc-200">Run the trials to compare the two methods.</p>
          )}
          <p className="mt-2 text-[12px] text-zinc-500">Current run: inertia {fmt(final.inertia, 1)} ({fmt(final.inertia / I_BEST, 2)}× the best).</p>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Where k-means fails.
// ------------------------------------------------------------------

type Case = "moons" | "variance" | "sizes" | "aniso";
const CASES: Record<Case, { pts: LP[]; k: number; x: [number, number]; y: [number, number]; text: string }> = {
  moons: {
    pts: moons(3, 200, 0.06),
    k: 2,
    x: [-1.3, 2.3],
    y: [-0.9, 1.3],
    text: "Curved shapes. k-means splits the space with straight borders, so it cannot follow a curve and cuts into each moon. Methods such as DBSCAN (follows crowded regions) or spectral clustering follow the shapes.",
  },
  variance: {
    pts: blobs(4, [
      { cx: 2.5, cy: 3.5, sd: 1.5, n: 100, c: 0 },
      { cx: 6.2, cy: 3.6, sd: 0.35, n: 40, c: 1 },
      { cx: 8.0, cy: 3.5, sd: 0.35, n: 40, c: 2 },
    ]),
    k: 3,
    x: [-1.5, 9.5],
    y: [0, 7],
    text: "Different widths. The border between two centroids is always halfway between them, however wide each cloud is. So the outer points of the wide cluster go to the tight ones. A Gaussian mixture, which gives each cloud its own width, handles this.",
  },
  sizes: {
    pts: blobs(6, [
      { cx: 3, cy: 3.5, sd: 0.9, n: 200, c: 0 },
      { cx: 6.4, cy: 3.5, sd: 0.45, n: 15, c: 1 },
      { cx: 7.6, cy: 4.6, sd: 0.45, n: 15, c: 2 },
    ]),
    k: 3,
    x: [0, 9],
    y: [0.5, 6.5],
    text: "Different sizes. Cutting the big cluster in two lowers inertia more than keeping the two small ones apart. So k-means does that and merges the small clusters.",
  },
  aniso: {
    pts: blobs(8, [
      { cx: 3, cy: 4.5, sx: 2.2, sy: 0.25, n: 70, c: 0 },
      { cx: 5, cy: 3.4, sx: 2.2, sy: 0.25, n: 70, c: 1 },
      { cx: 7, cy: 2.3, sx: 2.2, sy: 0.25, n: 70, c: 2 },
    ]),
    k: 3,
    x: [-2, 12],
    y: [0, 7],
    text: "Long thin clusters. Distance counts every direction the same, so k-means prefers round groups and chops these stripes across. A Gaussian mixture that lets each cloud stretch and tilt (GMM with full covariances) handles this.",
  },
};

export function FailureLab() {
  const [c, setC] = useState<Case>("moons");
  const cs = CASES[c];
  const res = useMemo(() => kmeansBest(cs.pts, cs.k, 1, 10), [cs]);
  const grid = useMemo(() => evalGrid(cs.x, cs.y, 56, 40, (x, y) => nearest({ x, y }, res.cents).k), [cs, res]);
  const acc = matchAccuracy(
    res.labels,
    cs.pts.map((p) => p.c),
    cs.k,
  );
  return (
    <Figure
      title="Four ways to break k-means"
      caption="The first picture shows the true groups. The second shows the best of 10 k-means++ runs with the right k, and each center's region. k-means does lower the inertia well here. Low inertia is the wrong goal for these shapes."
      controls={
        <div className="space-y-4">
          <Segmented
            label="Dataset"
            value={c}
            onChange={setC}
            options={[
              { value: "moons", label: "Moons" },
              { value: "variance", label: "Unequal widths" },
              { value: "sizes", label: "Unequal sizes" },
              { value: "aniso", label: "Stretched" },
            ]}
          />
          <Readouts cols={2}>
            <Readout label="Points clustered correctly" value={pct(acc, 0)} sub="after matching group names" />
            <Readout label="k-means inertia" value={fmt(res.inertia, 1)} />
          </Readouts>
        </div>
      }
    >
      <Narration>{cs.text}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {[false, true].map((km) => (
          <div key={String(km)}>
            <div className="mb-1 text-[13px] font-semibold text-zinc-800">{km ? `k-means, k = ${cs.k}` : "True groups"}</div>
            <Plot x={cs.x} y={cs.y} width={420} height={300} equal grid={false} ariaLabel={km ? "k-means result" : "True clusters"}>
              {(s) => (
                <>
                  {km && <RegionFill s={s} grid={grid} color={(v) => classTint(v, 0.85)} />}
                  {cs.pts.map((p, i) => (
                    <ClassMark key={i} s={s} x={p.x} y={p.y} c={km ? res.labels[i] : p.c} r={3.6} />
                  ))}
                  {km && res.cents.map((ct, j) => <CentroidMark key={j} s={s} x={ct[0]} y={ct[1]} c={j} r={7} />)}
                  {!km && (
                    <Label s={s} x={cs.x[0]} y={cs.y[1]} dx={6} dy={16} size={11} color={C.muted}>
                      {cs.pts.length} points
                    </Label>
                  )}
                </>
              )}
            </Plot>
          </div>
        ))}
      </div>
    </Figure>
  );
}
