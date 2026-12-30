"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Slider, Toggle, ControlGrid } from "@/components/viz/controls";
import { Bars, Dot, FnPath, Label, Legend, Plot, VLine } from "@/components/viz/plot";
import { C, mix, seq, textOn } from "@/components/viz/colors";
import { normalInv, pearson, quantile } from "@/lib/stats";
import { mulberry32, randn } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { CLASS_COLORS, classTint, makeRegionGrid, RegionRects } from "./_shared-a";

// ---------------------------------------------------------------------------
// small numeric helpers
// ---------------------------------------------------------------------------
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const avg = (xs: readonly number[]) => (xs.length ? sum(xs) / xs.length : NaN);
const sd = (xs: readonly number[]) => {
  const m = avg(xs);
  return Math.sqrt(avg(xs.map((x) => (x - m) ** 2)));
};
const sorted = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);
const skewOf = (xs: readonly number[]) => {
  const m = avg(xs);
  const s = sd(xs);
  return s === 0 ? 0 : avg(xs.map((x) => ((x - m) / s) ** 3));
};

/** Ordinary least squares via the normal equations; X rows include any intercept column. */
function ols(X: readonly (readonly number[])[], y: readonly number[]): { beta: number[]; r2: number } {
  const p = X[0].length;
  const A: number[][] = Array.from({ length: p }, () => new Array<number>(p + 1).fill(0));
  X.forEach((row, n) => {
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < p; j++) A[i][j] += row[i] * row[j];
      A[i][p] += row[i] * y[n];
    }
  });
  for (let i = 0; i < p; i++) {
    let piv = i;
    for (let r = i + 1; r < p; r++) if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
    [A[i], A[piv]] = [A[piv], A[i]];
    const d = A[i][i] || 1e-12;
    for (let j = i; j <= p; j++) A[i][j] /= d;
    for (let r = 0; r < p; r++) {
      if (r === i) continue;
      const f = A[r][i];
      for (let j = i; j <= p; j++) A[r][j] -= f * A[i][j];
    }
  }
  const beta = A.map((row) => row[p]);
  const my = avg(y);
  let ssr = 0;
  let sst = 0;
  X.forEach((row, n) => {
    const pred = row.reduce((a, v, i) => a + v * beta[i], 0);
    ssr += (y[n] - pred) ** 2;
    sst += (y[n] - my) ** 2;
  });
  return { beta, r2: sst === 0 ? 0 : 1 - ssr / sst };
}

function histCounts(xs: readonly number[], lo: number, hi: number, nb: number): number[] {
  const out = new Array<number>(nb).fill(0);
  const w = (hi - lo) / nb;
  for (const x of xs) {
    const b = Math.min(nb - 1, Math.max(0, Math.floor((x - lo) / w)));
    out[b] += 1;
  }
  return out;
}

// ===========================================================================
// 1. Scaling and k-NN
// ===========================================================================
type ScaleMode = "none" | "standard" | "minmax" | "robust";
type KPt = { a: number; inc: number; c: number };

function makeKnnData(seed: number, n: number): KPt[] {
  const rng = mulberry32(seed);
  const out: KPt[] = [];
  for (let i = 0; i < n; i++) {
    const a = 20 + rng() * 45;
    const inc = 20000 + rng() * 140000;
    const s = (a - 42) / 13 + (inc - 90000) / 40000 + randn(rng, 0, 0.3);
    out.push({ a, inc, c: s > 0 ? 1 : 0 });
  }
  return out;
}

const KNN_TRAIN = makeKnnData(11, 70);
const KNN_TEST = makeKnnData(97, 120);
const OUTLIERS: (number | null)[] = [null, 300000, 1000000, 3000000, 10000000];

