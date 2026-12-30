import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { MarginMistakes, NeuronPlayground, PerceptronTrainer, SeparateItYourself } from "./widgets/neuron-perceptron";

/** Three yes/no facts, each with its points, flowing into one unit that answers go or stay. */
function MatchPicture() {
  // [top of the box, label, points]
  const facts: [number, string, string][] = [
    [12, "friend coming?", "+3"],
    [62, "dry day?", "+2"],
    [112, "far away?", "−2"],
  ];
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three yes or no facts with points plus 3, plus 2 and minus 2 feed one circle, which adds them, takes away 3, and answers go if the total is 0 or more"
    >
      {facts.map(([y, label, points]) => (
        <g key={label}>
          <line x1={92} y1={y + 13} x2={152} y2={75} stroke="#a1a1aa" strokeWidth={2} />
          <rect x={4} y={y} width={88} height={26} rx={6} fill="#eef2ff" stroke="#4f46e5" />
          <text x={48} y={y + 17} fontSize={10} textAnchor="middle" fill="#18181b">
            {label}
          </text>
          <text x={106} y={y + 13} fontSize={11} fontWeight={700} textAnchor="middle" fill="#c2410c">
            {points}
          </text>
        </g>
      ))}
      <circle cx={180} cy={75} r={30} fill="#ffffff" stroke="#18181b" strokeWidth={2} />
      <text x={180} y={72} fontSize={10} textAnchor="middle" fill="#18181b">
        add up,
      </text>
      <text x={180} y={86} fontSize={10} textAnchor="middle" fill="#18181b">
        then −3
      </text>
      <line x1={210} y1={75} x2={226} y2={75} stroke="#18181b" strokeWidth={2} />
      <text x={242} y={72} fontSize={10} textAnchor="middle" fill="#18181b">
        ≥ 0?
      </text>
      <text x={242} y={87} fontSize={11} fontWeight={700} textAnchor="middle" fill="#4f46e5">
        go
      </text>
    </svg>
  );
}

