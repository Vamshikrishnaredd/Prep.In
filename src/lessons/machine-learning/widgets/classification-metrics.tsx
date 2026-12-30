"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Slider } from "@/components/viz/controls";
import { Bars, Dot, HLine, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { normalCdf } from "@/lib/stats";
import { mulberry32, randn } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";

/* ---------- seeded scored dataset: 100 positives, 300 negatives ---------- */

const rng = mulberry32(2024);
const NEG: number[] = Array.from({ length: 300 }, () => randn(rng, 0, 1));
const POS: number[] = Array.from({ length: 100 }, () => randn(rng, 1.7, 1));
const NP = POS.length;
const NN = NEG.length;
const PREV = NP / (NP + NN);

function counts(t: number) {
  let tp = 0;
  let fp = 0;
  for (const s of POS) if (s >= t) tp++;
  for (const s of NEG) if (s >= t) fp++;
  return { tp, fp, fn: NP - tp, tn: NN - fp };
}

function div(a: number, b: number, empty = 0) {
  return b === 0 ? empty : a / b;
}

/** Empirical ROC and PR curves, one point per distinct score threshold (descending). */
const CURVES = (() => {
  const all = [...POS, ...NEG].sort((a, b) => b - a);
  const roc: [number, number][] = [[0, 0]];
  const pr: [number, number][] = [];
  let ap = 0;
  let prevRecall = 0;
  for (const t of all) {
    const { tp, fp } = counts(t);
    const recall = tp / NP;
    const precision = tp / (tp + fp);
    roc.push([fp / NN, recall]);
    if (pr.length === 0) pr.push([0, precision]);
    pr.push([recall, precision]);
    ap += (recall - prevRecall) * precision;
    prevRecall = recall;
  }
  let auc = 0;
  for (const p of POS) for (const n of NEG) auc += p > n ? 1 : p === n ? 0.5 : 0;
  return { roc, pr, ap, auc: auc / (NP * NN) };
})();

const BIN_LO = -3.6;
const BIN_W = 0.3;
const NBINS = 30;
const HIST = (() => {
  const mk = (xs: number[], color: string) => {
    const c = new Array<number>(NBINS).fill(0);
    for (const v of xs) {
      const b = Math.floor((v - BIN_LO) / BIN_W);
      if (b >= 0 && b < NBINS) c[b]++;
    }
    return c.map((y, b) => ({ x0: BIN_LO + b * BIN_W, x1: BIN_LO + (b + 1) * BIN_W, y, color, opacity: 0.6 }));
  };
  const neg = mk(NEG, C.blue);
  const pos = mk(POS, C.orange);
  const ymax = Math.max(...neg.map((b) => b.y), ...pos.map((b) => b.y));
  return { neg, pos, ymax };
})();

function ConfusionMatrix({ tp, fp, fn, tn }: { tp: number; fp: number; fn: number; tn: number }) {
  const cell = "flex flex-col items-center justify-center rounded-lg px-3 py-3 text-center";
  const good = { backgroundColor: `${C.green}26` };
  const bad = { backgroundColor: `${C.red}26` };
  return (
    <div className="grid grid-cols-[auto_1fr_1fr] gap-1.5 text-sm" role="table" aria-label="Table of the four counts (confusion matrix)">
      <div />
      <div className="px-2 pb-1 text-center text-xs font-semibold text-neutral-500">Flagged</div>
      <div className="px-2 pb-1 text-center text-xs font-semibold text-neutral-500">Not flagged</div>
      <div className="flex items-center pr-2 text-xs font-semibold text-neutral-500">Really spam</div>
      <div className={cell} style={good}>
        <span className="text-xl font-bold tabular-nums">{tp}</span>
        <span className="text-[11px] opacity-70">TP (spam caught)</span>
      </div>
      <div className={cell} style={bad}>
        <span className="text-xl font-bold tabular-nums">{fn}</span>
        <span className="text-[11px] opacity-70">FN (spam missed)</span>
      </div>
      <div className="flex items-center pr-2 text-xs font-semibold text-neutral-500">Really good</div>
      <div className={cell} style={bad}>
        <span className="text-xl font-bold tabular-nums">{fp}</span>
        <span className="text-[11px] opacity-70">FP (false alarm)</span>
      </div>
      <div className={cell} style={good}>
        <span className="text-xl font-bold tabular-nums">{tn}</span>
        <span className="text-[11px] opacity-70">TN (left alone)</span>
      </div>
    </div>
  );
}

/* ---------- Figure 1: threshold, confusion matrix, metrics, cost ---------- */

export function ThresholdLab() {
  const [t, setT] = useState(0.9);
  const [cFN, setCFN] = useState(1);
  const [cFP, setCFP] = useState(1);

  const { tp, fp, fn, tn } = counts(t);
  const total = NP + NN;
  const acc = (tp + tn) / total;
  const prec = div(tp, tp + fp, 1);
  const rec = tp / NP;
  const f1 = div(2 * prec * rec, prec + rec);
  const fpr = fp / NN;
  const spec = tn / NN;
  const cost = cFN * fn + cFP * fp;

  const best = useMemo(() => {
    let bestT = -3;
    let bestC = Infinity;
    for (let k = 0; k <= 160; k++) {
      const th = -3 + k * 0.05;
      const c = counts(th);
      const v = cFN * c.fn + cFP * c.fp;
      if (v < bestC - 1e-9) {
        bestC = v;
        bestT = th;
      }
    }
    return { t: bestT, cost: bestC };
  }, [cFN, cFP]);

  const ymax = HIST.ymax * 1.2;

  return (
    <Figure
      title="Move the threshold"
      caption={`${NP} spam emails (orange) and ${NN} good emails (blue), each with a score. Higher means more spam-like. Drag the black line: emails on it or to its right are flagged. The green line has the lowest total cost. If nothing is flagged, precision has no value and the figure shows 100%.`}
      controls={
        <ControlGrid cols={3}>
          <Slider label="Threshold" value={t} onChange={setT} min={-3} max={5} step={0.05} format={(v) => fmt(v, 2)} />
          <Slider label="Cost of a missed spam (FN)" value={cFN} onChange={setCFN} min={1} max={20} step={1} format={(v) => `${v}x`} />
          <Slider label="Cost of a false alarm (FP)" value={cFP} onChange={setCFP} min={1} max={20} step={1} format={(v) => `${v}x`} />
        </ControlGrid>
      }
    >
      <Plot x={[BIN_LO, BIN_LO + NBINS * BIN_W]} y={[0, ymax]} ariaLabel="Bar charts of the scores of spam and good emails, with a threshold line you can drag" xLabel="score" yLabel="emails" width={640} height={260}>
        {(s) => (
          <>
            <Bars s={s} data={HIST.neg} />
            <Bars s={s} data={HIST.pos} />
            <VLine s={s} x={best.t} color={C.green} dash="4 4" />
            <VLine s={s} x={t} color={C.ink} width={2} />
            <Label s={s} x={best.t} y={ymax * 0.97} dx={4} color={C.green} size={11}>
              cheapest
            </Label>
            <DragPoint s={s} x={t} y={ymax * 0.86} lock="y" xRange={[-3, 5]} onChange={(nx) => setT(Math.round(nx * 20) / 20)} color={C.ink} r={9} label="drag" />
          </>
        )}
      </Plot>
      <div className="mt-3 flex justify-center">
        <Legend items={[{ label: "good emails", color: C.blue }, { label: "spam", color: C.orange }, { label: "threshold", color: C.ink }, { label: "lowest total cost", color: C.green, dash: true }]} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,280px)_1fr] md:items-center">
        <ConfusionMatrix tp={tp} fp={fp} fn={fn} tn={tn} />
        <Readouts cols={3}>
          <Readout label="Accuracy" value={pct(acc)} sub="(TP+TN)/all" />
          <Readout label="Precision" value={pct(prec)} sub="TP/(TP+FP)" color={C.blue} />
          <Readout label="Recall (TPR)" value={pct(rec)} sub="TP/(TP+FN)" color={C.orange} />
          <Readout label="F1" value={fmt(f1, 3)} sub="joins P and R" />
          <Readout label="FPR" value={pct(fpr)} sub="FP/(FP+TN)" />
          <Readout label="Specificity" value={pct(spec)} sub="TN/(FP+TN)" />
        </Readouts>
      </div>
      <div className="mt-4">
        <Readouts cols={3}>
          <Readout label="Total cost here" value={fmt(cost, 0)} sub={`${cFN}x${fn} + ${cFP}x${fp}`} />
          <Readout label="Best total cost" value={fmt(best.cost, 0)} sub={`at threshold ${fmt(best.t, 2)}`} color={C.green} />
          <div className="flex items-center">
            <Button variant="secondary" size="sm" onClick={() => setT(Math.round(best.t * 20) / 20)}>
              Jump to cheapest threshold
            </Button>
          </div>
        </Readouts>
      </div>
    </Figure>
  );
}

