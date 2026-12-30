/**
 * The running example of the interpretability track: a small bank's loan model.
 *
 * It looks at four facts about an applicant and returns the chance (0 to 1) that the loan is repaid. The bank approves at
 * 50% or more. The "trained model" is a formula, so every figure can ask it thousands of questions live. All people are
 * made up. Pure functions and fixed seeds only: the server and the browser must get the same numbers.
 */

import { C } from "@/components/viz/colors";
import { bernoulli, mulberry32, poisson, randn } from "@/lib/rng";
import { clamp, mean, sigmoid } from "@/lib/stats";

export type FeatureKey = "income" | "debt" | "history" | "late";
export type Applicant = Record<FeatureKey, number>;

export type Feature = {
  key: FeatureKey;
  /** Short name for axes, bars and sliders. */
  label: string;
  /** One plain sentence. */
  meaning: string;
  min: number;
  max: number;
  step: number;
  /** The same colour for this feature in every lesson. */
  color: string;
  /** "₹42k a month", "44% of income", "5 years", "1 late payment". */
  format: (v: number) => string;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const FEATURES: Feature[] = [
  { key: "income", label: "Income", meaning: "Monthly income, in thousands of rupees", min: 15, max: 120, step: 1, color: C.blue, format: (v) => `₹${Math.round(v)}k a month` },
  { key: "debt", label: "Debt load", meaning: "Share of the income that already goes to other loans", min: 0, max: 70, step: 1, color: C.orange, format: (v) => `${Math.round(v)}% of income` },
  { key: "history", label: "Credit history", meaning: "Years since the first loan or card", min: 0, max: 20, step: 1, color: C.aqua, format: (v) => plural(Math.round(v), "year", "years") },
  { key: "late", label: "Late payments", meaning: "Payments missed in the last two years", min: 0, max: 6, step: 1, color: C.violet, format: (v) => plural(Math.round(v), "late payment", "late payments") },
];

export const KEYS: FeatureKey[] = FEATURES.map((f) => f.key);
export const FEATURE = Object.fromEntries(FEATURES.map((f) => [f.key, f])) as Record<FeatureKey, Feature>;

/**
 * The model's inner score (log-odds). What it has "learned":
 * income helps, but less and less; debt hurts sharply once it passes about 40%; history helps up to 8 years;
 * each late payment hurts, and hurts about twice as much when the history is short (an interaction).
 */
export const score = (a: Applicant): number => -0.4 + incomePart(a.income) + debtPart(a.debt) + recordPart(a.history, a.late);

const incomePart = (income: number) => 2.2 * (1 - Math.exp(-(income - 15) / 30));
const debtPart = (debt: number) => -2.4 * sigmoid((debt - 40) / 5);
const recordPart = (history: number, late: number) => (1.2 * Math.min(history, 8)) / 8 - 0.55 * Math.min(late, 4) * (1 + sigmoid(4 - history));

/** The model's answer: the chance that this applicant repays, between 0 and 1. */
export const chance = (a: Applicant): number => sigmoid(score(a));

export const APPROVE_AT = 0.5;
export const approved = (a: Applicant): boolean => chance(a) >= APPROVE_AT;

/** Three people who come back in every lesson. */
export const PEOPLE: { name: string; a: Applicant; story: string }[] = [
  { name: "Asha", a: { income: 42, debt: 44, history: 6, late: 1 }, story: "A steady income, but almost half of it already goes to other loans." },
  { name: "Ravi", a: { income: 90, debt: 20, history: 12, late: 0 }, story: "A high income, a long history and no late payments." },
  { name: "Meena", a: { income: 28, debt: 15, history: 1, late: 2 }, story: "Hardly any debt, but a short history with two late payments." },
];
export const ASHA = PEOPLE[0].a;
export const RAVI = PEOPLE[1].a;
export const MEENA = PEOPLE[2].a;

function makeApplicants(n: number, seed: number): Applicant[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const age = randn(rng); // older people tend to earn more and to have a longer history
    return {
      income: Math.round(clamp(Math.exp(3.75 + 0.18 * age + randn(rng, 0, 0.4)), 15, 120)),
      debt: Math.round(clamp(randn(rng, 33, 14), 0, 70)),
      history: Math.round(clamp(6.5 + 3.5 * age + randn(rng, 0, 2), 0, 20)),
      late: Math.min(poisson(rng, 0.9), 6),
    };
  });
}

/** 240 made-up past applicants, and whether each one repaid. */
export const APPLICANTS: Applicant[] = makeApplicants(240, 7);
export const REPAID: boolean[] = (() => {
  const rng = mulberry32(21);
  return APPLICANTS.map((a) => bernoulli(rng, chance(a)) === 1);
})();

/** Share of people for whom "chance ≥ 50%" matches what really happened. */
export const accuracy = (rows: Applicant[], repaid: boolean[]): number => mean(rows.map((a, i) => (approved(a) === repaid[i] ? 1 : 0)));

/** Average surprise at what really happened. Lower is better. */
export const logLoss = (rows: Applicant[], repaid: boolean[]): number =>
  mean(rows.map((a, i) => -Math.log(repaid[i] ? chance(a) : 1 - chance(a))));

export const averageChance = (rows: Applicant[]): number => mean(rows.map(chance));

/** Partial dependence: give everyone the same value of one feature, then average the model's answers. */
export const partialDependence = (key: FeatureKey, value: number, rows: Applicant[] = APPLICANTS): number =>
  mean(rows.map((r) => chance({ ...r, [key]: value })));

/**
 * What the model says on average when we only know some facts about a person: the known facts come from the person,
 * the rest from each background row in turn. This is the value of a "team" of features in the Shapley lessons.
 */
export const teamValue = (a: Applicant, known: FeatureKey[], rows: Applicant[] = APPLICANTS): number =>
  mean(
    rows.map((r) => {
      const mixed = { ...r };
      for (const k of known) mixed[k] = a[k];
      return chance(mixed);
    }),
  );

/**
 * Exact Shapley values for one person, from all 16 teams of the four features. They add up:
 * base + the four values = chance(a), where base is the average answer over `rows`.
 * Fast enough to explain every applicant at once (each team value equals `teamValue`, computed from the model's three parts).
 */
export function shapley(a: Applicant, rows: Applicant[] = APPLICANTS): { base: number; values: Record<FeatureKey, number>; chance: number } {
  const team = new Array<number>(16).fill(0); // bit j set = we know feature KEYS[j]
  const income = [0, incomePart(a.income)];
  const debt = [0, debtPart(a.debt)];
  for (const r of rows) {
    income[0] = incomePart(r.income);
    debt[0] = debtPart(r.debt);
    const record = [recordPart(r.history, r.late), recordPart(a.history, r.late), recordPart(r.history, a.late), recordPart(a.history, a.late)];
    for (let mask = 0; mask < 16; mask++) team[mask] += sigmoid(-0.4 + income[mask & 1] + debt[(mask >> 1) & 1] + record[mask >> 2]) / rows.length;
  }
  const weight = [1 / 4, 1 / 12, 1 / 12, 1 / 4]; // |S|! (4 − |S| − 1)! / 4! for a team S that the feature joins
  const values = {} as Record<FeatureKey, number>;
  KEYS.forEach((k, j) => {
    let v = 0;
    for (let mask = 0; mask < 16; mask++) {
      if (mask & (1 << j)) continue;
      const size = KEYS.filter((_, i) => mask & (1 << i)).length;
      v += weight[size] * (team[mask | (1 << j)] - team[mask]);
    }
    values[k] = v;
  });
  return { base: team[0], values, chance: chance(a) };
}
