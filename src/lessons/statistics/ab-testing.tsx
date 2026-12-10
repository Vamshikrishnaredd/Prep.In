import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CupedDemo, MultipleTesting, NoveltyEffect, PeekingSimulator, SampleSizeCalculator, ShipItScorecard, SrmCheck } from "./widgets/ab-testing";

export default function AbTesting() {
  return (
    <>
      <Lead>
        <p>
          Every product data-science loop includes an A/B testing case: &quot;design an experiment for X&quot;, &quot;the PM wants to stop early&quot;,
          &quot;the result looks too good&quot;. Interviewers are checking whether you can size a test, run it without fooling yourself, and turn a
          scorecard into a decision. Here you&apos;ll compute sample sizes by dragging sliders, watch peeking manufacture fake wins, catch a broken
          split with a chi-square test, and see how CUPED buys you free sample size.
        </p>
      </Lead>

      <Section id="design" title="Design: decide everything before launch" eyebrow="Basics">
        <p>An experiment is a hypothesis test you design in advance. Write these down before a single user is exposed:</p>
        <StepsList
          items={[
            { title: "Hypothesis and primary metric (OEC)", body: "One overall evaluation criterion that captures long-term value, e.g. purchases per user, not clicks." },
            { title: "Randomization unit", body: "Usually the user (stable experience, independent units). Analysis unit should match it, or you need the delta method." },
            { title: "Guardrail metrics", body: "Things that must not get worse: latency, crashes, revenue, unsubscribes. Each with a tolerance." },
            { title: "α, power and the minimum detectable effect (MDE)", body: "The smallest lift worth detecting. Together these fix the sample size and the duration." },
            { title: "Duration", body: "Whole weeks (weekday/weekend cycles), long enough for the sample size and for novelty to fade." },
          ]}
        />
        <SubHeading>How many users?</SubHeading>
        <p>
          For a conversion rate, the per-arm sample size for a two-sided test comes from requiring the null and alternative sampling distributions to
          be far enough apart:
        </p>
        <Formula
          label="Sample size per arm, two proportions"
          tex={String.raw`n \;=\; \frac{\Big(z_{1-\alpha/2}\sqrt{2\bar p(1-\bar p)} \;+\; z_{1-\beta}\sqrt{p_1(1-p_1)+p_2(1-p_2)}\Big)^2}{(p_2-p_1)^2} \;\approx\; \frac{16\,p(1-p)}{\delta^2}`}
          where={[
            [String.raw`p_1, p_2`, "baseline and target conversion rates"],
            [String.raw`\bar p`, "their average"],
            [String.raw`\delta = p_2 - p_1`, "the absolute MDE"],
            [String.raw`16 \approx 2(1.96+0.84)^2`, "for α = 0.05 and 80% power"],
          ]}
        >
          The δ² in the denominator is the whole story: halving the effect you want to detect roughly quadruples the sample. For a 10% baseline and a
          10% relative lift (10% → 11%), you need about 14,750 users per arm; to detect 10% → 10.5% you need about 57,800.
        </Formula>
        <SampleSizeCalculator />
        <QuickCheck
          question="Your test is sized to detect a 2% relative lift. Leadership now wants to detect a 1% lift with the same α and power. Roughly how much more traffic do you need?"
          options={["2× as much", "√2 ≈ 1.4× as much", "About 4× as much", "The same: α and power didn't change"]}
          answer={2}
          explanation={
            <>
              n scales with 1/δ². Halving δ multiplies n by 4. That&apos;s why tiny effects are expensive and why &quot;can we detect 0.1%?&quot; is
              often answered with &quot;not with our traffic&quot;. Variance reduction (CUPED, below) is the main way to buy some of that back.
            </>
          }
        />
        <CodeBlock
          title="Sample size in Python"
          code={`from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize

h = proportion_effectsize(0.11, 0.10)          # Cohen's h for 10% -> 11%
n = NormalIndPower().solve_power(effect_size=h, alpha=0.05, power=0.8,
                                 ratio=1.0, alternative="two-sided")
print(round(n))   # ~14,744 per arm (arcsine approximation; the formula above gives 14,751)`}
        />
      </Section>

      <Section id="run" title="Run: check the split, don't peek" eyebrow="Core">
        <SubHeading>Sample ratio mismatch (SRM)</SubHeading>
        <p>
          Before looking at any metric, check that the arms got the traffic you configured. With a 50/50 split, the counts should differ only by
          binomial noise. A chi-square goodness-of-fit test tells you whether they do:
        </p>
        <Formula
          label="SRM chi-square test (2 arms, df = 1)"
          tex={String.raw`\chi^2 = \sum_{\text{arms}} \frac{(O - E)^2}{E}, \qquad E = N \cdot q_{\text{arm}}`}
          where={[
            [String.raw`O`, "observed users in the arm"],
            [String.raw`E`, "expected users given the configured split q"],
          ]}
        >
          Most platforms raise the alarm at p &lt; 0.001 (stricter than 0.05, because the check runs on every experiment and a false alarm is costly).
        </Formula>
        <SrmCheck />
        <p>
          SRM almost always means a bug: a redirect that drops slow devices in one arm, bot filtering that interacts with the treatment, a crash that
          prevents logging, users being re-randomized. Because the missing users are not random, every metric is biased in an unknown direction.
        </p>
        <SubHeading>The peeking problem</SubHeading>
        <p>
          A p-value guarantees a 5% false-positive rate for <em>one</em> look at a pre-planned sample size. Under the null, the running p-value is not
          stuck near 1: it random-walks across [0, 1]. Each extra look is another chance to catch it dipping below 0.05.
        </p>
        <PeekingSimulator />
        <QuickCheck
          question="An A/A test is checked every day for 4 weeks and stopped at the first p < 0.05. Roughly what fraction of such tests end with a 'significant' result?"
          options={["5%, because α = 0.05", "About 1%, because the checks are correlated", "Roughly 25–30%", "100%: eventually every test crosses"]}
          answer={2}
          explanation={
            <>
              Our simulation gives about 27% with 28 daily looks (weekly looks: about 13%). It isn&apos;t 100% within a fixed horizon, but with unlimited
              looks it would be: by the law of the iterated logarithm, a random walk eventually crosses any fixed z-threshold.
            </>
          }
        />
        <Callout kind="tip" title="What to say when the PM wants to stop early">
          <p>
            &quot;We can look, but not decide, unless we planned for it.&quot; Options: a <strong>fixed horizon</strong> (decide once, at the planned n);{" "}
            <strong>group sequential</strong> designs with alpha spending (O&apos;Brien–Fleming boundaries spend very little α early, so early stops
            need overwhelming evidence); or <strong>always-valid</strong> inference (mSPRT / confidence sequences) that is built for continuous
            monitoring. Stopping early for <em>harm</em> on a guardrail is fine and should be automatic.
          </p>
        </Callout>
      </Section>

      <Section id="time-effects" title="Time effects: novelty and change aversion" eyebrow="Advanced">
        <p>
          Users react to change itself. A shiny new feature gets curiosity clicks that fade (novelty effect); a moved button annoys habitual users at
          first (change aversion, or primacy) before they adapt. Either way, the first days are not the steady state.
        </p>
        <NoveltyEffect />
        <ul>
          <li>
            <strong>Detect it:</strong> plot the daily treatment effect, not just the cumulative one. A decaying trend is the signature.
          </li>
          <li>
            <strong>Separate cohorts:</strong> compare users by exposure day, or look at new users only (they have no habit to break and nothing to be
            novel against).
          </li>
          <li>
            <strong>Run long enough</strong> (at least 1–2 full weeks, longer for habit-heavy products) and consider a long-term holdout to measure
            the effect months later.
          </li>
        </ul>
      </Section>

      <Section id="analyze" title="Analyze: many metrics, guardrails and the call" eyebrow="Advanced">
        <p>For a conversion metric, the standard analysis is a two-proportion z-test, with the pooled rate under the null:</p>
        <Formula
          label="Two-proportion z-test"
          tex={String.raw`z = \frac{\hat p_B - \hat p_A}{\sqrt{\hat p(1-\hat p)\left(\frac1{n_A}+\frac1{n_B}\right)}}, \qquad \text{95\% CI: } (\hat p_B-\hat p_A) \pm 1.96\sqrt{\tfrac{\hat p_A(1-\hat p_A)}{n_A}+\tfrac{\hat p_B(1-\hat p_B)}{n_B}}`}
        >
          The test uses the pooled rate <Tex>{String.raw`\hat p`}</Tex> because under H₀ both arms share one rate; the CI uses separate rates because it
          describes the difference without assuming H₀. For ratio metrics where the analysis unit differs from the randomization unit (clicks per
          pageview with users randomized), use the delta method or a bootstrap over users.
        </Formula>
        <SubHeading>Many metrics: control the false discoveries</SubHeading>
        <p>
          A scorecard has dozens of metrics and slices. At α = 0.05 each, 20 null metrics produce at least one false alarm 64% of the time
          (1 − 0.95²⁰). Two standard fixes:
        </p>
        <MultipleTesting />
        <CompareTable
          head={["", "Bonferroni", "Benjamini–Hochberg"]}
          rows={[
            ["Controls", "Family-wise error: P(any false positive) ≤ α", "False discovery rate: E[false / discoveries] ≤ α"],
            ["Rule", "Reject if p < α/m", "Sort p; find largest i with p₍ᵢ₎ ≤ iα/m; reject 1..i"],
            ["Power", "Low when m is large", "Much higher; scales with the number of real effects"],
            ["Use for", "A few decision-critical metrics", "Exploratory scorecards, many segments"],
          ]}
        />
        <SubHeading>Guardrails and the decision</SubHeading>
        <p>
          The decision isn&apos;t &quot;primary metric significant → ship&quot;. Check the split (SRM) first, then the primary metric, then every
          guardrail against its pre-agreed tolerance. Practice on four real-looking scorecards:
        </p>
        <ShipItScorecard />
        <CodeBlock
          title="Analysis in Python: z-test, CI and BH correction"
          code={`from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep
from statsmodels.stats.multitest import multipletests
from scipy.stats import chisquare

# SRM check first
chisquare([n_a, n_b], f_exp=[(n_a + n_b) / 2] * 2).pvalue   # alarm if < 0.001

# Primary metric
z, p = proportions_ztest([conv_b, conv_a], [n_b, n_a])
lo, hi = confint_proportions_2indep(conv_b, n_b, conv_a, n_a, compare="diff")

# Secondary metrics: control the false discovery rate
reject, p_adj, _, _ = multipletests(p_values, alpha=0.05, method="fdr_bh")`}
          highlightLines={[6]}
        />
      </Section>

      <Section id="cuped" title="Variance reduction with CUPED" eyebrow="Advanced">
        <p>
          Much of the variance in a user metric is just &quot;who the user is&quot;: heavy users stay heavy. CUPED (Controlled-experiment Using
          Pre-Experiment Data) subtracts the part of the metric that a pre-experiment covariate already predicts:
        </p>
        <Formula
          label="CUPED"
          tex={String.raw`Y^{\text{cuped}}_i = Y_i - \theta\,(X_i - \bar X),\qquad \theta = \frac{\operatorname{Cov}(X, Y)}{\operatorname{Var}(X)},\qquad \operatorname{Var}\big(Y^{\text{cuped}}\big) = (1-\rho^2)\operatorname{Var}(Y)`}
          where={[
            [String.raw`X_i`, "the same metric for user i before the experiment"],
            [String.raw`\theta`, "regression slope of Y on X (pooled over both arms)"],
            [String.raw`\rho`, "correlation between X and Y"],
          ]}
        >
          X was measured before randomization, so it can&apos;t be affected by the treatment and has the same mean in both arms: the adjustment changes
          the variance but not the expected difference. With ρ = 0.7 you remove 49% of the variance, as if you had doubled your traffic.
        </Formula>
        <CupedDemo />
        <Callout kind="note">
          <p>
            CUPED is regression adjustment: it&apos;s the same as the treatment coefficient in <code>y ~ treatment + x_pre</code>. Users with no
            pre-period data (new users) get X imputed (e.g. the mean) plus a missing-indicator. The covariate must be pre-treatment; adjusting for
            anything the treatment can move reintroduces bias.
          </p>
        </Callout>
        <CompareTable
          head={["Pitfall", "Symptom", "Fix"]}
          rows={[
            ["Peeking", "Early 'wins' that vanish", "Fixed horizon, sequential design or always-valid p-values"],
            ["SRM", "Arm sizes off from the configured split", "Stop, find the assignment/logging bug, rerun"],
            ["Novelty / primacy", "Effect decays or grows over days", "Run full weeks, plot daily effect, check new users"],
            ["Multiple testing", "One random metric or segment 'wins'", "Pre-register the OEC; BH or Bonferroni for the rest"],
            ["Interference (network, marketplace)", "Treatment spills into control", "Cluster randomization, switchback or geo experiments"],
            ["Unit mismatch", "CIs too narrow on ratio metrics", "Delta method or bootstrap by randomization unit"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Sample size", body: "n ≈ 16·p(1−p)/δ² per arm for α = 0.05 and 80% power. Halving the MDE quadruples n." },
            { title: "Check the split first", body: "SRM chi-square test, alarm at p < 0.001. SRM means the results are untrustworthy, period." },
            { title: "Don't peek and stop", body: "Daily looks for 4 weeks turn a 5% false-positive rate into roughly 27%. Use a fixed horizon or a sequential design." },
            { title: "Time effects", body: "Novelty fades, change aversion recovers. Run whole weeks and look at the daily effect curve." },
            { title: "Many metrics", body: "One primary OEC; guardrails with tolerances; BH for exploratory metrics, Bonferroni for a few critical ones." },
            { title: "CUPED", body: "Regress out a pre-period covariate: variance drops by ρ², equivalent to 1/(1−ρ²) × the traffic." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Walk me through how you'd design an A/B test for a new one-click checkout button.",
            a: (
              <p>
                Hypothesis: one-click checkout raises purchase conversion. Primary metric: purchases per user (not button clicks). Guardrails: refund
                rate, revenue per user, latency, error rate. Randomize by user, 50/50. Pick α = 0.05, 80% power and an MDE the business cares about (say
                +2% relative on a 5% baseline), compute n, and convert to days at current traffic, rounded up to whole weeks. Pre-register the analysis,
                check SRM before reading metrics, and decide once at the planned end.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Baseline conversion is 10%. You want to detect a lift to 11% with α = 0.05 and 80% power. How many users, and how long with 20,000 visitors a day?",
            a: (
              <p>
                Rule of thumb: 16·p(1−p)/δ² = 16 × 0.09 / 0.01² = 14,400 per arm; the exact two-proportion formula gives about 14,750. That&apos;s
                ~29,500 users total, about 1.5 days of traffic, but I&apos;d still run at least a full week to cover weekday/weekend behavior and
                novelty. If the PM wants to detect 10% → 10.5%, it becomes ~57,800 per arm.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "On day 3 the dashboard shows p = 0.01 for the treatment. The PM wants to ship now. What do you say?",
            a: (
              <p>
                That p-value assumes we looked once at the planned sample size. Checking daily and stopping at the first dip below 0.05 inflates the
                false-positive rate to 20–30%. Day 3 is also before a full weekly cycle and likely inflated by novelty. Unless we pre-registered a
                sequential design with alpha spending, we continue to the planned end. If the effect is real, it will still be there; if it was noise,
                we just avoided shipping it.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The experiment shows 50.6% of users in treatment and 49.4% in control with 400,000 users. Anything wrong?",
            a: (
              <p>
                Yes. Expected 200,000 each; observed 202,400 vs 197,600. χ² = 2 × 2,400² / 200,000 = 57.6, p ≈ 3 × 10⁻¹⁴. That&apos;s a sample ratio
                mismatch. Don&apos;t interpret any metric: find the cause (redirects dropping users, bot filtering, crashes before logging, an
                assignment bug, users switching arms), fix it, and rerun.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A redesigned feed shows +6% engagement in week 1, +3% in week 2. How do you tell a novelty effect from a real effect?",
            a: (
              <p>
                Plot the daily (not cumulative) treatment effect; a steady decline suggests novelty. Split users by first-exposure date and compare
                their effect at the same tenure; look at new users, who have no prior habit. If the curve flattens to a positive plateau, that plateau
                is the long-run effect. Extend the test or keep a holdout to measure it weeks later. Report the stabilized effect, not the average
                including the bump.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You tracked 25 metrics; the primary is flat but 2 secondary metrics are significant at p < 0.05. How do you report it?",
            a: (
              <p>
                With 25 metrics you expect about 1.25 false positives under the null, so 2 is barely above noise. The pre-registered primary metric is
                flat, so the experiment did not show a win. Apply BH (or Bonferroni if they&apos;re decision-critical) to the secondary metrics; if they
                survive, treat them as hypotheses for a follow-up test with those metrics as primary, not as a reason to ship.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you A/B test a feature in a two-sided marketplace (riders and drivers) or a social network?",
            a: (
              <p>
                Units interfere: treated riders take drivers away from control riders, and treated users message control users. That biases a
                user-level test (often overstating the effect). Use cluster randomization (by city, by social cluster), switchback designs that
                alternate treatment over time in a region, or geo experiments; then analyze at the cluster level, accepting fewer effective units and
                wider CIs. Variance reduction matters even more there.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is CUPED and why doesn't it bias the treatment effect?",
            a: (
              <p>
                It replaces Y with Y − θ(X − X̄), where X is the same metric measured before the experiment and θ = Cov(X, Y)/Var(X). Because X is
                pre-treatment, randomization makes its mean equal across arms in expectation, so the adjustment term has the same expected value in
                both arms and cancels in the difference. Variance drops by a factor (1 − ρ²): with ρ = 0.7, the test needs about half the users.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
