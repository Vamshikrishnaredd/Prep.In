import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DistributionExplorer, DistributionMatch, Memoryless, PoissonLimit } from "./widgets/discrete-distributions";

export default function Lesson() {
  return (
    <>
      <Lead>
        Most discrete-probability questions in interviews are really &quot;which story is this?&quot; questions. Four stories cover a huge share of
        them: one yes/no trial (Bernoulli), successes in a fixed number of trials (binomial), the wait for the first success (geometric), and
        counts of rare events in a window (Poisson). Learn the stories, their means and variances, and how they connect.
      </Lead>

      <Section id="families" title="Four stories, four distributions" eyebrow="Basics">
        <p>
          A <strong>Bernoulli(p)</strong> variable is a single trial: 1 with probability p, 0 otherwise. Add up n independent copies and you get a{" "}
          <strong>binomial(n, p)</strong>. Keep flipping until the first success and the trial count is <strong>geometric(p)</strong>. Count events
          arriving at a steady average rate λ and you get a <strong>Poisson(λ)</strong>.
        </p>
        <Formula
          tex={String.raw`\begin{aligned}
X\sim\text{Bernoulli}(p):&\ P(X=1)=p,\ \ E[X]=p,\ \operatorname{Var}(X)=p(1-p)\\
X\sim\text{Binomial}(n,p):&\ P(X=k)=\binom{n}{k}p^k(1-p)^{n-k},\ \ E[X]=np,\ \operatorname{Var}(X)=np(1-p)\\
X\sim\text{Geometric}(p):&\ P(X=k)=(1-p)^{k-1}p,\ k\ge1,\ \ E[X]=\tfrac1p,\ \operatorname{Var}(X)=\tfrac{1-p}{p^2}\\
X\sim\text{Poisson}(\lambda):&\ P(X=k)=\frac{e^{-\lambda}\lambda^k}{k!},\ \ E[X]=\lambda,\ \operatorname{Var}(X)=\lambda
\end{aligned}`}
          phoneTex={String.raw`\begin{gathered}
X\sim\text{Bernoulli}(p)\\
P(X=1)=p\\
E[X]=p,\ \ \operatorname{Var}(X)=p(1-p)\\[14pt]
X\sim\text{Binomial}(n,p)\\
P(X=k)=\binom{n}{k}p^k(1-p)^{n-k}\\
E[X]=np,\ \ \operatorname{Var}(X)=np(1-p)\\[14pt]
X\sim\text{Geometric}(p)\\
P(X=k)=(1-p)^{k-1}p,\ \ k\ge1\\
E[X]=\tfrac1p,\ \ \operatorname{Var}(X)=\tfrac{1-p}{p^2}\\[14pt]
X\sim\text{Poisson}(\lambda)\\
P(X=k)=\frac{e^{-\lambda}\lambda^k}{k!}\\
E[X]=\lambda,\ \ \operatorname{Var}(X)=\lambda
\end{gathered}`}
          label="PMFs, means and variances"
          where={[
            ["p", "success probability per trial"],
            ["n", "number of trials"],
            ["\\lambda", "average events per window"],
          ]}
        />
        <DistributionExplorer />
        <Callout kind="tip" title="Things to notice">
          The binomial variance np(1 − p) is largest at p = 0.5 and shrinks toward the edges. The Poisson&apos;s variance equals its mean, which is the
          quickest sanity check on real count data: if the variance is much larger than the mean, the data is &quot;overdispersed&quot; and a plain
          Poisson is wrong. The geometric is always highest at k = 1, no matter how small p is.
        </Callout>
        <QuickCheck
          question="You flip a fair coin until the first head. What is the expected number of flips, and the probability it takes exactly 3 flips?"
          options={["2 flips; 1/8", "2 flips; 1/4", "1 flip; 1/8", "3 flips; 1/8"]}
          answer={0}
          explanation={
            <>
              Geometric with p = 1/2: E[X] = 1/p = 2, and P(X = 3) = (1/2)² · (1/2) = 1/8 (tails, tails, then head).
            </>
          }
        />
      </Section>

      <Section id="poisson-limit" title="Poisson as the limit of rare binomials" eyebrow="Core">
        <p>
          Why does the Poisson show up for arrivals and typos? Chop an hour into n tiny slots where an event occurs in each with probability λ/n. The
          count is binomial(n, λ/n), with mean λ no matter how fine the slicing. As n grows the binomial converges to Poisson(λ).
        </p>
        <Formula
          tex={String.raw`\binom{n}{k}\Big(\frac{\lambda}{n}\Big)^k\Big(1-\frac{\lambda}{n}\Big)^{n-k}\ \xrightarrow{\,n\to\infty\,}\ \frac{e^{-\lambda}\lambda^k}{k!}`}
          label="Poisson limit"
        >
          The three ingredients: <Tex>{String.raw`\tfrac{n!}{(n-k)!\,n^k}\to1`}</Tex>, <Tex>{String.raw`(1-\lambda/n)^n\to e^{-\lambda}`}</Tex> and{" "}
          <Tex>{String.raw`(1-\lambda/n)^{-k}\to1`}</Tex>.
        </Formula>
        <PoissonLimit />
        <Callout kind="intuition" title="When to use the approximation">
          Rule of thumb: n ≥ 20 and p ≤ 0.05 (or n large, p small, np moderate). Le Cam&apos;s bound makes it precise: the total variation distance
          is at most np² = λ²/n, so halving p at fixed λ halves the error.
        </Callout>
      </Section>

      <Section id="memoryless" title="Geometric: no memory" eyebrow="Core">
        <p>
          After 10 straight tails, is a head &quot;due&quot;? For a geometric wait the answer is no, and that is a theorem, not a slogan: the
          conditional distribution of the remaining wait is the original distribution.
        </p>
        <Formula
          tex={String.raw`P(X>s+t\mid X>s)=\frac{(1-p)^{s+t}}{(1-p)^{s}}=(1-p)^t=P(X>t)`}
          label="Memorylessness"
        >
          The geometric is the only memoryless distribution on the positive integers (the exponential plays that role in continuous time).
        </Formula>
        <Memoryless />
        <QuickCheck
          question="A server request fails independently with probability 0.1. You have already seen 20 straight successes. What is the expected number of further requests until the first failure?"
          options={["Fewer than 10, a failure is overdue", "Exactly 10", "More than 10, the server is on a hot streak", "Cannot be determined"]}
          answer={1}
          explanation="Memorylessness: the remaining wait is geometric(0.1) again, with mean 1/0.1 = 10, whatever happened before."
        />
      </Section>

      <Section id="which" title="Picking the right distribution" eyebrow="Advanced">
        <CompareTable
          caption="Quick decision guide"
          head={["Distribution", "Counts / measures", "Key assumption", "Mean · Variance"]}
          rows={[
            ["Bernoulli(p)", "One trial's outcome", "Two outcomes", <Tex key="a">{String.raw`p\ \cdot\ p(1-p)`}</Tex>],
            ["Binomial(n, p)", "Successes in n trials", "Fixed n, independent, same p", <Tex key="b">{String.raw`np\ \cdot\ np(1-p)`}</Tex>],
            ["Geometric(p)", "Trials to the first success", "Independent, same p", <Tex key="c">{String.raw`\tfrac1p\ \cdot\ \tfrac{1-p}{p^2}`}</Tex>],
            ["Poisson(λ)", "Events in a window", "Independent events, constant rate", <Tex key="d">{String.raw`\lambda\ \cdot\ \lambda`}</Tex>],
            ["Hypergeometric(N, K, n)", "Successes drawing n without replacement", "Finite population", <Tex key="e">{String.raw`n\tfrac KN\ \cdot\ n\tfrac KN\tfrac{N-K}{N}\tfrac{N-n}{N-1}`}</Tex>],
            ["Negative binomial(r, p)", "Trials to the r-th success", "Independent, same p", <Tex key="f">{String.raw`\tfrac rp\ \cdot\ \tfrac{r(1-p)}{p^2}`}</Tex>],
          ]}
        />
        <p className="mt-3">
          Sums connect the family: a sum of n independent Bernoulli(p) is binomial(n, p), a sum of r independent geometric(p) waits is negative
          binomial, and independent Poissons add: Poisson(λ₁) + Poisson(λ₂) = Poisson(λ₁ + λ₂). Try recognizing stories at speed:
        </p>
        <DistributionMatch />
        <Callout kind="pitfall" title="Common traps">
          Counting from 0 vs 1 for the geometric (scipy uses k ≥ 1, some textbooks count failures from 0, which gives mean (1 − p)/p). Using the
          binomial when sampling without replacement from a small population. Using Poisson when events cluster, such as bursts of traffic.
        </Callout>
        <CodeBlock
          lang="python"
          title="The same numbers in scipy.stats"
          code={`from scipy import stats

stats.binom.pmf(3, n=10, p=0.3)      # P(X = 3)
stats.binom.cdf(3, n=10, p=0.3)      # P(X <= 3)
stats.geom.pmf(3, p=0.5)             # first success on trial 3 -> 0.125
stats.poisson.pmf(2, mu=3)           # P(X = 2) with lambda = 3
stats.poisson.sf(5, mu=3)            # P(X > 5), the survival function

# Poisson approximation to binomial(1000, 0.003)
k = range(0, 10)
print(max(abs(stats.binom.pmf(k, 1000, 0.003) - stats.poisson.pmf(k, 3))))

# Simulate: sample mean should approach lambda, variance too
x = stats.poisson.rvs(mu=4, size=100_000, random_state=0)
print(x.mean(), x.var())            # both near 4`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Match the story first", body: "One trial: Bernoulli. Fixed n, count successes: binomial. Trials to first success: geometric. Count in a window at constant rate: Poisson." },
            { title: "Know the moments", body: "Binomial np and np(1 − p); geometric 1/p and (1 − p)/p²; Poisson λ and λ. Bernoulli is a binomial with n = 1." },
            { title: "Binomial → Poisson", body: "With n large, p small and np = λ fixed, binomial(n, p) ≈ Poisson(λ); the error is at most λ²/n in total variation." },
            { title: "Geometric is memoryless", body: "P(X > s + t | X > s) = P(X > t). Past failures never make a success due." },
            { title: "Sums stay in the family", body: "Independent binomials with the same p add, and independent Poissons add (rates sum). Geometrics do not: r of them give a negative binomial." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "You roll a fair die repeatedly until the first six. What is the expected number of rolls and its variance?",
            a: "Geometric with p = 1/6: E = 1/p = 6 and Var = (1 − p)/p² = (5/6)/(1/36) = 30. The variance is large relative to the mean, so a six can take much longer than 6 rolls.",
          },
          {
            level: "Easy",
            q: "A call center gets 4 calls per minute on average (Poisson). What is the probability of no calls in a given minute?",
            a: "P(X = 0) = e^(−4) ≈ 0.0183, about 1.8%. For Poisson, P(0) = e^(−λ).",
          },
          {
            level: "Medium",
            q: "Why is the variance of a Poisson equal to its mean? Derive it from the binomial.",
            a: "Binomial(n, λ/n) has mean λ and variance n · (λ/n)(1 − λ/n) = λ(1 − λ/n). As n grows, the factor 1 − λ/n goes to 1, so the variance tends to λ. Because the limiting variance equals the mean, a variance well above the mean in count data signals overdispersion (clustering).",
          },
          {
            level: "Medium",
            q: "Emails arrive as a Poisson process with rate 6 per hour. Given 10 emails arrived in a two-hour window, how would you model the count in the first hour?",
            a: "Total in two hours is Poisson(12). Conditioning on the total of 10, each email independently falls in the first hour with probability 1/2, so the first-hour count is binomial(10, 1/2). The key fact: independent Poisson counts, conditioned on their sum, are binomial.",
          },
          {
            level: "Medium",
            q: "Explain memorylessness. A coin has shown tails 9 times in a row; what is the chance of heads next, and what does it say about a geometric variable?",
            a: "For independent flips, the chance of heads is still p. For a geometric wait, P(X > s + t | X > s) = (1 − p)^t = P(X > t): conditioned on s failures the remaining wait has the same geometric distribution. It is the discrete analogue of the exponential's memorylessness, and the only such discrete law.",
          },
          {
            level: "Hard",
            q: "If X ~ Poisson(λ₁) and Y ~ Poisson(λ₂) are independent, what is the distribution of X + Y? Prove it.",
            a: "Poisson(λ₁ + λ₂). P(X + Y = n) = Σ_k e^(−λ₁)λ₁^k/k! · e^(−λ₂)λ₂^(n−k)/(n−k)! = e^(−(λ₁+λ₂))/n! · Σ_k C(n,k) λ₁^k λ₂^(n−k) = e^(−(λ₁+λ₂))(λ₁+λ₂)^n/n! by the binomial theorem. Intuitively, merging two independent streams of rare events gives a stream with the summed rate.",
          },
        ]}
      />
    </>
  );
}
