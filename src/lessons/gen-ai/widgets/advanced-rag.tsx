"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";

/* ------------------------------------------------------------------ */
/* Toy data: a tiny support knowledge base (12 passages), 3 queries.   */
/* ------------------------------------------------------------------ */

type Doc = { id: number; text: string };

const DOCS: Doc[] = [
  { id: 1, text: "XR-200 router factory reset: hold the reset button for ten seconds until the light blinks." },
  { id: 2, text: "To get your money back, request a refund within thirty days of purchase from the billing page." },
  { id: 3, text: "Error E-4021 means the XR-200 could not reach the update server; check the cable and try again." },
  { id: 4, text: "Our refund policy: refunds are issued to the original payment method within five business days." },
  { id: 5, text: "Resetting your account password: choose Forgot password on the sign-in page and follow the email link." },
  { id: 6, text: "The XR-300 router has faster Wi-Fi and a different reset procedure from older models." },
  { id: 7, text: "Wi-Fi keeps dropping? Move the router away from microwaves and thick walls, and update the firmware." },
  { id: 8, text: "Return your device in its original box for a full reimbursement; shipping labels are free." },
  { id: 9, text: "Two-factor sign-in adds a code from your phone to protect your account." },
  { id: 10, text: "Firmware updates fix bugs and improve security; the XR-200 updates itself at night." },
  { id: 11, text: "Shipping usually takes three to five days; track your parcel with the order number." },
  { id: 12, text: "Warranty covers hardware faults for two years but not damage from water." },
];
const DOC_BY_ID: Record<number, Doc> = Object.fromEntries(DOCS.map((d) => [d.id, d]));

// Toy "meaning" vectors, 4 dimensions: [money, router, account, shipping].
// Real embeddings have hundreds or thousands of dimensions; we use 4 so you can read them.
const DOC_VEC: Record<number, number[]> = {
  1: [0, 0.9, 0.3, 0],
  2: [0.95, 0, 0.1, 0.2],
  3: [0, 0.8, 0, 0.1],
  4: [1, 0, 0, 0.1],
  5: [0, 0.1, 0.95, 0],
  6: [0, 0.95, 0.2, 0],
  7: [0, 0.85, 0, 0.05],
  8: [0.7, 0.2, 0, 0.6],
  9: [0, 0, 1, 0],
  10: [0, 0.7, 0.4, 0],
  11: [0.1, 0, 0, 1],
  12: [0.2, 0.3, 0, 0.3],
};

type Query = {
  key: string;
  text: string;
  vec: number[];
  // graded relevance judgements (0 = not relevant, 1 = partly, 2 = fully); missing = 0
  grades: Record<number, number>;
  // toy cross-encoder scores (0..1): the reranker reads the query and the passage together
  rerank: Record<number, number>;
  // a fixed starting order for the evaluation figure
  evalStart: number[];
};

const QUERIES: Query[] = [
  {
    key: "code",
    text: "XR-200 reset",
    vec: [0, 0.8, 0.55, 0],
    grades: { 1: 2, 6: 1 },
    rerank: { 1: 0.95, 6: 0.48, 10: 0.3, 3: 0.22, 5: 0.14, 7: 0.12, 9: 0.05, 12: 0.04, 8: 0.02, 2: 0.01, 4: 0.01, 11: 0.01 },
    evalStart: [10, 6, 7, 1, 3, 5, 9, 12],
  },
  {
    key: "para",
    text: "get my money back",
    vec: [0.9, 0, 0, 0.3],
    grades: { 2: 2, 4: 2, 8: 1 },
    rerank: { 4: 0.93, 2: 0.88, 8: 0.66, 12: 0.08, 11: 0.07, 3: 0.02, 7: 0.02, 1: 0.01, 5: 0.01, 6: 0.01, 9: 0.01, 10: 0.01 },
    evalStart: [11, 4, 12, 2, 8, 7, 3, 1],
  },
  {
    key: "error",
    text: "E-4021 error fix",
    vec: [0, 0.9, 0.1, 0],
    grades: { 3: 2, 10: 1 },
    rerank: { 3: 0.96, 10: 0.58, 7: 0.21, 6: 0.17, 1: 0.15, 12: 0.04, 5: 0.02, 8: 0.02, 9: 0.01, 2: 0.01, 4: 0.01, 11: 0.01 },
    evalStart: [6, 7, 3, 1, 12, 5, 8, 9],
  },
];
const QUERY_OPTIONS = QUERIES.map((q) => ({ value: q.key, label: `"${q.text}"` }));
const byKey = (k: string): Query => QUERIES.find((q) => q.key === k) ?? QUERIES[0];

