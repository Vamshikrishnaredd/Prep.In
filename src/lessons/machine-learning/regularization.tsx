import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CoefficientPaths, ConstraintGeometry, ElasticNetGeometry, PolyOverfit } from "./widgets/regularization";

export default function Lesson() {
  return (
    <>
      <Lead>
        Regularization adds a price tag on large coefficients, so the model trades a little training fit for a lot of stability.
        L2 (ridge) shrinks every weight smoothly; L1 (lasso) shrinks them and pushes some to exactly zero; elastic net blends the two.
        The cleanest way to see why is geometric: the shape of the penalty decides where the loss contours touch it.
      </Lead>

      <Section id="idea" title="Penalise size, accept a little bias" eyebrow="Basics">
        <p>
          With many features, or features that are strongly correlated, ordinary least squares (OLS) has huge variance: tiny changes in the data swing the
          coefficients wildly and the model memorises noise. Regularization shrinks the coefficients towards zero. That adds bias but removes more variance, so
          test error drops. Below, a degree-9 polynomial fits 14 noisy points. With almost no penalty it threads every point; as λ rises it calms down, then
          underfits when λ is too large.
        </p>
        <PolyOverfit />
        <Formula
          tex={String.raw`\hat\beta_{\text{ridge}}=\arg\min_\beta\; \tfrac{1}{2n}\lVert y-X\beta\rVert_2^2+\tfrac{\lambda}{2}\lVert\beta\rVert_2^2 \qquad \hat\beta_{\text{lasso}}=\arg\min_\beta\; \tfrac{1}{2n}\lVert y-X\beta\rVert_2^2+\lambda\lVert\beta\rVert_1`}
          label="Penalised objectives"
          where={[
            [String.raw`\lambda\ge 0`, "regularization strength; 0 gives plain OLS"],
            [String.raw`\lVert\beta\rVert_2^2=\sum_j\beta_j^2`, "L2 penalty (squared)"],
            [String.raw`\lVert\beta\rVert_1=\sum_j|\beta_j|`, "L1 penalty"],
          ]}
        />
        <Callout kind="pitfall" title="Do not penalise the intercept">
          The intercept only sets the average level of <Tex>y</Tex>. Shrinking it would bias every prediction. Libraries leave it out of the penalty.
        </Callout>
      </Section>

      <Section id="geometry" title="The geometry: diamond vs circle" eyebrow="Intuition">
        <p>
          Every penalised problem has an equivalent constrained form: minimise the loss subject to a budget <Tex>{String.raw`\lVert\beta\rVert_p\le t`}</Tex>.
          Bigger <Tex>\lambda</Tex> means smaller <Tex>t</Tex>. The loss contours are ellipses around the OLS solution. The constrained optimum is the first point
          where an expanding ellipse touches the penalty region. A circle has no preferred direction, so the touch point is a generic point where both coordinates
          stay non-zero. A diamond has corners lying on the axes, and a growing ellipse tends to hit a corner first, which sets a coefficient to exactly zero.
        </p>
        <ConstraintGeometry />
        <QuickCheck
          question="OLS sits at (2.4, 0.3). With a small budget t, which statement is most likely true?"
          options={[
            "Ridge sets w2 to exactly 0; lasso keeps both non-zero.",
            "Lasso sets w2 to exactly 0; ridge keeps both non-zero but smaller.",
            "Both set w2 to exactly 0.",
            "Neither changes anything until t reaches zero.",
          ]}
          answer={1}
          explanation="The ellipse meets the diamond at the corner on the w1 axis, so lasso gives w2 = 0. The circle is smooth: ridge shrinks both coefficients but leaves both non-zero."
        />
        <Callout kind="intuition" title="Why exactly zero?">
          The L1 penalty has a constant slope of λ at every non-zero value, so it can cancel a loss gradient smaller than λ and hold a coefficient at 0. The L2
          penalty has slope 2λw, which vanishes as w approaches 0, so it never pins a coefficient there.
        </Callout>
      </Section>

      <Section id="paths" title="Coefficient paths" eyebrow="In practice">
        <p>
          Sweep <Tex>\lambda</Tex> from tiny to large and plot each coefficient. Ridge paths shrink smoothly towards zero together and never touch it. Lasso paths
          hit zero one by one, so the order in which features die is a feature ranking. Note the correlated pairs (x1/x3 and x2/x5): ridge splits weight between
          them, while lasso tends to keep one and drop the other, and the choice can flip with the data.
        </p>
        <CoefficientPaths />
        <Formula
          tex={String.raw`\hat\beta_j^{\text{lasso}}=\operatorname{sign}(z_j)\,\max(|z_j|-\lambda,\,0),\qquad \hat\beta^{\text{ridge}}=(X^\top X+n\lambda I)^{-1}X^\top y`}
          label="Closed forms"
          where={[
            [String.raw`z_j`, "OLS coefficient (exactly so when the columns of X are orthonormal after scaling by 1/n)"],
            [String.raw`\operatorname{sign}(z)\max(|z|-\lambda,0)`, "soft-thresholding: shrink by λ, clip at 0"],
          ]}
        >
          Ridge has a closed form and is always solvable, since <Tex>{String.raw`X^\top X+n\lambda I`}</Tex> is invertible for any <Tex>\lambda&gt;0</Tex>. Lasso has no
          closed form in general; coordinate descent applies soft-thresholding to one coefficient at a time until convergence, which is how the paths above were
          computed.
        </Formula>
        <Callout kind="pitfall" title="Always standardise features first">
          The penalty treats all coefficients equally, but a coefficient&apos;s size depends on its feature&apos;s units. Without scaling, a feature in metres is
          penalised far less than the same feature in millimetres. Standardise (mean 0, sd 1) inside a pipeline, fitting the scaler on training folds only.
        </Callout>
      </Section>

      <Section id="bayes" title="The Bayesian view" eyebrow="Advanced">
        <p>
          Regularization is MAP estimation with a prior on the weights. With Gaussian noise, minimising the penalised loss is maximising the posterior.
        </p>
        <CompareTable
          head={["", "Ridge (L2)", "Lasso (L1)"]}
          rows={[
            ["Prior on each weight", <span key="a">Gaussian <Tex>{String.raw`\mathcal N(0,\tau^2)`}</Tex></span>, <span key="b">Laplace <Tex>{String.raw`\propto e^{-|\beta|/b}`}</Tex></span>],
            ["Shape of the prior", "smooth peak at 0", "sharp peak at 0, heavier tails"],
            ["Penalty term", <Tex key="k">{String.raw`\lambda\sum\beta_j^2`}</Tex>, <Tex key="k">{String.raw`\lambda\sum|\beta_j|`}</Tex>],
            ["Strength", <span key="c">λ grows as the prior variance shrinks: <Tex>{String.raw`\lambda\propto\sigma^2/\tau^2`}</Tex></span>, "λ grows as the Laplace scale shrinks"],
            ["Sparsity", "none", "exact zeros in the posterior mode"],
          ]}
          caption="Same data likelihood, different prior. The sharp Laplace peak is the probabilistic version of the diamond's corner."
        />
        <Formula
          tex={String.raw`-\log p(\beta\mid y)=\frac{1}{2\sigma^2}\lVert y-X\beta\rVert^2+\underbrace{\frac{1}{2\tau^2}\lVert\beta\rVert_2^2}_{\text{Gaussian prior}}+\text{const}`}
          label="Ridge as MAP"
        />
      </Section>

      <Section id="elastic-net" title="Elastic net" eyebrow="Advanced">
        <p>
          Lasso has two weaknesses: it picks one feature out of a correlated group arbitrarily, and with <Tex>p&gt;n</Tex> it selects at most <Tex>n</Tex> features.
          Elastic net mixes both penalties, rounding the diamond&apos;s corners just enough that correlated features share weight while sparsity survives.
        </p>
        <Formula
          tex={String.raw`\min_\beta\;\tfrac{1}{2n}\lVert y-X\beta\rVert^2+\lambda\Big(\alpha\lVert\beta\rVert_1+\tfrac{1-\alpha}{2}\lVert\beta\rVert_2^2\Big)`}
          label="Elastic net (scikit-learn parametrisation)"
          where={[
            [String.raw`\alpha\in[0,1]`, "mix: 1 is lasso, 0 is ridge (called l1_ratio in scikit-learn)"],
            [String.raw`\lambda`, "overall strength (called alpha in scikit-learn)"],
          ]}
        />
        <ElasticNetGeometry />
        <QuickCheck
          question="Two features are almost duplicates and both matter. What does lasso typically do?"
          options={[
            "Splits the weight equally between them.",
            "Keeps one and zeroes the other, somewhat arbitrarily.",
            "Zeroes both.",
            "Fails to converge.",
          ]}
          answer={1}
          explanation="The loss surface is a long thin valley along the diagonal; the diamond's corner catches one axis. Ridge or elastic net spread the weight."
        />
      </Section>

      <Section id="code" title="In scikit-learn" eyebrow="Code">
        <p>
          Naming trips people up: scikit-learn calls the penalty strength <code>alpha</code> (our <Tex>\lambda</Tex>), and elastic net&apos;s mixing weight <code>l1_ratio</code>.
          Also, <code>LogisticRegression</code> and SVMs use <code>C = 1/λ</code>-style inverse strength instead.
        </p>
        <CodeBlock
          lang="python"
          title="Scale, then penalise, then tune"
          code={`from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge, Lasso, ElasticNet, RidgeCV, LassoCV, ElasticNetCV

ridge = make_pipeline(StandardScaler(), Ridge(alpha=1.0))
lasso = make_pipeline(StandardScaler(), Lasso(alpha=0.1))
enet  = make_pipeline(StandardScaler(), ElasticNet(alpha=0.1, l1_ratio=0.5))

# Pick the strength by cross-validation (log-spaced grid)
cv_lasso = make_pipeline(StandardScaler(), LassoCV(cv=5, n_alphas=100))
cv_lasso.fit(X_train, y_train)
best_alpha = cv_lasso[-1].alpha_
selected = cv_lasso[-1].coef_ != 0     # sparse feature mask`}
          highlightLines={[5, 6, 7, 11]}
        />
        <Callout kind="tip" title="Choosing λ">
          Use cross-validation over a log-spaced grid, and consider the one-standard-error rule: pick the largest λ whose CV error is within one standard error of the
          minimum, giving a simpler model at almost no cost.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Same idea, different shape", body: "Ridge penalises the squared L2 norm (circle); lasso penalises the L1 norm (diamond). Larger λ equals a smaller budget." },
            { title: "Sparsity", body: "Only L1 gives exact zeros: the diamond's corners sit on the axes and the L1 slope stays constant at 0." },
            { title: "Scale first", body: "Penalties are not scale-invariant. Standardise features (inside CV), and never penalise the intercept." },
            { title: "Correlated features", body: "Ridge shares weight, lasso picks one arbitrarily, elastic net shares weight and still selects." },
            { title: "Priors", body: "Ridge is MAP with a Gaussian prior; lasso is MAP with a Laplace prior. λ is tuned by cross-validation." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does regularization do and why does it help?",
            a: "It adds a penalty on coefficient size to the loss. This shrinks coefficients, adding a little bias but cutting variance, so out-of-sample error falls when the model would otherwise overfit (many features, collinearity, little data).",
          },
          {
            level: "Easy",
            q: "Ridge vs lasso: what is the practical difference?",
            a: "Ridge shrinks all coefficients smoothly and keeps every feature; lasso can set coefficients exactly to zero, performing feature selection. Ridge handles correlated features gracefully, while lasso picks among them somewhat arbitrarily.",
          },
          {
            level: "Medium",
            q: "Why does L1 give sparse solutions but L2 does not?",
            a: "Geometrically, the L1 ball has corners on the axes, and the loss contours typically touch it at a corner. Analytically, the L1 subgradient stays at ±λ near zero, so it can hold a coefficient at 0 whenever the loss gradient is smaller than λ; the L2 gradient 2λw vanishes at 0 and only shrinks.",
          },
          {
            level: "Medium",
            q: "Why standardise features before regularising, and what about the intercept?",
            a: "The penalty depends on the coefficient size, which depends on the feature units, so unscaled features are penalised unevenly. Standardise (fit the scaler inside each CV fold to avoid leakage). The intercept is excluded from the penalty so predictions are not biased towards zero.",
          },
          {
            level: "Hard",
            q: "Give the Bayesian interpretation of ridge and lasso.",
            a: "With Gaussian noise, ridge is the MAP estimate under independent N(0, tau^2) priors, with lambda proportional to sigma^2/tau^2. Lasso is the MAP estimate under independent Laplace priors. The Laplace density has a sharp peak at 0, so the posterior mode can sit exactly at zero. Note this is the mode; the posterior mean under a Laplace prior is not sparse.",
          },
          {
            level: "Hard",
            q: "When would you choose elastic net, and what is the lasso's limitation when p > n?",
            a: "Use elastic net when features are correlated groups you want selected together, or when p > n: lasso selects at most n features and arbitrarily picks one per correlated group, whereas the L2 part of elastic net encourages a grouping effect and stabilises selection. Tune both lambda (alpha) and l1_ratio by CV.",
          },
        ]}
      />
    </>
  );
}
