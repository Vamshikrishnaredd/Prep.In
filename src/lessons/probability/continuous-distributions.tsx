import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BetaCoin, HistogramToDensity, MemorylessLab, PdfExplorer, ZScoreDuel } from "./widgets/continuous-distributions";

export default function ContinuousDistributions() {
  return (
    <>
      <Lead>
        <p>
          Continuous random variables are where interviewers find out whether you really understand probability: &quot;What is P(X = 3)?&quot;, &quot;Can a
          density be bigger than 1?&quot;, &quot;Why is the exponential memoryless?&quot;. After this lesson you&apos;ll read a density as probability per
          unit, move between a PDF and its CDF, standardize any normal in your head, and know the five continuous distributions that keep showing up in
          data science.
        </p>
      </Lead>

      <Section id="density" title="Probability is area, not height" eyebrow="Basics">
        <p>
          A discrete variable puts a lump of probability on each value: P(die = 3) = 1/6. A continuous variable, like a waiting time or a height, can take
          any value in an interval. There are uncountably many values, so no single one can carry positive probability. Instead, probability is spread out
          by a <strong>density</strong> <Tex>f(x)</Tex>, and you get probability by measuring <em>area</em> under it.
        </p>
        <Formula
          label="Probability density function (PDF)"
          tex={String.raw`P(a < X < b) = \int_a^b f(x)\,dx, \qquad f(x) \ge 0, \qquad \int_{-\infty}^{\infty} f(x)\,dx = 1`}
          where={[
            [String.raw`f(x)`, "density at x: how thickly probability is packed there"],
            [String.raw`\int_a^b`, "area under f between a and b"],
          ]}
        >
          The only rules: the density is never negative and the total area is 1. Nothing says f(x) must be at most 1.
        </Formula>
        <PdfExplorer />
        <p>
          The lower panel is the <strong>cumulative distribution function</strong>. It is the running total of area from the left, so it climbs from 0 to 1,
          steeply where the density is high and flat where the density is zero.
        </p>
        <Formula
          label="Cumulative distribution function (CDF)"
          tex={String.raw`F(x) = P(X \le x) = \int_{-\infty}^{x} f(t)\,dt, \qquad f(x) = F'(x), \qquad P(a < X \le b) = F(b) - F(a)`}
        >
          Density is the slope of the CDF; the CDF is the accumulated area of the density. Any interval probability is one subtraction of two CDF values,
          which is exactly what <code>scipy.stats</code> and every Φ-table give you.
        </Formula>
        <QuickCheck
          question="X ~ Uniform(0, 0.5). What is the density f(0.2)?"
          options={["0.5", "2, and nothing is wrong with that", "Impossible: densities can't exceed 1", "0, because P(X = 0.2) = 0"]}
          answer={1}
          explanation={
            <>
              The density is flat at 1/(0.5 − 0) = 2 so that the total area is 2 × 0.5 = 1. A density is probability <em>per unit of x</em>, so it can be any
              non-negative number. Option D mixes up the two ideas: P(X = 0.2) is 0, but the density there is 2.
            </>
          }
        />
        <Callout kind="pitfall">
          <p>
            For continuous X, single points have probability zero, so <Tex>{String.raw`P(X \le b) = P(X < b)`}</Tex> and you can be relaxed about strict vs
            non-strict inequalities. Not so for discrete variables: for a binomial, <Tex>{String.raw`P(X \le 3) - P(X < 3) = P(X = 3) > 0`}</Tex>. Off-by-one
            errors in discrete tail probabilities are a classic interview slip.
          </p>
        </Callout>
      </Section>

      <Section id="what-density-means" title="What a density value actually means" eyebrow="See it">
        <p>
          If density is not probability, what is it? Zoom in on a tiny window of width <Tex>h</Tex> around x. The area of that sliver is about height ×
          width, so the density is the probability of the window divided by its width:
        </p>
        <Formula
          label="Density as a limit"
          tex={String.raw`f(x) = \lim_{h \to 0} \frac{P(x < X < x + h)}{h} \qquad\Longrightarrow\qquad P(x < X < x + h) \approx f(x)\,h`}
        >
          Density has units of probability per unit of x: per minute, per centimeter, per dollar. Change units and the density rescales while every
          probability stays the same. Heights ~ N(170 cm, 10 cm) peak at 0.0399 per cm; the same people measured in meters peak at 3.99 per meter.
        </Formula>
        <p>
          The histogram below makes this concrete. A histogram scaled to &quot;proportion per bin&quot; depends on how wide you make the bins. Divide by the
          bin width and the dependence disappears: what remains is the density.
        </p>
        <HistogramToDensity />
        <Callout kind="intuition">
          <p>
            Densities are for <em>comparing</em>, not counting. <Tex>{String.raw`f(x_1)/f(x_2)`}</Tex> tells you how much more likely X is to land in a tiny
            window near <Tex>{String.raw`x_1`}</Tex> than in an equally tiny window near <Tex>{String.raw`x_2`}</Tex>. That is exactly how likelihoods work:
            maximum likelihood multiplies densities of the observed points, even though each point has probability zero.
          </p>
        </Callout>
      </Section>

      <Section id="normal" title="The normal curve, z-scores and 68–95–99.7" eyebrow="Core">
        <p>
          The normal distribution is the default model for anything that is a sum of many small independent effects (that is the central limit theorem,
          next lesson). Two numbers describe it completely: the center μ and the spread σ.
        </p>
        <Formula
          label="Normal density"
          tex={String.raw`f(x) = \frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right), \qquad X \sim \mathcal N(\mu, \sigma^2)`}
          where={[
            [String.raw`\mu`, "mean = median = mode (the center)"],
            [String.raw`\sigma`, "standard deviation (the inflection points sit at μ ± σ)"],
            [String.raw`\frac{1}{\sigma\sqrt{2\pi}}`, "normalizing constant so the area is 1"],
          ]}
        />
        <p>
          Every normal is the standard normal <Tex>{String.raw`Z \sim \mathcal N(0, 1)`}</Tex> after shifting and stretching. Subtract the mean, then
          measure the distance in units of σ: that number is the <strong>z-score</strong>. It is how you compare scores from tests with different scales.
        </p>
        <Formula
          label="Standardization"
          tex={String.raw`Z = \frac{X - \mu}{\sigma} \sim \mathcal N(0,1), \qquad P(X \le x) = \Phi\!\left(\frac{x-\mu}{\sigma}\right)`}
          where={[
            [String.raw`z`, "how many standard deviations x lies above (+) or below (−) the mean"],
            [String.raw`\Phi`, "the standard normal CDF, the only table you ever need"],
          ]}
        />
        <ZScoreDuel />
        <p>
          The <strong>68–95–99.7 rule</strong>: a normal variable lands within 1, 2 and 3 standard deviations of its mean with probability 68.27%, 95.45% and
          99.73%. Because the curve is symmetric, the leftover tail splits evenly: about 16% lies above μ + σ and 2.3% above μ + 2σ. Remember this is a
          property of the normal only. In the PDF explorer, ±1 SD on an exponential captures 86.5%.
        </p>
        <Callout kind="tip">
          <p>
            Memorize a handful of Φ values and you can answer most normal questions without a calculator: <Tex>{String.raw`\Phi(1) = 0.841`}</Tex>,{" "}
            <Tex>{String.raw`\Phi(1.645) = 0.95`}</Tex>, <Tex>{String.raw`\Phi(1.96) = 0.975`}</Tex>, <Tex>{String.raw`\Phi(2) = 0.977`}</Tex>,{" "}
            <Tex>{String.raw`\Phi(2.576) = 0.995`}</Tex>. The 1.645 and 1.96 are the one- and two-sided 5% cutoffs behind every confidence interval.
          </p>
        </Callout>
        <CodeBlock
          title="Normal probabilities with scipy"
          code={`from scipy import stats

X = stats.norm(loc=170, scale=10)   # heights in cm: mean 170, sd 10

X.pdf(170)                 # density at the mean, NOT a probability
X.cdf(190) - X.cdf(160)    # P(160 < X < 190) = Φ(2) − Φ(−1)
X.ppf(0.975)               # 97.5th percentile = 170 + 1.96·10
X.sf(190)                  # upper tail P(X > 190) = 1 − cdf`}
          output={`0.0399
0.8186
189.6
0.0228`}
          highlightLines={[6]}
        />
      </Section>

      <Section id="exponential" title="Exponential waits and memorylessness" eyebrow="Core">
        <p>
          If events happen at random at a constant average rate λ (customers arriving, servers failing, requests hitting an API), the time until the next
          event is <strong>exponential</strong>. Its survival function, the chance you are still waiting at time x, decays exponentially:
        </p>
        <Formula
          label="Exponential distribution"
          tex={String.raw`f(x) = \lambda e^{-\lambda x}, \quad F(x) = 1 - e^{-\lambda x}, \quad P(X > x) = e^{-\lambda x}, \qquad E[X] = \tfrac{1}{\lambda},\ \operatorname{Var}(X) = \tfrac{1}{\lambda^2}`}
          where={[
            [String.raw`\lambda`, "rate: events per unit time"],
            [String.raw`1/\lambda`, "mean wait (scipy's scale parameter)"],
          ]}
        />
        <p>
          Its signature property is <strong>memorylessness</strong>: if you have already waited s minutes, the extra wait has the same distribution as a
          fresh one. The proof is one line, because the survival function turns sums into products:
        </p>
        <Formula
          label="Memorylessness"
          tex={String.raw`P(X > s + t \mid X > s) = \frac{P(X > s+t)}{P(X > s)} = \frac{e^{-\lambda (s+t)}}{e^{-\lambda s}} = e^{-\lambda t} = P(X > t)`}
        >
          Conditioning on X &gt; s throws away the part of the curve left of s and rescales what remains by 1/P(X &gt; s). For the exponential, the rescaled
          tail is an exact copy of the original curve. Watch that happen below, then try the other two distributions.
        </Formula>
        <MemorylessLab />
        <QuickCheck
          question="A server's time to failure is exponential with mean 100 days. It has been running for 300 days. What is its expected additional lifetime?"
          options={["100 days", "Close to 0: it's overdue", "400 days", "33 days"]}
          answer={0}
          explanation={
            <>
              Memorylessness: given survival to day 300, the remaining life is again Exponential with mean 100. The model says the server doesn&apos;t age. If
              real servers do wear out, that&apos;s evidence against the exponential model (a Weibull with shape &gt; 1 has an increasing failure rate), not a
              reason to bend the math.
            </>
          }
        />
        <SubHeading>Waiting for more than one event: the gamma</SubHeading>
        <p>
          The time until the k-th event of the same random process is a sum of k independent exponential gaps. That sum is a <strong>gamma</strong>{" "}
          distribution, which you can explore in the PDF explorer above:
        </p>
        <Formula
          label="Gamma distribution (shape k, scale θ)"
          tex={String.raw`f(x) = \frac{x^{k-1} e^{-x/\theta}}{\Gamma(k)\,\theta^{k}}, \quad x > 0, \qquad E[X] = k\theta,\ \operatorname{Var}(X) = k\theta^2`}
        >
          With k = 1 it is the exponential (θ = 1/λ). As k grows it becomes more symmetric and bell-shaped, a preview of the central limit theorem: it is a
          sum of k i.i.d. pieces.
        </Formula>
        <Callout kind="note">
          <p>
            The exponential is the <em>only</em> memoryless continuous distribution (the geometric is the only discrete one). Together with the Poisson they
            describe one process from three angles: counts in a window of length t are Poisson(λt), gaps between events are Exponential(λ), and the time to
            the k-th event is Gamma(k, θ = 1/λ).
          </p>
        </Callout>
      </Section>

      <Section id="beta" title="Beta: a distribution over probabilities" eyebrow="Advanced">
        <p>
          Sometimes the unknown quantity is itself a probability: a coin&apos;s bias, an ad&apos;s click-through rate, a conversion rate in an A/B test. The
          beta distribution lives on [0, 1], so it is the natural way to express a belief about such a number.
        </p>
        <Formula
          label="Beta distribution"
          tex={String.raw`f(p) = \frac{p^{\alpha-1}(1-p)^{\beta-1}}{B(\alpha,\beta)},\ \ 0 \le p \le 1, \qquad E[p] = \frac{\alpha}{\alpha+\beta}, \qquad \operatorname{Var}(p) = \frac{\alpha\beta}{(\alpha+\beta)^2(\alpha+\beta+1)}`}
          where={[
            [String.raw`\alpha, \beta`, "shape parameters; α = β = 1 is the flat Uniform(0, 1)"],
            [String.raw`B(\alpha,\beta)`, "the beta function, a normalizing constant"],
          ]}
        />
        <p>
          The beta pairs perfectly with coin-flip data. The likelihood of h heads and t tails is <Tex>{String.raw`p^h(1-p)^t`}</Tex>, which has the same shape
          as the beta density, so multiplying them just adds exponents. A Beta prior plus Bernoulli data gives a Beta posterior. That property is called{" "}
          <strong>conjugacy</strong>:
        </p>
        <Formula
          label="Beta–binomial update"
          tex={String.raw`\text{Beta}(\alpha, \beta)\ \xrightarrow{\ h \text{ heads},\ t \text{ tails}\ }\ \text{Beta}(\alpha + h,\ \beta + t), \qquad E[p \mid \text{data}] = \frac{\alpha + h}{\alpha + \beta + h + t}`}
        />
        <BetaCoin />
        <Callout kind="intuition">
          <p>
            In the posterior mean the prior behaves like <strong>pseudo-counts</strong>: α extra heads and β extra tails added to the real data. A flat Beta(1,
            1) gives (h + 1)/(n + 2), Laplace&apos;s rule of succession, which keeps a brand-new ad with 1 click in 1 view from being ranked at 100%. This is
            the engine behind Bayesian A/B tests and Thompson sampling.
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="Picking a distribution, and sampling from any of them" eyebrow="In practice">
        <CompareTable
          head={["Distribution", "Support", "Mean", "Variance", "Reach for it when"]}
          rows={[
            ["Uniform(a, b)", "[a, b]", "(a + b)/2", "(b − a)²/12", "No value in a range is favored; random number generators"],
            ["Normal(μ, σ²)", "all reals", "μ", "σ²", "Sums and averages, measurement error"],
            ["Exponential(λ)", "[0, ∞)", "1/λ", "1/λ²", "Time between random events; memoryless waits"],
            ["Gamma(k, θ)", "(0, ∞)", "kθ", "kθ²", "Time to the k-th event; positive, right-skewed amounts"],
            ["Beta(α, β)", "[0, 1]", "α/(α + β)", "αβ / ((α+β)²(α+β+1))", "Uncertainty about a probability or rate"],
          ]}
        />
        <p>
          One more idea ties every continuous distribution back to the uniform. If <Tex>{String.raw`U \sim \text{Uniform}(0,1)`}</Tex>, then{" "}
          <Tex>{String.raw`X = F^{-1}(U)`}</Tex> has CDF F, because <Tex>{String.raw`P(F^{-1}(U) \le x) = P(U \le F(x)) = F(x)`}</Tex>. This is{" "}
          <strong>inverse transform sampling</strong>. For the exponential, solving <Tex>{String.raw`u = 1 - e^{-\lambda x}`}</Tex> gives{" "}
          <Tex>{String.raw`x = -\ln(1-u)/\lambda`}</Tex>:
        </p>
        <CodeBlock
          title="Exponential samples from uniform ones (inverse transform)"
          code={`import numpy as np
rng = np.random.default_rng(0)

lam = 2.0
u = rng.uniform(size=1_000_000)
x = -np.log(1 - u) / lam             # F⁻¹(u) for Exponential(λ)

print(x.mean(), x.var())             # theory: 1/λ = 0.5, 1/λ² = 0.25
print((x > 1).mean(), np.exp(-lam))  # P(X > 1) vs e^(−λ)
print((x[x > 0.5] - 0.5).mean())     # memoryless: still ≈ 0.5`}
          output={`0.5006 0.2511
0.1357 0.1353
0.5007`}
          highlightLines={[6]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Area, not height", body: "P(a < X < b) = ∫ f = F(b) − F(a). P(X = x) = 0 for every single x." },
            { title: "Density = probability per unit", body: "f(x)·h ≈ P(x < X < x + h). It can exceed 1; it has units; it rescales when units change." },
            { title: "Standardize", body: "z = (x − μ)/σ turns any normal question into Φ(z). 68–95–99.7 within 1, 2, 3σ (normal only)." },
            { title: "Key quantiles", body: "Φ(1) = 0.841, Φ(1.645) = 0.95, Φ(1.96) = 0.975, Φ(2) = 0.977, Φ(2.576) = 0.995." },
            { title: "Exponential", body: "Mean 1/λ, P(X > t) = e^(−λt), memoryless. Sum of k of them is Gamma(k, 1/λ)." },
            { title: "Beta", body: "Belief about a probability. Beta(α, β) + h heads, t tails → Beta(α + h, β + t)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "X is continuous. What is P(X = 2)? Then how can its density at 2 equal 3?",
            a: (
              <p>
                P(X = 2) = 0: a single point has zero width, so zero area under the density. The density f(2) = 3 is not a probability; it says that
                tiny windows near 2 carry probability ≈ 3 × width. For example, X ~ Uniform(1.9, 2.2333) has density 3 everywhere on its support. Densities must
                be non-negative and integrate to 1, nothing more.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Adult heights are N(170 cm, 10² cm²). What fraction of people are between 160 and 190 cm?",
            a: (
              <p>
                Standardize: 160 → z = −1 and 190 → z = 2. So P = Φ(2) − Φ(−1) = 0.9772 − 0.1587 = <strong>0.819</strong>. Sanity check with the empirical
                rule: half of 95.4% (0 to 2σ) plus half of 68.3% (−1σ to 0) = 47.7% + 34.1% = 81.8%.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "IQ is N(100, 15²). What score marks the top 5%?",
            a: (
              <p>
                We need the 95th percentile: <Tex>{String.raw`x = \mu + z_{0.95}\,\sigma = 100 + 1.645 \times 15 \approx 124.7`}</Tex>. Common slip: using 1.96,
                which is the cutoff for the top 2.5% (two-sided 5%). In code: <code>stats.norm(100, 15).ppf(0.95)</code>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Prove the exponential distribution is memoryless. Name a real waiting time where that assumption would be wrong.",
            a: (
              <>
                <p>
                  <Tex>{String.raw`P(X > s+t \mid X > s) = e^{-\lambda(s+t)}/e^{-\lambda s} = e^{-\lambda t} = P(X > t)`}</Tex>. Equivalently, the hazard rate
                  f(x)/P(X &gt; x) = λ is constant: the chance of the event in the next instant never depends on how long you&apos;ve waited.
                </p>
                <p>
                  It fails whenever things age or reveal type: mechanical parts wear out (increasing hazard, Weibull with shape &gt; 1), a scheduled bus gets
                  closer the longer you wait, while times to reply or to churn often have decreasing hazard (heavy tails: the longer it&apos;s been, the
                  longer it&apos;ll be).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "You only have a Uniform(0, 1) random number generator. How do you sample from an exponential with rate λ? How does this generalize?",
            a: (
              <p>
                Inverse transform sampling: set <Tex>{String.raw`X = -\ln(1-U)/\lambda`}</Tex> (or <Tex>{String.raw`-\ln U/\lambda`}</Tex>, since 1 − U is also
                uniform). In general <Tex>{String.raw`X = F^{-1}(U)`}</Tex> has CDF F because{" "}
                <Tex>{String.raw`P(F^{-1}(U) \le x) = P(U \le F(x)) = F(x)`}</Tex>. When F⁻¹ has no closed form (e.g. the normal) you use a numerical inverse,
                or special methods such as Box–Muller or rejection sampling.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "X ~ Exp(λ₁) and Y ~ Exp(λ₂) are independent. What is the distribution of min(X, Y), and what is P(X < Y)?",
            a: (
              <p>
                <Tex>{String.raw`P(\min > t) = P(X > t)P(Y > t) = e^{-(\lambda_1+\lambda_2)t}`}</Tex>, so the minimum is Exp(λ₁ + λ₂): competing random
                processes merge, rates add. And{" "}
                <Tex>{String.raw`P(X < Y) = \int_0^\infty \lambda_1 e^{-\lambda_1 x} e^{-\lambda_2 x}\,dx = \frac{\lambda_1}{\lambda_1+\lambda_2}`}</Tex>. Example:
                two servers failing at rates 1 and 3 per year: the first failure comes after 1/4 year on average, and it&apos;s the slow one with probability
                1/4.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A new ad got 7 clicks in 10 impressions. With a uniform prior on its click-through rate, what is your posterior? Why not just report 70%?",
            a: (
              <p>
                Beta(1, 1) + 7 clicks + 3 non-clicks = <strong>Beta(8, 4)</strong>: mean 8/12 = 0.667 and a 95% credible interval of about 0.39 to 0.89.
                Ten impressions are almost no evidence; the raw 70% would rank a lucky new ad above proven ones. The posterior mean shrinks small samples
                toward the prior (use a prior fit to historical CTRs in practice), and sampling from the posterior (Thompson sampling) balances exploring
                new ads with exploiting good ones.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "X has a continuous CDF F. What is the distribution of F(X), and where is that useful?",
            a: (
              <p>
                Uniform(0, 1): <Tex>{String.raw`P(F(X) \le u) = P(X \le F^{-1}(u)) = F(F^{-1}(u)) = u`}</Tex>. This probability integral transform is why
                p-values are uniform when the null hypothesis is true (so 5% fall below 0.05), why inverse transform sampling works, and it underlies Q–Q
                plots and copulas, which glue arbitrary marginals together through their uniform-transformed values.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
