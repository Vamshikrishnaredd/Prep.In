"use client";

import { useMemo, useState } from "react";
import { C, mix } from "@/components/viz/colors";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { DragPoint } from "@/components/viz/drag";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Label, Plot, Seg } from "@/components/viz/plot";
import { lstsq } from "@/lib/linalg";
import { mulberry32, newSeed, randn } from "@/lib/rng";
import { clamp, sigmoid } from "@/lib/stats";
import { ASHA, chance, FEATURE, FEATURES, KEYS, PEOPLE, type Applicant } from "../loan-model";

const round = (v: number) => Math.round(v * 1000) / 1000;
const signedText = (v: number, digits: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;

/** Weighted least squares: each row of `rows` starts with a 1 for the intercept. Returns the fit and its weighted R². */
function weightedFit(rows: number[][], y: number[], w: number[]) {
  const sw = w.map(Math.sqrt);
  const coef =
    lstsq(
      rows.map((r, i) => r.map((v) => v * sw[i])),
      y.map((v, i) => v * sw[i]),
      1e-9,
    ) ?? rows[0].map(() => 0);
  let total = 0;
  let sum = 0;
  for (let i = 0; i < y.length; i++) {
    total += w[i];
    sum += w[i] * y[i];
  }
  const avg = sum / total;
  let miss = 0;
  let spread = 0;
  for (let i = 0; i < y.length; i++) {
    let guess = 0;
    for (let j = 0; j < coef.length; j++) guess += coef[j] * rows[i][j];
    miss += w[i] * (y[i] - guess) ** 2;
    spread += w[i] * (y[i] - avg) ** 2;
  }
  return { coef, r2: spread > 1e-9 ? 1 - miss / spread : 1 };
}

/* ───────────────────────────── 1. Zoom in on a curve ───────────────────────────── */

const wave = (x: number) => 5 + 2 * Math.sin(x) + 0.8 * Math.sin(2.5 * x);

/** The best straight line for the curve inside one window. */
function lineInWindow(x0: number, half: number) {
  const xs = Array.from({ length: 101 }, (_, i) => x0 - half + (2 * half * i) / 100);
  const ys = xs.map(wave);
  const mx = x0;
  const my = ys.reduce((s, v) => s + v, 0) / ys.length;
  let top = 0;
  let bottom = 0;
  xs.forEach((x, i) => {
    top += (x - mx) * (ys[i] - my);
    bottom += (x - mx) ** 2;
  });
  const slope = top / bottom;
  const line = (x: number) => my + slope * (x - mx);
  const gaps = xs.map((x, i) => Math.abs(ys[i] - line(x)));
  return { slope, line, average: gaps.reduce((s, v) => s + v, 0) / gaps.length, worst: Math.max(...gaps) };
}

function curvePoints(s: { x: (v: number) => number; y: (v: number) => number }, f: (x: number) => number, from: number, to: number) {
  return Array.from({ length: 161 }, (_, i) => {
    const x = from + ((to - from) * i) / 160;
    return `${round(s.x(x))},${round(s.y(f(x)))}`;
  }).join(" ");
}

export function ZoomIn() {
  const [x0, setX0] = useState(3);
  const [zoom, setZoom] = useState(0);
  const half = 4 * Math.pow(0.025, zoom / 100);
  const fit = lineInWindow(x0, half);
  const tall = half * Math.max(2, 1.2 * Math.abs(fit.slope));
  const y0 = wave(x0);

  return (
    <Figure
      title="Zoom in until the curve looks straight"
      caption="Left: the whole curve, with a box around the part you are looking at. Right: only that box, blown up. The dashed line is the best straight line for the box."
      controls={
        <div className="grid gap-4 sm:grid-cols-2">
          <Slider label="Where you look" value={x0} onChange={setX0} min={0.5} max={9.5} step={0.1} format={(v) => v.toFixed(1)} />
          <Slider label="Zoom in" value={zoom} onChange={setZoom} min={0} max={100} step={1} format={(v) => `${v}%`} hint="Slide right to look at a smaller piece" />
        </div>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Plot x={[0, 10]} y={[0, 10]} height={300} width={420} ariaLabel="The whole wavy curve with a box around the zoomed part">
          {(s) => (
            <>
              <rect
                x={s.x(Math.max(0, x0 - half))}
                y={s.y(Math.min(10, y0 + tall))}
                width={round(s.x(Math.min(10, x0 + half)) - s.x(Math.max(0, x0 - half)))}
                height={round(s.y(Math.max(0, y0 - tall)) - s.y(Math.min(10, y0 + tall)))}
                fill={C.blue}
                opacity={0.12}
                stroke={C.blue}
              />
              <polyline points={curvePoints(s, wave, 0, 10)} fill="none" stroke={C.ink} strokeWidth={2} />
              <DragPoint s={s} x={x0} y={y0} lock="x" xRange={[0.5, 9.5]} onChange={(x) => setX0(Math.round(x * 10) / 10)} color={C.orange} label="Point you explain" />
            </>
          )}
        </Plot>
        <Plot x={[x0 - half, x0 + half]} y={[y0 - tall, y0 + tall]} height={300} width={420} formatX={(v) => v.toFixed(half < 0.5 ? 2 : 1)} formatY={(v) => v.toFixed(half < 0.5 ? 2 : 1)} ariaLabel="The zoomed part of the curve with its straight line">
          {(s) => (
            <>
              <polyline points={curvePoints(s, wave, x0 - half, x0 + half)} fill="none" stroke={C.ink} strokeWidth={2.5} />
              <Seg s={s} x1={x0 - half} y1={fit.line(x0 - half)} x2={x0 + half} y2={fit.line(x0 + half)} color={C.orange} width={2} dash="6 4" />
              <circle cx={s.x(x0)} cy={s.y(y0)} r={5} fill={C.orange} />
            </>
          )}
        </Plot>
      </div>
      <Readouts cols={3}>
        <Readout label="Slope of the line here" value={signedText(fit.slope, 2)} color={C.orange} />
        <Readout label="Average gap, curve to line" value={fit.average.toFixed(3)} />
        <Readout label="Worst gap" value={fit.worst.toFixed(3)} />
      </Readouts>
    </Figure>
  );
}

/* ───────────────────────────── 2. LIME on the loan map ───────────────────────────── */

const INCOME_STEP = 15;
const DEBT_STEP = 10;

/** Made-up copies of one person with a changed income and debt, and the model's answer for each (in points). */
function makeCopies(person: Applicant, seed: number, count: number) {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, () => {
    const income = clamp(person.income + INCOME_STEP * randn(rng), 15, 120);
    const debt = clamp(person.debt + DEBT_STEP * randn(rng), 0, 70);
    return { income, debt, answer: 100 * chance({ ...person, income, debt }) };
  });
}

function fitCopies(person: Applicant, copies: ReturnType<typeof makeCopies>, width: number) {
  const weights = copies.map((c) => Math.exp(-(((c.income - person.income) / INCOME_STEP) ** 2 + ((c.debt - person.debt) / DEBT_STEP) ** 2) / width ** 2));
  const fit = weightedFit(
    copies.map((c) => [1, c.income - person.income, c.debt - person.debt]),
    copies.map((c) => c.answer),
    weights,
  );
  const sum = weights.reduce((s, v) => s + v, 0);
  const squares = weights.reduce((s, v) => s + v * v, 0);
  return { weights, base: fit.coef[0], income: fit.coef[1], debt: fit.coef[2], r2: fit.r2, counted: squares > 0 ? (sum * sum) / squares : 0 };
}

/** For each income, the debt load at which the model's chance is exactly 50% (where one exists). */
function trueBoundary(person: Applicant): [number, number][] {
  const out: [number, number][] = [];
  for (let income = 15; income <= 120; income += 2.5) {
    const at = (debt: number) => chance({ ...person, income, debt });
    if (at(0) < 0.5 || at(70) >= 0.5) continue;
    let lo = 0;
    let hi = 70;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (at(mid) >= 0.5) lo = mid;
      else hi = mid;
    }
    out.push([income, lo]);
  }
  return out;
}

