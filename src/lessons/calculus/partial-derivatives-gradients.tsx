import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DirectionalDial, GradientExplorer, GuessTheGradient } from "./widgets/partial-derivatives-gradients";

export default function PartialDerivativesGradients() {
  return (
    <>
      <Lead>
        <p>
          A model with a million parameters has a loss that is a surface over a million-dimensional space. Partial derivatives measure its slope along
          one axis at a time, and the gradient bundles them into a single vector that points straight uphill. Interviewers want you to compute
          gradients of real losses, read them off a contour map, and prove why <Tex>{String.raw`-\nabla f`}</Tex> is the steepest way down.
        </p>
      </Lead>

      <Section id="partials" title="One variable at a time" eyebrow="Basics">
        <p>
          A function of two inputs, f(x, y), is a landscape: height above every point of the plane. Freeze y and f becomes an ordinary function of x,
          a slice through the landscape. Its slope is the <strong>partial derivative</strong> with respect to x. Freeze x instead and you get the
          partial with respect to y.
        </p>
        <Formula
          label="Partial derivatives"
          tex={String.raw`\frac{\partial f}{\partial x}(x,y) = \lim_{h\to 0}\frac{f(x+h,\,y)-f(x,\,y)}{h}, \qquad \frac{\partial f}{\partial y}(x,y) = \lim_{h\to 0}\frac{f(x,\,y+h)-f(x,\,y)}{h}`}
        >
          In practice: differentiate with respect to one variable and treat every other variable as a constant. For{" "}
          <Tex>{String.raw`f = x^2 y + \sin y`}</Tex>: <Tex>{String.raw`\partial f/\partial x = 2xy`}</Tex> (sin y is a constant, so it vanishes) and{" "}
          <Tex>{String.raw`\partial f/\partial y = x^2 + \cos y`}</Tex>.
        </Formula>
      </Section>

      <Section id="gradient" title="The gradient lives on the contour map" eyebrow="Core">
        <p>
          Stack the partials into a vector and you get the <strong>gradient</strong>. A contour map draws the landscape from above: each line joins
          points of equal height, like a hiking map. The gradient at a point is an arrow on that map.
        </p>
        <Formula
          label="Gradient"
          tex={String.raw`\nabla f(x,y) = \begin{bmatrix} \partial f/\partial x \\ \partial f/\partial y \end{bmatrix}, \qquad \nabla_{\mathbf w} L = \begin{bmatrix} \partial L/\partial w_1 & \cdots & \partial L/\partial w_p \end{bmatrix}^{\!\top}`}
        >
          Same shape as the input: one entry per parameter. Its direction is the steepest uphill direction and its length is the slope in that
          direction.
        </Formula>
        <GradientExplorer />
        <p>
          Why is the gradient perpendicular to the contour? Walk along a contour and f does not change, so the rate of change in that direction is
          zero. As the next section shows, that rate is <Tex>{String.raw`\nabla f\cdot \mathbf t`}</Tex>, so the gradient has zero component along
          the contour&apos;s tangent <Tex>{String.raw`\mathbf t`}</Tex>: it must point straight across it. Where contours are packed tightly, the
          ground is steep and the gradient is long.
        </p>
        <QuickCheck
          question="On a contour map with evenly spaced levels, the lines are bunched tightly together around point A and far apart around point B. What do you know?"
          options={["f is larger at A than at B", "|∇f| is larger at A than at B", "∇f points along the contour at A", "A is a local minimum"]}
          answer={1}
          explanation={
            <>
              Closely spaced contours mean f changes a lot over a short distance: a steep slope, so a long gradient. Spacing says nothing about the
              height itself, and the gradient always crosses contours at right angles rather than following them.
            </>
          }
        />
      </Section>

      <Section id="directional" title="Directional derivatives and steepest ascent" eyebrow="Core">
        <p>
          The partials are slopes along the two axes, but you can walk in any direction. For a unit vector <Tex>{String.raw`\mathbf u`}</Tex>, the
          slope in that direction is the <strong>directional derivative</strong>, and it is simply a dot product with the gradient:
        </p>
        <Formula
          label="Directional derivative"
          tex={String.raw`D_{\mathbf u} f = \lim_{t\to 0}\frac{f(\mathbf p + t\mathbf u) - f(\mathbf p)}{t} = \nabla f \cdot \mathbf u = \lVert\nabla f\rVert\,\cos\theta`}
          where={[
            [String.raw`\mathbf u`, "unit direction, ‖u‖ = 1"],
            [String.raw`\theta`, "angle between u and ∇f"],
          ]}
        >
          cos θ is largest (1) when u points along ∇f, zero when u is perpendicular (along the contour) and −1 when u points along −∇f. So the
          gradient is the direction of steepest ascent, its length is the steepest slope, and <Tex>{String.raw`-\nabla f`}</Tex> is the steepest
          descent: the direction every gradient-descent step takes.
        </Formula>
        <DirectionalDial />
        <QuickCheck
          question="At a point, ∇f = (3, 4). What is the fastest possible rate of increase of f, and the rate of increase moving in the +x direction?"
          options={["7 and 3", "5 and 3", "5 and 4", "25 and 3"]}
          answer={1}
          explanation={
            <>
              The steepest rate is ‖∇f‖ = √(3² + 4²) = 5, along (3, 4)/5. Moving along u = (1, 0) gives ∇f·u = 3, which is just ∂f/∂x. Every other
              direction gives 5 cos θ, somewhere between −5 and 5.
            </>
          }
        />
        <Callout kind="pitfall">
          <p>
            Steepest descent is steepest <em>for the Euclidean length of a step</em>. Rescale one parameter (say a feature measured in cents instead of
            dollars) and both the gradient and the &quot;steepest&quot; direction change. That is why feature scaling matters for gradient descent, and
            why methods like Newton, natural gradient and Adam rescale the gradient before stepping.
          </p>
        </Callout>
      </Section>

      <Section id="read-the-map" title="Read gradients off a map" eyebrow="See it">
        <p>
          Two rules are enough to sketch any gradient by eye: it is perpendicular to the contour through the point, and it points toward higher
          values. Its length grows where contours crowd together. Try it.
        </p>
        <GuessTheGradient />
      </Section>

      <Section id="ml-gradients" title="Gradients of real losses" eyebrow="In practice">
        <p>
          In ML, the input of f is the parameter vector and f is the loss. For linear regression with mean squared error, the partial derivative with
          respect to each weight is an average of residual × feature, and in matrix form all of them come out at once:
        </p>
        <Formula
          label="Gradient of mean squared error"
          tex={String.raw`L(\mathbf w) = \frac{1}{n}\lVert X\mathbf w - \mathbf y\rVert^2 \quad\Longrightarrow\quad \nabla_{\mathbf w} L = \frac{2}{n}X^\top (X\mathbf w - \mathbf y)`}
          where={[
            [String.raw`X\mathbf w - \mathbf y`, "residual vector (n entries)"],
            [String.raw`X^\top(\cdot)`, "one dot product per feature: residuals weighted by that feature"],
          ]}
        />
        <CodeBlock
          title="Vectorized gradient, checked numerically"
          code={`import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(100, 3)); y = rng.normal(size=100); w = rng.normal(size=3)

loss = lambda w: np.mean((X @ w - y) ** 2)
grad = 2 / len(y) * X.T @ (X @ w - y)            # all partials at once

h, num = 1e-6, np.zeros(3)
for j in range(3):                               # one partial at a time
    e = np.zeros(3); e[j] = h
    num[j] = (loss(w + e) - loss(w - e)) / (2 * h)

print(np.max(np.abs(grad - num)))                # tiny (~1e-9 or less): they agree`}
          highlightLines={[7]}
        />
        <CompareTable
          head={["Object", "For f: ℝⁿ → ℝ (a loss)", "For F: ℝⁿ → ℝᵐ (a layer)"]}
          rows={[
            ["First derivative", "Gradient ∇f: n numbers", "Jacobian J: m × n matrix, Jᵢⱼ = ∂Fᵢ/∂xⱼ"],
            ["Second derivative", "Hessian H: n × n matrix of ∂²f/∂xᵢ∂xⱼ", "A third-order tensor (rarely formed)"],
            ["What backprop computes", "∇f in about the cost of one evaluation", "Vector–Jacobian products vᵀJ, never J itself"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Partial derivative", body: "Slope along one axis with every other variable frozen: differentiate, treating the rest as constants." },
            { title: "Gradient", body: "∇f = vector of partials, same shape as the parameters. Direction = steepest ascent; length = that steepest slope." },
            { title: "Contours", body: "∇f ⟂ level curves; dense contours = large |∇f|; |∇f| = 0 at peaks, pits and saddles." },
            { title: "Directional derivative", body: "D_u f = ∇f·u = |∇f| cos θ. Max along ∇f, zero along the contour, min along −∇f." },
            { title: "MSE gradient", body: "∇_w (1/n)‖Xw − y‖² = (2/n) Xᵀ(Xw − y): residuals weighted by features." },
            { title: "Scale matters", body: "Rescaling parameters changes the gradient direction; standardize features or use preconditioned methods." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Compute the gradient of f(x, y) = x²y + e^(xy).",
            a: (
              <p>
                Treat the other variable as a constant each time. ∂f/∂x = 2xy + y·e^(xy) (chain rule on e^(xy) gives the factor y). ∂f/∂y = x² +
                x·e^(xy). So ∇f = (2xy + y e^(xy), x² + x e^(xy)). At (1, 0): ∇f = (0, 2).
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does the gradient of a loss tell you, geometrically?",
            a: (
              <p>
                Its direction is the direction in parameter space in which the loss increases fastest, and its norm is that maximal rate of increase.
                It is perpendicular to the loss&apos;s level sets. Gradient descent therefore steps along −∇L, the locally steepest way down, and
                ‖∇L‖ = 0 marks a critical point (minimum, maximum or saddle).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Prove that the gradient is the direction of steepest ascent.",
            a: (
              <p>
                For a differentiable f, the rate of change along a unit vector u is D_u f = ∇f·u. By Cauchy–Schwarz, ∇f·u ≤ ‖∇f‖‖u‖ = ‖∇f‖, with equality
                exactly when u = ∇f/‖∇f‖. So no direction increases f faster than the normalized gradient, the maximal rate is ‖∇f‖, and the minimum −‖∇f‖
                is attained along −∇f.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is the gradient perpendicular to level curves?",
            a: (
              <p>
                Parametrize a level curve as r(t) with f(r(t)) = c for all t. Differentiating with the chain rule gives ∇f(r(t))·r′(t) = 0. The vector
                r′(t) is tangent to the curve, so ∇f is orthogonal to every tangent direction, i.e. normal to the level set. The same argument shows the
                gradient is normal to level surfaces in higher dimensions.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the gradient of L(w) = (1/n)‖Xw − y‖².",
            a: (
              <p>
                Expand: L = (1/n)(wᵀXᵀXw − 2yᵀXw + yᵀy). Using ∇(wᵀAw) = (A + Aᵀ)w = 2XᵀXw for symmetric A = XᵀX and ∇(bᵀw) = b: ∇L = (1/n)(2XᵀXw −
                2Xᵀy) = (2/n)Xᵀ(Xw − y). Setting it to zero gives the normal equations XᵀXw = Xᵀy. Each component is the average of residual × feature j.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "If both partial derivatives exist at a point, is f differentiable there?",
            a: (
              <p>
                No. Take f(x, y) = xy/(x² + y²) with f(0, 0) = 0. On both axes f is 0, so both partials at the origin are 0, yet along y = x the
                function equals 1/2, so f is not even continuous at the origin. Partials only probe two directions. A sufficient condition for
                differentiability is that the partials exist and are continuous in a neighborhood.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Gradient, Jacobian, Hessian: define each, give shapes, and say which ones deep learning frameworks actually compute.",
            a: (
              <p>
                For f: ℝⁿ → ℝ, the gradient is n-dimensional and the Hessian is n × n (∂²f/∂xᵢ∂xⱼ, symmetric when the second partials are continuous). For F:
                ℝⁿ → ℝᵐ the Jacobian is m × n. Frameworks never materialize Jacobians of layers: reverse mode computes vector–Jacobian products vᵀJ,
                which chained together give the gradient of a scalar loss for roughly the cost of a forward pass. Full Hessians are O(n²) memory, so
                second-order methods use Hessian-vector products (a double backward pass) or approximations like L-BFGS or K-FAC.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You measure one feature in millimeters instead of meters. What happens to gradient descent on a linear model, and why?",
            a: (
              <p>
                The feature values grow 1000×, so the optimal weight shrinks 1000× while that weight&apos;s partial derivative (residual × feature) grows
                1000×. The loss contours become extremely elongated along that weight, the condition number explodes, and a learning rate small enough
                to be stable in the steep direction crawls in the others. The gradient is not invariant to rescaling the parameters. Standardizing
                features restores round contours; Newton-type and adaptive methods (Adam) partially compensate by rescaling per coordinate.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
