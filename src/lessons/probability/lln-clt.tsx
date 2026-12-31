import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AbTestClt, CltAccuracy, CltMachine, LlnPaths } from "./widgets/lln-clt";

/** Left: one die, six equal bars. Right: ways (out of 36) to get each average of two dice. */
function DicePicture() {
  const flat = [10, 22, 34, 46, 58, 70];
  const hill = [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
  return (
    <svg
      viewBox="0 0 260 140"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Six equal bars for one die, an arrow, then eleven bars shaped like a hill for the average of two dice, tallest at 3.5"
    >
      {flat.map((x) => (
        <rect key={x} x={x} y={61} width={10} height={39} fill="#a1a1aa" />
      ))}
      {hill.map((count, i) => (
        <rect key={i} x={122 + 12 * i} y={100 - 13 * count} width={10} height={13 * count} fill="#4f46e5" />
      ))}
      <line x1={90} y1={80} x2={110} y2={80} stroke="#ea580c" strokeWidth={3} />
      <path d="M108 73 L118 80 L108 87 Z" fill="#ea580c" />
      <text x={15} y={113} fontSize={10} textAnchor="middle" fill="#52525b">
        1
      </text>
      <text x={75} y={113} fontSize={10} textAnchor="middle" fill="#52525b">
        6
      </text>
      <text x={127} y={113} fontSize={10} textAnchor="middle" fill="#52525b">
        1
      </text>
      <text x={187} y={113} fontSize={10} textAnchor="middle" fill="#52525b">
        3.5
      </text>
      <text x={247} y={113} fontSize={10} textAnchor="middle" fill="#52525b">
        6
      </text>
      <text x={45} y={132} fontSize={11} textAnchor="middle" fill="#18181b">
        one die
      </text>
      <text x={187} y={132} fontSize={11} textAnchor="middle" fill="#18181b">
        average of 2 dice
      </text>
    </svg>
  );
}

export default function LlnClt() {
  return (
    <>
      <Lead>
        <p>
          Roll one die and you can get anything from 1 to 6. Now roll many dice and take their average. Can you guess what you will get? Surprisingly
          well, yes.
        </p>
        <p>
          Two rules explain why. One says where an average ends up. The other says how it spreads around that spot. Polls, lab results and website
          experiments rely on them.
        </p>
      </Lead>

      <BigIdea
        hook="Average many random numbers: the average settles near the true value, and its misses form a bell shape."
        because="High and low rolls partly cancel each other. So a far-off average is rarer than a middle one. This needs independent rolls, and a spread that is not too wild."
      >
        <DicePicture />
      </BigIdea>

      <Section id="by-hand" title="One die, then two dice" eyebrow="Start here">
        <p>
          A fair die shows 1, 2, 3, 4, 5 or 6. Every face is equally likely, so its bar picture is flat. The long-run average is (1 + 2 + 3 + 4 + 5 + 6)
          ÷ 6 = 3.5. Now roll two dice and write down their average.
        </p>
        <QuickCheck
          kind="predict"
          question="Which average of two dice comes up most often?"
          options={["1", "3.5", "6", "All equally often"]}
          answer={1}
          explanation="3.5. Only one pair, (1, 1), gives an average of 1. Six pairs give 3.5: (1, 6), (2, 5), (3, 4), (4, 3), (5, 2) and (6, 1). The table below counts them all."
        />
        <p>Two dice can land in 6 × 6 = 36 equally likely ways. Count the ways for each average:</p>
        <CompareTable
          head={["Average", "Ways of 36"]}
          rows={[
            ["1 or 6", "1 each"],
            ["1.5 or 5.5", "2 each"],
            ["2 or 5", "3 each"],
            ["2.5 or 4.5", "4 each"],
            ["3 or 4", "5 each"],
            ["3.5", "6"],
          ]}
        />
        <p>The flat picture has become a hill. Now ask how often the average is low, 2 or less:</p>
        <CompareTable
          head={["Dice", "Average ≤ 2", "Share"]}
          rows={[
            ["1", "2 of 6", "33%"],
            ["2", "6 of 36", "17%"],
            ["3", "20 of 216", "9%"],
          ]}
        />
        <p>
          More dice make extreme averages rarer, so averages crowd around 3.5. With more dice, the hill also looks more and more like a bell. The{" "}
          <strong>standard deviation</strong> (SD) is the typical distance from 3.5. It is 1.71 for one die and 1.21 for a two-dice average.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["What one die shows", "random variable: a number that luck decides", "X"],
            ["3.5, the long-run average", "expected value, or true mean", "μ (say “mu”)"],
            ["1.71, the typical distance of one roll from 3.5", "standard deviation", "σ (“sigma”)"],
            ["How many dice you average", "sample size", "n"],
            ["The average of those n dice", "sample mean", "X̄ₙ (“X-bar”)"],
            ["1.21, how far a 2-dice average typically is from 3.5", "standard error: the typical wobble", "σ/√n"],
            ["Averages crowding around 3.5", "law of large numbers", "LLN"],
            ["The hill turning into a bell", "central limit theorem", "CLT"],
          ]}
        />
      </Section>

      <Section id="lln" title="Averages settle down: the law of large numbers" eyebrow="Basics">
        <p>
          Keep rolling one die and update the average after every roll. Early on it jumps around. Later one new roll barely moves it, and it settles near
          3.5.
        </p>
        <p>
          This needs rolls that are <strong>independent</strong> (one tells you nothing about another). They must also come from the same{" "}
          <strong>distribution</strong> (same values, same chances). The tools are <strong>E[ ]</strong>, “the long-run average of”, and{" "}
          <strong>variance</strong>, which is the SD squared.
        </p>
        <Formula
          label="Mean and spread of a sample average"
          tex={String.raw`\bar X_n = \frac{1}{n}\sum_{i=1}^{n} X_i, \qquad E[\bar X_n] = \mu, \qquad \operatorname{Var}(\bar X_n) = \frac{\sigma^2}{n}, \qquad \operatorname{SD}(\bar X_n) = \frac{\sigma}{\sqrt n}`}
          where={[
            [String.raw`X_i`, "the i-th value (“X i”), such as roll number i"],
            [String.raw`n`, "how many values you average"],
            [String.raw`\bar X_n`, "their average (“X-bar n”)"],
            [String.raw`\textstyle\sum`, "“sigma”: add them all up"],
            [String.raw`\mu,\ \sigma^2`, "true mean (“mu”) and variance (“sigma squared”) of one value"],
            [String.raw`E,\ \operatorname{Var},\ \operatorname{SD}`, "long-run average, variance, standard deviation"],
            [String.raw`\operatorname{Var}(\sum X_i) = n\sigma^2`, "why it works: variances of independent values add"],
          ]}
        >
          <strong>In words:</strong> the average aims at the true mean: that is called <strong>unbiased</strong>. Its SD is one roll&apos;s SD divided by
          √n. For dice: 1.71 for one, 1.71 ÷ √2 = 1.21 for two, 1.71 ÷ √4 = 0.85 for four.
        </Formula>
        <p>
          So the spread shrinks towards 0. Pick any miss distance, ε (“epsilon”), say 0.5. The chance of missing by that much goes to 0. This is the{" "}
          <strong>weak law of large numbers</strong>. A rule called Chebyshev&apos;s inequality gives a ceiling on that chance:
        </p>
        <Formula
          label="Weak law of large numbers"
          tex={String.raw`P\big(|\bar X_n - \mu| \ge \varepsilon\big) \le \frac{\sigma^2}{n\,\varepsilon^2} \;\xrightarrow{\,n\to\infty\,}\; 0 \quad\text{for every } \varepsilon > 0`}
          where={[
            [String.raw`P(\ )`, "the chance of what is in the brackets"],
            [String.raw`|\bar X_n - \mu|`, "how far the average is from the true mean"],
            [String.raw`\varepsilon`, "“epsilon”: any miss distance above 0"],
            [String.raw`\sigma^2`, "variance of one value"],
            [String.raw`n`, "how many values you average"],
            [String.raw`n\to\infty`, "“n goes to infinity”: n grows without limit"],
          ]}
        >
          <strong>In words:</strong> for 100 dice, the chance of being 0.5 or more from 3.5 is at most 2.92 ÷ (100 × 0.25) ≈ 0.12. With 1,000 dice it is
          at most 0.012.
        </Formula>
        <Callout kind="note" title="Going deeper: the strong law">
          <p>
            The strong law says more: with probability 1, the running average <strong>converges</strong> (settles on μ). For independent draws from one
            distribution it needs only a finite mean, written E|X| &lt; ∞. It does not need a finite variance.
          </p>
        </Callout>
        <p>Press Play and watch many runs squeeze together. Then switch the plot to “Total − nμ” and watch the opposite happen.</p>
        <LlnPaths />
        <QuickCheck
          question="A fair coin has come up 60 heads in its first 100 flips. You flip it 10,000 more times. What do you expect the excess (heads minus half the flips) to be at the end?"
          options={["About 0: the coin catches up", "About +10: the past excess stays, future flips add nothing on average", "About −10: it overcorrects", "About +1,000: the streak continues"]}
          answer={1}
          explanation={
            <>
              The next 10,000 flips add an excess of 0 on average, so you still expect +10 at the end. Yet the <em>share</em> of heads goes from 0.60 to
              (60 + 5,000) ÷ 10,100 ≈ 0.501. The law works by <strong>swamping</strong> the early luck, not by paying it back. Believing the coin
              “owes” tails is the <strong>gambler&apos;s fallacy</strong>.
            </>
          }
        />
      </Section>

      <Section id="clt" title="Why averages look normal: the central limit theorem" eyebrow="Core">
        <p>
          The first law says where the average ends up. The second says what <em>shape</em> its misses have. The shape is the{" "}
          <strong>normal distribution</strong>, or bell curve.
        </p>
        <p>
          It starts from a gap: your average minus the true mean. Divide the gap by its wobble σ/√n. The result says how many wobbles away you are. For
          large n it behaves like a <strong>standard normal</strong>: a bell curve with mean 0 and SD 1. One condition: the variance must be finite (a
          real, limited number).
        </p>
        <Formula
          label="Central limit theorem (independent, same distribution, finite variance)"
          tex={String.raw`\frac{\bar X_n - \mu}{\sigma/\sqrt n} \;\xrightarrow{\ d\ }\; \mathcal N(0,1) \qquad\text{so, for large } n,\qquad \bar X_n \approx \mathcal N\!\left(\mu, \frac{\sigma^2}{n}\right),\quad \sum_{i=1}^n X_i \approx \mathcal N(n\mu,\ n\sigma^2)`}
          where={[
            [String.raw`\bar X_n`, "the average of n values"],
            [String.raw`\mu,\ \sigma`, "true mean and SD of one value"],
            [String.raw`n`, "how many values"],
            [String.raw`X_i,\ \textstyle\sum`, "the i-th value, and “add them up”"],
            [String.raw`\mathcal N(a, b)`, "bell curve with mean a and variance b"],
            [String.raw`\xrightarrow{d}`, "“converges in distribution”: the share below each point gets closer to the bell's share"],
            [String.raw`\sigma^2 < \infty`, "finite variance: the one condition you must not forget"],
          ]}
        >
          <strong>In words:</strong> for 4 dice, the average is roughly a bell curve centred at 3.5 with SD 0.85. So an average of 5.2 is (5.2 − 3.5) ÷
          0.85 = 2 wobbles high. One die need <em>not</em> be bell-shaped, symmetric or even continuous (able to take any value). Coin flips and waiting
          times work too.
        </Formula>
        <p>
          In the machine below, pick where the values come from. Draw many samples and watch the right-hand chart. “Exponential” means waiting times:
          many short, a few very long.
        </p>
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
              The data keep their own shape. 10,000 waiting times still make a lopsided chart. What turns bell-shaped is the{" "}
              <em>sampling distribution of the average</em>: all the averages that repeated samples could give. The right-hand chart above shows it.
            </>
          }
        />
        <SubHeading>What the CLT needs, and the Cauchy counterexample</SubHeading>
        <p>
          The classic version needs independent draws from one distribution, with <strong>finite variance</strong>. Now pick <strong>Cauchy</strong> in
          the machine above. It is a bell-like curve with very <strong>heavy tails</strong>: huge values keep turning up.
        </p>
        <p>
          It has no mean and no variance. The average of n Cauchy draws is <em>again</em> standard Cauchy, as spread out as one draw. Averaging gains you
          nothing.
        </p>
        <Callout kind="note" title="Going deeper: weaker conditions">
          <p>
            Some versions allow draws that are not identically distributed (under the Lindeberg condition: no single draw dominates). Others allow weakly
            dependent data. Finite variance still matters.
          </p>
        </Callout>
        <Trap
          title="“I have lots of data, so the normal curve is fine”"
          wrong="Revenue per user: thousands of rows, so trust the usual interval."
          right="A few huge buyers can make the variance enormous or effectively infinite. Then the average settles very slowly, and the usual intervals miss the truth more often than they claim."
          why="File sizes, insurance claims and follower counts often behave like this too. Try trimming or capping extreme values (winsorizing), a log transform, medians, or the bootstrap (resampling your own data)."
        />
      </Section>

      <Section id="how-large" title="How large is “large enough”?" eyebrow="Advanced">
        <p>
          You may have heard “30 is enough”. That is a habit, not a theorem. It depends on how lopsided the values are. The name for lopsidedness is{" "}
          <strong>skewness</strong>: 0 means symmetric. For an average of independent, identically distributed values, it shrinks like 1/√n.
        </p>
        <p>
          The worst error of the bell curve also has a ceiling that shrinks like 1/√n. This is the <strong>Berry–Esseen theorem</strong>. It needs one
          extra condition: ρ below must be finite.
        </p>
        <Formula
          label="Speed of convergence"
          tex={String.raw`\operatorname{skew}(\bar X_n) = \frac{\gamma}{\sqrt n}, \qquad \sup_x \left| P\!\left(\tfrac{\bar X_n-\mu}{\sigma/\sqrt n} \le x\right) - \Phi(x)\right| \;\le\; \frac{C\,\rho}{\sigma^3\sqrt n}`}
          where={[
            [String.raw`\gamma`, "“gamma”: skewness of one value (2 for exponential, 0 for a die)"],
            [String.raw`\rho = E|X-\mu|^3`, "“rho”: average cubed distance from the mean"],
            [String.raw`C`, "a fixed number below 0.48"],
            [String.raw`\Phi(x)`, "“phi”: share of the standard bell curve left of x"],
            [String.raw`\sup_x`, "the largest value over all points x"],
            [String.raw`\bar X_n,\ \mu,\ \sigma,\ n`, "average, true mean, SD of one value, how many"],
            [String.raw`P(\ ),\ X`, "a chance, and one value"],
          ]}
        >
          <strong>In words:</strong> for waiting times (γ = 2), averaging 30 leaves skewness 2 ÷ √30 ≈ 0.37. Averaging 120, four times as many, halves
          it to 0.18. At n = 30 the bell curve is off by at most about 0.21. That is 0.48 × 2.41 ÷ √30, a loose ceiling.
        </Formula>
        <p>
          Choose a source below and slide n. The red <strong>tails</strong> are the far ends. A bell curve puts 5% beyond each red line.
        </p>
        <CltAccuracy />
        <p>
          For waiting times, n = 30 still leaves 5.9% in the right tail and 3.7% in the left. Rare yes/no events are worse. If 1% of visitors buy, 100
          visitors give about one sale. The count is lumpy and lopsided, and the bell curve is wrong.
        </p>
        <p>
          A common rule for a share p: want at least about 10 expected successes and 10 expected failures. In symbols, np ≥ 10 and n(1 − p) ≥ 10.
        </p>
      </Section>

      <Section id="why-it-matters" title="Why it matters: intervals and A/B tests" eyebrow="In practice">
        <p>
          You measure an average once. How far could the truth be? The bell shape lets you answer without knowing the shape of the data. You usually do
          not know σ, so use s, the SD of your sample. The range you get is a <strong>confidence interval</strong>.
        </p>
        <p>
          An <strong>A/B test</strong> shows version A to some users and version B to others. You compare the share who act, such as buy.
        </p>
        <Formula
          label="Large-sample 95% confidence interval for a mean"
          tex={String.raw`\bar x \pm 1.96\,\frac{s}{\sqrt n} \qquad\qquad \text{difference of two proportions: } (\hat p_B - \hat p_A) \pm 1.96\sqrt{\frac{\hat p_A(1-\hat p_A)}{n_A} + \frac{\hat p_B(1-\hat p_B)}{n_B}}`}
          where={[
            [String.raw`\bar x`, "the average of your sample (“x-bar”)"],
            [String.raw`s,\ n`, "SD of your sample, and its size"],
            [String.raw`\pm`, "“plus or minus”: the two ends of the range"],
            [String.raw`\hat p_A,\ \hat p_B`, "share who acted in A and B (“p-hat”)"],
            [String.raw`n_A,\ n_B`, "number of users in A and B"],
          ]}
        >
          <strong>In words:</strong> say 100 rolls average 3.5 with s = 1.71. The range is 3.5 ± 1.96 × 1.71 ÷ 10, which is about 3.5 ± 0.34. The 1.96 leaves
          2.5% of a bell curve in each tail (it is the 97.5th percentile). Half the width needs four times the data.
        </Formula>
        <p>Set the true improvement and the number of users. Run many experiments and see how much the results scatter.</p>
        <AbTestClt />
        <p>
          Here is one A/B test in code. <strong>z</strong> counts how many wobbles apart A and B are. The <strong>p-value</strong> says how often luck
          alone gives a gap at least that big. <strong>H0</strong> means “no real difference”.
        </p>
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
            ["Says", "x̄ₙ → μ (the average heads to μ)", "(x̄ₙ − μ)/(σ/√n) → N(0, 1)"],
            ["Answers", "Where does the average end up?", "What shape do the misses have?"],
            ["Needs", "Finite mean (E|X| < ∞)", "Finite variance (σ² < ∞)"],
            ["Fails for", "Cauchy (no mean)", "Cauchy; very heavy tails converge too slowly to rely on"],
            ["Used for", "Estimates by simulation (Monte Carlo), chances from counts", "Confidence intervals, z and t tests, A/B test sizing"],
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Wobble (standard error) of an average of n values?", back: "σ ÷ √n, for independent values. One die: 1.71. Average of 4 dice: 1.71 ÷ 2 = 0.85." },
            { front: "What does the law of large numbers say?", back: "With independent draws from one distribution with a finite mean μ, the average settles on μ as n grows." },
            { front: "What does the central limit theorem say?", back: "For large n, the average is roughly a bell curve around μ with SD σ ÷ √n. It needs a finite variance." },
            { front: "Why are two-dice averages near 3.5 more common than 1?", back: "Six pairs out of 36 give 3.5. Only one pair, (1, 1), gives 1. High and low rolls cancel." },
            { front: "Why does more data halve the error so slowly?", back: "The wobble shrinks like 1 ÷ √n. To halve it you need 4 times the data." },
            { front: "After many heads, is the coin due for tails?", back: "No. Flips are independent. The share settles by swamping early luck. The excess count need not shrink." },
            { front: "With lots of data, do the data become bell-shaped?", back: "No. The data keep their shape. Averages (or sums) become bell-shaped across repeated samples." },
            { front: "Chance that an average of two dice is 2 or less?", back: "6 of 36 = 17%. For one die it is 2 of 6 = 33%." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/random-variables", title: "Random variables", why: "Where expected value and variance come from." },
            { href: "/statistics/sampling-standard-error", title: "Sampling and standard error", why: "σ/√n put to work on real samples." },
            { href: "/statistics/confidence-intervals", title: "Confidence intervals", why: "The bell shape turned into a range around your estimate." },
            { href: "/statistics/hypothesis-testing", title: "Hypothesis testing", why: "z counts wobbles to judge whether a gap is luck." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Standard error", body: "SD(x̄) = σ/√n for independent values. Four times the data halves the error." },
            { title: "LLN", body: "x̄ₙ → μ. It swamps early luck and does not pay it back: the raw excess typically grows like √n." },
            { title: "CLT", body: "x̄ₙ ≈ N(μ, σ²/n) for large n, whatever the shape of the data, if σ² < ∞." },
            { title: "Not the data", body: "The CLT is about the average across repeated samples. The data keep their own shape." },
            { title: "How large n?", body: "Depends on skew: skew(x̄) = γ/√n. For shares, want np ≥ 10 and n(1 − p) ≥ 10." },
            { title: "Failure modes", body: "Cauchy has no mean: averages never settle. Heavy tails and dependence can slow or break both laws." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "State the law of large numbers and the central limit theorem in one sentence each. How do they differ?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> one says where the average goes, the other how its misses are spread.
                </p>
                <p>
                  LLN: the sample mean of i.i.d. draws (independent, same distribution) with a finite mean converges to μ. CLT: with finite variance, the
                  error scaled by √n/σ converges in distribution to a standard normal, so x̄ ≈ N(μ, σ²/n). The size (σ/√n) and shape of the misses are what
                  intervals and tests need.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "You want to cut the width of a confidence interval in half. How much more data do you need?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> four times as much.
                </p>
                <p>
                  The width is proportional to σ/√n, so √n must double. A tenth of the width needs 100 times the data, which is why precision gets
                  expensive fast.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Does the CLT require the data to be normally distributed? What does it require?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, the data can have almost any shape if the variance is finite.
                </p>
                <p>
                  The classic statement needs i.i.d. values with finite variance. The data can be skewed, discrete (separate values) or bimodal (two
                  humps). Extensions allow non-identical (Lindeberg condition) or weakly dependent values. What breaks it: infinite variance (Cauchy, some
                  Pareto tails) or strong dependence (long-memory time series, clustered users). A small n with high skew makes it a poor approximation.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Roll a fair die 100 times. Approximately what is P(sum ≥ 380)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 4%.
                </p>
                <p>
                  One roll has μ = 3.5 and σ² = 35/12 ≈ 2.917. The sum has mean 350 and SD √(100 × 2.917) ≈ 17.08. Sums are whole numbers, so start at
                  379.5 (the continuity correction):{" "}
                  <Tex>{String.raw`P(S \ge 380) \approx P\big(Z \ge (379.5 - 350)/17.08\big) = P(Z \ge 1.73) \approx 0.042`}</Tex>. Here S is the sum and Z a
                  standard normal. The exact value is 0.0420. Without the correction you get 0.039.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A colleague says 'n = 30 is enough for the CLT' about revenue per user. What's your answer?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> probably not, because revenue is very lopsided.
                </p>
                <p>
                  Most users pay 0 and a few pay thousands. The skewness of the mean only falls like γ/√n, so with γ in the tens you need thousands of
                  users. Until then, intervals cover the truth less often than claimed, and a few very big spenders dominate the mean. Check by simulation
                  or bootstrap, consider winsorizing or a log transform, or test a steadier measure (share who buy, median spend).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is the distribution of the average of n i.i.d. standard Cauchy variables? What does that say about the LLN and CLT?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is standard Cauchy again, so averaging does not help at all.
                </p>
                <p>
                  The characteristic function (a fingerprint of a distribution) of a standard Cauchy is <Tex>{String.raw`e^{-|t|}`}</Tex>, and the mean
                  has <Tex>{String.raw`\big(e^{-|t|/n}\big)^n = e^{-|t|}`}</Tex>. The LLN fails because E|X| = ∞, and the CLT fails because there is no
                  variance. It is a stable distribution: sums rescale by n, not √n.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Baseline conversion is 10%. Roughly how many users per arm do you need to detect a lift to 11% with 80% power at α = 0.05 (two-sided)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 14,750 users in each group.
                </p>
                <p>
                  Power is the chance of noticing a real effect, α the accepted share of false alarms. By the CLT the observed difference is roughly normal
                  with SE ≈ √((0.1·0.9 + 0.11·0.89)/n). The true lift δ = 0.01 must sit 1.96 + 0.84 standard errors from zero:{" "}
                  <Tex>{String.raw`n \approx \frac{(1.96 + 0.84)^2\,(0.09 + 0.0979)}{0.01^2} \approx 14{,}750`}</Tex> per arm (about 29,500 total). It
                  scales like 1/δ², so a 0.5-point lift needs about four times as many.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why does the standard error shrink as 1/√n and not 1/n? What happens if the observations are positively correlated?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> misses only partly cancel, and shared noise never cancels.
                </p>
                <p>
                  The variance of a sum of n independent terms is nσ², so its SD is σ√n, and dividing by n gives σ/√n. If every pair has the same positive
                  correlation ρ,{" "}
                  <Tex>{String.raw`\operatorname{Var}(\bar X) = \frac{\sigma^2}{n}\big(1 + (n-1)\rho\big) \to \rho\,\sigma^2`}</Tex>, which does not go to
                  zero: more data stops helping. So clustered data (many events per user, repeated measures) need cluster-robust standard errors.
                  Randomizing by user but analyzing by page view overstates significance.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
