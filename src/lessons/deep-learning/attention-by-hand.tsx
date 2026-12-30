import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BlendFigure, MatchFigure, MatrixFigure, ScaleFigure, SeparateFigure, SoftmaxFigure } from "./widgets/attention-by-hand";

const NAMES = ["river", "bank", "loan"];
const X = [[0, 1], [1, 1], [1, 0]];
const WQ = [[0, 1], [-1, 0]];
const WK = [[2, 1], [1, 2]];
const WV = [[2, 0], [1, 1]];
const mulRow = (x: number[], w: number[][]) => [0, 1].map((j) => x[0] * w[0][j] + x[1] * w[1][j]);
const pair = (v: number[]) => `(${v[0]}, ${v[1]})`;

const CODE = `import numpy as np
X  = np.array([[0, 1], [1, 1], [1, 0]])          # river, bank, loan
WQ = np.array([[0, 1], [-1, 0]])
WK = np.array([[2, 1], [1, 2]])
WV = np.array([[2, 0], [1, 1]])
Q, K, V = X @ WQ, X @ WK, X @ WV
S = Q @ K.T / np.sqrt(2)                         # match, then scale
e = np.exp(S - S.max(axis=1, keepdims=True))     # squash (softmax per row)
A = e / e.sum(axis=1, keepdims=True)
out = A @ V                                      # blend
print("scores:\\n", (Q @ K.T))
print("weights:\\n", A.round(2))
print("output:\\n", out.round(2))`;

const OUTPUT = `scores:
 [[-1 -3 -2]
 [ 1  0 -1]
 [ 2  3  1]]
weights:
 [[0.58 0.14 0.28]
 [0.58 0.28 0.14]
 [0.28 0.58 0.14]]
output:
 [[1.56 0.72]
 [1.71 0.86]
 [2.29 0.86]]`;

function LookupPicture() {
  return (
    <svg viewBox="0 0 260 130" className="h-auto w-full max-w-sm" role="img" aria-label="One question arrow, three label arrows, and three share bars: the label closest to the question gets the longest bar">
      <line x1="20" y1="110" x2="150" y2="110" stroke="#d4d4d8" />
      <line x1="20" y1="110" x2="20" y2="10" stroke="#d4d4d8" />
      <line x1="20" y1="110" x2="120" y2="40" stroke="#dc2626" strokeWidth="3" />
      <text x="96" y="30" fontSize="11" fill="#dc2626">question</text>
      <line x1="20" y1="110" x2="125" y2="55" stroke="#2563eb" strokeWidth="2" />
      <text x="127" y="58" fontSize="10" fill="#2563eb">label 1</text>
      <line x1="20" y1="110" x2="70" y2="25" stroke="#7c3aed" strokeWidth="2" />
      <text x="40" y="22" fontSize="10" fill="#7c3aed">label 2</text>
      <line x1="20" y1="110" x2="125" y2="105" stroke="#16a34a" strokeWidth="2" />
      <text x="127" y="108" fontSize="10" fill="#16a34a">label 3</text>
      <text x="190" y="22" fontSize="10" fill="#52525b">shares</text>
      <rect x="190" y="30" width="60" height="14" fill="#2563eb" />
      <rect x="190" y="52" width="26" height="14" fill="#7c3aed" />
      <rect x="190" y="74" width="8" height="14" fill="#16a34a" />
      <text x="172" y="108" fontSize="10" fill="#52525b">mix what each</text>
      <text x="172" y="120" fontSize="10" fill="#52525b">holds, by share</text>
    </svg>
  );
}

