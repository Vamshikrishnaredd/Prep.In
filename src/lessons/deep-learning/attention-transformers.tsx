import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AttentionExplorer, PositionalEncodingLab, ScaledDotProductLab, TransformerBlockLab, WhyScaleLab } from "./widgets/attention-transformers";

function BlockPicture() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="A transformer block: a running stream of numbers passes through attention, where words gather from each other, then a feed-forward layer, where each word thinks alone. Each step adds its result back to the stream.">
      <line x1="10" y1="22" x2="250" y2="22" stroke="#52525b" strokeWidth="2" />
      <polygon points="250,22 242,18 242,26" fill="#52525b" />
      <text x="10" y="14" fontSize="10" fill="#52525b">running stream</text>
      <rect x="30" y="50" width="80" height="50" rx="6" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.5" />
      <text x="70" y="70" fontSize="11" fontWeight="600" textAnchor="middle" fill="#1e3a8a">Attention</text>
      <text x="70" y="86" fontSize="9" textAnchor="middle" fill="#1e3a8a">gather from others</text>
      <rect x="150" y="50" width="80" height="50" rx="6" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.5" />
      <text x="190" y="70" fontSize="11" fontWeight="600" textAnchor="middle" fill="#14532d">Feed-forward</text>
      <text x="190" y="86" fontSize="9" textAnchor="middle" fill="#14532d">think alone</text>
      <line x1="70" y1="22" x2="70" y2="50" stroke="#71717a" strokeWidth="1.5" />
      <line x1="190" y1="22" x2="190" y2="50" stroke="#71717a" strokeWidth="1.5" />
      <path d="M70 100 L70 112 L110 112 L110 30 L100 22" fill="none" stroke="#71717a" strokeWidth="1" strokeDasharray="3 3" />
      <path d="M190 100 L190 112 L232 112 L232 30" fill="none" stroke="#71717a" strokeWidth="1" strokeDasharray="3 3" />
      <text x="130" y="136" fontSize="10" textAnchor="middle" fill="#52525b">each step adds (+) its result to the stream</text>
    </svg>
  );
}

