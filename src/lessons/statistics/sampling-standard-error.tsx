import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BiasedFrame, SamplingMachine, SdVsSe, SqrtNLab } from "./widgets/sampling-standard-error";

export default function SamplingStandardError() {
  return (
    <>
      <Lead>
        <p>
          Every number computed from data is one draw from a lottery: a different sample would have given a different answer. The standard error
          measures how much that answer wobbles, and it is the quiet ingredient inside every confidence interval, p-value and A/B test sample-size
          calculation. After this lesson you can say exactly how the wobble scales with n, why the SD and SE are different things, and why a huge
          sample can still be useless.
        </p>
      </Lead>

      <Section id="sampling-distribution" title="One population, many possible samples" eyebrow="Basics">
        <p>
          A <strong>parameter</strong> describes the population (the true mean <Tex>\mu</Tex>, SD <Tex>\sigma</Tex>, proportion <Tex>p</Tex>) and
          is usually unknown. A <strong>statistic</strong> is computed from a sample (<Tex>{String.raw`\bar x`}</Tex>, <Tex>s</Tex>,{" "}
          <Tex>{String.raw`\hat p`}</Tex>) and is used to estimate it. Because the sample is random, the statistic is a random variable with its own
          distribution: the <strong>sampling distribution</strong>. You never see it directly in real life (you get one sample), but you can build
          it by simulation.
        </p>
        <SamplingMachine />
        <p>Three things to notice in the bottom histogram, because each one is a theorem:</p>
        <ul>
          <li>
            It is centered on <Tex>\mu</Tex>: <Tex>{String.raw`\mathbb E[\bar x] = \mu`}</Tex>, so the sample mean is <strong>unbiased</strong>.
          </li>
          <li>
            Its spread is <Tex>{String.raw`\sigma/\sqrt n`}</Tex>, much narrower than the population.
          </li>
          <li>
            It looks normal even though the population is skewed: the <strong>central limit theorem</strong>. The more skewed the population, the
            larger n must be before the bell shape is convincing (try n = 2 vs n = 30).
          </li>
        </ul>
        <QuickCheck
          question="Session lengths are strongly right-skewed. You take 5,000 random samples of n = 100 users and histogram the 5,000 sample means. What do you expect?"
          options={[
            "The same right skew as the session lengths",
            "A roughly normal bell around the population mean, about σ/10 wide",
            "A uniform distribution, because each sample is equally likely",
            "A bell around the population median",
          ]}
          answer={1}
          explanation={
            <>
              The central limit theorem makes the sample mean approximately normal for large n regardless of the population&apos;s shape (as long as
              σ is finite). It is centered on the population <em>mean</em> (not the median) with SD σ/√100 = σ/10.
            </>
          }
        />
      </Section>

      <Section id="standard-error" title="The standard error and the square-root law" eyebrow="Core">
        <p>
          The <strong>standard error</strong> of a statistic is the standard deviation of its sampling distribution. For the mean of n independent
          observations the derivation takes one line: variances of independent variables add, and scaling by 1/n scales the variance by 1/n².
        </p>
        <Formula
          label="Standard error of the mean"
          tex={String.raw`\operatorname{Var}(\bar x) = \operatorname{Var}\Big(\frac{1}{n}\sum_{i=1}^n x_i\Big) = \frac{1}{n^2}\cdot n\sigma^2 = \frac{\sigma^2}{n} \qquad\Rightarrow\qquad \mathrm{SE}(\bar x) = \frac{\sigma}{\sqrt n} \approx \frac{s}{\sqrt n}`}
          where={[
            [String.raw`\sigma`, "SD of individual observations"],
            [String.raw`n`, "sample size"],
            [String.raw`s/\sqrt n`, "estimated SE, using the sample SD"],
          ]}
        >
          The square root is the whole story: to halve the SE you need four times the data; to cut it by 10× you need 100× the data.
        </Formula>
        <SqrtNLab />
        <SubHeading>Standard errors you should know cold</SubHeading>
        <Formula
          label="Proportion and difference of two means"
          tex={String.raw`\mathrm{SE}(\hat p) = \sqrt{\frac{p(1-p)}{n}}, \qquad \mathrm{SE}(\bar x_1 - \bar x_2) = \sqrt{\frac{\sigma_1^2}{n_1} + \frac{\sigma_2^2}{n_2}}`}
        >
          A proportion is the mean of 0/1 values with variance p(1 − p), so the first formula is the same law in disguise. It is largest at p = 0.5,
          which is why polls plan for the worst case. For independent groups, variances add, so the SE of a difference is bigger than either
          group&apos;s SE.
        </Formula>
        <Callout kind="example">
          <p>
            A pollster wants a 95% margin of error of ±3 points. Worst case p = 0.5: <Tex>{String.raw`1.96\sqrt{0.25/n} = 0.03`}</Tex> gives{" "}
            <Tex>{String.raw`n = 1.96^2 \cdot 0.25 / 0.03^2 \approx 1{,}068`}</Tex>. That is why national polls so often survey about 1,000 people,
            whether the country has 5 million voters or 300 million: the population size barely matters, n does.
          </p>
        </Callout>
        <Callout kind="note" title="Finite population correction">
          <p>
            Sampling <em>without replacement</em> a large fraction of a finite population of size N shrinks the SE by{" "}
            <Tex>{String.raw`\sqrt{(N-n)/(N-1)}`}</Tex>. If you survey all N, the SE is zero. When n is under ~5% of N the correction is negligible.
          </p>
        </Callout>
      </Section>

      <Section id="sd-vs-se" title="SD vs SE: the most common mix-up" eyebrow="Core">
        <p>
          They are both &quot;standard deviations&quot;, of different things. The SD describes how individuals vary; it is a property of the
          population and does not shrink with more data. The SE describes how an <em>estimate</em> varies across hypothetical repeated samples; it
          shrinks like <Tex>{String.raw`1/\sqrt n`}</Tex>.
        </p>
        <SdVsSe />
        <CompareTable
          head={["", "Standard deviation (SD)", "Standard error (SE)"]}
          rows={[
            ["Describes", "Spread of individual values", "Spread of an estimate across repeated samples"],
            ["Formula (mean)", "s = √(Σ(x − x̄)² / (n − 1))", "s / √n"],
            ["As n grows", "Settles at σ", "Shrinks toward 0"],
            ["Use it for", "“How different are users from each other?”", "Error bars, confidence intervals, tests"],
            ["Error bars", "Show variability of the data", "Show precision of the mean (much narrower)"],
          ]}
        />
        <QuickCheck
          question="You go from n = 100 to n = 400 users. What happens to the SD of time-on-site and to the SE of the mean time-on-site?"
          options={[
            "Both halve",
            "SD stays about the same; SE halves",
            "SD halves; SE stays the same",
            "SD stays the same; SE quarters",
          ]}
          answer={1}
          explanation={
            <>
              Users don&apos;t become more alike because you observed more of them, so the SD just estimates σ more precisely. The SE is σ/√n, and
              √400 / √100 = 2, so it halves. Quartering the SE would take 16× the data.
            </>
          }
        />
        <Callout kind="pitfall">
          <p>
            Papers and dashboards that plot &quot;mean ± SE&quot; error bars make the data look far less variable than they are. Always label which
            one you plotted, and remember that SE bars only describe the precision of the mean.
          </p>
        </Callout>
      </Section>

      <Section id="bias" title="Sampling bias: more data can't fix a bad frame" eyebrow="In practice">
        <p>
          Every formula above assumes a <strong>random sample</strong> from the population you care about. The list you actually sample from is the{" "}
          <strong>sampling frame</strong>; when it systematically misses or over-represents groups whose answers differ, the estimate is biased.
          Bias does not shrink with n. Error decomposes cleanly:
        </p>
        <Formula
          label="Mean squared error = bias² + variance"
          tex={String.raw`\mathbb E\big[(\hat\theta-\theta)^2\big] = \underbrace{\big(\mathbb E[\hat\theta]-\theta\big)^2}_{\text{bias}^2} + \underbrace{\operatorname{Var}(\hat\theta)}_{\mathrm{SE}^2}`}
        >
          Increasing n drives the SE² term toward zero; the bias² term stays. A huge biased sample gives a precise, wrong answer.
        </Formula>
        <BiasedFrame />
        <p>Biases worth naming in an interview:</p>
        <ul>
          <li>
            <strong>Selection / coverage bias</strong>: the frame excludes people (landline-only phone surveys, app users only, logged-in users only).
          </li>
          <li>
            <strong>Non-response bias</strong>: who answers differs from who doesn&apos;t (angry customers answer satisfaction surveys).
          </li>
          <li>
            <strong>Self-selection</strong>: opt-in polls, product reviews, volunteers for a beta.
          </li>
          <li>
            <strong>Survivorship bias</strong>: you only see units that made it (funds that still exist, users who didn&apos;t churn).
          </li>
        </ul>
        <Callout kind="example" title="The poll with 2.4 million responses">
          <p>
            In 1936 the <em>Literary Digest</em> mailed about 10 million ballots, drawn largely from car-registration lists, telephone directories
            and its own subscribers, and got about 2.4 million back. It predicted a clear win for Alf Landon. Franklin Roosevelt won about 61% of the
            popular vote. Much smaller quota-based polls, such as George Gallup&apos;s, called the winner correctly. The frame (and who chose to
            reply) was the problem, and 2.4 million responses could not fix it.
          </p>
        </Callout>
        <CodeBlock
          title="Simulate the sampling distribution, then estimate the SE from one sample"
          code={`import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
population = rng.gamma(shape=2, scale=4, size=1_000_000)   # right-skewed: mean 8, SD 5.66
n = 30
means = np.array([rng.choice(population, n).mean() for _ in range(10_000)])
print(round(means.std(), 3), round(population.std() / np.sqrt(n), 3))   # simulated SE vs σ/√n

x = rng.choice(population, n)                 # in real life you get ONE sample
print(round(x.std(ddof=1) / np.sqrt(n), 3), round(stats.sem(x), 3))     # s/√n, same thing

p_hat, m = 0.42, 1200                         # a proportion from 1,200 responses
print(round(np.sqrt(p_hat * (1 - p_hat) / m), 4))`}
          highlightLines={[8, 11]}
          output={`1.034 1.035
1.25 1.25
0.0142`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Sampling distribution", body: "The distribution of a statistic over repeated samples. Its SD is the standard error." },
            { title: "SE of the mean", body: "σ/√n, estimated by s/√n. 4× the data halves the SE; 100× the data cuts it 10×." },
            { title: "Other SEs", body: "Proportion: √(p(1 − p)/n), worst at p = 0.5. Difference of independent means: √(σ₁²/n₁ + σ₂²/n₂)." },
            { title: "SD vs SE", body: "SD = spread of individuals (stable as n grows). SE = uncertainty of the estimate (shrinks with √n)." },
            { title: "CLT", body: "x̄ is approximately normal for large n whatever the population shape; skewed data need larger n." },
            { title: "Bias", body: "MSE = bias² + SE². More data shrinks SE only. Fix bias with a better frame, weighting or design, not volume." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between standard deviation and standard error?",
            a: (
              <p>
                SD measures how spread out individual observations are; it estimates a fixed population property σ. SE is the standard deviation of an
                estimator (like x̄) across repeated samples; for the mean it equals σ/√n. With more data the SD estimate stabilizes while the SE keeps
                shrinking. Use SD to describe data and SE to describe the precision of an estimate.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Your A/B test's confidence interval is ±2%. How many more users do you need to get it to ±1%?",
            a: (
              <p>
                Four times as many in total (3× more than you have), because the width scales with 1/√n. Halving the margin means doubling √n, i.e.
                quadrupling n. That quadratic cost is why detecting small effects is so expensive.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the standard error of the sample mean. Which assumption matters most?",
            a: (
              <p>
                Var(x̄) = Var(Σxᵢ/n) = (1/n²)·ΣVar(xᵢ) = σ²/n, so SE = σ/√n. The step that sums the variances requires the observations to be{" "}
                <em>uncorrelated</em> (independence). Normality is not needed. If observations are positively correlated (repeated measures on the same
                user, clustered data, time series), the true SE is larger and the formula is overconfident.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do national polls of 1,000 people work for a country of 300 million?",
            a: (
              <p>
                The SE of a proportion is √(p(1 − p)/n), which depends on the sample size, not the population size (the finite population correction
                √((N − n)/(N − 1)) is ≈ 1 when n ≪ N). With n ≈ 1,000 the worst-case 95% margin is 1.96·√(0.25/1000) ≈ ±3.1 points. The hard part is
                getting a genuinely random sample (coverage and non-response), not the arithmetic.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A survey with 500,000 responses shows 80% satisfaction. Your manager says the margin of error is tiny so the number is reliable. Respond.",
            a: (
              <p>
                The sampling margin is tiny (about ±0.1 point), but that only covers random sampling error. If the responses are self-selected (e.g.
                an in-app prompt shown to active users), the estimate can be biased by far more than that, and no amount of volume fixes bias: MSE =
                bias² + SE². I&apos;d check who was invited vs who responded, compare respondent demographics or behavior to the full user base,
                reweight if possible, and ideally run a small random-sample survey to calibrate.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Each user contributes about 20 sessions. You compute the SE of mean session length as s/√(number of sessions). What is wrong?",
            a: (
              <p>
                Sessions from the same user are correlated, so they are not 20 independent observations. The effective sample size is smaller and s/√N
                understates the SE. With intra-user correlation ρ and m sessions per user, the variance is inflated by the design effect 1 + (m − 1)ρ;
                with m = 20 and ρ = 0.3 that is 6.7×, so the SE is about 2.6× too small. Fix: aggregate to one number per user, or use cluster-robust
                standard errors, or bootstrap by resampling users rather than sessions.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the standard error of a difference between two independent proportions, and when is it largest?",
            a: (
              <p>
                <Tex>{String.raw`\sqrt{p_1(1-p_1)/n_1 + p_2(1-p_2)/n_2}`}</Tex>. Each term is largest at p = 0.5, so the SE is largest when both rates
                are near 50%; for small rates (a 2% conversion rate) it is much smaller in absolute terms but large <em>relative</em> to the rate, which
                is why tests on rare events need big samples. For a test of no difference you would use the pooled p under the null instead.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
