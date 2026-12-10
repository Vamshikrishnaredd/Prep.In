"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Plot, FnPath, Dot, Rect, Label } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { fmt, pct } from "@/lib/format";
import { normalCdf, normalInv } from "@/lib/stats";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { ArchCanvas, Chip, type ArchEdge, type ArchNode } from "./_shared-b";

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/* ------------------------------------------------------------------ */
/* 1. Lifecycle map                                                    */
/* ------------------------------------------------------------------ */

type StageInfo = { title: string; say: string; fail: string; fix: string };

const INFO: Record<string, StageInfo> = {
  src: {
    title: "Data sources and labels",
    say: "Name the sources (impression and click logs, user and item tables), their volume, who owns them, and above all define the label and when it arrives. A click label arrives in seconds; a fraud chargeback takes 30 to 90 days.",
    fail: "Label leakage and immature labels. A column that only exists after the outcome sneaks into the features, or you train on a window whose labels have not matured yet, so recent negatives are really just unlabeled positives.",
    fix: "Write down the prediction time, only allow data available at that instant, and exclude windows younger than the label delay.",
  },
  feat: {
    title: "Feature pipeline",
    say: "Compute each feature once from a single definition. Streaming jobs for fresh aggregates (clicks in the last 10 minutes), batch jobs for heavy history (30-day spend). Joins must be point-in-time correct.",
    fail: "Training/serving skew. The offline SQL and the online code path disagree on null handling, time zones, rounding or windows, so the model sees a different distribution in production than in training.",
    fix: "Share one feature definition between both paths, and log the features exactly as served so you can diff them against the offline values.",
  },
  fs: {
    title: "Feature store (offline + online)",
    say: "The offline store (warehouse, Parquet) holds history for training with as-of joins. The online store (a key-value store such as Redis) serves the latest value in a few milliseconds. The same definition is materialised into both.",
    fail: "Stale or missing online features. The stream lags, a backfill silently stopped, or a TTL expired, so serving falls back to defaults while the model still returns confident scores.",
    fix: "Alert on feature freshness and null rate, and make the default value an explicit, monitored choice.",
  },
  train: {
    title: "Training pipeline",
    say: "A reproducible job: versioned data snapshot, code and hyperparameters; a time-based split; a simple baseline to beat; a schedule or a drift trigger for retraining.",
    fail: "A random split on time-ordered data lets the model peek at the future. The offline metric looks wonderful, then collapses on live traffic.",
    fix: "Split by time (train on the past, validate on the next period) and keep a final untouched holdout.",
  },
  reg: {
    title: "Model registry",
    say: "Every model is versioned with its metrics, the data and code that produced it, and its feature schema. Promotion needs passing gates, and rollback to the previous version takes seconds.",
    fail: "Schema mismatch. The new model expects a feature the serving path does not yet produce, or a different encoding, and it fails or silently degrades after deploy.",
    fix: "Store the feature schema with the model and validate it in CI and again at load time.",
  },
  serve: {
    title: "Serving",
    say: "Pick batch or real-time from the product need. Batch scoring is cheap and simple but stale. Real-time reacts to the current session but needs a latency budget (p99, not average) and an online feature path.",
    fail: "Latency blowups. The p99 is dominated by feature fetches and fan-out, not by the model itself, and timeouts silently trigger a fallback that nobody monitors.",
    fix: "Budget every hop, cache, batch requests, and monitor the fallback rate as a first-class metric.",
  },
  out: {
    title: "Consumers",
    say: "Say who uses the prediction and what happens when the model is unavailable: a default ranking, a rules-based fallback, a cached score. The product must degrade gracefully.",
    fail: "No fallback path, so a model outage becomes a product outage.",
    fix: "Always ship a dumb fallback and test it.",
  },
  mon: {
    title: "Monitoring",
    say: "Three layers: system health (latency, errors), data health (feature drift, nulls, freshness) and model health (the metric once labels arrive, plus proxy metrics while they are delayed).",
    fail: "Only watching infrastructure. The service is green while the input distribution moved and the model quietly lost accuracy for weeks.",
    fix: "Monitor input drift and prediction drift as early warnings, and compute the true metric as labels mature.",
  },
  loop: {
    title: "Feedback loop",
    say: "Served predictions plus the outcomes that follow become tomorrow's training data. Log the features as served, the prediction, the model version and the later label.",
    fail: "Selection bias and feedback loops. The model only gets labels for the items it chose to show, so it keeps reinforcing its own picks.",
    fix: "Reserve a small exploration or random-holdout slice, and use position-aware or counterfactual training.",
  },
};

