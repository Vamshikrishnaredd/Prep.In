import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AnscombeLab, CorrelationExplorer, CovarianceEllipse, QuadrantCovariance } from "./widgets/covariance-correlation";

export default function CovarianceCorrelation() {
  return (
    <>
      <Lead>
        <p>
          Covariance and correlation boil the relationship between two variables down to one number. Interviewers love them because the number is so
          easy to misread: zero correlation does not mean independence, the same r can hide wildly different data, and correlation says nothing about
          causation. You&apos;ll build covariance from rectangles, learn to eyeball r, see exactly what it misses, and use covariance to get the variance of a
          sum, the math behind portfolio risk and PCA.
        </p>
      </Lead>

      <Section id="covariance" title="Moving together: covariance" eyebrow="Basics">
        <p>
          Center each variable on its mean. When X is above its mean, is Y usually above its mean too? Multiply the two deviations: the product is positive
          when they agree and negative when they disagree. Covariance is the average of that product.
        </p>
        <Formula
          label="Covariance"
          tex={String.raw`\operatorname{Cov}(X,Y) = E\big[(X-\mu_X)(Y-\mu_Y)\big] = E[XY] - E[X]\,E[Y], \qquad s_{xy} = \frac{1}{n-1}\sum_{i=1}^{n}(x_i-\bar x)(y_i-\bar y)`}
          where={[
            [String.raw`(x_i-\bar x)(y_i-\bar y)`, "signed area of the rectangle from the mean point to point i"],
            [String.raw`n-1`, "the usual unbiased sample denominator"],
          ]}
        >
          The shortcut E[XY] − E[X]E[Y] is the one to reach for in proofs and puzzles. Note that Cov(X, X) = Var(X).
        </Formula>
        <QuadrantCovariance />
        <p>
          Covariance is linear in each argument: <Tex>{String.raw`\operatorname{Cov}(aX+b,\ cY+d) = ac\,\operatorname{Cov}(X,Y)`}</Tex>. Adding constants
          shifts the mean point and changes nothing; rescaling rescales. That makes its size hard to read: its units are (units of X) × (units of Y).
        </p>
        <QuickCheck
          question="You re-express X (a height) in centimeters instead of meters. What happens to Cov(X, Y) and Corr(X, Y)?"
          options={["Both are multiplied by 100", "Covariance is multiplied by 100; correlation is unchanged", "Both stay the same", "Covariance is unchanged; correlation is multiplied by 100"]}
          answer={1}
          explanation={
            <>
              Every deviation xᵢ − x̄ gets 100 times bigger, so every rectangle and the covariance grow by 100. The standard deviation of X also grows by 100,
              and it cancels in r = Cov/(σ<sub>X</sub>σ<sub>Y</sub>). Correlation is unit-free, which is the whole reason to use it.
            </>
          }
        />
      </Section>

      <Section id="correlation" title="Correlation: covariance without the units" eyebrow="Core">
        <p>
          Divide covariance by both standard deviations and you get the correlation coefficient. Equivalently, standardize both variables to z-scores and
          average their product.
        </p>
        <Formula
          label="Pearson correlation"
          tex={String.raw`\rho_{XY} = \frac{\operatorname{Cov}(X,Y)}{\sigma_X\,\sigma_Y} = E\!\left[\frac{X-\mu_X}{\sigma_X}\cdot\frac{Y-\mu_Y}{\sigma_Y}\right], \qquad -1 \le \rho \le 1`}
          where={[
            [String.raw`|\rho| = 1`, "Y is exactly a + bX (all points on a line)"],
            [String.raw`\rho = 0`, "no linear association (not the same as independence)"],
          ]}
        >
          The bound comes from the Cauchy–Schwarz inequality, |Cov(X, Y)| ≤ σ<sub>X</sub>σ<sub>Y</sub>. In simple linear regression, the slope is r · s
          <sub>y</sub>/s<sub>x</sub> and R² = r²: r = 0.7 means the line explains 49% of the variance of y.
        </Formula>
        <CorrelationExplorer />
        <Callout kind="intuition">
          <p>
            With standardized variables the best-fit line of y on x has slope r, which is less steep than the 45° line whenever |r| &lt; 1. So the predicted
            y is always fewer standard deviations from its mean than x is: <strong>regression to the mean</strong>. Tall parents have tall children, but
            on average not quite as tall. Toggle &quot;both regression lines&quot; above to see it.
          </p>
        </Callout>
      </Section>

      <Section id="what-r-misses" title="What correlation misses" eyebrow="See it">
        <p>
          r is one number computed from five sums. It cannot tell a clean line from a curve, a single outlier, or a cloud with structure that isn&apos;t a
          straight line. Anscombe built four datasets to make that point, and two more below show perfect dependence with r = 0.
        </p>
        <AnscombeLab />
        <QuickCheck
          question="X ~ Uniform(−1, 1) and Y = X². What is the correlation between X and Y?"
          options={["1, because Y is a function of X", "0, even though Y is completely determined by X", "Negative, because the parabola turns down", "Undefined"]}
          answer={1}
          explanation={
            <>
              Cov(X, Y) = E[X · X²] − E[X]·E[X²] = E[X³] − 0 = 0, because X³ is symmetric around 0. The relationship is perfect but not linear, and the left
              and right halves cancel exactly. Uncorrelated never implies independent (except for jointly normal variables).
            </>
          }
        />
        <Formula
          label="Independence vs zero correlation"
          tex={String.raw`X \perp Y \;\Longrightarrow\; E[XY] = E[X]E[Y] \;\Longrightarrow\; \operatorname{Cov}(X,Y) = 0, \qquad \text{but}\quad \operatorname{Cov}(X,Y) = 0 \;\not\Longrightarrow\; X \perp Y`}
        >
          The one important exception: if (X, Y) is <em>jointly</em> normal, zero correlation does imply independence.
        </Formula>
        <p>
          When the relationship is monotonic but not linear, or outliers are a worry, use <strong>Spearman&apos;s ρ</strong> (Pearson on the ranks) or
          Kendall&apos;s τ. For arbitrary dependence, such as the circle, you need tools like mutual information or distance correlation.
        </p>
        <CodeBlock
          title="Covariance and correlation in numpy, scipy and pandas (Anscombe III)"
          code={`import numpy as np
from scipy import stats

x = np.array([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5])
y = np.array([7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73])

print(np.cov(x, y).round(3))            # 2x2 covariance matrix (ddof=1)
print(np.corrcoef(x, y)[0, 1].round(3)) # Pearson r
print(stats.spearmanr(x, y).statistic.round(3))  # rank-based, shrugs off the outlier
# pandas: df.cov(), df.corr(method="pearson" | "spearman" | "kendall")`}
          output={`[[11.     5.497]
 [ 5.497  4.123]]
0.816
0.991`}
        />
      </Section>

      <Section id="causation" title="Correlation is not causation" eyebrow="In practice">
        <p>
          Ice-cream sales and drownings are positively correlated. Nobody believes ice cream causes drowning: hot weather drives both. In an interview,
          don&apos;t just recite the slogan; list the mechanisms that produce correlation without the causal effect you care about.
        </p>
        <CompareTable
          head={["Why X and Y correlate", "Structure", "Example"]}
          rows={[
            ["X causes Y", "X → Y", "Price cuts raise unit sales"],
            ["Reverse causation", "Y → X", "Cities with more police have more crime (crime drives hiring)"],
            ["Confounding", "X ← Z → Y", "Temperature drives both ice-cream sales and drownings"],
            ["Selection (collider) bias", "X → S ← Y, analyze only S", "Among hospitalized patients, two unrelated diseases look negatively correlated (Berkson)"],
            ["Shared trends", "both drift with time", "Two series that both grow over years correlate strongly by accident"],
            ["Chance", "many comparisons", "Test 1,000 random features: about 50 reach p < 0.05"],
          ]}
        />
        <Callout kind="tip">
          <p>
            The clean way to learn a causal effect is to randomize: an A/B test breaks every arrow into X except the coin flip. Without randomization, name
            the likely confounders, adjust for them (regression, matching, stratification), and look for natural experiments. Then say how a hidden
            confounder could still fool you.
          </p>
        </Callout>
      </Section>

      <Section id="variance-of-sums" title="Variance of sums and the covariance matrix" eyebrow="Advanced">
        <p>
          The most useful covariance identity: the variance of a sum is the sum of the variances <em>plus</em> twice the covariance. Positive covariance
          makes the sum swing more; negative covariance makes deviations cancel.
        </p>
        <Formula
          label="Variance of a linear combination"
          tex={String.raw`\operatorname{Var}(aX + bY) = a^2\operatorname{Var}(X) + b^2\operatorname{Var}(Y) + 2ab\operatorname{Cov}(X,Y), \qquad \operatorname{Var}(\mathbf w^\top \mathbf X) = \mathbf w^\top \Sigma\, \mathbf w \ \ge 0`}
          where={[
            [String.raw`\Sigma`, "covariance matrix: variances on the diagonal, covariances off it"],
            [String.raw`\mathbf w^\top\Sigma\mathbf w \ge 0`, "so Σ must be positive semidefinite"],
          ]}
        >
          Special cases: Var(X + Y) = Var X + Var Y + 2 Cov and Var(X − Y) = Var X + Var Y − 2 Cov. Variances add only when the covariance is zero.
        </Formula>
        <CovarianceEllipse />
        <p>
          The ellipse is the covariance matrix made visible: its axes point along the eigenvectors of Σ, with half-lengths √λ. Those eigenvectors are
          exactly the principal components PCA returns, and the eigenvalues are the variances along them.
        </p>
        <Callout kind="example">
          <p>
            Two assets each have volatility σ = 20%, and you hold 50% of each. The portfolio variance is{" "}
            <Tex>{String.raw`0.5^2\sigma^2 + 0.5^2\sigma^2 + 2(0.5)(0.5)\rho\sigma^2 = \sigma^2\tfrac{1+\rho}{2}`}</Tex>, so its volatility is{" "}
            <Tex>{String.raw`20\%\sqrt{(1+\rho)/2}`}</Tex>: 20% if ρ = 1 (no diversification), 14.1% if ρ = 0, and 0 if ρ = −1 (a perfect hedge).
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Covariance", body: "Cov = E[XY] − E[X]E[Y]: average product of deviations. Units of X × Y; Cov(aX + b, cY + d) = ac·Cov." },
            { title: "Correlation", body: "r = Cov/(σₓσᵧ) ∈ [−1, 1], unit-free. Slope of standardized regression; R² = r² for one predictor." },
            { title: "Zero ≠ independent", body: "Independence ⇒ r = 0, never the reverse (Y = X²). Exception: jointly normal variables." },
            { title: "Plot first", body: "Same r can be a line, a curve, an outlier or a lever point (Anscombe). Spearman for monotone/outlier-prone data." },
            { title: "Not causation", body: "Confounding, reverse causation, selection bias, trends and chance all create correlation. Randomize to learn effects." },
            { title: "Variance of sums", body: "Var(X ± Y) = Var X + Var Y ± 2 Cov; Var(wᵀX) = wᵀΣw. Σ is PSD; its eigenvectors are the principal axes." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between covariance and correlation? When would you report each?",
            a: (
              <p>
                Covariance is the average product of deviations from the means; its sign shows the direction of a linear relationship but its size depends on
                the units. Correlation divides by both standard deviations, so it is unit-free and bounded in [−1, 1], which makes it comparable across
                pairs. Report correlation to describe strength; use covariance when you need to compute something, e.g. the variance of a portfolio or the
                covariance matrix for PCA.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Ice-cream sales and drowning deaths have a correlation of 0.9 across months. Should we restrict ice-cream sales?",
            a: (
              <p>
                No. A confounder, temperature (summer), drives both: more swimming and more ice cream. To claim causation you&apos;d need an experiment or a
                design that controls for the confounder, e.g. compare days with the same temperature, or check whether the association survives
                adjusting for weather. Mention reverse causation and selection bias as the other usual suspects.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "X ~ Uniform(−1, 1) and Y = X². Are X and Y correlated? Are they independent?",
            a: (
              <p>
                Cov(X, Y) = E[X³] − E[X]E[X²] = 0 − 0 · (1/3) = 0, so they&apos;re uncorrelated. They are clearly dependent: knowing X fixes Y exactly, and
                e.g. P(Y &gt; 1/4 | |X| &gt; 1/2) = 1 ≠ P(Y &gt; 1/4) = 1/2. Correlation only detects linear association.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Var(X) = 4, Var(Y) = 9 and Corr(X, Y) = 0.5. Find Var(X + Y) and Var(X − Y).",
            a: (
              <p>
                Cov = ρσₓσᵧ = 0.5 · 2 · 3 = 3. So Var(X + Y) = 4 + 9 + 2·3 = <strong>19</strong> and Var(X − Y) = 4 + 9 − 6 = <strong>7</strong>. If they
                were independent both would be 13. More generally Var(aX + bY) = a²·4 + b²·9 + 2ab·3.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does r change if you transform X to aX + b and Y to cY + d? What about log(X)?",
            a: (
              <p>
                For linear transforms, Corr(aX + b, cY + d) = sign(ac) · Corr(X, Y): shifts and positive rescaling do nothing, a negative scale flips the
                sign. A nonlinear transform like log changes Pearson&apos;s r (it can go up or down, since it changes how linear the relationship is) but
                leaves Spearman&apos;s rank correlation unchanged, because log is monotone and preserves ranks.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Can three random variables have pairwise correlations of −0.6 with each other?",
            a: (
              <p>
                No. The correlation matrix must be positive semidefinite, but with all off-diagonals −0.6 its eigenvalues are 1.6, 1.6 and 1 + 2(−0.6) =
                −0.2. Directly: for standardized variables,{" "}
                <Tex>{String.raw`\operatorname{Var}(Z_1+Z_2+Z_3) = 3 + 6\rho \ge 0 \Rightarrow \rho \ge -\tfrac12`}</Tex>. In general n variables can share a
                common correlation only if ρ ≥ −1/(n − 1). Everything can&apos;t be negatively related to everything else.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Two assets each have 20% volatility. What's the volatility of a 50/50 portfolio as a function of their correlation?",
            a: (
              <p>
                Var = 0.25σ² + 0.25σ² + 2 · 0.25 · ρσ² = σ²(1 + ρ)/2, so the volatility is 20% · √((1 + ρ)/2): 20% at ρ = 1, 14.1% at ρ = 0 and 0 at ρ = −1.
                With n equally weighted assets sharing correlation ρ, variance is σ²(1/n + (1 − 1/n)ρ) → ρσ²: diversification removes idiosyncratic risk
                but not the shared part.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Among students at a very selective university, SAT scores barely correlate with GPA. Does the SAT not predict grades?",
            a: (
              <p>
                Not necessarily. This is <strong>range restriction</strong>: admitted students all have high SATs, so the variance of X is tiny and r shrinks
                even if the relationship in the full population is strong. Selection on a combination of SAT and other strengths can even induce a negative
                correlation (collider bias). Correct for restriction of range, or evaluate the predictor on the population it will actually be applied to.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
