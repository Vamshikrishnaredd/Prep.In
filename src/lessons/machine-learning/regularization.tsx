import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CoefficientPaths, ConstraintGeometry, ElasticNetGeometry, PolyOverfit } from "./widgets/regularization";

/** Weights 4 and 1: with no fee, with a fee on the square, with a fee on the size. 1 unit = 30 px. */
function TwoFeesPicture() {
  // [left edge, title, height of weight a, label a, height of weight b, label b]
  const groups = [
    [12, "no fee", 120, "4", 30, "1"],
    [96, "fee 2 × w²", 40, "1.33", 10, "0.33"],
    [180, "fee 2 × |w|", 90, "3", 0, "0"],
  ] as const;
  return (
    <svg
      viewBox="0 0 252 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two weights, 4 and 1. A fee on the square makes them 1.33 and 0.33. A fee on the size makes them 3 and exactly 0."
    >
      <line x1={6} y1={150} x2={246} y2={150} stroke="#a1a1aa" strokeWidth={1.5} />
      {groups.map(([x, title, ha, la, hb, lb]) => (
        <g key={title}>
          <rect x={x} y={150 - ha} width={26} height={ha} fill="#4f46e5" />
          <rect x={x + 32} y={150 - hb} width={26} height={hb} fill="#ea580c" />
          <text x={x + 13} y={145 - ha} fontSize={11} textAnchor="middle" fill="#3730a3">
            {la}
          </text>
          <text x={x + 45} y={145 - hb} fontSize={11} textAnchor="middle" fill="#c2410c">
            {lb}
          </text>
          <text x={x + 29} y={167} fontSize={10} textAnchor="middle" fill="#52525b">
            {title}
          </text>
        </g>
      ))}
      <text x={126} y={14} fontSize={10} textAnchor="middle" fill="#52525b">
        blue: useful input · orange: nearly noise
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You are packing a bag, and the airline charges a fee for every kilo. A thick winter coat for a cold place is worth its fee. A third pair of
          shoes is not, so it stays at home. What would you leave out if the fee went up?
        </p>
        <p>
          A model can pack the same way. It gives each input a number called a weight, which says how much that input counts. Regularization charges a fee
          for large weights. A weight stays large only if it helps enough to pay for itself.
        </p>
      </Lead>

      <BigIdea
        hook="Charge a fee on every weight. A fee on the square shrinks all of them; a fee on the size can throw the weak ones out."
        because="Near zero, the square of a weight is tiny, so a small weight is almost free. The size of a weight keeps the same price all the way down to zero."
      >
        <TwoFeesPicture />
      </BigIdea>

      <Section id="by-hand" title="Two weights, two kinds of fee" eyebrow="Start here">
        <p>
          A model has two inputs. From the data alone, it would pick weight <strong>a = 4</strong> for a useful input. It would pick{" "}
          <strong>b = 1</strong> for an input that is nearly noise (random chance). We call these the “best” values.
        </p>
        <p>
          Moving a weight w away from its best value makes the model miss the data more. That <strong>miss cost</strong> is (w − best)². Now add a fee on
          the weight itself. The model picks the w with the smallest <strong>total = miss cost + fee</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="Which fee throws the weak input out completely, leaving its weight at exactly 0?"
          options={["2 × w²: it charges big weights very heavily", "2 × |w|: |w| is the size of w, without its sign", "Both of them", "Neither: a fee can only make weights smaller"]}
          answer={1}
          explanation="The fee on the size, 2 × |w|. The fee on the square makes the weak weight small (0.33) but not zero. The tables below show the count."
        />
        <p>Try the weak weight (best = 1) at a few values. First with the fee 2 × w²:</p>
        <CompareTable
          head={["w", "Miss cost", "Fee 2×w²", "Total"]}
          rows={[
            ["0", "1", "0", "1"],
            ["0.33", "0.44", "0.22", "0.67 (lowest)"],
            ["0.5", "0.25", "0.5", "0.75"],
            ["1", "0", "2", "2"],
          ]}
        />
        <p>Now the same weight with the fee 2 × |w|:</p>
        <CompareTable
          head={["w", "Miss cost", "Fee 2×|w|", "Total"]}
          rows={[
            ["0", "1", "0", "1 (lowest)"],
            ["0.33", "0.44", "0.67", "1.11"],
            ["0.5", "0.25", "1", "1.25"],
            ["1", "0", "2", "2"],
          ]}
        />
        <p>Do the same for the useful weight (best = 4), and you get all four answers:</p>
        <CompareTable
          head={["Weight", "No fee", "Fee 2×w²", "Fee 2×|w|"]}
          rows={[
            ["a (useful)", "4", "1.33", "3"],
            ["b (weak)", "1", "0.33", "0"],
          ]}
          caption="The square fee divided both weights by 3. The size fee took 1 away from both, and b reached 0."
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Each thing the model looks at", "input, or feature", "x"],
            ["How much one input counts", "weight, or coefficient", "w"],
            ["The fee added to the miss cost", "penalty", "—"],
            ["The 2 in front: how strong the fee is", "lambda, the regularization strength", "λ"],
            ["Fee on the squares of the weights", "L2 penalty; the model is called ridge", "λ Σ w² (Σ means “add up”)"],
            ["Fee on the sizes of the weights", "L1 penalty; the model is called lasso", "λ Σ |w|"],
            ["Weights pulled towards zero", "shrinkage", "—"],
            ["Some weights exactly zero", "sparsity", "—"],
            ["Using both fees together", "elastic net", "—"],
          ]}
        />
      </Section>

      <Section id="idea" title="Why pay a fee at all?" eyebrow="Basics">
        <p>
          A student who memorises last year&apos;s answers does badly on new questions. A model can do the same: it can follow the random noise in its
          training data (the data it learns from). This is <strong>overfitting</strong>.
        </p>
        <p>
          It happens most with many inputs, little data, or inputs that move together (<strong>correlated</strong> inputs). The fitting method with no fee
          is called <strong>ordinary least squares</strong> (OLS): it makes only the squared misses small. In those cases, a tiny change in the data can
          swing its weights wildly.
        </p>
        <p>
          The fee calms the weights. You accept a small steady error, called <strong>bias</strong>. In return the weights jump around much less from one
          dataset to another. That jumping is called <strong>variance</strong>. With a well chosen fee, the error on new data goes down.
        </p>
        <p>
          Below, a very bendy curve fits 14 noisy points. Start with λ at the far left and slide it right. Watch the curve, then the error on new points.
        </p>
        <PolyOverfit />
        <p>
          With almost no fee the curve chases the dots. A medium fee calms it. A huge fee makes it too flat to follow the pattern, which is called{" "}
          <strong>underfitting</strong>.
        </p>
        <Formula
          label="Ridge and lasso, as written in textbooks and libraries"
          tex={String.raw`\hat\beta_{\text{ridge}}=\arg\min_\beta\; \tfrac{1}{2n}\lVert y-X\beta\rVert_2^2+\tfrac{\lambda}{2}\lVert\beta\rVert_2^2`}
          where={[
            [String.raw`\beta`, "the list of weights (the w of this page)"],
            [String.raw`\arg\min_\beta`, "“pick the weights that make this smallest”"],
            [String.raw`X,\ y,\ n`, "the table of inputs, the true values, the number of rows"],
            [String.raw`\lVert y-X\beta\rVert_2^2`, "the squared misses, added up"],
            [String.raw`\lVert\beta\rVert_2^2=\sum_j\beta_j^2`, "the weights squared, added up (L2)"],
            [String.raw`\lambda\ge 0`, "fee strength; 0 gives plain OLS"],
          ]}
        >
          <strong>In words:</strong> half the average squared miss, plus a fee on the squared weights. Lasso is the same with a different fee:
        </Formula>
        <Formula
          label="Lasso"
          tex={String.raw`\hat\beta_{\text{lasso}}=\arg\min_\beta\; \tfrac{1}{2n}\lVert y-X\beta\rVert_2^2+\lambda\lVert\beta\rVert_1`}
          where={[[String.raw`\lVert\beta\rVert_1=\sum_j|\beta_j|`, "the sizes of the weights, added up (L1)"]]}
        >
          <strong>In words:</strong> half the average squared miss, plus λ times the sizes of the weights. The extra halves change what number λ must be.
          Your by-hand ridge fee stays λ = 2 here. Your by-hand lasso fee of 2 becomes λ = 1.
        </Formula>
        <Callout kind="pitfall" title="Do not charge a fee on the intercept">
          <p>
            The <strong>intercept</strong> is the starting value the model predicts before any input counts. It only sets the average level. Shrinking it
            would push every prediction the wrong way. scikit-learn&apos;s <code>Ridge</code> and <code>Lasso</code> leave it out of the fee.
          </p>
        </Callout>
      </Section>

      <Section id="geometry" title="Why L1 gives zeros: diamond and circle" eyebrow="Intuition">
        <p>Start with the two numbers from before. Near w = 0, raise the weak weight b by a tiny 0.01:</p>
        <ul>
          <li>The miss cost drops by about 0.02.</li>
          <li>
            The fee 2 × |w| rises by 0.02. Nothing is gained, and it only gets worse further on. So b stays at <strong>0</strong>.
          </li>
          <li>
            The fee 2 × w² rises by only 0.0002. That is a bargain, so b moves <strong>away from 0</strong>.
          </li>
        </ul>
        <p>
          There is also a picture for this. Instead of a fee, you can give the model a budget: “make the misses small, but keep the total weight within
          t”. The bigger the fee λ, the smaller the budget t. The two forms give the same answers.
        </p>
        <p>
          Draw w1 across and w2 up. The allowed region is a <strong>diamond</strong> for L1 and a <strong>circle</strong> for L2. Around the best point
          with no fee are oval rings; every point on one ring misses the data equally. The answer is where a growing ring first touches the region.
        </p>
        <p>
          The diamond has sharp corners on the axes, and on an axis one weight is zero. A ring often hits a corner. The circle has no corners, so it is
          usually touched where both weights are non-zero. Drag the black point and change the budget.
        </p>
        <ConstraintGeometry />
        <QuickCheck
          question="The best point with no limit (OLS) is at w1 = 2.4, w2 = 0.3. With a small budget, what happens in the figure above?"
          options={[
            "Ridge sets w2 to exactly 0; lasso keeps both non-zero.",
            "Lasso sets w2 to exactly 0; ridge keeps both non-zero.",
            "Both set w2 to exactly 0.",
            "Nothing changes until the budget reaches zero.",
          ]}
          answer={1}
          explanation="The ring meets the diamond at its corner on the w1 axis, so lasso gives w2 = 0. The circle is round: ridge cuts w1 a lot and keeps w2 non-zero. At budget 1.5, w2 is even a little larger than 0.3, because the two weights can partly stand in for each other."
        />
        <Callout kind="note" title="Going deeper: the same fact with slopes">
          <p>
            The <strong>slope</strong> is how fast a cost changes when you nudge w. The L1 fee λ|w| has a slope of size λ at every non-zero value. So it
            can hold a weight at 0 whenever the slope of the miss cost there is λ or less in size. The L2 fee λw² has slope 2λw, which fades to 0 as w
            nears 0. So it does not pin a weight at zero unless the best value was already 0.
          </p>
        </Callout>
      </Section>

      <Section id="paths" title="Weight paths: turn the fee up slowly" eyebrow="In practice">
        <p>
          Now take six inputs and raise λ from tiny to large. Each line shows one weight; these lines are called <strong>coefficient paths</strong>.
          Switch between ridge and lasso. Count how many weights are exactly zero.
        </p>
        <CoefficientPaths />
        <p>
          Ridge shrinks the weights smoothly and, as a rule, sets none exactly to zero. Lasso drops them to zero one by one. The order gives a rough
          ranking of the inputs. When two inputs move together, ridge shares the weight between them. Lasso tends to keep one and drop the other, and
          different data can flip the choice.
        </p>
        <Formula
          label="Shortcut formulas"
          tex={String.raw`\hat\beta_j^{\text{lasso}}=\operatorname{sign}(z_j)\,\max(|z_j|-\lambda,\,0)`}
          where={[
            [String.raw`z_j`, "the no-fee (OLS) weight of input j"],
            [String.raw`\operatorname{sign}(z_j)`, "+1 or −1: keep the direction"],
            [String.raw`\max(\cdot,\,0)`, "never go below 0"],
          ]}
        >
          <strong>In words:</strong> move the no-fee weight λ towards zero, and stop at zero. With z = 4 and λ = 1 you get 3. With z = 1 you get 0. This
          is called <strong>soft-thresholding</strong>. It is exact when the inputs are <strong>orthonormal</strong>: unrelated to each other, and each
          with an average square of 1.
        </Formula>
        <Formula
          label="Ridge, for any inputs"
          tex={String.raw`\hat\beta^{\text{ridge}}=(X^\top X+n\lambda I)^{-1}X^\top y`}
          where={[
            [String.raw`X^\top`, "X turned on its side: rows become columns"],
            [String.raw`I`, "a table with 1s on the diagonal and 0s elsewhere"],
            [String.raw`(\cdot)^{-1}`, "the inverse: the matrix way to divide"],
          ]}
        >
          <strong>In words:</strong> the usual least squares formula, with n × λ added on the diagonal. For our two orthonormal inputs and λ = 2, this
          divides each weight by 1 + 2 = 3: 4 becomes 1.33.
        </Formula>
        <Callout kind="note" title="Going deeper: how each one is solved">
          <p>
            Ridge always has a unique answer for λ above 0, because <Tex>{String.raw`X^\top X+n\lambda I`}</Tex> can always be inverted. Lasso has no
            one-step formula in general. <strong>Coordinate descent</strong> applies soft-thresholding to one weight at a time, again and again, until
            nothing changes. The paths above were computed this way.
          </p>
        </Callout>
        <Trap
          title="“the fee treats every input fairly, whatever its units”"
          wrong="Fit lasso with one length in metres and another in millimetres, as they are."
          right="Standardise first: subtract each input's average, then divide by its standard deviation (its typical spread). Do this using the training data only."
          why="The same length in metres is a number 1,000 times smaller, so it needs a weight 1,000 times bigger. Its fee is then far higher, for no real reason."
        />
      </Section>

      <Section id="bayes" title="The same fee, seen as a belief" eyebrow="Advanced">
        <p>
          Before you see any data, you already expect most weights to be small. A statistician writes this as a <strong>prior</strong>: a curve saying how
          likely each value is before the data.
        </p>
        <p>
          Combine the prior with the data and you get the <strong>posterior</strong>: how likely each value is now. Picking its highest point is called{" "}
          <strong>MAP</strong> (maximum a posteriori) estimation. When the noise follows a bell curve (<strong>Gaussian</strong> noise), ridge and lasso
          are exactly such MAP answers.
        </p>
        <CompareTable
          head={["", "Ridge (L2)", "Lasso (L1)"]}
          rows={[
            [
              "Prior on each weight",
              <span key="a">
                Gaussian (bell curve) <Tex>{String.raw`\mathcal N(0,\tau^2)`}</Tex>
              </span>,
              <span key="b">
                Laplace (pointed curve) <Tex>{String.raw`\propto e^{-|\beta|/b}`}</Tex>
              </span>,
            ],
            ["Shape of the prior", "rounded peak at 0", "sharp peak at 0, heavier tails (big values less rare)"],
            ["Fee it creates", <Tex key="k">{String.raw`\lambda\sum\beta_j^2`}</Tex>, <Tex key="k">{String.raw`\lambda\sum|\beta_j|`}</Tex>],
            [
              "When is the fee strong?",
              <span key="c">
                When the prior is narrow: <Tex>{String.raw`\lambda\propto\sigma^2/\tau^2`}</Tex>
              </span>,
              "When the Laplace width b is small",
            ],
            ["Exact zeros?", "no", "yes, at the highest point of the posterior"],
          ]}
          caption="σ² is the spread of the noise, τ² and b set the width of the prior, and ∝ means “grows in step with”."
        />
        <Formula
          label="Ridge as MAP"
          tex={String.raw`-\log p(\beta\mid y)=\frac{1}{2\sigma^2}\lVert y-X\beta\rVert^2+\underbrace{\frac{1}{2\tau^2}\lVert\beta\rVert_2^2}_{\text{Gaussian prior}}+\text{const}`}
          where={[
            [String.raw`p(\beta\mid y)`, "the posterior: how likely the weights are, given the data"],
            [String.raw`-\log`, "turns “most likely” into “smallest”"],
            [String.raw`\text{const}`, "a part that does not depend on the weights"],
          ]}
        >
          <strong>In words:</strong> the most likely weights make “squared misses + a fee on squared weights” as small as possible. That is ridge.
        </Formula>
      </Section>

      <Section id="elastic-net" title="Elastic net: a bit of both" eyebrow="Advanced">
        <p>
          Picture two friends who always carry the same information. Lasso tends to pick one of them by chance and ignore the other. Lasso has a second
          limit: with more inputs than rows (p above n), it keeps at most n inputs.
        </p>
        <p>
          <strong>Elastic net</strong> charges both fees at once. The L1 part still throws weak inputs out. The L2 part makes inputs that move together
          share the weight.
        </p>
        <Formula
          label="Elastic net (the way scikit-learn writes it)"
          tex={String.raw`\min_\beta\;\tfrac{1}{2n}\lVert y-X\beta\rVert^2+\lambda\Big(\alpha\lVert\beta\rVert_1+\tfrac{1-\alpha}{2}\lVert\beta\rVert_2^2\Big)`}
          where={[
            [String.raw`\alpha\in[0,1]`, "the mix: 1 is lasso, 0 is ridge (l1_ratio in scikit-learn)"],
            [String.raw`\lambda`, "overall strength (called alpha in scikit-learn)"],
          ]}
        >
          <strong>In words:</strong> half the average squared miss, plus λ times a blend of the two fees. With our two weights, λ = 1 and α = 0.5 give
          2.33 and 0.33.
        </Formula>
        <p>
          In the figure the green region is the elastic net budget. It keeps sharp corners, so zeros are still possible. Its sides bulge outwards, so
          similar inputs can share. Slide the mix α and watch the green dot.
        </p>
        <ElasticNetGeometry />
        <QuickCheck
          question="Two inputs are almost copies of each other, and both matter. What does lasso typically do?"
          options={["Splits the weight equally between them.", "Keeps one and zeroes the other, somewhat by chance.", "Zeroes both.", "Fails to finish."]}
          answer={1}
          explanation="The rings of equal miss form a long thin valley, and a corner of the diamond catches one axis. Ridge or elastic net spread the weight over both."
        />
      </Section>

      <Section id="code" title="In scikit-learn" eyebrow="Code">
        <p>
          Watch the names. scikit-learn calls the fee strength <code>alpha</code> (our <Tex>\lambda</Tex>) and the elastic net mix <code>l1_ratio</code>.{" "}
          <code>Ridge</code> adds up the squared misses instead of averaging them. So with 4 rows, our by-hand λ = 2 becomes <code>alpha=8</code>.{" "}
          <code>LogisticRegression</code> and SVMs use <code>C</code>, which works backwards: a small <code>C</code> means a big fee.
        </p>
        <p>The first four rows of data below are built so that the no-fee weights are exactly 4 and 1.</p>
        <CodeBlock
          lang="python"
          title="Your by-hand numbers, then choosing λ"
          code={`import numpy as np
from sklearn.linear_model import Ridge, Lasso, ElasticNet, LassoCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X = np.array([[1, 1], [1, -1], [-1, 1], [-1, -1]])
y = np.array([5, 3, -3, -5])                     # no-fee weights: 4 and 1

Ridge(alpha=8).fit(X, y).coef_                   # [1.33, 0.33]
Lasso(alpha=1).fit(X, y).coef_                   # [3.0, 0.0]
ElasticNet(alpha=1, l1_ratio=0.5).fit(X, y).coef_  # [2.33, 0.33]

# Real work: scale first, and let cross-validation pick the strength
rng = np.random.default_rng(0)
X_train = rng.normal(size=(100, 5))
y_train = 4 * X_train[:, 0] + X_train[:, 1] + rng.normal(size=100)

model = make_pipeline(StandardScaler(), LassoCV(cv=5))
model.fit(X_train, y_train)
best_alpha = model[-1].alpha_
selected = model[-1].coef_ != 0                  # True = input kept`}
          highlightLines={[9, 10, 11, 18]}
        />
        <Callout kind="tip" title="Choosing λ">
          <p>
            Use <strong>cross-validation</strong>: cut the training data into parts, train on all but one, and score on the part left out, in turns. Try λ
            values spaced by factors, such as 0.001, 0.01, 0.1. A common extra is the <strong>one-standard-error rule</strong>. Take the largest λ whose
            error is within one standard error (the uncertainty of the score) of the best. You get a simpler model at almost no cost.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: scaling inside each fold">
          <p>
            In the code above, the scaler sees all of <code>X_train</code> before <code>LassoCV</code> splits it. The effect is usually small. To be strict,
            put the whole pipeline inside <code>GridSearchCV</code>, so the scaler is fitted on each training part alone.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does regularization add to the squared misses?", back: "A penalty (fee) on large weights, with strength λ. λ = 0 means no fee." },
            { front: "L1 and L2: which fee, and which model name?", back: "L1: λ × sum of |w| is lasso.\nL2: λ × sum of w² is ridge." },
            { front: "Lasso weight when inputs are orthonormal?", back: "Move the no-fee weight z towards 0 by λ, and stop at 0: sign(z) × max(|z| − λ, 0). This is for (1/2n) × squared misses + λ × sum of |w|." },
            { front: "Why can L1 give exact zeros?", back: "Its slope stays λ right down to zero. If moving off 0 saves less miss than that, the weight stays at 0." },
            { front: "Why does L2 shrink but almost never give zero?", back: "Its slope 2λw fades to nothing near 0, so a tiny weight is almost free." },
            { front: "Can you skip scaling because every weight gets the same fee?", back: "No. A weight's size depends on its input's units, so the fee would be unfair. Standardise first, on training data only." },
            { front: "Do bigger λ values always help on new data?", back: "No. A little helps against overfitting; too much causes underfitting. Pick λ by cross-validation." },
            { front: "No-fee weight 6. Cost (w − 6)² plus 2w², or plus 2|w|?", back: "With 2w²: 6 ÷ 3 = 2.\nWith 2|w|: 6 − 1 = 5." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "The squared miss that the fee is added to." },
            { href: "/machine-learning/bias-variance", title: "Bias and variance", why: "The fee trades a little more bias for much less variance." },
            { href: "/machine-learning/cross-validation", title: "Cross-validation", why: "The standard way to choose λ." },
            { href: "/deep-learning/regularization-dl", title: "Regularization in deep learning", why: "Weight decay is the same idea as L2, used on neural networks." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Same idea, different shape", body: "Ridge charges the squared weights (circle). Lasso charges their sizes (diamond). A larger λ means a smaller budget." },
            { title: "Sparsity", body: "Of these two, only L1 gives exact zeros: its corners sit on the axes, and its slope does not fade near 0." },
            { title: "Scale first", body: "The fee depends on units. Standardise inputs (inside cross-validation), and never charge the intercept." },
            { title: "Inputs that move together", body: "Ridge shares the weight, lasso tends to pick one, elastic net shares and can still drop inputs." },
            { title: "Priors", body: "Ridge is MAP with a Gaussian prior; lasso is MAP with a Laplace prior. Tune λ by cross-validation." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does regularization do and why does it help?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it charges a fee for large weights, so the model stops chasing noise.
                </p>
                <p>
                  A penalty on coefficient size is added to the loss (the score being made small). This shrinks coefficients, adding a little bias but
                  cutting variance, so error on unseen data falls when the model would otherwise overfit (many features, collinearity, little data).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Ridge vs lasso: what is the practical difference?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> ridge keeps every input but makes the weights smaller; lasso can remove inputs.
                </p>
                <p>
                  Ridge shrinks coefficients smoothly and keeps every feature. Lasso can set coefficients exactly to zero, which is feature selection.
                  Ridge handles correlated features gracefully, while lasso picks among them somewhat arbitrarily.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does L1 give sparse solutions but L2 does not?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the L1 fee stays just as steep near zero, while the L2 fee goes flat there.
                </p>
                <p>
                  Geometrically, the L1 region has corners on the axes, and the loss contours (the rings) often touch it at a corner. With slopes: the L1 subgradient
                  (the set of slopes allowed at the corner of |w|) at 0 is anything from −λ to +λ, so it can hold a coefficient at 0 whenever the loss
                  gradient there is no larger than λ in size. The L2 gradient 2λw vanishes at 0, so it only shrinks.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why standardise features before regularising, and what about the intercept?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> so that the fee is fair to every input, whatever its units.
                </p>
                <p>
                  The penalty depends on coefficient size, which depends on feature units, so unscaled features are penalised unevenly. Standardise, fitting
                  the scaler inside each cross-validation fold to avoid leakage (letting test data influence training). The intercept is left out of the
                  penalty so predictions are not pulled towards zero.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Give the Bayesian interpretation of ridge and lasso.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the fee is a belief, held before seeing data, that weights are probably small.
                </p>
                <p>
                  With Gaussian noise, ridge is the MAP estimate under independent N(0, τ²) priors, with λ proportional to σ²/τ². Lasso is the MAP
                  estimate under independent Laplace priors. The Laplace density has a sharp peak at 0, so the posterior mode (highest point) can sit
                  exactly at zero. This is true of the mode only: the posterior mean (average) under a Laplace prior is not sparse.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "When would you choose elastic net, and what is the lasso's limitation when p > n?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> choose it when inputs come in similar groups, or when there are more inputs than rows.
                </p>
                <p>
                  With p &gt; n, lasso selects at most n features, and it tends to pick one per correlated group. The L2 part of elastic net encourages a
                  grouping effect (similar features get similar weights) and makes selection more stable. Tune both λ (alpha) and l1_ratio by
                  cross-validation.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
