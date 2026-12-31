import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BesselLab, CenterLab, OutlierRules, ShapeExplorer, VarianceSquares } from "./widgets/descriptive-statistics";

/** Five rents (10, 10, 12, 13, 55) on a number line. 1 thousand rupees = 4.6 units, ₹10k sits at x = 33. */
function RentPicture() {
  const dots = [
    [33, 80],
    [33, 71],
    [42, 80],
    [47, 71],
    [240, 80],
  ];
  return (
    <svg
      viewBox="0 0 260 128"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five rents as dots: four crowded between 10 and 13, one far away at 55. The median is 12, inside the crowd. The mean is 20, pulled out toward the far dot."
    >
      <line x1={10} y1={85} x2={250} y2={85} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={42} y1={40} x2={42} y2={66} stroke="#0d9488" strokeWidth={2} />
      <text x={42} y={34} fontSize={11} textAnchor="middle" fill="#0f766e">
        median 12
      </text>
      {dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="#4f46e5" />
      ))}
      <path d="M79,87 L72,99 L86,99 Z" fill="#ea580c" />
      <text x={79} y={112} fontSize={11} textAnchor="middle" fill="#c2410c">
        mean 20
      </text>
      <text x={96} y={72} fontSize={10} fill="#c2410c">
        55 drags it →
      </text>
      <text x={240} y={68} fontSize={11} textAnchor="middle" fill="#18181b">
        55
      </text>
      <text x={250} y={124} fontSize={10} textAnchor="end" fill="#52525b">
        rent, ₹ thousand
      </text>
    </svg>
  );
}

