"use client";

import { useMemo, useState } from "react";
import { Bars, FnPath, HLine, Label, Legend, Plot, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { mulberry32, newSeed, randn, shuffle } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import {
  ClassMark,
  RegionFill,
  bootstrapIdx,
  contourPath,
  evalGrid,
  growTree,
  labelEdgesPath,
  leafOf,
  moons,
  type Grid,
  type LP,
  type TNode,
} from "./_shared-b";

// ------------------------------------------------------------------
// 1. Bootstrap sampling and the 36.8% out-of-bag rows.
// ------------------------------------------------------------------

export function BootstrapLab() {
  const [n, setN] = useState(20);
  const [counts, setCounts] = useState<number[]>(() => new Array(20).fill(0));
  const [drawn, setDrawn] = useState(0);
  const [last, setLast] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [history, setHistory] = useState<number[]>([]);

  const oob = counts.filter((c) => c === 0).length;
  const done = drawn >= n;
  useInterval(playing && !done, 70, () => {
    const i = Math.floor(Math.random() * n);
    const next = counts.slice();
    next[i]++;
    setCounts(next);
    setLast(i);
    const d = drawn + 1;
    setDrawn(d);
    if (d >= n) {
      setPlaying(false);
      setHistory([...history, next.filter((c) => c === 0).length / n]);
    }
  });

  function start() {
    setCounts(new Array(n).fill(0));
    setDrawn(0);
    setLast(-1);
    setPlaying(true);
  }
  function many(k: number) {
    const out: number[] = [];
    for (let r = 0; r < k; r++) {
      const c = new Array(n).fill(0);
      for (let j = 0; j < n; j++) c[Math.floor(Math.random() * n)]++;
      out.push(c.filter((v: number) => v === 0).length / n);
    }
    setHistory([...history, ...out]);
  }
  function changeN(v: number) {
    setN(v);
    setCounts(new Array(v).fill(0));
    setDrawn(0);
    setLast(-1);
    setPlaying(false);
    setHistory([]);
  }

  const theory = (1 - 1 / n) ** n;
  const avg = history.length ? history.reduce((a, b) => a + b, 0) / history.length : NaN;
  const bins = Array.from({ length: n + 1 }, (_, k) => ({ x0: (k - 0.5) / n, x1: (k + 0.5) / n, y: 0 }));
  for (const h of history) bins[Math.round(h * n)].y++;
  const yMax = history.length ? Math.max(...bins.map((b) => b.y / history.length)) : 1;

  return (
    <Figure
      title="Draw a bootstrap sample"
      caption={
        <>
          A bootstrap sample picks n rows from n rows, <strong>with replacement</strong> (each row goes back after a pick). Some rows are picked twice or more, and the ones
          never picked (dashed) are <em>out-of-bag</em> for that tree. Draw a few samples, then a few hundred: the average left-out share settles near
          (1 − 1/n)ⁿ, which tends to 1/e ≈ 36.8%.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Training rows n" value={n} min={5} max={40} step={1} onChange={changeN} format={(v) => `${v}`} />
            <Readouts cols={3}>
              <Readout label="Drawn" value={`${drawn} / ${n}`} />
              <Readout label="Out-of-bag" value={done ? `${oob} (${pct(oob / n, 0)})` : "…"} />
              <Readout label="Average OOB" value={history.length ? pct(avg, 1) : "—"} sub={`${history.length} samples`} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={start} disabled={playing}>
              Draw one sample
            </Button>
            <Button onClick={() => many(100)}>+100 samples</Button>
            <Button onClick={() => many(1000)}>+1000 samples</Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setHistory([])}>
              Clear history
            </Button>
          </div>
        </div>
      }
    >
      <Narration>
        {drawn === 0
          ? "Each circle is one row. Press 'Draw one sample' to make n random picks. A row can be picked again."
          : !done
            ? `Pick ${drawn}: row ${last + 1}. Rows can come up again: each pick gives every row the same chance, 1 in ${n}.`
            : `Done: ${n - oob} different rows were picked, ${oob} rows (${pct(oob / n, 0)}) were left out. On average, a row is left out with chance (1 − 1/${n})^${n} = ${pct(theory, 1)}.`}
      </Narration>
      <div className="mt-4 flex flex-wrap gap-2">
        {counts.map((c, i) => {
          const isOob = done && c === 0;
          return (
            <div
              key={`${n}-${i}`}
              className={`relative flex size-10 items-center justify-center rounded-full font-mono text-[12px] font-semibold transition-all duration-200 ${
                i === last && playing ? "scale-110" : ""
              }`}
              style={{
                background: c > 0 ? mix("#ffffff", C.blue, Math.min(1, 0.35 + 0.25 * c)) : "#ffffff",
                color: c > 1 ? "#ffffff" : C.ink,
                border: isOob ? `2px dashed ${C.orange}` : `1.5px solid ${c > 0 ? C.blue : "#d4d4d8"}`,
              }}
              title={`Row ${i + 1}: picked ${c} times`}
            >
              {i + 1}
              {c > 0 && (
                <span key={c} className="pi-pop absolute -right-1.5 -top-1.5 rounded-full bg-zinc-900 px-1 text-[10px] leading-4 text-white">
                  ×{c}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4">
        <Plot
          x={[-0.02, 0.8]}
          y={[0, yMax * 1.15]}
          height={190}
          xLabel="share of rows left out in one sample"
          yLabel="share of samples"
          formatX={(v) => `${Math.round(v * 100)}%`}
          formatY={(v) => `${Math.round(v * 100)}%`}
          yTicks={3}
          ariaLabel="Histogram of out-of-bag fractions"
        >
          {(s) => (
            <>
              <Bars s={s} data={history.length ? bins.map((b) => ({ ...b, y: b.y / history.length })) : []} color={C.orange} opacity={0.8} gap={1} />
              <VLine s={s} x={theory} color={C.ink} dash="" width={1.75} />
              <VLine s={s} x={1 / Math.E} color={C.violet} dash="5 4" width={1.5} />
              <Label s={s} x={theory} y={yMax * 1.05} dx={6} size={11} weight={700}>
                (1−1/n)ⁿ = {pct(theory, 1)}
              </Label>
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "your samples", color: C.orange, shape: "box" },
            { label: "expected for this n", color: C.ink },
            { label: "limit 1/e ≈ 36.8%", color: C.violet, dash: true },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Why averaging works: variance of an average of correlated trees.
// ------------------------------------------------------------------

export function AveragingLab() {
  const [rho, setRho] = useState(0.3);
  const [B, setB] = useState(25);
  const [seed, setSeed] = useState(4);
  const theory = rho + (1 - rho) / B;

  const sim = useMemo(() => {
    const rng = mulberry32(seed);
    const forests = Array.from({ length: 60 }, () => {
      const z0 = randn(rng);
      const trees = Array.from({ length: B }, () => Math.sqrt(rho) * z0 + Math.sqrt(1 - rho) * randn(rng));
      return { trees, mean: trees.reduce((a, b) => a + b, 0) / B };
    });
    const m = forests.reduce((a, f) => a + f.mean, 0) / forests.length;
    const v = forests.reduce((a, f) => a + (f.mean - m) ** 2, 0) / (forests.length - 1);
    return { forests, v };
  }, [rho, B, seed]);

  const show = sim.forests.slice(0, 8);
  return (
    <Figure
      title="Averaging B trees that partly agree"
      caption={
        <>
          Made-up numbers. The right answer is 0. Each tree misses it by a random amount (variance σ² = 1), and two trees&apos; misses have correlation ρ.
          Each row on the left is one of eight forests: small dots are its trees (up to 60 drawn), the big dot is their average. Raise B and watch the big dots
          pull together, but only down to the floor ρσ².
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="How alike the trees are, ρ" value={rho} min={0} max={1} step={0.01} onChange={setRho} format={(v) => fmt(v, 2)} />
            <Slider label="Number of trees B" value={B} min={1} max={100} step={1} onChange={setB} format={(v) => `${v}`} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Variance: one tree" value="1.000" />
            <Readout label="Forest, formula" value={fmt(theory, 3)} color={C.violet} />
            <Readout label="Forest, simulated" value={fmt(sim.v, 3)} sub="60 forests" />
          </Readouts>
          <Button size="sm" onClick={() => setSeed(newSeed())}>
            New random draws
          </Button>
        </div>
      }
    >
      <Narration>
        {rho > 0.95
          ? "The trees are almost copies, so they miss together. Averaging exact copies changes nothing."
          : B === 1
            ? "One tree: the full variance, σ² = 1. Now add trees."
            : `With ρ = ${fmt(rho, 2)} the variance falls from 1 to ${fmt(theory, 3)}. The (1 − ρ)σ²/B part shrinks as you add trees; the ρσ² = ${fmt(rho, 2)} part stays. Random forests lower ρ itself.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[-3.2, 3.2]} y={[-0.5, show.length - 0.5]} width={420} height={300} yTicks={[]} xLabel="how far from the right answer" ariaLabel="Tree predictions and forest averages">
          {(s) => (
            <>
              <VLine s={s} x={0} color={C.ink} dash="" width={1.25} />
              {show.map((f, r) => (
                <g key={r}>
                  {f.trees.slice(0, 60).map((t, j) => (
                    <circle key={j} cx={s.x(t)} cy={s.y(r)} r={2.6} fill={C.blue} fillOpacity={0.35} />
                  ))}
                  <circle cx={s.x(f.mean)} cy={s.y(r)} r={7} fill={C.orange} stroke="#fff" strokeWidth={2} style={{ transition: "cx 250ms ease" }} />
                </g>
              ))}
            </>
          )}
        </Plot>
        <Plot x={[1, 100]} y={[0, 1.05]} width={420} height={300} xLabel="number of trees B" yLabel="variance of the average" yTicks={4} ariaLabel="Variance of the average versus number of trees">
          {(s) => (
            <>
              <HLine s={s} y={rho} color={C.violet} dash="5 4" width={1.5} />
              <Label s={s} x={100} y={rho} dx={-4} dy={-6} anchor="end" color={C.violet} size={11} weight={700}>
                floor ρσ² = {fmt(rho, 2)}
              </Label>
              <FnPath s={s} f={(b) => rho + (1 - rho) / b} color={C.violet} width={2.25} />
              <FnPath s={s} f={(b) => 1 / b} color={C.faint} width={1.5} dash="2 4" />
              <circle cx={s.x(B)} cy={s.y(theory)} r={6} fill={C.violet} stroke="#fff" strokeWidth={2} />
              <circle cx={s.x(B)} cy={s.y(Math.min(1.05, sim.v))} r={5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "one tree's miss", color: C.blue, shape: "dot" },
          { label: "forest average", color: C.orange, shape: "dot" },
          { label: "ρσ² + (1−ρ)σ²/B", color: C.violet },
          { label: "unrelated trees (σ²/B)", color: C.faint, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. The forest: boundaries, votes, OOB error, max_features.
// ------------------------------------------------------------------

const F_X: [number, number] = [-1.6, 2.6];
const F_Y: [number, number] = [-1.3, 1.8];
const NT = 100;

function noisyMoons(seed: number, n: number): LP[] {
  const r = mulberry32(seed + 1000);
  return moons(seed, n, 0.3).map((p) => (r() < 0.06 ? { ...p, c: 1 - p.c } : p));
}
const F_TEST = noisyMoons(77, 1000);

type Forest = {
  trees: TNode[];
  testCurve: number[];
  oobCurve: number[];
  single: number;
  rho: number;
};

function buildForest(train: readonly LP[], mf: number, seed: number): Forest {
  const rng = mulberry32(seed);
  const X = train.map((p) => [p.x, p.y]);
  const y = train.map((p) => p.c);
  const trees: { t: TNode; oob: number[] }[] = [];
  for (let b = 0; b < NT; b++) {
    const idx = bootstrapIdx(rng, train.length);
    const inBag = new Uint8Array(train.length);
    for (const i of idx) inBag[i] = 1;
    const oob: number[] = [];
    for (let i = 0; i < train.length; i++) if (!inBag[i]) oob.push(i);
    trees.push({ t: growTree(X, y, { maxFeatures: mf, rng, nClasses: 2 }, idx), oob });
  }
  const preds = trees.map(({ t }) => F_TEST.map((p) => leafOf(t, [p.x, p.y]).value));
  const votes = new Array(F_TEST.length).fill(0);
  const oobVotes = train.map(() => [0, 0]);
  const testCurve: number[] = [];
  const oobCurve: number[] = [];
  for (let b = 0; b < NT; b++) {
    for (let i = 0; i < F_TEST.length; i++) votes[i] += preds[b][i];
    for (const i of trees[b].oob) oobVotes[i][leafOf(trees[b].t, X[i]).value]++;
    let ok = 0;
    for (let i = 0; i < F_TEST.length; i++) if ((votes[i] * 2 > b + 1 ? 1 : votes[i] * 2 < b + 1 ? 0 : -1) === F_TEST[i].c) ok++;
    testCurve.push(1 - ok / F_TEST.length);
    let ook = 0;
    let cnt = 0;
    for (let i = 0; i < train.length; i++) {
      const v = oobVotes[i];
      if (v[0] + v[1] === 0) continue;
      cnt++;
      if ((v[1] > v[0] ? 1 : 0) === y[i]) ook++;
    }
    oobCurve.push(cnt ? 1 - ook / cnt : NaN);
  }
  const single = preds.reduce((a, pr) => a + pr.filter((v, i) => v === F_TEST[i].c).length / F_TEST.length, 0) / NT;
  let cs = 0;
  let cn = 0;
  for (let a = 0; a < 20; a++)
    for (let b = a + 1; b < 20; b++) {
      const A = preds[a];
      const Bp = preds[b];
      const ma = A.reduce((s, v) => s + v, 0) / A.length;
      const mb = Bp.reduce((s, v) => s + v, 0) / Bp.length;
      let sab = 0;
      let saa = 0;
      let sbb = 0;
      for (let i = 0; i < A.length; i++) {
        sab += (A[i] - ma) * (Bp[i] - mb);
        saa += (A[i] - ma) ** 2;
        sbb += (Bp[i] - mb) ** 2;
      }
      cs += sab / Math.sqrt(saa * sbb);
      cn++;
    }
  return { trees: trees.map((t) => t.t), testCurve, oobCurve, single, rho: cs / cn };
}

function voteColor(f: number): string {
  const q = Math.round(Math.abs(f - 0.5) * 2 * 5) / 5;
  return mix("#ffffff", mix(f >= 0.5 ? C.orange : C.blue, "#ffffff", 0.3), 0.1 + q * 0.5);
}

export function ForestLab() {
  const [B, setB] = useState(1);
  const [mf, setMf] = useState<1 | 2>(1);
  const [seed, setSeed] = useState(8);
  const [growing, setGrowing] = useState(false);
  const train = useMemo(() => noisyMoons(seed, 200), [seed]);
  const forests = useMemo(() => ({ 1: buildForest(train, 1, 3), 2: buildForest(train, 2, 3) }), [train]);
  const F = forests[mf];
  const grids = useMemo(() => F.trees.map((t) => evalGrid(F_X, F_Y, 60, 44, (a, b) => leafOf(t, [a, b]).value)), [F]);

  useInterval(growing, 90, () => {
    if (B >= NT) setGrowing(false);
    else setB(Math.min(NT, B + (B < 10 ? 1 : B < 30 ? 2 : 5)));
  });

  const vote = useMemo(() => {
    const g0 = grids[0];
    const v = new Float64Array(g0.v.length);
    for (let b = 0; b < B; b++) {
      const gv = grids[b].v;
      for (let k = 0; k < v.length; k++) v[k] += gv[k];
    }
    for (let k = 0; k < v.length; k++) v[k] /= B;
    return { ...g0, v } as Grid;
  }, [grids, B]);

  const testErr = F.testCurve[B - 1];
  const oobErr = F.oobCurve[B - 1];
  const ghosts = grids.slice(0, Math.min(B, 12));

  return (
    <Figure
      title="A forest of trees votes"
      caption={
        <>
          Each dot or square is a training row of one of two classes. Each faint line is where one tree switches its answer (up to 12 trees drawn). Shading shows how the trees vote, and the thick line is where
          the majority switches. Grow the forest and watch ragged edges smooth out. Compare max_features = 2 (plain
          bagging, since there are only two columns) with 1 (a random forest): look at the single-tree error and the correlation.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Number of trees" value={B} min={1} max={NT} step={1} onChange={(v) => { setGrowing(false); setB(v); }} format={(v) => `${v}`} />
            <Segmented
              label="max_features per split"
              value={mf}
              onChange={setMf}
              options={[
                { value: 2, label: "2 (bagging)" },
                { value: 1, label: "1 (random forest)" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Forest test error" value={pct(testErr, 1)} color={C.orange} />
            <Readout label="Out-of-bag error" value={Number.isNaN(oobErr) ? "—" : pct(oobErr, 1)} color={C.violet} />
            <Readout label="Average single tree" value={pct(1 - F.single, 1)} sub="test error" />
            <Readout label="How alike trees are, ρ" value={fmt(F.rho, 2)} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => {
                if (B >= NT) setB(1);
                setGrowing(!growing);
              }}
            >
              {growing ? "Pause" : "Grow the forest"}
            </Button>
            <Button onClick={() => setSeed(newSeed())}>New training sample</Button>
          </div>
        </div>
      }
    >
      <Narration>
        {B === 1
          ? `One fully grown tree: it is wrong on ${pct(testErr, 1)} of new points, with little islands around odd points. Press "Grow the forest".`
          : B < 15
            ? `${B} trees. Pale shading means the trees disagree. The majority vote already removes many of the little islands.`
            : `${B} trees: test error ${pct(testErr, 1)}, against ${pct(1 - F.single, 1)} for an average single tree. The out-of-bag error (${pct(oobErr, 1)}) is an estimate made without the test points. Extra trees do not cause overfitting; they stop helping.`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Plot x={F_X} y={F_Y} width={440} height={330} grid={false} ariaLabel="Map of the forest's vote with single-tree edges">
          {(s) => (
            <>
              <RegionFill s={s} grid={vote} color={voteColor} />
              {ghosts.map((g, i) => (
                <path key={i} d={labelEdgesPath(s, g)} stroke={C.ink} strokeWidth={1} fill="none" opacity={B === 1 ? 0.55 : 0.18} />
              ))}
              {B > 1 && <path d={contourPath(s, vote, 0.5)} stroke={C.ink} strokeWidth={2.5} fill="none" />}
              {train.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={3.4} opacity={0.9} />
              ))}
            </>
          )}
        </Plot>
        <Plot
          x={[1, NT]}
          y={[0.1, 0.3]}
          width={340}
          height={330}
          xLabel="number of trees"
          yLabel="error"
          formatY={(v) => `${Math.round(v * 100)}%`}
          yTicks={4}
          ariaLabel="Test and out-of-bag error versus number of trees"
        >
          {(s) => (
            <>
              <polyline
                points={forests[mf === 1 ? 2 : 1].testCurve.map((e, i) => `${s.x(i + 1)},${s.y(e)}`).join(" ")}
                fill="none"
                stroke={C.faint}
                strokeWidth={1.5}
              />
              <polyline points={F.oobCurve.map((e, i) => `${s.x(i + 1)},${s.y(Number.isNaN(e) ? 0.3 : e)}`).join(" ")} fill="none" stroke={C.violet} strokeWidth={2} strokeDasharray="5 4" />
              <polyline points={F.testCurve.map((e, i) => `${s.x(i + 1)},${s.y(e)}`).join(" ")} fill="none" stroke={C.orange} strokeWidth={2.25} />
              <VLine s={s} x={B} color={C.ink} dash="" width={1.25} />
              <circle cx={s.x(B)} cy={s.y(testErr)} r={5} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "forest test error", color: C.orange },
          { label: "out-of-bag error", color: C.violet, dash: true },
          { label: `test error with max_features = ${mf === 1 ? 2 : 1}`, color: C.faint },
          { label: "class 0", color: C.blue, shape: "dot" },
          { label: "class 1", color: C.orange, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Feature importance: impurity (MDI) vs permutation.
// ------------------------------------------------------------------

function impData(seed: number, n: number, dup: boolean) {
  const r = mulberry32(seed);
  const X: number[][] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const x1 = randn(r);
    const x2 = randn(r);
    const x3 = x1 + randn(r, 0, 0.15);
    const x4 = randn(r);
    const x5 = r() < 0.5 ? 1 : 0;
    y.push(x1 + 0.7 * x2 + 0.6 * randn(r) > 0 ? 1 : 0);
    X.push(dup ? [x1, x2, x3, x4, x5] : [x1, x2, x4, x5]);
  }
  return { X, y };
}

const IMP_NAMES_DUP = ["x₁ signal", "x₂ signal", "x₁ near-copy", "noise, continuous", "noise, binary"];
const IMP_NAMES = ["x₁ signal", "x₂ signal", "noise, continuous", "noise, binary"];

function importances(dup: boolean, minLeaf: number) {
  const tr = impData(1, 300, dup);
  const te = impData(2, 600, dup);
  const p = tr.X[0].length;
  const rng = mulberry32(4);
  const trees: TNode[] = [];
  for (let b = 0; b < 60; b++) trees.push(growTree(tr.X, tr.y, { maxFeatures: Math.round(Math.sqrt(p)), rng, nClasses: 2, minSamplesLeaf: minLeaf }, bootstrapIdx(rng, 300)));
  const mdi = new Array<number>(p).fill(0);
  const stack: TNode[] = [...trees];
  while (stack.length) {
    const nd = stack.pop()!;
    if (nd.left && nd.right) {
      mdi[nd.feature] += nd.decrease;
      stack.push(nd.left, nd.right);
    }
  }
  const tot = mdi.reduce((a, b) => a + b, 0);
  const acc = (X: number[][], yy: number[]) => {
    let ok = 0;
    for (let i = 0; i < X.length; i++) {
      let v = 0;
      for (const t of trees) v += leafOf(t, X[i]).value;
      if ((v * 2 > trees.length ? 1 : 0) === yy[i]) ok++;
    }
    return ok / X.length;
  };
  const perm = (D: { X: number[][]; y: number[] }) => {
    const base = acc(D.X, D.y);
    return {
      base,
      imp: Array.from({ length: p }, (_, f) => {
        let drop = 0;
        for (let rep = 0; rep < 3; rep++) {
          const col = shuffle(
            mulberry32(100 + rep * 7 + f),
            D.X.map((x) => x[f]),
          );
          drop += base - acc(
            D.X.map((x, i) => {
              const z = x.slice();
              z[f] = col[i];
              return z;
            }),
            D.y,
          );
        }
        return drop / 3;
      }),
    };
  };
  return { mdi: mdi.map((v) => v / tot), test: perm(te), train: perm(tr) };
}

export function ImportanceLab() {
  const [dup, setDup] = useState(false);
  const [minLeaf, setMinLeaf] = useState(1);
  const [on, setOn] = useState<"test" | "train">("test");
  const res = useMemo(() => importances(dup, minLeaf), [dup, minLeaf]);
  const names = dup ? IMP_NAMES_DUP : IMP_NAMES;
  const perm = res[on].imp;
  const pMax = Math.max(0.05, ...perm);
  const noiseIdx = dup ? 3 : 2;

  return (
    <Figure
      title="Which columns matter? Two answers"
      caption={
        <>
          The answer depends only on x₁ and x₂. Two useless noise columns ride along: one with many different values, one with only two. First (MDI):
          sklearn&apos;s <code>feature_importances_</code>. Second (permutation importance): the accuracy lost when a
          column is shuffled. Add a near-copy of x₁ and see how both treat two columns that say the same thing.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Toggle label="Add a near-copy of x₁" checked={dup} onChange={setDup} />
            <Slider label="min_samples_leaf" value={minLeaf} min={1} max={10} step={1} onChange={setMinLeaf} format={(v) => `${v}`} />
            <Segmented
              label="Shuffle and score on"
              value={on}
              onChange={setOn}
              size="sm"
              options={[
                { value: "test", label: "held-out data" },
                { value: "train", label: "training data" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Forest accuracy" value={pct(res.test.base, 1)} sub="held-out" />
            <Readout label="MDI of many-valued noise" value={pct(res.mdi[noiseIdx], 1)} color={C.red} />
            <Readout label={`Permutation (${on})`} value={fmt(perm[noiseIdx], 3)} sub="for that noise feature" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {dup
          ? `The two now share the credit. MDI gives x₁ ${pct(res.mdi[0], 0)} and its copy ${pct(res.mdi[2], 0)}. Permutation importance drops for both, because shuffling one leaves the other. Neither number means "x₁ doesn't matter".`
          : `MDI gives the many-valued noise column ${pct(res.mdi[noiseIdx], 0)} of the total, because trees find lucky places to split it. Shuffling it on ${on === "test" ? "held-out" : "training"} data costs ${fmt(perm[noiseIdx], 3)} accuracy.${on === "train" ? " On training data, even permutation importance can reward noise that the trees memorised." : " It is useless."}`}
      </Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {[
          { title: "Impurity decrease (MDI)", vals: res.mdi, max: Math.max(...res.mdi) * 1.15, f: (v: number) => pct(v, 0), color: C.blue },
          { title: `Permutation importance (${on === "test" ? "held-out" : "train"})`, vals: perm, max: pMax * 1.15, f: (v: number) => fmt(v, 3), color: C.orange },
        ].map((panel) => (
          <div key={panel.title} className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">{panel.title}</div>
            <div className="space-y-2">
              {panel.vals.map((v, i) => {
                const noise = names[i].startsWith("noise");
                return (
                  <div key={names[i]} className="grid grid-cols-[7.5rem_minmax(0,1fr)_3.2rem] items-center gap-2 text-[12.5px]">
                    <span className={`truncate ${noise ? "text-red-700" : "text-zinc-800"}`}>{names[i]}</span>
                    <div className="h-4 overflow-hidden rounded bg-zinc-100">
                      <div
                        className="h-full rounded transition-[width] duration-500"
                        style={{ width: `${Math.max(0, (v / panel.max) * 100)}%`, background: noise ? C.red : panel.color }}
                      />
                    </div>
                    <span className="text-right font-mono tabular-nums text-zinc-700">{panel.f(v)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[12px] text-zinc-500">
        Made-up data: 300 training and 600 held-out rows; the answer is 1 when x₁ + 0.7·x₂ + some noise &gt; 0. Forest: 60 trees, max_features = √p (p = number of columns).
      </p>
    </Figure>
  );
}
