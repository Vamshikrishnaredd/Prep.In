"use client";

import { useMemo, useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Dot, HLine, Label, Plot, Rect } from "@/components/viz/plot";
import { useInterval } from "@/components/viz/stepper";
import { mulberry32 } from "@/lib/rng";
import { mean, pearson } from "@/lib/stats";
import { APPLICANTS, FEATURE, FEATURES, KEYS, REPAID, accuracy, chance, logLoss, type Applicant, type FeatureKey } from "../loan-model";

/** The numbers 0 … n−1 in a random order (Fisher–Yates). */
function shuffledOrder(rng: () => number, n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const percent = (v: number) => `${(100 * v).toFixed(1)}%`;
/** A change in accuracy, written in percentage points. */
const points = (v: number) => `${v < -0.0005 ? "−" : ""}${Math.abs(100 * v).toFixed(1)}`;
const width = (v: number) => `${Math.max(0, Math.min(100, v)).toFixed(2)}%`;

/* ------------------------------------------------------------------ */
/* 1. Shuffle one column of the loan model                             */
/* ------------------------------------------------------------------ */

type Metric = "accuracy" | "logloss";
type Run = { drop: number; rise: number; accuracy: number; logLoss: number; order: number[] };
type Runs = Record<FeatureKey, Run[]>;

const BASE_ACCURACY = accuracy(APPLICANTS, REPAID);
const BASE_LOG_LOSS = logLoss(APPLICANTS, REPAID);
const NO_RUNS: Runs = { income: [], debt: [], history: [], late: [] };
const SHOWN = 6;
const SHORT: Record<FeatureKey, string> = { income: "Income", debt: "Debt", history: "History", late: "Late" };

function shuffleOnce(key: FeatureKey, seed: number): Run {
  const order = shuffledOrder(mulberry32(seed), APPLICANTS.length);
  const rows = APPLICANTS.map((a, i) => ({ ...a, [key]: APPLICANTS[order[i]][key] }));
  const acc = accuracy(rows, REPAID);
  const loss = logLoss(rows, REPAID);
  return { drop: BASE_ACCURACY - acc, rise: loss - BASE_LOG_LOSS, accuracy: acc, logLoss: loss, order };
}

export function ShuffleLab() {
  const [feature, setFeature] = useState<FeatureKey>("debt");
  const [metric, setMetric] = useState<Metric>("accuracy");
  const [runs, setRuns] = useState<Runs>(NO_RUNS);
  const [seed, setSeed] = useState(100);
  const [tick, setTick] = useState(0);

  useInterval(tick > 0, 70, () => setTick((t) => Math.max(0, t - 1)));

  const mine = runs[feature];
  const last = mine.length > 0 ? mine[mine.length - 1] : null;

  const add = (keys: FeatureKey[], times: number) => {
    const next: Runs = { ...runs };
    let s = seed;
    for (const k of keys) {
      const extra = Array.from({ length: times }, () => shuffleOnce(k, s++));
      next[k] = [...next[k], ...extra].slice(-30);
    }
    setRuns(next);
    setSeed(s);
    setTick(8);
  };

  const value = (r: Run) => (metric === "accuracy" ? 100 * r.drop : r.rise);
  const all = KEYS.flatMap((k) => runs[k].map(value));
  const top = Math.max(metric === "accuracy" ? 20 : 0.4, ...all) * 1.12;
  const bottom = Math.min(metric === "accuracy" ? -4 : -0.05, ...all.map((v) => v * 1.2));

  const f = FEATURE[feature];

  return (
    <Figure
      title="Shuffle one column, watch the score"
      caption="Each dot is one shuffle of all 240 applicants. The bar is the average of the dots. That average is the importance of the column."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Column" options={FEATURES.map((x) => ({ value: x.key, label: SHORT[x.key] }))} value={feature} onChange={setFeature} />
          <Button onClick={() => add([feature], 1)}>Shuffle</Button>
          <Button variant="secondary" onClick={() => add(KEYS, 10)}>
            Shuffle every column 10 times
          </Button>
          <Button variant="ghost" onClick={() => setRuns(NO_RUNS)}>
            Reset
          </Button>
        </div>
      }
    >
      <div className="overflow-hidden rounded-lg border border-zinc-200 text-sm dark:border-zinc-800">
        <table className="w-full text-center tabular-nums">
          <thead className="text-xs text-zinc-500">
            <tr>
              <th className="px-1 py-1.5 font-medium">Person</th>
              <th className="px-1 py-1.5 font-medium">Real {SHORT[feature].toLowerCase()}</th>
              <th className="px-1 py-1.5 font-medium">Model now gets</th>
              <th className="px-1 py-1.5 font-medium">Taken from</th>
              <th className="px-1 py-1.5 font-medium">Chance</th>
            </tr>
          </thead>
          <tbody>
            {APPLICANTS.slice(0, SHOWN).map((a, i) => {
              // while the values are still "flying", show other people's values passing by
              const donor = last ? (tick > 0 ? last.order[(i + tick * 17) % APPLICANTS.length] : last.order[i]) : i;
              const got = APPLICANTS[donor][feature];
              const now = chance({ ...a, [feature]: got });
              return (
                <tr key={i} className="border-t border-zinc-200 dark:border-zinc-800">
                  <td className="px-1 py-1">{i + 1}</td>
                  <td className="px-1 py-1 text-zinc-500">{a[feature]}</td>
                  <td className="px-1 py-1 font-semibold" style={{ color: last ? f.color : undefined }}>
                    {got}
                  </td>
                  <td className="px-1 py-1 text-zinc-500">{last ? `#${donor + 1}` : "own row"}</td>
                  <td className="px-1 py-1">
                    {percent(chance(a))}
                    {last ? <span className="font-semibold"> → {percent(now)}</span> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        First {SHOWN} of 240 applicants. {f.label}: {f.meaning.toLowerCase()}.
      </p>

      <Readouts cols={2}>
        <Readout label="Accuracy: before → after" value={`${percent(BASE_ACCURACY)} → ${last ? percent(last.accuracy) : "?"}`} />
        <Readout label="Log loss: before → after" value={`${BASE_LOG_LOSS.toFixed(3)} → ${last ? last.logLoss.toFixed(3) : "?"}`} sub="lower is better" />
      </Readouts>

      <div className="mt-3">
        <Segmented
          label="Chart shows"
          options={[
            { value: "accuracy", label: "Drop in accuracy (points)" },
            { value: "logloss", label: "Rise in log loss" },
          ]}
          value={metric}
          onChange={setMetric}
        />
      </div>
      <Plot
        x={[-0.6, 3.6]}
        y={[bottom, top]}
        height={260}
        ariaLabel="One column of dots per feature. Each dot is one shuffle and the bar is the average."
        xTicks={[0, 1, 2, 3]}
        formatX={(i) => SHORT[KEYS[Math.round(i)]] ?? ""}
      >
        {(s) => (
          <>
            {KEYS.map((k, i) => {
              const vals = runs[k].map(value);
              if (vals.length === 0) return <Label key={k} s={s} x={i} y={0} dy={-6} anchor="middle" color={C.muted}>not yet</Label>;
              const avg = mean(vals);
              return (
                <g key={k}>
                  <Rect s={s} x0={i - 0.3} x1={i + 0.3} y0={Math.min(0, avg)} y1={Math.max(0, avg)} fill={FEATURE[k].color} opacity={0.3} />
                  {vals.map((v, j) => (
                    <Dot key={j} s={s} x={i - 0.22 + (0.44 * (j % 10)) / 9} y={v} r={3} color={FEATURE[k].color} />
                  ))}
                  <Label s={s} x={i} y={Math.max(0, ...vals)} dy={-8} anchor="middle">
                    {metric === "accuracy" ? avg.toFixed(1) : avg.toFixed(3)}
                  </Label>
                </g>
              );
            })}
            <HLine s={s} y={0} />
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. A random column in a decision tree                               */
/* ------------------------------------------------------------------ */

type Node = { leaf: true; p: number } | { leaf: false; feature: number; cut: number; left: Node; right: Node };

const gini = (ones: number, n: number) => 2 * (ones / n) * (1 - ones / n);

/** A small CART tree for yes/no targets. `gains` collects the impurity removed by the splits of each column. */
function grow(X: number[][], y: number[], idx: number[], depth: number, total: number, gains: number[]): Node {
  const n = idx.length;
  const ones = idx.reduce((sum, i) => sum + y[i], 0);
  if (depth === 0 || ones === 0 || ones === n) return { leaf: true, p: ones / n };
  const parent = gini(ones, n);
  let best: { gain: number; feature: number; cut: number } | null = null;
  for (let j = 0; j < X[0].length; j++) {
    const order = [...idx].sort((a, b) => X[a][j] - X[b][j]);
    let leftOnes = 0;
    for (let k = 1; k < n; k++) {
      leftOnes += y[order[k - 1]];
      const below = X[order[k - 1]][j];
      const above = X[order[k]][j];
      if (below === above) continue;
      const gain = parent - (k / n) * gini(leftOnes, k) - ((n - k) / n) * gini(ones - leftOnes, n - k);
      if (best === null || gain > best.gain + 1e-12) best = { gain, feature: j, cut: (below + above) / 2 };
    }
  }
  if (best === null) return { leaf: true, p: ones / n };
  const { feature, cut } = best;
  gains[feature] += (n / total) * best.gain;
  return {
    leaf: false,
    feature,
    cut,
    left: grow(X, y, idx.filter((i) => X[i][feature] <= cut), depth - 1, total, gains),
    right: grow(X, y, idx.filter((i) => X[i][feature] > cut), depth - 1, total, gains),
  };
}

const says = (node: Node, row: number[]): number => (node.leaf ? (node.p >= 0.5 ? 1 : 0) : says(row[node.feature] <= node.cut ? node.left : node.right, row));
const hitRate = (tree: Node, X: number[][], y: number[]) => mean(X.map((row, i) => (says(tree, row) === y[i] ? 1 : 0)));

type NoiseKind = "number" | "coin";
const TRAIN = 160;
const REPEATS = 20;
const DEPTHS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

function treeStudy(kind: NoiseKind, depth: number) {
  const rng = mulberry32(kind === "number" ? 5 : 6);
  const X = APPLICANTS.map((a) => [...KEYS.map((k) => a[k]), kind === "number" ? 1 + Math.floor(rng() * 9999) : rng() < 0.5 ? 0 : 1]);
  const y = REPAID.map((r) => (r ? 1 : 0));
  const trainX = X.slice(0, TRAIN);
  const trainY = y.slice(0, TRAIN);
  const testX = X.slice(TRAIN);
  const testY = y.slice(TRAIN);
  const gains = [0, 0, 0, 0, 0];
  const tree = grow(trainX, trainY, trainX.map((_, i) => i), depth, TRAIN, gains);
  const sum = gains.reduce((a, b) => a + b, 0);
  const test = hitRate(tree, testX, testY);
  const shuffler = mulberry32(77);
  const permutation = gains.map((_, j) => {
    const scores = Array.from({ length: REPEATS }, () => {
      const order = shuffledOrder(shuffler, testX.length);
      const rows = testX.map((row, i) => row.map((v, c) => (c === j ? testX[order[i]][j] : v)));
      return hitRate(tree, rows, testY);
    });
    return test - mean(scores);
  });
  return { impurity: gains.map((g) => g / sum), permutation, train: hitRate(tree, trainX, trainY), test };
}

export function NoiseColumn() {
  const [kind, setKind] = useState<NoiseKind>("number");
  const [depth, setDepth] = useState(2);
  const studies = useMemo(() => DEPTHS.map((d) => treeStudy(kind, d)), [kind]);
  const now = studies[depth - DEPTHS[0]];

  const names = [...FEATURES.map((f) => f.label), kind === "number" ? "Lucky number" : "Coin flip"];
  const colors = [...FEATURES.map((f) => f.color), C.red];
  // one fixed scale for all depths, so that the bars can be compared while you drag
  const maxImpurity = Math.max(...studies.flatMap((s) => s.impurity));
  const maxPerm = Math.max(...studies.flatMap((s) => s.permutation));
  const minPerm = Math.min(0, ...studies.flatMap((s) => s.permutation));
  const zero = (100 * -minPerm) / (maxPerm - minPerm);

  return (
    <Figure
      title="A random column, judged two ways"
      caption="The tree learns from 160 applicants. The other 80 are held out: the tree never sees them. The red column is random, so it can tell you nothing."
      controls={
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider label="Tree depth (questions in a row)" value={depth} onChange={setDepth} min={2} max={10} step={1} format={(v) => `${v}`} />
          <Segmented
            label="Random column"
            options={[
              { value: "number", label: "Lucky number 1–9999" },
              { value: "coin", label: "Coin flip 0 or 1" },
            ]}
            value={kind}
            onChange={setKind}
          />
        </div>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <div className="text-sm font-semibold">Impurity importance</div>
          <div className="mb-2 text-xs text-zinc-500">training rows · shares that add to 100%</div>
          {names.map((name, j) => (
            <div key={name} className="mb-2">
              <div className="flex justify-between text-xs">
                <span>{name}</span>
                <span className="tabular-nums">{percent(now.impurity[j])}</span>
              </div>
              <div className="h-3 rounded bg-zinc-100 dark:bg-zinc-800">
                <div className="h-3 rounded transition-all" style={{ width: width((100 * now.impurity[j]) / maxImpurity), backgroundColor: colors[j] }} />
              </div>
            </div>
          ))}
        </div>
        <div>
          <div className="text-sm font-semibold">Permutation importance</div>
          <div className="mb-2 text-xs text-zinc-500">held-out rows · accuracy points lost · average of {REPEATS} shuffles</div>
          {names.map((name, j) => {
            const v = now.permutation[j];
            const size = (100 * Math.abs(v)) / (maxPerm - minPerm);
            return (
              <div key={name} className="mb-2">
                <div className="flex justify-between text-xs">
                  <span>{name}</span>
                  <span className="tabular-nums">{points(v)}</span>
                </div>
                <div className="relative h-3 rounded bg-zinc-100 dark:bg-zinc-800">
                  <div className="absolute top-0 h-3 transition-all" style={{ left: width(v < 0 ? zero - size : zero), width: width(size), backgroundColor: colors[j] }} />
                  <div className="absolute -top-0.5 h-4 w-px bg-zinc-500" style={{ left: width(zero) }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Readouts cols={2}>
        <Readout label="Right on training rows" value={percent(now.train)} />
        <Readout label="Right on held-out rows" value={percent(now.test)} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Two columns that say nearly the same thing                       */
/* ------------------------------------------------------------------ */

const TWIN_REPEATS = 30;
/** For each applicant, another applicant whose debt load is mixed into the twin column. */
const OTHER = shuffledOrder(mulberry32(31), APPLICANTS.length);

function twinStudy(similarity: number) {
  const debt = APPLICANTS.map((a) => a.debt);
  const twin = debt.map((d, i) => similarity * d + (1 - similarity) * debt[OTHER[i]]);
  // the model's lean on the twin: none for a useless copy, half and half for an exact copy
  const share = similarity / 2;
  const score = (first: number[], second: number[]) =>
    accuracy(
      APPLICANTS.map((a: Applicant, i) => ({ ...a, debt: (1 - share) * first[i] + share * second[i] })),
      REPAID,
    );
  const base = score(debt, twin);
  const rng = mulberry32(55);
  const orders = Array.from({ length: TWIN_REPEATS }, () => shuffledOrder(rng, APPLICANTS.length));
  const mix = (column: number[], order: number[]) => order.map((j) => column[j]);
  const one = base - mean(orders.map((o) => score(mix(debt, o), twin)));
  const other = base - mean(orders.map((o) => score(debt, mix(twin, o))));
  const both = base - mean(orders.map((o) => score(mix(debt, o), mix(twin, o))));
  return { share, base, one, other, both, correlation: pearson(debt, twin) };
}

export function TwinColumns() {
  const [similarity, setSimilarity] = useState(0);
  const now = useMemo(() => twinStudy(similarity), [similarity]);
  const alone = useMemo(() => twinStudy(0).one, []);
  const scale = Math.max(alone, now.one, now.both) * 1.15;
  const bars = [
    { label: "Shuffle debt only", value: now.one, color: FEATURE.debt.color },
    { label: "Shuffle the twin only", value: now.other, color: C.yellow },
    { label: "Shuffle both together", value: now.both, color: C.magenta },
  ];

  return (
    <Figure
      title="Debt load and its twin"
      caption="A hand-built toy. A second column copies debt load, well or badly. The model averages the two, and leans more on the twin when the copy is better."
      controls={<Slider label="How good a copy is the twin?" value={similarity} onChange={setSimilarity} min={0} max={1} step={0.05} format={(v) => `${Math.round(100 * v)}%`} />}
    >
      {bars.map((b) => (
        <div key={b.label} className="mb-3">
          <div className="flex justify-between text-sm">
            <span>{b.label}</span>
            <span className="tabular-nums">{points(b.value)} points</span>
          </div>
          <div className="h-4 rounded bg-zinc-100 dark:bg-zinc-800">
            <div className="h-4 rounded transition-all" style={{ width: width((100 * b.value) / scale), backgroundColor: b.color }} />
          </div>
        </div>
      ))}
      <Readouts cols={3}>
        <Readout label="Model's weight on the twin" value={percent(now.share)} sub={`on debt: ${percent(1 - now.share)}`} />
        <Readout label="Correlation of the two" value={now.correlation.toFixed(2)} sub="1 = same information" />
        <Readout label="Accuracy, nothing shuffled" value={percent(now.base)} />
      </Readouts>
    </Figure>
  );
}