function fitScaler(mode: ScaleMode, xs: readonly number[]): [number, number] {
  const s = sorted(xs);
  if (mode === "none") return [0, 1];
  if (mode === "standard") return [avg(xs), sd(xs) || 1];
  if (mode === "minmax") return [s[0], s[s.length - 1] - s[0] || 1];
  return [quantile(s, 0.5), quantile(s, 0.75) - quantile(s, 0.25) || 1];
}

const SCALE_NAMES: Record<ScaleMode, string> = {
  none: "No scaling",
  standard: "Standardize (mean, std)",
  minmax: "Min-max (smallest, range)",
  robust: "Robust (median, IQR)",
};

export function ScalingKnnFigure() {
  const [mode, setMode] = useState<ScaleMode>("none");
  const [outIdx, setOutIdx] = useState(0);
  const [k, setK] = useState(5);

  const model = useMemo(() => {
    const out = OUTLIERS[outIdx];
    const train: KPt[] = out === null ? KNN_TRAIN : [...KNN_TRAIN, { a: 45, inc: out, c: 1 }];
    const [ca, sa] = fitScaler(mode, train.map((p) => p.a));
    const [ci, si] = fitScaler(mode, train.map((p) => p.inc));
    const tr = train.map((p) => ({ x: (p.a - ca) / sa, y: (p.inc - ci) / si, c: p.c }));
    const predict = (a: number, inc: number) => {
      const qx = (a - ca) / sa;
      const qy = (inc - ci) / si;
      const d = tr.map((p) => ({ d: (p.x - qx) ** 2 + (p.y - qy) ** 2, c: p.c })).sort((u, v) => u.d - v.d);
      let votes = 0;
      for (let i = 0; i < k; i++) votes += d[i].c;
      return votes * 2 > k ? 1 : 0;
    };
    const grid = makeRegionGrid([15, 70], [0, 200000], 36, 26, (a, inc) => classTint(predict(a, inc)));
    const acc = avg(KNN_TEST.map((p) => (predict(p.a, p.inc) === p.c ? 1 : 0)));
    return { train, grid, acc, sa, si, out };
  }, [mode, outIdx, k]);

  const outLabel = model.out === null ? "none" : model.out >= 1e6 ? `$${fmt(model.out / 1e6, 0)}M` : `$${fmt(model.out / 1000, 0)}k`;

  return (
    <Figure
      title="Scaling decides which column k-NN listens to"
      caption="The true group depends on age and income equally, so the true border is slanted. Each coloured area shows the group k-NN would answer there."
      controls={
        <>
          <Segmented
            label="Scaler (learned from the training rows)"
            options={(Object.keys(SCALE_NAMES) as ScaleMode[]).map((m) => ({ value: m, label: SCALE_NAMES[m] }))}
            value={mode}
            onChange={(v) => setMode(v as ScaleMode)}
          />
          <ControlGrid cols={2}>
            <Slider label="Add one huge income (outlier)" value={outIdx} onChange={setOutIdx} min={0} max={4} step={1} format={() => outLabel} hint="One extra training person, age 45" />
            <Slider label="k = neighbours that vote" value={k} onChange={setK} min={1} max={15} step={2} />
          </ControlGrid>
        </>
      }
    >
      <Plot x={[15, 70]} y={[0, 200000]} ariaLabel="Areas where k-NN answers each group, by age and income" xLabel="age (years)" yLabel="income ($)" formatY={(v) => `$${fmt(v / 1000, 0)}k`} axes="frame">
        {(s) => (
          <>
            <RegionRects s={s} grid={model.grid} />
            {model.train.map((p, i) => (
              <Dot s={s} key={i} x={p.a} y={p.inc} r={4} color={CLASS_COLORS[p.c]} title={`age ${fmt(p.a, 0)}, income ${fmt(p.inc, 0)}`} />
            ))}
            {model.out !== null && model.out > 200000 ? (
              <Label s={s} x={45} y={188000} color={C.red} size={11} anchor="middle">
                {`outlier off chart: ${outLabel}`}
              </Label>
            ) : null}
          </>
        )}
      </Plot>
      <Legend items={[{ label: "group 0", color: CLASS_COLORS[0] }, { label: "group 1", color: CLASS_COLORS[1] }]} />
      <Readouts cols={3}>
        <Readout label="Right on new rows" value={pct(model.acc, 0)} color={model.acc > 0.82 ? C.green : model.acc < 0.72 ? C.red : C.ink} sub="120 test rows, no outlier" />
        <Readout label="Age divided by" value={fmt(model.sa, 2)} sub="years for one scaled step" />
        <Readout label="Income divided by" value={fmt(model.si, 1)} sub="dollars for one scaled step" />
      </Readouts>
    </Figure>
  );
}

