"use client";

import { useMemo, useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Dot, HLine, Label, Plot } from "@/components/viz/plot";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { fmt } from "@/lib/format";
import { mulberry32, randn, shuffle } from "@/lib/rng";
import { CLASS_COLORS, gaussianBlobs, knnPredict, type LPt } from "./_shared-a";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

type Fold = { train: number[]; val: number[] };

/** Population mean and std (ddof = 0, what numpy's .std() reports). */
function meanStd(xs: readonly number[]): { mean: number; std: number } {
  if (!xs.length) return { mean: NaN, std: NaN };
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const v = xs.reduce((a, b) => a + (b - mean) * (b - mean), 0) / xs.length;
  return { mean, std: Math.sqrt(v) };
}

function foldsFromAssign(assign: readonly number[], k: number): Fold[] {
  const out: Fold[] = [];
  for (let f = 0; f < k; f++) {
    const train: number[] = [];
    const val: number[] = [];
    assign.forEach((a, i) => (a === f ? val : train).push(i));
    out.push({ train, val });
  }
  return out;
}

const N = 30;

/** 30 overlapping 2D points (15 + 15), shuffled once so contiguous chunks are random folds. */
const DATA: LPt[] = shuffle(
  mulberry32(5),
  gaussianBlobs(21, [
    { cx: -0.8, cy: -0.4, n: 15, c: 0, sd: 1.1 },
    { cx: 0.8, cy: 0.4, n: 15, c: 1, sd: 1.1 },
  ]),
);

function knnScore(data: readonly LPt[], fold: Fold, kNN: number): number {
  const train = fold.train.map((i) => data[i]);
  let ok = 0;
  for (const j of fold.val) if (knnPredict(train, data[j].x, data[j].y, kNN).pred === data[j].c) ok++;
  return fold.val.length ? ok / fold.val.length : NaN;
}

const TRAIN_BG = `${C.blue}26`;
const VAL_BG = `${C.yellow}99`;
const OFF_BG = `${C.faint}22`;

// ---------------------------------------------------------------------------
// 1. k-fold rotation
// ---------------------------------------------------------------------------

