"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Slider, Toggle, ControlGrid } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Plot, Polyline, Dot } from "@/components/viz/plot";
import { C, SERIES, mix, textOn } from "@/components/viz/colors";
import {
  END,
  FRAMES,
  ID,
  MERGES,
  SPECIALS,
  avgTokensAt,
  colorIndex,
  encodeText,
  wordCount,
} from "./bpe-core";

/* ---------- shared bits ---------- */

function chipBg(tok: string) {
  return mix(SERIES[colorIndex(tok)], "#ffffff", 0.72);
}

function Chip({ tok, id, small }: { tok: string; id?: number | string; small?: boolean }) {
  const bg = chipBg(tok);
  const special = SPECIALS.includes(tok);
  return (
    <span
      className="inline-flex flex-col items-center rounded-md border px-1.5 py-0.5 font-mono leading-tight"
      style={{
        backgroundColor: special ? "#e4e4e7" : bg,
        color: textOn(special ? "#e4e4e7" : bg),
        borderColor: special ? "#a1a1aa" : mix(SERIES[colorIndex(tok)], "#ffffff", 0.35),
        fontSize: small ? "0.75rem" : "0.875rem",
      }}
    >
      <span>{tok}</span>
      {id !== undefined && <span className="text-[10px] opacity-70">{id}</span>}
    </span>
  );
}

function Chips({ toks, showIds = true }: { toks: string[]; showIds?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1">
      {toks.map((t, i) => (
        <Chip key={`${i}-${t}`} tok={t} id={showIds ? ID[t] : undefined} />
      ))}
    </div>
  );
}

const fmtInt = (n: number) => n.toLocaleString("en-US");

/* ---------- Figure 1: BPE training ---------- */

