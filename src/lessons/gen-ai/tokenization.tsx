import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { SERIES, mix } from "@/components/viz/colors";
import { ID, colorIndex, encodeWord } from "./widgets/bpe-core";
import { BpeTrainingFigure, SpellingFigure, TokenizerPlayground, VocabTradeoff } from "./widgets/tokenization";

/** Static picture for the BigIdea: words cut into coloured token chips with their IDs. */
function ChipsPicture() {
  const rows = ["lowest", "newer"].map((w) => encodeWord(w));
  const words = ["lowest", "newer"];
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="The words lowest and newer cut into coloured token chips, each with its ID number">
      {rows.map((toks, r) => {
        const y = 12 + r * 70;
        let x = 52;
        return (
          <g key={r}>
            <text x={4} y={y + 22} fontSize={13} fill="currentColor" fontFamily="monospace">
              {words[r]}
            </text>
            {toks.map((t, i) => {
              const w = Math.max(30, t.length * 8 + 14);
              const cx = x;
              x += w + 4;
              const col = SERIES[colorIndex(t)];
              return (
                <g key={i}>
                  <rect x={cx} y={y} width={w} height={44} rx={6} fill={mix(col, "#ffffff", 0.7)} stroke={mix(col, "#ffffff", 0.3)} />
                  <text x={cx + w / 2} y={y + 20} fontSize={12} textAnchor="middle" fill="#18181b" fontFamily="monospace">
                    {t}
                  </text>
                  <text x={cx + w / 2} y={y + 36} fontSize={10} textAnchor="middle" fill="#52525b" fontFamily="monospace">
                    {ID[t]}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      <text x={4} y={146} fontSize={10} fill="#71717a">
        frequent chunks get one symbol
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Friends who text a lot invent shorthand. A group of letters that keeps coming back gets one short sign. An AI chat model, called a
          large language model (LLM), does much the same before it reads your message. It cuts the text into pieces called <b>tokens</b> and
          gives each one an ID number. This lesson shows how the cutting rules are learned, and why LLMs can stumble over spelling.
        </p>
      </Lead>

      <BigIdea
        hook="Tokens are the model's alphabet: frequent chunks get their own symbol, rare words are spelled out of smaller pieces."
        because="A tokenizer (the set of cutting rules) is learned from example text. It keeps joining the two neighbouring symbols that appear together most often. Common words end up as one token. Rare or new words are built from known parts, so they can still be written."
        mnemonic="Merge the most frequent pair, repeat."
      >
        <ChipsPicture />
      </BigIdea>

      <Section id="by-hand" title="Secret shorthand for two friends" eyebrow="Start here">
        <p>
          You send a friend this message: <b>newest newest widest</b>. Count only the letters and it has 6 + 6 + 6 = 18 symbols. To make it
          shorter, you agree on rules. Find the two neighbours that appear together most often, and give that pair one new sign. Then look
          again and repeat.
        </p>
        <p>
          The letters <code>e s</code> sit side by side 3 times, once in each word. (<code>s t</code> also appears 3 times. We pick{" "}
          <code>e s</code>.) So <code>es</code> becomes your first sign. Next, <code>es</code> followed by <code>t</code> appears 3 times.
        </p>
        <QuickCheck
          kind="predict"
          question="The message starts with 18 symbols. After both rules (es, then est), how many symbols are left?"
          options={["16: each rule saves one", "12: each rule saves three", "9: the message is halved", "3: one per word"]}
          answer={1}
          explanation="A rule saves one symbol at every place it is used, not one in total. Each rule is used 3 times, so 18 becomes 15, then 12."
        />
        <CompareTable
          head={["Round", "New rule", "Symbols left"]}
          rows={[
            ["Start", "none", "18"],
            ["1", "e + s → es", "15"],
            ["2", "es + t → est", "12"],
          ]}
        />
        <p>Your friend keeps the same two rules, so they can read your message. A word you never sent, like “west”, is still easy: w + est.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["One letter or sign that counts as one symbol", "token"],
            ["All the symbols you both know", "vocabulary"],
            ["The text you studied to find the rules", "corpus"],
            ["One “join this pair” rule", "merge"],
            ["Joining the most common pair, again and again", "byte-pair encoding (BPE)"],
            ["Writing a new word with your rules", "encoding"],
          ]}
        />
      </Section>

      <Section id="why-subwords" title="Why not letters or whole words?" eyebrow="Basics">
        <p>
          The model needs a fixed list of symbols it knows: the <b>vocabulary</b>. Each symbol gets an ID number. What should one symbol
          be? There are three obvious choices.
        </p>
        <CompareTable
          head={["Symbol is a…", "Vocabulary size", "Sequence length", "New or misspelled word"]}
          rows={[
            ["Character", "Tiny (about 100 for English)", "Very long: one step per letter", "Fine: always spelled out"],
            ["Whole word", "Huge (hundreds of thousands)", "Short", "Breaks: \"unbelievably\", typos and names are not in the list"],
            ["Subword (token)", "Medium (tens of thousands)", "In between", "Fine: built from known pieces"],
          ]}
        />
        <p>
          Long sequences are costly. A model compares every piece with every other piece, a step called <b>attention</b>. So its work grows
          with the square of the length. A huge vocabulary is costly too, because every symbol needs its own row of numbers in the model.{" "}
          <b>Subword</b> tokens (pieces of words) sit in the middle. Common words like &ldquo;the&rdquo; are one token. Rare words are a few
          pieces. A word never seen before can still be written down.
        </p>
        <Callout kind="definition" title="Token">
          A token is one chunk of text that the model treats as a single symbol: a whole common word, part of a word, a
          single character, or a piece of punctuation. A token is <b>not</b> always a word.
        </Callout>
      </Section>

      <Section id="bpe" title="Byte-pair encoding (BPE)" eyebrow="Basics">
        <p>
          BPE is the most common way to learn the pieces. It is your shorthand game, run by a computer. Start with single characters, and
          keep gluing together whatever two neighbours show up most often.
        </p>
        <StepsList
          items={[
            { title: "Split every word into characters", body: "Add an end-of-word marker </w>. It lets the model tell the end of a word from the middle of one." },
            { title: "Count every adjacent pair", body: "Count a pair once for every time its word appears in the corpus (the training text)." },
            { title: "Merge the most frequent pair into one new symbol", body: "Everywhere it occurs. Write the merge down: it becomes one rule of the tokenizer." },
            { title: "Repeat", body: "Stop when the vocabulary reaches the size you want (for example, 50,000)." },
          ]}
        />
        <p>
          Below is a tiny corpus. Your message had the same two words, newest and widest, in the same 2 to 1 ratio. Before you step through
          it, guess what the first merges will be.
        </p>
        <QuickCheck
          kind="predict"
          question={
            <>
              In the corpus, <b>newest</b> appears 6 times and <b>widest</b> 3 times. After the first two merges (e + s,
              then es + t), how is <b>newest</b> split?
            </>
          }
          options={[
            "n, e, w, e, s, t, </w> (nothing changed yet)",
            "n, e, w, est, </w>",
            "newest</w> as a single token",
            "new, est</w>",
          ]}
          answer={1}
          explanation="The pair e + s is the most common: 9 times, 6 from newest and 3 from widest. Then es + t is the new most common pair (9 again), giving the symbol est. The end marker joins it only at merge 3. The word becomes one token much later. Step through the figure below to watch it."
        />
        <BpeTrainingFigure />
        <p>
          Notice what happened. The ending <code>est</code> was shared by <i>newest</i> and <i>widest</i>, so it was merged first.{" "}
          <i>low</i> is also inside <i>lower</i>, so <code>low</code> became a symbol. At the end, each of the four words is a single token.
          The 15 merges, together with the starting characters, are the whole tokenizer.
        </p>
        <Callout kind="note" title="Going deeper: how ties are broken">
          Several pairs can have the same count. Our code takes the highest count, and among equals the first by
          alphabetical order (first symbol, then second). Real implementations use their own tie rule, so the exact
          merges can differ, but the idea does not.
        </Callout>
        <CodeBlock
          lang="python"
          title="BPE training on the toy corpus"
          code={`import re
from collections import Counter

corpus = {"low": 5, "lower": 2, "newest": 6, "widest": 3}
words = {" ".join(w) + " </w>": n for w, n in corpus.items()}
for k in range(1, 16):
    pairs = Counter()
    for w, n in words.items():
        for p in zip(w.split(), w.split()[1:]):
            pairs[p] += n
    (a, b), n = min(pairs.items(), key=lambda kv: (-kv[1], kv[0]))  # most frequent, then alphabetical
    print(f"{k:2d}. {a} + {b}  (count {n})")
    pat = rf"(?<!\\S){re.escape(a)} {re.escape(b)}(?!\\S)"
    words = {re.sub(pat, a + b, w): c for w, c in words.items()}
print(list(words))`}
          output={` 1. e + s  (count 9)
 2. es + t  (count 9)
 3. est + </w>  (count 9)
 4. l + o  (count 7)
 5. lo + w  (count 7)
 6. e + w  (count 6)
 7. ew + est</w>  (count 6)
 8. n + ewest</w>  (count 6)
 9. low + </w>  (count 5)
10. d + est</w>  (count 3)
11. i + dest</w>  (count 3)
12. w + idest</w>  (count 3)
13. e + r  (count 2)
14. er + </w>  (count 2)
15. low + er</w>  (count 2)
['low</w>', 'lower</w>', 'newest</w>', 'widest</w>']`}
        />
      </Section>

      <Section id="encoding" title="Using the merges on new text" eyebrow="Core">
        <p>
          The merges are learned once, before the model itself is trained. After that, turning any text into tokens is called{" "}
          <b>encoding</b>, and it follows fixed steps. Split each word into characters. Apply the saved merges{" "}
          <b>in the order they were learned</b>. You get a list of tokens. Look each one up in the vocabulary to get its ID.
        </p>
        <p>
          The playground uses the same 15 merges. Its starting alphabet is bigger than the corpus: all letters, digits and a few
          punctuation marks. So it can write words the corpus never had.
        </p>
        <TokenizerPlayground />
        <p>
          Try &ldquo;lowest&rdquo;. It never appeared in training, yet it becomes <code>low</code> + <code>est&lt;/w&gt;</code>, two
          pieces the tokenizer already knows. That is the trick: a new word is built from old parts.
        </p>
        <Callout kind="tip" title="Special tokens">
          Besides text pieces, the vocabulary holds a few <b>special tokens</b> that carry no text. Examples are &ldquo;beginning of
          text&rdquo; and &ldquo;end of text&rdquo;, which tells the model when to stop writing. Another is &ldquo;padding&rdquo;. A{" "}
          <b>batch</b> is a group of examples processed together, and padding makes the short ones as long as the rest. Switch the toggle in
          the figure to add the first two. Names differ between models.
        </Callout>
      </Section>

      <Section id="quirks" title="Why LLMs trip on spelling and counting" eyebrow="Core">
        <p>
          The model receives token IDs, not letters. The ID for a chunk like <code>berry</code> is only a row number. The letters inside it
          are not written anywhere in the input. To count the r&rsquo;s in &ldquo;strawberry&rdquo;, the model must have <i>memorised</i>{" "}
          the spelling of each chunk during training.
        </p>
        <QuickCheck
          kind="predict"
          question="Counting the r's in 'strawberry' is easy for you. What is the best reason it is hard for a language model?"
          options={[
            "Language models cannot do arithmetic at all",
            "The model reads a few opaque token IDs, so the individual letters are hidden from it",
            "The word is too long to fit in the context window",
            "It has never seen the word strawberry",
          ]}
          answer={1}
          explanation="The input is a handful of IDs (for example three chunks), not ten letters. Spelling has to be memorised per token. In the figure below, you can look inside the tokens. The model cannot."
        />
        <SpellingFigure />
        <Trap
          title="The model sees every letter of a word"
          wrong="'strawberry' reaches the model as s-t-r-a-w-b-e-r-r-y, so counting the r's is as easy as for us."
          right="It arrives as a few token IDs, for example str | aw | berry. The two r's in 'berry' are hidden inside one ID."
          why="Letter tasks (spelling backwards, counting letters, rhymes) depend on spellings the model learned indirectly. It often helps to ask it to write the word letter by letter first. That makes every letter its own step."
        />
        <p>
          Numbers have the same problem. A tokenizer may cut 12345 into chunks like <code>123</code> and <code>45</code>. These do not line
          up with place value (thousands, hundreds, tens). So arithmetic on long numbers is harder than it looks. Real tokenizers differ in
          how they chunk digits, and the figure only illustrates the idea.
        </p>
      </Section>

      <Section id="vocab-size" title="How big should the vocabulary be?" eyebrow="Advanced">
        <p>
          The vocabulary size is a choice you make before training. It is the number of merges you allow, plus the starting symbols. Inside
          the model, each token gets its own row of numbers, called its <b>embedding</b>. All the rows together form a table. These are
          some of the model&rsquo;s <b>parameters</b>, the numbers it learns. Move the slider and watch the two sides of the trade-off.
        </p>
        <VocabTradeoff />
        <Formula
          tex={String.raw`\text{embedding parameters} = V \times d`}
          where={[
            [String.raw`\text{embedding parameters}`, "how many numbers the table holds"],
            ["V", "vocabulary size (number of tokens)"],
            ["d", "embedding width (numbers per token)"],
            [String.raw`\times`, "multiply"],
          ]}
        >
          <strong>In words:</strong> rows in the table times numbers in each row. Your message has 7 different letters plus 2 new signs, so 9
          symbols. With <Tex>{String.raw`d = 768`}</Tex> that is 9 × 768 = 6,912 numbers. For <Tex>{String.raw`V = 50{,}000`}</Tex> it is
          38,400,000. Many models also have an output layer of the same shape. It scores every token when predicting the next one.
        </Formula>
        <p>
          A small vocabulary gives long sequences, but few parameters. Long sequences are slow, and less text fits in what the model can read
          at once (its <b>context window</b>). A large vocabulary gives short sequences, but a big table. The final step, scoring all V
          tokens, is slower. Many tokens are also seen so rarely that their rows are poorly trained. Modern LLMs sit in the tens of thousands
          up to a few hundred thousand tokens.
        </p>
      </Section>

      <Section id="practical" title="Tokens in practice" eyebrow="Advanced">
        <KeyIdeas
          items={[
            {
              title: "Rule of thumb for English",
              body: "About 4 characters, or about 0.75 words, per token. So 100 tokens are roughly 75 words. This is approximate and varies by tokenizer and text.",
            },
            {
              title: "Other languages and code cost more",
              body: "A tokenizer trained mostly on English has fewer merges for other scripts and unusual code. So the same meaning often takes more tokens. That means higher cost and less text in each context window.",
            },
            {
              title: "IDs index the embedding table",
              body: "Each token ID picks one row of the embedding table. That list of numbers (a vector) is what the transformer, the network design inside LLMs, works on. See the full path in the transformer lesson.",
            },
            {
              title: "Money and limits are counted in tokens",
              body: "Prices for using a model from your own program (an API) and context-window limits are stated in tokens, not words or characters. Input and output are usually priced separately.",
            },
          ]}
        />
        <QuickCheck
          question="Which usually takes more tokens with a typical English-trained tokenizer?"
          options={[
            "100 English words",
            "100 words of Telugu or Hindi, which are written in scripts with fewer learned merges",
            "They always use exactly the same number",
          ]}
          answer={1}
          explanation="The tokenizer learned merges from its training data, which is mostly English. Text in other scripts is often cut into many small pieces, sometimes even bytes. So the same number of words costs more tokens. The exact ratio depends on the tokenizer."
        />
        <Trap
          title="One token is one word"
          wrong="'My prompt has 300 words, so it is 300 tokens.'"
          right="In English, 300 words is about 400 tokens (300 ÷ 0.75). Long, rare or non-English words are several tokens each; short common words are one."
          why="Context limits and bills use tokens, so always count with the model's own tokenizer when it matters."
        />
        <Callout kind="note" title="Going deeper: byte-level BPE, where nothing is unknown">
          Our toy tokenizer maps an unseen character to <code>&lt;unk&gt;</code>, meaning &ldquo;unknown&rdquo;. Many real tokenizers
          avoid this by working on bytes. A byte is a number from 0 to 255, so the starting alphabet has 256 symbols. Any text, including
          emoji, is first turned into bytes using UTF-8, the usual standard for this. A rare character becomes a few byte tokens. It costs
          more but is never lost.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer out loud first, then rate yourself.</p>
        <RecallCards
          cards={[
            { front: "What are the steps of BPE training?", back: "Split words into characters (+ end marker). Count adjacent pairs. Merge the most frequent pair. Repeat until the vocabulary is the size you want." },
            { front: "Why do LLMs use subword tokens, not characters or words?", back: "Characters make sequences very long; whole words need a huge vocabulary and fail on new words. Subwords are the middle ground and can spell anything." },
            { front: "Why can a BPE tokenizer handle a word it never saw?", back: "It splits the word into known pieces, down to single characters (or bytes) if needed. 'lowest' becomes low + est</w>." },
            { front: "Does the model read each letter of 'strawberry'?", back: "No. It reads a few token IDs (for example str | aw | berry). Letters inside a token are hidden, so letter counting and spelling are hard." },
            { front: "Rule of thumb: how many characters and words per English token?", back: "About 4 characters and about 0.75 words per token, so 100 tokens ≈ 75 words. Approximate: it depends on the tokenizer." },
            { front: "Is 1 token always 1 word?", back: "No. Common short words are one token; rare words, names, numbers, code and non-English text split into several tokens." },
            { front: "How does vocabulary size V change the model?", back: "Embedding table has V × d numbers (50,000 × 768 = 38,400,000). Bigger V gives shorter sequences but more parameters and rarer tokens." },
            { front: "What is a token ID used for?", back: "It is the row number in the embedding table. That row is the vector the transformer actually works on." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/transformer-end-to-end", title: "Transformer end to end", why: "Token IDs are the very first input: each one picks a row of the embedding table." },
            { href: "/deep-learning/embeddings", title: "Embeddings", why: "What the embedding table rows mean and how similar tokens end up close together." },
            { href: "/gen-ai/llm-training", title: "How LLMs are trained", why: "The model learns to predict the next token, so tokens are the unit of the training objective." },
            { href: "/gen-ai/llm-serving", title: "Serving LLMs", why: "Latency, context length and cost are all counted in tokens." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Tokenization", body: "Text → tokens (chunks) → IDs → embedding rows. The model never sees raw letters." },
            { title: "BPE training", body: "Start from characters; repeatedly merge the most frequent adjacent pair; the ordered list of merges is the tokenizer." },
            { title: "BPE encoding", body: "Split into characters, apply the merges in learned order, look up IDs. Unseen words are built from known pieces." },
            { title: "Vocabulary size", body: "Larger V: shorter sequences, but an embedding table of V × d (and often an output layer of the same size)." },
            { title: "Consequences", body: "Poor letter-level skills, odd number handling, higher cost for non-English text and code; prices and limits are in tokens." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why do language models use subword tokens instead of words or characters?",
            a: (
              <>
                <strong>In short:</strong> subwords keep the list of symbols small and can still spell any new word.{" "}
                Word-level needs a huge vocabulary and cannot represent new words, names or typos. Character-level never
                fails but makes sequences very long, and attention cost grows with the square of the length. Subwords keep
                the vocabulary moderate (tens of thousands), keep common words as single tokens, and spell rare words from
                smaller pieces.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Compare BPE, WordPiece and SentencePiece.",
            a: (
              <>
                <strong>In short:</strong> all three are ways to cut text into pieces, and they differ in how the pieces are chosen.{" "}
                <b>BPE</b> greedily (best pair right now) merges the most frequent adjacent pair. <b>WordPiece</b> (used by BERT) also grows the
                vocabulary by merging, but chooses the merge that most improves the likelihood of the training data (how probable the model finds it), and
                marks word continuations with <code>##</code>. <b>SentencePiece</b> is a library, not a single algorithm: it
                works on raw text, treats the space as an ordinary symbol, needs no language-specific pre-splitting, and
                can train either BPE or a Unigram model (which starts with a big vocabulary and prunes it).
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does vocabulary size affect the model and the sequence length?",
            a: (
              <>
                <strong>In short:</strong> a bigger vocabulary makes the model bigger and the text shorter.{" "}
                The embedding table has V × d parameters (for example 50,000 × 768 = 38.4 million), and an untied output
                (not shared with the input table) layer adds the same again. The final softmax, which turns scores into chances, is also computed over V tokens. A larger V gives fewer tokens
                per text, so shorter sequences, cheaper attention and more text per context window. The costs are more
                parameters and many rare tokens that get little training signal. The gain in sequence length shrinks as V
                grows.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why are LLMs bad at tasks like counting letters or reversing a word?",
            a: (
              <>
                <strong>In short:</strong> the model does not see the letters. It sees token IDs, not characters. &ldquo;strawberry&rdquo; may be only two or three tokens, and the
                letters inside each are not in the input; the model must have memorised each token&rsquo;s spelling. Tasks
                that need letter-level access fail more often. Helpful workarounds: ask the model to spell the word out
                first (each letter becomes its own token), or use code or a tool for the exact operation.
              </>
            ),
          },
          {
            level: "Easy",
            q: "How would you estimate the token cost of a dataset?",
            a: (
              <>
                <strong>In short:</strong> count the tokens in a small sample, then scale up.{" "}
                Sample some documents, run them through the exact tokenizer of the target model, and take the mean tokens
                per document. Multiply by the number of documents to get total tokens, then by the price per token (usually
                quoted per million). For example, 1 million documents averaging 800 tokens is 800 million tokens, so the
                cost is 800 × the price per million tokens. A quick estimate for English is characters ÷ 4, but code and
                non-English text need the real tokenizer because they cost more tokens per word.
              </>
            ),
          },
          {
            level: "Hard",
            q: "What happens when the text contains a character the tokenizer has never seen?",
            a: (
              <>
                <strong>In short:</strong> it is either marked as unknown or broken into smaller units called bytes.{" "}
                With a character-based vocabulary it would map to an unknown token and the information is lost. Byte-level
                BPE (used by GPT-2 and many later models) avoids this: the base alphabet is the 256 byte values, text is
                first encoded as UTF-8 bytes, and merges are learned on top. An unseen character or emoji simply becomes
                several byte tokens (up to four per character), so nothing is truly unknown, it just costs more tokens.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
