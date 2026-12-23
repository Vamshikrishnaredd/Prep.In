"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, seq, textOn } from "@/components/viz/colors";
import {
  ALL_CHUNKS,
  CURRENT_CHUNKS,
  DIMS,
  FACT_TEXT,
  LONG_QUESTION,
  LONG_WORDS,
  QUESTIONS,
  buildPrompt,
  chunkWords,
  dimOf,
  embed,
  factRange,
  rank,
  scriptedAnswer,
  tokenEstimate,
  tokenize,
  type Hit,
} from "./rag-core";

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const QUESTION_OPTIONS = QUESTIONS.map((q, i) => ({ value: q.id, label: `Q${i + 1}` }));

function Phase({ children, kind }: { children: string; kind: "index" | "query" }) {
  return (
    <span
      className="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
      style={{ backgroundColor: kind === "index" ? "#e8f1fd" : "#fdeee6", color: kind === "index" ? C.blue : C.orange }}
    >
      {children}
    </span>
  );
}

function VectorTable({ rows }: { rows: { label: string; v: number[] }[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-0.5 text-[11px]">
        <thead>
          <tr>
            <th />
            {DIMS.map((d) => (
              <th key={d.id} className="h-16 w-8 align-bottom font-medium text-zinc-500">
                <span style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{d.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td className="whitespace-nowrap pr-2 text-right font-mono text-zinc-600">{r.label}</td>
              {r.v.map((x, j) => {
                const bg = x === 0 ? "#f4f4f5" : seq(x);
                return (
                  <td key={j} className="h-6 w-8 rounded text-center" style={{ backgroundColor: bg, color: textOn(bg) }}>
                    {x === 0 ? "" : x.toFixed(2)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ScoreBars({ hits, k }: { hits: Hit[]; k: number }) {
  return (
    <div className="space-y-1">
      {hits.map((h, i) => (
        <div
          key={h.chunk.id}
          className="flex items-start gap-2 rounded-md border px-2 py-1 text-xs"
          style={{ borderColor: i < k ? C.blue : "#e4e4e7", backgroundColor: i < k ? "#f0f6fe" : "#ffffff", opacity: i < k ? 1 : 0.6 }}
        >
          <span className="w-7 shrink-0 font-mono text-zinc-500">c{h.chunk.id}</span>
          <span className="w-14 shrink-0">
            <span className="block h-2 rounded bg-zinc-100">
              <span className="block h-2 rounded" style={{ width: `${(h.score * 100).toFixed(1)}%`, backgroundColor: C.blue }} />
            </span>
            <span className="font-mono text-[11px] text-zinc-700">{h.score.toFixed(3)}</span>
          </span>
          <span className="min-w-0 text-zinc-700">
            {h.chunk.text}
            {h.chunk.year !== 2025 && <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-semibold text-amber-800">{h.chunk.year}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

function IllustrativeAnswer({ text, bad }: { text: string; bad?: boolean }) {
  return (
    <div className="rounded-lg border p-3 text-sm" style={{ borderColor: bad ? C.red : C.green, backgroundColor: bad ? "#fdf0ef" : "#eefaf5" }}>
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Answer (scripted, illustrative: no model ran)</div>
      <div className="text-zinc-800">{text}</div>
    </div>
  );
}

/* ---------------- Figure 1: the pipeline stepper ---------------- */

const STEP_TITLES = [
  "Documents",
  "Cut into chunks",
  "Embed every chunk and store it",
  "A question arrives",
  "Embed the question",
  "Search: top-k most similar chunks",
  "Build the prompt",
  "Generate the answer",
];
const PIPE_K = 3;

export function PipelineFigure() {
  const [qid, setQid] = useState(QUESTIONS[0].id);
  const st = useStepper(STEP_TITLES.length, { interval: 2200 });
  const q = QUESTIONS.find((x) => x.id === qid) ?? QUESTIONS[0];
  const chunkVecs = useMemo(() => CURRENT_CHUNKS.map((c) => ({ label: `c${c.id}`, v: embed(c.text) })), []);
  const hits = useMemo(() => rank(q.text, CURRENT_CHUNKS), [q]);
  const top = hits.slice(0, PIPE_K);
  const prompt = useMemo(() => buildPrompt(q.text, top), [q, top]);
  const ans = scriptedAnswer(q.id, top);
  const qv = useMemo(() => embed(q.text), [q]);
  const found = tokenize(q.text)
    .map((w) => ({ w, d: dimOf(w) }))
    .filter((x) => x.d !== undefined);
  const i = Math.max(0, st.i);
  const docs = [
    { t: "Refund policy", y: 2025 },
    { t: "Shipping", y: 2025 },
    { t: "Warranty", y: 2025 },
    { t: "Password reset", y: 2025 },
    { t: "Store hours", y: 2025 },
    { t: "Gift cards", y: 2025 },
  ];

  return (
    <Figure
      title="Figure 1. The RAG pipeline, one step at a time"
      caption="Everything here is real arithmetic on a tiny toy knowledge base. The embedding is a bag of 12 concept counts, not a real model, and the final answer is scripted from the retrieved chunks."
      controls={
        <div className="space-y-3">
          <Segmented label="Question" options={QUESTION_OPTIONS} value={qid} onChange={setQid} />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Phase kind={i < 3 ? "index" : "query"}>{i < 3 ? "Indexing: once, offline" : "Query time: every question"}</Phase>
          <span className="text-sm font-semibold text-zinc-800">
            Step {i + 1} of {STEP_TITLES.length}: {STEP_TITLES[i]}
          </span>
        </div>

        {i === 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {docs.map((d) => (
              <div key={d.t} className="rounded-lg border border-zinc-200 bg-white p-2 text-sm">
                <div className="font-semibold text-zinc-800">{d.t}</div>
                <div className="text-xs text-zinc-500">help page, {d.y}</div>
              </div>
            ))}
          </div>
        )}
        {i === 1 && (
          <div className="space-y-1">
            {CURRENT_CHUNKS.map((c) => (
              <div key={c.id} className="flex gap-2 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs">
                <span className="w-7 shrink-0 font-mono text-zinc-500">c{c.id}</span>
                <span className="text-zinc-700">{c.text}</span>
              </div>
            ))}
          </div>
        )}
        {i === 2 && <VectorTable rows={chunkVecs} />}
        {i === 3 && (
          <div className="rounded-lg border border-zinc-200 bg-white p-3 text-base font-medium text-zinc-800">&ldquo;{q.text}&rdquo;</div>
        )}
        {i === 4 && (
          <div className="space-y-2">
            <VectorTable rows={[{ label: "question", v: qv }]} />
            <div className="text-xs text-zinc-600">
              Words the toy model knows:{" "}
              {found.length ? found.map((f) => `"${f.w}" (${DIMS[f.d ?? 0].label})`).join(", ") : "none"}. Every other word is ignored.
            </div>
          </div>
        )}
        {i === 5 && (
          <div className="space-y-2">
            <ScoreBars hits={hits} k={PIPE_K} />
            <div className="text-xs text-zinc-600">Score = cosine similarity between the question vector and each chunk vector. The top {PIPE_K} (blue) go to the prompt. Ties at 0 are broken by chunk number.</div>
          </div>
        )}
        {i === 6 && (
          <div className="space-y-1">
            <pre className="whitespace-pre-wrap rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-800">{prompt}</pre>
            <div className="text-xs text-zinc-600">About {tokenEstimate(prompt)} tokens (estimate: ~1.3 tokens per word).</div>
          </div>
        )}
        {i === 7 && <IllustrativeAnswer text={ans.text} />}

        <Narration>
          {i === 0 && "Start with the raw material: the company's help pages. A page can be long, and a model can only read so much at once."}
          {i === 1 && "Cut each page into chunks: short passages that each cover one idea. (The old 2023 refund page is archived, so it is not indexed here.)"}
          {i === 2 && "An embedding turns each chunk into a list of numbers. Here a dark cell means the chunk talks about that concept. The chunks and their vectors are stored in an index. This was all done before any question arrived."}
          {i === 3 && "Now a user asks something. From here on, everything runs for each question."}
          {i === 4 && "The question goes through the same embedding step, so it lands in the same number space as the chunks."}
          {i === 5 && "Compare the question vector with every chunk vector and keep the k best. Real systems use a vector index so they do not compare against every chunk."}
          {i === 6 && "Augment: paste the top chunks into a prompt, numbered, with a rule to use only them and to cite them."}
          {i === 7 && "Generate: the language model reads the prompt and writes the answer. Because the chunks are numbered, it can point to [1] and [2]."}
        </Narration>
      </div>
    </Figure>
  );
}

/* ---------------- Figure 2: chunking lab ---------------- */

const SVG_W = 600;
const PAD = 8;
const FACT = factRange();

export function ChunkingLab() {
  const [size, setSize] = useState(100);
  const [pct, setPct] = useState(0);
  const overlap = Math.round((size * pct) / 100);
  const chunks = useMemo(() => chunkWords(size, overlap), [size, overlap]);
  const best = chunks.reduce((a, b) => (b.score > a.score ? b : a), chunks[0]);
  const total = LONG_WORDS.length;
  const sx = (w: number) => r3(PAD + (w / total) * (SVG_W - 2 * PAD));
  const rowY = [30, 64];
  const holdsFact = best.fact === "whole";

  let msg: string;
  if (!holdsFact) {
    msg = "The best-scoring chunk does not hold the whole fact: a boundary cut it in two, and neither half scores as well as the whole would. Add overlap.";
  } else if (size >= 200) {
    msg = `The whole fact is inside, but it is diluted by unrelated text, so the score drops. Each retrieved chunk also costs about ${Math.round(size * 1.3)} tokens.`;
  } else if (size <= 30) {
    msg = "A tiny chunk scores well here because the fact is nearly all it contains. But it carries almost no surrounding context, and you must store and search many more chunks.";
  } else {
    msg = "A middle size with some overlap: the fact is in one piece, the score is high, and the chunk is short enough to be cheap.";
  }

  const preset = (s: number, p: number) => () => {
    setSize(s);
    setPct(p);
  };

  return (
    <Figure
      title="Figure 2. Chunking lab: where you cut changes what you find"
      caption={`One 310-word help page. Question: "${LONG_QUESTION}". Each bar is a chunk, coloured by its similarity score to the question (darker = higher). The orange band is the key sentence.`}
      layout="side"
      controls={
        <div className="space-y-3">
          <ControlGrid cols={1}>
            <Slider label="Chunk size (words)" value={size} onChange={setSize} min={10} max={300} step={10} />
            <Slider label="Overlap (% of chunk)" value={pct} onChange={setPct} min={0} max={50} step={5} format={(v) => `${v}% (${Math.round((size * v) / 100)} words)`} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={preset(20, 0)}>Tiny</Button>
            <Button size="sm" variant="secondary" onClick={preset(100, 0)}>Fact split</Button>
            <Button size="sm" variant="secondary" onClick={preset(100, 20)}>Add overlap</Button>
            <Button size="sm" variant="secondary" onClick={preset(300, 0)}>Huge</Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="min-w-0">
          <svg viewBox={`0 0 ${SVG_W} 106`} className="h-auto w-full" role="img" aria-label="Chunks laid along the document, coloured by similarity to the question">
            <rect x={sx(FACT[0])} y={8} width={Math.max(3, r3(sx(FACT[1]) - sx(FACT[0])))} height={84} fill={C.orange} opacity={0.35} />
            <text x={sx(FACT[0])} y={100} fontSize={10} fill={C.orange} textAnchor="middle">key fact</text>
            {chunks.map((c) => {
              const x0 = sx(c.start);
              const w = Math.max(2, r3(sx(c.end) - x0 - 1));
              const bg = seq(c.score);
              const stroke = c.fact === "whole" ? C.green : c.fact === "part" ? C.red : "#d4d4d8";
              return (
                <g key={c.index}>
                  <rect
                    x={x0}
                    y={rowY[c.index % 2]}
                    width={w}
                    height={26}
                    rx={3}
                    fill={bg}
                    stroke={stroke}
                    strokeWidth={c.index === best.index ? 3 : 1.5}
                    strokeDasharray={c.fact === "part" ? "4 3" : undefined}
                  >
                    <title>{`Words ${c.start + 1} to ${c.end}: score ${c.score.toFixed(3)}`}</title>
                  </rect>
                  {w >= 30 && (
                    <text x={r3(x0 + w / 2)} y={rowY[c.index % 2] + 17} fontSize={10} textAnchor="middle" fill={textOn(bg)}>
                      {c.score.toFixed(2)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="text-[11px] text-zinc-500">Green outline: holds the whole fact. Red dashed: cuts the fact. Thick outline: the best-scoring chunk.</div>

        <Readouts cols={4}>
          <Readout label="Chunks" value={String(chunks.length)} />
          <Readout label="Best score" value={best.score.toFixed(3)} color={C.blue} />
          <Readout label="Best chunk holds fact?" value={best.fact === "whole" ? "whole" : best.fact === "part" ? "only part" : "no"} color={holdsFact ? C.green : C.red} />
          <Readout label="Tokens per chunk" value={`~${Math.round(size * 1.3)}`} />
        </Readouts>

        <div className="rounded-lg border border-zinc-200 bg-white p-3 text-xs leading-relaxed text-zinc-700">
          <div className="mb-1 font-semibold text-zinc-800">Best chunk (words {best.start + 1} to {best.end}):</div>
          <div className="max-h-28 overflow-y-auto">
            {LONG_WORDS.slice(best.start, best.end).map((w, j) => {
              const idx = best.start + j;
              const inFact = idx >= FACT[0] && idx < FACT[1];
              return (
                <span key={idx} className={inFact ? "rounded bg-orange-200 px-0.5 font-semibold" : ""}>
                  {w}{" "}
                </span>
              );
            })}
          </div>
        </div>
        <Narration>{msg}</Narration>
        <div className="sr-only">{FACT_TEXT}</div>
      </div>
    </Figure>
  );
}

/* ---------------- Figure 3: top-k and the prompt ---------------- */

export function TopKFigure() {
  const [qid, setQid] = useState(QUESTIONS[0].id);
  const [k, setK] = useState(2);
  const q = QUESTIONS.find((x) => x.id === qid) ?? QUESTIONS[0];
  const hits = useMemo(() => rank(q.text, CURRENT_CHUNKS), [q]);
  const top = hits.slice(0, k);
  const prompt = buildPrompt(q.text, top);
  const got = top.filter((h) => q.relevant.includes(h.chunk.id)).length;
  const precision = got / k;
  const recall = got / q.relevant.length;
  const ans = scriptedAnswer(q.id, top);

  return (
    <Figure
      title="Figure 3. Top-k: how many chunks go into the prompt?"
      caption="Relevant chunks were labelled by hand for each question (a green tick). Precision = relevant chunks among the k fetched, divided by k. Recall = relevant chunks fetched, divided by all relevant chunks."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Segmented label="Question" options={QUESTION_OPTIONS} value={qid} onChange={setQid} />
          <Slider label="k (chunks retrieved)" value={k} onChange={setK} min={1} max={6} step={1} />
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-2 text-sm font-medium text-zinc-800">&ldquo;{q.text}&rdquo; <span className="text-xs font-normal text-zinc-500">({q.note})</span></div>
        <Readouts cols={4}>
          <Readout label="Precision@k" value={precision.toFixed(2)} color={precision === 1 ? C.green : C.orange} sub={`${got} of ${k} fetched are relevant`} />
          <Readout label="Recall@k" value={recall.toFixed(2)} color={recall === 1 ? C.green : C.orange} sub={`${got} of ${q.relevant.length} relevant found`} />
          <Readout label="Prompt tokens" value={`~${tokenEstimate(prompt)}`} sub="estimate" />
          <Readout label="Chunks in prompt" value={String(k)} />
        </Readouts>
        <div className="space-y-1">
          {hits.slice(0, 7).map((h, i) => (
            <div
              key={h.chunk.id}
              className="flex items-start gap-2 rounded-md border px-2 py-1 text-xs"
              style={{ borderColor: i < k ? C.blue : "#e4e4e7", backgroundColor: i < k ? "#f0f6fe" : "#ffffff", opacity: i < k ? 1 : 0.55 }}
            >
              <span className="w-5 shrink-0 font-mono text-zinc-500">{i + 1}</span>
              <span className="w-10 shrink-0 font-mono text-zinc-700">{h.score.toFixed(3)}</span>
              <span className="w-4 shrink-0 font-bold" style={{ color: C.green }}>{q.relevant.includes(h.chunk.id) ? "✓" : ""}</span>
              <span className="min-w-0 text-zinc-700">{h.chunk.text}</span>
            </div>
          ))}
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-700">The assembled prompt (what the model actually receives)</div>
          <pre className="whitespace-pre-wrap rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-800">{prompt}</pre>
        </div>
        <IllustrativeAnswer text={ans.text} bad={ans.missing > 0} />
        <Narration>
          {ans.missing > 0
            ? `k = ${k} left out ${ans.missing} relevant chunk${ans.missing > 1 ? "s" : ""}, so the answer is incomplete. Raise k to recover them.`
            : k > q.relevant.length
              ? `All relevant chunks are in, but the ${k - q.relevant.length} extra chunk${k - q.relevant.length > 1 ? "s add" : " adds"} only noise and cost: precision fell to ${precision.toFixed(2)}.`
              : "Every relevant chunk is in the prompt and nothing else: the best case."}
        </Narration>
      </div>
    </Figure>
  );
}

/* ---------------- Figure 4: failure modes ---------------- */

type CaseId = "miss" | "outdated" | "absent" | "middle" | "conflict";
const CASE_OPTIONS: { value: CaseId; label: string }[] = [
  { value: "miss", label: "Retrieval miss" },
  { value: "outdated", label: "Outdated page wins" },
  { value: "absent", label: "Not in the docs" },
  { value: "middle", label: "Lost in the middle" },
  { value: "conflict", label: "Conflicting sources" },
];

type CaseView = {
  question: string;
  hits: Hit[];
  answer: string;
  bad: boolean;
  fixLabel: string;
  diagnosis: string;
  fix: string;
};

const REFUND_Q = "How many days do I have to return an item for a refund?";

function buildCase(id: Exclude<CaseId, "middle">, fixed: boolean): CaseView {
  if (id === "miss") {
    const question = "My gadget broke, will you fix it?";
    const hits = rank(question, CURRENT_CHUNKS, fixed).slice(0, 3);
    const found = hits[0].score > 0;
    return {
      question,
      hits,
      answer: found
        ? `If the item is faulty, we repair or replace it for free [2]. The warranty does not cover damage from drops or water [1].`
        : "I don't know. The sources I was given do not answer this question.",
      bad: !found,
      fixLabel: "Fix: a better embedding that knows 'broke', 'fix' and 'gadget' mean warranty",
      diagnosis:
        "None of the words 'gadget', 'broke' or 'fix' is in the toy vocabulary, so the question vector is all zeros and every chunk scores 0. The top 3 are just the first chunks by number: irrelevant. The right chunk exists, but the search could not see the match.",
      fix: "Use a stronger embedding model, add keyword (BM25) search next to vector search (hybrid search), or rewrite the query. Always log what was retrieved.",
    };
  }
  if (id === "outdated") {
    const hits = rank(REFUND_Q, fixed ? CURRENT_CHUNKS : ALL_CHUNKS).slice(0, 3);
    const old = hits[0].chunk.year < 2025;
    return {
      question: REFUND_Q,
      hits,
      answer: old ? "You can return an item within 30 days of delivery [1]." : "You can return most items within 14 days of delivery [1].",
      bad: old,
      fixLabel: "Fix: filter by metadata (only the current policy year)",
      diagnosis:
        "Both versions of the refund page are in the index and they look almost the same to the embedding. The 2023 chunk scores slightly higher, so the model confidently quotes the old policy. Similarity knows nothing about dates.",
      fix: "Store metadata (year, version, status) with each chunk and filter on it, or delete and re-index replaced pages. Show the source date in the prompt.",
    };
  }
  if (id === "absent") {
    const question = "Do you offer gift wrapping?";
    const hits = rank(question, CURRENT_CHUNKS).slice(0, 2);
    return {
      question,
      hits,
      answer: fixed
        ? "I don't know. The sources mention gift cards, but say nothing about gift wrapping."
        : "Yes, you can use a gift card to pay for gift wrapping, online or in any store [1].",
      bad: !fixed,
      fixLabel: "Fix: tell the model to say \"I don't know\" when the sources do not answer",
      diagnosis:
        "No page covers gift wrapping, but the word 'gift' makes the gift-card chunk score very high. A high score only means 'similar', not 'contains the answer'. A model that is not told to refuse may stitch an answer together from the wrong text (the red answer shows what that can look like).",
      fix: "Instruct the model to answer only from the sources and to say it does not know. Optionally add a minimum-score cut-off, and evaluate with questions that have no answer.",
    };
  }
  const hits = rank(REFUND_Q, ALL_CHUNKS).slice(0, 2);
  return {
    question: REFUND_Q,
    hits,
    answer: fixed
      ? "The sources disagree: [1] (2023) says 30 days, [2] (2025) says 14 days. The 2025 page is newer, so the answer is 14 days [2]."
      : "You can return an item within 30 days [1].",
    bad: !fixed,
    fixLabel: "Fix: show dates and tell the model how to handle disagreement",
    diagnosis:
      "Two retrieved chunks give different answers. Without guidance the model picks one (often the first) and does not mention the conflict, so the user cannot tell the answer was uncertain.",
    fix: "Put the year in each source line, instruct the model to prefer the newest source and to say when sources disagree, and fix the data at its root so only one version is live.",
  };
}

function MiddleCase() {
  const [pos, setPos] = useState(4);
  const [first, setFirst] = useState(false);
  const at = first ? 1 : pos;
  const edge = at <= 2 || at >= 7;
  const heights = [0.95, 0.8, 0.6, 0.5, 0.5, 0.6, 0.8, 0.95];
  const pts = heights.map((h, i) => `${r3(30 + i * 60)},${r3(90 - h * 70)}`).join(" ");
  return (
    <div className="space-y-3">
      <ControlGrid cols={2}>
        <Slider label="Where the one useful chunk sits (of 8)" value={pos} onChange={setPos} min={1} max={8} step={1} disabled={first} />
        <Toggle label="Fix: reorder so the best chunk comes first" checked={first} onChange={setFirst} />
      </ControlGrid>
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-8">
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            className="rounded-md border px-1 py-2 text-center text-xs"
            style={{
              borderColor: i + 1 === at ? C.orange : "#e4e4e7",
              backgroundColor: i + 1 === at ? "#fdeee6" : "#fafafa",
              fontWeight: i + 1 === at ? 700 : 400,
            }}
          >
            [{i + 1}]
            <div className="text-[10px] text-zinc-500">{i + 1 === at ? "useful" : "filler"}</div>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 480 110" className="h-auto w-full max-w-lg" role="img" aria-label="Schematic U-shaped curve: information at the start and end of a long context is used more reliably than in the middle">
        <polyline points={pts} fill="none" stroke={C.blue} strokeWidth={2} />
        <circle cx={r3(30 + (at - 1) * 60)} cy={r3(90 - heights[at - 1] * 70)} r={6} fill={C.orange} />
        <text x={240} y={106} fontSize={10} textAnchor="middle" fill={C.muted}>position in the prompt (1 = first, 8 = last)</text>
        <text x={4} y={14} fontSize={10} fill={C.muted}>more reliably used</text>
      </svg>
      <Narration>
        {edge
          ? "Near the start or end of the context, models tend to use the information more reliably."
          : "In the middle of a long context, models tend to overlook information more often. This is a documented tendency (\"lost in the middle\"); how strong it is depends on the model."}{" "}
        The curve is a schematic of that tendency, not measured data. Fixes: send fewer, better chunks (a reranker helps), and put the strongest chunks first or last.
      </Narration>
    </div>
  );
}

export function FailureFigure() {
  const [id, setId] = useState<CaseId>("miss");
  const [fixes, setFixes] = useState<Record<string, boolean>>({});
  const fixed = Boolean(fixes[id]);
  const view = id === "middle" ? null : buildCase(id, fixed);

  return (
    <Figure
      title="Figure 4. Five ways RAG goes wrong, and the fix for each"
      caption="Pick a failure, read the retrieved chunks, then switch the fix on and watch the retrieval or the answer change. Scores are real; answers are scripted."
      controls={<Segmented label="Failure" options={CASE_OPTIONS} value={id} onChange={setId} />}
    >
      {view === null ? (
        <MiddleCase />
      ) : (
        <div className="space-y-3">
          <div className="rounded-lg border border-zinc-200 bg-white p-2 text-sm font-medium text-zinc-800">&ldquo;{view.question}&rdquo;</div>
          <Toggle label={view.fixLabel} checked={fixed} onChange={(v) => setFixes((f) => ({ ...f, [id]: v }))} />
          <div>
            <div className="mb-1 text-xs font-semibold text-zinc-700">Retrieved chunks (top {view.hits.length})</div>
            <ScoreBars hits={view.hits} k={view.hits.length} />
          </div>
          <IllustrativeAnswer text={view.answer} bad={view.bad} />
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-zinc-200 bg-white p-3 text-xs leading-relaxed text-zinc-700">
              <div className="mb-1 font-semibold text-zinc-800">Diagnosis</div>
              {view.diagnosis}
            </div>
            <div className="rounded-lg border border-zinc-200 bg-white p-3 text-xs leading-relaxed text-zinc-700">
              <div className="mb-1 font-semibold text-zinc-800">Fix</div>
              {view.fix}
            </div>
          </div>
        </div>
      )}
    </Figure>
  );
}