// ===========================================================================
// 2. Encoding categoricals + target leakage
// ===========================================================================
type EncMode = "onehot" | "ordinal" | "target-naive" | "target-oof";
const CITIES = ["Austin", "Boston", "Chicago", "Denver"];
const CITY_Y: number[][] = [[1, 1, 0], [0, 0, 1], [1, 0, 0], [1, 1, 1]];
const ENC_ROWS = Array.from({ length: 12 }, (_, i) => ({ city: i % 4, y: CITY_Y[i % 4][Math.floor(i / 4)], fold: i % 3 }));
const SMOOTH = 2;

function tableEncode(mode: EncMode): { head: string[]; cells: number[][] } {
  if (mode === "onehot") return { head: CITIES, cells: ENC_ROWS.map((r) => CITIES.map((_, j) => (j === r.city ? 1 : 0))) };
  if (mode === "ordinal") return { head: ["city_code"], cells: ENC_ROWS.map((r) => [r.city]) };
  if (mode === "target-naive") {
    return { head: ["city_te"], cells: ENC_ROWS.map((r) => { const g = ENC_ROWS.filter((q) => q.city === r.city); return [avg(g.map((q) => q.y))]; }) };
  }
  return {
    head: ["city_te_oof"],
    cells: ENC_ROWS.map((r) => {
      const others = ENC_ROWS.filter((q) => q.fold !== r.fold);
      const g = others.filter((q) => q.city === r.city);
      return [(sum(g.map((q) => q.y)) + SMOOTH * avg(others.map((q) => q.y))) / (g.length + SMOOTH)];
    }),
  };
}

function leakSim(K: number): { naiveTr: number; naiveTe: number; oofTr: number; oofTe: number } {
  const acc = { naiveTr: 0, naiveTe: 0, oofTr: 0, oofTe: 0 };
  const seeds = 8;
  const M = 3;
  for (let sd0 = 0; sd0 < seeds; sd0++) {
    const rng = mulberry32(500 + sd0);
    const mk = (n: number) => Array.from({ length: n }, () => ({ c: Math.floor(rng() * K), y: rng() < 0.4 ? 1 : 0 }));
    const tr = mk(120);
    const te = mk(400);
    const S = new Array<number>(K).fill(0);
    const N = new Array<number>(K).fill(0);
    tr.forEach((r) => { S[r.c] += r.y; N[r.c] += 1; });
    const prior = avg(tr.map((r) => r.y));
    const naive = (c: number) => (N[c] > 0 ? S[c] / N[c] : prior);
    const full = (c: number) => (S[c] + M * prior) / (N[c] + M);
    const SF = Array.from({ length: 5 }, () => new Array<number>(K).fill(0));
    const NF = Array.from({ length: 5 }, () => new Array<number>(K).fill(0));
    tr.forEach((r, i) => { SF[i % 5][r.c] += r.y; NF[i % 5][r.c] += 1; });
    const foldPrior = SF.map((_, f) => avg(tr.filter((_r, i) => i % 5 !== f).map((r) => r.y)));
    const oof = tr.map((r, i) => (S[r.c] - SF[i % 5][r.c] + M * foldPrior[i % 5]) / (N[r.c] - NF[i % 5][r.c] + M));
    const ytr = tr.map((r) => r.y);
    const yte = te.map((r) => r.y);
    const c = (a: number[], b: number[]) => { const v = pearson(a, b); return Number.isFinite(v) ? v : 0; };
    acc.naiveTr += c(tr.map((r) => naive(r.c)), ytr) / seeds;
    acc.naiveTe += c(te.map((r) => naive(r.c)), yte) / seeds;
    acc.oofTr += c(oof, ytr) / seeds;
    acc.oofTe += c(te.map((r) => full(r.c)), yte) / seeds;
  }
  return acc;
}