export default function AttentionTransformers() {
  return (
    <>
      <Lead>
        <p>
          “The dog chased the ball because it was hungry.” Who was hungry? You know at once: the dog. A computer sees only a row of words. Something
          has to tell it that “it” should borrow its meaning from “dog”.
        </p>
        <p>
          That something is <strong>attention</strong>. Each word looks at the other words and takes a bigger share from the ones that match what it
          needs. Stack this step many times and you have a <strong>transformer</strong>, the design inside today&apos;s language models.
        </p>
      </Lead>

      <BigIdea
        hook="A transformer block lets every word gather from the others (attention), then think on its own (feed-forward), always adding to a running stream."
        because="Attention is the only place where words talk to each other. Each step adds a correction and keeps what was there, so dozens of blocks can stack without losing the signal."
        mnemonic="Gather, then think, then add: GTA."
      >
        <BlockPicture />
      </BigIdea>

      <Section id="by-hand" title="What does “it” mean? Three words, by hand" eyebrow="Start here">
        <p>
          Keep only three words: <strong>it</strong>, <strong>dog</strong> and <strong>ball</strong>. The word “it” asks a question: “Who am I?”
          Every word, “it” included, holds up a label. We write the question and the labels as two numbers: (living, object).
        </p>
        <ul>
          <li>“it” asks for (2, 1): mostly something living, but an object would do a little.</li>
          <li>The labels are: dog (1, 0), ball (0, 1), and “it” itself (0, 0), because it says nothing yet.</li>
        </ul>
        <p>
          <strong>Step 1, score each match.</strong> Multiply the matching numbers, then add. Dog: 2×1 + 1×0 = <strong>2</strong>. Ball: 2×0 + 1×1
          = <strong>1</strong>. It: <strong>0</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="The scores are dog 2, ball 1, it 0. We now turn them into shares that add up to 100%. What share does “it” keep for itself?"
          options={["0%: a score of 0 means ignore it", "About 9%", "About 33%"]}
          answer={1}
          explanation="About 9%. A score of 0 is not a share of 0. We first raise the number e (about 2.718) to each score, and e⁰ is 1, not 0. The steps below show the full sum."
        />
        <StepsList
          items={[
            { title: "Step 2: make every score positive", body: "e is a fixed number, about 2.718. Raise it to the power of each score: dog e² = 7.39, ball e¹ = 2.72, it e⁰ = 1." },
            { title: "Step 3: turn them into shares", body: "Divide each by the total, 11.11. Dog 66.5%, ball 24.5%, it 9.0%." },
            {
              title: "Step 4: mix what the words have to say",
              body: "Each word offers one number: how alive is it, from 0 to 10? Dog says 9, ball says 1, “it” says 5 (no idea). New number for “it” = 0.665×9 + 0.245×1 + 0.090×5 ≈ 6.7.",
            },
          ]}
        />
        <CompareTable
          head={["Word", "Label", "Score", "Share", "Says"]}
          rows={[
            ["dog", "(1, 0)", "2", "66.5%", "9"],
            ["ball", "(0, 1)", "1", "24.5%", "1"],
            ["it", "(0, 0)", "0", "9.0%", "5"],
          ]}
          caption="“it” started at 5 and moves to 6.7, towards the dog. It now carries some of the dog's meaning."
        />
        <p>
          These numbers are made up so that you can follow them. A real model learns them from text. Real models also shrink the scores before step 3,
          which you will see soon.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The question “it” asks, (2, 1)", "query", "q"],
            ["The label a word holds up", "key", "k"],
            ["The number a word offers to the mix", "value", "v"],
            ["Multiply matching numbers and add", "dot product; its result is the score", "q · k"],
            ["The e-to-the-power, then divide trick", "softmax", "softmax"],
            ["66.5%, 24.5%, 9.0%", "attention weights", "A"],
            ["One full round of steps 1 to 4", "one attention head", "h heads"],
            ["Hiding some words before step 2", "mask", "M"],
            ["Attention, then a small network per word", "transformer block", "N blocks"],
          ]}
        />
        <p>
          Want the same sum with full tables of numbers? Work through <Link href="/deep-learning/attention-by-hand" className="text-indigo-700 underline">attention by hand</Link>. To follow one
          prompt through the whole machine, see <Link href="/deep-learning/transformer-end-to-end" className="text-indigo-700 underline">transformer end to end</Link>.
        </p>
      </Section>

      <Section id="intuition" title="Every word looks at every other" eyebrow="Basics">
        <p>
          Models cut text into <strong>tokens</strong>: words or pieces of words. Here, read “token” as “word”. Each token is stored as a list of
          numbers, called a <strong>vector</strong>.
        </p>
        <p>
          Take “The animal didn&apos;t cross the street because it was too tired”. The vector for “it” should soak up information from “animal”. An
          older design, the <strong>RNN</strong> (recurrent neural network), reads one word at a time. It must carry “animal” in its memory across
          several words. Attention lets “it” look straight at every word in one step.
        </p>
        <p>
          Every token makes its own query, key and value, exactly as above. The token&apos;s new vector is the average of all the values, weighted by
          how well its query matches each key.
        </p>
        <p>
          A phone&apos;s contact list returns one exact match. Attention is a <strong>soft</strong> lookup: every key gets some share. Because the
          shares change smoothly, training can slowly adjust them. That is how the network learns what to look for.
        </p>
        <p>
          In the figure, click a word. Thick arcs show where it looks. Switch the last word from “tired” to “wide” and watch “it” change its mind.
        </p>
        <AttentionExplorer />
      </Section>

      <Section id="scaled-dot-product" title="Scaled dot-product attention" eyebrow="Core">
        <p>
          A computer does all tokens at once. It stacks their queries as the rows of a table, called a <strong>matrix</strong>. It does the same for
          keys and values. These three tables are named <Tex>Q</Tex>, <Tex>K</Tex> and <Tex>V</Tex>.
        </p>
        <p>
          Each comes from the token vectors <Tex>X</Tex> multiplied by a table of learned numbers (<strong>weights</strong>):{" "}
          <Tex>{String.raw`Q = XW_Q,\; K = XW_K,\; V = XW_V`}</Tex>. This step is called a <strong>linear projection</strong>.
        </p>
        <Formula
          label="Scaled dot-product attention"
          tex={String.raw`\operatorname{Attention}(Q,K,V) = \operatorname{softmax}\!\Big(\frac{QK^\top}{\sqrt{d_k}} + M\Big)\,V`}
          where={[
            [String.raw`n`, "the number of tokens"],
            [String.raw`d_k`, "how many numbers are in each query and key"],
            [String.raw`Q, K \in \mathbb R^{n\times d_k}`, "queries and keys: one row per token"],
            [String.raw`V \in \mathbb R^{n\times d_v}`, "values: one row per token, d_v numbers each"],
            [String.raw`K^\top`, "K turned on its side, so rows become columns"],
            [String.raw`M`, "mask: 0 where looking is allowed, −∞ where it is not"],
          ]}
        >
          <strong>In words:</strong> score every query against every key, which gives an n × n table. Divide by √d_k. Add the mask. Softmax each row
          into shares. Use the shares to mix the values. For “it”, the row of scores was 0, 2, 1 and the mix was 6.7.
        </Formula>
        <p>Step through the figure. Click a token name to follow it, and drag its query to see the shares move.</p>
        <ScaledDotProductLab />

        <SubHeading>Why divide by √d_k?</SubHeading>
        <p>
          A score is a sum of <Tex>d_k</Tex> products. More numbers in the sum means bigger scores, usually about <Tex>{String.raw`\sqrt{d_k}`}</Tex>{" "}
          in size. Softmax reacts badly to big gaps. With <Tex>d_k = 64</Tex>, suppose three scores are 16, 8 and 0:
        </p>
        <CompareTable
          head={["Scores used", "1st", "2nd", "3rd"]}
          rows={[
            ["16, 8, 0", "99.97%", "0.03%", "≈ 0%"],
            ["2, 1, 0", "66.5%", "24.5%", "9.0%"],
          ]}
          caption="The second row is the first one divided by √64 = 8."
        />
        <p>
          In the first row, one word takes almost everything. This is called <strong>saturation</strong>, and the result is nearly{" "}
          <strong>one-hot</strong> (one 1, the rest 0). Small changes to the scores then change nothing. So the <strong>gradient</strong>, the signal
          that tells training which way to adjust, is close to zero. Learning stalls.
        </p>
        <QuickCheck
          kind="predict"
          question="What is the purpose of dividing the scores by √d_k?"
          options={[
            "To turn the scores into shares that add up to 1",
            "To keep the scores in a modest range, so softmax does not saturate and gradients do not vanish",
            "To make the work grow like the number of tokens, not its square",
            "To make the scores independent of the number of tokens",
          ]}
          answer={1}
          explanation="Softmax is what makes the shares add up to 1. Dividing by √d_k only cancels the growth of the scores as vectors get longer. It does not change the cost. The figure below shows the saturation: increase d_k and watch the left bars."
        />
        <WhyScaleLab />
        <Callout kind="note" title="Going deeper: the variance argument">
          <p>
            Suppose the numbers in q and k are independent, with mean 0 and variance 1 (<strong>variance</strong> measures spread). Then{" "}
            <Tex>{String.raw`q\cdot k = \sum_{i=1}^{d_k} q_i k_i`}</Tex> adds up <Tex>d_k</Tex> terms of variance 1. So its variance is{" "}
            <Tex>d_k</Tex> and its <strong>standard deviation</strong> (typical distance from the mean) is <Tex>{String.raw`\sqrt{d_k}`}</Tex>. With{" "}
            <Tex>d_k = 128</Tex> that is about 11, so raw scores easily spread over ±20. Dividing by <Tex>{String.raw`\sqrt{d_k}`}</Tex> brings the
            variance back to 1.
          </p>
        </Callout>
      </Section>

      <Section id="masks-heads" title="Masks and multiple heads" eyebrow="Core">
        <SubHeading>The causal mask: no peeking ahead</SubHeading>
        <p>
          A language model learns to guess the next token. After “The dog” it must guess “chased”. Training does this at every position of a
          sentence at once. If a position could look to its right, it would copy the answer.
        </p>
        <p>
          The <strong>causal mask</strong> stops this. It adds −∞ to every score that points to a later token, before the softmax. Since e to the
          power −∞ is 0, those shares become exactly 0. In a table of scores, the hidden cells form a triangle above the diagonal.
        </p>
        <Formula
          label="Causal mask"
          tex={String.raw`M_{ij} = \begin{cases} 0 & j \le i \\ -\infty & j > i \end{cases} \qquad\Rightarrow\qquad \operatorname{softmax}(s_i + M_i)_j = 0 \text{ for } j > i`}
          phoneTex={String.raw`\begin{gathered} M_{ij} = \begin{cases} 0 & j \le i \\ -\infty & j > i \end{cases} \\ \operatorname{softmax}(s_i + M_i)_j = 0 \text{ for } j > i \end{gathered}`}
          where={[
            [String.raw`i`, "the token that is looking (row)"],
            [String.raw`j`, "the token being looked at (column)"],
            [String.raw`s_i`, "the scores in row i"],
          ]}
        >
          <strong>In words:</strong> token i may look at itself and at earlier tokens, never at later ones.
        </Formula>
        <p>
          Some models read a whole text and do not predict the next word, BERT for example. They use no causal mask. Separately, short sentences in a
          batch are filled up with dummy <strong>pad tokens</strong>, and a <strong>padding mask</strong> hides those.
        </p>

        <SubHeading>Several heads: several ways of looking</SubHeading>
        <p>
          One head gives each token one set of shares. But “it” may need several things: the noun it stands for, its verb, the word just before. So
          the model runs <Tex>h</Tex> heads side by side. Each has its own smaller queries, keys and values. Their results are glued end to end (
          <strong>concatenated</strong>) and mixed by one more table of weights, <Tex>W_O</Tex>. This is <strong>multi-head attention</strong>.
        </p>
        <Formula
          label="Multi-head attention"
          tex={String.raw`\operatorname{head}_i = \operatorname{Attention}(XW_Q^{(i)},\, XW_K^{(i)},\, XW_V^{(i)}),\qquad \operatorname{MHA}(X) = \operatorname{Concat}(\operatorname{head}_1,\dots,\operatorname{head}_h)\,W_O`}
          where={[
            [String.raw`d`, "model width: how many numbers each token carries"],
            [String.raw`h`, "the number of heads"],
            [String.raw`W_Q^{(i)}, W_K^{(i)}, W_V^{(i)} \in \mathbb R^{d\times d/h}`, "head i's own projections"],
            [String.raw`W_O \in \mathbb R^{d\times d}`, "mixes the glued heads"],
          ]}
        >
          <strong>In words:</strong> with d = 512 and h = 8, each head works with d_k = 512 ÷ 8 = 64 numbers. Eight results of 64, glued, give 512
          again.
        </Formula>
        <Trap
          title="More heads means more parameters"
          wrong={<p>d = 512 with 8 heads must cost 8× one head: 8 × 4 × 512² ≈ 8.4 million weights.</p>}
          right={<p>Each head uses only d/h = 64 numbers. The total is 3 × 512² (queries, keys, values) + 512² (W_O) = 1,048,576 weights, the same as one head of width 512.</p>}
          why="Heads split a fixed budget; they do not multiply it. The compute is nearly the same too."
        />
        <p>
          Some models have two parts. An <strong>encoder</strong> reads the input and a <strong>decoder</strong> writes the output, as in
          translation. The decoder then has a third kind, <strong>cross-attention</strong>: its queries look at keys and values from the encoder. It
          is the attention from the <Link href="/deep-learning/rnns-lstms" className="text-indigo-700 underline">RNN lesson</Link>, without the RNN.
        </p>
      </Section>

      <Section id="positions" title="Where is position?" eyebrow="Advanced">
        <p>
          Look at the by-hand sum again. Nothing in it used the order of the words. Shuffle the words, and each word gets the same result as before,
          in a new place. The precise name is <strong>permutation-equivariant</strong> (a permutation is a reordering).
        </p>
        <p>So “dog bites man” and “man bites dog” would look alike. The model has to be told the positions.</p>
        <QuickCheck
          kind="predict"
          question="A transformer has no position information and no causal mask. It reads “dog bites man”, then “man bites dog”. What does it compute for the word “dog”?"
          options={[
            "Different vectors, because attention looks at neighbors",
            "The same vector in both cases",
            "Zero, because a mask hides it",
            "It depends on the number of heads",
          ]}
          answer={1}
          explanation="“dog” asks the same query and sees the same set of keys and values, so it gets the same output. Only its row moves. A causal mask would leak a little order; positional encodings give all of it. The figure below shows how position is written as numbers."
        />
        <p>
          The original fix: give every position its own list of numbers, and <em>add</em> it to the token&apos;s vector. This list is a{" "}
          <strong>positional encoding</strong>. Think of a clock with many hands, each turning at its own speed. Together the hands tell you where you
          are.
        </p>
        <Formula
          label="Sinusoidal positional encoding (Vaswani et al., 2017)"
          tex={String.raw`\mathrm{PE}(p, 2i) = \sin\!\Big(\frac{p}{10000^{2i/d}}\Big),\qquad \mathrm{PE}(p, 2i+1) = \cos\!\Big(\frac{p}{10000^{2i/d}}\Big)`}
          where={[
            [String.raw`p`, "the position in the text: 0, 1, 2, …"],
            [String.raw`i`, "which hand (pair of slots), 0 … d/2 − 1"],
            [String.raw`d`, "model width: the length of each token's vector"],
          ]}
        >
          <strong>In words:</strong> slots come in pairs, one sine and one cosine, which together are one hand. For the first pair (i = 0), position 5
          gives sin 5 ≈ −0.96 and cos 5 ≈ 0.28. The fastest hand repeats every 2π ≈ 6.3 positions. The slowest takes close to 10000 × 2π.
        </Formula>
        <p>Move the sliders. Look for this: stepping k positions forward turns a hand by the same angle, wherever you start.</p>
        <PositionalEncodingLab />
        <Callout kind="note" title="Going deeper: why the turning matters">
          <p>
            For every hand, <Tex>{String.raw`\mathrm{PE}(p+k)`}</Tex> is <Tex>{String.raw`\mathrm{PE}(p)`}</Tex> rotated by the angle{" "}
            <Tex>{String.raw`k\omega_i`}</Tex>, where <Tex>{String.raw`\omega_i = 1/10000^{2i/d}`}</Tex> is the hand&apos;s speed. The angle does not
            depend on p. So “k steps apart” is one fixed linear operation, which attention can learn easily.
          </p>
        </Callout>
        <CompareTable
          head={["Scheme", "How", "Used in"]}
          rows={[
            ["Sinusoidal", "Fixed sin and cos numbers added to the token vectors", "Original Transformer"],
            ["Learned absolute", "A trained vector per position; cannot go past the maximum length", "BERT, GPT-2"],
            ["RoPE (rotary)", "Turns q and k by an angle set by position, so q·k depends on the distance", "LLaMA, many modern LLMs"],
            ["ALiBi", "Lowers each score in proportion to the distance", "BLOOM, MPT"],
          ]}
          caption="LLM = large language model."
        />
      </Section>

      <Section id="block" title="The transformer block" eyebrow="Advanced">
        <p>
          Picture a meeting. First everyone listens to the others (attention). Then each person goes to their desk and thinks alone. A{" "}
          <strong>block</strong> is one such round, with three helpers:
        </p>
        <ul>
          <li>
            <strong>Feed-forward network (FFN)</strong>: a small two-layer network run on each token separately. It holds most of the weights.
          </li>
          <li>
            <strong>Residual connection</strong>: the output is added to the input, x + step(x). Training signals get a direct path back through
            dozens of blocks.
          </li>
          <li>
            <strong>Layer normalization</strong>: rescales each token&apos;s numbers so that they stay in a steady range.
          </li>
        </ul>
        <Formula
          label="One block (original post-LN form)"
          tex={String.raw`h = \operatorname{LN}\big(x + \operatorname{MHA}(x)\big), \qquad y = \operatorname{LN}\big(h + \operatorname{FFN}(h)\big), \qquad \operatorname{FFN}(h) = W_2\,\phi(W_1 h + b_1) + b_2`}
          where={[
            [String.raw`x, y \in \mathbb R^{n\times d}`, "input and output: n tokens, d numbers each, same shape"],
            [String.raw`h`, "here: the result halfway through (not the number of heads)"],
            [String.raw`W_1 \in \mathbb R^{d\times 4d}`, "widens each token to 4d numbers (typical); W₂ narrows it back"],
            [String.raw`b_1, b_2`, "learned offsets (biases)"],
            [String.raw`\phi`, "a bending function: ReLU originally, GELU or SwiGLU today"],
            [String.raw`\operatorname{LN}`, "layer normalization"],
          ]}
        >
          <strong>In words:</strong> gather, add, rescale. Then think, add, rescale. With d = 768, the FFN widens each token to 3,072 numbers and
          back.
        </Formula>
        <p>
          Many newer models rescale <em>before</em> each step instead (<strong>pre-LN</strong>), which makes deep stacks easier to train.
        </p>
        <Callout kind="note" title="Going deeper: pre-LN against post-LN">
          <p>
            Post-LN, the original, computes LN(x + step(x)). It needs <strong>warmup</strong> (starting with a very small learning rate) and gets
            hard to train when deep. Pre-LN computes x + step(LN(x)). The stream from input to output is then never rescaled, which is more stable. It
            is the default in GPT-style models.
          </p>
        </Callout>
        <p>Click each stage in the figure to see the shape of the data. Then make the sequence longer and watch the red share grow.</p>
        <TransformerBlockLab />

        <SubHeading>What it costs</SubHeading>
        <p>
          Here <Tex>n</Tex> is the number of tokens, <Tex>d</Tex> the numbers per token, <Tex>h</Tex> the number of heads and{" "}
          <Tex>{String.raw`d_k = d/h`}</Tex> the numbers per head.
        </p>
        <Formula
          label="Work and weights in one block"
          tex={String.raw`\underbrace{12nd^2}_{\text{projections + FFN}} \qquad \underbrace{2n^2d}_{\text{scores + mixing}} \qquad \text{weights} \approx 12d^2`}
          phoneTex={String.raw`\begin{gathered} \text{projections + FFN: } 12nd^2 \\ \text{scores + mixing: } 2n^2d \\ \text{weights} \approx 12d^2 \end{gathered}`}
          where={[
            [String.raw`n`, "number of tokens"],
            [String.raw`d`, "numbers per token (model width)"],
          ]}
        >
          <strong>In words:</strong> with n = 1,000 and d = 768, the first part is about 7.1 billion multiply-adds and the second about 1.5 billion.
          The second grows with n², so it takes the lead once n passes 6d = 4,608. Weights: 4d² for attention plus 8d² for the FFN.
        </Formula>
        <p>
          In short, attention takes <Tex>{String.raw`O(n^2 d)`}</Tex> time and <Tex>{String.raw`O(n^2)`}</Tex> memory per head. (O(n²) means: double
          the tokens, about four times as much.) BERT-base has d = 768 and 12 blocks: about 85 million weights in the blocks and 24 million in the{" "}
          <strong>embeddings</strong> (the lookup tables that give each token its first vector). That is about 110 million.
        </p>
        <Trap
          title="Attention costs grow in step with the text length, like an RNN"
          wrong={<p>10× more tokens means 10× more work.</p>}
          right={<p>Every token scores every token: n² scores per head. 1,000 words → 1,000,000 scores. 10,000 words → 100,000,000. That is 100× more.</p>}
          why="An RNN's work grows like n, but it must go word by word. Attention can do all words at the same time, but its time and memory grow like n²."
        />
        <p>For long texts, engineers either compute the same answer more cleverly, or look at fewer pairs.</p>
        <Callout kind="note" title="Going deeper: long contexts">
          <ul>
            <li>
              <strong>FlashAttention</strong> gives the exact answer in small tiles that fit in the chip&apos;s fast memory. It never stores the full
              n×n table, so memory grows like n. The work is still O(n²d), but runs much faster.
            </li>
            <li>
              <strong>Sliding-window</strong> or <strong>sparse attention</strong>: each token looks at only some tokens.
            </li>
            <li>
              <strong>Linear attention</strong>: an approximation whose work grows like n.
            </li>
            <li>
              <strong>Grouped-query attention (GQA)</strong>: groups of heads share keys and values. This shrinks the <strong>KV cache</strong>, the
              stored keys and values of earlier tokens that a model reuses while it writes.
            </li>
          </ul>
        </Callout>
        <CompareTable
          head={["Family", "Attention", "Trained to", "Examples"]}
          rows={[
            ["Encoder-only", "Self-attention in both directions", "Fill in hidden tokens; make vectors that describe text", "BERT, RoBERTa"],
            ["Decoder-only", "Causal self-attention", "Predict the next token", "GPT, LLaMA, Mistral"],
            ["Encoder-decoder", "Encoder in both directions + causal decoder with cross-attention", "Turn an input sequence into an output sequence", "T5, original Transformer, Whisper"],
          ]}
        />
      </Section>

      <Section id="code" title="Attention in code" eyebrow="In practice">
        <p>First the three words from the start, in NumPy. The rows are it, dog, ball.</p>
        <CodeBlock
          title="“it”, dog and ball"
          code={`import numpy as np

q_it = np.array([2, 1])                   # what "it" asks for
K = np.array([[0, 0], [1, 0], [0, 1]])    # labels: it, dog, ball
V = np.array([5, 9, 1])                   # what each word says

scores = K @ q_it
share = np.exp(scores) / np.exp(scores).sum()   # softmax
print(scores)
print((100 * share).round(1))
print(round(float(share @ V), 1))         # the new number for "it"`}
          output={"[0 2 1]\n[ 9.  66.5 24.5]\n6.7"}
        />
        <p>
          Now the real thing, for many tokens and heads at once. <code>B</code> is the batch size: how many texts are processed together.
        </p>
        <CodeBlock
          title="attention.py: scaled dot-product and multi-head attention (PyTorch)"
          code={`import math, torch
from torch import nn
import torch.nn.functional as F

def attention(Q, K, V, causal=False):
    # Q, K, V: (B, h, n, d_k)
    d_k = Q.size(-1)
    scores = Q @ K.transpose(-2, -1) / math.sqrt(d_k)        # (B, h, n, n)
    if causal:
        n = scores.size(-1)
        future = torch.triu(torch.ones(n, n, dtype=torch.bool), diagonal=1)
        scores = scores.masked_fill(future, float("-inf"))    # hide j > i
    weights = scores.softmax(dim=-1)                           # each row sums to 1
    return weights @ V                                         # (B, h, n, d_k)

class MultiHeadAttention(nn.Module):
    def __init__(self, d_model=512, n_heads=8):
        super().__init__()
        self.h, self.d_k = n_heads, d_model // n_heads
        self.qkv = nn.Linear(d_model, 3 * d_model)             # W_Q, W_K, W_V fused
        self.out = nn.Linear(d_model, d_model)                 # W_O

    def forward(self, x, causal=False):                        # x: (B, n, d_model)
        B, n, d = x.shape
        q, k, v = self.qkv(x).split(d, dim=-1)
        heads = lambda t: t.view(B, n, self.h, self.d_k).transpose(1, 2)   # (B, h, n, d_k)
        y = attention(heads(q), heads(k), heads(v), causal)
        y = y.transpose(1, 2).reshape(B, n, d)                 # concatenate heads
        return self.out(y)

# Production code uses the fused kernel (FlashAttention when available):
# y = F.scaled_dot_product_attention(q, k, v, is_causal=True)

if __name__ == "__main__":
    mha = MultiHeadAttention(512, 8)
    print(mha(torch.randn(2, 10, 512), causal=True).shape)
    print(sum(p.numel() for p in mha.parameters()))            # weights + biases`}
          highlightLines={[8, 12, 13, 14]}
          output={"torch.Size([2, 10, 512])\n1050624"}
        />
        <CodeBlock
          title="A pre-LN transformer block (as in GPT-style models)"
          code={`import torch
from torch import nn
from attention import MultiHeadAttention    # the file above

class Block(nn.Module):
    def __init__(self, d=512, h=8):
        super().__init__()
        self.ln1, self.ln2 = nn.LayerNorm(d), nn.LayerNorm(d)
        self.attn = MultiHeadAttention(d, h)
        self.ffn = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))

    def forward(self, x):                        # (B, n, d) in, (B, n, d) out
        x = x + self.attn(self.ln1(x), causal=True)
        x = x + self.ffn(self.ln2(x))
        return x

block = Block()
print(block(torch.randn(2, 10, 512)).shape)
print(sum(p.numel() for p in block.parameters()))`}
          highlightLines={[13, 14]}
          output={"torch.Size([2, 10, 512])\n3152384"}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card: say the answer out loud first.</p>
        <RecallCards
          cards={[
            { front: "Weights in one transformer block, with d numbers per token?", back: "About 12d²: 4d² for attention (Q, K, V, O) plus 8d² for the feed-forward part (d → 4d → d)." },
            { front: "Numbers per head (d_k) if width d = 512 and h = 8 heads?", back: "d_k = d/h = 512 ÷ 8 = 64. The 8 results are glued back into 512." },
            { front: "BERT-base size from the 12d² rule?", back: "d = 768: 12 × 768² ≈ 7.08M per block × 12 blocks ≈ 85M, plus ≈ 23M in token embeddings → ≈ 110M." },
            { front: "Why divide scores by √d_k?", back: "q·k has variance d_k (entries with mean 0, variance 1). Dividing brings it back to 1, so softmax is not nearly one-hot and gradients survive." },
            { front: "Why do transformers need positional encodings?", back: "Attention ignores order: shuffle the words and the outputs just shuffle too. Without positions, “dog bites man” looks like “man bites dog”." },
            { front: "Do 8 heads have 8× the weights of 1 head?", back: "No. Same 4 × 512² ≈ 1.05M: each head is only 64 wide. Heads split the budget, they do not multiply it." },
            { front: "Is attention O(n) in text length, like an RNN?", back: "No, O(n²): n tokens give n × n scores. 1,000 tokens → 1,000,000 scores; double the length → 4× the scores." },
            { front: "Scores 2, 1, 0. What shares does softmax give?", back: "e² = 7.39, e¹ = 2.72, e⁰ = 1, total 11.11.\nShares: 66.5%, 24.5%, 9.0%. A score of 0 still gets a share." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/attention-by-hand", title: "Attention by hand", why: "The same softmax(QKᵀ/√d)V, worked with tiny numbers you can check." },
            { href: "/deep-learning/transformer-end-to-end", title: "Transformer end to end", why: "One prompt goes through the whole machine, out to next-word probabilities." },
            { href: "/deep-learning/rnns-lstms", title: "RNNs and LSTMs", why: "The word-by-word rival, whose long-range memory problem attention solved." },
            { href: "/gen-ai/llm-serving", title: "LLM serving", why: "The n² cost and the KV cache are why long texts are expensive to serve." },
            { href: "/interpretability/inside-llms", title: "Looking inside language models", why: "What attention maps do, and do not, tell you about an answer." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The formula", body: "softmax(QKᵀ/√d_k + M)·V. Score, shrink, mask, softmax each row, mix the values." },
            { title: "Why √d_k", body: "Scores grow as vectors get longer. Dividing keeps softmax from saturating, so gradients stay alive." },
            { title: "Masks", body: "Causal: −∞ above the diagonal, so no token sees later ones. Padding masks hide pad tokens." },
            { title: "Multi-head", body: "h heads of size d/h side by side, glued, then W_O. Same weights as one big head, several patterns." },
            { title: "Positions", body: "Attention ignores order. Add sinusoidal or learned encodings, or turn q and k (RoPE)." },
            { title: "Cost", body: "Block: about 12d² weights and 12nd² + 2n²d multiply-adds. Attention: O(n²d) time, O(n²) memory per head." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain queries, keys and values.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the query is the question a token asks, the key is the label a token holds up, and the value is what it
                  hands over.
                </p>
                <p>
                  Each token is projected three ways. Its output is the average of all values, weighted by softmax(query · key / √d_k). Keeping keys
                  and values separate lets the model match on one thing (say, “is a living noun”) while passing on another (its meaning).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why do transformers need positional encodings?",
            a: (
              <p>
                <strong>In short:</strong> attention does not see word order. Reordering the tokens only reorders the outputs (permutation
                equivariance), so “dog bites man” and “man bites dog” cannot be told apart without extra information. Order is added to the embeddings
                (sinusoidal or learned) or used inside attention (RoPE rotates q and k, ALiBi lowers scores with distance). A causal mask alone gives
                only partial order information.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive why attention scores are divided by √d_k.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> long vectors give big scores, big scores make softmax one-hot, and then learning stops.
                </p>
                <p>
                  Assume the components of q and k are independent with mean 0 and variance 1. Then E[qᵢkᵢ] = 0 and Var(qᵢkᵢ) = 1 (E is the
                  average, Var the variance). So q·k = Σᵢ qᵢkᵢ (Σ means “add up”) has mean 0 and variance d_k. With d_k = 64 the standard deviation is
                  8. Softmax of numbers spread that widely is often nearly one-hot. There its Jacobian (table of derivatives), diag(p) − ppᵀ with p the
                  shares, is close to zero. Dividing by √d_k restores variance 1.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What does multi-head attention buy you over a single head, and what does it cost?",
            a: (
              <p>
                <strong>In short:</strong> several ways of looking at once, for about the same price. A single head gives each token one weighted
                average, so it must compromise between, say, the previous token and a far-away noun. h heads of size d/h each learn their own pattern,
                and W_O combines them. The weight count (4d²) and the compute are essentially unchanged. The costs are h separate n×n score tables in
                memory and fewer numbers per head.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's the difference between self-attention, causal self-attention and cross-attention?",
            a: (
              <p>
                <strong>In short:</strong> it is about who looks at whom. Self-attention: Q, K and V come from the same sequence and every position
                sees every other (encoders such as BERT). Causal self-attention adds a mask so position i sees only positions ≤ i. That lets
                decoder-only models train next-token prediction on all positions in parallel. Cross-attention takes queries from one sequence (the
                decoder) and keys and values from another (the encoder output), as in translation or speech recognition.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the time and memory complexity of self-attention, and how do people handle long sequences?",
            a: (
              <p>
                <strong>In short:</strong> both grow with the square of the length. With n tokens of d numbers, QKᵀ and the product with V cost
                O(n²·d) time, and the score table needs O(n²) memory per head. The projections and FFN are O(n·d²). Remedies: FlashAttention (exact,
                tiled, O(n) memory, much faster), sliding-window or block-sparse attention, linear-attention approximations, multi-query or
                grouped-query attention to shrink the KV cache while generating, and RoPE scaling tricks to extend the context. State-space models
                replace attention with a recurrence whose work grows like n.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why do transformers use residual connections and layer norm? What's the difference between pre-LN and post-LN?",
            a: (
              <p>
                <strong>In short:</strong> residuals keep the signal flowing, and layer norm keeps numbers in range. Residuals give every block a
                direct path, so gradients reach early layers without fading much, and each block only learns a correction. Layer norm rescales each
                token&apos;s numbers. Unlike batch norm it does not depend on the other items in the batch, which suits texts of different lengths.
                Post-LN, the original, normalizes after adding the residual; it needs learning-rate warmup and gets hard to train when deep. Pre-LN
                normalizes the input of each step, x + F(LN(x)). This leaves a clean residual stream, is more stable, and is the default in GPT-style
                models.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Estimate the parameter count of BERT-base (d = 768, 12 layers, vocab 30,522).",
            a: (
              <p>
                <strong>In short:</strong> about 110 million. Per block, attention has 4d² = 2.36M weights and the FFN 2·d·4d = 8d² = 4.72M, so 12d² ≈
                7.08M (biases and layer norms add a little). Twelve blocks ≈ 85M. Token embeddings: 30,522 × 768 ≈ 23.4M. Position and segment
                embeddings ≈ 0.4M. Total ≈ 109–110M, matching the published 110M.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
