import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DerivativeTracer, FiniteDifferenceError, SecantToTangent, WhereDerivativesFail } from "./widgets/derivatives";

export default function Derivatives() {
  return (
    <>
      <Lead>
        <p>
          Every model trained by gradient descent learns by following derivatives, so interviewers use them to check that you understand what
          &quot;the gradient&quot; actually is. You should be able to define a derivative as a limit, read a derivative graph at a glance, apply the
          rules (including the ML ones like the sigmoid), say exactly where derivatives fail, and explain how to check a gradient numerically.
        </p>
      </Lead>

      <Section id="secant-to-tangent" title="From average rate to instant rate" eyebrow="Basics">
        <p>
          Pick two points on a curve, P at x and Q at x + h. The line through them (a <strong>secant</strong>) has slope rise over run: the
          <em> average</em> rate of change of f over that interval. Now slide Q toward P. If the secant slopes settle on one number as h shrinks, that
          number is the <strong>derivative</strong>, the slope of the tangent line, the <em>instantaneous</em> rate of change.
        </p>
        <Formula
          label="Definition of the derivative"
          tex={String.raw`f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}`}
          where={[
            [String.raw`f(x+h)-f(x)`, "the rise Δy between P and Q"],
            [String.raw`h`, "the run; may approach 0 from either side"],
          ]}
        >
          You cannot plug in h = 0 (that gives 0/0). The limit asks what the ratio <em>approaches</em>, and for a well-behaved function it approaches
          the same value whether h comes from the right or the left.
        </Formula>
        <SecantToTangent />
        <Callout kind="intuition">
          <p>
            Zoom in far enough on any differentiable curve and it looks like a straight line, the tangent. That is all a derivative promises:{" "}
            <Tex>{String.raw`f(x+h) \approx f(x) + f'(x)\,h`}</Tex> for small h. Gradient descent, Newton&apos;s method and backpropagation are all
            built on this one approximation.
          </p>
        </Callout>
        <QuickCheck
          question="For f(x) = x² at x = 3, what is the secant slope (f(3 + h) − f(3)) / h with h = 0.1?"
          options={["6", "6.1", "6.01", "0.61"]}
          answer={1}
          explanation={
            <>
              (3.1² − 9) / 0.1 = 0.61 / 0.1 = 6.1. For x² the secant slope is exactly 2x + h, so it overshoots the true derivative 6 by exactly h. That
              is why a forward difference has error proportional to h.
            </>
          }
        />
      </Section>

      <Section id="derivative-function" title="The derivative is itself a function" eyebrow="See it">
        <p>
          Compute the slope at every x and you get a new function, <Tex>{String.raw`f'(x)`}</Tex>. Reading one from the other is a skill interviewers
          probe with sketches: <strong>sign</strong> of f′ tells you whether f rises or falls, <strong>size</strong> tells you how steeply, and{" "}
          <strong>zeros</strong> of f′ mark the flat spots where peaks, valleys and plateaus live.
        </p>
        <DerivativeTracer />
        <Callout kind="example" title="Softplus and the sigmoid">
          <p>
            Softplus <Tex>{String.raw`\ln(1+e^x)`}</Tex> is a smooth ReLU. Its derivative is{" "}
            <Tex>{String.raw`\frac{e^x}{1+e^x} = \frac{1}{1+e^{-x}} = \sigma(x)`}</Tex>, the sigmoid. That is why the traced dots form an S: the
            slope goes from 0 (flat on the left) to 1 (the 45° line on the right). The same fact shows up in logistic regression, whose loss is a
            softplus of the margin.
          </p>
        </Callout>
      </Section>

      <Section id="rules" title="The rules you should know cold" eyebrow="Core">
        <p>
          Nobody computes limits by hand in an interview. You apply a handful of rules, each derived once from the definition. The left block is the
          building blocks, the right block is how to combine them, and the bottom rows are the derivatives ML interviews ask about most.
        </p>
        <CompareTable
          head={["f(x)", "f′(x)", "Why / remember"]}
          rows={[
            [<Tex key="a">{String.raw`x^n`}</Tex>, <Tex key="b">{String.raw`n\,x^{n-1}`}</Tex>, "Power rule; any real n, e.g. √x → 1/(2√x)"],
            [<Tex key="a">{String.raw`e^x,\; a^x`}</Tex>, <Tex key="b">{String.raw`e^x,\; a^x \ln a`}</Tex>, "eˣ is its own slope at every point"],
            [<Tex key="a">{String.raw`\ln x`}</Tex>, <Tex key="b">{String.raw`1/x`}</Tex>, "Why log-likelihood gradients look like 1/p"],
            [<Tex key="a">{String.raw`\sin x,\; \cos x`}</Tex>, <Tex key="b">{String.raw`\cos x,\; -\sin x`}</Tex>, "Angles in radians"],
            [<Tex key="a">{String.raw`a f + b g`}</Tex>, <Tex key="b">{String.raw`a f' + b g'`}</Tex>, "Linearity: the gradient of a sum is the sum of gradients"],
            [<Tex key="a">{String.raw`f\,g`}</Tex>, <Tex key="b">{String.raw`f'g + f g'`}</Tex>, "Product rule"],
            [<Tex key="a">{String.raw`f/g`}</Tex>, <Tex key="b">{String.raw`(f'g - f g')/g^2`}</Tex>, "Quotient rule (product rule + chain rule)"],
            [<Tex key="a">{String.raw`f(g(x))`}</Tex>, <Tex key="b">{String.raw`f'(g(x))\,g'(x)`}</Tex>, "Chain rule: the next lesson, and all of backprop"],
            [<Tex key="a">{String.raw`\sigma(x) = \frac{1}{1+e^{-x}}`}</Tex>, <Tex key="b">{String.raw`\sigma(x)\,(1-\sigma(x))`}</Tex>, "Peaks at 1/4 when x = 0"],
            [<Tex key="a">{String.raw`\tanh x`}</Tex>, <Tex key="b">{String.raw`1-\tanh^2 x`}</Tex>, "Peaks at 1 when x = 0"],
            [<Tex key="a">{String.raw`\max(0, x)`}</Tex>, <Tex key="b">{String.raw`\mathbb 1[x>0]`}</Tex>, "ReLU: 0 or 1, undefined exactly at 0"],
            [<Tex key="a">{String.raw`\ln(1+e^x)`}</Tex>, <Tex key="b">{String.raw`\sigma(x)`}</Tex>, "Softplus, the smooth ReLU"],
          ]}
        />
        <Callout kind="example" title="The sigmoid derivative in three lines">
          <p>
            <Tex>{String.raw`\sigma(x) = (1+e^{-x})^{-1}`}</Tex>, so by the chain rule{" "}
            <Tex>{String.raw`\sigma'(x) = (1+e^{-x})^{-2}\, e^{-x}`}</Tex>. Split it as{" "}
            <Tex>{String.raw`\frac{1}{1+e^{-x}} \cdot \frac{e^{-x}}{1+e^{-x}} = \sigma(x)\,(1-\sigma(x))`}</Tex>. The product of a number and its
            complement is at most 1/4, reached at σ = 1/2, i.e. x = 0.
          </p>
        </Callout>
      </Section>

      <Section id="non-differentiable" title="Where derivatives break" eyebrow="Core">
        <p>
          A derivative needs the one-sided limits from the left and from the right to exist, be finite and agree. Three classic ways to fail: a{" "}
          <strong>corner</strong> (the limits disagree), a <strong>jump</strong> (the function is not even continuous) and a{" "}
          <strong>vertical tangent</strong> (the limit is infinite).
        </p>
        <WhereDerivativesFail />
        <p>
          Differentiable implies continuous, but not the other way around: |x| is continuous everywhere and still has no derivative at 0. In ML the
          most famous corner is ReLU at 0, and the second most famous is the L1 penalty |w| at w = 0. In both cases optimizers use a{" "}
          <strong>subgradient</strong>: any slope between the left and right limits is a valid stand-in.
        </p>
        <QuickCheck
          question="Is g(x) = x·|x| differentiable at x = 0?"
          options={["No: it contains |x|, which has a corner at 0", "Yes, and g′(0) = 0", "Yes, and g′(0) = 1", "Only from the right"]}
          answer={1}
          explanation={
            <>
              Use the definition: (g(h) − g(0)) / h = h·|h| / h = |h|, which goes to 0 from both sides. Multiplying by x flattens the corner. In fact
              g′(x) = 2|x| everywhere. A non-smooth ingredient does not automatically make the whole function non-differentiable.
            </>
          }
        />
      </Section>

      <Section id="numerical" title="Derivatives by computer" eyebrow="Advanced">
        <p>
          There are three ways a program can get a derivative: <strong>symbolically</strong> (apply the rules to a formula), <strong>numerically</strong>{" "}
          (plug a small h into the difference quotient) and by <strong>automatic differentiation</strong> (apply the chain rule to every operation the
          program executes, which is what PyTorch and JAX do). Numerical derivatives are too slow and inexact to train with, but they are the standard
          way to test a gradient implementation. Taylor expansion shows how accurate each difference quotient is:
        </p>
        <Formula
          label="Forward vs central differences"
          tex={String.raw`\frac{f(x+h)-f(x)}{h} = f'(x) + \tfrac{h}{2}f''(x) + O(h^2), \qquad \frac{f(x+h)-f(x-h)}{2h} = f'(x) + \tfrac{h^2}{6}f'''(x) + O(h^4)`}
        >
          The central difference cancels the h term, so its truncation error falls like h² instead of h. But a computer stores about 16 significant
          digits (machine epsilon ε ≈ 2.2 × 10⁻¹⁶), and subtracting two nearly equal numbers destroys most of them: that round-off error grows like
          ε/h. The best h balances the two.
        </Formula>
        <FiniteDifferenceError />
        <CompareTable
          head={["", "Symbolic", "Numerical (finite differences)", "Automatic (reverse mode)"]}
          rows={[
            ["Accuracy", "Exact", "Approximate: ~1e−8 to 1e−11 relative in float64", "Exact up to floating point"],
            ["Cost for n parameters", "Expression swell for big programs", "2n function evaluations (central)", "≈ 2–4× one function evaluation"],
            ["Handles loops / branches", "Poorly", "Yes", "Yes"],
            ["Used for", "Deriving formulas by hand", "Gradient checking, black boxes", "Training every neural network"],
          ]}
        />
        <CodeBlock
          title="Gradient checking: compare your gradient with central differences"
          code={`import numpy as np

def grad_check(f, grad_f, x, h=1e-5):
    num = np.zeros_like(x)
    for i in range(x.size):
        e = np.zeros_like(x)
        e.flat[i] = h
        num.flat[i] = (f(x + e) - f(x - e)) / (2 * h)   # central difference
    ana = grad_f(x)
    # relative error: scale-free, so it works for tiny and huge gradients alike
    return np.linalg.norm(ana - num) / max(np.linalg.norm(ana) + np.linalg.norm(num), 1e-12)

f = lambda w: np.sum(np.log1p(np.exp(w)))      # softplus, summed
grad_f = lambda w: 1 / (1 + np.exp(-w))       # its derivative: the sigmoid
x = np.array([-2.0, -0.5, 0.0, 0.7, 3.0])
print(grad_check(f, grad_f, x))   # ~1e-11: correct.  > 1e-3 would mean a bug`}
          highlightLines={[8, 11]}
        />
        <Callout kind="pitfall">
          <p>
            Run gradient checks in float64, on a few random parameter coordinates, with dropout and other randomness switched off. Kinks such as ReLU
            at 0 can produce false alarms when x ± h straddles the kink, so check at points away from them.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Definition", body: "f′(x) = lim (f(x+h) − f(x))/h: the limit of secant slopes, the slope of the tangent, the instantaneous rate." },
            { title: "Local linearity", body: "f(x+h) ≈ f(x) + f′(x)h for small h. Gradient descent, Newton and backprop all rest on it." },
            { title: "Reading f′", body: "Sign = rising or falling, size = steepness, zeros = flat spots where extrema can be." },
            { title: "When it fails", body: "Corners (|x|, ReLU), jumps, vertical tangents. Differentiable ⇒ continuous, not conversely. Use subgradients at kinks." },
            { title: "ML derivatives", body: "σ′ = σ(1−σ) ≤ 1/4, tanh′ = 1 − tanh² ≤ 1, ReLU′ ∈ {0, 1}, softplus′ = σ, (ln x)′ = 1/x." },
            { title: "Numerics", body: "Central differences, error O(h²); h ≈ 1e−5 in float64. Relative error ≲ 1e−7 means your gradient is right." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a derivative? What does f′(2) = 3 mean in plain words?",
            a: (
              <p>
                It is the limit of the difference quotient (f(x+h) − f(x))/h as h → 0: the instantaneous rate of change, or the slope of the tangent
                line. f′(2) = 3 means that near x = 2 the output changes about 3 times as fast as the input: nudge x by 0.01 and f moves by about
                +0.03. For a loss function, it says which way and how strongly to move a parameter.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Derive the derivative of the sigmoid. Why does its maximum value matter for deep networks?",
            a: (
              <p>
                σ(x) = 1/(1 + e⁻ˣ), so σ′(x) = e⁻ˣ/(1 + e⁻ˣ)² = σ(x)(1 − σ(x)). It peaks at 1/4 when x = 0 and is nearly 0 for large |x| (saturation).
                Backprop multiplies one such factor per layer, so a stack of sigmoids shrinks gradients by at least 4× per layer: vanishing gradients.
                That is a big reason ReLU (derivative exactly 1 on its active side) replaced sigmoids in hidden layers.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is ReLU differentiable? What do deep learning frameworks do at 0, and does it matter?",
            a: (
              <p>
                No: at 0 the left slope is 0 and the right slope is 1, a corner. Frameworks return a subgradient, conventionally ReLU′(0) = 0 (any value
                in [0, 1] is valid). It rarely matters because a pre-activation landing exactly on 0.0 in floating point is very unlikely, and SGD with
                subgradients still converges for such piecewise-linear functions.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Show that differentiable implies continuous. Is the converse true?",
            a: (
              <p>
                Write f(x+h) − f(x) = h · [(f(x+h) − f(x))/h]. As h → 0 the bracket tends to f′(x), a finite number, and h tends to 0, so the product
                tends to 0, i.e. f(x+h) → f(x). The converse is false: |x| is continuous but has a corner at 0. Weierstrass even built a function that
                is continuous everywhere and differentiable nowhere.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the derivative of xˣ?",
            a: (
              <p>
                Neither the power rule (exponent not constant) nor the exponential rule (base not constant) applies. Rewrite xˣ = e^(x ln x) and use
                the chain rule: d/dx = e^(x ln x) · (ln x + 1) = xˣ(ln x + 1). The same &quot;take logs first&quot; trick is why we maximize
                log-likelihoods: products become sums.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why use central differences rather than forward differences, and how do you pick h?",
            a: (
              <p>
                Taylor expansion gives forward error ≈ (h/2)f″, which is O(h), and central error ≈ (h²/6)f‴, which is O(h²). Round-off adds about
                ε|f|/h. Minimizing the sum gives h ≈ √ε ≈ 1e−8 for forward (error ~1e−8) and h ≈ ∛ε ≈ 1e−5 for central (error ~1e−10 to 1e−11), so
                central differences with h ≈ 1e−5 in float64 are the standard choice. Going smaller makes the estimate worse, not better.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You hand-wrote the backward pass of a custom layer. How do you convince yourself it is correct?",
            a: (
              <p>
                Gradient checking. In float64, pick a small random input, compute the analytic gradient and a central-difference estimate for each
                (or a random subset of) parameters, and compare with the relative error ‖g_a − g_n‖ / (‖g_a‖ + ‖g_n‖). Around 1e−7 or less is
                correct; 1e−4 is suspicious; 1e−2 or more is a bug. Disable dropout and other randomness, avoid points right at kinks (ReLU, max), check
                the loss including regularization, and test on tiny shapes so the loop is cheap. Libraries ship this as{" "}
                <code>torch.autograd.gradcheck</code>.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "The L1 penalty λ|w| is not differentiable at w = 0. How do optimizers handle it, and why does that produce exact zeros?",
            a: (
              <p>
                At w = 0 the subdifferential of λ|w| is the whole interval [−λ, λ]. The optimality condition for a coordinate becomes &quot;0 ∈
                ∂loss/∂w + λ·∂|w|&quot;, which holds at w = 0 whenever |∂loss/∂w| ≤ λ, so a whole range of data gradients is balanced by sitting
                exactly at 0. Proximal gradient (ISTA) and coordinate descent implement this with soft-thresholding, w ← sign(z)·max(|z| − ηλ, 0),
                which snaps small weights to exactly 0. Plain subgradient descent instead jitters around 0 without hitting it, which is why Lasso
                solvers don&apos;t use it.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
