"use client";

import { useMemo, useState } from "react";
import { Arrow, Dot, HLine, Label, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Heatmap, MatrixView } from "@/components/viz/matrix";
import { C, diverging, mix } from "@/components/viz/colors";
import { softmax } from "@/lib/stats";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { ProbBars, bytes, compact, entropy } from "./_shared-b";

type Mat = number[][];

const NEG_INF = -Infinity;

/** Row-wise softmax that treats -Infinity as "masked" (weight exactly 0). */
function softmaxRows(S: Mat): Mat {
  return S.map((row) => {
    const m = Math.max(...row.filter(Number.isFinite));
    const e = row.map((v) => (Number.isFinite(v) ? Math.exp(v - m) : 0));
    const z = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / z);
  });
}

const matmul = (A: Mat, B: Mat): Mat => A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));

// ------------------------------------------------------------------
// 1. Click a token, see where it looks (three hand-built heads).
// ------------------------------------------------------------------

type Head = "coref" | "prev" | "syntax";
type Ending = "tired" | "wide";

const BASE_TOKENS = ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too"];

function headScores(head: Head, ending: Ending, causal: boolean): Mat {
  const n = 11;
  const S: Mat = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const ante = ending === "tired" ? 1 : 5; // "animal" or "street"
  const other = ending === "tired" ? 5 : 1;
  if (head === "prev") {
    for (let i = 0; i < n; i++) {
      S[i][i] = 1;
      S[i][Math.max(0, i - 1)] = 4;
    }
    return S;
  }
  if (head === "coref") {
    for (let i = 0; i < n; i++) S[i][i] = 1.5;
    S[7][ante] = 4.2;
    S[7][other] = 1.6;
    // With the mask on, “it” comes before the last word and cannot use it: both nouns stay equally likely.
    if (causal) S[7][ante] = S[7][other] = 2.9;
    S[7][7] = 1;
    S[10][7] = 2.6;
    S[10][ante] = 2.2;
    S[8][7] = 2.5;
    S[1][0] = 1.5;
    S[5][4] = 1.5;
    return S;
  }
  for (let i = 0; i < n; i++) S[i][i] = 1;
  S[3][1] = 3;
  S[3][5] = 2.6;
  S[2][3] = 3;
  S[1][3] = 2;
  S[5][3] = 2;
  S[8][7] = 2;
  S[8][10] = 2.5;
  S[10][8] = 2.5;
  S[6][3] = 1.5;
  S[6][8] = 1.5;
  return S;
}

const HEADS: Record<Head, { name: string; note: string }> = {
  coref: { name: "Head 1 · what “it” means", note: "finds the noun that “it” stands for" },
  prev: { name: "Head 2 · previous word", note: "each word looks one step back" },
  syntax: { name: "Head 3 · verbs and nouns", note: "verbs find who did it and to what" },
};