export default function DescriptiveStatistics() {
  return (
    <>
      <Lead>
        <p>
          You are looking for a flat. An agent says, “The average rent on this street is ₹20,000.” You walk down the street and most flats cost far
          less. Did the agent lie?
        </p>
        <p>
          No. One number can hide a lot. Here is how to describe numbers honestly: the middle, the spread, and any odd values bending the picture.
        </p>
      </Lead>

      <BigIdea
        hook="The average is a balance point, so one far value drags it. The middle value only counts places, so it stays put."
        because="To balance a see-saw, distance matters: one child far out can tip it. To find the middle of a queue, only the order matters."
      >
        <RentPicture />
      </BigIdea>

      <Section id="by-hand" title="Five rents and two buses" eyebrow="Start here">
        <p>Monthly rents of five flats, in ₹ thousands:</p>
        <CompareTable head={["Flat", "1", "2", "3", "4", "5"]} rows={[["Rent", "10", "10", "12", "13", "55"]]} />
        <QuickCheck
          kind="predict"
          question="The agent says the average rent is ₹20,000. How many of the five flats cost ₹20,000 or more?"
          options={["About half of them", "Two or three", "Only one", "None"]}
          answer={2}
          explanation="Only one: the ₹55,000 flat. It pulled the average above the other four."
        />
        <StepsList
          items={[
            { title: "Share the total equally", body: "10 + 10 + 12 + 13 + 55 = 100, and 100 ÷ 5 = 20." },
            { title: "Take the middle one", body: "Sorted: 10, 10, 12, 13, 55. The third of five is 12." },
            { title: "Take the one you see most", body: "10 appears twice. Every other rent appears once." },
          ]}
        />
        <p>
          Three honest answers: 20, 12 and 10. Now, two buses stop at your gate. These are your waits, in minutes, on three days:
        </p>
        <CompareTable
          head={["", "Bus A", "Bus B"]}
          rows={[
            ["Waits", "9, 10, 11", "2, 10, 18"],
            ["Average", "10", "10"],
            ["Minus 10", "−1, 0, +1", "−8, 0, +8"],
            ["Squared", "1, 0, 1", "64, 0, 64"],
            ["Squares added", "2", "128"],
            ["÷ 2", "1", "64"],
            ["Square root", "1 minute", "8 minutes"],
          ]}
          caption="We divide by 2, one less than the number of waits."
        />
        <p>
          Same average, very different plans: Bus A is typically 1 minute off 10, Bus B 8 minutes. (Why one less? The last part shows it.)
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Total shared equally: 20", "mean", "x̄ (“x-bar”)"],
            ["Middle value after sorting: 12", "median", ""],
            ["Most common value: 10", "mode", ""],
            ["The lonely ₹55k flat", "outlier", ""],
            ["A value minus the mean: −8", "deviation", "x − x̄"],
            ["Squares added, ÷ one less: 64", "variance", "s²"],
            ["Its square root: 8", "standard deviation (SD)", "s"],
          ]}
        />
        <p>
          Below, <Tex>n</Tex> means how many values you have, and <Tex>{String.raw`\sum`}</Tex> means “add these up”.
        </p>
      </Section>

      <Section id="center" title="Three ways to say “typical”" eyebrow="Basics">
        <p>
          The <strong>mean</strong> adds everything up and shares it equally. The <strong>median</strong> is the middle value once you sort. With an
          even number of values, take the average of the middle two. The <strong>mode</strong> is the value that appears most often. The three disagree
          most when a few values sit far out on one side.
        </p>
        <Formula
          label="Sample mean"
          tex={String.raw`\bar x = \frac{1}{n}\sum_{i=1}^{n} x_i \qquad\Longleftrightarrow\qquad \sum_{i=1}^{n} (x_i - \bar x) = 0`}
          where={[
            [String.raw`x_i`, "value number i in your list"],
            [String.raw`n`, "how many values there are"],
          ]}
        >
          <strong>In words:</strong> add the values and divide by how many: 100 ÷ 5 = 20. The gaps from the mean then add to zero: −10 − 10 − 8 − 7 +
          35 = 0. So if each rent is an equal weight on a plank, the plank balances at 20.
        </Formula>
        <p>
          Drag a delivery time far to the right: the mean follows, the median stays. <strong>SD</strong>, <strong>IQR</strong> and the{" "}
          <strong>box plot</strong> are explained further down.
        </p>
        <CenterLab />
        <p>
          Move one value by <Tex>d</Tex> and the mean moves by exactly <Tex>d/n</Tex>, whichever value it is. Raise ₹55k to ₹60k: the mean goes from 20 to 21. The median does not move, unless you move the middle value itself or push a value across the middle. A summary that
          resists wild values like this is called <strong>robust</strong>.
        </p>
        <Callout kind="note" title="Going deeper: breakdown point">
          <p>
            The <strong>breakdown point</strong> is the share of the data you must spoil before the summary can be dragged anywhere you like. For the
            median it is 50%: you must corrupt half the values. For the mean it is 0% (in large samples), because a single bad value is enough. Type ₹5,500k
            instead of ₹55k and the mean rent becomes 1,109. The median is still 12.
          </p>
        </Callout>
        <QuickCheck
          question="Ten employees earn $50k each. The CEO's salary changes from $200k to $2M. What happens to the mean and the median of the 11 salaries?"
          options={[
            "Both stay roughly the same",
            "Mean rises by about $164k; median stays $50k",
            "Mean rises by $1.8M; median rises a little",
            "Median rises to the middle of the new range",
          ]}
          answer={1}
          explanation="The total rises by $1.8M, shared across 11 people: about $164k more each, so the mean goes from $63.6k to $227k. The median is the 6th of the 11 sorted salaries, still $50k. The mean now describes nobody in the company."
        />
        <Trap
          title="The average is what a typical one costs"
          wrong="Mean ₹20k, so a normal flat costs ₹20k."
          right="Median ₹12k. Four of five flats cost ₹13k or less."
        />
      </Section>

      <Section id="shape" title="Skew: which way the tail points" eyebrow="See it">
        <p>
          A <strong>distribution</strong> says which values turn up, and how often. Draw it as bars and you get a <strong>histogram</strong>. The thin
          stretched-out end is the <strong>tail</strong>. Our rents have a tail toward high values.
        </p>
        <p>
          A long tail toward large values is called <strong>right-skewed</strong> (or positively skewed). Incomes, prices, delays and purchase amounts
          look like this: they cannot go below zero but have no upper limit. <strong>Left-skewed</strong> data pile up against a top limit: scores on an easy exam, or age at death in rich
          countries.
        </p>
        <p>
          Pick a shape and stretch the tail. Watch which mark moves furthest. <strong>Bimodal</strong> means two humps: two groups mixed.
        </p>
        <ShapeExplorer />
        <p>
          With one hump and a skew, the usual order for a right tail is <strong>mode &lt; median &lt; mean</strong>. For a left tail it reverses. This
          is a rule of thumb, not a law: whole-number data or two humps can break it.
        </p>
        <p>
          One number can measure the lopsidedness. It is called <strong>skewness</strong>. Zero means balanced, positive means a right tail, negative
          means a left tail.
        </p>
        <Formula
          label="Sample skewness"
          tex={String.raw`g_1 = \frac{\tfrac{1}{n}\sum_i (x_i-\bar x)^3}{\big(\tfrac{1}{n}\sum_i (x_i-\bar x)^2\big)^{3/2}}`}
          where={[
            [String.raw`g_1`, "the skewness"],
            [String.raw`(x_i-\bar x)^3`, "the gap from the mean, cubed"],
            [String.raw`(\ldots)^{3/2}`, "the plain SD (dividing by n), cubed"],
          ]}
        >
          <strong>In words:</strong> average the cubed gaps, then divide by the SD cubed. For the rents, the average cube is 8,004 and the bottom is
          about 5,395, so g₁ ≈ 1.48: a clear right tail. Here both averages divide by n.
        </Formula>
        <Callout kind="note" title="Going deeper: why cubes">
          <p>
            A cube keeps the sign, so values far above the mean push the result up. Dividing by SD³ removes the units (the “standardized third
            moment”). A few extreme points can change it a lot.
          </p>
        </Callout>
        <CompareTable
          head={["", "Mean", "Median", "Mode"]}
          rows={[
            ["Uses", "Every value's size", "Only the order", "Only the counts"],
            ["Robust to outliers?", "No (breakdown 0%)", "Yes (breakdown 50%)", "Yes, but it can jump around"],
            ["Best for", "Balanced data; totals and budgets", "Skewed data: incomes, delays, prices", "Categories; the most common choice"],
            ["Makes smallest", "Σ(x − c)², the squared misses", "Σ|x − c|, the misses without signs", "The number of wrong guesses"],
          ]}
          caption="The last row: pick one guess c for every value. Each summary wins under a different way of counting your misses."
        />
        <Callout kind="tip">
          <p>
            For strongly right-skewed data, report the median and a high <strong>percentile</strong>. The 90th (p90) is the value 90% of the data lie
            below. Keep the mean when totals matter (revenue = mean × users). To test a difference, you might use logarithms, which squeeze the tail.
          </p>
        </Callout>
      </Section>

      <Section id="spread" title="Spread: variance as an average square" eyebrow="Core">
        <p>
          The simplest number for spread is the <strong>range</strong>, largest minus smallest: 16 minutes for Bus B. It uses only two values.
        </p>
        <p>
          A sturdier choice looks at the middle half. <strong>Q1</strong> is the value a quarter of the data lie below, and <strong>Q3</strong> the
          value three quarters lie below. These are <strong>quartiles</strong>. Their gap, <strong>IQR = Q3 − Q1</strong> (interquartile range), is
          robust. For the rents, Q1 = 10, Q3 = 13 and the IQR is 3.
        </p>
        <p>
          The most used is the <strong>variance</strong>, an average squared distance from the mean. It has two versions. The <strong>population</strong> is everyone you care about. A <strong>sample</strong> is the few you measured.
        </p>
        <Formula
          label="Variance and standard deviation"
          tex={String.raw`\sigma^2 = \frac{1}{N}\sum_{i=1}^{N} (x_i-\mu)^2 \quad\text{(population)},\qquad s^2 = \frac{1}{n-1}\sum_{i=1}^{n} (x_i-\bar x)^2 \quad\text{(sample)},\qquad s=\sqrt{s^2}`}
          where={[
            [String.raw`\sigma^2,\ \sigma`, "“sigma”: variance and SD of the whole population"],
            [String.raw`\mu`, "“mu”: the true mean of the population"],
            [String.raw`N`, "how many are in the population"],
            [String.raw`s^2,\ s`, "variance and SD worked out from a sample"],
            [String.raw`n-1`, "one less than the sample size"],
          ]}
        >
          <strong>In words:</strong> gap from the mean, squared, added up, divided, and then a square root for the SD. For Bus B: (64 + 0 + 64) ÷ 2 =
          64, and √64 = 8 minutes.
        </Formula>
        <p>
          Below, each orange square has one point&apos;s gap as its side. Drag a point outward and watch how fast its square grows.
        </p>
        <VarianceSquares />
        <p>
          Twice as far means four times the area. Variance is in squared units (minutes²), so we usually report the SD, back in minutes.
        </p>
        <p>
          A <strong>z-score</strong> says how many SDs a value sits above or below the mean. It lets you compare marks, rupees and minutes on one scale.
        </p>
        <Formula label="z-score" tex={String.raw`z_i = \frac{x_i - \bar x}{s}`}>
          <strong>In words:</strong> the gap from the mean, divided by the SD. For an 18-minute wait on Bus B: (18 − 10) ÷ 8 = 1. All the z-scores
          together have mean 0 and SD 1. But the shape stays the same: skewed data stay skewed.
        </Formula>
        <p>
          You may have heard “68%, 95%, 99.7% of values lie within 1, 2, 3 SDs”. That is true for the <strong>bell curve</strong> (normal
          distribution), not for every list of numbers.
        </p>
        <Callout kind="note" title="Going deeper: a promise for any data (Chebyshev)">
          <p>
            <strong>Chebyshev&apos;s inequality</strong> works for any shape. At least <Tex>{String.raw`1 - 1/k^2`}</Tex> of the values lie within k SDs
            of the mean, where k is any number above 1. For k = 2 that is at least 75%. For k = 3 it is at least 88.9%.
          </p>
        </Callout>
      </Section>

      <Section id="outliers" title="Flagging outliers without fooling yourself" eyebrow="Core">
        <p>
          Three rules flag an outlier. They go from least to most robust.
        </p>
        <ul>
          <li>
            <strong>z-score rule</strong>: flag a value if <Tex>{String.raw`|z| > 3`}</Tex>. The bars mean “ignore the sign”. Weak spot: the outlier
            drags <Tex>{String.raw`\bar x`}</Tex> and <Tex>s</Tex> toward itself.
          </li>
          <li>
            <strong>Tukey&apos;s fences</strong> (the box-plot rule): flag values below <Tex>{String.raw`Q_1 - 1.5\,\text{IQR}`}</Tex> or above{" "}
            <Tex>{String.raw`Q_3 + 1.5\,\text{IQR}`}</Tex>. Quartiles hardly move when one value goes wild.
          </li>
          <li>
            <strong>Robust (modified) z-score</strong>: <Tex>{String.raw`0.6745\,(x - \text{median})/\text{MAD}`}</Tex>, flag if its size is above 3.5.{" "}
            <strong>MAD</strong> (median absolute deviation) is the middle distance from the median.
          </li>
        </ul>
        <p>
          <strong>In words,</strong> on the ₹55k flat:
        </p>
        <CompareTable
          head={["Rule", "Working", "Flags 55?"]}
          rows={[
            ["z-score", "35 ÷ 19.6 = 1.78", "No"],
            ["Fences", "13 + 4.5 = 17.5", "Yes"],
            ["Robust z", "0.6745 × 43 ÷ 2 = 14.5", "Yes"],
          ]}
          caption="Distances from the median 12 are 2, 2, 0, 1, 43. Sorted: 0, 1, 2, 2, 43, so the MAD is 2."
        />
        <Callout kind="note" title="Going deeper: the 0.6745">
          <p>
            The constant puts the robust score on the same scale as z when the data are bell-shaped. Said the other way round, MAD × 1.4826 is close to
            σ for such data.
          </p>
        </Callout>
        <QuickCheck
          kind="predict"
          question="You record 8 delays. One is an absurd typo, 99,999 ms. Using the sample SD, can the rule |z| > 3 catch it?"
          options={[
            "Yes, its z-score will be enormous",
            "Only if the other values are very close together",
            "No: with 8 values, |z| can never go above about 2.47",
            "Only with the population SD instead of the sample SD",
          ]}
          answer={2}
          explanation="No. The typo inflates its own SD. The cap is (n − 1)/√n = 7/√8 ≈ 2.47. With the population SD it is √(n − 1) ≈ 2.65, still below 3. The figure below shows this."
        />
        <p>Drag the orange point right. Which rule flags it first?</p>
        <OutlierRules />
        <p>
          An outlier hiding itself like this is called <strong>masking</strong>. It is why the ₹55k flat scored only 1.78.
        </p>
        <Callout kind="note" title="Going deeper: the ceiling on z">
          <p>
            With the sample SD, no point can score above <Tex>{String.raw`(n-1)/\sqrt{n}`}</Tex>. One far value among equal ones scores exactly that.
            So in 10 or fewer values (ceiling 2.85), |z| &gt; 3 flags nothing.
          </p>
        </Callout>
        <p>A flag is a question. Ask where the number came from before you delete it.</p>
      </Section>

      <Section id="n-minus-1" title="Population vs sample: why divide by n − 1?" eyebrow="Advanced">
        <p>
          Imagine Bus B only ever takes 2, 10 or 18 minutes, equally often. That is the whole population. Its true mean is 10. Its true variance
          divides by all 3: (64 + 0 + 64) ÷ 3 ≈ 42.7.
        </p>
        <p>
          Now you ride only twice and try to guess that 42.7. You do not know the true mean, so you measure gaps from the average of your two rides.
          There are 9 equally likely pairs of rides. Here they all are.
        </p>
        <CompareTable
          head={["Rides seen", "Squares", "÷ 1", "÷ 2"]}
          rows={[
            ["Same (×3)", "0", "0", "0"],
            ["2, 10 (×2)", "32", "32", "16"],
            ["10, 18 (×2)", "32", "32", "16"],
            ["2, 18 (×2)", "128", "128", "64"],
            ["Average of 9", "", "42.7", "21.3"],
          ]}
          caption="“Squares” is the squared gaps from that pair's own average, added up. Here n = 2, so n − 1 = 1."
        />
        <p>
          Dividing by 2 gives half the truth. Dividing by 1 gives 42.7, exactly right on average. A guess that is
          right on average is called <strong>unbiased</strong>. One that leans one way is <strong>biased</strong>.
        </p>
        <p>
          Why low? No point gives a smaller total of squares than your sample&apos;s own average. So the true mean gives a total at least as big.
        </p>
        <p>
          Also, the gaps from x̄ always add to zero. For Bus B, if you know two gaps are −8 and 0, the third must be +8.
          Only 2 of the 3 are free to vary. That count, n − 1, is the <strong>degrees of freedom</strong>.
        </p>
        <Formula
          label="Where the missing variance goes"
          tex={String.raw`\sum_i (x_i-\mu)^2 = \sum_i (x_i-\bar x)^2 + n(\bar x-\mu)^2 \;\;\Rightarrow\;\; n\sigma^2 = \mathbb E\Big[\sum_i (x_i-\bar x)^2\Big] + n\cdot\frac{\sigma^2}{n}`}
          where={[
            [String.raw`\mu,\ \sigma^2`, "the true mean and true variance"],
            [String.raw`\mathbb E[\,\cdot\,]`, "the average over all possible samples"],
            [String.raw`\sigma^2/n`, "how much x̄ itself varies around μ"],
          ]}
        >
          <strong>In words:</strong> gaps from the truth = gaps from your own average + a piece for how far your average is off. With Bus B, if the
          true mean were 12: 100 + 4 + 36 = 140, which equals 128 + 3 × (10 − 12)². Averaged over all samples, that extra piece is worth exactly one σ².
          So <Tex>{String.raw`\mathbb E[\sum_i (x_i-\bar x)^2]=(n-1)\sigma^2`}</Tex>, and dividing by n − 1 removes the lean.
        </Formula>
        <p>Draw thousands of samples. Which recipe settles on the truth?</p>
        <BesselLab />
        <Callout kind="note" title="Going deeper: s itself still leans low">
          <p>
            <Tex>{String.raw`s^2`}</Tex> is unbiased for <Tex>{String.raw`\sigma^2`}</Tex>, but <Tex>s</Tex> is still a bit low for{" "}
            <Tex>\sigma</Tex> on average. Taking a square root does not keep averages. In maths terms, the square root curve bends downward (it is
            concave), so by <strong>Jensen&apos;s inequality</strong> <Tex>{String.raw`\mathbb E[s] \le \sqrt{\mathbb E[s^2]}`}</Tex>. For bell-shaped
            data with n = 2, s averages only about 0.80σ. The lean fades quickly as n grows. With large n, n or n − 1 hardly matters.
          </p>
        </Callout>

        <SubHeading>In code: watch the defaults</SubHeading>
        <p>
          The setting <code>ddof</code> is the number taken away from n.
        </p>
        <CodeBlock
          title="Descriptive statistics with NumPy, SciPy and pandas"
          code={`import numpy as np
import pandas as pd
from scipy import stats

rent = np.array([10, 10, 12, 13, 55])
print(rent.mean(), np.median(rent), stats.mode(rent).mode)
bus_a, bus_b = [9, 10, 11], [2, 10, 18]
print(np.std(bus_a, ddof=1), np.std(bus_b, ddof=1))

x = np.array([14, 16, 17, 18, 18, 19, 21, 22, 24, 27, 31])   # delivery minutes
print(round(x.mean(), 2), np.median(x), stats.mode(x).mode)
print(round(np.var(x), 2), round(np.var(x, ddof=1), 2))   # numpy: ddof=0 by default!
print(round(np.std(x, ddof=1), 2), round(pd.Series(x).std(), 2))  # pandas: ddof=1
q1, q3 = np.percentile(x, [25, 75])
print(q1, q3, stats.iqr(x))
print(round(stats.skew(x), 2))                            # > 0: right tail

x2 = np.append(x, 58)                                     # one extreme delivery
print(round(x2.mean(), 2), np.median(x2))                 # mean jumps, median barely moves`}
          highlightLines={[12, 13]}
          output={`20.0 12.0 10
1.0 8.0
20.64 19.0 18
23.32 25.65
5.07 5.07
17.5 23.0 5.5
0.75
23.75 20.0`}
        />
        <Callout kind="pitfall">
          <p>
            NumPy&apos;s <code>np.std</code> and SciPy&apos;s <code>stats.zscore</code> divide by n (<code>ddof=0</code>) unless told otherwise. The
            pandas <code>.std()</code> and <code>.var()</code> divide by n − 1 (<code>ddof=1</code>).
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Mean, median, mode of rents 10, 10, 12, 13, 55?", back: "Mean 100 ÷ 5 = 20. Median = 12, the middle one. Mode = 10, the most common." },
            { front: "How do you get the sample SD?", back: "Gaps from the mean, square them, add, divide by n − 1, take the square root.\nBus B: 128 ÷ 2 = 64, √64 = 8." },
            { front: "What is the z-score, and the box-plot fences?", back: "z = (x − x̄) ÷ s.\nFences: Q1 − 1.5 × IQR and Q3 + 1.5 × IQR." },
            { front: "Why does a huge value move only the mean?", back: "The mean uses every value's size. The median uses only the order." },
            { front: "Why divide by n − 1 for a sample?", back: "Gaps from the sample's own mean come out too small. Only n − 1 are free." },
            { front: "Can |z| > 3 catch any wild value in a sample of 8?", back: "No. The cap is (n − 1) ÷ √n = 2.47, because the value inflates its own SD." },
            { front: "Is the sample SD right on average with n − 1?", back: "No. s² is unbiased, but s is still a little low." },
            { front: "Rents 10, 10, 12, 13, 55: where is the upper fence?", back: "Q1 = 10, Q3 = 13, IQR = 3. Fence = 13 + 1.5 × 3 = 17.5, so 55 is flagged." },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/sampling-standard-error", title: "Sampling and standard error", why: "SD leads to the wobble of a mean." },
            { href: "/statistics/bootstrap", title: "Bootstrap", why: "The wobble of a median." },
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "Squared misses again." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Mean vs median", body: "Mean: balance point, breakdown 0%. Median: middle, breakdown 50%. Skewed: report median and percentiles." },
            { title: "Skew ordering", body: "Right tail: usually mode < median < mean. Left tail: the reverse. The tail drags the mean." },
            { title: "Variance", body: "Average squared gap from the mean. SD = its square root." },
            { title: "Robust spread", body: "IQR = Q3 − Q1 (middle half). MAD × 1.4826 ≈ σ for bell-shaped data." },
            { title: "Outlier rules", body: "Fences Q1 − 1.5·IQR, Q3 + 1.5·IQR. |z| > 3 can be masked: max |z| = (n − 1)/√n, under 3 for n ≤ 10." },
            { title: "n − 1", body: "E[Σ(x − x̄)²] = (n − 1)σ², so s² with n − 1 is unbiased. numpy defaults to ddof=0, pandas to ddof=1." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Your PM asks for the 'average order value'. Orders are heavily right-skewed. What do you report?",
            a: (
              <p>
                <strong>In short:</strong> report both the median and the mean, and say what each is for. The median is the typical order and is not
                upset by a few huge ones. The mean is what matters for money (revenue = mean order value × number of orders), so do not hide it. Add p90
                or p99 to describe the tail. To compare two groups, use a method that copes with skew instead of eyeballing means: a log transform,
                the bootstrap or a rank-based test.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does a box plot show, and what can it hide?",
            a: (
              <p>
                <strong>In short:</strong> it draws the middle half of the data and the odd points, but not the shape. The line is the median. The box
                runs from Q1 to Q3, so its width is the IQR. The whiskers reach the furthest points within 1.5 × IQR of the box. Points beyond are shown
                one by one as possible outliers. It hides how many values there are, and two humps inside the box. So two very different datasets can
                give the same box plot. Pair it with a histogram or a dot (strip or violin) plot.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do we divide by n − 1 in the sample variance?",
            a: (
              <p>
                <strong>In short:</strong> gaps from your own average come out too small, and n − 1 corrects that. The sample mean x̄ is fitted to the
                same data and makes the sum of squares as small as it can be. So Σ(x − x̄)² is on average smaller than Σ(x − μ)². Precisely,
                E[Σ(x − x̄)²] = (n − 1)σ², so dividing by n − 1 is unbiased. Put another way, estimating the mean uses up one degree of freedom: the gaps
                must add to zero, so only n − 1 are free.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is the sample standard deviation s an unbiased estimator of σ?",
            a: (
              <p>
                <strong>In short:</strong> no, it is a little low on average. s² is unbiased for σ², but the square root is concave, so by Jensen E[s]
                &lt; σ. For normal data E[s] = c₄(n)·σ, where c₄ is a correction factor: c₄(2) ≈ 0.798, c₄(10) ≈ 0.973, approaching 1 as n grows. It
                rarely matters in practice. It shows that being unbiased does not survive a curved transformation.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you detect outliers in a column of 5 million API latencies?",
            a: (
              <p>
                <strong>In short:</strong> plot them first, then use rules that a few wild values cannot bend. Latencies (response times) are
                right-skewed, so plot a histogram on a log scale. A “3 SD” rule assumes a balanced shape. Use Tukey fences on the log of the latency, a
                median and MAD z-score above 3.5, or limits from the system itself (timeouts). With so much data, even a perfect bell curve gives many
                |z| &gt; 3 points (0.27% of 5M ≈ 13,500). So “outlier” should mean “implausible, or from a different cause”, not “rare”. Investigate before
                deleting: outliers are often the bugs you want.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A distribution has mean 40, median 50. What can you say about its shape?",
            a: (
              <p>
                <strong>In short:</strong> it probably has a tail of low values (left or negative skew). The mean is pulled below the median, as in an
                easy exam where most score high and a few fail. This is a hint, not proof: two humps or whole-number data can also give mean &lt; median.
                Look at a histogram before you conclude.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Show that the mean minimizes squared error and the median minimizes absolute error.",
            a: (
              <p>
                <strong>In short:</strong> find the guess c where nudging it no longer lowers the total miss. For{" "}
                <Tex>{String.raw`f(c) = \sum_i (x_i - c)^2`}</Tex>, the slope <Tex>{String.raw`f'(c) = -2\sum_i (x_i - c) = 0`}</Tex> gives{" "}
                <Tex>{String.raw`c = \bar x`}</Tex>. For <Tex>{String.raw`g(c) = \sum_i |x_i - c|`}</Tex>, the slope (where it exists) is (number of points
                below c) − (number above c). It is negative until half the points are below c and positive after, so the lowest point is at the median.
                This is why least squares regression estimates the mean of y at each x, and quantile (L1) regression estimates the median.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "With the sample SD, what is the largest z-score any point in a sample of size n can have?",
            a: (
              <p>
                <strong>In short:</strong> <Tex>{String.raw`(n-1)/\sqrt n`}</Tex>, reached when all the other points are equal. Proof sketch: put one
                point at a and n − 1 points at 0. The mean is a/n, the far point&apos;s gap is a(n − 1)/n and Σ(x − x̄)² = a²(n − 1)/n. So s = a/√n and z
                = (n − 1)/√n. For n = 10 that is 2.85, so the |z| &gt; 3 rule can never fire in small samples. This masking is the classic argument for
                robust rules.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
