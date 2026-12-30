"use client";

import { useMemo, useState } from "react";
import { FnPath, Label, Legend, ParamPath, Plot, Rect, Seg, HLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { eigSym2, mat2 } from "@/lib/linalg";
import { mulberry32, randn } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { sigmoid } from "@/lib/stats";
import { ClassMark, RegionFill, contourPath, evalGrid, type LP } from "./_shared-b";

const SPAM = C.orange;
const HAM = C.blue;

/** 0.000486 -> "4.86 × 10⁻⁴" */
function sci(x: number, digits = 2): string {
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / 10 ** e;
  const sup: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  return `${m.toFixed(digits)} × 10${String(e)
    .split("")
    .map((ch) => sup[ch] ?? ch)
    .join("")}`;
}

// ------------------------------------------------------------------
// 1. Naive Bayes by hand: six emails, one query, every number shown.
// ------------------------------------------------------------------

const CORPUS: { words: string[]; spam: boolean }[] = [
  { words: ["win", "cash", "now"], spam: true },
  { words: ["free", "cash", "offer"], spam: true },
  { words: ["win", "free", "prize"], spam: true },
  { words: ["team", "meeting", "today"], spam: false },
  { words: ["project", "meeting", "notes"], spam: false },
  { words: ["free", "lunch", "today"], spam: false },
];
const QUERY = ["free", "cash", "today"];

const HAND = (() => {
  const vocab: string[] = [];
  const cs = new Map<string, number>();
  const ch = new Map<string, number>();
  for (const e of CORPUS)
    for (const w of e.words) {
      if (!vocab.includes(w)) vocab.push(w);
      const m = e.spam ? cs : ch;
      m.set(w, (m.get(w) ?? 0) + 1);
    }
  const nS = [...cs.values()].reduce((a, b) => a + b, 0);
  const nH = [...ch.values()].reduce((a, b) => a + b, 0);
  const V = vocab.length;
  const docsS = CORPUS.filter((e) => e.spam).length;
  const priorS = docsS / CORPUS.length;
  const cnt = (w: string, spam: boolean) => (spam ? cs : ch).get(w) ?? 0;
  const lap = (w: string, spam: boolean) => (cnt(w, spam) + 1) / ((spam ? nS : nH) + V);
  const prodS = QUERY.reduce((a, w) => a * lap(w, true), 1);
  const prodH = QUERY.reduce((a, w) => a * lap(w, false), 1);
  const scoreS = priorS * prodS;
  const scoreH = (1 - priorS) * prodH;
  return { vocab, cnt, nS, nH, V, docsS, priorS, lap, scoreS, scoreH, post: scoreS / (scoreS + scoreH) };
})();

const HAND_STEPS = [
  `Here are six old emails, each already marked spam or normal. The job: decide about the new email "${QUERY.join(" ")}". Naive Bayes only needs to count words.`,
  `First, how common is each kind (the prior)? ${HAND.docsS} of ${CORPUS.length} emails are spam, so P(spam) = ${HAND.docsS}/${CORPUS.length} = ${fmt(HAND.priorS, 2)} and P(normal) = ${fmt(1 - HAND.priorS, 2)}.`,
  `Count every word on each side. Spam has ${HAND.nS} words in total, normal mail has ${HAND.nH}, and there are V = ${HAND.V} different words. These counts are the whole model.`,
  `Share of each word = its count ÷ all words on that side. But "today" never appears in spam and "cash" never appears in normal mail. Both scores become 0, so there is no way to choose.`,
  `The fix (Laplace, or add-one, smoothing): pretend every word was seen once more on each side. Share = (count + 1) / (all words + V) = (count + 1) / ${HAND.nS + HAND.V}. No share is ever 0 again.`,
  `Now multiply: the prior times the share of each word. This is the "naive" step, which treats the words as not influencing each other. Spam score ${sci(HAND.scoreS)}, normal score ${sci(HAND.scoreH)}.`,
  `Turn the scores into chances: P(spam | email) = ${sci(HAND.scoreS)} / (${sci(HAND.scoreS)} + ${sci(HAND.scoreH)}) = ${fmt(HAND.post, 2)}. "free" and "cash" outweigh "today": spam, but not by much.`,
];

export function NaiveBayesByHand() {
  const st = useStepper(HAND_STEPS.length, { interval: 2600 });
  const k = st.i;
  const showCounts = k >= 2;
  const showRaw = k === 3;
  const showLap = k >= 4;
  return (
    <Figure
      title="Naive Bayes by hand"
      caption={
        <>
          Press the step buttons. Learning is counting, and deciding is one multiplication for each word. Watch step 4: one word that a side never
          used turns that side’s whole score into 0. Smoothing prevents this.
        </>
      }
      controls={<StepControls stepper={st} />}
    >
      <Narration>{HAND_STEPS[k]}</Narration>
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="space-y-2">
          <div className="rounded-xl border-2 border-dashed border-zinc-300 bg-white px-3 py-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">New email</div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {QUERY.map((w) => (
                <span key={w} className="rounded-md bg-violet-100 px-2 py-0.5 font-mono text-[13px] font-semibold text-violet-900">
                  {w}
                </span>
              ))}
              <span className="flex-1" />
              {k === HAND_STEPS.length - 1 ? (
                <span key="ans" className="pi-pop rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ background: SPAM }}>
                  spam · {pct(HAND.post, 0)}
                </span>
              ) : (
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-bold text-zinc-500">?</span>
              )}
            </div>
          </div>
          {CORPUS.map((e, i) => (
            <div key={i} className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-1.5">
              <span
                className={`w-12 shrink-0 rounded-full py-0.5 text-center text-[11px] font-bold text-white transition-shadow ${k === 1 ? "ring-2 ring-zinc-900 ring-offset-1" : ""}`}
                style={{ background: e.spam ? SPAM : HAM }}
              >
                {e.spam ? "spam" : "normal"}
              </span>
              <span className="flex flex-wrap gap-1">
                {e.words.map((w, j) => {
                  const hit = showCounts && QUERY.includes(w);
                  return (
                    <span
                      key={j}
                      className={`rounded px-1.5 font-mono text-[13px] transition-colors ${hit ? "bg-violet-100 font-semibold text-violet-900" : "text-zinc-700"}`}
                    >
                      {w}
                    </span>
                  );
                })}
              </span>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[20rem] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-[11px] uppercase tracking-wide text-zinc-500">
                <th className="py-1.5 pr-2 font-semibold">word</th>
                <th className="px-2 py-1.5 text-right font-semibold" style={{ color: SPAM }}>
                  # spam
                </th>
                <th className="px-2 py-1.5 text-right font-semibold" style={{ color: HAM }}>
                  # normal
                </th>
                <th className="px-2 py-1.5 text-right font-semibold">P(w|spam)</th>
                <th className="py-1.5 pl-2 text-right font-semibold">P(w|normal)</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {HAND.vocab.map((w) => {
                const q = QUERY.includes(w);
                const cS = HAND.cnt(w, true);
                const cH = HAND.cnt(w, false);
                const zS = showRaw && q && cS === 0;
                const zH = showRaw && q && cH === 0;
                return (
                  <tr key={w} className={`border-b border-zinc-100 ${q && showCounts ? "bg-violet-50/70" : ""}`}>
                    <td className={`py-1 pr-2 ${q && showCounts ? "font-semibold text-violet-900" : "text-zinc-700"}`}>{w}</td>
                    <td className="px-2 py-1 text-right">{showCounts ? <span className={k === 2 ? "pi-pop inline-block" : ""}>{cS}</span> : "·"}</td>
                    <td className="px-2 py-1 text-right">{showCounts ? <span className={k === 2 ? "pi-pop inline-block" : ""}>{cH}</span> : "·"}</td>
                    <td className="px-2 py-1 text-right">
                      {q && showRaw && <span className={`rounded px-1 ${zS ? "bg-red-100 font-bold text-red-700 ring-1 ring-red-300" : ""}`}>{`${cS}/${HAND.nS}`}</span>}
                      {q && showLap && <span className="pi-pop inline-block">{`${cS + 1}/${HAND.nS + HAND.V}`}</span>}
                    </td>
                    <td className="py-1 pl-2 text-right">
                      {q && showRaw && <span className={`rounded px-1 ${zH ? "bg-red-100 font-bold text-red-700 ring-1 ring-red-300" : ""}`}>{`${cH}/${HAND.nH}`}</span>}
                      {q && showLap && <span className="pi-pop inline-block">{`${cH + 1}/${HAND.nH + HAND.V}`}</span>}
                    </td>
                  </tr>
                );
              })}
              {showCounts && (
                <tr className="font-semibold text-zinc-900">
                  <td className="py-1.5 pr-2 font-sans text-[12px]">total</td>
                  <td className="px-2 py-1.5 text-right">{HAND.nS}</td>
                  <td className="px-2 py-1.5 text-right">{HAND.nH}</td>
                  <td colSpan={2} className="py-1.5 pl-2 text-right font-sans text-[12px] font-normal text-zinc-500">
                    V = {HAND.V} different words
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {k >= 5 && (
        <div className="pi-pop mt-4 grid gap-2 sm:grid-cols-2">
          {[true, false].map((spam) => {
            const sc = spam ? HAND.scoreS : HAND.scoreH;
            const share = sc / (HAND.scoreS + HAND.scoreH);
            return (
              <div key={String(spam)} className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: spam ? SPAM : HAM }}>
                  {spam ? "spam" : "normal"} score
                </div>
                <div className="mt-0.5 font-mono text-[12.5px] text-zinc-700">
                  {fmt(spam ? HAND.priorS : 1 - HAND.priorS, 1)} × {QUERY.map((w) => `${HAND.cnt(w, spam) + 1}/${(spam ? HAND.nS : HAND.nH) + HAND.V}`).join(" × ")} ={" "}
                  <strong className="text-zinc-900">{sci(sc)}</strong>
                </div>
                {k >= 6 && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
                      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${share * 100}%`, background: spam ? SPAM : HAM }} />
                    </div>
                    <span className="w-12 text-right font-mono text-[13px] font-semibold">{pct(share, 0)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Spam filter lab: click words, watch log-likelihood ratios add up.
// ------------------------------------------------------------------

const VOCAB: { w: string; s: number; h: number }[] = [
  { w: "free", s: 42, h: 6 },
  { w: "winner", s: 18, h: 0 },
  { w: "cash", s: 25, h: 3 },
  { w: "click", s: 30, h: 5 },
  { w: "urgent", s: 15, h: 4 },
  { w: "offer", s: 22, h: 7 },
  { w: "unsubscribe", s: 12, h: 2 },
  { w: "invoice", s: 5, h: 6 },
  { w: "thanks", s: 8, h: 40 },
  { w: "tomorrow", s: 6, h: 25 },
  { w: "report", s: 4, h: 22 },
  { w: "meeting", s: 2, h: 30 },
  { w: "project", s: 3, h: 34 },
  { w: "lunch", s: 0, h: 12 },
];
const NS = VOCAB.reduce((a, v) => a + v.s, 0);
const NH = VOCAB.reduce((a, v) => a + v.h, 0);
const NV = VOCAB.length;
const BY_WORD = new Map(VOCAB.map((v) => [v.w, v]));

const PRESETS: { label: string; words: string[] }[] = [
  { label: "Clear spam", words: ["free", "cash", "click", "winner"] },
  { label: "Work email", words: ["thanks", "meeting", "tomorrow", "report"] },
  { label: "Word never seen in spam", words: ["free", "cash", "click", "lunch"] },
  { label: "Close call", words: ["urgent", "invoice", "meeting"] },
];

function likelihoods(w: string, a: number) {
  const v = BY_WORD.get(w)!;
  const ps = (v.s + a) / (NS + a * NV);
  const ph = (v.h + a) / (NH + a * NV);
  return { ps, ph, llr: Math.log(ps) - Math.log(ph) };
}

/** Floating bars of a waterfall: start/end of each running total. */
function waterfall(steps: readonly number[]) {
  const out: { a: number; b: number }[] = [];
  let run = 0;
  for (const v of steps) {
    const next = run + v;
    out.push({ a: run, b: next });
    run = next;
  }
  return { bars: out, total: run };
}

const fmtLLR = (v: number) => (Number.isNaN(v) ? "undef." : v === Infinity ? "+∞" : v === -Infinity ? "−∞" : `${v > 0 ? "+" : ""}${fmt(v, 2)}`);

export function SpamFilterLab() {
  const [tokens, setTokens] = useState<string[]>(PRESETS[0].words);
  const [smooth, setSmooth] = useState(true);
  const [alpha, setAlpha] = useState(1);
  const [prior, setPrior] = useState(0.4);
  const a = smooth ? alpha : 0;

  const priorLogit = Math.log(prior / (1 - prior));
  const llrs = tokens.map((t) => likelihoods(t, a).llr);
  const { bars, total } = waterfall([priorLogit, ...llrs]);
  const post = sigmoid(total);
  const finite = [priorLogit, ...llrs, ...bars.map((b) => b.b)].filter(Number.isFinite).map(Math.abs);
  const Y = Math.min(16, Math.max(4, Math.ceil(Math.max(0, ...finite) + 1)));
  const cl = (v: number) => (Number.isNaN(v) ? NaN : Math.max(-Y * 1.2, Math.min(Y * 1.2, v)));
  const nCols = tokens.length + 2;

  const zeroWords = [...new Set(tokens)].filter((t) => !Number.isFinite(likelihoods(t, a).llr));
  const verdict = Number.isNaN(post)
    ? `No answer. The email has a word never seen in spam AND a word never seen in normal mail, so both scores are exactly 0. Turn smoothing back on.`
    : zeroWords.length
      ? `"${zeroWords[0]}" was never seen in ${BY_WORD.get(zeroWords[0])!.s === 0 ? "spam" : "normal mail"}, so its chance there is 0 and its bar is infinite. One word overrules all the others: P(spam) = ${post === 1 ? "1" : "0"} exactly.`
      : post > 0.5
        ? `Spam, with a chance of ${pct(post, post > 0.999 ? 2 : 1)}. Each bar is one word's evidence. The bars add up, starting from the prior.`
        : `Normal: P(spam) = ${pct(post, post < 0.001 ? 3 : 1)}. Blue bars push the total down. Add a few spammy words and watch the total climb.`;

  function add(w: string) {
    if (tokens.length < 10) setTokens([...tokens, w]);
  }
  function removeAt(i: number) {
    setTokens(tokens.filter((_, j) => j !== i));
  }

  return (
    <Figure
      title="Build an email and watch the evidence add up"
      caption={
        <>
          Click a word to add it to the email. Click a word in the email to remove it. Each word adds its evidence,{" "}
          <span className="font-mono">ln(P(w|spam) ÷ P(w|normal))</span>. The total (log-odds) is the prior plus all of these: above 0 means spam.
          Try the word never seen in spam with smoothing off, then on.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Prior P(spam)" value={prior} min={0.05} max={0.95} step={0.01} onChange={setPrior} format={(v) => fmt(v, 2)} hint="How common spam is before reading" />
            <div className="space-y-2">
              <Toggle label="Laplace smoothing" checked={smooth} onChange={setSmooth} />
              <Slider label="α (extra count per word)" value={alpha} min={0.1} max={5} step={0.1} onChange={setAlpha} format={(v) => fmt(v, 1)} disabled={!smooth} />
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Log-odds" value={fmtLLR(total)} />
            <Readout label="P(spam | email)" value={Number.isNaN(post) ? "0 / 0" : pct(post, 2)} color={SPAM} />
            <Readout label="Verdict" value={Number.isNaN(post) ? "—" : post > 0.5 ? "spam" : "normal"} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button key={p.label} size="sm" onClick={() => setTokens(p.words)}>
                {p.label}
              </Button>
            ))}
            <div className="flex-1" />
            <Button size="sm" variant="ghost" onClick={() => setTokens([])}>
              Clear email
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{verdict}</Narration>
      <div className="mt-3">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Words (× = how many times more often in spam than in normal mail)</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {VOCAB.map((v) => {
            const l = likelihoods(v.w, a).llr;
            const t = Number.isFinite(l) ? Math.min(1, Math.abs(l) / 3.2) : 1;
            const bg = mix("#ffffff", l > 0 ? SPAM : HAM, 0.12 + 0.45 * t);
            const lr = Math.exp(l);
            return (
              <button
                key={v.w}
                type="button"
                disabled={tokens.length >= 10}
                onClick={() => add(v.w)}
                className="rounded-lg px-2 py-1 font-mono text-[12.5px] text-zinc-900 ring-1 ring-zinc-200 transition-transform hover:-translate-y-0.5 hover:ring-zinc-400 disabled:opacity-50"
                style={{ background: bg }}
              >
                {v.w}
                <span className="ml-1 text-[11px] text-zinc-600">{lr === Infinity ? "×∞" : lr === 0 ? "×0" : `×${lr >= 10 ? fmt(lr, 0) : fmt(lr, lr < 0.1 ? 3 : 2)}`}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 min-h-[2.75rem] rounded-xl border border-zinc-200 bg-white px-3 py-2">
          <span className="mr-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Email</span>
          {tokens.length === 0 && <span className="text-[13px] text-zinc-400">empty: only the prior counts</span>}
          {tokens.map((t, i) => {
            const l = llrs[i];
            return (
              <button
                key={`${t}-${i}`}
                type="button"
                onClick={() => removeAt(i)}
                title="Remove"
                className="pi-pop m-0.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[13px] font-semibold text-white"
                style={{ background: Number.isNaN(l) ? C.muted : l > 0 ? SPAM : HAM }}
              >
                {t} <span className="text-[10px] opacity-80">✕</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-3">
        <Plot
          x={[-0.6, nCols - 0.4]}
          y={[-Y, Y]}
          height={300}
          xTicks={[]}
          yLabel="log-odds (spam vs normal)"
          margin={{ bottom: 58 }}
          ariaLabel="Bars for the prior and each word, adding up to the total log-odds"
          overlay={(s) => (
            <g>
              {["prior", ...tokens, "total"].map((lab, i) => (
                <text
                  key={i}
                  transform={`translate(${s.x(i)} ${s.bottom + 12}) rotate(-32)`}
                  textAnchor="end"
                  fontSize={11.5}
                  fontWeight={i === 0 || i === nCols - 1 ? 700 : 500}
                  fill={C.text}
                >
                  {lab}
                </text>
              ))}
            </g>
          )}
        >
          {(s) => (
            <>
              <Rect s={s} x0={-0.6} x1={nCols - 0.4} y0={0} y1={Y * 1.3} fill={SPAM} opacity={0.04} />
              <Rect s={s} x0={-0.6} x1={nCols - 0.4} y0={-Y * 1.3} y1={0} fill={HAM} opacity={0.04} />
              <HLine s={s} y={0} color={C.ink} dash="" width={1.25} />
              <Label s={s} x={-0.5} y={Y} dy={14} color={SPAM} size={11} weight={600}>
                ↑ toward spam
              </Label>
              <Label s={s} x={-0.5} y={-Y} dy={-6} color={HAM} size={11} weight={600}>
                ↓ toward normal
              </Label>
              {bars.map((b, i) => {
                if (Number.isNaN(b.b)) return null;
                const isPrior = i === 0;
                const v = isPrior ? priorLogit : llrs[i - 1];
                const color = isPrior ? C.violet : v > 0 ? SPAM : HAM;
                const y0 = cl(b.a);
                const y1 = cl(b.b);
                return (
                  <g key={i}>
                    <Rect s={s} x0={i - 0.34} x1={i + 0.34} y0={y0} y1={y1} fill={color} opacity={0.85} rx={2} />
                    {i < bars.length - 1 && Number.isFinite(b.b) && <Seg s={s} x1={i + 0.34} x2={i + 1 - 0.34} y1={b.b} y2={b.b} color={C.muted} dash="2 3" width={1} />}
                    <Label s={s} x={i} y={Math.min(Y * 0.9, Math.max(y0, y1))} dy={-5} anchor="middle" size={10.5} weight={600} color={C.text}>
                      {Number.isFinite(v) ? `${v > 0 ? "+" : ""}${fmt(v, 2)}` : v > 0 ? "+∞" : "−∞"}
                    </Label>
                  </g>
                );
              })}
              {Number.isFinite(total) || Math.abs(total) === Infinity ? (
                <g>
                  <Rect s={s} x0={nCols - 1 - 0.38} x1={nCols - 1 + 0.38} y0={0} y1={cl(total)} fill={total > 0 ? SPAM : HAM} opacity={1} stroke={C.ink} strokeWidth={1.5} rx={2} />
                  <Label s={s} x={nCols - 1} y={total > 0 ? Math.min(Y * 0.9, total) : 0} dy={-5} anchor="middle" size={11} weight={700} color={C.ink}>
                    {fmtLLR(total)}
                  </Label>
                </g>
              ) : (
                <Label s={s} x={nCols - 1} y={0} dy={4} anchor="middle" size={12} weight={700} color={C.red}>
                  0/0
                </Label>
              )}
            </>
          )}
        </Plot>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">P(spam)</span>
        <div className="relative h-3 flex-1 overflow-hidden rounded-full" style={{ background: `linear-gradient(90deg, ${mix("#ffffff", HAM, 0.35)}, #f4f4f5, ${mix("#ffffff", SPAM, 0.35)})` }}>
          {!Number.isNaN(post) && (
            <div className="absolute top-0 h-full w-1.5 -translate-x-1/2 rounded-full bg-zinc-900 transition-[left] duration-300" style={{ left: `${post * 100}%` }} />
          )}
        </div>
        <span className="w-16 text-right font-mono text-[13px] font-semibold">{Number.isNaN(post) ? "0/0" : pct(post, 1)}</span>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "prior (how common spam is)", color: C.violet, shape: "box" },
          { label: "word pushes toward spam", color: SPAM, shape: "box" },
          { label: "word pushes toward normal", color: HAM, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Gaussian Naive Bayes in 2D vs full covariance.
// ------------------------------------------------------------------

type Pt = [number, number];
const G_SIGMA = 0.75;
const G_X: [number, number] = [-3.4, 3.4];
const G_Y: [number, number] = [-2.6, 2.6];

const G_Z = (() => {
  const rng = mulberry32(21);
  const draw = (n: number) => Array.from({ length: n }, () => [randn(rng), randn(rng)] as Pt);
  return { trainA: draw(60), trainB: draw(60), testA: draw(700), testB: draw(700) };
})();

function makeGauss(z: readonly Pt[], mu: Pt, rho: number, c: number): LP[] {
  const r2 = Math.sqrt(1 - rho * rho);
  return z.map(([a, b]) => ({ x: mu[0] + G_SIGMA * a, y: mu[1] + G_SIGMA * (rho * a + r2 * b), c }));
}

type GFit = { mu: Pt; vx: number; vy: number; cxy: number; logPrior: number }[];

function fitGauss(pts: readonly LP[]): GFit {
  const n = pts.length;
  return [0, 1].map((c) => {
    const p = pts.filter((q) => q.c === c);
    const mx = p.reduce((s, q) => s + q.x, 0) / p.length;
    const my = p.reduce((s, q) => s + q.y, 0) / p.length;
    const vx = p.reduce((s, q) => s + (q.x - mx) ** 2, 0) / p.length;
    const vy = p.reduce((s, q) => s + (q.y - my) ** 2, 0) / p.length;
    const cxy = p.reduce((s, q) => s + (q.x - mx) * (q.y - my), 0) / p.length;
    return { mu: [mx, my] as Pt, vx, vy, cxy, logPrior: Math.log(p.length / n) };
  });
}

function logLik(f: GFit[number], x: number, y: number, naive: boolean): number {
  const dx = x - f.mu[0];
  const dy = y - f.mu[1];
  if (naive) return f.logPrior - 0.5 * Math.log(f.vx * f.vy) - 0.5 * (dx * dx / f.vx + (dy * dy) / f.vy);
  const det = f.vx * f.vy - f.cxy * f.cxy;
  const q = (f.vy * dx * dx - 2 * f.cxy * dx * dy + f.vx * dy * dy) / det;
  return f.logPrior - 0.5 * Math.log(det) - 0.5 * q;
}

const postB = (fit: GFit, x: number, y: number, naive: boolean) => sigmoid(logLik(fit[1], x, y, naive) - logLik(fit[0], x, y, naive));

function regionColor(p: number): string {
  const q = Math.round(Math.abs(p - 0.5) * 2 * 5) / 5;
  return mix("#ffffff", mix(p >= 0.5 ? C.orange : C.blue, "#ffffff", 0.35), q * 0.55);
}

function GaussPanel({
  title,
  fit,
  naive,
  train,
  muA,
  muB,
  setMuA,
  setMuB,
  acc,
}: {
  title: string;
  fit: GFit;
  naive: boolean;
  train: readonly LP[];
  muA: Pt;
  muB: Pt;
  setMuA: (p: Pt) => void;
  setMuB: (p: Pt) => void;
  acc: number;
}) {
  const grid = useMemo(() => evalGrid(G_X, G_Y, 58, 46, (x, y) => postB(fit, x, y, naive)), [fit, naive]);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[13px] font-semibold text-zinc-800">
        <span>{title}</span>
        <span className="font-mono text-[12px] text-zinc-500">new points right: {pct(acc, 1)}</span>
      </div>
      <Plot x={G_X} y={G_Y} width={420} height={330} equal grid={false} xLabel="feature 1" yLabel="feature 2" ariaLabel={`${title}: the area given to each class and an oval around each class`}>
        {(s) => (
          <>
            <RegionFill s={s} grid={grid} color={regionColor} />
            <path d={contourPath(s, grid, 0.5)} stroke={C.ink} strokeWidth={2.25} fill="none" />
            {train.map((p, i) => (
              <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={3.6} opacity={0.85} />
            ))}
            {fit.map((f, c) => {
              const { values, vectors } = naive ? { values: [f.vx, f.vy], vectors: [[1, 0], [0, 1]] } : eigSym2(mat2(f.vx, f.cxy, f.cxy, f.vy));
              return [1, 2].map((kk) => (
                <ParamPath
                  key={`${c}-${kk}`}
                  s={s}
                  color={c === 0 ? C.blue : C.orange}
                  width={kk === 1 ? 2 : 1.25}
                  dash={kk === 2 ? "5 4" : undefined}
                  samples={90}
                  fx={(t) => f.mu[0] + kk * Math.sqrt(values[0]) * Math.cos(t) * vectors[0][0] + kk * Math.sqrt(values[1]) * Math.sin(t) * vectors[1][0]}
                  fy={(t) => f.mu[1] + kk * Math.sqrt(values[0]) * Math.cos(t) * vectors[0][1] + kk * Math.sqrt(values[1]) * Math.sin(t) * vectors[1][1]}
                />
              ));
            })}
            <DragPoint s={s} x={muA[0]} y={muA[1]} color={C.blue} r={7} label="Class A center" onChange={(x, y) => setMuA([x, y])} />
            <DragPoint s={s} x={muB[0]} y={muB[1]} color={C.orange} r={7} label="Class B center" onChange={(x, y) => setMuB([x, y])} />
          </>
        )}
      </Plot>
    </div>
  );
}

export function GaussianNBLab() {
  const [rho, setRho] = useState(0.75);
  const [muA, setMuA] = useState<Pt>([-0.8, 0]);
  const [muB, setMuB] = useState<Pt>([0.8, 0]);

  const train = useMemo(() => [...makeGauss(G_Z.trainA, muA, rho, 0), ...makeGauss(G_Z.trainB, muB, rho, 1)], [muA, muB, rho]);
  const test = useMemo(() => [...makeGauss(G_Z.testA, muA, rho, 0), ...makeGauss(G_Z.testB, muB, rho, 1)], [muA, muB, rho]);
  const fit = useMemo(() => fitGauss(train), [train]);
  const accOf = (naive: boolean) => test.filter((p) => (postB(fit, p.x, p.y, naive) >= 0.5 ? 1 : 0) === p.c).length / test.length;
  const accNB = accOf(true);
  const accFull = accOf(false);
  const gap = accFull - accNB;

  const msg =
    Math.abs(rho) < 0.15
      ? `The two features do not move together here, so the naive idea is true. Both models draw nearly the same boundary (right on new points: ${pct(accNB, 1)} and ${pct(accFull, 1)}).`
      : gap > 0.02
        ? `The features move together inside each class (ρ = ${fmt(rho, 2)}), but Naive Bayes cannot tilt its ovals. The other model tilts them and its boundary, and gets ${fmt(gap * 100, 1)} more points right out of 100.`
        : `Correlation ρ = ${fmt(rho, 2)}, yet the two models do about equally well. Drag the centers so they differ along only one feature and the gap opens up.`;

  return (
    <Figure
      title="Number features: Naive Bayes cannot tilt its ovals"
      caption={
        <>
          Drag the two centers and change ρ, which says how strongly the features move together inside a class. The ovals show where each class’s
          points usually fall (solid: 1 standard deviation σ, the typical distance; dashed: 2). The shading is the chance of class B. The black line
          is where both classes are 50%.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Correlation inside a class, ρ" value={rho} min={-0.9} max={0.9} step={0.05} onChange={setRho} format={(v) => fmt(v, 2)} />
            <Readouts cols={2}>
              <Readout label="Naive Bayes" value={pct(accNB, 1)} sub="new points right" />
              <Readout label="Tilt allowed" value={pct(accFull, 1)} sub="new points right" />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => {
                setMuA([-0.8, 0]);
                setMuB([0.8, 0]);
                setRho(0.75);
              }}
            >
              Reset
            </Button>
            <Button size="sm" onClick={() => setRho(0)}>
              Make features independent
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <GaussPanel title="Gaussian Naive Bayes" fit={fit} naive train={train} muA={muA} muB={muB} setMuA={setMuA} setMuB={setMuB} acc={accNB} />
        <GaussPanel title="Tilt allowed (QDA)" fit={fit} naive={false} train={train} muA={muA} muB={muB} setMuA={setMuA} setMuB={setMuB} acc={accFull} />
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "class A", color: C.blue, shape: "dot" },
          { label: "class B", color: C.orange, shape: "box" },
          { label: "1σ oval", color: C.muted },
          { label: "2σ oval", color: C.muted, dash: true },
          { label: "50% boundary", color: C.ink },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Double counting: correlated evidence makes NB overconfident, not wrong.
// ------------------------------------------------------------------

const SIGNALS = [
  { name: "money words", short: "M", p: 0.7, q: 0.2 },
  { name: "contains a link", short: "L", p: 0.8, q: 0.4 },
  { name: "ALL-CAPS subject", short: "C", p: 0.4, q: 0.1 },
];

const TYPES = Array.from({ length: 8 }, (_, mask) => {
  let pS = 1;
  let pH = 1;
  for (let j = 0; j < SIGNALS.length; j++) {
    const on = (mask >> j) & 1;
    pS *= on ? SIGNALS[j].p : 1 - SIGNALS[j].p;
    pH *= on ? SIGNALS[j].q : 1 - SIGNALS[j].q;
  }
  const logit = Math.log(pS / pH);
  return { mask, freq: 0.5 * pS + 0.5 * pH, logit, truePost: sigmoid(logit), code: SIGNALS.map((sg, j) => ((mask >> j) & 1 ? sg.short : "·")).join("") };
});

export function DoubleCountingLab() {
  const [k, setK] = useState(3);
  const rows = TYPES.map((t) => ({ ...t, nb: sigmoid(k * t.logit) }));
  const acc = (useNb: boolean) => rows.reduce((s, r) => s + r.freq * ((useNb ? r.nb : r.truePost) >= 0.5 ? r.truePost : 1 - r.truePost), 0);
  const logLoss = (useNb: boolean) =>
    rows.reduce((s, r) => {
      const q = useNb ? r.nb : r.truePost;
      return s - r.freq * (r.truePost * Math.log(q) + (1 - r.truePost) * Math.log(1 - q));
    }, 0);
  const worst = rows.reduce((best, r) => (Math.abs(r.nb - r.truePost) > Math.abs(best.nb - best.truePost) ? r : best), rows[0]);

  return (
    <Figure
      title="Repeated clues: same winner, too sure"
      caption={
        <>
          Move the slider. Each email has three separate clues (money words <b>M</b>, a link <b>L</b>, a subject in capitals <b>C</b>), but each clue
          shows up as <b>k identical words</b> (think &quot;free&quot;, &quot;FREE&quot;, &quot;free!!&quot;), so Naive Bayes counts it k times. Each dot
          is one kind of email, bigger if more common.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Copies of each clue (k)" value={k} min={1} max={6} step={1} onChange={setK} format={(v) => `${v}`} hint="k = 1: the naive idea is exactly true" />
            <Readouts cols={2}>
              <Readout label="Right: true vs NB" value={`${pct(acc(false), 1)} · ${pct(acc(true), 1)}`} />
              <Readout label="Log loss: true vs NB" value={`${fmt(logLoss(false), 3)} · ${fmt(logLoss(true), 3)}`} />
            </Readouts>
          </ControlGrid>
        </div>
      }
    >
      <Narration>
        {k === 1
          ? "With one word per clue, the clues really are independent, so Naive Bayes gives the true chance. Every dot sits on the diagonal line."
          : `With k = ${k}, Naive Bayes multiplies the true log-odds by ${k}. Email type ${worst.code} is truly ${pct(worst.truePost, 0)} spam, but Naive Bayes says ${pct(worst.nb, 1)}. Every dot stays on the same side of 50%, so it picks just as well. Only the percentages (and the log loss, a penalty for wrong confidence) get worse.`}
      </Narration>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Plot x={[0, 1]} y={[0, 1]} width={420} height={380} equal xLabel="true P(spam | email)" yLabel="Naive Bayes P(spam | email)" ariaLabel="Naive Bayes chances plotted against the true chances when each clue is repeated">
          {(s) => (
            <>
              <Rect s={s} x0={0.5} x1={1} y0={0.5} y1={1} fill={C.orange} opacity={0.06} />
              <Rect s={s} x0={0} x1={0.5} y0={0} y1={0.5} fill={C.blue} opacity={0.06} />
              <Seg s={s} x1={0} y1={0} x2={1} y2={1} color={C.faint} dash="5 5" width={1.5} />
              <FnPath s={s} f={(x) => sigmoid(k * Math.log(x / (1 - x)))} from={0.0005} to={0.9995} color={C.violet} width={2.25} />
              {rows.map((r) => (
                <g key={r.mask}>
                  <Seg s={s} x1={r.truePost} y1={r.truePost} x2={r.truePost} y2={r.nb} color={C.muted} dash="2 3" width={1} />
                  <circle
                    cx={s.x(r.truePost)}
                    cy={s.y(r.nb)}
                    r={4 + 22 * Math.sqrt(r.freq)}
                    fill={r.nb >= 0.5 ? C.orange : C.blue}
                    fillOpacity={0.75}
                    stroke="#fff"
                    strokeWidth={1.5}
                    style={{ transition: "cy 300ms ease" }}
                  >
                    <title>{`${r.code}: true ${pct(r.truePost, 1)}, NB ${pct(r.nb, 1)}, ${pct(r.freq, 1)} of emails`}</title>
                  </circle>
                  <Label s={s} x={r.truePost} y={r.nb} dx={8 + 22 * Math.sqrt(r.freq)} dy={4} size={10.5} weight={700} color={C.text}>
                    {r.code}
                  </Label>
                </g>
              ))}
            </>
          )}
        </Plot>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[16rem] border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-[10.5px] uppercase tracking-wide text-zinc-500">
                <th className="py-1 pr-2 font-semibold">email</th>
                <th className="px-1 py-1 text-right font-semibold">share</th>
                <th className="px-1 py-1 text-right font-semibold">true</th>
                <th className="py-1 pl-1 text-right font-semibold">NB</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows
                .slice()
                .sort((a, b) => a.truePost - b.truePost)
                .map((r) => (
                  <tr key={r.mask} className="border-b border-zinc-100">
                    <td className="py-1 pr-2 font-semibold tracking-widest text-zinc-800">{r.code}</td>
                    <td className="px-1 py-1 text-right text-zinc-500">{pct(r.freq, 0)}</td>
                    <td className="px-1 py-1 text-right">{pct(r.truePost, 0)}</td>
                    <td className="py-1 pl-1 text-right font-semibold" style={{ color: r.nb >= 0.5 ? C.orange : C.blue }}>
                      {pct(r.nb, r.nb > 0.995 || r.nb < 0.005 ? 1 : 0)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12px] leading-relaxed text-zinc-500">
            Clues: {SIGNALS.map((sg) => `${sg.short} = ${sg.name} (spam ${pct(sg.p, 0)}, normal ${pct(sg.q, 0)})`).join("; ")}.
          </p>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "exactly true", color: C.faint, dash: true },
          { label: `NB = σ(k · true log-odds)`, color: C.violet },
          { label: "predicted spam", color: C.orange, shape: "dot" },
          { label: "predicted normal", color: C.blue, shape: "dot" },
        ]}
      />
    </Figure>
  );
}
