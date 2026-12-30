"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { mulberry32 } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { TokenChip, entropy } from "./_shared-b";

/* ------------------------------------------------------------------ */
/* 1. BPE tokenizer playground                                         */
/* ------------------------------------------------------------------ */

const CORPUS: [string, number][] = [
  ["low", 5],
  ["lower", 2],
  ["newest", 6],
  ["widest", 3],
  ["wider", 2],
];

type BpeState = { words: { syms: string[]; n: number }[]; counts: [string, string, number][]; next: [string, string] | null };

function pairCounts(words: { syms: string[]; n: number }[]): [string, string, number][] {
  const m = new Map<string, [string, string, number]>();
  for (const w of words) {
    for (let k = 0; k + 1 < w.syms.length; k++) {
      const key = `${w.syms[k]}\t${w.syms[k + 1]}`;
      const cur = m.get(key);
      if (cur) cur[2] += w.n;
      else m.set(key, [w.syms[k], w.syms[k + 1], w.n]);
    }
  }
  return [...m.values()].sort((a, b) => b[2] - a[2]);
}

function applyMerge(syms: string[], a: string, b: string): string[] {
  const out: string[] = [];
  for (let k = 0; k < syms.length; k++) {
    if (k + 1 < syms.length && syms[k] === a && syms[k + 1] === b) {
      out.push(a + b);
      k++;
    } else out.push(syms[k]);
  }
  return out;
}

function learnBpe(maxMerges: number): { states: BpeState[]; merges: [string, string][]; base: string[] } {
  let words = CORPUS.map(([w, n]) => ({ syms: [...w.split(""), "_"], n }));
  const base = [...new Set(words.flatMap((w) => w.syms))].sort();
  const states: BpeState[] = [];
  const merges: [string, string][] = [];
  for (let s = 0; s <= maxMerges; s++) {
    const counts = pairCounts(words);
    const top = counts[0];
    const canMerge = s < maxMerges && top !== undefined && top[2] >= 2;
    states.push({ words, counts, next: canMerge ? [top[0], top[1]] : null });
    if (!canMerge) break;
    merges.push([top[0], top[1]]);
    words = words.map((w) => ({ syms: applyMerge(w.syms, top[0], top[1]), n: w.n }));
  }
  return { states, merges, base };
}

const BPE = learnBpe(12);
const VOCAB = [...BPE.base, ...BPE.merges.map(([a, b]) => a + b)];
const TOKEN_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet, C.red];
const vis = (s: string) => s.replace(/_/g, "▁");

function tokenize(text: string, nMerges: number): { tok: string; id: number; unk: boolean }[] {
  const out: { tok: string; id: number; unk: boolean }[] = [];
  for (const word of text.toLowerCase().split(/\s+/).filter(Boolean)) {
    let syms = [...word.split(""), "_"];
    for (let m = 0; m < nMerges; m++) syms = applyMerge(syms, BPE.merges[m][0], BPE.merges[m][1]);
    for (const s of syms) {
      const id = VOCAB.indexOf(s);
      out.push(id >= 0 ? { tok: s, id, unk: false } : { tok: s, id: 1000 + s.charCodeAt(0), unk: true });
    }
  }
  return out;
}

