"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { Arrow, Dot, Label, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { Heatmap } from "@/components/viz/matrix";
import { C, diverging, mix, seq } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { TokenChip, VectorCells, cosine } from "./_shared-b";

/* ------------------------------------------------------------------ */
/* Data + algorithms (pure, seeded)                                    */
/* ------------------------------------------------------------------ */
// @core-start
const AX = ["human", "royal", "female", "young", "animal", "place", "capital", "verb", "past", "ing", "semx", "semy"] as const;
type Ax = (typeof AX)[number];
type Group = "person" | "animal" | "country" | "capital" | "verb" | "past" | "ing";
type Metric = "cosine" | "euclid";

/** Fixed 12-D -> 2-D linear map used only for drawing (arithmetic survives it exactly). */
const PROJ: readonly (readonly [number, number])[] = [
  [-6.5, 3.5], [0, 3.2], [3.2, 0], [1.2, -2.4], [-6.5, -4.5], [5.5, 5], [0, -3.6], [3.5, -6.2], [3.2, 0], [0, -2.2], [1, 0], [0, 1],
];

function unit(v: readonly number[]): number[] {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
}
function dist(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) * (a[i] - b[i]);
  return Math.sqrt(s);
}
function project(v: readonly number[]): [number, number] {
  let x = 0;
  let y = 0;
  for (let i = 0; i < v.length; i++) {
    x += v[i] * PROJ[i][0];
    y += v[i] * PROJ[i][1];
  }
  return [x, y];
}

function buildMap() {
  const rng = mulberry32(7);
  const words: string[] = [];
  const group: Record<string, Group> = {};
  const emb: Record<string, number[]> = {};
  const add = (name: string, g: Group, f: Partial<Record<Ax, number>>) => {
    words.push(name);
    group[name] = g;
    emb[name] = AX.map((a) => (f[a] ?? 0) + randn(rng, 0, 0.08));
  };
  add("man", "person", { human: 1 });
  add("woman", "person", { human: 1, female: 1 });
  add("king", "person", { human: 1, royal: 1 });
  add("queen", "person", { human: 1, royal: 1, female: 1 });
  add("boy", "person", { human: 1, young: 1 });
  add("girl", "person", { human: 1, young: 1, female: 1 });
  add("prince", "person", { human: 1, royal: 1, young: 1 });
  add("princess", "person", { human: 1, royal: 1, young: 1, female: 1 });
  const animals: [string, string, number, number][] = [["dog", "puppy", 1.0, 0.3], ["cat", "kitten", -1.0, -0.6]];
  for (const [a, y, sx, sy] of animals) {
    add(a, "animal", { animal: 1, semx: sx, semy: sy });
    add(y, "animal", { animal: 1, young: 1, semx: sx, semy: sy });
  }
  const countries: [string, string, number, number][] = [
    ["france", "paris", -1.2, 0.8], ["germany", "berlin", 0, 1.6], ["italy", "rome", -0.4, -0.8],
    ["spain", "madrid", -1.8, -0.4], ["japan", "tokyo", 1.8, 0.6], ["china", "beijing", 1.4, -0.9],
  ];
  for (const [c, cap, sx, sy] of countries) {
    add(c, "country", { place: 1, semx: sx, semy: sy });
    add(cap, "capital", { place: 1, capital: 1, semx: sx, semy: sy });
  }
  const verbs: [string, string, string, number, number][] = [
    ["walk", "walked", "walking", 1.2, 0.4], ["run", "ran", "running", 0.4, 1.4],
    ["swim", "swam", "swimming", -0.9, 1.0], ["eat", "ate", "eating", -1.2, -0.8],
  ];
  for (const [b, p, g, sx, sy] of verbs) {
    add(b, "verb", { verb: 1, semx: sx, semy: sy });
    add(p, "past", { verb: 1, past: 1, semx: sx, semy: sy });
    add(g, "ing", { verb: 1, ing: 1, semx: sx, semy: sy });
  }
  return { words, group, emb };
}
const MAP = buildMap();

