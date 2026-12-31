import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BiasedFrame, SamplingMachine, SdVsSe, SqrtNLab } from "./widgets/sampling-standard-error";

/** Top row: the four single marks. Bottom row: the six two-mark averages. 1 mark = 6 px, the true average 55 at x = 140. */
function WobblePicture() {
  const dot = (mark: number, y: number, color: string) => <circle key={`${mark}-${y}`} cx={140 + (mark - 55) * 6} cy={y} r={5} fill={color} />;
  const label = (mark: number, y: number) => (
    <text key={`${mark}-${y}`} x={140 + (mark - 55) * 6} y={y} fontSize={10} textAnchor="middle" fill="#52525b">
      {mark}
    </text>
  );
  return (
    <svg
      viewBox="0 0 260 140"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A line at the true average 55. Single marks spread wider than averages of two."
    >
      <line x1={140} y1={20} x2={140} y2={118} stroke="#4f46e5" strokeWidth={2} />
      <text x={140} y={13} fontSize={11} textAnchor="middle" fill="#4338ca">
        true average 55
      </text>
      <text x={4} y={36} fontSize={11} fill="#52525b">
        one notebook
      </text>
      {[40, 50, 60, 70].map((m) => dot(m, 46, "#18181b"))}
      {[40, 50, 60, 70].map((m) => label(m, 65))}
      <text x={4} y={84} fontSize={11} fill="#52525b">
        two notebooks
      </text>
      {[45, 50, 55, 60, 65].map((m) => dot(m, 102, "#ea580c"))}
      {dot(55, 91, "#ea580c")}
      {[45, 50, 55, 60, 65].map((m) => label(m, 132))}
    </svg>
  );
}

