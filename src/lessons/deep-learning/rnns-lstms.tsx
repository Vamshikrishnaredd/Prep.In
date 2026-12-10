import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { LSTMCellLab, Seq2SeqAttention, SequentialVsParallel, UnrolledRNN, VanishingGradientLab } from "./widgets/rnns-lstms";

export default function RNNsLSTMs() {
  return (
    <>
      <Lead>
        <p>
          Recurrent networks were the standard tool for text, speech and time series for a decade, and they are still how interviewers test whether
          you understand gradients through long computations. Expect to explain why a plain RNN forgets, what each LSTM gate does, how a GRU differs,
          and exactly why attention replaced recurrence. You&apos;ll step a hidden state through a sentence, watch gradients vanish, and turn an
          LSTM&apos;s gates by hand.
        </p>
      </Lead>

      <Section id="rnn" title="A network with a loop" eyebrow="Basics">
        <p>
          A feedforward network maps one fixed-size input to one output. Sequences have variable length and their order matters. An RNN handles both
          by reading one element at a time and carrying a <strong>hidden state</strong>, a vector that summarizes everything seen so far:
        </p>
        <Formula
          label="Vanilla (Elman) RNN"
          tex={String.raw`h_t = \tanh\!\big(W_{hh}\,h_{t-1} + W_{xh}\,x_t + b\big), \qquad y_t = W_{hy}\,h_t`}
          where={[
            [String.raw`x_t`, "input at step t (e.g. a word embedding)"],
            [String.raw`h_t`, "hidden state after step t; h₀ = 0"],
            [String.raw`W_{hh}, W_{xh}, b`, "the same weights at every step"],
            [String.raw`y_t`, "optional output at step t"],
          ]}
        >
          In words: the new memory is a squashed mix of the old memory and the new input. Because the weights are shared across time, the model has
          the same number of parameters for a sentence of 5 words or 5,000.
        </Formula>
        <UnrolledRNN />
        <p>
          &quot;Unrolling&quot; draws one copy of the cell per time step. It is the same cell every time, and it is also exactly the computation graph
          that backpropagation runs through. Depending on where you read outputs, one RNN covers <strong>many-to-one</strong> tasks (sentiment from
          the final state), <strong>many-to-many</strong> tasks (a tag per word), and, with two RNNs, <strong>sequence-to-sequence</strong> tasks such
          as translation.
        </p>
        <QuickCheck
          question="An RNN with input size 128 and hidden size 256 reads a sequence of 100 tokens. How many different recurrent weight matrices W_hh does it learn?"
          options={["100, one per time step", "99, one per transition", "1, shared by every step", "It depends on the batch size"]}
          answer={2}
          explanation={
            <>
              One 256×256 matrix, reused at all 100 steps. Unrolling copies the <em>computation</em>, not the parameters. During backprop the gradient
              for W_hh is the sum of its contributions from every step.
            </>
          }
        />
      </Section>

      <Section id="vanishing" title="Backprop through time and vanishing gradients" eyebrow="Core">
        <p>
          Training an RNN means running ordinary backprop on the unrolled graph: <strong>backpropagation through time</strong> (BPTT). To learn that
          the word at step t matters for the loss at step T, the gradient has to travel back through every step in between, and the chain rule
          multiplies one Jacobian per step:
        </p>
        <Formula
          label="Gradient through T − t steps"
          tex={String.raw`\frac{\partial h_T}{\partial h_t} = \prod_{k=t+1}^{T} \operatorname{diag}\!\big(\phi'(a_k)\big)\, W_{hh}, \qquad \Big\lVert \frac{\partial h_T}{\partial h_t}\Big\rVert \le \big(\gamma\,\sigma_{\max}(W_{hh})\big)^{T-t}`}
          where={[
            [String.raw`a_k`, "pre-activation at step k"],
            [String.raw`\phi'`, "derivative of the activation (tanh′ ≤ 1)"],
            [String.raw`\gamma`, "upper bound on φ′ (1 for tanh)"],
            [String.raw`\sigma_{\max}`, "largest singular value of W_hh"],
          ]}
        >
          A product of T − t similar factors behaves like a power: if the factors are typically below 1 it shrinks exponentially (vanishing), above 1
          it grows exponentially (exploding). Thirty steps of 0.8 already leave 0.8³⁰ ≈ 0.001.
        </Formula>
        <VanishingGradientLab />
        <p>
          Vanishing gradients don&apos;t make the total gradient zero. They make it dominated by short-range terms, so the network learns that the
          previous two words matter and never discovers that a word 30 steps back did. The two failure modes get different fixes:
        </p>
        <CompareTable
          head={["Problem", "Symptom", "Fix"]}
          rows={[
            ["Exploding gradients", "Loss spikes to NaN, huge updates", "Gradient clipping: rescale g to norm ≤ τ when it's larger"],
            ["Vanishing gradients", "Can't learn long-range dependencies", "Gated cells (LSTM, GRU), orthogonal/identity init of W_hh, skip connections, attention"],
            ["Very long sequences", "Memory and time grow with T", "Truncated BPTT: backprop only k steps (caps the horizon, doesn't fix vanishing)"],
          ]}
        />
      </Section>

      <Section id="lstm" title="LSTM: a memory cell with gates" eyebrow="Core">
        <p>
          The LSTM (Hochreiter &amp; Schmidhuber, 1997) adds a second state, the <strong>cell state</strong> <Tex>c_t</Tex>, that is updated by
          elementwise multiplication and addition instead of a full matrix multiply and squashing. Three sigmoid <strong>gates</strong>, each a number
          between 0 and 1 per dimension, decide what to erase, what to write and what to reveal:
        </p>
        <Formula
          label="LSTM equations"
          tex={String.raw`\begin{aligned} f_t &= \sigma(W_f[h_{t-1},x_t]+b_f) & i_t &= \sigma(W_i[h_{t-1},x_t]+b_i) \\ o_t &= \sigma(W_o[h_{t-1},x_t]+b_o) & g_t &= \tanh(W_g[h_{t-1},x_t]+b_g) \\ c_t &= f_t\odot c_{t-1} + i_t\odot g_t & h_t &= o_t\odot\tanh(c_t) \end{aligned}`}
          where={[
            [String.raw`f_t`, "forget gate: how much old memory to keep"],
            [String.raw`i_t`, "input gate: how much of the candidate to write"],
            [String.raw`g_t`, "candidate values to write"],
            [String.raw`o_t`, "output gate: how much memory to expose as h_t"],
          ]}
        />
        <LSTMCellLab />
        <p>
          The key line is <Tex>{String.raw`c_t = f_t\odot c_{t-1} + i_t\odot g_t`}</Tex>. Along the cell state, the Jacobian from one step to the
          next is just <Tex>{String.raw`\operatorname{diag}(f_t)`}</Tex>: no weight matrix, no tanh squashing. When the network learns to hold{" "}
          <Tex>{String.raw`f_t \approx 1`}</Tex>, information and gradient both pass through almost unchanged for many steps (the &quot;constant error
          carousel&quot;). That&apos;s the orange dashed line in the gradient lab.
        </p>
        <Callout kind="tip">
          <p>
            Initialize the forget-gate bias to 1 (or higher) so that early in training the cell remembers by default; this simple trick noticeably helps
            LSTMs learn long dependencies. And count parameters as 4 × a vanilla RNN: four gate blocks, each with a{" "}
            <Tex>{String.raw`d_h\times(d_h+d_x)`}</Tex> matrix and a bias.
          </p>
        </Callout>
        <QuickCheck
          question="Which gate values let an LSTM carry a stored value unchanged across 100 steps of irrelevant input?"
          options={["f ≈ 0, i ≈ 1", "f ≈ 1, i ≈ 0", "f ≈ 1, i ≈ 1", "o ≈ 1 at every step"]}
          answer={1}
          explanation={
            <>
              Forget gate near 1 keeps c; input gate near 0 stops the irrelevant inputs from being added. f ≈ 1, i ≈ 1 would keep the memory but pile
              new junk on top of it. The output gate only controls what is <em>revealed</em> in h, not what is stored.
            </>
          }
        />
      </Section>

      <Section id="gru" title="GRU: fewer gates, similar results" eyebrow="Core">
        <p>
          The gated recurrent unit (Cho et al., 2014) merges the cell and hidden state and uses two gates. The <strong>update gate</strong>{" "}
          <Tex>z_t</Tex> interpolates between keeping the old state and taking a new candidate, playing the roles of both forget and input gates; the{" "}
          <strong>reset gate</strong> <Tex>r_t</Tex> decides how much of the old state to use when computing that candidate.
        </p>
        <Formula
          label="GRU equations"
          tex={String.raw`z_t = \sigma(W_z[h_{t-1},x_t]),\quad r_t = \sigma(W_r[h_{t-1},x_t]),\quad \tilde h_t = \tanh(W[r_t\odot h_{t-1},\,x_t]),\quad h_t = (1-z_t)\odot h_{t-1} + z_t\odot \tilde h_t`}
        >
          Because the new state is a convex combination, setting z ≈ 0 copies the old state forward: the same additive, gradient-friendly path as the
          LSTM cell, with 3 weight blocks instead of 4. (PyTorch writes the same thing with z and 1 − z swapped.)
        </Formula>
        <CompareTable
          head={["", "Vanilla RNN", "LSTM", "GRU"]}
          rows={[
            ["State", "h", "h and cell c", "h"],
            ["Gates", "None", "Forget, input, output", "Update, reset"],
            ["Parameters (×RNN)", "1×", "4×", "3×"],
            ["Long-range memory", "Poor (vanishing)", "Good", "Good"],
            ["When to choose", "Very short context, teaching", "Default; long sequences, lots of data", "Smaller data or compute; often on par with LSTM"],
          ]}
        />
        <CodeBlock
          title="LSTM in PyTorch: shapes and parameter count"
          code={`import torch
from torch import nn

lstm = nn.LSTM(input_size=128, hidden_size=256, num_layers=1, batch_first=True)
x = torch.randn(32, 50, 128)               # (batch, seq_len, features)
out, (h_n, c_n) = lstm(x)
print(out.shape)                            # h_t at every step
print(h_n.shape)                            # final h, one per layer
print(sum(p.numel() for p in lstm.parameters()))   # 4·(256·128 + 256·256 + 2·256)

logits = nn.Linear(256, 2)(h_n[-1])         # many-to-one: classify from the last state

# in the training loop: tame exploding gradients
loss.backward()
torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
opt.step()`}
          output={`torch.Size([32, 50, 256])
torch.Size([1, 32, 256])
395264`}
          highlightLines={[15]}
        />
      </Section>

      <Section id="seq2seq" title="Seq2seq, attention, and the end of recurrence" eyebrow="Advanced">
        <p>
          For translation, an <strong>encoder</strong> RNN reads the source sentence and a <strong>decoder</strong> RNN generates the target one token
          at a time, feeding each output back in. The original design (Sutskever et al., 2014) handed the decoder a single vector: the encoder&apos;s
          final hidden state. Quality dropped sharply on long sentences, because one fixed-size vector can only hold so much.
        </p>
        <Seq2SeqAttention />
        <Formula
          label="Attention for seq2seq (Bahdanau et al., 2015)"
          tex={String.raw`e_{tj} = \operatorname{score}(s_{t-1}, h_j),\qquad \alpha_{tj} = \frac{\exp(e_{tj})}{\sum_{j'} \exp(e_{tj'})},\qquad c_t = \sum_j \alpha_{tj}\, h_j`}
          where={[
            [String.raw`s_{t-1}`, "decoder state before writing token t"],
            [String.raw`h_j`, "encoder state at source position j"],
            [String.raw`\alpha_{tj}`, "how much step t attends to position j (sums to 1)"],
            [String.raw`c_t`, "context vector used at step t"],
          ]}
        >
          The decoder scores every encoder state, softmaxes the scores into weights, and takes the weighted average. Every source word is one hop away
          from every target word, instead of being relayed through many recurrent steps.
        </Formula>
        <p>
          Once attention did the heavy lifting, the Transformer (Vaswani et al., 2017) asked why keep the recurrence at all. Replacing it with
          self-attention removes the step-by-step dependency, which is what GPUs hate most:
        </p>
        <SequentialVsParallel />
        <CompareTable
          head={["Per layer", "RNN / LSTM", "Self-attention"]}
          rows={[
            ["Compute", "O(n·d²)", "O(n²·d)"],
            ["Sequential operations", "O(n): step t waits for step t − 1", "O(1): all positions at once"],
            ["Path length between two tokens", "O(n)", "O(1)"],
            ["Memory at inference per new token", "O(d): just the state", "O(n·d): the KV cache grows with context"],
          ]}
          caption="Complexities from Vaswani et al. (2017), Table 1, plus inference memory."
        />
        <Callout kind="note">
          <p>
            Recurrence isn&apos;t dead. A fixed-size state means constant memory and time per new token, which suits streaming and on-device models.
            State-space models such as S4 and Mamba revive the idea with linear recurrences that can be trained in parallel with a scan, aiming to get
            the transformer&apos;s training speed and the RNN&apos;s cheap inference.
          </p>
        </Callout>
        <SubHeading>Teacher forcing</SubHeading>
        <p>
          Decoders are trained with <strong>teacher forcing</strong>: at step t they receive the <em>true</em> previous token, not their own
          prediction, so all steps can be supervised in one pass. At inference they consume their own outputs, and early mistakes can compound
          (exposure bias). Scheduled sampling, which mixes in model predictions during training, is one mitigation.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "RNN", body: "hₜ = tanh(W_hh·hₜ₋₁ + W_xh·xₜ + b). Same weights every step; order matters; trained with BPTT." },
            { title: "Vanishing / exploding", body: "∂h_T/∂h_t is a product of T − t Jacobians, so it shrinks or grows exponentially. Clip for exploding; gate for vanishing." },
            { title: "LSTM", body: "cₜ = f⊙cₜ₋₁ + i⊙g, hₜ = o⊙tanh(cₜ). Additive cell path with Jacobian diag(f) keeps gradients alive. 4× RNN params." },
            { title: "GRU", body: "Update gate interpolates old and new state, reset gate controls the candidate. 3× params, often as good as LSTM." },
            { title: "Seq2seq bottleneck", body: "A single context vector forgets long inputs; attention gives the decoder a weighted view of every encoder state." },
            { title: "Why transformers won", body: "O(1) sequential steps and O(1) path length vs O(n) for RNNs; cost is O(n²·d) attention." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does an RNN do that a feedforward network can't?",
            a: (
              <p>
                It processes variable-length sequences with a fixed set of parameters and keeps a hidden state that summarizes the past, so outputs can
                depend on order and on arbitrarily earlier inputs. Weight sharing across time also means a pattern learned at one position is
                recognized at any position.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is backpropagation through time, and what is the truncated version?",
            a: (
              <p>
                BPTT unrolls the RNN over the sequence and applies ordinary backprop to the resulting deep graph; gradients for the shared weights are
                summed over all time steps. Truncated BPTT processes long sequences in chunks of k steps, carrying the hidden state forward between
                chunks but stopping gradients at chunk boundaries. It bounds memory and compute, but the model can no longer get a learning signal for
                dependencies longer than k.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do vanilla RNNs have vanishing and exploding gradients, and how do you fix each?",
            a: (
              <p>
                ∂h_T/∂h_t is a product of T − t Jacobians diag(φ′)·W_hh. Its norm behaves like (γ·σ_max)^(T−t): exponentially small if the factors are
                below 1 (vanishing, which tanh saturation makes the common case) and exponentially large above 1 (exploding). Exploding is fixed with
                gradient-norm clipping. Vanishing needs architecture: LSTM/GRU gates with an additive state path, careful initialization (orthogonal or
                identity W_hh), or attention, which removes the long multiplicative chain.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Walk through the LSTM gates. Why does it suffer less from vanishing gradients?",
            a: (
              <p>
                From <Tex>{String.raw`[h_{t-1}, x_t]`}</Tex> the cell computes a forget gate f (what to erase from c), an input gate i and candidate g (what to write), and an
                output gate o (what to expose). Then <Tex>{String.raw`c_t = f\odot c_{t-1} + i\odot g`}</Tex> and <Tex>{String.raw`h_t = o\odot\tanh(c_t)`}</Tex>. Along the cell state the step-to-step Jacobian is
                diag(f_t), with no weight matrix and no squashing, so with f ≈ 1 the gradient passes through many steps almost unchanged, and the network
                can learn when to keep it open.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "LSTM or GRU: what's the difference and how do you choose?",
            a: (
              <p>
                The GRU has no separate cell state and two gates: an update gate that interpolates between old state and candidate (combining forget and
                input) and a reset gate for the candidate. It has 3 weight blocks to the LSTM&apos;s 4, so it is about 25% smaller and faster. Empirically
                they perform similarly on most tasks; LSTMs sometimes win on very long dependencies or large data. In practice: try both, or skip both for
                a transformer if the data and compute allow.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How many parameters does nn.LSTM(input_size=128, hidden_size=256) have?",
            a: (
              <p>
                Four gate blocks, each with an input matrix (256×128), a recurrent matrix (256×256) and, in PyTorch, two bias vectors (b_ih and b_hh,
                256 each): 4·(32,768 + 65,536 + 512) = 395,264. With a single bias per gate (the textbook form) it would be 4·(256·384 + 256) =
                394,240. A GRU of the same size has 3 blocks: 296,448.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why did transformers replace RNNs? Is there anything RNNs still do better?",
            a: (
              <p>
                RNNs need O(n) sequential steps, so training can&apos;t parallelize across time, and information between distant tokens travels O(n)
                steps through a bottleneck state. Self-attention connects every pair of tokens in one step and turns a layer into a few large matrix
                multiplies, which GPUs execute efficiently. The cost is O(n²·d) compute and, at inference, a KV cache that grows with context. RNNs (and
                modern linear-recurrent state-space models) use constant memory and time per generated token, which is attractive for streaming, very
                long sequences and edge devices.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is teacher forcing, and what problem does it create?",
            a: (
              <p>
                During training the decoder is fed the ground-truth previous token instead of its own prediction, which makes training stable and lets
                every step be supervised in parallel from the known target. At inference it must consume its own (possibly wrong) outputs, a
                distribution it never saw in training, so errors compound: exposure bias. Mitigations include scheduled sampling, sequence-level
                training objectives, and decoding strategies like beam search that recover from locally bad choices.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
