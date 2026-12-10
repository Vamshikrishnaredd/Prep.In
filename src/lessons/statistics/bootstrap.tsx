import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BootstrapVsFormula, ResamplingMachine, UniqueFraction, WhenBootstrapFails } from "./widgets/bootstrap";

export default function Bootstrap() {
  return (
    <>
      <Lead>
        <p>
          The bootstrap answers &quot;how uncertain is this number?&quot; for almost any statistic, without a formula: medians, percentiles, ratios,
          AUCs, model metrics. Interviewers ask it to see whether you understand sampling variability itself, and whether you know the cases where the
          trick breaks. You&apos;ll resample balls by hand, race bootstrap intervals against the textbook formula, derive the famous 63.2%, and break
          the bootstrap on purpose.
        </p>
      </Lead>

      <Section id="idea" title="The idea: let the sample stand in for the population" eyebrow="Basics">
        <p>
          A statistic varies because the sample varies. If we could draw many samples from the population we&apos;d just look at the spread of the
          statistic across them. We can&apos;t, so the bootstrap (Efron, 1979) does the next best thing: it treats the sample as if it were the
          population and draws new samples <em>from the sample</em>, of the same size, with replacement.
        </p>
        <StepsList
          items={[
            { title: "Resample", body: "Draw n observations from your n data points with replacement. Some appear twice or more, some not at all." },
            { title: "Recompute", body: "Compute the statistic on the resample: θ*₁." },
            { title: "Repeat", body: "Do it B times (1,000–10,000) to get θ*₁ … θ*_B: the bootstrap distribution." },
            { title: "Read off uncertainty", body: "Its standard deviation estimates the SE; its 2.5th and 97.5th percentiles give a 95% percentile interval." },
          ]}
        />
        <ResamplingMachine />
        <Formula
          label="Bootstrap standard error and percentile interval"
          tex={String.raw`\widehat{\operatorname{SE}}_{\text{boot}} = \sqrt{\frac{1}{B-1}\sum_{b=1}^{B}\big(\hat\theta^*_b - \bar\theta^*\big)^2}, \qquad \text{CI}_{95\%} = \big[\hat\theta^*_{(0.025)},\; \hat\theta^*_{(0.975)}\big]`}
          where={[
            [String.raw`\hat\theta^*_b`, "the statistic computed on resample b"],
            [String.raw`\bar\theta^*`, "the average of the B bootstrap statistics"],
            [String.raw`\hat\theta^*_{(q)}`, "the q-quantile of the bootstrap distribution"],
          ]}
        >
          The logic is an analogy: the sample is to the population as a resample is to the sample. If the sample resembles the population, the
          resample-to-sample variation mimics the sample-to-population variation. B only controls Monte Carlo noise; the real limit is n.
        </Formula>
        <QuickCheck
          question="Why must bootstrap resamples be drawn WITH replacement?"
          options={[
            "To make the resamples larger than the original sample",
            "Without replacement, every resample of size n is just a reordering of the original, so the statistic would never vary",
            "Because sampling with replacement removes outliers",
            "It's only a computational shortcut; without replacement works the same",
          ]}
          answer={1}
          explanation={
            <>
              Drawing n out of n without replacement returns the same set every time, so the mean, median, anything order-free, is identical in every
              resample and the &quot;bootstrap SE&quot; is zero. Replacement is what injects the sample-to-sample variability we want to mimic.
            </>
          }
        />
      </Section>

      <Section id="vs-formula" title="Bootstrap vs the formula" eyebrow="Core">
        <p>
          For the mean we already have a formula, <Tex>{String.raw`\bar x \pm t_{0.975,\,n-1}\, s/\sqrt n`}</Tex>, which leans on the central limit
          theorem. For a median, a 90th percentile, a ratio of two means, or a model&apos;s AUC, there&apos;s no tidy formula, and that is where the
          bootstrap earns its keep. But it is not magic. Test both on skewed revenue data:
        </p>
        <BootstrapVsFormula />
        <p>
          In our simulation with this lognormal population, the t-interval covers the true mean about 85% of the time at n = 10, 89% at n = 30 and
          92% at n = 100; the percentile bootstrap does slightly worse (about 81%, 88%, 92%). Both rely on the sample looking like the population, and
          a small sample from a skewed distribution rarely contains the rare big spenders that drive the mean.
        </p>
        <CompareTable
          head={["Bootstrap interval", "How", "When to use"]}
          rows={[
            ["Percentile", "Quantiles of θ*", "Simple default; fine for roughly symmetric, unbiased statistics"],
            ["Basic (pivotal)", "2θ̂ − quantiles of θ*", "Corrects the direction of skew; rarely better in practice"],
            ["BCa", "Percentile, adjusted for bias and skewness (acceleration)", "Best general-purpose choice; scipy's default"],
            ["Bootstrap-t", "Resample the studentized statistic (θ* − θ̂)/SE*", "Most accurate when you can estimate SE inside each resample"],
          ]}
        />
        <CodeBlock
          title="Bootstrap in Python: by hand and with scipy"
          code={`import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
x = np.array([3, 5, 6, 8, 9, 12, 14, 18, 25, 41])

# By hand: B resamples of size n, with replacement
B = 10_000
idx = rng.integers(0, len(x), size=(B, len(x)))
boot_medians = np.median(x[idx], axis=1)
se = boot_medians.std(ddof=1)
lo, hi = np.percentile(boot_medians, [2.5, 97.5])

# scipy: BCa interval by default
res = stats.bootstrap((x,), np.median, n_resamples=10_000, method="BCa", random_state=rng)
res.confidence_interval, res.standard_error`}
          highlightLines={[9, 10]}
        />
        <Callout kind="tip" title="A/B tests and ratio metrics">
          <p>
            For metrics like clicks per pageview, where users are randomized but pageviews are analyzed, resample <em>users</em> (the randomization
            unit), not pageviews, and recompute the ratio in each resample. Resampling pageviews treats correlated views from one user as independent
            and gives intervals that are too narrow. The delta method is the analytic alternative.
          </p>
        </Callout>
      </Section>

      <Section id="632" title="Why only about 63.2% of points make it in" eyebrow="Core">
        <p>
          A resample has n slots but typically far fewer than n distinct points. The probability that a particular point is never picked in n draws is
          a classic interview calculation:
        </p>
        <Formula
          label="Out-of-bag probability"
          tex={String.raw`P(\text{point } i \text{ never drawn}) = \Big(1-\frac1n\Big)^n \;\xrightarrow{\,n\to\infty\,}\; e^{-1} \approx 0.368, \qquad E[\text{distinct fraction}] = 1-\Big(1-\frac1n\Big)^n \approx 0.632`}
        >
          Each draw misses point i with probability 1 − 1/n, and the n draws are independent. The limit is the definition of e. Already at n = 10 the
          expected fraction is 65.1%, and at n = 100 it is 63.4%.
        </Formula>
        <UniqueFraction />
        <p>
          This number matters beyond trivia. Random forests train each tree on a bootstrap sample, so every tree has about 36.8% of the data it never
          saw: the <strong>out-of-bag</strong> points give a free validation estimate. It is also why the bootstrap distribution of the maximum looks
          so strange, as the next section shows.
        </p>
      </Section>

      <Section id="failures" title="When the bootstrap fails" eyebrow="Advanced">
        <p>
          The bootstrap works when the statistic is a smooth function of the data and the sample is large enough to resemble the population. Break
          either condition and it gives confident nonsense. The textbook counterexample is the maximum:
        </p>
        <WhenBootstrapFails />
        <p>
          The sample maximum appears in a resample whenever that one point is drawn at least once, which happens with probability{" "}
          <Tex>{String.raw`1-(1-1/n)^n \approx 63.2\%`}</Tex>. So the bootstrap distribution puts 63% of its mass on a single value, while the true
          sampling distribution is continuous and sits mostly <em>above</em> the sample maximum. No resample can ever exceed it.
        </p>
        <SubHeading>The failure list</SubHeading>
        <ul>
          <li>
            <strong>Extremes and boundaries:</strong> max, min, extreme quantiles, parameters at the edge of their range.
          </li>
          <li>
            <strong>Tiny samples:</strong> with n = 5 there are only 126 distinct resamples, and the sample can&apos;t represent the tails.
          </li>
          <li>
            <strong>Heavy tails:</strong> for the mean of an infinite-variance distribution (Cauchy, some revenue data), the bootstrap is inconsistent.
          </li>
          <li>
            <strong>Dependent data:</strong> resampling single points from a time series destroys autocorrelation; use the block bootstrap (resample
            contiguous blocks) or resample whole clusters.
          </li>
          <li>
            <strong>Non-smooth statistics:</strong> the median of very small samples is lumpy (you saw it in the first widget).
          </li>
        </ul>
        <QuickCheck
          question="You bootstrap the 99th percentile of page-load times from 200 requests. What's the main concern?"
          options={[
            "None: the bootstrap works for any statistic",
            "The 99th percentile depends on the 2–3 largest values; resamples can't produce values beyond the observed maximum, so the interval is too narrow and unstable",
            "The bootstrap distribution will be exactly normal, which is wrong for percentiles",
            "You must resample without replacement for percentiles",
          ]}
          answer={1}
          explanation={
            <>
              An extreme quantile is driven by a handful of points, which is the same failure mode as the maximum. Collect more data, use a parametric
              tail model (e.g. a fitted extreme-value or log-normal tail), or report a less extreme percentile with an honest interval.
            </>
          }
        />
        <Callout kind="note" title="Parametric bootstrap">
          <p>
            If you trust a model, resample from the <em>fitted model</em> instead of the data: fit θ̂, simulate new datasets from f(x | θ̂), refit on
            each. It handles small samples better when the model is right, and is how many likelihood-ratio tests get their p-values when asymptotic
            theory is shaky.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Recipe", body: "Resample n from n with replacement, recompute, repeat B times; SD = SE, percentiles = CI." },
            { title: "Why it works", body: "Plug-in principle: the empirical distribution stands in for the population. Accuracy is limited by n, not B." },
            { title: "Where it shines", body: "Medians, percentiles, ratios, correlations, AUC, any model metric without a formula." },
            { title: "63.2%", body: "Each resample has ~1 − 1/e of the distinct points; the other 36.8% are out-of-bag (random-forest validation)." },
            { title: "Intervals", body: "Percentile is the default; BCa corrects bias and skew; bootstrap-t is the most accurate when feasible." },
            { title: "Failure modes", body: "Extremes (max, high quantiles), tiny n, infinite variance, dependent data (use block/cluster bootstrap)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain the bootstrap in one minute.",
            a: (
              <p>
                To see how much a statistic would vary across samples, we pretend our sample is the population. We draw a new sample of the same size
                from it with replacement, recompute the statistic, and repeat thousands of times. The spread of those values estimates the standard
                error, and their 2.5th and 97.5th percentiles give a 95% confidence interval, all without a formula.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What fraction of the original observations appears in a bootstrap sample, on average?",
            a: (
              <p>
                Each observation is missed with probability (1 − 1/n)<sup>n</sup>, which tends to 1/e ≈ 0.368. So about 63.2% of the distinct
                observations appear, some of them multiple times. Random forests use the remaining ~36.8% as out-of-bag validation data.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you get a confidence interval for the median session length in an A/B test difference?",
            a: (
              <p>
                Bootstrap by user within each arm independently: resample treatment users with replacement, resample control users with replacement,
                compute median(treatment) − median(control), repeat ~10,000 times, and take the 2.5th/97.5th percentiles (or BCa). Resample users, not
                sessions, because sessions from the same user are correlated. If 0 is outside the interval, the difference is significant at 5%.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Does increasing the number of bootstrap resamples B make the confidence interval narrower?",
            a: (
              <p>
                No. B only reduces Monte Carlo noise in estimating the bootstrap distribution; the interval converges to a fixed width determined by
                the data. Only a larger sample size n makes it narrower. Use B ≈ 1,000 for SEs and 5,000–10,000 for percentile or BCa intervals so the
                tail quantiles are stable.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Bootstrap vs permutation test: what's the difference?",
            a: (
              <p>
                The bootstrap estimates the sampling distribution of a statistic (for SEs and CIs) by resampling with replacement within each group.
                A permutation test builds the null distribution for a hypothesis test by shuffling group labels without replacement, which simulates
                &quot;no difference between groups&quot;. Use the bootstrap to quantify uncertainty, permutation to get an exact-ish p-value for
                &quot;is there any effect&quot;.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "When does the bootstrap fail? Give a concrete example.",
            a: (
              <p>
                For the maximum of a Uniform(0, θ) sample: the bootstrap max equals the sample max with probability 1 − (1 − 1/n)<sup>n</sup> ≈ 63%,
                and can never exceed it, while the true sampling distribution is continuous and lies above the sample max. Other failures: extreme
                quantiles, very small n, heavy tails with infinite variance (the bootstrap of the mean is inconsistent), and dependent data, where
                i.i.d. resampling destroys the correlation (use block or cluster bootstrap).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you bootstrap a time series, e.g. daily revenue, to get a CI for the mean?",
            a: (
              <p>
                Resampling individual days breaks autocorrelation and understates the SE (positively correlated days carry less information than
                independent ones). Use a moving-block bootstrap: cut the series into overlapping blocks of length ℓ (long enough to capture the
                dependence, e.g. a week or more for weekly seasonality), sample blocks with replacement, and concatenate to length n. The stationary
                bootstrap randomizes the block length to keep the resampled series stationary.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
