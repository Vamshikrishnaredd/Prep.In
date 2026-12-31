import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AsymptoticNormality, CoinLikelihood, CurvatureFisher, NormalMleExplorer } from "./widgets/maximum-likelihood";

/** Five possible bags (0 to 4 red sweets) and, above each, the chance out of 64 of drawing red, red, yellow. */
function FiveBagsPicture() {
  const chances = [0, 3, 8, 9, 0];
  // where the four sweets sit inside a bag
  const spots = [
    [-8, 114],
    [8, 114],
    [-8, 130],
    [8, 130],
  ];
  return (
    <svg
      viewBox="0 0 260 166"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five small bags holding 0 to 4 red sweets. The bars above them have heights 0, 3, 8, 9 and 0. The bag with 3 red sweets has the tallest bar."
    >
      <line x1={8} y1={100} x2={252} y2={100} stroke="#a1a1aa" strokeWidth={1.5} />
      {chances.map((c, red) => {
        const x = 30 + red * 50;
        return (
          <g key={red}>
            <rect x={x - 14} y={100 - c * 9} width={28} height={c * 9} fill={red === 3 ? "#ea580c" : "#818cf8"} />
            <text x={x} y={95 - c * 9} fontSize={11} textAnchor="middle" fill="#52525b">
              {c}
            </text>
            <rect x={x - 19} y={104} width={38} height={36} rx={9} fill="none" stroke="#a1a1aa" strokeWidth={1.5} />
            {spots.map(([dx, y], i) => (
              <circle key={i} cx={x + dx} cy={y} r={6} fill={i < red ? "#dc2626" : "#facc15"} />
            ))}
          </g>
        );
      })}
      <text x={130} y={159} fontSize={10} textAnchor="middle" fill="#52525b">
        bar: chance of red, red, yellow (in 64)
      </text>
    </svg>
  );
}