export default function SamplingStandardError() {
  return (
    <>
      <Lead>
        <p>
          A cook tastes one spoon of dal to judge the whole pot. A teacher checks a few notebooks to judge the whole class. Another spoon, or other
          notebooks, could give a different answer. How far off can you be? This lesson measures that wobble.
        </p>
      </Lead>

      <BigIdea
        hook="A different sample gives a different answer. The standard error is the typical size of that wobble."
        because="In an average, high values and low values partly cancel. So averages of several values stay closer to the truth than single values do."
      >
        <WobblePicture />
      </BigIdea>

      <Section id="by-hand" title="Four students, two notebooks" eyebrow="Start here">
        <p>
          A small class has four students. Their marks are 40, 50, 60 and 70, so the true class average is <strong>55</strong>. A teacher in a hurry
          checks only two notebooks, picked by chance, and reports their average.
        </p>
        <QuickCheck
          kind="predict"
          question="There are six possible pairs of notebooks. How many of them give exactly the right answer, 55?"
          options={["All six", "Four", "Two", "None"]}
          answer={2}
          explanation="Only two of the six: 40 with 70, and 50 with 60. Most samples are a little wrong."
        />
        <CompareTable
          head={["Notebooks", "Average", "Miss"]}
          rows={[
            ["40 and 50", "45", "10 low"],
            ["40 and 60", "50", "5 low"],
            ["40 and 70", "55", "exact"],
            ["50 and 60", "55", "exact"],
            ["50 and 70", "60", "5 high"],
            ["60 and 70", "65", "10 high"],
          ]}
        />
        <p>
          The six answers average 330 ÷ 6 = 55, exactly the truth. So the method does not lean to one side.
        </p>
        <p>What if the teacher checks more notebooks?</p>
        <CompareTable
          head={["Checked", "Answers", "Worst miss"]}
          rows={[
            ["1", "40 to 70", "15"],
            ["2", "45 to 65", "10"],
            ["3", "50 to 60", "5"],
            ["4", "only 55", "0"],
          ]}
        />
        <SubHeading>The typical wobble, in one number</SubHeading>
        <p>
          Take the six misses: −10, −5, 0, 0, 5, 10. Square them, average the squares, take the square root: √(250 ÷ 6) = <strong>6.5 marks</strong>.
          The same for the four single marks gives √(500 ÷ 4) = <strong>11.2 marks</strong>.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["All four students", "population", "N = 4"],
            ["The two notebooks checked", "sample", "n = 2"],
            ["The true average, 55", "parameter", "μ (“mu”)"],
            ["The average of your two", "statistic (your estimate)", "x̄ (“x-bar”)"],
            ["The six possible answers", "sampling distribution", ""],
            ["11.2, how far single marks typically are from 55", "standard deviation (SD)", "σ (“sigma”)"],
            ["6.5, the typical wobble of the answers", "standard error (SE)", "SE"],
          ]}
        />
      </Section>

      <Section id="sampling-distribution" title="One population, many possible samples" eyebrow="Basics">
        <p>
          Think of the dal again. Stirring is what a <strong>random sample</strong> does: every member has the same chance to be picked. A bigger
          spoon helps. A bigger pot hardly matters.
        </p>
        <p>
          A <strong>parameter</strong> is a true number about the whole population: the average <Tex>\mu</Tex>, the SD <Tex>\sigma</Tex>, or a share{" "}
          <Tex>p</Tex> (such as the share of people who say yes). Usually you don&apos;t know it. A <strong>statistic</strong> is the same kind of
          number worked out from your sample: <Tex>{String.raw`\bar x`}</Tex>, <Tex>s</Tex> or <Tex>{String.raw`\hat p`}</Tex> (“p-hat”). You use it
          as your guess.
        </p>
        <p>
          In real life you get one answer. Imagine every other sample you could have taken, each with its own answer. That whole collection is the{" "}
          <strong>sampling distribution</strong>. It is made of answers, not of people. For the class, it was the six averages.
        </p>
        <p>
          Press <strong>+1,000</strong> and watch where the sample averages pile up. Then try another n.
        </p>
        <SamplingMachine />
        <p>Look at the bottom chart. Three things happen:</p>
        <ul>
          <li>
            <strong>It sits around the truth.</strong> In symbols, <Tex>{String.raw`\mathbb E[\bar x] = \mu`}</Tex>: the average of all possible sample
            averages is the true average. Such a method is called <strong>unbiased</strong>.
          </li>
          <li>
            <strong>It is much narrower than the population.</strong> Its SD is <Tex>{String.raw`\sigma/\sqrt n`}</Tex>: the population SD divided by
            the square root of the sample size.
          </li>
          <li>
            <strong>It looks like a bell, although the population does not.</strong> This is the <strong>central limit theorem</strong>. The more
            lopsided the population, the larger n must be. Compare n = 2 with n = 30.
          </li>
        </ul>
        <QuickCheck
          question="Most app visits are short and a few are very long (“right-skewed”). You take 5,000 random samples of n = 100 visits and chart the 5,000 sample averages. What do you expect?"
          options={[
            "The same long right tail as the visits",
            "A rough bell around the population average, with an SD of about σ/10",
            "A flat shape, because each sample is equally likely",
            "A bell around the population median (the middle value)",
          ]}
          answer={1}
          explanation={
            <>
              By the central limit theorem, averages of large samples follow a bell curve closely, even from a lopsided population (as long as σ is a
              finite number). The bell is centered on the population average, not the median. Its SD is σ/√100 = σ/10.
            </>
          }
        />
      </Section>

      <Section id="standard-error" title="The standard error and the square-root law" eyebrow="Core">
        <p>
          The <strong>standard error</strong> is the SD of the sampling distribution. For an average, there is a short formula. It needs <strong>independent</strong> values: one value tells you nothing about another. The{" "}
          <strong>variance</strong> is the SD squared. Variances of independent values add up. Dividing a sum by n divides its variance by n².
        </p>
        <Formula
          label="Standard error of the mean"
          tex={String.raw`\operatorname{Var}(\bar x) = \operatorname{Var}\Big(\frac{1}{n}\sum_{i=1}^n x_i\Big) = \frac{1}{n^2}\cdot n\sigma^2 = \frac{\sigma^2}{n} \qquad\Rightarrow\qquad \mathrm{SE}(\bar x) = \frac{\sigma}{\sqrt n} \approx \frac{s}{\sqrt n}`}
          where={[
            [String.raw`\operatorname{Var}`, "variance: the SD squared"],
            [String.raw`x_i,\ \sum`, "value number i, and “add these up”"],
            [String.raw`n`, "sample size"],
            [String.raw`\sigma`, "SD of single values in the population"],
            [String.raw`s`, "SD from your sample, if σ is unknown"],
          ]}
        >
          <strong>In words:</strong> wobble of the average = SD of single values ÷ square root of the sample size. For marks like ours in a huge school,
          two notebooks give 11.2 ÷ √2 = 7.9.
        </Formula>
        <p>
          The square root matters. To halve the wobble you need <strong>four times</strong> the data: going from 100 people to 400 does it. To make it
          10 times smaller you need 100 times the data.
        </p>
        <p>
          Press <strong>Pin this curve</strong>, then <strong>× 4</strong>, and compare the widths.
        </p>
        <SqrtNLab />
        <Callout kind="note" title="Going deeper: finite population correction">
          <p>
            Our class gave 6.5, not 7.9. The teacher never picks the same notebook twice (sampling <em>without replacement</em>), and two notebooks are
            half of a tiny class. Then multiply by <Tex>{String.raw`\sqrt{(N-n)/(N-1)}`}</Tex> (N = population size). Here that is
            √(2 ÷ 3) = 0.816. So 7.91 × 0.816 = 6.45, the wobble of the six answers. If you check all N, the SE is zero. Below about 5% of N, ignore
            the factor.
          </p>
        </Callout>

        <SubHeading>Two more standard errors to know well</SubHeading>
        <p>A share (42% said yes) and a gap between two group averages have their own formulas.</p>
        <Formula
          label="Proportion and difference of two means"
          tex={String.raw`\mathrm{SE}(\hat p) = \sqrt{\frac{p(1-p)}{n}}, \qquad \mathrm{SE}(\bar x_1 - \bar x_2) = \sqrt{\frac{\sigma_1^2}{n_1} + \frac{\sigma_2^2}{n_2}}`}
          where={[
            [String.raw`p,\ \hat p`, "the true share, and the share in your sample"],
            [String.raw`\bar x_1,\ \bar x_2`, "the two sample averages"],
            [String.raw`\sigma_1,\ \sigma_2`, "the SD in group 1 and group 2"],
            [String.raw`n_1,\ n_2`, "the two sample sizes"],
          ]}
        >
          <strong>In words:</strong> with p = 0.5 and 100 people, √(0.25 ÷ 100) = 0.05, or 5 points. For two large classes like ours, 2 notebooks
          each: √(125 ÷ 2 + 125 ÷ 2) = 11.2.
        </Formula>
        <p>
          A share is an average of 0s and 1s, so it follows the same square-root law. Poll planners use p = 0.5, the worst case, to be safe.
          Independent variances add, so a difference wobbles more than either average.
        </p>
        <Callout kind="example" title="Why polls ask about 1,000 people">
          <p>
            A <strong>95% margin of error</strong> of ±3 points means 95 random polls in 100 land within 3 points of the truth. That is 1.96 standard
            errors. With p = 0.5, set <Tex>{String.raw`1.96\sqrt{0.25/n} = 0.03`}</Tex>. That gives{" "}
            <Tex>{String.raw`n = 1.96^2 \cdot 0.25 / 0.03^2 \approx 1{,}068`}</Tex>. The same number works for 5 million voters or 300 million. The
            population size barely matters; n does.
          </p>
        </Callout>
        <CodeBlock
          title="Simulate the sampling distribution, then estimate the SE from one sample"
          code={`from itertools import combinations
import numpy as np
from scipy import stats

marks = np.array([40, 50, 60, 70])
pairs = np.array([np.mean(c) for c in combinations(marks, 2)])   # the six answers
print(pairs.mean(), round(pairs.std(), 2), round(marks.std(), 2))  # truth, SE, SD

rng = np.random.default_rng(0)
population = rng.gamma(shape=2, scale=4, size=1_000_000)   # right-skewed: mean 8, SD 5.66
n = 30
means = np.array([rng.choice(population, n).mean() for _ in range(10_000)])
print(round(means.std(), 3), round(population.std() / np.sqrt(n), 3))   # simulated SE vs σ/√n

x = rng.choice(population, n)                 # in real life you get ONE sample
print(round(x.std(ddof=1) / np.sqrt(n), 3), round(stats.sem(x), 3))     # s/√n, same thing

p_hat, m = 0.42, 1200                         # a share from 1,200 responses
print(round(np.sqrt(p_hat * (1 - p_hat) / m), 4))`}
          highlightLines={[13, 16]}
          output={`55.0 6.45 11.18
1.034 1.035
1.25 1.25
0.0142`}
        />
      </Section>

      <Section id="sd-vs-se" title="SD vs SE: the most common mix-up" eyebrow="Core">
        <p>
          The <strong>SD</strong> says how different <em>people</em> are. More data does not make them more alike. The <strong>SE</strong> says how
          unsure your <em>average</em> is. More data makes it shrink, like <Tex>{String.raw`1/\sqrt n`}</Tex>.
        </p>
        <p>Drag n up: the left chart keeps its spread, the right curve gets thin.</p>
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
        <p>
          <strong>In words:</strong> say you drew 40 and 60. Their average is 50. Then s = √((100 + 100) ÷ 1) = 14.1, and SE = 14.1 ÷ √2 = 10. We
          divide by n − 1, here 1, because a sample tends to look less spread out than its population. So one sample gives only a rough SE.
        </p>
        <p>
          A <strong>confidence interval</strong> is a range that likely holds the true value. A <strong>test</strong> checks whether a gap could be
          luck. Error bars are little lines that show spread on a chart.
        </p>
        <QuickCheck
          question="You go from n = 100 to n = 400 users. What happens to the SD of time-on-site and to the SE of the average time-on-site?"
          options={["Both halve", "SD stays about the same; SE halves", "SD halves; SE stays the same", "SD stays the same; SE quarters"]}
          answer={1}
          explanation="Users don't become more alike because you watched more of them. Your SD is only a better estimate of σ. The SE is σ/√n and √400 ÷ √100 = 2, so it halves. To make it four times smaller you would need 16 times the data."
        />
        <Trap
          title="“tiny error bars mean the users are all alike”"
          wrong="The chart shows average time ± SE with tiny bars, so users behave almost the same."
          right="With an SD of 10 minutes and 400 users, the SE is 10 ÷ √400 = 0.5 minutes. The average is precise, but users still differ by about 10 minutes."
          why="SE bars describe only the average. Label which one you plot."
        />
      </Section>

      <Section id="bias" title="Sampling bias: more data can't fix a bad frame" eyebrow="In practice">
        <p>Now leave the pot unstirred, with the salt at the bottom. A bigger spoon from the top still tastes wrong.</p>
        <p>
          The list or place you really sample from is the <strong>sampling frame</strong>. Suppose it misses, or over-counts, people who would answer
          differently. Then your answers lean to one side. That lean is <strong>bias</strong>. The wobble is called <strong>variance</strong> when
          squared (SE²). More data shrinks variance, not bias.
        </p>
        <Formula
          label="Mean squared error = bias² + variance"
          tex={String.raw`\mathbb E\big[(\hat\theta-\theta)^2\big] = \underbrace{\big(\mathbb E[\hat\theta]-\theta\big)^2}_{\text{bias}^2} + \underbrace{\operatorname{Var}(\hat\theta)}_{\mathrm{SE}^2}`}
          where={[
            [String.raw`\theta`, "“theta”: the true number you want"],
            [String.raw`\hat\theta`, "your estimate of it from one sample"],
            [String.raw`\mathbb E[\,\cdot\,]`, "the average over all possible samples"],
          ]}
        >
          <strong>In words:</strong> average squared miss = lean² + wobble². Our fair teacher: no lean, so 0 + 41.7 (the squared wobble). A teacher who checks only the front
          bench, where the 60 and 70 sit, always reports 65: 10² + 0² = 100. No wobble at all, and wrong.
        </Formula>
        <p>
          Run 500 surveys with each frame and compare each pile with the true line. <strong>RMSE</strong> is the square root of the average squared
          miss.
        </p>
        <BiasedFrame />
        <p>Four kinds of bias:</p>
        <ul>
          <li>
            <strong>Selection bias</strong> (or coverage bias): the frame leaves people out, as in surveys of only landline phones, only app users or
            only logged-in users.
          </li>
          <li>
            <strong>Non-response bias</strong>: the people who answer differ from those who don&apos;t. Angry customers may answer more.
          </li>
          <li>
            <strong>Self-selection</strong>: people choose to join, as in opt-in polls, product reviews or volunteers for a test version.
          </li>
          <li>
            <strong>Survivorship bias</strong>: you see only those that lasted, such as funds that still exist or users who did not leave.
          </li>
        </ul>
        <Callout kind="example" title="The poll with 2.4 million responses">
          <p>
            In 1936 the <em>Literary Digest</em> magazine mailed about 10 million ballots in the USA. The addresses came largely from car lists, phone
            books and its own readers. About 2.4 million came back. The magazine predicted a clear win for Alf Landon. Franklin Roosevelt won, with
            about 61% of the popular vote. Much smaller polls that filled fixed quotas of different kinds of people, such as George Gallup&apos;s,
            picked the winner.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer before you flip.</p>
        <RecallCards
          cards={[
            { front: "What is a sampling distribution?", back: "All the answers other samples could have given. It holds averages or other statistics, not people." },
            { front: "Standard error of an average?", back: "σ ÷ √n. If σ is unknown, use s ÷ √n. It assumes independent values from a large population." },
            { front: "Standard error of a share (proportion)?", back: "√(p(1 − p) ÷ n). Largest at p = 0.5." },
            { front: "Why do averages wobble less than single values?", back: "High and low values partly cancel. Marks 40, 50, 60, 70: single marks wobble by 11.2, averages of two by 6.5." },
            { front: "Why can a poll of 1,000 work for a huge country?", back: "For a random sample, the SE depends on the sample size, hardly on the population size. 95% margin: about ±3.1 points." },
            { front: "Do SD and SE both shrink when you collect more data?", back: "No. The SD settles near σ. Only the SE shrinks." },
            { front: "Will 10 times more data fix a biased survey?", back: "No. It shrinks the wobble only. You get a precise, wrong answer. Fix the frame, the design or the weighting." },
            { front: "Population SD 10, n = 100 then 400. SE?", back: "10 ÷ √100 = 1, then 10 ÷ √400 = 0.5. Four times the data, half the SE." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/lln-clt", title: "Law of large numbers and CLT", why: "Why averages pile up in a bell." },
            { href: "/statistics/confidence-intervals", title: "Confidence intervals", why: "Estimate ± about 2 standard errors gives a range." },
            { href: "/statistics/ab-testing", title: "A/B testing", why: "The standard error decides how many users a test needs." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Sampling distribution", body: "A statistic’s values over repeated samples. Its SD is the standard error." },
            { title: "SE of the mean", body: "σ/√n, estimated by s/√n. 4× the data halves the SE; 100× the data makes it 10× smaller." },
            { title: "Other SEs", body: "Proportion: √(p(1 − p)/n), worst at p = 0.5. Difference of independent means: √(σ₁²/n₁ + σ₂²/n₂)." },
            { title: "SD vs SE", body: "SD = spread of individuals (stable as n grows). SE = wobble of the estimate (shrinks with √n)." },
            { title: "Central limit theorem", body: "For large n, x̄ is close to a bell curve. Skewed data need a larger n." },
            { title: "Bias", body: "MSE = bias² + SE². More data shrinks the SE only. Fix bias with a better frame, weighting or design, not volume." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between standard deviation and standard error?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> SD is how much people differ; SE is how much your estimate would wobble.
                </p>
                <p>
                  SD measures the spread of single observations. It estimates a fixed property of the population, σ. SE is the SD of an estimator (a
                  rule such as x̄) across repeated samples. For the mean it equals σ/√n. With more data the SD estimate settles, while the SE keeps
                  shrinking.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Your A/B test's confidence interval is ±2%. How many more users do you need to get it to ±1%?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> four times as many in total, which is 3 times more than you already have.
                </p>
                <p>
                  An A/B test compares two versions on real users. The width of its interval shrinks like 1/√n. Halving it means doubling √n, so n
                  must be 4 times as large. So small effects are costly to detect.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Derive the standard error of the sample mean. Which assumption matters most?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is σ/√n, and it needs values that don&apos;t move together.
                </p>
                <p>
                  Var(x̄) = Var(Σxᵢ/n) = (1/n²)·ΣVar(xᵢ) = σ²/n, so SE = σ/√n. Adding up the variances needs <em>uncorrelated</em> observations
                  (independent ones are). A bell shape is not needed. If values tend to move together (positive correlation: repeated measures on one
                  user, clustered data, time series), the true SE is larger and the formula is overconfident.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why do national polls of 1,000 people work for a country of 300 million?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the wobble depends on how many you ask, hardly on how many exist.
                </p>
                <p>
                  The SE of a share is √(p(1 − p)/n), with no population size in it. The finite population correction √((N − n)/(N − 1)) is about 1
                  when n is tiny next to N. With n ≈ 1,000 the worst-case 95% margin is 1.96·√(0.25/1000) ≈ ±3.1 points. The hard part is a truly
                  random sample (coverage and non-response), not the arithmetic.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A survey with 500,000 responses shows 80% satisfaction. Your manager says the margin of error is tiny so the number is reliable. Respond.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the wobble is tiny, but the answer can still be badly one-sided.
                </p>
                <p>
                  The ±0.1 point margin covers only the luck of random sampling. If people chose to respond (an in-app prompt to active users, say), the bias can be far bigger. More volume won&apos;t fix it: MSE = bias² + SE². I&apos;d compare who
                  was invited with who replied, and replies with the full user base. I&apos;d reweight if possible, and ideally run a small random
                  survey to check.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Each user contributes about 20 sessions. You compute the SE of mean session length as s/√(number of sessions). What is wrong?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> sessions from one user are alike, so you have less information than the count suggests.
                </p>
                <p>
                  They are not independent, so s/√N understates the SE (N = number of sessions). Let ρ (“rho”) be the correlation
                  between sessions of the same user, and m the sessions per user. The variance grows by the <strong>design effect</strong> 1 + (m −
                  1)ρ. With m = 20 and ρ = 0.3 that is 6.7 times, so the true SE is about √6.7 = 2.6 times the one you computed.
                </p>
                <p>
                  Fix: make one number per user first, or use cluster-robust standard errors (which treat each user as one block), or bootstrap by
                  resampling users, not sessions.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is the standard error of a difference between two independent proportions, and when is it largest?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> add the two variances and take the square root; it is largest when both rates are near 50%.
                </p>
                <p>
                  <Tex>{String.raw`\sqrt{p_1(1-p_1)/n_1 + p_2(1-p_2)/n_2}`}</Tex>. Each term peaks at p = 0.5. For small rates, such as a 2% purchase
                  rate, the SE is smaller in absolute size but large <em>compared with the rate</em>. So tests on rare events need big samples. To test
                  “no difference” (the null hypothesis), you would instead use one pooled p, from both groups together.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
