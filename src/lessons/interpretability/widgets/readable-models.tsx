"use client";

import { useState } from "react";
import { C } from "@/components/viz/colors";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Dot, FnPath, HLine, Plot, VLine } from "@/components/viz/plot";
import { lstsq, solve } from "@/lib/linalg";
import { mean, sigmoid, std } from "@/lib/stats";
import { APPLICANTS, ASHA, FEATURE, FEATURES, KEYS, PEOPLE, REPAID, accuracy, approved, chance, score, type Applicant, type FeatureKey } from "../loan-model";

const percent = (p: number) => `${(p * 100).toFixed(1)}%`;
const signed = (v: number, digits = 2) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;
const verdict = (yes: boolean) => (yes ? "approve" : "refuse");

const PERSON_OPTIONS = PEOPLE.map((p) => ({ value: p.name, label: p.name }));
const personByName = (name: string): Applicant => (PEOPLE.find((p) => p.name === name) ?? PEOPLE[0]).a;
/** The name of the person these four facts belong to, or "" after a slider has moved. */
const whoIs = (a: Applicant): string => PEOPLE.find((p) => KEYS.every((k) => p.a[k] === a[k]))?.name ?? "";

const agreement = (says: (a: Applicant) => boolean): number => APPLICANTS.filter((a) => says(a) === approved(a)).length;
const rightShare = (says: (a: Applicant) => boolean): number => APPLICANTS.filter((a, i) => says(a) === REPAID[i]).length / APPLICANTS.length;