export function BpeTokenizer() {
  const st = useStepper(BPE.states.length);
  const [text, setText] = useState("lowest newer wider");
  const state = BPE.states[st.i];
  const nMerges = Math.min(st.i, BPE.merges.length);
  const lastMerged = nMerges > 0 ? BPE.merges[nMerges - 1][0] + BPE.merges[nMerges - 1][1] : null;
  const tokens = tokenize(text, nMerges);
  const chars = text.length;
  const maxCount = Math.max(1, state.counts[0]?.[2] ?? 1);

  return (
    <Figure
      title="Build a tokenizer by merging pairs, then use it"
      caption="Each step glues the most common pair of neighbours in a small set of words. A pair in a word that occurs 6 times counts 6 times. Your text is then cut using the merges made so far. The mark ▁ ends a word."
      controls={<StepControls stepper={st} />}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Training words (and how often)</div>
          <div className="grid gap-1.5">
            {state.words.map((w, k) => (
              <div key={k} className="flex items-center gap-2">
                <span className="w-8 text-right font-mono text-xs text-zinc-500">x{w.n}</span>
                <div className="flex flex-wrap gap-1">
                  {w.syms.map((s, j) => {
                    const fresh = lastMerged !== null && s === lastMerged;
                    return (
                      <span
                        key={j}
                        className="rounded px-1.5 py-0.5 font-mono text-[13px] ring-1 ring-zinc-300"
                        style={{ backgroundColor: fresh ? mix(C.orange, "#ffffff", 0.55) : "#fafafa" }}
                      >
                        {vis(s)}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">How often each pair appears</div>
          <div className="grid gap-1">
            {state.counts.slice(0, 6).map(([a, b, n], k) => (
              <div key={`${a}${b}${k}`} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-[13px]">
                <span className={`text-right font-mono ${k === 0 && state.next ? "font-bold text-zinc-900" : "text-zinc-600"}`}>{`${vis(a)} ${vis(b)}`}</span>
                <div className="h-4 rounded bg-zinc-100">
                  <div
                    className="h-4 rounded"
                    style={{ width: `${((100 * n) / maxCount).toFixed(2)}%`, backgroundColor: k === 0 && state.next ? C.orange : "#a1a1aa" }}
                  />
                </div>
                <span className="font-mono tabular-nums text-zinc-700">{n}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-500" htmlFor="bpe-text">
            Your text (try: lowest, newest, widest, hello)
          </label>
          <input
            id="bpe-text"
            value={text}
            maxLength={48}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-indigo-400"
          />
          <div className="mt-3 flex min-h-[3.5rem] flex-wrap content-start gap-1.5">
            {tokens.map((t, k) => (
              <TokenChip
                key={k}
                tint={t.unk ? "#e4e4e7" : mix(TOKEN_COLORS[t.id % TOKEN_COLORS.length], "#ffffff", 0.72)}
                title={t.unk ? "Not in the vocabulary: gets a fallback id for the character" : `token id ${t.id}`}
              >
                {vis(t.tok)}
                <span className="ml-1 text-[10px] text-zinc-500">{t.id}</span>
              </TokenChip>
            ))}
          </div>
          <div className="mt-3">
            <Readouts cols={3}>
              <Readout label="Characters" value={String(chars)} />
              <Readout label="Tokens" value={String(tokens.length)} color={C.blue} />
              <Readout label="Chars / token" value={tokens.length ? fmt(chars / tokens.length, 2) : "-"} sub={`vocabulary: ${VOCAB.length - (BPE.merges.length - nMerges)}`} />
            </Readouts>
          </div>
        </div>
      </div>
      <Narration>
        {st.i === 0
          ? "Start: every word is a row of single characters plus an end mark. Text is cut into single characters, so it takes the most tokens."
          : state.next === null && nMerges === BPE.merges.length
            ? `Merge ${nMerges} produced "${vis(lastMerged ?? "")}". No pair appears twice any more, so training stops. Common words now take one or two tokens. New words still break into smaller pieces.`
            : `Merge ${nMerges} glued the most common pair into "${vis(lastMerged ?? "")}" (orange). The vocabulary grew by one, and common text got shorter.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Next-token distribution: temperature, top-k, top-p               */
/* ------------------------------------------------------------------ */

const CANDS = ["▁little", "▁young", "▁king", "▁princess", "▁small", "▁man", "▁girl", "▁dragon", "▁very", "▁beautiful", "▁wizard", "▁of"];
const LOGITS = [4.2, 3.9, 3.5, 3.3, 3.0, 2.7, 2.6, 2.2, 1.6, 1.4, 1.0, -0.2];

function softmaxT(z: readonly number[], T: number): number[] {
  if (T < 0.05) return z.map((_, i) => (i === z.indexOf(Math.max(...z)) ? 1 : 0));
  const s = z.map((v) => v / T);
  const m = Math.max(...s);
  const e = s.map((v) => Math.exp(v - m));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}

function pipeline(T: number, k: number, p: number) {
  const base = softmaxT(LOGITS, 1);
  const temp = softmaxT(LOGITS, T);
  const n1 = Math.min(k, temp.length);
  const s1 = temp.slice(0, n1).reduce((a, b) => a + b, 0);
  let n = n1;
  if (p < 1) {
    let cum = 0;
    n = 0;
    for (let i = 0; i < n1; i++) {
      cum += temp[i] / s1;
      n = i + 1;
      if (cum >= p - 1e-9) break;
    }
  }
  const massKept = temp.slice(0, n).reduce((a, b) => a + b, 0);
  const fin = temp.map((v, i) => (i < n ? v / massKept : 0));
  return { base, temp, n, fin, massKept };
}

type Draws = { counts: number[]; seq: number[]; clicks: number };
const EMPTY: Draws = { counts: LOGITS.map(() => 0), seq: [], clicks: 0 };

const PRESETS: { name: string; T: number; k: number; p: number }[] = [
  { name: "Greedy (T=0)", T: 0, k: 12, p: 1 },
  { name: "Balanced", T: 0.7, k: 12, p: 0.9 },
  { name: "Creative", T: 1.2, k: 12, p: 0.95 },
  { name: "Unfiltered T=2", T: 2, k: 12, p: 1 },
];

export function NextTokenSampler() {
  const [T, setT] = useState(1);
  const [k, setK] = useState(12);
  const [p, setP] = useState(1);
  const [draws, setDraws] = useState<Draws>(EMPTY);
  const pl = pipeline(T, k, p);
  const total = draws.counts.reduce((a, b) => a + b, 0);
  const scale = Math.max(1e-9, ...pl.temp, ...pl.fin);
  const bits = (ps: number[]) => entropy(ps) / Math.LN2;
  const hFin = bits(pl.fin);

  const apply = (nt: number, nk: number, np: number) => {
    setT(nt);
    setK(nk);
    setP(np);
    setDraws(EMPTY);
  };
  const draw = (m: number) => {
    const rng = mulberry32(7919 * (draws.clicks + 1) + 31 * m);
    const counts = [...draws.counts];
    const seq = [...draws.seq];
    for (let j = 0; j < m; j++) {
      const r = rng();
      let cum = 0;
      let pick = pl.n - 1;
      for (let i = 0; i < pl.n; i++) {
        cum += pl.fin[i];
        if (r < cum) {
          pick = i;
          break;
        }
      }
      counts[pick] += 1;
      seq.push(pick);
    }
    setDraws({ counts, seq: seq.slice(-10), clicks: draws.clicks + 1 });
  };

  return (
    <Figure
      title={'Prompt: "Once upon a time, there was a ..."'}
      caption="A toy with 12 words and scores we chose ourselves. Steps, in order: divide the scores by T, turn them into chances, keep the top-k, keep the smallest top set that reaches p, rescale to 100%, then draw. Thin orange bars show how often each word was drawn."
      controls={
        <div className="grid gap-3">
          <ControlGrid cols={3}>
            <Slider label="Temperature T" value={T} onChange={(v) => apply(v, k, p)} min={0} max={2.5} step={0.05} format={(v) => (v < 0.05 ? "0 (greedy)" : fmt(v, 2))} />
            <Slider label="Top-k" value={k} onChange={(v) => apply(T, v, p)} min={1} max={12} step={1} format={(v) => (v >= 12 ? "off" : String(v))} />
            <Slider label="Top-p (nucleus)" value={p} onChange={(v) => apply(T, k, v)} min={0.1} max={1} step={0.05} format={(v) => (v >= 1 ? "off" : fmt(v, 2))} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((pr) => (
              <Button key={pr.name} variant="ghost" size="sm" onClick={() => apply(pr.T, pr.k, pr.p)}>
                {pr.name}
              </Button>
            ))}
            <span className="mx-1 h-5 w-px bg-zinc-300" />
            <Button size="sm" onClick={() => draw(1)}>
              Sample 1 token
            </Button>
            <Button size="sm" variant="secondary" onClick={() => draw(200)}>
              Sample 200
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDraws(EMPTY)}>
              Clear draws
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-0.5">
        {CANDS.map((c, i) => {
          const kept = i < pl.n;
          const val = kept ? pl.fin[i] : pl.temp[i];
          const freq = total > 0 ? draws.counts[i] / total : 0;
          return (
            <div key={c}>
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.6rem] items-center gap-2 text-[13px]">
                <div className={`truncate text-right font-mono ${kept ? "text-zinc-800" : "text-zinc-400 line-through"}`}>{c}</div>
                <div className="relative h-[22px] rounded-md bg-zinc-100">
                  <div
                    className="absolute left-0 top-0 h-4 rounded-md transition-[width] duration-300 ease-out"
                    style={{ width: `${((100 * val) / scale).toFixed(2)}%`, backgroundColor: kept ? C.blue : "#d4d4d8" }}
                  />
                  {total > 0 && (
                    <div className="absolute bottom-0 left-0 h-[5px] rounded-sm" style={{ width: `${((100 * freq) / scale).toFixed(2)}%`, backgroundColor: C.orange }} />
                  )}
                </div>
                <div className={`text-right font-mono tabular-nums ${kept ? "text-zinc-800" : "text-zinc-400"}`}>{kept ? `${(val * 100).toFixed(1)}%` : "cut"}</div>
              </div>
              {i === pl.n - 1 && pl.n < CANDS.length && (
                <div className="my-0.5 flex items-center gap-2 text-[11px] font-semibold text-rose-600">
                  <span className="flex-1 border-t-2 border-dashed border-rose-400" />
                  {`cut line: ${pl.n} kept, ${CANDS.length - pl.n} removed`}
                  <span className="flex-1 border-t-2 border-dashed border-rose-400" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex min-h-[2rem] flex-wrap items-center gap-1.5 text-sm text-zinc-600">
        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{`Draws (${total}):`}</span>
        {draws.seq.length === 0 && <span className="text-zinc-400">press a sample button</span>}
        {draws.seq.map((s, j) => (
          <TokenChip key={j} tint={mix(C.blue, "#ffffff", 0.78)}>
            {CANDS[s]}
          </TokenChip>
        ))}
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Tokens kept" value={`${pl.n} / ${CANDS.length}`} />
          <Readout label="Chance kept" value={`${(pl.massKept * 100).toFixed(1)}%`} sub="after temperature" />
          <Readout label="Entropy (unsureness)" value={`${fmt(hFin, 2)} bits`} color={C.blue} sub={`was ${fmt(bits(pl.base), 2)} at T=1, no cut`} />
          <Readout label="Effective choices" value={fmt(Math.pow(2, hFin), 1)} sub="2 to the power of entropy" />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Greedy vs beam search on a hand-built tree                       */
/* ------------------------------------------------------------------ */

type Spec = { label: string; p: number; kids?: Spec[] };
const TREE: Spec = {
  label: "<s>",
  p: 1,
  kids: [
    {
      label: "The",
      p: 0.5,
      kids: [
        { label: "cat", p: 0.35, kids: [{ label: "sat", p: 0.4 }, { label: "ran", p: 0.3 }] },
        { label: "dog", p: 0.3, kids: [{ label: "barked", p: 0.35 }, { label: "sat", p: 0.3 }] },
      ],
    },
    {
      label: "A",
      p: 0.4,
      kids: [
        { label: "quick", p: 0.8, kids: [{ label: "brown", p: 0.6 }, { label: "red", p: 0.3 }] },
        { label: "fast", p: 0.1, kids: [{ label: "fox", p: 0.5 }, { label: "car", p: 0.3 }] },
      ],
    },
    {
      label: "One",
      p: 0.1,
      kids: [
        { label: "day", p: 0.6, kids: [{ label: "when", p: 0.7 }, { label: "I", p: 0.2 }] },
        { label: "night", p: 0.3, kids: [{ label: "fell", p: 0.6 }, { label: "was", p: 0.3 }] },
      ],
    },
  ],
};

type TNode = { id: number; label: string; p: number; parent: number; depth: number; kids: number[]; y: number };
const NODES: TNode[] = [];
let leafCounter = 0;
function build(spec: Spec, parent: number, depth: number): number {
  const id = NODES.length;
  NODES.push({ id, label: spec.label, p: spec.p, parent, depth, kids: [], y: 0 });
  if (!spec.kids) {
    NODES[id].y = 24 + leafCounter * 34;
    leafCounter++;
  } else {
    for (const kid of spec.kids) NODES[id].kids.push(build(kid, id, depth + 1));
    const ys = NODES[id].kids.map((c) => NODES[c].y);
    NODES[id].y = ys.reduce((a, b) => a + b, 0) / ys.length;
  }
  return id;
}
build(TREE, -1, 0);
const TREE_H = 24 + leafCounter * 34;
const COL_X = [6, 166, 326, 486];
const NODE_W = 104;
const NODE_H = 28;

type BeamResult = { survivors: Set<number>[]; candidates: Set<number>[]; finals: { ids: number[]; p: number }[] };
function runBeam(width: number): BeamResult {
  let beams = [{ ids: [0], p: 1 }];
  const survivors: Set<number>[] = [new Set([0])];
  const candidates: Set<number>[] = [new Set([0])];
  for (let d = 1; d <= 3; d++) {
    const cand: { ids: number[]; p: number }[] = [];
    for (const b of beams) {
      for (const c of NODES[b.ids[b.ids.length - 1]].kids) cand.push({ ids: [...b.ids, c], p: b.p * NODES[c].p });
    }
    cand.sort((a, b) => b.p - a.p);
    beams = cand.slice(0, width);
    candidates.push(new Set(cand.map((x) => x.ids[d])));
    survivors.push(new Set(beams.map((x) => x.ids[d])));
  }
  return { survivors, candidates, finals: beams };
}

const ALL_LEAF_PATHS = NODES.filter((n) => n.kids.length === 0).map((n) => {
  const ids: number[] = [];
  for (let c = n.id; c >= 0; c = NODES[c].parent) ids.unshift(c);
  return { ids, p: ids.reduce((a, id) => a * NODES[id].p, 1) };
});
const BEST = ALL_LEAF_PATHS.reduce((a, b) => (b.p > a.p ? b : a));
const words = (ids: number[]) => ids.slice(1).map((id) => NODES[id].label).join(" ");

export function BeamSearchTree() {
  const [width, setWidth] = useState(1);
  const res = runBeam(width);
  const greedy = runBeam(1).finals[0];
  const top = res.finals[0];
  const topEdges = new Set(top.ids);
  const status = (n: TNode) => {
    if (res.survivors[n.depth].has(n.id)) return "kept";
    if (res.candidates[n.depth].has(n.id)) return "pruned";
    return "unseen";
  };
  return (
    <Figure
      title="Greedy vs beam search"
      caption="Each box shows a word and its chance of coming next after the words before it (only a few likely words are drawn). Blue boxes are kept, dashed red boxes were scored and dropped, faded boxes were never reached. The orange path is the best sentence the search found."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Beam width" value={width} onChange={setWidth} min={1} max={3} step={1} format={(v) => (v === 1 ? "1 (greedy)" : String(v))} />
        </ControlGrid>
      }
    >
      <svg viewBox={`0 0 600 ${TREE_H}`} className="h-auto w-full" role="img" aria-label="Tree of possible sentences, comparing greedy picking with beam search">
        {NODES.filter((n) => n.parent >= 0).map((n) => {
          const par = NODES[n.parent];
          const x1 = COL_X[par.depth] + NODE_W;
          const x2 = COL_X[n.depth];
          const mid = (x1 + x2) / 2;
          const inBest = topEdges.has(n.id) && topEdges.has(par.id);
          const s = status(n);
          return (
            <path
              key={`e${n.id}`}
              d={`M ${x1} ${par.y} C ${mid} ${par.y}, ${mid} ${n.y}, ${x2} ${n.y}`}
              fill="none"
              stroke={inBest ? C.orange : s === "kept" ? C.blue : "#d4d4d8"}
              strokeWidth={inBest ? 4 : s === "kept" ? 2 : 1}
              opacity={s === "unseen" ? 0.5 : 1}
            />
          );
        })}
        {NODES.map((n) => {
          const s = n.depth === 0 ? "kept" : status(n);
          const fill = s === "kept" ? mix(C.blue, "#ffffff", 0.75) : s === "pruned" ? "#fff1f2" : "#fafafa";
          const stroke = s === "kept" ? C.blue : s === "pruned" ? "#f43f5e" : "#d4d4d8";
          return (
            <g key={n.id} opacity={s === "unseen" ? 0.45 : 1}>
              <rect
                x={COL_X[n.depth]}
                y={n.y - NODE_H / 2}
                width={NODE_W}
                height={NODE_H}
                rx={7}
                fill={fill}
                stroke={stroke}
                strokeWidth={topEdges.has(n.id) ? 3 : 1.5}
                strokeDasharray={s === "pruned" ? "4 3" : undefined}
              />
              <text x={COL_X[n.depth] + 8} y={n.y + 4} fontSize={12} fontFamily="monospace" fill="#27272a">
                {n.label}
              </text>
              {n.depth > 0 && (
                <text x={COL_X[n.depth] + NODE_W - 6} y={n.y + 4} fontSize={11} fontFamily="monospace" textAnchor="end" fill="#52525b">
                  {fmt(n.p, 2)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Greedy result" value={fmt(greedy.p, 3)} sub={words(greedy.ids)} />
          <Readout label={`Beam ${width} best`} value={fmt(top.p, 3)} color={C.orange} sub={words(top.ids)} />
          <Readout label="Best of all 12 paths" value={fmt(BEST.p, 3)} sub={words(BEST.ids)} />
        </Readouts>
      </div>
      <Narration>
        {width === 1
          ? `Greedy takes "The" (0.50) because it is the best first token, and cannot go back. Its sentence has chance ${fmt(greedy.p, 3)}, but "A quick brown" has ${fmt(BEST.p, 3)}: a weaker first word leads to much stronger next words.`
          : top.p >= BEST.p - 1e-12
            ? `With ${width} beams the search keeps "A" after the first step, finds "A quick brown" (${fmt(BEST.p, 3)}) and beats greedy (${fmt(greedy.p, 3)}). Beam search is still a rule of thumb: a beam that is too narrow can miss the best sentence.`
            : "This beam is still too narrow to find the best sentence."}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. KV cache                                                         */
/* ------------------------------------------------------------------ */

const KV_BYTES_PER_TOKEN = 2 * 32 * 4096 * 2; // K and V, 32 layers, d_model 4096, fp16

function mem(bytes: number): string {
  if (bytes >= 2 ** 30) return `${fmt(bytes / 2 ** 30, 2)} GiB`;
  return `${fmt(bytes / 2 ** 20, 1)} MiB`;
}

export function KvCacheLoop() {
  const [P, setP] = useState(6);
  const [N, setN] = useState(10);
  const [cache, setCache] = useState(true);
  const [ctx, setCtx] = useState(4096);
  const noCache = N * P + (N * (N - 1)) / 2;
  const withCache = P + N - 1;
  const big = { n: 1000 * 1000 + (1000 * 999) / 2, c: 1000 + 999 };

  return (
    <Figure
      title="Writing one token at a time, with and without a KV cache"
      caption="Each row is one step that writes one new token. Each square is one token in the text. A coloured square is computed in that step. A gray square is read from the cache instead."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Prompt tokens" value={P} onChange={setP} min={1} max={16} step={1} />
          <Slider label="Generated tokens" value={N} onChange={setN} min={1} max={24} step={1} />
          <Toggle label="Use KV cache" checked={cache} onChange={setCache} />
        </ControlGrid>
      }
    >
      <div className="grid gap-[3px] overflow-x-auto">
        {Array.from({ length: N }, (_, t) => {
          const len = P + t;
          return (
            <div key={t} className="flex items-center gap-2">
              <span className="w-12 shrink-0 text-right font-mono text-[11px] text-zinc-500">{`step ${t + 1}`}</span>
              <div className="flex gap-[2px]">
                {Array.from({ length: len }, (_, j) => {
                  const reused = cache && t > 0 && j < len - 1;
                  return <span key={j} className="inline-block h-[10px] w-[10px] rounded-[2px]" style={{ backgroundColor: reused ? "#d4d4d8" : j >= P ? C.orange : C.blue }} />;
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-zinc-600">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: C.blue }} />computed (prompt)</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: C.orange }} />computed (generated)</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-zinc-300" />reused from cache</span>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Positions computed" value={String(cache ? withCache : noCache)} color={C.blue} sub={cache ? "P + N - 1" : "N*P + N(N-1)/2"} />
          <Readout label="Without cache" value={String(noCache)} />
          <Readout label="Speedup here" value={`${fmt(noCache / withCache, 1)}x`} sub={`at P = N = 1000: ${fmt(big.n / big.c, 0)}x`} />
        </Readouts>
      </div>
      <div className="mt-4 rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-200">
        <Slider label="Text length (tokens) for the memory estimate" value={ctx} onChange={setCtx} min={256} max={32768} step={256} />
        <div className="mt-2 text-sm text-zinc-700">
          {`Take a model with 32 layers, 4096 numbers per token in each layer, and 2 bytes per number. It stores ${KV_BYTES_PER_TOKEN / 1024} KiB of keys and values per token, so one text of ${ctx} tokens needs `}
          <b>{mem(KV_BYTES_PER_TOKEN * ctx)}</b>
          {" of cache. The cache spends memory to save computing, so serving long texts is limited by memory."}
        </div>
      </div>
    </Figure>
  );
}