function nearest(q: readonly number[], metric: Metric, exclude: readonly string[], n: number, normalize = false) {
  const qq = normalize ? unit(q) : q;
  const rows = MAP.words
    .filter((w) => !exclude.includes(w))
    .map((w) => {
      const v = normalize ? unit(MAP.emb[w]) : MAP.emb[w];
      return { w, cos: cosineLocal(qq, v), dist: dist(qq, v) };
    });
  rows.sort(metric === "cosine" ? (a, b) => b.cos - a.cos : (a, b) => a.dist - b.dist);
  return rows.slice(0, n);
}
function cosineLocal(a: readonly number[], b: readonly number[]): number {
  let d = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    d += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? d / Math.sqrt(na * nb) : 0;
}

/* ---- toy corpus + skip-gram with negative sampling ---- */
const ANIMALS = ["cat", "dog", "kitten", "puppy"];
const VEHICLES = ["car", "truck", "bus", "van"];
const A_TPL = ["the X is soft and furry", "a small X sleeps at home", "my pet X likes food"];
const V_TPL = ["the X is fast and loud", "a big X drives on the road", "my X needs fuel"];
function buildCorpus() {
  const vocab: string[] = [];
  const idx: Record<string, number> = {};
  const sents: number[][] = [];
  const push = (tpl: string, x: string) => {
    sents.push(
      tpl.replace("X", x).split(" ").map((w) => {
        if (!(w in idx)) {
          idx[w] = vocab.length;
          vocab.push(w);
        }
        return idx[w];
      }),
    );
  };
  for (const a of ANIMALS) for (const t of A_TPL) push(t, a);
  for (const v of VEHICLES) for (const t of V_TPL) push(t, v);
  return { vocab, idx, sents };
}
const CORPUS = buildCorpus();

function sigm(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function trainSgns(
  sents: number[][], V: number, d: number, k: number, lr: number, win: number, epochs: number,
  rng: () => number, tracked: [number, number][],
) {
  const counts: number[] = new Array(V).fill(0);
  for (const s of sents) for (const w of s) counts[w]++;
  const cum: number[] = [];
  let tot = 0;
  for (let i = 0; i < V; i++) {
    tot += Math.pow(counts[i], 0.75);
    cum.push(tot);
  }
  const sample = () => {
    const r = rng() * tot;
    let lo = 0;
    let hi = V - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (cum[m] < r) lo = m + 1;
      else hi = m;
    }
    return lo;
  };
  const W = Array.from({ length: V }, () => Array.from({ length: d }, () => rng() - 0.5));
  const Cx = Array.from({ length: V }, () => new Array<number>(d).fill(0));
  const pairs: [number, number][] = [];
  for (const s of sents)
    for (let i = 0; i < s.length; i++)
      for (let j = Math.max(0, i - win); j <= Math.min(s.length - 1, i + win); j++) if (j !== i) pairs.push([s[i], s[j]]);
  const snap = () => ({ cos: tracked.map(([a, b]) => cosineLocal(W[a], W[b])), W: W.map((r) => r.slice()) });
  const first = snap();
  const cosHist = [first.cos];
  const wHist = [first.W];
  const loss = [(1 + k) * Math.LN2];
  for (let e = 0; e < epochs; e++) {
    const order = pairs.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let L = 0;
    for (const pi of order) {
      const [c, ctx] = pairs[pi];
      const v = W[c];
      const grad = new Array<number>(d).fill(0);
      for (let t = 0; t <= k; t++) {
        const o = t === 0 ? ctx : sample();
        if (t > 0 && o === ctx) continue;
        const u = Cx[o];
        let s = 0;
        for (let j = 0; j < d; j++) s += u[j] * v[j];
        const p = sigm(s);
        const g = p - (t === 0 ? 1 : 0);
        L += t === 0 ? -Math.log(p + 1e-12) : -Math.log(1 - p + 1e-12);
        for (let j = 0; j < d; j++) {
          grad[j] += g * u[j];
          u[j] -= lr * g * v[j];
        }
      }
      for (let j = 0; j < d; j++) v[j] -= lr * grad[j];
    }
    loss.push(L / pairs.length);
    const sn = snap();
    cosHist.push(sn.cos);
    wHist.push(sn.W);
  }
  return { cos: cosHist, W: wHist, loss, nPairs: pairs.length };
}
// @core-end

const GROUP_COLOR: Record<Group, string> = {
  person: C.blue, animal: C.orange, country: C.green, capital: C.magenta, verb: C.aqua, past: C.violet, ing: C.red,
};
const GROUP_LABEL: [Group, string][] = [
  ["person", "people"], ["animal", "animals"], ["country", "countries"], ["capital", "capitals"],
  ["verb", "verb"], ["past", "past tense"], ["ing", "-ing form"],
];

