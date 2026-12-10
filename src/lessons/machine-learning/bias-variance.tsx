import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DartBoard, FitExplorer, ResampledFits, TradeoffCurve } from "./widgets/bias-variance";

export default function Lesson() {
  return (
    <>
      <Lead>
        A model can fail in two opposite ways: it can be too rigid to capture the pattern, or so flexible that it memorises the noise in the
        particular sample it saw. Bias and variance name those two failures, and the trade-off between them is the reason we hold out test data at all.
      </Lead>

      <Section id="two-misses" title="Two ways to miss" eyebrow="Basics">
        <p>
          Imagine retraining your model many times, each time on a fresh random training set drawn from the same world. You get many slightly
          different models and therefore many different predictions for the same input. <strong>Bias</strong> asks whether those predictions are
          centred on the truth. <strong>Variance</strong> asks how much they scatter around their own centre.
        </p>
        <DartBoard />
        <Callout kind="intuition" title="Bias is about the average, variance about the spread">
          A high-bias model is consistently wrong in the same direction, no matter which sample it sees. A high-variance model is right on average
          but any single trained copy can be far off, because it reacts strongly to whichever points it happened to see.
        </Callout>
      </Section>

      <Section id="underfit-overfit" title="Underfitting and overfitting" eyebrow="Basics">
        <p>
          Polynomial degree is a clean knob for flexibility. Degree 0 is a constant, degree 1 a line, and degree 12 can bend a dozen times. Here the
          truth is a sine wave and the data are noisy samples of it, so you can see exactly what goes right and wrong.
        </p>
        <FitExplorer />
        <p>
          <strong>Training error</strong> can only go down as flexibility grows, because a bigger model class can always imitate a smaller one.{" "}
          <strong>Test error</strong> is what we care about, and it is U-shaped: high on the left (underfitting, high bias), high on the right
          (overfitting, high variance), lowest in between.
        </p>
        <QuickCheck
          question="Training error is 0.01 and test error is 0.40. What is the most likely diagnosis?"
          options={["High bias (underfitting)", "High variance (overfitting)", "The noise level is too low", "The test set is too small to say anything"]}
          answer={1}
          explanation="A large gap between a tiny training error and a much bigger test error means the model has memorised the training sample. Under high bias, training error itself would also be high."
        />
      </Section>

      <Section id="decomposition" title="The decomposition" eyebrow="Core idea">
        <p>
          Suppose <Tex>{String.raw`y = f(x) + \varepsilon`}</Tex> with noise of variance <Tex>{String.raw`\sigma^2`}</Tex>, and{" "}
          <Tex>{String.raw`\hat f`}</Tex> is trained on a random dataset <Tex>{String.raw`D`}</Tex>. At a fixed point <Tex>x</Tex>, the expected squared
          error over both the training set and the noise splits into three non-negative pieces.
        </p>
        <Formula
          tex={String.raw`\mathbb{E}\big[(y-\hat f(x))^2\big] = \underbrace{\big(\mathbb{E}[\hat f(x)]-f(x)\big)^2}_{\text{bias}^2} + \underbrace{\mathbb{E}\big[(\hat f(x)-\mathbb{E}[\hat f(x)])^2\big]}_{\text{variance}} + \underbrace{\sigma^2}_{\text{irreducible noise}}`}
          where={[
            [String.raw`\mathbb{E}[\hat f(x)]`, "the average prediction over all possible training sets"],
            [String.raw`f(x)`, "the true underlying function"],
            [String.raw`\sigma^2`, "noise in y that no model can predict"],
          ]}
        />
        <p>
          The first figure below refits the same model on many datasets so you can literally see each term: the gap between the thick average line
          and the dashed truth is bias, and the fan of thin lines is variance.
        </p>
        <ResampledFits />
        <Callout kind="pitfall" title="Noise is not variance">
          Variance is how much <em>your model</em> changes between training sets. Irreducible noise is randomness in the target itself; even the
          perfect model has it, and no amount of tuning removes it. Test error can never drop below <Tex>{String.raw`\sigma^2`}</Tex>.
        </Callout>
      </Section>

      <Section id="tradeoff" title="The trade-off, by simulation" eyebrow="Core idea">
        <p>
          Repeat the experiment for every degree and add up the three terms. This simulation uses 150 training sets per degree and measures test error
          directly with fresh noisy targets, so the red total and the measured test MSE should agree up to simulation error.
        </p>
        <TradeoffCurve />
        <QuickCheck
          question="You collect 10x more training data from the same process. Which term shrinks the most for a flexible (high-degree) model?"
          options={["Bias²", "Variance", "Irreducible noise", "All three equally"]}
          answer={1}
          explanation="More data pins down the fit, so predictions vary less between samples. Bias is a property of the model class, and noise is a property of the world; neither shrinks with n for a fixed model."
        />
      </Section>

      <Section id="levers" title="Moving each term" eyebrow="In practice">
        <CompareTable
          head={["Lever", "Bias", "Variance", "Notes"]}
          rows={[
            ["More flexible model (deeper tree, higher degree, more features)", "down", "up", "The basic trade-off"],
            ["Regularization (ridge, lasso, weight decay, early stopping)", "slightly up", "down", "Shrinks coefficients; tune strength by cross-validation"],
            ["More training data", "unchanged", "down", "Lets you afford a more flexible model"],
            ["Bagging / random forest", "about unchanged", "down", "Averaging many decorrelated high-variance models"],
            ["Boosting", "down", "can go up", "Sequentially fits what earlier models missed"],
            ["Better features", "down", "can go up", "The only fix for bias that is not just more capacity"],
          ]}
        />
        <Callout kind="tip" title="A diagnostic you can run">
          Plot a learning curve. If training and validation error are both high and close together, you have bias: add capacity or features. If
          there is a big gap, you have variance: add data, regularize or ensemble.
        </Callout>
        <CodeBlock
          lang="python"
          title="Sweeping complexity with cross-validation"
          code={`import numpy as np
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from sklearn.linear_model import Ridge
from sklearn.model_selection import validation_curve

rng = np.random.default_rng(0)
X = rng.uniform(0, 1, (60, 1))
y = np.sin(2 * np.pi * X[:, 0]) + rng.normal(0, 0.3, 60)

model = make_pipeline(PolynomialFeatures(), StandardScaler(), Ridge(alpha=1e-3))
degrees = np.arange(1, 13)
train, val = validation_curve(
    model, X, y, param_name="polynomialfeatures__degree", param_range=degrees,
    cv=5, scoring="neg_mean_squared_error",
)
print("best degree:", degrees[(-val.mean(axis=1)).argmin()])  # min of the validation U`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Bias", body: "Error from a model class that cannot represent the truth; the average prediction is off. Causes underfitting." },
            { title: "Variance", body: "Sensitivity to the particular training sample; predictions scatter between datasets. Causes overfitting." },
            { title: "Decomposition", body: "Expected squared error = bias² + variance + irreducible noise (for squared loss)." },
            { title: "Training vs test error", body: "Training error falls monotonically with flexibility; test error is U-shaped, and the gap measures overfitting." },
            { title: "Fixes", body: "High variance: more data, regularization, bagging, simpler model. High bias: more capacity, better features, less regularization." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "What are bias and variance?", a: "Bias is the gap between a model's average prediction (over training sets) and the truth, which comes from wrong assumptions or too little capacity. Variance is how much predictions change from one training set to another." },
          { level: "Easy", q: "How can you tell overfitting from underfitting?", a: "Underfitting: training and validation error are both high. Overfitting: training error is low but validation error is much higher. A learning curve or validation curve shows which." },
          { level: "Medium", q: "State the bias-variance decomposition for squared error.", a: "E[(y - f_hat(x))²] = (E[f_hat(x)] - f(x))² + Var(f_hat(x)) + σ². The expectation is over training sets and noise; the last term is irreducible." },
          { level: "Medium", q: "How does regularization affect bias and variance?", a: "It shrinks the parameters, which makes the model less sensitive to the sample (lower variance) at the cost of a small systematic distortion (more bias). A good strength is chosen by cross-validation, and helps when the variance reduction exceeds the added bias²." },
          { level: "Medium", q: "Why do random forests reduce variance but not bias much?", a: "Each deep tree has low bias and high variance. Averaging B trees with pairwise correlation ρ gives variance ρσ² + (1-ρ)σ²/B, so decorrelating trees (bootstrap, feature subsampling) cuts variance, while the average of low-bias models stays low-bias." },
          { level: "Hard", q: "Modern deep nets interpolate the training data yet generalize. Does that break the trade-off?", a: "It breaks the simple U-shape picture: test error can fall again past the interpolation threshold (double descent), driven by implicit regularization of optimizers and architecture. The decomposition still holds, but variance need not grow monotonically with parameter count." },
        ]}
      />
    </>
  );
}
