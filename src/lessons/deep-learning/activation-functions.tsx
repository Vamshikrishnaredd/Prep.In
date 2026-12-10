import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ActivationExplorer, ActivationShapes, DeadReluLab, LinearCollapse } from "./widgets/activation-functions";

export default function ActivationFunctions() {
  return (
    <>
      <Lead>
        <p>
          The activation function is the only thing that makes a neural network more than a linear model. Interviewers ask about it because
          the choice explains a lot of deep-learning history: why sigmoid networks wouldn&apos;t train, why ReLU took over, why units die, and
          why transformers use GELU. After this lesson you&apos;ll know each function&apos;s shape and derivative by heart, and be able to say what
          goes wrong with each.
        </p>
      </Lead>

      <Section id="why-nonlinearity" title="Without a bend, depth is useless" eyebrow="Basics">
        <p>
          A layer computes <Tex>{String.raw`W\mathbf x + \mathbf b`}</Tex>. Feed one layer into another without anything in between and the algebra
          collapses:
        </p>
        <Formula
          label="Two linear layers are one linear layer"
          tex={String.raw`W_2(W_1\mathbf x + \mathbf b_1) + \mathbf b_2 = \underbrace{(W_2W_1)}_{W}\,\mathbf x + \underbrace{(W_2\mathbf b_1 + \mathbf b_2)}_{\mathbf b}`}
        >
          By induction, any stack of linear layers equals a single linear layer. A 100-layer linear network can only draw straight decision
          boundaries, exactly like logistic regression.
        </Formula>
        <LinearCollapse />
        <p>
          An activation function <Tex>f</Tex> applied elementwise after each layer, <Tex>{String.raw`\mathbf h = f(W\mathbf x + \mathbf b)`}</Tex>,
          breaks the collapse. Even ReLU, which is linear on each side of zero, folds space along a hyperplane per unit, and stacking folds is
          what lets networks carve out complicated regions.
        </p>
        <QuickCheck
          question="A 20-layer MLP has no activation functions in its hidden layers and a sigmoid on the single output. What model is this equivalent to?"
          options={["A 20-layer neural network", "Logistic regression", "A decision tree of depth 20", "A degree-20 polynomial classifier"]}
          answer={1}
          explanation={
            <>
              The 20 linear layers multiply out to one matrix and one bias, so the output is <Tex>{String.raw`\sigma(\mathbf w^\top\mathbf x + b)`}</Tex>
              : logistic regression, with a linear decision boundary, just parameterized wastefully (and with a harder optimization problem).
            </>
          }
        />
      </Section>

      <Section id="the-zoo" title="The activation zoo" eyebrow="Core">
        <p>
          Two things matter about an activation: the <strong>shape</strong> f(x), which decides what functions the network can build, and the{" "}
          <strong>derivative</strong> f′(x), which multiplies every gradient flowing backward through the unit. Explore both:
        </p>
        <ActivationExplorer />
        <CompareTable
          head={["Function", "Formula", "Range", "Derivative", "Use / watch out"]}
          rows={[
            ["Sigmoid", "1 / (1 + e⁻ˣ)", "(0, 1)", "σ(x)(1 − σ(x)) ≤ 0.25", "Binary outputs and gates. Saturates; not zero-centered."],
            ["tanh", "(eˣ − e⁻ˣ)/(eˣ + e⁻ˣ)", "(−1, 1)", "1 − tanh²(x) ≤ 1", "RNN/LSTM states. Zero-centered but saturates."],
            ["ReLU", "max(0, x)", "[0, ∞)", "0 or 1", "Default for MLPs and CNNs. Units can die."],
            ["Leaky ReLU", "x if x > 0 else αx", "ℝ", "α or 1", "No dead units; α is one more knob (default 0.01)."],
            ["ELU", "x if x > 0 else eˣ − 1", "(−1, ∞)", "1 or eˣ", "Smooth, mean activation nearer 0. Costs an exp."],
            ["GELU", "x · Φ(x)", "≈ [−0.17, ∞)", "Φ(x) + x φ(x)", "BERT, GPT. Smooth, slightly non-monotonic."],
            ["Softplus", "log(1 + eˣ)", "(0, ∞)", "σ(x)", "Positive outputs (variances, rates). Rare in hidden layers."],
          ]}
          caption="Φ and φ are the standard normal CDF and density. SiLU / Swish, x·σ(x), behaves much like GELU and is used in EfficientNet and (gated, as SwiGLU) in LLaMA-style transformers."
        />
        <SubHeading>Saturation: why sigmoid networks wouldn&apos;t train</SubHeading>
        <p>
          Backpropagation multiplies local derivatives along the path from the loss to a weight. Every sigmoid on that path contributes a factor
          of at most 1/4:
        </p>
        <Formula
          label="The sigmoid's derivative"
          tex={String.raw`\sigma'(x) = \sigma(x)\,\big(1-\sigma(x)\big) \le \tfrac14, \qquad \frac{\partial L}{\partial \mathbf h_1} = \frac{\partial L}{\partial \mathbf h_n}\prod_{k=2}^{n} \operatorname{diag}\!\big(f'(\mathbf z_k)\big)\,W_k`}
        >
          The product of terms <Tex>{String.raw`p(1-p)`}</Tex> peaks at <Tex>p = 1/2</Tex>, i.e. x = 0. Ten sigmoid layers scale the gradient by at
          most <Tex>{String.raw`0.25^{10} \approx 10^{-6}`}</Tex> (unless the weights are large, which brings its own problems), and units pushed far
          from zero contribute almost exactly 0. The early layers simply stop learning.
        </Formula>
        <QuickCheck
          question="A unit's pre-activation is x = 6. Which activation lets the most gradient through?"
          options={["Sigmoid", "tanh", "ReLU", "They're all about the same"]}
          answer={2}
          explanation={
            <>
              ReLU&apos;s slope is exactly 1 for any positive input. At x = 6 the sigmoid&apos;s slope is σ(6)(1 − σ(6)) ≈ 0.0025 and tanh&apos;s is 1 −
              tanh²(6) ≈ 0.000025: both saturated. Non-saturation on the positive side is the main reason ReLU replaced them in deep networks.
            </>
          }
        />
        <Callout kind="intuition" title="Why zero-centered outputs help">
          <p>
            If every input to a neuron is positive (as with sigmoid outputs), then each weight gradient <Tex>{String.raw`\partial L/\partial w_i = \delta\, x_i`}</Tex>{" "}
            has the same sign as the shared upstream term δ. All the neuron&apos;s weights must go up together or down together, so reaching a target
            that needs some up and some down takes a zig-zag path. tanh, ELU and normalization layers avoid this.
          </p>
        </Callout>
      </Section>

      <Section id="dead-relu" title="Dead ReLUs" eyebrow="Core">
        <p>
          ReLU fixes saturation on the positive side by having no slope at all on the negative side. If a unit&apos;s pre-activation{" "}
          <Tex>{String.raw`\mathbf w^\top\mathbf x + b`}</Tex> is negative for <em>every</em> input in the data, its output is always 0, its local
          derivative is always 0, and so are the gradients of all its incoming weights. Gradient descent can never move it again: the unit is
          dead.
        </p>
        <DeadReluLab />
        <p>
          The usual cause is a learning rate that&apos;s too high (one big step throws biases far negative) or a bad initialization. In practice
          you detect it by logging the fraction of units that are zero for a whole batch, per layer. Fixes:
        </p>
        <ul>
          <li>Lower the learning rate, or use warmup so the first large-gradient steps are small.</li>
          <li>Use He initialization (and sometimes a small positive bias) so units start active on about half the inputs.</li>
          <li>Switch to Leaky ReLU, ELU or GELU, which never have an exactly-zero slope everywhere.</li>
          <li>Add batch normalization, which re-centers pre-activations so they can&apos;t drift entirely negative.</li>
        </ul>
        <Callout kind="note">
          <p>
            Some zeros are a feature, not a bug: for any one input, about half the ReLUs in a layer are typically off. This <em>sparsity</em> is
            cheap and works well. A unit is only a problem when it is off for <em>all</em> inputs.
          </p>
        </Callout>
      </Section>

      <Section id="shapes" title="What shapes can a network draw?" eyebrow="Advanced">
        <p>
          The activation sets the &quot;brush&quot; a network paints with. A one-hidden-layer network on a scalar input computes{" "}
          <Tex>{String.raw`\hat y(x) = \sum_j v_j\, f(w_j x + b_j) + c`}</Tex>: a weighted sum of shifted, stretched copies of f. With ReLU each copy is a
          hinge with its kink at <Tex>{String.raw`x = -b_j/w_j`}</Tex>, so the sum is <strong>piecewise linear</strong>. With tanh or GELU it is smooth.
        </p>
        <ActivationShapes />
        <QuickCheck
          question="A ReLU network with one hidden layer of 8 units takes a single scalar input. At most how many kinks (slope changes) can its output have?"
          options={["2", "8", "16", "256"]}
          answer={1}
          explanation={
            <>
              Each hidden unit switches on or off at exactly one input value, <Tex>{String.raw`-b_j/w_j`}</Tex>, and that is the only place the sum can
              change slope. So at most 8 kinks and 9 linear pieces. Depth changes the picture: stacking layers can multiply the number of linear
              regions, which grows exponentially with depth but only polynomially with width.
            </>
          }
        />
        <p>
          A useful consequence: ReLU networks extrapolate <em>linearly</em>. Far from the training data the output keeps growing along the last
          linear piece, which is one reason ReLU classifiers can be very confident on inputs that look nothing like what they were trained on.
        </p>
      </Section>

      <Section id="in-practice" title="Choosing an activation" eyebrow="In practice">
        <ul>
          <li>
            <strong>Hidden layers of MLPs and CNNs:</strong> ReLU (with He init) is the safe default. Try Leaky ReLU or GELU if you see dead units.
          </li>
          <li>
            <strong>Transformers:</strong> GELU (BERT, GPT-2/3) or SwiGLU (LLaMA, PaLM) in the feed-forward blocks.
          </li>
          <li>
            <strong>Recurrent cells:</strong> tanh for the state, sigmoid for the gates (a gate is a soft switch between 0 and 1).
          </li>
          <li>
            <strong>Output layer:</strong> nothing for regression, sigmoid for binary or multi-label, softmax for one-of-K classes. In PyTorch, pass
            raw logits to <code>BCEWithLogitsLoss</code> / <code>CrossEntropyLoss</code>, which apply the sigmoid/softmax internally in a numerically
            stable way.
          </li>
        </ul>
        <CodeBlock
          title="Activations and their slopes in PyTorch"
          code={`import torch
import torch.nn as nn
import torch.nn.functional as F

x = torch.linspace(-4, 4, 9, requires_grad=True)   # -4, -3, ..., 4
acts = {"sigmoid": torch.sigmoid, "tanh": torch.tanh, "relu": F.relu,
        "leaky": lambda t: F.leaky_relu(t, 0.01), "elu": F.elu,
        "gelu": F.gelu, "softplus": F.softplus}
for name, f in acts.items():
    (slope,) = torch.autograd.grad(f(x).sum(), x)   # elementwise f'(x)
    print(f"{name:8s} max slope on the grid: {slope.max():.3f}")

mlp = nn.Sequential(
    nn.Linear(784, 256), nn.ReLU(),
    nn.Linear(256, 256), nn.GELU(),
    nn.Linear(256, 10),             # no activation: logits for CrossEntropyLoss
)`}
          output={`sigmoid  max slope on the grid: 0.250
tanh     max slope on the grid: 1.000
relu     max slope on the grid: 1.000
leaky    max slope on the grid: 1.000
elu      max slope on the grid: 1.000
gelu     max slope on the grid: 1.085
softplus max slope on the grid: 0.982`}
        />
        <p>
          GELU&apos;s slope slightly exceeds 1 (its true maximum is about 1.13 at x = √2), and softplus&apos; slope is just σ(x), here σ(4) ≈ 0.982.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Why activations", body: "Without them, any stack of layers collapses to one linear map: W₂(W₁x + b₁) + b₂ = Wx + b." },
            { title: "Sigmoid / tanh", body: "Saturate for large |x|. σ′ ≤ 0.25, so deep sigmoid nets vanish. tanh = 2σ(2x) − 1 is zero-centered." },
            { title: "ReLU", body: "Slope 1 for x > 0: no saturation, cheap, sparse. Slope 0 for x < 0: units can die (off for all inputs)." },
            { title: "Fixing dead units", body: "Lower LR / warmup, He init, Leaky ReLU / ELU / GELU, batch norm. Monitor the fraction of always-zero units." },
            { title: "Shapes", body: "ReLU nets are piecewise linear (one kink per unit per layer in 1D); tanh/GELU nets are smooth." },
            { title: "Defaults", body: "ReLU for MLP/CNN, GELU or SwiGLU for transformers, sigmoid/softmax only at outputs and gates." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why do neural networks need non-linear activation functions?",
            a: (
              <p>
                Because compositions of linear maps are linear: <Tex>{String.raw`W_2(W_1x+b_1)+b_2 = (W_2W_1)x + (W_2b_1+b_2)`}</Tex>. Without a
                non-linearity every deep network is equivalent to a single layer and can only represent linear functions (linear decision
                boundaries). Non-linear activations let each layer bend or fold the representation so later layers can separate classes that
                weren&apos;t linearly separable.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why is ReLU preferred over sigmoid for hidden layers?",
            a: (
              <p>
                Its slope is exactly 1 for positive inputs, so gradients pass through active units without shrinking, while the sigmoid&apos;s slope
                is at most 0.25 and near 0 when saturated, causing vanishing gradients in deep stacks. ReLU is also cheaper (no exp), produces
                sparse activations, and empirically trains deep networks much faster (AlexNet reported about 6× faster convergence than tanh).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the dying ReLU problem? How would you detect and fix it?",
            a: (
              <p>
                A ReLU unit whose pre-activation is negative for every training input outputs 0 everywhere and gets exactly zero gradient, so it
                can never recover. It&apos;s usually caused by a too-large learning rate or poor initialization pushing biases very negative. Detect
                it by tracking, per layer, the fraction of units that are zero across an entire batch or epoch. Fix with a smaller learning rate or
                warmup, He init, Leaky ReLU / ELU / GELU, or batch norm.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Which activation goes on the output layer for regression, binary classification, multi-class, and multi-label problems?",
            a: (
              <p>
                Regression: none (identity), possibly softplus/exp if the target must be positive. Binary: sigmoid. Multi-class (exactly one label):
                softmax. Multi-label (any subset): one independent sigmoid per label. In practice you output logits and use{" "}
                <code>BCEWithLogitsLoss</code> or <code>CrossEntropyLoss</code>, which fuse the activation into the loss for numerical stability.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the derivative of the sigmoid and show that it never exceeds 1/4. How is tanh related?",
            a: (
              <p>
                <Tex>{String.raw`\sigma(x) = (1+e^{-x})^{-1}`}</Tex> so <Tex>{String.raw`\sigma'(x) = e^{-x}/(1+e^{-x})^2 = \sigma(x)(1-\sigma(x))`}</Tex>. With{" "}
                <Tex>{String.raw`p = \sigma(x) \in (0,1)`}</Tex>, <Tex>{String.raw`p(1-p)`}</Tex> is maximized at p = 1/2, giving 1/4 at x = 0. And{" "}
                <Tex>{String.raw`\tanh(x) = 2\sigma(2x) - 1`}</Tex>, so <Tex>{String.raw`\tanh'(x) = 4\sigma'(2x) = 1-\tanh^2(x) \le 1`}</Tex>: four times
                steeper at the origin and zero-centered, but saturating the same way.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why do transformers use GELU instead of ReLU?",
            a: (
              <p>
                <Tex>{String.raw`\text{GELU}(x) = x\,\Phi(x)`}</Tex> is a smooth version of ReLU: it has non-zero gradient for slightly negative inputs (no
                hard dead zone), is differentiable everywhere, and is slightly non-monotonic (a dip to about −0.17). It can be read as the expected
                value of <Tex>x</Tex> multiplied by a random mask that keeps it with probability <Tex>{String.raw`\Phi(x)`}</Tex>, so larger inputs are
                more likely to pass. Empirically it trained BERT and GPT slightly better; newer LLMs often use SwiGLU, a gated SiLU variant, for the
                same reasons.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A ReLU network is a piecewise-linear function. What are the consequences?",
            a: (
              <p>
                The input space is partitioned into linear regions; within each the network is an affine map. In 1D a single hidden layer of H
                units gives at most H kinks; depth can make the number of regions grow exponentially, which is part of why depth is expressive.
                Outside the data the function continues along its outermost linear pieces, so outputs (and logits) grow without bound as you move
                away: ReLU classifiers become arbitrarily confident far from the training distribution, which matters for out-of-distribution
                detection. It also means gradients w.r.t. the input are piecewise constant.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
