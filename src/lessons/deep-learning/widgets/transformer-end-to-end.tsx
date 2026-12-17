"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { MatrixView } from "@/components/viz/matrix";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix, seq } from "@/components/viz/colors";
import { mulberry32, randn } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* The toy model. Everything below is a real forward pass on tiny,     */
/* seeded weights: d_model = 4, 2 blocks, 1 head, 12-word vocabulary.  */
/* ------------------------------------------------------------------ */

type Mat = number[][];

const VOCAB = ["The", "cat", "sat", "on", "the", "mat", "dog", "ran", "a", "rug", ".", "and"];
const V = VOCAB.length;
const D = 4;
const FF = 8;
const MAT_ID = 5;
const PROMPT = [0, 1, 2, 3, 4]; // "The cat sat on the"
const SCRIPT = [5, 10, 0, 6, 7, 3, 4, 9]; // mat . The dog ran on the rug

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
function vecmat(v: number[], m: Mat): number[] {
  return m[0].map((_, j) => {
    let s = 0;
    for (let k = 0; k < v.length; k++) s += v[k] * m[k][j];
    return s;
  });
}
function matmul(a: Mat, b: Mat): Mat {
  return a.map((r) => vecmat(r, b));
}
function layerNorm(row: number[]): number[] {
  const m = row.reduce((s, v) => s + v, 0) / row.length;
  const va = row.reduce((s, v) => s + (v - m) * (v - m), 0) / row.length;
  const sd = Math.sqrt(va + 1e-5);
  return row.map((v) => (v - m) / sd);
}
function softmaxRow(r: number[]): number[] {
  const mx = Math.max(...r);
  const e = r.map((v) => Math.exp(v - mx));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
function add(a: number[], b: number[]): number[] {
  return a.map((v, i) => v + b[i]);
}
function relu(r: number[]): number[] {
  return r.map((v) => Math.max(0, v));
}

const rng = mulberry32(7);
function rnd(r: number, c: number, s: number): Mat {
  return Array.from({ length: r }, () => Array.from({ length: c }, () => randn(rng, 0, s)));
}
const E = rnd(V, D, 1); // token embedding table (V x d)
const P = rnd(16, D, 0.5); // learned position table
const U0 = rnd(V, D, 0.8); // unembedding (untied here; GPT-2 reuses E)
const BLOCKS = [0, 1].map(() => ({
  Wq: rnd(D, D, 0.8),
  Wk: rnd(D, D, 0.8),
  Wv: rnd(D, D, 0.8),
  Wo: rnd(D, D, 0.8),
  W1: rnd(D, FF, 0.7),
  W2: rnd(FF, D, 0.5),
}));

function forward(ids: number[], U: Mat) {
  const tok = ids.map((i) => E[i]);
  const x0 = tok.map((r, i) => add(r, P[i]));
  let x = x0;
  const blocks = [];
  for (const B of BLOCKS) {
    const ln1 = x.map(layerNorm);
    const q = matmul(ln1, B.Wq);
    const k = matmul(ln1, B.Wk);
    const v = matmul(ln1, B.Wv);
    const att = q.map((qi, i) => softmaxRow(k.map((kj, j) => (j <= i ? dot(qi, kj) / Math.sqrt(D) : -Infinity))));
    const a = matmul(matmul(att, v), B.Wo);
    const x1 = x.map((r, i) => add(r, a[i]));
    const ln2 = x1.map(layerNorm);
    const hid = matmul(ln2, B.W1).map(relu);
    const f = matmul(hid, B.W2);
    const x2 = x1.map((r, i) => add(r, f[i]));
    blocks.push({ att, a, x1, f, x2 });
    x = x2;
  }
  const xf = x.map(layerNorm);
  const logits = xf.map((r) => U.map((u) => dot(r, u)));
  return { tok, x0, blocks, xf, logits };
}

// The weights are random, so the toy would predict an arbitrary word. We stand in for training by
// choosing the "mat" row of the unembedding table so that it scores 1.5 above the best other word.
const base = forward(PROMPT, U0);
const hLast = base.xf[PROMPT.length - 1];
let maxOther = -Infinity;
for (let j = 0; j < V; j++) if (j !== MAT_ID) maxOther = Math.max(maxOther, dot(U0[j], hLast));
const U = U0.map((r) => r.slice());
U[MAT_ID] = hLast.map((v) => (v * (maxOther + 1.5)) / dot(hLast, hLast));
const TRACE = forward(PROMPT, U);
const LAST = PROMPT.length - 1;
const PROBS = softmaxRow(TRACE.logits[LAST]);
const TOP = PROBS.indexOf(Math.max(...PROBS));

// The same model run one token at a time with a KV cache. Must give the same logits.
function runCached(ids: number[]): number[] {
  const K: Mat[] = BLOCKS.map(() => []);
  const Vv: Mat[] = BLOCKS.map(() => []);
  let out: number[] = [];
  for (let p = 0; p < ids.length; p++) {
    let x = add(E[ids[p]], P[p]);
    for (let b = 0; b < BLOCKS.length; b++) {
      const B = BLOCKS[b];
      const ln1 = layerNorm(x);
      const q = vecmat(ln1, B.Wq);
      K[b].push(vecmat(ln1, B.Wk));
      Vv[b].push(vecmat(ln1, B.Wv));
      const w = softmaxRow(K[b].map((kj) => dot(q, kj) / Math.sqrt(D)));
      const mixed = [0, 0, 0, 0];
      for (let j = 0; j < w.length; j++) for (let c = 0; c < D; c++) mixed[c] += w[j] * Vv[b][j][c];
      x = add(x, vecmat(mixed, B.Wo));
      const ln2 = layerNorm(x);
      x = add(x, vecmat(relu(vecmat(ln2, B.W1)), B.W2));
    }
    out = U.map((u) => dot(layerNorm(x), u));
  }
  return out;
}
const CACHE_DIFF = Math.max(...runCached(PROMPT).map((v, j) => Math.abs(v - TRACE.logits[LAST][j])));

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const f2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2).replace("-", "−");
const PROMPT_TOKENS = PROMPT.map((i) => VOCAB[i]);
const DIM_LABELS = ["d1", "d2", "d3", "d4"];

