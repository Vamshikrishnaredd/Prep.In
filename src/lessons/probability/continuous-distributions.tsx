import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BetaCoin, HistogramToDensity, MemorylessLab, PdfExplorer, ZScoreDuel } from "./widgets/continuous-distributions";

/** The bus wait as a flat box: 20 minutes wide, the slice from 5 to 10 coloured. 1 minute = 10 px. */
function BusBoxPicture() {
  return (
    <svg
      viewBox="0 0 240 132"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Flat box from 0 to 20 minutes; the slice 5 to 10 holds 25%"
    >
      <rect x={20} y={40} width={200} height={60} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2} />
      <rect x={70} y={40} width={50} height={60} fill="#fb923c" />
      <line x1={12} y1={100} x2={228} y2={100} stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={95} y={74} fontSize={12} textAnchor="middle" fill="#18181b">
        25%
      </text>
      <text x={120} y={28} fontSize={11} textAnchor="middle" fill="#3730a3">
        whole box = 100%
      </text>
      {[0, 5, 10, 20].map((m) => (
        <text key={m} x={20 + 10 * m} y={114} fontSize={10} textAnchor="middle" fill="#52525b">
          {m}
        </text>
      ))}
      <text x={120} y={128} fontSize={10} textAnchor="middle" fill="#52525b">
        minutes you wait
      </text>
    </svg>
  );
}