export default function Lesson() {
  const Q = X.map((x) => mulRow(x, WQ));
  const K = X.map((x) => mulRow(x, WK));
  const V = X.map((x) => mulRow(x, WV));
  return (
    <>
      <Lead>
        Read “the bank of the river” and then “the bank gave me a loan”. You know which bank is meant because you look at the words around it. Attention is how a language model does the same. Here you do one such step by hand, so that the lesson on <Link href="/deep-learning/attention-transformers" className="text-indigo-700 underline">attention and transformers</Link> becomes much easier.
      </Lead>

      <BigIdea
        hook="Attention is a soft lookup: a word asks a question, each word’s label is matched against it, and the word takes a share from each."
        because="A normal lookup returns the one best match. Attention takes something from every word, more from the better matches. A small change then changes the result smoothly, so training can tune it."
        mnemonic="Match, squash, blend. Match = compare question and label. Squash = turn scores into shares that add to 1. Blend = mix by those shares."
      >
        <LookupPicture />
      </BigIdea>

      <Section id="puzzle" title="The puzzle: a word needs its neighbours" eyebrow="Start here">
        <p>
          The word “bank” is spelled the same in both sentences, but it means something different. So a model gives each word a new meaning: a mix of all the words, itself included. “River” should count for a lot in the first sentence, and “loan” in the second. Nobody writes these shares by hand. The model learns to produce them.
        </p>
        <p>
          Take just three words: river, bank, loan. Each starts as <b>2 numbers</b>. From those, each word makes a question (what am I looking for?), a label (what can I be found by?) and a parcel (what do I hand over?). Then “bank” does three things: match its question with every label, turn the scores into shares, and mix the parcels by those shares.
        </p>
        <QuickCheck
          kind="predict"
          question="The word “bank” will take most from “river”. What share does it take from “loan”, the worst match?"
          options={["Exactly 0%: a bad match is ignored", "A small share, above 0%", "A negative share, pushing it away"]}
          answer={1}
          explanation="A small share, about 14%. Turning scores into shares never gives exactly zero or a negative number. The rest of the lesson works out every number."
        />
        <p>Here is where we will end up, for the word “bank”:</p>
        <CompareTable head={["Word", "river", "bank", "loan"]} rows={[["Share", "58%", "28%", "14%"]]} />
        <Callout kind="note" title="A toy, so that you can draw it">
          Real models use lists of hundreds of numbers. With 2 numbers per word and 3 words, every arrow can be drawn and every sum done on paper. The steps are the same as in a real model.
        </Callout>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Each word (a piece of text)", "token", "i, j"],
            ["Its 2 starting numbers", "embedding", "x"],
            ["The question", "query", "q"],
            ["The label", "key", "k"],
            ["The parcel", "value", "v"],
            ["How well a question fits a label", "score (dot product)", "q·k"],
            ["The shares that add to 1", "attention weights", "w"],
          ]}
        />
      </Section>

      <Section id="qkv" title="Three views of every word: Q, K and V" eyebrow="Setup">
        <p>
          Each word starts as a small vector, a list of numbers, <Tex>{String.raw`x`}</Tex> (its embedding; see <Link href="/deep-learning/embeddings" className="text-indigo-700 underline">embeddings</Link>).
          We multiply it by three different matrices (grids of numbers) to get three views of the same word. The three grids are called <Tex>{String.raw`W_Q`}</Tex>, <Tex>{String.raw`W_K`}</Tex> and <Tex>{String.raw`W_V`}</Tex>:
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li><b>Query</b> <Tex>{String.raw`q = xW_Q`}</Tex>: what this word is looking for.</li>
          <li><b>Key</b> <Tex>{String.raw`k = xW_K`}</Tex>: what this word offers, used only for matching.</li>
          <li><b>Value</b> <Tex>{String.raw`v = xW_V`}</Tex>: what this word hands over if somebody picks it.</li>
        </ul>
        <p>
          Think of a library. Your <b>query</b> is the note in your hand (“books about rivers”). Each book’s <b>key</b> is the label on its spine. The
          <b> value</b> is what is inside the book. You compare the note with every label. Then you read a mix of the books, more from the better matches.
        </p>
        <p>The small matrices below are hand-picked so all numbers stay whole. A trained model learns them from data. To multiply, x’s first number goes with the grid’s top row and its second with the bottom row, then add.</p>
        <div className="my-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Tex>{String.raw`W_Q=\begin{pmatrix}0&1\\-1&0\end{pmatrix}`}</Tex>
          <Tex>{String.raw`W_K=\begin{pmatrix}2&1\\1&2\end{pmatrix}`}</Tex>
          <Tex>{String.raw`W_V=\begin{pmatrix}2&0\\1&1\end{pmatrix}`}</Tex>
        </div>
        <CompareTable
          caption="Each row is x times a matrix, e.g. bank: (1, 1) · W_Q = (1·0+1·(−1), 1·1+1·0) = (−1, 1)."
          head={["Word", "x", "Query q", "Key k", "Value v"]}
          rows={NAMES.map((n, i) => [<b key={n}>{n}</b>, pair(X[i]), pair(Q[i]), pair(K[i]), pair(V[i])])}
        />
        <p>
          Now we ask one question: <b>what is the new vector for &quot;bank&quot;?</b> Its query is {pair(Q[1])}. We follow three steps: match, squash, blend.
        </p>
      </Section>

      <Section id="match" title="Step 1, Match: dot products" eyebrow="Core">
        <p>
          To see how well a query fits a key, take their <b>dot product</b>: multiply matching numbers and add. For bank&apos;s query {pair(Q[1])} and river&apos;s key {pair(K[0])}: (−1)·1 + 1·2 = 1. It is big when the two arrows point the same way and are long, zero when they are at right angles (90°), and negative when they point apart.
        </p>
        <p>Drag the tip of the query arrow and watch the three scores change.</p>
        <MatchFigure />
        <Formula
          tex={String.raw`\text{score}_{ij} = q_i \cdot k_j`}
          label="Score of token i for token j"
          where={[
            [String.raw`i`, "the word that is asking"],
            [String.raw`j`, "the word being looked at"],
            [String.raw`q_i`, "the query of word i"],
            [String.raw`k_j`, "the key of word j"],
            [String.raw`\cdot`, "dot product: multiply matching numbers and add"],
          ]}
        >
          <strong>In words:</strong> how well does word i’s question fit word j’s label? Bank asking river: (−1)·1 + 1·2 = 1.
        </Formula>
        <p>For &quot;bank&quot; the three scores are 1 (river), 0 (bank) and −1 (loan). River matches best. These are raw numbers, not yet weights.</p>
        <Callout kind="note" title="Going deeper: the angle view">
          The dot product also equals (length of q) × (length of k) × cos of the angle between them. Cos is 1 for the same direction, 0 at 90° and −1 for opposite directions.
        </Callout>
      </Section>

      <Section id="squash" title="Step 2, Squash: softmax and the √d_k scale" eyebrow="Core">
        <p>
          We want weights: positive numbers that add up to 1, so we can take a weighted average. <b>Softmax</b> does that: raise e to each score, then divide by the sum.
          Big scores win, but small ones keep a small share. (e is a fixed number, about 2.718.) Before that we divide each score by <Tex>{String.raw`\sqrt{d_k}`}</Tex>, where d_k is how many numbers a key has (here 2). The next figure shows why that matters (see also <Link href="/deep-learning/loss-functions" className="text-indigo-700 underline">softmax in loss functions</Link>).
        </p>
        <QuickCheck
          kind="predict"
          question="Three tokens have scores 10, 0 and 0. What weight does softmax give the first token?"
          options={["About 0.33 (equal share)", "About 0.5", "About 0.9999", "Exactly 1"]}
          answer={2}
          explanation="The weight is e^10 / (e^10 + e^0 + e^0) = 22026 / 22028, about 0.99991. A gap of 10 already makes softmax almost “one-hot” (one share near 1, the rest near 0), but it is never exactly 1. Try the divisor slider below to see sharpening and flattening."
        />
        <SoftmaxFigure />
        <Formula
          tex={String.raw`w_{ij} = \frac{e^{s_{ij}/\sqrt{d_k}}}{\sum_{m} e^{s_{im}/\sqrt{d_k}}}`}
          label="Softmax over one row"
          where={[
            [String.raw`w_{ij}`, "the share word i gives to word j"],
            [String.raw`s_{ij}`, "the score from step 1"],
            [String.raw`d_k`, "how many numbers a key has"],
            [String.raw`e`, "about 2.718"],
            [String.raw`\textstyle\sum_m`, "add this up over every word m in the row"],
          ]}
        >
          <strong>In words:</strong> bank’s scores 1, 0, −1 divided by √2 ≈ 1.41 give 0.71, 0, −0.71. Raising e to these gives 2.03, 1, 0.49, which add to 3.52. Each divided by 3.52 gives 0.58, 0.28, 0.14.
        </Formula>
        <p>
          With d_k = 2 the effect of dividing is small. In a real model d_k is often 64 or more. The figure below uses random lists of numbers. Make them longer and watch what happens with and without dividing.
        </p>
        <ScaleFigure />
      </Section>

      <Section id="blend" title="Step 3, Blend: the weighted sum of values" eyebrow="Core">
        <p>
          The output for &quot;bank&quot; is its weights times the value vectors: 0.58·{pair(V[0])} + 0.28·{pair(V[1])} + 0.14·{pair(V[2])} ≈ (1.71, 0.86). Most of it comes from river, as the puzzle promised. It is a mix, and
          it is none of the three values. Walk through the whole chain below, for any of the three words.
        </p>
        <BlendFigure />
        <Trap
          title="attention picks the single best word"
          wrong={<>&quot;River has the highest score for bank (1), so the output is just river&apos;s value (1, 1).&quot;</>}
          right={<>Output = 0.58·(1, 1) + 0.28·(3, 1) + 0.14·(2, 0) ≈ (1.71, 0.86). Bank and loan still contribute 42% together.</>}
          why="Softmax never gives exactly 0 or 1, and the sum runs over all values. That makes attention smooth. So the training signal (the gradient) can reach every word."
        />
      </Section>

      <Section id="matrix" title="All tokens at once: matrices" eyebrow="Core">
        <p>
          A computer does not loop over tokens. Stack all queries into a matrix <Tex>{String.raw`Q`}</Tex> (one row per token), and likewise <Tex>{String.raw`K`}</Tex> and{" "}
          <Tex>{String.raw`V`}</Tex>. Then <Tex>{String.raw`QK^{\top}`}</Tex> is a table of every score, with n rows and n columns for n words. (The ᵀ flips K so that rows become columns.) Softmax works on each row, and one more multiplication gives all outputs.
        </p>
        <Formula
          tex={String.raw`\text{Attention}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right)V`}
          label="The attention formula"
          where={[
            [String.raw`Q,K,V`, "one row per token"],
            [String.raw`d_k`, "length of a key vector"],
            [String.raw`K^{\top}`, "K flipped, rows become columns"],
            [String.raw`\operatorname{softmax}`, "turns each row of scores into shares that add to 1"],
          ]}
        >
          <strong>In words:</strong> score every query against every key, shrink by √2, turn each row into shares, mix the values. For bank: 0.58·(1, 1) + 0.28·(3, 1) + 0.14·(2, 0) ≈ (1.71, 0.86).
        </Formula>
        <p>Look at one row at a time: it is one word’s scores, then its shares.</p>
        <MatrixFigure />
        <p>
          The <b>causal mask</b> is used when a model writes text left to right: a word must not peek at words that come after it. We set those scores to −∞ (minus infinity) <i>before</i> softmax. Then e^(−∞) = 0, so the weight is exactly 0. The rest of the row still adds to 1.
        </p>
        <CodeBlock title="The same toy example in numpy" lang="python" code={CODE} output={OUTPUT} />
        <p>The row for &quot;bank&quot; matches what we did by hand: scores 1, 0, −1; weights 0.58, 0.28, 0.14; output (1.71, 0.86).</p>
      </Section>

      <Section id="why-separate" title="Why three matrices, and why Q is not K" eyebrow="Advanced">
        <p>
          Why not skip W_Q and W_K and compare the starting numbers directly? Two problems. First, a word&apos;s dot product with <i>itself</i> is its squared length. Among words of the same length, nothing can score higher, so each word listens to itself most. Second, <Tex>{String.raw`x_i\cdot x_j = x_j\cdot x_i`}</Tex>: the scores would be <b>symmetric</b>, the same both ways. But language is one-sided: an adjective needs its noun, and the noun does not need that adjective in the same way.
        </p>
        <QuickCheck
          kind="predict"
          question="Q and K are the same vectors, and all tokens have the same length. In each row, which token gets the biggest weight?"
          options={["The token itself", "The token right before it", "The token with the smallest vector", "All tokens equal"]}
          answer={0}
          explanation="x·x is the squared length, and for equal lengths x·y can never be bigger than that (the angle's cosine is at most 1). So each token gives its biggest weight to itself. Try it below, with and without the 'length 1' switch."
        />
        <p>Flip the switches and check whether the table of scores mirrors itself.</p>
        <SeparateFigure />
        <Trap
          title="attention weights are symmetric similarities"
          wrong={<>&quot;river and bank are similar, so river→bank and bank→river must be the same number.&quot;</>}
          right={<>With separate projections, river asks bank: score −3. Bank asks river: score 1. Different questions, different answers (and each row is normalised on its own).</>}
          why="The query side and the key side use different matrices (called projections). So flipping the score table over its diagonal (its transpose) gives a different table."
        />
        <p>
          The third matrix <Tex>{String.raw`W_V`}</Tex> splits &quot;what I match on&quot; (key) from &quot;what I give&quot; (value). A word can be easy to find without having to hand over
          the same information it was found by. The full block (many heads at once, positions, and the layers around attention) comes next in{" "}
          <Link href="/deep-learning/attention-transformers" className="text-indigo-700 underline">attention and transformers</Link>.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Attention is three steps in a row: match, squash, blend. Test whether you can say each one.</p>
        <RecallCards
          cards={[
            { front: "Write the attention formula in words and symbols.", back: "softmax(Q·Kᵀ / √d_k) · V. Match = dot products, squash = softmax on each row, blend = weights × values." },
            { front: "What do Query, Key and Value mean?", back: "Query: what I look for. Key: what I offer for matching. Value: what I hand over. All come from the same token times W_Q, W_K, W_V." },
            { front: "What shape is the score matrix for n tokens, and where does softmax run?", back: "n × n. Entry (i, j) = query i · key j. Softmax runs along each row, so every row sums to 1." },
            { front: "Why divide the scores by √d_k?", back: "A dot product of d_k random numbers has spread about √d_k. Big scores make softmax nearly one-hot, and gradients vanish. Dividing keeps scores near size 1." },
            { front: "Why not use the same vectors for Q and K?", back: "Scores would be symmetric, and each token's own score (its squared length) would be large. Separate W_Q and W_K let 'A looks for B' differ from 'B looks for A'." },
            { front: "Does attention pick the single best-matching word?", back: "No. It is a weighted average of all values. Toy: weights 0.58, 0.28, 0.14 give output (1.71, 0.86), which is none of the three values." },
            { front: "Is the score A→B the same as B→A?", back: "No. Toy: river asking bank gives −3, bank asking river gives 1. Q and K use different matrices, and each row is normalised separately." },
            { front: "Scores are 10, 0, 0. What weight does the first token get?", back: "e¹⁰ / (e¹⁰ + 1 + 1) = 22026 / 22028 ≈ 0.9999. A gap of 10 makes softmax almost one-hot, but never exactly 1." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/attention-transformers", title: "Attention and transformers", why: "Next step: many heads at once, positions, and the full block around attention." },
            { href: "/deep-learning/embeddings", title: "Embeddings", why: "The vectors x that attention starts from: words as points in space." },
            { href: "/deep-learning/loss-functions", title: "Loss functions", why: "Softmax shows up again: turning scores into probabilities." },
            { href: "/deep-learning/transformer-end-to-end", title: "Transformer end to end", why: "See where this one step sits inside a whole model." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Three steps", body: "Match (q·k), squash (softmax per row, after ÷√d_k), blend (weights × V). Output row = weighted average of value vectors." },
            { title: "Q, K, V", body: "Three learned views of the same token: what I seek, what I advertise, what I give. W_Q, W_K, W_V are the parameters." },
            { title: "Scale", body: "Divide by √d_k so scores stay near size 1; otherwise softmax saturates and gradients vanish." },
            { title: "Matrix form", body: "softmax(QKᵀ/√d_k)V. The score matrix is n×n, so cost grows as n²·d." },
            { title: "Causal mask", body: "Set scores of later tokens to −∞ before softmax: their weight is 0. Used when generating left to right." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            q: "Why do we divide the scores by √d_k?",
            level: "Easy",
            a: <><strong>In short:</strong> it stops the scores from growing so large that training stalls. If the entries of q and k are independent with mean 0 and variance 1, then q·k is a sum of d_k terms and has variance d_k, so its typical size is √d_k. For large d_k the scores are large, softmax becomes almost one-hot (saturates), and its gradient is nearly 0, which stalls learning. Dividing by √d_k brings the variance back to 1.</>,
          },
          {
            q: "Why do we need three separate matrices W_Q, W_K and W_V?",
            level: "Medium",
            a: <><strong>In short:</strong> one grid asks, one is matched against, and one hands over, so these three jobs can differ. Q and K let the model learn what “looks for” and “can be found by” mean, and make scores asymmetric (A attending to B is not the same as B attending to A). With one shared matrix the score matrix would be symmetric and each token’s own score would be large. V separates what is matched on from what is passed on, so a token can be easy to find without sending the same information.</>,
          },
          {
            q: "What is the compute and memory cost of self-attention?",
            level: "Medium",
            a: <><strong>In short:</strong> every word is compared with every word, so doubling the text makes about four times the work. QKᵀ is an n×n matrix, and each entry is a dot product of length d, so compute is O(n²·d) and the score matrix needs O(n²) memory per head. That is why long contexts are costly, and why methods like FlashAttention (do not store the full matrix) and sparse or linear attention exist.</>,
          },
          {
            q: "What does the causal mask do, and why before softmax?",
            level: "Medium",
            a: <><strong>In short:</strong> it hides later words, and doing it before softmax keeps the shares adding to 1. It stops a token from using later tokens, which is needed in a decoder that predicts the next word (otherwise it could copy the answer). The upper triangle of the score matrix is set to −∞. After softmax e^(−∞) = 0, so those weights are exactly 0 and each row still sums to 1. Setting weights to 0 after softmax would break the sum to 1.</>,
          },
          {
            q: "What is the difference between self-attention and cross-attention?",
            level: "Easy",
            a: <><strong>In short:</strong> in self-attention a text looks at itself; in cross-attention it looks at something else. In self-attention Q, K and V all come from the same sequence. In cross-attention the queries come from one sequence (for example the text being generated) and the keys and values come from another (for example the encoder output, or an image). The formula is the same; only where the inputs come from differs, and the score matrix is then n_query × n_key.</>,
          },
          {
            q: "Is softmax applied over rows or over columns of the score matrix?",
            level: "Hard",
            a: <><strong>In short:</strong> over rows: each word splits its own 100% among the words it looks at. Over rows, i.e. over the keys for each query. Row i then gives the weights token i places on every token, and sums to 1, so the output for token i is a proper weighted average. Columns do not sum to 1: a popular token can receive a total weight above 1 from many queries. Because of the separate W_Q and W_K, the matrix is not symmetric, so rows and columns carry different meaning.</>,
          },
        ]}
      />
    </>
  );
}