/* ------------------------------------------------------------------ */
/* Figure 1: the pipeline stepper                                      */
/* ------------------------------------------------------------------ */

const PIPE = [
  { title: "1. Text", shape: "1 string", text: "The model starts with plain text. It cannot do arithmetic on letters, so the first job is to turn the text into numbers." },
  { title: "2. Tokens", shape: "n = 5 tokens", text: "A tokenizer cuts the text into tokens, chunks of text from a fixed vocabulary. Here each word is one token (real tokenizers often split words into pieces). Note that \"The\" and \"the\" are two different tokens." },
  { title: "3. Token IDs", shape: "(n,) = (5,)  integers", text: "Each token is replaced by its position in the vocabulary, an integer ID. Our toy vocabulary has V = 12 words." },
  { title: "4. Embedding lookup", shape: "(n, d) = (5, 4)", text: "Each ID selects one row of the embedding table, which has shape (V, d) = (12, 4). No arithmetic happens here, only row lookup. The table is learned during training." },
  { title: "5. Add position", shape: "(n, d) = (5, 4)", text: "Attention does not know word order by itself, so each position adds its own learned position vector. The result is the starting residual stream x₀: one d-sized vector per position." },
  { title: "6. Block 1", shape: "(n, d) = (5, 4)", text: "The block reads the stream and adds an attention update and a feed-forward update back to it. The shape does not change: every block takes (n, d) and returns (n, d)." },
  { title: "7. Block 2", shape: "(n, d) = (5, 4)", text: "The same again with different weights. Real models stack 12 to 100+ blocks. The stream at the last position now holds what the model \"thinks\" the next word should be." },
  { title: "8. Final layer norm", shape: "(n, d) = (5, 4)", text: "One last layer norm rescales every position's vector so the next step sees well-behaved numbers." },
  { title: "9. Unembedding", shape: "(n, V) = (5, 12)", text: "Multiply by a (d, V) matrix. Every position now has one score (a logit) per vocabulary word. Notice the blue row: only the LAST position's scores are used to pick the next word. The other rows predict words we already know." },
  { title: "10. Softmax", shape: "(V,) = (12,)", text: "Softmax turns the last row of logits into probabilities that sum to 1." },
  { title: "11. Pick the next token", shape: "1 token", text: "Greedy decoding takes the most probable word. (Sampling, top-k and top-p, from the decoding lesson, would draw from these probabilities instead.) The new token is appended to the prompt and the whole thing repeats." },
];