const BASE_NODES: Record<string, { x: number; y: number; label: string; sub: string; kind: ArchNode["kind"]; color: string }> = {
  src: { x: 65, y: 55, label: "Data sources", sub: "logs, tables", kind: "db", color: C.blue },
  feat: { x: 210, y: 55, label: "Feature pipeline", sub: "stream + batch", kind: "worker", color: C.aqua },
  fs: { x: 355, y: 55, label: "Feature store", sub: "offline + online", kind: "store", color: C.green },
  train: { x: 500, y: 55, label: "Training", sub: "time-based split", kind: "worker", color: C.orange },
  reg: { x: 645, y: 55, label: "Model registry", sub: "versions, gates", kind: "store", color: C.violet },
  mon: { x: 210, y: 215, label: "Monitoring", sub: "drift, metrics", kind: "monitor", color: C.magenta },
  serve: { x: 500, y: 215, label: "Serving", sub: "", kind: "model", color: C.red },
  out: { x: 645, y: 215, label: "", sub: "", kind: "client", color: C.blue },
};

export function LifecycleMap() {
  const [mode, setMode] = useState<"rt" | "batch">("rt");
  const [sel, setSel] = useState("fs");
  const [modelMs, setModelMs] = useState(35);
  const [sla, setSla] = useState("100");
  const [cadence, setCadence] = useState(6);

  const rt = mode === "rt";
  const nodes: ArchNode[] = Object.entries(BASE_NODES).map(([id, n]) => {
    let label = n.label;
    let sub = n.sub;
    let kind = n.kind;
    if (id === "serve") {
      label = rt ? "Online serving" : "Batch scorer";
      sub = rt ? "p99 budget" : `every ${cadence} h`;
    }
    if (id === "out") {
      label = rt ? "App / user" : "Score table";
      sub = rt ? "request" : "precomputed";
      kind = rt ? "client" : "db";
    }
    const picked = sel === id;
    return { id, x: n.x, y: n.y, label, sub, kind, color: n.color, tone: picked ? "active" : "normal" };
  });

  const edges: ArchEdge[] = [
    { from: "src", to: "feat" },
    { from: "feat", to: "fs", label: "materialise" },
    { from: "fs", to: "train", label: "offline", color: C.orange },
    { from: "train", to: "reg" },
    { from: "reg", to: "serve", label: "load model", curve: 0 },
    { from: "fs", to: "serve", label: rt ? "online lookup" : "bulk read", dashed: true, color: C.green },
    rt ? { from: "out", to: "serve", label: "request", both: true } : { from: "serve", to: "out", label: "write scores" },
    { from: "serve", to: "mon", label: "logs", color: C.magenta },
    { from: "mon", to: "src", label: "labels, retrain", curve: -70, id: "loop", color: C.magenta, dashed: true, tone: sel === "loop" ? "active" : "normal" },
  ];

  const info = INFO[sel] ?? INFO.src;

  const slaN = Number(sla);
  const fixed = [
    { name: "Network + gateway", ms: 12, color: C.blue },
    { name: "Online feature fetch (p99)", ms: 18, color: C.green },
    { name: "Model inference", ms: modelMs, color: C.red },
    { name: "Post-process + rules", ms: 10, color: C.violet },
  ];
  const total = fixed.reduce((a, b) => a + b.ms, 0);
  const scale = Math.max(slaN, total) * 1.05;
  const avgStale = cadence / 2 + 1;
  const worstStale = cadence + 1;

  return (
    <Figure
      title="ML lifecycle map: a feed-ranking model"
      caption="Click any box (or the dashed feedback arrow) to see what to say about it and how it usually breaks. Flip batch / real-time to change the serving path and its budget."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Serving mode"
            value={mode}
            onChange={(v) => setMode(v as "rt" | "batch")}
            options={[
              { value: "rt", label: "Real-time" },
              { value: "batch", label: "Batch" },
            ]}
          />
          {rt ? (
            <Segmented
              label="p99 SLA (ms)"
              value={sla}
              onChange={setSla}
              options={[
                { value: "50", label: "50" },
                { value: "100", label: "100" },
                { value: "200", label: "200" },
              ]}
            />
          ) : (
            <Slider label="Scoring cadence (hours)" value={cadence} onChange={setCadence} min={1} max={24} step={1} format={(v) => `${v} h`} />
          )}
          {rt ? <Slider label="Model inference time" value={modelMs} onChange={setModelMs} min={5} max={90} step={1} format={(v) => `${v} ms`} /> : null}
        </ControlGrid>
      }
    >
      <ArchCanvas
        width={720}
        height={290}
        nodes={nodes}
        edges={edges}
        ariaLabel="ML lifecycle architecture: sources, feature pipeline, feature store, training, registry, serving, monitoring and a feedback loop"
        onNodeClick={(id) => setSel(id)}
        onEdgeClick={(e) => {
          if (e.id === "loop") setSel("loop");
        }}
      />

      <div className="mt-3 rounded-lg border border-zinc-200 p-3 text-sm leading-relaxed">
        <div className="mb-1 flex items-center gap-2 font-semibold">
          {info.title}
          <Chip color={C.green}>say this</Chip>
        </div>
        <p>{info.say}</p>
        <p className="mt-2">
          <Chip color={C.red}>fails by</Chip> {info.fail}
        </p>
        <p className="mt-2">
          <Chip color={C.blue}>fix</Chip> {info.fix}
        </p>
      </div>

      {rt ? (
        <div className="mt-3">
          <div className="mb-1 text-xs font-medium text-zinc-600">Real-time latency budget (p99), SLA {slaN} ms</div>
          <div className="relative h-7 w-full overflow-hidden rounded bg-zinc-100">
            <div className="flex h-full" style={{ width: `${((total / scale) * 100).toFixed(2)}%` }}>
              {fixed.map((f) => (
                <div key={f.name} title={`${f.name}: ${f.ms} ms`} style={{ width: `${((f.ms / total) * 100).toFixed(2)}%`, backgroundColor: f.color }} />
              ))}
            </div>
            <div className="absolute top-0 h-full w-0.5 bg-zinc-900" style={{ left: `${((slaN / scale) * 100).toFixed(2)}%` }} />
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
            {fixed.map((f) => (
              <span key={f.name}>
                <span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: f.color }} />
                {f.name} {f.ms} ms
              </span>
            ))}
          </div>
          <Readouts cols={3}>
            <Readout label="Total" value={`${total} ms`} color={total <= slaN ? C.green : C.red} />
            <Readout label="Headroom" value={`${slaN - total} ms`} color={slaN - total >= 0 ? C.green : C.red} sub={total <= slaN ? "within SLA" : "SLA broken"} />
            <Readout label="Feature freshness" value="seconds" sub="stream to online store" />
          </Readouts>
        </div>
      ) : (
        <Readouts cols={3}>
          <Readout label="Avg prediction age" value={`${fmt(avgStale, 1)} h`} sub="half a cadence + 1 h job" color={C.orange} />
          <Readout label="Worst prediction age" value={`${fmt(worstStale, 0)} h`} color={C.red} />
          <Readout label="Request latency" value="~5 ms" sub="a table lookup" color={C.green} />
        </Readouts>
      )}
      <Narration>
        {rt
          ? "Real-time scoring can use what the user did a second ago, at the price of an online feature path and a strict p99 budget. Tune the model time and watch the headroom."
          : "Batch scoring is cheap and robust, but a brand-new user has no score and every prediction is up to a full cadence old. Shorten the cadence to buy freshness with compute."}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Two-stage recommender funnel                                     */
