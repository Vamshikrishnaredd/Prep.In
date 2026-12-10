"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Slider, Toggle } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { mean, normalCdf, pearson, std, tCdf, variance } from "@/lib/stats";
import { mulberry32, newSeed, randn } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function fmtP(p: number): string {
  if (!Number.isFinite(p)) return "n/a";
  if (p < 0.001) return "< 0.001";
  return p.toFixed(3);
}

function welch(a: number[], b: number[]) {
  const na = a.length;
  const nb = b.length;
  const va = variance(a, 1);
  const vb = variance(b, 1);
  const se = Math.sqrt(va / na + vb / nb);
  const t = (mean(b) - mean(a)) / se;
  const df = (va / na + vb / nb) ** 2 / ((va / na) ** 2 / (na - 1) + (vb / nb) ** 2 / (nb - 1));
  const p = 2 * (1 - tCdf(Math.abs(t), df));
  return { se, t, df, p };
}

function pairedT(a: number[], b: number[]) {
  const d = a.map((v, i) => b[i] - v);
  const n = d.length;
  const se = std(d, 1) / Math.sqrt(n);
  const t = mean(d) / se;
  const p = 2 * (1 - tCdf(Math.abs(t), n - 1));
  return { se, t, df: n - 1, p };
}

/** Mann-Whitney U, normal approximation with tie and continuity correction (like scipy's asymptotic method). */
function mannWhitney(a: number[], b: number[]) {
  const n1 = a.length;
  const n2 = b.length;
  const N = n1 + n2;
  const all = [...a.map((v) => ({ v, g: 0 })), ...b.map((v) => ({ v, g: 1 }))].sort((x, y) => x.v - y.v);
  const ranks = new Array<number>(N).fill(0);
  let tieSum = 0;
  let i = 0;
  while (i < N) {
    let j = i;
    while (j + 1 < N && all[j + 1].v === all[i].v) j++;
    const r = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[k] = r;
    const t = j - i + 1;
    tieSum += t ** 3 - t;
    i = j + 1;
  }
  let r1 = 0;
  all.forEach((o, k) => {
    if (o.g === 0) r1 += ranks[k];
  });
  const u1 = r1 - (n1 * (n1 + 1)) / 2;
  const mu = (n1 * n2) / 2;
  const sigma = Math.sqrt(((n1 * n2) / 12) * (N + 1 - tieSum / (N * (N - 1))));
  const z = (Math.abs(u1 - mu) - 0.5) / sigma;
  const p = 2 * (1 - normalCdf(Math.max(z, 0)));
  return { u: Math.min(u1, n1 * n2 - u1), p: Math.min(1, p) };
}

/* ------------------------------------------------------------------ */
/* Figure 1: decision flowchart                                        */
/* ------------------------------------------------------------------ */

type Outcome = "cont" | "bin" | "cat" | "count";
type Groups = "one" | "two" | "many" | "rel";
type Design = "indep" | "paired";
type Shape = "ok" | "bad";

type Verdict = { name: string; assumptions: string[]; code: string; tip: string };

const OUTCOME_LABEL: Record<Outcome, string> = {
  cont: "Continuous",
  bin: "Binary",
  cat: "Categorical (3+ levels)",
  count: "Count / rate",
};
const GROUP_LABEL: Record<Groups, string> = {
  one: "1 sample vs a value",
  two: "2 groups",
  many: "3+ groups",
  rel: "Relationship of 2 variables",
};

