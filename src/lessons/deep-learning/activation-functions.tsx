import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex, TexBlock } from "@/components/math/tex";
import { ActivationExplorer, ActivationShapes, DeadReluLab, LinearCollapse } from "./widgets/activation-functions";

/** 2 × (3x + 3) + 4 for x = −2 … 2, without and with a ReLU gate. 1 step of x = 45 px, 1 unit of output = 5 px. */
function BendPicture() {
  return (
    <svg
      viewBox="0 0 240 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Without a gate the output is one straight line. With a ReLU gate the line is flat on the left and then turns upward"
    >
      <line x1={20} y1={140} x2={228} y2={140} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={30} y1={130} x2={210} y2={10} stroke="#ea580c" strokeWidth={2} strokeDasharray="5 4" />
      <polyline points="30,100 75,100 210,10" fill="none" stroke="#4f46e5" strokeWidth={3} />
      <circle cx={75} cy={100} r={5} fill="#4f46e5" />
      <text x={30} y={84} fontSize={11} fill="#4338ca">
        with a gate
      </text>
      <text x={75} y={116} fontSize={11} fill="#4338ca">
        ← the bend
      </text>
      <text x={98} y={135} fontSize={11} fill="#c2410c">
        no gate: straight
      </text>
      <text x={228} y={154} fontSize={10} textAnchor="end" fill="#52525b">
        input x →
      </text>
    </svg>
  );
}

