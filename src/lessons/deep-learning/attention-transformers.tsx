import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AttentionExplorer, PositionalEncodingLab, ScaledDotProductLab, TransformerBlockLab, WhyScaleLab } from "./widgets/attention-transformers";

function BlockPicture() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="A transformer block: a running stream passes through attention, where tokens gather from each other, then a feed-forward layer, where each token thinks alone. Each step adds its result back to the stream.">
      <line x1="10" y1="22" x2="250" y2="22" stroke="#52525b" strokeWidth="2" />
      <polygon points="250,22 242,18 242,26" fill="#52525b" />
      <text x="10" y="14" fontSize="10" fill="#52525b">running stream x</text>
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
          Every modern language model, and most vision and speech models, is a stack of transformer blocks built around one operation: attention.
          Interviews go deep here. You should be able to write scaled dot-product attention from memory, explain the √d, the causal mask and the
          heads, say why transformers need positional encodings, give the shape of every tensor in a block, and explain where the O(n²) comes from.
          Each of those has a figure below that you can poke at.
        </p>
      </Lead>

      <BigIdea
        hook="A transformer block lets every token gather from the others (attention), then think on its own (feed-forward), always adding to a running stream."
        because="Attention is the only place tokens talk to each other; the feed-forward layer does the per-token thinking. Residual adds mean each step only writes a correction, so dozens of blocks can stack without losing the signal. Multiple heads just split attention into several parallel ways of looking."
        mnemonic="Gather, then think, then add: GTA."
      >
        <BlockPicture />
      </BigIdea>

      <Section id="intuition" title="Every token looks at every other" eyebrow="Basics">
        <p>
          In &quot;The animal didn&apos;t cross the street because it was too tired&quot;, the representation of <em>it</em> should absorb information
          from <em>animal</em>. An RNN would have to carry &quot;animal&quot; through five steps of hidden state. Attention lets <em>it</em> look
          directly at every word and decide how much of each to take, in one step.
        </p>
        <p>The mechanism borrows the vocabulary of a soft dictionary lookup. Every token emits three vectors:</p>
        <ul>
          <li>
            a <strong>query</strong> <Tex>q</Tex>: what am I looking for?
          </li>
          <li>
            a <strong>key</strong> <Tex>k</Tex>: what do I contain, for matching purposes?
          </li>
          <li>
            a <strong>value</strong> <Tex>v</Tex>: what do I hand over if you pick me?
          </li>
        </ul>
        <p>
          A token&apos;s new representation is the average of all values, weighted by how well its query matches each key. Unlike a real dictionary,
          the lookup is soft: every key gets some weight, and the weights are differentiable, so the network learns what to look for.
        </p>
        <AttentionExplorer />
      </Section>

      <Section id="scaled-dot-product" title="Scaled dot-product attention" eyebrow="Core">
        <p>
          Stack the queries, keys and values of all n tokens as rows of matrices. They are linear projections of the token representations{" "}
          <Tex>X</Tex>: <Tex>{String.raw`Q = XW_Q,\; K = XW_K,\; V = XW_V`}</Tex>. Then the whole operation is three matrix multiplies and a softmax:
        </p>
        <Formula
          label="Scaled dot-product attention"
          tex={String.raw`\operatorname{Attention}(Q,K,V) = \operatorname{softmax}\!\Big(\frac{QK^\top}{\sqrt{d_k}} + M\Big)\,V`}
          where={[
            [String.raw`Q \in \mathbb R^{n\times d_k}`, "queries, one row per token"],
            [String.raw`K \in \mathbb R^{n\times d_k}`, "keys"],
            [String.raw`V \in \mathbb R^{n\times d_v}`, "values"],
            [String.raw`M`, "mask: 0 where allowed, −∞ where forbidden"],
          ]}
        >
          Read it right to left in stages: <Tex>{String.raw`QK^\top`}</Tex> scores every query against every key (an n×n table of dot products);
          dividing by <Tex>{String.raw`\sqrt{d_k}`}</Tex> keeps those scores in a sensible range; the softmax turns each row into weights that sum to
          1; multiplying by <Tex>V</Tex> takes the weighted average of values for each token.
        </Formula>
        <ScaledDotProductLab />
        <p>
          Why the <Tex>{String.raw`\sqrt{d_k}`}</Tex>? If the components of q and k are independent with mean 0 and variance 1, then{" "}
          <Tex>{String.raw`q\cdot k = \sum_{i=1}^{d_k} q_i k_i`}</Tex> is a sum of <Tex>d_k</Tex> terms of variance 1, so its variance is{" "}
          <Tex>d_k</Tex> and its standard deviation <Tex>{String.raw`\sqrt{d_k}`}</Tex>. With <Tex>d_k = 128</Tex> raw scores spread over ±20 or so,
          and softmax of numbers that far apart is essentially one-hot. A one-hot softmax has near-zero gradient, so learning stalls.
        </p>
        <QuickCheck
          kind="predict"
          question="What is the purpose of dividing the scores by √d_k?"
          options={[
            "To turn the scores into probabilities that sum to 1",
            "To keep the variance of the scores near 1 so softmax doesn't saturate and gradients don't vanish",
            "To reduce the computational cost from O(n²) to O(n)",
            "To make the scores invariant to the sequence length",
          ]}
          answer={1}
          explanation={
            <>
              The softmax does the normalizing to probabilities. The √d_k cancels the growth of dot-product variance with dimension (Var = d_k for
              unit-variance components), keeping the softmax in its responsive range. It doesn&apos;t change the cost at all. The figure below shows the saturation happening.
            </>
          }
        />
        <WhyScaleLab />
      </Section>

      <Section id="masks-heads" title="Masks and multiple heads" eyebrow="Core">
        <SubHeading>The causal mask</SubHeading>
        <p>
          A language model is trained to predict token t + 1 from tokens 1…t, on all positions of a sequence at once. If position t could attend to
          position t + 1 it would simply copy the answer. The <strong>causal mask</strong> adds −∞ to every score above the diagonal before the
          softmax, so those weights become exactly 0 (turn it on in the figures above and look for the triangle). Encoders such as BERT use no causal
          mask; padding masks are used everywhere to ignore pad tokens.
        </p>
        <Formula
          label="Causal mask"
          tex={String.raw`M_{ij} = \begin{cases} 0 & j \le i \\ -\infty & j > i \end{cases} \qquad\Rightarrow\qquad \operatorname{softmax}(s_i + M_i)_j = 0 \text{ for } j > i`}
        />
        <SubHeading>Multi-head attention</SubHeading>
        <p>
          One softmax per row produces one weighted average, i.e. one way of looking at the sequence. But a token may need several things at once:
          its antecedent, its verb, the previous word. Multi-head attention runs h attentions in parallel, each in its own lower-dimensional subspace,
          and concatenates the results:
        </p>
        <Formula
          label="Multi-head attention"
          tex={String.raw`\operatorname{head}_i = \operatorname{Attention}(XW_Q^{(i)},\, XW_K^{(i)},\, XW_V^{(i)}),\qquad \operatorname{MHA}(X) = \operatorname{Concat}(\operatorname{head}_1,\dots,\operatorname{head}_h)\,W_O`}
          where={[
            [String.raw`W_Q^{(i)}, W_K^{(i)}, W_V^{(i)} \in \mathbb R^{d\times d/h}`, "per-head projections"],
            [String.raw`W_O \in \mathbb R^{d\times d}`, "mixes the concatenated heads"],
          ]}
        >
          With <Tex>{String.raw`d_k = d/h`}</Tex>, the total size of the projections is the same as for one big head (3d² + d² = 4d² weights), so
          heads are almost free: they split the same budget into several independent attention patterns.
        </Formula>
        <QuickCheck
          question="A layer has d_model = 512. Compared with 1 attention head of size 512, how many parameters does 8-head attention with d_k = 64 have?"
          options={["8× as many", "The same", "1/8 as many", "64× as many"]}
          answer={1}
          explanation={
            <>
              Each of Q, K and V is still a 512×512 projection, just reshaped into 8 heads of 64 dims, and W_O is 512×512 in both cases: 4·512² ≈ 1.05M
              weights either way. The compute is also nearly the same; only the number of softmaxes changes.
            </>
          }
        />
        <Trap
          title="More heads means more parameters"
          wrong={<p>d = 512 with 8 heads must cost 8× a single head: 8 × 4 × 512² ≈ 8.4M weights.</p>}
          right={<p>Each head only uses d/h = 64 dimensions, so the total is still 4 × 512² = 1,048,576 weights, same as one 512-wide head.</p>}
          why="Heads split a fixed budget; they do not multiply it."
        />
        <p>
          In an encoder-decoder model the decoder has a third kind: <strong>cross-attention</strong>, where queries come from the decoder and keys and
          values from the encoder output. That is exactly the seq2seq attention from the RNN lesson, minus the RNN.
        </p>
      </Section>

      <Section id="positions" title="Where is position?" eyebrow="Advanced">
        <p>
          Attention by itself has no idea of order. Each output is a weighted sum over a set, and the weights depend only on the contents of queries
          and keys. Shuffle the input tokens and the outputs are shuffled the same way, with identical values: self-attention is{" "}
          <strong>permutation-equivariant</strong>. &quot;Dog bites man&quot; and &quot;man bites dog&quot; would look identical. So position has to be
          injected into the inputs.
        </p>
        <QuickCheck
          kind="predict"
          question="A transformer without positional information receives “dog bites man” and then “man bites dog”. What does it compute for the token “dog”?"
          options={[
            "Different vectors, because attention looks at neighbors",
            "The same vector in both cases",
            "Zero, because the mask hides it",
            "It depends on the number of heads",
          ]}
          answer={1}
          explanation={
            <>
              Without positions, the token &quot;dog&quot; has the same query, sees the same set of keys and values, and so gets the same output; only the
              row order differs. Word order is invisible until positional encodings (or a causal mask, which leaks some order) are added. Try the lab below.
            </>
          }
        />
        <Formula
          label="Sinusoidal positional encoding (Vaswani et al., 2017)"
          tex={String.raw`\mathrm{PE}(p, 2i) = \sin\!\Big(\frac{p}{10000^{2i/d}}\Big),\qquad \mathrm{PE}(p, 2i+1) = \cos\!\Big(\frac{p}{10000^{2i/d}}\Big)`}
          where={[
            [String.raw`p`, "position in the sequence"],
            [String.raw`i`, "dimension pair index, 0 … d/2 − 1"],
            [String.raw`d`, "model width"],
          ]}
        >
          Each pair of dimensions is a sine/cosine at its own frequency, from wavelength 2π (fast) up to 10000·2π (slow), like the hands of a clock or
          the bits of a binary counter. The vector is <em>added</em> to the token embedding.
        </Formula>
        <PositionalEncodingLab />
        <p>
          The rotation property you saw is the point of the design: for every frequency, <Tex>{String.raw`\mathrm{PE}(p+k)`}</Tex> is{" "}
          <Tex>{String.raw`\mathrm{PE}(p)`}</Tex> rotated by an angle <Tex>{String.raw`k\omega_i`}</Tex> that does not depend on p. Relative offsets are
          therefore a fixed linear map, easy for attention to pick up.
        </p>
        <CompareTable
          head={["Scheme", "How", "Used in"]}
          rows={[
            ["Sinusoidal", "Fixed sin/cos added to embeddings", "Original Transformer"],
            ["Learned absolute", "A trainable vector per position; can't extrapolate past the max length", "BERT, GPT-2"],
            ["RoPE (rotary)", "Rotates q and k by position-dependent angles, so q·k depends on the relative offset", "LLaMA, most modern LLMs"],
            ["ALiBi", "Adds a penalty proportional to distance to the attention scores", "BLOOM, MPT"],
          ]}
        />
      </Section>

      <Section id="block" title="The transformer block" eyebrow="Advanced">
        <p>
          A block wraps attention with three supporting pieces. A <strong>position-wise feed-forward network</strong> (two linear layers with a
          nonlinearity, applied to each token independently) does most of the per-token computation and holds most parameters.{" "}
          <strong>Residual connections</strong> (x + sublayer(x)) give gradients a direct path through dozens of layers.{" "}
          <strong>Layer normalization</strong> keeps activations at a stable scale. Attention mixes information <em>across</em> tokens; the FFN
          processes each token on its own.
        </p>
        <Formula
          label="One block (original post-LN form)"
          tex={String.raw`h = \operatorname{LN}\big(x + \operatorname{MHA}(x)\big), \qquad y = \operatorname{LN}\big(h + \operatorname{FFN}(h)\big), \qquad \operatorname{FFN}(h) = W_2\,\phi(W_1 h + b_1) + b_2`}
          where={[
            [String.raw`x, y \in \mathbb R^{n\times d}`, "input and output: same shape"],
            [String.raw`W_1 \in \mathbb R^{d\times 4d}`, "expand (d_ff = 4d is typical)"],
            [String.raw`\phi`, "ReLU originally, GELU or SwiGLU today"],
            [String.raw`\operatorname{LN}`, "layer norm over the d features of each token"],
          ]}
        />
        <TransformerBlockLab />
        <p>
          Per block, the projections and FFN cost about <Tex>{String.raw`12nd^2`}</Tex> multiply-adds and the score and weighted-sum steps cost{" "}
          <Tex>{String.raw`2n^2d`}</Tex>. Self-attention is therefore <Tex>{String.raw`O(n^2\cdot d)`}</Tex> in time and <Tex>{String.raw`O(n^2)`}</Tex>{" "}
          in memory per head, which dominates once n exceeds about 6d. Parameters are about <Tex>{String.raw`12d^2`}</Tex> per block (4d² attention +
          8d² FFN): BERT-base, with d = 768 and 12 blocks, has ~85M in its blocks plus ~24M in embeddings, ≈ 110M total.
        </p>
        <Trap
          title="Self-attention is cheap in sequence length, like an RNN"
          wrong={<p>One pass over n tokens costs O(n), so 10× more tokens means 10× more work.</p>}
          right={<p>Every token scores every other token: n² scores per head. 10× more tokens means 100× more scores (1,000 tokens: 1,000,000 scores; 10,000 tokens: 100,000,000).</p>}
          why="An RNN is O(n) in time but cannot be parallelised; attention is parallel but O(n²) in time and memory per head."
        />
        <CompareTable
          head={["Family", "Attention", "Trained to", "Examples"]}
          rows={[
            ["Encoder-only", "Bidirectional self-attention", "Fill in masked tokens; produce embeddings", "BERT, RoBERTa"],
            ["Decoder-only", "Causal self-attention", "Predict the next token", "GPT, LLaMA, Claude"],
            ["Encoder-decoder", "Bidirectional encoder + causal decoder with cross-attention", "Map an input sequence to an output sequence", "T5, original Transformer, Whisper"],
          ]}
        />
        <Callout kind="tip">
          <p>
            Long contexts are an engineering topic in their own right. FlashAttention computes exact attention in tiles that fit in on-chip memory and
            never materializes the n×n matrix (memory becomes O(n), time stays O(n²d) but runs much faster). Other approaches change the math:
            sliding-window or sparse attention, linear attention, and grouped-query attention (GQA), which shares keys and values across heads to
            shrink the KV cache.
          </p>
        </Callout>
      </Section>

      <Section id="code" title="Attention in code" eyebrow="In practice">
        <CodeBlock
          title="Scaled dot-product and multi-head attention from scratch (PyTorch)"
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
# y = F.scaled_dot_product_attention(q, k, v, is_causal=True)`}
          highlightLines={[8, 12, 13, 14]}
        />
        <CodeBlock
          title="A pre-LN transformer block (as in GPT-style models)"
          code={`class Block(nn.Module):
    def __init__(self, d=512, h=8):
        super().__init__()
        self.ln1, self.ln2 = nn.LayerNorm(d), nn.LayerNorm(d)
        self.attn = MultiHeadAttention(d, h)
        self.ffn = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))

    def forward(self, x):                        # (B, n, d) in, (B, n, d) out
        x = x + self.attn(self.ln1(x), causal=True)
        x = x + self.ffn(self.ln2(x))
        return x`}
          highlightLines={[9, 10]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card: say the answer out loud first.</p>
        <RecallCards
          cards={[
            { front: "Parameters per transformer block?", back: "About 12d²: 4d² for attention (Q, K, V, O) plus 8d² for the feed-forward (d → 4d → d)." },
            { front: "Per-head size d_k, if width d = 512 and h = 8 heads?", back: "d_k = d/h = 512 ÷ 8 = 64. The 8 heads concatenate back to 512." },
            { front: "BERT-base size from the 12d² rule?", back: "d = 768: 12 × 768² ≈ 7.08M per block × 12 blocks ≈ 85M, plus ≈ 23M token embeddings → ≈ 110M." },
            { front: "Why divide scores by √d_k?", back: "q·k has variance d_k (unit-variance entries). Dividing restores variance 1, so softmax is not one-hot and gradients survive." },
            { front: "Why do transformers need positional encodings?", back: "Attention is permutation-equivariant: shuffle the tokens and the outputs shuffle identically. Without positions, 'dog bites man' = 'man bites dog'." },
            { front: "Do 8 heads have 8× the parameters of 1 head?", back: "No. Same 4 × 512² ≈ 1.05M weights: each head is only 64-wide. Heads split the budget, they do not multiply it." },
            { front: "Is self-attention O(n) like an RNN?", back: "No, O(n²) in length: n tokens give n × n scores. 1,000 tokens → 1,000,000 scores; double the length → 4× the cost." },
            { front: "What does the causal mask do?", back: "Adds −∞ above the diagonal before softmax, so those weights are exactly 0 and token i sees only tokens ≤ i." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/attention-by-hand", title: "Attention by hand", why: "The same softmax(QKᵀ/√d)V, worked with tiny numbers you can check." },
            { href: "/deep-learning/transformer-end-to-end", title: "Transformer end to end", why: "Blocks stacked with embeddings and an output head, from tokens to next-word probabilities." },
            { href: "/deep-learning/rnns-lstms", title: "RNNs and LSTMs", why: "The O(n) sequential rival whose long-range memory problem attention solved." },
            { href: "/gen-ai/llm-serving", title: "LLM serving", why: "The O(n²) cost and the KV cache are why long contexts are expensive to serve." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The formula", body: "softmax(QKᵀ/√d_k + M)·V. Scores, scale, mask, row softmax, weighted sum of values." },
            { title: "Why √d_k", body: "q·k has variance d_k for unit-variance entries; scaling keeps softmax unsaturated and gradients alive." },
            { title: "Masks", body: "Causal: −∞ above the diagonal for autoregressive decoders. Padding masks ignore pad tokens." },
            { title: "Multi-head", body: "h heads of size d/h in parallel, concatenated, then W_O. Same parameters as one big head, several patterns." },
            { title: "Positions", body: "Attention is permutation-equivariant. Add sinusoidal or learned encodings, or rotate q/k (RoPE)." },
            { title: "Cost", body: "Block ≈ 12d² params, 12nd² + 2n²d multiply-adds. Attention is O(n²·d) time, O(n²) memory per head." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain queries, keys and values.",
            a: (
              <p>
                Each token is projected three ways. Its query encodes what it is looking for, its key what it offers to others&apos; queries, and its
                value the information it contributes if selected. A token&apos;s output is the average of all values weighted by softmax(query · key /
                √d_k). Separating keys from values lets the model match on one aspect of a token (say, &quot;is an animate noun&quot;) while passing on
                another (its meaning).
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why do transformers need positional encodings?",
            a: (
              <p>
                Self-attention treats its input as a set: permuting the tokens permutes the outputs identically (permutation equivariance), so without
                extra information &quot;dog bites man&quot; and &quot;man bites dog&quot; are indistinguishable. Positional encodings inject order,
                either added to the embeddings (sinusoidal or learned) or applied inside attention (RoPE rotates q and k, ALiBi biases the scores by
                distance).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive why attention scores are divided by √d_k.",
            a: (
              <p>
                Assume the components of q and k are independent with mean 0 and variance 1. Then E[qᵢkᵢ] = 0 and Var(qᵢkᵢ) = 1, so q·k = Σᵢ qᵢkᵢ has mean
                0 and variance d_k. With d_k = 64 the scores have standard deviation 8, and the softmax of numbers spread that widely is nearly one-hot,
                where its Jacobian diag(p) − ppᵀ is close to zero. Dividing by √d_k restores unit variance and keeps gradients flowing.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What does multi-head attention buy you over a single head, and what does it cost?",
            a: (
              <p>
                One softmax gives each token one weighted average, so a single head has to compromise between, say, attending to the previous token and
                to a distant antecedent. h heads of dimension d/h each learn their own pattern in their own subspace, and W_O combines them. The
                parameter count (4d²) and FLOPs are essentially unchanged; the costs are h separate n×n score matrices in memory and smaller per-head
                dimensions.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's the difference between self-attention, causal self-attention and cross-attention?",
            a: (
              <p>
                Self-attention: Q, K and V all come from the same sequence and every position sees every other (encoders such as BERT). Causal
                self-attention adds a mask so position i sees only positions ≤ i, which is what lets decoder-only models train on next-token prediction
                in parallel. Cross-attention takes queries from one sequence (the decoder) and keys and values from another (the encoder output), as in
                translation or speech recognition models.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the time and memory complexity of self-attention, and how do people handle long sequences?",
            a: (
              <p>
                Computing QKᵀ and multiplying by V costs O(n²·d) time, and the score matrix needs O(n²) memory per head; the projections and FFN are
                O(n·d²). Mitigations: FlashAttention (exact, tiled, O(n) memory, much faster), sliding-window or block-sparse attention, linear-attention
                approximations, multi-query or grouped-query attention to shrink the KV cache at inference, and RoPE scaling tricks to extend context.
                State-space models replace attention with a linear-time recurrence.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why do transformers use residual connections and layer norm? What's the difference between pre-LN and post-LN?",
            a: (
              <p>
                Residuals give every block an identity path, so gradients reach early layers undiminished and each block only has to learn a correction.
                Layer norm normalizes each token&apos;s features, keeping activations in a stable range across depth (unlike batch norm it doesn&apos;t
                depend on batch statistics, which suits variable-length sequences). Post-LN, the original, normalizes after adding the residual; it
                needs learning-rate warmup and becomes hard to train when deep. Pre-LN normalizes the sublayer input, x + F(LN(x)), leaving a clean
                residual stream: more stable, and the default in GPT-style models.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Estimate the parameter count of BERT-base (d = 768, 12 layers, vocab 30,522).",
            a: (
              <p>
                Per block: attention 4d² = 2.36M plus FFN 2·d·4d = 8d² = 4.72M, so ≈ 12d² ≈ 7.08M (biases and layer norms add a little). Twelve blocks ≈
                85M. Token embeddings 30,522 × 768 ≈ 23.4M, plus position and segment embeddings ≈ 0.4M. Total ≈ 109–110M, matching the published
                110M.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
