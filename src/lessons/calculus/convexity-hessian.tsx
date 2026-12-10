import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ChordTest, CriticalPointClassifier, IllConditioning, QuadraticExplorer } from "./widgets/convexity-hessian";

export default function Lesson() {
  return (
    <>
      <Lead>
        The gradient tells you which way is downhill; the Hessian tells you how the slope itself bends. That curvature is what separates a
        problem you can solve reliably (convex: any minimum you find is the minimum) from one where you can only hope (neural nets), and it
        explains why gradient descent crawls on some problems and flies on others.
      </Lead>

      <Section id="convex" title="What convex means" eyebrow="Basics">
        <p>
          A function is <strong>convex</strong> if the chord between any two points on its graph lies on or above the graph. Algebraically,
          for every <Tex>{String.raw`x, y`}</Tex> and every <Tex>{String.raw`t \in [0,1]`}</Tex>:
        </p>
        <Formula
          tex={String.raw`f\big(tx + (1-t)y\big) \;\le\; t\,f(x) + (1-t)\,f(y)`}
          label="Convexity (chord definition)"
          where={[
            ["t", "how far along the chord you are (0 at y, 1 at x)"],
            [String.raw`tx+(1-t)y`, "a point between x and y"],
          ]}
        />
        <p>
          For a twice-differentiable function in 1D this is the same as <Tex>{String.raw`f''(x) \ge 0`}</Tex> everywhere. Try it: drag the
          points on each curve and watch the shaded violations appear exactly where <Tex>{String.raw`f''`}</Tex> goes negative.
        </p>
        <ChordTest />
        <Callout kind="pitfall" title="Three traps in that picker">
          <Tex>{String.raw`|x|`}</Tex> is convex but has no second derivative at 0 (a kink is fine). <Tex>{String.raw`x^4`}</Tex> is strictly
          convex even though <Tex>{String.raw`f''(0)=0`}</Tex>. <Tex>{String.raw`x^3`}</Tex> and <Tex>{String.raw`\sin x`}</Tex> are convex only on
          pieces (<Tex>{String.raw`x\ge 0`}</Tex>, and <Tex>{String.raw`[\pi, 2\pi]`}</Tex>), so any claim of convexity needs a domain.
        </Callout>
        <QuickCheck
          question={<>A function has <Tex>{String.raw`f'(x_0)=0`}</Tex> at some point and is convex on all of <Tex>{String.raw`\mathbb{R}`}</Tex>. What can you conclude?</>}
          options={[
            "x0 is a local minimum, but there might be a lower one elsewhere",
            "x0 is a global minimum",
            "x0 might be a saddle point",
            "Nothing, you also need f'' > 0 at x0",
          ]}
          answer={1}
          explanation="For convex f, the tangent line at x0 lies below the whole graph: f(y) >= f(x0) + f'(x0)(y - x0) = f(x0). So a zero gradient is a global minimum. f'' > 0 is not required (x^4 at 0)."
        />
      </Section>

      <Section id="hessian" title="The Hessian: curvature in every direction" eyebrow="Core">
        <p>
          With several variables, curvature depends on direction. The <strong>Hessian</strong> collects all second partial derivatives, and
          the curvature of <Tex>{String.raw`f`}</Tex> along a unit direction <Tex>{String.raw`v`}</Tex> is <Tex>{String.raw`v^\top H v`}</Tex>.
        </p>
        <Formula
          tex={String.raw`H_{ij}=\frac{\partial^2 f}{\partial x_i\,\partial x_j},\qquad f \text{ convex} \iff H(x)\succeq 0 \ \ \forall x`}
          label="Second-order convexity test"
          where={[
            [String.raw`H \succeq 0`, "positive semidefinite: all eigenvalues ≥ 0, so vᵀHv ≥ 0 for every v"],
            [String.raw`H \succ 0`, "positive definite: all eigenvalues > 0, strictly convex"],
          ]}
        />
        <p>
          The cleanest playground is a quadratic <Tex>{String.raw`f=\tfrac12 x^\top H x`}</Tex>, where the Hessian is constant. Its
          eigenvectors are the principal axes of the contour ellipses and its eigenvalues are the curvatures along them. Slide the entries
          and watch the shape flip between bowl, saddle, dome and flat valley.
        </p>
        <QuadraticExplorer />
        <Callout kind="intuition" title="Reading the eigenvalues">
          Two positive: bowl (minimum). Two negative: dome (maximum). One of each: saddle. One near zero: a flat valley, so the minimum
          is a whole line and the problem is only <em>weakly</em> convex. For a 2x2 matrix, <Tex>{String.raw`\det H<0`}</Tex> already
          means a saddle.
        </Callout>
        <QuickCheck
          question={<>Hessian <Tex>{String.raw`H=\begin{pmatrix}1&3\\3&1\end{pmatrix}`}</Tex>. Is the quadratic <Tex>{String.raw`\tfrac12x^\top Hx`}</Tex> convex?</>}
          options={["Yes, the diagonal entries are positive", "No: eigenvalues are 4 and -2, it is a saddle", "Yes, the matrix is symmetric", "No: its determinant is positive"]}
          answer={1}
          explanation="Eigenvalues are 1 +/- 3 = 4 and -2. Positive diagonal is not enough; the off-diagonal coupling can create a negative direction (det = 1 - 9 < 0)."
        />
      </Section>

      <Section id="critical" title="Critical points and saddles" eyebrow="Core">
        <p>
          Optimizers stop where <Tex>{String.raw`\nabla f=0`}</Tex>. The Hessian there says what kind of point it is.
        </p>
        <CompareTable
          head={["Hessian at a critical point", "Verdict"]}
          rows={[
            [<Tex key="a">{String.raw`H\succ 0`}</Tex>, "local minimum"],
            [<Tex key="b">{String.raw`H\prec 0`}</Tex>, "local maximum"],
            ["eigenvalues of both signs", "saddle point"],
            ["a zero eigenvalue", "inconclusive: need higher-order terms (x⁴, or a flat valley)"],
          ]}
        />
        <CriticalPointClassifier />
        <Callout kind="note" title="Rosenbrock is the optimizer's torture test">
          Its minimum at (1, 1) is perfectly nondegenerate, yet the Hessian eigenvalues there differ by a factor of about 2500, so the
          valley is a razor-thin banana. That ratio is the topic of the next section.
        </Callout>
        <p>
          <strong>Saddles in high dimensions.</strong> In <Tex>{String.raw`d`}</Tex> dimensions a critical point has <Tex>{String.raw`d`}</Tex>{" "}
          eigenvalues. If signs were like coin flips, the chance all are positive (a true minimum) is about <Tex>{String.raw`2^{-d}`}</Tex>.
          With millions of parameters, almost every critical point of a neural-network loss is a saddle, and the real minima that exist
          tend to have similar loss values. That is why modern practice worries more about saddles and plateaus than about bad local
          minima, and why noise (SGD) and momentum help escape them. This is a heuristic from random-matrix arguments, not a theorem for
          every network.
        </p>
      </Section>

      <Section id="conditioning" title="Condition number and the learning rate" eyebrow="Advanced">
        <p>
          For a smooth, strongly convex function the Hessian eigenvalues lie in <Tex>{String.raw`[m, L]`}</Tex> and the{" "}
          <strong>condition number</strong> is <Tex>{String.raw`\kappa=L/m`}</Tex>. Gradient descent needs <Tex>{String.raw`\eta<2/L`}</Tex>{" "}
          to avoid blowing up along the steepest direction, but then it makes progress along the shallowest direction at only rate{" "}
          <Tex>{String.raw`\eta m \le 2/\kappa`}</Tex> per step.
        </p>
        <Formula
          tex={String.raw`\text{GD, }\eta=\tfrac{2}{L+m}:\quad \|x_k-x^*\| \le \left(\frac{\kappa-1}{\kappa+1}\right)^{k}\|x_0-x^*\|,\qquad \text{Newton: } x_{k+1}=x_k-H^{-1}\nabla f(x_k)`}
          label="Rate of GD versus the Newton step"
          where={[
            [String.raw`\kappa`, "condition number L/m (1 = perfectly round bowl)"],
            [String.raw`H^{-1}\nabla f`, "gradient rescaled by the inverse curvature"],
          ]}
        />
        <p>
          Push <Tex>{String.raw`\kappa`}</Tex> up and press play: the orange path zig-zags across the narrow valley while barely moving down
          its length. Newton&apos;s step divides each gradient component by its curvature, which turns the ellipses into circles, so on a
          quadratic it jumps to the minimum in one step regardless of <Tex>{String.raw`\kappa`}</Tex>.
        </p>
        <IllConditioning />
        <Callout kind="tip" title="Why we do not just use Newton">
          Forming and solving with a <Tex>{String.raw`d\times d`}</Tex> Hessian costs <Tex>{String.raw`O(d^2)`}</Tex> memory and{" "}
          <Tex>{String.raw`O(d^3)`}</Tex> time, impossible for large models. Practical fixes approximate the idea: feature standardization
          (makes the Hessian rounder), momentum, Adam-style per-parameter scaling (a diagonal preconditioner), L-BFGS, and L2
          regularization (adds <Tex>{String.raw`\lambda I`}</Tex> and so raises <Tex>{String.raw`m`}</Tex>).
        </Callout>
        <QuickCheck
          question="You standardize your features before fitting linear regression with gradient descent. What happens to the Hessian X^T X / n?"
          options={[
            "Its eigenvalues all become exactly 1",
            "Its condition number usually drops, so one learning rate suits all directions",
            "It becomes indefinite",
            "Nothing: the Hessian does not depend on the data scale",
          ]}
          answer={1}
          explanation="The Hessian of MSE is X^T X / n, so feature scales set its eigenvalues. Standardizing equalizes the diagonal (it becomes the correlation matrix), which usually, though not always, shrinks kappa. Eigenvalues are not all 1 unless features are uncorrelated."
        />
      </Section>

      <Section id="ml-losses" title="Which losses are convex?" eyebrow="In practice">
        <CompareTable
          head={["Model / loss", "Convex in the parameters?", "Why"]}
          rows={[
            ["Linear regression (MSE)", "Yes", <>Hessian <Tex key="1">{String.raw`2X^\top X/n \succeq 0`}</Tex></>],
            ["Ridge regression", "Strongly convex", <>adds <Tex key="2">{String.raw`\lambda I`}</Tex>, so every eigenvalue is at least 2λ</>],
            ["Logistic regression (log loss)", "Yes", <>Hessian <Tex key="3">{String.raw`X^\top S X`}</Tex>, <Tex key="3b">{String.raw`S=\mathrm{diag}\big(p_i(1-p_i)\big)\succeq 0`}</Tex></>],
            ["Linear SVM (hinge + L2)", "Yes", "max of linear functions is convex; plus a quadratic; not differentiable at the hinge"],
            ["Lasso (L1)", "Yes", "sum of convex terms; no Hessian at 0, still convex"],
            ["Neural networks", "No", "compositions of nonlinearities; permuting hidden units gives equivalent minima, so the landscape cannot be convex"],
            ["k-means, GMM via EM, matrix factorization", "No", "products of unknowns; many local optima, so initialization matters"],
          ]}
        />
        <Callout kind="intuition" title="Convex in what?">
          Logistic regression is convex in the weights, not in the inputs, and &ldquo;convex&rdquo; is always about the variable you optimize. Convexity
          buys you guarantees: every local minimum is global, and gradient descent with a safe step size converges. Non-convex losses
          (deep nets) work anyway in practice, but with no such guarantee.
        </Callout>
        <CodeBlock
          lang="python"
          title="Hessian of logistic loss, checked with eigenvalues"
          code={`import numpy as np

def logistic_hessian(X, w):
    p = 1 / (1 + np.exp(-X @ w))      # predicted probabilities
    S = np.diag(p * (1 - p))          # weights in (0, 1/4]
    return X.T @ S @ X / len(X)       # H = X^T S X / n

rng = np.random.default_rng(0)
X = rng.normal(size=(200, 3))
w = rng.normal(size=3)

H = logistic_hessian(X, w)
lam = np.linalg.eigvalsh(H)           # symmetric -> use eigvalsh, sorted ascending
print(lam.min() >= -1e-12)            # True: positive semidefinite, so convex
print("condition number:", lam.max() / lam.min())

# For a generic function, take a finite-difference Hessian
def num_hessian(f, x, h=1e-4):
    d = len(x); H = np.zeros((d, d))
    for i in range(d):
        for j in range(d):
            ei, ej = np.eye(d)[i] * h, np.eye(d)[j] * h
            H[i, j] = (f(x+ei+ej) - f(x+ei-ej) - f(x-ei+ej) + f(x-ei-ej)) / (4*h*h)
    return H`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Convex = chords above the graph", body: "f(tx+(1-t)y) <= t f(x) + (1-t) f(y). Twice-differentiable: H(x) is PSD everywhere. Always state the domain." },
            { title: "Convex means local = global", body: "A zero gradient of a convex function is a global minimum; strictly convex gives a unique one." },
            { title: "Hessian eigenvalues are curvatures", body: "Positive definite: min. Negative definite: max. Mixed signs: saddle. A zero eigenvalue: test is inconclusive." },
            { title: "High dimensions mean saddles", body: "Random signs give about 2^-d chance of a true minimum, so deep-net critical points are mostly saddles." },
            { title: "Condition number sets GD speed", body: "kappa = L/m. Safe step < 2/L, rate (kappa-1)/(kappa+1). Newton / preconditioning / standardization remove the kappa dependence." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Is a function with a single critical point that is a local minimum necessarily globally minimal?",
            a: "No. Convexity is what gives that. Counterexamples exist for non-convex functions (for example f(x,y) = x^2 + y^2(1+x)^3 has exactly one critical point, a local min at the origin, yet is unbounded below). If f is convex, any local minimum is global.",
          },
          {
            level: "Easy",
            q: "How do you check convexity of a twice-differentiable function?",
            a: "Show the Hessian is positive semidefinite at every point of the (convex) domain: all eigenvalues non-negative, or all leading principal minors/Cholesky conditions satisfied. In 1D, f'' >= 0. Strictly positive definite gives strict convexity.",
          },
          {
            level: "Medium",
            q: "Is logistic regression's loss convex? What about with L2 regularization?",
            a: "Yes. The Hessian is X^T S X with S = diag(p(1-p)) >= 0, so it is PSD. It may be only weakly convex (separable or collinear data), so the minimizer need not be finite or unique. Adding lambda ||w||^2 adds 2 lambda I, making it strongly convex with a unique solution.",
          },
          {
            level: "Medium",
            q: "At a critical point the Hessian has eigenvalues 3, 1 and -0.5. What is it, and can gradient descent get stuck there?",
            a: "A saddle (mixed signs). Exactly at the point GD stalls because the gradient is zero, but the negative-curvature direction is unstable: any small perturbation (SGD noise) grows along it, so GD from a random start almost surely avoids strict saddles, although it can spend a long time near them.",
          },
          {
            level: "Hard",
            q: "Why does a high condition number slow down gradient descent, and name three remedies.",
            a: "The step must be below 2/L for the stiffest direction, but progress in the flattest direction is then about eta*m = 2/kappa per step, needing O(kappa log(1/eps)) iterations; the path zig-zags. Remedies: feature standardization/whitening, momentum or Nesterov (O(sqrt(kappa))), preconditioning/adaptive methods (Adam, Newton, L-BFGS), or regularization to raise m.",
          },
          {
            level: "Hard",
            q: "Why is Newton's method not used to train large neural networks, and what does it do on a quadratic?",
            a: "On a quadratic, x - H^{-1} grad lands on the minimizer in one step, independent of conditioning (it is affine invariant). But H is d x d: O(d^2) memory and O(d^3) solve, and in a non-convex net H is indefinite, so the Newton step can head toward a saddle or maximum unless damped or modified (trust region, Gauss-Newton, K-FAC).",
          },
        ]}
      />
    </>
  );
}
