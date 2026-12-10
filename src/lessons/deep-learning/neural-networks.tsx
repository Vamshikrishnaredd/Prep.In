import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ForwardPassSteps, HingeApproximation, NetPlayground, ParamCounter } from "./widgets/neural-networks";

export default function Lesson() {
  return (
    <>
      <Lead>
        A neural network is a stack of simple steps: multiply by a matrix, add a bias, bend with a non-linearity, repeat. One layer draws a
        line; stacking layers lets the network fold space until a messy dataset becomes separable. This lesson builds the forward pass
        from scratch, then lets you train one live.
      </Lead>

      <Section id="forward-pass" title="The forward pass" eyebrow="Basics">
        <p>
          A fully connected layer takes a vector <Tex>{String.raw`a^{(l-1)}`}</Tex> and produces the next one. Every output unit is a
          weighted sum of all inputs plus a bias, passed through an activation <Tex>{String.raw`\phi`}</Tex>:
        </p>
        <Formula
          tex={String.raw`z^{(l)} = W^{(l)} a^{(l-1)} + b^{(l)}, \qquad a^{(l)} = \phi\!\left(z^{(l)}\right)`}
          where={[
            [String.raw`W^{(l)}`, "weight matrix, shape (n_l × n_{l-1})"],
            [String.raw`b^{(l)}`, "bias vector, shape (n_l,)"],
            [String.raw`\phi`, "elementwise activation (ReLU, tanh, ...)"],
            [String.raw`a^{(0)}`, "the input features x"],
          ]}
        />
        <p>
          The shapes must chain: the columns of <Tex>{String.raw`W^{(l)}`}</Tex> match the rows of the previous activation. The last layer
          has no hidden activation; for binary classification it ends in a sigmoid, for regression it stays linear. Step through a tiny 2-3-2-1
          network below and check every number by hand.
        </p>
        <ForwardPassSteps />
        <QuickCheck
          question="A layer maps 100 features to 30 units. How many parameters does it have?"
          options={["3,000", "3,030", "3,100", "130"]}
          answer={1}
          explanation="W has 30 × 100 = 3,000 weights and there is one bias per output unit (30), so 3,030 in total."
        />
      </Section>

      <Section id="why-nonlinear" title="Why depth needs non-linearity" eyebrow="Core">
        <p>
          Without an activation, two layers collapse into one: <Tex>{String.raw`W_2(W_1 x + b_1) + b_2 = (W_2 W_1)x + (W_2 b_1 + b_2)`}</Tex>,
          which is still a single linear map. The non-linearity is what makes each extra layer add expressive power. Switch the activation to
          &quot;None&quot; in the playground below and notice that no depth ever cracks circles or XOR.
        </p>
        <NetPlayground />
        <Callout kind="tip" title="Things to try">
          Circles with 1 hidden unit fails, with 3+ units it works. XOR needs at least 2 units. The spiral needs width and depth together, and
          a smaller learning rate keeps it stable. Reset after changing anything and watch how the boundary forms: curved regions are
          assembled from many bent half-planes.
        </Callout>
      </Section>

      <Section id="approximation" title="Universal approximation" eyebrow="Core">
        <p>
          The universal approximation theorem says that a network with a single hidden layer and enough units can approximate any continuous
          function on a compact set as closely as you like. The ReLU picture makes it concrete: each hidden unit contributes one hinge{" "}
          <Tex>{String.raw`c_k\,\max(0,\,x - t_k)`}</Tex>, and a sum of hinges is a piecewise-linear curve with a bend at every knot{" "}
          <Tex>{String.raw`t_k`}</Tex>. Drag the slider and watch the error shrink.
        </p>
        <HingeApproximation />
        <Callout kind="pitfall" title="Existence is not learnability">
          The theorem only says a good set of weights <em>exists</em>. It says nothing about how many units you need (it can be huge), or
          whether gradient descent will find them, or whether they generalize. Depth is what makes many functions cheap to represent.
        </Callout>
      </Section>

      <Section id="counting" title="Parameters, depth and width" eyebrow="Advanced">
        <p>
          Parameters come from consecutive layer sizes: <Tex>{String.raw`\sum_l (n_{l-1} n_l + n_l)`}</Tex>. Interviewers love asking you
          to count them and to reason about memory and compute (roughly two FLOPs per weight per example).
        </p>
        <ParamCounter />
        <SubHeading>Depth versus width</SubHeading>
        <CompareTable
          head={["", "Wider", "Deeper"]}
          rows={[
            ["Capacity", "Smooth growth, covered by universal approximation", "Composes features: pieces can number exponentially in depth"],
            ["Parameters", "Grow roughly with width squared", "Grow linearly with depth"],
            ["Training", "Easy, stable gradients", "Needs good init, normalization, residual connections"],
            ["Typical use", "Tabular data, small MLPs", "Vision, language: hierarchical features"],
          ]}
        />
        <QuickCheck
          question="You remove every activation function from a 10-layer MLP. What does the model become?"
          options={["A deeper, more powerful model", "A single linear (or logistic) model", "A model that cannot be trained", "A tree-like model"]}
          answer={1}
          explanation="A product of matrices is a matrix, so the whole stack collapses to one linear map. You keep the parameters but lose the expressiveness."
        />
        <CodeBlock
          lang="python"
          title="The same 2-6-6-1 network in PyTorch"
          code={`import torch
from torch import nn

model = nn.Sequential(
    nn.Linear(2, 6), nn.Tanh(),
    nn.Linear(6, 6), nn.Tanh(),
    nn.Linear(6, 1),               # logit; sigmoid folded into the loss
)
loss_fn = nn.BCEWithLogitsLoss()
opt = torch.optim.Adam(model.parameters(), lr=0.03)

print(sum(p.numel() for p in model.parameters()))  # 18 + 42 + 7 = 67

for epoch in range(500):
    opt.zero_grad()
    loss = loss_fn(model(X).squeeze(1), y)   # X: (N, 2), y: (N,) float
    loss.backward()
    opt.step()`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "One layer", body: "z = W a + b, then a = φ(z). W has shape (out × in); biases add out more parameters." },
            { title: "Non-linearity is essential", body: "Stacked linear layers collapse into a single linear map." },
            { title: "Hidden units are bent hyperplanes", body: "Each unit carves the input space; later layers combine the pieces into curved regions." },
            { title: "Universal approximation", body: "One wide enough hidden layer can fit any continuous function, but it says nothing about learnability." },
            { title: "Count parameters", body: "Σ (n_in × n_out + n_out) over layers. Most parameters sit in the widest pair of layers." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "Why do we need activation functions?", a: "Without them every layer is linear and the network collapses into one linear transformation. Non-linearities let depth compose richer functions." },
          { level: "Easy", q: "How many parameters does a 784-128-10 MLP have?", a: "784·128 + 128 = 100,480 for the first layer and 128·10 + 10 = 1,290 for the second, so 101,770 in total." },
          { level: "Medium", q: "What does the universal approximation theorem guarantee, and what does it not?", a: "It guarantees that a one-hidden-layer network with a suitable non-linearity can approximate any continuous function on a compact domain to any accuracy. It does not bound the number of units, guarantee that training finds the weights, or promise generalization." },
          { level: "Medium", q: "Why is a single perceptron unable to solve XOR, and how does one hidden layer fix it?", a: "XOR is not linearly separable, and a single unit draws one line. Two hidden units can each cut off one corner, and the output unit combines those two half-planes (an AND/OR of them) into the XOR region." },
          { level: "Medium", q: "Why might you prefer deep over wide networks?", a: "Depth composes features hierarchically, so some functions need exponentially fewer units than a one-hidden-layer network. The cost is harder optimization (vanishing gradients), which normalization and residual connections address." },
          { level: "Hard", q: "Why can't you initialize all weights to zero (or the same constant)?", a: "Every unit in a layer would compute the same output and receive the same gradient, so they would stay identical forever. Random initialization breaks the symmetry; its scale (Xavier, He) is chosen to keep activation variance stable across layers." },
        ]}
      />
    </>
  );
}
