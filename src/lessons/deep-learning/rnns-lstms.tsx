import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { LSTMCellLab, Seq2SeqAttention, SequentialVsParallel, UnrolledRNN, VanishingGradientLab } from "./widgets/rnns-lstms";

/** The note after the words 4, 0, 0, 0: keeping half each time, then keeping all of it. 1 unit = 12 px. */
function FadingNotePicture() {
  const rows = [
    { name: "keep half: the word fades", base: 78, values: [4, 2, 1, 0.5], color: "#ea580c" },
    { name: "gate at 1: the word stays", base: 164, values: [4, 4, 4, 4], color: "#4f46e5" },
  ];
  return (
    <svg
      viewBox="0 0 240 172"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two rows of bars. Keeping half each time, the note shrinks from 4 to 2, 1 and 0.5. With the gate at 1 it stays at 4."
    >
      {rows.map((row) => (
        <g key={row.name}>
          <text x={20} y={row.base - 66} fontSize={11} fontWeight={700} fill="#3f3f46">
            {row.name}
          </text>
          <line x1={20} y1={row.base} x2={220} y2={row.base} stroke="#a1a1aa" strokeWidth={1.5} />
          {row.values.map((v, k) => (
            <g key={k}>
              <rect x={30 + k * 50} y={row.base - v * 12} width={30} height={v * 12} rx={2} fill={row.color} />
              <text x={45 + k * 50} y={row.base - v * 12 - 3} fontSize={10} textAnchor="middle" fill="#52525b">
                {v}
              </text>
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

export default function RNNsLSTMs() {
  return (
    <>
      <Lead>
        <p>
          You are reading a long story, and you may keep only one small note. After every word you rewrite the note. By the last page, how much of the
          first word is still in it?
        </p>
        <p>
          A <strong>recurrent neural network</strong> (RNN) reads in exactly this way. An <strong>LSTM</strong> is an RNN that learns what to keep in
          the note and what to throw away. You will work one out by hand first.
        </p>
      </Lead>

      <BigIdea
        hook="An RNN reads one item at a time and rewrites one note. A gate decides how much of the old note survives."
        because="If the old note is shrunk at every step, early words fade very fast. A gate close to 1 leaves the note almost unchanged, so it can travel a long way."
      >
        <FadingNotePicture />
      </BigIdea>

      <Section id="by-hand" title="One small note" eyebrow="Start here">
        <p>Each word is turned into one number. The note starts at 0. The rule is:</p>
        <p>
          <strong>new note = half of the old note + the new word&apos;s number</strong>
        </p>
        <p>The four words have the numbers 4, 0, 0, 0. So only the first word says anything.</p>
        <CompareTable
          head={["Word number", "1st", "2nd", "3rd", "4th"]}
          rows={[
            ["The word", "4", "0", "0", "0"],
            ["The note", "4", "2", "1", "0.5"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="The note is 0.5. Now 10 more words arrive, each with the number 0. How much is left?"
          options={["About 0.25", "About 0.05", "About 0.0005", "Exactly 0"]}
          answer={2}
          explanation="Ten halvings divide by 1,024, and 0.5 ÷ 1,024 ≈ 0.0005. The note is not exactly 0, but the first word is as good as forgotten."
        />

        <SubHeading>Add a gate</SubHeading>
        <p>
          Why always keep half? Let a <strong>gate</strong>, a number from 0 to 1, say how much of the old note to keep:{" "}
          <strong>new note = gate × old note + the new word&apos;s number</strong>.
        </p>
        <CompareTable
          head={["Word number", "1st", "2nd", "3rd", "4th"]}
          rows={[
            ["Gate = 0.5", "4", "2", "1", "0.5"],
            ["Gate = 1", "4", "4", "4", "4"],
            ["Gate 0 at 4th", "4", "4", "4", "0"],
          ]}
        />
        <p>
          A gate of 1 keeps the first word for as long as you like. A gate of 0 wipes the note, which is useful when a new story begins. An LSTM{" "}
          <em>learns</em> when to open and close its gates.
        </p>

        <SubHeading>One full LSTM step</SubHeading>
        <p>
          A real LSTM uses three gates. It also keeps two notes: a private long-term note, and a shorter one that it shows to the rest of the network.
          Say the long-term note is 2. A new word arrives. From that word and the last shown note, the network works out four numbers. Here we pick
          easy ones.
        </p>
        <StepsList
          items={[
            { title: "Forget gate 0.5: how much of the old note to keep", body: "0.5 × 2 = 1" },
            { title: "Candidate 0.8, input gate 0.5: what to write, and how much of it", body: "0.5 × 0.8 = 0.4" },
            { title: "New long-term note = kept part + written part", body: "1 + 0.4 = 1.4" },
            { title: "Squash it with tanh, which turns any number into one between −1 and 1", body: "tanh(1.4) ≈ 0.885" },
            { title: "Output gate 0.5: how much to show", body: "0.5 × 0.885 ≈ 0.44. This is the shown note." },
          ]}
        />

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Words read one after another", "sequence", "x₁, x₂, …"],
            ["Reading one word", "time step", "t"],
            ["The new word's number", "input", "xₜ"],
            ["The note (in an LSTM, the shown one)", "hidden state", "hₜ"],
            ["The LSTM's long-term note", "cell state", "cₜ"],
            ["Share of the old long-term note kept", "forget gate", "fₜ"],
            ["The proposed new value, 0.8", "candidate", "gₜ"],
            ["Share of the candidate written", "input gate", "iₜ"],
            ["Share of the long-term note shown", "output gate", "oₜ"],
          ]}
        />
        <CodeBlock
          title="The same numbers in Python"
          code={`import math

note = 0.0
for word in [4, 0, 0, 0]:
    note = 0.5 * note + word      # keep half, add the new word
    print(note, end="  ")
print()
print(0.5 ** 10 * note)           # after 10 more empty words

# one LSTM step
c_old, f, i, g, o = 2.0, 0.5, 0.5, 0.8, 0.5
c = f * c_old + i * g             # new cell state
h = o * math.tanh(c)              # new hidden state
print(round(c, 2), round(h, 2))`}
          output={`4.0  2.0  1.0  0.5
0.00048828125
1.4 0.44`}
        />
      </Section>

      <Section id="rnn" title="A network with a loop" eyebrow="Basics">
        <p>
          Many networks take an input of one fixed size and give one answer. They are called <strong>feedforward</strong> networks. Sentences have
          different lengths, and the order of the words matters. An RNN copes with both: it reads one item at a time and carries its note forward.
        </p>
        <p>
          In a real RNN the note is a <strong>vector</strong> (a list of numbers), not one number. The 0.5 and the 1 in your rule become two tables of
          learned numbers, called <strong>weight matrices</strong>. The same weights are used at every step. These are <strong>shared weights</strong>.
        </p>
        <Formula
          label="Vanilla (Elman) RNN: the plain version, with no gates"
          tex={String.raw`h_t = \tanh\!\big(W_{hh}\,h_{t-1} + W_{xh}\,x_t + b\big), \qquad y_t = W_{hy}\,h_t`}
          where={[
            [String.raw`x_t`, "input at step t, for example the list of numbers that stands for a word"],
            [String.raw`h_t`, "hidden state after step t; h₀, before reading, is all zeros"],
            [String.raw`W_{hh}, W_{xh}`, "weights for the old note and for the new input"],
            [String.raw`b`, "bias: a fixed amount that is added"],
            [String.raw`y_t`, "an optional answer at step t, read from the note with the weights W_hy"],
          ]}
        >
          <strong>In words:</strong> mix the old note with the new input, then squash. Your note was this with one number, W_hh = 0.5, W_xh = 1, b = 0
          and no tanh: 0.5 × 4 + 0 = 2.
        </Formula>
        <p>
          <strong>Unrolling</strong> means drawing one copy of the network for every time step. Below, press Next and watch the note change word by
          word. Then switch the sentence: same words, new order.
        </p>
        <UnrolledRNN />
        <p>Where you read the answer depends on the task:</p>
        <ul>
          <li>
            <strong>Many-to-one</strong>: one answer at the end. Is this review happy or angry?
          </li>
          <li>
            <strong>Many-to-many</strong>: one answer per word, such as noun or verb.
          </li>
          <li>
            <strong>Sequence to sequence</strong>: one RNN reads, a second one writes. Translation works like this.
          </li>
        </ul>
        <QuickCheck
          question="An RNN with input size 128 and hidden size 256 reads a sequence of 100 words. How many different W_hh matrices does it learn?"
          options={["100, one per time step", "99, one per move to the next step", "1, shared by every step", "It depends on how many sentences go in at once"]}
          answer={2}
          explanation="One 256 × 256 matrix, used again at all 100 steps. Unrolling copies the calculation, not the weights. In training, the correction for W_hh is the sum of the corrections from every step."
        />
      </Section>

      <Section id="vanishing" title="Why a plain RNN forgets" eyebrow="Core">
        <p>
          To learn, a network must know how much each earlier thing contributed to the error. This “how much does the error change if I nudge this?”
          number is the <strong>gradient</strong>. In an RNN it travels backwards through the unrolled copies, one step at a time. This is{" "}
          <strong>backpropagation through time</strong> (BPTT).
        </p>
        <p>
          At every step the signal is multiplied by a factor. With your note the factor was 0.5. After many steps almost nothing is left. That is a{" "}
          <strong>vanishing gradient</strong>. With factors above 1 the signal can instead grow huge: an <strong>exploding gradient</strong>.
        </p>
        <Formula
          label="Gradient through T − t steps"
          tex={String.raw`\frac{\partial h_T}{\partial h_t} = \prod_{k=t+1}^{T} \operatorname{diag}\!\big(\phi'(a_k)\big)\, W_{hh}, \qquad \Big\lVert \frac{\partial h_T}{\partial h_t}\Big\rVert \le \big(\gamma\,\sigma_{\max}(W_{hh})\big)^{T-t}`}
          where={[
            [String.raw`\frac{\partial h_T}{\partial h_t}`, "how much the last note T changes if you nudge the note at step t (the Jacobian)"],
            [String.raw`\prod`, "multiply together, one factor per step"],
            [String.raw`a_k`, "the sum inside tanh at step k"],
            [String.raw`\phi'`, "slope of the squashing function φ, here tanh (at most 1)"],
            [String.raw`\operatorname{diag}`, "puts those slopes on the diagonal of a table"],
            [String.raw`\gamma`, "the largest possible slope (1 for tanh)"],
            [String.raw`\sigma_{\max}`, "the most that W_hh can stretch a list of numbers (its largest singular value)"],
            [String.raw`\lVert\cdot\rVert`, "the size of the table"],
          ]}
        >
          <strong>In words:</strong> one factor per step, all multiplied together. For your note, from the 1st word to the 4th: 0.5 × 0.5 × 0.5 =
          0.125, and 4 × 0.125 = 0.5.
        </Formula>
        <p>
          Below, move the weight w and watch how much signal reaches step 0, thirty steps back. The dashed line is the LSTM&apos;s long-term note,
          for comparison.
        </p>
        <VanishingGradientLab />
        <Trap
          title="“vanishing gradients mean that the whole gradient is zero”"
          wrong="The first word's signal is tiny, so the network stops learning altogether."
          right="Recent words still send a strong signal. The network learns from the last few words and hardly notices one 30 steps back."
          why="The total gradient adds up the signals from all distances. The nearby ones are far larger, so they take over."
        />
        <CompareTable
          head={["Problem", "Symptom", "Fix"]}
          rows={[
            ["Exploding gradients", "Huge updates; the error (loss) jumps or becomes NaN, “not a number”", "Gradient clipping: if the gradient g is longer than a limit τ, shrink it to length τ"],
            ["Vanishing gradients", "Cannot learn links between far-apart words", "Gated cells (LSTM, GRU), a careful starting W_hh (identity or orthogonal), skip connections, attention"],
            ["Very long sequences", "Memory and time grow with the length", "Truncated BPTT: send the gradient back only k steps (caps how far it can learn, does not cure vanishing)"],
          ]}
        />
        <Callout kind="note" title="Going deeper: the limit at 1">
          <p>
            The bound on the right of the formula is one-sided. If γσ<sub>max</sub> is below 1, the gradient must shrink exponentially. Above 1 it{" "}
            <em>can</em> explode, but it need not. With tanh the slopes are often well below 1, so vanishing is the common case. A{" "}
            <strong>skip connection</strong> is a shortcut that carries a value past some steps without changing it.
          </p>
        </Callout>
      </Section>

      <Section id="lstm" title="LSTM: a memory with gates" eyebrow="Core">
        <p>
          Picture the long-term note as a conveyor belt. At each step, part of what is on it is removed and something new is placed on it. Nothing
          else happens to it. That belt is the <strong>cell state</strong>. LSTM stands for <strong>long short-term memory</strong>.
        </p>
        <p>
          Each gate is made by a <strong>sigmoid</strong> (σ), which squashes any number into one between 0 and 1. A real gate is a list, one value for
          each number in the memory.
        </p>
        <Formula
          label="LSTM equations"
          tex={String.raw`\begin{aligned} f_t &= \sigma(W_f[h_{t-1},x_t]+b_f) & i_t &= \sigma(W_i[h_{t-1},x_t]+b_i) \\ o_t &= \sigma(W_o[h_{t-1},x_t]+b_o) & g_t &= \tanh(W_g[h_{t-1},x_t]+b_g) \\ c_t &= f_t\odot c_{t-1} + i_t\odot g_t & h_t &= o_t\odot\tanh(c_t) \end{aligned}`}
          phoneTex={String.raw`\begin{aligned} f_t &= \sigma(W_f[h_{t-1},x_t]+b_f) \\ i_t &= \sigma(W_i[h_{t-1},x_t]+b_i) \\ o_t &= \sigma(W_o[h_{t-1},x_t]+b_o) \\ g_t &= \tanh(W_g[h_{t-1},x_t]+b_g) \\ c_t &= f_t\odot c_{t-1} + i_t\odot g_t \\ h_t &= o_t\odot\tanh(c_t) \end{aligned}`}
          where={[
            [String.raw`[h_{t-1},x_t]`, "the last shown note and the new input, joined into one list"],
            [String.raw`W, b`, "learned weights and biases, a separate set for each line"],
            [String.raw`f_t`, "forget gate: how much old memory to keep"],
            [String.raw`i_t`, "input gate: how much of the candidate to write"],
            [String.raw`g_t`, "candidate values to write"],
            [String.raw`o_t`, "output gate: how much memory to show as h_t"],
            [String.raw`\odot`, "multiply position by position"],
          ]}
        >
          <strong>In words:</strong> keep a share of the old memory, add a share of the candidate, then show a share of the result. By hand: 0.5 × 2 +
          0.5 × 0.8 = 1.4, and 0.5 × tanh(1.4) ≈ 0.44.
        </Formula>
        <p>
          Below, set f, i and o to 0.5, the candidate to 0.8 and the old memory to 2. You should get your 1.4 and 0.44. Then try the four preset
          buttons.
        </p>
        <LSTMCellLab />
        <p>
          Why does this help learning? Look at <Tex>{String.raw`c_t = f_t\odot c_{t-1} + i_t\odot g_t`}</Tex>. Going straight along the cell state,
          the signal from one step to the next is multiplied only by <Tex>{String.raw`f_t`}</Tex>. No weight matrix and no tanh shrink it. When{" "}
          <Tex>{String.raw`f_t \approx 1`}</Tex>, both memory and learning signal pass almost unchanged for many steps.
        </p>
        <Callout kind="note" title="Going deeper: history and other paths">
          <p>
            Hochreiter and Schmidhuber introduced the LSTM in 1997. Their version had no forget gate: Gers, Schmidhuber and Cummins added it in 2000.
            The unchanged path is called the <strong>constant error carousel</strong>. The exact factor diag(f<sub>t</sub>) is for this direct path
            only. The gates also depend on h<sub>t−1</sub>, which adds other, more indirect paths.
          </p>
        </Callout>
        <Callout kind="tip">
          <p>
            Start the forget gate&apos;s bias at 1 or higher. Then the cell remembers by default early in training, which helps it learn long links. An
            LSTM has 4 times the weights of a plain RNN: three gates and the candidate, each with a{" "}
            <Tex>{String.raw`d_h\times(d_h+d_x)`}</Tex> matrix and a bias. Here <Tex>{String.raw`d_h`}</Tex> is the size of the hidden state and{" "}
            <Tex>{String.raw`d_x`}</Tex> the size of the input.
          </p>
        </Callout>
        <QuickCheck
          question="Which gate values let an LSTM carry a stored value unchanged across 100 steps of unimportant input?"
          options={["f ≈ 0, i ≈ 1", "f ≈ 1, i ≈ 0", "f ≈ 1, i ≈ 1", "o ≈ 1 at every step"]}
          answer={1}
          explanation="f near 1 keeps the memory, and i near 0 stops the unimportant input from being added. With i ≈ 1 you would keep the memory but pile junk on top. The output gate only controls what is shown, not what is stored."
        />
      </Section>

      <Section id="gru" title="GRU: a lighter version" eyebrow="Core">
        <p>
          Can one note and two gates do the job? The <strong>gated recurrent unit</strong> (GRU, Cho et al., 2014) has no separate cell state. Its{" "}
          <strong>update gate</strong> <Tex>z_t</Tex> blends the old note with a new candidate. It does the work of both the forget and input gates.
          Its <strong>reset gate</strong> <Tex>r_t</Tex> decides how much of the old note to use when making the candidate.
        </p>
        <Formula
          label="GRU equations"
          tex={String.raw`z_t = \sigma(W_z[h_{t-1},x_t]),\quad r_t = \sigma(W_r[h_{t-1},x_t]),\quad \tilde h_t = \tanh(W[r_t\odot h_{t-1},\,x_t]),\quad h_t = (1-z_t)\odot h_{t-1} + z_t\odot \tilde h_t`}
          where={[
            [String.raw`z_t`, "update gate: how much to move to the new candidate"],
            [String.raw`r_t`, "reset gate: how much of the old note the candidate sees"],
            [String.raw`\tilde h_t`, "the candidate note"],
          ]}
        >
          <strong>In words:</strong> the new note is a weighted mix of the old note and the candidate. With z ≈ 0 the old note is copied forward, the
          same easy path as in the LSTM. (Biases are left out here. PyTorch swaps z and 1 − z.)
        </Formula>
        <CompareTable
          head={["", "Vanilla RNN", "LSTM", "GRU"]}
          rows={[
            ["State", "h", "h and cell c", "h"],
            ["Gates", "None", "Forget, input, output", "Update, reset"],
            ["Parameters (×RNN)", "1×", "4×", "3×"],
            ["Long-range memory", "Poor (vanishing)", "Good", "Good"],
            ["When to choose", "Very short context, teaching", "Default; long sequences, lots of data", "Less data or computing power; often on par with LSTM"],
          ]}
          caption="Parameters are the numbers the network learns."
        />
        <p>
          In PyTorch, a popular Python library, 32 sequences of 50 steps go in together below. Line <code>head(h_n[-1])</code> is the many-to-one
          answer.
        </p>
        <CodeBlock
          title="LSTM in PyTorch: shapes and parameter count"
          code={`import torch
from torch import nn

torch.manual_seed(0)
lstm = nn.LSTM(input_size=128, hidden_size=256, batch_first=True)
head = nn.Linear(256, 2)                 # a small classifier on top
x = torch.randn(32, 50, 128)             # (batch, time steps, numbers per step)
labels = torch.randint(0, 2, (32,))      # one made-up answer per sequence

out, (h_n, c_n) = lstm(x)
print(out.shape)                         # h at every step
print(h_n.shape)                         # last h, one per layer
print(sum(p.numel() for p in lstm.parameters()))

params = list(lstm.parameters()) + list(head.parameters())
opt = torch.optim.Adam(params, lr=1e-3)
loss = nn.functional.cross_entropy(head(h_n[-1]), labels)   # many-to-one
loss.backward()
torch.nn.utils.clip_grad_norm_(params, max_norm=1.0)        # caps exploding gradients
opt.step()`}
          output={`torch.Size([32, 50, 256])
torch.Size([1, 32, 256])
395264`}
          highlightLines={[19]}
        />
      </Section>

      <Section id="seq2seq" title="Translation, attention, and why transformers took over" eyebrow="Advanced">
        <p>
          To translate, one RNN (the <strong>encoder</strong>) reads the whole French sentence. A second (the <strong>decoder</strong>) writes the
          English, one word at a time, and reads each word it has just written. This is <strong>sequence to sequence</strong>, or seq2seq.
        </p>
        <p>
          The early design (Sutskever et al., 2014; Cho et al., 2014) passed only one thing across: the encoder&apos;s last note. Imagine translating a
          whole page from one small note. Cho&apos;s team found that quality drops as sentences get longer.
        </p>
        <p>
          <strong>Attention</strong> fixes this: the decoder may look back at every encoder note, and pick the ones that matter now. Below, step
          through both designs.
        </p>
        <Seq2SeqAttention />
        <Formula
          label="Attention for seq2seq (Bahdanau et al., 2015)"
          tex={String.raw`e_{tj} = \operatorname{score}(s_{t-1}, h_j),\qquad \alpha_{tj} = \frac{\exp(e_{tj})}{\sum_{j'} \exp(e_{tj'})},\qquad c_t = \sum_j \alpha_{tj}\, h_j`}
          where={[
            [String.raw`s_{t-1}`, "decoder's note before writing word t"],
            [String.raw`h_j`, "encoder's note at source word j"],
            [String.raw`e_{tj}`, "score: how useful word j looks right now"],
            [String.raw`\alpha_{tj}`, "share of attention on word j; the shares add up to 1"],
            [String.raw`c_t`, "context vector: the mix used at step t (not the LSTM's cell state)"],
          ]}
        >
          <strong>In words:</strong> score every source word, turn the scores into shares (this step is called <strong>softmax</strong>), then take the
          weighted average of the notes. Every source word is now one hop away.
        </Formula>
        <p>
          Then came a question: if attention does the hard work, why keep the loop? The <strong>Transformer</strong> (Vaswani et al., 2017) drops it.
          With <strong>self-attention</strong>, the words of one text look at each other directly. An RNN must finish word 1 before word 2. A
          transformer can handle all words at once, which suits graphics processors (GPUs). That is the main reason it replaced RNNs for most language
          work. Press Race below.
        </p>
        <SequentialVsParallel />
        <CompareTable
          head={["Per layer", "RNN / LSTM", "Self-attention"]}
          rows={[
            ["Compute", "O(n·d²)", "O(n²·d)"],
            ["Sequential operations", "O(n): step t waits for step t − 1", "O(1): all positions at once"],
            ["Path length between two words", "O(n)", "O(1)"],
            ["Memory when writing each new word", "O(d): only the state", "O(n·d): a store of past words (KV cache) that grows"],
          ]}
          caption="n = number of words, d = size of each list of numbers. O(n) means: grows in step with n. O(1): does not grow with n. First three rows as in Vaswani et al. (2017), Table 1."
        />
        <Callout kind="note" title="Going deeper: the loop is not dead">
          <p>
            A note of fixed size needs the same memory and time for every new word. That suits live audio and small devices. Newer{" "}
            <strong>state-space models</strong> such as S4 and Mamba use loops with no squashing (linear recurrences). Those can be trained in parallel
            with a running-total method called a scan. The aim: train fast like a transformer, run cheaply like an RNN.
          </p>
        </Callout>
        <SubHeading>Teacher forcing</SubHeading>
        <p>
          While learning to translate, the decoder is given the <em>correct</em> previous word, not its own guess. This is <strong>teacher forcing</strong>.
          All the right words are known, so every step can be scored in one pass. In real use it must read its own words, and one early mistake can
          lead to more (called <strong>exposure bias</strong>). <strong>Scheduled sampling</strong>, which sometimes feeds in the model&apos;s own
          guess during training, is one remedy.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The update rule of a plain RNN?", back: "hₜ = tanh(W_hh·hₜ₋₁ + W_xh·xₜ + b)\nThe same weights are used at every step." },
            { front: "How does an LSTM update its two states?", back: "cₜ = f × cₜ₋₁ + i × g\nhₜ = o × tanh(cₜ)\n(multiplied position by position)" },
            { front: "The GRU's new state?", back: "hₜ = (1 − z) × hₜ₋₁ + z × candidate\nA reset gate controls what the candidate sees of hₜ₋₁." },
            { front: "Why does a plain RNN forget early words?", back: "The learning signal is multiplied by one factor per step. When the factors are below 1, it shrinks exponentially." },
            { front: "Why did transformers replace RNNs for most language work?", back: "All words can be processed at once in training, and any two words are one step apart. The price: work grows with n²." },
            { front: "Does clipping fix vanishing gradients?", back: "No. Clipping only shrinks large gradients, so it helps with exploding ones. Vanishing needs gates or attention." },
            { front: "Does the output gate erase the memory when it is 0?", back: "No. It only hides it: h = 0, but the cell state c is still stored. Erasing is the forget gate's job." },
            { front: "Old memory 2, f = 0.5, i = 0.5, candidate 0.8. New cell state?", back: "0.5 × 2 + 0.5 × 0.8 = 1.4" },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "BPTT is the same method, run on the unrolled network." },
            { href: "/deep-learning/training-stability", title: "Training stability", why: "Vanishing and exploding gradients also appear in deep networks without loops." },
            { href: "/deep-learning/attention-by-hand", title: "Attention by hand", why: "The scores, shares and weighted average, worked out with small numbers." },
            { href: "/deep-learning/attention-transformers", title: "Attention and transformers", why: "What replaces the loop." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "RNN", body: "hₜ = tanh(W_hh·hₜ₋₁ + W_xh·xₜ + b). Same weights every step; order matters; trained with BPTT." },
            { title: "Vanishing / exploding", body: "∂h_T/∂h_t is a product of T − t step factors, so it can shrink or grow exponentially. Clip for exploding; gate for vanishing." },
            { title: "LSTM", body: "cₜ = f⊙cₜ₋₁ + i⊙g, hₜ = o⊙tanh(cₜ). The additive cell path, factor diag(f), keeps gradients alive. 4× RNN parameters." },
            { title: "GRU", body: "Update gate blends old and new state; reset gate controls the candidate. 3× parameters, often as good as LSTM." },
            { title: "Seq2seq bottleneck", body: "One fixed vector struggles with long inputs; attention gives the decoder a weighted view of every encoder state." },
            { title: "Why transformers won", body: "O(1) sequential steps and path length against O(n) for RNNs. The cost is O(n²·d) attention." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does an RNN do that a feedforward network can't?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it reads sequences of any length and remembers what came before.
                </p>
                <p>
                  It uses a fixed set of weights and keeps a hidden state that summarizes the past, so outputs can depend on order and on much earlier
                  inputs. Sharing weights across time also means a pattern learned at one position is recognized at any position.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What is backpropagation through time, and what is the truncated version?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> ordinary backpropagation on the unrolled network. The truncated version only looks back a few steps.
                </p>
                <p>
                  Gradients for the shared weights are summed over all time steps. Truncated BPTT handles a long sequence in chunks of k steps,
                  carrying the hidden state forward but stopping gradients at chunk edges. It caps memory and computing cost, but the model gets no
                  learning signal for links longer than k.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why do vanilla RNNs have vanishing and exploding gradients, and how do you fix each?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the gradient is multiplied once per step, so it shrinks or grows like a power.
                </p>
                <p>
                  ∂h_T/∂h_t is a product of T − t Jacobians diag(φ′)·W_hh, with norm at most (γ·σ_max)^(T−t). If γ·σ_max is below 1 it must vanish
                  exponentially; above 1 it can explode. Exploding is fixed by clipping the gradient norm. Vanishing needs a different design:
                  LSTM/GRU gates with an additive state path, careful initialization (orthogonal or identity W_hh), or attention, which removes the
                  long chain of multiplications.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Walk through the LSTM gates. Why does it suffer less from vanishing gradients?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> forget, write, show; and the memory is updated by adding, so it is not squashed at every step.
                </p>
                <p>
                  From <Tex>{String.raw`[h_{t-1}, x_t]`}</Tex> the cell computes a forget gate f (what to erase from c), an input gate i and candidate g
                  (what to write), and an output gate o (what to show). Then <Tex>{String.raw`c_t = f\odot c_{t-1} + i\odot g`}</Tex> and{" "}
                  <Tex>{String.raw`h_t = o\odot\tanh(c_t)`}</Tex>. Along the direct cell-state path the step-to-step Jacobian is diag(f_t), with no
                  weight matrix and no squashing. With f ≈ 1 the gradient passes through many steps almost unchanged, and the network learns when to
                  keep the gate open.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "LSTM or GRU: what's the difference and how do you choose?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a GRU is smaller and usually performs about the same, so try both.
                </p>
                <p>
                  The GRU has no separate cell state and two gates: an update gate that blends old state and candidate (forget and input in one) and a
                  reset gate for the candidate. It has 3 weight blocks to the LSTM&apos;s 4, so it is about 25% smaller. LSTMs sometimes win on very
                  long dependencies or large data. A transformer is often the better choice if data and computing power allow.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How many parameters does nn.LSTM(input_size=128, hidden_size=256) have?",
            a: (
              <p>
                <strong>395,264.</strong> There are four blocks (three gates and the candidate), each with an input matrix (256×128), a recurrent matrix
                (256×256) and, in PyTorch, two bias vectors of 256: 4·(32,768 + 65,536 + 512) = 395,264. With one bias per block (the textbook form) it
                is 4·(256·384 + 256) = 394,240. A GRU of the same size has 3 blocks: 296,448.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why did transformers replace RNNs? Is there anything RNNs still do better?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> transformers train in parallel and link far words directly. RNNs are cheaper when generating.
                </p>
                <p>
                  RNNs need O(n) sequential steps, so training cannot be spread across time, and information between distant words travels O(n) steps
                  through one small state. Self-attention connects every pair in one step and turns a layer into a few large matrix multiplications,
                  which GPUs do well. The cost is O(n²·d) computing and, when generating, a KV cache that grows with the text. RNNs and state-space
                  models use constant memory and time per new word, which is attractive for streaming, very long sequences and small devices.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is teacher forcing, and what problem does it create?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> during training the decoder is shown the true previous word. In real use it only has its own, and errors
                  pile up.
                </p>
                <p>
                  Teacher forcing makes training stable and lets every step be scored from the known target. At inference (real use) the model consumes
                  its own outputs, inputs it did not meet in training: exposure bias. Remedies include scheduled sampling, training objectives that
                  score whole sequences, and beam search (keeping several candidate sentences), which can recover from a locally bad choice.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
