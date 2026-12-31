import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BalanceBeam, LinearityLab, RerollGame, VarianceSquares } from "./widgets/random-variables";

/** Ten slips as weights on a rod: 5 at ₹0, 3 at ₹10, 2 at ₹50. 1 rupee = 4.4 px. The rod balances at ₹13. */
function SlipsOnARodPicture() {
  // [x on the rod, number of slips, money]
  const piles: [number, number, string][] = [
    [20, 5, "₹0"],
    [64, 3, "₹10"],
    [240, 2, "₹50"],
  ];
  return (
    <svg
      viewBox="0 0 260 144"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A rod with five blocks at 0 rupees, three at 10 and two at 50, balancing on a triangle at 13 rupees"
    >
      {piles.map(([x, count, money]) => (
        <g key={money}>
          {Array.from({ length: count }, (_, i) => (
            <rect key={i} x={x - 10} y={90 - i * 10} width={20} height={9} rx={2} fill="#4f46e5" />
          ))}
          <text x={x} y={94 - count * 10} fontSize={11} textAnchor="middle" fill="#18181b">
            {money}
          </text>
        </g>
      ))}
      <line x1={8} y1={102} x2={252} y2={102} stroke="#52525b" strokeWidth={4} />
      <path d="M77,105 L65,124 L89,124 Z" fill="#ea580c" />
      <text x={77} y={138} fontSize={11} textAnchor="middle" fill="#c2410c">
        balances at ₹13
      </text>
      <text x={252} y={138} fontSize={10} textAnchor="end" fill="#52525b">
        1 block = 1 slip
      </text>
    </svg>
  );
}

