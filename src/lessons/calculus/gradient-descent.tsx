import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BatchVsStochastic, GradientDescent1D, GradientDescent2D, LearningRateSchedules } from "./widgets/gradient-descent";

export default function Lesson() {
  return (
    <>
      <Lead>
        Gradient descent minimizes a function by repeatedly stepping in the direction that decreases it fastest. It trains almost every model you will
        be asked about, from linear regression to neural networks. The interview-grade understanding is not the update rule; it is knowing what the
        learning rate does, why it has a hard upper limit, and what changes when the gradient is noisy.
      </Lead>

      <Section id="update-rule" title="The update rule and the learning rate" eyebrow="Basics">
        <p>
          The gradient points uphill, so we move the opposite way, scaled by a learning rate <Tex>{String.raw`\eta`}</Tex>:
        </p>
        <Formula
          tex={String.raw`\theta_{t+1} = \theta_t - \eta\,\nabla f(\theta_t)`}
          label="Gradient descent"
          where={[
            [String.raw`\theta`, "parameters being optimized"],
            [String.raw`\eta`, "learning rate (step size)"],
            [String.raw`\nabla f`, "gradient of the loss"],
          ]}
        />
        <p>
          Near a minimum the function looks like a parabola with curvature <Tex>{String.raw`L = f''`}</Tex>, and one step multiplies the distance to the
          minimum by <Tex>{String.raw`(1 - \eta L)`}</Tex>. That single factor explains all four regimes in the figure: tiny <Tex>{String.raw`\eta L`}</Tex>{" "}
          crawls, <Tex>{String.raw`\eta L \le 1`}</Tex> converges smoothly, <Tex>{String.raw`1 < \eta L < 2`}</Tex> overshoots but still converges, and{" "}
          <Tex>{String.raw`\eta L \ge 2`}</Tex> diverges. Try all three functions, and drag the start point.
        </p>
        <GradientDescent1D />
        <QuickCheck
          question={
            <>
              For <Tex>{String.raw`f(x) = 5x^2`}</Tex>, what is the largest learning rate for which gradient descent still converges?
            </>
          }
          options={[<Tex key="a">{String.raw`\eta < 0.1`}</Tex>, <Tex key="b">{String.raw`\eta < 0.2`}</Tex>, <Tex key="c">{String.raw`\eta < 0.5`}</Tex>, <Tex key="d">{String.raw`\eta < 1`}</Tex>]}
          answer={1}
          explanation="f'(x) = 10x so the update is x ← (1 − 10η)x. We need |1 − 10η| < 1, i.e. 0 < η < 2/10 = 0.2. The fastest choice is η = 0.1 (= 1/L), which lands on the minimum in one step."
        />
      </Section>

      <Section id="why-two-over-l" title="Why η must stay below 2/L" eyebrow="Intuition">
        <p>
          On a quadratic <Tex>{String.raw`f(x) = \tfrac{L}{2}x^2`}</Tex> the gradient is <Tex>{String.raw`Lx`}</Tex>, so the update is a pure rescaling:
        </p>
        <Formula
          tex={String.raw`x_{t+1} = x_t - \eta L x_t = (1-\eta L)\,x_t \;\Rightarrow\; x_t = (1-\eta L)^t x_0`}
          label="Quadratic dynamics"
        >
          This shrinks to zero exactly when <Tex>{String.raw`|1-\eta L| < 1`}</Tex>, i.e. <Tex>{String.raw`0 < \eta < 2/L`}</Tex>. If{" "}
          <Tex>{String.raw`\eta L < 1`}</Tex> the factor is positive (no sign flip); if <Tex>{String.raw`1<\eta L<2`}</Tex> it is negative with magnitude
          below 1 (zig-zag inward); beyond 2 its magnitude exceeds 1 and the iterates grow.
        </Formula>
        <p>
          For a smooth non-quadratic function, <Tex>{String.raw`L`}</Tex> is the largest curvature (the Lipschitz constant of the gradient), and{" "}
          <Tex>{String.raw`\eta \le 1/L`}</Tex> guarantees the loss decreases every step. In many dimensions the same argument applies per eigen-direction of
          the Hessian: the steepest direction (curvature <Tex>{String.raw`\lambda_{\max}`}</Tex>) sets the stability limit{" "}
          <Tex>{String.raw`\eta < 2/\lambda_{\max}`}</Tex>, while the flattest direction (<Tex>{String.raw`\lambda_{\min}`}</Tex>) sets the speed.
        </p>
        <Callout kind="intuition" title="Why narrow valleys are slow">
          With <Tex>{String.raw`\eta`}</Tex> capped by the steepest direction, the flat direction shrinks by only <Tex>{String.raw`1-\eta\lambda_{\min}`}</Tex>{" "}
          per step. The ratio <Tex>{String.raw`\kappa = \lambda_{\max}/\lambda_{\min}`}</Tex> (the condition number) therefore decides how many steps you need;
          the best constant rate <Tex>{String.raw`2/(\lambda_{\max}+\lambda_{\min})`}</Tex> gives error shrinking by <Tex>{String.raw`\tfrac{\kappa-1}{\kappa+1}`}</Tex>{" "}
          per step. This is why feature scaling speeds up training.
        </Callout>
      </Section>

      <Section id="two-d" title="Two dimensions, momentum, and when to stop" eyebrow="Core">
        <p>
          In 2D the step is perpendicular to the contour you stand on. In an elongated valley that direction points across the valley, so plain gradient
          descent zig-zags between the walls while creeping along the floor. <strong>Momentum</strong> keeps a running velocity,{" "}
          <Tex>{String.raw`v \leftarrow \beta v - \eta\nabla f,\; x \leftarrow x + v`}</Tex>, so the across-valley components cancel while the along-valley
          component accumulates. Also switch the stopping rule and watch where each one fires.
        </p>
        <GradientDescent2D />
        <Callout kind="pitfall" title="Stopping criteria">
          <strong>Gradient norm</strong> small is the principled test for a stationary point. <strong>Small change in loss</strong> can fire on a flat
          plateau or with a tiny learning rate, far from any minimum. A <strong>step budget</strong> is the safety net, and in ML you usually also stop
          on a validation metric (early stopping). On non-convex surfaces, gradient descent only finds <em>a</em> local minimum (or a saddle), and the
          start decides which one.
        </Callout>
        <QuickCheck
          question="You raise the learning rate and the loss goes from decreasing smoothly to oscillating wildly and then to NaN. What happened?"
          options={[
            "The gradient became zero",
            "η exceeded about 2/λ_max, so steps overshoot by more than they gain",
            "The model reached a local minimum",
            "Momentum was too small",
          ]}
          answer={1}
          explanation="Beyond the stability limit each step multiplies the error along the steepest direction by a factor of magnitude greater than 1, so the loss grows until it overflows."
        />
      </Section>

      <Section id="stochastic" title="Stochastic gradient descent and schedules" eyebrow="In practice">
        <p>
          For a loss that is an average over <Tex>{String.raw`n`}</Tex> examples, the full gradient costs <Tex>{String.raw`n`}</Tex> evaluations per step. SGD
          uses the gradient of a random minibatch instead: an <em>unbiased</em> estimate of the true gradient, much cheaper, but noisy.
        </p>
        <Formula
          tex={String.raw`\theta_{t+1}=\theta_t-\eta\,\frac{1}{|B|}\sum_{i\in B}\nabla \ell_i(\theta_t),\qquad \mathbb{E}[g_B]=\nabla f`}
          label="Minibatch SGD"
        />
        <BatchVsStochastic />
        <p>
          Because the noise does not vanish at the minimum, constant-step SGD hovers in a ball whose size grows with <Tex>{String.raw`\eta`}</Tex> and shrinks with
          batch size. The cure is a <strong>schedule</strong>: large steps early for speed, small steps late to average the noise out. Warmup (starting tiny)
          is standard for large models, and cosine decay is a common default.
        </p>
        <LearningRateSchedules />
        <Callout kind="note" title="Convergence rates, briefly">
          Convex and smooth: full-batch GD loss error shrinks like <Tex>{String.raw`O(1/t)`}</Tex>; if also strongly convex it shrinks geometrically,
          like <Tex>{String.raw`\left(1-\tfrac{1}{\kappa}\right)^t`}</Tex>. SGD with decaying <Tex>{String.raw`\eta`}</Tex> is slower per step (about{" "}
          <Tex>{String.raw`O(1/\sqrt t)`}</Tex> in general) but each step is far cheaper.
        </Callout>
      </Section>

      <Section id="code" title="In code" eyebrow="Implementation">
        <p>The whole algorithm is a loop. Here is minibatch SGD for linear regression with squared error.</p>
        <CodeBlock
          lang="python"
          title="sgd_linear_regression.py"
          highlightLines={[9, 10, 11]}
          code={`import numpy as np

def sgd(X, y, lr=0.05, batch=16, epochs=50, seed=0):
    rng = np.random.default_rng(seed)
    n, d = X.shape
    w = np.zeros(d)
    for _ in range(epochs):
        for idx in np.array_split(rng.permutation(n), max(1, n // batch)):
            Xb, yb = X[idx], y[idx]
            grad = 2 * Xb.T @ (Xb @ w - yb) / len(idx)   # d/dw of mean squared error
            w -= lr * grad                                # the update rule
    return w`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Update rule", body: "θ ← θ − η∇f(θ). Move against the gradient; η scales the step." },
            { title: "Stability limit", body: "On a quadratic with curvature L, the error is multiplied by (1 − ηL) each step: converge iff 0 < η < 2/L; η = 1/L is the one-step fix in 1D." },
            { title: "Conditioning", body: "Speed is set by κ = λmax/λmin. Narrow valleys zig-zag; scale features, use momentum or adaptive methods." },
            { title: "SGD", body: "Minibatch gradients are unbiased but noisy; constant η leaves a noise floor ∝ η, so decay it (cosine, step, warmup)." },
            { title: "Non-convex", body: "GD finds a local minimum or saddle; the start point and η decide which. Stop on gradient norm, validation loss, or a budget." },
          ]}
        />
        <CompareTable
          caption="Batch vs minibatch vs pure SGD"
          head={["Variant", "Cost per step", "Gradient noise", "Typical use"]}
          rows={[
            ["Full batch", "n examples", "None", "Small data, convex problems"],
            ["Minibatch", "B examples", "Moderate, ∝ 1/B", "Deep learning default"],
            ["Pure SGD (B = 1)", "1 example", "High", "Streaming / online learning"],
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Write the gradient descent update and explain the role of the learning rate.",
            a: "θ ← θ − η∇f(θ). The gradient gives the direction of steepest increase, so we step opposite to it; η sets how far. Too small is slow, too large overshoots and can diverge.",
          },
          {
            level: "Easy",
            q: "Why does gradient descent slow down near a minimum even with a fixed learning rate?",
            a: "The gradient shrinks to zero at a minimum, and the step is η times the gradient, so steps shrink automatically. This is why a fixed η can converge without being decayed in the full-batch case.",
          },
          {
            level: "Medium",
            q: "For f(x) = (L/2)x², derive the condition on η for convergence.",
            a: "The update is x ← x − ηLx = (1 − ηL)x, so x_t = (1 − ηL)^t x₀. This goes to 0 iff |1 − ηL| < 1, i.e. 0 < η < 2/L. For η < 1/L it is monotone, for 1/L < η < 2/L it oscillates while shrinking, and η = 1/L reaches the minimum in one step.",
          },
          {
            level: "Medium",
            q: "Why is SGD with a constant learning rate not guaranteed to converge to the minimum, and how do you fix it?",
            a: "Minibatch gradients have nonzero variance even at the optimum, so each step injects noise of size ∝ η. The iterate fluctuates in a noise ball around the minimum. Decay η (step, cosine, 1/t), increase the batch size, or average iterates.",
          },
          {
            level: "Hard",
            q: "What is the condition number and why does it control gradient descent's speed?",
            a: "κ = λmax/λmin of the Hessian. Stability forces η < 2/λmax, but the flattest direction contracts by only (1 − ηλmin) per step, so about κ iterations are needed to make progress along it. The best constant rate gives a contraction of (κ − 1)/(κ + 1). Preconditioning, feature scaling, momentum and second-order methods all reduce the effective κ.",
          },
          {
            level: "Hard",
            q: "Does momentum change which minimum you converge to, and why does it help in narrow valleys?",
            a: "It does not change the stationary points (the gradient must still be zero), but the trajectory differs, so on non-convex problems it may reach a different basin. It helps in valleys because velocity accumulates along consistent gradient directions (along the valley) while the alternating across-valley components cancel, effectively giving a larger step where the landscape is flat. With heavy-ball momentum and a good η the rate improves from about κ to about √κ iterations on quadratics.",
          },
        ]}
      />
    </>
  );
}
