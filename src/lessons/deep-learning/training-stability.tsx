import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BackwardGradient, BatchNormStep, ForwardSignal, GradientClipping } from "./widgets/training-stability";

const CODE = `import torch
import torch.nn as nn

torch.manual_seed(0)

class Block(nn.Module):
    def __init__(self, d):
        super().__init__()
        self.fc = nn.Linear(d, d, bias=False)   # BN's beta replaces the bias
        self.bn = nn.BatchNorm1d(d)             # momentum=0.1, eps=1e-5
        self.act = nn.ReLU()

    def forward(self, x):
        return x + self.act(self.bn(self.fc(x)))   # residual (skip) connection

model = nn.Sequential(*[Block(256) for _ in range(20)])

for m in model.modules():                        # He init for ReLU layers
    if isinstance(m, nn.Linear):
        nn.init.kaiming_normal_(m.weight, nonlinearity="relu")   # std = sqrt(2 / fan_in)
# for tanh/sigmoid layers use: nn.init.xavier_uniform_(m.weight)

# made-up data: 3 batches of 32 rows
loader = [(torch.randn(32, 256), torch.randn(32, 256)) for _ in range(3)]
loss_fn = nn.MSELoss()

opt = torch.optim.AdamW(model.parameters(), lr=1e-3)
model.train()                                    # BN uses batch statistics
for x, y in loader:
    loss = loss_fn(model(x), y)
    opt.zero_grad()
    loss.backward()
    norm = torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)  # global norm clip
    opt.step()
    print(f"loss {loss.item():.1f}, gradient length before clipping {norm.item():.1f}")

model.eval()                                     # BN switches to running mean/var`;

const OUTPUT = `loss 74.0, gradient length before clipping 7.7
loss 72.8, gradient length before clipping 7.7
loss 72.9, gradient length before clipping 7.6`;

