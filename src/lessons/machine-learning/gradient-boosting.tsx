import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BoostingStepper, LearningRateTradeoff, NegativeGradient, OverfitCurve } from "./widgets/gradient-boosting";

export default function Lesson() {
  return (
    <>
      <Lead>
        Gradient boosting builds a model as a sum of many small, weak trees. Each new tree is trained not on the original target but on what the
        ensemble still gets wrong, and its output is added with a small step size. It is the engine behind XGBoost, LightGBM and CatBoost, the
        usual winners on tabular data.
      </Lead>

      <Section id="additive" title="An additive model built from residuals" eyebrow="Basics">
        <p>
          Start with a constant prediction (the mean of the target for squared error). Compute the residual <Tex>{String.raw`r_i = y_i - F(x_i)`}</Tex> of
          every training point, fit a shallow tree <Tex>{String.raw`h_m`}</Tex> to those residuals, and add a fraction of it to the model. Repeat. Step through it below
          and watch the red residuals shrink and lose their structure.
        </p>
        <Formula
          tex={String.raw`F_m(x) = F_{m-1}(x) + \eta\, h_m(x)`}
          label="Additive update"
          where={[
            [String.raw`F_0`, "initial constant, e.g. mean(y)"],
            [String.raw`h_m`, "weak learner (shallow tree) fitted to the current residuals"],
            [String.raw`\eta`, "learning rate (shrinkage), typically 0.01 to 0.3"],
          ]}
        />
        <BoostingStepper />
        <Callout kind="intuition" title="Why shallow trees?">
          Boosting reduces bias: each tree only needs to capture a bit of the remaining error. Deep trees would overfit the residuals in a single step, so depth
          2 to 8 (often stumps to depth 6) is the norm. Compare with random forests, which use deep trees and reduce variance by averaging.
        </Callout>
        <QuickCheck
          question="With a learning rate of 0.1, roughly how does the ensemble compare with η = 1 after the same number of trees?"
          options={["It has moved further toward the target", "It has moved about a tenth as far per tree, so it needs more trees", "It is identical, since the trees are the same", "It is always more overfit"]}
          answer={1}
          explanation="Each tree contributes only η of its prediction, so the ensemble moves in smaller steps. You compensate with more trees, and the smaller steps usually generalize better."
        />
      </Section>

      <Section id="overfitting" title="When to stop adding trees" eyebrow="Core">
        <p>
          Training error decreases with every tree, by construction. Validation error does not: once the remaining residual is mostly noise, new trees fit
          that noise. Raise the depth or the learning rate in the figure and watch the validation curve turn upward sooner and more sharply. The standard
          remedy is early stopping: monitor a validation set and keep the number of trees that minimizes it.
        </p>
        <OverfitCurve />
        <Callout kind="pitfall" title="Tune on validation, report on test">
          The early-stopping point is selected using the validation set, so its error is slightly optimistic. Keep a separate test set (or use nested
          cross-validation) for the final number.
        </Callout>
      </Section>

      <Section id="shrinkage" title="Learning rate versus number of trees" eyebrow="Core">
        <p>
          <Tex>{String.raw`\eta`}</Tex> and <Tex>{String.raw`M`}</Tex> (number of trees) trade off directly. Small steps need many more trees to reach the same
          fit, but they average over more diverse trees and tend to reach a lower validation error. The practical recipe: fix a small learning rate such as
          0.05, give the model a large tree budget, and let early stopping find M.
        </p>
        <LearningRateTradeoff />
      </Section>

      <Section id="gradient" title="Why it is called gradient boosting" eyebrow="Advanced">
        <p>
          Think of the predictions <Tex>{String.raw`F(x_i)`}</Tex> as free parameters and the loss <Tex>{String.raw`\sum_i L(y_i, F(x_i))`}</Tex> as the function to
          minimize. Gradient descent would move each prediction along the negative gradient. A tree cannot move every point freely, so we fit it to the
          negative gradients (the pseudo-residuals) and take a step in that function space.
        </p>
        <Formula
          tex={String.raw`r_{im} = -\left.\frac{\partial L(y_i, F(x_i))}{\partial F(x_i)}\right|_{F=F_{m-1}}`}
          label="Pseudo-residual"
        >
          For squared error <Tex>{String.raw`L = \tfrac12 (y - F)^2`}</Tex> this is exactly <Tex>{String.raw`y - F`}</Tex>, so the picture of fitting residuals is the
          special case. Any differentiable loss plugs in the same way: log loss gives <Tex>{String.raw`y - p`}</Tex>, absolute error gives the sign of the error.
        </Formula>
        <NegativeGradient />
        <Callout kind="note" title="Leaf values">
          After fitting the tree structure to the pseudo-residuals, implementations re-estimate each leaf value to minimize the true loss (a line search or,
          in XGBoost, a Newton step using the second derivative). XGBoost therefore uses both gradient and Hessian per point.
        </Callout>
        <QuickCheck
          question="For binary classification with log loss, what are the pseudo-residuals at each step?"
          options={["y - F where F is a raw score", "y - p, with p the current predicted probability", "The sign of y - p", "p(1 - p)"]}
          answer={1}
          explanation="With F the log-odds and p = sigmoid(F), the negative gradient of log loss with respect to F is y - p. The trees fit these, and F is updated in log-odds space."
        />
      </Section>

      <Section id="practice" title="Hyperparameters and comparisons" eyebrow="Practice">
        <CompareTable
          caption="The knobs that matter most, with common names in XGBoost / LightGBM."
          head={["Role", "XGBoost", "LightGBM", "Effect"]}
          rows={[
            ["Step size", "learning_rate (eta)", "learning_rate", "Smaller is safer, needs more trees"],
            ["Number of trees", "n_estimators", "n_estimators", "Set high, use early stopping"],
            ["Tree complexity", "max_depth", "num_leaves, max_depth", "Main bias/variance control"],
            ["Row subsampling", "subsample", "bagging_fraction", "Stochastic boosting, less variance"],
            ["Column subsampling", "colsample_bytree", "feature_fraction", "Decorrelates trees"],
            ["Regularization", "lambda, alpha, gamma", "lambda_l2, lambda_l1, min_gain_to_split", "Penalize leaf weights and weak splits"],
            ["Leaf size", "min_child_weight", "min_data_in_leaf", "Prevents tiny noisy leaves"],
          ]}
        />
        <CompareTable
          caption="Bagging (random forest) versus boosting."
          head={["", "Bagging / random forest", "Gradient boosting"]}
          rows={[
            ["Training", "Independent trees, in parallel", "Sequential, each depends on the last"],
            ["Tree depth", "Deep, low bias, high variance", "Shallow, high bias, low variance"],
            ["Main effect", "Reduces variance", "Reduces bias (then variance via shrinkage)"],
            ["Overfits with more trees?", "No, plateaus", "Yes, needs early stopping"],
            ["Sensitivity to tuning", "Low", "High"],
            ["Noisy labels", "Robust", "Can chase noise and outliers"],
          ]}
        />
        <p>
          XGBoost adds second-order optimization and an explicit penalty on leaf weights and tree size. LightGBM grows trees leaf-wise (best leaf first) and bins
          features into histograms for speed. CatBoost uses ordered boosting and native handling of categorical features.
        </p>
        <CodeBlock
          lang="python"
          title="Gradient boosting with early stopping"
          code={`from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import train_test_split
import xgboost as xgb

X_tr, X_val, y_tr, y_val = train_test_split(X, y, test_size=0.2, random_state=0)

# scikit-learn: stop when validation score stops improving for 10 rounds
gbr = GradientBoostingRegressor(
    n_estimators=1000, learning_rate=0.05, max_depth=3,
    subsample=0.8, validation_fraction=0.2, n_iter_no_change=10, random_state=0,
).fit(X_tr, y_tr)
print(gbr.n_estimators_)  # trees actually used

# XGBoost
model = xgb.XGBRegressor(
    n_estimators=2000, learning_rate=0.05, max_depth=4,
    subsample=0.8, colsample_bytree=0.8, reg_lambda=1.0,
    early_stopping_rounds=50, eval_metric="rmse",
)
model.fit(X_tr, y_tr, eval_set=[(X_val, y_val)], verbose=False)
print(model.best_iteration)`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Additive model", body: "F_m = F_{m-1} + η h_m. Each tree is fitted to the pseudo-residuals of the current ensemble." },
            { title: "Gradient view", body: "Pseudo-residuals are negative gradients of the loss. For squared error that is y - F; for log loss, y - p." },
            { title: "Shallow trees, shrinkage", body: "Weak learners reduce bias; a small η slows each step and improves generalization." },
            { title: "Early stopping", body: "Training error always falls; choose the tree count at the validation minimum." },
            { title: "Versus random forest", body: "Boosting is sequential and bias-reducing; forests are parallel and variance-reducing. Boosting needs more tuning but is usually more accurate." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "How does gradient boosting differ from a random forest?", a: "A random forest averages many deep, independently trained trees to reduce variance. Gradient boosting trains shallow trees sequentially, each fitted to the errors of the ensemble so far, to reduce bias. Boosting can overfit as trees are added; forests plateau." },
          { level: "Easy", q: "What does the learning rate do?", a: "It scales each tree's contribution. Smaller values make progress more gradual, which regularizes the model and generally improves generalization, but requires more trees and longer training." },
          { level: "Medium", q: "Why do we say we fit the negative gradient?", a: "Treating predictions as parameters, the steepest descent direction of the loss is the negative gradient with respect to F. The tree approximates this direction using features. For squared loss it equals the residual y - F." },
          { level: "Medium", q: "How do you choose the number of trees?", a: "Use a small learning rate, a generous maximum number of trees, and early stopping on a validation set or cross-validation. Then report performance on an untouched test set." },
          { level: "Hard", q: "What does XGBoost add beyond plain gradient boosting?", a: "A second-order Taylor approximation of the loss (gradient and Hessian), an explicit regularization term on the number of leaves and leaf weights (lambda, gamma), shrinkage, row and column subsampling, sparsity-aware splits and efficient parallel split finding." },
          { level: "Hard", q: "Your boosted model has low training error but high validation error. What do you try?", a: "Lower the learning rate, reduce depth or num_leaves, raise min_child_weight or min_data_in_leaf, add subsample and colsample, increase lambda/alpha, and use early stopping. Also check for target leakage and noisy or duplicated rows, and consider a robust loss if outliers dominate." },
        ]}
      />
    </>
  );
}