/* ------------------------------------------------------------------ */
/* Shared little UI                                                    */
/* ------------------------------------------------------------------ */
function WordSelect({ label, value, onChange }: { label: string; value: string; onChange: (w: string) => void }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 font-mono text-sm text-zinc-900"
      >
        {MAP.words.map((w) => (
          <option key={w} value={w}>
            {w}
          </option>
        ))}
      </select>
    </label>
  );
}

function NeighborList({
  title, rows, metric, highlight,
}: {
  title: string;
  rows: { w: string; cos: number; dist: number }[];
  metric: Metric;
  highlight?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{title}</div>
      <ol className="space-y-1.5">
        {rows.map((r, i) => {
          const frac = metric === "cosine" ? Math.max(0, r.cos) : 1 / (1 + r.dist);
          return (
            <li key={r.w} className="flex items-center gap-2 text-sm">
              <span className="w-4 text-right font-mono text-xs text-zinc-400">{i + 1}</span>
              <span
                className="w-24 shrink-0 rounded-md px-2 py-0.5 font-mono text-[13px]"
                style={{
                  backgroundColor: r.w === highlight ? mix(C.green, "#ffffff", 0.7) : "#f4f4f5",
                  fontWeight: r.w === highlight ? 700 : 400,
                }}
              >
                {r.w}
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${(frac * 100).toFixed(1)}%`, backgroundColor: GROUP_COLOR[MAP.group[r.w]] }}
                />
              </span>
              <span className="w-12 text-right font-mono text-xs text-zinc-600">
                {metric === "cosine" ? fmt(r.cos, 2) : fmt(r.dist, 2)}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: one-hot vs dense                                          */
/* ------------------------------------------------------------------ */
const OH = [
  { w: "cat", idx: 3127, v: [0.9, 0.8, -0.1, 0.2, -0.6, 0.1] },
  { w: "kitten", idx: 8441, v: [0.8, 0.9, -0.2, 0.3, -0.5, 0.2] },
  { w: "dog", idx: 1592, v: [0.8, 0.6, 0.1, 0.2, -0.7, -0.1] },
  { w: "car", idx: 604, v: [-0.7, 0.1, 0.9, -0.5, 0.4, 0.6] },
  { w: "truck", idx: 7209, v: [-0.6, 0, 0.8, -0.6, 0.5, 0.8] },
];

function Strip({ idx, color }: { idx: number; color: string }) {
  return (
    <div className="relative h-7 w-full overflow-hidden rounded-md bg-zinc-100 ring-1 ring-zinc-200">
      <div
        className="absolute top-0 h-full"
        style={{ left: `${((idx / 10000) * 100).toFixed(2)}%`, width: "3px", backgroundColor: color }}
        title={`position ${idx}`}
      />
    </div>
  );
}

export function OneHotVsDense() {
  const [a, setA] = useState("cat");
  const [b, setB] = useState("dog");
  const wa = OH.find((o) => o.w === a) ?? OH[0];
  const wb = OH.find((o) => o.w === b) ?? OH[2];
  const same = wa.w === wb.w;
  const dCos = cosine(wa.v, wb.v);
  const dDist = dist(wa.v, wb.v);
  const opts = OH.map((o) => ({ value: o.w, label: o.w }));
  const words = OH.map((o) => o.w);
  const ohData = OH.map((_, i) => OH.map((__, j) => (i === j ? 1 : 0)));
  const dData = OH.map((p) => OH.map((q) => cosine(p.v, q.v)));
  return (
    <Figure
      title="One-hot vs dense: which words are close?"
      caption="Pick two words. In one-hot code “cat” is as far from “kitten” as from “truck”. In a dense code similar words get similar numbers."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Word A" options={opts} value={a} onChange={setA} size="sm" />
          <Segmented label="Word B" options={opts} value={b} onChange={setB} size="sm" />
        </ControlGrid>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-3">
          <div className="text-sm font-semibold text-zinc-800">One-hot: 10,000 numbers, a single 1</div>
          <div className="space-y-1">
            <div className="text-xs text-zinc-500">
              {wa.w} = 1 at position {wa.idx.toLocaleString("en-US")}
            </div>
            <Strip idx={wa.idx} color={C.blue} />
            <div className="text-xs text-zinc-500">
              {wb.w} = 1 at position {wb.idx.toLocaleString("en-US")}
            </div>
            <Strip idx={wb.idx} color={C.orange} />
          </div>
          <Readouts cols={2}>
            <Readout label="cosine" value={same ? "1.00" : "0.00"} sub="0 for any two different words" />
            <Readout label="distance" value={same ? "0.00" : "1.41"} sub={"√2 for any two different words"} />
          </Readouts>
          <div className="text-center text-xs text-zinc-500">pairwise cosine</div>
          <div className="flex justify-center">
            <Heatmap data={ohData} color={(v) => seq(v)} format={(v) => v.toFixed(0)} rowLabels={words} colLabels={words} cellSize={34} />
          </div>
        </div>
        <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-3">
          <div className="text-sm font-semibold text-zinc-800">Dense embedding: 6 numbers</div>
          <div className="space-y-1">
            <div className="text-xs text-zinc-500">E[{wa.w}] (a row of the embedding table)</div>
            <VectorCells values={wa.v} cell={36} digits={1} />
            <div className="text-xs text-zinc-500">E[{wb.w}]</div>
            <VectorCells values={wb.v} cell={36} digits={1} />
          </div>
          <Readouts cols={2}>
            <Readout label="cosine" value={fmt(dCos, 2)} color={C.green} sub="higher for related words" />
            <Readout label="distance" value={fmt(dDist, 2)} color={C.green} />
          </Readouts>
          <div className="text-center text-xs text-zinc-500">pairwise cosine</div>
          <div className="flex justify-center">
            <Heatmap data={dData} color={(v) => diverging(v)} format={(v) => v.toFixed(2)} rowLabels={words} colLabels={words} cellSize={34} />
          </div>
        </div>
      </div>
      <Narration>
        Same five words, two codes. With two different words the one-hot side always shows 0 and {"√2"}. The dense side shows which pairs are related. It is
        much shorter too: 6 numbers instead of 10,000. These 6 are made up; a real model learns hundreds or more.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: word map + analogy builder                                */
/* ------------------------------------------------------------------ */
const PRESETS: { value: string; label: string; a: string; b: string; c: string; expect: string }[] = [
  { value: "royal", label: "king − man + woman", a: "king", b: "man", c: "woman", expect: "queen" },
  { value: "capital", label: "paris − france + italy", a: "paris", b: "france", c: "italy", expect: "rome" },
  { value: "tense", label: "walked − walk + swim", a: "walked", b: "walk", c: "swim", expect: "swam" },
  { value: "young", label: "puppy − dog + cat", a: "puppy", b: "dog", c: "cat", expect: "kitten" },
  { value: "custom", label: "custom", a: "", b: "", c: "", expect: "" },
];

export function AnalogyMap() {
  const [a, setA] = useState("king");
  const [b, setB] = useState("man");
  const [c, setC] = useState("woman");
  const [metric, setMetric] = useState<Metric>("cosine");
  const preset = PRESETS.find((p) => p.a === a && p.b === b && p.c === c);
  const q = useMemo(() => MAP.emb[a].map((x, i) => x - MAP.emb[b][i] + MAP.emb[c][i]), [a, b, c]);
  const top = useMemo(() => nearest(q, metric, [a, b, c], 5), [q, metric, a, b, c]);
  const pa = project(MAP.emb[a]);
  const pb = project(MAP.emb[b]);
  const pc = project(MAP.emb[c]);
  const pq = project(q);
  const pts = useMemo(() => MAP.words.map((w) => ({ w, p: project(MAP.emb[w]) })), []);
  const best = top[0].w;
  return (
    <Figure
      title="A map of meaning, and sums on it"
      caption="36 word vectors built by hand, 12 numbers each, flattened to a flat picture. Pick a − b + c. The dashed arrow is the step from b to a. The red arrow takes the same step from c."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Preset"
            options={PRESETS.map((p) => ({ value: p.value, label: p.label }))}
            value={preset ? preset.value : "custom"}
            onChange={(v) => {
              const p = PRESETS.find((x) => x.value === v);
              if (p && p.a) {
                setA(p.a);
                setB(p.b);
                setC(p.c);
              }
            }}
            size="sm"
          />
          <div className="grid grid-cols-3 gap-3">
            <WordSelect label="a (start)" value={a} onChange={setA} />
            <WordSelect label={"b (subtract)"} value={b} onChange={setB} />
            <WordSelect label={"c (add)"} value={c} onChange={setC} />
          </div>
          <Segmented
            label="Rank neighbours by"
            options={[
              { value: "cosine", label: "cosine similarity" },
              { value: "euclid", label: "Euclidean distance" },
            ]}
            value={metric}
            onChange={(v) => setMetric(v as Metric)}
            size="sm"
          />
        </div>
      }
    >
      <Plot x={[-10, 10]} y={[-10.5, 10.5]} width={640} height={440} phoneHeight={440} axes="none" ariaLabel="Flat map of word vectors with arrows for the sum a minus b plus c">
        {(s) => (
          <>
            {pts.map(({ w, p }) => (
              <Dot key={w} s={s} x={p[0]} y={p[1]} r={w === a || w === b || w === c ? 6.5 : 4} color={GROUP_COLOR[MAP.group[w]]} title={w} />
            ))}
            {pts.map(({ w, p }) => (
              <Label key={w} s={s} x={p[0]} y={p[1]} dy={-9} anchor="middle" size={10.5} color={C.muted}>
                {w}
              </Label>
            ))}
            <Dot s={s} x={pq[0]} y={pq[1]} r={11} color="transparent" stroke={C.green} strokeWidth={2.5} />
            <Arrow s={s} from={pb} to={pa} color={C.muted} dash="6 4" width={2.25} />
            <Arrow s={s} from={pc} to={pq} color={C.red} width={2.75} />
            <Dot s={s} x={pq[0]} y={pq[1]} r={4} color={C.red} title="result of the sum" />
          </>
        )}
      </Plot>
      <Legend items={GROUP_LABEL.map(([g, label]) => ({ label, color: GROUP_COLOR[g] }))} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <NeighborList title="Nearest words to the result (inputs left out)" rows={top} metric={metric} highlight={best} />
        <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm text-zinc-700">
          <div className="font-mono text-base text-zinc-900">
            {a} {"−"} {b} + {c} {"≈"} <span className="font-bold" style={{ color: C.green }}>{best}</span>
          </div>
          {preset && preset.expect ? (
            <p className="mt-2">
              Expected answer: <b>{preset.expect}</b> {best === preset.expect ? "(found)" : "(not the top hit here)"}.
            </p>
          ) : (
            <p className="mt-2">Your own sum. The search always returns the nearest word, even when the sum makes no sense.</p>
          )}
          <p className="mt-2 text-xs text-zinc-500">
            The three input words are left out of the search, as gensim&apos;s <code>most_similar</code> does. With real embeddings, “{a}” or “{c}” would often
            be the nearest word to the result.
          </p>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3a: skip-gram windows                                        */
/* ------------------------------------------------------------------ */
const SENT = ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"];

export function ContextWindow() {
  const [win, setWin] = useState(2);
  const [mode, setMode] = useState<"skip" | "cbow">("skip");
  const st = useStepper(SENT.length, { interval: 1000 });
  const ci = st.i;
  const ctxIdx: number[] = [];
  for (let j = Math.max(0, ci - win); j <= Math.min(SENT.length - 1, ci + win); j++) if (j !== ci) ctxIdx.push(j);
  let total = 0;
  for (let i = 0; i < SENT.length; i++) total += Math.min(SENT.length - 1, i + win) - Math.max(0, i - win);
  const ctxTint = mix(C.orange, "#ffffff", 0.55);
  return (
    <Figure
      title="Slide a window along a sentence"
      caption="Press play or tap a word. The text supplies its own answers: what you guess is a word that is really there."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Window size (words each side)" value={win} onChange={setWin} min={1} max={4} step={1} />
            <Segmented
              label="Model"
              options={[
                { value: "skip", label: "Skip-gram" },
                { value: "cbow", label: "CBOW" },
              ]}
              value={mode}
              onChange={(v) => setMode(v as "skip" | "cbow")}
              size="sm"
            />
          </ControlGrid>
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5 py-2">
        {SENT.map((w, i) => (
          <TokenChip
            key={i}
            active={i === ci}
            tint={i === ci ? C.blue : ctxIdx.includes(i) ? ctxTint : undefined}
            onClick={() => st.set(i)}
            title={`position ${i}`}
          >
            {w}
          </TokenChip>
        ))}
      </div>
      <div className="mt-2 rounded-xl border border-zinc-200 bg-white p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {mode === "skip" ? "Training pairs (centre → neighbour)" : "Training example (all neighbours → centre)"}
        </div>
        {mode === "skip" ? (
          <div className="flex flex-wrap gap-2">
            {ctxIdx.map((j) => (
              <span key={j} className="rounded-md bg-zinc-100 px-2 py-1 font-mono text-[13px]">
                {SENT[ci]} {"→"} {SENT[j]}
              </span>
            ))}
          </div>
        ) : (
          <div className="font-mono text-[13px]">
            [{ctxIdx.map((j) => SENT[j]).join(", ")}] {"→"} {SENT[ci]}
          </div>
        )}
      </div>
      <Readouts cols={3}>
        <Readout label="centre word" value={SENT[ci]} color={C.blue} />
        <Readout label="examples at this position" value={mode === "skip" ? String(ctxIdx.length) : "1"} />
        <Readout label="examples in the sentence" value={mode === "skip" ? String(total) : String(SENT.length)} sub={mode === "skip" ? "window edges give fewer" : "one per position"} />
      </Readouts>
      <Narration>
        Skip-gram turns one sentence into many (centre, neighbour) pairs, so rare words still get several turns to learn. CBOW averages the neighbours and guesses
        the centre: fewer examples, faster to train, a bit worse on rare words.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3b: SGNS training                                            */
/* ------------------------------------------------------------------ */
const EPOCHS = 60;
const TRACKED: [string, string, string, string][] = [
  ["cat", "dog", C.blue, "cat – dog (same neighbours)"],
  ["car", "truck", C.green, "car – truck (same neighbours)"],
  ["cat", "car", C.red, "cat – car (different neighbours)"],
];

export function SgnsTrainer() {
  const [k, setK] = useState(5);
  const [dim, setDim] = useState(8);
  const [lr, setLr] = useState(0.05);
  const [seed, setSeed] = useState(42);
  const [epoch, setEpoch] = useState(0);
  const [playing, setPlaying] = useState(false);
  const run = useMemo(
    () =>
      trainSgns(CORPUS.sents, CORPUS.vocab.length, dim, k, lr, 2, EPOCHS, mulberry32(seed), TRACKED.map(([x, y]) => [CORPUS.idx[x], CORPUS.idx[y]] as [number, number])),
    [k, dim, lr, seed],
  );
  const running = playing && epoch < EPOCHS;
  useInterval(running, 120, () => setEpoch((e) => Math.min(EPOCHS, e + 1)));
  const Wnow = run.W[epoch];
  const catIdx = CORPUS.idx["cat"];
  const nn = CORPUS.vocab
    .map((w, i) => ({ w, c: cosine(Wnow[catIdx], Wnow[i]) }))
    .filter((r) => r.w !== "cat")
    .sort((p, q) => q.c - p.c)
    .slice(0, 6);
  return (
    <Figure
      title="Watch word2vec learn (skip-gram with negative sampling)"
      caption={`24 tiny sentences, ${CORPUS.vocab.length} different words, ${run.nPairs} (centre, neighbour) pairs. One epoch is one pass over all pairs. Each real pair is pulled together; ${k} random words are pushed away.`}
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Slider label="Random words per pair (k)" value={k} onChange={setK} min={1} max={10} step={1} />
            <Slider label="Numbers per word" value={dim} onChange={setDim} min={2} max={16} step={1} />
            <Slider label="Learning rate" value={lr} onChange={setLr} min={0.01} max={0.2} step={0.01} format={(v) => v.toFixed(2)} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => {
                if (epoch >= EPOCHS) setEpoch(0);
                setPlaying((p) => !p);
              }}
              size="sm"
            >
              {running ? "Pause" : epoch >= EPOCHS ? "Replay" : "Train"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setPlaying(false);
                setEpoch(0);
                setSeed(newSeed());
              }}
            >
              New random start
            </Button>
            <div className="min-w-[220px] flex-1">
              <Slider
                label="Epoch"
                value={epoch}
                onChange={(v) => {
                  setPlaying(false);
                  setEpoch(v);
                }}
                min={0}
                max={EPOCHS}
                step={1}
              />
            </div>
          </div>
        </div>
      }
    >
      <Plot x={[0, EPOCHS]} y={[-0.6, 1]} width={560} height={280} xLabel="epoch" yLabel="cosine similarity" ariaLabel="Cosine similarity of three word pairs as training goes on">
        {(s) => (
          <>
            {TRACKED.map(([, , color], t) => (
              <Polyline key={t} s={s} points={run.cos.map((row, e) => [e, row[t]] as [number, number])} color={color} width={2.5} />
            ))}
            <VLine s={s} x={epoch} color={C.muted} dash="4 4" />
            {TRACKED.map(([, , color], t) => (
              <Dot key={t} s={s} x={epoch} y={run.cos[epoch][t]} color={color} r={5} />
            ))}
          </>
        )}
      </Plot>
      <Legend items={TRACKED.map(([, , color, label]) => ({ label, color }))} />
      <Readouts cols={4}>
        {TRACKED.map(([, , color, label], t) => (
          <Readout key={t} label={label.split(" (")[0]} value={fmt(run.cos[epoch][t], 2)} color={color} />
        ))}
        <Readout label="average loss" value={fmt(run.loss[epoch], 3)} sub={epoch === 0 ? `(1+k)·ln2 at the start` : "per pair"} />
      </Readouts>
      <div className="mt-3 rounded-xl border border-zinc-200 bg-white p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Nearest words to &quot;cat&quot; at epoch {epoch}</div>
        <div className="flex flex-wrap gap-2">
          {nn.map((r) => (
            <span
              key={r.w}
              className="rounded-md px-2 py-1 font-mono text-[13px]"
              style={{ backgroundColor: ANIMALS.includes(r.w) ? mix(C.blue, "#ffffff", 0.7) : "#f4f4f5" }}
            >
              {r.w} {fmt(r.c, 2)}
            </span>
          ))}
        </div>
      </div>
      <Narration>
        Nobody told the model that cat and dog are related. They appear next to the same words (“soft”, “furry”, “sleeps”), so training moves their vectors the
        same way. Cat and car share only common words like “the” and “my”, so their line should end below the other two.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: cosine vs Euclidean                                       */
/* ------------------------------------------------------------------ */
export function MetricLab() {
  const [word, setWord] = useState("king");
  const [scale, setScale] = useState(1);
  const [normalize, setNormalize] = useState(false);
  const q = useMemo(() => MAP.emb[word].map((x) => x * scale), [word, scale]);
  const byCos = useMemo(() => nearest(q, "cosine", [word], 6, normalize), [q, word, normalize]);
  const byEuc = useMemo(() => nearest(q, "euclid", [word], 6, normalize), [q, word, normalize]);
  const same = byCos.every((r, i) => r.w === byEuc[i].w);
  const norm = Math.sqrt(q.reduce((s, x) => s + x * x, 0));
  return (
    <Figure
      title="Cosine vs Euclidean nearest neighbours"
      caption="Stretch the query (the search word’s vector) without turning it. Cosine sees only direction. Euclidean (straight-line) distance also sees length."
      controls={
        <ControlGrid cols={3}>
          <WordSelect label="Query word" value={word} onChange={setWord} />
          <Slider label="Stretch the query vector" value={scale} onChange={setScale} min={0.2} max={4} step={0.1} format={(v) => `×${v.toFixed(1)}`} />
          <Toggle label="Give every vector length 1 first" checked={normalize} onChange={setNormalize} />
        </ControlGrid>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <NeighborList title="By cosine similarity" rows={byCos} metric="cosine" />
        <NeighborList title="By Euclidean distance" rows={byEuc} metric="euclid" />
      </div>
      <Readouts cols={3}>
        <Readout label={"query length"} value={fmt(normalize ? 1 : norm, 2)} />
        <Readout label="top hit (cosine)" value={byCos[0].w} color={C.blue} />
        <Readout label="top hit (Euclid)" value={byEuc[0].w} color={C.orange} sub={same ? "same ranking" : "rankings differ"} />
      </Readouts>
      <Narration>
        Stretch to 0.5, then to 2: the cosine column never moves, the Euclidean column does. Now give every vector length 1. The two columns agree exactly,
        because then {"distance² = 2 − 2·cosine"}.
      </Narration>
    </Figure>
  );
}
