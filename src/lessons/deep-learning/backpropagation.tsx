import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { GradientCheck, GraphStepper, TwoLayerBackward, VanishingGradients } from "./widgets/backpropagation";

/** The two-step machine: values go right (black), blame comes back left (red). */
function TwoStepPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Input 2 is multiplied by 3 to give 6, then 1 is added to give the guess 7. Going back, the message is minus 6 at the guess, minus 6 for b and minus 12 for w"
    >
      <text x={14} y={45} fontSize={14} textAnchor="middle" fill="#18181b">2</text>
      <line x1={24} y1={40} x2={47} y2={40} stroke="#71717a" strokeWidth={1.5} />
      <rect x={48} y={22} width={46} height={36} rx={8} fill="#eef2ff" stroke="#4f46e5" />
      <text x={71} y={45} fontSize={13} textAnchor="middle" fill="#18181b">× w</text>
      <line x1={95} y1={40} x2={107} y2={40} stroke="#71717a" strokeWidth={1.5} />
      <text x={119} y={45} fontSize={14} textAnchor="middle" fill="#18181b">6</text>
      <line x1={131} y1={40} x2={147} y2={40} stroke="#71717a" strokeWidth={1.5} />
      <rect x={148} y={22} width={46} height={36} rx={8} fill="#eef2ff" stroke="#4f46e5" />
      <text x={171} y={45} fontSize={13} textAnchor="middle" fill="#18181b">+ b</text>
      <line x1={195} y1={40} x2={212} y2={40} stroke="#71717a" strokeWidth={1.5} />
      <text x={232} y={45} fontSize={14} textAnchor="middle" fill="#18181b">7</text>
      <text x={232} y={18} fontSize={10} textAnchor="middle" fill="#52525b">want 10</text>
      <text x={71} y={14} fontSize={10} textAnchor="middle" fill="#52525b">w = 3</text>
      <text x={171} y={14} fontSize={10} textAnchor="middle" fill="#52525b">b = 1</text>
      <line x1={232} y1={88} x2={80} y2={88} stroke="#dc2626" strokeWidth={2} />
      <polygon points="71,88 81,83 81,93" fill="#dc2626" />
      <text x={232} y={78} fontSize={13} textAnchor="middle" fill="#b91c1c">−6</text>
      <line x1={171} y1={88} x2={171} y2={62} stroke="#dc2626" strokeWidth={2} />
      <line x1={71} y1={88} x2={71} y2={62} stroke="#dc2626" strokeWidth={2} />
      <text x={171} y={108} fontSize={13} textAnchor="middle" fill="#b91c1c">b: −6</text>
      <text x={71} y={108} fontSize={13} textAnchor="middle" fill="#b91c1c">w: −6 × 2 = −12</text>
      <text x={130} y={138} fontSize={11} textAnchor="middle" fill="#52525b">go forward once, then send the blame back once</text>
    </svg>
  );
}