export default function NeuronPerceptron() {
  return (
    <>
      <Lead>
        <p>
          Should you go to the match today? You check a few facts. Is a friend coming? Is it dry? Is the ground far away? Some facts push you
          towards going, some hold you back, and some matter more than others.
        </p>
        <p>
          A neuron decides in the same way. It gives every fact a number of points, adds them up and checks the total. Large networks are built from
          many of these small units. Here you will work one by hand, teach it from a mistake, and find a question that one unit can never answer.
        </p>
      </Lead>

      <BigIdea
        hook="A neuron gives each input some points, adds them up, and says yes if the total is high enough."
        because="Inputs that matter more get bigger points, and inputs that count against get minus points. Learning means changing the points after a mistake."
      >
        <MatchPicture />
      </BigIdea>

      <Section id="by-hand" title="Should you go to the match?" eyebrow="Start here">
        <p>Three facts, each either true or false. Each true fact is worth some points:</p>
        <ul>
          <li>
            A friend is coming: <strong>+3</strong> (this matters most).
          </li>
          <li>
            The day is dry: <strong>+2</strong>.
          </li>
          <li>
            The ground is far away: <strong>−2</strong>.
          </li>
        </ul>
        <p>
          Add the points of the true facts. You go only if they reach at least 3. That is the same as this: add the points, take away 3, and go if
          the result is 0 or more.
        </p>
        <QuickCheck
          kind="predict"
          question="Day A: your friend is coming (the biggest points of all). But it is raining and the ground is far. Does the rule say go?"
          options={["Go: the friend matters most", "Stay home", "It is exactly on the edge, so go", "The rule cannot decide"]}
          answer={1}
          explanation="Stay home. The friend gives 3, rain gives nothing, the distance takes away 2. That leaves 1, which does not reach 3. The biggest points do not decide on their own."
        />
        <CompareTable
          head={["Day", "Friend (+3)", "Dry (+2)", "Far (−2)", "Total − 3", "Answer"]}
          rows={[
            ["A", "yes: 3", "no: 0", "yes: −2", "1 − 3 = −2", "stay"],
            ["B", "no: 0", "yes: 2", "no: 0", "2 − 3 = −1", "stay"],
            ["C", "yes: 3", "yes: 2", "yes: −2", "3 − 3 = 0", "go"],
          ]}
          caption="Day C lands exactly on 0. The rule says 0 is enough, so you go."
        />

        <SubHeading>One lesson from a mistake</SubHeading>
        <p>On day A the rule said “stay home”. You went anyway, and it was great. So the rule was wrong, and we nudge its numbers towards “go”:</p>
        <StepsList
          items={[
            { title: "Nudge only what was true that day", body: "Friend: 3 → 4. Far: −2 → −1. Rain means “dry” was false, so dry stays at 2." },
            { title: "Nudge the number you always add", body: "−3 → −2. So you now need only 2 points to go." },
            { title: "Check day A again", body: "4 − 1 − 2 = 1. That is 0 or more, so the rule now says “go”." },
          ]}
        />
        <p>
          Notice that “far” went up too, from −2 to −1. You went despite the distance and enjoyed it, so distance now counts against you less.
        </p>
        <Trap
          title="“fixing one mistake changes only that one answer”"
          wrong="We fixed day A, so days B and C give the same answers as before."
          right="Day B now scores 0 + 2 + 0 − 2 = 0, so it flips from stay to go. Day C scores 4 + 2 − 1 − 2 = 3 and is still go."
          why="All days share the same numbers. That is why training looks at many examples, again and again."
        />

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The facts, written as 1 (true) or 0 (false)", "inputs", "x"],
            ["The points: 3, 2 and −2", "weights", "w"],
            ["The −3 that you always add", "bias", "b"],
            ["The total after adding the bias", "weighted sum", "z"],
            ["“Say 1 (go) if z is 0 or more, else 0”", "step function, a kind of activation function", "f"],
            ["The whole thing: weigh, add, step", "a neuron; with the step it is a perceptron", "ŷ = f(z)"],
            ["Nudging the numbers after a mistake", "perceptron learning rule", ""],
            ["The size of the nudge (here 1)", "learning rate", "η (“eta”)"],
            ["The border between “go” and “stay”: z = 0", "decision boundary", "z = 0"],
            ["Yes and no cases that one straight border can split", "linearly separable", ""],
          ]}
        />
        <p>
          Some questions cannot be split that way. Say two of your friends quarrel, so you go only if exactly one of them is coming. No choice of
          weights and bias gives that rule. It is called <strong>XOR</strong>, and it has its own section below.
        </p>
      </Section>

      <Section id="the-neuron" title="What one neuron computes" eyebrow="Basics">
        <p>
          You multiplied each fact by its weight, added everything and added the bias. A <strong>neuron</strong> does exactly this with any numbers,
          not only 0 and 1. Then it passes the total through an <strong>activation function</strong>, which turns the total into the output.
        </p>
        <Formula
          label="A single neuron"
          tex={String.raw`z = \mathbf w^\top \mathbf x + b = \sum_{i=1}^{d} w_i x_i + b, \qquad \hat y = f(z)`}
          where={[
            [String.raw`\mathbf x`, "the list of inputs"],
            [String.raw`\mathbf w`, "the list of weights: how much each input matters, and in which direction"],
            [String.raw`\mathbf w^\top \mathbf x`, "multiply the two lists pair by pair, then add (ᵀ turns the list w on its side)"],
            [String.raw`\sum_{i=1}^{d}`, "add up over all d inputs"],
            [String.raw`b`, "bias: moves the pass mark"],
            [String.raw`z`, "the total before the activation (also called the logit)"],
            [String.raw`f`, "the activation function"],
            [String.raw`\hat y`, "the output (say “y-hat”)"],
          ]}
        >
          <strong>In words:</strong> multiply each input by its weight, add them up, add the bias, then apply f. Day A: z = 3 × 1 + 2 × 0 + (−2) × 1
          − 3 = −2, and the step turns −2 into 0 (stay).
        </Formula>
        <p>
          The original <strong>perceptron</strong> (Rosenblatt, 1958) uses a hard step: output 1 if <Tex>z \ge 0</Tex>, else 0. A{" "}
          <strong>sigmoid</strong> is a smooth S-shaped curve that turns z into a number between 0 and 1. With a sigmoid, the same neuron is the model
          used in <strong>logistic regression</strong>, and it gives a probability instead of a hard yes or no. Inside big networks a third choice,
          ReLU (keep positive totals, turn negative ones into 0), is common.
        </p>

        <SubHeading>The picture: a neuron draws a line</SubHeading>
        <p>
          With two inputs you can plot each case as a point. The points where <Tex>z = 0</Tex> form a straight line: the decision boundary. One side
          says 1, the other says 0. With three inputs the boundary is a flat sheet, and with more it is called a <strong>hyperplane</strong>.
        </p>
        <ul>
          <li>
            <strong>The weights turn the line.</strong> Seen as an arrow, w is perpendicular (at a right angle) to the boundary and points to the
            side that says 1.
          </li>
          <li>
            <strong>The bias slides the line</strong> without turning it. Without a bias, the boundary must pass through the point (0, 0).
          </li>
          <li>
            <strong>z tells you the distance.</strong> Divide z by the length of the weight arrow, written <Tex>{String.raw`\lVert\mathbf w\rVert`}</Tex>.
            You get the distance from the point to the line, with a plus or minus sign for the side.
          </li>
        </ul>
        <Formula
          label="Signed distance from a point to the boundary"
          tex={String.raw`d(\mathbf x) = \frac{\mathbf w^\top \mathbf x + b}{\lVert \mathbf w \rVert}`}
          where={[
            [String.raw`\lVert \mathbf w \rVert`, "length of w: square each weight, add, take the square root"],
            [String.raw`d(\mathbf x)`, "distance from point x to the line; the sign tells the side"],
          ]}
        >
          <strong>In words:</strong> the total, divided by the length of the weights. With w = (3, 4) and b = −5, the point (3, 4) has z = 9 + 16 − 5
          = 20. The length of w is 5, so the distance is 4. The line itself is <Tex>{String.raw`|b|/\lVert\mathbf w\rVert = 1`}</Tex> away from
          (0, 0).
        </Formula>
        <QuickCheck
          kind="predict"
          question="A sigmoid neuron: you multiply all the weights and the bias by 3. What happens?"
          options={[
            "The boundary moves 3× farther from (0, 0)",
            "The boundary stays put, and the change from 0 to 1 across it becomes sharper",
            "The boundary turns",
            "Nothing changes, not even the probabilities",
          ]}
          answer={1}
          explanation={
            <>
              The boundary is where z = 0, and 3 × 0 is still 0, so the line does not move. But every other z is now 3 times larger, so the
              probabilities move towards 0 and 1. The neuron sounds more sure. Check it below with the ×2 button.
            </>
          }
        />
        <p>
          Drag the black point across the line and watch z change sign. Then move the three sliders, and compare step with sigmoid.
        </p>
        <NeuronPlayground />
        <Callout kind="note" title="Going deeper: separable data and the biology">
          <p>
            Because a larger w sounds more sure, logistic regression on data that a line can split perfectly keeps growing{" "}
            <Tex>{String.raw`\lVert\mathbf w\rVert`}</Tex> without end, unless a penalty on large weights (regularization) stops it.
          </p>
          <p>
            The name comes from brain cells. Dendrites collect signals, synapse strengths act like weights, the cell body adds them, and the cell
            fires if the total crosses a threshold. The likeness stops there: real neurons send spikes over time, their branches are nonlinear, and
            they do not learn by backpropagation. Treat it as a memory aid, not a model.
          </p>
        </Callout>
      </Section>

      <Section id="perceptron-rule" title="The perceptron learning rule" eyebrow="Core">
        <p>
          This is the nudge from day A, made into a recipe. A coach does the same: keep quiet when the answer is right, correct it when it is wrong.
          To write it neatly, we label the right answers <Tex>{String.raw`y = +1`}</Tex> (yes) or <Tex>{String.raw`y = -1`}</Tex> (no). Then{" "}
          <Tex>{String.raw`y\,z > 0`}</Tex> means “correct”, because the label and the total have the same sign.
        </p>
        <StepsList
          items={[
            { title: "Start anywhere", body: "Choose starting weights and bias, often all zero." },
            {
              title: "Look at one example at a time",
              body: (
                <>
                  Compute <Tex>{String.raw`z = \mathbf w^\top \mathbf x + b`}</Tex>. If <Tex>{String.raw`y\,z > 0`}</Tex>, change nothing.
                </>
              ),
            },
            {
              title: "On a mistake, nudge towards the right answer",
              body: <Tex>{String.raw`\mathbf w \leftarrow \mathbf w + \eta\, y\, \mathbf x, \qquad b \leftarrow b + \eta\, y`}</Tex>,
            },
            { title: "Stop after a full pass with no mistakes", body: "Every example is then on its correct side. One pass over all the examples is called an epoch." },
          ]}
        />
        <p>
          In words: new weight = old weight + learning rate × right answer × input. An input that was 0 changes nothing. Day A, with η = 1 and y =
          +1: w goes from (3, 2, −2) to (4, 2, −1), and b from −3 to −2.
        </p>
        <p>With half the step, η = 0.5, day A would score −0.5 after one nudge. It would need another one.</p>
        <p>Press Next to see one correction at a time. Watch the line move towards fixing the ringed point.</p>
        <PerceptronTrainer />
        <Callout kind="intuition" title="Why the nudge helps">
          <p>
            Score the same example again after the update:{" "}
            <Tex>{String.raw`y\,z_{\text{new}} = y\,z + \eta\,(\lVert\mathbf x\rVert^2 + 1)`}</Tex>. The added part is always positive, so this example
            moves towards the correct side. One nudge may not be enough, and it can break other examples.
          </p>
        </Callout>
        <CodeBlock
          title="The perceptron in NumPy, run on day A"
          code={`import numpy as np

def perceptron(X, y, w=None, b=0.0, eta=1.0, epochs=100):
    """X: one row per example. y: labels, +1 or -1. Returns (w, b)."""
    w = np.zeros(X.shape[1]) if w is None else np.array(w, dtype=float)
    for _ in range(epochs):
        mistakes = 0
        for xi, yi in zip(X, y):
            if yi * (xi @ w + b) <= 0:   # wrong side, or exactly on the line
                w += eta * yi * xi
                b += eta * yi
                mistakes += 1
        if mistakes == 0:                 # a clean pass: done
            break
    return w, b

X = np.array([[1, 0, 1]])                 # day A: friend yes, dry no, far yes
y = np.array([+1])                        # you went and it was great
w, b = perceptron(X, y, w=[3, 2, -2], b=-3)
print(w, b)`}
          output="[ 4.  2. -1.] -2.0"
          highlightLines={[9, 10, 11]}
        />
        <Callout kind="note" title="Going deeper: the link to gradient descent">
          <p>
            A <strong>loss</strong> is a number that says how wrong an answer is. The <strong>perceptron loss</strong> is{" "}
            <Tex>{String.raw`\max(0, -y\,z)`}</Tex>: zero for a correct example, and larger the further a mistake is on the wrong side. The update above
            is one step of stochastic gradient descent (SGD: improve using one example at a time, moving downhill on the loss). So the perceptron is an
            early ancestor of how networks train today.
          </p>
        </Callout>
      </Section>

      <Section id="xor" title="AND and OR, yes. XOR, never." eyebrow="Core">
        <p>
          One neuron draws one straight border. <strong>AND</strong> (1 only if both inputs are 1) and <strong>OR</strong> (1 if at least one is 1)
          can be split that way, so they are linearly separable. <strong>XOR</strong> is 1 when exactly one input is 1. Its two “1” corners sit
          diagonally opposite each other, so no single line can cut them off from the other two.
        </p>
        <p>Drag the line and try to score 4 out of 4 for each rule. Then switch on a second neuron.</p>
        <SeparateItYourself />
        <p>
          The fix is to <strong>stack neurons</strong>. A first row of neurons, called a <strong>hidden layer</strong>, each draws its own line. A
          final neuron combines their answers. For XOR: “at least one friend” and “not both friends”.
        </p>
        <Formula
          label="XOR from three perceptrons"
          tex={String.raw`\begin{aligned} h_1 &= \text{step}(x_1 + x_2 - 0.5) \\ h_2 &= \text{step}(-x_1 - x_2 + 1.5) \\ \hat y &= \text{step}(h_1 + h_2 - 1.5) \end{aligned}`}
          where={[
            [String.raw`h_1`, "hidden neuron 1: OR (at least one)"],
            [String.raw`h_2`, "hidden neuron 2: NAND (not both)"],
            [String.raw`\hat y`, "output neuron: AND of the two"],
          ]}
        >
          <strong>In words:</strong> say yes if at least one is true and not both are true. Check (1, 1): <Tex>h_1 = 1</Tex>,{" "}
          <Tex>{String.raw`h_2 = \text{step}(-0.5) = 0`}</Tex>, so <Tex>{String.raw`\hat y = \text{step}(-0.5) = 0`}</Tex>. Check (0, 1):{" "}
          <Tex>h_1 = h_2 = 1</Tex>, so <Tex>{String.raw`\hat y = \text{step}(0.5) = 1`}</Tex>.
        </Formula>
        <QuickCheck
          question="Which of these two-input yes/no rules can a single perceptron NOT compute?"
          options={["NAND", "x₁ AND (NOT x₂)", "XNOR (1 when x₁ = x₂)", "Always 1"]}
          answer={2}
          explanation={
            <>
              XNOR is XOR with the answers flipped, so it has the same diagonal pattern. There are 16 yes/no rules of two inputs. Only XOR and XNOR are
              not linearly separable. “x₁ AND NOT x₂” has one corner on its own, so one line cuts it off.
            </>
          }
        />
        <p>
          There is a second fix: build a better input. Add <Tex>x_1 x_2</Tex> (1 only if both are 1) as a third input. Now one neuron can do it, for
          example <Tex>{String.raw`z = x_1 + x_2 - 2x_1x_2 - 0.5`}</Tex>. Hidden layers do this job for you: they <em>learn</em> the new inputs that let
          the final neuron split the cases.
        </p>
        <CodeBlock
          title="A neuron and an XOR network in PyTorch"
          code={`import torch
import torch.nn as nn

torch.manual_seed(0)

neuron = nn.Sequential(nn.Linear(2, 1), nn.Sigmoid())   # sigmoid(w.x + b)
print(neuron[0].weight.shape, neuron[0].bias.shape)

X = torch.tensor([[0., 0.], [0., 1.], [1., 0.], [1., 1.]])
y = torch.tensor([[0.], [1.], [1.], [0.]])                # XOR

net = nn.Sequential(nn.Linear(2, 4), nn.Tanh(), nn.Linear(4, 1))  # one hidden layer
opt = torch.optim.Adam(net.parameters(), lr=0.05)
for step in range(1000):
    loss = nn.functional.binary_cross_entropy_with_logits(net(X), y)
    opt.zero_grad()
    loss.backward()
    opt.step()

print((net(X) > 0).int().squeeze())`}
          output={"torch.Size([1, 2]) torch.Size([1])\ntensor([0, 1, 1, 0], dtype=torch.int32)"}
          highlightLines={[12]}
        />
        <p>
          Here <code>Tanh</code> is another S-shaped activation, <code>Adam</code> is a popular version of gradient descent, and the loss is log loss,
          which punishes confident wrong answers heavily.
        </p>
        <Callout kind="note" title="Going deeper: history and a training trap">
          <p>
            In 1969 Minsky and Papert&apos;s book <em>Perceptrons</em> set out the limits of single-layer perceptrons, of which XOR is the smallest
            example. It is often credited with a long drop in interest and funding for neural networks, though it was not the only cause.
          </p>
          <p>
            Two hidden neurons are enough for XOR, as shown above. Yet gradient training with exactly 2 gets stuck for some random starts. A few extra
            hidden neurons usually make training much easier. This theme, more size helps training, returns in deep learning.
          </p>
        </Callout>
      </Section>

      <Section id="convergence" title="When does the perceptron stop?" eyebrow="Advanced">
        <p>
          Think of parking in a gap. A wide gap takes one try, a narrow one takes many small corrections. The perceptron is the same. If some line can
          split the data, it is <em>guaranteed</em> to stop. The distance from that line to the closest point is called the <strong>margin</strong>. A
          wide margin means that only a few mistakes are possible.
        </p>
        <Formula
          label="Perceptron convergence theorem (Novikoff, 1962)"
          tex={String.raw`\text{number of mistakes} \le \left(\frac{R}{\gamma}\right)^2`}
          where={[
            [String.raw`R`, "size of the data: the distance of the farthest point from (0, 0)"],
            [String.raw`\gamma`, "margin (“gamma”): distance from a separating line to the closest point"],
          ]}
        >
          <strong>In words:</strong> (farthest point ÷ margin), squared, caps the number of mistakes. With R = 5 and γ = 1 there are at most 25. The
          cap does not depend on how many points there are, or how many inputs.
        </Formula>
        <Callout kind="note" title="Going deeper: the exact statement and proof">
          <p>
            Assume <Tex>{String.raw`\lVert\mathbf x_i\rVert \le R`}</Tex> and a weight list u of length 1 with{" "}
            <Tex>{String.raw`y_i\,\mathbf u^\top\mathbf x_i \ge \gamma > 0`}</Tex> for every example i. A bias is handled by adding a constant input 1 to
            every x. Start at <Tex>{String.raw`\mathbf w_0 = 0`}</Tex> with <Tex>\eta = 1</Tex>. Each mistake raises{" "}
            <Tex>{String.raw`\mathbf w^\top\mathbf u`}</Tex> by at least <Tex>\gamma</Tex>, so after k mistakes{" "}
            <Tex>{String.raw`\mathbf w_k^\top\mathbf u \ge k\gamma`}</Tex>.
          </p>
          <p>
            Each mistake raises <Tex>{String.raw`\lVert\mathbf w\rVert^2`}</Tex> by at most <Tex>R^2</Tex>, because the cross term{" "}
            <Tex>{String.raw`2y\,\mathbf w^\top\mathbf x`}</Tex> is ≤ 0 on a mistake. So <Tex>{String.raw`\lVert\mathbf w_k\rVert \le \sqrt k\, R`}</Tex>.
            The Cauchy–Schwarz inequality says <Tex>{String.raw`\mathbf w_k^\top\mathbf u \le \lVert\mathbf w_k\rVert`}</Tex>. Hence{" "}
            <Tex>{String.raw`k\gamma \le \sqrt k\, R`}</Tex>, so <Tex>{String.raw`k \le R^2/\gamma^2`}</Tex>.
          </p>
        </Callout>
        <p>Make the margin smaller with the slider and watch the mistakes grow.</p>
        <MarginMistakes />
        <p>
          If the data are <strong>not</strong> separable, there is no guarantee at all: the weights keep changing for ever. Common fixes:
        </p>
        <ul>
          <li>
            <strong>Pocket algorithm</strong>: keep the best weights seen so far.
          </li>
          <li>
            <strong>Averaged perceptron</strong>: average the weights over all steps. It usually does better on new data too.
          </li>
          <li>Switch to a smooth loss with a single bowl shape (convex), such as log loss.</li>
        </ul>
        <SubHeading>Perceptron vs its relatives</SubHeading>
        <p>
          Logistic regression and the linear SVM (support vector machine, which looks for the widest empty strip) use the same total z. They differ in
          how they pick the line.
        </p>
        <CompareTable
          head={["", "Perceptron", "Logistic regression", "Linear SVM"]}
          rows={[
            ["Output", "Hard label", "Probability σ(z), σ = sigmoid", "Hard label (signed score)"],
            ["Loss (y = ±1)", "max(0, −y z)", "log(1 + e^(−y z))", "max(0, 1 − y z), plus a penalty λ‖w‖²"],
            ["Which line?", "Any separating line", "The most likely one (‖w‖ → ∞ on separable data without a penalty)", "The widest-margin line"],
            ["Non-separable data", "Never stops", "Converges to the best fit (convex)", "Converges (convex), allowing some errors"],
            ["Training", "One example at a time, only on mistakes", "Gradient descent / Newton", "Quadratic programming or subgradient descent"],
          ]}
        />
        <Trap
          title="“train a single neuron longer and it will learn XOR”"
          wrong="It scores 3 out of 4 after 100 passes, so give it 10,000 passes."
          right="No weights and bias score 4 out of 4. Add a hidden layer, or add the input x₁x₂."
          why="More passes only move the one straight line around. The limit is the shape of the model, not the training time."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does one neuron compute?", back: "z = w·x + b (inputs times weights, added up, plus the bias), then output f(z)." },
            { front: "The perceptron update on a mistake?", back: "w ← w + η y x\nb ← b + η y\nwith the right answer y = +1 or −1. No mistake, no change." },
            { front: "Signed distance from a point to the boundary?", back: "(w·x + b) ÷ ‖w‖, where ‖w‖ is the length of the weight list." },
            { front: "Why does a neuron need a bias?", back: "Without it the boundary must pass through (0, 0). The bias moves the pass mark, so the line can sit anywhere." },
            { front: "Why does a hidden layer solve XOR?", back: "Each hidden neuron draws its own line, and the output neuron combines them: OR and NAND, joined by AND." },
            { front: "Multiply w and b by 3. Does the boundary move?", back: "No. 3z = 0 exactly when z = 0. A sigmoid only gets sharper; a step gives the same answers." },
            { front: "From zero weights, does η change which mistakes a perceptron makes?", back: "No. All weights and totals are just scaled by η (> 0), so every sign stays the same." },
            { front: "w = (3, 4), b = −5, point (3, 4). z and distance?", back: "z = 9 + 16 − 5 = 20. ‖w‖ = 5, so the distance is 4." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "The same weighted sum wx + b, used as the answer itself." },
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "A sigmoid neuron, trained with log loss." },
            { href: "/deep-learning/activation-functions", title: "Activation functions", why: "What else can replace the step, and why it matters." },
            { href: "/deep-learning/neural-networks", title: "Neural networks", why: "Many neurons in layers, which gets past XOR." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "A neuron", body: "z = w·x + b, ŷ = f(z). Step gives a perceptron; sigmoid gives the logistic regression model." },
            { title: "Geometry", body: "w·x + b = 0 is the boundary. w is at a right angle to it, b shifts it, z/‖w‖ is the signed distance." },
            { title: "Perceptron rule", body: "On a mistake: w += η y x, b += η y. It is SGD on the loss max(0, −y z)." },
            { title: "Convergence", body: "Separable data: at most (R/γ)² mistakes. Not separable: never settles (use pocket, averaging or a convex loss)." },
            { title: "XOR", body: "Not linearly separable, so one neuron cannot do it. A hidden layer (OR + NAND → AND) or the input x₁x₂ fixes it." },
            { title: "Scale", body: "Multiply w and b by c > 0: same boundary, sharper sigmoid. From zero weights, η does not change the perceptron’s mistakes." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does a single artificial neuron compute, and what does it look like geometrically?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it takes a weighted sum of its inputs plus a bias, and passes it through an activation function. Picture a
                  straight border between two sides.
                </p>
                <p>
                  It computes <Tex>{String.raw`\hat y = f(\mathbf w^\top\mathbf x + b)`}</Tex>. The points where the sum is 0 form a hyperplane (a line
                  with two inputs). w is at a right angle to it, and b sets how far it is from the origin, <Tex>{String.raw`|b|/\lVert\mathbf w\rVert`}</Tex>.
                  With a step it is a linear classifier. With a sigmoid it outputs a probability that depends only on the signed distance to that
                  hyperplane, for fixed weights.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why do neurons need a bias term?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it lets the neuron choose its own pass mark.
                </p>
                <p>
                  Without b, the boundary <Tex>{String.raw`\mathbf w^\top\mathbf x = 0`}</Tex> always passes through the origin, so the neuron cannot
                  express a threshold such as “x₁ + x₂ &gt; 1.5” (needed for AND). A bias is the same as a weight on a constant input of 1, which is how
                  proofs often absorb it.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Prove that a single perceptron can't learn XOR. How do you fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the four cases ask for numbers that contradict each other. Add a hidden layer or a better input.
                </p>
                <p>
                  With output 1 if z &gt; 0: (0,0)→0 needs b ≤ 0; (1,0)→1 needs w₁ + b &gt; 0; (0,1)→1 needs w₂ + b &gt; 0; (1,1)→0 needs w₁ + w₂ + b
                  ≤ 0. Adding the middle two gives w₁ + w₂ + b &gt; −b ≥ 0, which contradicts the last one. No line works.
                </p>
                <p>Fixes: a hidden layer (OR and NAND neurons combined by AND), or a nonlinear input such as x₁x₂.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What's the difference between a perceptron and logistic regression?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> both use a weighted sum. The perceptron answers yes or no and learns only from mistakes. Logistic
                  regression answers with a probability and learns from every example.
                </p>
                <p>
                  The perceptron uses the loss max(0, −yz) and stops at any separating line. Logistic regression outputs σ(z) and minimizes log loss on
                  every example, so correct but unsure ones still count. When the classes overlap it usually has one best answer (provided no input is a
                  copy of others), and its probabilities are often reasonably well calibrated. On separable data without regularization ‖w‖ grows without
                  end, so you add an L2 penalty.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What happens if you run the perceptron on data that isn't linearly separable?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it never settles.
                </p>
                <p>
                  Some example is always misclassified, so the weights keep changing, and the final ones depend on where you stop. Remedies: cap the
                  number of passes and keep the best weights on a validation set (pocket algorithm), average the weights over all steps (averaged
                  perceptron), or use a convex substitute loss such as hinge loss or log loss.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "State the perceptron convergence theorem and sketch the proof.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> if a line can split the data with a margin, the number of mistakes is capped.
                </p>
                <p>
                  If every <Tex>{String.raw`\lVert\mathbf x_i\rVert \le R`}</Tex> and a unit vector u separates the data with margin γ (
                  <Tex>{String.raw`y_i\mathbf u^\top\mathbf x_i \ge \gamma`}</Tex>), the perceptron from w = 0 makes at most (R/γ)² mistakes. Each
                  mistake raises <Tex>{String.raw`\mathbf w^\top\mathbf u`}</Tex> by ≥ γ (so ≥ kγ after k mistakes) and raises{" "}
                  <Tex>{String.raw`\lVert\mathbf w\rVert^2`}</Tex> by ≤ η²R² (with η = 1, ≤ R²), because{" "}
                  <Tex>{String.raw`y\,\mathbf w^\top\mathbf x \le 0`}</Tex> on a mistake. So <Tex>{String.raw`\lVert\mathbf w\rVert \le \sqrt k R`}</Tex>.
                  Then <Tex>{String.raw`k\gamma \le \mathbf w^\top\mathbf u \le \lVert\mathbf w\rVert \le \sqrt k R`}</Tex>, giving{" "}
                  <Tex>{String.raw`k \le R^2/\gamma^2`}</Tex>. The bound does not depend on the number of examples or inputs.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Does the learning rate matter for the perceptron?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> not if you start from zero.
                </p>
                <p>
                  From w = 0, b = 0, the weights after any run of mistakes are η times the sum of <Tex>{String.raw`y_i\mathbf x_i`}</Tex> over those
                  mistakes (and b is η times the sum of the labels). So every total z is scaled by η and its sign is unchanged. The run makes exactly the
                  same mistakes for any η &gt; 0. With non-zero starting weights η does matter, because it sets the size of the updates compared with the
                  starting weights.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
