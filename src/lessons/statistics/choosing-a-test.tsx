import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { NameThatTest, OutlierDemo, PairedVsUnpaired, TestFlowchart } from "./widgets/choosing-a-test";

/** Four walkers: resting pulse before and after a month. 1 beat = 4 px, 90 beats at y = 20. */
function FourWalkersPicture() {
  // [before, after]
  const people = [
    [90, 86],
    [80, 77],
    [70, 68],
    [60, 57],
  ];
  const y = (v: number) => 20 + (90 - v) * 4;
  return (
    <svg
      viewBox="0 0 260 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four lines join each person's pulse before and after. The people sit far apart, but all four lines slope down a little."
    >
      {people.map(([a, b]) => (
        <g key={a}>
          <line x1={70} y1={y(a)} x2={190} y2={y(b)} stroke="#4f46e5" strokeWidth={2.5} />
          <circle cx={70} cy={y(a)} r={4} fill="#18181b" />
          <circle cx={190} cy={y(b)} r={4} fill="#ea580c" />
          <text x={60} y={y(a) + 4} fontSize={11} textAnchor="end" fill="#52525b">
            {a}
          </text>
          <text x={200} y={y(b) + 4} fontSize={11} fill="#52525b">
            {b}
          </text>
          <text x={130} y={(y(a) + y(b)) / 2 - 7} fontSize={11} textAnchor="middle" fill="#c2410c">
            {`down ${a - b}`}
          </text>
        </g>
      ))}
      <text x={70} y={174} fontSize={11} textAnchor="middle" fill="#52525b">
        before
      </text>
      <text x={190} y={174} fontSize={11} textAnchor="middle" fill="#52525b">
        after
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Four people start walking every evening. A month later, their hearts beat a little slower at rest. Is that a real change, or could it be
          luck?
        </p>
        <p>
          A <strong>statistical test</strong> answers that. A few facts about your data tell you which test to use.
        </p>
      </Lead>

      <BigIdea
        hook="Almost every test asks one thing: is the gap big compared with its wobble?"
        because="The wobble is how much the gap would change by luck from one sample to the next. The way your data were collected decides how to measure it."
      >
        <FourWalkersPicture />
      </BigIdea>

      <Section id="by-hand" title="Four walkers, two ways to compare" eyebrow="Start here">
        <p>
          Each person&apos;s resting pulse (heartbeats per minute) was measured before and after. The average fell from 75 to 72. But the people
          differ from each other by up to 30 beats.
        </p>
        <CompareTable
          head={["Person", "1", "2", "3", "4"]}
          rows={[
            ["Before", "80", "70", "90", "60"],
            ["After", "77", "68", "86", "57"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Is a fall of 3 beats in the average only noise?"
          options={["Yes: 3 beats is tiny next to a 30-beat spread", "No: look at what each person did", "Yes: four people can never show anything"]}
          answer={1}
          explanation="Look at each person. The falls are 3, 2, 4 and 3 beats. All four went down, by nearly the same amount. The two ways of comparing below show how much that matters."
        />
        <p>
          We divide the gap by its <strong>wobble</strong>: how much the gap would typically change if you repeated the study with other people.
        </p>
        <StepsList
          items={[
            {
              title: "Way 1: treat them as two groups of strangers",
              body: "The gap is 75 − 72 = 3. People are very different, so the wobble is about 9 beats. 3 ÷ 8.95 is about 0.34.",
            },
            {
              title: "Way 2: compare each person with themselves",
              body: "Take the four falls: 3, 2, 4, 3. Their average is 3. They barely differ, so the wobble is only about 0.408 beats. 3 ÷ 0.408 is about 7.35.",
            },
          ]}
        />
        <p>
          Suppose walking changed nothing. In Way 1, luck alone would give a gap this big or bigger about 75% of the time. In Way 2, it would happen
          only about 0.5% of the time. Same numbers, opposite answers. <strong>Choosing the right comparison matters more than any formula.</strong>
        </p>
        <p>
          Luck is a poor explanation. That still does not prove walking caused the fall, because there was no group who did not walk.
        </p>
        <CompareTable
          head={["Question", "What you have", "Test"]}
          caption="Everyday questions and the test each needs."
          rows={[
            ["Did the pulse of the same people fall?", "Same people twice", "Paired t-test"],
            ["Do morning members stay longer than evening members?", "Two separate groups", "Welch t-test"],
            ["Do more students than office workers renew?", "Yes/no answers", "Two-proportion z-test or chi-square test"],
            ["Do three branches have the same average bill?", "Three groups", "ANOVA"],
          ]}
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The same people measured twice", "paired data"],
            ["Different people in each group", "independent groups"],
            ["A measured number, such as pulse or minutes", "continuous outcome"],
            ["A yes/no answer, such as renewed or not", "binary outcome"],
            ["The wobble of the gap", "standard error (SE)"],
            ["Gap ÷ wobble, here 7.35", "test statistic (here called t)"],
            ["How often luck alone gives a gap at least this big, here 0.005", "p-value"],
          ]}
        />
      </Section>

      <Section id="four-questions" title="Four questions pick the test" eyebrow="Basics">
        <StepsList
          items={[
            {
              title: "What kind of outcome do you have?",
              body: "Continuous (minutes, ₹ spent), binary (bought or not), a category (phone, laptop, tablet), or a count (crashes per hour).",
            },
            { title: "How many groups are you comparing?", body: "One group against a fixed target, two groups, three or more, or a link between two things." },
            { title: "Independent or paired?", body: "Different people in each group, or the same people (or matched partners) in every group." },
            {
              title: "Are the data well behaved?",
              body: "A parametric test assumes a shape for the data, usually a bell curve (the normal distribution). If that is doubtful, a rank-based test uses only the order of the values.",
            },
          ]}
        />
        <p>Some test names, in plain words:</p>
        <ul>
          <li>
            <strong>t-test</strong>: compares averages, one or two of them. Welch is the usual version for two separate groups.
          </li>
          <li>
            <strong>ANOVA</strong> (analysis of variance): one test for whether three or more group averages are all equal.
          </li>
          <li>
            <strong>Two-proportion z-test</strong>: compares two shares, such as 60% and 45%.
          </li>
          <li>
            <strong>Chi-square test</strong>: compares the counts you got with the counts you would expect if nothing was going on.
          </li>
        </ul>
        <p>Choose one answer to each question in the figure. Watch the test name, its conditions and its Python line change.</p>
        <TestFlowchart />
        <Callout kind="tip" title="Say the condition out loud">
          In an interview, add one condition you would check: “Welch t-test. I would plot both groups for a long tail.”
        </Callout>
      </Section>

      <Section id="name-that-test" title="Now try real-life cases" eyebrow="Practice">
        <p>Real questions do not say “two independent groups”. Translate each story, then pick a test.</p>
        <NameThatTest />
        <QuickCheck
          question="You compare average session length for iOS and Android users, 5,000 each. Most sessions are short and a few are very long. What is the most sensible default?"
          options={[
            "Mann-Whitney U, because the data are not a bell curve",
            "Welch t-test, because with 5,000 per group the two averages behave like a bell curve",
            "Paired t-test",
            "Chi-square test of independence",
          ]}
          answer={1}
          explanation="The t-test needs the average to vary like a bell curve from sample to sample, not the raw data. With thousands of users it does, even when the data have a long tail. This is the central limit theorem. Mann-Whitney answers another question: do values in one group tend to be higher? Pick the test that matches what the business cares about."
        />
      </Section>

      <Section id="pairing" title="Pairing: same people, smaller wobble" eyebrow="Core idea">
        <p>
          In the walkers&apos; table, a person with a high pulse before still had a high pulse after. The two columns move together. The word for that
          is <strong>positive correlation</strong>.
        </p>
        <p>
          Treating the columns as two groups of strangers ignores this. The large differences between people then hide the small change. Pairing works
          on each person&apos;s own change, so each person is their own comparison.
        </p>
        <Formula
          label="Standard error of the difference, with correlation"
          tex={String.raw`\operatorname{Var}(\bar X_B - \bar X_A) = \frac{\sigma_A^2 + \sigma_B^2 - 2\rho\,\sigma_A\sigma_B}{n}`}
          where={[
            [String.raw`\bar X_A,\ \bar X_B`, "the averages before and after"],
            [String.raw`\operatorname{Var}`, "variance: the wobble (SE) squared"],
            [String.raw`\sigma_A,\ \sigma_B`, "SD (typical distance from the average) before and after"],
            [String.raw`\rho`, "“rho”: correlation between a person's two values, from −1 to 1"],
            [String.raw`n`, "the number of pairs"],
          ]}
        >
          <strong>In words:</strong> add the two spreads, take away the part the two columns share, and divide by the number of pairs. For the
          walkers the variances are about 166.7 and 154, and the shared part is 320. So (166.7 + 154 − 320) ÷ 4 = 0.17, and its square root is the
          wobble 0.41. Ignoring the link (<Tex>{String.raw`\rho = 0`}</Tex>) gives (166.7 + 154) ÷ 4, and a wobble of 9.
        </Formula>
        <p>
          The higher the correlation, the smaller the paired wobble. In the figure, raise the spread between people and watch the two wobbles and
          p-values.
        </p>
        <PairedVsUnpaired />
        <Trap
          title="“Before and after are two groups, so compare their averages”"
          wrong="Run a Welch t-test on the walkers' two columns: p = 0.75, so “nothing changed”."
          right="Run a paired t-test on the four falls: p = 0.005."
          why="The same people are in both columns. An independent test wastes that link. For yes/no answers it also works out the wobble wrongly."
        />
        <Callout kind="note" title="Pairing comes from how you collected the data">
          Use a paired test only when the data really are paired. Do not match up rows of strangers to get a smaller p-value.
        </Callout>
      </Section>

      <Section id="parametric" title="Parametric and rank-based tests" eyebrow="Core idea">
        <p>
          A <strong>parametric</strong> test (t-test, ANOVA, Pearson correlation) assumes a shape for the data. When the shape fits, it is usually the
          best at spotting a real effect.
        </p>
        <p>
          A <strong>rank-based</strong> or non-parametric test first replaces each value by its position in sorted order. The values 2, 3, 100 become
          1, 2, 3. So a huge <strong>outlier</strong> (a value far from the rest) can only be “the largest”. In the figure, slide the outlier and
          compare the two p-values.
        </p>
        <OutlierDemo />
        <CompareTable
          caption="You do not need to memorise every row. n is the number of observations."
          head={["Situation", "Parametric test", "Rank-based or exact option", "Main condition"]}
          rows={[
            ["1 sample vs a value", "One-sample t", "Wilcoxon signed-rank", "Average near a bell curve; for ranks, differences symmetric"],
            ["2 independent groups", "Welch t", "Mann-Whitney U", "Independent; similar shapes if you speak of medians"],
            ["2 paired groups", "Paired t", "Wilcoxon signed-rank", "Differences near a bell curve; for ranks, symmetric"],
            ["3+ independent groups", "One-way ANOVA", "Kruskal-Wallis", "Residuals near a bell curve; similar spreads"],
            ["3+ repeated measures", "Repeated-measures ANOVA", "Friedman", "Sphericity (ANOVA only)"],
            ["2 proportions", "Two-proportion z", "Fisher's exact (small n)", "Expected cell counts at least 5"],
            ["Paired yes/no", "McNemar", "McNemar exact", "Uses only people who changed answer"],
            ["2 categorical variables", "Chi-square independence", "Fisher / permutation", "Expected cell counts at least 5"],
            ["Event counts per hour", "Poisson rate test", "Exact Poisson", "Steady rate; variance equals the average"],
            ["2 continuous variables", "Pearson", "Spearman", "Straight-line link vs one-way link"],
          ]}
        />
        <Callout kind="note" title="Going deeper: words in that table">
          <p>
            The <strong>median</strong> is the middle value. A <strong>residual</strong> is a value minus its group&apos;s average.{" "}
            <strong>Sphericity</strong> means the change between any two conditions spreads about equally. An <strong>expected cell count</strong> is
            the count a box of the table would have if nothing was going on. <strong>Exact</strong> and <strong>permutation</strong> tests count or
            shuffle the possibilities. A <strong>Poisson</strong> model describes random events at a steady rate. Pearson looks for a straight-line
            link. Spearman looks for any one-way link.
          </p>
        </Callout>
        <Callout kind="note" title="Rank-based is not condition-free">
          <p>
            Mann-Whitney still needs independent observations. It reads as a comparison of medians only when the two groups have the same shape. If
            the data really are bell-shaped, it is about 95% as efficient as the t-test. It needs about 5% more data for the same <strong>power</strong>{" "}
            (the chance of noticing a real effect). In return, outliers barely move it.
          </p>
          <p>
            With very small samples it can be too weak. All four walkers fell, yet Wilcoxon gives p = 0.125, the smallest it can give with four pairs.
          </p>
        </Callout>
      </Section>

      <Section id="multiple" title="Many tests at once" eyebrow="Advanced">
        <p>
          α (alpha) is the share of false alarms you accept, usually 0.05. So one test has a 5% chance of a false alarm when nothing is going on. With
          many tests, the chance that at least one fires grows.
        </p>
        <Formula
          label="Chance of at least one false alarm"
          tex={String.raw`1 - 0.95^{m}`}
          where={[[String.raw`m`, "the number of independent tests, each at α = 0.05"]]}
        >
          <strong>In words:</strong> 0.95 is the chance that one test stays quiet. With 3 tests, 1 − 0.95 × 0.95 × 0.95 is about 14%. With 10
          tests it is about 40%.
        </Formula>
        <p>
          Comparing three groups pair by pair means three t-tests. They share data, so the real risk is nearer 12% than 14%, still far above 5%. So
          first run one <strong>omnibus</strong> test, which asks “is anything different anywhere?”. ANOVA is one.
        </p>
        <p>
          If it says yes, run <strong>post hoc</strong> (follow-up) tests, pair by pair, with a correction. <strong>Tukey HSD</strong> compares all
          pairs of averages. <strong>Bonferroni</strong> multiplies each p-value by the number of tests. <strong>Holm</strong> is a gentler,
          step-by-step version. <strong>Benjamini-Hochberg</strong> is enough if you only need to limit the <strong>false discovery rate</strong>: the
          share of your “findings” that are false alarms.
        </p>
        <CodeBlock
          lang="python"
          title="scipy.stats in practice"
          code={`from scipy import stats
from statsmodels.stats.proportion import proportions_ztest
from statsmodels.stats.multitest import multipletests

before = [80, 70, 90, 60]                   # the four walkers
after  = [77, 68, 86, 57]
a, b, c = [3, 5, 4, 6], [6, 8, 7, 9], [5, 6, 7, 6]   # bills at 3 branches

def show(name, r):
    print(f"{name:<15} p = {r.pvalue:.3f}")

# same people twice
show("paired t", stats.ttest_rel(before, after))
show("Wilcoxon", stats.wilcoxon(before, after))

# the wrong way on purpose: as two groups of strangers
show("Welch t", stats.ttest_ind(before, after, equal_var=False))
show("Mann-Whitney", stats.mannwhitneyu(before, after))

# 3+ groups
show("ANOVA", stats.f_oneway(a, b, c))
show("Kruskal-Wallis", stats.kruskal(a, b, c))

# yes/no: 60 of 100 students renewed, 45 of 100 office workers
z, p = proportions_ztest([60, 45], [100, 100])
print(f"two-prop z      p = {p:.3f}")
table = [[60, 40], [45, 55]]
show("chi-square", stats.chi2_contingency(table, correction=False))
show("Fisher (tiny)", stats.fisher_exact([[3, 9], [7, 2]]))

# correct three p-values
reject, p_adj, _, _ = multipletests([0.01, 0.04, 0.03], method="holm")
print("Holm:", p_adj.round(3))`}
          output={`paired t        p = 0.005
Wilcoxon        p = 0.125
Welch t         p = 0.749
Mann-Whitney    p = 0.686
ANOVA           p = 0.016
Kruskal-Wallis  p = 0.034
two-prop z      p = 0.034
chi-square      p = 0.034
Fisher (tiny)   p = 0.030
Holm: [0.03 0.06 0.06]`}
        />
        <QuickCheck
          question="You compare the share of buyers across 4 landing pages. The chi-square test gives p = 0.01. What does that tell you?"
          options={[
            "Page 4 is the best",
            "Every page differs from every other page",
            "The four shares are not all equal, but not which ones differ",
            "The effect is large",
          ]}
          answer={2}
          explanation="This is an omnibus test. It rejects “all shares are equal” without saying where the difference is. Follow up with corrected pairwise tests. Also report the size of the differences. A small p-value does not mean a large effect."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What do most tests compute?", back: "Gap ÷ wobble of the gap (the standard error). A big result is hard to explain by luck." },
            { front: "Chance of at least one false alarm in m independent tests at 5%?", back: "1 − 0.95ᵐ\n3 tests: about 14%. 10 tests: about 40%." },
            { front: "Variance of the gap between two paired averages?", back: "(σA² + σB² − 2ρσAσB) ÷ n\nρ is the correlation within a pair. The more positive it is, the smaller the wobble." },
            { front: "Why can pairing turn “no effect” into a clear effect?", back: "It removes the differences between people. Walkers: wobble 0.4 instead of 9, p = 0.005 instead of 0.75." },
            { front: "Why can a t-test work on data that are not bell-shaped?", back: "It needs the average to vary like a bell curve. With large samples the central limit theorem usually gives that." },
            { front: "Is Mann-Whitney always a test of medians?", back: "No. It asks whether one group's values tend to be higher. It reads as medians only if both groups have the same shape." },
            { front: "Chi-square gives p = 0.01 for 4 pages. Which page differs?", back: "It does not say. It only says the shares are not all equal. Follow up with corrected pairwise tests." },
            { front: "Falls of 3, 2, 4, 3 beats. Which test, and what t?", back: "Paired t-test: 3 ÷ 0.408 = about 7.35 (p = 0.005)." },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/hypothesis-testing", title: "Hypothesis testing", why: "Where the p-value and α used here come from." },
            { href: "/statistics/sampling-standard-error", title: "Standard error", why: "The wobble under every gap ÷ wobble." },
            { href: "/statistics/ab-testing", title: "A/B testing", why: "The two-proportion test at work on real product changes." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Outcome type first", body: "Continuous: t-test or ANOVA. Yes/no or categories: proportion and chi-square tests. Events per unit of time: Poisson rate tests." },
            { title: "Independent or paired?", body: "Same units twice means paired (paired t, Wilcoxon, McNemar). Pairing removes differences between people and usually shrinks the wobble." },
            { title: "Default to Welch", body: "For two separate groups. Spreads need not be equal, and little is lost if they are." },
            { title: "Small or skewed?", body: "Rank-based (Mann-Whitney, Wilcoxon, Kruskal-Wallis) for outliers. Fisher's exact when expected counts are below 5." },
            { title: "More than two groups", body: "One omnibus test first, then corrected pair-by-pair tests. Never many raw t-tests." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "When do you use a paired t-test instead of an independent t-test?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when both measurements come from the same people or from matched partners.
                </p>
                <p>
                  The test works on the differences, so variation between people drops out. The standard error shrinks when the correlation within pairs is positive.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Which test compares conversion rates in an A/B test?",
            a: (
              <p>
                <strong>In short:</strong> a two-proportion z-test, when the counts are large. It is the same as a chi-square test on the 2×2 table
                (without continuity correction). Use Fisher&apos;s exact test when any expected cell count is below 5.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why not run three t-tests for three groups?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> three chances to be fooled make a false alarm much more likely than 5%.
                </p>
                <p>
                  For three independent tests it would be about 14%. Pairwise tests share data, so it is about 12%. ANOVA tests “all means are equal”
                  once at level α. If it rejects, follow up with a corrected post hoc method such as Tukey HSD.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Revenue per user is heavily skewed. t-test or Mann-Whitney?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it depends on the question you are asking.
                </p>
                <p>
                  With a large sample, the central limit theorem makes the t-test on the average valid, and the average drives revenue. So Welch is
                  fine, or a bootstrap (re-sampling your own data). With a small sample, or if you care about the typical user, Mann-Whitney is robust.
                  It tests whether one group tends to be higher (stochastic dominance), not the difference in averages. So do not report it as one.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Before/after, same users, binary outcome: why is a two-proportion z-test wrong?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> that test assumes two separate sets of people, but here they are the same people.
                </p>
                <p>
                  The variance of the difference in shares must include the covariance (how the two answers of one user move together). McNemar&apos;s
                  test handles this. It uses only the discordant pairs: users who changed from yes to no, or from no to yes.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Is Mann-Whitney a test of medians?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> only if both groups have the same shape and differ only by a shift.
                </p>
                <p>
                  In general it tests whether P(X &gt; Y) = 0.5, where X and Y are one random value from each group (ties count half). Two groups can
                  have equal medians and still differ significantly because their shapes differ. They can also have different medians and a
                  non-significant test.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