export default function ActivationFunctions() {
  return (
    <>
      <Lead>
        <p>
          A shop changes a price with one rule, then changes the result with a second rule. Each rule only multiplies and adds. Can a long chain of
          such rules ever follow a curve, such as sales that stay flat and then climb?
        </p>
        <p>
          A neural network is a long chain of such rules. It can draw bends only because a small extra function sits between the steps. This lesson
          shows what that function does, which ones people use, and what can go wrong with each.
        </p>
      </Lead>

      <BigIdea
        hook="Multiply-and-add steps only make straight lines. A small gate between them makes a bend, and many bends can follow any shape you draw."
        because="Two straight-line rules in a row are still one straight-line rule. A gate treats some numbers differently from others, so the chain no longer folds into one rule."
      >
        <BendPicture />
      </BigIdea>

      <Section id="by-hand" title="Two machines in a row" eyebrow="Start here">
        <p>
          The first machine takes a number x and gives out <strong>3x + 3</strong>. The second takes that result, doubles it and adds 4. Try x = 1:
          the first gives 6, the second gives 2 × 6 + 4 = 16. Here are five inputs:
        </p>
        <CompareTable
          head={["Input x", "−2", "−1", "0", "1", "2"]}
          rows={[
            ["First: 3x + 3", "−3", "0", "3", "6", "9"],
            ["Second", "−2", "4", "10", "16", "22"],
          ]}
        />
        <p>
          The output rises by 6 at every step. The two machines together are one machine: 2 × (3x + 3) + 4 = <strong>6x + 10</strong>. Its graph is a
          straight line.
        </p>
        <QuickCheck
          kind="predict"
          question="Now put 100 multiply-and-add machines in a row, each with different numbers. Can the whole chain draw a curve?"
          options={["Yes, 100 steps are enough", "Only if the numbers are large", "No, it is still one straight line", "Only for negative inputs"]}
          answer={2}
          explanation="No. Any two neighbouring machines fold into one. Repeat that 99 times and a single multiply-and-add is left. More machines add nothing new."
        />
        <p>
          Now put a <strong>gate</strong> between the two machines. It lets a positive number through and turns a negative number into 0.
        </p>
        <CompareTable
          head={["Input x", "−2", "−1", "0", "1", "2"]}
          rows={[
            ["First: 3x + 3", "−3", "0", "3", "6", "9"],
            ["After gate", "0", "0", "3", "6", "9"],
            ["Second", "4", "4", "10", "16", "22"],
          ]}
        />
        <p>
          The output is flat from −2 to −1 (4, then 4). After that it rises by 6 each step. The line now has a <strong>bend</strong>. The bend is what
          makes extra machines useful.
        </p>

        <SubHeading>A second gate, and how steep it is</SubHeading>
        <p>
          Another popular gate is an S-shaped curve called the <strong>sigmoid</strong>. It squeezes any number into the range 0 to 1. Its{" "}
          <strong>slope</strong> says how much the output moves when you nudge the input. A network learns by passing a correction backward, from the
          last layer to the first. At every gate, the correction is multiplied by that gate&apos;s slope.
        </p>
        <CompareTable
          head={["Input", "Sigmoid slope"]}
          rows={[
            ["0 (steepest)", "0.25"],
            ["10", "about 0.000045"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Ten sigmoid gates in a row, each at its steepest (slope 0.25). Multiply the ten slopes. What is left of the correction?"
          options={["About 2.5", "About 0.25", "About 0.025", "About 0.00000095"]}
          answer={3}
          explanation="0.25 multiplied by itself 10 times is about 0.00000095, less than one millionth. This is the best case for these slopes. The layers near the input get almost no correction, so they hardly learn."
        />

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["One multiply-and-add machine", "a linear layer (here with one input and one output)"],
            ["The number you multiply by, and the number you add", "weight and bias"],
            ["The gate between the machines", "activation function"],
            ["A rule whose graph is not one straight line", "non-linear"],
            ["The gate “negative becomes 0”", "ReLU (rectified linear unit)"],
            ["The S-shaped gate", "sigmoid"],
            ["A gate that is almost flat, so its slope is near 0", "saturation"],
            ["The correction shrinking to almost nothing", "vanishing gradient"],
          ]}
        />
        <p>
          The <strong>gradient</strong> is the correction: it tells each weight which way to move, and how strongly. Passing it backward is called{" "}
          <strong>backpropagation</strong>.
        </p>
      </Section>

      <Section id="why-nonlinearity" title="Without a bend, depth is useless" eyebrow="Basics">
        <p>
          A real layer does the same multiply-and-add with many numbers at once. It takes a list of inputs <Tex>{String.raw`\mathbf x`}</Tex>,
          multiplies it by a grid of weights <Tex>W</Tex> (a matrix) and adds a list of biases <Tex>{String.raw`\mathbf b`}</Tex>. Two such layers
          still fold into one:
        </p>
        <Formula
          label="Two linear layers are one linear layer"
          tex={String.raw`W_2(W_1\mathbf x + \mathbf b_1) + \mathbf b_2 = \underbrace{(W_2W_1)}_{W}\,\mathbf x + \underbrace{(W_2\mathbf b_1 + \mathbf b_2)}_{\mathbf b}`}
          where={[
            [String.raw`W_1,\ \mathbf b_1`, "weights and biases of the first layer"],
            [String.raw`W_2,\ \mathbf b_2`, "weights and biases of the second layer"],
            [String.raw`W,\ \mathbf b`, "the single layer that does the same job"],
          ]}
        >
          <strong>In words:</strong> the first weight times the second weight gives one weight. The leftover additions give one bias. With the
          machines: weight 2 × 3 = 6, bias 2 × 3 + 4 = 10. The same folding works for any number of layers.
        </Formula>
        <p>
          The picture below sends a grid and a circle through two layers. Drag the arrow tips and compare panel 3 with panel 4. Then switch on ReLU.
        </p>
        <LinearCollapse />
        <p>
          The activation function <Tex>f</Tex> is applied to each number of the layer&apos;s result, one at a time:{" "}
          <Tex>{String.raw`\mathbf h = f(W\mathbf x + \mathbf b)`}</Tex>. Here <Tex>{String.raw`\mathbf h`}</Tex> is the layer&apos;s output. ReLU
          is straight on each side of zero, yet it folds the picture along one line (or flat surface) per neuron. A <strong>neuron</strong>, or
          unit, is one output of a layer. Layer after layer of folds can cut out very complicated regions.
        </p>
        <Trap
          title="“more layers always make a network more powerful”"
          wrong="I stacked 100 linear layers with no activation, so my network can learn curves."
          right="100 linear layers equal 1 linear layer. Put a non-linear activation between them."
          why="In the machines, 2 × (3x + 3) + 4 is only 6x + 10."
        />
        <QuickCheck
          question="A 20-layer network has no activation functions in its middle (hidden) layers and a sigmoid on the single output. Which model is it equal to?"
          options={["A 20-layer neural network", "Logistic regression", "A decision tree of depth 20", "A degree-20 polynomial classifier"]}
          answer={1}
          explanation={
            <>
              The 20 linear layers multiply out to one set of weights and one bias, so the output is{" "}
              <Tex>{String.raw`\sigma(\mathbf w^\top\mathbf x + b)`}</Tex>: the sigmoid of one weighted sum. That is logistic regression. It can only
              split the classes with a straight (flat) boundary, and it is now harder to train.
            </>
          }
        />
      </Section>

      <Section id="the-zoo" title="The common activation functions" eyebrow="Core">
        <p>
          Look at two things. The <strong>shape</strong> f(x) decides what the network can draw. The slope, or <strong>derivative</strong> f′(x),
          decides how much of the gradient gets through going backward.
        </p>
        <ul>
          <li>
            <strong>tanh</strong> (say “tan-h”) is an S-curve like the sigmoid, but it runs from −1 to 1.
          </li>
          <li>
            <strong>Leaky ReLU</strong> lets a little of a negative number through, instead of 0.
          </li>
          <li>
            <strong>GELU</strong> (Gaussian error linear unit) is a smooth ReLU with a small dip below zero.
          </li>
        </ul>
        <p>Pick each function below, drag the point, and watch the lower graph (the slope).</p>
        <ActivationExplorer />
        <CompareTable
          head={["Function", "Formula", "Range", "Derivative", "Use / watch out"]}
          rows={[
            ["Sigmoid", "1 / (1 + e⁻ˣ)", "(0, 1)", "σ(x)(1 − σ(x)) ≤ 0.25", "Yes/no outputs and gates. Saturates; outputs are all positive."],
            ["tanh", "(eˣ − e⁻ˣ)/(eˣ + e⁻ˣ)", "(−1, 1)", "1 − tanh²(x) ≤ 1", "Memory of recurrent networks. Centred on 0 but saturates."],
            ["ReLU", "max(0, x)", "[0, ∞)", "0 or 1", "Usual default for plain and image networks. Units can die."],
            ["Leaky ReLU", "x if x > 0 else αx", "all numbers", "α or 1", "Keeps a slope on the left. α is one more setting (default 0.01)."],
            ["ELU", "x if x > 0 else eˣ − 1", "(−1, ∞)", "1 or eˣ", "Smooth, average output nearer 0. Slower to compute."],
            ["GELU", "x · Φ(x)", "≈ [−0.17, ∞)", "Φ(x) + x φ(x)", "Used in BERT and GPT. Smooth, dips slightly."],
            ["Softplus", "log(1 + eˣ)", "(0, ∞)", "σ(x)", "Outputs that must be positive. Rare in hidden layers."],
          ]}
          caption="e ≈ 2.718 and log is the natural log. σ is the sigmoid. α (alpha) is the small leak slope. Φ(x) is the chance that a standard bell-curve number is below x, and φ is the height of that bell curve. SiLU (also called Swish), x·σ(x), behaves much like GELU. It is used in EfficientNet and, in a gated form called SwiGLU, in LLaMA-style language models."
        />

        <SubHeading>Saturation: why deep sigmoid networks were so hard to train</SubHeading>
        <p>
          Backpropagation multiplies the slopes along the path from the error back to a weight. Every sigmoid on that path gives a factor of at most
          0.25.
        </p>
        <Formula
          label="The sigmoid's slope"
          tex={String.raw`\sigma'(x) = \sigma(x)\,\big(1-\sigma(x)\big) \le \tfrac14`}
          where={[
            [String.raw`\sigma(x)`, "the sigmoid's output, between 0 and 1"],
            [String.raw`\sigma'(x)`, "its slope at x"],
          ]}
        >
          <strong>In words:</strong> slope = output × (1 − output). At x = 0 the output is 0.5, so the slope is 0.5 × 0.5 = 0.25. That is its highest
          value. Far from 0 the output is near 0 or 1, and the slope is near 0.
        </Formula>
        <Callout kind="note" title="Going deeper: the product over many layers">
          <TexBlock>{String.raw`\frac{\partial L}{\partial \mathbf h_1} = \frac{\partial L}{\partial \mathbf h_n}\, D_n W_n\, D_{n-1} W_{n-1} \cdots D_2 W_2`}</TexBlock>
          <p>
            <Tex>L</Tex> is the loss (the error score), <Tex>{String.raw`\mathbf h_k`}</Tex> is the output of layer k, <Tex>{String.raw`W_k`}</Tex> its
            weights and <Tex>{String.raw`D_k = \operatorname{diag}\big(f'(\mathbf z_k)\big)`}</Tex> the slopes of its gates on a diagonal.{" "}
            <Tex>{String.raw`\mathbf z_k`}</Tex> is the value before the gate. The symbol ∂ means “how much this changes when that changes”. Ten
            sigmoid layers scale the gradient by at most <Tex>{String.raw`0.25^{10} \approx 10^{-6}`}</Tex> from the slopes. Large weights can offset
            this, but they bring their own problems.
          </p>
        </Callout>
        <QuickCheck
          question="The number entering a gate is x = 6. Which activation lets the most gradient through?"
          options={["Sigmoid", "tanh", "ReLU", "They're all about the same"]}
          answer={2}
          explanation={
            <>
              ReLU&apos;s slope is exactly 1 for any positive input. At x = 6 the sigmoid&apos;s slope is σ(6)(1 − σ(6)) ≈ 0.0025, and tanh&apos;s is
              1 − tanh²(6) ≈ 0.000025. Both are saturated. Having no saturation on the positive side is the main reason ReLU replaced them in deep
              networks.
            </>
          }
        />
        <Callout kind="note" title="Going deeper: why outputs centred on 0 help">
          <p>
            Sigmoid outputs are always positive. Take one training example and a neuron fed by them. The gradient of weight i is{" "}
            <Tex>{String.raw`\partial L/\partial w_i = \delta\, x_i`}</Tex>, where <Tex>{String.raw`x_i`}</Tex> is input i and δ is one number shared by
            the whole neuron. So all its weights get the same sign: up together or down together. Reaching a target that needs some up and some down
            then takes a zig-zag path. tanh, ELU and normalization layers (which re-centre the numbers) ease this.
          </p>
        </Callout>
      </Section>

      <Section id="dead-relu" title="Dead ReLUs" eyebrow="Core">
        <p>
          ReLU has no slope at all on the negative side. Suppose the number entering a neuron&apos;s gate,{" "}
          <Tex>{String.raw`\mathbf w^\top\mathbf x + b`}</Tex> (weights times inputs, plus bias), is negative for <em>every</em> input in the data.
          Then it always outputs 0 and its slope is always 0. Its own weights get no gradient, so they usually never recover. This is a{" "}
          <strong>dead ReLU</strong>.
        </p>
        <p>
          In the lab below, press <strong>Huge update</strong>, then <strong>Train</strong>, and watch the dead cards stay dead. Then try Leaky ReLU.
        </p>
        <DeadReluLab />
        <p>
          A common cause is a <strong>learning rate</strong> (step size) that is too high: one big step pushes a bias far negative. Bad starting
          weights can do it too. To find dead units, count, for each layer, the units that output 0 for a whole batch of examples. Fixes:
        </p>
        <ul>
          <li>Lower the learning rate, or use warmup (start with small steps and grow them).</li>
          <li>
            Use He initialization (random starting weights sized for ReLU), sometimes with a small positive bias, so units start active on many
            inputs.
          </li>
          <li>Switch to Leaky ReLU, ELU or GELU, which have no flat zero region on the left. Far to the left, ELU and GELU slopes still get tiny.</li>
          <li>Add batch normalization, which re-centres the numbers before the gate so they are unlikely to drift all negative.</li>
        </ul>
        <Trap
          title="“this ReLU outputs 0, so it is dead”"
          wrong="The unit gave 0 for this input, so remove it."
          right="Check all the inputs. A unit that is 0 for x = −2 but 3 for x = 0 is alive."
          why="For any one input, often around half the ReLUs in a layer are off. This is called sparsity: it is cheap and works well."
        />
      </Section>

      <Section id="shapes" title="What shapes can a network draw?" eyebrow="Advanced">
        <p>
          Take a network with one input, one middle (<strong>hidden</strong>) layer and one output. Each hidden unit makes a stretched and shifted
          copy of the gate. The output adds the copies up.
        </p>
        <Formula
          label="One hidden layer, one input"
          tex={String.raw`\hat y(x) = \sum_j v_j\, f(w_j x + b_j) + c`}
          where={[
            [String.raw`\hat y`, "the network's answer (“y-hat”)"],
            [String.raw`w_j,\ b_j`, "weight and bias of hidden unit j"],
            [String.raw`v_j`, "how strongly unit j counts in the output"],
            [String.raw`c`, "a final number added at the end"],
            [String.raw`\textstyle\sum_j`, "add up over all hidden units"],
          ]}
        >
          <strong>In words:</strong> gate each unit, weigh the results, add them. With ReLU each copy has one bend, or <strong>kink</strong>, at{" "}
          <Tex>{String.raw`x = -b_j/w_j`}</Tex>. In the machines, 3x + 3 has its kink at −3 ÷ 3 = −1.
        </Formula>
        <p>
          So a ReLU network draws straight pieces joined at kinks (<strong>piecewise linear</strong>). With tanh or GELU the curve is smooth. Press{" "}
          <strong>Train</strong> below and compare the four shapes.
        </p>
        <ActivationShapes />
        <QuickCheck
          question="A ReLU network with one hidden layer of 8 units takes a single number as input. At most how many kinks can its output have?"
          options={["2", "8", "16", "256"]}
          answer={1}
          explanation={
            <>
              Each hidden unit switches on or off at one input value at most, <Tex>{String.raw`-b_j/w_j`}</Tex>. So there are at most 8 kinks and 9
              straight pieces. Stacking layers can do much more: the possible number of straight regions grows exponentially with depth, but only
              polynomially with width.
            </>
          }
        />
        <p>
          Far from the training data, a ReLU network keeps following its last straight piece. This is called extrapolating linearly. It is one
          reason ReLU classifiers can be very confident about inputs unlike anything they trained on.
        </p>
      </Section>

      <Section id="in-practice" title="Choosing an activation" eyebrow="In practice">
        <ul>
          <li>
            <strong>Hidden layers of plain networks (MLPs) and image networks (CNNs):</strong> ReLU with He initialization is the safe default. Try
            Leaky ReLU or GELU if you see dead units.
          </li>
          <li>
            <strong>Transformers</strong> (the design behind language models): GELU (BERT, GPT-2/3) or SwiGLU (LLaMA, PaLM).
          </li>
          <li>
            <strong>Recurrent networks</strong> (they read a sequence step by step): tanh for the memory, sigmoid for the gates. There a gate is a
            soft on/off switch between 0 and 1.
          </li>
          <li>
            <strong>Output layer:</strong> nothing for predicting a number. Sigmoid for yes/no, also for several labels that can be true together.
            Softmax for picking exactly one of several classes.
          </li>
        </ul>
        <p>
          <strong>Softmax</strong> turns a list of scores into positive shares that add up to 1. Take scores 2, 1 and 0. Raise e to each: 7.39,
          2.72, 1. Divide each by their total, 11.11: the shares are 0.67, 0.24 and 0.09. The raw scores are called <strong>logits</strong>. In
          PyTorch, give the logits to <code>BCEWithLogitsLoss</code> or <code>CrossEntropyLoss</code>. They apply the sigmoid or softmax for you, in
          a way that avoids rounding trouble.
        </p>
        <CodeBlock
          title="The two machines, then activations and their slopes in PyTorch"
          code={`import torch
import torch.nn as nn
import torch.nn.functional as F

# the two machines
m = torch.tensor([-2., -1., 0., 1., 2.])
first = 3 * m + 3
print("no gate:  ", (2 * first + 4).tolist())
print("with ReLU:", (2 * F.relu(first) + 4).tolist())

# sigmoid slope = output * (1 - output)
s = torch.sigmoid(torch.tensor([0., 10.], dtype=torch.float64))
slope0, slope10 = (s * (1 - s)).tolist()
print(f"sigmoid slope at 0 and 10: {slope0:.6f} {slope10:.6f}")

x = torch.linspace(-4, 4, 9, requires_grad=True)   # -4, -3, ..., 4
acts = {"sigmoid": torch.sigmoid, "tanh": torch.tanh, "relu": F.relu,
        "leaky": lambda t: F.leaky_relu(t, 0.01), "elu": F.elu,
        "gelu": F.gelu, "softplus": F.softplus}
for name, f in acts.items():
    (slope,) = torch.autograd.grad(f(x).sum(), x)   # slope at each x
    print(f"{name:8s} max slope on the grid: {slope.max():.3f}")

mlp = nn.Sequential(
    nn.Linear(784, 256), nn.ReLU(),
    nn.Linear(256, 256), nn.GELU(),
    nn.Linear(256, 10),             # no activation: logits for CrossEntropyLoss
)`}
          output={`no gate:   [-2.0, 4.0, 10.0, 16.0, 22.0]
with ReLU: [4.0, 4.0, 10.0, 16.0, 22.0]
sigmoid slope at 0 and 10: 0.250000 0.000045
sigmoid  max slope on the grid: 0.250
tanh     max slope on the grid: 1.000
relu     max slope on the grid: 1.000
leaky    max slope on the grid: 1.000
elu      max slope on the grid: 1.000
gelu     max slope on the grid: 1.085
softplus max slope on the grid: 0.982`}
        />
        <p>
          The grid only has whole numbers. GELU&apos;s true steepest slope is about 1.13, at x = √2, a little above 1. Softplus&apos; slope is σ(x),
          here σ(4) ≈ 0.982.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Why does a network need activation functions?", back: "Without them, any stack of layers folds into one linear layer, so it can only draw straight lines and flat boundaries." },
            { front: "ReLU: formula and slope?", back: "max(0, x). Slope 1 for x > 0 and 0 for x < 0." },
            { front: "Sigmoid slope formula, and its largest value?", back: "σ(x) × (1 − σ(x)). Largest value 0.25, at x = 0." },
            { front: "What is tanh in terms of the sigmoid?", back: "tanh(x) = 2σ(2x) − 1. Range −1 to 1, slope 1 − tanh²(x), at most 1." },
            { front: "Why do gradients vanish in deep sigmoid networks?", back: "Backpropagation multiplies one slope per layer, each at most 0.25. Ten give at most about 0.00000095, unless large weights offset it." },
            { front: "A ReLU outputs 0 for one input. Is it dead?", back: "No. It is dead only if it is 0 for every input in the data. Then its own weights get no gradient." },
            { front: "Should you apply softmax before PyTorch's CrossEntropyLoss?", back: "No. Pass the raw scores (logits). The loss applies softmax itself." },
            { front: "3x + 3, then ReLU, then double and add 4. Output at x = −2 and x = 2?", back: "x = −2: first gives −3, ReLU gives 0, output 4.\nx = 2: first gives 9, output 22." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/neuron-perceptron", title: "The neuron", why: "A weighted sum plus bias, followed by one of these gates." },
            { href: "/deep-learning/neural-networks", title: "Neural networks", why: "Many neurons and layers, with a gate between the layers." },
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "Where the slopes get multiplied together, layer by layer." },
            { href: "/deep-learning/training-stability", title: "Training stability", why: "Vanishing gradients, starting weights and normalization in full." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Why activations", body: "Without them, any stack of layers folds into one: W₂(W₁x + b₁) + b₂ = Wx + b." },
            { title: "Sigmoid / tanh", body: "Flat (saturated) for large |x|. σ′ ≤ 0.25, so gradients vanish in deep sigmoid nets. tanh = 2σ(2x) − 1 is centred on 0." },
            { title: "ReLU", body: "Slope 1 for x > 0: no saturation, cheap, many zeros. Slope 0 for x < 0: a unit off for all inputs is dead." },
            { title: "Fixing dead units", body: "Lower learning rate or warmup, He init, Leaky ReLU / ELU / GELU, batch norm. Watch the share of always-zero units." },
            { title: "Shapes", body: "ReLU nets are straight pieces (one hidden layer, one input: at most one kink per unit). tanh and GELU nets are smooth." },
            { title: "Defaults", body: "ReLU for plain and image networks, GELU or SwiGLU for transformers. Sigmoid and softmax mainly at outputs and gates." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why do neural networks need non-linear activation functions?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> without them, many layers do no more than one.
                </p>
                <p>
                  A chain of linear maps is linear: <Tex>{String.raw`W_2(W_1x+b_1)+b_2 = (W_2W_1)x + (W_2b_1+b_2)`}</Tex>. So a deep network would only
                  represent linear functions (flat decision boundaries). A non-linear activation lets each layer bend or fold the data, so later layers
                  can separate classes that no straight line could.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why is ReLU preferred over sigmoid for hidden layers?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> ReLU lets the learning signal through much better.
                </p>
                <p>
                  Its slope is exactly 1 for positive inputs, so gradients pass through active units without shrinking. The sigmoid&apos;s slope is at
                  most 0.25 and near 0 when saturated, which causes vanishing gradients in deep stacks. ReLU is also cheaper (no exponential), gives many
                  exact zeros, and often trains much faster. In the AlexNet paper, a small image network reached 25% training error about 6× faster with
                  ReLU than with tanh.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the dying ReLU problem? How would you detect and fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a unit gets stuck at 0 for every input and stops learning.
                </p>
                <p>
                  Its value before the gate is negative for every training input, so it gets exactly zero gradient and usually never recovers. (Momentum,
                  weight decay or changes in earlier layers can sometimes move it.) Typical causes are a learning rate that is too large or a poor start
                  that pushes biases very negative. Detect it by tracking, per layer, the share of units that are zero across a whole batch or epoch (one
                  pass over the data). Fix it with a smaller learning rate or warmup, He init, Leaky ReLU / ELU / GELU, or batch norm.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Which activation goes on the output layer for regression, binary classification, multi-class, and multi-label problems?",
            a: (
              <p>
                Regression (predict a number): none, or softplus/exp if the answer must be positive. Binary (yes/no): sigmoid. Multi-class (exactly one
                label): softmax. Multi-label (any set of labels): one separate sigmoid per label. In code you output logits and use{" "}
                <code>BCEWithLogitsLoss</code> or <code>CrossEntropyLoss</code>, which build the activation into the loss for numerical stability.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the derivative of the sigmoid and show that it never exceeds 1/4. How is tanh related?",
            a: (
              <p>
                <Tex>{String.raw`\sigma(x) = (1+e^{-x})^{-1}`}</Tex>, so <Tex>{String.raw`\sigma'(x) = e^{-x}/(1+e^{-x})^2 = \sigma(x)(1-\sigma(x))`}</Tex>.
                Write <Tex>{String.raw`p = \sigma(x)`}</Tex>, a number between 0 and 1. Then <Tex>{String.raw`p(1-p)`}</Tex> is largest at p = 1/2, giving
                1/4 at x = 0. Also <Tex>{String.raw`\tanh(x) = 2\sigma(2x) - 1`}</Tex>, so{" "}
                <Tex>{String.raw`\tanh'(x) = 4\sigma'(2x) = 1-\tanh^2(x) \le 1`}</Tex>: four times steeper at 0 and centred on 0, but it saturates in the
                same way.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why do transformers use GELU instead of ReLU?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is a smooth ReLU, and it trained these models a little better.
                </p>
                <p>
                  <Tex>{String.raw`\text{GELU}(x) = x\,\Phi(x)`}</Tex>. It still has a gradient for slightly negative inputs, has a derivative everywhere,
                  and is slightly non-monotonic (it dips to about −0.17 and comes back up). You can read it as the average of x times a random on/off
                  switch that is on with probability <Tex>{String.raw`\Phi(x)`}</Tex>, so larger inputs pass more often. The case for it comes from
                  experiments, not proof. Many newer language models use SwiGLU, a gated SiLU variant.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A ReLU network is a piecewise-linear function. What are the consequences?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is made of flat pieces, and the outermost pieces go on forever.
                </p>
                <p>
                  The input space is split into regions, and inside each the network is one multiply-and-add (an affine map). With one input and one
                  hidden layer of H units there are at most H kinks. Depth can make the number of regions grow exponentially, part of why depth is
                  powerful. Far from the data, outputs and logits can grow without limit, so ReLU classifiers can become extremely confident there. This
                  matters when you try to detect unfamiliar inputs. Also, the gradient with respect to the input is constant inside each region.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
