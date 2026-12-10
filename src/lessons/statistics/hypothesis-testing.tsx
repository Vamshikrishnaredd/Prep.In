import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { TrueFalseQuiz } from "./widgets/_shared-a";
import { NullDistribution, PHacking, PValueSpread, PermutationTest } from "./widgets/hypothesis-testing";

export default function HypothesisTesting() {
  return (
    <>
      <Lead>
        <p>
          &quot;Is this difference real or just noise?&quot; is the question behind every A/B test, clinical trial and metric review, and the
          p-value is the most used and most misused number in data science. Interviewers ask you to define it precisely, pick one- or two-sided
          tests, and spot p-hacking. Here you will build a null distribution by hand, drag a result through it, and watch false discoveries appear
          out of pure noise.
        </p>
      </Lead>

      <Section id="logic" title="The logic: assume nothing happened, then measure the surprise" eyebrow="Basics">
        <p>
          A hypothesis test is a proof by contradiction with noise. You assume a boring world, the <strong>null hypothesis</strong> H₀ (&quot;the
          redesign doesn&apos;t change order value&quot;), and ask how surprising your data would be in that world. If very surprising, you reject
          H₀ in favour of the <strong>alternative</strong> H₁.
        </p>
        <StepsList
          items={[
            { title: "State H₀ and H₁", body: "H₀: μ = 50 (no change). H₁: μ ≠ 50 (two-sided), or μ > 50 if only an increase matters and was decided in advance." },
            { title: "Choose α before looking", body: "The false-alarm rate you accept: usually 0.05." },
            { title: "Compute a test statistic", body: "Signal divided by noise: z = (x̄ − μ₀) / (σ/√n)." },
            { title: "Find its null distribution", body: "Where the statistic lands when H₀ is true: N(0, 1) here, t, χ² or F elsewhere, or a permutation distribution." },
            { title: "p-value and decision", body: "p = P(statistic at least as extreme as observed | H₀). Reject H₀ if p ≤ α." },
          ]}
        />
        <Formula
          label="The p-value (two-sided z-test)"
          tex={String.raw`z = \frac{\bar x - \mu_0}{\sigma/\sqrt n}, \qquad p = P\big(|Z| \ge |z_{\text{obs}}| \;\big|\; H_0\big) = 2\big(1-\Phi(|z_{\text{obs}}|)\big)`}
        >
          Example: orders averaged x̄ = $52.40 for n = 100 customers, historical μ₀ = $50, σ = $12. SE = 12/√100 = 1.2, z = 2.0, two-sided p = 0.046.
          One-sided p = 0.023.
        </Formula>
        <NullDistribution />
        <QuickCheck
          question="After seeing that the new design increased order value (z = 1.8, two-sided p = 0.072), an analyst switches to a one-sided test and reports p = 0.036. What's wrong?"
          options={[
            "Nothing: the effect was positive, so a one-sided test is appropriate",
            "The one-sided p-value should be 0.144, not 0.036",
            "Choosing the direction after seeing the data doubles the real false-positive rate; the tail must be fixed in advance",
            "One-sided tests are never valid",
          ]}
          answer={2}
          explanation={
            <>
              A one-sided test is legitimate only if the direction was specified before the data were seen (and an effect in the other direction would be
              treated the same as no effect). Picking the tail that matches the data means you would have &quot;rejected&quot; for a big effect in
              either direction, so the true α is 0.10, not 0.05.
            </>
          }
        />
        <Callout kind="intuition">
          <p>
            Think of a courtroom. H₀ is &quot;innocent&quot;. The p-value measures how incriminating the evidence would be if the defendant were
            innocent. Failing to reject H₀ is &quot;not guilty&quot;, not &quot;innocent&quot;: absence of evidence is not evidence of absence.
          </p>
        </Callout>
      </Section>

      <Section id="permutation" title="Build the null distribution yourself: the permutation test" eyebrow="Core">
        <p>
          Formula-based tests get their null distribution from math (and assumptions such as normality). A <strong>permutation test</strong> gets it
          from the data. If H₀ says the treatment has no effect, then the group labels are arbitrary: each user would have produced the same number
          under either label. So re-deal the labels at random, recompute the statistic, and repeat. The cloud of shuffled statistics <em>is</em> the
          null distribution.
        </p>
        <PermutationTest />
        <p>
          The exact p-value here is 496 / 12,870 = 0.0385; the two-sample t-test on the same numbers gives p = 0.028. They agree reasonably because the
          data are well behaved. When the data are skewed or the sample is small, the permutation test is the safer reference. Its one assumption is{" "}
          <strong>exchangeability</strong> under H₀: labels can be swapped without changing the joint distribution (true by design in a randomized
          experiment).
        </p>
        <CodeBlock
          title="Permutation test and t-test in SciPy"
          code={`import numpy as np
from scipy import stats

control = np.array([12, 9, 15, 11, 14, 8, 13, 10])
design  = np.array([13, 17, 11, 16, 18, 12, 15, 14])

def diff_in_means(x, y, axis):
    return np.mean(x, axis=axis) - np.mean(y, axis=axis)

res = stats.permutation_test((design, control), diff_in_means,
                             permutation_type="independent", n_resamples=np.inf)  # exact
print(res.statistic, round(res.pvalue, 4))

t = stats.ttest_ind(design, control)
print(round(t.statistic, 3), round(t.pvalue, 4))`}
          highlightLines={[10, 11]}
          output={`3.0 0.0385
2.449 0.0281`}
        />
      </Section>

      <Section id="what-p-is-not" title="What a p-value is not" eyebrow="Core">
        <p>
          The definition has a conditional in it: the probability of data this extreme <em>given</em> H₀. Almost every misreading flips that
          conditional around or forgets that the p-value is itself random.
        </p>
        <TrueFalseQuiz
          title="True or false? Six p-value myths"
          items={[
            {
              statement: <>p = 0.03 means there is a 3% chance that the null hypothesis is true.</>,
              answer: false,
              why: (
                <>
                  p = P(data this extreme | H₀), not P(H₀ | data). Turning one into the other needs Bayes&apos; rule and a prior: if only 10% of ideas
                  you test truly work, a &quot;significant&quot; result can easily have a 30%+ chance of being a false alarm.
                </>
              ),
            },
            {
              statement: <>If H₀ is true, the p-value is equally likely to be anywhere between 0 and 1.</>,
              answer: true,
              why: <>For a continuous test statistic, p is uniformly distributed under H₀. That is exactly why P(p &lt; 0.05) = 0.05.</>,
            },
            {
              statement: <>p = 0.30 shows that the treatment has no effect.</>,
              answer: false,
              why: (
                <>
                  It shows the data are compatible with no effect, and possibly with a sizable effect too, if the test is underpowered. Look at the
                  confidence interval: if it spans everything from −2% to +8%, you have learned very little.
                </>
              ),
            },
            {
              statement: <>A smaller p-value means a bigger or more important effect.</>,
              answer: false,
              why: (
                <>
                  p mixes effect size with sample size. A trivial 0.1% lift with 10 million users gives a tiny p-value; a large effect with 20 users may
                  not reach significance. Report the effect size and its CI.
                </>
              ),
            },
            {
              statement: <>With α = 0.05, if H₀ is true, you will wrongly reject it 5% of the time.</>,
              answer: true,
              why: <>That is the definition of α: the Type I error rate, guaranteed when the test&apos;s assumptions hold and you run it as planned.</>,
            },
            {
              statement: <>If you rerun a study that gave p = 0.04, you will very likely get p &lt; 0.05 again.</>,
              answer: false,
              why: (
                <>
                  If the true effect were exactly the one observed (z ≈ 2.05), the replication would have only about a 50–55% chance of p &lt; 0.05.
                  And since significant results tend to overestimate effects, the real chance is usually lower.
                </>
              ),
            },
          ]}
        />
        <PValueSpread />
        <CompareTable
          head={["Statement", "Correct?", "Why"]}
          rows={[
            ["P(data at least this extreme | H₀)", "Yes", "The definition"],
            ["P(H₀ is true | data)", "No", "Needs a prior (Bayes)"],
            ["Probability the result is due to chance", "No", "Same flip of the conditional"],
            ["Size or importance of the effect", "No", "Depends on n; report effect size + CI"],
            ["1 − p = probability of replication", "No", "Replication depends on power"],
          ]}
        />
      </Section>

      <Section id="p-hacking" title="p-hacking: how to find an effect in pure noise" eyebrow="Advanced">
        <p>
          Every test you run is a lottery ticket for a false positive. Run enough of them and a &quot;significant&quot; result is guaranteed. With{" "}
          <Tex>m</Tex> independent tests of true null hypotheses, each at level α:
        </p>
        <Formula
          label="Family-wise error rate"
          tex={String.raw`\text{FWER} = P(\text{at least one false positive}) = 1-(1-\alpha)^m \;\;\overset{m=20,\ \alpha=0.05}{=}\;\; 1-0.95^{20} \approx 0.64`}
        />
        <PHacking />
        <p>The same inflation happens without running 20 explicit tests. Common forms of p-hacking (the &quot;garden of forking paths&quot;):</p>
        <ul>
          <li>Testing many metrics or segments (country × device × new users…) and reporting the one that worked.</li>
          <li>Peeking at an A/B test daily and stopping the first time p dips below 0.05.</li>
          <li>Trying several outlier rules, transformations or covariates until the result is significant.</li>
          <li>Switching from two-sided to one-sided after seeing the direction.</li>
        </ul>
        <SubHeading>Corrections</SubHeading>
        <CompareTable
          head={["Method", "Controls", "Rule", "Use when"]}
          rows={[
            ["Bonferroni", "FWER", "Reject if p < α/m", "Few tests; any false positive is costly"],
            ["Holm (step-down)", "FWER", "Sort p's; compare p₍ᵢ₎ to α/(m − i + 1), stop at first failure", "Always at least as powerful as Bonferroni"],
            ["Benjamini–Hochberg", "FDR", "Largest i with p₍ᵢ₎ ≤ (i/m)·α; reject 1…i", "Many tests (metrics, genes) where some false hits are tolerable"],
            ["Pre-registration", "Everything", "Fix hypothesis, metric, test and n in advance", "Experiments: the real cure"],
          ]}
        />
        <CodeBlock
          title="Adjusting a batch of p-values"
          code={`from scipy import stats
from statsmodels.stats.multitest import multipletests

pvals = [0.003, 0.012, 0.021, 0.040, 0.300]
reject_bonf, p_bonf, _, _ = multipletests(pvals, alpha=0.05, method="bonferroni")
reject_holm, p_holm, _, _ = multipletests(pvals, alpha=0.05, method="holm")
reject_bh,   p_bh,   _, _ = multipletests(pvals, alpha=0.05, method="fdr_bh")
stats.false_discovery_control(pvals)    # BH-adjusted p-values in SciPy: first four <= 0.05`}
          output={`array([0.015, 0.03 , 0.035, 0.05 , 0.3  ])`}
        />
        <Callout kind="tip">
          <p>
            In an interview, name the fix that matches the situation: &quot;For a handful of pre-specified secondary metrics I&apos;d use Holm; for
            hundreds of segment-level tests I&apos;d control the false discovery rate with Benjamini–Hochberg and treat hits as hypotheses to confirm in
            a follow-up experiment.&quot;
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "p-value", body: "P(result at least this extreme | H₀ true). Small p = data surprising under H₀. Not P(H₀ | data)." },
            { title: "Decision", body: "Reject H₀ if p ≤ α (fixed in advance). Failing to reject ≠ proving H₀; check the CI and power." },
            { title: "One vs two-sided", body: "Two-sided by default. One-sided only if the direction was fixed beforehand; it halves p for the favored tail." },
            { title: "Permutation test", body: "Shuffle labels to build the null from the data itself. Assumes exchangeability; no normality needed." },
            { title: "Under H₀", body: "p ~ Uniform(0, 1), so 5% of true nulls are 'significant' at α = 0.05." },
            { title: "Multiple testing", body: "FWER = 1 − (1 − α)^m (64% for 20 tests). Bonferroni/Holm control FWER; Benjamini–Hochberg controls FDR." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Define a p-value precisely.",
            a: (
              <p>
                Assuming the null hypothesis (and the test&apos;s assumptions) is true, the p-value is the probability of getting a test statistic at
                least as extreme as the one observed. It measures how incompatible the data are with H₀. It is not the probability that H₀ is true,
                and it says nothing directly about the size of the effect.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What's the difference between 'fail to reject H₀' and 'accept H₀'?",
            a: (
              <p>
                Failing to reject means the data are not inconsistent with H₀; it doesn&apos;t establish H₀. An underpowered test fails to reject most
                false nulls. To claim &quot;no meaningful effect&quot; you need a narrow confidence interval inside a pre-agreed equivalence margin
                (e.g. a TOST equivalence test), not a large p-value.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When is a one-sided test appropriate?",
            a: (
              <p>
                When, before seeing data, only one direction matters for the decision and an effect in the other direction would lead to the same
                action as no effect (e.g. a non-inferiority check, or shipping only if a metric improves). It gives more power for that direction. It
                is not appropriate when chosen after seeing the result, and most A/B platforms default to two-sided because harm matters too.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your experiment has 10 million users per arm and p = 10⁻⁹ for a 0.02% lift. Ship it?",
            a: (
              <p>
                Statistical significance isn&apos;t practical significance. With huge n, even negligible effects are &quot;significant&quot;. Look at
                the effect size and its CI against the minimum effect that matters for the business, weigh the cost of the change (engineering,
                complexity, guardrail metrics), and check for bias sources (sample ratio mismatch, novelty) that a tiny p-value can&apos;t rule out.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Explain how a permutation test works and what it assumes.",
            a: (
              <p>
                Compute the statistic on the real data. Then repeatedly shuffle the group labels, recompute the statistic each time, and use the
                shuffled values as the null distribution. The p-value is the fraction of shuffled statistics at least as extreme as the observed one
                (adding 1 to numerator and denominator when sampling permutations randomly). It assumes the observations are exchangeable under H₀,
                which randomization guarantees; it does not assume normality. It tests the sharp null of no effect for anyone, and with very unequal
                variances it can be misleading for a pure difference-in-means hypothesis.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "An analyst tested 40 user segments and found 3 with p < 0.05. What do you conclude?",
            a: (
              <p>
                Under the global null you expect 40 × 0.05 = 2 false positives, so 3 hits is entirely consistent with noise (P(at least 3) ≈ 0.32 for
                independent tests). Apply Holm (FWER) or Benjamini–Hochberg (FDR) to the 40 p-values; if a segment survives, treat it as a hypothesis,
                pre-register it, and confirm in a new experiment. Also ask whether the segments were chosen before or after looking at the data.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "If 10% of the ideas a team tests truly work, tests use α = 0.05 and power is 80%, what fraction of significant results are false?",
            a: (
              <p>
                Per 1,000 ideas: 100 true, 900 null. True positives = 0.8 × 100 = 80. False positives = 0.05 × 900 = 45. So 45 / 125 = 36% of
                &quot;wins&quot; are false discoveries, even with perfect methodology. This is why low base rates, low power and p-hacking together make
                many published or shipped &quot;wins&quot; fail to replicate.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
