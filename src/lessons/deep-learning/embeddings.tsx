import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AnalogyMap, ContextWindow, MetricLab, OneHotVsDense, SgnsTrainer } from "./widgets/embeddings";

/** Four words on a two-scale map. 1 step of "royal" = 20 px to the right, 1 step of "male" = 16 px up. */
function WordMapPicture() {
  const words: [string, number, number][] = [
    ["man", 50, 26],
    ["king", 210, 26],
    ["woman", 50, 154],
    ["queen", 210, 154],
  ];
  return (
    <svg
      viewBox="0 0 260 200"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A map with royal going right and male going up. Man and king are at the top, woman and queen at the bottom. The step from man to woman is the same as the step from king to queen."
    >
      <line x1={20} y1={180} x2={246} y2={180} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={20} y1={180} x2={20} y2={8} stroke="#a1a1aa" strokeWidth={1.5} />
      {[50, 210].map((x) => (
        <g key={x}>
          <line x1={x} y1={36} x2={x} y2={140} stroke="#ea580c" strokeWidth={3} />
          <path d={`M ${x - 6} 136 L ${x} 147 L ${x + 6} 136`} fill="none" stroke="#ea580c" strokeWidth={3} />
        </g>
      ))}
      {words.map(([w, x, y]) => (
        <g key={w}>
          <circle cx={x} cy={y} r={5} fill="#4f46e5" />
          <text x={x + 10} y={y + 4} fontSize={13} fill="#18181b">
            {w}
          </text>
        </g>
      ))}
      <text x={130} y={95} fontSize={11} textAnchor="middle" fill="#c2410c">
        same step
      </text>
      <text x={246} y={194} fontSize={10} textAnchor="end" fill="#52525b">
        more royal →
      </text>
      <text x={26} y={14} fontSize={10} fill="#52525b">
        more male ↑
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You search a shop for “sofa” and it also shows you a “couch”. The two words share almost no letters. How does the computer know that they mean nearly the
          same thing?
        </p>
        <p>A computer works with numbers. So each word becomes a short list of numbers, chosen so that similar words get similar lists.</p>
      </Lead>

      <BigIdea
        hook="Give every word a place on a map, so that words with similar meanings live close together."
        because="The computer learns the places by reading lots of text. Words that appear next to the same neighbouring words are moved towards each other."
      >
        <WordMapPicture />
      </BigIdea>

      <Section id="by-hand" title="Four words on a map" eyebrow="Start here">
        <p>Score four words on two made-up scales from 0 to 10: how royal is it, and how male is it?</p>
        <CompareTable
          head={["Word", "Royal", "Male"]}
          rows={[
            ["king", "9", "9"],
            ["queen", "9", "1"],
            ["man", "1", "9"],
            ["woman", "1", "1"],
          ]}
        />
        <p>
          Each word is now a pair of numbers: a place on a map. You can add and subtract places, one scale at a time.
        </p>
        <QuickCheck
          kind="predict"
          question="Take the numbers of king, subtract man, then add woman. Where do you land?"
          options={["Back on king", "On queen", "On woman", "Nowhere near any of the four words"]}
          answer={1}
          explanation="Royal: 9 − 1 + 1 = 9. Male: 9 − 9 + 1 = 1. That gives (9, 1), which is exactly queen."
        />
        <p>
          It works because the step from man to woman is the same as the step from king to queen.
        </p>

        <SubHeading>How similar are two words?</SubHeading>
        <p>
          Draw an arrow from (0, 0) to each word. If two arrows point almost the same way, call the words similar. To see it clearly we need numbers below zero too,
          so here is a new map with two unnamed scales.
        </p>
        <CompareTable
          head={["Word", "Scale 1", "Scale 2", "Arrow length"]}
          rows={[
            ["cat", "4", "3", "5"],
            ["dog", "3", "4", "5"],
            ["car", "−3", "4", "5"],
          ]}
          caption="Length of (4, 3) = √(4² + 3²) = √25 = 5."
        />
        <p>Now two steps. Multiply the numbers scale by scale and add. Then divide by both lengths.</p>
        <CompareTable
          head={["Pair", "Multiply, add", "÷ lengths", "Angle"]}
          rows={[
            ["cat, dog", "12 + 12 = 24", "24 ÷ 25 = 0.96", "about 16°"],
            ["cat, car", "−12 + 12 = 0", "0 ÷ 25 = 0", "90°"],
          ]}
        />
        <p>
          A score near 1 means “same direction”, 0 means a right angle (unrelated here), and −1 means opposite.
        </p>
        <p>
          <strong>A real model learns its scales by itself, from text, and they have no names.</strong> It uses hundreds of them, and one meaning is usually
          spread across many.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A word, or a piece of a word", "token", "i = its number"],
            ["The list of numbers for a word", "embedding, or vector", <Tex key="e">{String.raw`\mathbf e_i`}</Tex>],
            ["One scale", "dimension", "d = how many"],
            ["The whole table, one row per word", "embedding matrix (a lookup table)", "E"],
            ["“Multiply scale by scale and add”", "dot product", "a · b"],
            ["Dot product ÷ both lengths", "cosine similarity", "cos(a, b)"],
            ["The words closest to a place", "nearest neighbours", "—"],
          ]}
        />
      </Section>

      <Section id="why" title="From one-hot to dense vectors" eyebrow="Basics">
        <p>
          The simplest way to turn a word into numbers is to number the words. Then give each word a long list of zeros with a single 1 at its own position. This is
          a <strong>one-hot vector</strong>. Its length V is the number of words you know (the vocabulary), often 10,000 to 1 million.
        </p>
        <QuickCheck
          kind="predict"
          question="In one-hot code, which word is closer to “cat”: “kitten” or “truck”?"
          options={["kitten", "truck", "Both are exactly as close", "It depends on the positions of the 1s"]}
          answer={2}
          explanation="Two different one-hot vectors never have their 1 in the same place, so every pair has cosine 0 and straight-line distance √2. Try it below."
        />
        <p>
          So one-hot lists are huge, and they cannot say that two words are similar. A <strong>dense embedding</strong> is a short list, usually from about 50 to a
          few thousand numbers, that the model <em>learns</em>. Compare the two below.
        </p>
        <OneHotVsDense />

        <SubHeading>An embedding layer is a lookup table</SubHeading>
        <p>
          Put all the vectors in one table E, one row per word. To get the vector of word number i, read row i. Multiplying the one-hot vector by E gives the same
          row. The lookup is faster because it skips all the multiplications by zero.
        </p>
        <Formula
          label="Embedding = one-hot times the table"
          tex={String.raw`\mathbf e_i \;=\; \mathbf x_i^{\top} E \;=\; E[i,:], \qquad \mathbf x_i = \text{one-hot}(i)`}
          where={[
            [String.raw`\mathbf x_i`, "the one-hot vector of word i"],
            [String.raw`{}^{\top}`, "lay the vector flat, as one row, so it can multiply the table"],
            [String.raw`E[i,:]`, "row i of the table, all columns"],
            ["E", "the learned table: V rows and d columns"],
          ]}
        >
          <strong>In words:</strong> the vector of a word is its row in the table. With the rows king, queen, man, woman, the one-hot vector (0, 1, 0, 0) picks row
          2, which is (9, 1): queen.
        </Formula>
        <QuickCheck
          question="A vocabulary has 50,000 words and you use 300-dimensional embeddings. How many numbers must be learned for the embedding table?"
          options={["300", "50,000", "15,000,000", "2,500,000,000"]}
          answer={2}
          explanation="One row of 300 numbers per word: 50,000 × 300 = 15 million. (2.5 billion would be V × V, a table with 50,000 numbers for every word.)"
        />
      </Section>

      <Section id="geometry" title="Meaning as geometry" eyebrow="Intuition">
        <p>
          In “a cup of hot ___” you can guess tea or coffee. Words that fit the same gaps tend to mean similar things. The words around a word are its{" "}
          <strong>context</strong>.
        </p>
        <Callout kind="definition" title="Distributional hypothesis">
          Words that appear in similar contexts have similar meanings. The linguist Firth put it as: “You shall know a word by the company it keeps.” So a model that
          learns to predict the context of a word tends to give similar words similar vectors.
        </Callout>
        <p>
          The step from <em>man</em> to <em>woman</em> is roughly the step from <em>king</em> to <em>queen</em>, and country-to-capital steps look alike too. So “king
          is to man as ? is to woman” becomes a sum and a search for the nearest word, called <strong>3CosAdd</strong>.
        </p>
        <Formula
          label="Analogy: a is to b as ? is to c"
          tex={String.raw`\hat w \;=\; \arg\max_{w \notin \{a,b,c\}} \; \cos\!\big(\mathbf e_w,\; \mathbf e_a - \mathbf e_b + \mathbf e_c\big)`}
          where={[
            [String.raw`\hat w`, "the answer word"],
            [String.raw`\arg\max`, "pick the word w with the highest score"],
            [String.raw`w \notin \{a,b,c\}`, "w must not be one of the three input words"],
          ]}
        >
          <strong>In words:</strong> work out a − b + c, then return the other word whose vector points closest to that. With king, man and woman you get (9, 1), and
          queen has cosine 1 with it.
        </Formula>
        <p>Try the presets on this bigger map. The hollow green circle is where the sum lands.</p>
        <AnalogyMap />
        <Trap
          title="“the nearest word to king − man + woman is queen”"
          wrong="Search all words for the nearest one to the sum, and take the top hit."
          right="With real embeddings the top hit is often an input word, usually king itself. Remove king, man and woman from the search first. The formula above does this."
          why="The sum moves the point only a little from where it started."
        />
        <Callout kind="note" title="Going deeper: the limits of analogies">
          <p>
            Real embeddings get only some relations right. Capitals and verb tenses work well, many others do not, and results depend on how common the words are.
            Embeddings trained on human text also copy its biases, such as “man is to doctor as woman is to nurse”. The map above is built by hand, so it behaves
            better than a trained one.
          </p>
        </Callout>
      </Section>

      <Section id="word2vec" title="word2vec: learning the vectors" eyebrow="Core idea">
        <p>
          <strong>word2vec</strong> (Mikolov and others, 2013) learns the numbers with a guessing game. A window slides along real text, and a very small network
          guesses which words appear together. The guesses are thrown away; the learned vectors are the embeddings. Try both versions of the game.
        </p>
        <ContextWindow />
        <TwoModels />

        <SubHeading>Negative sampling: a cheaper game</SubHeading>
        <p>
          Guessing the neighbour out of all V words means scoring every word, for every training pair. That final step is called a <strong>softmax</strong>: it turns
          V scores into V chances that add up to 1. It is slow when V is huge.
        </p>
        <p>
          <strong>Skip-gram with negative sampling (SGNS)</strong> asks small yes/no questions instead. Is (fox, jumps) a real pair from the text? Is (fox, banana)?
          The second word of a fake pair is drawn at random. These fake words are the <strong>negatives</strong>.
        </p>
        <p>
          Each question is scored with a dot product. The <strong>sigmoid</strong> σ squeezes the score into a chance: 0 gives 0.5, 2 gives 0.88, −2 gives 0.12.
        </p>
        <Formula
          label="SGNS loss for one (centre c, context o) pair"
          tex={String.raw`\ell \;=\; -\log\sigma\!\big(\mathbf u_o^{\top}\mathbf v_c\big)\;-\;\sum_{i=1}^{k}\log\sigma\!\big(-\mathbf u_{n_i}^{\top}\mathbf v_c\big),\qquad n_i\sim P(w)\propto f(w)^{3/4}`}
          where={[
            [String.raw`\ell`, "the loss: how wrong the model is (lower is better)"],
            [String.raw`\mathbf v_c`, "vector of the centre word, kept as its embedding"],
            [String.raw`\mathbf u_o`, "a second vector, used when a word is the neighbour"],
            [String.raw`\mathbf u^{\top}\mathbf v`, "the dot product of the two"],
            ["k", "negatives per real pair (often 5 to 20 on small data, 2 to 5 on large)"],
            [String.raw`n_i\sim`, "the i-th negative is drawn at random from P"],
            [String.raw`f(w)^{3/4}`, "word count, raised to the power 3/4"],
          ]}
        >
          <strong>In words:</strong> be sure the real pair is real, and be sure each random pair is fake. A real pair with score 2 costs −log 0.88 = 0.13. A score of
          0 costs 0.69. Training pulls <Tex>{String.raw`\mathbf v_c`}</Tex> and <Tex>{String.raw`\mathbf u_o`}</Tex> together and pushes the random words away.
        </Formula>
        <p>
          Why the power 3/4? It gives rare words a bit more of a chance. A word seen 16 times is drawn 8 times as often as a word seen once, not 16 times.
        </p>
        <p>
          Press <strong>Train</strong>. The toy text is about four animals and four vehicles, and nobody tells the model which is which.
        </p>
        <SgnsTrainer />
        <Callout kind="note" title="Going deeper: what SGNS is really computing, and GloVe">
          <p>
            Levy and Goldberg showed that SGNS, in effect, splits a big word-by-context table into the two sets of vectors. Each cell holds PMI(w, c) {"−"} log k.
            PMI (pointwise mutual information) says how much more often two words meet than by chance. <strong>GloVe</strong> is another method that starts from
            counts directly: it fits vectors so that their dot products match the logarithm of how often two words appear together.
          </p>
        </Callout>
      </Section>

      <Section id="similarity" title="Measuring closeness" eyebrow="Practice">
        <p>
          To compare two embeddings, people usually use <strong>cosine similarity</strong>, as you did with cat and dog. It looks only at direction. The length of a
          vector tends to follow how common the word is, while the direction carries most of the meaning.
        </p>
        <Formula
          label="Cosine, and its link to distance"
          tex={String.raw`\cos(\mathbf a,\mathbf b)=\frac{\mathbf a\cdot\mathbf b}{\lVert\mathbf a\rVert\,\lVert\mathbf b\rVert},\qquad \lVert\hat{\mathbf a}-\hat{\mathbf b}\rVert^2 = 2-2\cos(\mathbf a,\mathbf b)`}
          where={[
            [String.raw`\lVert\mathbf a\rVert`, "the length of the arrow a"],
            [String.raw`\hat{\mathbf a}`, "a divided by its length, so its length is 1"],
          ]}
        >
          <strong>In words:</strong> cosine = dot product ÷ both lengths. For cat and dog: 24 ÷ (5 × 5) = 0.96. Shrink both arrows to length 1 and the squared
          straight-line (Euclidean) distance between their tips is 2 − 2 × 0.96 = 0.08.
        </Formula>
        <p>In the figure, stretch the query vector (the word you search with) and see which of the two rankings changes.</p>
        <MetricLab />
        <QuickCheck
          question="You give every embedding length 1 (L2-normalize) before building a nearest-neighbour search. What changes if you rank by Euclidean distance instead of cosine?"
          options={[
            "Euclidean returns the least similar words first",
            "Nothing: both rankings are the same",
            "Euclidean is faster but gives different neighbours",
            "Only the top result is the same",
          ]}
          answer={1}
          explanation="For vectors of length 1, squared distance = 2 − 2 cos. A higher cosine always means a smaller distance, so the order is the same. That is why vector databases often store vectors of length 1 and use the dot product."
        />
      </Section>

      <Section id="beyond" title="Contextual embeddings and where embeddings are used" eyebrow="Advanced">
        <p>
          “I sat on the river bank.” “I went to the bank for a loan.” word2vec and GloVe give each word <strong>one fixed vector</strong>, so both banks share a
          single place on the map.
        </p>
        <p>
          A <strong>contextual embedding</strong> gives the word a different place in each sentence. Models such as BERT start from the lookup table. Then each layer
          rebuilds every token&apos;s vector from the other tokens around it. This mixing step is called <strong>self-attention</strong>, and a network built from it
          is a <strong>transformer</strong>. BERT looks at the whole sentence; GPT-style models look only at the words so far.
        </p>
        <CompareTable
          head={["", "word2vec / GloVe", "BERT-style model"]}
          rows={[
            ["Vector per", "word (one fixed vector)", "each use of a token (depends on context)"],
            ["Many meanings", "blended into one point", "different vector in each sentence"],
            ["Training game", "word and neighbour counts or guesses; small and fast", "guess hidden words; deep and costly"],
            ["Unknown words", "fail (fastText uses pieces of words)", "built from known pieces"],
            ["Typical use", "cheap features, lookup, small data", "fine-tuning, sentence embeddings, search"],
          ]}
        />
        <p>
          Known pieces are <strong>subwords</strong>: tokenizers such as BPE and WordPiece cut a rare word into smaller parts.
        </p>
        <SubHeading>What embeddings are used for</SubHeading>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Search by meaning, and RAG</strong> (a chatbot that first looks up documents): embed the documents and the question with the same model, and
            return the top-k (the k best) by cosine. An approximate nearest-neighbour index, such as HNSW or IVF, makes this fast by skipping most documents.
          </li>
          <li>
            <strong>Recommendations:</strong> learn one vector per user and per item, so that their dot product predicts a click or a rating (matrix factorization,
            two-tower models; item2vec runs word2vec on lists of purchases).
          </li>
          <li>
            <strong>Categories with many values</strong> (PIN code, product, user ID): replace the long one-hot columns with a small embedding, learned with the rest
            of the network.
          </li>
          <li>
            <strong>Transfer learning:</strong> start a classifier from vectors already learned on billions of words that nobody had to label.
          </li>
        </ul>
        <CodeBlock
          lang="python"
          title="The two maps from this lesson in NumPy"
          code={`import numpy as np

king, queen, man, woman = np.array([[9, 9], [9, 1], [1, 9], [1, 1]])
print(king - man + woman)              # queen is (9, 1)

cat, dog, car = np.array([4, 3]), np.array([3, 4]), np.array([-3, 4])
for other in (dog, car):               # every length here is 5
    print(cat @ other / (5 * 5))`}
          output={`[9 1]
0.96
0.0`}
        />
        <CodeBlock
          lang="python"
          title="Embedding layer in PyTorch, and word2vec in gensim"
          code={`import torch, torch.nn as nn
from gensim.models import Word2Vec

# 1) A trainable lookup table (learned together with the rest of the network)
emb = nn.Embedding(num_embeddings=10_000, embedding_dim=300, padding_idx=0)
ids = torch.tensor([[12, 7, 944]])        # 1 sentence of 3 word numbers
vecs = emb(ids)
print(vecs.shape)
one_hot = nn.functional.one_hot(ids, 10_000).float()
print(torch.allclose(vecs, one_hot @ emb.weight))

# 2) word2vec: skip-gram (sg=1) with 5 negative samples
sentences = [["the", "cat", "sat"], ["the", "dog", "sat"]]   # lists of tokens
model = Word2Vec(sentences, vector_size=100, window=5, min_count=1,
                 sg=1, negative=5, epochs=50, seed=1, workers=1)
print(model.wv["cat"].shape)
top = model.wv.most_similar(positive=["cat"], topn=2)        # "cat" itself is left out
print([word for word, score in top])
# analogy on a large model: most_similar(positive=["king", "woman"], negative=["man"])`}
          output={`torch.Size([1, 3, 300])
True
(100,)
['the', 'dog']`}
          highlightLines={[5, 7, 14, 15]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is an embedding?", back: "A learned list of numbers for an item. Items used in similar ways get similar lists." },
            { front: "Cosine similarity?", back: "(a · b) ÷ (length of a × length of b). 1 = same direction, 0 = right angle, −1 = opposite." },
            { front: "What does an embedding layer do with word i?", back: "Returns row i of the table E, the same as one-hot(i) times E." },
            { front: "Why can one-hot vectors not show similarity?", back: "Every two different words have cosine 0 and distance √2." },
            { front: "Why negative sampling, not a full softmax?", back: "It scores 1 real word and k random ones, not all V words." },
            { front: "Does word2vec give “bank” two vectors?", back: "No, one for both river and money. A contextual model such as BERT changes it with the sentence." },
            { front: "Is the top hit for king − man + woman always queen?", back: "No. Leave out the three input words first, or you often get king itself." },
            { front: "Cosine of (4, 3) and (3, 4)?", back: "(12 + 12) ÷ (5 × 5) = 0.96." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/attention-transformers", title: "Transformers", why: "How a vector is rebuilt from its sentence." },
            { href: "/gen-ai/vector-search", title: "Vector search", why: "Nearest neighbours among millions." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Embedding = learned lookup", body: "A V × d table; row i is the vector for item i. Same as one-hot times E, without the wasted multiplications." },
            { title: "Distributional hypothesis", body: "Words with similar contexts get similar vectors, so predicting context is enough to learn from." },
            { title: "Skip-gram vs CBOW", body: "Skip-gram: the centre word predicts each neighbour (better for rare words). CBOW: the averaged neighbours predict the centre (faster)." },
            { title: "Negative sampling", body: "Replace the softmax over V words with 1 real pair against k random words, drawn by (word count)^(3/4)." },
            { title: "Compare with cosine", body: "Direction carries meaning. On vectors of length 1, cosine, dot product and Euclidean distance give the same ranking." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why use embeddings instead of one-hot encodings?",
            a: "One-hot vectors are huge, almost all zeros, and treat every pair of words as equally different. A dense embedding is short, learned, and places related items close together. So learning carries over to similar, rarer words.",
          },
          {
            level: "Easy",
            q: "What is an embedding layer mathematically?",
            a: "A table of weights E with V rows and d columns. Feeding in index i returns row E[i], which equals one-hot(i) multiplied by E. It is trained by backpropagation like any other layer, and the lookup sends gradient only to the rows that were read.",
          },
          {
            level: "Medium",
            q: "Explain skip-gram with negative sampling. Why is it used?",
            a: "In short: it asks a few yes/no questions instead of scoring every word. For each (centre, context) pair from a sliding window, the model raises σ(u_o · v_c) for the true context word and lowers σ(u_n · v_c) for k sampled random words. That is k+1 logistic regressions per pair instead of a softmax over the whole vocabulary, which makes training on billions of words practical. Negatives are drawn from the word-frequency (unigram) distribution raised to the power 3/4.",
          },
          {
            level: "Medium",
            q: "Skip-gram or CBOW: which would you pick, and why?",
            a: "Skip-gram makes several training examples at each position and gives rare words more updates, so it is better on small text collections and for rare words. CBOW (continuous bag of words) averages the context into one example, trains faster and is slightly better for frequent words. On very large data both work well.",
          },
          {
            level: "Medium",
            q: "Why cosine similarity rather than Euclidean distance for embeddings?",
            a: "A vector's length mixes in word frequency and other side effects, while its direction carries most of the meaning. If you normalize vectors to length 1, squared Euclidean distance equals 2 − 2cos, so the two give the same ranking, and the dot product is then cheap to compute at scale.",
          },
          {
            level: "Hard",
            q: "word2vec has one vector per word. What does that break, and how do contextual models fix it?",
            a: "In short: words with several meanings (bank, bat, python) get one blended vector, and unseen words get none. Contextual models such as BERT compute each token's vector from the sentence with self-attention, so the same word gets different vectors in different contexts. Subword tokenization lets them represent new words from known pieces. The costs are far more computing and no single vector per word.",
          },
        ]}
      />
    </>
  );
}

function TwoModels() {
  return (
    <CompareTable
      head={["", "Skip-gram", "CBOW (continuous bag of words)"]}
      rows={[
        ["Guesses", "from the centre word, each neighbour", "from all neighbours together, the centre word"],
        ["Examples per position", "up to 2 × window", "1"],
        ["Strength", "rare words, small data", "speed, frequent words"],
      ]}
    />
  );
}
