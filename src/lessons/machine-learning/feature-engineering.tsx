import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { EncodingFigure, ImputationFigure, ScalingKnnFigure, TargetLeakFigure, TransformFigure } from "./widgets/feature-engineering";

export default function Lesson() {
  return (
    <>
      <Lead>
        Models only see numbers, and they see them in the units you hand over. Feature engineering is the work of making those numbers honest: put
        features on comparable scales, encode categories without inventing order or leaking the label, straighten skewed columns, and fill gaps without lying
        about the distribution. Most of it must be learned on the training data only.
      </Lead>

      <Section id="scaling" title="Scaling: who gets to vote" eyebrow="Basics">
        <p>
          Anything built on distances (k-NN, k-means, SVM with an RBF kernel) or on gradient descent over a shared step size (linear and logistic regression,
          neural nets) is sensitive to feature units. Age spans about 40 and income spans about 140,000, so in raw k-NN income is the only feature that
          matters. Regularized models (ridge, lasso) also penalize coefficients on the same scale, so unscaled features are penalized unevenly.
        </p>
        <Formula
          tex={String.raw`z=\frac{x-\mu}{\sigma}\qquad x'=\frac{x-x_{\min}}{x_{\max}-x_{\min}}\qquad x''=\frac{x-\text{median}}{\text{IQR}}`}
          label="Standardization, min-max, robust scaling"
          where={[[String.raw`\mu,\sigma`, "mean and std of the training column"], [String.raw`\text{IQR}`, "75th minus 25th percentile"]]}
        />
        <ScalingKnnFigure />
        <Callout kind="intuition" title="What to try">
          With no scaling the boundary is nearly horizontal: income decides everything and accuracy suffers. Standardize and the diagonal truth appears. Now slide
          the outlier up: one huge income inflates the std and the range, so standard and min-max squash every normal income into a sliver and the boundary
          degrades. Robust scaling uses the median and IQR, which one row cannot move.
        </Callout>
        <CompareTable
          head={["Model family", "Needs scaling?", "Why"]}
          rows={[
            ["k-NN, k-means, SVM, PCA", "Yes", "Distances or variances are unit-dependent"],
            ["Linear / logistic, neural nets", "Yes (for optimization and regularization)", "Conditioning of the loss and uneven penalties"],
            ["Decision trees, random forests, boosting", "No", "Splits depend on order only; any monotone rescaling gives the same tree"],
            ["Naive Bayes", "No", "Per-feature likelihoods, no cross-feature distances"],
          ]}
        />
        <Callout kind="pitfall" title="Fit on train, apply to test">
          Compute the mean, std, min or median from the training rows only, then apply those same numbers to validation and test data. Fitting the scaler on all
          the data lets test statistics leak into training. Inside cross-validation, refit the scaler in every fold: that is what a Pipeline does for you.
        </Callout>
        <QuickCheck
          question="You standardize all features and then train a gradient-boosted tree model. What changes?"
          options={["It trains much faster", "Accuracy improves because features are comparable", "Essentially nothing: tree splits are invariant to monotone rescaling", "The model can no longer split on that feature"]}
          answer={2}
          explanation="A split like income > 60k becomes z > c for a different c, selecting exactly the same rows. Trees are invariant to monotone transforms of a single feature."
        />
      </Section>

      <Section id="encoding" title="Encoding categorical features" eyebrow="Core">
        <p>
          One-hot makes a column per level and imposes no order, but it costs one dimension per category. Ordinal codes are compact and are right only when the
          categories truly are ordered (small, medium, large). Applied to unordered cities, they tell a linear model that Denver is three times Boston. Trees can
          cope with codes by splitting repeatedly, linear models and k-NN cannot.
        </p>
        <EncodingFigure />
        <SubHeading>High cardinality and target encoding</SubHeading>
        <p>
          With thousands of zip codes or user ids, one-hot is huge and sparse. Target encoding replaces each category with the mean of the target in that category,
          one column for any cardinality. The danger: a row&apos;s own label is inside its own category mean. For rare categories the encoding is nearly the label
          itself, the model learns to trust it, and it collapses on new data.
        </p>
        <TargetLeakFigure />
        <Callout kind="tip" title="The safe recipe">
          Compute each training row&apos;s encoding from the other folds only (out-of-fold), shrink toward the global mean with a smoothing term, such as
          <Tex>{String.raw`\tilde{\mu}_c=\frac{n_c\,\bar y_c+m\,\bar y}{n_c+m}`}</Tex>, and use the full training mean for test rows. Alternatives that avoid the issue:
          frequency encoding, hashing, or learned embeddings.
        </Callout>
      </Section>

      <Section id="transforms" title="Transforms for skewed features" eyebrow="Core">
        <p>
          Incomes, prices, counts and durations are right-skewed: a long tail drags the mean and gives a few rows enormous leverage in a linear fit. A log (or
          the Box-Cox family, which includes log at <Tex>{String.raw`\lambda=0`}</Tex>) pulls the tail in and often makes the relationship with the target
          linear. Quantile transforms go all the way and force a normal shape, at the price of discarding distances between values.
        </p>
        <Formula
          tex={String.raw`x^{(\lambda)}=\begin{cases}\dfrac{x^{\lambda}-1}{\lambda}&\lambda\neq 0\\[6pt]\ln x&\lambda=0\end{cases}`}
          label="Box-Cox (requires x > 0)"
          where={[[String.raw`\lambda`, "chosen by maximum likelihood to make the result closest to normal"]]}
        >
          Yeo-Johnson extends the idea to zero and negative values.
        </Formula>
        <TransformFigure />
        <Callout kind="note" title="Transforming the target">
          Logging the target (house prices) has the same effect on a skewed residual, but remember to invert the prediction. Exponentiating the mean of a log
          prediction estimates the median, not the mean.
        </Callout>
      </Section>

      <Section id="missing" title="Missing values" eyebrow="Core">
        <p>
          Mean imputation preserves the mean (when data are missing at random) but stacks every filled row on one value, shrinking variance and weakening
          correlations. The median is sturdier for skewed columns. A missing-indicator column keeps the information that a value was absent, which matters when the
          missingness itself is predictive (high earners skipping the income question).
        </p>
        <ImputationFigure />
        <Callout kind="intuition" title="What to try">
          Raise the fraction missing and watch the red spike grow while the std falls. Then switch on missing-not-at-random: mean imputation now has the wrong mean
          too, because the rows that are gone are the large ones. Adding the flag recovers some fit, but no simple fill repairs biased missingness.
        </Callout>
        <QuickCheck
          question="Which is the biggest side effect of mean-imputing a column with 40% of values missing?"
          options={["The column mean changes a lot (under MCAR)", "The variance is understated and correlations with other features are weakened", "The model cannot be trained", "The column becomes categorical"]}
          answer={1}
          explanation="Under missing-completely-at-random the mean is preserved, but 40% of the rows now sit at one value, so spread and relationships shrink. Model-based imputation or multiple imputation reduces this."
        />
      </Section>

      <Section id="creating" title="Creating features and putting it in a pipeline" eyebrow="Advanced">
        <p>
          <strong>Interactions and polynomials:</strong> a linear model cannot represent age times income unless you add that product; degree-2 polynomial
          features add squares and cross terms, giving curved fits at the cost of <Tex>{String.raw`O(d^2)`}</Tex> columns and strong need for scaling and
          regularization. Trees find interactions on their own. <strong>Date and time:</strong> extract hour, day of week, month, is-weekend and days since an
          event, and encode cyclic parts with sine and cosine so that 23:00 and 00:00 are close. <strong>Ratios and aggregates</strong> such as spend per visit or
          a customer&apos;s rolling 30-day count often beat raw columns, as long as they are computed using only information available at prediction time.
        </p>
        <CodeBlock
          lang="python"
          title="ColumnTransformer + Pipeline: every fit happens inside the CV fold"
          code={`import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder, PowerTransformer, TargetEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

num_skewed = ["income"]
num_plain = ["age", "tenure"]
cat_low = ["plan", "device"]
cat_high = ["zip_code"]

pre = ColumnTransformer([
    ("skewed", Pipeline([
        ("impute", SimpleImputer(strategy="median", add_indicator=True)),
        ("power", PowerTransformer(method="yeo-johnson")),
    ]), num_skewed),
    ("plain", Pipeline([
        ("impute", SimpleImputer(strategy="median")),
        ("scale", StandardScaler()),
    ]), num_plain),
    ("low", OneHotEncoder(handle_unknown="ignore"), cat_low),
    ("high", TargetEncoder(smooth="auto"), cat_high),  # cross-fitted inside fit_transform
])

model = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000))])
scores = cross_val_score(model, X, y, cv=5, scoring="roc_auc")  # no leakage across folds`}
          highlightLines={[14, 17, 22, 26]}
        />
        <Callout kind="note" title="Why a Pipeline">
          Calling <code>fit_transform</code> on the training fold and plain <code>transform</code> on the validation fold is automatic. Fitting the preprocessing
          on the full dataset before <code>cross_val_score</code> is the classic leakage bug.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Scale for distances and gradients, not for trees", body: "k-NN, SVM, k-means, PCA, linear and neural models need it; tree ensembles do not." },
            { title: "Fit every transform on train only", body: "Scalers, imputers, encoders and power transforms learn parameters. Learn them inside each CV fold via a Pipeline." },
            { title: "Choose the scaler for the data", body: "Standardize by default, min-max for bounded inputs, robust (median, IQR) when outliers are present." },
            { title: "Encode by meaning", body: "One-hot for few unordered levels, ordinal only for true order, out-of-fold smoothed target encoding or hashing for high cardinality." },
            { title: "Straighten skew, impute honestly", body: "Log, Box-Cox or Yeo-Johnson for tails; median plus a missing flag for gaps; remember mean imputation shrinks variance." },
          ]}
        />
      </Section>

      <Section id="interview" title="Interview questions">
        <InterviewQuestions
          items={[
            { level: "Easy", q: "Why does k-NN need feature scaling?", a: "It ranks neighbors by distance. A feature with a large numeric range (income in dollars) dominates the sum of squared differences and drowns out small-range features (age). Scaling gives each feature comparable influence." },
            { level: "Easy", q: "Do random forests need scaling? Why not?", a: "No. Each split compares one feature to a threshold, so any strictly increasing transform of that feature gives the same partitions. Only the threshold's numeric value changes." },
            { level: "Medium", q: "When do you prefer robust scaling to standardization?", a: "When the column has outliers or heavy tails. Mean and std are pulled by extreme values, which compresses the typical rows. Median and IQR are barely affected by them. Note that robust scaling does not remove the outlier, it only stops it from setting the scale." },
            { level: "Medium", q: "What is wrong with one-hot encoding a zip-code column, and what are the options?", a: "Thousands of sparse columns, memory cost, overfitting on rare levels, and unseen zips at test time. Options: group rare levels, frequency encoding, feature hashing, embeddings, or smoothed out-of-fold target encoding." },
            { level: "Hard", q: "Explain target leakage in naive target encoding and how to prevent it.", a: "A training row's own label is part of its category mean, so for rare categories the encoded value nearly equals the label. The model overweights it and fails on new data. Prevent it by computing each row's encoding from other folds, smoothing toward the global mean with n_c and a prior weight m, and using the full-train statistics for validation and test rows. Always nest this inside cross-validation." },
            { level: "Hard", q: "You impute missing values with the mean before splitting into train and test. What goes wrong, and what is the right way?", a: "The mean is computed using test rows, so information from the test set leaks into training and evaluation is slightly optimistic. Split first, learn the fill value on the training rows, and apply it to test, ideally with SimpleImputer inside a Pipeline. Also consider a missing-indicator column, since mean-filling hides whether a value was absent and shrinks variance." },
          ]}
        />
      </Section>
    </>
  );
}