/** A signal passing through 20 layers: each layer keeps half, keeps all, or makes it 1.5 times bigger. */
function WhisperPicture() {
  // [y of the baseline, bar heights, label, colour]
  const rows: [number, number[], string, string][] = [
    [52, [24, 12, 6, 3, 2, 1, 1, 1], "× 0.5 each layer: fades away", "#2563eb"],
    [102, [8, 8, 8, 8, 8, 8, 8, 8], "× 1 each layer: arrives", "#16a34a"],
    [164, [2, 3, 5, 7, 11, 17, 26, 39], "× 1.5 each layer: blows up", "#dc2626"],
  ];
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three rows of bars. In the first the bars shrink to nothing, in the second they stay the same height, in the third they grow very tall"
    >
      {rows.map(([base, heights, label, color]) => (
        <g key={label}>
          {heights.map((h, k) => (
            <rect key={k} x={10 + k * 28} y={base - h} width={16} height={h} fill={color} />
          ))}
          <line x1={6} y1={base} x2={232} y2={base} stroke="#a1a1aa" strokeWidth={1} />
          <text x={6} y={base + 11} fontSize={10} fill="#52525b">
            {label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A message is whispered along a line of 20 people. If each person passes it on a little too softly, it is gone before the end. If each one
          says it a little too loudly, it ends as a roar. Can you get it through 20 people unharmed?
        </p>
        <p>
          A deep network has the same problem. It passes numbers through many layers (a layer is one step of the calculation). This page shows why the
          numbers fade or blow up, and the repairs that keep them a healthy size.
        </p>
      </Lead>

      <BigIdea
        hook="Every layer multiplies the signal. Keep that multiplier close to 1, or the signal dies or explodes."
        because="Multiplications repeat. A small mistake per layer, repeated 20 times, becomes a huge mistake."
      >
        <WhisperPicture />
      </BigIdea>

      <Section id="by-hand" title="The whisper line, and three repairs" eyebrow="Start here">
        <QuickCheck
          kind="predict"
          question="20 people in a row. Each passes on the message at half the loudness they heard. You start at loudness 1. How loud is it at the end?"
          options={["About 0.025", "About 0.01", "About 0.000001", "Exactly 0"]}
          answer={2}
          explanation="Multiply by 0.5 twenty times: 0.5²⁰ is about 0.000001. Halving does not subtract a fixed amount. It shrinks what is left, again and again."
        />
        <CompareTable
          head={["Each passes on", "After 20", "Result"]}
          rows={[
            ["× 0.5", "0.000001", "silence"],
            ["× 1", "1", "arrives"],
            ["× 1.5", "about 3,325", "a roar"],
          ]}
        />
        <p>
          A network does this twice. Numbers travel forwards to make a prediction. Then correction signals travel backwards to say how each weight
          should change. (A <strong>weight</strong> is a number the network learns. A layer multiplies its inputs by weights and adds them up.) Here
          are three repairs, each with a tiny case.
        </p>

        <SubHeading>Repair 1: start with weights of the right size</SubHeading>
        <p>
          One unit (a “neuron”) adds up 100 inputs, each multiplied by its own random weight. The inputs have a typical size of 1. The weights are random around 0.
          How big is the sum?
        </p>
        <CompareTable
          head={["Weight size", "Output size", "Result"]}
          rows={[
            ["1", "10", "grows"],
            ["0.01", "0.1", "shrinks"],
            ["0.1", "1", "steady"],
          ]}
          caption="With 100 inputs, output size = 10 × weight size. The 10 is √100."
        />
        <p>Random plus and minus terms partly cancel. So 100 of them grow the sum by √100 = 10, not by 100.</p>

        <SubHeading>Repair 2: re-centre the numbers at every layer</SubHeading>
        <p>
          Four examples go through the network together. One unit gives them 10, 20, 30 and 40. Their average is 25. Their typical distance from the
          average is 11.18. Subtract 25 from each, then divide by 11.18:
        </p>
        <CompareTable
          head={["Before", "10", "20", "30", "40"]}
          rows={[["After", "-1.34", "-0.45", "0.45", "1.34"]]}
          caption="Whatever size came in, numbers of size about 1 go out."
        />

        <SubHeading>Repair 3: build a side road</SubHeading>
        <p>
          Let the message also pass unchanged. A layer usually outputs F(x), its own calculation on x. Now let it output <strong>x + F(x)</strong>.
          Suppose F(x) = 0.1x. Then x = 2 gives 2 + 0.2 = 2.2.
        </p>
        <p>
          Look at the slope: how much the output moves when you nudge x by 1. Without the side road it is 0.1. With it, it is 1 + 0.1 = 1.1. Over three
          layers that is 0.1³ = 0.001 against 1.1³ = 1.331. The correction signal is multiplied by these slopes on its way back.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Signal shrinking to nothing, layer by layer", "vanishing signal or gradient", "-"],
            ["Signal growing out of control", "exploding signal or gradient", "-"],
            ["The correction signal: how the error changes if a weight changes", "gradient", "∇"],
            ["Choosing the size of the random starting weights", "initialization (Xavier, He)", "Var(w)"],
            ["Subtract the average, divide by the spread", "batch norm, layer norm", "μ, σ"],
            ["The side road: x + F(x)", "residual (skip) connection", "x + F(x)"],
            ["Shortening a gradient that is too long", "gradient clipping", "c"],
          ]}
        />
      </Section>

      <Section id="variance" title="How much does one layer magnify?" eyebrow="Basics">
        <p>
          Repair 1 showed that the output size depends on two things: how many inputs there are, and how big the weights are. Statisticians measure size
          with <strong>variance</strong>, written Var: the average squared distance from the average. Its square root is the{" "}
          <strong>standard deviation</strong> (std), the “typical size” used above.
        </p>
        <Formula
          tex={String.raw`\mathrm{Var}(z) = n \,\mathrm{Var}(w)\,\mathrm{Var}(a)`}
          label="Variance of one unit's sum"
          where={[
            ["z", "the unit's weighted sum, before the activation function (explained below); called the pre-activation"],
            ["n", "fan-in: the number of inputs to the unit"],
            [String.raw`\mathrm{Var}(w)`, "variance of the weights (random, independent, average 0)"],
            [String.raw`\mathrm{Var}(a)`, "variance of the incoming values; if their average is not 0, use the average of a²"],
          ]}
        >
          <strong>In words:</strong> output variance = number of inputs × weight variance × input variance. With 100 inputs, weight std 0.1 and input
          variance 1: 100 × 0.01 × 1 = 1.
        </Formula>
        <p>
          The multiplier <Tex>{String.raw`g = n\,\mathrm{Var}(w)`}</Tex> is the <strong>gain</strong> of the layer. After L layers the variance is
          scaled by about <Tex>{String.raw`g^{L}`}</Tex>. Gain 0.5 over 10 layers is about 0.001. Gain 2 is about 1,000. The std is scaled by the
          square root of that.
        </p>
        <p>
          Between layers sits an <strong>activation function</strong>, a small curve applied to each sum. ReLU turns negatives into 0. tanh squeezes
          into −1 to 1. sigmoid squeezes into 0 to 1. In the figure, leave the start as it is (tiny weights, tanh): each layer keeps only about 0.16
          of the spread. Then try “Too large”, Xavier and He, and watch the small charts of values (one per layer).
        </p>
        <ForwardSignal />
        <Callout kind="note" title="Going deeper: sigmoid is a special case">
          <p>
            Sigmoid outputs are centred at 0.5, not 0, and its slope is at most 0.25. So even with Xavier or He the spread drops to about 0.12–0.16 in this
            figure, and the backward signal shrinks at every layer. That is why sigmoid is rarely used in hidden layers (the layers between input and
            output) of deep networks.
          </p>
        </Callout>
      </Section>

      <Section id="init" title="Xavier and He initialization" eyebrow="Core">
        <p>
          To keep the signal steady, aim for a gain of 1. So choose <Tex>{String.raw`\mathrm{Var}(w) = 1/n`}</Tex>. That works for the forward trip.
          On the way back, the count that matters is <strong>fan-out</strong>, the number of units a value feeds into. So the backward trip wants 1 ÷
          fan-out. <strong>Xavier</strong> (also called Glorot) takes a middle way. <strong>He</strong> (also called Kaiming) is for ReLU, which sets
          about half the values to 0, so the weights must be twice as large in variance.
        </p>
        <Formula
          tex={String.raw`\text{Xavier: } \mathrm{Var}(w)=\frac{2}{n_{in}+n_{out}} \qquad \text{He: } \mathrm{Var}(w)=\frac{2}{n_{in}}`}
          label="Two standard schemes"
          where={[
            [String.raw`n_{in}`, "fan-in: inputs to each unit"],
            [String.raw`n_{out}`, "fan-out: units fed by each value"],
          ]}
        >
          <strong>In words:</strong> Xavier is 1 ÷ the average of fan-in and fan-out. He is 2 ÷ fan-in. With 100 inputs, He gives a variance of 0.02,
          a std of about 0.14.
        </Formula>
        <CompareTable
          head={["Scheme", "Weight variance", "Designed for", "Assumption"]}
          rows={[
            ["Xavier / Glorot", <Tex key="x">{String.raw`2/(n_{in}+n_{out})`}</Tex>, "tanh, sigmoid, linear", "activation is roughly a straight line near 0"],
            ["He / Kaiming", <Tex key="h">{String.raw`2/n_{in}`}</Tex>, "ReLU, Leaky ReLU", "half the units are set to 0"],
            ["Too small", "constant, tiny", "nothing", "gain below 1: signal vanishes"],
            ["Too large", "constant, big", "nothing", "gain above 1: explodes, or gets stuck at the flat ends (saturates)"],
          ]}
        />
        <QuickCheck
          question="You build a 30-layer ReLU network and initialize with Xavier. Which problem do you expect, compared with He?"
          options={[
            "Values slowly shrink layer by layer, because Xavier has half the variance that He gives",
            "Values slowly grow layer by layer",
            "No difference, since both set the gain to 1",
            "Gradients are exactly zero from step one",
          ]}
          answer={0}
          explanation="With equal-sized layers Xavier gives Var(w) = 1/n, but ReLU needs 2/n. Each layer then multiplies the average squared value by 1/2, giving 2⁻³⁰ after 30 layers. In the figure above, try ReLU with Xavier at depth 10."
        />
        <Trap
          title="“starting every weight at the same value is a safe, neutral choice”"
          wrong="Set all weights to 0 (or all to 0.5) and let training sort it out."
          right="Draw the weights at random (Xavier or He). The biases (the number added after the sum) can start at 0."
          why="Units in one layer with equal weights compute the same thing and get the same update, so they stay twins forever. Randomness breaks this tie, called symmetry."
        />
        <Callout kind="note" title="Going deeper: where the 2 in He comes from">
          <p>
            ReLU gives <Tex>{String.raw`\mathbb{E}[a^2]=\tfrac12\mathrm{Var}(z)`}</Tex> when z is spread evenly on both sides of 0, because half is cut
            off. (<Tex>{String.raw`\mathbb{E}[a^2]`}</Tex> means the average of a².) So{" "}
            <Tex>{String.raw`\mathrm{Var}(z_l)=\tfrac12 n\,\mathrm{Var}(w)\,\mathrm{Var}(z_{l-1})`}</Tex>, where l is the layer number. A gain of 1 then
            needs <Tex>{String.raw`\mathrm{Var}(w)=2/n`}</Tex>.
          </p>
        </Callout>
      </Section>

      <Section id="gradients" title="Vanishing and exploding gradients" eyebrow="Core">
        <p>
          The correction signal walks back through the layers, one at a time. At each layer it is multiplied by the weights and by the slope of the
          activation. The method that does this is <strong>backpropagation</strong>, and the signal is the <strong>gradient</strong>.
        </p>
        <Formula
          tex={String.raw`\delta_{l-1} = W_l^{\top}\big(\delta_l \odot f'(z_l)\big)`}
          label="Backward step through one plain layer"
          where={[
            [String.raw`\delta_l`, "gradient of the loss (the error score) with respect to layer l's output"],
            [String.raw`f'(z_l)`, "slope of the activation at each sum z"],
            [String.raw`\odot`, "multiply item by item"],
            [String.raw`W_l^{\top}`, "layer l's weight table, turned on its side"],
          ]}
        >
          <strong>In words:</strong> new gradient = weights × (old gradient × slope). Over L layers that is L weight tables and L slopes multiplied
          together. If they mostly shrink it, it <strong>vanishes</strong> (sigmoid slopes are at most 0.25; a tanh stuck at ±1 has slope near 0). If
          they mostly stretch it, it <strong>explodes</strong>.
        </Formula>
        <p>
          The figure sends a random gradient back from the output. Start as it is: the early layers get almost nothing, so they barely learn. Then turn
          on the side road.
        </p>
        <BackwardGradient />
        <p>
          With the side road a layer is <Tex>{String.raw`a_l = a_{l-1} + f(W a_{l-1})`}</Tex>. Its slope is{" "}
          <Tex>{String.raw`\partial a_l/\partial a_{l-1} = I + \partial f/\partial a_{l-1}`}</Tex>. Here ∂ means “how much this changes when that
          changes”, and I is the many-number version of 1. The 1 gives the gradient a direct path back to layer 0. It does not stop explosions: try
          ReLU, “Too large” with the side road on.
        </p>
        <Callout kind="tip" title="Standard remedies">
          <p>
            <strong>Vanishing:</strong> ReLU-like activations, He or Xavier start, batch or layer norm, residual connections, and gated units (LSTM,
            GRU) in networks that read sequences. <strong>Exploding:</strong> gradient clipping, a smaller learning rate (step size), a careful start,
            normalization.
          </p>
        </Callout>
      </Section>

      <Section id="norm" title="Batch normalization (and LayerNorm)" eyebrow="Core">
        <p>
          A good start does not last. As the weights change, the sizes of the numbers drift. <strong>Batch normalization</strong> fixes this inside the
          network, as you did with 10, 20, 30, 40. It takes a <strong>mini-batch</strong> (the group of examples processed together), and for each
          unit subtracts the average and divides by the std. Then the network may rescale and shift the result with two numbers it learns.
        </p>
        <Formula
          tex={String.raw`\hat{x}=\frac{x-\mu}{\sqrt{\sigma^2+\varepsilon}},\qquad y=\gamma\,\hat{x}+\beta`}
          label="Batch normalization"
          where={[
            [String.raw`\mu,\ \sigma^2`, "average and variance of this unit over the mini-batch (training)"],
            [String.raw`\gamma,\ \beta`, "learned scale and shift, one pair per unit"],
            [String.raw`\varepsilon`, "tiny number (about 0.00001) that prevents dividing by 0"],
            [String.raw`\hat{x}`, "the normalized value"],
          ]}
        >
          <strong>In words:</strong> (value − average) ÷ std, then × γ, then + β. For 40: (40 − 25) ÷ 11.18 = 1.34. With γ = 11.18 and β = 25 the
          network gets 40 back, so nothing is lost.
        </Formula>
        <p>
          Step through the figure. Then move gamma and beta: the output average and spread follow them. Switch to <em>Eval</em> (using the model after
          training) and set “Batches seen” near 0: the saved averages are still at their starting values, so the output is off.
        </p>
        <BatchNormStep />
        <Trap
          title="“batch norm does the same thing in training and in use”"
          wrong="Train the model, then predict one example without calling model.eval()."
          right="Call model.eval() first. It then uses the averages saved during training."
          why="One example has no batch to average over. In training the batch statistics are used; in eval the saved running mean and variance."
        />
        <p>
          Why does it help? Each layer receives numbers on a steady scale. The training is less sensitive to weight size, so you can often take bigger
          steps. The noise from changing batches also works as mild <strong>regularization</strong> (a brake on memorizing).
        </p>
        <p>
          <strong>Layer norm</strong> is the cousin. It normalizes across the units of one single example, not across the batch.
        </p>
        <CompareTable
          head={["", "BatchNorm", "LayerNorm"]}
          rows={[
            ["Normalizes over", "the batch (per unit, or feature)", "the features (per example)"],
            ["Depends on batch size", "yes, poor for tiny batches", "no"],
            ["Train and eval differ", "yes (running averages)", "no (same computation)"],
            ["Typical home", "CNNs (image networks)", "Transformers, RNNs (text and sequences)"],
          ]}
        />
        <Callout kind="note" title="Going deeper: running averages and why it works">
          <p>
            During training, running averages are updated with momentum 0.1: new = 0.9 × old + 0.1 × batch. The running variance uses the unbiased
            estimate (divide by batch size − 1). The normalization in training divides by the batch size. The original explanation for why batch norm
            helps, “internal covariate shift” (layer inputs keep changing), is disputed. A smoother loss surface is better supported.
          </p>
        </Callout>
      </Section>

      <Section id="clipping" title="Gradient clipping" eyebrow="Advanced">
        <p>
          Sometimes one step is wildly large: the loss jumps, or turns into NaN (“not a number”). This happens most in networks that read sequences,
          and in transformers (a kind of network used for text). <strong>Gradient clipping</strong> puts a speed limit on the gradient.
        </p>
        <p>
          A gradient is a list of numbers, so it has a length. For (3, 4) it is √(3² + 4²) = 5. With a limit of 1, shrink both numbers by 1/5: you get
          (0.6, 0.8). The length is now 1 and the direction is the same.
        </p>
        <Formula
          tex={String.raw`g \leftarrow g\cdot\min\!\Big(1,\ \frac{c}{\lVert g\rVert}\Big)`}
          label="Clip by norm"
          where={[
            ["g", "the gradient"],
            [String.raw`\lVert g\rVert`, "its length, also called the norm"],
            ["c", "the largest length allowed"],
          ]}
        >
          <strong>In words:</strong> if the gradient is no longer than c, leave it. Otherwise scale it down to length c. Here: min(1, 1 ÷ 5) = 0.2.
        </Formula>
        <p>Drag the red tip far out, then compare “By norm” with “By value”. Watch the direction change.</p>
        <GradientClipping />
        <p>
          Cutting each number on its own is <strong>clipping by value</strong>. With limit 1, (3, 4) becomes (1, 1), which points another way. In
          practice the length is measured over <em>all</em> parameters (weights and biases) together (<code>clip_grad_norm_</code>). Clipping treats the symptom: it does
          not repair a bad start or missing normalization, and does nothing against vanishing gradients.
        </p>
      </Section>

      <Section id="code" title="In PyTorch" eyebrow="Practice">
        <p>PyTorch is a library for building networks. This uses all four tools on made-up data: He start, batch norm, side road, clipping.</p>
        <CodeBlock code={CODE} lang="python" title="He init + BatchNorm + residual + clipping" highlightLines={[9, 10, 14, 16, 20, 28, 33]} output={OUTPUT} />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Variance of one unit's sum, z?", back: "Var(z) = n × Var(w) × Var(a): inputs × weight variance × input variance (use the average of a² if a is not centred on 0)." },
            { front: "He and Xavier weight variance?", back: "He: 2 ÷ fan-in, for ReLU.\nXavier: 2 ÷ (fan-in + fan-out), for tanh and similar." },
            { front: "Clip by norm: the rule?", back: "g × min(1, c ÷ length of g). Longer than c: scaled to length c. Direction unchanged." },
            { front: "Why does He use 2 and not 1?", back: "ReLU sets about half the values to 0, which halves the average square. Doubling the weight variance makes up for it." },
            { front: "Why does a skip connection help the gradient?", back: "Output = x + F(x), so the slope is 1 + the slope of F. The 1 is a direct path for the gradient." },
            { front: "Can all weights start at 0 if the data is good?", back: "No. Units in a layer would stay identical forever. Start weights at random; biases may be 0." },
            { front: "Does gradient clipping cure vanishing gradients?", back: "No. It only shortens long gradients. A short gradient passes through unchanged." },
            { front: "Clip (3, 4) to length 1.", back: "Length is 5. Multiply by 1/5: (0.6, 0.8)." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "Where the layer-by-layer multiplying of gradients comes from." },
            { href: "/deep-learning/activation-functions", title: "Activation functions", why: "Their slopes decide how fast the signal fades." },
            { href: "/deep-learning/rnns-lstms", title: "RNNs and LSTMs", why: "The same fading over time steps, and the gates that fight it." },
            { href: "/deep-learning/transformer-end-to-end", title: "A transformer end to end", why: "Uses side roads and layer norm in every block." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Gain per layer", body: "Var(z) = n Var(w) Var(a). Keep n Var(w) near 1 (adjusted for the activation), or signals shrink or blow up fast with depth." },
            { title: "Start rules", body: "Xavier 2/(n_in+n_out) for tanh/sigmoid; He 2/n_in for ReLU. Never give all weights the same value. Biases start at 0." },
            { title: "Vanishing gradients", body: "Many weights and slopes multiplied together. Fix with ReLU, a good start, normalization, residual connections, LSTM/GRU gates." },
            { title: "Batch norm", body: "Standardize each unit over the batch, then γ × x̂ + β. Train: batch statistics. Eval: running averages. LayerNorm works per example, so no batch needed." },
            { title: "Exploding gradients", body: "Clip by global norm (keeps direction), lower the learning rate, check the start and normalization." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why can't you initialize all weights to zero (or to the same constant)?",
            a: "In short: the units would be copies of each other. Every unit in a layer computes the same output and receives the same gradient, so they stay identical forever and the layer behaves like a single unit. Random starting weights break that symmetry. Biases can safely start at zero.",
          },
          {
            level: "Easy",
            q: "What causes vanishing gradients, and how do you fix them?",
            a: "In short: the gradient is multiplied by many small numbers. Backpropagation multiplies one factor per layer (weight matrix and activation slope). If these are mostly below 1 (sigmoid slopes at most 0.25, saturated tanh, small weights), the gradient shrinks exponentially with depth and early layers stop learning. Fixes: ReLU-style activations, Xavier or He initialization, batch or layer norm, residual connections, and gated units like LSTMs for sequences.",
          },
          {
            level: "Medium",
            q: "Derive He initialization.",
            a: "In short: keep the variance the same from layer to layer, allowing for ReLU. For a unit z = sum of n terms w × a, with weights of mean 0 independent of the inputs, Var(z) = n Var(w) E[a²]. With a = max(0, z_prev) and z_prev symmetric about 0, E[a²] = Var(z_prev)/2. So Var(z_l) = (n Var(w)/2) Var(z_{l−1}). Keeping variance constant needs n Var(w)/2 = 1, so Var(w) = 2/n_in. Xavier does not include the ReLU factor and averages fan-in and fan-out: 2/(n_in + n_out).",
          },
          {
            level: "Medium",
            q: "How does batch norm behave differently in training and at inference, and why?",
            a: "In short: training uses the current batch, inference (using the model) uses saved averages. In training it normalizes with the mini-batch mean and variance, so the output depends on the other examples, and it updates exponential running averages. At inference it uses the stored running mean and variance, so a single example gives the same output every time. Common bugs: forgetting model.eval(), tiny batches giving noisy statistics, or stale running statistics after the data changes.",
          },
          {
            level: "Hard",
            q: "Why do transformers use LayerNorm rather than BatchNorm?",
            a: "In short: LayerNorm needs only the current token (a word or word piece). It normalizes across the features of each token on its own, so it does not depend on batch size, behaves the same in training and inference, and handles sequences of different lengths and padding cleanly. BatchNorm statistics over varying positions and small per-device batches are noisy, and the train/eval mismatch hurts models that generate one token at a time.",
          },
          {
            level: "Hard",
            q: "How do residual connections help gradient flow, and how does that relate to clipping by norm?",
            a: "In short: one prevents fading, the other limits spikes. With y = x + F(x), dy/dx = I + dF/dx, so there is always an identity path and the gradient is far less likely to vanish through the stack; depth behaves like a sum of shorter paths. It does not stop explosions on its own. Clipping by global norm rescales the full gradient to a maximum length c while keeping its direction (clipping each component would change it).",
          },
        ]}
      />
    </>
  );
}