/* ---------- Figure 2: linked ROC and PR curves ---------- */

export function CurvesLab() {
  const [t, setT] = useState(0.9);
  const { tp, fp } = counts(t);
  const tpr = tp / NP;
  const fpr = fp / NN;
  const prec = div(tp, tp + fp, 1);

  return (
    <Figure
      title="One threshold, two curves"
      caption="Each point on a curve is one threshold. Move the slider: the orange dot shows where you are on both curves."
      controls={<Slider label="Threshold" value={t} onChange={setT} min={-3} max={5} step={0.05} format={(v) => fmt(v, 2)} />}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-center text-xs font-semibold text-neutral-500">ROC: TPR vs FPR</div>
          <Plot x={[0, 1]} y={[0, 1]} ariaLabel="ROC curve with a dot at the chosen threshold" xLabel="false positive rate" yLabel="true positive rate" width={420} height={330} grid>
            {(s) => (
              <>
                <Seg s={s} x1={0} y1={0} x2={1} y2={1} color={C.faint} dash="5 4" />
                <Polyline s={s} points={CURVES.roc} color={C.blue} />
                <Dot s={s} x={fpr} y={tpr} r={7} color={C.orange} title={`FPR ${fmt(fpr, 3)}, TPR ${fmt(tpr, 3)}`} />
                <Label s={s} x={0.55} y={0.2} color={C.blue} size={12}>{`AUC = ${fmt(CURVES.auc, 3)}`}</Label>
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-center text-xs font-semibold text-neutral-500">Precision-recall</div>
          <Plot x={[0, 1]} y={[0, 1.02]} ariaLabel="Precision-recall curve with a dot at the chosen threshold" xLabel="recall" yLabel="precision" width={420} height={330} grid>
            {(s) => (
              <>
                <HLine s={s} y={PREV} color={C.faint} dash="5 4" />
                <Polyline s={s} points={CURVES.pr} color={C.aqua} />
                <Dot s={s} x={tpr} y={prec} r={7} color={C.orange} title={`Recall ${fmt(tpr, 3)}, precision ${fmt(prec, 3)}`} />
                <Label s={s} x={0.05} y={PREV - 0.06} color={C.muted} size={11}>{`random guessing = ${fmt(PREV, 2)}`}</Label>
                <Label s={s} x={0.55} y={0.45} color={C.aqua} size={12}>{`AP = ${fmt(CURVES.ap, 3)}`}</Label>
              </>
            )}
          </Plot>
        </div>
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="TPR = recall" value={pct(tpr)} color={C.orange} />
          <Readout label="FPR" value={pct(fpr)} />
          <Readout label="Precision" value={pct(prec)} color={C.aqua} />
          <Readout label="ROC-AUC / AP" value={`${fmt(CURVES.auc, 3)} / ${fmt(CURVES.ap, 3)}`} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ---------- Figure 3: class imbalance (analytic binormal model) ---------- */

function imbalanceModel(prev: number, d: number, t: number) {
  const tpr = 1 - normalCdf(t - d);
  const fpr = 1 - normalCdf(t);
  const tp = prev * tpr;
  const fp = (1 - prev) * fpr;
  return { tpr, fpr, prec: div(tp, tp + fp, 1), acc: tp + (1 - prev) * (1 - fpr), fpPerTp: div(fp, tp, Infinity) };
}

export function ImbalanceLab() {
  const [logPrev, setLogPrev] = useState(-1.3);
  const [d, setD] = useState(2);
  const [t, setT] = useState(1.5);
  const prev = Math.pow(10, logPrev);

  const m = imbalanceModel(prev, d, t);
  const aucVal = normalCdf(d / Math.SQRT2);

  const curves = useMemo(() => {
    const ths: number[] = [];
    for (let k = 0; k <= 240; k++) ths.push(d + 4 - (k * (d + 8)) / 240);
    const roc: [number, number][] = ths.map((th) => [1 - normalCdf(th), 1 - normalCdf(th - d)]);
    const mkPr = (pi: number) => {
      const pts: [number, number][] = [];
      let ap = 0;
      let prevR = 0;
      for (const th of ths) {
        const r = imbalanceModel(pi, d, th);
        pts.push([r.tpr, r.prec]);
        ap += (r.tpr - prevR) * r.prec;
        prevR = r.tpr;
      }
      return { pts, ap };
    };
    return { roc, here: mkPr(prev), balanced: mkPr(0.5) };
  }, [prev, d]);

  const dumb = 1 - prev;

  return (
    <Figure
      title="The accuracy trap"
      caption="The model never changes: it scores spam and good email the same way. Only the share of spam changes. The ROC curve stays still; precision and the PR curve move."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Share of spam (prevalence)" value={logPrev} onChange={setLogPrev} min={-3} max={Math.log10(0.5)} step={0.02} format={(v) => pct(Math.pow(10, v), Math.pow(10, v) < 0.01 ? 2 : 1)} />
          <Slider label="Score gap between spam and good, d" value={d} onChange={setD} min={0.5} max={3.5} step={0.1} format={(v) => fmt(v, 1)} />
          <Slider label="Threshold" value={t} onChange={setT} min={-1} max={5} step={0.05} format={(v) => fmt(v, 2)} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Model accuracy" value={pct(m.acc, 2)} color={C.blue} />
        <Readout label="Flag-nothing accuracy" value={pct(dumb, 2)} sub={m.acc <= dumb ? "flag-nothing is as good" : "model beats it"} color={m.acc <= dumb ? C.red : C.green} />
        <Readout label="Recall / FPR" value={`${pct(m.tpr, 0)} / ${pct(m.fpr, 1)}`} />
        <Readout label="Precision" value={pct(m.prec, 1)} color={C.aqua} sub={Number.isFinite(m.fpPerTp) ? `${fmt(m.fpPerTp, 1)} false alarms per spam caught` : "no spam caught"} />
      </Readouts>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-center text-xs font-semibold text-neutral-500">{`ROC (AUC ${fmt(aucVal, 3)}, same at any share of spam)`}</div>
          <Plot x={[0, 1]} y={[0, 1]} ariaLabel="ROC curve of the model, with a dot at the threshold" xLabel="false positive rate" yLabel="true positive rate" width={420} height={320} grid>
            {(s) => (
              <>
                <Seg s={s} x1={0} y1={0} x2={1} y2={1} color={C.faint} dash="5 4" />
                <Polyline s={s} points={curves.roc} color={C.blue} />
                <Dot s={s} x={m.fpr} y={m.tpr} r={7} color={C.orange} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-center text-xs font-semibold text-neutral-500">{`PR (AP ${fmt(curves.here.ap, 3)} here vs ${fmt(curves.balanced.ap, 3)} at 50% spam)`}</div>
          <Plot x={[0, 1]} y={[0, 1.02]} ariaLabel="Precision-recall curve at the chosen share of spam, compared with half spam" xLabel="recall" yLabel="precision" width={420} height={320} grid>
            {(s) => (
              <>
                <Polyline s={s} points={curves.balanced.pts} color={C.faint} />
                <HLine s={s} y={prev} color={C.red} dash="5 4" />
                <Polyline s={s} points={curves.here.pts} color={C.aqua} />
                <Dot s={s} x={m.tpr} y={m.prec} r={7} color={C.orange} />
              </>
            )}
          </Plot>
          <div className="mt-1 flex justify-center">
            <Legend items={[{ label: "this share of spam", color: C.aqua }, { label: "half spam (50%)", color: C.faint }, { label: "random guessing", color: C.red, dash: true }]} />
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ---------- Figure 4: AUC as P(score_pos > score_neg) ---------- */

type Pair = { pi: number; ni: number };
type PairState = { n: number; wins: number; recent: Pair[] };

const STRIP_X = (v: number) => 24 + ((v + 3.6) / 9) * 552;

export function AucPairs() {
  const [st, setSt] = useState<PairState>({ n: 0, wins: 0, recent: [] });

  function draw(k: number) {
    const picks: Pair[] = [];
    for (let i = 0; i < k; i++) picks.push({ pi: Math.floor(Math.random() * NP), ni: Math.floor(Math.random() * NN) });
    let w = 0;
    for (const p of picks) {
      const a = POS[p.pi];
      const b = NEG[p.ni];
      w += a > b ? 1 : a === b ? 0.5 : 0;
    }
    setSt((prev) => ({ n: prev.n + k, wins: prev.wins + w, recent: [...picks.slice(-6).reverse(), ...prev.recent].slice(0, 6) }));
  }

  const est = st.n ? st.wins / st.n : NaN;
  const last = st.recent[0];
  const se = st.n ? Math.sqrt((CURVES.auc * (1 - CURVES.auc)) / st.n) : NaN;

  return (
    <Figure
      title="AUC: does the spam score higher?"
      caption="Press a button to pick random pairs: one spam (orange) and one good email (blue). Your share of pairs where spam scores higher gets close to the exact AUC."
      controls={
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => draw(1)}>Draw 1 pair</Button>
          <Button variant="secondary" onClick={() => draw(25)}>Draw 25</Button>
          <Button variant="secondary" onClick={() => draw(500)}>Draw 500</Button>
          <Button variant="ghost" onClick={() => setSt({ n: 0, wins: 0, recent: [] })}>Reset</Button>
        </div>
      }
    >
      <svg viewBox="0 0 600 130" className="w-full" role="img" aria-label="All scores on a number line, with the latest pair highlighted">
        <line x1={24} x2={576} y1={100} y2={100} stroke={C.grid} strokeWidth={1} />
        {NEG.map((v, i) => (
          <circle key={`n${i}`} cx={STRIP_X(v).toFixed(1)} cy={(18 + ((i * 37) % 70)).toFixed(0)} r={2.4} fill={C.blue} opacity={0.35} />
        ))}
        {POS.map((v, i) => (
          <circle key={`p${i}`} cx={STRIP_X(v).toFixed(1)} cy={(18 + ((i * 53) % 70)).toFixed(0)} r={2.4} fill={C.orange} opacity={0.5} />
        ))}
        {last && (
          <g>
            <line x1={STRIP_X(NEG[last.ni]).toFixed(1)} x2={STRIP_X(POS[last.pi]).toFixed(1)} y1={112} y2={112} stroke={POS[last.pi] > NEG[last.ni] ? C.green : C.red} strokeWidth={2.5} />
            <circle cx={STRIP_X(NEG[last.ni]).toFixed(1)} cy={112} r={7} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
            <circle cx={STRIP_X(POS[last.pi]).toFixed(1)} cy={112} r={7} fill={C.orange} stroke="#fff" strokeWidth={1.5} />
          </g>
        )}
      </svg>
      <div className="mt-2 grid gap-1 text-sm tabular-nums" aria-live="polite">
        {st.recent.length === 0 && <div className="text-neutral-500">No pairs drawn yet.</div>}
        {st.recent.map((p, i) => {
          const a = POS[p.pi];
          const b = NEG[p.ni];
          const win = a > b;
          return (
            <div key={`${st.n}-${i}`} className="flex items-center gap-2" style={{ opacity: 1 - i * 0.14 }}>
              <span style={{ color: win ? C.green : C.red }}>{win ? "spam higher" : "good higher"}</span>
              <span>{`spam ${fmt(a, 2)} ${win ? ">" : "<"} good ${fmt(b, 2)}`}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Pairs drawn" value={`${st.n}`} />
          <Readout label="Spam scored higher" value={st.n ? pct(est, 1) : "-"} color={C.orange} />
          <Readout label="Exact AUC (all 30,000 pairs)" value={fmt(CURVES.auc, 4)} color={C.blue} />
          <Readout label="Usual error so far" value={st.n ? `± ${fmt(se * 100, 1)} points` : "-"} />
        </Readouts>
      </div>
    </Figure>
  );
}
