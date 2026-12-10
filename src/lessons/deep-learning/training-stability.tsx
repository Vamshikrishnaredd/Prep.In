import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BackwardGradient, BatchNormStep, ForwardSignal, GradientClipping } from "./widgets/training-stability";

const CODE = `import torch
import torch.nn as nn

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

opt = torch.optim.AdamW(model.parameters(), lr=1e-3)
model.train()                                    # BN uses batch statistics
for x, y in loader:
    loss = loss_fn(model(x), y)
    opt.zero_grad()
    loss.backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)  # global norm clip
    opt.step()

model.eval()                                     # BN switches to running mean/var`;

export default function Lesson() {
  return (
    <>
      <Lead>
        A deep network is a long chain of multiplications. If each layer scales the signal by even slightly less than 1, the activations
        and gradients shrink to nothing; slightly more than 1, they explode. Initialization, normalization, skip connections and
        gradient clipping are all ways of keeping that per-layer gain close to 1.
      </Lead>

      <Section id="variance" title="Variance propagation: the gain per layer" eyebrow="Basics">
        <p>
          Take one layer <Tex>{String.raw`z = Wa`}</Tex> with <Tex>n</Tex> inputs, zero-mean independent weights and inputs. Each output is
          a sum of <Tex>n</Tex> products, so the variances add up:
        </p>
        <Formula
          tex={String.raw`\mathrm{Var}(z) = n \,\mathrm{Var}(w)\,\mathrm{Var}(a)`}
          label="Variance of a pre-activation"
          where={[
            ["n", "fan-in: number of inputs to the unit"],
            [String.raw`\mathrm{Var}(w)`, "variance of the weights"],
            [String.raw`\mathrm{Var}(a)`, "variance (or second moment) of the incoming activations"],
          ]}
        >
          The factor <Tex>{String.raw`g = n\,\mathrm{Var}(w)`}</Tex> is the gain per layer. After L layers the signal is scaled by roughly{" "}
          <Tex>{String.raw`g^{L}`}</Tex>. Gain 0.5 over 10 layers is 0.001; gain 2 is 1000.
        </Formula>
        <p>
          Try it below. Start with the default (tiny weights, tanh): every layer multiplies the spread by about 0.16, so by layer 8 the
          network outputs a constant regardless of the input. Switch to <em>Too large</em>: tanh units slam into the flat ends at plus or
          minus 1 and carry almost no information. Then pick a principled init and watch the histograms hold their shape.
        </p>
        <ForwardSignal />
        <Callout kind="pitfall" title="Sigmoid is a special case">
          Sigmoid outputs are centred at 0.5, not 0, and its slope is at most 0.25. So even with a good init the spread shrinks every
          layer. This, plus the vanishing slope, is why sigmoid is rarely used in hidden layers of deep networks.
        </Callout>
      </Section>

      <Section id="init" title="Xavier and He initialization" eyebrow="Core">
        <p>
          Set the gain to 1 on purpose: choose <Tex>{String.raw`\mathrm{Var}(w) = 1/n`}</Tex> and the forward variance is preserved.
          Going backward the roles of fan-in and fan-out swap, so the backward pass would want <Tex>{String.raw`1/n_{out}`}</Tex>.
          Xavier (Glorot) compromises between the two; He accounts for ReLU zeroing half the units.
        </p>
        <Formula
          tex={String.raw`\text{Xavier: } \mathrm{Var}(w)=\frac{2}{n_{in}+n_{out}} \qquad \text{He: } \mathrm{Var}(w)=\frac{2}{n_{in}}`}
          label="Two standard schemes"
        >
          For ReLU, <Tex>{String.raw`\mathbb{E}[a^2]=\tfrac12\mathrm{Var}(z)`}</Tex> because half the (symmetric) pre-activations are
          clipped to zero. So <Tex>{String.raw`\mathrm{Var}(z_l)=\tfrac12 n\,\mathrm{Var}(w)\,\mathrm{Var}(z_{l-1})`}</Tex>, and gain 1
          needs <Tex>{String.raw`\mathrm{Var}(w)=2/n`}</Tex>.
        </Formula>
        <CompareTable
          head={["Scheme", "Weight variance", "Designed for", "Assumption"]}
          rows={[
            ["Xavier / Glorot", <Tex key="x">{String.raw`2/(n_{in}+n_{out})`}</Tex>, "tanh, sigmoid, linear", "activation is roughly linear near 0"],
            ["He / Kaiming", <Tex key="h">{String.raw`2/n_{in}`}</Tex>, "ReLU, Leaky ReLU", "half the units are zeroed"],
            ["Too small", "constant, tiny", "nothing", "gain below 1: signal vanishes"],
            ["Too large", "constant, big", "nothing", "gain above 1: explodes or saturates"],
          ]}
        />
        <p>
          Biases start at zero. Weights must <em>not</em> all start at the same value (zero included): every unit in a layer would compute
          and receive identical updates forever, so random noise is what breaks the symmetry.
        </p>
        <QuickCheck
          question="You build a 30-layer ReLU network and initialize with Xavier. Which problem do you expect, compared with He?"
          options={[
            "Activations slowly shrink layer by layer, because Xavier has half the variance He needs for ReLU",
            "Activations slowly grow layer by layer",
            "No difference, since both set the gain to 1",
            "Gradients are exactly zero from step one",
          ]}
          answer={0}
          explanation="With square layers Xavier gives Var(w)=1/n, but ReLU needs 2/n. Each layer therefore multiplies the second moment by 1/2, giving 2^-30 after 30 layers. Check it in the figure above with ReLU and Xavier at depth 10."
        />
      </Section>

      <Section id="gradients" title="Vanishing and exploding gradients" eyebrow="Core">
        <p>
          Backpropagation multiplies one Jacobian per layer. For a plain network the gradient at layer <Tex>l</Tex> is
        </p>
        <Formula
          tex={String.raw`\delta_{l-1} = W_l^{\top}\big(\delta_l \odot f'(z_l)\big)`}
          label="Backward recursion"
          where={[
            [String.raw`\delta_l`, "gradient of the loss with respect to layer l's output"],
            [String.raw`f'(z_l)`, "activation slope at the pre-activations"],
          ]}
        >
          The gradient reaching the first layer is a product of L matrices and L slopes. If each factor shrinks it (sigmoid slopes are at
          most 0.25, saturated tanh slopes are near 0), the product vanishes; if each factor stretches it, it explodes.
        </Formula>
        <p>
          The next figure sends a random gradient back from the output. With vanishing gradients the early layers barely get updated while
          the last layers learn. Flip on residual connections: the layer becomes <Tex>{String.raw`a_l = a_{l-1} + f(W a_{l-1})`}</Tex>, so
          the gradient picks up an identity term, <Tex>{String.raw`\partial a_l/\partial a_{l-1} = I + \partial f/\partial a_{l-1}`}</Tex>, which
          gives it a highway straight to layer 0.
        </p>
        <BackwardGradient />
        <Callout kind="tip" title="Standard remedies">
          Vanishing: ReLU-family activations, He/Xavier init, batch or layer norm, residual connections, gated units (LSTM/GRU) for
          recurrent nets. Exploding: gradient clipping, smaller learning rate, careful init, normalization.
        </Callout>
      </Section>

      <Section id="norm" title="Batch normalization (and LayerNorm)" eyebrow="Core">
        <p>
          Init only fixes the starting point; once weights change, activation scales drift. Batch norm renormalizes each feature inside the
          network. For a mini-batch it computes the mean and variance of every feature, standardizes, then lets the network undo the
          standardization if it wants via learned scale and shift.
        </p>
        <Formula
          tex={String.raw`\hat{x}=\frac{x-\mu}{\sqrt{\sigma^2+\varepsilon}},\qquad y=\gamma\,\hat{x}+\beta`}
          label="Batch normalization"
          where={[
            [String.raw`\mu,\ \sigma^2`, "mean and variance of the feature over the mini-batch (training)"],
            [String.raw`\gamma,\ \beta`, "learned scale and shift, one pair per feature"],
            [String.raw`\varepsilon`, "tiny constant (about 1e-5) for numerical safety"],
          ]}
        />
        <p>
          Step through the four operations, then change gamma and beta: the output mean and std follow them, not the raw data. Switch to{" "}
          <em>Eval</em> and notice that with few batches seen the running average is still near its initial values (mean 0, variance 1), so
          the output is off. After a few dozen batches it converges to the data statistics.
        </p>
        <BatchNormStep />
        <Callout kind="note" title="Train vs eval">
          In training the batch statistics are used, and also folded into running averages with momentum (new = 0.9 old + 0.1 batch). At
          inference there may be a single example, so batch statistics make no sense: the saved running mean and variance are used instead.
          Forgetting <code>model.eval()</code> is a classic bug. The running variance uses the unbiased estimator; normalization in
          training uses the biased one.
        </Callout>
        <p>
          Why does it help? It keeps each layer&apos;s inputs on a steady scale (so the gain stays near 1), makes the loss less sensitive to
          weight scale, allows larger learning rates, and its batch noise acts as a mild regularizer. The original &quot;internal covariate
          shift&quot; explanation is contested; the smoothing of the loss landscape is the better-supported story.
        </p>
        <CompareTable
          head={["", "BatchNorm", "LayerNorm"]}
          rows={[
            ["Normalizes over", "the batch (per feature)", "the features (per example)"],
            ["Depends on batch size", "yes, poor for tiny batches", "no"],
            ["Train and eval differ", "yes (running stats)", "no (same computation)"],
            ["Typical home", "CNNs", "Transformers, RNNs"],
          ]}
        />
      </Section>

      <Section id="clipping" title="Gradient clipping" eyebrow="Advanced">
        <p>
          Exploding gradients show up as a sudden spike in the loss or NaNs, especially in recurrent nets and transformers. Clipping by
          global norm caps the size of the update without changing its direction:
        </p>
        <Formula tex={String.raw`g \leftarrow g\cdot\min\!\Big(1,\ \frac{c}{\lVert g\rVert}\Big)`} label="Clip by norm">
          If <Tex>{String.raw`\lVert g\rVert\le c`}</Tex> nothing happens. Otherwise the vector is rescaled to length exactly{" "}
          <Tex>c</Tex>.
        </Formula>
        <GradientClipping />
        <p>
          In frameworks the norm is taken over <em>all</em> parameters together (<code>clip_grad_norm_</code>), so the direction of the whole
          update is preserved. Clipping by value is simpler but distorts the direction. Clipping treats the symptom; it does not fix a bad
          init or missing normalization, and it does nothing against vanishing gradients.
        </p>
      </Section>

      <Section id="code" title="In PyTorch" eyebrow="Practice">
        <CodeBlock code={CODE} lang="python" title="He init + BatchNorm + residual + clipping" highlightLines={[7, 8, 12, 18, 22, 27, 30]} />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Gain per layer", body: "Var(z) = n Var(w) Var(a). Keep n Var(w) near 1 (adjusted for the activation) or signals shrink or blow up exponentially with depth." },
            { title: "Init rules", body: "Xavier 2/(n_in+n_out) for tanh/sigmoid; He 2/n_in for ReLU. Never init all weights equally: symmetry. Biases start at 0." },
            { title: "Vanishing gradients", body: "Product of Jacobians and activation slopes. Fix with ReLU, good init, normalization, residual connections (identity path), LSTM/GRU gates." },
            { title: "Batch norm", body: "Standardize per feature over the batch, then gamma * x_hat + beta. Train: batch stats. Eval: running averages. LayerNorm normalizes across features per example, so no batch dependence." },
            { title: "Exploding gradients", body: "Clip by global norm (keeps direction), lower the learning rate, check init and normalization. Clipping does not cure vanishing gradients." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why can't you initialize all weights to zero (or to the same constant)?",
            a: "Every unit in a layer would compute the same output and receive the same gradient, so they stay identical forever and the layer behaves like a single unit. Random initialization breaks that symmetry. Biases can safely start at zero.",
          },
          {
            level: "Easy",
            q: "What causes vanishing gradients, and how do you fix them?",
            a: "Backprop multiplies many per-layer factors (weight matrices and activation slopes). If these are mostly below 1 (sigmoid slopes at most 0.25, saturated tanh, small weights), the gradient shrinks exponentially with depth and early layers stop learning. Fixes: ReLU-style activations, Xavier/He init, batch or layer norm, residual connections, and gated units like LSTMs for sequences.",
          },
          {
            level: "Medium",
            q: "Derive He initialization.",
            a: "For a unit z = sum of n terms w*a with zero-mean independent terms, Var(z) = n Var(w) E[a^2]. For ReLU, a = max(0, z_prev) with z_prev symmetric about 0, so E[a^2] = Var(z_prev)/2. Hence Var(z_l) = (n Var(w) / 2) Var(z_{l-1}). To keep variance constant, n Var(w)/2 = 1, so Var(w) = 2/n_in. Xavier skips the factor 2 for the ReLU halving and averages fan-in and fan-out: 2/(n_in + n_out).",
          },
          {
            level: "Medium",
            q: "How does batch norm behave differently in training and at inference, and why?",
            a: "In training it normalizes with the mini-batch mean and variance (so the output depends on the other examples in the batch) and updates exponential running averages. At inference it uses the stored running mean and variance, so a single example gives a deterministic output. Common bugs: forgetting model.eval(), tiny batches giving noisy statistics, or stale running stats after a distribution shift.",
          },
          {
            level: "Hard",
            q: "Why do transformers use LayerNorm rather than BatchNorm?",
            a: "LayerNorm normalizes across the features of each token independently, so it does not depend on batch size, behaves identically in training and inference, and handles variable-length sequences and padding cleanly. BatchNorm statistics over variable sequence positions and small per-device batches are noisy, and the train/eval mismatch hurts autoregressive models.",
          },
          {
            level: "Hard",
            q: "How do residual connections help gradient flow, and how does that relate to clipping by norm?",
            a: "With y = x + F(x), dy/dx = I + dF/dx, so the gradient always has an identity path and cannot vanish multiplicatively through the stack; depth behaves like a sum of shorter paths. It does not stop explosions on its own. Clipping by global norm rescales the full gradient to a maximum length c while keeping its direction (clipping per component would change the direction), which stabilizes training spikes without altering which way the update points.",
          },
        ]}
      />
    </>
  );
}
