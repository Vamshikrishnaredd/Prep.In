import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { GradientCheck, GraphStepper, TwoLayerBackward, VanishingGradients } from "./widgets/backpropagation";

const NUMPY = `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(64, 3))                 # batch of 64, 3 features
y = (X[:, 0] * X[:, 1] > 0).astype(int)      # a nonlinear rule
Y = np.eye(2)[y]                             # one-hot (64, 2)

W1 = rng.normal(size=(4, 3)) * np.sqrt(2 / 3); b1 = np.zeros(4)
W2 = rng.normal(size=(2, 4)) * np.sqrt(1 / 4); b2 = np.zeros(2)

def softmax(Z):
    Z = Z - Z.max(axis=1, keepdims=True)     # stability
    E = np.exp(Z)
    return E / E.sum(axis=1, keepdims=True)

for step in range(500):
    # ---- forward (cache what backward needs) ----
    Z1 = X @ W1.T + b1                        # (64, 4)
    A1 = np.tanh(Z1)                          # (64, 4)
    Z2 = A1 @ W2.T + b2                       # (64, 2)
    P = softmax(Z2)
    loss = -np.mean(np.sum(Y * np.log(P + 1e-12), axis=1))

    # ---- backward: delta = dL/dz, layer by layer ----
    N = len(X)
    d2 = (P - Y) / N                          # (64, 2)  softmax + cross-entropy
    dW2 = d2.T @ A1                           # (2, 4)   = sum over batch of d2 a1^T
    db2 = d2.sum(axis=0)                      # (2,)
    d1 = (d2 @ W2) * (1 - A1 ** 2)            # (64, 4)  = (W2^T d2) * tanh'(z1)
    dW1 = d1.T @ X                            # (4, 3)
    db1 = d1.sum(axis=0)                      # (4,)

    # ---- SGD update ----
    lr = 0.5
    W1 -= lr * dW1; b1 -= lr * db1
    W2 -= lr * dW2; b2 -= lr * db2
print(round(loss, 3))`;

const TORCH = `import torch

x = torch.tensor([1.5]);  y = torch.tensor([1.0])
w = torch.tensor([0.8], requires_grad=True)
b = torch.tensor([-0.4], requires_grad=True)

a = torch.sigmoid(w * x + b)      # forward: builds the graph as it runs
loss = ((a - y) ** 2).sum()
loss.backward()                    # reverse-mode sweep over that graph

print(w.grad, b.grad)              # dL/dw, dL/db (accumulated into .grad)
# Gradients ACCUMULATE: call optimizer.zero_grad() before each backward().

# Check your own derivation against finite differences:
# torch.autograd.gradcheck(fn, inputs_in_float64)`;

