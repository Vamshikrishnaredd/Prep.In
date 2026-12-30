"use client";

import { useMemo, useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Dot, HLine, Label, Plot, Polyline } from "@/components/viz/plot";
import { fmt } from "@/lib/format";
import { mulberry32 } from "@/lib/rng";
import { mean } from "@/lib/stats";
import { FEATURE, KEYS, PEOPLE, type Applicant, type FeatureKey, chance, shapley, teamValue } from "../loan-model";

/* ───────────────────────── (a) Twin columns ───────────────────────── */

/** Monthly instalment in ₹ thousand. Everyone earns ₹50k, so debt load (%) is always twice this number. */
const INSTALMENTS = [4, 8, 10, 12, 14, 18];
const PEOPLE_IDS = ["A", "B", "C", "D", "E", "F"];
/** The applicant who breaks the link: ₹18k instalment, but only 10% of a large income. */
const ODD = { debt: 10, inst: 18 };

/** `share` is the part of the weight that sits on the debt column (0 to 1). */
const twinScore = (share: number, debt: number, inst: number) => 100 - share * debt - (1 - share) * 2 * inst;

export function TwinColumns() {
  const [pct, setPct] = useState(100);
  const [broken, setBroken] = useState(false);
  const share = pct / 100;
  const meanDebt = mean(INSTALMENTS.map((i) => 2 * i));
  const meanInst = mean(INSTALMENTS);
  const debtImportance = mean(INSTALMENTS.map((i) => Math.abs(share * (2 * i - meanDebt))));
  const instImportance = mean(INSTALMENTS.map((i) => Math.abs((1 - share) * 2 * (i - meanInst))));
  const top = mean(INSTALMENTS.map((i) => Math.abs(2 * i - meanDebt)));
  const bars = [
    { name: "Debt load (%)", value: debtImportance, color: C.orange },
    { name: "Instalment (₹k)", value: instImportance, color: C.blue },
  ];
  const oddScore = twinScore(share, ODD.debt, ODD.inst);

  return (
    <Figure
      title="Same answers, different story"
      caption="Move the slider. Watch the six scores (they stay still) and the two bars (they trade places). Then add the odd applicant."
      controls={
        <>
          <Slider label="Weight on debt load" value={pct} onChange={setPct} min={0} max={100} step={5} format={(v) => `${v}% debt, ${100 - v}% instalment`} />
          <Toggle label="Add an applicant who breaks the link" checked={broken} onChange={setBroken} />
        </>
      }
    >
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {INSTALMENTS.map((inst, i) => (
          <div key={inst} className="rounded-lg border border-zinc-200 p-2 text-center dark:border-zinc-800">
            <div className="text-xs text-zinc-500">
              {PEOPLE_IDS[i]}: {2 * inst}% · ₹{inst}k
            </div>
            <div className="text-xl font-semibold tabular-nums">{fmt(twinScore(share, 2 * inst, inst), 1)}</div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm font-medium">How much each column seems to matter (average push, in score points)</p>
      <div className="mt-2 space-y-2">
        {bars.map((b) => (
          <div key={b.name} className="flex items-center gap-2 text-sm">
            <span className="w-28 shrink-0">{b.name}</span>
            <span className="h-4 flex-1 rounded bg-zinc-100 dark:bg-zinc-800">
              <span className="block h-4 rounded" style={{ width: `${((b.value / top) * 100).toFixed(2)}%`, backgroundColor: b.color }} />
            </span>
            <span className="w-10 text-right tabular-nums">{fmt(b.value, 1)}</span>
          </div>
        ))}
      </div>

      {broken && (
        <div className="mt-4 rounded-lg border-2 border-dashed border-zinc-300 p-3 text-sm dark:border-zinc-700">
          <p>
            New applicant G earns ₹180k, so a ₹18k instalment is only 10% debt load. The same model now gives G a score of{" "}
            <strong className="text-lg tabular-nums">{fmt(oddScore, 1)}</strong>.
          </p>
          <p className="mt-1 text-zinc-500">All weight on debt: 90. Half and half: 77. All weight on instalment: 64.</p>
        </div>
      )}

      <Narration>
        {broken
          ? "The twins have split up. Now the choice of weights changes the answer a lot, although the old data could not tell the models apart."
          : "For all six applicants the two columns say the same thing, so every slider position gives the same scores. Only the story changes."}
      </Narration>
    </Figure>
  );
}

/* ───────────────────────── (b) Fooling the explainer ───────────────────────── */

type Row = { income: number; debt: number; groupA: boolean; light: boolean };

/** The middle of the band in which real people live: higher income goes with a lower debt load. */
const bandMid = (income: number) => 58 - 0.4 * income;
const onBand = (r: Row) => Math.abs(r.debt - bandMid(r.income)) <= 7;
/** The wrapped model: unfair on rows that look real, innocent on rows that look made up. */
const wrapped = (r: Row) => (onBand(r) ? r.groupA : r.light);

function realRow(rng: () => number): Row {
  const income = 17 + rng() * 101;
  return { income, debt: bandMid(income) + (rng() - 0.5) * 12, groupA: rng() < 0.5, light: rng() < 0.5 };
}

function anywhereRow(rng: () => number): Row {
  return { income: 15 + rng() * 105, debt: rng() * 70, groupA: rng() < 0.5, light: rng() < 0.5 };
}

const REAL_PEOPLE: Row[] = (() => {
  const rng = mulberry32(5);
  return Array.from({ length: 60 }, () => realRow(rng));
})();

function explain(seed: number, realistic: boolean) {
  const rng = mulberry32(seed);
  const make = () => (realistic ? realRow(rng) : anywhereRow(rng));
  const rows = Array.from({ length: 200 }, make);
  // Change one column and count how often the answer changes.
  const changes = (change: (r: Row) => Row) => mean(rows.map((r) => (wrapped(r) !== wrapped(change(r)) ? 1 : 0)));
  const group = changes((r) => ({ ...r, groupA: !r.groupA }));
  const theme = changes((r) => ({ ...r, light: !r.light }));
  const money = changes((r) => {
    const other = make();
    return { ...r, income: other.income, debt: other.debt };
  });
  return { rows, group, theme, money, off: mean(rows.map((r) => (onBand(r) ? 0 : 1))) };
}

export function FoolTheExplainer() {
  const [seed, setSeed] = useState(0);
  const [realistic, setRealistic] = useState(false);
  const result = useMemo(() => (seed === 0 ? null : explain(seed, realistic)), [seed, realistic]);
  const bars = result
    ? [
        { name: "Group (A or B)", value: result.group, color: C.red },
        { name: "App theme", value: result.theme, color: C.green },
        { name: "Income and debt", value: result.money, color: C.violet },
      ]
    : [];

  return (
    <Figure
      title="A model that behaves well only when the explainer is asking"
      caption="Filled dots are real people (red: group A, blue: group B). Press Explain and look where the small grey made-up rows land."
      controls={
        <>
          <Button onClick={() => setSeed((s) => s + 1)}>{seed === 0 ? "Explain" : "Explain again"}</Button>
          <Toggle label="Ask only about realistic rows" checked={realistic} onChange={setRealistic} />
        </>
      }
    >
      <Plot x={[15, 120]} y={[0, 70]} xLabel="income (₹k a month)" yLabel="debt load (%)" ariaLabel="Income against debt load. Real people lie in a narrow falling band; made-up rows are scattered.">
        {(s) => (
          <>
            <Polyline
              s={s}
              closed
              fill="rgba(99, 102, 241, 0.14)"
              color="rgba(99, 102, 241, 0.5)"
              points={[
                [15, bandMid(15) + 7],
                [120, bandMid(120) + 7],
                [120, bandMid(120) - 7],
                [15, bandMid(15) - 7],
              ]}
            />
            {result?.rows.map((r, i) => <Dot key={i} s={s} x={r.income} y={r.debt} r={2} color={C.faint} />)}
            {REAL_PEOPLE.map((r, i) => (
              <Dot key={i} s={s} x={r.income} y={r.debt} r={4} color={r.groupA ? C.red : C.blue} />
            ))}
            <Label s={s} x={70} y={46}>
              real people live in the band
            </Label>
          </>
        )}
      </Plot>

      {result ? (
        <>
          <p className="mt-3 text-sm font-medium">What the explainer reports: how often changing this column changes the answer</p>
          <div className="mt-2 space-y-2">
            {bars.map((b) => (
              <div key={b.name} className="flex items-center gap-2 text-sm">
                <span className="w-28 shrink-0">{b.name}</span>
                <span className="h-4 flex-1 rounded bg-zinc-100 dark:bg-zinc-800">
                  <span className="block h-4 rounded" style={{ width: `${(b.value * 100).toFixed(2)}%`, backgroundColor: b.color }} />
                </span>
                <span className="w-10 text-right tabular-nums">{Math.round(b.value * 100)}%</span>
              </div>
            ))}
          </div>
          <Readouts cols={2}>
            <Readout label="Made-up rows off the band" value={`${Math.round(result.off * 100)}%`} />
            <Readout label="Real people judged by group" value="100%" />
          </Readouts>
        </>
      ) : null}

      <Narration>
        {!result
          ? "Inside the band, this model approves group A and refuses group B. Outside the band, it approves people who use the light app theme. Press Explain."
          : realistic
            ? "Every question now looks like a real person, so the model cannot tell it is being checked. The group column is exposed."
            : "Most made-up rows fall off the band. There the model uses the app theme, so the report blames the theme. Real people are still judged by group."}
      </Narration>
    </Figure>
  );
}

/* ───────────────────────── (c) Deletion test ───────────────────────── */

const permutations = <T,>(items: T[]): T[][] =>
  items.length < 2 ? [items] : items.flatMap((first, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [first, ...rest]));

const ORDERS = permutations<FeatureKey>(KEYS);

/** The model's answer (in %) as facts are replaced, one after another, by other applicants' values. */
function removalPath(a: Applicant, order: FeatureKey[]): number[] {
  return [chance(a), ...order.map((_, i) => teamValue(a, order.slice(i + 1)))].map((v) => v * 100);
}

/** Average distance from the average answer after 1, 2 and 3 facts are gone. Smaller means the answer got there faster. */
const gapLeft = (path: number[], base: number) => mean([1, 2, 3].map((i) => Math.abs(path[i] - base)));

export function DeletionTest() {
  const [name, setName] = useState("Asha");
  const [shuffleAt, setShuffleAt] = useState(9);
  const person = PEOPLE.find((p) => p.name === name) ?? PEOPLE[0];
  const data = useMemo(() => {
    const exact = shapley(person.a);
    const base = exact.base * 100;
    const big = [...KEYS].sort((a, b) => Math.abs(exact.values[b]) - Math.abs(exact.values[a]));
    const paths = ORDERS.map((order) => removalPath(person.a, order));
    return { base, big, paths, average: mean(paths.map((p) => gapLeft(p, base))) };
  }, [person]);

  const random = ORDERS[shuffleAt % ORDERS.length];
  const lines = [
    { id: "big", label: "Biggest reason first", order: data.big, color: C.green },
    { id: "rand", label: "A random order", order: random, color: C.faint },
    { id: "small", label: "Smallest reason first", order: [...data.big].reverse(), color: C.red },
  ].map((l) => ({ ...l, path: removalPath(person.a, l.order) }));

  return (
    <Figure
      title="The deletion test"
      caption="Start at the person's own chance. Each step hides one more fact. A good explanation's order (green) should reach the dashed average line soonest."
      controls={
        <>
          <Segmented label="Person" value={name} onChange={setName} options={PEOPLE.map((p) => ({ value: p.name, label: p.name }))} />
          <Button variant="secondary" onClick={() => setShuffleAt((v) => v + 7)}>
            Another random order
          </Button>
        </>
      }
    >
      <Plot x={[0, 4]} y={[0, 100]} xTicks={[0, 1, 2, 3, 4]} xLabel="facts hidden" yLabel="chance (%)" ariaLabel={`Chance for ${name} as facts are hidden in three different orders`}>
        {(s) => (
          <>
            <HLine s={s} y={data.base} dash="6 4" color={C.muted} />
            {lines.map((l) => (
              <Polyline key={l.id} s={s} color={l.color} points={l.path.map((v, i): [number, number] => [i, v])} />
            ))}
            {lines.flatMap((l) => l.path.map((v, i) => <Dot key={`${l.id}${i}`} s={s} x={i} y={v} r={4} color={l.color} />))}
          </>
        )}
      </Plot>

      <div className="mt-3 space-y-1 text-sm">
        {lines.map((l) => (
          <p key={l.id}>
            <span className="mr-2 inline-block h-2 w-4 rounded align-middle" style={{ backgroundColor: l.color }} />
            <strong>{l.label}:</strong> {l.order.map((k) => FEATURE[k].label).join(" → ")}
          </p>
        ))}
      </div>

      <Readouts cols={4}>
        <Readout label="Gap left, biggest first" value={fmt(gapLeft(lines[0].path, data.base), 1)} color={C.green} />
        <Readout label="This random order" value={fmt(gapLeft(lines[1].path, data.base), 1)} />
        <Readout label="All 24 orders, average" value={fmt(data.average, 1)} />
        <Readout label="Smallest first" value={fmt(gapLeft(lines[2].path, data.base), 1)} color={C.red} />
      </Readouts>

      <Narration>
        {name}: the average answer is {fmt(data.base, 1)}%. “Gap left” is the distance from it, in percentage points, averaged over steps 1 to 3. The
        explanation&apos;s order leaves {fmt(gapLeft(lines[0].path, data.base), 1)}; a random order leaves {fmt(data.average, 1)} on average.
        {name === "Ravi" ? " Ravi's four reasons are close in size, so the order matters little." : " The bigger this difference, the better the explanation passed."}
      </Narration>
    </Figure>
  );
}

/* ───────────────────────── (d) Which method ───────────────────────── */

type Goal = "overall" | "direction" | "person" | "change" | "photo" | "llm";
type Who = "customer" | "officer" | "builder" | "auditor";

const METHODS: { goal: Goal; want: string; use: string; why: string }[] = [
  { goal: "overall", want: "Which columns matter?", use: "Permutation importance", why: "It shuffles one column and measures how much the model gets worse." },
  { goal: "direction", want: "Which way do they push?", use: "PDP, ICE or ALE", why: "They draw the model's answer as one input changes." },
  { goal: "person", want: "Why this person?", use: "SHAP or LIME", why: "They share one answer out among that person's inputs." },
  { goal: "change", want: "What would change it?", use: "Counterfactuals", why: "They find a small change that flips the decision." },
  { goal: "photo", want: "Where did it look?", use: "Grad-CAM, saliency", why: "They paint the pixels that moved the answer." },
  { goal: "llm", want: "What is inside an LLM?", use: "Probes, patching, sparse autoencoders", why: "They read, swap and untangle the numbers inside the network." },
];

const WHO: Record<Who, string> = {
  customer: "Say it in one or two plain reasons, and only offer changes the person can really make.",
  officer: "Show the main reasons and how sure they are, so the officer can disagree.",
  builder: "Use several methods and run every test. You are hunting for leaks and shortcuts.",
  auditor: "Also compare outcomes between groups. An explanation alone cannot show that a model is fair.",
};

export function WhichMethod() {
  const [who, setWho] = useState<Who>("customer");
  const [goal, setGoal] = useState<Goal>("person");
  const chosen = METHODS.find((m) => m.goal === goal) ?? METHODS[0];

  return (
    <Figure
      title="Pick a method"
      caption="Choose who is asking, then tap what they want to know. The matching method lights up."
      controls={
        <Segmented
          label="Who is asking?"
          value={who}
          onChange={setWho}
          options={[
            { value: "customer", label: "Customer" },
            { value: "officer", label: "Officer" },
            { value: "builder", label: "Builder" },
            { value: "auditor", label: "Auditor" },
          ]}
        />
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {METHODS.map((m) => {
          const on = m.goal === goal;
          return (
            <button
              key={m.goal}
              type="button"
              onClick={() => setGoal(m.goal)}
              aria-pressed={on}
              className={
                on
                  ? "rounded-lg border-2 border-indigo-500 bg-indigo-50 p-3 text-left dark:bg-indigo-950"
                  : "rounded-lg border-2 border-zinc-200 p-3 text-left opacity-60 dark:border-zinc-800"
              }
            >
              <span className="block text-sm">{m.want}</span>
              <span className="block font-semibold">{on ? m.use : "Tap to see"}</span>
            </button>
          );
        })}
      </div>
      <Narration>
        <strong>{chosen.use}.</strong> {chosen.why} {WHO[who]}
      </Narration>
    </Figure>
  );
}