/* ------------------------------------------------------------------ */

const CATALOG = 10_000_000;
const RANKERS: Record<string, { label: string; perItem: number; quality: number }> = {
  gbdt: { label: "GBDT", perItem: 0.008, quality: 0.86 },
  dnn: { label: "Deep net", perItem: 0.03, quality: 0.93 },
  big: { label: "Transformer", perItem: 0.12, quality: 0.96 },
};

function fmtCount(n: number) {
  if (n >= 1_000_000) return `${fmt(n / 1_000_000, 0)}M`;
  if (n >= 1000) return `${fmt(n / 1000, n % 1000 === 0 ? 0 : 1)}K`;
  return `${n}`;
}

export function TwoStageFunnel() {
  const [k1, setK1] = useState(1000);
  const [k2, setK2] = useState(200);
  const [k3, setK3] = useState(20);
  const [ranker, setRanker] = useState("dnn");
  const [sla, setSla] = useState(120);

  const n2 = Math.min(k2, k1);
  const n3 = Math.min(k3, n2);
  const rk = RANKERS[ranker];
  const lat = [
    { name: "Network + glue", ms: 10, color: C.muted },
    { name: "Candidate generation", ms: 8 + 0.004 * k1, color: C.blue },
    { name: "Ranking", ms: 6 + rk.perItem * k1, color: C.orange },
    { name: "Re-ranking", ms: 3 + 0.0006 * n2 * n3, color: C.violet },
  ];
  const total = lat.reduce((a, b) => a + b.ms, 0);
  const recall = 1 - Math.exp(-k1 / 700);
  const keep = 1 - Math.exp(-n2 / 25);
  const quality = recall * rk.quality * keep;
  const scale = Math.max(total, sla) * 1.05;
  const ok = total <= sla;

  const stages = [
    { name: "Catalog", count: CATALOG, note: "all items", color: C.faint },
    { name: "Candidate generation", count: k1, note: "ANN + co-visitation + popularity", color: C.blue },
    { name: "Ranking", count: n2, note: `${rk.label} scores ${fmtCount(k1)} items`, color: C.orange },
    { name: "Re-ranking", count: n3, note: "diversity, freshness, business rules", color: C.violet },
  ];
  const logSpan = Math.log10(CATALOG);

  return (
    <Figure
      title="Two-stage recommender funnel under an SLA"
      caption="Each stage trades candidates for cost. Tune the funnel so the total stays under the SLA, then see what that does to a toy quality proxy."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Candidates retrieved (K1)" value={k1} onChange={setK1} min={100} max={5000} step={100} format={(v) => fmtCount(v)} />
          <Slider label="Kept after ranking (K2)" value={k2} onChange={setK2} min={20} max={500} step={10} format={(v) => `${v}`} />
          <Slider label="Final slate (K3)" value={k3} onChange={setK3} min={5} max={50} step={1} format={(v) => `${v}`} />
          <Slider label="Latency SLA" value={sla} onChange={setSla} min={60} max={300} step={10} format={(v) => `${v} ms`} />
          <Segmented
            label="Ranking model"
            value={ranker}
            onChange={setRanker}
            options={Object.entries(RANKERS).map(([value, v]) => ({ value, label: v.label }))}
          />
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        {stages.map((s) => {
          const w = Math.max(3, (Math.log10(Math.max(s.count, 1)) / logSpan) * 100);
          return (
            <div key={s.name}>
              <div className="flex items-baseline justify-between text-xs text-zinc-600">
                <span className="font-medium text-zinc-800">{s.name}</span>
                <span>{s.note}</span>
              </div>
              <div className="h-6 w-full rounded bg-zinc-100">
                <div className="flex h-full items-center rounded px-2 text-xs font-semibold text-white" style={{ width: `${w.toFixed(2)}%`, backgroundColor: s.color }}>
                  {fmtCount(s.count)}
                </div>
              </div>
            </div>
          );
        })}
        <div className="text-[11px] text-zinc-500">Bar widths are on a log scale, because the funnel shrinks by about five orders of magnitude.</div>
      </div>

      <div className="mt-4">
        <div className="mb-1 text-xs font-medium text-zinc-600">Latency per stage vs the {sla} ms SLA</div>
        <div className="relative h-7 w-full overflow-hidden rounded bg-zinc-100">
          <div className="flex h-full" style={{ width: `${((total / scale) * 100).toFixed(2)}%` }}>
            {lat.map((l) => (
              <div key={l.name} title={`${l.name}: ${fmt(l.ms, 1)} ms`} style={{ width: `${((l.ms / total) * 100).toFixed(2)}%`, backgroundColor: l.color }} />
            ))}
          </div>
          <div className="absolute top-0 h-full w-0.5 bg-zinc-900" style={{ left: `${((sla / scale) * 100).toFixed(2)}%` }} />
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
          {lat.map((l) => (
            <span key={l.name}>
              <span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: l.color }} />
              {l.name} {fmt(l.ms, 1)} ms
            </span>
          ))}
        </div>
      </div>

      <Readouts cols={4}>
        <Readout label="Total latency" value={`${fmt(total, 0)} ms`} color={ok ? C.green : C.red} sub={ok ? "under SLA" : `${fmt(total - sla, 0)} ms over`} />
        <Readout label="Generator recall" value={pct(recall, 0)} sub="share of good items retrieved" />
        <Readout label="Quality proxy" value={fmt(quality, 2)} color={C.blue} sub="recall x ranker x coverage" />
        <Readout label="Items scored" value={fmtCount(k1)} sub={`${fmt(rk.perItem * 1000, 0)} us per item`} />
      </Readouts>
      <Narration>
        {ok
          ? "You fit the SLA. Now try spending the slack: a bigger K1 raises recall, a heavier ranker raises precision, and each one eats milliseconds."
          : "Over budget. The ranker dominates because it touches every candidate. Cut K1, switch to a lighter ranker, or move cost into a cheaper first-pass model."}{" "}
        The quality number is a toy proxy with diminishing returns, not a measured result.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Drift monitor with PSI                                           */
