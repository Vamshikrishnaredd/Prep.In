import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AsymptoticNormality, CoinLikelihood, CurvatureFisher, NormalMleExplorer } from "./widgets/maximum-likelihood";

export default function MaximumLikelihood() {
  return (
    <>
      <Lead>
        <p>
          Maximum likelihood is the principle behind almost every loss function you&apos;ll be asked about: least squares, log loss, cross-entropy,
          Poisson regression. Interviewers want to see you write down a likelihood, take the log, differentiate, and explain where standard errors come
          from. You&apos;ll do all of it here by hand: slide a parameter until the data look most probable, fit a normal by dragging a bell curve, and
          watch curvature turn into a confidence interval.
        </p>
      </Lead>

      <Section id="likelihood" title="The likelihood: same formula, read backwards" eyebrow="Basics">
        <p>
          A probability model <Tex>{String.raw`f(x \mid \theta)`}</Tex> tells you how likely each outcome is for a fixed parameter. The{" "}
          <strong>likelihood</strong> uses the same formula the other way round: hold the observed data fixed and ask how probable they are under each
          candidate <Tex>{String.raw`\theta`}</Tex>. For independent observations the probabilities multiply:
        </p>
        <Formula
          label="Likelihood and log-likelihood"
          tex={String.raw`L(\theta) = \prod_{i=1}^{n} f(x_i \mid \theta), \qquad \ell(\theta) = \log L(\theta) = \sum_{i=1}^{n} \log f(x_i \mid \theta), \qquad \hat\theta_{\text{MLE}} = \arg\max_\theta \ell(\theta)`}
        >
          The likelihood is <em>not</em> a probability distribution over θ: it doesn&apos;t integrate to 1 and says nothing about which θ is
          &quot;probably true&quot; without a prior (that&apos;s Bayesian inference). It only ranks parameter values by how well they explain the data.
        </Formula>
        <p>
          For coin flips with k heads in n tosses, <Tex>{String.raw`L(p) = p^k(1-p)^{n-k}`}</Tex>. Find its peak by hand before reading the derivation
          below:
        </p>
        <CoinLikelihood />
        <Formula
          label="The coin-flip MLE, derived"
          tex={String.raw`\ell(p) = k\log p + (n-k)\log(1-p), \qquad \frac{d\ell}{dp} = \frac{k}{p} - \frac{n-k}{1-p} = 0 \;\Longrightarrow\; \hat p = \frac{k}{n}`}
        >
          The derivative of the log-likelihood is called the <strong>score</strong>; it&apos;s the slope of the tangent in the lower plot. The MLE is
          where the score is zero. Here the answer is the obvious one, the sample proportion, which is reassuring: MLE formalizes common sense.
        </Formula>
        <QuickCheck
          question="Why do we maximize the log-likelihood instead of the likelihood itself?"
          options={[
            "The log-likelihood has a different maximum that is less biased",
            "Same maximizer (log is increasing), but sums are easier to differentiate and don't underflow like products of many small numbers",
            "The likelihood can be negative, the log-likelihood can't",
            "Because the log-likelihood is a probability distribution over θ",
          ]}
          answer={1}
          explanation={
            <>
              log is strictly increasing, so it can&apos;t move the argmax. It turns a product into a sum (one derivative per data point) and avoids
              numerical underflow: the likelihood of 1,000 coin flips is around 10<sup>−300</sup>, at the edge of what a double can hold.
            </>
          }
        />
      </Section>

      <Section id="normal" title="Fitting a normal: μ, σ and the likelihood surface" eyebrow="Core">
        <p>
          With two parameters the log-likelihood is a surface. For a normal model each point contributes the log of its density, so a bell that puts
          high density where the points are wins. Try it with both hands: drag the bell on the left, or the dot on the surface on the right.
        </p>
        <NormalMleExplorer />
        <Formula
          label="Normal MLE"
          tex={String.raw`\ell(\mu,\sigma) = -\frac{n}{2}\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum_i (x_i-\mu)^2 \;\Longrightarrow\; \hat\mu = \bar x, \qquad \hat\sigma^2 = \frac{1}{n}\sum_i (x_i - \bar x)^2`}
        >
          Setting <Tex>{String.raw`\partial\ell/\partial\mu = 0`}</Tex> gives the sample mean; setting <Tex>{String.raw`\partial\ell/\partial\sigma = 0`}</Tex>{" "}
          gives the <em>divide-by-n</em> variance. Its expectation is <Tex>{String.raw`\tfrac{n-1}{n}\sigma^2`}</Tex>, so the MLE of the variance is
          biased low; the familiar n − 1 version is the unbiased correction. MLEs are consistent but not always unbiased.
        </Formula>
        <Callout kind="intuition">
          <p>
            Notice two things in the widget. First, the μ-term is exactly a sum of squared errors: maximizing a Gaussian likelihood <em>is</em> least
            squares. Second, drag one point far out and both μ̂ and σ̂ chase it: the Gaussian likelihood punishes a far point quadratically, the same
            outlier sensitivity as MSE.
          </p>
        </Callout>
        <CodeBlock
          title="MLE in practice: closed form, scipy, and numerical optimization"
          code={`import numpy as np
from scipy import stats, optimize

x = np.array([4.1, 5.3, 6.0, 3.2, 5.5, 4.8, 7.1, 5.0])

mu_hat, sigma_hat = x.mean(), x.std()      # closed form (std uses ddof=0: the MLE)
stats.norm.fit(x)                          # same two numbers

# Any model: minimize the negative log-likelihood numerically
def nll(params):
    mu, log_sigma = params                  # optimize log(sigma) so sigma stays > 0
    return -stats.norm.logpdf(x, mu, np.exp(log_sigma)).sum()

res = optimize.minimize(nll, x0=[0.0, 0.0])
res.x[0], np.exp(res.x[1])                 # matches mu_hat, sigma_hat`}
          highlightLines={[6, 12]}
        />
      </Section>

      <Section id="losses" title="Your loss function is a likelihood in disguise" eyebrow="Core">
        <p>
          Maximizing <Tex>{String.raw`\ell(\theta)`}</Tex> is the same as minimizing the average negative log-likelihood. Choose the noise model and the
          familiar losses fall out:
        </p>
        <CompareTable
          head={["If you assume y given x is…", "−log-likelihood per point is…", "…which is the loss called"]}
          rows={[
            ["Normal, fixed σ", "(y − ŷ)² / 2σ² + const", "Mean squared error"],
            ["Laplace", "|y − ŷ| / b + const", "Mean absolute error"],
            ["Bernoulli(q)", "−[y log q + (1 − y) log(1 − q)]", "Binary cross-entropy (log loss)"],
            ["Categorical(q₁…q_K)", "−log q_y", "Cross-entropy (softmax loss)"],
            ["Poisson(λ)", "λ − y log λ + const", "Poisson deviance (count models)"],
          ]}
        />
        <Formula
          label="MLE = minimum cross-entropy = minimum KL divergence"
          tex={String.raw`-\frac{1}{n}\ell(\theta) = -\frac1n\sum_i \log q_\theta(x_i) = H(\hat p_{\text{data}}, q_\theta) = H(\hat p_{\text{data}}) + D_{\text{KL}}\big(\hat p_{\text{data}}\,\|\,q_\theta\big)`}
          where={[
            [String.raw`\hat p_{\text{data}}`, "the empirical distribution of the sample"],
            [String.raw`q_\theta`, "the model's distribution"],
            [String.raw`H(\hat p_{\text{data}})`, "entropy of the data: doesn't depend on θ"],
          ]}
        >
          The entropy term is a constant, so the MLE is the model closest to the data in KL divergence. That&apos;s why a classifier trained with
          cross-entropy is literally doing maximum likelihood.
        </Formula>
        <Callout kind="tip">
          <p>
            Add a prior and you get MAP estimation: <Tex>{String.raw`\arg\max_\theta\, \ell(\theta) + \log p(\theta)`}</Tex>. A Gaussian prior on the
            weights adds an L2 penalty (ridge); a Laplace prior adds L1 (lasso). &quot;Regularization is a prior&quot; is a favorite interview line.
          </p>
        </Callout>
      </Section>

      <Section id="fisher" title="How sure are we? Curvature and Fisher information" eyebrow="Advanced">
        <p>
          A sharp likelihood peak means the data rule out nearby parameter values; a flat one means they barely distinguish them. The curvature at the
          peak measures exactly that, and it becomes the standard error.
        </p>
        <Formula
          label="Fisher information and the standard error"
          tex={String.raw`I(\theta) = -E\!\left[\frac{\partial^2 \ell}{\partial\theta^2}\right] = \operatorname{Var}\!\left[\frac{\partial \ell}{\partial \theta}\right], \qquad \operatorname{SE}(\hat\theta) \approx \frac{1}{\sqrt{I(\hat\theta)}}`}
          where={[
            [String.raw`-\partial^2\ell/\partial\theta^2`, "curvature of the log-likelihood (sharpness of the peak)"],
            [String.raw`I(\theta) = n\,I_1(\theta)`, "n independent points add their information"],
          ]}
        >
          For coin flips, <Tex>{String.raw`I(p) = n / (p(1-p))`}</Tex>, so <Tex>{String.raw`\operatorname{SE} = \sqrt{\hat p(1-\hat p)/n}`}</Tex>: the
          standard error of a proportion you already know, now derived from curvature.
        </Formula>
        <CurvatureFisher />
        <QuickCheck
          question="You quadruple the number of observations. What happens to the standard error of the MLE (for large n)?"
          options={["It is divided by 4", "It is divided by 2", "It stays the same; only bias changes", "It is divided by 16"]}
          answer={1}
          explanation={
            <>
              Information adds up: 4× the data gives 4× the curvature, and SE = 1/√I shrinks by √4 = 2. That √n law is why precision is expensive.
            </>
          }
        />
        <SubHeading>Asymptotic normality</SubHeading>
        <p>
          Under regularity conditions (the true θ is inside the parameter space, the model is identifiable, the likelihood is smooth), the MLE is
          consistent and approximately normal for large n:
        </p>
        <Formula
          label="The large-sample distribution of the MLE"
          tex={String.raw`\hat\theta \;\overset{\text{approx}}{\sim}\; \mathcal N\!\left(\theta,\; \frac{1}{n\,I_1(\theta)}\right) \qquad\text{and}\qquad 2\big[\ell(\hat\theta) - \ell(\theta_0)\big] \;\overset{H_0}{\sim}\; \chi^2_1`}
        >
          The variance <Tex>{String.raw`1/(n I_1)`}</Tex> is the Cramér–Rao lower bound, so the MLE is asymptotically efficient: no unbiased estimator
          does better in large samples. The second result is the likelihood-ratio test; its 95% cutoff 3.84 halves to the 1.92 drop you saw above.
        </Formula>
        <AsymptoticNormality />
        <Callout kind="pitfall" title="When MLE misbehaves">
          <p>
            Small samples (biased, skewed estimates as you just saw); parameters on a boundary (p̂ = 0 after 10 tails gives SE = 0); perfect
            separation in logistic regression (coefficients run off to infinity); Gaussian mixtures (the likelihood is unbounded as one component
            collapses onto a single point); and misspecified models (the MLE converges to the KL-closest wrong model, and the 1/I standard errors need
            the sandwich correction).
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Recipe", body: "Write L(θ) = Π f(xᵢ|θ), take logs, differentiate, set the score to zero, check it's a maximum." },
            { title: "Classic answers", body: "Bernoulli p̂ = k/n; Normal μ̂ = x̄, σ̂² = Σ(x − x̄)²/n (biased); Poisson λ̂ = x̄; Exponential λ̂ = 1/x̄." },
            { title: "Losses", body: "Gaussian → MSE, Laplace → MAE, Bernoulli → log loss, categorical → cross-entropy. MLE = min KL to the data." },
            { title: "Uncertainty", body: "Fisher information = curvature; SE ≈ 1/√I(θ̂). More data, sharper peak, SE ∝ 1/√n." },
            { title: "Large-sample theory", body: "Consistent, asymptotically normal and efficient (hits the Cramér–Rao bound). LR test: 2Δℓ ~ χ²." },
            { title: "MAP", body: "MLE + log prior. Gaussian prior = L2/ridge, Laplace prior = L1/lasso." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain maximum likelihood estimation to a product manager.",
            a: (
              <p>
                We have a model with a knob (say, the true click rate). For every knob setting we ask: if this were the truth, how probable would the
                data we actually saw be? MLE picks the setting that makes the observed data most probable. With 30 clicks out of 1,000 impressions,
                3% is the click rate under which seeing exactly that is most likely.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Derive the MLE of p for n Bernoulli trials with k successes.",
            a: (
              <p>
                <Tex>{String.raw`\ell(p) = k\log p + (n-k)\log(1-p)`}</Tex>. The derivative <Tex>{String.raw`k/p - (n-k)/(1-p)`}</Tex> is zero at{" "}
                <Tex>{String.raw`\hat p = k/n`}</Tex>. The second derivative <Tex>{String.raw`-k/p^2 - (n-k)/(1-p)^2`}</Tex> is negative, so it&apos;s a
                maximum. Its negative expectation gives <Tex>{String.raw`I(p) = n/(p(1-p))`}</Tex> and the standard error{" "}
                <Tex>{String.raw`\sqrt{\hat p(1-\hat p)/n}`}</Tex>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the MLE of the variance of a normal distribution, and is it unbiased?",
            a: (
              <p>
                <Tex>{String.raw`\hat\sigma^2 = \frac1n\sum (x_i - \bar x)^2`}</Tex>. It&apos;s biased:{" "}
                <Tex>{String.raw`E[\hat\sigma^2] = \frac{n-1}{n}\sigma^2`}</Tex>, because the deviations are measured from x̄, which is itself fitted
                to the data and sits closer to the points than the true μ. Multiplying by n/(n − 1) gives the unbiased sample variance. The bias vanishes
                as n grows, so the MLE is still consistent.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Show that logistic regression's loss is a negative log-likelihood.",
            a: (
              <p>
                Model <Tex>{String.raw`y_i \sim \text{Bernoulli}(q_i)`}</Tex> with <Tex>{String.raw`q_i = \sigma(w^\top x_i)`}</Tex>. The likelihood is{" "}
                <Tex>{String.raw`\prod q_i^{y_i}(1-q_i)^{1-y_i}`}</Tex>, so the negative log-likelihood is{" "}
                <Tex>{String.raw`-\sum [y_i\log q_i + (1-y_i)\log(1-q_i)]`}</Tex>: binary cross-entropy. It&apos;s convex in w but has no closed form, so we
                use gradient methods or Newton&apos;s method (IRLS), where the Hessian is the observed Fisher information.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "You observe daily support-ticket counts 3, 5, 4, 8, 5. Assuming a Poisson model, what's the MLE of λ and its standard error?",
            a: (
              <p>
                <Tex>{String.raw`\ell(\lambda) = \sum (x_i\log\lambda - \lambda) + C`}</Tex>, derivative <Tex>{String.raw`\sum x_i/\lambda - n = 0`}</Tex>, so{" "}
                <Tex>{String.raw`\hat\lambda = \bar x = 25/5 = 5`}</Tex>. Fisher information <Tex>{String.raw`I(\lambda) = n/\lambda`}</Tex>, so{" "}
                <Tex>{String.raw`\operatorname{SE} = \sqrt{\hat\lambda/n} = \sqrt{5/5} = 1`}</Tex>, giving a rough 95% interval of 5 ± 2 (better: a
                likelihood-ratio or exact Poisson interval, since n is tiny).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is Fisher information and how does it give you standard errors?",
            a: (
              <p>
                It&apos;s the expected curvature of the log-likelihood, <Tex>{String.raw`I(\theta) = -E[\ell''(\theta)]`}</Tex>, equivalently the variance of
                the score. High curvature means the data sharply distinguish nearby θ values. Asymptotically{" "}
                <Tex>{String.raw`\hat\theta \sim \mathcal N(\theta, I(\theta)^{-1})`}</Tex>, so SE = 1/√I (with several parameters, the square roots of
                the diagonal of the inverse information matrix). This is what <code>statsmodels</code> reports for GLM coefficients.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "MLE vs MAP vs full Bayesian: when do they differ and why does it matter?",
            a: (
              <p>
                MLE maximizes <Tex>{String.raw`\ell(\theta)`}</Tex>; MAP maximizes <Tex>{String.raw`\ell(\theta) + \log p(\theta)`}</Tex>; full Bayes keeps the
                whole posterior. They agree with lots of data (the likelihood swamps the prior). They differ with little data or many parameters: 3
                heads in 3 flips gives MLE p̂ = 1 (overconfident), MAP with a Beta(2, 2) prior gives 0.8, and the posterior mean is 5/7 ≈ 0.71. MAP is
                regularized MLE; full Bayes also propagates uncertainty into predictions.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Give two situations where the MLE fails or needs care.",
            a: (
              <p>
                (1) Perfect separation in logistic regression: the likelihood keeps increasing as weights grow, so the MLE doesn&apos;t exist; fix with
                regularization or Firth&apos;s correction. (2) Gaussian mixtures: placing a component on a single data point with σ → 0 sends the likelihood to
                infinity; use EM with a variance floor or a prior. Others: boundary estimates (p̂ = 0 with zero SE), small-sample bias (σ̂², 1/x̄), and
                misspecification (use robust sandwich standard errors).
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