function FactSliders({ a, onChange }: { a: Applicant; onChange: (a: Applicant) => void }) {
  return (
    <>
      {FEATURES.map((f) => (
        <Slider key={f.key} label={f.label} value={a[f.key]} min={f.min} max={f.max} step={f.step} format={f.format} onChange={(v) => onChange({ ...a, [f.key]: v })} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ points card */

const START = 50;
const PASS = 50;

type Rule = { key: FeatureKey; text: string; points: (a: Applicant) => number; lit: (a: Applicant) => boolean };

const RULES: Rule[] = [
  { key: "income", text: "Income ₹35k to ₹59k: +10", points: () => 10, lit: (a) => a.income >= 35 && a.income < 60 },
  { key: "income", text: "Income ₹60k or more: +25", points: () => 25, lit: (a) => a.income >= 60 },
  { key: "history", text: "History 4 to 7 years: +15", points: () => 15, lit: (a) => a.history >= 4 && a.history < 8 },
  { key: "history", text: "History 8 years or more: +30", points: () => 30, lit: (a) => a.history >= 8 },
  { key: "debt", text: "Debt load over 40%: −30", points: () => -30, lit: (a) => a.debt > 40 },
  { key: "late", text: "Each late payment: −15", points: (a) => -15 * a.late, lit: (a) => a.late > 0 },
];

const cardTotal = (a: Applicant): number => START + RULES.reduce((s, r) => s + (r.lit(a) ? r.points(a) : 0), 0);
const cardSays = (a: Applicant): boolean => cardTotal(a) >= PASS;

const CARD_AGREES = agreement(cardSays);
const CARD_RIGHT = rightShare(cardSays);
const BOX_RIGHT = accuracy(APPLICANTS, REPAID);

// The lowest and highest totals the card can give.
const LOW = START - 30 - 15 * FEATURE.late.max;
const HIGH = START + 25 + 30;
const along = (v: number) => `${(((v - LOW) / (HIGH - LOW)) * 100).toFixed(2)}%`;

export function PointsCard() {
  const [a, setA] = useState<Applicant>(ASHA);
  const total = cardTotal(a);
  const yes = cardSays(a);
  const box = approved(a);
  return (
    <Figure
      title="The points card next to the black box"
      layout="side"
      controls={
        <>
          <Segmented label="Person" options={PERSON_OPTIONS} value={whoIs(a)} onChange={(name: string) => setA(personByName(name))} />
          <FactSliders a={a} onChange={setA} />
        </>
      }
      caption={`Over all ${APPLICANTS.length} made-up applicants, card and black box give the same answer for ${CARD_AGREES} (${percent(CARD_AGREES / APPLICANTS.length)}). Checked against who really repaid, the card is right for ${percent(CARD_RIGHT)} and the black box for ${percent(BOX_RIGHT)}.`}
    >
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between gap-3 rounded-md border border-zinc-300 px-3 py-1.5 dark:border-zinc-700">
          <span>Everyone starts with</span>
          <span className="font-mono">{START}</span>
        </div>
        {RULES.map((r) => {
          const lit = r.lit(a);
          return (
            <div
              key={r.text}
              className={`flex justify-between gap-3 rounded-md border px-3 py-1.5 ${lit ? "border-2 font-semibold" : "border-zinc-200 opacity-45 dark:border-zinc-800"}`}
              style={lit ? { borderColor: FEATURE[r.key].color } : undefined}
            >
              <span>{r.text}</span>
              <span className="font-mono">{lit ? signed(r.points(a), 0) : "0"}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4">
        <div className="relative h-5 rounded-full bg-zinc-200 dark:bg-zinc-800" role="img" aria-label={`Total ${total} points, pass mark ${PASS}`}>
          <div className="h-5 rounded-full" style={{ width: along(total), backgroundColor: yes ? C.green : C.red }} />
          <div className="absolute -top-1 h-7 w-0.5 bg-zinc-900 dark:bg-zinc-100" style={{ left: along(PASS) }} />
        </div>
        <p className="mt-1 text-center text-xs text-zinc-500">The black mark is the pass mark: {PASS} points.</p>
      </div>
      <Readouts cols={3}>
        <Readout label="Card total" value={String(total)} />
        <Readout label="Card says" value={verdict(yes)} color={yes ? C.green : C.red} />
        <Readout label="Black box says" value={verdict(box)} color={box ? C.green : C.red} sub={`${percent(chance(a))} chance of repaying`} />
      </Readouts>
      <Narration>
        {yes === box
          ? "The two agree here. The card can show you why, line by line."
          : "The two disagree here. The card's lit lines explain the card's answer, not the black box's."}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ unit trap */

const MEANS = KEYS.map((k) => mean(APPLICANTS.map((a) => a[k])));
const SPREADS = KEYS.map((k) => std(APPLICANTS.map((a) => a[k])));

/** Logistic regression on standardized inputs, fitted by Newton's method. Returns [intercept, ...weights]. */
function fitLogistic(rows: number[][], y: number[]): number[] {
  let w: number[] = rows[0].map(() => 0);
  for (let step = 0; step < 12; step++) {
    const gradient: number[] = w.map(() => 0);
    const curve: number[][] = w.map(() => w.map(() => 0));
    rows.forEach((x, i) => {
      const p = sigmoid(x.reduce((s, v, j) => s + v * w[j], 0));
      x.forEach((v, j) => {
        gradient[j] += (y[i] - p) * v;
        x.forEach((u, k) => {
          curve[j][k] += p * (1 - p) * v * u;
        });
      });
    });
    const move = solve(curve, gradient) ?? [];
    w = w.map((v, j) => v + (move[j] ?? 0));
  }
  return w;
}

const STD_W = fitLogistic(
  APPLICANTS.map((a) => [1, ...KEYS.map((k, j) => (a[k] - MEANS[j]) / SPREADS[j])]),
  REPAID.map((r) => (r ? 1 : 0)),
);

type Unit = "rupee" | "thousand" | "lakh";
/** How many of this unit make ₹1,000. */
const PER_THOUSAND: Record<Unit, number> = { rupee: 1000, thousand: 1, lakh: 0.01 };
const UNIT_NAME: Record<Unit, string> = { rupee: "₹", thousand: "₹ thousand", lakh: "₹ lakh" };

/** The same fitted model, rewritten for inputs in their own units. */
function rawModel(unit: Unit) {
  const k = PER_THOUSAND[unit];
  const weights = KEYS.map((key, j) => STD_W[j + 1] / (SPREADS[j] * (key === "income" ? k : 1)));
  const intercept = STD_W[0] - KEYS.reduce((s, _, j) => s + (STD_W[j + 1] * MEANS[j]) / SPREADS[j], 0);
  const inUnit = (a: Applicant) => KEYS.map((key) => (key === "income" ? a[key] * k : a[key]));
  const predict = (a: Applicant) => sigmoid(intercept + inUnit(a).reduce((s, v, j) => s + v * weights[j], 0));
  return { weights, intercept, inUnit, predict };
}

const plain = (v: number) => `${v < 0 ? "−" : "+"}${Number(Math.abs(v).toPrecision(3))}`;

export function UnitTrap() {
  const [unit, setUnit] = useState<Unit>("thousand");
  const [standard, setStandard] = useState(false);
  const model = rawModel(unit);
  const shown = standard ? STD_W.slice(1) : model.weights;
  const biggest = Math.max(...shown.map(Math.abs));
  const order = KEYS.map((_, j) => j).sort((i, j) => Math.abs(shown[j]) - Math.abs(shown[i]));
  const ashaValues = model.inUnit(ASHA);
  return (
    <Figure
      title="Change the unit, watch the weight"
      controls={
        <>
          <Segmented
            label="Write income in"
            options={[
              { value: "rupee", label: "₹" },
              { value: "thousand", label: "₹ thousand" },
              { value: "lakh", label: "₹ lakh" },
            ]}
            value={unit}
            onChange={(v: string) => setUnit(v as Unit)}
          />
          <Toggle label="Show standardized weights" checked={standard} onChange={setStandard} />
        </>
      }
      caption="A logistic regression fitted in your browser to the 240 applicants and who repaid. Bars are sorted by size; only their length is compared. A blue bar pushes towards repaying, a red bar pushes against."
    >
      <div className="space-y-2">
        {order.map((j) => {
          const key = KEYS[j];
          return (
            <div key={key} className="text-sm">
              <div className="flex justify-between gap-3">
                <span style={{ color: FEATURE[key].color }} className="font-semibold">
                  {FEATURE[key].label}
                  {key === "income" && !standard ? ` (per ${UNIT_NAME[unit]})` : ""}
                </span>
                <span className="font-mono">{plain(shown[j])}</span>
              </div>
              <div className="h-3 rounded bg-zinc-100 dark:bg-zinc-800">
                <div className="h-3 rounded" style={{ width: `${((Math.abs(shown[j]) / biggest) * 100).toFixed(2)}%`, backgroundColor: shown[j] >= 0 ? C.blue : C.red }} />
              </div>
            </div>
          );
        })}
      </div>
      <Readouts cols={3}>
        {PEOPLE.map((p) => (
          <Readout key={p.name} label={`${p.name}'s chance`} value={percent(model.predict(p.a))} sub="same in every unit" />
        ))}
      </Readouts>
      <Narration>
        {standard
          ? "Standardized: each weight is for one typical spread (standard deviation) of its input. History and debt load are almost tied, and the unit of income no longer matters."
          : `Asha's income term is ${plain(model.weights[0])} × ${Number(ashaValues[0].toPrecision(6)).toLocaleString("en-IN")} = ${signed(model.weights[0] * ashaValues[0])}. The product stays the same in every unit; the weight alone does not.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ GAM curves */

const KNOTS: Record<FeatureKey, number[]> = { income: [30, 45, 60, 80], debt: [25, 35, 40, 45, 55], history: [2, 4, 8, 12], late: [1, 2, 3] };
/** Straight pieces that can change slope at each knot. */
const pieces = (k: FeatureKey, v: number) => [v, ...KNOTS[k].map((t) => Math.max(0, v - t))];

/** An additive model (one curve per input) and a straight-line model, both fitted to the black box's score. */
function fitCurves() {
  const target = APPLICANTS.map(score);
  const fitted = lstsq(
    APPLICANTS.map((a) => [1, ...KEYS.flatMap((k) => pieces(k, a[k]))]),
    target,
  ) ?? [];
  const line = lstsq(
    APPLICANTS.map((a) => [1, ...KEYS.map((k) => a[k])]),
    target,
  ) ?? [];
  let at = 1;
  const curve = {} as Record<FeatureKey, (v: number) => number>;
  const straight = {} as Record<FeatureKey, (v: number) => number>;
  KEYS.forEach((k, j) => {
    const own = fitted.slice(at, at + KNOTS[k].length + 1);
    at += own.length;
    const raw = (v: number) => pieces(k, v).reduce((s, x, i) => s + x * own[i], 0);
    const middle = mean(APPLICANTS.map((a) => raw(a[k])));
    const average = MEANS[j];
    curve[k] = (v) => raw(v) - middle;
    straight[k] = (v) => line[j + 1] * (v - average);
  });
  // Both fits have an intercept, so both average out to the average target.
  const base = mean(target);
  const gam = (a: Applicant) => base + KEYS.reduce((s, k) => s + curve[k](a[k]), 0);
  const flat = (a: Applicant) => base + KEYS.reduce((s, k) => s + straight[k](a[k]), 0);
  return { curve, straight, base, gam, flat };
}

const GAM = fitCurves();
const GAM_AGREES = agreement((a) => GAM.gam(a) >= 0);
const LINE_AGREES = agreement((a) => GAM.flat(a) >= 0);

export function CurveReader() {
  const [key, setKey] = useState<FeatureKey>("debt");
  const [who, setWho] = useState("Asha");
  const [value, setValue] = useState(ASHA.debt);
  const f = FEATURE[key];
  const person = personByName(who);
  const moved: Applicant = { ...person, [key]: value };
  const push = GAM.curve[key](value);
  const choose = (k: FeatureKey, name: string) => {
    setKey(k);
    setWho(name);
    setValue(personByName(name)[k]);
  };
  return (
    <Figure
      title="One curve per input"
      controls={
        <>
          <Segmented label="Input" options={FEATURES.map((x) => ({ value: x.key, label: x.label }))} value={key} onChange={(v: string) => choose(v as FeatureKey, who)} />
          <Segmented label="Start from" options={PERSON_OPTIONS} value={who} onChange={(name: string) => choose(key, name)} />
          <Slider label={`Move ${who}'s ${f.label.toLowerCase()}`} value={value} min={f.min} max={f.max} step={f.step} format={f.format} onChange={setValue} />
        </>
      }
      caption={`Solid line: the curve of the additive model. Dashed line: what a straight-line model says. Over the 240 applicants the curves give the black box's answer for ${percent(GAM_AGREES / APPLICANTS.length)}, the straight lines for ${percent(LINE_AGREES / APPLICANTS.length)}.`}
    >
      <Plot x={[f.min, f.max]} y={[-4, 2]} ariaLabel={`How ${f.label.toLowerCase()} pushes the score up or down`} xLabel={f.label} yLabel="push on the score">
        {(s) => (
          <>
            <HLine s={s} y={0} />
            <FnPath s={s} f={GAM.straight[key]} color={C.muted} width={2} dash="6 5" />
            <FnPath s={s} f={GAM.curve[key]} color={f.color} width={3} />
            <VLine s={s} x={value} />
            <Dot s={s} x={value} y={push} r={6} color={f.color} />
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="Curve adds" value={signed(push)} color={f.color} sub={f.format(value)} />
        <Readout label="Straight line adds" value={signed(GAM.straight[key](value))} />
        <Readout label="Model's chance" value={percent(sigmoid(GAM.gam(moved)))} sub={`${who}, with this value`} />
      </Readouts>
      <Narration>
        {`Score = ${signed(GAM.base)} (start)${KEYS.map((k) => ` ${signed(GAM.curve[k](moved[k]))} (${FEATURE[k].label.toLowerCase()})`).join("")} = ${signed(GAM.gam(moved))}. Above 0 means approve.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ small tree */

type TreeNode = { n: number; repaid: number; split?: { key: FeatureKey; cut: number; low: TreeNode; high: TreeNode } };

/** Gini impurity: 0 when everyone in the group has the same outcome. */
const gini = (ids: number[]) => {
  const q = ids.filter((i) => REPAID[i]).length / ids.length;
  return 2 * q * (1 - q);
};

/** A small CART: at every box, try every question and keep the one that leaves the two groups least mixed. */
function grow(ids: number[], depth: number): TreeNode {
  const node: TreeNode = { n: ids.length, repaid: ids.filter((i) => REPAID[i]).length };
  if (depth === 0) return node;
  let best: { mixed: number; key: FeatureKey; cut: number; low: number[]; high: number[] } | null = null;
  for (const key of KEYS) {
    const values = Array.from(new Set(ids.map((i) => APPLICANTS[i][key]))).sort((x, y) => x - y);
    for (let t = 0; t + 1 < values.length; t++) {
      const cut = (values[t] + values[t + 1]) / 2;
      const low = ids.filter((i) => APPLICANTS[i][key] <= cut);
      const high = ids.filter((i) => APPLICANTS[i][key] > cut);
      if (low.length < 10 || high.length < 10) continue;
      const mixed = (low.length * gini(low) + high.length * gini(high)) / ids.length;
      if (!best || mixed < best.mixed - 1e-12) best = { mixed, key, cut, low, high };
    }
  }
  if (!best) return node;
  return { ...node, split: { key: best.key, cut: best.cut, low: grow(best.low, depth - 1), high: grow(best.high, depth - 1) } };
}

const ALL = APPLICANTS.map((_, i) => i);
const TREES: Record<string, TreeNode> = { "2": grow(ALL, 2), "3": grow(ALL, 3) };

/** The cut as a person would say it: all the facts are whole numbers. */
const ask = (key: FeatureKey, cut: number, low: boolean) => {
  const v = Math.floor(cut);
  const word = low ? "at most" : "more than";
  const amount = key === "income" ? `₹${v}k` : key === "debt" ? `${v}%` : key === "history" ? `${v} years` : `${v}`;
  return `${FEATURE[key].label.toLowerCase()} ${word} ${amount}`;
};

function walk(tree: TreeNode, a: Applicant) {
  const path: string[] = [];
  let node = tree;
  while (node.split) {
    const low: boolean = a[node.split.key] <= node.split.cut;
    path.push(ask(node.split.key, node.split.cut, low));
    node = low ? node.split.low : node.split.high;
  }
  return { leaf: node, path, yes: node.repaid * 2 >= node.n };
}

function TreeView({ node, a, onPath, label }: { node: TreeNode; a: Applicant; onPath: boolean; label: string }) {
  const yes = node.repaid * 2 >= node.n;
  const split = node.split;
  const goesLow = split ? a[split.key] <= split.cut : false;
  return (
    <div>
      <div
        className={`inline-block rounded-md border px-2 py-1 text-xs sm:text-sm ${onPath ? "border-2 font-semibold" : "border-zinc-200 opacity-50 dark:border-zinc-800"}`}
        style={onPath ? { borderColor: split ? C.blue : yes ? C.green : C.red } : undefined}
      >
        {label}
        {split ? "" : `: ${verdict(yes)} (${node.repaid} of ${node.n} repaid)`}
      </div>
      {split && (
        <div className="ml-2 mt-1 space-y-1 border-l border-zinc-300 pl-3 dark:border-zinc-700">
          <TreeView node={split.low} a={a} onPath={onPath && goesLow} label={ask(split.key, split.cut, true)} />
          <TreeView node={split.high} a={a} onPath={onPath && !goesLow} label={ask(split.key, split.cut, false)} />
        </div>
      )}
    </div>
  );
}

export function TreePath() {
  const [a, setA] = useState<Applicant>(ASHA);
  const [depth, setDepth] = useState("2");
  const tree = TREES[depth];
  const { leaf, path, yes } = walk(tree, a);
  const treeSays = (x: Applicant) => walk(tree, x).yes;
  return (
    <Figure
      title="Follow the questions"
      layout="side"
      controls={
        <>
          <Segmented label="Person" options={PERSON_OPTIONS} value={whoIs(a)} onChange={(name: string) => setA(personByName(name))} />
          <Segmented
            label="Questions in a row"
            options={[
              { value: "2", label: "2" },
              { value: "3", label: "3" },
            ]}
            value={depth}
            onChange={setDepth}
          />
          <FactSliders a={a} onChange={setA} />
        </>
      }
      caption={`Grown in your browser from the 240 applicants and who repaid. On those same people it is right for ${percent(rightShare(treeSays))} (black box: ${percent(BOX_RIGHT)}) and agrees with the black box for ${percent(agreement(treeSays) / APPLICANTS.length)}.`}
    >
      <TreeView node={tree} a={a} onPath label="Start: all applicants" />
      <Narration>
        {`The reason, as a sentence: “${verdict(yes)}, because ${path.join(", and ")}. Of ${leaf.n} past applicants like this, ${leaf.repaid} repaid.”`}
      </Narration>
    </Figure>
  );
}
