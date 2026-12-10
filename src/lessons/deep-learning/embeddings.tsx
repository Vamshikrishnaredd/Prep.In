import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AnalogyMap, ContextWindow, MetricLab, OneHotVsDense, SgnsTrainer } from "./widgets/embeddings";

export default function Lesson() {
  return (
    <>
      <Lead>
        A neural network can only do arithmetic on numbers, so every word, product or user has to become a vector first. An embedding is a learned vector for a discrete
        item, trained so that items used in similar ways land close together. Once meaning is geometry, similarity search, clustering and even analogies become plain
        linear algebra.
      </Lead>

      <Section id="why" title="From one-hot to dense vectors" eyebrow="Basics">
        <p>
          The naive code for a word is a <b>one-hot</b> vector: a length-V vector (V = vocabulary size, often 10k to 1M) with a single 1. It has two fatal problems. It is
          huge and almost all zeros, and it carries no notion of similarity: every pair of distinct one-hots is orthogonal, cosine 0, at distance {"√2"}. To such a
          code, &quot;cat&quot; is as far from &quot;kitten&quot; as it is from &quot;truck&quot;.
        </p>
        <p>
          A <b>dense embedding</b> replaces it with a short real vector (typically 50 to 1,024 numbers) that is <i>learned</i>. Try it below.
        </p>
        <OneHotVsDense />
        <SubHeading>An embedding layer is a lookup table, and also a linear layer</SubHeading>
        <p>
          Store one row per vocabulary item in a matrix <Tex>{String.raw`E \in \mathbb{R}^{V\times d}`}</Tex>. Embedding word <Tex>i</Tex> means reading row <Tex>i</Tex>. That is
          exactly what multiplying the one-hot vector by <Tex>E</Tex> does, but the lookup skips the multiplication by zeros.
        </p>
        <Formula
          tex={String.raw`\mathbf e_i \;=\; \mathbf x_i^{\top} E \;=\; E[i,:], \qquad \mathbf x_i = \text{one-hot}(i)`}
          label="Embedding = one-hot times a weight matrix"
          where={[
            ["E", "learned V x d table; V·d parameters"],
            ["d", "embedding size (dozens to hundreds)"],
          ]}
        >
          Gradients flow only into the rows that were looked up, so each step touches a handful of rows, not the whole table.
        </Formula>
        <QuickCheck
          question="A vocabulary has 50,000 words and you use 300-dimensional embeddings. How many parameters are in the embedding table?"
          options={["300", "50,000", "15,000,000", "2,500,000,000"]}
          answer={2}
          explanation="One 300-dim row per word: 50,000 x 300 = 15 million. (2.5 billion would be V x V, the size of a layer that works on one-hots directly with a V-wide output.)"
        />
      </Section>

      <Section id="geometry" title="Meaning as geometry" eyebrow="Intuition">
        <Callout kind="definition" title="Distributional hypothesis">
          &quot;You shall know a word by the company it keeps&quot; (Firth). Words that occur in similar contexts have similar meanings, so a model that predicts context
          from a word is forced to give similar words similar vectors.
        </Callout>
        <p>
          Trained embeddings show surprising regularities: the direction from <i>man</i> to <i>woman</i> is roughly the same as from <i>king</i> to <i>queen</i>, and the
          direction from a country to its capital is shared across countries. Analogies are answered by vector arithmetic and a nearest-neighbor search (known as 3CosAdd):
        </p>
        <Formula tex={String.raw`\hat w \;=\; \arg\max_{w \notin \{a,b,c\}} \; \cos\!\big(\mathbf e_w,\; \mathbf e_a - \mathbf e_b + \mathbf e_c\big)`} label="Analogy a : b :: ? : c" />
        <AnalogyMap />
        <Callout kind="pitfall" title="Analogies are a party trick with caveats">
          The three input words must be excluded, otherwise the nearest word to <Tex>{String.raw`\mathbf e_a-\mathbf e_b+\mathbf e_c`}</Tex> is usually one of them. Real
          embeddings only get some relations right (capitals and tenses work, many others do not), results depend on frequency, and embeddings trained on human text also
          absorb its biases (&quot;man is to doctor as woman is to nurse&quot;). The map above is hand-built and idealized, so it behaves better than any trained model.
        </Callout>
      </Section>

      <Section id="word2vec" title="word2vec: learning the vectors" eyebrow="Core idea">
        <p>
          word2vec (Mikolov et al., 2013) trains a very shallow network on a fake task. Slide a window over raw text and predict neighbors; the prediction is thrown
          away, and the learned input vectors are the embeddings.
        </p>
        <ContextWindow />
        <TwoModels />
        <SubHeading>Why negative sampling?</SubHeading>
        <p>
          Predicting the context word with a full softmax costs O(V) per pair, because the denominator sums over the whole vocabulary. <b>Skip-gram with negative sampling
          (SGNS)</b> replaces it with a handful of yes/no questions: is this (center, context) pair real, or did I just draw the second word at random?
        </p>
        <Formula
          tex={String.raw`\ell \;=\; -\log\sigma\!\big(\mathbf u_o^{\top}\mathbf v_c\big)\;-\;\sum_{i=1}^{k}\log\sigma\!\big(-\mathbf u_{n_i}^{\top}\mathbf v_c\big),\qquad n_i\sim P(w)\propto f(w)^{3/4}`}
          label="SGNS loss for one (center c, context o) pair"
          where={[
            [String.raw`\mathbf v_c`, "input (center) vector, kept as the embedding"],
            [String.raw`\mathbf u_o`, "output (context) vector"],
            ["k", "negatives per positive pair (5 to 20 on small data, 2 to 5 on large)"],
            [String.raw`f(w)^{3/4}`, "unigram frequency damped so rare words are sampled more often"],
          ]}
        >
          The positive term pulls <Tex>{String.raw`\mathbf v_c`}</Tex> and <Tex>{String.raw`\mathbf u_o`}</Tex> together; each negative term pushes a random word away.
        </Formula>
        <p>Watch it work on a toy corpus. Two animal words and two vehicle words are never told they are related.</p>
        <SgnsTrainer />
        <Callout kind="note" title="What the optimum means">
          Levy and Goldberg showed that SGNS implicitly factorizes a word-context matrix of shifted pointwise mutual information, PMI(w, c) {"−"} log k. That links word2vec to
          classic count-based methods (and to GloVe, which factorizes log co-occurrence counts directly).
        </Callout>
      </Section>

      <Section id="similarity" title="Measuring closeness" eyebrow="Practice">
        <p>
          Embedding similarity is almost always <b>cosine similarity</b>, the dot product of the two vectors divided by their lengths. Vector length tends to track word
          frequency and other nuisance factors, while direction carries the meaning.
        </p>
        <Formula tex={String.raw`\cos(\mathbf a,\mathbf b)=\frac{\mathbf a\cdot\mathbf b}{\lVert\mathbf a\rVert\,\lVert\mathbf b\rVert},\qquad \lVert\hat{\mathbf a}-\hat{\mathbf b}\rVert^2 = 2-2\cos(\mathbf a,\mathbf b)`} label="Cosine, and its link to Euclidean distance on unit vectors" />
        <MetricLab />
        <QuickCheck
          question="You L2-normalize all embeddings before building a nearest-neighbor index. What changes if you rank by Euclidean distance instead of cosine?"
          options={[
            "Euclidean returns the least similar words first",
            "Nothing: both rankings are identical",
            "Euclidean is faster but gives different neighbors",
            "Only the top-1 result is the same",
          ]}
          answer={1}
          explanation="For unit vectors, squared distance = 2 - 2cos, a decreasing function of cosine, so the orderings coincide. That is why vector databases often store normalized vectors and use inner product."
        />
      </Section>

      <Section id="beyond" title="Contextual embeddings and where embeddings are used" eyebrow="Advanced">
        <p>
          word2vec and GloVe give each word <b>one static vector</b>, so &quot;bank&quot; (river) and &quot;bank&quot; (money) share a single point. Transformers such as BERT
          fix this: each layer re-computes every token&apos;s vector from its whole sentence with self-attention, so the final vector for &quot;bank&quot; depends on the
          words around it. The input embedding table is still there as the first layer; contextual vectors are what comes out on top. Subword tokenizers (BPE,
          WordPiece, fastText n-grams) also remove the out-of-vocabulary problem, since an unseen word is built from known pieces.
        </p>
        <CompareTable
          head={["", "word2vec / GloVe", "BERT-style encoder"]}
          rows={[
            ["Vector per", "word type (one fixed vector)", "token occurrence (depends on context)"],
            ["Polysemy", "senses blended into one point", "separate vectors per sense"],
            ["Training signal", "predict neighbors, shallow, fast", "masked / next-token prediction, deep, costly"],
            ["Unknown words", "fail (fastText: subword fallback)", "handled by subword tokens"],
            ["Typical use", "cheap features, lookup, small data", "fine-tuning, sentence embeddings, retrieval"],
          ]}
        />
        <SubHeading>What embeddings are used for</SubHeading>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <b>Semantic search and RAG:</b> embed documents and the query with the same model, return the top-k by cosine similarity (an approximate nearest-neighbor
            index such as HNSW or IVF makes it fast).
          </li>
          <li>
            <b>Recommendations:</b> learn user and item vectors so that dot product predicts a click or rating (matrix factorization, two-tower models; item2vec runs
            word2vec on sequences of purchases).
          </li>
          <li>
            <b>Categorical features:</b> replace one-hot columns of high-cardinality IDs (zip code, product, user) with a small learned embedding trained along with the
            rest of the network.
          </li>
          <li>
            <b>Transfer learning:</b> pretrained vectors give a classifier knowledge from billions of unlabeled words.
          </li>
        </ul>
        <CodeBlock
          lang="python"
          title="Embedding layer in PyTorch, and word2vec in gensim"
          code={`import torch, torch.nn as nn
from gensim.models import Word2Vec

# 1) A trainable lookup table (learned jointly with the rest of the network)
emb = nn.Embedding(num_embeddings=10_000, embedding_dim=300, padding_idx=0)
ids = torch.tensor([[12, 7, 944]])        # (batch=1, seq=3) of word indices
vecs = emb(ids)                           # (1, 3, 300) == one_hot(ids) @ emb.weight

# 2) word2vec: skip-gram (sg=1) with 5 negative samples
sentences = [["the", "cat", "sat"], ["the", "dog", "sat"]]   # list of token lists
model = Word2Vec(sentences, vector_size=100, window=5, min_count=1,
                 sg=1, negative=5, epochs=50, seed=1)
model.wv.similarity("cat", "dog")
model.wv.most_similar(positive=["king", "woman"], negative=["man"], topn=3)  # inputs excluded`}
          highlightLines={[6, 7, 8, 11, 12, 13]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Embedding = learned lookup", body: "A V x d matrix; row i is the vector for item i. Same as one-hot times E, without the wasted multiplications." },
            { title: "Distributional hypothesis", body: "Words with similar contexts get similar vectors, so predicting context is enough supervision." },
            { title: "Skip-gram vs CBOW", body: "Skip-gram: center predicts each context word (better for rare words). CBOW: averaged context predicts the center (faster)." },
            { title: "Negative sampling", body: "Replace the O(V) softmax with 1 real pair vs k random noise words; noise drawn from unigram^(3/4)." },
            { title: "Compare with cosine", body: "Direction carries meaning. On L2-normalized vectors cosine, dot product and Euclidean distance give the same ranking." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why use embeddings instead of one-hot encodings?",
            a: "One-hots are huge, sparse and treat all words as equally different. A dense embedding is low-dimensional, learned, and places related items close together, so the model can generalize from words it saw to similar words it has seen less often.",
          },
          {
            level: "Easy",
            q: "What is an embedding layer mathematically?",
            a: "A weight matrix E of shape V x d. Feeding index i returns row E[i], which equals one-hot(i) multiplied by E. It is trained by backpropagation like any other layer, and only the looked-up rows receive gradient.",
          },
          {
            level: "Medium",
            q: "Explain skip-gram with negative sampling. Why is it used?",
            a: "For each (center, context) pair from a sliding window, the model raises sigma(u_o . v_c) for the true context word and lowers sigma(u_n . v_c) for k sampled random words. This is k+1 logistic regressions per pair instead of a softmax over the entire vocabulary, which makes training on billions of words feasible. Negatives are drawn from the unigram distribution raised to 3/4.",
          },
          {
            level: "Medium",
            q: "Skip-gram or CBOW: which would you pick, and why?",
            a: "Skip-gram creates several training examples per position and gives rare words more updates, so it is better on small corpora and rare words. CBOW averages the context into one example, trains faster and is slightly better for frequent words. Both give similar quality on large data.",
          },
          {
            level: "Medium",
            q: "Why cosine similarity rather than Euclidean distance for embeddings?",
            a: "Vector norms mix in frequency and other artifacts, while direction encodes meaning. Cosine ignores length. If you normalize vectors, squared Euclidean distance equals 2 - 2cos, so the two give identical rankings, and normalized dot product is the cheapest to compute at scale.",
          },
          {
            level: "Hard",
            q: "word2vec has one vector per word. What does that break, and how do contextual models fix it?",
            a: "Polysemous words (bank, bat, python) get one blended vector, and unseen words have none. Contextual models such as BERT compute each token's vector from the whole sentence with self-attention, so the same word gets different vectors in different contexts, and subword tokenization lets any string be represented. The cost is far more compute and no single vector per word type.",
          },
        ]}
      />
    </>
  );
}

function TwoModels() {
  return (
    <CompareTable
      head={["", "Skip-gram", "CBOW"]}
      rows={[
        ["Input -> output", "center word -> each context word", "bag of context words -> center word"],
        ["Examples per position", "up to 2 x window", "1"],
        ["Strength", "rare words, small data", "speed, frequent words"],
      ]}
    />
  );
}
