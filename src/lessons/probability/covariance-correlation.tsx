import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import Link from "next/link";
import { AnscombeLab, CorrelationExplorer, CovarianceEllipse, QuadrantCovariance } from "./widgets/covariance-correlation";

/** Five children around the two averages (3 hours, 30 marks). 1 hour = 36 px, 1 mark = 2.6 px. */
function FourQuartersPicture() {
  const dots = [
    [56, 108],
    [92, 134],
    [128, 56],
    [164, 82],
    [200, 30],
  ];
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five dots and two dashed lines at the averages, making four quarters. Plus signs top right and bottom left, minus signs top left and bottom right. The dots are in the plus quarters or on a dashed line."
    >
      <rect x={128} y={20} width={96} height={62} fill="#dbeafe" />
      <rect x={20} y={82} width={108} height={78} fill="#dbeafe" />
      <rect x={20} y={20} width={108} height={62} fill="#fee2e2" />
      <rect x={128} y={82} width={96} height={78} fill="#fee2e2" />
      <line x1={20} y1={160} x2={228} y2={160} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={20} y1={160} x2={20} y2={20} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={128} y1={20} x2={128} y2={160} stroke="#52525b" strokeWidth={1} strokeDasharray="4 3" />
      <line x1={20} y1={82} x2={224} y2={82} stroke="#52525b" strokeWidth={1} strokeDasharray="4 3" />
      {dots.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={4} fill="#18181b" />
      ))}
      <text x={170} y={50} fontSize={22} textAnchor="middle" fill="#1d4ed8">
        +
      </text>
      <text x={42} y={146} fontSize={22} textAnchor="middle" fill="#1d4ed8">
        +
      </text>
      <text x={70} y={55} fontSize={22} textAnchor="middle" fill="#b91c1c">
        −
      </text>
      <text x={178} y={128} fontSize={22} textAnchor="middle" fill="#b91c1c">
        −
      </text>
      <text x={222} y={77} fontSize={10} textAnchor="end" fill="#3f3f46">
        average
      </text>
      <text x={228} y={174} fontSize={10} textAnchor="end" fill="#52525b">
        hours studied →
      </text>
      <text x={20} y={14} fontSize={10} fill="#52525b">
        marks ↑
      </text>
    </svg>
  );
}

