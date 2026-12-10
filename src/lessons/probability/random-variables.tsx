import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BalanceBeam, LinearityLab, RerollGame, VarianceSquares } from "./widgets/random-variables";

export default function RandomVariables() {
  return (
    <>
      <Lead>
        <p>
          Expected value is the workhorse of probability interviews: fair prices for games, expected waiting times, expected numbers of matches.
          Two ideas do most of the work. The mean is a <strong>balance point</strong>, and expectation is <strong>linear</strong>, so you can split
          a complicated count into simple indicator pieces even when they depend on each other. Variance then measures how far outcomes typically
          land from that balance point.
        </p>
      </Lead>

      <Section id="pmf-and-mean" title="A random variable is a number attached to each outcome" eyebrow="Basics">
        <p>
          A random variable X maps each outcome of an experiment to a number: the face of a die, the number of heads, your winnings. For a
          discrete X, its <strong>probability mass function</strong> lists <Tex>{String.raw`p(x) = P(X = x)`}</Tex> for each possible value; the
          values are non-negative and add up to 1. The <strong>expected value</strong> weights each value by its probability:
        </p>
        <Formula
          label="Expected value (mean)"
          tex={String.raw`E[X] = \sum_x x\,p(x)`}
          where={[
            [String.raw`x`, "a possible value of X"],
            [String.raw`p(x)`, "its probability, P(X = x)"],
          ]}
        >
          Physically, put weight <Tex>p(x)</Tex> at position <Tex>x</Tex> on a weightless rod: E[X] is where the rod balances, because the torques{" "}
          <Tex>{String.raw`\sum_x p(x)(x - f)`}</Tex> about a pivot <Tex>f</Tex> add to <Tex>E[X] - f</Tex>, which is zero only at the mean.
        </Formula>
        <BalanceBeam />
        <QuickCheck
          question="X is 0 with probability 0.9 and 100 with probability 0.1. What is E[X]?"
          options={["0, the most likely value", "10", "50, halfway between", "100"]}
          answer={1}
          explanation={
            <>
              0 × 0.9 + 100 × 0.1 = 10. The mean need not be a value X can take, and it isn&apos;t the most likely value (the mode) or the middle value
              (the median, 0 here). It&apos;s the long-run average: play many times and you average about 10 per play.
            </>
          }
        />
      </Section>

      <Section id="variance" title="Variance: the average squared distance" eyebrow="Basics">
        <p>
          Two distributions can share a mean and still behave very differently. Variance measures spread as the expected squared distance from the
          mean; the standard deviation takes the square root to get back to the original units.
        </p>
        <Formula
          label="Variance and standard deviation"
          tex={String.raw`\operatorname{Var}(X) = E\big[(X-\mu)^2\big] = \sum_x (x-\mu)^2\,p(x) = E[X^2] - \mu^2, \qquad \sigma = \sqrt{\operatorname{Var}(X)}`}
        >
          The shortcut <Tex>{String.raw`E[X^2] - \mu^2`}</Tex> is usually faster by hand. For a fair die: <Tex>{String.raw`E[X^2] = 91/6`}</Tex>,{" "}
          <Tex>{String.raw`\mu^2 = 49/4`}</Tex>, so <Tex>{String.raw`\operatorname{Var} = 35/12 \approx 2.92`}</Tex>. Squaring makes far outcomes count
          disproportionately: an outcome twice as far contributes four times as much.
        </Formula>
        <VarianceSquares />
        <Formula
          label="Linear transformations"
          tex={String.raw`E[aX + b] = a\,E[X] + b, \qquad \operatorname{Var}(aX + b) = a^2 \operatorname{Var}(X), \qquad \operatorname{SD}(aX+b) = |a|\,\operatorname{SD}(X)`}
        >
          Adding a constant moves the whole distribution without changing any distance to the mean. Multiplying by a scales every distance by{" "}
          <Tex>|a|</Tex> and every squared distance by <Tex>a^2</Tex>. Note the absolute value: flipping the sign mirrors the distribution, it
          doesn&apos;t make spread negative.
        </Formula>
        <QuickCheck
          question="Daily temperatures in °C have a standard deviation of 5. In Fahrenheit (F = 1.8·C + 32), what is the standard deviation?"
          options={["5", "9", "41", "81"]}
          answer={1}
          explanation={
            <>
              SD(aX + b) = |a|·SD(X) = 1.8 × 5 = 9. The +32 shift doesn&apos;t affect spread at all (41 = 9 + 32 is that mistake), and 81 is the
              variance, 1.8² × 25.
            </>
          }
        />
      </Section>

      <Section id="linearity" title="Linearity of expectation" eyebrow="Core">
        <p>
          The expectation of a sum is the sum of the expectations, <strong>always</strong>, whether or not the pieces are independent. That makes
          the indicator trick possible: to find the expected number of things that happen, write the count as a sum of 0/1 indicators, one per thing,
          and add up their probabilities.
        </p>
        <Formula
          label="Linearity and indicators"
          tex={String.raw`E\Big[\sum_{i} a_i X_i\Big] = \sum_i a_i\,E[X_i], \qquad E[\mathbf 1_A] = P(A), \qquad E\Big[\sum_i \mathbf 1_{A_i}\Big] = \sum_i P(A_i)`}
          where={[
            [String.raw`\mathbf 1_A`, "1 if event A happens, 0 otherwise"],
            [String.raw`X_i`, "any random variables, dependent or not"],
          ]}
        />
        <LinearityLab />
        <Callout kind="example" title="Expected birthday matches">
          <p>
            Among 30 people, how many pairs share a birthday on average? One indicator per pair: there are <Tex>{String.raw`\binom{30}{2} = 435`}</Tex>{" "}
            pairs, each matching with probability 1/365, so the expected number of matching pairs is 435/365 ≈ 1.19. No inclusion–exclusion, no
            worrying that pairs overlap.
          </p>
        </Callout>
        <Callout kind="pitfall" title="Variance is not linear">
          <p>
            <Tex>{String.raw`\operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) + 2\operatorname{Cov}(X, Y)`}</Tex>. The variances
            add only when the covariance is zero (for example, independent variables). And for independent X, Y,{" "}
            <Tex>{String.raw`\operatorname{Var}(X - Y) = \operatorname{Var}(X) + \operatorname{Var}(Y)`}</Tex>: subtracting noise adds noise.
          </p>
        </Callout>
        <CodeBlock
          title="Fixed points of random permutations, vectorized"
          code={`import numpy as np

rng = np.random.default_rng(0)
n, trials = 10, 100_000
perms = np.argsort(rng.random((trials, n)), axis=1)   # each row: a random permutation
fixed = (perms == np.arange(n)).sum(axis=1)          # K = sum of indicators per row
print(f"mean = {fixed.mean():.3f}, variance = {fixed.var():.3f}")
print(f"P(K = 0) = {(fixed == 0).mean():.3f}  (1/e = 0.368)")`}
          output={`mean = 1.000, variance = 1.007
P(K = 0) = 0.369  (1/e = 0.368)`}
        />
      </Section>

      <Section id="decisions" title="Expectation as a decision rule" eyebrow="In practice">
        <p>
          To find the expected value of a function of X, weight the function&apos;s values by the same probabilities (the &quot;law of the unconscious
          statistician&quot;). In general you can&apos;t just plug the mean into the function:
        </p>
        <Formula
          label="Expectation of a function (LOTUS)"
          tex={String.raw`E[g(X)] = \sum_x g(x)\,p(x), \qquad \text{but usually } E[g(X)] \neq g(E[X])`}
        >
          Example: <Tex>{String.raw`E[X^2] \ge (E[X])^2`}</Tex>, with equality only when X is constant; the gap is exactly the variance. For convex g,
          Jensen&apos;s inequality says <Tex>{String.raw`E[g(X)] \ge g(E[X])`}</Tex>.
        </Formula>
        <p>
          Interviewers love expected-value games because the optimal strategy falls out of one comparison: take the sure thing when it beats the
          expected value of continuing.
        </p>
        <RerollGame />
        <Callout kind="tip" title="Work backwards">
          <p>
            For multi-stage games, solve the last stage first. With one reroll left a fresh die is worth 3.5, so keep 4, 5, 6. With two rerolls left,
            continuing is worth 4.25, so keep only 5 or 6. Each stage&apos;s value becomes the threshold for the stage before it. This is dynamic
            programming, and it&apos;s how you&apos;d price an option or an optimal-stopping problem.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Mean = balance point", body: "E[X] = Σ x·p(x). Long tails pull it away from the median; it need not be a possible value." },
            { title: "Variance = mean squared distance", body: "Var(X) = E[(X − μ)²] = E[X²] − μ². SD = √Var is in the original units." },
            { title: "Affine rules", body: "E[aX + b] = aE[X] + b; Var(aX + b) = a²Var(X); shifts don't change spread." },
            { title: "Linearity always holds", body: "E[X + Y] = E[X] + E[Y] even for dependent variables. Variance adds only when Cov = 0." },
            { title: "Indicator trick", body: "Expected count = Σ P(each event). Fixed points of a permutation: n × 1/n = 1." },
            { title: "Decide by comparing", body: "Keep the sure value if it beats the expected value of continuing; solve multi-stage games backwards." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What are the mean and variance of a fair six-sided die roll?",
            a: (
              <p>
                <Tex>{String.raw`E[X] = (1+\cdots+6)/6 = 3.5`}</Tex>. <Tex>{String.raw`E[X^2] = (1+4+9+16+25+36)/6 = 91/6`}</Tex>, so{" "}
                <Tex>{String.raw`\operatorname{Var}(X) = 91/6 - 3.5^2 = 35/12 \approx 2.92`}</Tex> and the SD is about 1.71. In general a uniform die with
                faces 1..n has mean (n + 1)/2 and variance (n² − 1)/12.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "X and Y are strongly correlated. Is E[X + Y] still E[X] + E[Y]? Is Var(X + Y) still Var(X) + Var(Y)?",
            a: (
              <p>
                The first, yes: linearity of expectation needs no independence. The second, no:{" "}
                <Tex>{String.raw`\operatorname{Var}(X+Y) = \operatorname{Var}X + \operatorname{Var}Y + 2\operatorname{Cov}(X,Y)`}</Tex>, so positive
                correlation inflates the variance of the sum (concentrated portfolios) and negative correlation shrinks it (hedging).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "n letters are put into n addressed envelopes at random. What are the expected value and variance of the number of letters in the right envelope?",
            a: (
              <p>
                Let <Tex>{String.raw`I_i`}</Tex> indicate that letter i is correct; <Tex>{String.raw`P(I_i = 1) = 1/n`}</Tex>, so E[K] = 1. For the variance,
                each <Tex>{String.raw`\operatorname{Var}(I_i) = \frac1n(1-\frac1n)`}</Tex>, and for i ≠ j,{" "}
                <Tex>{String.raw`\operatorname{Cov}(I_i, I_j) = \frac{1}{n(n-1)} - \frac{1}{n^2} = \frac{1}{n^2(n-1)}`}</Tex>. Summing:{" "}
                <Tex>{String.raw`n\cdot\frac1n(1-\frac1n) + n(n-1)\cdot\frac{1}{n^2(n-1)} = 1 - \frac1n + \frac1n = 1`}</Tex>. Both equal 1 for every n ≥ 2,
                matching the Poisson(1) limit.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "You roll a die and may reroll once, keeping the second result. What's your optimal strategy and expected payout? What if you may reroll twice?",
            a: (
              <p>
                A reroll is worth 3.5, so keep 4–6 and reroll 1–3: <Tex>{String.raw`E = \frac{4+5+6}{6} + \frac36 \cdot 3.5 = 4.25`}</Tex>. With two
                rerolls, the continuation after the first roll is worth 4.25, so keep only 5 or 6:{" "}
                <Tex>{String.raw`E = \frac{5+6}{6} + \frac46\cdot 4.25 = \frac{14}{3} \approx 4.67`}</Tex>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Among 30 people, what's the expected number of pairs who share a birthday? And the expected number of distinct birthdays?",
            a: (
              <p>
                Pairs: <Tex>{String.raw`\binom{30}{2}/365 = 435/365 \approx 1.19`}</Tex>. Distinct birthdays: one indicator per day of the year, &quot;someone
                has this birthday&quot;, with probability <Tex>{String.raw`1 - (364/365)^{30}`}</Tex>, so{" "}
                <Tex>{String.raw`E = 365\,\big(1 - (364/365)^{30}\big) \approx 28.8`}</Tex>. Both use linearity over dependent indicators.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "X and Y are independent with Var(X) = 1 and Var(Y) = 2. What is Var(2X − 3Y + 1)?",
            a: (
              <p>
                Constants drop out and coefficients get squared, signs included:{" "}
                <Tex>{String.raw`2^2\cdot 1 + (-3)^2 \cdot 2 = 4 + 18 = 22`}</Tex>. Common mistake: computing 4 − 18 because of the minus sign.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How many die rolls do you need on average to see all six faces?",
            a: (
              <p>
                Split the wait into stages: once you&apos;ve seen k faces, each roll shows a new one with probability (6 − k)/6, so that stage lasts{" "}
                <Tex>{String.raw`6/(6-k)`}</Tex> rolls on average (geometric). By linearity,{" "}
                <Tex>{String.raw`E = 6\left(\tfrac16 + \tfrac15 + \cdots + 1\right) = 6 H_6 = 14.7`}</Tex>. In general, collecting n coupons takes{" "}
                <Tex>{String.raw`nH_n \approx n\ln n`}</Tex> draws.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A game flips a fair coin until the first heads and pays 2ᵏ dollars if that takes k flips. What's the expected payout, and would you pay $1,000 to play?",
            a: (
              <p>
                <Tex>{String.raw`E = \sum_{k\ge1} 2^k \cdot 2^{-k} = 1 + 1 + \cdots = \infty`}</Tex> (the St. Petersburg paradox). Yet half the time you win
                just $2, and a payout of $1,000,000 or more needs 19 tails first, which happens once in about 524,000 games. Expected value alone
                isn&apos;t a decision rule here: a casino with bankroll W can pay at most W, which caps the expected payout at roughly log₂W + 1 dollars
                (about $31 for a billion-dollar bankroll), and players with concave utility value the game at only a few dollars.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