export default function RandomVariables() {
  return (
    <>
      <Lead>
        <p>
          A school fair has a lucky-dip stall. You pay ₹15, draw one slip from a box, and win the money written on it. Some slips say ₹0 and a few say
          ₹50. Is one go worth the price?
        </p>
        <p>
          You need the average win over very many goes, and how far one go can land from it.
        </p>
      </Lead>

      <BigIdea
        hook="Put each value on a rod, with a weight as big as its chance. The point where the rod balances is the average."
        because="A value far from the balance point pulls hard, like a child at the far end of a see-saw. A value that turns up often is a heavy weight."
      >
        <SlipsOnARodPicture />
      </BigIdea>

      <Section id="by-hand" title="Ten slips in a box" eyebrow="Start here">
        <p>
          The box holds 10 slips: 5 say ₹0, 3 say ₹10 and 2 say ₹50. You draw one without looking and get that money. Then the slip goes back into the
          box. One go costs ₹15.
        </p>
        <QuickCheck
          kind="predict"
          question="Is one go worth ₹15 on average?"
          options={["Yes, you can win ₹50", "No, you get back ₹13 on average", "It is exactly fair", "Nobody can say, because it is luck"]}
          answer={1}
          explanation="You get back ₹13 on average. One go is luck, but the average over very many goes is not. The table below shows the count."
        />
        <p>Over very many goes, each slip comes out about equally often. So count what all ten slips hold together.</p>
        <CompareTable
          head={["Slip says", "How many", "Money held"]}
          rows={[
            ["₹0", "5", "₹0"],
            ["₹10", "3", "₹30"],
            ["₹50", "2", "₹100"],
            ["All slips", "10", "₹130"],
          ]}
        />
        <p>
          Ten slips hold ₹130, so one slip holds ₹130 ÷ 10 = <strong>₹13</strong> on average. You pay ₹15, so you lose ₹2 per go on average.  No slip says ₹13.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The money you will draw, a number that luck decides", "random variable", "X"],
            ["₹0, ₹10, ₹50 turn up with chances 0.5, 0.3, 0.2", "distribution", "p(x)"],
            ["The average over very many goes, ₹13", "expected value, or mean", "E[X] or μ (“mu”)"],
          ]}
        />
      </Section>

      <Section id="pmf-and-mean" title="A random variable is a number attached to each outcome" eyebrow="Basics">
        <p>
          An <strong>outcome</strong> is one thing that can happen, such as drawing one slip. A <strong>random variable</strong> X gives each outcome a
          number. It can be the money on the slip, the face of a die, or the number of heads.
        </p>
        <p>
          Here X takes separate values that you can list, so we call it <strong>discrete</strong>. Its list of values and chances is the{" "}
          <strong>probability mass function</strong>. It is written <Tex>{String.raw`p(x) = P(X = x)`}</Tex>: the chance that X equals x. No chance is
          below 0, and together they add up to 1.
        </p>
        <Formula
          label="Expected value (mean)"
          tex={String.raw`E[X] = \sum_x x\,p(x)`}
          where={[
            [String.raw`E[X]`, "“the expected value of X”: its long-run average"],
            [String.raw`\sum_x`, "“sigma”: add this up over every value"],
            [String.raw`x`, "a possible value of X"],
            [String.raw`p(x)`, "the chance of that value, P(X = x)"],
          ]}
        >
          <strong>In words:</strong> multiply each value by its chance, then add. For the lucky dip: 0 × 0.5 + 10 × 0.3 + 50 × 0.2 = 13.
        </Formula>
        <Trap
          title="“the expected value is what I should expect to get”"
          wrong="E[X] = 13, so my next slip will probably say about ₹13."
          right="No slip says ₹13. A single go gives ₹0, ₹10 or ₹50. The ₹13 is the average over very many goes."
          why="“Expected” here means long-run average. It does not mean the most likely value, which is ₹0."
        />
        <p>
          Why is the average a balance point? Put weight <Tex>p(x)</Tex> at position <Tex>x</Tex> on a rod with no weight of its own. Put the support at{" "}
          <Tex>f</Tex>. Each weight turns the rod by its chance × its distance from the support. These turns add up to{" "}
          <Tex>{String.raw`\sum_x p(x)(x - f) = E[X] - f`}</Tex>. That is zero, so the rod is level, only when <Tex>f</Tex> is the average.
        </p>
        <p>
          Below, drag the triangle until the rod is level. The{" "}
          <strong>median</strong> it shows is the middle value.
        </p>
        <BalanceBeam />
        <QuickCheck
          question="X is 0 with probability 0.9 and 100 with probability 0.1. What is E[X]?"
          options={["0, the most likely value", "10", "50, halfway between", "100"]}
          answer={1}
          explanation={
            <>
              0 × 0.9 + 100 × 0.1 = 10. X can never equal 10. It is not the most likely value (the <strong>mode</strong>), and not the middle value
              (the median), which are both 0 here. 
            </>
          }
        />
      </Section>

      <Section id="variance" title="Variance: the average squared distance" eyebrow="Basics">
        <p>
          Picture a second stall where every slip says ₹13. Its average is the same as ours, but nothing is left to luck. We need a number for how
          spread out the values are.
        </p>
        <p>
          Take each value’s distance from the average, square it, and average the squares. This is the <strong>variance</strong>. Its square root is
          the <strong>standard deviation</strong> (SD): a typical distance from the average, in rupees again.
        </p>
        <CompareTable
          head={["Slip", "Distance", "Squared", "Chance", "Product"]}
          rows={[
            ["₹0", "−13", "169", "0.5", "84.5"],
            ["₹10", "−3", "9", "0.3", "2.7"],
            ["₹50", "+37", "1,369", "0.2", "273.8"],
            ["Total", "", "", "1.0", "361"],
          ]}
          caption="Distance = slip value − 13. Product = squared distance × chance."
        />
        <Formula
          label="Variance and standard deviation"
          tex={String.raw`\operatorname{Var}(X) = E\big[(X-\mu)^2\big] = \sum_x (x-\mu)^2\,p(x) = E[X^2] - \mu^2, \qquad \sigma = \sqrt{\operatorname{Var}(X)}`}
          phoneTex={String.raw`\begin{aligned} \operatorname{Var}(X) &= E\big[(X-\mu)^2\big] \\ &= \sum_x (x-\mu)^2\,p(x) \\ &= E[X^2] - \mu^2 \\ \sigma &= \sqrt{\operatorname{Var}(X)} \end{aligned}`}
          where={[
            [String.raw`\operatorname{Var}(X)`, "the variance of X"],
            [String.raw`X`, "the random variable"],
            [String.raw`\mu`, "“mu”: the average, E[X]"],
            [String.raw`x,\ p(x)`, "a value and its chance"],
            [String.raw`E[X^2]`, "the average of the squared values"],
            [String.raw`\sigma`, "“sigma”: the standard deviation"],
          ]}
        >
          <strong>In words:</strong> the variance of the lucky dip is 84.5 + 2.7 + 273.8 = 361, so the SD is √361 = ₹19. The shortcut is often faster
          by hand: the average of the squares is 0.3 × 100 + 0.2 × 2,500 = 530, and 530 − 13² = 361.
        </Formula>
        <p>
          The same shortcut works for a fair die. Here <Tex>{String.raw`E[X^2] = 91/6`}</Tex> and <Tex>{String.raw`\mu^2 = 49/4`}</Tex>, so <Tex>{String.raw`\operatorname{Var}=35/12\approx2.92`}</Tex>. Squaring makes far values count a lot: twice as far counts four times as much.
        </p>
        <p>
          In the figure below, each value gets a square whose side is its distance from the average. Press <strong>Average the squares</strong>. Then
          move the two sliders and see which one changes the spread.
        </p>
        <VarianceSquares />
        <p>
          Your profit on one go is X − 15. The average drops by ₹15, to 13 − 15 = −2. No distance changes, so the SD is still ₹19.
        </p>
        <Formula
          label="Linear transformations"
          tex={String.raw`E[aX + b] = a\,E[X] + b, \qquad \operatorname{Var}(aX + b) = a^2 \operatorname{Var}(X), \qquad \operatorname{SD}(aX+b) = |a|\,\operatorname{SD}(X)`}
          phoneTex={String.raw`\begin{aligned} E[aX + b] &= a\,E[X] + b \\ \operatorname{Var}(aX + b) &= a^2 \operatorname{Var}(X) \\ \operatorname{SD}(aX+b) &= |a|\,\operatorname{SD}(X) \end{aligned}`}
          where={[
            [String.raw`X`, "the random variable"],
            [String.raw`a`, "a fixed number you multiply by"],
            [String.raw`b`, "a fixed number you add"],
            [String.raw`|a|`, "a without its minus sign"],
          ]}
        >
          <strong>In words:</strong> for the profit, a = 1 and b = −15: average −2, SD 19. A minus sign on a flips the values, but spread is never negative.
        </Formula>
        <QuickCheck
          question="Daily temperatures in °C have a standard deviation of 5. In Fahrenheit (F = 1.8·C + 32), what is the standard deviation?"
          options={["5", "9", "41", "81"]}
          answer={1}
          explanation={
            <>
              SD(aX + b) = |a| × SD(X) = 1.8 × 5 = 9. The +32 does not change spread at all (41 = 9 + 32 is that mistake). And 81 is the variance,
              1.8² × 25.
            </>
          }
        />
        <p>In Python. The last lines check two goes, explained next.</p>
        <CodeBlock
          title="The lucky dip in Python"
          code={`import numpy as np

values = np.array([0, 10, 50])
p = np.array([0.5, 0.3, 0.2])

mean = (values * p).sum()
var = ((values - mean) ** 2 * p).sum()
print(f"mean = {mean:.1f}, variance = {var:.1f}, SD = {var ** 0.5:.1f}")
print(f"average profit per go = {mean - 15:.1f}")

# two goes: all 9 pairs of slip values, with their chances
total = np.add.outer(values, values)
p2 = np.outer(p, p)
mean2 = (total * p2).sum()
var2 = ((total - mean2) ** 2 * p2).sum()
print(f"two goes: mean = {mean2:.1f}, variance = {var2:.1f}, SD = {var2 ** 0.5:.1f}")`}
          output={`mean = 13.0, variance = 361.0, SD = 19.0
average profit per go = -2.0
two goes: mean = 26.0, variance = 722.0, SD = 26.9`}
        />
      </Section>

      <Section id="linearity" title="Linearity of expectation" eyebrow="Core">
        <p>
          You play twice. Each go brings ₹13 on average, so two goes bring ₹26 on average. The average of a sum is the sum of the averages. This is
          called <strong>linearity of expectation</strong>.
        </p>
        <p>
          The parts need not be <strong>independent</strong> (telling you nothing about each other). Each average only has to be a finite number.
        </p>
        <p>
          To count how many things happen, give each a counter: 1 if it happens, 0 if not. This is an <strong>indicator</strong>. Its average is the chance it happens, so add up the chances.
        </p>
        <Formula
          label="Linearity and indicators"
          tex={String.raw`E\Big[\sum_{i} a_i X_i\Big] = \sum_i a_i\,E[X_i], \qquad E[\mathbf 1_A] = P(A), \qquad E\Big[\sum_i \mathbf 1_{A_i}\Big] = \sum_i P(A_i)`}
          phoneTex={String.raw`\begin{aligned} E\Big[\sum_{i} a_i X_i\Big] &= \sum_i a_i\,E[X_i] \\ E[\mathbf 1_A] &= P(A) \\ E\Big[\sum_i \mathbf 1_{A_i}\Big] &= \sum_i P(A_i) \end{aligned}`}
          where={[
            [String.raw`X_i`, "random variable number i, linked to the others or not"],
            [String.raw`a_i`, "a fixed number that multiplies it"],
            [String.raw`\sum_i`, "add over every i"],
            [String.raw`A,\ A_i`, "events: things that may happen"],
            [String.raw`\mathbf 1_A`, "1 if A happens, 0 if not"],
            [String.raw`P(A)`, "the chance that A happens"],
          ]}
        >
          <strong>In words:</strong> average each part and add. For two goes: 13 + 13 = 26. For a count, add the chances: two goes have a 0.2 chance
          each of ₹50, so you see 0.2 + 0.2 = 0.4 of them on average.
        </Formula>
        <p>
          Below, people get their hats back in random order. Press the buttons and change the number of people. The average stays at 1.
        </p>
        <LinearityLab />
        <Callout kind="example" title="Expected birthday matches">
          <p>
            Among 30 people, how many pairs share a birthday on average? Give each pair one indicator. There are <Tex>{String.raw`\binom{30}{2}=435`}</Tex> pairs (30 × 29 ÷ 2). Take 365
            equally likely birthdays, so each pair matches with chance 1/365. The average number of matching pairs is 435/365 ≈ 1.19. It does not
            matter that pairs share people.
          </p>
        </Callout>
        <p>
          Spread does not add so freely. It depends on whether the two parts move together. The number that measures this is the{" "}
          <Link href="/probability/covariance-correlation" className="text-indigo-700 underline">
            covariance
          </Link>
          . It is above 0 when they tend to be high together, and 0 when they are independent.
        </p>
        <Formula
          label="Variance of a sum"
          tex={String.raw`\operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) + 2\operatorname{Cov}(X, Y)`}
          phoneTex={String.raw`\begin{aligned} \operatorname{Var}(X + Y) &= \operatorname{Var}(X) + \operatorname{Var}(Y) \\ &\quad + 2\operatorname{Cov}(X, Y) \end{aligned}`}
          where={[
            [String.raw`X,\ Y`, "two random variables"],
            [String.raw`\operatorname{Var}`, "variance"],
            [String.raw`\operatorname{Cov}(X, Y)`, "covariance: how they move together"],
          ]}
        >
          <strong>In words:</strong> the two goes are independent, because the slip goes back. So the covariance is 0, and the variance is 361 + 361 =
          722. For independent X and Y,{" "}
          <Tex>{String.raw`\operatorname{Var}(X - Y) = \operatorname{Var}(X) + \operatorname{Var}(Y)`}</Tex> too: subtracting luck still adds spread.
        </Formula>
        <Trap
          title="“two goes means twice the spread”"
          wrong="One go has SD ₹19, so the total of two goes has SD 2 × 19 = ₹38."
          right="Add the variances: 361 + 361 = 722. The SD is √722, about ₹26.9."
          why="The two goes are independent, so a lucky go is often paired with a poor one. Doubling the prize of one go would give SD ₹38."
        />
        <p>
          This code shuffles 10 hats 100,000 times and counts the matches, K. With many people, nobody matches in about 1/e ≈ 0.368 of shuffles (e ≈ 2.718).
        </p>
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
          To average something worked out from X, say by a rule g, apply g to each value first. Then weight by the same chances. This has a joke name, the <strong>law of the unconscious statistician</strong>.
        </p>
        <Formula
          label="Expectation of a function (LOTUS)"
          tex={String.raw`E[g(X)] = \sum_x g(x)\,p(x), \qquad \text{but usually } E[g(X)] \neq g(E[X])`}
          phoneTex={String.raw`\begin{aligned} E[g(X)] &= \sum_x g(x)\,p(x) \\ \text{but usually } E[g(X)] &\neq g(E[X]) \end{aligned}`}
          where={[
            [String.raw`g`, "a rule that turns a value into another number"],
            [String.raw`x,\ p(x)`, "a value of X and its chance"],
            [String.raw`\neq`, "is not equal to"],
          ]}
        >
          <strong>In words:</strong> you cannot usually put the average into the rule. With g(x) = x², the average of the squares is 530. The square of
          the average is 13² = 169. The gap, 361, is exactly the variance.
        </Formula>
        <Callout kind="note" title="Going deeper: Jensen's inequality">
          <p>
            <Tex>{String.raw`E[X^2] \ge (E[X])^2`}</Tex> always, and they are equal only when X is one fixed value (with chance 1). More generally, call
            g <strong>convex</strong> if its graph bends upward like a bowl. Then <Tex>{String.raw`E[g(X)] \ge g(E[X])`}</Tex>. This is Jensen’s
            inequality.
          </p>
        </Callout>
        <p>
          Averages also help you choose. Compare what you hold now with what going on is worth on average. In the next game you roll a die. You may keep
          it, or throw it away and roll again.
        </p>
        <QuickCheck
          kind="predict"
          question="Now suppose you may reroll up to two times. Your first roll is a 4. Keep it or reroll?"
          options={["Keep it: 4 beats the average die, 3.5", "Reroll: going on is worth more than 4", "It makes no difference"]}
          answer={1}
          explanation="Reroll. With one reroll still left after this one, going on is worth 4.25, which beats 4. The figure below shows why: start with one reroll, then read the note under the chart."
        />
        <RerollGame />
        <Callout kind="tip" title="Work backwards">
          <p>
            For games with several stages, solve the last stage first. With one reroll left, a fresh die is worth 3.5, so keep 4, 5 or 6. With two
            rerolls left, going on is worth 4.25, so keep only 5 or 6. Each stage’s value is the bar for the stage before it. This method is called{" "}
            <strong>dynamic programming</strong>. The same idea prices an option, or any “when should I stop?” problem.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How do you work out E[X]?", back: "Multiply each value by its chance, then add: E[X] = Σ x·p(x). It is the balance point." },
            { front: "The quick formula for variance?", back: "Var(X) = E[X²] − (E[X])²: the average of the squares minus the square of the average. SD = √Var." },
            { front: "What happens to mean and SD in aX + b?", back: "Mean: a × old mean + b.\nSD: |a| × old SD.\nAdding b does not change the spread." },
            { front: "Why can you add averages even when the parts are linked?", back: "Each average only needs that part’s own values and chances, so links between parts never enter. Each average must be finite." },
            { front: "Why does spread grow slowly over independent goes?", back: "Variances add, not SDs. High and low results partly cancel. Two lucky-dip goes: SD √722 ≈ 26.9, not 38." },
            { front: "Is the expected value the result you will most likely see?", back: "No. It is the long-run average. The lucky dip has E[X] = ₹13, but no slip says ₹13." },
            { front: "Is Var(X − Y) = Var(X) − Var(Y)?", back: "No. If X and Y are independent, Var(X − Y) = Var(X) + Var(Y)." },
            { front: "Slips: 5 × ₹0, 3 × ₹10, 2 × ₹50. Mean and SD?", back: "Mean = 130 ÷ 10 = ₹13.\nVariance = 530 − 169 = 361.\nSD = ₹19." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/discrete-distributions", title: "Discrete distributions", why: "Ready-made lists of values and chances, with their means and variances." },
            { href: "/probability/continuous-distributions", title: "Continuous distributions", why: "The same averages when X can be any number in a range." },
            { href: "/probability/covariance-correlation", title: "Covariance and correlation", why: "The extra term in the variance of a sum." },
            { href: "/probability/lln-clt", title: "Large numbers and the CLT", why: "Why the average of many goes settles near E[X]." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Mean = balance point", body: "E[X] = Σ x·p(x). A long tail pulls it away from the median. It need not be a value X can take." },
            { title: "Variance = mean squared distance", body: "Var(X) = E[(X − μ)²] = E[X²] − μ². SD = √Var is in the original units." },
            { title: "Scale and shift", body: "E[aX + b] = aE[X] + b. Var(aX + b) = a²Var(X). A shift does not change spread." },
            { title: "Averages add", body: "E[X + Y] = E[X] + E[Y], even for linked variables (finite averages). Variances add when Cov = 0." },
            { title: "Indicator trick", body: "Expected count = add up the chance of each event. Hats returned to their owners: n × 1/n = 1." },
            { title: "Decide by comparing", body: "To get the best average, keep the sure value if it beats what going on is worth. Solve games with stages backwards." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What are the mean and variance of a fair six-sided die roll?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the mean is 3.5 and the variance is about 2.92.
                </p>
                <p>
                  <Tex>{String.raw`E[X] = (1+\cdots+6)/6 = 3.5`}</Tex>. <Tex>{String.raw`E[X^2] = (1+4+9+16+25+36)/6 = 91/6`}</Tex>, so{" "}
                  <Tex>{String.raw`\operatorname{Var}(X) = 91/6 - 3.5^2 = 35/12 \approx 2.92`}</Tex>. The SD is about 1.71. A fair die with faces 1 to n
                  has mean (n + 1)/2 and variance (n² − 1)/12.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "X and Y are strongly correlated. Is E[X + Y] still E[X] + E[Y]? Is Var(X + Y) still Var(X) + Var(Y)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the averages still add, but the variances do not.
                </p>
                <p>
                  Linearity of expectation needs no independence. The variance has an extra term:{" "}
                  <Tex>{String.raw`\operatorname{Var}(X+Y) = \operatorname{Var}X + \operatorname{Var}Y + 2\operatorname{Cov}(X,Y)`}</Tex>. Positive
                  correlation makes the sum spread more, as in a portfolio of similar shares. Negative correlation shrinks it, which is hedging.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "n letters are put into n addressed envelopes at random. What are the expected value and variance of the number of letters in the right envelope?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> both are exactly 1, for any n of 2 or more.
                </p>
                <p>
                  Let <Tex>{String.raw`I_i`}</Tex> be the indicator that letter i is correct. <Tex>{String.raw`P(I_i = 1) = 1/n`}</Tex>, so E[K] = 1. Each{" "}
                  <Tex>{String.raw`\operatorname{Var}(I_i) = \frac1n(1-\frac1n)`}</Tex>. For i ≠ j,{" "}
                  <Tex>{String.raw`\operatorname{Cov}(I_i, I_j) = \frac{1}{n(n-1)} - \frac{1}{n^2} = \frac{1}{n^2(n-1)}`}</Tex>. Summing:{" "}
                  <Tex>{String.raw`n\cdot\frac1n(1-\frac1n) + n(n-1)\cdot\frac{1}{n^2(n-1)} = 1 - \frac1n + \frac1n = 1`}</Tex>. This matches the limit for
                  large n, a Poisson distribution with average 1.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "You roll a die and may reroll once, keeping the second result. What's your optimal strategy and expected payout? What if you may reroll twice?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> with one reroll keep 4 or more; with two, keep only 5 or 6 on the first roll.
                </p>
                <p>
                  A reroll is worth 3.5, so keep 4–6 and reroll 1–3: <Tex>{String.raw`E = \frac{4+5+6}{6} + \frac36 \cdot 3.5 = 4.25`}</Tex>. With two
                  rerolls, going on after the first roll is worth 4.25:{" "}
                  <Tex>{String.raw`E = \frac{5+6}{6} + \frac46\cdot 4.25 = \frac{14}{3} \approx 4.67`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Among 30 people, what's the expected number of pairs who share a birthday? And the expected number of distinct birthdays?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 1.19 matching pairs and about 28.8 different birthdays.
                </p>
                <p>
                  Take 365 equally likely days. Pairs: <Tex>{String.raw`\binom{30}{2}/365 = 435/365 \approx 1.19`}</Tex>, where{" "}
                  <Tex>{String.raw`\binom{30}{2}`}</Tex> is the number of ways to pick 2 people. Distinct birthdays: use one indicator per day, “someone
                  has this birthday”. Its chance is <Tex>{String.raw`1 - (364/365)^{30}`}</Tex>, so{" "}
                  <Tex>{String.raw`E = 365\,\big(1 - (364/365)^{30}\big) \approx 28.8`}</Tex>. Both add up indicators that affect each other.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "X and Y are independent with Var(X) = 1 and Var(Y) = 2. What is Var(2X − 3Y + 1)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is 22.
                </p>
                <p>
                  The +1 drops out and each multiplier gets squared, sign included:{" "}
                  <Tex>{String.raw`2^2\cdot 1 + (-3)^2 \cdot 2 = 4 + 18 = 22`}</Tex>. A common mistake is 4 − 18 because of the minus sign.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How many die rolls do you need on average to see all six faces?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 14.7 rolls.
                </p>
                <p>
                  Split the wait into stages. Once you have seen k faces, each roll shows a new one with chance (6 − k)/6. That stage lasts{" "}
                  <Tex>{String.raw`6/(6-k)`}</Tex> rolls on average, the usual waiting time for a first success. Adding the stages,{" "}
                  <Tex>{String.raw`E = 6\left(\tfrac16 + \tfrac15 + \cdots + 1\right) = 6 H_6 = 14.7`}</Tex>. Here <Tex>H_n</Tex> means 1 + 1/2 + … + 1/n.
                  Collecting n different coupons takes <Tex>{String.raw`nH_n \approx n\ln n`}</Tex> draws, where ln is the natural logarithm.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A game flips a fair coin until the first heads and pays 2ᵏ dollars if that takes k flips. What's the expected payout, and would you pay $1,000 to play?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the average is infinite, yet paying $1,000 would be a bad idea.
                </p>
                <p>
                  <Tex>{String.raw`E = \sum_{k\ge1} 2^k \cdot 2^{-k} = 1 + 1 + \cdots = \infty`}</Tex>. This is the St. Petersburg paradox. Yet half the
                  time you win only $2. A payout of $1,000,000 or more needs 19 tails first, about once in 524,000 games. A casino with W dollars can pay
                  at most W. That caps the expected payout at roughly log₂W + 1 dollars, about $31 for a billion. Also, each extra dollar usually matters
                  less the richer you are (<strong>concave utility</strong>). Such a player values the game at only a few dollars, or a few tens if rich.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
