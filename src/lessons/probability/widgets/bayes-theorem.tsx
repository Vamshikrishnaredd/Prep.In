"use client";

import { useState } from "react";
import { Button, ControlGrid, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Label, Legend, Plot, Seg, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { fmt, pct } from "@/lib/format";
import { Meter, fmtInt } from "./_shared-a";

// Prevalence sliders run on a log scale from 0.1% to 50%.
const LOG_LO = -3;
const LOG_HI = Math.log10(0.5);
const toPrev = (u: number) => 10 ** (LOG_LO + u * (LOG_HI - LOG_LO));
const toU = (p: number) => (Math.log10(p) - LOG_LO) / (LOG_HI - LOG_LO);
const pctAuto = (p: number) => (p < 0.01 ? pct(p, 2) : pct(p, 1));

function posterior(prior: number, sens: number, spec: number) {
  const tp = prior * sens;
  const fp = (1 - prior) * (1 - spec);
  return tp / (tp + fp);
}

// ------------------------------------------------------------------
// 1. 1,000 people: natural frequencies.
// ------------------------------------------------------------------

const COLS = 40;
const CELL = 14;
const PERSON =
  "M7,1.5a2.5,2.5 0 1,0 0.01,0Z M3.1,13.2V9.7a2.5,2.5 0 0 1 2.5-2.5h2.8a2.5,2.5 0 0 1 2.5,2.5v3.5Z";

const CAT = [
  { key: "tp", label: "Sick, test +", color: C.red },
  { key: "fn", label: "Sick, test −", color: "#f6b6b6" },
  { key: "fp", label: "Healthy, test +", color: C.yellow },
  { key: "tn", label: "Healthy, test −", color: "#d4d4d8" },
] as const;

const NF_PRESETS = {
  rare: { label: "Rare disease", prev: 0.001, sens: 0.99, spec: 0.99 },
  mammo: { label: "Mammography", prev: 0.01, sens: 0.8, spec: 0.904 },
  common: { label: "Common condition", prev: 0.2, sens: 0.9, spec: 0.9 },
};
type NFKey = keyof typeof NF_PRESETS;

export function NaturalFrequencyGrid() {
  const [prev, setPrev] = useState(0.01);
  const [sens, setSens] = useState(0.9);
  const [spec, setSpec] = useState(0.91);
  const [onlyPos, setOnlyPos] = useState(false);

  const sick = Math.round(1000 * prev);
  const tp = Math.round(sick * sens);
  const fn = sick - tp;
  const healthy = 1000 - sick;
  const fp = Math.round(healthy * (1 - spec));
  const tn = healthy - fp;
  const counts = [tp, fn, fp, tn];
  const post = posterior(prev, sens, spec);
  const npv = (1 - prev) * spec / ((1 - prev) * spec + prev * (1 - sens));

  // Order icons: everyone = TP, FN, FP, TN; positives first = TP, FP, FN, TN.
  const order = onlyPos ? [0, 2, 1, 3] : [0, 1, 2, 3];
  const start: number[] = [0, 0, 0, 0];
  order.reduce((acc, c) => {
    start[c] = acc;
    return acc + counts[c];
  }, 0);
  const icons = counts.flatMap((n, c) => Array.from({ length: n }, (_, j) => ({ key: `${CAT[c].key}${j}`, c, pos: start[c] + j })));

  function preset(k: NFKey) {
    setPrev(NF_PRESETS[k].prev);
    setSens(NF_PRESETS[k].sens);
    setSpec(NF_PRESETS[k].spec);
  }

  return (
    <Figure
      title="1,000 people take the test"
      caption={
        <>
          Each icon is a person. Red are sick, yellow are healthy people the test flags anyway. Drag <strong>prevalence</strong> down and watch the
          yellow false positives swamp the red true positives, even with a very accurate test. Then press <em>Show only positive tests</em>: that
          group is the new sample space, and P(sick | +) is simply the red share of it.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Prevalence P(sick)" value={toU(prev)} min={0} max={1} step={0.005} onChange={(u) => setPrev(toPrev(u))} format={() => pctAuto(prev)} hint="log scale" />
            <Slider label="Sensitivity P(+ | sick)" value={sens} min={0.5} max={1} step={0.005} onChange={setSens} format={(v) => pct(v, 1)} />
            <Slider label="Specificity P(− | healthy)" value={spec} min={0.5} max={1} step={0.001} onChange={setSpec} format={(v) => pct(v, 1)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Test positive" value={`${tp + fp}`} sub={`${tp} sick + ${fp} healthy`} />
            <Readout label="P(sick | +)" value={pct(post, 1)} color={C.red} sub="exact" />
            <Readout label="P(healthy | −)" value={pct(npv, 2)} />
            <Readout label="Missed (FN)" value={fn} sub={`of ${sick} sick`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Show only positive tests" checked={onlyPos} onChange={setOnlyPos} />
            <div className="flex-1" />
            {(Object.keys(NF_PRESETS) as NFKey[]).map((k) => (
              <Button key={k} size="sm" onClick={() => preset(k)}>
                {NF_PRESETS[k].label}
              </Button>
            ))}
          </div>
        </div>
      }
    >
      <svg viewBox={`0 0 ${COLS * CELL} ${25 * CELL}`} className="block h-auto w-full" role="img" aria-label="Grid of 1,000 people colored by disease status and test result">
        {icons.map(({ key, c, pos }) => {
          const x = (pos % COLS) * CELL;
          const y = Math.floor(pos / COLS) * CELL;
          const faded = onlyPos && (c === 1 || c === 3);
          return (
            <path
              key={key}
              d={PERSON}
              fill={CAT[c].color}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                opacity: faded ? 0.13 : 1,
                transition: "transform 700ms cubic-bezier(.2,.8,.2,1), opacity 500ms, fill 300ms",
              }}
            />
          );
        })}
      </svg>
      <Legend className="mt-2" items={CAT.map((k, i) => ({ label: `${k.label}: ${counts[i]}`, color: k.color, shape: "box" as const }))} />
      <div className="mt-3">
        <Narration>
          Of 1,000 people, about {sick} are sick and {tp} of them test positive. Of the {healthy} healthy people, about {fp} test positive anyway. So
          among the {tp + fp} positives only {tp} are sick: P(sick | +) ≈ {tp}/{tp + fp}
          {tp + fp > 0 ? ` ≈ ${pct(tp / (tp + fp), 1)}` : ""}. Exactly: {fmt(prev * sens, 4)} / ({fmt(prev * sens, 4)} + {fmt((1 - prev) * (1 - spec), 4)}) ={" "}
          {pct(post, 1)}.
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Sequential updating: yesterday's posterior is today's prior.
// ------------------------------------------------------------------

const MAX_TESTS = 8;

export function SequentialUpdate() {
  const [prior, setPrior] = useState(0.01);
  const [sens, setSens] = useState(0.9);
  const [spec, setSpec] = useState(0.95);
  const [results, setResults] = useState<boolean[]>([]);

  const lrPos = sens / (1 - spec);
  const lrNeg = (1 - sens) / spec;
  const probs = results.reduce<number[]>(
    (acc, r) => {
      const p0 = acc[acc.length - 1];
      const odds = (p0 / (1 - p0)) * (r ? lrPos : lrNeg);
      return [...acc, odds / (1 + odds)];
    },
    [prior],
  );
  const logOdds = probs.map((q) => Math.log10(q / (1 - q)));
  const cur = probs[probs.length - 1];

  return (
    <Figure
      title="Test again: the posterior becomes the prior"
      caption={
        <>
          Add test results one at a time. Each result multiplies the <strong>odds</strong> by its likelihood ratio, so on the log-odds line (bottom)
          every positive is the same-sized step right and every negative the same-sized step left, no matter where you start. That additivity is
          why Bayesian updating is so mechanical.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider
              label="Prior P(sick)"
              value={toU(prior)}
              min={0}
              max={1}
              step={0.005}
              onChange={(u) => setPrior(toPrev(u))}
              format={() => pctAuto(prior)}
              hint="log scale"
            />
            <Slider label="Sensitivity" value={sens} min={0.5} max={0.995} step={0.005} onChange={setSens} format={(v) => pct(v, 1)} />
            <Slider label="Specificity" value={spec} min={0.5} max={0.995} step={0.005} onChange={setSpec} format={(v) => pct(v, 1)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="LR of a +" value={`× ${fmt(lrPos, 1)}`} sub="sens / (1 − spec)" color={C.red} />
            <Readout label="LR of a −" value={`× ${fmt(lrNeg, 3)}`} sub="(1 − sens) / spec" color={C.blue} />
            <Readout label="Current odds" value={cur < 0.5 ? `1 : ${fmt((1 - cur) / cur, 1)}` : `${fmt(cur / (1 - cur), 1)} : 1`} />
            <Readout label="P(sick | results)" value={pctAuto(cur)} color={C.violet} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setResults([...results, true])} disabled={results.length >= MAX_TESTS} variant="primary">
              + Positive test
            </Button>
            <Button onClick={() => setResults([...results, false])} disabled={results.length >= MAX_TESTS}>
              − Negative test
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setResults(results.slice(0, -1))} disabled={!results.length} variant="ghost">
              Undo
            </Button>
            <Button onClick={() => setResults([])} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex h-48 items-end gap-2 overflow-x-auto rounded-xl bg-zinc-50 px-3 pb-2 pt-3 ring-1 ring-zinc-200">
        {probs.map((q, i) => (
          <div key={i} className="pi-pop flex w-14 shrink-0 flex-col items-center gap-1">
            <span className="font-mono text-[11.5px] font-semibold text-zinc-800">{pctAuto(q)}</span>
            <div className="flex h-28 w-9 items-end overflow-hidden rounded-md bg-white ring-1 ring-zinc-200">
              <div className="w-full rounded-t-sm transition-[height] duration-500" style={{ height: `${Math.max(1.5, q * 100)}%`, background: C.violet }} />
            </div>
            <span
              className={`rounded-full px-2 text-[11px] font-bold ${
                i === 0 ? "bg-zinc-200 text-zinc-700" : results[i - 1] ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
              }`}
            >
              {i === 0 ? "prior" : results[i - 1] ? `+ #${i}` : `− #${i}`}
            </span>
          </div>
        ))}
        {results.length === 0 && <span className="self-center pl-2 text-sm text-zinc-500">← press a test button</span>}
      </div>
      <div className="mt-3">
        <Plot
          x={[-4, 4]}
          y={[0, 1]}
          height={120}
          yTicks={[]}
          xTicks={[-4, -3, -2, -1, 0, 1, 2, 3, 4]}
          formatX={(v) => (v === 0 ? "1:1" : v > 0 ? `${10 ** v >= 1000 ? `${10 ** (v - 3)}k` : 10 ** v}:1` : `1:${10 ** -v >= 1000 ? `${10 ** (-v - 3)}k` : 10 ** -v}`)}
          xLabel="odds of being sick (log scale)"
          grid={false}
          margin={{ left: 16, right: 16 }}
          ariaLabel="Log-odds number line with one step per test"
          clip={false}
        >
          {(s) => (
            <>
              <VLine s={s} x={0} color={C.faint} dash="3 4" />
              {logOdds.slice(1).map((lo, i) => {
                const from = Math.max(-4, Math.min(4, logOdds[i]));
                const to = Math.max(-4, Math.min(4, lo));
                const y = 0.2 + (0.6 * (i + 1)) / (MAX_TESTS + 1);
                return (
                  <g key={i} className="pi-pop">
                    <Seg s={s} x1={from} x2={to} y1={y} y2={y} color={results[i] ? C.red : C.blue} width={3} />
                    <circle cx={s.x(to)} cy={s.y(y)} r={3.5} fill={results[i] ? C.red : C.blue} />
                  </g>
                );
              })}
              <circle cx={s.x(Math.max(-4, Math.min(4, logOdds[0])))} cy={s.y(0.2)} r={5} fill={C.ink} />
              <Label s={s} x={Math.max(-4, Math.min(4, logOdds[0]))} y={0.2} dy={-9} anchor="middle" size={10.5} color={C.ink}>
                prior
              </Label>
            </>
          )}
        </Plot>
      </div>
      <div className="mt-3">
        <Narration>
          {results.length === 0
            ? `Prior odds are ${fmt(prior / (1 - prior), 4)}. A positive multiplies them by ${fmt(lrPos, 1)}; a negative by ${fmt(lrNeg, 3)}.`
            : `After ${results.filter(Boolean).length} positive and ${results.filter((r) => !r).length} negative results: odds = prior odds × ${fmt(lrPos, 1)}^${results.filter(Boolean).length} × ${fmt(lrNeg, 3)}^${
                results.filter((r) => !r).length
              } = ${fmt(cur / (1 - cur), 3)}, so P(sick) = ${pctAuto(cur)}. Order doesn't matter, only the counts.`}{" "}
          This assumes the tests err independently given the true state; a repeat of the same flawed test is not new evidence.
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Base-rate fallacy quiz.
// ------------------------------------------------------------------

type Scenario = { title: string; text: string; prior: number; l1: number; l0: number; h: string; e: string; per: number };

const SCENARIOS: Scenario[] = [
  {
    title: "Mammography",
    text: "1% of women screened have breast cancer. The test catches 80% of cancers and gives a false positive to 9.6% of healthy women. A woman tests positive. Chance she has cancer?",
    prior: 0.01,
    l1: 0.8,
    l0: 0.096,
    h: "cancer",
    e: "positive",
    per: 10000,
  },
  {
    title: "Drug screening",
    text: "0.5% of employees use a drug. The test is 99% sensitive and 99% specific. An employee tests positive. Chance they use the drug?",
    prior: 0.005,
    l1: 0.99,
    l0: 0.01,
    h: "user",
    e: "positive",
    per: 10000,
  },
  {
    title: "The taxi witness",
    text: "15% of a city's cabs are blue, 85% green. A witness says the cab in an accident was blue; witnesses identify colors correctly 80% of the time. Chance it was blue?",
    prior: 0.15,
    l1: 0.8,
    l0: 0.2,
    h: "blue",
    e: "'blue' said",
    per: 1000,
  },
  {
    title: "Ten heads",
    text: "A jar has 100 coins; one is two-headed, the rest fair. You draw one at random and flip it 10 times: 10 heads. Chance it's the two-headed coin?",
    prior: 0.01,
    l1: 1,
    l0: 1 / 1024,
    h: "two-headed",
    e: "10 heads",
    per: 102400,
  },
  {
    title: "Fraud alert",
    text: "0.2% of card transactions are fraudulent. A model flags 95% of fraud and 2% of legitimate transactions. A transaction is flagged. Chance it's fraud?",
    prior: 0.002,
    l1: 0.95,
    l0: 0.02,
    h: "fraud",
    e: "flagged",
    per: 100000,
  },
  {
    title: "The word FREE",
    text: "40% of a mailbox is spam. 'FREE' appears in 30% of spam and 2% of real mail. An email contains 'FREE'. Chance it's spam?",
    prior: 0.4,
    l1: 0.3,
    l0: 0.02,
    h: "spam",
    e: "has 'FREE'",
    per: 1000,
  },
];

const nf = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? fmtInt(v) : fmt(v, 1));

export function BaseRateQuiz() {
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState(0.5);
  const [locked, setLocked] = useState(false);
  const [errors, setErrors] = useState<number[]>([]);
  const sc = SCENARIOS[i % SCENARIOS.length];
  const ans = posterior(sc.prior, sc.l1, 1 - sc.l0);
  const H = sc.prior * sc.per;
  const notH = sc.per - H;
  const hE = H * sc.l1;
  const nE = notH * sc.l0;
  const miss = Math.abs(guess - ans);

  return (
    <Figure
      title="Quiz: beat the base-rate fallacy"
      caption={
        <>
          Make a gut guess with the slider, lock it in, then see the natural-frequency breakdown. Most people anchor on the test&apos;s accuracy and
          forget how rare the condition was to begin with. Track your average miss across the scenarios.
        </>
      }
      controls={
        <div className="space-y-4">
          <Slider label="Your guess" value={guess} min={0} max={1} step={0.01} onChange={(v) => !locked && setGuess(v)} format={(v) => pct(v, 0)} disabled={locked} />
          <div className="flex flex-wrap items-center gap-2">
            {!locked ? (
              <Button
                variant="primary"
                onClick={() => {
                  setLocked(true);
                  setErrors([...errors, Math.abs(guess - ans)]);
                }}
              >
                Lock in guess
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  setI(i + 1);
                  setLocked(false);
                  setGuess(0.5);
                }}
              >
                Next scenario →
              </Button>
            )}
            <div className="flex-1" />
            <span className="font-mono text-[12.5px] text-zinc-600">
              {errors.length ? `average miss ${fmt((errors.reduce((a, b) => a + b, 0) / errors.length) * 100, 1)} points over ${errors.length}` : "no guesses yet"}
            </span>
          </div>
        </div>
      }
    >
      <div className="rounded-xl bg-zinc-50 p-4 ring-1 ring-zinc-200">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
          Scenario {(i % SCENARIOS.length) + 1} of {SCENARIOS.length} · {sc.title}
        </div>
        <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-900">{sc.text}</p>
      </div>
      <div className="relative mt-4 h-10">
        <div className="absolute inset-x-0 top-4 h-2 rounded-full bg-zinc-200" />
        <div className="absolute top-1.5 h-7 w-1 -translate-x-1/2 rounded-full transition-[left] duration-200" style={{ left: `${guess * 100}%`, background: C.orange }} />
        {locked && <div className="pi-pop absolute top-1 h-8 w-1.5 -translate-x-1/2 rounded-full transition-[left] duration-500" style={{ left: `${ans * 100}%`, background: C.green }} />}
        <div className="absolute inset-x-0 top-8 flex justify-between text-[10px] text-zinc-400">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "your guess", color: C.orange, shape: "box" },
          { label: "Bayes' answer", color: C.green, shape: "box" },
        ]}
      />
      {locked && (
        <div key={i} className="pi-pop mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 bg-white p-3 text-[13.5px]">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Out of {fmtInt(sc.per)} cases</div>
            <div>
              <strong>{nf(H)}</strong> are {sc.h} → <strong className="text-red-600">{nf(hE)}</strong> {sc.e}
            </div>
            <div>
              <strong>{nf(notH)}</strong> are not → <strong className="text-amber-600">{nf(nE)}</strong> {sc.e} anyway
            </div>
            <div className="mt-1.5 font-mono text-[12.5px] text-zinc-700">
              {nf(hE)} / ({nf(hE)} + {nf(nE)}) = {pct(ans, 1)}
            </div>
          </div>
          <div className="flex flex-col justify-center rounded-xl border border-zinc-200 bg-white p-3">
            <div className="text-[13.5px]">
              Answer <strong style={{ color: C.green }}>{pct(ans, 1)}</strong>, you said <strong style={{ color: C.orange }}>{pct(guess, 0)}</strong>
            </div>
            <div className="mt-1 text-[13px] text-zinc-600">
              {miss < 0.05 ? "Excellent: within 5 points." : miss < 0.15 ? "Close." : guess > ans ? "Too high: the base rate drags it down." : "Too low: the evidence is stronger than it looks."}
            </div>
          </div>
        </div>
      )}
      <div className="mt-3">
        <Narration>
          {locked
            ? `Prior odds ${fmt(sc.prior / (1 - sc.prior), 4)} × likelihood ratio ${fmt(sc.l1 / sc.l0, 1)} = posterior odds ${fmt((sc.prior / (1 - sc.prior)) * (sc.l1 / sc.l0), 3)}, i.e. ${pct(ans, 1)}.`
            : "Think in counts: out of a big group, how many have the condition and show the evidence, versus how many don't have it but show the evidence anyway?"}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Naive Bayes spam filter: evidence adds in log-odds.
// ------------------------------------------------------------------

const WORDS = [
  { w: "FREE", s: 0.3, h: 0.03 },
  { w: "winner", s: 0.12, h: 0.004 },
  { w: "click here", s: 0.25, h: 0.02 },
  { w: "$$$", s: 0.08, h: 0.002 },
  { w: "unsubscribe", s: 0.2, h: 0.05 },
  { w: "invoice", s: 0.06, h: 0.05 },
  { w: "tomorrow", s: 0.05, h: 0.1 },
  { w: "project", s: 0.03, h: 0.12 },
  { w: "lunch", s: 0.01, h: 0.06 },
  { w: "meeting", s: 0.02, h: 0.15 },
];

const MESSAGES: { label: string; words: string[] }[] = [
  { label: "“Winner! Click here for FREE $$$”", words: ["winner", "click here", "FREE", "$$$"] },
  { label: "“Lunch meeting tomorrow?”", words: ["lunch", "meeting", "tomorrow"] },
  { label: "“Your invoice (unsubscribe)”", words: ["invoice", "unsubscribe"] },
  { label: "“FREE lunch at the project meeting”", words: ["FREE", "lunch", "project", "meeting"] },
];

export function SpamOdds() {
  const [prior, setPrior] = useState(0.4);
  const [on, setOn] = useState<string[]>(["winner", "click here", "FREE", "$$$"]);
  const active = WORDS.filter((w) => on.includes(w.w));
  const steps = active.map((w) => Math.log10(w.s / w.h));
  const start = Math.log10(prior / (1 - prior));
  const cum = steps.reduce<number[]>((acc, d) => [...acc, acc[acc.length - 1] + d], [start]);
  const end = cum[cum.length - 1];
  const post = 1 / (1 + 10 ** -end);
  const rows = active.length + 2;
  const LO = -4;
  const HI = 6;
  const cl = (v: number) => Math.max(LO, Math.min(HI, v));

  function toggle(w: string) {
    setOn(on.includes(w) ? on.filter((x) => x !== w) : [...on, w]);
  }

  return (
    <Figure
      title="A spam filter is Bayes, one word at a time"
      caption={
        <>
          Click words to put them in the email. Each word multiplies the odds of spam by its likelihood ratio P(word | spam) / P(word | ham),
          which is a fixed-size step on the log-odds axis: red steps push toward spam, blue steps toward ham. The <em>naive</em> assumption is
          that words are independent given the class, so the steps simply add. (Word rates are illustrative.)
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {WORDS.map((w) => {
              const lr = w.s / w.h;
              const sel = on.includes(w.w);
              return (
                <button
                  key={w.w}
                  type="button"
                  onClick={() => toggle(w.w)}
                  className={`rounded-full px-3 py-1 text-[12.5px] font-medium ring-1 transition-colors ${
                    sel ? (lr > 1 ? "bg-red-600 text-white ring-red-600" : "bg-blue-600 text-white ring-blue-600") : "bg-white text-zinc-700 ring-zinc-200 hover:ring-zinc-400"
                  }`}
                >
                  {w.w} <span className="opacity-70">×{lr >= 1 ? fmt(lr, lr < 2 ? 1 : 0) : fmt(lr, 2)}</span>
                </button>
              );
            })}
          </div>
          <ControlGrid cols={2}>
            <Slider label="Prior P(spam)" value={prior} min={0.05} max={0.95} step={0.01} onChange={setPrior} format={(v) => pct(v, 0)} />
            <div className="flex flex-wrap items-end gap-1.5">
              {MESSAGES.map((m) => (
                <Button key={m.label} size="sm" onClick={() => setOn(m.words)}>
                  {m.label}
                </Button>
              ))}
            </div>
          </ControlGrid>
        </div>
      }
    >
      <div className="mb-3 flex items-center gap-3">
        <span className="w-28 shrink-0 text-[13px] font-medium text-zinc-700">P(spam | words)</span>
        <Meter value={post} color={post > 0.5 ? C.red : C.blue} className="flex-1" />
        <span className="w-16 text-right font-mono text-[15px] font-semibold text-zinc-900">{pct(post, 1)}</span>
      </div>
      <Plot
        x={[LO, HI]}
        y={[0, rows]}
        height={Math.max(150, 34 * rows + 40)}
        yTicks={[]}
        xTicks={[-4, -2, 0, 2, 4, 6]}
        formatX={(v) => (v === 0 ? "1:1" : v > 0 ? `10${["", "", "²", "³", "⁴", "⁵", "⁶"][v] || ""}:1`.replace("10:1", "10:1") : `1:10${["", "", "²", "³", "⁴"][-v] || ""}`)}
        xLabel="odds of spam (log scale)"
        grid
        margin={{ left: 96 }}
        ariaLabel="Waterfall of log-odds contributions from each word"
        clip={false}
      >
        {(s) => (
          <>
            <VLine s={s} x={0} color={C.ink} dash="3 4" />
            <Seg s={s} x1={cl(start)} x2={cl(start)} y1={rows - 0.25} y2={rows - 0.75} color={C.ink} width={4} />
            <text x={s.left - 8} y={s.y(rows - 0.5) + 4} textAnchor="end" fontSize={11.5} fontWeight={600} fill={C.ink}>
              prior
            </text>
            {active.map((w, i) => {
              const yc = rows - 1.5 - i;
              const a = cl(cum[i]);
              const b = cl(cum[i + 1]);
              const up = steps[i] > 0;
              return (
                <g key={w.w} className="pi-pop">
                  <rect
                    x={Math.min(s.x(a), s.x(b))}
                    y={s.y(yc + 0.3)}
                    width={Math.max(2, Math.abs(s.x(b) - s.x(a)))}
                    height={s.y(yc - 0.3) - s.y(yc + 0.3)}
                    rx={3}
                    fill={up ? C.red : C.blue}
                    fillOpacity={0.8}
                  />
                  <Seg s={s} x1={a} x2={a} y1={yc + 0.5} y2={yc + 0.3} color={C.faint} width={1} />
                  <text x={s.left - 8} y={s.y(yc) + 4} textAnchor="end" fontSize={11.5} fill={C.text}>
                    {w.w}
                  </text>
                </g>
              );
            })}
            <Seg s={s} x1={cl(end)} x2={cl(end)} y1={0.25} y2={0.75} color={post > 0.5 ? C.red : C.blue} width={5} />
            <text x={s.left - 8} y={s.y(0.5) + 4} textAnchor="end" fontSize={11.5} fontWeight={700} fill={C.ink}>
              posterior
            </text>
          </>
        )}
      </Plot>
      <div className="mt-3">
        <Narration>
          log₁₀ posterior odds = log₁₀ prior odds ({fmt(start, 2)}) {active.map((w, i) => `${steps[i] >= 0 ? "+" : "−"} ${fmt(Math.abs(steps[i]), 2)}`).join(" ")} ={" "}
          {fmt(end, 2)}, so the odds are {end >= 0 ? `${fmt(10 ** end, 1)} : 1` : `1 : ${fmt(10 ** -end, 1)}`} and P(spam) = {pct(post, 1)}.{" "}
          {on.includes("invoice") ? "'invoice' barely moves anything: a likelihood ratio near 1 means the word is equally common in both classes." : ""}
        </Narration>
      </div>
    </Figure>
  );
}