export function KFoldRotation() {
  const [k, setK] = useState(5);
  const st = useStepper(k, { interval: 1100 });
  const cur = Math.min(st.i, k - 1);

  const folds = useMemo(() => foldsFromAssign(DATA.map((_, i) => Math.floor((i * k) / N)), k), [k]);
  const scores = useMemo(() => folds.map((f) => knnScore(DATA, f, 3)), [folds]);
  const done = scores.slice(0, cur + 1);
  const { mean, std } = meanStd(done);
  const fold = folds[cur];
  const valSet = new Set(fold.val);

  return (
    <Figure
      title="k-fold rotation with a 3-nearest-neighbour model"
      caption="Every point is used for validation exactly once. The mean of the k scores is the CV estimate; the spread tells you how much to trust it."
      controls={
        <ControlGrid cols={2}>
          <Slider
            label="k (number of folds)"
            value={k}
            min={2}
            max={15}
            step={1}
            onChange={(v) => {
              setK(v);
              st.reset();
            }}
            hint={k === 15 ? "k = 15 means 2 points per fold" : undefined}
          />
          <StepControls stepper={st} />
        </ControlGrid>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
        <div className="space-y-3">
          <div>
            <div className="mb-1 text-xs font-semibold text-zinc-500">
              {`30 samples, fold ${cur + 1} of ${k}: yellow = validation, blue = training`}
            </div>
            <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }}>
              {DATA.map((p, i) => (
                <div
                  key={i}
                  className="flex h-8 items-end justify-center rounded-[3px] pb-[3px] transition-colors"
                  style={{ backgroundColor: valSet.has(i) ? VAL_BG : TRAIN_BG }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CLASS_COLORS[p.c] }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-3 text-[11px] text-zinc-500">
              <span>
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: CLASS_COLORS[0] }} />
                class 0
              </span>
              <span>
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: CLASS_COLORS[1] }} />
                class 1
              </span>
            </div>
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold text-zinc-500">Validation accuracy per fold</div>
            <div className="flex h-24 items-end gap-1">
              {scores.map((s, f) => {
                const shown = f <= cur;
                return (
                  <div key={f} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                    {shown && <span className="mb-0.5 text-[10px] tabular-nums text-zinc-600">{`${Math.round(s * 100)}`}</span>}
                    <div
                      className="w-full rounded-t-[3px] transition-all"
                      style={{
                        height: shown ? `${(s * 100).toFixed(1)}%` : "4px",
                        backgroundColor: f === cur ? C.yellow : shown ? C.blue : OFF_BG,
                      }}
                    />
                    <span className="mt-0.5 text-[10px] text-zinc-400">{`${f + 1}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <Plot x={[-3.4, 3.4]} y={[-3.4, 3.4]} width={300} height={300} ariaLabel="Scatter of the 30 points with the current validation fold highlighted" axes="frame">
          {(s) => (
            <>
              {fold.val.map((j) => (
                <Dot s={s} key={`h${j}`} x={DATA[j].x} y={DATA[j].y} r={9} color={C.yellow} />
              ))}
              {DATA.map((p, i) => (
                <Dot s={s} key={i} x={p.x} y={p.y} r={4.5} color={CLASS_COLORS[p.c]} />
              ))}
              <Label s={s} x={-3.2} y={3.1} anchor="start" color={C.muted} size={11}>
                {`fold ${cur + 1} held out`}
              </Label>
            </>
          )}
        </Plot>
      </div>

      <Readouts cols={3}>
        <Readout label="This fold" value={`${fmt(scores[cur] * 100, 0)}%`} sub={`${fold.val.length} validation points`} color={C.yellow} />
        <Readout label={`Mean of ${done.length} fold${done.length === 1 ? "" : "s"}`} value={`${fmt(mean * 100, 1)}%`} color={C.blue} />
        <Readout label="Std across folds" value={`± ${fmt(std * 100, 1)}`} sub={k === N ? "leave-one-out: each score is 0 or 100" : undefined} color={C.orange} />
      </Readouts>
    </Figure>
  );
}

// ---------------------------------------------------------------------------
// 2. CV variants
// ---------------------------------------------------------------------------

type Variant = "kfold" | "stratified" | "group" | "time";

const VN = 30;
const USERS = "ABCDEF";

/** A fixed toy log: row i happened at time i, belongs to one of 6 users, and 6 of 30 rows are positives. */
const LOG = (() => {
  const rng = mulberry32(11);
  const cls = shuffle(rng, Array.from({ length: VN }, (_, i) => (i < 6 ? 1 : 0)));
  const user = shuffle(rng, Array.from({ length: VN }, (_, i) => i % 6));
  return { cls, user };
})();

function variantFolds(v: Variant, k: number): Fold[] {
  const rng = mulberry32(100 + k);
  const idx = Array.from({ length: VN }, (_, i) => i);
  if (v === "kfold") {
    const assign = new Array<number>(VN).fill(0);
    shuffle(rng, idx).forEach((row, j) => (assign[row] = j % k));
    return foldsFromAssign(assign, k);
  }
  if (v === "stratified") {
    const assign = new Array<number>(VN).fill(0);
    let j = 0;
    for (const c of [1, 0]) {
      for (const row of shuffle(rng, idx.filter((i) => LOG.cls[i] === c))) assign[row] = j++ % k;
    }
    return foldsFromAssign(assign, k);
  }
  if (v === "group") {
    const load = new Array<number>(k).fill(0);
    const groupFold = new Array<number>(6).fill(0);
    for (const g of shuffle(rng, [0, 1, 2, 3, 4, 5])) {
      let best = 0;
      for (let f = 1; f < k; f++) if (load[f] < load[best]) best = f;
      groupFold[g] = best;
      load[best] += 5;
    }
    return foldsFromAssign(LOG.user.map((u) => groupFold[u]), k);
  }
  // time series split (expanding window), the way sklearn lays it out
  const size = Math.floor(VN / (k + 1));
  const out: Fold[] = [];
  for (let f = 0; f < k; f++) {
    const start = VN - (k - f) * size;
    out.push({ train: idx.slice(0, start), val: idx.slice(start, start + size) });
  }
  return out;
}

const VARIANT_NOTE: Record<Variant, string> = {
  kfold: "Plain k-fold shuffles rows into folds. Rare positives can pile up in one fold, the same user lands on both sides, and the model trains on rows that happened after the ones it is scored on.",
  stratified: "Stratified k-fold deals each class out separately, so every fold has about the same positive rate. It still ignores users and time.",
  group: "Group k-fold keeps every row of a user in one fold. A user is never in training and validation at once, so the model cannot memorise a person.",
  time: "Time-series split trains on an expanding past and validates on the block right after it. Rows later than the validation block are not used, so there is no peeking at the future.",
};

export function CVVariants() {
  const [v, setV] = useState<Variant>("kfold");
  const [k, setK] = useState(5);
  const [showUsers, setShowUsers] = useState(false);

  const folds = useMemo(() => variantFolds(v, k), [v, k]);
  const rows = useMemo(
    () =>
      folds.map((f) => {
        const valUsers = new Set(f.val.map((i) => LOG.user[i]));
        const shared = new Set(f.train.filter((i) => valUsers.has(LOG.user[i])).map((i) => LOG.user[i])).size;
        const minVal = Math.min(...f.val);
        const future = f.train.filter((i) => i > minVal).length;
        const pos = f.val.filter((i) => LOG.cls[i] === 1).length;
        return { f, shared, future, pos };
      }),
    [folds],
  );
  const totalShared = rows.reduce((a, r) => a + r.shared, 0);
  const totalFuture = rows.reduce((a, r) => a + r.future, 0);
  const emptyPos = rows.filter((r) => r.pos === 0).length;

  return (
    <Figure
      title="Four ways to cut the same 30 rows"
      caption="Columns are rows in time order. Each line is one fold: blue trains, yellow validates, grey is unused. The dot is the class (magenta = positive); switch the marker to see the user instead."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Splitter"
            value={v}
            onChange={setV}
            options={[
              { value: "kfold", label: "KFold" },
              { value: "stratified", label: "Stratified" },
              { value: "group", label: "Group" },
              { value: "time", label: "TimeSeries" },
            ]}
          />
          <Slider label="Folds" value={k} min={3} max={6} step={1} onChange={setK} />
          <Segmented
            label="Mark each row with"
            value={showUsers ? "user" : "class"}
            onChange={(x) => setShowUsers(x === "user")}
            options={[
              { value: "class", label: "class" },
              { value: "user", label: "user" },
            ]}
          />
        </ControlGrid>
      }
    >
      <div className="space-y-1">
        {rows.map((r, fi) => {
          const val = new Set(r.f.val);
          const train = new Set(r.f.train);
          return (
            <div key={fi} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-[11px] font-semibold text-zinc-500">{`F${fi + 1}`}</span>
              <div className="grid min-w-0 flex-1 gap-[2px]" style={{ gridTemplateColumns: `repeat(${VN}, minmax(0, 1fr))` }}>
                {Array.from({ length: VN }, (_, i) => (
                  <div
                    key={i}
                    className="flex h-6 items-center justify-center rounded-[3px] text-[9px] font-bold leading-none transition-colors"
                    style={{
                      backgroundColor: val.has(i) ? VAL_BG : train.has(i) ? TRAIN_BG : OFF_BG,
                      color: C.ink,
                    }}
                  >
                    {showUsers ? (
                      USERS[LOG.user[i]]
                    ) : (
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: LOG.cls[i] === 1 ? C.magenta : `${C.faint}88` }} />
                    )}
                  </div>
                ))}
              </div>
              <span className="hidden w-28 shrink-0 text-[10px] tabular-nums text-zinc-500 sm:block">
                {`${r.pos}/${r.f.val.length} pos, ${r.shared} shared users`}
              </span>
            </div>
          );
        })}
        <div className="flex gap-1 pl-8 text-[10px] text-zinc-400">
          <span>time: oldest</span>
          <span className="flex-1 border-b border-dashed border-zinc-300 pb-1" />
          <span>newest</span>
        </div>
      </div>

      <Readouts cols={3}>
        <Readout label="Folds with no positives" value={`${emptyPos}`} sub="a fold with none has undefined recall" color={emptyPos ? C.red : C.green} />
        <Readout label="Users on both sides" value={`${totalShared}`} sub="summed over folds (leak when > 0)" color={totalShared ? C.red : C.green} />
        <Readout label="Training rows from the future" value={`${totalFuture}`} sub="newer than the validation block" color={totalFuture ? C.red : C.green} />
      </Readouts>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600">{VARIANT_NOTE[v]}</p>
    </Figure>
  );
}

// ---------------------------------------------------------------------------
// 3. Leakage demo: feature selection before vs inside CV on pure noise
// ---------------------------------------------------------------------------

function noiseData(seed: number, n: number, p: number) {
  const rng = mulberry32(seed);
  const X: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row = new Array<number>(p);
    for (let j = 0; j < p; j++) row[j] = randn(rng);
    X.push(row);
  }
  const y = shuffle(rng, Array.from({ length: n }, (_, i) => (i < n / 2 ? 1 : 0)));
  return { X, y };
}

/** Indices of the m features with the largest |correlation| with y, computed on the given rows only. */
function topFeatures(X: readonly number[][], y: readonly number[], rows: readonly number[], m: number): number[] {
  const p = X[0].length;
  const nn = rows.length;
  let my = 0;
  for (const i of rows) my += y[i];
  my /= nn;
  let syy = 0;
  for (const i of rows) syy += (y[i] - my) * (y[i] - my);
  const score = new Array<number>(p);
  for (let j = 0; j < p; j++) {
    let mx = 0;
    for (const i of rows) mx += X[i][j];
    mx /= nn;
    let sxy = 0;
    let sxx = 0;
    for (const i of rows) {
      const dx = X[i][j] - mx;
      sxy += dx * (y[i] - my);
      sxx += dx * dx;
    }
    score[j] = sxx > 0 && syy > 0 ? Math.abs(sxy) / Math.sqrt(sxx * syy) : 0;
  }
  return score
    .map((s, j) => [s, j] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, m)
    .map((t) => t[1]);
}

/** Nearest-centroid classifier on the chosen features; returns accuracy on the test rows. */
function centroidAccuracy(X: readonly number[][], y: readonly number[], train: readonly number[], test: readonly number[], feats: readonly number[]): number {
  const cen = [0, 1].map((c) => {
    const rows = train.filter((i) => y[i] === c);
    return feats.map((j) => rows.reduce((a, i) => a + X[i][j], 0) / Math.max(rows.length, 1));
  });
  let ok = 0;
  for (const i of test) {
    const d = cen.map((c) => c.reduce((a, cv, t) => a + (X[i][feats[t]] - cv) * (X[i][feats[t]] - cv), 0));
    if ((d[1] < d[0] ? 1 : 0) === y[i]) ok++;
  }
  return ok / test.length;
}

function cvOnNoise(seed: number, n: number, p: number, m: number, k: number, leaky: boolean): number {
  const { X, y } = noiseData(seed, n, p);
  const all = Array.from({ length: n }, (_, i) => i);
  const assign = new Array<number>(n).fill(0);
  shuffle(mulberry32(seed + 7), all).forEach((row, j) => (assign[row] = j % k));
  const folds = foldsFromAssign(assign, k);
  const global = leaky ? topFeatures(X, y, all, m) : [];
  let sum = 0;
  for (const f of folds) {
    const feats = leaky ? global : topFeatures(X, y, f.train, m);
    sum += centroidAccuracy(X, y, f.train, f.val, feats);
  }
  return sum / k;
}

const REPEATS = 20;

export function LeakageDemo() {
  const [m, setM] = useState(10);
  const [p, setP] = useState(200);
  const [n, setN] = useState(60);
  const [round, setRound] = useState(0);

  const res = useMemo(() => {
    const leaky: number[] = [];
    const honest: number[] = [];
    for (let r = 0; r < REPEATS; r++) {
      const seed = 1000 + round * 97 + r;
      leaky.push(cvOnNoise(seed, n, p, m, 5, true));
      honest.push(cvOnNoise(seed, n, p, m, 5, false));
    }
    return { leaky, honest };
  }, [m, p, n, round]);
  const a = meanStd(res.leaky).mean;
  const b = meanStd(res.honest).mean;

  return (
    <Figure
      title="Pure noise, honestly scored vs leaky"
      caption={`Every dot is one random dataset: ${REPEATS} runs of 5-fold CV. The features and labels are independent coin flips, so the true accuracy is 50% for any model. Selecting features on all the rows first still makes the CV score look great.`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="Features kept (top-m by correlation)" value={m} min={1} max={50} step={1} onChange={setM} />
          <Slider label="Noise features available (p)" value={p} min={20} max={500} step={20} onChange={setP} />
          <Slider label="Samples (n)" value={n} min={40} max={120} step={20} onChange={setN} />
          <Button onClick={() => setRound((r) => r + 1)} variant="secondary">
            Draw new noise
          </Button>
        </ControlGrid>
      }
    >
      <Plot x={[0, REPEATS + 1]} y={[0.2, 1]} width={620} height={280} ariaLabel="CV accuracy on noise data, leaky and honest, per run" xLabel="random dataset" yLabel="5-fold CV accuracy" grid>
        {(s) => (
          <>
            <HLine s={s} y={0.5} color={C.muted} dash="5 4" />
            {res.leaky.map((v, i) => (
              <Dot s={s} key={`l${i}`} x={i + 1} y={v} r={5} color={C.red} title={`leaky ${fmt(v * 100, 0)}%`} />
            ))}
            {res.honest.map((v, i) => (
              <Dot s={s} key={`h${i}`} x={i + 1} y={v} r={5} color={C.blue} title={`honest ${fmt(v * 100, 0)}%`} />
            ))}
            <Label s={s} x={REPEATS + 0.8} y={0.515} anchor="end" color={C.muted} size={11}>
              chance = 50%
            </Label>
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="Leaky: select, then CV" value={`${fmt(a * 100, 1)}%`} sub="selection saw the validation labels" color={C.red} />
        <Readout label="Honest: select inside each fold" value={`${fmt(b * 100, 1)}%`} sub="selection saw only training rows" color={C.blue} />
        <Readout label="Inflation" value={`+${fmt((a - b) * 100, 1)} pts`} sub="pure optimism, zero signal" color={C.orange} />
      </Readouts>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600">
        {`Try p = 500 with m = 10: more candidate features means more chances for one to correlate by luck. Drop p to 20 and the gap shrinks, because there is less to cherry-pick from. The honest line stays near 50% every time.`}
      </p>
    </Figure>
  );
}

// ---------------------------------------------------------------------------
// 4. Nested CV
// ---------------------------------------------------------------------------

const KS = [1, 3, 5, 9, 15];
const OUTER = 5;
const INNER = 3;

export function NestedCV() {
  const [o, setO] = useState(0);
  const [q, setQ] = useState(0);

  const outerFolds = useMemo(() => foldsFromAssign(DATA.map((_, i) => Math.floor((i * OUTER) / N)), OUTER), []);
  const info = useMemo(() => {
    return outerFolds.map((of) => {
      const tr = of.train;
      const innerAssign = tr.map((_, j) => Math.floor((j * INNER) / tr.length));
      const inner = foldsFromAssign(innerAssign, INNER).map((f) => ({ train: f.train.map((j) => tr[j]), val: f.val.map((j) => tr[j]) }));
      const innerScores = KS.map((kk) => inner.map((f) => knnScore(DATA, f, kk)));
      const innerMeans = innerScores.map((s) => meanStd(s).mean);
      let best = 0;
      innerMeans.forEach((mv, j) => {
        if (mv > innerMeans[best]) best = j;
      });
      const outerScore = knnScore(DATA, of, KS[best]);
      return { inner, innerMeans, best, outerScore };
    });
  }, [outerFolds]);

  const cur = info[o];
  const innerFold = cur.inner[q];
  const testSet = new Set(outerFolds[o].val);
  const innerVal = new Set(innerFold.val);
  const innerTrain = new Set(innerFold.train);
  const outerScores = info.map((x) => x.outerScore);
  const { mean, std } = meanStd(outerScores);

  return (
    <Figure
      title="Nested CV: tune inside, score outside"
      caption="The outer test fold is locked away. Inside the other 24 rows, an inner 3-fold CV picks the best k for k-NN. Only then is that choice scored, once, on the locked fold."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Outer fold" value={`${o}`} onChange={(x) => setO(Number(x))} options={Array.from({ length: OUTER }, (_, i) => ({ value: `${i}`, label: `${i + 1}` }))} />
          <Segmented label="Inner fold shown" value={`${q}`} onChange={(x) => setQ(Number(x))} options={Array.from({ length: INNER }, (_, i) => ({ value: `${i}`, label: `${i + 1}` }))} />
        </ControlGrid>
      }
    >
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }}>
        {DATA.map((_, i) => (
          <div
            key={i}
            className="h-8 rounded-[3px] transition-colors"
            style={{ backgroundColor: testSet.has(i) ? `${C.red}88` : innerVal.has(i) ? VAL_BG : innerTrain.has(i) ? TRAIN_BG : OFF_BG }}
          />
        ))}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-500">
        <span><span className="mr-1 inline-block h-2 w-3 rounded-sm" style={{ backgroundColor: `${C.red}88` }} />outer test (locked)</span>
        <span><span className="mr-1 inline-block h-2 w-3 rounded-sm" style={{ backgroundColor: VAL_BG }} />inner validation</span>
        <span><span className="mr-1 inline-block h-2 w-3 rounded-sm" style={{ backgroundColor: TRAIN_BG }} />inner training</span>
      </div>

      <div className="mt-4 text-xs font-semibold text-zinc-500">{`Inner CV mean accuracy for each candidate k (outer fold ${o + 1})`}</div>
      <div className="mt-1 flex h-20 items-end gap-2">
        {KS.map((kk, j) => (
          <div key={kk} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            <span className="mb-0.5 text-[10px] tabular-nums text-zinc-600">{`${Math.round(cur.innerMeans[j] * 100)}`}</span>
            <div className="w-full rounded-t-[3px]" style={{ height: `${(cur.innerMeans[j] * 100).toFixed(1)}%`, backgroundColor: j === cur.best ? C.green : C.blue }} />
            <span className="mt-0.5 text-[10px] text-zinc-500">{`k=${kk}`}</span>
          </div>
        ))}
      </div>

      <Readouts cols={3}>
        <Readout label="Winner of the inner loop" value={`k = ${KS[cur.best]}`} sub="picked without touching the test fold" color={C.green} />
        <Readout label={`Outer fold ${o + 1} score`} value={`${fmt(cur.outerScore * 100, 0)}%`} sub="winner refit on 24 rows, scored on 6" color={C.red} />
        <Readout label="Nested CV estimate" value={`${fmt(mean * 100, 1)}% ± ${fmt(std * 100, 1)}`} sub="mean over all 5 outer folds" color={C.blue} />
      </Readouts>
    </Figure>
  );
}
