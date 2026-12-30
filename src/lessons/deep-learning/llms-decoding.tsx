import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BeamSearchTree, BpeTokenizer, KvCacheLoop, NextTokenSampler } from "./widgets/llms-decoding";

/** Three next words after “I drink hot ...” and their chances. 1% = 1.5 px of height. */
function NextWordPicture() {
  // [left edge, top, height, word, chance]
  const bars = [
    [30, 40, 100, "tea", "66.5%"],
    [105, 103, 37, "coffee", "24.5%"],
    [180, 126, 14, "soup", "9.0%"],
  ] as const;
  return (
    <svg
      viewBox="0 0 250 165"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three bars for the next word after I drink hot: tea 66.5 percent, coffee 24.5 percent, soup 9 percent"
    >
      <text x={125} y={14} fontSize={12} textAnchor="middle" fill="#18181b">
        I drink hot ...
      </text>
      <line x1={15} y1={140} x2={235} y2={140} stroke="#a1a1aa" strokeWidth={1.5} />
      {bars.map(([x, y, h, word, chance]) => (
        <g key={word}>
          <rect x={x} y={y} width={40} height={h} fill="#4f46e5" />
          <text x={x + 20} y={y - 5} fontSize={11} textAnchor="middle" fill="#18181b">
            {chance}
          </text>
          <text x={x + 20} y={156} fontSize={11} textAnchor="middle" fill="#52525b">
            {word}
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
          You type “I drink hot” on your phone, and the keyboard suggests the next word. Tea? Coffee? Soup? It gives each word a chance, and then one
          word gets picked.
        </p>
        <p>
          A large language model (LLM), the program behind chatbots, does the same with far more choices. How it picks changes what it seems to say.
        </p>
      </Lead>

      <BigIdea
        hook="A language model gives every possible next piece of text a chance. Pick one, add it to the text, and ask again."
        because="A whole answer is only many small picks in a row."
      >
        <NextWordPicture />
      </BigIdea>

      <Section id="by-hand" title="Three words, several ways to pick" eyebrow="Start here">
        <p>
          A tiny model reads “I drink hot ...” and knows only three words. It gives each word a score: <strong>tea 2, coffee 1, soup 0</strong>. A
          higher score means a better fit.
        </p>
        <p>
          Scores are not chances yet. To get chances, take e^score for each word (e is about 2.718). That gives 7.39, 2.72 and 1, which add up to
          11.11. Divide each by 11.11: <strong>tea 66.5%, coffee 24.5%, soup 9.0%</strong>.
        </p>
        <p>Now pick a word. There are two basic ways:</p>
        <ul>
          <li>
            <strong>Take the top word.</strong> You get “tea” every single time.
          </li>
          <li>
            <strong>Draw by chance</strong>, like a lucky draw with more tickets for tea. You get “tea” about two times in three.
          </li>
        </ul>
        <p>
          There is also a dial called <strong>temperature</strong>. You divide every score by it before making the chances.
        </p>
        <QuickCheck
          kind="predict"
          question="You set the temperature to 2, so the scores become 1, 0.5 and 0. What happens to tea's 66.5%?"
          options={[
            "It doubles the lead: tea goes far above 66.5%",
            "It halves, to about 33%",
            "It falls to about 51%, and tea is still first",
            "It falls so far that coffee overtakes tea",
          ]}
          answer={2}
          explanation="About 51%. Smaller scores sit closer together, so the chances become more even. The order of the words stays the same."
        />
        <CompareTable
          head={["Word", "Score", "T = 0.5", "T = 1", "T = 2"]}
          rows={[
            ["tea", "2", "86.7%", "66.5%", "50.6%"],
            ["coffee", "1", "11.7%", "24.5%", "30.7%"],
            ["soup", "0", "1.6%", "9.0%", "18.6%"],
          ]}
          caption="T is the temperature. T = 1 changes nothing. Below 1 the favourite gets bolder, above 1 the chances even out. Rounded, so a column may not add to exactly 100%."
        />
        <p>
          A silly word like “soup” can still win a draw. So we often cut off the unlikely words first, then <strong>rescale</strong>: divide what is
          left by its total, so that it adds up to 100% again. Two ways to cut:
        </p>
        <ul>
          <li>
            <strong>Keep the best 2.</strong> Tea and coffee total 91.0%. After rescaling: tea 73.1%, coffee 26.9%.
          </li>
          <li>
            <strong>Keep the smallest set of top words that reaches 90%.</strong> Tea alone is 66.5%, too little. Tea plus coffee is 91.0%, so keep
            those two. Here the answer is the same as before.
          </li>
        </ul>
        <p>
          The two cuts differ when the chances change. At T = 2, tea plus coffee is only about 81%, so the 90% rule keeps all three words. “Keep the best
          2” still keeps two.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A word, or a piece of a word", "token", "x"],
            ["The list of all tokens the model knows", "vocabulary", "V"],
            ["The scores 2, 1, 0", "logits", "z"],
            ["Turning scores into chances", "softmax", "p"],
            ["Always taking the top word", "greedy decoding", ""],
            ["Drawing by chance", "sampling", ""],
            ["The dial that divides the scores", "temperature", "T"],
            ["Keep the best 2", "top-k", "k = 2"],
            ["Smallest set that reaches 90%", "top-p, or nucleus sampling", "p = 0.9"],
          ]}
        />
        <CodeBlock
          lang="python"
          title="The three words in plain Python"
          code={`import math, random

words = ["tea", "coffee", "soup"]
scores = [2.0, 1.0, 0.0]                 # the logits

def chances(scores, T=1.0):              # softmax with temperature
    e = [math.exp(s / T) for s in scores]
    return [x / sum(e) for x in e]

def rescale(p, keep):                    # keep the first few words only
    total = sum(p[:keep])
    return [x / total if i < keep else 0.0 for i, x in enumerate(p)]

def show(label, p):
    print(f"{label:11}", "  ".join(f"{w} {100 * x:.1f}%" for w, x in zip(words, p)))

for T in [0.5, 1, 2]:
    show(f"T = {T}", chances(scores, T))

p = chances(scores)                      # already sorted, biggest first
show("top-k = 2", rescale(p, 2))
total, keep = 0.0, 0
while total < 0.9:                       # top-p = 0.9
    total += p[keep]
    keep += 1
show("top-p = 0.9", rescale(p, keep))

print("greedy:", words[p.index(max(p))])
random.seed(0)
draws = random.choices(words, weights=p, k=1000)
print("tea drawn", draws.count("tea"), "times in 1000")`}
          output={`T = 0.5     tea 86.7%  coffee 11.7%  soup 1.6%
T = 1       tea 66.5%  coffee 24.5%  soup 9.0%
T = 2       tea 50.6%  coffee 30.7%  soup 18.6%
top-k = 2   tea 73.1%  coffee 26.9%  soup 0.0%
top-p = 0.9 tea 73.1%  coffee 26.9%  soup 0.0%
greedy: tea
tea drawn 664 times in 1000`}
        />
      </Section>

      <Section id="tokens" title="Tokens: the pieces a model reads" eyebrow="Basics">
        <p>
          A model never sees letters or words as you do. A program called a <strong>tokenizer</strong> first cuts the text into pieces called{" "}
          <strong>tokens</strong>. Each token has a number (its id). The full list of tokens, the vocabulary, often has between 32,000 and 200,000
          entries.
        </p>
        <p>
          A common way to build that list is <strong>byte-pair encoding (BPE)</strong>. Start with single characters (or bytes, the numbers a computer
          stores text as). Find the pair of neighbours that appears most often and glue it into one new token. Repeat, and remember the order of the
          merges. New text is cut by replaying the same merges.
        </p>
        <p>Press the step buttons and watch pairs merge. Then type your own words.</p>
        <BpeTokenizer />
        <CompareTable
          caption="Ways to cut text"
          head={["Way of cutting", "Vocabulary", "Tokens per text", "Problem"]}
          rows={[
            ["Characters or bytes", "Tiny (256 for bytes)", "Very many", "Long inputs are costly (attention, the step where tokens look at each other, grows with length squared); words are slow to learn"],
            ["Whole words", "Huge", "Few", "Unknown words, a huge table of word vectors, rare words barely learned"],
            ["Subwords: pieces of words (BPE, WordPiece, Unigram)", "30k to 200k", "Medium", "Odd splits for numbers, rare languages and typos; token counts differ by language"],
            ["Byte-level BPE", "256 bytes plus merges", "Medium", "No unknown token ever, but non-English text can cost many more tokens"],
          ]}
        />
        <p>
          A model can only read a limited number of tokens at once. That limit is the <strong>context window</strong>. Your question, the chat so far
          and the answer being written all have to fit in it.
        </p>
        <Trap
          title="“one token is one word”"
          wrong="My text has 1,000 words, so it costs exactly 1,000 tokens."
          right="Count tokens with the model's own tokenizer. A rare word, a long number or non-English text can take several tokens each."
          why="Price, speed and the context window are all counted in tokens. The model sees token ids, not letters, so counting letters is hard for it."
        />
      </Section>

      <Section id="objective" title="How the model learns to guess" eyebrow="Training">
        <p>
          Training is a huge fill-in-the-next-word exercise. The model reads real text. At each position it gives chances for the next token, and we
          look at the chance it gave to the token that really came next. A high chance is good.
        </p>
        <p>
          We turn that into a penalty, the <strong>loss</strong>: minus the natural logarithm (log) of the chance. A sure, correct guess costs almost
          0. This is called <strong>cross-entropy</strong>.
        </p>
        <Formula
          tex={String.raw`p(x_1,\dots,x_T)=\prod_{t=1}^{T} p(x_t\mid x_{<t}),\qquad \mathcal{L}=-\frac1T\sum_{t=1}^{T}\log p_\theta(x_t\mid x_{<t})`}
          label="Causal language-model loss"
          where={[
            [String.raw`x_t`, "the token at position t"],
            [String.raw`T`, "here: the number of tokens (not the temperature)"],
            [String.raw`x_{<t}`, "all tokens before position t"],
            [String.raw`p(\cdot\mid x_{<t})`, "chance, given those earlier tokens"],
            [String.raw`p_\theta`, "softmax of the model's logits; θ is everything the model has learned"],
            [String.raw`\prod,\ \sum`, "multiply all of them, add all of them"],
            [String.raw`\mathcal{L}`, "the loss"],
          ]}
        >
          <strong>In words:</strong> the chance of a whole text is the chance of each token, multiplied together. The loss is the average of −log of
          those chances. If the real next word was “tea” (66.5%), the loss is −log 0.665 = 0.41. If it was “soup” (9.0%), it is 2.41.
        </Formula>
        <p>
          Each token may look only at earlier tokens. This rule is the <strong>causal mask</strong>. Training feeds in the real earlier tokens, not the
          model&apos;s own guesses (<strong>teacher forcing</strong>).
        </p>
        <Callout kind="note" title="Going deeper: perplexity">
          <p>
            <strong>Perplexity</strong> is <Tex>{String.raw`\exp(\mathcal{L})`}</Tex>, that is e raised to the loss. Read it as “how many equally
            likely tokens the model is torn between”. A model that gives every one of 50,000 tokens the same chance has perplexity 50,000. A good model
            on familiar text has a very low one, sometimes under 10. Compare perplexity only between models that use the same tokenizer, because the
            loss per token depends on how the text was cut.
          </p>
        </Callout>
        <QuickCheck
          question="Why can a model compute the loss for every position of a training text in one run (one forward pass)?"
          options={[
            "The targets are the inputs shifted by one, and the causal mask hides later tokens",
            "It samples every position on its own at random",
            "It uses beam search during training",
            "The loss only counts the last token",
          ]}
          answer={0}
          explanation="The answer for position t is token t+1, already in the text but hidden from position t. So every position is a fair guess at once."
        />
        <SubHeading>From text guesser to chat assistant</SubHeading>
        <CompareTable
          head={["Stage", "What happens"]}
          rows={[
            ["Pretraining", "The fill-in-the-next-token exercise on a very large amount of text"],
            ["Fine-tuning", "More training on chosen examples, such as good answers to questions"],
            ["RLHF (reinforcement learning from human feedback)", "People compare answers, and the model is trained towards the kind they prefer"],
          ]}
        />
        <p>
          The model learns what text is likely, not what is checked and true. So it can write a smooth, confident sentence that is false. This is
          called a <strong>hallucination</strong>.
        </p>
      </Section>

      <Section id="decoding" title="Decoding: from chances to text" eyebrow="Sampling">
        <p>
          Picking tokens from the chances to build text is called <strong>decoding</strong>. A model that writes one token, adds it to its input and runs again is <strong>autoregressive</strong>. Each run gives one logit per
          token in the vocabulary.
        </p>
        <Formula
          tex={String.raw`p_i=\frac{\exp(z_i/T)}{\sum_j \exp(z_j/T)}`}
          label="Softmax with temperature"
          where={[
            [String.raw`p_i`, "chance of token i"],
            [String.raw`z_i`, "its logit (score)"],
            [String.raw`\exp(a)`, "e raised to the power a"],
            [String.raw`\sum_j`, "add up over all tokens"],
            [String.raw`T\to 0`, "as T nears 0 the top token takes all: greedy. T below 1 sharpens, above 1 flattens"],
          ]}
        >
          <strong>In words:</strong> divide each score by T, raise e to it, then divide by the total. For tea at T = 2: 2.72 ÷ (2.72 + 1.65 + 1) =
          50.6%.
        </Formula>
        <p>
          Now a bigger toy: 12 possible next words. Move the sliders and see which words get cut. Then press <strong>Sample 200</strong> and compare the
          orange draws with the blue chances. <strong>Entropy</strong> measures how unsure the pick is: 0 means certain, and larger means more open.
        </p>
        <NextTokenSampler />
        <CompareTable
          caption="Ways to decode"
          head={["Strategy", "What it does", "Strength", "Weakness"]}
          rows={[
            ["Greedy", "Always take the top token", "Repeatable, fast", "Can loop; can miss a more likely whole sentence"],
            ["Beam search", "Keep the B best partial sentences", "Good for translation and summaries", "Bland, repetitive text; needs a length correction; about B times the work"],
            ["Temperature", "Divide the logits by T", "One easy dial", "Does not remove the unlikely tail by itself"],
            ["Top-k", "Keep the k most likely tokens", "Cuts the junk tail", "A fixed k is too many when the model is sure, too few when it is unsure"],
            ["Top-p (nucleus)", "Keep the smallest set with total chance at least p", "Adapts to how sure the model is", "You must choose p; it interacts with temperature"],
          ]}
        />
        <Callout kind="note" title="Going deeper: why temperature 0 can still vary">
          <p>
            You cannot divide by 0, so tools that accept 0 usually switch to taking the top token. (Hugging Face, a popular library, rejects
            temperature=0 when sampling is on.) Answers can still differ between runs. GPU arithmetic, grouping of requests and mixture-of-experts
            routing (using only some parts of the model per token) change the last digits. That can flip a near-tie.
          </p>
        </Callout>
        <SubHeading>Repetition penalty</SubHeading>
        <p>
          Greedy and low temperatures can get stuck saying the same thing again and again. A <strong>repetition penalty</strong> lowers the score of
          every token that has already appeared.
        </p>
        <Formula
          tex={String.raw`z_i' = \begin{cases} z_i/\theta & z_i>0 \\ z_i\cdot\theta & z_i\le 0\end{cases}\qquad \theta>1`}
          label="Repetition penalty (from the CTRL paper, as in Hugging Face)"
          where={[
            [String.raw`z_i'`, "the new score"],
            [String.raw`\theta`, "the penalty strength, above 1 (not the θ of the loss)"],
          ]}
        >
          <strong>In words:</strong> push a used token&apos;s score down. A positive score is divided: with θ = 1.2, tea&apos;s 2 becomes 1.67. A
          negative score is multiplied: −1 becomes −1.2.
        </Formula>
        <Callout kind="note" title="Going deeper: how strong?">
          <p>
            Values around 1.05 to 1.3 are typical. Too high and the model avoids words it needs, such as names. Some services offer “frequency” and
            “presence” penalties, which subtract from the score instead.
          </p>
        </Callout>
      </Section>

      <Section id="beam" title="Greedy can miss the best sentence: beam search" eyebrow="Search">
        <p>
          The best first token may lead to weak continuations. <strong>Beam search</strong> keeps the B best partial sentences at every step, not only
          one. B is the beam width.
        </p>
        <p>
          The chance of a sentence is its token chances multiplied. In the tree below, greedy gets “The cat sat”: 0.5 × 0.35 × 0.4 = 0.07. “A quick
          brown” gets 0.4 × 0.8 × 0.6 = 0.192. Move the beam width and watch which branches survive.
        </p>
        <BeamSearchTree />
        <Callout kind="note" title="Going deeper: the most likely text is not always the best text">
          <p>
            Beam search tends to give short, general, repetitive text. Every extra token multiplies in a number below 1, so long sentences are at a
            disadvantage. Tools therefore divide the total log chance by a length penalty. For open writing, such as chat and stories, sampling is
            usual. Beam search remains common for translation and speech recognition.
          </p>
        </Callout>
      </Section>

      <Section id="kv-cache" title="Why writing is fast: the KV cache" eyebrow="Systems">
        <p>
          Imagine rereading a whole book before writing each new word. A model without a shortcut does that. The shortcut is to keep notes. Inside each layer (processing stage) of the model, every token produces a <strong>key</strong> (what it offers), a{" "}
          <strong>value</strong> (the information it carries) and a <strong>query</strong> (what it is looking for). Because of the causal mask, an
          earlier token&apos;s key and value never change. Storing them is the <strong>KV cache</strong>.
        </p>
        <p>
          Then each step works out only the newest token, whose query reads the stored keys and values. The prompt (your input) is processed once at the
          start, called the <strong>prefill</strong>. Queries are not stored, because a past query is never used again.
        </p>
        <p>Flip the cache off and on. Count the coloured squares: those are the positions that must be computed.</p>
        <KvCacheLoop />
        <QuickCheck
          question="With a KV cache, what grows as the text gets longer and becomes a main limit when serving many users?"
          options={["The number of model weights", "The memory for stored keys and values", "The vocabulary size", "The temperature"]}
          answer={1}
          explanation="The cache grows in step with text length and with the number of texts handled at once. Reading it from memory limits the speed. Grouped-query attention (parallel attention “heads” share keys) and storing fewer bits shrink it."
        />
      </Section>

      <Section id="code" title="The same settings in a real library" eyebrow="Practice">
        <p>Running this downloads a real model, and this one needs access approval first.</p>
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
          <p>
            The library default is greedy, which ignores temperature, top_k and top_p. A model&apos;s own generation_config.json can turn sampling on
            (many Llama releases do), so set do_sample yourself. With sampling on, top_k is 50 unless set. For tests use greedy; for creative writing
            try T 0.7 to 1.0 with top_p 0.9 to 0.95.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Softmax with temperature T?", back: "Chance of token i = e^(zᵢ ÷ T) ÷ the sum of e^(z ÷ T) over all tokens. z are the logits (scores)." },
            { front: "What do top-k and top-p keep?", back: "Top-k: the k most likely tokens. Top-p: the smallest set of top tokens whose chances add to at least p. Then both rescale to 100%." },
            { front: "Training loss of a language model?", back: "The average of −log(chance given to the real next token). Perplexity = e^loss." },
            { front: "Why can top-p be better than top-k?", back: "It adapts: it keeps few tokens when the model is sure and many when the chances are spread out." },
            { front: "Why does a KV cache make generation faster?", back: "Past keys and values never change, so they are stored. Each step computes only the new token. The price is memory." },
            { front: "Does temperature 2 change which token is most likely?", back: "No. Temperature above 0 keeps the order. It only makes the chances more even, so other tokens are drawn more often." },
            { front: "Does the most likely first token give the most likely sentence?", back: "Not always. A weaker first token can lead to much stronger ones later. Beam search keeps several starts alive." },
            { front: "Scores 2, 1, 0. Softmax chances?", back: "e², e¹, e⁰ = 7.39, 2.72, 1. Total 11.11. Chances: 66.5%, 24.5%, 9.0%." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/attention-transformers", title: "Attention and transformers", why: "Where the keys, values and queries of the cache come from." },
            { href: "/gen-ai/llm-training", title: "LLM training", why: "Pretraining, fine-tuning and RLHF step by step." },
            { href: "/gen-ai/llm-serving", title: "LLM serving", why: "The KV cache memory problem when many users ask at once." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Token", body: "The piece of text a model reads. Cost, speed and the context window are counted in tokens." },
            { title: "Loss", body: "Cross-entropy of the next token at every position. Perplexity = exp(loss)." },
            { title: "Temperature", body: "Divide logits by T. Below 1 sharpens, above 1 flattens, near 0 is greedy." },
            { title: "Cuts", body: "Top-k: fixed count. Top-p: smallest set reaching total chance p. Then rescale." },
            { title: "Search and cache", body: "Beam search keeps B candidates. The KV cache trades memory for speed." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does temperature do, and what happens at T = 0 and at very large T?",
            a: (
              <p>
                <strong>In short:</strong> it divides the logits before the softmax. Low T sharpens the chances
                toward the top token, and T near 0 is greedy (argmax, “take the biggest”). Very large T makes all tokens nearly equally likely, which
                gives noise. Above 0 it never changes the ranking of tokens.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Top-k versus top-p: when would you prefer top-p?",
            a: (
              <p>
                <strong>In short:</strong> when confidence varies, as in open text. Top-k keeps a fixed number of tokens
                however sure the model is. Top-p keeps the smallest set whose total chance reaches p: one or two tokens when the model is sure, many
                when the chances are flat.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why can greedy decoding give a lower-probability sequence than beam search?",
            a: (
              <p>
                <strong>In short:</strong> greedy maximizes each step&apos;s chance separately, but the chance of the
                sequence is the product. A slightly less likely first token can lead to a very confident continuation. Beam search keeps several
                prefixes (beginnings) alive and compares their full scores. It is still a rule of thumb and can miss the true best.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Explain the KV cache. What is cached, what is not, and what is the cost?",
            a: (
              <p>
                <strong>In short:</strong> store past work and pay with memory. In each attention layer the keys and values of
                past tokens are kept, so a new step computes them only for the new token and attends to the cache. Queries are not cached because they
                are used once. Without it, every step reprocesses the whole text. Memory grows linearly with text length, batch size and layers
                (2 × layers × key-value heads × head size × bytes per number, for each token), so serving becomes memory-bound. Multi-query and
                grouped-query attention share keys and values across heads to shrink it.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A model generates the same sentence over and over. List fixes.",
            a: (
              <p>
                <strong>In short:</strong> penalise repeats or add randomness. Use a repetition (or frequency or presence) penalty, raise the
                temperature a little, use top-p or top-k sampling instead of greedy or beam, or set no_repeat_ngram_size (ban repeating any run of n
                tokens). At training time, removing duplicate data helps, and so can longer context. Too strong a penalty hurts, because some words must
                repeat.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why do models handle a long word poorly at the letter level, and why does tokenization influence arithmetic?",
            a: (
              <p>
                <strong>In short:</strong> the model sees subword ids, so the letters inside them are learned only
                indirectly. BPE splits numbers unevenly (1234 might be 12 and 34, or 1 and 234), so digits do not line up between numbers and the rules of
                arithmetic are harder to learn. Models that cut numbers digit by digit, or in fixed-size groups, do noticeably better.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
