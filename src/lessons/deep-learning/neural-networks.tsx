import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ForwardPassSteps, HingeApproximation, NetPlayground, ParamCounter } from "./widgets/neural-networks";

/** Left: the four switch positions. Right: the same four as the two helpers see them. Filled dot = light on. */
function SwitchPicture() {
  return (
    <svg
      viewBox="0 0 260 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Left: four switch positions in a square, with the two lights-on dots at opposite corners. Right: in the helpers' numbers the two lights-on dots fall on the same spot, and one straight line separates it from the two lights-off dots"
    >
      <line x1={24} y1={130} x2={110} y2={130} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={24} y1={130} x2={24} y2={44} stroke="#a1a1aa" strokeWidth={1.5} />
      <circle cx={24} cy={130} r={6} fill="#fff" stroke="#18181b" strokeWidth={2} />
      <circle cx={94} cy={60} r={6} fill="#fff" stroke="#18181b" strokeWidth={2} />
      <circle cx={24} cy={60} r={6} fill="#4f46e5" />
      <circle cx={94} cy={130} r={6} fill="#4f46e5" />
      <line x1={142} y1={130} x2={250} y2={130} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={142} y1={130} x2={142} y2={44} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={165} y1={130} x2={255} y2={85} stroke="#ea580c" strokeWidth={2.5} />
      <circle cx={142} cy={130} r={6} fill="#fff" stroke="#18181b" strokeWidth={2} />
      <circle cx={232} cy={85} r={6} fill="#fff" stroke="#18181b" strokeWidth={2} />
      <circle cx={187} cy={130} r={6} fill="#4f46e5" />
      <text x={66} y={16} fontSize={11} textAnchor="middle" fill="#52525b">
        two switches
      </text>
      <text x={196} y={16} fontSize={11} textAnchor="middle" fill="#52525b">
        two helpers
      </text>
      <text x={66} y={30} fontSize={10} textAnchor="middle" fill="#52525b">
        no line works
      </text>
      <text x={196} y={30} fontSize={10} textAnchor="middle" fill="#c2410c">
        one line works
      </text>
      <text x={66} y={148} fontSize={10} textAnchor="middle" fill="#52525b">
        switch a →
      </text>
      <text x={196} y={148} fontSize={10} textAnchor="middle" fill="#52525b">
        helper 1 →
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A staircase light has one switch at the bottom and one at the top. The light is on when exactly one switch is up. Can a machine that only
          multiplies, adds and compares work out this rule?
        </p>
        <p>
          One such unit cannot. A few of them, arranged in two steps, can. That arrangement is a <strong>neural network</strong>. We will build one
          by hand, then let you train one in your browser.
        </p>
      </Lead>

      <BigIdea
        hook="The first step invents new, more useful numbers from the inputs. The last step makes an easy decision from those numbers."
        because="A single unit can only cut the data with one straight line. Earlier units can move the points to new places where one straight line is enough."
      >
        <SwitchPicture />
      </BigIdea>

      <Section id="by-hand" title="The staircase light, by hand" eyebrow="Start here">
        <p>
          Write 1 for a switch that is up and 0 for down. A <strong>neuron</strong> is a small calculator. It multiplies each input by a number,
          adds the results, and compares the total with a limit. Above the limit means “on”.
        </p>
        <QuickCheck
          kind="predict"
          question="The light should be on for (0, 1) and (1, 0), and off for (0, 0) and (1, 1). Can you choose numbers so that ONE neuron does this?"
          options={["Yes: give both switches the weight 1", "Yes: give one switch a negative weight", "No numbers can do it", "Yes, but only after long training"]}
          answer={2}
          explanation="No numbers can do it. On a square drawing of the four cases, the two “on” corners sit opposite each other. A neuron splits the square with one straight line, and no straight line puts those two corners alone on one side. See the picture above."
        />
        <p>
          So use three neurons: two <strong>helpers</strong> and one <strong>boss</strong>. Each helper adds its inputs, then applies one rule:
          keep the number if it is positive, otherwise use 0. This rule is called <strong>ReLU</strong>.
        </p>
        <ul>
          <li>
            <strong>Helper 1</strong> = ReLU(a + b). It counts how many switches are up.
          </li>
          <li>
            <strong>Helper 2</strong> = ReLU(a + b − 1). It counts how many are up beyond the first.
          </li>
          <li>
            <strong>Boss</strong> = helper 1 − 2 × helper 2. It reads only the helpers, never the switches.
          </li>
        </ul>
        <CompareTable
          head={["a, b", "Helper 1", "Helper 2", "Boss", "Light"]}
          rows={[
            ["0, 0", "0", "0", "0 − 2×0 = 0", "off"],
            ["0, 1", "1", "0", "1 − 2×0 = 1", "on"],
            ["1, 0", "1", "0", "1 − 2×0 = 1", "on"],
            ["1, 1", "2", "1", "2 − 2×1 = 0", "off"],
          ]}
          caption="The boss column gives 0, 1, 1, 0: exactly the rule we wanted."
        />
        <p>
          The helpers made two new facts: “how many are up” and “how many beyond one”. From those facts the decision is easy. Real networks do the
          same with many more helpers, and they <em>learn</em> the numbers from examples instead of being told them.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The two switches, a and b", "input layer (features = input numbers)"],
            ["The two helpers", "hidden layer: you do not see its values from outside"],
            ["The boss", "output layer"],
            ["The multipliers: 1, 1, 1, 1 and then 1, −2", "weights"],
            ["The number added: 0 for helper 1, −1 for helper 2, 0 for the boss", "biases"],
            ["ReLU, the rule applied after adding", "activation function"],
            ["Working from switches to light", "forward pass"],
            ["2 helpers side by side", "width 2"],
            ["2 steps that have weights (helpers, boss)", "depth 2"],
            ["All weights and biases together", "parameters: 9"],
          ]}
        />
        <p>
          Count the 9. The helper layer has 2 × 2 = 4 weights and 2 biases. The boss has 2 weights and 1 bias. So 4 + 2 + 2 + 1 = 9. A bias of 0
          still counts, because training could change it.
        </p>
      </Section>

      <Section id="forward-pass" title="The forward pass" eyebrow="Basics">
        <p>
          Think of an assembly line. Each station receives a list of numbers, works on it, and passes a new list on. A station is a{" "}
          <strong>layer</strong>. When every neuron in it reads every number from before, it is a <strong>fully connected layer</strong>. A network
          made of such layers is often called an <strong>MLP</strong> (multi-layer perceptron).
        </p>
        <p>
          We can write one layer in a single line. Put its weights in a grid, called a <strong>matrix</strong>, with one row for each neuron. A
          list of numbers is a <strong>vector</strong>.
        </p>
        <Formula
          label="One layer in matrix form"
          tex={String.raw`z^{(l)} = W^{(l)} a^{(l-1)} + b^{(l)}, \qquad a^{(l)} = \phi\!\left(z^{(l)}\right)`}
          where={[
            [String.raw`l`, "the layer number (a label, not a power)"],
            [String.raw`a^{(l-1)}`, "the numbers coming in from the layer before"],
            [String.raw`a^{(0)}`, "the input features x"],
            [String.raw`W^{(l)}`, "weight matrix, shape (n_l × n_{l-1}): neurons in this layer × numbers coming in"],
            [String.raw`b^{(l)}`, "bias vector: one bias per neuron, shape (n_l,)"],
            [String.raw`z^{(l)}`, "the totals, before the activation"],
            [String.raw`\phi`, "the activation (ReLU, tanh, ...), applied to each number separately"],
          ]}
        >
          <strong>In words:</strong> multiply by the weights, add the biases, then apply the activation. For the helpers with switches (1, 1): each
          row of W is (1, 1), so both totals start at 2. Adding the biases (0, −1) gives z = (2, 1). ReLU keeps both.
        </Formula>
        <p>
          The shapes must chain: the number of columns of <Tex>W</Tex> equals the number of values coming in. The last layer is treated
          differently. To answer yes or no, it usually ends in a <strong>sigmoid</strong>, which squashes any number into 0 to 1, read as a chance.
          To predict a quantity such as a price, it applies no activation. To pick one of several classes, it usually uses <strong>softmax</strong>,
          which turns scores into chances that add to 1.
        </p>
        <p>
          Below is a slightly bigger network, 2-3-2-1: 2 inputs, hidden layers of 3 and 2 neurons, 1 output. Its weights are random, not trained.
          Press the step buttons and check each sum. Then move an input and see what changes.
        </p>
        <ForwardPassSteps />
        <QuickCheck
          question="A layer takes 100 numbers in and has 30 neurons. How many parameters does it have?"
          options={["3,000", "3,030", "3,100", "130"]}
          answer={1}
          explanation="30 × 100 = 3,000 weights, plus one bias for each of the 30 neurons. That makes 3,030."
        />
      </Section>

      <Section id="why-nonlinear" title="Why depth needs non-linearity" eyebrow="Core">
        <p>
          Picture two currency exchanges in a row: rupees to dollars, then dollars to euros. Together they are still one exchange rate. Layers
          without an activation behave the same way: two of them collapse into one.
        </p>
        <Formula
          label="Two layers with no activation"
          tex={String.raw`W_2(W_1 x + b_1) + b_2 = (W_2 W_1)\,x + (W_2 b_1 + b_2)`}
          where={[
            [String.raw`x`, "the inputs"],
            [String.raw`W_1,\ b_1`, "weights and biases of the first layer"],
            [String.raw`W_2,\ b_2`, "weights and biases of the second layer"],
          ]}
        >
          <strong>In words:</strong> the right side is again “one matrix times x, plus one bias”. So it is one layer, called a <strong>linear map</strong>. Remove ReLU from the
          staircase helpers and the boss gets (a + b) − 2 × (a + b − 1) = 2 − a − b. That gives 2, 1, 1, 0, and the rule is lost.
        </Formula>
        <p>
          A <strong>non-linearity</strong> is an activation that bends: its graph is not one straight line. It is what lets each extra layer add
          something new.
        </p>
        <p>
          Now train a network yourself. It learns to colour the plane so that blue and orange dots land on their own colour.{" "}
          <strong>Training</strong> means changing the weights a little, many times, to lower the <strong>loss</strong> (a score for how wrong the
          network is). <strong>Learning rate</strong> is the size of each change. <strong>tanh</strong> is another bending activation: it squashes
          numbers into −1 to 1. First train on Circles. Then set Activation to “None” and try again.
        </p>
        <NetPlayground />
        <Callout kind="tip" title="Things to try">
          <p>
            Circles with 1 neuron per layer fails; with 3 or more it usually works. XOR (the staircase rule, with many dots) needs at least 2, and 3 or
            4 learn it better. The spiral needs more: try 2 layers of 6 neurons with a learning rate of 0.01, and give it about 1,000 epochs. With “None”, the border stays a straight line at any
            depth. Press Reset to start again from the same weights.
          </p>
        </Callout>
        <Trap
          title="“more layers always make a stronger model”"
          wrong="Stack 10 layers with no activations. Ten layers of weights must be far more powerful than one."
          right="The 10 layers equal 1 layer. With a sigmoid at the end, the whole stack is one logistic regression."
          why="A product of matrices is one matrix. You pay for all the parameters and get one straight cut."
        />
      </Section>

      <Section id="approximation" title="Universal approximation" eyebrow="Core">
        <p>
          Imagine drawing a curve with many short straight sticks. More sticks give a closer copy. ReLU neurons build curves in this way. With one
          input x, each neuron is flat up to some point and then adds a slope. That bent shape is called a <strong>hinge</strong>.
        </p>
        <Formula
          label="One hidden layer of ReLU neurons, one input"
          tex={String.raw`f(x) = b + \sum_{k} c_k \,\max(0,\; x - t_k)`}
          where={[
            [String.raw`x`, "the input"],
            [String.raw`t_k`, "the point where neuron k switches on (a “knot”)"],
            [String.raw`c_k`, "how much neuron k changes the slope from there"],
            [String.raw`b`, "the starting height"],
            [String.raw`\textstyle\sum_k`, "add up over all neurons k"],
          ]}
        >
          <strong>In words:</strong> start at height b and change the slope at each knot. The staircase boss is one of these, with x = a + b: it is
          max(0, x) − 2 × max(0, x − 1). It rises from 0 to 1, then falls back to 0.
        </Formula>
        <p>
          This leads to the <strong>universal approximation theorem</strong>. One hidden layer with enough neurons can copy any continuous curve
          (no jumps), over a limited range, as closely as you like.
        </p>
        <p>
          Move the slider and watch the blue line close in on the orange one. The weights here are set by a formula, not trained. On the sine, 1 or
          2 neurons give a flat line, so go higher.
        </p>
        <HingeApproximation />
        <Trap
          title="“one layer can fit anything, so training will find the fit”"
          wrong="The theorem covers my problem, so one hidden layer trained on my data will work."
          right="The theorem only says that good weights exist. You still have to find them, afford enough neurons, and check the model on new data."
          why="It does not say how many neurons you need (it can be a huge number), whether gradient descent (step-by-step training) finds the weights, or whether they generalize (work on new data)."
        />
        <Callout kind="note" title="Going deeper: the exact statement">
          <p>
            The function is continuous on a compact set (closed and bounded), and the activation is suitable: for example, any continuous one that
            is not a polynomial. Depth does not add to what can be approximated in this sense. It can make many functions far cheaper to represent.
          </p>
        </Callout>
      </Section>

      <Section id="counting" title="Parameters, depth and width" eyebrow="Advanced">
        <p>
          Interviewers often ask you to count parameters, because they decide how much memory a model needs. The rule is the one you used for the
          9: for each layer, inputs × outputs, plus outputs.
        </p>
        <Formula
          label="Number of parameters"
          tex={String.raw`\sum_{l} \big(n_{l-1}\, n_l + n_l\big)`}
          where={[
            [String.raw`n_l`, "the number of neurons in layer l"],
            [String.raw`n_0`, "the number of inputs"],
            [String.raw`\textstyle\sum_l`, "add up over all layers"],
          ]}
        >
          <strong>In words:</strong> weights plus biases, layer by layer. For 2-2-1: (2 × 2 + 2) + (2 × 1 + 1) = 9.
        </Formula>
        <p>
          Change the sizes and watch which layer holds most of the parameters. “Linear(784, 128)” means a layer with 784 numbers in and 128 out.
        </p>
        <ParamCounter />
        <Callout kind="note" title="Going deeper: the cost of a forward pass">
          <p>
            Each weight costs about two FLOPs (arithmetic operations) per example: one multiply and one add.
          </p>
        </Callout>
        <SubHeading>Depth versus width</SubHeading>
        <p>
          To grow a network, you can add neurons to a layer (wider) or add layers (deeper). Wide is like one huge team doing everything at once.
          Deep is like stations that build on each other’s work: edges, then shapes, then objects.
        </p>
        <CompareTable
          head={["", "Wider", "Deeper"]}
          rows={[
            ["Capacity (what it can fit)", "Grows smoothly; universal approximation covers it", "Builds features from features: the number of straight pieces can grow exponentially with depth"],
            ["Parameters", "With 2 or more hidden layers, grow roughly with width squared (with 1, in a straight line)", "Grow in a straight line with depth"],
            ["Training", "Easier, steadier", "Needs care: good starting weights, normalization (rescaling values inside), shortcuts that skip layers (residual connections)"],
            ["Typical use", "Tables of data, small MLPs", "Images and language, where features build in levels"],
          ]}
        />
        <p>
          Here is the playground’s 2-6-6-1 network in PyTorch, a popular library. It learns the four staircase rows. An <strong>epoch</strong> is
          one pass over all the data. A <strong>logit</strong> is the raw score before the sigmoid. The loss is <strong>cross-entropy</strong>, the
          usual one for yes or no answers. <strong>Adam</strong> is a common method for updating the weights.
        </p>
        <CodeBlock
          lang="python"
          title="The staircase light, learned in PyTorch"
          code={`import torch
from torch import nn

torch.manual_seed(0)
X = torch.tensor([[0., 0.], [0., 1.], [1., 0.], [1., 1.]])   # the two switches
y = torch.tensor([0., 1., 1., 0.])                           # light off or on

model = nn.Sequential(
    nn.Linear(2, 6), nn.Tanh(),
    nn.Linear(6, 6), nn.Tanh(),
    nn.Linear(6, 1),               # one raw score (logit)
)
loss_fn = nn.BCEWithLogitsLoss()   # applies the sigmoid itself
opt = torch.optim.Adam(model.parameters(), lr=0.03)

for epoch in range(500):
    opt.zero_grad()
    loss = loss_fn(model(X).squeeze(1), y)
    loss.backward()
    opt.step()

print(sum(p.numel() for p in model.parameters()))   # 18 + 42 + 7
print((torch.sigmoid(model(X)) > 0.5).int().squeeze(1).tolist())`}
          output={`67
[0, 1, 1, 0]`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does one layer compute?", back: "z = W × a + b, then the activation on each number of z.\nMultiply, add, bend." },
            { front: "Parameters of a layer with n inputs and m neurons?", back: "n × m weights + m biases." },
            { front: "What is the shape of W?", back: "(neurons in this layer) × (numbers coming in). One row per neuron." },
            { front: "Why does a network need activation functions?", back: "Without them, all layers collapse into one linear map (one matrix and one bias)." },
            { front: "Why can a hidden layer solve XOR when one neuron cannot?", back: "It gives the points new coordinates, where one straight line separates the two classes." },
            { front: "Universal approximation: will training find the good weights?", back: "Not guaranteed. The theorem only says they exist, with enough neurons. It says nothing about training or new data." },
            { front: "Can you start all weights at the same value?", back: "No. Neurons in a layer would compute the same thing and get the same updates, so they stay identical. Start them at random." },
            { front: "h1 = ReLU(a+b), h2 = ReLU(a+b−1). What is h1 − 2×h2 at (1, 1)?", back: "h1 = 2, h2 = 1, so 2 − 2 × 1 = 0. The light is off." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/neuron-perceptron", title: "The neuron", why: "The single unit that every layer is made of, and why it draws only one line." },
            { href: "/deep-learning/activation-functions", title: "Activation functions", why: "ReLU, tanh, sigmoid and others: how each one bends." },
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "How training works out which way to change every weight." },
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "A network with no hidden layer and a sigmoid at the end." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "One layer", body: "z = W a + b, then a = φ(z). W has shape (out × in); the biases add “out” more parameters." },
            { title: "Non-linearity is essential", body: "Stacked linear layers collapse into a single linear map." },
            { title: "Hidden neurons make new features", body: "Each ReLU neuron folds the inputs along a cut (straight in the first layer). Later layers combine the folds into more complex regions." },
            { title: "Universal approximation", body: "One wide enough hidden layer can approximate any continuous function on a limited range. It says nothing about learning it." },
            { title: "Count parameters", body: "Add (in × out + out) over the layers. Most sit between the pair of neighbouring layers with the largest in × out." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why do we need activation functions?",
            a: "Without them every layer is linear, and the whole network collapses into one linear transformation. A non-linearity lets each layer build richer functions on top of the previous one.",
          },
          {
            level: "Easy",
            q: "How many parameters does a 784-128-10 MLP have?",
            a: "First layer: 784 × 128 + 128 = 100,480. Second layer: 128 × 10 + 10 = 1,290. Total: 101,770.",
          },
          {
            level: "Medium",
            q: "What does the universal approximation theorem guarantee, and what does it not?",
            a: "In short: a good network exists, but you may not find it. Precisely: one hidden layer with a suitable non-linearity and enough units can approximate any continuous function on a compact domain to any accuracy. It does not say how many units are needed, that training finds the weights, or that the model will generalize.",
          },
          {
            level: "Medium",
            q: "Why is a single perceptron unable to solve XOR, and how does one hidden layer fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> one neuron draws one straight line, and XOR needs more. XOR is not <em>linearly separable</em>.
                </p>
                <p>
                  Proof: say the output is on when w₁a + w₂b &gt; T. Off at (0, 0) means T ≥ 0. On at (0, 1) and (1, 0) means w₂ &gt; T and w₁ &gt;
                  T. Then w₁ + w₂ &gt; 2T ≥ T, so (1, 1) is on too. A hidden layer of two units creates new features, and the output unit combines
                  them, as with the two helpers above.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why might you prefer deep over wide networks?",
            a: "In short: depth reuses work. It builds features from features, so some functions need exponentially fewer units than with one hidden layer. The cost is harder training (for example, vanishing gradients: the training signal fades in early layers), which good initialization, normalization and residual connections reduce.",
          },
          {
            level: "Hard",
            q: "Why can't you initialize all weights to zero (or the same constant)?",
            a: "In short: the units would stay copies of each other. With the same weights and biases, every unit in a layer computes the same output and receives the same gradient (update signal), so they never become different. Random starting weights break this symmetry. Their scale (Xavier, He) is chosen to keep the spread of the values stable across layers.",
          },
        ]}
      />
    </>
  );
}
