import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BayesianAB, BetaCoinUpdater, CredibleVsConfidence, PosteriorPredictive, PriorStrength } from "./widgets/bayesian-inference";

export default function Lesson() {
  return (
    <>
      <Lead>
        Bayesian inference treats an unknown parameter as something you hold a belief about. You write that belief down as a prior, multiply by the likelihood of
        the data, and renormalize to get a posterior. Every new observation turns yesterday&apos;s posterior into today&apos;s prior.
      </Lead>

      <Section id="update" title="Prior times likelihood is posterior" eyebrow="Basics">
        <p>
          Bayes&apos; rule for a parameter <Tex>{String.raw`\theta`}</Tex> reads <Tex>{String.raw`p(\theta\mid D)\propto p(D\mid\theta)\,p(\theta)`}</Tex>. The
          denominator is just a constant that makes the area equal 1, so we usually ignore it. For a coin with unknown heads probability, a Beta prior is
          convenient because the update is trivial arithmetic.
        </p>
        <Formula
          tex={String.raw`\theta\sim\mathrm{Beta}(\alpha,\beta),\quad k\mid\theta\sim\mathrm{Bin}(n,\theta)\;\Longrightarrow\;\theta\mid k\sim\mathrm{Beta}(\alpha+k,\;\beta+n-k)`}
          label="Beta-binomial conjugacy"
          where={[
            [String.raw`\alpha,\beta`, "prior pseudo-heads and pseudo-tails"],
            [String.raw`k,\;n-k`, "observed heads and tails"],
          ]}
        >
          Conjugate means the posterior stays in the same family as the prior, so updating is just adding counts to the parameters.
        </Formula>
        <BetaCoinUpdater />
        <Callout kind="intuition" title="A Beta prior is imaginary data">
          Beta(α, β) behaves like having already seen α heads and β tails. Beta(1, 1) is flat. Beta(30, 30) says you have already watched 60 flips and they were
          fair, so a handful of new flips barely moves you.
        </Callout>
        <QuickCheck
          question="Prior Beta(3, 7). You then observe 12 heads and 8 tails. What is the posterior?"
          options={["Beta(12, 8)", "Beta(15, 15)", "Beta(15, 20)", "Beta(4, 8)"]}
          answer={1}
          explanation="Add heads to alpha and tails to beta: Beta(3 + 12, 7 + 8) = Beta(15, 15)."
        />
      </Section>

      <Section id="prior-strength" title="Strong priors, weak priors, and the data" eyebrow="Intuition">
        <p>
          The posterior mean is a weighted average of the prior mean and the sample proportion, with weights proportional to the prior&apos;s pseudo-sample size
          and the real sample size:
        </p>
        <Formula
          tex={String.raw`\mathbb{E}[\theta\mid k]=\frac{\alpha+k}{\alpha+\beta+n}=\underbrace{\frac{\alpha+\beta}{\alpha+\beta+n}}_{w}\cdot\frac{\alpha}{\alpha+\beta}+(1-w)\cdot\frac{k}{n}`}
          label="Posterior mean as shrinkage"
        >
          As n grows, w goes to 0 and the posterior mean approaches the MLE k/n. The prior is forgotten, which is why two analysts with different priors end up
          agreeing.
        </Formula>
        <PriorStrength />
        <Callout kind="pitfall" title="A prior of zero is forever">
          If the prior gives probability 0 to a value, no amount of data can resurrect it. Use priors that are wide enough to include every value you could not rule
          out.
        </Callout>
      </Section>

      <Section id="intervals" title="Credible intervals vs confidence intervals" eyebrow="Interpretation">
        <p>
          A 95% credible interval says: given the prior and the data, the parameter lies in this interval with probability 0.95. A 95% confidence interval says:
          if we repeated the whole experiment many times, 95% of the intervals built this way would cover the true value. The first is about the parameter, the
          second is about the procedure.
        </p>
        <CredibleVsConfidence />
        <CompareTable
          head={["", "Credible interval", "Confidence interval"]}
          rows={[
            ["Randomness lives in", "The parameter (your uncertainty)", "The data (repeated sampling)"],
            ["Reads as", "P(θ in interval | data) = 95%", "Procedure covers θ 95% of the time"],
            ["Needs a prior", "Yes", "No"],
            ["Small samples", "Sensible, shrinks toward prior", "Can behave badly (Wald at k = 0)"],
          ]}
        />
        <QuickCheck
          question="Which statement is a valid reading of a 95% credible interval [0.31, 0.52]?"
          options={[
            "95% of future experiments will give an estimate in [0.31, 0.52]",
            "Given the model, prior and data, there is a 95% probability that the parameter lies in [0.31, 0.52]",
            "The procedure that built it covers the truth in 95% of repeated samples, but this particular interval either does or does not",
            "The true value is 0.415 with 95% probability",
          ]}
          answer={1}
          explanation="That is the direct probability statement a posterior allows. Option C is the frequentist reading of a confidence interval."
        />
      </Section>

      <Section id="predictive" title="Posterior predictive" eyebrow="Prediction">
        <p>
          To predict new data, do not plug in a single estimate. Average the likelihood of the new data over the whole posterior. For m future coin flips this
          gives a beta-binomial, which is always at least as spread out as the plug-in binomial.
        </p>
        <Formula
          tex={String.raw`p(\tilde k\mid k)=\int_0^1 \binom{m}{\tilde k}\theta^{\tilde k}(1-\theta)^{m-\tilde k}\,\mathrm{Beta}(\theta;\alpha',\beta')\,d\theta,\qquad P(\text{next}=H)=\frac{\alpha'}{\alpha'+\beta'}`}
          label="Posterior predictive"
          where={[[String.raw`\alpha',\beta'`, "posterior parameters, alpha + k and beta + n - k"]]}
        >
          With a flat prior this is Laplace&apos;s rule of succession: (k + 1)/(n + 2).
        </Formula>
        <PosteriorPredictive />
      </Section>

      <Section id="ab" title="Bayesian A/B testing" eyebrow="Application">
        <p>
          Give each arm a Beta posterior over its conversion rate, then answer business questions by Monte Carlo: sample both posteriors, and compute whatever you
          care about on the paired draws. P(B beats A) is the fraction of draws where B is larger. Expected loss and the credible interval for relative lift come
          from the same draws.
        </p>
        <BayesianAB />
        <Callout kind="tip" title="Decide with loss, not just probability">
          P(B &gt; A) = 90% sounds decisive, but if the downside of shipping B when it is actually worse is tiny, shipping can still be right. Many teams ship when the
          expected loss drops below a threshold they set in advance.
        </Callout>
        <CodeBlock
          lang="python"
          title="Beta-binomial updates and an A/B test in numpy/scipy"
          code={`import numpy as np
from scipy import stats

# Conjugate update: prior Beta(2, 2), 7 heads in 10 flips
a0, b0, k, n = 2, 2, 7, 10
post = stats.beta(a0 + k, b0 + n - k)
print(post.mean(), post.interval(0.95))   # 95% equal-tailed credible interval

# Posterior predictive for the next 20 flips: beta-binomial
pred = stats.betabinom(20, a0 + k, b0 + n - k)
print(pred.mean(), pred.std())

# Bayesian A/B test with flat Beta(1, 1) priors
rng = np.random.default_rng(0)
cA, nA, cB, nB = 120, 1200, 141, 1200
A = rng.beta(1 + cA, 1 + nA - cA, 100_000)
B = rng.beta(1 + cB, 1 + nB - cB, 100_000)
print("P(B > A) =", (B > A).mean())
print("lift 95% CrI:", np.percentile((B - A) / A, [2.5, 97.5]))
print("expected loss of shipping B:", np.maximum(A - B, 0).mean())`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Posterior ∝ likelihood × prior", body: "The normalizing constant is rarely needed. Conjugate pairs make the update closed form." },
            { title: "Beta-binomial", body: "Beta(α, β) prior plus k heads in n flips gives Beta(α + k, β + n − k). The prior is α + β pseudo-flips." },
            { title: "Shrinkage", body: "Posterior mean is a weighted average of prior mean and k/n. The data weight n/(α + β + n) tends to 1." },
            { title: "Credible vs confidence", body: "Credible: probability statement about the parameter given the data. Confidence: coverage property of the procedure." },
            { title: "Predictive and A/B", body: "Predict by averaging over the posterior, not plugging in a point. For A/B tests, sample both posteriors to get P(B > A), lift and expected loss." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            q: "State Bayes' theorem for a parameter and name each term.",
            level: "Easy",
            a: "p(θ | D) = p(D | θ) p(θ) / p(D). The prior p(θ) is belief before data, the likelihood p(D | θ) scores how well each θ explains the data, the evidence p(D) is a normalizing constant, and the posterior p(θ | D) is updated belief.",
          },
          {
            q: "You have a Beta(2, 8) prior on a click rate and see 5 clicks in 20 impressions. What is the posterior and its mean?",
            level: "Easy",
            a: "Beta(2 + 5, 8 + 15) = Beta(7, 23). The mean is 7/30 ≈ 0.233, between the prior mean 0.2 and the MLE 0.25, closer to the MLE because 20 real observations outweigh the 10 pseudo-observations.",
          },
          {
            q: "How does the choice of prior affect the result as data accumulate?",
            level: "Medium",
            a: "The posterior mean weights the prior by (α + β)/(α + β + n), so its influence vanishes at rate 1/n. With enough data, reasonable priors give nearly identical posteriors. The exceptions are priors that assign zero probability to the truth, and tiny datasets where the prior dominates.",
          },
          {
            q: "Explain the difference between a credible interval and a confidence interval, and when they roughly agree.",
            level: "Medium",
            a: "A credible interval is a posterior probability statement about the parameter. A confidence interval is a statement about long-run coverage of the procedure; any single computed interval either contains the truth or not. With lots of data and a diffuse prior, the posterior is approximately normal and centered at the MLE, so the two intervals nearly coincide numerically, though their interpretations remain different.",
          },
          {
            q: "How would you run a Bayesian A/B test and what decision rule would you use?",
            level: "Medium",
            a: "Model each arm's conversions as binomial with a Beta prior, so each posterior is Beta(α + conversions, β + failures). Draw many samples from both, then compute P(B > A), the credible interval of the relative lift, and the expected loss from choosing B. Ship when expected loss is below a pre-agreed threshold of practical significance. Because the posterior is valid at any time, monitoring is less awkward than with fixed-horizon p-values, though stopping rules still deserve care and priors should be sensible.",
          },
          {
            q: "Why is the posterior predictive wider than a plug-in prediction, and what is MAP versus the posterior mean?",
            level: "Hard",
            a: "The plug-in binomial fixes p at an estimate and ignores uncertainty about it. The posterior predictive integrates over p, so it adds parameter uncertainty on top of sampling noise, giving a beta-binomial with extra variance that shrinks as n grows. MAP is the posterior mode, which for Beta(α', β') with α', β' > 1 is (α' − 1)/(α' + β' − 2). It equals the MLE under a flat prior but is not invariant to reparameterization. The posterior mean α'/(α' + β') minimizes squared error, and the median minimizes absolute error.",
          },
        ]}
      />
    </>
  );
}
