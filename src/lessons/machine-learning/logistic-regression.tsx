import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { LogRegTrainer, OddsExplorer, SigmoidLoss, WhyNotMSE } from "./widgets/logistic-regression";

export default function LogisticRegression() {
  return (
    <>
      <Lead>
        <p>
          Logistic regression is the default baseline for classification and a favorite &quot;explain it from scratch&quot; question. In one model
          you meet a probability link (the sigmoid), a likelihood-based loss (log loss), a linear decision boundary, and coefficients with a precise
          meaning (log-odds). Train one live below, break it with a confident mistake, and learn to read its coefficients like a statistician.
        </p>
      </Lead>

      <Section id="sigmoid" title="From a score to a probability" eyebrow="Basics">
        <p>
          Start exactly like linear regression: a weighted sum of features, the <strong>logit</strong>{" "}
          <Tex>{String.raw`z = \mathbf w^\top \mathbf x + b`}</Tex>. It can be any real number, so squash it into (0, 1) with the sigmoid and read
          the result as the probability of the positive class:
        </p>
        <Formula
          label="The sigmoid (logistic) function"
          tex={String.raw`p = P(y = 1 \mid \mathbf x) = \sigma(z) = \frac{1}{1 + e^{-z}}, \qquad \sigma(0) = \tfrac12,\quad \sigma(-z) = 1 - \sigma(z),\quad \sigma'(z) = \sigma(z)\big(1 - \sigma(z)\big)`}
        >
          Large positive z gives p near 1, large negative z gives p near 0. The slope is steepest at z = 0, where it equals 1/4, so near the boundary
          a one-unit change in feature j moves p by at most <Tex>{String.raw`w_j/4`}</Tex> (the &quot;divide by 4&quot; rule).
        </Formula>
        <p>
          To score a set of probabilities we use the <strong>log loss</strong> (binary cross-entropy): the average of −log of the probability the
          model assigned to what actually happened.
        </p>
        <Formula
          label="Log loss"
          tex={String.raw`\mathcal L(\mathbf w, b) = -\frac{1}{n}\sum_{i=1}^{n}\Big[y_i \log p_i + (1 - y_i)\log(1 - p_i)\Big]`}
          where={[
            [String.raw`y_i \in \{0,1\}`, "true label"],
            [String.raw`p_i = \sigma(\mathbf w^\top\mathbf x_i + b)`, "predicted P(y = 1)"],
          ]}
        >
          Only one of the two terms is active per example: −log p for positives, −log(1 − p) for negatives. A perfect, confident prediction costs 0;
          a confident wrong one costs a lot, without bound.
        </Formula>
        <SigmoidLoss />
        <QuickCheck
          question="A positive example (y = 1) gets predicted probability p = 0.01. Another gets p = 0.4. Roughly how do their log losses compare?"
          options={["0.99 vs 0.6: about 1.7× apart", "4.6 vs 0.92: about 5× apart", "Both about 1, since both are misclassified", "Infinite vs 0.92"]}
          answer={1}
          explanation={
            <>
              −ln 0.01 ≈ 4.61 and −ln 0.4 ≈ 0.92. Both are misclassified at a 0.5 threshold, but the confident mistake costs five times more. That
              asymmetry is what makes log loss reward calibrated, honest probabilities.
            </>
          }
        />
      </Section>

      <Section id="training" title="Training by maximum likelihood" eyebrow="Core">
        <p>
          Treat each label as a coin flip with probability <Tex>{String.raw`p_i`}</Tex>. The likelihood of the data is{" "}
          <Tex>{String.raw`\prod_i p_i^{y_i}(1-p_i)^{1-y_i}`}</Tex>; take the negative log and divide by n and you get exactly the log loss. So
          minimizing log loss <em>is</em> maximum likelihood estimation. Its gradient has a beautifully simple form:
        </p>
        <Formula
          label="Gradient of the log loss"
          tex={String.raw`\frac{\partial \mathcal L}{\partial z_i} = \frac{1}{n}(p_i - y_i) \quad\Longrightarrow\quad \nabla_{\mathbf w}\mathcal L = \frac{1}{n}\sum_{i}(p_i - y_i)\,\mathbf x_i, \qquad \frac{\partial \mathcal L}{\partial b} = \frac{1}{n}\sum_i (p_i - y_i)`}
        >
          The same &quot;error times input&quot; shape as linear regression, with the error measured in probability. The σ′ = p(1 − p) from the chain
          rule cancels against the derivative of the log, which is no accident: log loss is the natural pairing for the sigmoid.
        </Formula>
        <p>
          There is no closed-form solution, but the loss is <strong>convex</strong> in (w, b), so gradient descent, Newton&apos;s method (IRLS) or
          L-BFGS all reach the global optimum.
        </p>
        <LogRegTrainer />
        <Callout kind="pitfall">
          <p>
            On linearly separable data the unregularized MLE doesn&apos;t exist: scaling w up always lowers the loss, so the weights run off to
            infinity and every probability becomes 0 or 1. That&apos;s why scikit-learn regularizes by default (<code>C=1.0</code>, an L2 penalty
            with strength 1/C). Small C means strong regularization.
          </p>
        </Callout>
        <SubHeading>The boundary vs the threshold</SubHeading>
        <p>
          The model predicts class 1 when p ≥ t. Since σ is monotonic, that is the same as{" "}
          <Tex>{String.raw`\mathbf w^\top \mathbf x + b \ge \log\frac{t}{1-t}`}</Tex>: a <strong>hyperplane</strong>. Logistic regression is a linear
          classifier, and changing t only slides that hyperplane parallel to itself. The threshold is a business decision made after training (see{" "}
          <Link href="/machine-learning/classification-metrics">classification metrics</Link>); curved boundaries need new features such as x², x₁x₂,
          or a different model.
        </p>
        <CodeBlock
          title="scikit-learn"
          code={`from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

clf = make_pipeline(StandardScaler(), LogisticRegression(C=1.0))  # L2, lbfgs
clf.fit(X_train, y_train)

proba = clf.predict_proba(X_test)[:, 1]     # P(y = 1 | x)
y_hat = (proba >= 0.3).astype(int)          # custom threshold, not 0.5
coef = clf[-1].coef_[0]                     # log-odds per 1 SD of each feature`}
          highlightLines={[8, 9]}
        />
      </Section>

      <Section id="odds" title="Reading the coefficients: odds and log-odds" eyebrow="Core">
        <p>
          Invert the sigmoid and the model is linear again, not in p but in the <strong>log-odds</strong>:
        </p>
        <Formula
          label="The logit link"
          tex={String.raw`\log\frac{p}{1-p} = b + w_1 x_1 + \dots + w_d x_d \qquad\Longrightarrow\qquad \frac{\text{odds}(x_j + 1)}{\text{odds}(x_j)} = e^{w_j}`}
          where={[
            [String.raw`p/(1-p)`, "odds: 0.75 probability = 3 : 1 odds"],
            [String.raw`e^{w_j}`, "odds ratio for a one-unit increase in feature j, others held fixed"],
          ]}
        >
          Adding 1 to x<sub>j</sub> adds w<sub>j</sub> to the log-odds and multiplies the odds by e<sup>w<sub>j</sub></sup>. The effect on the
          probability itself is not constant: it depends on where on the sigmoid you start.
        </Formula>
        <OddsExplorer />
        <QuickCheck
          question="In a churn model, the binary feature 'filed a complaint' has coefficient 0.7. What does that mean?"
          options={[
            "Complaining raises churn probability by 0.7",
            "Complaining raises churn probability by 70%",
            "Complaining multiplies the odds of churn by about 2, other features fixed",
            "Complaining customers churn 0.7 times as often",
          ]}
          answer={2}
          explanation={
            <>
              Coefficients live on the log-odds scale: e<sup>0.7</sup> ≈ 2.01, so the odds of churn roughly double, holding the other features
              fixed. How much the probability moves depends on the baseline: from 10% to about 18%, or from 50% to about 67%.
            </>
          }
        />
        <Callout kind="tip">
          <p>
            Compare coefficient sizes only after standardizing features; otherwise they reflect units, not importance. With correlated features, as
            in linear regression, individual coefficients can be unstable even when predictions are good.
          </p>
        </Callout>
      </Section>

      <Section id="why-not-mse" title="Why log loss and not squared error?" eyebrow="Advanced">
        <p>
          Nothing stops you from minimizing <Tex>{String.raw`(y - \sigma(z))^2`}</Tex>, and interviewers love asking why you shouldn&apos;t:
        </p>
        <WhyNotMSE />
        <ul>
          <li>
            <strong>Vanishing gradients</strong>: the MSE gradient carries a factor <Tex>{String.raw`\sigma(z)(1-\sigma(z))`}</Tex>, which is
            nearly 0 exactly when the model is confidently wrong. Log loss cancels it, leaving <Tex>{String.raw`p - y`}</Tex>.
          </li>
          <li>
            <strong>Convexity</strong>: log loss is convex in (w, b); squared error composed with a sigmoid is not, so optimizers can stall on
            plateaus.
          </li>
          <li>
            <strong>Statistics</strong>: log loss is the negative log-likelihood of a Bernoulli model, and it is a strictly proper scoring rule, so
            it is minimized by reporting the true probability. That is why logistic regression tends to be well calibrated.
          </li>
        </ul>
      </Section>

      <Section id="multiclass" title="More than two classes: softmax" eyebrow="Advanced">
        <p>
          With K classes, learn one weight vector per class and turn the K scores into a probability distribution with the softmax:
        </p>
        <Formula
          label="Multinomial logistic regression"
          tex={String.raw`P(y = k \mid \mathbf x) = \frac{e^{\mathbf w_k^\top \mathbf x + b_k}}{\sum_{j=1}^{K} e^{\mathbf w_j^\top \mathbf x + b_j}}, \qquad \mathcal L = -\frac1n\sum_i \log P(y = y_i \mid \mathbf x_i)`}
        >
          With K = 2 this reduces to the sigmoid of the score difference, so binary logistic regression is a special case. Adding the same constant
          to every score changes nothing, which is why one class&apos;s weights can be fixed at zero.
        </Formula>
        <CompareTable
          head={["", "Multinomial (softmax)", "One-vs-rest (OvR)"]}
          rows={[
            ["Models fitted", "One joint model, K weight vectors", "K separate binary models"],
            ["Probabilities", "Sum to 1 by construction", "Must be renormalized; can be poorly calibrated"],
            ["scikit-learn", "Default for the lbfgs solver", "OneVsRestClassifier(LogisticRegression())"],
            ["Use when", "Classes are mutually exclusive", "Multi-label problems, or very many classes"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Model", body: "p = σ(wᵀx + b). Linear in the log-odds; the decision boundary is a hyperplane." },
            { title: "Loss", body: "Log loss = negative Bernoulli log-likelihood. Convex; confident mistakes cost without bound." },
            { title: "Gradient", body: "∇ = (1/n) Σ (pᵢ − yᵢ) xᵢ. No closed form; GD, Newton/IRLS or L-BFGS find the global optimum." },
            { title: "Coefficients", body: "+1 in xⱼ adds wⱼ to the log-odds, multiplies the odds by e^wⱼ. Δp is at most wⱼ/4." },
            { title: "Threshold", body: "0.5 is a default, not a law. Moving t slides the boundary in parallel; pick it from costs." },
            { title: "Regularize", body: "Separable data sends ‖w‖ → ∞. sklearn's C is the inverse L2 strength (default 1.0)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is it called logistic 'regression' if it's used for classification?",
            a: (
              <p>
                It is a regression model for the <em>probability</em> (more precisely the log-odds) of the positive class: a generalized linear model
                with a Bernoulli outcome and a logit link. It becomes a classifier only when you apply a threshold to that probability.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "How do you interpret a coefficient of −0.4 on 'account age in years'?",
            a: (
              <p>
                Each extra year of account age, holding other features fixed, lowers the log-odds by 0.4, i.e. multiplies the odds of the positive
                outcome by e<sup>−0.4</sup> ≈ 0.67 (a 33% drop in odds). The change in probability depends on the starting probability; near p = 0.5
                it is at most about 0.4/4 = 0.1 per year.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the gradient of the log loss for one example.",
            a: (
              <p>
                With <Tex>{String.raw`\ell = -[y\log p + (1-y)\log(1-p)]`}</Tex> and <Tex>{String.raw`p = \sigma(z)`}</Tex>,{" "}
                <Tex>{String.raw`\partial \ell/\partial p = -y/p + (1-y)/(1-p)`}</Tex> and <Tex>{String.raw`\partial p/\partial z = p(1-p)`}</Tex>. The
                product simplifies to <Tex>{String.raw`-y(1-p) + (1-y)p = p - y`}</Tex>. Since <Tex>{String.raw`z = \mathbf w^\top\mathbf x + b`}</Tex>,{" "}
                <Tex>{String.raw`\nabla_{\mathbf w}\ell = (p - y)\mathbf x`}</Tex> and <Tex>{String.raw`\partial\ell/\partial b = p - y`}</Tex>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is logistic regression's decision boundary linear? How would you model a curved boundary?",
            a: (
              <p>
                Yes: p ≥ t is equivalent to <Tex>{String.raw`\mathbf w^\top\mathbf x + b \ge \log(t/(1-t))`}</Tex>, a hyperplane in feature space.
                For curved boundaries, make the features non-linear (polynomials, interactions, splines, binned or log-transformed features), use a
                kernel method, or switch to trees or neural networks. The model stays linear in its inputs, so the boundary is linear in the
                engineered feature space but curved in the original one.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What happens when the classes are perfectly separable?",
            a: (
              <p>
                The likelihood keeps increasing as ‖w‖ grows along the separating direction, so the maximum likelihood estimate doesn&apos;t exist:
                coefficients diverge, standard errors explode, and probabilities collapse to 0/1. Fixes: L2 or L1 regularization (the default in
                scikit-learn), Firth&apos;s penalized likelihood in statistics, or early stopping.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why not train logistic regression with mean squared error?",
            a: (
              <p>
                Three reasons. The MSE gradient w.r.t. z is <Tex>{String.raw`-2(y-p)\,p(1-p)`}</Tex>, which vanishes when the model is confidently
                wrong (p ≈ 0 for a positive), so learning stalls exactly where it is needed; the log-loss gradient is p − y. MSE composed with a
                sigmoid is non-convex in w, so there can be plateaus and poor stationary points, while log loss is convex. And log loss is the
                Bernoulli negative log-likelihood and a strictly proper scoring rule, which gives calibrated probabilities and valid inference.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Your positive class is 2% of the data. How do you train and use logistic regression?",
            a: (
              <p>
                Keep the model, change the decision and the evaluation. Use <code>class_weight=&quot;balanced&quot;</code> (or resample inside CV
                folds) if you need the boundary to pay attention to positives, but remember this inflates predicted probabilities; recalibrate if you
                need true probabilities. Choose the threshold from costs or a target recall, not 0.5. Evaluate with PR-AUC, precision/recall at the
                chosen threshold and calibration plots instead of accuracy, using stratified splits.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
