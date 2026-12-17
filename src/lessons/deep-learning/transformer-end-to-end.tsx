import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { KvCacheLoop, ParamMemory, PipelineStepper, ResidualStream, TrainVsGenerate } from "./widgets/transformer-end-to-end";

function StreamPicture() {
  return (
    <svg viewBox="0 0 260 230" className="h-auto w-full max-w-sm" role="img" aria-label="A stream of vectors flows upward through two blocks, each adding an arrow, and ends in a bar chart of next-word probabilities">
      <rect x="0" y="0" width="260" height="230" fill="none" />
      <text x="20" y="220" fontSize="11" fill="#52525b">tokens</text>
      <line x1="60" y1="205" x2="60" y2="20" stroke="#2563eb" strokeWidth="5" />
      <polygon points="60,10 53,24 67,24" fill="#2563eb" />
      <text x="70" y="20" fontSize="10" fill="#2563eb">stream</text>
      <rect x="90" y="150" width="70" height="30" rx="6" fill="#fff7ed" stroke="#f97316" />
      <text x="125" y="169" fontSize="11" textAnchor="middle" fill="#9a3412">block 1</text>
      <line x1="90" y1="165" x2="64" y2="165" stroke="#f97316" strokeWidth="2.5" />
      <text x="172" y="169" fontSize="10" fill="#52525b">adds a little</text>
      <rect x="90" y="95" width="70" height="30" rx="6" fill="#fff7ed" stroke="#f97316" />
      <text x="125" y="114" fontSize="11" textAnchor="middle" fill="#9a3412">block 2</text>
      <line x1="90" y1="110" x2="64" y2="110" stroke="#f97316" strokeWidth="2.5" />
      <text x="172" y="114" fontSize="10" fill="#52525b">adds a little</text>
      <line x1="60" y1="60" x2="150" y2="60" stroke="#a1a1aa" strokeDasharray="3 3" />
      <text x="160" y="40" fontSize="10" fill="#52525b">next word?</text>
      <rect x="160" y="50" width="12" height="14" fill="#bfdbfe" />
      <rect x="176" y="30" width="12" height="34" fill="#2563eb" />
      <rect x="192" y="54" width="12" height="10" fill="#bfdbfe" />
      <rect x="208" y="58" width="12" height="6" fill="#bfdbfe" />
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        You have met attention, embeddings and decoding one at a time. Now we put every piece in one machine and follow a single prompt, &quot;The cat sat on the&quot;, from text to the next word. We will say the shape of the data at every stage and see why generation can reuse its work with a KV cache.
      </Lead>

      <BigIdea
        hook="An LLM is a next-word machine: a stream of vectors flows up through blocks, each block adds a little, and the last vector is turned into probabilities for the next token."
        because="Nothing is ever replaced, only added to. That is why 100 blocks can be stacked and still train: the original information keeps flowing along the stream."
        mnemonic="Embed, Add, Add, Add, Unembed: lookup the words, let every block ADD to the stream, then score the vocabulary."
      >
        <StreamPicture />
      </BigIdea>

      <Section id="pipeline" title="One prompt, from text to the next token" eyebrow="The pipeline">
        <p>
          We use a <b>decoder-only transformer</b>, the design behind GPT, Llama and Claude-style chat models. &quot;Decoder-only&quot; means one stack of blocks that reads tokens and predicts the next one. Its input is a list of tokens; its output is a score for every word in the vocabulary.
        </p>
        <p>
          Below is a real, tiny model that we define in code: <b>12 words, d_model = 4, 2 blocks</b>, one attention head, fixed seeded weights. Every number you see is an actual computation. It is a toy: real models use d of 768 to 8,192, dozens of blocks, many heads and 30,000 to 200,000 words. The data flow is exactly the same.
        </p>
        <Callout kind="definition" title="Three letters to know">
          <b>n</b> = number of tokens in the context (here 5). <b>d</b> = d_model, the width of every vector (here 4). <b>V</b> = vocabulary size (here 12). Every shape in this lesson is built from these three.
        </Callout>
        <QuickCheck
          kind="predict"
          question="One forward pass over the prompt runs all 5 positions through every block. How many NEW tokens does it produce?"
          options={["5, one for each position", "1, the next token after the last position", "As many as the answer needs, until the model is done"]}
          answer={1}
          explanation="One. Every position gets a score vector, but only the last position's scores are used. The earlier positions would predict words that are already in the prompt. Step through the figure below and watch the blue row."
        />
        <PipelineStepper />
        <p>The same journey as a table. Keep this in your head; it is what interviewers want you to say aloud.</p>
        <CompareTable
          head={["Stage", "Shape", "What happens"]}
          rows={[
            ["Token IDs", "(n,)", "text becomes integers"],
            ["Embedding lookup + position", "(n, d)", "each ID picks a row of a table; add a position vector"],
            ["Block, repeated L times", "(n, d)", "attention mixes positions, feed-forward transforms each one; shape never changes"],
            ["Final layer norm", "(n, d)", "rescale each position's vector"],
            ["Unembedding", "(n, V)", "multiply by a (d, V) matrix: one logit per word per position"],
            ["Softmax on the last row", "(V,)", "probabilities for the next token"],
          ]}
        />
        <Callout kind="note" title="Batches add one more axis">
          In practice many prompts run together, so every shape gets a leading batch size B: (B, n, d) and (B, n, V). We leave it out to keep the picture clear.
        </Callout>
      </Section>

      <Section id="residual" title="Inside a block: the residual stream" eyebrow="The core">
        <p>
          Think of the (n, d) matrix as <b>n parallel highways</b>, one per token, each carrying a d-sized vector. This is the <b>residual stream</b>. A block does not rewrite the stream. It <i>reads</i> it, computes something, and <i>adds</i> the result back. A block has two sub-layers:
        </p>
        <StepsList
          items={[
            { title: "Attention (between positions)", body: "Each position looks at the earlier positions (and itself), takes a weighted mix of their value vectors, and adds that mix to its own stream. This is the only place where positions talk to each other." },
            { title: "Feed-forward network, FFN (within one position)", body: "A small two-layer network applied to each position separately: expand from d to 4d, apply a non-linearity, shrink back to d. It adds its output to the stream. It never looks at other positions." },
          ]}
        />
        <Formula
          tex={String.raw`x \leftarrow x + \mathrm{Attn}\big(\mathrm{LN}(x)\big), \qquad x \leftarrow x + \mathrm{FFN}\big(\mathrm{LN}(x)\big)`}
          label="One pre-LN block"
          where={[
            ["x", "the stream, shape (n, d)"],
            [String.raw`\mathrm{LN}`, "layer norm: rescale each position's vector to mean 0 and spread 1"],
            [String.raw`+`, "the residual connection: add, never replace"],
          ]}
        />
        <p>
          The layer norm sits <i>before</i> each sub-layer (&quot;pre-LN&quot;) and the stream itself stays un-normalised. That is why a final layer norm is needed at the very top. Because the stream is only added to, gradients can travel straight down it during training, which is what lets deep stacks learn.
        </p>
        <p>
          Attention itself is the formula you already know, with a causal mask <Tex>M</Tex> that sets future positions to minus infinity:
        </p>
        <Formula tex={String.raw`\mathrm{Attn}(Q,K,V)=\mathrm{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}+M\right)V`} />
        <ResidualStream />
        <Callout kind="intuition" title="Where does the model keep its knowledge?">
          Attention is a routing step: it decides which earlier tokens are relevant. The FFN holds most of the parameters (about two thirds of every block) and is thought of as where facts and patterns are stored. Routing plus storage, repeated block after block.
        </Callout>
      </Section>

      <Section id="training-vs-generation" title="Why training is parallel and generation is not" eyebrow="Training vs generation">
        <p>
          Because of the causal mask, position i sees only positions 0 to i. So one pass over the training sentence &quot;The cat sat on the mat&quot; makes <b>every position predict its own next word at the same time</b>: &quot;The&quot; predicts &quot;cat&quot;, &quot;cat&quot; predicts &quot;sat&quot;, and so on. The answers are known (they are the next words of the text), so the loss is computed on all positions at once. Training is parallel across the text.
        </p>
        <p>
          In generation the next words are <b>not known yet</b>. Token t+1 can only be chosen after token t is chosen, so the loop is sequential: one forward pass, one new token.
        </p>
        <TrainVsGenerate />
        <Trap
          title="The model writes the whole answer at once"
          wrong="A reply of 200 words comes out of one forward pass."
          right="A reply of 200 tokens needs about 200 forward passes, one per token, each appending its token to the context."
          why="Each pass ends in one probability distribution over the vocabulary. Picking a token from it is the only output."
        />
      </Section>

      <Section id="kv-cache" title="Generation and the KV cache" eyebrow="Speed">
        <p>
          Generation is a loop: run the model, pick a token, append it, run again. Look at what attention needs for the newest token: its own query, plus the <b>keys and values of every earlier token</b>. Those earlier keys and values were already computed on the previous step, and by the causal mask they cannot change (an old token never sees later tokens). So we <b>store them</b>. That store is the <b>KV cache</b>.
        </p>
        <p>
          Without a cache, step t recomputes K and V for all t tokens again. With a cache, it computes Q, K, V only for the one new token, appends the new K and V to the cache, and reads the rest.
        </p>
        <QuickCheck
          kind="predict"
          question="Does a KV cache make the FIRST generated token faster?"
          options={["Yes, everything gets faster", "No: the whole prompt must still be processed once (the prefill); the savings begin from the second token", "Only for very long prompts"]}
          answer={1}
          explanation="At the first step there is nothing to reuse yet. The prompt runs through the model once (prefill), filling the cache. From then on each step handles a single token. Step through the figure and compare the two totals."
        />
        <KvCacheLoop />
        <p>
          Counting position passes (each one makes a K and a V in every layer): after s steps with an n0-token prompt, no cache costs about <Tex>{String.raw`s\,n_0 + s(s-1)/2`}</Tex> passes, which grows like s². The cache costs <Tex>{String.raw`n_0 + s - 1`}</Tex>, which grows like s. In the figure, 8 steps cost 68 passes without a cache and 12 with one, and both give exactly the same logits.
        </p>
        <Callout kind="pitfall" title="A cache is not free">
          It trades compute for memory. Every token in the context keeps its K and V in every layer, so the cache grows by the same amount with every token, for every user, until the conversation ends. Serving systems spend much of their effort on this memory (see the serving lesson). Attention still reads the whole cache at every step, so each step gets a little slower as the context grows.
        </Callout>
        <Trap
          title="The model remembers our conversation in its weights"
          wrong="After I tell it my name, the weights have learned it, so it will know me tomorrow."
          right="The weights do not change at inference. The name is only in the context (and its KV cache). A new chat starts with an empty context, so it is gone."
          why="Learning needs a training step (a gradient update). Generation only runs forward passes. Anything that looks like memory is the context window being fed back in."
        />
        <CodeBlock
          lang="python"
          title="Generation loop with a KV cache (PyTorch-style pseudo-code, not run)"
          code={`@torch.no_grad()
def generate(model, prompt_ids, max_new_tokens):
    caches = [KVCache() for _ in model.blocks]   # one K/V store per block
    ids = prompt_ids                             # (1, n)
    x, start = ids, 0                            # prefill: feed the whole prompt once

    for _ in range(max_new_tokens):
        pos = torch.arange(start, start + x.shape[1])
        h = model.tok_emb(x) + model.pos_emb(pos)          # (1, m, d), m = n at first, then 1
        for block, kv in zip(model.blocks, caches):
            h = h + block.attn(block.ln1(h), kv)           # appends new K,V to kv, attends over all of kv
            h = h + block.ffn(block.ln2(h))                # same shape: (1, m, d)
        logits = model.unembed(model.ln_f(h[:, -1]))       # (1, V): last position only
        next_id = sample(logits)                           # greedy, top-k, top-p ...
        ids = torch.cat([ids, next_id[:, None]], dim=1)
        start += x.shape[1]
        x = next_id[:, None]                               # the next pass feeds ONE token
        if next_id.item() == model.eos_id:
            break
    return ids`}
          highlightLines={[10, 11, 13, 17]}
        />
      </Section>

      <Section id="size" title="How big is it? Parameters and memory" eyebrow="Numbers">
        <p>
          Where do a model&apos;s billions of parameters sit? Per block, attention has four d×d matrices (queries, keys, values, output): <Tex>{String.raw`4d^2`}</Tex>. The FFN expands d to 4d and back: <Tex>{String.raw`2\cdot d\cdot 4d = 8d^2`}</Tex>. So a block holds about <Tex>{String.raw`12d^2`}</Tex> parameters, and the embedding table adds <Tex>{String.raw`V\cdot d`}</Tex>.
        </p>
        <Formula
          tex={String.raw`\text{params} \approx 12\,L\,d^{2} + V\,d`}
          label="Parameter count (rough)"
          where={[
            ["L", "number of blocks"],
            ["d", "d_model, width of the stream"],
            ["V", "vocabulary size"],
          ]}
        >
          An approximation: it ignores biases, layer norms and the position table, and it assumes an FFN of width 4d and full multi-head attention. Real models differ a little (for example Llama-style models use a different FFN and share keys and values between heads).
        </Formula>
        <Formula tex={String.raw`\text{KV cache} = 2 \times L \times d \times \text{context} \times 2\ \text{bytes}`} label="KV cache per sequence (fp16)">
          The first 2 is one K and one V; the last 2 is 2 bytes per number in fp16. This is for full multi-head attention; grouped-query attention shrinks it.
        </Formula>
        <ParamMemory />
        <p>
          Check the presets. GPT-2 small (d = 768, L = 12, V = 50,257) gives about 124 million parameters. A 7B-class model (d = 4,096, L = 32, V = 32,000) gives about 6.6 billion, which is why it is called &quot;7B class&quot;. At 2 bytes each, those weights need about 0.25 GB and 13 GB. Now slide the context length: the 7B-class model&apos;s KV cache is about 2.1 GB per conversation at 4,096 tokens and about 17 GB at 32,768. That is why long contexts and many users make memory, not arithmetic, the limit.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer aloud, then check yourself.</p>
        <RecallCards
          cards={[
            { front: "How many parameters does a GPT-style model have, roughly?", back: "About 12·L·d² + V·d. Each block has ≈12d² (4d² attention + 8d² feed-forward). The embedding table adds V·d." },
            { front: "KV cache size for one sequence?", back: "2 × L × d × context × 2 bytes (K and V, fp16). Example: L 32, d 4096, 4,096 tokens → about 2.1 GB." },
            { front: "What are the shapes from token IDs to next-token scores?", back: "IDs (n) → embeddings (n, d) → every block (n, d) → logits (n, V). Only the last row of logits picks the next token." },
            { front: "Why are only the LAST position's logits used when generating?", back: "The other positions predict words that are already in the prompt. Only the last position predicts something new." },
            { front: "Why can a KV cache reuse old keys and values?", back: "The causal mask means an old token never sees later tokens, so its K and V never change. Compute once, reuse every step." },
            { front: "Does the model write the whole answer at once?", back: "No. One forward pass gives one token. Append it, run again, repeat until a stop token." },
            { front: "Does the model remember our chat in its weights?", back: "No. Weights do not change at inference. The chat lives in the context and its KV cache; a new chat starts empty." },
            { front: "GPT-2 small: d 768, L 12, V 50,257. Parameters?", back: "12·12·768² ≈ 84.9M, plus 50,257·768 ≈ 38.6M. Total ≈ 123.5M, about the real 124M." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/attention-by-hand", title: "Attention by hand", why: "The attention step inside every block, worked with small numbers." },
            { href: "/deep-learning/attention-transformers", title: "Attention & transformers", why: "Queries, keys, values and multi-head attention, the part that moves information between positions." },
            { href: "/deep-learning/llms-decoding", title: "LLMs: tokens, temperature & sampling", why: "What happens to the final probabilities: greedy, top-k, top-p." },
            { href: "/gen-ai/tokenization", title: "Tokenization", why: "How text becomes the token IDs this lesson starts from." },
            { href: "/gen-ai/llm-serving", title: "LLM serving", why: "KV cache memory, batching and the prefill/decode split in production." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Pipeline", body: "text → token IDs (n) → embeddings + position (n, d) → L blocks (n, d) → final LN → unembedding (n, V) → softmax on the LAST row → pick one token." },
            { title: "Residual stream", body: "x = x + Attn(LN(x)); x = x + FFN(LN(x)). Attention mixes positions; the FFN works on each position alone. Blocks add, never replace." },
            { title: "Training vs generation", body: "Causal mask: position i sees only 0..i. Training predicts all positions in parallel; generation is one token per pass, so it is sequential." },
            { title: "KV cache", body: "Store each token's K and V per layer. Prefill the prompt once, then each step computes one token. Compute drops from ~t² to ~t, memory grows linearly with context." },
            { title: "Size", body: "Parameters ≈ 12·L·d² + V·d (FFN is two thirds of each block). Weights ≈ 2 bytes each in fp16. KV cache = 2·L·d·context·2 bytes per sequence." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Walk through a forward pass of a decoder-only transformer, giving the tensor shape at each stage.",
            a: "Text is tokenized into IDs, shape (n,). Each ID picks a row of the embedding table (V, d), giving (n, d); a position vector is added, still (n, d). Then L blocks, each taking and returning (n, d): attention mixes information between positions and the feed-forward layer transforms each position, both added to the residual stream. A final layer norm keeps (n, d). The unembedding, a (d, V) matrix, gives logits (n, V). Softmax on the last row gives a (V,) distribution, and one token is chosen. With a batch there is a leading B on every shape.",
          },
          {
            level: "Medium",
            q: "Why do modern transformers put layer norm before each sub-layer (pre-LN)?",
            a: "With pre-LN the residual path from the top of the network to the bottom has no normalisation or non-linearity on it, so gradients flow straight through it. Training of deep stacks is then more stable and needs less careful learning-rate warm-up than the original post-LN design, which normalised after the addition. The cost is that the stream is not normalised, so one extra layer norm is needed before the unembedding.",
          },
          {
            level: "Medium",
            q: "What does the feed-forward layer do, and where are most of a transformer's parameters?",
            a: "It is a small MLP applied to each position independently: d → 4d, a non-linearity (GELU or similar), then 4d → d. It adds non-linear processing and is thought to store much of the model's factual knowledge. Per block, attention has 4d² parameters and the FFN has 8d², so the FFN holds two thirds of each block. Adding the V·d embedding table gives the rule of thumb of about 12·L·d² + V·d. For GPT-2 small that gives about 123.5M, near the real 124M.",
          },
          {
            level: "Medium",
            q: "At generation time, why do we only use the last position's logits?",
            a: "Every position produces logits, but position i predicts token i+1, and for all but the last position that token is already in the prompt. Only the last position predicts something new. Implementations therefore slice h[:, -1] before the unembedding, which also saves computing an (n, V) matrix. During training, by contrast, all positions' logits are used, each compared with its known next token.",
          },
          {
            level: "Hard",
            q: "Give the KV cache memory formula and explain why it grows, and what it means for serving.",
            a: "Per sequence, KV cache = 2 × L × d × context × bytes per number (2 for fp16), where the 2 counts K and V, and it assumes full multi-head attention. For L = 32, d = 4,096 that is 524,288 bytes per token, about 2.1 GB at 4,096 tokens and about 17 GB at 32,768. It grows linearly because every new token adds one K and one V vector in every layer, and old ones cannot be dropped without losing context. In serving, the cache is per user and can exceed the weights, so it limits batch size and context length. Common fixes are grouped-query attention, quantised caches, paged cache memory and sliding windows.",
          },
          {
            level: "Hard",
            q: "Why is generation sequential while training is parallel, and what is the prefill?",
            a: "In training the whole text is known, so with a causal mask one pass computes all positions and all next-token predictions together. In generation token t+1 depends on the sampled token t, so passes must happen one after another. The prompt is the exception: its tokens are all known, so it is processed in parallel in one pass, the prefill, which fills the KV cache and is limited by compute. The decode steps afterwards handle one token each and are usually limited by memory bandwidth, because every step reads all the weights and the whole cache. That is why time to first token and time per token are measured separately.",
          },
        ]}
      />
    </>
  );
}