export function AttentionExplorer() {
  const [q, setQ] = useState(7);
  const [head, setHead] = useState<Head>("coref");
  const [ending, setEnding] = useState<Ending>("tired");
  const [causal, setCausal] = useState(false);

  const tokens = [...BASE_TOKENS, ending];
  const A = useMemo(() => {
    const S = headScores(head, ending, causal).map((row, i) => row.map((v, j) => (causal && j > i ? NEG_INF : v)));
    return softmaxRows(S);
  }, [head, ending, causal]);
  const row = A[q];
  const top = row.indexOf(Math.max(...row));

  const W = 780;
  const X = (i: number) => 38 + (i * (W - 76)) / 10;
  const baseY = 150;

  const narr =
    head === "coref" && q === 7 && causal
      ? `With the causal mask on, “it” cannot see the last word, because that word comes later. So it cannot decide: “animal” and “street” get ${fmt(row[1] * 100, 0)}% each. Change the last word and nothing moves for “it”.`
      : head === "coref" && q === 7
      ? `“it” puts ${fmt(row[top] * 100, 0)}% of its attention on “${tokens[top]}”. Change the last word to “${
          ending === "tired" ? "wide" : "tired"
        }” and watch the thick arc jump: the same “it” now means something else, and only the other words can tell.`
      : `“${tokens[q]}” looks most at “${tokens[top]}” (${fmt(row[top] * 100, 0)}%). ${HEADS[head].name.split("·")[1].trim()}: ${HEADS[head].note}.${
          causal ? " With the causal mask, words to the right are hidden (share exactly 0)." : ""
        }`;

  return (
    <Figure
      title="Click a word to see where it looks"
      caption={
        <>
          The clicked word asks the question (<strong>query</strong>). The arcs show what share it gives each word’s label (<strong>key</strong>).
          The shares add up to 1. Switch heads to see other ways of looking. The scores are set by hand, then put through a real softmax, to copy
          patterns seen in trained models.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Attention head"
              value={head}
              onChange={setHead}
              size="sm"
              options={(Object.keys(HEADS) as Head[]).map((h) => ({ value: h, label: HEADS[h].name }))}
            />
            <Segmented
              label="…because it was too"
              value={ending}
              onChange={setEnding}
              options={[
                { value: "tired", label: "tired" },
                { value: "wide", label: "wide" },
              ]}
            />
          </ControlGrid>
          <Toggle label="Causal mask (no peeking to the right)" checked={causal} onChange={setCausal} />
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} 190`} className="block h-auto w-full min-w-[36rem]" role="img" aria-label="Arcs from the selected word to the words it looks at">
          {row.map((w, j) => {
            if (w < 0.01) return null;
            const x1 = X(q);
            const x2 = X(j);
            const h = j === q ? 30 : 22 + Math.abs(x2 - x1) * 0.32;
            const d = j === q ? `M${x1 - 8},${baseY - 16} C${x1 - 22},${baseY - 16 - h} ${x1 + 22},${baseY - 16 - h} ${x1 + 8},${baseY - 16}` : `M${x1},${baseY - 16} Q${(x1 + x2) / 2},${baseY - 16 - h * 1.6} ${x2},${baseY - 16}`;
            return <path key={j} d={d} fill="none" stroke={C.orange} strokeWidth={1 + 9 * w} strokeOpacity={0.25 + 0.75 * w} strokeLinecap="round" style={{ transition: "stroke-width 250ms, stroke-opacity 250ms" }} />;
          })}
          {tokens.map((t, j) => {
            const w = row[j];
            const fill = j === q ? C.indigo : mix("#ffffff", C.orange, Math.min(1, w * 1.4));
            const masked = causal && j > q;
            return (
              <g key={j} onClick={() => setQ(j)} style={{ cursor: "pointer" }} opacity={masked ? 0.35 : 1}>
                <rect x={X(j) - 33} y={baseY - 15} width={66} height={30} rx={8} fill={fill} stroke={j === q ? C.ink : "#e4e4e7"} strokeWidth={j === q ? 2 : 1} style={{ transition: "fill 250ms" }} />
                <text x={X(j)} y={baseY + 4} textAnchor="middle" fontSize={12.5} fontFamily="ui-monospace, monospace" fill={j === q || w > 0.45 ? "#ffffff" : C.ink}>
                  {t}
                </text>
                <text x={X(j)} y={baseY + 32} textAnchor="middle" fontSize={11} fontFamily="ui-monospace, monospace" fill={C.muted}>
                  {masked ? "masked" : `${fmt(w * 100, 0)}%`}
                </text>
                <title>{`Make “${t}” the query`}</title>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 flex justify-center">
        <Heatmap
          data={A}
          rowLabels={tokens}
          colLabels={tokens}
          cellSize={30}
          showValues={false}
          color={(v) => mix("#ffffff", C.orange, Math.min(1, v * 1.3))}
          format={(v) => `${fmt(v * 100, 1)}%`}
          highlight={(i) => i === q}
        />
      </div>
      <p className="mt-1 text-center text-[11.5px] text-zinc-500">All shares at once: each row is the word asking, each column the word looked at. Each row adds up to 1.</p>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Scaled dot-product attention, one stage at a time.
// ------------------------------------------------------------------

const TOK4 = ["the", "cat", "sat", "down"];
const Q0: Mat = [
  [1.0, 0.2],
  [0.1, 1.3],
  [0.9, 0.9],
  [-0.6, 1.0],
];
const K0: Mat = [
  [1.2, 0.0],
  [0.0, 1.1],
  [0.7, 0.7],
  [-0.9, 0.4],
];
// Values are RGB colors, so the output of attention is a visible color blend.
const V0: Mat = [
  [0.93, 0.27, 0.2],
  [0.15, 0.49, 0.88],
  [0.0, 0.72, 0.58],
  [0.95, 0.65, 0.0],
];
const DK = 2;

const rgb = (v: readonly number[]) => `rgb(${v.map((x) => Math.round(255 * Math.max(0, Math.min(1, x)))).join(",")})`;

const STAGES = [
  { name: "Q, K, V" },
  { name: "Scores S = QKᵀ" },
  { name: "Scale ÷ √d_k" },
  { name: "Mask" },
  { name: "Softmax (rows)" },
  { name: "Output = A·V" },
];

function Swatch({ v, label }: { v: readonly number[]; label?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="size-5 rounded-md ring-1 ring-zinc-300 transition-colors duration-300" style={{ background: rgb(v) }} />
      {label && <span className="font-mono text-[11px] text-zinc-500">{label}</span>}
    </div>
  );
}

export function ScaledDotProductLab() {
  const [Q, setQ] = useState<Mat>(Q0);
  const [K, setK] = useState<Mat>(K0);
  const [causal, setCausal] = useState(false);
  const [sel, setSel] = useState(2);
  const st = useStepper(STAGES.length, { interval: 1800 });
  const stage = st.i;

  const S = matmul(Q, transpose(K));
  const Ssc = S.map((r) => r.map((v) => v / Math.sqrt(DK)));
  const Smask = Ssc.map((r, i) => r.map((v, j) => (causal && j > i ? NEG_INF : v)));
  const A = softmaxRows(Smask);
  const O = matmul(A, V0);

  const f2 = (v: number) => (Number.isFinite(v) ? fmt(v, 2) : "−∞");
  const ring = (i: number) => (i === sel ? C.ink : undefined);
  const scoreColor = (v: number) => (Number.isFinite(v) ? diverging(v / 2) : "#e4e4e7");

  const narr = [
    `Each token has a query (its question), a key (its label) and a value (what it passes on). Queries and keys have 2 numbers here (d_k = 2), so you can drag them in the plot. Values are colors.`,
    `S[i][j] = qᵢ · kⱼ. Row “${TOK4[sel]}”: ${K.map((k, j) => `${f2(Q[sel][0])}·${f2(k[0])} + ${f2(Q[sel][1])}·${f2(k[1])} = ${f2(S[sel][j])}`).slice(0, 2).join(";  ")} … A score is big when the key points the same way as the query and is long.`,
    `Divide by √d_k = √${DK} ≈ ${fmt(Math.sqrt(DK), 3)}. Scores tend to grow as vectors get longer, about like √d_k. Dividing stops softmax from giving nearly everything to one key.`,
    causal
      ? "Causal mask: every score above the diagonal becomes −∞, so token i can see only tokens 0 to i. This is what lets a model learn to predict the next token."
      : "No mask: every token may look at every other one, in both directions. Turn on the causal mask to see the hidden triangle.",
    `Softmax each row: the shares are positive and add up to 1. “${TOK4[sel]}” gives ${A[sel].map((a, j) => `${fmt(a * 100, 0)}% on “${TOK4[j]}”`).join(", ")}.`,
    `Output: mix the values using the shares (row i = Σⱼ Aᵢⱼ vⱼ, where Σ means add up). The new color of “${TOK4[sel]}” is a blend of the colors it looked at.`,
  ][stage];

  return (
    <Figure
      title="Attention for four words, one step at a time"
      caption={
        <>
          Press through the steps. Choose a token to follow. Drag its orange <strong>query</strong> or any blue <strong>key</strong> and every table
          updates. Each value is a color (red, green, blue), so each output is the color mix that token collected.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Segmented label="Follow token" value={sel} onChange={setSel} size="sm" options={TOK4.map((t, i) => ({ value: i, label: t }))} />
            <Toggle label="Causal mask" checked={causal} onChange={setCausal} />
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setQ(Q0);
                setK(K0);
              }}
            >
              Reset vectors
            </Button>
          </div>
          <StepControls stepper={st} label={`Stage ${stage + 1} of ${STAGES.length}: ${STAGES[stage].name}`} />
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
        <div>
          <Plot x={[-1.6, 1.6]} y={[-1.2, 1.6]} equal width={340} height={300} axes="origin" ariaLabel="Query and key vectors in 2D">
            {(s) => (
              <>
                {K.map((k, j) => (
                  <Arrow key={`k${j}`} s={s} to={[k[0], k[1]]} color={C.blue} width={2.2} label={`k:${TOK4[j]}`} opacity={0.45 + 0.55 * A[sel][j]} />
                ))}
                <Arrow s={s} to={[Q[sel][0], Q[sel][1]]} color={C.orange} width={3} label={`q:${TOK4[sel]}`} />
                {K.map((k, j) => (
                  <DragPoint
                    key={`dk${j}`}
                    s={s}
                    x={k[0]}
                    y={k[1]}
                    r={5}
                    color={C.blue}
                    label={`Key of ${TOK4[j]}`}
                    onChange={(x, y) => setK(K.map((r, jj) => (jj === j ? [x, y] : r)))}
                  />
                ))}
                <DragPoint
                  s={s}
                  x={Q[sel][0]}
                  y={Q[sel][1]}
                  r={6}
                  color={C.orange}
                  label={`Query of ${TOK4[sel]}`}
                  onChange={(x, y) => setQ(Q.map((r, i) => (i === sel ? [x, y] : r)))}
                />
              </>
            )}
          </Plot>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {V0.map((v, j) => (
              <Swatch key={j} v={v} label={`v:${TOK4[j]}`} />
            ))}
          </div>
        </div>
        <div className="space-y-4 overflow-x-auto">
          <div className="flex flex-wrap items-start gap-4">
            <MatrixView data={Q} size="sm" label="Q (4×2)" rowLabels={TOK4} cellStyle={(i) => ({ ring: ring(i), bg: i === sel ? mix("#ffffff", C.orange, 0.25) : undefined })} />
            <MatrixView data={K} size="sm" label="K (4×2)" rowLabels={TOK4} cellStyle={() => ({ bg: mix("#ffffff", C.blue, 0.15) })} />
            <MatrixView
              data={V0.map((r) => r.map((v) => fmt(v, 2)))}
              size="sm"
              label="V (4×3) = colors"
              rowLabels={TOK4}
            />
          </div>
          {stage >= 1 && (
            <div className="pi-pop flex flex-wrap items-start gap-4">
              <MatrixView
                data={(stage >= 3 ? Smask : stage >= 2 ? Ssc : S).map((r) => r.map(f2))}
                size="sm"
                rowLabels={TOK4}
                colLabels={TOK4}
                label={stage >= 3 ? (causal ? "masked scores" : "scaled scores (no mask)") : stage >= 2 ? "S / √2" : "S = QKᵀ (4×4)"}
                cellStyle={(i, j) => ({ bg: scoreColor((stage >= 3 ? Smask : stage >= 2 ? Ssc : S)[i][j]), ring: ring(i) })}
              />
              {stage >= 4 && (
                <div className="pi-pop">
                  <Heatmap
                    data={A}
                    rowLabels={TOK4}
                    colLabels={TOK4}
                    cellSize={40}
                    color={(v) => mix("#ffffff", C.orange, Math.min(1, v * 1.25))}
                    format={(v) => fmt(v, 2)}
                    highlight={(i) => i === sel}
                  />
                  <div className="mt-1 text-center text-xs font-medium text-zinc-500">A = softmax (rows sum to 1)</div>
                </div>
              )}
            </div>
          )}
          {stage >= 5 && (
            <div className="pi-pop flex flex-wrap items-center gap-3 rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200">
              <MatrixView data={O.map((r) => r.map((v) => fmt(v, 2)))} size="sm" rowLabels={TOK4} label="output = A·V (4×3)" cellStyle={(i) => ({ ring: ring(i) })} />
              <div className="flex flex-col gap-1.5">
                {O.map((o, i) => (
                  <Swatch key={i} v={o} label={`out:${TOK4[i]}`} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Why divide by sqrt(d)?
// ------------------------------------------------------------------

const NKEYS = 8;

export function WhyScaleLab() {
  const [logd, setLogd] = useState(7);
  const [seed, setSeed] = useState(1);
  const d = 2 ** logd;

  const { raw, scaled } = useMemo(() => {
    const r = mulberry32(seed * 7919 + d);
    const q = Array.from({ length: d }, () => randn(r));
    const logits = Array.from({ length: NKEYS }, () => {
      let s = 0;
      for (let i = 0; i < d; i++) s += q[i] * randn(r);
      return s;
    });
    return { raw: logits, scaled: logits.map((v) => v / Math.sqrt(d)) };
  }, [d, seed]);

  const pRaw = softmax(raw);
  const pSc = softmax(scaled);
  const sd = (xs: number[]) => Math.sqrt(xs.reduce((a, b) => a + b * b, 0) / xs.length);
  const grad = (p: number[]) => Math.max(...p.map((x) => x * (1 - x)));
  const items = (p: number[]) => p.map((v, j) => ({ label: `key ${j + 1}`, p: v }));

  return (
    <Figure
      title="Why divide by √d? Watch one key take everything"
      caption={
        <>
          One random query is scored against 8 random keys (their numbers have mean 0 and variance 1). Increase d_k. On the left, without dividing,
          the scores spread like √d, one bar takes nearly everything, and the training signal p(1 − p), where p is a share, shrinks towards zero. On
          the right, dividing by √d keeps the spread near 1.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Numbers per vector d_k" value={logd} min={1} max={10} step={1} onChange={setLogd} format={(v) => `${2 ** v}`} />
            <div className="flex items-end justify-end">
              <Button onClick={() => setSeed(newSeed())}>New random q and keys</Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Score spread, not divided" value={fmt(sd(raw), 2)} sub={`theory √d = ${fmt(Math.sqrt(d), 1)}`} color={C.red} />
            <Readout label="Score spread, divided" value={fmt(sd(scaled), 2)} sub="theory 1" color={C.blue} />
            <Readout label="Biggest gradient, not divided" value={grad(pRaw) < 1e-4 ? grad(pRaw).toExponential(1) : fmt(grad(pRaw), 3)} sub="max p(1 − p)" />
            <Readout label="Biggest gradient, divided" value={fmt(grad(pSc), 3)} sub="max p(1 − p)" />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <div className="mb-2 text-[13px] font-semibold text-zinc-800">
            softmax(q·k) <span className="font-normal text-zinc-500">· entropy {fmt(entropy(pRaw), 2)} nats</span>
          </div>
          <ProbBars items={items(pRaw)} max={1} color={C.red} />
        </div>
        <div>
          <div className="mb-2 text-[13px] font-semibold text-zinc-800">
            softmax(q·k / √d) <span className="font-normal text-zinc-500">· entropy {fmt(entropy(pSc), 2)} nats</span>
          </div>
          <ProbBars items={items(pSc)} max={1} color={C.blue} />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Sinusoidal positional encodings.
// ------------------------------------------------------------------

const PE_D = 48;
const PE_N = 32;
const omega = (i: number) => 1 / 10000 ** ((2 * i) / PE_D);
const pe = (pos: number, dim: number) => (dim % 2 === 0 ? Math.sin(pos * omega(dim / 2)) : Math.cos(pos * omega((dim - 1) / 2)));
const PE_MAT: Mat = Array.from({ length: PE_N }, (_, p) => Array.from({ length: PE_D }, (_, k) => pe(p, k)));

export function PositionalEncodingLab() {
  const [pos, setPos] = useState(5);
  const [pair, setPair] = useState(1);
  const [shift, setShift] = useState(3);

  const w = omega(pair);
  const sim = Array.from({ length: 64 }, (_, q) => {
    let s = 0;
    for (let k = 0; k < PE_D; k++) s += pe(pos, k) * pe(q, k);
    return s / (PE_D / 2);
  });
  const cell = 9;
  const pt = (p: number): [number, number] => [Math.sin(p * w), Math.cos(p * w)];

  return (
    <Figure
      title="Positions as a clock with 24 hands"
      caption={
        <>
          Left: one row for each position 0–31, with 48 numbers in each row. Two columns (sin, cos) make one clock hand. The first hands turn fast,
          the last hardly move. Right: one hand. Stepping k positions forward turns it by the same angle k·ω (ω is its speed), wherever you start.
          So “k apart” looks the same everywhere.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Position p" value={pos} min={0} max={PE_N - 1} step={1} onChange={setPos} />
            <Slider label="Which hand i" value={pair} min={0} max={PE_D / 2 - 1} step={1} onChange={setPair} format={(v) => `${v} (slots ${2 * v}, ${2 * v + 1})`} />
            <Slider label="Steps forward k" value={shift} min={0} max={8} step={1} onChange={setShift} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Speed ω = 10000^(−2i/d)" value={fmt(w, 4)} />
            <Readout label="One full turn 2π/ω" value={`${fmt((2 * Math.PI) / w, 1)} positions`} />
            <Readout label="Turn after k steps" value={`${fmt((((shift * w * 180) / Math.PI) % 360 + 360) % 360, 1)}°`} color={C.orange} />
            <Readout label="PE(p)·PE(p+1) / 24" value={fmt(sim[pos + 1], 3)} sub="similarity of neighbors" />
          </Readouts>
        </div>
      }
    >
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${PE_D * cell + 34} ${PE_N * cell + 20}`} className="block h-auto w-full min-w-[22rem] max-sm:min-w-[30rem]" role="img" aria-label="Table of positional encoding numbers shown as colors">
            {PE_MAT.map((r, p) =>
              r.map((v, k) => <rect key={`${p}-${k}`} x={30 + k * cell} y={p * cell} width={cell} height={cell} fill={diverging(v)} />),
            )}
            <rect x={29} y={pos * cell - 0.5} width={PE_D * cell + 2} height={cell + 1} fill="none" stroke={C.ink} strokeWidth={1.8} />
            <rect x={30 + 2 * pair * cell} y={-0.5} width={2 * cell} height={PE_N * cell + 1} fill="none" stroke={C.orange} strokeWidth={1.8} />
            {[0, 8, 16, 24, 31].map((p) => (
              <text key={p} x={26} y={p * cell + 7.5} textAnchor="end" fontSize={8} fill={C.muted}>
                {p}
              </text>
            ))}
            <text x={30} y={PE_N * cell + 14} fontSize={9} fill={C.muted}>
              slot 0 (fast)
            </text>
            <text x={30 + PE_D * cell} y={PE_N * cell + 14} fontSize={9} fill={C.muted} textAnchor="end">
              slot 47 (slow)
            </text>
          </svg>
        </div>
        <div>
          <Plot x={[-1.35, 1.35]} y={[-1.35, 1.35]} equal width={300} height={290} axes="none" grid={false} ariaLabel="One clock hand made from a sine and cosine pair">
            {(s) => (
              <>
                <circle cx={s.x(0)} cy={s.y(0)} r={s.kx} fill="none" stroke={C.grid} strokeWidth={1.5} />
                {Array.from({ length: PE_N }, (_, p) => (
                  <Dot key={p} s={s} x={pt(p)[0]} y={pt(p)[1]} r={2.4} color={C.faint} stroke="none" />
                ))}
                <Arrow s={s} to={pt(pos)} color={C.blue} label={`p=${pos}`} />
                <Arrow s={s} to={pt(pos + shift)} color={C.orange} dash="5 4" label={shift === 0 ? undefined : `p+${shift}`} />
                <Label s={s} x={0} y={-1.25} anchor="middle" color={C.muted} size={11}>
                  (sin pω, cos pω) for hand {pair}
                </Label>
              </>
            )}
          </Plot>
        </div>
      </div>
      <div className="mt-2">
        <Plot x={[0, 63]} y={[-0.5, 1.05]} height={170} xLabel="other position q" yLabel="similarity" ariaLabel="How similar each position is to position p">
          {(s) => (
            <>
              <HLine s={s} y={0} color={C.faint} />
              <VLine s={s} x={pos} color={C.ink} dash="3 3" />
              <Polyline s={s} points={sim.map((v, q) => [q, v] as [number, number])} color={C.blue} width={2.25} />
            </>
          )}
        </Plot>
        <p className="text-center text-[11.5px] text-zinc-500">Similarity of positions p and q (dot product ÷ 24). It peaks at q = p and depends only on the distance between them.</p>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. A transformer block with the tensor shape at every stage.
// ------------------------------------------------------------------

const DMODELS = [128, 256, 512, 768, 1024, 2048, 4096];
const HEADS_N = [1, 2, 4, 8, 12, 16, 32];

type StageId = "emb" | "qkv" | "scores" | "attnout" | "norm1" | "ffn" | "norm2";

export function TransformerBlockLab() {
  const [B, setB] = useState(8);
  const [logn, setLogn] = useState(9);
  const [di, setDi] = useState(2);
  const [hi, setHi] = useState(3);
  const [stage, setStage] = useState<StageId>("scores");

  const n = 2 ** logn;
  const d = DMODELS[di];
  const h = HEADS_N[hi];
  const dk = d / h;
  const dff = 4 * d;
  const ok = Number.isInteger(dk);

  const attnParams = 4 * d * d + 4 * d;
  const ffnParams = 2 * d * dff + dff + d;
  const lnParams = 4 * d;
  const total = attnParams + ffnParams + lnParams;
  const linMacs = 4 * n * d * d + 2 * n * d * dff;
  const quadMacs = 2 * n * n * d;
  const quadShare = quadMacs / (linMacs + quadMacs);
  const scoreMem = B * h * n * n * 2;

  const stages: { id: StageId; name: string; shape: string; color: string; note: string }[] = [
    { id: "emb", name: "Token embedding + positional encoding", shape: `(${B}, ${n}, ${d})`, color: C.aqua, note: `Each of the ${n} tokens becomes a list of ${d} numbers. Position information is added so that word order is not lost.` },
    {
      id: "qkv",
      name: "Make Q, K, V and split into heads",
      shape: `(${B}, ${h}, ${n}, ${fmt(dk, 0)}) ×3`,
      color: C.blue,
      note: `Three tables of d×d weights turn every token into q, k and v. The ${d} numbers are split into ${h} heads of d_k = ${fmt(dk, 1)}. Weights: 3d² = ${compact(3 * d * d)}.`,
    },
    {
      id: "scores",
      name: "Scores QKᵀ/√d_k → softmax",
      shape: `(${B}, ${h}, ${n}, ${n})`,
      color: C.red,
      note: `The only n×n table in the model: ${compact(B * h * n * n)} numbers = ${bytes(scoreMem)} for this batch, at 2 bytes each (fp16). Double n and it gets four times bigger. (FlashAttention never stores it whole.)`,
    },
    {
      id: "attnout",
      name: "Weighted sum of V, concat heads, W_O",
      shape: `(${B}, ${n}, ${d})`,
      color: C.blue,
      note: `Each head returns n rows of d_k numbers. Gluing ${h} heads gives back d = ${d}. Then W_O (d×d weights) mixes them.`,
    },
    { id: "norm1", name: "Add & LayerNorm", shape: `(${B}, ${n}, ${d})`, color: C.violet, note: "Add the input back: x + Attention(x). Then layer normalization rescales each token’s numbers. The shape does not change." },
    {
      id: "ffn",
      name: "Feed-forward: Linear → GELU → Linear",
      shape: `(${B}, ${n}, ${dff}) → (${B}, ${n}, ${d})`,
      color: C.green,
      note: `Run on each token separately. It widens to d_ff = 4d = ${dff} numbers, then narrows back. It holds about two thirds of the block’s weights (${compact(ffnParams)}).`,
    },
    { id: "norm2", name: "Add & LayerNorm", shape: `(${B}, ${n}, ${d})`, color: C.violet, note: "Add back and rescale a second time. The output has the same shape as the input, so blocks can be stacked." },
  ];
  const cur = stages.find((s) => s.id === stage) ?? stages[0];

  return (
    <Figure
      title="One transformer block, with the tensor shape at every stage"
      caption={
        <>
          Click a stage to see what it does. Shapes are written (texts in the batch, tokens, numbers). Then make the sequence longer: only the score
          table grows with n×n. The bar shows that part’s share of the work. It takes the lead once n passes 6·d.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={4}>
            <Slider label="Texts at once B" value={B} min={1} max={64} step={1} onChange={setB} />
            <Slider label="Tokens n" value={logn} min={4} max={15} step={1} onChange={setLogn} format={(v) => `${2 ** v}`} />
            <Slider label="Numbers per token d" value={di} min={0} max={DMODELS.length - 1} step={1} onChange={setDi} format={(v) => `${DMODELS[v]}`} />
            <Slider label="Heads h" value={hi} min={0} max={HEADS_N.length - 1} step={1} onChange={setHi} format={(v) => `${HEADS_N[v]}`} hint={ok ? `d_k = ${dk}` : "h must divide d"} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Weights per block" value={compact(total)} sub={`attn ${compact(attnParams)} · FFN ${compact(ffnParams)}`} />
            <Readout label="Work that grows like n" value={compact(linMacs)} sub="multiply-adds: 4nd² + 2n·d·d_ff" color={C.blue} />
            <Readout label="Work that grows like n²" value={compact(quadMacs)} sub="QKᵀ and A·V: 2n²d" color={C.red} />
            <Readout label="Memory for scores" value={bytes(scoreMem)} sub="B·h·n² in fp16" color={C.red} />
          </Readouts>
        </div>
      }
    >
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="space-y-1.5">
          {stages.map((s, k) => (
            <div key={s.id}>
              <button
                type="button"
                onClick={() => setStage(s.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition-all duration-200 ${
                  stage === s.id ? "bg-white shadow-sm ring-2 ring-zinc-900" : "bg-white ring-1 ring-zinc-200 hover:ring-indigo-300"
                }`}
                style={{ borderLeft: `5px solid ${s.color}` }}
              >
                <span className="font-medium text-zinc-800">{s.name}</span>
                <span className="shrink-0 font-mono text-[11.5px] text-zinc-600">{s.shape}</span>
              </button>
              {k < stages.length - 1 && <div className="ml-6 h-2 w-px bg-zinc-300" />}
            </div>
          ))}
          <div className="pt-1 text-[11.5px] text-zinc-500">
            This is the original order (post-LN). Many newer models rescale first (pre-LN): x + Attn(LN(x)), then x + FFN(LN(x)). The block is repeated many times.
          </div>
        </div>
        <div className="space-y-4">
          <Narration>{cur.note}</Narration>
          <div>
            <div className="mb-1 flex justify-between text-[12px] font-medium text-zinc-600">
              <span>Work per block</span>
              <span className="font-mono">{fmt(quadShare * 100, 0)}% grows like n²</span>
            </div>
            <div className="flex h-6 overflow-hidden rounded-lg ring-1 ring-zinc-200">
              <div className="transition-[width] duration-300" style={{ width: `${(1 - quadShare) * 100}%`, background: C.blue }} />
              <div className="transition-[width] duration-300" style={{ width: `${quadShare * 100}%`, background: C.red }} />
            </div>
            <Legend
              className="mt-1.5"
              items={[
                { label: "projections + FFN  O(n·d²)", color: C.blue, shape: "box" },
                { label: "scores + weighted sum  O(n²·d)", color: C.red, shape: "box" },
              ]}
            />
          </div>
          <div className="rounded-xl bg-zinc-50 p-3 text-[12.5px] leading-relaxed text-zinc-600 ring-1 ring-zinc-200">
            At n = {n} and d = {d}: n² work ÷ n work = 2n²d / 12nd² = n/(6d) = <span className="font-mono font-semibold text-zinc-900">{fmt(n / (6 * d), 2)}</span>.
            {n / (6 * d) > 1 ? " Long text: the scores and mixing are the bigger part." : " Short text: the projections and FFN are the bigger part."}
          </div>
        </div>
      </div>
    </Figure>
  );
}