const BY_HAND = `x, target = 2, 10
w, b = 3, 1

guess = w * x + b               # forward pass
miss = guess - target
loss = miss ** 2

d_guess = 2 * miss              # backward pass
d_w = d_guess * x
d_b = d_guess * 1
print(guess, loss, d_w, d_b)

w -= 0.05 * d_w                 # one step, learning rate 0.05
b -= 0.05 * d_b
guess = w * x + b
print(round(w, 2), round(b, 2), round(guess, 2), round((guess - target) ** 2, 2))`;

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
        <p>
          A machine takes a number, does two steps with it and guesses 7. The right answer was 10. It has two knobs that you can turn. Which way should
          each one turn, and which one matters more?
        </p>
        <p>
          A neural network is the same puzzle with millions of knobs. Backpropagation answers it for all of them at once. It runs the network once, then
          passes a message backwards from the end, one step at a time.
        </p>
      </Lead>

      <BigIdea
        hook="Run forward to get the guess. Then walk backwards and tell every knob how much the loss would change if that knob rose a little."
        because="A knob changes the next number, which changes the next one, up to the loss. Multiply these effects, and reuse the part that many knobs share."
      >
        <TwoStepPicture />
      </BigIdea>

      <Section id="by-hand" title="A machine with two steps" eyebrow="Start here">
        <p>
          The input is x = 2. The two knobs are w = 3 and b = 1. The right answer, called the <strong>target</strong>, is 10.
        </p>
        <StepsList
          items={[
            { title: "Multiply by w", body: "2 × 3 = 6." },
            { title: "Add b", body: "6 + 1 = 7. This is the guess." },
            { title: "Score the guess", body: "Miss = guess − target = 7 − 10 = −3. Loss = miss squared = 9. Lower loss is better." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question="You raise one knob by the same tiny amount: w or b. Which lowers the loss more?"
          options={["w, about twice as much as b", "b, because it is added last", "Both the same", "Neither: raising a knob adds to the loss"]}
          answer={0}
          explanation="w. Its change is multiplied by x = 2 before it reaches the guess. A rise in b reaches the guess unchanged. The two ways of checking this are below."
        />
        <SubHeading>The slow way: nudge and redo</SubHeading>
        <p>Raise one knob by 0.1, run the whole machine again and see what the loss does.</p>
        <CompareTable
          head={["Knobs", "Guess", "Loss"]}
          rows={[
            ["w = 3, b = 1", "7", "9"],
            ["w = 3.1", "7.2", "7.84"],
            ["b = 1.1", "7.1", "8.41"],
          ]}
        />
        <p>
          Nudging w lowered the loss by 1.16. Per 1 unit of w, that is about 11.6. Nudging b gave about 5.9. It works, but every knob needs its own
          fresh run.
        </p>
        <SubHeading>The fast way: pass a message backwards</SubHeading>
        <p>Start at the end and ask one small question at each step.</p>
        <StepsList
          items={[
            {
              title: "At the guess",
              body: "If the guess rises a tiny bit, how fast does the loss change? For miss², the answer is 2 × miss = 2 × (−3) = −6. The loss falls about 6 for each 1 the guess rises.",
            },
            { title: "At b", body: "The guess rises 1 for each 1 of b. So b gets −6 × 1 = −6." },
            { title: "At w", body: "The guess rises x = 2 for each 1 of w. So w gets −6 × 2 = −12." },
          ]}
        />
        <p>
          The signs say <em>which way</em>: both are negative, so raising either knob lowers the loss. The sizes say <em>how strongly</em>: w matters
          twice as much. The nudges gave 11.6 and 5.9 because 0.1 is not tiny. With smaller nudges they approach 12 and 6.
        </p>
        <SubHeading>Turn the knobs</SubHeading>
        <p>Move each knob against its number. Take a small share of it, here 0.05.</p>
        <CompareTable
          head={["", "Before", "After"]}
          rows={[
            ["w", "3", "3.6"],
            ["b", "1", "1.3"],
            ["Guess", "7", "8.5"],
            ["Loss", "9", "2.25"],
          ]}
          caption="New w = 3 − 0.05 × (−12) = 3.6. New b = 1 − 0.05 × (−6) = 1.3."
        />
        <p>One step, and the loss fell from 9 to 2.25. Training repeats this many times.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The knobs w and b", "weight and bias; together, the parameters"],
            ["Running the machine from x to the loss", "forward pass"],
            ["The picture of the steps joined by arrows", "computational graph"],
            ["“The guess rises 2 per 1 of w”", "local slope (local derivative)"],
            ["Multiplying the slopes along the way", "chain rule"],
            ["−12 and −6, one number per knob", "gradient, written ∂L/∂w and ∂L/∂b"],
            ["Passing the message from the end to the start", "backward pass, or backpropagation"],
            ["The share 0.05", "learning rate"],
            ["Stepping against the gradient, again and again", "gradient descent"],
          ]}
        />
        <p>
          Read <Tex>{String.raw`\partial L/\partial w`}</Tex> as “how fast the loss L changes when only w is nudged”.
        </p>
        <Trap
          title="“backpropagation trains the model”"
          wrong="We ran the backward pass and got −12 for w, so w has now changed."
          right="w is still 3. Gradient descent (or another optimizer) then changes it: 3 − 0.05 × (−12) = 3.6."
          why="Backpropagation only finds the gradient. Moving the knobs is a separate step."
        />
      </Section>

      <Section id="chain-rule" eyebrow="Basics" title="The chain rule on a computational graph">
        <p>
          Think of two gears. The first turns the second 2 times as fast. The second turns the third −6 times as fast. So the first turns the third 2 ×
          (−6) = −12 times as fast.
        </p>
        <p>
          That is the whole rule: <strong>multiply the slopes along a path</strong>. If a number reaches the loss by two paths,{" "}
          <strong>add the paths</strong>. This is the <strong>chain rule</strong>.
        </p>
        <Formula
          tex={String.raw`\frac{\partial L}{\partial u} \;=\; \sum_{v \,\in\, \text{children}(u)} \frac{\partial L}{\partial v}\cdot\frac{\partial v}{\partial u}`}
          label="Backward rule at one node"
          where={[
            [String.raw`u`, "a node: one number in the graph"],
            [String.raw`v \in \text{children}(u)`, "each node that uses u directly"],
            [String.raw`\partial L/\partial v`, "the message already worked out for v (the upstream gradient)"],
            [String.raw`\partial v/\partial u`, "the local slope: how fast v changes when u is nudged"],
            [String.raw`\sum`, "add over all the users of u"],
          ]}
        >
          <strong>In words:</strong> message for me = message of the step after me × my local slope, added over every step that uses me. For w: (−6) ×
          2 = −12.
        </Formula>
        <p>
          The figure below has one <strong>neuron</strong>. It multiplies and adds like our machine, then applies the <strong>sigmoid</strong> σ, which
          squashes any number to between 0 and 1. The loss is the miss e times itself. So e is used <strong>twice</strong>, and its two messages add.
        </p>
        <p>
          Press Next. Blue values fill in going forward. Then red gradients fill in going backward. The sign ∇ marks a gradient.
        </p>
        <GraphStepper />
        <QuickCheck
          question="In the graph above, L = e · e uses e twice. What is the gradient flowing into e?"
          options={["e", "2e", "e²", "1"]}
          answer={1}
          explanation="There are two arrows from e to L. Each has local slope e (the other factor). The two add: e + e = 2e, the slope of e². Forgetting to add is a classic bug: try it in the gradient checker below."
        />
        <Callout kind="note" title="Going deeper: the order of the backward pass">
          <p>
            A node can send its gradient back only after every node that uses it has reported. So the backward pass visits nodes in reverse
            topological order (users before the things they use). The local slopes need values from the forward pass, so those values are kept in
            memory.
          </p>
        </Callout>
      </Section>

      <Section id="why-reverse" eyebrow="Core" title="Why go backward? Reverse-mode autodiff">
        <p>
          Take a network with a million knobs. The slow way needs a million nudges, and each nudge is a whole forward pass. The backward pass needs one
          trip, because the knobs <strong>share</strong> the message. In our machine, −6 was worked out once and then used for both w and b.
        </p>
        <p>
          Software that applies the chain rule for you is called <strong>automatic differentiation</strong>, or autodiff. It can run in two
          directions. <strong>Forward mode</strong> follows one input forward to see its effect. <strong>Reverse mode</strong> starts at the one output,
          the loss, and finds the effect of every input in one sweep. Reverse mode is backpropagation.
        </p>
        <CompareTable
          head={["", "Forward mode", "Reverse mode (backprop)"]}
          rows={[
            ["One pass gives", "the effect of one input on all outputs", "the effect of all inputs on one output"],
            ["Cost for one loss and P parameters", "about P passes", "about 1 backward pass"],
            ["Best when", "few inputs, many outputs", "many inputs, few outputs (every neural net)"],
            ["Memory", "small", "must store the in-between values"],
          ]}
        />
        <Callout kind="note" title="Going deeper: the cheap gradient principle">
          <p>
            The backward pass costs a small constant times the forward pass (commonly 2 to 3 times in practice), however many parameters there are. In
            matrix terms, one forward-mode pass gives a column of the Jacobian (the table of all output-by-input slopes). One reverse-mode pass gives a
            row.
          </p>
        </Callout>
      </Section>

      <Section id="gradient-check" eyebrow="Core" title="Trust, then verify: gradient checking">
        <p>
          A bug in backward code often does not crash. The model still trains, only badly. So check your gradient against the slow way. Nudge the knob
          up and also down, and compare the two losses.
        </p>
        <Formula
          tex={String.raw`\frac{\partial L}{\partial \theta} \approx \frac{L(\theta+h)-L(\theta-h)}{2h}, \qquad \text{rel.\ error}=\frac{|g_{\text{bp}}-g_{\text{num}}|}{\max(|g_{\text{bp}}|,|g_{\text{num}}|)}`}
          label="Gradient check"
          where={[
            [String.raw`\theta`, "one parameter, such as w"],
            [String.raw`h`, "the size of the nudge"],
            [String.raw`g_{\text{bp}}`, "the gradient from backpropagation"],
            [String.raw`g_{\text{num}}`, "the gradient from nudging"],
          ]}
        >
          <strong>In words:</strong> (loss a bit above − loss a bit below) ÷ the distance between them. For w with h = 0.1: (7.84 − 10.24) ÷ 0.2 =
          −12, the same as backprop. The relative error is the gap between the two answers compared with their size.
        </Formula>
        <p>
          In the figure, shrink h with the slider. Then switch on a broken backprop and watch the verdict.
        </p>
        <GradientCheck />
        <Callout kind="tip" title="Practical rules">
          <p>
            Use float64 (numbers with about 16 digits), h around 1e-5 and a nudge on both sides. For smooth models, expect a relative error below about
            1e-6. Test a tiny network with a few random inputs. Turn off dropout and data augmentation, which add randomness. The check is too slow for
            training: two forward passes per parameter.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: why h must not be too small">
          <p>
            The two-sided error shrinks like <Tex>{String.raw`O(h^2)`}</Tex>: a 10 times smaller h gives about 100 times less error. But the computer
            rounds numbers. With a very small h, the two losses are almost equal and the rounding takes over. Our example gave exactly −12 only because
            this loss is a simple square.
          </p>
        </Callout>
      </Section>

      <Section id="layers" eyebrow="Core" title="Backprop through layers: the δ recursion">
        <p>
          A <strong>layer</strong> is a row of neurons working side by side. A network is a chain of layers. The message goes back one layer at a time,
          like a complaint passed from the last desk to the first.
        </p>
        <p>
          Each neuron first makes a weighted sum z. Then an <strong>activation</strong> function φ (such as sigmoid, tanh or ReLU) bends it into the
          output a. The message at z is called <strong>δ</strong> (“delta”): how fast the loss changes when z is nudged. In our machine, δ at the guess
          was −6.
        </p>
        <Formula
          tex={String.raw`\delta^{l} = \big((W^{l+1})^{\top}\delta^{l+1}\big)\odot \varphi'(z^{l}), \qquad \frac{\partial L}{\partial W^{l}} = \delta^{l}\,(a^{l-1})^{\top}, \qquad \frac{\partial L}{\partial b^{l}}=\delta^{l}`}
          label="Layer equations"
          where={[
            [String.raw`l`, "the layer number (a label, not a power)"],
            [String.raw`W^{l},\ b^{l}`, "the weights (a grid of numbers) and biases (a list) of layer l"],
            [String.raw`z^{l} = W^{l}a^{l-1}+b^{l}`, "the weighted sums, one per neuron"],
            [String.raw`a^{l-1}`, "the outputs of the layer before"],
            [String.raw`\varphi'(z^{l})`, "the local slope of the activation, one per neuron"],
            [String.raw`\odot`, "multiply two lists item by item"],
            [String.raw`{}^{\top}`, "transpose: turn rows into columns"],
          ]}
        >
          <strong>In words:</strong> send the next layer&apos;s message back through the same weights, then multiply by each neuron&apos;s slope. A
          weight&apos;s gradient is the message at its output end × the value at its input end: (−6) × 2 = −12.
        </Formula>
        <StepsList
          items={[
            { title: "Forward", body: "Compute and keep every z and a, up to the loss." },
            {
              title: "Output message",
              body: "Find δ at the last layer. A classifier often turns its scores into probabilities (softmax) and scores them with cross-entropy, −log of the true class's probability. Then δ is just p − y: probabilities minus the right answer.",
            },
            { title: "Weight gradient", body: "Pair every δ with every input of that layer and multiply. This grid is the outer product." },
            { title: "Send back", body: "Multiply by Wᵀ, then by the activation's slope φ′." },
            { title: "Repeat", body: "Go on to the first layer. With a batch (several examples at once), add the grids and divide by the batch size." },
          ]}
        />
        <p>The figure has 3 inputs, 4 middle neurons and 2 outputs. Step through it and watch each grid appear.</p>
        <TwoLayerBackward />
        <Callout kind="pitfall" title="Where gradients get blocked">
          <p>
            The slope φ′(z) multiplies the message at every layer. A ReLU unit (output = z, or 0 when z is negative) with z &lt; 0 passes exactly zero.
            A sigmoid or tanh that is <em>saturated</em> (stuck near its flat ends) passes almost zero. Switch the activation above and watch δ¹.
          </p>
        </Callout>
        <QuickCheck
          question="W² is 2×4, δ² is 2×1, and a¹ is 4×1. What is the shape of ∂L/∂W² = δ²(a¹)ᵀ, and of W²ᵀδ²?"
          options={["2×4 and 4×1", "4×2 and 2×1", "2×1 and 4×1", "4×4 and 4×1"]}
          answer={0}
          explanation="(2×1)(1×4) = 2×4, the same shape as W². Wᵀ is 4×2, so Wᵀδ² is (4×2)(2×1) = 4×1, one message per middle neuron."
        />
        <Callout kind="note" title="Going deeper: shapes in general">
          <p>
            If <Tex>{String.raw`W^{l}`}</Tex> is <Tex>{String.raw`n_l \times n_{l-1}`}</Tex> (neurons in this layer × neurons before), then{" "}
            <Tex>{String.raw`\delta^{l}`}</Tex> is <Tex>{String.raw`n_l\times 1`}</Tex>. The gradient <Tex>{String.raw`\delta^l (a^{l-1})^\top`}</Tex> is{" "}
            <Tex>{String.raw`n_l \times n_{l-1}`}</Tex>, the same shape as the weights. At the top, with softmax and cross-entropy,{" "}
            <Tex>{String.raw`\delta^{L} = \hat y - y`}</Tex>, where L as a label means the last layer.
          </p>
        </Callout>
      </Section>

      <Section id="vanishing" eyebrow="Advanced" title="Vanishing and exploding gradients">
        <p>
          Whisper a message down a long line of people. If each one passes on only a quarter of it, little is left. If each one doubles it, the last
          one shouts.
        </p>
        <QuickCheck
          kind="predict"
          question="The sigmoid's slope is at most 0.25. Ignoring the weights, how much of a message is left after passing back through 10 sigmoid layers?"
          options={["About a quarter", "About 1/40", "About one millionth, at most", "All of it"]}
          answer={2}
          explanation="The factors multiply: 0.25 × 0.25 × … ten times is about 0.00000095. Real weights change the number, but the trend stays. The figure below shows it."
        />
        <p>
          In a deep network, the message at layer 1 has been multiplied by weights and slopes once per layer. Factors mostly below 1 make it shrink
          away: <strong>vanishing gradients</strong>. The first layers then barely learn. Factors mostly above 1 make it blow up:{" "}
          <strong>exploding gradients</strong>.
        </p>
        <p>
          Read the lines from right to left. Keep 20 layers, then try each weight setting. n is the number of neurons per layer.
        </p>
        <VanishingGradients />
        <Callout kind="tip" title="What fixes it">
          <p>
            Use ReLU-like activations (slope 1 when the unit is on). Start the weights at a sensible size (<strong>He initialization</strong> for
            ReLU). Add <strong>normalization layers</strong>, which rescale values between layers. Add <strong>residual connections</strong>, shortcuts
            that let the gradient skip a layer. For exploding gradients, <strong>clip</strong> them (cap their size), especially in recurrent nets
            (networks that loop over a sequence).
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: the product behind it">
          <p>
            Unrolled, <Tex>{String.raw`\delta^{1}`}</Tex> is a product of many <Tex>{String.raw`W^\top`}</Tex> and{" "}
            <Tex>{String.raw`\mathrm{diag}(\varphi')`}</Tex> factors (diag puts the slopes on the diagonal of a matrix). It can shrink or grow
            exponentially with depth.
          </p>
        </Callout>
      </Section>

      <Section id="code" eyebrow="Code" title="From scratch in NumPy, and the PyTorch one-liner">
        <p>First, our two-step machine in plain Python.</p>
        <CodeBlock code={BY_HAND} lang="python" title="The two-step machine" output={"7 9 -12 -6\n3.6 1.3 8.5 2.25"} />
        <p>
          Next, a network with two layers (an <strong>MLP</strong>, multi-layer perceptron) in NumPy. It learns a yes/no rule on 64 random examples.
          The answers are stored <strong>one-hot</strong> (a 1 in the column of the right class). The highlighted lines are the layer equations.{" "}
          <strong>SGD</strong> (stochastic gradient descent) is the update step.
        </p>
        <CodeBlock code={NUMPY} lang="python" title="Two-layer MLP with manual backprop" highlightLines={[26, 27, 28, 29, 30, 31]} output="0.08" />
        <p>
          <strong>PyTorch</strong>, a deep learning library, records the graph during the forward pass. One call, <code>loss.backward()</code>, does the
          backward pass. This is the neuron from the graph figure.
        </p>
        <CodeBlock code={TORCH} lang="python" title="PyTorch autograd" output="tensor([-0.1990]) tensor([-0.1326])" />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The backward rule at one node?", back: "Gradient = upstream gradient × local slope, added over every node that uses this one." },
            { front: "Layer equations for δ and the weight gradient?", back: "δˡ = (Wˡ⁺¹)ᵀδˡ⁺¹ ⊙ φ′(zˡ)\n∂L/∂Wˡ = δˡ(aˡ⁻¹)ᵀ\n∂L/∂bˡ = δˡ" },
            { front: "Gradient check formula?", back: "(L(θ + h) − L(θ − h)) ÷ 2h, compared with the backprop value by relative error. Use float64 and h near 1e-5." },
            { front: "Why is going backward so much cheaper than nudging?", back: "All parameters share the messages from the loss. One backward pass replaces a separate forward pass for each parameter." },
            { front: "Why keep the values from the forward pass?", back: "The local slopes are built from them. For w × x, the slope for w is x." },
            { front: "“Backprop updates the weights.” True?", back: "No. It only computes gradients. An optimizer such as SGD or Adam does the update." },
            { front: "L = e · e with e = −3. “One path gives −3, so that is the gradient.” Right?", back: "No. e goes into L twice, so add both paths: (−3) + (−3) = −6." },
            { front: "x = 2, w = 3, b = 1, target 10, loss = miss². Gradients?", back: "Guess 7, miss −3, message at guess −6.\n∂L/∂w = −6 × 2 = −12\n∂L/∂b = −6" },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/neuron-perceptron", title: "The neuron", why: "The multiply, add and squash steps that the graph is made of." },
            { href: "/deep-learning/activation-functions", title: "Activation functions", why: "Their slopes decide how much of the message gets through." },
            { href: "/deep-learning/optimizers", title: "Optimizers", why: "What to do with the gradient once you have it." },
            { href: "/deep-learning/training-stability", title: "Training stability", why: "The cures for vanishing and exploding gradients." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Chain rule on a graph", body: "Gradient at a node = sum over the arrows leaving it of (upstream gradient × local slope). Two uses, two terms." },
            { title: "Reverse mode is cheap", body: "One backward sweep gives all parameter gradients for about 2 to 3 forward passes. The price is storing values." },
            { title: "Layer equations", body: "δˡ = (Wˡ⁺¹)ᵀδˡ⁺¹ ⊙ φ′(zˡ), ∂L/∂Wˡ = δˡ(aˡ⁻¹)ᵀ, ∂L/∂bˡ = δˡ. Softmax with cross-entropy starts with δ = ŷ − y." },
            { title: "Gradient check", body: "Nudge both sides, float64, h ≈ 1e-5. A relative error below ~1e-6 passes; an error near 1 means a bug." },
            { title: "Vanishing gradients", body: "Products of small factors (σ′ ≤ 0.25, small weights) shrink exponentially with depth. ReLU, He init, normalization and residuals fight it." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is backpropagation?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a fast way to find how much each parameter affects the loss, by passing a message from the loss back to the
                  start.
                </p>
                <p>
                  It computes the gradient of the loss with respect to every parameter. It applies the chain rule from the output backward and reuses the
                  upstream gradient at each node. The whole gradient costs about as much as a couple of forward passes. It only computes gradients; an
                  optimizer such as SGD or Adam then updates the weights.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why do we need to cache activations during the forward pass?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the backward pass needs those values to work out the slopes.
                </p>
                <p>
                  For a product node the local derivative is the other input. For a sigmoid it is a(1 − a). For ReLU it depends on whether z was
                  positive. The weight gradient needs the previous layer&apos;s activations. Storing them avoids computing them again, but memory grows
                  with depth, width and batch size. Gradient checkpointing keeps fewer values and recomputes the rest.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Derive the gradient of the loss w.r.t. W^l in a feed-forward network.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a weight&apos;s gradient is the message at the neuron it feeds × the value coming into it.
                </p>
                <p>
                  Take z^l = W^l a^(l−1) + b^l and δ^l = ∂L/∂z^l. Each z_i^l depends on W_ij^l only through W_ij^l a_j^(l−1). So ∂L/∂W_ij^l = δ_i^l
                  a_j^(l−1), which is the outer product δ^l (a^(l−1))ᵀ. The message comes from the layer above: δ^l = (W^(l+1))ᵀ δ^(l+1) ⊙ φ′(z^l). For
                  softmax plus cross-entropy at the top, δ^L = ŷ − y.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is reverse-mode autodiff preferred over forward mode for neural networks?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a network has many inputs to the chain (parameters) and one output (the loss).
                </p>
                <p>
                  Forward mode costs one pass per input direction, so P parameters means about P passes. Reverse mode costs one backward sweep for the
                  full gradient of a single output. Forward mode wins when there are few inputs and many outputs, for example for Jacobian-vector
                  products.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How would you debug a backprop implementation that trains poorly?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> compare your gradients with nudged ones on a tiny network.
                </p>
                <p>
                  Run the check in float64 with a central (two-sided) difference, h around 1e-5, and look at the relative error of each parameter. Errors
                  near 1 point to a missing factor: forgot φ′, forgot to add the paths or the batch, wrong sign or transposed matrix. Also check shapes,
                  try to overfit a single batch, and keep dropout and augmentation off during the check.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain vanishing gradients mathematically and name remedies.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the gradient is a long product, and many factors below 1 multiply to almost nothing.
                </p>
                <p>
                  δ^1 contains the product of (W^(l+1))ᵀ and diag(φ′(z^l)) over the layers. If each factor typically scales the message by ρ &lt; 1 (for
                  example σ′ ≤ 0.25 with moderate weights), its size decays like ρ^depth; if ρ &gt; 1 it explodes. Remedies: ReLU-type activations,
                  variance-preserving initialization (Xavier, He), batch or layer normalization, residual connections that add an identity term to each
                  Jacobian, LSTM or GRU gates in recurrent nets, and gradient clipping for explosions.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