const MAP_CELLS = Array.from({ length: 21 }, (_, i) => Array.from({ length: 14 }, (_, j) => ({ x: 15 + 5 * i, y: 5 * j }))).flat();
const cellColor = (p: number) => (p >= 0.5 ? mix("#ffffff", C.green, (p - 0.5) * 1.3) : mix("#ffffff", C.red, (0.5 - p) * 1.3));

function starPoints(cx: number, cy: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? 10 : 4.5;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${round(cx + r * Math.cos(a))},${round(cy + r * Math.sin(a))}`;
  }).join(" ");
}

export function LimeLab() {
  const [name, setName] = useState("Asha");
  const [width, setWidth] = useState(1);
  const [count, setCount] = useState(300);
  const [seed, setSeed] = useState(5);

  const person = (PEOPLE.find((p) => p.name === name) ?? PEOPLE[0]).a;
  const copies = useMemo(() => makeCopies(person, seed, count), [person, seed, count]);
  const fit = fitCopies(person, copies, width);
  const boundary = useMemo(() => trueBoundary(person), [person]);

  // The fitted plane, drawn as lines of equal answer. Work in "typical steps" from the person.
  const gx = fit.income * INCOME_STEP;
  const gy = fit.debt * DEBT_STEP;
  const g2 = gx * gx + gy * gy;
  const reach = Math.min(2.5, Math.max(0.6, 1.5 * width));
  const level = (delta: number) => {
    const len = Math.sqrt(g2);
    const point = (t: number): [number, number] => [
      person.income + INCOME_STEP * ((delta * gx) / g2 - (t * gy) / len),
      person.debt + DEBT_STEP * ((delta * gy) / g2 + (t * gx) / len),
    ];
    return [point(-reach), point(reach)] as const;
  };
  // Keep only the lines that pass close to the person and stand for a possible chance (0 to 100%).
  const levels = g2 > 0.25 ? [-10, 0, 10].filter((d) => Math.abs(d) / Math.sqrt(g2) <= 2.5 && fit.base + d >= 0 && fit.base + d <= 100) : [];

  return (
    <Figure
      title="LIME on the loan model"
      caption="The background is the black box: green means approve, red means refuse, and the dark curve is its 50% border. Dots are changed copies of the person; bigger dots weigh more. The blue lines are the small model: each line joins points where it gives the same chance."
      controls={
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented label="Person" options={PEOPLE.map((p) => ({ value: p.name, label: p.name }))} value={name} onChange={setName} />
            <Button onClick={() => setSeed(newSeed())}>Sample again</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Slider label="Zoom width (kernel width)" value={width} onChange={setWidth} min={0.2} max={3} step={0.1} format={(v) => v.toFixed(1)} hint="Small: only very close copies count" />
            <Slider label="Number of copies" value={count} onChange={setCount} min={30} max={600} step={10} format={(v) => `${v}`} />
          </div>
        </div>
      }
    >
      <Plot x={[15, 120]} y={[0, 70]} height={400} xLabel="Income (₹ thousands a month)" yLabel="Debt load (% of income)" ariaLabel="Map of the loan model's answer by income and debt, with sampled copies and the local straight model">
        {(s) => (
          <>
            {MAP_CELLS.map((c) => (
              <rect
                key={`${c.x}-${c.y}`}
                x={s.x(c.x)}
                y={s.y(c.y + 5)}
                width={round(s.x(c.x + 5) - s.x(c.x) + 0.5)}
                height={round(s.y(c.y) - s.y(c.y + 5) + 0.5)}
                fill={cellColor(chance({ ...person, income: c.x + 2.5, debt: c.y + 2.5 }))}
              />
            ))}
            <polyline points={boundary.map(([x, y]) => `${s.x(x)},${s.y(y)}`).join(" ")} fill="none" stroke={C.ink} strokeWidth={2} />
            {copies.map((c, i) => (
              <circle key={i} cx={s.x(c.income)} cy={s.y(c.debt)} r={round(1.2 + 4 * fit.weights[i])} fill={C.ink} opacity={round(0.18 + 0.6 * fit.weights[i])} />
            ))}
            <ellipse cx={s.x(person.income)} cy={s.y(person.debt)} rx={round(s.x(15 + INCOME_STEP * width) - s.x(15))} ry={round(s.y(0) - s.y(DEBT_STEP * width))} fill="none" stroke={C.blue} strokeWidth={1.5} strokeDasharray="4 4" />
            {levels.map((delta) => {
              const [a, b] = level(delta);
              return <Seg key={delta} s={s} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} color={C.blue} width={delta === 0 ? 3.5 : 1.8} />;
            })}
            {levels.map((delta) => {
              const [, b] = level(delta);
              return (
                <Label key={delta} s={s} x={clamp(b[0], 22, 112)} y={clamp(b[1], 4, 66)} color={C.ink} size={11}>
                  {`${(fit.base + delta).toFixed(0)}%`}
                </Label>
              );
            })}
            <polygon points={starPoints(s.x(person.income), s.y(person.debt))} fill={C.yellow} stroke={C.ink} strokeWidth={1.5} />
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="₹1k more income" value={`${signedText(fit.income, 2)} pts`} color={FEATURE.income.color} />
        <Readout label="1 point more debt" value={`${signedText(fit.debt, 2)} pts`} color={FEATURE.debt.color} />
        <Readout label="Fidelity (weighted R²)" value={fit.r2.toFixed(2)} sub="1 = perfect copy here" />
        <Readout label="Copies that really count" value={fit.counted.toFixed(0)} sub={`out of ${count}`} />
      </Readouts>
      <Readouts cols={2}>
        <Readout label="Black box at the star" value={`${(100 * chance(person)).toFixed(1)}%`} />
        <Readout label="Small model at the star" value={`${fit.base.toFixed(1)}%`} color={C.blue} />
      </Readouts>
    </Figure>
  );
}

/* ───────────────────────────── 3. The same question, twelve times ───────────────────────────── */

/** One "typical step" for each fact: the unit in which we change it. */
const STEPS = [15, 10, 3, 1];

/** One complete LIME run for Asha. Returns the effect of one typical step of each fact, in points. */
function limeRun(seed: number, copies: number): number[] {
  const rng = mulberry32(seed);
  const rows: number[][] = [];
  const y: number[] = [];
  const w: number[] = [];
  for (let i = 0; i < copies; i++) {
    const z = KEYS.map(() => randn(rng));
    const person = { ...ASHA };
    KEYS.forEach((k, j) => {
      person[k] = Math.max(0, ASHA[k] + STEPS[j] * z[j]);
    });
    // columns in "typical steps", measured after the "no negative values" rule
    rows.push([1, ...KEYS.map((k, j) => (person[k] - ASHA[k]) / STEPS[j])]);
    y.push(100 * chance(person));
    w.push(Math.exp(-z.reduce((s, v) => s + v * v, 0) / 1.5 ** 2));
  }
  return weightedFit(rows, y, w).coef.slice(1);
}

const STEP_TEXT = ["+₹15k income", "+10 points of debt", "+3 years of history", "+1 late payment"];

export function SameQuestionTwice() {
  const [copies, setCopies] = useState("30");
  const [first, setFirst] = useState(1);
  const runs = useMemo(() => Array.from({ length: 12 }, (_, k) => limeRun(first + k, Number(copies))), [first, copies]);
  const spreads = FEATURES.map((_, j) => {
    const v = runs.map((r) => r[j]);
    return Math.max(...v) - Math.min(...v);
  });

  return (
    <Figure
      title="Ask the same question 12 times"
      caption="Each dot is one full LIME run for Asha. Only the random copies differ between runs. A dot far to the right says: this change raises her chance a lot."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Copies per run"
            options={[
              { value: "30", label: "30" },
              { value: "100", label: "100" },
              { value: "1000", label: "1,000" },
            ]}
            value={copies}
            onChange={setCopies}
          />
          <Button onClick={() => setFirst(newSeed())}>12 new runs</Button>
        </div>
      }
    >
      <Plot x={[-30, 25]} y={[0, 4]} height={300} yTicks={[]} xLabel="Effect on her chance (points)" ariaLabel="Twelve repeated LIME weights for each of the four facts">
        {(s) => (
          <>
            <Seg s={s} x1={0} y1={0} x2={0} y2={4} color={C.muted} width={1} dash="4 4" />
            {FEATURES.map((f, j) => (
              <g key={f.key}>
                <Seg s={s} x1={-30} y1={3.35 - j} x2={25} y2={3.35 - j} color={C.grid} width={1} />
                <Label s={s} x={-29} y={3.72 - j} anchor="start" color={C.text} size={11}>
                  {STEP_TEXT[j]}
                </Label>
                {runs.map((r, k) => (
                  <circle key={k} cx={s.x(clamp(r[j], -30, 25))} cy={s.y(3.35 - j + 0.035 * ((k % 5) - 2))} r={4.5} fill={f.color} opacity={0.75} />
                ))}
              </g>
            ))}
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        {FEATURES.map((f, j) => (
          <Readout key={f.key} label={`${f.label}: spread`} value={`${spreads[j].toFixed(1)} pts`} color={f.color} sub="highest − lowest run" />
        ))}
      </Readouts>
    </Figure>
  );
}

/* ───────────────────────────── 4. Switch words off ───────────────────────────── */

const WORDS = ["The", "food", "was", "not", "good", "but", "the", "waiter", "was", "very", "kind"];

/** A toy sentiment model: the chance (in points) that the review is positive. "not" flips "good"; "very" boosts "kind". */
function positive(on: boolean[]): number {
  const not = on[3];
  const good = on[4];
  const very = on[9];
  const kind = on[10];
  let score = 0;
  if (good) score += not ? -2 : 2;
  else if (not) score -= 0.5;
  if (kind) score += very ? 2.25 : 1.5;
  return 100 * sigmoid(score);
}

/** LIME for text: every on/off version of the review, weighted by how close it is to the full review. */
function explainWords() {
  const rows: number[][] = [];
  const y: number[] = [];
  const w: number[] = [];
  for (let mask = 0; mask < 1 << WORDS.length; mask++) {
    const on = WORDS.map((_, i) => (mask & (1 << i)) !== 0);
    const removed = on.filter((v) => !v).length / WORDS.length;
    rows.push([1, ...on.map((v) => (v ? 1 : 0))]);
    y.push(positive(on));
    w.push(Math.exp(-(removed ** 2) / 0.5 ** 2));
  }
  const fit = weightedFit(rows, y, w);
  return { weights: fit.coef.slice(1), r2: fit.r2 };
}

export function WordSwitch() {
  const [on, setOn] = useState<boolean[]>(() => WORDS.map(() => true));
  const explanation = useMemo(() => explainWords(), []);
  const now = positive(on);
  const biggest = Math.max(...explanation.weights.map(Math.abs));

  return (
    <Figure
      title="Switch words off and watch the answer"
      caption="Tap a word to remove it. Try removing “not” alone, then “good” alone, then both. The bars below are LIME's weights for the full review; they do not change when you tap."
      controls={
        <Button variant="secondary" onClick={() => setOn(WORDS.map(() => true))}>
          Put all words back
        </Button>
      }
    >
      <div className="flex flex-wrap gap-2">
        {WORDS.map((word, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={on[i]}
            onClick={() => setOn((prev) => prev.map((v, k) => (k === i ? !v : v)))}
            className={
              on[i]
                ? "rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-900"
                : "rounded-lg border border-dashed border-zinc-300 bg-zinc-100 px-3 py-1.5 text-sm text-zinc-400 line-through"
            }
          >
            {word}
          </button>
        ))}
      </div>
      <Readouts cols={2}>
        <Readout label="Toy model: chance the review is positive" value={`${now.toFixed(1)}%`} />
        <Readout label="Fidelity of LIME's small model" value={explanation.r2.toFixed(2)} sub="weighted R²" />
      </Readouts>
      <div className="mt-3 grid gap-1">
        {WORDS.map((word, i) => {
          const v = explanation.weights[i];
          const share = (50 * Math.abs(v)) / biggest;
          return (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className={on[i] ? "w-14 text-right text-zinc-700" : "w-14 text-right text-zinc-400 line-through"}>{word}</span>
              <div className="relative h-4 flex-1 rounded bg-zinc-100">
                <div
                  className="absolute top-0 h-4 rounded"
                  style={{ left: `${(v < 0 ? 50 - share : 50).toFixed(2)}%`, width: `${share.toFixed(2)}%`, backgroundColor: v < 0 ? C.red : C.green }}
                />
                <div className="absolute left-1/2 top-0 h-4 w-px bg-zinc-400" />
              </div>
              <span className="w-14 text-right tabular-nums text-zinc-700">{signedText(Math.abs(v) < 0.05 ? 0 : v, 1)}</span>
            </div>
          );
        })}
      </div>
    </Figure>
  );
}
