import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { MarginMistakes, NeuronPlayground, PerceptronTrainer, SeparateItYourself } from "./widgets/neuron-perceptron";

export default function NeuronPerceptron() {
  return (
    <>
      <Lead>
        <p>
          Every deep network is built from one tiny unit: multiply inputs by weights, add a bias, pass the sum through a function. Interviewers
          start here because it exposes whether you understand the geometry (a neuron is a line, or a hyperplane), the learning rule, and the
          famous limit that forced us to stack neurons into layers. By the end you&apos;ll be able to draw a neuron&apos;s decision boundary from its
          weights, run the perceptron algorithm by hand, and prove why XOR needs a hidden layer.
        </p>
      </Lead>

      <Section id="the-neuron" title="What one neuron computes" eyebrow="Basics">
        <p>
          A neuron takes an input vector <Tex>{String.raw`\mathbf x`}</Tex>, computes a weighted sum plus a bias, and applies an{" "}
          <strong>activation function</strong> <Tex>f</Tex>:
        </p>
        <Formula
          label="A single neuron"
          tex={String.raw`z = \mathbf w^\top \mathbf x + b = \sum_{i=1}^{d} w_i x_i + b, \qquad \hat y = f(z)`}
          where={[
            [String.raw`\mathbf w`, "weights: how much each input matters, and in which direction"],
            [String.raw`b`, "bias: shifts the threshold"],
            [String.raw`z`, "pre-activation (also called the logit)"],
            [String.raw`f`, "step for a perceptron, sigmoid for logistic regression, ReLU in hidden layers"],
          ]}
        />
        <p>
          The original <strong>perceptron</strong> (Rosenblatt, 1958) uses a hard step: output 1 if <Tex>z \ge 0</Tex>, else 0. Swap the step for
          a sigmoid and the same neuron becomes logistic regression, with a probability instead of a hard label. Play with both:
        </p>
        <NeuronPlayground />
        <p>
          The set of inputs where <Tex>z = 0</Tex> is a line in 2D (a plane in 3D, a hyperplane in general). Three facts fall out of the formula and
          are worth saying out loud in an interview:
        </p>
        <ul>
          <li>
            <strong>w is perpendicular to the boundary</strong> and points toward the positive side. Changing the direction of w rotates the line.
          </li>
          <li>
            <strong>b slides the line</strong> without rotating it. Without a bias every boundary would have to pass through the origin.
          </li>
          <li>
            <strong>z measures distance</strong>: the signed distance from x to the line is <Tex>{String.raw`z/\lVert\mathbf w\rVert`}</Tex>. A
            larger <Tex>{String.raw`\lVert \mathbf w\rVert`}</Tex> at the same distance means a larger |z|, so a sharper sigmoid.
          </li>
        </ul>
        <Formula
          label="Signed distance from a point to the boundary"
          tex={String.raw`d(\mathbf x) = \frac{\mathbf w^\top \mathbf x + b}{\lVert \mathbf w \rVert}, \qquad \text{boundary } \{\mathbf x : \mathbf w^\top\mathbf x + b = 0\} \text{ is at distance } \frac{|b|}{\lVert\mathbf w\rVert} \text{ from the origin}`}
        />
        <QuickCheck
          question="You multiply all the weights and the bias of a sigmoid neuron by 3. What happens?"
          options={[
            "The boundary moves 3× farther from the origin",
            "The boundary stays exactly where it is, but the sigmoid's transition across it becomes 3× steeper",
            "The boundary rotates",
            "Nothing at all changes, including the probabilities",
          ]}
          answer={1}
          explanation={
            <>
              The boundary is the solution set of <Tex>{String.raw`\mathbf w^\top\mathbf x + b = 0`}</Tex>, and multiplying the equation by 3 doesn&apos;t
              change its solutions. But every z is now 3× larger, so probabilities are pushed toward 0 and 1: the model is more confident. This is
              why, on separable data, unregularized logistic regression keeps growing <Tex>{String.raw`\lVert\mathbf w\rVert`}</Tex> forever.
            </>
          }
        />
        <Callout kind="note" title="The biological analogy (briefly)">
          <p>
            Dendrites collect signals from other neurons, synapse strengths act like weights, the cell body sums the input, and the neuron fires
            if the total crosses a threshold (our bias plus a step). That&apos;s where the analogy ends: real neurons spike over time, have
            nonlinear dendrites and learn with local rules, not backpropagation. Treat it as a mnemonic, not a model.
          </p>
        </Callout>
      </Section>

      <Section id="perceptron-rule" title="The perceptron learning rule" eyebrow="Core">
        <p>
          How do we find good weights automatically? Rosenblatt&apos;s rule is almost embarrassingly simple. Use labels{" "}
          <Tex>{String.raw`y \in \{-1, +1\}`}</Tex> so that &quot;correct&quot; means <Tex>{String.raw`y\,z > 0`}</Tex>:
        </p>
        <StepsList
          items={[
            { title: "Start anywhere", body: "Initialize w and b (often to zero)." },
            {
              title: "Visit the points one at a time",
              body: (
                <>
                  Compute <Tex>{String.raw`z = \mathbf w^\top \mathbf x_i + b`}</Tex>. If <Tex>{String.raw`y_i z > 0`}</Tex> the point is correct: do
                  nothing.
                </>
              ),
            },
            {
              title: "On a mistake, nudge toward the point's label",
              body: <Tex>{String.raw`\mathbf w \leftarrow \mathbf w + \eta\, y_i \mathbf x_i, \qquad b \leftarrow b + \eta\, y_i`}</Tex>,
            },
            { title: "Stop after a full pass with zero mistakes", body: "Every point is then on its correct side." },
          ]}
        />
        <PerceptronTrainer />
        <Callout kind="intuition">
          <p>
            Why does the update help? After it, the same point scores{" "}
            <Tex>{String.raw`y_i\big((\mathbf w + \eta y_i \mathbf x_i)^\top \mathbf x_i + b + \eta y_i\big) = y_i z_i + \eta\,(\lVert\mathbf x_i\rVert^2 + 1)`}</Tex>
            . Since <Tex>{String.raw`y_i^2 = 1`}</Tex>, its margin goes up by a positive amount. One update may not fix the point completely, and it
            can break other points, but every mistake pushes w toward the data that caused it.
          </p>
        </Callout>
        <CodeBlock
          title="The perceptron in a dozen lines of NumPy"
          code={`import numpy as np

def perceptron(X, y, eta=1.0, epochs=100):
    """X: (n, d) features, y: labels in {-1, +1}. Returns (w, b)."""
    w, b = np.zeros(X.shape[1]), 0.0
    for _ in range(epochs):
        mistakes = 0
        for xi, yi in zip(X, y):
            if yi * (xi @ w + b) <= 0:   # wrong side, or exactly on the line
                w += eta * yi * xi
                b += eta * yi
                mistakes += 1
        if mistakes == 0:                 # a clean pass: converged
            break
    return w, b`}
          highlightLines={[9, 10, 11]}
        />
        <p>
          It is the ancestor of stochastic gradient descent: the update is exactly an SGD step on the <strong>perceptron loss</strong>{" "}
          <Tex>{String.raw`\max(0, -y\,z)`}</Tex>, which is zero for correct points and grows linearly with how wrong a mistake is.
        </p>
      </Section>

      <Section id="xor" title="AND and OR, yes. XOR, never." eyebrow="Core">
        <p>
          A single neuron can only ever draw one straight boundary. Some functions are fine with that: <strong>AND</strong> and{" "}
          <strong>OR</strong> are <em>linearly separable</em>. <strong>XOR</strong> (output 1 when exactly one input is 1) puts the two
          &quot;1&quot; corners diagonally opposite each other. Try to separate it:
        </p>
        <SeparateItYourself />
        <p>
          In 1969 Minsky and Papert used exactly this argument to show the limits of single-layer perceptrons, and funding for neural networks
          dried up for over a decade. The fix was known in principle: <strong>stack neurons</strong>. A hidden layer computes several half-planes,
          and the next layer combines them. For XOR, with step activations:
        </p>
        <Formula
          label="XOR from three perceptrons"
          tex={String.raw`h_1 = \text{step}(x_1 + x_2 - 0.5)\ (\text{OR}),\quad h_2 = \text{step}(-x_1 - x_2 + 1.5)\ (\text{NAND}),\quad \hat y = \text{step}(h_1 + h_2 - 1.5)\ (\text{AND})`}
        >
          Check (1, 1): <Tex>h_1 = 1</Tex>, <Tex>{String.raw`h_2 = \text{step}(-0.5) = 0`}</Tex>, so{" "}
          <Tex>{String.raw`\hat y = \text{step}(-0.5) = 0`}</Tex>. Check (0, 1): <Tex>h_1 = h_2 = 1</Tex>, so{" "}
          <Tex>{String.raw`\hat y = \text{step}(0.5) = 1`}</Tex>.
        </Formula>
        <QuickCheck
          question="Which of these two-input boolean functions can a single perceptron NOT compute?"
          options={["NAND", "x₁ AND (NOT x₂)", "XNOR (output 1 when x₁ = x₂)", "Constant 1"]}
          answer={2}
          explanation={
            <>
              XNOR is just XOR with the labels flipped, so it has the same diagonal pattern and the same impossibility proof. Of all 16 boolean
              functions of two inputs, exactly two are not linearly separable: XOR and XNOR. The others, including &quot;x₁ AND NOT x₂&quot; (one
              corner on its own), are a single line away.
            </>
          }
        />
        <p>
          The hidden layer is not the only fix. You can also <strong>engineer a feature</strong>: add <Tex>x_1 x_2</Tex> as a third input and XOR
          becomes separable, e.g. <Tex>{String.raw`z = x_1 + x_2 - 2x_1x_2 - 0.5`}</Tex>. Neural networks automate that step: hidden layers{" "}
          <em>learn</em> the features that make the problem linearly separable for the final neuron.
        </p>
        <CodeBlock
          title="A neuron and an XOR network in PyTorch"
          code={`import torch
import torch.nn as nn

neuron = nn.Sequential(nn.Linear(2, 1), nn.Sigmoid())   # sigma(w.x + b)
neuron[0].weight.shape, neuron[0].bias.shape              # (1, 2), (1,)

X = torch.tensor([[0., 0.], [0., 1.], [1., 0.], [1., 1.]])
y = torch.tensor([[0.], [1.], [1.], [0.]])                # XOR

net = nn.Sequential(nn.Linear(2, 4), nn.Tanh(), nn.Linear(4, 1))  # one hidden layer
opt = torch.optim.Adam(net.parameters(), lr=0.05)
for step in range(1000):
    loss = nn.functional.binary_cross_entropy_with_logits(net(X), y)
    opt.zero_grad()
    loss.backward()
    opt.step()

(net(X) > 0).int().squeeze()   # tensor([0, 1, 1, 0])`}
          highlightLines={[10]}
        />
        <Callout kind="pitfall">
          <p>
            With exactly 2 hidden units, gradient training on XOR gets stuck in a bad local minimum for some random seeds, even though a
            2-unit solution exists. A few extra hidden units make the loss landscape much friendlier. Over-parameterization helps optimization, a
            theme that returns in deep learning.
          </p>
        </Callout>
      </Section>

      <Section id="convergence" title="When does the perceptron converge?" eyebrow="Advanced">
        <p>
          If the data are linearly separable, the perceptron is <em>guaranteed</em> to stop, and the number of mistakes is bounded by a quantity
          that only depends on the geometry of the data, not on the number of points or the dimension:
        </p>
        <Formula
          label="Perceptron convergence theorem (Novikoff, 1962)"
          tex={String.raw`\text{If } \lVert\mathbf x_i\rVert \le R \text{ and some unit } \mathbf u \text{ has } y_i\,\mathbf u^\top\mathbf x_i \ge \gamma > 0 \text{ for all } i, \text{ then } \#\text{mistakes} \le \left(\frac{R}{\gamma}\right)^2`}
          where={[
            [String.raw`R`, "radius of the data"],
            [String.raw`\gamma`, "margin: distance from the closest point to a separating hyperplane"],
          ]}
        >
          Proof sketch, starting from <Tex>{String.raw`\mathbf w_0 = 0`}</Tex> with <Tex>\eta = 1</Tex>: each mistake increases{" "}
          <Tex>{String.raw`\mathbf w^\top\mathbf u`}</Tex> by at least <Tex>\gamma</Tex>, so after k mistakes{" "}
          <Tex>{String.raw`\mathbf w_k^\top\mathbf u \ge k\gamma`}</Tex>. Each mistake increases <Tex>{String.raw`\lVert\mathbf w\rVert^2`}</Tex> by at
          most <Tex>R^2</Tex> (the cross term <Tex>{String.raw`2y\,\mathbf w^\top\mathbf x`}</Tex> is ≤ 0 on a mistake), so{" "}
          <Tex>{String.raw`\lVert\mathbf w_k\rVert \le \sqrt k R`}</Tex>. Cauchy–Schwarz gives <Tex>{String.raw`k\gamma \le \sqrt k R`}</Tex>, i.e.{" "}
          <Tex>{String.raw`k \le R^2/\gamma^2`}</Tex>. (A bias is handled by appending a constant 1 to every x.)
        </Formula>
        <MarginMistakes />
        <p>
          Two practical consequences. If the classes are close together (small margin) training can take many passes. And if the data are{" "}
          <strong>not</strong> separable, there is no guarantee at all: the weights keep cycling. Fixes are the <em>pocket algorithm</em> (keep the
          best weights seen so far), the <em>averaged perceptron</em> (average all weight vectors, which also generalizes better), or switching to
          a smooth convex loss.
        </p>
        <SubHeading>Perceptron vs its descendants</SubHeading>
        <CompareTable
          head={["", "Perceptron", "Logistic regression", "Linear SVM"]}
          rows={[
            ["Output", "Hard label", "Probability σ(z)", "Hard label (signed score)"],
            ["Loss on one point", "max(0, −y z)", "log(1 + e^(−y z))", "max(0, 1 − y z) + λ‖w‖²"],
            ["Which line?", "Any separating line", "Max likelihood (‖w‖ → ∞ on separable data without regularization)", "The maximum-margin line"],
            ["Non-separable data", "Never converges", "Converges to the optimum (convex)", "Converges (convex), slack absorbs errors"],
            ["Training", "Online, mistake-driven", "Gradient descent / Newton", "QP or subgradient descent"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "A neuron", body: "z = w·x + b, ŷ = f(z). Step → perceptron, sigmoid → logistic regression." },
            { title: "Geometry", body: "Boundary w·x + b = 0 is a hyperplane; w is its normal, b shifts it, z/‖w‖ is the signed distance." },
            { title: "Perceptron rule", body: "On a mistake: w += η y x, b += η y. Equivalent to SGD on max(0, −y z)." },
            { title: "Convergence", body: "Separable data: at most (R/γ)² mistakes. Not separable: never settles (use pocket/averaged or a convex loss)." },
            { title: "XOR", body: "Not linearly separable: one neuron can't do it. A hidden layer (OR + NAND → AND) or the feature x₁x₂ fixes it." },
            { title: "Scale", body: "Scaling w and b by c > 0 keeps the boundary but sharpens a sigmoid. From w = 0, η doesn't change the perceptron's mistakes." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does a single artificial neuron compute, and what does it look like geometrically?",
            a: (
              <p>
                It computes <Tex>{String.raw`\hat y = f(\mathbf w^\top\mathbf x + b)`}</Tex>. The weighted sum is an affine function whose zero set is
                a hyperplane; w is the hyperplane&apos;s normal vector, b sets its offset (distance <Tex>{String.raw`|b|/\lVert\mathbf w\rVert`}</Tex>{" "}
                from the origin). With a step activation it&apos;s a linear classifier; with a sigmoid it outputs a probability that changes only
                with the distance to that hyperplane.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why do neurons need a bias term?",
            a: (
              <p>
                Without b, <Tex>{String.raw`\mathbf w^\top\mathbf x = 0`}</Tex> always passes through the origin, so the model can&apos;t represent a
                threshold like &quot;x₁ + x₂ &gt; 1.5&quot; (needed for AND). The bias is equivalent to a weight on a constant input of 1, which is
                how proofs often absorb it.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Prove that a single perceptron can't learn XOR. How do you fix it?",
            a: (
              <>
                <p>
                  With output 1 iff z &gt; 0: (0,0)→0 needs b ≤ 0; (1,0)→1 needs w₁ + b &gt; 0; (0,1)→1 needs w₂ + b &gt; 0; (1,1)→0 needs w₁ + w₂ + b
                  ≤ 0. Adding the middle two gives w₁ + w₂ + b &gt; −b ≥ 0, contradicting the last. No line works.
                </p>
                <p>
                  Fixes: a hidden layer (e.g. OR and NAND units combined by AND), or a nonlinear feature such as x₁x₂, after which the problem is
                  linearly separable.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What's the difference between a perceptron and logistic regression?",
            a: (
              <p>
                Same model shape (a linear score), different output and loss. The perceptron outputs a hard label and only updates on mistakes
                (loss max(0, −yz)), stopping at any separating line. Logistic regression outputs σ(z), minimizes the log loss on every point
                (correct ones too, weighted by how unconfident they are), has a unique optimum on non-separable data, and gives calibrated-ish
                probabilities. On separable data unregularized logistic regression pushes ‖w‖ to infinity, so you add L2.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What happens if you run the perceptron on data that isn't linearly separable?",
            a: (
              <p>
                It never converges: there is always a misclassified point, so the weights keep changing and typically cycle. The final weights
                depend on where you stop. Remedies: cap the epochs and keep the best weights on a validation set (pocket algorithm), average the
                weight vectors over all steps (averaged perceptron), or use a convex surrogate loss such as hinge or log loss.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "State the perceptron convergence theorem and sketch the proof.",
            a: (
              <p>
                If every <Tex>{String.raw`\lVert\mathbf x_i\rVert \le R`}</Tex> and a unit vector u separates the data with margin γ (
                <Tex>{String.raw`y_i\mathbf u^\top\mathbf x_i \ge \gamma`}</Tex>), the perceptron from w = 0 makes at most (R/γ)² mistakes. Each
                mistake raises <Tex>{String.raw`\mathbf w^\top\mathbf u`}</Tex> by ≥ γ (so ≥ kγ after k mistakes) and raises{" "}
                <Tex>{String.raw`\lVert\mathbf w\rVert^2`}</Tex> by ≤ R² (because <Tex>{String.raw`y\,\mathbf w^\top\mathbf x \le 0`}</Tex> on a
                mistake), so <Tex>{String.raw`\lVert\mathbf w\rVert \le \sqrt k R`}</Tex>. Then <Tex>{String.raw`k\gamma \le \mathbf w^\top\mathbf u \le \lVert\mathbf w\rVert \le \sqrt k R`}</Tex>
                , giving <Tex>{String.raw`k \le R^2/\gamma^2`}</Tex>. Notably the bound is independent of n and of the dimension.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Does the learning rate matter for the perceptron?",
            a: (
              <p>
                Not if you start from w = 0, b = 0. By induction the weights after any sequence of mistakes are η times the sum of{" "}
                <Tex>{String.raw`y_i\mathbf x_i`}</Tex> over those mistakes, so every score z is scaled by η and its sign (the prediction) is
                unchanged. The run makes exactly the same mistakes for any η &gt; 0. With a non-zero initialization η does matter, because it sets
                the size of updates relative to the initial weights.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
