import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BesselLab, CenterLab, OutlierRules, ShapeExplorer, VarianceSquares } from "./widgets/descriptive-statistics";

export default function DescriptiveStatistics() {
  return (
    <>
      <Lead>
        <p>
          Before any test or model, someone has to say what the data look like: where the middle is, how spread out it is, and whether a few
          extreme values are distorting the picture. Interviewers use these questions to check judgment, not arithmetic: &quot;mean or
          median?&quot;, &quot;why n − 1?&quot;, &quot;how would you flag outliers?&quot;. By the end you will answer each with a reason and a
          number.
        </p>
      </Lead>

      <Section id="center" title="Three ways to say “typical”" eyebrow="Basics">
        <p>
          The <strong>mean</strong> adds everything up and shares it equally. The <strong>median</strong> is the middle value once the data are
          sorted (the average of the two middle values when n is even). The <strong>mode</strong> is the most frequent value. They answer different
          questions, and they disagree exactly when the data have a long tail.
        </p>
        <Formula
          label="Sample mean"
          tex={String.raw`\bar x = \frac{1}{n}\sum_{i=1}^{n} x_i \qquad\Longleftrightarrow\qquad \sum_{i=1}^{n} (x_i - \bar x) = 0`}
        >
          The second form is the physical picture: the mean is the one point where the deviations to the left and to the right cancel. Put equal
          weights on a plank at each data value and the mean is where it balances.
        </Formula>
        <CenterLab />
        <p>
          Two facts to take from the seesaw. First, moving one value by <Tex>d</Tex> moves the mean by exactly <Tex>d/n</Tex>, no matter which value
          it is. Second, the median does not move at all unless the value crosses the middle. That is the precise meaning of &quot;the median is
          robust&quot;: its <strong>breakdown point</strong> is 50% (you must corrupt half the data to drag it anywhere), while the mean&apos;s is 0%
          (a single corrupted value can send it to infinity).
        </p>
        <QuickCheck
          question="Ten employees earn $50k each. The CEO's salary changes from $200k to $2M. What happens to the mean and the median of the 11 salaries?"
          options={[
            "Both stay roughly the same",
            "Mean rises by about $164k; median stays $50k",
            "Mean rises by $1.8M; median rises a little",
            "Median rises to the middle of the new range",
          ]}
          answer={1}
          explanation={
            <>
              The total rises by $1.8M, shared across 11 people: +$1.8M / 11 ≈ +$164k on the mean (from $63.6k to $227k). The median is the 6th of 11
              sorted values, which is still $50k. The mean now describes nobody in the company.
            </>
          }
        />
      </Section>

      <Section id="shape" title="Skew: which way the tail points" eyebrow="See it">
        <p>
          A distribution is <strong>right-skewed</strong> (positively skewed) when its long tail points toward large values: incomes, house prices,
          session lengths, latencies, purchase amounts. Most business metrics are like this because they are bounded below by zero but not above.
          <strong> Left-skewed</strong> data pile up against an upper limit: scores on an easy exam, age at death in rich countries.
        </p>
        <ShapeExplorer />
        <p>
          For a single-peaked, skewed distribution the usual order is <strong>mode &lt; median &lt; mean</strong> for a right tail and the reverse
          for a left tail. It is a rule of thumb, not a theorem: discrete or multimodal data can break it. The skewness number itself is the
          standardized third moment:
        </p>
        <Formula
          label="Sample skewness"
          tex={String.raw`g_1 = \frac{\tfrac{1}{n}\sum_i (x_i-\bar x)^3}{\big(\tfrac{1}{n}\sum_i (x_i-\bar x)^2\big)^{3/2}}`}
        >
          Cubing keeps the sign, so values far above the mean contribute large positive amounts and the result is positive for a right tail. Dividing
          by SD³ makes it unit-free. Like the mean, it is very sensitive to a handful of extreme points.
        </Formula>
        <CompareTable
          head={["", "Mean", "Median", "Mode"]}
          rows={[
            ["Uses", "Every value's size", "Only the order", "Only the counts"],
            ["Robust to outliers?", "No (breakdown 0%)", "Yes (breakdown 50%)", "Yes, but unstable"],
            ["Best for", "Symmetric data; totals and budgets", "Skewed data: incomes, latencies, prices", "Categories; the most common option"],
            ["Minimizes", "Σ(x − c)² (squared error)", "Σ|x − c| (absolute error)", "Number of mismatches"],
          ]}
        />
        <Callout kind="tip">
          <p>
            For a heavily right-skewed metric, say: &quot;I&apos;d report the median and a high percentile (p90, p99), and if I need a mean for a
            budget I&apos;d still report it, but I&apos;d model the log of the metric for anything inferential.&quot; The mean is the right number
            when totals matter (revenue = mean × users), even when it is not &quot;typical&quot;.
          </p>
        </Callout>
      </Section>

      <Section id="spread" title="Spread: variance as an average square" eyebrow="Core">
        <p>
          Two datasets can share a mean and still look nothing alike. The simplest spread measure is the <strong>range</strong> (max − min), but it
          depends on only the two most extreme points. The <strong>interquartile range</strong> (IQR = Q3 − Q1) covers the middle 50% and is
          robust. The workhorse is the <strong>variance</strong>: the average squared distance from the mean.
        </p>
        <Formula
          label="Variance and standard deviation"
          tex={String.raw`\sigma^2 = \frac{1}{N}\sum_{i=1}^{N} (x_i-\mu)^2 \quad\text{(population)},\qquad s^2 = \frac{1}{n-1}\sum_{i=1}^{n} (x_i-\bar x)^2 \quad\text{(sample)},\qquad s=\sqrt{s^2}`}
          where={[
            [String.raw`x_i - \bar x`, "deviation of point i from the mean"],
            [String.raw`(\cdot)^2`, "squared: always positive, big gaps dominate"],
            [String.raw`n-1`, "degrees of freedom (explained below)"],
            [String.raw`s`, "standard deviation, in the data's own units"],
          ]}
        />
        <VarianceSquares />
        <p>
          Squaring is why variance is so sensitive to far points: a point twice as far contributes four times the area. It also puts variance in
          squared units (minutes², dollars²), which is why we usually report its square root, the standard deviation. A <strong>z-score</strong>{" "}
          re-expresses any value in SD units, so values from different scales become comparable:
        </p>
        <Formula label="z-score" tex={String.raw`z_i = \frac{x_i - \bar x}{s}`}>
          z = 2 means &quot;two standard deviations above the mean&quot;. z-scores have mean 0 and SD 1, but standardizing does not change the shape:
          skewed data stay skewed.
        </Formula>
        <Callout kind="pitfall">
          <p>
            &quot;68–95–99.7% within 1, 2, 3 SDs&quot; is a property of the <em>normal</em> distribution, not of data in general. For any
            distribution, Chebyshev&apos;s inequality only guarantees that at least <Tex>{String.raw`1 - 1/k^2`}</Tex> of the values lie within k SDs:
            75% within 2 SDs, 88.9% within 3.
          </p>
        </Callout>
      </Section>

      <Section id="outliers" title="Flagging outliers without fooling yourself" eyebrow="Core">
        <p>Three common rules, from least to most robust:</p>
        <ul>
          <li>
            <strong>z-score rule</strong>: flag <Tex>{String.raw`|z| > 3`}</Tex>. Simple, but both <Tex>{String.raw`\bar x`}</Tex> and{" "}
            <Tex>s</Tex> are themselves dragged by the outlier.
          </li>
          <li>
            <strong>Tukey&apos;s fences</strong> (the box-plot rule): flag values below <Tex>{String.raw`Q_1 - 1.5\,\text{IQR}`}</Tex> or above{" "}
            <Tex>{String.raw`Q_3 + 1.5\,\text{IQR}`}</Tex>. Quartiles barely move when one point goes wild.
          </li>
          <li>
            <strong>Robust (modified) z-score</strong>: <Tex>{String.raw`0.6745\,(x - \text{median})/\text{MAD}`}</Tex>, flag above 3.5, where MAD is
            the median absolute deviation from the median. The constant makes it comparable to z for normal data (MAD × 1.4826 ≈ σ).
          </li>
        </ul>
        <OutlierRules />
        <p>
          The race is not a fluke of the data. With one point at distance <Tex>a</Tex> and the rest piled together, the outlier&apos;s z-score
          works out to exactly <Tex>{String.raw`(n-1)/\sqrt{n}`}</Tex> however large <Tex>a</Tex> gets, and that is the largest z any point can
          ever have with the sample SD. For n = 10 the ceiling is 2.85, so the &quot;|z| &gt; 3&quot; rule cannot flag anything in a sample of 10 or
          fewer.
        </p>
        <QuickCheck
          question="A sample of 8 values contains one absurd typo (a latency of 99,999 ms). Using the sample SD, can |z| > 3 catch it?"
          options={[
            "Yes, its z-score will be enormous",
            "Only if the other values are tightly clustered",
            "No: with n = 8 the largest possible |z| is (n − 1)/√n ≈ 2.47",
            "Only with the population SD instead of the sample SD",
          ]}
          answer={2}
          explanation={
            <>
              The typo inflates the SD it is measured with, so its z-score is capped at 7/√8 ≈ 2.47 no matter how absurd the value. (With the population
              SD the cap is √(n − 1) ≈ 2.65, still below 3.) Use the IQR fences or a median/MAD rule for small samples, and always look at the raw
              value: an outlier is a question about the data-generating process, not just a number to delete.
            </>
          }
        />
      </Section>

      <Section id="n-minus-1" title="Population vs sample: why divide by n − 1?" eyebrow="Advanced">
        <p>
          If you knew the true mean <Tex>\mu</Tex>, the average of <Tex>{String.raw`(x_i-\mu)^2`}</Tex> would be an unbiased estimate of{" "}
          <Tex>{String.raw`\sigma^2`}</Tex>. But you only have <Tex>{String.raw`\bar x`}</Tex>, which is computed from the same points and is
          therefore always the point closest to them in the squared-distance sense. Distances to <Tex>{String.raw`\bar x`}</Tex> are systematically
          a bit too small. How much too small? Exactly one observation&apos;s worth:
        </p>
        <Formula
          label="Where the missing variance goes"
          tex={String.raw`\sum_i (x_i-\mu)^2 = \sum_i (x_i-\bar x)^2 + n(\bar x-\mu)^2 \;\;\Rightarrow\;\; n\sigma^2 = \mathbb E\Big[\sum_i (x_i-\bar x)^2\Big] + n\cdot\frac{\sigma^2}{n}`}
        >
          So <Tex>{String.raw`\mathbb E[\sum_i (x_i-\bar x)^2] = (n-1)\sigma^2`}</Tex>, and dividing by n − 1 removes the bias exactly. The
          intuition: once <Tex>{String.raw`\bar x`}</Tex> is fixed, the deviations must sum to zero, so only n − 1 of them are free. That count is
          the <strong>degrees of freedom</strong>.
        </Formula>
        <BesselLab />
        <Callout kind="note">
          <p>
            <Tex>{String.raw`s^2`}</Tex> is unbiased for <Tex>{String.raw`\sigma^2`}</Tex>, but <Tex>s</Tex> is still <em>biased low</em> for{" "}
            <Tex>\sigma</Tex>: the square root is concave, so by Jensen&apos;s inequality <Tex>{String.raw`\mathbb E[s] \le \sqrt{\mathbb E[s^2]}`}</Tex>.
            For normal data with n = 2 the average s is only about 0.80σ; the bias fades quickly as n grows. And with large n the choice between n
            and n − 1 hardly matters at all.
          </p>
        </Callout>
        <SubHeading>In code: watch the defaults</SubHeading>
        <CodeBlock
          title="Descriptive statistics with NumPy, SciPy and pandas"
          code={`import numpy as np
import pandas as pd
from scipy import stats

x = np.array([14, 16, 17, 18, 18, 19, 21, 22, 24, 27, 31])
print(round(x.mean(), 2), np.median(x), stats.mode(x).mode)
print(round(np.var(x), 2), round(np.var(x, ddof=1), 2))   # numpy: ddof=0 by default!
print(round(np.std(x, ddof=1), 2), round(pd.Series(x).std(), 2))  # pandas: ddof=1
q1, q3 = np.percentile(x, [25, 75])
print(q1, q3, stats.iqr(x))
print(round(stats.skew(x), 2))                            # > 0: right tail

x2 = np.append(x, 58)                                     # one extreme delivery
print(round(x2.mean(), 2), np.median(x2))                 # mean jumps, median barely moves`}
          highlightLines={[7, 8]}
          output={`20.64 19.0 18
23.32 25.65
5.07 5.07
17.5 23.0 5.5
0.75
23.75 20.0`}
        />
        <Callout kind="pitfall">
          <p>
            NumPy&apos;s <code>np.std</code> and SciPy&apos;s <code>stats.zscore</code> default to <code>ddof=0</code> (divide by n), while
            pandas&apos; <code>.std()</code> and <code>.var()</code> default to <code>ddof=1</code>. The same column can give two different SDs in one
            notebook.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Mean vs median", body: "Mean = balance point, uses every value, breakdown 0%. Median = middle value, breakdown 50%. Skewed data → report the median (and percentiles)." },
            { title: "Skew ordering", body: "Right tail: mode < median < mean. Left tail: the reverse. The mean is pulled furthest toward the tail." },
            { title: "Variance", body: "Average squared distance from the mean; SD = its square root, in the data's units. Far points dominate quadratically." },
            { title: "Robust spread", body: "IQR = Q3 − Q1 (middle 50%). MAD × 1.4826 estimates σ for normal data without being wrecked by outliers." },
            { title: "Outlier rules", body: "Tukey fences Q1 − 1.5·IQR, Q3 + 1.5·IQR. |z| > 3 suffers masking: max |z| = (n − 1)/√n, under 3 for n ≤ 10." },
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
                Both, with a reason. The median is the typical order and is robust to a few whale orders; the mean is what matters for revenue (revenue
                = mean order value × number of orders), so it shouldn&apos;t be hidden. I&apos;d add p90/p99 to describe the tail, and for comparing
                groups I&apos;d use a test that fits the skew (a log transform, bootstrap, or a rank-based test) instead of eyeballing means.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does a box plot show, and what can it hide?",
            a: (
              <p>
                The median (line), Q1 and Q3 (box edges, so the box width is the IQR), whiskers to the most extreme points within 1.5 × IQR of the
                box, and individual points beyond that as potential outliers. It hides the number of observations and anything about shape inside the
                box: a bimodal distribution and a uniform one can produce identical box plots. Pair it with a histogram or a strip/violin plot.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do we divide by n − 1 in the sample variance?",
            a: (
              <p>
                Because deviations are measured from x̄, which is fitted to the same data and minimizes the sum of squares, so Σ(x − x̄)² is smaller
                than Σ(x − μ)² on average. Precisely, E[Σ(x − x̄)²] = (n − 1)σ², so dividing by n − 1 gives an unbiased estimator. Equivalently,
                estimating the mean uses up one degree of freedom: the deviations must sum to zero, so only n − 1 are free.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is the sample standard deviation s an unbiased estimator of σ?",
            a: (
              <p>
                No. s² is unbiased for σ², but the square root is concave, so by Jensen E[s] &lt; σ. For normal data E[s] = c₄(n)·σ with c₄(2) ≈ 0.798,
                c₄(10) ≈ 0.973, approaching 1 as n grows. It rarely matters in practice, but it is a good example of unbiasedness not surviving a
                nonlinear transformation.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you detect outliers in a column of 5 million API latencies?",
            a: (
              <p>
                First plot it (log-scale histogram), since latencies are right-skewed and a &quot;3-SD&quot; rule assumes symmetry. Then use robust
                rules: Tukey fences on log latency, or a median/MAD z-score above 3.5, or domain thresholds (timeouts). With huge n even a perfect
                normal produces thousands of |z| &gt; 3 points (0.27% of 5M ≈ 13,500), so &quot;outlier&quot; should mean &quot;implausible or a
                different process&quot;, not &quot;rare&quot;. Investigate before deleting: outliers are often the bugs you are looking for.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A distribution has mean 40, median 50. What can you say about its shape?",
            a: (
              <p>
                The mean is pulled below the median, which suggests a left (negative) skew: a tail of low values, like an easy exam where most score
                high and a few fail. It is a heuristic, not proof: a bimodal or discrete distribution can also produce mean &lt; median. I&apos;d look
                at a histogram before concluding.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Show that the mean minimizes squared error and the median minimizes absolute error.",
            a: (
              <p>
                For <Tex>{String.raw`f(c) = \sum_i (x_i - c)^2`}</Tex>, <Tex>{String.raw`f'(c) = -2\sum_i (x_i - c) = 0`}</Tex> gives{" "}
                <Tex>{String.raw`c = \bar x`}</Tex>. For <Tex>{String.raw`g(c) = \sum_i |x_i - c|`}</Tex>, the derivative (where defined) is (number of
                points below c) − (number above c). It is negative until half the points are below c and positive after, so the minimum is at the
                median. This is why least squares regression estimates conditional means and quantile (L1) regression estimates conditional medians.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "With the sample SD, what is the largest z-score any point in a sample of size n can have?",
            a: (
              <p>
                <Tex>{String.raw`(n-1)/\sqrt n`}</Tex>, reached when all other points are equal. Proof sketch: one point at a, n − 1 at 0. Then the
                mean is a/n, the outlier&apos;s deviation is a(n − 1)/n and Σ(x − x̄)² = a²(n − 1)/n, so s = a/√n and z = (n − 1)/√n. For n = 10 that is
                2.85, so the |z| &gt; 3 rule can never fire in small samples. This &quot;masking&quot; is the classic argument for robust rules.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
