import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BackpropGraph, ChainNumberLines, DeepChainGradients, ProductRuleArea } from "./widgets/chain-rule";

export default function ChainRule() {
  return (
    <>
      <Lead>
        <p>
          The chain rule is the single calculus fact that makes deep learning possible: backpropagation is nothing more than the chain rule applied
          systematically to a graph of simple operations. Interviewers ask you to differentiate compositions on the spot, to run backprop by hand on a
          tiny network, and to explain vanishing gradients. After this lesson you can do all three and say why reverse mode is the right way to
          differentiate a loss.
        </p>
      </Lead>

      <Section id="rates-multiply" title="Rates multiply" eyebrow="Basics">
        <p>
          If u depends on x and y depends on u, then a small nudge in x passes through two stages. The first stage scales it by du/dx, the second by
          dy/du. Two scale factors in a row multiply, exactly like gear ratios: if gear A turns gear B three times as fast and B turns C twice as fast,
          C turns six times as fast as A.
        </p>
        <Formula
          label="Chain rule"
          tex={String.raw`\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx} \qquad\Longleftrightarrow\qquad \big(f(g(x))\big)' = f'\big(g(x)\big)\,g'(x)`}
          where={[
            [String.raw`g'(x)`, "the inner rate, evaluated at x"],
            [String.raw`f'(g(x))`, "the outer rate, evaluated at the inner output u = g(x), not at x"],
          ]}
        >
          The most common mistake is evaluating the outer derivative at the wrong place. For sin(x²) the outer derivative is cos evaluated at{" "}
          <Tex>{String.raw`u = x^2`}</Tex>, so <Tex>{String.raw`\frac{d}{dx}\sin(x^2) = \cos(x^2)\cdot 2x`}</Tex>.
        </Formula>
        <ChainNumberLines />
        <QuickCheck
          question="What is d/dx of sin(3x²)?"
          options={["cos(3x²)", "cos(6x)", "6x·cos(3x²)", "6x·cos(6x)"]}
          answer={2}
          explanation={
            <>
              Outer function sin, inner u = 3x². Outer derivative cos(u) evaluated at u = 3x², times the inner derivative 6x: 6x·cos(3x²). Option D
              evaluates the outer derivative at the inner <em>derivative</em>, a classic slip.
            </>
          }
        />
      </Section>

      <Section id="product-quotient" title="Product and quotient rules" eyebrow="Core">
        <p>
          When two quantities that both depend on x are multiplied, a nudge changes each of them, and the product changes for two reasons at once.
          The picture is a rectangle whose sides grow:
        </p>
        <ProductRuleArea />
        <Formula
          label="Product and quotient rules"
          tex={String.raw`(uv)' = u'v + uv', \qquad \left(\frac{u}{v}\right)' = \left(u\cdot v^{-1}\right)' = u'v^{-1} - u\,v^{-2}v' = \frac{u'v - uv'}{v^2}`}
        >
          You never need to memorize the quotient rule separately: write u/v as u·v⁻¹ and use the product rule plus the chain rule on v⁻¹. That is
          precisely how the computational graph below handles division.
        </Formula>
      </Section>

      <Section id="backprop" title="Computational graphs: the root of backprop" eyebrow="Core">
        <p>
          Real expressions chain many operations, and a variable can feed several of them. Break the expression into a graph of primitive operations,
          each with an easy local derivative. The <strong>multivariable chain rule</strong> then says: the derivative of the output with respect to a
          node is the sum, over every path from that node to the output, of the product of local derivatives along the path.
        </p>
        <Formula
          label="Multivariable chain rule (sum over paths)"
          tex={String.raw`\frac{\partial f}{\partial x} = \sum_{\text{children } c \text{ of } x} \frac{\partial f}{\partial c}\,\frac{\partial c}{\partial x}`}
        >
          Read right to left: once you know how the output depends on each child of x, the dependence on x is a weighted sum. Computing these from
          the output backwards, reusing each ∂f/∂c exactly once, is <strong>reverse-mode automatic differentiation</strong>, i.e. backpropagation.
        </Formula>
        <BackpropGraph />
        <Callout kind="intuition" title="Why backprop is cheap">
          <p>
            The backward pass visits every edge once, so computing the gradient with respect to <em>all</em> inputs costs a small constant times one
            forward pass, whether the model has 3 parameters or 3 billion. Differentiating each parameter separately (or by finite differences) would
            cost one pass per parameter.
          </p>
        </Callout>
        <CompareTable
          head={["", "Forward mode", "Reverse mode (backprop)"]}
          rows={[
            ["Propagates", "∂(node)/∂(one input), left to right", "∂(output)/∂(node), right to left"],
            ["Cost for f: ℝⁿ → ℝᵐ", "n passes (one per input)", "m passes (one per output)"],
            ["Memory", "Low: nothing stored", "Must store forward activations"],
            ["Best for", "Few inputs, many outputs (Jacobian-vector products)", "Many inputs, one output: every loss function"],
          ]}
        />
        <CodeBlock
          title="Autograd does the same bookkeeping"
          code={`import torch

x = torch.tensor(0.8, requires_grad=True)
f = torch.sin(x**2) * torch.exp(x)    # forward pass builds the graph
f.backward()                          # backward pass: chain rule, right to left

by_hand = torch.cos(x**2) * 2 * x * torch.exp(x) + torch.sin(x**2) * torch.exp(x)
print(x.grad.item(), by_hand.item())  # both ≈ 4.1852`}
          highlightLines={[5]}
        />
      </Section>

      <Section id="deep-chains" title="Deep chains: vanishing and exploding gradients" eyebrow="Advanced">
        <p>
          A deep network is a long composition, so the gradient reaching an early layer is a long product of local factors. Products of many numbers
          are unstable: factors a bit below 1 drive the product to zero, factors a bit above 1 blow it up. That is the whole story of vanishing and
          exploding gradients.
        </p>
        <Formula
          label="Gradient at layer k of an L-layer chain"
          tex={String.raw`\frac{\partial h_L}{\partial h_{k-1}} = \prod_{j=k}^{L} \frac{\partial h_j}{\partial h_{j-1}} = \prod_{j=k}^{L} w_j\,\phi'(z_j)`}
          where={[
            [String.raw`\phi'(z_j)`, "slope of the activation at layer j"],
            [String.raw`w_j`, "the weight (a matrix in real networks; then its singular values play this role)"],
          ]}
        />
        <DeepChainGradients />
        <QuickCheck
          question="A 10-layer chain uses sigmoid activations and weights equal to 1. What is the largest possible gradient factor from the output back to the first layer?"
          options={["About 0.25", "About 0.1", "About 1e−6", "Exactly 1"]}
          answer={2}
          explanation={
            <>
              σ′ never exceeds 1/4, so the product of 10 factors is at most 0.25¹⁰ ≈ 9.5 × 10⁻⁷. In practice it is smaller still, because σ′ is
              below 1/4 whenever its input isn&apos;t exactly 0. This is why deep sigmoid networks were so hard to train before ReLU.
            </>
          }
        />
        <Callout kind="tip" title="The standard fixes, each a statement about the product">
          <p>
            <strong>ReLU</strong> has slope exactly 1 when active. <strong>Xavier/He initialization</strong> scales weights so each factor is about 1
            on average. <strong>Residual connections</strong> make each layer h + F(h), whose derivative is 1 + F′: an identity path the gradient can
            always use. <strong>Normalization</strong> keeps pre-activations out of saturated regions. <strong>Gradient clipping</strong> caps the
            explosions, and LSTM/GRU gates create additive paths through time for RNNs.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Chain rule", body: "(f∘g)′(x) = f′(g(x))·g′(x). Rates multiply; evaluate the outer derivative at the inner output." },
            { title: "Product & quotient", body: "(uv)′ = u′v + uv′. Quotient = product with v⁻¹ plus chain rule: (u′v − uv′)/v²." },
            { title: "Sum over paths", body: "If x feeds several nodes, ∂f/∂x adds the contributions from every path." },
            { title: "Backprop", body: "Forward pass stores values; backward pass multiplies local derivatives from the output, reusing each partial once." },
            { title: "Reverse vs forward", body: "Reverse mode costs O(1) passes for a scalar loss regardless of parameter count; forward mode costs one per input." },
            { title: "Deep chains", body: "Long products vanish (<1) or explode (>1). Fixes: ReLU, He/Xavier init, residuals, normalization, clipping." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Differentiate e^(sin(x²)).",
            a: (
              <p>
                Three nested functions, so three factors: the outer exponential (its own derivative, evaluated at sin(x²)), then cos evaluated at x², then
                2x. Result: e^(sin(x²)) · cos(x²) · 2x. Work from the outside in, keeping each inner expression intact.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "If f(x) = x·x, the graph has x feeding a multiply node twice. Why is the gradient 2x and not x?",
            a: (
              <p>
                Each use of x is a separate path to the output. The multiply node&apos;s local derivatives are ∂f/∂(first input) = second input = x and
                ∂f/∂(second input) = x. The multivariable chain rule sums over paths: x + x = 2x. Autograd implements this by accumulating (+=) gradients
                into each node, which is also why you must zero gradients between optimizer steps in PyTorch.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the gradient of the logistic regression loss for one example.",
            a: (
              <p>
                L = −[y log σ(z) + (1 − y) log(1 − σ(z))] with z = wᵀx + b. Using σ′ = σ(1 − σ): ∂L/∂σ = −y/σ + (1 − y)/(1 − σ), and multiplying by σ(1 −
                σ) gives ∂L/∂z = σ(z) − y. Then ∂z/∂w = x and ∂z/∂b = 1, so ∇_w L = (σ(z) − y)·x and ∂L/∂b = σ(z) − y: prediction error times input.
                The sigmoid&apos;s derivative cancels, which is why cross-entropy trains better than squared error on a sigmoid.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Walk through backprop for a one-neuron network a = σ(wx + b), L = (a − y)².",
            a: (
              <p>
                Forward: z = wx + b, a = σ(z), L = (a − y)², storing z and a. Backward: ∂L/∂a = 2(a − y); ∂L/∂z = ∂L/∂a · σ(z)(1 − σ(z)); ∂L/∂w = ∂L/∂z ·
                x; ∂L/∂b = ∂L/∂z · 1. Each step multiplies the incoming gradient by one local derivative evaluated at the stored forward values. Then
                update w ← w − η ∂L/∂w.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the gradient of softmax followed by cross-entropy with respect to the logits?",
            a: (
              <p>
                With p = softmax(z) and one-hot target y, L = −Σ yᵢ log pᵢ. The softmax Jacobian is ∂pᵢ/∂zⱼ = pᵢ(δᵢⱼ − pⱼ). Chaining: ∂L/∂zⱼ = −Σᵢ (yᵢ/pᵢ)
                pᵢ(δᵢⱼ − pⱼ) = −yⱼ + pⱼ Σᵢ yᵢ = pⱼ − yⱼ. So the gradient is simply p − y. Frameworks fuse the two operations for this clean gradient and for
                numerical stability (log-sum-exp).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Forward-mode vs reverse-mode autodiff: when would you use each?",
            a: (
              <p>
                For f: ℝⁿ → ℝᵐ, forward mode pushes a tangent vector input-to-output and yields one Jacobian column per pass (n passes for the full
                Jacobian); reverse mode pulls a cotangent output-to-input and yields one row per pass (m passes). A training loss has m = 1 and n huge,
                so reverse mode wins by a factor of n, at the price of storing activations (mitigated by gradient checkpointing). Forward mode suits few
                inputs and many outputs, and Jacobian-vector products; combining the two gives cheap Hessian-vector products.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why do residual connections help very deep networks train?",
            a: (
              <p>
                A residual block computes h + F(h), so its Jacobian is I + ∂F/∂h. The gradient to an early layer is a product of such terms, which
                expands into a sum over paths that includes the pure identity path, so it cannot vanish just because the individual ∂F/∂h are small.
                Without the skip, it would be a product of ∂F/∂h alone. ResNets, transformers and LSTMs (additive cell state) all use this trick.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Your 50-layer network's early-layer weights barely change while the last layers train fine. Diagnose and fix.",
            a: (
              <p>
                Classic vanishing gradients: the chain-rule product of per-layer Jacobians shrinks geometrically with depth. Confirm by logging per-layer
                gradient norms. Fixes: ReLU-family activations instead of sigmoid/tanh, He initialization, batch or layer normalization, residual
                connections, and a sanity check that pre-activations are not saturated. If norms instead blow up, clip gradients and lower the learning
                rate.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
