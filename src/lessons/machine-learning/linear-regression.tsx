import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DragTheData, FitByHand, GradientDescentLab, ResidualDiagnostics } from "./widgets/linear-regression";

export default function LinearRegression() {
  return (
    <>
      <Lead>
        <p>
          Linear regression is the first model every interviewer expects you to own completely: what it optimizes, how it&apos;s solved, what its
          assumptions are and how to tell when they break. It is also the cleanest place to see ideas that power all of ML: a loss function, a
          closed-form optimum, gradient descent, and diagnostics. Let&apos;s build it by hand first.
        </p>
      </Lead>

      <Section id="the-model" title="A line, and a way to score it" eyebrow="Basics">
        <p>
          The model predicts <Tex>{String.raw`\hat y = w x + b`}</Tex>: a slope <Tex>w</Tex> and an intercept <Tex>b</Tex>. Every choice of (w, b) is a
          different line, so we need a score that says which line is best. The standard choice is the <strong>mean squared error</strong>: the average
          of the squared vertical gaps between each point and the line.
        </p>
        <Formula
          label="Mean squared error"
          tex={String.raw`\text{MSE}(w,b) = \frac{1}{n}\sum_{i=1}^{n}\big(y_i - (w x_i + b)\big)^2`}
          where={[
            [String.raw`y_i`, "the actual value of point i"],
            [String.raw`w x_i + b`, "the line's prediction for it"],
            [String.raw`y_i - \hat y_i`, "the residual (vertical error)"],
            [String.raw`n`, "number of points"],
          ]}
        />
        <p>
          &quot;Squared error&quot; is literal: draw a square on each residual and MSE is the average area. Try to find the best line yourself before
          letting the math do it.
        </p>
        <FitByHand />
        <QuickCheck
          question="One point has a residual of 4 and nine points have residuals of 1. Which contributes more to the total squared error?"
          options={["The nine small residuals (9 vs 4)", "The single big residual (16 vs 9)", "They contribute equally", "It depends on the slope"]}
          answer={1}
          explanation={
            <>
              Squared, the big miss contributes 4² = 16 while the nine small ones add up to 9 × 1² = 9. Squaring makes least squares chase large errors,
              which is exactly why it is sensitive to outliers.
            </>
          }
        />
      </Section>

      <Section id="closed-form" title="The closed-form answer" eyebrow="Core">
        <p>
          MSE is a smooth bowl in (w, b), so the minimum is where both partial derivatives are zero. Solving those two equations gives a formula you
          should be able to derive on a whiteboard:
        </p>
        <Formula
          label="Simple linear regression (one feature)"
          tex={String.raw`w^\* = \frac{\sum_i (x_i-\bar x)(y_i-\bar y)}{\sum_i (x_i-\bar x)^2} = \frac{\operatorname{Cov}(x,y)}{\operatorname{Var}(x)} = r\,\frac{s_y}{s_x}, \qquad b^\* = \bar y - w^\*\bar x`}
        >
          The second equation says the fitted line always passes through the mean point <Tex>{String.raw`(\bar x, \bar y)`}</Tex>. The slope is the
          correlation <Tex>r</Tex> rescaled from standard-deviation units into the units of y per unit of x.
        </Formula>
        <DragTheData />
        <p>
          With many features we stack the data into a matrix <Tex>X</Tex> (one row per example, a column of 1s for the intercept) and solve all
          weights at once with the <strong>normal equations</strong>:
        </p>
        <Formula
          label="Normal equations"
          tex={String.raw`\hat{\boldsymbol\beta} = (X^\top X)^{-1} X^\top \mathbf y`}
          where={[
            [String.raw`X \in \mathbb R^{n\times p}`, "design matrix"],
            [String.raw`\mathbf y \in \mathbb R^{n}`, "targets"],
          ]}
        >
          Geometrically, <Tex>{String.raw`X\hat{\boldsymbol\beta}`}</Tex> is the projection of <Tex>{String.raw`\mathbf y`}</Tex> onto the column space of{" "}
          <Tex>X</Tex>, and the residual vector is perpendicular to every column. Solving costs <Tex>{String.raw`O(np^2 + p^3)`}</Tex>, which is why huge{" "}
          <Tex>p</Tex> pushes us to gradient methods.
        </Formula>
        <CodeBlock
          title="Three ways to fit the same model"
          code={`import numpy as np
from sklearn.linear_model import LinearRegression

X1 = np.c_[np.ones(len(x)), x]          # add intercept column
beta = np.linalg.solve(X1.T @ X1, X1.T @ y)   # normal equations
beta = np.linalg.lstsq(X1, y, rcond=None)[0]  # QR/SVD: numerically safer

model = LinearRegression().fit(x.reshape(-1, 1), y)
model.coef_, model.intercept_`}
          highlightLines={[5]}
        />
        <Callout kind="tip">
          <p>
            Say &quot;I&apos;d solve it with QR or SVD (<code>lstsq</code>) rather than inverting <Tex>{String.raw`X^\top X`}</Tex> directly.&quot;
            Explicit inversion squares the condition number, so near-duplicate features (multicollinearity) blow up the numerical error.
          </p>
        </Callout>
      </Section>

      <Section id="gradient-descent" title="Or: walk downhill" eyebrow="Core">
        <p>
          The same optimum can be found iteratively. Gradient descent repeatedly nudges the parameters against the gradient of the loss. For MSE the
          gradient is just the average residual, weighted by x for the slope:
        </p>
        <Formula
          label="Gradient of MSE and the update rule"
          tex={String.raw`\frac{\partial\,\text{MSE}}{\partial w} = -\frac{2}{n}\sum_i x_i\,(y_i-\hat y_i),\quad \frac{\partial\,\text{MSE}}{\partial b} = -\frac{2}{n}\sum_i (y_i-\hat y_i),\qquad \theta \leftarrow \theta - \eta\,\nabla_\theta \text{MSE}`}
        />
        <GradientDescentLab />
        <p>
          The narrow, tilted valley is caused by x not being centered and scaled: w and b are coupled. <strong>Standardizing features</strong> turns
          the ellipses into circles, so the gradient points straight at the minimum and a larger learning rate becomes safe. That is the real reason
          we scale features before gradient-based training.
        </p>
        <CompareTable
          head={["", "Normal equations", "Gradient descent"]}
          rows={[
            ["Result", "Exact optimum in one shot", "Approaches the optimum iteratively"],
            ["Cost", "O(np² + p³)", "O(np) per epoch"],
            ["Hyperparameters", "None", "Learning rate, iterations"],
            ["Feature scaling", "Not needed", "Strongly recommended"],
            ["Best when", "p up to a few thousand", "Huge n or p, streaming data, other losses"],
          ]}
        />
      </Section>

      <Section id="assumptions" title="Assumptions and diagnostics" eyebrow="Advanced">
        <p>
          Least squares will happily draw a line through anything. Whether that line (and its p-values) can be trusted depends on the classic
          assumptions, remembered as <strong>LINE</strong>:
        </p>
        <ul>
          <li>
            <strong>L</strong>inearity: E[y | x] really is linear in the features (after any transformations you chose).
          </li>
          <li>
            <strong>I</strong>ndependence: errors are independent (violated by time series and repeated measures).
          </li>
          <li>
            <strong>N</strong>ormality of errors: needed for exact small-sample t-tests and intervals, not for the estimates themselves.
          </li>
          <li>
            <strong>E</strong>qual variance (homoscedasticity): the error spread doesn&apos;t change with x.
          </li>
        </ul>
        <p>
          Add &quot;no perfect multicollinearity&quot; for multiple regression. Most violations show up immediately in a residual plot:
        </p>
        <ResidualDiagnostics />
        <SubHeading>R² and its traps</SubHeading>
        <Formula
          label="Coefficient of determination"
          tex={String.raw`R^2 = 1-\frac{\sum_i (y_i-\hat y_i)^2}{\sum_i (y_i-\bar y)^2},\qquad R^2_{\text{adj}} = 1-(1-R^2)\frac{n-1}{n-p-1}`}
        >
          R² is the fraction of variance in y explained by the model. It never decreases when you add a feature (even pure noise), so compare models
          with adjusted R², a validation set or cross-validation.
        </Formula>
        <Callout kind="pitfall">
          <p>
            A coefficient is the expected change in y for a one-unit change in that feature <em>holding the others fixed</em>. With correlated features
            that &quot;holding fixed&quot; rarely happens in the data, so individual coefficients can flip sign and have huge standard errors even when
            predictions are fine. Check the variance inflation factor (VIF) before interpreting them.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Objective", body: "Minimize mean squared error. Equivalent to maximum likelihood when errors are Gaussian." },
            { title: "Closed form", body: "β̂ = (XᵀX)⁻¹Xᵀy; in 1D, w = Cov(x,y)/Var(x) and the line passes through (x̄, ȳ)." },
            { title: "Gradient descent", body: "Same optimum, iteratively. Scale features; too large a learning rate diverges." },
            { title: "Outliers", body: "Squared loss is pulled by big residuals, especially high-leverage points. Use Huber/MAE for robustness." },
            { title: "Diagnostics", body: "Residuals vs fitted: curve → nonlinearity, funnel → heteroscedasticity, isolated → outlier." },
            { title: "R²", body: "Variance explained; always rises with more features. Use adjusted R² or held-out error." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why do we minimize squared error rather than absolute error?",
            a: (
              <>
                <p>
                  Squared error is smooth and convex with a closed-form solution, and it equals maximum likelihood under Gaussian noise. It also yields
                  the conditional <em>mean</em>. Absolute error (MAE) yields the conditional <em>median</em>, is more robust to outliers, but is not
                  differentiable at zero and has no closed form (it&apos;s solved with linear programming or subgradients).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How do you interpret a coefficient of 3.2 on 'years of experience' in a salary model (salary in $1000s)?",
            a: (
              <p>
                Holding all other features fixed, each additional year of experience is associated with $3,200 higher expected salary. It is an
                association, not a causal effect, unless the data come from an experiment or you have controlled for all confounders.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What happens if two features are perfectly collinear?",
            a: (
              <p>
                <Tex>{String.raw`X^\top X`}</Tex> becomes singular, so there is no unique solution: infinitely many coefficient combinations give the same
                predictions. With near-collinearity the solution exists but the coefficients have huge variance and unstable signs. Fixes: drop or
                combine features, use PCA, or add ridge (L2) regularization, which makes <Tex>{String.raw`X^\top X + \lambda I`}</Tex> invertible.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your R² is 0.92 on training data and 0.41 on test data. What's going on and what do you do?",
            a: (
              <p>
                Overfitting: the model (probably many features or polynomial terms relative to n) fits noise. Reduce complexity, add regularization
                (ridge/lasso), get more data, use cross-validation for feature selection, and check for leakage that could inflate training fit.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the slope of simple linear regression.",
            a: (
              <p>
                Set the partial derivatives of <Tex>{String.raw`\sum (y_i - w x_i - b)^2`}</Tex> to zero. From <Tex>{String.raw`\partial/\partial b`}</Tex>:{" "}
                <Tex>{String.raw`b = \bar y - w \bar x`}</Tex>. Substitute into <Tex>{String.raw`\partial/\partial w`}</Tex> and simplify to{" "}
                <Tex>{String.raw`w = \sum (x_i-\bar x)(y_i-\bar y) / \sum (x_i-\bar x)^2`}</Tex>, i.e. Cov(x, y) / Var(x).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Residuals fan out as predictions grow. Are the coefficients biased? What do you do?",
            a: (
              <p>
                That&apos;s heteroscedasticity. OLS coefficients remain unbiased and consistent, but they are no longer the most efficient and the usual
                standard errors are wrong, so p-values and intervals can&apos;t be trusted. Use heteroscedasticity-robust (Huber–White) standard errors,
                weighted least squares, or transform the target (log y often stabilizes multiplicative noise).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Show that least squares is maximum likelihood under Gaussian noise.",
            a: (
              <p>
                If <Tex>{String.raw`y_i = w x_i + b + \varepsilon_i`}</Tex> with <Tex>{String.raw`\varepsilon_i \sim \mathcal N(0, \sigma^2)`}</Tex> i.i.d.,
                the log-likelihood is <Tex>{String.raw`-\frac{n}{2}\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum (y_i - w x_i - b)^2`}</Tex>. The first
                term doesn&apos;t depend on (w, b), so maximizing it is exactly minimizing the sum of squared residuals. Laplace noise gives MAE instead.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
