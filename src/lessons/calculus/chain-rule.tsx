import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BackpropGraph, ChainNumberLines, DeepChainGradients, ProductRuleArea } from "./widgets/chain-rule";

/** Pedal → wheel → road: the two rates on the arrows multiply to the rate over the whole trip. */
function BicyclePicture() {
  return (
    <svg
      viewBox="0 0 260 110"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="One pedal turn gives 3 wheel turns, and each wheel turn gives 2 metres of road, so one pedal turn gives 6 metres"
    >
      <path d="M34 34 L34 22 L226 22 L226 34" fill="none" stroke="#ea580c" strokeWidth={2} />
      <text x={130} y={15} fontSize={13} textAnchor="middle" fill="#c2410c">
        × 6
      </text>
      {[4, 100, 196].map((x) => (
        <rect key={x} x={x} y={40} width={60} height={46} rx={8} fill="#eef2ff" stroke="#4f46e5" />
      ))}
      <path d="M66 63 H96 M91 59 L97 63 L91 67 M162 63 H192 M187 59 L193 63 L187 67" fill="none" stroke="#52525b" strokeWidth={1.5} />
      <g fontSize={12} textAnchor="middle" fill="#18181b">
        <text x={82} y={55}>× 3</text>
        <text x={178} y={55}>× 2</text>
        <text x={34} y={67}>pedal</text>
        <text x={130} y={67}>wheel</text>
        <text x={226} y={67}>road</text>
        <text x={34} y={102}>1 turn</text>
        <text x={130} y={102}>3 turns</text>
        <text x={226} y={102} fontSize={12} textAnchor="middle">6 metres</text>
      </g>
    </svg>
  );
}