/* ------------------------------------------------------------------ */

const NB = 10;
const CUTS = Array.from({ length: NB - 1 }, (_, k) => normalInv((k + 1) / NB));
const EPS = 1e-4;

function binProbs(shift: number, scale: number): number[] {
  const cdf = (x: number) => normalCdf(x, shift, scale);
  const out: number[] = [];
  for (let i = 0; i < NB; i++) {
    const lo = i === 0 ? 0 : cdf(CUTS[i - 1]);
    const hi = i === NB - 1 ? 1 : cdf(CUTS[i]);
    out.push(Math.max(hi - lo, EPS));
  }
  return out;
}

const aucOf = (psi: number) => 0.7 + 0.15 * Math.exp(-Math.pow(psi / 0.35, 1.5));

export function DriftMonitor() {
  const [shift, setShift] = useState(0.4);
  const [scale, setScale] = useState(1.1);

  const d = useMemo(() => {
    const live = binProbs(shift, scale);
    const exp = 1 / NB;
    const contrib = live.map((a) => (a - exp) * Math.log(a / exp));
    const psi = contrib.reduce((a, b) => a + b, 0);
    return { live, contrib, psi };
  }, [shift, scale]);

  const status = d.psi < 0.1 ? { t: "Stable", c: C.green } : d.psi < 0.25 ? { t: "Watch", c: C.orange } : { t: "Act: investigate / retrain", c: C.red };
  const maxP = Math.max(0.2, ...d.live) * 1.1;
  const W = 560;
  const H = 190;
  const padL = 34;
  const padB = 22;
  const padT = 8;
  const bw = (W - padL - 8) / NB;
  const yOf = (p: number) => r3(H - padB - (p / maxP) * (H - padB - padT));
  const maxC = Math.max(...d.contrib, 0.02);

  return (
    <Figure
      title="Data drift: training vs live, scored with PSI"
      caption="Bins are the deciles of the training distribution, so training puts exactly 10% in each. PSI sums (live% - train%) x ln(live% / train%) over the bins."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Mean shift (training std units)" value={shift} onChange={setShift} min={-2} max={2} step={0.05} format={(v) => fmt(v, 2)} />
            <Slider label="Spread (live std / training std)" value={scale} onChange={setScale} min={0.5} max={2} step={0.05} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => { setShift(0); setScale(1); }}>No drift</Button>
            <Button size="sm" variant="secondary" onClick={() => { setShift(0.5); setScale(1); }}>Seasonal shift</Button>
            <Button size="sm" variant="secondary" onClick={() => { setShift(0); setScale(1.8); }}>Upstream bug (variance blowup)</Button>
          </div>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Paired bars of training and live bin proportions" className="block h-auto w-full">
        <line x1={padL} x2={W - 8} y1={yOf(0.1)} y2={yOf(0.1)} stroke={C.grid} strokeDasharray="4 3" />
        <text x={padL - 4} y={yOf(0.1) + 3} textAnchor="end" fontSize="10" fill={C.muted}>10%</text>
        <text x={padL - 4} y={yOf(0) + 3} textAnchor="end" fontSize="10" fill={C.muted}>0</text>
        {d.live.map((a, i) => {
          const x0 = r3(padL + i * bw + bw * 0.1);
          const w = r3(bw * 0.38);
          return (
            <g key={i}>
              <rect x={x0} y={yOf(0.1)} width={w} height={r3(yOf(0) - yOf(0.1))} fill={C.blue} opacity={0.85}>
                <title>{`Bin ${i + 1} training: 10.0%`}</title>
              </rect>
              <rect x={r3(x0 + w + 2)} y={yOf(a)} width={w} height={r3(yOf(0) - yOf(a))} fill={C.orange} opacity={0.9}>
                <title>{`Bin ${i + 1} live: ${(a * 100).toFixed(1)}%`}</title>
              </rect>
              <text x={r3(padL + i * bw + bw / 2)} y={H - 8} textAnchor="middle" fontSize="10" fill={C.muted}>{i + 1}</text>
              <rect x={r3(padL + i * bw + bw * 0.1)} y={H - padB + 2} width={r3(bw * 0.8 * (Math.max(d.contrib[i], 0) / maxC))} height={2} fill={C.red} />
            </g>
          );
        })}
      </svg>
      <div className="mb-1 flex gap-4 text-xs text-zinc-600">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: C.blue }} />training</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: C.orange }} />live</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: C.red }} />red underline: that bin&apos;s PSI contribution</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-center text-xs tabular-nums">
          <thead>
            <tr className="text-zinc-500">
              <th className="px-1 text-left font-medium">Bin</th>
              {d.live.map((_, i) => <th key={i} className="px-1 font-medium">{i + 1}</th>)}
              <th className="px-1 font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-1 text-left text-zinc-500">Live %</td>
              {d.live.map((a, i) => <td key={i} className="px-1">{fmt(a * 100, 1)}</td>)}
              <td className="px-1">100</td>
            </tr>
            <tr>
              <td className="px-1 text-left text-zinc-500">PSI part</td>
              {d.contrib.map((c, i) => <td key={i} className="px-1" style={{ color: c > 0.03 ? C.red : undefined }}>{fmt(c, 3)}</td>)}
              <td className="px-1 font-semibold" style={{ color: status.c }}>{fmt(d.psi, 3)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Readouts cols={3}>
        <Readout label="PSI" value={fmt(d.psi, 3)} color={status.c} sub="< 0.1 stable, 0.1 to 0.25 watch, > 0.25 act" />
        <Readout label="Status" value={status.t} color={status.c} />
        <Readout label="Model AUC (illustrative)" value={fmt(aucOf(d.psi), 3)} color={C.blue} sub="metric decay if this feature matters" />
      </Readouts>

      <div className="mt-3">
        <Plot x={[0, 0.6]} y={[0.68, 0.88]} height={220} ariaLabel="Illustrative model AUC decaying as PSI grows" xLabel="PSI of the feature" yLabel="AUC" axes="frame" grid>
          {(s) => (
            <>
              <Rect s={s} x0={0} y0={0.68} x1={0.1} y1={0.88} fill={C.green} opacity={0.1} />
              <Rect s={s} x0={0.1} y0={0.68} x1={0.25} y1={0.88} fill={C.orange} opacity={0.12} />
              <Rect s={s} x0={0.25} y0={0.68} x1={0.6} y1={0.88} fill={C.red} opacity={0.1} />
              <FnPath s={s} f={aucOf} from={0} to={0.6} color={C.blue} width={2.5} />
              <Dot s={s} x={Math.min(d.psi, 0.6)} y={aucOf(Math.min(d.psi, 0.6))} r={6} color={status.c} />
              <Label s={s} x={0.05} y={0.875} anchor="middle" size={11}>stable</Label>
              <Label s={s} x={0.175} y={0.875} anchor="middle" size={11}>watch</Label>
              <Label s={s} x={0.425} y={0.875} anchor="middle" size={11}>act</Label>
            </>
          )}
        </Plot>
      </div>
      <Narration>
        PSI is a smoke alarm, not a verdict. A big PSI on a feature the model barely uses may cost nothing, and a small one on the top feature may hurt. The AUC curve here is a made-up shape to show the idea: confirm with the real metric once labels arrive.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Offline vs online evaluation + rollout                           */
/* ------------------------------------------------------------------ */

const ROLLOUT = [
  { name: "Shadow", traffic: 0, say: "The new model scores live requests but nobody sees the output. Compare its predictions and latency with production's, and catch crashes, schema bugs and skew at zero user risk.", gate: "No errors, latency within budget, prediction distribution sane vs the champion." },
  { name: "Canary 1%", traffic: 1, say: "A real but tiny slice of users sees it. You are checking guardrail metrics (errors, latency, complaints), not trying to detect a lift yet.", gate: "Guardrails flat. Auto-rollback wired to a single switch." },
  { name: "A/B 10 to 50%", traffic: 50, say: "A randomised experiment sized in advance for the effect you care about. Run it for whole weekly cycles and look at the primary metric once, at the planned end.", gate: "Primary metric significant and positive, guardrails not hurt, no sample-ratio mismatch." },
  { name: "Ramp to 100%", traffic: 100, say: "Promote gradually while watching dashboards. Keep a small holdout on the old model for a while to measure long-term effects.", gate: "Stable at each ramp step; the previous version stays loadable." },
  { name: "Post-launch", traffic: 100, say: "Monitoring takes over: drift, freshness, the delayed true metric. Schedule retraining and re-run the comparison against the long-term holdout.", gate: "Alerts have owners and runbooks." },
];

export function OfflineOnline() {
  const [gain, setGain] = useState(0.01);
  const [lat, setLat] = useState(0);
  const [leak, setLeak] = useState(false);
  const [users, setUsers] = useState(100);
  const [seed, setSeed] = useState(7);
  const st = useStepper(ROLLOUT.length);

  const res = useMemo(() => {
    const p0 = 0.05;
    const n = users * 1000;
    const offline = 0.78 + gain + (leak ? 0.04 : 0);
    const rel = 1.5 * gain - 0.0002 * lat;
    const trueDelta = p0 * rel;
    const se = Math.sqrt((2 * p0 * (1 - p0)) / n);
    const z = randn(mulberry32(seed));
    const obs = trueDelta + z * se;
    const zStat = obs / se;
    const p = 2 * (1 - normalCdf(Math.abs(zStat)));
    return { p0, n, offline, rel, obs, se, p, lo: obs - 1.96 * se, hi: obs + 1.96 * se, mde: (2.8 * se) / p0 };
  }, [gain, lat, leak, users, seed]);

  const sig = res.p < 0.05;
  const verdict = sig ? (res.obs > 0 ? { t: "Ship: significant lift", c: C.green } : { t: "Harm: roll back", c: C.red }) : { t: "Inconclusive", c: C.orange };
  const cur = ROLLOUT[st.i];

  return (
    <Figure
      title="Offline AUC vs the A/B test, then the rollout ladder"
      caption="Offline metrics screen candidates; only the online experiment decides. Try a leaky feature, a slow model, or a small test, and re-run the experiment to see sampling noise."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="True offline AUC gain" value={gain} onChange={setGain} min={0} max={0.05} step={0.005} format={(v) => `+${fmt(v, 3)}`} />
            <Slider label="Extra serving latency" value={lat} onChange={setLat} min={0} max={200} step={10} format={(v) => `${v} ms`} />
            <Slider label="Users per arm (thousands)" value={users} onChange={setUsers} min={10} max={1000} step={10} format={(v) => `${v}K`} />
            <div className="flex items-end gap-2">
              <Button size="sm" variant={leak ? "primary" : "secondary"} onClick={() => setLeak((v) => !v)}>
                {leak ? "Leakage: ON (+0.04 fake AUC)" : "Leakage: off"}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setSeed(newSeed())}>Re-run experiment</Button>
            </div>
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Offline AUC" value={fmt(res.offline, 3)} color={C.blue} sub={`baseline 0.780${leak ? ", inflated by leakage" : ""}`} />
        <Readout label="Observed CTR lift" value={`${res.obs >= 0 ? "+" : ""}${fmt((res.obs / res.p0) * 100, 2)}%`} color={verdict.c} sub={`95% CI ${fmt((res.lo / res.p0) * 100, 2)}% to ${fmt((res.hi / res.p0) * 100, 2)}%`} />
        <Readout label="p-value" value={res.p < 0.001 ? "< 0.001" : fmt(res.p, 3)} color={verdict.c} sub={verdict.t} />
        <Readout label="Min detectable lift" value={`${fmt(res.mde * 100, 2)}%`} sub="80% power, relative" />
      </Readouts>

      <div className="mt-3 text-xs text-zinc-600">
        True relative effect on CTR: <span className="font-semibold" style={{ color: res.rel >= 0 ? C.green : C.red }}>{`${res.rel >= 0 ? "+" : ""}${fmt(res.rel * 100, 2)}%`}</span> (about +1.5% per 0.01 AUC, minus 0.02% per ms of latency). The experiment sees that plus noise.
      </div>

      <div className="mt-4 rounded-lg border border-zinc-200 p-3">
        <div className="mb-2 flex flex-wrap gap-2">
          {ROLLOUT.map((s, i) => (
            <button
              key={s.name}
              type="button"
              onClick={() => st.set(i)}
              className="rounded-full border px-3 py-1 text-xs font-medium"
              style={{ borderColor: i === st.i ? C.blue : C.grid, backgroundColor: i === st.i ? C.blue : "transparent", color: i === st.i ? "#fff" : C.text }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="mb-2 h-3 w-full overflow-hidden rounded bg-zinc-100">
          <div className="h-full rounded" style={{ width: `${Math.max(cur.traffic, 1)}%`, backgroundColor: cur.traffic === 0 ? C.faint : C.green }} />
        </div>
        <div className="text-xs text-zinc-500">User traffic on the new model: {cur.traffic}% {cur.traffic === 0 ? "(shadow: scored, never shown)" : ""}</div>
        <p className="mt-2 text-sm leading-relaxed">{cur.say}</p>
        <p className="mt-1 text-sm"><Chip color={C.green}>gate</Chip> {cur.gate}</p>
        <div className="mt-2"><StepControls stepper={st} /></div>
      </div>
      <Narration>
        {leak
          ? "Leakage made the offline AUC jump but the true effect did not move. This is exactly why offline wins that are too good to be true need an A/B test, and why you audit features first."
          : lat > 0
            ? "A better model that is slower can still lose online: latency has a direct cost. Offline metrics cannot see that."
            : "Drag the users per arm down: the same true lift becomes undetectable, so size the test before you run it."}
      </Narration>
    </Figure>
  );
}
