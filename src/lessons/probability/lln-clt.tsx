import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AbTestClt, CltAccuracy, CltMachine, LlnPaths } from "./widgets/lln-clt";

export default function LlnClt() {
  return (
    <>
      <Lead>
        <p>
          Two theorems make statistics possible. The <strong>law of large numbers</strong> says averages settle down to the true mean; the{" "}
          <strong>central limit theorem</strong> says how they wobble on the way: like a normal curve with width σ/√n. Every confidence interval, z-test and
          A/B test readout leans on them. After this lesson you&apos;ll be able to state both precisely, say what they need, and spot when they fail.
        </p>
      </Lead>

      <Section id="lln" title="Averages settle down: the law of large numbers" eyebrow="Basics">
        <p>
          Take independent draws <Tex>{String.raw`X_1, X_2, \dots`}</Tex> from the same distribution with mean μ and standard deviation σ, and track the
          running average <Tex>{String.raw`\bar X_n`}</Tex>. Two facts drive everything: the average is unbiased, and its variance shrinks like 1/n because
          independent errors partly cancel.
        </p>
        <Formula
          label="Mean and spread of a sample average"
          tex={String.raw`\bar X_n = \frac{1}{n}\sum_{i=1}^{n} X_i, \qquad E[\bar X_n] = \mu, \qquad \operatorname{Var}(\bar X_n) = \frac{\sigma^2}{n}, \qquad \operatorname{SD}(\bar X_n) = \frac{\sigma}{\sqrt n}`}
          where={[
            [String.raw`\sigma/\sqrt n`, "the standard error: typical distance of the average from μ"],
            [String.raw`\operatorname{Var}(\sum X_i) = n\sigma^2`, "variances of independent terms add"],
          ]}
        />
        <p>
          Since the spread goes to zero, the average must pile up on μ. Chebyshev&apos;s inequality turns that into the <strong>weak law of large numbers</strong>:
        </p>
        <Formula
          label="Weak law of large numbers"
          tex={String.raw`P\big(|\bar X_n - \mu| \ge \varepsilon\big) \le \frac{\sigma^2}{n\,\varepsilon^2} \;\xrightarrow{\,n\to\infty\,}\; 0 \quad\text{for every } \varepsilon > 0`}
        >
          In words: any fixed miss distance ε becomes arbitrarily unlikely once n is large. (The strong law says more: with probability 1 the running
          average converges. It only needs E|X| &lt; ∞, not a finite variance.)
        </Formula>
        <LlnPaths />
        <QuickCheck
          question="A fair coin has come up 60 heads in its first 100 flips. You flip it 10,000 more times. What do you expect the excess (heads minus half the flips) to be at the end?"
          options={["About 0: the coin catches up", "About +10: the past excess stays, future flips add nothing on average", "About −10: it overcorrects", "About +1,000: the streak continues"]}
          answer={1}
          explanation={
            <>
              The future 10,000 flips have expected excess 0, so the expected final excess is still +10. Yet the <em>proportion</em> goes from 0.60 to
              (60 + 5,000)/10,100 ≈ 0.501. The law of large numbers works by <strong>swamping</strong> the early luck, not by compensating for it. Believing
              the coin &quot;owes&quot; tails is the gambler&apos;s fallacy.
            </>
          }
        />
      </Section>

      <Section id="clt" title="Why averages look normal: the central limit theorem" eyebrow="Core">
        <p>
          The LLN says where the average ends up. The CLT describes the <em>shape</em> of its fluctuations: whatever distribution the individual draws come
          from, as long as it has finite variance, the standardized average looks like a standard normal when n is large.
        </p>
        <Formula
          label="Central limit theorem (i.i.d., finite variance)"
          tex={String.raw`\frac{\bar X_n - \mu}{\sigma/\sqrt n} \;\xrightarrow{\ d\ }\; \mathcal N(0,1) \qquad\text{so, for large } n,\qquad \bar X_n \approx \mathcal N\!\left(\mu, \frac{\sigma^2}{n}\right),\quad \sum_{i=1}^n X_i \approx \mathcal N(n\mu,\ n\sigma^2)`}
          where={[
            [String.raw`\xrightarrow{d}`, "convergence in distribution: the CDFs converge"],
            [String.raw`\sigma^2 < \infty`, "the one condition you must not forget"],
          ]}
        >
          Notice what is <em>not</em> required: the data need not be normal, symmetric or even continuous. Coin flips, die rolls and waiting times all work.
        </Formula>
        <CltMachine />
        <QuickCheck
          question="According to the CLT, what becomes approximately normal as the sample size n grows?"
          options={[
            "The data: with enough observations, any population becomes normal",
            "The distribution of the sample mean across repeated samples",
            "Both the data and the sample mean",
            "Neither, unless the population is normal to begin with",
          ]}
          answer={1}
          explanation={
            <>
              A histogram of 10,000 exponential waiting times still looks exponential; collecting more data only sharpens your view of that skewed shape. What
              turns normal is the <em>sampling distribution of the average</em>: the histogram of x̄ over many hypothetical repeats of the study, exactly what
              the right-hand panel above shows.
            </>
          }
        />
        <SubHeading>What the CLT needs, and the Cauchy counterexample</SubHeading>
        <p>
          The classic version needs independent, identically distributed draws with <strong>finite variance</strong>. Versions exist for non-identical
          draws (Lindeberg) and weakly dependent data, but the finite-variance condition is not decoration. Pick <strong>Cauchy</strong> in the machine
          above: it has such heavy tails that neither its mean nor its variance exists, and the average of n Cauchy draws is <em>again</em> standard
          Cauchy, exactly as spread out as a single draw. Averaging buys you nothing.
        </p>
        <Callout kind="pitfall">
          <p>
            Real data can behave &quot;almost Cauchy&quot;: revenue per user, file sizes, insurance claims and social-network degrees often have tails so heavy
            that the variance is huge or effectively infinite. Then the sample mean converges painfully slowly and normal-theory intervals undercover. Trim
            or winsorize, log-transform, compare medians, or bootstrap instead.
          </p>
        </Callout>
      </Section>

      <Section id="how-large" title="How large is “large enough”?" eyebrow="Advanced">
        <p>
          &quot;n ≥ 30&quot; is folklore, not a theorem. How fast the CLT kicks in depends on how skewed the population is. For a sum of i.i.d. terms the
          skewness shrinks like 1/√n, and the Berry–Esseen theorem bounds the worst-case error of the normal approximation the same way:
        </p>
        <Formula
          label="Speed of convergence"
          tex={String.raw`\operatorname{skew}(\bar X_n) = \frac{\gamma}{\sqrt n}, \qquad \sup_x \left| P\!\left(\tfrac{\bar X_n-\mu}{\sigma/\sqrt n} \le x\right) - \Phi(x)\right| \;\le\; \frac{C\,\rho}{\sigma^3\sqrt n}`}
          where={[
            [String.raw`\gamma`, "skewness of one observation (2 for the exponential)"],
            [String.raw`\rho = E|X-\mu|^3`, "third absolute central moment"],
            [String.raw`C`, "a universal constant, below 0.48"],
          ]}
        >
          Twice the skew needs four times the data for the same accuracy. Symmetric populations converge fast; rare events and heavy right tails converge
          slowly.
        </Formula>
        <CltAccuracy />
        <p>
          For an exponential population, n = 30 still leaves 5.9% in the right tail and 3.7% in the left, where a symmetric normal promises 5% and 5%. A
          conversion rate of 1% is worse: with n = 100 there is about one expected conversion, the count of successes is a lumpy, lopsided Poisson-like
          variable, and the normal approximation is simply wrong. A common rule for proportions is to want at least about 10 expected successes and 10
          expected failures (np ≥ 10 and n(1 − p) ≥ 10).
        </p>
      </Section>

      <Section id="why-it-matters" title="Why it matters: intervals and A/B tests" eyebrow="In practice">
        <p>
          The CLT lets you make probability statements about an average without knowing the population&apos;s shape. Plug the sample standard deviation s
          in for σ and you get the standard large-sample confidence interval:
        </p>
        <Formula
          label="Large-sample 95% confidence interval for a mean"
          tex={String.raw`\bar x \pm 1.96\,\frac{s}{\sqrt n} \qquad\qquad \text{difference of two proportions: } (\hat p_B - \hat p_A) \pm 1.96\sqrt{\frac{\hat p_A(1-\hat p_A)}{n_A} + \frac{\hat p_B(1-\hat p_B)}{n_B}}`}
        >
          1.96 is the 97.5th percentile of N(0, 1): it leaves 2.5% in each tail. Halving the interval&apos;s width takes four times the data, because the width
          scales as 1/√n.
        </Formula>
        <AbTestClt />
        <CodeBlock
          title="A two-proportion z-test, by hand"
          code={`import numpy as np
from scipy import stats

n_a, conv_a = 8000, 800      # 10.0% conversion
n_b, conv_b = 8000, 880      # 11.0% conversion

p_a, p_b = conv_a / n_a, conv_b / n_b
p_pool = (conv_a + conv_b) / (n_a + n_b)
se_pool = np.sqrt(p_pool * (1 - p_pool) * (1/n_a + 1/n_b))
z = (p_b - p_a) / se_pool                    # CLT: z ~ N(0, 1) under H0
p_value = 2 * stats.norm.sf(abs(z))

se = np.sqrt(p_a*(1-p_a)/n_a + p_b*(1-p_b)/n_b)
ci = (p_b - p_a - 1.96*se, p_b - p_a + 1.96*se)
print(round(z, 2), round(p_value, 3), np.round(ci, 4))`}
          output={`2.06 0.039 [0.0005 0.0195]`}
          highlightLines={[10]}
        />
        <CompareTable
          head={["", "Law of large numbers", "Central limit theorem"]}
          rows={[
            ["Says", "x̄ₙ → μ", "(x̄ₙ − μ)/(σ/√n) → N(0, 1)"],
            ["Answers", "Where does the average end up?", "How is the error distributed on the way?"],
            ["Needs", "Finite mean (E|X| < ∞)", "Finite variance (σ² < ∞)"],
            ["Fails for", "Cauchy (no mean)", "Cauchy; very heavy tails converge too slowly to rely on"],
            ["Used for", "Monte Carlo estimates, frequencies → probabilities", "Confidence intervals, z/t-tests, A/B test sizing"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Standard error", body: "SD(x̄) = σ/√n. Four times the data halves the error." },
            { title: "LLN", body: "x̄ₙ → μ. It works by swamping early luck, not compensating it: the raw excess grows like √n." },
            { title: "CLT", body: "x̄ₙ ≈ N(μ, σ²/n) for large n, whatever the population's shape, if σ² < ∞." },
            { title: "Not the data", body: "The CLT is about the sampling distribution of the mean. The data keep their own shape." },
            { title: "How large n?", body: "Depends on skew: skew(x̄) = γ/√n. For proportions want np ≥ 10 and n(1 − p) ≥ 10." },
            { title: "Failure modes", body: "Cauchy has no mean: averages never settle. Heavy tails and dependence slow or break both theorems." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "State the law of large numbers and the central limit theorem in one sentence each. How do they differ?",
            a: (
              <p>
                LLN: the sample mean of i.i.d. draws converges to the true mean μ as n grows. CLT: the error of the sample mean, scaled by √n/σ, converges in
                distribution to a standard normal, so x̄ ≈ N(μ, σ²/n). The LLN gives the destination; the CLT gives the size (σ/√n) and shape (normal) of the
                fluctuations around it, which is what you need for intervals and tests.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "You want to cut the width of a confidence interval in half. How much more data do you need?",
            a: (
              <p>
                Four times as much. The width is proportional to σ/√n, so halving it needs √n to double, i.e. n to quadruple. Cutting it to a tenth needs
                100× the data, which is why precision gets expensive fast.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Does the CLT require the data to be normally distributed? What does it require?",
            a: (
              <p>
                No. The classic statement needs i.i.d. observations with finite variance; the population can be skewed, discrete or bimodal. Extensions allow
                non-identical (Lindeberg condition) or weakly dependent observations. What breaks it: infinite variance (Cauchy, some Pareto tails), strong
                dependence (time series with long memory, clustered users), or too small an n relative to the skewness.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Roll a fair die 100 times. Approximately what is P(sum ≥ 380)?",
            a: (
              <p>
                One roll has μ = 3.5 and σ² = 35/12 ≈ 2.917. The sum has mean 350 and SD √(100 × 2.917) ≈ 17.08. With a continuity correction,{" "}
                <Tex>{String.raw`P(S \ge 380) \approx P\big(Z \ge (379.5 - 350)/17.08\big) = P(Z \ge 1.73) \approx 0.042`}</Tex>. The exact value (by
                convolution) is 0.0420; without the correction you&apos;d get 0.039.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A colleague says 'n = 30 is enough for the CLT' about revenue per user. What's your answer?",
            a: (
              <p>
                It depends on the skew, and revenue is extremely skewed: most users pay 0, a few pay thousands. The skewness of the mean only falls like γ/√n,
                so with γ in the tens you need thousands of users before normal-theory intervals have the coverage they claim, and a few whales can dominate
                the mean. Check by simulation or bootstrap, consider winsorizing or a log transform, or test a more robust metric (conversion, median spend).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the distribution of the average of n i.i.d. standard Cauchy variables? What does that say about the LLN and CLT?",
            a: (
              <p>
                It is standard Cauchy again, for every n. The characteristic function of a standard Cauchy is <Tex>{String.raw`e^{-|t|}`}</Tex>, and the mean
                has <Tex>{String.raw`\big(e^{-|t|/n}\big)^n = e^{-|t|}`}</Tex>. So averaging doesn&apos;t concentrate anything: the LLN fails because E|X| = ∞,
                and the CLT fails because the variance doesn&apos;t exist. (It is a stable distribution: sums rescale by n, not √n.)
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Baseline conversion is 10%. Roughly how many users per arm do you need to detect a lift to 11% with 80% power at α = 0.05 (two-sided)?",
            a: (
              <p>
                By the CLT the observed difference is normal with SE ≈ √((0.1·0.9 + 0.11·0.89)/n). We need the true lift to sit 1.96 + 0.84 standard errors
                from zero: <Tex>{String.raw`n \approx \frac{(1.96 + 0.84)^2\,(0.09 + 0.0979)}{0.01^2} \approx 14{,}750`}</Tex> users per arm (about 29,500
                total). Note the 1/δ² scaling: detecting a 0.5-point lift would need four times as many.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why does the standard error shrink as 1/√n and not 1/n? What happens if the observations are positively correlated?",
            a: (
              <p>
                Independent errors partly cancel: the variance of a sum of n independent terms is nσ², so its SD is σ√n, and dividing by n gives σ/√n. With
                a common pairwise correlation ρ,{" "}
                <Tex>{String.raw`\operatorname{Var}(\bar X) = \frac{\sigma^2}{n}\big(1 + (n-1)\rho\big) \to \rho\,\sigma^2`}</Tex>, which does not go to
                zero: more data stops helping. That is why clustered data (many events per user, repeated measures) need cluster-robust standard errors, and
                why randomizing by user but analyzing by page view overstates significance.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