export default function ChainRule() {
  return (
    <>
      <Lead>
        <p>
          You push the pedals of a bicycle round once. The pedals turn the back wheel, and the wheel moves you along the road. How far do you go? To
          answer, you join two steps into one.
        </p>
        <p>
          The <strong>chain rule</strong> does this joining for any chain of steps: you multiply how fast each step changes. Computers use it to learn.
          The method behind deep learning (large neural networks), called backpropagation, is the chain rule used over and over.
        </p>
      </Lead>

      <BigIdea
        hook="When one thing drives a second, and the second drives a third, multiply the two rates."
        because="The middle thing cancels out: metres per pedal turn = metres per wheel turn × wheel turns per pedal turn."
      >
        <BicyclePicture />
      </BigIdea>

      <Section id="by-hand" title="One push of the pedals" eyebrow="Start here">
        <StepsList
          items={[
            { title: "Pedal to wheel", body: "1 turn of the pedals turns the back wheel 3 times." },
            { title: "Wheel to road", body: "1 turn of the wheel moves you 2 metres." },
            { title: "Pedal to road", body: "3 wheel turns × 2 metres each = 6 metres for one pedal turn." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question="You change gear, so one pedal turn now gives 4 wheel turns. How far do you go for each pedal turn?"
          options={["6 m", "8 m", "7 m", "2 m"]}
          answer={1}
          explanation="4 × 2 = 8 metres. The wheel turns sit in the middle and cancel, so the two rates multiply. They do not add."
        />
        <SubHeading>When the rate changes as you go</SubHeading>
        <p>
          A square grows. Its side gets 3 cm longer every second, so after t seconds the side is 3t cm. The area is side × side, which is (3t)². How
          fast is the area growing at t = 1, when the side is 3 cm?
        </p>
        <CompareTable
          head={["Step", "How fast", "At t = 1"]}
          rows={[
            ["Time → side", "3", "3 cm per s"],
            ["Side → area", "2 × side", "2 × 3 = 6"],
            ["Time → area", "multiply", "6 × 3 = 18"],
          ]}
          caption="The area gains 6 cm² for each extra cm of side. The side gains 3 cm each second. So the area gains 18 cm² per second."
        />
        <p>
          Check it with a small step. At t = 1.01 the area is 3.03² = 9.1809. So (9.1809 − 9) ÷ 0.01 = 18.09, close to 18.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The first step: time → side, 3t", "inner function", "u = g(x)"],
            ["The second step: side → area", "outer function", "y = f(u)"],
            ["One step fed into the next", "composition", "f(g(x))"],
            ["How fast the output changes", "derivative (a rate)", "f′ or df/dx"],
            ["Multiply the two rates", "chain rule", "dy/du · du/dx"],
          ]}
        />
        <p>
          A <strong>function</strong> is a rule that turns an input into an output. In the square, x is the time t and u is the side.
        </p>
      </Section>

      <Section id="rates-multiply" title="Rates multiply" eyebrow="Basics">
        <p>
          Gears work like the bicycle. Gear A turns B three times as fast, and B turns C twice as fast. So C turns six times as fast as A. A small nudge in x is
          stretched on the way to u. Then it is stretched again on the way to y.
        </p>
        <p>
          The <strong>derivative</strong> is the rate at one point: how much the output changes for each 1 the input goes up, for a tiny nudge. It is
          also called the <strong>slope</strong>. Three slopes come up below. The slope of x² is 2x. The slope of sin x (the wave function on a
          calculator) is cos x (the matching wave). The slope of eˣ (a fast-growing curve) is eˣ itself.
        </p>
        <Formula
          label="Chain rule"
          tex={String.raw`\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx} \qquad\Longleftrightarrow\qquad \big(f(g(x))\big)' = f'\big(g(x)\big)\,g'(x)`}
          where={[
            [String.raw`x`, "the input"],
            [String.raw`u = g(x)`, "the middle value, made by the inner function g"],
            [String.raw`y = f(u)`, "the output, made by the outer function f"],
            [String.raw`\frac{dy}{dx}`, "say “d y by d x”: how fast y changes as x changes"],
            [String.raw`g'(x)`, "say “g prime”: the inner rate, taken at x"],
            [String.raw`f'(g(x))`, "the outer rate, taken at the middle value u = g(x), not at x"],
          ]}
        >
          <strong>In words:</strong> outer rate × inner rate. For the square at t = 1: 6 × 3 = 18. For sin(x²), the outer slope is cos taken at <Tex>{String.raw`u = x^2`}</Tex>, so{" "}
          <Tex>{String.raw`\frac{d}{dx}\sin(x^2) = \cos(x^2)\cdot 2x`}</Tex>.
        </Formula>
        <Trap
          title="“take the outer rate at x (or at t)”"
          wrong="Area = (3t)². At t = 1 the outer rate is 2t = 2, so the answer is 2 × 3 = 6."
          right="The outer rule is “square the side”, so its rate is 2 × side = 2 × 3 = 6. The answer is 6 × 3 = 18."
          why="The outer step never sees t. It only sees what the inner step hands to it."
        />
        <p>
          Press <strong>Nudge x</strong> below. Watch the small move in x grow or shrink on the way to u, then to y.
        </p>
        <ChainNumberLines />
        <QuickCheck
          question="What is d/dx of sin(3x²)?"
          options={["cos(3x²)", "cos(6x)", "6x·cos(3x²)", "6x·cos(6x)"]}
          answer={2}
          explanation={
            <>
              The outer function is sin, and the inner is u = 3x². The outer slope is cos(u), taken at u = 3x². The inner slope is 6x. Together:
              6x·cos(3x²). Option D takes the outer slope at the inner <em>slope</em>, a classic slip.
            </>
          }
        />
      </Section>

      <Section id="product-quotient" title="Product and quotient rules" eyebrow="Core">
        <p>
          Picture a rectangle whose two sides are both growing. Its area changes for two reasons at once: the width grows, and the height grows. When
          two changing things are multiplied, add up both effects. This is the <strong>product rule</strong>. For one thing divided by another, the
          rule is called the <strong>quotient rule</strong>.
        </p>
        <p>Below, make Δx (“delta x”, a small step in x) smaller and watch the tiny red corner fade away.</p>
        <ProductRuleArea />
        <Formula
          label="Product and quotient rules"
          tex={String.raw`(uv)' = u'v + uv', \qquad \left(\frac{u}{v}\right)' = \left(u\cdot v^{-1}\right)' = u'v^{-1} - u\,v^{-2}v' = \frac{u'v - uv'}{v^2}`}
          where={[
            [String.raw`u,\ v`, "two quantities that both depend on x"],
            [String.raw`u',\ v'`, "say “u prime, v prime”: how fast each one changes"],
            [String.raw`v^{-1}`, "another way to write 1/v"],
          ]}
        >
          <strong>In words:</strong> (rate of first × second) + (first × rate of second). In the figure at x = 1.2: u = 1.72, v = 1.232, u′ = 0.6 and
          v′ = 0.72. So the area’s rate is 0.6 × 1.232 + 1.72 × 0.72 ≈ 1.98.
        </Formula>
        <Callout kind="tip">
          <p>
            You do not need to memorise the quotient rule on its own. Write u/v as u·v⁻¹. Then use the product rule, plus the chain rule on v⁻¹. The
            graph in the next section handles division in exactly this way.
          </p>
        </Callout>
      </Section>

      <Section id="backprop" title="Computational graphs: the root of backprop" eyebrow="Core">
        <p>
          Start with the smallest model that learns. It guesses p = w × x. Here w is a <strong>weight</strong>: a number the model is allowed to
          change. Take w = 2 and input x = 3. So p = 6. The right answer is y = 5.
        </p>
        <p>
          The <strong>loss</strong> is a score for how wrong the guess is: (p − y)² = 1. Which way should w move? Follow the chain.
        </p>
        <CompareTable
          head={["Step", "Rate", "Value"]}
          rows={[
            ["guess → loss", "2 × (p − y)", "2"],
            ["weight → guess", "x", "3"],
            ["weight → loss", "multiply", "2 × 3 = 6"],
          ]}
        />
        <p>
          Check: with w = 2.01 the guess is 6.03 and the loss is 1.0609. So (1.0609 − 1) ÷ 0.01 = 6.09, close to 6. The rate is positive, so making w
          a little smaller lowers the loss. A rate like this for each weight is called the <strong>gradient</strong>.
        </p>
        <p>
          Bigger formulas chain many steps, and one value can feed several of them. Draw each small step as a box. This drawing is a{" "}
          <strong>computational graph</strong>. Each arrow has its own easy slope, called the <strong>local derivative</strong>.
        </p>
        <p>
          The rule is: along one path, multiply the slopes. Across different paths, add the results. This is the{" "}
          <strong>multivariable chain rule</strong>.
        </p>
        <Formula
          label="Multivariable chain rule (sum over paths)"
          tex={String.raw`\frac{\partial f}{\partial x} = \sum_{\text{children } c \text{ of } x} \frac{\partial f}{\partial c}\,\frac{\partial c}{\partial x}`}
          where={[
            [String.raw`f`, "the final output"],
            [String.raw`x`, "the value you want to nudge"],
            [String.raw`c`, "a child of x: a box that uses x directly"],
            [String.raw`\partial`, "say “partial”: the rate when only that one thing moves"],
            [String.raw`\textstyle\sum`, "add up over all the children"],
          ]}
        >
          <strong>In words:</strong> for each child, multiply “output per child” by “child per x”, then add. In the first graph below, x = 0.8 feeds
          two boxes. The path through x² and sin gives about 2.856. The path through eˣ gives about 1.329. The total is 4.185.
        </Formula>
        <p>
          Start at the output and work backwards, so that each box is worked out once and reused. This is <strong>backpropagation</strong>, or
          backprop. Its general name is <strong>reverse-mode automatic differentiation</strong> (the computer finds derivatives for you, from the
          output back).
        </p>
        <p>Step through the figure: first the blue values go forward, then the orange slopes come back.</p>
        <BackpropGraph />
        <Trap
          title="“x is used twice, but one path is enough”"
          wrong="f = x·x at x = 3. Follow one input of the multiply box: the slope is the other input, 3."
          right="There are two paths from x. Add them: 3 + 3 = 6, which is 2x."
          why="A nudge in x moves both inputs at once, and each one moves the output."
        />
        <Callout kind="intuition" title="Why backprop is cheap">
          <p>
            The backward pass visits every arrow once. So the slopes for <em>all</em> inputs together cost only a few times one forward pass, with 3
            weights or 3 billion. Nudging each weight on its own would cost one more forward pass for every weight.
          </p>
        </Callout>
        <p>You can also go the other way, from the input forward, carrying the rate along. Compare the two:</p>
        <CompareTable
          head={["", "Forward mode", "Reverse mode (backprop)"]}
          rows={[
            ["What it carries", "How fast each box changes when one input moves, left to right", "How fast the output changes when each box moves, right to left"],
            ["Cost for n inputs, m outputs", "n passes (one per input)", "m passes (one per output)"],
            ["Memory", "Low: old values need not be kept", "Must keep the values from the forward pass"],
            ["Best for", "Few inputs, many outputs", "Many inputs, one output: every loss"],
          ]}
        />
        <Callout kind="note" title="Going deeper: the names used in papers">
          <p>
            For f: ℝⁿ → ℝᵐ (n numbers in, m numbers out), the table of every output’s slope for every input is the <strong>Jacobian</strong>. Forward
            mode gives Jacobian-vector products: how all outputs change for one chosen nudge of the inputs.
          </p>
        </Callout>
        <p>
          <strong>PyTorch</strong> is a Python library that does this bookkeeping for you. Its name for the feature is autograd. The last lines check
          the square and the one-weight model from above.
        </p>
        <CodeBlock
          title="Autograd does the same bookkeeping"
          code={`import torch

x = torch.tensor(0.8, requires_grad=True)
f = torch.sin(x**2) * torch.exp(x)    # forward pass builds the graph
f.backward()                          # backward pass: chain rule, right to left

by_hand = torch.cos(x**2) * 2 * x * torch.exp(x) + torch.sin(x**2) * torch.exp(x)
print(round(x.grad.item(), 4), round(by_hand.item(), 4))

t = torch.tensor(1.0, requires_grad=True)
area = (3 * t) ** 2                   # the growing square
area.backward()
print(t.grad.item())                  # 6 × 3

w = torch.tensor(2.0, requires_grad=True)
loss = (w * 3 - 5) ** 2               # one weight, x = 3, y = 5
loss.backward()
print(w.grad.item())                  # 2 × 3`}
          output={`4.1852 4.1852
18.0
6.0`}
          highlightLines={[5]}
        />
      </Section>

      <Section id="deep-chains" title="Deep chains: vanishing and exploding gradients" eyebrow="Advanced">
        <p>
          Whisper a message through 20 people, and each one passes on only half the loudness. Almost nothing arrives. A{" "}
          <strong>deep network</strong> is a long chain of steps, called <strong>layers</strong>. The slope that reaches an early layer is a long
          product, one number for each later layer.
        </p>
        <p>
          Numbers a bit below 1 drive a long product toward zero: a <strong>vanishing gradient</strong>. Numbers a bit above 1 blow it up: an{" "}
          <strong>exploding gradient</strong>.
        </p>
        <Formula
          label="Gradient at layer k of an L-layer chain"
          tex={String.raw`\frac{\partial h_L}{\partial h_{k-1}} = \prod_{j=k}^{L} \frac{\partial h_j}{\partial h_{j-1}} = \prod_{j=k}^{L} w_j\,\phi'(z_j)`}
          where={[
            [String.raw`h_j`, "the output of layer j (one number here)"],
            [String.raw`L,\ k,\ j`, "L is the last layer, k the layer you care about, j counts from k to L"],
            [String.raw`\textstyle\prod`, "multiply all of these together"],
            [String.raw`w_j`, "the weight at layer j"],
            [String.raw`z_j = w_j h_{j-1}`, "what goes into the layer’s bending function (a constant may be added)"],
            [String.raw`\phi'(z_j)`, "say “phi prime”: the slope of that bending function, the activation"],
          ]}
        >
          <strong>In words:</strong> multiply one “weight × activation slope” for every layer from k to the end. Three factors of 0.5 give 0.125.
          Three factors of 1.5 give 3.375.
        </Formula>
        <Callout kind="note" title="Going deeper: layers with many numbers">
          <p>
            In real networks each w is a matrix (a grid of numbers), and the factors are matrices multiplied in order. Then the matrix’s{" "}
            <strong>singular values</strong> (how much it can stretch) play the role of the size of w.
          </p>
        </Callout>
        <p>
          An <strong>activation</strong> is the small function that bends each layer’s value. The <strong>sigmoid</strong> σ squeezes any number into
          0 to 1, and its slope is never above 0.25. <strong>ReLU</strong> turns negatives into 0 and leaves positives alone.
        </p>
        <QuickCheck
          kind="predict"
          question="A 10-layer chain uses sigmoid activations and weights equal to 1. What is the largest possible gradient factor from the output back to the first layer?"
          options={["About 0.25", "About 0.1", "About 1e−6", "Exactly 1"]}
          answer={2}
          explanation={
            <>
              The slope of the sigmoid is at most 1/4. So the product of 10 factors is at most 0.25¹⁰ ≈ 9.5 × 10⁻⁷, about one in a million. In
              practice it is smaller still, because the slope is below 1/4 whenever the input is not exactly 0. This is why deep sigmoid networks were
              so hard to train before ReLU. The figure below shows it.
            </>
          }
        />
        <p>Pick a preset below and watch whether the bars sink, rise or stay near 1.</p>
        <DeepChainGradients />
        <Callout kind="tip" title="The standard fixes: each one keeps the product under control">
          <ul>
            <li>
              <strong>ReLU</strong> has slope exactly 1 when it is switched on (input above 0).
            </li>
            <li>
              <strong>Xavier or He initialization</strong> picks starting weights so that each factor is about 1 on average.
            </li>
            <li>
              <strong>Residual connections</strong> make each layer output h + F(h), where F is the layer’s own work. The slope is 1 + F′, so there is
              always a straight path back.
            </li>
            <li>
              <strong>Normalization</strong> rescales values so that activations stay out of their flat parts.
            </li>
            <li>
              <strong>Gradient clipping</strong> puts a cap on a slope that explodes.
            </li>
            <li>
              In networks that read sequences (RNNs), <strong>LSTM and GRU gates</strong> add a path through time that sums instead of multiplying.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The chain rule for f(g(x))?", back: "f′(g(x)) × g′(x): outer rate, taken at the inside value, times inner rate." },
            { front: "The product rule for u × v?", back: "u′v + uv′: rate of the first × second, plus first × rate of the second." },
            { front: "A value feeds two boxes in a graph. How do you get its slope?", back: "Multiply the slopes along each path, then add the paths." },
            { front: "Why is backprop cheap for a loss with many weights?", back: "It works backwards from one output and visits each arrow once. One backward pass gives every weight’s slope." },
            { front: "Why do deep sigmoid chains lose the gradient?", back: "The sigmoid’s slope is at most 0.25. With weights near 1, each layer shrinks the product at least 4 times." },
            { front: "d/dx of sin(x²) is cos(2x). True?", back: "No. It is cos(x²) × 2x. The outer slope is taken at the inner value x², then multiplied by the inner slope 2x." },
            { front: "Area (3t)² at t = 1: is the rate 2 × 1 × 3 = 6?", back: "No. The outer rate is taken at the side, 3: 2 × 3 = 6, then × 3 = 18 cm² per second." },
            { front: "p = w × x, w = 2, x = 3, y = 5, loss (p − y)². dLoss/dw?", back: "p = 6. dLoss/dp = 2 × 1 = 2. dp/dw = 3. So dLoss/dw = 6, and a smaller w lowers the loss." },
          ]}
        />
        <Connections
          items={[
            { href: "/calculus/derivatives", title: "Derivatives", why: "Where the slopes of x², sin x and eˣ come from." },
            { href: "/calculus/partial-derivatives-gradients", title: "Partial derivatives and gradients", why: "One slope for each input, gathered into a list." },
            { href: "/calculus/gradient-descent", title: "Gradient descent", why: "Uses these slopes to move each weight downhill." },
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "The same backward walk, through a whole network." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Chain rule", body: "(f∘g)′(x) = f′(g(x))·g′(x), where f∘g means f(g(x)). Rates multiply. Take the outer slope at the inner output." },
            { title: "Product & quotient", body: "(uv)′ = u′v + uv′. A quotient is a product with v⁻¹ plus the chain rule: (u′v − uv′)/v²." },
            { title: "Sum over paths", body: "If x feeds several boxes, its slope adds the parts from every path." },
            { title: "Backprop", body: "The forward pass stores values. The backward pass multiplies local slopes from the output, reusing each one." },
            { title: "Reverse vs forward", body: "For one loss, reverse mode needs one backward pass, however many weights. Forward mode needs one pass per input." },
            { title: "Deep chains", body: "Long products vanish (factors below 1) or explode (above 1). Fixes: ReLU, He or Xavier start, residuals, normalization, clipping." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Differentiate e^(sin(x²)).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> work from the outside in, and multiply one slope for each layer.
                </p>
                <p>
                  There are three nested functions, so three factors: the outer exponential (its slope is itself, taken at sin(x²)), then cos taken at
                  x², then 2x. Result: e^(sin(x²)) · cos(x²) · 2x. Keep each inner expression unchanged.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "If f(x) = x·x, the graph has x feeding a multiply node twice. Why is the gradient 2x and not x?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> x has two paths to the output, and you add them.
                </p>
                <p>
                  At the multiply node, the slope for the first input is the second input, x. The slope for the second input is also x. Sum over paths:
                  x + x = 2x. Autograd does this by adding (+=) into each node’s gradient. That is also why you must reset gradients to zero between
                  update steps in PyTorch.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Derive the gradient of the logistic regression loss for one example.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is the prediction error times the input.
                </p>
                <p>
                  The score is z = wᵀx + b (weights times inputs, added up, plus a constant b), and σ(z) is the predicted chance. The loss, called
                  cross-entropy, is L = −[y log σ(z) + (1 − y) log(1 − σ(z))]. Using σ′ = σ(1 − σ): ∂L/∂σ = −y/σ + (1 − y)/(1 − σ). Multiply by σ(1 −
                  σ) to get ∂L/∂z = σ(z) − y. Then ∂z/∂w = x and ∂z/∂b = 1, so ∇_w L = (σ(z) − y)·x and ∂L/∂b = σ(z) − y. (∇_w L means the list of
                  slopes for all the weights.) The sigmoid’s slope cancels, which is why cross-entropy trains better than squared error on a sigmoid.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Walk through backprop for a one-neuron network a = σ(wx + b), L = (a − y)².",
            a: (
              <>
                <p>
                  <strong>In short:</strong> compute forwards and save the values, then multiply local slopes backwards.
                </p>
                <p>
                  Forward: z = wx + b, a = σ(z), L = (a − y)², storing z and a. Backward: ∂L/∂a = 2(a − y). ∂L/∂z = ∂L/∂a · σ(z)(1 − σ(z)). ∂L/∂w =
                  ∂L/∂z · x. ∂L/∂b = ∂L/∂z · 1. Then update w ← w − η ∂L/∂w, where η (“eta”) is the step size.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the gradient of softmax followed by cross-entropy with respect to the logits?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> predicted chances minus the true answer, p − y.
                </p>
                <p>
                  Logits z are the raw scores, and softmax turns them into chances p. The target y is one-hot: 1 for the true class, 0 elsewhere. L =
                  −Σ yᵢ log pᵢ. The softmax Jacobian is ∂pᵢ/∂zⱼ = pᵢ(δᵢⱼ − pⱼ), where δᵢⱼ is 1 if i = j and 0 if not. Chaining: ∂L/∂zⱼ = −Σᵢ
                  (yᵢ/pᵢ) pᵢ(δᵢⱼ − pⱼ) = −yⱼ + pⱼ Σᵢ yᵢ = pⱼ − yⱼ. Libraries join the two steps to use this clean gradient and to avoid number
                  overflow (the log-sum-exp trick).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Forward-mode vs reverse-mode autodiff: when would you use each?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> forward for few inputs, reverse for few outputs.
                </p>
                <p>
                  For f: ℝⁿ → ℝᵐ, forward mode pushes a tangent vector (a chosen nudge) from input to output and gives one Jacobian column per pass, so
                  n passes for all of it. Reverse mode pulls a cotangent (a weighting of the outputs) back and gives one row per pass, so m passes. A
                  training loss has m = 1 and n huge, so reverse mode needs about n times fewer passes. The price is storing activations, which
                  gradient checkpointing reduces (store a few, recompute the rest). Forward mode suits few inputs and many outputs, and
                  Jacobian-vector products. Combining the two gives cheap Hessian-vector products (the Hessian is the table of second derivatives).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why do residual connections help very deep networks train?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they give the gradient a straight path back.
                </p>
                <p>
                  A residual block computes h + F(h), so its Jacobian is I + ∂F/∂h (I is the matrix version of 1). The gradient to an early layer is a
                  product of such terms. It expands into a sum over paths that includes the pure identity path. So small values of ∂F/∂h alone
                  cannot make it vanish. Without the skip, it would be a product of ∂F/∂h alone. ResNets, transformers and LSTMs (with their additive cell
                  state) all use this idea.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your 50-layer network's early-layer weights barely change while the last layers train fine. Diagnose and fix.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> this is the classic sign of vanishing gradients.
                </p>
                <p>
                  The product of per-layer Jacobians shrinks geometrically (by a factor each layer) with depth. Confirm by logging the size of the
                  gradient at each layer. Fixes: ReLU-family activations instead of sigmoid or tanh, He initialization, batch or layer normalization,
                  and residual connections. Also check that the values going into the activations are not stuck in flat parts. If the gradient sizes
                  blow up instead, clip gradients and lower the learning rate.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