export function BpeTrainingFigure() {
  const st = useStepper(FRAMES.length);
  const f = FRAMES[Math.max(0, st.i)];
  const last = f.merges[f.merges.length - 1];
  const next = f.pairs[0];
  const top = f.pairs.slice(0, 8);
  const startTokens = FRAMES[0].words.reduce((a, w) => a + w.symbols.length * w.count, 0);
  const totalTokens = f.words.reduce((s, w) => s + w.symbols.length * w.count, 0);
  return (
    <Figure
      title="Figure 1. Training BPE: merge the most frequent pair, repeat"
      caption="Corpus: low ×5, lower ×2, newest ×6, widest ×3. Each word ends with the marker </w>. Ties are broken alphabetically (first symbol, then second)."
      controls={<StepControls stepper={st} />}
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Corpus after {st.i} merge{st.i === 1 ? "" : "s"}
          </div>
          <div className="space-y-2">
            {f.words.map((w, wi) => (
              <div key={wi} className="flex flex-wrap items-center gap-2">
                <span className="w-9 shrink-0 text-right text-xs text-zinc-500">×{w.count}</span>
                <div className="flex flex-wrap gap-1">
                  {w.symbols.map((s, si) => (
                    <Chip key={`${si}-${s}`} tok={s} small />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Merges learned so far ({f.merges.length})
          </div>
          <div className="mt-1 flex flex-wrap gap-1 font-mono text-xs">
            {f.merges.length === 0 && <span className="text-zinc-400">none yet</span>}
            {f.merges.map((m, i) => (
              <span
                key={i}
                className="rounded border px-1.5 py-0.5"
                style={{
                  borderColor: i === f.merges.length - 1 ? C.blue : "#d4d4d8",
                  backgroundColor: i === f.merges.length - 1 ? mix(C.blue, "#ffffff", 0.85) : "transparent",
                  color: "#27272a",
                }}
              >
                {i + 1}. {m.a} + {m.b}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Adjacent pair counts now (top {Math.min(8, top.length)})
          </div>
          {top.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 p-3 text-sm text-zinc-500">
              No pairs left: every word is a single token.
            </div>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {top.map((p, i) => (
                  <tr
                    key={`${p.a}|${p.b}`}
                    style={{ backgroundColor: i === 0 ? mix(C.orange, "#ffffff", 0.8) : "transparent" }}
                    className="border-b border-zinc-200"
                  >
                    <td className="px-2 py-1 font-mono text-zinc-900">
                      {p.a} + {p.b}
                    </td>
                    <td className="px-2 py-1 text-right font-semibold text-zinc-900">{p.n}</td>
                    <td className="px-2 py-1 text-xs text-zinc-500">{i === 0 ? "merged next" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="mt-2 text-xs text-zinc-500">
            Tokens needed for the whole corpus: <b className="text-zinc-800">{totalTokens}</b> (starts at {startTokens})
          </div>
        </div>
      </div>
      <Narration>
        {st.i === 0 ? (
          <>
            Start: every word is split into single characters plus the end marker. The most frequent adjacent pair is{" "}
            <b>
              {next.a} + {next.b}
            </b>{" "}
            ({next.n} times). Press next to merge it.
          </>
        ) : (
          <>
            Merge {st.i}: <b>{last.a}</b> + <b>{last.b}</b> → <b>{last.a + last.b}</b> (it appeared {last.n} times).{" "}
            {next ? (
              <>
                Pairs are recounted; the new winner is{" "}
                <b>
                  {next.a} + {next.b}
                </b>{" "}
                ({next.n}).
              </>
            ) : (
              <>Nothing left to merge, so training would stop here (a real run stops at a chosen vocabulary size).</>
            )}
          </>
        )}
      </Narration>
    </Figure>
  );
}

/* ---------- Figure 2: tokenizer playground ---------- */

const PRESETS = [
  { value: "seen", label: "Seen words", text: "newest lower widest low" },
  { value: "new", label: "New words", text: "lowest newer slowest" },
  { value: "rare", label: "Rare words", text: "unbelievably strawberry" },
  { value: "nums", label: "Numbers", text: "12345 and 2026" },
  { value: "odd", label: "Odd symbols", text: "café ☕ low" },
];

export function TokenizerPlayground() {
  const [text, setText] = useState(PRESETS[1].text);
  const [preset, setPreset] = useState("new");
  const [special, setSpecial] = useState(false);
  const base = encodeText(text);
  const toks = special ? ["<bos>", ...base, "<eos>"] : base;
  const chars = text.length;
  const words = wordCount(text);
  const n = toks.length;
  return (
    <Figure
      title="Figure 2. Tokenizer playground (uses the 15 merges from Figure 1)"
      caption="Toy tokenizer: lowercases the text, then applies the merges in the order they were learned. Letters, digits and . , ? ! ' are in the starting alphabet; anything else becomes <unk> (a real byte-level tokenizer would fall back to bytes instead)."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Pick a sentence"
            options={PRESETS.map((p) => ({ value: p.value, label: p.label }))}
            value={preset}
            onChange={(v) => {
              setPreset(v);
              const p = PRESETS.find((q) => q.value === v);
              if (p) setText(p.text);
            }}
          />
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setPreset("");
            }}
            rows={2}
            aria-label="Text to tokenize"
            className="w-full rounded-md border border-zinc-300 bg-white p-2 font-mono text-sm text-zinc-900"
          />
          <Toggle label="Add special tokens <bos> and <eos>" checked={special} onChange={setSpecial} />
        </div>
      }
    >
      <div className="min-h-[3.5rem] rounded-md border border-zinc-200 bg-white p-2">
        {n === 0 ? <span className="text-sm text-zinc-400">Type something above.</span> : <Chips toks={toks} />}
      </div>
      <Readouts cols={4}>
        <Readout label="Characters" value={String(chars)} />
        <Readout label="Words" value={String(words)} />
        <Readout label="Tokens" value={String(n)} color={C.blue} />
        <Readout label="Tokens per word" value={words ? (n / words).toFixed(2) : "–"} sub={n ? `${(chars / n).toFixed(1)} chars per token` : undefined} />
      </Readouts>
      <Narration>
        The number under each chip is its token ID, the row of the embedding table that the model looks up. The model
        never sees the letters, only these IDs. Try a word you know is not in the corpus: it is built from the pieces
        that are.
      </Narration>
    </Figure>
  );
}

/* ---------- Figure 3: why spelling and counting are hard ---------- */

const BIG_SPLITS: Record<string, string[]> = {
  strawberry: ["str", "aw", "berry"],
  unbelievably: ["un", "belie", "vably"],
  "12345": ["123", "45"],
  "1234567": ["123", "456", "7"],
};

function fakeId(chunk: string) {
  let h = 7;
  for (let i = 0; i < chunk.length; i++) h = (h * 131 + chunk.charCodeAt(i)) % 50000;
  return h;
}

function countIn(s: string, ch: string) {
  if (!ch) return 0;
  return s.split(ch).length - 1;
}

export function SpellingFigure() {
  const [word, setWord] = useState("strawberry");
  const [mode, setMode] = useState("big");
  const [letter, setLetter] = useState("r");
  const [peek, setPeek] = useState(false);
  const ch = letter.toLowerCase();
  const toks: { t: string; id: number }[] =
    mode === "toy"
      ? encodeText(word)
          .filter((t) => t !== END)
          .map((t) => ({ t: t.endsWith(END) ? t.slice(0, -END.length) : t, id: ID[t] }))
      : BIG_SPLITS[word].map((t) => ({ t, id: fakeId(t) }));
  const total = countIn(word, ch);
  const holding = toks.filter((x) => countIn(x.t, ch) > 0).length;
  return (
    <Figure
      title="Figure 3. What the model reads is not what you read"
      caption="The big-vocabulary splits are illustrative chunks and the IDs are made up: real tokenizers differ in detail. The toy mode uses the real 15 merges from Figure 1."
      controls={
        <ControlGrid cols={3}>
          <Segmented
            label="Word"
            options={[
              { value: "strawberry", label: "strawberry" },
              { value: "unbelievably", label: "unbelievably" },
              { value: "12345", label: "12345" },
              { value: "1234567", label: "1234567" },
            ]}
            value={word}
            onChange={(v) => {
              setWord(v);
              setLetter(/^\d/.test(v) ? "3" : "r");
            }}
          />
          <Segmented
            label="Tokenizer"
            options={[
              { value: "big", label: "Big vocabulary (illustrative)" },
              { value: "toy", label: "Our toy merges" },
            ]}
            value={mode}
            onChange={setMode}
          />
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700">
            Count this character
            <input
              value={letter}
              maxLength={1}
              onChange={(e) => setLetter(e.target.value)}
              aria-label="Character to count"
              className="w-16 rounded-md border border-zinc-300 bg-white p-1 text-center font-mono text-base text-zinc-900"
            />
          </label>
        </ControlGrid>
      }
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-md border border-zinc-200 bg-white p-3">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">What you see</div>
          <div className="flex flex-wrap gap-0.5 font-mono text-lg">
            {word.split("").map((c, i) => (
              <span
                key={i}
                className="rounded px-1"
                style={{
                  backgroundColor: c.toLowerCase() === ch && ch ? mix(C.orange, "#ffffff", 0.6) : "transparent",
                  color: "#18181b",
                }}
              >
                {c}
              </span>
            ))}
          </div>
          <div className="mt-1 text-sm text-zinc-600">
            Easy: &ldquo;{ch || "?"}&rdquo; appears <b>{total}</b> time{total === 1 ? "" : "s"}.
          </div>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-3">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">What the model reads</div>
          <div className="flex flex-wrap gap-1">
            {toks.map((x, i) => (
              <span key={i} className="inline-flex flex-col items-center">
                <Chip tok={x.t || "·"} id={x.id} />
                {peek && (
                  <span className="mt-0.5 font-mono text-[11px] text-zinc-600">
                    {x.t.split("").join(" ")} → {countIn(x.t, ch)}
                  </span>
                )}
              </span>
            ))}
          </div>
          <div className="mt-2">
            <Toggle label="Peek inside each token (the model cannot)" checked={peek} onChange={setPeek} />
          </div>
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Tokens" value={String(toks.length)} />
        <Readout label="Tokens that contain it" value={String(holding)} sub="counts split across these" />
        <Readout label="Right answer" value={String(total)} color={C.green} />
      </Readouts>
      <Narration>
        To answer &ldquo;how many {ch || "?"}s?&rdquo; the model would have to know the spelling hidden inside each opaque ID and
        add them up. It only learns that indirectly from text, so it often gets it wrong. Numbers suffer the same way:
        a number is cut into chunks that need not line up with digits or place value.
      </Narration>
    </Figure>
  );
}

/* ---------- Figure 4: vocabulary size trade-off ---------- */

const D_MODEL = 768;
const REAL_V = [32000, 50000, 100000, 200000];
const BASE_SYMBOLS = FRAMES[0].words.reduce((set, w) => new Set([...set, ...w.symbols]), new Set<string>()).size;

export function VocabTradeoff() {
  const [k, setK] = useState(4);
  const [real, setReal] = useState("50000");
  const maxK = MERGES.length;
  const avg = avgTokensAt(k);
  const v = BASE_SYMBOLS + k;
  const params = v * D_MODEL;
  const pts: [number, number][] = Array.from({ length: maxK + 1 }, (_, i) => [i, avgTokensAt(i)]);
  const rv = Number(real);
  const rparams = rv * D_MODEL;
  return (
    <Figure
      title="Figure 4. More merges: shorter sequences, bigger embedding table"
      caption={`Toy corpus from Figure 1 (16 words; the end marker counts as part of a token). Embedding width d = ${D_MODEL} as an example.`}
      controls={<Slider label="Number of merges learned" value={k} onChange={setK} min={0} max={maxK} step={1} />}
    >
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Plot
          x={[0, maxK]}
          y={[0, 6.5]}
          width={480}
          height={260}
          ariaLabel="Average tokens per word falls as the number of merges grows"
          xLabel="merges learned"
          yLabel="average tokens per word"
          axes="frame"
          grid
        >
          {(s) => (
            <>
              <Polyline s={s} points={pts} color={C.blue} />
              <Dot s={s} x={k} y={avg} r={6} color={C.orange} title={`${k} merges`} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Readouts cols={2}>
            <Readout label="Vocabulary size" value={String(v)} sub={`${BASE_SYMBOLS} symbols + ${k} merges`} />
            <Readout label="Avg tokens per word" value={avg.toFixed(2)} color={C.blue} />
          </Readouts>
          <Readout label={`Embedding table (${v} × ${D_MODEL})`} value={`${fmtInt(params)} numbers`} color={C.orange} />
          <div className="border-t border-zinc-200 pt-2">
            <Segmented
              label="Real-size vocabulary (same d)"
              options={REAL_V.map((x) => ({ value: String(x), label: fmtInt(x) }))}
              value={real}
              onChange={setReal}
            />
            <div className="mt-2 text-sm text-zinc-700">
              {fmtInt(rv)} × {D_MODEL} = <b>{fmtInt(rparams)}</b> numbers, about <b>{(rparams * 4 / 1e6).toFixed(1)} MB</b> at
              4 bytes each.
            </div>
          </div>
        </div>
      </div>
      <Narration>
        Slide right: each merge turns a common pair into one symbol, so the same text needs fewer tokens (shorter
        sequences, cheaper attention, more text per context window). But every new token adds a row to the embedding
        table, and rare tokens are seen so few times that their rows are poorly trained. The curve also flattens:
        later merges help less.
      </Narration>
    </Figure>
  );
}