export default function MaximumLikelihood() {
  return (
    <>
      <Lead>
        <p>
          A closed bag holds 4 sweets, some red and some yellow. You draw one, note its colour, put it back and shake. After three draws you have red,
          red, yellow. How many of the 4 sweets are red?
        </p>
        <p>
          You cannot know for sure. But you can ask which bag would most often give you what you saw. That is <strong>maximum likelihood</strong>. Many
          models in machine learning are trained with this one idea.
        </p>
      </Lead>

      <BigIdea
        hook="Try every possible truth, and keep the one that makes your data least surprising."
        because="A truth that often produces what you saw explains it better than one that rarely does. A truth that can never produce it is ruled out."
      >
        <FiveBagsPicture />
      </BigIdea>

      <Section id="by-hand" title="The bag of sweets, by hand" eyebrow="Start here">
        <QuickCheck
          kind="predict"
          question="4 sweets, draws: red, red, yellow. Which bag explains these draws best?"
          options={["1 red sweet", "2 red sweets", "3 red sweets", "4 red sweets"]}
          answer={2}
          explanation="3 red, closely followed by 2 red. The table below tries every bag."
        />
        <p>
          For each bag, ask: <em>if this were the bag, how often would I see red, red, yellow?</em> With 3 red sweets, a draw is red 3 times in 4. It is
          yellow 1 time in 4. You put the sweet back, so one draw does not change the next. So you multiply the three chances.
        </p>
        <CompareTable
          head={["Red in bag", "Red×red×yell.", "Chance"]}
          rows={[
            ["0", "0 × 0 × 1", "0/64"],
            ["1", "¼ × ¼ × ¾", "3/64"],
            ["2", "½ × ½ × ½", "8/64"],
            ["3", "¾ × ¾ × ¼", "9/64"],
            ["4", "1 × 1 × 0", "0/64"],
          ]}
          caption="0 red can never give a red sweet. 4 red can never give a yellow one."
        />
        <p>
          The largest number is 9/64, so your best guess is <strong>3 red sweets</strong>.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The unknown share of red sweets", "parameter", "θ (“theta”)"],
            ["Red, red, yellow", "data", "x₁, x₂, x₃"],
            ["How often a given θ would give your data", "likelihood", "L(θ)"],
            ["The θ with the highest likelihood (here ¾)", "maximum likelihood estimate (MLE)", "θ̂ (“theta-hat”)"],
          ]}
        />
      </Section>

      <Section id="likelihood" title="The likelihood: same formula, read backwards" eyebrow="Basics">
        <p>
          A <strong>probability model</strong> is a rule that says how likely each outcome is, once θ is fixed. Our rule: red has chance θ. It is
          written <Tex>{String.raw`f(x \mid \theta)`}</Tex>: the chance of outcome x, given θ.
        </p>
        <p>
          The <strong>likelihood</strong> reads the same rule backwards. The data stay fixed, because you have already seen them. Now you change θ and
          watch how probable those data become. Draws that do not affect each other are called <strong>independent</strong>, and their chances
          multiply.
        </p>
        <Formula
          label="Likelihood and maximum likelihood estimate"
          tex={String.raw`L(\theta) = \prod_{i=1}^{n} f(x_i \mid \theta), \qquad \hat\theta_{\text{MLE}} = \arg\max_\theta L(\theta)`}
          where={[
            [String.raw`x_i`, "the i-th thing you observed"],
            [String.raw`n`, "how many you observed"],
            [String.raw`\prod`, "multiply these together, one for each i"],
            [String.raw`\arg\max_\theta`, "the θ that gives the largest value"],
          ]}
        >
          <strong>In words:</strong> multiply the chances of what you saw, then pick the θ where that product is largest. For θ = ¾: ¾ × ¾ × ¼ = 9/64.
        </Formula>
        <Trap
          title="“9/64 is the chance that the bag has 3 red”"
          wrong="The chance that 3 of the sweets are red is 9/64."
          right="9/64 is the chance of red, red, yellow if 3 sweets are red. The five numbers 0, 3, 8, 9, 0 add up to 20 out of 64, not to 1."
          why={
            <>
              A likelihood only ranks values of θ. To get the chance of each bag you also need a starting belief, called a <strong>prior</strong>. See{" "}
              <Link href="/statistics/bayesian-inference" className="text-indigo-700 underline">Bayesian inference</Link>.
            </>
          }
        />
        <p>
          Now let θ be any number from 0 to 1, not only quarters. The best value for the bag draws is 2/3: 2 red out of 3 draws. The same holds for a
          coin. With k heads in n tosses, call the chance of heads p. Then <Tex>{String.raw`L(p) = p^k(1-p)^{n-k}`}</Tex>, and the peak is at k/n.
        </p>
        <p>Find that peak yourself. Drag p and watch both curves. The lower curve is the logarithm of the upper one (explained next).</p>
        <CoinLikelihood />

        <SubHeading>Why take logarithms?</SubHeading>
        <p>
          Every extra draw multiplies in another number below 1. After many draws the product is too small for a computer to store, and it becomes 0.
        </p>
        <CodeBlock
          title="The five bags, then a product that vanishes"
          code={`import numpy as np
for red in range(5):
    t = red / 4                       # theta: the share of red sweets
    L = t * t * (1 - t)               # red, red, yellow
    print(red, "red:", L, "=", round(L * 64), "/ 64")

print("1000 draws:", 0.5 ** 1000)     # 1000 fair coin tosses
print("1100 draws:", 0.5 ** 1100)     # too small to store
print("log of it: ", round(1100 * np.log(0.5), 1))`}
          output={`0 red: 0.0 = 0 / 64
1 red: 0.046875 = 3 / 64
2 red: 0.125 = 8 / 64
3 red: 0.140625 = 9 / 64
4 red: 0.0 = 0 / 64
1000 draws: 9.332636185032189e-302
1100 draws: 0.0
log of it:  -762.5`}
        />
        <p>
          The <strong>logarithm</strong> (log) of a number is the power you raise e ≈ 2.718 to in order to get it. Two facts make it useful:
        </p>
        <ul>
          <li>The log of a product is the sum of the logs. A sum of many numbers stays a normal size.</li>
          <li>A larger number always has a larger log. So the best θ stays the same.</li>
        </ul>
        <p>
          The log of the likelihood is the <strong>log-likelihood</strong>, written ℓ(θ).
        </p>
        <Formula
          label="Log-likelihood"
          tex={String.raw`\ell(\theta) = \log L(\theta) = \sum_{i=1}^{n} \log f(x_i \mid \theta), \qquad \hat\theta_{\text{MLE}} = \arg\max_\theta \ell(\theta)`}
          phoneTex={String.raw`\begin{gathered}\ell(\theta) = \log L(\theta) = \sum_{i=1}^{n} \log f(x_i \mid \theta)\\ \hat\theta_{\text{MLE}} = \arg\max_\theta \ell(\theta)\end{gathered}`}
          where={[[String.raw`\sum`, "add these up, one for each i"]]}
        >
          <strong>In words:</strong> add the logs instead of multiplying the chances. For θ = ¾: log ¾ + log ¾ + log ¼ = −1.96, which is log(9/64). For
          θ = ½ it is −2.08, which is lower.
        </Formula>

        <SubHeading>Finding the top of the hill</SubHeading>
        <p>
          Picture ℓ(θ) as a hill. The <strong>derivative</strong> is its slope: how fast the height changes when you nudge θ. At the top of a smooth
          hill the slope is zero. The slope of the log-likelihood is called the <strong>score</strong>. For k red in n draws:
        </p>
        <Formula
          label="The coin-flip MLE, derived"
          tex={String.raw`\ell(p) = k\log p + (n-k)\log(1-p), \qquad \frac{d\ell}{dp} = \frac{k}{p} - \frac{n-k}{1-p} = 0 \;\Longrightarrow\; \hat p = \frac{k}{n}`}
          phoneTex={String.raw`\begin{gathered}\ell(p) = k\log p + (n-k)\log(1-p)\\ \frac{d\ell}{dp} = \frac{k}{p} - \frac{n-k}{1-p} = 0\\ \hat p = \frac{k}{n}\end{gathered}`}
          where={[[String.raw`\frac{d\ell}{dp}`, "the score: the slope of the log-likelihood at p"]]}
        >
          <strong>In words:</strong> with 2 red in 3 draws, the score at p = ½ is 4 − 2 = +2, so go up. At p = ¾ it is about −1.3, so go back. At p =
          2/3 it is 3 − 3 = 0: the top. The answer is the plain share, which is reassuring.
        </Formula>
        <Callout kind="note" title="Going deeper: when the peak is at an edge">
          <p>If every draw is red (k = n), the hill keeps rising up to p = 1. The best value is still k/n, but the slope there is not zero.</p>
        </Callout>
        <QuickCheck
          question="Why do we maximize the log-likelihood instead of the likelihood itself?"
          options={[
            "Its peak is at a different, less biased place",
            "Same peak, but sums are easier to work with and do not shrink to 0 in a computer",
            "The likelihood can be negative, the log-likelihood cannot",
            "The log-likelihood is a set of chances for θ",
          ]}
          answer={1}
          explanation={
            <>
              A larger number always has a larger log, so the peak cannot move. The log turns a product into a sum, with one slope per data point. It
              also avoids <strong>underflow</strong>: numbers too small to store.
            </>
          }
        />
      </Section>

      <Section id="normal" title="Fitting a bell curve: two dials, μ and σ" eyebrow="Core">
        <p>
          Now the data are measurements, such as 8 waiting times in minutes. A common model is the bell curve, called the{" "}
          <strong>normal distribution</strong> (or Gaussian). It has two dials. μ (“mu”) is where the centre sits. σ (“sigma”) is how wide it is.
        </p>
        <p>
          The height of the curve at a point is its <strong>density</strong>. It plays the part that the chance played for the sweets. So a bell that is
          tall where your points are wins. With two dials, ℓ(μ, σ) is no longer one curve. It is a landscape, like a hill on a map.
        </p>
        <p>Drag the bell on the left, or the dot on the map on the right. Try to make the gap to the maximum zero.</p>
        <NormalMleExplorer />
        <Formula
          label="Normal MLE"
          tex={String.raw`\ell(\mu,\sigma) = -\frac{n}{2}\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum_i (x_i-\mu)^2 \;\Longrightarrow\; \hat\mu = \bar x, \qquad \hat\sigma^2 = \frac{1}{n}\sum_i (x_i - \bar x)^2`}
          phoneTex={String.raw`\begin{gathered}\ell(\mu,\sigma) = -\tfrac{n}{2}\log(2\pi\sigma^2)\\ -\,\tfrac{1}{2\sigma^2}\textstyle\sum_i (x_i-\mu)^2\\ \hat\mu = \bar x\\ \hat\sigma^2 = \tfrac{1}{n}\textstyle\sum_i (x_i - \bar x)^2\end{gathered}`}
          where={[
            [String.raw`\bar x`, "“x-bar”: the average of your numbers"],
            [String.raw`\sigma^2`, "the variance: the typical squared distance from the centre"],
            [String.raw`\hat\mu,\ \hat\sigma`, "the hat means “estimated from the data”"],
          ]}
        >
          <strong>In words:</strong> the best centre is the average, and the best variance is the average squared distance from it. For the 8 numbers in
          the code below: μ̂ = 41 ÷ 8 = 5.125. The squared distances add to 9.715, so σ̂² = 9.715 ÷ 8 = 1.214 and σ̂ = 1.102.
        </Formula>
        <p>
          You get these by setting both slopes to zero: <Tex>{String.raw`\partial\ell/\partial\mu = 0`}</Tex> and{" "}
          <Tex>{String.raw`\partial\ell/\partial\sigma = 0`}</Tex>. The curly ∂ means the slope along one dial while the other stays still.
        </p>
        <Callout kind="intuition">
          <p>
            Look at the part with μ: it is a sum of squared misses. So the best centre for a normal model is the <strong>least squares</strong> answer.
            Also drag one point far away. Both μ̂ and σ̂ chase it, because a far point costs its distance squared. A point like that is an{" "}
            <strong>outlier</strong>.
          </p>
        </Callout>
        <Trap
          title="“maximum likelihood estimates are always unbiased”"
          wrong="σ̂² divides by n, and it is right on average."
          right={
            <>
              σ̂² is too small on average: its average value is <Tex>{String.raw`\tfrac{n-1}{n}\sigma^2`}</Tex>. Dividing by n − 1 fixes that. For the 8
              numbers, σ goes from 1.102 to 1.178.
            </>
          }
          why={
            <>
              You measure distances from x̄, which was fitted to these very points. So it sits closer to them than the true μ does.{" "}
              <strong>Biased</strong> means wrong on average. MLEs usually close in on the truth as n grows (they are{" "}
              <strong>consistent</strong>), but they can be biased for small n.
            </>
          }
        />
        <p>The code finds the answer by formula, with a library, and by searching. All three agree.</p>
        <CodeBlock
          title="Three ways to get the same fit"
          code={`import numpy as np
from scipy import stats, optimize

x = np.array([4.1, 5.3, 6.0, 3.2, 5.5, 4.8, 7.1, 5.0])

mu_hat, sigma_hat = x.mean(), x.std()      # std divides by n: this is the MLE
print("by formula:", round(mu_hat, 3), round(sigma_hat, 3))
print("scipy fit: ", *np.round(stats.norm.fit(x), 3))

# Any model: minimize the negative log-likelihood (nll) with the computer
def nll(params):
    mu, log_sigma = params                  # search log(sigma), so sigma stays > 0
    return -stats.norm.logpdf(x, mu, np.exp(log_sigma)).sum()

res = optimize.minimize(nll, x0=[0.0, 0.0])
print("optimizer: ", round(res.x[0], 3), round(np.exp(res.x[1]), 3))
print("divide by n - 1:", round(x.std(ddof=1), 3))`}
          output={`by formula: 5.125 1.102
scipy fit:  5.125 1.102
optimizer:  5.125 1.102
divide by n - 1: 1.178`}
          highlightLines={[6, 13]}
        />
      </Section>

      <Section id="losses" title="Your loss function is a likelihood in disguise" eyebrow="Core">
        <p>
          A <strong>loss</strong> is the penalty a model pays for its misses. Training makes the loss small. Making ℓ(θ) large is the same as making
          minus ℓ(θ), averaged over the data points, small. That average is the <strong>negative log-likelihood</strong>.
        </p>
        <p>
          So you choose how you think the answers y scatter around the model&apos;s prediction, and a familiar loss appears. In the table, ŷ is the
          predicted number, q a predicted chance and λ a predicted average count. “const” is a part that training cannot change.
        </p>
        <CompareTable
          head={["If you assume y given x is…", "−log-likelihood per point is…", "…which is the loss called"]}
          rows={[
            ["Normal, fixed σ (bell-shaped noise)", "(y − ŷ)² / 2σ² + const", "Mean squared error"],
            ["Laplace (a sharp peak and more big misses; b is its width)", "|y − ŷ| / b + const", "Mean absolute error"],
            ["Bernoulli(q) (yes or no)", "−[y log q + (1 − y) log(1 − q)]", "Binary cross-entropy (log loss)"],
            ["Categorical(q₁…q_K) (one of K classes)", "−log q_y", "Cross-entropy (softmax loss)"],
            ["Poisson(λ) (counts: 0, 1, 2 …)", "λ − y log λ + const", "Poisson deviance (count models)"],
          ]}
        />
        <p>
          Here is another view. Your data have their own shares: 2/3 red, 1/3 yellow. The model has its shares too. The{" "}
          <strong>KL divergence</strong> measures how far the model&apos;s shares are from the data&apos;s shares. It is 0 when they match and above 0
          otherwise.
        </p>
        <Formula
          label="MLE = minimum cross-entropy = minimum KL divergence"
          tex={String.raw`-\frac{1}{n}\ell(\theta) = -\frac1n\sum_i \log q_\theta(x_i) = H(\hat p_{\text{data}}, q_\theta) = H(\hat p_{\text{data}}) + D_{\text{KL}}\big(\hat p_{\text{data}}\,\|\,q_\theta\big)`}
          phoneTex={String.raw`\begin{gathered}-\tfrac{1}{n}\ell(\theta) = H(\hat p_{\text{data}}, q_\theta)\\ = H(\hat p_{\text{data}}) + D_{\text{KL}}(\hat p_{\text{data}}\,\|\,q_\theta)\end{gathered}`}
          where={[
            [String.raw`\hat p_{\text{data}}`, "the shares seen in the sample"],
            [String.raw`q_\theta`, "the model's chances"],
            [String.raw`H(\hat p_{\text{data}}, q_\theta)`, "cross-entropy: the average surprise of the data under the model"],
            [String.raw`H(\hat p_{\text{data}})`, "entropy of the data: the same for every θ"],
            [String.raw`D_{\text{KL}}`, "the KL divergence"],
          ]}
        >
          <strong>In words:</strong> average surprise = a fixed part + the distance from model to data. For red, red, yellow with θ = ¾ it is 0.654 =
          0.637 + 0.017. With θ = 2/3 the distance is 0. This works for outcomes you can list, like colours. So the MLE is the model closest to the data, and training with cross-entropy <em>is</em>{" "}
          maximum likelihood.
        </Formula>
        <Callout kind="tip">
          <p>
            You can also add a prior, a starting belief <Tex>{String.raw`p(\theta)`}</Tex> about θ. The best θ is then{" "}
            <Tex>{String.raw`\arg\max_\theta\, \ell(\theta) + \log p(\theta)`}</Tex>. This is <strong>MAP</strong> (maximum a posteriori) estimation.
            <br />
            <strong>In words:</strong> with a mild belief in a half-and-half bag, called Beta(2, 2), red, red, yellow gives 3/5 instead of 2/3.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: regularization is a prior">
          <p>
            <strong>Regularization</strong> is a penalty on large model weights. A normal (Gaussian) prior on the weights gives the L2 penalty, on their
            squares (ridge). A Laplace prior gives the L1 penalty, on their sizes (lasso).
          </p>
        </Callout>
      </Section>

      <Section id="fisher" title="How sure are we? Sharp peaks and flat peaks" eyebrow="Advanced">
        <p>
          A sharp peak means that nearby values of θ explain the data much worse, so you are fairly sure. A flat peak means they do almost as well, so
          you are unsure. The bend of the log-likelihood at its top is called the <strong>curvature</strong>.
        </p>
        <p>
          The <strong>Fisher information</strong> I(θ) is the curvature you expect to get. It gives the <strong>standard error</strong> (SE): the
          typical wobble of your estimate from one sample to the next.
        </p>
        <Formula
          label="Fisher information and the standard error"
          tex={String.raw`I(\theta) = -E\!\left[\frac{\partial^2 \ell}{\partial\theta^2}\right] = \operatorname{Var}\!\left[\frac{\partial \ell}{\partial \theta}\right], \qquad \operatorname{SE}(\hat\theta) \approx \frac{1}{\sqrt{I(\hat\theta)}}`}
          phoneTex={String.raw`\begin{gathered}I(\theta) = -E\!\left[\frac{\partial^2 \ell}{\partial\theta^2}\right] = \operatorname{Var}\!\left[\frac{\partial \ell}{\partial \theta}\right]\\ \operatorname{SE}(\hat\theta) \approx \frac{1}{\sqrt{I(\hat\theta)}}\end{gathered}`}
          where={[
            [String.raw`-\partial^2\ell/\partial\theta^2`, "the curvature: minus the second derivative, which is how fast the slope changes"],
            [String.raw`E[\cdot]`, "the average over all the samples you could have got"],
            [String.raw`\operatorname{Var}`, "variance: how much the score jumps between samples"],
            [String.raw`I(\theta) = n\,I_1(\theta)`, "n independent points add their information (I₁ is one point's share)"],
          ]}
        >
          <strong>In words:</strong> more bend, smaller wobble. For draws from the bag, <Tex>{String.raw`I(p) = n / (p(1-p))`}</Tex>. With p̂ = 2/3 and
          n = 3 that is 13.5, so SE = 1/√13.5 = 0.27. This is the familiar <Tex>{String.raw`\operatorname{SE} = \sqrt{\hat p(1-\hat p)/n}`}</Tex>, now found from the bend.
        </Formula>
        <p>
          Move the slider for more flips and watch the peak sharpen. You will see two <strong>95% intervals</strong>: ranges of believable values. The{" "}
          <strong>Wald</strong> one is p̂ ± 1.96 × SE, taken from a matching parabola. The <strong>likelihood-ratio</strong> one keeps every p whose
          log-likelihood is within 1.92 of the top.
        </p>
        <CurvatureFisher />
        <QuickCheck
          question="You collect four times as much data. What happens to the standard error of the MLE (for large n)?"
          options={["It is divided by 4", "It is divided by 2", "It stays the same; only bias changes", "It is divided by 16"]}
          answer={1}
          explanation="Information adds up, so 4 times the data gives 4 times the curvature. SE = 1/√I then shrinks by √4 = 2. In the bag, 12 draws with 8 red give SE 0.136 instead of 0.27."
        />

        <SubHeading>With lots of data, the wobble is a bell curve</SubHeading>
        <p>
          Run the same experiment many times and you get many estimates. With large samples they pile up in a bell shape around the truth. This is
          called <strong>asymptotic normality</strong> (“asymptotic” means: as n grows large).
        </p>
        <p>
          Below, each experiment times n waits and estimates a rate λ (“lambda”): arrivals per unit of time. Change n and watch the shape.
        </p>
        <AsymptoticNormality />
        <Callout kind="note" title="Going deeper: the large-sample rules">
          <p>
            These need some conditions. The true θ is not on an edge of its allowed range. Different θ give different data (the model is{" "}
            <strong>identifiable</strong>). The likelihood is smooth. Then the MLE is consistent and roughly normal for large n.
          </p>
          <Formula
            label="The large-sample distribution of the MLE"
            tex={String.raw`\hat\theta \;\overset{\text{approx}}{\sim}\; \mathcal N\!\left(\theta,\; \frac{1}{n\,I_1(\theta)}\right) \qquad\text{and}\qquad 2\big[\ell(\hat\theta) - \ell(\theta_0)\big] \;\overset{H_0}{\sim}\; \chi^2_1`}
            phoneTex={String.raw`\begin{gathered}\hat\theta \overset{\text{approx}}{\sim} \mathcal N\!\left(\theta,\; \frac{1}{n\,I_1(\theta)}\right)\\ 2\big[\ell(\hat\theta) - \ell(\theta_0)\big] \overset{H_0}{\sim} \chi^2_1\end{gathered}`}
            where={[
              [String.raw`\mathcal N(\text{centre}, \text{variance})`, "a bell curve"],
              [String.raw`\theta_0`, "the value you want to test"],
              [String.raw`H_0`, "the starting assumption that θ equals θ₀"],
              [String.raw`\chi^2_1`, "chi-square with 1 degree of freedom: a normal value squared"],
            ]}
          >
            <strong>In words:</strong> 200 red in 300 draws gives p̂ = 0.667 with SE 0.027. To test p = ½, double the drop in log-likelihood: about 34.
            That is far above the 95% cutoff 3.84, so reject ½. Half of 3.84 is the 1.92 drop in the figure above.
          </Formula>
          <p>
            The variance 1/(nI₁) is the <strong>Cramér–Rao lower bound</strong>: no unbiased estimator can wobble less. The MLE reaches it in large
            samples, so it is called <strong>asymptotically efficient</strong>. The second rule is the <strong>likelihood-ratio test</strong>.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: when MLE misbehaves">
          <ul>
            <li>
              <strong>Small samples:</strong> estimates can be biased and lopsided, as the last figure showed.
            </li>
            <li>
              <strong>Edge values:</strong> 10 tails in 10 tosses gives p̂ = 0 and SE = 0, which claims far too much.
            </li>
            <li>
              <strong>Perfect separation</strong> in logistic regression (one line splits the two classes without a miss): the weights run off to
              infinity.
            </li>
            <li>
              <strong>Gaussian mixtures</strong> (a blend of several bells): one bell can shrink onto a single point, and the likelihood grows without
              limit.
            </li>
            <li>
              <strong>Wrong model:</strong> the MLE settles on the wrong model closest to the truth in KL divergence. The 1/I standard errors then need
              a fix, called the <strong>sandwich</strong> correction.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the maximum likelihood estimate?", back: "The parameter value under which the data you saw are most probable." },
            { front: "Formula for the log-likelihood (independent data)?", back: "ℓ(θ) = sum of log f(xᵢ | θ). Find the θ where it is largest, often where the slope (score) is 0." },
            { front: "How do you get a standard error from the likelihood?", back: "SE ≈ 1 ÷ √I(θ̂), where I is the Fisher information: the expected curvature of ℓ." },
            { front: "Why take logs of the likelihood?", back: "Logs turn a product into a sum, so nothing underflows to 0. The peak stays where it was." },
            { front: "Why does a sharp likelihood peak mean you are sure?", back: "Nearby values explain the data much worse. High curvature means large Fisher information and a small SE." },
            { front: "Is L(θ) the probability that θ is the truth?", back: "No. It is the probability of the data if θ were true. It need not add up to 1. For a probability of θ you need a prior." },
            { front: "Are maximum likelihood estimates always unbiased?", back: "No. The normal variance MLE divides by n and is too small on average. n − 1 fixes it." },
            { front: "Bag of 4 sweets: draws red, red, yellow. Best bag?", back: "3 red: 9/64. Then 2 red: 8/64. If θ may be any number, the best is 2/3." },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/bayesian-inference", title: "Bayesian inference", why: "The same bag of sweets, now with a starting belief, gives the chance of each bag." },
            { href: "/deep-learning/loss-functions", title: "Loss functions", why: "Squared error and cross-entropy are negative log-likelihoods." },
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "Its weights are the ones that make the observed yes and no answers most probable." },
            { href: "/statistics/confidence-intervals", title: "Confidence intervals", why: "A standard error turns into a range of believable values." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Recipe", body: "Write L(θ) = Π f(xᵢ|θ), take logs, differentiate, set the score to zero, check that it is a peak." },
            { title: "Classic answers", body: "Bernoulli p̂ = k/n. Normal μ̂ = x̄, σ̂² = Σ(x − x̄)²/n (biased). Poisson λ̂ = x̄. Exponential λ̂ = 1/x̄." },
            { title: "Losses", body: "Gaussian → MSE, Laplace → MAE, Bernoulli → log loss, categorical → cross-entropy. MLE = smallest KL to the data." },
            { title: "Uncertainty", body: "Fisher information = expected curvature. SE ≈ 1/√I(θ̂). More data, sharper peak, SE shrinks like 1/√n." },
            { title: "Large samples", body: "Usually consistent, roughly normal and efficient (reaches the Cramér–Rao bound). LR test: 2Δℓ follows χ²." },
            { title: "MAP", body: "Log-likelihood + log prior. Gaussian prior = L2/ridge, Laplace prior = L1/lasso." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain maximum likelihood estimation to a product manager.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> we pick the setting that makes what we saw least surprising.
                </p>
                <p>
                  Our model has a knob, say the true click rate. For every knob setting we ask: if this were the truth, how probable would our data be?
                  With 30 clicks out of 1,000 views, 3% is the rate under which exactly that is most likely.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Derive the MLE of p for n Bernoulli trials with k successes.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the best p is the share of successes, k/n.
                </p>
                <p>
                  <Tex>{String.raw`\ell(p) = k\log p + (n-k)\log(1-p)`}</Tex>. The derivative <Tex>{String.raw`k/p - (n-k)/(1-p)`}</Tex> is zero at{" "}
                  <Tex>{String.raw`\hat p = k/n`}</Tex>. The second derivative <Tex>{String.raw`-k/p^2 - (n-k)/(1-p)^2`}</Tex> is negative, so it is a
                  maximum. Its negative expectation gives <Tex>{String.raw`I(p) = n/(p(1-p))`}</Tex> and the standard error{" "}
                  <Tex>{String.raw`\sqrt{\hat p(1-\hat p)/n}`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the MLE of the variance of a normal distribution, and is it unbiased?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is the average squared distance from x̄, and it is a little too small on average.
                </p>
                <p>
                  <Tex>{String.raw`\hat\sigma^2 = \frac1n\sum (x_i - \bar x)^2`}</Tex> and <Tex>{String.raw`E[\hat\sigma^2] = \frac{n-1}{n}\sigma^2`}</Tex>.
                  The distances are measured from x̄, which is fitted to the data and sits closer to the points than the true μ. Multiplying by n/(n − 1)
                  gives the unbiased sample variance. The bias fades as n grows, so the MLE is still consistent.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Show that logistic regression's loss is a negative log-likelihood.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> treat each label as a weighted coin toss, and the minus log of its chance is the log loss.
                </p>
                <p>
                  Model <Tex>{String.raw`y_i \sim \text{Bernoulli}(q_i)`}</Tex> with <Tex>{String.raw`q_i = \sigma(w^\top x_i)`}</Tex>, where σ here is the
                  sigmoid, which squeezes a number into 0 to 1. The likelihood is <Tex>{String.raw`\prod q_i^{y_i}(1-q_i)^{1-y_i}`}</Tex>. So the
                  negative log-likelihood is <Tex>{String.raw`-\sum [y_i\log q_i + (1-y_i)\log(1-q_i)]`}</Tex>: binary cross-entropy. It is convex in the
                  weights w (one bowl) but has no closed-form answer. So we use gradient methods or Newton&apos;s method (IRLS), where the Hessian (the
                  table of second derivatives) is the observed Fisher information.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "You observe daily support-ticket counts 3, 5, 4, 8, 5. Assuming a Poisson model, what's the MLE of λ and its standard error?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the estimate is the average count, 5, with a standard error of 1.
                </p>
                <p>
                  <Tex>{String.raw`\ell(\lambda) = \sum (x_i\log\lambda - \lambda) + C`}</Tex>, derivative <Tex>{String.raw`\sum x_i/\lambda - n = 0`}</Tex>,
                  so <Tex>{String.raw`\hat\lambda = \bar x = 25/5 = 5`}</Tex>. Fisher information <Tex>{String.raw`I(\lambda) = n/\lambda`}</Tex>, so{" "}
                  <Tex>{String.raw`\operatorname{SE} = \sqrt{\hat\lambda/n} = \sqrt{5/5} = 1`}</Tex>. A rough 95% interval is 5 ± 2. With so few days, a
                  likelihood-ratio or exact Poisson interval is better.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is Fisher information and how does it give you standard errors?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it measures how sharp the peak is, and a sharper peak means a smaller standard error.
                </p>
                <p>
                  It is the expected curvature of the log-likelihood, <Tex>{String.raw`I(\theta) = -E[\ell''(\theta)]`}</Tex>, equivalently the variance of
                  the score. For large samples <Tex>{String.raw`\hat\theta \sim \mathcal N(\theta, I(\theta)^{-1})`}</Tex>, so SE = 1/√I. With several
                  parameters, take the square roots of the diagonal of the inverse information matrix. This is what <code>statsmodels</code> reports for
                  GLM (generalized linear model) coefficients.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "MLE vs MAP vs full Bayesian: when do they differ and why does it matter?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they agree with lots of data and can differ a lot with little.
                </p>
                <p>
                  MLE maximizes <Tex>{String.raw`\ell(\theta)`}</Tex>. MAP maximizes <Tex>{String.raw`\ell(\theta) + \log p(\theta)`}</Tex>. Full Bayes
                  keeps the whole posterior (the updated belief over θ). With lots of data the likelihood swamps the prior. With 3 heads in 3 flips, MLE
                  gives p̂ = 1 (overconfident), MAP with a Beta(2, 2) prior gives 0.8, and the posterior mean is 5/7 ≈ 0.71. MAP is regularized MLE. Full
                  Bayes also carries the uncertainty into predictions.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Give two situations where the MLE fails or needs care.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> sometimes there is no highest point, or the highest point is nonsense.
                </p>
                <p>
                  (1) Perfect separation in logistic regression: the likelihood keeps rising as the weights grow, so no MLE exists. Fix it with
                  regularization or Firth&apos;s correction. (2) Gaussian mixtures: a component on a single data point with σ → 0 sends the likelihood to
                  infinity. Use EM (the usual mixture-fitting method) with a variance floor, or a prior. Others: edge estimates (p̂ = 0 with zero SE),
                  small-sample bias (σ̂², 1/x̄), and a wrong model (use robust sandwich standard errors).
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