export default function Lesson() {
  return (
    <>
      <Lead>
        Backpropagation is not a new kind of learning. It is the chain rule, applied in an order that reuses work: compute the
        loss going forward, then sweep backward once and get the gradient for every parameter at the cost of roughly one more
        forward pass. This lesson builds it from a single neuron up to a layered network, and shows how to check it and why it
        sometimes fails.
      </Lead>

      <Section id="chain-rule" eyebrow="Basics" title="The chain rule on a computational graph">
        <p>
          Any model is a composition of tiny operations: multiply, add, sigmoid, square. Draw each operation as a node and each
          dependency as an edge, and the gradient of the loss with respect to any node is found by multiplying{" "}
          <strong>local derivatives along paths</strong> and <strong>adding over paths</strong>.
        </p>
        <Formula
          tex={String.raw`\frac{\partial L}{\partial u} \;=\; \sum_{v \,\in\, \text{children}(u)} \frac{\partial L}{\partial v}\cdot\frac{\partial v}{\partial u}`}
          label="Backward rule at one node"
          where={[
            [String.raw`\partial L/\partial v`, "upstream gradient, already computed because v comes later in the graph"],
            [String.raw`\partial v/\partial u`, "local derivative, depends only on the operation at v"],
            [String.raw`\sum`, "fan-out: a node used twice receives two contributions and they add"],
          ]}
        />
        <p>
          Below, a sigmoid neuron with squared error, <Tex>{String.raw`L = (\sigma(wx+b) - y)^2`}</Tex>. Step through it: the
          forward pass fills in blue values, then the backward pass fills in red gradients, one node at a time, always as
          upstream times local.
        </p>
        <GraphStepper />
        <Callout kind="intuition" title="Why the order matters">
          A node can only compute its gradient once every consumer of it has reported in. So the backward pass visits nodes in
          reverse topological order, and each local derivative is computed from values the forward pass already cached. That is
          why training needs memory for activations, not just parameters.
        </Callout>
        <QuickCheck
          question="In the graph above, L = e · e uses e twice. What is the gradient flowing into e?"
          options={["e", "2e", "e²", "1"]}
          answer={1}
          explanation="There are two edges from e to L, each with local derivative e (the other factor). Contributions along parallel edges add: e + e = 2e, matching d(e²)/de. Forgetting the sum over fan-out is a classic bug; try it in the gradient checker below."
        />
      </Section>

      <Section id="why-reverse" eyebrow="Core" title="Why go backward? Reverse-mode autodiff">
        <p>
          There are two ways to apply the chain rule. <strong>Forward mode</strong> pushes one input direction through the
          graph, so getting the full gradient of a scalar loss needs one pass per parameter. <strong>Reverse mode</strong>, which
          is backprop, starts from the single scalar output and gets the gradient with respect to <em>all</em> parameters in one
          sweep.
        </p>
        <CompareTable
          head={["", "Forward mode", "Reverse mode (backprop)"]}
          rows={[
            ["One pass gives", "derivative w.r.t. one input (a Jacobian column)", "derivative of one output w.r.t. all inputs (a Jacobian row)"],
            ["Cost for a scalar loss, P parameters", "about P passes", "about 1 backward pass, a small constant times a forward pass"],
            ["Best when", "few inputs, many outputs", "many inputs, few outputs (every neural net)"],
            ["Memory", "small", "must store intermediate activations"],
          ]}
        />
        <Callout kind="note" title="The cheap gradient principle">
          The backward pass costs a small constant multiple of the forward pass (commonly 2 to 3 times in practice), independent
          of the number of parameters. A model with a billion weights does not need a billion evaluations. This is the reason deep
          learning is feasible at all.
        </Callout>
      </Section>

      <Section id="gradient-check" eyebrow="Core" title="Trust, then verify: gradient checking">
        <p>
          Backprop code is easy to get subtly wrong and the model will still train, just badly. The standard test compares your
          analytic gradient with a finite difference. Central differences are accurate to <Tex>{String.raw`O(h^2)`}</Tex> but
          shrinking <Tex>h</Tex> too far hits floating-point round-off.
        </p>
        <Formula
          tex={String.raw`\frac{\partial L}{\partial \theta} \approx \frac{L(\theta+h)-L(\theta-h)}{2h}, \qquad \text{rel.\ error}=\frac{|g_{\text{bp}}-g_{\text{num}}|}{\max(|g_{\text{bp}}|,|g_{\text{num}}|)}`}
          label="Gradient check"
        />
        <GradientCheck />
        <Callout kind="tip" title="Practical rules">
          Use float64, h around 1e-5 with central differences, and expect relative error below about 1e-6 for smooth models. Run
          it on a tiny network and a few random inputs, with dropout and data augmentation turned off. It is a debugging tool,
          too slow for training because it costs two forward passes per parameter.
        </Callout>
      </Section>

      <Section id="layers" eyebrow="Core" title="Backprop through layers: the δ recursion">
        <p>
          For a layered network, define the error signal at layer <Tex>l</Tex> as <Tex>{String.raw`\delta^{l} = \partial L/\partial z^{l}`}</Tex>. Everything
          else follows from two equations plus a base case at the output.
        </p>
        <Formula
          tex={String.raw`\delta^{l} = \big((W^{l+1})^{\top}\delta^{l+1}\big)\odot \varphi'(z^{l}), \qquad \frac{\partial L}{\partial W^{l}} = \delta^{l}\,(a^{l-1})^{\top}, \qquad \frac{\partial L}{\partial b^{l}}=\delta^{l}`}
          label="Layer equations"
          where={[
            [String.raw`z^{l} = W^{l}a^{l-1}+b^{l}`, "pre-activation, shape (n_l x 1)"],
            [String.raw`\varphi'(z^{l})`, "local slope of the activation, elementwise"],
            [String.raw`\odot`, "elementwise product"],
          ]}
        >
          <p className="text-[14px]">
            Base case with softmax and cross-entropy: <Tex>{String.raw`\delta^{L} = \hat y - y`}</Tex>. Shapes: if <Tex>{String.raw`W^{l}`}</Tex> is{" "}
            <Tex>{String.raw`n_l \times n_{l-1}`}</Tex>, then <Tex>{String.raw`\delta^{l}`}</Tex> is <Tex>{String.raw`n_l\times 1`}</Tex> and the gradient{" "}
            <Tex>{String.raw`\delta^l (a^{l-1})^\top`}</Tex> is <Tex>{String.raw`n_l \times n_{l-1}`}</Tex>, the same shape as the weights.
          </p>
        </Formula>
        <StepsList
          items={[
            { title: "Forward", body: "compute and cache every z and a up to the loss." },
            { title: "Output error", body: "δ at the last layer (p − y for softmax with cross-entropy)." },
            { title: "Weight gradient", body: "outer product of δ with the previous layer's activations." },
            { title: "Propagate", body: "multiply by Wᵀ to send the error back, then gate by φ′." },
            { title: "Repeat", body: "until the first layer. With a batch, sum the outer products (a matrix product) and divide by the batch size." },
          ]}
        />
        <TwoLayerBackward />
        <Callout kind="pitfall" title="Where gradients get blocked">
          The factor φ′(z) multiplies the error at every layer. A ReLU unit with z &lt; 0 passes exactly zero, and a saturated
          sigmoid or tanh passes almost zero. Try switching the activation above and watch δ¹ shrink or vanish for some units.
        </Callout>
        <QuickCheck
          question="W² is 2×4, δ² is 2×1, and a¹ is 4×1. What is the shape of ∂L/∂W² = δ²(a¹)ᵀ, and of W²ᵀδ²?"
          options={["2×4 and 4×1", "4×2 and 2×1", "2×1 and 4×1", "4×4 and 4×1"]}
          answer={0}
          explanation="(2×1)(1×4) = 2×4, matching W². Wᵀ is 4×2, so Wᵀδ² is (4×2)(2×1) = 4×1, one error entry per hidden unit."
        />
      </Section>

      <Section id="vanishing" eyebrow="Advanced" title="Vanishing and exploding gradients">
        <p>
          Unrolling the recursion, <Tex>{String.raw`\delta^{1}`}</Tex> is a product of many{" "}
          <Tex>{String.raw`W^\top`}</Tex> and <Tex>{String.raw`\mathrm{diag}(\varphi')`}</Tex> factors. If each factor shrinks the signal
          a little, the product shrinks exponentially with depth; if each grows it, the product explodes. The sigmoid is the
          textbook offender because <Tex>{String.raw`\sigma'\le 0.25`}</Tex>.
        </p>
        <VanishingGradients />
        <Callout kind="tip" title="What fixes it">
          ReLU-family activations (slope 1 on the active side), He initialization scaled so signal variance is preserved,
          normalization layers, and residual connections that give gradients an identity path. Gradient clipping handles the
          exploding case, especially in recurrent nets. Those are the topics of the next lessons.
        </Callout>
      </Section>

      <Section id="code" eyebrow="Code" title="From scratch in NumPy, and the PyTorch one-liner">
        <p>
          The NumPy version is exactly the layer equations, written for a batch. Every line of the backward block is one of the
          equations above.
        </p>
        <CodeBlock code={NUMPY} lang="python" title="Two-layer MLP with manual backprop" highlightLines={[27, 28, 29, 30, 31, 32]} />
        <p>
          Frameworks build the graph during the forward pass and run the same reverse sweep for you.
        </p>
        <CodeBlock code={TORCH} lang="python" title="PyTorch autograd" />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Chain rule on a graph", body: "Gradient at a node = sum over outgoing edges of (upstream gradient × local derivative). Fan-out adds." },
            { title: "Reverse mode is cheap", body: "One backward sweep gives all parameter gradients for about 2 to 3 forward passes; the price is storing activations." },
            { title: "Layer equations", body: "δˡ = (Wˡ⁺¹)ᵀδˡ⁺¹ ⊙ φ′(zˡ), ∂L/∂Wˡ = δˡ(aˡ⁻¹)ᵀ, ∂L/∂bˡ = δˡ. Softmax with cross-entropy starts with δ = ŷ − y." },
            { title: "Gradient check", body: "Central difference, float64, h ≈ 1e-5, relative error below ~1e-6 passes; order-1 error means a bug." },
            { title: "Vanishing gradients", body: "Products of small factors (σ′ ≤ 0.25, small weights) shrink exponentially with depth. ReLU, He init, normalization and residuals fight it." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is backpropagation?",
            a: "An efficient way to compute the gradient of the loss with respect to every parameter. It applies the chain rule from the output backward, reusing the upstream gradient at each node, so the whole gradient costs about as much as a couple of forward passes. It only computes gradients; an optimizer such as SGD or Adam then uses them to update the weights.",
          },
          {
            level: "Easy",
            q: "Why do we need to cache activations during the forward pass?",
            a: "Local derivatives depend on forward values: for a product node it is the other input, for a sigmoid it is a(1 − a), for ReLU it is whether z was positive, and the weight gradient needs the previous layer's activations. Storing them avoids recomputation, at the cost of memory proportional to depth × batch size. Gradient checkpointing trades some of that memory back for recomputation.",
          },
          {
            level: "Medium",
            q: "Derive the gradient of the loss w.r.t. W^l in a feed-forward network.",
            a: "With z^l = W^l a^{l-1} + b^l and δ^l = ∂L/∂z^l, each entry z_i^l depends on W_ij^l only through W_ij a_j^{l-1}, so ∂L/∂W_ij^l = δ_i^l a_j^{l-1}, which is the outer product δ^l (a^{l-1})ᵀ. The error comes from the layer above: δ^l = (W^{l+1})ᵀ δ^{l+1} ⊙ φ′(z^l). For softmax plus cross-entropy at the top, δ^L = ŷ − y.",
          },
          {
            level: "Medium",
            q: "Why is reverse-mode autodiff preferred over forward mode for neural networks?",
            a: "A network maps millions of parameters to one scalar loss. Forward mode costs one pass per input direction, so P parameters means about P passes. Reverse mode costs one backward sweep for the full gradient of a scalar output. Forward mode wins only when there are few inputs and many outputs, for example Jacobian-vector products.",
          },
          {
            level: "Medium",
            q: "How would you debug a backprop implementation that trains poorly?",
            a: "Run a gradient check on a tiny network in float64 with a central difference (h around 1e-5): compare each parameter's analytic gradient to the numeric one and look at relative error. Order-1 errors point to a missing factor (forgot φ′, forgot to sum over fan-out or over the batch, wrong sign, transposed matrix). Also overfit a single batch, check shapes, and make sure dropout and augmentation are off during the check.",
          },
          {
            level: "Hard",
            q: "Explain vanishing gradients mathematically and name remedies.",
            a: "δ^1 contains the product of (W^l)ᵀ diag(φ′(z^l)) over layers. If the typical singular value of each factor is below 1 (for example σ′ ≤ 0.25 with moderately sized weights), the norm decays like ρ^depth; if above 1 it explodes. Remedies: ReLU-type activations, variance-preserving initialization (Xavier, He), batch or layer normalization, residual connections that add an identity term to each Jacobian, LSTM or GRU gating in recurrent nets, and gradient clipping for explosions.",
          },
        ]}
      />
    </>
  );
}
