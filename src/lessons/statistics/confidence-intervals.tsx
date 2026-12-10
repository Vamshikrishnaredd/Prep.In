import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { TrueFalseQuiz } from "./widgets/_shared-a";
import { HundredStudies, ProportionCI, WidthLab, ZvsT } from "./widgets/confidence-intervals";

export default function ConfidenceIntervals() {
  return (
    <>
      <Lead>
        <p>
          A point estimate without an interval is half an answer. Interviewers love confidence intervals because almost everyone can compute one and
          far fewer can say what the 95% actually promises. Here you will watch the promise being kept (and broken) across hundreds of simulated
          studies, then learn the dials that set an interval&apos;s width, when to use t instead of z, and why the textbook interval for a proportion
          is quietly bad.
        </p>
      </Lead>

      <Section id="building" title="From standard error to interval" eyebrow="Basics">
        <p>
          The sampling distribution of <Tex>{String.raw`\bar x`}</Tex> is approximately normal, centered on <Tex>\mu</Tex>, with SD equal to the
          standard error. So 95% of the time <Tex>{String.raw`\bar x`}</Tex> lands within 1.96 SE of <Tex>\mu</Tex>. Flip that sentence around and
          you get an interval that contains <Tex>\mu</Tex> 95% of the time:
        </p>
        <Formula
          label="Confidence interval for a mean"
          tex={String.raw`\bar x \;\pm\; z^{*}\,\frac{\sigma}{\sqrt n}\quad(\sigma\text{ known}),\qquad \bar x \;\pm\; t^{*}_{n-1}\,\frac{s}{\sqrt n}\quad(\sigma\text{ estimated})`}
          where={[
            [String.raw`z^{*}`, "1.645 for 90%, 1.960 for 95%, 2.576 for 99%"],
            [String.raw`t^{*}_{n-1}`, "the same quantile of a t distribution with n − 1 df"],
            [String.raw`\sigma/\sqrt n`, "standard error of the mean"],
            [String.raw`z^{*}\cdot\mathrm{SE}`, "the margin of error"],
          ]}
        >
          1.96 is simply the point with 2.5% of a standard normal beyond it on each side: <Tex>{String.raw`\Phi^{-1}(0.975)`}</Tex>.
        </Formula>
        <HundredStudies />
        <p>
          Two things stand out. Each individual interval is a coin that has already landed: it either contains <Tex>\mu</Tex> or it doesn&apos;t.
          And the intervals move from study to study while <Tex>\mu</Tex> stays put. The randomness lives in the interval, not in the parameter.
        </p>
      </Section>

      <Section id="interpretation" title="What “95% confident” really means" eyebrow="Core">
        <Callout kind="definition">
          <p>
            A 95% confidence interval is produced by a <strong>procedure</strong> that, over repeated samples, captures the true parameter 95% of the
            time. &quot;95% of intervals built this way cover μ.&quot; After you compute one specific interval, like [97.0, 109.4], the 95% describes
            the method&apos;s track record, not a probability that μ is in this particular range.
          </p>
        </Callout>
        <TrueFalseQuiz
          title="True or false? The interpretation traps"
          items={[
            {
              statement: <>We computed a 95% CI of [97.0, 109.4]. There is a 95% probability that μ lies in [97.0, 109.4].</>,
              answer: false,
              why: (
                <>
                  In the frequentist framework μ is fixed, so this interval either contains it (probability 1) or not (probability 0). The 95% is the
                  long-run hit rate of the procedure. A Bayesian credible interval does make the probability statement, given a prior.
                </>
              ),
            },
            {
              statement: <>If we repeated the study many times, about 95% of the intervals computed this way would contain μ.</>,
              answer: true,
              why: <>That is exactly the definition, and it is what the 100-studies figure shows.</>,
            },
            {
              statement: <>95% of the individual data points fall inside the 95% confidence interval for the mean.</>,
              answer: false,
              why: (
                <>
                  The CI is about the <em>mean</em> and shrinks like 1/√n; with large n it contains a tiny fraction of the data. A range meant to contain
                  95% of future individual values is a prediction interval, which is roughly √(n + 1) times wider.
                </>
              ),
            },
            {
              statement: <>If we repeated the study, there is a 95% chance the new sample mean would land inside our current interval.</>,
              answer: false,
              why: (
                <>
                  Our interval is centered on our x̄, not on μ, and the new x̄ has its own noise. For a z interval the true capture probability averages
                  about 83%, not 95%.
                </>
              ),
            },
            {
              statement: <>Keeping everything else fixed, a 99% CI is wider than a 95% CI computed from the same data.</>,
              answer: true,
              why: <>More confidence needs a bigger net: z* grows from 1.96 to 2.576, so the interval is 31% wider.</>,
            },
            {
              statement: <>A 95% CI for a difference that excludes 0 corresponds to a two-sided test rejecting H₀: difference = 0 at α = 0.05.</>,
              answer: true,
              why: (
                <>
                  Intervals and tests are two views of the same calculation: the CI is the set of null values the test would not reject. This duality
                  holds exactly when both use the same standard error and distribution.
                </>
              ),
            },
          ]}
        />
      </Section>

      <Section id="width" title="What controls the width" eyebrow="Core">
        <p>
          The margin of error is a product of three things, and each one is a decision or a fact about the world: how confident you insist on
          being (<Tex>{String.raw`z^*`}</Tex>), how noisy the measurement is (<Tex>\sigma</Tex>), and how much data you collect (<Tex>n</Tex>).
          Solving the margin formula for n gives the most-used sample-size formula in practice:
        </p>
        <Formula label="Sample size for a target margin E" tex={String.raw`E = z^{*}\frac{\sigma}{\sqrt n}\quad\Longrightarrow\quad n = \Big(\frac{z^{*}\sigma}{E}\Big)^2`} />
        <WidthLab />
        <QuickCheck
          question="Your 95% interval is too wide. Which change cuts its width in half?"
          options={["Double n", "Switch to a 90% interval", "Quadruple n", "Halve the confidence level to 47.5%"]}
          answer={2}
          explanation={
            <>
              Width ∝ 1/√n, so quadrupling n halves it. Dropping to 90% only shrinks it by 1.645/1.96 ≈ 16%, and buys narrowness by accepting more
              misses, which is not the same as being more precise. Reducing σ (better measurement, variance reduction such as CUPED) is the other real
              lever.
            </>
          }
        />
      </Section>

      <Section id="t-intervals" title="z or t? Small samples pay a tax" eyebrow="Core">
        <p>
          Replacing the unknown <Tex>\sigma</Tex> with <Tex>s</Tex> adds a second source of randomness: some samples get an unluckily small{" "}
          <Tex>s</Tex>, making their intervals too narrow. Gosset (writing as &quot;Student&quot;) worked out the exact correction for normal data:
        </p>
        <Formula
          label="Student's t"
          tex={String.raw`T = \frac{\bar x - \mu}{s/\sqrt n} \sim t_{n-1}\quad\text{if } x_i \overset{iid}{\sim}\mathcal N(\mu,\sigma^2)`}
        >
          The t distribution has heavier tails than the normal, so its critical values are larger: t* = 2.776 with 4 df vs 1.96. As df grows the
          tails thin and t approaches z; by 30 df t* = 2.042.
        </Formula>
        <ZvsT />
        <CompareTable
          head={["", "z interval", "t interval"]}
          rows={[
            ["Use when", "σ truly known (rare), or a large-sample proportion", "σ estimated from the data: almost always"],
            ["Critical value (95%)", "1.960", "2.776 (n = 5), 2.262 (n = 10), 2.045 (n = 30)"],
            ["Exact if", "Data normal, or n large (CLT)", "Data normal; robust for moderate n unless heavily skewed"],
            ["For skewed data, small n", "Unreliable", "Unreliable too: bootstrap or transform"],
          ]}
        />
        <Callout kind="pitfall">
          <p>
            The t interval&apos;s exactness assumes normal data. With n = 10 and strongly skewed data (revenue per user), neither z nor t intervals
            reach their nominal coverage. Use a bootstrap interval, analyze log values, or collect more data.
          </p>
        </Callout>
      </Section>

      <Section id="proportions" title="Intervals for a proportion" eyebrow="Advanced">
        <p>
          A conversion rate is a mean of 0s and 1s, so the same recipe applies with SE <Tex>{String.raw`\sqrt{\hat p(1-\hat p)/n}`}</Tex>. That is
          the <strong>Wald interval</strong>, the one in most textbooks. It has a serious flaw: when <Tex>{String.raw`\hat p`}</Tex> is near 0 or 1,
          or n is small, the estimated SE is wrong exactly when it matters, and coverage collapses.
        </p>
        <Formula
          label="Wald vs Wilson"
          tex={String.raw`\text{Wald: } \hat p \pm z\sqrt{\frac{\hat p(1-\hat p)}{n}} \qquad \text{Wilson: } \frac{\hat p + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat p(1-\hat p)}{n} + \frac{z^2}{4n^2}}}{1+\frac{z^2}{n}}`}
        >
          Wilson inverts the score test: it finds every p for which the observed p̂ would not be surprising, using the SE at that p rather than at
          p̂. Its center is pulled toward 1/2, which keeps it inside [0, 1] and never gives zero width.
        </Formula>
        <ProportionCI />
        <p>
          Wilson&apos;s average coverage stays close to 95% across p; Clopper–Pearson (built from exact binomial tail probabilities) guarantees at
          least 95% everywhere and pays for it with extra width. In practice: use Wilson (or Agresti–Coull) for reporting, and never trust Wald for
          small counts.
        </p>
        <Callout kind="tip" title="The rule of three">
          <p>
            Zero events in n trials? The Wald interval is [0, 0], which is absurd. A quick 95% upper bound is <Tex>3/n</Tex>: 0 failures in 300
            launches means the failure rate is plausibly as high as 1%. It comes from solving <Tex>{String.raw`(1-p)^n = 0.05`}</Tex>, since{" "}
            <Tex>{String.raw`-\ln 0.05 \approx 3`}</Tex>.
          </p>
        </Callout>
        <SubHeading>In code</SubHeading>
        <CodeBlock
          title="Mean and proportion intervals with SciPy and statsmodels"
          code={`from scipy import stats
from statsmodels.stats.proportion import proportion_confint

# Mean: n = 25, x̄ = 103.2, s = 15  ->  t interval with 24 df
stats.t.interval(0.95, df=24, loc=103.2, scale=15 / 25**0.5)
# (97.01, 109.39)

# Proportion: 3 conversions out of 40 visitors
p_hat, n, z = 3 / 40, 40, stats.norm.ppf(0.975)
se = (p_hat * (1 - p_hat) / n) ** 0.5
(p_hat - z * se, p_hat + z * se)                        # Wald: (-0.007, 0.157), below 0!
proportion_confint(3, 40, alpha=0.05, method="wilson")  # Wilson: (0.026, 0.199)
proportion_confint(3, 40, alpha=0.05, method="beta")    # Clopper–Pearson: (0.016, 0.204)
stats.binomtest(3, 40).proportion_ci(method="wilson")   # same Wilson interval, SciPy only`}
          highlightLines={[12]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Recipe", body: "estimate ± critical value × SE. Mean: x̄ ± t*ₙ₋₁·s/√n. z* = 1.645 / 1.96 / 2.576 for 90 / 95 / 99%." },
            { title: "Meaning", body: "95% of intervals built this way cover the true value. Not a 95% probability for one computed interval." },
            { title: "Width", body: "2·z*·σ/√n. Quadruple n to halve it. Sample size for margin E: n = (z*σ/E)²." },
            { title: "t vs z", body: "Estimating σ → t with n − 1 df, fatter tails, wider intervals; nearly z beyond ~30 df." },
            { title: "Proportions", body: "Wald undercovers near 0/1 and for small n. Use Wilson. Zero events: 95% upper bound ≈ 3/n." },
            { title: "Duality", body: "A 95% CI excludes θ₀ exactly when a two-sided test at α = 0.05 rejects θ = θ₀." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain a 95% confidence interval to a product manager in one or two sentences.",
            a: (
              <p>
                &quot;It is a range built by a method that captures the true value in 95% of studies. Our range, 2.1% to 3.4% lift, is our best
                statement of what values are consistent with the data; anything inside is plausible, and values outside it are not well supported.&quot;
                Avoid saying &quot;95% chance the true lift is in this range&quot; unless you are presenting a Bayesian credible interval.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "How do you make a confidence interval narrower?",
            a: (
              <p>
                Collect more data (width ∝ 1/√n, so 4× data halves it), reduce noise (better measurement, stratification, variance-reduction methods
                like CUPED, paired designs), or accept a lower confidence level (narrower but misses more often, so that one is a trade, not an
                improvement).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When would you use a t interval instead of a z interval, and does it matter at n = 200?",
            a: (
              <p>
                Whenever σ is estimated from the sample, which is nearly always. The t distribution accounts for the extra uncertainty in s. At n = 200
                (199 df) t* = 1.972 vs 1.960, a 0.6% difference: irrelevant. At n = 5 it is 2.776 vs 1.960, and using z would give only about 88%
                coverage for normal data.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Two groups' 95% confidence intervals overlap. Can you conclude the difference isn't significant?",
            a: (
              <p>
                No. The SE of a difference is √(SE₁² + SE₂²), which for equal SEs is √2·SE ≈ 1.41·SE, not 2·SE. Two intervals that just touch
                correspond to p ≈ 0.006, and they can overlap by a fair amount while the difference is still significant at 5%. Compute the CI of the
                difference directly. (The converse does hold: if the intervals don&apos;t overlap, the difference is significant at 5%.)
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A new feature had 0 crashes in 500 sessions. What can you say about the crash rate?",
            a: (
              <p>
                The point estimate 0 is not the story. A 95% upper bound from the rule of three is 3/500 = 0.6% (exactly, 1 − 0.05^(1/500) ≈ 0.597%).
                So the data are consistent with a crash rate anywhere from 0 to about 0.6%. The Wald interval would be [0, 0], which is why you should
                use Wilson or Clopper–Pearson for rare events.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why does the Wald interval for a proportion have poor coverage, even for fairly large n?",
            a: (
              <p>
                It plugs p̂ into the SE, so samples with p̂ near 0 or 1 get an SE that is far too small, and the normal approximation to a discrete,
                skewed binomial is poor in the tails. Because the binomial is discrete, coverage also oscillates with p and n (Brown, Cai and DasGupta,
                2001, show &quot;unlucky&quot; (n, p) pairs well below 95% even for n in the hundreds). The Wilson interval inverts the score test,
                using the SE at the hypothesized p, which fixes most of the problem.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the difference between a confidence interval, a prediction interval and a credible interval?",
            a: (
              <p>
                A confidence interval covers a fixed <em>parameter</em> in a stated fraction of repeated samples. A prediction interval covers a{" "}
                <em>future observation</em>; for a normal mean it is x̄ ± t*·s·√(1 + 1/n), which does not shrink to zero as n grows because individual
                noise remains. A Bayesian credible interval treats the parameter as random and contains it with the stated posterior probability, given
                the prior and the data; with flat priors and lots of data it often numerically matches the confidence interval.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
