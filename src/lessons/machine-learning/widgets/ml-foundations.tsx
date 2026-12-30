"use client";

import { useMemo, useState } from "react";
import { Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { mulberry32, newSeed, randn, shuffle } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import {
  CLASS_COLORS,
  ClassMark,
  RegionRects,
  accuracy,
  classTint,
  concentricCircles,
  fitLogistic,
  fitPoly,
  gaussianBlobs,
  knnPredict,
  makeRegionGrid,
  mseOf,
  predictLogistic,
  type LPt,
  type RegionGrid,
} from "./_shared-a";

type Pt = [number, number];

// ------------------------------------------------------------------
// 1. Sorting game: which kind of problem is this?
// ------------------------------------------------------------------

type Kind = "classification" | "regression" | "clustering" | "ranking" | "rl";

const KINDS: { id: Kind; label: string; color: string; family: string }[] = [
  { id: "classification", label: "Classification", color: C.blue, family: "Supervised" },
  { id: "regression", label: "Regression", color: C.orange, family: "Supervised" },
  { id: "clustering", label: "Clustering", color: C.aqua, family: "Unsupervised" },
  { id: "ranking", label: "Ranking", color: C.yellow, family: "Supervised" },
  { id: "rl", label: "Reinforcement learning", color: C.magenta, family: "Reinforcement" },
];

const CARDS: { text: string; kind: Kind; why: string }[] = [
  {
    text: "Flag whether a credit-card transaction is fraudulent.",
    kind: "classification",
    why: "The answer is one of two categories (fraud or honest), so this is classification with two classes. Fraud is rare, so the share of right answers alone will mislead you.",
  },
  {
    text: "Estimate the sale price of a house from its size, location and age.",
    kind: "regression",
    why: "The answer is a number, so this is regression. You usually score it by how far off you are: squared misses (RMSE) or plain distances (MAE).",
  },
  {
    text: "Split 2 million customers into segments for marketing. There are no labels.",
    kind: "clustering",
    why: "Nobody gives the right answer. You look for groups using the details of each customer. That is unsupervised learning (methods such as k-means).",
  },
  {
    text: "Order the 1,000 candidate results for a search query so the best appear first.",
    kind: "ranking",
    why: "What matters is the order of the results for each search, not one answer per item. Special scores, such as NDCG, reward putting the best results first.",
  },
  {
    text: "Teach a robot arm to stack blocks by trial and error, rewarding it only when the tower stands.",
    kind: "rl",
    why: "The robot (the agent) acts and sees what happens. The only feedback is a reward, and it comes late. Nobody says which move was right.",
  },
  {
    text: "Forecast tomorrow's electricity demand in megawatts.",
    kind: "regression",
    why: "The answer is a number that changes over time, so this is regression. Test on later days than you trained on, never on random days.",
  },
  {
    text: "Route each incoming email to Primary, Promotions or Spam.",
    kind: "classification",
    why: "The answer is one of three categories, so this is classification with many classes. The model gives a probability for each one.",
  },
  {
    text: "Pick which of 5 ad creatives to show next, learning from every click to maximize clicks over the month.",
    kind: "rl",
    why: "You choose again and again and learn from the rewards. You must balance trying new ads against showing the best one so far. This is a bandit, the simplest reinforcement problem.",
  },
  {
    text: "Choose the 10 movies to show on a user's home screen.",
    kind: "ranking",
    why: "The answer is an ordered list of the top 10 for each user. It is judged by ranking scores such as recall@10 (how many wanted films made the list).",
  },
  {
    text: "Group near-duplicate news articles so the feed shows each story once.",
    kind: "clustering",
    why: "There are no labels, only how similar two articles are. Grouping similar items is clustering.",
  },
];

export function ProblemSorter() {
  const [order, setOrder] = useState<number[]>(() => CARDS.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<(Kind | null)[]>(() => CARDS.map(() => null));

  const done = pos >= CARDS.length;
  const cardIdx = order[Math.min(pos, CARDS.length - 1)];
  const card = CARDS[cardIdx];
  const picked = answers[cardIdx];
  const score = CARDS.reduce((a, c, i) => a + (answers[i] === c.kind ? 1 : 0), 0);
  const answered = answers.filter((a) => a !== null).length;

  function pick(k: Kind) {
    if (picked) return;
    setAnswers(answers.map((a, i) => (i === cardIdx ? k : a)));
  }

  function restart() {
    setOrder(shuffle(mulberry32(newSeed()), CARDS.map((_, i) => i)));
    setPos(0);
    setAnswers(CARDS.map(() => null));
  }

  const kindOf = (k: Kind) => KINDS.find((x) => x.id === k)!;

  return (
    <Figure
      title="Game: which kind of problem is this?"
      caption={
        <>
          Sort each story into a type. The type decides what comes next: how you score the model, how you split the data and which models you can use.
          Watch for pairs that look alike: ranking and classification, reinforcement and supervised learning.
        </>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Readouts cols={3}>
            <Readout label="Score" value={`${score} / ${answered}`} sub="right / answered" />
            <Readout label="Card" value={`${Math.min(pos + 1, CARDS.length)} / ${CARDS.length}`} />
            <Readout label="Share right" value={answered ? pct(score / answered, 0) : "—"} />
          </Readouts>
          <div className="flex-1" />
          <Button onClick={restart} variant="ghost">
            Shuffle & restart
          </Button>
        </div>
      }
    >
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-zinc-200">
        <div className="h-full rounded-full bg-indigo-500 transition-[width] duration-300" style={{ width: `${(answered / CARDS.length) * 100}%` }} />
      </div>
      {!done ? (
        <div>
          <div key={cardIdx} className="pi-pop rounded-2xl border border-zinc-200 bg-gradient-to-br from-white to-zinc-50 px-5 py-6 text-center shadow-xs">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Story</div>
            <p className="mx-auto mt-2 max-w-xl text-[17px] font-medium leading-relaxed text-zinc-900">{card.text}</p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {KINDS.map((k) => {
              const isAns = picked !== null && k.id === card.kind;
              const isWrongPick = picked === k.id && k.id !== card.kind;
              return (
                <button
                  key={k.id}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => pick(k.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                    isAns
                      ? "scale-[1.03] border-emerald-400 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-300"
                      : isWrongPick
                        ? "border-rose-300 bg-rose-50 text-rose-900"
                        : picked
                          ? "border-zinc-200 bg-white text-zinc-400"
                          : "border-zinc-200 bg-white text-zinc-800 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm"
                  }`}
                >
                  <span className="size-2.5 rounded-full" style={{ background: k.color }} />
                  <span className="text-center leading-tight">{k.label}</span>
                  <span className="text-[10.5px] font-medium text-zinc-400">{k.family}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 min-h-[5.5rem]">
            {picked ? (
              <div className={`pi-pop rounded-xl px-4 py-3 text-[14.5px] leading-relaxed ${picked === card.kind ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950"}`}>
                <span className="font-semibold">{picked === card.kind ? "Correct: " : `It's ${kindOf(card.kind).label.toLowerCase()}. `}</span>
                {card.why}
                <div className="mt-2 text-right">
                  <Button variant="primary" onClick={() => setPos(pos + 1)}>
                    {pos + 1 < CARDS.length ? "Next card →" : "See results"}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="px-1 text-sm text-zinc-500">Pick a type. Ask yourself: is a right answer given? Is it a category, a number, an order, or a reward that arrives later?</p>
            )}
          </div>
        </div>
      ) : (
        <div className="pi-pop">
          <Narration>
            You sorted <strong>{score}</strong> of {CARDS.length} correctly.{" "}
            {score === CARDS.length
              ? "Perfect. You can name the type of problem before you pick a model. Interviews often start there."
              : "Look at your misses below. Each type is scored and tested in its own way."}
          </Narration>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {CARDS.map((c, i) => {
              const ok = answers[i] === c.kind;
              return (
                <div key={i} className={`rounded-xl border px-3 py-2 text-[13px] ${ok ? "border-emerald-200 bg-emerald-50/60" : "border-rose-200 bg-rose-50/60"}`}>
                  <div className="font-medium text-zinc-800">{c.text}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: mix(kindOf(c.kind).color, C.ink, 0.35) }}>
                      <span className="size-2 rounded-full" style={{ background: kindOf(c.kind).color }} />
                      {kindOf(c.kind).label}
                    </span>
                    {!ok && answers[i] && <span className="text-rose-700">you said {kindOf(answers[i]!).label.toLowerCase()}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Animated train / validation / test split.
// ------------------------------------------------------------------

const SPLIT_N = 60;
const SPLIT_POS = 18;
const SPLIT_LABELS = Array.from({ length: SPLIT_N }, (_, i) => (i >= SPLIT_N - SPLIT_POS ? 1 : 0));
const BUCKET_NAMES = ["Train", "Validation", "Test"] as const;

function assignBuckets(order: readonly number[], ftr: number, fva: number, stratify: boolean): number[] {
  const out = new Array<number>(SPLIT_N).fill(2);
  const cut = (ids: number[]) => {
    const ntr = Math.round(ids.length * ftr);
    const nva = Math.round(ids.length * fva);
    ids.forEach((id, r) => {
      out[id] = r < ntr ? 0 : r < ntr + nva ? 1 : 2;
    });
  };
  if (stratify) for (const c of [0, 1]) cut(order.filter((i) => SPLIT_LABELS[i] === c));
  else cut(order.slice());
  return out;
}

const SW = 640;
const SH = 330;
const BUCKET_Y = 168;
const BUCKET_H = 150;

function bucketBoxes(fr: readonly number[]) {
  const avail = SW - 32 - 24;
  const ws = fr.map((f) => 84 + f * (avail - 3 * 84));
  const xs = [16, 16 + ws[0] + 12, 16 + ws[0] + ws[1] + 24];
  return ws.map((w, b) => ({ x: xs[b], w, cols: Math.max(1, Math.floor((w - 14) / 22)) }));
}

export function SplitAnimator() {
  const [shuffleOn, setShuffleOn] = useState(true);
  const [stratify, setStratify] = useState(false);
  const [trainPct, setTrainPct] = useState(60);
  const [valPct, setValPct] = useState(20);
  const [seed, setSeed] = useState(7);
  const st = useStepper(3, { interval: 1500 });

  const ftr = trainPct / 100;
  const fva = Math.min(valPct, 100 - trainPct - 5) / 100;
  const fte = 1 - ftr - fva;
  const order = useMemo(() => (shuffleOn ? shuffle(mulberry32(seed), Array.from({ length: SPLIT_N }, (_, i) => i)) : Array.from({ length: SPLIT_N }, (_, i) => i)), [shuffleOn, seed]);
  const rankOf = useMemo(() => {
    const r = new Array<number>(SPLIT_N);
    order.forEach((id, k) => {
      r[id] = k;
    });
    return r;
  }, [order]);
  const strat = stratify && shuffleOn;
  const bucket = useMemo(() => assignBuckets(order, ftr, fva, strat), [order, ftr, fva, strat]);
  const boxes = bucketBoxes([ftr, fva, fte]);

  // Slot of every token inside its bucket, in shuffled order.
  const slot = useMemo(() => {
    const s = new Array<number>(SPLIT_N);
    const counters = [0, 0, 0];
    for (const id of order) s[id] = counters[bucket[id]]++;
    return s;
  }, [order, bucket]);

  const stats = [0, 1, 2].map((b) => {
    const ids = bucket.map((bk, i) => (bk === b ? i : -1)).filter((i) => i >= 0);
    const posN = ids.filter((i) => SPLIT_LABELS[i] === 1).length;
    return { n: ids.length, pos: posN, rate: ids.length ? posN / ids.length : 0 };
  });

  function position(i: number): Pt {
    if (st.i < 2) {
      const r = st.i === 0 ? i : rankOf[i];
      return [54 + (r % 20) * 28, 46 + Math.floor(r / 20) * 28];
    }
    const b = boxes[bucket[i]];
    const k = slot[i];
    return [b.x + 18 + (k % b.cols) * 22, BUCKET_Y + 40 + Math.floor(k / b.cols) * 22];
  }

  const testRate = stats[2].rate;
  const narr =
    st.i === 0
      ? `The data: ${SPLIT_N} rows, and ${SPLIT_POS} of them are positive (orange squares, 30%). Like many real files it arrives sorted, here by label.`
      : st.i === 1
        ? shuffleOn
          ? "Shuffled. A fixed seed (the random_state number) gives the same random order each time you run it."
          : "Shuffling is off: the rows keep their stored order. Press Next to see what that does."
        : !shuffleOn
          ? `No shuffle: each part is one solid block of the sorted file. The test set is ${pct(testRate, 0)} positive, but the whole data is 30%. Training sees ${stats[0].pos} positives. No score from this split can be trusted.`
          : strat
            ? `Stratified: all three parts keep about 30% positives (up to rounding). Use this for classification, above all with rare classes or little data.`
            : `Random split: the shares of positives are ${pct(stats[0].rate, 0)} / ${pct(stats[1].rate, 0)} / ${pct(testRate, 0)}. The whole data has 30%, and small parts can drift from it by luck. Try a few new seeds, then turn on stratify.`;

  return (
    <Figure
      title="Split the data, row by row"
      caption={
        <>
          Each shape is one row (blue circle = negative, orange square = positive). Step through: sorted → shuffled → split. Then turn{" "}
          <strong>shuffle off</strong> (with the starting shares, the test set becomes all positives). Then turn <strong>stratify on</strong>{" "}
          (every part keeps the same share of positives).
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} label={["1. Data as stored (sorted by label)", "2. Shuffle", "3. Split into train / validation / test"][st.i]} />
          <ControlGrid cols={2}>
            <Slider label="Train share" value={trainPct} min={50} max={80} step={5} onChange={setTrainPct} format={(v) => `${v}%`} />
            <Slider label="Validation share" value={valPct} min={10} max={25} step={5} onChange={setValPct} format={() => `${Math.round(fva * 100)}%`} hint={`Test gets the remaining ${Math.round(fte * 100)}%`} />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle
              label="Shuffle before splitting"
              checked={shuffleOn}
              onChange={(v) => {
                setShuffleOn(v);
                if (!v) setStratify(false);
              }}
            />
            <span className={shuffleOn ? "" : "pointer-events-none opacity-40"}>
              <Toggle label="Stratify by class" checked={stratify} onChange={setStratify} />
            </span>
            <div className="flex-1" />
            <Button onClick={() => setSeed(newSeed())} disabled={!shuffleOn}>
              New random seed
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <svg viewBox={`0 0 ${SW} ${SH}`} className="mt-3 block h-auto w-full select-none" role="img" aria-label="Rows moving from the full data into the train, validation and test boxes">
        <text x={16} y={22} fontSize={12} fontWeight={600} fill={C.text}>
          All the data {st.i === 1 && shuffleOn ? "(shuffled)" : st.i === 0 ? "(stored order)" : ""}
        </text>
        <rect x={36} y={30} width={568} height={100} rx={12} fill={st.i < 2 ? C.panel : "#ffffff"} stroke={C.grid} strokeDasharray={st.i < 2 ? undefined : "5 5"} />
        {boxes.map((b, k) => (
          <g key={k}>
            <rect x={b.x} y={BUCKET_Y} width={b.w} height={BUCKET_H} rx={12} fill={st.i === 2 ? C.panel : "#ffffff"} stroke={st.i === 2 ? C.axis : C.grid} strokeDasharray={st.i === 2 ? undefined : "5 5"} />
            <text x={b.x + 12} y={BUCKET_Y + 20} fontSize={12} fontWeight={700} fill={C.ink}>
              {BUCKET_NAMES[k]}
            </text>
            <text x={b.x + b.w - 10} y={BUCKET_Y + 20} fontSize={11} textAnchor="end" fill={C.muted}>
              {st.i === 2 ? `${stats[k].n} rows · ${pct(stats[k].rate, 0)} pos` : `${Math.round([ftr, fva, fte][k] * 100)}%`}
            </text>
          </g>
        ))}
        {SPLIT_LABELS.map((c, i) => {
          const [x, y] = position(i);
          const delay = st.i === 2 ? rankOf[i] * 9 : (i % 20) * 6;
          return (
            <g
              key={i}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                transition: "transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1)",
                transitionDelay: `${delay}ms`,
              }}
            >
              {c === 1 ? (
                <rect x={-7} y={-7} width={14} height={14} rx={2} fill={CLASS_COLORS[1]} stroke="#fff" strokeWidth={1.5} />
              ) : (
                <circle r={7.5} fill={CLASS_COLORS[0]} stroke="#fff" strokeWidth={1.5} />
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-2">
        <Readouts cols={3}>
          {stats.map((s, k) => (
            <Readout
              key={k}
              label={BUCKET_NAMES[k]}
              value={st.i === 2 ? `${pct(s.rate, 0)} positive` : "—"}
              sub={st.i === 2 ? `${s.pos} of ${s.n} rows (overall 30%)` : "press Next to split"}
              color={st.i === 2 && Math.abs(s.rate - 0.3) > 0.1 ? C.red : undefined}
            />
          ))}
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Flexibility slider: training error falls, test error is U-shaped.
// ------------------------------------------------------------------

const FLEX_F = (x: number) => 0.9 * Math.sin(2 * Math.PI * x) + 0.6 * x;
const FLEX_SIGMA = 0.3;
const FLEX_N = 16;
const FLEX_MAX = 12;
const LOG_LO = -2.3;
const LOG_HI = 1.6;

function flexData(seed: number, n: number): Pt[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = (i + 0.15 + 0.7 * rng()) / n;
    return [x, FLEX_F(x) + randn(rng, 0, FLEX_SIGMA)] as Pt;
  });
}

const FLEX_TEST = flexData(1011, 200);

export function FlexibilityLab() {
  const [deg, setDeg] = useState(3);
  const [seed, setSeed] = useState(11);
  const [showTest, setShowTest] = useState(false);

  const train = useMemo(() => flexData(seed, FLEX_N), [seed]);
  const curves = useMemo(() => {
    const xs = train.map((p) => p[0]);
    const ys = train.map((p) => p[1]);
    return Array.from({ length: FLEX_MAX + 1 }, (_, d) => {
      const m = fitPoly(xs, ys, d, 0, 1);
      return {
        predict: m.predict,
        train: mseOf(xs.map(m.predict), ys),
        test: mseOf(
          FLEX_TEST.map((p) => m.predict(p[0])),
          FLEX_TEST.map((p) => p[1]),
        ),
      };
    });
  }, [train]);

  const cur = curves[deg];
  const best = curves.reduce((bi, c, i) => (c.test < curves[bi].test ? i : bi), 0);
  const lg = (v: number) => Math.max(LOG_LO, Math.min(LOG_HI, Math.log10(v)));
  const gap = cur.test - cur.train;

  const regime =
    deg <= 1
      ? `Underfitting: a degree-${deg} curve cannot bend enough to follow the wave. Training error and test error are both high. The model is too rigid (high bias).`
      : cur.test <= curves[best].test * 1.12
        ? `Sweet spot: degree ${deg} follows the shape without chasing the random wobbles. Test error ${fmt(cur.test, 3)} is close to the lowest you can get here.`
        : deg > best
          ? `Overfitting: training error is down to ${fmt(cur.train, 3)}, but the curve now bends to hit single noisy points. Test error is ${fmt(cur.test, 3)}. The gap (${fmt(gap, 3)}) is the price of memorising.`
          : `Still a bit stiff: degree ${deg} misses part of the shape. Test error ${fmt(cur.test, 3)} can still come down.`;

  return (
    <Figure
      title="How much may the curve bend?"
      caption={
        <>
          Left: 16 training points made from a known curve (dashed) plus random noise, and the model&apos;s curve. Right: the average squared miss (MSE)
          for each degree; the scale goes up in steps of ten times. As the curve bends more, training error does not rise. Test error falls, then
          climbs. On average, no model can beat the noise level σ² = {fmt(FLEX_SIGMA ** 2, 2)}.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Flexibility: degree of the curve" value={deg} min={0} max={FLEX_MAX} step={1} onChange={setDeg} format={(v) => String(v)} />
            <Readouts cols={3}>
              <Readout label="Train MSE" value={fmt(cur.train, 3)} color={C.blue} />
              <Readout label="Test MSE" value={fmt(cur.test, 3)} color={C.orange} />
              <Readout label="Gap" value={fmt(gap, 3)} sub={`best degree: ${best}`} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Toggle label="Show test points" checked={showTest} onChange={setShowTest} />
            <div className="flex-1" />
            <Button onClick={() => setSeed(newSeed())}>New training sample</Button>
          </div>
        </div>
      }
    >
      <Narration>{regime}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[0, 1]} y={[-1.7, 2.1]} width={420} height={320} xLabel="x" yLabel="y" ariaLabel="Training points, the true curve and the curve of the model">
          {(s) => (
            <>
              {showTest && FLEX_TEST.filter((_, i) => i % 3 === 0).map(([x, y], i) => <Dot key={`t${i}`} s={s} x={x} y={y} r={2.5} color={C.orange} opacity={0.45} stroke="none" />)}
              <FnPath s={s} f={FLEX_F} color={C.muted} dash="6 5" width={1.75} />
              <FnPath s={s} f={cur.predict} color={C.blue} width={2.75} />
              {train.map(([x, y], i) => (
                <Dot key={i} s={s} x={x} y={y} r={5} color={C.ink} />
              ))}
            </>
          )}
        </Plot>
        <Plot
          x={[-0.4, FLEX_MAX + 0.4]}
          y={[LOG_LO, LOG_HI]}
          width={420}
          height={320}
          xLabel="degree (more bending →)"
          yLabel="MSE (log scale)"
          xTicks={[0, 2, 4, 6, 8, 10, 12]}
          yTicks={[-2, -1, 0, 1]}
          formatY={(v) => ["0.01", "0.1", "1", "10"][v + 2] ?? ""}
          ariaLabel="Training error and test error for each degree"
        >
          {(s) => (
            <>
              <HLine s={s} y={Math.log10(FLEX_SIGMA ** 2)} color={C.faint} dash="3 4" />
              <Label s={s} x={0} y={Math.log10(FLEX_SIGMA ** 2)} dy={-6} size={11} color={C.muted}>
                noise level σ²
              </Label>
              <VLine s={s} x={deg} color={C.indigo} dash="" width={1.5} opacity={0.35} />
              <Seg s={s} x1={deg} x2={deg} y1={lg(cur.train)} y2={lg(cur.test)} color={C.red} width={4} opacity={0.35} />
              <Polyline s={s} points={curves.map((c, d) => [d, lg(c.train)] as Pt)} color={C.blue} width={2.25} />
              <Polyline s={s} points={curves.map((c, d) => [d, lg(c.test)] as Pt)} color={C.orange} width={2.25} dash="6 4" />
              {curves.map((c, d) => (
                <g key={d}>
                  <Dot s={s} x={d} y={lg(c.train)} r={d === deg ? 6 : 3.5} color={C.blue} />
                  <Dot s={s} x={d} y={lg(c.test)} r={d === deg ? 6 : 3.5} color={C.orange} />
                </g>
              ))}
              <Label s={s} x={deg} y={(lg(cur.train) + lg(cur.test)) / 2} dx={8} color={C.red} size={11} weight={600}>
                gap
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Training data", color: C.ink, shape: "dot" },
          { label: "True curve", color: C.muted, dash: true },
          { label: "Model curve / training error", color: C.blue },
          { label: "Test error", color: C.orange, dash: true },
          { label: "Generalization gap", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. No free lunch: guess which model wins on each dataset.
// ------------------------------------------------------------------

type ArenaId = "noise" | "circles" | "rare";
type ModelId = "base" | "logreg" | "knn";

const MODEL_NAMES: Record<ModelId, string> = { base: "Majority baseline", logreg: "Logistic regression", knn: "5-nearest neighbors" };

const scaleBy = (pts: LPt[], k: number) => pts.map((p) => ({ x: p.x * k, y: p.y * k, c: p.c }));

const ARENAS: Record<ArenaId, { label: string; train: LPt[]; test: LPt[]; x: [number, number]; y: [number, number]; lesson: string }> = {
  noise: {
    label: "Line + a useless feature",
    train: gaussianBlobs(2, [
      { cx: -0.55, cy: 0, sx: 0.45, sy: 1.3, n: 15, c: 0 },
      { cx: 0.55, cy: 0, sx: 0.45, sy: 1.3, n: 15, c: 1 },
    ]),
    test: gaussianBlobs(102, [
      { cx: -0.55, cy: 0, sx: 0.45, sy: 1.3, n: 400, c: 0 },
      { cx: 0.55, cy: 0, sx: 0.45, sy: 1.3, n: 400, c: 1 },
    ]),
    x: [-2.2, 2.2],
    y: [-3.6, 3.6],
    lesson:
      "Only feature 1 matters. Feature 2 is random noise with a wide spread. Logistic regression learns to ignore it (its dividing line is nearly vertical). k-NN measures distance using both features, so the useless one mixes up who counts as a neighbor. The right assumption (a straight line) beats flexibility, above all with only 30 points.",
  },
  circles: {
    label: "Ring around a disc",
    train: scaleBy(concentricCircles(1, 120, 0.14, 0.5), 1.6),
    test: scaleBy(concentricCircles(101, 600, 0.14, 0.5), 1.6),
    x: [-2.3, 2.3],
    y: [-2.3, 2.3],
    lesson:
      "No straight line can separate a disc from the ring around it, so logistic regression does about as well as tossing a coin. k-NN assumes only that nearby points have the same label, and that is true here. Same two models, the other one wins.",
  },
  rare: {
    label: "Rare positives (10%)",
    train: gaussianBlobs(1, [
      { cx: -0.3, cy: -0.2, sd: 0.8, n: 108, c: 0 },
      { cx: 1.0, cy: 0.9, sd: 0.55, n: 12, c: 1 },
    ]),
    test: gaussianBlobs(101, [
      { cx: -0.3, cy: -0.2, sd: 0.8, n: 900, c: 0 },
      { cx: 1.0, cy: 0.9, sd: 0.55, n: 100, c: 1 },
    ]),
    x: [-2.6, 2.8],
    y: [-2.6, 2.8],
    lesson:
      "Answering 'negative' for everyone already scores 90%. Both real models are only a few points from that baseline, so 'accuracy 93%' sounds great and says little. Always report the baseline. When one class is rare, check how many positives are caught (recall) and how many alarms are real (precision).",
  },
};

const ARENA_IDS = Object.keys(ARENAS) as ArenaId[];
const MODEL_IDS: ModelId[] = ["base", "logreg", "knn"];

function arenaModels(id: ArenaId) {
  const A = ARENAS[id];
  const maj = A.train.filter((p) => p.c === 1).length * 2 > A.train.length ? 1 : 0;
  const beta = fitLogistic(
    A.train.map((p) => [1, p.x, p.y]),
    A.train.map((p) => p.c),
    { l2: 1e-2 },
  );
  const predict: Record<ModelId, (x: number, y: number) => number> = {
    base: () => maj,
    logreg: (x, y) => (predictLogistic(beta, [1, x, y]) > 0.5 ? 1 : 0),
    knn: (x, y) => knnPredict(A.train, x, y, 5).pred,
  };
  const truth = A.test.map((p) => p.c);
  const acc = Object.fromEntries(MODEL_IDS.map((m) => [m, accuracy(A.test.map((p) => predict[m](p.x, p.y)), truth)])) as Record<ModelId, number>;
  const bestReal: ModelId = acc.logreg >= acc.knn ? "logreg" : "knn";
  // "Neither" when the best real model is within 5 points of the do-nothing baseline.
  const answer: ModelId | "none" = acc[bestReal] - acc.base < 0.05 ? "none" : bestReal;
  return { acc, answer, predict };
}

export function NoFreeLunchArena() {
  const [arena, setArena] = useState<ArenaId>("noise");
  const [guesses, setGuesses] = useState<Partial<Record<ArenaId, ModelId | "none">>>({});
  const [view, setView] = useState<ModelId>("logreg");
  const all = useMemo(() => Object.fromEntries(ARENA_IDS.map((k) => [k, arenaModels(k)])) as Record<ArenaId, ReturnType<typeof arenaModels>>, []);
  const A = ARENAS[arena];
  const res = all[arena];
  const grids = useMemo(
    () => Object.fromEntries(MODEL_IDS.map((m) => [m, makeRegionGrid(A.x, A.y, 46, 34, (x, y) => classTint(res.predict[m](x, y)))])) as Record<ModelId, RegionGrid>,
    [A, res],
  );
  const guess = guesses[arena];
  const revealed = guess !== undefined;

  const correctCount = ARENA_IDS.filter((k) => guesses[k] !== undefined && guesses[k] === all[k].answer).length;

  const options: { id: ModelId | "none"; label: string }[] = [
    { id: "logreg", label: "Logistic regression" },
    { id: "knn", label: "5-nearest neighbors" },
    { id: "none", label: "Neither clearly beats the baseline" },
  ];

  return (
    <Figure
      title="No free lunch: call the winner"
      caption={
        <>
          For each dataset, guess which model scores best on hundreds of points it never saw. Your guess reveals the scores. The same two models swap
          places from one dataset to another. On the third, compare both with the do-nothing baseline.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Dataset"
              value={arena}
              onChange={(v) => setArena(v)}
              options={(Object.keys(ARENAS) as ArenaId[]).map((k) => ({ value: k, label: ARENAS[k].label }))}
            />
            <div className="flex-1" />
            <Readout label="Right guesses" value={`${correctCount} / ${Object.keys(guesses).length}`} />
          </div>
          {revealed && (
            <Segmented
              label="Shade the areas of"
              value={view}
              onChange={setView}
              size="sm"
              options={(["base", "logreg", "knn"] as ModelId[]).map((m) => ({ value: m, label: MODEL_NAMES[m] }))}
            />
          )}
          <div className="flex justify-end">
            <Button variant="ghost" onClick={() => setGuesses({})}>
              Reset guesses
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <Plot x={A.x} y={A.y} equal width={440} height={380} grid={false} xLabel="feature 1" yLabel="feature 2" ariaLabel="Training points, shaded by the label the chosen model would give">
          {(s) => (
            <>
              {revealed && <RegionRects s={s} grid={grids[view]} />}
              {A.train.map((p, i) => (
                <ClassMark key={i} s={s} x={p.x} y={p.y} c={p.c} r={4.5} />
              ))}
            </>
          )}
        </Plot>
        <div className="flex flex-col gap-3">
          {!revealed ? (
            <div className="pi-pop space-y-2">
              <div className="text-[13px] font-semibold text-zinc-800">Which model wins on new points?</div>
              {options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setGuesses({ ...guesses, [arena]: o.id });
                    setView(o.id === "none" ? "base" : o.id);
                  }}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left text-[13.5px] font-medium text-zinc-800 transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm"
                >
                  {o.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="pi-pop space-y-2">
              <div className={`rounded-xl px-3 py-2 text-[13px] font-semibold ${guess === res.answer ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
                {guess === res.answer ? "You called it." : `Not this time: ${res.answer === "none" ? "neither model clearly beats the baseline" : MODEL_NAMES[res.answer] + " wins"}.`}
              </div>
              {(["base", "logreg", "knn"] as ModelId[]).map((m) => (
                <div key={m}>
                  <div className="flex justify-between text-[12px] font-medium text-zinc-600">
                    <span>{MODEL_NAMES[m]}</span>
                    <span className="font-mono font-semibold text-zinc-900">{pct(res.acc[m], 1)}</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-zinc-200">
                    <div
                      className="h-full rounded-full transition-[width] duration-700"
                      style={{ width: `${res.acc[m] * 100}%`, background: m === "base" ? C.faint : m === "logreg" ? C.violet : C.green }}
                    />
                  </div>
                </div>
              ))}
              <p className="text-[13px] leading-relaxed text-zinc-600">{A.lesson}</p>
            </div>
          )}
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Class 0 (training)", color: CLASS_COLORS[0], shape: "dot" },
          { label: "Class 1 (training)", color: CLASS_COLORS[1], shape: "box" },
          { label: "Shaded: where the model answers 0 / 1", color: mix("#ffffff", C.muted, 0.3), shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. The end-to-end workflow as a step diagram.
// ------------------------------------------------------------------

const FLOW: { title: string; short: string; body: string; trap: string }[] = [
  {
    title: "Frame the problem",
    short: "Frame",
    body: "What decision will the model help with? Fix what you predict (the target), for what (one payment, one user), and a score tied to the result, e.g. share of frauds caught while at most 1% of honest payments are flagged.",
    trap: "Improving a score nobody acts on, or relying on facts you will not have when you predict.",
  },
  {
    title: "Collect & label data",
    short: "Collect",
    body: "Gather examples like the ones the model will meet in real use, with labels you can trust and the date of each.",
    trap: "A one-sided sample (only users who bought), and features that are filled in only after the answer is known.",
  },
  {
    title: "Split off a test set",
    short: "Split",
    body: "Before you explore, lock away a test set. Split the way real use works: by time for forecasting, by user or patient when one person has many rows.",
    trap: "A random split of such data puts the future, or the same person, on both sides.",
  },
  {
    title: "Explore & clean (train only)",
    short: "Explore",
    body: "Look for missing values, odd extreme values (outliers), repeated rows and wrong labels. Decide everything by looking at training data only.",
    trap: "Peeking at the test set to decide how to clean. That quietly fits your choices to it.",
  },
  {
    title: "Build features",
    short: "Features",
    body: "Make useful inputs: rescale numbers, turn words into numbers, combine columns. Let each such step learn from training data only, ideally inside a pipeline.",
    trap: "Working out an average, a scale or a code from all the data before splitting. That is leakage.",
  },
  {
    title: "Build a baseline",
    short: "Baseline",
    body: "Most common class, the average, the last value, or one simple rule. This is the bar every model must clear.",
    trap: "Celebrating 95% accuracy when 'always no' also scores 95%.",
  },
  {
    title: "Train candidate models",
    short: "Train",
    body: "Start with simple models you can read (linear or logistic), then try more flexible ones (trees, boosting, neural networks).",
    trap: "Jumping to the most complex model, so you cannot tell what the extra complexity gave you.",
  },
  {
    title: "Validate & tune",
    short: "Validate",
    body: "Use cross-validation on the training data to pick the model and its settings. Read the mistakes it makes, then go back to features.",
    trap: "Choosing with the test set, or comparing models on different splits.",
  },
  {
    title: "Final test, exactly once",
    short: "Test",
    body: "Freeze everything, then score it on the untouched test set. That one number is your fair estimate of how it will do in real use.",
    trap: "Changing things after seeing the test score. Then it is only another validation set.",
  },
  {
    title: "Deploy & monitor",
    short: "Monitor",
    body: "Put it into use. Watch whether the inputs, the predictions or the real results change over time (drift). Retrain on a schedule or when scores drop.",
    trap: "Assuming the world stays still. As data drifts, accuracy slowly falls without warning.",
  },
];

const NODE_W = 116;
const NODE_H = 48;
const FLOW_POS: Pt[] = [
  [70, 56],
  [205, 56],
  [340, 56],
  [475, 56],
  [610, 56],
  [610, 196],
  [475, 196],
  [340, 196],
  [205, 196],
  [70, 196],
];

function arrowHead(x: number, y: number, ux: number, uy: number, color: string, size = 8) {
  const bx = x - ux * size;
  const by = y - uy * size;
  const w = size * 0.55;
  return <path d={`M${x},${y}L${bx - uy * w},${by + ux * w}L${bx + uy * w},${by - ux * w}Z`} fill={color} />;
}

export function WorkflowStepper() {
  const st = useStepper(FLOW.length, { interval: 2600 });
  const step = FLOW[st.i];
  const [px, py] = FLOW_POS[st.i];
  const locked = st.i >= 2 && st.i < 8;

  return (
    <Figure
      title="The end-to-end workflow"
      caption={
        <>
          Press Play or step through. The dashed arrows show that you go round again: validation sends you back to features, and monitoring sends you
          back to data. The test set is locked from step 3 until step 9, and opened exactly once.
        </>
      }
      controls={<StepControls stepper={st} label={`Step ${st.i + 1} of ${FLOW.length}: ${step.title}`} />}
    >
      <svg viewBox="0 0 680 270" className="block h-auto w-full select-none" role="img" aria-label="The ten steps of a machine learning project">
        {/* forward arrows */}
        {FLOW_POS.slice(0, -1).map(([x, y], i) => {
          const [x2, y2] = FLOW_POS[i + 1];
          const done = i < st.i;
          const col = done ? C.indigo : C.axis;
          if (y === y2) {
            const dir = x2 > x ? 1 : -1;
            const xa = x + (dir * NODE_W) / 2 + dir * 2;
            const xb = x2 - (dir * NODE_W) / 2 - dir * 2;
            return (
              <g key={i}>
                <line x1={xa} y1={y} x2={xb - dir * 6} y2={y} stroke={col} strokeWidth={2} />
                {arrowHead(xb, y, dir, 0, col)}
              </g>
            );
          }
          return (
            <g key={i}>
              <line x1={x} y1={y + NODE_H / 2 + 2} x2={x} y2={y2 - NODE_H / 2 - 8} stroke={col} strokeWidth={2} />
              {arrowHead(x, y2 - NODE_H / 2 - 2, 0, 1, col)}
            </g>
          );
        })}
        {/* feedback loops */}
        <path d="M340,172 C340,128 575,132 575,86" fill="none" stroke={st.i >= 7 ? C.violet : C.axis} strokeWidth={1.75} strokeDasharray="5 4" />
        {arrowHead(575, 81, 0, -1, st.i >= 7 ? C.violet : C.axis, 7)}
        <text x={470} y={124} fontSize={11} fontWeight={600} fill={st.i >= 7 ? C.violet : C.muted} textAnchor="middle">
          improve features
        </text>
        <path d="M70,172 C70,128 205,132 205,86" fill="none" stroke={st.i >= 9 ? C.violet : C.axis} strokeWidth={1.75} strokeDasharray="5 4" />
        {arrowHead(205, 81, 0, -1, st.i >= 9 ? C.violet : C.axis, 7)}
        <text x={118} y={124} fontSize={11} fontWeight={600} fill={st.i >= 9 ? C.violet : C.muted} textAnchor="middle">
          drift → new data
        </text>
        {/* nodes */}
        {FLOW.map((f, i) => {
          const [x, y] = FLOW_POS[i];
          const cur = i === st.i;
          const done = i < st.i;
          return (
            <g key={i} style={{ cursor: "pointer" }} onClick={() => st.set(i)}>
              <rect
                x={x - NODE_W / 2}
                y={y - NODE_H / 2}
                width={NODE_W}
                height={NODE_H}
                rx={12}
                fill={cur ? C.indigo : done ? "#eef2ff" : "#ffffff"}
                stroke={cur ? C.indigo : done ? "#c7d2fe" : C.grid}
                strokeWidth={cur ? 2 : 1.5}
                style={{ transition: "fill 300ms, stroke 300ms" }}
              />
              <text x={x - NODE_W / 2 + 10} y={y - 5} fontSize={10.5} fontWeight={700} fill={cur ? "#c7d2fe" : C.faint}>
                {String(i + 1).padStart(2, "0")}
              </text>
              <text x={x - NODE_W / 2 + 10} y={y + 13} fontSize={13} fontWeight={600} fill={cur ? "#ffffff" : done ? C.indigo : C.text}>
                {f.short}
              </text>
              {done && (
                <path d={`M${x + 36},${y - 6}l4,4l8,-9`} fill="none" stroke={C.indigo} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          );
        })}
        {/* test-set vault */}
        <g transform="translate(340 100)">
          <rect x={-46} y={-11} width={92} height={22} rx={11} fill={st.i === 8 ? "#ecfdf5" : locked ? "#fff7ed" : "#ffffff"} stroke={st.i === 8 ? C.aqua : locked ? C.orange : C.grid} />
          <g transform="translate(-34 -6)" stroke={st.i === 8 ? C.green : locked ? C.orange : C.faint} fill="none" strokeWidth={1.6}>
            <rect x={0} y={5} width={10} height={8} rx={1.5} />
            <path d={locked ? "M2,5V3a3,3 0 0 1 6,0v2" : "M2,5V3a3,3 0 0 1 6,0"} />
          </g>
          <text x={6} y={4} fontSize={10.5} fontWeight={600} textAnchor="middle" fill={st.i === 8 ? C.green : locked ? "#c2410c" : C.muted}>
            {st.i === 8 ? "test: opened" : locked ? "test: locked" : "test set"}
          </text>
        </g>
        {/* the moving data packet */}
        <g style={{ transform: `translate(${px + NODE_W / 2 - 4}px, ${py - NODE_H / 2 + 4}px)`, transition: "transform 650ms cubic-bezier(0.2, 0.8, 0.2, 1)" }}>
          <circle r={7} fill={C.yellow} stroke="#ffffff" strokeWidth={2} />
        </g>
      </svg>
      <div className="mt-3">
        <Narration>
          <span key={st.i} className="pi-pop inline">
            <strong>{step.title}.</strong> {step.body} <span className="text-amber-800">Trap: {step.trap}</span>
          </span>
        </Narration>
      </div>
    </Figure>
  );
}