export default function CovarianceCorrelation() {
  return (
    <>
      <Lead>
        <p>
          Five children told you their study hours and marks. Do more hours usually go with more marks? If so, how closely do the two
          follow each other?
        </p>
        <p>
          <strong>Covariance</strong> says which way the two move together. <strong>Correlation</strong> also says how closely they follow a straight
          line.
        </p>
      </Lead>

      <BigIdea
        hook="Ask each point: are you on the same side of both averages? Same side counts as plus, opposite sides as minus. Then add it all up."
        because="If big goes with big and small goes with small, the plus points win. If big goes with small, the minus points win."
      >
        <FourQuartersPicture />
      </BigIdea>

      <Section id="by-hand" title="Five children, hours and marks" eyebrow="Start here">
        <p>Here are the five children:</p>
        <CompareTable head={["Hours studied", "1", "2", "3", "4", "5"]} rows={[["Marks", "20", "10", "40", "30", "50"]]} />
        <QuickCheck
          kind="predict"
          question="Do hours and marks move together?"
          options={["Yes, perfectly", "Yes, but not perfectly", "No", "They move in opposite directions"]}
          answer={1}
          explanation="Yes, but not perfectly. The child who studied 5 hours got the most marks. But the child with 2 hours got less than the child with 1 hour."
        />
        <p>
          The average is 3 hours and 30 marks. For each child, take the gap from each average. Then multiply the two gaps. Same signs give a plus,
          opposite signs a minus.
        </p>
        <CompareTable
          head={["Hours", "Marks", "Hours gap", "Marks gap", "Product"]}
          rows={[
            ["1", "20", "−2", "−10", "20"],
            ["2", "10", "−1", "−20", "20"],
            ["3", "40", "0", "10", "0"],
            ["4", "30", "1", "0", "0"],
            ["5", "50", "2", "20", "40"],
          ]}
          caption="The products add up to 80."
        />
        <p>
          Now average the products. We divide by one less than the count: 80 ÷ 4 = <strong>20</strong>.
        </p>
        <p>
          Is 20 big? You cannot tell yet. So compare it with how spread out each list is. The <strong>standard deviation</strong> (SD) is a typical
          distance from the average. It is 1.58 for hours and 15.8 for marks. Then 20 ÷ (1.58 × 15.8) = <strong>0.8</strong>. The most this can ever be
          is 1.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["3 hours and 30 marks, the averages", "mean", "x̄, ȳ (“x-bar”, “y-bar”)"],
            ["A value minus its average", "deviation", "xᵢ − x̄"],
            ["20, the averaged product", "sample covariance", "sₓᵧ"],
            ["1.58 and 15.8, the typical distances", "standard deviation", "sₓ, sᵧ"],
            ["0.8, covariance ÷ both SDs", "correlation", "r"],
          ]}
        />
        <p>
          Why 4 and not 5? For a <strong>sample</strong> from a bigger group, divide by n − 1. If the five are everyone, divide by 5 and get 16.
          This page and its figures use n − 1.
        </p>
      </Section>

      <Section id="covariance" title="Moving together: covariance" eyebrow="Basics">
        <p>
          Covariance is the <strong>average product of the two gaps</strong>.
        </p>
        <Formula
          label="Covariance"
          tex={String.raw`\operatorname{Cov}(X,Y) = E\big[(X-\mu_X)(Y-\mu_Y)\big] = E[XY] - E[X]\,E[Y], \qquad s_{xy} = \frac{1}{n-1}\sum_{i=1}^{n}(x_i-\bar x)(y_i-\bar y)`}
          where={[
            [String.raw`X,\ Y`, "two numbers that luck decides (random variables), here hours and marks"],
            [String.raw`E[\cdot]`, "expected value: the average over everyone, or over very many tries"],
            [String.raw`\mu_X,\ \mu_Y`, "“mu”: the true averages of X and Y"],
            [String.raw`s_{xy}`, "the covariance worked out from a sample"],
            [String.raw`(x_i-\bar x)(y_i-\bar y)`, "rectangle area (plus or minus) for point i"],
            [String.raw`\bar x,\ \bar y`, "the sample averages"],
            [String.raw`\sum_{i=1}^{n}`, "“sigma”: add up over all n points"],
            [String.raw`n-1`, "one less than the count, used for samples"],
          ]}
        >
          <strong>In words:</strong> multiply the two gaps for each child, add, and divide. That is (20 + 20 + 0 + 0 + 40) ÷ 4 = 20. Treating the five as everyone, E[XY] − E[X]E[Y] = 106 − 3 × 30 = 16.
        </Formula>
        <p>Each product is also a rectangle’s area. Drag the points and watch the blue (plus) and red (minus) areas fight.</p>
        <QuadrantCovariance />
        <p>
          Cov(X, X) is the <strong>variance</strong> of X: the SD squared. Its unit here is “hours × marks”, so its size is hard to read.
        </p>
        <p>
          <Tex>{String.raw`\operatorname{Cov}(aX+b,\ cY+d) = ac\,\operatorname{Cov}(X,Y)`}</Tex>: adding changes nothing, multiplying carries
          through. Double every mark and 20 becomes 40.
        </p>
        <QuickCheck
          question="You re-express X (a height) in centimeters instead of meters. What happens to Cov(X, Y) and Corr(X, Y)? (Corr means correlation.)"
          options={["Both are multiplied by 100", "Covariance is multiplied by 100; correlation is unchanged", "Both stay the same", "Covariance is unchanged; correlation is multiplied by 100"]}
          answer={1}
          explanation={
            <>
              Every gap xᵢ − x̄ gets 100 times bigger, so the covariance grows by 100. The SD of X also grows by 100. In r = Cov/(s
              <sub>x</sub>s<sub>y</sub>) the two cancel. Correlation has no unit, which is why we use it.
            </>
          }
        />
        <p>Our hours, written as minutes, give covariance 1,200 and the same r of 0.8.</p>
      </Section>

      <Section id="correlation" title="Correlation: covariance without the units" eyebrow="Core">
        <p>
          Divide the covariance by both SDs and the units cancel. What is left is the <strong>correlation coefficient</strong>, always from −1 to 1.
        </p>
        <Formula
          label="Pearson correlation"
          tex={String.raw`\rho_{XY} = \frac{\operatorname{Cov}(X,Y)}{\sigma_X\,\sigma_Y} = E\!\left[\frac{X-\mu_X}{\sigma_X}\cdot\frac{Y-\mu_Y}{\sigma_Y}\right], \qquad -1 \le \rho \le 1`}
          where={[
            [String.raw`\rho`, "“rho”: the true correlation; from a sample we write r"],
            [String.raw`\sigma_X,\ \sigma_Y`, "“sigma”: the SDs of X and Y"],
            [String.raw`|\rho| = 1`, "the size of ρ is 1: all points lie on one straight line"],
            [String.raw`\rho = 0`, "no straight-line link (there may still be another link)"],
          ]}
        >
          <strong>In words:</strong> covariance divided by the two typical distances: 20 ÷ (1.58 × 15.8) = 0.8. The second form first measures each gap
          in SDs (a <strong>z-score</strong>), then averages the products.
        </Formula>
        <p>Slide ρ and watch the cloud change shape. Then switch to “Guess r” and test your eye.</p>
        <CorrelationExplorer />
        <p>
          With one input, the best straight line for predicting y from x (<Link href="/machine-learning/linear-regression" className="text-indigo-700 underline">linear regression</Link>)
          has slope r × s<sub>y</sub> ÷ s<sub>x</sub>. Here that is 0.8 × 15.8 ÷ 1.58 = 8 marks per hour. The share of the variance of y it explains is{" "}
          <strong>R²</strong> = r² = 64%. With r = 0.7 it would be 49%.
        </p>
        <Callout kind="intuition">
          <p>
            Measure both x and y in SDs. Then the best line has slope r, flatter than 45° when |r| is below 1. So the predicted y is closer to its
            average than x was, unless x is exactly average. This is <strong>regression to the mean</strong>: very tall parents have tall children, but on
            average not quite as tall.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: why r cannot pass 1">
          <p>
            The Cauchy–Schwarz inequality says that the size of Cov(X, Y) is never more than σ<sub>X</sub>σ<sub>Y</sub>. Divide by that product and you
            get −1 ≤ ρ ≤ 1.
          </p>
        </Callout>
      </Section>

      <Section id="what-r-misses" title="What correlation misses" eyebrow="See it">
        <p>
          r is built from five totals (x, y, x², y², xy). It cannot tell a straight cloud from a curve, or show you one odd point far
          from the rest (an <strong>outlier</strong>).
        </p>
        <QuickCheck
          kind="predict"
          question="Pick X at random between −1 and 1, every value equally likely. Let Y = X². What is the correlation between X and Y?"
          options={["1, because Y is a function of X", "0, even though Y is completely decided by X", "Negative, because the curve turns down", "Undefined"]}
          answer={1}
          explanation="0. The left half of the U-shaped curve falls and the right half rises, and they cancel exactly. The link is perfect but not a straight line. Try the “Parabola” button in the figure below."
        />
        <p>
          Anscombe’s four datasets share almost the same numbers. Flip through them and the two extra shapes.
        </p>
        <AnscombeLab />
        <p>
          <strong>Independent</strong> means that knowing one tells you nothing about the other. That is stronger than r = 0.
        </p>
        <Formula
          label="Independence vs zero correlation"
          tex={String.raw`X \perp Y \;\Longrightarrow\; E[XY] = E[X]E[Y] \;\Longrightarrow\; \operatorname{Cov}(X,Y) = 0, \qquad \text{but}\quad \operatorname{Cov}(X,Y) = 0 \;\not\Longrightarrow\; X \perp Y`}
          where={[
            [String.raw`X \perp Y`, "X and Y are independent"],
            [String.raw`\Longrightarrow`, "“leads to”"],
            [String.raw`\not\Longrightarrow`, "“does not lead to”"],
          ]}
        >
          <strong>In words:</strong> independence gives covariance 0, not the reverse. Take x = −1, 0, 1 and y = x² = 1, 0, 1. The
          products −1, 0, 1 average 0, and so does x. So the covariance is 0, yet x decides y.
        </Formula>
        <Callout kind="note" title="Going deeper: when zero does mean independent">
          <p>
            If X and Y are <strong>jointly normal</strong> (together they form a bell-shaped cloud), then zero correlation does mean independence. Each
            one being a bell curve on its own is not enough.
          </p>
        </Callout>
        <p>
          Sometimes y rises with x all the way, but along a curve. Or one outlier worries you. Then use <strong>Spearman&apos;s ρ</strong>: replace each
          value by its place in order (its <strong>rank</strong>) and correlate the ranks. <strong>Kendall&apos;s τ</strong> (“tau”) counts the pairs
          that agree or disagree in order. A circle needs tools such as mutual information or distance correlation.
        </p>
        <CodeBlock
          title="Covariance and correlation in numpy and scipy"
          code={`import numpy as np
from scipy import stats

hours = np.array([1, 2, 3, 4, 5])
marks = np.array([20, 10, 40, 30, 50])
print(np.cov(hours, marks)[0, 1].round(3))              # divides by n - 1
print(np.corrcoef(hours, marks)[0, 1].round(3))
print(np.cov(60 * hours, marks)[0, 1].round(3))         # minutes, not hours
print(np.corrcoef(60 * hours, marks)[0, 1].round(3))

x = np.array([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5])
y = np.array([7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73])

print(np.cov(x, y).round(3))            # 2x2 covariance matrix (ddof=1)
print(np.corrcoef(x, y)[0, 1].round(3)) # Pearson r
print(stats.spearmanr(x, y).statistic.round(3))  # rank-based, shrugs off the outlier
# pandas: df.cov(), df.corr(method="pearson" | "spearman" | "kendall")`}
          output={`20.0
0.8
1200.0
0.8
[[11.     5.497]
 [ 5.497  4.123]]
0.816
0.991`}
        />
      </Section>

      <Section id="causation" title="Correlation is not causation" eyebrow="In practice">
        <p>
          Ice-cream sales and drownings rise and fall together. Ice cream does not drown anyone: hot weather drives both.
        </p>
        <CompareTable
          head={["Why X and Y move together", "Picture", "Example"]}
          rows={[
            ["X causes Y", "X → Y", "Price cuts raise sales"],
            ["Y causes X (reverse causation)", "Y → X", "Cities with more police have more crime, because crime leads to hiring"],
            ["A third thing drives both (confounding)", "X ← Z → Y", "Heat drives both ice-cream sales and drownings"],
            ["You looked only at a filtered group (selection, or collider, bias)", "X → S ← Y, only S studied", "Among hospital patients, two unrelated diseases can look like one keeps the other away (Berkson)"],
            ["Both grow with time (shared trends)", "both drift", "Two totals that grow every year look strongly linked"],
            ["Luck", "many tries", "Test 1,000 random inputs: about 50 pass the usual “5% luck” bar (p < 0.05)"],
          ]}
        />
        <Trap
          title="“they move together, so one causes the other”"
          wrong="Ice-cream sales and drownings are correlated, so ban ice cream."
          right="Compare days with the same temperature. A third thing, heat, can explain the link."
          why="A correlation is the same number whichever arrow produced it."
        />
        <Callout kind="tip">
          <p>
            To learn causes, let a coin decide who gets X: a <strong>randomized experiment</strong> (A/B test). If you cannot, name the likely confounders
            and adjust for them (regression, matching, comparing within groups), or find a natural experiment. Say how a hidden one could still fool you.
          </p>
        </Callout>
      </Section>

      <Section id="variance-of-sums" title="Variance of sums and the covariance matrix" eyebrow="Advanced">
        <p>
          Do two share prices swing together? That decides how much your total swings. The variance of a sum is the two variances <em>plus</em> twice the
          covariance.
        </p>
        <Formula
          label="Variance of a linear combination"
          tex={String.raw`\operatorname{Var}(aX + bY) = a^2\operatorname{Var}(X) + b^2\operatorname{Var}(Y) + 2ab\operatorname{Cov}(X,Y), \qquad \operatorname{Var}(\mathbf w^\top \mathbf X) = \mathbf w^\top \Sigma\, \mathbf w \ \ge 0`}
          where={[
            [String.raw`\operatorname{Var}`, "variance"],
            [String.raw`a,\ b`, "how much of X and Y you take"],
            [String.raw`\mathbf w`, "the list of those amounts"],
            [String.raw`\mathbf X`, "the list of random variables"],
            [String.raw`\top`, "transpose: turns a column list into a row"],
            [String.raw`\Sigma`, "covariance matrix: a table with variances on the diagonal and covariances off it"],
            [String.raw`\mathbf w^\top\Sigma\mathbf w \ge 0`, "so Σ is positive semidefinite (no negative eigenvalue)"],
          ]}
        >
          <strong>In words:</strong> Var(X) = 4, Var(Y) = 9, Cov = 3. Then X + Y has 4 + 9 + 6 = 19. X − Y has 4 + 9 − 6 = 7. Variances add on
          their own only when the covariance is 0.
        </Formula>
        <p>
          Below, the same table is drawn as an oval around a cloud of points. Move ρ and switch X + Y to X − Y.
        </p>
        <CovarianceEllipse />
        <p>
          The two arrows are the <strong>eigenvectors</strong> of Σ. Each <strong>eigenvalue</strong> λ (“lambda”) is the variance along one, and √λ is a
          half-length of the inner oval. <Link href="/linear-algebra/pca" className="text-indigo-700 underline">PCA</Link>, a method that finds the main
          directions in data, returns these.
        </p>
        <Callout kind="example">
          <p>
            Two shares each have SD σ = 20% (finance calls it <strong>volatility</strong>), and you hold half of each. The variance of your holding is{" "}
            <Tex>{String.raw`0.5^2\sigma^2 + 0.5^2\sigma^2 + 2(0.5)(0.5)\rho\sigma^2 = \sigma^2\tfrac{1+\rho}{2}`}</Tex>. So its volatility is{" "}
            <Tex>{String.raw`20\%\sqrt{(1+\rho)/2}`}</Tex>. That is 20% if ρ = 1 (no gain from mixing). It is 14.1% if ρ = 0, and 0 if ρ = −1 (a perfect hedge).
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is covariance, in one line?", back: "The average product of the two gaps. For a sample, divide the total by n − 1." },
            { front: "How do you get correlation from covariance?", back: "r = Cov(x, y) ÷ (SD of x × SD of y). It has no unit and stays from −1 to 1." },
            { front: "Variance of X + Y and of X − Y?", back: "Var(X) + Var(Y) + 2 Cov(X, Y)\nVar(X) + Var(Y) − 2 Cov(X, Y)" },
            { front: "Why report correlation instead of covariance for strength?", back: "Covariance changes with the units. Hours to minutes turns 20 into 1,200, while r stays 0.8." },
            { front: "Why can two things with r = 0 still depend on each other?", back: "r only sees straight-line links. With Y = X² on −1 to 1, the two halves cancel, yet X decides Y." },
            { front: "r = 0.82. Is the relationship a straight line?", back: "Not proven. A curve or one outlier can give the same r. Plot the data first." },
            { front: "Two things are correlated. Does one cause the other?", back: "Not proven. It may be reverse causation, a third thing, a filtered group, a shared trend or luck." },
            { front: "Hours 1, 2, 3, 4, 5 and marks 20, 10, 40, 30, 50. Cov and r?", back: "Products of gaps add to 80. Sample Cov = 80 ÷ 4 = 20. r = 20 ÷ (1.58 × 15.8) = 0.8." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/random-variables", title: "Random variables", why: "Expected value and variance." },
            { href: "/statistics/causality-simpsons", title: "Cause and Simpson’s paradox", why: "A third thing can even flip a link." },
            { href: "/linear-algebra/pca", title: "PCA", why: "Main directions of Σ." },
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "Slope = covariance ÷ variance of x." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Covariance", body: "Average product of the gaps; Cov = E[XY] − E[X]E[Y]. Unit: X × Y. Cov(aX + b, cY + d) = ac·Cov." },
            { title: "Correlation", body: "r = Cov/(sₓsᵧ), from −1 to 1, no unit. With one input it is the slope in SD units, and R² = r²." },
            { title: "Zero ≠ independent", body: "Independent means r = 0, but not the reverse (Y = X²). Known exception: jointly normal variables." },
            { title: "Plot first", body: "The same r can be a line, a curve or one outlier (Anscombe). Spearman suits one-way curves and outliers." },
            { title: "Not causation", body: "Third things, reverse causation, filtering, trends and luck all create correlation. Randomize to learn causes." },
            { title: "Variance of sums", body: "Var(X ± Y) = Var X + Var Y ± 2 Cov; Var(wᵀX) = wᵀΣw ≥ 0. Eigenvectors of Σ are its main directions." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between covariance and correlation? When would you report each?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> covariance shows the direction, and correlation also shows the strength.
                </p>
                <p>
                  Covariance is the average product of the gaps from the means. Its sign shows the direction of a straight-line link, but its size depends
                  on units. Correlation divides by both SDs, so it has no unit and stays in [−1, 1]. Report correlation to describe strength. Use
                  covariance to calculate things, such as the variance of a portfolio or the covariance matrix for PCA.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Ice-cream sales and drowning deaths have a correlation of 0.9 across months. Should we restrict ice-cream sales?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, because summer heat drives both.
                </p>
                <p>
                  Temperature is a confounder: more swimming and more ice cream. To claim a cause you need an experiment, or a design that holds the
                  confounder fixed. For example, compare days with the same temperature. Mention reverse causation and selection bias too.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "X ~ Uniform(−1, 1) and Y = X². Are X and Y correlated? Are they independent?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they are uncorrelated but not independent.
                </p>
                <p>
                  Cov(X, Y) = E[X³] − E[X]E[X²] = 0 − 0 · (1/3) = 0. Yet knowing X fixes Y exactly. For example, P(Y &gt; 1/4 | |X| &gt; 1/2) = 1, but
                  P(Y &gt; 1/4) = 1/2. (| means “given”.) Correlation only detects straight-line links.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Var(X) = 4, Var(Y) = 9 and Corr(X, Y) = 0.5. Find Var(X + Y) and Var(X − Y).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they are 19 and 7.
                </p>
                <p>
                  Cov = ρσₓσᵧ = 0.5 · 2 · 3 = 3. So Var(X + Y) = 4 + 9 + 2·3 = 19 and Var(X − Y) = 4 + 9 − 6 = 7. If X and Y were independent, both would
                  be 13. In general Var(aX + bY) = a²·4 + b²·9 + 2ab·3.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does r change if you transform X to aX + b and Y to cY + d? What about log(X)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> shifting and positive rescaling change nothing, but a curved change like log can.
                </p>
                <p>
                  Corr(aX + b, cY + d) = sign(ac) · Corr(X, Y), where a and c are not 0. So one negative multiplier flips the sign. A log bends the data,
                  so Pearson&apos;s r can go up or down. Spearman&apos;s rank correlation stays the same, because log keeps the order. This needs X above 0.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Can three random variables have pairwise correlations of −0.6 with each other?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, everything cannot be that opposed to everything else.
                </p>
                <p>
                  Put all three on the same scale (mean 0, SD 1) and add them. A variance cannot be negative, so{" "}
                  <Tex>{String.raw`\operatorname{Var}(Z_1+Z_2+Z_3) = 3 + 6\rho \ge 0 \Rightarrow \rho \ge -\tfrac12`}</Tex>. In matrix words, the
                  correlation matrix must be positive semidefinite (no negative eigenvalue). Here the eigenvalues are 1.6, 1.6 and −0.2. For n variables
                  with one shared correlation, ρ ≥ −1/(n − 1).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Two assets each have 20% volatility. What's the volatility of a 50/50 portfolio as a function of their correlation?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is 20% · √((1 + ρ)/2), so lower correlation means less risk.
                </p>
                <p>
                  Var = 0.25σ² + 0.25σ² + 2 · 0.25 · ρσ² = σ²(1 + ρ)/2. That gives 20% at ρ = 1, 14.1% at ρ = 0 and 0 at ρ = −1. Now take n assets in
                  equal amounts, with the same σ and shared ρ. The variance is σ²(1/n + (1 − 1/n)ρ), which approaches ρσ². Mixing removes each
                  asset&apos;s own risk but not the shared part.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Among students at a very selective university, SAT scores barely correlate with GPA. Does the SAT not predict grades?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> not necessarily, because you only see students who got in.
                </p>
                <p>
                  The SAT is an entrance test and GPA is the average grade. This is <strong>range restriction</strong>: admitted students all have high
                  scores, so X varies little and r can shrink, even if the link among all applicants is strong. Picking students on SAT plus other
                  strengths can even create a negative correlation (collider bias). Correct for the restriction, or test the predictor on the people it
                  will be used on.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