/* ------------------------------ BM25 ------------------------------ */

function tokenize(s: string): string[] {
  return s.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? [];
}
const DOC_TOKENS: Record<number, string[]> = Object.fromEntries(DOCS.map((d) => [d.id, tokenize(d.text)]));
const N_DOCS = DOCS.length;
const AVG_LEN = DOCS.reduce((s, d) => s + DOC_TOKENS[d.id].length, 0) / N_DOCS;

function idfOf(term: string): number {
  const n = DOCS.filter((d) => DOC_TOKENS[d.id].includes(term)).length;
  return Math.log(1 + (N_DOCS - n + 0.5) / (n + 0.5));
}

type Bm25Row = { id: number; score: number; hits: { term: string; tf: number; part: number }[]; len: number };

function bm25(query: string, k1: number, b: number): Bm25Row[] {
  const terms = Array.from(new Set(tokenize(query)));
  return DOCS.map((d) => {
    const toks = DOC_TOKENS[d.id];
    const len = toks.length;
    const hits: Bm25Row["hits"] = [];
    let score = 0;
    for (const t of terms) {
      const tf = toks.filter((x) => x === t).length;
      if (tf === 0) continue;
      const part = (idfOf(t) * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * len) / AVG_LEN));
      hits.push({ term: t, tf, part });
      score += part;
    }
    return { id: d.id, score, hits, len };
  });
}

/** Ranked list of doc ids from BM25: only documents that share at least one term are ranked. */
function bm25Ranking(query: string, k1 = 1.2, b = 0.75): number[] {
  return bm25(query, k1, b)
    .filter((r) => r.score > 0)
    .sort((a, c) => c.score - a.score || a.id - c.id)
    .map((r) => r.id);
}

/* --------------------------- toy dense ---------------------------- */

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}
function denseScores(q: Query): { id: number; score: number }[] {
  return DOCS.map((d) => ({ id: d.id, score: cosine(q.vec, DOC_VEC[d.id]) })).sort((a, c) => c.score - a.score || a.id - c.id);
}
function denseRanking(q: Query): number[] {
  return denseScores(q).map((r) => r.id);
}

/* ------------------------------ RRF ------------------------------- */

type FusedRow = { id: number; score: number; rankA: number | null; rankB: number | null };
function rrf(listA: number[], listB: number[], k: number): FusedRow[] {
  const rows = new Map<number, FusedRow>();
  const touch = (id: number): FusedRow => {
    const cur = rows.get(id) ?? { id, score: 0, rankA: null, rankB: null };
    rows.set(id, cur);
    return cur;
  };
  listA.forEach((id, i) => {
    const r = touch(id);
    r.rankA = i + 1;
    r.score += 1 / (k + i + 1);
  });
  listB.forEach((id, i) => {
    const r = touch(id);
    r.rankB = i + 1;
    r.score += 1 / (k + i + 1);
  });
  return Array.from(rows.values()).sort((a, c) => c.score - a.score || a.id - c.id);
}

/* ---------------------------- metrics ----------------------------- */

function dcg(grades: number[], k: number): number {
  let s = 0;
  for (let i = 0; i < Math.min(k, grades.length); i++) s += grades[i] / Math.log2(i + 2);
  return s;
}
function ndcgAt(order: number[], q: Query, k: number): number {
  const got = dcg(order.map((id) => q.grades[id] ?? 0), k);
  const ideal = dcg(Object.values(q.grades).sort((a, c) => c - a), k);
  return ideal === 0 ? 0 : got / ideal;
}

/* ---------------------------- UI helpers -------------------------- */

const GRADE_COLOR = [C.faint, C.yellow, C.green];
const GRADE_LABEL = ["not relevant", "partly relevant", "fully relevant"];

function Chip({ grade }: { grade: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[11px] font-semibold"
      style={{ backgroundColor: GRADE_COLOR[grade], color: grade === 0 ? "#fff" : "#1a1a1a" }}
      title={GRADE_LABEL[grade]}
    >
      {grade}
    </span>
  );
}

function IdTag({ id }: { id: number }) {
  return <span className="shrink-0 rounded bg-neutral-200 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-700">{`d${id}`}</span>;
}

function short(text: string, n = 62): string {
  return text.length > n ? `${text.slice(0, n - 1)}…` : text;
}

/* ================================================================== */
/* Figure 1: BM25                                                      */
/* ================================================================== */

