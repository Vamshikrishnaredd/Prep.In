"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Heatmap } from "@/components/viz/matrix";
import { C, diverging } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import {
  LORA_FRACTION,
  TOY_ALPHA,
  TOY_A,
  TOY_B_TRAINED,
  TOY_B_ZERO,
  TOY_R,
  TOY_W,
  TOY_X,
  TRAIN_BYTES,
  TRAIN_PARTS,
  errorByRank,
  loraParams,
  lowRank,
  makeUpdate,
  makeWeights,
  matMul,
  matVec,
  memoryGB,
  quantize,
} from "./fine-tuning-lora-core";

/* ------------------------------------------------------------------ */
/* Figure 1: decision guide                                            */
/* ------------------------------------------------------------------ */

type YN = "yes" | "no";

const QUESTIONS = [
  { id: "facts", text: "Must the answer use private or fresh facts, ideally with a citation?" },
  { id: "prompt", text: "Does a clear instruction plus 3 to 5 examples in the prompt already give the behaviour you want?" },
  { id: "style", text: "Do you need one exact format, tone or narrow skill on every call, over thousands of calls?" },
  { id: "cost", text: "Are long prompts making calls slow or expensive?" },
] as const;

type Answers = Record<(typeof QUESTIONS)[number]["id"], YN>;

function recommend(a: Answers): { title: string; color: string; body: string } {
  if (a.facts === "yes") {
    const extra = a.style === "yes" || a.cost === "yes";
    return {
      title: extra ? "RAG first, then maybe a light fine-tune for style" : "RAG",
      color: C.blue,
      body: extra
        ? "Facts belong in a retrieval index, where you can update and cite them. If the format or tone is still shaky, fine-tune a small adapter for behaviour only, not for facts."
        : "Keep the facts outside the model and fetch the right chunks at question time. Updating a document is instant; retraining is not. Retrieval also gives you the citation.",
    };
  }
  if (a.prompt === "yes") {
    return {
      title: "Prompting",
      color: C.green,
      body: "Instructions plus a few examples already work, so stop here. Prompting costs nothing to set up and is easy to change. Revisit fine-tuning only if prompts grow long or you need lower latency.",
    };
  }
  if (a.style === "yes" || a.cost === "yes") {
    return {
      title: "Fine-tuning (LoRA)",
      color: C.orange,
      body: "You need behaviour that prompts cannot hold reliably: an exact output format, a house style, or a narrow skill done the same way every time. Training moves that into the weights, which also shortens prompts and speeds up calls.",
    };
  }
  return {
    title: "Prompting first, and collect examples",
    color: C.green,
    body: "Nothing here demands fine-tuning yet. Improve the prompt, add an evaluation set, and log good and bad outputs. If the gap stays, that log becomes your fine-tuning data.",
  };
}