function decide(o: Outcome, g: Groups, d: Design, s: Shape): Verdict {
  const ok = s === "ok";
  const indep = d === "indep";
  const iid = "Observations are independent of each other.";
  if (o === "cont") {
    if (g === "one") {
      return ok
        ? { name: "One-sample t-test", assumptions: [iid, "The sample mean is roughly normal: data near-normal, or n large enough for the CLT."], code: "stats.ttest_1samp(x, popmean=mu0)", tip: "Compares the sample mean to a fixed benchmark such as an SLA of 30 minutes." }
        : { name: "Wilcoxon signed-rank (vs a value)", assumptions: [iid, "x minus mu0 is symmetric around its median under H0.", "No need for normality."], code: "stats.wilcoxon(x - mu0)", tip: "Tests the median of a skewed variable against a benchmark." };
    }
    if (g === "rel") {
      return ok
        ? { name: "Pearson correlation test", assumptions: [iid, "Linear relationship, no dominating outliers.", "Roughly bivariate normal for the exact p-value."], code: "r, p = stats.pearsonr(x, y)", tip: "Equivalent to the t-test on the slope of a simple regression." }
        : { name: "Spearman rank correlation", assumptions: [iid, "Monotonic relationship (not necessarily linear).", "Robust to outliers and skew."], code: "rho, p = stats.spearmanr(x, y)", tip: "Pearson on the ranks. Use it for heavy tails or ordinal scores." };
    }
    if (g === "two") {
      if (indep) {
        return ok
          ? { name: "Welch two-sample t-test", assumptions: [iid + " Two separate groups.", "Group means roughly normal (n large or data near-normal).", "Equal variances NOT required."], code: "stats.ttest_ind(a, b, equal_var=False)", tip: "Make Welch your default. Student's pooled t only wins when variances are truly equal, and it can hurt when group sizes differ." }
          : { name: "Mann-Whitney U (Wilcoxon rank-sum)", assumptions: [iid + " Two separate groups.", "Compares whole distributions; reads as a median shift only if the shapes match.", "Handles outliers, skew and ordinal data."], code: 'stats.mannwhitneyu(a, b, alternative="two-sided")', tip: "Tests P(X > Y) = 0.5, not the difference in means." };
      }
      return ok
        ? { name: "Paired t-test", assumptions: ["Each unit is measured twice (or matched).", "The differences are roughly normal; the raw values need not be.", "Pairs are independent of each other."], code: "stats.ttest_rel(before, after)", tip: "Exactly a one-sample t-test on the differences, which removes between-subject variation." }
        : { name: "Wilcoxon signed-rank (paired)", assumptions: ["Each unit is measured twice (or matched).", "The differences are symmetric around their median under H0.", "No normality needed."], code: "stats.wilcoxon(before, after)", tip: "The non-parametric twin of the paired t-test. Zero differences are dropped." };
    }
    // many groups
    if (indep) {
      return ok
        ? { name: "One-way ANOVA", assumptions: [iid, "Residuals roughly normal in each group.", "Similar variances (use Welch ANOVA if not)."], code: "stats.f_oneway(a, b, c)", tip: "A significant F only says that some means differ. Follow up with Tukey HSD or corrected pairwise tests." }
        : { name: "Kruskal-Wallis H", assumptions: [iid, "Compares rank distributions across groups.", "Similar shapes if you want to read it as a median comparison."], code: "stats.kruskal(a, b, c)", tip: "Rank-based ANOVA. Follow up with Dunn's test plus a multiplicity correction." };
    }
    return ok
      ? { name: "Repeated-measures ANOVA", assumptions: ["Same units measured under every condition.", "Differences roughly normal; sphericity (or apply a Greenhouse-Geisser correction)."], code: "AnovaRM(df, 'y', 'subject', within=['cond']).fit()", tip: "statsmodels.stats.anova.AnovaRM. A mixed-effects model is the modern alternative." }
      : { name: "Friedman test", assumptions: ["Same units measured under every condition.", "Rank-based: no normality assumption."], code: "stats.friedmanchisquare(a, b, c)", tip: "The rank-based counterpart of repeated-measures ANOVA." };
  }
  if (o === "bin") {
    if (g === "one") {
      return ok
        ? { name: "One-proportion z-test", assumptions: [iid, "n*p0 and n*(1-p0) both at least 10 so the normal approximation holds."], code: "proportions_ztest(k, n, value=p0)", tip: "statsmodels.stats.proportion. For small n use the exact binomial test instead." }
        : { name: "Exact binomial test", assumptions: [iid, "No large-sample approximation: exact tail probabilities."], code: "stats.binomtest(k, n, p=p0)", tip: "Safe for any n; the confidence interval is Clopper-Pearson." };
    }
    if (g === "rel") {
      return ok
        ? { name: "Chi-square test of independence", assumptions: [iid, "Every expected cell count is at least 5.", "Counts, not percentages."], code: "stats.chi2_contingency(table)", tip: "Binary outcome against a binary or categorical predictor." }
        : { name: "Fisher's exact test", assumptions: [iid, "2x2 table; exact, so small expected counts are fine."], code: "stats.fisher_exact([[a, b], [c, d]])", tip: "Conditions on the margins. Also gives an odds ratio." };
    }
    if (g === "two") {
      if (indep) {
        return ok
          ? { name: "Two-proportion z-test", assumptions: [iid + " Two separate groups.", "Large counts: every expected cell at least 5.", "Pooled SE under H0."], code: "proportions_ztest([k1, k2], [n1, n2])", tip: "For a 2x2 table it equals the chi-square test (z squared = chi-square without continuity correction)." }
          : { name: "Fisher's exact test", assumptions: [iid + " Two separate groups.", "Exact: valid for tiny samples where an expected count is below 5."], code: "stats.fisher_exact([[a, b], [c, d]])", tip: "Reach for it in pilots and rare-event data." };
      }
      return { name: ok ? "McNemar test" : "McNemar test (exact)", assumptions: ["The same units are classified twice (yes/no before, yes/no after).", "Only the discordant pairs (b and c) carry information.", ok ? "Discordant pairs b + c at least about 25 for the chi-square version." : "Few discordant pairs: use the exact binomial version."], code: `mcnemar(table, exact=${ok ? "False" : "True"})`, tip: "statsmodels.stats.contingency_tables.mcnemar. Using a two-proportion z-test here is the classic mistake." };
    }
    if (indep) {
      return ok
        ? { name: "Chi-square test of independence (k x 2)", assumptions: [iid, "Expected counts at least 5 in every cell."], code: "stats.chi2_contingency(table)", tip: "Omnibus: tells you rates differ somewhere, not where." }
        : { name: "Exact / permutation test on the k x 2 table", assumptions: [iid, "Exact tests avoid the large-count approximation."], code: "# Fisher-Freeman-Halton (R: fisher.test) or merge sparse groups", tip: "scipy's fisher_exact is 2x2 only. Merge sparse levels, or use a Monte-Carlo permutation test." };
    }
    return { name: "Cochran's Q test", assumptions: ["Same units, binary outcome under 3+ conditions.", "Generalises McNemar to more than two conditions."], code: "cochrans_q(table)", tip: "statsmodels.stats.contingency_tables.cochrans_q." };
  }
  if (o === "cat") {
    if (g === "one") {
      return ok
        ? { name: "Chi-square goodness-of-fit", assumptions: [iid, "Expected count at least 5 per category."], code: "stats.chisquare(observed, f_exp=expected)", tip: "Is the die fair? Do the visits match the expected traffic mix?" }
        : { name: "Exact multinomial test (or merge categories)", assumptions: [iid, "Small expected counts break the chi-square approximation."], code: "# merge sparse categories, then stats.chisquare(...)", tip: "A Monte-Carlo p-value is the practical alternative." };
    }
    if (g === "two" && !indep) {
      return { name: "Stuart-Maxwell (marginal homogeneity)", assumptions: ["Same units classified twice into the same categories.", "Square table; generalises McNemar."], code: "SquareTable(table).homogeneity()", tip: "statsmodels.stats.contingency_tables.SquareTable." };
    }
    if (g === "many" && !indep) {
      return { name: "Model it (mixed-effects multinomial)", assumptions: ["Repeated categorical measures have no off-the-shelf classical test."], code: "# GEE / mixed model with a categorical outcome", tip: "In an interview, say: this needs a model that accounts for repeated measures." };
    }
    return ok
      ? { name: "Chi-square test of independence", assumptions: [iid, "Expected counts at least 5 in every cell.", "Counts, not percentages."], code: "stats.chi2_contingency(table)", tip: "Effect size: Cramer's V. A tiny p with a huge n can be a tiny effect." }
      : { name: "Exact / permutation test (Fisher-Freeman-Halton)", assumptions: [iid, "Valid when many expected counts are below 5."], code: "# R: fisher.test(table, simulate.p.value=TRUE) or merge levels", tip: "Or collapse rare categories until expected counts are at least 5." };
  }
  // count / rate outcomes
  if (g === "one") {
    return ok
      ? { name: "One-sample Poisson rate test (z)", assumptions: [iid, "Events arrive at a constant rate (Poisson).", "Expected count large enough for a normal approximation."], code: "z = (k - mu0) / sqrt(mu0)  # mu0 = rate0 * exposure", tip: "Variance equals the mean for Poisson data. Check for overdispersion." }
      : { name: "Exact Poisson test", assumptions: [iid, "Constant rate; exact tail probability, no approximation."], code: "stats.poisson.sf(k - 1, mu0)  # one-sided", tip: "Double the smaller tail for a two-sided p-value." };
  }
  if (g === "rel") {
    return ok
      ? { name: "Poisson regression", assumptions: [iid, "log(mean count) is linear in the predictors.", "Mean equals variance (else negative binomial)."], code: "sm.GLM(y, X, family=sm.families.Poisson()).fit()", tip: "Add log(exposure) as an offset when exposure varies." }
      : { name: "Spearman rank correlation", assumptions: [iid, "Monotonic relationship."], code: "stats.spearmanr(x, y)", tip: "A quick screen when counts are sparse and skewed." };
  }
  if (g === "two") {
    if (indep) {
      return ok
        ? { name: "Two-sample Poisson rate test (score)", assumptions: [iid, "Constant rates in each group.", "Compares rates per unit exposure (events / hours)."], code: 'test_poisson_2indep(k1, t1, k2, t2, method="score")', tip: "statsmodels.stats.rates. Exposure (time, users) must be included." }
        : { name: "Exact two-sample Poisson test", assumptions: [iid, "Constant rates; exact conditional test."], code: "stats.poisson_means_test(k1, n1, k2, n2)", tip: "Available in SciPy 1.10+. Equivalent to a binomial test on the split of events." };
    }
    return ok
      ? { name: "Paired t-test on counts", assumptions: ["Same units measured twice.", "Counts large (mean above ~10) so differences look normal."], code: "stats.ttest_rel(before, after)", tip: "For small counts switch to Wilcoxon or a Poisson mixed model." }
      : { name: "Wilcoxon signed-rank (paired counts)", assumptions: ["Same units measured twice.", "Differences symmetric; many ties get a correction."], code: "stats.wilcoxon(before, after)", tip: "Counts produce many ties and zeros; the normal approximation handles them." };
  }
  if (indep) {
    return ok
      ? { name: "Poisson regression (rate ratios)", assumptions: [iid, "Constant rate within each group.", "Check overdispersion; use negative binomial if variance exceeds mean."], code: "sm.GLM(y, X, family=Poisson(), offset=np.log(exposure)).fit()", tip: "Test the group effect with a likelihood-ratio test." }
      : { name: "Kruskal-Wallis H", assumptions: [iid, "Rank-based, so sparse or skewed counts are fine."], code: "stats.kruskal(a, b, c)", tip: "Counts create ties; scipy corrects for them." };
  }
  return ok
    ? { name: "Poisson mixed model / GEE", assumptions: ["Same units under each condition; random effect or GEE captures the repeats."], code: "sm.GEE(y, X, groups=subject, family=Poisson()).fit()", tip: "Repeated counts need a model." }
    : { name: "Friedman test", assumptions: ["Same units under every condition.", "Rank-based."], code: "stats.friedmanchisquare(a, b, c)", tip: "Fine for sparse or skewed repeated counts." };
}