export function Bm25Figure() {
  const [qk, setQk] = useState("code");
  const [k1, setK1] = useState(1.2);
  const [b, setB] = useState(0.75);
  const q = byKey(qk);
  const rows = useMemo(() => bm25(q.text, k1, b).sort((a, c) => c.score - a.score || a.id - c.id), [q.text, k1, b]);
  const top = Math.max(...rows.map((r) => r.score), 1e-9);
  const terms = Array.from(new Set(tokenize(q.text)));
  const matched = rows.filter((r) => r.score > 0).length;

  return (
    <Figure
      title="Figure 1. BM25 on a 12-passage knowledge base"
      caption="Scores are computed exactly from the passages. Raise k1 and repeated words count for more; raise b and long passages are punished more. Pick the paraphrase query to see keyword search fail."
      controls={
        <div className="space-y-3">
          <Segmented options={QUERY_OPTIONS} value={qk} onChange={setQk} label="Query" />
          <ControlGrid cols={2}>
            <Slider label="k1 (saturation)" value={k1} onChange={setK1} min={0} max={3} step={0.1} format={(v) => v.toFixed(1)} />
            <Slider label="b (length normalisation)" value={b} onChange={setB} min={0} max={1} step={0.05} format={(v) => v.toFixed(2)} />
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="Passages matched" value={`${matched} of ${N_DOCS}`} sub="share at least one query word" />
        <Readout label="Average length" value={`${AVG_LEN.toFixed(1)} words`} />
        <Readout label="Query words" value={terms.join(", ")} sub="rarer word = larger IDF" />
      </Readouts>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600">
        {terms.map((t) => (
          <span key={t}>{`IDF("${t}") = ${idfOf(t).toFixed(2)}`}</span>
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        {rows.map((r, i) => {
          const g = q.grades[r.id] ?? 0;
          return (
            <div key={r.id} className="rounded-md border border-neutral-200 p-2" style={{ opacity: r.score > 0 ? 1 : 0.45 }}>
              <div className="flex items-center gap-2">
                <span className="w-5 shrink-0 text-right text-xs text-neutral-500">{i + 1}</span>
                <IdTag id={r.id} />
                <span className="min-w-0 flex-1 truncate text-xs text-neutral-700 max-sm:whitespace-normal" title={DOC_BY_ID[r.id].text}>
                  {short(DOC_BY_ID[r.id].text)}
                </span>
                <Chip grade={g} />
                <span className="w-12 shrink-0 text-right font-mono text-xs">{r.score.toFixed(2)}</span>
              </div>
              <div className="mt-1 flex items-center gap-2 pl-7">
                <div className="h-2 flex-1 rounded bg-neutral-100">
                  <div className="h-2 rounded" style={{ width: `${((r.score / top) * 100).toFixed(2)}%`, backgroundColor: C.blue }} />
                </div>
                <span className="w-44 shrink-0 text-[11px] text-neutral-500 sm:w-64">
                  {r.hits.length === 0 ? `no shared words, ${r.len} words long` : `${r.hits.map((h) => `${h.term}×${h.tf}`).join(", ")} · ${r.len} words`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-neutral-500">The chip is the human relevance label (0, 1 or 2). Faded rows share no word with the query, so BM25 cannot rank them at all.</p>
    </Figure>
  );
}

/* ================================================================== */
/* Figure 2: hybrid search with RRF                                    */
/* ================================================================== */

function ListCol({ title, items, tone }: { title: string; items: { id: number; note: string }[]; tone: string }) {
  return (
    <div className="min-w-0 rounded-md border border-neutral-200 p-2">
      <div className="mb-1 text-xs font-semibold" style={{ color: tone }}>{title}</div>
      <ol className="space-y-1">
        {items.map((it, i) => (
          <li key={it.id} className="flex items-center gap-1.5 text-xs">
            <span className="w-4 shrink-0 text-right text-neutral-500">{i + 1}</span>
            <IdTag id={it.id} />
            <span className="truncate font-mono text-[11px] text-neutral-600">{it.note}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function HybridFigure() {
  const [qk, setQk] = useState("code");
  const [k, setK] = useState(60);
  const [rankA, setRankA] = useState(30);
  const q = byKey(qk);

  const bm = useMemo(() => bm25Ranking(q.text), [q.text]);
  const dn = useMemo(() => denseScores(q), [q]);
  const fused = useMemo(() => rrf(bm, dn.map((r) => r.id), k), [bm, dn, k]);
  const bmScores = useMemo(() => {
    const m = new Map(bm25(q.text, 1.2, 0.75).map((r) => [r.id, r.score]));
    return m;
  }, [q.text]);

  // Document A: 1st in list 1, `rankA` in list 2. Document B: 2nd in both.
  const scoreA = 1 / (k + 1) + 1 / (k + rankA);
  const scoreB = 2 / (k + 2);
  // largest rank for A in list 2 at which A still beats B
  let breakEven = 1;
  for (let r = 1; r <= 400; r++) {
    if (1 / (k + 1) + 1 / (k + r) > scoreB) breakEven = r;
  }
  const winner = scoreA > scoreB ? "A" : scoreA < scoreB ? "B" : "tie";
  const topFused = fused.slice(0, 8);
  const maxFused = topFused[0]?.score ?? 1;

  return (
    <Figure
      title="Figure 2. Hybrid search: fuse two ranked lists with RRF"
      caption="RRF uses only ranks, never raw scores, so BM25 scores (0 to 10) and cosine scores (0 to 1) need no rescaling. Small k makes the top ranks count for a lot; large k flattens the differences."
      controls={
        <div className="space-y-3">
          <Segmented options={QUERY_OPTIONS} value={qk} onChange={setQk} label="Query" />
          <Slider label="k in 1 / (k + rank)" value={k} onChange={setK} min={1} max={120} step={1} format={(v) => String(v)} />
        </div>
      }
    >
      <div className="grid gap-2 md:grid-cols-3">
        <ListCol
          title="BM25 ranking"
          tone={C.blue}
          items={bm.map((id) => ({ id, note: `score ${(bmScores.get(id) ?? 0).toFixed(2)}` }))}
        />
        <ListCol
          title="Toy dense ranking (cosine)"
          tone={C.orange}
          items={dn.slice(0, 8).map((r) => ({ id: r.id, note: `cos ${r.score.toFixed(3)}` }))}
        />
        <div className="min-w-0 rounded-md border border-neutral-200 p-2">
          <div className="mb-1 text-xs font-semibold" style={{ color: C.green }}>Fused by RRF</div>
          <ol className="space-y-1">
            {topFused.map((r, i) => (
              <li key={r.id} className="text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-4 shrink-0 text-right text-neutral-500">{i + 1}</span>
                  <IdTag id={r.id} />
                  <Chip grade={q.grades[r.id] ?? 0} />
                  <span className="truncate font-mono text-[11px] text-neutral-600">{r.score.toFixed(4)}</span>
                </div>
                <div className="ml-6 mt-0.5 h-1.5 rounded bg-neutral-100">
                  <div className="h-1.5 rounded" style={{ width: `${((r.score / maxFused) * 100).toFixed(2)}%`, backgroundColor: C.green }} />
                </div>
                <div className="ml-6 text-[10px] text-neutral-500">
                  {`BM25 rank ${r.rankA ?? "none"}, dense rank ${r.rankB ?? "none"}`}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className="mt-2 text-xs text-neutral-500">
        Chips show the human label (0, 1, 2). BM25 only ranks passages that share a word with the query; a passage missing from a list adds nothing from it.
      </p>

      <div className="mt-4 rounded-lg border border-neutral-200 p-3">
        <div className="text-sm font-semibold">Why agreement beats a single win</div>
        <p className="mt-1 text-xs text-neutral-600">
          Document B is 2nd in both lists. Document A is 1st in list 1 only. Drag A&apos;s rank in list 2 and watch the winner change (it uses the same k as above).
        </p>
        <div className="mt-2 max-w-md">
          <Slider label="A's rank in list 2" value={rankA} onChange={setRankA} min={1} max={60} step={1} format={(v) => `#${v}`} />
        </div>
        <Readouts cols={3}>
          <Readout label="A: 1/(k+1) + 1/(k+rank)" value={scoreA.toFixed(5)} color={winner === "A" ? C.green : undefined} />
          <Readout label="B: 1/(k+2) + 1/(k+2)" value={scoreB.toFixed(5)} color={winner === "B" ? C.green : undefined} />
          <Readout label="Winner" value={winner === "tie" ? "tie" : `Document ${winner}`} sub={`A wins only if its list-2 rank is ${breakEven} or better`} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ================================================================== */
/* Figure 3: reranking                                                 */
/* ================================================================== */

const KEEP = 3;

export function RerankFigure() {
  const [qk, setQk] = useState("para");
  const [n, setN] = useState(5);
  const q = byKey(qk);

  const fusedIds = useMemo(() => {
    const bm = bm25Ranking(q.text);
    return rrf(bm, denseRanking(q), 60).map((r) => r.id);
  }, [q]);
  const candidates = fusedIds.slice(0, n);
  const reranked = [...candidates].sort((a, c) => (q.rerank[c] ?? 0) - (q.rerank[a] ?? 0) || a - c);
  const before = candidates.slice(0, KEEP);
  const after = reranked.slice(0, KEEP);
  const relevantTotal = Object.values(q.grades).filter((g) => g > 0).length;
  const relevantIn = (ids: number[]) => ids.filter((id) => (q.grades[id] ?? 0) > 0).length;
  const missed = Object.keys(q.grades).map(Number).filter((id) => (q.grades[id] ?? 0) > 0 && !candidates.includes(id));

  return (
    <Figure
      title="Figure 3. Two stages: retrieve cheaply, rerank carefully"
      caption="Stage 1 (hybrid search) picks the top N candidates. Stage 2 (a toy cross-encoder) rescores only those N and keeps the best 3. The reranker can reorder what stage 1 found but cannot find what it missed."
      controls={
        <div className="space-y-3">
          <Segmented options={QUERY_OPTIONS} value={qk} onChange={setQk} label="Query" />
          <Slider label="N = candidates sent to the reranker" value={n} onChange={setN} min={1} max={N_DOCS} step={1} format={(v) => String(v)} />
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Cross-encoder calls" value={String(n)} sub="one per candidate, per query" />
        <Readout label="If it scored every passage" value={`${N_DOCS} calls`} sub="at 1,000,000 passages: 1,000,000 calls" />
        <Readout label="Relevant in top 3: before" value={`${relevantIn(before)} of ${relevantTotal}`} sub={`nDCG@3 = ${ndcgAt(before, q, KEEP).toFixed(3)}`} />
        <Readout label="Relevant in top 3: after" value={`${relevantIn(after)} of ${relevantTotal}`} sub={`nDCG@3 = ${ndcgAt(after, q, KEEP).toFixed(3)}`} color={C.green} />
      </Readouts>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0 rounded-md border border-neutral-200 p-2">
          <div className="mb-1 text-xs font-semibold" style={{ color: C.blue }}>{`Stage 1: top ${n} from hybrid search`}</div>
          <ol className="space-y-1">
            {candidates.map((id, i) => (
              <li key={id} className="flex items-center gap-1.5 text-xs" style={{ opacity: i < KEEP ? 1 : 0.6 }}>
                <span className="w-4 shrink-0 text-right text-neutral-500">{i + 1}</span>
                <IdTag id={id} />
                <Chip grade={q.grades[id] ?? 0} />
                <span className="min-w-0 flex-1 truncate text-neutral-700 max-sm:whitespace-normal" title={DOC_BY_ID[id].text}>{short(DOC_BY_ID[id].text, 44)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0 rounded-md border border-neutral-200 p-2">
          <div className="mb-1 text-xs font-semibold" style={{ color: C.green }}>Stage 2: reranked, keep the top 3</div>
          <ol className="space-y-1">
            {reranked.map((id, i) => (
              <li key={id} className="text-xs" style={{ opacity: i < KEEP ? 1 : 0.5 }}>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 shrink-0 text-right text-neutral-500">{i + 1}</span>
                  <IdTag id={id} />
                  <Chip grade={q.grades[id] ?? 0} />
                  <span className="min-w-0 flex-1 truncate text-neutral-700 max-sm:whitespace-normal" title={DOC_BY_ID[id].text}>{short(DOC_BY_ID[id].text, 44)}</span>
                  <span className="w-10 shrink-0 text-right font-mono text-[11px]">{(q.rerank[id] ?? 0).toFixed(2)}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className="mt-2 text-xs text-neutral-600">
        {missed.length > 0
          ? `Lost in stage 1: ${missed.map((id) => `d${id}`).join(", ")} (relevant but not among the top ${n}). No reranker can bring it back. Raise N.`
          : "Every relevant passage made it into stage 1, so the reranker only has to order them well."}
      </p>
      <p className="mt-1 text-xs text-neutral-500">The 0.01 to 0.96 scores are hand-set toy values standing in for a real cross-encoder; the point is the pipeline shape.</p>
    </Figure>
  );
}

/* ================================================================== */
/* Figure 4: retrieval metrics                                         */
/* ================================================================== */

export function MetricsFigure() {
  const [qk, setQk] = useState("para");
  const [orders, setOrders] = useState<Record<string, number[]>>(() => Object.fromEntries(QUERIES.map((x) => [x.key, x.evalStart])));
  const [k, setK] = useState(3);
  const q = byKey(qk);
  const order = orders[qk] ?? q.evalStart;

  const move = (i: number, d: number) => {
    setOrders((prev) => {
      const cur = [...(prev[qk] ?? q.evalStart)];
      const j = i + d;
      if (j < 0 || j >= cur.length) return prev;
      [cur[i], cur[j]] = [cur[j], cur[i]];
      return { ...prev, [qk]: cur };
    });
  };
  const reset = () => setOrders((prev) => ({ ...prev, [qk]: q.evalStart }));
  const ideal = () =>
    setOrders((prev) => ({
      ...prev,
      [qk]: [...q.evalStart].sort((a, c) => (q.grades[c] ?? 0) - (q.grades[a] ?? 0) || a - c),
    }));

  const relIds = Object.keys(q.grades).map(Number).filter((id) => (q.grades[id] ?? 0) > 0);
  const R = relIds.length;
  const isRel = (id: number) => (q.grades[id] ?? 0) > 0;
  const inTop = order.slice(0, k).filter(isRel).length;
  const recall = inTop / R;
  const precision = inTop / k;
  const firstRel = order.findIndex(isRel);
  const mrr = firstRel === -1 ? 0 : 1 / (firstRel + 1);
  const ndcg = ndcgAt(order, q, k);
  const notInList = relIds.filter((id) => !order.includes(id));

  return (
    <Figure
      title="Figure 4. Reorder the results, watch the metrics"
      caption="Use the arrows to reorder the result list for one query. Relevance labels are fixed: 2 = fully relevant, 1 = partly, 0 = not. All four numbers are recomputed exactly each time."
      controls={
        <div className="space-y-3">
          <Segmented options={QUERY_OPTIONS} value={qk} onChange={setQk} label="Query" />
          <Slider label="k (how many results we look at)" value={k} onChange={setK} min={1} max={8} step={1} format={(v) => String(v)} />
          <div className="flex gap-2">
            <Button onClick={ideal} variant="secondary" size="sm">Best possible order</Button>
            <Button onClick={reset} variant="ghost" size="sm">Reset</Button>
          </div>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label={`Recall@${k}`} value={recall.toFixed(3)} sub={`${inTop} of ${R} relevant found`} />
        <Readout label={`Precision@${k}`} value={precision.toFixed(3)} sub={`${inTop} of ${k} results relevant`} />
        <Readout label="MRR (this query)" value={mrr.toFixed(3)} sub={firstRel === -1 ? "no relevant result" : `first relevant at rank ${firstRel + 1}`} />
        <Readout label={`nDCG@${k}`} value={ndcg.toFixed(3)} sub="1.000 = best possible order" color={C.green} />
      </Readouts>
      <ol className="mt-3 space-y-1.5">
        {order.map((id, i) => {
          const g = q.grades[id] ?? 0;
          const inK = i < k;
          return (
            <li
              key={id}
              className="flex items-center gap-2 rounded-md border p-1.5 text-xs"
              style={{ opacity: inK ? 1 : 0.45, borderColor: inK ? C.blue : "#e5e5e5" }}
            >
              <span className="w-5 shrink-0 text-right text-neutral-500">{i + 1}</span>
              <IdTag id={id} />
              <Chip grade={g} />
              <span className="min-w-0 flex-1 truncate text-neutral-700 max-sm:whitespace-normal" title={DOC_BY_ID[id].text}>{short(DOC_BY_ID[id].text, 56)}</span>
              <span className="hidden w-24 shrink-0 text-right font-mono text-[11px] text-neutral-500 sm:inline">
                {inK ? `gain ${g}/log2(${i + 2})` : ""}
              </span>
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label={`Move d${id} up`}
                className="rounded border border-neutral-300 px-1.5 py-0.5 disabled:opacity-30"
              >
                ▲
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === order.length - 1}
                aria-label={`Move d${id} down`}
                className="rounded border border-neutral-300 px-1.5 py-0.5 disabled:opacity-30"
              >
                ▼
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-neutral-600">
        {notInList.length > 0
          ? `Retrieval missed ${notInList.map((id) => `d${id}`).join(", ")} entirely, so recall can never reach 1.000 for this list. No reordering fixes that.`
          : "All relevant passages are in this list, so recall reaches 1.000 once k is large enough. Reordering changes MRR, precision and nDCG at small k."}
      </p>
    </Figure>
  );
}