export default function ContinuousDistributions() {
  return (
    <>
      <Lead>
        <p>
          A bus leaves every 20 minutes. You walk to the stop without looking at the clock. What is the chance that you wait between 5 and 10
          minutes? And what is the chance that you wait exactly 7 minutes?
        </p>
        <p>
          Waits can take any value in between. So we measure area under a curve.
        </p>
      </Lead>

      <BigIdea
        hook="For things you measure, the chance is the area under a curve, never its height."
        because="A single exact value is a slice with no width, so it has no area. Only a stretch of values can hold some chance, all together 100%."
      >
        <BusBoxPicture />
      </BigIdea>

      <Section id="by-hand" title="Waiting for the bus" eyebrow="Start here">
        <p>
          The bus leaves every 20 minutes and you arrive at a random moment. So your wait is somewhere from 0 to 20 minutes. Equal stretches are equally likely.
        </p>
        <QuickCheck
          kind="predict"
          question="What is the chance that you wait exactly 7 minutes, not a hair more or less?"
          options={["0", "1 in 20", "1 in 2", "7 in 20"]}
          answer={0}
          explanation="0. “About 7 minutes” has a real chance. One exact point has no width."
        />
        <StepsList
          items={[
            { title: "A stretch has a chance", body: "From 5 to 10 minutes is 5 of the 20 minutes. So the chance is 5 ÷ 20 = 25%." },
            {
              title: "Draw it as a flat box",
              body: "Make a box 20 wide whose area is 1, which means 100%. Its height must be 1 ÷ 20 = 0.05, because 20 × 0.05 = 1.",
            },
            { title: "Read the slice", body: "The slice from 5 to 10 is 5 wide and 0.05 high. Its area is 5 × 0.05 = 0.25. That is the same 25%." },
            { title: "Shrink the slice", body: "A slice of width 1 holds 5%. Width 0.1 holds 0.5%. Width 0 holds 0 × 0.05 = 0." },
            {
              title: "Change the unit to hours",
              body: "20 minutes is 1/3 of an hour. The box is now 1/3 wide, so it must be 3 high. A height may be more than 1. The area may not.",
            },
          ]}
        />
        <p>The height is the “chance per minute”: 0.05 means 5% per minute.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The wait: any value that luck picks", "continuous random variable (discrete: separate values)", "X"],
            ["The height of the box: chance per minute", "density, or probability density function (PDF)", "f(x)"],
            ["The chance of waiting at most x minutes: x ÷ 20", "cumulative distribution function (CDF)", "F(x)"],
            ["A flat box: no stretch is favored", "uniform distribution", "Uniform(0, 20)"],
          ]}
        />
      </Section>

      <Section id="density" title="Probability is area, not height" eyebrow="Basics">
        <p>
          A die puts a lump of chance on each face: P(die = 3) = 1/6, where P( ) means “the chance of”. A wait has endlessly many values, so one
          value gets none. Chance is spread like butter on bread. The <strong>density</strong> <Tex>f(x)</Tex> says how thick it is.
        </p>
        <Formula
          label="Probability density function (PDF)"
          tex={String.raw`P(a < X < b) = \int_a^b f(x)\,dx, \qquad f(x) \ge 0, \qquad \int_{-\infty}^{\infty} f(x)\,dx = 1`}
          where={[
            [String.raw`X,\ x,\ a,\ b`, "a number that luck decides, a value of it, and the two ends"],
            [String.raw`f(x)`, "the density at x"],
            [String.raw`\int_a^b \dots dx`, "“integral from a to b”: the area between a and b"],
            [String.raw`\infty`, "infinity: the whole line"],
          ]}
        >
          <strong>In words:</strong> the chance of landing between a and b is the area under the curve there. For the bus, from 5 to 10: 5 × 0.05 =
          0.25. The height is never below 0, the whole area is 1, and the height may pass 1.
        </Formula>
        <p>
          Drag <em>a</em> and <em>b</em> and watch the coloured area.
        </p>
        <PdfExplorer />
        <p>That running total is the <strong>cumulative distribution function</strong>. It climbs from 0 to 1, steeply where the density is high.</p>
        <Formula
          label="Cumulative distribution function (CDF)"
          tex={String.raw`F(x) = P(X \le x) = \int_{-\infty}^{x} f(t)\,dt, \qquad f(x) = F'(x), \qquad P(a < X \le b) = F(b) - F(a)`}
          where={[
            [String.raw`F(x)`, "chance of x or less"],
            [String.raw`t`, "stands for every value up to x"],
            [String.raw`F'(x)`, "“F prime”: the slope of F"],
            [String.raw`\le`, "at most"],
          ]}
        >
          <strong>In words:</strong> for the bus, F(10) − F(5) = 0.50 − 0.25 = 0.25. So one subtraction gives the chance of any stretch. F climbs by 0.05 per
          minute.
        </Formula>
        <QuickCheck
          question="X ~ Uniform(0, 0.5), meaning flat from 0 to 0.5. What is the density f(0.2)?"
          options={["0.5", "2, and nothing is wrong with that", "Impossible: densities can't exceed 1", "0, because P(X = 0.2) = 0"]}
          answer={1}
          explanation={
            <>
              The box is 0.5 wide, so it is 2 high. P(X = 0.2) is 0, but the height there is 2.
            </>
          }
        />
        <Trap
          title="“P(X ≤ 3) and P(X < 3) are always the same”"
          wrong="You count heads in 10 coin flips and write P(X < 3) when the question says “at most 3”."
          right="For a count, P(X ≤ 3) − P(X < 3) = P(X = 3), which is above 0 here. For a continuous X, a single point has chance 0, so ≤ and < give the same answer."
          why="Counts (discrete variables, such as the binomial) put a lump of chance on each value. Continuous ones do not. Interviewers test this."
        />
      </Section>

      <Section id="what-density-means" title="What a density value actually means" eyebrow="See it">
        <p>Cut a very thin slice of width h at x. It is almost a rectangle, so its chance is about height × width.</p>
        <Formula
          label="Density as a limit"
          tex={String.raw`f(x) = \lim_{h \to 0} \frac{P(x < X < x + h)}{h} \qquad\Longrightarrow\qquad P(x < X < x + h) \approx f(x)\,h`}
          where={[
            [String.raw`h`, "width of the thin slice"],
            [String.raw`\lim_{h \to 0}`, "“limit”: where the ratio heads as h shrinks to 0"],
            [String.raw`\Longrightarrow,\ \approx`, "“and so”, “about equal to”"],
          ]}
        >
          <strong>In words:</strong> thin-slice chance ÷ width = height. For the bus, a slice 0.1 minutes wide has
          chance about 0.05 × 0.1 = 0.005.
        </Formula>
        <p>A density has a unit, such as “per minute” or “per cm”. Change the unit and the heights change, but no chance does.</p>
        <p>
          A histogram counts values in ranges called bins. Its bars depend on the bin width, until you divide each share by that width. Draw 1,000
          values and move the bin slider.
        </p>
        <HistogramToDensity />
        <Callout kind="intuition">
          <p>
            Heights are for <em>comparing</em>. <Tex>{String.raw`f(x_1)/f(x_2)`}</Tex> tells you how many times more likely a tiny window near{" "}
            <Tex>{String.raw`x_1`}</Tex> is than an equally tiny one near <Tex>{String.raw`x_2`}</Tex>. Fitting by{" "}
            <Link href="/statistics/maximum-likelihood" className="text-indigo-700 underline">
              maximum likelihood
            </Link>{" "}
            multiplies densities, although each point has chance 0.
          </p>
        </Callout>
      </Section>

      <Section id="normal" title="The normal curve, z-scores and 68–95–99.7" eyebrow="Core">
        <p>
          Most adults are near the average height, and very short or tall ones are rare. This bell shape is the{" "}
          <strong>normal distribution</strong>. It often fits a sum of many small independent effects (causes that do not affect each other). Why: the{" "}
          <Link href="/probability/lln-clt" className="text-indigo-700 underline">
            central limit theorem
          </Link>
          .
        </p>
        <p>
          Two numbers fix it: the <strong>mean</strong> μ (“mu”), the average at the center, and the <strong>standard deviation</strong> σ
          (“sigma”, SD), a typical distance from it.
        </p>
        <Formula
          label="Normal density"
          tex={String.raw`f(x) = \frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right), \qquad X \sim \mathcal N(\mu, \sigma^2)`}
          where={[
            [String.raw`X,\ x`, "the measured value, and where you read the height"],
            [String.raw`\mu`, "the center: mean, median (middle) and mode (peak)"],
            [String.raw`\sigma`, "the SD; the curve changes its bend at μ ± σ (inflection points)"],
            [String.raw`\pi,\ \exp`, "about 3.14; exp(u) is e (2.718) to the power u"],
            [String.raw`\frac{1}{\sigma\sqrt{2\pi}}`, "makes the area 1"],
            [String.raw`\mathcal N(\mu, \sigma^2)`, "normal with mean μ and variance (SD squared) σ²"],
          ]}
        >
          <strong>In words:</strong> with μ = 165 cm and σ = 6 cm, the peak is 1 ÷ (6 ×
          2.5066) = 0.0665 per cm. Measured in meters, the same peak is 6.65 per meter.
        </Formula>
        <p>
          Heights average 165 cm, SD 6 cm. How unusual is 177 cm? It is 12 cm, or 2 SDs, above average. That count is the{" "}
          <strong>z-score</strong>. It compares marks across tests.
        </p>
        <Formula
          label="Standardization"
          tex={String.raw`Z = \frac{X - \mu}{\sigma} \sim \mathcal N(0,1), \qquad P(X \le x) = \Phi\!\left(\frac{x-\mu}{\sigma}\right)`}
          where={[
            [String.raw`Z`, "the z-score: SDs above (+) or below (−) the mean"],
            [String.raw`X,\ x,\ \mu,\ \sigma`, "value, cut-off, mean, SD"],
            [String.raw`\mathcal N(0,1)`, "standard normal: mean 0, SD 1"],
            [String.raw`\Phi`, "“phi”: its CDF, the share to the left"],
          ]}
        >
          <strong>In words:</strong> z = (177 − 165) ÷ 6 = 2. Φ(2) = 0.977, so 2.3% are taller than 177 cm.
        </Formula>
        <p>Guess who did better, then check.</p>
        <ZScoreDuel />
        <p>
          The <strong>68–95–99.7 rule</strong>: a normal value lands within 1, 2 and 3 SDs of the mean with chance 68.27%, 95.45% and 99.73%. Rounded: 68.3%, 95.4%, 99.7%. The curve is a mirror image on both sides. So about 16% lies above μ + σ and 2.3% above μ + 2σ.
        </p>
        <p>
          This is true for the normal only. An exponential curve (below) has 86.5% within 1 SD.
        </p>
        <Callout kind="tip">
          <p>
            Learn these: <Tex>{String.raw`\Phi(1) = 0.841`}</Tex>,{" "}
            <Tex>{String.raw`\Phi(1.645) = 0.95`}</Tex>, <Tex>{String.raw`\Phi(1.96) = 0.975`}</Tex>, <Tex>{String.raw`\Phi(2) = 0.977`}</Tex>,{" "}
            <Tex>{String.raw`\Phi(2.576) = 0.995`}</Tex>. Use 1.645 to cut off 5% on one side. Use 1.96 to cut off 5% split over both sides. These
            numbers appear in many{" "}
            <Link href="/statistics/confidence-intervals" className="text-indigo-700 underline">
              confidence intervals
            </Link>
            .
          </p>
        </Callout>
        <CodeBlock
          title="Normal probabilities with scipy"
          code={`from scipy import stats

X = stats.norm(loc=165, scale=6)   # heights in cm: mean 165, sd 6

print(round(X.pdf(165), 4))               # density at the mean, NOT a probability
print(round(X.cdf(177) - X.cdf(159), 4))  # P(159 < X < 177) = Φ(2) − Φ(−1)
print(round(X.ppf(0.975), 1))             # 97.5th percentile = 165 + 1.96·6
print(round(X.sf(177), 4))                # upper tail P(X > 177) = 1 − cdf`}
          output={`0.0665
0.8186
176.8
0.0228`}
          highlightLines={[6]}
        />
        <p>176.8 cm is the 97.5th <strong>percentile</strong>: 97.5% of adults are shorter.</p>
      </Section>

      <Section id="exponential" title="Exponential waits and memorylessness" eyebrow="Core">
        <p>
          Now buses come at random, one every 10 minutes on average. The wait for the next one is <strong>exponential</strong>: your chance of
          still waiting shrinks by the same factor every minute.
        </p>
        <Formula
          label="Exponential distribution"
          tex={String.raw`f(x) = \lambda e^{-\lambda x}, \quad F(x) = 1 - e^{-\lambda x}, \quad P(X > x) = e^{-\lambda x}, \qquad E[X] = \tfrac{1}{\lambda},\ \operatorname{Var}(X) = \tfrac{1}{\lambda^2}`}
          where={[
            [String.raw`X,\ x`, "the wait, and one length of time"],
            [String.raw`\lambda`, "“lambda”: events per unit of time (rate)"],
            [String.raw`e`, "about 2.718"],
            [String.raw`E[X]`, "expected value: the long-run average"],
            [String.raw`\operatorname{Var}(X)`, "variance: average squared distance from it"],
          ]}
        >
          <strong>In words:</strong> one bus per 10 minutes means λ = 0.1. The average wait is 1 ÷ 0.1 = 10 minutes. The chance of waiting more
          than 10 minutes is e⁻¹ = 36.8%. (In scipy, <code>scale</code> is 1/λ.)
        </Formula>
        <QuickCheck
          kind="predict"
          question="A server's time to failure is exponential with mean 100 days. It has been running for 300 days. What is its expected additional lifetime?"
          options={["100 days", "Close to 0: it's overdue", "400 days", "33 days"]}
          answer={0}
          explanation="100 days. An exponential wait has no memory: after surviving 300 days, the time left looks like a fresh start. Real servers may wear out. That would count against this model (a Weibull curve with shape above 1 has a rising failure rate)."
        />
        <p>
          This is <strong>memorylessness</strong>. After 10 minutes at the stop, the chance of 10 more is still 36.8%.
        </p>
        <Formula
          label="Memorylessness"
          tex={String.raw`P(X > s + t \mid X > s) = \frac{P(X > s+t)}{P(X > s)} = \frac{e^{-\lambda (s+t)}}{e^{-\lambda s}} = e^{-\lambda t} = P(X > t)`}
          where={[
            [String.raw`s,\ t`, "time already waited, extra time"],
            [String.raw`\mid`, "“given”: only cases where the right side happened"],
          ]}
        >
          <strong>In words:</strong> with s = 10 and t = 10, divide P(X &gt; 20) = 13.5% by P(X &gt; 10) = 36.8%. You get 36.8%, which is P(X &gt;
          10) again.
        </Formula>
        <p>
          In the figure, set how long you have waited, press the button, and compare the three kinds of wait.
        </p>
        <MemorylessLab />
        <Callout kind="note" title="Going deeper: why the curve copies itself">
          <p>
            Given X &gt; s, drop the part left of s and stretch the rest by 1/P(X &gt; s), so its area is 1. For the exponential, that copies the
            old curve. The exponential is the <em>only</em> memoryless continuous distribution.
            Among counts 1, 2, 3, …, only the geometric is memoryless.
          </p>
        </Callout>
        <SubHeading>Waiting for more than one event: the gamma</SubHeading>
        <p>
          Now wait for the third bus: three gaps added up. With independent exponential gaps at one rate, the time to the k-th event is{" "}
          <strong>gamma</strong> distributed. Try it in the first figure.
        </p>
        <Formula
          label="Gamma distribution (shape k, scale θ)"
          tex={String.raw`f(x) = \frac{x^{k-1} e^{-x/\theta}}{\Gamma(k)\,\theta^{k}}, \quad x > 0, \qquad E[X] = k\theta,\ \operatorname{Var}(X) = k\theta^2`}
          where={[
            [String.raw`x,\ k`, "total wait, and number of events (shape)"],
            [String.raw`\theta`, "“theta”: average gap, 1/λ (scale)"],
            [String.raw`\Gamma(k)`, "for whole k, (k − 1)!, so Γ(3) = 2"],
          ]}
        >
          <strong>In words:</strong> for the third random bus, k = 3 and θ = 10. The average wait is 3 × 10 = 30 minutes. With k = 1 it is the
          exponential again. As k grows the curve looks more like a bell.
        </Formula>
        <Callout kind="note" title="Going deeper: one process, three views">
          <p>
            In a Poisson process, events come at random at a steady rate λ. The count in time t is{" "}
            <Link href="/probability/discrete-distributions" className="text-indigo-700 underline">
              Poisson
            </Link>
            (λt). The gaps between events are Exponential(λ). The time to the k-th event is Gamma(k, θ = 1/λ).
          </p>
        </Callout>
      </Section>

      <Section id="beta" title="Beta: a distribution over probabilities" eyebrow="Advanced">
        <p>
          Sometimes the unknown number is itself a chance, such as how often people click an ad. The <strong>beta</strong> distribution is a curve
          on 0 to 1. It shows which values you believe, and how strongly.
        </p>
        <Formula
          label="Beta distribution"
          tex={String.raw`f(p) = \frac{p^{\alpha-1}(1-p)^{\beta-1}}{B(\alpha,\beta)},\ \ 0 \le p \le 1, \qquad E[p] = \frac{\alpha}{\alpha+\beta}, \qquad \operatorname{Var}(p) = \frac{\alpha\beta}{(\alpha+\beta)^2(\alpha+\beta+1)}`}
          where={[
            [String.raw`p`, "the unknown chance"],
            [String.raw`\alpha,\ \beta`, "“alpha, beta”: shape numbers; 1 and 1 is flat, Uniform(0, 1)"],
            [String.raw`B(\alpha,\beta)`, "makes the area 1 (beta function)"],
            [String.raw`E,\ \operatorname{Var}`, "average and variance"],
          ]}
        >
          <strong>In words:</strong> α pushes toward 1, β toward 0. With α = 8 and β = 4, the average is 8 ÷ 12 = 0.667.
        </Formula>
        <p>
          Updating is counting. Add heads to α and tails to β in your starting belief (<strong>prior</strong>). The new belief (
          <strong>posterior</strong>) is again a beta.
        </p>
        <Formula
          label="Beta–binomial update"
          tex={String.raw`\text{Beta}(\alpha, \beta)\ \xrightarrow{\ h \text{ heads},\ t \text{ tails}\ }\ \text{Beta}(\alpha + h,\ \beta + t), \qquad E[p \mid \text{data}] = \frac{\alpha + h}{\alpha + \beta + h + t}`}
          where={[
            [String.raw`h,\ t`, "heads and tails seen"],
            [String.raw`E[p \mid \text{data}]`, "average of p after the flips"],
          ]}
        >
          <strong>In words:</strong> start flat at Beta(1, 1) and see 7 heads and 3 tails. You get Beta(8, 4), with average 8 ÷ 12 = 0.667.
        </Formula>
        <p>Flip the coin and watch the curve narrow.</p>
        <BetaCoin />
        <Callout kind="intuition">
          <p>
            The prior acts like <strong>pseudo-counts</strong>: imaginary flips. With a flat Beta(1, 1), the average
            is (h + 1)/(n + 2), where n = h + t. This is Laplace&apos;s rule of succession. A new ad with 1 click in 1 view gets 2/3, not 100%. It drives Bayesian A/B tests and Thompson sampling.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: why the two fit together">
          <p>
            The chance of the data, seen as a function of p (the likelihood), is <Tex>{String.raw`p^h(1-p)^t`}</Tex>. It has the same shape as the
            beta density. Multiplying them only adds the powers. Such a prior is called{" "}
            <strong>conjugate</strong>. The data here are yes/no results (Bernoulli trials). More:{" "}
            <Link href="/statistics/bayesian-inference" className="text-indigo-700 underline">
              Bayesian inference
            </Link>
            .
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="Picking a distribution, and sampling from any of them" eyebrow="In practice">
        <p>“Support” means the values that can happen.</p>
        <CompareTable
          head={["Distribution", "Support", "Mean", "Variance", "Reach for it when"]}
          rows={[
            ["Uniform(a, b)", "[a, b]", "(a + b)/2", "(b − a)²/12", "No value in a range is favored; random number generators"],
            ["Normal(μ, σ²)", "all numbers", "μ", "σ²", "Sums and averages, measurement error"],
            ["Exponential(λ)", "[0, ∞)", "1/λ", "1/λ²", "Time between random events; memoryless waits"],
            ["Gamma(k, θ)", "(0, ∞)", "kθ", "kθ²", "Time to the k-th event; positive amounts with a long right tail"],
            ["Beta(α, β)", "[0, 1]", "α/(α + β)", "αβ / ((α+β)²(α+β+1))", "Doubt about a chance or a rate that lies between 0 and 1"],
          ]}
          caption="[ ] includes the end, ( ) leaves it out."
        />
        <p>
          A computer gives flat random numbers between 0 and 1. To get another shape, pick a share u and ask which x has that share below it. This is{" "}
          <strong>inverse transform sampling</strong>.
        </p>
        <Formula
          label="Inverse transform sampling"
          tex={String.raw`X = F^{-1}(U), \quad U \sim \text{Uniform}(0,1) \qquad\text{exponential:}\quad x = -\frac{\ln(1-u)}{\lambda}`}
          where={[
            [String.raw`U,\ u`, "flat random number, and one value"],
            [String.raw`F^{-1}`, "the CDF read backwards"],
            [String.raw`\ln`, "natural log, which undoes e to the power"],
            [String.raw`\lambda`, "the rate"],
          ]}
        >
          <strong>In words:</strong> solve u = F(x) for x. For the random bus (λ = 0.1), u = 0.5 gives x = −ln(0.5) ÷ 0.1 = 6.9 minutes. So half of
          all waits are shorter than 6.9 minutes.
        </Formula>
        <CodeBlock
          title="Random bus waits from flat random numbers (inverse transform)"
          code={`import numpy as np
rng = np.random.default_rng(0)

lam = 0.1                            # one bus per 10 minutes
u = rng.uniform(size=1_000_000)
x = -np.log(1 - u) / lam             # F⁻¹(u) for Exponential(λ)

print(round(x.mean(), 1), round(x.var()))              # theory: 10 and 100
print(round((x > 10).mean(), 3), round(np.exp(-1), 3)) # P(X > 10) vs e^(−1)
print(round((x[x > 10] - 10 > 10).mean(), 3))          # memoryless: still ≈ 0.368`}
          output={`10.0 100
0.368 0.368
0.368`}
          highlightLines={[6]}
        />
        <Callout kind="note" title="Going deeper: why it works">
          <p>
            <Tex>{String.raw`P(F^{-1}(U) \le x) = P(U \le F(x)) = F(x)`}</Tex>. The last step holds because a flat number lands below c with chance
            c. So <Tex>{String.raw`F^{-1}(U)`}</Tex> has exactly the CDF F.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "P(a < X < b) for a continuous X?", back: "Area under the density, or F(b) − F(a)." },
            { front: "How do you find a z-score?", back: "z = (x − μ) ÷ σ: how many SDs x is from the mean. Height 177 with mean 165 and SD 6 gives z = 2." },
            { front: "Exponential with rate λ: mean, and P(X > t)?", back: "Mean = 1 ÷ λ\nP(X > t) = e^(−λt)" },
            { front: "Why can a density be bigger than 1?", back: "It is chance per unit of width. The bus box in hours is 3 high, 1/3 wide: area 1." },
            { front: "Why is P(X = exactly 7) equal to 0 for a continuous wait?", back: "A point has no width, so no area." },
            { front: "A random bus is late: you waited 10 minutes. Is it due now?", back: "No, if waits are exponential. With a 10-minute mean, the chance of 10 more minutes is still 36.8%." },
            { front: "Is 68–95–99.7 true for every distribution?", back: "No, only for the normal. An exponential has 86.5% within 1 SD of its mean." },
            { front: "Bus every 20 minutes, random arrival. Chance of waiting 5 to 10?", back: "5 ÷ 20 = 25%. As area: width 5 × height 0.05 = 0.25." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/lln-clt", title: "LLN and CLT", why: "Why sums tend to a bell." },
            { href: "/probability/discrete-distributions", title: "Discrete distributions", why: "Poisson counts, exponential gaps." },
            { href: "/statistics/bayesian-inference", title: "Bayesian inference", why: "Learning a chance from data." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Area, not height", body: "P(a < X < b) = area under f = F(b) − F(a). P(X = x) = 0 for every single x." },
            { title: "Density = chance per unit", body: "f(x)·h ≈ P(x < X < x + h). It can be above 1. It has a unit, and changes when the unit changes." },
            { title: "Standardize", body: "z = (x − μ)/σ turns any normal question into Φ(z). 68–95–99.7 within 1, 2, 3 SDs (normal only)." },
            { title: "Key values", body: "Φ(1) = 0.841, Φ(1.645) = 0.95, Φ(1.96) = 0.975, Φ(2) = 0.977, Φ(2.576) = 0.995." },
            { title: "Exponential", body: "Mean 1/λ, P(X > t) = e^(−λt), memoryless. The sum of k independent ones is Gamma(k, 1/λ)." },
            { title: "Beta", body: "A belief about a chance. Beta(α, β) + h heads, t tails → Beta(α + h, β + t)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "X is continuous. What is P(X = 2)? Then how can its density at 2 equal 3?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the chance is 0, and the 3 is a height, not a chance.
                </p>
                <p>
                  A single point has no width, so no area. The density f(2) = 3 says that a tiny window near 2 has chance about 3 × its width. A flat
                  distribution from 1.9 to 2.2333 has density about 3. A density only needs to be 0 or more, with area 1.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Adult heights are N(170 cm, 10² cm²). What fraction of people are between 160 and 190 cm?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 82%.
                </p>
                <p>
                  Here the mean is 170 and the SD is 10. So 160 gives z = −1 and 190 gives z = 2. Then Φ(2) − Φ(−1) = 0.9772 − 0.1587 ={" "}
                  <strong>0.819</strong>. Check with the 68–95 rule: half of 95.4% plus half of 68.3% is 47.7% + 34.1% = 81.8%.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "IQ is N(100, 15²). What score marks the top 5%?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 124.7.
                </p>
                <p>
                  Take the 95th percentile: <Tex>{String.raw`x = \mu + z_{0.95}\,\sigma = 100 + 1.645 \times 15 \approx 124.7`}</Tex>. Do not use
                  1.96: it cuts off the top 2.5%. In code: <code>stats.norm(100, 15).ppf(0.95)</code>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Prove the exponential distribution is memoryless. Name a real waiting time where that assumption would be wrong.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the time already waited cancels out of the fraction; it fails for things that wear out.
                </p>
                <p>
                  <Tex>{String.raw`P(X > s+t \mid X > s) = e^{-\lambda(s+t)}/e^{-\lambda s} = e^{-\lambda t} = P(X > t)`}</Tex>. So the{" "}
                  <strong>hazard rate</strong> (chance of it happening next) f(x)/P(X &gt; x) is the constant λ.
                </p>
                <p>
                  It fails when parts wear out (rising hazard, Weibull with shape above 1) or a bus has a timetable. Reply times and customer
                  loss often have a falling hazard: the longer it has been, the longer still.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "You only have a Uniform(0, 1) random number generator. How do you sample from an exponential with rate λ? How does this generalize?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> put the flat random number into the CDF read backwards.
                </p>
                <p>
                  Set <Tex>{String.raw`X = -\ln(1-U)/\lambda`}</Tex>. You may use <Tex>{String.raw`-\ln U/\lambda`}</Tex>, since 1 − U is also flat.
                  In general <Tex>{String.raw`X = F^{-1}(U)`}</Tex> has CDF F, because{" "}
                  <Tex>{String.raw`P(F^{-1}(U) \le x) = P(U \le F(x)) = F(x)`}</Tex>. When F⁻¹ has no formula (the normal, for example), use a
                  numerical inverse, or special methods such as Box–Muller or rejection sampling.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "X ~ Exp(λ₁) and Y ~ Exp(λ₂) are independent. What is the distribution of min(X, Y), and what is P(X < Y)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the first of the two is exponential with the rates added, and X wins with chance λ₁ ÷ (λ₁ + λ₂).
                </p>
                <p>
                  <Tex>{String.raw`P(\min > t) = P(X > t)P(Y > t) = e^{-(\lambda_1+\lambda_2)t}`}</Tex>, so the minimum is Exp(λ₁ + λ₂). Also{" "}
                  <Tex>{String.raw`P(X < Y) = \int_0^\infty \lambda_1 e^{-\lambda_1 x} e^{-\lambda_2 x}\,dx = \frac{\lambda_1}{\lambda_1+\lambda_2}`}</Tex>.
                  Example: servers fail at rates 1 and 3 per year. The first failure takes 1/4 year on average, and is the slower server with chance
                  1/4.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A new ad got 7 clicks in 10 impressions. With a uniform prior on its click-through rate, what is your posterior? Why not report 70%?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> Beta(8, 4), because 10 views are too few to trust 70%.
                </p>
                <p>
                  Beta(1, 1) plus 7 clicks and 3 non-clicks gives <strong>Beta(8, 4)</strong>. Its mean is 8/12 = 0.667. The 95% credible interval,
                  the range holding 95% of your belief, is about 0.39 to 0.89. The raw 70% could rank a lucky new ad above proven ones. The posterior
                  mean pulls small samples toward the prior (in practice, fit the prior to past click rates). Drawing from the posterior (Thompson
                  sampling) balances trying new ads with using good ones.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "X has a continuous CDF F. What is the distribution of F(X), and where is that useful?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is flat between 0 and 1.
                </p>
                <p>
                  <Tex>{String.raw`P(F(X) \le u) = P(X \le F^{-1}(u)) = F(F^{-1}(u)) = u`}</Tex>, so F(X) is Uniform(0, 1). This is the{" "}
                  <strong>probability integral transform</strong>. It is why p-values are flat when “nothing is going on” (the null hypothesis) is
                  exactly true and the test statistic is continuous. So 5% of them fall below 0.05. It also explains inverse transform sampling. Q–Q
                  plots (percentile comparisons) and copulas (joining distributions) use it.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