function CorrBar({ label, value, color }: { label: string; value: number; color: string }) {
  const w = Math.min(100, Math.abs(value) * 100);
  return (
    <div className="flex items-center gap-3 text-xs">
      <div className="w-44 shrink-0 text-right text-[color:var(--muted,#6b7280)]">{label}</div>
      <div className="relative h-4 flex-1 rounded bg-black/5">
        <div className="h-4 rounded" style={{ width: `${w.toFixed(2)}%`, backgroundColor: color }} />
      </div>
      <div className="w-14 font-mono">{fmt(value, 2)}</div>
    </div>
  );
}

export function EncodingFigure() {
  const [mode, setMode] = useState<EncMode>("onehot");
  const enc = useMemo(() => tableEncode(mode), [mode]);
  const dim = enc.head.length;
  const maxV = Math.max(1, ...enc.cells.flat());
  return (
    <Figure
      title="One city column, four ways to turn it into numbers"
      caption="Twelve customers. y is the answer to predict: 1 means the customer left. Switch the encoding and read the blue columns, which the model receives."
      controls={
        <Segmented
          label="Encoding"
          options={[
            { value: "onehot", label: "One-hot" },
            { value: "ordinal", label: "Ordinal codes" },
            { value: "target-naive", label: "City average of y (naive)" },
            { value: "target-oof", label: "City average of y (other folds)" },
          ]}
          value={mode}
          onChange={(v) => setMode(v as EncMode)}
        />
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-center text-xs">
          <thead>
            <tr className="text-[color:var(--muted,#6b7280)]">
              <th className="p-1 text-left">row</th>
              <th className="p-1 text-left">city</th>
              <th className="p-1">y</th>
              {enc.head.map((h) => (
                <th key={h} className="p-1 font-mono" style={{ color: C.blue }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ENC_ROWS.map((r, i) => (
              <tr key={i} className="border-t border-black/5">
                <td className="p-1 text-left text-[color:var(--muted,#6b7280)]">{i + 1}</td>
                <td className="p-1 text-left">{CITIES[r.city]}</td>
                <td className="p-1 font-mono">{r.y}</td>
                {enc.cells[i].map((v, j) => {
                  const bg = seq(Math.min(1, v / maxV) * 0.7);
                  return (
                    <td key={j} className="p-1 font-mono" style={{ backgroundColor: bg, color: textOn(bg) }}>
                      {Number.isInteger(v) ? v : fmt(v, 2)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Readouts cols={3}>
        <Readout label="Columns produced" value={`${dim}`} sub={mode === "onehot" ? "one per city" : "always 1"} />
        <Readout label="Order it invents" value={mode === "ordinal" ? "Austin < Boston < ..." : "none"} color={mode === "ordinal" ? C.red : C.green} sub={mode === "ordinal" ? "made up by the numbers" : ""} />
        <Readout label="Uses the answer y?" value={mode === "target-naive" ? "yes, own row" : mode === "target-oof" ? "other folds only" : "no"} color={mode === "target-naive" ? C.red : C.green} />
      </Readouts>
    </Figure>
  );
}

export function TargetLeakFigure() {
  const [K, setK] = useState(40);
  const r = useMemo(() => leakSim(K), [K]);
  return (
    <Figure
      title="Target encoding on a column that is pure noise"
      caption="Categories are handed out at random, so they say nothing about the answer. The bars show the correlation (link) between the new column and the answer; on test rows it should be about 0. 120 training rows, 400 test rows, averaged over 8 made-up datasets."
      controls={<Slider label="Number of categories (cardinality)" value={K} onChange={setK} min={2} max={100} step={1} hint="cardinality: one-hot would need this many columns" />}
    >
      <div className="space-y-2 py-2">
        <CorrBar label="naive: link on train" value={r.naiveTr} color={C.red} />
        <CorrBar label="naive: link on test" value={r.naiveTe} color={mix(C.red, "#ffffff", 0.5)} />
        <CorrBar label="out-of-fold: link on train" value={r.oofTr} color={C.green} />
        <CorrBar label="out-of-fold: link on test" value={r.oofTe} color={mix(C.green, "#ffffff", 0.5)} />
      </div>
      <Readouts cols={3}>
        <Readout label="Rows per category" value={fmt(120 / K, 1)} sub="fewer rows, more copying" />
        <Readout label="Naive train/test gap" value={fmt(r.naiveTr - r.naiveTe, 2)} color={r.naiveTr - r.naiveTe > 0.2 ? C.red : C.ink} sub="false link from leakage" />
        <Readout label="One-hot columns" value={`${K}`} />
      </Readouts>
    </Figure>
  );
}

// ===========================================================================
// 3. Transforms on a right-skewed feature
// ===========================================================================
type TMode = "raw" | "log" | "sqrt" | "boxcox" | "quantile";
const SKEW_X: number[] = (() => {
  const rng = mulberry32(2024);
  return Array.from({ length: 150 }, () => Math.exp(randn(rng, 10.8, 0.65)) / 1000);
})();
const SKEW_Y: number[] = (() => {
  const rng = mulberry32(77);
  return SKEW_X.map((x) => 2 * Math.log(x) + randn(rng, 0, 0.9));
})();

const boxcox = (x: number, lam: number) => (Math.abs(lam) < 1e-9 ? Math.log(x) : (x ** lam - 1) / lam);

const LAMBDA_HAT: number = (() => {
  const sumLog = sum(SKEW_X.map(Math.log));
  let best = 1;
  let bestLL = -Infinity;
  for (let l = -1; l <= 2.0001; l += 0.05) {
    const t = SKEW_X.map((x) => boxcox(x, l));
    const v = avg(t.map((q) => (q - avg(t)) ** 2));
    const ll = -0.5 * SKEW_X.length * Math.log(v) + (l - 1) * sumLog;
    if (ll > bestLL) { bestLL = ll; best = l; }
  }
  return Math.round(best * 100) / 100;
})();

function applyTransform(mode: TMode, lam: number): number[] {
  if (mode === "raw") return SKEW_X;
  if (mode === "log") return SKEW_X.map(Math.log);
  if (mode === "sqrt") return SKEW_X.map(Math.sqrt);
  if (mode === "boxcox") return SKEW_X.map((x) => boxcox(x, lam));
  const order = SKEW_X.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(SKEW_X.length).fill(0);
  order.forEach(([, i], r) => { out[i] = normalInv((r + 0.5) / SKEW_X.length); });
  return out;
}

export function TransformFigure() {
  const [mode, setMode] = useState<TMode>("raw");
  const [lam, setLam] = useState(0.5);
  const r = useMemo(() => {
    const t = applyTransform(mode, lam);
    const lo = Math.min(...t);
    const hi = Math.max(...t);
    const pad = (hi - lo) * 0.04;
    const nb = 14;
    const counts = histCounts(t, lo, hi, nb);
    const w = (hi - lo) / nb;
    const bars = counts.map((c, i) => ({ x0: lo + i * w, x1: lo + (i + 1) * w, y: c, color: C.blue, opacity: 0.8, title: `${c} rows` }));
    const fit = ols(t.map((v) => [1, v]), SKEW_Y);
    return { t, lo: lo - pad, hi: hi + pad, bars, maxC: Math.max(...counts), fit, skew: skewOf(t) };
  }, [mode, lam]);
  const yLo = Math.min(...SKEW_Y) - 0.5;
  const yHi = Math.max(...SKEW_Y) + 0.5;
  return (
    <Figure
      title="Straighten a lopsided column"
      caption="Income in thousands of dollars, with a long tail of large values. The target rises in a straight line with the log of income. Left: how many rows fall in each range. Right: the best straight line."
      controls={
        <>
          <Segmented
            label="Transform"
            options={[
              { value: "raw", label: "None" },
              { value: "log", label: "log" },
              { value: "sqrt", label: "sqrt" },
              { value: "boxcox", label: "Box-Cox" },
              { value: "quantile", label: "Quantile to normal" },
            ]}
            value={mode}
            onChange={(v) => setMode(v as TMode)}
          />
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Slider label="Box-Cox lambda (0 = log, 1 = same shape)" value={lam} onChange={setLam} min={-1} max={2} step={0.05} disabled={mode !== "boxcox"} format={(v) => fmt(v, 2)} />
            </div>
            <Button variant="secondary" size="sm" disabled={mode !== "boxcox"} onClick={() => setLam(LAMBDA_HAT)}>
              {`Use best lambda (${fmt(LAMBDA_HAT, 2)})`}
            </Button>
          </div>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Plot x={[r.lo, r.hi]} y={[0, r.maxC * 1.15]} width={420} height={260} ariaLabel="Bar chart of how many rows fall in each range after the transform" xLabel="transformed income" yLabel="rows" axes="frame">
          {(s) => <Bars s={s} data={r.bars} />}
        </Plot>
        <Plot x={[r.lo, r.hi]} y={[yLo, yHi]} width={420} height={260} ariaLabel="Dots of target against transformed income, with a straight line" xLabel="transformed income" yLabel="target" axes="frame">
          {(s) => (
            <>
              {r.t.map((v, i) => (
                <Dot s={s} key={i} x={v} y={SKEW_Y[i]} r={2.6} color={C.blue} />
              ))}
              <FnPath s={s} f={(x) => r.fit.beta[0] + r.fit.beta[1] * x} from={r.lo} to={r.hi} color={C.orange} width={2.5} />
            </>
          )}
        </Plot>
      </div>
      <Readouts cols={3}>
        <Readout label="Lopsidedness (skew)" value={fmt(r.skew, 2)} color={Math.abs(r.skew) < 0.4 ? C.green : C.red} sub="0 = both sides even" />
        <Readout label="Line's R squared" value={fmt(r.fit.r2, 3)} color={C.orange} />
        <Readout label="Best Box-Cox lambda" value={fmt(LAMBDA_HAT, 2)} sub="picked from data; near 0 = log" />
      </Readouts>
    </Figure>
  );
}

// ===========================================================================
// 4. Missing values
// ===========================================================================
type ImpMode = "drop" | "mean" | "median" | "indicator";
const IMP_N = 80;
const IMP_X: number[] = (() => {
  const rng = mulberry32(31);
  return Array.from({ length: IMP_N }, () => Math.exp(randn(rng, 10.9, 0.5)) / 1000);
})();
const IMP_Y: number[] = (() => {
  const rng = mulberry32(32);
  return IMP_X.map((x) => 0.3 * x + randn(rng, 0, 7));
})();
const IMP_U: number[] = (() => {
  const rng = mulberry32(33);
  return IMP_X.map(() => rng());
})();
const IMP_RANK: number[] = (() => {
  const order = IMP_X.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(IMP_N).fill(0);
  order.forEach(([, i], r) => { out[i] = r / (IMP_N - 1); });
  return out;
})();
const IMP_MAX = Math.max(...IMP_X) * 1.02;

export function ImputationFigure() {
  const [mode, setMode] = useState<ImpMode>("mean");
  const [frac, setFrac] = useState(0.3);
  const [mnar, setMnar] = useState(false);

  const r = useMemo(() => {
    const score = IMP_X.map((_, i) => (mnar ? 0.3 * IMP_U[i] + 0.7 * (1 - IMP_RANK[i]) : IMP_U[i]));
    const nMiss = Math.round(frac * IMP_N);
    const idx = score.map((s, i) => [s, i] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    const miss = new Array<boolean>(IMP_N).fill(false);
    idx.slice(0, nMiss).forEach((i) => { miss[i] = true; });
    const obs = IMP_X.filter((_, i) => !miss[i]);
    const fill = mode === "median" ? quantile(sorted(obs), 0.5) : avg(obs);
    const rows = IMP_X.map((x, i) => ({ x: miss[i] ? fill : x, m: miss[i] ? 1 : 0, y: IMP_Y[i], keep: !(mode === "drop" && miss[i]) })).filter((q) => q.keep);
    const col = rows.map((q) => q.x);
    const fit = mode === "indicator" ? ols(rows.map((q) => [1, q.x, q.m]), rows.map((q) => q.y)) : ols(rows.map((q) => [1, q.x]), rows.map((q) => q.y));
    const nb = 16;
    const w = IMP_MAX / nb;
    const counts = histCounts(col, 0, IMP_MAX, nb);
    const spike = mode === "drop" ? -1 : Math.min(nb - 1, Math.floor(fill / w));
    const bars = counts.map((c, i) => ({ x0: i * w, x1: (i + 1) * w, y: c, color: i === spike && nMiss > 0 ? C.red : C.blue, opacity: 0.85, title: `${c} rows` }));
    return { bars, maxC: Math.max(...counts), m: avg(col), s: sd(col), fit, nMiss, fill, rowsUsed: rows.length };
  }, [mode, frac, mnar]);

  const trueMean = avg(IMP_X);
  const trueSd = sd(IMP_X);
  return (
    <Figure
      title="What filling the gaps does to a column"
      caption="80 incomes in thousands of dollars. Some go missing and we fill them in. The dashed line is the true average. The red bar holds the fill value, where the copies pile up."
      controls={
        <>
          <Segmented
            label="What to do with gaps"
            options={[
              { value: "drop", label: "Drop rows" },
              { value: "mean", label: "Mean" },
              { value: "median", label: "Median" },
              { value: "indicator", label: "Mean + missing flag" },
            ]}
            value={mode}
            onChange={(v) => setMode(v as ImpMode)}
          />
          <ControlGrid cols={2}>
            <Slider label="Fraction missing" value={frac} onChange={setFrac} min={0} max={0.6} step={0.05} format={(v) => pct(v, 0)} />
            <Toggle label="High earners skip the question" checked={mnar} onChange={setMnar} />
          </ControlGrid>
        </>
      }
    >
      <Plot x={[0, IMP_MAX]} y={[0, r.maxC * 1.15]} width={560} height={260} ariaLabel="Bar chart of the column after the gaps are handled" xLabel="income ($k)" yLabel="rows" axes="frame">
        {(s) => (
          <>
            <Bars s={s} data={r.bars} />
            <VLine s={s} x={trueMean} color={C.ink} dash="5 4" />
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Mean" value={fmt(r.m, 1)} color={Math.abs(r.m - trueMean) > 3 ? C.red : C.green} sub={`true ${fmt(trueMean, 1)}`} />
        <Readout label="Spread (std)" value={fmt(r.s, 1)} color={r.s < trueSd * 0.9 ? C.red : C.green} sub={`true ${fmt(trueSd, 1)}`} />
        <Readout label="Fill value" value={mode === "drop" ? "n/a" : fmt(r.fill, 1)} sub={`${r.nMiss} rows filled`} />
        <Readout label="Line's R squared" value={fmt(r.fit.r2, 3)} color={C.orange} sub={`${r.rowsUsed} rows used`} />
      </Readouts>
    </Figure>
  );
}