function PipelineBody({ i }: { i: number }) {
  const rowLabels = PROMPT_TOKENS;
  if (i === 0)
    return <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 font-mono text-base">The cat sat on the</div>;
  if (i === 1)
    return (
      <div className="flex flex-wrap gap-2">
        {PROMPT_TOKENS.map((t, j) => (
          <span key={j} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 font-mono text-sm">
            {t}
          </span>
        ))}
      </div>
    );
  if (i === 2)
    return (
      <div className="flex flex-wrap gap-2">
        {PROMPT.map((id, j) => (
          <div key={j} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-center font-mono text-sm">
            <div className="text-[10px] text-zinc-400">{PROMPT_TOKENS[j]}</div>
            <div className="text-base font-semibold">{id}</div>
          </div>
        ))}
      </div>
    );
  if (i === 3)
    return (
      <div className="flex flex-wrap items-start gap-6">
        <MatrixView data={E} size="sm" label={"Embedding table E (12 × 4)"} rowLabels={VOCAB} colLabels={DIM_LABELS} cellStyle={(r) => (PROMPT.includes(r) ? { bg: mix("#ffffff", C.blue, 0.2), bold: true } : { color: "#a1a1aa" })} />
        <MatrixView data={TRACE.tok} size="sm" label={"Rows picked, in prompt order (5 × 4)"} rowLabels={rowLabels} colLabels={DIM_LABELS} />
      </div>
    );
  if (i === 4)
    return (
      <div className="flex flex-wrap items-start gap-6">
        <MatrixView data={TRACE.tok} size="sm" label="token vectors" rowLabels={rowLabels} colLabels={DIM_LABELS} />
        <div className="self-center text-xl text-zinc-400">+</div>
        <MatrixView data={PROMPT.map((_, p) => P[p])} size="sm" label="position vectors" rowLabels={["p0", "p1", "p2", "p3", "p4"]} colLabels={DIM_LABELS} />
        <div className="self-center text-xl text-zinc-400">=</div>
        <MatrixView data={TRACE.x0} size="sm" label={"x₀"} rowLabels={rowLabels} colLabels={DIM_LABELS} />
      </div>
    );
  if (i === 5 || i === 6) {
    const b = i - 5;
    const before = b === 0 ? TRACE.x0 : TRACE.blocks[0].x2;
    return (
      <div className="flex flex-wrap items-start gap-6">
        <MatrixView data={before} size="sm" label="stream in" rowLabels={rowLabels} colLabels={DIM_LABELS} />
        <div className="self-center text-center text-xs text-zinc-500">
          block {b + 1}
          <br />
          {"→"}
        </div>
        <MatrixView data={TRACE.blocks[b].x2} size="sm" label="stream out" rowLabels={rowLabels} colLabels={DIM_LABELS} />
      </div>
    );
  }
  if (i === 7)
    return (
      <div className="flex flex-wrap items-start gap-6">
        <MatrixView data={TRACE.blocks[1].x2} size="sm" label="after block 2" rowLabels={rowLabels} colLabels={DIM_LABELS} />
        <div className="self-center text-xs text-zinc-500">layer norm {"→"}</div>
        <MatrixView data={TRACE.xf} size="sm" label="final vectors" rowLabels={rowLabels} colLabels={DIM_LABELS} />
      </div>
    );
  if (i === 8)
    return (
      <div className="overflow-x-auto pb-1">
        <MatrixView data={TRACE.logits} size="sm" label="logits (5 × 12)" rowLabels={rowLabels} colLabels={VOCAB} cellStyle={(r, c) => (r === LAST ? { ring: C.blue, bold: true, bg: c === TOP ? mix("#ffffff", C.blue, 0.3) : undefined } : { color: "#a1a1aa" })} />
      </div>
    );
  const maxP = Math.max(...PROBS);
  return (
    <div className="space-y-1">
      {VOCAB.map((w, j) => (
        <div key={j} className="flex items-center gap-2 text-xs">
          <span className="w-9 shrink-0 text-right font-mono">{w}</span>
          <div className="h-4 flex-1 rounded bg-zinc-100">
            <div className="h-4 rounded" style={{ width: `${((PROBS[j] / maxP) * 100).toFixed(2)}%`, backgroundColor: j === TOP ? C.blue : mix("#ffffff", C.blue, 0.35) }} />
          </div>
          <span className="w-12 shrink-0 font-mono tabular-nums">{(PROBS[j] * 100).toFixed(1)}%</span>
        </div>
      ))}
      {i === 10 && (
        <div className="pt-2 font-mono text-base">
          The cat sat on the <span className="rounded bg-blue-100 px-1.5 py-0.5 font-semibold">{VOCAB[TOP]}</span>
        </div>
      )}
    </div>
  );
}
export function PipelineStepper() {
  const st = useStepper(PIPE.length, { interval: 2200 });
  const step = PIPE[st.i];
  return (
    <Figure
      title="Follow one prompt through the model"
      tag="toy model"
      caption="A real forward pass on tiny seeded weights (d = 4, 2 blocks, 12 words). The weights are random, so we chose the unembedding row for “mat” by hand to stand in for training. A trained model learns this from data."
      controls={<StepControls stepper={st} label={step.title} />}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-indigo-50 px-2 py-1 font-semibold text-indigo-700">{step.title}</span>
          <span className="rounded bg-zinc-100 px-2 py-1 font-mono">shape: {step.shape}</span>
        </div>
        <div className="min-h-[9rem]">
          <PipelineBody i={st.i} />
        </div>
        <Narration>{step.text}</Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the residual stream                                       */
/* ------------------------------------------------------------------ */

const STAGES = [
  { label: "+ position", short: "position", before: TRACE.tok, after: TRACE.x0, kind: "embed" as const, block: -1 },
  { label: "block 1 attention", short: "attn 1", before: TRACE.x0, after: TRACE.blocks[0].x1, kind: "attn" as const, block: 0 },
  { label: "block 1 feed-forward", short: "ffn 1", before: TRACE.blocks[0].x1, after: TRACE.blocks[0].x2, kind: "ffn" as const, block: 0 },
  { label: "block 2 attention", short: "attn 2", before: TRACE.blocks[0].x2, after: TRACE.blocks[1].x1, kind: "attn" as const, block: 1 },
  { label: "block 2 feed-forward", short: "ffn 2", before: TRACE.blocks[1].x1, after: TRACE.blocks[1].x2, kind: "ffn" as const, block: 1 },
];
const STAGE_MAX = Math.max(...STAGES.flatMap((s) => [...s.before.flat(), ...s.after.flat()].map(Math.abs)));
const norm = (v: number[]) => Math.sqrt(dot(v, v));

export function ResidualStream() {
  const [stage, setStage] = useState(1);
  const [pos, setPos] = useState(4);
  const s = STAGES[stage];
  const y0 = 120;
  const scale = 100 / STAGE_MAX;
  const delta = s.after[pos].map((v, j) => v - s.before[pos][j]);
  const weights = s.kind === "attn" ? TRACE.blocks[s.block].att[pos] : null;
  return (
    <Figure
      title="Each block adds to the stream"
      tag="toy model"
      caption="Dark tick = the stream before the sub-layer. Orange = what the sub-layer added. Pale bar = the stream after. The stream is never replaced, only added to."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Sub-layer" value={stage} onChange={setStage} options={STAGES.map((x, i) => ({ value: i, label: x.short }))} size="sm" />
          <Segmented label="Look at position" value={pos} onChange={setPos} options={PROMPT_TOKENS.map((t, i) => ({ value: i, label: t }))} size="sm" />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 560 250" className="h-auto w-full" role="img" aria-label={`Residual stream values for 5 positions before and after ${s.label}`}>
        <line x1={0} x2={560} y1={y0} y2={y0} stroke={C.grid} />
        {PROMPT_TOKENS.map((t, p) => {
          const gx = 12 + p * 108;
          return (
            <g key={p}>
              {p === pos && <rect x={gx - 6} y={6} width={104} height={218} rx={8} fill={C.blue} opacity={0.08} />}
              {s.after[p].map((a, j) => {
                const b = s.before[p][j];
                const x = gx + j * 24;
                const ya = y0 - a * scale;
                const yb = y0 - b * scale;
                return (
                  <g key={j}>
                    <rect x={r3(x)} y={r3(Math.min(y0, ya))} width={18} height={r3(Math.abs(ya - y0))} fill={C.blue} opacity={0.18} />
                    <rect x={r3(x)} y={r3(Math.min(ya, yb))} width={18} height={r3(Math.max(1, Math.abs(ya - yb)))} fill={C.orange} />
                    <line x1={r3(x - 2)} x2={r3(x + 20)} y1={r3(yb)} y2={r3(yb)} stroke={C.ink} strokeWidth={2} />
                  </g>
                );
              })}
              <text x={gx + 45} y={242} textAnchor="middle" fontSize={13} fontWeight={p === pos ? 700 : 400} fill={C.text}>
                {t}
              </text>
            </g>
          );
        })}
      </svg>
      <Readouts cols={3}>
        <Readout label="Stream size before" value={f2(norm(s.before[pos]))} sub={`position "${PROMPT_TOKENS[pos]}"`} />
        <Readout label="Size of the addition" value={f2(norm(delta))} color={C.orange} sub={s.label} />
        <Readout label="Stream size after" value={f2(norm(s.after[pos]))} />
      </Readouts>
      {weights ? (
        <div className="mt-3">
          <div className="mb-1 text-xs font-medium text-zinc-600">
            Attention moves information BETWEEN positions. &quot;{PROMPT_TOKENS[pos]}&quot; takes a weighted mix of the vectors at these positions (it cannot look ahead):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PROMPT_TOKENS.map((t, j) => (
              <div key={j} className="min-w-14 rounded border border-zinc-200 px-2 py-1 text-center text-xs" style={{ backgroundColor: j <= pos ? seq(weights[j]) : "#f4f4f5", color: j <= pos && weights[j] > 0.55 ? "#ffffff" : "#27272a" }}>
                <div className="font-mono">{t}</div>
                <div className="tabular-nums">{j <= pos ? `${(weights[j] * 100).toFixed(0)}%` : "masked"}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <Narration>
          {s.kind === "ffn"
            ? `The feed-forward layer works on each position on its own. The addition for "${PROMPT_TOKENS[pos]}" depends only on its own vector, nothing from the other words. Switch the position and the other columns do not influence it.`
            : "Position vectors are added once, at the start. After this, only the blocks change the stream."}
        </Narration>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure: training vs generation (causal mask)                        */
/* ------------------------------------------------------------------ */

const TRAIN_IN = ["The", "cat", "sat", "on", "the"];
const TRAIN_OUT = ["cat", "sat", "on", "the", "mat"];

export function TrainVsGenerate() {
  const [mode, setMode] = useState<"train" | "gen">("train");
  const [row, setRow] = useState(3);
  const n = TRAIN_IN.length;
  const used = (i: number) => mode === "train" || i === n - 1;
  return (
    <Figure
      title="One pass: many predictions, or just one"
      caption="The causal mask lets position i look only at positions 0 to i. That is why all rows can be computed at once in training, and why old rows never change in generation."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Mode" value={mode} onChange={setMode} options={[{ value: "train", label: "Training" }, { value: "gen", label: "Generation" }]} size="sm" />
          <Slider label="Inspect position" value={row} onChange={setRow} min={0} max={n - 1} step={1} format={(v) => `${v} (${TRAIN_IN[v]})`} />
        </ControlGrid>
      }
    >
      <div className="grid gap-4 md:grid-cols-[auto_1fr]">
        <div>
          <div className="mb-1 text-xs font-medium text-zinc-600">Attention mask (blue = may look)</div>
          <div className="inline-grid gap-1" style={{ gridTemplateColumns: `3rem repeat(${n}, 2rem)` }}>
            <div />
            {TRAIN_IN.map((t, j) => (
              <div key={j} className="text-center font-mono text-[10px] text-zinc-500">
                {t}
              </div>
            ))}
            {TRAIN_IN.map((t, i) => (
              <div key={i} className="contents">
                <div className="flex items-center justify-end pr-1 font-mono text-[10px] text-zinc-500">{t}</div>
                {TRAIN_IN.map((_, j) => (
                  <div key={j} className="h-8 rounded" style={{ backgroundColor: j <= i ? (i === row ? C.blue : mix("#ffffff", C.blue, 0.35)) : "#f4f4f5", outline: i === row ? `2px solid ${C.blue}` : "none", outlineOffset: -1, opacity: mode === "gen" && i !== n - 1 && i !== row ? 0.5 : 1 }} />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-1.5 text-sm">
          {TRAIN_IN.map((t, i) => (
            <div key={i} className="flex items-start gap-2 rounded border px-2 py-1.5 text-xs" style={{ borderColor: i === row ? C.blue : "#e4e4e7", backgroundColor: used(i) ? "#ffffff" : "#fafafa", color: used(i) ? "#18181b" : "#a1a1aa" }}>
              <span className="w-10 shrink-0 font-mono">pos {i}</span>
              <span>
                sees {TRAIN_IN.slice(0, i + 1).join(" ")}
                {" → "}
                {used(i) ? (
                  <b>{mode === "train" ? `predicts "${TRAIN_OUT[i]}", loss counted` : `predicts "${TRAIN_OUT[i]}", this is the new token`}</b>
                ) : (
                  <span>prediction not needed (we already know the next word)</span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Predictions per forward pass" value={mode === "train" ? String(n) : "1"} color={C.blue} sub={mode === "train" ? "all positions in parallel" : "only the last position"} />
        <Readout label="Next-token targets" value={mode === "train" ? "known" : "unknown"} sub={mode === "train" ? "taken from the training text" : "the model must invent them"} />
        <Readout label="Can run in parallel?" value={mode === "train" ? "yes" : "no"} sub={mode === "train" ? "one pass for the whole text" : "token t+1 needs token t"} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: the generation loop and the KV cache                      */
/* ------------------------------------------------------------------ */

const N0 = PROMPT.length;
const LAYERS = BLOCKS.length;
const CONTEXT_TOKENS = [...PROMPT_TOKENS, ...SCRIPT.map((id) => VOCAB[id])];

function CachePanel({ title, n, i, cached, total }: { title: string; n: number; i: number; cached: boolean; total: number }) {
  return (
    <div className="rounded-lg border border-zinc-200 p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs text-zinc-500">
          running total: <b className="tabular-nums text-zinc-800">{total}</b> position passes
        </div>
      </div>
      <div className="space-y-1">
        {Array.from({ length: n }, (_, r) => {
          const isNew = i === 0 || r === n - 1;
          const color = isNew ? C.blue : cached ? C.green : C.orange;
          const note = i === 0 ? "prefill: computed" : r === n - 1 ? "new token: computed" : cached ? "read from cache" : "computed AGAIN";
          return (
            <div key={r} className="flex items-center gap-2 text-xs">
              <span className="w-10 shrink-0 text-right font-mono">{CONTEXT_TOKENS[r]}</span>
              <div className="flex gap-0.5">
                {["K1", "V1", "K2", "V2"].map((lab) => (
                  <span key={lab} className="w-6 rounded-sm py-0.5 text-center text-[9px] font-semibold text-white" style={{ backgroundColor: color }}>
                    {lab}
                  </span>
                ))}
              </div>
              <span className="text-zinc-500">{note}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function KvCacheLoop() {
  const st = useStepper(SCRIPT.length, { interval: 1600 });
  const i = st.i; // number of tokens generated before this step
  const n = N0 + i; // context length at this step
  const withoutTotal = (i + 1) * N0 + (i * (i + 1)) / 2; // sum of n over steps 0..i
  const withTotal = N0 + i;
  return (
    <Figure
      title="Generation with and without a KV cache"
      caption={`Each square is one K or one V vector in one of the ${LAYERS} layers. Step 1 is the prefill: the whole prompt goes through once. After that, a cache only has to compute the newest token.`}
      controls={<StepControls stepper={st} label={`Step ${i + 1}: context has ${n} tokens, model picks "${VOCAB[SCRIPT[i]]}"`} />}
    >
      <div className="mb-3 rounded border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-sm">
        {CONTEXT_TOKENS.slice(0, n).join(" ")} <span className="rounded bg-blue-100 px-1.5 py-0.5 font-semibold">{VOCAB[SCRIPT[i]]}</span>
        <span className="ml-2 text-xs text-zinc-500">(next token, picked from a script because our toy is not trained)</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <CachePanel title="No cache" n={n} i={i} cached={false} total={withoutTotal} />
        <CachePanel title="With KV cache" n={n} i={i} cached total={withTotal} />
      </div>
      <Readouts cols={4}>
        <Readout label="No cache, total" value={String(withoutTotal)} color={C.orange} sub={"grows like t²"} />
        <Readout label="With cache, total" value={String(withTotal)} color={C.green} sub="grows like t" />
        <Readout label="Cache holds" value={`${n} rows`} sub={`K and V, per layer (${n * LAYERS * 2} vectors)`} />
        <Readout label="Same answer?" value={CACHE_DIFF < 1e-9 ? "yes" : "no"} sub="cached run matches the full run on the prompt" />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: parameters and memory                                     */
/* ------------------------------------------------------------------ */

const PRESETS = {
  gpt2: { d: 768, L: 12, V: 50257, lc: 10 },
  "7b": { d: 4096, L: 32, V: 32000, lc: 12 },
};

function bytes(b: number): string {
  if (b >= 1e12) return `${(b / 1e12).toFixed(2)} TB`;
  if (b >= 1e9) return `${(b / 1e9).toFixed(1)} GB`;
  if (b >= 1e6) return `${(b / 1e6).toFixed(1)} MB`;
  return `${(b / 1e3).toFixed(0)} KB`;
}
function count(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} B`;
  return `${(n / 1e6).toFixed(1)} M`;
}

export function ParamMemory() {
  const [preset, setPreset] = useState<"gpt2" | "7b" | "custom">("gpt2");
  const [d, setD] = useState(768);
  const [L, setL] = useState(12);
  const [vocab, setVocab] = useState(50257);
  const [lc, setLc] = useState(10);
  const apply = (p: "gpt2" | "7b" | "custom") => {
    setPreset(p);
    if (p !== "custom") {
      const x = PRESETS[p];
      setD(x.d);
      setL(x.L);
      setVocab(x.V);
      setLc(x.lc);
    }
  };
  const ctx = 2 ** lc;
  const attn = 4 * L * d * d;
  const ffn = 8 * L * d * d;
  const emb = vocab * d;
  const params = attn + ffn + emb;
  const weightBytes = params * 2;
  const kvToken = 2 * L * d * 2;
  const kvTotal = kvToken * ctx;
  const parts = [
    { label: "Attention (4Ld²)", v: attn, color: C.blue },
    { label: "Feed-forward (8Ld²)", v: ffn, color: C.orange },
    { label: "Embedding (Vd)", v: emb, color: C.aqua },
  ];
  return (
    <Figure
      title="How big is the model, and how big is its cache?"
      caption="Rough formulas: parameters ≈ 12·L·d² + V·d (ignores biases, layer norms and position tables). Weights at 2 bytes each (fp16). KV cache = 2 × L × d × context × 2 bytes per sequence, for full multi-head attention. 1 GB = 10⁹ bytes."
      controls={
        <div className="space-y-3">
          <Segmented label="Preset" value={preset} onChange={apply} options={[{ value: "gpt2", label: "GPT-2 small" }, { value: "7b", label: "7B-class" }, { value: "custom", label: "Custom" }]} size="sm" />
          <ControlGrid cols={2}>
            <Slider label="d_model" value={d} onChange={(v) => { setD(v); setPreset("custom"); }} min={64} max={8192} step={64} format={(v) => String(v)} />
            <Slider label="Layers L" value={L} onChange={(v) => { setL(v); setPreset("custom"); }} min={1} max={96} step={1} format={(v) => String(v)} />
            <Slider label="Vocabulary V" value={vocab} onChange={(v) => { setVocab(v); setPreset("custom"); }} min={1000} max={200000} step={1} format={(v) => v.toLocaleString("en-US")} />
            <Slider label="Context length" value={lc} onChange={(v) => { setLc(v); setPreset("custom"); }} min={7} max={17} step={1} format={(v) => (2 ** v).toLocaleString("en-US")} />
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Parameters" value={count(params)} color={C.blue} sub={"≈ 12·L·d² + V·d"} />
        <Readout label="Weights in fp16" value={bytes(weightBytes)} sub="2 bytes per parameter" />
        <Readout label="KV cache per token" value={bytes(kvToken)} sub={`2 × ${L} × ${d} × 2 bytes`} />
        <Readout label={`KV cache at ${ctx.toLocaleString("en-US")} tokens`} value={bytes(kvTotal)} color={C.orange} sub={`${((kvTotal / weightBytes) * 100).toFixed(1)}% of the weights, per sequence`} />
      </Readouts>
      <div className="mt-3">
        <div className="mb-1 text-xs font-medium text-zinc-600">Where the parameters live</div>
        <div className="flex h-6 overflow-hidden rounded">
          {parts.map((p) => (
            <div key={p.label} style={{ width: `${((p.v / params) * 100).toFixed(2)}%`, backgroundColor: p.color }} title={`${p.label}: ${((p.v / params) * 100).toFixed(1)}%`} />
          ))}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {parts.map((p) => (
            <span key={p.label} className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: p.color }} />
              {p.label}: {((p.v / params) * 100).toFixed(1)}%
            </span>
          ))}
        </div>
      </div>
      <Narration>
        {`Try it: double the context length and the KV cache doubles, but the weights do not change. A model's weights are fixed once; every user's conversation needs its own cache.`}
      </Narration>
    </Figure>
  );
}
