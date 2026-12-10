import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BeamSearchTree, BpeTokenizer, KvCacheLoop, NextTokenSampler } from "./widgets/llms-decoding";

export default function Lesson() {
  return (
    <>
      <Lead>
        A large language model does one thing: given the tokens so far, it outputs a probability distribution over the next token. Everything else, from
        chat to code completion, is how you chop text into tokens and how you pick from that distribution, one token at a time. Both choices change what
        the model appears to say.
      </Lead>

      <Section id="tokens" title="Tokens: the unit of an LLM" eyebrow="Basics">
        <p>
          Models never see characters or words. A tokenizer maps text to integer ids from a fixed vocabulary (32k to 200k entries). Byte-pair encoding (BPE)
          builds that vocabulary greedily: start from single characters (or bytes), repeatedly merge the most frequent adjacent pair, and record the merge
          order. At inference you replay the merges on new text. Step through training below, then type your own words.
        </p>
        <BpeTokenizer />
        <CompareTable
          caption="Tokenization trade-offs"
          head={["Scheme", "Vocabulary", "Sequence length", "Problem"]}
          rows={[
            ["Characters / bytes", "Tiny (256 for bytes)", "Very long", "Attention cost grows quadratically with length; slow to learn word-level structure"],
            ["Whole words", "Huge", "Short", "Out-of-vocabulary words, huge embedding table, rare words barely trained"],
            ["Subwords (BPE, WordPiece, Unigram)", "30k to 200k", "Medium", "Odd splits for numbers, rare languages and typos; token counts differ by language"],
            ["Byte-level BPE", "Base 256 plus merges", "Medium", "No unknown token ever, but non-English text can cost many more tokens"],
          ]}
        />
        <Callout kind="pitfall" title="Tokens are not words">
          Costs, context limits and latency are all measured in tokens. A rare word, a number or a non-English sentence can take several times more tokens than
          its character count suggests, and models struggle with letter-level tasks (counting letters, reversing words) partly because they never see letters.
        </Callout>
      </Section>

      <Section id="objective" title="Next-token prediction and the loss" eyebrow="Training">
        <p>
          A decoder-only (causal) language model factorizes the probability of a sequence with the chain rule, and a causal mask ensures position t only
          attends to positions before it. Training is plain cross-entropy: at every position, maximize the log probability of the token that actually came
          next. One forward pass therefore gives a training signal at every position at once (teacher forcing).
        </p>
        <Formula
          tex={String.raw`p(x_1,\dots,x_T)=\prod_{t=1}^{T} p(x_t\mid x_{<t}),\qquad \mathcal{L}=-\frac1T\sum_{t=1}^{T}\log p_\theta(x_t\mid x_{<t})`}
          label="Causal language-model loss"
          where={[
            [String.raw`x_{<t}`, "all tokens before position t"],
            [String.raw`p_\theta`, "softmax over the vocabulary of the model output logits"],
          ]}
        />
        <p>
          Perplexity is <Tex>{String.raw`\exp(\mathcal{L})`}</Tex>: the effective number of equally likely tokens the model is choosing between. A model that
          is uniform over a 50,000-token vocabulary has perplexity 50,000; a good model on in-domain text has a single-digit perplexity. Compare perplexities
          only across models that share a tokenizer, since the per-token loss depends on how text was split.
        </p>
        <QuickCheck
          question="Why can a causal LM compute the loss for all positions of a training sequence in a single forward pass?"
          options={[
            "Because the targets are the inputs shifted by one and the causal mask hides future tokens from each position",
            "Because it samples every position independently at random",
            "Because it uses beam search during training",
            "Because the loss only counts the last token",
          ]}
          answer={0}
          explanation="The target at position t is token t+1, which is already in the sequence. The causal mask means position t cannot peek at it, so every position gives a valid prediction problem simultaneously."
        />
      </Section>

      <Section id="decoding" title="Decoding: from distribution to text" eyebrow="Sampling">
        <p>
          The model outputs logits <Tex>{String.raw`z`}</Tex>. Temperature rescales them before the softmax, so it controls how peaked the distribution is, and
          truncation methods then discard the unlikely tail so a one-in-a-thousand token cannot derail a sentence.
        </p>
        <Formula
          tex={String.raw`p_i=\frac{\exp(z_i/T)}{\sum_j \exp(z_j/T)}`}
          label="Softmax with temperature"
          where={[
            [String.raw`T<1`, "sharper: probability piles onto the top token"],
            [String.raw`T>1`, "flatter: tail tokens become more likely"],
            [String.raw`T\to 0`, "argmax: greedy decoding"],
          ]}
        />
        <p>
          Play with the knobs. Watch the entropy readout: temperature changes it continuously, while top-k and top-p remove tokens outright and renormalize what
          is left. Draw 200 samples and compare the orange frequencies with the blue targets.
        </p>
        <NextTokenSampler />
        <CompareTable
          caption="Decoding strategies"
          head={["Strategy", "What it does", "Strength", "Weakness"]}
          rows={[
            ["Greedy", "Always take the argmax", "Deterministic, fast", "Repetitive loops; can miss higher-probability sequences"],
            ["Beam search", "Keep the B best partial sequences", "Good for translation and summarization", "Bland, repetitive text; needs length normalization; B times the compute"],
            ["Temperature", "Rescale logits by 1/T", "Single intuitive knob", "Does not remove the tail by itself"],
            ["Top-k", "Keep the k most likely tokens", "Cuts the junk tail", "Fixed k is too many when the model is sure, too few when it is unsure"],
            ["Top-p (nucleus)", "Keep the smallest set with mass at least p", "Adapts to the shape of the distribution", "Needs a sensible p; interacts with temperature"],
          ]}
        />
        <Callout kind="intuition" title="Why temperature 0 is only approximately greedy">
          As <Tex>{String.raw`T\to0`}</Tex> the softmax collapses onto the largest logit, which is exactly greedy decoding. APIs that let you set 0 simply switch to
          argmax, because dividing by zero is undefined (Hugging Face rejects temperature=0 with do_sample=True). In practice outputs can still vary between runs:
          near-ties between logits, non-associative floating-point sums on GPUs, batching effects and mixture-of-experts routing all perturb the last digits, and
          an argmax flips on a near-tie.
        </Callout>
        <SubHeading>Repetition penalty</SubHeading>
        <p>
          Greedy and low-temperature decoding love loops. A repetition penalty rescales the logit of every token that already appeared, making it less likely:
        </p>
        <Formula
          tex={String.raw`z_i' = \begin{cases} z_i/\theta & z_i>0 \\ z_i\cdot\theta & z_i\le 0\end{cases}\qquad \theta>1`}
          label="Repetition penalty (CTRL, as in Hugging Face)"
        />
        <p>
          Dividing a negative logit would raise it, which is why the sign-aware form is used. Values around 1.05 to 1.3 are typical; too high and the model avoids
          words it genuinely needs (names, punctuation). Frequency and presence penalties in some APIs are the additive cousins of the same idea.
        </p>
      </Section>

      <Section id="beam" title="Greedy is not optimal: beam search" eyebrow="Search">
        <p>
          Picking the best token at every step does not maximize the probability of the whole sequence, since a locally worse first token can lead to a much
          better continuation. Beam search keeps the B best partial sequences by total log-probability at every step. Move the beam width and watch which branches
          survive.
        </p>
        <BeamSearchTree />
        <Callout kind="note" title="The catch">
          Highest probability is not the same as best text. Beam search favors short, generic, repetitive outputs, and it is biased toward short sequences because
          every extra token multiplies in a factor below 1, so implementations divide the log-probability by a length penalty. Open-ended generation (chat, stories)
          usually uses sampling instead; beam search remains common for translation and speech recognition.
        </Callout>
      </Section>

      <Section id="kv-cache" title="Why generation is fast: the KV cache" eyebrow="Systems">
        <p>
          Generation is autoregressive: each new token is appended and the model runs again. Naively every step reprocesses the entire sequence. But in a causal
          model the keys and values of earlier positions never change, so they can be stored. Each step then computes only the new token (its query attends to the
          cached keys and values), and the prompt is processed once up front (the prefill). Only keys and values are cached, never queries, because a past query is
          never used again.
        </p>
        <KvCacheLoop />
        <QuickCheck
          question="With a KV cache, what grows with sequence length and becomes the main serving bottleneck?"
          options={[
            "The number of model parameters",
            "The memory for stored keys and values, per sequence and per layer",
            "The vocabulary size",
            "The temperature",
          ]}
          answer={1}
          explanation="Cache memory grows linearly with context length and batch size. Decoding each token then mostly streams weights and cache from memory, so it is memory-bandwidth bound. Techniques like grouped-query attention and cache quantization shrink it."
        />
      </Section>

      <Section id="code" title="In code" eyebrow="Practice">
        <CodeBlock
          lang="python"
          title="Hugging Face generate()"
          code={`from transformers import AutoTokenizer, AutoModelForCausalLM

tok = AutoTokenizer.from_pretrained("meta-llama/Llama-3.2-1B")
model = AutoModelForCausalLM.from_pretrained("meta-llama/Llama-3.2-1B")
inputs = tok("Once upon a time, there was a", return_tensors="pt")

# Sampling: temperature, then top-k, then top-p
out = model.generate(
    **inputs,
    max_new_tokens=40,
    do_sample=True,
    temperature=0.8,
    top_k=50,
    top_p=0.9,
    repetition_penalty=1.1,
)
print(tok.decode(out[0], skip_special_tokens=True))

# Greedy:  do_sample=False
# Beam:    do_sample=False, num_beams=4, length_penalty=1.0, early_stopping=True`}
        />
        <Callout kind="tip" title="Defaults to remember">
          Without do_sample=True, generate() is greedy and silently ignores temperature, top_k and top_p. When sampling is on and you do not set top_k, the
          library default is 50. For deterministic evaluation use greedy (or a fixed seed); for creative tasks start near T 0.7 to 1.0 with top_p 0.9 to 0.95.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Token = unit", body: "BPE merges frequent pairs; cost, context and latency are counted in tokens, not words." },
            { title: "Loss", body: "Cross-entropy of the next token at every position, computed in parallel with a causal mask. Perplexity = exp(loss)." },
            { title: "Temperature", body: "Divide logits by T before softmax. T below 1 sharpens, above 1 flattens, T approaching 0 is greedy." },
            { title: "Truncation", body: "Top-k keeps a fixed count; top-p keeps the smallest set reaching mass p; both renormalize afterward." },
            { title: "Search and cache", body: "Greedy can miss the best sequence, beam search keeps B candidates. The KV cache makes each step O(1) new tokens at the price of memory." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does temperature do, and what happens at T = 0 and at very large T?",
            a: "It divides the logits before the softmax. Low T sharpens the distribution toward the top token; T approaching 0 is argmax (greedy). Very large T flattens the distribution toward uniform over the vocabulary, producing noise. It changes the distribution shape but never the ranking of tokens.",
          },
          {
            level: "Easy",
            q: "Top-k versus top-p: when would you prefer top-p?",
            a: "Top-k keeps a fixed number of tokens regardless of how confident the model is. Top-p keeps the smallest set whose probability mass reaches p, so it keeps only one or two tokens when the model is sure and many when the distribution is flat. That adaptivity is why nucleus sampling is usually preferred.",
          },
          {
            level: "Medium",
            q: "Why can greedy decoding give a lower-probability sequence than beam search?",
            a: "Greedy maximizes each conditional probability separately, but the sequence probability is the product. A slightly less likely first token can lead to a very confident continuation. Beam search keeps several prefixes alive and compares full-path scores. It is still a heuristic and not guaranteed optimal.",
          },
          {
            level: "Medium",
            q: "Explain the KV cache. What is cached, what is not, and what is the cost?",
            a: "In each attention layer the keys and values of past tokens are stored, so a new step only computes projections for the new token and attends to the cache. Queries are not cached because they are used once. Compute per step drops from reprocessing the whole sequence to one token, but memory grows linearly with context, batch and layers (2 x layers x kv_heads x head_dim x bytes per token), so serving becomes memory-bound. Multi-query and grouped-query attention reduce the cache.",
          },
          {
            level: "Medium",
            q: "A model generates the same sentence over and over. List fixes.",
            a: "Add a repetition (or frequency/presence) penalty, raise temperature a little, use top-p or top-k sampling instead of greedy or beam, or set no_repeat_ngram_size. At training time, better data deduplication and longer context help. Excessive penalty hurts because legitimate words must repeat.",
          },
          {
            level: "Hard",
            q: "Why do models handle a long word poorly at the letter level, and why does tokenization influence arithmetic?",
            a: "The model sees subword ids, not letters, so letter structure is only learned indirectly through token co-occurrence. Numbers are split inconsistently by BPE (for example 1234 might be 12 and 34, 1 and 234), so digits do not align across numbers and arithmetic algorithms are harder to learn. Models with digit-level or fixed-width numeric tokenization do noticeably better on arithmetic.",
          },
        ]}
      />
    </>
  );
}