function Chip({ label, selected, disabled, onClick, sub }: { label: string; selected: boolean; disabled?: boolean; onClick: () => void; sub?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className="rounded-lg border px-3 py-1.5 text-left text-sm transition-colors disabled:cursor-not-allowed"
      style={{
        borderColor: selected ? C.blue : C.grid,
        backgroundColor: selected ? `${C.blue}26` : "transparent",
        opacity: disabled ? 0.35 : 1,
        fontWeight: selected ? 600 : 400,
      }}
    >
      {label}
      {sub ? <span className="block text-xs" style={{ color: C.muted }}>{sub}</span> : null}
    </button>
  );
}

function Stage({ n, title, children, dim }: { n: number; title: string; children: React.ReactNode; dim?: boolean }) {
  return (
    <div className="flex gap-3" style={{ opacity: dim ? 0.5 : 1 }}>
      <div className="flex flex-col items-center">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold" style={{ backgroundColor: C.blue, color: "#fff" }}>{n}</div>
        <div className="mt-1 w-px flex-1" style={{ backgroundColor: C.blue, opacity: 0.5 }} />
      </div>
      <div className="pb-3">
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide" style={{ color: C.muted }}>{title}</div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  );
}

export function TestFlowchart() {
  const [o, setO] = useState<Outcome>("cont");
  const [g, setG] = useState<Groups>("two");
  const [d, setD] = useState<Design>("indep");
  const [s, setS] = useState<Shape>("ok");

  const designRelevant = g === "two" || g === "many";
  const verdict = decide(o, g, d, s);
  const cont = o === "cont";
  const shapeOk = cont ? "Roughly normal, or n large (30+)" : o === "count" ? "Large counts (mean above ~10)" : "Large counts (expected cells 5+)";
  const shapeBad = cont ? "Skewed, outliers, ordinal or tiny n" : o === "count" ? "Sparse counts (mean below ~10)" : "Small counts (some expected cell below 5)";

  const pathParts = [OUTCOME_LABEL[o], GROUP_LABEL[g], ...(designRelevant ? [d === "indep" ? "Independent" : "Paired"] : []), s === "ok" ? (cont ? "Normal-ish" : "Large counts") : cont ? "Skewed / small n" : "Small counts"];

  return (
    <Figure
      title="The test chooser"
      caption="Answer the four questions top to bottom. The chosen path stays lit and the test, its assumptions and the scipy call update."
      tag="Interactive"
    >
      <div className="space-y-1">
        <Stage n={1} title="What type is the outcome?">
          {(Object.keys(OUTCOME_LABEL) as Outcome[]).map((k) => (
            <Chip key={k} label={OUTCOME_LABEL[k]} selected={o === k} onClick={() => setO(k)} sub={k === "cont" ? "time, revenue, score" : k === "bin" ? "converted yes/no" : k === "cat" ? "device, plan, country" : "tickets, clicks, crashes"} />
          ))}
        </Stage>
        <Stage n={2} title="How many groups or variables?">
          {(Object.keys(GROUP_LABEL) as Groups[]).map((k) => (
            <Chip key={k} label={GROUP_LABEL[k]} selected={g === k} onClick={() => setG(k)} />
          ))}
        </Stage>
        <Stage n={3} title={designRelevant ? "Same units in every group (paired), or different units?" : "Pairing (not applicable here)"} dim={!designRelevant}>
          <Chip label="Independent groups" sub="different people in each" selected={designRelevant && d === "indep"} disabled={!designRelevant} onClick={() => setD("indep")} />
          <Chip label="Paired / repeated" sub="same people measured again, or matched" selected={designRelevant && d === "paired"} disabled={!designRelevant} onClick={() => setD("paired")} />
        </Stage>
        <Stage n={4} title={cont ? "What does the data look like?" : "How big are the counts?"}>
          <Chip label={shapeOk} selected={s === "ok"} onClick={() => setS("ok")} />
          <Chip label={shapeBad} selected={s === "bad"} onClick={() => setS("bad")} />
        </Stage>
      </div>

      <div className="mt-2 rounded-xl border p-4" style={{ borderColor: C.green, backgroundColor: `${C.green}14` }}>
        <div className="mb-1 flex flex-wrap items-center gap-1 text-xs" style={{ color: C.muted }}>
          {pathParts.map((p, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 ? <span aria-hidden="true">&rarr;</span> : null}
              <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: `${C.blue}22` }}>{p}</span>
            </span>
          ))}
        </div>
        <div className="text-lg font-bold">{verdict.name}</div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {verdict.assumptions.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
        <pre className="mt-3 overflow-x-auto rounded-lg p-2.5 text-xs" style={{ backgroundColor: `${C.ink}12` }}><code>{verdict.code}</code></pre>
        <p className="mt-2 text-sm" style={{ color: C.muted }}>{verdict.tip}</p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: name that test quiz                                       */
/* ------------------------------------------------------------------ */

type Scenario = { text: string; options: string[]; answer: number; why: string };

const SCENARIOS: Scenario[] = [
  {
    text: "A checkout-button A/B test: 4,812 visitors saw the old button (11.2% purchased) and 4,790 saw the new one (12.1% purchased). Is the lift real?",
    options: ["Welch t-test", "Two-proportion z-test", "Paired t-test", "Kruskal-Wallis"],
    answer: 1,
    why: "Binary outcome, two independent groups, big counts: compare two proportions. (A Welch t-test on 0/1 data gives nearly the same answer, but the z-test is the one to name.)",
  },
  {
    text: "You measure weekly minutes spent in the app for the same 40 users, before and after a redesign. The differences look roughly symmetric and bell-shaped.",
    options: ["Welch t-test", "Mann-Whitney U", "Paired t-test", "Chi-square independence"],
    answer: 2,
    why: "Same users twice means paired. The paired t-test works on the 40 differences and discards between-user variation. Welch would throw that pairing away.",
  },
  {
    text: "Three pricing tiers; 200 customers each saw one tier. Order value is roughly normal in every tier. Does average order value differ across tiers?",
    options: ["Three Welch t-tests, no correction", "One-way ANOVA", "Chi-square independence", "Wilcoxon signed-rank"],
    answer: 1,
    why: "Continuous outcome, 3 independent groups: one-way ANOVA as the omnibus test. Running three t-tests inflates the false-positive rate (1 - 0.95^3 is about 14%).",
  },
  {
    text: "A survey asks which device people prefer (phone, laptop, tablet) and records their country (US, UK, India). Are device preference and country related?",
    options: ["Pearson correlation", "One-way ANOVA", "Chi-square independence", "Paired t-test"],
    answer: 2,
    why: "Two categorical variables summarised in a 3 x 3 table of counts: chi-square test of independence. No mean exists to compare, so t-tests and ANOVA are out.",
  },
  {
    text: "Revenue per user in two cohorts of 25 users each. A few whales spend 50x the median and the distribution is heavily right-skewed.",
    options: ["Welch t-test", "Mann-Whitney U", "Paired t-test", "Two-proportion z-test"],
    answer: 1,
    why: "Small n plus heavy tails: the mean is dominated by whales and the CLT has not kicked in. Mann-Whitney compares ranks and is robust. (A bootstrap on the mean or a log transform are also defensible.)",
  },
  {
    text: "A pilot: 3 of 12 users churned on plan A and 7 of 9 churned on plan B. Is churn different?",
    options: ["Two-proportion z-test", "Fisher's exact test", "Welch t-test", "McNemar test"],
    answer: 1,
    why: "Binary, two independent groups, but the counts are tiny (expected counts below 5), so the chi-square or z approximation is unreliable. Fisher's exact test is valid at any size.",
  },
  {
    text: "Server crashes: the old build crashed 9 times in 120 hours of running; the new build crashed 3 times in 100 hours. Did the crash rate drop?",
    options: ["Two-sample Poisson rate test", "Paired t-test", "Chi-square independence", "One-way ANOVA"],
    answer: 0,
    why: "The outcome is an event count over an exposure (hours). Compare rates, not raw counts, with a Poisson rate test (or an exact conditional binomial test).",
  },
  {
    text: "500 users are asked, before and after seeing an ad, whether they would click it (yes/no). You care whether the share of yes changed.",
    options: ["Two-proportion z-test", "Chi-square independence", "McNemar test", "Paired t-test"],
    answer: 2,
    why: "Binary outcome measured twice on the same users: paired binary data. McNemar looks only at the discordant pairs (yes to no vs no to yes). A two-proportion z-test would wrongly assume independence.",
  },
];

export function NameThatTest() {
  const [picks, setPicks] = useState<(number | null)[]>(() => SCENARIOS.map(() => null));
  const [idx, setIdx] = useState(0);
  const done = idx >= SCENARIOS.length;
  const score = picks.reduce<number>((acc, p, i) => acc + (p === SCENARIOS[i].answer ? 1 : 0), 0);
  const sc = SCENARIOS[Math.min(idx, SCENARIOS.length - 1)];
  const picked = picks[Math.min(idx, SCENARIOS.length - 1)];

  const choose = (k: number) => {
    if (picked !== null) return;
    setPicks((prev) => prev.map((v, i) => (i === idx ? k : v)));
  };

  return (
    <Figure
      title="Name that test"
      caption="Eight realistic scenarios. Commit to an answer first; the explanation appears after you pick."
      tag="Quiz"
    >
      {done ? (
        <div className="space-y-3 text-center">
          <div className="text-4xl font-bold" style={{ color: score >= 7 ? C.green : score >= 5 ? C.orange : C.red }}>{score} / {SCENARIOS.length}</div>
          <p className="text-sm">
            {score >= 7 ? "Interview ready. You pick tests from the data type and design, not from habit." : score >= 5 ? "Solid. Revisit the ones you missed with the chooser above." : "Run the chooser again: outcome type, groups, paired or not, then distribution."}
          </p>
          <div className="mx-auto flex max-w-md flex-wrap justify-center gap-1.5">
            {SCENARIOS.map((s2, i) => (
              <span key={i} className="rounded px-2 py-1 text-xs font-semibold" style={{ backgroundColor: picks[i] === s2.answer ? `${C.green}33` : `${C.red}33` }}>
                Q{i + 1} {picks[i] === s2.answer ? "correct" : "missed"}
              </span>
            ))}
          </div>
          <Button
            onClick={() => {
              setPicks(SCENARIOS.map(() => null));
              setIdx(0);
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs" style={{ color: C.muted }}>
            <span>Scenario {idx + 1} of {SCENARIOS.length}</span>
            <span>Score so far: {score}</span>
          </div>
          <p className="text-base">{sc.text}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {sc.options.map((opt, k) => {
              const isAnswer = picked !== null && k === sc.answer;
              const isWrongPick = picked === k && k !== sc.answer;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => choose(k)}
                  disabled={picked !== null}
                  className="rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-default"
                  style={{
                    borderColor: isAnswer ? C.green : isWrongPick ? C.red : C.grid,
                    backgroundColor: isAnswer ? `${C.green}26` : isWrongPick ? `${C.red}22` : "transparent",
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {picked !== null ? (
            <div className="rounded-lg border p-3 text-sm" style={{ borderColor: picked === sc.answer ? C.green : C.red }}>
              <strong>{picked === sc.answer ? "Correct. " : "Not quite. "}</strong>
              {sc.why}
              <div className="mt-2">
                <Button onClick={() => setIdx(idx + 1)}>{idx + 1 < SCENARIOS.length ? "Next scenario" : "See my score"}</Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: paired vs unpaired                                        */
/* ------------------------------------------------------------------ */

const MAX_N = 60;

export function PairedVsUnpaired() {
  const [seed, setSeed] = useState(7);
  const [n, setN] = useState(20);
  const [sdSubj, setSdSubj] = useState(12);
  const [effect, setEffect] = useState(3);
  const [lines, setLines] = useState(true);
  const NOISE = 4;

  const z = useMemo(() => {
    const rng = mulberry32(seed);
    const s: number[] = [];
    const ea: number[] = [];
    const eb: number[] = [];
    for (let i = 0; i < MAX_N; i++) {
      s.push(randn(rng));
      ea.push(randn(rng));
      eb.push(randn(rng));
    }
    return { s, ea, eb };
  }, [seed]);

  const stats = useMemo(() => {
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < n; i++) {
      a.push(50 + sdSubj * z.s[i] + NOISE * z.ea[i]);
      b.push(50 + effect + sdSubj * z.s[i] + NOISE * z.eb[i]);
    }
    return { a, b, w: welch(a, b), pt: pairedT(a, b), r: pearson(a, b) };
  }, [z, n, sdSubj, effect]);

  const W = 560;
  const H = 300;
  const all = [...stats.a, ...stats.b];
  const lo = Math.min(...all) - 4;
  const hi = Math.max(...all) + 4;
  const y = (v: number) => H - 30 - ((v - lo) / (hi - lo)) * (H - 60);
  const xa = 170;
  const xb = 390;

  return (
    <Figure
      title="Same data, two analyses"
      caption="Each line is one subject. When subjects differ a lot from each other, the unpaired test drowns in that between-subject noise, while the paired test cancels it."
      tag="Interactive"
      controls={
        <ControlGrid cols={2}>
          <Slider label="Between-subject spread (SD)" value={sdSubj} onChange={setSdSubj} min={0} max={25} step={1} hint="how different the subjects are" />
          <Slider label="True effect (after - before)" value={effect} onChange={setEffect} min={0} max={8} step={0.5} />
          <Slider label="Subjects n" value={n} onChange={setN} min={8} max={MAX_N} step={1} />
          <div className="flex items-end gap-3">
            <Toggle label="Show pairing lines" checked={lines} onChange={setLines} />
            <Button variant="secondary" size="sm" onClick={() => setSeed(newSeed())}>New sample</Button>
          </div>
        </ControlGrid>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Before and after values for each subject joined by lines">
        {lines
          ? stats.a.map((va, i) => (
              <line key={i} x1={xa} y1={y(va)} x2={xb} y2={y(stats.b[i])} stroke={stats.b[i] >= va ? C.blue : C.orange} strokeOpacity={0.45} strokeWidth={1.2} />
            ))
          : null}
        {stats.a.map((va, i) => (
          <circle key={`a${i}`} cx={xa + ((i * 7) % 9) - 4} cy={y(va)} r={3.2} fill={C.blue} fillOpacity={0.8} />
        ))}
        {stats.b.map((vb, i) => (
          <circle key={`b${i}`} cx={xb + ((i * 7) % 9) - 4} cy={y(vb)} r={3.2} fill={C.orange} fillOpacity={0.8} />
        ))}
        <line x1={xa - 30} x2={xa + 30} y1={y(mean(stats.a))} y2={y(mean(stats.a))} stroke={C.ink} strokeWidth={3} />
        <line x1={xb - 30} x2={xb + 30} y1={y(mean(stats.b))} y2={y(mean(stats.b))} stroke={C.ink} strokeWidth={3} />
        <text x={xa} y={H - 8} textAnchor="middle" fontSize={13} fill={C.muted}>Before (mean {mean(stats.a).toFixed(1)})</text>
        <text x={xb} y={H - 8} textAnchor="middle" fontSize={13} fill={C.muted}>After (mean {mean(stats.b).toFixed(1)})</text>
      </svg>
      <Readouts cols={4}>
        <Readout label="Correlation of before/after" value={stats.r.toFixed(2)} sub="high = pairing helps" />
        <Readout label="Unpaired SE (Welch)" value={stats.w.se.toFixed(2)} color={C.orange} />
        <Readout label="Paired SE" value={stats.pt.se.toFixed(2)} color={C.green} />
        <Readout label="SE shrinks by" value={`${(100 * (1 - stats.pt.se / stats.w.se)).toFixed(0)}%`} />
      </Readouts>
      <div className="mt-2" />
      <Readouts cols={4}>
        <Readout label="Welch t" value={stats.w.t.toFixed(2)} sub={`df = ${stats.w.df.toFixed(1)}`} color={C.orange} />
        <Readout label="Welch p" value={fmtP(stats.w.p)} color={C.orange} />
        <Readout label="Paired t" value={stats.pt.t.toFixed(2)} sub={`df = ${stats.pt.df}`} color={C.green} />
        <Readout label="Paired p" value={fmtP(stats.pt.p)} color={C.green} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: t-test vs Mann-Whitney with an outlier                    */
/* ------------------------------------------------------------------ */

const OUT_N = 20;

export function OutlierDemo() {
  const [seed, setSeed] = useState(11);
  const [shift, setShift] = useState(9);
  const [boost, setBoost] = useState(0);

  const z = useMemo(() => {
    const rng = mulberry32(seed);
    const za: number[] = [];
    const zb: number[] = [];
    for (let i = 0; i < OUT_N; i++) za.push(randn(rng));
    for (let i = 0; i < OUT_N; i++) zb.push(randn(rng));
    return { za, zb };
  }, [seed]);

  const res = useMemo(() => {
    const a = z.za.map((v) => 50 + 10 * v);
    const b = z.zb.map((v) => 50 + shift + 10 * v);
    let mi = 0;
    b.forEach((v, i) => {
      if (v > b[mi]) mi = i;
    });
    b[mi] += boost;
    return { a, b, mi, w: welch(a, b), u: mannWhitney(a, b) };
  }, [z, shift, boost]);

  const W = 560;
  const H = 190;
  const x = (v: number) => 20 + ((v - 10) / 170) * (W - 40);
  const jit = (i: number) => (((i * 37) % 11) - 5) * 3.2;

  return (
    <Figure
      title="One whale, two verdicts"
      caption="Push the single largest point in the orange group further out. The rank-based test only cares that it is the largest; the t-test sees its mean and variance explode."
      tag="Interactive"
      controls={
        <ControlGrid cols={2}>
          <Slider label="Outlier boost (added to the max point)" value={boost} onChange={setBoost} min={0} max={100} step={5} />
          <Slider label="True shift between groups" value={shift} onChange={setShift} min={0} max={20} step={1} />
          <div className="flex items-end">
            <Button variant="secondary" size="sm" onClick={() => setSeed(newSeed())}>New sample</Button>
          </div>
        </ControlGrid>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Dot strips for two groups with one adjustable outlier">
        {[20, 40, 60, 80, 100, 120, 140, 160].map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={20} y2={H - 28} stroke={C.grid} strokeWidth={1} />
            <text x={x(t)} y={H - 12} textAnchor="middle" fontSize={11} fill={C.muted}>{t}</text>
          </g>
        ))}
        {res.a.map((v, i) => (
          <circle key={`a${i}`} cx={x(v)} cy={58 + jit(i)} r={4} fill={C.blue} fillOpacity={0.8} />
        ))}
        {res.b.map((v, i) => (
          <circle key={`b${i}`} cx={x(v)} cy={125 + jit(i)} r={i === res.mi ? 6 : 4} fill={i === res.mi ? C.red : C.orange} fillOpacity={0.85} />
        ))}
        <line x1={x(mean(res.a))} x2={x(mean(res.a))} y1={34} y2={84} stroke={C.ink} strokeWidth={2.5} />
        <line x1={x(mean(res.b))} x2={x(mean(res.b))} y1={101} y2={151} stroke={C.ink} strokeWidth={2.5} />
        <text x={22} y={18} fontSize={12} fill={C.blue}>Group A</text>
        <text x={22} y={96} fontSize={12} fill={C.orange}>Group B (black bars are means)</text>
      </svg>
      <Readouts cols={4}>
        <Readout label="Mean difference" value={(mean(res.b) - mean(res.a)).toFixed(1)} />
        <Readout label="SD of B" value={std(res.b, 1).toFixed(1)} sub="inflated by the whale" />
        <Readout label="Welch t-test p" value={fmtP(res.w.p)} color={res.w.p < 0.05 ? C.green : C.red} sub={res.w.p < 0.05 ? "significant" : "not significant"} />
        <Readout label="Mann-Whitney p" value={fmtP(res.u.p)} color={res.u.p < 0.05 ? C.green : C.red} sub={res.u.p < 0.05 ? "significant" : "not significant"} />
      </Readouts>
    </Figure>
  );
}