export function DecisionGuide() {
  const [a, setA] = useState<Answers>({ facts: "no", prompt: "no", style: "yes", cost: "no" });
  const rec = recommend(a);
  return (
    <Figure
      title="Figure 1. RAG, prompting or fine-tuning?"
      caption="Answer the four questions in order. The first question that fires wins: facts point to RAG, a working prompt points to prompting, and only then does fine-tuning make sense."
    >
      <div className="space-y-3">
        {QUESTIONS.map((q, i) => (
          <div key={q.id} className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 text-sm text-zinc-800">
              <span className="mr-2 font-semibold text-zinc-500">{i + 1}.</span>
              {q.text}
            </p>
            <Segmented
              options={[
                { value: "yes", label: "Yes" },
                { value: "no", label: "No" },
              ]}
              value={a[q.id]}
              onChange={(v) => setA((prev) => ({ ...prev, [q.id]: v as YN }))}
              size="sm"
            />
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border-2 p-4" style={{ borderColor: rec.color }}>
        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Recommendation</div>
        <div className="mt-1 text-xl font-semibold" style={{ color: rec.color }}>
          {rec.title}
        </div>
        <p className="mt-1 text-sm text-zinc-700">{rec.body}</p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: memory calculator                                         */
/* ------------------------------------------------------------------ */

const PART_COLORS = [C.blue, C.orange, C.violet, C.magenta, C.red];
const GPU_GB = 80;

export function MemoryCalculator() {
  const [b, setB] = useState(7);
  const m = memoryGB(b);
  const scaleMax = Math.max(m.full, GPU_GB) * 1.05;
  const pctOf = (gb: number) => `${((gb / scaleMax) * 100).toFixed(2)}%`;
  const rows = [
    { label: "Inference (bf16)", gb: m.inference, color: C.green },
    { label: "Full fine-tune", gb: m.full, color: C.red },
    { label: "LoRA (bf16 base)", gb: m.lora, color: C.orange },
    { label: "QLoRA (4-bit base)", gb: m.qlora, color: C.blue },
  ];
  return (
    <Figure
      title="Figure 2. How much GPU memory does it take?"
      caption={`Rule of thumb for mixed-precision training with Adam, before activations: ${TRAIN_BYTES} bytes per parameter. LoRA rows assume adapters on ${LORA_FRACTION * 100}% of the parameters. 1 GB here means 10⁹ bytes.`}
      controls={
        <div className="space-y-3">
          <Slider label="Model size (billions of parameters)" value={b} onChange={setB} min={1} max={70} step={1} format={(v) => `${v}B`} />
          <Segmented
            label="Presets"
            options={[1, 7, 13, 70].map((v) => ({ value: String(v), label: `${v}B` }))}
            value={String(b)}
            onChange={(v) => setB(Number(v))}
            size="sm"
          />
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="Inference" value={`${fmt(m.inference, 1)} GB`} sub="2 bytes per weight" color={C.green} />
        <Readout label="Full fine-tune" value={`${fmt(m.full, 0)} GB`} sub={`${TRAIN_BYTES} bytes per weight`} color={C.red} />
        <Readout label="QLoRA" value={`${fmt(m.qlora, 1)} GB`} sub="4-bit base + adapters" color={C.blue} />
      </Readouts>
      <div className="mt-4 space-y-3">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="mb-1 flex justify-between text-xs text-zinc-600">
              <span>{r.label}</span>
              <span className="font-mono">{fmt(r.gb, 1)} GB</span>
            </div>
            <div className="relative h-6 w-full overflow-hidden rounded bg-zinc-100">
              {r.label === "Full fine-tune" ? (
                <div className="flex h-full" style={{ width: pctOf(r.gb) }}>
                  {TRAIN_PARTS.map((p, i) => (
                    <div
                      key={p.key}
                      title={`${p.label}: ${fmt(b * p.bytes, 1)} GB`}
                      style={{ width: `${((p.bytes / TRAIN_BYTES) * 100).toFixed(2)}%`, backgroundColor: PART_COLORS[i] }}
                    />
                  ))}
                </div>
              ) : (
                <div className="h-full" style={{ width: pctOf(r.gb), backgroundColor: r.color }} />
              )}
              <div className="absolute inset-y-0 w-0.5 bg-zinc-900" style={{ left: pctOf(GPU_GB) }} title={`${GPU_GB} GB GPU`} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
        {TRAIN_PARTS.map((p, i) => (
          <span key={p.key} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: PART_COLORS[i] }} />
            {p.label}: {p.bytes} B
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-0.5 bg-zinc-900" />
          {GPU_GB} GB GPU
        </span>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: LoRA shapes and parameter counts                          */
/* ------------------------------------------------------------------ */

const SIZES = [512, 1024, 2048, 4096, 8192];

function vecText(v: number[]): string {
  return `[${v.map((x) => fmt(x, 2, true)).join(", ")}]`;
}

export function LoraShapes() {
  const [r, setR] = useState(8);
  const [d, setD] = useState(4096);
  const [stage, setStage] = useState("start");
  const p = loraParams(d, d, r);
  const S = 150;
  const thick = Math.max(2, Math.round((S * r) / d));
  const x0 = 10;
  const xB = x0 + S + 50;
  const xA = xB + thick + 50;
  const W = xA + S + 10;

  const scale = TOY_ALPHA / TOY_R;
  const B = stage === "start" ? TOY_B_ZERO : TOY_B_TRAINED;
  const BA = matMul(B, TOY_A);
  const base = matVec(TOY_W, TOY_X);
  const delta = matVec(BA, TOY_X).map((v) => v * scale);
  const adapterY = base.map((v, i) => v + delta[i]);
  const merged = TOY_W.map((row, i) => row.map((v, j) => v + scale * BA[i][j]));
  const mergedY = matVec(merged, TOY_X);
  const y = stage === "merged" ? mergedY : adapterY;

  return (
    <Figure
      title="Figure 3. A thin patch on a big matrix"
      caption="W is frozen. Only B (tall and thin) and A (short and wide) are trained. The strip thickness is drawn to scale (at least 2 px), so at r = 8 and d = 4096 it is almost invisible: that is the point."
      controls={
        <div className="space-y-3">
          <Slider label="Rank r" value={r} onChange={setR} min={1} max={64} step={1} />
          <Segmented label="Layer size d (d × d)" options={SIZES.map((v) => ({ value: String(v), label: String(v) }))} value={String(d)} onChange={(v) => setD(Number(v))} size="sm" />
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${S + 40}`} className="h-auto w-full max-w-xl" role="img" aria-label="A large square matrix W plus a thin tall matrix B times a short wide matrix A">
        <rect x={x0} y={20} width={S} height={S} fill="#d4d4d8" stroke="#71717a" />
        <text x={x0 + S / 2} y={20 + S / 2 + 5} textAnchor="middle" fontSize="14" fill="#3f3f46">
          W (frozen)
        </text>
        <text x={x0 + S / 2} y={14} textAnchor="middle" fontSize="11" fill="#52525b">{`${d} × ${d}`}</text>
        <text x={x0 + S + 25} y={20 + S / 2 + 5} textAnchor="middle" fontSize="20" fill="#52525b">+</text>
        <rect x={xB} y={20} width={thick} height={S} fill={C.orange} />
        <text x={xB + thick / 2} y={14} textAnchor="middle" fontSize="11" fill="#52525b">{`B  ${d}×${r}`}</text>
        <text x={xB + thick + 25} y={20 + S / 2 + 5} textAnchor="middle" fontSize="20" fill="#52525b">×</text>
        <rect x={xA} y={20} width={S} height={thick} fill={C.blue} />
        <text x={xA + S / 2} y={14} textAnchor="middle" fontSize="11" fill="#52525b">{`A  ${r}×${d}`}</text>
        <text x={xA + S / 2} y={20 + thick + 18} textAnchor="middle" fontSize="11" fill="#52525b">trained</text>
      </svg>

      <Readouts cols={3}>
        <Readout label="Full layer (d × k)" value={p.full.toLocaleString("en-US")} sub="parameters, frozen" />
        <Readout label="LoRA r(d + k)" value={p.lora.toLocaleString("en-US")} sub="parameters, trained" color={C.orange} />
        <Readout label="Share trained" value={`${fmt(p.share * 100, 2)}%`} sub={`about 1/${Math.round(1 / p.share)} of the layer`} color={C.blue} />
      </Readouts>

      <div className="mt-5 rounded-xl border border-zinc-200 bg-white p-3">
        <div className="mb-2 text-sm font-semibold text-zinc-800">Tiny forward pass (3 × 3 toy, r = 1, α = 2, so α/r = 2)</div>
        <Segmented
          options={[
            { value: "start", label: "Start (B = 0)" },
            { value: "trained", label: "After training" },
            { value: "merged", label: "Merged: W + (α/r)BA" },
          ]}
          value={stage}
          onChange={setStage}
          size="sm"
        />
        <div className="mt-3 space-y-1 font-mono text-xs text-zinc-700 sm:text-sm">
          <div>x = {vecText(TOY_X)}</div>
          <div>W·x = {vecText(base)}</div>
          {stage === "merged" ? (
            <>
              <div>W&apos; row 1 = {vecText(merged[0])}</div>
              <div>W&apos; row 2 = {vecText(merged[1])}</div>
              <div>W&apos; row 3 = {vecText(merged[2])}</div>
              <div className="font-semibold text-zinc-900">W&apos;·x = {vecText(y)} (one matrix, no extra step)</div>
            </>
          ) : (
            <>
              <div>(α/r)·B·A·x = {vecText(delta)}</div>
              <div className="font-semibold text-zinc-900">y = {vecText(y)}</div>
            </>
          )}
        </div>
        <p className="mt-2 text-xs text-zinc-600">
          {stage === "start" && "B is all zeros, so the adapter adds nothing: y equals W·x. Training starts exactly from the base model."}
          {stage === "trained" && "Training changed only B and A. The adapter now nudges the output."}
          {stage === "merged" && "Folding the patch into W gives the same y as the adapter path. After merging, the model has the original shape and speed."}
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: low rank is often enough                                  */
/* ------------------------------------------------------------------ */

const heatColor = (v: number) => diverging(Math.max(-1, Math.min(1, v / 6)));

export function LowRankDemo() {
  const [k, setK] = useState(2);
  const M = useMemo(() => makeUpdate(), []);
  const errs = useMemo(() => errorByRank(M), [M]);
  const approx = useMemo(() => lowRank(M, k), [M, k]);
  const e = errs[k - 1].err;
  const dense = 8 * 8;
  const used = k * (8 + 8);
  return (
    <Figure
      title="Figure 4. Why a thin patch can be enough"
      caption="A toy 8 × 8 weight update built from two strong directions plus a little noise. The best rank-k approximation comes from the singular value decomposition (SVD). Real updates are far larger; the idea is the same."
      controls={<Slider label="Rank k of the approximation" value={k} onChange={setK} min={1} max={8} step={1} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-600">Needed update ΔW (8 × 8)</div>
          <Heatmap data={M} color={heatColor} cellSize={30} showValues={false} />
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-600">{`Rank-${k} approximation`}</div>
          <Heatmap data={approx} color={heatColor} cellSize={30} showValues={false} />
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Relative error" value={`${fmt(e * 100, 1)}%`} sub="‖ΔW − approx‖ / ‖ΔW‖" color={C.red} />
        <Readout label="Numbers stored" value={`${used} of ${dense}`} sub={`k × (8 + 8) = ${used}`} color={C.blue} />
        <Readout label="Error at rank 1 / 2 / 4" value={`${fmt(errs[0].err * 100, 0)}% / ${fmt(errs[1].err * 100, 1)}% / ${fmt(errs[3].err * 100, 1)}%`} sub="falls fast, then flattens" />
      </Readouts>
      <div className="mt-3 flex items-end gap-1.5" aria-label="Error by rank">
        {errs.map((x) => (
          <div key={x.rank} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-20 w-full items-end">
              <div
                className="w-full rounded-t"
                style={{ height: `${Math.max(1, x.err * 100 * 0.8).toFixed(1)}%`, backgroundColor: x.rank === k ? C.red : "#d4d4d8" }}
                title={`rank ${x.rank}: ${fmt(x.err * 100, 1)}% error`}
              />
            </div>
            <span className="text-[10px] text-zinc-500">r={x.rank}</span>
          </div>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 5: quantization                                              */
/* ------------------------------------------------------------------ */

export function QuantizationDemo() {
  const [bits, setBits] = useState<"8" | "4">("4");
  const [scheme, setScheme] = useState("tensor");
  const [outlier, setOutlier] = useState(false);
  const w = useMemo(() => makeWeights(outlier), [outlier]);
  const groupSize = scheme === "tensor" ? w.length : 4;
  const q = useMemo(() => quantize(w, bits === "8" ? 8 : 4, groupSize), [w, bits, groupSize]);

  const n = w.length;
  const H = 230;
  const colW = 44;
  const W = n * colW + 20;
  const yMax = Math.max(...w.map(Math.abs)) * 1.1;
  const sy = (v: number) => Math.round((H / 2 - (v / yMax) * (H / 2 - 10)) * 100) / 100;
  const qmax = bits === "8" ? 127 : 7;

  const maxErr = Math.max(...q.err.map(Math.abs));
  const meanErr = q.err.reduce((s, v) => s + Math.abs(v), 0) / n;
  const gbFp16 = 7 * 2;
  const gbQ = 7 * (bits === "8" ? 1 : 0.5);

  const grid: { x1: number; x2: number; y: number; k: string }[] = [];
  if (bits === "4") {
    q.scales.forEach((sc, g) => {
      const start = g * groupSize;
      const end = Math.min(n, start + groupSize);
      for (let l = -qmax; l <= qmax; l++) {
        grid.push({ x1: 10 + start * colW, x2: 10 + end * colW, y: sy(l * sc), k: `${g}_${l}` });
      }
    });
  }

  return (
    <Figure
      title="Figure 5. Rounding weights onto a grid"
      caption="Each weight is divided by a scale, rounded to a whole number, and stored as that integer. To use it, multiply back. Filled dots are the originals; rings are what the model sees after quantization. Grey lines are the allowed values (int4 only; int8 has 255 of them)."
      controls={
        <div className="space-y-3">
          <Segmented label="Precision" options={[{ value: "8", label: "int8" }, { value: "4", label: "int4" }]} value={bits} onChange={(v) => setBits(v as "8" | "4")} size="sm" />
          <Segmented label="Scale" options={[{ value: "tensor", label: "One for all 12" }, { value: "group", label: "One per 4 weights" }]} value={scheme} onChange={setScheme} size="sm" />
          <Toggle label="Add one big outlier weight" checked={outlier} onChange={setOutlier} />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[480px]" role="img" aria-label="Original and quantized weight values for 12 weights">
          <line x1={10} x2={W - 10} y1={sy(0)} y2={sy(0)} stroke="#a1a1aa" strokeDasharray="3 3" />
          {grid.map((g) => (
            <line key={g.k} x1={g.x1} x2={g.x2} y1={g.y} y2={g.y} stroke="#e4e4e7" />
          ))}
          {w.map((v, i) => {
            const cx = 10 + i * colW + colW / 2;
            return (
              <g key={i}>
                <line x1={cx} x2={cx} y1={sy(v)} y2={sy(q.deq[i])} stroke={C.red} strokeWidth={2} />
                <circle cx={cx} cy={sy(v)} r={4.5} fill={C.blue} />
                <circle cx={cx} cy={sy(q.deq[i])} r={6} fill="none" stroke={C.orange} strokeWidth={2} />
                <text x={cx} y={H - 2} textAnchor="middle" fontSize="10" fill="#71717a">{`w${i + 1}`}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-center font-mono text-[11px]">
          <tbody>
            <tr className="border-b border-zinc-200">
              <th className="px-1 py-1 text-left font-sans font-semibold text-zinc-600">original</th>
              {w.map((v, i) => (
                <td key={i} className="px-1 py-1">{fmt(v, 3)}</td>
              ))}
            </tr>
            <tr className="border-b border-zinc-200">
              <th className="px-1 py-1 text-left font-sans font-semibold text-zinc-600">stored int</th>
              {q.q.map((v, i) => (
                <td key={i} className="px-1 py-1 font-semibold">{v}</td>
              ))}
            </tr>
            <tr className="border-b border-zinc-200">
              <th className="px-1 py-1 text-left font-sans font-semibold text-zinc-600">de-quantized</th>
              {q.deq.map((v, i) => (
                <td key={i} className="px-1 py-1">{fmt(v, 3)}</td>
              ))}
            </tr>
            <tr>
              <th className="px-1 py-1 text-left font-sans font-semibold text-zinc-600">error</th>
              {q.err.map((v, i) => (
                <td key={i} className="px-1 py-1" style={{ color: C.red }}>{fmt(v, 3)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <Readouts cols={4}>
        <Readout label="Largest error" value={fmt(maxErr, 3)} color={C.red} />
        <Readout label="Mean error" value={fmt(meanErr, 4)} color={C.orange} />
        <Readout label="Scales stored" value={String(q.scales.length)} sub={q.scales.length === 1 ? "one per tensor" : "one per group"} />
        <Readout label="7B model weights" value={`${fmt(gbQ, 1)} GB`} sub={`fp16: ${gbFp16} GB`} color={C.blue} />
      </Readouts>
    </Figure>
  );
}
