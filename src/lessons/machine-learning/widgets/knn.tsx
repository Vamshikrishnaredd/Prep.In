"use client";

import { useMemo, useState } from "react";
import { Bars, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { C, mix } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import {
  CLASS_COLORS,
  ClassMark,
  RegionRects,
  classTint,
  gaussianBlobs,
  knnPredict,
  makeRegionGrid,
  nearest,
  sigmoid,
  twoMoons,
  type LPt,
  type Metric,
} from "./_shared-a";

type Pt = [number, number];
const CLASS_LABEL = ["A (circle)", "B (square)", "C (triangle)"];

// ------------------------------------------------------------------
// 1. Drag the query point: neighbors, neighborhood and the vote.
// ------------------------------------------------------------------

const NV_DATA = gaussianBlobs(21, [
  { cx: 3, cy: 4.9, sd: 0.95, n: 15, c: 0 },
  { cx: 6.9, cy: 4.6, sd: 1.05, n: 15, c: 1 },
  { cx: 4.9, cy: 2.0, sd: 0.95, n: 15, c: 2 },
]);
const NV_X: [number, number] = [0, 10];
const NV_Y: [number, number] = [0, 7.2];

function weightedVote(train: readonly LPt[], qx: number, qy: number, k: number, metric: Metric, weighted: boolean) {
  const nb = nearest(train, qx, qy, k, metric);
  const votes = [0, 0, 0];
  for (const { i, d } of nb) votes[train[i].c] += weighted ? 1 / Math.max(d, 1e-6) : 1;
  const top = Math.max(...votes);
  const tied = votes.filter((v) => Math.abs(v - top) < 1e-9).length > 1;
  let pred = votes.findIndex((v) => Math.abs(v - top) < 1e-9);
  if (tied) {
    for (const { i } of nb)
      if (Math.abs(votes[train[i].c] - top) < 1e-9) {
        pred = train[i].c;
        break;
      }
  }
  return { nb, votes, pred, tied };
}

export function NeighborVote() {
  const [q, setQ] = useState<Pt>([5.1, 3.9]);
  const [k, setK] = useState(5);
  const [metric, setMetric] = useState<Metric>("euclidean");
  const [weighting, setWeighting] = useState<"uniform" | "distance">("uniform");
  const [regions, setRegions] = useState(false);

  const res = weightedVote(NV_DATA, q[0], q[1], k, metric, weighting === "distance");
  const rk = res.nb[res.nb.length - 1].d;
  const nbSet = new Set(res.nb.map((n) => n.i));
  const total = res.votes.reduce((a, b) => a + b, 0);

  const grid = useMemo(
    () =>
      regions
        ? makeRegionGrid(NV_X, NV_Y, 40, 29, (x, y) => classTint(weightedVote(NV_DATA, x, y, k, metric, weighting === "distance").pred, 0.22))
        : null,
    [regions, k, metric, weighting],
  );

  const counts = [0, 1, 2].map((c) => res.nb.filter((n) => NV_DATA[n.i].c === c).length);
  const narr = `The ${k} nearest neighbor${k > 1 ? "s" : ""} (${metric} distance) ${k > 1 ? "are" : "is"} ${counts
    .map((n, c) => (n ? `${n} × class ${"ABC"[c]}` : ""))
    .filter(Boolean)
    .join(", ")}. ${
    weighting === "distance" ? "Each vote counts as 1 ÷ distance, so closer neighbors count more. " : ""
  }${res.tied ? "The vote is tied, so the closest of the tied neighbors decides. " : ""}The answer is class ${"ABC"[res.pred]}.`;

  return (
    <Figure
      title="Drag the new point and watch its neighbors vote"
      caption={
        <>
          The black point is the new one. The dashed outline holds its k nearest points. Straight-line (Euclidean) distance makes it a circle;
          block-by-block (Manhattan) distance makes it a diamond. Drag the black point to the middle, change k, and watch the answer change.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Neighbors k" value={k} min={1} max={15} step={1} onChange={setK} format={(v) => String(v)} />
            <div className="space-y-3">
              <Segmented label="Distance" size="sm" value={metric} onChange={setMetric} options={[{ value: "euclidean", label: "Euclidean (L2)" }, { value: "manhattan", label: "Manhattan (L1)" }]} />
              <Segmented label="Votes" size="sm" value={weighting} onChange={setWeighting} options={[{ value: "uniform", label: "One each" }, { value: "distance", label: "1 ÷ distance" }]} />
            </div>
          </ControlGrid>
          <Toggle label="Color the whole map by the answer it would get" checked={regions} onChange={setRegions} />
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_14rem]">
        <Plot x={NV_X} y={NV_Y} equal width={460} height={340} grid={!regions} xLabel="feature 1" yLabel="feature 2" ariaLabel="Points of three classes, a new point you can drag, and lines to its nearest neighbors">
          {(s) => (
            <>
              {grid && <RegionRects s={s} grid={grid} />}
              {metric === "euclidean" ? (
                <circle cx={s.x(q[0])} cy={s.y(q[1])} r={rk * s.kx} fill={CLASS_COLORS[res.pred]} fillOpacity={0.08} stroke={CLASS_COLORS[res.pred]} strokeWidth={1.5} strokeDasharray="5 4" />
              ) : (
                <path
                  d={`M${s.x(q[0] - rk)},${s.y(q[1])}L${s.x(q[0])},${s.y(q[1] + rk)}L${s.x(q[0] + rk)},${s.y(q[1])}L${s.x(q[0])},${s.y(q[1] - rk)}Z`}
                  fill={CLASS_COLORS[res.pred]}
                  fillOpacity={0.08}
                  stroke={CLASS_COLORS[res.pred]}
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                />
              )}
              {res.nb.map(({ i, d }) => {
                const p = NV_DATA[i];
                const w = weighting === "distance" ? Math.min(4.5, 0.8 + 1.4 / Math.max(d, 0.3)) : 1.6;
                return <Seg key={`l${i}`} s={s} x1={q[0]} y1={q[1]} x2={p.x} y2={p.y} color={CLASS_COLORS[p.c]} width={w} opacity={0.8} />;
              })}
              {NV_DATA.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={nbSet.has(i) ? 6.5 : 4.5} opacity={nbSet.has(i) ? 1 : 0.55} stroke={nbSet.has(i) ? C.ink : "#fff"} />
              ))}
              <DragPoint s={s} x={q[0]} y={q[1]} onChange={(x, y) => setQ([x, y])} color={C.ink} label="New point" r={7} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-zinc-500">Votes</div>
          {[0, 1, 2].map((c) => (
            <div key={c}>
              <div className="flex items-baseline justify-between text-[13px]">
                <span className="font-medium text-zinc-700">Class {CLASS_LABEL[c]}</span>
                <span className="font-mono font-semibold tabular-nums text-zinc-900">{weighting === "distance" ? fmt(res.votes[c], 2) : res.votes[c]}</span>
              </div>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-zinc-100">
                <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${total ? (res.votes[c] / total) * 100 : 0}%`, background: CLASS_COLORS[c] }} />
              </div>
            </div>
          ))}
          <div className="rounded-xl px-3 py-2 text-center text-[13px] font-semibold transition-colors duration-300" style={{ background: mix("#ffffff", CLASS_COLORS[res.pred], 0.18), color: mix(CLASS_COLORS[res.pred], C.ink, 0.45) }}>
            Prediction: class {"ABC"[res.pred]}
          </div>
          <Readout label={`Distance to neighbor #${k}`} value={fmt(rk, 2)} sub="size of the dashed outline" />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Decision regions as k grows, with train/test error vs k.
// ------------------------------------------------------------------

const KR_TRAIN = twoMoons(3, 100, 0.3);
const KR_TEST = twoMoons(503, 400, 0.3);
const KR_X: [number, number] = [-1.9, 2.9];
const KR_Y: [number, number] = [-1.5, 2.0];
const KR_NX = 46;
const KR_NY = 34;
const K_MAX = 99;

/** Cumulative count of class-1 labels among the j nearest training points, j = 0..n. */
function cumOnes(qx: number, qy: number): Int16Array {
  const order = KR_TRAIN.map((p, i) => ({ d: (p.x - qx) ** 2 + (p.y - qy) ** 2, c: p.c, i })).sort((a, b) => a.d - b.d || a.i - b.i);
  const cum = new Int16Array(order.length + 1);
  for (let j = 0; j < order.length; j++) cum[j + 1] = cum[j] + order[j].c;
  return cum;
}

const predK = (cum: Int16Array, k: number) => (cum[k] * 2 > k ? 1 : 0);

export function KRegions() {
  const [k, setK] = useState(1);
  const [showTest, setShowTest] = useState(false);

  const pre = useMemo(() => {
    const tr = KR_TRAIN.map((p) => cumOnes(p.x, p.y));
    const te = KR_TEST.map((p) => cumOnes(p.x, p.y));
    const dx = (KR_X[1] - KR_X[0]) / KR_NX;
    const dy = (KR_Y[1] - KR_Y[0]) / KR_NY;
    const cells: Int16Array[] = [];
    for (let r = 0; r < KR_NY; r++) for (let c = 0; c < KR_NX; c++) cells.push(cumOnes(KR_X[0] + (c + 0.5) * dx, KR_Y[1] - (r + 0.5) * dy));
    const ks = Array.from({ length: (K_MAX + 1) / 2 }, (_, i) => 2 * i + 1);
    const errTr = ks.map((kk) => tr.filter((cum, i) => predK(cum, kk) !== KR_TRAIN[i].c).length / tr.length);
    const errTe = ks.map((kk) => te.filter((cum, i) => predK(cum, kk) !== KR_TEST[i].c).length / te.length);
    return { cells, ks, errTr, errTe };
  }, []);

  const grid = useMemo(() => makeRegionGrid(KR_X, KR_Y, KR_NX, KR_NY, () => "#fff"), []);
  const colored = useMemo(
    () => ({ ...grid, colors: grid.colors.map((row, r) => row.map((_, c) => classTint(predK(pre.cells[r * KR_NX + c], k), 0.3))) }),
    [grid, pre, k],
  );

  const idx = (k - 1) / 2;
  const trainAcc = 1 - pre.errTr[idx];
  const testAcc = 1 - pre.errTe[idx];
  const bestIdx = pre.errTe.reduce((bi, e, i) => (e < pre.errTe[bi] ? i : bi), 0);
  const bestK = pre.ks[bestIdx];

  const narr =
    k === 1
      ? "k = 1: every stored point is its own nearest neighbor, so it scores 100% on the stored points. The border is jagged, with small islands around odd points. That is high variance: new data would give different islands."
      : k <= 7
        ? `k = ${k}: a few neighbors voting already removes most islands. On new points it is right ${pct(testAcc, 1)} of the time.`
        : k <= 35
          ? `k = ${k}: a smoother border between the two moon shapes. The best score on new points is at k = ${bestK} (${pct(1 - pre.errTe[bestIdx], 1)}).`
          : `k = ${k}: each vote now covers a big part of the data, so the border is too smooth to follow the curves. That is high bias. When k equals the number of stored points, every place gets the most common class.`;

  return (
    <Figure
      title="How k changes the border between the classes"
      caption={
        <>
          The background color is the answer k-NN would give there. Small k gives a jagged border; large k gives a smooth, stiff one. The chart
          shows the share of wrong answers. On stored (training) points it mostly rises with k. On new (test) points it is high at both ends and
          low in between.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Neighbors k" value={k} min={1} max={K_MAX} step={2} onChange={setK} format={(v) => String(v)} hint="Odd numbers only, so a two-class vote cannot tie." />
            <Readouts cols={3}>
              <Readout label="Right, stored" value={pct(trainAcc, 1)} color={C.blue} />
              <Readout label="Right, new" value={pct(testAcc, 1)} color={C.orange} />
              <Readout label="Best k" value={bestK} sub="on new points" />
            </Readouts>
          </ControlGrid>
          <Toggle label="Show some of the new points (hollow)" checked={showTest} onChange={setShowTest} />
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Plot x={KR_X} y={KR_Y} equal width={460} height={340} grid={false} xLabel="feature 1" yLabel="feature 2" ariaLabel="Map colored by the k-NN answer, with two moon-shaped groups of points">
          {(s) => (
            <>
              <RegionRects s={s} grid={colored} />
              {showTest && KR_TEST.filter((_, i) => i % 2 === 0).map((p, i) => <ClassMark key={`t${i}`} s={s} x={p.x} y={p.y} c={p.c} r={3.5} hollow />)}
              {KR_TRAIN.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={4.5} />
              ))}
            </>
          )}
        </Plot>
        <Plot
          x={[0, K_MAX + 1]}
          y={[0, 0.34]}
          width={360}
          height={340}
          xLabel="k (← more jagged)"
          yLabel="share wrong"
          formatY={(v) => `${Math.round(v * 100)}%`}
          ariaLabel="Share of wrong answers on stored and new points for each k"
        >
          {(s) => (
            <>
              <VLine s={s} x={k} color={C.indigo} dash="" width={1.5} opacity={0.4} />
              <Polyline s={s} points={pre.ks.map((kk, i) => [kk, pre.errTr[i]] as Pt)} color={C.blue} width={2.25} />
              <Polyline s={s} points={pre.ks.map((kk, i) => [kk, pre.errTe[i]] as Pt)} color={C.orange} width={2.25} dash="6 4" />
              <circle cx={s.x(k)} cy={s.y(pre.errTr[idx])} r={5.5} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(k)} cy={s.y(pre.errTe[idx])} r={5.5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
              <Label s={s} x={bestK} y={pre.errTe[bestIdx]} dy={18} anchor="middle" size={11} color={C.muted}>
                best
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Class 0", color: CLASS_COLORS[0], shape: "dot" },
          { label: "Class 1", color: CLASS_COLORS[1], shape: "box" },
          { label: "Wrong on stored points", color: C.blue },
          { label: "Wrong on new points", color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Feature scaling: income in dollars drowns out age in years.
// ------------------------------------------------------------------

type Person = { age: number; inc: number; c: number };

function makePeople(seed: number, n: number): Person[] {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const age = 20 + 50 * r();
    const inc = 25000 + 125000 * r();
    const c = r() < sigmoid((age - 45) / 4) ? 1 : 0;
    return { age, inc, c };
  });
}

const PEOPLE = makePeople(4, 80);
const AGE_M = PEOPLE.reduce((a, p) => a + p.age, 0) / PEOPLE.length;
const INC_M = PEOPLE.reduce((a, p) => a + p.inc, 0) / PEOPLE.length;
const AGE_S = Math.sqrt(PEOPLE.reduce((a, p) => a + (p.age - AGE_M) ** 2, 0) / PEOPLE.length);
const INC_S = Math.sqrt(PEOPLE.reduce((a, p) => a + (p.inc - INC_M) ** 2, 0) / PEOPLE.length);
const Z_PTS: LPt[] = PEOPLE.map((p) => ({ x: (p.age - AGE_M) / AGE_S, y: (p.inc - INC_M) / INC_S, c: p.c }));
const RAW_PTS: LPt[] = PEOPLE.map((p) => ({ x: p.age, y: p.inc, c: p.c }));
const SC_K = 7;

function looAccuracy(pts: readonly LPt[]): number {
  let ok = 0;
  pts.forEach((p, i) => {
    const rest = pts.filter((_, j) => j !== i);
    if (knnPredict(rest, p.x, p.y, SC_K).pred === p.c) ok++;
  });
  return ok / pts.length;
}

export function ScalingEffect() {
  const [scaled, setScaled] = useState(false);
  const [q, setQ] = useState<Pt>([0.3, -0.2]);
  const loo = useMemo(() => ({ raw: looAccuracy(RAW_PTS), z: looAccuracy(Z_PTS) }), []);

  const qAge = AGE_M + q[0] * AGE_S;
  const qInc = INC_M + q[1] * INC_S;
  const res = scaled ? knnPredict(Z_PTS, q[0], q[1], SC_K) : knnPredict(RAW_PTS, qAge, qInc, SC_K);
  const rk = res.nb[res.nb.length - 1].d;
  const nbSet = new Set(res.nb.map((n) => n.i));
  // Neighborhood radius drawn in z-units: raw distance r covers r/sd along each axis.
  const rx = scaled ? rk : rk / AGE_S;
  const ry = scaled ? rk : rk / INC_S;

  return (
    <Figure
      title="Why k-NN needs both columns on the same scale"
      caption={
        <>
          Made-up people. The label (shape and color) depends mostly on age; income tells nothing. Without scaling, distance uses raw numbers,
          and the typical spread of income is about {fmt(INC_S / AGE_S, 0)} times that of age. The dashed circle turns into a flat band: the
          neighbors are the people with the closest income. Drag the black point, then switch the toggle.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Put both on the same scale (z-scores)" checked={scaled} onChange={setScaled} />
          </div>
          <Readouts cols={3}>
            <Readout label="Right, raw" value={pct(loo.raw, 1)} color={scaled ? undefined : C.red} sub={`k = ${SC_K}`} />
            <Readout label="Right, scaled" value={pct(loo.z, 1)} color={scaled ? C.green : undefined} sub={`k = ${SC_K}`} />
            <Readout label="Always one guess" value={pct(Math.max(PEOPLE.filter((p) => p.c).length, PEOPLE.filter((p) => !p.c).length) / PEOPLE.length, 1)} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {scaled
          ? `Scaled: each column now has average 0 and spread 1, so 1 year of age counts like $${fmt(INC_S / AGE_S, 0)} of income. Age gets a real say. Tested by hiding one person at a time, the share of right answers is ${pct(loo.z, 0)}.`
          : `Raw numbers: an income gap of $1,000 counts for more than an age gap of 40 years. The ${SC_K} neighbors all have nearly the same income as the black point, whatever their age. Tested by hiding one person at a time, only ${pct(loo.raw, 0)} are right.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
        <Plot
          x={[-2.1, 2.1]}
          y={[-2.1, 2.1]}
          width={440}
          height={360}
          xLabel="age (years)"
          yLabel="income"
          xTicks={[-1.5, -0.75, 0, 0.75, 1.5]}
          yTicks={[-1.5, -0.75, 0, 0.75, 1.5]}
          formatX={(z) => String(Math.round(AGE_M + z * AGE_S))}
          formatY={(z) => `$${Math.round((INC_M + z * INC_S) / 1000)}k`}
          ariaLabel="People by age and income, with the nearest neighbors of the black point"
        >
          {(s) => (
                <>
                  <ellipse
                    cx={s.x(q[0])}
                    cy={s.y(q[1])}
                    rx={Math.min(rx, 20) * s.kx}
                    ry={ry * s.ky}
                    fill={CLASS_COLORS[res.pred]}
                    fillOpacity={0.1}
                    stroke={CLASS_COLORS[res.pred]}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    style={{ transition: "rx 400ms, ry 400ms" }}
                  />
                  {res.nb.map(({ i }) => (
                    <Seg key={`l${i}`} s={s} x1={q[0]} y1={q[1]} x2={Z_PTS[i].x} y2={Z_PTS[i].y} color={CLASS_COLORS[Z_PTS[i].c]} width={1.5} opacity={0.75} />
                  ))}
                  {Z_PTS.map((p, i) => (
                    <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={nbSet.has(i) ? 6.5 : 4.5} opacity={nbSet.has(i) ? 1 : 0.5} stroke={nbSet.has(i) ? C.ink : "#fff"} />
                  ))}
                  <DragPoint s={s} x={q[0]} y={q[1]} onChange={(x, y) => setQ([x, y])} color={C.ink} label="New person" />
                </>
          )}
        </Plot>
        <div className="overflow-x-auto">
          <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">The {SC_K} neighbors</div>
          <table className="w-full text-[12px] tabular-nums">
            <thead>
              <tr className="text-left text-zinc-500">
                <th className="py-1 pr-2 font-medium">Age gap</th>
                <th className="py-1 pr-2 font-medium">Income gap</th>
                <th className="py-1 font-medium">Distance</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {res.nb.map(({ i, d }) => (
                <tr key={i} className="border-t border-zinc-100">
                  <td className="py-1 pr-2" style={{ color: CLASS_COLORS[PEOPLE[i].c] }}>
                    {fmt(PEOPLE[i].age - qAge, 0)}y
                  </td>
                  <td className="py-1 pr-2">${fmt((PEOPLE[i].inc - qInc) / 1000, 1)}k</td>
                  <td className="py-1">{scaled ? fmt(d, 2) : `${fmt(d / 1000, 1)}k`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12px] leading-snug text-zinc-500">
            {scaled ? "Each gap is divided by its typical spread, so both columns count." : "Distance is almost the same as the income gap. Age hardly counts."}
          </p>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Curse of dimensionality: distances concentrate.
// ------------------------------------------------------------------

const DIMS = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000];
const CD_N = 300;

function curseStats(seed: number) {
  return DIMS.map((d, di) => {
    const r = mulberry32(seed * 31 + di);
    const q = Array.from({ length: d }, () => r());
    const ds: number[] = [];
    for (let i = 0; i < CD_N; i++) {
      let s2 = 0;
      for (let j = 0; j < d; j++) {
        const v = r() - q[j];
        s2 += v * v;
      }
      ds.push(Math.sqrt(s2));
    }
    const m = ds.reduce((a, b) => a + b, 0) / CD_N;
    const sd = Math.sqrt(ds.reduce((a, b) => a + (b - m) ** 2, 0) / CD_N);
    return { d, norm: ds.map((x) => x / m), min: Math.min(...ds), max: Math.max(...ds), mean: m, sd };
  });
}

export function CurseOfDimensionality() {
  const [di, setDi] = useState(0);
  const [seed, setSeed] = useState(5);
  const stats = useMemo(() => curseStats(seed), [seed]);
  const cur = stats[di];
  const bins = 44;
  const hist = useMemo(() => {
    const counts = new Array(bins).fill(0);
    for (const v of cur.norm) counts[Math.min(bins - 1, Math.max(0, Math.floor((v / 2.2) * bins)))]++;
    return counts.map((n, i) => ({ x0: (i * 2.2) / bins, x1: ((i + 1) * 2.2) / bins, y: n / CD_N, color: C.violet }));
  }, [cur]);
  const ratio = cur.min / cur.max;
  const edge = 0.01 ** (1 / cur.d);
  const yMax = Math.max(0.3, ...hist.map((h) => h.y)) * 1.1;

  return (
    <Figure
      title="With many features, everything looks equally far"
      caption={
        <>
          {CD_N} random points and one random new point, each with d features between 0 and 1. The bars show the distances from the new point,
          divided by their average. Move d up: the bars squeeze into a spike at 1. The nearest and farthest points become almost equally far.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Number of features d" value={di} min={0} max={DIMS.length - 1} step={1} onChange={setDi} format={(v) => String(DIMS[v])} />
            <Readouts cols={3}>
              <Readout label="nearest / farthest" value={fmt(ratio, 3)} sub="nears 1 as d grows" />
              <Readout label="spread / mean" value={fmt(cur.sd / cur.mean, 3)} sub="shrinks like 1/√d" />
              <Readout label="1% box side" value={pct(edge, 0)} sub="of each range" />
            </Readouts>
          </ControlGrid>
          <div className="flex justify-end">
            <Button onClick={() => setSeed(newSeed())}>New random points</Button>
          </div>
        </div>
      }
    >
      <Narration>
        {cur.d <= 2
          ? `d = ${cur.d}: distances are very different from each other. The farthest point is ${fmt(1 / ratio, 0)} times as far as the nearest, so "near" means something.`
          : cur.d <= 20
            ? `d = ${cur.d}: the bars are already squeezing together. The farthest point is only ${fmt(1 / ratio, 1)} times as far as the nearest. A box holding 1% of evenly spread data must cover ${pct(edge, 0)} of every range.`
            : `d = ${cur.d}: the average distance is about √(d/6) = ${fmt(Math.sqrt(cur.d / 6), 2)}, but the spread is only about ${fmt(cur.sd, 2)}. Almost every point is nearly equally far away. The 1% box covers ${pct(edge, 0)} of each range.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[0, 2.2]} y={[0, yMax]} width={420} height={300} xLabel="distance ÷ average distance" yLabel="share of points" formatY={(v) => `${Math.round(v * 100)}%`} ariaLabel="Bar chart of distances from the new point, divided by their average">
          {(s) => (
            <>
              <Bars s={s} data={hist} gap={1} />
              <VLine s={s} x={cur.min / cur.mean} color={C.aqua} dash="" width={2} />
              <VLine s={s} x={cur.max / cur.mean} color={C.red} dash="" width={2} />
              <Label s={s} x={cur.min / cur.mean} y={yMax * 0.92} dx={-4} anchor="end" size={11} color={C.green}>
                nearest
              </Label>
              <Label s={s} x={cur.max / cur.mean} y={yMax * 0.92} dx={4} size={11} color={C.red}>
                farthest
              </Label>
            </>
          )}
        </Plot>
        <Plot
          x={[0, 3]}
          y={[0, 1]}
          width={420}
          height={300}
          xLabel="features d (log scale)"
          yLabel="ratio"
          xTicks={[0, 1, 2, 3]}
          formatX={(v) => String(10 ** v)}
          ariaLabel="Nearest divided by farthest distance, and the side of a 1% box, for each number of features"
        >
          {(s) => (
            <>
              <Polyline s={s} points={stats.map((t) => [Math.log10(t.d), t.min / t.max] as Pt)} color={C.violet} width={2.25} />
              <Polyline s={s} points={DIMS.map((d) => [Math.log10(d), 0.01 ** (1 / d)] as Pt)} color={C.yellow} width={2.25} dash="6 4" />
              <VLine s={s} x={Math.log10(cur.d)} color={C.indigo} dash="" width={1.5} opacity={0.4} />
              <circle cx={s.x(Math.log10(cur.d))} cy={s.y(ratio)} r={5.5} fill={C.violet} stroke="#fff" strokeWidth={1.5} />
              <circle cx={s.x(Math.log10(cur.d))} cy={s.y(edge)} r={5.5} fill={C.yellow} stroke="#fff" strokeWidth={1.5} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Nearest ÷ farthest distance", color: C.violet },
          { label: "Side of a box holding 1% of the data", color: C.yellow, dash: true },
          { label: "Nearest", color: C.aqua },
          { label: "Farthest", color: C.red },
        ]}
      />
    </Figure>
  );
}
