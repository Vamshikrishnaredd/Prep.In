import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { NameThatTest, OutlierDemo, PairedVsUnpaired, TestFlowchart } from "./widgets/choosing-a-test";

export default function Lesson() {
  return (
    <>
      <Lead>
        Interviewers rarely ask you to compute a test by hand. They describe a situation and ask which test you would run and why. Four questions settle almost every case: what is the outcome, how many groups, are the groups the same units or different units, and does the data meet the test&apos;s assumptions?
      </Lead>

      <Section id="four-questions" title="Four questions pick the test" eyebrow="Basics">
        <p>
          Start with the <strong>outcome type</strong>: a continuous number (minutes, revenue), a binary flag (converted or not), a category (device), or a count (crashes per hour). Then count the groups, decide whether they are <strong>independent or paired</strong>, and last check whether the data are well-behaved enough for a <strong>parametric</strong> test (one that assumes a distribution, usually a normal one) or whether you want a rank-based one. Try it:
        </p>
        <TestFlowchart />
        <Callout kind="tip" title="Say the assumption out loud">
          In an interview, name the test and then one assumption you would check: &quot;Welch t-test, I would look at the histograms for heavy skew.&quot; That sentence is what separates recall from understanding.
        </Callout>
      </Section>

      <Section id="name-that-test" title="Now do it on messy, realistic cases" eyebrow="Practice">
        <p>Real prompts do not say &quot;continuous outcome, two independent groups&quot;. You have to translate. Pick the test for each scenario.</p>
        <NameThatTest />
        <QuickCheck
          question="You test whether average session length differs between iOS and Android users, with 5,000 users each. Session lengths are right-skewed. Which is the most defensible default?"
          options={[
            "Mann-Whitney U, because the data are not normal",
            "Welch t-test, because with n = 5,000 per group the sample means are approximately normal",
            "Paired t-test",
            "Chi-square test of independence",
          ]}
          answer={1}
          explanation="The t-test assumes the sampling distribution of the mean is roughly normal, not that the raw data are. With thousands of observations the CLT delivers that even for skewed data. Mann-Whitney answers a different question (stochastic dominance, not the mean difference). Pick the test that matches the quantity the business cares about."
        />
      </Section>

      <Section id="pairing" title="Pairing: same people, smaller noise" eyebrow="Core idea">
        <p>
          If the same subjects appear in both conditions, their values are positively correlated: a heavy user stays a heavy user. Treating them as two independent groups ignores that, and the huge between-subject spread swamps the effect. Pairing works on the differences, so each subject acts as their own control.
        </p>
        <Formula
          tex={String.raw`\operatorname{Var}(\bar X_B - \bar X_A) = \frac{\sigma_A^2 + \sigma_B^2 - 2\rho\,\sigma_A\sigma_B}{n}`}
          label="Standard error of the difference, with correlation"
          where={[
            [String.raw`\rho`, "correlation between a subject's two measurements"],
            [String.raw`n`, "number of pairs"],
          ]}
        >
          The unpaired test effectively sets <Tex>{String.raw`\rho = 0`}</Tex>. The higher the correlation, the more the cross term shrinks the standard error.
        </Formula>
        <PairedVsUnpaired />
        <Callout kind="pitfall" title="Pairing is a design fact, not a choice">
          You may only use a paired test when the data really are paired. Do not pair rows to pick up a smaller p-value. And the reverse error is common: running an independent test on before/after data from the same users throws away power and, for binary data, uses the wrong variance.
        </Callout>
      </Section>

      <Section id="parametric" title="Parametric vs non-parametric" eyebrow="Core idea">
        <p>
          Parametric tests (t, ANOVA, Pearson) assume a model for the data and are most powerful when it fits. Rank-based tests (Mann-Whitney, Wilcoxon, Kruskal-Wallis, Spearman) replace values by their ranks, so one extreme point can move only as far as the top rank. Slide the outlier below.
        </p>
        <OutlierDemo />
        <CompareTable
          caption="The classic tests side by side"
          head={["Situation", "Parametric test", "Rank-based alternative", "Key assumption"]}
          rows={[
            ["1 sample vs a value", "One-sample t", "Wilcoxon signed-rank", "Mean ~ normal / symmetric differences"],
            ["2 independent groups", "Welch t", "Mann-Whitney U", "Independent; similar shape for a median reading"],
            ["2 paired groups", "Paired t", "Wilcoxon signed-rank", "Differences ~ normal / symmetric"],
            ["3+ independent groups", "One-way ANOVA", "Kruskal-Wallis", "Residuals ~ normal; similar spreads"],
            ["3+ repeated measures", "Repeated-measures ANOVA", "Friedman", "Sphericity for ANOVA"],
            ["2 proportions", "Two-proportion z", "Fisher's exact (small n)", "Expected cell counts at least 5"],
            ["Paired binary", "McNemar", "McNemar exact", "Uses only discordant pairs"],
            ["2 categorical variables", "Chi-square independence", "Fisher / permutation", "Expected cell counts at least 5"],
            ["Counts over exposure", "Poisson rate test", "Exact Poisson", "Constant rate; variance = mean"],
            ["2 continuous variables", "Pearson", "Spearman", "Linear vs monotonic relationship"],
          ]}
        />
        <Callout kind="note" title="Non-parametric is not assumption-free">
          Mann-Whitney still needs independent observations, and it only reads as a median comparison when the two shapes are similar. It trades some power (about 95% of the t-test&apos;s when data are truly normal) for robustness.
        </Callout>
      </Section>

      <Section id="multiple" title="Many tests, one family" eyebrow="Advanced">
        <p>
          ANOVA exists because running every pairwise t-test inflates the false-positive rate: with <Tex>{String.raw`m`}</Tex> independent tests at <Tex>{String.raw`\alpha = 0.05`}</Tex>, the chance of at least one false alarm is <Tex>{String.raw`1 - 0.95^m`}</Tex>. Three groups already give about 14%, and ten metrics about 40%. Run the omnibus test first, then post hoc comparisons with a correction (Tukey HSD, Bonferroni, or Holm; Benjamini-Hochberg when controlling the false discovery rate is enough).
        </p>
        <CodeBlock
          lang="python"
          title="scipy.stats in practice"
          code={`from scipy import stats
from statsmodels.stats.proportion import proportions_ztest
from statsmodels.stats.multitest import multipletests

# continuous, 2 independent groups
stats.ttest_ind(a, b, equal_var=False)      # Welch (the default choice)
stats.mannwhitneyu(a, b)                    # skewed / outliers / ordinal

# continuous, paired
stats.ttest_rel(before, after)
stats.wilcoxon(before, after)

# 3+ groups
stats.f_oneway(a, b, c)
stats.kruskal(a, b, c)

# binary / categorical
proportions_ztest([conv_a, conv_b], [n_a, n_b])
stats.chi2_contingency(table)               # r x c table of counts
stats.fisher_exact([[3, 9], [7, 2]])        # tiny counts

# correct a family of p-values
reject, p_adj, _, _ = multipletests(pvals, method="holm")`}
        />
        <QuickCheck
          question="You compare conversion across 4 landing pages and the chi-square test gives p = 0.01. What does that tell you?"
          options={[
            "Page 4 is the best",
            "Every page differs from every other page",
            "The conversion rates are not all equal, but not which ones differ",
            "The effect is large",
          ]}
          answer={2}
          explanation="The chi-square test of independence is an omnibus test: it rejects 'all rates equal' without saying where. Follow up with corrected pairwise comparisons, and report effect sizes (Cramer's V, rate differences) because a small p-value does not imply a large effect."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Outcome type first", body: "Continuous: t / ANOVA family. Binary or categorical: proportion and chi-square family. Count over exposure: Poisson rate tests." },
            { title: "Independent or paired?", body: "Same units measured twice means paired (paired t, Wilcoxon, McNemar). Pairing cancels between-subject noise and shrinks the standard error." },
            { title: "Default to Welch", body: "Welch's t-test does not assume equal variances and loses almost nothing when they are equal." },
            { title: "Small or skewed? Go rank-based or exact", body: "Mann-Whitney, Wilcoxon, Kruskal-Wallis for outliers; Fisher's exact when expected counts fall below 5." },
            { title: "More than two groups: omnibus, then post hoc", body: "ANOVA / Kruskal-Wallis / chi-square first, then corrected pairwise tests, never raw repeated t-tests." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "When do you use a paired t-test instead of an independent t-test?", a: "When the two measurements come from the same units or matched pairs, such as before and after on the same users. The test then works on the differences, so between-subject variation drops out and the standard error shrinks when the pair correlation is positive." },
          { level: "Easy", q: "Which test compares conversion rates in an A/B test?", a: "A two-proportion z-test (equivalently chi-square on the 2x2 table) when counts are large. Use Fisher's exact test when any expected cell count is below 5." },
          { level: "Medium", q: "Why not run three t-tests for three groups?", a: "Each test has a 5% false-positive rate, so the chance of at least one false alarm across three tests is about 14%. ANOVA tests the global null once at level alpha. If it rejects, follow up with a corrected post hoc procedure such as Tukey HSD." },
          { level: "Medium", q: "Revenue per user is heavily skewed. t-test or Mann-Whitney?", a: "It depends on the question. With a large n, the CLT makes the t-test on the mean valid and the mean is what drives revenue, so Welch (or a bootstrap) is fine. With a small n or when you care about the typical user, Mann-Whitney is robust. Mann-Whitney tests stochastic dominance, not the difference in means, so do not report it as a mean difference." },
          { level: "Hard", q: "Before/after, same users, binary outcome: why is a two-proportion z-test wrong?", a: "It assumes the two samples are independent, but the same users appear in both. The variance of the difference in proportions must include the covariance between a user's two answers. McNemar's test handles this by using only the discordant pairs (changed yes to no versus no to yes)." },
          { level: "Hard", q: "Is Mann-Whitney a test of medians?", a: "Only under a location-shift assumption, meaning both groups have the same shape. In general it tests whether P(X > Y) = 0.5. Two groups can have identical medians and still differ significantly because their shapes differ, or have different medians and a non-significant test." },
        ]}
      />
    </>
  );
}
